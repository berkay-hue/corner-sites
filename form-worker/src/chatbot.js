// Chatbot panel uçları (/gen/bot…) — sözleşme §7. Kural/doğrulama/sabitler chatbot-kural.js'te; bu dosya HTTP + D1 katmanı.
// Bu adımda: yönlendirici, bot CRUD (liste, oluştur, getir, güncelle, sil, anahtar yenile), kota nesnesi (§5.1), botCleanup (§3.1).
// Sonraki adımlar (test sohbeti, kanal/ig, konuşmalar, leadler, istatistik, widget) `botAlt()` içindeki switch'e eklenir.
import { bearerToken, platformSite, sessionUser } from "./platform.js";
import { siteConf } from "./sites.js";
import { genDay, sesResetAt, reserve, keyOf, ipPrefix, DECR } from "./generate.js";
import { llmJson, LlmError } from "./llm.js";
import { kaydet, faturali, siteOf } from "./llm-usage.js";
import { BOT_HIZ, botEslestir, botDil, metinAl, eylemButonlari, menuArtiEylem, temiz } from "./chatbot-kural.js";
import { BOT_BODY_MAX, SABLON, botLimits, botDizin, botDogrula } from "./chatbot-kural.js";
import { BOT_LIM, botAiSistem, botAiKullanici, aiKirp, BOT_AI_SCHEMA, botLead, botLeadBul, botInsanIstek } from "./chatbot-kural.js";
import { igOnizleme } from "./oauth.js";
import { smtpFrom, smtpReady, smtpSend } from "./smtp.js";
import { botIgWebhook, botKanalIg, igInsanGonder, igInsanToken, IG_PENCERE_MS } from "./chatbot-ig.js"; // §8 (döngüsel import: yalnız fonksiyon gövdelerinde kullanılır)

export * from "./chatbot-kural.js";

// ---------- zarf (§7.1) ----------
const HDR = origin => ({
  "content-type": "application/json", "cache-control": "no-store",
  ...(origin ? { "access-control-allow-origin": origin, vary: "Origin" } : {}),
});
export const botJson = (origin, status, obj) => new Response(JSON.stringify(obj), { status, headers: HDR(origin) });
export const botOk = (origin, data = {}) => botJson(origin, 200, { ok: true, ...data });
export const botFail = (origin, status, error, ek = {}) => botJson(origin, status, { ok: false, error, ...ek });

export const BOT_ID_RE = /^[1-9]\d{0,9}$/;
export const notReadyErr = e => /no such (table|column)/i.test(String(e?.message || e));

// generate.js readBody kopyası (dışa aktarılmıyor): content-length yok/aşım → 413, JSON nesnesi değil → 400 bad_json.
export async function botReadBody(req, max, origin) {
  const len = Number(req.headers.get("content-length"));
  if (!req.headers.has("content-length") || !Number.isFinite(len) || len > max) return { res: botFail(origin, 413, "too_large") };
  let text;
  try { text = await req.text(); } catch { return { res: botFail(origin, 400, "bad_json") }; }
  if (new TextEncoder().encode(text).length > max) return { res: botFail(origin, 413, "too_large") };
  let g;
  try { g = JSON.parse(text); } catch { return { res: botFail(origin, 400, "bad_json") }; }
  if (!g || typeof g !== "object" || Array.isArray(g)) return { res: botFail(origin, 400, "bad_json") };
  return { g };
}

// generate.js account() kopyası. io.rotaAcik(site) testte sites.js rota listesini atlamak için (INTEGRASYON eklenene kadar).
export async function botHesap(req, env, origin, io = {}) {
  const site = platformSite(env, origin);
  if (!site) return { res: botFail(origin, 403, "origin") };
  const acik = io.rotaAcik ? io.rotaAcik(site) : siteConf(site)?.routes?.includes("GET /gen/bot");
  if (!acik) return { res: botFail(origin, 404, "not_found") };
  const user = await sessionUser(env, bearerToken(req), site);
  if (!user) return { res: botFail(origin, 401, "login_required") };
  const limits = botLimits(user, io.now ?? Date.now());
  // users.plan NOT NULL DEFAULT 'basic' (0018): limits yalnız plan sütunu okunamazsa (göç uygulanmamış) null → not_ready doğru
  if (!limits) return { res: botFail(origin, 503, "not_ready") };
  return { user, limits, site };
}

// ---------- kota nesnesi (§5.1) ----------
export const botAy = (now = Date.now()) => "bot:" + genDay(now).slice(0, 7);
export const botKotaKeys = uid => ({ a: `a:u:${uid}`, h: `h:u:${uid}`, t: `t:u:${uid}` });

export async function botKota(env, user, limits, now = Date.now(), botSayisi) {
  const k = botKotaKeys(user.id);
  const { results = [] } = await env.DB.prepare("SELECT key, n FROM gen_usage WHERE day = ? AND key IN (?, ?, ?)")
    .bind(botAy(now), k.a, k.h, k.t).all();
  const n = key => Number(results.find(r => r.key === key)?.n) || 0;
  if (botSayisi === undefined) botSayisi = Number((await env.DB.prepare("SELECT COUNT(*) AS n FROM chatbots WHERE user_id = ?").bind(user.id).first())?.n) || 0;
  const parca = (limit, used) => ({ limit, used, kalan: Math.max(0, limit - used) });
  const ai = parca(limits.ai, n(k.a)), hazir = parca(limits.hazir, n(k.h));
  const uyari = ai.kalan === 0 || hazir.kalan === 0 ? "dolu"
    : ai.used >= 0.8 * ai.limit || hazir.used >= 0.8 * hazir.limit ? "az" : null;
  return {
    plan: limits.plan, ai, hazir, bot: { limit: limits.bot, used: botSayisi }, test: { used: n(k.t) },
    reset_at: sesResetAt(now), uyari, deneme_bitti: !!limits.deneme_bitti,
  };
}

// ---------- BotPanel (§7.2) ----------
const GORUNUM0 = Object.freeze({ renk: "#4f46e5", konum: "sag", baslik: "" });
export const botJsonAl = (s, yedek) => { try { const v = JSON.parse(s); return v ?? yedek; } catch { return yedek; } };

// IG durum bağlamı: bir kez okunur, her bota uygulanır.
export async function botIgBaglam(env, user) {
  if (env.BOT_IG_ENABLED !== "1" || !igOnizleme(env, user.id)) return { acik: false };
  const hesap = await env.DB.prepare(
    "SELECT handle, external_id FROM social_accounts WHERE user_id = ? AND platform = 'instagram' AND status = 'connected'"
  ).bind(user.id).first();
  let scope = null;
  if (hesap) scope = (await env.DB.prepare("SELECT scope FROM oauth_tokens WHERE user_id = ? AND platform = 'instagram'").bind(user.id).first())?.scope ?? null;
  const { results: aktifler = [] } = await env.DB.prepare("SELECT id, ad, ig_hesap FROM chatbots WHERE user_id = ? AND ig_aktif = 1").bind(user.id).all();
  return { acik: true, hesap, scope, aktifler };
}

export function botIgDurum(row, b) {
  if (!b?.acik) return { aktif: false, durum: "yakinda", hesap: null, baska_bot: null };
  const h = b.hesap;
  if (row.ig_aktif) return { aktif: true, durum: "aktif", hesap: h?.handle ?? null, baska_bot: null };
  if (!h) return { aktif: false, durum: "bagli_degil", hesap: null, baska_bot: null };
  if (b.scope && !String(b.scope).includes("instagram_business_manage_messages")) return { aktif: false, durum: "izin_yok", hesap: null, baska_bot: null };
  const baska = (b.aktifler || []).find(x => Number(x.id) !== Number(row.id) && (x.ig_hesap == null || x.ig_hesap === h.external_id));
  if (baska) return { aktif: false, durum: "baska_botta", hesap: null, baska_bot: { id: Number(baska.id), ad: baska.ad } };
  return { aktif: false, durum: "hazir", hesap: h.handle ?? null, baska_bot: null };
}

// liste: niyetler [] + ai.bilgi "" + niyet_sayisi; planDisi: plan sınırı dışında kalan bot (id sırasıyla ilk limits.bot dışı).
export function botPanel(row, { liste = false, ig, ozet, planDisi = false } = {}) {
  const niyetler = botJsonAl(row.niyetler, []);
  const o = {
    id: Number(row.id), ad: row.ad, mod: row.mod, aktif: !!row.aktif, dil: row.dil, surum: Number(row.surum),
    created_at: row.created_at, updated_at: row.updated_at,
    karsilama: row.karsilama, geri_donus: row.geri_donus, devir_mesaji: row.devir_mesaji, bulunamazsa: row.bulunamazsa,
    menu: botJsonAl(row.menu, []),
    niyetler: liste ? [] : niyetler,
    ai: { persona: row.persona, ton: Number(row.ton), bilgi: liste ? "" : row.bilgi },
    web: {
      aktif: !!row.web_aktif, anahtar: row.web_anahtar, alanlar: botJsonAl(row.web_alanlar, []),
      gorunum: { ...GORUNUM0, ...botJsonAl(row.web_gorunum, {}) },
    },
    ig: ig || botIgDurum(row, null),
    ozet: ozet || { okunmamis: 0, yeni_lead: 0 },
    plan_disi: !!planDisi,
  };
  // 0032 uygulanmadan sütun yok → alan da yok (panel bildirim kutusunu göstermez, kayıtta göndermez)
  if (row.bildirim_eposta !== undefined) o.bildirim_eposta = row.bildirim_eposta || "";
  // C20 (0057): salt okunur kurulum doğrulama — widget'ın sitede son görüldüğü an (UTC) + alan adı. Göç öncesi sütun yok → alan yok;
  // panel kayıtta bu alanları göndermez, gönderse de kayıt yolu tanımaz
  if (row.web_son_gorulme !== undefined) { o.web_son_gorulme = row.web_son_gorulme || null; o.web_son_alan = row.web_son_alan || null; }
  if (liste) o.niyet_sayisi = Array.isArray(niyetler) ? niyetler.length : 0;
  return o;
}

// Plan sınırı dışı mı: id sırasıyla ilk limits.bot bot içeride.
export async function botPlanDisi(env, user, limits, botId) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM chatbots WHERE user_id = ? AND id < ?").bind(user.id, botId).first();
  return (Number(r?.n) || 0) >= limits.bot;
}

// ---------- web anahtarı ----------
export function botAnahtar() {
  const b = crypto.getRandomValues(new Uint8Array(18));
  let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return "wk_" + btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
const anahtarCakisma = e => /UNIQUE/i.test(String(e?.message || e)) && /web_anahtar/i.test(String(e?.message || e));

// ---------- uçlar ----------
const BOT_SEC = "SELECT * FROM chatbots WHERE id = ? AND user_id = ?";

async function botListe(env, origin, h, now) {
  const { results: rows = [] } = await env.DB.prepare("SELECT * FROM chatbots WHERE user_id = ? ORDER BY id").bind(h.user.id).all();
  const { results: ok = [] } = await env.DB.prepare(
    "SELECT bot_id, SUM(okunmadi) AS n FROM bot_conversations WHERE bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) GROUP BY bot_id"
  ).bind(h.user.id).all();
  const { results: ld = [] } = await env.DB.prepare(
    "SELECT bot_id, COUNT(*) AS n FROM bot_leads WHERE durum = 'yeni' AND bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) GROUP BY bot_id"
  ).bind(h.user.id).all();
  // 0034 öncesi (durum/son_rol yok) → bekleyen 0; liste yine açılır
  const { results: bk = [] } = await env.DB.prepare(
    `SELECT bot_id, COUNT(*) AS n FROM bot_conversations c WHERE ${BEKLEYEN_SQL} AND bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) GROUP BY bot_id`
  ).bind(h.user.id).all().catch(e => { if (notReadyErr(e)) return {}; throw e; });
  // 0035 öncesi (puan yok) → puan_ort null, puanlanan 0; liste yine açılır
  const { results: pu = [] } = await env.DB.prepare(
    "SELECT bot_id, AVG(puan) AS o, COUNT(puan) AS n FROM bot_conversations WHERE puan IS NOT NULL AND bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) GROUP BY bot_id"
  ).bind(h.user.id).all().catch(e => { if (notReadyErr(e)) return {}; throw e; });
  const say = (arr, id) => Number(arr.find(r => Number(r.bot_id) === Number(id))?.n) || 0;
  const puanOrt = id => { const r = pu.find(x => Number(x.bot_id) === Number(id)); return r && Number(r.n) ? puanYuvarla(r.o) : null; };
  const igb = await botIgBaglam(env, h.user);
  const botlar = rows.map((r, i) => botPanel(r, {
    liste: true, ig: botIgDurum(r, igb), planDisi: i >= h.limits.bot,
    ozet: { okunmamis: say(ok, r.id), yeni_lead: say(ld, r.id), bekleyen: say(bk, r.id), puan_ort: puanOrt(r.id), puanlanan: say(pu, r.id) },
  }));
  return botOk(origin, { botlar, kota: await botKota(env, h.user, h.limits, now, rows.length), ig_acik: igb.acik });
}

async function botOlustur(req, env, origin, h, now) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.olustur, origin);
  if (res) return res;
  const v = botDogrula(g, { olustur: true });
  if (!v.ok) return botFail(origin, 400, "invalid", { alan: v.alan, neden: v.neden });
  if (h.limits.deneme_bitti) return botFail(origin, 403, "deneme_bitti");
  const say = Number((await env.DB.prepare("SELECT COUNT(*) AS n FROM chatbots WHERE user_id = ?").bind(h.user.id).first())?.n) || 0;
  if (say >= h.limits.bot) return botFail(origin, 403, "bot_limit", { limit: h.limits.bot });
  const d = v.deger;
  const sab = d.sablon === "genel" ? (SABLON[d.dil] || SABLON.tr) : { niyetler: [], menu: [] };
  const niyetler = sab.niyetler || [], menu = sab.menu || [];
  // sayım + ekleme tek koşullu deyim: eşzamanlı isteklerle plan sınırı aşılamaz (yukarıdaki sayım yalnız erken ret)
  const ekle = anahtar => env.DB.prepare(
    "INSERT INTO chatbots (user_id, ad, mod, dil, menu, niyetler, dizin, web_anahtar, web_gorunum) SELECT ?, ?, ?, ?, ?, ?, ?, ?, ? WHERE (SELECT COUNT(*) FROM chatbots WHERE user_id = ?) < ? RETURNING *"
  ).bind(h.user.id, d.ad, d.mod, d.dil, JSON.stringify(menu), JSON.stringify(niyetler), JSON.stringify(botDizin(niyetler)), anahtar, JSON.stringify(GORUNUM0), h.user.id, h.limits.bot).first();
  let row;
  try { row = await ekle(botAnahtar()); }
  catch (e) { if (!anahtarCakisma(e)) throw e; row = await ekle(botAnahtar()); }
  if (!row) return botFail(origin, 403, "bot_limit", { limit: h.limits.bot });
  const igb = await botIgBaglam(env, h.user);
  return botOk(origin, { bot: botPanel(row, { ig: botIgDurum(row, igb) }), kota: await botKota(env, h.user, h.limits, now) });
}

async function botGetir(env, origin, h, id, now) {
  const row = await env.DB.prepare(BOT_SEC).bind(id, h.user.id).first();
  if (!row) return botFail(origin, 404, "bulunamadi");
  const igb = await botIgBaglam(env, h.user);
  const planDisi = await botPlanDisi(env, h.user, h.limits, id);
  return botOk(origin, { bot: botPanel(row, { ig: botIgDurum(row, igb), planDisi }), kota: await botKota(env, h.user, h.limits, now) });
}

// gövde alanı → sütun(lar). Değer botDogrula'dan normalize gelir.
function botSetler(d, row) {
  const set = [], arg = [];
  const koy = (kol, val) => { set.push(`${kol} = ?`); arg.push(val); };
  for (const k of ["ad", "mod", "dil", "karsilama", "geri_donus", "devir_mesaji", "bulunamazsa", "bildirim_eposta"]) if (d[k] !== undefined) koy(k, d[k]);
  if (d.aktif !== undefined) koy("aktif", d.aktif ? 1 : 0);
  if (d.menu !== undefined) koy("menu", JSON.stringify(d.menu));
  if (d.niyetler !== undefined) { koy("niyetler", JSON.stringify(d.niyetler)); koy("dizin", JSON.stringify(botDizin(d.niyetler))); }
  if (d.ai) {
    if (d.ai.persona !== undefined) koy("persona", d.ai.persona);
    if (d.ai.ton !== undefined) koy("ton", d.ai.ton);
    if (d.ai.bilgi !== undefined) koy("bilgi", d.ai.bilgi);
  }
  if (d.web) {
    if (d.web.aktif !== undefined) koy("web_aktif", d.web.aktif ? 1 : 0);
    if (d.web.alanlar !== undefined) koy("web_alanlar", JSON.stringify(d.web.alanlar));
    if (d.web.gorunum !== undefined) koy("web_gorunum", JSON.stringify({ ...GORUNUM0, ...botJsonAl(row.web_gorunum, {}), ...d.web.gorunum }));
  }
  return { set, arg };
}

