// node --test src/editor-e4.test.mjs — E4 editör (sunucu): "AI ile düzelt" (POST /app/editor/:id/ai kip "revize", src/editor-ai.js),
// kilitlerin sunucuda korunması (editorRevizeTemizle: değiştirilen / silinen / kopyalanan kilitli öğe aynen, kilitli klibin kaynağı
// değişmez, kilitsiz öğe değişir, yeni id "ai<n>", kilitli kopya kilitsiz id ile de atılır, geçişler sonra_i sıralı), id doğrulaması
// (biçim / tekrar 400 id; kilitli klip/metin ≥ 0.3 sn + sıralı aralık 400), çıktı bütçesi (413 cok_buyuk, kredi düşmeden), kredi (5 düşer,
// LLM hatasında ve ai_bos'ta iade; edai sayacı yalnız faturasız hatada iade; 402, 409 surum, ortak edai sayacı + USD tavanı
// editor_revize), kurgu kipi aynen; geçmiş (göç 0053 editor_surum: PUT eski hâli yazar, 60 sn içinde birleştirir, en yeni 10,
// başkasınınki 404, silme geçmişi + geri bildirimi siler, göç yokken PUT çalışır + uçlar 503 migration_pending, GET/POST gecmis),
// geri bildirim (POST /app/editor/:id/geri, editor_geri, günlük 20), e-posta kapısı (geri kapıda, gecmis serbest). LLM fetch sahte.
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
const YASAK = async () => { throw new Error("gerçek ağ çağrısı yasak"); };
globalThis.fetch = YASAK;

const { platform, appKey } = await import("./platform.js");
const { EDITOR_ROUTES, EDITOR_GECMIS, EDITOR_GECMIS_ARALIK_SN, editorGovde } = await import("./editor.js");
const AI = await import("./editor-ai.js");
const { EDITOR_AI_ROUTES, EDITOR_REVIZE_KREDI, EDITOR_REVIZE_OZELLIK, EDITOR_REVIZE_SISTEM_BLOK, EDITOR_AI_ISTEM_SURUM, editorRevizeGirdi, editorRevizeTemizle,
  EDITOR_REVIZE_TOK_TAHMIN, editorRevizeTahmin } = AI;
const { EDITOR_E4_ROUTES, EDITOR_GERI_GUN } = await import("./editor-gecmis.js");
const { routeAllowed, APP_ROUTES } = await import("./sites.js");
const { genDay } = await import("./generate.js");
const worker = (await import("./index.js")).default;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const GOC0 = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0023_email_verify", "0025_user_disable",
  "0036_llm_usage", "0050_marka_varlik", "0054_varlik_sifre", "0055_varlik_cop", "0052_editor_proje"];
const GOC = [...GOC0, "0053_editor_gecmis"];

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

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const hash = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);
const n = (db, sql, ...a) => Number(db.prepare(sql).get(...a)?.n ?? 0);
const AY = genDay().slice(0, 7);

// smc: kullanıcı 1 (A, pro), 2 (M, pro)
function freshDb(goc = GOC) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of goc) db.exec(read(`../migrations/${m}.sql`));
  const u = email => Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, ?, 'brand', 'x')").run(SMC, email, email.split("@")[0]).lastInsertRowid);
  const s = (t, uid) => db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(t), uid);
  s(tok("A"), u("a@ornek.test"));
  s(tok("M"), u("m@ornek.test"));
  db.exec("UPDATE users SET plan = 'pro', email_verified = 1");
  return db;
}
const F18 = k => JSON.stringify({ kutuphane: "1", editor: k });

function sahteLlm(yanit) {
  const istekler = [];
  globalThis.fetch = async (url, init) => {
    if (String(url) !== "https://api.anthropic.com/v1/messages") throw new Error("beklenmeyen ağ: " + url);
    istekler.push(JSON.parse(init.body));
    const y = typeof yanit === "function" ? yanit(istekler.length) : yanit;
    if (y instanceof Response) return y;
    return new Response(JSON.stringify(y), { headers: { "content-type": "application/json" } });
  };
  return istekler;
}
const mesaj = (obj, o = {}) => ({ id: "msg_t", model: "claude-sonnet-5-5", stop_reason: "end_turn", usage: { input_tokens: 1500, output_tokens: 400 },
  content: [{ type: "text", text: JSON.stringify(obj) }], ...o });

