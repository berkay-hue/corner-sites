// node --test src/odeme-paket.test.mjs — F18-14 Viral ödeme (src/odeme-paket.js + odeme.js ek paket dalı, migrations/0049_viral_odeme.sql):
// tek seferlik paket (POST /odeme/paket → iyzico Checkout Form → /odeme/paket/donus | webhook | cron → aivideo_bakiye "pk:<paymentId>"),
// aylık Viral ek paketi (abonelik tur='viral' → her dönem 5 vr, son_kullanma = dönem bitişi; ana plan değildir), /odeme/durum ekleri,
// /auth/me viral_ek, viralKredi.satin_al, yönetim GET /app/admin/cost-paket. D1 yerine node:sqlite; iyzico yerine sahte fetch; ağ yok.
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

const { odeme, odemeCron, iyzCfg, webhookImza, aktifAbonelikVar } = await import("./odeme.js");
const { platform, sessionUser } = await import("./platform.js");
const { satinAl, viralKredi } = await import("./aivideo-viral-kota.js");
const { planLimits } = await import("./plans.js");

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
  test_aylik_try: "ref-test", viral_aylik_try: "ref-vr-try", viral_aylik_usd: "ref-vr-usd",
};
const IYZ_TEMEL = { ODEME_ENABLED: "1", IYZICO_API_KEY: "canli-anahtar", IYZICO_SECRET: "gizli-deger", IYZICO_MERCHANT_ID: "123456" };
const IYZ = { ...IYZ_TEMEL, IYZICO_PLANLAR: JSON.stringify(PLANLAR), AIVIDEO_F18: JSON.stringify({ viral: "1" }) };
const { viral_aylik_try: _vt, viral_aylik_usd: _vu, ...PLANLAR_EKSIZ } = PLANLAR;
const IYZ_EKSIZ = { ...IYZ, IYZICO_PLANLAR: JSON.stringify(PLANLAR_EKSIZ) };
const PRO_ENV = { ...IYZ, AIVIDEO_ENABLED: "1", AIVIDEO_F18: JSON.stringify({ viral: "1", pro: { acik: "1" } }) };

// smc: yönetici 1 (A), üye 2 (M), üye 3 (E, enterprise), üye 4 (D, demo). 1 ve 2 Basic (ek paket ve paket için ana plan şart)
function freshDb({ tablo = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const f of MIG) {
    if (!tablo && (f.startsWith("0031") || f.startsWith("0049"))) continue;
    try { db.exec(read(`../migrations/${f}`)); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
  }
  const u = (email, plan, t) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, email_verified, plan) VALUES (?, ?, 'Ad', 'brand', 'x', 1, ?)").run(SMC, email, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), id);
    return id;
  };
  u("yonetici@ornek.test", "basic", tok("A"));
  u("uye@ornek.test", "basic", tok("M"));
  u("kurumsal@ornek.test", "enterprise", tok("E"));
  u("demo@ornek.test", "demo", tok("D"));
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  return db;
}

function setup({ db = freshDb(), env: extra = IYZ } = {}) {
  const env = { DB: d1(db), ACCOUNTS_ENABLED: "1", ALLOWED_HOSTS: "socialmediacorner.co,brandcorner.co,app.socialmediacorner.co", GEN_SALT: "t", PBKDF2_ITER: "10000", ...extra };
  const go = async (method, path, { headers = {}, body, origin = APP } = {}) => {
    const req = new Request(`https://api.test${path}`, { method, headers: { "cf-connecting-ip": "10.0.0.1", ...(origin && { origin }), ...headers }, body });
    return odeme(req, new URL(req.url), env, origin, { waitUntil() {} });
  };
  const pcall = async (method, path, { token = tok("A"), body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: method === "GET" ? undefined : JSON.stringify(body ?? {}) });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  return { db, env, go, pcall };
}

// Sahte iyzico: yol → yanıt gövdesi; çağrılar kaydedilir
function iyzMock(t, cevap) {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (u, init = {}) => {
    const url = new URL(u);
    calls.push({ path: url.pathname, method: init.method, body: init.body ? JSON.parse(init.body) : null });
    const r = cevap(url.pathname, init);
    return new Response(JSON.stringify(r ?? { status: "failure", errorCode: "404" }), { status: 200, headers: { "content-type": "application/json" } });
  });
  return calls;
}

const formBody = o => new URLSearchParams(o).toString();
const FORM = { "content-type": "application/x-www-form-urlencoded" };
const FATURA = { ad: "Ayşe", soyad: "Yılmaz", tel: "0532 123 45 67", adres: "Örnek Mah. Deneme Sok. No: 1", sehir: "İstanbul" };
const PAKET_OK = { access_token: tok("M"), dil: "tr", paket: "vr_tekli", para: "try", onbilgi: "1", mesafeli: "1", ...FATURA };
const EK_OK = { access_token: tok("M"), dil: "tr", plan: "viral", para: "try", onbilgi: "1", mesafeli: "1", ...FATURA };
const INIT = "/payment/iyzipos/checkoutform/initialize/auth/ecom";
const DETAY = "/payment/iyzipos/checkoutform/auth/ecom/detail";
const PTOKEN = "tok_paket_abc";

const sat = (db, sql, ...a) => { const r = db.prepare(sql).get(...a); return r ? { ...r } : null; };
const hepsi = (db, sql, ...a) => db.prepare(sql).all(...a).map(r => ({ ...r }));
const bakiye = (db, user = 2) => hepsi(db, "SELECT * FROM aivideo_bakiye WHERE user_id = ? ORDER BY id", user);
const siparis = (db, id) => sat(db, "SELECT * FROM paket_siparis WHERE id = ?", id);
const planOf = (db, id) => sat(db, "SELECT plan FROM users WHERE id = ?", id).plan;
const msOf = s => Date.parse(String(s).replace(" ", "T") + "Z");