async function botGuncelle(req, env, origin, h, id) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.guncelle, origin);
  if (res) return res;
  const row = await env.DB.prepare(BOT_SEC).bind(id, h.user.id).first();
  if (!row) return botFail(origin, 404, "bulunamadi");
  const kayitliK = botJsonAl(row.niyetler, []).map(n => n?.k).filter(Boolean);
  const v = botDogrula(g, { kayitliK });
  if (!v.ok) return botFail(origin, 400, "invalid", { alan: v.alan, neden: v.neden });
  const d = v.deger;
  if (Number(d.surum) !== Number(row.surum)) return botFail(origin, 409, "cakisma", { surum: Number(row.surum) });
  // 0032 uygulanmadan gelen bildirim adresi yok sayılır (sütun yok; kaydın geri kalanı 503'e düşmesin)
  if (d.bildirim_eposta !== undefined && row.bildirim_eposta === undefined) delete d.bildirim_eposta;
  // web.aktif:true + alanlar gövdede yok → kayıtlı alanlar boş olmamalı (botDogrula bunu bilemez)
  if (d.web?.aktif === true && d.web.alanlar === undefined && !botJsonAl(row.web_alanlar, []).length)
    return botFail(origin, 400, "invalid", { alan: "web.alanlar", neden: "bos" });
  const { set, arg } = botSetler(d, row);
  // C20 inceleme: görülen alan adı yeni izinli listeden çıktıysa "Sitende görüldü" o alanı göstermeye devam etmesin — aynı UPDATE'te
  // sıfırlanır (ek yazım yok). 0057 öncesi sütun yok → dokunulmaz
  if (d.web?.alanlar !== undefined && row.web_son_alan && !botOriginIzinli("https://" + row.web_son_alan, d.web.alanlar))
    set.push("web_son_gorulme = NULL", "web_son_alan = NULL");
  const yeni = await env.DB.prepare(
    `UPDATE chatbots SET ${set.map(s => s + ", ").join("")}surum = surum + 1, updated_at = datetime('now') WHERE id = ? AND user_id = ? AND surum = ? RETURNING *`
  ).bind(...arg, id, h.user.id, Number(row.surum)).first();
  if (!yeni) {
    const s = await env.DB.prepare("SELECT surum FROM chatbots WHERE id = ? AND user_id = ?").bind(id, h.user.id).first();
    return s ? botFail(origin, 409, "cakisma", { surum: Number(s.surum) }) : botFail(origin, 404, "bulunamadi");
  }
  const igb = await botIgBaglam(env, h.user);
  const planDisi = await botPlanDisi(env, h.user, h.limits, id);
  return botOk(origin, { bot: botPanel(yeni, { ig: botIgDurum(yeni, igb), planDisi }) });
}

