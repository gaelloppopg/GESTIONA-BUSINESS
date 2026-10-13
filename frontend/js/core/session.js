const Session = {
  KEY: 'gb_session',
  save(d) { localStorage.setItem(this.KEY, JSON.stringify(d)); },
  load() {
    try { const r = localStorage.getItem(this.KEY); return r ? JSON.parse(r) : null; }
    catch { return null; }
  },
  clear() { localStorage.removeItem(this.KEY); },
  getAccessToken() { return this.load()?.access_token || null; },
  getRefreshToken() { return this.load()?.refresh_token || null; },
  getUser() { return this.load()?.user || null; },
  getPermissions() { return this.load()?.permissions || []; },
  isAuthenticated() {
    const s = this.load();
    if (!s || !s.access_token) return false;
    try {
      const p = JSON.parse(atob(s.access_token.split('.')[1]));
      return p.exp * 1000 > Date.now();
    } catch { return false; }
  },
  hasRole(role) { return this.getUser()?.role_code === role; },
  hasPermission(code) {
    const perms = this.getPermissions();
    return perms.includes(code);
  },
  hasAnyPermission(...codes) {
    const perms = this.getPermissions();
    return codes.some((c) => perms.includes(c));
  },
  getSubscriptionPlan() {
  return this.load()?.user?.plan_code || this.load()?.plan_code || null;
},
};
window.Session = Session;