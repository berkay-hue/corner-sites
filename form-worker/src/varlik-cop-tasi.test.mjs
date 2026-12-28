// node --test src/varlik-cop-tasi.test.mjs — ktux3 (HI-7) toplu çöpe taşıma: POST /app/varlik/cop-tasi {ids:[…]} (src/varlik.js copTasi).
// En çok 50 id, pozitif tam sayı ve yinelenmesiz (değilse 400 bad_input {field:"ids"}); tek D1 batch: hazır satırlar çöpe
// (tasinan), yarım yüklemeler kalıcı silinir (yarim; R2'den yalnız onların nesnesi + küçük resmi), sonda tek copBuda (budanan);
// sahiplik user_id + site her deyimde (başkasının / başka sitenin / zaten çöpteki id atlanır); plan kilidinden ve e-posta
// kapısından muaf (tekil sil gibi); misafir 401. Yanıt {ok, tasinan, yarim, kalici, budanan, kalan_gun:30, kota} (kota: kt2ux1).
// D1 yerine node:sqlite, R2 yerine bellek içi sahte; gerçek ağ yok. Harness varlik-cop.test.mjs ile aynı.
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

const { platform, appKey } = await import("./platform.js");
const V = await import("./varlik.js");
const { COP_ROUTES, COP_TASI_MAX, COP_GUN } = V;
const { APP_ROUTES } = await import("./sites.js");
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

const HAM = r => JSON.stringify(r.body);
// kt2ux1: sil / cop-tasi yanıtının sonundaki kota alanı (liste ucuyla aynı biçim); beklenen değer satırlardan ayrıca sayılır
const kotaHam = (db, uid = 1) => { const x = db.prepare("SELECT COUNT(*) AS a, COALESCE(SUM(boyut), 0) AS b FROM marka_varlik WHERE user_id = ? AND site = ? AND silindi_at IS NULL").get(uid, SMC);
  return `{"adet":${x.a},"adet_max":250,"bayt":${x.b},"bayt_max":500000000,"gun":0,"gun_max":60}`; };
const tasi = (call, ids, o = {}) => call("POST", "/app/varlik/cop-tasi", { body: { ids }, ...o });
const copte = (db, id) => Boolean(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(id)?.silindi_at);
const var_ = (db, id) => n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", id) === 1;

test("yönlendirme: cop-tasi appKey'de, COP_ROUTES'ta, smc APP_ROUTES'ta; e-posta kapısı muaf listesinde; sınır 50", () => {
  assert.equal(appKey("POST", "/app/varlik/cop-tasi"), "POST varlik/cop-tasi");
  assert.equal(appKey("POST", "/app/varlik/cop-tasi/"), "POST varlik/cop-tasi");
  assert.ok(Object.hasOwn(COP_ROUTES, "POST varlik/cop-tasi"));
  assert.ok(APP_ROUTES.includes("POST /app/varlik/cop-tasi"));
  assert.match(read("./index.js"), /const VARLIK_FREE = new Set\(\[[^\]]*"POST varlik\/cop-tasi"[^\]]*\]\);/);
  assert.equal(COP_TASI_MAX, 50);
  assert.equal(COP_GUN, 30);
});

