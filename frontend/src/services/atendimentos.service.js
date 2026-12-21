import { apiRequest } from './api.js';

export async function criarAtendimento({ nome, email, mensagem }) {
  return apiRequest('/atendimentos', {
    method: 'POST',
    headers: {
      'Idempotency-Key': crypto.randomUUID(),
    },
    body: { nome, email, mensagem, canal: 'CHAT' },
  });
}

export async function consultarProtocolo(protocolo) {
  return apiRequest(`/atendimentos/protocolo/${encodeURIComponent(protocolo)}`);
}

export async function listarAtendimentos(filtros = {}) {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(filtros)) {
    if (v !== undefined && v !== null && v !== '') {
      params.set(k, String(v));
    }
  }
  const qs = params.toString();
  return apiRequest(`/atendimentos${qs ? `?${qs}` : ''}`);
}

export async function detalharAtendimento(id) {
  return apiRequest(`/atendimentos/${encodeURIComponent(id)}`);
}

export async function listarSetoresAtivos() {
  return apiRequest('/setores');
}

export async function assumirAtendimento(id, versao) {
  return apiRequest(`/atendimentos/${encodeURIComponent(id)}/assumir`, {
    method: 'POST',
    body: { versao },
  });
}

export async function revisarAtendimento(id, payload) {
  return apiRequest(`/atendimentos/${encodeURIComponent(id)}/revisao`, {
    method: 'POST',
    body: payload,
  });
}

export async function devolverAtendimento(id, { motivo, versao }) {
  return apiRequest(`/atendimentos/${encodeURIComponent(id)}/devolver`, {
    method: 'POST',
    body: { motivo, versao },
  });
}

export async function resolverAtendimento(id, versao) {
  return apiRequest(`/atendimentos/${encodeURIComponent(id)}/resolver`, {
    method: 'POST',
    body: { versao },
  });
}

export async function responderAtendimento(id, mensagem) {
  return apiRequest(`/atendimentos/${encodeURIComponent(id)}/responder`, {
    method: 'POST',
    body: { mensagem },
  });
}

export async function responderPorProtocolo(protocolo, mensagem) {
  return apiRequest(
    `/atendimentos/protocolo/${encodeURIComponent(protocolo)}/responder`,
    {
      method: 'POST',
      body: { mensagem },
    }
  );
}