// Doğrudan bekleyen sipariş (dönüş/webhook/cron testleri)
function paketRow(db, { user = 2, paket = "vr_tekli", tur = "vr", adet = 1, tutar = 29900, para = "TRY", token = PTOKEN, yas = "0 minutes", dil = "tr", durum = "bekliyor", test = 0 } = {}) {
  const conv = "pk_" + createHash("md5").update(String(Math.random())).digest("hex");
  const id = Number(db.prepare(`INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, durum, token_hash, conv_id, test, fatura_json, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`).run(user, paket, tur, adet, tutar, para, durum, token ? hash(token) : null, conv, test,
    JSON.stringify({ ad: "Ayşe", soyad: "Yılmaz", adres: "Örnek Mah. Deneme Sok. No: 1", sehir: "İstanbul", ulke: "Turkey", gsm: "+905321234567", tckn: "12345678901", dil }), `-${yas}`).lastInsertRowid);
  return { id, conv };
}
const basarili = (row, ek = {}) => ({
  status: "success", paymentStatus: "SUCCESS", token: PTOKEN, conversationId: row.conv, basketId: "p" + row.id, currency: "TRY",
  paidPrice: "299.00", price: "299.00", paymentId: "12345", fraudStatus: 1, ...ek,
});
const donusGet = (go, token = PTOKEN) => go("GET", `/odeme/paket/donus?token=${token}`, { origin: null });
const viralRow = (db, { user = 2, durum = "aktif", ref = "sub-ek-1", bitis = "+20 days", para = "TRY" } = {}) =>
  Number(db.prepare(`INSERT INTO abonelik (user_id, plan, donem, para, durum, iyz_abonelik_ref, iyz_plan_ref, fatura_json, donem_bitis, tur)
    VALUES (?, 'viral', 'aylik', ?, ?, ?, 'ref-vr-try', '{}', datetime('now', ?), 'viral')`).run(user, para, durum, ref, bitis).lastInsertRowid);
const planRow = (db, { user = 2, ref = "sub-1" } = {}) =>
  Number(db.prepare(`INSERT INTO abonelik (user_id, plan, donem, para, durum, iyz_abonelik_ref, iyz_plan_ref, fatura_json, donem_bitis)
    VALUES (?, 'basic', 'aylik', 'TRY', 'aktif', ?, 'ref-ba-try', '{}', datetime('now', '+20 days'))`).run(user, ref).lastInsertRowid);
const paketWebhookIstek = async (go, b, imza) => {
  const msg = "gizli-deger" + (b.iyziEventType ?? "") + String(b.iyziPaymentId ?? "") + (b.token ?? "") + (b.paymentConversationId ?? "") + (b.status ?? "");
  const sig = imza ?? createHmac("sha256", "gizli-deger").update(msg).digest("hex");
  return go("POST", "/odeme/webhook", { headers: { "content-type": "application/json", "x-iyz-signature-v3": sig }, body: JSON.stringify(b), origin: null });
};
const aboneWebhook = async (go, env, b) => {
  const sig = await webhookImza(iyzCfg(env, { bayraksiz: true }), b);
  return go("POST", "/odeme/webhook", { headers: { "content-type": "application/json", "x-iyz-signature-v3": sig }, body: JSON.stringify(b), origin: null });
};

// ---- tek seferlik paket: satın alma + dönüş ----
test("paket: POST /odeme/paket → iyzico Checkout Form (fiyat kodda, tek çekim, sepet p<id>); dönüş SUCCESS → odendi + 1 bakiye satırı pk:<paymentId> (12 ay) + perm_log; ikinci dönüş satır yazmaz", async t => {
  const { db, go } = setup();
  let row;
  const calls = iyzMock(t, (p) => {
    if (p === INIT) return { status: "success", token: PTOKEN, checkoutFormContent: "<script>x</script>" };
    if (p === DETAY) return basarili(row);
  });
  const r = await go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK) });
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /<script nonce="[0-9a-f]{32}">x<\/script>/);
  assert.match(r.headers.get("content-security-policy"), /script-src 'nonce-/);
  const s = sat(db, "SELECT * FROM paket_siparis WHERE user_id = 2");
  assert.equal(s.durum, "bekliyor"); assert.equal(s.paket, "vr_tekli"); assert.equal(s.tur, "vr"); assert.equal(s.adet, 1);
  assert.equal(s.tutar, 29900); assert.equal(s.para, "TRY"); assert.equal(s.test, 0);
  assert.equal(s.token_hash, hash(PTOKEN)); assert.match(s.conv_id, /^pk_[0-9a-f]{32}$/);
  assert.equal(JSON.parse(s.fatura_json).ad, "Ayşe");
  const init = calls.find(c => c.path === INIT).body;
  assert.equal(init.price, "299.00"); assert.equal(init.paidPrice, "299.00"); assert.equal(init.currency, "TRY");
  assert.equal(init.basketId, "p" + s.id); assert.equal(init.conversationId, s.conv_id); assert.equal(init.paymentGroup, "PRODUCT");
  assert.deepEqual(init.enabledInstallments, [1]);
  assert.equal(init.callbackUrl, "https://api.socialmediacorner.co/odeme/paket/donus");
  assert.equal(init.basketItems[0].itemType, "VIRTUAL"); assert.equal(init.basketItems[0].price, "299.00");
  row = { id: s.id, conv: s.conv_id };

  const d = await donusGet(go);
  assert.equal(d.status, 303);
  assert.equal(d.headers.get("location"), `${APP}/ai-video?viral=tamam`);
  const s2 = siparis(db, s.id);
  assert.equal(s2.durum, "odendi"); assert.equal(s2.iyz_odeme_ref, "12345");
  const b = bakiye(db);
  assert.equal(b.length, 1);
  assert.equal(b[0].tur, "vr"); assert.equal(b[0].adet, 1); assert.equal(b[0].kalan, 1); assert.equal(b[0].kaynak, "odeme");
  assert.equal(b[0].odeme_ref, "pk:12345"); assert.equal(b[0].tutar, 29900); assert.equal(b[0].para, "TRY");
  const ay12 = b[0].son_kullanma - b[0].created_at;
  assert.ok(ay12 > 360 * 864e5 && ay12 < 370 * 864e5, "12 ay");
  assert.equal(sat(db, "SELECT count(*) AS n FROM perm_log WHERE user_id = 2 AND perm = 'odeme:paket:vr_tekli'").n, 1);
  const detay = calls.filter(c => c.path === DETAY);
  assert.equal(detay.length, 1); assert.equal(detay[0].body.token, PTOKEN); assert.equal(detay[0].body.conversationId, s.conv_id);

  // ikinci dönüş (geri tuşu / POST + GET): iyzico'ya gitmez, satır yazmaz, yine tamam
  const d2 = await go("POST", "/odeme/paket/donus", { headers: FORM, body: formBody({ token: PTOKEN }), origin: null });
  assert.equal(d2.headers.get("location"), `${APP}/ai-video?viral=tamam`);
  assert.equal(bakiye(db).length, 1);
  assert.equal(calls.filter(c => c.path === DETAY).length, 1);
});

