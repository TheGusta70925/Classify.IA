import { montarPromptSistema, montarPromptUsuario, VERSAO_PROMPT } from './prompt.js';

/**
 * Thrown when the AI provider is temporarily unavailable (network, timeout, 429, or 5xx).
 */
export class ErroIAIndisponivel extends Error {
  /**
   * @param {string} mensagem
   * @param {unknown} [causa]
   */
  constructor(mensagem, causa = null) {
    super(mensagem);
    this.name = 'ErroIAIndisponivel';
    this.causa = causa;
  }
}

/**
 * Thrown when the AI provider returns malformed or non-JSON output.
 */
export class ErroRespostaIAInvalida extends Error {
  /**
   * @param {string} mensagem
   * @param {unknown} [bruto]
   */
  constructor(mensagem, bruto = null) {
    super(mensagem);
    this.name = 'ErroRespostaIAInvalida';
    this.bruto = bruto;
  }
}

/**
 * Strips optional markdown code fences and parses a JSON string.
 *
 * @param {string} texto
 * @returns {unknown}
 */
export function extrairJson(texto) {
  if (typeof texto !== 'string') {
    throw new ErroRespostaIAInvalida('Resposta da IA não é texto.', texto);
  }

  const limpo = texto
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    return JSON.parse(limpo);
  } catch (err) {
    throw new ErroRespostaIAInvalida('Resposta da IA não contém JSON válido.', texto);
  }
}

/**
 * Executes a fetch request with timeout and maps transient failures to `ErroIAIndisponivel`.
 *
 * @param {typeof fetch} fetchImpl
 * @param {string} url
 * @param {RequestInit} init
 * @param {number} timeoutMs
 */
async function chamarHttp(fetchImpl, url, init, timeoutMs) {
  let response;
  try {
    response = await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    throw new ErroIAIndisponivel('Falha de rede ou timeout ao consultar a IA.', err);
  }

  if (response.status === 429 || response.status >= 500) {
    throw new ErroIAIndisponivel(
      `Serviço de IA temporariamente indisponível (HTTP ${response.status}).`
    );
  }

  if (!response.ok) {
    const bodyText = await response.text().catch(() => '');
    throw new Error(`Erro HTTP ${response.status} na API de IA: ${bodyText}`);
  }

  return response.json();
}

/**
 * Creates a Google Gemini adapter (`generateContent` REST API).
 *
 * @param {object} options
 * @param {string} options.apiKey
 * @param {string} [options.model]
 * @param {string} [options.baseUrl]
 * @param {number} [options.timeoutMs]
 * @param {typeof fetch} [options.fetchImpl]
 */
export function criarAdaptadorGemini({
  apiKey,
  model = 'gemini-2.5-flash',
  baseUrl = '',
  timeoutMs = 15000,
  fetchImpl = fetch,
}) {
  const endpointBase = (
    baseUrl || 'https://generativelanguage.googleapis.com/v1beta'
  ).replace(/\/+$/, '');

  return {
    provider: 'gemini',
    modelo: model,
    versaoPrompt: VERSAO_PROMPT,

    /**
     * @param {string} texto
     * @param {readonly { codigo: string, descricao?: string }[]} setores
     */
    async classificar(texto, setores) {
      if (!apiKey) {
        throw new ErroIAIndisponivel('AI_API_KEY não configurada para o Gemini.');
      }

      const url = `${endpointBase}/models/${encodeURIComponent(model)}:generateContent`;
      const data = await chamarHttp(
        fetchImpl,
        url,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: montarPromptSistema(setores) }],
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: montarPromptUsuario(texto) }],
              },
            ],
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
          }),
        },
        timeoutMs
      );

      const contentText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
      return extrairJson(contentText);
    },
  };
}

/**
 * Creates an OpenAI-compatible Chat Completions adapter (OpenAI, OpenRouter, Groq, Ollama, etc.).
 *
 * @param {object} options
 * @param {string} options.apiKey
 * @param {string} [options.model]
 * @param {string} [options.baseUrl]
 * @param {number} [options.timeoutMs]
 * @param {typeof fetch} [options.fetchImpl]
 */
