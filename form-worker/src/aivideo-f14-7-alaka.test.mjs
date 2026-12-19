// node --test src/aivideo-f14-7-alaka.test.mjs — F14-7 klip alaka süzgeci: Pexels genel kelimeye de eşleşir ("space station window" →
// metro penceresi, 19.12). klipKonu/klipAlaka birim; klipYanit sahne sorgularıyla ≤KLIP_ARAMA arama, alakasız (ret) video verilmez,
// başlıksız/yalnız genel kelimeli (bilinmez) son çare, yeterli uygun bulununca durur; klip_degistir ret adayı atlar.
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

await import("./aivideo.js");
const { ORNEK_FILM_1 } = await import("./aivideo-istem.js");
const { generate, genDay, keyOf } = await import("./generate.js");
const K = await import("./aivideo-klip.js");
const { klipYanit, klipKonu, klipAlaka, klipEsle, KLIP_ARAMA } = K;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const EK = ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne"].map(n => read(`../migrations/${n}.sql`));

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

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise
function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of [...BASE, ...EK]) db.exec(m);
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
const ayar = (db, k, v) => db.prepare("INSERT OR REPLACE INTO llm_ayar (anahtar, deger, updated_at) VALUES (?, ?, ?)").run(k, v, Date.now());
const USAGE = { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 };
const llmOk = obj => ({ status: 200, body: { id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE } });
const LLM_YAR = () => llmOk({ ...ORNEK_FILM_1, ozel_aday: [2, 4] });

// Pexels video taklidi: dikey 720/1080/540/4K + yatay + yabancı bağlantı + webm
const dosya = (w, h, o = {}) => ({ id: w * 10 + h, quality: "hd", file_type: "video/mp4", width: w, height: h, fps: 30, link: `https://videos.pexels.com/video-files/1/x_${w}_${h}_30fps.mp4`, ...o });
const video = (id, o = {}) => ({
  id, width: 1080, height: 1920, duration: 12, url: `https://www.pexels.com/video/v-${id}/`, image: "https://images.pexels.com/x.jpg",
  user: { name: "Yazar " + id, url: `https://www.pexels.com/@y${id}` },
  video_files: [dosya(1080, 1920), dosya(720, 1280), dosya(540, 960), dosya(2160, 3840), dosya(1280, 720), dosya(720, 1280, { link: "https://evil.test/a.mp4" }), dosya(720, 1280, { file_type: "video/webm", link: "https://videos.pexels.com/w.webm" })],
  ...o,
});
const VIDEOLAR = [video(11), video(12, { duration: 3 }), video(13), video(14), video(11)];

// fetch taklidi: Turnstile + LLM kuyruğu + Pexels (yanıt ya da hata); Pexels çağrıları kayıtlı
function fakeFetch(q = [], pex = { status: 200, body: { videos: VIDEOLAR } }) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      return new Response(JSON.stringify(r.body), { status: r.status });
    }
    if (url.startsWith("https://api.pexels.com/")) {
      f.pex.push({ url: new URL(url), init });
      if (pex.throw) throw pex.throw;
      const r = pex.q ? (pex.q[new URL(url).searchParams.get("query")] ?? { status: 200, body: { videos: [] } }) : pex;
      return new Response(JSON.stringify(r.body ?? {}), { status: r.status });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.pex = [];
  return f;
}
const ENV = { GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
  GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_YARATICI: "1", PEXELS_API_KEY: "pk-sahte" };

async function call(db, body, { who = "B", q = [LLM_YAR()], env = {}, pex } = {}) {
  const c = { n: 0 }, e = { DB: d1(db, c), ...ENV, ...env }, f = fakeFetch(q, pex);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)), authorization: `Bearer ${tok(who)}` };
  const req = new Request("https://forms.test/gen/aivideo", { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, text: await res.text(), f };
}
let pN = 0;
const proje = () => `proje-klip-${String(++pN).padStart(4, "0")}`;
const yBody = (o = {}) => ({ mod: "plan", kip: "yaratici", proje_id: proje(), konu: "Haftalık raporlama özelliği tek ekranda", sure: 30, ts: "tok", ...o });

