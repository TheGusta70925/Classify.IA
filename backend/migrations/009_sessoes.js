/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('sessoes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('usuario_id')
      .notNullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('CASCADE');
    table.string('token_hash', 64).notNullable().unique();
    table.string('csrf_token', 64).notNullable();
    table.timestamp('expira_em', { useTz: true }).notNullable();
    table.timestamp('revogada_em', { useTz: true }).nullable();
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.index(['usuario_id'], 'idx_sessoes_usuario_id');
    table.index(['expira_em'], 'idx_sessoes_expira_em');
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('sessoes');
}