test("paket: EN dönüş /en/ai-video; vr_besli USD 25.00 → 5 hak; vp yalnız Viral Pro kapısı açıkken", async t => {
  const { db, go } = setup({ env: PRO_ENV });
  iyzMock(t, (p) => {
    if (p === INIT) return { status: "success", token: PTOKEN, checkoutFormContent: "<script>x</script>" };
    if (p === DETAY) { const s = sat(db, "SELECT * FROM paket_siparis ORDER BY id DESC LIMIT 1"); return basarili({ id: s.id, conv: s.conv_id }, { currency: "USD", paidPrice: "25.00", price: "25.00", paymentId: "777" }); }
  });
  const r = await go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, dil: "en", paket: "vr_besli", para: "usd" }) });
  assert.equal(r.status, 200);
  const d = await donusGet(go);
  assert.equal(d.headers.get("location"), `${APP}/en/ai-video?viral=tamam`);
  const b = bakiye(db);
  assert.equal(b.length, 1); assert.equal(b[0].adet, 5); assert.equal(b[0].tutar, 2500); assert.equal(b[0].para, "USD");
  // Viral Pro kapısı açık: vp_uclu satılır
  const r2 = await go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, paket: "vp_uclu" }) });
  assert.equal(r2.status, 200);
  assert.equal(sat(db, "SELECT tur, adet, tutar FROM paket_siparis ORDER BY id DESC LIMIT 1").tutar, 229900);
});

test("paket doğrulama: tutar / para / sepet / conv / token uyuşmazlığı ve FAILURE → hata (bakiye yok); fraud 0 ve ağ hatası → bekliyor", async t => {
  const durumlar = [
    [{ paidPrice: "1.00" }, "tutar"], [{ price: "199.00" }, "tutar"], [{ currency: "USD" }, "para"],
    [{ basketId: "p999" }, "sepet"], [{ conversationId: "pk_" + "0".repeat(32) }, "conv"], [{ token: "tok_baska_xyz" }, "token"],
    [{ paymentStatus: "FAILURE" }, "iyz_FAILURE"], [{ paymentId: "kötü id" }, "odeme_id"], [{ fraudStatus: -1 }, "fraud"],
  ];
  for (const [boz, kod] of durumlar) {
    const { db, go } = setup();
    const row = paketRow(db);
    iyzMock(t, p => p === DETAY ? basarili(row, boz) : null);
    const d = await donusGet(go);
    assert.equal(d.headers.get("location"), `${APP}/ai-video?viral=hata`, kod);
    const s = siparis(db, row.id);
    assert.equal(s.durum, "hata", kod); assert.equal(s.hata_kod, kod);
    assert.equal(bakiye(db).length, 0, kod);
    // Ödeme bu siparişe aitse (conv + sepet tuttu) iz yazılır (iade takibi); başka siparişin ödemesi bu satıra yazılmaz
    const aitDegil = ["sepet", "conv", "token", "iyz_FAILURE"].includes(kod);
    assert.equal(s.iyz_odeme_ref, aitDegil || kod === "odeme_id" ? null : (boz.paymentId ?? "12345"), kod);
    assert.equal(s.odenen, aitDegil ? null : Math.round(Number(boz.paidPrice ?? "299.00") * 100), kod);
    t.mock.restoreAll();
  }
  { // iyzico status failure (istek başarısız, kart reddi değil): bekliyor kalır, sonraki webhook ödemeyi tanımlar
    const { db, go } = setup();
    const row = paketRow(db);
    iyzMock(t, () => ({ status: "failure", errorCode: "5001" }));
    assert.equal((await donusGet(go)).headers.get("location"), `${APP}/ai-video?viral=bekliyor`);
    assert.equal(siparis(db, row.id).durum, "bekliyor"); assert.equal(siparis(db, row.id).hata_kod, "iyz_5001");
    t.mock.restoreAll();
    iyzMock(t, p => p === DETAY ? basarili(row) : null);
    const b = { iyziEventType: "CHECKOUT_FORM_AUTH", iyziPaymentId: 12345, token: PTOKEN, paymentConversationId: row.conv, status: "SUCCESS" };
    assert.equal((await paketWebhookIstek(go, b)).status, 200);
    const s = siparis(db, row.id);
    assert.deepEqual([s.durum, s.hata_kod, s.iyz_odeme_ref, s.odenen], ["odendi", null, "12345", 29900]);
    assert.equal(bakiye(db).length, 1);
    t.mock.restoreAll();
  }
  { // 3DS sürüyor (SUCCESS/FAILURE dışı paymentStatus): bekliyor kalır
    const { db, go } = setup();
    const row = paketRow(db);
    iyzMock(t, p => p === DETAY ? basarili(row, { paymentStatus: "INIT_THREEDS" }) : null);
    assert.equal((await donusGet(go)).headers.get("location"), `${APP}/ai-video?viral=bekliyor`);
    assert.equal(siparis(db, row.id).durum, "bekliyor");
    t.mock.restoreAll();
  }
  { // fraud incelemede: bekliyor kalır, ödeme izi yazılır
    const { db, go } = setup();
    const row = paketRow(db);
    iyzMock(t, p => p === DETAY ? basarili(row, { fraudStatus: 0 }) : null);
    assert.equal((await donusGet(go)).headers.get("location"), `${APP}/ai-video?viral=bekliyor`);
    const s = siparis(db, row.id);
    assert.deepEqual([s.durum, s.hata_kod, s.iyz_odeme_ref, s.odenen], ["bekliyor", "fraud_inceleme", "12345", 29900]);
    assert.equal(bakiye(db).length, 0);
    t.mock.restoreAll();
  }
  { // ağ hatası: bekliyor kalır (cron yoklar)
    const { db, go } = setup();
    const row = paketRow(db);
    t.mock.method(globalThis, "fetch", async () => { throw new Error("ag"); });
    assert.equal((await donusGet(go)).headers.get("location"), `${APP}/ai-video?viral=bekliyor`);
    assert.equal(siparis(db, row.id).durum, "bekliyor");
    t.mock.restoreAll();
  }
});

test("paket dönüş: bilinmeyen / bozuk token, 3 saatten eski satır, hata satırı → ?viral=hata, iyzico'ya gidilmez", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, () => ({ status: "success" }));
  assert.equal((await donusGet(go, "tok_bilinmeyen_x")).headers.get("location"), `${APP}/ai-video?viral=hata`);
  assert.equal((await donusGet(go, "kısa")).headers.get("location"), `${APP}/ai-video?viral=hata`);
  paketRow(db, { token: "tok_eski_satir", yas: "4 hours" });
  assert.equal((await donusGet(go, "tok_eski_satir")).headers.get("location"), `${APP}/ai-video?viral=hata`);
  paketRow(db, { token: "tok_hata_satir", durum: "hata" });
  assert.equal((await donusGet(go, "tok_hata_satir")).headers.get("location"), `${APP}/ai-video?viral=hata`);
  assert.equal(calls.length, 0);
  assert.equal(bakiye(db).length, 0);
});

