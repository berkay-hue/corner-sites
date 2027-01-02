// node --test src/aivideo-posttan.test.mjs — F18-2 "Posttan videoya" (~/smc-ai-video/F18-VIRAL-PLAN.md §2B).
// /gen/aivideo mod "posttan": d:<drafts.id> (≤3 gün), j:<publish_jobs.id>, k:<aivideo_kaynak.id> (≤30 gün) → brif formu.
// Sahiplik (başkasınınki 404), biçim (400), bayrak AIVIDEO_F18.posttan, Haiku modeli, sayaç avs, 0043 kopya + cron/silme,
// zorunlu ifadeler aynen + konuda (plan brifEkTemizle'den sağ çıkar), istemci düğmeleri. D1 yerine node:sqlite; gerçek ağ yok.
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
const { brifEkTemizle } = AVM;
const PT = await import("./aivideo-posttan.js");
const { POSTTAN_MODEL, POSTTAN_BODY, POSTTAN_GOVDE_BODY, KAYNAK_RE, f18Deger, sahneCoz, sureSec, posttanTemizle, blogGovde } = PT;
const { generate, genCleanup, draftBody } = await import("./generate.js");
const { platform } = await import("./platform.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const MIG = ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan", "0042_aivideo_puan_ogren", "0043_aivideo_kaynak"]
  .map(n => read(`../migrations/${n}.sql`));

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
const b64u = b => Buffer.from(b).toString("base64url");

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise. Göçler 0043 dahil.
function freshDb({ k43 = true } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of [...BASE, ...(k43 ? MIG : MIG.slice(0, -1))]) db.exec(m);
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

const SAHNELER = [
  { text: "Kargo 24 saatte kapında", sub: "Türkiye geneli" },
  { text: "İlk siparişe %20 indirim", sub: "Kod: ILK20" },
  { text: "Ücretsiz iade", sub: "" },
  { text: "Hemen dene", sub: "magaza.ornek" },
];
const VIDEO_GOVDE = draftBody({ scenes: SAHNELER, caption: "Bu hafta \"ILK20\" koduyla %20 indirim. #eticaret" });
function taslak(db, uid, { platform = "video", topic = "Hızlı kargo kampanyası", body = VIDEO_GOVDE, meta = '{"kind":"video","lang":"tr"}', yas = 0, site = SMC } = {}) {
  return Number(db.prepare(`INSERT INTO drafts (user_id, site, platform, topic, body, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))`)
    .run(uid, site, platform, topic, body, meta, `-${yas} hours`).lastInsertRowid);
}
function is(db, uid, { body = "Yeni koleksiyon yayında! 3 gün boyunca %15 indirim.", media_url = "https://medya.ornek/gorsel-1.jpg", media_type = "image" } = {}) {
  const acc = one(db, "SELECT id FROM social_accounts WHERE user_id = ? AND platform = 'instagram'", uid)?.id
    ?? Number(db.prepare("INSERT INTO social_accounts (user_id, platform, handle, external_id, status) VALUES (?, 'instagram', 'ornek', ?, 'connected')").run(uid, `ig${uid}`).lastInsertRowid);
  return Number(db.prepare(`INSERT INTO publish_jobs (user_id, site, account_id, account_external_id, platform, body, media_url, media_type, body_hash)
    VALUES (?, ?, ?, 'x', 'instagram', ?, ?, ?, 'h')`).run(uid, SMC, acc, body, media_url, media_type).lastInsertRowid);
}

const USAGE = { input_tokens: 700, output_tokens: 400, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
const llmOk = obj => ({ status: 200, body: { id: "msg_pt", model: "claude-haiku-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE } });
const CIKTI = (o = {}) => ({
  konu: "Hızlı kargo ve ilk siparişe indirim", kitle: "Online alışveriş yapanlar", amac: "satis", ton: "samimi",
  ana_mesajlar: ["24 saatte kargo"], zorunlu_ifadeler: ["%20 indirim", "ILK20"], gorsel_oneriler: ["kargo kutusu"],
  sahneler: SAHNELER.map(s => ({ metin: "UYDURMA", alt: "UYDURMA", seslendirme: `Ses: ${s.text}` })), ...o,
});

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
const F18 = (p = "1") => JSON.stringify({ viral: "", altyazi: "", posttan: p, hakem: "" });
const ortam = (db, extra = {}) => ({
  DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
  GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18(), ...extra,
});
async function post(db, path, body, { who = "E", q = [], env = {} } = {}) {
  const e = ortam(db, env), f = fakeFetch(q);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)),
    authorization: `Bearer ${tok(who)}` };
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f };
}
const pt = (db, kaynak, opt = {}) => post(db, "/gen/aivideo", { mod: "posttan", kaynak, ...(opt.dil && { dil: opt.dil }) }, opt);
const avs = db => db.prepare("SELECT kind, SUM(n) AS n FROM gen_usage WHERE kind IN ('avs', 'avsip') GROUP BY kind ORDER BY kind").all().map(r => [r.kind, r.n]);

