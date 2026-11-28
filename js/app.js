/* ---------- language ---------- */
function applyLang() {
  document.documentElement.lang = lang;
  store.set("ses_lang", lang);
  $$("[data-lang]").forEach((b) =>
    b.setAttribute("aria-pressed", b.dataset.lang === lang),
  );
  $$("[data-i18n]").forEach((e) => (e.textContent = t(e.dataset.i18n)));
  $$("[data-i18n-html]").forEach(
    (e) => (e.innerHTML = t(e.dataset.i18nHtml)),
  );
  $$("[data-i18n-ph]").forEach(
    (e) => (e.placeholder = t(e.dataset.i18nPh)),
  );
  document.title =
    lang === "ka"
      ? "კაფე სესილია · Coffee & More"
      : lang === "ru"
        ? "Кафе Сесилия · Coffee & More"
        : "Cafe Sesilia · Coffee & More";
  renderInfo();
  renderPromos();
  renderWhy();
  renderMenu();
  renderPopular();
  updateCartUI();
  if (cartDlg.open) renderCart();
  if (dishDlg.open && curDish) renderDish();
}

/* ---------- events ---------- */
document.addEventListener("click", (e) => {
  const g = (s) => e.target.closest(s);
  let el;
  if ((el = g("[data-lang]"))) {
    lang = el.dataset.lang;
    applyLang();
    return;
  }
  if ((el = g("[data-add]"))) {
    addToCart(el.dataset.add);
    return;
  }
  if ((el = g("[data-fav]"))) {
    const id = el.dataset.fav;
    favs = favs.includes(id)
      ? favs.filter((x) => x !== id)
      : favs.concat(id);
    store.set("ses_fav", favs);
    $$(`[data-fav="${CSS.escape(id)}"]`).forEach((b) =>
      b.setAttribute("aria-pressed", favs.includes(id)),
    );
    if (filter.diet === "fav") applyFilter();
    return;
  }
  if ((el = g("[data-open]"))) {
    openDish(el.dataset.open);
    return;
  }
  if ((el = g("[data-cat]"))) {
    const s = $("#cat-" + CSS.escape(el.dataset.cat));
    if (s) {
      filter = { q: "", diet: "all" };
      $("#q").value = "";
      applyFilter();
      $$("#diet .chip").forEach((c) =>
        c.setAttribute("aria-pressed", c.dataset.diet === "all"),
      );
      s.scrollIntoView({ behavior: "smooth" });
    }
    return;
  }
  if ((el = g("[data-diet]"))) {
    filter.diet = el.dataset.diet;
    $$("#diet .chip").forEach((c) =>
      c.setAttribute("aria-pressed", c === el),
    );
    applyFilter();
    return;
  }
  if (g("[data-act=cart]")) {
    renderCart();
    openDlg(cartDlg);
    return;
  }
  if (g("[data-close]")) {
    e.target.closest("dialog").close();
    return;
  }
  if (g("[data-closew]")) {
    waiterDlg.close();
    return;
  }
  if ((el = g("[data-q]"))) {
    curQty = Math.max(1, Math.min(20, curQty + +el.dataset.q));
    $("#dq").textContent = curQty;
    return;
  }
  if (g("[data-addqty]")) {
    addToCart(curDish.id, curQty);
    dishDlg.close();
    return;
  }
  if (g("[data-edit-review]")) {
    editOwnReview = !editOwnReview;
    renderDish();
    return;
  }
  if ((el = g("[data-star]"))) {
    curStar = +el.dataset.star;
    $$(".star-in button").forEach((b) =>
      b.classList.toggle("on", +b.dataset.star <= curStar),
    );
    return;
  }
  if ((el = g("[data-inc]"))) {
    addToCart(el.dataset.inc, 1, true);
    return;
  }
  if ((el = g("[data-dec]"))) {
    const id = el.dataset.dec;
    cart[id] = Math.max(0, (cart[id] || 0) - 1);
    if (!cart[id]) delete cart[id];
    saveCart();
    updateCartUI();
    renderCart();
    return;
  }
  if (g("[data-clear]")) {
    cart = {};
    saveCart();
    updateCartUI();
    renderCart();
    return;
  }
  if (g("[data-waiter]")) {
    renderWaiter();
    openDlg(waiterDlg);
    return;
  }
  if (g("[data-copyorder]")) {
    copy(orderText());
    return;
  }
  if (g("#copyPhone")) {
    copy(DATA.info.phone_show || DATA.info.phone);
    return;
  }
});
function copy(txt) {
  const ok = () => toast(t("copied"));
  if (navigator.clipboard && navigator.clipboard.writeText)
    navigator.clipboard.writeText(txt).then(ok, () => fallback());
  else fallback();
  function fallback() {
    const ta = document.createElement("textarea");
    ta.value = txt;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      ok();
    } catch {}
    ta.remove();
  }
}
document.addEventListener("input", (e) => {
  if (e.target.id === "q") {
    filter.q = e.target.value;
    applyFilter();
  }
  if (e.target.id === "o-table") {
    store.set("ses_table", e.target.value);
    const wa = $("#o-wa");
    if (wa)
      wa.href =
        "https://wa.me/" +
        (DATA.info.wa || "995" + DATA.info.phone) +
        "?text=" +
        encodeURIComponent(orderText());
  }
  if (e.target.id === "o-note") {
    store.set("ses_note", e.target.value);
    const wa = $("#o-wa");
    if (wa)
      wa.href =
        "https://wa.me/" +
        (DATA.info.wa || "995" + DATA.info.phone) +
        "?text=" +
        encodeURIComponent(orderText());
  }
});
document.addEventListener("submit", (e) => {
  if (e.target.id === "rvForm") submitReview(e);
});

/* scroll effects */
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let ticking = false;
function onScroll() {
  const y = scrollY,
    h = document.documentElement.scrollHeight - innerHeight;
  $("#top").classList.toggle("scrolled", y > 8);
  $("#progress").style.transform =
    `scaleX(${h > 0 ? Math.min(1, y / h) : 0})`;
  if (!reduce && y < 900)
    $(".arch-img").style.setProperty("--py", -y * 0.06 + "px");
  ticking = false;
}
addEventListener(
  "scroll",
  () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  },
  { passive: true },
);