function setup({ db = freshDb(), bayrak = "1", extra = {} } = {}) {
  const env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1", GEN_SALT: "s", AIVIDEO_F18: F18(bayrak), ANTHROPIC_API_KEY: "k", GEN_MODEL: "claude-sonnet-5-5", ...extra };
  const call = async (method, path, { token = tok("A"), body, raw, origin = APP } = {}) => {
    const headers = { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json" };
    if (token) headers.authorization = `Bearer ${token}`;
    const req = new Request(`https://forms.test${path}`, { method, headers, body: raw ?? (body === undefined ? undefined : JSON.stringify(body)) });
    const bekleyen = [];
    const r = await platform(req, new URL(req.url), env, origin, async () => {}, { waitUntil: p => bekleyen.push(p) });
    await Promise.all(bekleyen);
    return { status: r.status, body: await r.json() };
  };
  const varlik = (uid, tur = "video") => Number(db.prepare(
    "INSERT INTO marka_varlik (user_id, site, tur, mime, boyut, anahtar, durum) VALUES (?, ?, ?, ?, 10, ?, 'hazir')",
  ).run(uid, SMC, tur, { video: "video/mp4", pdf: "application/pdf" }[tur] || "image/png", `v/${uid}/${Math.random().toString(16).slice(2)}`).lastInsertRowid);
  const proje = (uid = 1) => Number(db.prepare("INSERT INTO editor_proje (user_id, site, ad, json) VALUES (?, ?, 'Kurgu', '{\"surum\":1,\"oran\":\"9:16\",\"klipler\":[]}')").run(uid, SMC).lastInsertRowid);
  return { db, env, call, varlik, proje };
}
const ay = (db, uid = 1) => n(db, "SELECT n FROM gen_month WHERE month = ? AND user_id = ? AND kind = 'vg'", AY, uid);
const gun = db => n(db, "SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'edai'");

// Revize gövdesi: 3 ham klip (20 sn); kurgu: k0 (kilitli), k1, k2 (kilitli); m0 (kilitli), m1; g0 (kilitli, 0→1), g1 (1→2)
const kaynaklar = ids => ids.map((id, i) => ({ kaynak: `varlik:${id}`, sure: 20, en: 1080, boy: 1920, not: `Klip ${i + 1}`, sessiz: [], sahne: [] }));
const rKurgu = ids => ({
  klipler: [
    { id: "k0", kaynak: `varlik:${ids[0]}`, araliklar: [[0, 4]], kilit: true },
    { id: "k1", kaynak: `varlik:${ids[1]}`, araliklar: [[2, 8]] },
    { id: "k2", kaynak: `varlik:${ids[2]}`, araliklar: [[1, 3], [5, 7]], kilit: true },
  ],
  metinler: [
    { id: "m0", t_bas: 0, t_bit: 2, metin: "Merhaba  dünya", kilit: true },
    { id: "m1", t_bas: 2, t_bit: 5, metin: "Yeni ürün" },
  ],
  gecisler: [{ id: "g0", sonra_i: 0, tur: "soluk", kilit: true }, { id: "g1", sonra_i: 1, tur: "kes" }],
  baslik: "Kurgu",
});
const rgovde = (ids, o = {}) => ({
  kip: "revize", surum: 1, istek: "Ortadaki klibi kısalt, sona çağrı metni ekle",
  klipler: kaynaklar(ids), kurgu: rKurgu(ids), ...o,
});
const rg = (o = {}) => editorRevizeGirdi(rgovde([1, 2, 3], o));
const kl = (k, i) => ({ ...k, ...i });

// ---- yönlendirme ----
test("yönlendirme: appKey, E4 uç tablosu, izin listesi, gövde sınırı, sabitler; E1a/E3 tabloları değişmedi", async () => {
  assert.equal(appKey("GET", "/app/editor/7/gecmis"), "GET editor/:id/gecmis");
  assert.equal(appKey("POST", "/app/editor/7/gecmis"), "POST editor/:id/gecmis");
  assert.equal(appKey("POST", "/app/editor/7/geri"), "POST editor/:id/geri");
  assert.deepEqual(Object.keys(EDITOR_E4_ROUTES), ["GET editor/:id/gecmis", "POST editor/:id/gecmis", "POST editor/:id/geri"]);
  assert.deepEqual(Object.keys(EDITOR_AI_ROUTES), ["POST editor/:id/ai"]);
  assert.equal(Object.keys(EDITOR_ROUTES).length, 5);
  for (const r of ["GET /app/editor/:id/gecmis", "POST /app/editor/:id/gecmis", "POST /app/editor/:id/geri"]) {
    assert.ok(APP_ROUTES.includes(r), r);
    assert.equal(routeAllowed(SMC, r), true, r);
  }
  assert.equal(editorGovde("/app/editor/7/gecmis"), false); // küçük gövde: MAX_BODY
  assert.equal(EDITOR_REVIZE_KREDI, 5);
  assert.equal(EDITOR_REVIZE_OZELLIK, "editor_revize");
  assert.equal(EDITOR_GECMIS, 10);
  assert.equal(EDITOR_GERI_GUN, 20);
  assert.deepEqual(EDITOR_AI_ISTEM_SURUM, { kurgu: 1, revize: 1 });
  const { TAVAN_OZELLIK, tavanOzellikSql } = await import("./llm-usage.js");
  assert.ok(TAVAN_OZELLIK.includes(EDITOR_REVIZE_OZELLIK));
  assert.ok(tavanOzellikSql("l").includes("'editor_revize'"));
});

// ---- temizleyici (saf): kilitler ----
test("kilit: LLM'in değiştirdiği kilitli klip/metin/geçiş girdideki hâliyle aynen geri konur; kilitli klibin kaynağı değişmez", () => {
  const g = rg();
  const r = editorRevizeTemizle({
    klipler: [
      { id: "k0", kaynak: "varlik:2", araliklar: [[0, 19]] }, // kilitli: kaynak + aralık değişmiş
      { id: "k1", kaynak: "varlik:2", araliklar: [[3, 5]] },  // kilitsiz: değişir
      { id: "k2", kaynak: "varlik:2", araliklar: [[0, 1]] },
    ],
    metinler: [{ id: "m0", t_bas: 5, t_bit: 6, metin: "Değişti" }, { id: "m1", t_bas: 1, t_bit: 3, metin: "Yeni ürün burada" }],
    gecisler: [{ id: "g0", sonra_i: 0, tur: "kes" }, { id: "g1", sonra_i: 1, tur: "kaydir" }],
    baslik: "Kurgu 2", muzik_onerisi: { ruh_hali: "sakin", tempo: "yavas" },
  }, g);
  const ku = g.kurgu;
  assert.deepEqual(r.kurgu.klipler, [ku.klipler[0], { id: "k1", kaynak: "varlik:2", araliklar: [[3, 5]] }, ku.klipler[2]]);
  assert.deepEqual(r.kurgu.klipler[0], { id: "k0", kaynak: "varlik:1", araliklar: [[0, 4]], kilit: true });
  assert.deepEqual(r.kurgu.metinler, [{ id: "m0", t_bas: 0, t_bit: 2, metin: "Merhaba  dünya", kilit: true }, { id: "m1", t_bas: 1, t_bit: 3, metin: "Yeni ürün burada" }]);
  assert.deepEqual(r.kurgu.gecisler, [{ id: "g0", sonra_i: 0, tur: "soluk", kilit: true }, { id: "g1", sonra_i: 1, tur: "kaydir" }]);
  assert.equal(r.kurgu.baslik, "Kurgu 2");
  assert.deepEqual(r.kurgu.muzik_onerisi, { ruh_hali: "sakin", tempo: "yavas" });
  assert.equal(r.kurgu.toplam_sn, 4 + 2 + 4);
  assert.deepEqual(r.uyari, []);
});

test("kilit: LLM'in sildiği kilitli öğeler girdideki konumlarına geri konur", () => {
  const g = rg();
  const r = editorRevizeTemizle({
    klipler: [{ id: "k1", kaynak: "varlik:2", araliklar: [[2, 6]] }, { id: "x", kaynak: "varlik:3", araliklar: [[10, 12]] }],
    metinler: [{ id: "m1", t_bas: 2, t_bit: 4, metin: "Yeni ürün" }],
    gecisler: [],
    baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" },
  }, g);
  // konum 0 kilitli k0, konum 1 k1, konum 2 kilitli k2, sonra yeni klip
  assert.deepEqual(r.kurgu.klipler.map(k => k.id), ["k0", "k1", "k2", "ai1"]);
  assert.deepEqual(r.kurgu.klipler[3], { id: "ai1", kaynak: "varlik:3", araliklar: [[10, 12]] });
  assert.deepEqual(r.kurgu.metinler.map(m => m.id), ["m0", "m1"]);
  assert.deepEqual(r.kurgu.metinler[0], g.kurgu.metinler[0]);
  assert.deepEqual(r.kurgu.gecisler, [g.kurgu.gecisler[0]]); // kilitsiz g1 silindi, kilitli g0 geri
});

test("kilit: yeni id ile kopyalanan kilitli öğe atılır; aynı ham klipten farklı aralık yeni klip sayılır", () => {
  const g = rg();
  const r = editorRevizeTemizle({
    klipler: [
      { id: "k0", kaynak: "varlik:1", araliklar: [[0, 4]] },
      { id: "kopya", kaynak: "varlik:1", araliklar: [[0, 4]] },   // k0 kopyası → atılır
      { id: "k1", kaynak: "varlik:2", araliklar: [[2, 8]] },
      { id: "k2", kaynak: "varlik:3", araliklar: [[1, 3], [5, 7]] },
      { kaynak: "varlik:3", araliklar: [[5, 7], [1, 3]] },          // k2 kopyası (sırası farklı, temizlikten sonra aynı) → atılır
      { id: "yeni", kaynak: "varlik:1", araliklar: [[10, 14]] },    // aynı ham, farklı aralık → yeni
    ],
    metinler: [
      { id: "m0", t_bas: 0, t_bit: 2, metin: "Merhaba  dünya" },
      { id: "m9", t_bas: 6, t_bit: 8, metin: "Merhaba dünya" },     // kilitli metnin kopyası (düzleştirilince aynı) → atılır
      { id: "m1", t_bas: 2, t_bit: 5, metin: "Hemen dene" },
    ],
    gecisler: [{ id: "g0", sonra_i: 0, tur: "soluk" }, { id: "gx", sonra_i: 0, tur: "kaydir" }, { id: "g1", sonra_i: 2, tur: "kes" }],
    baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" },
  }, g);
  assert.deepEqual(r.kurgu.klipler.map(k => [k.id, k.kaynak]), [["k0", "varlik:1"], ["k1", "varlik:2"], ["k2", "varlik:3"], ["ai1", "varlik:1"]]);
  assert.deepEqual(r.kurgu.metinler.map(m => m.id), ["m0", "m1"]);
  // gx kilitli g0'ın noktasında → atılır; g1 modelin 2. sırası (k1) → son sıra 1
  assert.deepEqual(r.kurgu.gecisler, [g.kurgu.gecisler[0], { id: "g1", sonra_i: 1, tur: "kes" }]);
});

test("id: yeni öğe 'ai<n>' (girdide kullanılan atlanır), aynı id ikinci kez yeni öğe; eşleme tür içinde", () => {
  const g = editorRevizeGirdi(rgovde([1, 2, 3], {
    kurgu: { ...rKurgu([1, 2, 3]), metinler: [{ id: "ai1", t_bas: 0, t_bit: 2, metin: "Merhaba", kilit: true }] },
  }));
  const r = editorRevizeTemizle({
    klipler: [
      { id: "k0", kaynak: "varlik:1", araliklar: [[0, 4]] },
      { id: "k1", kaynak: "varlik:2", araliklar: [[2, 4]] },
      { id: "k1", kaynak: "varlik:2", araliklar: [[9, 12]] }, // ikinci k1 → yeni
      { id: "k2", kaynak: "varlik:3", araliklar: [[1, 3], [5, 7]] },
      { id: "m1", kaynak: "varlik:3", araliklar: [[15, 18]] }, // klip dizisinde bilinmeyen id → yeni
    ],
    metinler: [{ id: "k1", t_bas: 0, t_bit: 1, metin: "Kısa" }], // metinde klip id'si → yeni
    gecisler: [],
    baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" },
  }, g);
  assert.deepEqual(r.kurgu.klipler.map(k => k.id), ["k0", "k1", "k2", "ai2", "ai3"]);
  assert.deepEqual(r.kurgu.metinler.map(m => m.id), ["ai1", "ai4"]);
  const tum = [...r.kurgu.klipler, ...r.kurgu.metinler, ...r.kurgu.gecisler].map(x => x.id);
  assert.equal(new Set(tum).size, tum.length);
});

test("kilit: kilitli öğenin kopyası var olan kilitsiz id ile de atılır; girdide zaten aynı olan kilitsiz öğe kalır", () => {
  const g = rg();
  const ayni = { gecisler: [], baslik: "Kurgu 2", muzik_onerisi: { ruh_hali: "", tempo: "orta" } };
  // k1 (kilitsiz) k0'ın kopyası olarak, m1 (kilitsiz) m0'ın metniyle döndü → ikisi de atılır
  const r = editorRevizeTemizle({
    ...ayni,
    klipler: [{ id: "k0", kaynak: "varlik:1", araliklar: [[0, 4]] }, { id: "k1", kaynak: "varlik:1", araliklar: [[0, 4]] }, { id: "k2", kaynak: "varlik:3", araliklar: [[1, 3], [5, 7]] },
      { id: "x", kaynak: "varlik:2", araliklar: [[10, 12]] }],
    metinler: [{ id: "m1", t_bas: 5, t_bit: 7, metin: "Merhaba dünya" }],
  }, g);
  assert.deepEqual(r.kurgu.klipler.map(k => k.id), ["k0", "ai1", "k2"]); // k1 atıldı; yeni klip boş kilitsiz konuma
  assert.deepEqual(r.kurgu.metinler, [g.kurgu.metinler[0]]);
  // girdide k1 zaten k0 ile aynı, m1 zaten m0 ile aynı metin → modelin dokunmadığı kilitsiz öğe kalır
  const ku = rKurgu([1, 2, 3]);
  const g2 = editorRevizeGirdi(rgovde([1, 2, 3], { kurgu: { ...ku,
    klipler: [ku.klipler[0], { id: "k1", kaynak: "varlik:1", araliklar: [[0, 4]] }, ku.klipler[2]],
    metinler: [ku.metinler[0], { id: "m1", t_bas: 4, t_bit: 6, metin: "Merhaba dünya" }] } }));
  const r2 = editorRevizeTemizle({
    ...ayni,
    klipler: [{ id: "k0", kaynak: "varlik:1", araliklar: [[0, 4]] }, { id: "k1", kaynak: "varlik:1", araliklar: [[0, 4]] }, { id: "k2", kaynak: "varlik:3", araliklar: [[1, 3], [5, 7]] }],
    metinler: [{ id: "m0", t_bas: 0, t_bit: 2, metin: "Merhaba dünya" }, { id: "m1", t_bas: 4, t_bit: 6, metin: "Merhaba dünya" }],
  }, g2);
  assert.deepEqual(r2.kurgu.klipler.map(k => k.id), ["k0", "k1", "k2"]);
  assert.deepEqual(r2.kurgu.metinler.map(m => m.id), ["m0", "m1"]);
  // yeni id ile gelen kopya yine atılır
  const r3 = editorRevizeTemizle({ ...ayni, klipler: [...ku.klipler.map(({ kilit, ...k }) => k), { id: "yeni", kaynak: "varlik:3", araliklar: [[1, 3], [5, 7]] }] }, g2);
  assert.deepEqual(r3.kurgu.klipler.map(k => k.id), ["k0", "k1", "k2"]);
});

test("geçiş: dizi sonra_i'ye göre sıralı (girdide önde duran kilitli geçiş sonra_i 1, kilitsiz 0)", () => {
  const ku = rKurgu([1, 2, 3]);
  const g = editorRevizeGirdi(rgovde([1, 2, 3], { kurgu: { ...ku,
    gecisler: [{ id: "g0", sonra_i: 1, tur: "soluk", kilit: true }, { id: "g1", sonra_i: 0, tur: "kes" }] } }));
  const r = editorRevizeTemizle({
    klipler: ku.klipler.map(({ kilit, ...k }) => k),
    metinler: [{ id: "m1", t_bas: 2, t_bit: 5, metin: "Yeni ürün" }],
    gecisler: [{ id: "g1", sonra_i: 0, tur: "kaydir" }],
    baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" },
  }, g);
  assert.deepEqual(r.kurgu.gecisler, [{ id: "g1", sonra_i: 0, tur: "kaydir" }, g.kurgu.gecisler[0]]);
  assert.deepEqual(r.kurgu.gecisler.map(x => x.sonra_i), [0, 1]);
});

test("süre: kilitsiz metin yeni toplama kıstırılır; toplamın dışına düşen kilitli metin kalır + uyari kilit_sure_disi", () => {
  const g = editorRevizeGirdi(rgovde([1, 2, 3], {
    kurgu: { ...rKurgu([1, 2, 3]), metinler: [{ id: "m0", t_bas: 12, t_bit: 15, metin: "Son söz", kilit: true }, { id: "m1", t_bas: 2, t_bit: 5, metin: "Yeni ürün" }] },
  }));
  // toplam: 4 (k0) + 1 (k1) + 4 (k2) = 9
  const r = editorRevizeTemizle({
    klipler: [{ id: "k1", kaynak: "varlik:2", araliklar: [[2, 3]] }],
    metinler: [{ id: "m1", t_bas: 6, t_bit: 30, metin: "Yeni ürün" }, { id: "x", t_bas: 8.8, t_bit: 30, metin: "çok kısa" }],
    gecisler: [], baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" },
  }, g);
  assert.equal(r.kurgu.toplam_sn, 9);
  assert.deepEqual(r.kurgu.metinler, [g.kurgu.metinler[0], { id: "m1", t_bas: 6, t_bit: 9, metin: "Yeni ürün" }]);
  assert.deepEqual(r.uyari, ["kilit_sure_disi"]);
});

test("boş: klip kalmadı / kilitsiz adayların hiçbiri geçmedi / girdiyle aynı → null", () => {
  const bos = editorRevizeGirdi(rgovde([1, 2, 3], { kurgu: { klipler: [], metinler: [], gecisler: [] } }));
  const izB = {};
  assert.equal(editorRevizeTemizle({ klipler: [{ kaynak: "varlik:9", araliklar: [] }] }, bos, izB), null);
  assert.equal(izB.neden, "klip_kalmadi");
  const g = rg();
  // tek aday kullanılamaz (aralık yok): kalan 0
  const izA = {};
  assert.equal(editorRevizeTemizle({ klipler: [{ id: "k1", kaynak: "varlik:9", araliklar: [] }] }, g, izA), null);
  assert.equal(izA.neden, "adaylar_gecmedi");
  // 25.12 onarım: id'si tanınan klibin tanınmayan kaynağı o klibin kaynağına döner (ayrı sayılır: iz.on_id_geri)
  const izI = {};
  const onarim = editorRevizeTemizle({ klipler: [{ id: "k1", kaynak: "varlik:9", araliklar: [[0, 3]] }] }, g, izI);
  assert.deepEqual(onarim.kurgu.klipler.find(k => k.id === "k1"), { id: "k1", kaynak: "varlik:2", araliklar: [[0, 3]] });
  assert.equal(izI.on_id_geri, 1);
  assert.equal(izI.on_id, 0);
  // modelin çıktısı girdiyle aynı (metin boşluğu düzleştirilmiş olsa da)
  const ayni = { ...rKurgu([1, 2, 3]), muzik_onerisi: { ruh_hali: "", tempo: "orta" } };
  assert.equal(editorRevizeTemizle(ayni, g), null);
  assert.equal(editorRevizeTemizle(null, g), null);
  assert.equal(editorRevizeTemizle("[]", g), null);
  // boş diziler = kilitsizlerin hepsini sil: geçerli düzeltme, yalnız kilitliler kalır
  const sil = editorRevizeTemizle({ klipler: [], metinler: [], gecisler: [] }, g);
  assert.deepEqual(sil.kurgu.klipler.map(k => k.id), ["k0", "k2"]);
  assert.deepEqual(sil.kurgu.metinler.map(m => m.id), ["m0"]);
  // uydurma sayı kilitsiz metinde atılır, kullanıcının isteğindeki sayı geçer
  const g2 = rg({ istek: "Sona %30 indirim yaz" });
  const r = editorRevizeTemizle({ ...ayni, metinler: [...ayni.metinler, { t_bas: 5, t_bit: 8, metin: "%30 indirim" }, { t_bas: 5, t_bit: 8, metin: "%90 indirim" }] }, g2);
  assert.deepEqual(r.kurgu.metinler.map(m => m.metin), ["Merhaba  dünya", "Yeni ürün", "%30 indirim"]);
});

test("girdi: id biçimi / tekrarı 400 id; sınırlar; kaynak istekte olmalı; kilit boolean", () => {
  const atar = (o, kod, field) => assert.throws(() => rg(o), e => e.code === kod && e.extra?.field === field, field);
  const ku = rKurgu([1, 2, 3]);
  atar({ kurgu: { ...ku, metinler: [{ ...ku.metinler[0], id: "k1" }] } }, "id", "kurgu.metinler.0.id");
  atar({ kurgu: { ...ku, klipler: [ku.klipler[0], kl(ku.klipler[1], { id: "k0" }), ku.klipler[2]] } }, "id", "kurgu.klipler.1.id");
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { id: "a b" }), ku.klipler[1], ku.klipler[2]] } }, "id", "kurgu.klipler.0.id");
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { id: "x".repeat(25) }), ku.klipler[1], ku.klipler[2]] } }, "id", "kurgu.klipler.0.id");
  atar({ kurgu: { ...ku, gecisler: [{ sonra_i: 0, tur: "kes" }] } }, "id", "kurgu.gecisler.0.id");
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { kaynak: "varlik:99" }), ku.klipler[1], ku.klipler[2]] } }, "bad_input", "kurgu.klipler.0.kaynak");
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { kilit: "evet" }), ku.klipler[1], ku.klipler[2]] } }, "bad_input", "kurgu.klipler.0.kilit");
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { araliklar: [[0, 25]] }), ku.klipler[1], ku.klipler[2]] } }, "bad_input", "kurgu.klipler.0.araliklar");
  atar({ kurgu: { ...ku, gecisler: [{ id: "g", sonra_i: 2, tur: "kes" }] } }, "bad_input", "kurgu.gecisler.0.sonra_i");
  atar({ istek: "" }, "bad_input", "istek");
  atar({ istek: "x".repeat(301) }, "bad_input", "istek");
  const cok = (adet, f) => Array.from({ length: adet }, (_, i) => f(i));
  atar({ kurgu: { ...ku, klipler: cok(41, i => ({ id: `c${i}`, kaynak: "varlik:1", araliklar: [[0, 1]] })) } }, "bad_input", "kurgu.klipler");
  atar({ kurgu: { ...ku, metinler: cok(31, i => ({ id: `t${i}`, t_bas: 0, t_bit: 1, metin: "a" })) } }, "bad_input", "kurgu.metinler");
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { araliklar: cok(21, i => [i * 0.5, i * 0.5 + 0.2]) })] } }, "bad_input", "kurgu.klipler.0.araliklar");
  // kilitli öğe temizleyiciden geçmediği için girdide sıkı: aralık ≥ 0.3 sn, zaman sırasıyla, çakışmaz; kilitli metin ≥ 0.3 sn
  atar({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { araliklar: [[0, 0.2]] }), ku.klipler[1], ku.klipler[2]] } }, "bad_input", "kurgu.klipler.0.araliklar");
  atar({ kurgu: { ...ku, klipler: [ku.klipler[0], ku.klipler[1], kl(ku.klipler[2], { araliklar: [[5, 7], [1, 3]] })] } }, "bad_input", "kurgu.klipler.2.araliklar");
  atar({ kurgu: { ...ku, klipler: [ku.klipler[0], ku.klipler[1], kl(ku.klipler[2], { araliklar: [[1, 6], [5, 7]] })] } }, "bad_input", "kurgu.klipler.2.araliklar");
  atar({ kurgu: { ...ku, metinler: [kl(ku.metinler[0], { t_bit: 0.2 }), ku.metinler[1]] } }, "bad_input", "kurgu.metinler.0.t_bit");
  // kilitsiz öğede aynı değerler girdide geçer (LLM çıktısında temizlenir); 0.3 sn sınırda geçer
  assert.deepEqual(rg({ kurgu: { ...ku, klipler: [ku.klipler[0], kl(ku.klipler[1], { araliklar: [[0, 0.2]] }), ku.klipler[2]] } }).kurgu.klipler[1].araliklar, [[0, 0.2]]);
  assert.equal(rg({ kurgu: { ...ku, metinler: [ku.metinler[0], kl(ku.metinler[1], { t_bit: 2.1 })] } }).kurgu.metinler[1].t_bit, 2.1);
  assert.deepEqual(rg({ kurgu: { ...ku, klipler: [kl(ku.klipler[0], { araliklar: [[0, 0.3], [0.3, 0.6]] }), ku.klipler[1], ku.klipler[2]] } }).kurgu.klipler[0].araliklar, [[0, 0.3], [0.3, 0.6]]);
  assert.equal(rg({ kurgu: { ...ku, metinler: [kl(ku.metinler[0], { t_bas: 0.1, t_bit: 0.4 }), ku.metinler[1]] } }).kurgu.metinler[0].t_bit, 0.4);
  // hedef_sn revize'de isteğe bağlı; 40 klip + 20 aralık sınırda geçer
  assert.equal(rg({ not: { amac: "x" } }).not.hedef_sn, null);
  assert.equal(rg({ kurgu: { klipler: cok(40, i => ({ id: `c${i}`, kaynak: "varlik:1", araliklar: cok(20, j => [j * 0.5, j * 0.5 + 0.2]) })) } }).kurgu.klipler.length, 40);
});

