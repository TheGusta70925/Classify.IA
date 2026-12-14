import Fastify from 'fastify';
import { pathToFileURL } from 'node:url';

/**
 * Builds and configures the Fastify application instance.
 *
 * @returns {import('fastify').FastifyInstance}
 */
export function buildApp() {
  const app = Fastify({
    logger: true,
  });

  return app;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const app = buildApp();
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '0.0.0.0';

  await app.listen({ port, host });
}

