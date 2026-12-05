// node --test src/generate-stock.test.mjs — /gen/stock (Pexels arama vekili) ve /gen/quota stock bayrağı.
// Gerçek ağ çağrısı yok: fetch sahte verilir, api.pexels.com dışında bir URL gelirse hata fırlatır. D1 yerine node:sqlite.
// A9b: /gen/stock pro|enterprise planlı girişli kullanıcıya sınırsız (Bearer); şema schema.sql + migrations/0018_plans.sql.
// 25.11: demo/basic ömür boyu 1 deneme görseli. 29.11: hak /gen/stock aramasında atomik düşer; POST /gen/stock/use yalnız durum döner.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { generate } = await import("./generate.js");
const worker = (await import("./index.js")).default;

const SCHEMA = readFileSync(new URL("../schema.sql", import.meta.url), "utf8");
const MIG18 = readFileSync(new URL("../migrations/0018_plans.sql", import.meta.url), "utf8");
const hash = t => createHash("sha256").update(t).digest("hex");
// plan başına bir app kullanıcısı + oturum; jeton 43 karakter base64url
const TOK = { pro: "P".repeat(43), basic: "B".repeat(43), enterprise: "E".repeat(43), demo: "D".repeat(43) };
const BEARER = plan => `Bearer ${TOK[plan]}`;
function freshDb({ mig18 = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  if (mig18) db.exec(MIG18);
  for (const plan of Object.keys(TOK)) {
    const cols = mig18 ? "site, email, name, role, pass, plan" : "site, email, name, role, pass";
    const vals = mig18 ? [`${plan}@ornek.test`, plan] : [`${plan}@ornek.test`];
    const uid = Number(db.prepare(`INSERT INTO users (${cols}) VALUES ('app.socialmediacorner.co', ?, 'Ad', 'brand', 'x'${mig18 ? ", ?" : ""})`).run(...vals).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(TOK[plan]), uid);
  }
  return db;
}
function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => ({ results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true, meta: {} }));
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const ORIGIN = "https://app.socialmediacorner.co";
const KEY = "pexels-test-key";
const photo = (id, extra = {}) => ({
  id, width: 4000, height: 6000, url: `https://www.pexels.com/photo/x-${id}/`, photographer: "Ayşe Fotoğraf",
  photographer_url: "https://www.pexels.com/@ayse", photographer_id: 9, avg_color: "#778899", liked: false, alt: "Masada dizüstü bilgisayar",
  src: {
    original: `https://images.pexels.com/photos/${id}/a.jpeg`, large2x: `https://images.pexels.com/photos/${id}/a.jpeg?w=1880`,
    large: `https://images.pexels.com/photos/${id}/a.jpeg?h=650`, medium: `https://images.pexels.com/photos/${id}/a.jpeg?h=350`,
    small: `https://images.pexels.com/photos/${id}/a.jpeg?h=130`, portrait: `https://images.pexels.com/photos/${id}/a.jpeg?h=1200&w=800`,
    landscape: `https://images.pexels.com/photos/${id}/a.jpeg?h=627&w=1200`, tiny: `https://images.pexels.com/photos/${id}/a.jpeg?h=200&w=280`,
  },
  ...extra,
});

function fakeFetch(reply = () => ({ status: 200, body: { page: 1, per_page: 15, total_results: 2, photos: [photo(1), photo(2)], next_page: "https://api.pexels.com/v1/search/?page=2" } })) {
  const calls = [];
  // Workers gibi: fetch nesne metodu olarak (this dolu) çağrılırsa TypeError: Illegal invocation
  const f = async function (url, init) {
    if (this !== undefined) throw new TypeError("Illegal invocation");
    if (!String(url).startsWith("https://api.pexels.com/v1/search")) throw new Error("beklenmeyen fetch " + url);
    calls.push({ url: new URL(url), init });
    const r = await reply(calls.length);
    if (r instanceof Error) throw r;
    return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status });
  };
  return { f, calls };
}

function setup({ env: extra = {}, fetch: ff = fakeFetch(), db = freshDb() } = {}) {
  const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "salt", TURNSTILE_SECRET: "t", PEXELS_API_KEY: KEY, ...extra };
  const ctx = { waitUntil() {} };
  // varsayılan: pro oturum; auth null → başlık yok (anonim)
  const call = async (qs, { method = "GET", origin = ORIGIN, ip = "203.0.113.7", auth = BEARER("pro") } = {}) => {
    const headers = { "cf-connecting-ip": ip };
    if (auth) headers.authorization = auth;
    const req = new Request(`https://forms.test/gen/stock${qs}`, { method, headers, body: method === "GET" ? undefined : "{}" });
    const res = await generate(req, new URL(req.url), env, origin, ctx, { fetch: ff.f });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers };
  };
  // POST /gen/stock/use (gövde JSON, content-length şart)
  const use = async ({ auth = BEARER("pro"), body = { id: 1 }, origin = ORIGIN } = {}) => {
    const b = body === undefined ? "" : JSON.stringify(body);
    const headers = { "content-type": "application/json", "content-length": String(Buffer.byteLength(b)) };
    if (auth) headers.authorization = auth;
    const req = new Request("https://forms.test/gen/stock/use", { method: "POST", headers, body: b || undefined });
    const res = await generate(req, new URL(req.url), env, origin, ctx, { fetch: ff.f });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  const usage = kind => db.prepare("SELECT n FROM gen_usage WHERE kind = ?").all(kind).map(r => Number(r.n));
  return { env, db, call, use, usage, calls: ff.calls };
}

test("başarılı arama: Pexels'e anahtar başlıkta, sorgu/yön/sayfa doğru; yanıt ince", async () => {
  const s = setup();
  const r = await s.call("?q=%20%20ofis%20%20masas%C4%B1%20&orientation=portrait&page=2");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  assert.equal(s.calls.length, 1);
  const { url, init } = s.calls[0];
  assert.equal(url.origin + url.pathname, "https://api.pexels.com/v1/search");
  assert.equal(url.searchParams.get("query"), "ofis masası");
  assert.equal(url.searchParams.get("orientation"), "portrait");
  assert.equal(url.searchParams.get("page"), "2");
  assert.equal(url.searchParams.get("per_page"), "15");
  assert.equal(init.headers.authorization, KEY);
  assert.deepEqual(Object.keys(r.body).sort(), ["next", "ok", "page", "per_page", "photos", "total_results"]);
  assert.equal(r.body.next, true);
  assert.equal(r.body.photos.length, 2);
  assert.deepEqual(Object.keys(r.body.photos[0]).sort(), ["alt", "height", "id", "photographer", "photographer_url", "src", "url", "width"]);
  assert.equal(r.body.photos[0].photographer, "Ayşe Fotoğraf");
  assert.equal(r.body.photos[0].url, "https://www.pexels.com/photo/x-1/");
  assert.deepEqual(Object.keys(r.body.photos[0].src).sort(), ["large", "large2x", "medium"]);
  for (const u of Object.values(r.body.photos[0].src)) assert.ok(u.startsWith("https://images.pexels.com/"), u);
  assert.equal(url.searchParams.get("locale"), null); // lang verilmezse locale gönderilmez
  assert.ok(!JSON.stringify(r.body).includes(KEY));
  assert.ok(!("avg_color" in r.body.photos[0]) && !("liked" in r.body.photos[0]));
});

test("lang=tr|en → Pexels locale tr-TR / en-US", async () => {
  const s = setup();
  assert.equal((await s.call("?q=kahve&lang=tr")).status, 200);
  assert.equal((await s.call("?q=coffee&lang=en")).status, 200);
  assert.deepEqual(s.calls.map(c => c.url.searchParams.get("locale")), ["tr-TR", "en-US"]);
});

test("src alan adı doğrulaması: images.pexels.com dışı ya da http src atılır; medium ve large yoksa öğe düşer", async () => {
  const bad = [
    photo(1, { src: { medium: "https://images.pexels.com.evil.example/a.jpg", large: "https://evil.example/images.pexels.com/a.jpg", large2x: "//images.pexels.com/a.jpg" } }),
    photo(2, { src: { medium: "https://images.pexels.com/ok-m.jpg", large: "http://images.pexels.com/a.jpg", large2x: "https://images.pexels.com@evil.example/a.jpg", tiny: "https://images.pexels.com/t.jpg" } }),
    photo(3, { src: { large2x: "https://images.pexels.com/only-2x.jpg" } }),
  ];
  const s = setup({ fetch: fakeFetch(() => ({ status: 200, body: { total_results: 3, photos: bad } })) });
  const r = await s.call("?q=kedi");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.photos.map(p => p.id), [2]);
  assert.deepEqual(r.body.photos[0].src, { medium: "https://images.pexels.com/ok-m.jpg" });
});

