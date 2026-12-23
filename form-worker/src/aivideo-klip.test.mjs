// node --test src/aivideo-klip.test.mjs — F14-2 Pexels gerçek video klip araması (src/aivideo-klip.js): sorgu üretimi + kısaltma,
// F16 tüm sahne seçimi, ≤3 farklı video sınırı, dosya seçimi (yön, 720/1080 tavanı, mp4, yalnız videos.pexels.com), json_set SQL biçimi,
// 429/zaman aşımı iadesi, bayrak kapalıyken sıfır Pexels çağrısı ve aynı yanıt, /gen/aivideo yaratıcı plan uçtan uca.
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
const { klipSorgu, sorguKisalt, sorguTemiz, brifYasak, klipSahneler, klipDosya, klipOut, klipEsle, klipYazDeyim, klipAra, klipYanit, klipAcik, KLIP_MAX, KLIP_PER_PAGE } = K;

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

// ---------- sorgu ----------
test("sorgu: Türkçe nesne/mekân → kısa İngilizce, önce insansız; kişi yalnız nesne yoksa; boşsa yedek", () => {
  assert.equal(klipSorgu(["Ofiste bilgisayar başında kahve içen ekip"]), "office computer coffee");
  assert.equal(klipSorgu(["Şehrin üstünde gün batımı, deniz ve dağ"]), "city sunset sea");
  assert.equal(klipSorgu(["Ekip toplantısı", "Müşteri memnuniyeti"]), "team meeting", "yalnız kişi kelimeleri varsa ≤2 kişi kelimesi");
  assert.equal(klipSorgu(["Rapor mu, karar mı?"]), "abstract background");
  assert.equal(klipSorgu([]), "abstract background");
  assert.equal(klipSorgu(["DEPO VE LOJİSTİK", "Kargo kutusu"]), "warehouse logistics cargo", "büyük harf + İ katlanır, en çok 3 nesne");
  assert.equal(klipSorgu(["modern office desk"]), "office desk", "İngilizce metin de eşleşir");
  assert.equal(klipSorgu(["os ev"]), "house", "kısa kök yalnız tam kelimede (os ≠ ...)");
});
test("sorgu kısaltma: yasak karakter atılır, ≤4 kelime, ≤40 karakter; ipucu öncelikli", () => {
  assert.equal(sorguKisalt("Modern <b>office</b>; \"desk\" & laptop!! extra word"), "modern b office b");
  assert.equal(sorguKisalt("çay ve kahve"), "ay ve kahve", "ASCII dışı harf atılır (ipucu İngilizce beklenir)");
  assert.equal(sorguKisalt("a".repeat(30) + " " + "b".repeat(20)), "a".repeat(30), "40 karakteri aşan son kelime düşer");
  assert.equal(sorguKisalt("x".repeat(60)), "", "tek kelime bile sığmazsa boş");
  assert.equal(sorguKisalt(42), "");
  assert.equal(klipSorgu(["Ofis"], "Empty warehouse aisle at night, cinematic"), "empty warehouse aisle at");
  assert.equal(klipSorgu(["Ofis"], "!!!"), "office", "geçersiz ipucu → metinden");
  for (const s of [klipSorgu(["ŞEHİR!! @gece #trafik <script>"]), klipSorgu([], "a/b\\c?d=e&f")]) {
    assert.match(s, /^[a-z0-9 ]{1,40}$/, s);
    assert.ok(s.split(" ").length <= 4, s);
  }
});

