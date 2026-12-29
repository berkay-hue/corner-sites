// node --test src/cms.test.mjs — A14 otomatik blog yazarı (src/cms.js): kapı (CMS_ENABLED / tablo yok → 503), plan site sınırı,
// yanıtlarda ve dışa aktarmada sır yok, kota önden düşme + iade, İstanbul zamanlaması, 90 gün temizliği, OAuth bilet akışı,
// bağlantı kaldırma / hesap silme, izin listesi. D1 yerine node:sqlite; gerçek ağ yok (fetch sahte, sağlayıcı probe'ları taklit).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, pbkdf2Sync } from "node:crypto";
// Gerçek saat; cmsPurge dakikasına (UTC 0–4) denk gelirse aynı saatin 5. dakikasına ileri alınır (≤ 5 dk; geri almak az önce
// açılan yazıyı vakti gelmemiş yapar). Temizlik o dakikada tik bütçesinden 1 D1 alır; bütçe sınırındaki testlerde (e-posta adımı)
// duvar saatine bağlı kararsızlık yapıyordu (25.12).
const purgeDisi = () => { const t = Date.now(), m = Math.floor(t / 60000) % 60; return m < 5 ? t - (t % 60000) + (5 - m) * 60000 : t; };

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

// Gerçek ağ çağrısı olmasın: her test kendi sahte f'sini verir; genel fetch çağrılırsa test düşer
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { platform } = await import("./platform.js");
const { APP_ROUTES } = await import("./sites.js");
const { nextRunAt, cmsPurge, cmsTick, cmsOAuthCallback, CMS_IDLE_SQL, CMS_IDLE_MIN_D1 } = await import("./cms.js");
const { PROVIDERS } = await import("./cms-providers.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans"].map(n => read(`../migrations/${n}.sql`));
const CMS = ["0019_cms", "0021_cms_send_now", "0060_cms_posts_meta"].map(n => read(`../migrations/${n}.sql`)).join("\n");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  // D1 batch gibi: her ifade için {results, meta}; tek işlem
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const { sql, args } = s.raw(), p = db.prepare(sql);
        if (p.columns().length) return { results: p.all(...args).map(r => ({ ...r })), meta: {} };
        const i = p.run(...args);
        return { results: [], meta: { changes: Number(i.changes) } };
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
const KEY = "x".repeat(16) + "ABCD"; // sahte anahtar (son 4: ABCD)
const b64u = b => Buffer.from(b).toString("base64url");

// smc: kullanıcı 1 (A), 2 (M); brandcorner.co: 3 (B)
function freshDb({ cms = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (cms) db.exec(CMS);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  s(tok("B"), u("brandcorner.co", "b@ornek.test"));
  // C1: blog otomatiği Pro'dan itibaren (demo/basic cms_sites 0 → 403 plan_required); testlerin varsayılanı pro
  db.exec("UPDATE users SET plan = 'pro'");
  return db;
}

const ENV = {
  PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", CMS_ENABLED: "1", OAUTH_TOKEN_KEY: Buffer.alloc(32, 7).toString("base64"),
  GEN_ENABLED: "1", ANTHROPIC_API_KEY: "test", GEN_SALT: "salt", TURNSTILE_SECRET: "t", GEN_MODEL: "m",
  WPCOM_CLIENT_ID: "cid", WPCOM_CLIENT_SECRET: "csecret", CMS_LEAD_HOURS: "0", // önden hazırlama kapalı: eski testler saatten bağımsız
};
function setup(db = freshDb(), extra = {}) {
  const env = { DB: d1(db), ...ENV, ...extra };
  const call = async (method, path, { token = tok("A"), body, origin = APP, ip = "10.0.0.1" } = {}) => {
    const headers = { "cf-connecting-ip": ip, "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json(), headers: res.headers };
  };
  return { db, env, call };
}

// Sağlayıcı taklitleri (ağ yok); her test sonunda geri alınır
function stubProviders(t) {
  const hp = PROVIDERS.hubspot, wp = PROVIDERS.wpcom;
  const orig = { probe: hp.probe, wprobe: wp.probe, exchange: wp.oauth.exchange };
  hp.probe = async inputs => ({ ok: true, account: { name: "Blog", url: "https://blog.example.test" }, options: {}, config: {}, creds: { api_key: inputs.api_key } });
  wp.oauth.exchange = async () => ({ ok: true, creds: { access_token: "tok-sahte-" + "y".repeat(20) }, config: { blog_id: "123", blog_url: "https://wp.example.test" } });
  wp.probe = async inputs => ({ ok: true, account: { name: "WP Blog", url: "https://wp.example.test" }, options: {}, config: { blog_id: inputs.blog_id }, creds: { access_token: inputs.access_token } });
  t.after(() => { hp.probe = orig.probe; wp.probe = orig.wprobe; wp.oauth.exchange = orig.exchange; });
}
const connect = (call, token = tok("A"), extra = {}) => call("POST", "/app/cms/connect", { token, body: { platform: "hubspot", inputs: { api_key: KEY }, ...extra } });

// Sır taşıyan alan adı ya da değer içeriyor mu (yalnız hint serbest)
function noSecrets(obj) {
  const s = JSON.stringify(obj);
  for (const k of ["secret_box", "token_box", "api_key", "access_token", "client_secret", "refresh_token"]) assert.ok(!s.includes(`"${k}"`), k);
  assert.ok(!s.includes(KEY), "anahtar değeri");
  assert.ok(!s.includes("tok-sahte-"), "token değeri");
}

// ---- kapı ----
test("CMS_ENABLED kapalı → 503 not_ready", async () => {
  const { call } = setup(freshDb(), { CMS_ENABLED: "0" });
  const r = await call("GET", "/app/cms");
  assert.deepEqual([r.status, r.body.error], [503, "not_ready"]);
});

test("cms tabloları yok → 503 not_ready", async () => {
  const { call } = setup(freshDb({ cms: false }));
  for (const [m, p] of [["GET", "/app/cms"], ["GET", "/app/cmsposts"], ["POST", "/app/cms/1/pause"]]) {
    const r = await call(m, p, { body: m === "POST" ? {} : undefined });
    assert.deepEqual([r.status, r.body.error], [503, "not_ready"], p);
  }
});

// ---- plan site sınırı ----
// 24.11: pro ve enterprise tek site; enterprise'a ek site plan_limits.cms_sites ile (iletişimle) verilir
for (const [plan, limit, limits] of [["pro", 1], ["enterprise", 1, '{"linkedin_blog":50}'], ["enterprise", 3, '{"cms_sites":3}']]) {
  test(`connect plan sınırı: ${plan} ${limit}, fazlası 403 site_limit`, async t => {
    stubProviders(t);
    const { db, call } = setup();
    db.prepare("UPDATE users SET plan = ?, plan_limits = ? WHERE id = 1").run(plan, limits ?? null);
    for (let i = 0; i < limit; i++) {
      const r = await connect(call);
      assert.equal(r.status, 200, `${i}: ${JSON.stringify(r.body)}`);
    }
    const over = await connect(call);
    assert.deepEqual([over.status, over.body.error], [403, "site_limit"]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites WHERE user_id = 1").get().n, limit);
    const l = await call("GET", "/app/cms");
    assert.deepEqual(l.body.limits, { sites: limit, used: limit, per_week_max: plan === "enterprise" ? 7 : 3, plan_required: null });
  });
}

// 24.11 öncesi 2 sitesi olan pro kullanıcı: siteler görünür ve yönetilir, yeni bağlantı 403 (0'a inene dek)
test("sınır 1'e indi, 2 etkin site: GET used 2, pause/resume/disconnect 200, connect 0'a dek 403", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise', plan_limits = '{\"cms_sites\":2}' WHERE id = 1").run();
  const a = (await connect(call)).body.site, b = (await connect(call)).body.site;
  assert.ok(a?.id && b?.id);
  db.prepare("UPDATE users SET plan = 'pro', plan_limits = NULL WHERE id = 1").run();
  const l = await call("GET", "/app/cms");
  assert.deepEqual([l.status, l.body.sites.length, l.body.limits.sites, l.body.limits.used], [200, 2, 1, 2]);
  assert.deepEqual((await connect(call)).body.error, "site_limit");
  const pz = await call("POST", `/app/cms/${a.id}/pause`, { body: {} });
  assert.deepEqual([pz.status, pz.body.site.state], [200, "duraklatildi"]);
  const rs = await call("POST", `/app/cms/${a.id}/resume`, { body: {} });
  assert.deepEqual([rs.status, rs.body.site.state], [200, "aktif"]);
  assert.equal((await call("POST", `/app/cms/${a.id}/disconnect`, { body: {} })).status, 200);
  const over = await connect(call);
  assert.deepEqual([over.status, over.body.error], [403, "site_limit"]);
  assert.equal((await call("POST", `/app/cms/${b.id}/disconnect`, { body: {} })).status, 200);
  assert.equal((await connect(call)).status, 200);
});

// ---- C1 plan kapısı: demo/basic (cms_sites 0) ve plan yok → 403 plan_required {plan:"pro"}; okuma, duraklatma, kaldırma serbest ----
for (const plan of ["demo", "basic", "bilinmeyen"]) {
  test(`plan kapısı: ${plan} → yazan uçlar 403 plan_required; GET/pause/disconnect serbest; limits kilitli`, async t => {
    stubProviders(t);
    const { db, call } = setup();
    const s = (await connect(call)).body.site; // pro iken bağlandı
    db.prepare("UPDATE users SET plan = ?, created_at = datetime('now') WHERE id = 1").run(plan);
    const gated = [
      ["/app/cms/probe", { platform: "hubspot", inputs: { api_key: KEY } }],
      ["/app/cms/connect", { platform: "hubspot", inputs: { api_key: KEY }, settings: DAILY }], // plan_frequency/site_limit'ten önce
      [`/app/cms/${s.id}/settings`, { per_week: 1, days: [1] }],
      [`/app/cms/${s.id}/run`, { rid: RID }],
      [`/app/cms/${s.id}/resume`, {}],
      ["/app/cmsposts/999/retry", {}],
      ["/app/cmsoauth/start", { platform: "wpcom" }],
      ["/app/cmsoauth/finish", { ticket: "x".repeat(43) }],
    ];
    for (const [p, body] of gated) {
      const r = await call("POST", p, { body });
      assert.deepEqual([r.status, r.body.ok, r.body.error, r.body.plan], [403, false, "plan_required", "pro"], p);
    }
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
    const l = await call("GET", "/app/cms");
    assert.equal(l.status, 200);
    assert.deepEqual(l.body.limits, { sites: 0, used: 1, per_week_max: 0, plan_required: "pro" });
    assert.equal((await call("GET", "/app/cmsposts")).status, 200);
    const pz = await call("POST", `/app/cms/${s.id}/pause`, { body: {} });
    assert.deepEqual([pz.status, pz.body.site.state], [200, "duraklatildi"]);
    assert.equal((await call("POST", `/app/cms/${s.id}/disconnect`, { body: {} })).status, 200);
    // Pro'ya geçince yeniden bağlanır
    db.prepare("UPDATE users SET plan = 'pro' WHERE id = 1").run();
    assert.equal((await connect(call)).status, 200);
    assert.equal((await call("GET", "/app/cms")).body.limits.plan_required, null);
  });
}

test("plan kapısı: cmsTick basic'e düşen kullanıcının aktif sitesini üretmeden duraklatır (plan_required); Pro'da resume", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  const calls = [];
  const out = await cmsTick(env, async url => { calls.push(String(url)); return LLM_OK(); }, { log: () => {} });
  assert.equal(out.plan_paused, 1, JSON.stringify(out));
  assert.deepEqual([out.scheduled, out.quota, out.produced, calls.length], [0, 0, 0, 0]);
  assert.deepEqual(counters(db), { lb: 0, u: 0 });
  const row = db.prepare("SELECT state, last_error, next_run_at, lease_until FROM cms_sites WHERE id = ?").get(s.id);
  assert.deepEqual({ ...row }, { state: "duraklatildi", last_error: "plan_required", next_run_at: null, lease_until: null });
  const l = await call("GET", "/app/cms");
  assert.deepEqual([l.body.sites[0].state, l.body.sites[0].last_error], ["duraklatildi", "plan_required"]);
  assert.deepEqual((await call("POST", `/app/cms/${s.id}/resume`, { body: {} })).body.error, "plan_required");
  db.prepare("UPDATE users SET plan = 'pro' WHERE id = 1").run();
  const res = await call("POST", `/app/cms/${s.id}/resume`, { body: {} });
  assert.deepEqual([res.status, res.body.site.state, res.body.site.last_error], [200, "aktif", null]);
});

// ---- C1 Cloudflare Pages: DB'de platform github + config.host cloudflare; çıktıda provider "cloudflare" ----
test("cloudflare: providers'ta github'ın ardından (stored_as github); connect platform github + config.host; site.provider cloudflare", async t => {
  const gh = PROVIDERS.github, orig = gh.probe;
  gh.probe = async inputs => ({ ok: true, account: { name: `${inputs.owner}/${inputs.repo}`, url: `https://github.com/${inputs.owner}/${inputs.repo}` }, options: {},
    config: { owner: inputs.owner, repo: inputs.repo, branch: "main", ssg: "hugo", path_template: "content/posts/{slug}.md" }, creds: { token: inputs.token } });
  t.after(() => { gh.probe = orig; });
  const { db, call } = setup();
  // iki site bağlanıyor: pro tek site (24.11), ek site enterprise plan_limits.cms_sites ile
  db.prepare("UPDATE users SET plan = 'enterprise', plan_limits = '{\"cms_sites\":3}' WHERE id = 1").run();
  const l0 = await call("GET", "/app/cms");
  const ids = l0.body.providers.map(p => p.id);
  assert.equal(ids[ids.indexOf("github") + 1], "cloudflare");
  const cf = l0.body.providers.find(p => p.id === "cloudflare");
  assert.deepEqual([cf.name, cf.auth, cf.stored_as], ["Cloudflare Pages", "key", "github"]);
  assert.ok(cf.fields.some(f => f.key === "base_url" && f.required === false));
  for (const p of l0.body.providers) assert.equal(p.stored_as, p.id === "cloudflare" ? "github" : p.id, p.id);
  const inputs = { owner: "acme", repo: "site", token: "github_pat_" + "z".repeat(20), ssg: "hugo", base_url: "acme.pages.dev" };
  const pr = await call("POST", "/app/cms/probe", { body: { platform: "cloudflare", inputs } });
  assert.deepEqual([pr.status, pr.body.account.url], [200, "https://acme.pages.dev/"], JSON.stringify(pr.body));
  const c = await call("POST", "/app/cms/connect", { body: { platform: "cloudflare", inputs } });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  assert.deepEqual([c.body.site.platform, c.body.site.provider, c.body.site.base_url], ["github", "cloudflare", "https://acme.pages.dev/"]);
  const row = db.prepare("SELECT platform, config FROM cms_sites WHERE id = ?").get(c.body.site.id);
  assert.equal(row.platform, "github");
  const cfg = JSON.parse(row.config);
  assert.deepEqual([cfg.host, cfg.pages_url, cfg.repo], ["cloudflare", "https://acme.pages.dev/", "site"]);
  // düz GitHub satırı provider = platform
  const g = await call("POST", "/app/cms/connect", { body: { platform: "github", inputs: { ...inputs, base_url: undefined } } });
  assert.deepEqual([g.status, g.body.site.platform, g.body.site.provider], [200, "github", "github"]);
  const l = await call("GET", "/app/cms");
  assert.deepEqual(l.body.sites.map(s => s.provider).sort(), ["cloudflare", "github"]);
  // ayar değişikliği config.host'u korur
  const st = await call("POST", `/app/cms/${c.body.site.id}/settings`, { body: { per_week: 1, days: [2] } });
  assert.deepEqual([st.status, st.body.site.provider], [200, "cloudflare"]);
  // geçersiz Pages adresi → 400 benzeri hata, satır eklenmez
  const bad = await call("POST", "/app/cms/connect", { body: { platform: "cloudflare", inputs: { ...inputs, base_url: "http://127.0.0.1" } } });
  assert.equal(bad.body.ok, false);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 2);
});

