import { apiRequest } from './api.js';

export function listarDepartamentosAdmin() {
  return apiRequest('/admin/departamentos');
}

export function criarDepartamentoAdmin(payload) {
  return apiRequest('/admin/departamentos', {
    method: 'POST',
    body: payload,
  });
}

export function atualizarDepartamentoAdmin(id, payload) {
  return apiRequest(`/admin/departamentos/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function listarSetoresAdmin() {
  return apiRequest('/admin/setores');
}

export function criarSetorAdmin(payload) {
  return apiRequest('/admin/setores', {
    method: 'POST',
    body: payload,
  });
}

export function atualizarSetorAdmin(id, payload) {
  return apiRequest(`/admin/setores/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function listarUsuariosAdmin() {
  return apiRequest('/admin/usuarios');
}

export function criarUsuarioAdmin(payload) {
  return apiRequest('/admin/usuarios', {
    method: 'POST',
    body: payload,
  });
}

export function atualizarUsuarioAdmin(id, payload) {
  return apiRequest(`/admin/usuarios/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: payload,
  });
}

export function obterConfiguracoesAdmin() {
  return apiRequest('/admin/configuracoes');
}

export function atualizarConfiguracoesAdmin(payload) {
  return apiRequest('/admin/configuracoes', {
    method: 'PATCH',
    body: payload,
  });
}

export function obterMetricas() {
  return apiRequest('/metricas');
}

