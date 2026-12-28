// node --test src/odeme.test.mjs — app.socialmediacorner.co iyzico aboneliği (src/odeme.js, migrations/0031_abonelik.sql):
// IYZWSv2 imzası (sabit randomKey, query string dışlanır), webhook X-IYZ-SIGNATURE-V3 (doğru/yanlış), olay idempotency'si,
// fiyat planı ref'i → plan/dönem/para, bayrak kapalıyken 503, dönüşte PENDING reddi ve token_hash uyuşmazlığı, iptal, saatlik cron
// dönem sonu mantığı. D1 yerine node:sqlite; iyzico yerine sahte fetch (t.mock.method(globalThis, "fetch")); ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash, createHmac } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('ag yok')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const { odeme, odemeCron, iyzCfg, planBul, iyzImza, webhookImza, iyzEsit, aboneOzet, faturaOku, ayEkle } = await import("./odeme.js");
const worker = (await import("./index.js")).default;
const { iyzicoSecret } = await import("../scripts/iyzico-kurulum.mjs");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const MIG = readdirSync(new URL("../migrations/", import.meta.url)).filter(f => f.endsWith(".sql")).sort();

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

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const PLANLAR = {
  basic_aylik_try: "ref-ba-try", basic_yillik_try: "ref-by-try", pro_aylik_try: "ref-pa-try", pro_yillik_try: "ref-py-try",
  basic_aylik_usd: "ref-ba-usd", basic_yillik_usd: "ref-by-usd", pro_aylik_usd: "ref-pa-usd", pro_yillik_usd: "ref-py-usd",
  test_aylik_try: "ref-test",
};
const IYZ = { ODEME_ENABLED: "1", IYZICO_API_KEY: "canli-anahtar", IYZICO_SECRET: "gizli-deger", IYZICO_MERCHANT_ID: "123456", IYZICO_PLANLAR: JSON.stringify(PLANLAR) };

// smc: yönetici 1 (A, demo), üye 2 (M, demo), üye 3 (E, enterprise)
function freshDb({ tablo = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const f of MIG) {
    if (!tablo && (f.startsWith("0031") || f.startsWith("0049"))) continue;  // 0049 abonelik tablosunu ALTER eder
    try { db.exec(read(`../migrations/${f}`)); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
  }
  const u = (email, plan, t) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, email_verified, plan) VALUES (?, ?, 'Ad', 'brand', 'x', 1, ?)").run(SMC, email, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
    return id;
  };
  u("yonetici@ornek.test", "demo", tok("A"));
  u("uye@ornek.test", "demo", tok("M"));
  u("kurumsal@ornek.test", "enterprise", tok("E"));
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  return db;
}

function setup({ db = freshDb(), env: extra = IYZ } = {}) {
  const env = { DB: d1(db), ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: "socialmediacorner.co,brandcorner.co,app.socialmediacorner.co", GEN_SALT: "t", ...extra };
  const go = async (method, path, { headers = {}, body, origin = APP } = {}) => {
    const req = new Request(`https://api.test${path}`, { method, headers: { "cf-connecting-ip": "10.0.0.1", ...(origin && { origin }), ...headers }, body });
    return odeme(req, new URL(req.url), env, origin, { waitUntil() {} });
  };
  return { db, env, go };
}

// Sahte iyzico: yol → yanıt gövdesi; çağrılar kaydedilir
function iyzMock(t, cevap) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (u, init = {}) => {
    const url = new URL(u);
    calls.push({ path: url.pathname, method: init.method, body: init.body ? JSON.parse(init.body) : null, headers: init.headers });
    const r = cevap(url.pathname, init);
    return new Response(JSON.stringify(r ?? { status: "failure", errorCode: "404" }), { status: 200, headers: { "content-type": "application/json" } });
  });
  return calls;
}

const formBody = o => new URLSearchParams(o).toString();
const FORM = { "content-type": "application/x-www-form-urlencoded" };
const SAYFA_OK = {
  access_token: tok("M"), dil: "tr", plan: "basic", donem: "aylik", para: "try", onbilgi: "1", mesafeli: "1",
  ad: "Ayşe", soyad: "Yılmaz", tel: "0532 123 45 67", adres: "Örnek Mah. Deneme Sok. No: 1", sehir: "İstanbul",
};

// Bekleyen satır (dönüş testi için): token → token_hash
function bekleyen(db, { user = 2, plan = "basic", donem = "aylik", para = "TRY", ref = "ref-ba-try", token = "tok_abcdefghij", yas = "0 hours", dil = "tr" } = {}) {
  return Number(db.prepare(`INSERT INTO abonelik (user_id, plan, donem, para, durum, iyz_plan_ref, token_hash, fatura_json, created_at)
    VALUES (?, ?, ?, ?, 'bekliyor', ?, ?, ?, datetime('now', ?))`).run(user, plan, donem, para, ref, hash(token), JSON.stringify({ dil }), `-${yas}`).lastInsertRowid);
}
const aktif = (db, { user = 2, plan = "basic", donem = "aylik", durum = "aktif", ref = "sub-1", bitis = "+20 days", test = false } = {}) =>
  Number(db.prepare(`INSERT INTO abonelik (user_id, plan, donem, para, durum, iyz_abonelik_ref, iyz_plan_ref, fatura_json, donem_bitis)
    VALUES (?, ?, ?, 'TRY', ?, ?, 'ref-ba-try', ?, datetime('now', ?))`).run(user, plan, donem, durum, ref, JSON.stringify(test ? { test: true } : {}), bitis).lastInsertRowid);
const satir = (db, id) => ({ ...db.prepare("SELECT * FROM abonelik WHERE id = ?").get(id) });
const planOf = (db, id) => db.prepare("SELECT plan FROM users WHERE id = ?").get(id).plan;
const gunFark = (db, id) => db.prepare("SELECT julianday(donem_bitis) - julianday('now') AS g FROM abonelik WHERE id = ?").get(id).g;

// ---- imza ----
test("IYZWSv2: sabit randomKey ile imza bağımsız HMAC hesabıyla aynı; query string dışlanır; başlık base64(apiKey&randomKey&signature)", async () => {
  const c = iyzCfg(IYZ);
  const rnd = "123456789abc", yol = "/v2/subscription/checkoutform/initialize", govde = JSON.stringify({ locale: "tr", a: 1 });
  const beklenen = createHmac("sha256", "gizli-deger").update(rnd + yol + govde).digest("hex");
  const { sig, auth } = await iyzImza(c, rnd, yol, govde);
  assert.equal(sig, beklenen);
  assert.equal((await iyzImza(c, rnd, yol + "?locale=tr&x=1", govde)).sig, beklenen); // query string hariç
  assert.notEqual((await iyzImza(c, "baska-rnd", yol, govde)).sig, beklenen);
  assert.ok(auth.startsWith("IYZWSv2 "));
  assert.equal(Buffer.from(auth.slice(8), "base64").toString(), `apiKey:canli-anahtar&randomKey:${rnd}&signature:${beklenen}`);
  // GET (gövdesiz) aynı kural: randomKey + yol
  assert.equal((await iyzImza(c, rnd, "/v2/subscription/subscriptions/S1?x=y")).sig, createHmac("sha256", "gizli-deger").update(rnd + "/v2/subscription/subscriptions/S1").digest("hex"));
});

