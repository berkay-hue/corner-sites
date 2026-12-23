// node --test src/admin-kutuphane.test.mjs — S fazı izleme: GET /app/admin/kutuphane (yönetim paneli "Kütüphane kullanımı").
// Kapı smc-admin.test.mjs kalıbı: yönetici olmayana / oturumsuza 404 (uç varlığı sızmaz), brandcorner.co'da 404, tablo yoksa 503.
// Yönetici: toplamlar, 7 günlük seri (İstanbul günü), en büyük 5 hesap, K0 %80 eşiği, yarım kalan yüklemeler. D1 yerine node:sqlite.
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

const { platform } = await import("./platform.js");
const { kutuphaneKullanim, KUTUPHANE_ESIKLER } = await import("./admin-kutuphane.js");
const { VARLIK_MAX_ADET, VARLIK_MAX_BAYT, VARLIK_GUN } = await import("./varlik.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const TEMEL = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans"];
const KUTUPHANE = ["0014_gen", "0050_marka_varlik", "0052_editor_proje", "0054_varlik_sifre", "0055_varlik_cop"];

// D1 gibi: batch içindeki SELECT'ler results döner (gerçek D1 batch'i her ifade için D1Result verir)
function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => {
      if (/^\s*(SELECT|WITH)\b/i.test(sql)) return { success: true, results: db.prepare(sql).all(...args).map(r => ({ ...r })), meta: {} };
      const i = db.prepare(sql).run(...args); return { success: true, results: [], meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } };
    },
  });
  const batch = async list => { db.exec("BEGIN"); try { const out = []; for (const s of list) out.push(await s.run()); db.exec("COMMIT"); return out; } catch (e) { db.exec("ROLLBACK"); throw e; } };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", BC = "https://brandcorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const NOW = Date.now();
const istGun = t => new Date(t + 3 * 3600e3).toISOString().slice(0, 10);
const gunEkle = (g, d) => new Date(Date.parse(g + "T00:00:00Z") + d * 864e5).toISOString().slice(0, 10);
const BUGUN = istGun(NOW);
// İstanbul günü g'nin öğlesi (09:00 UTC) D1 biçiminde
const ogle = g => `${g} 09:00:00`;
const MB = 1e6;

// smc: yönetici (1, A), üye (2, M), üye (3), üye (6..12); brandcorner.co: yönetici (4, B), üye (5)
function freshDb({ kutuphane = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of TEMEL) db.exec(read(`../migrations/${m}.sql`));
  if (kutuphane) for (const m of KUTUPHANE) db.exec(read(`../migrations/${m}.sql`));
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "yonetici@ornek.test"));
  s(tok("M"), u(SMC, "uye@ornek.test"));
  u(SMC, "ikinci@ornek.test");
  s(tok("B"), u("brandcorner.co", "bcyonetici@ornek.test"));
  u("brandcorner.co", "bcuye@ornek.test");
  for (let i = 6; i <= 12; i++) u(SMC, `k${i}@ornek.test`);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin'), (4, 'admin')").run();
  return db;
}

let ANAHTAR = 0;
const varlik = (db, { user, site = SMC, boyut, durum = "hazir", created }) =>
  db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, created_at, sifre) VALUES (?, ?, 'gorsel', 'image/png', ?, ?, ?, ?, 1)")
    .run(user, site, boyut, `v/${user}/${++ANAHTAR}`, durum, created);

