// node --test src/admin-cost.test.mjs — F2 Maliyet sekmesi (app.socialmediacorner.co yönetimi): GET /app/admin/cost,
// POST /app/admin/cost-price, POST /app/admin/cost-ayar (migrations/0036_llm_usage.sql; göç yok). D1 yerine node:sqlite.
// USD SQL'de hesaplanır: her llm_usage satırına gecerli_gun ≤ day olan en yeni llm_price satırı; fiyatsız satır usd = null + fiyatsiz sayacı.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('soket yok')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { platform } = await import("./platform.js");
const { APP_ROUTES } = await import("./sites.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"];

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  const batch = async list => { db.exec("BEGIN"); try { const out = []; for (const s of list) out.push(await s.run()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", BC = "https://brandcorner.co", SMC = "app.socialmediacorner.co";
const HOSTS = "socialmediacorner.co,brandcorner.co,app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const j = x => JSON.parse(JSON.stringify(x));
const near = (a, b, msg) => assert.ok(a != null && Math.abs(a - b) <= 1e-9, `${msg}: ${a} ≠ ${b}`);
const istGun = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);

// smc: yönetici 1 (A, plan pro), üye 2 (M, plan free), üye 3 (plan pro); brandcorner.co: yönetici 4 (B)
function freshDb({ cost = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const n of BASE) db.exec(read(`../migrations/${n}.sql`));
  // schema.sql F1 tablolarını da kurar: göç uygulanmamış canlıyı taklit etmek için kaldırılır
  if (cost) db.exec(read("../migrations/0036_llm_usage.sql"));
  else db.exec("DROP TABLE llm_usage; DROP TABLE llm_price; DROP TABLE llm_ayar; DROP TABLE llm_ayar_log;");
  const u = (site, email, t, plan) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, 'Ad', 'brand', 'x')").run(site, email).lastInsertRowid);
    if (plan) db.prepare("UPDATE users SET plan = ? WHERE id = ?").run(plan, id);
    if (t) db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
    return id;
  };
  u(SMC, "yonetici@ornek.test", tok("A"), "pro");
  u(SMC, "uye@ornek.test", tok("M"), "free");
  u(SMC, "uye3@ornek.test", null, "pro");
  u("brandcorner.co", "bcyonetici@ornek.test", tok("B"));
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (4, 'admin')").run();
  return db;
}

function setup(db = freshDb()) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: HOSTS, GEN_SALT: "test-salt" };
  const call = async (method, path, { token = tok("A"), body = {}, raw, origin = APP, ctype = "application/json" } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1" };
    if (ctype) headers["content-type"] = ctype;
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: method === "GET" ? undefined : raw ?? JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json(), cache: res.headers.get("cache-control") };
  };
  return { db, env, call };
}
const fail = r => [r.status, r.body.error];

// Elle hesap verisi: model A iki fiyat dönemi (11-01, 11-10), model B fiyatsız; 10-30 satırı A'nın ilk fiyatından önce (fiyatsız)
const PA1 = { in: 3, out: 15, cr: 0.3, cw5: 3.75, cw1h: 6 }, PA2 = { in: 2, out: 10, cr: 0.2, cw5: 2.5, cw1h: 4 };
const ROWS = [
  // day, user, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms
  ["2026-10-30", 2, SMC, "gen_blog", "claude-a", 1, 0, 1000, 500, 0, 0, 0, 900],
  ["2026-11-01", 3, SMC, "seo", "claude-a", 1, 0, 2000, 300, 0, 0, 0, 500], // fiyatın başladığı gün (sınır: ≤)
  ["2026-11-05", 2, SMC, "gen_blog", "claude-a", 3, 1, 12000, 3400, 50000, 2000, 1000, 4500],
  ["2026-11-10", 3, SMC, "seo", "claude-a", 1, 0, 4000, 700, 10000, 0, 0, 600], // fiyat değişim günü: yeni fiyat
  ["2026-11-05", 3, SMC, "seo", "claude-a", 2, 0, 800, 200, 0, 0, 0, 1200],
  ["2026-11-12", 2, SMC, "gen_blog", "claude-a", 4, 0, 20000, 6000, 80000, 0, 3000, 8000],
  ["2026-11-12", 0, "socialmediacorner.co", "chatbot", "claude-a", 5, 2, 7000, 900, 0, 1500, 0, 3000],
  ["2026-11-12", 1, SMC, "aivideo_plan", "claude-b", 2, 0, 5000, 1000, 0, 0, 0, 2000],
  ["2026-11-12", 4, "brandcorner.co", "seo", "claude-a", 1, 0, 300, 100, 0, 0, 0, 400],
];
const musdOf = (r, p) => r[7] * p.in + r[8] * p.out + r[9] * p.cr + r[10] * p.cw5 + r[11] * p.cw1h;
function seed(db) {
  const ins = db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'test', 1)");
  ins.run("claude-a", "2026-11-01", PA1.in, PA1.out, PA1.cr, PA1.cw5, PA1.cw1h);
  ins.run("claude-a", "2026-11-10", PA2.in, PA2.out, PA2.cr, PA2.cw5, PA2.cw1h);
  const u = db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, n_fail, tok_in, tok_out, cache_read, cache_w5m, cache_w1h, ms) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)");
  for (const r of ROWS) u.run(...r);
}
const priceFor = r => r[4] !== "claude-a" || r[0] < "2026-11-01" ? null : r[0] < "2026-11-10" ? PA1 : PA2;
const Q = "/app/admin/cost?from=2026-10-20&to=2026-11-20";