test("webhook V3 imzası: merchantId + secret + olay + abonelik + sipariş + müşteri; iyzEsit sabit zamanlı, büyük/küçük harf duyarsız", async () => {
  const c = iyzCfg(IYZ);
  const b = { iyziEventType: "subscription.order.success", subscriptionReferenceCode: "S1", orderReferenceCode: "O1", customerReferenceCode: "C1" };
  const beklenen = createHmac("sha256", "gizli-deger").update("123456" + "gizli-deger" + "subscription.order.successS1O1C1").digest("hex");
  assert.equal(await webhookImza(c, b), beklenen);
  assert.ok(iyzEsit(beklenen.toUpperCase(), beklenen));
  assert.ok(!iyzEsit(beklenen.slice(0, -1) + "0", beklenen.slice(0, -1) + "1"));
  assert.ok(!iyzEsit("", ""));
  assert.ok(!iyzEsit("ab", "abc"));
});

// ---- yapılandırma ----
test("planBul: ref → plan/dönem/para; test planı basic/aylik/try test:true; bilinmeyen null; USD dördü eksikse yalnız TRY", () => {
  const c = iyzCfg(IYZ);
  assert.deepEqual(c.para, ["try", "usd"]);
  assert.deepEqual(planBul(c, "ref-py-try"), { plan: "pro", donem: "yillik", para: "try", tur: "plan" });
  assert.deepEqual(planBul(c, "ref-ba-usd"), { plan: "basic", donem: "aylik", para: "usd", tur: "plan" });
  assert.deepEqual(planBul(c, "ref-test"), { plan: "basic", donem: "aylik", para: "try", test: true });
  assert.equal(planBul(c, "yok"), null);
  assert.equal(planBul(c, ""), null);
  const { basic_aylik_usd, ...eksik } = PLANLAR;
  const c2 = iyzCfg({ ...IYZ, IYZICO_PLANLAR: JSON.stringify(eksik) });
  assert.deepEqual(c2.para, ["try"]);
  assert.equal(planBul(c2, "ref-py-usd"), null);
  // TRY eksik, bozuk JSON, anahtar eksik → kapalı; sandbox anahtarı → sandbox adresi
  const { pro_yillik_try, ...tryEksik } = PLANLAR;
  assert.equal(iyzCfg({ ...IYZ, IYZICO_PLANLAR: JSON.stringify(tryEksik) }), null);
  assert.equal(iyzCfg({ ...IYZ, IYZICO_PLANLAR: "{bozuk" }), null);
  assert.equal(iyzCfg({ ...IYZ, IYZICO_SECRET: "" }), null);
  assert.equal(iyzCfg({ ...IYZ, IYZICO_API_KEY: "sandbox-x" }).base, "https://sandbox-api.iyzipay.com");
  assert.equal(c.base, "https://api.iyzipay.com");
  // 10.12 tek secret IYZICO (Workers Free 64 değişken sınırı): JSON {k,s,m,planlar}; varsa eski 4 secret'tan önce gelir
  const TEK = { ODEME_ENABLED: "1", IYZICO: JSON.stringify({ k: "canli-anahtar", s: "gizli-deger", m: "123456", planlar: PLANLAR }) };
  const t1 = iyzCfg(TEK);
  assert.deepEqual([t1.k, t1.s, t1.m, t1.para, t1.test, t1.sandbox], ["canli-anahtar", "gizli-deger", "123456", ["try", "usd"], "ref-test", false]);
  assert.deepEqual(planBul(t1, "ref-pa-try"), { plan: "pro", donem: "aylik", para: "try", tur: "plan" });
  assert.equal(iyzCfg({ ...IYZ, IYZICO: TEK.IYZICO }).k, "canli-anahtar");
  assert.equal(iyzCfg({ ...IYZ, IYZICO: JSON.stringify({ k: "yeni", s: "y", m: "9", planlar: PLANLAR }) }).k, "yeni");
  // planlar string JSON da olur; bozuk/eksik tek secret → kapalı, eski 4 secret'a düşmez
  assert.ok(iyzCfg({ ODEME_ENABLED: "1", IYZICO: JSON.stringify({ k: "a", s: "b", m: "1", planlar: JSON.stringify(PLANLAR) }) }));
  assert.equal(iyzCfg({ ...IYZ, IYZICO: "{bozuk" }), null);
  assert.equal(iyzCfg({ ...IYZ, IYZICO: "[]" }), null);
  assert.equal(iyzCfg({ ODEME_ENABLED: "1", IYZICO: JSON.stringify({ k: "a", m: "1", planlar: PLANLAR }) }), null);
  assert.equal(iyzCfg({ ODEME_ENABLED: "1", IYZICO: JSON.stringify({ k: "a", s: "b", m: "1" }) }), null);
  assert.equal(iyzCfg({ ODEME_ENABLED: "0", IYZICO: TEK.IYZICO }), null);
  assert.ok(iyzCfg({ ODEME_ENABLED: "0", IYZICO: TEK.IYZICO }, { bayraksiz: true }));
  assert.equal(iyzCfg({ ODEME_ENABLED: "1", IYZICO: JSON.stringify({ k: "sandbox-x", s: "b", m: "1", planlar: PLANLAR }) }).base, "https://sandbox-api.iyzipay.com");
});

test("bayrak kapalıyken: /odeme/durum ve /odeme/sayfa 503 odeme_kapali; dönüş/webhook anahtarla çalışır (bayraksız)", async () => {
  const { go } = setup({ env: { ...IYZ, ODEME_ENABLED: "0" } });
  const r = await go("GET", "/odeme/durum");
  assert.equal(r.status, 503);
  assert.deepEqual(await r.json(), { ok: false, error: "odeme_kapali" });
  const s = await go("POST", "/odeme/sayfa", { headers: FORM, body: formBody(SAYFA_OK) });
  assert.equal(s.status, 503);
  assert.match(await s.text(), /Online ödeme kapalı/);
  assert.ok(iyzCfg({ ...IYZ, ODEME_ENABLED: "0" }, { bayraksiz: true }));
  // Anahtar hiç yoksa da 503; index.js yönlendirmesi üzerinden de aynı
  const env = { DB: d1(freshDb()), ALLOWED_HOSTS: "app.socialmediacorner.co" };
  const w = await worker.fetch(new Request("https://api.test/odeme/durum", { headers: { origin: APP } }), env, { waitUntil() {} });
  assert.equal(w.status, 503);
  assert.equal((await w.json()).error, "odeme_kapali");
});

test("/odeme/durum: açık; para listesi küçük harf; sandbox anahtarında yalnız ?test=1 acik; oturumla son abonelik özeti", async t => {
  const { db, go } = setup();
  let j = await (await go("GET", "/odeme/durum")).json();
  assert.deepEqual([j.ok, j.acik, j.para, j.abonelik], [true, true, ["try", "usd"], null]);
  const id = aktif(db, { ref: "sub-d" });
  j = await (await go("GET", "/odeme/durum", { headers: { authorization: `Bearer ${tok("M")}` } })).json();
  assert.deepEqual([j.abonelik.plan, j.abonelik.donem, j.abonelik.durum], ["basic", "aylik", "aktif"]);
  assert.equal(j.abonelik.donem_bitis, satir(db, id).donem_bitis);
  const sb = setup({ env: { ...IYZ, IYZICO_API_KEY: "sandbox-x" } });
  assert.equal((await (await sb.go("GET", "/odeme/durum")).json()).acik, false);
  assert.equal((await (await sb.go("GET", "/odeme/durum?test=1")).json()).acik, true);
  // Göç uygulanmadan (tablo yok) oturumlu durum çökmez, abonelik null
  const yok = setup({ db: freshDb({ tablo: false }) });
  const y = await yok.go("GET", "/odeme/durum", { headers: { authorization: `Bearer ${tok("M")}` } });
  assert.equal(y.status, 200);
  assert.equal((await y.json()).abonelik, null);
});

