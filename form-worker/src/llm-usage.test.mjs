// node --test src/llm-usage.test.mjs — F1 LLM token ölçümü (src/llm-usage.js, migrations/0036_llm_usage.sql): usage
// normalleştirme (eksik alan 0, önbellek 5m/1h kırılımı), tek upsert ile birikme, n_fail, busy yazılmaz, tablo yokken hata
// yutulur ve gen_daily yine yazılır, çağrı noktaları (gen_*, seo, chatbot, cms_blog), hesap silmede user 0'a toplama, genCleanup.
// D1 yerine node:sqlite; gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, pbkdf2Sync } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { kaydet, usageNorm, faturali, siteOf } = await import("./llm-usage.js");
const { generate, genCleanup, genDay } = await import("./generate.js");
const { llmJson, LlmError } = await import("./llm.js");
const { platform } = await import("./platform.js");
const { botAi } = await import("./chatbot.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M0036 = read("../migrations/0036_llm_usage.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));

// D1 benzeri: batch tek işlem (atomik); sorgu sayacı isteğe bağlı
function d1(db, c = { n: 0 }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.n++; return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { c.n++; const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { c.n++; const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    c.n += list.length;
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
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const b64u = b => Buffer.from(b).toString("base64url");

// smc: kullanıcı 1 (A), 2 (M); llm=false → 0036 uygulanmamış canlı (tablolar yok)
function freshDb({ llm = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (llm) db.exec(M0036);
  else for (const t of ["llm_usage", "llm_price", "llm_ayar", "llm_ayar_log"]) db.exec(`DROP TABLE IF EXISTS ${t}`);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  return db;
}
const rows = db => db.prepare("SELECT * FROM llm_usage ORDER BY user_id, site, feature, model").all().map(r => ({ ...r }));
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);
const sifir = { n: 0, n_fail: 0, tok_in: 0, tok_out: 0, cache_read: 0, cache_w5m: 0, cache_w1h: 0, ms: 0 };

// ---- göç ----
test("0036: dört tablo (plan §6.1 sütunları), llm_price boş, yalnız gunluk_usd_tavan='10' tohumu; iki kez uygulanınca bozulmaz, sqlite_sequence'e yazmaz", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(M0036);
  const tohum = db.prepare("SELECT updated_at FROM llm_ayar WHERE anahtar = 'gunluk_usd_tavan'").get().updated_at;
  assert.equal(typeof tohum, "number");
  assert.ok(Math.abs(tohum - Date.now()) < 5000, "updated_at ms epoch");
  db.exec("UPDATE llm_ayar SET deger = '25' WHERE anahtar = 'gunluk_usd_tavan'");
  db.exec(M0036); // INSERT OR IGNORE: yönetimden değişen değer ezilmez
  const t = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name GLOB 'llm_*' ORDER BY name").all().map(r => r.name);
  assert.deepEqual(t, ["llm_ayar", "llm_ayar_log", "llm_price", "llm_usage"]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM llm_price"), 0, "fiyat değeri yazılmaz");
  assert.deepEqual(db.prepare("SELECT anahtar, deger FROM llm_ayar").all().map(r => ({ ...r })), [{ anahtar: "gunluk_usd_tavan", deger: "25" }]);
  const kol = t => db.prepare(`PRAGMA table_info(${t})`).all().map(r => `${r.name}:${r.type}`);
  assert.deepEqual(kol("llm_ayar"), ["anahtar:TEXT", "deger:TEXT", "updated_at:INTEGER"]);
  assert.ok(kol("llm_price").includes("updated_at:INTEGER"));
  const sql = M0036.replace(/--.*$/gm, "");
  assert.doesNotMatch(sql, /sqlite_sequence|AUTOINCREMENT/i);
  // davranış: log satırı eklemek sqlite_sequence'e satır açmaz (D1 dışa aktarımı bozulmaz)
  db.prepare("INSERT INTO llm_ayar_log (ts, admin_id, alan, eski, yeni) VALUES (1, 1, 'x', '', '')").run();
  const seq = db.prepare("SELECT name FROM sqlite_master WHERE name = 'sqlite_sequence'").get();
  if (seq) assert.equal(n(db, "SELECT COUNT(*) AS n FROM sqlite_sequence WHERE name GLOB 'llm_*'"), 0);
  assert.doesNotMatch(sql, /INSERT[^;]*llm_price/i);
  // schema.sql aynası: tablolar 0036 olmadan da var, tohum yok (tohum yalnız göçte)
  const s = new DatabaseSync(":memory:");
  s.exec(SCHEMA);
  assert.equal(n(s, "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name GLOB 'llm_*'"), 4);
});

// ---- usageNorm / yardımcılar ----
test("usageNorm: eksik/sayı olmayan/negatif alan 0; önbellek 5m/1h kırılımı; kırılım yoksa yazma 5m sayılır; ikinci çağrı kırılımı korur", () => {
  const Z = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0, cache_w5m: 0, cache_w1h: 0 };
  assert.deepEqual(usageNorm(undefined), Z);
  assert.deepEqual(usageNorm(null), Z);
  assert.deepEqual(usageNorm({}), Z);
  assert.deepEqual(usageNorm({ input_tokens: "12", output_tokens: -3, cache_read_input_tokens: NaN, cache_creation_input_tokens: null }), Z);
  assert.deepEqual(usageNorm({ input_tokens: 10.7, output_tokens: 5 }), { ...Z, input_tokens: 10, output_tokens: 5 });
  const ham = { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 40, cache_creation_input_tokens: 100, cache_creation: { ephemeral_5m_input_tokens: 30, ephemeral_1h_input_tokens: 70 } };
  const u = usageNorm(ham);
  assert.deepEqual(u, { input_tokens: 100, output_tokens: 20, cache_read_input_tokens: 40, cache_creation_input_tokens: 100, cache_w5m: 30, cache_w1h: 70 });
  assert.deepEqual(usageNorm(u), u, "idempotent");
  assert.deepEqual(usageNorm({ cache_creation_input_tokens: 50 }), { ...Z, cache_creation_input_tokens: 50, cache_w5m: 50 });
  assert.deepEqual(usageNorm({ cache_creation_input_tokens: 50, cache_creation: { ephemeral_1h_input_tokens: 50 } }), { ...Z, cache_creation_input_tokens: 50, cache_w1h: 50 });
  assert.equal(faturali(new LlmError("fail", "x")), true);
  assert.equal(faturali(new LlmError("refusal", "x")), true);
  assert.equal(faturali(new LlmError("busy", "x")), false);
  assert.equal(faturali(new LlmError("limit", "x")), false);
  assert.equal(faturali(undefined), false);
  assert.equal(faturali(new LlmError("fail", "http 401", null, { faturasiz: true })), false, "4xx istek hatası faturasız");
  assert.equal(siteOf(APP), SMC);
  assert.equal(siteOf("bozuk"), "");
  assert.equal(siteOf(undefined), "");
});

// ---- kaydet ----
test("kaydet: tek upsert, aynı anahtarda birikir; basarili false → n_fail; model yoksa GEN_MODEL; gün genDay; sahte model yazılmaz", async () => {
  const db = freshDb(), c = { n: 0 }, env = { DB: d1(db, c), GEN_MODEL: "claude-x" };
  const k = { ozellik: "seo", kullanici: 1, site: SMC };
  await kaydet(env, null, k, { input_tokens: 10, output_tokens: 5, cache_read_input_tokens: 2, cache_creation: { ephemeral_5m_input_tokens: 3, ephemeral_1h_input_tokens: 4 }, cache_creation_input_tokens: 7 }, 120, true);
  assert.equal(c.n, 1, "tek deyim");
  await kaydet(env, null, k, { input_tokens: 1 }, 30, false);
  await kaydet(env, null, k, undefined, undefined, false); // usage yok (zaman aşımı): sayılar 0, n/n_fail artar
  await kaydet(env, null, { ...k, model: "claude-y" }, { input_tokens: 9 }, 1, true);
  await kaydet(env, null, { ...k, model: "fake" }, { input_tokens: 9 }, 1, true);
  assert.equal(c.n, 4, "sahte sağlayıcı DB'ye gitmez");
  assert.deepEqual(rows(db), [
    { day: genDay(Date.now()), user_id: 1, site: SMC, feature: "seo", model: "claude-x", n: 3, n_fail: 2, tok_in: 11, tok_out: 5, cache_read: 2, cache_w5m: 3, cache_w1h: 4, ms: 150 },
    { day: genDay(Date.now()), user_id: 1, site: SMC, feature: "seo", model: "claude-y", ...sifir, n: 1, tok_in: 9, ms: 1 },
  ]);
  // kullanıcı/site yoksa 0 / ""
  await kaydet(env, null, { ozellik: "chatbot" }, { output_tokens: 2 }, 5, true);
  assert.deepEqual(rows(db)[0], { day: genDay(Date.now()), user_id: 0, site: "", feature: "chatbot", model: "claude-x", ...sifir, n: 1, tok_out: 2, ms: 5 });
});

test("kaydet: ctx.waitUntil varsa yanıtı bekletmez; tablo yok / DB yok / prepare atar → fırlatmaz", async () => {
  const db = freshDb(), env = { DB: d1(db), GEN_MODEL: "m" }, bekleyen = [];
  await kaydet(env, { waitUntil: p => bekleyen.push(p) }, { ozellik: "seo", kullanici: 1 }, { input_tokens: 1 }, 1, true);
  assert.equal(bekleyen.length, 1);
  await Promise.all(bekleyen);
  assert.equal(rows(db).length, 1);
  const yok = freshDb({ llm: false });
  await kaydet({ DB: d1(yok) }, null, { ozellik: "seo" }, { input_tokens: 1 }, 1, true);
  const b2 = [];
  await kaydet({ DB: d1(yok) }, { waitUntil: p => b2.push(p) }, { ozellik: "seo" }, { input_tokens: 1 }, 1, true);
  await Promise.all(b2); // reddedilmiş söz waitUntil'e gitmez
  await kaydet({}, null, { ozellik: "seo" }, {}, 1, true);
  await kaydet(undefined, null, undefined, undefined, undefined, true);
  await kaydet({ DB: { prepare() { throw new Error("D1 kapalı"); } } }, null, { ozellik: "seo" }, {}, 1, true);
});

// ---- /gen/* (generate.js) ----
const ANON = "11111111-2222-4333-8444-555555555555";
let ridN = 0;
const rid = () => `00000000-0000-4000-8000-${String(++ridN).padStart(12, "0")}`;
const ANG = ["hikaye", "liste", "gorus"];
const USAGE = { input_tokens: 100, output_tokens: 200, cache_read_input_tokens: 40, cache_creation_input_tokens: 100, cache_creation: { ephemeral_5m_input_tokens: 30, ephemeral_1h_input_tokens: 70 } };
const llmBody = (extra = {}) => ({ id: "msg_x", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ drafts: ANG.map(a => ({ angle: a, text: `Taslak ${a}` })) }) }], usage: USAGE, ...extra });
function fakeFetch(llm) {
  const q = [...llm];
  return async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") { const r = q.shift(); return new Response(JSON.stringify(r.body), { status: r.status, headers: r.headers || {} }); }
    throw new Error("beklenmeyen fetch " + url);
  };
}
async function gen(db, llm) {
  const env = { DB: d1(db), GEN_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300" };
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const body = JSON.stringify({ anon: ANON, topic: "Yeni ürün lansmanı", sector: "Yazılım", tone: "samimi", goal: "", lang: "tr", rid: rid(), t: 4000, ts: "tok", hp: "" });
  const req = new Request("https://forms.test/gen/linkedin", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(body)) }, body });
  const res = await generate(req, new URL(req.url), env, APP, ctx, { fetch: fakeFetch(llm) });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json() };
}
const daily = db => ({ ...db.prepare("SELECT ok, fail, refused, busy, tok_in, tok_out FROM gen_daily").get() });