test("kaldırılan site sınıra sayılmaz", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise', plan_limits = '{\"cms_sites\":1}' WHERE id = 1").run();
  const a = await connect(call);
  assert.equal((await connect(call)).status, 403);
  assert.equal((await call("POST", `/app/cms/${a.body.site.id}/disconnect`, { body: {} })).status, 200);
  assert.equal((await connect(call)).status, 200);
});

// ---- sır yok ----
test("connect/list/export yanıtlarında sır yok; yalnız hint", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const c = await connect(call);
  assert.equal(c.status, 200);
  assert.equal(c.body.site.hint, "ABCD");
  noSecrets(c.body);
  assert.ok(db.prepare("SELECT secret_box FROM cms_sites").get().secret_box, "şifreli kutu DB'de");
  assert.ok(!db.prepare("SELECT secret_box FROM cms_sites").get().secret_box.includes(KEY), "DB'de düz anahtar yok");
  const l = await call("GET", "/app/cms");
  assert.equal(l.status, 200);
  noSecrets({ sites: l.body.sites, posts: l.body.posts }); // providers[].fields alan tanımı (api_key adı) içerir, değer değil
  assert.ok(!JSON.stringify(l.body).includes(KEY));
  assert.equal(l.body.sites[0].hint, "ABCD");
  const e = await call("GET", "/app/export");
  assert.equal(e.status, 200);
  assert.equal(e.body.cms_sites.length, 1);
  assert.ok(!("hint" in e.body.cms_sites[0]) && !("secret_box" in e.body.cms_sites[0]));
  noSecrets(e.body);
});

// ---- kota ----
const LLM_OK = () => new Response(JSON.stringify({
  stop_reason: "end_turn", model: "m", usage: {},
  content: [{ type: "text", text: JSON.stringify({ drafts: [{ angle: "blog", title: "Başlık", meta: "açıklama", text: "Giriş paragrafı.\n\n## Bölüm\n\nMetin." }] }) }],
}), { status: 200, headers: { "content-type": "application/json" } });
const LLM_FAIL = () => new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "x" } }), { status: 400, headers: { "content-type": "application/json" } });
const counters = db => ({
  lb: db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_month WHERE user_id = 1 AND kind = 'lb'").get().n,
  u: db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'u'").get().n,
});
const RID = "123e4567-e89b-42d3-a456-426614174000";

test("run kotayı önden düşer; aynı rid aynı yazı; cmsTick üretimde tekrar düşmez", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.post.state, "uretiliyor");
  assert.deepEqual(counters(db), { lb: 1, u: 1 });
  const again = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(again.body.post.id, r.body.post.id);
  assert.deepEqual(counters(db), { lb: 1, u: 1 });
  const calls = [];
  const out = await cmsTick(env, async (url, init) => { calls.push(String(url)); return LLM_OK(); }, { log: () => {} });
  assert.equal(out.produced, 1, JSON.stringify(out));
  assert.ok(calls.every(u => u.startsWith("https://api.anthropic.com/")), calls.join());
  const p = db.prepare("SELECT * FROM cms_posts WHERE id = ?").get(r.body.post.id);
  assert.equal(p.state, "hazir");
  assert.equal(p.title, "Başlık");
  assert.equal(p.charged, 1);
  assert.deepEqual(counters(db), { lb: 1, u: 1 });
});

test("üretim başarısız → kota iade edilir (charged 0, basarisiz); iade tekrarlanmaz", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.deepEqual(counters(db), { lb: 1, u: 1 });
  const out = await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.equal(out.produce_failed, 1, JSON.stringify(out));
  const p = db.prepare("SELECT * FROM cms_posts WHERE id = ?").get(r.body.post.id);
  assert.deepEqual([p.state, p.charged, p.last_error], ["basarisiz", 0, "llm_fail"]);
  assert.deepEqual(counters(db), { lb: 0, u: 0 });
  await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.deepEqual(counters(db), { lb: 0, u: 0 });
});

test("run: geçersiz rid 400; aylık kota doluysa 402 quota", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  assert.equal((await call("POST", `/app/cms/${s.id}/run`, { body: { rid: "x" } })).status, 400);
  const month = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
  db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 1, 'lb', 40)").run(month);
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.deepEqual([r.status, r.body.error], [402, "quota"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
});

// ---- 23.12 ek hak bakiyesi (hak-ek.js; inceleme #1/#7): plan hakkı bitince ek'ten (charged 2), iade taşma hesabıyla ----
const ekLb = db => db.prepare("SELECT n FROM gen_usage WHERE day = 'lb_ek' AND key = 'u:1'").get()?.n ?? null;
test("ek hak: lb 40/40 + ek 1 → run 200 (charged 2, ek 0); üretim hatasında ek geri gelir; ek yokken 402", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const month = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
  db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 1, 'lb', 40)").run(month);
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES ('lb_ek', 'u:1', 'lbe', 1)").run();
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT charged FROM cms_posts WHERE id = ?").get(r.body.post.id).charged, 2);
  assert.deepEqual([counters(db).lb, ekLb(db)], [41, 0]);
  const out = await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.equal(out.produce_failed, 1, JSON.stringify(out));
  assert.deepEqual([counters(db).lb, ekLb(db)], [40, 1], "iade: ek geri, gen_month geri");
  await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.deepEqual([counters(db).lb, ekLb(db)], [40, 1], "iade tekrarlanmaz");
  db.prepare("UPDATE gen_usage SET n = 0 WHERE day = 'lb_ek'").run();
  const q = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID2 } });
  assert.deepEqual([q.status, q.body.error], [402, "quota"]);
});

test("ek hak yarışı: plan yolundan ayrılan yazı (charged 1), araya ek yolundan üretim girmişken iade edilince ek birimi kaybolmaz", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const month = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
  db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 1, 'lb', 39)").run(month);
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES ('lb_ek', 'u:1', 'lbe', 1)").run();
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(db.prepare("SELECT charged FROM cms_posts WHERE id = ?").get(r.body.post.id).charged, 1);
  // araya ek yolundan bir LinkedIn üretimi (gen_month 40 → 41, ek 1 → 0)
  db.prepare("UPDATE gen_month SET n = n + 1 WHERE month = ? AND user_id = 1 AND kind = 'lb'").run(month);
  db.prepare("UPDATE gen_usage SET n = n - 1 WHERE day = 'lb_ek' AND key = 'u:1'").run();
  await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.deepEqual([counters(db).lb, ekLb(db)], [40, 1], "toplam 40 + 1 ek, harcanan 40 → 1 ek kalır");
});

// ---- "Şimdi bir yazı yaz" (25.11): site başına günde 1 elle tetik, aktif olmayan sitede 409, takvim bozulmaz ----
const RID2 = "223e4567-e89b-42d3-a456-426614174001", RID3 = "323e4567-e89b-42d3-a456-426614174002";
const cmN = db => db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'cm'").get().n;

test("şimdi yaz: oturum yok 401, başka kullanıcının sitesi 404, Pro altı plan 403 plan_required", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const anon = await call("POST", `/app/cms/${s.id}/run`, { token: null, body: { rid: RID } });
  assert.equal(anon.status, 401, JSON.stringify(anon.body));
  const other = await call("POST", `/app/cms/${s.id}/run`, { token: tok("M"), body: { rid: RID } });
  assert.deepEqual([other.status, other.body.error], [404, "not_found"]);
  for (const plan of ["basic", "demo"]) {
    db.prepare("UPDATE users SET plan = ?, created_at = datetime('now') WHERE id = 1").run(plan);
    const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
    assert.deepEqual([r.status, r.body.error, r.body.plan], [403, "plan_required", "pro"], plan);
  }
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
  assert.deepEqual({ ...counters(db), cm: cmN(db) }, { lb: 0, u: 0, cm: 0 });
});

test("şimdi yaz: günde 1 tetik → ikinci rid 429 daily_limit (kota düşmez); aynı rid idempotent; başka site ayrı hak", async t => {
  stubProviders(t);
  const db = freshDb();
  db.prepare("UPDATE users SET plan = 'enterprise', plan_limits = '{\"cms_sites\":2}' WHERE id = 1").run();
  const { call } = setup(db);
  const s = (await connect(call)).body.site;
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.post.state, "uretiliyor");
  assert.deepEqual({ ...counters(db), cm: cmN(db) }, { lb: 1, u: 1, cm: 1 });
  const same = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.deepEqual([same.status, same.body.post.id], [200, r.body.post.id]);
  const second = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID2 } });
  assert.deepEqual([second.status, second.body.error], [429, "daily_limit"]);
  assert.match(second.body.reset_at, /^\d{4}-\d{2}-\d{2}T21:00:00/);
  assert.deepEqual({ ...counters(db), cm: cmN(db) }, { lb: 1, u: 1, cm: 1 });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 1);
  // ikinci site kendi günlük hakkını kullanır
  const s2 = (await call("POST", "/app/cms/connect", { body: { platform: "hubspot", inputs: { api_key: "z".repeat(16) + "WXYZ" } } })).body.site;
  assert.ok(s2?.id, "ikinci site");
  const r2 = await call("POST", `/app/cms/${s2.id}/run`, { body: { rid: RID3 } });
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  assert.deepEqual({ ...counters(db), cm: cmN(db) }, { lb: 2, u: 2, cm: 2 });
});

test("şimdi yaz: aylık hak doluysa 402 quota (günlük tetik harcanmaz)", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const month = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
  db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 1, 'lb', 40)").run(month);
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.deepEqual([r.status, r.body.error], [402, "quota"]);
  assert.equal(cmN(db), 0);
  db.prepare("DELETE FROM gen_month").run();
  const ok2 = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID2 } });
  assert.equal(ok2.status, 200, JSON.stringify(ok2.body));
});

test("şimdi yaz: duraklatılmış / hatalı sitede 409 site_state; kaldırılmış site 404", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  for (const st of ["duraklatildi", "hata"]) {
    db.prepare("UPDATE cms_sites SET state = ? WHERE id = ?").run(st, s.id);
    const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
    assert.deepEqual([r.status, r.body.error, r.body.state], [409, "site_state", st], st);
  }
  db.prepare("UPDATE cms_sites SET state = 'aktif' WHERE id = ?").run(s.id);
  assert.equal((await call("POST", `/app/cms/${s.id}/disconnect`, { body: {} })).status, 200);
  const gone = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.ok([404, 409].includes(gone.status), String(gone.status));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
  assert.deepEqual({ ...counters(db), cm: cmN(db) }, { lb: 0, u: 0, cm: 0 });
});

test("şimdi yaz: takvim (next_run_at) değişmez; cmsTick elle yazıyı üretir, planlı tur da ayrıca çalışır", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const before = db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at;
  assert.ok(before, "takvim var");
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(r.status, 200);
  assert.equal(db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at, before);
  const out = await cmsTick(env, async () => LLM_OK(), { log: () => {} });
  assert.equal(out.produced, 1, JSON.stringify(out));
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(r.body.post.id).state, "hazir");
  assert.equal(db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at, before, "elle üretim takvimi kaydırmaz");
  // planlı zaman gelince normal tur yine yazı ekler ve sonraki zamanı takvimden hesaplar
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  await cmsTick(env, async () => LLM_OK(), { log: () => {} });
  const sched = db.prepare("SELECT COUNT(*) AS n FROM cms_posts WHERE cms_site_id = ? AND slot NOT LIKE 'manual:%'").get(s.id).n;
  assert.equal(sched, 1);
  const after = db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at;
  // sonraki zaman takvimden (gün/saat) yeniden hesaplanır: elle tetik olmasa da aynı olacak yuva, ileride
  assert.equal(after, before);
  assert.ok(after > db.prepare("SELECT datetime('now') AS t").get().t);
});

test("şimdi yaz: üretim başarısız → günlük tetik de iade edilir, aynı gün yeniden denenebilir", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(r.status, 200);
  assert.equal(cmN(db), 1);
  await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.deepEqual({ ...counters(db), cm: cmN(db) }, { lb: 0, u: 0, cm: 0 });
  const again = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID2 } });
  assert.equal(again.status, 200, JSON.stringify(again.body));
  assert.equal(cmN(db), 1);
});

const cuN = db => db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'cu'").get().n;

test("şimdi yaz: aynı rid ile eşzamanlı iki istek → ikisi de aynı yazıyı döner (429 değil), sayaçlar bir kez düşer", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const [a, b] = await Promise.all([1, 2].map(() => call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } })));
  assert.deepEqual([a.status, b.status], [200, 200], JSON.stringify([a.body, b.body]));
  assert.equal(a.body.post.id, b.body.post.id);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 1);
  assert.deepEqual({ ...counters(db), cm: cmN(db), cu: cuN(db) }, { lb: 1, u: 1, cm: 1, cu: 1 });
});

test("şimdi yaz: tetik sayacı dolu ama aynı rid'in yazısı var → yazı döner (yarışın kaybeden tarafı)", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const r = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(r.status, 200);
  // ilk prev kontrolünü kaçırmış ikinci isteği taklit et: ilk SELECT boş döner, sonrakiler gerçek
  const real = db.prepare.bind(db);
  let missed = false;
  db.prepare = sql => {
    const st = real(sql);
    if (!missed && /FROM cms_posts WHERE cms_site_id = \? AND slot = \?/.test(sql)) {
      missed = true;
      return new Proxy(st, { get: (o, k) => k === "get" ? () => undefined : (typeof o[k] === "function" ? o[k].bind(o) : o[k]) });
    }
    return st;
  };
  t.after(() => { db.prepare = real; });
  const b = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  db.prepare = real;
  assert.ok(missed, "taklit devreye girdi");
  assert.deepEqual([b.status, b.body.post?.id], [200, r.body.post.id], JSON.stringify(b.body));
  assert.deepEqual({ ...counters(db), cm: cmN(db), cu: cuN(db) }, { lb: 1, u: 1, cm: 1, cu: 1 });
});

test("şimdi yaz: siteyi kaldırıp yeniden bağlamak günlük tetiği sıfırlamaz (Pro, 1 site); üretim hatası iki sayacı da iade eder", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  assert.equal((await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } })).status, 200);
  assert.equal((await call("POST", `/app/cms/${s.id}/disconnect`, { body: {} })).status, 200);
  const s2 = (await connect(call)).body.site;
  assert.ok(s2?.id && s2.id !== s.id, "yeni site kaydı");
  const r2 = await call("POST", `/app/cms/${s2.id}/run`, { body: { rid: RID2 } });
  assert.deepEqual([r2.status, r2.body.error], [429, "daily_limit"], JSON.stringify(r2.body));
  assert.equal(cuN(db), 1);
  // kaldırılan sitenin bekleyen elle yazısı iptal + iade edilince aynı gün yeni sitede tetik açılır
  await cmsTick(env, async () => LLM_FAIL(), { log: () => {} });
  assert.deepEqual({ ...counters(db), cm: cmN(db), cu: cuN(db) }, { lb: 0, u: 0, cm: 0, cu: 0 });
  const r3 = await call("POST", `/app/cms/${s2.id}/run`, { body: { rid: RID3 } });
  assert.equal(r3.status, 200, JSON.stringify(r3.body));
  assert.equal(cuN(db), 1);
});

