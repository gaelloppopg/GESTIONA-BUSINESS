const Toast = {
  container: null,
  init() {
    if (this.container) return;
    this.container = document.createElement('div');
    this.container.className = 'toast-container';
    document.body.appendChild(this.container);
  },
  show(title, message = '', type = 'info', duration = 4000) {
    this.init();
    const el = document.createElement('div');
    el.className = `toast toast--${type}`;
    el.innerHTML = `
      <div style="flex:1">
        <div class="toast__title">${title}</div>
        ${message ? `<div class="toast__message">${message}</div>` : ''}
      </div>
    `;
    this.container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateX(20px)';
      setTimeout(() => el.remove(), 200);
    }, duration);
  },
  success(t, m) { this.show(t, m, 'success'); },
  error(t, m)   { this.show(t, m, 'error'); },
  warning(t, m) { this.show(t, m, 'warning'); },
  info(t, m)    { this.show(t, m, 'info'); },
};

window.Toast = Toast;