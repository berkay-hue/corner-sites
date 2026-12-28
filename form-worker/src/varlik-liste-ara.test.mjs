// node --test src/varlik-liste-ara.test.mjs — Kütüphane K2 liste ucu (src/varlik.js, GET /app/varlik): ?q= (ad ya da etiket,
// büyük/küçük harf ve Türkçe harf duyarsız, ≤80, LIKE % _ \\ kaçırılır, bağlı parametre), ?sirala=yeni|eski|ad|boyut (geçersiz
// 400 bad_param), imleç (yeni/eski id, ad/boyut base64url {deger,id}; bozuk 400 bad_param), sayfa 2 tekrarsız, ?cop=1 + q,
// parametresiz yanıt birebir eski (yankı yok), plan kilidi. D1 yerine node:sqlite, R2 yerine bellek içi sahte; gerçek ağ yok.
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
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { platform } = await import("./platform.js");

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
// ad/etiket/boyut verili satır
const ekle = (db, uid, { ad = "", etiket = "", boyut = 10, tur = "gorsel", silindi = null, site = SMC } = {}) => {
  const sa = silindi == null ? null : db.prepare("SELECT datetime('now', ?) AS t").get(silindi === true ? "+0 seconds" : silindi).t;
  return Number(db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum, ad, etiket, silindi_at) VALUES (?, ?, ?, 'image/png', ?, ?, 'hazir', ?, ?, ?)")
    .run(uid, site, tur, boyut, `v/${uid}/x${Math.random().toString(36).slice(2)}`, ad, etiket, sa).lastInsertRowid);
};
const ids = r => r.body.varliklar.map(v => v.id);
const enc = s => encodeURIComponent(s);
const imlec = o => Buffer.from(JSON.stringify(o)).toString("base64url");

test("parametresiz yanıt birebir eski: yankı yok, sıra id DESC, once=id; bozuk once eskisi gibi bad_input", async () => {
  const { db, call } = setup();
  const a = ekle(db, 1, { ad: "a" }), b = ekle(db, 1, { ad: "b" });
  const r = await call("GET", "/app/varlik");
  assert.equal(r.status, 200);
  assert.deepEqual(Object.keys(r.body).sort(), ["kota", "ok", "sonraki", "varliklar"]);
  assert.ok(!("sirala" in r.body) && !("q" in r.body), "yankı yok");
  assert.deepEqual(ids(r), [b, a]);
  assert.ok(!("_sk" in r.body.varliklar[0]));
  assert.deepEqual(ids(await call("GET", `/app/varlik?once=${b}`)), [a]);
  const k = await call("GET", "/app/varlik?once=abc");
  assert.equal(k.status, 400);
  assert.equal(k.body.error, "bad_input");
  assert.equal(k.body.field, "once");
});

test("q: ad ya da etikette; büyük/küçük harf ve Türkçe harf duyarsız; boş q süzmez; yankı", async () => {
  const { db, call } = setup();
  const s1 = ekle(db, 1, { ad: "Şirket Logosu", etiket: "kampanya" });
  const s2 = ekle(db, 1, { ad: "IŞIK görseli", etiket: "" });
  const s3 = ekle(db, 1, { ad: "afis", etiket: "yaz,KAMPANYA" });
  ekle(db, 2, { ad: "şirket başkasının" }); // başka kullanıcı görünmez
  let r = await call("GET", `/app/varlik?q=${enc("şİRKET")}`);
  assert.equal(r.status, 200);
  assert.deepEqual(ids(r), [s1]);
  assert.equal(r.body.sirala, "yeni");
  assert.equal(r.body.q, "şİRKET");
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("ışık")}`)), [s2], "ı/I/İ katlanır");
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("kampanya")}`)), [s3, s1], "etiket");
  r = await call("GET", `/app/varlik?q=${enc("   ")}`);
  assert.deepEqual(ids(r), [s3, s2, s1]);
  assert.equal(r.body.q, "");
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=yok&tur=gorsel`)), []);
});

test("q: LIKE özel karakterleri (% _ \\) birebir aranır; SQL metni bağlı parametre", async () => {
  const { db, call } = setup();
  const yuzde = ekle(db, 1, { ad: "indirim %50" });
  const alt = ekle(db, 1, { ad: "dosya_1" });
  const ters = ekle(db, 1, { ad: "a\\b" });
  ekle(db, 1, { ad: "indirim 50" }); ekle(db, 1, { ad: "dosyaX1" }); ekle(db, 1, { ad: "ab" });
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("%")}`)), [yuzde]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("_")}`)), [alt]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("a_1")}`)), [alt]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("\\")}`)), [ters]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("' OR 1=1 --")}`)), []);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik"), 6, "tablo sağlam");
});

