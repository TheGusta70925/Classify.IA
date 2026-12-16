let csrfFallback = '';

/**
 * Structured error returned by the backend API.
 */
export class ApiError extends Error {
  /**
   * @param {{ status: number, codigo: string, mensagem: string, detalhes?: unknown }} params
   */
  constructor({ status, codigo, mensagem, detalhes = null }) {
    super(mensagem);
    this.name = 'ApiError';
    this.status = status;
    this.codigo = codigo;
    this.mensagem = mensagem;
    this.detalhes = detalhes;
  }
}

export function definirCsrfFallback(token) {
  csrfFallback = token || '';
}

function lerCookie(nome) {
  const prefix = `${nome}=`;
  const parts = document.cookie.split(';');
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return decodeURIComponent(trimmed.slice(prefix.length));
    }
  }
  return '';
}

/**
 * Executes a JSON request against `/api/v1` with session cookies and CSRF header.
 *
 * @param {string} path
 * @param {{ method?: string, body?: unknown, headers?: Record<string, string> }} [options]
 */
export async function apiRequest(path, { method = 'GET', body, headers = {} } = {}) {
  const finalHeaders = { ...headers };

  if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  if (method !== 'GET' && method !== 'HEAD') {
    const csrf = lerCookie('csrf_token') || csrfFallback;
    if (csrf) {
      finalHeaders['x-csrf-token'] = csrf;
    }
  }

  const response = await fetch(`/api/v1${path}`, {
    method,
    credentials: 'include',
    headers: finalHeaders,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 204) {
    return null;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json();
  }

  if (!response.ok) {
    throw new ApiError({
      status: response.status,
      codigo: data?.codigo || 'ERRO_REQUISICAO',
      mensagem: data?.mensagem || 'Não foi possível concluir a operação.',
      detalhes: data?.detalhes ?? null,
    });
  }

  return data;
}

