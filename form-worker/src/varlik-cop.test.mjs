// node --test src/varlik-cop.test.mjs — Kütüphane çöp kutusu (göç 0055, src/varlik.js):
// yumuşak silme (POST /app/varlik/:id/sil) satırı her okumada gizler (liste, kota, GET, imza, /v/, çözümleyiciler, kit) ama R2'ye
// ve kite dokunmaz; GET /app/varlik?cop=1 (silindi_at + kalan_gun); POST …/geri (kota yeniden denetlenir, 409 kota); POST
// …/kalici-sil (satır + nesne + küçük resim + kit NULL); POST /app/varlik/cop-bosalt (≤200 satır/istek, kalan); saatlik temizlik
// (30 günden eski çöp, ≤50 satır); çöp tavanı (250 dosya / 500 MB, sil'de en eski budanır, budanan); süresi geçmiş çöp
// listede yok; çöp küçük resmi okunur; logo çöpteyken kit PUT logo id'sini korur; plan kilidi (silme serbest, liste/geri kilitli); e-posta kapısı; hesap silme; 0055 yokken 503.
// D1 yerine node:sqlite, R2 yerine bellek içi sahte; gerçek ağ yok.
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
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { platform, appKey } = await import("./platform.js");
const V = await import("./varlik.js");
const { COP_ROUTES, COP_GUN, COP_PARTI, varlikCleanup, varlikSahipTurler, kutuphaneListe, kutuphaneMedyaListe } = V;
const { APP_ROUTES } = await import("./sites.js");
const { kutuphaneKullanim } = await import("./admin-kutuphane.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const VARLIK0 = read("../migrations/0050_marka_varlik.sql") + read("../migrations/0054_varlik_sifre.sql");
const COP = read("../migrations/0055_varlik_cop.sql");
const KIT = read("../migrations/0051_marka_kit.sql");

function d1(db) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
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
function r2() {
  const store = new Map(), dels = [];
  const akis = u8 => new ReadableStream({ start(k) { if (u8.length) k.enqueue(u8); k.close(); } });
  return {
    store, dels,
    async put(k, v, o) { const b = new Uint8Array(await new Response(v).arrayBuffer()); store.set(k, { b, ct: o?.httpMetadata?.contentType, sk: o?.ssecKey ?? null }); return { key: k, size: b.length }; },
    async get(k, o) {
      const x = store.get(k);
      if (!x) return null;
      if ((x.sk ?? null) !== (o?.ssecKey ?? null)) throw new Error("R2 SSE-C: anahtar uyuşmaz");
      const b = o?.range ? x.b.slice(o.range.offset, o.range.offset + (o.range.length ?? x.b.length)) : x.b;
      return { body: akis(b), size: x.b.length, httpMetadata: { contentType: x.ct }, arrayBuffer: async () => b.slice().buffer };
    },
    async delete(k) { const ks = Array.isArray(k) ? k : [k]; dels.push(ks); for (const x of ks) store.delete(x); },
  };
}

const ANA = "ab".repeat(32);
const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const MB = 1_000_000;
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const b64u = b => Buffer.from(b).toString("base64url");
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);

