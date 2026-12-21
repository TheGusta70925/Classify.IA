import { erroConflito, erroNaoEncontrado } from '../../shared/erros.js';
import { hashSenha } from '../auth/password.js';

function ehErroDuplicidade(err) {
  return Boolean(err && typeof err === 'object' && 'code' in err && err.code === '23505');
}

function ehErroChaveEstrangeira(err) {
  return Boolean(err && typeof err === 'object' && 'code' in err && err.code === '23503');
}

export async function listarDepartamentos(db) {
  return db('departamentos').select('id', 'nome', 'ativo', 'criado_em').orderBy('nome', 'asc');
}

export async function criarDepartamento(db, dados) {
  try {
    const [criado] = await db('departamentos')
      .insert({
        nome: dados.nome,
        ativo: dados.ativo ?? true,
      })
      .returning(['id', 'nome', 'ativo', 'criado_em']);
    return criado;
  } catch (err) {
    if (ehErroDuplicidade(err)) {
      throw erroConflito('Já existe um departamento com este nome.', 'DEPARTAMENTO_DUPLICADO');
    }
    throw err;
  }
}

export async function atualizarDepartamento(db, id, dados) {
  try {
    const [atualizado] = await db('departamentos')
      .where('id', id)
      .update(dados)
      .returning(['id', 'nome', 'ativo', 'criado_em']);
    if (!atualizado) {
      throw erroNaoEncontrado('Departamento não encontrado.', 'DEPARTAMENTO_NAO_ENCONTRADO');
    }
    return atualizado;
  } catch (err) {
    if (ehErroDuplicidade(err)) {
      throw erroConflito('Já existe um departamento com este nome.', 'DEPARTAMENTO_DUPLICADO');
    }
    throw err;
  }
}

export async function listarSetores(db) {
  return db('setores as s')
    .leftJoin('departamentos as d', 's.departamento_id', 'd.id')
    .select(
      's.id',
      's.departamento_id',
      'd.nome as departamento_nome',
      's.codigo',
      's.descricao',
      's.ativo'
    )
    .orderBy('s.codigo', 'asc');
}

export async function criarSetor(db, dados) {
  try {
    const [criado] = await db('setores')
      .insert({
        departamento_id: dados.departamento_id,
        codigo: dados.codigo,
        descricao: dados.descricao,
        ativo: dados.ativo ?? true,
      })
      .returning(['id', 'departamento_id', 'codigo', 'descricao', 'ativo']);
    return criado;
  } catch (err) {
    if (ehErroDuplicidade(err)) {
      throw erroConflito('Já existe um setor com este código.', 'SETOR_DUPLICADO');
    }
    if (ehErroChaveEstrangeira(err)) {
      throw erroNaoEncontrado('Departamento informado não existe.', 'DEPARTAMENTO_NAO_ENCONTRADO');
    }
    throw err;
  }
}

export async function atualizarSetor(db, id, dados) {
  try {
    const [atualizado] = await db('setores')
      .where('id', id)
      .update(dados)
      .returning(['id', 'departamento_id', 'codigo', 'descricao', 'ativo']);
    if (!atualizado) {
      throw erroNaoEncontrado('Setor não encontrado.', 'SETOR_NAO_ENCONTRADO');
    }
    return atualizado;
  } catch (err) {
    if (ehErroDuplicidade(err)) {
      throw erroConflito('Já existe um setor com este código.', 'SETOR_DUPLICADO');
    }
    if (ehErroChaveEstrangeira(err)) {
      throw erroNaoEncontrado('Departamento informado não existe.', 'DEPARTAMENTO_NAO_ENCONTRADO');
    }
    throw err;
  }
}

export async function listarUsuarios(db) {
  return db('usuarios as u')
    .leftJoin('departamentos as d', 'u.departamento_id', 'd.id')
    .select(
      'u.id',
      'u.nome',
      'u.email',
      'u.perfil',
      'u.departamento_id',
      'd.nome as departamento_nome',
      'u.ativo',
      'u.criado_em'
    )
    .orderBy('u.nome', 'asc');
}

export async function criarUsuario(db, dados) {
  const senhaHash = await hashSenha(dados.senha);
  try {
    const [criado] = await db('usuarios')
      .insert({
        nome: dados.nome,
        email: dados.email,
        senha_hash: senhaHash,
        perfil: dados.perfil,
        departamento_id: dados.perfil === 'atendente' ? dados.departamento_id : dados.departamento_id ?? null,
        ativo: dados.ativo ?? true,
      })
      .returning(['id', 'nome', 'email', 'perfil', 'departamento_id', 'ativo', 'criado_em']);
    return criado;
  } catch (err) {
    if (ehErroDuplicidade(err)) {
      throw erroConflito('Já existe um usuário com este e-mail.', 'EMAIL_DUPLICADO');
    }
    if (ehErroChaveEstrangeira(err)) {
      throw erroNaoEncontrado('Departamento informado não existe.', 'DEPARTAMENTO_NAO_ENCONTRADO');
    }
    throw err;
  }
}

