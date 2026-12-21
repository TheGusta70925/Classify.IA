import { hashSenha } from '../src/modules/auth/password.js';

/**
 * Populates initial departments, sectors, users, and settings idempotently.
 *
 * @param {import('knex').Knex} knex
 */
export async function seed(knex) {
  const departamentosIniciais = [
    { nome: 'Financeiro', ativo: true },
    { nome: 'Suporte Técnico', ativo: true },
    { nome: 'Comercial', ativo: true },
    { nome: 'Logística', ativo: true },
  ];

  await knex('departamentos')
    .insert(departamentosIniciais)
    .onConflict('nome')
    .ignore();

  const departamentos = await knex('departamentos').select('id', 'nome');
  const deptoPorNome = new Map(departamentos.map((d) => [d.nome, d.id]));

  const setoresIniciais = [
    {
      departamento_id: deptoPorNome.get('Financeiro'),
      codigo: 'financeiro',
      descricao: 'Cobranças, faturas, boletos, reembolsos e pagamentos',
      ativo: true,
    },
    {
      departamento_id: deptoPorNome.get('Suporte Técnico'),
      codigo: 'suporte_tecnico',
      descricao: 'Acesso à conta, erros técnicos, falhas e indisponibilidade',
      ativo: true,
    },
    {
      departamento_id: deptoPorNome.get('Comercial'),
      codigo: 'comercial',
      descricao: 'Planos, contratação, upgrades, propostas e renovações',
      ativo: true,
    },
    {
      departamento_id: deptoPorNome.get('Logística'),
      codigo: 'logistica',
      descricao: 'Entregas, prazos, rastreamento, trocas e devoluções',
      ativo: true,
    },
  ];

  await knex('setores').insert(setoresIniciais).onConflict('codigo').ignore();

  const senhaPadrao = process.env.SEED_DEFAULT_PASSWORD || 'Senha@123';
  const senhaHash = await hashSenha(senhaPadrao);

  const usuariosIniciais = [
    {
      nome: 'Administrador',
      email: 'admin@classify.local',
      senha_hash: senhaHash,
      perfil: 'administrador',
      departamento_id: null,
      ativo: true,
    },
    {
      nome: 'Gestor',
      email: 'gestor@classify.local',
      senha_hash: senhaHash,
      perfil: 'gestor',
      departamento_id: null,
      ativo: true,
    },
    {
      nome: 'Revisor',
      email: 'revisor@classify.local',
      senha_hash: senhaHash,
      perfil: 'revisor',
      departamento_id: null,
      ativo: true,
    },
    {
      nome: 'Atendente Financeiro',
      email: 'atendente.financeiro@classify.local',
      senha_hash: senhaHash,
      perfil: 'atendente',
      departamento_id: deptoPorNome.get('Financeiro'),
      ativo: true,
    },
    {
      nome: 'Atendente de Suporte Técnico',
      email: 'atendente.suporte@classify.local',
      senha_hash: senhaHash,
      perfil: 'atendente',
      departamento_id: deptoPorNome.get('Suporte Técnico'),
      ativo: true,
    },
    {
      nome: 'Atendente Comercial',
      email: 'atendente.comercial@classify.local',
      senha_hash: senhaHash,
      perfil: 'atendente',
      departamento_id: deptoPorNome.get('Comercial'),
      ativo: true,
    },
    {
      nome: 'Atendente de Logística',
      email: 'atendente.logistica@classify.local',
      senha_hash: senhaHash,
      perfil: 'atendente',
      departamento_id: deptoPorNome.get('Logística'),
      ativo: true,
    },
  ];

  await knex('usuarios').insert(usuariosIniciais).onConflict('email').ignore();

  const existingConfig = await knex('configuracoes').first();
  if (!existingConfig) {
    await knex('configuracoes').insert({
      tempo_alerta_fila_minutos: 30,
    });
  }
}