// ======== saf yardımcılar ========
test("sabitler ve biçim: KAYNAK_RE d/k/j + 1–12 hane, sıfırla başlamaz; f18Deger bozuk JSON'da boş", () => {
  assert.equal(POSTTAN_MODEL, "claude-haiku-5-5");
  assert.equal(POSTTAN_BODY, 512);
  for (const ok of ["d:1", "k:42", "j:999999999999"]) assert.ok(KAYNAK_RE.test(ok), ok);
  for (const no of ["d:0", "x:1", "d:01", "d:", "d:1a", "D:1", "d:1234567890123", " d:1", "k:-1"]) assert.ok(!KAYNAK_RE.test(no), no);
  assert.equal(f18Deger({ AIVIDEO_F18: F18("1") }, "posttan"), "1");
  assert.equal(f18Deger({ AIVIDEO_F18: F18("3, 7") }, "posttan"), "3, 7");
  assert.equal(f18Deger({ AIVIDEO_F18: "{bozuk" }, "posttan"), "");
  assert.equal(f18Deger({}, "posttan"), "");
  assert.equal(f18Deger({ AIVIDEO_F18: F18("1") }, "viral"), "");
});

test("sahneCoz: 'metin — alt' satırları, açıklama ayrılır, sahne 1.5–3 sn; sureSec kova + sahne sayısı", () => {
  const s = sahneCoz(VIDEO_GOVDE);
  assert.deepEqual(s.map(x => [x.metin, x.alt]), SAHNELER.map(x => [x.text, x.sub]));
  for (const x of s) assert.ok(x.secs >= 1.5 && x.secs <= 3, String(x.secs));
  assert.equal(sureSec(s), 15);
  const cok = sahneCoz(Array.from({ length: 20 }, (_, i) => `Sahne ${i + 1} — kısa alt yazı`).join("\n"));
  assert.equal(cok.length, 14, "en çok 14 sahne");
  assert.ok(sureSec(cok) >= 30);
  assert.equal(sureSec([]), 30);
  assert.deepEqual(sahneCoz(""), []);
});

test("posttanTemizle: zorunlu ifadeler aynen, konuda yoksa konuya eklenir; plan brifEkTemizle'den sağ çıkar; sabit sahneler modelden değişmez", () => {
  const k = { topic: "Kampanya", body: "İlk siparişe %20 indirim, kod ILK20. \"Türkiye'nin en hızlısı\"", platform: "video", meta: {} };
  const sabit = sahneCoz(VIDEO_GOVDE);
  const r = posttanTemizle(CIKTI({ zorunlu_ifadeler: ["%20 indirim", "ILK20", "Türkiye'nin en hızlısı", "kaynakta yok"] }), k, "tr", sabit);
  assert.equal(r.ok, true);
  for (const z of ["%20 indirim", "ILK20", "Türkiye'nin en hızlısı"]) assert.ok(r.brif.zorunlu_ifadeler.includes(z), `aynen: ${z}`);
  assert.ok(!r.brif.zorunlu_ifadeler.includes("kaynakta yok"), "kaynakta olmayan düşer");
  for (const z of r.brif.zorunlu_ifadeler) assert.ok(r.brif.konu.includes(z), z);
  assert.ok(r.brif.konu.startsWith("Hızlı kargo ve ilk siparişe indirim"));
  assert.ok([...r.brif.konu].length <= 300);
  const ek = brifEkTemizle({ zorunlu_ifadeler: r.brif.zorunlu_ifadeler }, r.brif.konu);
  assert.deepEqual([...ek.zorunlu_ifadeler].sort(), [...r.brif.zorunlu_ifadeler].sort(), "plan zamanı süzgeci aynı ifadeleri tutar (sıra konudaki konuma göre)");
  assert.deepEqual(r.sahneler.map(x => x.metin), SAHNELER.map(x => x.text), "model metni değiştiremez");
  assert.deepEqual(r.sahneler.map(x => x.seslendirme), SAHNELER.map(x => `Ses: ${x.text}`));
  assert.deepEqual(r.brif.yonetim, { sahne_sayisi: 4 });
  assert.equal(r.brif.oran, "9:16");
  // Uzun konu: sığmayan ifade listeden düşer
  const uzun = posttanTemizle(CIKTI({ konu: "x".repeat(295), zorunlu_ifadeler: ["%20 indirim"] }), k, "tr", null);
  assert.deepEqual(uzun.brif.zorunlu_ifadeler, []);
  // Bilinmeyen amac/ton varsayılana düşer; nesne değilse hata
  const v = posttanTemizle(CIKTI({ amac: "bilinmez", ton: "x" }), k, "tr", null);
  assert.ok(AVM.AMAC.includes(v.brif.amac) && AVM.TON.includes(v.brif.ton));
  assert.equal(posttanTemizle(null, k, "tr", null).ok, false);
});