// smc: kullanıcı 1 (A), 2 (M); brandcorner.co: 3 (B)
function freshDb({ cop = true, kit = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(VARLIK0);
  if (cop) db.exec(COP);
  if (kit) db.exec(KIT);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  s(tok("B"), u("brandcorner.co", "b@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro', email_verified = 1");
  return db;
}
const F18 = k => JSON.stringify({ viral: "", altyazi: "", posttan: "1", hakem: "", platform: "1", kutuphane: k });
function setup({ db = freshDb(), bayrak = "1", extra = {} } = {}) {
  const R2 = r2();
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: "s", AIVIDEO_F18: F18(bayrak), VARLIK: R2, VARLIK_ANAHTAR: ANA, ...extra };
  const call = async (method, path, { token = tok("A"), body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? (method === "POST" ? "{}" : undefined) : JSON.stringify(body) });
    const r = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: r.status, body: /json/.test(r.headers.get("content-type") || "") ? await r.json() : null };
  };
  // Doğrudan satır (düz, sifre = 0): nesne (ve istenirse küçük resim) R2'ye konur. silindi: SQLite zaman kayması ("-31 days") ya da true
  let sira = 0;
  const varlik = (uid, tur = "gorsel", { site = SMC, boyut = 10, durum = "hazir", silindi = null, kucuk = false } = {}) => {
    const anahtar = `v/${uid}/k${++sira}`;
    const sa = silindi == null ? null : db.prepare("SELECT datetime('now', ?) AS t").get(silindi === true ? "+0 seconds" : silindi).t;
    const id = Number(db.prepare(
      "INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, kucuk, silindi_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).run(uid, site, tur, { video: "video/mp4", pdf: "application/pdf" }[tur] || "image/png", boyut, anahtar, durum, kucuk ? `${anahtar}.k` : null, sa).lastInsertRowid);
    R2.store.set(anahtar, { b: PNG, ct: "image/png", sk: null });
    if (kucuk) R2.store.set(`${anahtar}.k`, { b: PNG, ct: "image/webp", sk: null });
    return id;
  };
  const anahtar = id => db.prepare("SELECT anahtar FROM marka_varlik WHERE id = ?").get(id)?.anahtar;
  const kit = (uid, logo, koyu = null) => db.prepare("INSERT INTO marka_kit (user_id, site, logo_id, logo_koyu_id) VALUES (?, ?, ?, ?)").run(uid, SMC, logo, koyu);
  const kitSatir = (uid = 1) => ({ ...db.prepare("SELECT logo_id, logo_koyu_id FROM marka_kit WHERE user_id = ?").get(uid) });
  return { db, env, R2, call, varlik, anahtar, kit, kitSatir };
}
const sifre = (db, uid, pw) => { const salt = Buffer.alloc(16, 5); db.prepare("UPDATE users SET pass = ? WHERE id = ?").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`, uid); };
const vGet = async (env, url) => { const r = await worker.fetch(new Request(url), env, { waitUntil() {} }); return r.status; };

test("yönlendirme: çöp uçları appKey'de, COP_ROUTES'ta ve smc APP_ROUTES'ta; sabitler", () => {
  assert.equal(appKey("POST", "/app/varlik/7/geri"), "POST varlik/:id/geri");
  assert.equal(appKey("POST", "/app/varlik/7/kalici-sil"), "POST varlik/:id/kalici-sil");
  assert.equal(appKey("POST", "/app/varlik/cop-bosalt"), "POST varlik/cop-bosalt");
  assert.equal(appKey("POST", "/app/varlik/cop-tasi"), "POST varlik/cop-tasi");
  assert.deepEqual(Object.keys(COP_ROUTES).sort(), ["POST varlik/:id/geri", "POST varlik/:id/kalici-sil", "POST varlik/cop-bosalt", "POST varlik/cop-tasi"]);
  for (const r of ["POST /app/varlik/:id/geri", "POST /app/varlik/:id/kalici-sil", "POST /app/varlik/cop-bosalt", "POST /app/varlik/cop-tasi"]) assert.ok(APP_ROUTES.includes(r), r);
  assert.equal(COP_GUN, 30);
  assert.equal(COP_PARTI, 200);
});

test("yumuşak silme: satır liste/kota/GET/imza//v//çözümleyiciler/kitten gizlenir; R2 ve kit satırı yerinde; geri alınca hepsi döner", async () => {
  const s = setup();
  const { db, env, R2, call, varlik, anahtar, kit, kitSatir } = s;
  const a = varlik(1, "logo"), b = varlik(1, "gorsel", { boyut: 20 }), c = varlik(1, "video", { boyut: 30 });
  kit(1, a);
  const im = await call("GET", `/app/varlik/${a}/imza`);
  assert.equal(im.status, 200, JSON.stringify(im.body));
  assert.equal(await vGet(env, im.body.url), 200, "silmeden önce /v/ okunur");
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, a);

  const r = await call("POST", `/app/varlik/${a}/sil`);
  assert.deepEqual([r.status, r.body], [200, { ok: true, id: a, silindi: true, cop: true, kalan_gun: 30, budanan: 0, kota: JSON.parse(kotaHam(db)) }]);
  assert.deepEqual(R2.dels, [], "yumuşak silme R2'ye dokunmaz");
  assert.ok(R2.store.has(anahtar(a)));
  assert.ok(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(a).silindi_at);

  const l = await call("GET", "/app/varlik");
  assert.deepEqual(l.body.varliklar.map(x => x.id), [c, b]);
  assert.deepEqual([l.body.kota.adet, l.body.kota.bayt], [2, 50], "kota çöpü saymaz");
  assert.equal((await call("GET", `/app/varlik/${a}`)).status, 404);
  assert.equal((await call("GET", `/app/varlik/${a}/imza`)).status, 404);
  assert.equal((await call("POST", `/app/varlik/${a}`, { body: { ad: "x" } })).status, 404, "çöpteki satır güncellenmez");
  assert.equal(await vGet(env, im.body.url), 403, "önceden alınmış imza çöpteki satırı okumaz");
  assert.deepEqual([...(await varlikSahipTurler(env.DB, 1, SMC, [a, b, c])).keys()].sort(), [b, c].sort());
  assert.deepEqual((await kutuphaneListe(env.DB, 1, SMC)).map(x => x.id), [b]);
  assert.deepEqual((await kutuphaneMedyaListe(env.DB, 1, SMC)).map(x => x.id), [c, b]);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, null, "kit okuması çöpteki logoyu göstermez");
  assert.equal(kitSatir().logo_id, a, "kit satırı yumuşak silmede değişmez");
  const p = await call("PUT", "/app/marka-kit", { body: { logo_id: a } });
  assert.deepEqual([p.status, p.body.error], [403, "varlik"], "çöpteki varlık kite yazılmaz");
  assert.deepEqual((await call("POST", `/app/varlik/${a}/sil`)).body, { ok: false, error: "not_found" }, "ikinci sil 404");

  // ?cop=1: yalnız çöptekiler + silindi_at + kalan_gun; kota yine çöp dışı
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.equal(cl.status, 200);
  assert.equal(cl.body.varliklar.length, 1);
  assert.equal(cl.body.varliklar[0].id, a);
  assert.equal(cl.body.varliklar[0].kalan_gun, 30);
  assert.match(cl.body.varliklar[0].silindi_at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.equal(cl.body.kota.adet, 2);
  assert.equal((await call("GET", "/app/varlik?cop=1&tur=video")).body.varliklar.length, 0, "süzgeç çöpte de çalışır");
  assert.deepEqual((await call("GET", "/app/varlik?cop=0")).body.varliklar.map(x => x.id), [c, b]);
  for (const q of ["2", "evet", "true"]) {
    const x = await call("GET", `/app/varlik?cop=${q}`);
    assert.deepEqual([x.status, x.body], [400, { ok: false, error: "bad_input", field: "cop" }], q);
  }
  assert.ok(!("silindi_at" in l.body.varliklar[0]), "normal listede çöp alanları yok");

  // geri: aynı satır biçimi, her şey geri gelir
  const g = await call("POST", `/app/varlik/${a}/geri`);
  assert.equal(g.status, 200, JSON.stringify(g.body));
  assert.equal(g.body.varlik.id, a);
  assert.equal(g.body.varlik.kucuk, false);
  assert.deepEqual(Object.keys(g.body.varlik).sort(), Object.keys(l.body.varliklar[0]).sort());
  assert.equal(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(a).silindi_at, null);
  assert.equal((await call("GET", "/app/varlik")).body.kota.adet, 3);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, a, "geri alınca kit logosu yeniden görünür");
  assert.equal((await call("GET", `/app/varlik/${a}`)).status, 200);
  assert.equal((await call("POST", `/app/varlik/${a}/geri`)).status, 404, "çöpte olmayan satır geri alınamaz");
  assert.deepEqual(R2.dels, []);
});

test("kalan_gun ve süre: 10 gün → 20; 29 gün → 1; 31 gün listede yok ve geri 404; başkasının çöpü 404", async () => {
  const { call, varlik } = setup();
  const g10 = varlik(1, "gorsel", { silindi: "-10 days" }), g29 = varlik(1, "gorsel", { silindi: "-29 days" }), g31 = varlik(1, "gorsel", { silindi: "-31 days" });
  const m = varlik(2, "gorsel", { silindi: true });
  const cl = await call("GET", "/app/varlik?cop=1");
  // ktux2 (VE-11): en yeni silinen önce (silinme zamanı; id sırası değil)
  assert.deepEqual(cl.body.varliklar.map(x => [x.id, x.kalan_gun]), [[g10, 20], [g29, 1]], "süresi geçmiş çöp (31 gün) listede yok");
  assert.deepEqual((await call("POST", `/app/varlik/${g31}/geri`)).body, { ok: false, error: "not_found" }, "süresi geçmiş çöp geri alınmaz");
  assert.equal((await call("POST", `/app/varlik/${m}/geri`)).status, 404, "başkasının çöpü");
  assert.equal((await call("POST", `/app/varlik/${g29}/geri`)).status, 200);
  assert.equal((await call("POST", "/app/varlik/abc/geri")).status, 404);
  assert.equal((await call("POST", "/app/varlik/999999/geri")).status, 404);
});

test("kota: çöpe atmak yer açar; geri alma kotayı yeniden denetler → 409 kota {neden: adet|boyut, max}", async () => {
  const { db, call, varlik } = setup();
  const ins = db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (1, ?, 'gorsel', 'image/png', 10, ?, 'hazir')");
  for (let i = 0; i < 250; i++) ins.run(SMC, `v/1/dolu${i}`);
  const yeni = { tur: "gorsel", mime: "image/png", boyut: 10 };
  assert.deepEqual((await call("POST", "/app/varlik", { body: yeni })).body, { ok: false, error: "kota_adet", max: 250 });
  const t = varlik(1, "gorsel", { silindi: true });
  const d = await call("GET", "/app/varlik");
  assert.equal(d.body.kota.adet, 250, "çöpteki satır kotaya girmez");
  const g = await call("POST", `/app/varlik/${t}/geri`);
  assert.deepEqual([g.status, g.body], [409, { ok: false, error: "kota", neden: "adet", max: 250 }]);
  assert.ok(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(t).silindi_at, "satır çöpte kalır");
  // bir dosyayı çöpe atmak yükleme yeri açar
  const bir = Number(db.prepare("SELECT MIN(id) AS n FROM marka_varlik WHERE silindi_at IS NULL").get().n);
  assert.equal((await call("POST", `/app/varlik/${bir}/sil`)).status, 200);
  assert.equal((await call("POST", "/app/varlik", { body: yeni })).status, 200, "çöpe atınca yeni yükleme açılır");

  // boyut: 495 MB kullanılmışken 10 MB'lık çöp geri alınamaz; 5 MB'lık alınır (sınır dahil)
  const s2 = setup();
  s2.varlik(1, "video", { boyut: 495 * MB });
  const buyuk = s2.varlik(1, "gorsel", { boyut: 10 * MB, silindi: true }), tam = s2.varlik(1, "gorsel", { boyut: 5 * MB, silindi: true });
  const gb = await s2.call("POST", `/app/varlik/${buyuk}/geri`);
  assert.deepEqual([gb.status, gb.body], [409, { ok: false, error: "kota", neden: "boyut", max: 500_000_000 }]);
  assert.equal((await s2.call("POST", `/app/varlik/${tam}/geri`)).status, 200, "tam 500 MB'a kadar");
  assert.equal((await s2.call("GET", "/app/varlik")).body.kota.bayt, 500 * MB);
});

test("kalici-sil: çöpteki ya da çöp dışı satır + nesne + küçük resim silinir, kit başvurusu NULL; başkasınınki 404", async () => {
  const { db, R2, call, varlik, anahtar, kit, kitSatir } = setup();
  const a = varlik(1, "logo", { kucuk: true }), b = varlik(1, "gorsel"), m = varlik(2, "gorsel", { silindi: true });
  kit(1, a, b);
  const ka = anahtar(a), kb = anahtar(b), km = anahtar(m);
  assert.equal((await call("POST", `/app/varlik/${a}/sil`)).status, 200);
  const r = await call("POST", `/app/varlik/${a}/kalici-sil`);
  assert.deepEqual([r.status, r.body], [200, { ok: true, id: a, silindi: true, kalici: true }]);
  assert.deepEqual(R2.dels, [[ka, `${ka}.k`]]);
  assert.ok(!R2.store.has(ka) && !R2.store.has(`${ka}.k`));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", a), 0);
  assert.deepEqual(kitSatir(), { logo_id: null, logo_koyu_id: b });
  // çöpe atılmamış satır doğrudan
  assert.equal((await call("POST", `/app/varlik/${b}/kalici-sil`)).status, 200);
  assert.deepEqual(kitSatir(), { logo_id: null, logo_koyu_id: null });
  assert.ok(!R2.store.has(kb));
  // yeniden ve başkasınınki 404; M'nin satırı ve nesnesi yerinde
  assert.equal((await call("POST", `/app/varlik/${a}/kalici-sil`)).status, 404);
  assert.deepEqual((await call("POST", `/app/varlik/${m}/kalici-sil`)).body, { ok: false, error: "not_found" });
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m), 1);
  assert.ok(R2.store.has(km));
});

test("cop-bosalt: istek başına ≤200 satır (kalan:true), yalnız kendi çöpü; çöp dışı ve başkasınınki kalır; kit NULL", async () => {
  const { db, R2, call, varlik, anahtar, kit, kitSatir } = setup();
  const coptekiler = [];
  for (let i = 0; i < 205; i++) coptekiler.push(varlik(1, "gorsel", { silindi: true, kucuk: i === 0 }));
  const kalan1 = varlik(1, "logo"), kalan2 = varlik(1, "gorsel");
  const mler = [varlik(2, "gorsel", { silindi: true }), varlik(2, "gorsel", { silindi: true })];
  const bc = varlik(3, "gorsel", { site: "brandcorner.co", silindi: true });
  kit(1, coptekiler[0], kalan1);
  kit(2, mler[0]);
  const ilkAnahtar = anahtar(coptekiler[0]);

  const r1 = await call("POST", "/app/varlik/cop-bosalt");
  assert.deepEqual([r1.status, r1.body], [200, { ok: true, silinen: 200, kalan: true }]);
  assert.equal(R2.dels.length, 1, "tek R2 delete çağrısı");
  assert.equal(R2.dels[0].length, 201, "200 nesne + 1 küçük resim");
  assert.ok(R2.dels[0].includes(`${ilkAnahtar}.k`));
  assert.deepEqual(kitSatir(1), { logo_id: null, logo_koyu_id: kalan1 });
  const r2b = await call("POST", "/app/varlik/cop-bosalt");
  assert.deepEqual(r2b.body, { ok: true, silinen: 5, kalan: false });
  const r3 = await call("POST", "/app/varlik/cop-bosalt");
  assert.deepEqual(r3.body, { ok: true, silinen: 0, kalan: false });
  assert.equal(R2.dels.length, 2, "boş çöpte R2'ye gidilmez");
  assert.deepEqual(db.prepare("SELECT id FROM marka_varlik WHERE user_id = 1 ORDER BY id").all().map(x => x.id), [kalan1, kalan2]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 2 AND silindi_at IS NOT NULL"), 2, "M'nin çöpü kalır");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", bc), 1, "başka sitenin çöpü kalır");
  assert.deepEqual(kitSatir(2), { logo_id: mler[0], logo_koyu_id: null }, "M'nin kiti değişmez");
  for (const id of mler) assert.ok(R2.store.has(anahtar(id)));
  assert.ok(R2.store.has(anahtar(kalan1)) && R2.store.has(anahtar(kalan2)));
  // M kendi çöpünü boşaltır; kiti NULL
  assert.deepEqual((await call("POST", "/app/varlik/cop-bosalt", { token: tok("M") })).body, { ok: true, silinen: 2, kalan: false });
  assert.deepEqual(kitSatir(2), { logo_id: null, logo_koyu_id: null });
});

test("varlikCleanup: 30 günden eski çöp (nesne + küçük resim + satır + kit) silinir; 29 günlük ve çöp dışı kalır; çağrı başına ≤50 satır", async () => {
  const { db, env, R2, varlik, anahtar, kit, kitSatir } = setup();
  const eski = varlik(1, "logo", { silindi: "-31 days", kucuk: true }), yeni = varlik(1, "gorsel", { silindi: "-29 days" }), canli = varlik(1, "gorsel");
  const yarim = varlik(1, "gorsel", { durum: "yukleniyor" });
  db.prepare("UPDATE marka_varlik SET created_at = datetime('now', '-2 days') WHERE id = ?").run(yarim);
  kit(1, eski, yeni);
  const ke = anahtar(eski);
  await varlikCleanup(env);
  assert.deepEqual(db.prepare("SELECT id FROM marka_varlik ORDER BY id").all().map(x => x.id), [yeni, canli]);
  assert.ok(!R2.store.has(ke) && !R2.store.has(`${ke}.k`));
  assert.ok(R2.store.has(anahtar(yeni)) && R2.store.has(anahtar(canli)));
  assert.deepEqual(kitSatir(), { logo_id: null, logo_koyu_id: yeni }, "kit yalnız silinen id için NULL");

  // parti: 60 eski çöp → 50 + 10
  const s2 = setup();
  for (let i = 0; i < 60; i++) s2.varlik(2, "gorsel", { silindi: "-40 days" });
  await varlikCleanup(s2.env);
  assert.equal(n(s2.db, "SELECT COUNT(*) AS n FROM marka_varlik"), 10);
  assert.equal(s2.R2.dels[0].length, 50);
  await varlikCleanup(s2.env);
  assert.equal(n(s2.db, "SELECT COUNT(*) AS n FROM marka_varlik"), 0);
  await varlikCleanup(s2.env);
  assert.equal(s2.R2.dels.length, 2, "boşken R2'ye gidilmez");
  // marka_kit yokken de çalışır
  const s3 = setup({ db: freshDb({ kit: false }) });
  s3.varlik(1, "gorsel", { silindi: "-31 days" });
  await varlikCleanup(s3.env);
  assert.equal(n(s3.db, "SELECT COUNT(*) AS n FROM marka_varlik"), 0);
});

test("plan kilidi (basic): silme uçları 200 (sil, kalici-sil, cop-bosalt, marka-kit/sil); liste, ?cop=1 ve geri 403 plan_required; kapalı bayrakta hepsi 404", async () => {
  const db = freshDb();
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  const { call, varlik, kit } = setup({ db });
  const a = varlik(1), b = varlik(1), c = varlik(1, "gorsel", { silindi: true });
  kit(1, null);
  const kilit = { ok: false, error: "plan_required", plan: "pro" };
  assert.deepEqual((await call("GET", "/app/varlik")).body, kilit);
  assert.deepEqual((await call("GET", "/app/varlik?cop=1")).body, kilit);
  assert.deepEqual((await call("POST", `/app/varlik/${c}/geri`)).body, kilit);
  assert.equal((await call("POST", `/app/varlik/${a}/sil`)).status, 200);
  assert.equal((await call("POST", `/app/varlik/${b}/kalici-sil`)).status, 200);
  assert.deepEqual((await call("POST", "/app/varlik/cop-bosalt")).body, { ok: true, silinen: 2, kalan: false });
  assert.deepEqual((await call("POST", "/app/marka-kit/sil")).body, { ok: true, silindi: true });
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1"), 0);

  const kapali = setup({ bayrak: "" });
  const x = kapali.varlik(1, "gorsel", { silindi: true });
  for (const [m, p] of [["POST", `/app/varlik/${x}/sil`], ["POST", `/app/varlik/${x}/geri`], ["POST", `/app/varlik/${x}/kalici-sil`], ["POST", "/app/varlik/cop-bosalt"], ["GET", "/app/varlik?cop=1"]]) {
    assert.deepEqual((await kapali.call(m, p)).body, { ok: false, error: "not_found" }, `${m} ${p}`);
  }
  assert.equal(n(kapali.db, "SELECT COUNT(*) AS n FROM marka_varlik"), 1);
});

test("e-posta kapısı (index.js): doğrulanmamış oturumda geri 403 email_unverified; sil, kalici-sil, cop-bosalt serbest", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC } });
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const hit = async path => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method: "POST", headers, body: "{}" }), s.env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  const a = s.varlik(1), b = s.varlik(1), c = s.varlik(1);
  assert.equal((await hit(`/app/varlik/${a}/sil`)).status, 200);
  assert.deepEqual(await hit(`/app/varlik/${a}/geri`), { status: 403, body: { ok: false, error: "email_unverified" } });
  assert.ok(s.db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(a).silindi_at, "geri alınmadı");
  assert.equal((await hit(`/app/varlik/${b}/kalici-sil`)).status, 200);
  assert.equal((await hit(`/app/varlik/${c}/sil`)).status, 200);
  assert.deepEqual((await hit("/app/varlik/cop-bosalt")).body, { ok: true, silinen: 2, kalan: false });
  // CORS ön isteği
  const o = await worker.fetch(new Request("https://forms.test/app/varlik/cop-bosalt", { method: "OPTIONS", headers: { origin: APP } }), s.env, { waitUntil() {} });
  assert.match(o.headers.get("access-control-allow-methods"), /POST/);
});

test("hesap silme: çöpteki satırlar ve nesneleri de silinir; başkasınınki kalır", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const canli = varlik(1, "gorsel", { kucuk: true }), cop = varlik(1, "gorsel", { silindi: true, kucuk: true }), eski = varlik(1, "logo", { silindi: "-40 days" });
  const m = varlik(2, "gorsel", { silindi: true });
  const ks = [canli, cop, eski].map(anahtar);
  sifre(db, 1, "parola-12345");
  const r = await call("POST", "/app/account/delete", { body: { password: "parola-12345" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1"), 0);
  for (const k of ks) assert.ok(!R2.store.has(k), k);
  assert.ok(!R2.store.has(`${ks[0]}.k`) && !R2.store.has(`${ks[1]}.k`));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m), 1);
  assert.ok(R2.store.has(anahtar(m)));
});

test("yönetim özeti (admin-kutuphane): toplam ve en büyükler çöpü saymaz, çöp ayrı alanda", async () => {
  const { env, varlik } = setup();
  varlik(1, "gorsel", { boyut: 3 * MB });
  varlik(1, "gorsel", { boyut: 2 * MB, silindi: true });
  varlik(2, "gorsel", { boyut: 7 * MB, silindi: true });
  const k = await kutuphaneKullanim(env, SMC);
  assert.deepEqual([k.toplam.adet, k.toplam.bayt, k.toplam.hesap], [1, 3 * MB, 1]);
  assert.deepEqual(k.cop, { adet: 2, bayt: 9 * MB, mb: 9 });
  assert.deepEqual(k.en_buyuk.map(x => [x.user_id, x.adet, x.bayt]), [[1, 1, 3 * MB]]);
});

test("0055 uygulanmamışken: çöp/liste/kit uçları 503 not_ready, /v/ 503, temizlik sessiz, çözümleyiciler tablo yok gibi", async () => {
  const { db, env, call } = setup({ db: freshDb({ cop: false }) });
  db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, created_at) VALUES (1, ?, 'gorsel', 'image/png', 10, 'v/1/x', 'yukleniyor', datetime('now', '-3 days'))").run(SMC);
  for (const [m, p] of [["GET", "/app/varlik"], ["GET", "/app/varlik?cop=1"], ["GET", "/app/varlik/1"], ["POST", "/app/varlik/1/sil"], ["POST", "/app/varlik/1/geri"],
    ["POST", "/app/varlik/1/kalici-sil"], ["POST", "/app/varlik/cop-bosalt"], ["GET", "/app/marka-kit"]]) {
    assert.deepEqual(await call(m, p), { status: 503, body: { ok: false, error: "not_ready" } }, `${m} ${p}`);
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik"), 1, "kalıcı silme göçsüz çalışmaz");
  const s = Math.floor(Date.now() / 1000) + 60;
  assert.equal(await vGet(env, `https://forms.test/v/1?s=${s}&h=${"a".repeat(64)}`), 503);
  await varlikCleanup(env);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik"), 1, "temizlik göç gelene kadar bekler");
  await assert.rejects(varlikSahipTurler(env.DB, 1, SMC, [1]), /no such table/);
  assert.deepEqual(await kutuphaneListe(env.DB, 1, SMC), []);
  assert.deepEqual(await kutuphaneMedyaListe(env.DB, 1, SMC), []);
});

