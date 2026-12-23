// node --test src/aivideo-f18-3-viral.test.mjs — F18-3 viral kip: kanca adayları + Sonnet hakem + B kancası (plan §2 A1/A3).
// Kapsam: VIRAL_ISTEM_SURUM, viral olmayan istem baytları origin/main ile aynı (sha256), FILM_SEMA_VIRAL, planMesajiViral,
// kanca temizliği/bölme, hakem şeması + ayrıştırma + yedek (hata / geçersiz / tavan / <2 aday), /gen/aivideo viral plan uçtan uca
// (bayrak 404, yönetim sınırsız, Pro dahil hak düşer, hata → iade, basic 402, demo 403, llm_usage satırları, K3 uyarısı),
// viral kipte logo 1,0 sn (standart 1,5 aynı), istemci (kip anahtarı, B kancası değişimi, hata metinleri, ?v pinleri).
// D1 yerine node:sqlite; gerçek ağ yok, ücretli LLM çağrısı yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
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
const { SAHNE_YAR_SURUM } = await import("./aivideo-sahne-istem.js");
const { HAKEM_MODEL } = await import("./gonderi-hakem.js");
const { viralKredi } = await import("./aivideo-viral-kota.js");
const { planLimits } = await import("./plans.js");
const { MALIYET_ETIKET } = await import("./aivideo-yonetim.js");
const { generate, genDay } = await import("./generate.js");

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
const proje = () => `viral-${String(++pN).padStart(6, "0")}`;
const planBody = (o = {}) => ({ mod: "plan", proje_id: proje(), konu: "Haftalık raporlama özelliği tek ekranda", sure: 30, ts: "tok", ...o });
const KANCALAR = ["Haftalık rapor neden hep cuma akşamı biter?", "Raporu yazan değil okuyan kazanır", "Tek ekranda haftalık rapor: neyi atladık?", "Pazartesi toplantısını beş dakikaya indir"];
const FILM_K = (k = KANCALAR) => ({ ...structuredClone(I.ORNEK_FILM_1), kancalar: k });
// hakem: 3. aday (i=2) en yüksek ağırlıklı puan, 2. (i=1) ikinci
const HAKEM = { adaylar: [{ i: 0, L1: 3, L2: 3, L3: 3 }, { i: 1, L1: 4, L2: 2, L3: 4 }, { i: 2, L1: 5, L2: 3, L3: 5 }, { i: 3, L1: 2, L2: 5, L3: 2 }] };
const ozellik = (db, f) => n(db, "SELECT COUNT(*) AS n FROM llm_usage WHERE feature = ?", f);
const dahil = async (db, id) => (await viralKredi({ db: d1(db), env: { ...VIRAL_ENV, GEN_SALT: "s" } }, hesap(db, id))).dahil_kalan;

// ---- sürüm + bayt eşitliği ----
test("VIRAL_ISTEM_SURUM avv1; standart/yaratıcı/sahne istem sürümleri değişmedi", () => {
  assert.equal(VK.VIRAL_ISTEM_SURUM, "avv1");
  assert.equal(I.ISTEM_SURUM, "av1.4");
  assert.equal(AVM.YAR_SURUM, "av1.3-y7");
  assert.equal(SAHNE_YAR_SURUM, "av-sahne15-y");
});

const BRIF = { konu: "Muhasebe yazılımımızın yeni e-fatura özelliği", kitle: "KOBİ sahipleri", amac: "tanitim", ton: "samimi", kaynakli_rakam: "", sablon: "otomatik", sure: 30, oran: "9:16", dil: "tr", palet: "smc-amber", tarz: "oto", kacin: [] };
test("viral olmayan istem baytları origin/main (6c191472) ile aynı: SISTEM_BLOK, SISTEM_YAR_BLOK, planMesaji(±platform), planMesajiYar, FILM_SEMA", () => {
  assert.equal(sha(I.SISTEM_BLOK), "242f1b67a9b3f8ef74beffb2ead7d837ce149c1d017d66189c5eab2d4e528e5c");
  assert.equal(sha(I.SISTEM_YAR_BLOK), "20698803cc6e3e071c64b37c40239199149e93c06556ceb0d42f7e401a9cf949");
  assert.equal(sha(I.planMesaji(BRIF)), "6643891cbff76073b17387e036d3a473612931cf6428cbe951315462bc5bbdd9");
  assert.equal(sha(I.planMesaji({ ...BRIF, platform: "instagram" })), "e68785d102929657fa83ef6c92d35920d7470e544e5b0f11932613bd287f1a2f");
  assert.equal(sha(I.planMesajiYar({ ...BRIF, kip: "yaratici" })), "1ae6746dccd508c50223379298bf0a776b0a607302f6cb1be30b68ffcbaa0b98");
  assert.equal(sha(AVM.FILM_SEMA), "2940faad4e43268ab6e1f819cf801a0a144e40a9da954e9a443aac15b0137be2");
});

