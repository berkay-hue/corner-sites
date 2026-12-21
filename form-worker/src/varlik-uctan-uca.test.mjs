// node --test src/varlik-uctan-uca.test.mjs — K1 Kütüphane (#947 şifreli depo + #926 indirme adı) UÇTAN UCA: her istek
// index.js'in default fetch'inden (yönlendirme, OPTIONS, IP yasağı + e-posta kapısı, platform(), varlik gate()) geçer;
// varlik-depo.js'in gerçek hesap anahtarı türetmesi kullanılır. Akış: POST /app/varlik → PUT …/dosya → GET …/imza → GET/HEAD /v/.
// Sahte R2 SSE-C'yi GERÇEKTEN şifreler (AES-256-CTR, anahtar = put'taki ssecKey): kovada düz bayt kalmaz, yanlış/eksik
// anahtarla okuma R2 gibi hata atar, range okuması çözüp keser. varlik.test.mjs'deki sahte düz bayt sakladığı için "kovada
// düz metin yok" orada kanıtlanamıyordu. VARLIK_ANAHTAR her koşuda rastgele (gerçek anahtar kullanılmaz). Gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const worker = (await import("./index.js")).default;
const { hesapAnahtar } = await import("./varlik-depo.js");
const { IMZA_SN } = await import("./varlik.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const VARLIK = read("../migrations/0050_marka_varlik.sql") + read("../migrations/0054_varlik_sifre.sql") + read("../migrations/0055_varlik_cop.sql");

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

// ---- şifreleyen sahte R2 (SSE-C öykünmesi) ----
// ssecKey (64 hex = 32 bayt) ile AES-256-CTR; nesnenin yanında yalnız anahtarın SHA-256 parmak izi durur (R2 de anahtarı değil
// MD5'ini tutar). Düz nesne (ssecKey'siz) düz saklanır. get: anahtar parmak izi tutmazsa / eksikse / düz nesnede verilirse hata;
// range { offset, length } çözülmüş baytlardan kesilir, size her zaman nesnenin tamamı (R2 gibi).
const ssecKeyBytes = k => {
  assert.match(String(k), /^[0-9a-f]{64}$/, "ssecKey 64 hex olmalı");
  return Buffer.from(k, "hex");
};
const izOf = k => createHash("sha256").update(ssecKeyBytes(k)).digest("hex");
function r2() {
  const store = new Map(), dels = [], gets = [];
  const akis = u8 => new ReadableStream({ start(k) { if (u8.length) k.enqueue(u8); k.close(); } });
  return {
    store, dels, gets,
    async put(k, v, o) {
      const duz = new Uint8Array(await new Response(v).arrayBuffer());
      const sk = o?.ssecKey;
      if (sk) {
        const iv = randomBytes(16), c = createCipheriv("aes-256-ctr", ssecKeyBytes(sk), iv);
        const sifreli = new Uint8Array(Buffer.concat([c.update(duz), c.final()]));
        store.set(k, { b: sifreli, iv, iz: izOf(sk), size: duz.length, ct: o?.httpMetadata?.contentType });
      } else store.set(k, { b: duz, iv: null, iz: null, size: duz.length, ct: o?.httpMetadata?.contentType });
      return { key: k, size: duz.length };
    },
    async get(k, o) {
      gets.push({ k, range: o?.range ?? null, sk: Boolean(o?.ssecKey) });
      const x = store.get(k);
      if (!x) return null;
      let duz;
      if (x.iz) {
        if (!o?.ssecKey) throw new Error("R2 SSE-C: anahtar gerekli");
        if (izOf(o.ssecKey) !== x.iz) throw new Error("R2 SSE-C: yanlış anahtar");
        const d = createDecipheriv("aes-256-ctr", ssecKeyBytes(o.ssecKey), x.iv);
        duz = new Uint8Array(Buffer.concat([d.update(x.b), d.final()]));
      } else {
        if (o?.ssecKey) throw new Error("R2 SSE-C: düz nesnede anahtar");
        duz = x.b;
      }
      const b = o?.range ? duz.slice(o.range.offset, o.range.offset + (o.range.length ?? duz.length)) : duz;
      return { body: akis(b), size: x.size, httpMetadata: { contentType: x.ct }, arrayBuffer: async () => b.slice().buffer };
    },
    async delete(k) { const ks = Array.isArray(k) ? k : [k]; dels.push(ks); for (const x of ks) store.delete(x); },
  };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co", BRAND = "https://brandcorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

// smc: kullanıcı 1 (A), 2 (M); brandcorner.co: 3 (B). Hepsi doğrulanmış e-posta + pro.
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(VARLIK);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  s(tok("B"), u("brandcorner.co", "b@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro', email_verified = 1");
  return db;
}

// Ortam: kapılar canlıdaki gibi açık (ALLOWED_HOSTS süzgeci, SMTP tanımlı → e-posta kapısı etkin, kutuphane bayrağı açık)
function setup() {
  const db = freshDb(), R2 = r2(), ANA = randomBytes(32).toString("hex");
  const env = {
    DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: randomBytes(16).toString("hex"),
    ALLOWED_HOSTS: `${SMC},brandcorner.co`, SMTP_USER: "g@ornek.test", SMTP_PASS: "x",
    AIVIDEO_F18: JSON.stringify({ viral: "", altyazi: "", posttan: "1", hakem: "", platform: "1", kutuphane: "1" }),
    VARLIK: R2, VARLIK_ANAHTAR: ANA,
  };
  const yanit = async r => {
    const ct = r.headers.get("content-type") || "";
    const ham = new Uint8Array(await r.arrayBuffer());
    return { status: r.status, headers: r.headers, ham, body: ct.startsWith("application/json") ? JSON.parse(new TextDecoder().decode(ham)) : ham };
  };
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  // worker.fetch: hesap uçları (Origin + Bearer)
  const api = async (method, path, { token = tok("A"), origin = APP, json, bytes, ct, len } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.7" };
    if (origin) headers.origin = origin;
    if (token) headers.authorization = `Bearer ${token}`;
    let body;
    if (json !== undefined) { body = JSON.stringify(json); headers["content-type"] = "application/json"; }
    if (bytes !== undefined) { body = bytes; headers["content-type"] = ct; headers["content-length"] = String(len ?? bytes.length); }
    return yanit(await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body }), env, ctx));
  };
  // worker.fetch: imzalı /v/ (oturumsuz; tarayıcı indirmesi gibi Origin'siz)
  const v = async (url, { method = "GET", range, origin } = {}) => {
    const u = new URL(url), headers = {};
    if (range) headers.range = range;
    if (origin) headers.origin = origin;
    return yanit(await worker.fetch(new Request(`https://forms.test${u.pathname}${u.search}`, { method, headers }), env, ctx));
  };
  // POST + PUT + imza; döner { id, url, son }
  const yukle = async (bytes, { tur, mime, ad, token = tok("A") }) => {
    const p = await api("POST", "/app/varlik", { token, json: { tur, mime, boyut: bytes.length, ...(ad != null && { ad }) } });
    assert.equal(p.status, 200, JSON.stringify(p.body));
    const u = await api("PUT", `/app/varlik/${p.body.id}/dosya`, { token, bytes, ct: mime });
    assert.deepEqual([u.status, u.body], [200, { ok: true, id: p.body.id, durum: "hazir" }]);
    const i = await api("GET", `/app/varlik/${p.body.id}/imza`, { token });
    assert.equal(i.status, 200, JSON.stringify(i.body));
    return { id: p.body.id, url: i.body.url, son: i.body.son };
  };
  const satir = id => db.prepare("SELECT * FROM marka_varlik WHERE id = ?").get(id);
  return { db, env, R2, ANA, api, v, yukle, satir };
}

