import { createRateLimiter } from '../../shared/rate-limit.js';
import {
  exigirAutenticacao,
  exigirCsrf,
  exigirPerfis,
} from '../auth/auth.hooks.js';
import {
  criarAtendimentoBodySchema,
  devolverBodySchema,
  idempotencyKeySchema,
  idParamsSchema,
  listarAtendimentosQuerySchema,
  protocoloParamsSchema,
  responderBodySchema,
  versaoBodySchema,
} from './atendimentos.schemas.js';
import {
  assumir,
  consultarPorProtocolo,
  criarAtendimento,
  detalhar,
  devolver,
  listar,
  resolver,
  responder,
  responderPorProtocolo,
} from './atendimentos.service.js';

/**
 * Registers atendimento endpoints under `/api/v1/atendimentos`.
 *
 * @param {import('fastify').FastifyInstance} app
 */
export async function atendimentosRoutes(app) {
  const createLimiter = createRateLimiter({
    max: app.config.rateLimitCreateMax,
    windowMs: app.config.rateLimitCreateWindowMs,
  });

  app.post('/', { preHandler: [createLimiter] }, async (request, reply) => {
    const idempotencyKey = idempotencyKeySchema.parse(
      request.headers['idempotency-key']
    );
    const body = criarAtendimentoBodySchema.parse(request.body);

    const resultado = await criarAtendimento(
      app.db,
      { ...body, idempotencyKey },
      { onEnfileirar: app.onEnfileirar }
    );

    return reply.status(202).send(resultado);
  });

  app.get('/protocolo/:protocolo', async (request, reply) => {
    const { protocolo } = protocoloParamsSchema.parse(request.params);
    const resultado = await consultarPorProtocolo(app.db, protocolo);
    return reply.status(200).send(resultado);
  });

  app.post(
    '/protocolo/:protocolo/responder',
    { preHandler: [createLimiter] },
    async (request, reply) => {
      const { protocolo } = protocoloParamsSchema.parse(request.params);
      const { mensagem } = responderBodySchema.parse(request.body);
      const resultado = await responderPorProtocolo(app.db, {
        protocolo,
        mensagem,
      });
      return reply.status(201).send(resultado);
    }
  );

  app.get('/', { preHandler: [exigirAutenticacao] }, async (request, reply) => {
    const filtros = listarAtendimentosQuerySchema.parse(request.query);
    const resultado = await listar(app.db, filtros, request.usuario);
    return reply.status(200).send(resultado);
  });

  app.get(
    '/:id',
    { preHandler: [exigirAutenticacao] },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const resultado = await detalhar(app.db, id, request.usuario);
      return reply.status(200).send(resultado);
    }
  );

  app.post(
    '/:id/assumir',
    {
      preHandler: [
        exigirAutenticacao,
        exigirCsrf,
        exigirPerfis('atendente', 'revisor'),
      ],
    },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const { versao } = versaoBodySchema.parse(request.body);
      const resultado = await assumir(app.db, {
        id,
        versao,
        usuario: request.usuario,
      });
      return reply.status(200).send(resultado);
    }
  );

  app.post(
    '/:id/devolver',
    {
      preHandler: [exigirAutenticacao, exigirCsrf, exigirPerfis('atendente')],
    },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const { motivo, versao } = devolverBodySchema.parse(request.body);
      const resultado = await devolver(app.db, {
        id,
        versao,
        motivo,
        usuario: request.usuario,
      });
      return reply.status(200).send(resultado);
    }
  );

  app.post(
    '/:id/resolver',
    {
      preHandler: [exigirAutenticacao, exigirCsrf, exigirPerfis('atendente')],
    },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const { versao } = versaoBodySchema.parse(request.body);
      const resultado = await resolver(app.db, {
        id,
        versao,
        usuario: request.usuario,
      });
      return reply.status(200).send(resultado);
    }
  );

  app.post(
    '/:id/responder',
    {
      preHandler: [exigirAutenticacao, exigirCsrf],
    },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const { mensagem } = responderBodySchema.parse(request.body);
      const resultado = await responder(app.db, {
        id,
        mensagem,
        usuario: request.usuario,
      });
      return reply.status(201).send(resultado);
    }
  );
}

