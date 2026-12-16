// node --test src/aivideo-f11d5-worker.test.mjs — F11d-5: yaratıcı kip şablon/tarz paketinden bağımsız (src/aivideo.js plan, kartBelirle,
// yaraticiNotr). İstemcinin tarz/kacin'i yaratıcıda kanonu, görsel dil kartını ve film.tarz'ı etkilemez; Benzer ebeveynin tarzını taşımaz;
// standart kip (tarz → gorselSec + kanon) bayt bayt aynı. Palet yaratıcıda kalır. D1 yerine node:sqlite; gerçek ağ yok (sahte fetch).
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
const { TARZ_OTO, YAR_SURUM, mulberry, yaraticiNotr } = AVM;
const { ORNEK_FILM_1, ISTEM_SURUM } = await import("./aivideo-istem.js");
const { gorselSec, gorselTohum } = await import("./aivideo-gorsel-dil.js");
const { generate, genDay } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIG = ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev"].map(n => read(`../migrations/${n}.sql`));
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

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise (vg 30). Göçler 0040 dahil (aivideo_gorsel kart tablosu + begeni).
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of [...BASE, ...MIG]) db.exec(m);
  const u = (ch, plan, lim = null) => {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, ?, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan, lim).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise", '{"linkedin_blog":5,"video_gorsel":30}');
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);

const USAGE = { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 };
const llmOk = obj => ({ status: 200, body: { id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE } });

function fakeFetch(q = []) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      f.llm++;
      f.bodies.push(JSON.parse(init.body));
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      return new Response(JSON.stringify(r.body), { status: r.status });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.llm = 0; f.bodies = [];
  return f;
}
const ortam = (db, extra = {}) => ({
  DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
  GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_YARATICI: "1", ...extra,
});
async function call(db, body, { who = "E", q = [] } = {}) {
  const e = ortam(db), f = fakeFetch(q);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)),
    authorization: `Bearer ${tok(who)}` };
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f };
}

const KONU = "Haftalık raporlama özelliği tek ekranda";
const planBody = (proje_id, o = {}) => ({ mod: "plan", proje_id, konu: KONU, sure: 30, ts: "tok", ...o });
const LLM_YAR2 = () => llmOk({ ...ORNEK_FILM_1, sahneler: ORNEK_FILM_1.sahneler.map((s, i) => ({ ...s, gorsel: `Sahne ${i + 1} kullanıcının yazdığını gösterir` })) });
const stdKanon = (o = {}) => {
  const v = { konu: KONU, kitle: "", amac: "tanitim", ton: "samimi", kaynakli_rakam: "", sablon: "", sure: 30, oran: "9:16", dil: "tr",
    tarz: "oto", kacin: [], palet: "smc-amber", renkler: [], tohum: null, yonetim: null, ...o };
  return [v.konu, v.kitle, v.amac, v.ton, v.kaynakli_rakam, v.sablon, v.sure, v.oran, v.dil, v.tarz, v.kacin, v.palet, v.renkler, v.tohum, v.yonetim];
};
const yarKanon = (o = {}) => [...stdKanon({ amac: "", ton: "", ...o }), "yaratici", YAR_SURUM];
const planHash = kanon => sha(`${ISTEM_SURUM}|plan|claude-sonnet-5-5|${JSON.stringify(kanon)}`);
const hashOf = (db, p) => one(db, "SELECT istem_hash FROM aivideo_sonuc WHERE proje_id = ?", p)?.istem_hash;
const kartOf = r => r.body.gorsel_dil?.kod ?? r.body.film?.gorsel_dil?.kod ?? r.body.film?.gorsel_dil;

// Tarz önceliği karar verseydi farklı kart çıkacak bir proje: test ayırt edici olsun (eski kodda yaratıcı kart tarza göre değişirdi).
async function ayirtediciProje(uid = 3) {
  const day = genDay();
  for (let i = 0; i < 500; i++) {
    const p = `f11d5-${String(i).padStart(6, "0")}`, t = await gorselTohum(uid, p, day);
    const yok = gorselSec(mulberry(t), { haric: [] }), neon = gorselSec(mulberry(t), { haric: [], tarz: "neon" }),
      kin = gorselSec(mulberry(t), { haric: [], tarz: "kinetik" }), veri = gorselSec(mulberry(t), { haric: [], tarz: "veri" });
    if (yok !== neon && yok !== kin && neon !== veri) return { p, t, yok, neon, kin, veri };
  }
  throw new Error("ayırt edici proje bulunamadı");
}