// ── Çöp tavanı (copBuda), süresi geçmiş çöpün gizlenmesi, çöp küçük resmi, kitte çöpteki logonun korunması ──

test("çöp tavanı (adet): 250 çöp doluyken çöpe atmak en eski çöpü kalıcı siler (R2 + küçük resim + kit NULL); cop_kota", async () => {
  const { db, R2, call, varlik, anahtar, kit, kitSatir } = setup();
  assert.equal(V.COP_MAX_ADET, 250);
  assert.equal(V.COP_MAX_BAYT, 500_000_000);
  const cop = [];
  for (let i = 0; i < 250; i++) cop.push(varlik(1, i === 0 ? "logo" : "gorsel", { silindi: `-${250 - i} minutes`, kucuk: i === 0 }));
  const enEski = cop[0], ka = anahtar(enEski);
  kit(1, enEski);
  const m = varlik(2, "gorsel", { silindi: "-300 minutes" });
  const a = varlik(1, "gorsel");
  const r = await call("POST", `/app/varlik/${a}/sil`);
  assert.deepEqual([r.status, r.body], [200, { ok: true, id: a, silindi: true, cop: true, kalan_gun: 30, budanan: 1, kota: JSON.parse(kotaHam(db)) }]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", enEski), 0, "en eski çöp kalıcı silindi");
  assert.deepEqual(R2.dels, [[ka, `${ka}.k`]], "R2: nesne + küçük resim tek çağrıda");
  assert.equal(kitSatir().logo_id, null, "kit başvurusu NULL");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1 AND silindi_at IS NOT NULL"), 250, "çöp tavanda kalır");
  assert.ok(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(a).silindi_at, "az önce atılan çöpte");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m), 1, "başkasının çöpüne dokunulmaz");
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.deepEqual(cl.body.cop_kota, { adet: 250, adet_max: 250, bayt: 2500, bayt_max: 500_000_000 });
  assert.ok(!("cop_kota" in (await call("GET", "/app/varlik")).body), "normal listede cop_kota yok");
  // bir sonraki silme yine tam bir satır budar (sıradaki en eski)
  const b = varlik(1, "gorsel");
  assert.equal((await call("POST", `/app/varlik/${b}/sil`)).body.budanan, 1);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", cop[1]), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1 AND silindi_at IS NOT NULL"), 250);
});

