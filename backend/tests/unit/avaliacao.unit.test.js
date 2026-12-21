import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  avaliarExemplos,
  formatarRelatorioAvaliacao,
} from '../../src/modules/classificacao/avaliacao.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const fixturePath = resolve(
  __dirname,
  '../fixtures/exemplos-rotulados.json'
);

async function carregarExemplos() {
  const raw = await readFile(fixturePath, 'utf8');
  return JSON.parse(raw);
}

describe('Avaliação da IA com 50 exemplos rotulados', () => {
  it('contém 50 exemplos distribuídos com 10 por grupo', async () => {
    const exemplos = await carregarExemplos();
    expect(exemplos).toHaveLength(50);

    const contagem = {};
    for (const ex of exemplos) {
      contagem[ex.grupo] = (contagem[ex.grupo] || 0) + 1;
      expect(typeof ex.id).toBe('string');
      expect(typeof ex.mensagem).toBe('string');
      expect(ex.esperado).toMatchObject({
        setor: expect.any(String),
        categoria: expect.stringMatching(/^(problema|solicitacao|informacao|sugestao)$/),
        reclamacao: expect.any(Boolean),
        risco: expect.any(Boolean),
        destino: expect.stringMatching(/^(ENCAMINHADO|EM_REVISAO)$/),
      });
    }

    expect(contagem).toEqual({
      financeiro: 10,
      suporte_tecnico: 10,
      comercial: 10,
      logistica: 10,
      revisao: 10,
    });
  });

  it('calcula acertos e metas corretamente com adaptador simulado', async () => {
    const exemplos = await carregarExemplos();
    let idx = 0;
    const adaptadorIA = {
      modelo: 'mock-eval',
      versaoPrompt: 'v1',
      async classificar() {
        const ex = exemplos[idx];
        idx += 1;
        return {
          setor: ex.esperado.setor,
          categoria: ex.esperado.categoria,
          reclamacao: ex.esperado.reclamacao,
          risco: ex.esperado.risco,
          assunto: `Assunto teste ${ex.id}`,
        };
      },
    };

    const resultado = await avaliarExemplos({
      exemplos,
      adaptadorIA,
      modoSombra: false,
    });

    expect(resultado.total).toBe(50);
    expect(resultado.acertosSetor).toBe(50);
    expect(resultado.acertosDestino).toBe(50);
    expect(resultado.metaSetorAtingida).toBe(true);
    expect(resultado.metaRiscoAtingida).toBe(true);
    expect(resultado.errosExecucao).toBe(0);
    expect(resultado.divergencias).toHaveLength(0);

    const relatorio = formatarRelatorioAvaliacao(resultado);
    expect(relatorio).toContain('Setor: 50/50 (META OK)');
    expect(relatorio).toContain('META OK');
  });
});
