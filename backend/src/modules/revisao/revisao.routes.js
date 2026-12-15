import { idParamsSchema } from '../atendimentos/atendimentos.schemas.js';
import {
  exigirAutenticacao,
  exigirCsrf,
  exigirPerfis,
} from '../auth/auth.hooks.js';
import { revisaoBodySchema } from './revisao.schemas.js';
import { listarSetoresAtivos, revisarAtendimento } from './revisao.service.js';

/**
 * Registers review and active-sectors routes under `/api/v1`.
 *
 * @param {import('fastify').FastifyInstance} app
 */
export async function revisaoRoutes(app) {
  app.get(
    '/setores',
    { preHandler: [exigirAutenticacao] },
    async (_request, reply) => {
      const itens = await listarSetoresAtivos(app.db);
      return reply.status(200).send({ itens });
    }
  );

  app.post(
    '/atendimentos/:id/revisao',
    { preHandler: [exigirAutenticacao, exigirCsrf, exigirPerfis('revisor')] },
    async (request, reply) => {
      const { id } = idParamsSchema.parse(request.params);
      const body = revisaoBodySchema.parse(request.body);

      const resultado = await revisarAtendimento(app.db, {
        id,
        ...body,
        usuario: request.usuario,
      });

      return reply.status(200).send(resultado);
    }
  );
}

