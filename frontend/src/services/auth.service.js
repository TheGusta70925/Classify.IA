import { apiRequest, definirCsrfFallback } from './api.js';

export async function login(email, senha) {
  const data = await apiRequest('/auth/login', {
    method: 'POST',
    body: { email, senha },
  });
  definirCsrfFallback(data?.csrfToken);
  return data;
}

export async function logout() {
  await apiRequest('/auth/logout', { method: 'POST' });
  definirCsrfFallback('');
}

export async function getMe() {
  return apiRequest('/auth/me');
}