test("çöp tavanı (bayt): birikimli boyut 500 MB'ı aşınca en eskiler budanır; tavan altındaysa hiçbir şey; az önce atılan (en yeni) satır budanmaz", async () => {
  const { db, R2, call, varlik } = setup();
  const t1 = varlik(1, "video", { boyut: 300 * MB, silindi: "-3 hours" });
  const t2 = varlik(1, "video", { boyut: 150 * MB, silindi: "-2 hours" });
  const t3 = varlik(1, "gorsel", { boyut: 40 * MB, silindi: "-1 hours" });
  const m = varlik(2, "video", { boyut: 600 * MB, silindi: true });
  const v = varlik(1, "video", { boyut: 20 * MB });
  // en yeniden: v 20, t3 60, t2 210, t1 510 > 500 → t1
  assert.equal((await call("POST", `/app/varlik/${v}/sil`)).body.budanan, 1);
  assert.deepEqual(db.prepare("SELECT id FROM marka_varlik WHERE user_id = 1 ORDER BY id").all().map(x => x.id), [t2, t3, v]);
  assert.equal(R2.dels.length, 1);
  // w 50, v 70, t3 110, t2 260 → tavan altında
  const w = varlik(1, "video", { boyut: 50 * MB });
  assert.equal((await call("POST", `/app/varlik/${w}/sil`)).body.budanan, 0);
  assert.equal(R2.dels.length, 1, "tavan altında R2 çağrısı yok");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m), 1, "başkasının 600 MB çöpü kendi silmesine kadar kalır");
  // kullanıcı 2: kendi tek dosyası tavanı aşsa da (600 MB, eski sınır) en yeni satır budanmaz; eklenen yeni çöp onu iter
  const m2 = varlik(2, "gorsel", { boyut: 10 });
  const r2b = await call("POST", `/app/varlik/${m2}/sil`, { token: tok("M") });
  assert.equal(r2b.body.budanan, 1);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m2), 1, "az önce atılan kalır");
});

