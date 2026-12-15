import { describe, expect, it } from 'vitest';
import {
  criarAtendimentoBodySchema,
  devolverBodySchema,
  idempotencyKeySchema,
  listarAtendimentosQuerySchema,
} from '../../src/modules/atendimentos/atendimentos.schemas.js';

describe('schemas de atendimentos', () => {
  it('aceita payload válido e aplica trim e canal padrão CHAT', () => {
    const parsed = criarAtendimentoBodySchema.parse({
      nome: '  Maria Silva  ',
      email: '  maria@exemplo.com  ',
      mensagem: '  Fui cobrado duas vezes neste mês na fatura.  ',
    });

    expect(parsed).toEqual({
      nome: 'Maria Silva',
      email: 'maria@exemplo.com',
      mensagem: 'Fui cobrado duas vezes neste mês na fatura.',
      canal: 'CHAT',
    });
  });

  it('rejeita tamanhos abaixo do mínimo, acima do máximo, canal diferente de CHAT e campos extras', () => {
    expect(() =>
      criarAtendimentoBodySchema.parse({
        nome: 'A',
        email: 'maria@exemplo.com',
        mensagem: 'Mensagem válida com mais de dez caracteres.',
      })
    ).toThrow();

    expect(() =>
      criarAtendimentoBodySchema.parse({
        nome: 'Maria Silva',
        email: 'maria@exemplo.com',
        mensagem: '   curta   ',
      })
    ).toThrow();

    expect(() =>
      criarAtendimentoBodySchema.parse({
        nome: 'Maria Silva',
        email: 'maria@exemplo.com',
        mensagem: 'a'.repeat(5001),
      })
    ).toThrow();

    expect(() =>
      criarAtendimentoBodySchema.parse({
        nome: 'Maria Silva',
        email: 'maria@exemplo.com',
        mensagem: 'Mensagem válida com mais de dez caracteres.',
        canal: 'WEB',
      })
    ).toThrow();

    expect(() =>
      criarAtendimentoBodySchema.parse({
        nome: 'Maria Silva',
        email: 'maria@exemplo.com',
        mensagem: 'Mensagem válida com mais de dez caracteres.',
        campoDesconhecido: 'x',
      })
    ).toThrow();
  });

  it('valida Idempotency-Key como UUID obrigatório', () => {
    const uuid = '550e8400-e29b-41d4-a716-446655440000';
    expect(idempotencyKeySchema.parse(uuid)).toBe(uuid);
    expect(() => idempotencyKeySchema.parse('nao-e-uuid')).toThrow();
    expect(() => idempotencyKeySchema.parse(undefined)).toThrow();
  });

  it('valida motivo obrigatório na devolução (10 a 500 chars) e paginação', () => {
    expect(
      devolverBodySchema.parse({
        motivo: 'Assunto pertence ao setor financeiro.',
        versao: 2,
      })
    ).toEqual({
      motivo: 'Assunto pertence ao setor financeiro.',
      versao: 2,
    });

    expect(() =>
      devolverBodySchema.parse({ motivo: 'curto', versao: 1 })
    ).toThrow();

    expect(listarAtendimentosQuerySchema.parse({})).toEqual({
      pagina: 1,
      limite: 20,
    });
  });
});

