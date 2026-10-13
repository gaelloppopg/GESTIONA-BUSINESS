const API_BASE = '/api/v1';

const Api = {
  async request(path, options = {}) {
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    const token = Session.getAccessToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;

    let res = await fetch(`${API_BASE}${path}`, { ...options, headers });

    // Token expirado → intenta refresh
    if (res.status === 401 && Session.getRefreshToken()) {
      const refreshed = await this.tryRefresh();
      if (refreshed) {
        headers['Authorization'] = `Bearer ${Session.getAccessToken()}`;
        res = await fetch(`${API_BASE}${path}`, { ...options, headers });
      } else {
        Session.clear();
        window.location.href = '/pages/auth/login.html';
        throw new Error('Sesión expirada');
      }
    }

    const data = await res.json();
    if (!res.ok) throw { status: res.status, ...data };
    return data;
  },

  async tryRefresh() {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: Session.getRefreshToken() }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      const current = Session.load() || {};
      Session.save({
        ...current,
        access_token: data.data.access_token,
        refresh_token: data.data.refresh_token,
      });
      return true;
    } catch { return false; }
  },

  get(p) { return this.request(p, { method: 'GET' }); },
  post(p, b) { return this.request(p, { method: 'POST', body: JSON.stringify(b) }); },
  put(p, b) { return this.request(p, { method: 'PUT', body: JSON.stringify(b) }); },
  del(p) { return this.request(p, { method: 'DELETE' }); },
};

window.Api = Api;