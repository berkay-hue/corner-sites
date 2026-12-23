// node --test src/smc-admin-hak-ek.test.mjs — 23.12 yönetim paneli "Hak ekle": POST /app/admin/:id/hak-ek {tur lb|vg, n 1..1000} ve
// /hak-ek-sifirla {tur}; doğrulama (400 json/bad_tur/bad_n), site kapsamı (404), perm_log, kullanıcı listesi ek alanı (ek sorgu yok),
// yönetim günlüğü hak_log (ses_log geriye uyumlu), hesap silme. D1 yerine node:sqlite (smc-admin.test.mjs düzeni).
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

const { platform } = await import("./platform.js");
const { MISSING } = await import("./oauth.js");
const { APP_ROUTES } = await import("./sites.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIGRATIONS = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans"].map(n => read(`../migrations/${n}.sql`));

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
  });
  // batch: RETURNING satırları da döner (D1 gibi)
  const batch = async list => {
    db.exec("BEGIN");
    try { const out = list.map(s => ({ success: true, results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), meta: {} })); db.exec("COMMIT"); return out; }
    catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const MONTH = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 7);
const TODAY = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);

// smc: yönetici (1, A), üye (2, M), ikinci üye (3); brandcorner.co: yönetici (4, B), üye (5)
function freshDb({ genUsage = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of MIGRATIONS) db.exec(m);
  if (genUsage) db.exec("CREATE TABLE IF NOT EXISTS gen_usage (day TEXT NOT NULL, key TEXT NOT NULL, kind TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, key)) WITHOUT ROWID");
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, 'Ad', 'brand', 'x')").run(site, email).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "yonetici@ornek.test"));
  s(tok("M"), u(SMC, "uye@ornek.test"));
  u(SMC, "ikinci@ornek.test");
  s(tok("B"), u("brandcorner.co", "bcyonetici@ornek.test"));
  u("brandcorner.co", "bcuye@ornek.test");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (4, 'admin')").run();
  return db;
}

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
const ekOku = (db, uid, tur) => db.prepare("SELECT kind, n FROM gen_usage WHERE day = ? AND key = ?").get(`${tur}_ek`, "u:" + uid);
const loglar = db => db.prepare("SELECT actor_id, user_id, perm, granted FROM perm_log ORDER BY id").all().map(x => ({ ...x }));
const hakEk = (call, id, body, token = tok("A")) => call("POST", `/app/admin/${id}/hak-ek`, { token, body });