test("çöp tavanı: süresi geçmiş (30 gün+) çöp, çöpe atan istekte de kalıcı silinir (budanan saymaz, kt2ux1); 29 günlük ve çöp dışı kalır", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const eski = varlik(1, "logo", { silindi: "-31 days", kucuk: true }), taze = varlik(1, "gorsel", { silindi: "-29 days" }), canli = varlik(1, "gorsel");
  const ke = anahtar(eski);
  const a = varlik(1, "gorsel");
  assert.equal((await call("POST", `/app/varlik/${a}/sil`)).body.budanan, 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", eski), 0);
  assert.deepEqual(R2.dels, [[ke, `${ke}.k`]]);
  for (const id of [taze, canli, a]) assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", id), 1, String(id));
  assert.equal(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(canli).silindi_at, null);
  // budama hatası (R2 delete düşer) çöpe atmayı bozmaz: 200, budanan 0, satır çöpte
  const s2 = setup();
  s2.varlik(1, "gorsel", { silindi: "-31 days" });
  const b = s2.varlik(1, "gorsel");
  s2.R2.delete = async () => { throw new Error("r2 düştü"); };
  const hata = console.error; console.error = () => {};
  try {
    const r = await s2.call("POST", `/app/varlik/${b}/sil`);
    assert.deepEqual([r.status, r.body.budanan], [200, 0]);
  } finally { console.error = hata; }
  assert.ok(s2.db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(b).silindi_at);
});

