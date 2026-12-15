import { z } from 'zod';

export const SETORES_PADRAO = Object.freeze([
  'financeiro',
  'suporte_tecnico',
  'comercial',
  'logistica',
  'revisao',
]);

export const CATEGORIAS = Object.freeze([
  'problema',
  'solicitacao',
  'informacao',
  'sugestao',
]);

/**
 * Builds the strict Zod schema for AI classification output using active sector codes.
 * Always includes `'revisao'` as a valid fallback sector.
 *
 * @param {readonly string[]} [setoresAtivos]
 */
export function criarSchemaRespostaIA(setoresAtivos = SETORES_PADRAO) {
  const setoresUnicos = Array.from(new Set([...setoresAtivos, 'revisao']));

  return z
    .object({
      setor: z.enum(/** @type {[string, ...string[]]} */ (setoresUnicos)),
      categoria: z.enum(/** @type {[string, ...string[]]} */ (CATEGORIAS)),
      reclamacao: z.boolean(),
      risco: z.boolean(),
      assunto: z
        .string()
        .trim()
        .min(3, 'O assunto deve ter no mínimo 3 caracteres.')
        .max(120, 'O assunto deve ter no máximo 120 caracteres.'),
    })
    .strict();
}

export const respostaIASchema = criarSchemaRespostaIA();

/**
 * Validates an arbitrary AI response payload against the strict schema.
 *
 * @param {unknown} payload
 * @param {readonly string[]} [setoresAtivos]
 * @returns {{ valido: true, dados: { setor: string, categoria: 'problema' | 'solicitacao' | 'informacao' | 'sugestao', reclamacao: boolean, risco: boolean, assunto: string } } | { valido: false, erros: Array<{ campo: string, mensagem: string }> }}
 */
export function validarRespostaIA(payload, setoresAtivos = SETORES_PADRAO) {
  const schema = criarSchemaRespostaIA(setoresAtivos);
  const result = schema.safeParse(payload);

  if (!result.success) {
    return {
      valido: false,
      erros: result.error.issues.map((issue) => ({
        campo: issue.path.join('.'),
        mensagem: issue.message,
      })),
    };
  }

  return {
    valido: true,
    dados: /** @type {{ setor: string, categoria: 'problema' | 'solicitacao' | 'informacao' | 'sugestao', reclamacao: boolean, risco: boolean, assunto: string }} */ (
      result.data
    ),
  };
}