async function botSil(req, env, origin, h, id) {
  const { res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  const row = await env.DB.prepare("SELECT id FROM chatbots WHERE id = ? AND user_id = ?").bind(id, h.user.id).first();
  if (!row) return botFail(origin, 404, "bulunamadi");
  // FK CASCADE'e güvenmeden çocukları da sil (aynı sahiplik koşuluyla).
  const sahip = "bot_id IN (SELECT id FROM chatbots WHERE id = ? AND user_id = ?)";
  await env.DB.batch([
    env.DB.prepare(`DELETE FROM bot_messages WHERE ${sahip}`).bind(id, h.user.id),
    env.DB.prepare(`DELETE FROM bot_leads WHERE ${sahip}`).bind(id, h.user.id),
    env.DB.prepare(`DELETE FROM bot_conversations WHERE ${sahip}`).bind(id, h.user.id),
    env.DB.prepare("DELETE FROM chatbots WHERE id = ? AND user_id = ?").bind(id, h.user.id),
  ]);
  return botOk(origin);
}

async function botAnahtarYenile(req, env, origin, h, id) {
  const { res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  const yaz = a => env.DB.prepare("UPDATE chatbots SET web_anahtar = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ? RETURNING web_anahtar")
    .bind(a, id, h.user.id).first();
  let r;
  try { r = await yaz(botAnahtar()); }
  catch (e) { if (!anahtarCakisma(e)) throw e; r = await yaz(botAnahtar()); }
  if (!r) return botFail(origin, 404, "bulunamadi");
  // C20: eski anahtarlı kod artık çalışmaz → "Sitende görüldü" yeni kod görülene kadar boş. Ayrı, en iyi çaba (0057 öncesi sütun yok)
  try { await env.DB.prepare("UPDATE chatbots SET web_son_gorulme = NULL, web_son_alan = NULL WHERE id = ? AND user_id = ?").bind(id, h.user.id).run(); }
  catch (e) { if (!/no such column/i.test(String(e?.message || e))) console.log(`bot gorulme sifirla ${id} ${String(e?.message || e).slice(0, 120)}`); }
  return botOk(origin, { anahtar: r.web_anahtar });
}

// /gen/bot/:id/… alt yolları. GENİŞLETME NOKTASI: sonraki adımlar (test, kanal/ig, konusmalar, konusma/:kid…, leadler,
// lead/:lid…, istatistik) bu switch'e `case` ekler; `parca` = id'den sonraki yol parçaları.
async function botAlt(req, env, origin, h, id, parca, url, now, io) {
  const m = req.method, yol = parca.join("/");
  switch (yol) {
    case "": return m === "GET" ? botGetir(env, origin, h, id, now) : botGuncelle(req, env, origin, h, id);
    case "sil": if (m === "POST") return botSil(req, env, origin, h, id); break;
    case "anahtar": if (m === "POST") return botAnahtarYenile(req, env, origin, h, id); break;
    case "test": if (m === "POST") return botTest(req, env, origin, h, id, now, io); break;
    case "konusmalar": if (m === "GET") return botKonusmalar(env, origin, h, id, url, now); break;
    case "leadler": if (m === "GET") return botLeadler(env, origin, h, id, url); break;
    case "istatistik": if (m === "GET") return botIstatistik(env, origin, h, id, url, now); break;
    case "kanal/ig": if (m === "POST") return botKanalIg(req, env, origin, h, id, now, io); break;
  }
  // :kid / :lid alt yolları
  const [ust, alt, son] = parca;
  if ((ust === "konusma" || ust === "lead") && BOT_ID_RE.test(alt || "") && parca.length <= 3) {
    const nid = Number(alt);
    if (ust === "konusma") {
      if (son === undefined && m === "GET") return botKonusma(env, origin, h, id, nid, now);
      if (son === "devir" && m === "POST") return botDevir(req, env, origin, h, id, nid, now);
      if (son === "cevap" && m === "POST") return botKonusmaCevap(req, env, origin, h, id, nid, now, io);
      if (son === "durum" && m === "POST") return botKonusmaDurum(req, env, origin, h, id, nid, now);
      if (son === "sil" && m === "POST") return botKonusmaSil(req, env, origin, h, id, nid);
    } else {
      if (son === undefined && m === "POST") return botLeadDurum(req, env, origin, h, id, nid);
      if (son === "sil" && m === "POST") return botLeadSil(req, env, origin, h, id, nid);
    }
  }
  return botFail(origin, 404, "not_found");
}

export async function chatbot(req, url, env, origin, ctx, io = {}) {
  if (url.pathname.startsWith("/bot/w/")) return botWidgetRoute(req, env, ctx, io);
  if (url.pathname === "/bot/ig/webhook") return botIgWebhook(req, env, ctx, io); // §8: Meta sunucusu, Origin yok; imza ile korunur
  if (url.pathname.startsWith("/bot/")) return botFail(null, 404, "not_found");
  const m = req.method;
  if (m !== "GET" && m !== "POST") return botFail(origin, 405, "method");
  if (!(env.BOT_ENABLED === "1" && env.DB && env.GEN_SALT && env.ACCOUNTS_ENABLED === "1")) return botFail(origin, 503, "not_ready");
  if (!origin) return botFail(null, 403, "origin");
  const now = io.now ?? Date.now();
  const rest = url.pathname.slice("/gen/bot".length).replace(/^\/+|\/+$/g, "");
  const parca = rest ? rest.split("/") : [];
  try {
    const h = await botHesap(req, env, origin, { ...io, now });
    if (h.res) return h.res;
    if (!parca.length) return await (m === "GET" ? botListe(env, origin, h, now) : botOlustur(req, env, origin, h, now));
    // "konusmalar" bir bot id'si değil: BOT_ID_RE'den önce (yalnız GET; POST /gen/bot/konusmalar → 404)
    if (parca[0] === "konusmalar") return parca.length === 1 && m === "GET" ? await botTumKonusmalar(env, origin, h, url, now) : botFail(origin, 404, "not_found");
    if (!BOT_ID_RE.test(parca[0])) return botFail(origin, 404, "not_found");
    return await botAlt(req, env, origin, h, Number(parca[0]), parca.slice(1), url, now, io);
  } catch (e) {
    if (notReadyErr(e)) return botFail(origin, 503, "not_ready");
    console.log(`bot ${parca.join("/") || "kok"} ${String(e?.message || e).slice(0, 120)}`);
    return botFail(origin, 500, "server");
  }
}

// /gen/bot ya da /gen/bot/… değilse veya OPTIONS ise null (index.js kendi CORS'unu verir).
// origin: io.origin (index.js allowedOrigin sonucu) verilmezse ham Origin yalnız platformSite tanıyorsa kabul edilir.
export async function chatbotRoute(req, env, ctx, io = {}) {
  const url = new URL(req.url);
  if (url.pathname.startsWith("/bot/w/")) return botWidgetRoute(req, env, ctx, io); // widget kendi CORS'unu verir (OPTIONS dahil)
  if (url.pathname === "/bot/ig/webhook") return botIgWebhook(req, env, ctx, io); // §8 IG webhook (GET doğrulama / POST olay)
  if (req.method === "OPTIONS") return null;
  if (url.pathname !== "/gen/bot" && !url.pathname.startsWith("/gen/bot/")) return null;
  let origin = io.origin;
  if (origin === undefined) {
    const raw = req.headers.get("origin");
    origin = raw && platformSite(env, raw) ? raw : null;
  }
  return chatbot(req, url, env, origin, ctx, io);
}

// ---------- §3.1 saklama temizliği (saatlik cron) ----------
// Mesaj + konuşma saklama süresi (gün): TEMIZLIK'teki '-90 days' ile aynı; istatistik önceki dönemi (C8) buna göre kısılır.
const BOT_SAKLAMA_GUN = 90;
const TEMIZLIK = [
  "DELETE FROM bot_messages WHERE id IN (SELECT id FROM bot_messages WHERE created_at < datetime('now', '-90 days') ORDER BY id LIMIT 2000)",
  "DELETE FROM bot_conversations WHERE id IN (SELECT id FROM bot_conversations WHERE updated_at < datetime('now', '-90 days') LIMIT 500)",
  "DELETE FROM bot_leads WHERE created_at < datetime('now', '-365 days')",
  "DELETE FROM gen_usage WHERE day GLOB 'bot:*' AND day < 'bot:' || strftime('%Y-%m', 'now', '-13 months')",
];
// cron17: saatlik dal (cron-saatlik.js) dört ifadeyi 3 saatte bir öbür temizliklerle tek D1 batch'inde koşar (90/365 gün + en çok 3 saat);
// botCleanup() artık yalnız testlerde (batch düşünce cron-saatlik aynı ifadeleri tek tek koşar, bu fonksiyonu çağırmaz)
export const botCleanupDeyim = db => TEMIZLIK.map(sql => db.prepare(sql));
export async function botCleanup(env) {
  if (!env?.DB) return 0;
  let toplam = 0;
  for (const st of botCleanupDeyim(env.DB)) {
    try { toplam += Number((await st.run())?.meta?.changes) || 0; }
    catch (e) { if (!notReadyErr(e)) console.log(`bot cleanup ${String(e?.message || e).slice(0, 120)}`); }
  }
  return toplam;
}

// =====================================================================================================
// arka-2b: panel uçları — test sohbeti (§7.4), konuşmalar, devir, leadler, istatistik (§7.3, §7.6, §7.7)
// =====================================================================================================

const botSahip = (env, h, id) => env.DB.prepare(BOT_SEC).bind(id, h.user.id).first();
const bulunamadi = origin => botFail(origin, 404, "bulunamadi");
const gecersiz = (origin, alan, neden = "gecersiz") => botFail(origin, 400, "invalid", { alan, neden });
const OFSET_MAX = 1000;

// ?ofset=… → sayı | null (geçersiz). Boş → 0.
function botOfset(url) {
  const s = url.searchParams.get("ofset");
  if (s === null || s === "") return 0;
  if (!/^\d{1,4}$/.test(s)) return null;
  const n = Number(s);
  return n <= OFSET_MAX ? n : null;
}
const secim = (url, ad, izinli) => {
  const v = url.searchParams.get(ad);
  if (v === null || v === "") return { v: null };
  return izinli.includes(v) ? { v } : { hata: true };
};

// ---------- cevaplama (§6) — arka-3: hazır + AI (§6.2) + IG lead beklemesi + kayıt (adım 6) ----------
const jsonDizi = s => { const v = typeof s === "string" ? botJsonAl(s, []) : s; return Array.isArray(v) ? v : []; };

// Aylık kota ayırma (§5.1). Sınır 0 ise reserve'e gitmez: UPSERT'in ilk INSERT'i max denetlemez.
async function botAyir(env, c, kind) {
  if (c.test && c.kotaAyir === false) return true;
  const k = botKotaKeys(c.user.id), hz = kind === "bh";
  const max = Number(hz ? c.limits.hazir : c.limits.ai) || 0;
  if (max <= 0) return false;
  const it = hz ? { name: "hazir", kind: "bh", key: k.h, inc: 1, max } : { name: "ai", kind: "ba", key: k.a, inc: 1, max };
  return (await reserve(env.DB, botAy(c.now), [it])).ok;
}
// Web pencereciği AI sınırları (herkese açık uç sahibin aylık AI kotasını tek başına bitiremesin):
// aylık web payı = ai*%70; konuşma başına en çok 15 AI çağrısı; bot başına günlük AI = min(W_BOT_GUN, ceil(ai/30)*3).
// Konuşma ve günlük sayaç iade edilmez (hata/yeniden denemeyle sınırsız çağrı olmasın).
export const BOT_WEB = { PAY: 0.7, KONUSMA_AI: 15 };
export const botWebPay = ai => Math.max(1, Math.floor((Number(ai) || 0) * BOT_WEB.PAY));
export const botWebGunAi = ai => Math.max(1, Math.min(BOT_HIZ.W_BOT_GUN, Math.ceil((Number(ai) || 0) / 30) * 3));
const botWebAi = c => c.kanal === "web" && !c.test;
// ba + (web'de) bw/bd/bk tek batch'te; biri dolarsa hepsi geri alınır. null = tamam; "kota" = aylık kota/web payı dolu; "geri" = konuşma/gün sınırı
async function botAyirAi(env, c, bot, konusma) {
  if (c.test && c.kotaAyir === false) return null;
  const max = Number(c.limits.ai) || 0;
  if (max <= 0) return "kota";
  const it = [{ name: "ai", kind: "ba", key: botKotaKeys(c.user.id).a, inc: 1, max }];
  if (botWebAi(c)) {
    it.push({ name: "web", kind: "bw", key: `aw:u:${c.user.id}`, inc: 1, max: botWebPay(max) });
    if (bot?.id != null) it.push({ name: "gun", kind: "bd", key: `ad:b:${bot.id}:${genDay(c.now)}`, inc: 1, max: botWebGunAi(max) });
    if (konusma?.id != null) it.push({ name: "konusma", kind: "bk", key: `ak:k:${konusma.id}`, inc: 1, max: BOT_WEB.KONUSMA_AI });
  }
  const r = await reserve(env.DB, botAy(c.now), it);
  if (r.ok) return null;
  return r.failed.some(n => n === "ai" || n === "web") ? "kota" : "geri";
}
// AI hatasında ba (web'de bw de) iadesi (§6 4b); iade başarısızsa akış sürer.
async function botIade(env, c) {
  if (c.test && c.kotaAyir === false) return;
  const ay = botAy(c.now), q = [env.DB.prepare(DECR).bind(1, ay, botKotaKeys(c.user.id).a)];
  if (botWebAi(c)) q.push(env.DB.prepare(DECR).bind(1, ay, `aw:u:${c.user.id}`));
  try { await env.DB.batch(q); }
  catch (e) { console.log(`bot iade ${String(e?.message || e).slice(0, 80)}`); }
}
const botKanarya = () => "K" + [...crypto.getRandomValues(new Uint8Array(6))].map(x => x.toString(16).padStart(2, "0")).join("");
const botSahte = env => env.GEN_PROVIDER === "fake" && !!env.DEV_ORIGINS;
const aiVar = env => !!env.ANTHROPIC_API_KEY || botSahte(env);
const SIZINTI_RE = /<\/?(bilgi|persona|gecmis|soru)>/i;

// §6.2. Dönüş: {ok:true, cevap, devret, dil} | {ok:false, kind, iade}
export async function botAi(c, bot, metin, gecmis, dil0) {
  if (botSahte(c.env)) return { ok: true, cevap: "ÖRNEK AI cevabı: bu metin sahte sağlayıcıdan geldi.", devret: false, dil: dil0 };
  const kanarya = botKanarya();
  const f = c.io?.fetch || ((u, i) => fetch(u, i));
  // F1 token ölçümü (llm-usage.js): kullanıcı = bot sahibi, site = sahibin hesap sitesi (yoksa widget kökeninin host'u).
  // Faturalı çağrı (yanıt geldi ya da fail/refusal) yazılır; busy/limit/4xx yazılmaz. bos/leak faturalı ama kullanılamaz → n_fail.
  const olc = (r, ok) => kaydet(c.env, c.ctx, { ozellik: "chatbot", kullanici: c.user?.id || 0, site: c.user?.site || siteOf(c.kaynak), model: r.model },
    r.usage, r.ms, ok);
  let obj, lr;
  try {
    ({ obj } = lr = await llmJson(c.env, f, {
      system: botAiSistem(bot, kanarya), user: botAiKullanici(gecmis, metin), schema: BOT_AI_SCHEMA,
      maxTokens: BOT_LIM.AI_MAX_TOKENS, timeout: BOT_LIM.AI_TIMEOUT,
    }));
  } catch (e) {
    const kind = e instanceof LlmError ? e.kind : "fail";
    if (!(e instanceof LlmError)) console.log(`bot ai ${String(e?.message || e).slice(0, 80)}`);
    else if (faturali(e)) await olc(e, false);
    return { ok: false, kind, iade: true };
  }
  const ham = typeof obj?.cevap === "string" ? obj.cevap.trim() : "";
  if (!ham) { await olc(lr, false); return { ok: false, kind: "bos", iade: true }; }
  if (ham.includes(kanarya) || SIZINTI_RE.test(ham)) { console.log("bot leak"); await olc(lr, false); return { ok: false, kind: "leak", iade: false }; }
  await olc(lr, true);
  const dil = obj.dil === "tr" || obj.dil === "en" ? obj.dil : botDil(ham, dil0);
  return { ok: true, cevap: aiKirp(ham), devret: obj.devret === true, dil };
}

// AI geçmişi: testte gövdedeki gecmis; canlıda konuşmanın son GECMIS kullanıcı/bot mesajı (eskiden yeniye).
async function botGecmis(c, konusma) {
  if (c.test || !konusma?.id) return Array.isArray(c.gecmis) ? c.gecmis.slice(-BOT_LIM.GECMIS) : [];
  const { results = [] } = await c.env.DB.prepare(
    "SELECT rol, metin FROM bot_messages WHERE konusma_id = ? AND rol != 'sistem' ORDER BY id DESC LIMIT ?")
    .bind(konusma.id, BOT_LIM.GECMIS).all();
  return results.reverse().map(r => ({ rol: r.rol, metin: r.metin }));
}

// Buton hedefinin kullanıcıya görünen etiketi (kullanıcı mesajı metni olarak saklanır).
function butonEtiket(hedef, menu, niyetler, eylem) {
  for (const b of [...menu, ...eylem, ...niyetler.flatMap(n => Array.isArray(n.butonlar) ? n.butonlar : [])])
    if (b && b.hedef === hedef && typeof b.etiket === "string" && b.etiket) return b.etiket;
  const n = hedef.startsWith("n:") && niyetler.find(x => x.k === hedef.slice(2));
  return (n && (n.ad || n.k)) || hedef;
}

// c = {env, user, limits, now, test?, gecmis?, io?, kotaAyir?}; bot = chatbots satırı (taslak bindirilmiş olabilir);
// konusma = bot_conversations satırı | null (test). girdi = {metin?|buton?, dis_mid?}.
// Dönüş (dış): Sonuc = {cevaplar, devir, lead_iste, lead_mod, eslesme, dil}; lead_mod yalnız web "insan"da "ekip" (widget e-posta +
// isteğe bağlı ad/mesaj formu açar), aksi null (dış yanıtlara yalnız doluyken eklenir). İç alanlar: eslesmedi, ai_hata, sistem[], devirAc, bekleyen,
// lead, mesajIdler (kayıt yapıldıysa {kullanici, bot[]}). Test değilse ve konusma varsa adım 6 kaydını da yapar.
export async function cevapla(c, bot, konusma, girdi, { kanal = "web", test = false } = {}) {
  c = { ...c, test: !!(c.test || test), kanal };
  const env = c.env;
  // Web'de sabit metinler/düğmeler botun dilinde: widget arayüzü botun dilinde ve sayfa diline göre tr/en botu seçer; mesajdan
  // tahmin edilen dil botun kendi menü/geri metniyle karışık dil üretiyordu. IG'de (tek bot, iki dil) mesajın dili izlenir.
  const ig = kanal === "ig", botD = bot.dil === "en" ? "en" : "tr";
  const dil0 = !ig ? botD : konusma?.dil === "tr" || konusma?.dil === "en" ? konusma.dil : botD;
  const metin = typeof girdi.metin === "string" ? girdi.metin : "";
  const dil = metin && ig ? botDil(metin, dil0) : dil0;
  const menu = jsonDizi(bot.menu), niyetler = jsonDizi(bot.niyetler).filter(n => n && n.aktif !== false);
  const eylem = eylemButonlari(bot.bulunamazsa || "ikisi", dil);
  const mod = bot.mod || "hazir";
  const s = { cevaplar: [], devir: false, lead_iste: false, lead_mod: null, eslesme: null, dil, sistem: [], devirAc: false };
  const bitir = async (cevap, ek = {}) => {
    Object.assign(s, ek);
    if (cevap) s.cevaplar.push(cevap);
    if (!c.test && konusma) s.mesajIdler = await botKaydet(env, bot, konusma, girdi, s, { kanal, menu, niyetler, eylem, c });
    return s;
  };
  const geri = kaynak => {
    if (kaynak === "geri" && kanal === "ig" && konusma && !(Number(konusma.mesaj_sayisi) > 0))
      return bitir({ metin: bot.karsilama || metinAl(dil, "karsilama"), butonlar: menu, kaynak: "karsilama" });
    return bitir({ metin: bot.geri_donus || metinAl(dil, "geri"), butonlar: menuArtiEylem(menu, eylem), kaynak },
      kaynak === "geri" && metin ? { eslesmedi: true } : {});
  };
  const hazir = (n, puan) => bitir({ metin: n.cevap || "", butonlar: Array.isArray(n.butonlar) ? n.butonlar : [], kaynak: "hazir" },
    { eslesme: { k: n.k, ad: n.ad || n.k, puan } });

  const devirde = !!konusma && Number(konusma.devir) === 1;
  // "insan" (buton ya da yazıyla istek). IG: devir hemen açılır + sistem mesajı; form yok, metin e-posta ister ve konuşma "lead"
  // beklemesine geçer (adım 2, devir açıkken de çalışır). Web: ÖNCE e-posta — devir burada AÇILMAZ; lead_iste + lead_mod "ekip"
  // widget'ta e-posta formunu açar, devir (sistem mesajı + "devir" e-postası) /lead'de { ekip: true } + e-posta gelince açılır
  // (botWLead). bot.devir_mesaji "ekibe ilettik" der, web'de henüz iletilmediği için yalnız IG'de kullanılır.
  const insanAc = () => {
    if (kanal === "ig") {
      s.sistem.push("devir_acildi");
      return bitir({ metin: bot.devir_mesaji || metinAl(dil, "devir_ig"), butonlar: [], kaynak: "devir" }, { devir: true, devirAc: true, bekleyen: "lead" });
    }
    return bitir({ metin: metinAl(dil, "ekip_once"), butonlar: [], kaynak: "lead" }, { lead_iste: true, lead_mod: "ekip" });
  };
  const leadAc = () => kanal === "ig"
    ? bitir({ metin: metinAl(dil, "lead_istek_ig"), butonlar: [], kaynak: "lead" }, { bekleyen: "lead" })
    : bitir({ metin: metinAl(dil, "lead_istek"), butonlar: [], kaynak: "lead" }, { lead_iste: true });

  // 2. IG lead beklemesi. Devirden (adım 1) ÖNCE: IG devri e-posta ister; adres gelince lead kaydedilir + teşekkür,
  // gelmezse bekleme düşer ve devirde bot susar. Devirdeyken yalnız e-postalı mesaj lead olur: insan sohbetinin ortasında
  // sipariş/kargo numarası (7+ rakam) telefon sanılıp otomatik teşekkür gönderilmez.
  if (kanal === "ig" && konusma?.bekleyen === "lead" && metin) {
    s.bekleyen = null;
    const l = botLeadBul(metin);
    if (l && (!devirde || l.eposta)) {
      s.lead = { ...l, ad: l.ad || konusma.ad || "" };
      s.sistem.push("lead_alindi");
      const ekip = devirde && l.eposta;
      return bitir({ metin: ekip ? metinAl(dil, "lead_tesekkur_ekip").replace("{eposta}", () => l.eposta) : metinAl(dil, "lead_tesekkur"),
        butonlar: [], kaynak: "lead" }, devirde ? { devir: true } : {});
    }
  }

  // 1. devirde bot susar. Web'de "insan"/"lead" butonu (ziyaretçi formu Vazgeç/Escape/yeniden yüklemeyle kapattıysa) yalnız
  // e-posta formunu yeniden açar: cevap metni yok, devir yeniden açılmaz, sistem mesajı/devir e-postası yok.
  if (devirde) {
    const b = girdi.buton ? String(girdi.buton) : "";
    if (kanal !== "ig" && (b === "insan" || b === "lead")) return bitir(null, { devir: true, lead_iste: true, lead_mod: "ekip" });
    return bitir(null, { devir: true });
  }

  // 3. butonlar
  if (girdi.buton) {
    const b = String(girdi.buton);
    if (b.startsWith("n:")) {
      const n = niyetler.find(x => x.k === b.slice(2));
      if (!n) return geri("geri");
      return (await botAyir(env, c, "bh")) ? hazir(n, 1) : geri("kota");
    }
    if (b === "menu") {
      if (!(await botAyir(env, c, "bh"))) return geri("kota");
      return bitir({ metin: bot.karsilama || metinAl(dil, "karsilama"), butonlar: menu, kaynak: "menu" });
    }
    if (b === "lead") return leadAc();
    if (b === "insan") return insanAc();
    return geri("geri");
  }
  if (!metin) return geri("geri");

  // 3b. yazıyla insan isteği ("bir insanla görüşmek istiyorum", "canlı destek", "talk to a human"…): butonla aynı akış, kota harcamaz.
  // Yalnız hazır eşleşme (BOT_ESIK üstü) YOKSA: bir niyet eşleşirse o niyet kazanır ("uzmanla görüşme ücreti" fiyat niyetine,
  // "ekiple görüşmek istiyorum" sitenin "ekip" niyetine gider). Bot insanı sunuyorsa (bulunamazsa devir/ikisi ya da menü/niyet
  // butonlarında hedef "insan") devir; yalnız lead sunuyorsa lead formu; ikisi de yoksa (bulunamazsa "yok") olağan akış.
  const eslestir = () => { const e = botEslestir(jsonDizi(bot.dizin), metin); const n = e && niyetler.find(x => x.k === e.k); return n ? { n, puan: e.puan } : null; };
  const hazirE = mod === "hazir" || mod === "karma" ? eslestir() : null;
  if (!hazirE && botInsanIstek(metin)) {
    const bul = bot.bulunamazsa || "ikisi";
    const hedefVar = h => menu.some(x => x?.hedef === h) || niyetler.some(n => Array.isArray(n.butonlar) && n.butonlar.some(x => x?.hedef === h));
    if (bul === "devir" || bul === "ikisi" || hedefVar("insan")) return insanAc();
    if (bul === "lead" || hedefVar("lead")) return leadAc();
  }

  // 4. hazır eşleşme (3b'de hesaplandı)
  let bhDolu = false;
  if (mod === "hazir" || mod === "karma") {
    const e = hazirE;
    if (e) {
      if (await botAyir(env, c, "bh")) return hazir(e.n, e.puan);
      if (mod !== "karma") return geri("kota");
      bhDolu = true;
    }
  }
  // 4b. AI
  if ((mod === "ai" || mod === "karma") && aiVar(env)) {
    const gecmis = await botGecmis(c, konusma);
    const red = await botAyirAi(env, c, bot, konusma);
    if (red) {
      if (mod === "ai") {
        const e = eslestir();
        if (e && (await botAyir(env, c, "bh"))) return hazir(e.n, e.puan);
      }
      return geri(red === "kota" || bhDolu ? "kota" : "geri");
    }
    const r = await botAi(c, bot, metin, gecmis, dil);
    if (r.ok) {
      s.dil = r.dil;
      return bitir({ metin: r.cevap, butonlar: r.devret ? eylem : [], kaynak: "ai" });
    }
    if (r.iade) await botIade(env, c);
    s.ai_hata = r.kind;
    // karma'da eşleşme vardı ama bh doluydu: AI da düşerse ziyaretçiye kota metni (eşleşme yok değil)
    return geri(bhDolu ? "kota" : "geri");
  }
  // karma'da eşleşme vardı ama bh doluydu ve AI yok → kota
  return geri(bhDolu ? "kota" : "geri");
}

// Adım 6: tek batch. Kullanıcı mesajı + cevaplar + sistem mesajları (+ lead) + konuşma güncellemesi.
async function botKaydet(env, bot, konusma, girdi, s, { kanal, menu, niyetler, eylem, c }) {
  const db = env.DB, kid = konusma.id, bid = bot.id;
  const kMetin = girdi.buton ? butonEtiket(String(girdi.buton), menu, niyetler, eylem) : String(girdi.metin || "");
  const ins = "INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak, niyet, puan, butonlar, dis_mid) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
  const q = [db.prepare(ins).bind(kid, bid, "kullanici", kMetin.slice(0, 2000), s.eslesmedi ? "eslesmedi" : null, null, null, null,
    girdi.dis_mid ? String(girdi.dis_mid) : null)];
  // sistem mesajı (devir_acildi / lead_alindi) cevaptan önce: panel zaman çizelgesinde olayı cevabın üstünde gösterir
  for (const k of s.sistem) q.push(db.prepare(ins).bind(kid, bid, "sistem", k, k, null, null, null, null));
  const botBas = q.length;
  for (const cv of s.cevaplar) {
    const hz = cv.kaynak === "hazir" && s.eslesme;
    q.push(db.prepare(ins).bind(kid, bid, "bot", cv.metin, cv.kaynak, hz ? s.eslesme.k : null, hz ? s.eslesme.puan : null,
      cv.butonlar?.length ? JSON.stringify(cv.butonlar) : null, null));
  }
  if (s.lead) q.push(db.prepare("INSERT INTO bot_leads (bot_id, konusma_id, kanal, ad, eposta, telefon, notu) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(bid, kid, kanal, s.lead.ad || "", s.lead.eposta || "", s.lead.telefon || "", s.lead.notu || ""));
  const sonMetin = (s.cevaplar.length ? s.cevaplar[s.cevaplar.length - 1].metin : kMetin).slice(0, 120);
  const set = ["mesaj_sayisi = mesaj_sayisi + ?", "son_mesaj = ?", "updated_at = datetime('now')", "dil = ?", "okunmadi = okunmadi + 1"];
  const deger = [1 + s.cevaplar.length, sonMetin, s.dil === "en" ? "en" : "tr"];
  if (kanal === "ig") {
    // pencere Meta'nın olay zamanından sayılır (gecikmeli/yeniden denenen webhook pencereyi uzatmasın); ileri tarih şimdiye kırpılır
    const now = c?.now ?? Date.now(), ts = Number(girdi.ts);
    if (Number.isFinite(ts) && ts > 0) {
      set.push("son_kullanici_at = MAX(COALESCE(son_kullanici_at, ''), datetime(?, 'unixepoch'))");
      deger.push(Math.floor(Math.min(ts, now) / 1000));
    } else set.push("son_kullanici_at = datetime('now')");
  }
  if (s.devirAc) set.push("devir = 1");
  if (s.bekleyen !== undefined) { set.push("bekleyen = ?"); deger.push(s.bekleyen); }
  if (s.lead?.ad) { set.push("ad = CASE WHEN ad IS NULL OR ad = '' THEN ? ELSE ad END"); deger.push(s.lead.ad); }
  // 0034: son söz kimde (Cevap bekleyen filtresi); ziyaretçi yazınca çözülmüş konuşma yeniden açılır. Sütun yoksa (göç öncesi) yazılmaz.
  // Bot "bilmiyorum" (geri) ya da kota cevabıyla kaldıysa soru cevaplanmamış sayılır: son_rol 'kullanici' (Cevap bekleyen'de görünür).
  if ("son_rol" in konusma) {
    const son = s.cevaplar[s.cevaplar.length - 1];
    set.push("son_rol = ?", "durum = 'acik'");
    // Web "insan" isteği (lead_mod "ekip"): e-posta gelmeden ziyaretçi ayrılırsa da iz kalsın; son söz ziyaretçide sayılır.
    deger.push(son && son.kaynak !== "geri" && son.kaynak !== "kota" && !(s.lead_mod === "ekip" && kanal !== "ig") && !(s.lead && Number(konusma.devir) === 1) ? "bot" : "kullanici");
  }
  q.push(db.prepare(`UPDATE bot_conversations SET ${set.join(", ")} WHERE id = ?`).bind(...deger, kid));
  const res = await db.batch(q);
  const id = r => { const v = r?.meta?.last_row_id; return v === undefined || v === null ? null : Number(v); };
  // e-posta bildirimi kayıttan SONRA (geçmişte bu mesajlar da görünsün); devir ve lead aynı adımda gelmez
  if (s.devirAc) await botBildirimPlanla(c, bot, konusma, "devir");
  if (s.lead) await botBildirimPlanla(c, bot, konusma, "lead", { lead: s.lead });
  return { kullanici: id(res[0]), bot: s.cevaplar.map((_, i) => id(res[botBas + i])) };
}

// ---------- e-posta bildirimi (0032 chatbots.bildirim_eposta) ----------
// Yeni lead ya da devir ("insanla konuş") açılınca botun bildirim adresine TEK e-posta. Ziyaretçi yanıtını bekletmez: ctx varsa
// waitUntil, yoksa (IG zaten arka planda) beklenir. Hata yutulur + loglanır. Bot başına günde BOT_HIZ.BILDIRIM_GUN deneme
// (gen_usage "bbm"; başarısız gönderim de sayılır, bozuk posta sağlayıcısında her olay yeniden denemesin). Gönderen: smtpFrom(env)
// ("Social Media Corner"), Reply-To: ziyaretçinin e-postası (varsa). Test sohbeti (c.test) ve konuşmasız çağrı göndermez.
// Çift e-posta: devir tekrar edemez (devir=1 iken bot susar, adım 1); aynı konuşmada 10 dk içinde lead yeniden gönderimi yalnız
// günceller (botWLead) → yeni e-posta yok. Devirden sonra gelen lead formu ayrı bir olaydır (iletişim bilgisini taşır) → ayrı e-posta.
export const BOT_PANEL_URL = { tr: "https://app.socialmediacorner.co/chatbot.html", en: "https://app.socialmediacorner.co/en/chatbot.html" };
const BILDIRIM_METIN = {
  tr: { lead: "Yeni iletişim talebi", devir: "Bir insanla görüşmek istiyor", tur: "Tür", leadTur: "Yeni iletişim talebi (lead)",
    devirTur: "İnsanla görüşme isteği (devir)", bot: "Bot", ad: "Ad", eposta: "E-posta", tel: "Telefon", not: "Not", kanal: "Kanal",
    sayfa: "Sayfa", ig: "Instagram DM", web: "Web sitesi", son: "Son mesajlar", ziy: "Ziyaretçi", ekip: "Ekip", sis: "Sistem",
    sisLead: "İletişim bilgisi bırakıldı", sisDevir: "Ziyaretçi bir insanla görüşmek istedi", sisDevraldi: "Ekip konuşmayı devraldı", ac: "Panelde aç",
    alt: "Bu e-postayı chatbot ayarlarındaki “Bildirim e-postası” alanını boşaltarak kapatabilirsiniz.", yok: "(yok)" },
  en: { lead: "New contact request", devir: "Wants to talk to a human", tur: "Type", leadTur: "New contact request (lead)",
    devirTur: "Human handoff request", bot: "Bot", ad: "Name", eposta: "Email", tel: "Phone", not: "Note", kanal: "Channel",
    sayfa: "Page", ig: "Instagram DM", web: "Website", son: "Recent messages", ziy: "Visitor", ekip: "Team", sis: "System",
    sisLead: "Contact details left", sisDevir: "Visitor asked for a human", sisDevraldi: "The team took over the conversation", ac: "Open in panel",
    alt: "You can turn these emails off by clearing the “Notification email” field in the chatbot settings.", yok: "(none)" },
};
const escH = v => String(v ?? "").replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
const REPLY_RE = /^[^\s@<>",;:()\[\]\\]{1,64}@[^\s@<>",;:()\[\]\\]{1,189}\.[A-Za-z]{2,24}$/;

// c = cevapla/widget bağlamı {env, now, io, ctx?, test?, kaynak?}; tur "lead" | "devir"; ek = { lead?: {ad,eposta,telefon,notu} }
export function botBildirimPlanla(c, bot, konusma, tur, ek = {}) {
  if (c.test || !konusma || typeof bot.bildirim_eposta !== "string" || !bot.bildirim_eposta.trim()) return;
  const mail = c.io?.mail || (smtpReady(c.env) ? smtpSend : null);
  if (!mail) return;
  const p = botBildirim(c, bot, konusma, tur, ek, mail).catch(e => console.log(`bot bildirim ${bot.id} ${String(e?.message || e).slice(0, 160)}`));
  if (c.ctx?.waitUntil) c.ctx.waitUntil(p);
  else return p;
}

async function botBildirim(c, bot, konusma, tur, ek, mail) {
  const env = c.env, now = c.now ?? Date.now(), day = genDay(now);
  const it = [{ name: "bm", kind: "bm", key: await keyOf(env, day, "bbm", String(bot.id)), inc: 1, max: BOT_HIZ.BILDIRIM_GUN }];
  if (bot.user_id != null) it.push({ name: "bmu", kind: "bm", key: await keyOf(env, day, "bbmu", String(bot.user_id)), inc: 1, max: BOT_HIZ.BILDIRIM_KULLANICI_GUN });
  const r = await reserve(env.DB, day, it);
  if (!r.ok) { console.log(`bot bildirim sinir ${bot.id}`); return { durum: "sinir" }; }
  const dil = bot.dil === "en" ? "en" : "tr", T = BILDIRIM_METIN[dil];
  const { results } = await env.DB.prepare("SELECT rol, metin FROM bot_messages WHERE konusma_id = ? ORDER BY id DESC LIMIT 10").bind(konusma.id).all();
  const mesajlar = (results || []).reverse().map(m => {
    if (m.rol === "sistem") return [T.sis, m.metin === "lead_alindi" ? T.sisLead : m.metin === "devir_acildi" ? T.sisDevir : m.metin === "devralindi" ? T.sisDevraldi : String(m.metin || "")];
    return [m.rol === "bot" ? T.bot : m.rol === "insan" ? T.ekip : T.ziy, String(m.metin || "").slice(0, 500)];
  });
  const l = ek.lead || {};
  const ad = l.ad || konusma.ad || "", botAd = String(bot.ad || "Chatbot");
  const satirlar = [[T.bot, botAd], [T.tur, tur === "lead" ? T.leadTur : T.devirTur],
    [T.kanal, konusma.kanal === "ig" ? T.ig : T.web]];
  if (c.kaynak) satirlar.push([T.sayfa, c.kaynak]);
  if (ad) satirlar.push([T.ad, ad]);
  if (l.eposta) satirlar.push([T.eposta, l.eposta]);
  if (l.telefon) satirlar.push([T.tel, l.telefon]);
  if (l.notu) satirlar.push([T.not, l.notu]);
  const panel = BOT_PANEL_URL[dil];
  const text = [...satirlar.map(([k, v]) => `${k}: ${v}`), "", `${T.son}:`,
    ...(mesajlar.length ? mesajlar.map(([k, v]) => `${k}: ${v}`) : [T.yok]), "", `${T.ac}: ${panel}`, "", T.alt].join("\n");
  const td = "padding:4px 12px 4px 0;vertical-align:top";
  const html = `<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#111;max-width:520px">`
    + `<p style="font-size:17px;margin:0 0 12px"><b>${escH(tur === "lead" ? T.lead : T.devir)}</b></p>`
    + `<table style="border-collapse:collapse;margin:0 0 16px">${satirlar.map(([k, v]) => `<tr><td style="${td};color:#555">${escH(k)}</td><td style="${td}">${escH(v)}</td></tr>`).join("")}</table>`
    + `<p style="margin:0 0 6px"><b>${escH(T.son)}</b></p>`
    + `<div style="border-left:3px solid #ddd;padding-left:10px;margin:0 0 20px">${mesajlar.length ? mesajlar.map(([k, v]) => `<p style="margin:0 0 6px"><span style="color:#555">${escH(k)}:</span> ${escH(v)}</p>`).join("") : `<p style="margin:0">${escH(T.yok)}</p>`}</div>`
    + `<p style="margin:0 0 20px"><a href="${escH(panel)}" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px">${escH(T.ac)}</a></p>`
    + `<p style="font-size:12px;color:#777;margin:0">${escH(T.alt)}</p></div>`;
  const m = { to: bot.bildirim_eposta.trim(), from: { email: smtpFrom(env), name: "Social Media Corner" },
    subject: `[${botAd}] ${tur === "lead" ? T.lead : T.devir}`, text, html };
  if (l.eposta && REPLY_RE.test(l.eposta)) m.replyTo = l.eposta;
  let hata = null;
  try { await mail(env, m); } catch (e) { hata = e; }
  // mail_log (0024): yönetim "son e-posta" görünümü yalnız verify/reset okur; 'bot' satırı iz içindir. Adres yazılmaz.
  await env.DB.prepare("INSERT INTO mail_log (user_id, kind, ok, error) VALUES (?, 'bot', ?, ?)")
    .bind(bot.user_id, hata ? 0 : 1, hata ? String(hata?.message || hata).replace(/[^\s@<>]+@[^\s@<>]+/g, "<adres>").slice(0, 300) : null)
    .run().catch(() => {});
  if (hata) throw hata;
  return { durum: "gitti" };
}

// Taslağı (botDogrula çıktısı) kayıtlı satırın üzerine bindirir; dizin anında hesaplanır.
function botBindir(row, d) {
  const b = { ...row };
  for (const k of ["ad", "mod", "dil", "karsilama", "geri_donus", "devir_mesaji", "bulunamazsa"]) if (d[k] !== undefined) b[k] = d[k];
  if (d.aktif !== undefined) b.aktif = d.aktif ? 1 : 0;
  if (d.menu !== undefined) b.menu = JSON.stringify(d.menu);
  if (d.niyetler !== undefined) { b.niyetler = JSON.stringify(d.niyetler); b.dizin = JSON.stringify(botDizin(d.niyetler)); }
  if (d.ai) for (const k of ["persona", "ton", "bilgi"]) if (d.ai[k] !== undefined) b[k] = d.ai[k];
  return b;
}

const TEST_METIN_MAX = 1000;

async function botTest(req, env, origin, h, id, now, io = {}) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.test, origin);
  if (res) return res;
  const row = await botSahip(env, h, id);
  if (!row) return bulunamadi(origin);
  if (h.limits.deneme_bitti) return botFail(origin, 403, "deneme_bitti");
  const metinVar = g.metin !== undefined && g.metin !== null, butonVar = g.buton !== undefined && g.buton !== null;
  if (metinVar === butonVar) return gecersiz(origin, metinVar ? "buton" : "metin", metinVar ? "fazla" : "bos");
  let girdi;
  if (metinVar) {
    if (typeof g.metin !== "string") return gecersiz(origin, "metin");
    const t = temiz(g.metin).trim();
    if (!t) return gecersiz(origin, "metin", "bos");
    if (t.length > TEST_METIN_MAX) return gecersiz(origin, "metin", "uzun");
    girdi = { metin: t };
  } else {
    if (typeof g.buton !== "string" || !g.buton || g.buton.length > 80) return gecersiz(origin, "buton");
    girdi = { buton: g.buton };
  }
  if (g.gecmis !== undefined && g.gecmis !== null) {
    if (!Array.isArray(g.gecmis)) return gecersiz(origin, "gecmis");
    if (g.gecmis.length > 10) return gecersiz(origin, "gecmis", "fazla");
    for (const [i, x] of g.gecmis.entries())
      if (!x || !["kullanici", "bot"].includes(x.rol) || typeof x.metin !== "string" || x.metin.length > TEST_METIN_MAX * 2)
        return gecersiz(origin, `gecmis.${i}`);
  }
  let bot = row;
  if (g.taslak !== undefined && g.taslak !== null) {
    if (typeof g.taslak !== "object" || Array.isArray(g.taslak)) return gecersiz(origin, "taslak");
    const { surum, ...ts } = g.taslak;
    const kayitliK = botJsonAl(row.niyetler, []).map(n => n?.k).filter(Boolean);
    const v = botDogrula(ts, { taslak: true, kayitliK });
    if (!v.ok) return gecersiz(origin, v.alan, v.neden);
    bot = botBindir(row, v.deger);
  }
  // hız: btp (dakikalık)
  const day = genDay(now), dk = new Date(now + 3 * 3600e3).toISOString().slice(11, 16);
  const hk = await keyOf(env, day, "btp", `${h.user.id}|${dk}`);
  const hz = await reserve(env.DB, day, [{ name: "btp", kind: "tp", key: hk, inc: 1, max: BOT_HIZ.TEST_DAKIKA }]);
  if (!hz.ok) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: 60 });

  const c = { env, user: h.user, limits: h.limits, now, test: true, gecmis: g.gecmis || [], io };
  const s = await cevapla(c, bot, null, girdi, { kanal: "web", test: true });
  const k = botKotaKeys(h.user.id);
  await reserve(env.DB, botAy(now), [{ name: "test", kind: "bt", key: k.t, inc: 1, max: 1000000000 }]);
  const kota = await botKota(env, h.user, h.limits, now);
  // Sonuc (§7.4) + kota; ai_hata yalnız bu uçta. İç alanlar (sistem, devirAc, bekleyen, lead, eslesmedi…) dışarı çıkmaz.
  return botOk(origin, { cevaplar: s.cevaplar, devir: s.devir, lead_iste: s.lead_iste, ...(s.lead_mod ? { lead_mod: s.lead_mod } : {}),
    eslesme: s.eslesme, dil: s.dil, kota, ...(s.ai_hata ? { ai_hata: s.ai_hata } : {}) });
}

