(function () {
  if (!Auth.requireAuth()) return;

  const state = {
    products: [],
    cart: [],
    branchId: Session.getUser()?.branch_id || 1,
  };

  const $ = (id) => document.getElementById(id);

  async function loadProducts() {
    try {
      const res = await Api.get('/sales/products-available?branch_id=' + state.branchId);
      state.products = res.data || [];
    } catch {
      try {
        const res = await Api.get('/products?limit=100');
        state.products = res.data || [];
      } catch {
        state.products = [];
      }
    }
    renderProducts();
  }

  function renderProducts(filter = '') {
    const tbody = document.querySelector('#productsTable tbody');
    const list = state.products.filter((p) =>
      !filter ||
      p.name.toLowerCase().includes(filter.toLowerCase()) ||
      (p.sku && p.sku.toLowerCase().includes(filter.toLowerCase()))
    );

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted" style="padding:40px">Sin productos. Créalos primero en la BD.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map((p) => `
      <tr>
        <td><strong>${p.name}</strong>${p.sku ? `<div class="text-muted" style="font-size:12px">${p.sku}</div>` : ''}</td>
        <td class="text-right">${Fmt.money(p.price)}</td>
        <td class="text-right">${p.quantity ?? '—'}</td>
        <td class="text-right"><button class="btn btn--sm btn--primary" data-add="${p.id}">+ Agregar</button></td>
      </tr>
    `).join('');

    tbody.querySelectorAll('[data-add]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(Number(btn.dataset.add)));
    });
  }

  function addToCart(productId) {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return;

    const existing = state.cart.find((c) => c.product_id === productId);
    if (existing) {
      existing.quantity++;
    } else {
      state.cart.push({
        product_id: product.id,
        name: product.name,
        unit_price: Number(product.price),
        tax_rate: Number(product.tax_rate || 16),
        quantity: 1,
      });
    }
    renderCart();
  }

  function updateQty(productId, delta) {
    const item = state.cart.find((c) => c.product_id === productId);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity <= 0) {
      state.cart = state.cart.filter((c) => c.product_id !== productId);
    }
    renderCart();
  }

  function renderCart() {
    const container = $('cartItems');
    if (!state.cart.length) {
      container.innerHTML = '<p class="text-muted text-center" style="padding:40px">Sin productos</p>';
      updateTotals(0, 0, 0);
      $('checkoutBtn').disabled = true;
      return;
    }

    container.innerHTML = state.cart.map((c) => `
      <div class="cart-item">
        <div class="cart-item__info">
          <div class="cart-item__name">${c.name}</div>
          <div class="cart-item__meta">${Fmt.money(c.unit_price)} c/u</div>
        </div>
        <div class="cart-item__qty">
          <button data-minus="${c.product_id}">−</button>
          <span style="min-width:20px;text-align:center">${c.quantity}</span>
          <button data-plus="${c.product_id}">+</button>
        </div>
      </div>
    `).join('');

    container.querySelectorAll('[data-plus]').forEach((b) =>
      b.addEventListener('click', () => updateQty(Number(b.dataset.plus), 1))
    );
    container.querySelectorAll('[data-minus]').forEach((b) =>
      b.addEventListener('click', () => updateQty(Number(b.dataset.minus), -1))
    );

    let subtotal = 0, tax = 0;
    state.cart.forEach((c) => {
      const line = c.unit_price * c.quantity;
      subtotal += line;
      tax += line * (c.tax_rate / 100);
    });
    updateTotals(subtotal, tax, subtotal + tax);
    $('checkoutBtn').disabled = false;
  }

  function updateTotals(subtotal, tax, total) {
    $('cartSubtotal').textContent = Fmt.money(subtotal);
    $('cartTax').textContent = Fmt.money(tax);
    $('cartTotal').textContent = Fmt.money(total);
  }

  async function checkout() {
    if (!state.cart.length) return;

    const method = $('paymentMethod').value;
    const amount = Number($('paymentAmount').value);
    const total = state.cart.reduce((s, c) => s + c.unit_price * c.quantity * (1 + c.tax_rate / 100), 0);

    if (!amount || amount < total - 0.01) {
      Toast.warning('Pago insuficiente', `El total es ${Fmt.money(total)}`);
      return;
    }

    const btn = $('checkoutBtn');
    btn.disabled = true;
    btn.textContent = 'Registrando...';

    try {
      const res = await Api.post('/sales', {
        branch_id: state.branchId,
        items: state.cart.map((c) => ({
          product_id: c.product_id,
          quantity: c.quantity,
          unit_price: c.unit_price,
        })),
        payments: [{ method, amount }],
      });

      Toast.success('Venta registrada', `Folio ${res.data.folio} · ${Fmt.money(res.data.total)}`);
      state.cart = [];
      $('paymentAmount').value = '';
      renderCart();
      loadProducts();
    } catch (err) {
      Toast.error('Error', err.message || 'No se pudo registrar.');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Registrar venta';
    }
  }

  $('search').addEventListener('input', (e) => renderProducts(e.target.value));
  $('checkoutBtn').addEventListener('click', checkout);

  renderCart();
  loadProducts();
})();