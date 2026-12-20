// node --test src/aivideo-viral-yaratici-sunucu.test.mjs — Yaratıcı + Viral birlikte (#921 karşılıklı dışlama kalktı): sunucu.
// Kapsam: kip:'yaratici' + viral:true → yaratıcı istemi + VIRAL_YAR_EK + kancalı şema + hakem; iki düşüm (vg_yar kredi + 1 viral hak),
// hata → ikisi de iade; bayraklardan biri kapalı → 404; viral tip/kip hataları → 400 field viral; ayrı önbellek anahtarı (VIRAL_YAR_SURUM);
// isabet de viral hak ister (tekrar:true), hak yoksa 402 viral_hak ve kredi düşmez; istem baytları (düz yaratıcı aynı).
// D1 yerine node:sqlite; gerçek ağ yok, ücretli LLM çağrısı yok.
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
const I = await import("./aivideo-istem.js");
const VK = await import("./aivideo-viral-kanca.js");
const { HAKEM_MODEL } = await import("./gonderi-hakem.js");
const { krediAyar } = await import("./aivideo-sahne.js");
const { viralKredi } = await import("./aivideo-viral-kota.js");
const { planLimits } = await import("./plans.js");
const { generate } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M = n => read(`../migrations/${n}.sql`);
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(M);
const sha = t => createHash("sha256").update(typeof t === "string" ? t : JSON.stringify(t)).digest("hex");

function d1(db) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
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
const tok = ch => ch.repeat(43);

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise, D=4 demo, T=5 demo (deneme bitti), P=6 pro
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of BASE) db.exec(m);
  for (const n of ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan", "0042_aivideo_puan_ogren", "0044_aivideo_bakiye"]) db.exec(M(n));
  const u = (ch, plan, created = "datetime('now')") => {
    const id = Number(db.prepare(`INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', ?, NULL, ${created})`)
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, plan).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
    return id;
  };
  u("A", "basic"); u("B", "basic"); u("E", "enterprise"); u("D", "demo"); u("T", "demo", "datetime('now', '-20 days')"); u("P", "pro");
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const one = (db, sql, ...a) => db.prepare(sql).get(...a);
const n = (db, sql, ...a) => Number(one(db, sql, ...a)?.n ?? 0);
const hesap = (db, id) => { const u = { ...one(db, "SELECT id, plan, plan_limits, created_at FROM users WHERE id = ?", id) }; return { user: u, P: planLimits(u, Date.now()) }; };

const USAGE = { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 };
const llmOk = (obj, extra = {}) => ({ status: 200, body: { id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE, ...extra } });
const BUSY = { status: 529, body: { type: "error", error: { type: "overloaded_error" } }, headers: { "retry-after": "0" } };

function fakeFetch(q = []) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      f.llm++;
      f.bodies.push(JSON.parse(init.body));
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      return new Response(JSON.stringify(r.body), { status: r.status, headers: r.headers || {} });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.llm = 0; f.bodies = [];
  return f;
}
const VIRAL_ENV = { AIVIDEO_F18: JSON.stringify({ viral: "1" }) };
function ortam(db, extra = {}) {
  return {
    DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
    GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", ...extra,
  };
}
async function call(db, body, { who = "A", q = [], env = {} } = {}) {
  const e = ortam(db, env), f = fakeFetch(q);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f };
}
let pN = 0;
const proje = () => `vyar-${String(++pN).padStart(6, "0")}`;
const planBody = (o = {}) => ({ mod: "plan", proje_id: proje(), konu: "Haftalık raporlama özelliği tek ekranda", sure: 30, ts: "tok", ...o });
const KANCALAR = ["Haftalık rapor neden hep cuma akşamı biter?", "Raporu yazan değil okuyan kazanır", "Tek ekranda haftalık rapor: neyi atladık?", "Pazartesi toplantısını beş dakikaya indir"];
const FILM_K = (k = KANCALAR) => ({ ...structuredClone(I.ORNEK_FILM_1), kancalar: k });
// hakem: 3. aday (i=2) en yüksek ağırlıklı puan, 2. (i=1) ikinci
const HAKEM = { adaylar: [{ i: 0, L1: 3, L2: 3, L3: 3 }, { i: 1, L1: 4, L2: 2, L3: 4 }, { i: 2, L1: 5, L2: 3, L3: 5 }, { i: 3, L1: 2, L2: 5, L3: 2 }] };
const ozellik = (db, f) => n(db, "SELECT COUNT(*) AS n FROM llm_usage WHERE feature = ?", f);
const dahil = async (db, id) => (await viralKredi({ db: d1(db), env: { ...VIRAL_ENV, GEN_SALT: "s" } }, hesap(db, id))).dahil_kalan;

