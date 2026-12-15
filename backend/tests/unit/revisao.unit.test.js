import { describe, expect, it } from 'vitest';
import { revisaoBodySchema } from '../../src/modules/revisao/revisao.schemas.js';

const SETOR_UUID = '550e8400-e29b-41d4-a716-446655440000';

describe('revisaoBodySchema', () => {
  it('aceita encaminhamento válido com e sem justificativa', () => {
    expect(
      revisaoBodySchema.parse({
        acao: 'encaminhar',
        versao: 1,
        setor_id: SETOR_UUID,
        categoria: 'solicitacao',
        reclamacao: true,
      })
    ).toEqual({
      acao: 'encaminhar',
      versao: 1,
      setor_id: SETOR_UUID,
      categoria: 'solicitacao',
      reclamacao: true,
    });

    expect(
      revisaoBodySchema.parse({
        acao: 'encaminhar',
        versao: 2,
        setor_id: SETOR_UUID,
        categoria: 'problema',
        justificativa: 'Corrigido setor de destino conforme descrição.',
      })
    ).toMatchObject({ acao: 'encaminhar', versao: 2 });
  });

  it('exige setor_id e categoria ao encaminhar', () => {
    expect(() =>
      revisaoBodySchema.parse({
        acao: 'encaminhar',
        versao: 1,
      })
    ).toThrow();
  });

  it('exige justificativa de 10 a 500 caracteres ao descartar', () => {
    expect(
      revisaoBodySchema.parse({
        acao: 'descartar',
        versao: 1,
        justificativa: 'Mensagem identificada como spam promocional.',
      })
    ).toMatchObject({ acao: 'descartar', versao: 1 });

    expect(() =>
      revisaoBodySchema.parse({
        acao: 'descartar',
        versao: 1,
        justificativa: 'curta',
      })
    ).toThrow();
  });

  it('rejeita campos extras desconhecidos', () => {
    expect(() =>
      revisaoBodySchema.parse({
        acao: 'descartar',
        versao: 1,
        justificativa: 'Mensagem identificada como spam promocional.',
        extra: true,
      })
    ).toThrow();
  });
});