// Örnek veri: beklenen toplamlar elle hesaplanır
function doldur(db) {
  const d0 = BUGUN, d1g = gunEkle(BUGUN, -1), d3 = gunEkle(BUGUN, -3), d9 = gunEkle(BUGUN, -9);
  // kullanıcı 2: bugün 2 × 10 MB, dün 1 × 5 MB  → 3 dosya, 25 MB
  varlik(db, { user: 2, boyut: 10 * MB, created: ogle(d0) });
  varlik(db, { user: 2, boyut: 10 * MB, created: ogle(d0) });
  varlik(db, { user: 2, boyut: 5 * MB, created: ogle(d1g) });
  // kullanıcı 3: 9 gün önce 1 × 410 MB (bayt eşiği %80 = 400 MB üstü; 7 günün dışında)
  varlik(db, { user: 3, boyut: 410 * MB, created: ogle(d9) });
  // kullanıcı 6: 200 dosya × 1000 bayt, 3 gün önce (adet eşiği 200)
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, created_at) VALUES (6, ?, 'logo', 'image/png', 1000, ?, 'hazir', ?)");
  for (let i = 0; i < 200; i++) ins.run(SMC, `v/6/x${i}`, ogle(d3));
  // kullanıcılar 7..11: küçük dosyalar (en büyük 5 sırası için), 7 en büyük
  for (let i = 7; i <= 11; i++) varlik(db, { user: i, boyut: (12 - i) * MB, created: ogle(d3) });
  // yarım kalan: kullanıcı 12, biri 2 saatlik (eski), biri az önce (yeni)
  varlik(db, { user: 12, boyut: 1 * MB, durum: "yukleniyor", created: new Date(NOW - 2 * 3600e3).toISOString().slice(0, 19).replace("T", " ") });
  varlik(db, { user: 12, boyut: 2 * MB, durum: "yukleniyor", created: new Date(NOW - 60e3).toISOString().slice(0, 19).replace("T", " ") });
  // İstanbul günü sınırı: dünün 20:59:59 UTC'si İstanbul'da bugün 23:59:59 değil; bugün 00:00 İstanbul = dün 21:00 UTC
  varlik(db, { user: 7, boyut: 1 * MB, created: `${d1g} 21:00:00` }); // İstanbul: bugün 00:00
  varlik(db, { user: 7, boyut: 1 * MB, created: `${d1g} 20:59:59` }); // İstanbul: dün 23:59
  // brandcorner.co satırı sayılmaz
  varlik(db, { user: 5, site: "brandcorner.co", boyut: 99 * MB, created: ogle(d0) });
  // günlük sayaç: üç hesap; biri 48 (≥ %80), biri 60
  const g = db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'vy', ?)");
  g.run(d0, "a", 3); g.run(d0, "b", 48); g.run(d0, "c", 60);
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, 'd', 'vy', 59)").run(d1g); // dün: sayılmaz
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, 'e', 'av', 50)").run(d0); // başka tür: sayılmaz
  // editör projeleri: kullanıcı 2 iki (biri bugün), kullanıcı 6 bir (10 gün önce)
  const p = db.prepare("INSERT INTO editor_proje (user_id, site, ad, json, created_at) VALUES (?, ?, 'p', '{}', ?)");
  p.run(2, SMC, ogle(d0)); p.run(2, SMC, ogle(gunEkle(BUGUN, -8))); p.run(6, SMC, ogle(gunEkle(BUGUN, -10)));
  p.run(5, "brandcorner.co", ogle(d0));
}

function setup(db = freshDb()) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  const call = async (method, path, { token, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers });
    const res = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: res.status, body: await res.json() };
  };
  return { db, env, call };
}

test("kota eşikleri varlik.js sabitlerinden (%80)", () => {
  assert.deepEqual({ ...KUTUPHANE_ESIKLER }, { adet: Math.ceil(VARLIK_MAX_ADET * 0.8), bayt: Math.ceil(VARLIK_MAX_BAYT * 0.8), gun: Math.ceil(VARLIK_GUN * 0.8) });
  assert.deepEqual({ ...KUTUPHANE_ESIKLER }, { adet: 200, bayt: 400_000_000, gun: 48 });
});

test("yetkisiz: oturumsuz, üye, brandcorner yöneticisi ve brandcorner kökeni 404 not_found", async () => {
  const db = freshDb(); doldur(db);
  const { call } = setup(db);
  for (const r of [
    await call("GET", "/app/admin/kutuphane"),
    await call("GET", "/app/admin/kutuphane", { token: tok("M") }),
    await call("GET", "/app/admin/kutuphane", { token: tok("B") }),
    await call("GET", "/app/admin/kutuphane", { token: tok("B"), origin: BC }),
  ]) {
    assert.equal(r.status, 404, JSON.stringify(r.body));
    assert.equal(r.body.error, "not_found");
    assert.equal(r.body.toplam, undefined);
  }
  // yazma yöntemi yok
  const p = await call("POST", "/app/admin/kutuphane", { token: tok("A") });
  assert.notEqual(p.status, 200);
});