// ---- uç: revize ----
const ciktiR = ids => ({
  klipler: [
    { id: "k0", kaynak: `varlik:${ids[1]}`, araliklar: [[0, 19]] },
    { id: "k1", kaynak: `varlik:${ids[1]}`, araliklar: [[2, 5]] },
    { id: "k2", kaynak: `varlik:${ids[2]}`, araliklar: [[1, 3], [5, 7]] },
  ],
  metinler: [{ id: "m1", t_bas: 2, t_bit: 4, metin: "Hemen dene" }],
  gecisler: [{ id: "g0", sonra_i: 0, tur: "kes" }, { id: "g1", sonra_i: 1, tur: "kaydir" }],
  baslik: "Kurgu", muzik_onerisi: { ruh_hali: "", tempo: "orta" },
});

test("revize uç: 200 → kurgu (kilitler aynen) + kredi { dusen 5 }; ortak edai sayacı; llm_usage editor_revize; istem kilit işaretli; proje yazılmaz", async () => {
  const s = setup();
  const ids = [s.varlik(1), s.varlik(1), s.varlik(1, "gorsel")], pid = s.proje();
  const istekler = sahteLlm(mesaj(ciktiR(ids)));
  const r = await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.kredi, { dusen: 5, bakiye: 55 }); // pro 12 vg × 5; 1 vg
  const ku = rKurgu(ids);
  assert.deepEqual(r.body.kurgu.klipler, [ku.klipler[0], { id: "k1", kaynak: `varlik:${ids[1]}`, araliklar: [[2, 5]] }, ku.klipler[2]]);
  assert.deepEqual(r.body.kurgu.metinler, [ku.metinler[0], { id: "m1", t_bas: 2, t_bit: 4, metin: "Hemen dene" }]);
  assert.deepEqual(r.body.kurgu.gecisler, [ku.gecisler[0], { id: "g1", sonra_i: 1, tur: "kaydir" }]);
  assert.equal(r.body.uyari, undefined);
  assert.equal(istekler.length, 1);
  const q = istekler[0];
  assert.deepEqual(q.system, JSON.parse(JSON.stringify(EDITOR_REVIZE_SISTEM_BLOK)));
  assert.equal(q.max_tokens, 6000);
  const c = q.messages[0].content;
  assert.ok(c.includes("<veri>") && c.includes('"kilit":true') && c.includes("Ortadaki klibi kısalt"));
  assert.deepEqual(Object.keys(q.output_config.format.schema.properties.klipler.items.properties), ["id", "kaynak", "araliklar"]);
  assert.equal(ay(s.db), 1);
  assert.equal(gun(s.db), 1);
  const u = s.db.prepare("SELECT feature, n, n_fail FROM llm_usage").all().map(x => ({ ...x }));
  assert.deepEqual(u, [{ feature: "editor_revize", n: 1, n_fail: 0 }]);
  assert.equal(n(s.db, "SELECT surum AS n FROM editor_proje WHERE id = ?", pid), 1);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_surum"), 0);
  // kurgu kipi aynı uçta aynen çalışır (10 kredi), sayaç ortak
  sahteLlm(mesaj({ klipler: [{ kaynak: `varlik:${ids[0]}`, araliklar: [[0, 5]] }], metinler: [], gecisler: [], baslik: "", muzik_onerisi: { ruh_hali: "", tempo: "orta" } }));
  const k = await s.call("POST", `/app/editor/${pid}/ai`, { body: { kip: "kurgu", surum: 1, not: { amac: "x", hedef_sn: 15 }, klipler: kaynaklar(ids) } });
  assert.equal(k.status, 200, JSON.stringify(k.body));
  assert.deepEqual(k.body.kredi, { dusen: 10, bakiye: 45 });
  assert.deepEqual(k.body.kurgu.klipler, [{ kaynak: `varlik:${ids[0]}`, araliklar: [[0, 5]] }]);
  assert.equal(gun(s.db), 2);
  globalThis.fetch = YASAK;
});

