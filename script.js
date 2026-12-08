/* =========================================================
   Yummy Snacks — cart, filters, checkout & WhatsApp order
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Config ---------- */
  const WHATSAPP_NUMBER = "2348103522863"; // international, no +
  const STORAGE_KEY = "ys_cart_v1";

  /* ---------- Helpers ---------- */
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const formatNaira = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");
  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[char]);

  function toast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.remove("show"), 2200);
  }

  /* ---------- Cart state ---------- */
  let cart = loadCart();

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const data = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(data)) {
        localStorage.removeItem(STORAGE_KEY);
        toast("Saved cart data was invalid and has been cleared.");
        return [];
      }

      const cards = $$(".product-card");
      return data.reduce((items, item) => {
        if (!item || typeof item.id !== "string") return items;
        const card = cards.find((candidate) => candidate.getAttribute("data-id") === item.id);
        const qty = Number(item.qty);
        const price = Number(item.price);
        if (!card || !Number.isInteger(qty) || qty < 1 || !Number.isFinite(price) || price < 0) return items;
        items.push({
          id: item.id,
          name: card.getAttribute("data-name") || "Snack",
          price,
          qty,
          img: card.getAttribute("data-img") || "",
        });
        return items;
      }, []);
    } catch {
      toast("Saved cart data could not be read.");
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
      return true;
    } catch {
      toast("Cart updated, but could not be saved on this device.");
      return false;
    }
  }

  function cartCount() {
    return cart.reduce((s, i) => s + i.qty, 0);
  }

  function cartTotal() {
    return cart.reduce((s, i) => s + i.qty * i.price, 0);
  }

  function findItem(id) {
    return cart.find((i) => i.id === id);
  }

  /* ---------- Product lookups ---------- */
  function cardForId(id) {
    return $(`.product-card[data-id="${id}"]`);
  }

  function readCardPrice(card) {
    const input = card ? $(".price-input-el", card) : null;
    let v = parseFloat((input && input.value) || 0);
    if (isNaN(v) || v < 0) v = 0;
    return v;
  }

  /* ---------- Add / update / remove ---------- */
  function addToCart(id) {
    const card = cardForId(id);
    if (!card) return;
    const name = card.getAttribute("data-name") || "Snack";
    const img = card.getAttribute("data-img") || "";
    const price = readCardPrice(card);
    const existing = findItem(id);
    if (existing) {
      existing.qty += 1;
      existing.price = price; // keep in sync with the editable field
    } else {
      cart.push({ id, name, price, qty: 1, img });
    }
    const saved = saveCart();
    updateCartUI();
    bumpBadge();
    toast(saved ? `${name} added to cart` : "Cart updated, but could not be saved on this device.");
  }

  function changeQty(id, delta) {
    const item = findItem(id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      removeItem(id);
      return;
    }
    saveCart();
    updateCartUI();
  }

  function removeItem(id) {
    cart = cart.filter((i) => i.id !== id);
    const saved = saveCart();
    updateCartUI();
    toast(saved ? "Item removed" : "Item removed, but could not be saved on this device.");
  }

  /* ---------- Cart UI ---------- */
  function bumpBadge() {
    const badge = $("#cartBadge");
    if (!badge) return;
    badge.classList.remove("bump");
    void badge.offsetWidth; // restart animation
    badge.classList.add("bump");
  }

  function updateCartUI() {
    const badge = $("#cartBadge");
    const empty = $("#cartEmpty");
    const list = $("#cartItems");
    const foot = $("#cartFoot");
    const totalEl = $("#cartTotal");
    if (badge) badge.textContent = String(cartCount());

    if (!cart.length) {
      if (empty) empty.hidden = false;
      if (list) list.innerHTML = "";
      if (foot) foot.hidden = true;
    } else {
      if (empty) empty.hidden = true;
      if (list) list.innerHTML = cart.map(renderCartItem).join("");
      if (foot) foot.hidden = false;
    }
    if (totalEl) totalEl.textContent = formatNaira(cartTotal());
    renderCheckoutSummary();
  }

  function renderCartItem(item) {
    const line = item.qty * item.price;
    const safeName = escapeHTML(item.name);
    return `
      <li class="cart-item" data-id="${escapeHTML(item.id)}">
        <img src="${escapeHTML(item.img)}" alt="${safeName}" width="64" height="64" />
        <div class="cart-item-info">
          <div class="cart-item-name">${safeName}</div>
          <div class="cart-item-price">${formatNaira(item.price)} each</div>
        </div>
        <div class="cart-item-right">
          <div class="qty-controls">
            <button class="qty-btn" data-act="dec" aria-label="Decrease ${safeName}">−</button>
            <span class="qty-val">${item.qty}</span>
            <button class="qty-btn" data-act="inc" aria-label="Increase ${safeName}">+</button>
          </div>
          <button class="cart-item-remove" data-act="remove">Remove</button>
          <div class="cart-item-linetotal">${formatNaira(line)}</div>
        </div>
      </li>`;
  }

  /* ---------- Cart drawer ---------- */
  function openCart() {
    $("#cartDrawer").classList.add("open");
    $("#cartDrawer").setAttribute("aria-hidden", "false");
    $("#drawerOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
  }
  function closeCart() {
    $("#cartDrawer").classList.remove("open");
    $("#cartDrawer").setAttribute("aria-hidden", "true");
    $("#drawerOverlay").classList.remove("open");
    document.body.style.overflow = "";
  }

  /* ---------- Checkout ---------- */
  function openCheckout() {
    if (!cart.length) {
      toast("Your cart is empty");
      return;
    }
    closeCart();
    renderCheckoutSummary();
    const modalTotal = $("#modalTotal");
    if (modalTotal) modalTotal.textContent = formatNaira(cartTotal());
    $("#checkoutOverlay").classList.add("open");
    document.body.style.overflow = "hidden";
    setTimeout(() => { const n = $("#custName"); if (n) n.focus(); }, 250);
  }
  function closeCheckout() {
    $("#checkoutOverlay").classList.remove("open");
    document.body.style.overflow = "";
  }

  function renderCheckoutSummary() {
    const wrap = $("#orderSummary");
    if (!wrap) return;
    if (!cart.length) { wrap.innerHTML = ""; return; }
    const rows = cart.map((i) =>
      `<div class="order-summary-row"><span>${escapeHTML(i.name)} × ${i.qty}</span><span>${formatNaira(i.qty * i.price)}</span></div>`
    ).join("");
    wrap.innerHTML = `<h4>Order Summary</h4>${rows}`;
  }

  /* ---------- Validation ---------- */
  function setError(fieldId, msg) {
    const field = $("#" + fieldId);
    const err = $(`.err[data-for="${fieldId}"]`);
    if (field) field.classList.toggle("invalid", !!msg);
    if (err) err.textContent = msg || "";
  }

  function validateForm() {
    let ok = true;
    const name = $("#custName").value.trim();
    const phone = $("#custPhone").value.trim();
    const address = $("#custAddress").value.trim();

    if (name.length < 2) { setError("custName", "Please enter your full name."); ok = false; }
    else setError("custName", "");

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) { setError("custPhone", "Enter a valid phone number (10–15 digits)."); ok = false; }
    else setError("custPhone", "");

    if (address.length < 10) { setError("custAddress", "Please enter a full delivery address."); ok = false; }
    else setError("custAddress", "");

    return ok;
  }

  /* ---------- WhatsApp order ---------- */
  function buildWhatsAppMessage(cust) {
    const lines = [];
    lines.push("*YUMMY SNACKS — NEW ORDER* 🧁");
    lines.push("");
    lines.push("*Customer Details*");
    lines.push(`Name: ${cust.name}`);
    lines.push(`Phone: ${cust.phone}`);
    lines.push("");
    lines.push("*Delivery Address*");
    lines.push(cust.address);
    lines.push("");
    lines.push("*Order*");
    cart.forEach((i, idx) => {
      lines.push(`${idx + 1}. ${i.name} × ${i.qty} — ${formatNaira(i.price)} each = ${formatNaira(i.qty * i.price)}`);
    });
    lines.push("");
    lines.push(`*Order Total: ${formatNaira(cartTotal())}*`);
    lines.push("");
    lines.push("*Instructions*");
    lines.push(cust.instructions ? cust.instructions : "None");
    lines.push("");
    lines.push("— Sent from the Yummy Snacks website");
    return lines.join("\n");
  }

  function placeOrder(e) {
    e.preventDefault();
    if (!validateForm()) {
      toast("Please fix the highlighted fields");
      return;
    }
    if (!cart.length) {
      toast("Your cart is empty");
      return;
    }
    const cust = {
      name: $("#custName").value.trim(),
      phone: $("#custPhone").value.trim(),
      address: $("#custAddress").value.trim(),
      instructions: $("#custInstr").value.trim(),
    };
    const msg = buildWhatsAppMessage(cust);
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
    const win = window.open(url, "_blank");
    if (!win) {
      toast("Opening WhatsApp in this tab because the pop-up was blocked.");
      window.location.assign(url);
      return;
    }
    win.opener = null;
    closeCheckout();
    toast("WhatsApp opened. Send your order there; your cart is kept here.");
  }

  /* ---------- Search & filter ---------- */
  let currentFilter = "all";
  let searchTerm = "";

  function filterCards() {
    const cards = $$(".product-card");
    let visible = 0;
    // normalise spelling variants so "donut" finds "doughnut" and vice-versa
    const norm = (s) => s.toLowerCase().replace(/doughnut/g, "donut");
    const term = norm(searchTerm);
    cards.forEach((card) => {
      const cat = card.getAttribute("data-category") || "";
      const name = norm(card.getAttribute("data-name") || "");
      const desc = norm($(".product-desc", card) ? $(".product-desc", card).textContent : "");
      const matchCat = currentFilter === "all" || cat === currentFilter;
      const matchSearch = !term || name.includes(term) || desc.includes(term);
      if (matchCat && matchSearch) {
        card.classList.remove("hide");
        visible++;
      } else {
        card.classList.add("hide");
      }
    });
    const empty = $("#emptyState");
    if (empty) empty.hidden = visible !== 0;
  }

  /* ---------- Mobile nav ---------- */
  function toggleNav(open) {
    const links = $("#navLinks");
    const ham = $("#hamburger");
    const isOpen = open === undefined ? !links.classList.contains("open") : open;
    links.classList.toggle("open", isOpen);
    ham.classList.toggle("open", isOpen);
    ham.setAttribute("aria-expanded", String(isOpen));
  }

  /* ---------- Scroll reveal ---------- */
  function setupReveal() {
    const targets = $$(
      ".section-head, .product-card, .about-media, .about-body, .why-card, .promo-content, .contact-card, .footer-grid"
    );
    targets.forEach((t) => t.classList.add("reveal"));
    if (!("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("in-view"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            en.target.classList.add("in-view");
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );
    targets.forEach((t) => io.observe(t));
  }

  /* ---------- Init ---------- */
  function init() {
    // year
    const y = $("#year");
    if (y) y.textContent = new Date().getFullYear();

    // add to cart (delegated)
    $$(".add-to-cart").forEach((btn) => {
      btn.addEventListener("click", () => addToCart(btn.getAttribute("data-id")));
    });

    // cart drawer
    $("#cartBtn").addEventListener("click", openCart);
    $("#cartClose").addEventListener("click", closeCart);
    $("#drawerOverlay").addEventListener("click", closeCart);

    // qty + remove (delegated on list)
    const list = $("#cartItems");
    list.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const li = btn.closest(".cart-item");
      if (!li) return;
      const id = li.getAttribute("data-id");
      const act = btn.getAttribute("data-act");
      if (act === "inc") changeQty(id, 1);
      else if (act === "dec") changeQty(id, -1);
      else if (act === "remove") removeItem(id);
    });

    // checkout
    $("#checkoutBtn").addEventListener("click", openCheckout);
    $("#checkoutClose").addEventListener("click", closeCheckout);
    $("#checkoutOverlay").addEventListener("click", (e) => {
      if (e.target === $("#checkoutOverlay")) closeCheckout();
    });
    $("#checkoutForm").addEventListener("submit", placeOrder);
    // live clear errors
    ["custName", "custPhone", "custAddress"].forEach((id) => {
      const el = $("#" + id);
      if (el) el.addEventListener("input", () => setError(id, ""));
    });

    // search + filters
    const search = $("#searchInput");
    search.addEventListener("input", () => {
      searchTerm = search.value.trim().toLowerCase();
      filterCards();
    });
    const chips = $$("#filterChips .chip");
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        chips.forEach((c) => c.classList.remove("active"));
        chip.classList.add("active");
        chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
        currentFilter = chip.getAttribute("data-filter");
        filterCards();
      });
    });

    // mobile nav
    $("#hamburger").addEventListener("click", () => toggleNav());
    $$("#navLinks a").forEach((a) => a.addEventListener("click", () => toggleNav(false)));

    // navbar scroll state
    const nav = $("#navbar");
    const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // escape closes overlays
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if ($("#checkoutOverlay").classList.contains("open")) closeCheckout();
        else if ($("#cartDrawer").classList.contains("open")) closeCart();
        else if ($("#navLinks").classList.contains("open")) toggleNav(false);
      }
    });

    setupReveal();
    updateCartUI();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