test("/gen/linkedin başarı: gen_linkedin satırı (anonim user 0, site köken host'u, yanıt modeli, önbellek 5m/1h); gen_daily değişmez", async () => {
  const db = freshDb();
  const r = await gen(db, [{ status: 200, body: llmBody() }]);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const [x] = rows(db);
  assert.equal(x.ms >= 0, true);
  assert.deepEqual({ ...x, ms: 0 }, { day: genDay(Date.now()), user_id: 0, site: SMC, feature: "gen_linkedin", model: "claude-sonnet-5-5-20261201", n: 1, n_fail: 0, tok_in: 100, tok_out: 200, cache_read: 40, cache_w5m: 30, cache_w1h: 70, ms: 0 });
  assert.deepEqual(daily(db), { ok: 1, fail: 0, refused: 0, busy: 0, tok_in: 100, tok_out: 200 });
  await gen(db, [{ status: 200, body: llmBody() }]);
  assert.deepEqual([rows(db).length, rows(db)[0].n, rows(db)[0].tok_in], [1, 2, 200], "aynı anahtar birikir");
});

test("/gen/linkedin refusal ve bozuk yanıt → n_fail (faturalı); busy (529 iki kez) yazılmaz", async () => {
  const db = freshDb();
  assert.equal((await gen(db, [{ status: 200, body: llmBody({ stop_reason: "refusal" }) }])).status, 422);
  await gen(db, [{ status: 200, body: llmBody({ stop_reason: "max_tokens", model: undefined }) }]);
  const busy = { status: 529, body: { type: "error", error: { type: "overloaded_error" } }, headers: { "retry-after": "0" } };
  assert.equal((await gen(db, [busy, busy])).status, 503);
  const by = Object.fromEntries(rows(db).map(r => [r.model, r]));
  assert.deepEqual(Object.keys(by).sort(), ["claude-sonnet-5-5", "claude-sonnet-5-5-20261201"], "model yanıtta yoksa GEN_MODEL");
  assert.deepEqual([by["claude-sonnet-5-5-20261201"].n, by["claude-sonnet-5-5-20261201"].n_fail, by["claude-sonnet-5-5-20261201"].tok_in], [1, 1, 100]);
  assert.deepEqual([by["claude-sonnet-5-5"].n, by["claude-sonnet-5-5"].n_fail, by["claude-sonnet-5-5"].cache_w1h], [1, 1, 70]);
  assert.equal(n(db, "SELECT SUM(n) AS n FROM llm_usage"), 2, "busy satır eklemez");
  assert.deepEqual(daily(db), { ok: 0, fail: 1, refused: 1, busy: 1, tok_in: 200, tok_out: 400 });
});

