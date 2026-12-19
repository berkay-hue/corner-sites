// AI Video Pro (F19-3) — yönetmen ucu POST /gen/aivideo/pro/yonet. Plan: ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.1 b, §2.2 b/f, §2.4.
// Bu aşamada KALICI hiçbir şey yaratmaz (iş/tur tablosu F19-5'te): istem → Opus 5.5 yönetmen (akışlı, aivideo-pro-istem.js) →
// pro1 proje JSON'u → deterministik denetim (aivideo-pro-sema.js) → yanıt. Tek yazılan satır llm_usage ölçümü (özellik avpro_yonet).
// Kapı: AIVIDEO_F18 JSON var'ının "pro" anahtarı (yeni var açılmaz, plan §4). pro.acik: "" = yalnız yönetim, "3,7" = bu kullanıcılar
// + yönetim (gölge liste), "1" = herkes. "pro" anahtarı yoksa ya da JSON bozuksa uç herkese 404. AI Video'nun kendisi de bu kullanıcıya
// açık olmalı (aivideoGorunur). Kapalı uç generate() içinde kökten/gövde/oturum kapılarından önce 404 verir (varlığı sızmaz).
// Tavan: avpro_* özellikleri aivideo_* havuzlarına girmez (aivideo.js tavanSql 'aivideo\_%' süzer); ayrı günlük havuz pro.tavan_usd
// (varsayılan 20, plan ONAY #41 "viral_pro ~$20/gün"). Fiyatı girilmemiş model YEDEK_FIYAT (Opus 5.5 liste fiyatı) ile sayılır, böylece
// llm_price satırı eksikken tavan sessizce devre dışı kalmaz.
// Yanıt: varsayılan tek JSON. Gövdede akis:true → NDJSON akışı ({"t":"bekle"} canlı tutma satırları, sonda {"t":"son",…} ya da
// {"t":"hata",…}); yönetmen çağrısı 1–3 dk sürebilir, istemcinin 95 sn sınırı ilk bayta göre değil toplam süreye göre işler.

import { json, fail, account } from "./generate.js";
import { aivideoGorunur, yonetimMi } from "./aivideo.js";
import { llmJsonAkis, LlmError } from "./llm.js";
import { kaydet, faturali, siteOf } from "./llm-usage.js";
import { smtpReady } from "./smtp.js";
import { AIVIDEO_MODELLER } from "./platform.js";
import { PRO_BICIM, PRO_SEMA, PRO_SEMA_SURUM, proDenetle } from "./aivideo-pro-sema.js";
import { proIstem, PRO_ISTEM_MIN, PRO_ISTEM_MAX, PRO_SURE_SN, PRO_ISTEM_SURUM } from "./aivideo-pro-istem.js";

export const PRO_OZELLIK = "avpro_yonet";
export const PRO_VARSAYILAN = Object.freeze({ model: "claude-opus-5-5", effort: "medium", tavan_usd: 20, max_tokens: 16000 });
const EFFORT = ["low", "medium", "high"];
// µUSD/token = USD/MTok. llm_price satırı yoksa kullanılır (Opus 5.5: 4 / 20; önbellek okuma 0,1×, yazma 5 dk 1,25×, 1 sa 2×)
export const YEDEK_FIYAT = Object.freeze({ in: 4, out: 20, cr: 0.2, cw5: 5, cw1h: 8 });
const SMC_APP = "app.socialmediacorner.co";
const BEKLE_ARALIK = 5000;   // NDJSON canlı tutma satırı en sık 5 sn'de bir (CPU)

// AIVIDEO_F18 → pro nesnesi ya da null (bozuk JSON / anahtar yok / nesne değil)
export function proAyar(env) {
  const ham = env?.AIVIDEO_F18;
  if (typeof ham !== "string" || !ham.trim()) return null;
  try {
    const p = JSON.parse(ham)?.pro;
    return p && typeof p === "object" && !Array.isArray(p) ? p : null;
  } catch { return null; }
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

export async function proTavan(c, pro) {
  const tavan = sayiAyar(pro?.tavan_usd, PRO_VARSAYILAN.tavan_usd);
  const F = YEDEK_FIYAT;
  const r = await c.db.prepare(TAVAN_SQL).bind(F.in, F.out, F.cr, F.cw5, F.cw1h, gun()).first() || {};
  const usd = (Number(r.musd) || 0) / 1e6;
  return { tavan, usd, dolu: usd >= tavan };
}

const noTable = e => /no such (table|column)/i.test(String(e?.message || ""));
const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);
const LLM_HATA = e => e.kind === "busy" || e.kind === "limit" ? ["llm_busy", 503] : e.kind === "refusal" ? ["refused", 422]
  : e.why === "timeout" || e.why === "idle" ? ["llm_timeout", 503] : ["llm_fail", 502];

// Gövde denetimi → { girdi } ya da { hata: [kod, durum, ek] }
export function proGovde(body) {
  if (!nesne(body)) return { hata: ["bad_input", 400, { field: "json" }] };
  const { istem, bicim = "oto", dil = "tr", sure_sn = 30 } = body;
  if (typeof istem !== "string") return { hata: ["bad_input", 400, { field: "istem" }] };
  const n = [...istem.normalize("NFC").trim()].length;
  if (n < PRO_ISTEM_MIN || n > PRO_ISTEM_MAX) return { hata: ["bad_input", 400, { field: "istem", min: PRO_ISTEM_MIN, max: PRO_ISTEM_MAX }] };
  if (bicim !== "oto" && !PRO_BICIM.includes(bicim)) return { hata: ["bad_input", 400, { field: "bicim" }] };
  if (dil !== "tr" && dil !== "en") return { hata: ["bad_input", 400, { field: "dil" }] };
  if (!PRO_SURE_SN.includes(sure_sn)) return { hata: ["bad_input", 400, { field: "sure_sn" }] };
  return { girdi: { istem, bicim, dil, sure_sn } };
}

const tohumUret = () => crypto.getRandomValues(new Uint32Array(1))[0];

// Asıl iş: tavan → yönetmen çağrısı → ölçüm → denetim. Dönüş { durum, govde } (yanıt biçiminden bağımsız; JSON ve NDJSON paylaşır).
async function yonet(c, a, pro, g, ilerle) {
  let t;
  try { t = await proTavan(c, pro); } catch (e) { if (noTable(e)) return { durum: 503, govde: { ok: false, error: "migration_pending", charged: false } }; throw e; }
  if (t.dolu) return { durum: 503, govde: { ok: false, error: "tavan", charged: false } };
  const model = AIVIDEO_MODELLER.includes(pro.model) ? pro.model : PRO_VARSAYILAN.model;
  const effort = EFFORT.includes(pro.effort) ? pro.effort : PRO_VARSAYILAN.effort;
  const tohum = tohumUret();
  const olc = { ozellik: PRO_OZELLIK, kullanici: a.user.id, site: siteOf(c.origin) };
  let r;
  try {
    r = await llmJsonAkis(c.env, c.io.fetch, { ...proIstem({ ...g, tohum }), schema: PRO_SEMA, maxTokens: PRO_VARSAYILAN.max_tokens, model, effort, ilerle });
  } catch (e) {
    if (!(e instanceof LlmError)) throw e;
    if (faturali(e)) await kaydet(c.env, c.ctx, { ...olc, model: e.model || model }, e.usage, e.ms, false);
    const [kod, durum] = LLM_HATA(e);
    return { durum, govde: { ok: false, error: kod, charged: false } };
  }
  await kaydet(c.env, c.ctx, { ...olc, model: r.model, dusunme: r.dusunme }, r.usage, r.ms, true);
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