// ---- ödeme sayfası ----
test("/odeme/sayfa: başarıda iyzico initialize (ACTIVE, callback, +90 gsm, TCKN yerine 11111111111), bekleyen satır token_hash ile, nonce'lu CSP", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, p => p.endsWith("/checkoutform/initialize") ? { status: "success", token: "tok_init_123456", checkoutFormContent: "<script type=\"text/javascript\">var x=1;</script>" } : null);
  const r = await go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...SAYFA_OK, vkn: "1234567890", firma: "Örnek AŞ" }) });
  assert.equal(r.status, 200);
  const html = await r.text();
  const csp = r.headers.get("content-security-policy");
  const nonce = csp.match(/'nonce-([0-9a-f]+)'/)[1];
  assert.ok(html.includes(`<script nonce="${nonce}" type=`));
  assert.ok(html.includes('<div id="iyzipay-checkout-form" class="responsive">'));
  assert.equal(calls.length, 1);
  const b = calls[0].body;
  assert.deepEqual([b.pricingPlanReferenceCode, b.subscriptionInitialStatus, b.callbackUrl, b.locale], ["ref-ba-try", "ACTIVE", "https://api.socialmediacorner.co/odeme/donus", "tr"]);
  assert.deepEqual([b.customer.gsmNumber, b.customer.identityNumber, b.customer.email], ["+905321234567", "11111111111", "uye@ornek.test"]);
  const s = db.prepare("SELECT * FROM abonelik").get();
  assert.deepEqual([s.user_id, s.plan, s.donem, s.para, s.durum, s.iyz_plan_ref, s.token_hash], [2, "basic", "aylik", "TRY", "bekliyor", "ref-ba-try", hash("tok_init_123456")]);
  const fa = JSON.parse(s.fatura_json);
  assert.deepEqual([fa.vkn, fa.firma, fa.eposta, fa.dil], ["1234567890", "Örnek AŞ", "uye@ornek.test", "tr"]);
  assert.ok(calls[0].headers.authorization.startsWith("IYZWSv2 "));
});

test("/odeme/sayfa ret: başka köken 403, oturumsuz 401, onay kutusu 400, bozuk telefon 400, bilinmeyen plan 400, test planı yalnız yönetici, aktif abonelik 409", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, () => ({ status: "success", token: "tok_x_1234567", checkoutFormContent: "<script></script>" }));
  const post = (o, origin = APP) => go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...SAYFA_OK, ...o }), origin });
  assert.equal((await post({}, "https://kotu.example")).status, 403);
  assert.equal((await post({ access_token: "kisa" })).status, 401);
  assert.equal((await post({ mesafeli: "" })).status, 400);
  assert.equal((await post({ tel: "12345" })).status, 400);
  assert.equal((await post({ tckn: "123" })).status, 400);
  assert.equal((await post({ plan: "enterprise" })).status, 400);
  assert.equal((await post({ plan: "test", test: "1" })).status, 400); // üye
  assert.equal(calls.length, 0);
  assert.equal((await post({ plan: "test", test: "1", access_token: tok("A") })).status, 200); // yönetici
  assert.equal(calls.at(-1).body.pricingPlanReferenceCode, "ref-test");
  aktif(db, { ref: "sub-var" });
  const r = await post({});
  assert.equal(r.status, 409);
  assert.match(await r.text(), /zaten var/);
  // EN + USD: uluslararası telefon kabul
  const en = await post({ dil: "en", para: "usd", tel: "+44 7700 900123", ulke: "United Kingdom", access_token: tok("E") });
  assert.equal(en.status, 200);
  assert.deepEqual([calls.at(-1).body.pricingPlanReferenceCode, calls.at(-1).body.locale, calls.at(-1).body.customer.billingAddress.country], ["ref-ba-usd", "en", "United Kingdom"]);
});

test("faturaOku: 05xx → +905xx, 905xx → +905xx, TRY'de yabancı numara ret; adres en az 10", () => {
  const f = o => new URLSearchParams({ ad: "Ali", soyad: "Kaya", adres: "Uzun bir adres satırı", sehir: "Ankara", ...o });
  assert.equal(faturaOku(f({ tel: "05321234567" }), "tr", "try").gsm, "+905321234567");
  assert.equal(faturaOku(f({ tel: "905321234567" }), "tr", "try").gsm, "+905321234567");
  assert.ok(faturaOku(f({ tel: "+447700900123" }), "tr", "try").hata);
  assert.equal(faturaOku(f({ tel: "+447700900123" }), "en", "usd").gsm, "+447700900123");
  assert.ok(faturaOku(f({ tel: "05321234567", adres: "kısa" }), "tr", "try").hata);
});

// ---- dönüş ----
test("/odeme/donus: PENDING reddedilir (hata, plan açılmaz); ACTIVE → aktif + users.plan + perm_log; ikinci dönüş tamam, değişiklik yok", async t => {
  const { db, go } = setup();
  const id = bekleyen(db);
  let durum = "PENDING";
  const calls = iyzMock(t, p => p === "/v2/subscription/checkoutform/tok_abcdefghij"
    ? { status: "success", data: { subscriptionStatus: durum, referenceCode: "sub-yeni", customerReferenceCode: "cus-1", pricingPlanReferenceCode: "ref-ba-try", startDate: Date.now() } } : null);
  let r = await go("POST", "/odeme/donus", { headers: FORM, body: formBody({ token: "tok_abcdefghij" }), origin: null });
  assert.equal(r.status, 303);
  assert.equal(r.headers.get("location"), `${APP}/hesap/ayarlar?odeme=hata`);
  assert.equal(satir(db, id).durum, "bekliyor");
  assert.equal(planOf(db, 2), "demo");
  durum = "ACTIVE";
  r = await go("GET", "/odeme/donus?token=tok_abcdefghij", { origin: null });
  assert.equal(r.headers.get("location"), `${APP}/hesap/ayarlar?odeme=tamam`);
  const s = satir(db, id);
  assert.deepEqual([s.durum, s.iyz_abonelik_ref, s.iyz_musteri_ref], ["aktif", "sub-yeni", "cus-1"]);
  const g = gunFark(db, id);
  assert.ok(g > 27 && g < 32, `aylık bitiş ~1 ay: ${g}`);
  assert.equal(planOf(db, 2), "basic");
  assert.equal(db.prepare("SELECT perm FROM perm_log WHERE user_id = 2").get().perm, "odeme:basic_aylik");
  const n = calls.length;
  r = await go("GET", "/odeme/donus?token=tok_abcdefghij", { origin: null });
  assert.equal(r.headers.get("location"), `${APP}/hesap/ayarlar?odeme=tamam`);
  assert.equal(calls.length, n); // iyzico'ya yeniden sorulmaz
  assert.equal(db.prepare("SELECT count(*) AS n FROM perm_log WHERE user_id = 2").get().n, 1);
});

test("/odeme/donus: token_hash uyuşmazlığı, 3 saatten eski satır, plan uyuşmazlığı reddedilir; EN satır EN ayarlara döner; enterprise planı korunur", async t => {
  const { db, go } = setup();
  let ref = "ref-ba-try";
  const calls = iyzMock(t, p => p.startsWith("/v2/subscription/checkoutform/")
    ? { status: "success", data: { subscriptionStatus: "ACTIVE", referenceCode: "sub-" + p.split("/").pop(), pricingPlanReferenceCode: ref } } : null);
  bekleyen(db, { token: "tok_dogru_1234" });
  let r = await go("GET", "/odeme/donus?token=tok_yanlis_1234", { origin: null });
  assert.equal(r.headers.get("location"), `${APP}/hesap/ayarlar?odeme=hata`);
  assert.equal(calls.length, 0); // eşleşmeyen token iyzico'ya sorulmaz
  bekleyen(db, { token: "tok_eski_12345", yas: "4 hours" });
  r = await go("GET", "/odeme/donus?token=tok_eski_12345", { origin: null });
  assert.match(r.headers.get("location"), /odeme=hata$/);
  assert.equal(calls.length, 0);
  ref = "ref-py-try"; // satır basic/aylik, iyzico pro/yillik diyor
  r = await go("GET", "/odeme/donus?token=tok_dogru_1234", { origin: null });
  assert.match(r.headers.get("location"), /odeme=hata$/);
  assert.equal(planOf(db, 2), "demo");
  ref = "ref-ba-try";
  const en = bekleyen(db, { user: 3, token: "tok_en_123456", dil: "en" });
  r = await go("GET", "/odeme/donus?token=tok_en_123456", { origin: null });
  assert.equal(r.headers.get("location"), `${APP}/en/hesap/settings?odeme=tamam`);
  assert.equal(satir(db, en).durum, "aktif");
  assert.equal(planOf(db, 3), "enterprise");
  assert.match((await go("GET", "/odeme/donus?token=x", { origin: null })).headers.get("location"), /odeme=hata$/);
});

