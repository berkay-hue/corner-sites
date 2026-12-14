// node --test src/dogrulama.test.mjs — app.socialmediacorner.co e-posta doğrulaması (migrations/0023_email_verify.sql):
// kayıtta email_verified 0 + doğrulama bağlantısı, POST /auth/verify (tek kullanımlık, 24 saat, site sınırlı), POST /auth/verify/resend
// (sınır 3/saat), e-posta değişikliği (yeni adres doğrulanana dek users.email değişmez), /auth/me alanları ve src/index.js ücretli
// uç kapısı (403 email_unverified; görsel arama, fazladan eğik çizgili bot yolları, bot ayarı ve blog otomatiği dahil; SMTP yoksa açık), şifre sıfırlamanın hesabı doğrulaması
// ve adres değişince öbür oturumların kapanması. brandcorner.co akışı değişmez. Ağ yok: SMTP soketi atar, Turnstile fetch taklit; D1 yerine node:sqlite.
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

const { platform, emailUnverified } = await import("./platform.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans"];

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
const SV = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const PASS = "sifre-12345";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const SMTP = { SMTP_USER: "gonderen@ornek.test", SMTP_PASS: "x" };
const HOSTS = "socialmediacorner.co,brandcorner.co,app.socialmediacorner.co";

function freshDb({ verify = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const n of [...BASE, ...(verify ? ["0023_email_verify"] : [])]) db.exec(read(`../migrations/${n}.sql`));
  return db;
}
// Doğrudan kullanıcı + oturum (şifre gerekmeyen testler); verified: email_verified değeri (0023 yoksa null)
function addUser(db, site, email, verified, t) {
  const id = Number(verified === null
    ? db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, 'Ad', 'brand', 'x')").run(site, email).lastInsertRowid
    : db.prepare("INSERT INTO users (site, email, name, role, pass, email_verified) VALUES (?, ?, 'Ad', 'brand', 'x', ?)").run(site, email, verified).lastInsertRowid);
  if (t) db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
  return id;
}
// Bilinen jetonla doğrulama satırı (gerçek jeton yalnız e-postada; testte özeti biz yazarız)
const addToken = (db, uid, email, t, expires = "+24 hours") =>
  db.prepare("INSERT INTO email_verifications (token_hash, user_id, email, expires_at) VALUES (?, ?, ?, datetime('now', ?))").run(hash(t), uid, email, expires);
const vrows = (db, uid) => db.prepare("SELECT email, expires_at, created_at FROM email_verifications WHERE user_id = ?").all(uid).map(r => ({ ...r }));
const user = (db, id) => ({ ...db.prepare("SELECT * FROM users WHERE id = ?").get(id) });

