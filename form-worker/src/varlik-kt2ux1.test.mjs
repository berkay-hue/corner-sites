// node --test src/varlik-kt2ux1.test.mjs — kt2ux1: budanan / silinen doğru sayım ve sil, cop-tasi, geri yanıtında kota (src/varlik.js).
// budanan yalnız çöp tavanı (250 dosya / 500 MB) yüzünden silinen süresi geçmemiş satırları sayar; süresi geçmişler (30 gün+) aynı turda
// D1 + R2 + küçük resim + kit ile silinir ama sayılmaz. cop-bosalt silinen aynı ölçüyle. Üç uçtaki kota, GET /app/varlik kota'sıyla birebir.
// D1 yerine node:sqlite, R2 yerine bellek içi sahte; gerçek ağ yok. Harness varlik-cop-tasi.test.mjs ile aynı.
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
  const cop = (uid = 1) => n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE user_id = ? AND silindi_at IS NOT NULL", uid);
  const cok = (adet, silindi, o = {}) => Array.from({ length: adet }, () => varlik(1, "gorsel", { silindi, ...o }));
  const liste = async (qs = "") => (await call("GET", `/app/varlik${qs}`)).body;
  const sil = (id, o) => call("POST", `/app/varlik/${id}/sil`, { body: {}, ...o });
  const tasi = (ids, o) => call("POST", "/app/varlik/cop-tasi", { body: { ids }, ...o });
  return { db, env, R2, call, varlik, anahtar, kit, cop, cok, liste, sil, tasi };
}
const var_ = (db, id) => n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", id) === 1;

test("budanan: 20 süresi geçmiş + 5 taze çöpte, 1 dosya silinince 0; süresi geçmişler D1 + R2 + küçük resim + kitten gider; cop_kota 6", async () => {
  for (const uc of ["sil", "cop-tasi"]) {
    const s = setup(), { db, R2 } = s;
    const eski = s.cok(20, "-31 days", { kucuk: true }), taze = s.cok(5, "-2 days");
    s.kit(1, eski[0], taze[0]);
    const anahtarlar = eski.map(s.anahtar), baska = s.varlik(2, "gorsel", { silindi: "-31 days" }), bSite = s.varlik(3, "gorsel", { site: "brandcorner.co", silindi: "-31 days" });
    const v = s.varlik(1);
    const r = uc === "sil" ? await s.sil(v) : await s.tasi([v]);
    assert.deepEqual([r.status, r.body.budanan], [200, 0], uc);
    if (uc !== "sil") assert.deepEqual([r.body.tasinan, r.body.kalici], [[v], []]);
    assert.equal((await s.liste("?cop=1")).cop_kota.adet, 6);
    assert.equal(s.cop(), 6, "süresi geçmiş satır kalmaz");
    for (const a of anahtarlar) assert.deepEqual([R2.store.has(a), R2.store.has(`${a}.k`)], [false, false], "R2 yetimi yok");
    assert.equal(R2.dels.length, 1, "R2 tek delete çağrısı");
    assert.equal(R2.dels[0].length, 40);
    assert.deepEqual({ ...db.prepare("SELECT logo_id, logo_koyu_id FROM marka_kit WHERE user_id = 1").get() }, { logo_id: null, logo_koyu_id: taze[0] });
    for (const id of [baska, bSite]) assert.ok(var_(db, id) && R2.store.has(s.anahtar(id)), "başka kullanıcı / site dokunulmaz");
  }
});

test("budanan: 250 taze çöp + 1 → 1 (en eski taze gider); yanında süresi geçmiş varsa sayı değişmez; bayt tavanı da sayılır", async () => {
  for (const gecmis of [0, 7]) {
    const s = setup();
    const eski = s.cok(gecmis, "-40 days"), taze = s.cok(250, "-3 days");
    const r = await s.sil(s.varlik(1));
    assert.equal(r.body.budanan, 1);
    assert.equal(s.cop(), 250);
    assert.ok(!var_(s.db, taze[0]) && var_(s.db, taze[1]));
    for (const id of eski) assert.ok(!var_(s.db, id));
  }
  const s = setup();
  s.cok(1, "-40 days", { boyut: 50 * MB });
  s.cok(10, "-3 days", { boyut: 50 * MB });
  assert.equal((await s.sil(s.varlik(1, "gorsel", { boyut: 50 * MB }))).body.budanan, 1, "500 MB: 11. taze dosya tavanı aşar");
  assert.equal(s.cop(), 10);
});

test("budama partisi: 260 süresi geçmiş varken de taze çöp aynı istekte tavana iner; artan süresi geçmişler sonraki silmede gider", async () => {
  const s = setup();
  s.cok(260, "-31 days");
  const taze = s.cok(250, "-3 days"), ids = Array.from({ length: 50 }, () => s.varlik(1));
  const r = await s.tasi(ids);
  assert.deepEqual([r.body.tasinan.length, r.body.kalici.length, r.body.budanan], [50, 0, 50]);
  assert.equal((await s.liste("?cop=1")).cop_kota.adet, 250);
  assert.ok(taze.slice(0, 50).every(id => !var_(s.db, id)) && taze.slice(50).every(id => var_(s.db, id)));
  assert.equal(s.cop(), 250 + 110, "parti 200: 50 taze + 150 süresi geçmiş");
  const r2_ = await s.sil(s.varlik(1));
  assert.equal(r2_.body.budanan, 1);
  assert.equal(s.cop(), 250);
});