const usage = async (db, kind, value) => Number(one(db, "SELECT n FROM gen_usage WHERE day = ? AND key = ?", genDay(), await keyOf({ GEN_SALT: "s" }, genDay(), kind, value))?.n ?? 0);
const sayac = async (db, uid = 2) => ({ avk: await usage(db, "avk", String(uid)), sa: await usage(db, "sa", "global") });

// birim bağlamı: klipAra / klipYanit doğrudan
function ctxOf(db, { body = { klip: true }, env = {}, pex } = {}) {
  const c = { n: 0 }, f = fakeFetch([], pex);
  return { c: { env: { ...ENV, DB: null, ...env }, db: d1(db, c), body, io: { fetch: f } }, f, sayim: c };
}
const ATAMA = (o = {}) => ({
  v: 1, oran: "9:16", dil: "tr", iz: "x",
  s: [1, 2, 3, 4, 5].map(i => ({ sahne_i: i, teknik: "par", kaynak: "llm", yedek_tur: "kinetic", bolum: "orta", sure: 4, veri: { sayilar: 0 }, gorsel: "", metin: "" })),
  ...o,
});
const yazAtama = (db, uid, p, atama) => db.prepare("INSERT INTO aivideo_yaratici (user_id, proje_id, day, atama, vg, ozel_plan, created_at) VALUES (?, ?, ?, ?, 0, 1, ?)")
  .run(uid, p, genDay(), JSON.stringify(atama), Date.now());

async function post(db, path, body, { who = "B", env = {}, pex, raw } = {}) {
  const c = { n: 0 }, e = { DB: d1(db, c), ...ENV, ...env }, f = fakeFetch([], pex);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = raw ?? JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)), authorization: `Bearer ${tok(who)}` };
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  const t = await res.text();
  let j = null;
  try { j = JSON.parse(t); } catch (er) { j = null; }
  return { status: res.status, text: t, body: j, f };
}
const degBody = (o = {}) => ({ mod: "klip_degistir", klip: true, proje_id: "proje-deg-1", sahne_i: 2, ...o });
const deg = (db, o = {}, opt = {}) => post(db, "/gen/aivideo", degBody(o), opt);
const atamaOku = (db, p = "proje-deg-1") => JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", p).atama);

const V = (id, slug) => video(id, { url: `https://www.pexels.com/video/${slug}-${id}/` });
const ok = videos => ({ status: 200, body: { videos } });
const S3 = klipler => ATAMA({ s: klipler.map((k, j) => ({ ...ATAMA().s[j], klip: k })) });
const kur = (db, atama, p = "proje-alaka-1") => { ayar(db, "aivideo_klip", "1"); yazAtama(db, 2, p, atama); };
const yan = (db, pex, p = "proje-alaka-1", n = 7) => { const x = ctxOf(db, { pex }); return klipYanit(x.c, { uid: 2, proje: p, day: genDay(), n }).then(r => ({ r, f: x.f })); };
const sorgular = f => f.pex.map(x => x.url.searchParams.get("query"));
const ids = r => (r.klip || []).map(k => k.id);

test("klipKonu: genel kelimeler (window, interior, close…) atılır, çoğul eki köke iner", () => {
  const k = klipKonu(["space station window", "astronaut helmet close up"], "server racks", ["batteries"], null, 5);
  for (const t of ["space", "station", "astronaut", "helmet", "server", "rack", "battery"]) assert.ok(k.has(t), t);
  for (const t of ["window", "close", "racks", "batteries"]) assert.ok(!k.has(t), t);
  assert.equal(klipKonu().size, 0);
});

