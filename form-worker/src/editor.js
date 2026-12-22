// E1a Editör projeleri (göç 0052 editor_proje): kullanıcının elle kurguladığı video projesi (zaman çizelgesi JSON'u).
// Yalnız uç listesi olan sitede (app.socialmediacorner.co, sites.js APP_ROUTES) ve AIVIDEO_F18 "editor" bayrağı açıkken
// (f18PlanDurum: anahtar yoksa ya da "" = yalnız yönetim); kapalıyken her uç 404 (var olmayan uç gibi). S fazı: bayrak "1" iken
// yalnız pro/enterprise kullanır, demo/basic 403 plan_required {plan:"pro"} (yönetim her zaman açık). Tablo yoksa 503 not_ready.
// Gerçek kapı sırası (öbür /app uçlarıyla, ör. varlik, aynı):
//   1. index.js: Origin süzgeci, IP yasağı 403 banned, ardından POST /app/editor, PUT /app/editor/:id, POST /app/editor/:id/ai ve
//      POST /app/editor/:id/geri için e-posta
//      doğrulama kapısı (editorGated; oturumu açık ama e-postası doğrulanmamış hesap → 403 email_unverified). Bu kapı platform()'dan
//      ÖNCE çalışır: doğrulanmamış hesap bayrak kapalıyken de, tablo yokken de, gövde 128 KB'ı aşsa da 403 email_unverified alır.
//   2. platform(): site uç izin listesi 404 → gövde (POST/PUT) > 128 KB 413 size / bozuk JSON 400 json → oturum yok 401 auth.
//   3. burada: bayrak kapalı 404 not_found → planda editör yok 403 plan_required → bozuk id 404 → tablo yok 503 not_ready → uca özgü denetimler.
// Silme ve GET'ler e-posta kapısında değil.
// E4: başarılı PUT eski hâli editor_surum'a yazar (son EDITOR_GECMIS), silme geçmişi de siler; geçmiş/geri bildirim uçları editor-gecmis.js.
// Kredi ve AI burada yok: E3 AI kurgu ayrı dosyada (editor-ai.js, POST /app/editor/:id/ai; hata/gate/varlikDenetle buradan); dışa aktarma E1b. Klip kaynağı yalnız "varlik:<id>": kullanıcının (user_id + site) hazır
// video/görsel varlığı; kayıtta tek sorguyla denetlenir (varlikSahipTurler). Dosya baytına dokunulmaz (yalnız D1).
// Belgenin HERHANGİ bir yerindeki (bilinmeyen alanlar dahil) tam "varlik:<id>" dizgesi de aynı sorguda sahiplik denetiminden geçer
// (tür kısıtı yalnız kliplerde). UYARI (E1b ve sonrası): denetim yalnız kayıt anındadır. marka_varlik'te AUTOINCREMENT yok ve silme
// gerçek DELETE olduğundan, silinen en büyük id başka kullanıcının yeni varlığına verilebilir; saklı proje o id'yi göstermeye devam
// eder. Saklı JSON'u çözen her yol (dışa aktarma/render, önizleme) projeVarlikIdleri ile id'leri toplayıp o anda user_id + site +
// durum='hazir' (+ tür) yeniden denetlemelidir; saklı JSON'a güvenmek IDOR olur.
// Proje id'si de yeniden verilebilir (editor_proje AUTOINCREMENT'sız): PUT gövdesindeki isteğe bağlı created_at, sekmede açık
// proje silinip aynı id'yle yenisi açıldıysa eski sekmenin (surum 1 = surum 1) yeni projeyi ezmesini 404 ile önler.
import { f18PlanDurum } from "./aivideo-posttan.js";
import { noTable } from "./generate.js";
import { varlikRefId, varlikSahipTurler } from "./varlik.js";

