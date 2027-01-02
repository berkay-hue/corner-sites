// AI Video Pro (F19-3) — yönetmen ucu POST /gen/aivideo/pro/yonet. Plan: ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.1 b, §2.2 b/f, §2.4.
// İstem → Opus 5.5 yönetmen (akışlı, aivideo-pro-istem.js) → pro1 proje JSON'u → deterministik denetim (aivideo-pro-sema.js) → yanıt.
// Yazılanlar: llm_usage ölçümü (özellik avpro_yonet), harcama rezervi (aivideo_pro_rezerv, göç 0046) ve F19-5'ten beri iş kaydı
// (aivideo_pro_is, göç 0047; yanıtta is_id). Sahne/eleştiri adımları: aivideo-pro-is.js, -sahne.js, -sayfa.js.
// Kapı: AIVIDEO_F18 JSON var'ının "pro" anahtarı (yeni var açılmaz, plan §4). Öteki F18 anahtarlarıyla (f18Acik) aynı anlam:
// pro.acik "" = yalnız yönetim, "3,7" = bu kullanıcılar + yönetim (gölge liste), "1" = herkes. "pro" anahtarı yoksa, dizgiyse
// ("pro":"" / "pro":"1" kısa biçimi = acik) ya da JSON bozuksa varsayılan yalnız yönetim. Yönetim dahil herkese kapatmak: "pro":false.
// AI Video'nun kendisi de bu kullanıcıya açık olmalı (aivideoGorunur). Kapalı uç generate() içinde kökten/gövde/oturum kapılarından önce
// 404 verir (varlığı sızmaz).
// Tavan: avpro_* özellikleri aivideo_* havuzlarına girmez (aivideo.js tavanSql 'aivideo\_%' süzer); ayrı günlük havuz pro.tavan_usd
// (varsayılan 20, plan ONAY #41 "viral_pro ~$20/gün"). Fiyatı girilmemiş model YEDEK_FIYAT (Opus 5.5 liste fiyatı) ile sayılır, böylece
// llm_price satırı eksikken tavan sessizce devre dışı kalmaz. Çağrıdan ÖNCE azami maliyet tahmini tek koşullu INSERT ile rezerve edilir
// (tavan + kullanıcı başı tek açık iş + günlük adet aynı deyimde, atomik); eşzamanlı istekler havuzu aşamaz. Çağrı bitince rezerv gerçek
// ölçüme göre kapanır; worker yarıda öldürülürse rezerv gün boyu tam sayılır (plan §2.4 "zaman aşımı da sayaca yazılır").
// Yanıt: varsayılan tek JSON. Gövdede akis:true → NDJSON akışı ({"t":"bekle"} canlı tutma satırları, sonda {"t":"son",…} ya da
// {"t":"hata",…}); yönetmen çağrısı 1–3 dk sürebilir, istemcinin 95 sn sınırı ilk bayta göre değil toplam süreye göre işler.

import { json, fail, account } from "./generate.js";
import { aivideoGorunur, yonetimMi, bayrakAcik, SINIRSIZ } from "./aivideo.js";
import { llmJsonAkis, LlmError } from "./llm.js";
import { kaydet, faturali, siteOf } from "./llm-usage.js";
import { smtpReady } from "./smtp.js";
import { AIVIDEO_MODELLER } from "./platform.js";
import { PRO_BICIM, PRO_SEMA, PRO_SEMA_SURUM, PRO_SINIR, PRO_KURAL_SURUM, PRO_KURAL_KALITE, PRO_KURAL_YAPI, PRO_KALITE_KOD, PRO_ISTEK_KOD, proDenetle, proSureUydur,
  proOtoIzinli, burcBaslikIsaret, kancaAdaySuz, yapiSuz, YAPI_KURAL } from "./aivideo-pro-sema.js";
import { proOtoIzinliIstem } from "./aivideo-pro-oto.js";
import { kancaAday } from "./aivideo-pro-kanca.js";
import { yapiSec, karikaturSec } from "./aivideo-pro-yapi.js";
import { kabukSec } from "./aivideo-pro-kutuphane-doc.js";
import { proIstem, istemTemizle, niyetCevapSuz, markaSesiSuz, PRO_ISTEM_MIN, PRO_ISTEM_MAX, PRO_SURE_SN, PRO_ISTEM_SURUM } from "./aivideo-pro-istem.js";
import { proArastir, ARASTIR_HTTP_MS } from "./aivideo-pro-arastir.js";
import { uyariNotu, aciklamaNotEkle, kaynakKur, kaynakOlgu, kaynakOlguTam, olguBirlestir } from "./aivideo-pro-olgu.js";

export const PRO_OZELLIK = "avpro_yonet";
// tavan_usd: eski ad (F19-3), havuz yoksa günlük havuz olarak okunur. tavan = video başı sert tavan (USD), tur = eleştiri turu sayısı,
// esik = eleştiri puanı kalite kapısı (0–10), sahne_model/sahne_effort = sahne yazarı (plan §2.1 e: Sonnet).
export const PRO_VARSAYILAN = Object.freeze({ model: "claude-opus-5-5", effort: "medium", tavan_usd: 20, max_tokens: 16000, gunluk: 10,
  havuz: 20, tavan: 4.5, tur: 4, esik: 8, sahne_model: "claude-sonnet-5-5", sahne_effort: "low" });
export const PRO_TUR_UST = 6;   // istemci TUR_MAX ile eş; ayar bunu aşamaz
const EFFORT = ["low", "medium", "high"];
// µUSD/token = USD/MTok. llm_price satırı yoksa kullanılır (Opus 5.5: 4 / 20; önbellek okuma 0,1×, yazma 5 dk 1,25×, 1 sa 2×)
export const YEDEK_FIYAT = Object.freeze({ in: 4, out: 20, cr: 0.2, cw5: 5, cw1h: 8 });
// İş başı USD sayacı (video tavanı) model fiyatıyla sayılır; bilinmeyen model Opus fiyatına düşer (temkinli). Günlük havuz (TAVAN_SQL)
// llm_price'ı, yoksa YEDEK_FIYAT'ı kullanır.
const MODEL_FIYAT = Object.freeze({ "claude-sonnet-5-5": Object.freeze({ in: 2, out: 10, cr: 0.1, cw5: 2.5, cw1h: 4 }) });
export const fiyatOf = model => MODEL_FIYAT[model] || YEDEK_FIYAT;
const SMC_APP = "app.socialmediacorner.co";
const BEKLE_ARALIK = 5000;   // NDJSON canlı tutma satırı en sık 5 sn'de bir (CPU)
export const PRO_KILIT_MS = 300000;   // kullanıcı başı açık iş kilidi: llm.js AKIS_TOPLAM (240 sn) + 60 sn pay; sonra kilit düşer, rezerv kalır

// AIVIDEO_F18 → pro ayar nesnesi; null yalnız "pro":false (herkese kapalı). Eksik/bozuk/dizgi değer yalnız yönetim varsayılanına
// düşer (aivideo-posttan.js f18Deger ile aynı: bozuk/eksik → ""), böylece "pro":"" yazmak da yönetime açık kalır.
export function proAyar(env) {
  let p;
  try { const o = JSON.parse(String(env?.AIVIDEO_F18 ?? "") || "{}"); p = o && typeof o === "object" ? o.pro : undefined; } catch { p = undefined; }
  if (p === false) return null;
  if (typeof p === "string" || typeof p === "number") return { acik: String(p).trim() };
  return p && typeof p === "object" && !Array.isArray(p) ? p : { acik: "" };
}

// c: { env, db, origin, token } (account c.acct'e önbellekler). Oturumsuz istek her zaman false (pro herkese açık olsa da giriş ister).
export async function proGorunur(c) {
  const pro = proAyar(c.env);
  if (!pro) return false;
  const a = await account(c);
  if (!a) return false;
  if (!(await aivideoGorunur(c))) return false;
  const f = String(pro.acik ?? "").trim();
  if (f === "1") return true;
  if (f.split(",").map(x => x.trim()).filter(Boolean).includes(String(a.user.id))) return true;
  return yonetimMi(c, a.user.id);
}

// vpux35a (YOL vpux35a-4): kuyruk tüketicisinin kapısı — oturum yok, kullanıcı iş satırından. proGorunur ile aynı kural: Pro kapısı
// (AIVIDEO_F18.pro) + AI Video bayrağı (aivideoGorunur'un oturumsuz eşi bayrakAcik; Pro'nun uç listesi yalnız app sitesinde) + liste/yönetim.
export async function proGorunurUid(c, uid) {
  const pro = proAyar(c.env);
  if (!pro || !Number.isInteger(uid) || uid <= 0) return false;
  if (!(await bayrakAcik(c, uid))) return false;
  const f = String(pro.acik ?? "").trim();
  if (f === "1") return true;
  if (f.split(",").map(x => x.trim()).filter(Boolean).includes(String(uid))) return true;
  return yonetimMi(c, uid);
}
// vpux35a: arka yol kapısı AIVIDEO_F18.pro.arka (yeni değişken yok). "" = yalnız yönetim, "3,7" = bu kullanıcılar + yönetim, "1" = herkes;
// anahtar yoksa, false ya da dizgi/sayı değilse kapalı (bugünkü yol). Arka yol ayrıca kuyruk bağlaması (AVPRO_Q) ve istemcinin gövdede
// arka: 1 göndermesini ister (eski ?v sekmesi NDJSON beklerken JSON almasın; proYonetRoute).
export async function arkaAcik(c, pro, uid) {
  const v = pro?.arka;
  if (typeof v !== "string" && typeof v !== "number") return false;
  const f = String(v).trim();
  if (f === "1") return true;
  if (f.split(",").map(x => x.trim()).filter(Boolean).includes(String(uid))) return true;
  return yonetimMi(c, uid);
}

