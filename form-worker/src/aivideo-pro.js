// AI Video Pro (F19-3) — yönetmen ucu POST /gen/aivideo/pro/yonet. Plan: ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.1 b, §2.2 b/f, §2.4.
// Bu aşamada proje/iş kaydı yaratmaz (iş/tur tablosu F19-5'te): istem → Opus 5.5 yönetmen (akışlı, aivideo-pro-istem.js) →
// pro1 proje JSON'u → deterministik denetim (aivideo-pro-sema.js) → yanıt. Yazılanlar: llm_usage ölçümü (özellik avpro_yonet) ve
// harcama rezervi (aivideo_pro_rezerv, göç 0046).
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
import { aivideoGorunur, yonetimMi } from "./aivideo.js";
import { llmJsonAkis, LlmError } from "./llm.js";
import { kaydet, faturali, siteOf } from "./llm-usage.js";
import { smtpReady } from "./smtp.js";
import { AIVIDEO_MODELLER } from "./platform.js";
import { PRO_BICIM, PRO_SEMA, PRO_SEMA_SURUM, proDenetle } from "./aivideo-pro-sema.js";
import { proIstem, istemTemizle, PRO_ISTEM_MIN, PRO_ISTEM_MAX, PRO_SURE_SN, PRO_ISTEM_SURUM } from "./aivideo-pro-istem.js";

export const PRO_OZELLIK = "avpro_yonet";
export const PRO_VARSAYILAN = Object.freeze({ model: "claude-opus-5-5", effort: "medium", tavan_usd: 20, max_tokens: 16000, gunluk: 10 });
const EFFORT = ["low", "medium", "high"];
// µUSD/token = USD/MTok. llm_price satırı yoksa kullanılır (Opus 5.5: 4 / 20; önbellek okuma 0,1×, yazma 5 dk 1,25×, 1 sa 2×)
export const YEDEK_FIYAT = Object.freeze({ in: 4, out: 20, cr: 0.2, cw5: 5, cw1h: 8 });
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

// ---- günlük Pro havuzu ----
const TAVAN_SQL = `SELECT SUM(l.tok_in * COALESCE(p.in_per_m, ?) + l.tok_out * COALESCE(p.out_per_m, ?) + l.cache_read * COALESCE(p.cr_per_m, ?)
    + l.cache_w5m * COALESCE(p.cw5_per_m, ?) + l.cache_w1h * COALESCE(p.cw1h_per_m, ?)) AS musd
  FROM llm_usage l LEFT JOIN llm_price p ON p.model = l.model
    AND p.gecerli_gun = (SELECT MAX(q.gecerli_gun) FROM llm_price q WHERE q.model = l.model AND q.gecerli_gun <= l.day)
  WHERE l.day = ? AND l.feature LIKE 'avpro\\_%' ESCAPE '\\'`;
const gun = (now = Date.now()) => new Date(now + 3 * 3600e3).toISOString().slice(0, 10);
const sayiAyar = (v, d) => { const n = Number(v); return v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : d; };

const FIYAT_BIND = () => { const F = YEDEK_FIYAT; return [F.in, F.out, F.cr, F.cw5, F.cw1h]; };
const REZ_TOPLAM = "SELECT SUM(musd) FROM aivideo_pro_rezerv WHERE day = ?";

// Günlük Pro havuzu durumu (ölçülen + açık/kalan rezervler). Bilgi amaçlı; asıl kapı rezervAl'daki tek deyim.
export async function proTavan(c, pro) {
  const tavan = sayiAyar(pro?.tavan_usd, PRO_VARSAYILAN.tavan_usd);
  const g = gun();
  const r = await c.db.prepare(`SELECT COALESCE((${TAVAN_SQL}), 0) + COALESCE((${REZ_TOPLAM}), 0) AS musd`).bind(...FIYAT_BIND(), g, g).first() || {};
  const usd = (Number(r.musd) || 0) / 1e6;
  return { tavan, usd, dolu: usd >= tavan };
}