const YAR_ENV = { ...VIRAL_ENV, AIVIDEO_YARATICI: "1" };
const K = krediAyar({});
const vgAy = db => n(db, "SELECT n FROM gen_month WHERE user_id = 6 AND kind = 'vg'");
const hashOf = (db, p) => one(db, "SELECT istem_hash FROM aivideo_sonuc WHERE proje_id = ?", p)?.istem_hash;
const mesaj = b => JSON.stringify(b.messages);
const yv = (o = {}) => planBody({ kip: "yaratici", viral: true, ...o });

test("istem: VIRAL_YAR_SURUM avv1-y1; düz yaratıcı mesajında viral ek yok; birleşik mesaj = düz mesaj + VIRAL_YAR_EK + kapanış", () => {
  assert.equal(VK.VIRAL_YAR_SURUM, "avv1-y1");
  assert.notEqual(VK.VIRAL_YAR_SURUM, VK.VIRAL_ISTEM_SURUM);
  assert.equal(AVM.YAR_SURUM, "av1.3-y7", "yaratıcı istem sürümü değişmedi");
  const b = { konu: "Haftalık rapor", kitle: "", amac: "", ton: "", kaynakli_rakam: "", sure: 30, oran: "9:16", dil: "tr", yapi: { sahne: 10, alt: 8, ust: 12 } };
  const duz = I.planMesajiYar(b), vir = VK.planMesajiYarViral(b);
  assert.ok(!duz.includes(VK.VIRAL_YAR_EK));
  assert.ok(vir.includes(VK.VIRAL_YAR_EK));
  assert.ok(vir.endsWith("\nSMC-AV v1 JSON'u üret."));
  assert.ok(duz.endsWith("\nSMC-AV v1 JSON'u üret."));
  assert.equal(vir, duz.slice(0, -"\nSMC-AV v1 JSON'u üret.".length) + VK.VIRAL_YAR_EK + "\nSMC-AV v1 JSON'u üret.");
});

test("Pro (P) yaratıcı + viral: yaratıcı istem + viral ek + kancalı şema + hakem; iki düşüm (vg_yar kredi + dahil viral hak); kip yaratici", async () => {
  const db = freshDb();
  assert.equal(await dahil(db, 6), 1);
  const r = await call(db, yv(), { who: "P", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: YAR_ENV });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.f.llm, 2);
  const [p, h] = r.f.bodies;
  assert.deepEqual(p.system, JSON.parse(JSON.stringify(I.SISTEM_YAR_BLOK)), "sistem bloğu yaratıcıyla aynı (önbellek)");
  assert.ok(mesaj(p).includes(JSON.stringify(VK.VIRAL_YAR_EK).slice(1, -1)), "kullanıcı mesajında viral ek");
  assert.ok("kancalar" in p.output_config.format.schema.properties);
  assert.ok(p.output_config.format.schema.required.includes("kancalar"));
  assert.equal(h.model, HAKEM_MODEL);
  assert.equal(r.body.kip, "yaratici");
  assert.deepEqual(r.body.viral, { kaynak: "dahil" });
  assert.equal(r.body.film.kip, "viral");
  assert.equal(r.body.film.kancalar, undefined, "aday listesi istemciye gitmez");
  assert.deepEqual(r.body.film.sahneler[0].satirlar, VK.kancaBol(KANCALAR[2]), "hakem kazananı 1. sahnede");
  assert.deepEqual(r.body.kanca_b, VK.kancaBol(KANCALAR[1]));
  assert.ok(r.body.ozel, "yaratıcı özel sahne ataması var");
  assert.equal(r.body.charged, true);
  assert.equal(r.body.kredi.harcanan, K.vg_yar * K.birim, "yaratıcı kredisi düştü");
  assert.equal(vgAy(db), K.vg_yar);
  assert.equal(await dahil(db, 6), 0, "1 viral hak düştü");
  assert.equal(ozellik(db, "aivideo_plan_yar"), 1);
  assert.equal(ozellik(db, "aivideo_viral_hakem"), 1);
  assert.equal(ozellik(db, "aivideo_plan_viral"), 0, "yaratıcı+viral plan yaratıcı satırına yazılır");
  assert.equal(ozellik(db, "aivideo_plan"), 0);
  const k3 = r.body.uyarilar.find(u => u.kod === "viral_sahne_uzun");
  if (k3) assert.deepEqual(k3.sahneler, VK.uzunSahneler(r.body.film));
});