test("q: en çok 80 karakter; 81 → 400 bad_param", async () => {
  const { call } = setup();
  assert.equal((await call("GET", `/app/varlik?q=${"a".repeat(80)}`)).status, 200);
  assert.deepEqual((await call("GET", `/app/varlik?q=${"a".repeat(81)}`)).body, { ok: false, error: "bad_param", field: "q" });
});

test("sirala: yeni, eski, ad (A-Z, harf duyarsız), boyut (büyükten); boş = yeni; geçersiz 400 bad_param", async () => {
  const { db, call } = setup();
  const x = ekle(db, 1, { ad: "beta", boyut: 30 });
  const y = ekle(db, 1, { ad: "Alfa", boyut: 10 });
  const z = ekle(db, 1, { ad: "çay", boyut: 30 });
  const w = ekle(db, 1, { ad: "", boyut: 20 });
  const r = await call("GET", "/app/varlik?sirala=yeni");
  assert.deepEqual(ids(r), [w, z, y, x]);
  assert.equal(r.body.sirala, "yeni");
  assert.deepEqual(ids(await call("GET", "/app/varlik?sirala=")), [w, z, y, x]);
  assert.deepEqual(ids(await call("GET", "/app/varlik?sirala=eski")), [x, y, z, w]);
  assert.deepEqual(ids(await call("GET", "/app/varlik?sirala=ad")), [w, y, x, z], "boş ad başta; Alfa < beta < çay (Türk alfabesi, K-sira: varlik-sira-tr.test.mjs)");
  assert.deepEqual(ids(await call("GET", "/app/varlik?sirala=boyut")), [z, x, w, y], "eşit boyutta yeni id önce");
  for (const s of ["YENI", "tarih", "ad;", "boyut desc"]) {
    assert.deepEqual((await call("GET", `/app/varlik?sirala=${enc(s)}`)).body, { ok: false, error: "bad_param", field: "sirala" }, s);
  }
});

async function tumSayfalar(call, yol) {
  const gorulen = [];
  let once = null, tur = 0;
  do {
    const r = await call("GET", yol + (once == null ? "" : `&once=${enc(String(once))}`));
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.ok(r.body.varliklar.length <= 50);
    gorulen.push(...ids(r));
    once = r.body.sonraki;
    assert.ok(++tur < 10);
  } while (once != null);
  return { gorulen, tur };
}