test("viral istem ayrı blok: SISTEM_VIRAL_BLOK = [SISTEM aynen, VIRAL_SISTEM + önbellek]; FILM_SEMA_VIRAL = FILM_SEMA + kancalar", () => {
  assert.equal(VK.SISTEM_VIRAL_BLOK.length, 2);
  assert.equal(VK.SISTEM_VIRAL_BLOK[0].text, I.SISTEM);
  assert.equal(VK.SISTEM_VIRAL_BLOK[0].cache_control, undefined);
  assert.deepEqual(VK.SISTEM_VIRAL_BLOK[1], { type: "text", text: VK.VIRAL_SISTEM, cache_control: { type: "ephemeral" } });
  assert.match(VK.VIRAL_SISTEM, /en çok 3 saniye/);
  assert.match(VK.VIRAL_SISTEM, /3 ile 5 farklı kanca/);
  assert.match(VK.VIRAL_SISTEM, /garanti yok/);
  const S = AVM.FILM_SEMA_VIRAL;
  assert.deepEqual(S.properties.kancalar, { type: "array", items: { type: "string" } });
  assert.deepEqual(S.required, [...AVM.FILM_SEMA.required, "kancalar"]);
  for (const k of Object.keys(AVM.FILM_SEMA.properties)) assert.deepEqual(S.properties[k], AVM.FILM_SEMA.properties[k], k);
  assert.equal(S.additionalProperties, false);
  assert.ok(!("kancalar" in AVM.FILM_SEMA.properties));
  assert.ok(AVM.KIP.includes("viral"));
});

test("planMesajiViral: planMesaji + tek viral satırı, son satır aynı; kullanıcı metni brif içinde kalır", () => {
  const std = I.planMesaji({ ...BRIF, platform: "tiktok" }), vir = VK.planMesajiViral({ ...BRIF, platform: "tiktok" });
  const SON = "\nSMC-AV v1 film JSON'u üret.";
  assert.ok(std.endsWith(SON) && vir.endsWith(SON));
  assert.equal(vir, std.slice(0, -SON.length) + "\nViral kip: sahne başına en çok 3 sn; 3–5 kanca adayı (kancalar) üret." + SON);
});

// ---- kanca temizliği ----
test("kancaTemizle: uzun / etiketli / emojili / yemli / garantili / yinelenen aday düşer; tırnak ve sondaki nokta silinir; en çok 5", () => {
  assert.deepEqual(VK.kancaTemizle(null), []);
  const r = VK.kancaTemizle([
    "  “Rapor mu, karar mı?”  ", "rapor mu, karar mı?", 42, "x".repeat(61), "Bunu #raporlama ile dene", "Hemen bak 🚀",
    "Beğen ve takip et, sonra izle", "Garantili viral olur bu rapor", "Cuma raporunu unut.", "A", "B", "C", "D",
  ]);
  assert.deepEqual(r, ["Rapor mu, karar mı?", "Cuma raporunu unut", "A", "B", "C"]);
  assert.equal(VK.kancaTemizle(["y".repeat(60)]).length, 1);
});

test("kancaBol: kelime sınırında ≤2 satır × 48 karakter; sığmayan kelime düşer, tek uzun kelime kırpılır", () => {
  assert.deepEqual(VK.kancaBol("Rapor mu, karar mı?"), ["Rapor mu, karar mı?"]);
  const s = "Pazartesi toplantısını beş dakikaya indiren haftalık rapor paneli burada";
  const b = VK.kancaBol(s);
  assert.equal(b.length, 2);
  for (const x of b) assert.ok([...x].length <= 48, x);
  assert.equal(b.join(" "), s.split(" ").slice(0, b.join(" ").split(" ").length).join(" "));
  assert.deepEqual(VK.kancaBol("ş".repeat(50)), ["ş".repeat(48)]);
  assert.deepEqual(VK.kancaBol(""), []);
});

