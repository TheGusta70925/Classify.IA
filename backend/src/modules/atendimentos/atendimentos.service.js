import {
  erroConflito,
  erroNaoEncontrado,
  erroProibido,
} from '../../shared/erros.js';
import {
  atualizarComVersao,
  buscarPorId,
  buscarPorIdComHistorico,
  buscarPorProtocolo,
  criarAtendimentoComEvento,
  listarAtendimentos,
} from './atendimentos.repository.js';
import { ESTADOS, mapearStatusPublico, validarTransicao } from './estados.js';
import { gerarProtocolo } from './protocolo.js';

/**
 * Creates a new atendimento idempotently and triggers an optional enqueue hook.
 *
 * @param {import('knex').Knex} db
 * @param {{ idempotencyKey: string, nome: string, email: string, canal: string, mensagem: string }} dados
 * @param {{ onEnfileirar?: (atendimento: { id: string, protocolo: string }) => Promise<void> | void }} [options]
 */
export async function criarAtendimento(db, dados, { onEnfileirar } = {}) {
  const protocolo = gerarProtocolo();
  const { atendimento, criado } = await criarAtendimentoComEvento(db, {
    protocolo,
    idempotencyKey: dados.idempotencyKey,
    nome: dados.nome,
    email: dados.email,
    canal: dados.canal,
    mensagem: dados.mensagem,
  });

  if (criado && typeof onEnfileirar === 'function') {
    await onEnfileirar(atendimento);
  }

  return {
    protocolo: atendimento.protocolo,
    status: mapearStatusPublico(atendimento.status),
    criado_em: atendimento.criado_em,
  };
}

/**
 * Queries public status of an atendimento by its protocol without exposing internal data.
 *
 * @param {import('knex').Knex} db
 * @param {string} protocolo
 */
export async function consultarPorProtocolo(db, protocolo) {
  const row = await buscarPorProtocolo(db, protocolo);
  if (!row) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  return {
    protocolo: row.protocolo,
    status: mapearStatusPublico(row.status),
    criado_em: row.criado_em,
    atualizado_em: row.atualizado_em,
    mensagens: row.mensagens ?? [],
  };
}

/**
 * Lists atendimentos for team members, automatically scoping attendants to their department.
 *
 * @param {import('knex').Knex} db
 * @param {{ status?: string, prioridade?: string, departamento_id?: string, setor_id?: string, pagina: number, limite: number }} filtros
 * @param {{ perfil: string, departamento_id: string | null }} usuario
 */
export async function listar(db, filtros, usuario) {
  const filtrosEfetivos = { ...filtros };

  if (usuario.perfil === 'atendente') {
    filtrosEfetivos.departamento_id = usuario.departamento_id ?? undefined;
  }

  return listarAtendimentos(db, filtrosEfetivos);
}

/**
 * Returns full atendimento details and event history, enforcing department access for attendants.
 *
 * @param {import('knex').Knex} db
 * @param {string} id
 * @param {{ perfil: string, departamento_id: string | null }} usuario
 */
export async function detalhar(db, id, usuario) {
  const atendimento = await buscarPorIdComHistorico(db, id);
  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  if (
    usuario.perfil === 'atendente' &&
    atendimento.departamento_id !== usuario.departamento_id
  ) {
    throw erroProibido(
      'Acesso restrito ao próprio departamento.',
      'DEPARTAMENTO_NAO_AUTORIZADO'
    );
  }

  return atendimento;
}

/**
 * Claims an atendimento for an attendant (`ENCAMINHADO -> EM_ATENDIMENTO`)
 * or a reviewer (`EM_REVISAO` unassigned or `AGUARDANDO_IA -> EM_REVISAO`).
 *
 * @param {import('knex').Knex} db
 * @param {{ id: string, versao: number, usuario: { id: string, perfil: string, departamento_id: string | null } }} params
 */
