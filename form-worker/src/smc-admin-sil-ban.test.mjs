// node --test src/smc-admin-sil-ban.test.mjs — 01.12 app.socialmediacorner.co yönetimi: hesap silme (POST /app/admin/:id/delete),
// IP yasağı (POST /app/admin/:id/ipban, /ipban-sil; src/index.js kapısı 403 banned), doğrulama e-postasını yeniden gönderme
// (POST /app/admin/:id/verify-resend) ve mail_log (migrations/0024_ipban_maillog.sql); kullanıcı listesinde email_verified + last_mail.
// SMTP: sahte soket (globalThis.__smtp ile RCPT yanıtı seçilir); D1 yerine node:sqlite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=(...a)=>globalThis.__connect(...a)", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

// Sahte SMTP sunucusu: her komuta sıradaki yanıt; globalThis.__smtp.rcpt RCPT yanıtı (ret testinde 550), sent alıcı listesi
globalThis.__smtp = { rcpt: "250 ok", sent: [] };
globalThis.__connect = () => {
  const enc = new TextEncoder(), dec = new TextDecoder();
  let push, data = false, rcpt = null;
  const readable = new ReadableStream({ start(c) { push = s => c.enqueue(enc.encode(s + "\r\n")); push("220 hazir"); } });
  const writable = new WritableStream({
    write(chunk) {
      const s = dec.decode(chunk);
      if (data) { if (s.endsWith("\r\n.\r\n")) { data = false; globalThis.__smtp.sent.push(rcpt); push("250 kuyrukta"); } return; }
      const cmd = s.slice(0, 4).toUpperCase();
      if (cmd === "EHLO") push("250 merhaba");
      else if (cmd === "AUTH") { globalThis.__smtp.auth = s.trim(); push(globalThis.__smtp.authRes || "235 tamam"); }
      else if (cmd === "MAIL") push("250 ok");
      else if (cmd === "RCPT") { rcpt = s.slice(9, -3); push(globalThis.__smtp.rcpt.replace("{to}", rcpt)); }
      else if (cmd === "DATA") { data = true; push("354 gönder"); }
      else if (cmd === "QUIT") push("221 güle güle");
    },
  });
  return { readable, writable, close: async () => {} };
};

const { platform } = await import("./platform.js");
const worker = (await import("./index.js")).default;
const { APP_ROUTES } = await import("./sites.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify"];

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
const SMTP = { SMTP_USER: "gonderen@ornek.test", SMTP_PASS: "x" };
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const j = x => JSON.parse(JSON.stringify(x));

// smc: yönetici 1 (A), doğrulanmış üye 2 (M), doğrulanmamış üye 3 (U), ikinci yönetici 4 (Y); brandcorner.co: yönetici 5 (B), üye 6
function freshDb({ ban = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const n of [...BASE, ...(ban ? ["0024_ipban_maillog"] : [])]) db.exec(read(`../migrations/${n}.sql`));
  const u = (site, email, verified, t) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, email_verified) VALUES (?, ?, 'Ad', 'brand', 'x', ?)").run(site, email, verified).lastInsertRowid);
    if (t) db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
    return id;
  };
  u(SMC, "yonetici@ornek.test", 1, tok("A"));
  u(SMC, "uye@ornek.test", 1, tok("M"));
  u(SMC, "dogrulanmamis@ornek.test", 0, tok("U"));
  u(SMC, "yonetici2@ornek.test", 1, tok("Y"));
  u("brandcorner.co", "bcyonetici@ornek.test", 1, tok("B"));
  u("brandcorner.co", "bcuye@ornek.test", 1);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (4, 'admin'), (5, 'admin')").run();
  return db;
}