export function criarAdaptadorOpenAICompativel({
  apiKey,
  model = 'gpt-4o-mini',
  baseUrl = '',
  timeoutMs = 15000,
  fetchImpl = fetch,
}) {
  const endpointBase = (baseUrl || 'https://api.openai.com/v1').replace(/\/+$/, '');

  return {
    provider: 'openai_compatible',
    modelo: model,
    versaoPrompt: VERSAO_PROMPT,

    /**
     * @param {string} texto
     * @param {readonly { codigo: string, descricao?: string }[]} setores
     */
    async classificar(texto, setores) {
      if (!apiKey && !baseUrl) {
        throw new ErroIAIndisponivel('AI_API_KEY não configurada para o provedor OpenAI.');
      }

      const url = `${endpointBase}/chat/completions`;
      /** @type {Record<string, string>} */
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) {
        headers.Authorization = `Bearer ${apiKey}`;
      }

      const data = await chamarHttp(
        fetchImpl,
        url,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            model,
            temperature: 0,
            response_format: { type: 'json_object' },
            messages: [
              { role: 'system', content: montarPromptSistema(setores) },
              { role: 'user', content: montarPromptUsuario(texto) },
            ],
          }),
        },
        timeoutMs
      );

      const contentText = data?.choices?.[0]?.message?.content;
      return extrairJson(contentText);
    },
  };
}

/**
 * Creates a deterministic local mock adapter for development/testing without external APIs.
 *
 * @param {{ model?: string }} [options]
 */
export function criarAdaptadorMock({ model = 'mock-local' } = {}) {
  return {
    provider: 'mock',
    modelo: model,
    versaoPrompt: VERSAO_PROMPT,

    /**
     * @param {string} texto
     */
    async classificar(texto) {
      const lower = texto.toLowerCase();

      if (lower.includes('cobr') || lower.includes('fatura') || lower.includes('boleto')) {
        return {
          setor: 'financeiro',
          categoria: 'solicitacao',
          reclamacao: true,
          risco: false,
          assunto: 'Solicitação financeira',
        };
      }

      if (lower.includes('entrar') || lower.includes('erro') || lower.includes('senha')) {
        return {
          setor: 'suporte_tecnico',
          categoria: 'problema',
          reclamacao: false,
          risco: false,
          assunto: 'Problema técnico de acesso',
        };
      }

      return {
        setor: 'revisao',
        categoria: 'informacao',
        reclamacao: false,
        risco: false,
        assunto: 'Atendimento aguardando revisão',
      };
    },
  };
}

/**
 * Factory selecting the configured AI provider (`gemini` by default).
 *
 * @param {object} config
 * @param {string} [config.aiProvider]
 * @param {string} [config.aiApiKey]
 * @param {string} [config.aiModel]
 * @param {string} [config.aiBaseUrl]
 * @param {number} [config.aiTimeoutMs]
 * @param {{ fetchImpl?: typeof fetch }} [deps]
 */
export function criarAdaptadorIA(config, { fetchImpl } = {}) {
  const provider = (config?.aiProvider || 'gemini').toLowerCase();

  switch (provider) {
    case 'gemini':
      return criarAdaptadorGemini({
        apiKey: config.aiApiKey || '',
        model: config.aiModel || 'gemini-2.5-flash',
        baseUrl: config.aiBaseUrl || '',
        timeoutMs: config.aiTimeoutMs || 15000,
        fetchImpl,
      });

    case 'openai_compatible':
    case 'openai':
      return criarAdaptadorOpenAICompativel({
        apiKey: config.aiApiKey || '',
        model: config.aiModel || 'gpt-4o-mini',
        baseUrl: config.aiBaseUrl || '',
        timeoutMs: config.aiTimeoutMs || 15000,
        fetchImpl,
      });

    case 'mock':
      return criarAdaptadorMock({ model: config.aiModel || 'mock-local' });

    default:
      throw new RangeError(`Provedor de IA desconhecido: ${provider}`);
  }
}

