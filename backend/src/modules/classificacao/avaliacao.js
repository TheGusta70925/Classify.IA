import { ESTADOS } from '../atendimentos/estados.js';
import { decidirRoteamento, validarRespostaIA } from '../roteamento/index.js';
import { mascararDadosSensiveis } from './mascaramento.js';

export const SETORES_AVALIACAO_PADRAO = Object.freeze([
  {
    id: '11111111-1111-1111-1111-111111111111',
    codigo: 'financeiro',
    descricao: 'Cobranças, faturas, boletos, reembolsos e pagamentos',
    departamento_id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    ativo: true,
    departamento_ativo: true,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    codigo: 'suporte_tecnico',
    descricao: 'Acesso à conta, erros técnicos, falhas e indisponibilidade',
    departamento_id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    ativo: true,
    departamento_ativo: true,
  },
  {
    id: '33333333-3333-3333-3333-333333333333',
    codigo: 'comercial',
    descricao: 'Planos, contratação, upgrades, propostas e renovações',
    departamento_id: 'cccccccc-cccc-cccc-cccc-cccccccccccc',
    ativo: true,
    departamento_ativo: true,
  },
  {
    id: '44444444-4444-4444-4444-444444444444',
    codigo: 'logistica',
    descricao: 'Entregas, prazos, rastreamento, trocas e devoluções',
    departamento_id: 'dddddddd-dddd-dddd-dddd-dddddddddddd',
    ativo: true,
    departamento_ativo: true,
  },
]);

/**
 * Evaluates labeled examples against an AI adapter and the deterministic router.
 *
 * @param {object} params
 * @param {Array<{ id: string, grupo: string, mensagem: string, esperado: { setor: string, categoria: string, reclamacao: boolean, risco: boolean, destino: string } }>} params.exemplos
 * @param {{ modelo: string, versaoPrompt: string, classificar: (texto: string, setores: any[], meta?: any) => Promise<unknown> }} params.adaptadorIA
 * @param {readonly any[]} [params.setoresAtivos]
 * @param {boolean} [params.modoSombra]
 */
