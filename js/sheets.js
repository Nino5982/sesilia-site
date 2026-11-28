/* ---------- live data from Google Sheets (non-blocking) ---------- */
async function getCSV(url) {
  const c = new AbortController(),
    to = setTimeout(() => c.abort(), 7000);
  try {
    const r = await fetch(url, { signal: c.signal, cache: "no-cache" });
    if (!r.ok) throw 0;
    return parseCSV(await r.text());
  } catch {
    return null;
  } finally {
    clearTimeout(to);
  }
}
function adoptSheets(p) {
  if (p.rating) {
    reviews = p.rating
      .filter(
        (r) =>
          r.dish_id &&
          String(r.approved || "TRUE").toUpperCase() !== "FALSE",
      )
      .map((r) => ({
        id: r.id || r.created_at + r.name,
        dish_id: r.dish_id,
        name: r.name || "—",
        rating: Math.max(1, Math.min(5, Math.round(+r.rating || 0))),
        comment: r.comment || "",
        created_at: r.created_at || "",
      }))
      .filter((r) => r.rating >= 1);
  }
  const kv = {};
  (p.info || []).forEach((r) => (kv[r.key] = r));
  const nm = kv.restaurant_name
    ? Object.values(kv.restaurant_name).join(" ")
    : "";
  const isOurs = /sesilia|სესილია|сесилия/i.test(nm); // template rows for another venue are ignored
  if (isOurs) {
    const I = DATA.info,
      g = (k) =>
        kv[k] && {
          ka: kv[k].value_ka,
          en: kv[k].value_en || kv[k].value_ka,
          ru: kv[k].value_ru || kv[k].value_en || kv[k].value_ka,
        };
    if (g("address") && g("address").ka) I.address = g("address");
    if (g("opening_hours") && g("opening_hours").ka)
      I.hours = g("opening_hours");
    if (kv.phone && kv.phone.value_ka) {
      I.phone = kv.phone.value_ka.replace(/\D/g, "");
      I.phone_show = kv.phone.value_ka;
      I.wa = "995" + I.phone.replace(/^995/, "");
    }
    if (kv.map_url && kv.map_url.value_ka)
      $("#mapLink").href = kv.map_url.value_ka;
    if (p.cats && p.cats.length)
      DATA.cats = p.cats
        .slice()
        .sort((a, b) => (+a.sort_order || 0) - (+b.sort_order || 0))
        .map((c) => ({
          id: c.id,
          name: {
            ka: c.category_ka,
            en: c.category_en || c.category_ka,
            ru: c.category_ru || c.category_en || c.category_ka,
          },
        }));
    if (p.dishes && p.dishes.length) {
      const em = Object.fromEntries(SEED.cats.map((c) => [c.id, c.emoji]));
      DATA.dishes = p.dishes
        .slice()
        .sort((a, b) => (+a.sort_order || 0) - (+b.sort_order || 0))
        .filter((d) => d.id && d.category_id && !isNaN(parseFloat(d.price)))
        .map((d) => ({
          id: d.id,
          cat: d.category_id,
          price: parseFloat(d.price),
          tags: (d.tags || "").split(/[|,;\s]+/).filter(Boolean),
          img: d.image_url,
          emoji: em[d.category_id] || "🍽",
          popular: /^(true|1|yes)$/i.test(d.popular || ""),
          available: !/^(false|0|no)$/i.test(d.available || "true"),
          name: {
            ka: d.name_ka,
            en: d.name_en || d.name_ka,
            ru: d.name_ru || d.name_en || d.name_ka,
          },
          desc: {
            ka: d.desc_ka,
            en: d.desc_en || d.desc_ka,
            ru: d.desc_ru || d.desc_en || d.desc_ka,
          },
        }));
    }
  }
  return isOurs;
}
async function loadLive() {
  const cached = store.get("ses_sheet", null);
  if (cached) {
    try {
      adoptSheets(cached);
      applyLang();
    } catch {}
  }
  const keys = Object.keys(CONFIG.sheets),
    res = await Promise.all(keys.map((k) => getCSV(CONFIG.sheets[k])));
  const p = {};
  keys.forEach((k, i) => {
    if (res[i]) p[k] = res[i];
  });
  if (!Object.keys(p).length) return;
  const before = JSON.stringify([DATA, reviews]);
  try {
    const ours = adoptSheets(p);
    store.set("ses_sheet", p);
  } catch (err) {
    console.warn("sheet parse", err);
  }
  if (JSON.stringify([DATA, reviews]) !== before) applyLang();
}