test("yaratıcı + viral hata (LLM meşgul / geçersiz çıktı) → kredi ve viral hak birlikte iade", async () => {
  const db = freshDb();
  for (const q of [[BUSY], [llmOk({ bozuk: true })]]) {
    const r = await call(db, yv(), { who: "P", q, env: YAR_ENV });
    assert.ok(r.status === 422 || r.status >= 500, `${r.status} ${JSON.stringify(r.body)}`);
    assert.equal(r.body.ok, false);
    assert.equal(r.body.charged, false);
    assert.deepEqual(r.body.viral, { iade: true });
    assert.equal(r.body.kredi.harcanan, 0);
    assert.equal(vgAy(db), 0, "kredi iade");
    assert.equal(await dahil(db, 6), 1, "viral hak iade");
  }
});

test("bayraklar: viral kapalı (yalnız AIVIDEO_YARATICI) → 404; yaratıcı kapalı (yalnız viral) → 404; LLM yok, düşüm yok", async () => {
  const db = freshDb();
  const a = await call(db, yv(), { who: "P", env: { AIVIDEO_YARATICI: "1" } });
  assert.equal(a.status, 404, JSON.stringify(a.body));
  assert.equal(a.f.llm, 0);
  const b = await call(db, yv(), { who: "P", env: VIRAL_ENV });
  assert.equal(b.status, 404, JSON.stringify(b.body));
  assert.equal(b.f.llm, 0);
  assert.equal(vgAy(db), 0);
  assert.equal(await dahil(db, 6), 1);
});

test("alan hataları: viral boolean değilse 400 field viral; viral:true kipsiz (standart) 400; viral:false yaratıcı = düz yaratıcı", async () => {
  const db = freshDb();
  for (const viral of ["1", 1, "true", {}, []]) {
    const r = await call(db, planBody({ kip: "yaratici", viral }), { who: "P", env: YAR_ENV });
    assert.equal(r.status, 400, `${JSON.stringify(viral)} ${JSON.stringify(r.body)}`);
    assert.equal(r.body.field, "viral");
    assert.equal(r.f.llm, 0);
  }
  const s = await call(db, planBody({ viral: true }), { who: "P", env: YAR_ENV });
  assert.equal(s.status, 400);
  assert.equal(s.body.field, "viral");
  const d = await call(db, planBody({ kip: "yaratici", viral: false }), { who: "P", q: [llmOk(I.ORNEK_FILM_1)], env: YAR_ENV });
  assert.equal(d.status, 200, JSON.stringify(d.body));
  assert.equal(d.f.llm, 1, "hakem yok");
  assert.ok(!mesaj(d.f.bodies[0]).includes(JSON.stringify(VK.VIRAL_YAR_EK).slice(1, -1)));
  assert.ok(!("kancalar" in d.f.bodies[0].output_config.format.schema.properties));
  assert.equal(d.body.kip, "yaratici");
  assert.equal(d.body.viral, undefined);
  assert.notEqual(d.body.film.kip, "viral");
  assert.equal(await dahil(db, 6), 1, "düz yaratıcı viral hakkı düşmez");
});

test("önbellek anahtarı: aynı gövde viralli/viralsiz ve düz viral ayrı istem_hash", async () => {
  const db = freshDb(), ortakGovde = { konu: "Aynı konu, aynı gövde", sure: 30 };
  const p1 = proje(), p2 = proje(), p3 = proje();
  const a = await call(db, { ...planBody({ kip: "yaratici", ...ortakGovde }), proje_id: p1 }, { who: "B", q: [llmOk(I.ORNEK_FILM_1)], env: YAR_ENV });
  const b = await call(db, { ...planBody({ kip: "yaratici", viral: true, ...ortakGovde }), proje_id: p2 }, { who: "B", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: YAR_ENV });
  const c = await call(db, { ...planBody({ kip: "viral", ...ortakGovde }), proje_id: p3 }, { who: "B", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: YAR_ENV });
  for (const r of [a, b, c]) assert.equal(r.status, 200, JSON.stringify(r.body));
  const [h1, h2, h3] = [hashOf(db, p1), hashOf(db, p2), hashOf(db, p3)];
  assert.ok(h1 && h2 && h3);
  assert.equal(new Set([h1, h2, h3]).size, 3);
  assert.deepEqual(b.body.viral, { kaynak: "yonetim" });
  assert.equal(b.body.kip, "yaratici");
});

