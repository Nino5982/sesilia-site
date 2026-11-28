/* ---------- dish dialog + reviews ---------- */
let curDish = null,
  curQty = 1,
  curStar = 0,
  editOwnReview = false;
function ownReview(dishId) {
  return localRev.find((r) => r.dish_id === dishId) || null;
}
function openDish(id) {
  const d = items()[id];
  if (!d) return;
  curDish = d;
  curQty = 1;
  curStar = ownReview(d.id)?.rating || 0;
  editOwnReview = false;
  renderDish();
  openDlg(dishDlg);
}
function renderDish() {
  const d = curDish,
    r = ratingOf(d.id),
    rs = allReviews()
      .filter((x) => x.dish_id === d.id)
      .sort((a, b) =>
        String(b.created_at).localeCompare(String(a.created_at)),
      );
  const own = ownReview(d.id);
  const rated = !!own || store.get("ses_rated", []).includes(d.id);
  const visibleReviews = rs.slice(0, 20);
  if (own && !visibleReviews.some((x) => x.id === own.id))
    visibleReviews.push(own);
  $("#dishBox").innerHTML =
    `<div class="sheet-head"><span class="eyebrow">${esc(L((DATA.cats.find((c) => c.id === d.cat) || {}).name))}</span><button type="button" class="x" data-close aria-label="${t("close")}">×</button></div>
  <div class="sheet-scroll"><div class="d-fig">${fig(d, true)}</div>
  <div class="d-top"><h3 id="dTitle">${esc(L(d.name))}</h3><span class="price">${fmt(d.price)} ${t("cur")}</span></div>
  <p class="d-desc">${esc(L(d.desc))}</p>
  <div class="d-buy"><span class="qty"><button type="button" data-q="-1" aria-label="−">−</button><span id="dq">${curQty}</span><button type="button" data-q="1" aria-label="+">+</button></span>
  ${d.available === false ? `<button class="btn btn-line" disabled>${t("sold_out")}</button>` : `<button type="button" class="btn btn-gold" data-addqty>${t("add")}</button>`}</div>
  <section class="rv" aria-label="${t("reviews")}"><div class="rv-sum"><b>${r ? r.avg.toFixed(1) : "–"}</b><div><span class="stars" aria-hidden="true">${starStr(r ? r.avg : 0)}</span><div class="note">${r ? r.n + " " + t("reviews_count") : t("no_reviews")}</div></div></div>
  ${visibleReviews.length ? `<ul class="rv-list">${visibleReviews.map((x) => `<li><b>${esc(x.name)} <span class="stars" aria-label="${x.rating}/5">${starStr(x.rating)}</span></b>${x.comment ? `<p>${esc(x.comment)}</p>` : ""}<time>${esc(String(x.created_at).slice(0, 10))}</time>${own && x.id === own.id ? `<button type="button" class="btn btn-line btn-sm rv-edit" data-edit-review>${editOwnReview ? t("cancel_edit") : t("edit_comment")}</button>` : ""}</li>`).join("")}</ul>` : ""}
  ${!rated || (own && editOwnReview) ? `<form id="rvForm" novalidate><b>${own ? t("edit_review") : t("rate_this")}</b>
  <div class="star-in" role="group" aria-label="${t("rate_this")}">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-star="${n}" class="${n <= curStar ? "on" : ""}" aria-label="${n}/5">★</button>`).join("")}</div>
  <input class="field" id="rv-name" maxlength="40" autocomplete="given-name" placeholder="${t("your_name")}" aria-label="${t("your_name")}" value="${esc(own?.name || "")}">
  <textarea class="field" id="rv-comment" maxlength="300" placeholder="${t("your_comment")}" aria-label="${t("your_comment")}">${esc(own?.comment || "")}</textarea>
  <input class="hp" id="rv-hp" tabindex="-1" autocomplete="off" aria-hidden="true">
  <button type="submit" class="btn btn-dark">${own ? t("save") : t("send")}</button></form>` : rated && !own ? `<p class="note">${t("already")}</p>` : ""}</section></div>`;
}
let reviewSubmitting = false;
function confirmReview() {
  const dialog = $("#reviewConfirmDlg");
  dialog.returnValue = "";
  dialog.showModal();
  return new Promise((resolve) =>
    dialog.addEventListener(
      "close",
      () => resolve(dialog.returnValue === "confirm"),
      { once: true },
    ),
  );
}
async function submitReview(e) {
  e.preventDefault();
  if (reviewSubmitting) return;
  const name = $("#rv-name").value.trim(),
    comment = $("#rv-comment").value.trim();
  if (!curStar) return toast(t("pick_stars"));
  if (!name) return toast(t("name_req"));
  if ($("#rv-hp").value) return;
  reviewSubmitting = true;
  if (!(await confirmReview())) {
    reviewSubmitting = false;
    return;
  }
  const submit = $('#rvForm button[type="submit"]');
  submit.disabled = true;
  submit.setAttribute("aria-busy", "true");
  submit.textContent = t("sending");
  toast(t("sending_review"), 0, "loading");
  const own = ownReview(curDish.id);
  const rec = {
    id:
      own?.id ||
      "r" +
        Date.now().toString(36) +
        Math.random().toString(36).slice(2, 6),
    dish_id: curDish.id,
    name,
    rating: curStar,
    comment,
    created_at: own?.created_at || new Date().toISOString(),
    approved: "TRUE",
    action: own ? "update" : "create",
  };
  let msg = t("thanks_local");
  if (CONFIG.reviewEndpoint) {
    try {
      await fetch(CONFIG.reviewEndpoint, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(rec),
      });
      msg = own ? t("thanks_updated") : t("thanks_sent");
    } catch {
      reviewSubmitting = false;
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
      submit.textContent = own ? t("save") : t("send");
      return toast(t("send_fail"), 3600, "error");
    }
  }
  if (own) {
    const i = localRev.findIndex((r) => r.id === own.id);
    localRev[i] = rec;
  } else localRev.push(rec);
  store.set("ses_rev", localRev);
  const done = store.get("ses_rated", []);
  if (!done.includes(curDish.id)) {
    done.push(curDish.id);
    store.set("ses_rated", done);
  }
  editOwnReview = false;
  renderDish();
  reviewSubmitting = false;
  toast(msg, 3600, "success");
  renderMenu();
  renderPopular();
}