test("klipAlaka: ortak konu kelimesi → uygun; yalnız genel ya da başlıksız → bilinmez; ortak yok → ret; konu boş → süzgeç yok (uygun)", () => {
  const konu = klipKonu("space station window", "astronaut helmet");
  assert.equal(klipAlaka(V(1, "people-in-a-subway-train-window"), konu), "ret", "19.12 metro penceresi");
  assert.equal(klipAlaka(V(2, "international-space-station-orbit"), konu), "uygun");
  assert.equal(klipAlaka(V(3, "astronauts-helmets-reflection"), konu), "uygun", "çoğul kök");
  assert.equal(klipAlaka(video(4), konu), "bilinmez", "v-4 başlıksız");
  assert.equal(klipAlaka(V(5, "a-man-working"), konu), "bilinmez", "yalnız genel kelime");
  assert.equal(klipAlaka({ id: 6 }, konu), "bilinmez", "url yok");
  assert.equal(klipAlaka(V(7, "space-station"), new Set()), "uygun", "konu boş: F14-7 öncesi davranış");
  assert.equal(klipAlaka(video(8), new Set()), "uygun");
  assert.equal(klipAlaka(null, konu), "bilinmez");
});

test("klipYanit: sahne sorgularıyla sırayla arar, alakasız video verilmez, 3 uygun bulununca durur", async () => {
  const db = freshDb();
  kur(db, S3(["space station window", "astronaut helmet", "rocket launch", "planet surface", "satellite dish"]));
  const { r, f } = await yan(db, { q: {
    "space station window": ok([V(1, "subway-train-window"), V(2, "space-station-orbit")]),
    "astronaut helmet": ok([V(3, "astronaut-helmet-closeup"), video(4)]),
    "rocket launch": ok([V(5, "rocket-launch-pad"), V(6, "rocket-engine-fire")]),
    "planet surface": ok([V(7, "planet-surface")]),
  } });
  assert.deepEqual(sorgular(f), ["space station window", "astronaut helmet", "rocket launch"], "≤KLIP_ARAMA, 3. aramada yeter");
  assert.equal(KLIP_ARAMA, 3);
  assert.ok(!ids(r).includes(1), "metro penceresi yok");
  assert.deepEqual([...new Set(ids(r))].sort((a, b) => a - b), [2, 3, 5], "uygunlar bilinmezden önce");
  const a = atamaOku(db, "proje-alaka-1");
  assert.equal(a.klip_ara, 1);
  assert.equal(a.klip_sorgu, "space station window", "ilk uygun bulan sorgu (Klibi değiştir onu sürdürür)");
  assert.deepEqual(await sayac(db), { avk: 3, sa: 3 }, "her arama kotaya sayılır");
});

test("klipYanit: ilk arama yeterince uygun bulursa tek arama (gündelik konu maliyeti aynı)", async () => {
  const db = freshDb();
  kur(db, S3(["warehouse shelves", "cardboard boxes", "forklift"]));
  const { r, f } = await yan(db, { q: { "warehouse shelves": ok([V(1, "warehouse-shelves"), V(2, "warehouse-aisle"), V(3, "shelves-with-boxes")]) } });
  assert.equal(f.pex.length, 1);
  assert.equal(new Set(ids(r)).size, 3);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
});

test("klipYanit: hepsi alakasızsa klip yok ama arama işareti yazılır (tekrar aranmaz); en çok KLIP_ARAMA arama", async () => {
  const db = freshDb();
  kur(db, S3(["space station window", "astronaut helmet", "rocket launch", "planet surface", "satellite dish"]));
  const ret = ok([V(1, "subway-train-window"), V(2, "city-traffic")]);
  const { r, f } = await yan(db, { q: { "space station window": ret, "astronaut helmet": ret, "rocket launch": ret, "planet surface": ret } });
  assert.equal(f.pex.length, KLIP_ARAMA);
  assert.deepEqual(r, {});
  assert.equal(atamaOku(db, "proje-alaka-1").klip_ara, 1);
  const ikinci = await yan(db, { q: {} });
  assert.equal(ikinci.f.pex.length, 0);
});