function setup(db = freshDb(), extra = {}) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", TURNSTILE_SECRET: "ts-gizli", ...SMTP, ...extra };
  const call = async (method, path, { token, body, origin = APP, ip = "10.0.0.1" } = {}) => {
    const headers = { "cf-connecting-ip": ip, "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  let n = 0;
  const register = (email, { origin = APP, lang } = {}) => call("POST", "/auth/register", {
    origin, ip: `70.0.${++n}.1`,
    body: { name: "Ad", email, password: PASS, consent: true, ai_consent: true, hp: "", t: 2000, ts: "tok", ...(origin === BC && { role: "brand" }), ...(lang && { lang }) },
  });
  return { db, env, call, register };
}
const fail = r => [r.status, r.body.error];
// Turnstile her zaman geçer; SMTP soketi atar (arka plan işi console.error'a düşer)
function quiet(t) {
  t.mock.method(globalThis, "fetch", async u => { assert.equal(String(u), SV); return Response.json({ success: true, hostname: SMC, action: "register" }); });
  t.mock.method(console, "log", () => {});
  return t.mock.method(console, "error", () => {});
}

// ---- kayıt ve /auth/me ----

test("kayıt (smc): email_verified 0, 24 saatlik tek doğrulama satırı, sınır sayacı; SMTP hatası 200, log e-postasız", async t => {
  const err = quiet(t);
  const { db, call, register } = setup();
  const r = await register("yeni@ornek.test");
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email_verified, false);
  const id = r.body.user.id;
  assert.equal(user(db, id).email_verified, 0);
  const v = vrows(db, id);
  assert.equal(v.length, 1);
  assert.equal(v[0].email, "yeni@ornek.test");
  const saat = (Date.parse(v[0].expires_at + "Z") - Date.parse(v[0].created_at + "Z")) / 3600e3;
  assert.equal(saat, 24);
  assert.equal(db.prepare("SELECT count(*) n FROM auth_attempts WHERE kind = 'verify@app.socialmediacorner.co' AND email = ?").get(`#${id}`).n, 1);
  // Soket hatası yalnız sunucu logunda, adres yazılmadan
  const logs = err.mock.calls.map(c => c.arguments.map(String).join(" "));
  assert.ok(logs.some(l => l.startsWith("verify mail")), logs.join("\n"));
  assert.ok(logs.every(l => !l.includes("yeni@ornek.test")));
  // /auth/me
  const me = await call("GET", "/auth/me", { token: r.body.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email_verified, false);
  assert.equal("pending_email" in me.body.user, false);
});

test("kayıt (smc): SMTP yoksa hesap yine açılır, doğrulama satırı yazılmaz (Hesap sayfasından yeniden ister)", async t => {
  quiet(t);
  const { db, register } = setup(freshDb(), { SMTP_USER: "", SMTP_PASS: "" });
  const r = await register("smtpsiz@ornek.test");
  assert.equal(r.status, 200);
  assert.equal(user(db, r.body.user.id).email_verified, 0);
  assert.equal(vrows(db, r.body.user.id).length, 0);
});

test("kayıt (brandcorner.co): email_verified 1, doğrulama yok, /auth/me alanları değişmez", async t => {
  const err = quiet(t);
  const { db, call, register } = setup();
  const r = await register("bc@ornek.test", { origin: BC });
  assert.equal(r.status, 200);
  assert.equal("email_verified" in r.body.user, false);
  assert.equal(user(db, r.body.user.id).email_verified, 1);
  assert.equal(vrows(db, r.body.user.id).length, 0);
  assert.equal(err.mock.calls.length, 0);
  const me = await call("GET", "/auth/me", { token: r.body.token, origin: BC });
  assert.equal("email_verified" in me.body.user, false);
  assert.equal("pending_email" in me.body.user, false);
});

test("kayıt (smc): 0023 uygulanmamışsa eski akış (doğrulanmış sayılır, e-posta yok)", async t => {
  const err = quiet(t);
  const { db, register } = setup(freshDb({ verify: false }));
  const r = await register("eski@ornek.test");
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email_verified, true);
  assert.equal(err.mock.calls.length, 0);
  assert.equal(db.prepare("SELECT count(*) n FROM users").get().n, 1);
});

test("0023: var olan hesaplar (her site) doğrulanmış sayılır", () => {
  const db = freshDb({ verify: false });
  addUser(db, SMC, "once@ornek.test", null);
  addUser(db, "brandcorner.co", "once@ornek.test", null);
  db.exec(read("../migrations/0023_email_verify.sql"));
  assert.deepEqual(db.prepare("SELECT email_verified v FROM users").all().map(r => r.v), [1, 1]);
});

// ---- POST /auth/verify ----

test("verify: geçerli jeton hesabı doğrular, bütün jetonları siler; ikinci kullanım 400 verify_invalid", async () => {
  const { db, call } = setup();
  const id = addUser(db, SMC, "dogru@ornek.test", 0, tok("U"));
  addToken(db, id, "dogru@ornek.test", tok("v"));
  const r = await call("POST", "/auth/verify", { body: { token: tok("v") } });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email_verified, true);
  assert.equal(r.body.user.email, "dogru@ornek.test");
  assert.equal(user(db, id).email_verified, 1);
  assert.equal(vrows(db, id).length, 0);
  assert.deepEqual(fail(await call("POST", "/auth/verify", { body: { token: tok("v") } })), [400, "verify_invalid"]);
  assert.equal((await call("GET", "/auth/me", { token: tok("U") })).body.user.email_verified, true);
});

test("verify: süresi dolmuş, bilinmeyen, biçimsiz ve başka sitenin jetonu 400 verify_invalid; brandcorner.co'da uç yok", async () => {
  const { db, call } = setup();
  const id = addUser(db, SMC, "sure@ornek.test", 0);
  addToken(db, id, "sure@ornek.test", tok("e"), "-1 minutes");
  const bc = addUser(db, "brandcorner.co", "bc@ornek.test", 0);
  addToken(db, bc, "bc@ornek.test", tok("b"));
  for (const token of [tok("e"), tok("z"), tok("b"), "kisa", tok("a") + "!", undefined, 42])
    assert.deepEqual(fail(await call("POST", "/auth/verify", { body: { token } })), [400, "verify_invalid"], String(token));
  assert.equal(user(db, id).email_verified, 0);
  assert.equal(user(db, bc).email_verified, 0);
  assert.equal((await call("POST", "/auth/verify", { origin: BC, body: { token: tok("b") } })).status, 404);
  assert.equal(user(db, bc).email_verified, 0);
});