test("uçlar yalnız smc'de (SMC_EXTRA; sites.js değişmedi); yönetici olmayana, oturumsuza ve brandcorner.co'ya 404", async () => {
  const { call } = setup();
  assert.ok(!APP_ROUTES.includes("GET /app/admin/cost"));
  for (const [m, p] of [["GET", Q], ["POST", "/app/admin/cost-price"], ["POST", "/app/admin/cost-ayar"]]) {
    assert.deepEqual(fail(await call(m, p, { token: tok("M") })), [404, "not_found"], p);
    assert.deepEqual(fail(await call(m, p, { token: null })), [404, "not_found"], p);
    assert.deepEqual(fail(await call(m, p, { token: tok("B"), origin: BC })), [404, "not_found"], p);
  }
});

test("tablo yoksa 503 migration_pending; 92 günü aşan aralık, ters aralık, bozuk tarih/grup/tz/site 400", async () => {
  const { call } = setup(freshDb({ cost: false }));
  assert.deepEqual(fail(await call("GET", Q)), [503, "migration_pending"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-ayar", { body: { kur_try: 40 } })), [503, "migration_pending"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { model: "claude-a", in: 1, out: 1, cache_read: 1, cache_write_5m: 1, cache_write_1h: 1 } })), [503, "migration_pending"]);
  const { call: c2 } = setup();
  assert.equal((await c2("GET", "/app/admin/cost?from=2026-01-01&to=2026-04-02")).status, 200); // 92 gün dahil
  assert.deepEqual(fail(await c2("GET", "/app/admin/cost?from=2026-01-01&to=2026-04-03")), [400, "range"]); // 93 gün
  assert.deepEqual(fail(await c2("GET", "/app/admin/cost?from=2026-02-02&to=2026-02-01")), [400, "range"]);
  assert.deepEqual(fail(await c2("GET", "/app/admin/cost?from=2026-02-30&to=2026-03-01")), [400, "date"]);
  // takvimde olmayan ay/gün NaN verir: RangeError değil 400 date (from yokken to'dan varsayılan hesaplanırken de)
  for (const qs of ["from=2026-13-01&to=2026-12-01", "from=2026-00-10&to=2026-01-01", "from=2026-12-01&to=2026-12-32", "to=2026-12-32", "to=abc", "to=2026-13-01", "from=abc"]) {
    assert.deepEqual(fail(await c2("GET", `/app/admin/cost?${qs}`)), [400, "date"], qs);
  }
  assert.deepEqual(fail(await c2("GET", `${Q}&grup=hafta`)), [400, "grup"]);
  assert.deepEqual(fail(await c2("GET", `${Q}&tz=est`)), [400, "tz"]);
  assert.deepEqual(fail(await c2("GET", `${Q}&site=a'b`)), [400, "site"]);
  assert.deepEqual(fail(await c2("GET", `${Q}&user=-1`)), [400, "user"]);
  const r = await c2("GET", "/app/admin/cost");
  assert.equal(r.status, 200);
  assert.equal(r.cache, "no-store");
  assert.equal(r.body.to, istGun());
  assert.equal((Date.parse(r.body.to) - Date.parse(r.body.from)) / 864e5, 29); // varsayılan son 30 gün
});

test("USD elle hesapla aynı (iki fiyat dönemi, ±1e-9); fiyatsız model null + fiyatsiz_modeller; kırılım toplamları = toplam", async () => {
  const { db, call } = setup();
  seed(db);
  const r = await call("GET", Q);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const b = r.body;
  const priced = ROWS.filter(priceFor), usd = priced.reduce((s, x) => s + musdOf(x, priceFor(x)), 0) / 1e6;
  near(b.totals.usd, usd, "toplam usd");
  assert.equal(b.totals.n, ROWS.reduce((s, x) => s + x[5], 0));
  assert.equal(b.totals.fiyatsiz, ROWS.filter(x => !priceFor(x)).reduce((s, x) => s + x[5], 0)); // 10-30 (1) + claude-b (2)
  assert.equal(b.totals.cache_write, ROWS.reduce((s, x) => s + x[10] + x[11], 0));
  // tasarruf: okuma indirimi − yazma primi (yalnız fiyatlı satırlar)
  const tas = priced.reduce((s, x) => { const p = priceFor(x); return s + x[9] * (p.in - p.cr) - x[10] * (p.cw5 - p.in) - x[11] * (p.cw1h - p.in); }, 0) / 1e6;
  near(b.totals.tasarruf_usd, tas, "tasarruf");
  // tek satır elle: 11-05 gen_blog (fiyat 11-01) ve 11-12 gen_blog (fiyat 11-10)
  const blog = b.by_day.filter(x => x.feature === "gen_blog");
  near(blog.find(x => x.gun === "2026-11-05").usd, (12000 * 3 + 3400 * 15 + 50000 * 0.3 + 2000 * 3.75 + 1000 * 6) / 1e6, "11-05");
  near(blog.find(x => x.gun === "2026-11-12").usd, (20000 * 2 + 6000 * 10 + 80000 * 0.2 + 3000 * 4) / 1e6, "11-12");
  assert.equal(blog.find(x => x.gun === "2026-10-30").usd, null); // fiyat 11-01'den önce yok
  // sınır günleri: gecerli_gun ≤ day (fiyatın başladığı gün o fiyatla, değişim günü yeni fiyatla)
  const seo = b.by_day.filter(x => x.feature === "seo");
  near(seo.find(x => x.gun === "2026-11-01").usd, (2000 * 3 + 300 * 15) / 1e6, "11-01 sınır (PA1)");
  near(seo.find(x => x.gun === "2026-11-10").usd, (4000 * 2 + 700 * 10 + 10000 * 0.2) / 1e6, "11-10 sınır (PA2)");
  // fiyatsız model
  const mb = b.by_model.find(x => x.model === "claude-b");
  assert.equal(mb.usd, null);
  assert.equal(mb.fiyatsiz, 2);
  assert.deepEqual(j(b.fiyatsiz_modeller), [{ model: "claude-b", n: 2 }, { model: "claude-a", n: 1 }]);
  // kırılım toplamları (n, token, usd) toplamla aynı
  for (const k of ["by_day", "by_feature", "by_model", "by_user", "by_plan", "by_site"]) {
    for (const f of ["n", "n_fail", "tok_in", "tok_out", "cache_read", "cache_w5m", "cache_w1h", "ms", "fiyatsiz"]) {
      assert.equal(b[k].reduce((s, x) => s + x[f], 0), b.totals[f], `${k}.${f}`);
    }
    near(b[k].reduce((s, x) => s + (x.usd || 0), 0), b.totals.usd, `${k}.usd`);
  }
  // kullanıcı: 0 = ziyaretçi/sistem (e-posta yok); başka sitenin kullanıcısının e-postası gösterilmez; plan kırılımı
  assert.equal(b.user_sayi, 5);
  assert.equal(b.by_user.find(x => x.user_id === 0).email, null);
  assert.equal(b.by_user.find(x => x.user_id === 4).email, null);
  assert.equal(b.by_user.find(x => x.user_id === 2).email, "uye@ornek.test");
  assert.deepEqual(b.by_plan.map(x => [x.plan, x.kullanici]).sort(), [["free", 1], ["pro", 2], ["yok", 2]]);
  assert.deepEqual(b.by_site.map(x => x.site).sort(), ["app.socialmediacorner.co", "brandcorner.co", "socialmediacorner.co"]);
  // ay grubu
  const ay = (await call("GET", `${Q}&grup=ay`)).body;
  assert.deepEqual([...new Set(ay.by_day.map(x => x.gun))], ["2026-10", "2026-11"]);
  near(ay.by_day.reduce((s, x) => s + (x.usd || 0), 0), usd, "ay usd");
  // site süzgeci
  const s = (await call("GET", `${Q}&site=brandcorner.co`)).body;
  assert.equal(s.totals.n, 1);
  near(s.totals.usd, (300 * 2 + 100 * 10) / 1e6, "site usd");
  // tz=utc yalnız etiket: veri aynı, not döner
  const u = (await call("GET", `${Q}&tz=utc`)).body;
  assert.equal(u.tz, "utc");
  assert.match(u.tz_not, /yalnız etikettir/);
  assert.deepEqual(u.totals, b.totals);
  // kullanıcı kırılımı (satıra tıklama): user=2 ve user=0
  const k2 = (await call("GET", `${Q}&user=2`)).body;
  assert.deepEqual(k2.user, { id: 2, email: "uye@ornek.test" });
  assert.deepEqual(k2.by_feature.map(x => [x.feature, x.n]), [["gen_blog", 8]]);
  assert.deepEqual((await call("GET", `${Q}&user=3`)).body.by_feature.map(x => [x.feature, x.n]), [["seo", 4]]);
  const k0 = (await call("GET", `${Q}&user=0`)).body;
  assert.deepEqual(k0.user, { id: 0, email: null });
  assert.deepEqual(k0.by_feature.map(x => x.feature), ["chatbot"]);
  // fiyat tablosu tüm geçmiş, en yeni önce; ayar tohum değeri
  assert.deepEqual(b.prices.map(x => [x.model, x.gecerli_gun]), [["claude-a", "2026-11-10"], ["claude-a", "2026-11-01"]]);
  assert.equal(b.ayar.gunluk_usd_tavan.deger, "10");
});

test("dönem KPI'ları: bugün, bu ay, geçen ay, ay sonu tahmini, bugünkü aivideo_* (tavan çubuğu)", async () => {
  const { db, call } = setup();
  const bugun = istGun(), ayBas = bugun.slice(0, 8) + "01";
  const gecen = new Date(Date.parse(ayBas) - 864e5).toISOString().slice(0, 8) + "15";
  db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at) VALUES ('claude-a', '2020-01-01', 1, 1, 1, 1, 1, '', 1)").run();
  const u = db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_in) VALUES (?, 1, ?, ?, 'claude-a', 1, ?)");
  u.run(bugun, SMC, "aivideo_plan", 1_000_000); // 1 $
  u.run(bugun, SMC, "seo", 2_000_000); // 2 $
  u.run(gecen, SMC, "seo", 5_000_000); // 5 $
  const d = (await call("GET", "/app/admin/cost")).body.donem;
  near(d.bugun, 3, "bugün");
  near(d.aivideo_bugun, 1, "aivideo");
  near(d.gecen_ay, 5, "geçen ay");
  near(d.bu_ay, 3, "bu ay");
  near(d.ay_sonu_tahmin, 3 / d.ay_gecen_gun * d.ay_gun, "tahmin");
  assert.equal(d.ay_gecen_gun, Number(bugun.slice(8)));
});