// usage (usageNorm biçimi) → µUSD, YEDEK_FIYAT ile (USD/MTok = µUSD/token)
export const musdOf = u => { const F = YEDEK_FIYAT; return Math.ceil((u?.input_tokens || 0) * F.in + (u?.output_tokens || 0) * F.out
  + (u?.cache_read_input_tokens || 0) * F.cr + (u?.cache_w5m || 0) * F.cw5 + (u?.cache_w1h || 0) * F.cw1h); };
// Azami maliyet: girdinin tamamı önbelleğe yazılır (5 dk, 1,25×) varsayımı, ≈2 karakter/token (temkinli) + max_tokens'ın tamamı çıktı.
export const rezervTahmin = (istem, maxTokens) => Math.ceil(Math.ceil(JSON.stringify(istem).length / 2) * YEDEK_FIYAT.cw5 + maxTokens * YEDEK_FIYAT.out);

const REZ_AL = `INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti) SELECT ?, ?, ?, ?, 0
  WHERE NOT EXISTS (SELECT 1 FROM aivideo_pro_rezerv WHERE user_id = ? AND bitti = 0 AND bas > ?)
    AND (SELECT COUNT(*) FROM aivideo_pro_rezerv WHERE user_id = ? AND day = ?) < ?
    AND COALESCE((${TAVAN_SQL}), 0) + COALESCE((${REZ_TOPLAM}), 0) + ? <= ?`;
const REZ_NEDEN = `SELECT (SELECT COUNT(*) FROM aivideo_pro_rezerv WHERE user_id = ? AND bitti = 0 AND bas > ?) AS acik,
  (SELECT COUNT(*) FROM aivideo_pro_rezerv WHERE user_id = ? AND day = ?) AS adet`;

// → { id, musd } ya da { hata: [kod, durum] }. Tablo yoksa "no such table" fırlar (çağıran migration_pending).
export async function rezervAl(c, pro, uid, musd, now = Date.now()) {
  const tavan = Math.floor(sayiAyar(pro?.tavan_usd, PRO_VARSAYILAN.tavan_usd) * 1e6);
  const gunluk = Math.floor(sayiAyar(pro?.gunluk, PRO_VARSAYILAN.gunluk));
  const g = gun(now), esik = now - PRO_KILIT_MS;
  const r = await c.db.prepare(REZ_AL).bind(uid, g, now, musd, uid, esik, uid, g, gunluk, ...FIYAT_BIND(), g, g, musd, tavan).run();
  if (Number(r?.meta?.changes) === 1) return { id: Number(r.meta.last_row_id), musd };
  const n = await c.db.prepare(REZ_NEDEN).bind(uid, esik, uid, g).first() || {};
  if (Number(n.acik) > 0) return { hata: ["pro_mesgul", 429] };
  if (Number(n.adet) >= gunluk) return { hata: ["pro_gunluk", 429] };
  return { hata: ["tavan", 503] };
}
// Rezervi kapatır; kalan = gün boyu sayılmaya devam edecek pay (tam ölçülen çağrıda 0)
export const rezervKapat = (c, id, kalan) => c.db.prepare("UPDATE aivideo_pro_rezerv SET bitti = 1, musd = ? WHERE id = ?").bind(Math.max(0, Math.ceil(kalan)), id).run();

const noTable = e => /no such (table|column)/i.test(String(e?.message || ""));
const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);
const LLM_HATA = e => e.kind === "busy" || e.kind === "limit" ? ["llm_busy", 503] : e.kind === "refusal" ? ["refused", 422]
  : e.why === "timeout" || e.why === "idle" ? ["llm_timeout", 503] : ["llm_fail", 502];

// Gövde denetimi → { girdi } ya da { hata: [kod, durum, ek] }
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
  return { girdi: { istem, bicim, dil, sure_sn } };
}

const tohumUret = () => crypto.getRandomValues(new Uint32Array(1))[0];