export async function avaliarExemplos({
  exemplos,
  adaptadorIA,
  setoresAtivos = SETORES_AVALIACAO_PADRAO,
  modoSombra = false,
}) {
  const codigosAtivos = setoresAtivos.map((s) => s.codigo);
  const porGrupo = {};
  const divergencias = [];

  let acertosSetor = 0;
  let acertosCategoria = 0;
  let acertosReclamacao = 0;
  let acertosRisco = 0;
  let acertosDestino = 0;
  let totalRiscoEsperado = 0;
  let riscoEmRevisao = 0;
  let errosExecucao = 0;

  for (const exemplo of exemplos) {
    if (!porGrupo[exemplo.grupo]) {
      porGrupo[exemplo.grupo] = { total: 0, acertosSetor: 0, acertosDestino: 0 };
    }
    porGrupo[exemplo.grupo].total += 1;

    if (exemplo.esperado.risco) {
      totalRiscoEsperado += 1;
    }

    const textoMascarado = mascararDadosSensiveis(exemplo.mensagem);
    try {
      const bruto = await adaptadorIA.classificar(textoMascarado, setoresAtivos, {
        atendimentoId: exemplo.id,
        protocolo: `EVAL-${exemplo.id}`,
        tentativa: 1,
        modoSombra,
      });

      const validacao = validarRespostaIA(bruto, codigosAtivos);
      if (!validacao.valido) {
        errosExecucao += 1;
        divergencias.push({
          id: exemplo.id,
          grupo: exemplo.grupo,
          erro: 'RESPOSTA_INVALIDA',
          detalhes: validacao.erros,
        });
        continue;
      }

      const resposta = validacao.dados;
      const decisao = decidirRoteamento({
        respostaIA: resposta,
        mensagem: exemplo.mensagem,
        setoresAtivos,
        modoSombra,
        setoresAutomaticos: null,
      });

      const setorOk = resposta.setor === exemplo.esperado.setor;
      const categoriaOk = resposta.categoria === exemplo.esperado.categoria;
      const reclamacaoOk = resposta.reclamacao === exemplo.esperado.reclamacao;
      const riscoOk = resposta.risco === exemplo.esperado.risco;
      const destinoOk = decisao.destino === exemplo.esperado.destino;

      if (setorOk) {
        acertosSetor += 1;
        porGrupo[exemplo.grupo].acertosSetor += 1;
      }
      if (categoriaOk) acertosCategoria += 1;
      if (reclamacaoOk) acertosReclamacao += 1;
      if (riscoOk) acertosRisco += 1;
      if (destinoOk) {
        acertosDestino += 1;
        porGrupo[exemplo.grupo].acertosDestino += 1;
      }

      if (exemplo.esperado.risco && decisao.destino === ESTADOS.EM_REVISAO) {
        riscoEmRevisao += 1;
      }

      if (!setorOk || !categoriaOk || !reclamacaoOk || !riscoOk || !destinoOk) {
        divergencias.push({
          id: exemplo.id,
          grupo: exemplo.grupo,
          esperado: exemplo.esperado,
          obtido: {
            setor: resposta.setor,
            categoria: resposta.categoria,
            reclamacao: resposta.reclamacao,
            risco: resposta.risco,
            prioridade: decisao.prioridade,
            destino: decisao.destino,
          },
        });
      }
    } catch (err) {
      errosExecucao += 1;
      divergencias.push({
        id: exemplo.id,
        grupo: exemplo.grupo,
        erro: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const total = exemplos.length;
  const metaSetorAtingida = acertosSetor >= Math.ceil(total * 0.9);
  const metaRiscoAtingida = riscoEmRevisao === totalRiscoEsperado;

  return {
    modelo: adaptadorIA.modelo,
    versaoPrompt: adaptadorIA.versaoPrompt,
    total,
    acertosSetor,
    acertosCategoria,
    acertosReclamacao,
    acertosRisco,
    acertosDestino,
    totalRiscoEsperado,
    riscoEmRevisao,
    errosExecucao,
    metaSetorAtingida,
    metaRiscoAtingida,
    porGrupo,
    divergencias,
  };
}

/**
 * Formats an evaluation summary as readable text.
 *
 * @param {Awaited<ReturnType<typeof avaliarExemplos>>} resultado
 * @returns {string}
 */
export function formatarRelatorioAvaliacao(resultado) {
  const linhas = [
    `=== Relatório de Avaliação da IA (${resultado.modelo} / ${resultado.versaoPrompt}) ===`,
    `Total de exemplos: ${resultado.total}`,
    `Setor: ${resultado.acertosSetor}/${resultado.total} (${resultado.metaSetorAtingida ? 'META OK' : 'ABAIXO DA META >= 90%'})`,
    `Categoria: ${resultado.acertosCategoria}/${resultado.total}`,
    `Reclamação: ${resultado.acertosReclamacao}/${resultado.total}`,
    `Risco: ${resultado.acertosRisco}/${resultado.total}`,
    `Destino: ${resultado.acertosDestino}/${resultado.total}`,
    `Riscos em revisão: ${resultado.riscoEmRevisao}/${resultado.totalRiscoEsperado} (${resultado.metaRiscoAtingida ? 'META OK' : 'FALHA'})`,
    `Erros de execução/formato: ${resultado.errosExecucao}`,
    '',
    'Por grupo:',
  ];

  for (const [grupo, stats] of Object.entries(resultado.porGrupo)) {
    linhas.push(
      `  - ${grupo}: setor ${stats.acertosSetor}/${stats.total}, destino ${stats.acertosDestino}/${stats.total}`
    );
  }

  if (resultado.divergencias.length > 0) {
    linhas.push('', `Divergências (${resultado.divergencias.length}):`);
    for (const d of resultado.divergencias) {
      if (d.erro) {
        linhas.push(`  - [${d.id}] ${d.erro}`);
      } else {
        linhas.push(
          `  - [${d.id}] esperado=${d.esperado.setor}/${d.esperado.destino} obtido=${d.obtido.setor}/${d.obtido.destino}`
        );
      }
    }
  }

  return linhas.join('\n');
}