function setup(db = freshDb(), extra = SMTP) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: HOSTS, GEN_SALT: "test-salt", ...extra };
  const call = async (method, path, { token = tok("A"), body = {}, origin = APP, ip = "10.0.0.1" } = {}) => {
    const headers = { "cf-connecting-ip": ip, "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: method === "GET" ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  // index.js üzerinden (yasak kapısı burada)
  const hit = async (method, path, { token, body = {}, origin = APP, ip = "10.0.0.9" } = {}) => {
    const headers = { origin, "content-type": "application/json", "cf-connecting-ip": ip };
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body: method === "GET" ? undefined : JSON.stringify(body) }), env, { waitUntil() {} });
    let b = {};
    try { b = await res.json(); } catch {}
    return { status: res.status, body: b };
  };
  return { db, env, call, hit };
}
const fail = r => [r.status, r.body.error];

test("01.12: yeni uçlar smc'de açık (platform SMC_EXTRA), brandcorner.co'da 404", async () => {
  const { call } = setup();
  for (const p of ["/app/admin/999/delete", "/app/admin/999/verify-resend", "/app/admin/999/ipban", "/app/admin/999/ipban-sil"]) {
    assert.deepEqual(fail(await call("POST", p)), [404, "not_found"], p); // uç var, kullanıcı yok
    assert.deepEqual(fail(await call("POST", p, { token: tok("B"), origin: BC })), [404, "not_found"], p);
  }
  assert.ok(!APP_ROUTES.includes("POST /app/admin/:id/delete")); // sites.js değişmedi
});

test("hesap silme: yönetici olmayana 404, kendi 400 self, yönetici 400 admin, başka site/yok 404; başarıda bütün satırlar + perm_log", async () => {
  const { db, call } = setup();
  assert.deepEqual(fail(await call("POST", "/app/admin/3/delete", { token: tok("M") })), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/1/delete")), [400, "self"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/4/delete")), [400, "admin"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/6/delete")), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/999/delete")), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/6/delete", { token: tok("B"), origin: BC })), [404, "not_found"]); // brandcorner'da uç yok
  db.prepare("INSERT INTO mail_log (user_id, kind, ok) VALUES (3, 'verify', 1), (2, 'verify', 1)").run();
  const r = await call("POST", "/app/admin/3/delete");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.id, 3);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM users WHERE id = 3").get().n, 0);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM sessions WHERE user_id = 3").get().n, 0);
  assert.deepEqual(j(db.prepare("SELECT user_id FROM mail_log").all()), [{ user_id: 2 }]);
  assert.deepEqual(j(db.prepare("SELECT actor_id, user_id, perm, granted FROM perm_log").all()), [{ actor_id: 1, user_id: 1, perm: "user_delete:3", granted: 1 }]);
  assert.deepEqual(fail(await call("POST", "/app/admin/3/delete")), [404, "not_found"]);
  // silinen oturum artık çalışmaz
  assert.equal((await call("GET", "/auth/me", { token: tok("U") })).status, 401);
  // silen yönetici sonra kendi hesabını silse de user_delete satırı kalır (perm_log istisnası)
  assert.ok(read("./platform.js").includes("user_delete:"));
});

