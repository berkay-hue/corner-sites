// node --test src/editor-e1a.test.mjs — E1a editör projeleri (src/editor.js, göç 0052 editor_proje):
// CRUD, sahiplik (başkasının / başka sitenin proje 404), 64 KB sınırı (413 boyut), iyimser kilit (409 güncel surum),
// klip varlığı (başkasının / olmayan 403, pdf/logo 400), şema, bayrak kapalı 404, tablo yok 503, e-posta kapısı
// (POST/PUT kapıda, silme serbest), 50 proje tavanı, /gen/quota editor alanı, dışa aktarma + hesap silme.
// D1 yerine node:sqlite; gerçek ağ yok.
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
const { EDITOR_ROUTES, EDITOR_MAX_BAYT, EDITOR_MAX_ADET, EDITOR_KLIP_MAX, EDITOR_DERINLIK, editorGovde, projeVarlikIdleri } = await import("./editor.js");
const { generate } = await import("./generate.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const VARLIK = read("../migrations/0050_marka_varlik.sql") + read("../migrations/0054_varlik_sifre.sql") + read("../migrations/0055_varlik_cop.sql");
const EDITOR = read("../migrations/0052_editor_proje.sql");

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
// R2 SSE-C öykünmesi: nesne put'taki ssecKey ile saklanır; şifreli nesne anahtarsız ya da başka anahtarla, düz nesne anahtarla
// okunursa R2 gibi hata atar
const ssec = (x, o) => {
  if ((x.sk ?? null) === (o?.ssecKey ?? null)) return;
  throw new Error(x.sk ? (o?.ssecKey ? "R2 SSE-C: yanlış anahtar" : "R2 SSE-C: anahtar gerekli") : "R2 SSE-C: düz nesnede anahtar");
};
function r2() {
  const store = new Map(), dels = [];
  const akis = u8 => new ReadableStream({ start(k) { if (u8.length) k.enqueue(u8); k.close(); } });
  return {
    store, dels,
    async put(k, v, o) { const b = new Uint8Array(await new Response(v).arrayBuffer()); store.set(k, { b, ct: o?.httpMetadata?.contentType, sk: o?.ssecKey ?? null }); return { key: k, size: b.length }; },
    async get(k, o) {
      const x = store.get(k);
      if (!x) return null;
      ssec(x, o);
      const b = o?.range ? x.b.slice(o.range.offset, o.range.offset + (o.range.length ?? x.b.length)) : x.b;
      return { body: akis(b), size: x.b.length, httpMetadata: { contentType: x.ct }, arrayBuffer: async () => b.slice().buffer };
    },
    async delete(k) { const ks = Array.isArray(k) ? k : [k]; dels.push(ks); for (const x of ks) store.delete(x); },
  };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const b64u = b => Buffer.from(b).toString("base64url");
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);

// smc: kullanıcı 1 (A), 2 (M); brandcorner.co: 3 (B)
function freshDb({ editor = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  db.exec(VARLIK);
  if (editor) db.exec(EDITOR);
  const u = (site, email) => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(site, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u(SMC, "a@ornek.test"));
  s(tok("M"), u(SMC, "m@ornek.test"));
  s(tok("B"), u("brandcorner.co", "b@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro', email_verified = 1");
  return db;
}
const F18 = k => JSON.stringify({ viral: "", altyazi: "", posttan: "1", hakem: "", platform: "1", kutuphane: "1", editor: k });
function setup({ db = freshDb(), bayrak = "1", extra = {} } = {}) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: "s", AIVIDEO_F18: F18(bayrak), ...extra };
  const call = async (method, path, { token = tok("A"), body, raw, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
    const r = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: r.status, body: await r.json() };
  };
  const varlik = (uid, tur = "video", { site = SMC, durum = "hazir" } = {}) => Number(db.prepare(
    "INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (?, ?, ?, ?, 10, ?, ?)",
  ).run(uid, site, tur, { video: "video/mp4", pdf: "application/pdf" }[tur] || "image/png", `v/${uid}/${Math.random().toString(16).slice(2)}`, durum).lastInsertRowid);
  return { db, env, call, varlik };
}
const sifre = (db, uid, pw) => { const salt = Buffer.alloc(16, 5); db.prepare("UPDATE users SET pass = ? WHERE id = ?").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`, uid); };
const proje = (ids = [], o = {}) => ({ surum: 1, oran: "9:16", klipler: ids.map((id, i) => ({ kaynak: `varlik:${id}`, bas: i, bit: i + 1 })), ...o });

test("yönlendirme: appKey editor anahtarları; 5 uç; gövde sınırı yalnız editor yollarında", () => {
  assert.equal(appKey("GET", "/app/editor"), "GET editor");
  assert.equal(appKey("POST", "/app/editor/"), "POST editor");
  assert.equal(appKey("GET", "/app/editor/7"), "GET editor/:id");
  assert.equal(appKey("PUT", "/app/editor/7"), "PUT editor/:id");
  assert.equal(appKey("POST", "/app/editor/7/sil"), "POST editor/:id/sil");
  assert.deepEqual(Object.keys(EDITOR_ROUTES).sort(), ["GET editor", "GET editor/:id", "POST editor", "POST editor/:id/sil", "PUT editor/:id"]);
  assert.equal(editorGovde("/app/editor"), true);
  assert.equal(editorGovde("/app/editor/12"), true);
  assert.equal(editorGovde("/app/editor/12/sil"), false);
  assert.equal(editorGovde("/app/editorx"), false);
  assert.deepEqual([EDITOR_MAX_BAYT, EDITOR_MAX_ADET, EDITOR_KLIP_MAX], [65536, 50, 200]);
});

test("CRUD: oluştur → listele → oku → kaydet (surum +1, ad isteğe bağlı) → sil", async () => {
  const { db, call, varlik } = setup();
  const v1 = varlik(1, "video"), g1 = varlik(1, "gorsel");
  assert.deepEqual(await call("GET", "/app/editor"), { status: 200, body: { ok: true, projeler: [] } });
  const j = proje([v1, g1, v1], { baslik_ekstra: { x: 1 } });
  const c = await call("POST", "/app/editor", { body: { ad: "  İlk kurgu  ", json: j } });
  assert.equal(c.status, 200, JSON.stringify(c.body));
  const { id, ad, surum, updated_at, created_at } = c.body.proje;
  assert.deepEqual([ad, surum, typeof id], ["İlk kurgu", 1, "number"]);
  assert.ok(updated_at && created_at);
  const l = await call("GET", "/app/editor");
  // E9: eski alanlar aynı, yeni alanlar eklendi (oran, ilk klibin varlığı, kliplerin bit − bas toplamı)
  assert.deepEqual(l.body.projeler, [{ id, ad: "İlk kurgu", surum: 1, updated_at, oran: "9:16", kapak_varlik: v1, sure: 3 }]);
  const g = await call("GET", `/app/editor/${id}`);
  assert.deepEqual(g.body, { ok: true, proje: { id, ad: "İlk kurgu", json: j, surum: 1, updated_at, created_at } });
  const j2 = proje([g1], { oran: "16:9" });
  const p = await call("PUT", `/app/editor/${id}`, { body: { json: j2, surum: 1 } });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  assert.deepEqual([p.body.proje.id, p.body.proje.ad, p.body.proje.surum], [id, "İlk kurgu", 2]);
  const p2 = await call("PUT", `/app/editor/${id}`, { body: { ad: "Yeni ad", json: proje([], { oran: "1:1" }), surum: 2 } });
  assert.deepEqual([p2.status, p2.body.proje.ad, p2.body.proje.surum], [200, "Yeni ad", 3]);
  assert.deepEqual((await call("GET", `/app/editor/${id}`)).body.proje.json, { surum: 1, oran: "1:1", klipler: [] });
  assert.deepEqual(await call("POST", `/app/editor/${id}/sil`, { body: {} }), { status: 200, body: { ok: true, id, silindi: true } });
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje"), 0);
  assert.deepEqual(await call("POST", `/app/editor/${id}/sil`, { body: {} }), { status: 404, body: { ok: false, error: "not_found" } });
  assert.equal((await call("GET", `/app/editor/${id}`)).status, 404);
  for (const bad of ["0", "abc", "99999999999999999999"]) assert.equal((await call("GET", `/app/editor/${bad}`)).status, 404, bad);
});

test("E9 liste alanları: oran, kapak_varlik, sure D1'de (JSON1) çıkarılır; boş/bozuk JSON ve eksik alan null; başkasınınki yok", async () => {
  const { db, call, varlik } = setup();
  const v1 = varlik(1, "video"), g1 = varlik(1, "gorsel"), vB = varlik(2, "video");
  const ekle = async (ad, json) => { const r = await call("POST", "/app/editor", { body: { ad, json } }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r.body.proje.id; };
  const a = await ekle("Dikey", { surum: 1, oran: "9:16", klipler: [{ kaynak: `varlik:${g1}`, bas: 0, bit: 3 }, { kaynak: `varlik:${v1}`, bas: 1.25, bit: 5.5, sure: 9 }] });
  const b = await ekle("Yatay boş", { surum: 1, oran: "16:9", klipler: [] });
  const c = await ekle("Kare", { surum: 1, oran: "1:1", klipler: [{ kaynak: `varlik:${v1}`, bas: 0, bit: 0.1 }, { kaynak: `varlik:${v1}`, bas: 2, bit: 2.2 }] });
  const d = await ekle("Dörtte beş", { surum: 1, oran: "4:5", klipler: [{ kaynak: `varlik:${v1}`, bas: 0, bit: 12 }], metinler: [{ metin: "varlık değil", bas: 0, sure: 99 }] });
  // başkasının projesi (kullanıcı 2) listede görünmez
  await call("POST", "/app/editor", { token: tok("M"), body: { ad: "Başkası", json: { surum: 1, oran: "9:16", klipler: [{ kaynak: `varlik:${vB}`, bas: 0, bit: 4 }] } } });
  db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (2, ?, 'Başkası 2', ?)").run(SMC, JSON.stringify({ surum: 1, oran: "9:16", klipler: [{ kaynak: `varlik:${vB}`, bas: 0, bit: 4 }] }));
  // doğrudan yazılmış bozuk / eksik satırlar (istemci yolu yazamaz ama liste sorgusu düşmemeli): alanlar null
  const ham = (ad, json) => Number(db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (1, ?, ?, ?)").run(SMC, ad, json).lastInsertRowid);
  const e = ham("Boş JSON", ""), f = ham("Bozuk", "{surum:1"), g = ham("Alansız", "{}");
  const h = ham("Garip", JSON.stringify({ surum: 1, oran: "3:2", klipler: [{ kaynak: "varlik:0012", bas: "0", bit: 4 }, { kaynak: `varlik:${v1}`, bas: 1, bit: 1 }, { bas: 0, bit: null }] }));
  const i = ham("Klipler nesne", JSON.stringify({ surum: 1, oran: "9:16", klipler: { a: { kaynak: `varlik:${v1}`, bas: 0, bit: 2 } } }));
  const k = ham("Uzun id", JSON.stringify({ surum: 1, oran: "1:1", klipler: [{ kaynak: "varlik:1234567890123456", bas: 0, bit: 1 }, { kaynak: "varlik:x", bas: 0, bit: 1 }] }));
  const m = ham("Güvensiz id", JSON.stringify({ surum: 1, oran: "1:1", klipler: [{ kaynak: "varlik:9007199254740993", bas: 0, bit: 1 }] }));
  const n = ham("17 hane", JSON.stringify({ surum: 1, oran: "1:1", klipler: [{ kaynak: "varlik:12345678901234567", bas: 0, bit: 1 }] }));
  const l = await call("GET", "/app/editor");
  assert.equal(l.status, 200, JSON.stringify(l.body));
  const by = Object.fromEntries(l.body.projeler.map(x => [x.id, x]));
  assert.deepEqual(Object.keys(by).map(Number).sort((x, y) => x - y), [a, b, c, d, e, f, g, h, i, k, m, n].sort((x, y) => x - y), "yalnız kendi projeleri");
  assert.ok(l.body.projeler.every(x => !Object.hasOwn(x, "json")), "json yanıtta yok");
  const al = x => ({ oran: by[x].oran, kapak_varlik: by[x].kapak_varlik, sure: by[x].sure });
  assert.deepEqual(al(a), { oran: "9:16", kapak_varlik: g1, sure: 7.25 }, "ilk klip görsel de olsa kapak o");
  assert.deepEqual(al(b), { oran: "16:9", kapak_varlik: null, sure: null }, "klipsiz: kapak ve süre yok");
  assert.deepEqual(al(c), { oran: "1:1", kapak_varlik: v1, sure: 0.3 }, "3 haneye yuvarlanır (kayan nokta artığı yok)");
  assert.deepEqual(al(d), { oran: "4:5", kapak_varlik: v1, sure: 12 }, "metinler süreye katılmaz");
  for (const x of [e, f, g]) assert.deepEqual(al(x), { oran: null, kapak_varlik: null, sure: null }, by[x].ad);
  assert.deepEqual(al(h), { oran: null, kapak_varlik: null, sure: null }, "bilinmeyen oran, baştaki 0'lı id, sayı olmayan bas ve bit ≤ bas atlanır");
  assert.deepEqual(al(i), { oran: "9:16", kapak_varlik: null, sure: null }, "klipler dizi değil");
  // id sınırı sunucunun varlikRefId'siyle aynı: 16 haneye kadar ve güvenli tamsayı (1234567890123456 güvenli; 2^53 + 1 değil)
  assert.deepEqual(al(k), { oran: "1:1", kapak_varlik: 1234567890123456, sure: 2 }, "16 haneli güvenli id");
  assert.deepEqual(al(m), { oran: "1:1", kapak_varlik: null, sure: 1 }, "16 hane ama güvenli tamsayı değil → null");
  assert.deepEqual(al(n), { oran: "1:1", kapak_varlik: null, sure: 1 }, "17 hane → null");
  assert.equal(typeof by[a].kapak_varlik, "number");
  // eski alanlar aynı biçimde
  assert.deepEqual(Object.keys(by[a]).sort(), ["ad", "id", "kapak_varlik", "oran", "sure", "surum", "updated_at"]);
});

test("sahiplik: başkasının ve başka sitenin projesi her uçta 404, satır değişmez; liste yalnız kendi", async () => {
  const { db, call } = setup();
  const c = await call("POST", "/app/editor", { body: { ad: "A'nın", json: proje() } });
  const id = c.body.proje.id;
  // aynı kullanıcının başka sitedeki satırı (doğrudan): listede görünmez, okunmaz
  const yabanci = Number(db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (1, 'brandcorner.co', 'x', '{}')").run().lastInsertRowid);
  assert.deepEqual((await call("GET", "/app/editor")).body.projeler.map(x => x.id), [id]);
  for (const [tk, pid] of [["M", id], ["A", yabanci]]) {
    const o = { token: tok(tk) };
    assert.equal((await call("GET", `/app/editor/${pid}`, o)).status, 404);
    assert.equal((await call("PUT", `/app/editor/${pid}`, { ...o, body: { json: proje(), surum: 1 } })).status, 404);
    assert.equal((await call("POST", `/app/editor/${pid}/sil`, { ...o, body: {} })).status, 404);
  }
  assert.deepEqual((await call("GET", "/app/editor", { token: tok("M") })).body.projeler, []);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje WHERE surum = 1"), 2);
  // brandcorner.co oturumu: uç listesi dışında → 404 (bayrak açık olsa da)
  assert.equal((await call("GET", "/app/editor", { token: tok("B"), origin: "https://brandcorner.co" })).status, 404);
  // girişsiz 401
  assert.equal((await call("GET", "/app/editor", { token: null })).status, 401);
});

test("64 KB: tam sınırda kabul, bir bayt fazlası 413 boyut { max }; 128 KB üstü gövde platform'da 413 size", async () => {
  const { db, call } = setup();
  const govde = len => { const j = proje([], { not: "" }); const bos = Buffer.byteLength(JSON.stringify(j)); j.not = "ç".repeat(Math.floor((len - bos) / 2)) + "x".repeat((len - bos) % 2); return j; };
  const tam = govde(EDITOR_MAX_BAYT);
  assert.equal(Buffer.byteLength(JSON.stringify(tam)), EDITOR_MAX_BAYT);
  const c = await call("POST", "/app/editor", { body: { ad: "Büyük", json: tam } });
  assert.equal(c.status, 200, JSON.stringify(c.body).slice(0, 200));
  const fazla = govde(EDITOR_MAX_BAYT + 1);
  assert.deepEqual(await call("POST", "/app/editor", { body: { ad: "Büyük", json: fazla } }), { status: 413, body: { ok: false, error: "boyut", max: 65536 } });
  assert.deepEqual((await call("PUT", `/app/editor/${c.body.proje.id}`, { body: { json: fazla, surum: 1 } })).body, { ok: false, error: "boyut", max: 65536 });
  const dev = await call("POST", "/app/editor", { raw: JSON.stringify({ ad: "x", json: proje([], { not: "x".repeat(140_000) }) }) });
  assert.deepEqual([dev.status, dev.body.error], [413, "size"]);
  // başka uçlar hâlâ 20 KB sınırında
  assert.equal((await call("PUT", "/app/marka-kit", { raw: JSON.stringify({ x: "x".repeat(30_000) }) })).status, 413);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje"), 1);
});

test("iyimser kilit: eski surum 409 { surum: güncel }; yazılmaz; surum eksik/bozuk 400", async () => {
  const { db, call } = setup();
  const id = (await call("POST", "/app/editor", { body: { ad: "K", json: proje() } })).body.proje.id;
  assert.equal((await call("PUT", `/app/editor/${id}`, { body: { json: proje([], { oran: "1:1" }), surum: 1 } })).status, 200);
  const r = await call("PUT", `/app/editor/${id}`, { body: { json: proje([], { oran: "16:9" }), surum: 1 } });
  assert.deepEqual(r, { status: 409, body: { ok: false, error: "surum", surum: 2 } });
  assert.equal(JSON.parse(db.prepare("SELECT json FROM editor_proje WHERE id = ?").get(id).json).oran, "1:1");
  for (const surum of [undefined, 0, -1, 1.5, "2", null]) {
    const b = await call("PUT", `/app/editor/${id}`, { body: { json: proje(), surum } });
    assert.deepEqual([b.status, b.body.error, b.body.field], [400, "bad_input", "surum"], String(surum));
  }
  // denetim ile yazım arasında başka sekme kaydederse: UPDATE 0 satır → 409 güncel surum
  const { env } = setup({ db });
  const orig = env.DB.prepare;
  let kanca = () => db.prepare("UPDATE editor_proje SET surum = 7 WHERE id = ?").run(id);
  env.DB = { ...env.DB, prepare: sql => { const st = orig(sql); if (!/json_each/.test(sql)) return st; const sar = s => ({ ...s, bind: (...a) => sar(s.bind(...a)), all: async () => { const x = await s.all(); kanca?.(); kanca = null; return x; } }); return sar(st); } };
  const v = Number(db.prepare("INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (1, ?, 'video', 'video/mp4', 1, 'v/1/y', 'hazir')").run(SMC).lastInsertRowid);
  const req = new Request(`https://forms.test/app/editor/${id}`, { method: "PUT", headers: { "content-type": "application/json", authorization: `Bearer ${tok("A")}`, "cf-connecting-ip": "10.0.0.1" }, body: JSON.stringify({ json: proje([v]), surum: 2 }) });
  const yr = await platform(req, new URL(req.url), env, APP, async () => {});
  assert.deepEqual([yr.status, await yr.json()], [409, { ok: false, error: "surum", surum: 7 }]);
});

