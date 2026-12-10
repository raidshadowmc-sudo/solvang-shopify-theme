/**
 * Solvang Architectural Furniture Theme - Client Runtime (ES Module, Zero Dependencies)
 */

const moneyFormat = (cents) => {
  const amount = (Number(cents || 0) / 100).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
  const fmt = window.SOLVANG?.moneyFormat || '${{amount}}';
  return fmt.replace(/\{\{\s*amount[^}]*\}\}/, amount);
};

class CartDrawerController {
  constructor() {
    this.drawer = document.querySelector('[data-cart-drawer]');
    if (!this.drawer) return;

    this.itemsEl = this.drawer.querySelector('[data-cart-items]');
    this.subtotalEl = this.drawer.querySelector('[data-cart-subtotal]');
    this.countEls = document.querySelectorAll('[data-cart-count]');
    this.shippingText = this.drawer.querySelector('[data-shipping-text]');
    this.shippingFill = this.drawer.querySelector('[data-shipping-fill]');
    this.noteInput = this.drawer.querySelector('[data-cart-note]');

    document.querySelectorAll('[data-cart-open]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        this.open();
      });
    });

    this.drawer.querySelectorAll('[data-cart-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.close());
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !this.drawer.hidden) this.close();
    });

    document.body.addEventListener('click', (e) => {
      const quickBtn = e.target.closest('[data-quick-add]');
      if (quickBtn) {
        const variantId = quickBtn.dataset.variantId;
        if (variantId) this.addItem(Number(variantId), 1);
      }

      const qtyBtn = e.target.closest('[data-cart-qty]');
      if (qtyBtn) {
        const key = qtyBtn.dataset.key;
        const nextQty = Number(qtyBtn.dataset.cartQty);
        if (key) this.changeQty(key, nextQty);
      }
    });

    if (this.noteInput) {
      let timer = null;
      this.noteInput.addEventListener('input', () => {
        clearTimeout(timer);
        timer = setTimeout(() => {
          fetch(`${window.SOLVANG.routes.cart_update_url}.js`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ note: this.noteInput.value }),
          });
        }, 450);
      });
    }
  }

  open() {
    this.drawer.hidden = false;
    document.body.style.overflow = 'hidden';
  }

  close() {
    this.drawer.hidden = true;
    document.body.style.overflow = '';
  }

  async addItem(variantId, quantity = 1) {
    const res = await fetch(`${window.SOLVANG.routes.cart_add_url}.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: [{ id: variantId, quantity }] }),
    });
    if (!res.ok) return;
    await this.refresh();
    this.open();
  }

  async changeQty(key, quantity) {
    const res = await fetch(`${window.SOLVANG.routes.cart_change_url}.js`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: key, quantity: Math.max(0, quantity) }),
    });
    if (res.ok) {
      const cart = await res.json();
      this.render(cart);
    }
  }

  async refresh() {
    const res = await fetch(`${window.SOLVANG.routes.cart_url}.js`);
    if (!res.ok) return;
    const cart = await res.json();
    this.render(cart);
  }

  render(cart) {
    this.countEls.forEach((el) => {
      el.textContent = String(cart.item_count || 0);
    });
    if (this.subtotalEl) {
      this.subtotalEl.textContent = moneyFormat(cart.total_price);
    }
    const threshold = Number(window.SOLVANG?.freeShippingThreshold || 150000);
    const pct = Math.min(100, Math.round(((cart.total_price || 0) / threshold) * 100));
    if (this.shippingFill) this.shippingFill.style.width = `${pct}%`;
    if (this.shippingText) {
      if ((cart.total_price || 0) >= threshold) {
        this.shippingText.textContent = window.SOLVANG.strings.freeShippingUnlocked;
      } else {
        const diff = moneyFormat(threshold - (cart.total_price || 0));
        this.shippingText.textContent = window.SOLVANG.strings.freeShippingRemaining.replace(
          '{{ amount }}',
          diff
        );
      }
    }

    if (!this.itemsEl) return;
    if (!cart.items || cart.items.length === 0) {
      this.itemsEl.innerHTML = `<p class="cart-drawer__empty">Your bag is empty.</p>`;
      return;
    }

    this.itemsEl.innerHTML = cart.items
      .map(
        (item) => `
        <div class="cart-line" data-key="${item.key}">
          <a href="${item.url}" class="cart-line__media">
            ${item.featured_image?.url ? `<img src="${item.featured_image.url}" alt="${item.product_title}" width="80" height="100">` : ''}
          </a>
          <div class="cart-line__info">
            <a href="${item.url}" class="cart-line__title">${item.product_title}</a>
            ${item.variant_title ? `<div class="cart-line__variant">${item.variant_title}</div>` : ''}
            <div class="cart-line__bottom">
              <div class="qty-stepper is-compact">
                <button type="button" data-cart-qty="${item.quantity - 1}" data-key="${item.key}">-</button>
                <span>${item.quantity}</span>
                <button type="button" data-cart-qty="${item.quantity + 1}" data-key="${item.key}">+</button>
              </div>
              <span class="cart-line__price">${moneyFormat(item.final_line_price)}</span>
            </div>
          </div>
        </div>`
      )
      .join('');
  }
}

class SwatchPreviewController {
  constructor() {
    document.querySelectorAll('[data-product-card]').forEach((card) => {
      const img = card.querySelector('[data-card-image]');
      const quickAdd = card.querySelector('[data-quick-add]');
      card.querySelectorAll('[data-swatch-btn]').forEach((btn) => {
        btn.addEventListener('click', () => {
          card.querySelectorAll('[data-swatch-btn]').forEach((b) => b.classList.remove('is-active'));
          btn.classList.add('is-active');
          if (img && btn.dataset.variantImg) img.src = btn.dataset.variantImg;
          if (quickAdd && btn.dataset.variantId) quickAdd.dataset.variantId = btn.dataset.variantId;
        });
      });
    });
  }
}

class ProductVariantController {
  constructor(cartDrawer) {
    const root = document.querySelector('[data-product-root]');
    if (!root) return;

    const jsonEl = root.querySelector('[data-product-variants]');
    const variants = jsonEl ? JSON.parse(jsonEl.textContent || '[]') : [];
    const hiddenId = root.querySelector('[data-variant-id-input]');
    const mainImg = root.querySelector('[data-pdp-main-image]');
    const submitBtn = root.querySelector('[data-add-to-cart-btn]');

    root.querySelectorAll('[data-pdp-thumb]').forEach((thumb) => {
      thumb.addEventListener('click', () => {
        root.querySelectorAll('[data-pdp-thumb]').forEach((t) => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
        if (mainImg && thumb.dataset.pdpThumb) mainImg.src = thumb.dataset.pdpThumb;
      });
    });

    root.querySelectorAll('[data-variant-picker] input[type="radio"]').forEach((radio) => {
      radio.addEventListener('change', () => {
        const group = radio.closest('fieldset');
        group?.querySelectorAll('.variant-pill').forEach((p) => p.classList.remove('is-selected'));
        radio.closest('.variant-pill')?.classList.add('is-selected');
        const label = group?.querySelector('[data-option-selected]');
        if (label) label.textContent = radio.value;

        const chosen = Array.from(root.querySelectorAll('[data-variant-picker] fieldset')).map(
          (fs) => fs.querySelector('input:checked')?.value
        );
        const match = variants.find((v) => chosen.every((opt, i) => v.options[i] === opt));
        if (!match) return;

        if (hiddenId) hiddenId.value = String(match.id);
        if (mainImg && match.featured_image?.src) mainImg.src = match.featured_image.src;
        if (submitBtn) {
          submitBtn.disabled = !match.available;
          submitBtn.textContent = match.available
            ? window.SOLVANG.strings.addToCart
            : window.SOLVANG.strings.soldOut;
        }
      });
    });

    root.querySelectorAll('[data-qty-stepper]').forEach((stepper) => {
      const input = stepper.querySelector('input[name="quantity"]');
      stepper.querySelector('[data-qty-minus]')?.addEventListener('click', () => {
        input.value = String(Math.max(1, Number(input.value || 1) - 1));
      });
      stepper.querySelector('[data-qty-plus]')?.addEventListener('click', () => {
        input.value = String(Number(input.value || 1) + 1);
      });
    });

    const form = root.querySelector('[data-product-form]');
    form?.addEventListener('submit', async (e) => {
      if (!window.SOLVANG?.routes?.cart_add_url || !cartDrawer?.drawer) return;
      e.preventDefault();
      const variantId = Number(hiddenId?.value || 0);
      const qty = Number(form.querySelector('input[name="quantity"]')?.value || 1);
      if (variantId) await cartDrawer.addItem(variantId, qty);
    });
  }
}

class RoomLookbookController {
  constructor() {
    document.querySelectorAll('[data-lookbook]').forEach((root) => {
      const pins = root.querySelectorAll('[data-lookbook-pin]');
      const panels = root.querySelectorAll('[data-lookbook-panel]');
      const activate = (idx) => {
        pins.forEach((p) => p.classList.toggle('is-active', p.dataset.lookbookPin === idx));
        panels.forEach((c) => c.classList.toggle('is-active', c.dataset.lookbookPanel === idx));
      };
      pins.forEach((pin) => pin.addEventListener('click', () => activate(pin.dataset.lookbookPin)));
      panels.forEach((card) => card.addEventListener('click', () => activate(card.dataset.lookbookPanel)));
    });
  }
}

class PredictiveSearchController {
  constructor() {
    const toggle = document.querySelector('[data-search-toggle]');
    const drawer = document.querySelector('[data-search-drawer]');
    const closeBtn = document.querySelector('[data-search-close]');
    const input = document.querySelector('[data-predictive-input]');
    const results = document.querySelector('[data-predictive-results]');
    if (!toggle || !drawer) return;

    toggle.addEventListener('click', () => {
      drawer.hidden = !drawer.hidden;
      if (!drawer.hidden) input?.focus();
    });
    closeBtn?.addEventListener('click', () => {
      drawer.hidden = true;
    });

    let timer = null;
    input?.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) {
        if (results) results.hidden = true;
        return;
      }
      timer = setTimeout(async () => {
        const base = window.SOLVANG?.routes?.predictive_search_url || '/search/suggest';
        const res = await fetch(`${base}.json?q=${encodeURIComponent(q)}&resources[type]=product&resources[limit]=4`);
        if (!res.ok || !results) return;
        const data = await res.json();
        const products = data?.resources?.results?.products || [];
        results.hidden = false;
        results.innerHTML = products.length
          ? products
              .map(
                (p) => `
              <a class="predictive-item" href="${p.url}">
                ${p.image ? `<img src="${p.image}" alt="${p.title}" width="56" height="70">` : ''}
                <div>
                  <div>${p.title}</div>
                  <small>${p.price}</small>
                </div>
              </a>`
              )
              .join('')
          : `<div>No matching pieces for "${q}".</div>`;
      }, 240);
    });
  }
}

class CollectionFilterController {
  constructor() {
    const toolbar = document.querySelector('[data-collection-toolbar]');
    if (!toolbar) return;
    const form = toolbar.querySelector('[data-filter-form]');
    const sort = toolbar.querySelector('[data-sort-select]');

    const applyQuery = () => {
      const params = new URLSearchParams();
      if (form) {
        new FormData(form).forEach((val, key) => params.append(key, String(val)));
      }
      if (sort?.value) params.set('sort_by', sort.value);
      window.location.search = params.toString();
    };

    form?.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.addEventListener('change', applyQuery));
    sort?.addEventListener('change', applyQuery);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const mobileToggle = document.querySelector('[data-mobile-menu-toggle]');
  const mobileDrawer = document.querySelector('[data-mobile-drawer]');
  const mobileClose = document.querySelector('[data-mobile-menu-close]');
  mobileToggle?.addEventListener('click', () => {
    if (mobileDrawer) mobileDrawer.hidden = false;
  });
  mobileClose?.addEventListener('click', () => {
    if (mobileDrawer) mobileDrawer.hidden = true;
  });

  const cartDrawer = new CartDrawerController();
  new SwatchPreviewController();
  new ProductVariantController(cartDrawer);
  new RoomLookbookController();
  new PredictiveSearchController();
  new CollectionFilterController();
});