test("doğrulama e-postası: doğrulanmışa already, doğrulanmamışa gönderilir + mail_log ok; SMTP reddi 502 mail_failed (adres gizli) + mail_log hata; SMTP yoksa 503", async () => {
  const { db, call, env } = setup();
  globalThis.__smtp = { rcpt: "250 ok", sent: [] };
  assert.deepEqual((await call("POST", "/app/admin/2/verify-resend")).body, { ok: true, already: true });
  const r = await call("POST", "/app/admin/3/verify-resend");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, sent: true });
  assert.deepEqual(globalThis.__smtp.sent, ["dogrulanmamis@ornek.test"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM email_verifications WHERE user_id = 3").get().n, 1);
  assert.deepEqual(j(db.prepare("SELECT user_id, kind, ok, error FROM mail_log").all()), [{ user_id: 3, kind: "verify", ok: 1, error: null }]);
  // yönetici gönderimi kullanıcının saatlik sınırına takılmaz (verifySlot yazılmaz)
  for (let i = 0; i < 4; i++) assert.equal((await call("POST", "/app/admin/3/verify-resend")).status, 200);
  assert.equal(globalThis.__smtp.sent.length, 5);
  globalThis.__smtp.rcpt = "550 5.1.1 <{to}> mailbox unavailable";
  const f = await call("POST", "/app/admin/3/verify-resend");
  assert.deepEqual(fail(f), [502, "mail_failed"]);
  assert.match(f.body.detail, /smtp RCPT: 550/);
  assert.ok(!f.body.detail.includes("dogrulanmamis@"), f.body.detail);
  const last = db.prepare("SELECT ok, error FROM mail_log ORDER BY id DESC LIMIT 1").get();
  assert.equal(last.ok, 0);
  assert.match(last.error, /550/);
  assert.ok(!last.error.includes("dogrulanmamis@"), last.error);
  // kullanıcı listesinde son doğrulama e-postası ve email_verified
  const l = await call("GET", "/app/admin/users");
  assert.equal(l.status, 200, JSON.stringify(l.body));
  const by = Object.fromEntries(l.body.users.map(u => [u.id, u]));
  assert.equal(by[3].email_verified, false);
  assert.equal(by[2].email_verified, true);
  assert.deepEqual([by[3].last_mail.ok, typeof by[3].last_mail.at, /550/.test(by[3].last_mail.error)], [false, "string", true]);
  assert.ok(!("last_mail" in by[2]));
  // başka site / yok 404, yönetici olmayana 404, SMTP yoksa 503 mail
  assert.deepEqual(fail(await call("POST", "/app/admin/6/verify-resend")), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/3/verify-resend", { token: tok("M") })), [404, "not_found"]);
  delete env.SMTP_PASS;
  assert.deepEqual(fail(await call("POST", "/app/admin/3/verify-resend")), [503, "mail"]);
  globalThis.__smtp.rcpt = "250 ok";
});

test("doğrulama e-postası: bekleyen adres değişikliği varsa yeni adrese gider (pending_email)", async () => {
  const { db, call } = setup();
  globalThis.__smtp = { rcpt: "250 ok", sent: [] };
  db.prepare("INSERT INTO email_verifications (token_hash, user_id, email, expires_at) VALUES ('x', 2, 'yeni@ornek.test', datetime('now', '+24 hours'))").run();
  const r = await call("POST", "/app/admin/2/verify-resend");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body, { ok: true, sent: true, pending_email: true });
  assert.deepEqual(globalThis.__smtp.sent, ["yeni@ornek.test"]);
});

test("mail_log tablosu yokken (0024 öncesi) gönderim yine çalışır; liste last_mail'siz", async () => {
  const { call } = setup(freshDb({ ban: false }));
  globalThis.__smtp = { rcpt: "250 ok", sent: [] };
  assert.deepEqual((await call("POST", "/app/admin/3/verify-resend")).body, { ok: true, sent: true });
  const l = await call("GET", "/app/admin/users");
  assert.equal(l.status, 200, JSON.stringify(l.body));
  assert.ok(l.body.users.every(u => !("last_mail" in u)));
  assert.deepEqual(fail(await call("POST", "/app/admin/3/ipban", { body: { ip: "203.0.113.5" } })), [503, "not_ready"]);
  // kapı tablo yokken kimseyi durdurmaz
  const { hit } = setup(freshDb({ ban: false }));
  assert.notEqual((await hit("POST", "/auth/login", { ip: "203.0.113.5", body: { email: "x@ornek.test", password: "yanlis-parola" } })).body.error, "banned");
});