// ---------- sahne seçimi ----------
// F16 (arka plan sürekliliği): eski değişmez "kapak/son/kapanış dışlanır, ≤3 sahne" kaldırıldı — klipsiz sahnelerde zemin kararıp
// klipli sahnede açılıyordu. Artık tüm sahneler seçilir; farklı video sınırı (≤KLIP_MAX) klipEsle'de korunur.
test("sahne seçimi (F16): kapak, son ve kapanış dahil TÜM sahneler; sahne sırasıyla, tekrar/aralık dışı/tamsayı olmayan yok", () => {
  const a = ATAMA({ s: [6, 0, 1, 2, 3, 4, 5].map(i => ({ sahne_i: i, yedek_tur: i === 4 ? "kapanis" : "kinetic", sure: 4, veri: { sayilar: i === 1 ? 2 : 0 } })) });
  assert.deepEqual(klipSahneler(7, a).map(x => x.sahne_i), [0, 1, 2, 3, 4, 5, 6]);
  assert.deepEqual(klipSahneler(7, ATAMA({ s: [{ sahne_i: 0 }, { sahne_i: 6 }, { sahne_i: 2, yedek_tur: "kapanis" }] })).map(x => x.sahne_i), [0, 2, 6]);
  assert.deepEqual(klipSahneler(3, ATAMA()).map(x => x.sahne_i), [1, 2], "n=3: sahne_i < n");
  assert.deepEqual(klipSahneler(7, ATAMA({ s: [{ sahne_i: 2.5 }, { sahne_i: "3" }, { sahne_i: -1 }, null] })), [], "tamsayı olmayan / negatif sahne_i yok sayılır");
  assert.deepEqual(klipSahneler(7, ATAMA({ s: [{ sahne_i: 2 }, { sahne_i: 2 }] })).length, 1, "tekrar sahne bir kez");
  assert.deepEqual(klipSahneler(7, null), []);
  assert.deepEqual(klipSahneler(7, ATAMA()).map(x => x.sahne_i), [1, 2, 3, 4, 5]);
});

// ---------- dosya seçimi ----------
test("dosya: dikey 9:16 mobil 720p, masaüstü ≤1080; 4K/yabancı bağlantı/webm/yanlış yön asla; hd ayrı alan", () => {
  const v = video(7);
  assert.equal(klipDosya(v, "9:16").width, 720);
  assert.equal(klipDosya(v, "9:16", 1080).width, 1080);
  assert.equal(klipDosya(v, "16:9").width, 1280, "16:9'da dikey dosyalar elenir, yalnız 1280×720 yatay dosya kalır");
  const yatay = video(8, { video_files: [dosya(1920, 1080), dosya(1280, 720), dosya(960, 540)] });
  assert.equal(klipDosya(yatay, "16:9").width, 1280);
  assert.equal(klipDosya(yatay, "9:16"), null, "yatay klip dikey sahnede yok");
  assert.equal(klipDosya(video(9, { video_files: [dosya(540, 960), dosya(360, 640), dosya(240, 426)] }), "9:16").width, 540, "720 yoksa altının en büyüğü");
  assert.equal(klipDosya(video(10, { video_files: [dosya(2160, 3840)] }), "9:16"), null, "yalnız 4K → yok");
  assert.equal(klipDosya({ id: "x", video_files: [] }, "9:16"), null);
  assert.equal(klipDosya(v, "3:2"), null);
  const o = klipOut(v, "9:16");
  assert.deepEqual(o, {
    id: 7, url: "https://videos.pexels.com/video-files/1/x_720_1280_30fps.mp4", w: 720, h: 1280, sure: 12, yazar: "Yazar 7",
    yazar_url: "https://www.pexels.com/@y7", pexels_url: "https://www.pexels.com/video/v-7/",
    hd: { url: "https://videos.pexels.com/video-files/1/x_1080_1920_30fps.mp4", w: 1080, h: 1920 },
  });
  assert.equal(klipOut(video(5, { url: "https://kotu.test/x", user: { name: "Y", url: "javascript:x" } }), "9:16").pexels_url, null);
  const fps = video(6, { video_files: [dosya(720, 1280, { fps: 60, link: "https://videos.pexels.com/60.mp4" }), dosya(720, 1280, { fps: 25, link: "https://videos.pexels.com/25.mp4" })] });
  assert.equal(klipDosya(fps, "9:16").link, "https://videos.pexels.com/25.mp4", "eşit boyutta ≤31 fps önce");
});
test("eşleme: 3 sahne 3 grup → her sahneye ayrı video, tekrar id yok, süresi yeten önce", () => {
  const s = [{ sahne_i: 1, sure: 5 }, { sahne_i: 2, sure: 2 }, { sahne_i: 3, sure: 4 }];
  const e = klipEsle(s, VIDEOLAR, "9:16");
  assert.deepEqual(e.map(x => [x.sahne_i, x.id, x.bas]), [[1, 11, undefined], [2, 12, undefined], [3, 13, undefined]]);
  // F16: eskiden tek video yalnız bir sahneye gidiyordu (diğerleri klipsiz → zemin kararıyordu); artık komşular aynı videoyu kayıkla sürdürür
  assert.deepEqual(klipEsle(s, [video(1, { duration: 2 })], "9:16").map(x => [x.sahne_i, x.id, x.bas]), [[1, 1, undefined], [2, 1, 5], [3, 1, 7]],
    "tek video tüm sahnelere; bas = önceki sahnelerin süresi; kısa klip ping-pong istemcide");
  assert.deepEqual(klipEsle(s, [], "9:16"), []);
});