// ---- hakem ----
test("KANCA_HAKEM_SEMA: {adaylar:[{i,L1,L2,L3}]} tam sayılar, ek alan yok; ağırlık L1+L3 (2/1/2)", () => {
  const S = VK.KANCA_HAKEM_SEMA;
  assert.deepEqual(S.required, ["adaylar"]);
  assert.equal(S.additionalProperties, false);
  const it = S.properties.adaylar.items;
  assert.deepEqual(it.required, ["i", "L1", "L2", "L3"]);
  assert.equal(it.additionalProperties, false);
  for (const k of ["i", "L1", "L2", "L3"]) assert.deepEqual(it.properties[k], { type: "integer" });
  assert.deepEqual({ ...VK.KANCA_AGIRLIK }, { L1: 2, L2: 1, L3: 2 });
  assert.equal(VK.HAKEM_TOK, 400);
  assert.match(VK.SISTEM_KANCA_HAKEM, /garanti/);
  const m = VK.kancaHakemMesaj(["a <x>", "b"], { konu: "k", kitle: "z", platform: "tiktok", dil: "en" });
  assert.match(m, /^<baglam>.*<\/baglam>\n<kancalar>.*<\/kancalar>$/s);
  assert.ok(!m.includes("<x>"), "kullanıcı metni kaçırılır");
});

test("kancaHakemTemizle: ağırlıklı sıra [kazanan, ikinci]; eşitlikte önce gelen; geçersiz/yinelenen/aralık dışı yok sayılır; hiç geçerli yoksa null", () => {
  assert.deepEqual(VK.kancaHakemTemizle(HAKEM, 4), [2, 1]);
  assert.deepEqual(VK.kancaHakemTemizle({ adaylar: [{ i: 0, L1: 4, L2: 4, L3: 4 }, { i: 1, L1: 4, L2: 4, L3: 4 }] }, 2), [0, 1]);
  // L1+L3 ağırlıklı: L2 yüksek aday kazanamaz
  assert.deepEqual(VK.kancaHakemTemizle({ adaylar: [{ i: 0, L1: 2, L2: 5, L3: 2 }, { i: 1, L1: 4, L2: 1, L3: 4 }] }, 2), [1, 0]);
  // aralık dışı puan 1–5'e kıstırılır; puanlanmayan aday sona
  assert.deepEqual(VK.kancaHakemTemizle({ adaylar: [{ i: 2, L1: 9, L2: 9, L3: 9 }] }, 3), [2, 0]);
  assert.deepEqual(VK.kancaHakemTemizle({ adaylar: [{ i: 1, L1: 1, L2: 1, L3: 1 }, { i: 1, L1: 5, L2: 5, L3: 5 }, { i: 0, L1: 2, L2: 2, L3: 2 }] }, 2), [0, 1]);
  for (const bad of [null, {}, { adaylar: "x" }, { adaylar: [] }, { adaylar: [{ i: 7, L1: 5, L2: 5, L3: 5 }] }, { adaylar: [{ i: 0, L1: 1.5, L2: 5, L3: 5 }] }, { adaylar: [{ i: 0, L1: "5", L2: 5, L3: 5 }] }])
    assert.equal(VK.kancaHakemTemizle(bad, 3), null, JSON.stringify(bad));
  assert.equal(VK.kancaHakemTemizle(HAKEM, 1), null);
});

function hakemCtx(db, q, env = {}) {
  const f = fakeFetch(q), pending = [];
  const c = { db: d1(db), env: { ...ortam(db), ...env }, io: { fetch: f }, ctx: { waitUntil: p => pending.push(p) }, origin: APP };
  return { c, f, bitir: () => Promise.all(pending.splice(0)) };
}
test("kancaSec: Sonnet hakem (HAKEM_MODEL, json_schema, ≤400 token) kazanan + B; ölçüm aivideo_viral_hakem", async () => {
  const db = freshDb(), { c, f, bitir } = hakemCtx(db, [llmOk(HAKEM)]);
  const r = await VK.kancaSec(c, 6, KANCALAR, { konu: "k", dil: "tr" }, { day: genDay() });
  await bitir();
  assert.deepEqual(r, { a: KANCALAR[2], b: KANCALAR[1], hakem: true });
  assert.equal(f.llm, 1);
  const b = f.bodies[0];
  assert.equal(b.model, HAKEM_MODEL);
  assert.equal(b.max_tokens, 400);
  assert.deepEqual(b.output_config.format, { type: "json_schema", schema: VK.KANCA_HAKEM_SEMA });
  assert.equal(ozellik(db, "aivideo_viral_hakem"), 1);
});