test("isabet: aynı proje ikinci kez önbellekten (LLM yok, kredi yok) ama viral hak ister (tekrar:true); yeni projede hak yoksa 402 viral_hak, kredi düşmez", async () => {
  const db = freshDb(), body = yv();
  const r = await call(db, body, { who: "P", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: YAR_ENV });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const vg1 = vgAy(db);
  const t = await call(db, body, { who: "P", env: YAR_ENV });
  assert.equal(t.status, 200, JSON.stringify(t.body));
  assert.equal(t.body.onbellek, true);
  assert.equal(t.f.llm, 0);
  assert.equal(t.body.kip, "yaratici");
  assert.equal(t.body.viral.tekrar, true);
  assert.deepEqual(t.body.kanca_b, r.body.kanca_b);
  assert.equal(t.body.film.kip, "viral");
  assert.equal(t.body.kredi.harcanan, 0);
  assert.equal(vgAy(db), vg1, "isabet kredi düşmez");
  const y = await call(db, yv(), { who: "P", env: YAR_ENV });
  assert.equal(y.status, 402, JSON.stringify(y.body));
  assert.equal(y.body.error, "viral_hak");
  assert.equal(y.f.llm, 0);
  assert.equal(vgAy(db), vg1, "viral hak yoksa yaratıcı kredisi de geri");
  // düz yaratıcı (viralsiz) aynı projede: viral hak gerekmez
  const d = await call(db, yv({ viral: false }), { who: "P", q: [llmOk(I.ORNEK_FILM_1)], env: YAR_ENV });
  assert.equal(d.status, 200, JSON.stringify(d.body));
});

test("isabet: viral hak düşümü istisna atarsa (D1 hatası) ayrılan 'avyt' yeniden plan hakkı geri verilir", async () => {
  const db = freshDb(), body = yv();
  const r = await call(db, body, { who: "P", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: YAR_ENV });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const avyt = () => n(db, "SELECT COALESCE(SUM(n), 0) AS n FROM gen_usage WHERE kind = 'avyt'");
  assert.equal(avyt(), 0);
  db.exec("CREATE TRIGGER vr_patla BEFORE INSERT ON gen_usage WHEN NEW.kind = 'vr?' BEGIN SELECT RAISE(ABORT, 'D1 geçici hata'); END");
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", headers: { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7",
    "content-length": String(Buffer.byteLength(text)), authorization: `Bearer ${tok("P")}` }, body: text });
  let hata = null, res = null;
  try { res = await generate(req, new URL(req.url), ortam(db, YAR_ENV), APP, ctx, { fetch: fakeFetch() }); } catch (e) { hata = e; }
  await Promise.all(pending.splice(0));
  assert.ok(hata || (res && res.status >= 500), "istek başarısız olmalı");
  db.exec("DROP TRIGGER vr_patla");
  assert.equal(avyt(), 0, "avyt ayrımı iade edilir (hak kaybolmaz)");
});

test("revize: yaratıcı + viral filmin sahnesi yaratıcı kiple revize edilir (viral alan gerekmez, hak düşmez)", async () => {
  const db = freshDb(), body = yv();
  const r = await call(db, body, { who: "P", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: YAR_ENV });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const f = r.body.film, i = 1, s = structuredClone(f.sahneler[i]);
  if (s.ozel?.kod) delete s.ozel.kod;  // istemci gibi: kod revizeye gitmez
  const rv = { mod: "revize", proje_id: body.proje_id, kip: "yaratici", talimat: "İkinci sahneyi kısalt", ts: "tok", sahneler: [{ i, sahne: s }],
    film_ozet: { baslik: f.baslik, bpm: f.bpm, sure: 30, dil: f.dil, palet: f.palet, tarz: f.tarz, sahne_sayisi: f.sahneler.length } };
  const yedek = { ...I.ORNEK_FILM_1.sahneler[1], satirlar: ["Kısa ve net"] };
  const vgOnce = vgAy(db);
  const x = await call(db, rv, { who: "P", q: [llmOk({ sahneler: [{ i, sahne: yedek }] })], env: YAR_ENV });
  assert.equal(x.status, 200, JSON.stringify(x.body));
  assert.equal(x.body.ok, true);
  assert.equal(x.body.sahneler.length, 1);
  assert.equal(x.body.charged, false);
  assert.equal(vgAy(db), vgOnce);
  assert.equal(await dahil(db, 6), 0, "revize ikinci viral hak düşmez");
});