// ---------- konuşmalar ----------
// c.* : 0034 (durum, son_rol) ve 0035 (puan, puan_at) uygulanmadan önce de çalışır; eksik sütun konusmaOzet'te varsayılana düşer.
// lead: konuşmaya bağlı bot_leads kaydı var mı. bot_leads.konusma_id'de indeks yok: bot_id eşitliği (lead her zaman konuşmanın botuyla
// yazılır) bot_leads_bot indeksini kullandırır, tablo taraması olmaz. Listelerde EXISTS iç sorgu sıralanıp LIMIT'lendikten SONRA
// yalnız dönen ≤51 satırda çalışır (düz sorguda SQLite sıralamadan önce eşleşen HER konuşma için hesaplar; yönetim sekmesi 10 sn'de yoklar).
const LEAD_VAR = x => `EXISTS (SELECT 1 FROM bot_leads l WHERE l.bot_id = ${x}.bot_id AND l.konusma_id = ${x}.id) AS lead`;
const KONUSMA_SEC = `SELECT c.*, ${LEAD_VAR("c")} FROM bot_conversations c`;
// son_ziyaretci: ziyaretçinin son mesajı (liste önizlemesi; son_mesaj botun/ekibin son cevabı olabilir). bot_msg_konusma
// (konusma_id, id) indeksiyle satır başına tek arama, yalnız dönen ≤51 satırda.
const SON_ZIYARETCI = x => `(SELECT m.metin FROM bot_messages m WHERE m.konusma_id = ${x}.id AND m.rol = 'kullanici' ORDER BY m.id DESC LIMIT 1) AS son_ziyaretci`;
const konusmaListeSql = (ic, w) => `SELECT x.*, ${LEAD_VAR("x")}, ${SON_ZIYARETCI("x")} FROM (${ic} WHERE ${w.join(" AND ")}
  ORDER BY c.updated_at DESC, c.id DESC LIMIT 51 OFFSET ?) x ORDER BY x.updated_at DESC, x.id DESC`;
