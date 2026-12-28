// node --test src/varlik-sira-tr.test.mjs — Kütüphane "Ada göre" Türk alfabesi (UX K-sira, src/varlik.js AD_SIRA_SQL/adAnahtar):
// a b c ç d e f g ğ h ı i j … o ö p r s ş t u ü v y z, büyük/küçük harf duyarsız (I → ı, İ → i), ayrışık (NFD) yazım aynı anahtar,
// rakam/işaret harflerden önce, eşit anahtarda id; şapkalı â/î/û temel harfe iner (Î → ı). dil=en: I/Î → i (EN sayfa). SQL ifadesi
// (node:sqlite) ile JS ikizi rastgele adlarda iki dilde birebir; istemci yedeği (varlik-sayfa.js adAnahtar/adKarsilastir) iki dilde
// sunucu ikiziyle birebir; imleçle sayfalama tekrarsız/eksiksiz; sürümsüz (eski) ya da başka dilin ad imleci 400 bad_param ve istemci
// (listeIste) listeyi bir kez baştan ister; arama katlaması değişmedi. D1 yerine node:sqlite; gerçek ağ yok.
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

const { AD_SIRA_SQL, adAnahtar } = await import("./varlik.js");

const LISTE = ["Çiçek", "çay", "Zeytin", "ılık", "Işık", "iğne", "İzmir", "öykü", "Oya", "şeker", "Su", "üzüm", "Uçak", "ağaç", "Ağaç", "a.png", "10.jpg"];
const BEKLENEN = ["10.jpg", "a.png", "ağaç", "Ağaç", "çay", "Çiçek", "ılık", "Işık", "iğne", "İzmir", "Oya", "öykü", "Su", "şeker", "Uçak", "üzüm", "Zeytin"];
// D1/SQLite TEXT karşılaştırması: UTF-8 bayt sırası
const bayt = (a, b) => Buffer.compare(Buffer.from(a, "utf8"), Buffer.from(b, "utf8"));
const sqlAnahtar = (db, s, dil = "tr") => db.prepare(`SELECT ${AD_SIRA_SQL("?", dil)} AS k`).get(s).k;

test("örnek liste: SQL ORDER BY Türk alfabesi sırası (eşit anahtarda id: ağaç önce eklendi)", async () => {
  const { db, call } = setup();
  const id = {};
  for (const ad of LISTE) id[ad] = ekle(db, 1, { ad });
  const r = await call("GET", "/app/varlik?sirala=ad");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.varliklar.map(v => v.ad), BEKLENEN);
  assert.ok(id["ağaç"] < id["Ağaç"]);
  assert.ok(!("_sk" in r.body.varliklar[0]), "iç alan sızmaz");
  // JS ikizi + bayt karşılaştırması da aynı sırayı verir
  const js = [...LISTE].map((ad, i) => ({ ad, i })).sort((x, y) => bayt(adAnahtar(x.ad), adAnahtar(y.ad)) || x.i - y.i).map(x => x.ad);
  assert.deepEqual(js, BEKLENEN);
});

test("harf sırası: her Türkçe harf alfabedeki komşuları arasında; büyük/küçük eşit; I → ı, İ → i", () => {
  const ALFABE = "abcçdefgğhıijklmnoöprsştuüvyz";
  const BUYUK = "ABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZ";
  for (let i = 1; i < ALFABE.length; i++) assert.ok(bayt(adAnahtar(ALFABE[i - 1] + "z"), adAnahtar(ALFABE[i] + "a")) < 0, ALFABE[i - 1] + " < " + ALFABE[i]);
  for (let i = 0; i < ALFABE.length; i++) assert.equal(adAnahtar(BUYUK[i]), adAnahtar(ALFABE[i]), BUYUK[i]);
  assert.equal(adAnahtar("Işık"), adAnahtar("ışık"));
  assert.equal(adAnahtar("İzmir"), adAnahtar("izmir"));
  assert.notEqual(adAnahtar("I"), adAnahtar("i"));
  // ç/ğ/ı/ö/ş/ü ile başlayanlar artık z'den sonra değil
  for (const h of "çğıöşüÇĞIÖŞÜ") assert.ok(bayt(adAnahtar(h + "x"), adAnahtar("zz")) < 0, h);
  // rakam/işaret harflerden önce; boş en başta
  for (const s of ["", "0", "9.png", "_a", "-b", " c"]) assert.ok(bayt(adAnahtar(s), adAnahtar("a")) < 0, JSON.stringify(s));
  // ayrışık (NFD: macOS dosya adları) yazım bileşik yazımla aynı anahtar
  for (const s of ["Çiçek", "ağaç", "Öykü", "Şeker", "Üzüm", "İzmir", "çığ"]) assert.equal(adAnahtar(s.normalize("NFD")), adAnahtar(s), s);
  // DEL (anahtardaki işaret) ad içinde olamaz: adOf denetim karakterlerini siler → literal "c{" vb. ile çakışma yok
  assert.notEqual(adAnahtar("c{"), adAnahtar("ç"));
});