// ======== uç ========
test("d: video taslağı → brif + sabit sahneler; model Haiku, kaynak k:<id>, avs sayacı +1, ölçüm aivideo_istem; Turnstile yok", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  const r = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.ok, true);
  assert.equal(r.body.charged, false);
  assert.match(r.body.kaynak, /^k:\d+$/);
  assert.equal(r.f.llm, 1);
  assert.equal(r.f.bodies[0].model, "claude-haiku-5-5");
  assert.ok(r.f.bodies[0].messages[0].content.includes("<sahneler>"), "sabit sahneler modele gider");
  assert.deepEqual(r.body.sahneler.map(s => s.metin), SAHNELER.map(s => s.text));
  assert.equal(r.body.brif.sure, 15);
  assert.equal(r.body.brif.dil, "tr");
  assert.deepEqual(r.body.brif.yonetim, { sahne_sayisi: 4 });
  assert.ok(!("arka_plan" in r.body));
  assert.deepEqual(avs(db), [["avs", 1], ["avsip", 1]]);
  const k = one(db, "SELECT * FROM aivideo_kaynak WHERE id = ?", Number(r.body.kaynak.slice(2)));
  assert.equal(k.user_id, 3); assert.equal(k.tur, "d"); assert.equal(k.kaynak_id, id); assert.equal(k.body, VIDEO_GOVDE);
  assert.ok(one(db, "SELECT n FROM llm_usage WHERE feature = 'aivideo_istem' AND user_id = 3"), "ölçüm");
  // Aynı taslak ikinci kez: tek satır (UNIQUE), aynı k:id
  const r2 = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  assert.equal(r2.body.kaynak, r.body.kaynak);
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_kaynak").n, 1);
});

test("d: LinkedIn taslağı → model sahne çıkarır (en çok 8), dil meta.lang'tan", async () => {
  const db = freshDb();
  const id = taslak(db, 3, { platform: "linkedin", topic: "Ekip büyümesi", body: "Bu çeyrekte ekibimiz 12 kişiye çıktı.\n\nTeşekkürler.", meta: '{"lang":"en"}' });
  const sah = Array.from({ length: 10 }, (_, i) => ({ metin: `Sahne ${i + 1}`, alt: "alt", seslendirme: "ses" }));
  const r = await pt(db, `d:${id}`, { q: [llmOk(CIKTI({ sahneler: sah, zorunlu_ifadeler: ["12 kişi"] }))], dil: "tr" });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.sahneler.length, 8);
  assert.equal(r.body.brif.dil, "en", "taslak dili öncelikli");
  assert.ok(r.f.bodies[0].messages[0].content.startsWith("dil=en"));
  assert.ok(!r.f.bodies[0].messages[0].content.includes("<sahneler>"));
  // brifAlanTemizle kaynakta geçen biçimi tutar ("12 kişiye"); ifade konuya da girer (plan süzgeci)
  assert.ok(r.body.brif.zorunlu_ifadeler.some(z => z.startsWith("12 kişi")), JSON.stringify(r.body.brif.zorunlu_ifadeler));
  for (const z of r.body.brif.zorunlu_ifadeler) assert.ok(r.body.brif.konu.includes(z), z);
});