test("cop-bosalt: 3 taze + 10 süresi geçmiş → silinen 3; hepsi (R2 dahil) gider; eski yarım hayalet sayılmaz; yalnız süresi geçmiş partide 0 + kalan", async () => {
  const s = setup();
  const hepsi = [...s.cok(3, "-1 days", { kucuk: true }), ...s.cok(10, "-31 days", { kucuk: true }), ...s.cok(1, "-1 days", { durum: "yukleniyor" })], an = hepsi.map(s.anahtar);
  const canli = s.varlik(1);
  assert.equal((await s.liste("?cop=1")).cop_kota.adet, 3);
  const r = await s.call("POST", "/app/varlik/cop-bosalt");
  assert.deepEqual([r.status, r.body], [200, { ok: true, silinen: 3, kalan: false }]);
  assert.equal(s.cop(), 0);
  for (const a of an) assert.ok(!s.R2.store.has(a) && !s.R2.store.has(`${a}.k`));
  assert.ok(var_(s.db, canli) && s.R2.store.has(s.anahtar(canli)));
  // parti sınırı: ilk 200 satır süresi geçmişse silinen 0 ama kalan true; istemci kalan'a bakıp sürdürür
  const t = setup();
  t.cok(200, "-31 days"); t.cok(2, "-1 days");
  assert.deepEqual((await t.call("POST", "/app/varlik/cop-bosalt")).body, { ok: true, silinen: 0, kalan: true });
  assert.deepEqual((await t.call("POST", "/app/varlik/cop-bosalt")).body, { ok: true, silinen: 2, kalan: false });
});

test("kota: sil (hazır + yarım), cop-tasi ve geri yanıtındaki kota, hemen sonraki liste kota'sıyla birebir; günlük sayaç dahil; ek D1 gidiş gelişi yok", async () => {
  const s = setup(), { db, env } = s;
  // günlük sayaç gerçek uçtan: 2 yükleme başlat (yarım satır)
  const yarim = [];
  for (let i = 0; i < 2; i++) yarim.push((await s.call("POST", "/app/varlik", { body: { tur: "gorsel", mime: "image/png", boyut: 700 + i } })).body.id);
  const v = [100, 200, 300, 400].map(boyut => s.varlik(1, "gorsel", { boyut }));
  s.varlik(2, "gorsel", { boyut: 9999 }); s.varlik(3, "gorsel", { site: "brandcorner.co", boyut: 9999 });
  const esit = async (r, beklenen, ad) => {
    assert.equal(r.status, 200, ad);
    assert.deepEqual(r.body.kota, (await s.liste()).kota, `${ad}: listeyle aynı`);
    assert.deepEqual(r.body.kota, (await s.liste("?cop=1")).kota, `${ad}: çöp listesiyle aynı`);
    assert.deepEqual(r.body.kota, { adet_max: 250, bayt_max: 500 * MB, gun: 2, gun_max: 60, ...beklenen }, ad);
  };
  await esit(await s.sil(v[0]), { adet: 5, bayt: 700 + 701 + 900 }, "sil hazır");
  await esit(await s.sil(yarim[0]), { adet: 4, bayt: 701 + 900 }, "sil yarım");
  await esit(await s.tasi([v[1], v[2], yarim[1]]), { adet: 1, bayt: 400 }, "cop-tasi");
  await esit(await s.call("POST", `/app/varlik/${v[0]}/geri`), { adet: 2, bayt: 500 }, "geri");
  // hiçbir satır taşınmasa da (yabancı id) cop-tasi kotayı verir; yalnız çağıranınki
  await esit(await s.tasi([v[1]]), { adet: 2, bayt: 500 }, "cop-tasi boş");
  // kota aynı batch'te: KOTA_SQL tek başına (batch dışı) koşmaz
  const p0 = env.DB.prepare, b0 = env.DB.batch; let tek = 0, gruplar = [];
  env.DB = { prepare: sql => { const sar = st => ({ ...st, bind: (...a) => sar(st.bind(...a)), first: () => { if (/COALESCE\(SUM\(boyut\), 0\) AS bayt/.test(sql)) tek++; return st.first(); } }); return sar(p0(sql)); }, batch: l => { gruplar.push(l.map(x => x.raw().sql)); return b0(l); } };
  await s.sil(v[3]); await s.tasi([v[0]]); await s.call("POST", `/app/varlik/${v[3]}/geri`);
  assert.equal(tek, 0);
  assert.equal(gruplar.filter(g => /AS bayt/.test(g.at(-2)) && /gen_usage/.test(g.at(-1)) && /UPDATE marka_varlik/.test(g.at(-3))).length, 3);
});

test("geri: kota dolu 409 (adet / boyut) ve 404 eskisi gibi; hata yanıtında kota nesnesi yok, satır çöpte kalır", async () => {
  const s = setup();
  const c = s.varlik(1, "gorsel", { silindi: "-1 days", boyut: 20 }), esk = s.varlik(1, "gorsel", { silindi: "-31 days" }), m = s.varlik(2, "gorsel", { silindi: "-1 days" });
  const geri = id => s.call("POST", `/app/varlik/${id}/geri`);
  for (const id of [esk, m, 99999]) assert.deepEqual([(await geri(id)).status, (await geri(id)).body], [404, { ok: false, error: "not_found" }]);
  const dolu = s.varlik(1, "video", { boyut: 500 * MB - 19 });
  assert.deepEqual([(await geri(c)).status, (await geri(c)).body], [409, { ok: false, error: "kota", neden: "boyut", max: 500 * MB }]);
  s.db.prepare("UPDATE marka_varlik SET boyut = 1 WHERE id = ?").run(dolu);
  for (let i = 0; i < 249; i++) s.varlik(1, "gorsel", { boyut: 1 });
  assert.deepEqual([(await geri(c)).status, (await geri(c)).body], [409, { ok: false, error: "kota", neden: "adet", max: 250 }]);
  assert.ok(s.db.prepare("SELECT silindi_at FROM marka_varlik WHERE id = ?").get(c).silindi_at);
});
