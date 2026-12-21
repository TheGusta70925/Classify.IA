import { z } from 'zod';

const PERFIS = /** @type {const} */ ([
  'administrador',
  'gestor',
  'revisor',
  'atendente',
]);

export const criarDepartamentoSchema = z
  .object({
    nome: z.string().trim().min(2, 'Nome deve ter pelo menos 2 caracteres.').max(100),
    ativo: z.boolean().optional(),
  })
  .strict();

export const atualizarDepartamentoSchema = z
  .object({
    nome: z.string().trim().min(2).max(100).optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const criarSetorSchema = z
  .object({
    departamento_id: z.string().uuid('departamento_id inválido.'),
    codigo: z
      .string()
      .trim()
      .min(2)
      .max(60)
      .regex(/^[a-z0-9_]+$/, 'Use apenas letras minúsculas, números e underscore.'),
    descricao: z.string().trim().min(3).max(300),
    ativo: z.boolean().optional(),
  })
  .strict();

export const atualizarSetorSchema = z
  .object({
    departamento_id: z.string().uuid().optional(),
    codigo: z
      .string()
      .trim()
      .min(2)
      .max(60)
      .regex(/^[a-z0-9_]+$/, 'Use apenas letras minúsculas, números e underscore.')
      .optional(),
    descricao: z.string().trim().min(3).max(300).optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const criarUsuarioSchema = z
  .object({
    nome: z.string().trim().min(2).max(120),
    email: z.string().trim().email('E-mail inválido.').max(254).transform((v) => v.toLowerCase()),
    senha: z.string().min(8, 'Senha deve ter pelo menos 8 caracteres.').max(128),
    perfil: z.enum(PERFIS),
    departamento_id: z.string().uuid().nullable().optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .refine(
    (data) => data.perfil !== 'atendente' || Boolean(data.departamento_id),
    {
      message: 'Atendente precisa estar vinculado a um departamento.',
      path: ['departamento_id'],
    }
  );

export const atualizarUsuarioSchema = z
  .object({
    nome: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().max(254).transform((v) => v.toLowerCase()).optional(),
    senha: z.string().min(8).max(128).optional(),
    perfil: z.enum(PERFIS).optional(),
    departamento_id: z.string().uuid().nullable().optional(),
    ativo: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Informe ao menos um campo para atualizar.',
  });

export const atualizarConfiguracoesSchema = z
  .object({
    tempo_alerta_fila_minutos: z
      .number()
      .int()
      .min(1, 'Deve ser maior que zero.')
      .max(10080, 'Máximo de 7 dias (10080 minutos).'),
  })
  .strict();