test("verify: aynı IP'den 15 dk'da 20 başarısız deneme → 429; başka IP geçer", async () => {
  const { db, call } = setup();
  const id = addUser(db, SMC, "kaba@ornek.test", 0);
  addToken(db, id, "kaba@ornek.test", tok("k"));
  for (let i = 0; i < 20; i++) assert.equal((await call("POST", "/auth/verify", { ip: "60.0.0.1", body: { token: tok(String.fromCharCode(65 + i)) } })).status, 400);
  assert.deepEqual(fail(await call("POST", "/auth/verify", { ip: "60.0.0.1", body: { token: tok("k") } })), [429, "rate"]);
  assert.equal((await call("POST", "/auth/verify", { ip: "60.0.1.1", body: { token: tok("k") } })).status, 200);
});

test("verify: 0023 yoksa 503 not_ready", async () => {
  const { call } = setup(freshDb({ verify: false }));
  assert.deepEqual(fail(await call("POST", "/auth/verify", { body: { token: tok("v") } })), [503, "not_ready"]);
});

// ---- e-posta değişikliği ----

test("e-posta değişikliği: adres hemen değişmez, pending_email döner; doğrulanınca adres değişir", async t => {
  quiet(t);
  const { db, call, register } = setup();
  const r = await register("eski@ornek.test");
  const token = r.body.token, id = r.body.user.id;
  const ch = await call("POST", "/app/profile", { token, body: { email: " Yeni@Ornek.test ", password: PASS, lang: "en", profile: {} } });
  assert.equal(ch.status, 200);
  assert.equal(ch.body.user.pending_email, "yeni@ornek.test");
  assert.equal(ch.body.user.email, "eski@ornek.test");
  assert.equal(user(db, id).email, "eski@ornek.test");
  // Yeni bağlantı eskisini geçersiz kılar: tek satır, yeni adrese
  assert.deepEqual(vrows(db, id).map(v => v.email), ["yeni@ornek.test"]);
  assert.equal((await call("GET", "/auth/me", { token })).body.user.pending_email, "yeni@ornek.test");
  // Bağlantıya aynı tarayıcıda tıklanınca (bilinen jetonla; smc-hesap.js oturum jetonunu Bearer ile yollar)
  db.prepare("UPDATE email_verifications SET token_hash = ? WHERE user_id = ?").run(hash(tok("n")), id);
  const v = await call("POST", "/auth/verify", { token, body: { token: tok("n") } });
  assert.equal(v.status, 200);
  assert.equal(v.body.user.email, "yeni@ornek.test");
  assert.equal(user(db, id).email, "yeni@ornek.test");
  assert.equal(user(db, id).email_verified, 1);
  const me = await call("GET", "/auth/me", { token });
  assert.equal(me.body.user.email, "yeni@ornek.test");
  assert.equal("pending_email" in me.body.user, false);
});

test("e-posta değişikliği: yanlış şifre 401, şifresiz 400 missing, kötü adres 400 email, dolu adres 409; hiçbir şey yazılmaz", async t => {
  quiet(t);
  const { db, call, register } = setup();
  const r = await register("sahip@ornek.test");
  await register("dolu@ornek.test");
  const id = r.body.user.id, before = vrows(db, id);
  const ch = (email, password) => call("POST", "/app/profile", { token: r.body.token, body: { email, password, profile: {} } });
  assert.deepEqual(fail(await ch("x@ornek.test", "yanlis-sifre")), [401, "invalid"]);
  assert.deepEqual(fail(await ch("x@ornek.test", "")), [400, "missing"]);
  assert.deepEqual(fail(await ch("adres-degil", PASS)), [400, "email"]);
  assert.deepEqual(fail(await ch("DOLU@ornek.test", PASS)), [409, "email_taken"]);
  assert.equal(user(db, id).email, "sahip@ornek.test");
  assert.deepEqual(vrows(db, id), before);
  // Aynı adres değişiklik sayılmaz (şifre istemez, pending yok)
  const same = await call("POST", "/app/profile", { token: r.body.token, body: { email: "sahip@ornek.test", profile: {} } });
  assert.equal(same.status, 200);
  assert.equal("pending_email" in same.body.user, false);
});

test("e-posta değişikliği: brandcorner.co'da body.email yok sayılır (akış değişmez)", async t => {
  quiet(t);
  const { db, call, register } = setup();
  const r = await register("bcsahip@ornek.test", { origin: BC });
  const ch = await call("POST", "/app/profile", { origin: BC, token: r.body.token, body: { email: "baska@ornek.test", profile: {} } });
  assert.equal(ch.status, 200);
  assert.equal(user(db, r.body.user.id).email, "bcsahip@ornek.test");
  assert.equal("pending_email" in ch.body.user, false);
  assert.equal(vrows(db, r.body.user.id).length, 0);
});

