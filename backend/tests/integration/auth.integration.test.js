import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { buildApp } from '../../src/server.js';
import { loadConfig } from '../../src/shared/config.js';
import { createDb } from '../../src/shared/db.js';

describe('database migrations, seeds, and auth integration', () => {
  /** @type {import('@testcontainers/postgresql').StartedPostgreSqlContainer} */
  let container;
  /** @type {import('knex').Knex} */
  let db;
  /** @type {import('fastify').FastifyInstance} */
  let app;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start();
    db = createDb(container.getConnectionUri());

    await db.migrate.latest();
    await db.seed.run();
    // Run seeds a second time to verify idempotency
    await db.seed.run();

    app = await buildApp({
      db,
      config: loadConfig({
        NODE_ENV: 'test',
        CORS_ORIGIN: 'http://localhost:5173',
        SESSION_TTL_HOURS: '8',
      }),
    });
  }, 60000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (db) {
      await db.destroy();
    }
    if (container) {
      await container.stop();
    }
  });

  it('creates expected initial seed data idempotently', async () => {
    const [{ count: deptCount }] = await db('departamentos').count('* as count');
    const [{ count: setorCount }] = await db('setores').count('* as count');
    const [{ count: userCount }] = await db('usuarios').count('* as count');
    const [{ count: configCount }] = await db('configuracoes').count('* as count');

    expect(Number(deptCount)).toBe(4);
    expect(Number(setorCount)).toBe(4);
    expect(Number(userCount)).toBe(5);
    expect(Number(configCount)).toBe(1);
  });

  it('logs in, sets HttpOnly session cookie + csrf cookie, accesses /me, and revokes on /logout', async () => {
    const loginRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'admin@classify.local',
        senha: process.env.SEED_DEFAULT_PASSWORD || 'Senha@123',
      },
    });

    expect(loginRes.statusCode).toBe(200);
    const loginBody = loginRes.json();
    expect(loginBody.usuario.email).toBe('admin@classify.local');
    expect(loginBody.usuario.perfil).toBe('administrador');
    expect(loginBody.usuario).not.toHaveProperty('senha_hash');
    expect(typeof loginBody.csrfToken).toBe('string');

    const sessionCookie = loginRes.cookies.find((c) => c.name === 'session_id');
    const csrfCookie = loginRes.cookies.find((c) => c.name === 'csrf_token');

    expect(sessionCookie).toBeDefined();
    expect(sessionCookie.httpOnly).toBe(true);
    expect(csrfCookie).toBeDefined();
    expect(csrfCookie.httpOnly).toBeFalsy();

    const meRes = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      cookies: { session_id: sessionCookie.value },
    });

    expect(meRes.statusCode).toBe(200);
    expect(meRes.json().usuario.email).toBe('admin@classify.local');

    // Logout without CSRF header must fail with 403
    const logoutNoCsrf = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      cookies: { session_id: sessionCookie.value },
    });
    expect(logoutNoCsrf.statusCode).toBe(403);
    expect(logoutNoCsrf.json().codigo).toBe('CSRF_INVALIDO');

    // Logout with CSRF header succeeds with 204
    const logoutRes = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/logout',
      cookies: { session_id: sessionCookie.value },
      headers: { 'x-csrf-token': loginBody.csrfToken },
    });
    expect(logoutRes.statusCode).toBe(204);

    // Revoked session can no longer access /me
    const meAfterLogout = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
      cookies: { session_id: sessionCookie.value },
    });
    expect(meAfterLogout.statusCode).toBe(401);
  });

  it('rejects invalid credentials (401), unknown fields (400), and unauthenticated /me (401)', async () => {
    const badLogin = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: { email: 'admin@classify.local', senha: 'SenhaErrada@123' },
    });
    expect(badLogin.statusCode).toBe(401);
    expect(badLogin.json()).toMatchObject({
      codigo: 'CREDENCIAIS_INVALIDAS',
      detalhes: null,
    });

    const extraField = await app.inject({
      method: 'POST',
      url: '/api/v1/auth/login',
      payload: {
        email: 'admin@classify.local',
        senha: 'Senha@123',
        campoExtra: 'nao-permitido',
      },
    });
    expect(extraField.statusCode).toBe(400);
    expect(extraField.json().codigo).toBe('VALIDACAO_INVALIDA');

    const unauthMe = await app.inject({
      method: 'GET',
      url: '/api/v1/auth/me',
    });
    expect(unauthMe.statusCode).toBe(401);
  });

  it('rolls back all migrations cleanly and reapplies them', async () => {
    await db.migrate.rollback(undefined, true);
    await db.migrate.latest();
    await db.seed.run();

    const [{ count }] = await db('usuarios').count('* as count');
    expect(Number(count)).toBe(5);
  });
});

