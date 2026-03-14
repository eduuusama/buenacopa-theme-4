/* ============================================================
   BUENACOPA — Shopify Theme JS
   Handles: Cart AJAX, Cart Drawer, Header, Variants,
            Gallery, Quantity, Accordion, FAQ, UGC Videos
   ============================================================ */

(function () {
  'use strict';

  /* ----------------------------------------------------------------
     UTILS
  ---------------------------------------------------------------- */
  function qs(sel, ctx) { return (ctx || document).querySelector(sel); }
  function qsa(sel, ctx) { return Array.from((ctx || document).querySelectorAll(sel)); }
  function money(cents) {
    return '$' + (cents / 100).toLocaleString('es-MX', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }
  function toast(msg, type) {
    type = type || 'success';
    var container = qs('#toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }
    var el = document.createElement('div');
    el.className = 'toast toast--' + type;
    el.textContent = msg;
    container.appendChild(el);
    setTimeout(function () { el.remove(); }, 3200);
  }

  /* ----------------------------------------------------------------
     SHOPIFY CART API helpers
  ---------------------------------------------------------------- */
  function cartAdd(variantId, qty) {
    return fetch('/cart/add.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ id: variantId, quantity: qty })
    }).then(function (r) { return r.json(); });
  }

  function cartGet() {
    return fetch('/cart.js', { headers: { 'Accept': 'application/json' } })
      .then(function (r) { return r.json(); });
  }

  function cartUpdate(updates) {
    return fetch('/cart/update.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ updates: updates })
    }).then(function (r) { return r.json(); });
  }

  function cartChange(lineId, qty) {
    return fetch('/cart/change.js', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ id: lineId, quantity: qty })
    }).then(function (r) { return r.json(); });
  }

  /* ----------------------------------------------------------------
     CART DRAWER
  ---------------------------------------------------------------- */
  var cartDrawer = {
    el: null,
    overlay: null,
    bodyEl: null,
    itemsEl: null,
    emptyEl: null,
    footerEl: null,
    subtotalEl: null,
    countEls: [],

    init: function () {
      this.el = qs('#cart-drawer');
      this.overlay = qs('#cart-overlay');
      this.itemsEl = qs('#cart-items');
      this.emptyEl = qs('#cart-empty');
      this.footerEl = qs('#cart-footer');
      this.subtotalEl = qs('#cart-subtotal');
      this.countEls = qsa('#cart-count, #cart-count-mobile');

      if (!this.el) return;

      var self = this;
      // Open buttons
      qsa('#cart-open-btn, #cart-open-btn-mobile').forEach(function (btn) {
        btn.addEventListener('click', function () { self.open(); });
      });
      // Close
      var closeBtn = qs('#cart-close');
      if (closeBtn) closeBtn.addEventListener('click', function () { self.close(); });
      if (this.overlay) this.overlay.addEventListener('click', function () { self.close(); });

      // Refresh on page load
      this.refresh();
    },

    open: function () {
      this.el.classList.add('is-open');
      this.overlay.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      this.refresh();
    },

    close: function () {
      this.el.classList.remove('is-open');
      this.overlay.classList.remove('is-open');
      document.body.style.overflow = '';
    },

    refresh: function () {
      var self = this;
      cartGet().then(function (cart) { self.render(cart); });
    },

    render: function (cart) {
      var self = this;
      var count = cart.item_count || 0;

      // Update count badges
      this.countEls.forEach(function (el) {
        el.textContent = count;
        el.style.display = count > 0 ? '' : 'none';
      });

      if (!this.itemsEl) return;

      if (count === 0) {
        if (this.emptyEl) this.emptyEl.style.display = '';
        this.itemsEl.innerHTML = '';
        if (this.footerEl) this.footerEl.style.display = 'none';
        return;
      }

      if (this.emptyEl) this.emptyEl.style.display = 'none';
      if (this.footerEl) this.footerEl.style.display = '';
      if (this.subtotalEl) this.subtotalEl.textContent = money(cart.total_price);

      this.itemsEl.innerHTML = cart.items.map(function (item) {
        return [
          '<div class="cart-item" data-key="' + item.key + '">',
          item.image
            ? '<img class="cart-item__img" src="' + item.image + '" alt="' + item.title + '" loading="lazy">'
            : '<div class="cart-item__img"></div>',
          '<div class="cart-item__info">',
          '<p class="cart-item__title">' + item.product_title + (item.variant_title && item.variant_title !== 'Default Title' ? ' – ' + item.variant_title : '') + '</p>',
          '<p class="cart-item__price">' + money(item.price) + '</p>',
          '<div class="cart-item__actions">',
          '<button class="cart-item__qty-btn" data-action="decrement" data-key="' + item.key + '" aria-label="Reducir">–</button>',
          '<span class="cart-item__qty">' + item.quantity + '</span>',
          '<button class="cart-item__qty-btn" data-action="increment" data-key="' + item.key + '" aria-label="Aumentar">+</button>',
          '<button class="cart-item__remove" data-action="remove" data-key="' + item.key + '" aria-label="Eliminar">Eliminar</button>',
          '</div>',
          '</div>',
          '</div>'
        ].join('');
      }).join('');

      // Bind line item buttons
      qsa('.cart-item__qty-btn, .cart-item__remove', this.itemsEl).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var action = btn.dataset.action;
          var key = btn.dataset.key;
          var itemEl = btn.closest('.cart-item');
          var qtyEl = qs('.cart-item__qty', itemEl);
          var currentQty = parseInt(qtyEl ? qtyEl.textContent : '1', 10);
          var newQty = action === 'increment' ? currentQty + 1 : (action === 'decrement' ? Math.max(0, currentQty - 1) : 0);
          cartChange(key, newQty).then(function (cart) { self.render(cart); });
        });
      });
    }
  };

  /* ----------------------------------------------------------------
     HEADER — Mobile Menu
  ---------------------------------------------------------------- */
  function initHeader() {
    var toggle = qs('#mobile-menu-toggle');
    var nav = qs('#mobile-nav');
    var iconMenu = qs('#icon-menu');
    var iconClose = qs('#icon-close');
    if (!toggle || !nav) return;

    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open);
      nav.setAttribute('aria-hidden', !open);
      if (iconMenu) iconMenu.style.display = open ? 'none' : '';
      if (iconClose) iconClose.style.display = open ? '' : 'none';
    });

    // Close on nav link click
    qsa('.header-mobile-nav__link, .header-mobile-nav__cta', nav).forEach(function (link) {
      link.addEventListener('click', function () {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        nav.setAttribute('aria-hidden', 'true');
        if (iconMenu) iconMenu.style.display = '';
        if (iconClose) iconClose.style.display = 'none';
      });
    });
  }

  /* ----------------------------------------------------------------
     PRODUCT GALLERY — Thumbnail switcher
  ---------------------------------------------------------------- */
  function initProductGallery() {
    var mainImg = qs('#product-main-image');
    if (!mainImg) return;

    qsa('.product-gallery__thumb').forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        var src = thumb.dataset.src;
        var alt = thumb.dataset.alt;
        if (src) { mainImg.src = src; mainImg.alt = alt || ''; }
        qsa('.product-gallery__thumb').forEach(function (t) { t.classList.remove('is-active'); });
        thumb.classList.add('is-active');
      });
    });
  }

  /* ----------------------------------------------------------------
     VARIANT SELECTOR
  ---------------------------------------------------------------- */
  var selectedVariantId = null;
  var selectedVariantPrice = 0;
  var selectedVariantAvailable = true;

  function initVariantSelector() {
    var options = qsa('.variant-option');
    if (!options.length) return;

    // Set initial state from first option
    var first = options[0];
    if (first) {
      selectedVariantId = first.dataset.variantId;
      selectedVariantPrice = parseInt(first.dataset.price || '0', 10);
      selectedVariantAvailable = first.dataset.available !== 'false';
    }

    options.forEach(function (opt) {
      opt.addEventListener('click', function () {
        if (opt.classList.contains('is-sold-out')) return;
        options.forEach(function (o) { o.classList.remove('is-selected'); });
        opt.classList.add('is-selected');
        var radio = opt.querySelector('.variant-option__radio');
        if (radio) radio.checked = true;

        selectedVariantId = opt.dataset.variantId;
        selectedVariantPrice = parseInt(opt.dataset.price || '0', 10);
        selectedVariantAvailable = opt.dataset.available !== 'false';

        updateATCButtons();
      });
    });
  }

  function updateATCButtons() {
    var label = selectedVariantAvailable
      ? 'Agregar al carrito'
      : 'Agotado';
    qsa('#add-to-cart-btn, #mobile-atc-btn').forEach(function (btn) {
      var icon = btn.querySelector('svg');
      btn.innerHTML = '';
      if (icon) btn.appendChild(icon);
      btn.appendChild(document.createTextNode(' ' + label));
      btn.disabled = !selectedVariantAvailable;
    });
  }

  /* ----------------------------------------------------------------
     QUANTITY SELECTOR
  ---------------------------------------------------------------- */
  var quantity = 1;

  function initQtySelector() {
    var display = qs('#qty-display');
    var minus = qs('#qty-minus');
    var plus = qs('#qty-plus');
    if (!display) return;

    if (minus) minus.addEventListener('click', function () {
      if (quantity > 1) { quantity--; display.textContent = quantity; }
    });
    if (plus) plus.addEventListener('click', function () {
      quantity++;
      display.textContent = quantity;
    });
  }

  /* ----------------------------------------------------------------
     ADD TO CART
  ---------------------------------------------------------------- */
  function initATCButtons() {
    var atcBtns = qsa('#add-to-cart-btn, #mobile-atc-btn');
    atcBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var variantId = selectedVariantId;
        // Fallback: single-variant hidden input
        if (!variantId) {
          var hidden = qs('#selected-variant');
          if (hidden) variantId = hidden.value;
        }
        if (!variantId || !selectedVariantAvailable) {
          toast('Este producto no está disponible.', 'error');
          return;
        }

        // Loading state
        var origHTML = btn.innerHTML;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span> Agregando...';

        cartAdd(variantId, quantity).then(function (result) {
          btn.innerHTML = origHTML;
          btn.disabled = false;
          if (result.id) {
            toast('Agregado al carrito', 'success');
            cartDrawer.refresh();
            cartDrawer.open();
          } else {
            var msg = (result.description || result.message || 'Error al agregar al carrito');
            toast(msg, 'error');
          }
        }).catch(function () {
          btn.innerHTML = origHTML;
          btn.disabled = false;
          toast('Error de conexión.', 'error');
        });
      });
    });
  }

  /* ----------------------------------------------------------------
     BUY NOW (redirect to checkout)
  ---------------------------------------------------------------- */
  function initBuyNow() {
    var btn = qs('#buy-now-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var variantId = selectedVariantId;
      if (!variantId) {
        var hidden = qs('#selected-variant');
        if (hidden) variantId = hidden.value;
      }
      if (!variantId || !selectedVariantAvailable) {
        toast('Este producto no está disponible.', 'error');
        return;
      }
      // Open blank window immediately to avoid popup blockers
      var win = window.open('about:blank', '_blank');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner"></span> Redirigiendo...';

      // Use Shopify's /cart/add then redirect to checkout
      fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ id: variantId, quantity: quantity })
      })
      .then(function () { return fetch('/cart.js', { headers: { 'Accept': 'application/json' } }); })
      .then(function (r) { return r.json(); })
      .then(function () {
        var url = '/checkout';
        if (win) { win.location.href = url; } else { window.location.href = url; }
        btn.disabled = false;
        btn.innerHTML = 'Pagar';
      })
      .catch(function () {
        if (win) win.close();
        btn.disabled = false;
        btn.innerHTML = 'Pagar';
        toast('Error de conexión.', 'error');
      });
    });
  }

  /* ----------------------------------------------------------------
     ACCORDION (product page dropdowns)
  ---------------------------------------------------------------- */
  function initAccordions() {
    qsa('.accordion-trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var body = trigger.nextElementSibling;
        if (!body) return;
        var expanded = trigger.getAttribute('aria-expanded') === 'true';
        trigger.setAttribute('aria-expanded', !expanded);
        body.hidden = expanded;
      });
    });
  }

  /* ----------------------------------------------------------------
     FAQ
  ---------------------------------------------------------------- */
  function initFAQ() {
    qsa('.faq-item__trigger').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var body = trigger.nextElementSibling;
        if (!body) return;
        var expanded = trigger.getAttribute('aria-expanded') === 'true';

        // Close all others
        qsa('.faq-item__trigger').forEach(function (t) {
          if (t !== trigger) {
            t.setAttribute('aria-expanded', 'false');
            var b = t.nextElementSibling;
            if (b) b.hidden = true;
          }
        });

        trigger.setAttribute('aria-expanded', !expanded);
        body.hidden = expanded;
      });
    });
  }

  /* ----------------------------------------------------------------
     UGC VIDEO CARDS — play/pause, one at a time
  ---------------------------------------------------------------- */
  function initUGCVideos() {
    var cards = qsa('.ugc-card');
    cards.forEach(function (card) {
      var video = card.querySelector('.ugc-card__video');
      var playBtn = card.querySelector('.ugc-card__play-btn');
      var playIcon = card.querySelector('.ugc-play-icon');
      var pauseIcon = card.querySelector('.ugc-pause-icon');
      if (!video || !playBtn) return;

      function pauseAll() {
        qsa('.ugc-card__video').forEach(function (v) {
          v.pause();
          var c = v.closest('.ugc-card');
          if (c) {
            var pi = c.querySelector('.ugc-play-icon');
            var pau = c.querySelector('.ugc-pause-icon');
            if (pi) pi.style.display = '';
            if (pau) pau.style.display = 'none';
          }
        });
      }

      card.addEventListener('click', function () {
        if (video.paused) {
          pauseAll();
          video.muted = false;
          video.play();
          if (playIcon) playIcon.style.display = 'none';
          if (pauseIcon) pauseIcon.style.display = '';
        } else {
          video.pause();
          if (playIcon) playIcon.style.display = '';
          if (pauseIcon) pauseIcon.style.display = 'none';
        }
      });

      video.addEventListener('ended', function () {
        if (playIcon) playIcon.style.display = '';
        if (pauseIcon) pauseIcon.style.display = 'none';
      });
    });
  }

  /* ----------------------------------------------------------------
     INIT
  ---------------------------------------------------------------- */
  document.addEventListener('DOMContentLoaded', function () {
    cartDrawer.init();
    initHeader();
    initProductGallery();
    initVariantSelector();
    initQtySelector();
    initATCButtons();
    initBuyNow();
    initAccordions();
    initFAQ();
    initUGCVideos();
  });

})();
