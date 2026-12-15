import { timingSafeEqual } from 'node:crypto';
import { erroNaoAutenticado, erroProibido } from '../../shared/erros.js';
import { autenticarSessao } from './auth.service.js';

export const SESSION_COOKIE_NAME = 'session_id';
export const CSRF_COOKIE_NAME = 'csrf_token';
export const CSRF_HEADER_NAME = 'x-csrf-token';

/**
 * Fastify preHandler that validates the session cookie and populates `request.usuario` and `request.sessao`.
 *
 * @param {import('fastify').FastifyRequest} request
 */
export async function exigirAutenticacao(request) {
  const token = request.cookies?.[SESSION_COOKIE_NAME];
  if (!token) {
    throw erroNaoAutenticado();
  }

  const resultado = await autenticarSessao(request.server.db, token);
  if (!resultado) {
    throw erroNaoAutenticado('Sessão inválida ou expirada.', 'SESSAO_INVALIDA');
  }

  request.usuario = resultado.usuario;
  request.sessao = resultado.sessao;
}

/**
 * Fastify preHandler that validates the CSRF header against the authenticated session token.
 *
 * @param {import('fastify').FastifyRequest} request
 */
export async function exigirCsrf(request) {
  const headerValue = request.headers?.[CSRF_HEADER_NAME];
  const expected = request.sessao?.csrfToken;

  if (typeof headerValue !== 'string' || typeof expected !== 'string') {
    throw erroProibido('Token CSRF inválido ou ausente.', 'CSRF_INVALIDO');
  }

  const receivedBuf = Buffer.from(headerValue);
  const expectedBuf = Buffer.from(expected);

  if (
    receivedBuf.length !== expectedBuf.length ||
    !timingSafeEqual(receivedBuf, expectedBuf)
  ) {
    throw erroProibido('Token CSRF inválido ou ausente.', 'CSRF_INVALIDO');
  }
}

/**
 * Creates a Fastify preHandler restricting access to specific user profiles.
 *
 * @param {...string} perfis
 * @returns {import('fastify').preHandlerAsyncHookHandler}
 */
export function exigirPerfis(...perfis) {
  return async (request) => {
    if (!request.usuario || !perfis.includes(request.usuario.perfil)) {
      throw erroProibido('Você não tem permissão para esta ação.', 'SEM_PERMISSAO');
    }
  };
}

/**
 * Creates a Fastify preHandler ensuring attendants only access resources of their own department.
 *
 * @param {(request: import('fastify').FastifyRequest) => string | null | undefined | Promise<string | null | undefined>} obterDepartamentoId
 * @returns {import('fastify').preHandlerAsyncHookHandler}
 */
export function exigirMesmoDepartamento(obterDepartamentoId) {
  return async (request) => {
    if (!request.usuario) {
      throw erroNaoAutenticado();
    }

    if (request.usuario.perfil !== 'atendente') {
      return;
    }

    const departamentoAlvo = await obterDepartamentoId(request);
    if (!departamentoAlvo || request.usuario.departamento_id !== departamentoAlvo) {
      throw erroProibido(
        'Acesso restrito ao próprio departamento.',
        'DEPARTAMENTO_NAO_AUTORIZADO'
      );
    }
  };
}

