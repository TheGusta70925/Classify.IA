/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('setores', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('departamento_id')
      .notNullable()
      .references('id')
      .inTable('departamentos')
      .onDelete('RESTRICT');
    table.string('codigo', 60).notNullable().unique();
    table.string('descricao', 255).notNullable();
    table.boolean('ativo').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('atualizado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('setores');
}

