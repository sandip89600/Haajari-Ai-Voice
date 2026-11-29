import { localRepository } from './localRepository.js';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api/v1';
export const DATA_MODE = import.meta.env.VITE_DATA_MODE === 'api' ? 'api' : 'local';

async function apiRequest(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || json?.error) {
    throw new Error(json?.error?.message || `Request failed (${res.status})`);
  }
  return json.data;
}

export const dataService = {
  mode: DATA_MODE,

  resetDemo() {
    if (DATA_MODE === 'local') {
      return localRepository.resetDemo();
    }
    throw new Error('Reset is only available in Local Demo Mode');
  },

  async getSites() {
    if (DATA_MODE === 'local') return localRepository.getSites();
    return apiRequest('/sites');
  },

  async getWorkers(siteId, search = '') {
    if (DATA_MODE === 'local') return localRepository.getWorkers(siteId, search);
    const params = new URLSearchParams({ siteId });
    if (search) params.set('search', search);
    return apiRequest(`/workers?${params.toString()}`);
  },

  async createWorker(payload) {
    if (DATA_MODE === 'local') return localRepository.createWorker(payload);
    return apiRequest('/workers', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateWorker(id, payload) {
    if (DATA_MODE === 'local') return localRepository.updateWorker(id, payload);
    return apiRequest(`/workers/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async getWorkerSummary(id) {
    if (DATA_MODE === 'local') return localRepository.getWorkerSummary(id);
    return apiRequest(`/workers/${encodeURIComponent(id)}/summary`);
  },

  async getDashboard(siteId, date) {
    if (DATA_MODE === 'local') return localRepository.getDashboard(siteId, date);
    const params = new URLSearchParams({ siteId, date });
    return apiRequest(`/dashboard?${params.toString()}`);
  },

  async getAttendance(siteId, date, status = 'all') {
    if (DATA_MODE === 'local') return localRepository.getAttendance(siteId, date, status);
    const params = new URLSearchParams({ siteId, date, status });
    return apiRequest(`/attendance?${params.toString()}`);
  },

  async getPayments(siteId, type = 'all', workerId = null) {
    if (DATA_MODE === 'local') return localRepository.getPayments(siteId, type, workerId);
    const params = new URLSearchParams({ siteId, type });
    if (workerId) params.set('workerId', workerId);
    return apiRequest(`/payments?${params.toString()}`);
  },

  async parseCommand(payload) {
    if (DATA_MODE === 'local') return localRepository.parseCommand(payload);
    return apiRequest('/commands/parse', { method: 'POST', body: JSON.stringify(payload) });
  },

  async createManualPreview(payload) {
    if (DATA_MODE === 'local') return localRepository.createManualPreview(payload);
    return apiRequest('/commands/manual-preview', { method: 'POST', body: JSON.stringify(payload) });
  },

  async confirmCommand(payload) {
    if (DATA_MODE === 'local') return localRepository.confirmCommand(payload);
    return apiRequest('/commands/confirm', { method: 'POST', body: JSON.stringify(payload) });
  },

  async cancelCommand(payload) {
    if (DATA_MODE === 'local') return localRepository.cancelCommand(payload);
    return apiRequest('/commands/cancel', { method: 'POST', body: JSON.stringify(payload) });
  },
};