test("hak-ek: izin listesinde; yönetici olmayana 404; gövde/tür/sayı doğrulaması; başka site 404; eklenir + perm_log; plan hakkı özeti", async () => {
  const { db, call } = setup();
  for (const k of ["POST /app/admin/:id/hak-ek", "POST /app/admin/:id/hak-ek-sifirla"]) assert.ok(APP_ROUTES.includes(k), k);
  for (const t of [tok("M"), tok("B"), undefined]) assert.deepEqual(fail(await call("POST", "/app/admin/2/hak-ek", { token: t, body: { tur: "vg", n: 10 } })), [404, "not_found"]);
  for (const body of [null, [10], "10"]) assert.deepEqual(fail(await hakEk(call, 2, body)), [400, "json"], JSON.stringify(body));
  for (const tur of [undefined, "xx", "ses", "LB", 1, null]) assert.deepEqual(fail(await hakEk(call, 2, { tur, n: 10 })), [400, "bad_tur"], String(tur));
  for (const n of [undefined, 0, -1, 1.5, 1001, "5", null, true, 1e20]) assert.deepEqual(fail(await hakEk(call, 2, { tur: "vg", n })), [400, "bad_n"], JSON.stringify(n));
  assert.deepEqual(fail(await hakEk(call, 5, { tur: "vg", n: 10 })), [404, "not_found"], "başka sitenin kullanıcısı");
  assert.deepEqual(fail(await hakEk(call, 999, { tur: "vg", n: 10 })), [404, "not_found"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM gen_usage").get().n, 0, "reddedilen istekler hiçbir şey yazmaz");
  assert.equal(db.prepare("SELECT COUNT(*) n FROM perm_log").get().n, 0);
  // basic (lb 8 / vg 2): bu ay vg 2/2 kullanılmış
  db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 2, 'vg', 2)").run(MONTH);
  let r = await hakEk(call, 2, { tur: "vg", n: 10 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, user_id: 2, tur: "vg", eklenen: 10,
    hak: { linkedin_blog: { used: 0, limit: 8, ek: 0, kalan: 8 }, video_gorsel: { used: 2, limit: 2, ek: 10, kalan: 10 } } });
  r = await hakEk(call, 2, { tur: "vg", n: 1000 });
  assert.equal(r.body.hak.video_gorsel.ek, 1010);
  r = await hakEk(call, 3, { tur: "lb", n: 1 });
  assert.deepEqual(r.body.hak.linkedin_blog, { used: 0, limit: 8, ek: 1, kalan: 9 });
  assert.deepEqual({ ...ekOku(db, 2, "vg") }, { kind: "vge", n: 1010 });
  assert.deepEqual({ ...ekOku(db, 3, "lb") }, { kind: "lbe", n: 1 });
  assert.deepEqual(loglar(db), [
    { actor_id: 1, user_id: 2, perm: "vg_ek:+10", granted: 1 }, { actor_id: 1, user_id: 2, perm: "vg_ek:+1000", granted: 1 },
    { actor_id: 1, user_id: 3, perm: "lb_ek:+1", granted: 1 },
  ]);
  // bakiye tavanı 100000: aşan ekleme 400 bad_n, bakiye ve günlük aynen
  db.prepare("UPDATE gen_usage SET n = 99500 WHERE day = 'vg_ek' AND key = 'u:2'").run();
  assert.deepEqual(fail(await hakEk(call, 2, { tur: "vg", n: 501 })), [400, "bad_n"]);
  assert.equal(ekOku(db, 2, "vg").n, 99500);
  assert.equal(loglar(db).length, 3);
  assert.equal((await hakEk(call, 2, { tur: "vg", n: 500 })).body.hak.video_gorsel.ek, 100000);
});

test("hak-ek-sifirla: önceki bakiye günlüğe 'vg_ek:sifir:<n>' (granted 0), satır kalkar; bakiye 0 → already, günlük yok; doğrulama aynı", async () => {
  const { db, call } = setup();
  const sif = (id, body, token = tok("A")) => call("POST", `/app/admin/${id}/hak-ek-sifirla`, { token, body });
  assert.deepEqual(fail(await sif(2, { tur: "vg" }, tok("M"))), [404, "not_found"]);
  assert.deepEqual(fail(await sif(2, { tur: "x" })), [400, "bad_tur"]);
  assert.deepEqual(fail(await sif(5, { tur: "vg" })), [404, "not_found"]);
  let r = await sif(2, { tur: "vg" });
  assert.deepEqual([r.status, r.body.already], [200, true]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM perm_log").get().n, 0);
  await hakEk(call, 2, { tur: "vg", n: 7 });
  await hakEk(call, 2, { tur: "lb", n: 3 });
  r = await sif(2, { tur: "vg" });
  assert.deepEqual([r.status, r.body.sifirlanan, r.body.hak.video_gorsel.ek, r.body.hak.linkedin_blog.ek], [200, 7, 0, 3]);
  assert.equal(ekOku(db, 2, "vg"), undefined);
  assert.equal(ekOku(db, 2, "lb").n, 3, "öbür tür etkilenmez");
  assert.deepEqual(loglar(db).at(-1), { actor_id: 1, user_id: 2, perm: "vg_ek:sifir:7", granted: 0 });
});

test("liste + özet: users[].ek (ek sorgu yok), yönetici satırında yonetici; hak_log tüm ek haklar, ses_log geriye uyumlu (yalnız ses)", async () => {
  const { call, env } = setup();
  await call("POST", "/app/admin/2/ses-ek", { token: tok("A"), body: { n: 6 } });
  await hakEk(call, 2, { tur: "vg", n: 10 });
  await hakEk(call, 3, { tur: "lb", n: 5 });
  await call("POST", "/app/admin/2/hak-ek-sifirla", { token: tok("A"), body: { tur: "vg" } });
  await hakEk(call, 2, { tur: "vg", n: 4 });
  const say = async s => { let q = 0; const p = s.env.DB.prepare; s.env.DB.prepare = sql => { q++; return p(sql); }; await s.call("GET", "/app/admin/users", { token: tok("A") }); s.env.DB.prepare = p; return q; };
  const u = await call("GET", "/app/admin/users", { token: tok("A") });
  assert.deepEqual(u.body.users.map(x => [x.id, x.ek, x.yonetici]), [
    [3, { linkedin_blog: 5, video_gorsel: 0 }, undefined], [2, { linkedin_blog: 0, video_gorsel: 4 }, undefined], [1, { linkedin_blog: 0, video_gorsel: 0 }, true],
  ]);
  const h = await call("GET", "/app/admin", { token: tok("A") });
  assert.deepEqual(h.body.ses_log.map(l => [l.user_id, l.n]), [[2, 6]]);
  assert.deepEqual(h.body.hak_log.map(l => [l.user_id, l.tur, l.n, l.sifir, l.actor_email]), [
    [2, "vg", 4, undefined, "yonetici@ornek.test"], [2, "vg", undefined, 10, "yonetici@ornek.test"], [3, "lb", 5, undefined, "yonetici@ornek.test"],
    [2, "vg", 10, undefined, "yonetici@ornek.test"], [2, "ses", 6, undefined, "yonetici@ornek.test"],
  ]);
  // ek bakiyeli ve bakiyesiz listede sorgu sayısı aynı (lb_ek/vg_ek ses sorgusunun içinde)
  assert.equal(await say({ env, call }), await say(setup()));
});

test("hak-ek: perm_log yoksa günlüksüz eklenir; gen_usage yoksa 503 not_ready; hesap silme lb_ek/vg_ek satırlarını siler", async () => {
  const db = freshDb();
  db.exec("DROP TABLE perm_log");
  const { call } = setup(db);
  try {
    const r = await hakEk(call, 2, { tur: "lb", n: 2 });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(ekOku(db, 2, "lb").n, 2);
  } finally { delete MISSING.perm_log; }
  const s2 = setup(freshDb({ genUsage: false }));
  if (!s2.db.prepare("SELECT 1 FROM sqlite_master WHERE name = 'gen_usage'").get()) {
    assert.deepEqual(fail(await hakEk(s2.call, 2, { tur: "vg", n: 1 })), [503, "not_ready"]);
  }
  const db3 = freshDb();
  const salt = Buffer.alloc(16, 7), pw = "parola-12345";
  db3.prepare("UPDATE users SET pass = ? WHERE id = 2").run(`pbkdf2$10000$${salt.toString("base64url")}$${pbkdf2Sync(pw, salt, 10000, 32, "sha256").toString("base64url")}`);
  const ins = db3.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, ?)");
  for (const [d, k, kind, n] of [["lb_ek", "u:2", "lbe", 4], ["vg_ek", "u:2", "vge", 9], ["vg_ek", "u:3", "vge", 1], [TODAY, "u:2", "u", 3]]) ins.run(d, k, kind, n);
  const s3 = setup(db3);
  assert.equal((await s3.call("POST", "/app/account/delete", { token: tok("M"), body: { password: pw } })).status, 200);
  assert.deepEqual(db3.prepare("SELECT day, key FROM gen_usage ORDER BY day, key").all().map(x => `${x.day}|${x.key}`), [`${TODAY}|u:2`, "vg_ek|u:3"]);
});

test("/auth/me: yönetici hesabında yonetici:true ve deneme alanı yok (menü 'Sınırsız · yönetici'); üyede alan yok", async () => {
  const db = freshDb();
  db.prepare("UPDATE users SET plan = 'demo', created_at = '2020-01-01 00:00:00' WHERE id IN (1, 2)").run();
  const { call } = setup(db);
  const a = (await call("GET", "/auth/me", { token: tok("A") })).body.user;
  assert.deepEqual([a.plan, a.yonetici, a.trial_ended, a.trial_ends_at, a.admin], ["demo", true, undefined, undefined, true]);
  const m = (await call("GET", "/auth/me", { token: tok("M") })).body.user;
  assert.deepEqual([m.plan, m.yonetici, m.trial_ended], ["demo", undefined, true]);
});

// ---- 23.12 inceleme #4/#5/#6 ----
test("hak-ek: eşzamanlı tavan aşımında kaybeden istek 400 bad_n ve perm_log'a satır yazmaz (hayalet '+N' yok)", async () => {
  const { db, call } = setup();
  await hakEk(call, 2, { tur: "vg", n: 1 });
  db.prepare("UPDATE gen_usage SET n = 99000 WHERE day = 'vg_ek' AND key = 'u:2'").run();
  const [a, b] = await Promise.all([hakEk(call, 2, { tur: "vg", n: 1000 }), hakEk(call, 2, { tur: "vg", n: 1000 })]);
  assert.deepEqual([a.status, b.status].sort(), [200, 400]);
  assert.equal(ekOku(db, 2, "vg").n, 100000);
  assert.deepEqual(loglar(db).map(l => l.perm), ["vg_ek:+1", "vg_ek:+1000"], "yalnız yazılan ekleme günlükte");
});

test("hak-ek: hedef yönetici hesabıysa özet limit null + sinirsiz (sayısal limit değil); deneme bitmiş demo hedefte trial_ended + kalan 0", async () => {
  const db = freshDb();
  db.prepare("UPDATE users SET plan = 'demo', created_at = '2020-01-01 00:00:00' WHERE id = 3").run();
  const { call } = setup(db);
  let r = await hakEk(call, 1, { tur: "vg", n: 5 });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.hak.video_gorsel, { used: 0, limit: null, ek: 5, sinirsiz: true });
  r = await hakEk(call, 3, { tur: "lb", n: 2 });
  assert.deepEqual(r.body.hak.linkedin_blog, { used: 0, limit: 4, ek: 2, kalan: 0, trial_ended: true });
});

test("yönetim özeti: ses_log kendi son 100 satırını alır; lb/vg ek hakları çoğalınca eski ses satırı düşmez", async () => {
  const { db, call } = setup();
  await call("POST", "/app/admin/2/ses-ek", { token: tok("A"), body: { n: 6 } });
  const ins = db.prepare("INSERT INTO perm_log (actor_id, user_id, perm, granted) VALUES (1, 2, ?, 1)");
  for (let i = 0; i < 120; i++) ins.run("lb_ek:+1");
  const h = await call("GET", "/app/admin", { token: tok("A") });
  assert.deepEqual(h.body.ses_log.map(l => [l.user_id, l.n]), [[2, 6]]);
  assert.equal(h.body.hak_log.length, 100);
  assert.ok(h.body.hak_log.every(l => l.tur === "lb"));
});