test("kullanıcı başına günlük sınır → 429 limit (scope user); başka kullanıcı etkilenmez", async () => {
  const s = setup({ env: { GEN_STOCK_USER_PER_DAY: "2" } });
  assert.equal((await s.call("?q=a")).status, 200);
  assert.equal((await s.call("?q=b", { ip: "198.51.100.9" })).status, 200);
  const l = await s.call("?q=c", { ip: "192.0.2.44" }); // IP değişse de kullanıcı sayacı dolu
  assert.deepEqual([l.status, l.body.error, l.body.scope], [429, "limit", "user"]);
  assert.equal((await s.call("?q=d", { auth: BEARER("enterprise") })).status, 200);
  assert.equal(s.calls.length, 3);
  assert.deepEqual(s.usage("su").sort(), [1, 2]);
});

test("sorgu doğrulama: boş, 100 karakterden uzun, geçersiz yön, sayfa ya da dil → 400, Pexels çağrılmaz", async () => {
  const s = setup();
  for (const [qs, field] of [["", "q"], ["?q=%20%20", "q"], [`?q=${"a".repeat(101)}`, "q"], ["?q=kedi&orientation=wide", "orientation"], ["?q=kedi&page=0", "page"], ["?q=kedi&page=abc", "page"], ["?q=kedi&page=101", "page"], ["?q=kedi&lang=de", "lang"], ["?q=kedi&lang=__proto__", "lang"]]) {
    const r = await s.call(qs);
    assert.equal(r.status, 400, qs);
    assert.deepEqual([r.body.error, r.body.field], ["bad_input", field], qs);
  }
  assert.equal((await s.call(`?q=${"ş".repeat(100)}`)).status, 200);
  assert.equal(s.calls.length, 1);
});

test("anahtar yok → 503 not_ready; bayrak kapalı → 503; origin yok → 403; POST → 404", async () => {
  const a = setup({ env: { PEXELS_API_KEY: "" } });
  const r = await a.call("?q=kedi");
  assert.deepEqual([r.status, r.body.error], [503, "not_ready"]);
  const b = setup({ env: { GEN_ENABLED: "0" } });
  assert.equal((await b.call("?q=kedi")).status, 503);
  const c = setup();
  assert.equal((await c.call("?q=kedi", { origin: null })).status, 403);
  assert.equal((await c.call("?q=kedi", { method: "POST" })).status, 404);
  assert.equal(a.calls.length + b.calls.length + c.calls.length, 0);
});

test("üst akış hatası → 502 upstream, ayrıntı sızmaz (durum, bozuk JSON, ağ hatası, eksik photos); sayaçlar iade", async () => {
  const replies = [
    { status: 401, body: { error: "Unauthorized secret detail" } },
    { status: 500, body: "server secret detail" },
    { status: 200, body: "<html>not json" },
    new Error("network secret detail"),
    { status: 200, body: { page: 1 } },
  ];
  const s = setup({ fetch: fakeFetch(n => replies[n - 1]) });
  for (let i = 0; i < replies.length; i++) {
    const r = await s.call("?q=kedi");
    assert.equal(r.status, 502);
    assert.deepEqual(r.body, { ok: false, error: "upstream", charged: false });
  }
  // her başarısız deneme sayacı geri aldı: "Tekrar dene" hak yemez
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[0], [0], [0]]);
});

test("Pexels oran sınırı (429) → 429 limit scope global, ayrıntı sızmaz; sayaçlar iade, sonraki başarılı arama sayılır", async () => {
  const replies = [{ status: 429, body: "rate limited detail" }, undefined];
  const s = setup({ fetch: fakeFetch(n => replies[n - 1] || { status: 200, body: { total_results: 1, photos: [photo(1)] } }) });
  const r = await s.call("?q=kedi");
  assert.equal(r.status, 429);
  assert.deepEqual(r.body, { ok: false, error: "limit", charged: false, scope: "global" });
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[0], [0], [0]]);
  assert.equal((await s.call("?q=kedi")).status, 200);
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[1], [1], [1]]);
});

test("bozuk ya da yabancı alan adlı fotoğraf öğeleri ayıklanır; en çok 15 öğe", async () => {
  const many = Array.from({ length: 20 }, (_, i) => photo(i + 1));
  many[0] = { id: "x" };
  many[1] = photo(2, { src: { medium: "https://evil.example/a.jpg", large: "http://images.pexels.com/a.jpg" } });
  many[2] = photo(3, { photographer_url: "javascript:alert(1)", url: "https://evil.example/p" });
  const s = setup({ fetch: fakeFetch(() => ({ status: 200, body: { total_results: 20, photos: many } })) });
  const r = await s.call("?q=kedi");
  assert.equal(r.status, 200);
  assert.equal(r.body.photos.length, 13);
  assert.equal(r.body.next, false);
  const p3 = r.body.photos.find(p => p.id === 3);
  assert.deepEqual([p3.photographer_url, p3.url], [null, null]);
});

test("IP başına günlük sınır → 429 limit (scope ip); başka IP etkilenmez; toplam tavan → scope global", async () => {
  const s = setup({ env: { GEN_STOCK_IP_PER_DAY: "2", GEN_STOCK_PER_DAY: "3" } });
  assert.equal((await s.call("?q=a")).status, 200);
  assert.equal((await s.call("?q=b")).status, 200);
  const l = await s.call("?q=c");
  assert.deepEqual([l.status, l.body.error, l.body.scope], [429, "limit", "ip"]);
  assert.equal((await s.call("?q=d", { ip: "198.51.100.9" })).status, 200);
  const g = await s.call("?q=e", { ip: "192.0.2.44" });
  assert.deepEqual([g.status, g.body.scope], [429, "global"]);
  assert.equal(s.calls.length, 3);
  assert.deepEqual(s.usage("st").sort(), [0, 1, 2]); // üçüncü IP global dolunca geri alındı
  assert.deepEqual(s.usage("sa"), [3]);
});

test("oturum yok → 401 login_required (başlık yok, jeton geçersiz, Bearer değil, ACCOUNTS kapalı); Pexels çağrılmaz, sayaç dokunulmaz", async () => {
  const s = setup();
  for (const auth of [null, `Bearer ${"Z".repeat(43)}`, "Basic abc"]) {
    const r = await s.call("?q=kedi", { auth });
    assert.equal(r.status, 401, String(auth));
    assert.deepEqual(r.body, { ok: false, error: "login_required", charged: false });
    assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  }
  const off = setup({ env: { ACCOUNTS_ENABLED: "0" } });
  assert.equal((await off.call("?q=kedi")).status, 401);
  assert.equal(s.calls.length + off.calls.length, 0);
  assert.deepEqual([s.usage("st"), s.usage("su"), s.usage("sa")], [[], [], []]);
});

test("plan kilidi: deneme hakkı kullanılmış basic, 0018 yok → 403 plan need pro; pro ve enterprise → 200", async () => {
  const s = setup();
  assert.equal((await s.call("?q=ilk", { auth: BEARER("basic") })).status, 200); // 29.11: tek deneme hakkı aramada düştü
  const r = await s.call("?q=kedi", { auth: BEARER("basic") });
  assert.equal(r.status, 403);
  assert.deepEqual(r.body, { ok: false, error: "plan", charged: false, need: "pro", trial_used: true, stock_trial: { limit: 1, used: 1 } });
  assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  assert.equal(s.calls.length, 1);
  assert.deepEqual(s.usage("st"), [1]); // 403'te sayaç dokunulmaz
  assert.equal((await s.call("?q=kedi")).status, 200);
  assert.equal((await s.call("?q=kedi", { auth: BEARER("enterprise") })).status, 200);
  assert.equal(s.calls.length, 3);
  const old = setup({ db: freshDb({ mig18: false }) });
  const o = await old.call("?q=kedi");
  assert.deepEqual([o.status, o.body, old.calls.length], [403, { ok: false, error: "plan", charged: false, need: "pro" }, 0]);
  assert.deepEqual((await old.use()).body, { ok: false, error: "plan", charged: false, need: "pro" });
  // sıra: doğrulama 400 ve anahtar 503 plan kontrolünden önce
  assert.equal((await s.call("", { auth: null })).status, 400);
  assert.equal((await setup({ env: { PEXELS_API_KEY: "" } }).call("?q=kedi", { auth: null })).status, 503);
});

