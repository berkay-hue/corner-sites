// node --test src/hsux2-sunucu.test.mjs — hsux2 sunucu küçükleri (hesap sayfaları yol haritası, YOL.md §hsux2):
// VE-7 OAuth dönüş dili (/app/connect gövdesindeki lang yalnız "tr"/"en"; dönüş yolu sites.js sabit tablosundan) ve EXPIRED
// sayfası (iki dilli en küçük HTML, adresten değer yazılmaz, betik/stil yok), VE-16 sağlayıcı hatası (yalnız kullanıcı reddi denied,
// gerisi error), VE-12 doğrulama yanıtında changed, HI-11 /auth/me (abonelik özetleri tek sorgu, üç okuma tek turda; yanıt bayt
// bayt aynı), HI-12 dışa aktarma (sorgular tek D1 batch'i; içerik ve anahtar sırası aynı, tablo/sütun eksikse eski yol) ve VE-14
// yasak kelimenin yazıldığı biçimde saklanması (tekrar denetimi katlanmış biçimde). Ağ yok; D1 yerine node:sqlite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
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

const { platform } = await import("./platform.js");
const { oauthCallback } = await import("./oauth.js");
const { banMatch } = await import("./gen-prompt.js");
const { markaSesiSuz } = await import("./aivideo-pro-istem.js");
const { yasakKatla } = await import("./aivideo-pro-sema.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const MIG = readdirSync(new URL("../migrations/", import.meta.url)).filter(f => f.endsWith(".sql")).sort();
const APP = "https://app.socialmediacorner.co", BC = "https://brandcorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const KEY = Buffer.alloc(32, 7).toString("base64");
const IG_ENV = { INSTAGRAM_CLIENT_ID: "ig-app-id", INSTAGRAM_CLIENT_SECRET: "ig-gizli-secret", OAUTH_TOKEN_KEY: KEY };

// D1 sahtesi: batch SELECT'lerde results döner (D1 gibi); iz: her okumanın başı/sonu (tek tur denetimi), batch ve prepare sayısı
function d1(db) {
  const iz = { olay: [], batch: 0, batchBoy: [], prepare: 0 };
  const calis = (sql, args, kip) => {
    const p = db.prepare(sql);
    if (kip === "first") { const r = p.get(...args); return r ? { ...r } : null; }
    if (kip === "all" || p.columns().length) return { results: p.all(...args).map(r => ({ ...r })), success: true, meta: {} };
    const i = p.run(...args);
    return { results: [], success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
  };
  // Okuma bir mikro görev sonra koşar: Promise.all'daki okumaların hepsi biri bitmeden başlamış olur (sıralı await'te olmaz)
  const ertele = async (sql, args, kip) => { iz.olay.push(["b", sql]); await null; try { return calis(sql, args, kip); } finally { iz.olay.push(["s", sql]); } };
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: () => ertele(sql, args, "all"),
    first: () => ertele(sql, args, "first"),
    run: () => ertele(sql, args, "run"),
  });
  const batch = async list => {
    iz.batch++;
    iz.batchBoy.push(list.length);
    db.exec("BEGIN");
    try { const out = list.map(s => calis(s.sql, s.args, "batch")); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { iz, prepare: sql => { iz.prepare++; return stmt(sql); }, batch };
}

// atla: uygulanmamış göçler (dosya adı öneki); 0042 atlanırsa aivideo_puan ip_iz'siz kalır
function freshDb(atla = []) {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const f of MIG) {
    if (atla.some(a => f.startsWith(a))) continue;
    try { db.exec(read(`../migrations/${f}`)); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
  }
  return db;
}
function addUser(db, { site = SMC, email, plan = "basic", lang = "tr", verified = 1, created = "2026-01-02 03:04:05", t, profile = "{}" }) {
  const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, lang, plan, email_verified, created_at, profile) VALUES (?, ?, 'Ad Soyad', 'brand', 'x', ?, ?, ?, ?, ?)")
    .run(site, email, lang, plan, verified, created, profile).lastInsertRowid);
  if (t) db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
  return id;
}
function setup(db = freshDb(), extra = {}) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", METRICS_ENABLED: "1", DEV_ORIGINS: "http://localhost:8788", ...IG_ENV, ...extra };
  const call = async (method, path, { token, body, origin = APP, ip = "10.0.0.1", raw = false } = {}) => {
    const headers = { "cf-connecting-ip": ip, "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    const text = await res.text();
    return { status: res.status, text, body: raw ? null : JSON.parse(text), headers: res.headers };
  };
  return { db, env, call };
}
const callback = (env, path) => { const req = new Request(`https://api.socialmediacorner.co${path}`); return oauthCallback(req, new URL(req.url), env); };
const count = (db, t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;

// ---- VE-7 dönüş dili ----

test("VE-7: /app/connect lang yalnız tr/en ise dönüş yolunu seçer; geçersiz/yoksa kayıtlı dil; yol sabit tablodan, açık yönlendirme yok", async () => {
  const { db, call } = setup();
  addUser(db, { email: "tr@ornek.test", lang: "tr", t: tok("T") });
  addUser(db, { email: "en@ornek.test", lang: "en", t: tok("N") });
  addUser(db, { site: "brandcorner.co", email: "bc@ornek.test", lang: "tr", t: tok("B") });
  const donus = async (token, body = {}, origin = APP) => {
    const r = await call("POST", "/app/connect", { token, origin, body: { platform: "instagram", ...body } });
    assert.equal(r.status, 200, r.text);
    const state = new URL(r.body.url).searchParams.get("state");
    return db.prepare("SELECT return_to FROM oauth_states WHERE state_hash = ?").get(hash(state)).return_to;
  };
  const TR = `${APP}/hesap/baglantilar`, EN = `${APP}/en/hesap/connections`;
  // alan yoksa bugünkü gibi kayıtlı dil
  assert.equal(await donus(tok("T")), TR);
  assert.equal(await donus(tok("N")), EN);
  // sayfanın dili kayıtlı dili ezer (EN sayfadan bağlanan TR hesap EN sayfaya döner; tersi de)
  assert.equal(await donus(tok("T"), { lang: "en" }), EN);
  assert.equal(await donus(tok("N"), { lang: "tr" }), TR);
  // beyaz liste dışı her değer yok sayılır: kayıtlı dil
  for (const lang of ["xx", "EN", " en", "en-US", "//evil.example", "/en/hesap/connections", "https://evil.example", "", null, 5, true, ["en"], { en: 1 }]) {
    assert.equal(await donus(tok("T"), { lang }), TR, JSON.stringify(lang));
    assert.equal(await donus(tok("N"), { lang }), EN, JSON.stringify(lang));
  }
  // yol gövdeden asla alınmaz
  assert.equal(await donus(tok("T"), { lang: "en", return_to: "https://evil.example/x", back: "//evil.example" }), EN);
  // brandcorner.co'da iki dilin yolu da /panel
  assert.equal(await donus(tok("B"), { lang: "en" }, BC), `${BC}/panel`);
});

// ---- VE-7 EXPIRED sayfası ----

const SAYFA_TR = "https://app.socialmediacorner.co/hesap/baglantilar", SAYFA_EN = "https://app.socialmediacorner.co/en/hesap/connections";
test("VE-7: geçersiz/süresi dolmuş bağlantı iki dilli en küçük HTML; iki sabit bağlantı; adresten değer yazılmaz, betik ve stil yok", async () => {
  const { db, env } = setup();
  const uid = addUser(db, { email: "tr@ornek.test", t: tok("T") });
  const eski = "o".repeat(43);
  db.prepare("INSERT INTO oauth_states (state_hash, user_id, platform, return_to, redirect_uri, expires_at) VALUES (?, ?, 'instagram', ?, 'r', datetime('now', '-1 minutes'))")
    .run(hash(eski), uid, `${APP}/hesap/baglantilar`);
  const kotu = encodeURIComponent('"><script>alert(1)</script><img src=x onerror=alert(2)>');
  const yollar = [
    `/oauth/instagram/callback?code=${kotu}&state=kisa`,
    `/oauth/instagram/callback?code=x&state=${eski}&error_description=${kotu}`,
    `/oauth/instagram/callback?error=${kotu}&state=${eski}`,
    `/oauth/instagram/callback?code=x&state=${"z".repeat(43)}`,
    "/oauth/instagram/callback",
  ];
  let ilk = null;
  for (const yol of yollar) {
    const r = await callback(env, yol);
    assert.equal(r.status, 400, yol);
    assert.equal(r.headers.get("content-type"), "text/html; charset=utf-8");
    assert.equal(r.headers.get("cache-control"), "no-store");
    assert.equal(r.headers.get("x-content-type-options"), "nosniff");
    assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    const csp = r.headers.get("content-security-policy");
    assert.match(csp, /default-src 'none'/);
    assert.doesNotMatch(csp, /unsafe-inline|script-src|style-src/, "betik ve stil izni yok");
    const h = await r.text();
    // her istekte aynı sayfa: adresten gelen hiçbir değer yazılmaz
    if (ilk === null) ilk = h; else assert.equal(h, ilk, yol);
    assert.doesNotMatch(h, /<script|<style|\sstyle=|\son[a-z]+=|alert|kisa|zzzz|oooo/i, yol);
  }
  const h = ilk;
  assert.match(h, /^<!doctype html>\n<html lang="tr">/);
  assert.match(h, /<meta charset="utf-8">/);
  assert.match(h, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(h, /<meta name="color-scheme" content="light dark">/, "koyu temada da okunur (stilsiz)");
  assert.match(h, /<meta name="robots" content="noindex">/);
  assert.match(h, /<title>Bağlanma isteği geçersiz · Connection request no longer valid<\/title>/);
  // TR ve EN başlık aynı anlamı taşır; "bağlantı" yalnız Bağlantılar sayfası adında geçer (link/hesap bağlantısı karışmaz)
  assert.match(h, /<h1>Bu bağlanma isteği artık geçerli değil<\/h1>/);
  assert.match(h, /<h2>This connection request is no longer valid<\/h2>/);
  // TR "sen" dili + EN bölümü lang="en"; iki sabit bağlantı, mutlak (sayfa api alan adından açılır)
  assert.match(h, /İsteğin süresi dolmuş ya da daha önce kullanılmış\. Hesabını Bağlantılar sayfasından yeniden bağlayabilirsin\./);
  assert.deepEqual(h.match(/[Bb]ağlantı/g), ["Bağlantı"]);
  assert.match(h, /<section lang="en">[\s\S]*It has expired or was already used\. You can connect your account again from the Connections page\./);
  const hrefs = [...h.matchAll(/href="([^"]*)"/g)].map(m => m[1]);
  assert.deepEqual(hrefs, [SAYFA_TR, SAYFA_EN]);
  assert.match(h, new RegExp(`<a href="${SAYFA_TR}">Panele dön</a>`));
  assert.match(h, new RegExp(`<a href="${SAYFA_EN}">Back to panel</a>`));
  // 404 ve 503 düz metni değişmez
  const yok = await callback(env, "/oauth/myspace/callback?code=x");
  assert.deepEqual([yok.status, yok.headers.get("content-type"), await yok.text()], [404, "text/plain; charset=utf-8", "Bulunamadı"]);
  const kapali = await callback({ ...env, METRICS_ENABLED: "0" }, `/oauth/instagram/callback?code=x&state=${eski}`);
  assert.deepEqual([kapali.status, kapali.headers.get("content-type")], [503, "text/plain; charset=utf-8"]);
});

// ---- VE-16 sağlayıcı hatası ----

test("VE-16: yalnız kullanıcı reddi denied (access_denied; LinkedIn user_cancelled_*), öbür error değerleri ve kodsuz dönüş error; state her durumda yanar", async () => {
  const { db, env, call } = setup();
  addUser(db, { email: "tr@ornek.test", t: tok("T") });
  const basla = async () => {
    const r = await call("POST", "/app/connect", { token: tok("T"), body: { platform: "instagram" } });
    assert.equal(r.status, 200, r.text);
    return new URL(r.body.url).searchParams.get("state");
  };
  const durumlar = [
    ["error=access_denied&error_reason=user_denied", "denied"],
    ["error=user_cancelled_login", "denied"],
    ["error=user_cancelled_authorize", "denied"],
    ["error=server_error", "error"],
    ["error=temporarily_unavailable", "error"],
    ["error=invalid_scope&error_description=x", "error"],
    ["error=ACCESS_DENIED", "error"],
    ["", "error"],
    ["code=", "error"],
  ];
  for (const [q, sonuc] of durumlar) {
    const state = await basla();
    const r = await callback(env, `/oauth/instagram/callback?${q}${q ? "&" : ""}state=${state}`);
    assert.equal(r.status, 302, q);
    assert.equal(r.headers.get("location"), `${APP}/hesap/baglantilar?oauth=instagram&result=${sonuc}`, q);
    assert.equal(r.headers.get("referrer-policy"), "no-referrer");
    assert.equal(count(db, "oauth_states"), 0, `${q}: state silindi`);
    // aynı state ikinci kez: EXPIRED
    assert.equal((await callback(env, `/oauth/instagram/callback?error=access_denied&state=${state}`)).status, 400);
  }
  // kod varsa (error yok) bilet akışı değişmez
  const state = await basla();
  assert.match((await callback(env, `/oauth/instagram/callback?code=k&state=${state}`)).headers.get("location"),
    /^https:\/\/app\.socialmediacorner\.co\/hesap\/baglantilar\?oauth=instagram&result=pending#ticket=[A-Za-z0-9_-]{43}$/);
  // kod + error birlikte gelirse error önce (bugünkü gibi bilet verilmez)
  const s2 = await basla();
  assert.equal((await callback(env, `/oauth/instagram/callback?code=k&error=server_error&state=${s2}`)).headers.get("location"),
    `${APP}/hesap/baglantilar?oauth=instagram&result=error`);
});

// ---- VE-12 doğrulama changed ----

test("VE-12: POST /auth/verify yanıtında changed (adres değiştiyse true); oturum kapatma aynı", async () => {
  const { db, call } = setup();
  const a = addUser(db, { email: "eski@ornek.test", verified: 0, t: tok("A") });
  db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(tok("Z")), a);
  const jeton = (uid, email, t) => db.prepare("INSERT INTO email_verifications (token_hash, user_id, email, expires_at) VALUES (?, ?, ?, datetime('now', '+24 hours'))").run(hash(t), uid, email);
  // kayıt doğrulaması: adres aynı → changed false, öbür oturum açık
  jeton(a, "eski@ornek.test", tok("k"));
  const r1 = await call("POST", "/auth/verify", { token: tok("A"), body: { token: tok("k") } });
  assert.equal(r1.status, 200, r1.text);
  assert.deepEqual(Object.keys(r1.body), ["ok", "user", "changed"]);
  assert.equal(r1.body.changed, false);
  assert.equal(r1.body.user.email_verified, true);
  assert.equal(count(db, "sessions"), 2);
  // adres değişikliği: changed true, isteği yapanın oturumu kalır, öbürü kapanır
  jeton(a, "yeni@ornek.test", tok("m"));
  const r2 = await call("POST", "/auth/verify", { token: tok("A"), body: { token: tok("m") } });
  assert.equal(r2.status, 200, r2.text);
  assert.equal(r2.body.changed, true);
  assert.equal(r2.body.user.email, "yeni@ornek.test");
  assert.deepEqual(db.prepare("SELECT token_hash FROM sessions WHERE user_id = ?").all(a).map(r => r.token_hash), [hash(tok("A"))]);
  // oturumsuz (başka cihaz) değişiklik: changed true
  const b = addUser(db, { email: "b@ornek.test", t: tok("B") });
  jeton(b, "b2@ornek.test", tok("n"));
  const r3 = await call("POST", "/auth/verify", { body: { token: tok("n") } });
  assert.deepEqual([r3.status, r3.body.changed, count(db, "sessions")], [200, true, 1]);
  // hata yanıtları değişmez (changed yok)
  const r4 = await call("POST", "/auth/verify", { body: { token: tok("q") } });
  assert.deepEqual([r4.status, r4.body], [400, { ok: false, error: "verify_invalid" }]);
});

// ---- HI-11 /auth/me ----

// Taban (70441169) yanıtının anlık görüntüsü: yanıt bayt bayt aynı kalmalı
const ME_GORUNTU = {
  dolu: "{\"ok\":true,\"user\":{\"id\":1,\"name\":\"Ad Soyad\",\"email\":\"dolu@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{\"sirket\":\"Örnek A.Ş.\",\"sektor\":\"yazilim\"},\"email_verified\":true,\"pending_email\":\"yeni@ornek.test\",\"plan\":\"pro\",\"abonelik\":{\"plan\":\"pro\",\"donem\":\"yillik\",\"para\":\"TRY\",\"durum\":\"aktif\",\"donem_bitis\":\"2027-01-01 00:00:00\",\"iptal_zaman\":\"2026-12-20 10:00:00\"},\"viral_ek\":{\"durum\":\"aktif\",\"para\":\"TRY\",\"donem_bitis\":\"2027-01-15 00:00:00\"},\"perms\":[\"edit_metrics\"]}}",
  demo: "{\"ok\":true,\"user\":{\"id\":2,\"name\":\"Ad Soyad\",\"email\":\"demo@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{},\"email_verified\":false,\"plan\":\"demo\",\"trial_ends_at\":\"2026-01-16T03:04:05.000Z\",\"trial_ended\":true,\"viral_ek\":{\"durum\":\"bitti\",\"para\":\"USD\",\"donem_bitis\":\"2026-11-01 00:00:00\",\"iptal_zaman\":\"2026-10-10 09:00:00\"}}}",
  yonetici: "{\"ok\":true,\"user\":{\"id\":3,\"name\":\"Ad Soyad\",\"email\":\"yonetici@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{},\"email_verified\":true,\"plan\":\"basic\",\"yonetici\":true,\"admin\":true,\"perms\":[\"edit_metrics\"]}}",
  bos: "{\"ok\":true,\"user\":{\"id\":4,\"name\":\"Ad Soyad\",\"email\":\"bos@ornek.test\",\"role\":\"brand\",\"lang\":\"en\",\"profile\":{},\"email_verified\":true,\"plan\":\"enterprise\"}}",
  bc: "{\"ok\":true,\"user\":{\"id\":5,\"name\":\"Ad Soyad\",\"email\":\"bc@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{}}}",
  tablosuz: "{\"ok\":true,\"user\":{\"id\":1,\"name\":\"Ad Soyad\",\"email\":\"dolu@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{\"sirket\":\"Örnek A.Ş.\",\"sektor\":\"yazilim\"},\"email_verified\":true,\"pending_email\":\"yeni@ornek.test\",\"plan\":\"pro\",\"perms\":[\"edit_metrics\"]}}",
};
function meDb(atla = []) {
  const db = freshDb(atla);
  const dolu = addUser(db, { email: "dolu@ornek.test", plan: "pro", t: tok("D"), profile: '{"sirket":"Örnek A.Ş.","sektor":"yazilim"}' });
  const demo = addUser(db, { email: "demo@ornek.test", plan: "demo", verified: 0, t: tok("M") });
  addUser(db, { email: "yonetici@ornek.test", plan: "basic", t: tok("Y") });
  addUser(db, { email: "bos@ornek.test", plan: "enterprise", lang: "en", t: tok("E") });
  addUser(db, { site: "brandcorner.co", email: "bc@ornek.test", t: tok("B") });
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'edit_metrics')").run(dolu);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (3, 'admin')").run();
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (3, 'edit_metrics')").run();
  db.prepare("INSERT INTO email_verifications (token_hash, user_id, email, expires_at, created_at) VALUES (?, ?, 'yeni@ornek.test', datetime('now', '+1 day'), datetime('now'))").run(hash("p1"), dolu);
  db.prepare("INSERT INTO email_verifications (token_hash, user_id, email, expires_at, created_at) VALUES (?, ?, 'eski-istek@ornek.test', datetime('now', '-1 day'), datetime('now', '-2 days'))").run(hash("p2"), dolu);
  if (!atla.includes("0031")) {
    const ab = db.prepare("INSERT INTO abonelik (user_id, plan, donem, para, durum, donem_bitis, iptal_zaman, tur) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
    // plan: eski aktif, sonra iptal (iptal_zaman'lı, en yeni bekleyen dışı), en yeni bekliyor (sayılmaz)
    ab.run(dolu, "basic", "aylik", "TRY", "aktif", "2026-02-01 00:00:00", null, "plan");
    ab.run(dolu, "pro", "yillik", "TRY", "aktif", "2027-01-01 00:00:00", "2026-12-20 10:00:00", "plan");
    ab.run(dolu, "pro", "aylik", "USD", "bekliyor", null, null, "plan");
    // viral: aktif (iptal_zaman yok), sonra bekliyor
    ab.run(dolu, "viral", "aylik", "TRY", "aktif", "2027-01-15 00:00:00", null, "viral");
    ab.run(dolu, "viral", "aylik", "TRY", "bekliyor", null, null, "viral");
    // demo: yalnız viral iptal (plan satırı yok)
    ab.run(demo, "viral", "aylik", "USD", "bitti", "2026-11-01 00:00:00", "2026-10-10 09:00:00", "viral");
    // yönetici: yalnız bekliyor (sayılmaz)
    ab.run(3, "basic", "aylik", "TRY", "bekliyor", null, null, "plan");
  }
  return db;
}

test("HI-11: /auth/me yanıtı bayt bayt aynı (abonelik + viral ek + pending + plan + admin/perms; brandcorner; abonelik tablosu yok)", async () => {
  const { call } = setup(meDb());
  const al = async (t, origin = APP) => { const r = await call("GET", "/auth/me", { token: t, origin }); assert.equal(r.status, 200, r.text); return r.text; };
  const g = { dolu: await al(tok("D")), demo: await al(tok("M")), yonetici: await al(tok("Y")), bos: await al(tok("E")), bc: await al(tok("B"), BC) };
  const t2 = setup(meDb(["0031", "0049"]));
  const r = await t2.call("GET", "/auth/me", { token: tok("D") });
  g.tablosuz = r.text;
  for (const [k, v] of Object.entries(ME_GORUNTU)) assert.equal(g[k], v, k);
});

test("HI-11: /auth/me üç okuması (yetki, bekleyen adres, abonelik) tek turda; abonelik özetleri tek sorgu", async () => {
  const { env, call } = setup(meDb());
  env.DB.iz.olay.length = 0;
  assert.equal((await call("GET", "/auth/me", { token: tok("D") })).status, 200);
  const ol = env.DB.iz.olay.filter(([, sql]) => !/FROM sessions s JOIN users/.test(sql));
  const abon = ol.filter(([k, sql]) => k === "b" && /FROM abonelik/.test(sql));
  assert.equal(abon.length, 1, "abonelik tek sorgu");
  assert.match(abon[0][1], /tur IN \('plan', 'viral'\)/);
  // üç okumanın hepsi biri bitmeden başlar
  const ilkBitis = ol.findIndex(([k]) => k === "s");
  const baslayan = ol.slice(0, ilkBitis).map(([, sql]) => sql);
  for (const re of [/FROM user_perms/, /FROM email_verifications/, /FROM abonelik/]) assert.ok(baslayan.some(s => re.test(s)), String(re));
  // brandcorner.co'da abonelik okunmaz
  env.DB.iz.olay.length = 0;
  assert.equal((await call("GET", "/auth/me", { token: tok("B"), origin: BC })).status, 200);
  assert.ok(!env.DB.iz.olay.some(([, sql]) => /abonelik/.test(sql)));
});

// ---- HI-12 dışa aktarma ----

const EXPORT_ANAHTAR = ["ok", "exported_at", "site", "profile", "voice", "drafts", "connections", "posts", "publish_jobs", "usage", "cms_sites", "cms_posts",
  "aivideo_begeni", "aivideo_bakiye", "paket_siparis", "aivideo_puan", "aivideo_kaynak", "marka_varlik", "marka_kit", "editor_proje", "editor_surum", "editor_geri"];
const EXPORT_GORUNTU = {
  tam: "{\"ok\":true,\"exported_at\":\"<an>\",\"site\":\"app.socialmediacorner.co\",\"profile\":{\"id\":1,\"name\":\"Ad Soyad\",\"email\":\"veri@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{\"sirket\":\"Örnek\"},\"email_verified\":true,\"created_at\":\"<zaman>\",\"consent_at\":\"<zaman>\"},\"voice\":{\"sector\":\"tech\",\"tones\":[\"samimi\"],\"samples\":[\"örnek\"],\"banned\":[\"LinkedIn\"],\"updated_at\":\"<zaman>\"},\"drafts\":[{\"id\":1,\"platform\":\"linkedin\",\"created_at\":\"<zaman>\",\"topic\":\"konu\",\"body\":\"metin\",\"meta\":{\"kind\":\"li\"}}],\"connections\":[{\"platform\":\"instagram\",\"handle\":\"hesap\",\"status\":\"connected\",\"connected_at\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"posts\":[{\"id\":1,\"platform\":\"instagram\",\"url\":\"https://instagram.com/p/x\",\"type\":\"image\",\"date\":\"2026-04-01\",\"caption\":\"açıklama\",\"created_at\":\"<zaman>\"}],\"publish_jobs\":[{\"id\":1,\"platform\":\"instagram\",\"state\":\"taslak\",\"body\":\"gövde\",\"run_at\":\"<zaman>\",\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"usage\":[{\"month\":\"2026-12\",\"kind\":\"lb\",\"n\":3}],\"cms_sites\":[{\"id\":1,\"platform\":\"wordpress\",\"provider\":\"wordpress\",\"label\":\"Blog\",\"base_url\":\"https://ornek.com\",\"state\":\"aktif\",\"auto_publish\":0,\"per_week\":1,\"days\":[2],\"hour\":10,\"lang\":\"tr\",\"length\":\"medium\",\"tone\":null,\"brief\":null,\"topics\":[],\"choices\":{},\"next_run_at\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"cms_posts\":[{\"id\":1,\"cms_site_id\":1,\"title\":\"Yazı\",\"slug\":\"yazi\",\"meta\":null,\"markdown\":\"# Yazı\",\"cover_url\":null,\"cover_credit\":null,\"state\":\"hazir\",\"mode\":\"draft\",\"remote_url\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"aivideo_begeni\":[{\"proje_id\":\"p1\",\"gorsel_dil\":\"dil\",\"imza\":null,\"tarz\":null,\"teknikler\":null,\"kod_idler\":null,\"sektor\":\"tech\",\"baslik\":\"Başlık\",\"created_at\":1700000000000}],\"aivideo_bakiye\":[{\"id\":1,\"tur\":\"vr\",\"adet\":5,\"kalan\":4,\"kaynak\":\"odeme\",\"odeme_ref\":\"ref-1\",\"tutar\":29900,\"para\":\"TRY\",\"created_at\":1700000000000,\"son_kullanma\":1800000000000}],\"paket_siparis\":[{\"id\":1,\"paket\":\"vr_tekli\",\"tur\":\"vr\",\"adet\":1,\"tutar\":9900,\"para\":\"TRY\",\"durum\":\"odendi\",\"iyz_odeme_ref\":null,\"odenen\":null,\"created_at\":\"<zaman>\"}],\"aivideo_puan\":[{\"proje_id\":\"p1\",\"hedef\":\"film\",\"sahne_i\":null,\"yildiz\":4,\"etiketler\":\"[\\\"hizli\\\"]\",\"not_metin\":\"iyi\",\"ip_iz\":null,\"created_at\":1700000000000,\"updated_at\":1700000000001},{\"proje_id\":\"p1\",\"hedef\":\"sahne\",\"sahne_i\":2,\"yildiz\":5,\"etiketler\":null,\"not_metin\":null,\"ip_iz\":null,\"created_at\":1700000000002,\"updated_at\":1700000000003}],\"aivideo_kaynak\":[{\"id\":1,\"tur\":\"d\",\"kaynak_id\":7,\"platform\":\"linkedin\",\"topic\":\"konu\",\"body\":\"gövde\",\"created_at\":1700000000000}],\"marka_varlik\":[{\"id\":1,\"site\":\"app.socialmediacorner.co\",\"tur\":\"gorsel\",\"mime\":\"image/png\",\"boyut\":1000,\"ad\":\"logo.png\",\"etiket\":\"logo\",\"en\":null,\"boy\":null,\"sure\":null,\"durum\":\"hazir\",\"created_at\":\"<zaman>\"}],\"marka_kit\":[{\"site\":\"app.socialmediacorner.co\",\"logo_id\":null,\"logo_koyu_id\":null,\"renkler\":\"[\\\"#ffb71b\\\"]\",\"font_baslik\":null,\"font_govde\":null,\"updated_at\":\"<zaman>\"}],\"editor_proje\":[{\"id\":1,\"site\":\"app.socialmediacorner.co\",\"ad\":\"Proje\",\"json\":\"{\\\"k\\\":1}\",\"surum\":2,\"updated_at\":\"<zaman>\",\"created_at\":\"<zaman>\"}],\"editor_surum\":[{\"id\":1,\"proje_id\":1,\"surum\":1,\"json\":\"{}\",\"boyut\":2,\"created_at\":\"<zaman>\"}],\"editor_geri\":[{\"id\":1,\"proje_id\":1,\"kip\":\"kurgu\",\"puan\":1,\"notu\":\"güzel\",\"created_at\":\"<zaman>\"}]}",
  ipsiz: "{\"ok\":true,\"exported_at\":\"<an>\",\"site\":\"app.socialmediacorner.co\",\"profile\":{\"id\":1,\"name\":\"Ad Soyad\",\"email\":\"veri@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{\"sirket\":\"Örnek\"},\"email_verified\":true,\"created_at\":\"<zaman>\",\"consent_at\":\"<zaman>\"},\"voice\":{\"sector\":\"tech\",\"tones\":[\"samimi\"],\"samples\":[\"örnek\"],\"banned\":[\"LinkedIn\"],\"updated_at\":\"<zaman>\"},\"drafts\":[{\"id\":1,\"platform\":\"linkedin\",\"created_at\":\"<zaman>\",\"topic\":\"konu\",\"body\":\"metin\",\"meta\":{\"kind\":\"li\"}}],\"connections\":[{\"platform\":\"instagram\",\"handle\":\"hesap\",\"status\":\"connected\",\"connected_at\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"posts\":[{\"id\":1,\"platform\":\"instagram\",\"url\":\"https://instagram.com/p/x\",\"type\":\"image\",\"date\":\"2026-04-01\",\"caption\":\"açıklama\",\"created_at\":\"<zaman>\"}],\"publish_jobs\":[{\"id\":1,\"platform\":\"instagram\",\"state\":\"taslak\",\"body\":\"gövde\",\"run_at\":\"<zaman>\",\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"usage\":[{\"month\":\"2026-12\",\"kind\":\"lb\",\"n\":3}],\"cms_sites\":[{\"id\":1,\"platform\":\"wordpress\",\"provider\":\"wordpress\",\"label\":\"Blog\",\"base_url\":\"https://ornek.com\",\"state\":\"aktif\",\"auto_publish\":0,\"per_week\":1,\"days\":[2],\"hour\":10,\"lang\":\"tr\",\"length\":\"medium\",\"tone\":null,\"brief\":null,\"topics\":[],\"choices\":{},\"next_run_at\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"cms_posts\":[{\"id\":1,\"cms_site_id\":1,\"title\":\"Yazı\",\"slug\":\"yazi\",\"meta\":null,\"markdown\":\"# Yazı\",\"cover_url\":null,\"cover_credit\":null,\"state\":\"hazir\",\"mode\":\"draft\",\"remote_url\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"aivideo_begeni\":[{\"proje_id\":\"p1\",\"gorsel_dil\":\"dil\",\"imza\":null,\"tarz\":null,\"teknikler\":null,\"kod_idler\":null,\"sektor\":\"tech\",\"baslik\":\"Başlık\",\"created_at\":1700000000000}],\"aivideo_bakiye\":[{\"id\":1,\"tur\":\"vr\",\"adet\":5,\"kalan\":4,\"kaynak\":\"odeme\",\"odeme_ref\":\"ref-1\",\"tutar\":29900,\"para\":\"TRY\",\"created_at\":1700000000000,\"son_kullanma\":1800000000000}],\"paket_siparis\":[{\"id\":1,\"paket\":\"vr_tekli\",\"tur\":\"vr\",\"adet\":1,\"tutar\":9900,\"para\":\"TRY\",\"durum\":\"odendi\",\"iyz_odeme_ref\":null,\"odenen\":null,\"created_at\":\"<zaman>\"}],\"aivideo_puan\":[{\"proje_id\":\"p1\",\"hedef\":\"film\",\"sahne_i\":null,\"yildiz\":4,\"etiketler\":\"[\\\"hizli\\\"]\",\"not_metin\":\"iyi\",\"created_at\":1700000000000,\"updated_at\":1700000000001},{\"proje_id\":\"p1\",\"hedef\":\"sahne\",\"sahne_i\":2,\"yildiz\":5,\"etiketler\":null,\"not_metin\":null,\"created_at\":1700000000002,\"updated_at\":1700000000003}],\"aivideo_kaynak\":[{\"id\":1,\"tur\":\"d\",\"kaynak_id\":7,\"platform\":\"linkedin\",\"topic\":\"konu\",\"body\":\"gövde\",\"created_at\":1700000000000}],\"marka_varlik\":[{\"id\":1,\"site\":\"app.socialmediacorner.co\",\"tur\":\"gorsel\",\"mime\":\"image/png\",\"boyut\":1000,\"ad\":\"logo.png\",\"etiket\":\"logo\",\"en\":null,\"boy\":null,\"sure\":null,\"durum\":\"hazir\",\"created_at\":\"<zaman>\"}],\"marka_kit\":[{\"site\":\"app.socialmediacorner.co\",\"logo_id\":null,\"logo_koyu_id\":null,\"renkler\":\"[\\\"#ffb71b\\\"]\",\"font_baslik\":null,\"font_govde\":null,\"updated_at\":\"<zaman>\"}],\"editor_proje\":[{\"id\":1,\"site\":\"app.socialmediacorner.co\",\"ad\":\"Proje\",\"json\":\"{\\\"k\\\":1}\",\"surum\":2,\"updated_at\":\"<zaman>\",\"created_at\":\"<zaman>\"}],\"editor_surum\":[{\"id\":1,\"proje_id\":1,\"surum\":1,\"json\":\"{}\",\"boyut\":2,\"created_at\":\"<zaman>\"}],\"editor_geri\":[{\"id\":1,\"proje_id\":1,\"kip\":\"kurgu\",\"puan\":1,\"notu\":\"güzel\",\"created_at\":\"<zaman>\"}]}",
  az: "{\"ok\":true,\"exported_at\":\"<an>\",\"site\":\"app.socialmediacorner.co\",\"profile\":{\"id\":1,\"name\":\"Ad Soyad\",\"email\":\"veri@ornek.test\",\"role\":\"brand\",\"lang\":\"tr\",\"profile\":{\"sirket\":\"Örnek\"},\"email_verified\":true,\"created_at\":\"<zaman>\",\"consent_at\":\"<zaman>\"},\"voice\":{\"sector\":\"tech\",\"tones\":[\"samimi\"],\"samples\":[\"örnek\"],\"banned\":[\"LinkedIn\"],\"updated_at\":\"<zaman>\"},\"drafts\":[{\"id\":1,\"platform\":\"linkedin\",\"created_at\":\"<zaman>\",\"topic\":\"konu\",\"body\":\"metin\",\"meta\":{\"kind\":\"li\"}}],\"connections\":[{\"platform\":\"instagram\",\"handle\":\"hesap\",\"status\":\"connected\",\"connected_at\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"posts\":[{\"id\":1,\"platform\":\"instagram\",\"url\":\"https://instagram.com/p/x\",\"type\":\"image\",\"date\":\"2026-04-01\",\"caption\":\"açıklama\",\"created_at\":\"<zaman>\"}],\"publish_jobs\":[{\"id\":1,\"platform\":\"instagram\",\"state\":\"taslak\",\"body\":\"gövde\",\"run_at\":\"<zaman>\",\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"usage\":[{\"month\":\"2026-12\",\"kind\":\"lb\",\"n\":3}],\"cms_sites\":[{\"id\":1,\"platform\":\"wordpress\",\"provider\":\"wordpress\",\"label\":\"Blog\",\"base_url\":\"https://ornek.com\",\"state\":\"aktif\",\"auto_publish\":0,\"per_week\":1,\"days\":[2],\"hour\":10,\"lang\":\"tr\",\"length\":\"medium\",\"tone\":null,\"brief\":null,\"topics\":[],\"choices\":{},\"next_run_at\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"cms_posts\":[{\"id\":1,\"cms_site_id\":1,\"title\":\"Yazı\",\"slug\":\"yazi\",\"meta\":null,\"markdown\":\"# Yazı\",\"cover_url\":null,\"cover_credit\":null,\"state\":\"hazir\",\"mode\":\"draft\",\"remote_url\":null,\"created_at\":\"<zaman>\",\"updated_at\":\"<zaman>\"}],\"aivideo_begeni\":[],\"aivideo_bakiye\":[],\"paket_siparis\":[],\"aivideo_puan\":[],\"aivideo_kaynak\":[],\"marka_varlik\":[],\"marka_kit\":[],\"editor_proje\":[],\"editor_surum\":[],\"editor_geri\":[]}",
};
// dışa aktarılan tabloları açan göçler (uygulanmamışsa o tablolar boş dizi)
const TABLO_GOCLERI = ["0040", "0041", "0042", "0043", "0044", "0049", "0050", "0051", "0052", "0053", "0054", "0055"];
function exportDb(atla = []) {
  const db = freshDb(atla);
  const u = addUser(db, { email: "veri@ornek.test", plan: "pro", t: tok("V"), profile: '{"sirket":"Örnek"}' });
  const o = addUser(db, { email: "oteki@ornek.test", t: tok("O") });
  const var_ = t => db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?").get(t);
  const ekle = (t, sql, ...a) => { if (var_(t)) db.prepare(sql).run(...a); };
  db.prepare("UPDATE users SET consent_at = '2026-01-02 03:04:05' WHERE id = ?").run(u);
  for (const id of [u, o]) {
    ekle("brand_voice", "INSERT INTO brand_voice (user_id, site, sector, tones, samples, banned, updated_at) VALUES (?, ?, 'tech', '[\"samimi\"]', '[\"örnek\"]', '[\"LinkedIn\"]', '2026-03-01 00:00:00')", id, SMC);
    ekle("drafts", "INSERT INTO drafts (user_id, site, platform, topic, body, meta) VALUES (?, ?, 'linkedin', 'konu', 'metin', '{\"kind\":\"li\"}')", id, SMC);
    ekle("drafts", "INSERT INTO drafts (user_id, site, platform, topic, body, meta, created_at) VALUES (?, ?, 'blog', 'eski', 'metin', '{}', datetime('now', '-400 days'))", id, SMC);
    ekle("social_accounts", "INSERT INTO social_accounts (user_id, platform, handle, status, external_id) VALUES (?, 'instagram', 'hesap', 'connected', ?)", id, `gizli-kimlik-${id}`);
    ekle("posts", "INSERT INTO posts (user_id, platform, url, type, date, caption) VALUES (?, 'instagram', 'https://instagram.com/p/x', 'image', '2026-04-01', 'açıklama')", id);
    ekle("gen_month", "INSERT INTO gen_month (user_id, month, kind, n) VALUES (?, '2026-12', 'lb', 3)", id);
    ekle("cms_sites", "INSERT INTO cms_sites (user_id, site, platform, label, base_url, state, last_error, hint) VALUES (?, ?, 'wordpress', 'Blog', 'https://ornek.com', 'aktif', 'gizli hata', 'gizli ipucu')", id, SMC);
    ekle("aivideo_begeni", "INSERT INTO aivideo_begeni (user_id, proje_id, gorsel_dil, sektor, baslik, created_at, kutuphane_idler) VALUES (?, 'p1', 'dil', 'tech', 'Başlık', 1700000000000, '[1]')", id);
    ekle("aivideo_bakiye", "INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, odeme_ref, tutar, para, created_at, son_kullanma) VALUES (?, 'vr', 5, 4, 'odeme', ?, 29900, 'TRY', 1700000000000, 1800000000000)", id, `ref-${id}`);
    ekle("paket_siparis", "INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, conv_id, durum, token_hash) VALUES (?, 'vr_tekli', 'vr', 1, 9900, 'TRY', ?, 'odendi', 'gizli-hash')", id, `conv-${id}`);
    ekle("aivideo_puan", "INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, etiketler, not_metin, day, created_at, updated_at) VALUES (?, 'p1', 'film', -1, 4, '[\"hizli\"]', 'iyi', '2026-12-01', 1700000000000, 1700000000001)", id);
    ekle("aivideo_puan", "INSERT INTO aivideo_puan (user_id, proje_id, hedef, sahne_i, yildiz, day, created_at, updated_at) VALUES (?, 'p1', 'sahne', 2, 5, '2026-12-01', 1700000000002, 1700000000003)", id);
    ekle("aivideo_kaynak", "INSERT INTO aivideo_kaynak (user_id, tur, kaynak_id, platform, topic, body, created_at) VALUES (?, 'd', 7, 'linkedin', 'konu', 'gövde', 1700000000000)", id);
    ekle("marka_varlik", "INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, ad, etiket, durum) VALUES (?, ?, 'gorsel', 'image/png', 1000, ?, 'logo.png', 'logo', 'hazir')", id, SMC, `v/${id}/a`);
    ekle("marka_kit", "INSERT INTO marka_kit (user_id, site, renkler, updated_at) VALUES (?, ?, '[\"#ffb71b\"]', '2026-03-01 00:00:00')", id, SMC);
    ekle("editor_proje", "INSERT INTO editor_proje (user_id, site, ad, json, surum) VALUES (?, ?, 'Proje', '{\"k\":1}', 2)", id, SMC);
  }
  if (var_("cms_posts")) db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, title, slug, markdown, state, mode) VALUES (1, ?, '2026-12-01', 'Yazı', 'yazi', '# Yazı', 'hazir', 'draft')").run(u);
  if (var_("publish_jobs")) db.prepare("INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, body_hash, run_at) VALUES (?, ?, 1, 'gizli-kimlik', 'instagram', 'gövde', 'h', '2026-12-30 10:00:00')").run(u, SMC);
  if (var_("editor_surum")) db.prepare("INSERT INTO editor_surum (proje_id, user_id, surum, json, boyut) VALUES (1, ?, 1, '{}', 2)").run(u);
  if (var_("editor_geri")) db.prepare("INSERT INTO editor_geri (proje_id, user_id, kip, puan, notu, istem_surum) VALUES (1, ?, 'kurgu', 1, 'güzel', 1)").run(u);
  return db;
}
// zaman damgası ve dışa aktarma anı sabitlenir (yalnız karşılaştırma için)
const sabitle = s => s.replace(/"exported_at":"[^"]*"/, '"exported_at":"<an>"').replace(/\d{4}-\d\d-\d\d \d\d:\d\d:\d\d/g, "<zaman>");

