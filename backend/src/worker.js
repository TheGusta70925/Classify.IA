import { PgBoss } from 'pg-boss';
import { pathToFileURL } from 'node:url';
import {
  criarAdaptadorIA,
  FILA_CLASSIFICACAO,
  FILA_REENFILEIRAR_PARADOS,
  garantirFilas,
  processarClassificacao,
  reenfileirarAtendimentosParados,
} from './modules/classificacao/index.js';
import { loadConfig } from './shared/config.js';
import { createDb } from './shared/db.js';
import { criarClienteLangfuse, encerrarLangfuse } from './shared/langfuse.js';

/**
 * Creates a pg-boss worker instance configured with the given PostgreSQL connection string.
 *
 * @param {string} [connectionString]
 * @returns {PgBoss}
 */
export function createWorker(
  connectionString = process.env.DATABASE_URL ||
    'postgres://postgres:postgres@localhost:5432/atendimento'
) {
  return new PgBoss(connectionString);
}

/**
 * Starts the pg-boss worker, registers classification and recovery handlers,
 * and schedules periodic re-enqueuing of stuck tickets.
 *
 * @param {object} [options]
 * @param {import('knex').Knex} [options.db]
 * @param {PgBoss} [options.boss]
 * @param {{ modelo: string, versaoPrompt: string, classificar: (texto: string, setores: any[]) => Promise<unknown> }} [options.adaptadorIA]
 * @param {ReturnType<typeof loadConfig>} [options.config]
 */
export async function iniciarWorker({
  db,
  boss,
  adaptadorIA,
  config,
} = {}) {
  const cfg = config ?? loadConfig();
  const ownsDb = !db;
  const ownsBoss = !boss;
  const dbInstance = db ?? createDb(cfg.databaseUrl);
  const bossInstance = boss ?? createWorker(cfg.databaseUrl);
  const langfuseClient = adaptadorIA ? null : criarClienteLangfuse(cfg);
  const adaptador =
    adaptadorIA ?? criarAdaptadorIA(cfg, { langfuse: langfuseClient });

  bossInstance.on('error', (err) => {
    console.error('[worker] Erro no pg-boss:', err.message);
  });

  await bossInstance.start();
  await garantirFilas(bossInstance);

  await bossInstance.work(FILA_CLASSIFICACAO, async (jobs) => {
    for (const job of jobs) {
      const atendimentoId = job?.data?.atendimentoId;
      if (!atendimentoId) continue;

      await processarClassificacao(dbInstance, adaptador, {
        atendimentoId,
        modoSombra: cfg.aiShadowMode,
        setoresAutomaticos: cfg.aiAutoSectors,
      });
    }
  });

  await bossInstance.work(FILA_REENFILEIRAR_PARADOS, async () => {
    await reenfileirarAtendimentosParados(dbInstance, bossInstance, {
      minutosParado: cfg.requeueStuckMinutes,
    });
  });

  await bossInstance.schedule(FILA_REENFILEIRAR_PARADOS, '*/2 * * * *');

  const parar = async () => {
    await encerrarLangfuse(langfuseClient);
    if (ownsBoss) {
      await bossInstance.stop();
    }
    if (ownsDb) {
      await dbInstance.destroy();
    }
  };

  return {
    boss: bossInstance,
    db: dbInstance,
    parar,
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const { parar } = await iniciarWorker();

  const shutdown = async () => {
    await parar();
    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}