// ---- zamanlama ----
test("nextRunAt: İstanbul (UTC+3) saati ve doğru gün", () => {
  // 2026-11-24 Salı 06:00 UTC = 09:00 İstanbul
  const from = Date.UTC(2026, 10, 24, 6, 0, 0);
  assert.equal(nextRunAt([2], 10, from), "2026-11-24 07:00:00"); // aynı gün 10:00 İST
  assert.equal(nextRunAt([2], 9, from), "2026-12-01 06:00:00"); // 09:00 tam şimdi: kesin sonrası → gelecek Salı
  assert.equal(nextRunAt([3], 10, from), "2026-11-25 07:00:00"); // Çarşamba
  assert.equal(nextRunAt([1], 0, from), "2026-11-29 21:00:00"); // Pazartesi 00:00 İST = Pazar 21:00 UTC
  assert.equal(nextRunAt([7], 23, from), "2026-11-29 20:00:00"); // Pazar
  // UTC'de Pazartesi 22:00 = İstanbul'da Salı 01:00 → Salı 02:00 aynı gün
  assert.equal(nextRunAt([2], 2, Date.UTC(2026, 10, 23, 22, 0, 0)), "2026-11-23 23:00:00");
  assert.equal(nextRunAt([], 10, from), null);
  assert.equal(nextRunAt([2], 1.5, from), null);
});

// ---- 90 gün temizliği ----
test("cmsPurge: 90 günden eski gövde boşalır, yeni kalır; eski hazir iptal", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const ins = db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, state, title, markdown, created_at) VALUES (?, 1, ?, ?, 'T', 'gövde', datetime('now', ?))");
  ins.run(s.id, "a", "gonderildi", "-100 days");
  ins.run(s.id, "b", "hazir", "-91 days");
  ins.run(s.id, "c", "gonderildi", "-10 days");
  ins.run(s.id, "d", "uretiliyor", "-100 days");
  assert.equal(await cmsPurge(env), 2);
  const rows = Object.fromEntries(db.prepare("SELECT slot, state, markdown FROM cms_posts").all().map(r => [r.slot, [r.state, r.markdown]]));
  assert.deepEqual(rows, { a: ["gonderildi", null], b: ["iptal", null], c: ["gonderildi", "gövde"], d: ["uretiliyor", "gövde"] });
  assert.equal(await cmsPurge(env), 0);
});

// ---- sıklık (blog otomatiği): per_week ∈ {1,2,3,7}, plan tavanı cms_per_week (demo/basic 0, pro 3, enterprise 7) ----
const DAILY = { per_week: 7, days: [1, 2, 3, 4, 5, 6, 7], hour: 9, lang: "tr" };

test("sıklık: enterprise per_week 7 (günde 1) bağlanır; sütunda 3, yanıtta 7; limits.per_week_max 7", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise' WHERE id = 1").run();
  const r = await connect(call, tok("A"), { settings: DAILY });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.site.per_week, r.body.site.days], [7, [1, 2, 3, 4, 5, 6, 7]]);
  assert.equal(db.prepare("SELECT per_week FROM cms_sites WHERE id = ?").get(r.body.site.id).per_week, 3); // tablodaki CHECK 1..3
  const l = await call("GET", "/app/cms");
  assert.equal(l.body.limits.per_week_max, 7);
  assert.equal(l.body.sites[0].per_week, 7);
  // ayarlardan haftada 2'ye inip yeniden günde 1'e çıkabilir
  const s2 = await call("POST", `/app/cms/${r.body.site.id}/settings`, { body: { per_week: 2, days: [1, 4] } });
  assert.deepEqual([s2.status, s2.body.site.per_week], [200, 2]);
  const s7 = await call("POST", `/app/cms/${r.body.site.id}/settings`, { body: { per_week: 7, days: [7, 6, 5, 4, 3, 2, 1] } });
  assert.deepEqual([s7.status, s7.body.site.per_week, s7.body.site.days], [200, 7, [1, 2, 3, 4, 5, 6, 7]]);
});

test("sıklık: enterprise plan_limits.cms_per_week 2 → per_week_max 2, 3 reddedilir", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise', plan_limits = '{\"cms_per_week\":2}' WHERE id = 1").run();
  assert.equal((await call("GET", "/app/cms")).body.limits.per_week_max, 2);
  const r = await connect(call, tok("A"), { settings: { per_week: 3, days: [1, 3, 5], hour: 9, lang: "tr" } });
  assert.deepEqual([r.status, r.body.error, r.body.max], [403, "plan_frequency", 2]);
});

for (const plan of ["pro"]) {
  test(`sıklık: ${plan} per_week 7 → 403 plan_frequency {max 3}; 3 olur; per_week_max 3`, async t => {
    stubProviders(t);
    const { db, call } = setup();
    db.prepare("UPDATE users SET plan = ?, created_at = datetime('now') WHERE id = 1").run(plan);
    const r = await connect(call, tok("A"), { settings: DAILY });
    assert.deepEqual([r.status, r.body.error, r.body.max], [403, "plan_frequency", 3]);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 0);
    assert.equal((await call("GET", "/app/cms")).body.limits.per_week_max, 3);
    const ok3 = await connect(call, tok("A"), { settings: { per_week: 3, days: [1, 3, 5], hour: 9, lang: "tr" } });
    assert.equal(ok3.status, 200, JSON.stringify(ok3.body));
    const up = await call("POST", `/app/cms/${ok3.body.site.id}/settings`, { body: DAILY });
    assert.deepEqual([up.status, up.body.error, up.body.max], [403, "plan_frequency", 3]);
  });
}

test("sıklık: pro'da oauth start da 403 plan_frequency", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'pro' WHERE id = 1").run();
  const st = await call("POST", "/app/cmsoauth/start", { body: { platform: "wpcom", settings: DAILY } });
  assert.deepEqual([st.status, st.body.error, st.body.max], [403, "plan_frequency", 3]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_states").get().n, 0);
});

test("sıklık: per_week 1/2/3/7 dışı 400 per_week; days uzunluğu per_week'e eşit olmalı", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise' WHERE id = 1").run();
  for (const pw of [0, 4, 5, 6, 8, "x"]) {
    const r = await connect(call, tok("A"), { settings: { per_week: pw, days: [1], hour: 9, lang: "tr" } });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "per_week"], String(pw));
  }
  for (const [pw, days] of [[7, [1, 2, 3, 4, 5, 6]], [2, [1]], [3, [1, 2, 3, 4]], [7, [1, 1, 2, 3, 4, 5, 6]], [1, []]]) {
    const r = await connect(call, tok("A"), { settings: { per_week: pw, days, hour: 9, lang: "tr" } });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "days"], JSON.stringify([pw, days]));
  }
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 0);
});

test("sıklık: cmsTick plan düşmüşse üretmez, siteyi duraklatildi + plan_frequency yapar; resume 403", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise' WHERE id = 1").run();
  const s = (await connect(call, tok("A"), { settings: DAILY })).body.site;
  db.prepare("UPDATE users SET plan = 'pro' WHERE id = 1").run();
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  const calls = [];
  const out = await cmsTick(env, async url => { calls.push(String(url)); return LLM_OK(); }, { log: () => {} });
  assert.equal(out.plan_paused, 1, JSON.stringify(out));
  assert.deepEqual([out.scheduled, out.quota, out.produced], [0, 0, 0]);
  assert.equal(calls.length, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
  assert.deepEqual(counters(db), { lb: 0, u: 0 });
  const row = db.prepare("SELECT state, last_error, next_run_at, lease_until FROM cms_sites WHERE id = ?").get(s.id);
  assert.deepEqual({ ...row }, { state: "duraklatildi", last_error: "plan_frequency", next_run_at: null, lease_until: null });
  const l = await call("GET", "/app/cms");
  assert.deepEqual([l.body.sites[0].state, l.body.sites[0].last_error, l.body.sites[0].per_week], ["duraklatildi", "plan_frequency", 7]);
  const res = await call("POST", `/app/cms/${s.id}/resume`, { body: {} });
  assert.deepEqual([res.status, res.body.error, res.body.max], [403, "plan_frequency", 3]);
  // sıklığı düşürünce yeniden başlar
  assert.equal((await call("POST", `/app/cms/${s.id}/settings`, { body: { per_week: 3, days: [1, 3, 5] } })).status, 200);
  const res2 = await call("POST", `/app/cms/${s.id}/resume`, { body: {} });
  assert.deepEqual([res2.status, res2.body.site.state, res2.body.site.last_error], [200, "aktif", null]);
  // planı yeten site tikte normal zamanlanır
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  const out2 = await cmsTick(env, async () => LLM_OK(), { log: () => {} });
  assert.deepEqual([out2.plan_paused, out2.scheduled], [0, 1], JSON.stringify(out2));
});

// ---- OAuth (WordPress.com) ----
async function oauthFlow(t, call, env, token = tok("A")) {
  const st = await call("POST", "/app/cmsoauth/start", { token, body: { platform: "wpcom" } });
  assert.equal(st.status, 200, JSON.stringify(st.body));
  const state = new URL(st.body.url).searchParams.get("state");
  assert.match(state, /^[A-Za-z0-9_-]{43}$/);
  const res = await cmsOAuthCallback(new Request(`https://forms.test/oauth/cms/wpcom/callback?state=${state}&code=kod`), env, "wpcom");
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.get("location"));
  return loc.searchParams.get("cms_bilet");
}

test("OAuth callback cms_sites'a yazmaz, bilet döner; doğru kullanıcı finish ile bağlar", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const ticket = await oauthFlow(t, call, env);
  assert.match(ticket, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 0);
  const row = db.prepare("SELECT * FROM oauth_states WHERE ticket_hash = ?").get(hash(ticket));
  assert.ok(row && !String(row.code).includes("tok-sahte-"), "bilet yükü şifreli");
  const f = await call("POST", "/app/cmsoauth/finish", { body: { ticket } });
  assert.equal(f.status, 200, JSON.stringify(f.body));
  assert.deepEqual([f.body.site.platform, f.body.site.state], ["wpcom", "aktif"]);
  noSecrets(f.body);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites WHERE user_id = 1").get().n, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_states WHERE ticket_hash = ?").get(hash(ticket)).n, 0);
  // tek kullanımlık
  assert.equal((await call("POST", "/app/cmsoauth/finish", { body: { ticket } })).status, 403);
});

test("W5: CMS bileti sosyal bağlantı bitişinde (/app/connect/finish) yanmaz: 400 ticket, satır kalır, cmsoauth/finish yine bağlar", async t => {
  stubProviders(t);
  const { db, env, call } = setup(freshDb(), { METRICS_ENABLED: "1" }); // sosyal bağlantı uçları açık
  const ticket = await oauthFlow(t, call, env);
  const left = () => db.prepare("SELECT COUNT(*) AS n FROM oauth_states WHERE ticket_hash = ?").get(hash(ticket)).n;
  for (let i = 0; i < 2; i++) {
    const r = await call("POST", "/app/connect/finish", { body: { ticket } });
    assert.deepEqual([r.status, r.body.error], [400, "ticket"], JSON.stringify(r.body));
    assert.equal(left(), 1);
  }
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM social_accounts").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_tokens").get().n, 0);
  const f = await call("POST", "/app/cmsoauth/finish", { body: { ticket } });
  assert.equal(f.status, 200, JSON.stringify(f.body));
  assert.equal(left(), 0);
});

test("OAuth dönüş yolu: varsayılan /blog-otomatik (en: /en/blog-autopilot); body.back yalnız izin listesinden", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const ret = async (body, lang) => {
    db.exec("DELETE FROM oauth_states");
    if (lang) db.prepare("UPDATE users SET lang = ? WHERE id = 1").run(lang);
    const st = await call("POST", "/app/cmsoauth/start", { body: { platform: "wpcom", ...body } });
    assert.equal(st.status, 200, JSON.stringify(st.body));
    return new URL(db.prepare("SELECT return_to FROM oauth_states").get().return_to).pathname;
  };
  assert.equal(await ret({}), "/blog-otomatik");
  assert.equal(await ret({ back: "/hesap/baglantilar" }), "/hesap/baglantilar");
  assert.equal(await ret({ back: "/en/blog-autopilot" }), "/en/blog-autopilot");
  assert.equal(await ret({ back: "https://evil.test/x" }), "/blog-otomatik");
  assert.equal(await ret({ back: "//evil.test" }), "/blog-otomatik");
  const hasLang = db.prepare("SELECT COUNT(*) AS n FROM pragma_table_info('users') WHERE name = 'lang'").get().n;
  if (hasLang) assert.equal(await ret({}, "en"), "/en/blog-autopilot");
});

test("OAuth finish başka kullanıcının biletiyle → 403, bilet yanar, hiçbir şey bağlanmaz", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const ticket = await oauthFlow(t, call, env, tok("A"));
  const r = await call("POST", "/app/cmsoauth/finish", { token: tok("M"), body: { ticket } });
  assert.deepEqual([r.status, r.body.error], [403, "forbidden"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_states WHERE ticket_hash = ?").get(hash(ticket)).n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 0);
  assert.equal((await call("POST", "/app/cmsoauth/finish", { token: tok("A"), body: { ticket } })).status, 403);
});

test("OAuth süresi dolmuş bilet → 403", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const ticket = await oauthFlow(t, call, env);
  db.prepare("UPDATE oauth_states SET expires_at = datetime('now', '-1 minute') WHERE ticket_hash = ?").run(hash(ticket));
  const r = await call("POST", "/app/cmsoauth/finish", { body: { ticket } });
  assert.deepEqual([r.status, r.body.error], [403, "forbidden"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM oauth_states WHERE ticket_hash = ?").get(hash(ticket)).n, 0);
});

// ---- kaldırma / hesap silme ----
test("disconnect: anahtarlar silinir, hazir yazılar iptal, gönderilmiş kalır", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const ins = db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, state, title, markdown) VALUES (?, 1, ?, ?, 'T', 'm')");
  ins.run(s.id, "h", "hazir");
  ins.run(s.id, "g", "gonderildi");
  const r = await call("POST", `/app/cms/${s.id}/disconnect`, { body: {} });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.site.state, r.body.site.hint], ["kaldirildi", null]);
  const row = db.prepare("SELECT * FROM cms_sites WHERE id = ?").get(s.id);
  assert.deepEqual([row.secret_box, row.token_box, row.hint, row.state], [null, null, null, "kaldirildi"]);
  const st = Object.fromEntries(db.prepare("SELECT slot, state FROM cms_posts").all().map(x => [x.slot, x.state]));
  assert.deepEqual(st, { h: "iptal", g: "gonderildi" });
  // başka kullanıcı başkasının sitesine erişemez
  assert.equal((await call("POST", `/app/cms/${s.id}/pause`, { token: tok("M"), body: {} })).status, 404);
});

test("deleteAccount cms_posts ve cms_sites'ı siler", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, state) VALUES (?, 1, 'x', 'gonderildi')").run(s.id);
  const salt = Buffer.alloc(16, 3), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  const r = await call("POST", "/app/account/delete", { body: { password: pw } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_sites").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM users WHERE id = 1").get().n, 0);
});

// ---- izin listesi ----
test("APP_ROUTES: smc CMS uçlarına izin verir, brandcorner.co'da yok", async t => {
  for (const k of ["GET /app/cms", "GET /app/cmsposts", "POST /app/cms/connect", "POST /app/cms/:id/run", "POST /app/cms/:id/disconnect", "POST /app/cmsoauth/start", "POST /app/cmsoauth/finish",
    "POST /app/cmsposts/:id/view", "POST /app/cmsposts/:id/edit", "POST /app/cmsposts/:id/skip", "POST /app/cmsposts/:id/now", "POST /app/cmsposts/:id/reschedule"])
    assert.ok(APP_ROUTES.includes(k), k);
  stubProviders(t);
  const { call } = setup();
  assert.equal((await call("GET", "/app/cms")).status, 200);
  const bc = await call("GET", "/app/cms", { token: tok("B"), origin: "https://brandcorner.co" });
  assert.deepEqual([bc.status, bc.body.error], [404, "not_found"]);
  const bc2 = await call("POST", "/app/cms/connect", { token: tok("B"), origin: "https://brandcorner.co", body: { platform: "hubspot", inputs: { api_key: KEY } } });
  assert.equal(bc2.status, 404);
});

