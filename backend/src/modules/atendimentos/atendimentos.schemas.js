import { z } from 'zod';
import { LISTA_ESTADOS } from './estados.js';

export const criarAtendimentoBodySchema = z
  .object({
    nome: z
      .string()
      .trim()
      .min(2, 'O nome deve ter no mínimo 2 caracteres.')
      .max(120, 'O nome deve ter no máximo 120 caracteres.'),
    email: z
      .string()
      .trim()
      .email('E-mail inválido.')
      .max(254, 'O e-mail deve ter no máximo 254 caracteres.'),
    mensagem: z
      .string()
      .trim()
      .min(10, 'A mensagem deve ter no mínimo 10 caracteres.')
      .max(5000, 'A mensagem deve ter no máximo 5.000 caracteres.'),
    canal: z.literal('CHAT').default('CHAT'),
  })
  .strict();

export const idempotencyKeySchema = z
  .string({ required_error: 'Header Idempotency-Key é obrigatório.' })
  .uuid('Header Idempotency-Key deve ser um UUID válido.');

export const protocoloParamsSchema = z
  .object({
    protocolo: z.string().trim().min(4).max(32),
  })
  .strict();

export const idParamsSchema = z
  .object({
    id: z.string().uuid('ID de atendimento inválido.'),
  })
  .strict();

export const listarAtendimentosQuerySchema = z
  .object({
    status: z.enum(/** @type {[string, ...string[]]} */ (LISTA_ESTADOS)).optional(),
    prioridade: z.enum(['baixa', 'normal', 'alta', 'urgente']).optional(),
    departamento_id: z.string().uuid().optional(),
    setor_id: z.string().uuid().optional(),
    pagina: z.coerce.number().int().min(1).default(1),
    limite: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const versaoBodySchema = z
  .object({
    versao: z.number().int().min(1),
  })
  .strict();

export const devolverBodySchema = z
  .object({
    motivo: z
      .string()
      .trim()
      .min(10, 'O motivo deve ter no mínimo 10 caracteres.')
      .max(500, 'O motivo deve ter no máximo 500 caracteres.'),
    versao: z.number().int().min(1),
  })
  .strict();

export const responderBodySchema = z
  .object({
    mensagem: z
      .string()
      .trim()
      .min(1, 'A resposta não pode estar vazia.')
      .max(5000, 'A resposta deve ter no máximo 5.000 caracteres.'),
  })
  .strict();