test("quota stock bayrağı: anahtar var VE (pro/enterprise ya da kullanılmamış deneme); anonim, denemesi bitmiş basic false", async () => {
  const cases = [[KEY, "pro", true], [KEY, "enterprise", true], [KEY, "basic", true, 0], [KEY, "demo", true, 0], [KEY, "basic", false, 1], [KEY, null, false], ["", "pro", false], ["", "basic", false, 0], [undefined, "pro", false]];
  for (const [key, plan, want, used] of cases) {
    const db = freshDb();
    if (used) {
      const uid = db.prepare("SELECT id FROM users WHERE plan = ?").get(plan).id;
      db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES ('stock_trial', ?, 'pt', 1)").run(createHash("sha256").update(`salt|stock_trial|pt|${uid}`).digest("hex"));
    }
    const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "salt", TURNSTILE_SECRET: "t", PEXELS_API_KEY: key };
    const b = JSON.stringify({ anon: "11111111-2222-4333-8444-555555555555" });
    const headers = { "content-type": "application/json", "content-length": String(Buffer.byteLength(b)) };
    if (plan) headers.authorization = BEARER(plan);
    const req = new Request("https://forms.test/gen/quota", { method: "POST", headers, body: b });
    const res = await generate(req, new URL(req.url), env, ORIGIN, { waitUntil() {} }, { fetch: () => { throw new Error("ağ yok"); } });
    assert.equal(res.status, 200);
    const j = await res.json();
    assert.equal(j.stock, want, `${key} ${plan} ${used}`);
    assert.equal(j.plan, plan || "anon");
    assert.deepEqual(j.stock_trial, used === undefined ? undefined : { limit: 1, used }, `${key} ${plan} stock_trial`);
  }
});

test("index.js: GET /gen/stock CORS başlıklı; OPTIONS GET'e izin verir; izinsiz origin → 403", async () => {
  const env = { DB: d1(new DatabaseSync(":memory:")), ALLOWED_HOSTS: "app.socialmediacorner.co", GEN_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t" };
  const pre = await worker.fetch(new Request("https://forms.test/gen/stock?q=a", { method: "OPTIONS", headers: { origin: ORIGIN } }), env, { waitUntil() {} });
  assert.match(pre.headers.get("access-control-allow-methods"), /GET/);
  assert.equal(pre.headers.get("access-control-allow-origin"), ORIGIN);
  // anahtar yok → 503 not_ready (ağ çağrısı yapılmadan)
  const r = await worker.fetch(new Request("https://forms.test/gen/stock?q=a", { headers: { origin: ORIGIN } }), env, { waitUntil() {} });
  assert.equal(r.status, 503);
  assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  const x = await worker.fetch(new Request("https://forms.test/gen/stock?q=a", { headers: { origin: "https://evil.example" } }), env, { waitUntil() {} });
  assert.equal(x.status, 403);
});

// 25.11 Pexels deneme hakkı (demo/basic ömür boyu 1 görsel). 29.11 #11/#20: hak /gen/stock aramasında düşer (istemci use'u atlasa da);
// /gen/stock/use yalnız durum döner, sayaç yazmaz. Deneme aramaları ayrıca günlük global alt tavanda (GEN_STOCK_TRIAL_PER_DAY_GLOBAL).
const uidOf = (db, plan) => db.prepare("SELECT id FROM users WHERE plan = ?").get(plan).id;
// genDay ile aynı gün (İstanbul) → keyOf(salt|day|kind|value) satırı elle yazılır
const today = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const seed = (db, day, kind, value, n) => db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, ?)").run(day, hash(`salt|${day}|${kind}|${value}`), kind, n);
// n ayrı deneme kullanıcısı (her birinin kendi 1 hakkı); Bearer başlıklarını döner
function trialUsers(db, n, plan = "demo") {
  const out = [];
  for (let i = 0; i < n; i++) {
    const tok = "U" + String(i).padStart(42, "0");
    const uid = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan) VALUES ('app.socialmediacorner.co', ?, 'Ad', 'brand', 'x', ?)").run(`t${i}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok), uid);
    out.push(`Bearer ${tok}`);
  }
  return out;
}

test("29.11 #11/#20 deneme: hak aramada düşer (pt 1; yanıtta harcama öncesi used 0, use used 1); ikinci arama/sayfa 403 trial_used, Pexels'e gitmez; use yalnız durum, sayaç yazmaz", async () => {
  const s = setup();
  const r = await s.call("?q=kedi", { auth: BEARER("demo") });
  assert.equal(r.status, 200);
  // istemci 'deneme'de kalsın (used 1 + D.stock true → 'acik' = Pro gibi davranırdı); DB'de hak düşmüş
  assert.deepEqual(r.body.stock_trial, { limit: 1, used: 0 });
  assert.deepEqual([s.usage("su"), s.usage("pt")], [[1], [1]]);
  const r2 = await s.call("?q=kopek&page=2", { auth: BEARER("demo") });
  assert.deepEqual([r2.status, r2.body], [403, { ok: false, error: "plan", charged: false, need: "pro", trial_used: true, stock_trial: { limit: 1, used: 1 } }]);
  assert.equal(s.calls.length, 1);
  assert.deepEqual([s.usage("su"), s.usage("pt")], [[1], [1]]); // 403'te sayaç dokunulmaz
  // use: tekrar, farklı id, id'siz → hep aynı durum; ikinci düşüm yok, 'pi' kaydı yok
  for (const body of [{ id: 1 }, { id: 1 }, { id: 2 }, {}, undefined]) {
    const u = await s.use({ auth: BEARER("demo"), body });
    assert.deepEqual([u.status, u.body], [200, { ok: true, charged: false, stock_trial: { limit: 1, used: 1 } }], JSON.stringify(body));
  }
  assert.deepEqual([s.usage("pt"), s.usage("pi")], [[1], []]);
  // eski istemci use'u aramadan önce çağırsa da hak düşmez; arama düşürür. Hak kullanıcıya bağlı.
  assert.deepEqual((await s.use({ auth: BEARER("basic"), body: { id: 5 } })).body, { ok: true, charged: false, stock_trial: { limit: 1, used: 0 } });
  assert.deepEqual(s.usage("pt"), [1]);
  const b = await s.call("?q=kedi", { auth: BEARER("basic") });
  assert.deepEqual([b.status, b.body.stock_trial], [200, { limit: 1, used: 0 }]);
  assert.deepEqual((await s.use({ auth: BEARER("basic"), body: { id: 5 } })).body.stock_trial, { limit: 1, used: 1 });
  assert.deepEqual(s.usage("pt"), [1, 1]);
  assert.equal((await s.call("?q=kedi", { auth: BEARER("basic") })).status, 403);
  // satır tarih değil: ömür boyu, genCleanup silmez (gün dönümünde sıfırlanmaz)
  const { genCleanup } = await import("./generate.js");
  s.db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES ('2000-01-01', 'eski', 'su', 1)").run();
  await genCleanup(s.env);
  assert.deepEqual(s.usage("pt"), [1, 1]);
  assert.deepEqual(s.db.prepare("SELECT key FROM gen_usage WHERE key = 'eski'").all(), []);
});

test("29.11 deneme: Pexels hatası (5xx, 429, ağ, bozuk gövde) → pt dahil tüm sayaçlar iade, hak durur; sonraki başarılı arama hakkı düşürür", async () => {
  const fail = [{ status: 500, body: "x" }, { status: 429, body: "x" }, new Error("ağ"), { status: 200, body: { photos: "yok" } }];
  const s = setup({ fetch: fakeFetch(i => fail[i - 1] || { status: 200, body: { page: 1, per_page: 15, total_results: 1, photos: [photo(1)], next_page: null } }) });
  for (const want of [502, 429, 502, 502]) {
    const r = await s.call("?q=kedi", { auth: BEARER("demo") });
    assert.equal(r.status, want);
    assert.deepEqual([s.usage("pt"), s.usage("su"), s.usage("sd")], [[0], [0], [0, 0]], String(want));
    assert.deepEqual((await s.use({ auth: BEARER("demo") })).body.stock_trial, { limit: 1, used: 0 });
  }
  const ok = await s.call("?q=kedi", { auth: BEARER("demo") });
  assert.deepEqual([ok.status, ok.body.stock_trial], [200, { limit: 1, used: 0 }]);
  assert.deepEqual([s.usage("pt"), s.usage("sd")], [[1], [1, 1]]);
});