// ---- bildirim e-postası (25.11) ----
const MAIL_ENV = { SMTP_USER: "bildirim@ornek.test", SMTP_PASS: "sahte" };
function mailSpy() { const sent = []; return { sent, mail: async (env, m) => { sent.push(m); } }; }
function stubPush(t, fn) { const hp = PROVIDERS.hubspot, o = hp.push; hp.push = fn; t.after(() => { hp.push = o; }); }
const insPost = (db, siteId, slot, extra = {}) => {
  const r = { state: "hazir", title: "Örnek <b>Yazı</b>", markdown: "Gövde.", mode: "draft", user_id: 1, ...extra };
  return Number(db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, state, title, markdown, mode, lease_until) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .run(siteId, r.user_id, slot, r.state, r.title, r.markdown, r.mode, r.lease_until ?? null).lastInsertRowid);
};

test("bildirim: başarılı yayında kullanıcının dilinde e-posta (EN), bağlantı + panel; HTML kaçışlı", async t => {
  stubProviders(t);
  stubPush(t, async () => ({ ok: true, remote_id: "9", url: "https://blog.example.test/ornek" }));
  const { db, env, call } = setup(freshDb(), MAIL_ENV);
  const s = (await connect(call)).body.site;
  db.exec("UPDATE users SET lang = 'en', name = 'Ayşe' WHERE id = 1");
  insPost(db, s.id, "p1", { mode: "publish" });
  const { sent, mail } = mailSpy();
  const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, async () => { throw new Error("ağ yok"); }, { log: () => {}, mail });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(out.mailed, 1, JSON.stringify(out));
  assert.equal(sent.length, 1);
  const m = sent[0];
  assert.equal(m.to, "a@ornek.test");
  assert.match(m.subject, /^Your post is live: Örnek <b>Yazı<\/b>$/);
  assert.ok(!/[\r\n]/.test(m.subject));
  assert.match(m.text, /Hi Ayşe,/);
  assert.match(m.text, /https:\/\/blog\.example\.test\/ornek/);
  assert.match(m.text, /https:\/\/app\.socialmediacorner\.co\/en\//);
  assert.ok(m.html.includes("&lt;b&gt;Yazı&lt;/b&gt;") && !m.html.includes("<b>Yazı"), m.html);
  assert.equal(m.from.email, "bildirim@ornek.test");
});

test("bildirim: taslak gönderimde TR e-posta; SMTP yoksa hiç gönderilmez", async t => {
  stubProviders(t);
  stubPush(t, async () => ({ ok: true, remote_id: "9", url: "https://blog.example.test/taslak" }));
  {
    const { db, env, call } = setup(freshDb(), MAIL_ENV);
    const s = (await connect(call)).body.site;
    insPost(db, s.id, "p1");
    const { sent, mail } = mailSpy();
    const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, async () => { throw new Error("ağ yok"); }, { log: () => {}, mail });
    assert.equal(out.mailed, 1, JSON.stringify(out));
    assert.match(sent[0].subject, /^Yeni taslak sitende: /);
    assert.match(sent[0].text, /^Merhaba a,/);
    assert.match(sent[0].text, /LinkedIn ya da Instagram/);
  }
  {
    const { db, env, call } = setup();
    const s = (await connect(call)).body.site;
    insPost(db, s.id, "p1");
    const { sent, mail } = mailSpy();
    const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, async () => { throw new Error("ağ yok"); }, { log: () => {}, mail });
    assert.equal(out.pushed, 1);
    assert.equal(sent.length, 0);
    assert.equal(out.mailed, 0);
  }
});

test("bildirim: hata e-postası kullanıcı başına günde en çok 1; tik başına en çok 2 e-posta", async t => {
  stubProviders(t);
  stubPush(t, async () => ({ ok: false, error: "bad_input", retry: false })); // site düşürmeyen kalıcı hata
  const { db, env, call } = setup(freshDb(), MAIL_ENV);
  const s = (await connect(call)).body.site;
  insPost(db, s.id, "p1");
  insPost(db, s.id, "p2");
  const { sent, mail } = mailSpy();
  const opts = { log: () => {}, mail };
  const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, async () => { throw new Error("ağ yok"); }, opts);
  assert.equal(out.push_failed, 2, JSON.stringify(out));
  assert.equal(sent.length, 1, JSON.stringify(out)); // ikinci hata aynı gün: düşer
  assert.equal(out.mail_skipped, 1);
  assert.match(sent[0].subject, /gönderilemedi/);
  // ertesi gün yeniden 1 hata e-postası
  insPost(db, s.id, "p3");
  const later = Date.now() + 26 * 3600e3;
  await cmsTick({ ...env, GEN_ENABLED: "0" }, async () => { throw new Error("ağ yok"); }, { ...opts, now: () => later });
  assert.equal(sent.length, 2);

  // tik başına sınır: 3 başarılı gönderim (PUSH_PER_TICK=2 → 2 gönderim) + 2 eski 'gonderiliyor' (sonucu bilinmiyor)
  stubPush(t, async () => ({ ok: true, remote_id: "1", url: "https://blog.example.test/x" }));
  const B = setup(freshDb(), MAIL_ENV);
  const s2 = (await connect(B.call)).body.site;
  insPost(B.db, s2.id, "q1");
  insPost(B.db, s2.id, "q2");
  insPost(B.db, s2.id, "q3", { state: "gonderiliyor", lease_until: "2000-01-01 00:00:00" });
  const spy2 = mailSpy();
  const o2 = await cmsTick({ ...B.env, GEN_ENABLED: "0" }, async () => { throw new Error("ağ yok"); }, { log: () => {}, mail: spy2.mail });
  assert.equal(o2.stale, 1, JSON.stringify(o2));
  assert.equal(spy2.sent.length, 2, JSON.stringify(o2));
  assert.equal(o2.mailed + o2.mail_skipped, 3, JSON.stringify(o2));
  assert.match(spy2.sent[0].subject, /gönderilemedi/); // eski 'gonderiliyor' → sonucu bilinmiyor hatası önce
});

test("bildirim: üretilemeyen yazıda hata e-postası (hak iade metni); gönderici hatası tiki düşürmez", async t => {
  stubProviders(t);
  const { db, env, call } = setup(freshDb(), MAIL_ENV);
  const s = (await connect(call)).body.site;
  await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  const sent = [];
  const out = await cmsTick(env, async () => LLM_FAIL(), { log: () => {}, now: purgeDisi, mail: async (e, m) => { sent.push(m); throw new Error("smtp"); } });
  assert.equal(out.produce_failed, 1, JSON.stringify(out));
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /üretilemedi/);
  assert.match(sent[0].text, /hakkı iade edildi/);
  assert.equal(out.mailed, 0);
  assert.equal(out.mail_skipped, 1);
  // gönderilemeyen hata e-postası günlük hakkı yemez: aynı gün sonraki hata yine e-posta dener
  const ne = () => db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'ne'").get().n;
  assert.equal(ne(), 0);
  db.prepare("UPDATE gen_usage SET n = 0 WHERE kind = 'cm' OR kind = 'cu'").run();
  assert.equal((await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID2 } })).status, 200);
  const { sent: sent2, mail } = mailSpy();
  const out2 = await cmsTick(env, async () => LLM_FAIL(), { log: () => {}, now: purgeDisi, mail });
  assert.equal(out2.mailed, 1, JSON.stringify(out2));
  assert.equal(sent2.length, 1);
  assert.equal(ne(), 1);
});

// ---- önden hazırlama + yaklaşan yazı yönetimi (25.11) ----
const sqlT = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
const NO_NET = async () => { throw new Error("ağ yok"); };
// Yuva takvim üstünde olsun (canlıda next_run_at hep nextRunAt'tan gelir): ms'den sonraki tam saat, sitenin günü/saati o yuvanın
// İstanbul günü/saati (haftada 1) → sıradaki yuva tam 7 gün sonra. Varsayılan takvim (Salı 10:00) kullanılırsa Pzt 10:00–Salı 07:00
// arası koşan testte gerçek Salı yuvası da 24 saatlik önden pencereye girer ve ikinci yazı zamanlanır (21.12'de kalan test).
const IST_MS = 3 * 3600e3, DAY_MS = 86400e3;
const onCal = (db, siteId, ms) => {
  const at = Math.ceil(ms / 3600e3) * 3600e3, l = new Date(at + IST_MS), slot = sqlT(at);
  db.prepare("UPDATE cms_sites SET days = ?, hour = ?, next_run_at = ? WHERE id = ?").run(JSON.stringify([l.getUTCDay() || 7]), l.getUTCHours(), slot, siteId);
  return slot;
};

test("önden hazırlama: yuvadan 3 saat önce üretilir, yuvaya dek bekler, 'yazın hazır' e-postası; yuva gelince gönderilir", async t => {
  stubProviders(t);
  let pushes = 0;
  stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
  const { db, env, call } = setup(freshDb(), { ...MAIL_ENV, CMS_LEAD_HOURS: "24" });
  const s = (await connect(call)).body.site;
  const slot = onCal(db, s.id, Date.now() + 3 * 3600e3); // 3–4 saat sonra
  const { sent, mail } = mailSpy();
  // tik bütçesi: zamanlama turları üretimi bir sonraki tike (cron'da bir dakika sonra) bırakabilir
  const tick2 = async () => { const a = await cmsTick(env, async () => LLM_OK(), { log: () => {}, now: purgeDisi, mail }), b = await cmsTick(env, async () => LLM_OK(), { log: () => {}, now: purgeDisi, mail });
    return Object.fromEntries(Object.keys(a).map(k => [k, a[k] + b[k]])); };
  const out = await tick2();
  assert.deepEqual([out.scheduled, out.produced, out.pushed], [1, 1, 0], JSON.stringify(out));
  const p = db.prepare("SELECT * FROM cms_posts WHERE cms_site_id = ?").get(s.id);
  assert.deepEqual([p.state, p.slot, p.next_try_at], ["hazir", slot, slot]);
  assert.equal(db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at, sqlT(Date.parse(slot.replace(" ", "T") + "Z") + 7 * DAY_MS), "sonraki yuva bir hafta sonra");
  assert.equal(sent.length, 1, JSON.stringify(out));
  assert.match(sent[0].subject, /^Sıradaki yazın hazır: Başlık$/);
  assert.match(sent[0].text, /taslak olarak gönderilecek/);
  assert.match(sent[0].text, /erteleyebilir ya da atlayabilirsin/);
  // panel listesinde yayın zamanı
  const l = await call("GET", "/app/cmsposts");
  const lp = l.body.posts.find(x => x.id === p.id);
  assert.deepEqual([lp.publish_at, lp.slot, lp.has_content], [slot, slot, true]);
  // yuvadan önce gönderilmez; yuva gelince gider
  await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: () => Date.now() + 3600e3 });
  assert.equal(pushes, 0);
  const o2 = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, mail, now: () => Date.parse(slot.replace(" ", "T") + "Z") + 60e3 });
  assert.equal(o2.pushed, 1, JSON.stringify(o2));
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(p.id).state, "gonderildi");
});

test("önden hazırlama: yuvaya 2 saatten az kaldıysa 'hazır' e-postası yok; geçmiş yuva hemen gönderilebilir", async t => {
  stubProviders(t);
  const { db, env, call } = setup(freshDb(), { ...MAIL_ENV, CMS_LEAD_HOURS: "24" });
  const s = (await connect(call)).body.site;
  const slot = onCal(db, s.id, Date.now() + 30 * 60e3); // 30–90 dakika sonra
  const { sent, mail } = mailSpy();
  const a = await cmsTick(env, async () => LLM_OK(), { log: () => {}, mail });
  const out = await cmsTick(env, async () => LLM_OK(), { log: () => {}, mail });
  assert.equal(a.scheduled + out.scheduled, 1, JSON.stringify([a, out]));
  assert.equal(a.produced + out.produced, 1, JSON.stringify([a, out]));
  assert.deepEqual(db.prepare("SELECT slot, state FROM cms_posts WHERE cms_site_id = ?").all(s.id).map(r => [r.slot, r.state]), [[slot, "hazir"]]);
  assert.equal(sent.length, 0);
});

// Çift zamanlama yok (21.12): sahte saatle 20 dakikalık tikler, hafta sonu + ay/yıl sonu; her takvim yuvası tek yazı, tek kredi,
// yuvasından en çok CMS_LEAD_HOURS önce zamanlanır, yuvasından önce gönderilmez. Günlük (önden pencerede birden çok yuva) ve haftada 3.
for (const [lead, days, plan] of [[24, [1, 2, 3, 4, 5, 6, 7], "enterprise"], [72, [1, 2, 3, 4, 5, 6, 7], "enterprise"], [24, [1, 3, 5], "pro"]]) {
  test(`önden hazırlama: sahte saatle ardışık tikler, her yuva bir kez (lead ${lead} s, günler ${days.join("")})`, async t => {
    stubProviders(t);
    let pushes = 0;
    stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
    const ms = v => Date.parse(v.replace(" ", "T") + "Z"), STEP = 20 * 60e3, LEAD = lead * 3600e3;
    const start = Date.parse("2026-12-25T21:10:00Z"), end = start + 9 * DAY_MS; // İstanbul Cmt 26.12 00:10 → 04.01 (ay + yıl sonu)
    const { db, env, call } = setup(freshDb(), { CMS_LEAD_HOURS: String(lead) });
    db.prepare("UPDATE users SET plan = ?, plan_limits = ? WHERE id = 1").run(plan, plan === "enterprise" ? '{"linkedin_blog":500}' : null);
    const s = (await connect(call)).body.site;
    // İstanbul 23:00 (= 20:00 UTC): yuva ile gece yarısı arası bir saat
    db.prepare("UPDATE cms_sites SET per_week = ?, days = ?, hour = 23, next_run_at = ? WHERE id = ?").run(Math.min(days.length, 3), JSON.stringify(days), nextRunAt(days, 23, start), s.id); // sütun 1–3; sıklık weekOf = days
    const seen = new Map(), sentAt = new Map();
    let clock = start;
    for (; clock < end; clock += STEP) {
      const o = await cmsTick(env, async () => LLM_OK(), { log: () => {}, now: () => clock });
      assert.equal(o.quota + o.produce_failed + o.push_failed + o.plan_paused, 0, JSON.stringify(o));
      for (const r of db.prepare("SELECT id, slot, state FROM cms_posts WHERE cms_site_id = ?").all(s.id)) {
        if (!seen.has(r.id)) seen.set(r.id, clock);
        if (r.state === "gonderildi" && !sentAt.has(r.id)) sentAt.set(r.id, clock);
      }
    }
    const posts = db.prepare("SELECT id, slot, state, charged FROM cms_posts WHERE cms_site_id = ? ORDER BY slot").all(s.id);
    const want = []; // son tik anı + lead'e kadar her takvim yuvası
    for (let x = nextRunAt(days, 23, start); x && ms(x) <= clock - STEP + LEAD; x = nextRunAt(days, 23, ms(x))) want.push(x);
    assert.deepEqual(posts.map(p => p.slot), want, "her takvim yuvası tam bir yazı");
    assert.ok(posts.every(p => p.charged === 1));
    assert.equal(db.prepare("SELECT COALESCE(SUM(n), 0) n FROM gen_month WHERE user_id = 1 AND kind = 'lb'").get().n, posts.length, "yuva başına tek kredi");
    for (const p of posts) {
      const sm = ms(p.slot), at = seen.get(p.id);
      assert.ok(sm - at <= LEAD, `${p.slot} önden pencereden erken zamanlandı`);
      // başlangıçta pencerede birikmiş yuvalar tik başına SCHEDULE_PER_TICK (2) ile birkaç tikte alınır; sonrası pencereye girdiği tikte
      assert.ok(sm - LEAD <= start ? at < start + 2 * STEP : sm - at > LEAD - STEP, `${p.slot} geç zamanlandı`);
      if (sentAt.has(p.id)) assert.ok(sentAt.get(p.id) >= sm && sentAt.get(p.id) < sm + STEP, `${p.slot} yuvasında gönderilmedi`);
      else assert.ok(sm > clock - 2 * STEP, `${p.slot} gönderilmedi`);
    }
    assert.equal(pushes, sentAt.size);
  });
}