// ---- küçük gerçek dosyalar ----
// 1×1 PNG (gerçek, geçerli dosya, 70 bayt)
const PNG = new Uint8Array(Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64"));
// JPEG: SOI + APP0 JFIF başlığı + COM dolgu + EOI
const JPEG = (() => {
  const jfif = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x48, 0x00, 0x48, 0x00, 0x00];
  const yorum = Buffer.from("smc uçtan uca test ".repeat(10));
  return new Uint8Array([...jfif, 0xff, 0xfe, (yorum.length + 2) >> 8, (yorum.length + 2) & 0xff, ...yorum, 0xff, 0xd9]);
})();
// MP4: ftyp (isom) + free + mdat (4 KB sözde veri); Range denemeleri için yeterince büyük
const MP4 = (() => {
  const kutu = (tip, govde) => { const b = Buffer.alloc(8 + govde.length); b.writeUInt32BE(8 + govde.length, 0); b.write(tip, 4, "latin1"); Buffer.from(govde).copy(b, 8); return b; };
  const ftyp = kutu("ftyp", Buffer.concat([Buffer.from("isom"), Buffer.from([0, 0, 2, 0]), Buffer.from("isomiso2avc1mp41")]));
  const veri = Buffer.alloc(4096); for (let i = 0; i < veri.length; i++) veri[i] = (i * 31 + 7) % 256;
  return new Uint8Array(Buffer.concat([ftyp, kutu("free", Buffer.alloc(0)), kutu("mdat", veri)]));
})();
// PDF: en küçük geçerli belge (katalog + boş sayfa ağacı + xref)
const PDF = new Uint8Array(Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[]/Count 0>>endobj\n"
  + "xref\n0 3\n0000000000 65535 f \n0000000015 00000 n \n0000000060 00000 n \ntrailer<</Size 3/Root 1 0 R>>\nstartxref\n107\n%%EOF\n", "latin1"));
