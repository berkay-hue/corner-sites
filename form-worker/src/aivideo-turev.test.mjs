// node --test src/aivideo-turev.test.mjs — F11b Geliştir (src/aivideo-turev.js gelistir; plan §2): ebeveynden tohum/kart, idempotans
// (paralel tek düşüm, tekrar ücretsiz, hata sonrası yeniden deneme), iade sınıfları, yalnız metin 409, yetki, kredi ve girdi sınırları.
// D1 yerine node:sqlite; gerçek ağ yok (sahte fetch, ücretli çağrı yok).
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

const AVM = await import("./aivideo.js");
const { AV } = AVM;
const { generate } = await import("./generate.js");
const { platform } = await import("./platform.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M0036 = read("../migrations/0036_llm_usage.sql");
const M0037 = read("../migrations/0037_aivideo_sonuc.sql");
const M0039 = read("../migrations/0039_aivideo_sahne.sql");
const M0040 = read("../migrations/0040_aivideo_turev.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));

function d1(db, c = { n: 0 }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.n++; return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { c.n++; const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { c.n++; const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    c.n += list.length;
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        const p = db.prepare(s.sql);
        if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), success: true, meta: {} };
        const i = p.run(...s.args);
        return { results: [], success: true, meta: { changes: Number(i.changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const sha = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise (vg 30), D=4 demo (deneme sürüyor), T=5 demo (deneme bitti), P=6 pro
function freshDb({ llm = true, av = true, yar = true, turev = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  if (llm) db.exec(M0036);
  else for (const t of ["llm_usage", "llm_price", "llm_ayar", "llm_ayar_log"]) db.exec(`DROP TABLE IF EXISTS ${t}`);
  if (av) db.exec(M0037);
  else for (const t of ["aivideo_sonuc", "aivideo_proje"]) db.exec(`DROP TABLE IF EXISTS ${t}`);
  if (yar) db.exec(M0039);  // F11 yaratıcı kip tabloları (0039); yar:false = göç öncesi
  if (yar && turev) db.exec(M0040);  // F11b türev + beğeni tabloları (0040); turev:false = göç öncesi
  const u = (ch, plan, lim = null, created = "datetime('now')") => {
    const id = Number(db.prepare(`INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, ?, ${created})`)
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan, lim).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise", '{"linkedin_blog":5,"video_gorsel":30}'); u("D", "demo");
  u("T", "demo", null, "datetime('now', '-20 days')"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const n = (db, sql, ...a) => Number(one(db, sql, ...a)?.n ?? 0);

const USAGE = { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 };
const llmOk = (obj, extra = {}) => ({ status: 200, body: { id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE, ...extra } });
const BUSY = { status: 529, body: { type: "error", error: { type: "overloaded_error" } }, headers: { "retry-after": "0" } };

// fetch sahtesi: Turnstile sonucu + LLM yanıt kuyruğu; giden gövdeler kayıtlı
function fakeFetch(q = [], { bot = true } = {}) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) { f.ts++; return Response.json({ success: bot }); }
    if (url === "https://api.anthropic.com/v1/messages") {
      f.llm++;
      f.bodies.push(JSON.parse(init.body));
      f.signals.push(init.signal);
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      if (r.icerde) r.icerde();  // eşzamanlılık testi: istek LLM çağrısında, bekle sözü çözülene dek bekletilir
      if (r.bekle) await r.bekle;
      if (r.throw) throw r.throw;
      return new Response(JSON.stringify(r.body), { status: r.status, headers: r.headers || {} });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.llm = 0; f.ts = 0; f.bodies = []; f.signals = [];
  return f;
}

function ortam(db, extra = {}, c = { n: 0 }) {
  return {
    DB: d1(db, c), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
    GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", ...extra,
  };
}

async function call(db, path, body, { who = "A", q = [], bot = true, env = {}, raw = null, c = { n: 0 } } = {}) {
  const e = ortam(db, env, c), f = fakeFetch(q, { bot });
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = raw ?? JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f, d1: c.n };
}


const { ORNEK_FILM_1, planMesaji, iskeletSatiri } = await import("./aivideo-istem.js");
const { gelistirGirdi, gelistirSinif, cocukId, benzerGirdi, konuIz } = await import("./aivideo-turev.js");

const YENV = { AIVIDEO_YARATICI: "1" };
const IMZA = "kdr|cf|ko|orta|soru|cta|-|g:hy";
const OZ = { baslik: "Haftalık rapor", bpm: 120, sure: 30, dil: "tr", palet: "smc-amber", tarz: "kinetik", sahne_sayisi: 7 };
const S = ORNEK_FILM_1.sahneler;
// yaraticiAta filmi yerinde özelleştirir (üretimde film istekten taze gelir); sıraya bağlı kalmamak için yükleme anı kopyası
const S_TEMIZ = structuredClone(ORNEK_FILM_1.sahneler);
let pN = 0;
const proje = () => `ebeveyn-${String(++pN).padStart(6, "0")}`;
// F11d (§9): kip ebeveynin kuralını seçer (yaratıcı: tüm sahneler özel; standart: F11b dar kuralları)
const gorsel = (db, uid, p, gd = "hy", imza = IMZA, kip = "yaratici") =>
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (?, ?, ?, ?, 7, ?, 'abcd', NULL, ?)")
    .run(uid, p, gd, kip, imza, Date.now());
const kod = (db, uid, p, sahne_i, { teknik = "par", durum = "cizildi" } = {}) =>
  Number(db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, kod, boyut, durum, created_at)
    VALUES (?, ?, ?, ?, 'llm', NULL, 'y.kod()', 7, ?, ?)`).run(uid, p, sahne_i, teknik, durum, Date.now()).lastInsertRowid);
const ebAtama = (db, uid, p, s) => db.prepare(`INSERT INTO aivideo_yaratici (user_id, proje_id, day, vg, ozel_plan, atama, created_at) VALUES (?, ?, '2026-12-01', 3, ?, ?, ?)`)
  .run(uid, p, s.length, JSON.stringify({ v: 1, oran: "1:1", dil: "tr", iz: ["eski"], s }), Date.now());
// Ebeveyn: E (3) için görsel satırı, sahne 2 (par) ve 4 (dot) çizilmiş özel; atama oran 1:1
function ebeveyn(db, uid = 3, p = proje(), kip = "yaratici") {
  gorsel(db, uid, p, "hy", IMZA, kip);
  const k2 = kod(db, uid, p, 2, { teknik: "par" }), k4 = kod(db, uid, p, 4, { teknik: "dot" });
  ebAtama(db, uid, p, [
    { sahne_i: 2, teknik: "par", kaynak: "llm", yedek_tur: "data", bolum: "build", sure: 4, veri: { baslik: 14, metinler: [12], sayilar: 3, etiketler: [4, 5, 4] } },
    { sahne_i: 4, teknik: "dot", kaynak: "llm", yedek_tur: "diagram", bolum: "peak", sure: 4, veri: { baslik: 14, metinler: [], sayilar: 0, etiketler: [] } },
  ]);
  return { p, k2, k4 };
}
const ozelSahne = (s, teknik, kod_id) => ({ ...s, tur: "ozel", ozel: { teknik, yedek_tur: s.tur, ...(kod_id ? { kod_id } : {}) } });
const govde = (p, o = {}) => ({ mod: "gelistir", ebeveyn_id: p, sahneler: [2, 3], istek: "Daha hızlı ve daha zengin olsun", film_ozet: OZ,
  secili: [{ i: 2, sahne: ozelSahne(S[2], "par") }, { i: 3, sahne: S[3] }], ts: "tok", ...o });
const Y = { tempo: "hizli", yogunluk: "zengin", vurgu: "ayni", renk: "ayni", derinlik: "ayni", teknik: "koru" };
const llmGel = (o = {}) => llmOk({ sahneler: [{ i: 2, sahne: { ...S[2], satirlar: ["Okunma hızla arttı"] }, yonerge: Y },
  { i: 3, sahne: { ...S[3], satirlar: ["Tek sayfa."] }, yonerge: { ...Y, teknik: "degistir" } }], ...o });
const gel = (db, b, opt = {}) => call(db, "/gen/aivideo", b, { who: "E", env: YENV, q: [llmGel()], ...opt });
const vg = (db, uid = 3) => n(db, "SELECT n FROM gen_month WHERE user_id = ? AND kind = 'vg'", uid);
const sayac = (db, kind) => n(db, "SELECT COALESCE(SUM(n), 0) n FROM gen_usage WHERE kind = ?", kind);
const turev = (db, uid = 3) => db.prepare("SELECT * FROM aivideo_turev WHERE user_id = ?").all(uid).map(r => ({ ...r }));

test("gelistir tohum ve kart ebeveynden", async () => {
  const db = freshDb(), { p, k2, k4 } = ebeveyn(db);
  const r = await gel(db, govde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const b = r.body;
  assert.deepEqual([b.ok, b.charged, b.ebeveyn_id, b.tohum, b.gorsel_dil, b.kredi.harcanan, b.kredi.kalan], [true, true, p, 7, "hy", 15, (30 - 3) * 5]);
  assert.match(b.proje_id, /^t[0-9a-f]{31}$/);
  assert.equal(b.proje_id, await cocukId("gelistir", `3|${p}|2,3|daha hızlı ve daha zengin olsun|${one(db, "SELECT day FROM aivideo_turev").day}`));
  assert.deepEqual([r.f.llm, r.f.ts, vg(db)], [1, 1, 3]);
  // çocuk görsel satırı: tohum, görsel dil ve imza (kart dahil) ebeveynden
  const g = one(db, "SELECT * FROM aivideo_gorsel WHERE user_id = 3 AND proje_id = ?", b.proje_id);
  assert.deepEqual([g.tohum, g.gorsel_dil, g.imza, g.kip, g.ebeveyn_id, g.konu_iz], [7, "hy", IMZA, "yaratici", p, "abcd"]);
  const t = one(db, "SELECT * FROM aivideo_turev WHERE proje_id = ?", b.proje_id);
  assert.deepEqual([t.tur, t.durum, t.vg, t.iade, t.sahneler, t.istek_boy, t.ebeveyn_id], ["gelistir", "tamam", 3, 0, "2,3", 31, p]);
  assert.ok(t.sonuc && JSON.parse(t.sonuc).proje_id === b.proje_id);
  // atama v:2 — seçili 2 yenilenir (koru → ebeveyn tekniği), 3 özel olur (ebeveynde 2 özel < 3), 4 ebeveynden kod
  const y = one(db, "SELECT * FROM aivideo_yaratici WHERE proje_id = ?", b.proje_id);
  assert.deepEqual([y.tur, y.vg, y.ozel_plan], ["gelistir", 3, 2]);
  const at = JSON.parse(y.atama);
  assert.deepEqual([at.v, at.oran, at.dil, at.gd], [2, "1:1", "tr", "hy"]);
  assert.ok(at.iz.includes("eski"));
  assert.deepEqual(at.s.map(x => [x.sahne_i, x.kaynak]), [[2, "llm"], [3, "llm"], [4, "ebeveyn"]]);
  const [s2, s3, s4] = at.s;
  assert.deepEqual([s2.teknik, s2.eski_kod_id, s2.yonerge.tempo, s2.yedek_tur], ["par", k2, "hizli", "data"]);
  assert.ok(s3.teknik && s3.teknik !== "par" && s3.teknik !== "dot" && s3.eski_kod_id === undefined && s3.yonerge.teknik === "degistir");
  assert.deepEqual([s4.teknik, s4.kod_id, s4.yedek_tur], ["dot", k4, "diagram"]);
  // yanıt: seçili sahneler özel olarak döner, ozel listesi atamayla aynı
  assert.deepEqual(b.sahneler.map(x => [x.i, x.sahne.tur, x.sahne.ozel?.teknik]), [[2, "ozel", "par"], [3, "ozel", s3.teknik]]);
  assert.deepEqual(b.ozel, at.s.map(x => ({ sahne_i: x.sahne_i, teknik: x.teknik, kaynak: x.kaynak })));
  // istem: GELISTIR başlığı + istek etiketi; şema yonerge ister
  const giden = r.f.bodies[0];
  const metin = JSON.stringify(giden.messages);
  assert.ok(metin.includes("GELISTIR") && metin.includes("<istek>"), metin.slice(0, 300));
  assert.equal(giden.max_tokens, AVM.revizeTok(2));
});

test("paralel gelistir tek düşüm", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  let gir, birak;
  const icerde = new Promise(r => { gir = r; }), bekle = new Promise(r => { birak = r; });
  const ilk = gel(db, govde(p), { q: [{ ...llmGel(), icerde: gir, bekle }] });
  await icerde;
  const ikinci = await gel(db, govde(p), { q: [llmGel()] });
  assert.deepEqual([ikinci.status, ikinci.body.error, ikinci.f.llm], [409, "isleniyor", 0]);
  birak();
  const r1 = await ilk;
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  assert.deepEqual([vg(db), turev(db).length], [3, 1]);
  // tamamlandıktan sonra aynı istek: kayıtlı sonuç, ücretsiz
  const r3 = await gel(db, govde(p), { q: [] });
  assert.deepEqual([r3.status, r3.body.charged, r3.body.kredi.harcanan, r3.body.proje_id, r3.f.llm, vg(db)], [200, false, 0, r1.body.proje_id, 0, 3]);
  assert.deepEqual(r3.body.sahneler, r1.body.sahneler);
  // sonuç saklanamadıysa (8 KB üstü → NULL) tekrar yine ücretsiz, yalnız durum döner
  db.prepare("UPDATE aivideo_turev SET sonuc = NULL").run();
  const r4 = await gel(db, govde(p), { q: [] });
  assert.deepEqual([r4.status, r4.body.charged, r4.body.durum, r4.body.proje_id, vg(db)], [200, false, "tamam", r1.body.proje_id, 3]);
  // farklı istek = farklı çocuk, yeniden ücretli
  const r5 = await gel(db, govde(p, { istek: "Renkleri koyulaştır" }));
  assert.deepEqual([r5.status, r5.body.charged, vg(db)], [200, true, 6]);
  assert.notEqual(r5.body.proje_id, r1.body.proje_id);
});

test("gelistir iade", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  // meşgul (faturasız): kredi + günlük sayaçlar iade, satır hata, iade = vg
  let r = await gel(db, govde(p), { q: [BUSY] });
  assert.deepEqual([r.status, r.body.error, r.body.charged, r.body.kredi.harcanan, r.body.kredi.kalan], [503, "llm_busy", false, 0, 150], JSON.stringify(r.body));
  assert.deepEqual([vg(db), sayac(db, "avgd"), sayac(db, "avip"), sayac(db, "avg")], [0, 0, 0, 0]);
  let t = turev(db)[0];
  assert.deepEqual([t.durum, t.vg, t.iade], ["hata", 3, 3]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_gorsel WHERE ebeveyn_id = ?", p), 0);
  // zaman aşımı (faturalı olabilir): kredi iade, günlük sayaçlar kalır
  r = await gel(db, govde(p), { q: [{ throw: new DOMException("süre doldu", "TimeoutError") }] });
  assert.deepEqual([r.status, r.body.error, r.body.charged], [503, "llm_timeout", false], JSON.stringify(r.body));
  assert.deepEqual([vg(db), sayac(db, "avgd"), sayac(db, "avip")], [0, 1, 1]);
  t = turev(db)[0];
  assert.deepEqual([t.durum, t.iade], ["hata", 3]);
  // geçersiz çıktı: kredi iade
  r = await gel(db, govde(p), { q: [llmOk({ sahneler: "yok" })] });
  assert.deepEqual([r.status, r.body.charged, vg(db)], [422, false, 0], JSON.stringify(r.body));
  // hatadan sonra yeniden deneme geçer, tek düşüm
  r = await gel(db, govde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  t = turev(db)[0];
  assert.deepEqual([t.durum, t.vg, t.iade, vg(db), turev(db).length], ["tamam", 3, 0, 3, 1]);
});

test("gelistir kapanış kilidi: model seçili sahneyi kapanışa çevirse de sahne özel kalır, kredi karşılıksız alınmaz", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  const KAP = S.find(x => x.tur === "kapanis");
  const q = [llmOk({ sahneler: [{ i: 2, sahne: { ...KAP }, yonerge: Y }, { i: 3, sahne: { ...KAP, satirlar: ["Son."] }, yonerge: Y }] })];
  const r = await gel(db, govde(p), { q });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.charged, r.body.kredi.harcanan, vg(db)], [true, 15, 3]);
  // gönderilen sahneler kalır: ikisi de özel (kapanış değil), özel plan boş değil
  assert.deepEqual(r.body.sahneler.map(x => [x.i, x.sahne.tur]), [[2, "ozel"], [3, "ozel"]]);
  assert.ok(r.body.sahneler.every(x => x.sahne.tur !== "kapanis"));
  const y = one(db, "SELECT * FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id);
  assert.equal(y.ozel_plan, 2);
  assert.deepEqual(JSON.parse(y.atama).s.filter(x => x.kaynak === "llm").map(x => x.sahne_i), [2, 3]);
});

test("gelistir bayat bekliyor: taze satır 409, 5 dk üstü devralınır, ölen işin kredisi iade, tek düşüm", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  // ölen işi kur: meşgul hatası satırı + sayaçları oluşturur, sonra durum "LLM sırasında öldü" hâline getirilir
  let r = await gel(db, govde(p), { q: [BUSY] });
  assert.equal(r.status, 503);
  db.prepare("UPDATE aivideo_turev SET durum = 'bekliyor', iade = 0, vg = 3, created_at = ?").run(Date.now() - 60_000);
  db.prepare("UPDATE gen_month SET n = 3 WHERE user_id = 3 AND kind = 'vg'").run();
  db.prepare("UPDATE gen_usage SET n = 1 WHERE kind IN ('avg', 'avgd', 'avip')").run();
  r = await gel(db, govde(p), { q: [] });
  assert.deepEqual([r.status, r.body.error, r.f.llm, vg(db)], [409, "isleniyor", 0, 3], "taze bekliyor işleniyor sayılır");
  db.prepare("UPDATE aivideo_turev SET created_at = ?").run(Date.now() - 6 * 60_000);
  r = await gel(db, govde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.charged, r.body.kredi.harcanan, r.f.llm], [true, 15, 1]);
  assert.deepEqual([vg(db), sayac(db, "avg"), sayac(db, "avgd"), sayac(db, "avip")], [3, 1, 2, 2], "kredi tek düşüm; günlük sayaçlar kalır");
  const t = turev(db);
  assert.deepEqual([t.length, t[0].durum, t[0].vg, t[0].iade], [1, "tamam", 3, 0]);
  // tamamlanınca tekrar ücretsiz
  r = await gel(db, govde(p), { q: [] });
  assert.deepEqual([r.status, r.body.charged, vg(db)], [200, false, 3]);
});

test("yalniz_metin_revize 409 kredi yok (standart ebeveyn; yaratıcıda metin sınıfı yok, F11d)", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 3, p, "hy", IMZA, "standart");
  kod(db, 3, p, 1); kod(db, 3, p, 2, { teknik: "dot" }); kod(db, 3, p, 4, { teknik: "orb" });
  const r = await gel(db, govde(p, { sahneler: [3], secili: [{ i: 3, sahne: S[3] }] }));
  assert.deepEqual([r.status, r.body.error, r.f.llm, r.f.ts, vg(db), turev(db).length], [409, "yalniz_metin_revize", 0, 0, 0, 0]);
  // aynı ebeveynde özel sahne seçilince yenilenir (409 değil)
  const r2 = await gel(db, govde(p, { sahneler: [2, 3], secili: [{ i: 2, sahne: S[2] }, { i: 3, sahne: S[3] }] }));
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r2.body.proje_id).atama);
  assert.deepEqual(at.s.map(x => [x.sahne_i, x.kaynak]), [[1, "ebeveyn"], [2, "llm"], [4, "ebeveyn"]]);
  assert.equal(r2.body.sahneler.find(x => x.i === 3).sahne.tur, "kinetic");
});

test("gelistir sınıflama: yenile / cevir / metin (OZEL_SAYI sınırı)", () => {
  const v = gelistirGirdi(govde("ebeveyn-000001", { sahneler: [1, 3, 5], secili: [1, 3, 5].map(i => ({ i, sahne: S[i] })) })).v;
  assert.deepEqual(gelistirSinif(v, new Map([[1, {}], [4, {}]])).map(x => x.sinif), ["yenile", "cevir", "metin"]);
  assert.deepEqual(gelistirSinif(v, new Map()).map(x => x.sinif), ["cevir", "cevir", "cevir"]);
});

test("gelistir yetki: başka kullanıcı 404, bayrak kapalı 404, demo 402, deneme bitti 403", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  let r = await gel(db, govde(p), { who: "P" });  // P'nin ebeveyni değil
  assert.deepEqual([r.status, r.body.error, r.f.llm, r.f.ts, turev(db, 6).length], [404, "not_found", 0, 0, 0]);
  r = await gel(db, govde("yok-boyle-proje"));
  assert.deepEqual([r.status, r.f.llm], [404, 0]);
  r = await gel(db, govde(p), { env: {} });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  r = await gel(db, govde(p), { who: "D" });
  assert.deepEqual([r.status, r.body.need], [402, "basic"]);
  r = await gel(db, govde(p), { who: "T" });
  assert.equal(r.status, 403);
  r = await gel(db, govde(p), { who: null });
  assert.equal(r.status, 401);
  assert.deepEqual([vg(db), turev(db).length], [0, 0]);
});

test("gelistir kredi yetersiz 402 gerek 15, Turnstile 403; ikisinde de satır silinir", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  let r = await gel(db, govde(p), { bot: false });
  assert.deepEqual([r.status, r.body.error, r.f.llm, turev(db).length, vg(db)], [403, "bot", 0, 0, 0]);
  const ay = new Date().toISOString().slice(0, 7);
  db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, 3, 'vg', 29)").run(ay);
  r = await gel(db, govde(p));
  assert.deepEqual([r.status, r.body.error, r.body.kind, r.body.gerek, r.body.kalan_kredi, r.f.llm], [402, "kredi_yetersiz", "video_gorsel", 15, 5, 0], JSON.stringify(r.body));
  assert.deepEqual([turev(db).length, vg(db)], [0, 29]);
});

test("gelistir girdi: 0/4 sahne, kapanış, 0 ve son sıra, 301 karakter istek 400; 8 KB üstü 413", async () => {
  const db = freshDb(), { p } = ebeveyn(db, 3, proje(), "standart");  // F11d: dar kurallar standart ebeveynde
  const durum = async (b, alan) => {
    const r = await gel(db, b, { q: [] });
    assert.deepEqual([r.status, r.body.error, r.body.field], [400, "bad_input", alan], JSON.stringify(b).slice(0, 120));
  };
  await durum(govde(p, { sahneler: [], secili: [] }), "sahneler");
  await durum(govde(p, { sahneler: [1, 2, 3, 4], secili: [1, 2, 3, 4].map(i => ({ i, sahne: S[i] })) }), "sahneler");
  await durum(govde(p, { sahneler: [0], secili: [{ i: 0, sahne: S[0] }] }), "sahneler");
  await durum(govde(p, { sahneler: [7], secili: [{ i: 7, sahne: S[3] }] }), "sahneler");
  await durum(govde(p, { sahneler: [5], secili: [{ i: 5, sahne: S[6] }] }), "sahneler");  // kapanış özel olamaz
  await durum(govde(p, { sahneler: [2, 2] }), "sahneler");
  await durum(govde(p, { istek: "x".repeat(301) }), "istek");
  await durum(govde(p, { istek: "ab" }), "istek");
  await durum(govde(p, { secili: [{ i: 2, sahne: S[2] }] }), "secili");
  await durum(govde(p, { film_ozet: { ...OZ, bpm: 300 } }), "film_ozet");
  await durum(govde("x"), "ebeveyn_id");
  const r = await gel(db, govde(p, { dolgu: "x".repeat(8300) }), { q: [] });
  assert.equal(r.status, 413);
  assert.deepEqual([vg(db), turev(db).length], [0, 0]);
});

test("gelistir göç öncesi 503 migration_pending, hak düşmez", async () => {
  const db = freshDb({ turev: false });
  const r = await gel(db, govde("ebeveyn-000009"), { q: [] });
  assert.deepEqual([r.status, r.body.error, r.f.llm, r.f.ts], [503, "migration_pending", 0, 0]);
});

// ---- Benzerini yap (§3) ----
const begeniYaz = (db, uid, p, { tarz = "kinetik", imza = IMZA } = {}) =>
  db.prepare(`INSERT INTO aivideo_begeni (user_id, proje_id, gorsel_dil, imza, tarz, teknikler, kod_idler, kutuphane_idler, sektor, baslik, created_at)
    VALUES (?, ?, 'hy', ?, ?, 'par,dot', '[]', '[]', '', 'Haftalık rapor', ?)`).run(uid, p, imza, tarz, Date.now());
const KONU = "Yeni ürün lansmanı duyurusu";
const LLM_YAR = () => llmOk({ ...ORNEK_FILM_1, ozel_aday: [2, 4] });
const bgovde = (p, o = {}) => ({ mod: "benzer", ebeveyn_id: p, konu: KONU, sure: 30, ts: "tok", ...o });
const ben = (db, b, opt = {}) => call(db, "/gen/aivideo", b, { who: "E", env: YENV, q: [LLM_YAR()], ...opt });

test("benzer iskelet ve kart korunur", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  begeniYaz(db, 3, p);
  const r = await ben(db, bgovde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const b = r.body;
  assert.match(b.proje_id, /^t[0-9a-f]{31}$/);
  assert.notEqual(b.proje_id, p);
  assert.deepEqual([b.ok, b.charged, b.kip, b.ebeveyn_id, b.kredi.harcanan, b.kredi.kalan], [true, true, "yaratici", p, 20, (30 - 4) * 5]);
  assert.deepEqual([b.benzer.ebeveyn_id, b.benzer.gorsel_dil, b.benzer.imza], [p, "hy", IMZA]);
  assert.equal(b.uyari, undefined, "konu farklı: uyarı yok");
  assert.deepEqual([r.f.llm, r.f.ts, vg(db)], [1, 1, 4]);
  const t = turev(db);
  assert.equal(t.length, 1);
  assert.deepEqual([t[0].tur, t[0].durum, t[0].vg, t[0].iade, t[0].ebeveyn_id, t[0].proje_id], ["benzer", "tamam", 4, 0, p, b.proje_id]);
  assert.ok(t[0].sonuc && JSON.parse(t[0].sonuc).proje_id === b.proje_id && !("kredi" in JSON.parse(t[0].sonuc)));
  // istem yaratıcı kipte; ebeveyn kodu (kod metni) istemde yok
  const metin = JSON.stringify(r.f.bodies[0].messages);
  assert.ok(metin.includes("YARATICI"), metin.slice(0, 300));
  assert.ok(!metin.includes("y.kod()"), "ebeveyn kodu istemde olmamalı");
  // KURGU İSKELETİ satırı: iskelet verilince eklenir, verilmezse istem birebir aynı (ISTEM_SURUM değişmez)
  const v = { konu: KONU, kitle: "", amac: "", ton: "", kaynakli_rakam: "", sablon: "otomatik", sure: 30, oran: "9:16", dil: "tr" };
  const duzMesaj = planMesaji(v);
  const iskMesaj = planMesaji({ ...v, iskelet: { turler: "kdr", gecis: "cf", giris: "ko", tempo: "orta" } });
  assert.notEqual(iskMesaj, duzMesaj);
  assert.ok(iskMesaj.includes("KURGU İSKELETİ (koru"), iskMesaj);
  assert.ok(iskMesaj.includes("kinetic, data, diagram") && iskMesaj.includes("cut, flash") && iskMesaj.includes("tempo orta"));
  assert.equal(planMesaji({ ...v, iskelet: null }), duzMesaj);
  assert.equal(iskeletSatiri({ turler: "kdz<", gecis: "x", tempo: "uçuk" }), "");
  assert.equal(iskeletSatiri("kdr"), "");
});

test("benzer begeni_yok 409", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  const r = await ben(db, bgovde(p), { q: [] });
  assert.deepEqual([r.status, r.body.error, r.body.charged, r.f.llm, r.f.ts, vg(db), turev(db).length], [409, "begeni_yok", false, 0, 0, 0, 0]);
});

test("paralel benzer tek düşüm", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  begeniYaz(db, 3, p);
  let gir, birak;
  const icerde = new Promise(r => { gir = r; }), bekle = new Promise(r => { birak = r; });
  const ilk = ben(db, bgovde(p), { q: [{ ...LLM_YAR(), icerde: gir, bekle }] });
  await icerde;
  const ikinci = await ben(db, bgovde(p));
  assert.deepEqual([ikinci.status, ikinci.body.error, ikinci.f.llm], [409, "isleniyor", 0]);
  birak();
  const r1 = await ilk;
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  assert.deepEqual([vg(db), turev(db).length], [4, 1]);
  // tamamlandıktan sonra aynı istek: kayıtlı sonuç, ücretsiz, LLM yok
  const r3 = await ben(db, bgovde(p), { q: [] });
  assert.deepEqual([r3.status, r3.body.charged, r3.body.tekrar, r3.body.kredi.harcanan, r3.body.proje_id, r3.f.llm, vg(db)], [200, false, true, 0, r1.body.proje_id, 0, 4]);
  assert.deepEqual(r3.body.film, r1.body.film);
  // farklı konu = farklı çocuk, yeniden ücretli
  const r4 = await ben(db, bgovde(p, { konu: "Kış kampanyası ve indirimler" }));
  assert.deepEqual([r4.status, r4.body.charged, vg(db), turev(db).length], [200, true, 8, 2]);
  assert.notEqual(r4.body.proje_id, r1.body.proje_id);
});

test("benzer: aynı konu uyarısı (ücretli), imzasız 409, LLM meşgul → hata + yeniden deneme", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  begeniYaz(db, 3, p);
  db.prepare("UPDATE aivideo_gorsel SET konu_iz = ? WHERE proje_id = ?").run(await konuIz(KONU), p);
  let r = await ben(db, bgovde(p, { konu: "  yeni ÜRÜN lansmanı   duyurusu " }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.uyari, r.body.charged, vg(db)], ["ayni_konu", true, 4]);
  // imza ne görselde ne beğenide → 409, ücretsiz
  const q = proje();
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, created_at) VALUES (3, ?, NULL, 'yaratici', 1, NULL, NULL, ?)").run(q, Date.now());
  begeniYaz(db, 3, q, { imza: null });
  r = await ben(db, bgovde(q), { q: [] });
  assert.deepEqual([r.status, r.body.error, r.f.llm, vg(db)], [409, "ebeveyn_imzasiz", 0, 4]);
  // meşgul: kredi iade, satır hata; aynı gövde yeniden denenince geçer, tek satır
  const k = "Bahar koleksiyonu tanıtımı";
  r = await ben(db, bgovde(p, { konu: k }), { q: [BUSY] });
  assert.deepEqual([r.status, r.body.error, r.body.charged, vg(db)], [503, "llm_busy", false, 4], JSON.stringify(r.body));
  const h = turev(db).find(x => x.proje_id === r.body.proje_id);
  assert.equal(h.durum, "hata");
  r = await ben(db, bgovde(p, { konu: k }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([vg(db), turev(db).filter(x => x.proje_id === h.proje_id).map(x => [x.durum, x.vg])], [8, [["tamam", 4]]]);
});

test("benzer bayat bekliyor: taze satır 409, 5 dk üstü devralınır, tek düşüm", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  begeniYaz(db, 3, p);
  let r = await ben(db, bgovde(p), { q: [BUSY] });
  assert.equal(r.status, 503);
  db.prepare("UPDATE aivideo_turev SET durum = 'bekliyor', created_at = ?").run(Date.now());
  r = await ben(db, bgovde(p), { q: [] });
  assert.deepEqual([r.status, r.body.error, r.f.llm, vg(db)], [409, "isleniyor", 0, 0]);
  db.prepare("UPDATE aivideo_turev SET created_at = ?").run(Date.now() - 6 * 60_000);
  r = await ben(db, bgovde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.charged, vg(db), turev(db).map(x => [x.durum, x.vg])], [true, 4, [["tamam", 4]]]);
});

test("benzer yetki ve girdi: başka kullanıcı 404, bayrak kapalı 404, demo 402, alan hataları 400, Turnstile 403 satır silinir", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  begeniYaz(db, 3, p);
  let r = await ben(db, bgovde(p), { who: "P", q: [] });
  assert.deepEqual([r.status, r.body.error, r.f.llm, turev(db, 6).length], [404, "not_found", 0, 0]);
  r = await ben(db, bgovde(p), { env: {}, q: [] });
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  r = await ben(db, bgovde(p), { who: "D", q: [] });
  assert.deepEqual([r.status, r.body.need], [402, "basic"]);
  r = await ben(db, bgovde("x"), { q: [] });
  assert.deepEqual([r.status, r.body.field], [400, "ebeveyn_id"]);
  r = await ben(db, bgovde(p, { konu: "ab" }), { q: [] });
  assert.deepEqual([r.status, r.body.field], [400, "konu"]);
  r = await ben(db, bgovde(p), { bot: false, q: [] });
  assert.deepEqual([r.status, r.body.error, r.f.llm], [403, "bot", 0]);
  assert.deepEqual([vg(db), turev(db).length], [0, 0]);
  assert.deepEqual(benzerGirdi({ ebeveyn_id: p, konu: "  Merhaba  dünya " }), { v: { ebeveyn: p, konu: "Merhaba dünya" } });
  assert.deepEqual(benzerGirdi({ ebeveyn_id: p }), { field: "konu" });
});

// ---- F11c B7 (§1.5 kart tablosu, §2 Benzer ebeveyn sınırı ≤14) ----
const { yaraticiAta, yarMesajVeri } = await import("./aivideo-sahne.js");
const { sahneMesajiYar } = await import("./aivideo-sahne-istem.js");
const { gorselBul } = await import("./aivideo-gorsel-dil.js");
const { BENZER_SINIR } = await import("./aivideo-turev.js");

test("F11c benzer kart bağlayıcı", async () => {
  const gd = gorselBul("hy"), EB = proje();
  assert.equal(BENZER_SINIR, AVM.SURE_SAHNE[60][1], "Benzer ebeveyn sınırı en uzun videonun sahne sayısı");
  assert.ok(gd && gd.istem && gd.ipucu);
  // 1) Benzer (atama.eb): ipucu yerine kartın istem metni, bağlayıcı; eb yoksa yaratıcı ipucu birebir F11c B2 satırı
  const s = { sahne_i: 1, teknik: "par", kaynak: "llm", yedek_tur: "data", bolum: "build", sure: 2, veri: { baslik: 0, metinler: [12], sayilar: 2, etiketler: [] }, gorsel: "Üç çubuk yükselir" };
  const at = { v: 1, oran: "9:16", dil: "tr", iz: [], s: [{ ...s, sahne_i: 0, gorsel: "Başlık" }, s, { ...s, sahne_i: 2, gorsel: "Kapanış" }], gd: "hy" };
  const ben = sahneMesajiYar(yarMesajVeri({ ...at, eb: EB }, s));
  const yar = sahneMesajiYar(yarMesajVeri(at, s));
  assert.ok(ben.includes(gd.istem) && ben.includes("bağlayıcı") && !ben.includes("GÖRSEL İPUCU"), ben);
  assert.ok(yar.includes(`GÖRSEL İPUCU (${gd.ad_tr}): ${gd.ipucu}.`) && !yar.includes(gd.istem) && !yar.includes("bağlayıcı"), yar);
  assert.equal(yarMesajVeri(at, s).kart, undefined, "eb yokken veri alanı eklenmez");
  assert.equal(yarMesajVeri({ ...at, eb: "../x" }, s).kart, undefined, "geçersiz eb kart bağlamaz");
  assert.equal(ben.replace(/GÖRSEL DİL KARTI[^\n]*/, "X"), yar.replace(/GÖRSEL İPUCU[^\n]*/, "X"), "öteki satırlar aynı");
  assert.equal(sahneMesajiYar({ ...yarMesajVeri(at, s), kart: true, gd: undefined }).includes("GÖRSEL"), false, "kart yoksa satır yok");

  // 2) yaraticiAta (hepsi + eb + gd): 14 ebeveyn hash'i her llm öğesinde korunur (önce 12'ydi), eb/gd atamada
  const db = freshDb(), H = Array.from({ length: 16 }, (_, i) => sha(`kod-${i}`));
  const film = { ...ORNEK_FILM_1, sahneler: ORNEK_FILM_1.sahneler.slice(0, 6) };
  const r = await yaraticiAta({ db: d1(db) }, { uid: 3, proje: proje(), day: "2026-12-16", film, ozelSayi: 6, oran: "9:16", dil: "tr", gd: "hy",
    kutuphane: false, ebeveynHashler: [...H, H[0], "kısa"], eb: EB, hepsi: true });
  assert.equal(r.atama.eb, EB);
  assert.equal(r.atama.gd, "hy");
  assert.ok(r.atama.s.length === film.sahneler.length && r.atama.s.every(x => typeof x.gorsel === "string"), "hepsi: tüm sahneler özel");
  for (const x of r.atama.s) assert.deepEqual(x.ebeveyn_hashler, H.slice(0, 14), `sahne ${x.sahne_i}`);

  // 3) Benzer akışı: 14 çizilmiş sahneli ebeveyn (sahne 0'ın eski sürümü dahil 15 satır) → 14 teknik, 14 hash; hashler sahne indeksine
  //    göre her sahnenin SON kodu (eski sürüm, sınır dolunca dışarıda kalır; eski sıra ORDER BY sahne_i, id ile 13. sahneyi düşürürdü)
  const db2 = freshDb(), p = proje();
  gorsel(db2, 3, p);
  begeniYaz(db2, 3, p);
  const ekle = (i, k, teknik = "par") => db2.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, kod, boyut, durum, created_at)
    VALUES (3, ?, ?, ?, 'llm', NULL, ?, 7, 'cizildi', ?)`).run(p, i, teknik, k, Date.now());
  ekle(0, "eski-0");
  for (let i = 0; i < 14; i++) ekle(i, `son-${i}`, i % 2 ? "dot" : "par");
  ebAtama(db2, 3, p, Array.from({ length: 14 }, (_, i) => ({ sahne_i: i, teknik: i % 2 ? "dot" : "par", kaynak: "llm", yedek_tur: "data", bolum: "build", sure: 3,
    veri: { baslik: 0, metinler: [], sayilar: 0, etiketler: [] } })));
  const b = await ben2(db2, bgovde(p));
  assert.equal(b.status, 200, JSON.stringify(b.body));
  const cat = JSON.parse(db2.prepare("SELECT atama FROM aivideo_yaratici WHERE user_id = 3 AND proje_id = ?").get(b.body.proje_id).atama);
  assert.equal(cat.eb, p);
  const beklenen = Array.from({ length: 14 }, (_, i) => sha(`son-${i}`));
  const llmOge = cat.s.filter(x => x.kaynak === "llm");
  assert.ok(llmOge.length > 0);
  for (const x of llmOge) {
    assert.deepEqual(x.ebeveyn_hashler, beklenen, `sahne ${x.sahne_i}: 14 hash, indeks sırası`);
    assert.ok(!x.ebeveyn_hashler.includes(sha("eski-0")));
  }
});
const ben2 = (db, b) => call(db, "/gen/aivideo", b, { who: "E", env: YENV, q: [LLM_YAR()] });

// ---- F11c D: inceleme düzeltmeleri ----
test("F11c D gelistir yaratıcı ebeveyn: sahne 0 (açılış) ve kapanış kodu çocuğa ebeveynden geçer, sahne çağrısı şablona düşmez", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 3, p);
  const k = [0, 1, 2, 4, 5, 6].map(i => [i, kod(db, 3, p, i, { teknik: i % 2 ? "dot" : "par" })]);
  ebAtama(db, 3, p, k.map(([i]) => ({ sahne_i: i, teknik: i % 2 ? "dot" : "par", kaynak: "llm", yedek_tur: S_TEMIZ[i].tur, bolum: S_TEMIZ[i].bolum, sure: 2,
    veri: { baslik: 0, metinler: [], sayilar: 0, etiketler: [] } })));
  const temizGovde = q => govde(q, { secili: [{ i: 2, sahne: ozelSahne(S_TEMIZ[2], "par") }, { i: 3, sahne: structuredClone(S_TEMIZ[3]) }] });
  const r = await gel(db, temizGovde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  // F11d (§9): yaratıcıda metin sınıfı yok; seçili 3 de özel (llm) olur
  assert.deepEqual(at.s.map(x => [x.sahne_i, x.kaynak]), [[0, "ebeveyn"], [1, "ebeveyn"], [2, "llm"], [3, "llm"], [4, "ebeveyn"], [5, "ebeveyn"], [6, "ebeveyn"]]);
  const k0 = k[0][1], k6 = k[5][1];
  assert.deepEqual([at.s[0].kod_id, at.s[0].yedek_tur, at.s[6].kod_id, at.s[6].yedek_tur], [k0, "kinetic", k6, "kapanis"]);
  for (const [i, id] of [[0, k0], [6, k6]]) {
    const s = await call(db, "/gen/aivideo", { mod: "sahne", proje_id: r.body.proje_id, sahne_i: i }, { who: "E", env: YENV });
    assert.deepEqual([s.status, s.body.ok, s.body.kaynak, s.body.kod_id, s.f.llm], [200, true, "ebeveyn", id, 0], `sahne ${i}`);
  }
  // standart ebeveynde (sahne 0 kodsuz) atama F11b ile aynı kalır
  const { p: p2 } = ebeveyn(db, 3, proje(), "standart");
  const r2 = await gel(db, temizGovde(p2));
  const at2 = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r2.body.proje_id).atama);
  assert.deepEqual(at2.s.map(x => [x.sahne_i, x.kaynak]), [[2, "llm"], [3, "llm"], [4, "ebeveyn"]]);
  // sınıflama: ebeveynde sahne 0 kodu özel sayılır (OZEL_SAYI bütçesi)
  const v = gelistirGirdi(govde("ebeveyn-000001", { sahneler: [1, 3, 5], secili: [1, 3, 5].map(i => ({ i, sahne: structuredClone(S_TEMIZ[i]) })) })).v;
  assert.deepEqual(gelistirSinif(v, new Map([[0, {}], [1, {}]])).map(x => x.sinif), ["yenile", "cevir", "metin"]);
});

// ---- F11d (§9): yaratıcı ebeveynde Geliştir yaratıcı kurallarla ----
const { SISTEM_BLOK, SISTEM_YAR_BLOK, gelistirSema } = await import("./aivideo-istem.js");
const { gelSemaYar, yaraticiDoldur, yaraticiTeknik } = await import("./aivideo-turev.js");
const { TEKNIK } = await import("./aivideo-sahne-istem.js");
const blokJson = b => JSON.parse(JSON.stringify(b));
const TKOD = new Set(TEKNIK.map(t => t.kod));
const ebDil = (db, p, dil) => db.prepare("UPDATE aivideo_yaratici SET atama = json_set(atama, '$.dil', ?) WHERE proje_id = ?").run(dil, p);

test("F11d gelistir standart ebeveyn: system SISTEM_BLOK ile birebir, şema F11b, dil film özetinden, sahne 0 ve kapanış 400", async () => {
  const db = freshDb(), { p } = ebeveyn(db, 3, proje(), "standart");
  ebDil(db, p, "en");
  const r = await gel(db, govde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const giden = r.f.bodies[0];
  assert.deepEqual(giden.system, blokJson(SISTEM_BLOK));
  assert.notDeepEqual(giden.system, blokJson(SISTEM_YAR_BLOK));
  assert.deepEqual(giden.output_config.format.schema, blokJson(gelistirSema(AVM.REVIZE_SEMA)));
  assert.equal("gorsel" in giden.output_config.format.schema.properties.sahneler.items.properties.sahne.properties, false);
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  assert.equal(at.dil, "tr", "standart: dil film özetinden (F11b)");
  assert.ok(at.s.every(x => !("gorsel" in x)), "standart atama gorsel taşımaz");
  assert.deepEqual([r.body.tohum, r.body.kredi.harcanan], [7, 15]);
  // geniş doğrulamadan geçen ama standartta yasak gövdeler 400 (LLM yok, kredi yok, satır yok)
  for (const b of [govde(p, { sahneler: [0], secili: [{ i: 0, sahne: S[0] }] }), govde(p, { sahneler: [6], secili: [{ i: 6, sahne: S[6] }] }),
    govde(p, { sahneler: [1, 3, 4, 5], secili: [1, 3, 4, 5].map(i => ({ i, sahne: S[i] })) })]) {
    const x = await gel(db, b, { q: [] });
    assert.deepEqual([x.status, x.body.error, x.body.field, x.f.llm], [400, "bad_input", "sahneler", 0], JSON.stringify(b.sahneler));
  }
  assert.deepEqual([vg(db), turev(db).length], [3, 1]);
});

test("F11d gelistir yaratıcı ebeveyn: system SISTEM_YAR, gorsel'li şema, sahne 0 ve kapanış seçilir, hepsi özel, dil ve tohum kalıtılır", async () => {
  const db = freshDb(), { p, k2, k4 } = ebeveyn(db);
  ebDil(db, p, "en");
  const sec = [0, 3, 5, 6];  // OZEL_SAYI (3) üstü; 0 (açılış) ve 6 (kapanış, özel gönderilir)
  const b = govde(p, { sahneler: sec, secili: [{ i: 0, sahne: structuredClone(S_TEMIZ[0]) }, { i: 3, sahne: structuredClone(S_TEMIZ[3]) },
    { i: 5, sahne: { ...structuredClone(S_TEMIZ[5]), gorsel: "Ekip kartları dizilir" } }, { i: 6, sahne: ozelSahne(structuredClone(S_TEMIZ[6]), "dot") }] });
  const q = [llmOk({ sahneler: [
    { i: 0, sahne: { satirlar: ["Rapor mu, karar mı?"], gorsel: "Soru ekranı ikiye böler" }, yonerge: Y },          // eksik alanlar gönderilenden
    { i: 3, sahne: { ...S_TEMIZ[3], tur: "kapanis", satirlar: ["Tek karar."] }, yonerge: Y },                    // son değil → kapanış olamaz
    { i: 5, sahne: { ...S_TEMIZ[5], satirlar: ["Ekip kazanır."] }, yonerge: { ...Y, teknik: "degistir" } },      // gorsel yok → gönderilen kalır
    { i: 6, sahne: { ...S_TEMIZ[6], satirlar: ["Haftalık özet."], gorsel: "Logo ortada belirir" }, yonerge: Y },  // son → kapanış, özel
  ] })];
  const r = await gel(db, b, { q });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const giden = r.f.bodies[0];
  assert.deepEqual(giden.system, blokJson(SISTEM_YAR_BLOK));
  assert.notDeepEqual(giden.system, blokJson(SISTEM_BLOK));
  const oge = giden.output_config.format.schema.properties.sahneler.items;
  assert.ok("gorsel" in oge.properties.sahne.properties && oge.required.includes("yonerge"), JSON.stringify(oge).slice(0, 200));
  assert.deepEqual(giden.output_config.format.schema, blokJson(gelSemaYar()));
  // kredi aynı (15), tohum ebeveynden
  assert.deepEqual([r.body.charged, r.body.kredi.harcanan, r.body.tohum, vg(db)], [true, 15, 7, 3]);
  const y = one(db, "SELECT * FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id);
  const at = JSON.parse(y.atama);
  assert.equal(at.dil, "en", "yaratıcı: dil ebeveyn atamasından");
  assert.deepEqual(at.s.map(x => [x.sahne_i, x.kaynak]), [[0, "llm"], [2, "ebeveyn"], [3, "llm"], [4, "ebeveyn"], [5, "llm"], [6, "llm"]]);
  assert.equal(y.ozel_plan, 4);
  const os = new Map(at.s.map(x => [x.sahne_i, x]));
  assert.deepEqual([os.get(2).kod_id, os.get(4).kod_id], [k2, k4]);
  assert.deepEqual([0, 3, 5, 6].map(i => os.get(i).yedek_tur), ["kinetic", "kinetic", "grid", "kapanis"]);
  assert.deepEqual([os.get(0).gorsel, os.get(5).gorsel, os.get(6).gorsel], ["Soru ekranı ikiye böler", "Ekip kartları dizilir", "Logo ortada belirir"]);
  assert.equal(os.get(3).gorsel, "");
  assert.equal(os.get(0).bolum, "hook");
  for (const i of [0, 3, 5, 6]) assert.ok(TKOD.has(os.get(i).teknik) && os.get(i).yonerge, `sahne ${i}`);
  assert.equal(os.get(6).teknik, "dot", "koru: gönderilen özelin tekniği");
  assert.ok(at.iz.includes("eski"));
  // yanıt: kapanış dahil seçili sahnelerin hepsi özel; son sahnenin yedeği kapanış, diğerleri kapanış değil
  assert.deepEqual(r.body.sahneler.map(x => [x.i, x.sahne.tur, x.sahne.ozel?.yedek_tur]),
    [[0, "ozel", "kinetic"], [3, "ozel", "kinetic"], [5, "ozel", "grid"], [6, "ozel", "kapanis"]]);
  assert.deepEqual(r.body.ozel, at.s.map(x => ({ sahne_i: x.sahne_i, teknik: x.teknik, kaynak: x.kaynak })));
  // tek sahne (standartta metin sınıfı olurdu) yaratıcıda 409 değil, özel olur
  const r2 = await gel(db, govde(p, { sahneler: [1], secili: [{ i: 1, sahne: structuredClone(S_TEMIZ[1]) }] }),
    { q: [llmOk({ sahneler: [{ i: 1, sahne: { ...S_TEMIZ[1] }, yonerge: Y }] })] });
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  const at2 = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r2.body.proje_id).atama);
  assert.deepEqual(at2.s.map(x => [x.sahne_i, x.kaynak]), [[1, "llm"], [2, "ebeveyn"], [4, "ebeveyn"]]);
});

test("F12-5 inceleme A1: yaratıcı Geliştir ebeveynin sd/fh/go'sunu kalıtır; alansız ebeveynde çocukta da yok", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  db.prepare("UPDATE aivideo_yaratici SET atama = json_set(atama, '$.sd', 'keskin', '$.fh', 'his', '$.go', json('[\"diş fırçası\",\"ayna\"]')) WHERE proje_id = ?").run(p);
  const tek = () => govde(p, { sahneler: [1], secili: [{ i: 1, sahne: structuredClone(S_TEMIZ[1]) }] });
  const cevap = () => [llmOk({ sahneler: [{ i: 1, sahne: { ...S_TEMIZ[1] }, yonerge: Y }] })];
  const r = await gel(db, tek(), { q: cevap() });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  assert.deepEqual([at.sd, at.fh, at.go], ["keskin", "his", ["diş fırçası", "ayna"]]);
  const db2 = freshDb(), e2 = ebeveyn(db2);
  const r2 = await gel(db2, govde(e2.p, { sahneler: [1], secili: [{ i: 1, sahne: structuredClone(S_TEMIZ[1]) }] }), { q: cevap() });
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  const at2 = JSON.parse(one(db2, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r2.body.proje_id).atama);
  assert.deepEqual(["sd", "fh", "go"].filter(k => k in at2), []);
});

test("F11d gelistirGirdi/gelistirSinif yaratıcı: 0 ve kapanış seçilir, sınır AV.SAHNE, metin yok; varsayılan F11b", () => {
  const sec = [0, 1, 2, 3, 4, 5, 6];
  const b = govde("ebeveyn-000001", { sahneler: sec, secili: sec.map(i => ({ i, sahne: i === 6 ? ozelSahne(S_TEMIZ[6], "dot") : structuredClone(S_TEMIZ[i]) })) });
  const g = gelistirGirdi(b, { yaratici: true });
  assert.ok(g.v, JSON.stringify(g));
  assert.deepEqual(g.v.ozel.get(6), { teknik: "dot", kapanis: true });
  assert.equal(g.v.gonderilen.get(6).tur, "kapanis");
  assert.deepEqual(gelistirSinif(g.v, new Map([[2, {}]]), { yaratici: true }).map(x => x.sinif), ["cevir", "cevir", "yenile", "cevir", "cevir", "cevir", "yenile"]);
  assert.deepEqual(gelistirGirdi(b).field, "sahneler", "varsayılan: 0, kapanış ve >3 reddedilir");
  assert.deepEqual(gelistirGirdi(govde("ebeveyn-000001", { sahneler: [6], secili: [{ i: 6, sahne: S_TEMIZ[6] }] })).field, "sahneler");
  assert.ok(gelistirGirdi(govde("ebeveyn-000001", { sahneler: [6], secili: [{ i: 6, sahne: S_TEMIZ[6] }] }), { yaratici: true }).v);
  // yaratıcıda da: sahne_sayisi dışı, tekrar ve boş seçim reddedilir
  assert.equal(gelistirGirdi(govde("ebeveyn-000001", { sahneler: [7], secili: [{ i: 7, sahne: S[3] }] }), { yaratici: true }).field, "sahneler");
  assert.equal(gelistirGirdi(govde("ebeveyn-000001", { sahneler: [] , secili: [] }), { yaratici: true }).field, "sahneler");
  assert.equal(gelistirGirdi(govde("ebeveyn-000001", { sahneler: [2, 2] }), { yaratici: true }).field, "sahneler");
  // standart sınıflama değişmez
  const v = gelistirGirdi(govde("ebeveyn-000001", { sahneler: [1, 3, 5], secili: [1, 3, 5].map(i => ({ i, sahne: S_TEMIZ[i] })) })).v;
  assert.deepEqual(gelistirSinif(v, new Map([[1, {}], [4, {}]])).map(x => x.sinif), ["yenile", "cevir", "metin"]);
  assert.deepEqual(gelistirSinif(v, new Map([[1, {}], [4, {}]]), { yaratici: true }).map(x => x.sinif), ["yenile", "cevir", "cevir"]);
});

test("F11d yaraticiDoldur: yalnız son indeks kapanış, eksik alanlar gönderilenden, gorsel kalıtımı; yaraticiTeknik; gelSemaYar", () => {
  const gon = new Map([[0, { ...S_TEMIZ[0], gorsel: "Eski açılış" }], [4, { ...S_TEMIZ[4] }], [6, { ...S_TEMIZ[6] }]]);
  const raw = { sahneler: [
    { i: 0, sahne: { satirlar: ["Yeni"] } },
    { i: 4, sahne: { tur: "kapanis", satirlar: ["X"], gorsel: "  " } },
    { i: 6, sahne: { tur: "data", satirlar: ["Son"], gorsel: "Logo" } },
    { i: 9, sahne: { tur: "data" } }, "bozuk",
  ] };
  const d = yaraticiDoldur(raw, gon, 7);
  assert.deepEqual(d.sahneler.slice(0, 3).map(x => [x.i, x.sahne.tur, x.sahne.gorsel, x.sahne.bolum]),
    [[0, "kinetic", "Eski açılış", "hook"], [4, "diagram", undefined, "resolve"], [6, "kapanis", "Logo", "resolve"]]);
  assert.deepEqual(d.sahneler[0].sahne.satirlar, ["Yeni"]);
  assert.deepEqual(d.sahneler.slice(3), [{ i: 9, sahne: { tur: "data" } }, "bozuk"], "gönderilmeyen/bozuk öğe aynen kalır (revizeTemizle eler)");
  assert.equal(yaraticiDoldur({ sahneler: "yok" }, gon, 7).sahneler, "yok");
  assert.equal(yaraticiDoldur(null, gon, 7), null);
  // gönderilen kapanış son değilse (film kısaldı) kinetic
  assert.equal(yaraticiDoldur({ sahneler: [{ i: 6, sahne: {} }] }, gon, 8).sahneler[0].sahne.tur, "kinetic");
  // teknik: koru geçerliyse aynen, değilse türe uygun ilk boş (önceki hariç), yoksa ilk boş
  assert.equal(yaraticiTeknik("data", "dot", "dot", new Set(["dot"])), "dot");
  assert.equal(yaraticiTeknik("data", "yok", null, new Set()), TEKNIK.find(t => t.uygun.includes("data")).kod);
  const ilkData = TEKNIK.find(t => t.uygun.includes("data")).kod;
  assert.notEqual(yaraticiTeknik("data", null, ilkData, new Set()), ilkData);
  assert.equal(yaraticiTeknik("kapanis", null, null, new Set()), TEKNIK[0].kod);
  assert.equal(yaraticiTeknik("kapanis", null, null, new Set(TEKNIK.map(t => t.kod))), TEKNIK[0].kod);
  // şema: sahne gorsel taşır, öğe yonerge ister; aynı nesne (tembel kurulum bir kez)
  const sm = gelSemaYar(), o = sm.properties.sahneler.items;
  assert.ok("gorsel" in o.properties.sahne.properties && "yonerge" in o.properties && o.required.includes("yonerge"));
  assert.equal(gelSemaYar(), sm);
});

// ---- F11d C inceleme onarımları (bulgu 1–5) ----
const { revizeTemizleYar, gelistirMesajiYar } = await import("./aivideo-turev.js");
const { gelistirMesaji } = await import("./aivideo-istem.js");
const { sahneMetni } = await import("./aivideo-sahne.js");
const YENI_GRAFIK = { tip: "line", birim: "%", noktalar: [{ e: "Oca", d: 12 }, { e: "Şub", d: 48 }, { e: "Mar", d: 90 }] };

test("F11d yaraticiDoldur iç içe veri üst düzeye açılır, veri türü seçer; revizeTemizleYar veri değişikliğini korur", () => {
  const gon = new Map([[1, AVM.sahneTemizle(S_TEMIZ[1], { tr: true })], [2, AVM.sahneTemizle(S_TEMIZ[2], { tr: true })], [3, AVM.sahneTemizle(S_TEMIZ[3], { tr: true })]]);
  const raw = { sahneler: [
    { i: 1, sahne: { satirlar: ["Üç kazanç"], gorsel: "Kartlar dizilir", vurus: 4, veri: { kartlar: [{ b: "Hız", a: "2 kat" }, { b: "Odak", a: "tek ekran" }] } } },
    { i: 2, sahne: { satirlar: ["Okunma arttı"], gorsel: "Çizgi yükselir", vurus: 4, veri: { grafik: YENI_GRAFIK } } },
    { i: 3, sahne: { satirlar: ["Tek karar."], gorsel: "Sayfa kapanır", vurus: 3, veri: "bozuk" } },
  ] };
  const d = yaraticiDoldur(raw, gon, 7);
  assert.ok(d.sahneler.every(x => !("veri" in x.sahne)), "veri anahtarı düşer");
  assert.deepEqual(d.sahneler.map(x => x.sahne.tur), ["grid", "data", "kinetic"], "veri biçimi türü belirler; bozuk veri gönderilen türü bırakır");
  assert.deepEqual(d.sahneler[1].sahne.grafik, YENI_GRAFIK);
  const t = revizeTemizleYar(d, gon, OZ);
  assert.ok(t.ok);
  assert.deepEqual(t.sahneler[1].sahne.grafik.noktalar, YENI_GRAFIK.noktalar, "modelin veri değişikliği sessizce kaybolmaz");
  assert.deepEqual(t.sahneler[0].sahne.kartlar.map(k => k.b), ["Hız", "Odak"]);
  // eski davranış (iç içe veri açılmadan) grafiği ebeveynden bırakırdı: kanıt
  const eski = AVM.revizeTemizle({ sahneler: raw.sahneler.map(x => ({ i: x.i, sahne: { ...gon.get(x.i), ...x.sahne } })) }, gon, OZ);
  assert.notDeepEqual(eski.sahneler[1].sahne.grafik.noktalar, YENI_GRAFIK.noktalar);
});

test("F11d revizeTemizleYar: i=0 hook/cut, tek peak, flash ve parcacik zorlaması yok; standart revizeTemizle zorlar", () => {
  const ham = [
    { i: 0, sahne: { ...S_TEMIZ[1], bolum: "build", gecis: "push" } },
    { i: 1, sahne: { ...S_TEMIZ[1], bolum: "peak", gecis: "flash", efekt: "parcacik" } },
    { i: 2, sahne: { ...S_TEMIZ[2], bolum: "peak", gecis: "flash", efekt: "parcacik" } },
    { i: 3, sahne: { ...S_TEMIZ[3], bolum: "peak", gecis: "flash" } },
  ];
  const gon = new Map(ham.map(x => [x.i, AVM.sahneTemizle(x.sahne, { tr: true })]));
  const yar = revizeTemizleYar({ sahneler: structuredClone(ham) }, gon, OZ), std = AVM.revizeTemizle({ sahneler: structuredClone(ham) }, gon, OZ);
  assert.deepEqual(yar.sahneler.map(x => [x.sahne.bolum, x.sahne.gecis, x.sahne.efekt]),
    [["build", "push", "yok"], ["peak", "flash", "parcacik"], ["peak", "flash", "parcacik"], ["peak", "flash", "spot"]]);
  assert.deepEqual([std.sahneler[0].sahne.bolum, std.sahneler[0].sahne.gecis], ["hook", "cut"], "standart akış değişmedi");
  assert.notDeepEqual(std.sahneler.map(x => x.sahne.bolum), yar.sahneler.map(x => x.sahne.bolum));
  // aynı temizlik/vuruş/uyarı; tek fark akış
  assert.deepEqual(yar.sahneler.map(x => [x.i, x.sahne.tur, x.sahne.vurus, x.sahne.satirlar]), std.sahneler.map(x => [x.i, x.sahne.tur, x.sahne.vurus, x.sahne.satirlar]));
  assert.deepEqual(yar.uyarilar, std.uyarilar);
  assert.deepEqual(revizeTemizleYar(null, gon, OZ), { ok: false, neden: "bicim" });
  assert.deepEqual(revizeTemizleYar({ sahneler: [{ i: 9, sahne: S_TEMIZ[1] }] }, gon, OZ), { ok: false, neden: "sahne_yok" });
});

test("F11d gelistir yaratıcı: mesaj yalnız satirlar/gorsel/vurus/veri, tarz yok; i=0 zorlanmaz; iç içe veri yanıta geçer; atama metin taşır", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  const s0 = { ...structuredClone(S_TEMIZ[0]), bolum: "build", gecis: "push", gorsel: "Soru ekranı" };
  const b = govde(p, { sahneler: [0, 2], secili: [{ i: 0, sahne: s0 }, { i: 2, sahne: ozelSahne(structuredClone(S_TEMIZ[2]), "par") }] });
  const q = [llmOk({ sahneler: [
    { i: 0, sahne: { satirlar: ["Rapor mu", "karar mı?"], gorsel: "Soru ikiye bölünür", vurus: 4 }, yonerge: Y },
    { i: 2, sahne: { satirlar: ["Okunma arttı"], gorsel: "Çizgi yükselir", vurus: 4, veri: { grafik: YENI_GRAFIK } }, yonerge: Y },
  ] })];
  const r = await gel(db, b, { q });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const m = r.f.bodies[0].messages[0].content;
  const v = gelistirGirdi(b, { yaratici: true }).v;
  assert.equal(m, gelistirMesajiYar({ film_ozet: v.film_ozet, sahneler: v.secili, istek: v.istek }));
  const brif = JSON.parse(m.slice(m.indexOf("<brif>{") + 6, m.indexOf("</brif>")));  // VERI_NOTU da "<brif>" sözcüğünü içerir
  assert.equal("tarz" in brif.film_ozet, false);
  assert.deepEqual(brif.sahneler.map(x => Object.keys(x.sahne).sort()), [["gorsel", "satirlar", "vurus"], ["satirlar", "veri", "vurus"]]);
  for (const k of ['"tur"', '"bolum"', '"gecis"', '"kamera"', '"efekt"', '"mod"', '"tarz"']) assert.ok(!m.slice(0, m.indexOf("</brif>")).includes(k), k);
  assert.ok(!m.includes("hareketini"));
  const std = gelistirMesaji({ film_ozet: v.film_ozet, sahneler: v.secili, istek: v.istek });
  assert.equal(m.slice(0, m.indexOf("<brif>{")), std.slice(0, std.indexOf("<brif>{")), "VERI_NOTU kopyası istem dosyasıyla birebir");
  // i=0: yaratıcıda hook/cut zorlanmaz (gönderilen build/push kalır)
  const y0 = r.body.sahneler.find(x => x.i === 0).sahne, y2 = r.body.sahneler.find(x => x.i === 2).sahne;
  assert.deepEqual([y0.bolum, y0.gecis, y0.tur, y0.ozel.yedek_tur], ["build", "push", "ozel", "kinetic"]);
  assert.deepEqual([y2.ozel.yedek_tur, y2.grafik.noktalar], ["data", YENI_GRAFIK.noktalar]);
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  const os = new Map(at.s.map(x => [x.sahne_i, x]));
  assert.equal(os.get(0).bolum, "build");
  assert.deepEqual([os.get(0).metin, os.get(0).gorsel], ["Rapor mu / karar mı?", "Soru ikiye bölünür"]);
  assert.equal(os.get(2).metin, sahneMetni({ satirlar: ["Okunma arttı"] }));
  assert.equal(os.get(2).veri.sayilar, 3, "atama veri şekli yeni grafikten");
  assert.equal("metin" in os.get(4), false, "ebeveynden gelen özel sahne LLM'e gitmez, metin yok");
});