const prepPost = async (t, extra) => {
  stubProviders(t);
  const S = setup(freshDb(), extra);
  const s = (await connect(S.call)).body.site;
  const id = insPost(S.db, s.id, sqlT(Date.now() + 20 * 3600e3));
  S.db.prepare("UPDATE cms_posts SET next_try_at = slot WHERE id = ?").run(id);
  return { ...S, s, id };
};

test("yönetim: önizle sahibine markdown döner, başkasına 404", async t => {
  const { call, id } = await prepPost(t);
  const v = await call("POST", `/app/cmsposts/${id}/view`, { body: {} });
  assert.deepEqual([v.status, v.body.title, v.body.markdown, v.body.post.state], [200, "Örnek <b>Yazı</b>", "Gövde.", "hazir"]);
  assert.ok(v.body.post.publish_at);
  const m = await call("POST", `/app/cmsposts/${id}/view`, { token: tok("M"), body: {} });
  assert.deepEqual([m.status, m.body.error], [404, "not_found"]);
  assert.equal((await call("POST", "/app/cmsposts/99999/view", { body: {} })).status, 404);
});

test("yönetim: düzenle doğrular, günceller; basic plan 403; gönderilmiş yazı 400 state", async t => {
  const { db, call, id } = await prepPost(t);
  for (const body of [{ title: "  ", markdown: "x" }, { title: "a".repeat(301), markdown: "x" }, { title: "Yeni", markdown: " " }, { title: "Yeni" }]) {
    const r = await call("POST", `/app/cmsposts/${id}/edit`, { body });
    assert.equal(r.status, 400, JSON.stringify(body));
  }
  const r = await call("POST", `/app/cmsposts/${id}/edit`, { body: { title: "  Yeni   başlık ", markdown: "## Bölüm\n\nYeni gövde." } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const p = db.prepare("SELECT title, markdown, slug, state FROM cms_posts WHERE id = ?").get(id);
  assert.deepEqual([p.title, p.markdown, p.state], ["Yeni başlık", "## Bölüm\n\nYeni gövde.", "hazir"]);
  assert.ok(p.slug && p.slug.includes("yeni"));
  assert.equal((await call("POST", `/app/cmsposts/${id}/edit`, { token: tok("M"), body: { title: "x", markdown: "y" } })).status, 404);
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  const g = await call("POST", `/app/cmsposts/${id}/edit`, { body: { title: "x", markdown: "y" } });
  assert.deepEqual([g.status, g.body.error, g.body.plan], [403, "plan_required", "pro"]);
  db.prepare("UPDATE users SET plan = 'pro' WHERE id = 1").run();
  db.prepare("UPDATE cms_posts SET state = 'gonderildi' WHERE id = ?").run(id);
  const st = await call("POST", `/app/cmsposts/${id}/edit`, { body: { title: "x", markdown: "y" } });
  assert.deepEqual([st.status, st.body.field], [400, "state"]);
});

test("yönetim: şimdi paylaş next_try_at'ı şimdiye çeker + send_now; duraklatılmış/hata sitede de gider; kaldırılmışta 409", async t => {
  const { db, call, s, id } = await prepPost(t);
  const r = await call("POST", `/app/cmsposts/${id}/now`, { body: {} });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.post.send_now, 1);
  assert.deepEqual({ ...db.prepare("SELECT next_try_at <= datetime('now') AS d, send_now FROM cms_posts WHERE id = ?").get(id) }, { d: 1, send_now: 1 });
  for (const st of ["duraklatildi", "hata"]) {
    db.prepare("UPDATE cms_sites SET state = ? WHERE id = ?").run(st, s.id);
    const z = await call("POST", `/app/cmsposts/${id}/now`, { body: {} });
    assert.equal(z.status, 200, st + JSON.stringify(z.body));
  }
  db.prepare("UPDATE cms_sites SET state = 'kaldirildi' WHERE id = ?").run(s.id);
  const k = await call("POST", `/app/cmsposts/${id}/now`, { body: {} });
  assert.deepEqual([k.status, k.body.error], [409, "site_state"]);
});

test("şimdi paylaş: duraklatılmış sitede send_now yazı tikte gider; send_now'sız vakti geçmiş yazı gitmez, site duraklatılmış kalır", async t => {
  let pushes = 0;
  const { db, env, call, s, id } = await prepPost(t);
  stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
  const late = insPost(db, s.id, sqlT(Date.now() - 2 * 86400e3));
  db.prepare("UPDATE cms_posts SET next_try_at = slot WHERE id = ?").run(late);
  assert.equal((await call("POST", `/app/cms/${s.id}/pause`, { body: {} })).status, 200);
  let out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 0, JSON.stringify(out));
  assert.equal((await call("POST", `/app/cmsposts/${id}/now`, { body: {} })).status, 200);
  out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(pushes, 1);
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(id).state, "gonderildi");
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(late).state, "hazir");
  assert.equal(db.prepare("SELECT state FROM cms_sites WHERE id = ?").get(s.id).state, "duraklatildi");
});

test("ertele send_now'ı sıfırlar; yeniden dene send_now = 1 (duraklatılmış sitede de gider)", async t => {
  const { db, call, s, id } = await prepPost(t);
  assert.equal((await call("POST", `/app/cmsposts/${id}/now`, { body: {} })).status, 200);
  const r = await call("POST", `/app/cmsposts/${id}/reschedule`, { body: { at: new Date(Date.now() + 2 * 86400e3).toISOString() } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT send_now FROM cms_posts WHERE id = ?").get(id).send_now, 0);
  db.prepare("UPDATE cms_posts SET state = 'basarisiz' WHERE id = ?").run(id);
  db.prepare("UPDATE cms_sites SET state = 'duraklatildi' WHERE id = ?").run(s.id);
  const y = await call("POST", `/app/cmsposts/${id}/retry`, { body: {} });
  assert.equal(y.status, 200, JSON.stringify(y.body));
  assert.deepEqual({ ...db.prepare("SELECT state, send_now FROM cms_posts WHERE id = ?").get(id) }, { state: "hazir", send_now: 1 });
});

test("yeniden başlat (B): vakti geçmiş yazılar hemen gitmez, sıradaki boş günlere (günde bir) dizilir; elle istenen kalır; sonraki yuva onlardan sonra", async t => {
  const { db, env, call, s, id } = await prepPost(t);
  let pushes = 0;
  stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
  const futureSlot = db.prepare("SELECT next_try_at FROM cms_posts WHERE id = ?").get(id).next_try_at;
  const mk = (ago, extra) => { const x = insPost(db, s.id, sqlT(Date.now() - ago), extra); db.prepare("UPDATE cms_posts SET next_try_at = slot WHERE id = ?").run(x); return x; };
  const a = mk(3 * 86400e3), b = mk(2 * 86400e3), m = mk(86400e3);
  db.prepare("UPDATE cms_posts SET send_now = 1 WHERE id = ?").run(m);
  // Pzt/Çar/Cum 10:00 İstanbul (plan sınırı haftada 3)
  db.prepare("UPDATE cms_sites SET days = '[1,3,5]', hour = 10 WHERE id = ?").run(s.id);
  assert.equal((await call("POST", `/app/cms/${s.id}/pause`, { body: {} })).status, 200);
  const r = await call("POST", `/app/cms/${s.id}/resume`, { body: {} });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.moved, 2);
  const at = x => db.prepare("SELECT next_try_at, send_now FROM cms_posts WHERE id = ?").get(x);
  const ist = v => new Date(Date.parse(v.replace(" ", "T") + "Z") + 3 * 3600e3), day = v => ist(v).toISOString().slice(0, 10);
  const now = sqlT(Date.now());
  const ta = at(a).next_try_at, tb = at(b).next_try_at;
  assert.equal(r.body.moved_first, ta);
  for (const v of [ta, tb]) { assert.ok(v > now, v); assert.equal(ist(v).getUTCHours(), 10, v); }
  assert.ok(ta < tb, `${ta} < ${tb}`);
  const days = [ta, tb, futureSlot].map(day);
  assert.equal(new Set(days).size, 3, JSON.stringify(days));
  assert.ok(at(m).next_try_at < now && at(m).send_now === 1, "elle istenen yazı yerinde");
  const next = db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at;
  assert.ok(next > tb && next > futureSlot && !days.includes(day(next)), next);
  // tik yalnız elle isteneni gönderir
  const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(m).state, "gonderildi");
  assert.deepEqual([a, b].map(x => db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(x).state), ["hazir", "hazir"]);
});

test("yönetim: ertele geçersiz/geçmiş/30 günden uzak → 400; geçerli zaman yazılır", async t => {
  const { db, call, id } = await prepPost(t);
  const iso = ms => new Date(ms).toISOString();
  for (const at of ["yarın", "2026-11-26 10:00", iso(Date.now() - 3600e3), iso(Date.now() + 31 * 86400e3), 12345]) {
    const r = await call("POST", `/app/cmsposts/${id}/reschedule`, { body: { at } });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "at"], String(at));
  }
  const want = Date.now() + 2 * 86400e3;
  const r = await call("POST", `/app/cmsposts/${id}/reschedule`, { body: { at: iso(want) } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT next_try_at FROM cms_posts WHERE id = ?").get(id).next_try_at, sqlT(want));
  assert.equal(r.body.post.publish_at, sqlT(want));
  const off = await call("POST", `/app/cmsposts/${id}/reschedule`, { body: { at: "2099-01-01T10:00:00+03:00" } });
  assert.equal(off.status, 400);
});

test("yönetim: hazır yazıyı atla → iptal (iade yok), ikinci atla 400; üretimdeki yazıyı atla → hak iade", async t => {
  const { db, call, id, s } = await prepPost(t);
  const r = await call("POST", `/app/cmsposts/${id}/skip`, { body: {} });
  assert.deepEqual([r.status, r.body.post.state], [200, "iptal"]);
  assert.deepEqual(Object.values(db.prepare("SELECT state, last_error FROM cms_posts WHERE id = ?").get(id)), ["iptal", "skipped"]);
  const again = await call("POST", `/app/cmsposts/${id}/skip`, { body: {} });
  assert.deepEqual([again.status, again.body.field], [400, "state"]);
  // üretimdeki (elle tetik) yazı: kota iade edilir
  const run = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(run.status, 200, JSON.stringify(run.body));
  assert.deepEqual(counters(db), { lb: 1, u: 1 });
  const k = await call("POST", `/app/cmsposts/${run.body.post.id}/skip`, { body: {} });
  assert.deepEqual([k.status, k.body.post.state], [200, "iptal"], JSON.stringify(k.body));
  assert.deepEqual(counters(db), { lb: 0, u: 0 });
  assert.equal((await call("POST", `/app/cmsposts/${run.body.post.id}/skip`, { body: {} })).status, 400);
});

test("yönetim: önden hazır yazının gününde saat değişse / yeniden başlatılsa da aynı güne ikinci yuva açılmaz", async t => {
  const { db, call, id, s } = await prepPost(t);
  const slot = db.prepare("SELECT slot FROM cms_posts WHERE id = ?").get(id).slot;
  const ist = v => new Date(Date.parse(v.replace(" ", "T") + "Z") + 3 * 3600e3), iso = new Date(ist(slot)).getUTCDay() || 7;
  const day = v => ist(v).toISOString().slice(0, 10);
  // aynı gün, daha geç saat: düzeltmesiz bu yuva bekleyen yazının gününe düşerdi
  const r = await call("POST", `/app/cms/${s.id}/settings`, { body: { per_week: 1, days: [iso], hour: 23 } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  let next = db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at;
  assert.ok(next > slot && day(next) !== day(slot), `${slot} → ${next}`);
  assert.equal(ist(next).getUTCHours(), 23);
  assert.equal((await call("POST", `/app/cms/${s.id}/pause`, { body: {} })).status, 200);
  assert.equal((await call("POST", `/app/cms/${s.id}/resume`, { body: {} })).status, 200);
  next = db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at;
  assert.ok(next > slot && day(next) !== day(slot), `resume: ${slot} → ${next}`);
  // bekleyen yazı atlanınca kısıt kalkar
  assert.equal((await call("POST", `/app/cmsposts/${id}/skip`, { body: {} })).status, 200);
  assert.equal((await call("POST", `/app/cms/${s.id}/settings`, { body: { per_week: 1, days: [iso], hour: 23 } })).status, 200);
  next = db.prepare("SELECT next_run_at FROM cms_sites WHERE id = ?").get(s.id).next_run_at;
  assert.equal(day(next), day(slot), next);
});

test("yönetim: üretimdeki elle yazıyı atlamak günlük tetik hakkını iade etmez (tetik→atla döngüsü yok); aylık hak iade", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const run = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(run.status, 200, JSON.stringify(run.body));
  assert.equal((await call("POST", `/app/cmsposts/${run.body.post.id}/skip`, { body: {} })).status, 200);
  assert.deepEqual(counters(db), { lb: 0, u: 0 });
  const again = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID2 } });
  assert.deepEqual([again.status, again.body.error], [429, "daily_limit"]);
});

test("üretim sürerken atlanan yazının kuyruk konusu düşmez", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  db.prepare("UPDATE cms_sites SET topics = ? WHERE id = ?").run(JSON.stringify(["Konu A", "Konu B"]), s.id);
  const run = await call("POST", `/app/cms/${s.id}/run`, { body: { rid: RID } });
  assert.equal(run.status, 200, JSON.stringify(run.body));
  let skipped = false;
  await cmsTick(env, async () => {
    if (!skipped) { skipped = true; assert.equal((await call("POST", `/app/cmsposts/${run.body.post.id}/skip`, { body: {} })).status, 200); }
    return LLM_OK();
  }, { log: () => {} });
  assert.ok(skipped);
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(run.body.post.id).state, "iptal");
  assert.equal(db.prepare("SELECT topics FROM cms_sites WHERE id = ?").get(s.id).topics, JSON.stringify(["Konu A", "Konu B"]));
});

const V23 = read("../migrations/0023_email_verify.sql");
for (const [smtp, verified, exp] of [[true, 0, 1], [false, 0, 0], [true, 1, 0]]) test(`e-posta kapısı: cmsTick doğrulanmamış smc hesabının sitesini duraklatır (smtp=${smtp}, doğrulandı=${verified})`, async t => {
  stubProviders(t);
  const db = freshDb(); db.exec(V23);
  const { env, call } = setup(db, smtp ? { SMTP_USER: "g@o.test", SMTP_PASS: "x" } : {});
  const s = (await connect(call)).body.site;
  db.prepare("UPDATE users SET email_verified = ? WHERE id = 1").run(verified);
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  const out = await cmsTick(env, async () => LLM_OK(), { log: () => {} });
  assert.equal(out.email_paused, exp, JSON.stringify(out));
  assert.equal(out.plan_paused, 0);
  const row = db.prepare("SELECT state, last_error, next_run_at FROM cms_sites WHERE id = ?").get(s.id);
  if (exp) assert.deepEqual({ ...row }, { state: "duraklatildi", last_error: "email_unverified", next_run_at: null });
  else assert.equal(row.state, "aktif");
  assert.equal(out.scheduled, exp ? 0 : 1);
});

// ---- dış çağrı sınırları: cf (15 dk'da 5 başarısız, kullanıcı + IP öneki), cp (kullanıcı/gün 40), ci (IP öneki/gün 100) ----
// Saat sabitlenir (15 dk penceresinin 1. dakikası, İstanbul öğlen): pencere ve gün sınırı testin ortasında dönmez
const T0 = Date.parse("2030-03-12T09:01:00Z");
async function atTime(t, ms, fn) {
  const real = Date.now;
  Date.now = () => ms;
  t.after(() => { Date.now = real; });
  return fn(v => { Date.now = () => v; });
}
const probeReq = (call, token = tok("A"), ip) => call("POST", "/app/cms/probe", { token, ip, body: { platform: "hubspot", inputs: { api_key: KEY } } });
const usage = (db, kind) => db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = ?").get(kind).n;
const authFail = () => { PROVIDERS.hubspot.probe = async () => ({ ok: false, error: "auth" }); };