const HTML = new Uint8Array(Buffer.from("<!doctype html><script>alert(document.cookie)</script>".padEnd(64, " ")));
const sha = b => createHash("sha256").update(b).digest("hex");
const icinde = (buyuk, kucuk) => Buffer.from(buyuk).indexOf(Buffer.from(kucuk)) !== -1;

// RFC 5987 filename* çözümü: attachment; filename="<ascii>"; filename*=UTF-8''<yüzde kodlu>
function cdCoz(cd) {
  const m = /^attachment; filename="([^"]*)"; filename\*=UTF-8''([A-Za-z0-9!#$&+\-.^_`|~%]+)$/.exec(cd ?? "");
  assert.ok(m, `content-disposition biçimi: ${cd}`);
  return { ascii: m[1], utf: decodeURIComponent(m[2]) };
}

const DOSYALAR = [
  { tur: "gorsel", mime: "image/png", b: PNG, ad: "Çağrı Öğüt logosu", beklenen: "Çağrı Öğüt logosu.png" },
  { tur: "logo", mime: "image/jpeg", b: JPEG, ad: "İŞ ortağı ğüşiöç.jpeg", beklenen: "İŞ ortağı ğüşiöç.jpeg" },
  { tur: "video", mime: "video/mp4", b: MP4, ad: "Ürün tanıtım", beklenen: "Ürün tanıtım.mp4" },
  { tur: "pdf", mime: "application/pdf", b: PDF, ad: "Şirket \"broşürü\" 2026; yıl", beklenen: "Şirket \"broşürü\" 2026; yıl.pdf" },
];

