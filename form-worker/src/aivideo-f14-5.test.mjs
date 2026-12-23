// node --test src/aivideo-f14-5.test.mjs — F14-5 sunucu tarafı: "Klibi değiştir" ucu (POST /gen/aivideo mod klip_degistir) ve
// /gen/quota aivideo_kredi.klip_acik sinyali. Kapı (klipAcik), sahiplik, aynı sorgunun sonraki sayfası, ortak kota sayaçları (avk + sa),
// kota dolu → 429 daily_limit scope klip, 429/zaman aşımı → 503 + iade, Ö7 kişi kuralı, sayfa tavanı, aday yoksa "yok".
// D1 yerine node:sqlite; gerçek ağ yok (PEXELS_API_KEY sahte, Pexels yanıtı taklit).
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
const { klipYanit, klipDegistir, klipGosterilir, KLIP_SAYFA_MAX, KLIP_DEG_BODY } = K;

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
      return new Response(JSON.stringify(pex.body ?? {}), { status: pex.status });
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
const KL = (id, o = {}) => ({ id, url: `https://videos.pexels.com/video-files/${id}/a.mp4`, w: 720, h: 1280, sure: 12, yazar: "Yazar " + id,
  yazar_url: `https://www.pexels.com/@y${id}`, pexels_url: `https://www.pexels.com/video/v-${id}/`, ...o });
const ANON = "11111111-2222-4333-8444-555555555555";

// Plan aramasıyla kurulmuş satır: klip_1..3 = 11, 13, 14 (12 sahneye yetmez), klip_sorgu "warehouse"
// F16: klipEsle artık tüm sahneleri ≤3 ardışık gruba böler (5 sahnede gruplar video paylaşırdı). Bu dosya tek sahnenin sayfa/sayaç/kredi
// davranışını sınar; kurulu satır yalnız 3 sahne (1..3) taşır → her sahne kendi grubu, eski düzen [[1,11],[2,13],[3,14]] aynen kalır.
// Grup birlikte değişimi aivideo-f16-arka.test.mjs'de.
async function kurulu(db, p = "proje-deg-1", o = {}) {
  ayar(db, "aivideo_klip", "1");
  const a0 = ATAMA({ go: ["Depo rafları"], ...o });
  yazAtama(db, 2, p, { ...a0, s: a0.s.filter(x => x.sahne_i <= 3) });
  const r = await klipYanit(ctxOf(db).c, { uid: 2, proje: p, day: genDay(), n: 7 });
  assert.deepEqual(r.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 13], [3, 14]]);
  return r;
}

test("klipYanit sorguyu satıra yazar ($.klip_sorgu); ikinci çağrı aynı kalır", async () => {
  const db = freshDb();
  await kurulu(db);
  const a = atamaOku(db);
  assert.equal(a.klip_sorgu, "warehouse");
  assert.equal(a.klip_ara, 1);
  assert.equal(a.klip_sayfa_2, undefined, "plan araması sayfa 1; alan yalnız değiştirmede yazılır");
});

