import { PgBoss } from 'pg-boss';
import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import Fastify from 'fastify';
import { pathToFileURL } from 'node:url';
import { adminRoutes } from './modules/admin/admin.routes.js';
import { atendimentosRoutes } from './modules/atendimentos/atendimentos.routes.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { revisaoRoutes } from './modules/revisao/revisao.routes.js';
import {
  enfileirarClassificacao,
  garantirFilas,
} from './modules/classificacao/fila.js';
import { loadConfig } from './shared/config.js';
import { createDb } from './shared/db.js';
import { registerErrorHandler } from './shared/erros.js';
import { createLoggerOptions } from './shared/logger.js';

/**
 * Builds and configures the Fastify application instance.
 *
 * @param {object} [options]
 * @param {import('knex').Knex} [options.db]
 * @param {ReturnType<typeof loadConfig>} [options.config]
 * @param {(atendimento: { id: string, protocolo: string }) => Promise<void> | void} [options.onEnfileirar]
 * @param {PgBoss} [options.boss]
 * @param {boolean} [options.enableQueue]
 * @returns {Promise<import('fastify').FastifyInstance>}
 */
export async function buildApp({
  db,
  config,
  onEnfileirar,
  boss,
  enableQueue,
} = {}) {
  const cfg = config ?? loadConfig();
  const ownsDb = !db;
  const dbInstance = db ?? createDb(cfg.databaseUrl);
  const shouldUseQueue =
    !onEnfileirar && (enableQueue ?? cfg.nodeEnv !== 'test');

  let bossInstance = boss ?? null;
  let ownsBoss = false;
  let enqueueHandler = onEnfileirar ?? null;

  if (shouldUseQueue) {
    if (!bossInstance) {
      bossInstance = new PgBoss(cfg.databaseUrl);
      ownsBoss = true;
      await bossInstance.start();
    }
    await garantirFilas(bossInstance);
    enqueueHandler = async (atendimento) => {
      await enfileirarClassificacao(bossInstance, atendimento.id);
    };
  }

  const app = Fastify({
    logger: createLoggerOptions(cfg.nodeEnv),
    trustProxy: true,
  });

  app.decorate('config', cfg);
  app.decorate('db', dbInstance);
  app.decorate('onEnfileirar', enqueueHandler);

  if (ownsBoss && bossInstance) {
    app.addHook('onClose', async () => {
      await bossInstance.stop();
    });
  }

  if (ownsDb) {
    app.addHook('onClose', async () => {
      await dbInstance.destroy();
    });
  }

  await app.register(cookie);
  await app.register(cors, {
    origin: cfg.corsOrigin,
    credentials: true,
  });

  registerErrorHandler(app);

  app.get('/api/v1/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(atendimentosRoutes, { prefix: '/api/v1/atendimentos' });
  await app.register(revisaoRoutes, { prefix: '/api/v1' });
  await app.register(adminRoutes, { prefix: '/api/v1' });

  return app;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const cfg = loadConfig();
  const app = await buildApp({ config: cfg });

  await app.listen({ port: cfg.port, host: cfg.host });
}