test("cost-price: köken 403, içerik türü 415, bozuk JSON 400, aralık/model/kaynak 400; aynı gün aynı satır, eski satır değişmez; iz", async () => {
  const { db, call } = setup();
  const P = { model: "claude-opus-5-5", in: 5, out: 25, cache_read: 0.5, cache_write_5m: 6.25, cache_write_1h: 10, kaynak: "Anthropic fiyat sayfası" };
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: P, origin: "https://www.app.socialmediacorner.co" })), [403, "origin"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: P, ctype: "text/plain" })), [415, "content_type"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { raw: "model=x", ctype: "application/x-www-form-urlencoded" })), [400, "json"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { raw: "{bozuk" })), [400, "json"]);
  for (const [k, v] of [["in", -1], ["out", 1001], ["cache_read", "1"], ["cache_write_5m", null], ["cache_write_1h", Infinity]]) {
    assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { ...P, [k]: v } })), [400, k], k);
  }
  for (const m of ["gpt-4", "claude-", "Claude-opus", "claude-a b", "claude-" + "x".repeat(61), 5]) {
    assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { ...P, model: m } })), [400, "model"], String(m));
  }
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { ...P, kaynak: "a\nb" } })), [400, "kaynak"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { ...P, kaynak: "x".repeat(121) } })), [400, "kaynak"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM llm_ayar_log").get().n, 0);
  // eski satır (dün öncesi) değişmez; bugün iki kez girilirse tek satır güncellenir
  db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at) VALUES ('claude-opus-5-5', '2026-01-01', 15, 75, 1.5, 18.75, 30, 'eski', 1)").run();
  const r1 = await call("POST", "/app/admin/cost-price", { body: P });
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  assert.equal(r1.body.price.gecerli_gun, istGun());
  const r2 = await call("POST", "/app/admin/cost-price", { body: { ...P, in: 4 }, ctype: "application/json; charset=utf-8" });
  assert.equal(r2.status, 200);
  assert.deepEqual(j(db.prepare("SELECT gecerli_gun, in_per_m, kaynak FROM llm_price ORDER BY gecerli_gun").all()),
    [{ gecerli_gun: "2026-01-01", in_per_m: 15, kaynak: "eski" }, { gecerli_gun: istGun(), in_per_m: 4, kaynak: "Anthropic fiyat sayfası" }]);
  const log = j(db.prepare("SELECT admin_id, alan, eski, yeni FROM llm_ayar_log ORDER BY id").all());
  assert.equal(log.length, 2);
  assert.ok(log.every(x => x.admin_id === 1 && x.alan === "price:claude-opus-5-5"));
  assert.equal(JSON.parse(log[0].eski).gecerli_gun, "2026-01-01");
  assert.equal(JSON.parse(log[0].yeni).in, 5);
  assert.equal(JSON.parse(log[1].eski).in, 5);
  assert.equal(JSON.parse(log[1].yeni).in, 4);
  // GET: log en yeni önce + yönetici e-postası; sqlite_sequence'e llm satırı yazılmaz
  const g = (await call("GET", "/app/admin/cost")).body;
  assert.equal(g.log[0].admin_email, "yonetici@ornek.test");
  assert.equal(JSON.parse(g.log[0].yeni).in, 4);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sqlite_sequence WHERE name LIKE 'llm%'").get().n, 0);
});