test("klip varlıkları: başkasının / başka sitenin / yarım / olmayan 403 { id }; pdf ve logo 400 varlik_tur; hiçbir şey yazılmaz", async () => {
  const { db, call, varlik } = setup();
  const benim = varlik(1, "video"), onun = varlik(2, "video"), baska = varlik(1, "video", { site: "brandcorner.co" }), yarim = varlik(1, "video", { durum: "yukleniyor" });
  for (const id of [onun, baska, yarim, 999999]) {
    const r = await call("POST", "/app/editor", { body: { ad: "x", json: proje([benim, id]) } });
    assert.deepEqual(r, { status: 403, body: { ok: false, error: "varlik", id } }, String(id));
  }
  for (const tur of ["pdf", "logo"]) {
    const id = varlik(1, tur);
    assert.deepEqual(await call("POST", "/app/editor", { body: { ad: "x", json: proje([id]) } }), { status: 400, body: { ok: false, error: "varlik_tur", id } }, tur);
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje"), 0);
  const pid = (await call("POST", "/app/editor", { body: { ad: "x", json: proje([benim]) } })).body.proje.id;
  assert.deepEqual((await call("PUT", `/app/editor/${pid}`, { body: { json: proje([onun]), surum: 1 } })).body, { ok: false, error: "varlik", id: onun });
  assert.equal(db.prepare("SELECT surum FROM editor_proje WHERE id = ?").get(pid).surum, 1);
});

test("şema: surum/oran/klipler/kaynak/bas/bit/ad hataları alanıyla 400", async () => {
  const { call, varlik } = setup();
  const v = varlik(1, "video");
  const k = (o = {}) => ({ kaynak: `varlik:${v}`, bas: 0, bit: 1, ...o });
  const durum = [
    [{ ad: "x", json: null }, { field: "json" }],
    [{ ad: "x", json: [] }, { field: "json" }],
    [{ ad: "x", json: "{}" }, { field: "json" }],
    [{ ad: "x", json: proje([], { surum: 2 }) }, { field: "json.surum" }],
    [{ ad: "x", json: proje([], { oran: "3:4" }) }, { field: "json.oran" }],
    [{ ad: "x", json: proje([], { klipler: {} }) }, { field: "json.klipler", max: 200 }],
    [{ ad: "x", json: proje([], { klipler: Array.from({ length: 201 }, () => k()) }) }, { field: "json.klipler", max: 200 }],
    [{ ad: "x", json: proje([], { klipler: [k(), 5] }) }, { field: "json.klipler", index: 1 }],
    [{ ad: "x", json: proje([], { klipler: [k({ kaynak: "https://x.test/a.mp4" })] }) }, { field: "kaynak", index: 0 }],
    [{ ad: "x", json: proje([], { klipler: [k({ kaynak: "varlik:0" })] }) }, { field: "kaynak", index: 0 }],
    [{ ad: "x", json: proje([], { klipler: [k({ kaynak: v })] }) }, { field: "kaynak", index: 0 }],
    [{ ad: "x", json: proje([], { klipler: [k(), k({ bas: -1 })] }) }, { field: "bas", index: 1 }],
    [{ ad: "x", json: proje([], { klipler: [k({ bas: "0" })] }) }, { field: "bas", index: 0 }],
    [{ ad: "x", json: proje([], { klipler: [k({ bit: 0 })] }) }, { field: "bit", index: 0 }],
    [{ ad: "x", json: proje([], { klipler: [k({ bas: 2, bit: 2 })] }) }, { field: "bit", index: 0 }],
    [{ json: proje() }, { field: "ad" }],
    [{ ad: "   ", json: proje() }, { field: "ad" }],
    [{ ad: "x".repeat(81), json: proje() }, { field: "ad" }],
    [{ ad: 5, json: proje() }, { field: "ad" }],
  ];
  for (const [body, beklenen] of durum) {
    const r = await call("POST", "/app/editor", { body });
    assert.deepEqual([r.status, r.body], [400, { ok: false, error: "bad_input", ...beklenen }], JSON.stringify(body).slice(0, 120));
  }
  // 80 karakter (çok baytlı) ve 200 klip kabul
  const r = await call("POST", "/app/editor", { body: { ad: "ğ".repeat(80), json: proje([], { klipler: Array.from({ length: 200 }, (_, i) => k({ bas: i, bit: i + 0.5 })) }) } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
});

test("bayrak: kapalı (\"\" yönetim dışı, liste dışı, bozuk JSON) her uçta 404; yönetimde açık; liste içinde açık", async () => {
  for (const extra of [{}, { AIVIDEO_F18: "{bozuk" }]) {
    const s = setup({ bayrak: "", extra });
    const id = Number(s.db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (1, ?, 'x', '{}')").run(SMC).lastInsertRowid);
    for (const [m, p, body] of [["GET", "/app/editor"], ["POST", "/app/editor", { ad: "x", json: proje() }], ["GET", `/app/editor/${id}`], ["PUT", `/app/editor/${id}`, { json: proje(), surum: 1 }], ["POST", `/app/editor/${id}/sil`, {}]]) {
      assert.deepEqual(await s.call(m, p, { body }), { status: 404, body: { ok: false, error: "not_found" } }, `${m} ${p}`);
    }
    assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_proje WHERE surum = 1"), 1);
  }
  const y = setup({ bayrak: "" });
  y.db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  assert.equal((await y.call("GET", "/app/editor")).status, 200);
  assert.equal((await y.call("GET", "/app/editor", { token: tok("M") })).status, 404);
  const l = setup({ bayrak: "2" });
  assert.deepEqual([(await l.call("GET", "/app/editor")).status, (await l.call("GET", "/app/editor", { token: tok("M") })).status], [404, 200]);
});

test("tablo yok (göç 0052 uygulanmamış): her uç 503 not_ready; bayrak kapalıyken yine 404", async () => {
  const s = setup({ db: freshDb({ editor: false }) });
  for (const [m, p, body] of [["GET", "/app/editor"], ["POST", "/app/editor", { ad: "x", json: proje() }], ["GET", "/app/editor/1"], ["PUT", "/app/editor/1", { json: proje(), surum: 1 }], ["POST", "/app/editor/1/sil", {}]]) {
    assert.deepEqual(await s.call(m, p, { body }), { status: 503, body: { ok: false, error: "not_ready" } }, `${m} ${p}`);
  }
  // tablo yoklaması doğrulamadan önce: bozuk gövde de 503
  assert.equal((await s.call("POST", "/app/editor", { body: { ad: "" } })).status, 503);
  assert.equal((await setup({ db: freshDb({ editor: false }), bayrak: "" }).call("GET", "/app/editor")).status, 404);
});

test("e-posta kapısı (index.js): doğrulanmamış oturumda POST ve PUT 403 email_unverified; GET ve silme serbest", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC } });
  const id = Number(s.db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (1, ?, 'x', ?)").run(SMC, JSON.stringify(proje())).lastInsertRowid);
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const hit = async (method, path, body) => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body }), s.env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  assert.deepEqual(await hit("POST", "/app/editor", JSON.stringify({ ad: "y", json: proje() })), { status: 403, body: { ok: false, error: "email_unverified" } });
  assert.deepEqual(await hit("PUT", `/app/editor/${id}`, JSON.stringify({ json: proje(), surum: 1 })), { status: 403, body: { ok: false, error: "email_unverified" } });
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_proje WHERE surum = 1"), 1);
  assert.equal((await hit("GET", "/app/editor")).status, 200);
  assert.equal((await hit("GET", `/app/editor/${id}`)).status, 200);
  assert.equal((await hit("POST", `/app/editor/${id}/sil`, "{}")).status, 200, "silme kapıda değil");
  s.db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  assert.equal((await hit("POST", "/app/editor", JSON.stringify({ ad: "y", json: proje() }))).status, 200);
  // 64 KB proje worker girişinden de geçer (index.js gövde sınırı engellemez)
  const buyuk = proje([], { not: "x".repeat(60_000) });
  const b = await hit("POST", "/app/editor", JSON.stringify({ ad: "büyük", json: buyuk }));
  assert.equal(b.status, 200, JSON.stringify(b.body));
});