export async function assumir(db, { id, versao, usuario }) {
  const atendimento = await buscarPorId(db, id);
  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  /** @type {string} */
  let novoStatus;
  /** @type {string} */
  let tipoEvento;

  if (usuario.perfil === 'atendente') {
    if (atendimento.departamento_id !== usuario.departamento_id) {
      throw erroProibido(
        'Acesso restrito ao próprio departamento.',
        'DEPARTAMENTO_NAO_AUTORIZADO'
      );
    }

    validarTransicao(atendimento.status, ESTADOS.EM_ATENDIMENTO);
    novoStatus = ESTADOS.EM_ATENDIMENTO;
    tipoEvento = 'ATENDIMENTO_ASSUMIDO';
  } else {
    if (atendimento.status === ESTADOS.EM_REVISAO) {
      if (atendimento.responsavel_id && atendimento.responsavel_id !== usuario.id) {
        throw erroConflito(
          'Atendimento já assumido por outro revisor.',
          'CONFLITO_RESPONSAVEL'
        );
      }
      novoStatus = ESTADOS.EM_REVISAO;
    } else {
      validarTransicao(atendimento.status, ESTADOS.EM_REVISAO);
      novoStatus = ESTADOS.EM_REVISAO;
    }
    tipoEvento = 'REVISAO_ASSUMIDA';
  }

  const atualizado = await atualizarComVersao(db, {
    id,
    versaoEsperada: versao,
    patch: {
      status: novoStatus,
      responsavel_id: usuario.id,
    },
    evento: {
      tipo: tipoEvento,
      autorId: usuario.id,
      autorTipo: 'usuario',
      dados: {
        status_anterior: atendimento.status,
        status_novo: novoStatus,
      },
    },
  });

  if (!atualizado) {
    throw erroConflito(
      'Conflito de versão: o atendimento foi atualizado por outro usuário.',
      'CONFLITO_VERSAO'
    );
  }

  return atualizado;
}

/**
 * Returns an atendimento from a department back to review with a mandatory reason (RN-10).
 *
 * @param {import('knex').Knex} db
 * @param {{ id: string, versao: number, motivo: string, usuario: { id: string, perfil: string, departamento_id: string | null } }} params
 */
export async function devolver(db, { id, versao, motivo, usuario }) {
  const atendimento = await buscarPorId(db, id);
  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  if (atendimento.departamento_id !== usuario.departamento_id) {
    throw erroProibido(
      'Acesso restrito ao próprio departamento.',
      'DEPARTAMENTO_NAO_AUTORIZADO'
    );
  }

  validarTransicao(atendimento.status, ESTADOS.EM_REVISAO);

  const atualizado = await atualizarComVersao(db, {
    id,
    versaoEsperada: versao,
    patch: {
      status: ESTADOS.EM_REVISAO,
      responsavel_id: null,
    },
    evento: {
      tipo: 'ATENDIMENTO_DEVOLVIDO',
      autorId: usuario.id,
      autorTipo: 'usuario',
      dados: {
        motivo,
        status_anterior: atendimento.status,
        status_novo: ESTADOS.EM_REVISAO,
      },
    },
  });

  if (!atualizado) {
    throw erroConflito(
      'Conflito de versão: o atendimento foi atualizado por outro usuário.',
      'CONFLITO_VERSAO'
    );
  }

  return atualizado;
}

/**
 * Marks an atendimento in `EM_ATENDIMENTO` as `RESOLVIDO`.
 *
 * @param {import('knex').Knex} db
 * @param {{ id: string, versao: number, usuario: { id: string, perfil: string, departamento_id: string | null } }} params
 */
