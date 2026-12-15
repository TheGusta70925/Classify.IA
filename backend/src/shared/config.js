/**
 * Loads application configuration from environment variables.
 *
 * @param {NodeJS.ProcessEnv} [env]
 */
export function loadConfig(env = process.env) {
  const nodeEnv = env.NODE_ENV ?? 'development';

  return {
    nodeEnv,
    isProduction: nodeEnv === 'production',
    host: env.HOST ?? '0.0.0.0',
    port: Number(env.PORT ?? 3000),
    databaseUrl:
      env.DATABASE_URL ??
      'postgres://postgres:postgres@localhost:5432/atendimento',
    sessionSecret:
      env.SESSION_SECRET ??
      'dev-secret-change-in-production-with-at-least-32-chars',
    sessionTtlHours: Number(env.SESSION_TTL_HOURS ?? 8),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    rateLimitCreateMax: Number(env.RATE_LIMIT_CREATE_MAX ?? 30),
    rateLimitCreateWindowMs: Number(env.RATE_LIMIT_CREATE_WINDOW_MS ?? 60000),
  };
}

