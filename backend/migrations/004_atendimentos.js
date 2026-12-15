/**
 * @param {import('knex').Knex} knex
 */
export async function up(knex) {
  await knex.schema.createTable('atendimentos', (table) => {
    table.uuid('id').primary().defaultTo(knex.raw('gen_random_uuid()'));
    table.string('protocolo', 32).notNullable().unique();
    table.uuid('idempotency_key').notNullable().unique();
    table.string('nome', 120).notNullable();
    table.string('email', 254).notNullable();
    table.string('canal', 20).notNullable().defaultTo('CHAT');
    table.text('mensagem').notNullable();
    table.string('status', 30).notNullable().defaultTo('RECEBIDO');
    table.string('assunto', 120).nullable();
    table.string('prioridade', 20).notNullable().defaultTo('normal');
    table
      .uuid('setor_id')
      .nullable()
      .references('id')
      .inTable('setores')
      .onDelete('RESTRICT');
    table.string('categoria', 30).nullable();
    table.boolean('reclamacao').notNullable().defaultTo(false);
    table
      .uuid('departamento_id')
      .nullable()
      .references('id')
      .inTable('departamentos')
      .onDelete('RESTRICT');
    table
      .uuid('responsavel_id')
      .nullable()
      .references('id')
      .inTable('usuarios')
      .onDelete('RESTRICT');
    table.integer('versao').notNullable().defaultTo(1);
    table.timestamp('criado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());
    table.timestamp('atualizado_em', { useTz: true }).notNullable().defaultTo(knex.fn.now());

    table.check(
      'char_length(trim(nome)) BETWEEN 2 AND 120',
      [],
      'chk_atendimentos_nome_len'
    );
    table.check("canal IN ('CHAT')", [], 'chk_atendimentos_canal');
    table.check(
      'char_length(trim(mensagem)) BETWEEN 10 AND 5000',
      [],
      'chk_atendimentos_mensagem_len'
    );
    table.check(
      "status IN ('RECEBIDO', 'CLASSIFICANDO', 'AGUARDANDO_IA', 'EM_REVISAO', 'ENCAMINHADO', 'EM_ATENDIMENTO', 'RESOLVIDO', 'DESCARTADO')",
      [],
      'chk_atendimentos_status'
    );
    table.check(
      "prioridade IN ('baixa', 'normal', 'alta', 'urgente')",
      [],
      'chk_atendimentos_prioridade'
    );
    table.check(
      "categoria IS NULL OR categoria IN ('problema', 'solicitacao', 'informacao', 'sugestao')",
      [],
      'chk_atendimentos_categoria'
    );
    table.check('versao >= 1', [], 'chk_atendimentos_versao');

    table.index(['status'], 'idx_atendimentos_status');
    table.index(['departamento_id', 'status'], 'idx_atendimentos_depto_status');
    table.index(['prioridade', 'criado_em'], 'idx_atendimentos_prioridade_criado');
  });
}

/**
 * @param {import('knex').Knex} knex
 */
export async function down(knex) {
  await knex.schema.dropTableIfExists('atendimentos');
}