// ---- 1) PNG/JPEG/MP4/PDF: yükle → kovada şifreli → /v/ ile aynı bayt + başlıklar ----
test("uçtan uca: PNG/JPEG/MP4/PDF worker.fetch ile yüklenir, R2'de şifreli durur, /v/ aynı baytı + doğru başlıkları verir", async () => {
  const s = setup();
  const anahtarA = await hesapAnahtar(s.env, 1, SMC), anahtarM = await hesapAnahtar(s.env, 2, SMC);
  assert.notEqual(anahtarA, anahtarM, "hesap anahtarları ayrı");
  for (const f of DOSYALAR) {
    const { id, url, son } = await s.yukle(f.b, f);
    const r = s.satir(id);
    assert.deepEqual([r.sifre, r.durum, r.mime, r.boyut, r.user_id, r.site], [1, "hazir", f.mime, f.b.length, 1, SMC], f.mime);
    // Kovada: yalnız şifreli bayt; sihirli bayt yok, düz metnin hiçbir 16 baytlık parçası yok, anahtar saklanmamış
    const x = s.R2.store.get(r.anahtar);
    assert.ok(x, "nesne yazıldı");
    assert.equal(x.b.length, f.b.length, "CTR: boy aynı");
    assert.notEqual(sha(x.b), sha(f.b), `${f.mime}: kovada düz bayt`);
    for (let i = 0; i + 16 <= f.b.length; i += 16) assert.ok(!icinde(x.b, f.b.slice(i, i + 16)), `${f.mime}: düz parça @${i}`);
    assert.equal(x.iz, izOf(anahtarA), "A'nın hesap anahtarıyla şifreli");
    const kayit = JSON.stringify({ ...x, b: undefined, iv: undefined });
    assert.ok(!kayit.includes(anahtarA) && !kayit.includes(s.ANA), "anahtar nesnenin yanında yok");
    // Başka hesabın anahtarıyla ya da anahtarsız okunamaz (R2 SSE-C)
    await assert.rejects(s.R2.get(r.anahtar, { ssecKey: anahtarM }), /yanlış anahtar/);
    await assert.rejects(s.R2.get(r.anahtar), /anahtar gerekli/);
    // İmzalı adres worker'ın kendi kökünde, 15 dk
    assert.match(url, new RegExp(`^https://forms\\.test/v/${id}\\?s=\\d+&h=[0-9a-f]{64}$`));
    assert.ok(Math.abs(son - (Math.floor(Date.now() / 1000) + IMZA_SN)) <= 2);
    // /v/ tam indirme (Origin'siz, tarayıcı indirmesi)
    const g = await s.v(url);
    assert.equal(g.status, 200, f.mime);
    assert.equal(sha(g.ham), sha(f.b), `${f.mime}: baytlar aynı`);
    assert.equal(g.headers.get("content-type"), f.mime);
    assert.equal(g.headers.get("content-length"), String(f.b.length));
    assert.equal(g.headers.get("x-content-type-options"), "nosniff");
    assert.equal(g.headers.get("cache-control"), "private, no-store");
    assert.equal(g.headers.get("accept-ranges"), "bytes");
    assert.equal(g.headers.get("access-control-allow-origin"), APP);
    // Content-Disposition: RFC 5987 filename* Türkçe adı aynen taşır; filename ASCII yedek (tırnak/ters bölü/ASCII dışı yok)
    const cd = cdCoz(g.headers.get("content-disposition"));
    assert.equal(cd.utf, f.beklenen, `${f.mime}: filename*`);
    assert.match(cd.ascii, /^[\x20-\x7e]+$/);
    assert.ok(!/["\\]/.test(cd.ascii));
    assert.ok(cd.ascii.endsWith(f.beklenen.slice(f.beklenen.lastIndexOf("."))), "ASCII yedekte uzantı korunur");
    // Hiçbir yanıt başlığında anahtar yok
    for (const [, val] of g.headers) assert.ok(!val.includes(anahtarA) && !val.includes(s.ANA));
    // Oturumlu okuma (GET /app/varlik/:id) da aynı baytı verir (aynı anahtarla çözülür)
    const o = await s.api("GET", `/app/varlik/${id}`);
    assert.equal(o.status, 200);
    assert.equal(sha(o.ham), sha(f.b));
  }
  // Örnek: Türkçe ad için tam başlık (ı ASCII'de ayrışmaz → _)
  const mp4 = s.db.prepare("SELECT id FROM marka_varlik WHERE mime = 'video/mp4'").get().id;
  const url = (await s.api("GET", `/app/varlik/${mp4}/imza`)).body.url;
  assert.equal((await s.v(url, { method: "HEAD" })).headers.get("content-disposition"),
    `attachment; filename="Urun tan_t_m.mp4"; filename*=UTF-8''${encodeURIComponent("Ürün tanıtım.mp4")}`);
  // Liste: dört dosya hazır, kota toplamı doğru
  const l = await s.api("GET", "/app/varlik");
  assert.equal(l.status, 200);
  assert.deepEqual(l.body.varliklar.map(x => x.durum), ["hazir", "hazir", "hazir", "hazir"]);
  assert.equal(l.body.kota.bayt, DOSYALAR.reduce((t, f) => t + f.b.length, 0));
});

// ---- 2) Range: şifreli nesneden çözülüp kesilir ----
test("uçtan uca Range (şifreli MP4): a-b, a-, -n → 206 + content-range ve doğru dilim; karşılanamaz 416; HEAD gövdesiz", async () => {
  const s = setup();
  const { url, id } = await s.yukle(MP4, { tur: "video", mime: "video/mp4", ad: "klip" });
  const N = MP4.length, anahtar = s.satir(id).anahtar;
  for (const [range, a, e] of [["bytes=0-15", 0, 15], ["bytes=100-1099", 100, 1099], ["bytes=4000-", 4000, N - 1], ["bytes=-256", N - 256, N - 1], ["bytes=10-999999", 10, N - 1]]) {
    const r = await s.v(url, { range });
    assert.equal(r.status, 206, range);
    assert.equal(r.headers.get("content-range"), `bytes ${a}-${e}/${N}`, range);
    assert.equal(r.headers.get("content-length"), String(e - a + 1), range);
    assert.equal(sha(r.ham), sha(MP4.slice(a, e + 1)), `${range}: dilim aynı`);
    assert.equal(r.headers.get("content-type"), "video/mp4");
    assert.match(r.headers.get("access-control-expose-headers"), /content-range/);
  }
  // R2'ye giden okuma gerçekten aralıklı ve anahtarlı (tüm nesne indirilip kesilmiyor)
  const son = s.R2.gets.filter(g => g.k === anahtar).at(-1);
  assert.deepEqual(son, { k: anahtar, range: { offset: 10, length: N - 10 }, sk: true });
  const bos = await s.v(url, { range: `bytes=${N}-` });
  assert.deepEqual([bos.status, bos.headers.get("content-range"), bos.ham.length], [416, `bytes */${N}`, 0]);
  const h = await s.v(url, { method: "HEAD", range: "bytes=0-99" });
  assert.deepEqual([h.status, h.headers.get("content-length"), h.headers.get("content-range"), h.ham.length], [206, "100", `bytes 0-99/${N}`, 0]);
  const tam = await s.v(url, { method: "HEAD" });
  assert.deepEqual([tam.status, tam.headers.get("content-length"), tam.ham.length], [200, String(N), 0]);
  // Bozuk/çoklu aralık tam yanıt
  const coklu = await s.v(url, { range: "bytes=0-1,5-6" });
  assert.deepEqual([coklu.status, sha(coklu.ham)], [200, sha(MP4)]);
});

// ---- 3) Başka kullanıcı: imza ve kimlik ----
test("uçtan uca yalıtım: M'nin imzası A'nın dosyasını açmaz; M ve brandcorner B A'nın dosyasına imza/okuma alamaz", async () => {
  const s = setup();
  const a = await s.yukle(PDF, { tur: "pdf", mime: "application/pdf", ad: "A gizli" });
  const m = await s.yukle(PNG, { tur: "gorsel", mime: "image/png", ad: "M", token: tok("M") });
  assert.notEqual(s.R2.store.get(s.satir(a.id).anahtar).iz, s.R2.store.get(s.satir(m.id).anahtar).iz, "hesaplar ayrı anahtarla şifreli");
  // M'nin geçerli imzası (s, h) A'nın id'sine taşınırsa 403 (imza id + nesne anahtarını bağlar)
  const um = new URL(m.url);
  const tasinmis = `https://forms.test/v/${a.id}${um.search}`;
  const t = await s.v(tasinmis);
  assert.deepEqual([t.status, t.body], [403, { ok: false, error: "imza" }]);
  // M kendi imzasıyla kendi dosyasını alır (A'nın değil)
  const mg = await s.v(m.url);
  assert.deepEqual([mg.status, sha(mg.ham)], [200, sha(PNG)]);
  // M oturumuyla A'nın dosyası: imza, okuma, küçük resim, güncelleme, yükleme, silme hep 404
  for (const [method, path, opt] of [["GET", `/app/varlik/${a.id}/imza`], ["GET", `/app/varlik/${a.id}`], ["GET", `/app/varlik/${a.id}/kucuk`],
    ["POST", `/app/varlik/${a.id}`, { json: { ad: "x" } }], ["PUT", `/app/varlik/${a.id}/dosya`, { bytes: PDF, ct: "application/pdf" }], ["POST", `/app/varlik/${a.id}/sil`, { json: {} }]]) {
    const r = await s.api(method, path, { token: tok("M"), ...opt });
    assert.deepEqual([r.status, r.body.error], [404, "not_found"], `M ${method} ${path}`);
  }
  // brandcorner.co oturumu (başka site) Kütüphane uçlarını hiç görmez
  const b = await s.api("GET", `/app/varlik/${a.id}/imza`, { token: tok("B"), origin: BRAND });
  assert.equal(b.status, 404);
  // A'nın oturumu izinli olmayan bir kökenden: 403 origin
  const yabanci = await s.api("GET", `/app/varlik/${a.id}/imza`, { origin: "https://kotu.example" });
  assert.equal(yabanci.status, 403);
  // Oturumsuz imza isteği 401
  const anon = await s.api("GET", `/app/varlik/${a.id}/imza`, { token: null });
  assert.equal(anon.status, 401);
  // A'nın dosyası bozulmadı
  assert.deepEqual([(await s.v(a.url)).status, sha((await s.v(a.url)).ham)], [200, sha(PDF)]);
});

// ---- 4) İmza süresi: gerçek verilmiş adresle zaman ilerletilir ----
test("uçtan uca imza süresi: verilen adres 15 dk içinde açılır, süresi dolunca (ve h/s oynanınca) 403", async () => {
  const s = setup();
  const { url, son } = await s.yukle(JPEG, { tur: "gorsel", mime: "image/jpeg", ad: "zaman" });
  const gercek = Date.now;
  try {
    Date.now = () => (son - 1) * 1000; // son saniyeden bir önce: geçerli
    assert.equal((await s.v(url)).status, 200);
    Date.now = () => (son + 1) * 1000; // süre doldu
    const r = await s.v(url);
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "imza" }]);
    assert.equal(r.headers.get("access-control-allow-origin"), APP);
    assert.equal((await s.v(url, { method: "HEAD" })).status, 403);
  } finally { Date.now = gercek; }
  // s ileri alınırsa (süre uzatma) HMAC tutmaz; h'nin bir hanesi değişirse 403
  const u = new URL(url), s0 = u.searchParams.get("s"), h0 = u.searchParams.get("h");
  u.searchParams.set("s", String(Number(s0) + 60));
  assert.equal((await s.v(u.href)).status, 403);
  u.searchParams.set("s", s0); u.searchParams.set("h", (h0[0] === "a" ? "b" : "a") + h0.slice(1));
  assert.equal((await s.v(u.href)).status, 403);
  // Dosya çöpe atılınca eski imza 403 (nesne kovada durur); kalıcı silinince de 403 ve kovada nesne yok
  const id = Number(new URL(url).pathname.split("/").pop()), anahtar = s.satir(id).anahtar;
  assert.equal((await s.api("POST", `/app/varlik/${id}/sil`, { json: {} })).status, 200);
  assert.equal(s.R2.store.has(anahtar), true);
  assert.equal((await s.v(url)).status, 403);
  assert.equal((await s.api("POST", `/app/varlik/${id}/kalici-sil`, { json: {} })).status, 200);
  assert.equal(s.R2.store.has(anahtar), false);
  assert.equal((await s.v(url)).status, 403);
});

