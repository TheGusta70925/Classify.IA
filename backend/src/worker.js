import { PgBoss } from 'pg-boss';
import { pathToFileURL } from 'node:url';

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

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const boss = createWorker();

  const shutdown = async () => {
    await boss.stop();
    process.exit(0);
  };

  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);

  await boss.start();
}

