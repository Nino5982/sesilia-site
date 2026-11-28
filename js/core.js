/* ---------- helpers ---------- */
const $ = (s, r = document) => r.querySelector(s),
  $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
const store = {
  get(k, d) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : d;
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};
const fmt = (n) => (Number.isInteger(+n) ? String(+n) : (+n).toFixed(2));
let lang =
  store.get("ses_lang", null) ||
  { ru: "ru", en: "en" }[(navigator.language || "").slice(0, 2)] ||
  "ka";
const t = (k) => (I18N[lang] && I18N[lang][k]) || I18N.ka[k] || k;
const L = (o) => (o && (o[lang] || o.en || o.ka)) || "";
const imgSrc = (v) => {
  if (!v) return "";
  if (/^https:\/\//.test(v)) return v;
  return IMGS.includes(v) ? `img/${v}.webp` : "";
};

function parseCSV(text) {
  const rows = [];
  let row = [],
    cur = "",
    q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else q = false;
      } else cur += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else cur += c;
  }
  if (cur || row.length) {
    row.push(cur);
    rows.push(row);
  }
  const [h, ...r] = rows;
  if (!h) return [];
  return r
    .filter((x) => x.some((v) => v.trim()))
    .map((x) =>
      Object.fromEntries(
        h.map((k, i) => [k.trim().replace(/^﻿/, ""), (x[i] || "").trim()]),
      ),
    );
}

/* ---------- state ---------- */
let DATA = JSON.parse(JSON.stringify(SEED));
DATA.dishes.forEach((d) => (d.available = d.available !== false));
let reviews = []; // from the rating sheet
let localRev = store.get("ses_rev", []); // saved on this device
let cart = store.get("ses_cart", {});
let favs = store.get("ses_fav", []);
let filter = { q: "", diet: "all" };
const items = () => {
  const m = {};
  DATA.dishes.forEach((d) => (m[d.id] = d));
  DATA.promos.forEach((p) => (m[p.id] = p));
  return m;
};

function allReviews() {
  const ids = new Set(reviews.map((r) => r.id));
  return reviews.concat(localRev.filter((r) => !ids.has(r.id)));
}
function ratingOf(id) {
  const rs = allReviews().filter((r) => r.dish_id === id);
  if (!rs.length) return null;
  return {
    avg: rs.reduce((a, r) => a + r.rating, 0) / rs.length,
    n: rs.length,
  };
}
const starStr = (n) =>
  "★".repeat(Math.round(n)) + "☆".repeat(5 - Math.round(n));