test("cost-ayar: aralıklar, aivideo_model beyaz listesi, boş gövde 400; yalnız değişen alanlar yazılır ve izlenir", async () => {
  const { db, call } = setup();
  const A = "/app/admin/cost-ayar";
  assert.deepEqual(fail(await call("POST", A, { body: { kur_try: 40 }, origin: "https://www.app.socialmediacorner.co" })), [403, "origin"]);
  assert.deepEqual(fail(await call("POST", A, { body: { kur_try: 40 }, ctype: null })), [415, "content_type"]);
  assert.deepEqual(fail(await call("POST", A, { body: {} })), [400, "empty"]);
  assert.deepEqual(fail(await call("POST", A, { body: { baska: 1 } })), [400, "empty"]);
  for (const [k, v] of [["kur_try", 0.5], ["kur_try", 1001], ["kur_try", "40"], ["gunluk_usd_tavan", -1], ["gunluk_usd_tavan", 10001], ["gunluk_usd_tavan", NaN]]) {
    assert.deepEqual(fail(await call("POST", A, { body: { [k]: v } })), [400, k], `${k}=${v}`);
  }
  for (const m of ["claude-opus-4-1", "gpt-5", "", 1]) assert.deepEqual(fail(await call("POST", A, { body: { aivideo_model: m } })), [400, "aivideo_model"], String(m));
  assert.equal(db.prepare("SELECT COUNT(*) n FROM llm_ayar_log").get().n, 0);
  const r = await call("POST", A, { body: { kur_try: 42.5, gunluk_usd_tavan: 10, aivideo_model: "claude-opus-5-5" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.degisen, ["kur_try", "aivideo_model"]); // tavan zaten '10'
  assert.equal(r.body.ayar.kur_try.deger, "42.5");
  assert.equal(r.body.ayar.aivideo_model.deger, "claude-opus-5-5");
  const r2 = await call("POST", A, { body: { gunluk_usd_tavan: 0, aivideo_model: "claude-haiku-5-5" } });
  assert.deepEqual(r2.body.degisen, ["gunluk_usd_tavan", "aivideo_model"]);
  assert.deepEqual(j(db.prepare("SELECT admin_id, alan, eski, yeni FROM llm_ayar_log ORDER BY id").all()), [
    { admin_id: 1, alan: "kur_try", eski: null, yeni: "42.5" },
    { admin_id: 1, alan: "aivideo_model", eski: null, yeni: "claude-opus-5-5" },
    { admin_id: 1, alan: "gunluk_usd_tavan", eski: "10", yeni: "0" },
    { admin_id: 1, alan: "aivideo_model", eski: "claude-opus-5-5", yeni: "claude-haiku-5-5" },
  ]);
  // aynı değer yeniden: değişiklik ve iz yok
  assert.deepEqual((await call("POST", A, { body: { kur_try: 42.5 } })).body.degisen, []);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM llm_ayar_log").get().n, 4);
  const g = (await call("GET", "/app/admin/cost")).body;
  assert.equal(g.ayar.gunluk_usd_tavan.deger, "0");
  assert.deepEqual(g.aivideo_modeller, ["claude-sonnet-5-5", "claude-opus-5-5", "claude-haiku-5-5"]);
  assert.equal(g.log.length, 4);
  assert.equal(g.log[0].alan, "aivideo_model");
});

test("18.12 tavan havuzları: aivideo_bugun toplam, aivideo_bugun_yonetim yalnız user_perms admin satırları, kat AV.YONETIM_TAVAN_KAT", async () => {
  const { db, call } = setup();  // setup: 1 ve 4 admin
  const bugun = istGun();
  db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at) VALUES ('claude-a', '2020-01-01', 1, 1, 1, 1, 1, '', 1)").run();
  const u = db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_in) VALUES (?, ?, ?, ?, 'claude-a', 1, ?)");
  u.run(bugun, 1, SMC, "aivideo_sahne", 4_670_000);  // yönetim 4,67 $
  u.run(bugun, 4, SMC, "aivideo_plan", 330_000);     // yönetim 0,33 $
  u.run(bugun, 3, SMC, "aivideo_plan", 2_000_000);   // kullanıcı 2 $
  u.run(bugun, 0, SMC, "aivideo_istem", 500_000);    // anonim 0,5 $ → kullanıcı havuzu
  u.run(bugun, 1, SMC, "seo", 9_000_000);            // aivideo dışı: sayılmaz
  u.run(bugun, 3, SMC, "editor_ai", 1_000_000);      // E3 editör AI kurgusu: aynı havuz, kullanıcı 1 $
  u.run(bugun, 3, SMC, "editor_revize", 1_000_000);  // E4 AI ile düzelt: aynı havuz, kullanıcı 1 $
  const d = (await call("GET", "/app/admin/cost")).body.donem;
  near(d.aivideo_bugun, 9.5, "toplam");
  near(d.aivideo_bugun_yonetim, 5, "yönetim");
  assert.equal(d.aivideo_yonetim_kat, 2);
  const b0 = (await setup().call("GET", "/app/admin/cost")).body.donem;  // satır yok → 0 (usdOf n=0)
  assert.equal(b0.aivideo_bugun, 0);
  assert.equal(b0.aivideo_bugun_yonetim, 0);
});

