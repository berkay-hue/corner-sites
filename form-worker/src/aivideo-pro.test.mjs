// node --test src/aivideo-pro.test.mjs — F19-3: POST /gen/aivideo/pro/yonet (yönetmen ucu, kalıcı iş yok).
// Kapı (AIVIDEO_F18.pro.acik), oturum/e-posta, gövde, günlük avpro tavanı, göç öncesi, akışlı yönetmen çağrısı (kayıtlı biçimli SSE),
// llm_usage avpro_yonet satırı (tok_think), NDJSON kipi, hata eşlemesi. D1 yerine node:sqlite; gerçek ağ/LLM yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { generate } = await import("./generate.js");
const { proAyar, proGovde, PRO_OZELLIK, PRO_VARSAYILAN } = await import("./aivideo-pro.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const p = db.prepare(s.sql);
        if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), success: true, meta: {} };
        const i = p.run(...s.args);
        return { results: [], success: true, meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const sha = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const IP = "203.0.113.7";

// Kullanıcılar: A=1 basic, B=2 basic + admin, P=3 pro. usage: 0036 (llm_usage); dusunme: 0045; dogrula: 0023
function freshDb({ usage = true, dusunme = true, dogrula = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (usage) db.exec(M("0036_llm_usage"));
  if (usage && dusunme) db.exec(M("0045_llm_usage_dusunme"));
  if (dogrula) db.exec(M("0023_email_verify"));
  const u = (ch, plan) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}

// ---- kayıtlı biçimli SSE (Opus 5.5, düşünme gösterimi kapalı: yalnız ping + metin) ----
const olay = (ad, veri) => `event: ${ad}\ndata: ${JSON.stringify(veri)}\n\n`;
const BASLA = olay("message_start", { type: "message_start", message: { id: "msg_01Pro", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 900, cache_creation_input_tokens: 0, cache_read_input_tokens: 5200, output_tokens: 1 } } });
const PING = "event: ping\ndata: {\"type\": \"ping\"}\n\n";
const MET_BAS = olay("content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } });
const MET = t => olay("content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: t } });
const DUR = olay("content_block_stop", { type: "content_block_stop", index: 0 });
const SON = olay("message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 6200, output_tokens_details: { thinking_tokens: 4300 } } });
const BITTI = olay("message_stop", { type: "message_stop" });

const PALET = { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" };
function ikili() {
  const sec = ["k1", "k2", "k3", "k4"];
  return {
    sema: "pro1", bicim: "ikili_sec", dil: "tr", baslik: "1–4 arası bir kutu seç", sure_ms: 30000, tohum: 999, palet: { ...PALET },
    karakterler: [],
    secenekler: sec.map((id, i) => ({ id, etiket: `Kutu ${i + 1}`, karakter: "" })),
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 3000, metinler: [{ rol: "baslik", metin: "1–4 arası bir kutu seç, yorumlara yaz" }, ...sec.map((_, i) => ({ rol: "secenek", metin: String(i + 1) }))], karakterler: [], secenekler: [...sec], yonerge: "Dört kutu 2×2 ızgarada.", seslendirme: "" },
      ...sec.map((id, i) => ({ id: `cevap_${i + 1}`, duzen: "cevap", sure_ms: 5000, metinler: [{ rol: "baslik", metin: `Kutu ${i + 1}` }, { rol: "cevap", metin: `Bu hafta ${i + 1}. taktiği dene: müşteri yorumlarını öne çıkar.` }], karakterler: [], secenekler: [id], yonerge: "Kutu açılır.", seslendirme: "" })),
      { id: "kapanis", duzen: "kapanis", sure_ms: 7000, metinler: [{ rol: "cta", metin: "Hangisini seçtin? Yorumlara yaz, kaydet." }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
    ],
    kapanis: "Takip et, yarın yeni kutular.", aciklama: "Bir kutu seç ve yorumlara yaz.\n#pazarlama #b2b", etiketler: ["pazarlama", "b2b"],
  };
}
const akis = (obj = ikili()) => {
  const s = JSON.stringify(obj);
  return [BASLA, PING, PING, MET_BAS, MET(s.slice(0, 50)), PING, MET(s.slice(50, 400)), MET(s.slice(400)), DUR, SON, BITTI];
};
function sahteFetch(parcalar = akis(), { status = 200, govde = null } = {}) {
  const istekler = [];
  const f = async (u, i) => {
    istekler.push({ u, body: JSON.parse(i.body) });
    if (status !== 200) return new Response(JSON.stringify(govde || { type: "error", error: { type: "x", message: "m" } }), { status });
    const enc = new TextEncoder();
    let k = 0;
    const rs = new ReadableStream({ pull(ctrl) { if (k < parcalar.length) ctrl.enqueue(enc.encode(parcalar[k++])); else ctrl.close(); } });
    return new Response(rs, { status: 200, headers: { "content-type": "text/event-stream" } });
  };
  return { istekler, f };
}
const HATA_YOK = async () => { throw new Error("beklenmeyen fetch"); };

const F18 = pro => JSON.stringify({ pro });
async function call(db, body, { who = "B", env = {}, f = HATA_YOK, path = "/gen/aivideo/pro/yonet", ham = false } = {}) {
  const e = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18({ acik: "" }), ...env };
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = typeof body === "string" ? body : JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": IP, "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  const metin = await res.text();   // NDJSON: önce akış okunur, sonra waitUntil beklenir
  await Promise.all(pending.splice(0));
  if (ham) return { status: res.status, type: res.headers.get("content-type"), metin };
  return { status: res.status, body: JSON.parse(metin) };
}
const GOVDE = { istem: "Pazarlama için 4 kutulu seç videosu", bicim: "oto", dil: "tr", sure_sn: 30 };
const kullanim = db => db.prepare("SELECT * FROM llm_usage WHERE feature = ?").all(PRO_OZELLIK).map(r => ({ ...r }));

// ---- kapı ----
test("proAyar: bozuk/eksik JSON ya da pro anahtarı yok → null", () => {
  assert.equal(proAyar({}), null);
  assert.equal(proAyar({ AIVIDEO_F18: "" }), null);
  assert.equal(proAyar({ AIVIDEO_F18: "{bozuk" }), null);
  assert.equal(proAyar({ AIVIDEO_F18: JSON.stringify({ baska: 1 }) }), null);
  assert.equal(proAyar({ AIVIDEO_F18: JSON.stringify({ pro: [1] }) }), null);
  assert.deepEqual(proAyar({ AIVIDEO_F18: F18({ acik: "1" }) }), { acik: "1" });
});

test("kapı: pro kapalıyken yönetici dahil herkese 404 (fetch çağrılmaz)", async () => {
  const db = freshDb();
  for (const env of [{ AIVIDEO_F18: undefined }, { AIVIDEO_F18: "" }, { AIVIDEO_F18: "{bozuk" }, { AIVIDEO_F18: JSON.stringify({ k5: 1 }) }]) {
    const r = await call(db, GOVDE, { env });
    assert.equal(r.status, 404, JSON.stringify(env));
    assert.equal(r.body.error, "not_found");
  }
});

test("kapı: acik \"\" → yönetici geçer, üye ve oturumsuz 404; AI Video kapalıysa yönetici de 404", async () => {
  const db = freshDb();
  assert.equal((await call(db, GOVDE, { who: "A" })).status, 404);
  assert.equal((await call(db, GOVDE, { who: "P" })).status, 404);
  assert.equal((await call(db, GOVDE, { who: null })).status, 404);
  assert.equal((await call(db, GOVDE, { who: "B", f: sahteFetch().f })).status, 200);
  // AIVIDEO_ENABLED listesi yöneticiyi zaten kapsar; uç listesinde olmayan site için AI Video görünmez → 404
  db.prepare("UPDATE users SET site = 'brandcorner.co' WHERE id = 2").run();
  assert.equal((await call(db, GOVDE, { who: "B" })).status, 404);
});

test("kapı: gölge liste \"3\" → kullanıcı 3 + yönetici geçer, kullanıcı 1 404; \"1\" → herkes (oturumsuz yine 404)", async () => {
  const db = freshDb();
  const env = { AIVIDEO_F18: F18({ acik: " 3 , 9" }) };
  assert.equal((await call(db, GOVDE, { who: "P", env, f: sahteFetch().f })).status, 200);
  assert.equal((await call(db, GOVDE, { who: "B", env, f: sahteFetch().f })).status, 200);
  assert.equal((await call(db, GOVDE, { who: "A", env })).status, 404);
  const hep = { AIVIDEO_F18: F18({ acik: "1" }) };
  assert.equal((await call(db, GOVDE, { who: "A", env: hep, f: sahteFetch().f })).status, 200);
  assert.equal((await call(db, GOVDE, { who: null, env: hep })).status, 404);
});

test("kapı: yanlış yöntem 404; köken yoksa da 404 (hesap kökenden çözülür, uç sızmaz)", async () => {
  const db = freshDb();
  const e = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18({ acik: "" }) };
  const get = new Request("https://forms.test/gen/aivideo/pro/yonet", { method: "GET", headers: { authorization: `Bearer ${tok("B")}` } });
  assert.equal((await generate(get, new URL(get.url), e, APP, { waitUntil() {} }, { fetch: HATA_YOK })).status, 404);
  const post = new Request("https://forms.test/gen/aivideo/pro/yonet", { method: "POST", headers: { authorization: `Bearer ${tok("B")}`, "content-type": "application/json" }, body: JSON.stringify(GOVDE) });
  assert.equal((await generate(post, new URL(post.url), e, null, { waitUntil() {} }, { fetch: HATA_YOK })).status, 404);
});

test("e-posta: smc'de doğrulanmamış yönetici + SMTP hazır → 403 email_unverified; SMTP yoksa geçer", async () => {
  const db = freshDb({ dogrula: true });
  db.prepare("UPDATE users SET email_verified = 0 WHERE id = 2").run();
  const smtp = { SMTP_USER: "u", SMTP_PASS: "p" };
  const r = await call(db, GOVDE, { env: smtp });
  assert.equal(r.status, 403);
  assert.equal(r.body.error, "email_unverified");
  assert.equal((await call(db, GOVDE, { f: sahteFetch().f })).status, 200);
});

// ---- gövde ----
test("gövde: bad_input alanları (fetch çağrılmaz)", async () => {
  const db = freshDb();
  const durum = async (b, alan) => {
    const r = await call(db, b);
    assert.equal(r.status, 400, JSON.stringify(b));
    assert.equal(r.body.error, "bad_input");
    assert.equal(r.body.field, alan, JSON.stringify(b));
  };
  await durum([1, 2], "json");
  await durum({}, "istem");
  await durum({ istem: 5 }, "istem");
  await durum({ istem: "  a " }, "istem");
  await durum({ istem: "x".repeat(2001) }, "istem");
  await durum({ ...GOVDE, bicim: "viral" }, "bicim");
  await durum({ ...GOVDE, dil: "de" }, "dil");
  await durum({ ...GOVDE, sure_sn: 20 }, "sure_sn");
  await durum({ ...GOVDE, sure_sn: "30" }, "sure_sn");
  assert.deepEqual(proGovde({ istem: "abc" }).girdi, { istem: "abc", bicim: "oto", dil: "tr", sure_sn: 30 });
  const r = await call(db, "{bozuk");
  assert.equal(r.status, 400);
});

test("gövde: 8 KB üstü → 413", async () => {
  const db = freshDb();
  const r = await call(db, { ...GOVDE, dolgu: "x".repeat(9000) });
  assert.equal(r.status, 413);
  assert.equal(r.body.error, "too_large");
});

// ---- başarılı yönetmen çağrısı ----
test("yönetici: akışlı yönetmen → 200 proje + denetim, tohum sunucunun, istek gövdesi Opus/medium/stream/önbellek", async () => {
  const db = freshDb();
  const { istekler, f } = sahteFetch();
  const r = await call(db, GOVDE, { f });
  assert.equal(r.status, 200);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.sema, "pro1");
  assert.equal(r.body.istem_surum, "avp1");
  assert.equal(r.body.proje.baslik, "1–4 arası bir kutu seç");
  assert.notEqual(r.body.proje.tohum, 999);          // model tohumu ezilir
  assert.ok(Number.isInteger(r.body.proje.tohum) && r.body.proje.tohum >= 0);
  assert.deepEqual(r.body.denetim, { ok: true, hatalar: [] });
  assert.deepEqual(r.body.kullanim, { model: "claude-opus-5-5", effort: "medium", tok_in: 900, tok_out: 6200, cache_read: 5200, cache_w: 0, dusunme: 4300, ms: r.body.kullanim.ms });
  assert.equal(istekler.length, 1);
  const b = istekler[0].body;
  assert.equal(b.model, PRO_VARSAYILAN.model);
  assert.equal(b.max_tokens, PRO_VARSAYILAN.max_tokens);
  assert.equal(b.stream, true);
  assert.equal(b.output_config.effort, "medium");
  assert.equal(b.output_config.format.type, "json_schema");
  assert.equal(b.thinking, undefined);
  assert.deepEqual(b.system[0].cache_control, { type: "ephemeral" });
  assert.ok(JSON.stringify(b.messages).includes("Pazarlama için 4 kutulu seç videosu"));
  assert.ok(JSON.stringify(b.messages).includes(String(r.body.proje.tohum)));
  // ölçüm: avpro_yonet satırı, düşünme token'ı ayrı sütunda
  const k = kullanim(db);
  assert.equal(k.length, 1);
  assert.equal(k[0].user_id, 2);
  assert.equal(k[0].model, "claude-opus-5-5");
  assert.equal(k[0].tok_in, 900);
  assert.equal(k[0].tok_out, 6200);
  assert.equal(k[0].tok_think, 4300);
  assert.equal(k[0].cache_read, 5200);
});

test("ayar: pro.model/effort geçerliyse kullanılır, değilse varsayılan", async () => {
  const db = freshDb();
  let s = sahteFetch();
  await call(db, GOVDE, { f: s.f, env: { AIVIDEO_F18: F18({ acik: "", effort: "high" }) } });
  assert.equal(s.istekler[0].body.output_config.effort, "high");
  s = sahteFetch();
  await call(db, GOVDE, { f: s.f, env: { AIVIDEO_F18: F18({ acik: "", effort: "max", model: "gpt-9" }) } });
  assert.equal(s.istekler[0].body.output_config.effort, "medium");
  assert.equal(s.istekler[0].body.model, "claude-opus-5-5");
});

test("denetim: kuralı çiğneyen proje yine 200 döner, hatalar listelenir (kalıcı kayıt yok)", async () => {
  const db = freshDb();
  const p = ikili();
  p.sahneler[0].metinler[0].metin = "<script>alert(1)</script>";
  const r = await call(db, GOVDE, { f: sahteFetch(akis(p)).f });
  assert.equal(r.status, 200);
  assert.equal(r.body.denetim.ok, false);
  assert.ok(r.body.denetim.hatalar.length >= 1);
  const tablolar = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name LIKE 'avpro%'").all();
  assert.deepEqual(tablolar, []);
});

test("0045 yokken: başarılı çağrı yine 200, ölçüm eski sütunlarla yazılır", async () => {
  const db = freshDb({ dusunme: false });
  const r = await call(db, GOVDE, { f: sahteFetch().f });
  assert.equal(r.status, 200);
  const k = kullanim(db);
  assert.equal(k.length, 1);
  assert.equal(k[0].tok_out, 6200);
  assert.equal("tok_think" in k[0], false);
});

// ---- tavan / göç ----
test("tavan: günlük avpro harcaması tavanı aşınca 503 tavan, fetch yok; aivideo_* harcaması sayılmaz", async () => {
  const db = freshDb();
  const gun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  const ekle = (feature, tok_out) => db.prepare(`INSERT INTO llm_usage (day, feature, model, site, user_id, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms)
    VALUES (?, ?, 'claude-opus-5-5', 'smc', 2, 1, 0, 0, ?, 0, 0, 0, 0)`).run(gun, feature, tok_out);
  ekle("aivideo_plan", 5_000_000);                 // $100 (YEDEK_FIYAT) ama Pro havuzu değil
  assert.equal((await call(db, GOVDE, { f: sahteFetch().f })).status, 200);
  ekle("avpro_elestiri", 1_000_000);               // $20 → dolu
  const r = await call(db, GOVDE);
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "tavan");
  assert.equal(r.body.charged, false);
  // pro.tavan_usd yükseltilince yine geçer
  assert.equal((await call(db, GOVDE, { f: sahteFetch().f, env: { AIVIDEO_F18: F18({ acik: "", tavan_usd: 100 }) } })).status, 200);
});

test("tavan: llm_price satırı varsa o fiyat kullanılır", async () => {
  const db = freshDb();
  const gun = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
  db.prepare(`INSERT INTO llm_usage (day, feature, model, site, user_id, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms)
    VALUES (?, 'avpro_yonet', 'claude-opus-5-5', 'smc', 2, 1, 0, 0, 1000000, 0, 0, 0, 0)`).run(gun);
  db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, updated_at) VALUES ('claude-opus-5-5', '2026-01-01', 1, 1, 0, 0, 0, 1)").run();
  // 1 MTok × 1 USD/MTok = $1 < $20
  assert.equal((await call(db, GOVDE, { f: sahteFetch().f })).status, 200);
});

