/**
 * api.js — Central API helper
 *
 * Every request uses the JWT token from localStorage.
 * Usage: import api from '../api';
 *        const data = await api.get('/appointments/');
 */

const API_ORIGIN = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');
export const API_BASE_URL = `${API_ORIGIN}/api`;

// Helper: get stored JWT access token
function getToken() {
  return localStorage.getItem('access');
}

// Helper: build headers (with optional Content-Type override)
function buildHeaders(isFormData = false) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';
  return headers;
}

// Core fetch wrapper — throws on non-2xx
async function request(method, path, body = null, isFormData = false) {
  const options = {
    method,
    headers: buildHeaders(isFormData),
  };

  if (body) {
    options.body = isFormData ? body : JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, options);

  // Parse JSON (or return empty on 204)
  if (response.status === 204) return null;
  const data = await response.json();

  if (!response.ok) {
    // Attach parsed error body to the thrown error
    const err = new Error('API Error');
    err.data = data;
    err.status = response.status;
    throw err;
  }

  return data;
}

const api = {
  get:    (path)         => request('GET', path),
  post:   (path, body)   => request('POST', path, body),
  put:    (path, body)   => request('PUT', path, body),
  patch:  (path, body)   => request('PATCH', path, body),
  delete: (path)         => request('DELETE', path),
  postForm:  (path, form) => request('POST',  path, form, true),
  patchForm: (path, form) => request('PATCH', path, form, true),
};

export default api;