test("paket: başka kullanıcının oturumu satın alamaz (oturum 401, bozuk token 401); sipariş satırı yalnız oturum sahibine yazılır", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, p => p === INIT ? { status: "success", token: PTOKEN, checkoutFormContent: "<script>x</script>" } : null);
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, access_token: tok("Z") }) })).status, 401);
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, access_token: "kisa" }) })).status, 401);
  assert.equal(calls.length, 0);
  // Kullanıcı 1'in siparişi; kullanıcı 2'nin oturumuyla açılan sipariş 2'ye yazılır, 1'in satırına dokunulmaz
  const r1 = paketRow(db, { user: 1, token: "tok_kullanici_1" });
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK) })).status, 200);
  assert.deepEqual(hepsi(db, "SELECT user_id FROM paket_siparis ORDER BY id").map(r => r.user_id), [1, 2]);
  assert.equal(siparis(db, r1.id).durum, "bekliyor");
});

test("paket kapıları: vr_test yalnız yönetici + test=1 (1.00 TRY, test=1); viral kapalı 403; anahtar yok 503; kötü paket/para 400; demo 409; onay yok 400; saatte 10 → 429; vp Pro'suz 403; Origin 403", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, p => p === INIT ? { status: "success", token: PTOKEN, checkoutFormContent: "<script>x</script>" } : null);
  const post = (o, env) => go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, ...o }) });
  assert.equal((await post({ paket: "vr_test", test: "1" })).status, 403, "üye vr_test alamaz");
  assert.equal((await post({ paket: "vr_test", access_token: tok("A") })).status, 403, "test=1 olmadan yönetici de alamaz");
  assert.equal((await post({ paket: "vr_test", para: "usd", access_token: tok("A"), test: "1" })).status, 400, "vr_test USD yok");
  assert.equal((await post({ paket: "vr_test", access_token: tok("A"), test: "1" })).status, 200);
  const st = sat(db, "SELECT * FROM paket_siparis WHERE user_id = 1");
  assert.equal(st.tutar, 100); assert.equal(st.test, 1); assert.equal(JSON.parse(st.fatura_json).test, true);
  assert.equal(calls.at(-1).body.price, "1.00");
  assert.equal((await post({ paket: "yok" })).status, 400);
  assert.equal((await post({ para: "eur" })).status, 400);
  assert.equal((await post({ onbilgi: "" })).status, 400);
  assert.equal((await post({ mesafeli: "0" })).status, 400);
  assert.equal((await post({ access_token: tok("D") })).status, 409, "demo hesap paket alamaz");
  assert.equal((await post({ paket: "vp_tekli" })).status, 403, "Viral Pro kapısı kapalı");
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK), origin: "https://kotu.test" })).status, 403);
  for (let i = 0; i < 10; i++) paketRow(db, { token: null });
  assert.equal((await post({})).status, 429);

  const kapali = setup({ env: { ...IYZ, AIVIDEO_F18: JSON.stringify({ viral: "" }) } });
  assert.equal((await kapali.go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK) })).status, 403, "viral kapalı (üye)");
  assert.equal((await kapali.go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, access_token: tok("A") }) })).status, 200, "yönetim her zaman");
  const anahtarsiz = setup({ env: { AIVIDEO_F18: JSON.stringify({ viral: "1" }) } });
  assert.equal((await anahtarsiz.go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK) })).status, 503);
  const sandbox = setup({ env: { ...IYZ, IYZICO_API_KEY: "sandbox-anahtar" } });
  assert.equal((await sandbox.go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK) })).status, 503, "sandbox test=1 ister");
});

test("paket: iyzico init başarısız → 502, satır hata iyz_<kod>", async t => {
  const { db, go } = setup();
  iyzMock(t, () => ({ status: "failure", errorCode: "12" }));
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody(PAKET_OK) })).status, 502);
  const s = sat(db, "SELECT * FROM paket_siparis");
  assert.equal(s.durum, "hata"); assert.equal(s.hata_kod, "iyz_12"); assert.equal(s.token_hash, null);
});

// ---- webhook + cron ----
test("paket webhook: doğru imza → iyzico'dan teyit + bakiye; dönüş sonra gelirse satır yazmaz; kötü imza 401; bilinmeyen conv 200", async t => {
  const { db, go } = setup();
  const row = paketRow(db);
  iyzMock(t, p => p === DETAY ? basarili(row) : null);
  const b = { iyziEventType: "CHECKOUT_FORM_AUTH", iyziPaymentId: 12345, token: PTOKEN, paymentConversationId: row.conv, status: "SUCCESS" };
  assert.equal((await paketWebhookIstek(go, b, "0".repeat(64))).status, 401);
  assert.equal(siparis(db, row.id).durum, "bekliyor");
  const w = await paketWebhookIstek(go, b);
  assert.equal(w.status, 200);
  assert.equal(siparis(db, row.id).durum, "odendi");
  assert.equal(bakiye(db).length, 1);
  // aynı webhook tekrar + dönüş: tek satır
  assert.equal((await paketWebhookIstek(go, b)).status, 200);
  assert.equal((await donusGet(go)).headers.get("location"), `${APP}/ai-video?viral=tamam`);
  assert.equal(bakiye(db).length, 1);
  // bilinmeyen conv / bozuk conv → 200, iş yok
  assert.equal((await paketWebhookIstek(go, { ...b, paymentConversationId: "pk_" + "f".repeat(32) })).status, 200);
  assert.equal((await paketWebhookIstek(go, { ...b, paymentConversationId: "baska" })).status, 200);
  // token_hash tutmayan webhook bakiye yazmaz
  const row2 = paketRow(db, { token: "tok_dogru_ikinci" });
  assert.equal((await paketWebhookIstek(go, { ...b, paymentConversationId: row2.conv, token: "tok_yanlis_ikinci" })).status, 200);
  assert.equal(siparis(db, row2.id).durum, "bekliyor");
});