test("tavan: kullanıcı + site başı 50 proje; 51. 429 limit { max }; silince yer açılır; başka kullanıcı etkilenmez", async () => {
  const { db, call } = setup();
  const ins = db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (?, ?, ?, '{}')");
  for (let i = 0; i < 49; i++) ins.run(1, SMC, `p${i}`);
  ins.run(1, "brandcorner.co", "başka site sayılmaz");
  const c = await call("POST", "/app/editor", { body: { ad: "50.", json: proje() } });
  assert.equal(c.status, 200);
  assert.deepEqual(await call("POST", "/app/editor", { body: { ad: "51.", json: proje() } }), { status: 429, body: { ok: false, error: "limit", max: 50 } });
  // tavan doğrulamadan önce: bozuk gövde de 429
  assert.equal((await call("POST", "/app/editor", { body: {} })).status, 429);
  assert.equal((await call("POST", "/app/editor", { token: tok("M"), body: { ad: "M", json: proje() } })).status, 200);
  assert.equal((await call("POST", `/app/editor/${c.body.proje.id}/sil`, { body: {} })).status, 200);
  assert.equal((await call("POST", "/app/editor", { body: { ad: "yeniden 50.", json: proje() } })).status, 200);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje WHERE user_id = 1 AND site = ?", SMC), 50);
  // liste en çok 100, en yeni önce
  const l = await call("GET", "/app/editor");
  assert.equal(l.body.projeler.length, 50);
  assert.equal(l.body.projeler[0].ad, "yeniden 50.");
  assert.equal(Object.hasOwn(l.body.projeler[0], "json"), false);
});

