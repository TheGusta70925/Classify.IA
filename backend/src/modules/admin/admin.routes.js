import { idParamsSchema } from '../atendimentos/atendimentos.schemas.js';
import {
  exigirAutenticacao,
  exigirCsrf,
  exigirPerfis,
} from '../auth/auth.hooks.js';
import {
  atualizarConfiguracoesSchema,
  atualizarDepartamentoSchema,
  atualizarSetorSchema,
  atualizarUsuarioSchema,
  criarDepartamentoSchema,
  criarSetorSchema,
  criarUsuarioSchema,
} from './admin.schemas.js';
import {
  atualizarConfiguracoes,
  atualizarDepartamento,
  atualizarSetor,
  atualizarUsuario,
  criarDepartamento,
  criarSetor,
  criarUsuario,
  listarDepartamentos,
  listarSetores,
  listarUsuarios,
  obterConfiguracoes,
  obterMetricas,
} from './admin.service.js';

/**
 * Registers admin CRUD and metrics routes under `/api/v1`.
 *
 * @param {import('fastify').FastifyInstance} app
 */
export async function adminRoutes(app) {
  const adminRead = [exigirAutenticacao, exigirPerfis('administrador')];
  const adminWrite = [exigirAutenticacao, exigirCsrf, exigirPerfis('administrador')];

  app.get('/admin/departamentos', { preHandler: adminRead }, async (_req, reply) => {
    const itens = await listarDepartamentos(app.db);
    return reply.status(200).send({ itens });
  });

  app.post('/admin/departamentos', { preHandler: adminWrite }, async (request, reply) => {
    const body = criarDepartamentoSchema.parse(request.body);
    const criado = await criarDepartamento(app.db, body);
    return reply.status(201).send(criado);
  });

  app.patch('/admin/departamentos/:id', { preHandler: adminWrite }, async (request, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const body = atualizarDepartamentoSchema.parse(request.body);
    const atualizado = await atualizarDepartamento(app.db, id, body);
    return reply.status(200).send(atualizado);
  });

  app.get('/admin/setores', { preHandler: adminRead }, async (_req, reply) => {
    const itens = await listarSetores(app.db);
    return reply.status(200).send({ itens });
  });

  app.post('/admin/setores', { preHandler: adminWrite }, async (request, reply) => {
    const body = criarSetorSchema.parse(request.body);
    const criado = await criarSetor(app.db, body);
    return reply.status(201).send(criado);
  });

  app.patch('/admin/setores/:id', { preHandler: adminWrite }, async (request, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const body = atualizarSetorSchema.parse(request.body);
    const atualizado = await atualizarSetor(app.db, id, body);
    return reply.status(200).send(atualizado);
  });

  app.get('/admin/usuarios', { preHandler: adminRead }, async (_req, reply) => {
    const itens = await listarUsuarios(app.db);
    return reply.status(200).send({ itens });
  });

  app.post('/admin/usuarios', { preHandler: adminWrite }, async (request, reply) => {
    const body = criarUsuarioSchema.parse(request.body);
    const criado = await criarUsuario(app.db, body);
    return reply.status(201).send(criado);
  });

  app.patch('/admin/usuarios/:id', { preHandler: adminWrite }, async (request, reply) => {
    const { id } = idParamsSchema.parse(request.params);
    const body = atualizarUsuarioSchema.parse(request.body);
    const atualizado = await atualizarUsuario(app.db, id, body);
    return reply.status(200).send(atualizado);
  });

  app.get('/admin/configuracoes', { preHandler: adminRead }, async (_req, reply) => {
    const config = await obterConfiguracoes(app.db);
    return reply.status(200).send(config);
  });

  app.patch('/admin/configuracoes', { preHandler: adminWrite }, async (request, reply) => {
    const body = atualizarConfiguracoesSchema.parse(request.body);
    const atualizado = await atualizarConfiguracoes(app.db, {
      tempo_alerta_fila_minutos: body.tempo_alerta_fila_minutos,
      usuarioId: request.usuario.id,
    });
    return reply.status(200).send(atualizado);
  });

  app.get(
    '/metricas',
    { preHandler: [exigirAutenticacao, exigirPerfis('gestor', 'administrador')] },
    async (_req, reply) => {
      const metricas = await obterMetricas(app.db);
      return reply.status(200).send(metricas);
    }
  );
}

