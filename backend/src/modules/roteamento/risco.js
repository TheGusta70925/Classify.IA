/**
 * Deterministic risk-signal patterns reinforcing AI risk detection (RN-06):
 * legal threats, fraud suspicion, data leaks, and security risks.
 *
 * @type {ReadonlyArray<{ termo: string, regex: RegExp }>}
 */
export const PADROES_RISCO = Object.freeze([
  // Ameaça jurídica
  { termo: 'justica', regex: /\b(justica|judicial|tribunal)\b/ },
  { termo: 'procon', regex: /\bprocon\b/ },
  { termo: 'advogado', regex: /\badvogad[oa]s?\b/ },
  { termo: 'processar', regex: /\b(processar|processo\s+judicial|acao\s+judicial)\b/ },
  { termo: 'ministerio_publico', regex: /\bministerio\s+publico\b/ },

  // Suspeita de fraude
  { termo: 'fraude', regex: /\bfraudes?\b/ },
  { termo: 'golpe', regex: /\bgolpes?\b/ },
  { termo: 'estelionato', regex: /\bestelionato\b/ },
  { termo: 'cartao_clonado', regex: /\b(clonad[oa]|clonaram)\b/ },

  // Vazamento de dados
  { termo: 'vazamento', regex: /\b(vazamento|vazaram|dados\s+vazados)\b/ },
  { termo: 'lgpd', regex: /\b(lgpd|anpd)\b/ },

  // Risco à segurança
  { termo: 'hackeado', regex: /\b(hackead[oa]|hacker|invadiram|conta\s+invadida)\b/ },
  { termo: 'acesso_nao_autorizado', regex: /\bacesso\s+nao\s+autorizado\b/ },
  { termo: 'phishing', regex: /\b(phishing|ransomware)\b/ },
]);

/**
 * Normalizes text by lowercasing and stripping diacritics for deterministic matching.
 *
 * @param {string} texto
 * @returns {string}
 */
export function normalizarTexto(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Scans client message text for deterministic RN-06 risk signals.
 *
 * @param {unknown} mensagem
 * @returns {{ detectado: boolean, termosEncontrados: string[] }}
 */
export function detectarSinaisDeRisco(mensagem) {
  if (typeof mensagem !== 'string' || mensagem.trim().length === 0) {
    return { detectado: false, termosEncontrados: [] };
  }

  const normalizado = normalizarTexto(mensagem);
  /** @type {string[]} */
  const termosEncontrados = [];

  for (const { termo, regex } of PADROES_RISCO) {
    if (regex.test(normalizado)) {
      termosEncontrados.push(termo);
    }
  }

  return {
    detectado: termosEncontrados.length > 0,
    termosEncontrados,
  };
}

