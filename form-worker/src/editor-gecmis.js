// E4 editör geçmişi ve AI geri bildirimi (göç 0053: editor_surum, editor_geri). Kapı sırası editor.js ile aynı (gate: bayrak 404 →
// bozuk id 404 → uç); e-posta kapısı (index.js editorGated) yalnız POST /app/editor/:id/geri'de (geçmiş okuma/geri yükleme serbest).
// Sahiplik her uçta önce editor_proje'den (id + user_id + site) denetlenir: başkasının / başka sitenin projesi 404. editor_proje yoksa
// gate 503 not_ready; 0053 uygulanmadıysa bu uçlar 503 migration_pending (PUT/sil geçmişsiz çalışmayı sürdürür, editor.js).
//   GET  /app/editor/:id/gecmis          → { gecmis: [{ surum, boyut, created_at }] } en yeni önce (en çok EDITOR_GECMIS)
//   POST /app/editor/:id/gecmis {surum}  → { json (nesne), surum, created_at }; o sürüm yoksa 404 surum_yok. Projeye YAZMAZ: istemci
//        dönen json'u normal PUT (surum = projenin güncel sürümü) ile kaydeder; kayıt eski hâli yine geçmişe ekler (geri alınabilir).
//   POST /app/editor/:id/geri {kip, puan, not?} → {}; kip "kurgu"|"revize", puan 1|-1, not ≤ 500 karakter. Kullanıcı + proje + gün
//        başı en çok EDITOR_GERI_GUN satır (koşullu INSERT, eşzamanlı istekte de aşılmaz) → 429 limit { max }.
//        istem_surum = EDITOR_AI_ISTEM_SURUM[kip] (hangi istem/temizleyici sürümüne verildiği).
import { gate, hata, EDITOR_GECMIS } from "./editor.js";
import { duz, EDITOR_AI_ISTEM_SURUM } from "./editor-ai.js";
import { noTable } from "./generate.js";

export const EDITOR_GERI_GUN = 20;
export const EDITOR_GERI_NOT = 500;

// 0053 tabloları yoksa 503 migration_pending; başka hata aynen
async function e4(tablo, fn) {
  try { return await fn(); } catch (e) {
    if (noTable(e) && new RegExp(tablo).test(String(e?.message))) hata("migration_pending", 503);
    throw e;
  }
}
async function sahip(c, id) {
  const r = await c.env.DB.prepare("SELECT 1 AS v FROM editor_proje WHERE id = ? AND user_id = ? AND site = ?")
    .bind(id, c.user.id, c.site).first();
  if (!r) hata("not_found", 404);
}

async function gecmisListe(c, id) {
  await sahip(c, id);
  const r = await e4("editor_surum", () => c.env.DB.prepare(`SELECT surum, boyut, created_at FROM editor_surum
    WHERE proje_id = ? AND user_id = ? ORDER BY surum DESC, id DESC LIMIT ${EDITOR_GECMIS}`).bind(id, c.user.id).all());
  return { gecmis: r.results || [] };
}

async function gecmisOku(c, id) {
  await sahip(c, id);
  const s = (c.body || {}).surum;
  if (!(Number.isSafeInteger(s) && s > 0)) hata("bad_input", 400, { field: "surum" });
  const r = await e4("editor_surum", () => c.env.DB.prepare(`SELECT json, surum, created_at FROM editor_surum
    WHERE proje_id = ? AND user_id = ? AND surum = ? ORDER BY id DESC LIMIT 1`).bind(id, c.user.id, s).first());
  if (!r) hata("surum_yok", 404);
  return { json: JSON.parse(r.json), surum: r.surum, created_at: r.created_at };
}

async function geri(c, id) {
  await sahip(c, id);
  const b = c.body || {};
  if (typeof b.kip !== "string" || !Object.hasOwn(EDITOR_AI_ISTEM_SURUM, b.kip)) hata("bad_input", 400, { field: "kip" });
  if (b.puan !== 1 && b.puan !== -1) hata("bad_input", 400, { field: "puan" });
  let notu = "";
  if (b.not !== undefined && b.not !== null) {
    if (typeof b.not !== "string") hata("bad_input", 400, { field: "not" });
    notu = duz(b.not);
    if ([...notu].length > EDITOR_GERI_NOT) hata("bad_input", 400, { field: "not", max: EDITOR_GERI_NOT });
  }
  const uid = c.user.id;
  const r = await e4("editor_geri", () => c.env.DB.prepare(`INSERT INTO editor_geri (proje_id, user_id, kip, puan, notu, istem_surum)
    SELECT ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM editor_geri WHERE user_id = ? AND proje_id = ? AND created_at >= date('now')) < ?
    RETURNING id`).bind(id, uid, b.kip, b.puan, notu, EDITOR_AI_ISTEM_SURUM[b.kip], uid, id, EDITOR_GERI_GUN).first());
  if (!r) hata("limit", 429, { max: EDITOR_GERI_GUN });
  return {};
}

export const EDITOR_E4_ROUTES = {
  "GET editor/:id/gecmis": gate(gecmisListe, true),
  "POST editor/:id/gecmis": gate(gecmisOku, true),
  "POST editor/:id/geri": gate(geri, true),
};
// platform.js: "<YÖNTEM> editor/:id/gecmis|geri" → işleyici (c, id) ya da null
export const editorE4Handler = k => (Object.hasOwn(EDITOR_E4_ROUTES, k) ? EDITOR_E4_ROUTES[k] : null);