test("29.11 deneme: iki eşzamanlı arama (ikisi de used 0 okur) → yalnız biri 200, öbürü 403 trial_used; Pexels bir kez, pt 1", async () => {
  for (const plan of ["demo", "basic"]) {
    const s = setup();
    // gerçek yarış: iki istek de hak sayacını okumadan hiçbir batch çalışmaz
    const db0 = s.env.DB;
    let okunan = 0, ac;
    const kapi = new Promise(r => { ac = r; });
    s.env.DB = {
      prepare: sql => {
        const st = db0.prepare(sql);
        if (!/^SELECT key, n FROM gen_usage/.test(sql)) return st;
        const sar = x => ({ ...x, bind: (...a) => sar(x.bind(...a)), all: async () => { const r = await x.all(); if (++okunan >= 2) ac(); return r; } });
        return sar(st);
      },
      batch: async list => { await kapi; return db0.batch(list); },
    };
    const res = await Promise.all([s.call("?q=a", { auth: BEARER(plan) }), s.call("?q=b", { auth: BEARER(plan) })]);
    s.env.DB = db0;
    assert.deepEqual(res.map(r => r.status).sort(), [200, 403], plan);
    const no = res.find(r => r.status === 403).body;
    assert.deepEqual([no.error, no.trial_used, no.stock_trial], ["plan", true, { limit: 1, used: 1 }], plan);
    assert.equal(s.calls.length, 1, plan);
    assert.deepEqual(s.usage("pt"), [1], plan);
    // eşzamanlı use çağrıları hiçbir şey yazmaz
    const u = await Promise.all([s.use({ auth: BEARER(plan), body: { id: 1 } }), s.use({ auth: BEARER(plan), body: { id: 2 } })]);
    assert.deepEqual(u.map(x => x.status), [200, 200], plan);
    assert.deepEqual([s.usage("pt"), s.usage("pi")], [[1], []], plan);
  }
});

test("deneme: kullanıcı başı günlük arama tavanı GEN_STOCK_TRIAL_PER_DAY (varsayılan 20, kullanıcı tavanını aşmaz) hâlâ uygulanır; reddedilen arama hakkı düşürmez; pro etkilenmez", async () => {
  const db = freshDb();
  seed(db, today(), "su", uidOf(db, "demo"), 2);
  const s = setup({ db, env: { GEN_STOCK_TRIAL_PER_DAY: "2", GEN_STOCK_IP_PER_DAY: "50" } });
  const l = await s.call("?q=c", { auth: BEARER("demo") });
  assert.deepEqual([l.status, l.body.error, l.body.scope, l.body.per], [429, "limit", "user", undefined]);
  assert.equal(s.calls.length, 0);
  assert.deepEqual((await s.use({ auth: BEARER("demo") })).body.stock_trial, { limit: 1, used: 0 });
  for (const q of ["d", "e", "f"]) assert.equal((await s.call("?q=" + q, { auth: BEARER("pro") })).status, 200);
  // varsayılan 20: 19 aramalı basic geçer (hak düşer), 20 aramalı demo 429 user
  const vdb = freshDb();
  seed(vdb, today(), "su", uidOf(vdb, "basic"), 19);
  seed(vdb, today(), "su", uidOf(vdb, "demo"), 20);
  const v = setup({ db: vdb });
  assert.deepEqual((await v.call("?q=x", { auth: BEARER("basic") })).body.stock_trial, { limit: 1, used: 0 });
  assert.equal((await v.call("?q=son", { auth: BEARER("demo") })).body.scope, "user");
  // GEN_STOCK_USER_PER_DAY daha düşükse o geçerli
  const kdb = freshDb();
  seed(kdb, today(), "su", uidOf(kdb, "demo"), 1);
  const k = setup({ db: kdb, env: { GEN_STOCK_TRIAL_PER_DAY: "9", GEN_STOCK_USER_PER_DAY: "1" } });
  assert.equal((await k.call("?q=b", { auth: BEARER("demo") })).status, 429);
});

test("F8: deneme aramaları birlikte saatlik tavanda (GEN_STOCK_TRIAL_PER_HOUR, varsayılan 40) → 429 scope trial per hour; pro etkilenmez, reddedilen Pexels'e gitmez, hak düşmez", async () => {
  const db = freshDb();
  const [t1, t2, t3] = trialUsers(db, 3);
  const s = setup({ db, env: { GEN_STOCK_TRIAL_PER_HOUR: "2", GEN_STOCK_IP_PER_DAY: "50" } });
  assert.equal((await s.call("?q=a", { auth: BEARER("demo") })).status, 200);
  assert.equal((await s.call("?q=b", { auth: BEARER("basic") })).status, 200);
  for (const auth of [t1, t2]) {
    const l = await s.call("?q=c", { auth });
    assert.deepEqual([l.status, l.body.error, l.body.scope, l.body.per], [429, "limit", "trial", "hour"]);
  }
  assert.equal(s.calls.length, 2);
  assert.deepEqual((await s.use({ auth: t3 })).body.stock_trial, { limit: 1, used: 0 });
  assert.equal(s.usage("pt").filter(n => n > 0).length, 2);
  for (const q of ["e", "f", "g"]) assert.equal((await s.call("?q=" + q, { auth: BEARER("pro") })).status, 200, q);
  // varsayılan 40: 40 deneme kullanıcısının araması geçer, 41. trial per hour
  const vdb = freshDb();
  const many = trialUsers(vdb, 41);
  const v = setup({ db: vdb, env: { GEN_STOCK_IP_PER_DAY: "500", GEN_STOCK_PER_HOUR: "500" } });
  for (let i = 0; i < 40; i++) assert.equal((await v.call("?q=x" + i, { auth: many[i] })).status, 200, String(i));
  const son = await v.call("?q=son", { auth: many[40] });
  assert.deepEqual([son.status, son.body.scope, son.body.per], [429, "trial", "hour"]);
});

test("29.11 #20 deneme günlük global alt tavan GEN_STOCK_TRIAL_PER_DAY_GLOBAL (varsayılan 200) → 429 scope trial, per yok; hak düşmez, Pexels'e gitmez; pro etkilenmez", async () => {
  const db = freshDb();
  const users = trialUsers(db, 3);
  const s = setup({ db, env: { GEN_STOCK_TRIAL_PER_DAY_GLOBAL: "2", GEN_STOCK_IP_PER_DAY: "50" } });
  assert.equal((await s.call("?q=a", { auth: users[0] })).status, 200);
  assert.equal((await s.call("?q=b", { auth: users[1] })).status, 200);
  const l = await s.call("?q=c", { auth: users[2] });
  assert.deepEqual([l.status, l.body.error, l.body.scope, l.body.per], [429, "limit", "trial", undefined]);
  const l2 = await s.call("?type=video&q=c", { auth: BEARER("basic") });
  assert.deepEqual([l2.status, l2.body.scope], [429, "trial"]);
  assert.equal(s.calls.length, 2);
  assert.deepEqual((await s.use({ auth: users[2] })).body.stock_trial, { limit: 1, used: 0 });
  assert.equal(s.usage("pt").filter(n => n > 0).length, 2);
  for (const q of ["e", "f", "g"]) assert.equal((await s.call("?q=" + q, { auth: BEARER("pro") })).status, 200, q);
  assert.equal(s.calls.length, 5);
  // varsayılan 200: günlük 'sd' trial|day satırı 199 → geçer, 200 → 429 trial (per yok)
  for (const [n, want] of [[199, 200], [200, 429]]) {
    const vdb = freshDb();
    seed(vdb, today(), "sd", "trial|day", n);
    const v = setup({ db: vdb });
    const r = await v.call("?q=x", { auth: BEARER("demo") });
    assert.deepEqual([r.status, r.body.scope, r.body.per], [want, want === 429 ? "trial" : undefined, undefined], String(n));
  }
});

test("deneme: pro/enterprise use sınırsız (sayaç yok, ok unlimited); arama 200, stock_trial yok, pt/sd yazılmaz", async () => {
  const s = setup();
  for (let i = 0; i < 5; i++) {
    for (const p of ["pro", "enterprise"]) {
      const u = await s.use({ auth: BEARER(p), body: { id: i + 1 } });
      assert.deepEqual([u.status, u.body], [200, { ok: true, charged: false, unlimited: true }], p);
    }
  }
  assert.deepEqual(s.usage("pt"), []);
  assert.equal((await s.call("?q=kedi")).status, 200);
  assert.equal((await s.call("?q=kedi")).body.stock_trial, undefined);
  assert.deepEqual([s.usage("pt"), s.usage("sd")], [[], []]);
});