// ---- webhook ----
async function webhookIstek(go, env, b, imza) {
  const c = iyzCfg(env, { bayraksiz: true });
  const sig = imza ?? await webhookImza(c, b);
  return go("POST", "/odeme/webhook", { headers: { "content-type": "application/json", "x-iyz-signature-v3": sig }, body: JSON.stringify({ merchantId: "123456", ...b }), origin: null });
}

test("webhook: yanlış imza 401 ve değişiklik yok; doğru imza success ≤7 gün kaldıysa bir dönem uzatır; aynı olay ikinci kez yok sayılır", async () => {
  const { db, env, go } = setup();
  const id = aktif(db, { ref: "sub-w", bitis: "+3 days" });
  const b = { iyziEventType: "subscription.order.success", subscriptionReferenceCode: "sub-w", orderReferenceCode: "ord-1", customerReferenceCode: "cus-1" };
  const once = satir(db, id).donem_bitis;
  let r = await webhookIstek(go, env, b, "00".repeat(32));
  assert.equal(r.status, 401);
  assert.equal(satir(db, id).donem_bitis, once);
  r = await webhookIstek(go, env, b);
  assert.equal(r.status, 200);
  const g1 = gunFark(db, id);
  assert.ok(g1 > 30 && g1 < 35, `bir ay uzadı: ${g1}`);
  assert.equal(planOf(db, 2), "basic");
  const sonra = satir(db, id).donem_bitis;
  r = await webhookIstek(go, env, b); // iyzico tekrar denemesi
  assert.equal(r.status, 200);
  assert.equal(satir(db, id).donem_bitis, sonra);
  assert.equal(db.prepare("SELECT count(*) AS n FROM odeme_olay").get().n, 1);
  // İlk siparişin webhook'u (bitişe 20+ gün): dönem iki kez uzamaz
  const id2 = aktif(db, { user: 1, ref: "sub-ilk", bitis: "+29 days" });
  const ilk = satir(db, id2).donem_bitis;
  await webhookIstek(go, env, { ...b, subscriptionReferenceCode: "sub-ilk", orderReferenceCode: "ord-ilk" });
  assert.equal(satir(db, id2).donem_bitis, ilk);
});

test("webhook: failure → odenmedi (bir kez); abonelik dışı/bozuk gövde ve bilinmeyen ref 200", async () => {
  const { db, env, go } = setup();
  const id = aktif(db, { ref: "sub-f" });
  const b = { iyziEventType: "subscription.order.failure", subscriptionReferenceCode: "sub-f", orderReferenceCode: "ord-f", customerReferenceCode: "cus-f" };
  assert.equal((await webhookIstek(go, env, b)).status, 200);
  assert.equal(satir(db, id).durum, "odenmedi");
  // sonra başarılı yenileme → aktif; aynı failure tekrar gelirse geri çevrilmez
  await webhookIstek(go, env, { ...b, iyziEventType: "subscription.order.success", orderReferenceCode: "ord-s" });
  assert.equal(satir(db, id).durum, "aktif");
  await webhookIstek(go, env, b);
  assert.equal(satir(db, id).durum, "aktif");
  assert.equal((await webhookIstek(go, env, { ...b, subscriptionReferenceCode: "bilinmeyen" })).status, 200);
  const direct = await go("POST", "/odeme/webhook", { headers: { "content-type": "application/json" }, body: JSON.stringify({ paymentId: "1", status: "SUCCESS" }), origin: null });
  assert.equal(direct.status, 200);
  const bozuk = await go("POST", "/odeme/webhook", { body: "{bozuk", origin: null });
  assert.equal(bozuk.status, 200);
});

// ---- iptal ----
test("/odeme/iptal: iyzico iptal başarılıysa durum iptal + özet; iyzico reddederse 502 ve satır aktif; abonelik yoksa 404; başka köken 403", async t => {
  const { db, go } = setup();
  const id = aktif(db, { ref: "sub-i" });
  let basari = false;
  const calls = iyzMock(t, p => p === "/v2/subscription/subscriptions/sub-i/cancel" && basari ? { status: "success" } : { status: "failure", errorCode: "1" });
  const auth = { authorization: `Bearer ${tok("M")}` };
  let r = await go("POST", "/odeme/iptal", { headers: auth });
  assert.equal(r.status, 502);
  assert.equal(satir(db, id).durum, "aktif");
  basari = true;
  r = await go("POST", "/odeme/iptal", { headers: auth });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.abonelik.durum, "iptal");
  assert.ok(j.abonelik.iptal_zaman);
  assert.equal(planOf(db, 2), "demo"); // plan dönem sonuna kadar değişmez (burada zaten demo'ydu)
  assert.equal(calls.at(-1).method, "POST");
  assert.equal((await go("POST", "/odeme/iptal", { headers: auth })).status, 404);
  assert.equal((await go("POST", "/odeme/iptal", { headers: auth, origin: "https://kotu.example" })).status, 403);
  assert.equal((await go("POST", "/odeme/iptal")).status, 401);
});

