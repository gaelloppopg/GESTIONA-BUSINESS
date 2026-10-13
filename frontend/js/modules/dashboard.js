(function () {
  if (!Auth.requireAuth()) return;

  const user = Session.getUser();
  document.getElementById('greeting').textContent = `Hola, ${user.first_name} 👋`;
  document.getElementById('userRole').textContent = user.role_code.toUpperCase();

  async function safeGet(url) {
    try {
      return await Api.get(url);
    } catch (err) {
      console.warn(`[dashboard] No se pudo cargar ${url}:`, err.message);
      return null;
    }
  }

  async function loadDashboard() {
    const [dash, chart, payments, top, activity] = await Promise.all([
      safeGet('/kpis/dashboard'),
      safeGet('/kpis/sales-chart?days=30'),
      safeGet('/kpis/payment-methods?days=30'),
      safeGet('/kpis/top-products?limit=5&days=30'),
      safeGet('/kpis/recent-activity?limit=8'),
    ]);

    // KPIs base: si fallan, mostrar ceros (nunca debería fallar porque tiene dashboard.view)
    if (dash) renderKPIs(dash.data);
    else renderKPIsEmpty();

    // Cada gráfico solo se renderiza si el endpoint respondió
    if (chart) renderSalesChart(chart.data);
    else hideChart('chartSales', 'Sin acceso a esta gráfica');

    if (payments) renderPaymentsChart(payments.data);
    else hideChart('chartPayments', 'Sin acceso a esta gráfica');

    if (top) renderTopProducts(top.data);
    else hideTable('topProductsTable', 'Sin acceso a este listado');

    if (activity) renderActivity(activity.data);
    else hideActivity('Sin acceso a la actividad');
  }

  function renderKPIsEmpty() {
    ['kpiSalesToday', 'kpiSalesMonth', 'kpiProfit'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = '$0.00';
    });
    const low = document.getElementById('kpiLowStock');
    if (low) low.textContent = '0';
  }

  function renderKPIs(d) {
    document.getElementById('kpiSalesToday').textContent = Fmt.money(d.sales.today.total);
    document.getElementById('kpiSalesTodayCount').textContent = `${d.sales.today.count} transacciones`;
    document.getElementById('kpiSalesMonth').textContent = Fmt.money(d.sales.month.total);

    const growth = d.sales.growth_pct;
    const growthEl = document.getElementById('kpiGrowth');
    if (growth == null) {
      growthEl.textContent = 'Sin histórico';
      growthEl.className = 'kpi-card__delta';
    } else {
      growthEl.className = `kpi-card__delta ${growth >= 0 ? 'up' : 'down'}`;
      growthEl.textContent = `${growth >= 0 ? '▲' : '▼'} ${Math.abs(growth).toFixed(1)}% vs mes anterior`;
    }

    document.getElementById('kpiProfit').textContent = Fmt.money(d.finance.estimated_profit_month);
    document.getElementById('kpiMargin').textContent = `Margen ${d.finance.margin_pct.toFixed(1)}%`;
    document.getElementById('kpiLowStock').textContent = d.inventory.low_stock_count;

    const cash = document.getElementById('cashStatus');
    if (d.cash.status === 'open') {
      cash.className = 'badge badge--success';
      cash.textContent = `Caja: ${Fmt.money(d.cash.total_sales)}`;
    } else {
      cash.className = 'badge badge--muted';
      cash.textContent = 'Caja cerrada';
    }
  }

  function hideChart(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    const parent = el.parentElement;
    parent.innerHTML = `<p class="text-muted text-center" style="padding:60px 20px">${msg}</p>`;
  }

  function hideTable(id, msg) {
    const tbody = document.querySelector(`#${id} tbody`);
    if (tbody) tbody.innerHTML = `<tr><td colspan="3" class="text-center text-muted" style="padding:40px">${msg}</td></tr>`;
  }

  function hideActivity(msg) {
    const el = document.getElementById('recentActivity');
    if (el) el.innerHTML = `<p class="text-muted text-center" style="padding:20px">${msg}</p>`;
  }

  function renderSalesChart(data) {
    if (!data.length) {
      hideChart('chartSales', 'Sin ventas en el período');
      return;
    }
    const ctx = document.getElementById('chartSales').getContext('2d');
    new Chart(ctx, {
      type: 'line',
      data: {
        labels: data.map((d) => new Date(d.date).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' })),
        datasets: [{
          label: 'Ventas',
          data: data.map((d) => d.total),
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79,70,229,0.1)',
          fill: true,
          tension: 0.35,
          pointRadius: 3,
          pointBackgroundColor: '#4f46e5',
        }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, ticks: { callback: (v) => '$' + v } } },
      },
    });
  }

  function renderPaymentsChart(data) {
    if (!data.length) {
      hideChart('chartPayments', 'Sin datos de pagos');
      return;
    }
    const labels = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia', other: 'Otro' };
    const colors = ['#4f46e5', '#10b981', '#f59e0b', '#6b7280'];

    const ctx = document.getElementById('chartPayments').getContext('2d');
    new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: data.map((d) => labels[d.method] || d.method),
        datasets: [{ data: data.map((d) => d.total), backgroundColor: colors, borderWidth: 0 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } } },
      },
    });
  }

  function renderTopProducts(data) {
    const tbody = document.querySelector('#topProductsTable tbody');
    if (!data.length) {
      tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted" style="padding:40px">Aún no hay ventas</td></tr>';
      return;
    }
    tbody.innerHTML = data.map((p, i) => `
      <tr>
        <td><strong>${i + 1}.</strong> ${p.product_name}</td>
        <td class="text-right">${Fmt.number(p.units_sold)}</td>
        <td class="text-right"><strong>${Fmt.money(p.revenue)}</strong></td>
      </tr>
    `).join('');
  }

  function renderActivity(data) {
    const el = document.getElementById('recentActivity');
    if (!data.length) {
      el.innerHTML = '<p class="text-muted text-center" style="padding:20px">Sin actividad</p>';
      return;
    }
    el.innerHTML = data.map((a) => `
      <div style="padding:10px 0;border-bottom:1px solid var(--border)">
        <div style="display:flex;justify-content:space-between;gap:8px">
          <div style="font-size:13px;font-weight:500">${a.message || a.action}</div>
          <div style="font-size:11px;color:var(--text-muted);white-space:nowrap">${Fmt.timeAgo(a.at)}</div>
        </div>
        <div style="font-size:11px;color:var(--text-muted);margin-top:2px">
          ${a.user ? `👤 ${a.user}` : ''} ${a.branch ? `· 🏢 ${a.branch}` : ''}
        </div>
      </div>
    `).join('');
  }

  loadDashboard();
})();