test("yönetici: toplamlar, 7 gün, en büyük 5, %80 eşiği, yarım kalan, editör", async () => {
  const db = freshDb(); doldur(db);
  const { call } = setup(db);
  const r = await call("GET", "/app/admin/kutuphane", { token: tok("A") });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const j = r.body;
  assert.equal(j.ok, true);
  assert.equal(j.gun, BUGUN);
  assert.deepEqual(j.kota, { adet_max: 250, bayt_max: 500_000_000, mb_max: 500, gun_max: 60, esik: 0.8 });
  // smc satırları: 3 + 1 + 200 + 5 + 2 + 2 = 213; bayt: 25 + 410 + 0.2 + (5+4+3+2+1) + 3 + 2 MB
  const bayt = (25 + 410 + 15 + 3 + 2) * MB + 200 * 1000;
  assert.deepEqual(j.toplam, { adet: 213, bayt, mb: Math.round(bayt / 1e5) / 10, hesap: 9, yukleniyor: 2, yukleniyor_eski: 1 });
  // 7 gün, eskiden yeniye; 9 gün önceki 410 MB yok
  assert.equal(j.gunler.length, 7);
  assert.deepEqual(j.gunler.map(g => g.gun), Array.from({ length: 7 }, (_, i) => gunEkle(BUGUN, i - 6)));
  const by = Object.fromEntries(j.gunler.map(g => [g.gun, g]));
  // bugün: 2 × 10 MB + gece yarısı 1 MB + yarım kalan 2 MB (az önce; İstanbul günü bugünse) + 2 saat önceki 1 MB (aynı şart)
  const ist = t => istGun(t);
  const yarimBugun = [NOW - 2 * 3600e3, NOW - 60e3].filter(t => ist(t) === BUGUN);
  const yarimBayt = { [NOW - 2 * 3600e3]: 1 * MB, [NOW - 60e3]: 2 * MB };
  const bugunBayt = 21 * MB + yarimBugun.reduce((a, t) => a + yarimBayt[t], 0);
  assert.equal(by[BUGUN].adet, 3 + yarimBugun.length);
  assert.equal(by[BUGUN].bayt, bugunBayt);
  assert.equal(j.bugun.adet, by[BUGUN].adet);
  assert.equal(j.bugun.bayt, bugunBayt);
  const dun = gunEkle(BUGUN, -1), yarimDun = [NOW - 2 * 3600e3, NOW - 60e3].filter(t => ist(t) === dun);
  assert.equal(by[dun].adet, 2 + yarimDun.length); // 5 MB + 20:59:59 UTC (İstanbul dün 23:59)
  assert.equal(by[dun].bayt, 6 * MB + yarimDun.reduce((a, t) => a + yarimBayt[t], 0));
  assert.deepEqual(by[gunEkle(BUGUN, -3)], { gun: gunEkle(BUGUN, -3), adet: 205, bayt: 200 * 1000 + 15 * MB, mb: 15.2 });
  assert.deepEqual(by[gunEkle(BUGUN, -6)], { gun: gunEkle(BUGUN, -6), adet: 0, bayt: 0, mb: 0 });
  // günlük sayaç: bugünün 'vy' satırları
  assert.equal(j.bugun.sayac, 3 + 48 + 60);
  assert.equal(j.bugun.sayac_hesap, 3);
  // en büyük 5: 3 (410), 2 (25), 7 (5+2), 8 (4), 9 (3); e-posta users'tan
  assert.deepEqual(j.en_buyuk.map(x => [x.user_id, x.email, x.adet, x.bayt]), [
    [3, "ikinci@ornek.test", 1, 410 * MB], [2, "uye@ornek.test", 3, 25 * MB], [7, "k7@ornek.test", 3, 7 * MB],
    [8, "k8@ornek.test", 1, 4 * MB], [9, "k9@ornek.test", 1, 3 * MB]]);
  assert.equal(j.en_buyuk[0].mb, 410);
  // %80: kullanıcı 3 (bayt), kullanıcı 6 (adet 200); günlük: 48 ve 60
  assert.deepEqual(j.kotaya_yakin, { depo: 2, adet: 1, bayt: 1, gun: 2 });
  // editör: smc 3 proje, 2 hesap, son 7 günde 1
  assert.deepEqual(j.editor, { proje: 3, hesap: 2, son7: 1 });
});