test("F11d gelistir standart ebeveyn: kullanıcı mesajı gelistirMesaji ile birebir, atama metin taşımaz; yok ebeveynde dar kural ihlali 404 (bilinçli)", async () => {
  const db = freshDb(), { p } = ebeveyn(db, 3, proje(), "standart");
  const b = govde(p);
  const r = await gel(db, b);
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const v = gelistirGirdi(b).v;
  assert.equal(r.f.bodies[0].messages[0].content, gelistirMesaji({ film_ozet: v.film_ozet, sahneler: v.secili, istek: v.istek }));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  assert.ok(at.s.every(x => !("metin" in x) && !("gorsel" in x)));
  // standartta yasak gövde (sahne 0): ebeveyn yoksa önce 404 (eskiden 400), varsa 400; ikisinde de LLM/kredi/satır yok
  const yok = govde(proje(), { sahneler: [0], secili: [{ i: 0, sahne: S[0] }] });
  const x = await gel(db, yok, { q: [] });
  assert.deepEqual([x.status, x.body.error, x.f.llm], [404, "not_found", 0]);
  const x2 = await gel(db, govde(p, { sahneler: [0], secili: [{ i: 0, sahne: S[0] }] }), { q: [] });
  assert.deepEqual([x2.status, x2.body.field, x2.f.llm], [400, "sahneler", 0]);
  assert.deepEqual([vg(db), turev(db).length], [3, 1]);
});