// ---- cron ----
test("odemeCron: iptal/ödenmedi + 3 gün geçmiş → bitti, plan demo, perm_log; süresi süren dokunulmaz; test satırı plan düşürmez; eski bekleyen silinir", async () => {
  const db = freshDb();
  const { env } = setup({ db, env: {} }); // anahtarsız: yalnız 1. adım
  db.prepare("UPDATE users SET plan = 'pro' WHERE id = 2").run();
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  const bitecek = aktif(db, { user: 2, plan: "pro", durum: "iptal", ref: "c1", bitis: "-5 days" });
  const suren = aktif(db, { user: 1, plan: "basic", durum: "iptal", ref: "c2", bitis: "-1 days" });
  const testSatir = aktif(db, { user: 3, plan: "basic", durum: "odenmedi", ref: "c3", bitis: "-10 days", test: true });
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 3").run();
  const eski = bekleyen(db, { token: "tok_eski_bekleyen", yas: "8 days" });
  const yeni = bekleyen(db, { token: "tok_yeni_bekleyen" });
  const out = await odemeCron(env, { sub: 6, d1: 14 });
  assert.ok(out.d1 <= 14 && out.sub === 0);
  assert.equal(satir(db, bitecek).durum, "bitti");
  assert.equal(planOf(db, 2), "demo");
  assert.equal(satir(db, suren).durum, "iptal");
  assert.equal(planOf(db, 1), "basic");
  assert.equal(satir(db, testSatir).durum, "bitti");
  assert.equal(planOf(db, 3), "basic"); // test aboneliği plan düşürmez
  assert.deepEqual(db.prepare("SELECT user_id FROM perm_log WHERE perm = 'odeme:bitti' ORDER BY user_id").all().map(r => r.user_id), [2, 3]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM abonelik WHERE id = ?").get(eski).n, 0);
  assert.equal(satir(db, yeni).durum, "bekliyor");
  // ikinci çalıştırma: yeni bir şey yok
  await odemeCron(env, { sub: 6, d1: 14 });
  assert.equal(db.prepare("SELECT count(*) AS n FROM perm_log WHERE perm = 'odeme:bitti'").get().n, 2);
});

test("odemeCron: başka geçerli aboneliği olanın planı düşmez; webhook'u kaçmış aktif satır iyzico'dan teyit (ACTIVE uzar, CANCELED odenmedi); bütçe aşılmaz", async t => {
  const db = freshDb();
  const { env } = setup({ db });
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 2").run();
  const eski = aktif(db, { user: 2, plan: "basic", durum: "iptal", ref: "e1", bitis: "-10 days" });
  aktif(db, { user: 2, plan: "basic", durum: "aktif", ref: "e2", bitis: "+20 days" });
  const kacan = aktif(db, { user: 1, ref: "k-aktif", bitis: "-4 days" });
  const kapanan = aktif(db, { user: 3, ref: "k-iptal", bitis: "-5 days" });
  const calls = iyzMock(t, p => p === "/v2/subscription/subscriptions/k-aktif" ? { status: "success", data: { items: [{ subscriptionStatus: "ACTIVE" }] } }
    : p === "/v2/subscription/subscriptions/k-iptal" ? { status: "success", data: { subscriptionStatus: "CANCELED" } } : null);
  const out = await odemeCron(env, { sub: 6, d1: 14 });
  assert.equal(satir(db, eski).durum, "bitti");
  assert.equal(planOf(db, 2), "basic");
  assert.equal(satir(db, kacan).durum, "aktif");
  assert.ok(gunFark(db, kacan) > 20);
  assert.equal(satir(db, kapanan).durum, "odenmedi");
  assert.equal(out.sub, 2);
  assert.equal(calls.length, 2);
  assert.ok(out.d1 <= 14);
  // Bütçe: sub 0 → iyzico'ya hiç gidilmez; d1 < 5 → hiçbir şey
  const db2 = freshDb();
  aktif(db2, { ref: "z", bitis: "-4 days" });
  const n = calls.length;
  await odemeCron({ ...env, DB: d1(db2) }, { sub: 0, d1: 14 });
  assert.equal(calls.length, n);
  assert.deepEqual(await odemeCron({ ...env, DB: d1(db2) }, { sub: 6, d1: 4 }), { sub: 0, d1: 0 });
  // Tablo yoksa sessiz
  assert.deepEqual(await odemeCron({ ...env, DB: d1(freshDb({ tablo: false })) }), { sub: 0, d1: 1 });
});

test("aboneOzet ve ayEkle: bekleyen sayılmaz; ay sonu taşmaz", async () => {
  const db = freshDb();
  const env = { DB: d1(db) };
  bekleyen(db);
  assert.equal(await aboneOzet(env, 2), null);
  aktif(db, { ref: "o1" });
  assert.equal((await aboneOzet(env, 2)).durum, "aktif");
  assert.equal(new Date(ayEkle(Date.UTC(2027, 0, 31), 1)).toISOString().slice(0, 10), "2027-02-28");
  assert.equal(new Date(ayEkle(Date.UTC(2028, 0, 31), 1)).toISOString().slice(0, 10), "2028-02-29");
  assert.equal(new Date(ayEkle(Date.UTC(2027, 2, 15), 12)).toISOString().slice(0, 10), "2028-03-15");
});

// ---- inceleme düzeltmeleri: çift abonelik, silinmiş hesap, yarış, iptal teyidi, platform bağları ----
const checkoutCevap = (iptalOk = () => true, durum = () => null) => p => {
  if (p.startsWith("/v2/subscription/checkoutform/")) {
    const tk = p.split("/").pop();
    return { status: "success", data: { subscriptionStatus: "ACTIVE", referenceCode: "sub-" + tk, customerReferenceCode: "cus-x", pricingPlanReferenceCode: tk.startsWith("tok_pro") ? "ref-pa-try" : "ref-ba-try" } };
  }
  if (p.endsWith("/cancel")) return iptalOk(p) ? { status: "success" } : null;
  if (p.startsWith("/v2/subscription/subscriptions/")) return durum(p);
  return null;
};
const izinler = (db, u) => db.prepare("SELECT perm FROM perm_log WHERE user_id = ? ORDER BY id").all(u).map(r => r.perm);
// D1 sarmalayıcı: koşula uyan SELECT'in first() sonucu değiştirilir (iki sekme/iki dönüş yarışını taklit eder)
function sarmala(env, kosul, sonuc) {
  return { ...env, DB: { ...env.DB, prepare: sql => {
    const s = env.DB.prepare(sql);
    if (!kosul(sql)) return s;
    return { bind: (...a) => ({ ...s.bind(...a), first: async () => sonuc(await s.bind(...a).first()) }) };
  } } };
}
const donusIle = async (env, token) => {
  const req = new Request(`https://api.test/odeme/donus?token=${token}`);
  return (await odeme(req, new URL(req.url), env, null, { waitUntil() {} })).headers.get("location");
};

test("/odeme/donus çift abonelik: başka sekmede ödenmiş abonelik varken ikinci ACTIVE iyzico'da iptal, satır bitti, plan değişmez; iptal olmazsa satır ref'iyle aktif", async t => {
  const { db, go } = setup();
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 2").run();
  aktif(db, { ref: "sub-ilk" });
  let iptalOk = true;
  const calls = iyzMock(t, checkoutCevap(() => iptalOk));
  const id = bekleyen(db, { plan: "pro", ref: "ref-pa-try", token: "tok_pro_ikinci" });
  let r = await go("GET", "/odeme/donus?token=tok_pro_ikinci", { origin: null });
  assert.match(r.headers.get("location"), /odeme=hata$/);
  assert.ok(calls.some(c => c.path === "/v2/subscription/subscriptions/sub-tok_pro_ikinci/cancel" && c.method === "POST"));
  let s = satir(db, id);
  assert.deepEqual([s.durum, s.iyz_abonelik_ref, !!s.iptal_zaman], ["bitti", "sub-tok_pro_ikinci", true]);
  assert.equal(planOf(db, 2), "basic");
  assert.deepEqual(izinler(db, 2), ["odeme:fazla_cift"]);
  // iyzico iptali reddeder (ve abonelik okunamaz): satır ref'iyle aktif kalır (iptal ucu/hesap silme görür), plan yine değişmez
  iptalOk = false;
  const id2 = bekleyen(db, { plan: "pro", ref: "ref-pa-try", token: "tok_pro_ucuncu" });
  r = await go("GET", "/odeme/donus?token=tok_pro_ucuncu", { origin: null });
  assert.match(r.headers.get("location"), /odeme=hata$/);
  s = satir(db, id2);
  assert.deepEqual([s.durum, s.iyz_abonelik_ref, s.iptal_zaman], ["aktif", "sub-tok_pro_ucuncu", null]);
  assert.ok(calls.some(c => c.path === "/v2/subscription/subscriptions/sub-tok_pro_ucuncu" && c.method === "GET"));
  assert.equal(planOf(db, 2), "basic");
  assert.deepEqual(izinler(db, 2), ["odeme:fazla_cift", "odeme:fazla_cift_iptalsiz"]);
});

test("/odeme/donus yarış: ön denetimden sonra öbür sekme aktif olursa batch satırı değiştirmez (NOT EXISTS), perm_log/users yazılmaz, fazla abonelik iptal", async t => {
  const { db, env } = setup();
  const calls = iyzMock(t, checkoutCevap());
  aktif(db, { ref: "sub-oteki" });
  const id = bekleyen(db, { plan: "pro", ref: "ref-pa-try", token: "tok_pro_yaris" });
  const kor = sarmala(env, sql => sql.startsWith("SELECT id FROM abonelik WHERE user_id = ? AND id <> ?"), () => null);
  assert.match(await donusIle(kor, "tok_pro_yaris"), /odeme=hata$/);
  assert.equal(satir(db, id).durum, "bitti");
  assert.equal(planOf(db, 2), "demo"); // users UPDATE changes() > 0 koşuluna takıldı
  assert.deepEqual(izinler(db, 2), ["odeme:fazla_cift"]);
  assert.ok(calls.some(c => c.path.endsWith("/sub-tok_pro_yaris/cancel")));
});

test("/odeme/donus yarış: aynı token'ın iki dönüşü (ikincisi eski bekliyor satırını okur) perm_log'u ikilemez, planı yeniden yazmaz, tamam döner", async t => {
  const { db, env, go } = setup();
  const calls = iyzMock(t, checkoutCevap());
  const id = bekleyen(db, { token: "tok_cift_donus" });
  const eski = satir(db, id);
  assert.match((await go("GET", "/odeme/donus?token=tok_cift_donus", { origin: null })).headers.get("location"), /odeme=tamam$/);
  assert.equal(planOf(db, 2), "basic");
  db.prepare("UPDATE users SET plan = 'demo' WHERE id = 2").run(); // ikinci dönüş users'a yazarsa görünür
  const bayat = sarmala(env, sql => sql.startsWith("SELECT * FROM abonelik WHERE token_hash"), () => eski);
  assert.match(await donusIle(bayat, "tok_cift_donus"), /odeme=tamam$/);
  assert.deepEqual(izinler(db, 2), ["odeme:basic_aylik"]);
  assert.equal(planOf(db, 2), "demo");
  assert.ok(!calls.some(c => c.path.endsWith("/cancel")));
});

test("/odeme/donus silinmiş hesap: ödeme dönüşü gelirse abonelik iyzico'da iptal, satır bitti, users satırı oluşmaz", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, checkoutCevap());
  const id = bekleyen(db, { token: "tok_silinen_1" });
  db.prepare("DELETE FROM sessions WHERE user_id = 2").run();
  db.prepare("DELETE FROM users WHERE id = 2").run();
  assert.match((await go("GET", "/odeme/donus?token=tok_silinen_1", { origin: null })).headers.get("location"), /odeme=hata$/);
  assert.ok(calls.some(c => c.path.endsWith("/sub-tok_silinen_1/cancel")));
  assert.equal(satir(db, id).durum, "bitti");
  assert.deepEqual(izinler(db, 2), ["odeme:fazla_hesap_yok"]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE id = 2").get().n, 0);
});