// ---- günlük Pro havuzu ----
const TAVAN_SQL = `SELECT SUM(l.tok_in * COALESCE(p.in_per_m, ?) + l.tok_out * COALESCE(p.out_per_m, ?) + l.cache_read * COALESCE(p.cr_per_m, ?)
    + l.cache_w5m * COALESCE(p.cw5_per_m, ?) + l.cache_w1h * COALESCE(p.cw1h_per_m, ?)) AS musd
  FROM llm_usage l LEFT JOIN llm_price p ON p.model = l.model
    AND p.gecerli_gun = (SELECT MAX(q.gecerli_gun) FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)
  WHERE l.day = ? AND l.feature LIKE 'avpro\\_%' ESCAPE '\\'`;
export const gun = (now = Date.now()) => new Date(now + 3 * 3600e3).toISOString().slice(0, 10);
export const sayiAyar = (v, d) => { const n = Number(v); return v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : d; };

const FIYAT_BIND = () => { const F = YEDEK_FIYAT; return [F.in, F.out, F.cr, F.cw5, F.cw1h]; };
const REZ_TOPLAM = "SELECT SUM(musd) FROM aivideo_pro_rezerv WHERE day = ?";

// ---- ayar okuyucular (AIVIDEO_F18.pro; istemci hiçbirini söyleyemez) ----
export const havuzUsd = pro => sayiAyar(pro?.havuz, sayiAyar(pro?.tavan_usd, PRO_VARSAYILAN.havuz));
export const videoTavanMusd = pro => Math.floor(sayiAyar(pro?.tavan, PRO_VARSAYILAN.tavan) * 1e6);
export const turMax = pro => Math.min(PRO_TUR_UST, Math.max(1, Math.floor(sayiAyar(pro?.tur, PRO_VARSAYILAN.tur)) || 1));
export const kaliteEsik = pro => Math.min(10, sayiAyar(pro?.esik, PRO_VARSAYILAN.esik));
export const elestiriModel = pro => ({ model: AIVIDEO_MODELLER.includes(pro?.model) ? pro.model : PRO_VARSAYILAN.model,
  effort: EFFORT.includes(pro?.effort) ? pro.effort : PRO_VARSAYILAN.effort });
export const sahneModel = pro => ({ model: AIVIDEO_MODELLER.includes(pro?.sahne_model) ? pro.sahne_model : PRO_VARSAYILAN.sahne_model,
  effort: EFFORT.includes(pro?.sahne_effort) ? pro.sahne_effort : PRO_VARSAYILAN.sahne_effort });

// Günlük Pro havuzu durumu (ölçülen + açık/kalan rezervler). Bilgi amaçlı; asıl kapı rezervAl'daki tek deyim.
export async function proTavan(c, pro) {
  const tavan = havuzUsd(pro);
  const g = gun();
  const r = await c.db.prepare(`SELECT COALESCE((${TAVAN_SQL}), 0) + COALESCE((${REZ_TOPLAM}), 0) AS musd`).bind(...FIYAT_BIND(), g, g).first() || {};
  const usd = (Number(r.musd) || 0) / 1e6;
  return { tavan, usd, dolu: usd >= tavan };
}

// usage (usageNorm biçimi) → µUSD (USD/MTok = µUSD/token); F varsayılan YEDEK_FIYAT
export const musdOf = (u, F = YEDEK_FIYAT) => { return Math.ceil((u?.input_tokens || 0) * F.in + (u?.output_tokens || 0) * F.out
  + (u?.cache_read_input_tokens || 0) * F.cr + (u?.cache_w5m || 0) * F.cw5 + (u?.cache_w1h || 0) * F.cw1h); };
// Azami maliyet: girdinin tamamı önbelleğe yazılır (5 dk, 1,25×) varsayımı, ≈2 karakter/token (temkinli) + max_tokens'ın tamamı çıktı.
// Görsel blok (temas sayfası) base64 uzunluğuyla değil sabit token payıyla sayılır (1080×2560 ≈ 3,6–4,8 bin token; pay 6000) ve
// 1,5 MB'lık dizgi JSON'a çevrilmez (CPU).
export const GORSEL_TOKEN = 6000;
function girdiKar(istem) {
  if (!Array.isArray(istem?.user)) return JSON.stringify(istem).length;
  let n = JSON.stringify(istem.system ?? "").length, gorsel = 0;
  for (const b of istem.user) { if (b?.type === "image") gorsel++; else n += JSON.stringify(b).length; }
  return n + gorsel * GORSEL_TOKEN * 2;
}
export const rezervTahmin = (istem, maxTokens, F = YEDEK_FIYAT) => Math.ceil(Math.ceil(girdiKar(istem) / 2) * F.cw5 + maxTokens * F.out);

const REZ_AL = `INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti) SELECT ?, ?, ?, ?, 0
  WHERE NOT EXISTS (SELECT 1 FROM aivideo_pro_rezerv WHERE user_id = ? AND bitti = 0 AND bas > ? AND adim = 0)
    AND (SELECT COUNT(*) FROM aivideo_pro_rezerv WHERE user_id = ? AND day = ? AND adim = 0) < ?
    AND COALESCE((${TAVAN_SQL}), 0) + COALESCE((${REZ_TOPLAM}), 0) + ? <= ?`;
const REZ_NEDEN = `SELECT (SELECT COUNT(*) FROM aivideo_pro_rezerv WHERE user_id = ? AND bitti = 0 AND bas > ? AND adim = 0) AS acik,
  (SELECT COUNT(*) FROM aivideo_pro_rezerv WHERE user_id = ? AND day = ? AND adim = 0) AS adet`;
// Adım rezervi (sahne/eleştiri, adim = 1): yalnız günlük havuz; iş zaten açık olduğundan kilit ve günlük adet sayılmaz.
const REZ_ADIM = `INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti, adim) SELECT ?, ?, ?, ?, 0, 1
  WHERE COALESCE((${TAVAN_SQL}), 0) + COALESCE((${REZ_TOPLAM}), 0) + ? <= ?`;

// → { id, musd } ya da { hata: [kod, durum] }. Tablo yoksa "no such table" fırlar (çağıran migration_pending).
export async function rezervAl(c, pro, uid, musd, now = Date.now()) {
  const tavan = Math.floor(havuzUsd(pro) * 1e6);
  // 23.12 yönetici: kullanıcı başı günlük iş adedi yok (SINIRSIZ); açık iş kilidi (pro_mesgul) ve USD havuzu (tavan) aynen
  const gunluk = (await yonetimMi(c, uid)) ? SINIRSIZ : Math.floor(sayiAyar(pro?.gunluk, PRO_VARSAYILAN.gunluk));
  const g = gun(now), esik = now - PRO_KILIT_MS;
  const r = await c.db.prepare(REZ_AL).bind(uid, g, now, musd, uid, esik, uid, g, gunluk, ...FIYAT_BIND(), g, g, musd, tavan).run();
  if (Number(r?.meta?.changes) === 1) return { id: Number(r.meta.last_row_id), musd };
  const n = await c.db.prepare(REZ_NEDEN).bind(uid, esik, uid, g).first() || {};
  if (Number(n.acik) > 0) return { hata: ["pro_mesgul", 429] };
  if (Number(n.adet) >= gunluk) return { hata: ["pro_gunluk", 429] };
  return { hata: ["tavan", 503] };
}
export async function rezervAdim(c, pro, uid, musd, now = Date.now()) {
  const g = gun(now);
  const r = await c.db.prepare(REZ_ADIM).bind(uid, g, now, musd, ...FIYAT_BIND(), g, g, musd, Math.floor(havuzUsd(pro) * 1e6)).run();
  return Number(r?.meta?.changes) === 1 ? { id: Number(r.meta.last_row_id), musd } : { hata: ["tavan", 503] };
}
// Rezervi kapatır; kalan = gün boyu sayılmaya devam edecek pay (tam ölçülen çağrıda 0)
export const rezervKapat = (c, id, kalan) => c.db.prepare("UPDATE aivideo_pro_rezerv SET bitti = 1, musd = ? WHERE id = ?").bind(Math.max(0, Math.ceil(kalan)), id).run();

export const noTable = e => /no such (table|column)/i.test(String(e?.message || ""));
export const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);
export const LLM_HATA = e => e.kind === "busy" || e.kind === "limit" ? ["llm_busy", 503] : e.kind === "refusal" ? ["refused", 422]
  : e.why === "timeout" || e.why === "idle" ? ["llm_timeout", 503] : ["llm_fail", 502];