export async function atualizarUsuario(db, id, dados) {
  const patch = { ...dados };
  if (patch.senha) {
    patch.senha_hash = await hashSenha(patch.senha);
    delete patch.senha;
  }
  try {
    const [atualizado] = await db('usuarios')
      .where('id', id)
      .update(patch)
      .returning(['id', 'nome', 'email', 'perfil', 'departamento_id', 'ativo', 'criado_em']);
    if (!atualizado) {
      throw erroNaoEncontrado('Usuário não encontrado.', 'USUARIO_NAO_ENCONTRADO');
    }
    return atualizado;
  } catch (err) {
    if (ehErroDuplicidade(err)) {
      throw erroConflito('Já existe um usuário com este e-mail.', 'EMAIL_DUPLICADO');
    }
    if (ehErroChaveEstrangeira(err)) {
      throw erroNaoEncontrado('Departamento informado não existe.', 'DEPARTAMENTO_NAO_ENCONTRADO');
    }
    throw err;
  }
}

export async function obterConfiguracoes(db) {
  const config = await db('configuracoes as c')
    .leftJoin('usuarios as u', 'c.alterado_por_id', 'u.id')
    .select(
      'c.id',
      'c.tempo_alerta_fila_minutos',
      'c.alterado_por_id',
      'u.nome as alterado_por_nome',
      'c.atualizado_em'
    )
    .first();

  if (config) {
    return config;
  }

  return {
    id: null,
    tempo_alerta_fila_minutos: 30,
    alterado_por_id: null,
    alterado_por_nome: null,
    atualizado_em: null,
  };
}

export async function atualizarConfiguracoes(db, { tempo_alerta_fila_minutos, usuarioId }) {
  const existente = await db('configuracoes').first();
  if (!existente) {
    const [criado] = await db('configuracoes')
      .insert({
        tempo_alerta_fila_minutos,
        alterado_por_id: usuarioId,
        atualizado_em: db.fn.now(),
      })
      .returning(['id', 'tempo_alerta_fila_minutos', 'alterado_por_id', 'atualizado_em']);
    return criado;
  }

  const [atualizado] = await db('configuracoes')
    .where('id', existente.id)
    .update({
      tempo_alerta_fila_minutos,
      alterado_por_id: usuarioId,
      atualizado_em: db.fn.now(),
    })
    .returning(['id', 'tempo_alerta_fila_minutos', 'alterado_por_id', 'atualizado_em']);
  return atualizado;
}

export async function obterMetricas(db) {
  const [config, porStatusRows, porCategoriaRows, porPrioridadeRows, porDepartamentoRows, reclamacoesRow] =
    await Promise.all([
      obterConfiguracoes(db),
      db('atendimentos').select('status').count('* as total').groupBy('status'),
      db('atendimentos').select('categoria').count('* as total').groupBy('categoria'),
      db('atendimentos').select('prioridade').count('* as total').groupBy('prioridade'),
      db('atendimentos as a')
        .leftJoin('departamentos as d', 'a.departamento_id', 'd.id')
        .select(db.raw("COALESCE(d.nome, 'Sem departamento') as departamento"))
        .count('* as total')
        .groupBy('d.nome'),
      db('atendimentos')
        .count('* as total')
        .sum(db.raw('CASE WHEN reclamacao THEN 1 ELSE 0 END as reclamacoes'))
        .first(),
    ]);

  const limiteAlerta = new Date(
    Date.now() - Number(config.tempo_alerta_fila_minutos || 30) * 60 * 1000
  );
  const atrasadosRow = await db('atendimentos')
    .whereNotIn('status', ['RESOLVIDO', 'DESCARTADO'])
    .where('criado_em', '<', limiteAlerta)
    .count('* as total')
    .first();

  const total = Number(reclamacoesRow?.total ?? 0);
  const reclamacoes = Number(reclamacoesRow?.reclamacoes ?? 0);
  const taxaReclamacao = total > 0 ? Number(((reclamacoes / total) * 100).toFixed(1)) : 0;

  return {
    total,
    reclamacoes,
    taxa_reclamacao: taxaReclamacao,
    tempo_alerta_fila_minutos: Number(config.tempo_alerta_fila_minutos || 30),
    atendimentos_em_alerta: Number(atrasadosRow?.total ?? 0),
    por_status: Object.fromEntries(
      porStatusRows.map((r) => [r.status, Number(r.total)])
    ),
    por_categoria: Object.fromEntries(
      porCategoriaRows.map((r) => [r.categoria ?? 'nao_classificado', Number(r.total)])
    ),
    por_prioridade: Object.fromEntries(
      porPrioridadeRows.map((r) => [r.prioridade ?? 'normal', Number(r.total)])
    ),
    por_departamento: porDepartamentoRows.map((r) => ({
      departamento: r.departamento,
      total: Number(r.total),
    })),
  };
}