test("deneme use: oturum yok 401, anahtar yok 503, bozuk id 400, GET 404, gövdesiz (content-length yok) 413; demo denemesi bittiyse 403", async () => {
  const s = setup();
  assert.deepEqual((await s.use({ auth: null })).body, { ok: false, error: "login_required", charged: false });
  assert.equal((await setup({ env: { PEXELS_API_KEY: "" } }).use({ auth: BEARER("demo") })).status, 503);
  for (const id of ["1", -3, 1.5, null]) assert.deepEqual([(await s.use({ auth: BEARER("demo"), body: { id } })).body.field], ["id"], String(id));
  assert.equal((await s.use({ auth: BEARER("demo"), body: undefined })).status, 200); // boş gövde (content-length 0) geçerli
  const g = await generate(new Request("https://forms.test/gen/stock/use", { headers: { authorization: BEARER("demo") } }), new URL("https://forms.test/gen/stock/use"), s.env, ORIGIN, {}, {});
  assert.equal(g.status, 404);
  const n = await generate(new Request("https://forms.test/gen/stock/use", { method: "POST", headers: { authorization: BEARER("demo") } }), new URL("https://forms.test/gen/stock/use"), s.env, ORIGIN, {}, {});
  assert.equal(n.status, 413);
  // 14 günlük demo denemesi bitti → deneme görseli de yok
  const db = freshDb();
  db.prepare("UPDATE users SET created_at = datetime('now', '-20 days') WHERE plan = 'demo'").run();
  const e = setup({ db });
  const r = await e.call("?q=kedi", { auth: BEARER("demo") });
  assert.deepEqual([r.status, r.body.error, r.body.trial_ended], [403, "plan", true]);
  assert.deepEqual([(await e.use({ auth: BEARER("demo") })).status, e.usage("pt"), e.calls.length], [403, [], 0]);
});

// ── 26.11 ?type=video: Pexels video araması (aynı anahtar, plan kapısı, sayaçlar ve iade) ──
const vfile = (id, w, h, extra = {}) => ({ id: id * 10 + w, quality: h >= 720 || w >= 720 ? "hd" : "sd", file_type: "video/mp4", width: w, height: h, fps: 25,
  link: `https://videos.pexels.com/video-files/${id}/${id}-${w}_${h}_25fps.mp4`, ...extra });
const video = (id, extra = {}) => ({
  id, width: 1080, height: 1920, duration: 14, url: `https://www.pexels.com/video/x-${id}/`, image: `https://images.pexels.com/videos/${id}/pictures/preview-0.jpg`,
  full_res: null, tags: [], avg_color: null, user: { id: 7, name: "Ali Video", url: "https://www.pexels.com/@ali" },
  video_files: [vfile(id, 360, 640), vfile(id, 720, 1280), vfile(id, 1080, 1920), vfile(id, 1920, 1080), vfile(id, 2160, 3840)],
  video_pictures: [{ id: 1, nr: 0, picture: "https://images.pexels.com/videos/x/pictures/p-0.jpg" }],
  ...extra,
});
function videoFetch(reply = () => ({ status: 200, body: { page: 1, per_page: 15, total_results: 2, videos: [video(1), video(2)], next_page: "https://api.pexels.com/videos/search/?page=2" } })) {
  const calls = [];
  const f = async function (url, init) {
    if (this !== undefined) throw new TypeError("Illegal invocation");
    if (!String(url).startsWith("https://api.pexels.com/videos/search")) throw new Error("beklenmeyen fetch " + url);
    calls.push({ url: new URL(url), init });
    const r = await reply(calls.length);
    if (r instanceof Error) throw r;
    return new Response(typeof r.body === "string" ? r.body : JSON.stringify(r.body), { status: r.status });
  };
  return { f, calls };
}

test("type=video: Pexels videos/search'e anahtar başlıkta, sorgu/yön/sayfa/dil aynı; yanıt ince {type, videos}", async () => {
  const s = setup({ fetch: videoFetch() });
  const r = await s.call("?type=video&q=%20ofis%20&orientation=portrait&page=2&lang=tr");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.headers.get("access-control-allow-origin"), ORIGIN);
  const { url, init } = s.calls[0];
  assert.equal(url.origin + url.pathname, "https://api.pexels.com/videos/search");
  assert.deepEqual(Object.fromEntries(url.searchParams), { query: "ofis", per_page: "15", page: "2", orientation: "portrait", locale: "tr-TR" });
  assert.equal(init.headers.authorization, KEY);
  assert.deepEqual(Object.keys(r.body).sort(), ["next", "ok", "page", "per_page", "total_results", "type", "videos"]);
  assert.deepEqual([r.body.type, r.body.next, r.body.page, r.body.total_results, r.body.videos.length], ["video", true, 2, 2, 2]);
  const v = r.body.videos[0];
  assert.deepEqual(Object.keys(v).sort(), ["duration", "file", "height", "id", "poster", "src", "url", "user", "user_url", "width"]);
  assert.deepEqual(v, {
    id: 1, width: 1080, height: 1920, duration: 14, poster: "https://images.pexels.com/videos/1/pictures/preview-0.jpg", url: "https://www.pexels.com/video/x-1/",
    user: "Ali Video", user_url: "https://www.pexels.com/@ali", src: "https://videos.pexels.com/video-files/1/1-1080_1920_25fps.mp4",
    file: { width: 1080, height: 1920, quality: "hd", fps: 25 },
  });
  assert.ok(!JSON.stringify(r.body).includes(KEY) && !("photos" in r.body) && !("video_pictures" in v) && !("video_files" in v));
  // sayaçlar fotoğrafla ortak
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[1], [1], [1]]);
  // type yok ya da photo → eski fotoğraf yanıtı (type alanı eklenmez)
  const p = setup();
  for (const qs of ["?q=kedi", "?q=kedi&type=photo", "?q=kedi&type="]) {
    const pr = await p.call(qs);
    assert.equal(pr.status, 200, qs);
    assert.ok(Array.isArray(pr.body.photos) && !("type" in pr.body) && !("videos" in pr.body), qs);
  }
  assert.ok(p.calls.every(c => c.url.pathname === "/v1/search"));
});

test("type=video süzgeç: yalnız videos.pexels.com mp4; 720/1080 içinden hedef orana en yakın, eşitlikte 1080; 4K seçilmez; uygun dosya yoksa video düşer", async () => {
  const S = id => `https://videos.pexels.com/video-files/${id}/`;
  const vids = [
    // 1: dikey hedef → 1080x1920 (720x1280 aynı oranda ama 1080 öncelikli); 1920x1080 yatay elenir
    video(1),
    // 2: yatay hedefte dikey video bile olsa en yatay dosya: 1920x1080
    video(2, { width: 1920, height: 1080 }),
    // 3: yalnız 720p uygun (1080 linki yabancı alan adı, http, video/webm)
    video(3, { video_files: [vfile(3, 1080, 1920, { link: "https://player.vimeo.com/external/3.mp4" }), vfile(3, 1080, 1920, { link: "http://videos.pexels.com/a.mp4" }),
      vfile(3, 1080, 1920, { file_type: "video/webm" }), vfile(3, 720, 1280), vfile(3, 2160, 3840)] }),
    // 4: 720/1080 yok → kısa kenarı ≤1080 en büyük (540x960), 4K değil
    video(4, { video_files: [vfile(4, 360, 640), vfile(4, 540, 960), vfile(4, 2160, 3840)] }),
    // 5: yalnız 4K → düşer
    video(5, { video_files: [vfile(5, 2160, 3840)] }),
    // 6: hiç güvenli link yok → düşer
    video(6, { video_files: [vfile(6, 1080, 1920, { link: "https://videos.pexels.com.evil.example/a.mp4" }), vfile(6, 720, 1280, { link: "https://videos.pexels.com/a b.mp4" }),
      vfile(6, 720, 1280, { link: "https://videos.pexels.com/a\".mp4" }), vfile(6, 0, 0)] }),
    // 7: bozuk öğeler
    { id: "x", video_files: [] }, { id: 8 }, null,
    // 9: poster/sayfa/kullanıcı yabancı → null; kullanıcı adı 120'ye kırpılır; file_type yoksa kabul
    video(9, { image: "https://evil.example/p.jpg", url: "javascript:alert(1)", user: { name: "a".repeat(200), url: "https://evil.example/@u" },
      video_files: [vfile(9, 1080, 1920, { file_type: undefined })] }),
  ];
  const s = setup({ fetch: videoFetch(() => ({ status: 200, body: { total_results: 10, videos: vids } })) });
  const port = await s.call("?type=video&q=kedi&orientation=portrait");
  assert.equal(port.status, 200);
  const by = Object.fromEntries(port.body.videos.map(v => [v.id, v]));
  assert.deepEqual(Object.keys(by).map(Number).sort((a, b) => a - b), [1, 2, 3, 4, 9]);
  assert.equal(by[1].src, S(1) + "1-1080_1920_25fps.mp4");
  assert.equal(by[2].src, S(2) + "2-1080_1920_25fps.mp4");
  assert.equal(by[3].src, S(3) + "3-720_1280_25fps.mp4");
  assert.equal(by[4].src, S(4) + "4-540_960_25fps.mp4");
  assert.deepEqual([by[9].poster, by[9].url, by[9].user_url, by[9].user.length], [null, null, null, 120]);
  for (const v of port.body.videos) assert.match(v.src, /^https:\/\/videos\.pexels\.com\//);
  const land = await s.call("?type=video&q=kedi&orientation=landscape");
  const lb = Object.fromEntries(land.body.videos.map(v => [v.id, v]));
  assert.equal(lb[1].src, S(1) + "1-1920_1080_25fps.mp4");
  assert.equal(lb[2].src, S(2) + "2-1920_1080_25fps.mp4");
  // yön verilmezse videonun kendi oranı: 1 dikey → 1080x1920, 2 yatay → 1920x1080
  const own = await s.call("?type=video&q=kedi");
  const ob = Object.fromEntries(own.body.videos.map(v => [v.id, v]));
  assert.deepEqual([ob[1].file.width, ob[1].file.height, ob[2].file.width, ob[2].file.height], [1080, 1920, 1920, 1080]);
  // kare hedef: dikey ve yatay dosyalar orana eşit uzak → eşitlikte kısa kenarı 1080 olan seçilir (720 değil)
  const sq = await s.call("?type=video&q=kedi&orientation=square");
  assert.equal(Math.min(sq.body.videos.find(v => v.id === 1).file.width, sq.body.videos.find(v => v.id === 1).file.height), 1080);
});

test("type=video: en çok 15 öğe; eksik videos → 502 upstream ve sayaç iadesi; geçersiz type → 400 field type, Pexels çağrılmaz", async () => {
  const many = Array.from({ length: 20 }, (_, i) => video(i + 1));
  const s = setup({ fetch: videoFetch(n => n === 1 ? { status: 200, body: { total_results: 20, videos: many } } : { status: 200, body: { photos: [photo(1)] } }) });
  const r = await s.call("?type=video&q=kedi");
  assert.deepEqual([r.status, r.body.videos.length, r.body.next], [200, 15, false]);
  const bad = await s.call("?type=video&q=kedi"); // fotoğraf yanıtı videos değil
  assert.deepEqual([bad.status, bad.body], [502, { ok: false, error: "upstream", charged: false }]);
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[1], [1], [1]]);
  for (const t of ["gif", "VIDEO", "videos", "__proto__", "photo,video"]) {
    const x = await s.call(`?type=${encodeURIComponent(t)}&q=kedi`);
    assert.deepEqual([x.status, x.body.error, x.body.field], [400, "bad_input", "type"], t);
  }
  // type doğrulaması q'dan önce
  assert.equal((await s.call("?type=gif")).body.field, "type");
  assert.equal(s.calls.length, 2);
});