test("imleç: 4 sıralamada sayfa 2 tekrarsız ve eksiksiz; eşit değerlerde id ile kararlı; q + cop ile birlikte", async () => {
  const { db, call } = setup();
  const hep = [];
  for (let i = 0; i < 123; i++) hep.push(ekle(db, 1, { ad: ["Beta", "alfa", "Çam", "beta"][i % 4] + (i % 7 === 0 ? "" : " " + (i % 3)), boyut: 100 + (i % 5), etiket: i % 2 ? "tek" : "cift" }));
  const satir = id => db.prepare("SELECT ad, boyut FROM marka_varlik WHERE id = ?").get(id);
  for (const s of ["yeni", "eski", "ad", "boyut"]) {
    const { gorulen, tur } = await tumSayfalar(call, `/app/varlik?sirala=${s}`);
    assert.equal(tur, 3, s);
    assert.equal(new Set(gorulen).size, gorulen.length, s + ": tekrar yok");
    assert.deepEqual([...gorulen].sort((a, b) => a - b), [...hep].sort((a, b) => a - b), s + ": eksik yok");
    if (s === "boyut") for (let i = 1; i < gorulen.length; i++) {
      const p = satir(gorulen[i - 1]), c = satir(gorulen[i]);
      assert.ok(p.boyut > c.boyut || (p.boyut === c.boyut && gorulen[i - 1] > gorulen[i]), "boyut sırası");
    }
  }
  const ilk = await call("GET", "/app/varlik?sirala=ad");
  assert.equal(typeof ilk.body.sonraki, "string");
  const o = JSON.parse(Buffer.from(ilk.body.sonraki, "base64url").toString("utf8"));
  assert.deepEqual(Object.keys(o).sort(), ["deger", "dil", "id", "surum"], "K-sira: ad imleci sürümlü + dilli");
  assert.equal(o.id, ilk.body.varliklar[49].id);
  const yeni = await call("GET", "/app/varlik?sirala=yeni");
  assert.equal(yeni.body.sonraki, yeni.body.varliklar[49].id, "yeni'de imleç eskisi gibi id");
  // q ile sayfalama
  const { gorulen } = await tumSayfalar(call, `/app/varlik?sirala=boyut&q=tek`);
  assert.equal(gorulen.length, 61);
  assert.equal(new Set(gorulen).size, 61);
});