test("/gen/linkedin 4xx (401/400/404) faturasız → llm_usage yazılmaz (gen_daily fail yine sayılır)", async () => {
  const db = freshDb();
  for (const status of [401, 400, 404]) {
    const r = await gen(db, [{ status, body: { type: "error", error: { type: "invalid_request_error" } } }]);
    assert.equal(r.status >= 400, true, String(status));
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM llm_usage"), 0, "4xx satır eklemez");
});

test("llm_usage tablosu yok (göç uygulanmadan yayın): üretim 200, gen_daily yine yazılır, hata yutulur", async () => {
  const db = freshDb({ llm: false });
  const r = await gen(db, [{ status: 200, body: llmBody() }]);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.drafts.length, 3);
  assert.deepEqual(daily(db), { ok: 1, fail: 0, refused: 0, busy: 0, tok_in: 100, tok_out: 200 });
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM sqlite_master WHERE name = 'llm_usage'"), 0);
});

// ---- llmJson (seo, chatbot) ----
test("llmJson: dönüş usage/model/ms taşır; LlmError fail/refusal usage+model+ms, busy usage'sız", async () => {
  const env = { ANTHROPIC_API_KEY: "k", GEN_MODEL: "m0" };
  const opts = { system: "s", user: "u", schema: { type: "object" }, maxTokens: 10, timeout: 5000 };
  const ok = await llmJson(env, fakeFetch([{ status: 200, body: { model: "m1", stop_reason: "end_turn", content: [{ type: "text", text: "{\"a\":1}" }], usage: USAGE } }]), opts);
  assert.deepEqual([ok.obj, ok.model, typeof ok.ms, ok.usage.cache_w1h, ok.usage.cache_w5m], [{ a: 1 }, "m1", "number", 70, 30]);
  const hata = async llm => { try { await llmJson(env, fakeFetch(llm), opts); } catch (e) { return e; } assert.fail("atmalıydı"); };
  const r = await hata([{ status: 200, body: { stop_reason: "refusal", usage: { input_tokens: 5 } } }]);
  assert.deepEqual([r.kind, r.model, r.usage.input_tokens, typeof r.ms], ["refusal", "m0", 5, "number"]);
  const busy = { status: 529, body: {}, headers: { "retry-after": "0" } };
  const b = await hata([busy, busy]);
  assert.deepEqual([b.kind, b.usage, faturali(b)], ["busy", null, false]);
  const d = await hata([{ status: 401, body: { type: "error" } }]);
  assert.deepEqual([d.kind, d.faturasiz, faturali(d)], ["fail", true, false], "4xx: tür fail (iade mantığı aynı) ama faturasız");
});

