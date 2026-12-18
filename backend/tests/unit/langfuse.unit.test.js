import { describe, expect, it, vi } from 'vitest';
import { criarAdaptadorIA } from '../../src/modules/classificacao/adaptador.js';
import {
  criarClienteLangfuse,
  envolverAdaptadorComLangfuse,
} from '../../src/shared/langfuse.js';

function criarMockLangfuse() {
  const generation = {
    end: vi.fn(),
  };
  const trace = {
    generation: vi.fn(() => generation),
    update: vi.fn(),
  };
  const client = {
    trace: vi.fn(() => trace),
    flushAsync: vi.fn(async () => {}),
    shutdownAsync: vi.fn(async () => {}),
  };
  return { client, trace, generation };
}

describe('Integração com Langfuse', () => {
  it('retorna null quando credenciais ou flag não estão habilitadas', () => {
    expect(criarClienteLangfuse({})).toBeNull();
    expect(
      criarClienteLangfuse({
        langfuseEnabled: false,
        langfusePublicKey: 'pk-1',
        langfuseSecretKey: 'sk-1',
      })
    ).toBeNull();
    expect(
      criarClienteLangfuse({
        langfuseEnabled: true,
        langfusePublicKey: 'pk-1',
        langfuseSecretKey: '',
      })
    ).toBeNull();
  });

  it('rastreia chamada bem-sucedida com usage e flushAsync', async () => {
    const { client, trace, generation } = criarMockLangfuse();
    const respostaEsperada = {
      setor: 'financeiro',
      categoria: 'solicitacao',
      reclamacao: false,
      risco: false,
      assunto: 'Segunda via de boleto',
    };

    const adaptadorBase = {
      provider: 'gemini',
      modelo: 'gemini-2.5-flash',
      versaoPrompt: 'v1',
      classificar: vi.fn(async (_texto, _setores, ctx) => {
        ctx.onUsage({ input: 120, output: 30, total: 150 });
        return respostaEsperada;
      }),
    };

    const adaptador = envolverAdaptadorComLangfuse(adaptadorBase, client);
    const resultado = await adaptador.classificar(
      'Preciso do boleto',
      [{ codigo: 'financeiro', descricao: 'Faturas e boletos' }],
      { atendimentoId: 'id-1', protocolo: 'ATD-123', tentativa: 1, modoSombra: true }
    );

    expect(resultado).toEqual(respostaEsperada);
    expect(client.trace).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'classificacao-atendimento',
        sessionId: 'ATD-123',
        metadata: expect.objectContaining({
          atendimentoId: 'id-1',
          protocolo: 'ATD-123',
          tentativa: 1,
          provider: 'gemini',
          modoSombra: true,
        }),
      })
    );
    expect(trace.generation).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'llm-classificacao',
        model: 'gemini-2.5-flash',
      })
    );
    expect(generation.end).toHaveBeenCalledWith({
      output: respostaEsperada,
      usage: { input: 120, output: 30, total: 150 },
    });
    expect(trace.update).toHaveBeenCalledWith({ output: respostaEsperada });
    expect(client.flushAsync).toHaveBeenCalledTimes(1);
  });

  it('registra erro na geração e relança exceção quando a IA falha', async () => {
    const { client, trace, generation } = criarMockLangfuse();
    const adaptadorBase = {
      provider: 'gemini',
      modelo: 'gemini-2.5-flash',
      versaoPrompt: 'v1',
      classificar: vi.fn(async () => {
        throw new Error('Falha simulada');
      }),
    };

    const adaptador = envolverAdaptadorComLangfuse(adaptadorBase, client);

    await expect(
      adaptador.classificar('Mensagem teste', [{ codigo: 'financeiro' }])
    ).rejects.toThrow('Falha simulada');

    expect(generation.end).toHaveBeenCalledWith({
      level: 'ERROR',
      statusMessage: 'Falha simulada',
    });
    expect(trace.update).toHaveBeenCalledWith({
      metadata: { erro: 'Falha simulada' },
    });
    expect(client.flushAsync).toHaveBeenCalledTimes(1);
  });

  it('envolve automaticamente o adaptador Gemini em criarAdaptadorIA', async () => {
    const { client, generation } = criarMockLangfuse();
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        candidates: [
          {
            content: {
              parts: [
                {
                  text: JSON.stringify({
                    setor: 'suporte_tecnico',
                    categoria: 'problema',
                    reclamacao: false,
                    risco: false,
                    assunto: 'Erro ao logar',
                  }),
                },
              ],
            },
          },
        ],
        usageMetadata: {
          promptTokenCount: 80,
          candidatesTokenCount: 25,
          totalTokenCount: 105,
        },
      }),
    }));

    const adaptador = criarAdaptadorIA(
      {
        aiProvider: 'gemini',
        aiApiKey: 'fake-key',
        aiModel: 'gemini-2.5-flash',
      },
      { fetchImpl: fetchMock, langfuse: client }
    );

    const res = await adaptador.classificar(
      'Erro ao entrar no sistema',
      [{ codigo: 'suporte_tecnico', descricao: 'Erros técnicos' }],
      { protocolo: 'ATD-999' }
    );

    expect(res.setor).toBe('suporte_tecnico');
    expect(generation.end).toHaveBeenCalledWith(
      expect.objectContaining({
        output: res,
        usage: { input: 80, output: 25, total: 105 },
      })
    );
    expect(client.flushAsync).toHaveBeenCalledTimes(1);
  });
});

