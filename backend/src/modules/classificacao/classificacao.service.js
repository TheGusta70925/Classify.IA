import { ESTADOS, validarTransicao } from '../atendimentos/estados.js';
import { decidirRoteamento, validarRespostaIA } from '../roteamento/index.js';
import { ErroIAIndisponivel, ErroRespostaIAInvalida } from './adaptador.js';
import { mascararDadosSensiveis } from './mascaramento.js';

const ESTADOS_CLASSIFICAVEIS = new Set([
  ESTADOS.RECEBIDO,
  ESTADOS.AGUARDANDO_IA,
  ESTADOS.CLASSIFICANDO,
]);

/**
 * Updates an atendimento state with optimistic locking and inserts an audit event.
 *
 * @param {import('knex').Knex} db
 * @param {{ id: string, statusAtual: string, versao: number, patch: Record<string, unknown>, evento: { tipo: string, dados?: Record<string, unknown> } }} params
 */
async function atualizarEstadoSistema(db, { id, versao, patch, evento }) {
  return db.transaction(async (trx) => {
    const [atualizado] = await trx('atendimentos')
      .where({ id, versao })
      .update({
        ...patch,
        versao: trx.raw('versao + 1'),
        atualizado_em: trx.fn.now(),
      })
      .returning('*');

    if (!atualizado) {
      return null;
    }

    await trx('eventos').insert({
      atendimento_id: id,
      tipo: evento.tipo,
      autor_id: null,
      autor_tipo: 'sistema',
      dados: evento.dados ?? {},
    });

    return atualizado;
  });
}

/**
 * Loads active sectors joined with department activity status.
 *
 * @param {import('knex').Knex} db
 */
async function carregarSetoresAtivos(db) {
  return db('setores as s')
    .innerJoin('departamentos as d', 's.departamento_id', 'd.id')
    .select(
      's.id',
      's.codigo',
      's.descricao',
      's.departamento_id',
      's.ativo',
      'd.ativo as departamento_ativo'
    )
    .where('s.ativo', true)
    .where('d.ativo', true);
}

/**
 * Processes an atendimento classification job: masks PII, calls the AI adapter,
 * validates the schema (up to 3 attempts), handles AI outages (RN-07), and runs
 * the deterministic routing engine.
 *
 * @param {import('knex').Knex} db
 * @param {{ modelo: string, versaoPrompt: string, classificar: (texto: string, setores: any[]) => Promise<unknown> }} adaptadorIA
 * @param {object} params
 * @param {string} params.atendimentoId
 * @param {boolean} [params.modoSombra]
 * @param {readonly string[] | null} [params.setoresAutomaticos]
 * @param {number} [params.maxTentativasFormato]
 */