// ---------- json_set ----------
test("json_insert: tek UPDATE, sahne başına '$.klip_<i>' yolu + json(?), WHERE user/proje/day; mevcut alanlar korunur", async () => {
  const db = freshDb();
  yazAtama(db, 2, "p-js", ATAMA({ kuyruk_2: 1 }));
  const kl = [{ sahne_i: 2, id: 11, url: "https://videos.pexels.com/a.mp4", w: 720, h: 1280 }, { sahne_i: 4, id: 12, url: "https://videos.pexels.com/b.mp4", w: 720, h: 1280 }];
  const st = klipYazDeyim(d1(db), { uid: 2, proje: "p-js", day: genDay() }, kl);
  assert.equal(st.sql, "UPDATE aivideo_yaratici SET atama = json_insert(atama, ?, json(?), ?, json(?)) WHERE user_id = ? AND proje_id = ? AND day = ?");
  assert.deepEqual(st.args.slice(0, 4), ["$.klip_2", JSON.stringify(kl[0]).replace('"sahne_i":2,', ""), "$.klip_4", JSON.stringify(kl[1]).replace('"sahne_i":4,', "")]);
  assert.deepEqual(st.args.slice(4), [2, "p-js", genDay()]);
  await st.run();
  const a = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = 'p-js'").atama);
  assert.equal(a.klip_2.id, 11);
  assert.equal(a.klip_4.url, "https://videos.pexels.com/b.mp4");
  assert.equal(a.kuyruk_2, 1);
  assert.equal(a.s.length, 5);
  assert.ok(!/sqlite_sequence|\bINSERT\b|ALTER/i.test(st.sql), "göç/yeni satır yok");
});

// ---------- arama + iade ----------
test("arama: tek istek (query, per_page, page=1, orientation, authorization); avk + sa + sh birer artar", async () => {
  const db = freshDb(), { c, f } = ctxOf(db);
  const r = await klipAra(c, { uid: 2, day: genDay(), sorgu: "office desk", oran: "9:16" });
  assert.equal(r.durum, "ok");
  assert.equal(r.videolar.length, VIDEOLAR.length);
  assert.equal(f.pex.length, 1);
  const { url, init } = f.pex[0];
  assert.equal(url.origin + url.pathname, "https://api.pexels.com/videos/search");
  assert.deepEqual(Object.fromEntries(url.searchParams), { query: "office desk", per_page: String(KLIP_PER_PAGE), page: "1", orientation: "portrait" });
  assert.equal(init.headers.authorization, "pk-sahte");
  assert.ok(init.signal instanceof AbortSignal);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
});
test("arama: 429 ve 5xx → iade (sayaçlar 0), boş liste; zaman aşımı ve ağ hatası → iade", async () => {
  for (const [pex, durum] of [[{ status: 429, body: {} }, "429"], [{ status: 503, body: {} }, "hata"],
    [{ throw: new DOMException("zaman", "TimeoutError") }, "zaman"], [{ throw: new TypeError("ağ") }, "hata"]]) {
    const db = freshDb(), { c, f } = ctxOf(db, { pex });
    const r = await klipAra(c, { uid: 2, day: genDay(), sorgu: "office", oran: "16:9" });
    assert.equal(r.durum, durum);
    assert.deepEqual(r.videolar, []);
    assert.equal(f.pex.length, 1);
    assert.equal(f.pex[0].url.searchParams.get("orientation"), "landscape");
    assert.deepEqual(await sayac(db), { avk: 0, sa: 0 }, durum);
  }
});
test("arama: günlük klip tavanı (AIVIDEO_KLIP_PER_DAY) dolunca Pexels çağrılmaz (yönetici muaf, 23.12); Stok genel tavanı (GEN_STOCK_PER_DAY) yöneticide de sayılır", async () => {
  let db = freshDb(), x = ctxOf(db, { env: { AIVIDEO_KLIP_PER_DAY: "1" } });
  assert.equal((await klipAra(x.c, { uid: 3, day: genDay(), sorgu: "a", oran: "9:16" })).durum, "ok");
  assert.equal((await klipAra(x.c, { uid: 3, day: genDay(), sorgu: "a", oran: "9:16" })).durum, "kota");
  assert.equal(x.f.pex.length, 1);
  assert.deepEqual(await sayac(db, 3), { avk: 1, sa: 1 });
  // yönetici (uid 2, user_perms admin): kullanıcı başı 'avk' SINIRSIZ
  db = freshDb(); x = ctxOf(db, { env: { AIVIDEO_KLIP_PER_DAY: "1" } });
  for (let i = 0; i < 3; i++) assert.equal((await klipAra(x.c, { uid: 2, day: genDay(), sorgu: "a", oran: "9:16" })).durum, "ok");
  assert.deepEqual(await sayac(db), { avk: 3, sa: 3 }, "sayaç yine yazılır");
  db = freshDb(); x = ctxOf(db, { env: { GEN_STOCK_PER_DAY: "1" } });
  db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, 'sa', 1)").run(genDay(), await keyOf({ GEN_SALT: "s" }, genDay(), "sa", "global"));
  assert.equal((await klipAra(x.c, { uid: 2, day: genDay(), sorgu: "a", oran: "9:16" })).durum, "kota");
  assert.equal(x.f.pex.length, 0);
  assert.deepEqual(await sayac(db), { avk: 0, sa: 1 }, "reserve kendi geri alır");
});