export async function resolver(db, { id, versao, usuario }) {
  const atendimento = await buscarPorId(db, id);
  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  if (atendimento.departamento_id !== usuario.departamento_id) {
    throw erroProibido(
      'Acesso restrito ao próprio departamento.',
      'DEPARTAMENTO_NAO_AUTORIZADO'
    );
  }

  validarTransicao(atendimento.status, ESTADOS.RESOLVIDO);

  const atualizado = await atualizarComVersao(db, {
    id,
    versaoEsperada: versao,
    patch: {
      status: ESTADOS.RESOLVIDO,
    },
    evento: {
      tipo: 'ATENDIMENTO_RESOLVIDO',
      autorId: usuario.id,
      autorTipo: 'usuario',
      dados: {
        status_anterior: atendimento.status,
        status_novo: ESTADOS.RESOLVIDO,
      },
    },
  });

  if (!atualizado) {
    throw erroConflito(
      'Conflito de versão: o atendimento foi atualizado por outro usuário.',
      'CONFLITO_VERSAO'
    );
  }

  return atualizado;
}

/**
 * Registers a reply message from an authenticated team member in the atendimento timeline.
 *
 * @param {import('knex').Knex} db
 * @param {{ id: string, mensagem: string, usuario: { id: string, nome: string, perfil: string, departamento_id: string | null } }} params
 */
export async function responder(db, { id, mensagem, usuario }) {
  const atendimento = await buscarPorId(db, id);
  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  if (
    usuario.perfil === 'atendente' &&
    atendimento.departamento_id !== usuario.departamento_id
  ) {
    throw erroProibido(
      'Acesso restrito ao próprio departamento.',
      'DEPARTAMENTO_NAO_AUTORIZADO'
    );
  }

  if (
    atendimento.status === ESTADOS.RESOLVIDO ||
    atendimento.status === ESTADOS.DESCARTADO
  ) {
    throw erroConflito(
      'Não é possível responder a um atendimento encerrado.',
      'ATENDIMENTO_ENCERRADO'
    );
  }

  return db.transaction(async (trx) => {
    const [evento] = await trx('eventos')
      .insert({
        atendimento_id: id,
        tipo: 'MENSAGEM_ENVIADA',
        autor_id: usuario.id,
        autor_tipo: 'usuario',
        dados: {
          mensagem,
          autor_nome: usuario.nome,
        },
      })
      .returning(['id', 'tipo', 'autor_id', 'autor_tipo', 'dados', 'criado_em']);

    await trx('atendimentos')
      .where('id', id)
      .update({ atualizado_em: trx.fn.now() });

    return evento;
  });
}

/**
 * Registers a follow-up message sent by the unauthenticated client using their protocol code.
 *
 * @param {import('knex').Knex} db
 * @param {{ protocolo: string, mensagem: string }} params
 */
export async function responderPorProtocolo(db, { protocolo, mensagem }) {
  const atendimento = await db('atendimentos')
    .select('id', 'nome', 'status')
    .where('protocolo', protocolo)
    .first();

  if (!atendimento) {
    throw erroNaoEncontrado('Atendimento não encontrado.', 'ATENDIMENTO_NAO_ENCONTRADO');
  }

  if (
    atendimento.status === ESTADOS.RESOLVIDO ||
    atendimento.status === ESTADOS.DESCARTADO
  ) {
    throw erroConflito(
      'Não é possível responder a um atendimento encerrado.',
      'ATENDIMENTO_ENCERRADO'
    );
  }

  return db.transaction(async (trx) => {
    const [evento] = await trx('eventos')
      .insert({
        atendimento_id: atendimento.id,
        tipo: 'MENSAGEM_ENVIADA',
        autor_id: null,
        autor_tipo: 'cliente',
        dados: {
          mensagem,
          autor_nome: atendimento.nome,
        },
      })
      .returning(['id', 'criado_em']);

    await trx('atendimentos')
      .where('id', atendimento.id)
      .update({ atualizado_em: trx.fn.now() });

    return {
      id: evento.id,
      autor: 'cliente',
      autor_nome: 'Você',
      texto: mensagem,
      criado_em: evento.criado_em,
    };
  });
}

