/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('usuarios', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('nome', 120).notNullable();
    table.string('email', 254).notNullable().unique();
    table.text('senha_hash').notNullable();
    table.string('perfil', 30).notNullable();
    table
      .uuid('departamento_id')
      .nullable()
      .references('id')
      .inTable('departamentos')
      .onDelete('RESTRICT');
    table.boolean('ativo').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('atualizado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.check(
      "perfil IN ('atendente', 'revisor', 'administrador', 'gestor')",
      [],
      'chk_usuarios_perfil'
    );
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('usuarios');
}

