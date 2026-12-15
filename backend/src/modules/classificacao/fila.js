import { ESTADOS } from '../atendimentos/estados.js';

export const FILA_CLASSIFICACAO = 'classificar-atendimento';
export const FILA_REENFILEIRAR_PARADOS = 'reenfileirar-atendimentos-parados';

const ESTADOS_PARADOS = [
  ESTADOS.RECEBIDO,
  ESTADOS.CLASSIFICANDO,
  ESTADOS.AGUARDANDO_IA,
];

/**
 * Ensures pg-boss queues exist with exponential backoff retry configuration.
 *
 * @param {import('pg-boss').PgBoss} boss
 */
export async function garantirFilas(boss) {
  await boss.createQueue(FILA_CLASSIFICACAO, {
    retryLimit: 3,
    retryDelay: 5,
    retryBackoff: true,
    retryDelayMax: 300,
  });

  await boss.createQueue(FILA_REENFILEIRAR_PARADOS, {
    retryLimit: 1,
  });
}

/**
 * Enqueues an atendimento classification job idempotently via singletonKey.
 *
 * @param {import('pg-boss').PgBoss} boss
 * @param {string} atendimentoId
 */
export async function enfileirarClassificacao(boss, atendimentoId) {
  return boss.send(
    FILA_CLASSIFICACAO,
    { atendimentoId },
    { singletonKey: atendimentoId }
  );
}

/**
 * Finds atendimentos stuck in RECEBIDO, CLASSIFICANDO, or AGUARDANDO_IA
 * beyond `minutosParado` and re-enqueues them for classification.
 *
 * @param {import('knex').Knex} db
 * @param {import('pg-boss').PgBoss} boss
 * @param {{ minutosParado?: number }} [options]
 * @returns {Promise<number>}
 */
export async function reenfileirarAtendimentosParados(
  db,
  boss,
  { minutosParado = 5 } = {}
) {
  const limite = new Date(Date.now() - minutosParado * 60 * 1000);

  const parados = await db('atendimentos')
    .select('id')
    .whereIn('status', ESTADOS_PARADOS)
    .where('atualizado_em', '<', limite)
    .orderBy('atualizado_em', 'asc')
    .limit(100);

  let reenfileirados = 0;
  for (const item of parados) {
    const jobId = await enfileirarClassificacao(boss, item.id);
    if (jobId) {
      reenfileirados += 1;
    }
  }

  return reenfileirados;
}