test("SQL ifadesi ile JS ikizi rastgele 3000 adda birebir (node:sqlite, ICU'suz lower)", () => {
  const db = new DatabaseSync(":memory:");
  const HAVUZ = [..."aAbBcCçÇdgGğĞhHıIiİoOöÖsSşŞuUüÜzZâÂîÎûÛ09 ._-()[]{}|~éÉßñÑ€", "\u0307", "\u0327", "\u0306", "\u0308", "\u0302", "日", "😀", "\uFF21"];
  let tohum = 20261221;
  const rnd = n => { tohum = (tohum * 1103515245 + 12345) & 0x7fffffff; return tohum % n; };
  const adlar = [...LISTE];
  for (let i = 0; i < 3000; i++) { let s = ""; const n = rnd(12); for (let j = 0; j < n; j++) s += HAVUZ[rnd(HAVUZ.length)]; adlar.push(rnd(5) ? s : s.normalize("NFD")); }
  for (const dil of ["tr", "en"]) for (const s of adlar) assert.equal(sqlAnahtar(db, s, dil), adAnahtar(s, dil), dil + " " + JSON.stringify(s));
  // SQL'in kendi sıralaması (ORDER BY ifade) = JS anahtarının bayt sırası
  db.exec("CREATE TABLE t (id INTEGER PRIMARY KEY, ad TEXT NOT NULL)");
  const ins = db.prepare("INSERT INTO t (ad) VALUES (?)");
  for (const s of adlar) ins.run(s);
  for (const dil of ["tr", "en"]) {
    const sql = db.prepare(`SELECT id FROM t ORDER BY ${AD_SIRA_SQL("ad", dil)} ASC, id ASC`).all().map(r => Number(r.id));
    const js = adlar.map((ad, i) => ({ ad, id: i + 1 })).sort((x, y) => bayt(adAnahtar(x.ad, dil), adAnahtar(y.ad, dil)) || x.id - y.id).map(x => x.id);
    assert.deepEqual(sql, js, dil);
  }
});

test("Türkçe harflerden oluşan adlarda sıra Intl.Collator('tr', base) ile aynı", () => {
  const H = "abcçdefgğhıijklmnoöprsştuüvyzABCÇDEFGĞHIİJKLMNOÖPRSŞTUÜVYZâÂîÎûÛ";
  const kol = new Intl.Collator("tr", { sensitivity: "base" });
  let tohum = 7;
  const rnd = n => { tohum = (tohum * 1103515245 + 12345) & 0x7fffffff; return tohum % n; };
  const ad = () => { let s = ""; const n = 1 + rnd(6); for (let j = 0; j < n; j++) s += H[rnd(H.length)]; return s; };
  for (let i = 0; i < 4000; i++) {
    const a = ad(), b = ad();
    assert.equal(Math.sign(bayt(adAnahtar(a), adAnahtar(b))), Math.sign(kol.compare(a, b)), `${a} ? ${b}`);
  }
});

