/* ---------- render ---------- */
function fig(d, eager) {
  const s = imgSrc(d.img);
  return s
    ? `<img src="${esc(s)}" width="640" height="480" alt="${esc(L(d.name))}" ${eager ? "" : 'loading="lazy"'} decoding="async">`
    : `<div class="tile${d.cat === "coffee" ? " dark" : ""}" aria-hidden="true">${esc(d.emoji || "🍽")}</div>`;
}
function cardHTML(d, i) {
  const r = ratingOf(d.id),
    fav = favs.includes(d.id),
    off = d.available === false;
  const bd = [
    d.popular ? `<span class="b">${t("top")}</span>` : "",
    d.tags.includes("veg") ? `<span class="b veg">${t("veg")}</span>` : "",
    d.tags.includes("spicy")
      ? `<span class="b spicy">${t("spicy")}</span>`
      : "",
  ].join("");
  return `<article class="card reveal pop" data-id="${esc(d.id)}" data-veg="${d.tags.includes("veg") ? 1 : 0}" data-spicy="${d.tags.includes("spicy") ? 1 : 0}" ${off ? "data-off" : ""} style="--d:${(i % 4) * 70}ms">
  <button type="button" class="card-open" data-open="${esc(d.id)}"><div class="fig">${fig(d)}<div class="badges">${bd}</div></div>
  <div class="card-body"><h4>${esc(L(d.name))}</h4><p class="desc">${esc(L(d.desc))}</p>
  <span class="rate${r ? "" : " none"}">${r ? `★ ${r.avg.toFixed(1)} · ${r.n}` : `☆ ${t("rate_short")}`}</span></div></button>
  <button type="button" class="fav" data-fav="${esc(d.id)}" aria-pressed="${fav}" aria-label="Favourite"><svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11Z"/></svg></button>
  <div class="card-foot"><span class="price">${fmt(d.price)}<small>${t("cur")}</small></span>
  ${off ? `<button class="add" disabled>${t("sold_out")}</button>` : `<button type="button" class="add" data-add="${esc(d.id)}" aria-label="${t("add")}: ${esc(L(d.name))}">+</button>`}</div></article>`;
}