test("sınır cf: 5 auth hatasından sonra 6. probe 429 scope fail + Retry-After; 15 dk sonra yeniden 400 auth", async t => {
  stubProviders(t); authFail();
  const { db, call } = setup();
  await atTime(t, T0, async set => {
    for (let i = 0; i < 5; i++) {
      const r = await probeReq(call);
      assert.deepEqual([r.status, r.body.error], [400, "auth"], `${i}`);
    }
    const r = await probeReq(call);
    assert.deepEqual([r.status, r.body.ok, r.body.error, r.body.scope], [429, false, "rate", "fail"]);
    assert.ok(r.body.retry_after >= 1 && r.body.retry_after <= 900, String(r.body.retry_after));
    assert.equal(r.headers.get("retry-after"), String(r.body.retry_after));
    assert.equal(Date.parse(r.body.reset_at), T0 + r.body.retry_after * 1000);
    assert.equal(usage(db, "cp"), 5, "engellenen deneme günlük toplama sayılmaz");
    // connect ve oauth start aynı kilidi paylaşır
    const c = await connect(call);
    assert.deepEqual([c.status, c.body.scope], [429, "fail"]);
    set(T0 + 15 * 60e3);
    const r2 = await probeReq(call);
    assert.deepEqual([r2.status, r2.body.error], [400, "auth"]);
    assert.equal(r2.headers.get("retry-after"), null);
  });
});

test("sınır cp: başarılı probe/connect cf'yi artırmaz; günlük 40'ta 429 scope day + reset_at (İstanbul gece yarısı)", async t => {
  stubProviders(t);
  const { db, call } = setup();
  await atTime(t, T0, async () => {
    const c = await connect(call);
    assert.equal(c.status, 200, JSON.stringify(c.body));
    for (let i = 1; i < 40; i++) {
      const r = await probeReq(call);
      assert.equal(r.status, 200, `${i}: ${JSON.stringify(r.body)}`);
    }
    assert.equal(usage(db, "cf"), 0);
    assert.equal(usage(db, "cp"), 40);
    const r = await probeReq(call);
    assert.deepEqual([r.status, r.body.error, r.body.scope], [429, "rate", "day"]);
    assert.equal(r.body.reset_at, "2030-03-12T21:00:00.000Z");
    assert.equal(r.body.retry_after, (Date.parse(r.body.reset_at) - T0) / 1000);
    assert.equal(r.headers.get("retry-after"), String(r.body.retry_after));
  });
});

test("sınır cf: connect'te doğrulama sonrası kullanıcı hatası (seçim) başarısız deneme sayılmaz", async t => {
  stubProviders(t);
  PROVIDERS.hubspot.probe = async inputs => ({ ok: true, account: { name: "Blog" }, options: { blog: { required: true, items: [{ id: "b1", name: "B1" }] } }, config: {}, creds: { api_key: inputs.api_key } });
  const { db, call } = setup();
  await atTime(t, T0, async () => {
    const r = await connect(call, tok("A"), { choices: { blog: "yok" } });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", "blog"], JSON.stringify(r.body));
    assert.equal(usage(db, "cf"), 0);
    assert.equal(usage(db, "cp"), 1);
  });
});

test("sınır cf: oauth start dış çağrı yapmaz; geçerli yetki adresinde cf geri verilir, cp sayılır", async t => {
  stubProviders(t);
  const { db, call } = setup();
  await atTime(t, T0, async () => {
    const r = await call("POST", "/app/cmsoauth/start", { body: { platform: "wpcom" } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual([usage(db, "cf"), usage(db, "cp"), usage(db, "ci")], [0, 1, 1]);
  });
});

test("sınır cf: aynı IP'den başka kullanıcı kilitten etkilenmez; IP değiştirmek kilidi açmaz (anahtar yalnız kullanıcı)", async t => {
  stubProviders(t); authFail();
  const { call } = setup();
  await atTime(t, T0, async () => {
    for (let i = 0; i < 5; i++) await probeReq(call);
    assert.equal((await probeReq(call)).status, 429);
    const m = await probeReq(call, tok("M"));
    assert.deepEqual([m.status, m.body.error], [400, "auth"]);
    const o = await probeReq(call, tok("A"), "10.0.0.2");
    assert.deepEqual([o.status, o.body.error, o.body.scope], [429, "rate", "fail"]);
  });
});

test("sınır ci: IP öneki başına günlük 100 (başka kullanıcılar da sayılır) → 429 scope ip", async t => {
  stubProviders(t);
  const { db, call } = setup();
  await atTime(t, T0, async () => {
    db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'ci', 99)").run("2030-03-12", hash("salt|2030-03-12|ci|10.0.0.9"));
    assert.equal((await probeReq(call, tok("A"), "10.0.0.9")).status, 200);
    const r = await probeReq(call, tok("M"), "10.0.0.9");
    assert.deepEqual([r.status, r.body.error, r.body.scope], [429, "rate", "ip"]);
    assert.equal((await probeReq(call, tok("M"), "10.0.0.8")).status, 200);
  });
});

test("sağlayıcıdan gelen rate (hedef CMS 429) 400 kalır, 429'a dönmez; Retry-After yok", async t => {
  stubProviders(t);
  PROVIDERS.hubspot.probe = async () => ({ ok: false, error: "rate" });
  const { call } = setup();
  await atTime(t, T0, async () => {
    const r = await probeReq(call);
    assert.deepEqual([r.status, r.body.error, r.body.scope], [400, "rate", undefined]);
    assert.equal(r.headers.get("retry-after"), null);
  });
});

// ---- Stüdyodan bloga gönder: POST /app/cms/:id/push (09.12) ----
const STUDIO_MAX_BLOG = (await import("./gen-prompt.js")).STUDIO_MAX.blogText;
const PUSH_BODY = (extra = {}) => ({ rid: RID, title: "  Hazır   B2B yazısı ", markdown: "## Giriş\n\nGövde metni.\n", ...extra });
const PEXELS = "https://images.pexels.com/photos/1/pexels-photo-1.jpeg?auto=compress&w=1260";
const pushReq = (call, id, body, opts = {}) => call("POST", `/app/cms/${id}/push`, { body, ...opts });

test("push: hazır yazı kuyruğa girer, cmsTick sağlayıcıya başlık/markdown/kapak/mod ile gönderir; hak harcanmaz, sır dönmez", async t => {
  stubProviders(t);
  const got = [];
  stubPush(t, async (post, o) => { got.push({ post, mode: o.mode }); return { ok: true, remote_id: "9", url: "https://blog.example.test/hazir" }; });
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const r = await pushReq(call, s.id, PUSH_BODY({ mode: "publish", cover_url: PEXELS, cover_credit: "Fotoğraf: Ayşe / Pexels" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  noSecrets(r.body);
  assert.deepEqual([r.body.ok, r.body.post.state, r.body.post.mode, r.body.post.send_now, r.body.post.slot, r.body.post.title, r.body.post.has_content],
    [true, "hazir", "publish", 1, null, "Hazır B2B yazısı", true]);
  const row = db.prepare("SELECT slot, slug, charged, cover_url, cover_credit, markdown FROM cms_posts WHERE id = ?").get(r.body.post.id);
  assert.deepEqual({ ...row }, { slot: `manual:${RID}`, slug: "hazir-b2b-yazisi", charged: 0, cover_url: PEXELS, cover_credit: "Fotoğraf: Ayşe / Pexels", markdown: "## Giriş\n\nGövde metni." });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM gen_month").get().n, 0);
  assert.equal(usage(db, "cs"), 1);
  const out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(got.length, 1);
  assert.equal(got[0].mode, "publish");
  assert.equal(got[0].post.title, "Hazır B2B yazısı");
  assert.equal(got[0].post.markdown, "## Giriş\n\nGövde metni.");
  assert.deepEqual(got[0].post.cover, { url: PEXELS, alt: "Hazır B2B yazısı", credit: "Fotoğraf: Ayşe / Pexels" });
  assert.deepEqual({ ...db.prepare("SELECT state, remote_url FROM cms_posts WHERE id = ?").get(r.body.post.id) }, { state: "yayinlandi", remote_url: "https://blog.example.test/hazir" });
});

test("push: aynı rid aynı satırı döner (tek satır, sınır ikinci kez düşmez); mod verilmezse draft", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const a = await pushReq(call, s.id, PUSH_BODY());
  assert.equal(a.status, 200, JSON.stringify(a.body));
  assert.equal(a.body.post.mode, "draft");
  const b = await pushReq(call, s.id, PUSH_BODY({ rid: RID.toUpperCase(), title: "Başka başlık", mode: "publish" }));
  assert.deepEqual([b.status, b.body.post.id, b.body.post.title, b.body.post.mode], [200, a.body.post.id, "Hazır B2B yazısı", "draft"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 1);
  assert.equal(usage(db, "cs"), 1);
});

test("push: oturum yok 401; başka kullanıcının sitesi 404; brandcorner.co'da uç yok", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  assert.equal((await pushReq(call, s.id, PUSH_BODY(), { token: null })).status, 401);
  const other = await pushReq(call, s.id, PUSH_BODY(), { token: tok("M") });
  assert.deepEqual([other.status, other.body.error], [404, "not_found"]);
  const bc = await pushReq(call, s.id, PUSH_BODY(), { token: tok("B"), origin: "https://brandcorner.co" });
  assert.equal(bc.status, 404);
  assert.equal((await pushReq(call, 99999, PUSH_BODY())).status, 404);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
});

test("push: Pro altı plan 403 plan_required {plan:pro}", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  for (const plan of ["basic", "demo"]) {
    db.prepare("UPDATE users SET plan = ?, created_at = datetime('now') WHERE id = 1").run(plan);
    const r = await pushReq(call, s.id, PUSH_BODY());
    assert.deepEqual([r.status, r.body.error, r.body.plan], [403, "plan_required", "pro"], plan);
  }
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
});

test("push: kaldırılmış site 409 site_state; duraklatılmış/hata sitede kabul (send_now)", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  for (const [st, rid] of [["duraklatildi", RID2], ["hata", RID3]]) {
    db.prepare("UPDATE cms_sites SET state = ? WHERE id = ?").run(st, s.id);
    const r = await pushReq(call, s.id, PUSH_BODY({ rid }));
    assert.deepEqual([r.status, r.body.post?.send_now], [200, 1], st);
  }
  db.prepare("UPDATE cms_sites SET state = 'kaldirildi' WHERE id = ?").run(s.id);
  const k = await pushReq(call, s.id, PUSH_BODY());
  assert.deepEqual([k.status, k.body.error, k.body.state], [409, "site_state", "kaldirildi"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 2);
});

test("push: hatalı gövde 400 bad_input {field}; hiçbir satır/sayaç yazılmaz", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const cases = [
    [{ rid: "x" }, "rid"], [{ rid: undefined }, "rid"],
    [{ title: "" }, "title"], [{ title: "   " }, "title"], [{ title: "a".repeat(301) }, "title"], [{ title: 5 }, "title"],
    [{ markdown: "" }, "markdown"], [{ markdown: "  \n " }, "markdown"], [{ markdown: 5 }, "markdown"],
    [{ mode: "live" }, "mode"], [{ mode: 1 }, "mode"],
    [{ at: "yarın" }, "at"], [{ at: "2030-01-01" }, "at"], [{ at: new Date(Date.now() - 5 * 60e3).toISOString() }, "at"], [{ at: new Date(Date.now() + 31 * 86400e3).toISOString() }, "at"],
    [{ cover_url: PEXELS, cover_credit: "c".repeat(201) }, "cover_credit"],
  ];
  for (const [extra, field] of cases) {
    const r = await pushReq(call, s.id, PUSH_BODY(extra));
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", field], JSON.stringify(extra).slice(0, 80));
  }
  // gövde platform MAX_BODY (20000 karakter) üstündeyse uca varmadan 413 size; markdown tavanı (blogText*2) bu sınırın arkasında
  const big = await pushReq(call, s.id, PUSH_BODY({ markdown: "x".repeat(STUDIO_MAX_BLOG * 2 + 1) }));
  assert.deepEqual([big.status, big.body.error], [413, "size"]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
  assert.equal(usage(db, "cs"), 0);
});

test("push: Pexels dışı / http / portlu / bozuk kapak sessizce düşer (kredi de); geçerli Pexels kalır", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const bads = ["http://images.pexels.com/a.jpg", "https://evil.example/a.jpg", "https://images.pexels.com.evil.example/a.jpg", "https://images.pexels.com:8443/a.jpg",
    "https://u:p@images.pexels.com/a.jpg", "javascript:alert(1)", "bozuk", "https://images.pexels.com/" + "a".repeat(1000), 42];
  const rids = bads.map((_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
  for (const [i, url] of bads.entries()) {
    const r = await pushReq(call, s.id, PUSH_BODY({ rid: rids[i], cover_url: url, cover_credit: "Kredi" }));
    assert.equal(r.status, 200, String(url));
    assert.deepEqual({ ...db.prepare("SELECT cover_url, cover_credit FROM cms_posts WHERE id = ?").get(r.body.post.id) }, { cover_url: null, cover_credit: null }, String(url));
  }
  const g = await pushReq(call, s.id, PUSH_BODY({ cover_url: PEXELS }));
  assert.deepEqual({ ...db.prepare("SELECT cover_url, cover_credit FROM cms_posts WHERE id = ?").get(g.body.post.id) }, { cover_url: PEXELS, cover_credit: null });
});

test("push: ileri tarihli at erken gönderilmez (send_now 1, publish_at = at); vakti gelince gider", async t => {
  stubProviders(t);
  let pushes = 0;
  stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const at = new Date(Date.now() + 2 * 86400e3);
  const r = await pushReq(call, s.id, PUSH_BODY({ at: at.toISOString() }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.post.send_now, r.body.post.publish_at], [1, sqlT(at.getTime())]);
  let out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 0, JSON.stringify(out));
  assert.equal(pushes, 0);
  db.prepare("UPDATE cms_posts SET next_try_at = datetime('now', '-1 minutes') WHERE id = ?").run(r.body.post.id);
  out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(r.body.post.id).state, "gonderildi");
});

test("push: duraklatılmış sitede at'sız yazı tikte gider; at'lı yazı vaktinden önce gitmez, vakti gelince gider (send_now 1), yeniden başlatma onu taşımaz", async t => {
  stubProviders(t);
  let pushes = 0;
  stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  assert.equal((await call("POST", `/app/cms/${s.id}/pause`, { body: {} })).status, 200);
  const now = await pushReq(call, s.id, PUSH_BODY());
  const at = new Date(Date.now() + 3600e3).toISOString();
  const later = await pushReq(call, s.id, PUSH_BODY({ rid: RID2, at }));
  assert.equal(later.body.post.send_now, 1);
  let out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(pushes, 1);
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(now.body.post.id).state, "gonderildi");
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(later.body.post.id).state, "hazir");
  // yeniden başlat → duraklat: elle planlanan yazının saati değişmez
  const before = db.prepare("SELECT next_try_at FROM cms_posts WHERE id = ?").get(later.body.post.id).next_try_at;
  assert.equal((await call("POST", `/app/cms/${s.id}/resume`, { body: {} })).status, 200);
  assert.equal(db.prepare("SELECT next_try_at FROM cms_posts WHERE id = ?").get(later.body.post.id).next_try_at, before);
  assert.equal((await call("POST", `/app/cms/${s.id}/pause`, { body: {} })).status, 200);
  db.prepare("UPDATE cms_posts SET next_try_at = datetime('now', '-1 minutes') WHERE id = ?").run(later.body.post.id);
  out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {} });
  assert.equal(out.pushed, 1, JSON.stringify(out));
  assert.equal(db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(later.body.post.id).state, "gonderildi");
  assert.equal(db.prepare("SELECT state FROM cms_sites WHERE id = ?").get(s.id).state, "duraklatildi");
});