export async function processarClassificacao(
  db,
  adaptadorIA,
  {
    atendimentoId,
    modoSombra = true,
    setoresAutomaticos = null,
    maxTentativasFormato = 3,
  }
) {
  let atendimento = await db('atendimentos').where('id', atendimentoId).first();
  if (!atendimento || !ESTADOS_CLASSIFICAVEIS.has(atendimento.status)) {
    return null;
  }

  if (atendimento.status !== ESTADOS.CLASSIFICANDO) {
    validarTransicao(atendimento.status, ESTADOS.CLASSIFICANDO);
    atendimento = await atualizarEstadoSistema(db, {
      id: atendimento.id,
      statusAtual: atendimento.status,
      versao: atendimento.versao,
      patch: { status: ESTADOS.CLASSIFICANDO },
      evento: {
        tipo: 'CLASSIFICACAO_INICIADA',
        dados: { status_anterior: atendimento.status },
      },
    });
    if (!atendimento) {
      return null;
    }
  }

  const setoresAtivos = await carregarSetoresAtivos(db);
  const codigosAtivos = setoresAtivos.map((s) => s.codigo);
  const textoMascarado = mascararDadosSensiveis(atendimento.mensagem);

  /** @type {{ setor: string, categoria: 'problema' | 'solicitacao' | 'informacao' | 'sugestao', reclamacao: boolean, risco: boolean, assunto: string } | null} */
  let respostaValida = null;

  for (let tentativa = 1; tentativa <= maxTentativasFormato; tentativa += 1) {
    const inicio = Date.now();
    try {
      const bruto = await adaptadorIA.classificar(textoMascarado, setoresAtivos, {
        atendimentoId: atendimento.id,
        protocolo: atendimento.protocolo,
        tentativa,
        modoSombra,
      });
      const duracaoMs = Date.now() - inicio;

      const validacao = validarRespostaIA(bruto, codigosAtivos);
      if (validacao.valido) {
        await db('classificacoes').insert({
          atendimento_id: atendimento.id,
          resposta: validacao.dados,
          modelo: adaptadorIA.modelo,
          versao_prompt: adaptadorIA.versaoPrompt,
          duracao_ms: duracaoMs,
          erro: null,
        });
        respostaValida = validacao.dados;
        break;
      }

      await db('classificacoes').insert({
        atendimento_id: atendimento.id,
        resposta: bruto && typeof bruto === 'object' ? bruto : null,
        modelo: adaptadorIA.modelo,
        versao_prompt: adaptadorIA.versaoPrompt,
        duracao_ms: duracaoMs,
        erro: JSON.stringify(validacao.erros),
      });
    } catch (err) {
      const duracaoMs = Date.now() - inicio;

      if (err instanceof ErroIAIndisponivel) {
        await db('classificacoes').insert({
          atendimento_id: atendimento.id,
          resposta: null,
          modelo: adaptadorIA.modelo,
          versao_prompt: adaptadorIA.versaoPrompt,
          duracao_ms: duracaoMs,
          erro: err.message,
        });

        validarTransicao(atendimento.status, ESTADOS.AGUARDANDO_IA);
        await atualizarEstadoSistema(db, {
          id: atendimento.id,
          statusAtual: atendimento.status,
          versao: atendimento.versao,
          patch: { status: ESTADOS.AGUARDANDO_IA },
          evento: {
            tipo: 'IA_INDISPONIVEL',
            dados: { erro: err.message },
          },
        });

        throw err;
      }

      const mensagemErro =
        err instanceof ErroRespostaIAInvalida || err instanceof Error
          ? err.message
          : 'Erro desconhecido na classificação.';

      await db('classificacoes').insert({
        atendimento_id: atendimento.id,
        resposta: null,
        modelo: adaptadorIA.modelo,
        versao_prompt: adaptadorIA.versaoPrompt,
        duracao_ms: duracaoMs,
        erro: mensagemErro,
      });
    }
  }

  if (!respostaValida) {
    validarTransicao(atendimento.status, ESTADOS.EM_REVISAO);
    await atualizarEstadoSistema(db, {
      id: atendimento.id,
      statusAtual: atendimento.status,
      versao: atendimento.versao,
      patch: { status: ESTADOS.EM_REVISAO },
      evento: {
        tipo: 'CLASSIFICACAO_FORA_DO_PADRAO',
        dados: { tentativas: maxTentativasFormato },
      },
    });

    return {
      destino: ESTADOS.EM_REVISAO,
      motivo: 'RESPOSTA_FORA_DO_PADRAO',
    };
  }

  const decisao = decidirRoteamento({
    respostaIA: respostaValida,
    mensagem: atendimento.mensagem,
    setoresAtivos,
    modoSombra,
    setoresAutomaticos,
  });

  validarTransicao(atendimento.status, decisao.destino);

  await atualizarEstadoSistema(db, {
    id: atendimento.id,
    statusAtual: atendimento.status,
    versao: atendimento.versao,
    patch: {
      status: decisao.destino,
      assunto: decisao.classificacao.assunto,
      prioridade: decisao.prioridade,
      setor_id: decisao.setorId,
      categoria: decisao.classificacao.categoria,
      reclamacao: decisao.classificacao.reclamacao,
      departamento_id: decisao.departamentoId,
    },
    evento: {
      tipo: 'ATENDIMENTO_CLASSIFICADO',
      dados: {
        destino: decisao.destino,
        motivo: decisao.motivo,
        prioridade: decisao.prioridade,
        setor: decisao.classificacao.setor,
        categoria: decisao.classificacao.categoria,
        reclamacao: decisao.classificacao.reclamacao,
      },
    },
  });

  return decisao;
}