test("süresi geçmiş çöp: ?cop=1 listesi gizler; cop_kota da saymaz (ktux2 VE-12c: sayaç = liste)", async () => {
  const { call, varlik } = setup();
  const eski = varlik(1, "gorsel", { silindi: "-31 days", boyut: 7 }), taze = varlik(1, "gorsel", { silindi: "-1 days", boyut: 5 });
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.deepEqual(cl.body.varliklar.map(x => x.id), [taze]);
  assert.ok(!cl.body.varliklar.some(x => x.id === eski));
  assert.deepEqual([cl.body.cop_kota.adet, cl.body.cop_kota.bayt], [1, 5], "sayaç listeyle aynı: temizlik bekleyen süresi geçmiş çöp sayılmaz");
});

test("çöp küçük resmi: çöpteki satırın …/kucuk'u okunur (liste kucuk:true); dosya, imza, /v/ kapalı; süresi geçmiş ve başkasınınki 404", async () => {
  const { env, call, varlik } = setup();
  const a = varlik(1, "gorsel", { kucuk: true }), v = varlik(1, "video", { kucuk: true });
  const eski = varlik(1, "gorsel", { silindi: "-31 days", kucuk: true }), m = varlik(2, "gorsel", { silindi: true, kucuk: true });
  const im = await call("GET", `/app/varlik/${a}/imza`);
  assert.equal(im.status, 200);
  for (const id of [a, v]) assert.equal((await call("POST", `/app/varlik/${id}/sil`)).status, 200);
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.deepEqual(cl.body.varliklar.map(x => [x.id, x.kucuk]), [[v, true], [a, true]]);
  for (const id of [a, v]) {
    assert.equal((await call("GET", `/app/varlik/${id}/kucuk`)).status, 200, `çöpteki ${id} küçük resmi`);
    assert.equal((await call("GET", `/app/varlik/${id}`)).status, 404, `çöpteki ${id} dosyası kapalı`);
    assert.equal((await call("GET", `/app/varlik/${id}/imza`)).status, 404);
  }
  assert.equal(await vGet(env, im.body.url), 403, "/v/ çöpü okumaz");
  assert.equal((await call("GET", `/app/varlik/${eski}/kucuk`)).status, 404, "süresi geçmiş çöp");
  assert.equal((await call("GET", `/app/varlik/${m}/kucuk`)).status, 404, "başkasının çöpü");
  assert.equal((await call("GET", `/app/varlik/${m}/kucuk`, { token: tok("M") })).status, 200, "sahibi okur");
  // kalıcı silinince 404
  assert.equal((await call("POST", `/app/varlik/${a}/kalici-sil`)).status, 200);
  assert.equal((await call("GET", `/app/varlik/${a}/kucuk`)).status, 404);
});

