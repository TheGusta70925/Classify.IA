import { ESTADOS } from '../atendimentos/estados.js';
import { calcularPrioridade } from './prioridade.js';
import { detectarSinaisDeRisco } from './risco.js';

export const MOTIVOS_ROTEAMENTO = Object.freeze({
  RISCO_DETECTADO: 'RISCO_DETECTADO',
  SETOR_REVISAO: 'SETOR_REVISAO',
  SETOR_INDISPONIVEL: 'SETOR_INDISPONIVEL',
  MODO_SOMBRA: 'MODO_SOMBRA',
  ENCAMINHAMENTO_AUTOMATICO: 'ENCAMINHAMENTO_AUTOMATICO',
});

/**
 * @typedef {object} SetorAtivo
 * @property {string} id
 * @property {string} codigo
 * @property {string} departamento_id
 * @property {boolean} [ativo]
 * @property {boolean} [departamento_ativo]
 */

/**
 * Pure deterministic routing engine (RN-02 to RN-06, RN-12, and shadow mode).
 *
 * @param {object} params
 * @param {{ setor: string, categoria: 'problema' | 'solicitacao' | 'informacao' | 'sugestao', reclamacao: boolean, risco: boolean, assunto: string }} params.respostaIA
 * @param {string} params.mensagem
 * @param {readonly SetorAtivo[]} params.setoresAtivos
 * @param {boolean} [params.modoSombra]
 * @param {readonly string[] | null} [params.setoresAutomaticos]
 */
export function decidirRoteamento({
  respostaIA,
  mensagem,
  setoresAtivos,
  modoSombra = true,
  setoresAutomaticos = null,
}) {
  const riscoCodigo = detectarSinaisDeRisco(mensagem);
  const riscoIA = Boolean(respostaIA.risco);
  const temRisco = riscoIA || riscoCodigo.detectado;

  const prioridade = calcularPrioridade({
    categoria: respostaIA.categoria,
    reclamacao: respostaIA.reclamacao,
    risco: temRisco,
  });

  const classificacao = {
    setor: respostaIA.setor,
    categoria: respostaIA.categoria,
    reclamacao: respostaIA.reclamacao,
    prioridade,
    assunto: respostaIA.assunto,
  };

  const detalhesRisco = {
    riscoIA,
    termosCodigo: riscoCodigo.termosEncontrados,
  };

  if (temRisco) {
    return {
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.RISCO_DETECTADO,
      prioridade,
      classificacao,
      setorId: null,
      departamentoId: null,
      detalhesRisco,
    };
  }

  if (respostaIA.setor === 'revisao') {
    return {
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.SETOR_REVISAO,
      prioridade,
      classificacao,
      setorId: null,
      departamentoId: null,
      detalhesRisco,
    };
  }

  const setorEncontrado = setoresAtivos.find(
    (s) =>
      s.codigo === respostaIA.setor &&
      s.ativo !== false &&
      s.departamento_ativo !== false &&
      Boolean(s.departamento_id)
  );

  if (!setorEncontrado) {
    return {
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.SETOR_INDISPONIVEL,
      prioridade,
      classificacao,
      setorId: null,
      departamentoId: null,
      detalhesRisco,
    };
  }

  const automaticoHabilitado =
    !modoSombra &&
    (setoresAutomaticos === null ||
      setoresAutomaticos.includes(setorEncontrado.codigo));

  if (!automaticoHabilitado) {
    return {
      destino: ESTADOS.EM_REVISAO,
      motivo: MOTIVOS_ROTEAMENTO.MODO_SOMBRA,
      prioridade,
      classificacao,
      setorId: setorEncontrado.id,
      departamentoId: setorEncontrado.departamento_id,
      detalhesRisco,
    };
  }

  return {
    destino: ESTADOS.ENCAMINHADO,
    motivo: MOTIVOS_ROTEAMENTO.ENCAMINHAMENTO_AUTOMATICO,
    prioridade,
    classificacao,
    setorId: setorEncontrado.id,
    departamentoId: setorEncontrado.departamento_id,
    detalhesRisco,
  };
}