test("paket cron: 10 dk'dan eski bekleyen satır /payment/detail ile teyit edilir (en çok 2); 2 günü geçen 'zaman', 30 günü geçen silinir; 'ödeme yok' satırı değiştirmez", async t => {
  const { db, env } = setup();
  const a = paketRow(db, { token: "tok_cron_aaaa", yas: "20 minutes" });
  const b = paketRow(db, { token: "tok_cron_bbbb", yas: "30 minutes" });
  const c = paketRow(db, { token: "tok_cron_cccc", yas: "40 minutes" });
  const yeni = paketRow(db, { token: "tok_cron_yeni", yas: "2 minutes" });
  const eski = paketRow(db, { token: "tok_cron_eski", yas: "3 days" });
  const cokEski = paketRow(db, { token: "tok_cron_cokeski", yas: "31 days", durum: "hata" });
  const calls = iyzMock(t, (p, init) => {
    if (p !== "/payment/detail") return null;
    const conv = JSON.parse(init.body).paymentConversationId;
    if (conv === a.conv) return { status: "success", payments: [{ ...basarili(a), token: undefined }] };
    if (conv === b.conv) return { status: "failure", errorCode: "5000" };
    return null;
  });
  await odemeCron(env, { sub: 6, d1: 30 });
  const detay = calls.filter(x => x.path === "/payment/detail");
  assert.equal(detay.length, 2, "bütçe: en çok 2 satır");
  assert.equal(siparis(db, a.id).durum, "odendi");
  assert.equal(bakiye(db).length, 1);
  assert.equal(siparis(db, b.id).durum, "bekliyor", "cron'da iyzico hatası satırı değiştirmez");
  assert.equal(siparis(db, c.id).durum, "bekliyor");
  assert.equal(siparis(db, yeni.id).durum, "bekliyor");
  assert.ok(!detay.some(x => x.body.paymentConversationId === yeni.conv), "10 dk'dan yeni satır sorulmaz");
  assert.equal(siparis(db, eski.id).durum, "hata"); assert.equal(siparis(db, eski.id).hata_kod, "zaman");
  assert.equal(siparis(db, cokEski.id), null);
  // ikinci tur: a zaten ödendi, c sorulur
  t.mock.restoreAll();
  iyzMock(t, () => null);
  await odemeCron(env, { sub: 6, d1: 30 });
  assert.equal(bakiye(db).length, 1);
  // bütçe azsa paket adımı çalışmaz
  const az = await odemeCron(env, { sub: 0, d1: 5 });
  assert.ok(az.d1 <= 5);
});

test("kayıtlı fatura: fatura=kayitli son ödenmiş siparişin bilgisiyle geçer; yoksa 400; /odeme/durum fatura_kayitli maskeli (TCKN/telefon/e-posta yok)", async t => {
  const { db, go } = setup();
  iyzMock(t, p => p === INIT ? { status: "success", token: PTOKEN, checkoutFormContent: "<script>x</script>" } : null);
  const kayitli = { access_token: tok("M"), dil: "tr", paket: "vr_tekli", para: "try", onbilgi: "1", mesafeli: "1", fatura: "kayitli" };
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody(kayitli) })).status, 400, "kayıt yok");
  paketRow(db, { durum: "odendi", token: "tok_onceki_satir" });
  assert.equal((await go("POST", "/odeme/paket", { headers: FORM, body: formBody(kayitli) })).status, 200);
  const s = sat(db, "SELECT fatura_json FROM paket_siparis ORDER BY id DESC LIMIT 1");
  assert.equal(JSON.parse(s.fatura_json).ad, "Ayşe");
  const r = await go("GET", "/odeme/durum", { headers: { authorization: `Bearer ${tok("M")}` } });
  const j = await r.json();
  assert.equal(j.ok, true);
  assert.deepEqual(j.fatura_kayitli, { ad: "Ayşe", soyad: "Yılmaz", sehir: "İstanbul", ulke: "Turkey", adres_kisa: "Örnek Mah. Deneme Sok. N…", tckn_son4: "8901" });
  const ham = JSON.stringify(j);
  assert.ok(!ham.includes("12345678901") && !ham.includes("5321234567") && !ham.includes("uye@ornek.test"));
  // paket / viral_ek alanları
  assert.equal(j.paket.acik, true);
  assert.deepEqual(j.paket.paketler.map(p => p.anahtar), ["vr_tekli", "vr_besli"]);
  assert.equal(j.paket.test, false);
  assert.equal(j.viral_ek.acik, true); assert.deepEqual(j.viral_ek.para, ["try", "usd"]); assert.equal(j.viral_ek.abonelik, null);
  // demo: paket kilitli, ek paket kapalı; oturumsuz: hepsi kapalı
  const dj = await (await go("GET", "/odeme/durum", { headers: { authorization: `Bearer ${tok("D")}` } })).json();
  assert.equal(dj.paket.acik, false); assert.equal(dj.paket.kilitli, true); assert.equal(dj.viral_ek.acik, false);
  const oj = await (await go("GET", "/odeme/durum")).json();
  assert.equal(oj.paket.acik, false); assert.equal(oj.fatura_kayitli, null);
  // yönetici ?test=1: vr_test listede
  const yj = await (await go("GET", "/odeme/durum?test=1", { headers: { authorization: `Bearer ${tok("A")}` } })).json();
  assert.ok(yj.paket.paketler.some(p => p.anahtar === "vr_test")); assert.equal(yj.paket.test, true);
});

// ---- aylık Viral ek paketi ----
test("ek paket kapıları: plan ref'i yok 503; ana plan yok (demo/enterprise) 409; ek paket zaten var 409; aktif ana plan ENGEL değildir; ek paket ana planı ENGELlemez", async t => {
  const calls = [];
  const kur = (env) => { const s = setup({ env }); return s; };
  iyzMock(t, p => p === "/v2/subscription/checkoutform/initialize" ? { status: "success", token: "tok_ek_abcdef", checkoutFormContent: "<script>y</script>" } : null);
  const post = (go, o = {}) => go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...EK_OK, ...o }) });
  { const { go } = kur(IYZ_EKSIZ); assert.equal((await post(go)).status, 503); }
  { const { go } = kur(IYZ); assert.equal((await post(go, { access_token: tok("D") })).status, 409); assert.equal((await post(go, { access_token: tok("E") })).status, 409); }
  { const { db, go } = kur(IYZ); viralRow(db); assert.equal((await post(go)).status, 409, "ek paket zaten var"); }
  { const { db, go } = kur(IYZ); viralRow(db, { durum: "iptal", bitis: "+5 days" }); assert.equal((await post(go)).status, 409, "iptal ama dönem sürüyor"); }
  { const { go } = kur({ ...IYZ, AIVIDEO_F18: JSON.stringify({ viral: "" }) }); assert.equal((await post(go)).status, 403, "viral kapalı"); }
  { const { go } = kur(IYZ); assert.equal((await post(go, { para: "eur" })).status, 400); }
  {
    const { db, go } = kur(IYZ);
    planRow(db);
    const r = await post(go);
    assert.equal(r.status, 200, "aktif ana plan ek paketi engellemez");
    const s = sat(db, "SELECT * FROM abonelik WHERE tur = 'viral'");
    assert.equal(s.durum, "bekliyor"); assert.equal(s.plan, "viral"); assert.equal(s.donem, "aylik"); assert.equal(s.iyz_plan_ref, "ref-vr-try");
    // ek paket varken ana plan satın alma ENGEL'i yalnız tur='plan' satırına bakar
    db.prepare("DELETE FROM abonelik WHERE tur = 'plan'").run();
    db.prepare("UPDATE abonelik SET durum = 'aktif' WHERE tur = 'viral'").run();
    const ana = await go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...EK_OK, plan: "basic", donem: "aylik" }) });
    assert.equal(ana.status, 200, "ek paket ana planı engellemez");
  }
});

