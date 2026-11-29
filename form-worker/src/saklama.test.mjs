// node --test src/saklama.test.mjs — app.socialmediacorner.co form kayıtları: saklama süresi (src/platform.js smcRetention,
// saatlik cron, 12 ay) ve yönetim panelinden tek kaydı silme (POST /app/admin/:id/submission-delete). Öbür sitelerin kayıtları
// ve yeni kayıtlar kalır; yönetici olmayana ve başka sitenin kaydına 404; silme perm_log'a yazılır. D1 yerine node:sqlite.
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

const { platform, smcRetention, SMC_SUBMIT_KEEP } = await import("./platform.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIGRATIONS = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify"].map(n => read(`../migrations/${n}.sql`));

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
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

// smc: yönetici (1, A), üye (2, M); brandcorner.co: yönetici (3, B)
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of MIGRATIONS) db.exec(m);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "yonetici@ornek.test"));
  s(tok("M"), u(SMC, "uye@ornek.test"));
  s(tok("B"), u("brandcorner.co", "bcyonetici@ornek.test"));
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (3, 'admin')").run();
  return db;
}
// created_at SQLite ifadesiyle (ör. "-13 months"); dönen id
const sub = (db, site, age) => Number(db.prepare(
  "INSERT INTO submissions (created_at, site, page, fields, ip, emailed) VALUES (datetime('now', ?), ?, '/iletisim', '[[\"E-posta\",\"a@b.co\"]]', '10.0.0.1', 1)",
).run(age, site).lastInsertRowid);
const ids = db => db.prepare("SELECT id FROM submissions ORDER BY id").all().map(r => r.id);

function setup(db = freshDb()) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  const call = async (method, path, { token, body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  return { db, env, call };
}
const fail = r => [r.status, r.body.error];

test("saklama: 12 aydan eski smc kayıtları (pazarlama + uygulama) silinir; yeni kayıtlar ve öbür siteler kalır", async () => {
  const { db, env } = setup();
  assert.equal(SMC_SUBMIT_KEEP, "-12 months");
  const eskiApex = sub(db, "socialmediacorner.co", "-13 months");
  const eskiApp = sub(db, SMC, "-400 days");
  const sinirda = sub(db, SMC, "-11 months");
  const yeni = sub(db, "socialmediacorner.co", "-1 day");
  const bcEski = sub(db, "brandcorner.co", "-3 years");
  const saasEski = sub(db, "saascorner.co", "-2 years");
  assert.equal(await smcRetention(env), 2);
  assert.deepEqual(ids(db), [sinirda, yeni, bcEski, saasEski]);
  assert.ok(![eskiApex, eskiApp].some(i => ids(db).includes(i)));
  // İkinci çalıştırma silecek bir şey bulmaz
  assert.equal(await smcRetention(env), 0);
  assert.equal(ids(db).length, 4);
});

test("saklama: tek D1 ifadesi (index.js cron bütçesi)", async () => {
  const { db, env } = setup();
  let n = 0;
  const wrap = { ...env, DB: { ...env.DB, prepare: sql => { n++; return env.DB.prepare(sql); } } };
  sub(db, SMC, "-2 years");
  assert.equal(await smcRetention(wrap), 1);
  assert.equal(n, 1);
});

test("silme: yönetici smc kaydını siler; yanıt {id}; perm_log satırı yazılır", async () => {
  const { db, call } = setup();
  const a = sub(db, SMC, "-1 day"), b = sub(db, "socialmediacorner.co", "-2 days");
  const r = await call("POST", `/app/admin/${a}/submission-delete`, { token: tok("A"), body: {} });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { ok: true, id: a });
  assert.deepEqual(ids(db), [b]);
  const log = db.prepare("SELECT actor_id, user_id, perm, granted FROM perm_log").all().map(x => ({ ...x }));
  assert.deepEqual(log, [{ actor_id: 1, user_id: 1, perm: `submission_delete:${a}`, granted: 1 }]);
  // Pazarlama sitesinin (apex) kaydı da smc'nin
  assert.equal((await call("POST", `/app/admin/${b}/submission-delete`, { token: tok("A"), body: {} })).status, 200);
  assert.deepEqual(ids(db), []);
  // Zaten silinmiş kayıt 404
  assert.deepEqual(fail(await call("POST", `/app/admin/${a}/submission-delete`, { token: tok("A"), body: {} })), [404, "not_found"]);
});

test("silme: yönetici olmayana, oturumsuza ve başka sitenin kaydına 404; kayıt kalır, perm_log yazılmaz", async () => {
  const { db, call } = setup();
  const smc = sub(db, SMC, "-1 day"), bc = sub(db, "brandcorner.co", "-1 day"), saas = sub(db, "saascorner.co", "-1 day");
  assert.deepEqual(fail(await call("POST", `/app/admin/${smc}/submission-delete`, { token: tok("M"), body: {} })), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", `/app/admin/${smc}/submission-delete`, { body: {} })), [404, "not_found"]);
  for (const id of [bc, saas])
    assert.deepEqual(fail(await call("POST", `/app/admin/${id}/submission-delete`, { token: tok("A"), body: {} })), [404, "not_found"], String(id));
  // brandcorner.co yöneticisi bu ucu kullanamaz (uç yalnız smc'de)
  assert.equal((await call("POST", `/app/admin/${bc}/submission-delete`, { token: tok("B"), body: {}, origin: BC })).status, 404);
  // Geçersiz id
  assert.deepEqual(fail(await call("POST", "/app/admin/abc/submission-delete", { token: tok("A"), body: {} })), [404, "not_found"]);
  assert.deepEqual(ids(db), [smc, bc, saas]);
  assert.equal(db.prepare("SELECT count(*) n FROM perm_log").get().n, 0);
});

test("silme: perm_log tablosu yoksa yalnız silinir", async () => {
  const db = freshDb();
  db.exec("DROP TABLE perm_log");
  const { call } = setup(db);
  const a = sub(db, SMC, "-1 day");
  const r = await call("POST", `/app/admin/${a}/submission-delete`, { token: tok("A"), body: {} });
  assert.equal(r.status, 200);
  assert.deepEqual(ids(db), []);
});
