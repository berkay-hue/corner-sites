// E1a Editör projeleri (göç 0052 editor_proje): kullanıcının elle kurguladığı video projesi (zaman çizelgesi JSON'u).
// Yalnız uç listesi olan sitede (app.socialmediacorner.co, sites.js APP_ROUTES) ve AIVIDEO_F18 "editor" bayrağı açıkken
// (f18Acik: anahtar yoksa ya da "" = yalnız yönetim); kapalıyken her uç 404 (var olmayan uç gibi). Tablo yoksa 503 not_ready.
// Kapı sırası (öbür uçlarla aynı): 401 auth (platform) → site izin listesi 404 (platform) → bayrak 404 → tablo 503.
// POST /app/editor ve PUT /app/editor/:id e-posta doğrulama kapısında (index.js editorGated); silme serbest.
// Kredi, AI ve dışa aktarma yok (E3 / E1b). Klip kaynağı yalnız "varlik:<id>": kullanıcının (user_id + site) hazır
// video/görsel varlığı; kayıtta tek sorguyla denetlenir (varlikSahipTurler). Dosya baytına dokunulmaz (yalnız D1).
import { f18Acik } from "./aivideo-posttan.js";
import { noTable } from "./generate.js";
import { varlikRefId, varlikSahipTurler } from "./varlik.js";

export const EDITOR_MAX_BAYT = 65_536; // proje JSON'u (UTF-8) en çok 64 KB
export const EDITOR_MAX_ADET = 50; // kullanıcı (+ site) başı proje
export const EDITOR_LISTE = 100; // GET /app/editor en çok
export const EDITOR_KLIP_MAX = 200;
export const EDITOR_AD_MAX = 80;
export const EDITOR_ORAN = ["9:16", "1:1", "16:9"];
export const EDITOR_KLIP_TUR = ["video", "gorsel"]; // pdf ve logo klip olamaz
// platform.js gövde sınırı (MAX_BODY 20 KB yetmez): 64 KB proje + ad + kaçışlar; bunu aşan gövde platform'da 413 size,
// altındaki ama 64 KB'ı aşan proje burada 413 boyut { max } (istemci açık ileti gösterir)
export const EDITOR_GOVDE_MAX = 2 * EDITOR_MAX_BAYT;
export const editorGovde = pathname => /^\/app\/editor(\/\d+)?\/?$/.test(pathname);

const enc = new TextEncoder();
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", ...(origin && { "access-control-allow-origin": origin, vary: "Origin" }) },
});
class EErr extends Error {
  constructor(code, status, extra) { super(code); this.code = code; this.status = status; this.extra = extra; }
}
const hata = (code, status, extra) => { throw new EErr(code, status, extra); };
const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);

function adOf(v) {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s || [...s].length > EDITOR_AD_MAX) hata("bad_input", 400, { field: "ad" });
  return s;
}

// Proje belgesi: boyut → şema → { metin (saklanacak), ids (benzersiz varlik id'leri) }. Bilinmeyen alanlar korunur.
export function projeDogrula(j) {
  if (!nesne(j)) hata("bad_input", 400, { field: "json" });
  const metin = JSON.stringify(j);
  if (enc.encode(metin).length > EDITOR_MAX_BAYT) hata("boyut", 413, { max: EDITOR_MAX_BAYT });
  if (j.surum !== 1) hata("bad_input", 400, { field: "json.surum" });
  if (!EDITOR_ORAN.includes(j.oran)) hata("bad_input", 400, { field: "json.oran" });
  if (!Array.isArray(j.klipler) || j.klipler.length > EDITOR_KLIP_MAX) hata("bad_input", 400, { field: "json.klipler", max: EDITOR_KLIP_MAX });
  const ids = new Set();
  j.klipler.forEach((k, i) => {
    if (!nesne(k)) hata("bad_input", 400, { field: "json.klipler", index: i });
    const id = varlikRefId(k.kaynak);
    if (!id) hata("bad_input", 400, { field: "kaynak", index: i });
    const { bas, bit } = k;
    if (typeof bas !== "number" || !Number.isFinite(bas) || bas < 0) hata("bad_input", 400, { field: "bas", index: i });
    if (typeof bit !== "number" || !Number.isFinite(bit) || bit <= bas) hata("bad_input", 400, { field: "bit", index: i });
    ids.add(id);
  });
  return { metin, ids: [...ids] };
}

// Klip varlıkları tek sorguda: başkasının / olmayan / yüklenmemiş → 403 varlik { id }; pdf/logo → 400 varlik_tur { id }
async function varlikDenetle(c, ids) {
  if (!ids.length) return;
  const turler = await varlikSahipTurler(c.env.DB, c.user.id, c.site, ids);
  for (const id of ids) {
    if (!turler.has(id)) hata("varlik", 403, { id });
    if (!EDITOR_KLIP_TUR.includes(turler.get(id))) hata("varlik_tur", 400, { id });
  }
}