// Gövde denetimi → { girdi } ya da { hata: [kod, durum, ek] }. vpux25 (B1.2): seçili biçimde izinli olmayan süre en yakın izinli süreye
// çekilir (burç 15 → 30, test 60 → 45); hata değil, çünkü istemci formu matrisi vpux26'ya dek bilmiyor. "oto"da süre aynen.
export function proGovde(body) {
  if (!nesne(body)) return { hata: ["bad_input", 400, { field: "json" }] };
  const { istem, bicim = "oto", dil = "tr", sure_sn = 30 } = body;
  if (typeof istem !== "string") return { hata: ["bad_input", 400, { field: "istem" }] };
  // üst sınır ham metinde (istemTemizle keser), alt sınır temizlenmiş metinde: yalnız denetim/yön karakterinden oluşan istem LLM'e gitmez
  const n = [...istem.normalize("NFC").trim()].length;
  const temiz = [...istemTemizle(istem).replace(/&(?:amp|lt|gt);/g, "x")].length;
  if (temiz < PRO_ISTEM_MIN || n > PRO_ISTEM_MAX) return { hata: ["bad_input", 400, { field: "istem", min: PRO_ISTEM_MIN, max: PRO_ISTEM_MAX }] };
  if (bicim !== "oto" && !PRO_BICIM.includes(bicim)) return { hata: ["bad_input", 400, { field: "bicim" }] };
  if (dil !== "tr" && dil !== "en") return { hata: ["bad_input", 400, { field: "dil" }] };
  if (!PRO_SURE_SN.includes(sure_sn)) return { hata: ["bad_input", 400, { field: "sure_sn" }] };
  // vpux220 (NX3): netleştirme cevapları yalnız PRO_NIYET_SORU tablosundaki çiftler (vpux44: soru ucu kaldırıldı, alan eski işler için); "fark_etmez" düşer, hiç cevap
  // kalmazsa alan girdiye yazılmaz (girdi bayt bayt eskisi). Girdiyle saklanır (mevcut girdi sütunu; göç yok), tekrar aynısını taşır.
  let niyet = null;
  if (body.niyet !== undefined && body.niyet !== null) {
    niyet = niyetCevapSuz(body.niyet);
    if (!niyet) return { hata: ["bad_input", 400, { field: "niyet" }] };
  }
  // vpux219 (GX4.1): marka_sesi boolean (yoksa kapalı). Girdiye YALNIZ bayrak yazılır, o da açıkken (kapalı/yok → girdi bayt bayt eskisi);
  // profilin kendisi her çağrıda hesaptan okunur (yeni kişisel alan yok)
  if (body.marka_sesi !== undefined && typeof body.marka_sesi !== "boolean") return { hata: ["bad_input", 400, { field: "marka_sesi" }] };
  return { girdi: { istem, bicim, dil, sure_sn: proSureUydur(bicim, sure_sn), ...(niyet?.cevaplar.length && { niyet }), ...(body.marka_sesi === true && { marka_sesi: true }) } };
}

// vpux219 (GX4.1 / G11): hesabın marka sesi (brand_voice, platform.js /app/voice ile aynı satır) → { tonlar, yasak } | null. Yalnız tones +
// banned okunur (samples ve sector okunmaz). Tablo yoksa ya da okuma düşerse null: marka sesi işi durdurmaz, video marka sesisiz hazırlanır.
export async function markaSesiOku(c, uid, site) {
  try {
    const r = await c.db.prepare("SELECT tones, banned FROM brand_voice WHERE user_id = ? AND site = ?").bind(uid, site).first();
    return r ? markaSesiSuz(r) : null;
  } catch (e) {
    if (!noTable(e)) console.log("avpro marka", String(e?.message || e).slice(0, 80));
    return null;
  }
}
// girdi bayrağı açıksa okur; kapalıysa okuma yok (null)
export const markaGirdi = (c, a, g) => (g?.marka_sesi === true ? markaSesiOku(c, a.user.id, a.site) : Promise.resolve(null));

// vpux25 (N1.2 c): "oto" ile yapılmış işin revizesi / ücretsiz tekrarı önceki projenin biçiminde kilitlenir (model biçimi değiştirmesin:
// "kancayı güçlendir" notu Sohbet videosunu İkili seç'e çevirmesin). onceki: denetimden geçmiş kaynak proje (denetim taslağı → null,
// biçim "oto" kalır ve izinli listeyle yeniden seçilir). Süre kilitlenen biçime uyar (eski kayıtlı girdi: burç 15 → 30).
export function bicimKilit(girdi, onceki) {
  if (!nesne(girdi) || girdi.bicim !== "oto" || !nesne(onceki) || !PRO_BICIM.includes(onceki.bicim)) return girdi;
  return { ...girdi, bicim: onceki.bicim, sure_sn: proSureUydur(onceki.bicim, girdi.sure_sn) };
}

const tohumUret = () => crypto.getRandomValues(new Uint32Array(1))[0];
// vpux213: sahibin işi; 'silindi' (/pro/sil) işler hiçbir uçta görünmez (başkasının işi ve olmayan iş gibi 404). /pro/is, /pro/sahne,
// /pro/imza, /pro/sayfa, /pro/geri (isYukle), tekrar ve revize kaynağı aynı sorguyu kullanır. SELECT *: 0048 öncesi şemada da çalışır.
export const SAHIP_SQL = "SELECT * FROM aivideo_pro_is WHERE is_id = ? AND kullanici = ? AND durum != 'silindi'";
export const isIdUret = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, "0")).join("");
export const IS_ID_RE = /^[0-9a-f]{32}$/;

// ---- iş kaydı (göç 0047) ----
// İade (ONAY #39): yalnız sunucunun doğruladığı arıza (API hatası, model reddi, zaman aşımı) iş 'ariza'ya düşünce yazılır. Kullanıcı
// başı TR takvim ayında en çok 2 iade (durum 1); fazlası yönetim incelemesine (durum 2). Tek deyim + iş satırı aynı toplu işte (atomik);
// aynı iş ikinci kez yazılmaz (is_id birincil anahtar). → 1 | 2 | 0 (zaten vardı)
export async function iadeYaz(c, isId, uid, neden, now = Date.now()) {
  const ay = gun(now).slice(0, 7);
  const [r] = await c.db.batch([
    c.db.prepare(`INSERT OR IGNORE INTO aivideo_pro_iade (is_id, kullanici, ay, neden, durum, zaman)
      SELECT ?, ?, ?, ?, CASE WHEN (SELECT COUNT(*) FROM aivideo_pro_iade WHERE kullanici = ? AND ay = ? AND durum = 1) < 2 THEN 1 ELSE 2 END, ?`)
      .bind(isId, uid, ay, String(neden).slice(0, 40), uid, ay, now),
    c.db.prepare("UPDATE aivideo_pro_is SET iade = COALESCE((SELECT durum FROM aivideo_pro_iade WHERE is_id = ?), iade) WHERE is_id = ?").bind(isId, isId),
  ]);
  if (Number(r?.meta?.changes) !== 1) return 0;
  const d = await c.db.prepare("SELECT durum FROM aivideo_pro_iade WHERE is_id = ?").bind(isId).first();
  return Number(d?.durum) || 0;
}
// Sunucu doğrulamalı arıza: iş durur ('ariza', bitis) ve iade/inceleme kaydı açılır. Bitmiş iş (bitti/taslak/ariza) ve kullanıcının sildiği
// iş (silindi, vpux213: eski sekmede bekleyen adım sonradan arızayla bitse de iş geri gelmez, iade kaydı açılmaz) değişmez.
export async function arizaYaz(c, isId, uid, kod, now = Date.now()) {
  const r = await c.db.prepare(`UPDATE aivideo_pro_is SET durum = 'ariza', ariza = ?, bitis = ?
    WHERE is_id = ? AND durum NOT IN ('bitti', 'taslak', 'ariza', 'silindi')`).bind(kod, now, isId).run();
  return Number(r?.meta?.changes) === 1 ? iadeYaz(c, isId, uid, kod, now) : 0;
}
// vpux34 (YOL vpux34-2, D7 bilgi satırı; ONAY #39 "zaman aşımı"): sekme kapanınca yarıda kesilen yönetmen işi 'yonetmen'de sonsuza dek
// kalmasın. Bayat = proje yok + açılıştan PRO_KILIT_MS (300 sn) geçti + kullanıcının son PRO_KILIT_MS içinde açılmış (açık ya da kapanmış)
// yönetmen rezervi yok. Rezerv koşulu: onarım turu rezervin bas'ını yeniler (kilit onarım başından sayılır) ve rezerv yönetmen yazımından
// hemen önce kapanır; yani hâlâ yazan ya da az önce bitmiş yönetmen kapanmaz. Kilit kuralı, iade politikası ve hak değişmez: arizaYaz ile
// aynı yazım (durum 'ariza', bitis) + aynı iade/inceleme kaydı (iadeYaz, ayda 2). Koşullu UPDATE: çift çağrıda iade tek kez yazılır.
// → iade durumu (1 | 2), kapandı ama kayıt zaten vardı (-1) ya da kapanmadı (0)
export const ARIZA_ZAMAN = "zaman";
const YONETMEN_BAYAT_SQL = `UPDATE aivideo_pro_is SET durum = 'ariza', ariza = ?, bitis = ?
  WHERE is_id = ? AND kullanici = ? AND durum = 'yonetmen' AND proje IS NULL AND olusturma < ?
    AND NOT EXISTS (SELECT 1 FROM aivideo_pro_rezerv WHERE user_id = ? AND adim = 0 AND bas > ?)`;
export const yonetmenBayatMi = (is, now = Date.now()) => is?.durum === "yonetmen" && (is.proje === null || is.proje === undefined)
  && Number(is.olusturma) < now - PRO_KILIT_MS;
export async function yonetmenBayatKapat(c, is, uid, now = Date.now()) {
  if (!yonetmenBayatMi(is, now)) return 0;
  const esik = now - PRO_KILIT_MS;
  const r = await c.db.prepare(YONETMEN_BAYAT_SQL).bind(ARIZA_ZAMAN, now, is.is_id, uid, esik, uid, esik).run();
  if (Number(r?.meta?.changes) !== 1) return 0;
  return (await iadeYaz(c, is.is_id, uid, ARIZA_ZAMAN, now)) || -1;
}
// Kalite kapısı geçilmedi / video tavanı doldu / tur bitti: son geçerli sürüm iadesiz teslim; iş ücretsiz denemenin kendisi değilse
// 1 ücretsiz yeniden deneme hakkı (aynı istem, yeni tohum). Revize işi (girdi.revize.kaynak = kaynak_is) ücretli yeni iştir, o da hak alır;
// ücretsiz denemenin kendisi (kaynak_is ≠ revize kaynağı) almaz. Bağlanacak tek değer: bitis.
export const TASLAK_SET = `durum = 'taslak', bitis = ?, deneme_hak = CASE WHEN (kaynak_is IS NULL OR kaynak_is = json_extract(girdi, '$.revize.kaynak')) AND deneme_hak = 0 THEN 1 ELSE deneme_hak END`;
// Taslak nedeni (göç 0048): tavan = iş başı bütçe tavanı, tur = tur sınırı, esik = eşik altı / iyileşme durdu, denetim = proje denetimi.
// Dizgiye yalnız bu sabit listeden değer girer (bağlama sırası TASLAK_SET ile aynı kalır).
export const TASLAK_NEDEN = Object.freeze(["tavan", "tur", "esik", "denetim"]);
export const taslakSet = neden => `${TASLAK_SET}, taslak_neden = '${TASLAK_NEDEN.includes(neden) ? neden : "esik"}'`;
// 0048 uygulanmadan yayınlanan worker'a karşı savunma: taslak_neden sütunu yoksa aynı yazım nedensiz (TASLAK_SET) tekrarlanır; iş yine
// taslakta kapanır, deneme hakkı yine doğar. kos(set) yazımı yapar (tek UPDATE ya da atomik batch; ilk deneme hiçbir şey yazmamış olur).
export const nedenYok = e => /no such column\W*taslak_neden/i.test(String(e?.message || ""));
export async function taslakYaz(neden, kos) {
  try { return await kos(taslakSet(neden)); }
  catch (e) { if (nedenYok(e)) return kos(TASLAK_SET); throw e; }
}

