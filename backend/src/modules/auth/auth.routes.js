import {
  CSRF_COOKIE_NAME,
  exigirAutenticacao,
  exigirCsrf,
  SESSION_COOKIE_NAME,
} from './auth.hooks.js';
import { loginSchema } from './auth.schemas.js';
import { login, logout } from './auth.service.js';

/**
 * Registers authentication routes (`/login`, `/logout`, `/me`).
 *
 * @param {import('fastify').FastifyInstance} app
 */
export async function authRoutes(app) {
  app.post('/login', async (request, reply) => {
    const credentials = loginSchema.parse(request.body);
    const { config, db } = app;

    const { token, csrfToken, expiraEm, usuario } = await login(db, credentials, {
      sessionTtlHours: config.sessionTtlHours,
    });

    const cookieSecure = config.isProduction || request.protocol === 'https';

    reply.setCookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: cookieSecure,
      expires: expiraEm,
    });

    reply.setCookie(CSRF_COOKIE_NAME, csrfToken, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      secure: cookieSecure,
      expires: expiraEm,
    });

    return reply.status(200).send({ usuario, csrfToken });
  });

  app.post(
    '/logout',
    { preHandler: [exigirAutenticacao, exigirCsrf] },
    async (request, reply) => {
      const token = request.cookies?.[SESSION_COOKIE_NAME];
      await logout(app.db, token);

      reply.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
      reply.clearCookie(CSRF_COOKIE_NAME, { path: '/' });

      return reply.status(204).send();
    }
  );

  app.get(
    '/me',
    { preHandler: [exigirAutenticacao] },
    async (request, reply) => {
      return reply.status(200).send({ usuario: request.usuario });
    }
  );
}

