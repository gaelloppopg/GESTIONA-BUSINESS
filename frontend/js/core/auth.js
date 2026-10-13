const Auth = {
  requireAuth() {
    if (!Session.isAuthenticated()) {
      window.location.href = '/pages/auth/login.html';
      return false;
    }
    return true;
  },

  redirectIfLoggedIn() {
    if (Session.isAuthenticated()) {
      window.location.href = '/pages/owner/dashboard.html';
      return true;
    }
    return false;
  },

  async login(email, password) {
    const res = await fetch('/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) throw data;
    Session.save(data.data);
    return data.data;
  },

  logout() {
    const refresh = Session.getRefreshToken();
    if (refresh) {
      fetch('/api/v1/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refresh }),
      }).catch(() => {});
    }
    Session.clear();
    window.location.href = '/pages/auth/login.html';
  },
};

window.Auth = Auth;