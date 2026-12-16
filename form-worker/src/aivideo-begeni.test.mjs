// node --test src/aivideo-begeni.test.mjs — F11b Beğen / Beğendiklerim (src/aivideo-turev.js begen, begeniler; plan §4):
// temel akış, tekil sinyal (aç-kapa, json_each), uygunluk, kütüphane eşlemesi, yetki, imza, göç öncesi 503, hesap silme ve export.
// D1 yerine node:sqlite; gerçek ağ yok (sahte fetch, ücretli çağrı yok; beğen LLM ve Turnstile çağırmaz).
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

let pN = 0;
const proje = () => `proje-${String(++pN).padStart(6, "0")}`;
const { begen: begenH, uygun, imzaKart, IMZA_TAM_RE } = await import("./aivideo-turev.js");

const YENV = { AIVIDEO_YARATICI: "1" };
const IMZA = "kdr|cf|ko|orta|soru|cta|-|g:hy";
const bg = (db, o, opt = {}) => call(db, "/gen/aivideo", { mod: "begen", begen: true, ...o }, { who: "E", env: YENV, ...opt });
const liste = (db, o = {}, opt = {}) => call(db, "/gen/aivideo", { mod: "begeniler", ...o }, { who: "E", env: YENV, ...opt });
// proje sahipliği: plan yolu (A) aivideo_gorsel yazar; burada doğrudan tohumlanır
const gorsel = (db, uid, p, gd = "hy", imza = null) =>
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (?, ?, ?, 'yaratici', 7, ?, 'abcd', NULL, ?)")
    .run(uid, p, gd, imza, Date.now());
const kod = (db, uid, p, sahne_i, { teknik = "par", kaynak = "llm", kutuphane_id = null, durum = "cizildi" } = {}) =>
  Number(db.prepare(`INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, kod, boyut, durum, created_at)
    VALUES (?, ?, ?, ?, ?, ?, 'y.kod()', 7, ?, ?)`).run(uid, p, sahne_i, teknik, kaynak, kutuphane_id, durum, Date.now()).lastInsertRowid);
const kutup = (db, { teknik = "par", durum = "onayli", kaynak_kod_id = null } = {}) =>
  Number(db.prepare("INSERT INTO aivideo_kutuphane (kod, kod_hash, teknik, durum, kaynak_kod_id, created_at) VALUES ('y.k()', ?, ?, ?, ?, ?)")
    .run(sha(String(Math.random())), teknik, durum, kaynak_kod_id, Date.now()).lastInsertRowid);
const begenen = (db, kid) => n(db, "SELECT COUNT(*) n FROM aivideo_kutuphane_begenen WHERE kutuphane_id = ?", kid);
const begeniSatir = (db, uid, p) => one(db, "SELECT * FROM aivideo_begeni WHERE user_id = ? AND proje_id = ?", uid, p);

// Doğrudan işleyici çağrısı (route demo hesabı 402 ile keser; uygunluk dalı yalnız böyle sınanır)
async function dogrudan(db, uid, body) {
  const user = one(db, "SELECT * FROM users WHERE id = ?", uid);
  const c = { env: ortam(db, YENV), db: d1(db), body, origin: APP, ip: "203.0.113.7", io: { fetch: fakeFetch() }, ctx: { waitUntil() {} } };
  const res = await begenH(c, { user: { ...user }, site: SMC, P: { plan: user.plan } });
  return { status: res.status, body: await res.json() };
}