test("type=video Pexels 429 → 429 limit scope global, sayaçlar iade; 5xx/ağ hatası → 502 iade; sonraki başarılı arama sayılır", async () => {
  const replies = [{ status: 429, body: "rate limited detail" }, { status: 500, body: "secret" }, new Error("network secret")];
  const s = setup({ fetch: videoFetch(n => replies[n - 1] || { status: 200, body: { total_results: 1, videos: [video(1)] } }) });
  const r = await s.call("?type=video&q=kedi");
  assert.deepEqual([r.status, r.body], [429, { ok: false, error: "limit", charged: false, scope: "global" }]);
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[0], [0], [0]]);
  for (let i = 0; i < 2; i++) assert.deepEqual((await s.call("?type=video&q=kedi")).body, { ok: false, error: "upstream", charged: false });
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[0], [0], [0]]);
  assert.equal((await s.call("?type=video&q=kedi")).status, 200);
  assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[1], [1], [1]]);
});

test("type=video plan kapısı ve sınırlar fotoğrafla aynı: oturumsuz 401, denemesi bitmiş basic 403, kullanıcı tavanı ortak (foto + video)", async () => {
  const s = setup({ fetch: videoFetch(), env: { GEN_STOCK_USER_PER_DAY: "2" } });
  assert.equal((await s.call("?type=video&q=kedi", { auth: null })).status, 401);
  assert.deepEqual((await s.call("?type=video&q=ilk", { auth: BEARER("basic") })).body.stock_trial, { limit: 1, used: 0 }); // 29.11: hak aramada (yanıt harcama öncesi)
  const p = await s.call("?type=video&q=kedi", { auth: BEARER("basic") });
  assert.deepEqual([p.status, p.body.error, p.body.need, p.body.trial_used], [403, "plan", "pro", true]);
  const d = await s.call("?type=video&q=kedi", { auth: BEARER("demo") });
  assert.deepEqual([d.status, d.body.stock_trial], [200, { limit: 1, used: 0 }]);
  assert.equal((await s.call("?type=video&q=kedi")).status, 200);
  assert.equal((await s.call("?type=video&q=kopek")).status, 200);
  const l = await s.call("?type=video&q=kus");
  assert.deepEqual([l.status, l.body.error, l.body.scope], [429, "limit", "user"]);
  assert.equal(s.calls.length, 4);
  const none = setup({ fetch: videoFetch(), env: { PEXELS_API_KEY: "" } });
  assert.deepEqual([(await none.call("?type=video&q=kedi")).status, none.calls.length], [503, 0]);
});

test("E5 (27.11) saatlik tavan: kullanıcı GEN_STOCK_USER_PER_HOUR → 429 scope user per hour; global GEN_STOCK_PER_HOUR → scope global per hour; günlük 429'da per yok; reddedilen sayaçlar iade", async () => {
  const s = setup({ env: { GEN_STOCK_USER_PER_HOUR: "2", GEN_STOCK_PER_HOUR: "3" } });
  assert.equal((await s.call("?q=a")).status, 200);
  assert.equal((await s.call("?q=b", { ip: "198.51.100.9" })).status, 200);
  const u = await s.call("?q=c", { ip: "192.0.2.44" });
  assert.deepEqual([u.status, u.body.error, u.body.scope, u.body.per], [429, "limit", "user", "hour"]);
  assert.equal((await s.call("?q=d", { auth: BEARER("enterprise") })).status, 200);
  const g = await s.call("?q=e", { auth: BEARER("enterprise"), ip: "198.51.100.9" });
  assert.deepEqual([g.status, g.body.scope, g.body.per], [429, "global", "hour"]);
  assert.equal(s.calls.length, 3);
  assert.deepEqual(s.usage("sh"), [3]);
  assert.deepEqual(s.usage("sk").sort(), [1, 2]);
  assert.deepEqual(s.usage("su").sort(), [1, 2]);
  // günlük kullanıcı tavanı: per alanı yok; varsayılan saatlik tavanlar (180/40) günlük sınırları gölgelemez
  const d = setup({ env: { GEN_STOCK_USER_PER_DAY: "1" } });
  assert.equal((await d.call("?q=a")).status, 200);
  const l = await d.call("?q=b");
  assert.deepEqual([l.status, l.body.scope, l.body.per], [429, "user", undefined]);
});

// ── 05.12 ?aspect=&secs= uyum modu: sahne oranına uymayan klip düşer, uyanlar öne gelir; aspect yoksa her şey eskisi gibi ──
const { stockFit, stockVideoFit, STOCK_FIT, STOCK_VIDEO_FETCH } = await import("./generate.js");
// gerçekçi kip: Pexels bir videonun bütün dosyalarını aynı oranda verir (kısa kenarlar 360..2160)
const rvideo = (id, w, h, extra = {}, shorts = [360, 540, 720, 1080, 2160]) => {
  const k = Math.min(w, h);
  return video(id, { width: w, height: h, video_files: shorts.map(s => vfile(id, Math.round(w * s / k), Math.round(h * s / k))), ...extra });
};
const vreply = videos => () => ({ status: 200, body: { page: 1, per_page: 40, total_results: videos.length, videos, next_page: "https://api.pexels.com/videos/search/?page=2" } });