test("IP yasağı: IP kayıt formundan bulunur; no_ip, bad_ip, self_ip; kapı /auth /app /gen keser, /app/admin ve brandcorner açık; kaldırma", async () => {
  const { db, call, hit } = setup();
  assert.deepEqual(fail(await call("POST", "/app/admin/3/ipban", { token: tok("M") })), [404, "not_found"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/3/ipban")), [400, "no_ip"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/3/ipban", { body: { ip: "abc" } })), [400, "bad_ip"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/3/ipban", { body: { ip: "300.1.1.1" } })), [400, "bad_ip"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/3/ipban", { body: { ip: "10.0.0.1" } })), [400, "self_ip"]);
  assert.deepEqual(fail(await call("POST", "/app/admin/6/ipban", { body: { ip: "203.0.113.5" } })), [404, "not_found"]);
  db.prepare("INSERT INTO submissions (site, page, fields, ip, ua, emailed) VALUES (?, '/kayit', ?, ?, 'x', 0)")
    .run(SMC, JSON.stringify([["Ad", "Ad"], ["E-posta", "dogrulanmamis@ornek.test"]]), "203.0.113.7");
  const r = await call("POST", "/app/admin/3/ipban", { body: { reason: "  spam  " } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.ban.ip, r.body.ban.reason, r.body.ban.user_id, r.body.ban.email, r.body.ban.actor_email],
    ["203.0.113.7", "spam", 3, "dogrulanmamis@ornek.test", "yonetici@ornek.test"]);
  // ikinci kez: tek satır, tek perm_log
  assert.equal((await call("POST", "/app/admin/3/ipban")).status, 200);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM ip_bans").get().n, 1);
  assert.deepEqual(j(db.prepare("SELECT actor_id, user_id, perm FROM perm_log").all()), [{ actor_id: 1, user_id: 1, perm: "ip_ban:203.0.113.7" }]);
  // kapı
  const banned = { ip: "203.0.113.7" };
  for (const [m, p] of [["POST", "/auth/login"], ["POST", "/auth/register"], ["GET", "/auth/me"], ["GET", "/app/drafts"], ["POST", "/gen/linkedin"]])
    assert.deepEqual(fail(await hit(m, p, banned)), [403, "banned"], p);
  assert.notEqual((await hit("GET", "/app/admin", { ...banned, token: tok("A") })).body.error, "banned");
  assert.notEqual((await hit("POST", "/auth/login", { ...banned, origin: BC, body: {} })).body.error, "banned");
  assert.notEqual((await hit("POST", "/auth/login", { ip: "203.0.113.8", body: {} })).body.error, "banned");
  // özet listesi
  const o = await call("GET", "/app/admin");
  assert.equal(o.status, 200, JSON.stringify(o.body));
  assert.deepEqual(o.body.ip_bans.map(b => [b.ip, b.email, b.actor_email, b.reason]), [["203.0.113.7", "dogrulanmamis@ornek.test", "yonetici@ornek.test", "spam"]]);
  assert.ok(!("ip_bans" in (await call("GET", "/app/admin", { token: tok("B"), origin: BC })).body));
  // kaldırma
  const id = o.body.ip_bans[0].id;
  assert.deepEqual(fail(await call("POST", `/app/admin/${id}/ipban-sil`, { token: tok("M") })), [404, "not_found"]);
  assert.equal((await call("POST", `/app/admin/${id}/ipban-sil`)).status, 200);
  assert.deepEqual(fail(await call("POST", `/app/admin/${id}/ipban-sil`)), [404, "not_found"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM ip_bans").get().n, 0);
  assert.equal(db.prepare("SELECT granted FROM perm_log WHERE perm = 'ip_unban:203.0.113.7'").get().granted, 0);
  assert.notEqual((await hit("POST", "/auth/login", { ...banned, body: {} })).body.error, "banned");
});