test("begen temel akış: beğen → listede; tekrar beğen idempotent; kaldır → listeden çıkar; 200 sınırı 409 begeni_dolu", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 3, p);
  kod(db, 3, p, 2, { teknik: "par" }); kod(db, 3, p, 4, { teknik: "dot" }); kod(db, 3, p, 5, { teknik: "par" });
  db.prepare("INSERT INTO brand_voice (user_id, site, sector) VALUES (3, ?, '  SaaS Yazılım ')").run(SMC);
  let r = await bg(db, { proje_id: p, baslik: "Haftalık rapor", tarz: "neon" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.begen, r.body.yeni, r.f.llm, r.f.ts], [true, true, 0, 0]);
  const s = begeniSatir(db, 3, p);
  assert.deepEqual([s.gorsel_dil, s.tarz, s.teknikler, s.sektor, s.baslik], ["hy", "neon", "par,dot", "saas yazılım", "Haftalık rapor"]);
  assert.equal(JSON.parse(s.kod_idler).length, 3);
  r = await liste(db);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.liste.map(x => [x.proje_id, x.baslik, x.gorsel_dil.kod, x.gorsel_dil.ad, x.tarz, x.teknikler.join(",")]),
    [[p, "Haftalık rapor", "hy", "Hareketli Yazı", "neon", "par,dot"]]);
  assert.equal(r.body.sonraki, null);
  assert.equal((await liste(db, { dil: "en" })).body.liste[0].gorsel_dil.ad, "Kinetic Type");
  r = await bg(db, { proje_id: p, baslik: "başka" });
  assert.deepEqual([r.status, r.body.yeni], [200, false]);
  assert.equal(begeniSatir(db, 3, p).baslik, "Haftalık rapor");
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_begeni"), 1);
  r = await bg(db, { proje_id: p, begen: false });
  assert.deepEqual([r.status, r.body.begen], [200, false]);
  assert.deepEqual((await liste(db)).body.liste, []);
  // 200 sınırı: dolu listeye yeni beğeni 409; satır yazılmaz, otomatik silme yok
  const ins = db.prepare("INSERT INTO aivideo_begeni (user_id, proje_id, gorsel_dil, sektor, created_at) VALUES (3, ?, 'hy', '', ?)");
  for (let i = 0; i < AV.BEGENI_MAX; i++) ins.run(`dolu-${String(i).padStart(4, "0")}`, 1000 + i);
  r = await bg(db, { proje_id: p });
  assert.deepEqual([r.status, r.body.error, r.body.max], [409, "begeni_dolu", 200]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_begeni WHERE user_id = 3"), 200);
  // sayfalama: 50'lik, created_at DESC, imleç tekrar ve kayıp vermez
  const gorulen = [];
  let once;
  for (let i = 0; i < 5; i++) {
    r = await liste(db, once ? { once } : {});
    gorulen.push(...r.body.liste.map(x => x.proje_id));
    assert.ok(r.body.liste.length <= 50);
    once = r.body.sonraki;
    if (!once) break;
  }
  assert.equal(gorulen.length, 200);
  assert.equal(new Set(gorulen).size, 200);
  assert.equal(gorulen[0], "dolu-0199");
  assert.equal((await liste(db, { once: "x" })).status, 400);
});

test("tekil beğenen, aç-kapa", async () => {
  const db = freshDb(), p = proje(), p2 = proje();
  const k1 = kutup(db), k2 = kutup(db, { teknik: "dot" });
  gorsel(db, 3, p); gorsel(db, 3, p2);
  kod(db, 3, p, 1, { kaynak: "kutuphane", kutuphane_id: k1 }); kod(db, 3, p, 2, { kaynak: "kutuphane", kutuphane_id: k2, teknik: "dot" });
  kod(db, 3, p2, 1, { kaynak: "kutuphane", kutuphane_id: k1 });
  // aynı hesap 50 kez beğen/kaldır: kod başına beğenen en çok 1
  for (let i = 0; i < 50; i++) {
    let r = await bg(db, { proje_id: p });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual([begenen(db, k1), begenen(db, k2)], [1, 1]);
    r = await bg(db, { proje_id: p, begen: false });
    assert.equal(r.status, 200);
    assert.deepEqual([begenen(db, k1), begenen(db, k2)], [0, 0]);
  }
  await bg(db, { proje_id: p }); await bg(db, { proje_id: p });
  assert.deepEqual([begenen(db, k1), begenen(db, k2)], [1, 1]);
  const sinyal = one(db, "SELECT * FROM aivideo_kutuphane_begenen WHERE kutuphane_id = ?", k1);
  assert.deepEqual([sinyal.user_id, sinyal.ucretli], [3, 1]);
  // iki projesi aynı kodu kullanan hesap: birini kaldırınca sinyal kalır, ikisini de kaldırınca silinir (json_each)
  await bg(db, { proje_id: p2 });
  assert.equal(begenen(db, k1), 1);
  await bg(db, { proje_id: p, begen: false });
  assert.deepEqual([begenen(db, k1), begenen(db, k2)], [1, 0]);
  await bg(db, { proje_id: p2, begen: false });
  assert.equal(begenen(db, k1), 0);
  // ikinci uygun hesap (pro) aynı kodu beğenince 2 olur
  gorsel(db, 6, "proje-pro-0001");
  kod(db, 6, "proje-pro-0001", 1, { kaynak: "kutuphane", kutuphane_id: k1 });
  await bg(db, { proje_id: p }); await bg(db, { proje_id: "proje-pro-0001" }, { who: "P" });
  assert.equal(begenen(db, k1), 2);
  // günlük 'avl' sınırı 200 → 429 (bu testte 104 çağrı yapıldı; tavan dolana dek)
  let son;
  for (let i = 0; i < 200 && (!son || son.status === 200); i++) son = await bg(db, { proje_id: p });
  assert.deepEqual([son.status, son.body.error], [429, "daily_limit"]);
});