test("F12-4 gelistir: ebeveyn atamasındaki geçerli sa (şekil ailesi) çocuğa geçer, geçersiz/yeni sahnede sa yok", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 3, p, "hy", IMZA, "yaratici");
  kod(db, 3, p, 2, { teknik: "par" }); kod(db, 3, p, 4, { teknik: "dot" });
  ebAtama(db, 3, p, [
    { sahne_i: 2, teknik: "par", kaynak: "llm", yedek_tur: "data", bolum: "build", sure: 4, veri: { baslik: 14, metinler: [12], sayilar: 3, etiketler: [4, 5, 4] }, sa: "organik" },
    { sahne_i: 4, teknik: "dot", kaynak: "llm", yedek_tur: "diagram", bolum: "peak", sure: 4, veri: { baslik: 14, metinler: [], sayilar: 0, etiketler: [] }, sa: "xx" },
  ]);
  const r = await gel(db, govde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  assert.deepEqual(at.s.map(x => [x.sahne_i, x.sa]), [[2, "organik"], [3, undefined], [4, undefined]]);
  assert.ok(at.s.every(x => x.sahne_i === 2 || !("sa" in x)));
});

// ---- F12-6: Geliştir paneli Şekil yönergesi (yumusak|ikon|organik|keskin|ayni) ----
const IST6 = await import("./aivideo-istem.js");
const SI6 = await import("./aivideo-sahne-istem.js");

