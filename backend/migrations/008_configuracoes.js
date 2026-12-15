/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('configuracoes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.integer('tempo_alerta_fila_minutos').notNullable().defaultTo(30);
    table
      .uuid('alterado_por_id')
      .nullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('SET NULL');
    table.timestamp('atualizado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.check('tempo_alerta_fila_minutos > 0', [], 'chk_configuracoes_tempo_alerta');
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('configuracoes');
}