test("05.12 stockFit: sapma katmanları 0,23 / 0,36 / 0,58; vis = kırpmadan sonra görünen pay; bilinmeyen oran/ölçü → null", () => {
  assert.deepEqual([STOCK_FIT, STOCK_VIDEO_FETCH], [[0.23, 0.36, 0.58], 40]);
  const f = (w, h, a) => { const x = stockFit(w, h, a); return x && [x.tier, x.vis]; };
  assert.deepEqual(f(1080, 1920, "9:16"), [0, 1]);
  assert.deepEqual(f(1080, 1620, "9:16"), [0, 0.84]);   // 2:3
  assert.deepEqual(f(1080, 1440, "9:16"), [1, 0.75]);   // 3:4
  assert.deepEqual(f(1080, 1080, "9:16"), [2, 0.56]);   // kare: son çare
  assert.deepEqual(f(1920, 1080, "9:16"), [3, 0.32]);   // yatay klip dikey sahnede: düşer
  assert.deepEqual(f(1080, 1350, "4:5"), [0, 1]);
  assert.deepEqual(f(1080, 1440, "4:5"), [0, 0.94]);    // 3:4
  assert.deepEqual(f(1080, 1080, "4:5"), [0, 0.8]);
  assert.deepEqual(f(1080, 1920, "4:5"), [1, 0.7]);     // 9:16 klip 4:5 sahnede: kabul, ama 4:5'e yakın olan önde
  assert.deepEqual(f(1920, 1080, "4:5"), [3, 0.45]);
  assert.deepEqual(f(1920, 1080, "16:9"), [0, 1]);
  assert.deepEqual(f(1440, 1080, "16:9"), [1, 0.75]);   // 4:3
  assert.deepEqual(f(2520, 1080, "16:9"), [1, 0.76]);   // 21:9
  assert.deepEqual(f(1080, 1080, "16:9"), [2, 0.56]);
  assert.deepEqual(f(1080, 1920, "16:9"), [3, 0.32]);
  assert.deepEqual(f(1080, 1080, "1:1"), [0, 1]);
  assert.deepEqual(f(1080, 1350, "1:1"), [0, 0.8]);
  assert.deepEqual(f(1440, 1080, "1:1"), [1, 0.75]);
  assert.deepEqual(f(1920, 1080, "1:1"), [2, 0.56]);
  for (const [w, h, a] of [[0, 1080, "9:16"], [1080, 0, "9:16"], ["x", 5, "9:16"], [1080, 1920, "3:2"], [1080, 1920, "__proto__"], [1080, 1920, undefined]]) assert.equal(stockFit(w, h, a), null, String(a));
});

test("05.12 stockVideoFit dosya seçimi: orana en yakınlar içinde 1080 → 720 → 480+; 1080 üstü asla; ≤30 fps önce; uygun dosya yoksa video düşer", () => {
  const src = (v, a) => { const x = stockVideoFit(v, a); return x && [x.file.width, x.file.height, x.fit.tier]; };
  assert.deepEqual(src(rvideo(1, 1080, 1920), "9:16"), [1080, 1920, 0]);
  assert.deepEqual(src(rvideo(1, 2160, 3840), "9:16"), [1080, 1920, 0]);                          // 4K kaynak: yine 1080
  assert.deepEqual(src(rvideo(1, 1080, 1920, {}, [360, 540, 720, 2160]), "9:16"), [720, 1280, 0]);
  assert.deepEqual(src(rvideo(1, 1080, 1920, {}, [360, 540, 2160]), "9:16"), [540, 960, 0]);
  assert.equal(stockVideoFit(rvideo(1, 1080, 1920, {}, [360, 2160]), "9:16"), null);              // yalnız çok küçük + 4K
  assert.equal(stockVideoFit(rvideo(1, 1080, 1920, {}, [1440, 2160]), "9:16"), null);
  assert.deepEqual(src(rvideo(1, 1012, 1800, {}, [720, 1012]), "9:16"), [1012, 1800, 0]);        // ara boy: 900 üstü 1080 sınıfında
  assert.deepEqual(src(rvideo(1, 1080, 1920, {}, [720, 810]), "9:16"), [810, 1440, 0]);
  // fps: aynı boyda 30 fps önce; boy sınıfı fps'ten önce gelir
  const f60 = vfile(1, 1080, 1920, { fps: 60, link: "https://videos.pexels.com/video-files/1/60.mp4" }), f30 = vfile(1, 1080, 1920, { fps: 30, link: "https://videos.pexels.com/video-files/1/30.mp4" });
  assert.equal(stockVideoFit(video(1, { video_files: [f60, f30] }), "9:16").src, "https://videos.pexels.com/video-files/1/30.mp4");
  assert.equal(stockVideoFit(video(1, { video_files: [f60, vfile(1, 720, 1280, { fps: 30 })] }), "9:16").src, "https://videos.pexels.com/video-files/1/60.mp4");
  // karışık oranlı dosyalar (eski fixture): hedef orana uyan dosya seçilir, fit o dosyadan
  assert.deepEqual(src(video(1), "9:16"), [1080, 1920, 0]);
  assert.deepEqual(src(video(1), "16:9"), [1920, 1080, 0]);
  assert.deepEqual(src(rvideo(1, 1080, 1440), "4:5"), [1080, 1440, 0]);
  assert.equal(stockVideoFit(rvideo(1, 1920, 1080), "9:16"), null);                               // katman 3: düşer
  // mp4 olmayan / yabancı alan adı / ölçüsüz dosya sayılmaz
  const kotu = [vfile(1, 1080, 1920, { file_type: "video/webm" }), vfile(1, 1080, 1920, { link: "https://evil.example/a.mp4" }), vfile(1, 0, 1920)];
  assert.equal(stockVideoFit(video(1, { video_files: kotu }), "9:16"), null);
  assert.deepEqual(src(video(1, { video_files: [...kotu, vfile(1, 720, 1280)] }), "9:16"), [720, 1280, 0]);
  for (const v of [null, {}, { id: "1", video_files: [] }, { id: 1 }]) assert.equal(stockVideoFit(v, "9:16"), null);
  assert.equal(stockVideoFit(rvideo(1, 1080, 1920), "3:2"), null);
  // yanıt alanları: eski alanlar + fit
  assert.deepEqual(Object.keys(stockVideoFit(rvideo(1, 1080, 1920), "9:16")).sort(), ["duration", "file", "fit", "height", "id", "poster", "src", "url", "user", "user_url", "width"]);
});

test("05.12 aspect: üst akışa TEK istek, per_page 40 ve orana göre yön (4:5 → portrait, 1:1 → square, 16:9 → landscape); aspect orientation'ı ezer; yanıt per_page 15 + aspect + fit", async () => {
  for (const [a, yon] of [["9:16", "portrait"], ["4:5", "portrait"], ["1:1", "square"], ["16:9", "landscape"]]) {
    const s = setup({ fetch: videoFetch(vreply([rvideo(1, 1080, 1920), rvideo(2, 1920, 1080), rvideo(3, 1080, 1080)])) });
    const r = await s.call(`?type=video&q=ofis&orientation=landscape&page=3&lang=en&aspect=${encodeURIComponent(a)}&secs=4.5`);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(s.calls.length, 1, a);
    assert.deepEqual(Object.fromEntries(s.calls[0].url.searchParams), { query: "ofis", per_page: "40", page: "3", orientation: yon, locale: "en-US" }, a);
    assert.deepEqual(Object.keys(r.body).sort(), ["aspect", "next", "ok", "page", "per_page", "total_results", "type", "videos"]);
    assert.deepEqual([r.body.aspect, r.body.per_page, r.body.page, r.body.next, r.body.total_results], [a, 15, 3, true, 3]);
    assert.ok(r.body.videos.length >= 1 && r.body.videos.every(v => v.fit && v.fit.tier >= 0 && v.fit.tier <= 2 && v.fit.vis > 0.55 && v.fit.vis <= 1), a);
    assert.deepEqual([s.usage("su"), s.usage("st"), s.usage("sa")], [[1], [1], [1]], a);
  }
  // GEN_STOCK_VIDEO_FETCH 15..80 arasına sıkışır; aspect yoksa hiç okunmaz
  for (const [env, bek] of [["25", "25"], ["500", "80"], ["5", "15"], ["x", "40"]]) {
    const s = setup({ env: { GEN_STOCK_VIDEO_FETCH: env }, fetch: videoFetch() });
    await s.call("?type=video&q=ofis&aspect=9:16");
    await s.call("?type=video&q=ofis");
    assert.deepEqual(s.calls.map(c => c.url.searchParams.get("per_page")), [bek, "15"], env);
  }
});

test("05.12 aspect doğrulaması: geçersiz aspect/secs → 400 field; Pexels çağrılmaz, sayaç yazılmaz; orientation yine doğrulanır", async () => {
  const s = setup({ fetch: videoFetch() });
  for (const a of ["3:2", "9x16", "portrait", "9:16 ", "__proto__", "16:9,1:1"]) {
    const r = await s.call(`?type=video&q=ofis&aspect=${encodeURIComponent(a)}`);
    assert.deepEqual([r.status, r.body.error, r.body.field, r.body.charged], [400, "bad_input", "aspect", false], a);
  }
  for (const x of ["abc", "0", "0.2", "61", "-3", "1e1", "4,5", "4.555", "100"]) {
    const r = await s.call(`?type=video&q=ofis&aspect=9:16&secs=${encodeURIComponent(x)}`);
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "secs"], x);
  }
  const o = await s.call("?type=video&q=ofis&aspect=9:16&orientation=diagonal");
  assert.deepEqual([o.status, o.body.field], [400, "orientation"]);
  assert.deepEqual([s.calls.length, s.usage("su"), s.usage("st"), s.usage("sa")], [0, [], [], []]);
  // sınır değerler ve boş secs geçerli
  for (const x of ["0.5", "60", "3.5", "15", "7.25", ""]) assert.equal((await s.call(`?type=video&q=ofis&aspect=9:16&secs=${x}`)).status, 200, x);
  // anahtar yokken de doğrulama önce (400), geçerli istek 503
  const y = setup({ env: { PEXELS_API_KEY: "" }, fetch: videoFetch() });
  assert.deepEqual([(await y.call("?type=video&q=ofis&aspect=2:1")).status, (await y.call("?type=video&q=ofis&aspect=4:5")).status, y.calls.length], [400, 503, 0]);
});