test("uygunluk", async () => {
  const db = freshDb();
  const yeni = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, created_at) VALUES (?, 'y@ornek.test', 'Ad', 'brand', 'x', 'demo', datetime('now', '-1 days'))").run(SMC).lastInsertRowid);
  const eski = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, created_at) VALUES (?, 'z@ornek.test', 'Ad', 'brand', 'x', 'demo', datetime('now', '-8 days'))").run(SMC).lastInsertRowid);
  const k = kutup(db);
  for (const uid of [yeni, eski]) { gorsel(db, uid, `proje-u${uid}-0001`); kod(db, uid, `proje-u${uid}-0001`, 1, { kaynak: "kutuphane", kutuphane_id: k }); }
  // 1 günlük deneme hesabı: beğeni listesine yazılır, sinyal üretmez
  let r = await dogrudan(db, yeni, { mod: "begen", proje_id: `proje-u${yeni}-0001`, begen: true });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(begeniSatir(db, yeni, `proje-u${yeni}-0001`));
  assert.equal(begenen(db, k), 0);
  // 8 günlük deneme hesabı: uygun (yaş ≥ 7), ücretsiz kırılımı 0
  r = await dogrudan(db, eski, { mod: "begen", proje_id: `proje-u${eski}-0001`, begen: true });
  assert.equal(r.status, 200);
  assert.deepEqual({ ...one(db, "SELECT user_id, ucretli FROM aivideo_kutuphane_begenen WHERE kutuphane_id = ?", k) }, { user_id: eski, ucretli: 0 });
  // uygun(): ücretli plan yaştan bağımsız; demo yalnız yaşla; okunamayan tarih uygun değil
  const now = Date.parse("2026-12-16T12:00:00Z");
  assert.deepEqual(uygun({ plan: "basic", created_at: "2026-12-16 11:00:00" }, now), { ucretli: true, uygun: true });
  assert.deepEqual(uygun({ plan: "demo", created_at: "2026-12-10 12:00:00" }, now), { ucretli: false, uygun: false });
  assert.deepEqual(uygun({ plan: "demo", created_at: "2026-12-09 12:00:00" }, now), { ucretli: false, uygun: true });
  assert.deepEqual(uygun({ plan: "demo", created_at: null }, now), { ucretli: false, uygun: false });
  assert.deepEqual(uygun({ plan: null, created_at: "2026-12-16 11:00:00" }, now), { ucretli: false, uygun: false });
  // route demo hesabını 402 ile keser (uygunluk dalına route'tan ulaşılmaz)
  r = await bg(db, { proje_id: proje() }, { who: "D" });
  assert.deepEqual([r.status, r.body.error], [402, "plan"]);
});

test("begen eşleme: kaynak llm kodu kütüphaneye aday girdiyse kutuphane_idler onu içerir; çizilmemiş kod girmez", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 3, p);
  const llmKod = kod(db, 3, p, 1, { kaynak: "llm" });
  const aday = kutup(db, { durum: "aday", kaynak_kod_id: llmKod });
  const kutKod = kutup(db, { teknik: "dot" });
  kod(db, 3, p, 2, { kaynak: "kutuphane", kutuphane_id: kutKod, teknik: "dot" });
  const yalnizLlm = kod(db, 3, p, 3, { kaynak: "llm", teknik: "grd" });  // kütüphaneye girmemiş llm kodu
  const hata = kod(db, 3, p, 4, { durum: "hata", teknik: "wav" });
  const uretildi = kod(db, 3, p, 5, { durum: "uretildi", teknik: "wav" });
  const r = await bg(db, { proje_id: p });
  assert.equal(r.status, 200);
  const s = begeniSatir(db, 3, p);
  assert.deepEqual(JSON.parse(s.kutuphane_idler).sort((a, b) => a - b), [aday, kutKod].sort((a, b) => a - b));
  const kids = JSON.parse(s.kod_idler);
  assert.ok(kids.includes(llmKod) && kids.includes(yalnizLlm));
  assert.ok(!kids.includes(hata) && !kids.includes(uretildi));
  assert.equal(s.teknikler, "par,dot,grd");
  assert.equal(begenen(db, aday), 1);  // aday kod da beğeni toplar (yönetici aday kararında görür)
});