test("göç öncesi: llm_usage yoksa 503 migration_pending, fetch yok", async () => {
  const db = freshDb({ usage: false });
  db.exec("DROP TABLE llm_usage");   // schema.sql da kurar; canlıda 0036 öncesi durum
  const r = await call(db, GOVDE);
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "migration_pending");
});

// ---- hata eşlemesi ----
test("hata: 400 → llm_fail 502, faturasız (ölçüm yok); 429 → llm_busy 503; ret → refused 422 faturalı", async () => {
  let db = freshDb();
  let r = await call(db, GOVDE, { f: sahteFetch([], { status: 400 }).f });
  assert.equal(r.status, 502);
  assert.equal(r.body.error, "llm_fail");
  assert.deepEqual(kullanim(db), []);
  db = freshDb();
  r = await call(db, GOVDE, { f: sahteFetch([], { status: 429 }).f });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "llm_busy");
  db = freshDb();
  const ret = [BASLA, MET_BAS, DUR, olay("message_delta", { type: "message_delta", delta: { stop_reason: "refusal", stop_sequence: null }, usage: { output_tokens: 40 } }), BITTI];
  r = await call(db, GOVDE, { f: sahteFetch(ret).f });
  assert.equal(r.status, 422);
  assert.equal(r.body.error, "refused");
  const k = kullanim(db);
  assert.equal(k.length, 1);
  assert.equal(k[0].n, 1);
  assert.equal(k[0].n_fail, 1);
  assert.equal(k[0].tok_out, 40);
});

