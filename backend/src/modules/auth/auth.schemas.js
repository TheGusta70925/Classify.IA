import { z } from 'zod';

export const loginSchema = z
  .object({
    email: z.string().trim().email('E-mail inválido.').max(254),
    senha: z.string().min(6, 'A senha deve ter no mínimo 6 caracteres.').max(128),
  })
  .strict();