// ---------- kapı ----------
test("kapı: klip:true değil / anahtar yok → DB'ye bile gidilmez; llm_ayar yok ya da '0', yaratıcı kapalı, yönetim değil → kapalı", async () => {
  const db = freshDb();
  for (const body of [{}, { klip: 1 }, { klip: "true" }, null]) {
    const { c, f, sayim } = ctxOf(db, { body });
    assert.equal(await klipAcik(c, 2), false);
    assert.deepEqual(await klipYanit(c, { uid: 2, proje: "p", day: genDay(), n: 7 }), {});
    assert.equal(sayim.n, 0, JSON.stringify(body));
    assert.equal(f.pex.length, 0);
  }
  let x = ctxOf(db, { env: { PEXELS_API_KEY: "" } });
  assert.equal(await klipAcik(x.c, 2), false);
  assert.equal(x.sayim.n, 0);
  x = ctxOf(db);
  assert.equal(await klipAcik(x.c, 2), false, "llm_ayar satırı yok → kapalı");
  ayar(db, "aivideo_klip", "0");
  assert.equal(await klipAcik(x.c, 2), false);
  ayar(db, "aivideo_klip", "1");
  assert.equal(await klipAcik(x.c, 2), true);
  assert.equal(await klipAcik(x.c, 3), false, "yönetim değil (enterprise)");
  assert.equal(await klipAcik(ctxOf(db, { env: { AIVIDEO_YARATICI: "" } }).c, 2), true, "'' = yaratıcı yalnız yönetim");
  const yok = new DatabaseSync(":memory:");
  assert.equal(await klipAcik(ctxOf(yok).c, 2), false, "tablo yok → kapalı, atmaz");
});
// F16: eskiden ≤3 SAHNE klip alıyordu (klip_4 yok); artık tüm sahneler, ≤3 FARKLI video, ardışık gruplar aynı videoyu bas kayığıyla sürdürür
test("klipYanit: tüm sahnelere klip (≤3 farklı video) yazılır ve döner; ikinci çağrı aramasız aynı klipler (kota yok); 429'da {} ve iade", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "p-y", ATAMA({ go: ["Depo rafları"] }));
  let x = ctxOf(db);
  const r = await klipYanit(x.c, { uid: 2, proje: "p-y", day: genDay(), n: 7 });
  assert.deepEqual(r.klip.map(k => [k.sahne_i, k.id, k.bas]), [[1, 11, undefined], [2, 11, 4], [3, 13, undefined], [4, 13, 4], [5, 14, undefined]]);
  assert.ok(new Set(r.klip.map(k => k.id)).size <= KLIP_MAX);
  assert.equal(x.f.pex[0].url.searchParams.get("query"), "warehouse", "kullanıcı görsel önerisi (go) sorguya girer");
  const a = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = 'p-y'").atama);
  assert.deepEqual([1, 2, 3, 4, 5].map(j => a[`klip_${j}`].id), r.klip.map(k => k.id));
  assert.equal(a.klip_2.bas, 4);
  assert.equal(a.klip_6, undefined, "atama.s'te olmayan sahne yazılmaz");
  x = ctxOf(db);
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-y", day: genDay(), n: 7 }), r);
  assert.equal(x.f.pex.length, 0);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });

  yazAtama(db, 2, "p-z", ATAMA());
  x = ctxOf(db, { pex: { status: 429, body: {} } });
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-z", day: genDay(), n: 7 }), {});
  assert.equal(x.f.pex.length, 1);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 }, "429 iade edildi");
  assert.equal(JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = 'p-z'").atama).klip_1, undefined);
  x = ctxOf(db, { pex: { status: 200, body: { videos: [] } } });
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-z", day: genDay(), n: 7 }), {}, "sonuç yoksa klip yok (arama yapıldı, iade yok)");
  assert.deepEqual(await klipYanit(ctxOf(db).c, { uid: 2, proje: "yok", day: genDay(), n: 7 }), {}, "satır yok");
});

