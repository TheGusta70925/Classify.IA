/**
 * Populates idempotent sample atendimentos across all seeded sectors
 * (Financeiro, Suporte Técnico, Comercial, Logística).
 *
 * @param {import('knex').Knex} knex
 */
export async function seed(knex) {
  const setores = await knex('setores').select('id', 'codigo', 'departamento_id');
  const setorPorCodigo = new Map(setores.map((s) => [s.codigo, s]));

  const usuarios = await knex('usuarios').select('id', 'email');
  const usuarioPorEmail = new Map(usuarios.map((u) => [u.email, u.id]));

  const agora = Date.now();
  const horasAtras = (horas) => new Date(agora - horas * 60 * 60 * 1000);

  const exemplos = [];

  for (const item of exemplos) {
    const setor = setorPorCodigo.get(item.setorCodigo);
    if (!setor) continue;

    const responsavelId = item.responsavelEmail
      ? usuarioPorEmail.get(item.responsavelEmail) ?? null
      : null;

    const [inserido] = await knex('atendimentos')
      .insert({
        protocolo: item.protocolo,
        idempotency_key: item.idempotency_key,
        nome: item.nome,
        email: item.email,
        canal: 'CHAT',
        mensagem: item.mensagem,
        status: item.status,
        assunto: item.assunto,
        prioridade: item.prioridade,
        setor_id: setor.id,
        categoria: item.categoria,
        reclamacao: item.reclamacao,
        departamento_id: setor.departamento_id,
        responsavel_id: responsavelId,
        versao: 1,
        criado_em: item.criado_em,
        atualizado_em: item.criado_em,
      })
      .onConflict('protocolo')
      .ignore()
      .returning(['id', 'protocolo', 'criado_em']);

    if (!inserido) continue;

    await knex('classificacoes').insert({
      atendimento_id: inserido.id,
      resposta: {
        setor: item.setorCodigo,
        categoria: item.categoria,
        reclamacao: item.reclamacao,
        risco: item.risco,
        assunto: item.assunto,
      },
      modelo: 'gemini-2.5-flash',
      versao_prompt: 'v1',
      duracao_ms: 420,
      criado_em: inserido.criado_em,
    });

    await knex('eventos').insert({
      atendimento_id: inserido.id,
      tipo: 'ATENDIMENTO_CRIADO',
      autor_tipo: 'cliente',
      dados: { protocolo: inserido.protocolo, canal: 'CHAT' },
      criado_em: inserido.criado_em,
    });
  }
}

