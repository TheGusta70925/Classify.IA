export const PRIORIDADES = Object.freeze({
  BAIXA: 'baixa',
  NORMAL: 'normal',
  ALTA: 'alta',
  URGENTE: 'urgente',
});

/**
 * Deterministic priority lookup table (docs/03-validacoes.md).
 *
 * @param {{ categoria: string, reclamacao: boolean, risco: boolean }} params
 * @returns {'baixa' | 'normal' | 'alta' | 'urgente'}
 */
export function calcularPrioridade({ categoria, reclamacao, risco }) {
  if (risco) {
    return PRIORIDADES.URGENTE;
  }

  if (categoria === 'problema' || categoria === 'solicitacao') {
    return reclamacao ? PRIORIDADES.ALTA : PRIORIDADES.NORMAL;
  }

  if (categoria === 'informacao' || categoria === 'sugestao') {
    return reclamacao ? PRIORIDADES.NORMAL : PRIORIDADES.BAIXA;
  }

  throw new RangeError(`Categoria inválida para cálculo de prioridade: ${categoria}`);
}

