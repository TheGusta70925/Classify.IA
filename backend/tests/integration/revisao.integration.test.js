import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ESTADOS } from '../../src/modules/atendimentos/estados.js';
import { buildApp } from '../../src/server.js';
import { loadConfig } from '../../src/shared/config.js';
import { createDb } from '../../src/shared/db.js';

/**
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

describe('revisao endpoint, sectors list, and candidate test capture', () => {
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

    app = await buildApp({
      db,
      config: loadConfig({
        NODE_ENV: 'test',
        CORS_ORIGIN: 'http://localhost:5173',
      }),
    });
  }, 60000);

  afterAll(async () => {
    if (app) await app.close();
    if (db) await db.destroy();
    if (container) await container.stop();
  });

  it('lists active sectors and exposes ultima_classificacao + revisoes on detail endpoint', async () => {
    const rev = await loginAs(app, 'revisor@classify.local');

    const setoresRes = await app.inject({
      method: 'GET',
      url: '/api/v1/setores',
      cookies: { session_id: rev.cookie },
    });
    expect(setoresRes.statusCode).toBe(200);
    const setores = setoresRes.json().itens;
    expect(setores.length).toBeGreaterThanOrEqual(4);
    expect(setores[0]).toHaveProperty('departamento_nome');

    const setorFin = setores.find((s) => s.codigo === 'financeiro');
    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-REV000000001',
        idempotency_key: randomUUID(),
        nome: 'Cliente Revisão',
        email: 'cliente.rev@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Fui cobrado duas vezes neste mês na minha assinatura.',
        status: ESTADOS.EM_REVISAO,
        prioridade: 'alta',
        setor_id: setorFin.id,
        categoria: 'solicitacao',
        reclamacao: true,
        departamento_id: setorFin.departamento_id,
        versao: 1,
      })
      .returning('*');

    await db('classificacoes').insert({
      atendimento_id: atendimento.id,
      resposta: {
        setor: 'financeiro',
        categoria: 'solicitacao',
        reclamacao: true,
        risco: false,
        assunto: 'Cobrança duplicada',
      },
      modelo: 'gemini-2.5-flash',
      versao_prompt: 'v1',
      duracao_ms: 120,
      erro: null,
    });

    const detailRes = await app.inject({
      method: 'GET',
      url: `/api/v1/atendimentos/${atendimento.id}`,
      cookies: { session_id: rev.cookie },
    });
    expect(detailRes.statusCode).toBe(200);
    const detail = detailRes.json();
    expect(detail.ultima_classificacao).not.toBeNull();
    expect(detail.ultima_classificacao.resposta.setor).toBe('financeiro');
    expect(detail.revisoes).toEqual([]);

    // Confirming AI suggestion transitions EM_REVISAO -> ENCAMINHADO with candidato_teste = false
    const confirmRes = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/revisao`,
      cookies: { session_id: rev.cookie },
      headers: { 'x-csrf-token': rev.csrfToken },
      payload: {
        acao: 'encaminhar',
        versao: 1,
        setor_id: setorFin.id,
        categoria: 'solicitacao',
        reclamacao: true,
      },
    });
    expect(confirmRes.statusCode).toBe(200);
    expect(confirmRes.json().status).toBe(ESTADOS.ENCAMINHADO);
    expect(confirmRes.json().versao).toBe(2);

    const revisaoRow = await db('revisoes')
      .where({ atendimento_id: atendimento.id })
      .first();
    expect(revisaoRow.candidato_teste).toBe(false);
  });

  it('requires justification when correcting AI suggestion and flags candidato_teste = true (RN-08, RN-15)', async () => {
    const rev = await loginAs(app, 'revisor@classify.local');
    const fin = await loginAs(app, 'atendente.financeiro@classify.local');
    const setores = await db('setores').select('id', 'codigo', 'departamento_id');
    const setorFin = setores.find((s) => s.codigo === 'financeiro');
    const setorSup = setores.find((s) => s.codigo === 'suporte_tecnico');

    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-REV000000002',
        idempotency_key: randomUUID(),
        nome: 'Cliente Correção',
        email: 'correcao@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Não consigo baixar a nota fiscal por erro no portal.',
        status: ESTADOS.EM_REVISAO,
        prioridade: 'normal',
        setor_id: setorFin.id,
        categoria: 'informacao',
        reclamacao: false,
        departamento_id: setorFin.departamento_id,
        versao: 1,
      })
      .returning('*');

    await db('classificacoes').insert({
      atendimento_id: atendimento.id,
      resposta: {
        setor: 'financeiro',
        categoria: 'informacao',
        reclamacao: false,
        risco: false,
        assunto: 'Nota fiscal',
      },
      modelo: 'gemini-2.5-flash',
      versao_prompt: 'v1',
      duracao_ms: 100,
    });

    // Attendant cannot review (403)
    const forbidden = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/revisao`,
      cookies: { session_id: fin.cookie },
      headers: { 'x-csrf-token': fin.csrfToken },
      payload: {
        acao: 'encaminhar',
        versao: 1,
        setor_id: setorSup.id,
        categoria: 'problema',
        reclamacao: true,
        justificativa: 'Erro técnico no portal ao gerar PDF.',
      },
    });
    expect(forbidden.statusCode).toBe(403);

    // Correction without justification fails with 400
    const missingJust = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/revisao`,
      cookies: { session_id: rev.cookie },
      headers: { 'x-csrf-token': rev.csrfToken },
      payload: {
        acao: 'encaminhar',
        versao: 1,
        setor_id: setorSup.id,
        categoria: 'problema',
        reclamacao: true,
      },
    });
    expect(missingJust.statusCode).toBe(400);
    expect(missingJust.json().codigo).toBe('JUSTIFICATIVA_OBRIGATORIA');

    // Stale version fails with 409
    const staleVersion = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/revisao`,
      cookies: { session_id: rev.cookie },
      headers: { 'x-csrf-token': rev.csrfToken },
      payload: {
        acao: 'encaminhar',
        versao: 99,
        setor_id: setorSup.id,
        categoria: 'problema',
        reclamacao: true,
        justificativa: 'Erro técnico no portal ao gerar PDF.',
      },
    });
    expect(staleVersion.statusCode).toBe(409);
    expect(staleVersion.json().codigo).toBe('CONFLITO_VERSAO');

    // Valid correction succeeds, updates priority to alta, and marks candidato_teste = true
    const ok = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/revisao`,
      cookies: { session_id: rev.cookie },
      headers: { 'x-csrf-token': rev.csrfToken },
      payload: {
        acao: 'encaminhar',
        versao: 1,
        setor_id: setorSup.id,
        categoria: 'problema',
        reclamacao: true,
        justificativa: 'Erro técnico no portal ao gerar PDF.',
      },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().status).toBe(ESTADOS.ENCAMINHADO);
    expect(ok.json().prioridade).toBe('alta');
    expect(ok.json().setor_id).toBe(setorSup.id);

    const revisaoRow = await db('revisoes')
      .where({ atendimento_id: atendimento.id })
      .first();
    expect(revisaoRow.candidato_teste).toBe(true);
  });

  it('discards spam tickets transitioning EM_REVISAO -> DESCARTADO', async () => {
    const rev = await loginAs(app, 'revisor@classify.local');

    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-REV000000003',
        idempotency_key: randomUUID(),
        nome: 'Spammer',
        email: 'spam@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Compre seguidores baratos clicando neste link promocional agora!',
        status: ESTADOS.EM_REVISAO,
        prioridade: 'baixa',
        versao: 1,
      })
      .returning('*');

    const res = await app.inject({
      method: 'POST',
      url: `/api/v1/atendimentos/${atendimento.id}/revisao`,
      cookies: { session_id: rev.cookie },
      headers: { 'x-csrf-token': rev.csrfToken },
      payload: {
        acao: 'descartar',
        versao: 1,
        justificativa: 'Spam comercial sem relação com atendimento.',
      },
    });

    expect(res.statusCode).toBe(200);
    expect(res.json().status).toBe(ESTADOS.DESCARTADO);
  });
});