test("verify: adres o arada başka hesapça alındıysa 409 email_taken, adres değişmez", async () => {
  const { db, call } = setup();
  const id = addUser(db, SMC, "ilk@ornek.test", 1);
  addToken(db, id, "kapilan@ornek.test", tok("q"));
  addUser(db, SMC, "kapilan@ornek.test", 0);
  assert.deepEqual(fail(await call("POST", "/auth/verify", { body: { token: tok("q") } })), [409, "email_taken"]);
  assert.equal(user(db, id).email, "ilk@ornek.test");
  // Başka sitedeki aynı adres engel değil
  const id2 = addUser(db, SMC, "iki@ornek.test", 1);
  addUser(db, "brandcorner.co", "bcde@ornek.test", 1);
  addToken(db, id2, "bcde@ornek.test", tok("w"));
  assert.equal((await call("POST", "/auth/verify", { body: { token: tok("w") } })).status, 200);
  assert.equal(user(db, id2).email, "bcde@ornek.test");
});

// ---- POST /auth/verify/resend ----

test("verify: adres değişince öbür oturumlar kapanır, isteği yapan oturum (aynı hesap) açık kalır; kayıt doğrulaması oturum kapatmaz", async () => {
  const { db, call } = setup();
  const id = addUser(db, SMC, "eski@ornek.test", 1, tok("S"));
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok("T")), id);
  const baska = addUser(db, SMC, "baska@ornek.test", 1, tok("B"));
  addToken(db, id, "yeni@ornek.test", tok("n"));
  const v = await call("POST", "/auth/verify", { token: tok("S"), body: { token: tok("n") } });
  assert.equal(v.status, 200);
  assert.equal(v.body.user.email, "yeni@ornek.test");
  assert.equal((await call("GET", "/auth/me", { token: tok("S") })).body.user.email, "yeni@ornek.test");
  assert.equal((await call("GET", "/auth/me", { token: tok("T") })).status, 401);
  // Bağlantı oturumsuz (ya da başka hesabın oturumuyla) açılırsa hesabın bütün oturumları kapanır; öbür hesap etkilenmez
  addToken(db, id, "son@ornek.test", tok("m"));
  assert.equal((await call("POST", "/auth/verify", { token: tok("B"), body: { token: tok("m") } })).status, 200);
  assert.equal(user(db, id).email, "son@ornek.test");
  assert.equal(db.prepare("SELECT count(*) n FROM sessions WHERE user_id = ?").get(id).n, 0);
  assert.equal((await call("GET", "/auth/me", { token: tok("B") })).status, 200);
  assert.equal(user(db, baska).email, "baska@ornek.test");
  // Kayıt doğrulaması (adres aynı): oturumlar yerinde
  const yeni = addUser(db, SMC, "kayit@ornek.test", 0, tok("K"));
  addToken(db, yeni, "kayit@ornek.test", tok("k"));
  assert.equal((await call("POST", "/auth/verify", { body: { token: tok("k") } })).status, 200);
  assert.equal((await call("GET", "/auth/me", { token: tok("K") })).body.user.email_verified, true);
});

// ---- şifre sıfırlama (önceden açılmış hesap) ----

const addReset = (db, uid, t) =>
  db.prepare("INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 minutes'))").run(hash(t), uid);

test("reset (smc): hesap doğrulanır, bekleyen değişiklik ve doğrulama jetonları silinir; eski oturum ve bekleyen jeton işe yaramaz", async () => {
  const { db, call } = setup();
  // Saldırgan kurbanın adresiyle kayıt açmış, adresi kendi adresine çekmek üzere değişiklik başlatmış (jeton elinde)
  const id = addUser(db, SMC, "kurban@ornek.test", 0, tok("A"));
  addToken(db, id, "kurban@ornek.test", tok("r"));
  addToken(db, id, "saldirgan@ornek.test", tok("p"));
  // Kurban "şifremi unuttum" bağlantısıyla hesabı alır
  addReset(db, id, tok("z"));
  const r = await call("POST", "/auth/reset", { body: { token: tok("z"), password: "yeni-sifre-1" } });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email_verified, true);
  assert.equal(r.body.user.email, "kurban@ornek.test");
  assert.equal(user(db, id).email_verified, 1);
  assert.equal(vrows(db, id).length, 0);
  assert.equal((await call("GET", "/auth/me", { token: tok("A") })).status, 401);
  assert.deepEqual(fail(await call("POST", "/auth/verify", { body: { token: tok("p") } })), [400, "verify_invalid"]);
  assert.equal(user(db, id).email, "kurban@ornek.test");
  const me = await call("GET", "/auth/me", { token: r.body.token });
  assert.equal(me.body.user.email_verified, true);
  assert.equal("pending_email" in me.body.user, false);
});