test("klipYanit: başlıksız (bilinmez) videolar son çare olarak verilir", async () => {
  const db = freshDb();
  kur(db, S3(["space station window", "astronaut helmet", "rocket launch"]));
  const { r, f } = await yan(db, { q: { "space station window": ok([video(11), V(1, "subway-train-window")]), "astronaut helmet": ok([video(12)]), "rocket launch": ok([video(13)]) } });
  assert.equal(f.pex.length, 3);
  assert.deepEqual([...new Set(ids(r))].sort((a, b) => a - b), [11, 12, 13]);
  assert.equal(atamaOku(db, "proje-alaka-1").klip_sorgu, "space station window", "uygun bulan yoksa ilk sorgu");
});

test("klipYanit: ilk arama başarısızsa eski davranış (işaret yok, iade); sonraki arama başarısızsa eldekiyle sürer", async () => {
  const db = freshDb();
  kur(db, S3(["space station window", "astronaut helmet", "rocket launch"]));
  let x = await yan(db, { q: { "space station window": { status: 429, body: {} } } });
  assert.deepEqual(x.r, {});
  assert.equal(x.f.pex.length, 1);
  assert.equal(atamaOku(db, "proje-alaka-1").klip_ara, undefined, "sonraki istek yeniden dener");
  assert.deepEqual(await sayac(db), { avk: 0, sa: 0 }, "iade");
  x = await yan(db, { q: { "space station window": ok([V(2, "space-station-orbit")]), "astronaut helmet": { status: 500, body: {} } } });
  assert.equal(x.f.pex.length, 2);
  assert.ok(ids(x.r).length && ids(x.r).every(i => i === 2), JSON.stringify(x.r));
  assert.equal(atamaOku(db, "proje-alaka-1").klip_ara, 1);
});

test("klipYanit: sahne sorgusu yoksa brif sözlük sorgusu tek arama; başlıksız sonuçlar eskisi gibi verilir", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const a0 = ATAMA({ go: ["Depo rafları"] });
  yazAtama(db, 2, "proje-alaka-2", { ...a0, s: a0.s.filter(s => s.sahne_i <= 3) });
  const { r, f } = await yan(db, { status: 200, body: { videos: [video(11), video(13), video(14)] } }, "proje-alaka-2");
  assert.equal(f.pex.length, 1, "tek sorgu → tek arama");
  assert.deepEqual(r.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 13], [3, 14]]);
});

test("klip_degistir: alakasız aday atlanır; yalnız alakasız varsa 'yok'", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const KL = id => ({ id, url: `https://videos.pexels.com/video-files/${id}/a.mp4`, w: 720, h: 1280, sure: 12, yazar: "Y", yazar_url: `https://www.pexels.com/@y${id}`, pexels_url: `https://www.pexels.com/video/v-${id}/` });
  const a = S3(["space station window", "astronaut helmet", "rocket launch"]);
  const t = { ...a, s: a.s.filter(s => s.sahne_i <= 3), klip_1: KL(21), klip_2: KL(22), klip_3: KL(23), klip_ara: 1, klip_sorgu: "space station window" };
  yazAtama(db, 2, "proje-deg-1", t);
  let r = await deg(db, {}, { pex: ok([V(31, "subway-train-window"), V(32, "space-station-module")]) });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.klip.find(k => k.sahne_i === 2).id, 32);
  yazAtama(db, 2, "proje-deg-2", { ...t });
  r = await deg(db, { proje_id: "proje-deg-2" }, { pex: ok([V(31, "subway-train-window")]) });
  assert.deepEqual(r.body, { ok: false, durum: "yok", sahne_i: 2 });
});