test("/gen/quota: smc girişli hesapta editor alanı bayrağa göre; uç listesi olmayan sitede alan yok", async () => {
  const SALT = "test-salt";
  const q = async (bayrak, { admin = false, token = tok("A"), origin = APP } = {}) => {
    const db = freshDb();
    if (admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
    const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: SALT, TURNSTILE_SECRET: "t", AIVIDEO_F18: F18(bayrak) };
    const body = JSON.stringify({ anon: "11111111-2222-4333-8444-555555555555" });
    const req = new Request("https://forms.test/gen/quota", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(body.length), authorization: `Bearer ${token}` }, body });
    const res = await generate(req, new URL(req.url), env, origin, { waitUntil() {} }, { fetch: async () => { throw new Error("ağ"); } });
    const j = await res.json();
    return [res.status, j.editor];
  };
  assert.deepEqual(await q("1"), [200, true]);
  assert.deepEqual(await q(""), [200, false]);
  assert.deepEqual(await q("", { admin: true }), [200, true]);
  assert.deepEqual(await q("1,7"), [200, true]);
  assert.deepEqual(await q("2"), [200, false]);
  assert.deepEqual(await q("1", { token: tok("B"), origin: "https://brandcorner.co" }), [200, undefined]);
});

test("hesap: dışa aktarma editor_proje'yi içerir (yalnız kendi); hesap silme projeleri siler, başkasınınki kalır; tablo yokken çökmez", async () => {
  const { db, call } = setup();
  const j = proje();
  const id = (await call("POST", "/app/editor", { body: { ad: "Benim", json: j } })).body.proje.id;
  assert.equal((await call("POST", "/app/editor", { token: tok("M"), body: { ad: "Onun", json: j } })).status, 200);
  const e = await call("GET", "/app/export");
  assert.equal(e.status, 200);
  assert.equal(e.body.editor_proje.length, 1);
  const { updated_at, created_at, ...satir } = e.body.editor_proje[0];
  assert.deepEqual(satir, { id, site: SMC, ad: "Benim", json: JSON.stringify(j), surum: 1 });
  assert.ok(updated_at && created_at);
  sifre(db, 1, "parola-12345");
  const r = await call("POST", "/app/account/delete", { body: { password: "parola-12345" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje WHERE user_id = 1"), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje WHERE user_id = 2"), 1);
  const s0 = setup({ db: freshDb({ editor: false }) });
  assert.deepEqual((await s0.call("GET", "/app/export")).body.editor_proje, []);
  sifre(s0.db, 1, "parola-12345");
  assert.equal((await s0.call("POST", "/app/account/delete", { body: { password: "parola-12345" } })).status, 200);
  assert.equal(n(s0.db, "SELECT COUNT(*) AS n FROM users WHERE id = 1"), 0);
});

test("bilinmeyen alanlardaki varlik:<id> dizgeleri de sahiplik denetiminde (tür serbest); derinlik sınırı 400", async () => {
  const { db, call, varlik } = setup();
  const benim = varlik(1, "video"), pdf = varlik(1, "pdf"), onun = varlik(2, "gorsel");
  assert.deepEqual(projeVarlikIdleri({ a: [{ b: { c: `varlik:${onun}` } }], [`varlik:7`]: 1, d: "varlik:0", e: " varlik:4", f: [`varlik:${benim}`, `varlik:${benim}`] }).sort((x, y) => x - y), [benim, onun].sort((x, y) => x - y));
  // klip dışında (ses/katman) başkasının varlığı → 403, hiçbir şey yazılmaz
  for (const ek of [{ ses: [{ kaynak: `varlik:${onun}` }] }, { katmanlar: { ust: [{ x: [[`varlik:${onun}`]] }] } }]) {
    const r = await call("POST", "/app/editor", { body: { ad: "x", json: proje([benim], ek) } });
    assert.deepEqual(r, { status: 403, body: { ok: false, error: "varlik", id: onun } }, JSON.stringify(ek));
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM editor_proje"), 0);
  // kendi varlığı klip dışında tür kısıtsız (pdf de); anahtar adı ve kırpılmamış dizge varlık sayılmaz
  const ok = await call("POST", "/app/editor", { body: { ad: "x", json: proje([benim], { belge: `varlik:${pdf}`, [`varlik:${onun}`]: true, not: ` varlik:${onun}` }) } });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  const pid = ok.body.proje.id;
  const put = await call("PUT", `/app/editor/${pid}`, { body: { json: proje([], { ses: { kaynak: `varlik:${onun}` } }), surum: 1 } });
  assert.deepEqual(put.body, { ok: false, error: "varlik", id: onun });
  // derinlik: EDITOR_DERINLIK düzey iç içe kabul, bir fazlası 400 (özyinelemesiz gezinti, derin gövde çökertmez)
  const ic = d => { let v = 1; for (let i = 0; i < d; i++) v = [v]; return v; };
  assert.equal((await call("POST", "/app/editor", { body: { ad: "x", json: proje([], { d: ic(EDITOR_DERINLIK - 2) }) } })).status, 200);
  const derin = await call("POST", "/app/editor", { body: { ad: "x", json: proje([], { d: ic(EDITOR_DERINLIK) }) } });
  assert.deepEqual(derin, { status: 400, body: { ok: false, error: "bad_input", field: "json", derinlik: EDITOR_DERINLIK } });
  const cokDerin = await call("POST", "/app/editor", { raw: `{"ad":"x","json":{"surum":1,"oran":"9:16","klipler":[],"d":${"[".repeat(30_000)}${"]".repeat(30_000)}}}` });
  assert.deepEqual([cokDerin.status, cokDerin.body.field], [400, "json"]);
});

test("proje id yeniden verilmesi: PUT created_at farklıysa 404 (eski sekme yeni projeyi ezmez); created_at yoksa eski davranış; bozuk 400", async () => {
  const { db, call } = setup();
  const ilk = (await call("POST", "/app/editor", { body: { ad: "eski", json: proje() } })).body.proje;
  db.prepare("UPDATE editor_proje SET created_at = '2026-01-01 00:00:00' WHERE id = ?").run(ilk.id);
  const eskiCa = (await call("GET", `/app/editor/${ilk.id}`)).body.proje.created_at;
  assert.equal(eskiCa, "2026-01-01 00:00:00");
  // aynı created_at ile kayıt geçer ve created_at döner
  const p = await call("PUT", `/app/editor/${ilk.id}`, { body: { json: proje(), surum: 1, created_at: eskiCa } });
  assert.deepEqual([p.status, p.body.proje.surum, p.body.proje.created_at], [200, 2, eskiCa]);
  // 2. sekme: sil + yeni proje → aynı id, surum 1 (AUTOINCREMENT yok)
  await call("POST", `/app/editor/${ilk.id}/sil`, { body: {} });
  const yeni = (await call("POST", "/app/editor", { body: { ad: "yeni", json: proje([], { oran: "1:1" }) } })).body.proje;
  assert.deepEqual([yeni.id, yeni.surum], [ilk.id, 1]);
  assert.notEqual(yeni.created_at, eskiCa);
  // 1. sekme (created_at gönderir) → 404, yeni proje değişmez
  for (const surum of [1, 2]) {
    assert.deepEqual(await call("PUT", `/app/editor/${ilk.id}`, { body: { json: proje([], { oran: "16:9" }), surum, created_at: eskiCa } }), { status: 404, body: { ok: false, error: "not_found" } });
  }
  assert.deepEqual([db.prepare("SELECT surum FROM editor_proje WHERE id = ?").get(yeni.id).surum, JSON.parse(db.prepare("SELECT json FROM editor_proje WHERE id = ?").get(yeni.id).json).oran], [1, "1:1"]);
  for (const created_at of [5, null, {}]) {
    const r = await call("PUT", `/app/editor/${ilk.id}`, { body: { json: proje(), surum: 1, created_at } });
    assert.deepEqual([r.status, r.body.field], [400, "created_at"], String(created_at));
  }
  // created_at gönderilmezse yalnız surum kilidi (geriye uyum)
  assert.equal((await call("PUT", `/app/editor/${ilk.id}`, { body: { json: proje(), surum: 1 } })).status, 200);
});

test("kapı sırası (index.js): doğrulanmamış e-posta POST/PUT'ta bayrak, tablo ve gövde boyutundan önce 403; GET bayrağa göre 404", async () => {
  const hitFor = s => async (method, path, body) => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body }), s.env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  const EX = { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC };
  const E403 = { status: 403, body: { ok: false, error: "email_unverified" } };
  const kapali = setup({ bayrak: "", extra: EX }), tablosuz = setup({ db: freshDb({ editor: false }), extra: EX });
  for (const s of [kapali, tablosuz]) s.db.prepare("UPDATE users SET email_verified = 0").run();
  const hk = hitFor(kapali), ht = hitFor(tablosuz);
  const govde = JSON.stringify({ ad: "y", json: proje() });
  assert.deepEqual(await hk("POST", "/app/editor", govde), E403, "bayrak kapalı");
  assert.deepEqual(await hk("PUT", "/app/editor/1", JSON.stringify({ json: proje(), surum: 1 })), E403, "bayrak kapalı PUT");
  assert.deepEqual(await ht("POST", "/app/editor", govde), E403, "tablo yok");
  assert.deepEqual(await hk("POST", "/app/editor", JSON.stringify({ ad: "y", json: proje([], { x: "a".repeat(140_000) }) })), E403, "gövde > 128 KB");
  // kapıda olmayanlar platform sırasıyla
  assert.deepEqual(await hk("GET", "/app/editor"), { status: 404, body: { ok: false, error: "not_found" } });
  assert.deepEqual(await hk("POST", "/app/editor/1/sil", "{}"), { status: 404, body: { ok: false, error: "not_found" } });
  assert.deepEqual(await ht("GET", "/app/editor"), { status: 503, body: { ok: false, error: "not_ready" } });
});

