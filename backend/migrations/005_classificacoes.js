/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('classificacoes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('atendimento_id')
      .notNullable()
      .references('id')
      .inTable('atendimentos')
      .onDelete('CASCADE');
    table.jsonb('resposta').nullable();
    table.string('modelo', 100).notNullable();
    table.string('versao_prompt', 50).notNullable();
    table.integer('duracao_ms').nullable();
    table.text('erro').nullable();
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('classificacoes');
}