test("kancaSec yedeği: hakem meşgul / geçersiz çıktı → ilk iki aday sırayla (plan başarısız sayılmaz); <2 aday, tavan dolu, süre az, sahte sağlayıcı → LLM yok", async () => {
  const db = freshDb();
  for (const q of [[BUSY], [llmOk({ adaylar: [{ i: 9, L1: 5, L2: 5, L3: 5 }] })], [llmOk({ yanlis: 1 })]]) {
    const { c, f, bitir } = hakemCtx(db, q);
    const r = await VK.kancaSec(c, 6, KANCALAR, {}, { day: genDay() });
    await bitir();
    assert.deepEqual(r, { a: KANCALAR[0], b: KANCALAR[1], hakem: false });
    assert.equal(f.llm, 1, "tek deneme");
  }
  // geçersiz çıktı faturalı → ölçülür; meşgul yazılmaz
  assert.ok(ozellik(db, "aivideo_viral_hakem") >= 1);
  const yok = async (k, opt = {}, env = {}) => {
    const { c, f } = hakemCtx(db, [], env);
    const r = await VK.kancaSec(c, 6, k, {}, { day: genDay(), ...opt });
    assert.equal(f.llm, 0);
    return r;
  };
  assert.deepEqual(await yok(["tek"]), { a: "tek", b: null, hakem: false });
  assert.deepEqual(await yok([]), { a: null, b: null, hakem: false });
  assert.deepEqual(await yok(KANCALAR, { kalanMs: 3000 }), { a: KANCALAR[0], b: KANCALAR[1], hakem: false });
  assert.deepEqual(await yok(KANCALAR, {}, { GEN_PROVIDER: "fake", DEV_ORIGINS: "http://localhost:8788" }), { a: KANCALAR[0], b: KANCALAR[1], hakem: false });
  db.prepare("INSERT OR REPLACE INTO llm_ayar (anahtar, deger, updated_at) VALUES ('gunluk_usd_tavan', '0', 0)").run();
  assert.deepEqual(await yok(KANCALAR), { a: KANCALAR[0], b: KANCALAR[1], hakem: false });
});

test("uzunSahneler (K3): vurus × 60 / bpm > 3 sn olan sahne sıraları", () => {
  assert.deepEqual(VK.uzunSahneler({ bpm: 120, sahneler: [{ vurus: 6 }, { vurus: 7 }, { vurus: 4 }, { vurus: 12 }] }), [1, 3]);
  assert.deepEqual(VK.uzunSahneler({ bpm: 0, sahneler: [{ vurus: 99 }] }), []);
  assert.deepEqual(VK.uzunSahneler(null), []);
});

test("MALIYET_ETIKET: aivideo_plan_viral + aivideo_viral_hakem etiketli (TR/EN)", () => {
  for (const k of ["aivideo_plan_viral", "aivideo_viral_hakem"]) {
    assert.ok(MALIYET_ETIKET[k]?.tr && MALIYET_ETIKET[k]?.en, k);
    assert.notEqual(MALIYET_ETIKET[k].tr, MALIYET_ETIKET[k].en);
  }
});

// ---- /gen/aivideo viral plan uçtan uca ----
test("viral bayrak kapalı: yönetim dışı 404 (LLM yok); standart plan aynı istek (SISTEM_BLOK, kancasız şema)", async () => {
  const db = freshDb();
  const r = await call(db, planBody({ kip: "viral" }), { who: "P" });
  assert.equal(r.status, 404);
  assert.equal(r.f.llm, 0);
  const s = await call(db, planBody(), { who: "P", q: [llmOk(I.ORNEK_FILM_1)], env: VIRAL_ENV });
  assert.equal(s.status, 200, JSON.stringify(s.body));
  assert.deepEqual(s.f.bodies[0].system, I.SISTEM_BLOK);
  assert.ok(!("kancalar" in s.f.bodies[0].output_config.format.schema.properties));
  assert.equal(s.body.kip, undefined);
  assert.equal(s.body.kanca_b, undefined);
  assert.equal(s.body.viral, undefined);
  assert.equal(s.body.film.kip, undefined);
  assert.equal(await dahil(db, 6), 1, "standart plan viral hakkı düşmez");
});

