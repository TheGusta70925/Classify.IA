import { randomBytes } from 'node:crypto';

const ALFABETO = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const TAMANHO_CODIGO = 12;

/**
 * Generates an unpredictable, non-sequential public protocol (e.g. `ATD-9F3K7M2P8Q4X`).
 *
 * @returns {string}
 */
export function gerarProtocolo() {
  const bytes = randomBytes(TAMANHO_CODIGO);
  let codigo = '';

  for (let i = 0; i < TAMANHO_CODIGO; i += 1) {
    codigo += ALFABETO[bytes[i] % ALFABETO.length];
  }

  return `ATD-${codigo}`;
}