test("ileri tarihli fiyat satırı (kullanım gününden sonra ya da bugünden sonra) hesaba girmez; bugün girilen fiyat bugünkü kullanımı fiyatlar", async () => {
  const { db, call } = setup();
  seed(db);
  const once = (await call("GET", Q)).body;
  const ins = db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at) VALUES (?, ?, 999, 999, 999, 999, 999, 'ileri', 1)");
  ins.run("claude-a", "2026-11-13"); // son kullanım günü 11-12'den sonra
  ins.run("claude-a", "2099-01-01"); // bugünden sonra
  ins.run("claude-b", "2026-11-13"); // claude-b'nin kullanımı 11-12: hâlâ fiyatsız
  const sonra = (await call("GET", Q)).body;
  assert.deepEqual(sonra.totals, once.totals);
  assert.deepEqual(sonra.by_day, once.by_day);
  assert.deepEqual(j(sonra.fiyatsiz_modeller), j(once.fiyatsiz_modeller));
  // bugünkü kullanım: fiyat bugün POST edilmeden fiyatsız, edildikten sonra o fiyatla
  const bugun = istGun();
  db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_in, tok_out) VALUES (?, 1, ?, 'aivideo_plan', 'claude-sonnet-5-5', 2, 1000000, 100000)").run(bugun, SMC);
  const t0 = (await call("GET", "/app/admin/cost")).body;
  assert.equal(t0.totals.usd, null);
  assert.equal(t0.totals.fiyatsiz, 2);
  const p = await call("POST", "/app/admin/cost-price", { body: { model: "claude-sonnet-5-5", in: 2, out: 10, cache_read: 0.1, cache_write_5m: 2.5, cache_write_1h: 4, kaynak: "t" } });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  const t1 = (await call("GET", "/app/admin/cost")).body;
  near(t1.totals.usd, (1_000_000 * 2 + 100_000 * 10) / 1e6, "bugün fiyatı");
  assert.equal(t1.totals.fiyatsiz, 0);
  near(t1.donem.bugun, 3, "dönem bugün");
  near(t1.donem.aivideo_bugun, 3, "aivideo bugün");
});