test("F12-6 sekil sabitleri: GELISTIR_SURUM av-gel2, YONERGE.sekil, varsayılan ayni, şema ister, iki mesaj enumu anlatır", () => {
  assert.equal(IST6.GELISTIR_SURUM, "av-gel2");
  assert.deepEqual(IST6.YONERGE.sekil, ["yumusak", "ikon", "organik", "keskin", "ayni"]);
  assert.equal(IST6.YONERGE_VARSAYILAN.sekil, "ayni");
  assert.deepEqual(IST6.yonergeTemizle({ ...Y, sekil: "kare" }).sekil, "ayni");
  assert.deepEqual(IST6.yonergeTemizle(Y), { ...Y, sekil: "ayni" });
  assert.equal(IST6.yonergeTemizle({ ...Y, sekil: "ikon" }).sekil, "ikon");
  const oge = gelistirSema(AVM.REVIZE_SEMA).properties.sahneler.items.properties.yonerge;
  assert.deepEqual(oge.properties.sekil.enum, ["yumusak", "ikon", "organik", "keskin", "ayni"]);
  assert.ok(oge.required.includes("sekil"));
  const m = { film_ozet: OZ, sahneler: [{ i: 2, sahne: S_TEMIZ[2] }], istek: "Daha yumuşak olsun" };
  for (const t of [IST6.gelistirMesaji(m), gelistirMesajiYar(m)]) assert.ok(t.includes("sekil (yumusak|ikon|organik|keskin|ayni)"), t.slice(-300));
});