test("j: görselli iş → arka_plan; videolu iş → arka_plan yok; boş gövde 400", async () => {
  const db = freshDb();
  let r = await pt(db, `j:${is(db, 3)}`, { q: [llmOk(CIKTI({ zorunlu_ifadeler: ["%15 indirim"] }))] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.body.arka_plan, { url: "https://medya.ornek/gorsel-1.jpg" });
  assert.ok(r.body.brif.zorunlu_ifadeler.includes("%15 indirim"));
  r = await pt(db, `j:${is(db, 3, { media_url: "https://medya.ornek/v.mp4", media_type: "video" })}`, { q: [llmOk(CIKTI())] });
  assert.equal(r.status, 200);
  assert.ok(!("arka_plan" in r.body), "video yok sayılır");
  r = await pt(db, `j:${is(db, 3, { media_url: "http://duz.ornek/a.jpg" })}`, { q: [llmOk(CIKTI())] });
  assert.ok(!("arka_plan" in r.body), "https olmayan görsel verilmez");
  // publish_jobs.body CHECK boşa izin veriyor (length ≤ ...); boş/boşluk gövde → 400, model çağrılmaz
  r = await pt(db, `j:${is(db, 3, { body: "   " })}`);
  assert.equal(r.status, 400);
  assert.equal(r.f.llm, 0);
});

test("k: kopyası taslak silinince de çalışır; 30 günü geçen 404; başkasının k:'si 404", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  const r = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  db.prepare("DELETE FROM drafts WHERE id = ?").run(id);
  assert.equal((await pt(db, `d:${id}`)).status, 404, "taslak gitti");
  const k = await pt(db, r.body.kaynak, { q: [llmOk(CIKTI())] });
  assert.equal(k.status, 200, JSON.stringify(k.body));
  assert.equal(k.body.kaynak, r.body.kaynak);
  assert.deepEqual(k.body.sahneler.map(s => s.metin), SAHNELER.map(s => s.text), "kopyadan da sabit sahneler");
  assert.equal((await pt(db, r.body.kaynak, { who: "A" })).status, 404, "başkasının kopyası");
  db.prepare("UPDATE aivideo_kaynak SET created_at = ?").run(Date.now() - 31 * 864e5);
  assert.equal((await pt(db, r.body.kaynak)).status, 404, "30 gün");
});

test("sahiplik ve biçim: başkasının d:/j:'si 404, 3 günden eski taslak 404, başka site 404; biçim dışı 400; model çağrılmaz", async () => {
  const db = freshDb();
  const benim = taslak(db, 3), eski = taslak(db, 3, { yas: 73 }), baska = taslak(db, 3, { site: "app.salescorner.co" }), job = is(db, 3);
  for (const [who, k] of [["A", `d:${benim}`], ["A", `j:${job}`], ["E", `d:${eski}`], ["E", `d:${baska}`], ["E", "d:99999"], ["E", "j:99999"], ["E", "k:99999"]]) {
    const r = await pt(db, k, { who });
    assert.equal(r.status, 404, `${who} ${k}`);
    assert.equal(r.body.error, "not_found");
    assert.equal(r.f.llm, 0);
  }
  for (const k of ["x:1", "d:0", "d:abc", "", 5, null]) {
    const r = await post(db, "/gen/aivideo", { mod: "posttan", kaynak: k });
    assert.equal(r.status, 400, String(k));
    assert.equal(r.body.error, "bad_input");
  }
  assert.equal((await pt(db, `d:${benim}`, { dil: "de" })).status, 400, "dil");
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_kaynak").n, 0, "hatada kopya yok");
  assert.deepEqual(avs(db), []);
});

test("bayrak: posttan '' → yalnız yönetim; '3' listesi → 3 + yönetim; kapalıyken 404 ve /gen/quota alanı yok", async () => {
  const db = freshDb();
  const idE = taslak(db, 3), idA = taslak(db, 1), idB = taslak(db, 2);
  let r = await pt(db, `d:${idE}`, { env: { AIVIDEO_F18: F18("") } });
  assert.equal(r.status, 404); assert.equal(r.f.llm, 0);
  r = await pt(db, `d:${idB}`, { who: "B", env: { AIVIDEO_F18: F18("") }, q: [llmOk(CIKTI())] });
  assert.equal(r.status, 200, "yönetim açık");
  r = await pt(db, `d:${idE}`, { env: { AIVIDEO_F18: F18("3") }, q: [llmOk(CIKTI())] });
  assert.equal(r.status, 200, "listede");
  r = await pt(db, `d:${idA}`, { who: "A", env: { AIVIDEO_F18: F18("3") } });
  assert.equal(r.status, 404, "listede değil");
  r = await pt(db, `d:${idA}`, { who: "A", env: { AIVIDEO_F18: undefined } });
  assert.equal(r.status, 404, "değişken yok");
  const ANON = "11111111-2222-4333-8444-555555555555";
  const kota = async (who, f) => (await post(db, "/gen/quota", { anon: ANON }, { who, env: { AIVIDEO_F18: f } })).body;
  assert.equal((await kota("A", F18("1"))).aivideo_posttan, true);
  assert.ok(!("aivideo_posttan" in (await kota("A", F18("")))));
  assert.equal((await kota("B", F18(""))).aivideo_posttan, true, "yönetim");
  assert.equal((await kota("E", F18("3"))).aivideo_posttan, true);
});