test("hata: bozuk JSON metni → llm_fail 502, faturalı ölçüm (n_fail 1)", async () => {
  const db = freshDb();
  const bozuk = [BASLA, MET_BAS, MET("{\"sema\": \"pro1\", "), DUR, SON, BITTI];
  const r = await call(db, GOVDE, { f: sahteFetch(bozuk).f });
  assert.equal(r.status, 502);
  assert.equal(r.body.error, "llm_fail");
  const k = kullanim(db);
  assert.equal(k.length, 1);
  assert.equal(k[0].n, 1);
  assert.equal(k[0].n_fail, 1);
  assert.equal(k[0].tok_out, 6200);
});

// ---- NDJSON ----
test("NDJSON (akis:true): ilk satır bekle, son satır son + proje; satırlar ayrı JSON", async () => {
  const db = freshDb();
  const r = await call(db, { ...GOVDE, akis: true }, { f: sahteFetch().f, ham: true });
  assert.equal(r.status, 200);
  assert.match(r.type, /application\/x-ndjson/);
  const satirlar = r.metin.trim().split("\n").map(s => JSON.parse(s));
  assert.ok(satirlar.length >= 2);
  assert.deepEqual(satirlar[0], { t: "bekle", kar: 0, dusunme_kar: 0 });
  const son = satirlar.at(-1);
  assert.equal(son.t, "son");
  assert.equal(son.durum, 200);
  assert.equal(son.ok, true);
  assert.equal(son.denetim.ok, true);
  assert.equal(kullanim(db)[0].tok_think, 4300);
});

test("NDJSON: hata son satırda t:hata + durum; ön kapı hataları (404/400) yine düz JSON", async () => {
  const db = freshDb();
  const r = await call(db, { ...GOVDE, akis: true }, { f: sahteFetch([], { status: 429 }).f, ham: true });
  assert.equal(r.status, 200);
  const son = r.metin.trim().split("\n").map(s => JSON.parse(s)).at(-1);
  assert.deepEqual(son, { t: "hata", durum: 503, ok: false, error: "llm_busy", charged: false });
  const b = await call(db, { istem: "", akis: true });
  assert.equal(b.status, 400);
  assert.equal(b.body.field, "istem");
  const n = await call(db, { ...GOVDE, akis: true }, { who: "A" });
  assert.equal(n.status, 404);
});

// ---- mevcut uç etkilenmez ----
test("mevcut /gen/aivideo: pro kapısı ona dokunmaz (AIVIDEO_F18 yokken üye 404 almaz)", async () => {
  const db = freshDb();
  const r = await call(db, {}, { who: "A", path: "/gen/aivideo", env: { AIVIDEO_F18: undefined } });
  assert.notEqual(r.status, 404);
  assert.equal(r.body.error === "not_found", false);
});