test("push: kullanıcı başına günde 10 gönderim → 11. 429 daily_limit {reset_at}; satır yazılmaz", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  for (let i = 0; i < 10; i++) {
    const r = await pushReq(call, s.id, PUSH_BODY({ rid: `00000000-0000-4000-8000-${String(i).padStart(12, "0")}` }));
    assert.equal(r.status, 200, `${i} ${JSON.stringify(r.body)}`);
  }
  const x = await pushReq(call, s.id, PUSH_BODY({ rid: "00000000-0000-4000-8000-000000000099" }));
  assert.deepEqual([x.status, x.body.error], [429, "daily_limit"]);
  assert.match(x.body.reset_at, /^\d{4}-\d{2}-\d{2}T21:00:00/);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 10);
  // aynı rid sınır doluyken de aynı satırı döner
  assert.equal((await pushReq(call, s.id, PUSH_BODY({ rid: "00000000-0000-4000-8000-000000000003" }))).status, 200);
});

test("push: e-posta kapısı (index.js) doğrulanmamış smc oturumuna 403 email_unverified; doğrulanmışa açık", async t => {
  stubProviders(t);
  const worker = (await import("./index.js")).default;
  const db = freshDb(); db.exec(V23);
  const { env, call } = setup(db, { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: "app.socialmediacorner.co" });
  db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  const s = (await connect(call)).body.site;
  const hit = async () => {
    const res = await worker.fetch(new Request(`https://forms.test/app/cms/${s.id}/push`, { method: "POST", headers: { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" }, body: JSON.stringify(PUSH_BODY()) }), env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const g = await hit();
  assert.deepEqual([g.status, g.body], [403, { ok: false, error: "email_unverified" }]);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM cms_posts").get().n, 0);
  db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  const v = await hit();
  assert.equal(v.status, 200, JSON.stringify(v.body));
});

test("push: CMS_ENABLED kapalı 503 not_ready; cms tabloları yok 503; APP_ROUTES'ta var", async t => {
  assert.ok(APP_ROUTES.includes("POST /app/cms/:id/push"));
  const off = await pushReq(setup(freshDb(), { CMS_ENABLED: "0" }).call, 1, PUSH_BODY());
  assert.deepEqual([off.status, off.body.error], [503, "not_ready"]);
  const none = await pushReq(setup(freshDb({ cms: false })).call, 1, PUSH_BODY());
  assert.deepEqual([none.status, none.body.error], [503, "not_ready"]);
});

// ---- cron5: boşta yoklaması (*/5 cron CPU'su: bağlama çağrısı sayısı) ----
const sayanEnv = env => {
  const sql = [];
  const DB = { ...env.DB, prepare: q => { sql.push(q); return env.DB.prepare(q); }, batch: async l => { sql.push(`batch:${l.length}`); return env.DB.batch(l); } };
  return { env: { ...env, DB }, sql };
};
const DK10 = () => Date.UTC(2026, 11, 25, 10, 10); // cmsPurge dakikası (0–4) dışında

test("cron5 boşta yoklaması: aday yoksa tik tek ifade (temizlik, iptal, gönderim, zamanlama, üretim sorgusu yok); aday olan adım çalışır", async t => {
  stubProviders(t);
  let pushes = 0;
  stubPush(t, async () => { pushes++; return { ok: true, remote_id: "9", url: "https://blog.example.test/x" }; });
  const { db, env, call } = setup();
  // 1) hiç site yok
  let c = sayanEnv(env);
  let out = await cmsTick(c.env, NO_NET, { log: () => {}, now: purgeDisi });
  assert.deepEqual(c.sql, [CMS_IDLE_SQL]);
  assert.equal(out.scheduled + out.produced + out.pushed + out.stale + out.cancelled, 0);
  // 2) bağlı site, sıradaki yuva gelecekte (önden hazırlık 0 sa): yine tek ifade
  const s = (await connect(call)).body.site;
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '+2 days') WHERE id = ?").run(s.id);
  c = sayanEnv(env);
  await cmsTick(c.env, NO_NET, { log: () => {}, now: purgeDisi });
  assert.deepEqual(c.sql, [CMS_IDLE_SQL]);
  // 3) duraklatılmış sitede hazır yazı (send_now yok): gönderim adayı değil → tek ifade; send_now = 1 olunca gönderilir
  const r = await pushReq(call, s.id, PUSH_BODY());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  db.prepare("UPDATE cms_sites SET state = 'duraklatildi' WHERE id = ?").run(s.id);
  db.prepare("UPDATE cms_posts SET send_now = 0 WHERE id = ?").run(r.body.post.id);
  c = sayanEnv(env);
  out = await cmsTick({ ...c.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: purgeDisi });
  assert.deepEqual([c.sql, out.pushed, pushes], [[CMS_IDLE_SQL], 0, 0]);
  db.prepare("UPDATE cms_posts SET send_now = 1 WHERE id = ?").run(r.body.post.id);
  c = sayanEnv(env);
  out = await cmsTick({ ...c.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: purgeDisi });
  assert.deepEqual([out.pushed, pushes], [1, 1], JSON.stringify(out));
  assert.equal(c.sql[0], CMS_IDLE_SQL);
  assert.ok(c.sql.some(q => q.includes("SET state = 'gonderiliyor'")), "gönderim sorgusu çalıştı");
  assert.ok(!c.sql.some(q => q.includes("last_error = 'unknown_result'")), "temizlik adayı yok: sorgusu yok");
  // 4) kirası dolmuş gönderim (g): temizlik çalışır, yazı basarisiz/unknown_result
  db.prepare("UPDATE cms_posts SET state = 'gonderiliyor', lease_until = '2000-01-01 00:00:00' WHERE id = ?").run(r.body.post.id);
  out = await cmsTick({ ...env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: purgeDisi });
  assert.equal(out.stale, 1);
  assert.deepEqual({ ...db.prepare("SELECT state, last_error FROM cms_posts WHERE id = ?").get(r.body.post.id) }, { state: "basarisiz", last_error: "unknown_result" });
  // 5) vakti gelen site (s): zamanlama + aynı tikte üretim (yoklamada üretim adayı yoktu; cron'daki gibi 49 D1)
  db.prepare("UPDATE cms_sites SET state = 'aktif', next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  c = sayanEnv(env);
  out = await cmsTick(c.env, async () => LLM_OK(), { log: () => {}, d1: 49, sub: 48, now: purgeDisi });
  assert.deepEqual([out.scheduled, out.produced], [1, 1], JSON.stringify(out));
});

test("cron5 boşta yoklaması: atlanan adım bütçeden bugünkü payını düşer (bütçe akışı aynı); satır okunamazsa bütün adımlar bugünkü gibi; cms tabloları yoksa sessiz; temizlik dakikası ayrı", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '+2 days') WHERE id = ?").run(s.id);
  // satır okunamazsa (null): bugünkü 5 adım sorgusu çalışır
  const c = sayanEnv(env);
  const DB = { ...c.env.DB, prepare: q => (q === CMS_IDLE_SQL ? { bind: () => ({ first: async () => null }) } : c.env.DB.prepare(q)) };
  await cmsTick({ ...c.env, DB }, NO_NET, { log: () => {}, now: DK10 });
  assert.equal(c.sql.length, 5, c.sql.map(q => q.slice(0, 40)).join(" | "));
  // bütçe: yoklama 1 + atlanan temizlik 1 + iptal 1 + gönderim 5 (sorgusuz da düşülür) + zamanlama 2 × 9 = 26; kalan 4, üretim (11) bu tike sığmaz
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '-1 minutes') WHERE id = ?").run(s.id);
  assert.equal(CMS_IDLE_MIN_D1, 30);
  let out = await cmsTick(env, async () => LLM_OK(), { log: () => {}, d1: CMS_IDLE_MIN_D1, now: purgeDisi });
  assert.deepEqual([out.scheduled, out.produced], [1, 0], JSON.stringify(out));
  out = await cmsTick(env, async () => LLM_OK(), { log: () => {}, now: purgeDisi });
  assert.equal(out.produced, 1, JSON.stringify(out));
  // tablolar yok: sessizce boş sonuç
  const yok = setup(freshDb({ cms: false }));
  const o = await cmsTick(yok.env, NO_NET, { log: () => assert.fail("log yok"), now: purgeDisi });
  assert.equal(Object.values(o).reduce((a, b) => a + b, 0), 0);
  // dakika 0–4: 90 günlük temizlik yoklamadan bağımsız çalışır
  const c2 = sayanEnv(env);
  await cmsTick({ ...c2.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: () => Date.UTC(2026, 11, 25, 10, 2) });
  assert.ok(c2.sql.some(q => q.includes("SET markdown = NULL")), "purge");
  // yoklama koşulları adım sorgularıyla aynı (gönderim sitesi PUSH_SITE ile tek yerde)
  const src = read("./cms.js");
  assert.equal(src.split("${PUSH_SITE}").length - 1, 2, "yoklama + gönderim sorgusu");
  assert.match(CMS_IDLE_SQL, /next_run_at IS NOT NULL AND next_run_at <= \?\) AS s/);
});

test("cron5 inceleme 4: dar bütçede (CMS_IDLE_MIN_D1 altı: yayın bu turda ağır iş yaptı) yoklama yok, adımlar bugünkü gibi; d1 = 1'de temizlik, 2'de temizlik + iptal çalışır", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const r = await pushReq(call, s.id, PUSH_BODY());
  assert.equal(r.status, 200, JSON.stringify(r.body));
  db.prepare("UPDATE cms_sites SET next_run_at = datetime('now', '+2 days') WHERE id = ?").run(s.id);
  const bayat = () => db.prepare("UPDATE cms_posts SET state = 'gonderiliyor', lease_until = '2000-01-01 00:00:00' WHERE id = ?").run(r.body.post.id);
  // d1 = 1 (yayın 49 D1 harcadı): yoklama yerine temizlik
  bayat();
  let c = sayanEnv(env);
  let out = await cmsTick({ ...c.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: DK10, d1: 1 });
  assert.equal(out.stale, 1, JSON.stringify(out));
  assert.ok(!c.sql.includes(CMS_IDLE_SQL), "dar bütçede yoklama yok");
  assert.equal(c.sql.length, 1);
  // d1 = 2: temizlik + iptal (iki adım sorgusu, bugünkü gibi)
  bayat();
  c = sayanEnv(env);
  out = await cmsTick({ ...c.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: DK10, d1: 2 });
  assert.equal(out.stale, 1, JSON.stringify(out));
  assert.equal(c.sql.length, 2, c.sql.map(q => q.slice(0, 40)).join(" | "));
  assert.ok(!c.sql.includes(CMS_IDLE_SQL));
  // eşik ve üstü: yoklama ilk ifade
  c = sayanEnv(env);
  await cmsTick({ ...c.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: DK10, d1: CMS_IDLE_MIN_D1 });
  assert.equal(c.sql[0], CMS_IDLE_SQL);
  c = sayanEnv(env);
  await cmsTick({ ...c.env, GEN_ENABLED: "0" }, NO_NET, { log: () => {}, now: DK10, d1: CMS_IDLE_MIN_D1 - 1 });
  assert.ok(!c.sql.includes(CMS_IDLE_SQL));
});

// ---- obux2: GET /app/cms küçük salt okuma alanları (redirect_uri, keep_until, content_deleted, bekleyen yazılar) ----
// Bitmiş/bekleyen yazıyı doğrudan ekler (updated_at verilebilir); döner id
function yaziEkle(db, siteId, o) {
  return Number(db.prepare(`INSERT INTO cms_posts (cms_site_id, user_id, slot, title, markdown, state, last_error, next_try_at, send_now, created_at, updated_at)
    VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?), datetime('now', ?))`).run(siteId, o.slot, o.title ?? null, o.md ?? null, o.state, o.err ?? null,
    o.next ?? null, o.send_now ?? 0, o.yas ?? "-1 hours", o.guncel ?? o.yas ?? "-1 hours").lastInsertRowid);
}
// D1 ifade sayacı (setup'taki d1'in prepare'ini sarar)
function sayac(env) { const p = env.DB.prepare, n = { n: 0, sql: [] }; env.DB = { ...env.DB, prepare: sql => { n.n++; n.sql.push(sql); return p(sql); } }; return n; }

test("obux2 E4.1: providers[].redirect_uri yalnız kendi API kaydı açılan OAuth sağlayıcısında (IdeaSoft); oauth start'ın gönderdiği adresle aynı", async () => {
  for (const [extra, base] of [[{}, "https://forms.test"], [{ OAUTH_REDIRECT_BASE: "https://corner-forms.ornek.workers.dev/" }, "https://corner-forms.ornek.workers.dev"]]) {
    const { call } = setup(freshDb(), extra);
    const l = await call("GET", "/app/cms");
    assert.equal(l.status, 200);
    const red = Object.fromEntries(l.body.providers.filter(p => "redirect_uri" in p).map(p => [p.id, p.redirect_uri]));
    assert.deepEqual(red, { ideasoft: `${base}/oauth/cms/ideasoft/callback` });
    // anahtar sağlayıcılarında ve uygulaması bizde olan wpcom'da alan hiç yok (null değil)
    for (const p of l.body.providers) if (p.id !== "ideasoft") assert.equal("redirect_uri" in p, false, p.id);
    assert.ok(!JSON.stringify(l.body.providers).includes(ENV.WPCOM_CLIENT_SECRET), "secret yok");
    const st = await call("POST", "/app/cmsoauth/start", { body: { platform: "ideasoft", inputs: { store: "https://magaza.ornek.com", client_id: "cid-1", client_secret: "gizli-anahtar-123456" } } });
    assert.equal(st.status, 200, JSON.stringify(st.body));
    assert.equal(new URL(st.body.url).searchParams.get("redirect_uri"), red.ideasoft, "kayda girilen adres = yetki isteğindeki adres");
  }
});

test("obux2 E3.3: keep_until = updated_at + DRAFT_KEEP_DAYS, yalnız bitmiş ve gövdesi duran yazıda; keepDays o an geçince gövdeyi boşaltır", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const { keepDays, DRAFT_KEEP_DAYS, CMS_DONE_STATES } = await import("./platform.js");
  assert.equal(DRAFT_KEEP_DAYS, 3);
  const id = {};
  for (const st of CMS_DONE_STATES) id[st] = yaziEkle(db, s.id, { slot: "d-" + st, title: "T " + st, md: "# g", state: st, yas: "-2 days", guncel: "-1 days" });
  id.eski = yaziEkle(db, s.id, { slot: "d-eski", title: "Eski", md: "# g", state: "gonderildi", yas: "-5 days", guncel: "-4 days" });
  id.bos = yaziEkle(db, s.id, { slot: "d-bos", title: "Boş", md: null, state: "gonderildi" });
  id.hazir = yaziEkle(db, s.id, { slot: "d-hazir", title: "H", md: "# g", state: "hazir", next: "2099-01-01 07:00:00" });
  id.uret = yaziEkle(db, s.id, { slot: "2099-01-02 07:00:00", state: "uretiliyor" });
  id.yolda = yaziEkle(db, s.id, { slot: "d-yolda", title: "Y", md: "# g", state: "gonderiliyor" });
  const beklenen = r => new Date(Date.parse(r.updated_at.replace(" ", "T") + "Z") + DRAFT_KEEP_DAYS * 864e5).toISOString().slice(0, 19).replace("T", " ");
  const l = await call("GET", "/app/cms"), by = Object.fromEntries(l.body.posts.map(p => [p.id, p]));
  for (const st of CMS_DONE_STATES) {
    const r = db.prepare("SELECT updated_at FROM cms_posts WHERE id = ?").get(id[st]);
    assert.equal(by[id[st]].keep_until, beklenen(r), st);
    assert.match(by[id[st]].keep_until, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/, "istemcinin zamanCoz biçimi (UTC)");
  }
  for (const k of ["bos", "hazir", "uret", "yolda"]) assert.equal(by[id[k]].keep_until, null, k);
  // eski yazının anı geçmiş: saatlik temizlik (keepDays) gövdeyi boşaltır → keep_until null, content_deleted true; öbürleri kalır
  assert.ok(by[id.eski].keep_until < new Date().toISOString().replace("T", " "), "geçmiş an");
  await keepDays(env);
  const l2 = await call("GET", "/app/cms"), by2 = Object.fromEntries(l2.body.posts.map(p => [p.id, p]));
  assert.deepEqual([by2[id.eski].keep_until, by2[id.eski].content_deleted, by2[id.eski].has_content], [null, true, false]);
  for (const st of CMS_DONE_STATES) assert.equal(by2[id[st]].keep_until, by[id[st]].keep_until, st);
});