test("gövde 512 bayt üstü 413; demo 402; ilk kullanımda model hatası → kopya yazılmaz, kaynak yok, meşgulde sayaç iade", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  let r = await post(db, "/gen/aivideo", { mod: "posttan", kaynak: `d:${id}`, dolgu: "x".repeat(POSTTAN_BODY) });
  assert.equal(r.status, 413);
  db.prepare("UPDATE users SET plan = 'demo' WHERE id = 1").run();
  r = await pt(db, `d:${taslak(db, 1)}`, { who: "A" });
  assert.equal(r.status, 402);
  r = await pt(db, `d:${id}`, { q: [{ status: 529, body: { type: "error", error: { type: "overloaded_error", message: "x" } } }] });
  assert.equal(r.status, 503, JSON.stringify(r.body));
  assert.equal(r.body.error, "llm_busy");
  assert.ok(!("kaynak" in r.body), "başarısız ilk kullanım k: vermez");
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_kaynak").n, 0, "hatada kopya yok");
  assert.deepEqual(avs(db), [["avs", 0], ["avsip", 0]], "meşgulde iade");
  // Önceki başarıdan kopya varsa hata yanıtı onun k:<id>'sini verir
  const ok = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  assert.equal(ok.status, 200);
  db.prepare("DELETE FROM aivideo_sonuc").run();
  r = await pt(db, `d:${id}`, { q: [{ status: 529, body: { type: "error", error: { type: "overloaded_error", message: "x" } } }] });
  assert.equal(r.status, 503);
  assert.equal(r.body.kaynak, ok.body.kaynak);
});

test("önbellek: aynı kaynak+dil 24 saat → model yok, sayaç değişmez, tavan doluyken de döner; gövde/dil değişince yeniden model; süresi geçince model", async () => {
  const db = freshDb();
  const id = taslak(db, 3, { meta: '{"kind":"video"}' });
  const r1 = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  assert.equal(r1.status, 200, JSON.stringify(r1.body));
  assert.deepEqual(avs(db), [["avs", 1], ["avsip", 1]]);
  const row = one(db, "SELECT proje_id, mod FROM aivideo_sonuc WHERE user_id = 3");
  assert.deepEqual({ ...row }, { proje_id: "~posttan", mod: "plan" });
  const r2 = await pt(db, `d:${id}`);
  assert.equal(r2.status, 200, JSON.stringify(r2.body));
  assert.equal(r2.f.llm, 0, "isabet: model çağrılmaz");
  assert.deepEqual(r2.body, r1.body, "aynı yanıt");
  assert.deepEqual(avs(db), [["avs", 1], ["avsip", 1]], "sayaç değişmez");
  // k: ile aynı içerik → aynı önbellek
  const r3 = await pt(db, r1.body.kaynak);
  assert.equal(r3.status, 200); assert.equal(r3.f.llm, 0);
  // İstem sayacı doluyken bile isabet döner (429 değil)
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 3").run();
  const { keyOf, genDay } = await import("./generate.js");
  const day = genDay(), k = await keyOf(ortam(db), day, "avs", 3);
  db.prepare("UPDATE gen_usage SET n = ? WHERE kind = 'avs' AND key = ?").run(AVM.AV.ISTEM_GUN, k);
  assert.equal((await pt(db, `d:${id}`)).status, 200, "isabet sayaçtan önce");
  db.prepare("UPDATE gen_usage SET n = 0 WHERE kind = 'avs'").run();
  // Dil değişince (taslak meta.lang yok, istek dili) yeniden model
  const en = await pt(db, `d:${id}`, { dil: "en", q: [llmOk(CIKTI())] });
  assert.equal(en.f.llm, 1);
  // Gövde değişince yeniden model
  db.prepare("UPDATE drafts SET body = body || ? WHERE id = ?").run("\nYeni satır — ek", id);
  const r4 = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  assert.equal(r4.status, 200); assert.equal(r4.f.llm, 1);
  // 24 saatten eski önbellek kullanılmaz
  db.prepare("UPDATE aivideo_sonuc SET created_at = ?").run(Date.now() - 25 * 3600e3);
  const r5 = await pt(db, `d:${id}`, { q: [llmOk(CIKTI())] });
  assert.equal(r5.f.llm, 1);
  // Başka kullanıcı aynı içerikte önbelleği görmez (kendi taslağı)
  const idA = taslak(db, 1);
  const a = await pt(db, `d:${idA}`, { who: "A", q: [llmOk(CIKTI())] });
  assert.equal(a.f.llm, 1);
});

test("sayaç doluyken (429) kopya yazılmaz, model çağrılmaz", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 3").run();
  const { keyOf, genDay } = await import("./generate.js");
  const day = genDay(), k = await keyOf(ortam(db), day, "avs", 3);
  db.prepare("INSERT INTO gen_usage (day, kind, key, n) VALUES (?, 'avs', ?, ?)").run(day, k, AVM.AV.ISTEM_GUN);
  const r = await pt(db, `d:${id}`);
  assert.equal(r.status, 429);
  assert.equal(r.f.llm, 0);
  assert.ok(!("kaynak" in r.body));
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_kaynak").n, 0);
});