test("/odeme/iptal: iyzico iptali reddeder ama abonelik zaten CANCELED/EXPIRED ise başarı; ACTIVE ise 502", async t => {
  const { db, go } = setup();
  const id = aktif(db, { ref: "sub-z" });
  let durum = "ACTIVE";
  iyzMock(t, checkoutCevap(() => false, () => ({ status: "success", data: { items: [{ subscriptionStatus: durum }] } })));
  const auth = { authorization: `Bearer ${tok("M")}` };
  assert.equal((await go("POST", "/odeme/iptal", { headers: auth })).status, 502);
  assert.equal(satir(db, id).durum, "aktif");
  durum = "CANCELED";
  const r = await go("POST", "/odeme/iptal", { headers: auth });
  assert.equal(r.status, 200);
  assert.equal((await r.json()).abonelik.durum, "iptal");
  const id2 = aktif(db, { ref: "sub-y" });
  durum = "EXPIRED";
  assert.equal((await go("POST", "/odeme/iptal", { headers: auth })).status, 200);
  assert.equal(satir(db, id2).durum, "iptal");
});

// ---- platform bağları (platform.js): /auth/me abonelik, yönetimde plan uyarısı, hesap silme / yönetimden silme 409 kapısı ----
const { platform } = await import("./platform.js");
async function parolaKoy(db, id, pw) {
  const { pbkdf2Sync } = await import("node:crypto");
  const salt = Buffer.alloc(16, 7);
  db.prepare("UPDATE users SET pass = ? WHERE id = ?").run(`pbkdf2$10000$${salt.toString("base64url")}$${pbkdf2Sync(pw, salt, 10000, 32, "sha256").toString("base64url")}`, id);
}
function platformKur(db, extra = IYZ) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: "socialmediacorner.co,app.socialmediacorner.co", GEN_SALT: "t", ...extra };
  return async (method, path, { token, body } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", ...(token && { authorization: `Bearer ${token}` }) };
    const req = new Request(`https://api.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const res = await platform(req, new URL(req.url), env, APP, async () => {});
    return { status: res.status, body: await res.json() };
  };
}

test("platform: /auth/me abonelik özeti; yönetimde plan değişikliği aktif abonelikte uyari: aktif_abonelik, yoksa uyarı yok", async () => {
  const db = freshDb();
  const call = platformKur(db);
  assert.equal((await call("GET", "/auth/me", { token: tok("M") })).body.user.abonelik, undefined);
  aktif(db, { ref: "sub-me" });
  const me = await call("GET", "/auth/me", { token: tok("M") });
  assert.equal(me.status, 200);
  assert.deepEqual([me.body.user.abonelik.plan, me.body.user.abonelik.durum], ["basic", "aktif"]);
  const p = await call("POST", "/app/admin/2/plan", { token: tok("A"), body: { plan: "pro" } });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.equal(p.body.uyari, "aktif_abonelik");
  const q = await call("POST", "/app/admin/3/plan", { token: tok("A"), body: { plan: "pro" } });
  assert.equal(q.status, 200);
  assert.equal(q.body.uyari, undefined);
});

test("platform: hesap silme iyzico iptali olmazsa 409 abonelik_iptal_edilemedi (hesap kalır), olursa hesap silinir, abonelik satırı iptal olarak kalır", async t => {
  const db = freshDb();
  await parolaKoy(db, 2, "parola-12345");
  const id = aktif(db, { ref: "sub-sil" });
  let iptalOk = false;
  iyzMock(t, checkoutCevap(() => iptalOk));
  // anahtar yoksa da 409
  let r = await platformKur(db, {})("POST", "/app/account/delete", { token: tok("M"), body: { password: "parola-12345" } });
  assert.deepEqual([r.status, r.body.error], [409, "abonelik_iptal_edilemedi"]);
  const call = platformKur(db);
  r = await call("POST", "/app/account/delete", { token: tok("M"), body: { password: "parola-12345" } });
  assert.deepEqual([r.status, r.body.error], [409, "abonelik_iptal_edilemedi"]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE id = 2").get().n, 1);
  assert.equal(satir(db, id).durum, "aktif");
  iptalOk = true;
  r = await call("POST", "/app/account/delete", { token: tok("M"), body: { password: "parola-12345" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE id = 2").get().n, 0);
  assert.equal(satir(db, id).durum, "iptal");
});

test("platform: yönetimden silme aynı 409 kapısı; iptal olunca kullanıcı silinir", async t => {
  const db = freshDb();
  const id = aktif(db, { user: 3, ref: "sub-yon" });
  let iptalOk = false;
  iyzMock(t, checkoutCevap(() => iptalOk));
  const call = platformKur(db);
  let r = await call("POST", "/app/admin/3/delete", { token: tok("A"), body: {} });
  assert.deepEqual([r.status, r.body.error], [409, "abonelik_iptal_edilemedi"]);
  assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE id = 3").get().n, 1);
  iptalOk = true;
  r = await call("POST", "/app/admin/3/delete", { token: tok("A"), body: {} });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(db.prepare("SELECT count(*) AS n FROM users WHERE id = 3").get().n, 0);
  assert.equal(satir(db, id).durum, "iptal");
});

test("iyzico kurulum: kurulum betiğinin yazdığı tek secret IYZICO worker'ın iyzCfg'si tarafından okunur", () => {
  const planlar = { basic_aylik_try: "r1", basic_yillik_try: "r2", pro_aylik_try: "r3", pro_yillik_try: "r4", test_aylik_try: "r5" };
  const env = { ODEME_ENABLED: "1", IYZICO: iyzicoSecret("anahtar", "gizli", "123", planlar) };
  const c = iyzCfg(env);
  assert.ok(c);
  assert.equal(c.base, "https://api.iyzipay.com");
  assert.equal(c.k, "anahtar");
  assert.equal(c.m, "123");
  assert.deepEqual(planBul(c, "r4"), { plan: "pro", donem: "yillik", para: "try", tur: "plan" });
  assert.deepEqual(planBul(c, "r5"), { plan: "basic", donem: "aylik", para: "try", test: true });
  assert.equal(planBul(c, "yok"), null);
});

// ---- fyux11: sunucu ödeme ve ret sayfaları (marka başlığı, koyu tema, 44 px düğme, "Forma dön") ----
const { sayfa, formaDon, odemeHtml, METIN, LOGO_HARF, LOGO_KOSE } = await import("./odeme.js");
const birincil = html => [...html.matchAll(/<a class="od-b" data-ck-birincil href="([^"]+)">([^<]+)<\/a>/g)].map(m => [m[1].replace(/&amp;/g, "&"), m[2]]);
const ESKI_SAYFA_CSP = "default-src 'none'; style-src 'unsafe-inline'; img-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'";

test("fyux11 400 ret: birincil 'Forma dön' seçimi taşır (TR /odeme, EN /en/checkout); 'Planlara dön' ikincil; sayfada tek data-ck-birincil", async t => {
  const { go } = setup();
  const calls = iyzMock(t, () => null);
  const post = o => go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...SAYFA_OK, plan: "pro", donem: "yillik", ...o }) });
  // onay kutusu
  let r = await post({ mesafeli: "" });
  assert.equal(r.status, 400);
  let html = await r.text();
  assert.deepEqual(birincil(html), [[`${APP}/odeme?plan=pro&donem=yillik`, "Forma dön"]]);
  assert.equal((html.match(/ data-ck-birincil href=/g) || []).length, 1, "tek birincil öğe");
  assert.ok(html.includes(`<a class="od-b" href="${APP}/fiyatlar">Planlara dön</a>`), "Planlara dön ikincil (dolgusuz)");
  assert.ok(html.indexOf("Forma dön") < html.indexOf("Planlara dön"), "birincil önce");
  // EN: /en/checkout + "Back to the form"
  r = await post({ dil: "en", para: "usd", tel: "+44 7700 900123", onbilgi: "" });
  assert.equal(r.status, 400);
  html = await r.text();
  assert.deepEqual(birincil(html), [[`${APP}/en/checkout?plan=pro&donem=yillik`, "Back to the form"]]);
  assert.ok(html.includes(`<a class="od-b" href="${APP}/en/pricing">Back to plans</a>`));
  // fatura hatası (400) da forma döndürür
  r = await post({ tel: "12345", donem: "aylik", plan: "basic" });
  assert.equal(r.status, 400);
  assert.deepEqual(birincil(await r.text()), [[`${APP}/odeme?plan=basic&donem=aylik`, "Forma dön"]]);
  // plan bulunamadı (400): forma dönmek aynı rete döngü → birincil yok, "Planlara dön" + İletişim eşit
  for (const o of [{ plan: "enterprise" }, { donem: "haftalik" }, { plan: "test" }]) {
    r = await post(o);
    assert.equal(r.status, 400, "ret kodu aynı");
    html = await r.text();
    assert.match(html, /<h1>Plan bulunamadı<\/h1>/);
    assert.equal(birincil(html).length, 0, JSON.stringify(o));
    assert.ok(html.includes(`<a class="od-b" href="${APP}/fiyatlar">Planlara dön</a>`));
  }
  // bozuk gövde (400 istek): seçim yok → yalın /odeme
  r = await go("POST", "/odeme/sayfa", { headers: { "content-type": "multipart/form-data; boundary=x" }, body: "bozuk" });
  assert.equal(r.status, 400);
  assert.deepEqual(birincil(await r.text()), [[`${APP}/odeme`, "Forma dön"]]);
  assert.equal(calls.length, 0, "ret yolunda iyzico çağrılmaz");
});

test("fyux11 formaDon: yalnız §1 beyaz listesi (plan basic|pro, donem aylik|yillik, urun, paket ∈ PAKET); liste dışı düşer; Referer kullanılmaz; yol sabit", async t => {
  const f = o => new URLSearchParams(o);
  assert.equal(formaDon(f({ plan: "pro", donem: "yillik" }), "tr"), `${APP}/odeme?plan=pro&donem=yillik`);
  assert.equal(formaDon(f({ plan: "basic", donem: "aylik" }), "en"), `${APP}/en/checkout?plan=basic&donem=aylik`);
  assert.equal(formaDon(f({ plan: "test", donem: "haftalik" }), "tr"), `${APP}/odeme`, "test planı ve bilinmeyen dönem düşer");
  assert.equal(formaDon(f({ plan: "pro&r=https://kotu.example", donem: "yillik\"><b>" }), "tr"), `${APP}/odeme`, "değer kaçışı yok: liste dışı düşer");
  assert.equal(formaDon(f({ plan: "pro", r: "https://kotu.example", next: "//kotu.example", test: "1", access_token: tok("M"), ad: "Ayşe" }), "tr"),
    `${APP}/odeme?plan=pro`, "öteki alanlar (yönlendirme, test, jeton, kişisel veri) taşınmaz");
  assert.equal(formaDon(f({ plan: "viral", donem: "yillik" }), "tr"), `${APP}/odeme?urun=ek`, "ek paket (plan=viral) → urun=ek");
  assert.equal(formaDon(f({ paket: "vr_besli", plan: "pro" }), "en", true), `${APP}/en/checkout?urun=paket&paket=vr_besli`, "paket ucu: plan taşınmaz");
  assert.equal(formaDon(f({ paket: "__proto__" }), "tr", true), `${APP}/odeme?urun=paket`, "paket liste dışı düşer");
  assert.equal(formaDon(null, "tr"), `${APP}/odeme`);
  assert.equal(formaDon(f({ plan: "pro" }), "de"), `${APP}/odeme?plan=pro`, "en dışı dil → TR yolu");
  for (const u of [formaDon(f({ plan: "pro" }), "tr"), formaDon(f({}), "en", true)]) assert.match(u, /^https:\/\/app\.socialmediacorner\.co\/(odeme|en\/checkout)(\?|$)/);
  // Referer başka bir seçim söylese de adres yalnız form alanlarından kurulur
  const { go } = setup();
  iyzMock(t, () => null);
  const r = await go("POST", "/odeme/sayfa", { headers: { ...FORM, referer: `${APP}/odeme?plan=basic&donem=aylik&r=https://kotu.example` }, body: formBody({ ...SAYFA_OK, plan: "pro", donem: "yillik", onbilgi: "" }) });
  assert.equal(r.status, 400);
  assert.deepEqual(birincil(await r.text()), [[`${APP}/odeme?plan=pro&donem=yillik`, "Forma dön"]]);
});