test("llmJson: system olduğu gibi gider — dizgi çağıranlar dizgi (cache_control yok), dizi (sahne önbelleği) aynen", async () => {
  const env = { ANTHROPIC_API_KEY: "k", GEN_MODEL: "m0" };
  const bodies = [];
  const io = async (url, init) => { bodies.push(JSON.parse(init.body)); return new Response(JSON.stringify({ model: "m1", stop_reason: "end_turn", content: [{ type: "text", text: "{\"a\":1}" }], usage: USAGE }), { status: 200 }); };
  const opts = { user: "u", schema: { type: "object" }, maxTokens: 10, timeout: 5000 };
  await llmJson(env, io, { ...opts, system: "s" });
  assert.equal(bodies[0].system, "s");
  assert.ok(!JSON.stringify(bodies[0]).includes("cache_control"), "dizgi çağrıda önbellek işareti yok");
  const blok = [{ type: "text", text: "uzun sistem", cache_control: { type: "ephemeral" } }];
  await llmJson(env, io, { ...opts, system: blok });
  assert.deepEqual(bodies[1].system, blok);
});

test("chatbot botAi: kullanıcı = bot sahibi, site = sahibin sitesi; refusal/bos/leak n_fail; busy yazılmaz", async () => {
  const db = freshDb();
  const env = { DB: d1(db), ANTHROPIC_API_KEY: "k", GEN_MODEL: "m0" };
  const bot = { id: 2, ad: "Asistan", talimat: "", bilgi: "[]", dil: "tr", site: "ornek.test" };
  const c = llm => ({ env, ctx: null, io: { fetch: fakeFetch(llm) }, user: { id: 2, site: SMC }, kaynak: "https://musteri.test" });
  const cevap = { model: "m1", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ cevap: "Merhaba", devret: false, dil: "tr" }) }], usage: { input_tokens: 50, output_tokens: 10 } };
  const r = await botAi(c([{ status: 200, body: cevap }]), bot, "selam", [], "tr");
  assert.equal(r.ok, true, JSON.stringify(r));
  await botAi(c([{ status: 200, body: { stop_reason: "refusal", usage: { input_tokens: 7 } } }]), bot, "selam", [], "tr");
  const busy = { status: 529, body: {}, headers: { "retry-after": "0" } };
  await botAi(c([busy, busy]), bot, "selam", [], "tr");
  const x = rows(db).map(({ day, ms, ...r }) => r);
  assert.deepEqual(x, [
    { user_id: 2, site: SMC, feature: "chatbot", model: "m0", n: 1, n_fail: 1, tok_in: 7, tok_out: 0, cache_read: 0, cache_w5m: 0, cache_w1h: 0 },
    { user_id: 2, site: SMC, feature: "chatbot", model: "m1", n: 1, n_fail: 0, tok_in: 50, tok_out: 10, cache_read: 0, cache_w5m: 0, cache_w1h: 0 },
  ]);
  // boş cevap ve sızıntı: yanıt faturalı ama kullanılamaz → n_fail
  const bosDb = freshDb();
  const c2 = llm => ({ ...c(llm), env: { ...env, DB: d1(bosDb) } });
  const govde = cevapMetni => ({ ...cevap, content: [{ type: "text", text: JSON.stringify({ cevap: cevapMetni, devret: false, dil: "tr" }) }] });
  assert.equal((await botAi(c2([{ status: 200, body: govde("  ") }]), bot, "selam", [], "tr")).kind, "bos");
  assert.equal((await botAi(c2([{ status: 200, body: govde("Bak: <bilgi>gizli</bilgi>") }]), bot, "selam", [], "tr")).kind, "leak");
  assert.deepEqual(rows(bosDb).map(r => [r.model, r.n, r.n_fail, r.tok_in]), [["m1", 2, 2, 100]]);
  // sahibin sitesi yoksa widget kökeninin host'u
  await botAi({ ...c([{ status: 200, body: cevap }]), user: { id: 3 } }, bot, "selam", [], "tr");
  assert.equal(db.prepare("SELECT site FROM llm_usage WHERE user_id = 3").get().site, "musteri.test");
});

