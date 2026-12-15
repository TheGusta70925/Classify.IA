import { ZodError } from 'zod';

/**
 * Standard application error carrying HTTP status and structured error payload.
 */
export class AppError extends Error {
  /**
   * @param {object} params
   * @param {number} params.statusCode
   * @param {string} params.codigo
   * @param {string} params.mensagem
   * @param {unknown} [params.detalhes]
   */
  constructor({ statusCode, codigo, mensagem, detalhes = null }) {
    super(mensagem);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.codigo = codigo;
    this.mensagem = mensagem;
    this.detalhes = detalhes;
  }
}

/**
 * @param {string} mensagem
 * @param {unknown} [detalhes]
 * @param {string} [codigo]
 */
export function erroValidacao(
  mensagem,
  detalhes = null,
  codigo = 'VALIDACAO_INVALIDA'
) {
  return new AppError({ statusCode: 400, codigo, mensagem, detalhes });
}

/**
 * @param {string} [mensagem]
 * @param {string} [codigo]
 */
export function erroNaoAutenticado(
  mensagem = 'Autenticação necessária.',
  codigo = 'NAO_AUTENTICADO'
) {
  return new AppError({ statusCode: 401, codigo, mensagem });
}

/**
 * @param {string} [mensagem]
 * @param {string} [codigo]
 */
export function erroProibido(
  mensagem = 'Acesso negado.',
  codigo = 'ACESSO_NEGADO'
) {
  return new AppError({ statusCode: 403, codigo, mensagem });
}

/**
 * @param {string} [mensagem]
 * @param {string} [codigo]
 */
export function erroNaoEncontrado(
  mensagem = 'Recurso não encontrado.',
  codigo = 'NAO_ENCONTRADO'
) {
  return new AppError({ statusCode: 404, codigo, mensagem });
}

/**
 * @param {string} mensagem
 * @param {string} [codigo]
 * @param {unknown} [detalhes]
 */
export function erroConflito(
  mensagem,
  codigo = 'CONFLITO',
  detalhes = null
) {
  return new AppError({ statusCode: 409, codigo, mensagem, detalhes });
}

/**
 * Registers the global Fastify error handler returning `{ codigo, mensagem, detalhes }`.
 *
 * @param {import('fastify').FastifyInstance} app
 */
export function registerErrorHandler(app) {
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        codigo: error.codigo,
        mensagem: error.mensagem,
        detalhes: error.detalhes,
      });
    }

    if (error instanceof ZodError) {
      const detalhes = error.issues.map((issue) => ({
        campo: issue.path.join('.'),
        mensagem: issue.message,
      }));
      return reply.status(400).send({
        codigo: 'VALIDACAO_INVALIDA',
        mensagem: 'Dados de entrada inválidos.',
        detalhes,
      });
    }

    if (
      error &&
      typeof error === 'object' &&
      'statusCode' in error &&
      typeof error.statusCode === 'number' &&
      error.statusCode >= 400 &&
      error.statusCode < 500
    ) {
      return reply.status(error.statusCode).send({
        codigo: 'REQUISICAO_INVALIDA',
        mensagem: 'Requisição inválida.',
        detalhes: null,
      });
    }

    app.log.error({ err: error }, 'Erro interno não tratado');

    return reply.status(500).send({
      codigo: 'ERRO_INTERNO',
      mensagem: 'Ocorreu um erro interno inesperado.',
      detalhes: null,
    });
  });
}