// vpux23 (Y4): denetimden geçmeyen projenin istemciye giden özeti. Metin gitmez: biçim (enum içindeyse) + başlık yalnız başlığın kendisi
// denetlendiyse ve geçtiyse (kök düzey hata — tür/boyut — başlığı denetlemeden durur). kodlar: tekilleştirilmiş ihlal kodları (≤ 8; insan
// dili istemcide). Doğrusal, LLM yok.
export const DENETIM_KOD_MAX = 8;
const BASLIK_GIZLEMEZ = Object.freeze([...PRO_KALITE_KOD, ...PRO_ISTEK_KOD]);
export function denetimOzeti(proje, denetim) {
  const h = Array.isArray(denetim?.hatalar) ? denetim.hatalar.filter(nesne) : [];
  const kodlar = [...new Set(h.map(x => x.kod).filter(k => typeof k === "string" && k))].slice(0, DENETIM_KOD_MAX);
  if (!nesne(proje)) return { proje: null, kodlar };
  // vpux213 (inceleme): burç ızgarasında başlıktaki burç işareti, kural öteki hatalar yüzünden koşmamış olsa da başlığı düşürür (liste ile eş)
  // vpux39: kalite kodları (kanca_giris, baslik_uzun, konu_kopuk …) başlığı gizlemez — metin güvenliğinden geçmiş başlıktır ve Projeler listesi
  // (proBaslikGecer, yalnız metin güvenliği) ile /pro/is birebir kalır
  // vpux41: istek uyumu kodu (baslik_vaat) da başlığı gizlemez (aynı gerekçe: başlık metin güvenliğinden geçti)
  const baslik = typeof proje.baslik === "string" && !h.some(x => !BASLIK_GIZLEMEZ.includes(x.kod) && (x.yol === "" || x.yol === "baslik"))
    && !burcBaslikIsaret(proje.bicim, proje.baslik)
    ? proje.baslik : "";
  return { proje: { baslik, bicim: PRO_BICIM.includes(proje.bicim) ? proje.bicim : null }, kodlar };
}
// TASLAK_SET CASE'inin JS karşılığı: iş ücretsiz deneme hakkı alabilir mi (ücretsiz denemenin kendisi değil)
export function ilkIsMi(is) {
  if (!is?.kaynak_is) return true;
  try { return JSON.parse(is.girdi)?.revize?.kaynak === is.kaynak_is; } catch { return false; }
}

// vpux211: iş girdisine göre proje denetimi (oto işinde açılışta saklanan izinli listeyle; listesiz eski işte bugünkü ayarla). /pro/is
// (aivideo-pro-is.js) ve denetim taslağının ücretsiz tekrarı aynı kuralı kullanır. Doğrusal, LLM yok.
// vpux219: marka = girdi.marka_sesi açık işte hesabın bugünkü marka sesi (markaGirdi); yasak kelimeler aynı kuralla denetlenir.
// vpux32b: kanca adayları açılışta girdiyle saklanan listedir (girdi.kanca_aday); listesiz eski işte kanca_tur yalnız kimlik olarak denetlenir.
// vpux32c: rakam kuralı istem + revize notu + projede saklanan kaynakların (proje.kaynaklar, sunucunun yazdığı) sayılarıyla yeniden kurulur;
// yönetmen denetimiyle aynı sonuç (kaynakKur kullanılan olgunun bütün sayılarını tutar). Saklama istemi sildiyse (istem yok) kural yok.
export const rakamOpt = (g, olgular) => (typeof g?.istem === "string"
  ? { rakam: { istem: g.istem, not: typeof g.revize?.not === "string" ? g.revize.not : "", olgular: olgular || [], sure_sn: g.sure_sn } } : {});
// vpux39: kanca ve metin kalite kuralları yalnız girdi.kural ≥ PRO_KURAL_SURUM olan işte (yonetAc yeni işe yazar). Alansız eski iş kural almaz:
// kayıtlı projelerin /pro/is denetim kodları ve ücretsiz tekrarın onarım satırları değişmez. İstem saklamayla silindiyse konu_kopuk koşmaz.
// İnceleme 3: revize notu da gider (rakamOpt ile eş); konu_kopuk notun köklerini de sayar.
// vpux41: eşik PRO_KURAL_KALITE (2): kural 2 işleri vpux39 kurallarını korur. Kural ≥ PRO_KURAL_YAPI (3) işte başlık sadakati (vaat) ve girdinin yapısı da
// gider (baslik_vaat; yapı yoksa yalnız kök kuralı).
export const kaliteOpt = g => (Number(g?.kural) >= PRO_KURAL_KALITE ? { kalite: { istem: typeof g.istem === "string" ? g.istem : "",
  not: typeof g.revize?.not === "string" ? g.revize.not : "", ...(Number(g.kural) >= PRO_KURAL_YAPI && { vaat: true, yapi: yapiSuz(g.yapi) }) } } : {});
// vpux41: kullanıcının istediği yapı (girdi.yapi) yalnız kural ≥ PRO_KURAL_YAPI olan işte denetime gider (yapi_istek_disi)
export const yapiOpt = g => (Number(g?.kural) >= PRO_KURAL_YAPI && yapiSuz(g?.yapi) ? { yapi: g.yapi } : {});
export function isDenetle(proje, g, pro, marka = null) {
  const izinli = g?.bicim !== "oto" ? null : Array.isArray(g.oto_izinli) ? g.oto_izinli : proOtoIzinli(pro, g.sure_sn);
  return proDenetle(proje, { bicim: g?.bicim, dil: g?.dil, ...(izinli && { izinli, sure_sn: g.sure_sn }), ...(marka?.yasak.length && { yasak: marka.yasak }),
    ...(Array.isArray(g?.kanca_aday) && { kanca: g.kanca_aday }), ...rakamOpt(g, kaynakOlgu(proje)), ...kaliteOpt(g), ...yapiOpt(g) });
}

// ---- vpux211 (B2.3): yönetmen onarım turu ----
// İlk proje denetimden geçmezse yönetmen BİR KEZ daha çağrılır; ihlaller kullanıcı mesajında (proIstem onarim, sistem bloğu aynı).
// Rezerv REZ_ADIM (adim = 1: yalnız günlük havuz; günlük adede ve açık iş kilidine sayılmaz). İş başı video tavanı: ilk çağrının
// ölçülen tutarı + onarımın azami tahmini tavanı aşarsa onarım yapılmaz. Ölçüm ayrı özellikte (avpro_onarim; TAVAN_SQL 'avpro\_%' ile
// aynı havuza girer). Onarım çağrısı arızası işi arızaya düşürmez: ilk proje denetim taslağı olarak kalır (iadesiz, ücretsiz deneme hakkı),
// faturalanan kısım işin usd'sine eklenir. → null (yapılmadı) | { usd, r? } (r yoksa çağrı başarısız)
export const PRO_ONARIM_OZELLIK = "avpro_onarim";
async function onarimTuru(c, pro, o) {
  const { istem, model, effort, maxTokens, uid, isId, olc, usd0, ilerle } = o;
  const F = fiyatOf(model), tahmin = rezervTahmin(istem, maxTokens, F);
  if (usd0 + tahmin > videoTavanMusd(pro)) return null;
  const rez = await rezervAdim(c, pro, uid, rezervTahmin(istem, maxTokens)).catch(e => { if (noTable(e)) return { hata: true }; throw e; });
  if (rez.hata) return null;
  const olcO = { ...olc, ozellik: PRO_ONARIM_OZELLIK };
  let kalan = rez.musd;
  try {
    // onarım sürerken iş usd'si temkinli (ilk çağrı ölçülen + onarım azami tahmini); sonunda gerçek toplam yazılır. Bu yazım olmazsa
    // (inceleme) onarım yapılmaz: henüz çağrı yok, rezerv 0 ile kapanır, iş bugünkü gibi denetim taslağına düşer
    try { await c.db.prepare("UPDATE aivideo_pro_is SET usd = ? WHERE is_id = ?").bind(usd0 + tahmin, isId).run(); }
    catch (e) { console.log("avpro onarim usd", String(e?.message || e).slice(0, 80)); kalan = 0; return null; }
    if (typeof ilerle?.onarim === "function") ilerle.onarim();
    let r;
    try {
      r = await llmJsonAkis(c.env, c.io.fetch, { ...istem, schema: PRO_SEMA, maxTokens, model, effort, ilerle });
    } catch (e) {
      if (!(e instanceof LlmError)) throw e;
      kalan = 0;
      let fatura = 0;
      if (faturali(e)) {
        await kaydet(c.env, null, { ...olcO, model: e.model || model }, e.usage, e.ms, false);
        if (e.eksik) kalan = rez.musd - musdOf(e.usage);
        fatura = e.eksik ? tahmin : musdOf(e.usage, F);
      }
      return { usd: fatura };
    }
    await kaydet(c.env, null, { ...olcO, model: r.model, dusunme: r.dusunme }, r.usage, r.ms, true);
    kalan = 0;
    return { usd: musdOf(r.usage, fiyatOf(r.model)), r };
  } finally {
    await rezervKapat(c, rez.id, kalan).catch(e => console.log("avpro onarim rezerv", String(e?.message || e).slice(0, 80)));
  }
}