test("yaraticiNotr saf: tarz oto, kacin boş; öteki alanlar (palet dahil) aynı, girdi değişmez", () => {
  const v = { konu: "k", tarz: "neon", kacin: ["kinetik"], palet: "gece", renkler: ["#112233"], kip: "yaratici", yonetim: { sahne_sayisi: 7 } };
  const kopya = structuredClone(v), n = yaraticiNotr(v);
  assert.notEqual(n, v);
  assert.deepEqual(v, kopya, "girdi değişmedi");
  assert.deepEqual(n, { ...kopya, tarz: TARZ_OTO, kacin: [] });
  assert.equal(TARZ_OTO, "oto");
});

test("yaratıcı: farklı tarz (neon/kinetik) ve kacin → aynı kanon, aynı kart (tarzsız gorselSec), aynı istem, film.tarz minimal", async () => {
  const { p, t, yok, neon, kin } = await ayirtediciProje();
  const sonuc = [];
  for (const o of [{ tarz: "neon", kacin: ["kinetik"] }, { tarz: "kinetik", kacin: ["neon", "veri"] }, {}]) {
    const db = freshDb();
    const r = await call(db, planBody(p, { kip: "yaratici", ...o }), { q: [LLM_YAR2()] });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(r.body.kip, "yaratici");
    assert.equal(r.body.film.tarz, "minimal", `${JSON.stringify(o)}: film.tarz nötr`);
    assert.equal(hashOf(db, p), planHash(yarKanon()), `${JSON.stringify(o)}: kanon [..., "oto", [], ...]`);
    assert.equal(kartOf(r), yok, `${JSON.stringify(o)}: kart tarzsız gorselSec ile (neon ${neon}, kinetik ${kin} değil)`);
    sonuc.push({ kart: kartOf(r), msj: JSON.stringify(r.f.bodies[0].messages), sistem: JSON.stringify(r.f.bodies[0].system) });
  }
  assert.ok(sonuc.every(s => s.kart === sonuc[0].kart && s.msj === sonuc[0].msj && s.sistem === sonuc[0].sistem));
  assert.equal(yok, gorselSec(mulberry(t), {}), "tarz verilmemesi = tüm havuz");
  // aynı veritabanında ikinci (farklı tarz/kacin) istek ilk isteğin önbelleğinden döner: anahtar tarzdan bağımsız
  const db = freshDb();
  const r1 = await call(db, planBody(p, { kip: "yaratici", tarz: "neon" }), { q: [LLM_YAR2()] });
  db.prepare("DELETE FROM gen_usage WHERE kind = 'avyt'").run();
  const r2 = await call(db, planBody(p, { kip: "yaratici", tarz: "brutal", kacin: ["pop"] }));
  assert.deepEqual([r1.f.llm, r2.status, r2.f.llm, r2.body.onbellek], [1, 200, 0, true]);
  assert.equal(r2.body.film.tarz, "minimal");
  assert.equal(kartOf(r2), kartOf(r1));
});