// S fazı: Editör herkese görünür, plan kapısı Pro/Enterprise (+ yönetim + bayrakta adı geçen uid). demo/basic → 403 plan_required.
test("S fazı plan kapısı (editor): bayrak \"1\" iken basic/demo 403 plan_required {plan:'pro'}; pro/enterprise/yönetim 200; bayrak \"\" yönetim dışı 404", async () => {
  const durum = async (plan, { bayrak = "1", admin = false, method = "GET", yol = "/app/editor", body } = {}) => {
    const db = freshDb();
    db.prepare("UPDATE users SET plan = ? WHERE id = 1").run(plan);
    if (admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
    const { call } = setup({ db, bayrak });
    const r = await call(method, yol, { body });
    return [r.status, r.body.error, r.body.plan, db];
  };
  const kilit = [403, "plan_required", "pro"];
  assert.deepEqual((await durum("basic")).slice(0, 3), kilit);
  assert.deepEqual((await durum("demo")).slice(0, 3), kilit);
  assert.deepEqual((await durum("basic", { yol: "/app/editor/1" })).slice(0, 3), kilit);
  const [s, e, , db] = await durum("basic", { method: "POST", body: { ad: "X", json: proje() } });
  assert.deepEqual([s, e], [403, "plan_required"]);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM editor_proje").get().n, 0, "kilitli planda proje yazılmaz");
  assert.equal((await durum("pro"))[0], 200);
  assert.equal((await durum("enterprise"))[0], 200);
  assert.equal((await durum("basic", { admin: true }))[0], 200);
  assert.equal((await durum("basic", { bayrak: "1,7" }))[0], 200);
  assert.deepEqual((await durum("pro", { bayrak: "" })).slice(0, 2), [404, "not_found"]);
  assert.deepEqual((await durum("basic", { bayrak: "" })).slice(0, 2), [404, "not_found"]);
  assert.equal((await durum("basic", { bayrak: "", admin: true }))[0], 200);
});

test("S fazı /gen/quota (editor): editor = kullanılabilir mi; bayrak açık + plan uygun değilse editor_kilit:true", async () => {
  const q = async (bayrak, plan, admin = false) => {
    const db = freshDb();
    db.prepare("UPDATE users SET plan = ? WHERE id = 1").run(plan);
    if (admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
    const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "test-salt", TURNSTILE_SECRET: "t", AIVIDEO_F18: F18(bayrak) };
    const body = JSON.stringify({ anon: "11111111-2222-4333-8444-555555555555" });
    const req = new Request("https://forms.test/gen/quota", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(body.length), authorization: `Bearer ${tok("A")}` }, body });
    const res = await generate(req, new URL(req.url), env, APP, { waitUntil() {} }, { fetch: async () => { throw new Error("ağ"); } });
    const j = await res.json();
    return [res.status, j.editor, j.editor_kilit, j.kutuphane, j.kutuphane_kilit];
  };
  assert.deepEqual(await q("1", "basic"), [200, false, true, false, true]);
  assert.deepEqual(await q("1", "demo"), [200, false, true, false, true]);
  assert.deepEqual(await q("1", "pro"), [200, true, undefined, true, undefined]);
  assert.deepEqual(await q("1", "enterprise"), [200, true, undefined, true, undefined]);
  assert.deepEqual(await q("1", "basic", true), [200, true, undefined, true, undefined]);
  assert.deepEqual(await q("", "basic"), [200, false, undefined, false, true]);
});