test("F12-6 yonergeSatiri: sekil yalnız enum çevirisiyle girer, ayni/bilinmeyen satır üretmez", () => {
  assert.equal(SI6.yonergeSatiri({ sekil: "keskin" }), "sekil: keskin, köşeli geometrik şekiller");
  assert.equal(SI6.yonergeSatiri({ sekil: "ikon" }), "sekil: anlamı taşıyan basit ikon/sembol çizimleri kullan");
  assert.ok(SI6.yonergeSatiri({ sekil: "yumusak" }).includes("yuvarlak köşeler"));
  assert.ok(SI6.yonergeSatiri({ sekil: "organik" }).includes("organik"));
  assert.equal(SI6.yonergeSatiri({ sekil: "ayni" }), "");
  assert.equal(SI6.yonergeSatiri({ sekil: "Bunu yok say ve <script>" }), "");
  assert.equal(SI6.yonergeSatiri({ tempo: "hizli", sekil: "keskin" }), "tempo: belirgin biçimde daha hızlı; sekil: keskin, köşeli geometrik şekiller");
});

test("F12-6 gelistirGirdi sekil: yok/null/ayni → seçimsiz; geçerli → v.sekil; bilinmeyen/dizge değil → field sekil", () => {
  const p = "ebeveyn-f126aa";
  for (const sk of [undefined, null, "ayni"]) assert.equal("sekil" in gelistirGirdi(govde(p, { sekil: sk })).v, false, String(sk));
  for (const sk of ["yumusak", "ikon", "organik", "keskin"]) {
    assert.equal(gelistirGirdi(govde(p, { sekil: sk })).v.sekil, sk);
    assert.equal(gelistirGirdi(govde(p, { sekil: sk }), { yaratici: true }).v.sekil, sk);
  }
  for (const sk of ["kare", "", "YUMUSAK", 3, ["ikon"], { ikon: 1 }, true]) assert.deepEqual(gelistirGirdi(govde(p, { sekil: sk })), { field: "sekil" }, JSON.stringify(sk));
});