test("ek paket: dönüş → aktif + 5 vr (son_kullanma = dönem bitişi, ek:<ref>:<gün>), ?viral=ek; users.plan değişmez; ilk sipariş webhook'u ikinci satır yazmaz; yenileme webhook'u yeni 5 vr; aktifAbonelikVar false", async t => {
  const { db, env, go, pcall } = setup();
  iyzMock(t, (p) => {
    if (p === "/v2/subscription/checkoutform/initialize") return { status: "success", token: "tok_ek_abcdef", checkoutFormContent: "<script>y</script>" };
    if (p === "/v2/subscription/checkoutform/tok_ek_abcdef") return { status: "success", data: { subscriptionStatus: "ACTIVE", referenceCode: "sub-ek-1", customerReferenceCode: "cus-1", pricingPlanReferenceCode: "ref-vr-try", startDate: Date.now() } };
  });
  assert.equal((await go("POST", "/odeme/sayfa", { headers: FORM, body: formBody(EK_OK) })).status, 200);
  const d = await go("GET", "/odeme/donus?token=tok_ek_abcdef", { origin: null });
  assert.equal(d.status, 303);
  assert.equal(d.headers.get("location"), `${APP}/ai-video?viral=ek`);
  const a = sat(db, "SELECT * FROM abonelik WHERE tur = 'viral'");
  assert.equal(a.durum, "aktif"); assert.equal(a.iyz_abonelik_ref, "sub-ek-1");
  let b = bakiye(db);
  assert.equal(b.length, 1);
  assert.equal(b[0].tur, "vr"); assert.equal(b[0].adet, 5); assert.equal(b[0].kalan, 5); assert.equal(b[0].kaynak, "odeme");
  assert.equal(b[0].tutar, 109900); assert.equal(b[0].para, "TRY");
  assert.equal(b[0].odeme_ref, `ek:sub-ek-1:${a.donem_bitis.slice(0, 10)}`);
  assert.equal(b[0].son_kullanma, msOf(a.donem_bitis));
  assert.equal(planOf(db, 2), "basic", "ek paket ana plan değildir");
  assert.equal(await aktifAbonelikVar(env, 2), false);
  assert.equal(sat(db, "SELECT count(*) AS n FROM perm_log WHERE user_id = 2 AND perm = 'odeme:viral_aylik:+5'").n, 1);

  // ilk siparişin webhook'u (dönem daha yeni başladı): dönem uzamaz, satır yazılmaz
  const ilk = { iyziEventType: "subscription.order.success", subscriptionReferenceCode: "sub-ek-1", orderReferenceCode: "ord-1", customerReferenceCode: "cus-1" };
  assert.equal((await aboneWebhook(go, env, ilk)).status, 200);
  assert.equal(bakiye(db).length, 1, "ilk webhook ikinci 5 hak yazmaz");
  assert.equal(sat(db, "SELECT donem_bitis FROM abonelik WHERE id = ?", a.id).donem_bitis, a.donem_bitis);

  // yenileme: bitişe 3 gün kala çekim başarılı → dönem uzar, yeni 5 vr (son_kullanma = yeni bitiş)
  db.prepare("UPDATE abonelik SET donem_bitis = datetime('now', '+3 days') WHERE id = ?").run(a.id);
  const yen = { ...ilk, orderReferenceCode: "ord-2" };
  assert.equal((await aboneWebhook(go, env, yen)).status, 200);
  const a2 = sat(db, "SELECT * FROM abonelik WHERE id = ?", a.id);
  assert.ok(msOf(a2.donem_bitis) > Date.now() + 25 * 864e5);
  b = bakiye(db);
  assert.equal(b.length, 2);
  assert.equal(b[1].adet, 5); assert.equal(b[1].son_kullanma, msOf(a2.donem_bitis));
  assert.equal(b[1].odeme_ref, `ek:sub-ek-1:${a2.donem_bitis.slice(0, 10)}`);
  // aynı olay tekrar: yazılmaz
  assert.equal((await aboneWebhook(go, env, yen)).status, 200);
  assert.equal(bakiye(db).length, 2);
  assert.equal(planOf(db, 2), "basic");
  assert.equal(await aktifAbonelikVar(env, 2), false);
  // /auth/me viral_ek; abonelik (ana plan) alanı yok
  const me = await pcall("GET", "/auth/me", { token: tok("M") });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.viral_ek.durum, "aktif"); assert.equal(me.body.user.viral_ek.para, "TRY");
  assert.equal(me.body.user.abonelik, undefined);
  // /odeme/durum viral_ek.abonelik
  const dj = await (await go("GET", "/odeme/durum", { headers: { authorization: `Bearer ${tok("M")}` } })).json();
  assert.equal(dj.viral_ek.abonelik.durum, "aktif"); assert.equal(dj.abonelik, null);
});

test("ek paket iptal: {\"tur\":\"viral\"} yalnız ek paketi iptal eder (iyzico cancel); gövdesiz istek ana planı arar (404); ana plan iptali ek paketi bırakır", async t => {
  const { db, go } = setup();
  const calls = iyzMock(t, p => p.endsWith("/cancel") ? { status: "success" } : null);
  const id = viralRow(db);
  const yok = await go("POST", "/odeme/iptal", { headers: { authorization: `Bearer ${tok("M")}` } });
  assert.equal(yok.status, 404); assert.equal((await yok.json()).error, "abonelik_yok");
  const r = await go("POST", "/odeme/iptal", { headers: { authorization: `Bearer ${tok("M")}`, "content-type": "application/json" }, body: JSON.stringify({ tur: "viral" }) });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.ok, true); assert.equal(j.viral_ek.durum, "iptal"); assert.ok(j.viral_ek.iptal_zaman);
  assert.equal(calls.at(-1).path, "/v2/subscription/subscriptions/sub-ek-1/cancel");
  assert.equal(sat(db, "SELECT durum FROM abonelik WHERE id = ?", id).durum, "iptal");
  assert.equal(sat(db, "SELECT count(*) AS n FROM perm_log WHERE perm = 'odeme:viral_iptal'").n, 1);
  // ana plan + yeni ek: gövdesiz iptal ana planı keser, ek aktif kalır
  const ek2 = viralRow(db, { ref: "sub-ek-2" });
  const ana = planRow(db);
  const r2 = await go("POST", "/odeme/iptal", { headers: { authorization: `Bearer ${tok("M")}` } });
  assert.equal(r2.status, 200);
  assert.equal(sat(db, "SELECT durum FROM abonelik WHERE id = ?", ana).durum, "iptal");
  assert.equal(sat(db, "SELECT durum FROM abonelik WHERE id = ?", ek2).durum, "aktif");
  // başka kullanıcının ek paketi yok → 404
  const r3 = await go("POST", "/odeme/iptal", { headers: { authorization: `Bearer ${tok("A")}`, "content-type": "application/json" }, body: JSON.stringify({ tur: "viral" }) });
  assert.equal(r3.status, 404);
});