export const EDITOR_MAX_BAYT = 65_536; // proje JSON'u (UTF-8) en çok 64 KB
export const EDITOR_MAX_ADET = 50; // kullanıcı (+ site) başı proje
export const EDITOR_LISTE = 100; // GET /app/editor en çok
export const EDITOR_KLIP_MAX = 200;
export const EDITOR_AD_MAX = 80;
export const EDITOR_ORAN = ["9:16", "4:5", "1:1", "16:9"]; // E1r: 4:5 AI Video aktarımı için (AI Video ORANLAR ile aynı sıra)
export const EDITOR_GECMIS = 10; // E4: proje başına saklanan eski sürüm (editor_surum)
// E4: projenin son geçmiş satırı (created_at = o sürümün kaydedildiği an) bundan yeniyse eski hâl yazılmaz. Otomatik kayıt (birkaç
// saniyede bir PUT) 10 satırı saniyeler içinde doldurmasın: sık kayıtta geçmiş dakikada en çok bir anlık görüntü tutar, böylece 10
// satır ~10 dakikalık ve daha eski hâlleri kapsar. Seyrek kayıtta (her PUT arası ≥ 60 sn) her eski hâl yazılır.
export const EDITOR_GECMIS_ARALIK_SN = 60;
export const EDITOR_KLIP_TUR = ["video", "gorsel"]; // pdf ve logo klip olamaz
// platform.js gövde sınırı (MAX_BODY 20 KB yetmez): 64 KB proje + ad + kaçışlar; bunu aşan gövde platform'da 413 size,
// altındaki ama 64 KB'ı aşan proje burada 413 boyut { max } (istemci açık ileti gösterir)
export const EDITOR_GOVDE_MAX = 2 * EDITOR_MAX_BAYT;
export const editorGovde = pathname => /^\/app\/editor(\/\d+(\/ai)?)?\/?$/.test(pathname); // E3: POST /app/editor/:id/ai de

const enc = new TextEncoder();
const json = (body, status, origin) => new Response(JSON.stringify(body), {
  status,
  headers: { "content-type": "application/json", "cache-control": "no-store", ...(origin && { "access-control-allow-origin": origin, vary: "Origin" }) },
});
class EErr extends Error {
  constructor(code, status, extra) { super(code); this.code = code; this.status = status; this.extra = extra; }
}
export const hata = (code, status, extra) => { throw new EErr(code, status, extra); };
const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);

function adOf(v) {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s || [...s].length > EDITOR_AD_MAX) hata("bad_input", 400, { field: "ad" });
  return s;
}

const VARLIK_DIZGE = /^varlik:\d+$/;
// Belgedeki tüm tam "varlik:<id>" dizgeleri (klipler ve bilinmeyen alanlar; nesne anahtarları değil), benzersiz, geçersiz id atlanır.
// Yığınla (özyinelemesiz) gezilir; derinlik EDITOR_DERINLIK'i aşarsa null (projeDogrula 400 verir). E1b render da bunu kullanmalı.
export const EDITOR_DERINLIK = 32;
export function projeVarlikIdleri(j) {
  const ids = new Set(), yigin = [[j, 0]];
  while (yigin.length) {
    const [v, d] = yigin.pop();
    if (typeof v === "string") { if (VARLIK_DIZGE.test(v)) { const id = varlikRefId(v); if (id) ids.add(id); } continue; }
    if (v === null || typeof v !== "object") continue;
    if (d >= EDITOR_DERINLIK) return null;
    for (const x of Array.isArray(v) ? v : Object.values(v)) yigin.push([x, d + 1]);
  }
  return [...ids];
}

// Proje belgesi: boyut → şema → { metin (saklanacak), ids, klipIds }. Bilinmeyen alanlar korunur.
// ids: belgedeki tüm varlik id'leri (sahiplik), klipIds: klip kaynakları (ayrıca tür video/gorsel).
export function projeDogrula(j) {
  if (!nesne(j)) hata("bad_input", 400, { field: "json" });
  const metin = JSON.stringify(j);
  if (enc.encode(metin).length > EDITOR_MAX_BAYT) hata("boyut", 413, { max: EDITOR_MAX_BAYT });
  const tum = projeVarlikIdleri(j);
  if (!tum) hata("bad_input", 400, { field: "json", derinlik: EDITOR_DERINLIK });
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
  return { metin, ids: [...new Set([...ids, ...tum])], klipIds: [...ids] };
}