test("video taslağında 'metin — alt' satırı yoksa sabit sahne yok: model sahne çıkarır, <sahneler> gönderilmez", async () => {
  const db = freshDb();
  const id = taslak(db, 3, { body: "\n\nSadece açıklama metni, sahne satırı yok." });
  const sah = [{ metin: "Model sahnesi", alt: "alt", seslendirme: "ses" }];
  const r = await pt(db, `d:${id}`, { q: [llmOk(CIKTI({ sahneler: sah }))] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.ok(!r.f.bodies[0].messages[0].content.includes("<sahneler>"));
  assert.deepEqual(r.body.sahneler.map(s => s.metin), ["Model sahnesi"]);
});

test("istem sayacı ortak: avs ISTEM_GUN'e dolunca posttan 429", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  db.prepare("UPDATE users SET plan = 'basic' WHERE id = 3").run();
  const { keyOf, genDay } = await import("./generate.js");
  const day = genDay(), k = await keyOf(ortam(db), day, "avs", 3);
  db.prepare("INSERT INTO gen_usage (day, kind, key, n) VALUES (?, 'avs', ?, ?)").run(day, k, AVM.AV.ISTEM_GUN);
  const r = await pt(db, `d:${id}`);
  assert.equal(r.status, 429);
  assert.equal(r.body.scope, "istem");
});

test("0043 yoksa 503 migration_pending; genCleanup 30 günden eskiyi siler (tablo yoksa atmaz)", async () => {
  const yok = freshDb({ k43: false });
  const r = await pt(yok, `d:${taslak(yok, 3)}`);
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "migration_pending");
  await genCleanup({ DB: d1(yok) });
  const db = freshDb(), now = Date.now();
  for (const [kid, t] of [[1, now - 31 * 864e5], [2, now - 29 * 864e5]])
    db.prepare("INSERT INTO aivideo_kaynak (user_id, tur, kaynak_id, platform, topic, body, meta, created_at) VALUES (3, 'd', ?, 'video', '', 'b', '{}', ?)").run(kid, t);
  const c = { n: 0 };
  await genCleanup({ DB: d1(db, c) }, 4);
  assert.equal(c.n, 6, "saat 4 (vpux22 Pro adım sırası): 6 ifade, aivideo_kaynak dokunulmaz");
  assert.equal(db.prepare("SELECT count(*) n FROM aivideo_kaynak").get().n, 2);
  c.n = 0;
  await genCleanup({ DB: d1(db, c) }, 7);
  assert.equal(c.n, 6, "saat 7 (7 % 6 = 1): 6 ifade (aivideo_proje yerine aivideo_kaynak) → saatlik D1 bütçesi 23 kalır");
  assert.deepEqual(db.prepare("SELECT kaynak_id FROM aivideo_kaynak").all().map(x => x.kaynak_id), [2]);
  // cron17: saatlik dal aynı sırayı (saat % 6) scheduledTime'ın UTC saatinden alır; ifadeler temizlik batch'inde (cron-saatlik.js)
  const fs = await import("node:fs");
  const src = fs.readFileSync(new URL("./index.js", import.meta.url), "utf8");
  assert.match(src, /const saat = cronSaat\(event\?\.scheduledTime\);/);
  assert.match(fs.readFileSync(new URL("./cron-saatlik.js", import.meta.url), "utf8"), /genSaatlik: \{ deyim: \(db, saat\) => genSaatlikSql\(saat\)\.map/);
});

test("hesap silme: kullanıcının aivideo_kaynak satırları silinir, başkasınınki kalır", async () => {
  const db = freshDb(), env = { DB: d1(db), PBKDF2_ITER: "10000", ACCOUNTS_ENABLED: "1" };
  for (const uid of [1, 3]) db.prepare("INSERT INTO aivideo_kaynak (user_id, tur, kaynak_id, platform, topic, body, meta, created_at) VALUES (?, 'j', 1, 'instagram', '', 'b', '{}', ?)").run(uid, Date.now());
  const salt = Buffer.alloc(16, 5), pw = "parola-12345";
  db.prepare("UPDATE users SET pass = ? WHERE id = 1").run(`pbkdf2$10000$${b64u(salt)}$${b64u(pbkdf2Sync(pw, salt, 10000, 32, "sha256"))}`);
  const req = new Request("https://forms.test/app/account/delete", { method: "POST", headers: { "cf-connecting-ip": "10.0.0.1", "content-type": "application/json", authorization: `Bearer ${tok("A")}` }, body: JSON.stringify({ password: pw }) });
  const res = await platform(req, new URL(req.url), env, APP, async () => {});
  assert.equal(res.status, 200, await res.clone().text());
  assert.deepEqual(db.prepare("SELECT user_id FROM aivideo_kaynak").all().map(x => x.user_id), [3]);
});

// ======== kaynak bağlantıları ve istemci ========
// ======== kbtakip (byux13 Sonraki iş): düzenlenmiş blog gövdesi (govde) ========
const BLOG_GOVDE = draftBody({ title: "Churn nasıl düşer", meta: "Kısa açıklama", text: "## Neden önemli\n\nİLKHÂL paragrafı." });
const blogTaslak = (db, uid = 3) => taslak(db, uid, { platform: "blog", topic: "Churn", body: BLOG_GOVDE, meta: '{"kind":"blog","lang":"tr"}' });

test("kbtakip: blogGovde başlığı korur, Markdown'u düzenlenmiş gövdeyle değiştirir; başlıksız gövdede yalnız düzenlenmiş metin", () => {
  assert.equal(BLOG_GOVDE, "Churn nasıl düşer\n\n## Neden önemli\n\nİLKHÂL paragrafı.");
  assert.equal(blogGovde(BLOG_GOVDE, "  ## Yeni\n\nDÜZENLENMİŞ  "), "Churn nasıl düşer\n\n## Yeni\n\nDÜZENLENMİŞ");
  assert.equal(blogGovde("tek satır", "DÜZ"), "DÜZ");
  assert.equal(POSTTAN_GOVDE_BODY, 16384);
});

test("kbtakip: d:<blog> + govde → model düzenlenmiş gövdeyi görür (başlık kayıttan), kopya düzenlenmiş, önbellek ilk hâlden ayrı; govde'siz istek bugünkü gibi", async () => {
  const db = freshDb();
  const id = blogTaslak(db);
  const r = await post(db, "/gen/aivideo", { mod: "posttan", kaynak: `d:${id}`, dil: "tr", govde: "## Yeni bölüm\n\nDÜZENLENMİŞ paragraf." }, { q: [llmOk(CIKTI({ zorunlu_ifadeler: [] }))] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.f.llm, 1);
  assert.equal(r.body.govde, true, "yanıt govde'nin kullanıldığını söyler (istemci başarı şeridine not ekler)");
  const icerik = r.f.bodies[0].messages[0].content;
  assert.ok(icerik.includes("DÜZENLENMİŞ") && !icerik.includes("İLKHÂL"), "model düzenlenmiş gövdeyi görür");
  assert.ok(icerik.includes("Churn nasıl düşer"), "başlık sunucudaki kayıttan");
  const k = one(db, "SELECT body FROM aivideo_kaynak WHERE id = ?", Number(r.body.kaynak.slice(2)));
  assert.equal(k.body, "Churn nasıl düşer\n\n## Yeni bölüm\n\nDÜZENLENMİŞ paragraf.", "k: kopyası düzenlenmiş gövde (yenileme aynı brifi getirir)");
  assert.equal(one(db, "SELECT body FROM drafts WHERE id = ?", id).body, BLOG_GOVDE, "Geçmiş'teki kopya değişmez");
  // k: ile yenileme: önbellek isabeti, model yok
  const r2 = await pt(db, r.body.kaynak);
  assert.equal(r2.status, 200); assert.equal(r2.f.llm, 0); assert.equal(r2.body.govde, undefined);
  // govde'siz istek (başka cihaz): ilk hâl, ayrı önbellek → model yeniden
  const r3 = await pt(db, `d:${id}`, { q: [llmOk(CIKTI({ zorunlu_ifadeler: [] }))], dil: "tr" });
  assert.equal(r3.status, 200, JSON.stringify(r3.body));
  assert.equal(r3.f.llm, 1); assert.equal(r3.body.govde, undefined, "govde'siz yanıtta alan yok");
  assert.ok(r3.f.bodies[0].messages[0].content.includes("İLKHÂL"), "govde yoksa Geçmiş'teki ilk hâl");
});

test("kbtakip: govde yalnız d:<blog> için; boş/dizesiz 400, LinkedIn taslağı 400, k:/j: 400, sınır 16384 (govde'siz 512 aynen); model çağrılmaz", async () => {
  const db = freshDb();
  const id = blogTaslak(db);
  const li = taslak(db, 3, { platform: "linkedin", body: "Merhaba.\n\nTeşekkürler.", meta: '{"lang":"tr"}' });
  const gv = (kaynak, govde) => post(db, "/gen/aivideo", { mod: "posttan", kaynak, govde });
  for (const [kaynak, govde] of [[`d:${id}`, "   "], [`d:${id}`, 42], [`d:${id}`, ["x"]], [`d:${li}`, "düzen"], ["k:5", "düzen"], ["j:5", "düzen"]]) {
    const r = await gv(kaynak, govde);
    assert.equal(r.status, 400, `${kaynak} ${JSON.stringify(govde)} → ${JSON.stringify(r.body)}`);
    assert.equal(r.body.field, "govde");
    assert.equal(r.f.llm, 0);
  }
  let r = await gv(`d:${id}`, "ş".repeat(9000));
  assert.equal(r.status, 413, "16384 bayt üstü");
  r = await post(db, "/gen/aivideo", { mod: "posttan", kaynak: `d:${id}`, dolgu: "x".repeat(POSTTAN_BODY) });
  assert.equal(r.status, 413, "govde'siz istekte sınır 512");
  r = await post(db, "/gen/aivideo", { mod: "posttan", kaynak: `d:${id}`, govde: "ş".repeat(4000) }, { q: [llmOk(CIKTI({ zorunlu_ifadeler: [] }))] });
  assert.equal(r.status, 200, "4000 karakterlik govde (≈8 KB) kabul: " + JSON.stringify(r.body));
});

test("kaynak: wrangler AIVIDEO_F18 posttan=1; 0043 yalnız ekleme, sqlite_sequence yok; istemci düğmeleri data-avpt + ?kaynak=", () => {
  const wr = read("../wrangler.toml");
  const m = wr.match(/^AIVIDEO_F18 = '(.+)'$/m);
  assert.ok(m, "AIVIDEO_F18 var");
  assert.deepEqual(JSON.parse(m[1]), { viral: "", altyazi: "", posttan: "1", hakem: "", platform: "1", kutuphane: "1", editor: "1", k7: "yonetim", pro: { arka: "", arastir: "" } });  // vpux32c pro.arastir "" (araştırma yalnız yönetimde); 25.12 dene geçti → arka "" (yalnız yönetim); F18-6 platform anahtarı; K1 kutuphane, E1a editor (S fazı: herkese görünür, plan kapısı f18PlanDurum); vpux35a pro.arka (ilk yayında false = kapalı; öteki anahtarlar aynen); video3 F6 k7 "yonetim" (yalnız yöneticiler)
  const g = read("../migrations/0043_aivideo_kaynak.sql").replace(/--[^\n]*/g, "");
  assert.ok(!/sqlite_sequence|DROP|ALTER|UPDATE|DELETE/i.test(g));
  const A = p => read(`../../sites/app.socialmediacorner.co/assets/${p}`);
  const av = A("aivideo.js");
  assert.ok(av.includes("mod:'posttan'"), "istemci posttan çağırır");
  assert.ok(/q\.get\('kaynak'\)\|\|q\.get\('source'\)/.test(av), "?kaynak= / ?source=");
  assert.ok(av.includes("govde.mod==='posttan'"), "Turnstile yok");
  // Geri al posttan'ın değiştirdiği dil/süre/oran seçimlerini de geri yazar; başarıda adres ?kaynak=k:<id>, Oluştur'da temizlenir
  assert.ok(av.includes("onceki=anlik();ptSecim={dil:o.dil.value,sure:o.sure.value,oran:o.oran.value};"), "secim saklanır");
  assert.ok(av.includes("doldur(onceki);onceki=null;/*") && /var sc=ptSecim;ptSecim=null;if\(sc\)\{o\.dil\.value=sc\.dil;o\.sure\.value=sc\.sure;o\.oran\.value=sc\.oran/.test(av), "Geri al secim yazar");
  assert.ok(av.includes("ptSecim=null;onceki=anlik();var an=doldur(b,true)"), "İstemi geliştir posttan seçimini unutur");
  assert.ok(av.includes("kaynakUrl(y.kaynak)") && av.includes("q.set(T('kaynak','source'),v)"), "adres k:<id>");
  assert.ok(av.includes("OZ.iptal();kaynakUrl('');"), "Oluştur adresi temizler");
  assert.ok(A("hak-cip.js").includes("aivideo_posttan"));
  for (const [f, on] of [["studyo-kabuk.js", "kaynak=d:"], ["smc-hesap.js", "kaynak=d:"], ["studyo-kuyruk.js", "kaynak=j:"]]) {
    const s = A(f);
    assert.ok(s.includes("data-avpt") || s.includes("'data-avpt'") || s.includes("avpt"), `${f} data-avpt`);
    assert.ok(s.includes(on), `${f} ${on}`);
    assert.ok(s.includes("Videoya çevir"), `${f} metin`);
  }
  assert.ok(A("smc-hesap.js").includes("Turn into video"));
  for (const h of ["ai-video.html", "en/ai-video.html"]) assert.ok(read(`../../sites/app.socialmediacorner.co/${h}`).includes("/assets/aivideo.js?v=f105"), h);
});