test("fyux11 değişmeyenler: ret kodları + metinler (METIN özeti), 'Forma dön' yalnız 400'de, sonuç sayfası CSP'si ve başlıkları aynı", async t => {
  // METIN (yeni 'forma' dizesi hariç) fyux11 öncesiyle birebir: siz dili, ret ve fatura metinleri K19'a kadar değişmez
  const kopya = JSON.parse(JSON.stringify(METIN));
  delete kopya.tr.forma; delete kopya.en.forma;
  assert.equal(createHash("sha256").update(JSON.stringify(kopya)).digest("hex"), "f601f83be988985845ed773915abf867685ea2b4601ff9b7166adb8c8823100c");
  assert.deepEqual([METIN.tr.forma, METIN.en.forma], ["Forma dön", "Back to the form"]);
  // Başlık + gövde metni aynen, kaçışlı
  for (const dil of ["tr", "en"]) for (const k of ["kapali", "istek", "oturum", "dogrula", "plan", "onay", "aktif", "cok", "hata", "ekKapali", "viralKapali", "anaPlanYok", "ekVar"]) {
    const [b, g] = METIN[dil][k];
    const html = await sayfa(dil, METIN[dil][k], 400).text();
    const esc = s => s.replace(/&/g, "&amp;").replace(/'/g, "&#39;");
    assert.ok(html.includes(`<h1>${esc(b)}</h1><p>${esc(g)}</p>`), `${dil}.${k}`);
    assert.ok(html.includes(`<title>${esc(b)} · Social Media Corner</title>`));
    assert.equal(birincil(html).length, 0, "forma verilmeyince birincil yok");
  }
  const s = sayfa("tr", METIN.tr.oturum, 401);
  assert.equal(s.status, 401);
  assert.deepEqual(Object.fromEntries(s.headers), { "content-type": "text/html; charset=utf-8", "cache-control": "no-store", "x-robots-tag": "noindex", "referrer-policy": "no-referrer", "content-security-policy": ESKI_SAYFA_CSP });
  // Uçtan: 401 / 409 / 503 / 403 sayfalarında Forma dön yok, kodlar aynı
  const { db, go } = setup();
  iyzMock(t, () => null);
  const post = (o, origin = APP) => go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...SAYFA_OK, ...o }), origin });
  for (const [o, kod, origin] of [[{ access_token: "kisa" }, 401], [{}, 403, "https://kotu.example"]]) {
    const r = await post(o, origin);
    assert.equal(r.status, kod);
    assert.equal(birincil(await r.text()).length, 0, String(kod));
  }
  aktif(db, { ref: "sub-var" });
  const r409 = await post({});
  assert.equal(r409.status, 409);
  const h409 = await r409.text();
  assert.match(h409, /Aboneliğiniz zaten var/);
  assert.equal(birincil(h409).length, 0);
  const kapali = setup({ env: {} });
  const r503 = await kapali.go("POST", "/odeme/sayfa", { headers: FORM, body: formBody(SAYFA_OK) });
  assert.equal(r503.status, 503);
  assert.equal(birincil(await r503.text()).length, 0);
});

