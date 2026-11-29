const API_V1 = import.meta.env.VITE_API_BASE_URL || '/api/v1';
const API_AUTH =
  import.meta.env.VITE_AUTH_BASE_URL ||
  (API_V1.endsWith('/api/v1') ? API_V1.replace(/\/api\/v1$/, '/api/auth') : '/api/auth');

const TOKEN_KEY = 'haajari_auth_token';

function getStoredToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

function setStoredToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

async function request(url, options = {}) {
  const token = getStoredToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };
  const res = await fetch(url, {
    credentials: 'include',
    ...options,
    headers,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.error) {
    const err = new Error(json?.error?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.code = json?.error?.code;
    err.details = json?.error?.details;
    throw err;
  }
  return json.data;
}

export const authService = {
  register: async (payload) => {
    const data = await request(`${API_AUTH}/register`, { method: 'POST', body: JSON.stringify(payload) });
    if (data?.token) setStoredToken(data.token);
    return data;
  },
  login: async (payload) => {
    const data = await request(`${API_AUTH}/login`, { method: 'POST', body: JSON.stringify(payload) });
    if (data?.token) setStoredToken(data.token);
    return data;
  },
  logout: async () => {
    try {
      return await request(`${API_AUTH}/logout`, { method: 'POST' });
    } finally {
      setStoredToken('');
    }
  },
  me: () => request(`${API_AUTH}/me`),
  updateProfile: (payload) =>
    request(`${API_AUTH}/profile`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteAccount: async (payload) => {
    const data = await request(`${API_AUTH}/account`, { method: 'DELETE', body: JSON.stringify(payload) });
    setStoredToken('');
    return data;
  },
  forgotPassword: (payload) =>
    request(`${API_AUTH}/forgot-password`, { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    request(`${API_AUTH}/reset-password`, { method: 'POST', body: JSON.stringify(payload) }),
};

export const dataService = {
  updateCompany: (payload) =>
    request(`${API_V1}/company`, { method: 'PATCH', body: JSON.stringify(payload) }),

  getSites: () => request(`${API_V1}/sites`),
  createSite: (payload) =>
    request(`${API_V1}/sites`, { method: 'POST', body: JSON.stringify(payload) }),

  getSupervisors: () => request(`${API_V1}/supervisors`),
  authorizeSupervisor: (payload) =>
    request(`${API_V1}/supervisors/authorize`, { method: 'POST', body: JSON.stringify(payload) }),
  updateSupervisor: (id, payload) =>
    request(`${API_V1}/supervisors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getWorkers: (siteId, search = '') => {
    const params = new URLSearchParams();
    if (siteId) params.set('siteId', siteId);
    if (search) params.set('search', search);
    return request(`${API_V1}/workers?${params.toString()}`);
  },

  createWorker: (payload) =>
    request(`${API_V1}/workers`, { method: 'POST', body: JSON.stringify(payload) }),

  updateWorker: (id, payload) =>
    request(`${API_V1}/workers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  getWorkerSummary: (id) => request(`${API_V1}/workers/${encodeURIComponent(id)}/summary`),

  getDashboard: (siteId, date) => {
    const params = new URLSearchParams();
    if (siteId) params.set('siteId', siteId);
    if (date) params.set('date', date);
    return request(`${API_V1}/dashboard?${params.toString()}`);
  },

  getAttendance: (siteId, date, status = 'all') => {
    const params = new URLSearchParams({ status });
    if (siteId) params.set('siteId', siteId);
    if (date) params.set('date', date);
    return request(`${API_V1}/attendance?${params.toString()}`);
  },

  getMonthlyAttendance: ({ siteId, year, month }) => {
    const params = new URLSearchParams({ year: String(year), month: String(month) });
    if (siteId) params.set('siteId', siteId);
    return request(`${API_V1}/attendance/monthly?${params.toString()}`);
  },

  upsertAttendanceCell: (payload) =>
    request(`${API_V1}/attendance/cell`, { method: 'PUT', body: JSON.stringify(payload) }),

  getPayments: (siteId, type = 'all', workerId = null) => {
    const params = new URLSearchParams({ type });
    if (siteId) params.set('siteId', siteId);
    if (workerId) params.set('workerId', workerId);
    return request(`${API_V1}/payments?${params.toString()}`);
  },

  parseCommand: (payload) =>
    request(`${API_V1}/commands/parse`, { method: 'POST', body: JSON.stringify(payload) }),

  createManualPreview: (payload) =>
    request(`${API_V1}/commands/manual-preview`, { method: 'POST', body: JSON.stringify(payload) }),

  confirmCommand: (payload) =>
    request(`${API_V1}/commands/confirm`, { method: 'POST', body: JSON.stringify(payload) }),

  cancelCommand: (payload) =>
    request(`${API_V1}/commands/cancel`, { method: 'POST', body: JSON.stringify(payload) }),
};