// "Cevap bekleyen" (0034): açık konuşmada son söz ziyaretçideyse ya da devir açıkken ekip henüz yazmadıysa.
const BEKLEYEN_SQL = "c.durum = 'acik' AND (c.son_rol = 'kullanici' OR (c.devir = 1 AND (c.son_rol IS NULL OR c.son_rol != 'insan')))";
// SQLite datetime('now') "YYYY-MM-DD HH:MM:SS" (UTC) → ms; okunamazsa null
const sqlMs = v => { const t = typeof v === "string" && v ? Date.parse(v.replace(" ", "T") + (/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? "" : "Z")) : NaN; return Number.isFinite(t) ? t : null; };
// IG 24 saat penceresi (Meta mesajlaşma kuralı): son ziyaretçi mesajının OLAY zamanından (webhook timestamp) itibaren; hiç mesaj
// yoksa kapalı. Panel 5 dk erken kapatır (saat farkı + gönderim süresi: Meta'nın sınırına takılıp ig_10 almasın).
export const IG_PAY_MS = 5 * 60e3;
export function igPencere(r, now = Date.now()) {
  const t = sqlMs(r?.son_kullanici_at);
  if (t === null) return { acik: false, bitis: null };
  const bitis = t + IG_PENCERE_MS - IG_PAY_MS;
  return { acik: now < bitis, bitis };
}
const PUAN_OK = v => v !== null && v !== undefined && Number.isInteger(Number(v)) && Number(v) >= 1 && Number(v) <= 5;
export const konusmaOzet = (r, now = Date.now()) => {
  const devir = Number(r.devir) === 1, durum = r.durum === "cozuldu" ? "cozuldu" : "acik";
  const son_rol = ["kullanici", "bot", "insan"].includes(r.son_rol) ? r.son_rol : null;
  const igp = r.kanal === "ig" ? igPencere(r, now) : null;
  return {
    id: Number(r.id), kanal: r.kanal, ad: r.ad || null, dil: r.dil, devir, okunmadi: Number(r.okunmadi) || 0,
    mesaj_sayisi: Number(r.mesaj_sayisi) || 0, son_mesaj: r.son_mesaj || "", created_at: r.created_at, updated_at: r.updated_at,
    lead: !!Number(r.lead), durum, son_rol,
    // 0035: ziyaretçinin widget puanı (1–5); puanlanmadıysa ya da sütun yoksa (göç öncesi c.* alanı getirmez) null
    puan: PUAN_OK(r.puan) ? Number(r.puan) : null, puan_at: PUAN_OK(r.puan) && r.puan_at ? r.puan_at : null,
    ...(r.son_ziyaretci === undefined ? {} : { son_ziyaretci: r.son_ziyaretci ? String(r.son_ziyaretci).slice(0, 120) : null }),
    bekleyen: durum === "acik" && (son_rol === "kullanici" || (devir && son_rol !== "insan")),
    ig_pencere: igp ? igp.acik : null, ig_pencere_bitis: igp?.bitis ? new Date(igp.bitis).toISOString() : null,
  };
};
export const mesajCikti = r => ({
  id: Number(r.id), rol: r.rol, metin: r.metin, kaynak: r.kaynak ?? null, niyet: r.niyet ?? null,
  puan: r.puan === null || r.puan === undefined ? null : Number(r.puan), butonlar: jsonDizi(r.butonlar), hata: r.hata ?? null,
  created_at: r.created_at,
});
export const leadCikti = r => ({
  id: Number(r.id), kanal: r.kanal, ad: r.ad || "", eposta: r.eposta || "", telefon: r.telefon || "", notu: r.notu || "",
  durum: r.durum, konusma_id: r.konusma_id === null || r.konusma_id === undefined ? null : Number(r.konusma_id), created_at: r.created_at,
});

// ?ara= (C5): ziyaretçi adı (konuşma + lead adı), lead e-postası, son mesaj (önizleme + ziyaretçinin son sözü); "Tüm konuşmalar"
// ucunda bot adı ve alan adı da. Baş/son boşluk kırpılır, iç boşluk teke iner; boş ya da yalnız boşluk = parametre yok (yanıt
// bugünküyle birebir aynı). En çok ARA_MAX karakter, üstü 400 invalid {alan:"ara", neden:"uzun"}; kontrol karakteri 400.
// Değer yalnız bind ile gider (dize birleştirme yok); LIKE jokerleri (%, _) ve kaçış karakteri (\) kaçışlanır, ESCAPE '\'.
// Büyük/küçük harf ve Türkçe harf farkı yok sayılır (panel araNorm'u gibi: ş=s, ı=i, İ=i): terim JS'te, sütun SQL'de aynı
// tabloyla ASCII'ye katlanır; ASCII büyük/küçük farkını LIKE zaten yok sayar. Diğer aksanlar (é) olduğu gibi eşleşir.
export const ARA_MAX = 80;
const ARA_HARF = [["ç", "c"], ["Ç", "c"], ["ğ", "g"], ["Ğ", "g"], ["ı", "i"], ["İ", "i"], ["ö", "o"], ["Ö", "o"], ["ş", "s"], ["Ş", "s"], ["ü", "u"], ["Ü", "u"]];
const ARA_HARF_M = new Map(ARA_HARF);
// sütun ifadesi → katlanmış ifade; harf tablosu sabit (kullanıcı girdisi SQL'e girmez)
const katla = x => "REPLACE(".repeat(ARA_HARF.length) + x + ARA_HARF.map(([k, v]) => `, '${k}', '${v}')`).join("");
export const araKatla = s => String(s).replace(/[çÇğĞıİöÖşŞüÜ]/g, ch => ARA_HARF_M.get(ch));
export const araDesen = s => "%" + araKatla(s).replace(/[\\%_]/g, "\\$&") + "%";
const BENZER = x => `${katla(x)} LIKE ? ESCAPE '\\'`;
function araAl(url) {
  const v = url.searchParams.get("ara");
  if (v === null) return { v: null };
  const t = v.replace(/\s+/g, " ").trim();
  if (!t) return { v: null };
  if (/[\u0000-\u001f\u007f]/.test(t)) return { hata: "gecersiz" };
  return [...t].length > ARA_MAX ? { hata: "uzun" } : { v: t };
}
// Kullanıcının botlarındaki lead'lerden adı/e-postası eşleşen konuşmalar: iç sorgu ilişkisiz, sorgu başına bir kez çalışır
// (bot_leads_bot indeksi, bot_id IN kullanıcının botları); dış sorgu c.id'yi bu kümede arar. Sahiplik dış WHERE'de de korunur.
const ARA_LEAD = `c.id IN (SELECT l.konusma_id FROM bot_leads l WHERE l.konusma_id IS NOT NULL
    AND l.bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) AND (l.eposta LIKE ? ESCAPE '\\' OR ${BENZER("l.ad")}))`;
const ARA_ZIYARETCI = "(SELECT m.metin FROM bot_messages m WHERE m.konusma_id = c.id AND m.rol = 'kullanici' ORDER BY m.id DESC LIMIT 1)";

// filtre: devir | okunmadi (panel "okunmamis" da gönderir: eş anlamlı) | bekleyen | cozuldu (0034). bekleyen=1 diğer filtrelerle
// birleşir (ör. kanal=web&bekleyen=1). 0034 öncesi bekleyen/cozuldu → no such column → 503 not_ready.
// Tek bot (/:id/konusmalar) ve tüm botlar (/konusmalar) aynı süzgeci kullanır: { res } (400) ya da { w, a, ofset, ara }.
// ara (C5) filtre/kanal/bot ve sayfalamayla AND ile birleşir; ucuz sütunlar OR'da önce (kısa devre), ziyaretçi sözü en sonda.
function konusmaSuzgec(url, origin, h, tum = false) {
  const kanal = secim(url, "kanal", ["web", "ig"]); if (kanal.hata) return { res: gecersiz(origin, "kanal") };
  const filtre = secim(url, "filtre", ["devir", "okunmadi", "okunmamis", "bekleyen", "cozuldu"]); if (filtre.hata) return { res: gecersiz(origin, "filtre") };
  const bek = secim(url, "bekleyen", ["1", "0"]); if (bek.hata) return { res: gecersiz(origin, "bekleyen") };
  const ofset = botOfset(url); if (ofset === null) return { res: gecersiz(origin, "ofset") };
  const ara = araAl(url); if (ara.hata) return { res: gecersiz(origin, "ara", ara.hata) };
  const w = [], a = [];
  if (kanal.v) { w.push("c.kanal = ?"); a.push(kanal.v); }
  if (filtre.v === "devir") w.push("c.devir = 1");
  if (filtre.v === "okunmadi" || filtre.v === "okunmamis") w.push("c.okunmadi > 0");
  if (filtre.v === "bekleyen" || bek.v === "1") w.push(`(${BEKLEYEN_SQL})`);
  if (filtre.v === "cozuldu") w.push("c.durum = 'cozuldu'");
  if (ara.v) {
    const d = araDesen(ara.v), ya = [BENZER("c.ad"), BENZER("c.son_mesaj")], ap = [d, d];
    if (tum) { ya.push(BENZER("b.ad"), BENZER("b.web_alanlar")); ap.push(d, d); }
    ya.push(ARA_LEAD, BENZER(ARA_ZIYARETCI)); ap.push(h.user.id, d, d, d);
    w.push(`(${ya.join("\n    OR ")})`); a.push(...ap);
  }
  return { w, a, ofset, ara: !!ara.v };
}
const sayfaDevam = (n, ofset) => n > 50 && ofset + 50 <= OFSET_MAX ? ofset + 50 : null;

async function botKonusmalar(env, origin, h, id, url, now = Date.now()) {
  const sz = konusmaSuzgec(url, origin, h); if (sz.res) return sz.res;
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const { ofset } = sz, w = ["c.bot_id = ?", ...sz.w], a = [id, ...sz.a];
  // ilk sayfada bot geneli "Cevap bekleyen" sayısı da döner (panel rozeti listeden tahmin yerine bunu kullanır; tek indeksli COUNT).
  // 0034 öncesi bu sorgu düşer → ozet yok, liste yine çalışır.
  const [{ results = [] }, bekleyen] = await Promise.all([
    env.DB.prepare(konusmaListeSql("SELECT c.* FROM bot_conversations c", w)).bind(...a, ofset).all(),
    ofset === 0 ? env.DB.prepare(`SELECT COUNT(*) AS n FROM bot_conversations c WHERE c.bot_id = ? AND (${BEKLEYEN_SQL})`).bind(id).first()
      .then(r => Number(r?.n) || 0, e => { if (notReadyErr(e)) return null; throw e; }) : null,
  ]);
  return botOk(origin, { konusmalar: results.slice(0, 50).map(r => konusmaOzet(r, now)), devam: sayfaDevam(results.length, ofset), ...(bekleyen === null ? {} : { ozet: { bekleyen } }),
    ...(sz.ara ? { ara: true } : {}) });
}

// GET /gen/bot/konusmalar — kullanıcının TÜM botlarındaki konuşmalar tek listede ("Tüm konuşmalar" + yönetim "Site sohbetleri").
// Sahiplik JOIN'de (b.user_id): başka kullanıcının botu hiç dönmez; ?bot=<id> sahip değilse 404. Süzgeç/sayfalama tek bot ucuyla aynı.
// Plan/deneme kapısı tek bot listesindeki gibi yok (okuma serbest); cevap ucu kendi kapısını (deneme_bitti, kanal_kapali) uygular.
// ozet yalnız ilk sayfada: toplam bekleyen/okunmamış + bot başına döküm (süzgeçten bağımsız). 0034 öncesi ozet yok.
// ?ozet=0: ozet hesaplanmaz (sık yoklama her turda saymasın); ?ozet=yalniz: liste sorgusu çalışmaz, yalnız ozet (sekme rozeti).
const TUM_IC = "SELECT c.*, b.ad AS bot_ad, b.web_alanlar AS bot_alanlar FROM bot_conversations c JOIN chatbots b ON b.id = c.bot_id";
const botSite = s => { const a = botJsonAl(s || "[]", []); return Array.isArray(a) && typeof a[0] === "string" ? a[0] : null; };
async function botTumKonusmalar(env, origin, h, url, now = Date.now()) {
  const bs = url.searchParams.get("bot");
  if (bs !== null && bs !== "" && !BOT_ID_RE.test(bs)) return gecersiz(origin, "bot");
  const sz = konusmaSuzgec(url, origin, h, true); if (sz.res) return sz.res;
  const oz = secim(url, "ozet", ["0", "1", "yalniz"]); if (oz.hata) return gecersiz(origin, "ozet");
  if (oz.v === "yalniz") { const ozet = await tumOzet(env, h); return botOk(origin, { konusmalar: [], devam: null, ...(ozet ? { ozet } : {}) }); }
  const bot = bs ? Number(bs) : null;
  if (bot !== null && !(await botSahip(env, h, bot))) return bulunamadi(origin);
  const { ofset } = sz, w = ["b.user_id = ?", ...sz.w], a = [h.user.id, ...sz.a];
  if (bot !== null) { w.push("c.bot_id = ?"); a.push(bot); }
  const [{ results = [] }, ozet] = await Promise.all([
    env.DB.prepare(konusmaListeSql(TUM_IC, w)).bind(...a, ofset).all(),
    ofset === 0 && oz.v !== "0" ? tumOzet(env, h) : null,
  ]);
  const konusmalar = results.slice(0, 50).map(r => ({ ...konusmaOzet(r, now), bot_id: Number(r.bot_id), bot_ad: r.bot_ad || "", bot_site: botSite(r.bot_alanlar) }));
  return botOk(origin, { konusmalar, devam: sayfaDevam(results.length, ofset), ...(ozet ? { ozet } : {}), ...(sz.ara ? { ara: true } : {}) });
}
async function tumOzet(env, h) {
  const [{ results: botlar = [] }, say, pu] = await Promise.all([
    env.DB.prepare("SELECT id, ad, web_alanlar FROM chatbots WHERE user_id = ? ORDER BY id").bind(h.user.id).all(),
    env.DB.prepare(`SELECT c.bot_id, SUM(c.okunmadi) AS ok, SUM(CASE WHEN ${BEKLEYEN_SQL} THEN 1 ELSE 0 END) AS bk FROM bot_conversations c
      WHERE c.bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) GROUP BY c.bot_id`).bind(h.user.id).all()
      .then(r => r.results || [], e => { if (notReadyErr(e)) return null; throw e; }),
    // 0035 öncesi (puan yok) → puan_ort null, puanlanan 0; özet yine döner (botListe ile aynı alan adları)
    env.DB.prepare("SELECT bot_id, AVG(puan) AS o, COUNT(puan) AS n FROM bot_conversations WHERE puan IS NOT NULL AND bot_id IN (SELECT id FROM chatbots WHERE user_id = ?) GROUP BY bot_id")
      .bind(h.user.id).all().then(r => r.results || [], e => { if (notReadyErr(e)) return []; throw e; }),
  ]);
  if (!say) return null;
  const m = new Map(say.map(r => [Number(r.bot_id), r]));
  const pm = new Map(pu.map(r => [Number(r.bot_id), r]));
  const dokum = botlar.map((b, i) => {
    const r = m.get(Number(b.id)), p = pm.get(Number(b.id)), pn = Number(p?.n) || 0;
    return { bot_id: Number(b.id), ad: b.ad || "", site: botSite(b.web_alanlar), bekleyen: Number(r?.bk) || 0, okunmamis: Number(r?.ok) || 0, plan_disi: i >= h.limits.bot,
      puan_ort: pn ? puanYuvarla(p.o) : null, puanlanan: pn };
  });
  return { bekleyen: dokum.reduce((t, x) => t + x.bekleyen, 0), okunmamis: dokum.reduce((t, x) => t + x.okunmamis, 0), botlar: dokum };
}