test("kit: logo çöpteyken PUT (logo alanı gelmeden) logo id'sini korur, geri alınca kite döner; açık yeni logo ve kalıcı silme yine yazar", async () => {
  const { call, varlik, kit, kitSatir } = setup();
  const a = varlik(1, "logo"), b = varlik(1, "logo"), c = varlik(1, "gorsel");
  kit(1, a, b);
  assert.equal((await call("POST", `/app/varlik/${a}/sil`)).status, 200);
  assert.equal((await call("POST", `/app/varlik/${b}/sil`)).status, 200);
  // istemci GET'te ikisini de null görür, yalnız renk kaydeder
  const g = await call("GET", "/app/marka-kit");
  assert.deepEqual([g.body.kit.logo_id, g.body.kit.logo_koyu_id], [null, null]);
  const p = await call("PUT", "/app/marka-kit", { body: { renkler: ["#000000", "#FFFFFF"] } });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.deepEqual([p.body.kit.logo_id, p.body.kit.logo_koyu_id], [null, null], "yanıt GET gibi çöpü göstermez");
  assert.deepEqual(kitSatir(), { logo_id: a, logo_koyu_id: b }, "çöpteki logo id'leri korunur");
  assert.equal((await call("POST", `/app/varlik/${a}/geri`)).status, 200);
  const g2 = await call("GET", "/app/marka-kit");
  assert.deepEqual([g2.body.kit.logo_id, g2.body.kit.renkler], [a, ["#000000", "#FFFFFF"]], "geri alınca logo + yeni renkler");
  // canlı logo + null → temizlenir (tam yazım değişmedi)
  assert.equal((await call("PUT", "/app/marka-kit", { body: {} })).status, 200);
  assert.deepEqual(kitSatir(), { logo_id: null, logo_koyu_id: b }, "canlı a null'landı; çöpteki b korunur");
  // çöpteki koyu logo yerine açık yeni değer yazılır
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_koyu_id: c } })).status, 200);
  assert.deepEqual(kitSatir(), { logo_id: null, logo_koyu_id: c });
  // kalıcı silme kiti NULL'lar, sonra PUT korunacak bir şey bulmaz
  await call("PUT", "/app/marka-kit", { body: { logo_id: a } });
  assert.equal((await call("POST", `/app/varlik/${a}/sil`)).status, 200);
  assert.equal((await call("POST", `/app/varlik/${a}/kalici-sil`)).status, 200);
  assert.equal(kitSatir().logo_id, null);
  assert.equal((await call("PUT", "/app/marka-kit", { body: {} })).status, 200);
  assert.deepEqual(kitSatir(), { logo_id: null, logo_koyu_id: null });
});

// ---- ktux2: yarım satır kalıcı silinir (VE-1), hayalet satırlar sayılmaz, çöp sayacı = liste (VE-12c) ----
// Yanıtın baytı (anahtar sırası dahil) JSON.stringify ile denetlenir: istemci (varlik-cop.js) cop alanına bakar.
const HAM = r => JSON.stringify(r.body);
// kt2ux1: sil / cop-tasi yanıtının sonundaki kota alanı (liste ucuyla aynı biçim); beklenen değer satırlardan ayrıca sayılır
const kotaHam = (db, uid = 1) => { const x = db.prepare("SELECT COUNT(*) AS a, COALESCE(SUM(boyut), 0) AS b FROM marka_varlik WHERE user_id = ? AND site = ? AND silindi_at IS NULL").get(uid, SMC);
  return `{"adet":${x.a},"adet_max":250,"bayt":${x.b},"bayt_max":500000000,"gun":0,"gun_max":60}`; };

test("ktux2 sil: yarım satır (yukleniyor) çöpe gitmez, kalıcı silinir (yarim:true, cop:true korunur); R2'den yalnız o satırın anahtarı + küçük resmi", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const h = varlik(1, "gorsel"); // hazır, aynı kullanıcı: dokunulmaz
  const y = varlik(1, "video", { durum: "yukleniyor", boyut: 50 * MB, kucuk: true });
  const ky = anahtar(y), kh = anahtar(h);
  const r = await call("POST", `/app/varlik/${y}/sil`);
  assert.equal(r.status, 200);
  assert.equal(HAM(r), `{"ok":true,"id":${y},"silindi":true,"cop":true,"yarim":true,"kalan_gun":0,"budanan":0,"kota":${kotaHam(db)}}`);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", y), 0, "satır D1'den gitti (çöpte değil)");
  assert.deepEqual(R2.dels, [[ky, `${ky}.k`]], "R2: yalnız o satırın nesnesi + küçük resmi, tek çağrı");
  assert.deepEqual([R2.store.has(ky), R2.store.has(`${ky}.k`), R2.store.has(kh)], [false, false, true]);
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.deepEqual([cl.body.varliklar.length, cl.body.cop_kota.adet, cl.body.cop_kota.bayt], [0, 0, 0], "çöpte görünmez, sayılmaz");
  assert.equal(HAM(await call("POST", `/app/varlik/${y}/sil`)), `{"ok":false,"error":"not_found"}`, "ikinci sil 404");
  assert.equal(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(h).silindi_at, null, "hazır satır yerinde");
});