test("yönetici: boş kütüphane sıfırlar; editor_proje yoksa editor null", async () => {
  const db = freshDb();
  db.exec("DROP TABLE editor_proje");
  const { call } = setup(db);
  const r = await call("GET", "/app/admin/kutuphane", { token: tok("A") });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.toplam, { adet: 0, bayt: 0, mb: 0, hesap: 0, yukleniyor: 0, yukleniyor_eski: 0 });
  assert.equal(r.body.gunler.length, 7);
  assert.ok(r.body.gunler.every(g => g.adet === 0 && g.bayt === 0));
  assert.deepEqual(r.body.en_buyuk, []);
  assert.deepEqual(r.body.kotaya_yakin, { depo: 0, adet: 0, bayt: 0, gun: 0 });
  assert.equal(r.body.editor, null);
});

test("marka_varlik yoksa 503 migration_pending (yalnız yöneticiye; üyeye yine 404)", async () => {
  const db = freshDb({ kutuphane: false });
  const { call } = setup(db);
  const a = await call("GET", "/app/admin/kutuphane", { token: tok("A") });
  assert.deepEqual([a.status, a.body.error], [503, "migration_pending"]);
  const m = await call("GET", "/app/admin/kutuphane", { token: tok("M") });
  assert.deepEqual([m.status, m.body.error], [404, "not_found"]);
});

test("kutuphaneKullanim: İstanbul günü now'a göre; 7. gün sınırı dahil", async () => {
  const db = freshDb();
  // sabit an: 2026-12-21 22:30 UTC = İstanbul 2026-12-22 01:30
  const now = Date.parse("2026-12-21T22:30:00Z");
  varlik(db, { user: 2, boyut: 1 * MB, created: "2026-12-15 21:00:00" }); // İstanbul 2026-12-16 00:00 → 7 günün ilki
  varlik(db, { user: 2, boyut: 1 * MB, created: "2026-12-15 20:59:59" }); // İstanbul 2026-12-15 → dışarıda
  varlik(db, { user: 2, boyut: 1 * MB, created: "2026-12-21 21:30:00" }); // İstanbul 2026-12-22 → bugün
  const j = await kutuphaneKullanim({ DB: d1(db) }, SMC, now);
  assert.equal(j.gun, "2026-12-22");
  assert.equal(j.gunler[0].gun, "2026-12-16");
  assert.equal(j.gunler[0].adet, 1);
  assert.equal(j.bugun.adet, 1);
  assert.equal(j.gunler.reduce((a, g) => a + g.adet, 0), 2);
  assert.equal(j.toplam.adet, 3);
});