test("05.12 aspect: uymayan klip düşer, katmana göre kararlı sıra, en çok 15; geniş havuz sayesinde uygunlar sayfanın sonundan da gelir", async () => {
  const sira = async (a, videos, ek = "") => {
    const s = setup({ fetch: videoFetch(vreply(videos)) });
    const r = await s.call(`?type=video&q=ofis&aspect=${encodeURIComponent(a)}${ek}`);
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return r.body.videos.map(v => [v.id, v.fit.tier, v.fit.vis]);
  };
  const karisik = [rvideo(1, 1920, 1080), rvideo(2, 1080, 1920), rvideo(3, 1080, 1080), rvideo(4, 1080, 1440), rvideo(5, 1080, 1620), rvideo(6, 1080, 1920), rvideo(7, 1080, 1350)];
  assert.deepEqual(await sira("9:16", karisik), [[2, 0, 1], [5, 0, 0.84], [6, 0, 1], [4, 1, 0.75], [7, 1, 0.7], [3, 2, 0.56]]);
  assert.deepEqual(await sira("4:5", karisik), [[3, 0, 0.8], [4, 0, 0.94], [5, 0, 0.83], [7, 0, 1], [2, 1, 0.7], [6, 1, 0.7]]);
  assert.deepEqual(await sira("16:9", [rvideo(1, 1080, 1920), rvideo(2, 1080, 1080), rvideo(3, 1440, 1080), rvideo(4, 1920, 1080), rvideo(5, 2520, 1080)]), [[4, 0, 1], [3, 1, 0.75], [5, 1, 0.76], [2, 2, 0.56]]);
  assert.deepEqual(await sira("1:1", [rvideo(1, 1920, 1080), rvideo(2, 1440, 1080), rvideo(3, 1080, 1350), rvideo(4, 1080, 1080), rvideo(5, 1080, 1920)]), [[3, 0, 0.8], [4, 0, 1], [2, 1, 0.75], [1, 2, 0.56], [5, 2, 0.56]]);
  // 40 öğelik havuz: ilk 28'i yatay, son 12'si dikey → dikey sahneye 12 uygun klip (eski kipte ilk 15'in hepsi yataydı)
  const havuz = Array.from({ length: 40 }, (_, i) => i < 28 ? rvideo(i + 1, 1920, 1080) : rvideo(i + 1, 1080, 1920));
  assert.deepEqual((await sira("9:16", havuz)).map(x => x[0]), Array.from({ length: 12 }, (_, i) => 29 + i));
  // 40 uygun klip → ilk 15, Pexels sırası korunur; 40'tan fazlası hiç işlenmez
  const cok = Array.from({ length: 50 }, (_, i) => rvideo(i + 1, 1080, 1920));
  assert.deepEqual((await sira("9:16", cok)).map(x => x[0]), Array.from({ length: 15 }, (_, i) => i + 1));
  const sonda = Array.from({ length: 45 }, (_, i) => i < 40 ? rvideo(i + 1, 1920, 1080) : rvideo(i + 1, 1080, 1920));
  assert.deepEqual(await sira("9:16", sonda), []);
  // bozuk öğeler sessizce düşer
  assert.deepEqual((await sira("9:16", [null, { id: 9 }, rvideo(3, 1080, 1920), "x"])).map(x => x[0]), [3]);
});

test("05.12 secs: aynı katmanda sahneye yeten (süre ≥ secs + 0,7) klip önce; katman sırası bozulmaz; secs yoksa süreye bakılmaz", async () => {
  const videos = [rvideo(1, 1080, 1920, { duration: 5 }), rvideo(2, 1080, 1920, { duration: 7 }), rvideo(3, 1080, 1440, { duration: 20 }), rvideo(4, 1080, 1920, { duration: 6 }), rvideo(5, 1080, 1920, { duration: 30 }), rvideo(6, 1080, 1920, { duration: 0 })];
  const ids = async ek => { const s = setup({ fetch: videoFetch(vreply(videos)) }); return (await s.call("?type=video&q=ofis&aspect=9:16" + ek)).body.videos.map(v => v.id); };
  assert.deepEqual(await ids(""), [1, 2, 4, 5, 6, 3]);
  assert.deepEqual(await ids("&secs=6"), [2, 5, 1, 4, 6, 3]);   // 6,7 sn gerekir: 7 ve 30 yeter; 5, 6 ve süresi bilinmeyen arkada; 3:4 klip yine en sonda
  assert.deepEqual(await ids("&secs=4"), [1, 2, 4, 5, 6, 3]);   // 4,7 sn: süresi bilinen hepsi yeter, bilinmeyen kendi sırasında sonda
  assert.deepEqual(await ids("&secs=40"), [1, 2, 4, 5, 6, 3]);  // hiçbiri yetmiyor → sıra değişmez, sonuç boşalmaz
});

test("05.12 aspect yoksa yanıt ve üst akış isteği eskisiyle birebir (secs yok sayılır); fotoğraf araması aspect/secs'i hiç okumaz", async () => {
  const s = setup({ fetch: videoFetch() });
  const a = await s.call("?type=video&q=ofis&orientation=portrait&page=2&lang=tr");
  const b = await s.call("?type=video&q=ofis&orientation=portrait&page=2&lang=tr&secs=abc&aspect=");
  assert.equal(b.status, 200);
  assert.deepEqual(b.body, a.body);
  assert.deepEqual(Object.keys(b.body).sort(), ["next", "ok", "page", "per_page", "total_results", "type", "videos"]);
  assert.ok(b.body.videos.every(v => !("fit" in v)));
  assert.deepEqual(Object.fromEntries(s.calls[1].url.searchParams), { query: "ofis", per_page: "15", page: "2", orientation: "portrait", locale: "tr-TR" });
  const p = setup();
  const f1 = await p.call("?q=ofis&orientation=square");
  const f2 = await p.call("?q=ofis&orientation=square&aspect=bozuk&secs=abc");
  assert.deepEqual([f2.status, f2.body], [200, f1.body]);
  assert.deepEqual(Object.fromEntries(p.calls[1].url.searchParams), Object.fromEntries(p.calls[0].url.searchParams));
  assert.equal("aspect" in f2.body, false);
});

test("05.12 aspect kipinde muhasebe aynı: deneme hakkı tek aramada düşer (ikincisi Pexels'e gitmez); 429/5xx'te sayaçlar iade", async () => {
  const s = setup({ fetch: videoFetch(vreply([rvideo(1, 1080, 1920)])) });
  const r = await s.call("?type=video&q=ofis&aspect=9:16&secs=4", { auth: BEARER("demo") });
  assert.deepEqual([r.status, r.body.stock_trial, r.body.aspect, r.body.videos.length], [200, { limit: 1, used: 0 }, "9:16", 1]);
  assert.deepEqual([s.usage("su"), s.usage("pt"), s.calls.length], [[1], [1], 1]);
  const r2 = await s.call("?type=video&q=ofis&aspect=16:9", { auth: BEARER("demo") });
  assert.deepEqual([r2.status, r2.body.error, r2.body.trial_used, s.calls.length, s.usage("pt")], [403, "plan", true, 1, [1]]);
  const replies = [{ status: 429, body: "x" }, { status: 500, body: "x" }, new Error("ag"), { status: 200, body: { videos: "yok" } }];
  const e = setup({ fetch: videoFetch(n => replies[n - 1] || vreply([rvideo(1, 1080, 1920)])()) });
  assert.deepEqual((await e.call("?type=video&q=ofis&aspect=4:5")).body, { ok: false, error: "limit", charged: false, scope: "global" });
  for (let i = 0; i < 3; i++) assert.deepEqual((await e.call("?type=video&q=ofis&aspect=4:5")).body, { ok: false, error: "upstream", charged: false });
  assert.deepEqual([e.usage("su"), e.usage("st"), e.usage("sa")], [[0], [0], [0]]);
  assert.equal((await e.call("?type=video&q=ofis&aspect=4:5")).status, 200);
  assert.deepEqual([e.usage("su"), e.usage("st"), e.usage("sa"), e.calls.length], [[1], [1], [1], 5]);
});