async function botKonusma(env, origin, h, id, kid, now = Date.now()) {
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const r = await env.DB.prepare(`${KONUSMA_SEC} WHERE c.id = ? AND c.bot_id = ?`).bind(kid, id).first();
  if (!r) return bulunamadi(origin);
  const [m, l] = await env.DB.batch([
    env.DB.prepare("SELECT * FROM (SELECT * FROM bot_messages WHERE konusma_id = ? ORDER BY id DESC LIMIT 200) ORDER BY id ASC").bind(kid),
    env.DB.prepare("SELECT * FROM bot_leads WHERE konusma_id = ? AND bot_id = ? ORDER BY id DESC LIMIT 1").bind(kid, id),
    env.DB.prepare("UPDATE bot_conversations SET okunmadi = 0 WHERE id = ? AND bot_id = ?").bind(kid, id),
  ]);
  const lead = l?.results?.[0];
  return botOk(origin, {
    konusma: { ...konusmaOzet(r, now), okunmadi: 0 }, mesajlar: (m?.results || []).map(mesajCikti), lead: lead ? leadCikti(lead) : null,
  });
}

async function botDevir(req, env, origin, h, id, kid, now = Date.now()) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  if (typeof g.devir !== "boolean") return gecersiz(origin, "devir");
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const r = await env.DB.prepare("SELECT devir FROM bot_conversations WHERE id = ? AND bot_id = ?").bind(kid, id).first();
  if (!r) return bulunamadi(origin);
  const yeni = g.devir ? 1 : 0;
  if (Number(r.devir) !== yeni) {
    const olay = g.devir ? "devir_acildi" : "devir_kapandi";
    await env.DB.batch([
      env.DB.prepare("UPDATE bot_conversations SET devir = ?, updated_at = datetime('now') WHERE id = ? AND bot_id = ?").bind(yeni, kid, id),
      env.DB.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak) VALUES (?, ?, 'sistem', ?, ?)").bind(kid, id, olay, olay),
    ]);
  }
  const s = await env.DB.prepare(`${KONUSMA_SEC} WHERE c.id = ? AND c.bot_id = ?`).bind(kid, id).first();
  return botOk(origin, { konusma: konusmaOzet(s, now) });
}

// ---------- gelen kutusu: insan cevabı + durum (0034) ----------
// POST /gen/bot/:id/konusma/:kid/cevap {metin} — sahibin konuşmaya yazdığı ekip mesajı (rol 'insan').
// Sahiplik: konuşma → bot (bot_id) → kullanıcı (botSahip). Cevap devri açar (bot susar, cevapla adım 1); "Bota geri bırak" =
// /devir {devir:false}. Devir KENDİLİĞİNDEN kapanmaz: mevcut devir davranışıyla aynı; ziyaretçi ekiple yazışırken botun araya
// girmesi kafa karıştırır; takip "Cevap bekleyen" filtresi + devir e-postasıyla yapılır.
// Web: mesaj kaydedilir, widget /bot/w/:key/yeni yoklamasıyla görür. IG: yalnız Meta'nın 24 saat penceresinde Send API ile;
// pencere dışı → 409 ig_pencere (kayıt yok); token yok/çözülemedi → 409 ig_token (kayıt yok); diğer gönderim hatası mesajın
// hata alanında saklanır (panel uyarı gösterir; konuşma durumu değişmez). Bot ya da kanal kapalı / plan dışı → 409 kanal_kapali.
export const INSAN_METIN_MAX = 1000;
async function botKonusmaCevap(req, env, origin, h, id, kid, now, io = {}) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  if (typeof g.metin !== "string") return gecersiz(origin, "metin", g.metin === undefined || g.metin === null ? "bos" : "gecersiz");
  const metin = temiz(g.metin).trim();
  if (!metin) return gecersiz(origin, "metin", "bos");
  if (metin.length > INSAN_METIN_MAX) return gecersiz(origin, "metin", "uzun");
  const bot = await botSahip(env, h, id);
  if (!bot) return bulunamadi(origin);
  const k = await env.DB.prepare("SELECT * FROM bot_conversations WHERE id = ? AND bot_id = ?").bind(kid, id).first();
  if (!k) return bulunamadi(origin);
  if (h.limits.deneme_bitti) return botFail(origin, 403, "deneme_bitti");
  if (!("son_rol" in k)) return botFail(origin, 503, "not_ready");
  // bot/kanal kapalı ya da plan dışıysa cevap ziyaretçiye ulaşmaz (widget /yeni 409 kapali; IG webhook botu bulmaz): kayıt yok
  const ig = k.kanal === "ig";
  if (!Number(bot.aktif) || !Number(ig ? bot.ig_aktif : bot.web_aktif) || (await botPlanDisi(env, h.user, h.limits, id)))
    return botFail(origin, 409, "kanal_kapali");
  if (ig && !igPencere(k, now).acik) return botFail(origin, 409, "ig_pencere");
  // IG token hız kotasından ÖNCE çözülür: bağlantı kopukken denemeler dakikalık hakkı yemez
  let igTok = null;
  if (ig && !(igTok = await igInsanToken(env, bot))) return botFail(origin, 409, "ig_token");
  // hız: bic (hesap başına dakikalık)
  const day = genDay(now), dk = new Date(now + 3 * 3600e3).toISOString().slice(11, 16);
  const hk = await keyOf(env, day, "bic", `${h.user.id}|${dk}`);
  const hz = await reserve(env.DB, day, [{ name: "bic", kind: "ic", key: hk, inc: 1, max: BOT_HIZ.INSAN_DAKIKA }]);
  if (!hz.ok) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: 60 });
  let hata = null;
  if (ig) {
    hata = await igInsanGonder(env, bot, k.dis_id, metin, io, igTok);
    // Graph 190 (token süresi dolmuş/iptal) = bağlantı geçersiz: kayıt yok, panel yeniden bağla der
    if (hata === "ig_token" || hata === "token") return botFail(origin, 409, "ig_token");
  }
  const db = env.DB;
  const q = [];
  let ix;
  if (hata) {
    // iletilemedi (ör. ig_10 pencere, ig_551, ağ): mesaj hata koduyla saklanır (panel uyarı gösterir) ama konuşma "ekip cevapladı"
    // sayılmaz: devir/son_rol/durum/son_mesaj değişmez, sistem satırı yok; ziyaretçi hâlâ cevap bekler
    ix = q.push(db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, hata) VALUES (?, ?, 'insan', ?, ?) RETURNING *")
      .bind(kid, id, metin, hata)) - 1;
    q.push(db.prepare(`UPDATE bot_conversations SET okunmadi = 0, mesaj_sayisi = mesaj_sayisi + 1, updated_at = datetime('now')
      WHERE id = ? AND bot_id = ?`).bind(kid, id));
  } else {
    // ekip devraldı: 'devralindi' (ziyaretçinin "insanla konuş" isteği olan devir_acildi'den ayrı; devir istatistiğine sayılmaz)
    if (Number(k.devir) !== 1)
      q.push(db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak) VALUES (?, ?, 'sistem', 'devralindi', 'devralindi')").bind(kid, id));
    ix = q.push(db.prepare("INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, hata) VALUES (?, ?, 'insan', ?, NULL) RETURNING *")
      .bind(kid, id, metin)) - 1;
    q.push(db.prepare(`UPDATE bot_conversations SET devir = 1, son_rol = 'insan', durum = 'acik', okunmadi = 0,
      mesaj_sayisi = mesaj_sayisi + 1, son_mesaj = ?, updated_at = datetime('now') WHERE id = ? AND bot_id = ?`).bind(metin.slice(0, 120), kid, id));
  }
  q.push(db.prepare(`${KONUSMA_SEC} WHERE c.id = ? AND c.bot_id = ?`).bind(kid, id));
  const sonuc = await db.batch(q);
  return botOk(origin, { mesaj: mesajCikti(sonuc[ix].results[0]), konusma: konusmaOzet(sonuc[q.length - 1].results[0], now) });
}

// POST /gen/bot/:id/konusma/:kid/durum {durum?: "acik"|"cozuldu", okundu?: boolean} — en az biri.
async function botKonusmaDurum(req, env, origin, h, id, kid, now) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  const durumVar = g.durum !== undefined && g.durum !== null, okVar = g.okundu !== undefined && g.okundu !== null;
  if (!durumVar && !okVar) return gecersiz(origin, "durum", "bos");
  if (durumVar && !["acik", "cozuldu"].includes(g.durum)) return gecersiz(origin, "durum");
  if (okVar && typeof g.okundu !== "boolean") return gecersiz(origin, "okundu");
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const set = [], a = [];
  if (durumVar) { set.push("durum = ?"); a.push(g.durum); }
  if (okVar) set.push(g.okundu ? "okunmadi = 0" : "okunmadi = MAX(1, okunmadi)");
  const r = await env.DB.prepare(`UPDATE bot_conversations SET ${set.join(", ")} WHERE id = ? AND bot_id = ?`).bind(...a, kid, id).run();
  if (!Number(r?.meta?.changes)) return bulunamadi(origin);
  const s = await env.DB.prepare(`${KONUSMA_SEC} WHERE c.id = ? AND c.bot_id = ?`).bind(kid, id).first();
  return botOk(origin, { konusma: konusmaOzet(s, now) });
}

async function botKonusmaSil(req, env, origin, h, id, kid) {
  const { res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const r = await env.DB.prepare("SELECT id FROM bot_conversations WHERE id = ? AND bot_id = ?").bind(kid, id).first();
  if (!r) return bulunamadi(origin);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM bot_messages WHERE konusma_id = ?").bind(kid),
    env.DB.prepare("UPDATE bot_leads SET konusma_id = NULL WHERE konusma_id = ?").bind(kid),
    env.DB.prepare("DELETE FROM bot_conversations WHERE id = ? AND bot_id = ?").bind(kid, id),
  ]);
  return botOk(origin);
}

// ---------- leadler ----------
async function botLeadler(env, origin, h, id, url) {
  const durum = secim(url, "durum", ["yeni", "islendi"]); if (durum.hata) return gecersiz(origin, "durum");
  const ofset = botOfset(url); if (ofset === null) return gecersiz(origin, "ofset");
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const w = durum.v ? " AND durum = ?" : "", a = durum.v ? [id, durum.v] : [id];
  const [l, t] = await env.DB.batch([
    env.DB.prepare(`SELECT * FROM bot_leads WHERE bot_id = ?${w} ORDER BY id DESC LIMIT 101 OFFSET ?`).bind(...a, ofset),
    env.DB.prepare(`SELECT COUNT(*) AS n FROM bot_leads WHERE bot_id = ?${w}`).bind(...a),
  ]);
  const rows = l?.results || [];
  const devam = rows.length > 100 && ofset + 100 <= OFSET_MAX ? ofset + 100 : null;
  return botOk(origin, { leadler: rows.slice(0, 100).map(leadCikti), toplam: Number(t?.results?.[0]?.n) || 0, devam });
}

