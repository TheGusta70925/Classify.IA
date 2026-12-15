import { AppError } from './erros.js';

/**
 * Creates a sliding-window in-memory rate limiter preHandler keyed by client IP.
 *
 * @param {{ max: number, windowMs: number }} options
 * @returns {import('fastify').preHandlerAsyncHookHandler}
 */
export function createRateLimiter({ max, windowMs }) {
  /** @type {Map<string, number[]>} */
  const hitsByKey = new Map();

  return async (request) => {
    const key = request.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - windowMs;

    const existing = hitsByKey.get(key) ?? [];
    const recent = existing.filter((ts) => ts > cutoff);

    if (recent.length >= max) {
      hitsByKey.set(key, recent);
      throw new AppError({
        statusCode: 429,
        codigo: 'LIMITE_REQUISICOES',
        mensagem: 'Muitas requisições. Tente novamente em instantes.',
      });
    }

    recent.push(now);
    hitsByKey.set(key, recent);
  };
}