test("yönetim (B) viral plan: bayraksız açık, sınırsız; viral istem + hakem; kazanan 1. sahnede, ikinci kanca_b; ölçüm satırları; K3 uyarısı", async () => {
  const db = freshDb();
  const r = await call(db, planBody({ kip: "viral" }), { who: "B", q: [llmOk(FILM_K()), llmOk(HAKEM)] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.f.llm, 2);
  const [p, h] = r.f.bodies;
  assert.deepEqual(p.system, JSON.parse(JSON.stringify(VK.SISTEM_VIRAL_BLOK)));
  assert.ok("kancalar" in p.output_config.format.schema.properties);
  assert.match(p.messages[0].content.at?.(-1)?.text ?? JSON.stringify(p.messages[0].content), /Viral kip: sahne başına en çok 3 sn/);
  assert.match(JSON.stringify(p.messages), /platform|Instagram|instagram/i, "platform varsayılanı instagram");
  assert.equal(h.model, HAKEM_MODEL);
  assert.equal(r.body.kip, "viral");
  assert.equal(r.body.film.kip, "viral");
  assert.deepEqual(r.body.film.sahneler[0].satirlar, VK.kancaBol(KANCALAR[2]));
  assert.deepEqual(r.body.kanca_b, VK.kancaBol(KANCALAR[1]));
  assert.deepEqual(r.body.viral, { kaynak: "yonetim" });
  assert.equal(r.body.film.kancalar, undefined, "aday listesi istemciye gitmez");
  const k3 = r.body.uyarilar.find(u => u.kod === "viral_sahne_uzun");
  assert.ok(k3 && k3.sn === 3 && k3.sahneler.length, JSON.stringify(r.body.uyarilar));
  assert.deepEqual(k3.sahneler, VK.uzunSahneler(r.body.film));
  assert.equal(ozellik(db, "aivideo_plan_viral"), 1);
  assert.equal(ozellik(db, "aivideo_viral_hakem"), 1);
  assert.equal(ozellik(db, "aivideo_plan"), 0, "viral plan standart satıra yazılmaz");
  // ikinci proje de açık (sınırsız), viral bakiye tablosuna dokunulmaz
  const r2 = await call(db, planBody({ kip: "viral" }), { who: "B", q: [llmOk(FILM_K()), llmOk(HAKEM)] });
  assert.equal(r2.status, 200);
  assert.equal(n(db, "SELECT COUNT(*) AS n FROM aivideo_bakiye"), 0);
});

test("Pro (P) viral: dahil hak düşer (vg düşmez); aynı proje tekrar ücretsiz (önbellek); ikinci proje 402 viral_hak", async () => {
  const db = freshDb(), body = planBody({ kip: "viral" });
  assert.equal(await dahil(db, 6), 1);
  const r = await call(db, body, { who: "P", q: [llmOk(FILM_K()), llmOk(HAKEM)], env: VIRAL_ENV });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.viral, { kaynak: "dahil" });
  assert.equal(r.body.charged, false, "viral plan video hakkından düşmez");
  assert.equal(await dahil(db, 6), 0);
  const t = await call(db, body, { who: "P", env: VIRAL_ENV });
  assert.equal(t.status, 200, JSON.stringify(t.body));
  assert.equal(t.body.onbellek, true);
  assert.equal(t.f.llm, 0);
  assert.equal(t.body.viral.tekrar, true);
  assert.deepEqual(t.body.kanca_b, r.body.kanca_b);
  assert.equal(t.body.kip, "viral");
  const y = await call(db, planBody({ kip: "viral" }), { who: "P", env: VIRAL_ENV });
  assert.equal(y.status, 402);
  assert.equal(y.body.error, "viral_hak");
  assert.equal(y.f.llm, 0);
});