// Belgedeki varlıklar tek sorguda: başkasının / olmayan / yüklenmemiş → 403 varlik { id }; klipte pdf/logo → 400 varlik_tur { id }
export async function varlikDenetle(c, { ids, klipIds }) {
  if (!ids.length) return;
  const turler = await varlikSahipTurler(c.env.DB, c.user.id, c.site, ids);
  for (const id of ids) if (!turler.has(id)) hata("varlik", 403, { id });
  for (const id of klipIds) if (!EDITOR_KLIP_TUR.includes(turler.get(id))) hata("varlik_tur", 400, { id });
}

// ---- uçlar ----
// GET /app/editor → { projeler: [{ id, ad, surum, updated_at, oran, kapak_varlik, sure }] } (json yok), en yeni önce, en çok 100.
// E9 (Proje listesi 2.0): oran, kapak_varlik ve sure liste satırı içindir (küçük resim, oran rozeti, süre). Ücretsiz planda worker
// CPU tavanı 10 ms: proje JSON'u (100 × 64 KB'a kadar) worker'da AYRIŞTIRILMAZ; alanlar D1'de (SQLite JSON1) çıkarılır. Göç yok.
// JSON geçersizse ya da alan yok / beklenen türde değilse null (CASE WHEN json_valid: bozuk satır sorguyu düşürmez):
//   oran: json.oran yalnız EDITOR_ORAN içindeyse; kapak_varlik: ilk klibin (klipler[0]) "varlik:<id>" kaynağındaki id (tamsayı, yalnız
//   rakam, baştaki 0 yok, varlikRefId ile aynı: en çok 16 hane ve güvenli tamsayı ≤ 2^53 − 1); sure: projeDogrula şemasına göre kliplerin (bit − bas) toplamı (saniye, 3 hane;
//   istemci toplamSure ile aynı), yalnız ikisi de sayı ve bit > bas olan klipler; klip yoksa null. kapak_varlik yalnız bir id'dir:
//   küçük resmi istemci GET /app/varlik/:id/kucuk ile ister, o uç sahipliği (user_id + site) yeniden denetler (saklı JSON'a güvenilmez).
const LISTE_ORAN = EDITOR_ORAN.map(o => `'${o}'`).join(", "); // sabit dizi (kullanıcı girdisi değil)
const LISTE_KAPAK = "json_extract(p.json, '$.klipler[0].kaynak')";
// Tablo takma adları zorunlu: json_each'in gizli "json" sütunu alt sorguda editor_proje.json'u gölgeler (p.json / k.value)
const LISTE_SAYI = a => `json_type(k.value, '$.${a}') IN ('integer', 'real')`;
async function liste(c) {
  const r = await c.env.DB.prepare(`SELECT p.id, p.ad, p.surum, p.updated_at,
    CASE WHEN json_valid(p.json) AND json_extract(p.json, '$.oran') IN (${LISTE_ORAN}) THEN json_extract(p.json, '$.oran') END AS oran,
    CASE WHEN json_valid(p.json) AND json_type(p.json, '$.klipler[0].kaynak') = 'text' AND ${LISTE_KAPAK} GLOB 'varlik:[1-9]*'
      AND substr(${LISTE_KAPAK}, 8) NOT GLOB '*[^0-9]*' AND length(${LISTE_KAPAK}) <= 23
      AND CAST(substr(${LISTE_KAPAK}, 8) AS INTEGER) <= 9007199254740991
      THEN CAST(substr(${LISTE_KAPAK}, 8) AS INTEGER) END AS kapak_varlik,
    CASE WHEN json_valid(p.json) AND json_type(p.json, '$.klipler') = 'array' THEN (SELECT ROUND(SUM(json_extract(k.value, '$.bit') - json_extract(k.value, '$.bas')), 3)
      FROM json_each(p.json, '$.klipler') k WHERE ${LISTE_SAYI("bas")} AND ${LISTE_SAYI("bit")}
      AND json_extract(k.value, '$.bit') > json_extract(k.value, '$.bas')) END AS sure
    FROM editor_proje p WHERE p.user_id = ? AND p.site = ?
    ORDER BY p.updated_at DESC, p.id DESC LIMIT ${EDITOR_LISTE}`).bind(c.user.id, c.site).all();
  return { projeler: r.results || [] };
}