test("begen yetki: başkasının proje_id 404; kod_idler yalnız kendi cizildi kodları; gövdedeki sahte gorsel_dil yok sayılır", async () => {
  const db = freshDb(), p = proje();
  gorsel(db, 1, p, "hy");  // A'nın projesi
  kod(db, 1, p, 1);
  let r = await bg(db, { proje_id: p });  // E başkasının projesini beğenemez
  assert.deepEqual([r.status, r.body.error], [404, "not_found"]);
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_begeni"), 0);
  r = await bg(db, { proje_id: proje() });  // aivideo_gorsel satırı olmayan proje
  assert.equal(r.status, 404);
  // E aynı proje_id ile kendi satırını kurar: A'nın kodları girmez; gövdedeki gorsel_dil okunmaz
  gorsel(db, 3, p, "hy");
  const benim = kod(db, 3, p, 2, { teknik: "dot" });
  r = await bg(db, { proje_id: p, gorsel_dil: "zz", gd: "aa" });
  assert.equal(r.status, 200);
  const s = begeniSatir(db, 3, p);
  assert.deepEqual([s.gorsel_dil, JSON.parse(s.kod_idler)], ["hy", [benim]]);
  // A'nın beğenisi E'nin kaldırmasından etkilenmez
  await bg(db, { proje_id: p }, { who: "A" });
  await bg(db, { proje_id: p, begen: false });
  assert.ok(begeniSatir(db, 1, p));
  // girdi
  for (const [o, field] of [[{ proje_id: "kısa" }, "proje_id"], [{ proje_id: p, begen: "evet" }, "begen"], [{ proje_id: p, baslik: 3 }, "baslik"],
    [{ proje_id: p, tarz: "yok" }, "tarz"], [{ proje_id: p, imza: 5 }, "imza"]]) {
    r = await bg(db, o);
    assert.deepEqual([r.status, r.body.field], [400, field]);
  }
});

test("begen imza: biçimi geçerli ve kart alanı satırla aynıysa aivideo_gorsel.imza güncellenir; değilse satırdaki kullanılır", async () => {
  assert.ok(IMZA_TAM_RE.test(IMZA));
  assert.equal(imzaKart(IMZA), "hy");
  assert.equal(imzaKart("kdr|cf|ko|orta|soru|cta"), null);
  assert.equal(imzaKart("kdr|cf|ko|orta|soru|cta|-|g:HY"), null);
  const db = freshDb(), p = proje(), p2 = proje(), p3 = proje();
  const eski = "kd|cf|ko|sakin|soru|cta|-|g:hy";
  gorsel(db, 3, p, "hy", eski); gorsel(db, 3, p2, "hy", eski); gorsel(db, 3, p3, "hy", eski);
  await bg(db, { proje_id: p, imza: IMZA });
  assert.deepEqual([one(db, "SELECT imza FROM aivideo_gorsel WHERE user_id = 3 AND proje_id = ?", p).imza, begeniSatir(db, 3, p).imza], [IMZA, IMZA]);
  await bg(db, { proje_id: p2, imza: "kdr|cf|ko|orta|soru|cta|-|g:ks" });  // kart farklı
  assert.deepEqual([one(db, "SELECT imza FROM aivideo_gorsel WHERE user_id = 3 AND proje_id = ?", p2).imza, begeniSatir(db, 3, p2).imza], [eski, eski]);
  await bg(db, { proje_id: p3, imza: "bozuk|imza" });
  assert.equal(begeniSatir(db, 3, p3).imza, eski);
});

test("begen/begeniler: bayrak kapalı 404; göç öncesi (0040 yok) 503 migration_pending; kredi ve LLM yok", async () => {
  let db = freshDb(), p = proje();
  gorsel(db, 3, p);
  for (const mod of ["begen", "begeniler"]) {
    const r = await call(db, "/gen/aivideo", { mod, proje_id: p, begen: true }, { who: "E" });
    assert.deepEqual([mod, r.status], [mod, 404]);
  }
  assert.equal(n(db, "SELECT COUNT(*) n FROM aivideo_begeni"), 0);
  db = freshDb({ turev: false });
  let r = await bg(db, { proje_id: p });
  assert.deepEqual([r.status, r.body.error], [503, "migration_pending"]);
  r = await bg(db, { proje_id: p, begen: false });
  assert.deepEqual([r.status, r.body.error], [503, "migration_pending"]);
  r = await liste(db);
  assert.deepEqual([r.status, r.body.error], [503, "migration_pending"]);
  assert.equal(n(db, "SELECT COALESCE(SUM(n), 0) n FROM gen_month"), 0);
});

