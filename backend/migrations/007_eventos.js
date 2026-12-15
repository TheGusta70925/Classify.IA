/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('eventos', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('atendimento_id')
      .notNullable()
      .references('id')
      .inTable('atendimentos')
      .onDelete('CASCADE');
    table.string('tipo', 60).notNullable();
    table
      .uuid('autor_id')
      .nullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('SET NULL');
    table.string('autor_tipo', 30).notNullable().defaultTo('sistema');
    table.jsonb('dados').notNullable().defaultTo(knex.raw("'{}'::jsonb"));
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.check(
      "autor_tipo IN ('sistema', 'usuario', 'cliente')",
      [],
      'chk_eventos_autor_tipo'
    );

    table.index(['atendimento_id', 'criado_em'], 'idx_eventos_atendimento_criado');
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('eventos');
}