// ---------- uçtan uca /gen/aivideo ----------
// F16: kapak/kapanış dışlaması kalktı; değişmez artık "≤3 farklı video, tek Pexels çağrısı"
test("plan uçtan uca: yönetim + llm_ayar + klip:true → yanıtta ≤3 farklı video, atamada klip_i, tek Pexels çağrısı", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const b = yBody({ klip: true });
  const r = await call(db, b);
  assert.equal(r.status, 200, r.text);
  const j = JSON.parse(r.text);
  assert.ok(Array.isArray(j.klip) && j.klip.length >= 1, r.text);
  assert.ok(new Set(j.klip.map(k => k.id)).size <= KLIP_MAX, r.text);
  const n = j.film.sahneler.length;
  for (const k of j.klip) {
    assert.ok(k.sahne_i >= 0 && k.sahne_i < n, String(k.sahne_i));
    assert.match(k.url, /^https:\/\/videos\.pexels\.com\//);
  }
  assert.equal(r.f.pex.length, 1);
  assert.equal(r.f.pex[0].url.searchParams.get("orientation"), "portrait");
  const a = JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", b.proje_id).atama);
  for (const k of j.klip) assert.equal(a[`klip_${k.sahne_i}`].id, k.id);
  assert.equal((await sayac(db)).avk, 1);
});
test("plan uçtan uca: bayrak kapalı yollar sıfır Pexels çağrısı + yanıtta klip yok; klipsiz yanıtla bayt bayt aynı", async () => {
  const yanit = async (o, env = {}, who = "B", hazir = db => ayar(db, "aivideo_klip", "1")) => {
    const db = freshDb();
    hazir(db);
    pN = 900;  // aynı proje_id → aynı yanıt baytları
    const r = await call(db, yBody(o), { env, who });
    assert.equal(r.status, 200, r.text);
    assert.equal(r.f.pex.length, 0, JSON.stringify(o));
    assert.ok(!("klip" in JSON.parse(r.text)));
    return r.text;
  };
  const temel = await yanit({}, {}, "B", () => {});
  assert.equal(await yanit({ klip: true }, {}, "B", () => {}), temel, "llm_ayar yok");
  assert.equal(await yanit({ klip: true }, {}, "B", db => ayar(db, "aivideo_klip", "0")), temel, "llm_ayar 0");
  assert.equal(await yanit({ klip: false }), temel, "istekte klip yok");
  assert.equal(await yanit({ klip: true }, { PEXELS_API_KEY: "" }), temel, "anahtar yok");
  const e = await yanit({ klip: true }, {}, "E");
  assert.ok(!e.includes('"klip"'), "yönetim değil");
});
test("plan uçtan uca: Pexels 429 / zaman aşımı → plan yine 200, klip yok, kota iade", async () => {
  for (const pex of [{ status: 429, body: {} }, { throw: new DOMException("zaman", "TimeoutError") }]) {
    const db = freshDb();
    ayar(db, "aivideo_klip", "1");
    const r = await call(db, yBody({ klip: true }), { pex });
    assert.equal(r.status, 200, r.text);
    assert.ok(!("klip" in JSON.parse(r.text)));
    assert.equal(r.f.pex.length, 1);
    assert.deepEqual(await sayac(db), { avk: 0, sa: 0 });
  }
});