test("bozuk imleç: ad/boyut'ta 400 bad_param; sirala verilince yeni/eski'de de bad_param", async () => {
  const { db, call } = setup();
  ekle(db, 1, { ad: "a" });
  const bozuk = ["abc", "!!!", imlec({ deger: 5 }), imlec({ deger: "x", id: 0 }), imlec({ deger: "x", id: 1.5 }), imlec([1, 2]), Buffer.from("{bozuk").toString("base64url"), "a".repeat(1300)];
  for (const s of bozuk) {
    assert.deepEqual((await call("GET", `/app/varlik?sirala=ad&once=${enc(s)}`)).body, { ok: false, error: "bad_param", field: "once" }, "ad " + s);
  }
  assert.equal((await call("GET", `/app/varlik?sirala=boyut&once=${imlec({ deger: "çok", id: 3 })}`)).body.error, "bad_param", "boyut değeri sayı olmalı");
  assert.equal((await call("GET", `/app/varlik?sirala=boyut&once=${imlec({ deger: -1, id: 3 })}`)).body.error, "bad_param");
  assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${imlec({ deger: 7, id: 3 })}`)).body.error, "bad_param", "ad değeri metin olmalı");
  assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${imlec({ deger: "ş", id: 3, surum: 2, dil: "tr" })}`)).status, 200);
  assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${imlec({ deger: "ş", id: 3 })}`)).body.error, "bad_param", "K-sira: sürümsüz (eski) ad imleci");
  assert.deepEqual((await call("GET", "/app/varlik?sirala=eski&once=x1")).body, { ok: false, error: "bad_param", field: "once" });
});

test("?cop=1 + q + sirala: yalnız taze çöp; silindi_at/kalan_gun + cop_kota korunur; ana listeye sızmaz", async () => {
  const { db, call } = setup();
  const ana = ekle(db, 1, { ad: "rapor ana" });
  const c1 = ekle(db, 1, { ad: "rapor eski", boyut: 5, silindi: "-3 days" });
  const c2 = ekle(db, 1, { ad: "Rapor yeni", boyut: 50, silindi: true });
  ekle(db, 1, { ad: "rapor süresi geçmiş", silindi: "-31 days" });
  ekle(db, 1, { ad: "başka", silindi: true });
  let r = await call("GET", `/app/varlik?cop=1&q=rapor`);
  assert.equal(r.status, 200);
  assert.deepEqual(ids(r), [c2, c1]);
  assert.ok(r.body.cop_kota && r.body.varliklar.every(v => typeof v.kalan_gun === "number" && v.silindi_at));
  assert.equal(r.body.varliklar.find(v => v.id === c1).kalan_gun, 27);
  assert.equal(r.body.sirala, "yeni");
  assert.deepEqual(ids(await call("GET", `/app/varlik?cop=1&q=rapor&sirala=boyut`)), [c2, c1]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?cop=1&q=rapor&sirala=eski`)), [c1, c2]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=rapor`)), [ana]);
  assert.equal((await call("GET", `/app/varlik?cop=1&sirala=yanlis`)).body.error, "bad_param");
});

test("plan kilidi: basic planda q/sirala ile de 403 plan_required", async () => {
  const db = freshDb();
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  const { call } = setup({ db });
  assert.deepEqual((await call("GET", "/app/varlik?q=a&sirala=ad")).body, { ok: false, error: "plan_required", plan: "pro" });
  assert.deepEqual((await call("GET", "/app/varlik?cop=1&q=a")).body, { ok: false, error: "plan_required", plan: "pro" });
});

// ---- ktux2 ----
const SIL_RE = /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/;
test("ktux2 VE-11: çöpte yeni/eski silinme zamanına göre; imleç {deger: silindi_at, id}; sayfa 2/3 tekrarsız ve eksiksiz (eşit saniyede id)", async () => {
  const { db, call } = setup();
  const hep = [];
  // silinme zamanı id sırasıyla ilişkisiz; 40 farklı saniyede 123 satır (eşitler id ile kararlı)
  for (let i = 0; i < 123; i++) hep.push(ekle(db, 1, { ad: "c" + i, silindi: `-${(i * 17) % 40} minutes` }));
  ekle(db, 1, { ad: "çöp dışı" }); ekle(db, 2, { ad: "başkası", silindi: true }); ekle(db, 1, { ad: "süresi geçmiş", silindi: "-31 days" });
  const sz = id => db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(id).silindi_at;
  for (const [yol, yon] of [["/app/varlik?cop=1", -1], ["/app/varlik?cop=1&sirala=yeni", -1], ["/app/varlik?cop=1&sirala=eski", 1], ["/app/varlik?cop=1&sirala=yeni&q=c", -1]]) {
    const { gorulen, tur } = await tumSayfalar(call, yol);
    assert.equal(tur, 3, yol);
    assert.equal(new Set(gorulen).size, gorulen.length, yol + ": tekrar yok");
    assert.deepEqual([...gorulen].sort((a, b) => a - b), [...hep].sort((a, b) => a - b), yol + ": eksik yok");
    for (let i = 1; i < gorulen.length; i++) {
      const p = sz(gorulen[i - 1]), c = sz(gorulen[i]);
      const dogru = yon < 0 ? p > c || (p === c && gorulen[i - 1] > gorulen[i]) : p < c || (p === c && gorulen[i - 1] < gorulen[i]);
      assert.ok(dogru, `${yol}: ${i}. sırada silinme zamanı sırası`);
    }
  }
  const ilk = await call("GET", "/app/varlik?cop=1");
  assert.ok(!("sirala" in ilk.body), "parametresiz çöp yanıtı yankısız (eskisi gibi)");
  const o = JSON.parse(Buffer.from(ilk.body.sonraki, "base64url").toString("utf8"));
  assert.deepEqual(Object.keys(o), ["deger", "id"]);
  assert.match(o.deger, SIL_RE);
  assert.deepEqual([o.id, o.deger], [ilk.body.varliklar[49].id, ilk.body.varliklar[49].silindi_at]);
  // eski (sayı) imleç ya da başka sıralamanın imleci: 400 bad_param once → istemci baştan ister (listeIste)
  for (const bozuk of ["5", imlec({ deger: 12, id: 3 }), imlec({ deger: "dün", id: 3 }), imlec({ deger: "2026-12-28 10:00:00" }), imlec({ deger: "ş", id: 3, surum: 2, dil: "tr" })]) {
    for (const s of ["", "&sirala=yeni", "&sirala=eski"]) {
      assert.deepEqual((await call("GET", `/app/varlik?cop=1${s}&once=${enc(bozuk)}`)).body, { ok: false, error: "bad_param", field: "once" }, bozuk + s);
    }
  }
  // ana liste değişmedi: yeni'de imleç id, sıra id DESC
  const ana = await call("GET", "/app/varlik");
  assert.deepEqual(ids(ana).length, 1);
  // çöpte ad/boyut sıralaması eskisi gibi
  const ad = await call("GET", "/app/varlik?cop=1&sirala=ad");
  assert.deepEqual(Object.keys(JSON.parse(Buffer.from(ad.body.sonraki, "base64url").toString("utf8"))).sort(), ["deger", "dil", "id", "surum"]);
});

test("ktux2 VE-4: NFD yazılmış adlar ve etiketler aramada bulunur (eski satır); işaret silinmez ('urun' 'ürün'ü bulmaz)", async () => {
  const { db, call } = setup();
  const nfd = s => s.normalize("NFD");
  const urun = ekle(db, 1, { ad: nfd("Ürün-foto.png") });
  const izmir = ekle(db, 1, { ad: nfd("İzmir Şubesi") });
  const cicek = ekle(db, 1, { ad: "afis", etiket: nfd("çiçek,öğle") });
  const nfc = ekle(db, 1, { ad: "Ürün kataloğu" });
  assert.notEqual(db.prepare("SELECT ad FROM marka_varlik WHERE id = ?").get(urun).ad, "Ürün-foto.png", "satır gerçekten NFD");
  const ara = async q => ids(await call("GET", `/app/varlik?q=${enc(q)}`));
  assert.deepEqual(await ara("ürün"), [nfc, urun]);
  assert.deepEqual(await ara("ÜRÜN"), [nfc, urun]);
  assert.deepEqual(await ara(nfd("ürün")), [nfc, urun], "NFD girdi de");
  assert.deepEqual(await ara("urun"), [], "işaret silinmez: urun ≠ ürün");
  assert.deepEqual(await ara("izmir"), [izmir]);
  assert.deepEqual(await ara("İZMİR şube"), [izmir]);
  assert.deepEqual(await ara("şubesi"), [izmir]);
  assert.deepEqual(await ara("ÇİÇEK"), [cicek], "etiket");
  assert.deepEqual(await ara("öğle"), [cicek]);
  // çöp kipinde de
  const copta = ekle(db, 1, { ad: nfd("Gözlük"), silindi: true });
  assert.deepEqual(ids(await call("GET", `/app/varlik?cop=1&q=${enc("gözlük")}`)), [copta]);
  // etiket süzgeci: NFC girdi eski NFD etiketi de bulur; NFD girdi de
  assert.deepEqual(ids(await call("GET", `/app/varlik?etiket=${enc("çiçek")}`)), [cicek]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?etiket=${enc(nfd("Çiçek"))}`)), [cicek]);
  assert.deepEqual(ids(await call("GET", `/app/varlik?etiket=${enc("kampanya")}`)), []);
});

