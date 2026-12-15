/**
 * Masks sensitive personal data (email, credit card, phone, CPF) before sending text to an external LLM.
 *
 * @param {unknown} texto
 * @returns {string}
 */
export function mascararDadosSensiveis(texto) {
  if (typeof texto !== 'string' || texto.length === 0) {
    return '';
  }

  return texto
    // E-mail
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[EMAIL]')
    // Cartão de crédito (13 a 19 dígitos, contínuos ou agrupados)
    .replace(/(?<!\d)(?:\d{4}[ -]?){3}\d{1,7}(?!\d)|(?<!\d)\d{13,19}(?!\d)/g, '[CARTAO]')
    // CPF formatado (000.000.000-00)
    .replace(/(?<!\d)\d{3}\.\d{3}\.\d{3}-\d{2}(?!\d)/g, '[CPF]')
    // Telefone brasileiro com DDD (com ou sem +55)
    .replace(
      /(?<!\d)(?:\+?55[\s-]*)?(?:\(\d{2}\)\s*|\d{2}[\s-]+)(?:9\d{4}|\d{4})[-\s]?\d{4}(?!\d)/g,
      '[TELEFONE]'
    )
    // CPF sem pontuação (11 dígitos isolados)
    .replace(/(?<!\d)\d{11}(?!\d)/g, '[CPF]');
}