// ---- 5) Sihirli bayt uyuşmazlığı ----
test("uçtan uca 415: bildirilen mime ile içerik tutmazsa (HTML→png, PNG→pdf, PDF→mp4) nesne + satır silinir, imza alınamaz", async () => {
  const s = setup();
  for (const [mime, tur, b] of [["image/png", "gorsel", HTML], ["application/pdf", "pdf", PNG], ["video/mp4", "video", PDF]]) {
    const p = await s.api("POST", "/app/varlik", { json: { tur, mime, boyut: b.length, ad: "sahte" } });
    assert.equal(p.status, 200);
    const anahtar = s.satir(p.body.id).anahtar;
    const u = await s.api("PUT", `/app/varlik/${p.body.id}/dosya`, { bytes: b, ct: mime });
    assert.deepEqual([u.status, u.body], [415, { ok: false, error: "icerik" }], mime);
    assert.equal(s.R2.store.has(anahtar), false, `${mime}: nesne silindi`);
    assert.ok(s.R2.dels.some(d => d.includes(anahtar)));
    assert.equal(s.satir(p.body.id), undefined, `${mime}: satır silindi`);
    assert.equal((await s.api("GET", `/app/varlik/${p.body.id}/imza`)).status, 404);
  }
  // Content-Type başlığı satırdaki mime'dan farklıysa R2'ye gitmeden 415 mime
  const p = await s.api("POST", "/app/varlik", { json: { tur: "gorsel", mime: "image/png", boyut: PNG.length } });
  const r = await s.api("PUT", `/app/varlik/${p.body.id}/dosya`, { bytes: PNG, ct: "image/jpeg" });
  assert.deepEqual([r.status, r.body.error], [415, "mime"]);
  assert.equal(s.R2.store.has(s.satir(p.body.id).anahtar), false);
  // Ardından doğru içerik aynı satıra yüklenebilir
  const ok = await s.api("PUT", `/app/varlik/${p.body.id}/dosya`, { bytes: PNG, ct: "image/png" });
  assert.equal(ok.status, 200);
});