test("dil=en: İngilizce harflerden (ve î/Î) oluşan adlarda sıra Intl.Collator('en', base) ile aynı; ı yine i'den önce (bilinçli)", () => {
  const H = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZîÎâÂûÛ";
  const kol = new Intl.Collator("en", { sensitivity: "base" });
  let tohum = 11;
  const rnd = n => { tohum = (tohum * 1103515245 + 12345) & 0x7fffffff; return tohum % n; };
  const ad = () => { let s = ""; const n = 1 + rnd(6); for (let j = 0; j < n; j++) s += H[rnd(H.length)]; return s; };
  for (let i = 0; i < 4000; i++) {
    const a = ad(), b = ad();
    assert.equal(Math.sign(bayt(adAnahtar(a, "en"), adAnahtar(b, "en"))), Math.sign(kol.compare(a, b)), `${a} ? ${b}`);
  }
  for (const s of ["I", "Î", "I\u0302", "İ", "î"]) assert.equal(adAnahtar(s, "en"), "i", s);
  assert.equal(adAnahtar("ı", "en"), "h\x7f", "noktasız ı EN'de de i'den önce");
  for (const s of ["Î", "I\u0302", "I", "ı"]) assert.equal(adAnahtar(s, "tr"), "h\x7f", s);
});

test("şapkalı harfler: kâr = kar, hâlâ = hala, Âdem a bloğunda, Î TR'de ı / EN'de i; NFD yazım aynı", () => {
  assert.equal(adAnahtar("kâr"), adAnahtar("kar"));
  assert.equal(adAnahtar("hâlâ"), adAnahtar("hala"));
  assert.equal(adAnahtar("Âdem"), adAnahtar("adem"));
  assert.equal(adAnahtar("Ûmit"), adAnahtar("umit"));
  assert.equal(adAnahtar("îman"), adAnahtar("iman"));
  assert.equal(adAnahtar("Îman"), adAnahtar("ıman"));
  assert.equal(adAnahtar("Îman", "en"), adAnahtar("iman", "en"));
  for (const s of ["kâr", "Âdem", "Ûmit", "îman", "Îman", "hâlâ"]) for (const dil of ["tr", "en"]) assert.equal(adAnahtar(s.normalize("NFD"), dil), adAnahtar(s, dil), dil + " " + s);
  assert.ok(bayt(adAnahtar("Âdem"), adAnahtar("b")) < 0, "Â z'den sonraya düşmez");
});

test("API dil=en: I i bloğunda (IMG_1, Index); TR'de ı bloğunda; geçersiz dil 400 field dil", async () => {
  const { db, call } = setup();
  for (const ad of ["hayat", "ilk", "IMG_1", "ıhlamur", "Index", "jet"]) ekle(db, 1, { ad });
  const ad = async q => (await call("GET", "/app/varlik?sirala=ad" + q)).body.varliklar.map(v => v.ad);
  assert.deepEqual(await ad(""), ["hayat", "ıhlamur", "IMG_1", "Index", "ilk", "jet"], "TR: I = ı");
  assert.deepEqual(await ad("&dil=tr"), ["hayat", "ıhlamur", "IMG_1", "Index", "ilk", "jet"]);
  assert.deepEqual(await ad("&dil=en"), ["hayat", "ıhlamur", "ilk", "IMG_1", "Index", "jet"], "EN: I = i (ilk < img < index)");
  assert.equal((await call("GET", "/app/varlik?sirala=ad&dil=")).status, 200, "boş dil = varsayılan tr");
  for (const d of ["de", "EN", "tr,en", "x".repeat(40)]) {
    assert.deepEqual((await call("GET", `/app/varlik?sirala=ad&dil=${enc(d)}`)).body, { ok: false, error: "bad_param", field: "dil" }, JSON.stringify(d));
  }
});

