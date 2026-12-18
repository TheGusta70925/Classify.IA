import { Langfuse } from 'langfuse';
import {
  montarPromptSistema,
  montarPromptUsuario,
} from '../modules/classificacao/prompt.js';

/**
 * Instantiates a Langfuse client when credentials and enable flag are present.
 * Returns `null` when tracing is disabled so callers degrade to a safe no-op.
 *
 * @param {object} [config]
 * @param {boolean} [config.langfuseEnabled]
 * @param {string} [config.langfusePublicKey]
 * @param {string} [config.langfuseSecretKey]
 * @param {string} [config.langfuseBaseUrl]
 * @returns {Langfuse | null}
 */
export function criarClienteLangfuse(config) {
  if (
    !config?.langfuseEnabled ||
    !config?.langfusePublicKey ||
    !config?.langfuseSecretKey
  ) {
    return null;
  }

  return new Langfuse({
    publicKey: config.langfusePublicKey,
    secretKey: config.langfuseSecretKey,
    baseUrl: config.langfuseBaseUrl || 'https://cloud.langfuse.com',
  });
}

/**
 * Wraps an AI adapter so every `classificar` call is traced in Langfuse
 * (input prompts, output JSON, token usage, latency, metadata, and errors).
 *
 * @template {{ provider?: string, modelo: string, versaoPrompt: string, classificar: (texto: string, setores: any[], contexto?: any) => Promise<unknown> }} T
 * @param {T} adaptador
 * @param {Pick<Langfuse, 'trace' | 'flushAsync'> | null} langfuseClient
 * @returns {T}
 */
export function envolverAdaptadorComLangfuse(adaptador, langfuseClient) {
  if (!langfuseClient) {
    return adaptador;
  }

  return {
    ...adaptador,
    /**
     * @param {string} texto
     * @param {readonly { codigo: string, descricao?: string }[]} setores
     * @param {Record<string, unknown>} [contexto]
     */
    async classificar(texto, setores = [], contexto = {}) {
      const codigosSetores = setores.map((s) => s.codigo);
      const trace = langfuseClient.trace({
        name: 'classificacao-atendimento',
        sessionId:
          typeof contexto?.protocolo === 'string'
            ? contexto.protocolo
            : undefined,
        metadata: {
          atendimentoId: contexto?.atendimentoId ?? null,
          protocolo: contexto?.protocolo ?? null,
          tentativa: contexto?.tentativa ?? null,
          provider: adaptador.provider ?? 'desconhecido',
          versaoPrompt: adaptador.versaoPrompt,
          modoSombra: contexto?.modoSombra ?? null,
        },
        input: {
          texto,
          setores: codigosSetores,
        },
      });

      const generation = trace.generation({
        name: 'llm-classificacao',
        model: adaptador.modelo,
        modelParameters: { temperature: 0 },
        input: {
          system: montarPromptSistema(setores),
          user: montarPromptUsuario(texto),
        },
        metadata: {
          provider: adaptador.provider ?? 'desconhecido',
          versaoPrompt: adaptador.versaoPrompt,
        },
      });

      /** @type {{ input?: number, output?: number, total?: number } | undefined} */
      let usageCapturado;
      const contextoComUsage = {
        ...contexto,
        onUsage: (usage) => {
          usageCapturado = usage;
          if (typeof contexto?.onUsage === 'function') {
            contexto.onUsage(usage);
          }
        },
      };

      try {
        const resultado = await adaptador.classificar(
          texto,
          setores,
          contextoComUsage
        );

        generation.end({
          output: resultado,
          ...(usageCapturado ? { usage: usageCapturado } : {}),
        });
        trace.update({ output: resultado });
        return resultado;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erro desconhecido na chamada à IA.';
        generation.end({
          level: 'ERROR',
          statusMessage: message,
        });
        trace.update({
          metadata: {
            erro: message,
          },
        });
        throw err;
      } finally {
        try {
          await langfuseClient.flushAsync();
        } catch {
          // Telemetry errors must never interrupt classification flow.
        }
      }
    },
  };
}

/**
 * Safely flushes and shuts down a Langfuse client instance.
 *
 * @param {Pick<Langfuse, 'shutdownAsync'> | null | undefined} client
 */
export async function encerrarLangfuse(client) {
  if (!client || typeof client.shutdownAsync !== 'function') {
    return;
  }

  try {
    await client.shutdownAsync();
  } catch {
    // Ignore telemetry shutdown errors.
  }
}