// Asıl iş: rezerv (tavan/kilit/adet) → iş kaydı → yönetmen çağrısı → ölçüm → denetim → (denetimden geçmezse bir onarım turu) → rezerv
// kapanışı → iş kaydı güncellemesi.
// Dönüş { durum, govde } (yanıt biçiminden bağımsız; JSON ve NDJSON paylaşır). kaydet ctx'siz çağrılır (beklenir): rezerv ancak gerçek
// ölçüm yazıldıktan sonra düşer. kaynak: ücretsiz yeniden denemede kaynak iş (girdi onun girdisidir; hak rezerv alındıktan sonra atomik düşer).
// Revize (g.revize = {kaynak, not}): ücretli yeni iş, kaynak_is = revize kaynağı; önceki proje + kullanıcı notu yönetmene ayrı veri bloğunda
// gider. Tavan, rezerv, tek açık iş ve günlük adet kuralları aynen geçerlidir. onceki: proYonetRoute'un sahip denetimiyle okuduğu proje.
// kaynakHata (vpux211): denetim taslağının ücretsiz tekrarında kaynak projenin denetim hataları; ilk çağrının kullanıcı mesajına gider.
// vpux35a (YOL vpux35a-3): gövde ikiye bölündü. yonetAc (HTTP'de: kapı sonrası istem, rezerv, deneme hakkı düşümü, iş satırı) ve yonetKos
// (HTTP'de ya da kuyruk tüketicisinde: LLM, ölçüm, denetim, onarım turu, rezerv kapanışı, iş güncellemesi). Kuyruk yolu kapalıyken yonet
// ikisini sırayla çağırır: D1 yazımları, istem ve yanıt bayt bayt eskisi (aivideo-pro-arka.test.mjs altın karşılaştırması).
// kancaHaric (vpux32b inceleme 1): ücretsiz tekrarda kaynak projenin kanca_tur'u; yeni adaylara girmez (ikinci deneme başka açı).
async function yonet(c, a, pro, g0, ilerle, kaynak = null, onceki = null, kaynakHata = null, kancaHaric = null, kabuk = null) {
  const ac = await yonetAc(c, a, pro, g0, kaynak, onceki, kaynakHata, kancaHaric, kabuk);
  return ac.yanit || yonetKos(c, a, pro, ac.ac, ilerle);
}

// yonetKos'un girdisi (ac) — HTTP'de yonetAc kurar, kuyrukta aivideo-pro-arka.js iş satırından yeniden kurar (aynı istem: girdi + kayıtlı
// tohum + izinli liste + marka sesi + revize önceki projesi + kaynak hataları). Saf; D1 yok.
// vpux32b: kanca = sunucunun kanca adayları (yonetAc'ta kancaAday ya da revizede kaynağın listesi; kuyrukta iş satırındaki girdi.kanca_aday)
// vpux32c: revize önceki projesinin kaynakları (URL'li, sunucunun alanı) proje verisinde yönetmene gitmez; kaynakHata ac'de saklanır (araştırma
// olguları gelince yonetKos istemi aynı hatalarla yeniden kurar). İnceleme 6: revizede önceki kaynaklar (oncekiOlgu) <arastirma> veri
// bloğunda URL'siz gider ve denetimde kaynak sayılır; araştırma bu sefer gelmese de (önbellek süresi, tavan, zaman aşımı, bayrak) önceki
// metindeki kaynaklı rakam uydurma sayılmaz ve kullanıldıysa kaynaklar'da kalır.
export const oncekiTemiz = p => { if (!nesne(p) || !("kaynaklar" in p)) return p; const { kaynaklar: _k, ...q } = p; return q; };
export function yonetIstem(pro, g, { tohum, izinli = null, marka = null, onceki = null, kaynakHata = null, kanca = null }) {
  const { model, effort } = elestiriModel(pro);
  const maxTokens = PRO_VARSAYILAN.max_tokens, F = fiyatOf(model);
  // vpux219 (GX4.1): marka sesi açıksa ton + yasak kelimeler yalnız kullanıcı mesajında (<marka_sesi>); yasak kelimeler denetimde (onarım dahil)
  const oncekiOlgu = g.revize ? kaynakOlguTam(onceki) : [];
  const istemGir = { ...g, tohum, izinli, marka, kanca, ...(g.revize && { revize: { onceki: oncekiTemiz(onceki) || null, not: g.revize.not } }),
    ...(oncekiOlgu.length && { arastirma: oncekiOlgu }) };
  const istem = proIstem({ ...istemGir, onarim: kaynakHata });
  return { g, tohum, izinli, marka, kanca, istemGir, istem, model, effort, maxTokens, F, kaynakHata, oncekiOlgu };
}