test("revize uç: toplam dışına düşen kilitli metin → uyari ['kilit_sure_disi']", async () => {
  const s = setup();
  const ids = [s.varlik(1), s.varlik(1), s.varlik(1)], pid = s.proje();
  const ku = { ...rKurgu(ids), metinler: [{ id: "m0", t_bas: 12, t_bit: 15, metin: "Son söz", kilit: true }] };
  sahteLlm(mesaj({ ...ciktiR(ids), metinler: [] }));
  const r = await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids, { kurgu: ku }) });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.kurgu.metinler, ku.metinler);
  assert.deepEqual(r.body.uyari, ["kilit_sure_disi"]);
  globalThis.fetch = YASAK;
});

test("revize uç: tekrar eden id 400 id (kredi düşmez, LLM çağrılmaz); 409 surum; başkasının projesi 404; bilinmeyen kip 400", async () => {
  const s = setup();
  const ids = [s.varlik(1), s.varlik(1), s.varlik(1)], pid = s.proje(), mpid = s.proje(2);
  const istekler = sahteLlm(mesaj(ciktiR(ids)));
  const ku = rKurgu(ids);
  const ai = (body, p = pid) => s.call("POST", `/app/editor/${p}/ai`, { body });
  assert.deepEqual(await ai(rgovde(ids, { kurgu: { ...ku, gecisler: [{ ...ku.gecisler[0], id: "k1" }] } })),
    { status: 400, body: { ok: false, error: "id", field: "kurgu.gecisler.0.id" } });
  assert.deepEqual(await ai(rgovde(ids), mpid), { status: 404, body: { ok: false, error: "not_found" } });
  s.db.prepare("UPDATE editor_proje SET surum = 3 WHERE id = ?").run(pid);
  assert.deepEqual(await ai(rgovde(ids)), { status: 409, body: { ok: false, error: "surum", surum: 3 } });
  assert.deepEqual(await ai(rgovde(ids, { kip: "Revize", surum: 3 })), { status: 400, body: { ok: false, error: "kip" } });
  assert.deepEqual(await ai(rgovde(ids, { kip: "__proto__", surum: 3 })), { status: 400, body: { ok: false, error: "kip" } });
  assert.equal(istekler.length, 0);
  assert.equal(ay(s.db), 0);
  assert.equal(gun(s.db), 0);
  globalThis.fetch = YASAK;
});