test("viral plan hatası (LLM meşgul / geçersiz çıktı) → viral hakkı iade, yanıtta viral.iade", async () => {
  const db = freshDb();
  for (const q of [[BUSY], [llmOk({ bozuk: true })]]) {
    const r = await call(db, planBody({ kip: "viral" }), { who: "P", q, env: VIRAL_ENV });
    assert.ok(r.status === 422 || r.status >= 500, `${r.status} ${JSON.stringify(r.body)}`);
    assert.equal(r.body.ok, false);
    assert.deepEqual(r.body.viral, { iade: true });
    assert.equal(await dahil(db, 6), 1, "iade sonrası dahil hak geri");
  }
});

test("hakem hatası plan hatası değildir: ilk aday açılışta, ikinci kanca_b; hak düşer", async () => {
  const db = freshDb();
  const r = await call(db, planBody({ kip: "viral" }), { who: "P", q: [llmOk(FILM_K()), BUSY], env: VIRAL_ENV });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.film.sahneler[0].satirlar, VK.kancaBol(KANCALAR[0]));
  assert.deepEqual(r.body.kanca_b, VK.kancaBol(KANCALAR[1]));
  assert.equal(await dahil(db, 6), 0);
  // kancasız model çıktısı: sahne 1 olduğu gibi, kanca_b yok
  const k = await call(db, planBody({ kip: "viral" }), { who: "B", q: [llmOk(FILM_K([]))] });
  assert.equal(k.status, 200);
  assert.equal(k.f.llm, 1, "aday yoksa hakem çağrılmaz");
  assert.equal(k.body.kanca_b, undefined);
  assert.equal(k.body.kip, "viral");
});

test("basic (A) viral hakkı yok → 402 viral_hak (LLM yok, günlük plan sayacı iade); demo (D) plan kapısında 402", async () => {
  const db = freshDb();
  const a = await call(db, planBody({ kip: "viral" }), { who: "A", env: VIRAL_ENV });
  assert.equal(a.status, 402);
  assert.equal(a.body.error, "viral_hak");
  assert.equal(a.f.llm, 0);
  // günlük plan sayacı iade edildi: sonraki standart planın kalan.gun'ü viral denemesi hiç olmamış gibi
  const s1 = await call(db, planBody(), { who: "A", q: [llmOk(I.ORNEK_FILM_1)], env: VIRAL_ENV });
  const s0 = await call(freshDb(), planBody(), { who: "A", q: [llmOk(I.ORNEK_FILM_1)], env: VIRAL_ENV });
  assert.equal(s1.status, 200);
  assert.deepEqual(s1.body.kalan, s0.body.kalan);
  const d = await call(db, planBody({ kip: "viral" }), { who: "D", env: VIRAL_ENV });
  // demo hesap viral kotaya varmadan mevcut plan kapısında durur (402 plan); hakDus demo_kilit yolu kota testinde
  assert.equal(d.status, 402, JSON.stringify(d.body));
  assert.equal(d.body.error, "plan");
  assert.equal(d.f.llm, 0);
});

// ---- A3: viral kipte logo 1,0 sn ----
const req = createRequire(import.meta.url);
const KOK = "../../sites/app.socialmediacorner.co/";
const PL = req(KOK + "assets/aivideo-palet.js");
const MO = req(KOK + "assets/aivideo-motor.js");
globalThis.SmcAvMotor = globalThis.SmcAvMotor || MO;
globalThis.SmcAvPalet = globalThis.SmcAvPalet || PL;
const DISA = req(KOK + "assets/aivideo-disa.js");
const SEMA = req(KOK + "assets/aivideo-sema.js");
const oku = p => readFileSync(new URL(KOK + p, import.meta.url), "utf8");

test("logoSonAralik: viral kipte üst sınır 1,0 sn; standart film 1,5 sn (değişmedi)", () => {
  const r = SEMA.sablonUret(SEMA.SABLONLAR[0].id, { baslik: "Deneme" }, { dil: "tr", sure: 15 });
  assert.ok(r.ok);
  const f = JSON.parse(JSON.stringify(r.film));
  const s = DISA.logoSonAralik(f);
  const v = DISA.logoSonAralik({ ...f, kip: "viral" });
  assert.equal(v.son, s.son);
  const Ls = s.son - s.bas, Lv = v.son - v.bas;
  assert.ok(Lv <= 1.0 + 1e-9, String(Lv));
  assert.ok(Ls > 1.0 && Ls <= 1.5 + 1e-9, String(Ls));
  assert.ok(Math.abs(Lv - Math.min(1.0, Ls)) < 1e-9);
});