test("çağrı noktaları: her makeLlm/llmJson kullanan modül kaydet'i doğru özellik anahtarıyla çağırır", () => {
  const src = f => read(`./${f}`);
  const bekle = { "generate.js": ['"gen_" + (save?.platform || "produce")', '"gen_" + (save?.platform || "produce_plan")', '"gen_refine"', '"gen_refine_plan"'], "seo.js": ['ozellik: "seo"'], "chatbot.js": ['ozellik: "chatbot"'], "cms.js": ['ozellik: "cms_blog"'], "aivideo.js": ['"aivideo_plan"', '"aivideo_revize"'], "aivideo-sahne.js": ['"aivideo_sahne"'], "aivideo-turev.js": ['"aivideo_gelistir"'], "aivideo-viral-kanca.js": ['"aivideo_viral_hakem"'], "aivideo-viral-puan.js": ['"aivideo_viralpuan"'], "aivideo-posttan.js": ['"aivideo_istem"'], "gonderi-hakem.js": ['"gen_hakem"'], "aivideo-pro-niyet.js": ['olcum(c, NIYET_OZELLIK', 'NIYET_OZELLIK = "avpro_niyet"'], "editor-ai.js": ['"editor_ai"', '"editor_revize"'] };
  for (const [f, keys] of Object.entries(bekle)) {
    const s = src(f);
    // aivideo.js, aivideo-sahne.js, aivideo-turev.js (F11b gelistir), aivideo-posttan.js (F18-2, istem alt tavanı), aivideo-viral-kanca.js (F18-3 kanca hakemi), aivideo-viral-puan.js (F18-4 viral puanı L1–L7) ve gonderi-hakem.js (F18-5)
    // ölçümü generate.js olcum() üzerinden yazar (aynı kaydet çağrısı)
    assert.match(s, f.startsWith("aivideo") || f === "gonderi-hakem.js" ? /\bolcum\b[^;]*from "\.\/generate\.js"/s : /from "\.\/llm-usage\.js"/, f);
    for (const k of keys) assert.ok(s.includes(k), `${f}: ${k}`);
  }
  // başka modül LLM çağırmaz (yeni çağrı noktası eklenirse bu listeye ve ölçüme girmeli)
  const { readdirSync } = globalThis.process.getBuiltinModule("node:fs");
  const cagiran = readdirSync(new URL("./", import.meta.url)).filter(f => f.endsWith(".js") && f !== "llm.js")
    .filter(f => /makeLlm\(|llmJson\(/.test(src(f).replace(/\/\/.*$/gm, ""))).sort();
  assert.deepEqual(cagiran, Object.keys(bekle).sort());
});

// ---- hesap silme ----
test("hesap silme: llm_usage satırları user 0'a taşınır, aynı anahtardaki user 0 satırıyla toplanır; başka kullanıcıya dokunulmaz", async () => {
  const db = freshDb(), env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  const ins = (day, uid, feature, model, k) => db.prepare(`INSERT INTO llm_usage (day, user_id, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(day, uid, SMC, feature, model, k, 0, k * 10, k * 2, k, k, k, k * 100);
  ins("2026-12-01", 1, "seo", "m", 2);
  ins("2026-12-01", 0, "seo", "m", 3); // çakışan anonim satır: toplanır
  ins("2026-12-02", 1, "gen_blog", "m", 1); // çakışmayan: taşınır
  ins("2026-12-01", 2, "seo", "m", 5); // başka kullanıcı
  const salt = Buffer.alloc(16, 3), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  const body = JSON.stringify({ password: pw });
  const req = new Request("https://forms.test/app/account/delete", { method: "POST", headers: { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` }, body });
  const res = await platform(req, new URL(req.url), env, APP, async () => {});
  assert.equal(res.status, 200, await res.clone().text());
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM users WHERE id = 1"), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM llm_usage WHERE user_id = 1"), 0);
  const x = rows(db).map(({ site, ...r }) => r);
  assert.deepEqual(x, [
    { day: "2026-12-01", user_id: 0, feature: "seo", model: "m", n: 5, n_fail: 0, tok_in: 50, tok_out: 10, cache_read: 5, cache_w5m: 5, cache_w1h: 5, ms: 500 },
    { day: "2026-12-02", user_id: 0, feature: "gen_blog", model: "m", n: 1, n_fail: 0, tok_in: 10, tok_out: 2, cache_read: 1, cache_w5m: 1, cache_w1h: 1, ms: 100 },
    { day: "2026-12-01", user_id: 2, feature: "seo", model: "m", n: 5, n_fail: 0, tok_in: 50, tok_out: 10, cache_read: 5, cache_w5m: 5, cache_w1h: 5, ms: 500 },
  ].sort((a, b) => a.user_id - b.user_id || a.feature.localeCompare(b.feature)));
  // toplam korunur
  assert.equal(n(db, "SELECT SUM(n) AS n FROM llm_usage"), 11);
});