test("revize kredi: LLM hatasında kredi iade (n_fail editor_revize), edai yalnız faturasız hatada iade; ai_bos'ta kredi iade; yetersiz 402 { gerekli: 5 }", async () => {
  const s = setup();
  const ids = [s.varlik(1), s.varlik(1), s.varlik(1)], pid = s.proje();
  // 529 faturasız: kredi + sayaç iade; max_tokens faturalı: kredi iade, sayaç kalır (kesik yanıtla USD tavanını bedava doldurma yok)
  for (const [y, st, err, gn] of [[new Response("{}", { status: 529 }), 503, "llm_busy", 0], [mesaj({}, { stop_reason: "max_tokens" }), 502, "llm_fail", 1]]) {
    sahteLlm(y);
    const r = await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) });
    assert.deepEqual([r.status, r.body.error], [st, err]);
    assert.equal(ay(s.db), 0, err);
    assert.equal(gun(s.db), gn, err);
  }
  assert.equal(n(s.db, "SELECT COALESCE(SUM(n_fail), 0) AS n FROM llm_usage WHERE feature = 'editor_revize'"), 1);
  // model kurguyu aynen döndürdü → ai_bos + iade
  sahteLlm(mesaj({ ...rKurgu(ids), muzik_onerisi: { ruh_hali: "", tempo: "orta" } }));
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) }), { status: 502, body: { ok: false, error: "ai_bos", neden: "degismedi" } });
  // tek kilitsiz aday kullanılamaz (aralık yok) → ai_bos + iade
  sahteLlm(mesaj({ klipler: [{ id: "k1", kaynak: "varlik:424242", araliklar: [] }], metinler: [], gecisler: [], baslik: "", muzik_onerisi: { ruh_hali: "", tempo: "orta" } }));
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) }), { status: 502, body: { ok: false, error: "ai_bos", neden: "adaylar_gecmedi" } });
  assert.equal(ay(s.db), 0);
  assert.equal(gun(s.db), 3); // max_tokens + 2 ai_bos sayaçta
  assert.equal(n(s.db, "SELECT n FROM llm_usage WHERE feature = 'editor_revize'"), 3); // max_tokens (faturalı) + 2 ai_bos
  // 12 vg'nin 12'si dolu → 402
  s.db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 1, 'vg', 12) ON CONFLICT (month, user_id, kind) DO UPDATE SET n = 12").run(AY);
  const ist = sahteLlm(mesaj(ciktiR(ids)));
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) }), { status: 402, body: { ok: false, error: "kredi", gerekli: 5, bakiye: 0 } });
  assert.equal(ist.length, 0);
  // 11 dolu → 5 kredilik revize sığar (kurgu 10 sığmazdı)
  s.db.prepare("UPDATE gen_month SET n = 11 WHERE user_id = 1").run();
  const r = await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) });
  assert.deepEqual([r.status, r.body.kredi], [200, { dusen: 5, bakiye: 0 }]);
  globalThis.fetch = YASAK;
});

