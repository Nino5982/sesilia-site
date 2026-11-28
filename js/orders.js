/* ---------- cart ---------- */
const saveCart = () => store.set("ses_cart", cart);
function lines() {
  const m = items();
  return Object.entries(cart)
    .filter(([id, q]) => m[id] && q > 0)
    .map(([id, q]) => ({ it: m[id], q }));
}
function cartTotals() {
  const l = lines();
  return {
    n: l.reduce((a, x) => a + x.q, 0),
    sum: l.reduce((a, x) => a + x.q * x.it.price, 0),
  };
}
function updateCartUI() {
  const { n, sum } = cartTotals();
  $("#hdrCount").textContent = n;
  const b = $("#barCount");
  b.hidden = !n;
  b.textContent = n;
  const p = $("#pill");
  p.hidden = !n;
  $("#pillCount").textContent = n + " " + t("items");
  $("#pillTotal").textContent = fmt(sum) + " " + t("cur");
}
function addToCart(id, q = 1, quiet) {
  cart[id] = (cart[id] || 0) + q;
  saveCart();
  updateCartUI();
  if (!quiet) toast(t("added"));
  if (cartDlg.open) renderCart();
}
function toast(msg, ms = 2200, status = "") {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.remove("is-success", "is-error");
  if (status) el.classList.add(`is-${status}`);
  el.hidden = false;
  clearTimeout(toast.t);
  if (ms > 0) toast.t = setTimeout(() => (el.hidden = true), ms);
}
function orderText() {
  const tb = store.get("ses_table", "");
  const note = store.get("ses_note", "");
  const out = [`Cafe Sesilia · ${t("order_h")}`];
  if (tb) out.push(`${t("table")}: ${tb}`);
  lines().forEach(({ it, q }) =>
    out.push(`${q} × ${L(it.name)} — ${fmt(q * it.price)} ${t("cur")}`),
  );
  out.push(`${t("total")}: ${fmt(cartTotals().sum)} ${t("cur")}`);
  if (note) out.push(`${t("note").split(" (")[0]}: ${note}`);
  return out.join("\n");
}

const dishDlg = $("#dishDlg"),
  cartDlg = $("#cartDlg"),
  waiterDlg = $("#waiterDlg");
function openDlg(d) {
  d.showModal();
  document.body.classList.add("lock");
}
[dishDlg, cartDlg, waiterDlg].forEach((d) => {
  d.addEventListener("close", () => {
    if (![dishDlg, cartDlg, waiterDlg].some((x) => x.open))
      document.body.classList.remove("lock");
  });
  d.addEventListener("click", (e) => {
    if (e.target === d && d !== waiterDlg) d.close();
  });
});

function renderCart() {
  const l = lines(),
    { sum } = cartTotals(),
    tb = store.get(
      "ses_table",
      new URLSearchParams(location.search).get("table") || "",
    ),
    note = store.get("ses_note", "");
  $("#cartBox").innerHTML =
    `<div class="sheet-head"><h3 id="cartTitle">${t("my_order")}</h3><button type="button" class="x" data-close aria-label="${t("close")}">×</button></div>
  <div class="sheet-scroll">${
l.length
  ? `<ul class="lines">${l
      .map(
        ({
          it,
          q,
        }) => `<li class="line"><b>${esc(L(it.name))}</b><span class="sum">${fmt(q * it.price)} ${t("cur")}</span>
  <span class="qty"><button type="button" data-dec="${esc(it.id)}" aria-label="−">−</button><span>${q}</span><button type="button" data-inc="${esc(it.id)}" aria-label="+">+</button></span></li>`,
      )
      .join("")}</ul>
  <div class="total"><span>${t("total")}</span><span>${fmt(sum)} ${t("cur")}</span></div>
  <div class="o-fields"><input class="field" id="o-table" inputmode="numeric" maxlength="6" placeholder="${t("table")}" aria-label="${t("table")}" value="${esc(tb)}">
  <textarea class="field" id="o-note" maxlength="200" placeholder="${t("note")}" aria-label="${t("note")}">${esc(note)}</textarea></div>
  <div class="o-actions"><button type="button" class="btn btn-gold" data-waiter>${t("show_waiter")}</button>
  <a class="btn btn-dark" href="tel:+995${DATA.info.phone}">${t("call_order")} · ${esc(DATA.info.phone_show || DATA.info.phone)}</a>
  <a class="btn btn-line" id="o-wa" target="_blank" rel="noopener" href="#">${t("whatsapp")}</a>
  <button type="button" class="btn btn-line" data-copyorder>${t("copy_order")}</button>
  <button type="button" class="btn btn-sm" style="color:var(--coral)" data-clear>${t("clear")}</button></div>`
  : `<p class="empty">${t("empty_cart")}</p>`
  }</div>`;
  const wa = $("#o-wa");
  if (wa)
    wa.href =
      "https://wa.me/" +
      (DATA.info.wa || "995" + DATA.info.phone) +
      "?text=" +
      encodeURIComponent(orderText());
}
function renderWaiter() {
  const l = lines(),
    tb = store.get("ses_table", ""),
    note = store.get("ses_note", "");
  $("#waiterBox").innerHTML =
    `<div class="sheet-head"><h3 id="wTitle">${t("waiter_hint")}</h3><button type="button" class="x" style="background:#2a261d;color:#fff" data-closew aria-label="${t("close")}">×</button></div>
  <div class="sheet-scroll">${tb ? `<div class="w-table">${t("table")} ${esc(tb)}</div>` : ""}
  <ul class="w-lines">${l.map(({ it, q }) => `<li><span class="q">${q}×</span><span class="n">${esc(L(it.name))}</span>${lang !== "ka" ? `<span class="s">${esc(it.name.ka)}</span>` : ""}</li>`).join("")}</ul>
  ${note ? `<div class="w-note">${esc(note)}</div>` : ""}<div class="w-total"><span>${t("total")}</span><span>${fmt(cartTotals().sum)} ${t("cur")}</span></div></div>`;
}