test("HI-12: dışa aktarma içerik ve anahtar sırası aynı (tam göç; ip_iz'siz 0042 öncesi; eski göçlerle tablolar boş)", async () => {
  const al = async db => {
    const { call } = setup(db);
    const r = await call("GET", "/app/export", { token: tok("V"), raw: true });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.headers.get("content-disposition"), 'attachment; filename="smc-verilerim.json"');
    assert.deepEqual(Object.keys(JSON.parse(r.text)), EXPORT_ANAHTAR);
    return sabitle(r.text);
  };
  const g = { tam: await al(exportDb()), ipsiz: await al(exportDb(["0042"])), az: await al(exportDb(TABLO_GOCLERI)) };
  for (const [k, v] of Object.entries(EXPORT_GORUNTU)) assert.equal(g[k], v, k);
  // gizli alanlar hiç yok
  assert.doesNotMatch(g.tam, /gizli|token_hash|conv_id|kutuphane_idler|last_error|hint/);
});

test("HI-12: dışa aktarma sorguları tek D1 batch'i (tek tur); tablo/sütun eksikse eski sıralı yola düşer", async t => {
  t.mock.method(console, "error", () => {});
  const tam = setup(exportDb());
  tam.env.DB.iz.olay.length = 0;
  const p0 = tam.env.DB.iz.prepare;
  assert.equal((await tam.call("GET", "/app/export", { token: tok("V"), raw: true })).status, 200);
  assert.equal(tam.env.DB.iz.batch, 1, "tek batch");
  // batch dışında yalnız oturum okuması
  assert.deepEqual(tam.env.DB.iz.olay.filter(([k]) => k === "b").map(([, sql]) => /FROM sessions s JOIN users/.test(sql)), [true]);
  assert.deepEqual(tam.env.DB.iz.batchBoy, [19], "profil + 18 tablo okuması");
  assert.equal(tam.env.DB.iz.prepare - p0, 20, "oturum + batch'teki 19 ifade");
  // 0042 yok: batch ip_iz'de düşer, sıralı yol ip_iz'siz okur
  const ipsiz = setup(exportDb(["0042"]));
  const r = await ipsiz.call("GET", "/app/export", { token: tok("V") });
  assert.equal(r.status, 200);
  assert.equal(ipsiz.env.DB.iz.batch, 1);
  assert.deepEqual(r.body.aivideo_puan.map(x => Object.keys(x)).flat().includes("ip_iz"), false);
  assert.equal(r.body.aivideo_puan.length, 2);
  // 0060 yok (cms_posts.meta sütunu): eskisi gibi 503 not_ready
  const metasiz = setup(exportDb(["0060"]));
  assert.deepEqual([(await metasiz.call("GET", "/app/export", { token: tok("V") })).status, metasiz.env.DB.iz.batch], [503, 1]);
  // batch başka nedenle düşerse (büyük hesapta yanıt boyutu/süre sınırı) loglanır, sıralı yol aynı dosyayı verir
  const loglar = t.mock.method(console, "log", () => {});
  const buyuk = setup(exportDb());
  const beklenen = await buyuk.call("GET", "/app/export", { token: tok("V") });
  buyuk.env.DB.batch = async () => { throw new Error("D1_ERROR: response too large"); };
  const sirali = await buyuk.call("GET", "/app/export", { token: tok("V") });
  assert.equal(sirali.status, 200);
  const { exported_at: _a, ...b1 } = beklenen.body, { exported_at: _b, ...b2 } = sirali.body;
  assert.deepEqual(Object.keys(b2), Object.keys(b1));
  assert.deepEqual(b2, b1);
  assert.ok(loglar.mock.calls.some(c => c.arguments[0] === "export batch" && /response too large/.test(c.arguments[1])));
  // sıralı yol da düşerse beklenmeyen hata yutulmaz (500)
  const bozuk = setup(exportDb());
  bozuk.env.DB.batch = async () => { throw new Error("D1_ERROR: network"); };
  const hazirla = bozuk.env.DB.prepare;
  bozuk.env.DB.prepare = sql => /FROM sessions s JOIN users/.test(sql) ? hazirla(sql) : { bind: () => ({ all: async () => { throw new Error("D1_ERROR: network"); }, first: async () => { throw new Error("D1_ERROR: network"); }, run: async () => { throw new Error("D1_ERROR: network"); } }) };
  assert.equal((await bozuk.call("GET", "/app/export", { token: tok("V") })).status, 500);
});

