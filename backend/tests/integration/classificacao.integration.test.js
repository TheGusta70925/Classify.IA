import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { randomUUID } from 'node:crypto';
import { PgBoss } from 'pg-boss';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ESTADOS } from '../../src/modules/atendimentos/estados.js';
import {
  ErroIAIndisponivel,
  processarClassificacao,
  reenfileirarAtendimentosParados,
} from '../../src/modules/classificacao/index.js';
import { buildApp } from '../../src/server.js';
import { loadConfig } from '../../src/shared/config.js';
import { createDb } from '../../src/shared/db.js';
import { iniciarWorker } from '../../src/worker.js';

/**
 * Polls a condition until it returns a truthy value or times out.
 *
 * @template T
 * @param {() => Promise<T | null | false | undefined>} fn
 * @param {number} [timeoutMs]
 * @returns {Promise<T>}
 */
async function esperarAte(fn, timeoutMs = 15000) {
  const inicio = Date.now();
  while (Date.now() - inicio < timeoutMs) {
    const val = await fn();
    if (val) return val;
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error(`Timeout após ${timeoutMs}ms aguardando condição`);
}

describe('classificacao pipeline, pg-boss worker, and failure recovery', () => {
  /** @type {import('@testcontainers/postgresql').StartedPostgreSqlContainer} */
  let container;
  /** @type {import('knex').Knex} */
  let db;
  /** @type {PgBoss} */
  let boss;
  /** @type {import('fastify').FastifyInstance} */
  let app;
  /** @type {{ parar: () => Promise<void> }} */
  let workerHandle;

  beforeAll(async () => {
    container = await new PostgreSqlContainer('postgres:17-alpine').start();
    const connectionUri = container.getConnectionUri();
    db = createDb(connectionUri);

    await db.migrate.latest();
    await db.seed.run();

    boss = new PgBoss(connectionUri);
    const cfg = loadConfig({
      NODE_ENV: 'test',
      DATABASE_URL: connectionUri,
      AI_SHADOW_MODE: 'false',
      REQUEUE_STUCK_MINUTES: '5',
    });

    const adaptadorSimulado = {
      modelo: 'gemini-2.5-flash-simulado',
      versaoPrompt: 'v1',
      async classificar(textoMascarado) {
        // Ensures PII was masked before reaching the AI adapter
        expect(textoMascarado).not.toContain('123.456.789-01');
        expect(textoMascarado).toContain('[CPF]');
        return {
          setor: 'financeiro',
          categoria: 'solicitacao',
          reclamacao: true,
          risco: false,
          assunto: 'Cobrança duplicada na fatura',
        };
      },
    };

    workerHandle = await iniciarWorker({
      db,
      boss,
      adaptadorIA: adaptadorSimulado,
      config: cfg,
    });

    app = await buildApp({
      db,
      boss,
      enableQueue: true,
      config: cfg,
    });
  }, 60000);

  afterAll(async () => {
    if (app) {
      await app.close();
    }
    if (workerHandle) {
      await workerHandle.parar();
    }
    if (boss) {
      await boss.stop();
    }
    if (db) {
      await db.destroy();
    }
    if (container) {
      await container.stop();
    }
  });

  it('creates an atendimento (202), enqueues on pg-boss, masks PII, classifies, and routes to ENCAMINHADO', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/v1/atendimentos',
      headers: { 'idempotency-key': randomUUID() },
      payload: {
        nome: 'Mariana Costa',
        email: 'mariana@exemplo.com',
        mensagem:
          'Meu CPF 123.456.789-01 foi cobrado duas vezes este mês na fatura.',
        canal: 'CHAT',
      },
    });

    expect(res.statusCode).toBe(202);
    const { protocolo } = res.json();

    const atualizado = await esperarAte(async () => {
      const row = await db('atendimentos').where({ protocolo }).first();
      return row && row.status === ESTADOS.ENCAMINHADO ? row : null;
    });

    expect(atualizado.prioridade).toBe('alta');
    expect(atualizado.categoria).toBe('solicitacao');
    expect(atualizado.reclamacao).toBe(true);
    expect(atualizado.assunto).toBe('Cobrança duplicada na fatura');

    const classificacoes = await db('classificacoes').where({
      atendimento_id: atualizado.id,
    });
    expect(classificacoes).toHaveLength(1);
    expect(classificacoes[0].erro).toBeNull();
    expect(classificacoes[0].modelo).toBe('gemini-2.5-flash-simulado');

    const eventos = await db('eventos')
      .where({ atendimento_id: atualizado.id })
      .orderBy('criado_em', 'asc');
    expect(eventos.map((e) => e.tipo)).toEqual([
      'ATENDIMENTO_CRIADO',
      'CLASSIFICACAO_INICIADA',
      'ATENDIMENTO_CLASSIFICADO',
    ]);
  });

  it('routes to EM_REVISAO in shadow mode preserving AI suggestion', async () => {
    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-SOMBRA000001',
        idempotency_key: randomUUID(),
        nome: 'Pedro Alves',
        email: 'pedro@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Não consigo entrar na minha conta desde ontem à noite.',
        status: ESTADOS.RECEBIDO,
      })
      .returning('*');

    const decisao = await processarClassificacao(
      db,
      {
        modelo: 'mock',
        versaoPrompt: 'v1',
        async classificar() {
          return {
            setor: 'suporte_tecnico',
            categoria: 'problema',
            reclamacao: false,
            risco: false,
            assunto: 'Erro ao acessar conta',
          };
        },
      },
      { atendimentoId: atendimento.id, modoSombra: true }
    );

    expect(decisao.destino).toBe(ESTADOS.EM_REVISAO);
    const row = await db('atendimentos').where({ id: atendimento.id }).first();
    expect(row.status).toBe(ESTADOS.EM_REVISAO);
    expect(row.setor_id).not.toBeNull();
    expect(row.departamento_id).not.toBeNull();
  });

  it('keeps ticket in AGUARDANDO_IA on AI outage and processes it after recovery (RN-07)', async () => {
    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-OUTAGE000001',
        idempotency_key: randomUUID(),
        nome: 'Lucas Lima',
        email: 'lucas@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Quero cancelar e pedir reembolso de cobrança indevida.',
        status: ESTADOS.RECEBIDO,
      })
      .returning('*');

    await expect(
      processarClassificacao(
        db,
        {
          modelo: 'gemini-2.5-flash',
          versaoPrompt: 'v1',
          async classificar() {
            throw new ErroIAIndisponivel('HTTP 503');
          },
        },
        { atendimentoId: atendimento.id, modoSombra: false }
      )
    ).rejects.toBeInstanceOf(ErroIAIndisponivel);

    const emEspera = await db('atendimentos')
      .where({ id: atendimento.id })
      .first();
    expect(emEspera.status).toBe(ESTADOS.AGUARDANDO_IA);

    // Simulates periodic recovery job re-enqueuing stuck AGUARDANDO_IA tickets
    await db('atendimentos')
      .where({ id: atendimento.id })
      .update({ atualizado_em: new Date(Date.now() - 10 * 60 * 1000) });

    const reenfileirados = await reenfileirarAtendimentosParados(db, boss, {
      minutosParado: 5,
    });
    expect(reenfileirados).toBeGreaterThanOrEqual(1);

    // Also verifies recovery when AI comes back
    const decisao = await processarClassificacao(
      db,
      {
        modelo: 'gemini-2.5-flash',
        versaoPrompt: 'v1',
        async classificar() {
          return {
            setor: 'financeiro',
            categoria: 'solicitacao',
            reclamacao: true,
            risco: false,
            assunto: 'Reembolso de cobrança',
          };
        },
      },
      { atendimentoId: atendimento.id, modoSombra: false }
    );

    expect(decisao.destino).toBe(ESTADOS.ENCAMINHADO);
    const final = await db('atendimentos').where({ id: atendimento.id }).first();
    expect(final.status).toBe(ESTADOS.ENCAMINHADO);
  });

  it('sends ticket to EM_REVISAO after 3 malformed AI responses (RN-13)', async () => {
    const [atendimento] = await db('atendimentos')
      .insert({
        protocolo: 'ATD-MALFORM00001',
        idempotency_key: randomUUID(),
        nome: 'Carla Dias',
        email: 'carla@exemplo.com',
        canal: 'CHAT',
        mensagem: 'Preciso de ajuda com um assunto qualquer da minha conta.',
        status: ESTADOS.RECEBIDO,
      })
      .returning('*');

    let chamadas = 0;
    const decisao = await processarClassificacao(
      db,
      {
        modelo: 'gemini-2.5-flash',
        versaoPrompt: 'v1',
        async classificar() {
          chamadas += 1;
          return { setor: 'invalido', campoExtra: 123 };
        },
      },
      { atendimentoId: atendimento.id, modoSombra: false }
    );

    expect(chamadas).toBe(3);
    expect(decisao).toEqual({
      destino: ESTADOS.EM_REVISAO,
      motivo: 'RESPOSTA_FORA_DO_PADRAO',
    });

    const tentativas = await db('classificacoes').where({
      atendimento_id: atendimento.id,
    });
    expect(tentativas).toHaveLength(3);

    const row = await db('atendimentos').where({ id: atendimento.id }).first();
    expect(row.status).toBe(ESTADOS.EM_REVISAO);
  });
});

