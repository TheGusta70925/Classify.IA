import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const SCRYPT_N = 16384;
const KEY_LEN = 64;
const SALT_BYTES = 16;

/**
 * Derives a scrypt key buffer for a plaintext password and hex salt.
 *
 * @param {string} senha
 * @param {string} saltHex
 * @returns {Promise<Buffer>}
 */
function deriveKey(senha, saltHex) {
  return new Promise((resolve, reject) => {
    scrypt(senha, saltHex, KEY_LEN, { N: SCRYPT_N }, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve(derivedKey);
    });
  });
}

/**
 * Hashes a plaintext password using scrypt with a random salt.
 *
 * @param {string} senha
 * @returns {Promise<string>}
 */
export async function hashSenha(senha) {
  const saltHex = randomBytes(SALT_BYTES).toString('hex');
  const derivedKey = await deriveKey(senha, saltHex);
  return `scrypt$${saltHex}$${derivedKey.toString('hex')}`;
}

/**
 * Verifies a plaintext password against a stored `scrypt$<salt>$<hash>` string.
 *
 * @param {string} senha
 * @param {string} hashArmazenado
 * @returns {Promise<boolean>}
 */
export async function verificarSenha(senha, hashArmazenado) {
  if (typeof hashArmazenado !== 'string') {
    return false;
  }

  const parts = hashArmazenado.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const [, saltHex, hashHex] = parts;
  if (!saltHex || !hashHex) {
    return false;
  }

  const expected = Buffer.from(hashHex, 'hex');
  const actual = await deriveKey(senha, saltHex);

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