// ---- istemci ----
function sahteDom() {
  const el = tag => {
    const e = { tagName: tag, children: [], hidden: false, attrs: {}, on: {}, textContent: "", className: "", disabled: false, checked: false,
      appendChild(c) { this.children.push(c); return c; }, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(t, fn) { this.on[t] = fn; } };
    return e;
  };
  return { createElement: el, createTextNode: t => ({ text: t }) };
}
const VR = req(KOK + "assets/aivideo-viral.js");

test("istemci kipGoster/kipAnahtar: viral alanı yoksa ya da kilitliyse gizli; seçim yalnız görünür + işaretli; deneysel etiketi", () => {
  assert.equal(VR.kipGoster(null), false);
  assert.equal(VR.kipGoster({ aivideo_kredi: {} }), false);
  assert.equal(VR.kipGoster({ aivideo_kredi: { viral: { dahil_kalan: 0, paket_kalan: 0, pro_paket_kalan: 0, kilitli: true } } }), false);
  assert.equal(VR.kipGoster({ aivideo_kredi: { viral: { dahil_kalan: 0, paket_kalan: 0, pro_paket_kalan: 0 } } }), true);
  for (const en of [false, true]) {
    const k = VR.kipAnahtar(sahteDom(), en), inp = k.kok.children[0].children[0];
    assert.equal(k.kok.hidden, true);
    inp.checked = true;
    assert.equal(k.viral(), false, "gizliyken seçilmez");
    k.goster(true);
    assert.equal(k.viral(), true);
    assert.equal(k.kapat, undefined, "anahtar hiç pasifleşmez (kapat API'si kalktı)");
    inp.disabled = true;
    assert.equal(k.viral(), true, "F15 üretim kilidi (disabled) seçimi silmez");
    inp.disabled = false;
    assert.match(k.kok.children[0].children[1].text, en ? /\(experimental\)/ : /\(deneysel\)/);
  }
  for (const L of ["tr", "en"]) {
    const M = VR.KIP_METIN[L];
    /* UX bölüm 3 (G4-3): eski "not" iki parça; deneysel uyarısı + maliyet görünür satırda (kisa), cümleler aynen */
    assert.equal(M.not, undefined);
    assert.match(M.kisa, L === "tr" ? /deneyseldir, garanti değildir\. Viral hakkından 1 düşer\.$/ : /experimental, not a guarantee\. Uses 1 Viral video\.$/);
    assert.equal(M.nasil, L === "tr" ? "Kısa sahneler ve 3–5 kanca adayından seçilen açılış." : "Short scenes and an opening picked from 3–5 hook candidates.");
    assert.match(M.kancaNot, L === "tr" ? /deneysel, garanti değil/ : /experimental, not a guarantee/);
  }
});

test("istemci filmIsle + kancaDegistir: viral yanıtın kip/kanca_b'si filme taşınır; A ↔ B değişimi açılış satırlarında", () => {
  const film = { sahneler: [{ satirlar: ["Kanca A"] }, { satirlar: ["İki"] }] };
  assert.equal(VR.filmIsle(film, { kip: "standart" }).kip, undefined);
  VR.filmIsle(film, { kip: "viral", kanca_b: ["Kanca B", "ikinci satır"] });
  assert.equal(film.kip, "viral");
  assert.deepEqual(film.kanca_b, ["Kanca B", "ikinci satır"]);
  assert.equal(VR.kancaDegistir(film), "b");
  assert.deepEqual(film.sahneler[0].satirlar, ["Kanca B", "ikinci satır"]);
  assert.deepEqual(film.kanca_b, ["Kanca A"]);
  assert.equal(VR.kancaDegistir(film), "a");
  assert.deepEqual(film.sahneler[0].satirlar, ["Kanca A"]);
  // geçersiz kanca_b (uzun satır) taşınmaz; standart filmde değişim yok
  const f2 = { sahneler: [{ satirlar: ["x"] }] };
  VR.filmIsle(f2, { kip: "viral", kanca_b: ["y".repeat(49)] });
  assert.equal(f2.kanca_b, undefined);
  assert.equal(VR.kancaDegistir(f2), null);
  assert.equal(VR.kancaDegistir({ sahneler: [{ satirlar: ["a"] }], kanca_b: ["b"] }), null);
});

