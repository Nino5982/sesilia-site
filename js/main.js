/* ---------- boot ---------- */
document.documentElement.classList.add("js");
applyLang();
onScroll();
setInterval(updateStatus, 60000);
setTimeout(
  () => $$(".reveal:not(.in)").forEach((e) => e.classList.add("in")),
  10000,
);
const tq = new URLSearchParams(location.search).get("table");
if (tq && !store.get("ses_table", "")) {
  store.set("ses_table", tq.slice(0, 6));
}
if ("requestIdleCallback" in window)
  requestIdleCallback(loadLive, { timeout: 1500 });
else setTimeout(loadLive, 300);