test("reset: 0023 uygulanmamış smc ve brandcorner.co eski akışla çalışır (şifre değişir, oturumlar kapanır)", async () => {
  const eski = setup(freshDb({ verify: false }));
  const id = addUser(eski.db, SMC, "eski@ornek.test", null, tok("E"));
  addReset(eski.db, id, tok("z"));
  const r = await eski.call("POST", "/auth/reset", { body: { token: tok("z"), password: "yeni-sifre-1" } });
  assert.equal(r.status, 200);
  assert.equal(r.body.user.email_verified, true);
  assert.notEqual(user(eski.db, id).pass, "x");
  assert.equal((await eski.call("GET", "/auth/me", { token: tok("E") })).status, 401);
  const { db, call } = setup();
  const bc = addUser(db, "brandcorner.co", "bc@ornek.test", 0, tok("C"));
  addToken(db, bc, "bc@ornek.test", tok("q"));
  addReset(db, bc, tok("y"));
  const b = await call("POST", "/auth/reset", { origin: BC, body: { token: tok("y"), password: "yeni-sifre-1" } });
  assert.equal(b.status, 200);
  assert.equal("email_verified" in b.body.user, false);
  assert.equal(user(db, bc).email_verified, 0);
  assert.equal(vrows(db, bc).length, 1);
});

test("resend: doğrulanmış hesap {already}; doğrulanmamış hesaba yeni bağlantı (eskisi geçersiz); saatte 3 → 429", async t => {
  quiet(t);
  const { db, call } = setup();
  addUser(db, SMC, "tamam@ornek.test", 1, tok("T"));
  const r1 = await call("POST", "/auth/verify/resend", { token: tok("T"), body: {} });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.already, true);
  const id = addUser(db, SMC, "bekle@ornek.test", 0, tok("W"));
  addToken(db, id, "bekle@ornek.test", tok("o"));
  for (let i = 0; i < 3; i++) {
    const r = await call("POST", "/auth/verify/resend", { token: tok("W"), body: { lang: "en" } });
    assert.equal(r.status, 200, String(i));
    assert.equal(r.body.already, undefined);
    assert.equal("pending_email" in r.body, false);
  }
  assert.deepEqual(vrows(db, id).map(v => v.email), ["bekle@ornek.test"]);
  assert.deepEqual(fail(await call("POST", "/auth/verify", { body: { token: tok("o") } })), [400, "verify_invalid"]);
  assert.deepEqual(fail(await call("POST", "/auth/verify/resend", { token: tok("W"), body: {} })), [429, "rate"]);
});

test("resend: bekleyen değişiklik varsa yeni adrese, pending_email döner; oturumsuz 401; SMTP yoksa 503 mail; brandcorner.co'da yok", async t => {
  quiet(t);
  const { db, call, env } = setup();
  const id = addUser(db, SMC, "simdi@ornek.test", 1, tok("P"));
  addToken(db, id, "sonra@ornek.test", tok("p"));
  const r = await call("POST", "/auth/verify/resend", { token: tok("P"), body: {} });
  assert.equal(r.status, 200);
  assert.equal(r.body.pending_email, "sonra@ornek.test");
  assert.deepEqual(vrows(db, id).map(v => v.email), ["sonra@ornek.test"]);
  assert.equal((await call("POST", "/auth/verify/resend", { body: {} })).status, 401);
  env.SMTP_PASS = "";
  assert.deepEqual(fail(await call("POST", "/auth/verify/resend", { token: tok("P"), body: {} })), [503, "mail"]);
  env.SMTP_PASS = "x";
  addUser(db, "brandcorner.co", "bc@ornek.test", 0, tok("C"));
  assert.equal((await call("POST", "/auth/verify/resend", { origin: BC, token: tok("C"), body: {} })).status, 404);
});

// ---- src/index.js ücretli uç kapısı ----

const PAID = ["/gen/linkedin", "/gen/instagram", "/gen/blog", "/gen/video", "/gen/refine", "/gen/tts", "/gen/seo", "/gen/aivideo", "/gen/bot", "/gen/bot/7/test"];
function workerSetup(db = freshDb(), extra = SMTP) {
  const env = { DB: d1(db), ALLOWED_HOSTS: HOSTS, ACCOUNTS_ENABLED: "1", GEN_SALT: "test-salt", ...extra };
  const hit = async (method, path, { token, body = {}, origin = APP } = {}) => {
    const headers = { origin, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body: method === "GET" ? undefined : JSON.stringify(body) }), env, { waitUntil() {} });
    let j = {};
    try { j = await res.json(); } catch {}
    return { status: res.status, body: j };
  };
  return { db, env, hit };
}
const gated = r => r.status === 403 && r.body.error === "email_unverified";