// Asıl iş: rezerv (tavan/kilit/adet) → yönetmen çağrısı → ölçüm → rezerv kapanışı → denetim. Dönüş { durum, govde } (yanıt biçiminden
// bağımsız; JSON ve NDJSON paylaşır). kaydet ctx'siz çağrılır (beklenir): rezerv ancak gerçek ölçüm yazıldıktan sonra düşer.
async function yonet(c, a, pro, g, ilerle) {
  const model = AIVIDEO_MODELLER.includes(pro.model) ? pro.model : PRO_VARSAYILAN.model;
  const effort = EFFORT.includes(pro.effort) ? pro.effort : PRO_VARSAYILAN.effort;
  const tohum = tohumUret(), maxTokens = PRO_VARSAYILAN.max_tokens;
  const istem = proIstem({ ...g, tohum });
  let rez;
  try { rez = await rezervAl(c, pro, a.user.id, rezervTahmin(istem, maxTokens)); }
  catch (e) { if (noTable(e)) return { durum: 503, govde: { ok: false, error: "migration_pending", charged: false } }; throw e; }
  if (rez.hata) return { durum: rez.hata[1], govde: { ok: false, error: rez.hata[0], charged: false } };
  const olc = { ozellik: PRO_OZELLIK, kullanici: a.user.id, site: siteOf(c.origin) };
  let kalan = rez.musd;   // beklenmeyen hata: rezerv tam kalır (temkinli)
  let r;
  try {
    try {
      r = await llmJsonAkis(c.env, c.io.fetch, { ...istem, schema: PRO_SEMA, maxTokens, model, effort, ilerle });
    } catch (e) {
      if (!(e instanceof LlmError)) throw e;
      kalan = 0;
      if (faturali(e)) {
        await kaydet(c.env, null, { ...olc, model: e.model || model }, e.usage, e.ms, false);
        // yarıda kalan akış: kaydedilen kısmi tahmin ile rezerv arasındaki fark gün boyu sayılır (toplam = azami tahmin)
        if (e.eksik) kalan = rez.musd - musdOf(e.usage);
      }
      const [kod, durum] = LLM_HATA(e);
      return { durum, govde: { ok: false, error: kod, charged: false } };
    }
    await kaydet(c.env, null, { ...olc, model: r.model, dusunme: r.dusunme }, r.usage, r.ms, true);
    kalan = 0;
  } finally {
    await rezervKapat(c, rez.id, kalan).catch(e => console.log("avpro rezerv", String(e?.message || e).slice(0, 80)));
  }
  const proje = { ...r.obj, tohum };   // tohum sunucunun: model yanlış yazsa da üzerine yazılır
  const denetim = proDenetle(proje, { bicim: g.bicim, dil: g.dil });
  const u = r.usage;
  return {
    durum: 200,
    govde: {
      ok: true, sema: PRO_SEMA_SURUM, istem_surum: PRO_ISTEM_SURUM, proje, denetim,
      kullanim: { model: r.model, effort, tok_in: u.input_tokens, tok_out: u.output_tokens, cache_read: u.cache_read_input_tokens,
        cache_w: u.cache_creation_input_tokens, dusunme: r.dusunme, ms: r.ms },
    },
  };
}

function ndjson(c, is) {
  const { readable, writable } = new TransformStream();
  const w = writable.getWriter(), enc = new TextEncoder();
  const yaz = o => w.write(enc.encode(JSON.stringify(o) + "\n")).catch(() => {});
  let son = 0;
  const ilerle = d => { const n = Date.now(); if (n - son < BEKLE_ARALIK) return; son = n; yaz({ t: "bekle", kar: d.metinKar, dusunme_kar: d.dusunmeKar }); };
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

export async function proYonetRoute(c) {
  const { body, origin, env } = c;
  if (!(await proGorunur(c))) return fail("not_found", 404, origin);
  const a = await account(c);
  if (!a) return fail("login_required", 401, origin);
  // e-posta kapısı: index.js GATED bu yolu içermez (paylaşılan dosya değişmesin); aynı koşul burada (platform.js emailUnverified)
  if (a.site === SMC_APP && a.user.email_verified === 0 && smtpReady(env)) return fail("email_unverified", 403, origin);
  const { hata, girdi } = proGovde(body);
  if (hata) return fail(hata[0], hata[1], origin, hata[2]);
  const pro = proAyar(env);
  if (body.akis === true) return ndjson(c, ilerle => yonet(c, a, pro, girdi, ilerle));
  const s = await yonet(c, a, pro, girdi);
  return json(s.govde, s.durum, origin);
}
