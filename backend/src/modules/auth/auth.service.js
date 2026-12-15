import { createHash, randomBytes } from 'node:crypto';
import { erroNaoAutenticado } from '../../shared/erros.js';
import {
  buscarSessaoValida,
  buscarUsuarioPorEmail,
  criarSessao,
  revogarSessao,
} from './auth.repository.js';
import { verificarSenha } from './password.js';

/**
 * Computes the SHA-256 hex digest of a session token.
 *
 * @param {string} token
 * @returns {string}
 */
export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Authenticates a user by email and password and creates a database session.
 *
 * @param {import('knex').Knex} db
 * @param {{ email: string, senha: string }} credentials
 * @param {{ sessionTtlHours: number }} options
 */
export async function login(db, { email, senha }, { sessionTtlHours }) {
  const usuario = await buscarUsuarioPorEmail(db, email);

  if (!usuario || !usuario.ativo) {
    throw erroNaoAutenticado('E-mail ou senha inválidos.', 'CREDENCIAIS_INVALIDAS');
  }

  const senhaValida = await verificarSenha(senha, usuario.senha_hash);
  if (!senhaValida) {
    throw erroNaoAutenticado('E-mail ou senha inválidos.', 'CREDENCIAIS_INVALIDAS');
  }

  const token = randomBytes(32).toString('hex');
  const csrfToken = randomBytes(32).toString('hex');
  const expiraEm = new Date(Date.now() + sessionTtlHours * 60 * 60 * 1000);

  await criarSessao(db, {
    usuarioId: usuario.id,
    tokenHash: hashToken(token),
    csrfToken,
    expiraEm,
  });

  return {
    token,
    csrfToken,
    expiraEm,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
      departamento_id: usuario.departamento_id,
    },
  };
}

/**
 * Revokes a session corresponding to the given raw session token.
 *
 * @param {import('knex').Knex} db
 * @param {string} token
 */
export async function logout(db, token) {
  if (!token) {
    return;
  }

  await revogarSessao(db, hashToken(token));
}

/**
 * Validates a raw session token and returns session and user metadata.
 *
 * @param {import('knex').Knex} db
 * @param {string} token
 */
export async function autenticarSessao(db, token) {
  if (!token) {
    return null;
  }

  const row = await buscarSessaoValida(db, hashToken(token));
  if (!row) {
    return null;
  }

  return {
    sessao: {
      id: row.sessao_id,
      csrfToken: row.csrf_token,
      expiraEm: row.expira_em,
    },
    usuario: {
      id: row.usuario_id,
      nome: row.nome,
      email: row.email,
      perfil: row.perfil,
      departamento_id: row.departamento_id,
    },
  };
}