test("istemci yedeği (varlik-sayfa.js adAnahtar + adKarsilastir) sunucu ikiziyle birebir; localeCompare yok", () => {
  const SAYFA = read("../../sites/app.socialmediacorner.co/assets/varlik-sayfa.js");
  const al = re => { const m = SAYFA.match(re); assert.ok(m, String(re)); return m[0]; };
  const kod = [/^function str\(x\)\{.*\}$/m, /^\s*var AD_SIRA_TR=.*;$/m, /^\s*var AD_SIRA=.*;$/m, /^\s*function adAnahtar\(s\)\{.*\}$/m, /^\s*function kn\(c\)\{.*\}$/m, /^\s*function adKarsilastir\(x,y\)\{.*\}$/m].map(al).join("\n");
  const kur = dil => new Function(`var DIL=${JSON.stringify(dil)};\n` + kod + "\nreturn {adAnahtar:adAnahtar,adKarsilastir:adKarsilastir};")();
  const { adAnahtar: ist, adKarsilastir } = kur("tr");
  const istEn = kur("en");
  const HAVUZ = [..."aAcCçÇgGğĞıIiİoOöÖsSşŞuUüÜzZâÂîÎûÛ0 .-{~éÉ", "\u0307", "\u0327", "\u0308", "\u0302", "日", "😀", "\uFF21"];
  let tohum = 99;
  const rnd = n => { tohum = (tohum * 1103515245 + 12345) & 0x7fffffff; return tohum % n; };
  const adlar = [...LISTE, null, undefined, ""];
  for (let i = 0; i < 2000; i++) { let s = ""; const n = rnd(10); for (let j = 0; j < n; j++) s += HAVUZ[rnd(HAVUZ.length)]; adlar.push(s); }
  for (const s of adlar) {
    assert.equal(ist(s), adAnahtar(s), JSON.stringify(s));
    assert.equal(istEn.adAnahtar(s), adAnahtar(s, "en"), "en " + JSON.stringify(s));
  }
  // karşılaştırıcı = UTF-8 bayt sırası (vekil çiftler dahil) + id kararlılığı
  const ogeler = adlar.map((ad, i) => ({ ad, id: String(i + 1) }));
  const a = [...ogeler].sort(adKarsilastir).map(v => v.id);
  const b = [...ogeler].sort((x, y) => bayt(adAnahtar(x.ad), adAnahtar(y.ad)) || Number(x.id) - Number(y.id)).map(v => v.id);
  assert.deepEqual(a, b);
  assert.deepEqual(LISTE.map((ad, i) => ({ ad, id: i + 1 })).sort(adKarsilastir).map(v => v.ad), BEKLENEN);
  assert.ok(!/localeCompare\(/.test(SAYFA), "TR/EN aynı kural: localeCompare kullanılmaz");
});

test("imleçle sayfalama: 2 sayfa (50 + kalan) tekrarsız, eksiksiz ve Türk alfabesi sırasında; imleç surum taşır", async () => {
  const { db, call } = setup();
  const hep = [];
  for (let i = 0; i < 78; i++) hep.push(ekle(db, 1, { ad: LISTE[i % LISTE.length] + (i % 3 ? "" : " " + (i % 4)) }));
  const s1 = await call("GET", "/app/varlik?sirala=ad");
  assert.equal(s1.body.varliklar.length, 50);
  assert.equal(typeof s1.body.sonraki, "string");
  const o = JSON.parse(Buffer.from(s1.body.sonraki, "base64url").toString("utf8"));
  assert.deepEqual(Object.keys(o).sort(), ["deger", "dil", "id", "surum"]);
  assert.equal(o.surum, 2);
  assert.equal(o.dil, "tr");
  assert.equal(o.id, s1.body.varliklar[49].id);
  assert.equal(o.deger, adAnahtar(s1.body.varliklar[49].ad), "imleç değeri JS ikiziyle aynı");
  const s2 = await call("GET", `/app/varlik?sirala=ad&once=${enc(s1.body.sonraki)}`);
  assert.equal(s2.status, 200);
  assert.equal(s2.body.sonraki, null);
  const gor = [...s1.body.varliklar, ...s2.body.varliklar];
  assert.equal(gor.length, 78);
  assert.equal(new Set(gor.map(v => v.id)).size, 78, "tekrar yok");
  assert.deepEqual(gor.map(v => v.id).sort((a, b) => a - b), [...hep].sort((a, b) => a - b), "eksik yok");
  for (let i = 1; i < gor.length; i++) {
    const c = bayt(adAnahtar(gor[i - 1].ad), adAnahtar(gor[i].ad));
    assert.ok(c < 0 || (c === 0 && gor[i - 1].id < gor[i].id), `sıra ${gor[i - 1].ad} → ${gor[i].ad}`);
  }
  // q (arama) + çöp ile de aynı imleç
  for (const id of hep.slice(0, 60)) db.prepare("UPDATE marka_varlik SET silindi_at = datetime('now') WHERE id = ?").run(id);
  const c1 = await call("GET", "/app/varlik?cop=1&sirala=ad");
  assert.equal(c1.body.varliklar.length, 50);
  const c2 = await call("GET", `/app/varlik?cop=1&sirala=ad&once=${enc(c1.body.sonraki)}`);
  assert.equal(new Set([...c1.body.varliklar, ...c2.body.varliklar].map(v => v.id)).size, 60);
});

test("eski (sürümsüz) ad imleci: 400 bad_param field once — sessiz kayıp/tekrar yerine istemci baştan ister", async () => {
  const { db, call } = setup();
  for (const ad of LISTE) ekle(db, 1, { ad });
  const eski = imlec({ deger: "çay", id: 5 }); // K-sira öncesi biçim (eski katlama anahtarı)
  assert.deepEqual((await call("GET", `/app/varlik?sirala=ad&once=${enc(eski)}`)).body, { ok: false, error: "bad_param", field: "once" });
  for (const surum of [1, 3, "2", null]) {
    assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${enc(imlec({ deger: "a", id: 1, surum }))}`)).body.error, "bad_param", String(surum));
  }
  assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${enc(imlec({ deger: "a", id: 1, surum: 2, dil: "tr" }))}`)).status, 200);
  assert.equal((await call("GET", `/app/varlik?sirala=ad&dil=en&once=${enc(imlec({ deger: "a", id: 1, surum: 2, dil: "en" }))}`)).status, 200);
  // dil imlece bağlı: dilsiz (K-sira ilk sürüm) ya da başka dilin imleci reddedilir (EN sekmesinde TR anahtarıyla devam = kayıp/tekrar)
  for (const [q, o] of [["", { surum: 2 }], ["", { surum: 2, dil: "en" }], ["&dil=en", { surum: 2, dil: "tr" }], ["&dil=en", { surum: 2 }], ["", { surum: 2, dil: "de" }]]) {
    assert.deepEqual((await call("GET", `/app/varlik?sirala=ad${q}&once=${enc(imlec({ deger: "a", id: 1, ...o }))}`)).body, { ok: false, error: "bad_param", field: "once" }, q + JSON.stringify(o));
  }
  // uzunluk: en uzun ad (120 Türkçe harf) anahtarı 240 karakter; imleç kabul edilir
  const uzun = "ş".repeat(120);
  assert.equal(adAnahtar(uzun).length, 240);
  assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${enc(imlec({ deger: adAnahtar(uzun), id: 1, surum: 2, dil: "tr" }))}`)).status, 200);
  // boyut imleci sürümsüz kalır (değişmedi)
  assert.equal((await call("GET", `/app/varlik?sirala=boyut&once=${enc(imlec({ deger: 10, id: 3 }))}`)).status, 200);
});

test("dil=en imleçle sayfalama: imleç dil en taşır, 2 sayfa tekrarsız/eksiksiz EN anahtarı sırasında", async () => {
  const { db, call } = setup();
  const hep = [];
  const ADLAR = ["IMG_" , "Index", "ilk", "ıhlamur", "hayat", "Işık", "jet", "çay"];
  for (let i = 0; i < 70; i++) hep.push(ekle(db, 1, { ad: ADLAR[i % ADLAR.length] + (i % 5) }));
  const s1 = await call("GET", "/app/varlik?sirala=ad&dil=en");
  assert.equal(s1.body.varliklar.length, 50);
  const o = JSON.parse(Buffer.from(s1.body.sonraki, "base64url").toString("utf8"));
  assert.equal(o.dil, "en");
  assert.equal(o.deger, adAnahtar(s1.body.varliklar[49].ad, "en"));
  assert.equal((await call("GET", `/app/varlik?sirala=ad&once=${enc(s1.body.sonraki)}`)).body.field, "once", "EN imleci TR isteğinde reddedilir");
  const s2 = await call("GET", `/app/varlik?sirala=ad&dil=en&once=${enc(s1.body.sonraki)}`);
  const gor = [...s1.body.varliklar, ...s2.body.varliklar];
  assert.equal(new Set(gor.map(v => v.id)).size, 70);
  for (let i = 1; i < gor.length; i++) {
    const c = bayt(adAnahtar(gor[i - 1].ad, "en"), adAnahtar(gor[i].ad, "en"));
    assert.ok(c < 0 || (c === 0 && gor[i - 1].id < gor[i].id), `sıra ${gor[i - 1].ad} → ${gor[i].ad}`);
  }
});

test("istemci listeIste: reddedilen imleç ya da eski worker → bir kez imleçsiz yeniden istek (bastan); öteki hatalar olduğu gibi", async () => {
  const SAYFA = read("../../sites/app.socialmediacorner.co/assets/varlik-sayfa.js");
  const m = SAYFA.match(/function listeIste\(f\)\{[\s\S]*?\n {2}\}\n/);
  assert.ok(m, "listeIste bulunamadı");
  const kur = (yanitlar, arama = true) => {
    const cagri = [];
    const VC = { liste: f => { cagri.push({ ...f }); return Promise.resolve(yanitlar[cagri.length - 1]); }, arama: () => arama };
    return { f: new Function("VC", m[0] + "\nreturn listeIste;")(VC), cagri };
  };
  const RED = { _s: 400, ok: false, error: "bad_param", field: "once" }, OK = { _s: 200, ok: true, varliklar: [], sonraki: null };
  // reddedilen imleç (eski sürüm / başka dil): aynı istek imleçsiz, diğer alanlar korunur
  let k = kur([RED, OK]);
  let r = await k.f({ cop: false, tur: "gorsel", q: "a", sirala: "ad", dil: "en", once: "eski" });
  assert.deepEqual(r, { j: OK, bastan: true });
  assert.equal(k.cagri.length, 2);
  assert.deepEqual(k.cagri[1], { cop: false, tur: "gorsel", q: "a", sirala: "ad", dil: "en", once: "" });
  assert.equal(k.cagri[0].once, "eski", "ilk isteğin nesnesi değiştirilmez");
  // eski worker (arama()===false): imleçsiz ilk istekte de bir kez yeniden
  k = kur([{ _s: 400, error: "bad_param", field: "q" }, OK], false);
  r = await k.f({ q: "a", sirala: "ad", once: "" });
  assert.equal(r.bastan, true);
  assert.equal(k.cagri.length, 2);
  // yeniden deneme de reddedilirse döngü yok: ikinci yanıt olduğu gibi döner
  k = kur([RED, RED]);
  r = await k.f({ sirala: "ad", once: "x" });
  assert.deepEqual(r, { j: RED, bastan: true });
  assert.equal(k.cagri.length, 2);
  // imleçsiz istekte field once / başka alan / başka hata: yeniden deneme yok
  for (const [f, j] of [[{ sirala: "ad", once: "" }, RED], [{ sirala: "ad", once: "x" }, { _s: 400, error: "bad_param", field: "q" }], [{ once: "x" }, { _s: 500, error: "server" }], [{ once: "x" }, OK]]) {
    k = kur([j]);
    r = await k.f(f);
    assert.deepEqual(r, { j, bastan: false }, JSON.stringify([f, j]));
    assert.equal(k.cagri.length, 1);
  }
  // iki çağrı yeri de listeIste kullanır ve bastan'da devam=false (yanıt yüklenenlerin yerine geçer)
  assert.equal(SAYFA.split(".then(function(r){if(r.bastan)devam=false;return r.j})").length - 1, 2);
  assert.ok(/var k2=\{[^}]*dil:DIL[^}]*\}/.test(SAYFA), "ana liste dil gönderir");
  assert.ok(SAYFA.includes("listeIste({q:S.araHam,sirala:S.sirala,dil:DIL,once:devam?copSonraki:'',signal:copAc?copAc.signal:null})"), "çöp dil gönderir (ktux11: + iptal sinyali)");
});

test("arama katlaması değişmedi: ı/I/İ/i birbirini bulur, Türkçe büyük/küçük eşleşir", async () => {
  const { db, call } = setup();
  const a = ekle(db, 1, { ad: "Işık" }), b = ekle(db, 1, { ad: "iğne" }), c = ekle(db, 1, { ad: "İzmir" }), d = ekle(db, 1, { ad: "ÇAY" });
  const ara = async q => (await call("GET", `/app/varlik?q=${enc(q)}&sirala=ad`)).body.varliklar.map(v => v.id);
  assert.deepEqual(await ara("ı"), [a, b, c], "ı → i katlaması: üçü de i/ı içerir; sırası Türk alfabesi");
  assert.deepEqual(await ara("IŞ"), [a]);
  assert.deepEqual(await ara("izm"), [c]);
  assert.deepEqual(await ara("çay"), [d]);
});