test("klip_degistir: aynı sorgunun 2. sayfası, kullanılan klipler dışlanır, yalnız o sahne değişir; sayaçlar plan aramasıyla ortak", async () => {
  const db = freshDb();
  await kurulu(db);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
  const pex = { status: 200, body: { videos: [video(11), video(13), video(14), video(15), video(16)] } };
  let r = await deg(db, {}, { pex });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.f.pex.length, 1);
  const u = r.f.pex[0].url;
  assert.equal(u.searchParams.get("query"), "warehouse", "planda yazılan sorgu");
  assert.equal(u.searchParams.get("page"), "2");
  assert.equal(u.searchParams.get("per_page"), "10");
  assert.equal(r.f.pex[0].init.headers.authorization, "pk-sahte");
  assert.equal(r.body.ok, true);
  assert.equal(r.body.sahne_i, 2);
  assert.deepEqual(r.body.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 15], [3, 14]]);
  assert.match(r.body.klip[1].url, /^https:\/\/videos\.pexels\.com\//);
  assert.equal(r.body.klip[1].yazar, "Yazar 15");
  let a = atamaOku(db);
  assert.equal(a.klip_2.id, 15);
  assert.equal(a.klip_1.id, 11);
  assert.equal(a.klip_sayfa_2, 2);
  assert.equal(a.klip_deg_2, 1);
  assert.equal(a.klip_sorgu, "warehouse");
  assert.deepEqual(await sayac(db), { avk: 2, sa: 2 }, "AIVIDEO_KLIP_PER_DAY + stok sayaçları");

  r = await deg(db, {}, { pex: { status: 200, body: { videos: [video(15), video(16), video(17)] } } });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.f.pex[0].url.searchParams.get("page"), "3", "her değişim sonraki sayfa");
  assert.equal(r.body.klip[1].id, 16, "15 artık kullanılıyor → 16");
  a = atamaOku(db);
  assert.equal(a.klip_deg_2, 2);
  assert.equal(a.klip_sayfa_2, 3);
  assert.deepEqual(await sayac(db), { avk: 3, sa: 3 });
});

test("klip_degistir: sahne süresine yeten klip önce; yetmiyorsa ilk aday", async () => {
  const db = freshDb();
  await kurulu(db);
  let r = await deg(db, {}, { pex: { status: 200, body: { videos: [video(21, { duration: 2 }), video(22)] } } });
  assert.equal(r.body.klip[1].id, 22);
  r = await deg(db, {}, { pex: { status: 200, body: { videos: [video(23, { duration: 2 })] } } });
  assert.equal(r.body.klip[1].id, 23);
});

test("klip_degistir kota: yönetici AIVIDEO_KLIP_PER_DAY'den muaf (23.12); Stok genel tavanı (GEN_STOCK_PER_DAY) dolu → 429 daily_limit scope klip, Pexels çağrısı yok, satır aynı", async () => {
  const db = freshDb();
  await kurulu(db);
  const r = await deg(db, {}, { env: { AIVIDEO_KLIP_PER_DAY: "1" } });
  assert.equal(r.status, 200, "yönetici: kullanıcı başı günlük klip tavanı yok");
  assert.deepEqual(await sayac(db), { avk: 2, sa: 2 }, "sayaç yine yazılır");
  const once = atamaOku(db);
  const s = await deg(db, {}, { env: { GEN_STOCK_PER_DAY: "2" } });
  assert.equal(s.body.error, "daily_limit");
  assert.equal(s.body.charged, false);
  assert.equal(s.f.pex.length, 0);
  assert.deepEqual(atamaOku(db), once);
  assert.equal(s.status, 429, "stok genel sayacı da ortak");
  assert.equal(s.body.scope, "klip");
});

test("klip_degistir: Pexels 429 / zaman aşımı → 503 busy scope klip, sayaçlar iade, satır aynı", async () => {
  const db = freshDb();
  await kurulu(db);
  const once = atamaOku(db);
  let r = await deg(db, {}, { pex: { status: 429, body: {} } });
  assert.equal(r.status, 503, r.text);
  assert.equal(r.body.error, "busy");
  assert.equal(r.body.scope, "klip");
  const zaman = new Error("t"); zaman.name = "TimeoutError";
  r = await deg(db, {}, { pex: { throw: zaman } });
  assert.equal(r.status, 503);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 }, "iade edildi");
  assert.deepEqual(atamaOku(db), once);
});

test("klip_degistir: aday yoksa {ok:false, durum:'yok'}; sayfa yine ilerler, eski klip kalır", async () => {
  const db = freshDb();
  await kurulu(db);
  const r = await deg(db, {}, { pex: { status: 200, body: { videos: [video(11), video(13), video(14)] } } });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body, { ok: false, durum: "yok", sahne_i: 2 });
  const a = atamaOku(db);
  assert.equal(a.klip_2.id, 13);
  assert.equal(a.klip_sayfa_2, 2);
  assert.equal(a.klip_deg_2, undefined);
  assert.deepEqual(await sayac(db), { avk: 2, sa: 2 }, "arama yapıldı → hak düşer");
});