// ---- hesap silme ve export (plan §1.6) ----
const b64u = b => Buffer.from(b).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
async function pcall(db, method, path, { who = "E", body } = {}) {
  const headers = { "cf-connecting-ip": "10.0.0.1", authorization: `Bearer ${tok(who)}` };
  if (body) headers["content-type"] = "application/json";
  const req = new Request(`https://forms.test${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const res = await platform(req, new URL(req.url), { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" }, APP, async () => {});
  return { status: res.status, body: await res.json() };
}

test("purgeUser dört yeni tabloyu boşaltır", async () => {
  const db = freshDb(), p = proje(), p2 = proje();
  gorsel(db, 3, p, "hy", IMZA); gorsel(db, 6, p2);  // E=3 silinecek; P=6 kalır
  const kid = kutup(db), k1 = kod(db, 3, p, 1, { kaynak: "kutuphane", kutuphane_id: kid });
  db.prepare("UPDATE aivideo_kutuphane SET kaynak_user_id = 3 WHERE id = ?").run(kid);
  let r = await bg(db, { proje_id: p, imza: IMZA, kod_idler: [k1], baslik: "Bahar kampanyası" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  db.prepare("INSERT INTO aivideo_begeni (user_id, proje_id, gorsel_dil, kutuphane_idler, sektor, created_at) VALUES (6, ?, 'hy', ?, 'saas', 1)").run(p2, `[${kid}]`);
  db.prepare("INSERT INTO aivideo_kutuphane_begenen (kutuphane_id, user_id, sektor, ucretli, created_at) VALUES (?, 6, 'saas', 1, 1)").run(kid);
  db.prepare("INSERT INTO aivideo_turev (user_id, proje_id, ebeveyn_id, tur, day, vg, durum, created_at) VALUES (3, 'cocuk-0001', ?, 'gelistir', '2026-12-16', 2, 'tamam', 1)").run(p);
  db.prepare("INSERT INTO aivideo_turev (user_id, proje_id, ebeveyn_id, tur, day, vg, durum, created_at) VALUES (6, 'cocuk-0002', ?, 'benzer', '2026-12-16', 3, 'tamam', 1)").run(p2);
  const TABLOLAR = ["aivideo_gorsel", "aivideo_turev", "aivideo_begeni", "aivideo_kutuphane_begenen"];
  for (const t of TABLOLAR) assert.equal(n(db, `SELECT COUNT(*) n FROM ${t} WHERE user_id = 3`), 1, t);
  assert.equal(begenen(db, kid), 2);

  // export: aivideo_begeni satırları başlıkla gelir; kutuphane_idler (iç sıralama eşlemesi) ve başka hesabın satırı gelmez
  r = await pcall(db, "GET", "/app/export");
  assert.equal(r.status, 200);
  assert.equal(r.body.aivideo_begeni.length, 1);
  const e = r.body.aivideo_begeni[0];
  assert.deepEqual(Object.keys(e).sort(), ["baslik", "created_at", "gorsel_dil", "imza", "kod_idler", "proje_id", "sektor", "tarz", "teknikler"]);
  assert.deepEqual([e.proje_id, e.baslik, e.imza, e.kod_idler], [p, "Bahar kampanyası", IMZA, `[${k1}]`]);
  assert.ok(!JSON.stringify(r.body.aivideo_begeni).includes("kutuphane_idler"));

  // hesap silme: dört tablo bu hesap için boş; öbür hesap dokunulmaz; kütüphane kaydı kalır, kaynak koparılır (F11 davranışı)
  const salt = Buffer.alloc(16, 5), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 3").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  r = await pcall(db, "POST", "/app/account/delete", { body: { password: pw } });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  for (const t of TABLOLAR) {
    assert.equal(n(db, `SELECT COUNT(*) n FROM ${t} WHERE user_id = 3`), 0, t);
    assert.equal(n(db, `SELECT COUNT(*) n FROM ${t} WHERE user_id = 6`), 1, t + " (öbür hesap)");
  }
  assert.equal(begenen(db, kid), 1);  // sıralama silinen hesabın beğenisini kaybeder
  const kut = one(db, "SELECT kaynak_user_id, durum FROM aivideo_kutuphane WHERE id = ?", kid);
  assert.deepEqual([kut.kaynak_user_id, kut.durum], [null, "onayli"]);

  // 0040 yokken: export boş dizi, silme yine 200 (tablo yoksa atlanır)
  const eski = freshDb({ turev: false });
  r = await pcall(eski, "GET", "/app/export");
  assert.deepEqual([r.status, r.body.aivideo_begeni], [200, []]);
});