// ---- uçlar ----
// GET /app/editor → { projeler: [{ id, ad, surum, updated_at }] } (json yok), en yeni önce, en çok 100
async function liste(c) {
  const r = await c.env.DB.prepare(`SELECT id, ad, surum, updated_at FROM editor_proje WHERE user_id = ? AND site = ?
    ORDER BY updated_at DESC, id DESC LIMIT ${EDITOR_LISTE}`).bind(c.user.id, c.site).all();
  return { projeler: r.results || [] };
}

// POST /app/editor { ad, json } → { proje: { id, ad, surum: 1, updated_at, created_at } }
// Sayım (tablo yoklaması da) doğrulamadan önce; tavan INSERT'te de koşul (eşzamanlı iki POST 51. projeyi açamaz).
async function olustur(c) {
  const db = c.env.DB, uid = c.user.id, site = c.site, b = c.body || {};
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM editor_proje WHERE user_id = ? AND site = ?").bind(uid, site).first();
  if (n >= EDITOR_MAX_ADET) hata("limit", 429, { max: EDITOR_MAX_ADET });
  const ad = adOf(b.ad);
  const { metin, ids } = projeDogrula(b.json);
  await varlikDenetle(c, ids);
  const r = await db.prepare(`INSERT INTO editor_proje (user_id, site, ad, json) SELECT ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM editor_proje WHERE user_id = ? AND site = ?) < ? RETURNING id, ad, surum, updated_at, created_at`)
    .bind(uid, site, ad, metin, uid, site, EDITOR_MAX_ADET).first();
  if (!r) hata("limit", 429, { max: EDITOR_MAX_ADET });
  return { proje: r };
}

const SAHIP = "id = ? AND user_id = ? AND site = ?";

// GET /app/editor/:id → { proje: { id, ad, json (nesne), surum, updated_at, created_at } }; başkasının / başka sitenin 404
async function oku(c, id) {
  const r = await c.env.DB.prepare(`SELECT id, ad, json, surum, updated_at, created_at FROM editor_proje WHERE ${SAHIP}`)
    .bind(id, c.user.id, c.site).first();
  if (!r) hata("not_found", 404);
  return { proje: { ...r, json: JSON.parse(r.json) } };
}

// PUT /app/editor/:id { ad?, json, surum } → { proje: { id, ad, surum (+1), updated_at } }
// İyimser kilit: UPDATE … AND surum = ?; değişen satır yoksa yeniden okunur: yok → 404, var → 409 surum { surum: <güncel> }.
async function yaz(c, id) {
  const db = c.env.DB, own = [id, c.user.id, c.site], b = c.body || {};
  const simdi = () => db.prepare(`SELECT surum FROM editor_proje WHERE ${SAHIP}`).bind(...own).first();
  const once = await simdi(); // tablo yoklaması + sahiplik doğrulamadan önce
  if (!once) hata("not_found", 404);
  if (!(Number.isSafeInteger(b.surum) && b.surum > 0)) hata("bad_input", 400, { field: "surum" });
  if (once.surum !== b.surum) hata("surum", 409, { surum: once.surum });
  const ad = b.ad === undefined ? null : adOf(b.ad);
  const { metin, ids } = projeDogrula(b.json);
  await varlikDenetle(c, ids);
  const r = await db.prepare(`UPDATE editor_proje SET ad = COALESCE(?, ad), json = ?, surum = surum + 1, updated_at = datetime('now')
    WHERE ${SAHIP} AND surum = ? RETURNING id, ad, surum, updated_at`).bind(ad, metin, ...own, b.surum).first();
  if (r) return { proje: r };
  const son = await simdi();
  if (!son) hata("not_found", 404);
  hata("surum", 409, { surum: son.surum });
}

// POST /app/editor/:id/sil → { id, silindi: true }; yoksa 404
async function sil(c, id) {
  const r = await c.env.DB.prepare(`DELETE FROM editor_proje WHERE ${SAHIP} RETURNING id`).bind(id, c.user.id, c.site).first();
  if (!r) hata("not_found", 404);
  return { id, silindi: true };
}

// Bayrak → id → uç (tablo yoksa ilk sorgu "no such table" → 503 not_ready). Kapalı bayrak 404.
const gate = (fn, kimlikli) => async (c, id) => {
  try {
    if (!(await f18Acik({ env: c.env, db: c.env.DB }, c.user.id, "editor"))) hata("not_found", 404);
    if (kimlikli && !(Number.isSafeInteger(id) && id > 0)) hata("not_found", 404);
    return json({ ok: true, ...(await fn(c, id)) }, 200, c.origin);
  } catch (e) {
    if (e instanceof EErr) return json({ ok: false, error: e.code, ...e.extra }, e.status, c.origin);
    if (noTable(e)) return json({ ok: false, error: "not_ready" }, 503, c.origin);
    throw e;
  }
};

export const EDITOR_ROUTES = {
  "GET editor": gate(liste),
  "POST editor": gate(olustur),
  "GET editor/:id": gate(oku, true),
  "PUT editor/:id": gate(yaz, true),
  "POST editor/:id/sil": gate(sil, true),
};
// platform.js: "<YÖNTEM> editor[/:id][/sil]" → işleyici (c, id) ya da null
export const editorHandler = k => (Object.hasOwn(EDITOR_ROUTES, k) ? EDITOR_ROUTES[k] : null);