test("klip_degistir sınırı: $.klip_sayfa = KLIP_SAYFA_MAX → {ok:false, durum:'sinir'}, Pexels/sayaç yok", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "proje-deg-1", ATAMA({ klip_2: KL(13), klip_sayfa_2: KLIP_SAYFA_MAX, klip_sorgu: "office" }));
  const r = await deg(db);
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body, { ok: false, durum: "sinir", sahne_i: 2 });
  assert.equal(r.f.pex.length, 0);
  assert.deepEqual(await sayac(db), { avk: 0, sa: 0 });
  assert.equal(KLIP_SAYFA_MAX, 8);
});

test("klip_degistir Ö7: kişili klip yalnız eski klip kişiliyse ve sahnede rakam/iddia yoksa", async () => {
  const kisiV = video(31, { url: "https://www.pexels.com/video/a-man-working-31/" }), duzV = video(32);
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const s = ATAMA().s;
  s[1] = { ...s[1], metin: "Rapor tek ekranda" };
  // eski kişisiz → kişili aday atlanır, kişisiz seçilir
  yazAtama(db, 2, "proje-deg-1", ATAMA({ s, klip_2: KL(13), klip_sorgu: "office" }));
  let r = await deg(db, {}, { pex: { status: 200, body: { videos: [kisiV, duzV] } } });
  assert.equal(r.body.klip.find(k => k.sahne_i === 2).id, 32);
  // eski kişili + iddiasız → kişili olabilir
  yazAtama(db, 2, "proje-kisi-1", ATAMA({ s, klip_2: KL(13, { kisi: true }), klip_sorgu: "office" }));
  r = await deg(db, { proje_id: "proje-kisi-1" }, { pex: { status: 200, body: { videos: [kisiV] } } });
  assert.equal(r.body.ok, true, r.text);
  assert.equal(r.body.klip[0].id, 31);
  assert.equal(r.body.klip[0].kisi, true);
  // eski kişili ama sahnede rakam → kişili aday yok sayılır
  const s2 = ATAMA().s;
  s2[1] = { ...s2[1], metin: "%40 daha hızlı" };
  yazAtama(db, 2, "proje-iddia-1", ATAMA({ s: s2, klip_2: KL(13, { kisi: true }), klip_sorgu: "office" }));
  r = await deg(db, { proje_id: "proje-iddia-1" }, { pex: { status: 200, body: { videos: [kisiV] } } });
  assert.deepEqual(r.body, { ok: false, durum: "yok", sahne_i: 2 });
});

test("klip_degistir sorgu: planda yazılan sorgu yine brif kelimelerinden arınır; sorgu yoksa sözlükten (ad dışarı gitmez)", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "proje-deg-1", ATAMA({ go: ["Acme ofisi"], klip_2: KL(13), klip_sorgu: "acme office desk" }));
  let r = await deg(db);
  assert.equal(r.f.pex[0].url.searchParams.get("query"), "office desk");
  const s = ATAMA().s;
  s[1] = { ...s[1], gorsel: "Ayşe Kaya depoda kargo kutusu" };
  yazAtama(db, 2, "proje-sozluk-1", ATAMA({ s, klip_2: KL(13) }));
  r = await deg(db, { proje_id: "proje-sozluk-1" });
  const q = r.f.pex[0].url.searchParams.get("query");
  assert.ok(!/ayse|kaya/i.test(q), q);
  assert.match(q, /warehouse|cargo/);
});

test("klip_degistir kapı: klip:true yok / llm_ayar kapalı / anahtar yok / yönetim değil → 404, Pexels sıfır", async () => {
  const db = freshDb();
  await kurulu(db);
  const kapali = async (o, opt, ad) => {
    const r = await deg(db, o, opt);
    assert.equal(r.status, 404, ad + " " + r.text);
    assert.equal(r.f.pex.length, 0, ad);
  };
  await kapali({ klip: undefined }, {}, "klip yok");
  await kapali({ klip: "1" }, {}, "klip dizgi");
  await kapali({}, { env: { PEXELS_API_KEY: "" } }, "anahtar yok");
  await kapali({}, { who: "E" }, "enterprise yönetim değil");
  ayar(db, "aivideo_klip", "0");
  await kapali({}, {}, "llm_ayar 0");
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
});

