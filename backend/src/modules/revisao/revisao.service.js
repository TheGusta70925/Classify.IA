import {
  erroConflito,
  erroNaoEncontrado,
  erroValidacao,
} from '../../shared/erros.js';
import { ESTADOS, validarTransicao } from '../atendimentos/estados.js';
import {
  calcularPrioridade,
  detectarSinaisDeRisco,
} from '../roteamento/index.js';

/**
 * Lists active sectors joined with their active departments.
 *
 * @param {import('knex').Knex} db
 */
export async function listarSetoresAtivos(db) {
  return db('setores as s')
    .innerJoin('departamentos as d', 's.departamento_id', 'd.id')
    .select(
      's.id',
      's.codigo',
      's.descricao',
      's.departamento_id',
      'd.nome as departamento_nome'
    )
    .where('s.ativo', true)
    .where('d.ativo', true)
    .orderBy('s.codigo', 'asc');
}

/**
 * Applies a reviewer's decision (`encaminhar` or `descartar`) with optimistic locking,
 * preserving AI suggestion history and marking corrections as candidate test examples (RN-08, RN-09, RN-15).
 *
 * @param {import('knex').Knex} db
 * @param {object} params
 * @param {string} params.id
 * @param {number} params.versao
 * @param {'encaminhar' | 'descartar'} params.acao
 * @param {string} [params.setor_id]
 * @param {'problema' | 'solicitacao' | 'informacao' | 'sugestao'} [params.categoria]
 * @param {boolean} [params.reclamacao]
 * @param {string} [params.justificativa]
 * @param {{ id: string }} params.usuario
 */
export async function revisarAtendimento(
  db,
  { id, versao, acao, setor_id, categoria, reclamacao, justificativa, usuario }
) {
  const atendimento = await db('atendimentos').where('id', id).first();
  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  if (atendimento.responsavel_id && atendimento.responsavel_id !== usuario.id) {
    throw erroConflito(
      'Atendimento já assumido por outro revisor.',
      'CONFLITO_RESPONSAVEL'
    );
  }

  if (acao === 'descartar') {
    validarTransicao(atendimento.status, ESTADOS.DESCARTADO);

    const atualizado = await db.transaction(async (trx) => {
      const [row] = await trx('atendimentos')
        .where({ id, versao })
        .update({
          status: ESTADOS.DESCARTADO,
          responsavel_id: null,
          versao: trx.raw('versao + 1'),
          atualizado_em: trx.fn.now(),
        })
        .returning('*');

      if (!row) {
        return null;
      }

      await trx('revisoes').insert({
        atendimento_id: id,
        revisor_id: usuario.id,
        setor_final_id: null,
        categoria_final: null,
        reclamacao_final: false,
        justificativa: justificativa?.trim(),
        candidato_teste: true,
      });

      await trx('eventos').insert({
        atendimento_id: id,
        tipo: 'REVISAO_DESCARTADA',
        autor_id: usuario.id,
        autor_tipo: 'usuario',
        dados: { justificativa: justificativa?.trim() },
      });

      return row;
    });

    if (!atualizado) {
      throw erroConflito(
        'Conflito de versão: o atendimento foi atualizado por outro usuário.',
        'CONFLITO_VERSAO'
      );
    }

    return atualizado;
  }

  validarTransicao(atendimento.status, ESTADOS.ENCAMINHADO);

  const setor = await db('setores as s')
    .innerJoin('departamentos as d', 's.departamento_id', 'd.id')
    .select(
      's.id',
      's.codigo',
      's.departamento_id',
      's.ativo',
      'd.ativo as departamento_ativo'
    )
    .where('s.id', setor_id)
    .first();

  if (!setor || !setor.ativo || !setor.departamento_ativo) {
    throw erroValidacao('Setor de destino inválido ou inativo.', null, 'SETOR_INVALIDO');
  }

  const ultimaClassificacao = await db('classificacoes')
    .select('resposta')
    .where('atendimento_id', id)
    .orderBy('criado_em', 'desc')
    .first();

  const sugestao = ultimaClassificacao?.resposta ?? null;
  const reclamacaoFinal = Boolean(reclamacao);

  const houveCorrecao =
    !sugestao ||
    sugestao.setor !== setor.codigo ||
    sugestao.categoria !== categoria ||
    Boolean(sugestao.reclamacao) !== reclamacaoFinal;

  const justificativaLimpa = justificativa?.trim() ?? '';
  if (houveCorrecao && justificativaLimpa.length < 10) {
    throw erroValidacao(
      'A justificativa (10 a 500 caracteres) é obrigatória quando há correção da sugestão da IA.',
      null,
      'JUSTIFICATIVA_OBRIGATORIA'
    );
  }

  const justificativaFinal =
    justificativaLimpa.length >= 10
      ? justificativaLimpa
      : 'Sugestão da IA confirmada pelo revisor.';

  const temRisco =
    Boolean(sugestao?.risco) ||
    detectarSinaisDeRisco(atendimento.mensagem).detectado;

  const prioridade = calcularPrioridade({
    categoria: /** @type {string} */ (categoria),
    reclamacao: reclamacaoFinal,
    risco: temRisco,
  });

  const atualizado = await db.transaction(async (trx) => {
    const [row] = await trx('atendimentos')
      .where({ id, versao })
      .update({
        status: ESTADOS.ENCAMINHADO,
        setor_id: setor.id,
        departamento_id: setor.departamento_id,
        categoria,
        reclamacao: reclamacaoFinal,
        prioridade,
        responsavel_id: null,
        versao: trx.raw('versao + 1'),
        atualizado_em: trx.fn.now(),
      })
      .returning('*');

    if (!row) {
      return null;
    }

    await trx('revisoes').insert({
      atendimento_id: id,
      revisor_id: usuario.id,
      setor_final_id: setor.id,
      categoria_final: categoria,
      reclamacao_final: reclamacaoFinal,
      justificativa: justificativaFinal,
      candidato_teste: houveCorrecao,
    });

    await trx('eventos').insert({
      atendimento_id: id,
      tipo: 'REVISAO_ENCAMINHADA',
      autor_id: usuario.id,
      autor_tipo: 'usuario',
      dados: {
        setor: setor.codigo,
        categoria,
        reclamacao: reclamacaoFinal,
        prioridade,
        candidato_teste: houveCorrecao,
      },
    });

    return row;
  });

  if (!atualizado) {
    throw erroConflito(
      'Conflito de versão: o atendimento foi atualizado por outro usuário.',
      'CONFLITO_VERSAO'
    );
  }

  return atualizado;
}