// ---- VE-14 yasak kelime biçimi ----

test("VE-14: yasak kelime yazıldığı biçimde (trim) saklanır; tekrar denetimi Türkçe katlanmış biçimde; üretim eşleşmesi değişmez", async t => {
  t.mock.method(console, "error", () => {});
  const { db, call } = setup();
  addUser(db, { email: "s@ornek.test", t: tok("S") });
  const put = banned => call("PUT", "/app/voice", { token: tok("S"), body: { sector: "tech", tones: [], samples: [], banned } });
  const r = await put(["LinkedIn", " linkedin ", "LINKEDIN", "  İSTANBUL ", "istanbul", "Işık", "ışık", "kampanya"]);
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body.voice.banned, ["LinkedIn", "İSTANBUL", "Işık", "kampanya"]);
  assert.deepEqual(JSON.parse(db.prepare("SELECT banned FROM brand_voice").get().banned), ["LinkedIn", "İSTANBUL", "Işık", "kampanya"]);
  assert.deepEqual((await call("GET", "/app/voice", { token: tok("S") })).body.voice.banned, ["LinkedIn", "İSTANBUL", "Işık", "kampanya"]);
  // tekrar ölçütü üretimin eşleşmesiyle aynı: "isik" metni "Işık" yasağına zaten takılır, ikinci kez eklenmez; tam genişlik de
  assert.deepEqual((await put(["Işık", "isik", "ＬｉｎｋｅｄＩｎ", "LinkedIn"])).body.voice.banned, ["Işık", "ＬｉｎｋｅｄＩｎ"]);
  assert.equal(banMatch("ışık hızında", ["isik"]), true, "katlama eşleşmesi: tekrar sayılması doğru");
  // görünmez karakterden ibaret kelime bugünkü gibi kabul edilir (doğrulama değişmedi), kendi biçimiyle anahtar olur
  assert.deepEqual((await put(["\u200b", "a"])).body.voice.banned, ["\u200b", "a"]);
  // sınırlar aynı: 40 karakter kabul, 41 değil; boşluk, ayıraç ve sayı 400
  assert.equal((await put(["A".repeat(40)])).status, 200);
  for (const b of [["A".repeat(41)], ["   "], ["a|b"], ["a\nb"], [7], Array.from({ length: 31 }, (_, i) => `k${i}`)])
    assert.deepEqual([(await put(b)).status, (await put(b)).body.error], [400, "voice"], JSON.stringify(b));
  // üretimdeki eşleşme katlanmış metinde: saklanan "LinkedIn" küçük harfli metinde de bulunur
  assert.equal(banMatch("yeni linkedin gönderisi", ["LinkedIn"]), true);
  assert.equal(banMatch("İSTANBUL'da etkinlik", ["istanbul"]), true);
  assert.equal(banMatch("istanbul'da", ["İSTANBUL"]), true);
  // Viral Pro: yeni biçim ("LinkedIn") ile eski saklanan biçim ("lınkedın") aynı denetim listesine iner
  const pro = l => yasakKatla(markaSesiSuz({ tones: [], banned: l }).yasak);
  assert.deepEqual(pro(["LinkedIn", "İSTANBUL"]), pro(["lınkedın", "istanbul"]));
  assert.deepEqual(pro(["LinkedIn", "İSTANBUL"]), ["linkedin", "istanbul"]);
});