test("revize bütçe: tahmini çıktı > EDITOR_REVIZE_TOK_TAHMIN → 413 cok_buyuk { tahmin, max } (LLM yok, kredi/sayaç düşmez); olağan kurgu sığar", async () => {
  const s = setup();
  const ids = [s.varlik(1), s.varlik(1), s.varlik(1)], pid = s.proje();
  const istekler = sahteLlm(mesaj(ciktiR(ids)));
  const cok = (adet, f) => Array.from({ length: adet }, (_, i) => f(i));
  const uzun = rKurgu(ids);
  const kaynakUzun = ids.map((id, i) => ({ ...kaynaklar(ids)[i], sure: 60 }));
  // 40 klip × 20 aralık (girdi sınırları içinde) çıktı bütçesini aşar
  const buyuk = { ...uzun, klipler: cok(40, i => ({ id: `c${i}`, kaynak: `varlik:${ids[i % 3]}`, araliklar: cok(20, j => [j * 2.5 + 0.13, j * 2.5 + 1.87]) })), gecisler: [] };
  const gb = rgovde(ids, { klipler: kaynakUzun, kurgu: buyuk });
  const tahmin = editorRevizeTahmin(editorRevizeGirdi(gb));
  assert.ok(tahmin > EDITOR_REVIZE_TOK_TAHMIN, String(tahmin));
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/ai`, { body: gb }), { status: 413, body: { ok: false, error: "cok_buyuk", tahmin, max: EDITOR_REVIZE_TOK_TAHMIN } });
  assert.equal(istekler.length, 0);
  assert.equal(ay(s.db), 0);
  assert.equal(gun(s.db), 0);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM llm_usage"), 0);
  // olağan büyük kurgu: 40 klip × 2 aralık, 30 metin × 60 Türkçe karakter, 39 geçiş → sığar ve uç çalışır
  const olagan = { klipler: cok(40, i => ({ id: `c${i}`, kaynak: `varlik:${ids[i % 3]}`, araliklar: [[0.13, 1.87], [2.38, 4.12]], ...(i % 2 && { kilit: true }) })),
    metinler: cok(30, i => ({ id: `t${i}`, t_bas: i * 1.25, t_bit: i * 1.25 + 1.5, metin: "ğ".repeat(60) })),
    gecisler: cok(39, i => ({ id: `g${i}`, sonra_i: i, tur: "soluk" })), baslik: "Başlık" };
  const go = rgovde(ids, { klipler: kaynakUzun, kurgu: olagan });
  assert.ok(editorRevizeTahmin(editorRevizeGirdi(go)) <= EDITOR_REVIZE_TOK_TAHMIN);
  const r = await s.call("POST", `/app/editor/${pid}/ai`, { body: go });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(istekler.length, 1);
  globalThis.fetch = YASAK;
});

test("revize kapı: günlük USD tavanı editor_revize harcamasını sayar; ortak edai günlük sınırı 429", async () => {
  const istekler = sahteLlm(mesaj({}));
  const s = setup();
  const ids = [s.varlik(1), s.varlik(1), s.varlik(1)], pid = s.proje(), day = genDay();
  s.db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, updated_at) VALUES ('claude-sonnet-5-5', '2026-01-01', 0, 10, 0, 0, 0, 0)").run();
  s.db.prepare("INSERT OR REPLACE INTO llm_ayar (anahtar, deger, updated_at) VALUES ('gunluk_usd_tavan', '1', 0)").run();
  s.db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_out) VALUES (?, 2, ?, 'editor_revize', 'claude-sonnet-5-5', 1, 95000)").run(day, SMC);
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) }), { status: 429, body: { ok: false, error: "daily_usd_cap" } });
  s.db.prepare("DELETE FROM llm_usage").run();
  s.db.prepare("INSERT INTO gen_usage (day, key, kind, n) SELECT ?, key, 'edai', 20 FROM (SELECT 'x' AS key)").run(day);
  const { keyOf } = await import("./generate.js");
  s.db.prepare("UPDATE gen_usage SET key = ? WHERE kind = 'edai'").run(await keyOf(s.env, day, "edai", 1));
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/ai`, { body: rgovde(ids) }), { status: 429, body: { ok: false, error: "daily_limit", max: 20 } });
  assert.equal(istekler.length, 0);
  assert.equal(ay(s.db), 0);
  globalThis.fetch = YASAK;
});

