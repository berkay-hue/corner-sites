// node --test src/varlik-k4.test.mjs — K4 marka kiti (src/varlik.js GET/PUT /app/marka-kit, POST /app/marka-kit/sil, göç 0051):
// logo sahipliği (başkasının / başka sitenin / yarım / olmayan id 403, video/pdf 400), HEX + 2–5 renk, yazı tipi listesi,
// bayrak kapalı 404, tablo yok 503, e-posta kapısı (PUT), varlık silinince kit logosu NULL (id yeniden kullanılsa bile),
// GET süzgeci, hesap silme + dışa aktarma (tablo yokken de çökmez), tireli bölüm yönlendirmesi.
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
const { KIT_FONTLAR, KIT_ROUTES, ROUTES } = await import("./varlik.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const VARLIK = read("../migrations/0050_marka_varlik.sql") + read("../migrations/0054_varlik_sifre.sql") + read("../migrations/0055_varlik_cop.sql");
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

const ANA = "ab".repeat(32);  // test VARLIK_ANAHTAR (64 hex)
const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const b64u = b => Buffer.from(b).toString("base64url");
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a).n);

// smc: kullanıcı 1 (A), 2 (M); brandcorner.co: 3 (B)
function freshDb({ varlik = true, kit = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (varlik) db.exec(VARLIK);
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
function setup({ db = freshDb(), bayrak = "1", depo = true, extra = {} } = {}) {
  const R2 = depo ? r2() : null;
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: "s", AIVIDEO_F18: F18(bayrak), ...(R2 && { VARLIK: R2, VARLIK_ANAHTAR: ANA }), ...extra };
  const call = async (method, path, { token = tok("A"), body, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const r = await platform(req, new URL(req.url), env, origin, async () => {});
    return { status: r.status, body: await r.json() };
  };
  // Doğrudan satır: hazır varlık (yükleme akışı varlik.test.mjs'te; burada yalnız sahiplik/tür önemli)
  const varlik = (uid, tur = "logo", { site = SMC, durum = "hazir" } = {}) => Number(db.prepare(
    "INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (?, ?, ?, ?, 10, ?, ?)",
  ).run(uid, site, tur, { video: "video/mp4", pdf: "application/pdf" }[tur] || "image/png", `v/${uid}/${Math.random().toString(16).slice(2)}`, durum).lastInsertRowid);
  return { db, env, R2, call, varlik };
}
const kitSatir = (db, uid = 1) => ({ ...db.prepare("SELECT logo_id, logo_koyu_id, renkler, font_baslik, font_govde FROM marka_kit WHERE user_id = ?").get(uid) });
const sifre = (db, uid, pw) => { const salt = Buffer.alloc(16, 5); db.prepare("UPDATE users SET pass = ? WHERE id = ?").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`, uid); };

test("yönlendirme: tireli bölüm appKey'de; mevcut anahtarlar aynı; kit uçları K1 ROUTES sayısını değiştirmez", () => {
  assert.equal(appKey("PUT", "/app/marka-kit"), "PUT marka-kit");
  assert.equal(appKey("POST", "/app/marka-kit/sil/"), "POST marka-kit/sil");
  assert.equal(appKey("GET", "/app/marka-kit"), "GET marka-kit");
  assert.equal(appKey("POST", "/app/cms/3/run"), "POST cms/:id/run");
  assert.equal(appKey("POST", "/app/admin/4/ses-ek"), "POST admin/:id/ses-ek");
  assert.equal(appKey("POST", "/app/varlik/7/sil"), "POST varlik/:id/sil");
  for (const p of ["/app/-kit", "/app/marka-", "/app/marka--kit", "/app/Marka-kit"]) assert.equal(appKey("GET", p), null, p);
  assert.deepEqual(Object.keys(KIT_ROUTES).sort(), ["GET marka-kit", "POST marka-kit/sil", "PUT marka-kit"]);
  assert.equal(Object.keys(ROUTES).length, 9);
  assert.deepEqual(KIT_FONTLAR, ["sans", "serif"]);
});

test("kit: yokken null; PUT tam yazım (HEX büyük harfe), GET aynısını verir; ikinci PUT gelmeyen alanı null yapar; sil", async () => {
  const { db, call, varlik } = setup();
  const g0 = await call("GET", "/app/marka-kit");
  assert.deepEqual(g0, { status: 200, body: { ok: true, kit: null, fontlar: ["sans", "serif"] } });
  const logo = varlik(1, "logo"), koyu = varlik(1, "gorsel");
  const body = { logo_id: logo, logo_koyu_id: koyu, renkler: ["#ff8800", "#0A0B0C", "#abcdef"], font_baslik: "serif", font_govde: "sans" };
  const p = await call("PUT", "/app/marka-kit", { body });
  assert.equal(p.status, 200, JSON.stringify(p.body));
  const beklenen = { logo_id: logo, logo_koyu_id: koyu, renkler: ["#FF8800", "#0A0B0C", "#ABCDEF"], font_baslik: "serif", font_govde: "sans" };
  const { updated_at, ...pk } = p.body.kit;
  assert.deepEqual(pk, beklenen);
  assert.match(updated_at, /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/);
  assert.deepEqual(p.body.fontlar, ["sans", "serif"]);
  const g = await call("GET", "/app/marka-kit");
  assert.deepEqual(g.body, { ok: true, kit: { ...beklenen, updated_at }, fontlar: ["sans", "serif"] });
  assert.equal(kitSatir(db).renkler, '["#FF8800","#0A0B0C","#ABCDEF"]');
  // başka kullanıcı kendi (boş) kitini görür
  assert.equal((await call("GET", "/app/marka-kit", { token: tok("M") })).body.kit, null);
  // tam yazım: yalnız renk gönderilirse logolar ve yazı tipleri null
  const p2 = await call("PUT", "/app/marka-kit", { body: { renkler: ["#000000", "#FFFFFF"] } });
  assert.equal(p2.status, 200);
  assert.deepEqual((await call("GET", "/app/marka-kit")).body.kit && { ...(await call("GET", "/app/marka-kit")).body.kit, updated_at: 0 },
    { logo_id: null, logo_koyu_id: null, renkler: ["#000000", "#FFFFFF"], font_baslik: null, font_govde: null, updated_at: 0 });
  // renksiz kit (yalnız logo) ve boş gövde geçerli
  assert.deepEqual((await call("PUT", "/app/marka-kit", { body: { logo_id: logo, renkler: [] } })).body.kit.renkler, []);
  assert.equal((await call("PUT", "/app/marka-kit", { body: {} })).status, 200);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_kit"), 1);
  // silme: kit gider, GET null (istemci eski davranışa döner); ikinci silme false
  assert.deepEqual((await call("POST", "/app/marka-kit/sil", { body: {} })).body, { ok: true, silindi: true });
  assert.equal((await call("GET", "/app/marka-kit")).body.kit, null);
  assert.deepEqual((await call("POST", "/app/marka-kit/sil", { body: {} })).body, { ok: true, silindi: false });
});

test("HEX ve alan doğrulaması: 2–5 renk, #RRGGBB; logo id pozitif tamsayı; yazı tipi listeden; 400'de satır yazılmaz", async () => {
  const { db, call, varlik } = setup();
  const logo = varlik(1, "logo");
  const kotu = [
    [{ renkler: ["#FF0000"] }, "renkler"],
    [{ renkler: ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666"] }, "renkler"],
    [{ renkler: ["#FFF", "#000000"] }, "renkler"],
    [{ renkler: ["red", "#000000"] }, "renkler"],
    [{ renkler: ["#GGGGGG", "#000000"] }, "renkler"],
    [{ renkler: ["#0000000", "#000000"] }, "renkler"],
    [{ renkler: ["000000", "#000000"] }, "renkler"],
    [{ renkler: [" #000000", "#000000"] }, "renkler"],
    [{ renkler: ["#000000\n", "#000000"] }, "renkler"],
    [{ renkler: [0xff0000, "#000000"] }, "renkler"],
    [{ renkler: "#FF0000,#000000" }, "renkler"],
    [{ renkler: { 0: "#FF0000", 1: "#000000" } }, "renkler"],
    [{ logo_id: String(logo) }, "logo_id"],
    [{ logo_id: 0 }, "logo_id"],
    [{ logo_id: -1 }, "logo_id"],
    [{ logo_id: 1.5 }, "logo_id"],
    [{ logo_id: 2 ** 60 }, "logo_id"],
    [{ logo_koyu_id: [logo] }, "logo_koyu_id"],
    [{ logo_koyu_id: true }, "logo_koyu_id"],
    [{ font_baslik: "Arial" }, "font_baslik"],
    [{ font_baslik: "SANS" }, "font_baslik"],
    [{ font_govde: 1 }, "font_govde"],
    [{ font_govde: ["sans"] }, "font_govde"],
  ];
  for (const [body, field] of kotu) {
    const r = await call("PUT", "/app/marka-kit", { body });
    assert.deepEqual([r.status, r.body], [400, { ok: false, error: "bad_input", field }], JSON.stringify(body));
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_kit"), 0);
  // sınırlar: 2 ve 5 renk, null alanlar geçerli
  assert.equal((await call("PUT", "/app/marka-kit", { body: { renkler: ["#000000", "#ffffff"] } })).status, 200);
  const bes = ["#111111", "#222222", "#333333", "#444444", "#aBcDeF"];
  assert.deepEqual((await call("PUT", "/app/marka-kit", { body: { renkler: bes, logo_id: null, font_baslik: null } })).body.kit.renkler,
    [...bes.slice(0, 4), "#ABCDEF"]);
  // bozuk gövde
  assert.equal((await call("PUT", "/app/marka-kit", { body: [1] })).status, 400);
});

test("sahiplik: başkasının, başka sitenin, yarım yüklenmiş ya da olmayan logo id'si 403 varlik; video/pdf 400 varlik_tur; kit yazılmaz", async () => {
  const { db, call, varlik } = setup();
  const benim = varlik(1, "logo");
  const onun = varlik(2, "logo");
  const baskaSite = varlik(1, "logo", { site: "brandcorner.co" });
  const yarim = varlik(1, "logo", { durum: "yukleniyor" });
  const video = varlik(1, "video"), pdf = varlik(1, "pdf");
  for (const [body, field] of [[{ logo_id: onun }, "logo_id"], [{ logo_koyu_id: onun }, "logo_koyu_id"], [{ logo_id: benim, logo_koyu_id: onun }, "logo_koyu_id"],
    [{ logo_id: baskaSite }, "logo_id"], [{ logo_id: yarim }, "logo_id"], [{ logo_id: 99999 }, "logo_id"]]) {
    const r = await call("PUT", "/app/marka-kit", { body: { ...body, renkler: ["#000000", "#FFFFFF"] } });
    assert.deepEqual([r.status, r.body], [403, { ok: false, error: "varlik", field }], JSON.stringify(body));
  }
  for (const [body, field] of [[{ logo_id: video }, "logo_id"], [{ logo_koyu_id: pdf }, "logo_koyu_id"]]) {
    const r = await call("PUT", "/app/marka-kit", { body });
    assert.deepEqual([r.status, r.body], [400, { ok: false, error: "varlik_tur", field }], JSON.stringify(body));
  }
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_kit"), 0);
  // M kendi logosunu kullanabilir; A'nın kitine dokunmaz
  assert.equal((await call("PUT", "/app/marka-kit", { token: tok("M"), body: { logo_id: onun } })).status, 200);
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: benim, logo_koyu_id: benim } })).status, 200);
  assert.deepEqual([kitSatir(db, 1).logo_id, kitSatir(db, 2).logo_id], [benim, onun]);
  // başka site (uç listesi yok) 404, oturumsuz 401
  assert.equal((await call("GET", "/app/marka-kit", { token: tok("B"), origin: "https://brandcorner.co" })).status, 404);
  assert.equal((await call("PUT", "/app/marka-kit", { token: tok("B"), origin: "https://brandcorner.co", body: {} })).status, 404);
  assert.equal((await call("GET", "/app/marka-kit", { token: null })).status, 401);
});

test("varlık kalıcı silinince: kitteki logo NULL olur (id yeniden kullanılsa bile başkasının dosyası görünmez); GET süzgeci de düşürür", async () => {
  const { db, R2, call, varlik } = setup();
  const a = varlik(1, "gorsel"), b = varlik(1, "logo");
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: b, logo_koyu_id: b, renkler: ["#123456", "#654321"], font_baslik: "sans" } })).status, 200);
  assert.equal((await call("PUT", "/app/marka-kit", { token: tok("M"), body: { renkler: ["#000000", "#FFFFFF"] } })).status, 200);
  // en büyük id (b) kalıcı silinir → kitte iki alan NULL, renk/yazı tipi kalır (çöpe atma kiti NULL'lamaz: varlik-cop.test.mjs)
  const s = await call("POST", `/app/varlik/${b}/kalici-sil`, { body: {} });
  assert.deepEqual(s.body, { ok: true, id: b, silindi: true, kalici: true });
  assert.deepEqual(kitSatir(db), { logo_id: null, logo_koyu_id: null, renkler: '["#123456","#654321"]', font_baslik: "sans", font_govde: null });
  assert.ok(R2.dels.length);
  // AUTOINCREMENT yok: M'nin yeni varlığı aynı id'yi alır; A'nın kiti ona işaret etmez
  const yeni = varlik(2, "logo");
  assert.equal(yeni, b);
  const g = (await call("GET", "/app/marka-kit")).body.kit;
  assert.deepEqual([g.logo_id, g.logo_koyu_id, g.renkler, g.font_baslik], [null, null, ["#123456", "#654321"], "sans"]);
  // yalnız eşleşen alan NULL olur
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: a, logo_koyu_id: varlik(1, "logo") } })).status, 200);
  const koyu = kitSatir(db).logo_koyu_id;
  assert.equal((await call("POST", `/app/varlik/${a}/kalici-sil`, { body: {} })).status, 200);
  assert.deepEqual([kitSatir(db).logo_id, kitSatir(db).logo_koyu_id], [null, koyu]);
  // GET süzgeci: satır başka yoldan giderse / hazır değilse / türü değişirse (kit satırı eski id'yi tutsa da) null döner
  db.prepare("UPDATE marka_kit SET logo_id = ? WHERE user_id = 1").run(koyu);
  db.prepare("UPDATE marka_varlik SET durum = 'yukleniyor' WHERE id = ?").run(koyu);
  assert.deepEqual([(await call("GET", "/app/marka-kit")).body.kit.logo_id, (await call("GET", "/app/marka-kit")).body.kit.logo_koyu_id], [null, null]);
  db.prepare("UPDATE marka_varlik SET durum = 'hazir', tur = 'video' WHERE id = ?").run(koyu);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, null);
  db.prepare("UPDATE marka_varlik SET tur = 'logo', user_id = 2 WHERE id = ?").run(koyu);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, null);
  db.prepare("UPDATE marka_varlik SET user_id = 1 WHERE id = ?").run(koyu);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, koyu);
  db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(koyu);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit.logo_id, null);
  // bozuk renkler sütunu GET'i çökertmez
  db.prepare("UPDATE marka_kit SET renkler = 'bozuk' WHERE user_id = 1").run();
  assert.deepEqual((await call("GET", "/app/marka-kit")).body.kit.renkler, []);
  // M'nin kiti etkilenmedi
  assert.deepEqual(JSON.parse(kitSatir(db, 2).renkler), ["#000000", "#FFFFFF"]);
});

test("göç 0051 yokken: kit uçları 503 not_ready; varlık silme yine çalışır; bayrak kapalıysa önce 404", async () => {
  const s = setup({ db: freshDb({ kit: false }) });
  for (const [m, p, body] of [["GET", "/app/marka-kit"], ["PUT", "/app/marka-kit", { renkler: ["#000000", "#FFFFFF"] }], ["POST", "/app/marka-kit/sil", {}]]) {
    const r = await s.call(m, p, { body });
    assert.deepEqual([r.status, r.body], [503, { ok: false, error: "not_ready" }], `${m} ${p}`);
  }
  // logo doğrulaması geçse de yazımda tablo yok → 503
  const v = s.varlik(1, "logo");
  assert.deepEqual((await s.call("PUT", "/app/marka-kit", { body: { logo_id: v } })).body, { ok: false, error: "not_ready" });
  assert.deepEqual((await s.call("POST", `/app/varlik/${v}/sil`, { body: {} })).body, { ok: true, id: v, silindi: true, cop: true, kalan_gun: 30, budanan: 0,
    kota: { adet: 0, adet_max: 250, bayt: 0, bayt_max: 500_000_000, gun: 0, gun_max: 60 } });
  assert.deepEqual((await s.call("POST", `/app/varlik/${v}/kalici-sil`, { body: {} })).body, { ok: true, id: v, silindi: true, kalici: true });
  const v2 = s.varlik(1, "logo");
  assert.equal((await s.call("POST", `/app/varlik/${v2}/sil`, { body: {} })).status, 200);
  assert.deepEqual((await s.call("POST", "/app/varlik/cop-bosalt", { body: {} })).body, { ok: true, silinen: 1, kalan: false });
  // ikisi de yok
  const s2 = setup({ db: freshDb({ kit: false, varlik: false }) });
  assert.equal((await s2.call("PUT", "/app/marka-kit", { body: { logo_id: 1 } })).status, 503);
  assert.equal((await s2.call("GET", "/app/marka-kit")).status, 503);
  // bağlama yok → 503; bayrak kapalı → 404 (tablo/bağlama yoksa da)
  assert.deepEqual((await setup({ depo: false }).call("GET", "/app/marka-kit")).body, { ok: false, error: "not_ready" });
  assert.equal((await setup({ db: freshDb({ kit: false }), bayrak: "" }).call("GET", "/app/marka-kit")).status, 404);
});

test("bayrak: kutuphane kapalıyken (\"\" yalnız yönetim) her kit ucu 404 ve yazılmaz; \"2\" listedeki, yönetim hesabı açık", async () => {
  const kapali = setup({ bayrak: "" });
  for (const [m, p, body] of [["GET", "/app/marka-kit"], ["PUT", "/app/marka-kit", { renkler: ["#000000", "#FFFFFF"] }], ["POST", "/app/marka-kit/sil", {}]]) {
    const r = await kapali.call(m, p, { body });
    assert.deepEqual([r.status, r.body.error], [404, "not_found"], `${m} ${p}`);
  }
  assert.equal(n(kapali.db, "SELECT COUNT(*) AS n FROM marka_kit"), 0);
  kapali.db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  assert.equal((await kapali.call("PUT", "/app/marka-kit", { body: { renkler: ["#000000", "#FFFFFF"] } })).status, 200, "yönetim hesabı");
  assert.equal((await kapali.call("GET", "/app/marka-kit", { token: tok("M") })).status, 404);
  const liste = setup({ bayrak: "2" });
  assert.deepEqual([(await liste.call("GET", "/app/marka-kit")).status, (await liste.call("GET", "/app/marka-kit", { token: tok("M") })).status], [404, 200]);
  assert.equal((await setup({ extra: { AIVIDEO_F18: "{bozuk" } }).call("GET", "/app/marka-kit")).status, 404);
});

test("e-posta kapısı (index.js): doğrulanmamış oturumda PUT 403 email_unverified; GET ve silme serbest", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC } });
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const hit = async (method, path, body) => {
    const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
    const res = await worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body }), s.env, { waitUntil() {} });
    return { status: res.status, body: await res.json() };
  };
  const p = await hit("PUT", "/app/marka-kit", JSON.stringify({ renkler: ["#000000", "#FFFFFF"] }));
  assert.deepEqual([p.status, p.body], [403, { ok: false, error: "email_unverified" }]);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM marka_kit"), 0);
  assert.deepEqual((await hit("GET", "/app/marka-kit")).body, { ok: true, kit: null, fontlar: ["sans", "serif"] });
  assert.equal((await hit("POST", "/app/marka-kit/sil", "{}")).status, 200, "silme kapıda değil");
  s.db.prepare("UPDATE users SET email_verified = 1 WHERE id = 1").run();
  const ok = await hit("PUT", "/app/marka-kit", JSON.stringify({ renkler: ["#000000", "#FFFFFF"] }));
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  // CORS ön isteği PUT'a izin verir
  const o = await worker.fetch(new Request("https://forms.test/app/marka-kit", { method: "OPTIONS", headers: { origin: APP } }), s.env, { waitUntil() {} });
  assert.match(o.headers.get("access-control-allow-methods"), /PUT/);
});

test("hesap: dışa aktarma marka_kit'i içerir (yalnız kendi); hesap silme kiti siler, başkasınınki kalır; tablo yokken ikisi de çökmez", async () => {
  const { db, call, varlik } = setup();
  const logo = varlik(1, "logo");
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: logo, renkler: ["#112233", "#445566"], font_govde: "serif" } })).status, 200);
  assert.equal((await call("PUT", "/app/marka-kit", { token: tok("M"), body: { renkler: ["#000000", "#FFFFFF"] } })).status, 200);
  const e = await call("GET", "/app/export");
  assert.equal(e.status, 200);
  assert.equal(e.body.marka_kit.length, 1);
  const { updated_at, ...k } = e.body.marka_kit[0];
  assert.deepEqual(k, { site: SMC, logo_id: logo, logo_koyu_id: null, renkler: '["#112233","#445566"]', font_baslik: null, font_govde: "serif" });
  assert.ok(updated_at);
  sifre(db, 1, "parola-12345");
  const r = await call("POST", "/app/account/delete", { body: { password: "parola-12345" } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_kit WHERE user_id = 1"), 0);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_kit WHERE user_id = 2"), 1);
  // göç 0051 yokken: dışa aktarma boş dizi, hesap silme 200
  const s0 = setup({ db: freshDb({ kit: false }) });
  assert.deepEqual((await s0.call("GET", "/app/export")).body.marka_kit, []);
  sifre(s0.db, 1, "parola-12345");
  assert.equal((await s0.call("POST", "/app/account/delete", { body: { password: "parola-12345" } })).status, 200);
  assert.equal(n(s0.db, "SELECT COUNT(*) AS n FROM users WHERE id = 1"), 0);
});

// Yarış kancası: varlikSahipTurler sorgusu (json_each) döndükten SONRA bir kez çalışır (denetim ile yazım arası)
function denetimSonra(env, kanca) {
  const orig = env.DB.prepare;
  const sar = st => ({ ...st, bind: (...a) => sar(st.bind(...a)), all: async () => { const r = await st.all(); const k = kanca; kanca = null; k?.(); return r; } });
  env.DB = { ...env.DB, prepare: sql => (/json_each/.test(sql) ? sar(orig(sql)) : orig(sql)) };
}

test("yarış: PUT denetimi ile yazımı arasında logo silinirse kit yazılmaz (403 varlik); mevcut kit değişmez; id yeniden kullanılsa da kitte görünmez", async () => {
  const { db, env, call, varlik } = setup();
  const eski = varlik(1, "gorsel"), logo = varlik(1, "logo");
  // kit yokken: denetim geçer, yazımdan önce logo (en büyük id) silinir → satır açılmaz
  denetimSonra(env, () => db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(logo));
  const r = await call("PUT", "/app/marka-kit", { body: { logo_id: logo, renkler: ["#000000", "#FFFFFF"] } });
  assert.deepEqual([r.status, r.body], [403, { ok: false, error: "varlik", field: "logo_id" }]);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_kit"), 0);
  // aynı kullanıcının sonraki hazır logosu aynı id'yi alır; kit ona işaret etmez (kit hiç yazılmadı)
  assert.equal(varlik(1, "logo"), logo);
  assert.equal((await call("GET", "/app/marka-kit")).body.kit, null);
  // kit varken: koyu logo yarışta silinir → eski kit aynen kalır, hata alanı logo_koyu_id
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: eski, renkler: ["#111111", "#222222"] } })).status, 200);
  const once = kitSatir(db);
  const koyu = varlik(1, "logo");
  denetimSonra(env, () => db.prepare("DELETE FROM marka_varlik WHERE id = ?").run(koyu));
  const r2 = await call("PUT", "/app/marka-kit", { body: { logo_id: eski, logo_koyu_id: koyu, renkler: ["#333333", "#444444"] } });
  assert.deepEqual([r2.status, r2.body], [403, { ok: false, error: "varlik", field: "logo_koyu_id" }]);
  assert.deepEqual(kitSatir(db), once);
  // yarışta tür değişirse (gorsel → video) yazım yine reddedilir
  denetimSonra(env, () => db.prepare("UPDATE marka_varlik SET tur = 'video' WHERE id = ?").run(eski));
  const r3 = await call("PUT", "/app/marka-kit", { body: { logo_id: eski } });
  assert.deepEqual([r3.status, r3.body], [400, { ok: false, error: "varlik_tur", field: "logo_id" }]);
  assert.deepEqual(kitSatir(db), once);
});

test("varlık kalıcı silme: kit NULL'lama satır silmeyle aynı batch'te ve R2'den önce; R2 silmesi hata verse de kit silinmiş id'yi tutmaz", async () => {
  const { db, R2, call, varlik } = setup();
  const logo = varlik(1, "logo");
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: logo, logo_koyu_id: logo } })).status, 200);
  R2.delete = async () => { throw new Error("r2 kapalı"); };
  const r = await call("POST", `/app/varlik/${logo}/kalici-sil`, { body: {} });
  assert.equal(r.status, 500);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ?", logo), 0);
  assert.deepEqual([kitSatir(db).logo_id, kitSatir(db).logo_koyu_id], [null, null]);
  // aynı id'yi alan yeni logo kitte görünmez
  assert.equal(varlik(1, "logo"), logo);
  assert.equal(kitSatir(db).logo_id, null);
  assert.deepEqual([(await call("GET", "/app/marka-kit")).body.kit.logo_id], [null]);
  // başkasının / olmayan id'yi silme denemesi 404 ve kendi kitine dokunmaz
  const benim = varlik(1, "gorsel"), onun = varlik(2, "logo");
  assert.equal((await call("PUT", "/app/marka-kit", { body: { logo_id: benim } })).status, 200);
  assert.equal((await call("POST", `/app/varlik/${onun}/sil`, { body: {} })).status, 404);
  assert.equal((await call("POST", `/app/varlik/${onun}/kalici-sil`, { body: {} })).status, 404);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM marka_varlik WHERE id = ? AND silindi_at IS NULL", onun), 1);
  assert.equal(kitSatir(db).logo_id, benim);
});

test("kapı sırası: 0051 (ya da 0050) yokken PUT gövde/sahiplik denetiminden ÖNCE 503 not_ready", async () => {
  const s = setup({ db: freshDb({ kit: false }) });
  const onun = s.varlik(2, "logo"), video = s.varlik(1, "video");
  // (JSON dizi gövde platform.js gövde okumasında 400 json alır: uçtan önceki ortak adım, değişmedi)
  for (const body of [{ renkler: ["#FFF"] }, { logo_id: "x" }, { font_baslik: "Arial" }, { logo_id: onun }, { logo_id: video }, { logo_id: 99999 }]) {
    const r = await s.call("PUT", "/app/marka-kit", { body });
    assert.deepEqual([r.status, r.body], [503, { ok: false, error: "not_ready" }], JSON.stringify(body));
  }
  const s2 = setup({ db: freshDb({ kit: false, varlik: false }) });
  assert.deepEqual((await s2.call("PUT", "/app/marka-kit", { body: { renkler: ["bozuk"] } })).body, { ok: false, error: "not_ready" });
  // tablolar varken aynı gövdeler eski kodlarını alır (bayrak/bağlama sırası değişmedi)
  const s3 = setup();
  assert.equal((await s3.call("PUT", "/app/marka-kit", { body: { renkler: ["#FFF"] } })).status, 400);
  assert.equal((await setup({ bayrak: "", db: freshDb({ kit: false }) }).call("PUT", "/app/marka-kit", { body: { renkler: ["#FFF"] } })).status, 404);
  assert.equal((await setup({ depo: false, db: freshDb({ kit: false }) }).call("PUT", "/app/marka-kit", { body: { renkler: ["#FFF"] } })).body.error, "not_ready");
});
