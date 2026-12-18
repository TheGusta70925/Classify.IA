/**
 * Parses comma-separated automatic sector codes or returns `null` when empty.
 *
 * @param {string | undefined} raw
 * @returns {string[] | null}
 */
function parseAutoSectors(raw) {
  if (!raw || raw.trim().length === 0) {
    return null;
  }

  const list = raw
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  return list.length > 0 ? list : null;
}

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
    aiProvider: (env.AI_PROVIDER ?? 'gemini').trim().toLowerCase(),
    aiApiKey: env.AI_API_KEY ?? '',
    aiModel: env.AI_MODEL || 'gemini-2.5-flash',
    aiBaseUrl: env.AI_BASE_URL ?? '',
    aiTimeoutMs: Number(env.AI_TIMEOUT_MS ?? 15000),
    aiShadowMode: env.AI_SHADOW_MODE !== 'false',
    aiAutoSectors: parseAutoSectors(env.AI_AUTO_SECTORS),
    requeueStuckMinutes: Number(env.REQUEUE_STUCK_MINUTES ?? 5),
    langfusePublicKey: env.LANGFUSE_PUBLIC_KEY ?? '',
    langfuseSecretKey: env.LANGFUSE_SECRET_KEY ?? '',
    langfuseBaseUrl: env.LANGFUSE_BASE_URL || 'https://cloud.langfuse.com',
    langfuseEnabled:
      env.LANGFUSE_ENABLED !== 'false' &&
      Boolean(env.LANGFUSE_PUBLIC_KEY && env.LANGFUSE_SECRET_KEY),
  };
}