test("yaratıcı: palet renk tercihi olarak kalır (kanona girer, filme yansır)", async () => {
  const { p } = await ayirtediciProje();
  const db = freshDb();
  const r = await call(db, planBody(p, { kip: "yaratici", palet: "gece", tarz: "neon" }), { q: [LLM_YAR2()] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.film.palet, "gece");
  assert.equal(r.body.film.tarz, "minimal");
  assert.equal(hashOf(db, p), planHash(yarKanon({ palet: "gece" })));
  assert.notEqual(planHash(yarKanon({ palet: "gece" })), planHash(yarKanon()));
});

test("standart: tarz gorselSec'e ve kanona girer; kanon bayt bayt F10/F11 ile aynı", async () => {
  const { p, t, neon, veri, yok } = await ayirtediciProje();
  // kanon dizgisi sabit (F10 biçimi): tarz sabitken kacin anahtara girmez, oto'da girer
  assert.equal(JSON.stringify(stdKanon({ tarz: "neon" })),
    '["Haftalık raporlama özelliği tek ekranda","","tanitim","samimi","",""' + ',30,"9:16","tr","neon",[],"smc-amber",[],null,null]');
  for (const [o, kanon, kart] of [
    [{ tarz: "neon", kacin: ["kinetik"] }, stdKanon({ tarz: "neon" }), neon],
    [{ tarz: "veri" }, stdKanon({ tarz: "veri" }), veri],
    [{ kacin: ["neon"] }, stdKanon({ kacin: ["neon"] }), yok],
  ]) {
    const db = freshDb();
    const r = await call(db, planBody(p, o), { q: [llmOk(ORNEK_FILM_1)] });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.notEqual(r.body.kip, "yaratici");
    assert.equal(hashOf(db, p), planHash(kanon), `${JSON.stringify(o)}: standart kanon`);
    assert.equal(kartOf(r), kart, `${JSON.stringify(o)}: kart gorselSec(…, { tarz }) ile`);
    assert.equal(kart, gorselSec(mulberry(t), { haric: [], ...(o.tarz ? { tarz: o.tarz } : {}) }));
    if (o.tarz) assert.equal(r.body.film.tarz, o.tarz, "kullanıcının sabit tarzı standartta korunur");
  }
});

// ---- Benzerini yap: ebeveynin (beğeni) tarzı taşınmaz ----
const IMZA = "kdr|cf|ko|orta|soru|cta|-|g:hy";
function ebeveyn(db, p, tarz) {
  db.prepare("INSERT INTO aivideo_gorsel (user_id, proje_id, gorsel_dil, kip, tohum, imza, konu_iz, ebeveyn_id, created_at) VALUES (3, ?, 'hy', 'yaratici', 7, ?, 'abcd', NULL, ?)")
    .run(p, IMZA, Date.now());
  for (const [i, teknik] of [[2, "par"], [4, "dot"]])
    db.prepare("INSERT INTO aivideo_sahne_kod (user_id, proje_id, sahne_i, teknik, kaynak, kutuphane_id, kod, boyut, durum, created_at) VALUES (3, ?, ?, ?, 'llm', NULL, 'y.kod()', 7, 'cizildi', ?)")
      .run(p, i, teknik, Date.now());
  db.prepare("INSERT INTO aivideo_yaratici (user_id, proje_id, day, vg, ozel_plan, atama, created_at) VALUES (3, ?, '2026-12-01', 3, 2, ?, ?)")
    .run(p, JSON.stringify({ v: 1, oran: "1:1", dil: "tr", iz: ["eski"], s: [
      { sahne_i: 2, teknik: "par", kaynak: "llm", yedek_tur: "data", bolum: "build", sure: 4, veri: { baslik: 14, metinler: [12], sayilar: 3, etiketler: [4, 5, 4] } },
      { sahne_i: 4, teknik: "dot", kaynak: "llm", yedek_tur: "diagram", bolum: "peak", sure: 4, veri: { baslik: 14, metinler: [], sayilar: 0, etiketler: [] } }] }), Date.now());
  db.prepare(`INSERT INTO aivideo_begeni (user_id, proje_id, gorsel_dil, imza, tarz, teknikler, kod_idler, kutuphane_idler, sektor, baslik, created_at)
    VALUES (3, ?, 'hy', ?, ?, 'par,dot', '[]', '[]', '', 'Haftalık rapor', ?)`).run(p, IMZA, tarz, Date.now());
}
const LLM_YAR = () => llmOk({ ...ORNEK_FILM_1, ozel_aday: [2, 4] });

test("benzer: ebeveynin tarzı (neon/kinetik) ve gövde tarzı yaratıcı plana taşınmaz; kanon ve istem aynı, film.tarz minimal", async () => {
  const p = "ebeveyn-f11d5-1", sonuc = [];
  for (const [bt, govdeTarz] of [["neon", undefined], ["kinetik", "veri"], ["neon", "brutal"]]) {
    const db = freshDb();
    ebeveyn(db, p, bt);
    const r = await call(db, { mod: "benzer", ebeveyn_id: p, konu: "Yeni ürün lansmanı duyurusu", sure: 30, ts: "tok", ...(govdeTarz ? { tarz: govdeTarz } : {}) }, { q: [LLM_YAR()] });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.deepEqual([r.body.kip, r.body.ebeveyn_id, r.body.film.tarz], ["yaratici", p, "minimal"], `ebeveyn ${bt}`);
    assert.equal(r.body.gorsel_dil?.kod ?? "hy", "hy", "kart ebeveynden");
    const h = hashOf(db, r.body.proje_id);
    assert.match(h, /^[0-9a-f]{64}$/);
    sonuc.push({ h, msj: JSON.stringify(r.f.bodies[0].messages) });
  }
  assert.ok(sonuc.every(s => s.h === sonuc[0].h), "plan kanonu ebeveyn/gövde tarzından bağımsız");
  assert.ok(sonuc.every(s => s.msj === sonuc[0].msj), "istem aynı");
});