test("hesap silme: llm_usage tablosu yoksa silme yine çalışır", async () => {
  const db = freshDb({ llm: false }), env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  const salt = Buffer.alloc(16, 4), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  const req = new Request("https://forms.test/app/account/delete", { method: "POST", headers: { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` }, body: JSON.stringify({ password: pw }) });
  const res = await platform(req, new URL(req.url), env, APP, async () => {});
  assert.equal(res.status, 200);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM users WHERE id = 1"), 0);
});

// ---- genCleanup ----
test("genCleanup: 13 aydan eski llm_usage ve llm_ayar_log satırları silinir, yenileri kalır; tablolar yoksa atmaz", async () => {
  const db = freshDb(), c = { n: 0 };
  const gunOnce = ay => db.prepare(`SELECT date('now', '-${ay} months') AS d`).get().d;
  for (const [d, f] of [[gunOnce(14), "eski"], [gunOnce(12), "yeni"], [genDay(Date.now()), "bugun"]])
    db.prepare("INSERT INTO llm_usage (day, user_id, feature) VALUES (?, 1, ?)").run(d, f);
  const ms = ay => Number(db.prepare(`SELECT CAST(strftime('%s', 'now', '-${ay} months') AS INTEGER) * 1000 AS t`).get().t);
  for (const [t, alan] of [[ms(14), "eski"], [ms(12), "yeni"], [Date.now(), "bugun"]])
    db.prepare("INSERT INTO llm_ayar_log (ts, admin_id, alan, eski, yeni) VALUES (?, 1, ?, '', '')").run(t, alan);
  await genCleanup({ DB: d1(db, c) });
  assert.equal(c.n, 6, "index.js saatlik bütçesi: genCleanup 6 ifade (F3 0037 ile +2)");
  assert.deepEqual(db.prepare("SELECT feature FROM llm_usage ORDER BY day").all().map(r => r.feature), ["yeni", "bugun"]);
  assert.deepEqual(db.prepare("SELECT alan FROM llm_ayar_log ORDER BY ts").all().map(r => r.alan), ["yeni", "bugun"]);
  await genCleanup({ DB: d1(freshDb({ llm: false })) });
});
