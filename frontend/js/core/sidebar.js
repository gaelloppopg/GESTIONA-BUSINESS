/**
 * Sidebar dinámico: genera los links según los permisos del usuario.
 * Uso: Sidebar.render('dashboard'); // marca como activo el que coincida
 */
const Sidebar = {
  // Definición de cada link: [href, label, ícono, permiso requerido (o null)]
  links: [
    // Sección principal
    { href: '/pages/owner/dashboard.html',  label: 'Dashboard',      icon: 'grid',      perm: 'dashboard.view', section: null },
    { href: '/pages/owner/sales.html',      label: 'Ventas',         icon: 'check',     perm: 'sales.view' },
    { href: '/pages/owner/new-sale.html',   label: 'Nueva venta',    icon: 'cart',      perm: 'sales.create' },
    { href: '/pages/owner/inventory.html',  label: 'Inventario',     icon: 'box',       perm: 'inventory.view' },
    { href: '/pages/owner/products.html',   label: 'Productos',      icon: 'tag',       perm: 'products.view' },
    { href: '/pages/owner/customers.html',  label: 'Clientes',       icon: 'users',     perm: 'customers.view' },
    { href: '/pages/owner/cash.html',       label: 'Caja',           icon: 'cash',      perm: 'cash.view' },

    // Sección Análisis
    { href: '/pages/owner/employees.html',  label: 'Empleados',      icon: 'employee',  perm: 'employees.view', section: 'Análisis' },
    { href: '/pages/owner/reports.html',    label: 'Reportes',       icon: 'chart',     perm: 'reports.view' },

    // Sección Sistema
    { href: '/pages/owner/audit.html',      label: 'Auditoría',      icon: 'shield',    perm: 'audit.view', section: 'Sistema' },
    { href: '/pages/owner/notifications.html', label: 'Notificaciones', icon: 'bell',    perm: 'notifications.view' },

    { href: '/pages/owner/subscription.html', label: 'Suscripción', icon: 'card', perm: 'subscription.view', section: 'Sistema' },
    { href: '/pages/owner/subscription.html', label: 'Mi plan', icon: 'card', perm: 'subscription.view', section: 'Sistema' },
  ],
  

  icons: {
    grid:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
    check:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11"/></svg>',
    cart:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/></svg>',
    box:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>',
    tag:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
    users:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/></svg>',
    cash:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>',
    employee: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
    chart:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>',
    shield:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
    bell:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>',
    logout:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',  
    card: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2"/><line x1="1" y1="10" x2="23" y2="10"/></svg>',
},

render(activeLink = '') {
  const user = Session.getUser();
  if (!user) return;

  const roleEl = document.getElementById('userRole');
  if (roleEl) roleEl.textContent = user.role_code.toUpperCase();

  const nav = document.querySelector('.sidebar__nav');
  if (!nav) return;

  nav.innerHTML = '';
  let currentSection = null;

  this.links.forEach((link) => {
    if (link.section && link.section !== currentSection) {
      const sec = document.createElement('div');
      sec.className = 'sidebar__section';
      sec.textContent = link.section;
      nav.appendChild(sec);
      currentSection = link.section;
    }

    if (link.perm && !Session.hasPermission(link.perm)) return;

    const a = document.createElement('a');
    a.className = 'sidebar__link';
    if (link.href === activeLink || window.location.pathname === link.href) {
      a.classList.add('active');
    }
    a.href = link.href;
    a.innerHTML = `${this.icons[link.icon] || ''}<span>${link.label}</span>`;

    // Badge "PRO" si el link requiere un plan superior
    if (link.minPlan && !this.userHasPlan(link.minPlan)) {
      a.innerHTML += `<span style="margin-left:auto;background:linear-gradient(135deg,#f59e0b,#f97316);color:#fff;font-size:9px;padding:2px 6px;border-radius:4px;font-weight:700">PRO</span>`;
    }

    nav.appendChild(a);
  });

  const logout = document.createElement('a');
  logout.className = 'sidebar__link';
  logout.href = '#';
  logout.onclick = (e) => { e.preventDefault(); Auth.logout(); };
  logout.innerHTML = `${this.icons.logout}<span>Cerrar sesión</span>`;
  nav.appendChild(logout);
},

userHasPlan(minPlan) {
  const userPlan = Session.getSubscriptionPlan?.();
  if (!userPlan) return true; // si no sabemos, mostrar todo
  const order = { free: 0, business: 1, enterprise: 2 };
  return (order[userPlan] || 0) >= (order[minPlan] || 0);
},

  /**
   * Guard: redirige si el usuario no tiene el permiso requerido.
   * Uso: Sidebar.requirePermission('kpis.view');
   */
  requirePermission(...codes) {
    if (!Session.hasAnyPermission(...codes)) {
      window.location.href = '/pages/owner/dashboard.html';
      return false;
    }
    return true;
  },
};

window.Sidebar = Sidebar;