/* ---- istemci: smc-admin.js "Kütüphane kullanımı" kartı (KK_METIN … açılış) küçük sahte DOM'da ---- */
test("smc-admin.js Kütüphane kartı: Özet ızgarasına bir kez kurulur, TR/EN eş anahtar, yalnız textContent, 503 ve hata metni", async () => {
  const ADM = read("../../sites/app.socialmediacorner.co/assets/smc-admin.js");
  const HTML = read("../../sites/app.socialmediacorner.co/hesap/admin.html");
  assert.ok(HTML.includes('/assets/smc-admin.js?v=a46" defer'));
  const b = ADM.indexOf("  var KK_METIN={"), e = ADM.indexOf("  /* ---- açılış: /app/admin", b);
  assert.ok(b > 0 && e > b);
  const kart = ADM.slice(b, e);
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML/.test(kart));
  assert.ok(ADM.includes("ozetCiz(j);sekmeTaze('ozet');kutuphaneYukle();"), "özet yüklenince kart da yüklenir");
  const metin = n => { const t = []; (function g(x) { if (x.textContent) t.push(x.textContent); x.cocuk.forEach(g); })(n); return t.join(" | "); };
  const dugum = (tag, cls, txt) => ({ tag, className: cls || "", _tc: txt == null ? "" : String(txt), cocuk: [], attr: {}, ol: {},
    get textContent() { return this._tc }, set textContent(v) { this._tc = String(v); this.cocuk = [] },
    appendChild(x) { this.cocuk.push(x); return x }, setAttribute(k, v) { this.attr[k] = String(v) }, removeAttribute(k) { delete this.attr[k] },
    addEventListener(t, f) { this.ol[t] = f } });
  const kur = (lang, yanitlar) => {
    const iz = dugum("div", "ad-izgara"), istekler = [];
    const $ = q => q === '[data-sekme="ozet"] .ad-izgara' ? iz : q === "#ad-kutuphane" ? (function bul(x) { if (x.id === "ad-kutuphane") return x; for (const c of x.cocuk) { const r = bul(c); if (r) return r } return null })(iz) : null;
    const tablo = (kap, kol, satir, bos) => { kap.cocuk = []; if (!satir.length) { kap.appendChild(dugum("p", "ad-bos", bos)); return null }
      const t = dugum("table"); t.kol = kol.map(k => k.b); t.satir = satir.map(r => kol.map(k => String(k.v(r)))); kap.appendChild(t); return {}; };
    const istek = yol => { istekler.push(yol); return Promise.resolve(yanitlar.shift()) };
    const kod = j => (j && typeof j.error === "string") ? j.error : String((j && j._s) || "network");
    const F = new Function("d", "$", "el", "tablo", "istek", "mesgul", "bosMu", "kod", kart + "\nreturn {kutuphaneYukle, KK_METIN};")(
      { documentElement: { lang } }, $, dugum, tablo, istek, () => () => {}, () => false, kod);
    return { iz, istekler, F };
  };
  const J = { _s: 200, ok: true, gun: "2026-12-21", kota: { adet_max: 250, bayt_max: 500000000, mb_max: 500, gun_max: 60, esik: 0.8 },
    toplam: { adet: 213, bayt: 1.5e9, mb: 1500, hesap: 9, yukleniyor: 2, yukleniyor_eski: 1 },
    bugun: { gun: "2026-12-21", adet: 4, bayt: 3e6, mb: 3, sayac: 111, sayac_hesap: 3 },
    gunler: [{ gun: "2026-12-15", adet: 0, bayt: 0, mb: 0 }, { gun: "2026-12-21", adet: 4, bayt: 3e6, mb: 3 }],
    en_buyuk: [{ user_id: 3, email: "<b>x</b>@ornek.test", adet: 210, bayt: 450e6, mb: 450 }],
    kotaya_yakin: { depo: 2, adet: 1, bayt: 1, gun: 2 }, editor: null };
  const { iz, istekler, F } = kur("tr", [J, { _s: 503, ok: false, error: "migration_pending" }, { _s: 0, error: "network" }]);
  assert.deepEqual(Object.keys(F.KK_METIN.tr), Object.keys(F.KK_METIN.en));
  F.kutuphaneYukle();
  await new Promise(r => setImmediate(r));
  assert.deepEqual(istekler, ["/app/admin/kutuphane"]);
  assert.equal(iz.cocuk.length, 1);
  const bolum = iz.cocuk[0], kap = bolum.cocuk[2];
  assert.equal(bolum.className, "ad-bolum ad-bolum-tam");
  assert.equal(bolum.cocuk[0].textContent, "Kütüphane kullanımı");
  assert.equal(kap.attr["aria-busy"], undefined);
  const yazi = metin(kap);
  assert.match(yazi, /Bugün \(2026-12-21, İstanbul\): 4 yükleme · 3 MB · günlük sayaç 111 yükleme, 3 hesap/);
  assert.match(yazi, /1\.500/); assert.match(yazi, /Editör projesi \| yok/); assert.match(yazi, /en az 48 yükleme/);
  const tablolar = []; (function g(x) { if (x.tag === "table") tablolar.push(x); x.cocuk.forEach(g); })(kap);
  assert.deepEqual(tablolar.map(t => t.satir[0][0]), ["2026-12-21", "#3"], "günler en yeni önce");
  assert.deepEqual(tablolar[1].satir[0], ["#3", "<b>x</b>@ornek.test", "210", "450", "%90"]);
  // ikinci yükleme: kart yeniden kurulmaz; 503 → göç metni; ağ hatası → kodlu metin
  F.kutuphaneYukle(); await new Promise(r => setImmediate(r));
  assert.equal(iz.cocuk.length, 1);
  assert.match(metin(kap), /migration_pending/);
  F.kutuphaneYukle(); await new Promise(r => setImmediate(r));
  assert.match(metin(kap), /Kod: network/);
  // EN
  const en = kur("en-US", [{ ...J, editor: { proje: 3, hesap: 2, son7: 1 } }]);
  en.F.kutuphaneYukle(); await new Promise(r => setImmediate(r));
  assert.equal(en.iz.cocuk[0].cocuk[0].textContent, "Library usage");
  assert.match(metin(en.iz.cocuk[0].cocuk[2]), /Today \(2026-12-21, Istanbul\).*1,500.*2 accounts · 1 in last 7 days/s);
});