function renderMenu() {
  const cats = [...DATA.cats];
  $("#catChips").innerHTML = cats
    .map(
      (c, i) =>
        `<button type="button" class="chip${i ? "" : " active"}" data-cat="${esc(c.id)}">${esc(L(c.name))}</button>`,
    )
    .join("");
  $("#diet").innerHTML = [
    ["all", "f_all"],
    ["veg", "f_veg"],
    ["spicy", "f_spicy"],
    ["fav", "f_fav"],
  ]
    .map(
      ([k, l]) =>
        `<button type="button" class="chip" data-diet="${k}" aria-pressed="${filter.diet === k}">${t(l)}</button>`,
    )
    .join("");
  let n = 0;
  $("#menuBody").innerHTML = cats
    .map((c) => {
      const ds = DATA.dishes.filter((d) => d.cat === c.id);
      if (!ds.length) return "";
      return `<section class="cat" id="cat-${esc(c.id)}" data-catsec="${esc(c.id)}"><h3 class="reveal">${esc(L(c.name))}</h3><div class="grid">${ds.map((d) => cardHTML(d, n++)).join("")}</div></section>`;
    })
    .join("");
  applyFilter();
  observeReveal();
  spy();
}
function renderPopular() {
  const pop = DATA.dishes.filter((d) => d.popular);
  const list = pop.length
    ? pop
    : DATA.dishes
        .slice()
        .sort(
          (a, b) => (ratingOf(b.id)?.avg || 0) - (ratingOf(a.id)?.avg || 0),
        )
        .slice(0, 8);
  $("#popular-row").innerHTML = list.map((d, i) => cardHTML(d, i)).join("");
  observeReveal();
}
function renderPromos() {
  $("#promos").innerHTML = DATA.promos
    .map(
      (
        p,
        i,
      ) => `<article class="promo reveal pop${p.img === "flyer" ? " promo-flyer" : ""}" style="--d:${i * 80}ms">
  <img src="${esc(imgSrc(p.img))}" alt="" ${i ? 'loading="lazy"' : ""} decoding="async" width="640" height="480">
  <div class="promo-in"><span class="tag">${esc(L(p.tag))}</span><h3>${esc(L(p.name))}</h3><p>${esc(L(p.desc))}</p>
  <div class="price-row"><span class="price">${fmt(p.price)} ${t("cur")}</span>${p.old ? `<span class="old">${fmt(p.old)}</span>` : ""}
  <button type="button" class="btn btn-gold btn-sm" data-add="${esc(p.id)}">${t("add")}</button></div></div></article>`,
    )
    .join("");
  observeReveal();
}
function renderWhy() {
  $("#why").innerHTML = [1, 2, 3, 4]
    .map(
      (n, i) =>
        `<li class="reveal" style="--d:${i * 70}ms"><svg viewBox="0 0 24 24" aria-hidden="true">${WHY_ICONS[i]}</svg>${t("why" + n)}</li>`,
    )
    .join("");
  observeReveal();
}
function renderInfo() {
  const i = DATA.info;
  $("#addr").textContent = L(i.address);
  $("#hours").textContent = L(i.hours);
  $("#phoneShow").textContent = i.phone_show || i.phone;
  $("#telLink").href =
    "tel:+995" + i.phone.replace(/\D/g, "").replace(/^995/, "");
  $("#waLink").href = "https://wa.me/" + (i.wa || "995" + i.phone);
  const m = MARQ[lang].concat(MARQ[lang]);
  $("#marquee").innerHTML =
    m
      .map((x) => `<span>${esc(x)}</span><span>✦</span>`)
      .join("")
      .repeat(1) +
    m.map((x) => `<span>${esc(x)}</span><span>✦</span>`).join("");
  updateStatus();
}
function updateStatus() {
  const i = DATA.info,
    now = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tbilisi",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })
      .format(new Date())
      .split(":")
      .map(Number);
  const m = now[0] * 60 + now[1],
    [oh, om] = i.open.split(":").map(Number),
    [ch, cm] = i.close.split(":").map(Number),
    o = oh * 60 + om,
    c = ch * 60 + cm,
    open = m >= o && m < c;
  const txt = open
    ? `${t("open_now")} · ${t("until")} ${i.close}`
    : `${t("closed_now")} · ${t("opens_at")} ${i.open}`;
  $("#status").classList.toggle("open", open);
  $("#statusText").textContent = txt;
  $("#status2").textContent = txt;
}

/* ---------- filter / scroll spy ---------- */
function applyFilter() {
  const q = filter.q.trim().toLowerCase();
  let any = false;
  $$("#menuBody .card").forEach((el) => {
    const d = items()[el.dataset.id];
    const hay = [d.name.ka, d.name.en, d.name.ru, L(d.desc)]
      .join(" ")
      .toLowerCase();
    let ok = !q || hay.includes(q);
    if (filter.diet === "veg") ok = ok && el.dataset.veg === "1";
    if (filter.diet === "spicy") ok = ok && el.dataset.spicy === "1";
    if (filter.diet === "fav") ok = ok && favs.includes(d.id);
    el.hidden = !ok;
    if (ok) any = true;
  });
  $$(".cat").forEach(
    (s) => (s.hidden = !$$(".card:not([hidden])", s).length),
  );
  $("#noRes").hidden = any;
}
let spyIO;
function spy() {
  if (spyIO) spyIO.disconnect();
  if (!("IntersectionObserver" in window)) return;
  spyIO = new IntersectionObserver(
    (es) => {
      es.forEach((e) => {
        if (e.isIntersecting) {
          const id = e.target.dataset.catsec;
          $$("#catChips .chip").forEach((c) => {
            const on = c.dataset.cat === id;
            c.classList.toggle("active", on);
            if (on) {
              const bar = $("#catChips");
              bar.scrollTo({
                left:
                  c.offsetLeft - bar.clientWidth / 2 + c.offsetWidth / 2,
                behavior: "smooth",
              });
            }
          });
        }
      });
    },
    { rootMargin: "-35% 0px -60% 0px" },
  );
  $$(".cat").forEach((s) => spyIO.observe(s));
}

/* ---------- reveal on scroll ---------- */
let revIO;
function observeReveal() {
  if (!("IntersectionObserver" in window)) {
    $$(".reveal").forEach((e) => e.classList.add("in"));
    return;
  }
  revIO =
    revIO ||
    new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            revIO.unobserve(e.target);
          }
        }),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );
  $$(".reveal:not(.in)").forEach((e) => revIO.observe(e));
}
