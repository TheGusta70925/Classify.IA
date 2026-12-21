import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ESTADOS } from '../../src/modules/atendimentos/estados.js';
import { buildApp } from '../../src/server.js';
import { loadConfig } from '../../src/shared/config.js';
import { createDb } from '../../src/shared/db.js';

/**
 * Helper to log in a seeded user via `app.inject` and return cookie + CSRF token.
 *
 * @param {import('fastify').FastifyInstance} app
 * @param {string} email
 */
async function loginAs(app, email) {
  const res = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: {
      email,
      senha: process.env.SEED_DEFAULT_PASSWORD || 'Senha@123',
    },
  });
  expect(res.statusCode).toBe(200);
  const body = res.json();
  const sessionCookie = res.cookies.find((c) => c.name === 'session_id');
  return {
    cookie: sessionCookie.value,
    csrfToken: body.csrfToken,
    usuario: body.usuario,
  };
}

describe('atendimentos creation, protocol lookup, state transitions, and concurrency', () => {
  /** @type {import('@testcontainers/postgresql').StartedPostgreSqlContainer} */
  let container;
  /** @type {import('knex').Knex} */
  let db;
  /** @type {import('fastify').FastifyInstance} */
  let app;
  /** @type {Array<{ id: string, protocolo: string }>} */
  const enfileirados = [];

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start();
    db = createDb(container.getConnectionUri());

    await db.migrate.latest();
    await db.seed.run();

    app = await buildApp({
      db,
      config: loadConfig({
        NODE_ENV: 'test',
        CORS_ORIGIN: 'http://localhost:5173',
        SESSION_TTL_HOURS: '8',
        RATE_LIMIT_CREATE_MAX: '5',
        RATE_LIMIT_CREATE_WINDOW_MS: '60000',
      }),
      onEnfileirar: (item) => {
        enfileirados.push(item);
      },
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

  it('creates an atendimento (202), enforces Idempotency-Key, and exposes only public status by protocol', async () => {
    const idempotencyKey = randomUUID();
    const payload = {
      nome: 'João Pereira',
      email: 'joao@exemplo.com',
      mensagem: 'Fui cobrado duas vezes na fatura deste mês, preciso de estorno.',
      canal: 'CHAT',
    };

    const res1 = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      headers: { 'idempotency-key': idempotencyKey },
      payload,
    });

    expect(res1.statusCode).toBe(202);
    const body1 = res1.json();
    expect(body1.protocolo).toMatch(/^ATD-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{12}$/);
    expect(body1.status).toBe('Recebido');
    expect(enfileirados).toHaveLength(1);

    // Duplicate request with same Idempotency-Key must return the same protocol and not enqueue again
    const res2 = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      headers: { 'idempotency-key': idempotencyKey },
      payload,
    });

    expect(res2.statusCode).toBe(202);
    expect(res2.json().protocolo).toBe(body1.protocolo);
    expect(enfileirados).toHaveLength(1);

    const [{ count }] = await db('atendimentos')
      .where('idempotency_key', idempotencyKey)
      .count('* as count');
    expect(Number(count)).toBe(1);

    // Public protocol lookup must not leak internal fields
    const pubRes = await app.inject({
      method: 'GET',
      url: `/api/v1/atendimentos/protocolo/${body1.protocolo}`,
    });

    expect(pubRes.statusCode).toBe(200);
    const pubBody = pubRes.json();
    expect(Object.keys(pubBody).sort()).toEqual([
      'atualizado_em',
      'criado_em',
      'mensagens',
      'protocolo',
      'status',
    ]);
    expect(pubBody.status).toBe('Recebido');
    expect(pubBody).not.toHaveProperty('email');
    expect(pubBody).not.toHaveProperty('mensagem');
    expect(pubBody).not.toHaveProperty('id');
  });

  it('rejects invalid inputs (400) and enforces rate limit (429) on creation', async () => {
    const missingHeader = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      payload: {
        nome: 'Ana',
        email: 'ana@exemplo.com',
        mensagem: 'Preciso de ajuda com minha assinatura.',
      },
    });
    expect(missingHeader.statusCode).toBe(400);
    expect(missingHeader.json().codigo).toBe('VALIDACAO_INVALIDA');

    const invalidChannel = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        nome: 'Ana',
        email: 'ana@exemplo.com',
        mensagem: 'Preciso de ajuda com minha assinatura.',
        canal: 'WEB',
      },
    });
    expect(invalidChannel.statusCode).toBe(400);

    // Exhaust remaining rate limit (5 requests/min from same IP: 2 in previous test + 2 above = 4 so far)
    const fifth = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        nome: 'Carlos',
        email: 'carlos@exemplo.com',
        mensagem: 'Não consigo acessar minha conta desde ontem.',
      },
    });
    expect(fifth.statusCode).toBe(202);

    const sixth = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        nome: 'Carlos',
        email: 'carlos@exemplo.com',
        mensagem: 'Tentando enviar novamente após atingir o limite.',
      },
    });
    expect(sixth.statusCode).toBe(429);
    expect(sixth.json().codigo).toBe('LIMITE_REQUISICOES');
  });

  it('enforces department isolation, optimistic concurrency (409), and valid state transitions', async () => {
    const fin = await loginAs(app, 'atendente.financeiro@classify.local');
    const sup = await loginAs(app, 'atendente.suporte@classify.local');
    const rev = await loginAs(app, 'revisor@classify.local');

    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-TESTE0000001',
        idempotency_key: randomUUID(),
        nome: 'Cliente Teste',
        email: 'cliente@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Cobrança indevida no cartão cadastrado na conta.',
        status: ESTADOS.ENCAMINHADO,
        prioridade: 'alta',
        departamento_id: fin.usuario.departamento_id,
        versao: 1,
      })
      .returning('*');

    // Attendant from another department cannot view or claim it (403)
    const forbiddenDetail = await app.inject({
      method: 'GET',
      url: `/api/v1/atendimentos/${atendimento.id}`,
      cookies: { session_id: sup.cookie },
    });
    expect(forbiddenDetail.statusCode).toBe(403);
    expect(forbiddenDetail.json().codigo).toBe('DEPARTAMENTO_NAO_AUTORIZADO');

    // Invalid transition: cannot resolve directly from ENCAMINHADO (409)
    const invalidResolve = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/resolver`,
      cookies: { session_id: fin.cookie },
      headers: { 'x-csrf-token': fin.csrfToken },
      payload: { versao: 1 },
    });
    expect(invalidResolve.statusCode).toBe(409);
    expect(invalidResolve.json().codigo).toBe('TRANSICAO_INVALIDA');

    // Financeiro attendant claims it: ENCAMINHADO -> EM_ATENDIMENTO (versao 1 -> 2)
    const claimRes = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/assumir`,
      cookies: { session_id: fin.cookie },
      headers: { 'x-csrf-token': fin.csrfToken },
      payload: { versao: 1 },
    });
    expect(claimRes.statusCode).toBe(200);
    expect(claimRes.json().status).toBe(ESTADOS.EM_ATENDIMENTO);
    expect(claimRes.json().versao).toBe(2);

    // Stale versao (1) fails with 409 CONFLITO_VERSAO on devolver
    const staleDevolver = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/devolver`,
      cookies: { session_id: fin.cookie },
      headers: { 'x-csrf-token': fin.csrfToken },
      payload: {
        motivo: 'Assunto envolve erro técnico no portal de pagamento.',
        versao: 1,
      },
    });
    expect(staleDevolver.statusCode).toBe(409);
    expect(staleDevolver.json().codigo).toBe('CONFLITO_VERSAO');

    // Devolver with current versao (2) transitions EM_ATENDIMENTO -> EM_REVISAO (versao 3)
    const devolverRes = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/devolver`,
      cookies: { session_id: fin.cookie },
      headers: { 'x-csrf-token': fin.csrfToken },
      payload: {
        motivo: 'Assunto envolve erro técnico no portal de pagamento.',
        versao: 2,
      },
    });
    expect(devolverRes.statusCode).toBe(200);
    expect(devolverRes.json().status).toBe(ESTADOS.EM_REVISAO);
    expect(devolverRes.json().responsavel_id).toBeNull();
    expect(devolverRes.json().versao).toBe(3);

    // Reviewer claims it with versao 3 -> succeeds (versao 4)
    const revClaim = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/assumir`,
      cookies: { session_id: rev.cookie },
      headers: { 'x-csrf-token': rev.csrfToken },
      payload: { versao: 3 },
    });
    expect(revClaim.statusCode).toBe(200);
    expect(revClaim.json().responsavel_id).toBe(rev.usuario.id);
    expect(revClaim.json().versao).toBe(4);

    // Detail endpoint includes event history
    const detailRes = await app.inject({
      method: 'GET',
      url: `/api/v1/atendimentos/${atendimento.id}`,
      cookies: { session_id: rev.cookie },
    });
    expect(detailRes.statusCode).toBe(200);
    const tipos = detailRes.json().eventos.map((e) => e.tipo);
    expect(tipos).toEqual([
      'ATENDIMENTO_ASSUMIDO',
      'ATENDIMENTO_DEVOLVIDO',
      'REVISAO_ASSUMIDA',
    ]);
  });
});