test("ktux2 sil: hazır satırın yanıtı bayt bayt sabit (çöp, R2'ye dokunmaz); hazır satır yarım dalında asla silinmez", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const h = varlik(1, "gorsel", { kucuk: true });
  const r = await call("POST", `/app/varlik/${h}/sil`);
  assert.equal(r.status, 200);
  assert.equal(HAM(r), `{"ok":true,"id":${h},"silindi":true,"cop":true,"kalan_gun":30,"budanan":0,"kota":${kotaHam(db)}}`);
  assert.ok(!("yarim" in r.body));
  assert.deepEqual(R2.dels, [], "R2'ye dokunulmaz");
  assert.ok(R2.store.has(anahtar(h)) && R2.store.has(`${anahtar(h)}.k`));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ? AND silindi_at IS NOT NULL AND durum = 'hazir'", h), 1, "satır çöpte");
  // kt2ux1: süresi geçmiş hazır çöp silinir ama budanan'a girmez
  const eski = varlik(1, "gorsel", { silindi: "-31 days" }), h2 = varlik(1, "gorsel");
  const r2b = await call("POST", `/app/varlik/${h2}/sil`);
  assert.equal(HAM(r2b), `{"ok":true,"id":${h2},"silindi":true,"cop":true,"kalan_gun":30,"budanan":0,"kota":${kotaHam(db)}}`);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", eski), 0);
  // geri yanıtı: liste satırı biçimi + kota (kt2ux1)
  const g = await call("POST", `/app/varlik/${h}/geri`);
  assert.deepEqual(Object.keys(g.body), ["ok", "varlik", "kota"]);
  assert.deepEqual(Object.keys(g.body.varlik), ["id", "tur", "mime", "boyut", "ad", "etiket", "en", "boy", "sure", "durum", "kucuk", "created_at"]);
});

test("ktux2 sil sahiplik: başka kullanıcının ya da başka sitenin yarım satırı silinmez (404, R2'ye dokunulmaz); çöpteki eski hayalet 404", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const m = varlik(2, "gorsel", { durum: "yukleniyor" }); // aynı site, başka kullanıcı
  const bs = varlik(1, "gorsel", { durum: "yukleniyor", site: "brandcorner.co" }); // aynı user_id, başka site
  const b3 = varlik(3, "gorsel", { durum: "yukleniyor", site: "brandcorner.co" }); // başka sitenin kullanıcısı
  const hay = varlik(1, "gorsel", { durum: "yukleniyor", silindi: "-1 hours" }); // ktux2 öncesi çöpe düşmüş hayalet
  for (const id of [m, bs, b3, hay]) {
    const r = await call("POST", `/app/varlik/${id}/sil`);
    assert.deepEqual([r.status, HAM(r)], [404, `{"ok":false,"error":"not_found"}`], String(id));
    assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", id), 1, `${id} yerinde`);
    assert.ok(R2.store.has(anahtar(id)));
  }
  assert.deepEqual(R2.dels, []);
  // M kendi yarım satırını siler
  const rm = await call("POST", `/app/varlik/${m}/sil`, { token: tok("M") });
  assert.equal(rm.body.yarim, true);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", m), 0);
});

test("ktux2 sil: yarım satırın R2 silmesi düşse de satır gider, yanıt 200 yarim (hata günlüğe); hazır satır etkilenmez", async () => {
  const { db, R2, call, varlik } = setup();
  const y = varlik(1, "gorsel", { durum: "yukleniyor" }), h = varlik(1, "gorsel");
  R2.delete = async () => { throw new Error("r2 düştü"); };
  const eh = console.error; let log = ""; console.error = (...a) => { log += a.join(" "); };
  try {
    const r = await call("POST", `/app/varlik/${y}/sil`);
    assert.deepEqual([r.status, r.body.yarim], [200, true]);
  } finally { console.error = eh; }
  assert.match(log, /varlik sil yarim depoSil/);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", y), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", h), 1);
});

test("ktux2 hayalet satırlar: 10 × 50 MB çöpteki yarım satır gerçek çöpü budamaz; ?cop=1, cop_kota ve geri onları görmez", async () => {
  const { db, R2, call, varlik } = setup();
  const gercek = varlik(1, "video", { boyut: 40 * MB, silindi: "-2 hours" });
  const hay = [];
  for (let i = 0; i < 10; i++) hay.push(varlik(1, "video", { durum: "yukleniyor", boyut: 50 * MB, silindi: `-${60 - i} minutes` }));
  const v = varlik(1, "video", { boyut: 20 * MB });
  // eski hesapla en yeniden: v 20, hayaletler 70 … 520 > 500 → son hayalet ve gerçek çöp budanırdı
  const r = await call("POST", `/app/varlik/${v}/sil`);
  assert.equal(HAM(r), `{"ok":true,"id":${v},"silindi":true,"cop":true,"kalan_gun":30,"budanan":0,"kota":${kotaHam(db)}}`);
  assert.deepEqual(R2.dels, []);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", gercek), 1, "gerçek çöp kalır");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE durum = 'yukleniyor'"), 10, "hayaletleri saatlik temizlik siler, sil değil");
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.deepEqual(cl.body.varliklar.map(x => x.id), [v, gercek], "çöp listesinde yalnız hazır satırlar");
  assert.deepEqual([cl.body.cop_kota.adet, cl.body.cop_kota.bayt], [2, 60 * MB], "sayaç listeyle aynı");
  for (const id of [hay[0], hay[9]]) assert.equal(HAM(await call("POST", `/app/varlik/${id}/geri`)), `{"ok":false,"error":"not_found"}`, "hayalet geri gelmez");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE silindi_at IS NULL AND durum = 'yukleniyor'"), 0);
  // saatlik temizlik 24 sa sonra hayaletleri siler (created_at eski)
  db.exec("UPDATE marka_varlik SET created_at = datetime('now', '-2 days') WHERE durum = 'yukleniyor'");
  await varlikCleanup(setup({ db }).env);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE durum = 'yukleniyor'"), 0);
});

test("ktux2 VE-12c: süresi geçmiş ve hayalet çöp varken cop_kota.adet çöp liste sayısına eşit (tavan hesabı ayrı)", async () => {
  const { call, varlik } = setup();
  for (let i = 0; i < 3; i++) varlik(1, "gorsel", { silindi: "-31 days", boyut: 7 });
  varlik(1, "gorsel", { silindi: "-3 days", durum: "yukleniyor", boyut: 9 });
  const taze = [varlik(1, "gorsel", { silindi: "-1 days", boyut: 5 }), varlik(1, "logo", { silindi: "-29 days", boyut: 4 })];
  varlik(2, "gorsel", { silindi: true }); // başkasınınki
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.equal(cl.body.varliklar.length, taze.length);
  assert.deepEqual([cl.body.cop_kota.adet, cl.body.cop_kota.bayt], [2, 9]);
  assert.deepEqual([cl.body.cop_kota.adet_max, cl.body.cop_kota.bayt_max], [V.COP_MAX_ADET, V.COP_MAX_BAYT]);
});