// ---- 6) Kapılar: OPTIONS, e-posta, anahtar yok ----
test("uçtan uca kapılar: OPTIONS PUT'a izin verir; doğrulanmamış e-posta yükleyemez ama /v/ açılır; VARLIK_ANAHTAR yoksa yükleme ve /v/ 503", async () => {
  const s = setup();
  const { id, url } = await s.yukle(PNG, { tur: "gorsel", mime: "image/png", ad: "kapı" });
  const o = await worker.fetch(new Request(`https://forms.test/app/varlik/${id}/dosya`, { method: "OPTIONS", headers: { origin: APP } }), s.env, { waitUntil() {} });
  assert.equal(o.status, 204);
  assert.match(o.headers.get("access-control-allow-methods"), /PUT/);
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const p = await s.api("POST", "/app/varlik", { json: { tur: "gorsel", mime: "image/png", boyut: PNG.length } });
  assert.deepEqual([p.status, p.body.error], [403, "email_unverified"]);
  assert.equal((await s.v(url)).status, 200, "imzalı /v/ e-posta kapısından önce");
  s.db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  // Ana sır kaldırılırsa: yeni yükleme 503, imza 503, /v/ 503 (düz nesne yazılmaz, şifreli nesne okunamaz)
  delete s.env.VARLIK_ANAHTAR;
  const n0 = s.R2.store.size;
  assert.deepEqual([(await s.api("POST", "/app/varlik", { json: { tur: "gorsel", mime: "image/png", boyut: PNG.length } })).status], [503]);
  assert.equal((await s.api("GET", `/app/varlik/${id}/imza`)).status, 503);
  const v = await s.v(url);
  assert.deepEqual([v.status, v.body], [503, { ok: false, error: "not_ready" }]);
  assert.equal(s.R2.store.size, n0);
  // Başka (yanlış) ana sırla: imza geçerli ama türetilen anahtar R2'de tutmaz; R2 okuması hata atar → 1101 değil 503 not_ready
  s.env.VARLIK_ANAHTAR = randomBytes(32).toString("hex");
  const yeni = await hesapAnahtar(s.env, 1, SMC);
  await assert.rejects(s.R2.get(s.satir(id).anahtar, { ssecKey: yeni }), /yanlış anahtar/);
  const g = await s.v(url, { origin: APP });
  assert.deepEqual([g.status, g.body], [503, { ok: false, error: "not_ready" }], "GET /v/ yakalanır");
  assert.ok(g.headers.get("access-control-allow-origin"), "503 yanıtı CORS başlıklı");
  const o2 = await s.api("GET", `/app/varlik/${id}`);
  assert.deepEqual([o2.status, o2.body?.error], [503, "not_ready"], "GET /app/varlik/:id 500 değil 503");
  // HEAD R2'ye gitmez (bilerek): imza geçerliyse 200
  assert.equal((await s.v(url, { method: "HEAD" })).status, 200);
});
