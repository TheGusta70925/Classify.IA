/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('revisoes', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table
      .uuid('atendimento_id')
      .notNullable()
      .references('id')
      .inTable('atendimentos')
      .onDelete('CASCADE');
    table
      .uuid('revisor_id')
      .notNullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('RESTRICT');
    table
      .uuid('setor_final_id')
      .nullable()
      .references('id')
      .inTable('setores')
      .onDelete('RESTRICT');
    table.string('categoria_final', 30).nullable();
    table.boolean('reclamacao_final').notNullable().defaultTo(false);
    table.string('justificativa', 500).notNullable();
    table.boolean('candidato_teste').notNullable().defaultTo(false);
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.check(
      "categoria_final IS NULL OR categoria_final IN ('problema', 'solicitacao', 'informacao', 'sugestao')",
      [],
      'chk_revisoes_categoria_final'
    );
    table.check(
      'char_length(trim(justificativa)) BETWEEN 10 AND 500',
      [],
      'chk_revisoes_justificativa_len'
    );
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('revisoes');
}