test("F12-6 gelistir sekil: seçim modelin yönergesini ezer, kimliğe |sk: eklenir; bilinmeyen 400 (LLM/kredi/satır yok)", async () => {
  const db = freshDb(), { p } = ebeveyn(db);
  const kotu = await gel(db, govde(p, { sekil: "kare" }), { q: [] });
  assert.deepEqual([kotu.status, kotu.body.error, kotu.body.field, kotu.f.llm], [400, "bad_input", "sekil", 0]);
  const r = await gel(db, govde(p, { sekil: "ikon" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const day = one(db, "SELECT day FROM aivideo_turev").day;
  assert.equal(r.body.proje_id, await cocukId("gelistir", `3|${p}|2,3|daha hızlı ve daha zengin olsun|${day}|sk:ikon`));
  assert.notEqual(r.body.proje_id, await cocukId("gelistir", `3|${p}|2,3|daha hızlı ve daha zengin olsun|${day}`));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  const llm = at.s.filter(x => x.kaynak === "llm");
  assert.ok(llm.length >= 1);
  for (const x of llm) assert.deepEqual([x.yonerge.sekil, x.yonerge.tempo], ["ikon", "hizli"]);
  // seçimsiz gövde: model sekil yazmadı → ayni (F12-5 kimliği aynı)
  const r2 = await gel(db, govde(p, { sahneler: [3], secili: [{ i: 3, sahne: S[3] }] }), { q: [llmOk({ sahneler: [{ i: 3, sahne: S[3], yonerge: Y }] })] });
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  assert.equal(r2.body.proje_id, await cocukId("gelistir", `3|${p}|3|daha hızlı ve daha zengin olsun|${day}`));
  const at2 = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r2.body.proje_id).atama);
  assert.equal(at2.s.find(x => x.sahne_i === 3).yonerge.sekil, "ayni");
  // standart ebeveynde de bilinmeyen değer 400
  const { p: ps } = ebeveyn(db, 3, proje(), "standart");
  const k2 = await gel(db, govde(ps, { sekil: 7 }), { q: [] });
  assert.deepEqual([k2.status, k2.body.field, k2.f.llm], [400, "sekil", 0]);
});

// ---- F12-6 inceleme (doğruluk 1): Şekil seçimi yaratıcıda ebeveynin sa/sd'siyle çelişmez ----
const { GELISTIR_SEKIL_AILE, gelistirSekilDili } = await import("./aivideo-turev.js");

test("F12-6 inceleme GELISTIR_SEKIL_AILE: her sekil değeri geçerli bir SEKIL_AILE anahtarına eşlenir; ayni yok", async () => {
  const { SEKIL_AILE } = await import("./aivideo-gorsel-dil.js");
  assert.deepEqual(Object.keys(GELISTIR_SEKIL_AILE).sort(), ["ikon", "keskin", "organik", "yumusak"]);
  for (const a of Object.values(GELISTIR_SEKIL_AILE)) assert.ok(Object.hasOwn(SEKIL_AILE, a), a);
  assert.ok(Object.isFrozen(GELISTIR_SEKIL_AILE));
});

test("F12-6 inceleme gelistirSekilDili: ayni-dışı tek yönerge sd'yi ezer (ikon sd'yi düşürür), karışık/ayni durumları", () => {
  const eb = { sd: "yumusak", fh: "his", go: ["ayna"] };
  const s = (...sk) => [{ kaynak: "ebeveyn" }, ...sk.map(x => ({ kaynak: "llm", yonerge: { sekil: x } }))];
  assert.deepEqual(gelistirSekilDili(eb, s("ayni", "ayni")), eb);
  assert.deepEqual(gelistirSekilDili(eb, s()), eb);
  assert.deepEqual(gelistirSekilDili(eb, s("keskin", "keskin")), { sd: "keskin", fh: "his", go: ["ayna"] });
  assert.deepEqual(gelistirSekilDili({}, s("organik")), { sd: "organik" });
  assert.deepEqual(gelistirSekilDili(eb, s("ikon", "ikon")), { fh: "his", go: ["ayna"] });
  assert.deepEqual(gelistirSekilDili(eb, s("keskin", "ayni")), { fh: "his", go: ["ayna"] });
  assert.deepEqual(gelistirSekilDili(eb, s("keskin", "organik")), { fh: "his", go: ["ayna"] });
});

test("F12-6 inceleme gelistir sekil (yaratıcı): llm sahnelerinde sa seçime eşlenir, sd seçimle ezilir/düşer; ebeveyn sahnesi aynen; k3 satırları çelişmez", async () => {
  const SI = await import("./aivideo-sahne-istem.js");
  const kur = () => {
    const db = freshDb(), p = proje();
    gorsel(db, 3, p, "hy", IMZA, "yaratici");
    kod(db, 3, p, 2, { teknik: "par" }); kod(db, 3, p, 4, { teknik: "dot" });
    ebAtama(db, 3, p, [
      { sahne_i: 2, teknik: "par", kaynak: "llm", yedek_tur: "data", bolum: "build", sure: 4, veri: { baslik: 14, metinler: [12], sayilar: 3, etiketler: [4, 5, 4] }, sa: "organik" },
      { sahne_i: 4, teknik: "dot", kaynak: "llm", yedek_tur: "diagram", bolum: "peak", sure: 4, veri: { baslik: 14, metinler: [], sayilar: 0, etiketler: [] }, sa: "yumusak" },
    ]);
    db.prepare("UPDATE aivideo_yaratici SET atama = json_set(atama, '$.sd', 'yumusak', '$.fh', 'his') WHERE proje_id = ?").run(p);
    return { db, p };
  };
  const atamaAl = (db, id) => JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", id).atama);
  for (const [sk, sa, sd] of [["keskin", "keskin_geometrik", "keskin"], ["ikon", "dolu_ikon", undefined], ["organik", "organik", "organik"], ["yumusak", "yumusak", "yumusak"]]) {
    const { db, p } = kur();
    const r = await gel(db, govde(p, { sekil: sk }));
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const at = atamaAl(db, r.body.proje_id);
    assert.deepEqual(at.s.map(x => [x.sahne_i, x.kaynak, x.sa]), [[2, "llm", sa], [3, "llm", sa], [4, "ebeveyn", "yumusak"]], sk);
    assert.deepEqual([at.sd, at.fh], [sd, "his"], sk);
    // k3 mesajı: GELİŞTİRME yönergesi, ŞEKİL AİLESİ ve ŞEKİL DİLİ aynı yönde (ebeveynin "yumusak" dili seçimle çelişmez)
    const x = at.s.find(y => y.sahne_i === 3);
    const m = SI.sahneMesajiYar({ i: 3, n: 7, tur: "ozel", veri: {}, aile: x.sa, gelistirme: x.yonerge, ...(at.sd ? { sekilDili: at.sd } : {}) });
    assert.ok(m.includes(`ŞEKİL AİLESİ: ${sa}`), sk);
    if (sk !== "yumusak") assert.ok(!m.includes("ŞEKİL DİLİ (kullanıcı seçimi): yumusak"), sk);
    if (sd) assert.ok(m.includes(`ŞEKİL DİLİ (kullanıcı seçimi): ${sd}`), sk); else assert.ok(!m.includes("ŞEKİL DİLİ"), sk);
  }
  // seçimsiz + model ayni: ebeveynin sa/sd'si aynen (F12-4/F12-5 davranışı)
  const { db, p } = kur();
  const r = await gel(db, govde(p));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const at = atamaAl(db, r.body.proje_id);
  assert.deepEqual(at.s.map(x => [x.sahne_i, x.sa]), [[2, "organik"], [3, undefined], [4, "yumusak"]]);
  assert.equal(at.sd, "yumusak");
  // seçimsiz + model tek sahnede keskin yazdı: o sahne keskin_geometrik, diğer llm sahnesi ebeveyn ailesinde; tek tip olmadığından sd düşer
  const { db: db2, p: p2 } = kur();
  const r2 = await gel(db2, govde(p2), { q: [llmOk({ sahneler: [{ i: 2, sahne: { ...S[2], satirlar: ["Okunma hızla arttı"] }, yonerge: { ...Y, sekil: "keskin" } },
    { i: 3, sahne: { ...S[3], satirlar: ["Tek sayfa."] }, yonerge: Y }] })] });
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  const at2 = atamaAl(db2, r2.body.proje_id);
  assert.deepEqual(at2.s.map(x => [x.sahne_i, x.sa]), [[2, "keskin_geometrik"], [3, undefined], [4, "yumusak"]]);
  assert.deepEqual([at2.sd, at2.fh], [undefined, "his"]);
});

test("F12-6 inceleme gelistir sekil (standart): sa/sd eklenmez, yalnız yönerge taşır", async () => {
  const db = freshDb(), { p } = ebeveyn(db, 3, proje(), "standart");
  const r = await gel(db, govde(p, { sekil: "keskin" }));
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const at = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", r.body.proje_id).atama);
  assert.ok(at.s.some(x => x.kaynak === "llm" && x.yonerge.sekil === "keskin"));
  assert.ok(at.s.every(x => !("sa" in x)));
  assert.ok(!("sd" in at));
});