// ---- geçmiş ----
const pj = i => ({ surum: 1, oran: "9:16", klipler: [], adim: i });
test("geçmiş: başarılı PUT eski hâli yazar; 11. PUT en eskiyi düşürür; GET en yeni önce; POST gecmis json döner; 409'da yazılmaz", async () => {
  const s = setup();
  const pid = s.proje();
  const put = (surum, i) => s.call("PUT", `/app/editor/${pid}`, { body: { json: pj(i), surum } });
  const r1 = await put(1, 1);
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  let rows = s.db.prepare("SELECT proje_id, user_id, surum, json, boyut FROM editor_surum").all().map(x => ({ ...x }));
  const ilk = '{"surum":1,"oran":"9:16","klipler":[]}';
  assert.deepEqual(rows, [{ proje_id: pid, user_id: 1, surum: 1, json: ilk, boyut: ilk.length }]);
  // eski sürümle PUT → 409, geçmişe yazılmaz
  assert.deepEqual((await put(1, 99)).body, { ok: false, error: "surum", surum: 2 });
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_surum"), 1);
  // her PUT öncesi geçmişi 1 saat geri al: aralık (EDITOR_GECMIS_ARALIK_SN) dolmuş, her PUT yazar
  const yaslandir = () => s.db.prepare("UPDATE editor_surum SET created_at = datetime(created_at, '-1 hour')").run();
  for (let sv = 2; sv <= 11; sv++) { yaslandir(); assert.equal((await put(sv, sv)).status, 200); }
  rows = s.db.prepare("SELECT surum FROM editor_surum ORDER BY surum").all().map(x => x.surum);
  assert.deepEqual(rows, [2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); // 11 PUT: en eski (surum 1) düştü
  const g = await s.call("GET", `/app/editor/${pid}/gecmis`);
  assert.equal(g.status, 200);
  assert.deepEqual(g.body.gecmis.map(x => x.surum), [11, 10, 9, 8, 7, 6, 5, 4, 3, 2]);
  assert.deepEqual(Object.keys(g.body.gecmis[0]).sort(), ["boyut", "created_at", "surum"]);
  assert.equal(g.body.gecmis[0].boyut, JSON.stringify(pj(10)).length);
  const o = await s.call("POST", `/app/editor/${pid}/gecmis`, { body: { surum: 5 } });
  assert.equal(o.status, 200);
  assert.deepEqual(o.body.json, pj(4));
  assert.equal(o.body.surum, 5);
  assert.equal(typeof o.body.created_at, "string");
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/gecmis`, { body: { surum: 1 } }), { status: 404, body: { ok: false, error: "surum_yok" } });
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/gecmis`, { body: { surum: "5" } }), { status: 400, body: { ok: false, error: "bad_input", field: "surum" } });
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/gecmis`, { body: {} }), { status: 400, body: { ok: false, error: "bad_input", field: "surum" } });
  // geri yükleme projeye yazmaz
  assert.equal(n(s.db, "SELECT surum AS n FROM editor_proje WHERE id = ?", pid), 12);
});

test("geçmiş: 60 sn içindeki sık PUT'lar tek satır (otomatik kayıt 10 satırı doldurmaz); aralık dolunca yine yazar; proje başına ayrı", async () => {
  assert.equal(EDITOR_GECMIS_ARALIK_SN, 60);
  const s = setup();
  const pid = s.proje(), p2 = s.proje();
  const put = (surum, i, p = pid) => s.call("PUT", `/app/editor/${p}`, { body: { json: pj(i), surum } });
  for (let sv = 1; sv <= 5; sv++) assert.equal((await put(sv, sv)).status, 200);
  assert.deepEqual(s.db.prepare("SELECT surum FROM editor_surum WHERE proje_id = ?").all(pid).map(x => x.surum), [1]);
  assert.equal(n(s.db, "SELECT surum AS n FROM editor_proje WHERE id = ?", pid), 6); // proje her PUT'ta yazıldı
  // başka proje kendi aralığında: ilk PUT yazar
  assert.equal((await put(1, 1, p2)).status, 200);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_surum WHERE proje_id = ?", p2), 1);
  // son satır 61 sn önce → sıradaki PUT o anki eski hâli (surum 6) yazar; 59 sn önce → yazmaz
  s.db.prepare("UPDATE editor_surum SET created_at = datetime('now', '-59 seconds') WHERE proje_id = ?").run(pid);
  assert.equal((await put(6, 6)).status, 200);
  assert.deepEqual(s.db.prepare("SELECT surum FROM editor_surum WHERE proje_id = ? ORDER BY surum").all(pid).map(x => x.surum), [1]);
  s.db.prepare("UPDATE editor_surum SET created_at = datetime('now', '-61 seconds') WHERE proje_id = ?").run(pid);
  assert.equal((await put(7, 7)).status, 200);
  const son = s.db.prepare("SELECT surum, json FROM editor_surum WHERE proje_id = ? ORDER BY surum").all(pid).map(x => ({ ...x }));
  assert.deepEqual(son.map(x => x.surum), [1, 7]);
  assert.deepEqual(JSON.parse(son[1].json), pj(6));
});

test("sil: editor_geri satırları da silinir; yeniden kullanılan id'de geri bildirim sayacı sıfırdan başlar; başkasınınki kalır", async () => {
  const s = setup();
  const pid = s.proje(), mpid = s.proje(2);
  const geri = (p = pid, token = tok("A")) => s.call("POST", `/app/editor/${p}/geri`, { body: { kip: "revize", puan: 1 }, token });
  for (let i = 0; i < EDITOR_GERI_GUN; i++) assert.equal((await geri()).status, 200);
  assert.equal((await geri()).status, 429);
  assert.equal((await geri(mpid, tok("M"))).status, 200);
  assert.deepEqual((await s.call("POST", `/app/editor/${pid}/sil`)).body, { ok: true, id: pid, silindi: true });
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_geri WHERE proje_id = ?", pid), 0);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_geri WHERE proje_id = ?", mpid), 1);
  // AUTOINCREMENT yok: aynı id yeni projeye verilebilir → eski geri bildirim / sayaç taşınmaz
  s.db.prepare("INSERT INTO editor_proje (id, user_id, site, ad, json) VALUES (?, 1, ?, 'Yeni', '{}')").run(pid, SMC);
  assert.equal((await geri()).status, 200);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_geri WHERE proje_id = ?", pid), 1);
});

test("geçmiş: başkasının projesi 404 (GET/POST), başkasının geçmişi görünmez; sil yalnız o projenin geçmişini siler", async () => {
  const s = setup();
  const pid = s.proje(), mpid = s.proje(2);
  await s.call("PUT", `/app/editor/${pid}`, { body: { json: pj(1), surum: 1 } });
  await s.call("PUT", `/app/editor/${mpid}`, { token: tok("M"), body: { json: pj(1), surum: 1 } });
  const nf = { status: 404, body: { ok: false, error: "not_found" } };
  assert.deepEqual(await s.call("GET", `/app/editor/${mpid}/gecmis`), nf);
  assert.deepEqual(await s.call("POST", `/app/editor/${mpid}/gecmis`, { body: { surum: 1 } }), nf);
  assert.deepEqual(await s.call("GET", `/app/editor/99999/gecmis`), nf);
  assert.deepEqual(await s.call("GET", `/app/editor/0/gecmis`), nf);
  // başkasının silme isteği 404 ve geçmişe dokunmaz
  assert.deepEqual(await s.call("POST", `/app/editor/${mpid}/sil`), nf);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_surum WHERE proje_id = ?", mpid), 1);
  assert.deepEqual((await s.call("POST", `/app/editor/${pid}/sil`)).body, { ok: true, id: pid, silindi: true });
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_surum WHERE proje_id = ?", pid), 0);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_surum WHERE proje_id = ?", mpid), 1);
  assert.deepEqual(await s.call("GET", `/app/editor/${pid}/gecmis`), nf);
});

test("geçmiş: göç 0053 yokken PUT ve sil çalışır (günlüğe migration_pending); gecmis/geri uçları 503 migration_pending", async t => {
  const loglar = [];
  t.mock.method(console, "log", (...a) => loglar.push(a.join(" ")));
  const s = setup({ db: freshDb(GOC0) });
  const pid = s.proje();
  const r = await s.call("PUT", `/app/editor/${pid}`, { body: { json: pj(1), surum: 1 } });
  assert.deepEqual([r.status, r.body.proje.surum], [200, 2]);
  assert.ok(loglar.some(l => l.includes('"editor_gecmis":"migration_pending"')));
  const mp = { status: 503, body: { ok: false, error: "migration_pending" } };
  assert.deepEqual(await s.call("GET", `/app/editor/${pid}/gecmis`), mp);
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/gecmis`, { body: { surum: 1 } }), mp);
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/geri`, { body: { kip: "revize", puan: 1 } }), mp);
  // sahiplik göçten önce: başkasının projesi yine 404
  assert.equal((await s.call("GET", `/app/editor/${pid}/gecmis`, { token: tok("M") })).status, 404);
  assert.deepEqual((await s.call("POST", `/app/editor/${pid}/sil`)).body, { ok: true, id: pid, silindi: true });
});

test("geçmiş + geri: bayrak kapalı 404; editor_proje yoksa 503 not_ready", async () => {
  const s = setup({ bayrak: "0" });
  const pid = s.proje();
  const nf = { status: 404, body: { ok: false, error: "not_found" } };
  assert.deepEqual(await s.call("GET", `/app/editor/${pid}/gecmis`), nf);
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/gecmis`, { body: { surum: 1 } }), nf);
  assert.deepEqual(await s.call("POST", `/app/editor/${pid}/geri`, { body: { kip: "revize", puan: 1 } }), nf);
  const db = freshDb(GOC0.filter(m => m !== "0052_editor_proje"));
  const s2 = setup({ db });
  assert.deepEqual(await s2.call("GET", "/app/editor/1/gecmis"), { status: 503, body: { ok: false, error: "not_ready" } });
});