// vpux41: Otomatik'te yapı tanındıysa ve bekçi varsayılanı döndürdüyse (güçlü oyun işareti yok: liste yalnız konu ve sohbetten oluşuyor) liste
// ["konu"] olur — istenen anlatı konu biçiminin alt kurgusudur. POV'da sohbet kalır (ben dili yazışma da olabilir). Oyun içeren liste değişmez.
// İnceleme (doğruluk O3): yalnız "an" düzenli anlatı yapıları daraltır (gün akışı, hikâye, öncesi-sonrası, perde arkası). Madde yapıları (liste, adım,
// karşılaştırma, mit) sohbeti korur: "DM ile müşteri bulmanın 5 yolu" yazışma ekranıyla da anlatılabilir; konu seçilirse yapı yine bağlar.
export function otoYapiDaralt(izinli, yapi) {
  if (!Array.isArray(izinli) || !yapiSuz(yapi) || yapi === "pov" || YAPI_KURAL[yapi].duzen !== "an" || !izinli.includes("konu")
    || !izinli.every(b => b === "konu" || b === "sohbet")) return izinli;
  return ["konu"];
}
// → { ac } ya da { yanit: { durum, govde } } (rezerv/kilit/adet/deneme hakkı reddi; iş satırı yazılmadıysa rezerv burada kapanır)
export async function yonetAc(c, a, pro, g0, kaynak = null, onceki = null, kaynakHata = null, kancaHaric = null, kabuk = null) {
  // video3 F2: kabuk = istemcinin bildirdiği sahne kabuğu (body.kabuk); işin belgesi ve sahne verisi bu kayda göre seçilir (kabukSec)
  // tekrar girdisindeki eski liste ve kabuk sürümü taşınmaz; bu işin listesi ve kabuğu aşağıda yeniden yazılır
  // vpux216: kaynağın metin düzeltme kaydı (girdi.metin) yeni işe geçmez: yeni işin metni yönetmenden gelir
  // vpux32b: kanca adayları da taşınmaz — ücretsiz tekrar (kaynak) yeni tohumla yeni aday üretir; revize (revizeGirdi) kaynağın listesini taşır
  // vpux39: kural sürümü de taşınmaz; her yeni iş (ilk, ücretsiz tekrar, revize) bugünkü sürümü alır (kalite kuralları yeni işlerde)
  // vpux41: yapı da taşınmaz; her yeni iş (ilk, ücretsiz tekrar, revize) yapıyı yeniden çıkarır (yapiSec: revize notu > revizede önceki proje > istem)
  const { oto_izinli: _eskiIzin, kabuk: _eskiKabuk, metin: _eskiMetin, kanca_aday: eskiKanca, kural: _eskiKural, yapi: _eskiYapi, karikatur: _eskiKarikatur, ...g1 } = g0 || {};
  // vpux41: girdi.yapi D1'e yazılır; kuyruk (aivideo-pro-arka.js arkaIstem) aynı değeri ...g ile okur, yeniden üretmez. Acil kapama: yapi = null
  // (kullanıcı mesajı eskisi olur; yalnız sistem bloğu avp6 kalır)
  const yapi = yapiSec(g1, onceki);
  const g = { ...g1, kural: PRO_KURAL_SURUM, ...(yapi && { yapi }), ...(karikaturSec(g1) && { karikatur: true }) };   // video3 F3: karikatür isteği yapıdan bağımsız
  const tohum = tohumUret();
  // vpux32b: kanca aileleri kullanıcıya sorulmaz; sunucu istemden 3 aday çıkarır, yönetmen seçer, denetim kanca_tur ∈ aday ister
  // ücretsiz tekrarda kaynağın seçtiği aile (kancaHaric) yeni adaylara girmez. vpux41: yapı verilince yapıya uyan aileler çapa olur
  const kanca = (!kaynak && g.revize && kancaAdaySuz(eskiKanca)) || kancaAday(g.istem, tohum, g.dil, kaynak ? kancaHaric : null, yapi);
  // vpux23: revize notu kaynak proje olmadan da gider (kaynak denetimden geçmemiş taslaksa ya da projesi silindiyse yalnız istem + not)
  // vpux25 (N1.2): "oto"da izinli biçimler (beta yalnız pro.oto_beta ile, süreye göre süzülür) yalnız kullanıcı mesajında ve denetimde
  // vpux31b: liste istemin güçlü oyun işaretine göre daralır (aivideo-pro-oto.js; işaret yoksa ["konu","sohbet"], kart oyunu listede yok)
  const izinli = g.bicim === "oto" ? otoYapiDaralt(proOtoIzinliIstem(pro, g.sure_sn, g.istem), yapi) : null;
  const marka = await markaGirdi(c, a, g);
  const ac = yonetIstem(pro, g, { tohum, izinli, marka, onceki, kaynakHata, kanca });
  const uid = a.user.id, isId = isIdUret(), now = Date.now();
  const isKaynak = kaynak || g.revize?.kaynak || null;
  let rez;
  try { rez = await rezervAl(c, pro, uid, rezervTahmin(ac.istem, ac.maxTokens)); }
  catch (e) { if (noTable(e)) return { yanit: { durum: 503, govde: { ok: false, error: "migration_pending", charged: false } } }; throw e; }
  if (rez.hata) return { yanit: { durum: rez.hata[1], govde: { ok: false, error: rez.hata[0], charged: false } } };
  const tahmin = rezervTahmin(ac.istem, ac.maxTokens, ac.F);
  let kalan = rez.musd, acildi = false;   // beklenmeyen hata: rezerv tam kalır (temkinli)
  try {
    if (kaynak) {
      const h = await c.db.prepare("UPDATE aivideo_pro_is SET deneme_hak = 2 WHERE is_id = ? AND kullanici = ? AND deneme_hak = 1").bind(kaynak, uid).run();
      if (Number(h?.meta?.changes) !== 1) { kalan = 0; return { yanit: { durum: 409, govde: { ok: false, error: "deneme_yok", charged: false } } }; }
    }
    // vpux25 (inceleme): "oto" işinin izinli listesi girdiyle saklanır; /pro/is denetim kodlarını açılıştaki listeyle yeniden kurar.
    // vpux213 (Y6): işin çizildiği kabuk sürümü (kp1?v=2) girdiyle saklanır; Projeler eski işi yeniden çizmeden önce karşılaştırır
    await c.db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, usd, olusturma, girdi, tohum, kaynak_is)
      VALUES (?, ?, 'yonetmen', ?, ?, ?, ?, ?)`).bind(isId, uid, tahmin, now,
      JSON.stringify({ ...g, ...(izinli && { oto_izinli: izinli }), kanca_aday: kanca, kabuk: kabukSec(kabuk) }), tohum, isKaynak).run();
    acildi = true;
  } finally {
    if (!acildi) await rezervKapat(c, rez.id, kalan).catch(e => console.log("avpro rezerv", String(e?.message || e).slice(0, 80)));
  }
  return { ac: { ...ac, uid, isId, rez } };
}

// vpux32c (Berkay 25.12 D1): araştırma adımı yönetmenden ÖNCE (aivideo-pro-arastir.js; kapı, ön süzgeç, önbellek, günlük tavan ve havuz
// rezervi orada). Olgu gelirse istem aynı girdiyle + <arastirma> bloğuyla yeniden kurulur (sistem bloğu avp5 aynı). Araştırma beklemesi
// yönetmen kilidini yemesin diye ana rezervin bas'ı araştırmadan sonra yenilenir (onarım turu deseni) ve ilerle.tazele (kuyruk: adım kilidi)
// çağrılır. Araştırma maliyeti işin usd'sine (video tavanı) eklenir. o.arastirMs: HTTP 45 sn, kuyruk ARASTIR_KUYRUK_MS.
// Bayrak kapalıyken (pro.arastir yok) ya da süzgeç dışında yol, istem ve D1 yazımları önceki gibi (yalnız D2 notu ve rakam satırı/kuralı yeni).
async function arastirAdim(c, pro, ac, ilerle, ms) {
  const { g, izinli, uid } = ac;
  // vpux44 (ar2): yapı (girdi.yapi) araştırmaya ve önbellek anahtarına gider; yoksa null
  const ar = await proArastir(c, pro, { uid, istem: g.istem, dil: g.dil, bicim: g.bicim, izinli, yapi: g.yapi ?? null, zaman: ms, ilerle,
    tavanKalan: videoTavanMusd(pro) - rezervTahmin(ac.istem, ac.maxTokens, ac.F),
    rezerv: { al: musd => rezervAdim(c, pro, uid, musd), kapat: (id, kalan) => rezervKapat(c, id, kalan) } })
    .catch(e => { console.log("avpro arastir", String(e?.message || e).slice(0, 80)); return null; });
  if (!ar) return { olgular: [], musd: 0 };
  // araştırma yönetmen kilidinin süresini yemesin: rezerv açık kalır, bas yenilenir; kuyrukta adım kilidi de
  await c.db.prepare("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ? AND bitti = 0").bind(Date.now(), ac.rez.id).run()
    .catch(e => console.log("avpro arastir kilit", String(e?.message || e).slice(0, 80)));
  if (typeof ilerle?.tazele === "function") { try { await ilerle.tazele(); } catch {} }
  return { olgular: Array.isArray(ar.olgular) ? ar.olgular : [], musd: Number(ar.musd) || 0 };
}
// Saklanan projeye sunucu ekleri: D2 notu açıklamanın sonunda (finans/sağlık/hukuk işareti), kullanılan araştırma olguları kaynaklar'da.
// Proje VERI_MAX (16 KB) içinde kalır: sığmazsa kaynaklar sondan düşer. Olgu yoksa alan yazılmaz (proje önceki gibi).
const boyU8 = v => new TextEncoder().encode(JSON.stringify(v)).length;
export function projeEk(proje, g, olgular) {
  const not = uyariNotu(g?.istem, g?.dil);
  let p = not && typeof proje.aciklama === "string" ? { ...proje, aciklama: aciklamaNotEkle(proje.aciklama, not.metin, PRO_SINIR.ACIKLAMA_MAX) } : proje;
  const k = kaynakKur(p, olgular);
  if (k.length) {
    p = { ...p, kaynaklar: k };
    while (p.kaynaklar.length && boyU8(p) > PRO_SINIR.VERI_MAX) p = { ...p, kaynaklar: p.kaynaklar.slice(0, -1) };
    if (!p.kaynaklar.length) { const { kaynaklar: _k, ...q } = p; p = q; }
  }
  return p;
}

// ac: yonetAc'ın (ya da kuyrukta aivideo-pro-arka.js'in) kurduğu nesne. Rezerv her yolda burada (finally) kapanır.
export async function yonetKos(c, a, pro, ac, ilerle, o = {}) {
  const { g, tohum, izinli, marka, kanca, istemGir, model, effort, maxTokens, F, uid, isId, rez } = ac;
  const oncekiOlgu = Array.isArray(ac.oncekiOlgu) ? ac.oncekiOlgu : [];
  const olc = { ozellik: PRO_OZELLIK, kullanici: uid, site: siteOf(c.origin) };
  let istem = ac.istem;
  let kalan = rez.musd;   // beklenmeyen hata: rezerv tam kalır (temkinli)
  let r, proje, denetim, usd, onarim = 0, ar = { olgular: [], musd: 0 };
  try {
    ar = await arastirAdim(c, pro, ac, ilerle, o.arastirMs ?? ARASTIR_HTTP_MS);
    if (ar.olgular.length) istem = proIstem({ ...istemGir, arastirma: olguBirlestir(oncekiOlgu, ar.olgular), onarim: ac.kaynakHata ?? null });
  } catch (e) { console.log("avpro arastir", String(e?.message || e).slice(0, 80)); }
  const tahmin = rezervTahmin(istem, maxTokens, F);
  const olgular = olguBirlestir(oncekiOlgu, ar.olgular);   // revize: önceki kaynaklar önce (önceki metin onları kullanıyor), sonra yeni olgular
  const istemGirA = olgular.length ? { ...istemGir, arastirma: olgular } : istemGir;
  const denetle = p => proDenetle(p, { bicim: g.bicim, dil: g.dil, ...(izinli && { izinli, sure_sn: g.sure_sn }), ...(marka?.yasak.length && { yasak: marka.yasak }), kanca,
    ...rakamOpt(g, olgular), ...kaliteOpt(g), ...yapiOpt(g) });
  try {
    try {
      r = await llmJsonAkis(c.env, c.io.fetch, { ...istem, schema: PRO_SEMA, maxTokens, model, effort, ilerle });
    } catch (e) {
      if (!(e instanceof LlmError)) throw e;
      kalan = 0;
      let fatura = 0;
      if (faturali(e)) {
        await kaydet(c.env, null, { ...olc, model: e.model || model }, e.usage, e.ms, false);
        // yarıda kalan akış: kaydedilen kısmi tahmin ile rezerv arasındaki fark gün boyu sayılır (toplam = azami tahmin)
        if (e.eksik) kalan = rez.musd - musdOf(e.usage);
        fatura = e.eksik ? tahmin : musdOf(e.usage, F);
      }
      const [kod, durum] = LLM_HATA(e);
      // yönetmen arızası iş kaydına yazılır (usd = faturalanan) ve iade/inceleme açılır; yanıt biçimi değişmez
      await c.db.prepare("UPDATE aivideo_pro_is SET usd = ? WHERE is_id = ?").bind(fatura + ar.musd, isId).run();
      await arizaYaz(c, isId, uid, kod);
      return { durum, govde: { ok: false, error: kod, charged: false } };
    }
    await kaydet(c.env, null, { ...olc, model: r.model, dusunme: r.dusunme }, r.usage, r.ms, true);
    kalan = 0;
    proje = { ...r.obj, tohum };   // tohum sunucunun: model yanlış yazsa da üzerine yazılır
    denetim = denetle(proje);
    usd = musdOf(r.usage, fiyatOf(r.model)) + ar.musd;
    if (!denetim.ok) {
      // vpux211: onarım boyunca iş hâlâ yönetmen aşamasında: açık iş kilidi sürer (ilk rezerv tutarı 0'a iner — ölçüm llm_usage'da —
      // ama açık kalır, kilit penceresi onarım başından sayılır); rezerv aşağıdaki finally'de kapanır
      // (inceleme) bu yazım olmazsa onarım atlanır, ilk proje denetim taslağı olur (ölçüm yazıldı; rezerv finally'de 0 ile kapanır)
      const kilit = await c.db.prepare("UPDATE aivideo_pro_rezerv SET musd = 0, bas = ? WHERE id = ?").bind(Date.now(), rez.id).run()
        .then(() => true, e => { console.log("avpro onarim kilit", String(e?.message || e).slice(0, 80)); return false; });
      const on = kilit ? await onarimTuru(c, pro, { istem: proIstem({ ...istemGirA, onarim: denetim.hatalar }), model, effort, maxTokens, uid, isId,
        olc, usd0: usd, ilerle }) : null;
      if (on) {
        onarim = 1;
        usd += on.usd;
        if (on.r) { r = on.r; proje = { ...r.obj, tohum }; denetim = denetle(proje); }
      }
    }
  } finally {
    await rezervKapat(c, rez.id, kalan).catch(e => console.log("avpro rezerv", String(e?.message || e).slice(0, 80)));
  }
  // vpux32c: D2 notu + kaynaklar (denetimden sonra; sunucunun eki, model metni değişmez)
  proje = projeEk(proje, g, olgular);
  // denetimi geçmeyen proje sahne aşamasına geçmez: taslak (iadesiz) + ücretsiz deneme hakkı
  // vpux34: yazım yalnız iş hâlâ 'yonetmen'deyse (bayat yönetmen kapanışı ya da silme arada işi kapattıysa arıza/iade geri alınmaz;
  // rezerv koşulu sayesinde pratikte olmaz, savunma). Kapanmış işte yanıt arızanın kendisi: zaman aşımı
  const yaz = denetim.ok
    ? await c.db.prepare("UPDATE aivideo_pro_is SET usd = ?, proje = ?, durum = 'sahne' WHERE is_id = ? AND durum = 'yonetmen'").bind(usd, JSON.stringify(proje), isId).run()
    : await taslakYaz("denetim", set => c.db.prepare(`UPDATE aivideo_pro_is SET usd = ?, proje = ?, ${set} WHERE is_id = ? AND durum = 'yonetmen'`)
      .bind(usd, JSON.stringify(proje), Date.now(), isId).run());
  if (Number(yaz?.meta?.changes) !== 1) return { durum: 503, govde: { ok: false, error: "llm_timeout", charged: false } };
  const u = r.usage;
  return {
    durum: 200,
    govde: {
      // vpux23 (Y4): denetimden geçmeyen projenin metni istemciye gitmez (yalnız biçim + temiz başlık; ihlaller denetim.hatalar'da, metinsiz)
      ok: true, is_id: isId, sema: PRO_SEMA_SURUM, istem_surum: PRO_ISTEM_SURUM, proje: denetim.ok ? proje : denetimOzeti(proje, denetim).proje, denetim,
      // kullanim (teşhis): jetonlar dönen projenin çağrısınınki; onarım turu yapıldıysa onarim: 1 (iki çağrının toplamı llm_usage'da)
      kullanim: { model: r.model, effort, tok_in: u.input_tokens, tok_out: u.output_tokens, cache_read: u.cache_read_input_tokens,
        cache_w: u.cache_creation_input_tokens, dusunme: r.dusunme, ms: r.ms, ...(onarim && { onarim: 1 }) },
    },
  };
}

export function ndjson(c, is) {
  const { readable, writable } = new TransformStream();
  const w = writable.getWriter(), enc = new TextEncoder();
  const yaz = o => w.write(enc.encode(JSON.stringify(o) + "\n")).catch(() => {});
  let son = 0, onarim = false;
  // vpux211: onarım turu başlayınca hemen bir satır ve sonraki bütün canlı tutma satırları onarim: 1 taşır (istemci "Plan kurallara göre
  // düzeltiliyor" der; bir satır kaçsa da sonraki yakalar)
  const ilerle = d => { const n = Date.now(); if (n - son < BEKLE_ARALIK) return; son = n; yaz({ t: "bekle", kar: d.metinKar, dusunme_kar: d.dusunmeKar, ...(onarim && { onarim: 1 }) }); };
  ilerle.onarim = () => { onarim = true; son = Date.now(); yaz({ t: "bekle", kar: 0, dusunme_kar: 0, onarim: 1 }); };
  const p = (async () => {
    await yaz({ t: "bekle", kar: 0, dusunme_kar: 0 });
    let s;
    try { s = await is(ilerle); } catch (e) { console.log("avpro", e?.message?.slice(0, 120)); s = { durum: 500, govde: { ok: false, error: "server", charged: false } }; }
    await yaz({ t: s.govde.ok ? "son" : "hata", durum: s.durum, ...s.govde });
    try { await w.close(); } catch {}
  })();
  if (c.ctx?.waitUntil) c.ctx.waitUntil(p);
  return new Response(readable, {
    status: 200,
    headers: { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-store",
      ...(c.origin && { "access-control-allow-origin": c.origin, vary: "Origin" }) },
  });
}

// vpux35a: kuyruk mesajı { v, adim: "yonet", is_id, rez: { id, musd }, onarim? }. Kullanıcı metni ve proje mesaja girmez (tüketici iş
// satırından okur); onarim = denetim taslağının ücretsiz tekrarında kaynak projenin denetim hataları (yalnız kod/yol/sayı). Mesaj
// ARKA_MESAJ_MAX'ı aşarsa (kuyruk sınırı 128 KB) ya da send düşerse false → çağıran bugünkü yola döner.
export const ARKA_MESAJ_MAX = 64 * 1024;
// Yönetmen adımının sahiplik satırı aivideo_pro_adim (is_id, 0, 'yonet'): tüketici (aivideo-pro-arka.js) ve send hatasındaki HTTP yedeği
// aynı satırı INSERT OR IGNORE ile alır; kim önce alırsa LLM'i o çağırır (vpux35a inceleme 3). yazim sütunu kullanılmaz (tur yazım işareti).
export const ARKA_ADIM = "yonet";
export const ARKA_ADIM_AL = "INSERT OR IGNORE INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, NULL, 0, ?)";
export const arkaAdimSonuc = s => ({ durum: s.durum, ...(s.govde.ok ? {} : { error: s.govde.error }) });
export const arkaAdimBitir = (c, isId, sonuc) => c.db.prepare("UPDATE aivideo_pro_adim SET sonuc = ? WHERE is_id = ? AND tur_no = 0 AND adim = ? AND sonuc IS NULL")
  .bind(JSON.stringify(sonuc), isId, ARKA_ADIM).run();
// vpux35b (YOL vpux35b-1/2): o.sahne = istemci sahne aşamasını da kuyrukta bekliyor (gövdede arka_sahne: 1; eski ?v sekmesi göndermez,
// onun işi 35a'daki gibi yalnız yönetmen kuyrukta kalır: sahneleri tarayıcı yazar). Mesaj sahne: 1 taşır; tüketici yönetmen bitince her
// sahne için ayrı mesaj atar. Aynı anda ilk bekçi (ARKA_BEKCI_SN sonra; n: 1) gönderilir: yönetmen mesajının kopyasını taşır (kaybolursa bir
// kez yeniden kuyruğa koyabilsin). Bekçi gönderilemezse iş yine yürür (yalnız gözetimsiz); dönüş yalnız yönetmen mesajına bağlı.
export const ARKA_BEKCI_SN = 60;
export const arkaBekciMesaj = (isId, n, yonet = null) => ({ v: 1, adim: "bekci", is_id: isId, n, ...(yonet && { yonet }) });
export async function arkaGonder(env, ac, kaynakHata = null, o = {}) {
  const m = { v: 1, adim: "yonet", is_id: ac.isId, rez: { id: ac.rez.id, musd: ac.rez.musd }, ...(Array.isArray(kaynakHata) && kaynakHata.length && { onarim: kaynakHata }),
    ...(o.sahne === true && { sahne: 1 }) };
  let boy = 0;
  try { boy = JSON.stringify(m).length; } catch { return false; }
  if (boy > ARKA_MESAJ_MAX) return false;
  try { await env.AVPRO_Q.send(m); }
  catch (e) { console.log("avpro arka send", String(e?.message || e).slice(0, 80)); return false; }
  if (o.sahne === true) {
    try { await env.AVPRO_Q.send(arkaBekciMesaj(ac.isId, 1, m), { delaySeconds: ARKA_BEKCI_SN }); }
    catch (e) { console.log("avpro arka bekci send", String(e?.message || e).slice(0, 80)); }
  }
  return true;
}

export async function proYonetRoute(c) {
  const { body, origin, env } = c;
  if (!(await proGorunur(c))) return fail("not_found", 404, origin);
  const a = await account(c);
  if (!a) return fail("login_required", 401, origin);
  // e-posta kapısı: index.js GATED bu yolu içermez (paylaşılan dosya değişmesin); aynı koşul burada (platform.js emailUnverified)
  if (a.site === SMC_APP && a.user.email_verified === 0 && smtpReady(env)) return fail("email_unverified", 403, origin);
  // ücretsiz yeniden deneme: { tekrar: is_id } — aynı istem (kaynak işin girdisi), yeni tohum; hak kaynakta 1 ise
  // revize: { revize: is_id, not } — bitmiş/taslak işin projesi + kullanıcı notu ile ücretli yeni iş (aynı istem, bicim, dil, süre)
  let girdi, kaynak = null, onceki = null, kaynakHata = null, kancaHaric = null;
  if (nesne(body) && "revize" in body) {
    const r = await revizeGirdi(c, a, body);
    if (r.hata) return fail(r.hata[0], r.hata[1], origin, r.hata[2]);
    ({ girdi, onceki } = r);
  } else if (body && typeof body === "object" && "tekrar" in body) {
    if (typeof body.tekrar !== "string" || !IS_ID_RE.test(body.tekrar)) return fail("bad_input", 400, origin, { field: "tekrar" });
    let k;
    // SELECT *: vpux25 biçim kilidi proje + taslak_neden'i de okur (0048 öncesi şemada taslak_neden sütunu yoksa sorgu yine çalışır)
    try { k = await c.db.prepare(SAHIP_SQL).bind(body.tekrar, a.user.id).first(); }
    catch (e) { if (noTable(e)) return fail("migration_pending", 503, origin); throw e; }
    if (!k) return fail("not_found", 404, origin);
    if (Number(k.deneme_hak) !== 1) return fail("deneme_yok", 409, origin);
    try { girdi = JSON.parse(k.girdi); } catch { return fail("server", 500, origin); }
    // vpux22: 30 günlük saklama istemi sildiyse (generate.js PRO_SAKLAMA) aynı istemle deneme yapılamaz
    if (typeof girdi?.istem !== "string") return fail("deneme_yok", 409, origin);
    kaynak = body.tekrar;
    // vpux211 (B2.3): denetim taslağının ücretsiz tekrarı kaynak projenin denetim hatalarını ilk çağrıda taşır (onarım turuyla aynı blok;
    // kodlar kayıtlı projeden, kaynak işin girdisi ve izinli listesiyle yeniden hesaplanır — ek LLM yok)
    // vpux32b (inceleme 3): kanca_aday_disi taşınmaz — tekrar yeni tohumla yeni aday listesi alır, eski listenin "izin"i yeni satırla çelişirdi
    if (denetimTaslagiMi(k)) { const p = projeJson(k); if (p) kaynakHata = isDenetle(p, girdi, proAyar(env), await markaGirdi(c, a, girdi)).hatalar.filter(h => h.kod !== "kanca_aday_disi"); }
    // vpux32b (inceleme 1, §5-17): kaynak projenin kanca ailesi yeni adaylardan çıkar → ikinci deneme gerçekten başka bir açı dener
    { const kt = projeJson(k)?.kanca_tur; if (typeof kt === "string") kancaHaric = kt; }
    // vpux25 (N1.2 c): "oto" girdisi kaynak işin (denetimden geçmiş) proje biçiminde kilitlenir; değişmezse girdi bayt bayt aynı kalır
    girdi = bicimKilit(girdi, denetimTaslagiMi(k) ? null : projeJson(k));
    // revize işinin ücretsiz denemesi: aynı revize (önceki proje + not) yeniden okunur; kaynak proje artık yoksa (ya da denetimden
    // geçmemiş taslaksa) yalnız istem + not gider (vpux23)
    if (girdi?.revize?.kaynak) onceki = await oncekiProje(c, a.user.id, girdi.revize.kaynak);
  } else {
    const g = proGovde(body);
    if (g.hata) return fail(g.hata[0], g.hata[1], origin, g.hata[2]);
    girdi = g.girdi;
  }
  const pro = proAyar(env);
  // vpux35a (YOL vpux35a-3): arka yol yalnız üç şart birlikteyse — istemci arka: 1 gönderdi, kuyruk bağlaması var, pro.arka bu kullanıcıya
  // açık. Rezerv, deneme hakkı ve iş satırı burada (HTTP) yazılır; yönetmen çağrısı tüketicide. send düşerse (günlük işlem sınırı, bağlama
  // hatası) aynı istekte bugünkü yol: akis ise NDJSON, değilse JSON. Şartlardan biri yoksa aşağıdaki yol bayt bayt eskisi.
  // inceleme 3: send hata verse de mesaj kuyruğa girmiş olabilir (belirsiz hata, ör. zaman aşımı). Yedek yol LLM'den önce yönetmen adımını
  // aynı satırla sahiplenir: tüketici önce aldıysa yanıt yine kuyrukta (ikinci yönetmen çağrısı ve ikinci ücret yok); burada alındıysa
  // tüketici adımı sürüyor görür, 310 sn sonra kayıtlı sonucu (ya da işin 'yonetmen' dışına geçtiğini) bulup bırakır.
  if (body.arka === 1 && typeof env.AVPRO_Q?.send === "function" && await arkaAcik(c, pro, a.user.id)) {
    const ac = await yonetAc(c, a, pro, girdi, kaynak, onceki, kaynakHata, kancaHaric, body.kabuk);
    if (ac.yanit) return json(ac.yanit.govde, ac.yanit.durum, origin);
    const kuyrukta = () => json({ ok: true, is_id: ac.ac.isId, kuyrukta: true, charged: false }, 202, origin);
    // vpux35b: arka_sahne: 1 = yeni istemci sahne aşamasını da /pro/is'ten yoklar (sahneler kuyrukta); yoksa 35a yolu (yalnız yönetmen)
    if (await arkaGonder(env, ac.ac, kaynakHata, { sahne: body.arka_sahne === 1 })) return kuyrukta();
    const al = await c.db.prepare(ARKA_ADIM_AL).bind(ac.ac.isId, ARKA_ADIM, Date.now()).run()
      .then(r => Number(r?.meta?.changes) === 1, e => { console.log("avpro arka adim", String(e?.message || e).slice(0, 80)); return true; });
    if (!al) return kuyrukta();
    const kos = async ilerle => {
      const s = await yonetKos(c, a, pro, ac.ac, ilerle);
      await arkaAdimBitir(c, ac.ac.isId, arkaAdimSonuc(s)).catch(e => console.log("avpro arka adim", String(e?.message || e).slice(0, 80)));
      return s;
    };
    if (body.akis === true) return ndjson(c, kos);
    const s = await kos();
    return json(s.govde, s.durum, origin);
  }
  if (body.akis === true) return ndjson(c, ilerle => yonet(c, a, pro, girdi, ilerle, kaynak, onceki, kaynakHata, kancaHaric, body.kabuk));
  const s = await yonet(c, a, pro, girdi, undefined, kaynak, onceki, kaynakHata, kancaHaric, body.kabuk);
  return json(s.govde, s.durum, origin);
}

// ---- revize (F19-8) ----
export const REVIZE_NOT_MAX = 500, REVIZE_NOT_MIN = 3;
// Kullanıcı notu: NFC + kırpma; üst sınır ham metinde (kod noktası), alt sınır temizlenmiş metinde (istemTemizle) → { not } | { hata }
export function notDenetle(not, { bos = false } = {}) {
  if (not === undefined || not === null) return bos ? { not: "" } : { hata: ["bad_input", 400, { field: "not", min: REVIZE_NOT_MIN, max: REVIZE_NOT_MAX }] };
  if (typeof not !== "string") return { hata: ["bad_input", 400, { field: "not" }] };
  const n = not.normalize("NFC").trim();
  if ([...n].length > REVIZE_NOT_MAX) return { hata: ["bad_input", 400, { field: "not", min: REVIZE_NOT_MIN, max: REVIZE_NOT_MAX }] };
  const temiz = [...istemTemizle(n).replace(/&(?:amp|lt|gt);/g, "x")].length;
  if (bos && temiz === 0) return { not: "" };
  if (temiz < REVIZE_NOT_MIN) return { hata: ["bad_input", 400, { field: "not", min: REVIZE_NOT_MIN, max: REVIZE_NOT_MAX }] };
  return { not: n };
}
// vpux23 (Y4): denetimden geçmemiş taslağın projesi önceki proje olarak yönetmene gitmez (null → yalnız istem + not).
// SELECT *: 0048 öncesi şemada taslak_neden sütunu yoksa sorgu yine çalışır.
export const denetimTaslagiMi = is => is?.durum === "taslak" && is?.taslak_neden === "denetim";
export const projeJson = k => { try { const p = k?.proje ? JSON.parse(k.proje) : null; return nesne(p) ? p : null; } catch { return null; } };
export async function oncekiProje(c, uid, isId) {
  const k = await c.db.prepare(SAHIP_SQL).bind(isId, uid).first().catch(() => null);
  return denetimTaslagiMi(k) ? null : projeJson(k);
}
// → { girdi, onceki } | { hata }. Sahibi olmayan ya da bulunmayan iş 404; bitmemiş ya da projesiz iş 409 durum.
async function revizeGirdi(c, a, body) {
  if (typeof body.revize !== "string" || !IS_ID_RE.test(body.revize)) return { hata: ["bad_input", 400, { field: "revize" }] };
  const nd = notDenetle(body.not);
  if (nd.hata) return nd;
  let k;
  try { k = await c.db.prepare(SAHIP_SQL).bind(body.revize, a.user.id).first(); }
  catch (e) { if (noTable(e)) return { hata: ["migration_pending", 503] }; throw e; }
  if (!k) return { hata: ["not_found", 404] };
  if ((k.durum !== "bitti" && k.durum !== "taslak") || !k.proje) return { hata: ["durum", 409] };
  let eski, onceki;
  try { eski = JSON.parse(k.girdi); onceki = JSON.parse(k.proje); } catch { return { hata: ["server", 500] }; }
  if (!nesne(eski) || !nesne(onceki)) return { hata: ["server", 500] };
  const kaynakProje = denetimTaslagiMi(k) ? null : onceki;
  // vpux25 (N1.2 c): "oto" ile yapılmış videonun revizesi aynı biçimde kalır (denetim taslağında oto kalır, izinli listeyle seçilir)
  const { istem, bicim, dil, sure_sn } = bicimKilit(eski, kaynakProje);
  // vpux220: kaynak işin netleştirme cevapları revizeye geçer (aynı istek; kayıtlı değer yeniden süzülür, geçersizse düşer)
  const niyet = eski.niyet != null ? niyetCevapSuz(eski.niyet) : null;
  // vpux219: kaynak işin marka sesi bayrağı revizeye geçer (profil yine hesaptan okunur)
  // vpux32b: revize kaynağın kanca adaylarını kullanır (aynı video, aynı açılar; kayıtlı liste yeniden süzülür, geçersizse yönet yenisini üretir)
  const kanca = kancaAdaySuz(eski.kanca_aday);
  return { girdi: { istem, bicim, dil, sure_sn, ...(niyet?.cevaplar.length && { niyet }), ...(eski.marka_sesi === true && { marka_sesi: true }), ...(kanca && { kanca_aday: kanca }),
    revize: { kaynak: body.revize, not: nd.not } }, onceki: kaynakProje };
}