// ---------- F14 inceleme düzeltmeleri ----------
const atamaOku = (db, p) => JSON.parse(one(db, "SELECT atama FROM aivideo_yaratici WHERE proje_id = ?", p).atama);

test("inceleme 1: Pexels az klip döndürürse satır başına tek arama — ikinci çağrı aramasız/kotasız, var olan klip döner", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "p-az", ATAMA());
  let x = ctxOf(db, { pex: { status: 200, body: { videos: [video(21)] } } });
  const r = await klipYanit(x.c, { uid: 2, proje: "p-az", day: genDay(), n: 7 });
  // F16: tek video tüm sahnelere (kayıkla); eskiden yalnız sahne 1
  assert.deepEqual(r.klip.map(k => [k.sahne_i, k.id, k.bas]), [[1, 21, undefined], [2, 21, 4], [3, 21, 8], [4, 21, 12], [5, 21, 16]]);
  assert.equal(x.f.pex.length, 1);
  const a = atamaOku(db, "p-az");
  assert.equal(a.klip_ara, 1, "arama işareti yazıldı");
  assert.equal(a.klip_1.id, 21);
  for (let k = 0; k < 3; k++) {
    x = ctxOf(db, { pex: { status: 200, body: { videos: VIDEOLAR } } });
    assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-az", day: genDay(), n: 7 }), r, "isabet/tekrar plan aynı yanıt");
    assert.equal(x.f.pex.length, 0, "yeniden arama yok");
  }
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 }, "kota bir kez");
  assert.equal(atamaOku(db, "p-az").klip_6, undefined);

  yazAtama(db, 2, "p-bos", ATAMA());
  x = ctxOf(db, { pex: { status: 200, body: { videos: [] } } });
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-bos", day: genDay(), n: 7 }), {});
  assert.equal(atamaOku(db, "p-bos").klip_ara, 1, "boş sonuçta da işaret");
  x = ctxOf(db);
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-bos", day: genDay(), n: 7 }), {});
  assert.equal(x.f.pex.length, 0);
  assert.deepEqual(await sayac(db), { avk: 2, sa: 2 });
});

// F16: "var olan id başka sahneye verilmez" yerine: yeni BENZERSİZ videolar var olan id'nin dışından seçilir ve var olan video farklı video
// bütçesine sayılır (≤3 toplam); komşu sahne var olan videoyu yeniden kullanabilir.
test("inceleme 1: var olan klip_<i> ezilmez; arama yalnız eksik sahneler için, yeni videolar var olan id dışından; 429'da işaret yok", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  const eski = { id: 11, url: "https://videos.pexels.com/video-files/1/eski.mp4", w: 720, h: 1280, sure: 12, yazar: "Eski", yazar_url: "", pexels_url: "" };
  yazAtama(db, 2, "p-ek", ATAMA({ klip_2: eski }));
  let x = ctxOf(db, { pex: { status: 429, body: {} } });
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-ek", day: genDay(), n: 7 }), { klip: [{ sahne_i: 2, ...eski }] }, "429: var olan döner");
  assert.equal(atamaOku(db, "p-ek").klip_ara, undefined, "429'da işaret yok (kota iade, sonra yeniden dener)");
  x = ctxOf(db);
  const r = await klipYanit(x.c, { uid: 2, proje: "p-ek", day: genDay(), n: 7 });
  assert.equal(x.f.pex.length, 1);
  assert.deepEqual(r.klip.map(k => k.sahne_i), [1, 2, 3, 4, 5]);
  assert.deepEqual(r.klip[1], { sahne_i: 2, ...eski }, "klip_2 aynen");
  assert.ok(new Set(r.klip.map(k => k.id)).size <= KLIP_MAX, "var olan dahil ≤3 farklı video");
  assert.ok(!r.klip.some((k, j) => j !== 1 && k.id === 11), "bu düzende yeni gruplar var olan id'yi almaz");
  const a = atamaOku(db, "p-ek");
  assert.deepEqual(a.klip_2, eski, "satırda ezilmedi");
  assert.equal(a.klip_ara, 1);
  // eşzamanlı yazım: json_insert var olanı ezmez
  await klipYazDeyim(d1(db), { uid: 2, proje: "p-ek", day: genDay() }, [{ sahne_i: 2, ...eski, id: 99, url: "https://videos.pexels.com/x.mp4" }], { ara: true }).run();
  assert.equal(atamaOku(db, "p-ek").klip_2.id, 11);
  const st = klipYazDeyim(d1(db), { uid: 2, proje: "p", day: "d" }, [], { ara: true });
  assert.equal(st.sql, "UPDATE aivideo_yaratici SET atama = json_set(atama, '$.klip_ara', 1) WHERE user_id = ? AND proje_id = ? AND day = ?");
});