test("karışık: hazır → tasinan (çöpe, R2'ye dokunulmaz), yarım → yarim (kalıcı, R2 yalnız onun nesnesi + küçük resmi), zaten çöpteki ve olmayan id atlanır; istek sırası korunur", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const h1 = varlik(1, "gorsel", { kucuk: true }), h2 = varlik(1, "video", { boyut: 30 });
  const y1 = varlik(1, "video", { durum: "yukleniyor", kucuk: true }), y2 = varlik(1, "gorsel", { durum: "yukleniyor" });
  const c = varlik(1, "gorsel", { silindi: "-2 hours" });
  const kal = varlik(1, "logo"); // listede yok: dokunulmaz
  const ky1 = anahtar(y1), ky2 = anahtar(y2);
  const r = await tasi(call, [h2, y2, c, 999999, h1, y1]);
  assert.equal(r.status, 200, HAM(r));
  assert.equal(HAM(r), `{"ok":true,"tasinan":[${h2},${h1}],"yarim":[${y2},${y1}],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  assert.ok(copte(db, h1) && copte(db, h2), "hazırlar çöpte");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id IN (?, ?) AND silindi_at IS NOT NULL AND durum = 'hazir'", h1, h2), 2);
  assert.ok(!var_(db, y1) && !var_(db, y2), "yarımlar D1'den gitti");
  assert.equal(R2.dels.length, 1, "R2: tek çağrı");
  assert.deepEqual([...R2.dels[0]].sort(), [ky1, `${ky1}.k`, ky2].sort(), "R2: yalnız yarımların nesnesi + küçük resmi");
  assert.ok(R2.store.has(anahtar(h1)) && R2.store.has(`${anahtar(h1)}.k`) && R2.store.has(anahtar(h2)), "hazırların nesnesi yerinde");
  assert.equal(db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(c).silindi_at, db.prepare("SELECT datetime('now', '-2 hours') AS t").get().t, "zaten çöpteki satırın silinme zamanı değişmez");
  assert.ok(!copte(db, kal), "istekte olmayan satır çöp dışı");
  // liste ve çöp listesiyle tutarlı
  assert.deepEqual((await call("GET", "/app/varlik")).body.varliklar.map(x => x.id), [kal]);
  const cl = await call("GET", "/app/varlik?cop=1");
  assert.deepEqual(cl.body.varliklar.map(x => x.id).sort((a, b) => a - b), [h1, h2, c].sort((a, b) => a - b));
  assert.equal(cl.body.cop_kota.adet, 3, "yarımlar çöp sayacında yok");
  // ikinci çağrı: hepsi zaten çöpte ya da yok → boş listeler, R2 yeni çağrı yok
  assert.equal(HAM(await tasi(call, [h1, h2, y1, y2])), `{"ok":true,"tasinan":[],"yarim":[],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  assert.equal(R2.dels.length, 1);
  // çöpe taşınan geri alınabilir (tekil sil ile aynı çöp)
  assert.equal((await call("POST", `/app/varlik/${h1}/geri`)).status, 200);
});

test("sahiplik: başka kullanıcının ve başka sitenin id'si taşınmaz, silinmez (yarım olsa da); R2'ye dokunulmaz; kendi id'leri yine taşınır", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const m = varlik(2, "gorsel"), my = varlik(2, "gorsel", { durum: "yukleniyor" }); // aynı site, başka kullanıcı
  const bs = varlik(1, "gorsel", { site: "brandcorner.co" }), bsy = varlik(1, "gorsel", { site: "brandcorner.co", durum: "yukleniyor" }); // aynı user_id, başka site
  const b3 = varlik(3, "gorsel", { site: "brandcorner.co" }); // başka sitenin kullanıcısı
  const a = varlik(1, "gorsel");
  const r = await tasi(call, [m, my, bs, bsy, b3, a]);
  assert.equal(HAM(r), `{"ok":true,"tasinan":[${a}],"yarim":[],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  for (const id of [m, my, bs, bsy, b3]) {
    assert.ok(var_(db, id) && !copte(db, id), `${id} yerinde, çöpte değil`);
    assert.ok(R2.store.has(anahtar(id)));
  }
  assert.deepEqual(R2.dels, []);
  // yalnız başkasınınkiler: boş yanıt (404 değil; varlık bilgisi sızmaz)
  assert.equal(HAM(await tasi(call, [m, my])), `{"ok":true,"tasinan":[],"yarim":[],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  // M kendi satırlarını taşır
  const rm = await tasi(call, [m, my], { token: tok("M") });
  assert.equal(HAM(rm), `{"ok":true,"tasinan":[${m}],"yarim":[${my}],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db, 2)}}`);
});

test("girdi: 51 id, yinelenen id, boş/eksik dizi, tam sayı olmayan, sıfır/eksi, metin id → 400 bad_input {field:\"ids\"}; hiçbir satıra dokunulmaz", async () => {
  const { db, R2, call, varlik } = setup();
  const a = varlik(1, "gorsel"), y = varlik(1, "gorsel", { durum: "yukleniyor" });
  const elli1 = Array.from({ length: 51 }, (_, i) => a + i);
  const kotu = [elli1, [a, a], [a, y, a], [], [1.5], [0], [-a], [String(a)], [a, null], [2 ** 53], "1,2", { 0: a }, null, 7];
  for (const ids of kotu) {
    const r = await tasi(call, ids);
    assert.deepEqual([r.status, HAM(r)], [400, `{"ok":false,"error":"bad_input","field":"ids"}`], JSON.stringify(ids));
  }
  const yok = await call("POST", "/app/varlik/cop-tasi", { body: {} });
  assert.deepEqual([yok.status, yok.body.field], [400, "ids"], "ids alanı yok");
  assert.ok(!copte(db, a) && var_(db, y), "satırlar yerinde");
  assert.deepEqual(R2.dels, []);
  // tam 50 benzersiz id geçerli (çoğu yok: atlanır)
  const elli = [a, y, ...Array.from({ length: 48 }, (_, i) => 100000 + i)];
  const r = await tasi(call, elli);
  assert.equal(HAM(r), `{"ok":true,"tasinan":[${a}],"yarim":[${y}],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
});

test("50 id: hepsi tek istekte taşınır; çöp tavanı (adet) sonda tek copBuda ile korunur, budanan doğru (en eski çöp, R2 + kit NULL)", async () => {
  const { db, R2, call, varlik, anahtar, kit, kitSatir } = setup();
  const eski = [];
  for (let i = 0; i < 230; i++) eski.push(varlik(1, i === 0 ? "logo" : "gorsel", { silindi: `-${300 - i} minutes`, kucuk: i === 0 }));
  kit(1, eski[0]);
  const m = varlik(2, "gorsel", { silindi: "-400 minutes" });
  const yeni = Array.from({ length: 50 }, () => varlik(1, "gorsel"));
  const k0 = anahtar(eski[0]), k29 = anahtar(eski[29]), k30 = anahtar(eski[30]);
  const r = await tasi(call, yeni);
  assert.equal(r.status, 200, HAM(r));
  // 230 + 50 = 280 → 250 tavanı: en eski 30 çöp kalıcı silinir
  assert.deepEqual([r.body.tasinan, r.body.yarim, r.body.kalici, r.body.budanan, r.body.kalan_gun], [yeni, [], [], 30, 30], "adet tavanında yalnız eski çöp budanır");
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = 1 AND silindi_at IS NOT NULL"), 250, "çöp tavanda");
  for (const id of eski.slice(0, 30)) assert.ok(!var_(db, id), `${id} budandı`);
  for (const id of [...eski.slice(30), ...yeni]) assert.ok(copte(db, id), `${id} çöpte`);
  assert.equal(R2.dels.length, 1, "budama tek R2 çağrısı");
  assert.equal(R2.dels[0].length, 31, "30 nesne + en eskinin küçük resmi");
  assert.ok(R2.dels[0].includes(k0) && R2.dels[0].includes(`${k0}.k`) && R2.dels[0].includes(k29) && !R2.dels[0].includes(k30));
  assert.ok(R2.store.has(k30) && !R2.store.has(k0));
  assert.equal(kitSatir().logo_id, null, "budanan logonun kit başvurusu NULL");
  assert.ok(var_(db, m), "başkasının çöpüne dokunulmaz");
});

test("budanan (bayt + süresi geçmiş): 12 × 50 MB taşınınca 500 MB tavanını aşan en eskiler budanır; süresi geçmiş çöp silinir ama sayılmaz (kt2ux1); yalnız yarım taşınırsa copBuda çalışmaz", async () => {
  const { db, R2, call, varlik } = setup();
  const gecmis = varlik(1, "gorsel", { silindi: "-31 days" });
  const yeni = Array.from({ length: 12 }, () => varlik(1, "video", { boyut: 50 * MB }));
  // tek satır: istek sırası ≠ id sırası; budama silinme zamanı + id'ye göre (aynı saniyede büyük id daha yeni)
  const r = await tasi(call, [...yeni].reverse());
  assert.equal(r.status, 200, HAM(r));
  // 12 × 50 MB = 600 MB: en yeni 10 (500 MB) kalır, 2 en küçük id budanır; süresi geçmiş 1 de silinir, sayılmaz
  assert.equal(r.body.budanan, 2);
  assert.deepEqual(r.body.tasinan, [...yeni].reverse(), "tasinan çöpe giden satırlardır (sonradan budansalar da)");
  // inceleme (1): aynı istekte kalıcı silinen taşınanlar kalici'de (istek sırasıyla); geri alınabilir = tasinan − kalici
  assert.deepEqual(r.body.kalici, [yeni[1], yeni[0]], "aynı istekte budanan taşınanlar bildirilir");
  for (const id of r.body.kalici) assert.equal((await call("POST", `/app/varlik/${id}/geri`)).status, 404, "kalici geri alınamaz");
  assert.ok(!var_(db, gecmis) && !var_(db, yeni[0]) && !var_(db, yeni[1]));
  for (const id of yeni.slice(2)) assert.ok(copte(db, id));
  // yalnız yarım: budama yok (çöp büyümedi), budanan 0; süresi geçmiş yeni çöp yerinde kalır
  const g2 = varlik(1, "gorsel", { silindi: "-31 days" }), y = varlik(1, "gorsel", { durum: "yukleniyor" });
  const d0 = R2.dels.length;
  assert.equal(HAM(await tasi(call, [y])), `{"ok":true,"tasinan":[],"yarim":[${y}],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  assert.ok(var_(db, g2), "copBuda çalışmadı");
  assert.equal(R2.dels.length, d0 + 1, "yalnız yarımın R2 silmesi");
});

test("plan kilitli (basic) kullanıcı taşıyabilir (liste kilitli kalır); kapalı bayrakta 404", async () => {
  const db = freshDb();
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 1").run();
  const { call, varlik } = setup({ db });
  const a = varlik(1), y = varlik(1, "gorsel", { durum: "yukleniyor" });
  assert.deepEqual((await call("GET", "/app/varlik")).body, { ok: false, error: "plan_required", plan: "pro" });
  const r = await tasi(call, [a, y]);
  assert.equal(HAM(r), `{"ok":true,"tasinan":[${a}],"yarim":[${y}],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  assert.ok(copte(db, a));
  const kapali = setup({ bayrak: "" });
  const x = kapali.varlik(1);
  assert.deepEqual((await tasi(kapali.call, [x])).body, { ok: false, error: "not_found" });
  assert.ok(!copte(kapali.db, x));
});

test("e-posta kapısı (index.js): doğrulanmamış oturum taşıyabilir (geri alma kapıda kalır); CORS ön isteği POST'a izin verir", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC } });
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const hit = async (path, body = {}) => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method: "POST", headers, body: JSON.stringify(body) }), s.env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  const a = s.varlik(1), b = s.varlik(1, "gorsel", { durum: "yukleniyor" });
  assert.deepEqual(await hit("/app/varlik/cop-tasi", { ids: [a, b] }), { status: 200, body: { ok: true, tasinan: [a], yarim: [b], kalici: [], budanan: 0, kalan_gun: 30, kota: JSON.parse(kotaHam(s.db)) } });
  assert.ok(copte(s.db, a));
  assert.deepEqual(await hit(`/app/varlik/${a}/geri`), { status: 403, body: { ok: false, error: "email_unverified" } }, "geri alma kapıda");
  const o = await worker.fetch(new Request("https://forms.test/app/varlik/cop-tasi", { method: "OPTIONS", headers: { origin: APP } }), s.env, { waitUntil() {} });
  assert.match(o.headers.get("access-control-allow-methods"), /POST/);
});

test("misafir (oturumsuz ya da geçersiz jeton) 401 auth; hiçbir satıra dokunulmaz", async () => {
  const { db, call, varlik } = setup();
  const a = varlik(1);
  for (const token of [null, tok("Z")]) {
    const r = await tasi(call, [a], { token });
    assert.deepEqual([r.status, r.body], [401, { ok: false, error: "auth" }], String(token));
  }
  assert.ok(!copte(db, a));
});

test("0055 uygulanmamışken 503 not_ready; R2 silmesi düşse de yarım satır gider (200, günlüğe), hazır satır çöpe", async () => {
  const s0 = setup({ db: freshDb({ cop: false }) });
  const x = Number(s0.db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (1, ?, 'gorsel', 'image/png', 10, 'v/1/x', 'hazir')").run(SMC).lastInsertRowid);
  assert.deepEqual((await tasi(s0.call, [x])).body, { ok: false, error: "not_ready" });
  const { db, R2, call, varlik } = setup();
  const y = varlik(1, "gorsel", { durum: "yukleniyor" }), h = varlik(1, "gorsel");
  R2.delete = async () => { throw new Error("r2 düştü"); };
  const eh = console.error; let log = ""; console.error = (...a) => { log += a.join(" "); };
  try {
    assert.equal(HAM(await tasi(call, [y, h])), `{"ok":true,"tasinan":[${h}],"yarim":[${y}],"kalici":[],"budanan":0,"kalan_gun":30,"kota":${kotaHam(db)}}`);
  } finally { console.error = eh; }
  assert.match(log, /varlik sil yarim depoSil/);
  assert.ok(!var_(db, y) && copte(db, h));
});

test("tekil …/sil: ortak deyimlerle hazır → çöp yanıtı, yarım → kalıcı yanıtı bayt bayt aynı", async () => {
  const { db, R2, call, varlik, anahtar } = setup();
  const h = varlik(1, "gorsel"), y = varlik(1, "gorsel", { durum: "yukleniyor", kucuk: true });
  assert.equal(HAM(await call("POST", `/app/varlik/${h}/sil`)), `{"ok":true,"id":${h},"silindi":true,"cop":true,"kalan_gun":30,"budanan":0,"kota":${kotaHam(db)}}`);
  const ky = anahtar(y);
  assert.equal(HAM(await call("POST", `/app/varlik/${y}/sil`)), `{"ok":true,"id":${y},"silindi":true,"cop":true,"yarim":true,"kalan_gun":0,"budanan":0,"kota":${kotaHam(db)}}`);
  assert.deepEqual(R2.dels, [[ky, `${ky}.k`]]);
  assert.ok(copte(db, h) && !var_(db, y));
});