test("kapı: doğrulanmamış smc oturumu ücretli uçlarda 403 email_unverified (CORS başlığıyla)", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  const { db, hit, env } = workerSetup();
  addUser(db, SMC, "kapi@ornek.test", 0, tok("G"));
  for (const p of PAID) {
    if (p === "/gen/aivideo") env.AIVIDEO_ENABLED = "1";
    const r = await hit("POST", p, { token: tok("G"), body: { konu: "x" } });
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "email_unverified" }], p);
  }
  const res = await worker.fetch(new Request("https://forms.test/gen/linkedin", { method: "POST", headers: { origin: APP, authorization: `Bearer ${tok("G")}`, "content-type": "application/json" }, body: "{}" }), env, {});
  assert.equal(res.headers.get("access-control-allow-origin"), APP);
});

test("kapı: AI Video bayrağı kapalıyken doğrulanmamış oturum 403 değil 404 alır (uç sızmaz); açıkken 403", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  const { db, hit, env } = workerSetup(undefined, { ...SMTP, GEN_ENABLED: "1", ANTHROPIC_API_KEY: "k", TURNSTILE_SECRET: "t" });
  addUser(db, SMC, "kapi2@ornek.test", 0, tok("H"));
  for (const f of [undefined, "", "999"]) {
    env.AIVIDEO_ENABLED = f;
    const r = await hit("POST", "/gen/aivideo", { token: tok("H"), body: { mod: "plan" } });
    assert.deepEqual([r.status, r.body.error], [404, "not_found"], String(f));
  }
  env.AIVIDEO_ENABLED = "1";
  assert.ok(gated(await hit("POST", "/gen/aivideo", { token: tok("H"), body: { mod: "plan" } })));
  // bayrak kapalıyken öbür ücretli uçlar kapıda kalır
  env.AIVIDEO_ENABLED = "";
  assert.ok(gated(await hit("POST", "/gen/linkedin", { token: tok("H"), body: { konu: "x" } })));
});

test("kapı: doğrulanmış, oturumsuz, SEO kota sorgusu, GET ve ücretsiz uçlar geçer", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, SMC, "dogru@ornek.test", 1, tok("V"));
  addUser(db, SMC, "kapi@ornek.test", 0, tok("G"));
  for (const p of PAID) {
    assert.ok(!gated(await hit("POST", p, { token: tok("V") })), `doğrulanmış ${p}`);
    assert.ok(!gated(await hit("POST", p)), `oturumsuz ${p}`);
  }
  assert.ok(!gated(await hit("POST", "/gen/seo", { token: tok("G"), body: { check: true } })), "seo check");
  assert.ok(gated(await hit("POST", "/gen/seo", { token: tok("G"), body: { check: "true" } })), "seo check yalnız true");
  for (const [m, p] of [["GET", "/gen/quota"], ["GET", "/gen/bot"], ["POST", "/gen/event"], ["POST", "/gen/bot/7/test/x"], ["POST", "/bot/w/abc/mesaj"]])
    assert.ok(!gated(await hit(m, p, { token: tok("G") })), `${m} ${p}`);
  // Hesap uçları (Hesap sayfası, yeniden gönder) kapıda değil
  assert.equal((await hit("GET", "/auth/me", { token: tok("G") })).status, 200);
});

test("kapı: fazladan eğik çizgili bot yolları ve görsel arama/deneme görseli de kapıda; liste ve bot silme serbest", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, SMC, "kapi@ornek.test", 0, tok("G"));
  addUser(db, SMC, "dogru@ornek.test", 1, tok("V"));
  const kapili = [["POST", "/gen/bot/"], ["POST", "/gen/bot//"], ["POST", "/gen/bot/7/test/"], ["POST", "/gen/bot//7/test"], ["POST", "/gen/bot//7/test//"],
    ["GET", "/gen/stock?q=kahve&orientation=portrait&page=1"], ["POST", "/gen/stock/use"]];
  for (const [m, p] of kapili) {
    const r = await hit(m, p, { token: tok("G"), body: { id: 1 } });
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "email_unverified" }], `${m} ${p}`);
    assert.ok(!gated(await hit(m, p, { token: tok("V"), body: { id: 1 } })), `doğrulanmış ${m} ${p}`);
    assert.ok(!gated(await hit(m, p, { body: { id: 1 } })), `oturumsuz ${m} ${p}`);
  }
  for (const [m, p] of [["GET", "/gen/bot/"], ["GET", "/gen/bot//7/test"], ["POST", "/gen/bot/7/sil"], ["GET", "/gen/tts/sesler"], ["POST", "/gen/stock"]])
    assert.ok(!gated(await hit(m, p, { token: tok("G") })), `${m} ${p}`);
});