test("cron K6: ana planı Demo'ya düşen kullanıcının ek paketi iyzico'da iptal edilir", async t => {
  const { db, env } = setup();
  const calls = iyzMock(t, p => p.endsWith("/cancel") ? { status: "success" } : null);
  const id = viralRow(db);
  await odemeCron(env, { sub: 6, d1: 30 });
  assert.equal(sat(db, "SELECT durum FROM abonelik WHERE id = ?", id).durum, "aktif", "Basic kullanıcıda dokunulmaz");
  db.prepare("UPDATE users SET plan = 'demo' WHERE id = 2").run();
  await odemeCron(env, { sub: 6, d1: 30 });
  assert.equal(sat(db, "SELECT durum FROM abonelik WHERE id = ?", id).durum, "iptal");
  assert.ok(calls.some(c => c.path === "/v2/subscription/subscriptions/sub-ek-1/cancel"));
  assert.equal(sat(db, "SELECT count(*) AS n FROM perm_log WHERE perm = 'odeme:viral_iptal_otomatik'").n, 1);
});

// ---- viralKredi.satin_al ----
test("viralKredi.satin_al: ödeme açıkken paket listesi + ek + para; vp yalnız Pro kapısıyla; ek paket varken ek:false; sandbox/anahtarsız → alan yok", async () => {
  const a = async (env, db, t, uid) => {
    const user = await sessionUser(env, t, SMC);
    assert.equal(user.id, uid);
    return { c: { env, db: env.DB, origin: APP, token: t }, a: { user, P: planLimits(user) } };
  };
  {
    const { db, env } = setup();
    const { c, a: x } = await a(env, db, tok("M"), 2);
    assert.deepEqual(await satinAl(c, x), { paket: ["vr_tekli", "vr_besli"], ek: true, para: ["try", "usd"] });
    const v = await viralKredi(c, x);
    assert.deepEqual(v.satin_al, { paket: ["vr_tekli", "vr_besli"], ek: true, para: ["try", "usd"] });
    viralRow(db);
    assert.equal((await satinAl(c, x)).ek, false, "ek paket zaten var");
    const d = await a(env, db, tok("D"), 4);
    assert.equal((await satinAl(d.c, d.a)).ek, false, "demo ek alamaz");
  }
  {
    const { db, env } = setup({ env: PRO_ENV });
    const { c, a: x } = await a(env, db, tok("M"), 2);
    assert.deepEqual((await satinAl(c, x)).paket, ["vr_tekli", "vr_besli", "vp_tekli", "vp_uclu"]);
  }
  {
    const { db, env } = setup({ env: IYZ_EKSIZ });
    const { c, a: x } = await a(env, db, tok("M"), 2);
    assert.equal((await satinAl(c, x)).ek, false, "ek plan ref'i yok");
  }
  {
    const { db, env } = setup({ env: { ...IYZ, IYZICO_API_KEY: "sandbox-anahtar" } });
    const { c, a: x } = await a(env, db, tok("M"), 2);
    assert.equal(await satinAl(c, x), null);
    assert.equal((await viralKredi(c, x)).satin_al, undefined);
  }
  {
    const { db, env } = setup({ env: { AIVIDEO_F18: JSON.stringify({ viral: "1" }) } });
    const { c, a: x } = await a(env, db, tok("M"), 2);
    assert.equal(await satinAl(c, x), null);
  }
  {
    const { db, env } = setup({ env: { ...IYZ, AIVIDEO_F18: JSON.stringify({ viral: "" }) } });
    const { c, a: x } = await a(env, db, tok("M"), 2);
    assert.equal(await viralKredi(c, x), null, "viral kapalıyken alan yok");
  }
});

// ---- yönetim: GET /app/admin/cost-paket ----
test("cost-paket: yönetici olmayana 404; kötü limit 400; tablo yoksa 503; token_hash/fatura/conv_id sızmaz; test bool; toplam_30g test hariç + ek dönemleri", async () => {
  const { db, pcall } = setup();
  const odenmis = paketRow(db, { durum: "odendi", token: "tok_odenmis_aa" });
  db.prepare("UPDATE paket_siparis SET iyz_odeme_ref = 'p-1' WHERE id = ?").run(odenmis.id);
  paketRow(db, { durum: "odendi", token: "tok_test_satir", paket: "vr_test", tutar: 100, test: 1 });
  paketRow(db, { durum: "hata", token: "tok_hata_satir" });
  viralRow(db);
  db.prepare(`INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, odeme_ref, tutar, para, created_at, son_kullanma)
    VALUES (2, 'vr', 5, 5, 'odeme', 'ek:sub-ek-1:2027-01-20', 109900, 'TRY', ?, ?)`).run(Date.now(), Date.now() + 30 * 864e5);

  const uye = await pcall("GET", "/app/admin/cost-paket", { token: tok("M") });
  assert.deepEqual([uye.status, uye.body.error], [404, "not_found"]);
  for (const l of ["0", "abc", "-1", "10000", "1.5"]) {
    const r = await pcall("GET", `/app/admin/cost-paket?limit=${l}`);
    assert.deepEqual([r.status, r.body.error], [400, "limit"], l);
  }
  const r = await pcall("GET", "/app/admin/cost-paket?limit=999");
  assert.equal(r.status, 200);
  assert.equal(r.body.siparisler.length, 3);
  for (const s of r.body.siparisler) {
    assert.equal(typeof s.test, "boolean"); assert.ok("odenen" in s);
    for (const k of ["token_hash", "fatura_json", "conv_id", "iyz_odeme_ref"]) assert.ok(!(k in s), k);
  }
  assert.equal(r.body.siparisler.find(s => s.paket === "vr_test").test, true);
  assert.equal(r.body.siparisler[0].email, "uye@ornek.test");
  const ham = JSON.stringify(r.body);
  assert.ok(!ham.includes(hash("tok_odenmis_aa")) && !ham.includes("12345678901") && !ham.includes("pk_"));
  assert.equal(r.body.ek.length, 1);
  assert.equal(r.body.ek[0].durum, "aktif"); assert.equal(r.body.ek[0].donem_sayisi, 1);
  assert.deepEqual(r.body.toplam_30g, { TRY: 29900 + 109900, USD: 0, adet_vr: 1 + 5, adet_vp: 0 });
  const l1 = await pcall("GET", "/app/admin/cost-paket?limit=1");
  assert.equal(l1.body.siparisler.length, 1);

  const bos = setup({ db: freshDb({ tablo: false }) });
  const r503 = await bos.pcall("GET", "/app/admin/cost-paket");
  assert.deepEqual([r503.status, r503.body.error], [503, "migration_pending"]);
});