test("by_user ilk 50: USD'ye göre azalan (eşitlikte çağrı, sonra id), toplamlar ve kullanıcı sayısı kesilmez", async () => {
  const { db, call } = setup();
  db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, kaynak, updated_at) VALUES ('claude-a', '2026-01-01', 1, 0, 0, 0, 0, '', 1)").run();
  const u = db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_in) VALUES ('2026-11-05', ?, ?, 'seo', ?, ?, ?)");
  // 60 kullanıcı: id 100..159, USD = (id - 99) $ ters sırada eklenir; çağrı sayısı USD ile ters orantılı (n sıralaması yanlış sırayı verir)
  for (let i = 0; i < 60; i++) u.run(100 + i, SMC, "claude-a", 60 - i, (i + 1) * 1_000_000);
  u.run(90, SMC, "claude-a", 5, 60 * 1_000_000); // id 159 ile aynı USD, daha çok çağrı → 159'dan önce
  u.run(200, SMC, "claude-a", 1, 60 * 1_000_000); // id 159 ile aynı USD ve çağrı → id sırası, 159'dan sonra
  u.run(201, SMC, "claude-zz", 500, 1); // fiyatsız: en çok çağrı ama sonda
  const b = (await call("GET", Q)).body;
  assert.equal(b.by_user.length, 50);
  assert.equal(b.user_sayi, 63);
  const usdList = b.by_user.map(x => x.usd);
  assert.ok(usdList.every((v, i) => i === 0 || usdList[i - 1] >= v), "USD azalan");
  assert.deepEqual(b.by_user.map(x => x.user_id), [90, 159, 200, ...Array.from({ length: 47 }, (_, i) => 158 - i)]);
  assert.ok(!b.by_user.some(x => x.user_id === 201));
  assert.equal(b.totals.n, Array.from({ length: 60 }, (_, i) => 60 - i).reduce((s, x) => s + x, 0) + 5 + 1 + 500);
  near(b.totals.usd, (60 * 61) / 2 + 60 + 60, "toplam kesilmez");
  near(b.by_feature.reduce((s, x) => s + (x.usd || 0), 0), b.totals.usd, "özellik toplamı");
  assert.ok(b.by_user.reduce((s, x) => s + x.usd, 0) < b.totals.usd);
});

