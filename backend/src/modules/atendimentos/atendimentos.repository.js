import { ESTADOS } from './estados.js';

/**
 * Finds an atendimento by its idempotency key.
 *
 * @param {import('knex').Knex} db
 * @param {string} idempotencyKey
 */
export async function buscarPorIdempotencyKey(db, idempotencyKey) {
  return db('atendimentos')
    .select('id', 'protocolo', 'status', 'criado_em', 'atualizado_em')
    .where('idempotency_key', idempotencyKey)
    .first();
}

/**
 * Creates a new atendimento and its initial audit event inside a transaction,
 * handling duplicate Idempotency-Key idempotently.
 *
 * @param {import('knex').Knex} db
 * @param {object} dados
 * @param {string} dados.protocolo
 * @param {string} dados.idempotencyKey
 * @param {string} dados.nome
 * @param {string} dados.email
 * @param {string} dados.canal
 * @param {string} dados.mensagem
 */
export async function criarAtendimentoComEvento(
  db,
  { protocolo, idempotencyKey, nome, email, canal, mensagem }
) {
  const existente = await buscarPorIdempotencyKey(db, idempotencyKey);
  if (existente) {
    return { atendimento: existente, criado: false };
  }

  try {
    const atendimento = await db.transaction(async (trx) => {
      const [criado] = await trx('atendimentos')
        .insert({
          protocolo,
          idempotency_key: idempotencyKey,
          nome,
          email,
          canal,
          mensagem,
          status: ESTADOS.RECEBIDO,
          prioridade: 'normal',
          reclamacao: false,
          versao: 1,
        })
        .returning(['id', 'protocolo', 'status', 'criado_em', 'atualizado_em']);

      await trx('eventos').insert({
        atendimento_id: criado.id,
        tipo: 'ATENDIMENTO_CRIADO',
        autor_id: null,
        autor_tipo: 'cliente',
        dados: { canal },
      });

      return criado;
    });

    return { atendimento, criado: true };
  } catch (err) {
    if (
      err &&
      typeof err === 'object' &&
      'code' in err &&
      err.code === '23505'
    ) {
      const jaExistente = await buscarPorIdempotencyKey(db, idempotencyKey);
      if (jaExistente) {
        return { atendimento: jaExistente, criado: false };
      }
    }
    throw err;
  }
}

/**
 * Finds public status fields of an atendimento by protocol.
 *
 * @param {import('knex').Knex} db
 * @param {string} protocolo
 */
export async function buscarPorProtocolo(db, protocolo) {
  const row = await db('atendimentos as a')
    .leftJoin('departamentos as d', 'a.departamento_id', 'd.id')
    .select(
      'a.id',
      'a.protocolo',
      'a.status',
      'a.mensagem',
      'a.criado_em',
      'a.atualizado_em',
      'd.nome as departamento_nome'
    )
    .where('a.protocolo', protocolo)
    .first();

  if (!row) {
    return null;
  }

  const eventosChat = await db('eventos')
    .select('id', 'tipo', 'autor_tipo', 'dados', 'criado_em')
    .where('atendimento_id', row.id)
    .whereIn('tipo', [
      'MENSAGEM_ENVIADA',
      'ATENDIMENTO_CLASSIFICADO',
      'CLASSIFICACAO_FORA_DO_PADRAO',
    ])
    .orderBy('criado_em', 'asc');

  const mensagens = [
    {
      id: 'inicial',
      autor: 'cliente',
      autor_nome: 'Você',
      texto: row.mensagem,
      criado_em: row.criado_em,
    },
    ...eventosChat.map((ev) => {
      if (
        ev.tipo === 'ATENDIMENTO_CLASSIFICADO' ||
        ev.tipo === 'CLASSIFICACAO_FORA_DO_PADRAO'
      ) {
        const destino =
          ev.tipo === 'CLASSIFICACAO_FORA_DO_PADRAO' ||
          ev.dados?.destino === 'EM_REVISAO'
            ? 'revisão'
            : row.departamento_nome || ev.dados?.setor || 'atendimento';
        return {
          id: ev.id,
          autor: 'ia',
          autor_nome: 'Classify.IA · Triagem automática',
          texto: `Atendimento redirecionado para ${destino}.`,
          criado_em: ev.criado_em,
        };
      }

      return {
        id: ev.id,
        autor: ev.autor_tipo === 'cliente' ? 'cliente' : 'equipe',
        autor_nome:
          ev.autor_tipo === 'cliente'
            ? 'Você'
            : ev.dados?.autor_nome || 'Equipe',
        texto: ev.dados?.mensagem ?? '',
        criado_em: ev.criado_em,
      };
    }),
  ];

  return {
    protocolo: row.protocolo,
    status: row.status,
    criado_em: row.criado_em,
    atualizado_em: row.atualizado_em,
    mensagens,
  };
}