test("ktux2 VE-4 (inceleme 2): eski NFD satırda Türkçe dışı aksan (Café, Niño) NFC ve NFD girdiyle bulunur; Türkçe girdide SQL tek koşul", async () => {
  const { db, call } = setup();
  const nfd = s => s.normalize("NFD");
  const cafe = ekle(db, 1, { ad: nfd("Café-menü.png") });
  const nino = ekle(db, 1, { ad: "afis", etiket: nfd("niño") });
  const yeni = ekle(db, 1, { ad: "Café yeni.png" });
  const urun = ekle(db, 1, { ad: nfd("Ürün-foto.png") });
  const ara = async q => ids(await call("GET", `/app/varlik?q=${enc(q)}`));
  assert.deepEqual(await ara(nfd("Café")), [yeni, cafe], "Finder'dan yapıştırılan NFD girdi (gerileme yok)");
  assert.deepEqual(await ara("café"), [yeni, cafe], "NFC girdi eski NFD satırı da bulur");
  assert.deepEqual(await ara(nfd("CAFÉ-MENÜ")), [cafe]);
  assert.deepEqual(await ara("Niño"), [nino], "etiket");
  assert.deepEqual(await ara(nfd("niño")), [nino]);
  assert.deepEqual(await ara("cafe"), [cafe], "NFC satırda işaret silinmez; eski NFD satırda taban harf öneki eşleşir (tabanda da böyle, bilinen sınır)");
  assert.deepEqual(await ara("ürün"), [urun]);
  // SQL biçimi: Türkçe girdide desen NFC/NFD'de aynı → tek koşul (iki bağ); Türkçe dışı aksanda ikinci koşul (dört bağ)
  const binds = [];
  const prep = db.prepare.bind(db);
  db.prepare = sql => { const st = prep(sql); if (/FROM marka_varlik WHERE/.test(sql) && /LIKE/.test(sql)) binds.push((sql.match(/LIKE \?/g) || []).length); return st; };
  await ara("ürün"); await ara("café");
  db.prepare = prep;
  assert.deepEqual(binds.slice(-2), [2, 4]);
});