test("cost-price gecerli_gun: geçmiş gün yalnız F1 canlı günü (2026-12-14) ≤ gün < bugün ve modelin o güne kadar fiyatı yoksa; ileri tarih 400", async () => {
  const gercek = Date.now;
  Date.now = () => Date.parse("2026-12-20T09:00:00Z"); // İstanbul günü 2026-12-20
  try {
    const { db, call } = setup();
    const P = { model: "claude-sonnet-5-5", in: 2, out: 10, cache_read: 0.1, cache_write_5m: 2.5, cache_write_1h: 4, kaynak: "fiyat sayfası" };
    const u = db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_in) VALUES (?, 1, ?, 'seo', 'claude-sonnet-5-5', 1, 1000000)");
    for (const g of ["2026-12-14", "2026-12-16", "2026-12-18", "2026-12-20"]) u.run(g, SMC);
    for (const g of ["2026-12-13", "2026-12-21", "2099-01-01", "2026-13-01", "2026-12-32", "abc", 20261215, ""]) {
      assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { ...P, gecerli_gun: g } })), [400, "gecerli_gun"], String(g));
    }
    assert.equal(db.prepare("SELECT COUNT(*) n FROM llm_price").get().n, 0);
    // fiyat ilk kez bugün girildi (geç kalındı): 14-18 arası fiyatsız
    assert.equal((await call("POST", "/app/admin/cost-price", { body: P })).status, 200);
    const Q2 = "/app/admin/cost?from=2026-12-14&to=2026-12-20";
    let b = (await call("GET", Q2)).body;
    near(b.totals.usd, 2, "yalnız bugün");
    assert.equal(b.totals.fiyatsiz, 3);
    // geriye 12-16: 16 ve 18 fiyatlanır; bugünkü satır değişmez
    const r = await call("POST", "/app/admin/cost-price", { body: { ...P, in: 3, gecerli_gun: "2026-12-16" } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.price.gecerli_gun, "2026-12-16");
    b = (await call("GET", Q2)).body;
    near(b.totals.usd, 3 + 3 + 2, "16, 18 (3 $) + bugün (2 $)");
    assert.equal(b.totals.fiyatsiz, 1); // 12-14
    // fiyatlanmış günü değiştirmek yok: 12-16 ve 12-18 (12-16 fiyatı altında) 409, satırlar aynı
    for (const g of ["2026-12-16", "2026-12-18"]) {
      assert.deepEqual(fail(await call("POST", "/app/admin/cost-price", { body: { ...P, in: 99, gecerli_gun: g } })), [409, "gecerli_gun_dolu"], g);
    }
    // F1 günü (alt sınır) hâlâ fiyatsız: doldurulabilir; en erken fiyattan önceki boşluk kapanır
    assert.equal((await call("POST", "/app/admin/cost-price", { body: { ...P, in: 4, gecerli_gun: "2026-12-14" } })).status, 200);
    b = (await call("GET", Q2)).body;
    near(b.totals.usd, 4 + 3 + 3 + 2, "hepsi fiyatlı");
    assert.equal(b.totals.fiyatsiz, 0);
    assert.deepEqual(j(db.prepare("SELECT gecerli_gun, in_per_m FROM llm_price ORDER BY gecerli_gun").all()),
      [{ gecerli_gun: "2026-12-14", in_per_m: 4 }, { gecerli_gun: "2026-12-16", in_per_m: 3 }, { gecerli_gun: "2026-12-20", in_per_m: 2 }]);
    // gecerli_gun = bugün açıkça verilirse varsayılanla aynı (aynı satır güncellenir)
    assert.equal((await call("POST", "/app/admin/cost-price", { body: { ...P, in: 5, gecerli_gun: "2026-12-20" } })).status, 200);
    assert.equal(db.prepare("SELECT in_per_m FROM llm_price WHERE gecerli_gun = '2026-12-20'").get().in_per_m, 5);
    // iz: geriye satırın eskisi yok (null), gecerli_gun izde
    const log = j(db.prepare("SELECT eski, yeni FROM llm_ayar_log ORDER BY id").all());
    assert.equal(log.length, 4);
    assert.equal(log[1].eski, null);
    assert.equal(JSON.parse(log[1].yeni).gecerli_gun, "2026-12-16");
  } finally {
    Date.now = gercek;
  }
});

test("cost-ayar F14-2: aivideo_klip yalnız 0/1 (sayı); '1' olarak yazılır, 0 ile kapanır", async () => {
  const { db, call } = setup();
  const A = "/app/admin/cost-ayar";
  for (const v of ["1", true, 2, -1, null]) assert.deepEqual(fail(await call("POST", A, { body: { aivideo_klip: v } })), [400, "aivideo_klip"], String(v));
  let r = await call("POST", A, { body: { aivideo_klip: 1 } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ayar.aivideo_klip.deger, "1");
  r = await call("POST", A, { body: { aivideo_klip: 0 } });
  assert.equal(db.prepare("SELECT deger FROM llm_ayar WHERE anahtar = 'aivideo_klip'").get().deger, "0");
});
