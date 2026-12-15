/**
 * Builds Pino logger configuration with PII and credential redaction.
 *
 * @param {string} [nodeEnv]
 */
export function createLoggerOptions(nodeEnv = 'development') {
  return {
    level: nodeEnv === 'test' ? 'silent' : 'info',
    redact: {
      paths: [
        'req.headers.authorization',
        'req.headers.cookie',
        '*.senha',
        '*.password',
        '*.email',
        '*.mensagem',
      ],
      censor: '[REDACTED]',
    },
  };
}