test("ktux2 VE-4: yeni kayıt ve ad değiştirme NFC saklar; NFD ad + etiket 'ürün' aramasında çıkar", async () => {
  const { db, call } = setup();
  const nfd = s => s.normalize("NFD");
  const p = await call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 64, ad: nfd("Ürün-foto.png"), etiket: nfd("Çiçek, ÖĞLE , çiçek") } });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  const s = db.prepare("SELECT ad, etiket FROM marka_varlik WHERE id = ?").get(p.body.id);
  assert.deepEqual([s.ad, s.etiket], ["Ürün-foto.png".normalize("NFC"), "çiçek,öğle".normalize("NFC")], "NFC + tekrarsız");
  db.prepare("UPDATE marka_varlik SET durum = 'hazir' WHERE id = ?").run(p.body.id);
  assert.deepEqual(ids(await call("GET", `/app/varlik?q=${enc("ürün")}`)), [p.body.id]);
  const g = await call("POST", `/app/varlik/${p.body.id}`, { body: { ad: nfd("Şeker görseli"), etiket: [nfd("ğ")] } });
  assert.equal(g.status, 200, JSON.stringify(g.body));
  assert.deepEqual([g.body.varlik.ad, g.body.varlik.etiket], ["Şeker görseli".normalize("NFC"), "ğ"]);
  // sınır birleşik biçimde sayılır: 120 NFC karakter = 240 NFD kod birimi, kabul
  const uzun = await call("POST", `/app/varlik/${p.body.id}`, { body: { ad: nfd("ü".repeat(120)) } });
  assert.equal(uzun.status, 200);
  assert.equal((await call("POST", `/app/varlik/${p.body.id}`, { body: { ad: "a".repeat(121) } })).body.field, "ad");
});

test("ktux2 VE-4: katla (JS) ile KATLA_SQL (SQLite) Türkçe NFD/NFC adlarda birebir; q sınırı NFC'de sayılır", async () => {
  const { katla, KATLA_SQL } = await import("./varlik.js");
  const db = new DatabaseSync(":memory:");
  const sql = db.prepare(`SELECT ${KATLA_SQL("?")} AS k`);
  const ornek = ["Ürün-foto.png", "İzmir ŞUBESİ", "IŞIK ılık", "Çiçek öğle", "GÜĞÜMÇÖŞ", "dosya_1 %50", "i\u0307", "Abc XYZ"];
  for (const t of ornek) for (const v of [t, t.normalize("NFD"), t.normalize("NFC")]) {
    assert.equal(sql.get(v).k, katla(t), JSON.stringify(v));
    assert.equal(katla(v), katla(t), "JS: NFD/NFC aynı katlama " + JSON.stringify(v));
  }
  assert.equal(katla("ÜRÜN".normalize("NFD")), "ürün");
  assert.equal(katla("urun") === katla("ürün"), false);
  const { call } = setup();
  assert.equal((await call("GET", `/app/varlik?q=${enc("ü".repeat(80).normalize("NFD"))}`)).status, 200, "80 ü (NFD 160 kod birimi) kabul");
  assert.equal((await call("GET", `/app/varlik?q=${enc("ü".repeat(81))}`)).body.field, "q");
});