test("alakaKok: -es çoğulları (glasses, boxes, watches) köke iner; tekil -ss bozulmaz", () => {
  assert.equal(klipAlaka(V(1, "glasses-of-water-on-table"), klipKonu("glass of water")), "uygun");
  assert.equal(klipAlaka(V(2, "stacked-cardboard-boxes"), klipKonu("cardboard box")), "uygun");
  assert.equal(klipAlaka(V(3, "luxury-watches-display"), klipKonu("watch")), "uygun");
  assert.equal(klipAlaka(V(4, "houses-in-a-row"), klipKonu("house")), "uygun");
  assert.ok(klipKonu("glass business").has("glass") && klipKonu("glass business").has("business"));
});

test("klipEsle: yedek (bilinmez) video süresi yetse bile uygun videonun önüne geçmez", () => {
  const sah = [0, 1, 2, 3, 4, 5].map(i => ({ sahne_i: i, sure: 4 }));
  const uy = [video(11, { duration: 5 }), video(12, { duration: 6 }), video(13, { duration: 4 })];
  const bi = [video(21, { duration: 30 }), video(22, { duration: 30 }), video(23, { duration: 30 })];
  const k = klipEsle(sah, [...uy, ...bi], "9:16", [], new Set([21, 22, 23]));
  assert.deepEqual([...new Set(k.map(x => x.id))].sort(), [11, 12, 13], JSON.stringify(k.map(x => [x.sahne_i, x.id])));
  const k2 = klipEsle(sah, [uy[0], ...bi], "9:16", [], new Set([21, 22, 23]));
  assert.ok(k2.some(x => x.id === 11) && k2.some(x => x.id === 21), "uygun yetmezse yedek tamamlar");
  assert.deepEqual([...new Set(klipEsle(sah, [...uy, ...bi], "9:16").map(x => x.id))].sort(), [21, 22, 23], "yedek verilmezse eski süre önceliği");
});

test("klipYanit: konu boş (yalnız genel kelimeli sorgular) → süzgeç yok, tek arama", async () => {
  const db = freshDb();
  kur(db, S3(["dark room light", "slow motion night", "empty room window"]));
  const { r, f } = await yan(db, { q: { "dark room light": ok([V(1, "candle-flame"), V(2, "neon-sign"), video(3)]) } });
  assert.equal(f.pex.length, 1);
  assert.deepEqual([...new Set(ids(r))].sort(), [1, 2, 3]);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
});

test("klipYanit: önceki aramalar hep ret, sonraki arama hata → işaret yazılmaz (elde aday yok)", async () => {
  const db = freshDb();
  kur(db, S3(["space station window", "astronaut helmet", "rocket launch"]));
  const x = await yan(db, { q: { "space station window": ok([V(1, "subway-train-window")]), "astronaut helmet": { status: 429, body: {} } } });
  assert.deepEqual(x.r, {});
  assert.equal(x.f.pex.length, 2);
  assert.equal(atamaOku(db, "proje-alaka-1").klip_ara, undefined, "sonraki istek yeniden dener");
});

test("klip_degistir: başlıksız (bilinmez) aday uygun adaydan sonra gelir", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const KL = id => ({ id, url: `https://videos.pexels.com/video-files/${id}/a.mp4`, w: 720, h: 1280, sure: 12, yazar: "Y", yazar_url: `https://www.pexels.com/@y${id}`, pexels_url: `https://www.pexels.com/video/v-${id}/` });
  const a = S3(["space station window", "astronaut helmet", "rocket launch"]);
  yazAtama(db, 2, "proje-deg-1", { ...a, s: a.s.filter(s => s.sahne_i <= 3), klip_1: KL(21), klip_2: KL(22), klip_3: KL(23), klip_ara: 1, klip_sorgu: "space station window" });
  const r = await deg(db, {}, { pex: ok([video(41, { duration: 60 }), V(42, "space-station-module", ), V(43, "subway-window")].map((v, j) => j === 1 ? { ...v, duration: 3 } : v)) });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.klip.find(k => k.sahne_i === 2).id, 42);
});
