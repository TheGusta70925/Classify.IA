/**
 * Finds a user by email (case-insensitive).
 *
 * @param {import('knex').Knex} db
 * @param {string} email
 */
export async function buscarUsuarioPorEmail(db, email) {
  return db('usuarios')
    .select('id', 'nome', 'email', 'senha_hash', 'perfil', 'departamento_id', 'ativo')
    .whereRaw('LOWER(email) = ?', [email.toLowerCase()])
    .first();
}

/**
 * Persists a new user session.
 *
 * @param {import('knex').Knex} db
 * @param {object} params
 * @param {string} params.usuarioId
 * @param {string} params.tokenHash
 * @param {string} params.csrfToken
 * @param {Date} params.expiraEm
 */
export async function criarSessao(db, { usuarioId, tokenHash, csrfToken, expiraEm }) {
  const [sessao] = await db('sessoes')
    .insert({
      usuario_id: usuarioId,
      token_hash: tokenHash,
      csrf_token: csrfToken,
      expira_em: expiraEm,
    })
    .returning(['id', 'usuario_id', 'csrf_token', 'expira_em']);

  return sessao;
}

/**
 * Finds an active, non-expired session joined with an active user.
 *
 * @param {import('knex').Knex} db
 * @param {string} tokenHash
 */
export async function buscarSessaoValida(db, tokenHash) {
  return db('sessoes as s')
    .innerJoin('usuarios as u', 's.usuario_id', 'u.id')
    .select(
      's.id as sessao_id',
      's.csrf_token',
      's.expira_em',
      'u.id as usuario_id',
      'u.nome',
      'u.email',
      'u.perfil',
      'u.departamento_id'
    )
    .where('s.token_hash', tokenHash)
    .whereNull('s.revogada_em')
    .where('s.expira_em', '>', db.fn.now())
    .where('u.ativo', true)
    .first();
}

/**
 * Revokes an existing session by token hash.
 *
 * @param {import('knex').Knex} db
 * @param {string} tokenHash
 */
export async function revogarSessao(db, tokenHash) {
  await db('sessoes')
    .where('token_hash', tokenHash)
    .whereNull('revogada_em')
    .update({ revogada_em: db.fn.now() });
}