test("kapı: brandcorner.co oturumu ve 0023 uygulanmamış veritabanı kapıdan etkilenmez", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, "brandcorner.co", "bc@ornek.test", 0, tok("C"));
  assert.ok(!gated(await hit("POST", "/gen/linkedin", { token: tok("C"), origin: BC })));
  const eski = workerSetup(freshDb({ verify: false }));
  addUser(eski.db, SMC, "eski@ornek.test", null, tok("E"));
  assert.ok(!gated(await eski.hit("POST", "/gen/linkedin", { token: tok("E") })));
});

// Bot ayarı (güncelleme, web anahtarı, IG kanalı) ve A14 blog otomatiği: değer üreten/yapılandıran uçlar kapıda; durdurma,
// kaldırma, atlama, önizleme, silme ve okumalar serbest (kullanıcı otomatiği her zaman durdurabilir)
const BOT_KAPI = [["POST", "/gen/bot/7"], ["POST", "/gen/bot/7/"], ["PUT", "/gen/bot/7"], ["POST", "/gen/bot/7/anahtar"], ["POST", "/gen/bot//7/anahtar/"], ["POST", "/gen/bot/7/kanal/ig"]];
const CMS_KAPI = ["/app/cms/probe", "/app/cms/connect", "/app/cms/7/settings", "/app/cms/7/run", "/app/cms/7/resume", "/app/cms/7/run/",
  "/app/cmsposts/7/retry", "/app/cmsposts/7/now", "/app/cmsposts/7/edit", "/app/cmsposts/7/reschedule", "/app/cmsoauth/start", "/app/cmsoauth/finish"].map(p => ["POST", p]);
const SERBEST = [["GET", "/gen/bot/7"], ["POST", "/gen/bot/7/sil"], ["GET", "/gen/bot/7/konusmalar"], ["POST", "/gen/bot/7/konusma/3/devir"], ["POST", "/gen/bot/7/konusma/3/sil"],
  ["POST", "/gen/bot/7/lead/4/sil"], ["GET", "/gen/bot/7/kanal/ig"], ["GET", "/app/cms"], ["GET", "/app/cmsposts"], ["POST", "/app/cms/7/pause"], ["POST", "/app/cms/7/disconnect"],
  ["POST", "/app/cms/7/pause/"], ["POST", "/app/cmsposts/7/skip"], ["POST", "/app/cmsposts/7/view"], ["POST", "/app/profile"], ["GET", "/app/posts"]];

test("kapı: bot ayarı ve blog otomatiği uçları doğrulanmamış smc oturumuna 403; durdur/kaldır/atla/sil serbest; doğrulanmış ve oturumsuz geçer", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, SMC, "kapi@ornek.test", 0, tok("G"));
  addUser(db, SMC, "dogru@ornek.test", 1, tok("V"));
  for (const [m, p] of [...BOT_KAPI, ...CMS_KAPI]) {
    const r = await hit(m, p, { token: tok("G"), body: { id: 1 } });
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "email_unverified" }], `${m} ${p}`);
    assert.ok(!gated(await hit(m, p, { token: tok("V"), body: { id: 1 } })), `doğrulanmış ${m} ${p}`);
    assert.ok(!gated(await hit(m, p, { body: { id: 1 } })), `oturumsuz ${m} ${p}`);
  }
  for (const [m, p] of SERBEST) assert.ok(!gated(await hit(m, p, { token: tok("G"), body: {} })), `serbest ${m} ${p}`);
});

// Faz 13 Rakip Radarı: ekleme/düzenleme/tarama/kayıt ekleme/beğeni kapıda; okuma (GET ?ozet=1 dahil) ve iki silme serbest
const RADAR_KAPI = ["/app/radar/add", "/app/radar/7/edit", "/app/radar/7/run", "/app/radar/7/run/", "/app/radarkayit/add", "/app/radarkayit/7/like", "/app/radartakip/add", "/app/radartakip/7/edit"].map(p => ["POST", p]);
const RADAR_SERBEST = [["GET", "/app/radar"], ["GET", "/app/radar?ozet=1"], ["POST", "/app/radar/7/delete"], ["POST", "/app/radarkayit/7/delete"], ["POST", "/app/radartakip/7/delete"]];
test("kapı: rakip radarı yazan uçları doğrulanmamış smc oturumuna 403; okuma ve silme serbest; doğrulanmış ve oturumsuz geçer", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, SMC, "kapi@ornek.test", 0, tok("G"));
  addUser(db, SMC, "dogru@ornek.test", 1, tok("V"));
  for (const [m, p] of RADAR_KAPI) {
    const r = await hit(m, p, { token: tok("G"), body: {} });
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "email_unverified" }], `${m} ${p}`);
    assert.ok(!gated(await hit(m, p, { token: tok("V"), body: {} })), `doğrulanmış ${m} ${p}`);
    assert.ok(!gated(await hit(m, p, { body: {} })), `oturumsuz ${m} ${p}`);
  }
  for (const [m, p] of RADAR_SERBEST) assert.ok(!gated(await hit(m, p, { token: tok("G"), body: m === "POST" ? {} : undefined })), `serbest ${m} ${p}`);
});