test("paket cron: ödeme izli satır (fraud incelemesi) 2 günden sonra da yoklanır ve tanımlanır; izli hata satırı 30 günde silinmez; yoklama sırası updated_at ile döner", async t => {
  const { db, env } = setup();
  const fraud = paketRow(db, { token: "tok_cron_fraud", yas: "5 days" });
  db.prepare("UPDATE paket_siparis SET iyz_odeme_ref = '777', odenen = 29900, hata_kod = 'fraud_inceleme' WHERE id = ?").run(fraud.id);
  const izsiz = paketRow(db, { token: "tok_cron_izsiz", yas: "5 days" });
  const izliHata = paketRow(db, { token: "tok_cron_izlihata", yas: "40 days", durum: "hata" });
  db.prepare("UPDATE paket_siparis SET odenen = 29900, hata_kod = 'tutar' WHERE id = ?").run(izliHata.id);
  const cokEskiIzli = paketRow(db, { token: "tok_cron_cokeski", yas: "31 days" });
  db.prepare("UPDATE paket_siparis SET iyz_odeme_ref = '888', odenen = 29900 WHERE id = ?").run(cokEskiIzli.id);
  iyzMock(t, (p, init) => {
    if (p !== "/payment/detail") return null;
    const conv = JSON.parse(init.body).paymentConversationId;
    return conv === fraud.conv ? { status: "success", payments: [{ ...basarili(fraud, { paymentId: "777" }), token: undefined }] } : null;
  });
  await odemeCron(env, { sub: 6, d1: 30 });
  assert.equal(siparis(db, fraud.id).durum, "odendi");
  assert.equal(bakiye(db)[0].odeme_ref, "pk:777");
  assert.deepEqual([siparis(db, izsiz.id).durum, siparis(db, izsiz.id).hata_kod], ["hata", "zaman"]);
  assert.equal(siparis(db, izliHata.id).durum, "hata", "izli hata satırı silinmez");
  assert.deepEqual([siparis(db, cokEskiIzli.id).durum, siparis(db, cokEskiIzli.id).hata_kod], ["hata", "zaman"], "30 gün: izli de olsa 'zaman', ama silinmez");
  t.mock.restoreAll();
  // updated_at sırası: sürekli 'bekliyor' dönen iki eski satır yenisini aç bırakmaz
  const { db: db2, env: env2 } = setup();
  const s1 = paketRow(db2, { token: "tok_sira_1111", yas: "60 minutes" });
  const s2 = paketRow(db2, { token: "tok_sira_2222", yas: "50 minutes" });
  const s3 = paketRow(db2, { token: "tok_sira_3333", yas: "40 minutes" });
  db2.prepare("UPDATE paket_siparis SET updated_at = datetime('now', '-1 hour')").run();
  const calls = iyzMock(t, () => null);
  await odemeCron(env2, { sub: 6, d1: 30 });
  await odemeCron(env2, { sub: 6, d1: 30 });
  const sorulan = calls.filter(x => x.path === "/payment/detail").map(x => x.body.paymentConversationId);
  assert.deepEqual(sorulan.slice(0, 2), [s1.conv, s2.conv]);
  assert.equal(sorulan[2], s3.conv, "ikinci turda sıradaki satır");
});

// ---- fyux11: paket ve ek paket ret sayfalarında "Forma dön" ----
const birincil = html => [...html.matchAll(/<a class="od-b" data-ck-birincil href="([^"]+)">([^<]+)<\/a>/g)].map(m => [m[1].replace(/&amp;/g, "&"), m[2]]);

test("fyux11 paket 400: onay/fatura retlerinde 'Forma dön' urun=paket + seçili paketi taşır (EN /en/checkout); plan alanları taşınmaz; paket/para yok 400 ile 403/409'da yok", async t => {
  const { go } = setup();
  const calls = iyzMock(t, () => null);
  const post = o => go("POST", "/odeme/paket", { headers: FORM, body: formBody({ ...PAKET_OK, ...o }) });
  let r = await post({ paket: "vr_besli", onbilgi: "", plan: "pro", donem: "yillik" });
  assert.equal(r.status, 400);
  let html = await r.text();
  assert.deepEqual(birincil(html), [[`${APP}/odeme?urun=paket&paket=vr_besli`, "Forma dön"]]);
  assert.match(html, /<h1>Onay gerekli<\/h1>/);
  r = await post({ dil: "en", para: "usd", tel: "+44 7700 900123", paket: "vr_tekli", mesafeli: "" });
  assert.equal(r.status, 400);
  assert.deepEqual(birincil(await r.text()), [[`${APP}/en/checkout?urun=paket&paket=vr_tekli`, "Back to the form"]]);
  // paket/para bulunamadı (t.hata 400): forma dönmek aynı rete döngü → birincil yok, ret kodu aynı
  for (const o of [{ paket: "yok" }, { para: "eur" }]) {
    r = await post(o);
    assert.equal(r.status, 400, JSON.stringify(o));
    assert.equal(birincil(await r.text()).length, 0, JSON.stringify(o));
  }
  r = await post({ tel: "12345" });
  assert.equal(r.status, 400);
  assert.match((await r.text()), /Fatura bilgisi eksik/);
  r = await post({ paket: "vp_tekli" });
  assert.equal(r.status, 403, "ret kodu aynı");
  assert.equal(birincil(await r.text()).length, 0);
  r = await post({ access_token: tok("D") });
  assert.equal(r.status, 409);
  assert.equal(birincil(await r.text()).length, 0);
  assert.equal(calls.length, 0);
});

test("fyux11 ek paket (plan=viral) 400: 'Forma dön' → urun=ek; TR/EN", async t => {
  const { go } = setup();
  iyzMock(t, () => null);
  const post = o => go("POST", "/odeme/sayfa", { headers: FORM, body: formBody({ ...EK_OK, ...o }) });
  let r = await post({ onbilgi: "" });
  assert.equal(r.status, 400);
  assert.deepEqual(birincil(await r.text()), [[`${APP}/odeme?urun=ek`, "Forma dön"]]);
  r = await post({ dil: "en", para: "usd", tel: "+44 7700 900123", mesafeli: "" });
  assert.equal(r.status, 400);
  assert.deepEqual(birincil(await r.text()), [[`${APP}/en/checkout?urun=ek`, "Back to the form"]]);
  r = await post({ para: "eur" });
  assert.equal(r.status, 400, "plan bulunamadı ret kodu aynı");
  assert.equal(birincil(await r.text()).length, 0, "plan bulunamadı: birincil yok");
});