test("inceleme 2: model sorgusundan brif kelimeleri, rakamlı ve tek harfli parçalar atılır; genel görsel sözcükler kalır", async () => {
  const yasak = brifYasak(["Acme Lojistik için tanıtım, iletişim: ayse.kaya@acme.com.tr 0532 111 22 33", "office"], ["Kargo"]);
  assert.equal(sorguTemiz("acme office desk", yasak), "office desk");
  assert.equal(sorguTemiz("ayse kaya acme com", yasak), "");
  assert.equal(sorguTemiz("warehouse 0532 x boxes", yasak), "warehouse boxes");
  assert.equal(sorguTemiz("cargo truck", yasak), "cargo truck", "genel sözlük kelimesi brifte geçse de kalır");
  assert.equal(sorguTemiz("lojistik road", brifYasak(["Lojistik"])), "road", "Türkçe katlanmış brif kelimesi");
  assert.equal(sorguTemiz("modern office", undefined), "modern office");
  assert.ok(brifYasak("x".repeat(50000)).size <= 2, "uzunluk sınırlı");

  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "p-brif", ATAMA({ s: ATAMA().s.map(x => ({ ...x, klip: "acme kaya office desk" })) }));
  let x = ctxOf(db);
  await klipYanit(x.c, { uid: 2, proje: "p-brif", day: genDay(), n: 7, brif: ["Acme ofisi, sahibi Ayşe Kaya"] });
  assert.equal(x.f.pex[0].url.searchParams.get("query"), "office desk");
  yazAtama(db, 2, "p-brif2", ATAMA({ go: ["Depo"], s: ATAMA().s.map(x => ({ ...x, klip: "acme kaya" })) }));
  x = ctxOf(db);
  await klipYanit(x.c, { uid: 2, proje: "p-brif2", day: genDay(), n: 7, brif: ["Acme, Ayşe Kaya"] });
  assert.equal(x.f.pex[0].url.searchParams.get("query"), "warehouse", "model sorgusu tümüyle atılınca sözlük yoluna düşer");
});

test("inceleme 4: acik verilirse kapı yeniden sorgulanmaz; acik:false → DB'ye gidilmez", async () => {
  const db = freshDb();
  yazAtama(db, 2, "p-ac", ATAMA());
  let x = ctxOf(db);
  assert.deepEqual(await klipYanit(x.c, { uid: 2, proje: "p-ac", day: genDay(), n: 7, acik: false }), {});
  assert.equal(x.sayim.n, 0);
  // llm_ayar satırı yok (klipAcik false olurdu) ama çağıran açık dedi: kapı sorgusu yapılmaz, arama yapılır
  x = ctxOf(db);
  const r = await klipYanit(x.c, { uid: 2, proje: "p-ac", day: genDay(), n: 7, acik: true });
  assert.equal(r.klip.length, 5, "F16: tüm sahneler (eskiden 3)");
  assert.equal(x.f.pex.length, 1);
});