async function botLeadDurum(req, env, origin, h, id, lid) {
  const { g, res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  if (!["yeni", "islendi"].includes(g.durum)) return gecersiz(origin, "durum");
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const r = await env.DB.prepare("UPDATE bot_leads SET durum = ? WHERE id = ? AND bot_id = ? RETURNING *").bind(g.durum, lid, id).first();
  return r ? botOk(origin, { lead: leadCikti(r) }) : bulunamadi(origin);
}

async function botLeadSil(req, env, origin, h, id, lid) {
  const { res } = await botReadBody(req, BOT_BODY_MAX.kucuk, origin);
  if (res) return res;
  if (!(await botSahip(env, h, id))) return bulunamadi(origin);
  const r = await env.DB.prepare("DELETE FROM bot_leads WHERE id = ? AND bot_id = ? RETURNING id").bind(lid, id).first();
  return r ? botOk(origin) : bulunamadi(origin);
}

// ---------- istatistik (§7.7) ----------
const sqlZaman = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");

// C8: oncekiAlt = önceki dönemin başı. Önceki dönem [oncekiAlt, alt) — bitişi şimdiki dönemin başı (alt), çakışma yok;
// uzunluğu şimdiki dönemle eşit (now − alt; bugün yarım gün olduğundan önceki dönem de aynı sürede biter, kıyas adil kalır).
export function istatGunler(now, gun) {
  const bugun = genDay(now), t0 = Date.parse(bugun + "T00:00:00Z");
  const gunler = [];
  for (let i = gun - 1; i >= 0; i--) gunler.push(new Date(t0 - i * 864e5).toISOString().slice(0, 10));
  // UTC+3 gün başı → UTC alt sınır
  const altMs = Date.parse(gunler[0] + "T00:00:00Z") - 3 * 3600e3;
  return { gunler, alt: sqlZaman(altMs), oncekiAlt: sqlZaman(altMs - Math.max(0, now - altMs)) };
}

async function botIstatistik(env, origin, h, id, url, now) {
  const gs = url.searchParams.get("gun");
  const gun = gs === null || gs === "" ? 30 : Number(gs);
  if (![7, 30, 90].includes(gun) || (gs && !/^\d+$/.test(gs))) return gecersiz(origin, "gun");
  const row = await botSahip(env, h, id);
  if (!row) return bulunamadi(origin);
  const { gunler, alt, oncekiAlt: oAlt } = istatGunler(now, gun);
  // C8 inceleme: önceki dönem eksiksiz değilse onceki hiç gönderilmez (istemci bugünkü görünüme düşer), sahte artış çizilmez:
  //  (1) saklama — mesajlar ve konuşmalar BOT_SAKLAMA_GUN (90) günde silinir, lead'ler 365 günde; oncekiAlt bu sınırdan eskiyse
  //      (pratikte gun=90: önceki dönem 90–180 gün önce) mesaj sayıları ~0, lead gerçek olur → "Konuşma +%9.833" gibi yanlış kıyas;
  //  (2) bot önceki dönemin ortasında kurulmuşsa (chatbots.created_at > oncekiAlt) önceki dönem kısa kalır, kıyas şişer.
  // Kıyas yoksa ?3 = alt: önceki aralık boş, sorgular C8 öncesiyle aynı satırları tarar (90 günde ek D1 okuması yok).
  const oncekiVar = Date.parse(oAlt.replace(" ", "T") + "Z") >= now - BOT_SAKLAMA_GUN * 864e5 && !(row.created_at && String(row.created_at) > oAlt);
  const oncekiAlt = oncekiVar ? oAlt : alt;
  // C8: aynı sorgu iki aralığı birden sayar (ek sorgu yok). o=1 → önceki dönem [?3, ?2): günlere bölünmez (g NULL), tek öbek;
  // o=0 → şimdiki dönem, eskisi gibi gün gün. Aralık bot_msg_istat (bot_id, created_at) indeksinde tek tarama.
  const [say, niy, esl] = await env.DB.batch([
    env.DB.prepare(`SELECT created_at < ?2 AS o, CASE WHEN created_at >= ?2 THEN date(created_at, '+3 hours') END AS g, rol AS r, kaynak AS k,
        COUNT(*) AS n FROM bot_messages WHERE bot_id = ?1 AND created_at >= ?3 GROUP BY o, g, r, k
      UNION ALL SELECT created_at < ?2, CASE WHEN created_at >= ?2 THEN date(created_at, '+3 hours') END, 'lead', NULL, COUNT(*) FROM bot_leads
        WHERE bot_id = ?1 AND created_at >= ?3 GROUP BY created_at < ?2, CASE WHEN created_at >= ?2 THEN date(created_at, '+3 hours') END
      UNION ALL SELECT created_at < ?2, NULL, 'konusma', NULL, COUNT(*) FROM bot_conversations WHERE bot_id = ?1 AND created_at >= ?3
        GROUP BY created_at < ?2`).bind(id, alt, oncekiAlt),
    env.DB.prepare(`SELECT niyet AS k, COUNT(*) AS n FROM bot_messages WHERE bot_id = ? AND rol = 'bot' AND niyet IS NOT NULL
      AND created_at >= ? GROUP BY niyet ORDER BY n DESC, niyet ASC LIMIT 10`).bind(id, alt),
    env.DB.prepare(`SELECT substr(metin, 1, 200) AS metin, created_at FROM bot_messages WHERE bot_id = ? AND rol = 'kullanici'
      AND kaynak = 'eslesmedi' AND created_at >= ? ORDER BY id DESC LIMIT 20`).bind(id, alt),
  ]);
  const bos = () => ({ gelen: 0, hazir: 0, ai: 0, geri: 0, lead: 0 });
  const gunluk = new Map(gunler.map(g => [g, { gun: g, ...bos() }]));
  const topBos = () => ({ konusma: 0, gelen: 0, hazir: 0, ai: 0, geri: 0, kota: 0, devir: 0, lead: 0, eslesme_orani: 0 });
  const toplam = topBos(), oTop = topBos();
  for (const x of say?.results || []) {
    const n = Number(x.n) || 0, once = Number(x.o) === 1, hedef = once ? oTop : toplam, gk = !once && x.g ? gunluk.get(x.g) : null;
    let alan = null;
    if (x.r === "konusma") { hedef.konusma += n; continue; }
    if (x.r === "lead") alan = "lead";
    else if (x.r === "kullanici") alan = "gelen";
    else if (x.r === "bot" && ["hazir", "ai", "geri", "kota"].includes(x.k)) alan = x.k;
    else if (x.r === "sistem" && x.k === "devir_acildi") alan = "devir";
    if (!alan) continue;
    hedef[alan] += n;
    if (gk && alan in gk) gk[alan] += n;
  }
  for (const t of [toplam, oTop]) {
    const payda = t.hazir + t.ai + t.geri + t.kota;
    t.eslesme_orani = payda ? Math.round(((t.hazir + t.ai) / payda) * 1000) / 1000 : 0;
  }
  const adlar = new Map(botJsonAl(row.niyetler, []).filter(n => n?.k).map(n => [n.k, n.ad || n.k]));
  const niyetler = (niy?.results || []).map(x => ({ k: x.k, ad: adlar.get(x.k) || x.k, n: Number(x.n) || 0 }));
  const eslesmeyen = (esl?.results || []).map(x => ({ metin: x.metin, created_at: x.created_at }));
  const kota = await botKota(env, h.user, h.limits, now);
  const puan = await botPuanIstat(env, id, alt, oncekiAlt);
  // C8: isteğe bağlı onceki — şimdiki alanlarla aynı anahtarlar (toplam, puan); mevcut alanlar birebir aynı kalır
  const govde = { gun, gunluk: [...gunluk.values()], toplam, niyetler, eslesmeyen, kota, puan: puan && puan.simdi };
  if (oncekiVar) govde.onceki = { toplam: oTop, puan: puan && puan.onceki };
  return botOk(origin, govde);
}

// 0035: dönemde (puan_at ≥ alt) puanlanan konuşmalar → { ortalama (1 ondalık; yoksa null), puanlanan, dagilim {"1".."5"} }.
// Ayrı sorgu (istatistik batch'inde değil): göç öncesi "no such column" yalnız bu alanı null yapar, istatistiğin geri kalanı döner.
// Tarama yalnız bu botun konuşmalarında (bot_conv_liste indeksi bot_id ile başlar).
// C8: aynı sorgu önceki dönemi [oncekiAlt, alt) de sayar (o=1) → { simdi, onceki }; göç öncesi null.
const puanYuvarla = v => Math.round(Number(v) * 10) / 10;
async function botPuanIstat(env, id, alt, oncekiAlt) {
  const r = await env.DB.prepare(`SELECT puan_at < ?2 AS o, puan AS p, COUNT(*) AS n FROM bot_conversations
    WHERE bot_id = ?1 AND puan IS NOT NULL AND puan_at >= ?3 GROUP BY o, puan`).bind(id, alt, oncekiAlt).all()
    .then(x => x.results || [], e => { if (notReadyErr(e)) return null; throw e; });
  if (!r) return null;
  const ozet = once => {
    const dagilim = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let n = 0, t = 0;
    for (const x of r) {
      if ((Number(x.o) === 1) !== once) continue;
      const p = Number(x.p), k = Number(x.n) || 0; if (!(p in dagilim)) continue; dagilim[p] += k; n += k; t += p * k;
    }
    return { ortalama: n ? puanYuvarla(t / n) : null, puanlanan: n, dagilim };
  };
  return { simdi: ozet(false), onceki: ozet(true) };
}

// ---------- §9 web widget — herkese açık uçlar (/bot/w/:key/config|mesaj|lead|yeni|puan) ----------
const WK_RE = /^wk_[A-Za-z0-9_-]{24}$/;
const OTURUM_RE = /^s_[A-Za-z0-9_-]{22}$/;
const b64url = u8 => btoa(String.fromCharCode(...u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const yeniOturum = () => "s_" + b64url(crypto.getRandomValues(new Uint8Array(16)));
const W_HDR = origin => ({ "content-type": "application/json", "cache-control": "no-store", "access-control-allow-origin": origin, vary: "Origin" });
// Origin doğrulanmadan dönen widget hataları (bilinmeyen anahtar, kapalı servis, izinsiz alan) "*" ile okunabilir olmalı:
// yoksa sohbet.js hatayı göremez, yalnız "ağ hatası" görür. Gövde sır içermez; kimlik bilgisi (cookie) kullanılmaz.
const wHata = (status, error) => new Response(JSON.stringify({ ok: false, error }), { status, headers: W_HDR("*") });

// §9.1: ham Origin, botun web_alanlar listesine göre. localhost/127.0.0.1 http olabilir ama listede olmalı.
export function botOriginIzinli(origin, alanlar) {
  if (typeof origin !== "string" || !origin || !Array.isArray(alanlar) || !alanlar.length) return false;
  let u;
  try { u = new URL(origin); } catch { return false; }
  if (u.origin !== origin) return false;
  const h = u.hostname.toLowerCase();
  const yerel = h === "localhost" || h === "127.0.0.1";
  if (!(u.protocol === "https:" || (yerel && u.protocol === "http:"))) return false;
  for (const a0 of alanlar) {
    if (typeof a0 !== "string" || !a0) continue;
    const a = a0.toLowerCase();
    if (a.startsWith("*.")) { const x = a.slice(2); if (x && (h === x || h.endsWith("." + x))) return true; }
    else if (h === a || h === "www." + a) return true;
  }
  return false;
}

// C20 (A-21/7, göç 0057): kurulum doğrulama. Widget'ın /config isteği izinli Origin'den geldiyse botun web_son_gorulme (UTC) ve
// web_son_alan (yalnız hostname) sütunlarını yazar. D1 yazım sınırı için en çok GORULME_DK dakikada bir: önce satırdaki değerle JS'te,
// sonra yarışa karşı SQL koşulunda. localhost/127.0.0.1/IP, panelin kendi alanı (önizleme/test) ve göç öncesi (sütun yok) yazmaz.
// Yazım /config yanıtını beklemez ve bozmaz (waitUntil + catch).
export const GORULME_DK = 10;
// Eşik SQL'e GORULME_DK'den hesaplanıp bağlanır (iki yerde ayrı sabit yok). web_anahtar koşulu: anahtar yenilenirken okunmuş eski
// anahtarlı bir istek, sıfırlamadan sonra görülmeyi geri yazamaz
const GORULME_YAZ = `UPDATE chatbots SET web_son_gorulme = datetime(?, 'unixepoch'), web_son_alan = ?
  WHERE id = ? AND web_anahtar = ? AND (web_son_gorulme IS NULL OR web_son_gorulme < datetime(?, 'unixepoch'))`;
const GORULME_DISI = new Set(["app.socialmediacorner.co"]);
// izinli (botOriginIzinli geçmiş) Origin → yazılacak alan adı; yazılmayacaksa null
export function gorulmeAlani(origin) {
  let u;
  try { u = new URL(origin); } catch { return null; }
  if (u.protocol !== "https:") return null;
  const h = u.hostname.toLowerCase().replace(/\.$/, "");
  if (!h || h === "localhost" || h.endsWith(".localhost") || /^\d{1,3}(\.\d{1,3}){3}$/.test(h) || h.includes(":") || h.startsWith("[")) return null;
  if (GORULME_DISI.has(h)) return null;
  return h;
}
function botGorulmeYaz(env, ctx, bot, origin, now) {
  if (bot.web_son_gorulme === undefined) return; // 0057 uygulanmadı
  const alan = gorulmeAlani(origin);
  if (!alan) return;
  const son = bot.web_son_gorulme ? Date.parse(String(bot.web_son_gorulme).replace(" ", "T") + "Z") : NaN;
  if (Number.isFinite(son) && now - son < GORULME_DK * 60e3) return;
  const sn = Math.floor(now / 1000);
  const p = env.DB.prepare(GORULME_YAZ).bind(sn, alan, bot.id, bot.web_anahtar, sn - GORULME_DK * 60).run()
    .catch(e => console.log(`bot gorulme ${bot.id} ${String(e?.message || e).slice(0, 120)}`));
  if (ctx?.waitUntil) ctx.waitUntil(p);
  else return p;
}

const W_BOT_SEC = `SELECT b.*, u.plan AS u_plan, u.plan_limits AS u_plan_limits, u.created_at AS u_created_at, u.site AS u_site,
  (SELECT COUNT(*) FROM chatbots x WHERE x.user_id = b.user_id AND x.id < b.id) AS sira_no
  FROM chatbots b JOIN users u ON u.id = b.user_id WHERE b.web_anahtar = ?`;
// botcfg (26.12 canlı CPU): b.* niyetler + dizin + bilgi taşır (canlıda satır başına ≈ 60 KB); D1 yanıtı her istekte JSON'dan çözülür.
// Bu metinler yalnız cevap/lead üreten uçlarda (POST mesaj, POST lead) gerekir. OPTIONS yalnız izinli alanları okur; config, yeni,
// puan ve uyuşmayan yöntem/uç W_BOT_KISA ile (kapı + config alanları). Satır seçimi (JOIN users, web_anahtar), kapılar ve yanıtlar
// birebir aynı; yalnız taşınan sütunlar azalır. W_BOT_KISA web_son_gorulme'yi (0057) adıyla ister: göç öncesi "no such column" →
// W_BOT_SEC'e düşülür (eski davranış: görülme yazılmaz). Düşüş yalıtım başına bir kez "bot w kisa dusus" kaydı yazar (yalnız D1 hata
// metni, kişisel veri yok): ileride KISA'daki bir sütun yeniden adlandırılırsa kazanç sessizce kaybolmasın, log izleyici yakalasın.
// Bu uçlarda (OPTIONS/config/yeni/puan) yeni bir bot alanı okursan sütunu W_BOT_KISA'ya (OPTIONS için W_BOT_ON) ekle; chatbot-botcfg
// Proxy testi yalnız sınanan dalları yakalar.
const W_BOT_ON = "SELECT b.web_alanlar FROM chatbots b JOIN users u ON u.id = b.user_id WHERE b.web_anahtar = ?";
const W_BOT_KISA = `SELECT b.id, b.user_id, b.ad, b.dil, b.aktif, b.web_aktif, b.web_anahtar, b.web_alanlar, b.web_gorunum, b.karsilama, b.menu,
  b.bulunamazsa, b.web_son_gorulme, u.plan AS u_plan, u.plan_limits AS u_plan_limits, u.created_at AS u_created_at, u.site AS u_site,
  (SELECT COUNT(*) FROM chatbots x WHERE x.user_id = b.user_id AND x.id < b.id) AS sira_no
  FROM chatbots b JOIN users u ON u.id = b.user_id WHERE b.web_anahtar = ?`;
// tam: POST mesaj/lead (cevapla, bildirim bütün satırı kullanır)
export const wBotSql = (method, uc) => method === "OPTIONS" ? W_BOT_ON : method === "POST" && (uc === "mesaj" || uc === "lead") ? W_BOT_SEC : W_BOT_KISA;
let wKisaDusuldu = false;
export const _wKisaSifirla = () => { wKisaDusuldu = false; }; // yalnız test
async function wBotOku(env, key, sql) {
  if (sql !== W_BOT_KISA) return env.DB.prepare(sql).bind(key).first();
  try { return await env.DB.prepare(sql).bind(key).first(); }
  catch (e) {
    if (!notReadyErr(e)) throw e;
    if (!wKisaDusuldu) { wKisaDusuldu = true; console.log(`bot w kisa dusus ${String(e?.message || e).slice(0, 120)}`); }
    return env.DB.prepare(W_BOT_SEC).bind(key).first();
  }
}

// §5.2 widget hız sınırları; tek reserve (UTC+3 gün). tur: "mesaj" | "lead" | "yeni" (konuşma açma) | "guncel" | "puan". oturum yeni ise bwo atlanır.
// IPv6 /48 öneki (ipPrefix /64 verir; tek kullanıcı /48'in 65536 /64'ünü dolaşarak IP sınırlarını aşmasın). IPv4: null.
export function ip48(ip) {
  const p = ipPrefix(ip);
  return p.endsWith("::/64") ? p.split(":").slice(0, 3).join(":") + "::/48" : null;
}
// /48 sınırları /64 sınırının KAT katı (aynı /48'de birkaç gerçek ziyaretçi olabilir)
export const BOT_HIZ48 = { KAT: 5 };
async function botWidgetHiz(env, bot, ip, oturum, tur, now) {
  const day = genDay(now), dk = new Date(now + 3 * 3600e3).toISOString().slice(11, 16), p = ipPrefix(ip), p48 = ip48(ip), K = BOT_HIZ48.KAT;
  const it = [{ name: "wm", kind: "wm", key: await keyOf(env, day, "bwm", `${bot.id}|${p}|${dk}`), inc: 1, max: BOT_HIZ.W_DAKIKA }];
  if (tur === "lead") {
    it.push({ name: "wl", kind: "wl", key: await keyOf(env, day, "bwl", p), inc: 1, max: BOT_HIZ.W_LEAD_GUN });
    if (p48) it.push({ name: "wl48", kind: "wl", key: await keyOf(env, day, "bwl48", p48), inc: 1, max: BOT_HIZ.W_LEAD_GUN * K });
  } else if (tur === "mesaj") {
    it.push({ name: "wi", kind: "wi", key: await keyOf(env, day, "bwi", p), inc: 1, max: BOT_HIZ.W_IP_GUN });
    if (p48) it.push({ name: "wi48", kind: "wi", key: await keyOf(env, day, "bwi48", p48), inc: 1, max: BOT_HIZ.W_IP_GUN * K });
    it.push({ name: "wb", kind: "wb", key: await keyOf(env, day, "bwb", String(bot.id)), inc: 1, max: BOT_HIZ.W_BOT_GUN });
    if (oturum) it.push({ name: "wo", kind: "wo", key: await keyOf(env, day, "bwo", oturum), inc: 1, max: BOT_HIZ.W_OTURUM_GUN });
  } else if (tur === "yeni") {
    it[0] = { name: "wy", kind: "wy", key: await keyOf(env, day, "bwy", `${bot.id}|${p}`), inc: 1, max: BOT_HIZ.W_YENI_OTURUM_GUN };
    if (p48) it.push({ name: "wy48", kind: "wy", key: await keyOf(env, day, "bwy48", `${bot.id}|${p48}`), inc: 1, max: BOT_HIZ.W_YENI_OTURUM_GUN * K });
  }
  // tur "guncel" (aynı konuşmada lead düzeltme) ve "puan" (sohbet puanı): yalnız dakika sınırı
  const r = await reserve(env.DB, day, it);
  return r.ok ? null : (r.failed.includes("wm") ? 60 : 3600);
}

// io (yalnız test): now, fetch (AI), ip. Canlıda ip = cf-connecting-ip.
export async function botWidgetRoute(req, env, ctx, io = {}) {
  const url = new URL(req.url);
  const parca = url.pathname.slice("/bot/w/".length).split("/");
  const key = parca[0] || "", uc = parca.slice(1).join("/");
  const onIstek = req.method === "OPTIONS";
  if (!WK_RE.test(key)) return onIstek ? botFail(null, 404, "bulunamadi") : wHata(404, "bulunamadi");
  if (!(env.BOT_ENABLED === "1" && env.DB && env.GEN_SALT && env.ACCOUNTS_ENABLED === "1")) return onIstek ? botFail(null, 503, "not_ready") : wHata(503, "not_ready");
  const ham = req.headers.get("origin");
  const ip = io.ip ?? (req.headers.get("cf-connecting-ip") || "");
  // /yeni yoklaması: IP öneki sınırı D1'e gitmeden (rastgele oturumla oturum sınırını dolaşıp okuma yükü bindirmek kapanır)
  if (uc === "yeni" && req.method === "POST" && wYeniIpHiz(ip, io.now ?? Date.now())) return wHata(429, "hiz");
  let origin = null;
  try {
    const bot = await wBotOku(env, key, wBotSql(req.method, uc));
    if (!bot) return onIstek ? botFail(null, 404, "bulunamadi") : wHata(404, "bulunamadi");
    // OPTIONS izinsiz alanda ACAO almaz (ön istek düşer); GET/POST yanıtı ise okunabilir hata döner, işlem yapılmaz
    if (!botOriginIzinli(ham, botJsonAl(bot.web_alanlar, []))) return onIstek ? botFail(null, 403, "origin") : wHata(403, "origin");
    origin = ham;
    const m = req.method;
    if (m === "OPTIONS") return new Response(null, { status: 204, headers: { ...W_HDR(origin),
      "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", "access-control-max-age": "600" } });
    const yer = { config: "GET", mesaj: "POST", lead: "POST", yeni: "POST", puan: "POST" }[uc];
    if (!yer) return botFail(origin, 404, "bulunamadi");
    if (m !== yer) return botFail(origin, 405, "method");
    const now = io.now ?? Date.now();
    const user = { id: bot.user_id, plan: bot.u_plan, plan_limits: bot.u_plan_limits, created_at: bot.u_created_at, site: bot.u_site };
    const limits = botLimits(user, now);
    const kapali = !limits || limits.deneme_bitti || !Number(bot.aktif) || !Number(bot.web_aktif) || Number(bot.sira_no) >= Number(limits.bot);
    if (uc === "config") {
      // C20: kod sitede yüklü (bot kapalı olsa da) → son görülme; yanıt biçimi aynı
      try { const p = botGorulmeYaz(env, ctx, bot, origin, now); if (p) await p; } catch (e) { console.log(`bot gorulme ${bot.id} ${String(e?.message || e).slice(0, 120)}`); }
      if (kapali) return botOk(origin, { aktif: false });
      const dil = bot.dil === "en" ? "en" : "tr";
      return botOk(origin, { aktif: true, bot: {
        ad: bot.ad, dil, karsilama: { metin: bot.karsilama || metinAl(dil, "karsilama"), butonlar: jsonDizi(bot.menu) },
        gorunum: { ...GORUNUM0, ...botJsonAl(bot.web_gorunum, {}) }, lead: bot.bulunamazsa === "lead" || bot.bulunamazsa === "ikisi" } });
    }
    if (kapali) return botFail(origin, 409, "kapali");
    const { g, res } = await botReadBody(req, BOT_BODY_MAX.widget, origin);
    if (res) return res;
    const oturum0 = typeof g.oturum === "string" && OTURUM_RE.test(g.oturum) ? g.oturum : null;
    if (uc === "yeni") return await botWYeni(env, origin, bot, g, oturum0, now);
    if (uc === "puan") return await botWPuan(env, origin, bot, g, ip, oturum0, now);
    const c = { env, user, limits, now, io, ctx, kaynak: origin }; // kaynak: izinli Origin (bildirim e-postasında "Sayfa")
    return uc === "mesaj" ? await botWMesaj(env, origin, bot, c, g, ip, oturum0) : await botWLead(env, origin, bot, c, g, ip, oturum0);
  } catch (e) {
    if (notReadyErr(e)) return origin ? botFail(origin, 503, "not_ready") : wHata(503, "not_ready");
    console.log(`bot w ${uc.slice(0, 10)} ${String(e?.message || e).slice(0, 120)}`);
    return origin ? botFail(origin, 500, "server") : wHata(500, "server");
  }
}

const KONUSMA_W = "SELECT * FROM bot_conversations WHERE bot_id = ? AND kanal = 'web' AND dis_id = ?";

async function botWMesaj(env, origin, bot, c, g, ip, oturum0) {
  const metinVar = g.metin !== undefined && g.metin !== null, butonVar = g.buton !== undefined && g.buton !== null;
  if (metinVar === butonVar) return gecersiz(origin, metinVar ? "buton" : "metin", metinVar ? "fazla" : "bos");
  let girdi;
  if (metinVar) {
    if (typeof g.metin !== "string") return gecersiz(origin, "metin");
    const t = temiz(g.metin).trim();
    if (!t) return gecersiz(origin, "metin", "bos");
    if (t.length > BOT_LIM.MESAJ) return gecersiz(origin, "metin", "uzun");
    girdi = { metin: t };
  } else {
    if (typeof g.buton !== "string" || !g.buton || g.buton.length > 80) return gecersiz(origin, "buton");
    girdi = { buton: g.buton };
  }
  const ra = await botWidgetHiz(env, bot, ip, oturum0, "mesaj", c.now);
  if (ra) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: ra });
  let konusma = oturum0 ? await env.DB.prepare(KONUSMA_W).bind(bot.id, oturum0).first() : null;
  if (!konusma) {
    // oturumsuz (ya da bilinmeyen oturumlu) her mesaj yeni konuşma açar: bot|IP öneki başına günlük sınır
    const ry = await botWidgetHiz(env, bot, ip, null, "yeni", c.now);
    if (ry) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: ry });
    const dil = bot.dil === "en" ? "en" : "tr";
    konusma = await env.DB.prepare("INSERT INTO bot_conversations (bot_id, kanal, dis_id, dil) VALUES (?, 'web', ?, ?) RETURNING *")
      .bind(bot.id, yeniOturum(), dil).first();
  }
  const s = await cevapla(c, bot, konusma, girdi, { kanal: "web" });
  // lead_mod yalnız doluyken (eski widget'lar alanı görmezden gelir; eski yanıt biçimi değişmez)
  return botOk(origin, { oturum: konusma.dis_id, cevaplar: s.cevaplar, devir: s.devir, lead_iste: s.lead_iste,
    ...(s.lead_mod ? { lead_mod: s.lead_mod } : {}) });
}

