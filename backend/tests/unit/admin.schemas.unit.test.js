import { describe, expect, it } from 'vitest';
import {
  atualizarConfiguracoesSchema,
  atualizarDepartamentoSchema,
  atualizarSetorSchema,
  atualizarUsuarioSchema,
  criarDepartamentoSchema,
  criarSetorSchema,
  criarUsuarioSchema,
} from '../../src/modules/admin/admin.schemas.js';

describe('Admin schemas', () => {
  it('valida criação e atualização de departamento', () => {
    expect(criarDepartamentoSchema.parse({ nome: 'Financeiro' })).toEqual({
      nome: 'Financeiro',
    });
    expect(() => criarDepartamentoSchema.parse({ nome: 'A' })).toThrow();
    expect(() => atualizarDepartamentoSchema.parse({})).toThrow();
    expect(atualizarDepartamentoSchema.parse({ ativo: false })).toEqual({
      ativo: false,
    });
  });

  it('valida criação e atualização de setor', () => {
    const depId = '11111111-1111-4111-8111-111111111111';
    expect(
      criarSetorSchema.parse({
        departamento_id: depId,
        codigo: 'suporte_n2',
        descricao: 'Atendimento técnico avançado',
      })
    ).toMatchObject({ codigo: 'suporte_n2' });
    expect(() =>
      criarSetorSchema.parse({
        departamento_id: depId,
        codigo: 'Código Inválido!',
        descricao: 'Descrição válida',
      })
    ).toThrow();
    expect(() => atualizarSetorSchema.parse({})).toThrow();
  });

  it('exige departamento_id para usuário com perfil atendente', () => {
    expect(() =>
      criarUsuarioSchema.parse({
        nome: 'Maria Silva',
        email: 'MARIA@TESTE.COM',
        senha: 'Password123',
        perfil: 'atendente',
      })
    ).toThrow();

    const parsed = criarUsuarioSchema.parse({
      nome: 'Maria Silva',
      email: 'MARIA@TESTE.COM',
      senha: 'Password123',
      perfil: 'atendente',
      departamento_id: '11111111-1111-4111-8111-111111111111',
    });
    expect(parsed.email).toBe('maria@teste.com');
    expect(() => atualizarUsuarioSchema.parse({})).toThrow();
  });

  it('valida configurações de alerta de fila', () => {
    expect(
      atualizarConfiguracoesSchema.parse({ tempo_alerta_fila_minutos: 45 })
    ).toEqual({ tempo_alerta_fila_minutos: 45 });
    expect(() =>
      atualizarConfiguracoesSchema.parse({ tempo_alerta_fila_minutos: 0 })
    ).toThrow();
  });
});

