import { describe, expect, it } from 'vitest';
import {
  ESTADOS,
  LISTA_ESTADOS,
  mapearStatusPublico,
  podeTransicionar,
  TRANSICOES_PERMITIDAS,
  validarTransicao,
} from '../../src/modules/atendimentos/estados.js';
import { gerarProtocolo } from '../../src/modules/atendimentos/protocolo.js';
import { AppError } from '../../src/shared/erros.js';

describe('máquina de estados de atendimentos', () => {
  it('permite exatamente as transições definidas na especificação e bloqueia todas as demais', () => {
    for (const origem of LISTA_ESTADOS) {
      const esperados = TRANSICOES_PERMITIDAS[origem];

      for (const destino of LISTA_ESTADOS) {
        const permitido = esperados.includes(destino);
        expect(podeTransicionar(origem, destino)).toBe(permitido);

        if (permitido) {
          expect(() => validarTransicao(origem, destino)).not.toThrow();
        } else {
          expect(() => validarTransicao(origem, destino)).toThrow(AppError);
          try {
            validarTransicao(origem, destino);
          } catch (err) {
            expect(err).toMatchObject({
              statusCode: 409,
              codigo: 'TRANSICAO_INVALIDA',
              detalhes: { atual: origem, proximo: destino },
            });
          }
        }
      }
    }
  });

  it('trata RESOLVIDO e DESCARTADO como estados finais sem saídas', () => {
    expect(TRANSICOES_PERMITIDAS[ESTADOS.RESOLVIDO]).toEqual([]);
    expect(TRANSICOES_PERMITIDAS[ESTADOS.DESCARTADO]).toEqual([]);
  });

  it('retorna false para estado desconhecido', () => {
    expect(podeTransicionar('INEXISTENTE', ESTADOS.CLASSIFICANDO)).toBe(false);
  });

  it('mapeia todos os estados internos para o status público correto', () => {
    expect(mapearStatusPublico(ESTADOS.RECEBIDO)).toBe('Recebido');
    expect(mapearStatusPublico(ESTADOS.AGUARDANDO_IA)).toBe('Recebido');
    expect(mapearStatusPublico(ESTADOS.CLASSIFICANDO)).toBe('Em análise');
    expect(mapearStatusPublico(ESTADOS.EM_REVISAO)).toBe('Em análise');
    expect(mapearStatusPublico(ESTADOS.ENCAMINHADO)).toBe('Com o setor responsável');
    expect(mapearStatusPublico(ESTADOS.EM_ATENDIMENTO)).toBe('Com o setor responsável');
    expect(mapearStatusPublico(ESTADOS.RESOLVIDO)).toBe('Resolvido');
    expect(mapearStatusPublico(ESTADOS.DESCARTADO)).toBe('Encerrado');
  });
});

describe('gerador de protocolo', () => {
  it('gera protocolos aleatórios no formato esperado sem colisões', () => {
    const gerados = new Set();

    for (let i = 0; i < 200; i += 1) {
      const p = gerarProtocolo();
      expect(p).toMatch(/^ATD-[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{12}$/);
      gerados.add(p);
    }

    expect(gerados.size).toBe(200);
  });
});