// Ziyaretçi yoklaması (sohbet.js pencere açık + sekme görünürken 5→30 sn): oturuma ait yalnız 'insan' (ekip) mesajları, son_id'den sonrası.
// Ucuz tutulur (ücretsiz plan 10 ms CPU): D1'e yazma yok, tek SELECT; hız sınırı isolate içi Map: önce IP öneki başına dakikada
// W_YENI_IP_DAKIKA (D1'den önce, botWidgetRoute), sonra oturum başına dakikada W_YENI_DAKIKA (yalnız var olan oturum sayılır).
// Map'ler 5000 anahtarı aşınca toptan temizlenir (O(1); dakika anahtarın parçası, eski dakikalar zaten geçersiz).
// Oturum kimliği s_… 22 rastgele karakter: yalnız sahibi bilir; yabancı/eskimiş oturum → 404 (widget yalnız yoklamayı durdurur; eski worker canlıyken de oturum silinmez).
const W_YENI_SAY = new Map(), W_YENI_IP = new Map(), W_MAP_MAX = 5000;
export const _wYeniSifirla = () => { W_YENI_SAY.clear(); W_YENI_IP.clear(); }; // yalnız test
function wSay(map, k) {
  if (map.size >= W_MAP_MAX && !map.has(k)) map.clear();
  const n = (map.get(k) || 0) + 1;
  map.set(k, n);
  return n;
}
function wYeniIpHiz(ip, now) {
  const dk = Math.floor(now / 60000), p48 = ip48(ip);
  if (wSay(W_YENI_IP, dk + "|" + ipPrefix(ip)) > BOT_HIZ.W_YENI_IP_DAKIKA) return true;
  return p48 ? wSay(W_YENI_IP, dk + "|" + p48) > BOT_HIZ.W_YENI_IP_DAKIKA * BOT_HIZ48.KAT : false;
}
async function botWYeni(env, origin, bot, g, oturum0, now) {
  if (!oturum0) return bulunamadi(origin);
  const son = g.son_id === undefined || g.son_id === null ? 0 : g.son_id;
  if (!Number.isSafeInteger(son) || son < 0) return gecersiz(origin, "son_id");
  const sk = Math.floor(now / 60000) + "|" + bot.id + "|" + oturum0;
  if ((W_YENI_SAY.get(sk) || 0) >= BOT_HIZ.W_YENI_DAKIKA) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: 60 });
  const { results } = await env.DB.prepare(`SELECT c.devir, m.id, m.metin, m.created_at FROM bot_conversations c
    LEFT JOIN bot_messages m ON m.konusma_id = c.id AND m.id > ? AND m.rol = 'insan'
    WHERE c.bot_id = ? AND c.kanal = 'web' AND c.dis_id = ? ORDER BY m.id LIMIT 20`).bind(son, bot.id, oturum0).all();
  if (!results.length) return bulunamadi(origin);
  wSay(W_YENI_SAY, sk); // yalnız var olan oturum sayılır: rastgele oturumlar Map'i doldurmaz
  return botOk(origin, { devir: Number(results[0].devir) === 1,
    mesajlar: results.filter(r => r.id != null).map(r => ({ id: r.id, metin: r.metin, created_at: r.created_at })) });
}

// POST /bot/w/:key/puan {oturum, puan: 1..5} (0035) — ziyaretçi X ekranında sohbeti puanlar. Origin, bot aktif/web_aktif/plan ve
// oturum biçimi /lead ile aynı (botWidgetRoute). puan tam sayı değilse/aralık dışıysa 400 puan; oturum bu botun web konuşması
// değilse 404 oturum. Aynı konuşmada yeniden puan üzerine yazılır. Mesaj/okunmadı/updated_at değişmez (puan Gelen sırasını
// bozmaz, bildirim yok). Hız: /lead düzeltmesi gibi yalnız bot|IP dakika sınırı (yazmadan önce; bilinmeyen oturum da sayılır).
// Göç öncesi "no such column" → botWidgetRoute'un catch'i 503 not_ready.
async function botWPuan(env, origin, bot, g, ip, oturum0, now) {
  if (!Number.isInteger(g.puan) || g.puan < 1 || g.puan > 5) return botFail(origin, 400, "puan");
  if (!oturum0) return botFail(origin, 404, "oturum");
  const ra = await botWidgetHiz(env, bot, ip, oturum0, "puan", now);
  if (ra) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: ra });
  const r = await env.DB.prepare(`UPDATE bot_conversations SET puan = ?, puan_at = datetime('now')
    WHERE bot_id = ? AND kanal = 'web' AND dis_id = ? RETURNING puan`).bind(g.puan, bot.id, oturum0).first();
  if (!r) return botFail(origin, 404, "oturum");
  return botOk(origin, { puan: Number(r.puan) });
}

async function botWLead(env, origin, bot, c, g, ip, oturum0) {
  if (g.onay !== true) return gecersiz(origin, "onay", "bos");
  const v = botLead(g);
  if (!v.ok) return gecersiz(origin, v.alan, v.neden);
  if (!oturum0) return bulunamadi(origin);
  const konusma = await env.DB.prepare(KONUSMA_W).bind(bot.id, oturum0).first();
  if (!konusma) return bulunamadi(origin);
  const d = v.deger, dil = konusma.dil === "en" ? "en" : "tr";
  // "Ekiple görüş" formu (e-postalı): teşekkür adresi anar ve sohbetin sürdüğünü söyler. Metin sunucuda kurulur: panel zaman
  // çizelgesi ziyaretçinin gördüğünün aynısını gösterir. Lead, konuşmaya konusma_id ile bağlanır (panel konuşma ayrıntısında
  // e-posta + not görünür). Önce e-posta: widget ekip formunu { ekip: true } ile gönderir; devir kapalıysa devir BURADA açılır
  // (sistem mesajı devir_acildi + tek "devir" e-postası, lead bilgileriyle, Reply-To: ziyaretçi). Devir zaten açıksa (eski akış,
  // panelden devralma) bu lead ayrı bir "lead" e-postası tetikler. { ekip } göndermeyen eski widget'ta olağan lead kalır.
  const devirAc = g.ekip === true && !!d.eposta && Number(konusma.devir) !== 1;
  const ekip = (Number(konusma.devir) === 1 || devirAc) && !!d.eposta;
  // aynı konuşmada 10 dk içinde yeniden gönderim (çift tık, ağ yeniden denemesi, düzeltme): yeni satır/mesaj yok, son lead güncellenir.
  // İstisna: ekip formu önceki lead'den farklı e-posta ya da mesaj taşıyorsa (ör. önce "Bilgilerimi bırak", sonra "Ekiple görüş")
  // yeni lead sayılır: ekip yeni adresi/mesajı bildirimle öğrenir, teşekkür zaman çizelgesine yazılır.
  const onceki0 = await env.DB.prepare("SELECT id, eposta, notu FROM bot_leads WHERE konusma_id = ? AND created_at >= datetime('now', '-10 minutes') ORDER BY id DESC LIMIT 1")
    .bind(konusma.id).first();
  const onceki = onceki0 && !devirAc && !(ekip && ((onceki0.eposta || "") !== d.eposta || (onceki0.notu || "") !== (d.notu || ""))) ? onceki0 : null;
  const ra = await botWidgetHiz(env, bot, ip, oturum0, onceki ? "guncel" : "lead", c.now);
  if (ra) return botJson(origin, 429, { ok: false, error: "hiz", retry_after: ra });
  const cevap = { metin: ekip ? metinAl(dil, "lead_tesekkur_ekip").replace("{eposta}", () => d.eposta) : metinAl(dil, "lead_tesekkur"), butonlar: [], kaynak: "lead" };
  if (onceki) {
    await env.DB.prepare("UPDATE bot_leads SET ad = ?, eposta = ?, telefon = ?, notu = ? WHERE id = ?")
      .bind(d.ad || "", d.eposta || "", d.telefon || "", d.notu || "", onceki.id).run();
    return botOk(origin, { cevap, ...(ekip ? { devir: true } : {}) });
  }
  const ins = "INSERT INTO bot_messages (konusma_id, bot_id, rol, metin, kaynak) VALUES (?, ?, ?, ?, ?)";
  await env.DB.batch([
    env.DB.prepare("INSERT INTO bot_leads (bot_id, konusma_id, kanal, ad, eposta, telefon, notu) VALUES (?, ?, 'web', ?, ?, ?, ?)")
      .bind(bot.id, konusma.id, d.ad || "", d.eposta || "", d.telefon || "", d.notu || ""),
    ...(devirAc ? [env.DB.prepare(ins).bind(konusma.id, bot.id, "sistem", "devir_acildi", "devir_acildi")] : []),
    env.DB.prepare(ins).bind(konusma.id, bot.id, "sistem", "lead_alindi", "lead_alindi"),
    env.DB.prepare(ins).bind(konusma.id, bot.id, "bot", cevap.metin, "lead"),
    // 0034: konuşma yeniden açılır; son mesaj botun teşekkürü (bot), ama ekip devraldıysa ziyaretçi ekipten cevap bekler.
    // devirAc: SET'teki CASE eski devir değerini görür, bu yüzden son_rol açıkça 'kullanici'.
    env.DB.prepare(`UPDATE bot_conversations SET mesaj_sayisi = mesaj_sayisi + 1, son_mesaj = ?, updated_at = datetime('now'),${devirAc ? " devir = 1," : ""}${"son_rol" in konusma
      ? ` durum = 'acik', son_rol = ${devirAc ? "'kullanici'" : "CASE WHEN devir = 1 THEN 'kullanici' ELSE 'bot' END"},` : ""}
      okunmadi = okunmadi + 1, ad = CASE WHEN (ad IS NULL OR ad = '') AND ? != '' THEN ? ELSE ad END WHERE id = ?`)
      .bind(cevap.metin.slice(0, 120), d.ad || "", d.ad || "", konusma.id),
  ]);
  await botBildirimPlanla(c, bot, konusma, devirAc ? "devir" : "lead", { lead: d });
  return botOk(origin, { cevap, ...(ekip ? { devir: true } : {}) });
}
