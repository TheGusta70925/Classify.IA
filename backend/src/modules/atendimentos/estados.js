import { erroConflito } from '../../shared/erros.js';

export const ESTADOS = Object.freeze({
  RECEBIDO: 'RECEBIDO',
  CLASSIFICANDO: 'CLASSIFICANDO',
  AGUARDANDO_IA: 'AGUARDANDO_IA',
  EM_REVISAO: 'EM_REVISAO',
  ENCAMINHADO: 'ENCAMINHADO',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  RESOLVIDO: 'RESOLVIDO',
  DESCARTADO: 'DESCARTADO',
});

export const LISTA_ESTADOS = Object.freeze(Object.values(ESTADOS));

/**
 * Allowed state transitions according to docs/04-restricoes-e-comportamentos.md.
 *
 * @type {Readonly<Record<string, readonly string[]>>}
 */
export const TRANSICOES_PERMITIDAS = Object.freeze({
  [ESTADOS.RECEBIDO]: Object.freeze([ESTADOS.CLASSIFICANDO]),
  [ESTADOS.CLASSIFICANDO]: Object.freeze([
    ESTADOS.ENCAMINHADO,
    ESTADOS.EM_REVISAO,
    ESTADOS.AGUARDANDO_IA,
  ]),
  [ESTADOS.AGUARDANDO_IA]: Object.freeze([
    ESTADOS.CLASSIFICANDO,
    ESTADOS.EM_REVISAO,
  ]),
  [ESTADOS.EM_REVISAO]: Object.freeze([
    ESTADOS.ENCAMINHADO,
    ESTADOS.DESCARTADO,
  ]),
  [ESTADOS.ENCAMINHADO]: Object.freeze([
    ESTADOS.EM_ATENDIMENTO,
    ESTADOS.EM_REVISAO,
  ]),
  [ESTADOS.EM_ATENDIMENTO]: Object.freeze([
    ESTADOS.RESOLVIDO,
    ESTADOS.EM_REVISAO,
  ]),
  [ESTADOS.RESOLVIDO]: Object.freeze([]),
  [ESTADOS.DESCARTADO]: Object.freeze([]),
});

/**
 * Checks whether transitioning from `atual` to `proximo` is allowed.
 *
 * @param {string} atual
 * @param {string} proximo
 * @returns {boolean}
 */
export function podeTransicionar(atual, proximo) {
  const destinos = TRANSICOES_PERMITIDAS[atual];
  if (!destinos) {
    return false;
  }
  return destinos.includes(proximo);
}

/**
 * Validates a state transition and throws a 409 AppError if forbidden.
 *
 * @param {string} atual
 * @param {string} proximo
 */
export function validarTransicao(atual, proximo) {
  if (!podeTransicionar(atual, proximo)) {
    throw erroConflito(
      `Transição de estado inválida de ${atual} para ${proximo}.`,
      'TRANSICAO_INVALIDA',
      { atual, proximo }
    );
  }
}

/**
 * Maps internal ticket states to client-facing labels (docs/06-experiencia-do-usuario.md).
 *
 * @type {Readonly<Record<string, string>>}
 */
const STATUS_PUBLICO = Object.freeze({
  [ESTADOS.RECEBIDO]: 'Recebido',
  [ESTADOS.AGUARDANDO_IA]: 'Recebido',
  [ESTADOS.CLASSIFICANDO]: 'Em análise',
  [ESTADOS.EM_REVISAO]: 'Em análise',
  [ESTADOS.ENCAMINHADO]: 'Com o setor responsável',
  [ESTADOS.EM_ATENDIMENTO]: 'Com o setor responsável',
  [ESTADOS.RESOLVIDO]: 'Resolvido',
  [ESTADOS.DESCARTADO]: 'Encerrado',
});

/**
 * Returns the public status label for an internal ticket state.
 *
 * @param {string} statusInterno
 * @returns {string}
 */
export function mapearStatusPublico(statusInterno) {
  return STATUS_PUBLICO[statusInterno] ?? 'Em análise';
}

