import { z } from 'zod';
import { CATEGORIAS } from '../roteamento/index.js';

export const revisaoBodySchema = z
  .object({
    acao: z.enum(['encaminhar', 'descartar']),
    versao: z.number().int().min(1),
    setor_id: z.string().uuid('Setor inválido.').optional(),
    categoria: z.enum(/** @type {[string, ...string[]]} */ (CATEGORIAS)).optional(),
    reclamacao: z.boolean().optional(),
    justificativa: z
      .string()
      .trim()
      .max(500, 'A justificativa deve ter no máximo 500 caracteres.')
      .optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.acao === 'encaminhar') {
      if (!data.setor_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['setor_id'],
          message: 'Selecione o setor de destino para encaminhar.',
        });
      }
      if (!data.categoria) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['categoria'],
          message: 'Selecione a categoria para encaminhar.',
        });
      }
    }

    if (data.acao === 'descartar') {
      if (!data.justificativa || data.justificativa.length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['justificativa'],
          message: 'A justificativa para descarte deve ter entre 10 e 500 caracteres.',
        });
      }
    }
  });