test("hesap silme ve dışa aktarma editor_surum/editor_geri satırlarını kapsar", async () => {
  const src = read("./platform.js");
  assert.ok(/listOr\([^)]*editor_surum/.test(src) || src.includes("FROM editor_surum WHERE user_id"));
  assert.ok(src.includes('add(["editor_surum"]') && src.includes('add(["editor_geri"]'));
});

// ---- geri bildirim ----
test("geri: {kip, puan, not?} → ok; satır istem_surum ile; doğrulama 400; günlük 20 (kullanıcı + proje); dünkü sayılmaz; başkasının 404", async () => {
  const s = setup();
  const pid = s.proje(), p2 = s.proje(), mpid = s.proje(2);
  const geri = (body, p = pid, o = {}) => s.call("POST", `/app/editor/${p}/geri`, { body, ...o });
  assert.deepEqual(await geri({ kip: "revize", puan: -1, not: "  Kilitli\u0000 metni  bozdu " }), { status: 200, body: { ok: true } });
  assert.deepEqual(await geri({ kip: "kurgu", puan: 1 }), { status: 200, body: { ok: true } });
  const rows = s.db.prepare("SELECT proje_id, user_id, kip, puan, notu, istem_surum FROM editor_geri ORDER BY id").all().map(x => ({ ...x }));
  assert.deepEqual(rows, [
    { proje_id: pid, user_id: 1, kip: "revize", puan: -1, notu: "Kilitli metni bozdu", istem_surum: EDITOR_AI_ISTEM_SURUM.revize },
    { proje_id: pid, user_id: 1, kip: "kurgu", puan: 1, notu: "", istem_surum: EDITOR_AI_ISTEM_SURUM.kurgu },
  ]);
  const bad = async (body, field) => assert.deepEqual(await geri(body), { status: 400, body: { ok: false, error: "bad_input", field, ...(field === "not" && body.not?.length && { max: 500 }) } }, field);
  await bad({ kip: "baska", puan: 1 }, "kip");
  await bad({ kip: "hasOwnProperty", puan: 1 }, "kip");
  await bad({ puan: 1 }, "kip");
  await bad({ kip: "revize", puan: 0 }, "puan");
  await bad({ kip: "revize", puan: 5 }, "puan");
  await bad({ kip: "revize", puan: "1" }, "puan");
  await bad({ kip: "revize", puan: 1, not: 5 }, "not");
  await bad({ kip: "revize", puan: 1, not: "x".repeat(501) }, "not");
  assert.deepEqual(await geri({ kip: "revize", puan: 1 }, mpid), { status: 404, body: { ok: false, error: "not_found" } });
  // dünkü satırlar sayılmaz
  for (let i = 0; i < 25; i++) s.db.prepare("INSERT INTO editor_geri (proje_id, user_id, kip, puan, istem_surum, created_at) VALUES (?, 1, 'kurgu', 1, 1, datetime('now', '-1 day'))").run(pid);
  for (let i = 2; i < EDITOR_GERI_GUN; i++) assert.equal((await geri({ kip: "revize", puan: 1 })).status, 200, String(i));
  assert.deepEqual(await geri({ kip: "revize", puan: 1 }), { status: 429, body: { ok: false, error: "limit", max: 20 } });
  // başka proje ayrı sayılır; başka kullanıcı ayrı
  assert.equal((await geri({ kip: "revize", puan: 1 }, p2)).status, 200);
  const mp2 = s.proje(2);
  assert.equal((await geri({ kip: "kurgu", puan: -1 }, mp2, { token: tok("M") })).status, 200);
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_geri WHERE proje_id = ? AND created_at >= date('now')", pid), 20);
});

test("e-posta kapısı (index.js): POST geri 403 email_unverified; GET/POST gecmis serbest", async () => {
  const s = setup({ extra: { SMTP_USER: "g@o.test", SMTP_PASS: "x", ALLOWED_HOSTS: SMC } });
  const pid = s.proje();
  s.db.prepare("UPDATE users SET email_verified = 0 WHERE id = 1").run();
  const headers = { origin: APP, authorization: `Bearer ${tok("A")}`, "content-type": "application/json", "cf-connecting-ip": "10.0.0.9" };
  const f = (method, path, body) => worker.fetch(new Request(`https://forms.test${path}`, { method, headers, body: body && JSON.stringify(body) }), s.env, { waitUntil() {} })
    .then(async r => ({ status: r.status, body: await r.json() }));
  assert.deepEqual(await f("POST", `/app/editor/${pid}/geri`, { kip: "revize", puan: 1 }), { status: 403, body: { ok: false, error: "email_unverified" } });
  assert.equal(n(s.db, "SELECT COUNT(*) AS n FROM editor_geri"), 0);
  assert.deepEqual(await f("GET", `/app/editor/${pid}/gecmis`), { status: 200, body: { ok: true, gecmis: [] } });
  assert.deepEqual(await f("POST", `/app/editor/${pid}/gecmis`, { surum: 1 }), { status: 404, body: { ok: false, error: "surum_yok" } });
});
