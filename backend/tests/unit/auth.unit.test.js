import { describe, expect, it } from 'vitest';
import {
  exigirCsrf,
  exigirMesmoDepartamento,
  exigirPerfis,
} from '../../src/modules/auth/auth.hooks.js';
import { loginSchema } from '../../src/modules/auth/auth.schemas.js';
import { hashSenha, verificarSenha } from '../../src/modules/auth/password.js';
import { AppError } from '../../src/shared/erros.js';

describe('password hashing', () => {
  it('hashes and verifies a valid password with unique salts', async () => {
    const hash1 = await hashSenha('SenhaForte@123');
    const hash2 = await hashSenha('SenhaForte@123');

    expect(hash1).toMatch(/^scrypt\$[a-f0-9]+\$[a-f0-9]+$/);
    expect(hash1).not.toBe(hash2);
    await expect(verificarSenha('SenhaForte@123', hash1)).resolves.toBe(true);
    await expect(verificarSenha('SenhaErrada@123', hash1)).resolves.toBe(false);
  });

  it('returns false for malformed stored hashes', async () => {
    await expect(verificarSenha('Senha@123', 'invalido')).resolves.toBe(false);
    await expect(verificarSenha('Senha@123', null)).resolves.toBe(false);
  });
});

describe('loginSchema', () => {
  it('accepts valid credentials and trims email', () => {
    const parsed = loginSchema.parse({
      email: '  admin@classify.local  ',
      senha: 'Senha@123',
    });

    expect(parsed).toEqual({
      email: 'admin@classify.local',
      senha: 'Senha@123',
    });
  });

  it('rejects invalid email, short password, and extra fields', () => {
    expect(() =>
      loginSchema.parse({ email: 'invalido', senha: 'Senha@123' })
    ).toThrow();

    expect(() =>
      loginSchema.parse({ email: 'admin@classify.local', senha: '123' })
    ).toThrow();

    expect(() =>
      loginSchema.parse({
        email: 'admin@classify.local',
        senha: 'Senha@123',
        extra: true,
      })
    ).toThrow();
  });
});

describe('auth hooks', () => {
  it('exigirPerfis allows permitted profile and blocks others with 403', async () => {
    const guard = exigirPerfis('administrador', 'revisor');

    await expect(
      guard({ usuario: { perfil: 'revisor' } })
    ).resolves.toBeUndefined();

    await expect(
      guard({ usuario: { perfil: 'atendente' } })
    ).rejects.toMatchObject({
      statusCode: 403,
      codigo: 'SEM_PERMISSAO',
    });
  });

  it('exigirCsrf validates matching token and rejects missing/mismatched token with 403', async () => {
    const token = 'a'.repeat(64);

    await expect(
      exigirCsrf({
        headers: { 'x-csrf-token': token },
        sessao: { csrfToken: token },
      })
    ).resolves.toBeUndefined();

    await expect(
      exigirCsrf({
        headers: {},
        sessao: { csrfToken: token },
      })
    ).rejects.toMatchObject({
      statusCode: 403,
      codigo: 'CSRF_INVALIDO',
    });

    await expect(
      exigirCsrf({
        headers: { 'x-csrf-token': 'b'.repeat(64) },
        sessao: { csrfToken: token },
      })
    ).rejects.toBeInstanceOf(AppError);
  });

  it('exigirMesmoDepartamento restricts atendente to own department while allowing other roles', async () => {
    const guard = exigirMesmoDepartamento(() => 'depto-1');

    await expect(
      guard({ usuario: { perfil: 'atendente', departamento_id: 'depto-1' } })
    ).resolves.toBeUndefined();

    await expect(
      guard({ usuario: { perfil: 'atendente', departamento_id: 'depto-2' } })
    ).rejects.toMatchObject({
      statusCode: 403,
      codigo: 'DEPARTAMENTO_NAO_AUTORIZADO',
    });

    await expect(
      guard({ usuario: { perfil: 'revisor', departamento_id: null } })
    ).resolves.toBeUndefined();
  });
});