test("klip_degistir sahiplik + girdi: başka kullanıcının projesi 404; geçersiz proje/sahne 400; klipsiz sahne 400; büyük gövde 413", async () => {
  const db = freshDb();
  await kurulu(db);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  let r = await deg(db, {}, { who: "A" });
  assert.equal(r.status, 404, "A yönetim ama satır B'nin: " + r.text);
  assert.equal(r.f.pex.length, 0);
  for (const [o, alan] of [[{ proje_id: "../x" }, "proje_id"], [{ proje_id: 5 }, "proje_id"], [{ sahne_i: "2" }, "sahne_i"], [{ sahne_i: 0 }, "sahne_i"], [{ sahne_i: 2.5 }, "sahne_i"], [{ sahne_i: 100 }, "sahne_i"], [{ sahne_i: 5 }, "sahne_i"], [{ sahne_i: 9 }, "sahne_i"]]) {
    r = await deg(db, o);
    assert.equal(r.status, 400, JSON.stringify(o) + " " + r.text);
    assert.equal(r.body.field, alan);
    assert.equal(r.f.pex.length, 0);
  }
  r = await deg(db, { proje_id: "proje-yok-1" });
  assert.equal(r.status, 404);
  r = await deg(db, { dolgu: "x".repeat(KLIP_DEG_BODY) });
  assert.equal(r.status, 413);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
});

test("/gen/quota klip_acik: yalnız yönetim + PEXELS_API_KEY + llm_ayar aivideo_klip=1; aksi hâlde alan yok", async () => {
  const db = freshDb();
  const kredi = async (who, env = {}) => (await post(db, "/gen/quota", { anon: ANON }, { who, env })).body.aivideo_kredi;
  const temel = await kredi("B");
  assert.ok(!("klip_acik" in temel), "llm_ayar yok");
  ayar(db, "aivideo_klip", "0");
  assert.deepEqual(await kredi("B"), temel, "llm_ayar 0");
  ayar(db, "aivideo_klip", "1");
  assert.deepEqual(await kredi("B"), { ...temel, klip_acik: true });
  assert.deepEqual(await kredi("B", { PEXELS_API_KEY: "" }), temel, "anahtar yok");
  assert.ok(!("klip_acik" in (await kredi("E"))), "yönetim değil");
  assert.ok(!("klip_acik" in (await kredi("A"))), "yönetim değil");
  const c = { env: { PEXELS_API_KEY: "k" }, db: { prepare() { throw new Error("no such table: llm_ayar"); } } };
  assert.equal(await klipGosterilir(c, true), false, "hata → kapalı");
  assert.equal(await klipGosterilir(c, false), false);
});

test("F14-5b klip_degistir: insansız adaylarda ekran/klavye kısa adlı klip sona; tek aday ekranlıysa yine verilir", async () => {
  const db = freshDb();
  await kurulu(db);
  const ekranli = video(15, { url: "https://www.pexels.com/video/typing-on-a-keyboard-in-a-warehouse-15/" });
  // F14-7: iki aday da aynı alaka katmanında (uygun); başlıksız video bilinmez sayılıp zaten sona düşerdi
  let r = await deg(db, {}, { pex: { status: 200, body: { videos: [ekranli, video(16, { url: "https://www.pexels.com/video/warehouse-shelves-16/" })] } } });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 16], [3, 14]], "Pexels sırası ekranlı önce olsa da temiz klip");
  assert.ok(!("ekran" in r.body.klip[1]), "kayıt biçimi aynı");
  const db2 = freshDb();
  await kurulu(db2);
  r = await deg(db2, {}, { pex: { status: 200, body: { videos: [ekranli] } } });
  assert.equal(r.status, 200, r.text);
  assert.deepEqual(r.body.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 15], [3, 14]], "eleme yok");
});
