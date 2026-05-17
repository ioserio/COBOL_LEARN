const API_URL = 'http://localhost:3000/api';

async function apiRequest(endpoint, options = {}) {
  const token = localStorage.getItem('cobol_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
    ...(options.headers || {})
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers
  });

  if (response.status === 401) {
    localStorage.removeItem('cobol_token');
    localStorage.removeItem('cobol_user');
    window.location.href = '/login.html';
    return null;
  }

  return response;
}

async function apiGet(endpoint) {
  const res = await apiRequest(endpoint);
  if (!res) return null;
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Error en la solicitud');
  }
  return res.json();
}

async function apiPost(endpoint, body) {
  const res = await apiRequest(endpoint, {
    method: 'POST',
    body: JSON.stringify(body)
  });
  if (!res) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Error en la solicitud');
  return data;
}

function requireAuth() {
  const token = localStorage.getItem('cobol_token');
  if (!token) {
    window.location.href = '/login.html';
    return false;
  }
  return true;
}

function getUser() {
  try {
    return JSON.parse(localStorage.getItem('cobol_user'));
  } catch {
    return null;
  }
}

function logout() {
  localStorage.removeItem('cobol_token');
  localStorage.removeItem('cobol_user');
  window.location.href = '/login.html';
}