test("obux2 E3.1: content_deleted yalnız yazılmış (başlıklı) ve boşaltılmış yazıda; llm_fail/refused başlıksız yazıda false", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const id = {
    llm: yaziEkle(db, s.id, { slot: "e1", state: "basarisiz", err: "llm_fail" }),
    ret: yaziEkle(db, s.id, { slot: "e2", title: "  ", state: "basarisiz", err: "refused" }),
    gonderilemedi: yaziEkle(db, s.id, { slot: "e3", title: "Gitmeyen yazı", state: "basarisiz", err: "timeout" }),
    duruyor: yaziEkle(db, s.id, { slot: "e4", title: "Duran", md: "# g", state: "basarisiz", err: "timeout" }),
    gonderildi: yaziEkle(db, s.id, { slot: "e5", title: "Giden", state: "gonderildi" }),
    yayinlandi: yaziEkle(db, s.id, { slot: "e6", title: "Yayında", state: "yayinlandi" }),
    kota: yaziEkle(db, s.id, { slot: "e7", state: "kota", err: "quota" }),
    iptal: yaziEkle(db, s.id, { slot: "e8", title: "Atlanan", state: "iptal", err: "skipped" }),
  };
  const by = Object.fromEntries((await call("GET", "/app/cms")).body.posts.map(p => [p.id, p.content_deleted]));
  assert.deepEqual(Object.fromEntries(Object.entries(id).map(([k, v]) => [k, by[v]])),
    { llm: false, ret: false, gonderilemedi: true, duruyor: false, gonderildi: true, yayinlandi: true, kota: false, iptal: false });
  // /app/cmsposts (yoklama) aynı postOut'u kullanır
  const p = Object.fromEntries((await call("GET", "/app/cmsposts")).body.posts.map(x => [x.id, x.content_deleted]));
  assert.deepEqual([p[id.llm], p[id.gonderilemedi]], [false, true]);
});

test("obux2 E3.7: 30'luk pencerenin dışında kalan hazir/uretiliyor yazılar aynı tek ifadeyle döner; GET'in D1 ifade sayısı artmaz", async t => {
  stubProviders(t);
  const { db, env, call } = setup();
  const s = (await connect(call)).body.site;
  const n0 = sayac(env);
  await call("GET", "/app/cms");
  const bos = n0.n;
  // en eski iki yazı bekliyor (ileri tarihli push + planlı üretim), üstüne 31 gönderilmiş yazı
  const hazir = yaziEkle(db, s.id, { slot: "manual:push-eski", title: "Yıl sonu listesi", md: "# g", state: "hazir", next: "2099-01-01 07:00:00", send_now: 1, yas: "-40 days" });
  const uret = yaziEkle(db, s.id, { slot: "2099-01-03 07:00:00", state: "uretiliyor", yas: "-39 days" });
  for (let i = 0; i < 31; i++) yaziEkle(db, s.id, { slot: "g" + i, title: "Giden " + i, state: "gonderildi", yas: `-${30 - i} days` });
  const n = sayac(env);
  const l = await call("GET", "/app/cms");
  assert.equal(l.status, 200);
  assert.equal(n.n, bos, "D1 ifade sayısı yazı sayısından bağımsız");
  const q = n.sql.filter(x => /FROM cms_posts p JOIN cms_sites/.test(x));
  assert.equal(q.length, 1, "yazılar tek ifade");
  assert.match(q[0], /\bUNION\b/);
  assert.doesNotMatch(q[0], /\b(INSERT|UPDATE|DELETE)\b/i, "salt okuma");
  const ids = l.body.posts.map(p => p.id);
  assert.equal(ids.length, 32, "30 son yazı + pencere dışındaki 2 bekleyen");
  assert.ok(ids.includes(hazir) && ids.includes(uret));
  assert.equal(l.body.posts.filter(p => p.state === "gonderildi").length, 30, "gönderilenler yine son 30");
  assert.ok(!ids.includes(Math.min(...ids.filter(x => x !== hazir && x !== uret)) - 1), "31. gönderilen yazı dışarıda");
  // sıra eskisi gibi created_at DESC: bekleyen eski yazılar en sonda, tekrar yok
  assert.deepEqual(ids.slice(-2), [uret, hazir]);
  assert.equal(new Set(ids).size, ids.length);
  const h = l.body.posts.find(p => p.id === hazir);
  assert.deepEqual([h.state, h.publish_at, h.send_now, h.keep_until, h.content_deleted], ["hazir", "2099-01-01 07:00:00", 1, null, false]);
  // yoklama ucu da aynı kümeyi döner
  assert.deepEqual((await call("GET", "/app/cmsposts")).body.posts.map(p => p.id), ids);
  // başka kullanıcının / sitenin bekleyen yazısı karışmaz
  const l2 = await call("GET", "/app/cms", { token: tok("M") });
  assert.deepEqual(l2.body.posts, []);
});

test("obux2 E3.7: bekleyen kısım da LIST_POSTS ile sınırlı; en yakın gidiş önce, elle tetik (zamansız) en başta", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  const ileri = [];
  for (let i = 0; i < 31; i++) ileri.push(yaziEkle(db, s.id, { slot: "manual:p" + i, title: "P" + i, md: "# g", state: "hazir", next: `2099-01-${String(31 - i).padStart(2, "0")} 07:00:00`, send_now: 1, yas: `-${90 - i} days` }));
  const elle = yaziEkle(db, s.id, { slot: "manual:elle", state: "uretiliyor", yas: "-100 days" });
  for (let i = 0; i < 30; i++) yaziEkle(db, s.id, { slot: "g" + i, title: "G" + i, state: "gonderildi", yas: `-${30 - i} hours` });
  const l = await call("GET", "/app/cms"), ids = new Set(l.body.posts.map(p => p.id));
  assert.equal(l.body.posts.length, 60);
  assert.ok(ids.has(elle), "zamansız elle yazı kesilmez");
  // 32 bekleyenden 30'u: elle yazı + en yakın 29 gidiş; en uzak iki gidiş (31 ve 30 Ocak, i = 0 ve 1) dışarıda
  const disarida = ileri.filter(x => !ids.has(x));
  assert.deepEqual(disarida, [ileri[0], ileri[1]]);
});

test("obux2 inceleme: bekleyen kısım pencereyle kesişmez (UNION ALL, tekrar yok); aynı saniyede kesim id ile; pencere dolmadıysa ek yok", async t => {
  stubProviders(t);
  const { db, call } = setup();
  const s = (await connect(call)).body.site;
  // pencere dolmadı (29 yazı, 3'ü bekliyor): hepsi bir kez
  const az = [];
  for (let i = 0; i < 29; i++) az.push(yaziEkle(db, s.id, { slot: "a" + i, title: "A" + i, md: "# g", state: i % 10 ? "gonderildi" : "hazir", next: "2099-01-01 07:00:00", yas: `-${50 - i} hours` }));
  let ids = (await call("GET", "/app/cms")).body.posts.map(p => p.id);
  assert.deepEqual([...ids].sort((a, b) => a - b), az);
  // hepsi aynı saniyede: pencere en büyük 30 id, ek yalnız ondan küçük id'li bekleyenler; pencere içindeki bekleyen tekrar gelmez
  db.prepare("UPDATE cms_posts SET created_at = '2026-12-01 10:00:00'").run();
  const ust = [];
  for (let i = 0; i < 6; i++) ust.push(yaziEkle(db, s.id, { slot: "b" + i, title: "B" + i, md: "# g", state: i === 2 ? "hazir" : "gonderildi", next: "2099-01-02 07:00:00" }));
  db.prepare("UPDATE cms_posts SET created_at = '2026-12-01 10:00:00'").run();
  const tum = [...az, ...ust], pencere = tum.slice(-30), disari = tum.slice(0, -30);
  const bekleyenDisari = disari.filter(x => db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(x).state === "hazir");
  assert.ok(bekleyenDisari.length > 0 && pencere.some(x => db.prepare("SELECT state FROM cms_posts WHERE id = ?").get(x).state === "hazir"));
  ids = (await call("GET", "/app/cms")).body.posts.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length, "tekrar yok");
  assert.deepEqual(ids, [...pencere].reverse().concat([...bekleyenDisari].reverse()), "created_at DESC, id DESC");
});

// ---- smc-ka-hata1 hesap-3: kısmi ayar gövdesi ----
test("hesap-3: kısmi ayar gövdesi yalnız gönderilen alanı değiştirir; başka sekmede kapatılan doğrudan yayın, konu ve brif korunur", async t => {
  stubProviders(t);
  const { db, call } = setup();
  db.prepare("UPDATE users SET plan = 'enterprise' WHERE id = 1").run();
  const c = await connect(call, tok("A"), { settings: { label: "Blog", auto_publish: true, per_week: 2, days: [1, 4], hour: 10, lang: "tr", length: "long", tone: "cesur", brief: "Eski brif", topics: ["a"] } });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  const yol = `/app/cms/${c.body.site.id}/settings`;
  // öteki sekme: doğrudan yayını kapatır, brifi ve konuları değiştirir
  assert.equal((await call("POST", yol, { body: { auto_publish: false, brief: "Yeni brif", topics: ["b", "c"] } })).status, 200);
  // bayat sekme: yalnız saat
  const r = await call("POST", yol, { body: { hour: 14 } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const s = r.body.site;
  assert.deepEqual([!!s.auto_publish, s.hour, s.per_week, s.days, s.lang, s.length, s.tone, s.brief, s.topics, s.label],
    [false, 14, 2, [1, 4], "tr", "long", "cesur", "Yeni brif", ["b", "c"], "Blog"]);
  // per_week ile days birlikte gider; tek başına per_week günlerle uyuşmaz ve reddedilir
  assert.equal((await call("POST", yol, { body: { per_week: 3 } })).status, 400);
  const g = await call("POST", yol, { body: { per_week: 3, days: [1, 3, 5] } });
  assert.deepEqual([g.status, g.body.site.per_week, g.body.site.days, !!g.body.site.auto_publish, g.body.site.brief], [200, 3, [1, 3, 5], false, "Yeni brif"]);
});

// ---- smc-ka-hata4 madde 2: settings yalnız gelen alanı yazar ----
// İki istek de satırı okuduktan SONRA yazsın diye ilk iki "UPDATE cms_sites SET" birbirini bekler (gerçek yarış). ters: ikinci istek önce yazar.
async function ikiKayit(o, yol, a, b, ters) {
  const asil = o.env.DB.prepare, sira = [];
  let ac; const kapi = new Promise(r => { ac = r; });
  o.env.DB.prepare = sql => {
    const st = asil(sql);
    if (!/^UPDATE cms_sites SET/.test(sql.trim()) || sira.length >= 2) return st;
    const sar = x => ({ ...x, bind: (...g) => sar(x.bind(...g)), first: async () => {
      if (sira.length >= 2) return x.first();
      const no = sira.push(1) - 1; if (sira.length === 2) ac(); await kapi;
      if ((no === 0) === !!ters) await new Promise(r => setTimeout(r, 5));
      return x.first();
    } });
    return sar(st);
  };
  const r = await Promise.all([o.call("POST", yol, { body: a }), o.call("POST", yol, { body: b })]);
  o.env.DB.prepare = asil;
  assert.deepEqual(r.map(x => x.status), [200, 200], JSON.stringify(r.map(x => x.body)));
  return o.db.prepare("SELECT * FROM cms_sites").get();
}
async function ayarOrtam(t) {
  stubProviders(t);
  const o = setup();
  o.db.prepare("UPDATE users SET plan = 'enterprise' WHERE id = 1").run();
  const c = await connect(o.call, tok("A"), { settings: { label: "Blog", auto_publish: true, per_week: 2, days: [1, 4], hour: 10, lang: "tr", length: "long", tone: "cesur", brief: "Eski brif", topics: ["a"] } });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  return { ...o, yol: `/app/cms/${c.body.site.id}/settings` };
}
for (const ters of [false, true]) {
  test(`hata4-2 (${ters ? "ters" : "düz"} sıra): aynı anda gelen iki kayıt birbirinin alanını eskiye döndürmez`, async t => {
    const o = await ayarOrtam(t);
    const s = await ikiKayit(o, o.yol, { auto_publish: false, brief: "Yeni brif" }, { topics: ["b", "c"], tone: "samimi", label: "Yeni ad" }, ters);
    assert.deepEqual([s.auto_publish, s.brief, s.topics, s.tone, s.label, s.length, s.lang, s.days, s.hour],
      [0, "Yeni brif", '["b","c"]', "samimi", "Yeni ad", "long", "tr", "[1,4]", 10]);
  });
  test(`hata4-2 (${ters ? "ters" : "düz"} sıra): aynı anda gelen gün ve saat kaydında sıradaki yazı son güne ve son saate göre kurulur`, async t => {
    const o = await ayarOrtam(t);
    const s = await ikiKayit(o, o.yol, { per_week: 1, days: [3] }, { hour: 21 }, ters);
    assert.deepEqual([s.per_week, s.days, s.hour], [1, "[3]", 21]);
    const ist = new Date(Date.parse(s.next_run_at.replace(" ", "T") + "Z") + 3 * 3600e3);
    assert.deepEqual([ist.getUTCDay(), ist.getUTCHours()], [3, 21], s.next_run_at);
  });
}
test("hata4-2: takvim gelmezse next_run_at'a dokunulmaz; tek kayıtta ek D1 sorgusu yok; eski istemcinin tam gövdesi eskisi gibi", async t => {
  const o = await ayarOrtam(t), asil = o.env.DB.prepare;
  let n = 0; o.env.DB.prepare = sql => { if (/cms_/.test(sql)) n++; return asil(sql); };
  // cron, form okunduktan sonra yuvayı ilerletmiş olabilir: ilgisiz alan kaydı onu geri almaz
  o.db.prepare("UPDATE cms_sites SET next_run_at = '2099-01-01 07:00:00'").run();
  const a = await o.call("POST", o.yol, { body: { label: "Ad" } });
  assert.deepEqual([a.status, a.body.site.next_run_at, a.body.site.label, n], [200, "2099-01-01 07:00:00", "Ad", 2]);
  n = 0;
  const b = await o.call("POST", o.yol, { body: { label: "", auto_publish: false, per_week: 1, days: [5], hour: 9, lang: "en", length: "short", tone: "samimi", brief: "", topics: [] } });
  assert.equal(n, 3, "oku + bekleyen yuva + yaz");
  const s = b.body.site;
  assert.deepEqual([b.status, s.label, s.auto_publish, s.per_week, s.days, s.hour, s.lang, s.length, s.tone, s.brief, s.topics], [200, "Ad", 0, 1, [5], 9, "en", "short", "samimi", null, []]);
  assert.ok(s.next_run_at && s.next_run_at < "2099");
  // boş gövde: hata yok, hiçbir alan değişmez
  const c = await o.call("POST", o.yol, { body: {} });
  assert.equal(c.status, 200); assert.deepEqual({ ...c.body.site, updated_at: 0 }, { ...s, updated_at: 0 });
});