test("fyux11 görünüm: satır içi logo (assets/logo.svg ile aynı yollar), color-scheme + koyu çift, 44 px düğme bağlantılar, betik/görsel isteği yok", async () => {
  const logo = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/logo.svg", import.meta.url), "utf8");
  const yollar = [...logo.matchAll(/<path fill="([^"]+)" d="([^"]+)"\/>/g)].map(m => m[2]);
  assert.deepEqual(yollar, [LOGO_HARF, LOGO_KOSE], "logo yolları sitedekiyle aynı (yeni varlık yok)");
  const html = await sayfa("tr", METIN.tr.onay, 400, formaDon(new URLSearchParams({ plan: "pro" }), "tr")).text();
  assert.ok(html.includes(`<header class="od-ust"><svg class="od-lg" viewBox="0 0 368 122" width="109" height="36" role="img" aria-label="Social Media Corner"><path fill="currentColor" d="${LOGO_HARF}"/><path fill="#F5B21B" d="${LOGO_KOSE}"/></svg></header>`));
  const stil = html.match(/<style>([^<]+)<\/style>/)[1];
  assert.match(stil, /:root\{color-scheme:light dark;/);
  assert.match(stil, /@media \(prefers-color-scheme:dark\)\{:root\{--z:#101010;--m:#ececea;/, "koyu zemin/metin çifti (kit tokens.css koyu değerleri)");
  assert.match(stil, /\.od-b\{[^}]*min-height:44px;min-width:44px;/);
  assert.match(stil, /\.od-b\[data-ck-birincil\]\{background:#ffb71b;border-color:#ffb71b;color:#1f1600\}/, "amber yalnız birincilde");
  assert.match(stil, /@media \(forced-colors:active\)\{\.od-b\{border-color:LinkText\}/);
  assert.match(stil, /@media \(max-width:480px\)\{\.od-e \.od-b\{flex:1 1 100%\}\}/);
  // Her bağlantı düğme sınıflı; betik, görsel, satır içi style özniteliği yok (CSP: betik yok, img 'self')
  const linkler = [...html.matchAll(/<a\b[^>]*>/g)].map(m => m[0]);
  assert.equal(linkler.length, 3);
  for (const a of linkler) assert.match(a, /^<a class="od-b"/);
  assert.doesNotMatch(html, /<script|<img|style="/);
});

test("fyux11 iyzico sayfası: logo + Vazgeç başlıkta 44 px düğme; nonce'lu CSP yapısı ve iyzico gövdesi aynı; form koyu temada açık kartta", async () => {
  const r = odemeHtml("tr", METIN.tr.odemeBaslik, METIN.tr.odemeNot, "<script src=\"https://static.iyzipay.com/x.js\"></script>");
  const html = await r.text();
  const csp = r.headers.get("content-security-policy");
  const nonce = csp.match(/'nonce-([0-9a-f]{32})'/)[1];
  assert.equal(csp, `default-src 'none'; script-src 'nonce-${nonce}' 'strict-dynamic' https: 'unsafe-inline'; style-src 'unsafe-inline' https:; img-src https: data:; font-src https: data:; connect-src https://*.iyzipay.com https://*.iyzico.com; frame-src https:; form-action 'self' https:; base-uri 'none'; frame-ancestors 'none'`);
  assert.deepEqual([r.headers.get("referrer-policy"), r.headers.get("cache-control"), r.headers.get("x-robots-tag")], ["no-referrer", "no-store", "noindex"]);
  assert.ok(html.includes(`<a class="od-b" href="${APP}/fiyatlar">Vazgeç</a></header>`), "Vazgeç başlıkta ikincil düğme");
  assert.ok(html.includes(`<h1>Güvenli ödeme</h1><p>Kart bilgileriniz Social Media Corner&#39;a değil, doğrudan iyzico&#39;ya iletilir.</p>`));
  assert.ok(html.includes(`<div id="iyzipay-checkout-form" class="responsive"></div><script nonce="${nonce}" src="https://static.iyzipay.com/x.js"></script></main>`));
  assert.equal((html.match(/ data-ck-birincil href=/g) || []).length, 0, "iyzico sayfasında amber yok (birincil iyzico'nun Öde düğmesi)");
  const stil = html.match(/<style>([^<]+)<\/style>/)[1];
  assert.match(stil, /@media \(prefers-color-scheme:dark\)\{:root\{[^}]*\}#iyzipay-checkout-form:not\(:empty\)\{color-scheme:light;color:#121211;background:#fff;border-radius:12px;padding:12px\}\}/,
    "açık kart yalnız koyu temada");
  assert.equal((stil.match(/#iyzipay-checkout-form/g) || []).length, 1, "açık temada iyzico kuralı yok");
  assert.doesNotMatch(stil, /overflow:hidden/, "iyzico açılır öğeleri kırpılmaz");
  const en = await odemeHtml("en", METIN.en.paketBaslik, METIN.en.paketNot, "").text();
  assert.ok(en.includes(`<a class="od-b" href="${APP}/en/pricing">Cancel</a></header>`));
  assert.ok(en.startsWith(`<!doctype html><html lang="en">`));
});