test("kapı: blog otomatiği ve bot ayarı brandcorner.co oturumunu etkilemez; SMTP yoksa kapı açık (kilitlenme yok)", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {});
  t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, "brandcorner.co", "bc@ornek.test", 0, tok("C"));
  for (const [m, p] of [...BOT_KAPI, ...CMS_KAPI, ["POST", "/gen/linkedin"]]) assert.ok(!gated(await hit(m, p, { token: tok("C"), origin: BC, body: {} })), `brandcorner.co ${m} ${p}`);
  const smtpsiz = workerSetup(freshDb(), {});
  addUser(smtpsiz.db, SMC, "kapi@ornek.test", 0, tok("G"));
  for (const [m, p] of [...BOT_KAPI, ...CMS_KAPI, ...PAID.map(p => ["POST", p])]) assert.ok(!gated(await smtpsiz.hit(m, p, { token: tok("G"), body: {} })), `SMTP yok ${m} ${p}`);
});

test("emailUnverified: yalnız smc oturumu ve email_verified 0 ise true; SMTP yoksa false", async () => {
  const db = freshDb();
  addUser(db, SMC, "a@ornek.test", 0, tok("a"));
  addUser(db, SMC, "b@ornek.test", 1, tok("b"));
  addUser(db, "brandcorner.co", "c@ornek.test", 0, tok("c"));
  const env = { DB: d1(db), ACCOUNTS_ENABLED: "1", ...SMTP };
  const req = t => new Request("https://forms.test/gen/linkedin", { method: "POST", headers: t ? { authorization: `Bearer ${t}` } : {} });
  assert.equal(await emailUnverified(env, req(tok("a")), APP), true);
  assert.equal(await emailUnverified(env, req(tok("b")), APP), false);
  assert.equal(await emailUnverified(env, req(), APP), false);
  assert.equal(await emailUnverified(env, req(tok("z")), APP), false);
  assert.equal(await emailUnverified(env, req(tok("c")), BC), false);
  assert.equal(await emailUnverified(env, req(tok("c")), APP), false);
  assert.equal(await emailUnverified(env, req(tok("a")), null), false);
  assert.equal(await emailUnverified({ ...env, SMTP_PASS: "" }, req(tok("a")), APP), false);
  assert.equal(await emailUnverified({ DB: env.DB, ACCOUNTS_ENABLED: "1" }, req(tok("a")), APP), false);
});

test("kapı: bot kapatma (aktif:false, yalnız surum/web görünümü) serbest; açma, başka alan ve öbür bot uçları 403", async t => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("ağ yok"); });
  t.mock.method(console, "log", () => {}); t.mock.method(console, "error", () => {});
  const { db, hit } = workerSetup();
  addUser(db, SMC, "kapi@ornek.test", 0, tok("G"));
  const serbest = [["POST", "/gen/bot/7/kanal/ig", { aktif: false }], ["POST", "/gen/bot//7/kanal/ig/", { aktif: false }], ["POST", "/gen/bot/7", { surum: 3, aktif: false }],
    ["POST", "/gen/bot/7", { surum: 3, web: { aktif: false, alanlar: ["a.com"], gorunum: {} } }], ["PUT", "/gen/bot/7/", { surum: 3, aktif: false, web: { aktif: false } }]];
  for (const [m, p, b] of serbest) assert.ok(!gated(await hit(m, p, { token: tok("G"), body: b })), `serbest ${m} ${p} ${JSON.stringify(b)}`);
  const kapili = [["POST", "/gen/bot/7/kanal/ig", { aktif: true }], ["POST", "/gen/bot/7/kanal/ig", { aktif: "false" }], ["POST", "/gen/bot/7/kanal/ig", {}],
    ["POST", "/gen/bot/7", { surum: 3 }], ["POST", "/gen/bot/7", { surum: 3, aktif: true }], ["POST", "/gen/bot/7", { surum: 3, aktif: false, ad: "x" }],
    ["POST", "/gen/bot/7", { surum: 3, web: { aktif: true } }], ["POST", "/gen/bot/7", { surum: 3, web: { aktif: false, anahtar: 1 } }], ["POST", "/gen/bot/7", [false]],
    ["POST", "/gen/bot", { aktif: false }], ["POST", "/gen/bot/7/anahtar", { aktif: false }], ["POST", "/gen/bot/7/test", { aktif: false }]];
  for (const [m, p, b] of kapili) assert.ok(gated(await hit(m, p, { token: tok("G"), body: b })), `kapılı ${m} ${p} ${JSON.stringify(b)}`);
});