/**
 * Finds an atendimento by UUID.
 *
 * @param {import('knex').Knex} db
 * @param {string} id
 */
export async function buscarPorId(db, id) {
  return db('atendimentos').where('id', id).first();
}

/**
 * Finds an atendimento by UUID along with its ordered event history.
 *
 * @param {import('knex').Knex} db
 * @param {string} id
 */
export async function buscarPorIdComHistorico(db, id) {
  const atendimento = await buscarPorId(db, id);
  if (!atendimento) {
    return null;
  }

  const [eventos, ultimaClassificacao, revisoes] = await Promise.all([
    db('eventos')
      .select('id', 'tipo', 'autor_id', 'autor_tipo', 'dados', 'criado_em')
      .where('atendimento_id', id)
      .orderBy('criado_em', 'asc'),
    db('classificacoes')
      .select('id', 'resposta', 'modelo', 'versao_prompt', 'duracao_ms', 'erro', 'criado_em')
      .where('atendimento_id', id)
      .orderBy('criado_em', 'desc')
      .first(),
    db('revisoes')
      .select(
        'id',
        'revisor_id',
        'setor_final_id',
        'categoria_final',
        'reclamacao_final',
        'justificativa',
        'candidato_teste',
        'criado_em'
      )
      .where('atendimento_id', id)
      .orderBy('criado_em', 'asc'),
  ]);

  return {
    ...atendimento,
    eventos,
    ultima_classificacao: ultimaClassificacao ?? null,
    revisoes,
  };
}

/**
 * Lists atendimentos with filters, urgency-first ordering, and pagination.
 *
 * @param {import('knex').Knex} db
 * @param {object} filtros
 * @param {string} [filtros.status]
 * @param {string} [filtros.prioridade]
 * @param {string} [filtros.departamento_id]
 * @param {string} [filtros.setor_id]
 * @param {number} filtros.pagina
 * @param {number} filtros.limite
 */
export async function listarAtendimentos(
  db,
  { status, prioridade, departamento_id, setor_id, pagina, limite }
) {
  const applyFilters = (qb) => {
    if (status) qb.where('status', status);
    if (prioridade) qb.where('prioridade', prioridade);
    if (departamento_id) qb.where('departamento_id', departamento_id);
    if (setor_id) qb.where('setor_id', setor_id);
  };

  const [{ count }] = await db('atendimentos')
    .modify(applyFilters)
    .count('* as count');

  const itens = await db('atendimentos')
    .select(
      'id',
      'protocolo',
      'nome',
      'canal',
      'status',
      'assunto',
      'prioridade',
      'setor_id',
      'categoria',
      'reclamacao',
      'departamento_id',
      'responsavel_id',
      'versao',
      'criado_em',
      'atualizado_em'
    )
    .modify(applyFilters)
    .orderByRaw(
      "CASE prioridade WHEN 'urgente' THEN 1 WHEN 'alta' THEN 2 WHEN 'normal' THEN 3 ELSE 4 END ASC"
    )
    .orderBy('criado_em', 'asc')
    .limit(limite)
    .offset((pagina - 1) * limite);

  return {
    itens,
    total: Number(count),
    pagina,
    limite,
  };
}

/**
 * Updates an atendimento using optimistic locking on `versao` and records an audit event.
 * Returns `null` when the expected version no longer matches.
 *
 * @param {import('knex').Knex} db
 * @param {object} params
 * @param {string} params.id
 * @param {number} params.versaoEsperada
 * @param {Record<string, unknown>} params.patch
 * @param {{ tipo: string, autorId?: string | null, autorTipo?: string, dados?: Record<string, unknown> }} params.evento
 */
export async function atualizarComVersao(
  db,
  { id, versaoEsperada, patch, evento }
) {
  return db.transaction(async (trx) => {
    const [atualizado] = await trx('atendimentos')
      .where({ id, versao: versaoEsperada })
      .update({
        ...patch,
        versao: trx.raw('versao + 1'),
        atualizado_em: trx.fn.now(),
      })
      .returning('*');

    if (!atualizado) {
      return null;
    }

    await trx('eventos').insert({
      atendimento_id: id,
      tipo: evento.tipo,
      autor_id: evento.autorId ?? null,
      autor_tipo: evento.autorTipo ?? 'usuario',
      dados: evento.dados ?? {},
    });

    return atualizado;
  });
}