// POST /app/editor { ad, json } → { proje: { id, ad, surum: 1, updated_at, created_at } }
// Sayım (tablo yoklaması da) doğrulamadan önce; tavan INSERT'te de koşul (eşzamanlı iki POST 51. projeyi açamaz).
async function olustur(c) {
  const db = c.env.DB, uid = c.user.id, site = c.site, b = c.body || {};
  const { n } = await db.prepare("SELECT COUNT(*) AS n FROM editor_proje WHERE user_id = ? AND site = ?").bind(uid, site).first();
  if (n >= EDITOR_MAX_ADET) hata("limit", 429, { max: EDITOR_MAX_ADET });
  const ad = adOf(b.ad);
  const p = projeDogrula(b.json);
  await varlikDenetle(c, p);
  const r = await db.prepare(`INSERT INTO editor_proje (user_id, site, ad, json) SELECT ?, ?, ?, ?
    WHERE (SELECT COUNT(*) FROM editor_proje WHERE user_id = ? AND site = ?) < ? RETURNING id, ad, surum, updated_at, created_at`)
    .bind(uid, site, ad, p.metin, uid, site, EDITOR_MAX_ADET).first();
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

// PUT /app/editor/:id { ad?, json, surum, created_at? } → { proje: { id, ad, surum (+1), updated_at, created_at } }
// İyimser kilit: UPDATE … AND surum = ?; değişen satır yoksa yeniden okunur: yok → 404, var → 409 surum { surum: <güncel> }.
// created_at (isteğe bağlı, GET/POST'tan dönen değer aynen): satırınki farklıysa açık proje silinmiş ve id yeniden verilmiştir → 404.
async function yaz(c, id) {
  const db = c.env.DB, own = [id, c.user.id, c.site], b = c.body || {};
  const simdi = () => db.prepare(`SELECT surum, created_at FROM editor_proje WHERE ${SAHIP}`).bind(...own).first();
  const once = await simdi(); // tablo yoklaması + sahiplik doğrulamadan önce
  if (!once) hata("not_found", 404);
  if (b.created_at !== undefined && typeof b.created_at !== "string") hata("bad_input", 400, { field: "created_at" });
  const ca = b.created_at ?? null;
  if (ca !== null && ca !== once.created_at) hata("not_found", 404);
  if (!(Number.isSafeInteger(b.surum) && b.surum > 0)) hata("bad_input", 400, { field: "surum" });
  if (once.surum !== b.surum) hata("surum", 409, { surum: once.surum });
  const ad = b.ad === undefined ? null : adOf(b.ad);
  const p = projeDogrula(b.json);
  await varlikDenetle(c, p);
  const guncelle = db.prepare(`UPDATE editor_proje SET ad = COALESCE(?, ad), json = ?, surum = surum + 1, updated_at = datetime('now')
    WHERE ${SAHIP} AND surum = ? AND created_at = COALESCE(?, created_at) RETURNING id, ad, surum, updated_at, created_at`)
    .bind(ad, p.metin, ...own, b.surum, ca);
  let r;
  try {
    // E4 geçmiş (0053 editor_surum): aynı batch'te (tek işlem) ESKİ hâl, UPDATE ile aynı koşulla kopyalanır (UPDATE eşleşmezse kopya da
    // olmaz; son geçmiş satırı EDITOR_GECMIS_ARALIK_SN'den yeniyse de olmaz), ardından proje başına en yeni EDITOR_GECMIS dışındakiler
    // silinir. Proje JSON'una gömülmez.
    const res = await db.batch([
      db.prepare(`INSERT INTO editor_surum (proje_id, user_id, surum, json, boyut, created_at)
        SELECT id, user_id, surum, json, length(CAST(json AS BLOB)), updated_at FROM editor_proje
        WHERE ${SAHIP} AND surum = ? AND created_at = COALESCE(?, created_at)
        AND NOT EXISTS (SELECT 1 FROM editor_surum WHERE proje_id = ? AND user_id = ?
          AND created_at > datetime('now', '-${EDITOR_GECMIS_ARALIK_SN} seconds'))`).bind(...own, b.surum, ca, id, c.user.id),
      guncelle,
      db.prepare(`DELETE FROM editor_surum WHERE proje_id = ? AND user_id = ? AND id NOT IN
        (SELECT id FROM editor_surum WHERE proje_id = ? AND user_id = ? ORDER BY surum DESC, id DESC LIMIT ${EDITOR_GECMIS})`)
        .bind(id, c.user.id, id, c.user.id),
    ]);
    r = res[1]?.results?.[0] || null;
  } catch (e) {
    // 0053 uygulanmadıysa PUT yine çalışır (geçmiş atlanır, günlüğe yazılır); başka hata aynen
    if (!(noTable(e) && /editor_surum/.test(String(e?.message)))) throw e;
    console.log(JSON.stringify({ editor_gecmis: "migration_pending", proje: id }));
    r = await guncelle.first();
  }
  if (r) return { proje: r };
  const son = await simdi();
  if (!son || (ca !== null && ca !== son.created_at)) hata("not_found", 404);
  hata("surum", 409, { surum: son.surum });
}

// POST /app/editor/:id/sil → { id, silindi: true }; yoksa 404
// E4: geçmiş (editor_surum) ve AI geri bildirimi (editor_geri) aynı batch'te silinir (id AUTOINCREMENT'sız yeniden kullanılabilir: eski
// satırlar ve geri bildirimin günlük sayacı yeni projeye taşınmasın); yalnız proje bu kullanıcının ve bu sitedeyse (EXISTS), user_id
// koşuluyla başkasının satırına dokunulmaz (proje silme satırı dönmezse 404). 0053 yoksa yalnız proje.
async function sil(c, id) {
  const db = c.env.DB;
  const projeSil = db.prepare(`DELETE FROM editor_proje WHERE ${SAHIP} RETURNING id`).bind(id, c.user.id, c.site);
  let r;
  try {
    const ekSil = t => db.prepare(`DELETE FROM ${t} WHERE proje_id = ? AND user_id = ?
        AND EXISTS (SELECT 1 FROM editor_proje WHERE ${SAHIP})`).bind(id, c.user.id, id, c.user.id, c.site);
    const res = await db.batch([ekSil("editor_surum"), ekSil("editor_geri"), projeSil]);
    r = res[2]?.results?.[0] || null;
  } catch (e) {
    if (!(noTable(e) && /editor_(surum|geri)/.test(String(e?.message)))) throw e;
    r = await projeSil.first();
  }
  if (!r) hata("not_found", 404);
  return { id, silindi: true };
}

// Bayrak → plan → id → uç (tablo yoksa ilk sorgu "no such table" → 503 not_ready). Kapalı bayrak 404; bayrak "1" iken planda
// editör yoksa (demo/basic) 403 plan_required {plan:"pro"} (cms.js kalıbı; silme dahil her uç).
export const gate = (fn, kimlikli) => async (c, id) => {
  try {
    const d = await f18PlanDurum({ env: c.env, db: c.env.DB }, c.user, "editor");
    if (d === "kapali") hata("not_found", 404);
    if (d === "kilit") hata("plan_required", 403, { plan: "pro" });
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
