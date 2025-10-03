const API_BASE = '';

async function request(path, { method = 'GET', body, headers } = {}) {
  const res = await fetch(`${API_BASE}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(headers || {}) },
    credentials: 'include',
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = 'Request failed';
    try { const j = await res.json(); msg = j.message || msg; } catch {}
    throw new Error(msg);
  }
  const ct = res.headers.get('content-type') || '';
  return ct.includes('application/json') ? res.json() : res.text();
}

export const api = {
  // Auth
  me: () => request('/auth/me'),
  login: (u, p) => request('/auth/login', { method: 'POST', body: { username: u, password: p } }),
  register: (u, p) => request('/auth/register', { method: 'POST', body: { username: u, password: p } }),
  logout: () => request('/auth/logout', { method: 'POST' }),

  // Quizzes
  listQuizzes: () => request('/quizzes'),
  getQuiz: (id) => request(`/quizzes/${id}`),
  createQuiz: (payload) => request('/quizzes', { method: 'POST', body: payload }),

  // Attempts
  submit: (quizId, answers) => request(`/attempts/${quizId}/submit`, {
    method: 'POST', body: { answers }
  })
};