test("IP yasağı: kayıt formu yoksa giriş denemesinden (auth_attempts) IP; IPv6 tam biçime çevrilir; hesap silinince yasak kalır", async () => {
  const { db, call } = setup();
  db.prepare("INSERT INTO auth_attempts (ip, email, kind, ok) VALUES ('198.51.100.4', 'dogrulanmamis@ornek.test', 'login', 0)").run();
  const r = await call("POST", "/app/admin/3/ipban");
  assert.deepEqual([r.status, r.body.ban?.ip], [200, "198.51.100.4"]);
  const v6 = await call("POST", "/app/admin/2/ipban", { body: { ip: "2001:db8::1" } });
  assert.equal(v6.status, 200, JSON.stringify(v6.body));
  assert.equal(v6.body.ban.ip, "2001:0db8:0000:0000:0000:0000:0000:0001");
  assert.equal((await call("POST", "/app/admin/3/delete")).status, 200);
  const o = await call("GET", "/app/admin");
  assert.deepEqual(o.body.ip_bans.map(b => [b.ip, b.user_id, b.email]),
    [["2001:0db8:0000:0000:0000:0000:0000:0001", 2, "uye@ornek.test"], ["198.51.100.4", 3, null]]);
});

test("arayüz: admin.html a18/a20 + IP yasakları bölümü; smc-admin.js yeni uçları çağırır, veri textContent ile", () => {
  const site = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
  const html = readFileSync(new URL("hesap/admin.html", site), "utf8"), js = readFileSync(new URL("assets/smc-admin.js", site), "utf8");
  assert.match(html, /smc-admin\.css\?v=(?:a|f)\d+[a-z]?"/);
  assert.match(html, /smc-admin\.js\?v=a\d+"/);
  assert.match(html, /<h2>IP yasakları<\/h2><div id="ad-ipban"><\/div>/);
  for (const p of ["/verify-resend", "/ipban'", "/ipban-sil", "/delete'"]) assert.ok(js.includes(p), p);
  assert.ok(!/innerHTML/.test(js));
});

test("SMTP: uygulama şifresi boşluklu girilmişse boşluksuz gönderilir (Gmail 535 BadCredentials önlemi)", async () => {
  const { call, env } = setup();
  env.SMTP_USER = " gonderen@ornek.test "; env.SMTP_PASS = "abcd efgh ijkl mnop";
  globalThis.__smtp = { rcpt: "250 ok", sent: [] };
  const r = await call("POST", "/app/admin/3/verify-resend");
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(globalThis.__smtp.auth, "AUTH PLAIN " + Buffer.from("\0gonderen@ornek.test\0abcdefghijklmnop").toString("base64"));
});

test("SMTP: AUTH reddinde hataya şifrenin kendisi değil uzunluğu + SHA-256 izi yazılır (secret karşılaştırması)", async () => {
  const { call, env } = setup();
  env.SMTP_USER = "gonderen@ornek.test"; env.SMTP_PASS = "abcd efgh ijkl mnop";
  globalThis.__smtp = { rcpt: "250 ok", sent: [], authRes: "535-5.7.8 Username and Password not accepted.\r\n535 5.7.8 BadCredentials - gsmtp" };
  const r = await call("POST", "/app/admin/3/verify-resend");
  globalThis.__smtp = { rcpt: "250 ok", sent: [] };
  assert.equal(r.status, 502, JSON.stringify(r.body));
  const iz = createHash("sha256").update("abcdefghijklmnop").digest("hex").slice(0, 6);
  const metin = JSON.stringify(r.body);
  assert.ok(metin.includes(`smtp AUTH [hesap ornek.test alan adı, adı 8 harf; şifre 16 harf, iz ${iz}]: 535`), metin);
  assert.ok(!metin.includes("abcdefghijklmnop") && !metin.includes(Buffer.from("\0gonderen@ornek.test\0abcdefghijklmnop").toString("base64")));
});

test("yan menü: her app sayfasında Otomasyon/Automate grubunda Chatbot bağlantısı var (hesap sayfaları dahil)", () => {
  const site = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
  const sayfalar = ["index", "instagram-aciklama-uretici", "reels-kanca-uretici", "video", "ai-video", "gorsel", "blog", "blog-otomatik", "seo-analizi", "yayin-kuyrugu", "chatbot", "rakip-radari", "hesap/admin", "hesap/ayarlar", "hesap/baglantilar", "hesap/gecmis", "hesap/kurulum",
    "en/index", "en/instagram-caption-generator", "en/reels-hook-generator", "en/video", "en/ai-video", "en/visual", "en/blog", "en/blog-autopilot", "en/seo-analysis", "en/publish-queue", "en/chatbot", "en/competitor-radar", "en/hesap/settings", "en/hesap/connections", "en/hesap/history", "en/hesap/setup"];
  for (const s of sayfalar) {
    const html = readFileSync(new URL(s + ".html", site), "utf8");
    const grup = html.match(/<p class="st-grup-ad"[^>]*>(Otomasyon|Automate)<\/p>[\s\S]*?<\/div>/);
    assert.ok(grup, s + ": Otomasyon grubu yok");
    assert.match(grup[0], s.startsWith("en/") ? /href="\/en\/chatbot"/ : /href="\/chatbot"/, s + ": Chatbot bağlantısı yok");
  }
});

// 05.12 panel yenilemesi: yan menü 31 sayfada (09.12 Faz 13: Rakip Radarı ile 33) elle yazılı aynı blok. 08.12 fazlalık temizliği: "Çalışma alanı" grubu (Genel bakış + İçerik geçmişi) menü başına geldi,
// SEO analizi Oluştur'a geçti, Hesap grubu ve teklif kartı kalktı (Ayarlar, Yönetim ve Teklif al kullanıcı menüsünde). Biri kayarsa (grup sırası, etiket dili,
// bağlantı sırası, etkin sayfa işareti) burada kırmızıya döner. 09.12: IG açıklaması, Reels kancası ve SEO analizi Oluştur'un sonunda katlanır
// "Diğer araçlar / More tools" (<details class="st-diger">) içinde; yalnız bu üç araç sayfasında açık gelir.
// 14.12 AI Video F5: Oluştur'da Kısa video'nun hemen ardından AI Video (/ai-video, /en/ai-video; 35 sayfa); bağlantı bayrak bilinene dek
// hidden gelir (kendi sayfasında görünür + etkin), ayrıntısı smc-aivideo-on.test.mjs'te.
// 21.12 E1a: Oluştur'da AI Video'nun ardından Editör (/editor, /en/editor; 39 sayfa), aynı hidden deseni (data-editor); ayrıntı smc-editor-e1a-istemci.test.mjs.
// 21.12 K2: Marka'da Bağlı hesaplar'ın ardından Kütüphane (/kutuphane, /en/library; 37 sayfa), aynı hidden deseni; ayrıntı smc-kutuphane-on.test.mjs.
// 21.12 E1 (UX-PLAN): menüde tek Editör; AI Video bağlantısı (data-aivideo) kalktı, Editör Kısa video'nun ardında. ai-video sayfalarında etkin öğe
// Editör (/editor, /en/editor; hak-cip.js edLink yalnız aivideo açıkken href'i /ai-video yapar); ayrıntı smc-aivideo-on + smc-editor-e1a-istemci.
test("yan menü: 39 sayfada aynı dört grup (Çalışma alanı başta), aynı sırada aynı bağlantılar, Diğer araçlar katlanır, en çok bir etkin sayfa, teklif kartı yok", () => {
  const site = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
  const TR = ["genel-bakis", "index", "instagram-aciklama-uretici", "reels-kanca-uretici", "video", "ai-video", "gorsel", "blog", "blog-otomatik", "seo-analizi", "yayin-kuyrugu", "chatbot", "rakip-radari", "kutuphane", "editor", "hesap/admin", "hesap/ayarlar", "hesap/baglantilar", "hesap/gecmis", "hesap/kurulum"];
  const EN = ["en/overview", "en/index", "en/instagram-caption-generator", "en/reels-hook-generator", "en/video", "en/ai-video", "en/visual", "en/blog", "en/blog-autopilot", "en/seo-analysis", "en/publish-queue", "en/chatbot", "en/competitor-radar", "en/library", "en/editor", "en/hesap/settings", "en/hesap/connections", "en/hesap/history", "en/hesap/setup"];
  assert.equal(TR.length + EN.length, 39);
  // Ayarlar ve Yönetim kullanıcı menüsünde: bu sayfalarda yan menüde etkin öğe olmaz.
  const MENUDE = new Set(["hesap/admin", "hesap/ayarlar", "en/hesap/settings"]);
  const ANAHTAR = ["calisma", "olustur", "otomasyon", "marka"];
  const BEKLENEN = {
    tr: {
      ad: ["Çalışma alanı", "Oluştur", "Otomasyon", "Marka"],
      href: [["/genel-bakis", "/hesap/gecmis"], ["/", "/video", "/editor", "/gorsel", "/blog", "/instagram-aciklama-uretici", "/reels-kanca-uretici", "/seo-analizi"], ["/blog-otomatik", "/yayin-kuyrugu", "/chatbot", "/rakip-radari"], ["/hesap/kurulum", "/hesap/baglantilar", "/kutuphane"]],
      menu: "Ana menü",
      diger: "Diğer araçlar",
    },
    en: {
      ad: ["Workspace", "Create", "Automate", "Brand"],
      href: [["/en/overview", "/en/hesap/history"], ["/en/", "/en/video", "/en/editor", "/en/visual", "/en/blog", "/en/instagram-caption-generator", "/en/reels-hook-generator", "/en/seo-analysis"], ["/en/blog-autopilot", "/en/publish-queue", "/en/chatbot", "/en/competitor-radar"], ["/en/hesap/setup", "/en/hesap/connections", "/en/library"]],
      menu: "Main menu",
      diger: "More tools",
    },
  };
  const GRUP = /<div class="st-grup" data-grup="([a-z]+)" role="group" aria-labelledby="([^"]+)"><p class="st-grup-ad" id="([^"]+)">([^<]*)<\/p>([^\n]*)/g;
  // E1: ai-video sayfasında menüdeki etkin öğe Editör (statik href /editor; istemci aivideo açıkken /ai-video yapar).
  const kendiYolu = (s) => (s === "index" ? "/" : s === "en/index" ? "/en/" : s === "ai-video" ? "/editor" : s === "en/ai-video" ? "/en/editor" : "/" + s);
  for (const s of [...TR, ...EN]) {
    const b = BEKLENEN[s.startsWith("en/") ? "en" : "tr"];
    const html = readFileSync(new URL(s + ".html", site), "utf8");
    assert.equal(html.split('<nav class="st-rail ck-yan"').length - 1, 1, s + ": tek yan menü olmalı");
    const bas = html.indexOf('<nav class="st-rail ck-yan"'), son = html.indexOf("</nav>", bas);
    assert.ok(son > bas, s + ": yan menü kapanmıyor");
    const ray = html.slice(bas, son);
    assert.ok(ray.startsWith('<nav class="st-rail ck-yan" id="st-rail" aria-label="' + b.menu + '">'), s + ": menü etiketi sayfa dilinde değil");

    // Çalışma alanı grubu menü başlığının hemen ardından gelir (ilk grup).
    const ilk = ray.slice(ray.indexOf("</div>", ray.indexOf('<div class="st-rail-bas">')) + 6);
    assert.match(ilk, /^\s*<div class="st-grup" data-grup="calisma"/, s + ": Çalışma alanı grubu menü başlığının hemen ardından gelmiyor");
    const gruplar = [...ray.matchAll(GRUP)];
    assert.deepEqual(gruplar.map((m) => m[1]), ANAHTAR, s + ": grup anahtarları ya da sırası");
    assert.deepEqual(gruplar.map((m) => m[4]), b.ad, s + ": grup adları sayfa dilinde ve sırada değil");
    let etkin = [];
    gruplar.forEach((m, i) => {
      assert.equal(m[2], m[3], s + ": " + m[1] + " grubunun aria-labelledby değeri başlığın id'si değil");
      assert.equal(m[3], "ray-g-" + m[1], s + ": " + m[1] + " grup başlığı id'si");
      const baglar = m[5].match(/<a [^>]*>/g) || [];
      assert.ok(baglar.every((a) => a.startsWith('<a class="st-link" href="')), s + ": " + m[1] + " grubunda st-link olmayan bağlantı");
      assert.deepEqual(baglar.map((a) => a.match(/href="([^"]*)"/)[1]), b.href[i], s + ": " + m[1] + " grubunun bağlantıları ya da sırası");
      etkin = etkin.concat(baglar.filter((a) => a.includes('aria-current="page"')).map((a) => a.match(/href="([^"]*)"/)[1]));
    });
    // Grupların dışında st-link yok; etkin işaret de yalnız gruplardaki tek bağlantıda.
    assert.equal(ray.split('class="st-link"').length - 1, b.href.flat().length, s + ": yan menüde beklenmeyen st-link");
    const beklenenEtkin = MENUDE.has(s) ? [] : [kendiYolu(s)];
    assert.equal(ray.split('aria-current="page"').length - 1, beklenenEtkin.length, s + ": yan menüdeki etkin sayfa sayısı");
    assert.deepEqual(etkin, beklenenEtkin, s + ": etkin bağlantı sayfanın kendi yolu değil");
    // Diğer araçlar: Oluştur'un son öğesi, içinde son üç bağlantı; open yalnız araç sayfasında.
    const ol = gruplar[1][5];
    const DIGER = /<details class="st-diger"( open)?><summary class="st-link st-diger-ac" data-ipucu="([^"]+)" aria-label="([^"]+)"><svg class="ikon"[^]*?<\/summary><div class="st-diger-ic">((?:<a class="st-link"[^]*?<\/a>){3})<\/div><\/details><\/div>/;
    const dm = ol.match(DIGER);
    assert.ok(dm, s + ": Diğer araçlar bloğu yok ya da Oluştur'un sonunda değil");
    assert.deepEqual([dm[2], dm[3]], [b.diger, b.diger], s + ": Diğer araçlar etiketi sayfa dilinde değil");
    assert.deepEqual(dm[4].match(/href="([^"]*)"/g).map((h) => h.slice(6, -1)), b.href[1].slice(5), s + ": Diğer araçlar içindeki bağlantılar");
    assert.equal(Boolean(dm[1]), b.href[1].slice(5).includes(kendiYolu(s)), s + ": Diğer araçlar yalnız kendi araç sayfasında açık gelmeli");
    assert.equal(ray.split("st-diger\"").length - 1, 1, s + ": tek Diğer araçlar bloğu");
    assert.equal(ray.split("st-teklif-kart").length - 1, 0, s + ": teklif kartı yan menüden kalktı (Teklif al kullanıcı menüsünde)");
  }
  // Kendi kendini sınama: bağlantı sırası kayarsa karşılaştırma gerçekten kırılır.
  const ornek = readFileSync(new URL("video.html", site), "utf8");
  const bozuk = ornek.replace('<a class="st-link" href="/blog-otomatik"', '<a class="st-link" href="/chatbot-x"');
  assert.notEqual(bozuk, ornek);
  assert.notDeepEqual([...bozuk.matchAll(GRUP)][2][5].match(/href="([^"]*)"/g), [...ornek.matchAll(GRUP)][2][5].match(/href="([^"]*)"/g));
});
