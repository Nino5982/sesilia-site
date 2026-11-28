/**
 * Cafe Sesilia — შეფასებების მიმღები (Google Apps Script)
 * 1) გახსენი შენი Google Sheet → Extensions → Apps Script → ჩასვი ეს კოდი.
 * 2) Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 * 3) მიღებული URL ჩასვი index.html-ში: CONFIG.reviewEndpoint
 * rating ფურცლის პირველი რიგი (სათაურები):
 * id | dish_id | name | rating | comment | created_at | approved
 */
const SHEET_NAME = 'rating';           // ფურცლის დასახელება (tab)
const AUTO_APPROVE = 'TRUE';           // 'FALSE' თუ მოდერაცია გინდა (მერე ხელით შეცვალე TRUE-ზე)

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    const rating = Math.round(Number(d.rating));
    const name = String(d.name || '').trim().slice(0, 40);
    const comment = String(d.comment || '').trim().slice(0, 300);
    const dish = String(d.dish_id || '').trim().slice(0, 60);
    if (!dish || !name || rating < 1 || rating > 5) return out({ ok: false });
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_NAME);
    // ფორმულების ინექციის თავიდან ასაცილებლად ტექსტს ვუწერთ ' პრეფიქსით თუ = + - @ იწყება
    const safe = s => /^[=+\-@]/.test(s) ? "'" + s : s;
    sh.appendRow([String(d.id || Utilities.getUuid()).slice(0, 40), dish, safe(name), rating, safe(comment), new Date().toISOString(), AUTO_APPROVE]);
    lock.releaseLock();
    return out({ ok: true });
  } catch (err) { return out({ ok: false }); }
}
function out(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