test("istemci kancaDugme: yalnız viral + kanca_b varken; tıklama değiştirir, metin A/B arasında döner, duyurur", () => {
  const d = sahteDom();
  assert.equal(VR.kancaDugme(d, false, { sahneler: [{ satirlar: ["a"] }] }), null);
  const film = { kip: "viral", kanca_b: ["B"], sahneler: [{ satirlar: ["A"] }] };
  let sonra = 0, duy = [];
  const s = VR.kancaDugme(d, false, () => film, () => sonra++, m => duy.push(m));
  const bt = s.children[0];
  assert.equal(bt.textContent, "B kancasını dene");
  assert.match(s.children[1].textContent, /deneysel, garanti değil/);
  bt.on.click();
  assert.deepEqual(film.sahneler[0].satirlar, ["B"]);
  assert.equal(bt.textContent, "A kancasına dön");
  bt.on.click();
  assert.deepEqual(film.sahneler[0].satirlar, ["A"]);
  assert.equal(sonra, 2);
  assert.equal(duy.length, 2);
  assert.equal(VR.kancaDugme(d, true, film).children[0].textContent, "Try hook B");
});

test("istemci hata: viral_hak / viral_kilit / isleniyor metinleri; öbür kodlar boş (genel hata yoluna düşer)", () => {
  assert.equal(VR.hata({ kod: "viral_hak" }, false), VR.KIP_METIN.tr.viral_hak);
  assert.equal(VR.hata({ kod: "viral_kilit" }, true), VR.KIP_METIN.en.viral_kilit);
  assert.equal(VR.hata({ kod: "isleniyor" }, false), VR.KIP_METIN.tr.isleniyor);
  assert.equal(VR.hata({ kod: "llm_busy" }, false), "");
  assert.equal(VR.hata(null, false), "");
});

test("istemci bağlantısı: aivideo.js viral anahtarı + govde.kip + B kancası düğmesi; ≤900 satır; ?v pinleri (viral f2, disa f13) ve yükleme sırası", () => {
  const JS = oku("assets/aivideo.js");
  assert.ok(JS.split("\n").length <= 900);
  assert.match(JS, /VRM\.kipAnahtar\(d,EN\)/);
  assert.match(JS, /govde\.kip='viral'/);
  assert.match(JS, /VRM\.kancaDugme\(/);
  assert.match(JS, /VRM\.filmIsle\(r\.film,y\)/);
  for (const h of ["ai-video.html", "en/ai-video.html"]) {
    const H = oku(h);
    assert.ok(H.includes('/assets/aivideo-viral.js?v=f11"'), h);
    assert.ok(H.includes('/assets/aivideo-disa.js?v=f13"'), h);
    assert.ok(H.indexOf("/assets/aivideo-viral.js?v=") < H.indexOf("/assets/aivideo.js?v="), h);
  }
});

test("düzenleyici: kayıt durumu öğesi (kd) B kancası düğmesiyle ezilmez; AR.cubuk kayıt durumu <p>'sini alır", () => {
  const JS = oku("assets/aivideo.js");
  const bas = JS.indexOf("function duzenleyici(");
  assert.ok(bas > 0);
  const cub = JS.indexOf("AR.cubuk({EN:EN,kd:kd", bas);
  assert.ok(cub > bas, "AR.cubuk kd:kd ile çağrılır");
  const govde = JS.slice(bas, cub);
  const kdTanim = govde.match(/\bvar kd=/g) || [];
  assert.equal(kdTanim.length, 1, "duzenleyici içinde AR.cubuk'tan önce tek 'var kd=' olmalı");
  assert.match(govde, /var kd=el\('p','ipucu'\);P\.kayitDurum=kd;/);
  assert.match(govde, /var kbd=VRM\?VRM\.kancaDugme\(/);
  assert.match(govde, /ust\.appendChild\(ustE\);if\(kbd\)ust\.appendChild\(kbd\)/); // AX10 inceleme 1: eylem kutusunda değil, araç çubuğunda tam satır
});
