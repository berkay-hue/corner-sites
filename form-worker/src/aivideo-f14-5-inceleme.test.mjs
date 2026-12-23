// node --test src/aivideo-f14-5-inceleme.test.mjs — F14-5 inceleme düzeltmeleri (sunucu): sahne başına sayfa/sayaç ($.klip_sayfa_<i>,
// $.klip_deg_<i>), Pexels'ten önce koşullu ayırma (409 isleniyor), "sahne başına 2 ücretsiz, sonra 1 kredi" (vg; reserve/iade, 402),
// klip_oku (yeniden açılış), Geliştir çocuğuna klip kalıtımı (klipKalit), Pexels yazar adının denetim karakterlerinden arınması.
// Düzen aivideo-f14-5.test.mjs ile aynı (node:sqlite, sahte Pexels; gerçek ağ yok).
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
const { klipYanit, klipOut, KLIP_SAYFA_MAX, KLIP_UCRETSIZ, KLIP_KREDI } = K;
const { klipKalit } = await import("./aivideo-turev.js");
const { krediAyar } = await import("./aivideo-sahne.js");
const { M_UPSERT } = await import("./generate.js");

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


// D1 sarmalayıcıları: (1) aylık plan sayacı dolu (gen_month koşullu artışı satır döndürmez), (2) ayırma UPDATE'inden hemen önce
// eşzamanlı başka isteğin sayfayı ilerletmesi
function d1PlanDolu(db) {
  const b = d1(db);
  return { prepare: b.prepare, batch: async list => {
    const ic = list.filter(s => s.sql !== M_UPSERT), r = ic.length ? await b.batch(ic) : [];
    let k = 0;
    return list.map(s => s.sql === M_UPSERT ? { results: [], success: true, meta: {} } : r[k++]);
  } };
}
function d1Yaris(db, i, deger) {
  const b = d1(db);
  const sar = st => ({ ...st, bind: (...a) => sar(b.prepare(st.sql).bind(...a)), run: async () => {
    if (st.sql.includes(`json_set(atama, '$.klip_sayfa_${i}', ?, '$.klip_deg_${i}'`))
      db.prepare(`UPDATE aivideo_yaratici SET atama = json_set(atama, '$.klip_sayfa_${i}', ?)`).run(deger);
    return st.run();
  } });
  return { prepare: sql => sar(b.prepare(sql)), batch: b.batch };
}
const vgAy = db => Number(one(db, "SELECT n FROM gen_month WHERE user_id = 2 AND kind = 'vg'")?.n ?? 0);
const pexOf = (...ids) => ({ status: 200, body: { videos: ids.map(id => video(id)) } });

test("sayfa sahne başına: 2. ve 3. sahne ayrı ilerler; birinin değişimi ötekinin sayfasını/sayacını kaydırmaz", async () => {
  const db = freshDb();
  await kurulu(db);
  let r = await deg(db, { sahne_i: 2 }, { pex: pexOf(15) });
  assert.equal(r.body.ok, true, r.text);
  assert.equal(r.f.pex[0].url.searchParams.get("page"), "2");
  r = await deg(db, { sahne_i: 3 }, { pex: pexOf(16) });
  assert.equal(r.body.ok, true, r.text);
  assert.equal(r.f.pex[0].url.searchParams.get("page"), "2", "3. sahnenin ilk değişimi de 2. sayfa");
  r = await deg(db, { sahne_i: 2 }, { pex: pexOf(17) });
  assert.equal(r.f.pex[0].url.searchParams.get("page"), "3");
  const a = atamaOku(db);
  assert.equal(a.klip_sayfa_2, 3);
  assert.equal(a.klip_sayfa_3, 2);
  assert.equal(a.klip_deg_2, 2);
  assert.equal(a.klip_deg_3, 1);
  assert.equal(a.klip_sayfa, undefined, "eski satır başı alan yazılmaz");
  assert.deepEqual(r.body.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 17], [3, 16]]);
});

test("sahne başına sınır: 2. sahne tavanda iken 3. sahne yine değişir", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "proje-deg-1", ATAMA({ klip_2: KL(13), klip_3: KL(14), klip_sayfa_2: KLIP_SAYFA_MAX, klip_sorgu: "office" }));
  let r = await deg(db, { sahne_i: 2 });
  assert.deepEqual(r.body, { ok: false, durum: "sinir", sahne_i: 2 });
  r = await deg(db, { sahne_i: 3 }, { pex: pexOf(18) });
  assert.equal(r.body.ok, true, r.text);
  assert.equal(r.body.klip.find(k => k.sahne_i === 3).id, 18);
});

test("'yok': sayaç (klip_deg) artmaz, kredi düşmez, sayfa ilerler → sonraki deneme bir sonraki sayfayı ister", async () => {
  const db = freshDb();
  await kurulu(db);
  let r = await deg(db, {}, { pex: pexOf(11, 13, 14) });
  assert.equal(r.body.durum, "yok");
  r = await deg(db, {}, { pex: pexOf(11) });
  assert.equal(r.body.durum, "yok");
  assert.equal(r.f.pex[0].url.searchParams.get("page"), "3");
  const a = atamaOku(db);
  assert.equal(a.klip_sayfa_2, 3);
  assert.equal(a.klip_deg_2, undefined);
  assert.equal(vgAy(db), 0);
});

test("yarış: ayırmadan önce başka istek sayfayı ilerletirse 409 isleniyor; Pexels/sayaç/kredi yok, satır o isteğinki kalır", async () => {
  const db = freshDb();
  await kurulu(db);
  // ilk değişim (alan yokken) — eşzamanlı istek sayfa 2'yi yazmış
  let r = await deg(db, {}, { env: { DB: d1Yaris(db, 2, 2) } });
  assert.equal(r.status, 409, r.text);
  assert.equal(r.body.error, "isleniyor");
  assert.equal(r.f.pex.length, 0);
  assert.deepEqual(await sayac(db), { avk: 1, sa: 1 });
  let a = atamaOku(db);
  assert.equal(a.klip_sayfa_2, 2, "öteki isteğin yazdığı kalır");
  assert.equal(a.klip_deg_2, undefined);
  // sonraki değişim (sayfa 2 okunmuşken öteki 3'e geçirmiş)
  r = await deg(db, {}, { env: { DB: d1Yaris(db, 2, 3) } });
  assert.equal(r.status, 409, r.text);
  a = atamaOku(db);
  assert.equal(a.klip_sayfa_2, 3);
  assert.equal(a.klip_2.id, 13, "eski klip yerinde");
  // yarış yokken normal sürer: 4. sayfa
  r = await deg(db, {}, { pex: pexOf(19) });
  assert.equal(r.body.ok, true, r.text);
  assert.equal(r.f.pex[0].url.searchParams.get("page"), "4");
});

test("kredi: sahne başına ilk 2 başarılı değişim ücretsiz, 3. değişim 1 vg (yanıtta kredi); 'yok'/kota/Pexels hatasında iade", async () => {
  const db = freshDb();
  await kurulu(db);
  const K = krediAyar(ENV);
  assert.equal(KLIP_UCRETSIZ, 2);
  assert.equal(KLIP_KREDI, 1);
  let r = await deg(db, {}, { pex: pexOf(15) });
  assert.equal(r.body.charged, false);
  assert.equal(r.body.ucretsiz_kalan, 1);
  assert.equal(r.body.kredi, undefined);
  r = await deg(db, {}, { pex: pexOf(16) });
  assert.equal(r.body.charged, false);
  assert.equal(r.body.ucretsiz_kalan, 0);
  // başka sahnenin ücretsiz hakkı ayrı
  r = await deg(db, { sahne_i: 3 }, { pex: pexOf(20) });
  assert.equal(r.body.charged, false);
  assert.equal(r.body.ucretsiz_kalan, 1);
  assert.equal(vgAy(db), 0);
  r = await deg(db, {}, { pex: pexOf(17) });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.ok, true);
  assert.equal(r.body.charged, true);
  assert.equal(r.body.ucretsiz_kalan, 0);
  assert.equal(r.body.kredi.harcanan, KLIP_KREDI * K.birim);
  assert.ok(Number.isInteger(r.body.kredi.kalan) && r.body.kredi.kalan > 0 && r.body.kredi.kalan % K.birim === 0);
  assert.equal(vgAy(db), 1, "aylık video/görsel hakkından 1");
  assert.equal(atamaOku(db).klip_deg_2, 3);
  // 'yok' → kredi iade, sayaç aynı
  r = await deg(db, {}, { pex: pexOf(11, 17, 20) });
  assert.equal(r.body.durum, "yok", r.text);
  assert.equal(vgAy(db), 1);
  assert.equal(atamaOku(db).klip_deg_2, 3);
  // Pexels 429 → kredi iade, sayfa/sayaç geri
  const once = atamaOku(db);
  r = await deg(db, {}, { pex: { status: 429, body: {} } });
  assert.equal(r.status, 503);
  assert.equal(vgAy(db), 1);
  assert.deepEqual(atamaOku(db), once);
  // günlük kota → kredi iade, satır aynı (23.12: yönetici kullanıcı başı 'avk'den muaf; Stok genel 'sa' tavanı herkese)
  r = await deg(db, {}, { env: { GEN_STOCK_PER_DAY: "1" } });
  assert.equal(r.status, 429);
  assert.equal(vgAy(db), 1);
  assert.deepEqual(atamaOku(db), once);
});

test("kredi yetmezse 402 kredi_yetersiz (video_gorsel); Pexels/kota yok, sayfa ve sayaç geri alınır", async () => {
  const db = freshDb();
  ayar(db, "aivideo_klip", "1");
  yazAtama(db, 2, "proje-deg-1", ATAMA({ klip_2: KL(13), klip_sayfa_2: 3, klip_deg_2: 2, klip_sorgu: "office" }));
  const once = atamaOku(db);
  const r = await deg(db, {}, { env: { DB: d1PlanDolu(db) } });
  assert.equal(r.status, 402, r.text);
  assert.equal(r.body.error, "kredi_yetersiz");
  assert.equal(r.body.kind, "video_gorsel");
  assert.equal(r.body.gerek, KLIP_KREDI * krediAyar(ENV).birim);
  assert.equal(r.f.pex.length, 0);
  assert.deepEqual(await sayac(db), { avk: 0, sa: 0 });
  assert.deepEqual(atamaOku(db), once);
  // ilk iki değişim plan dolu olsa da ücretsiz
  yazAtama(db, 2, "proje-deg-2", ATAMA({ klip_2: KL(13), klip_sorgu: "office" }));
  const s = await deg(db, { proje_id: "proje-deg-2" }, { env: { DB: d1PlanDolu(db) }, pex: pexOf(15) });
  assert.equal(s.body.ok, true, s.text);
  assert.equal(s.body.charged, false);
});

test("klip_oku: kayıtlı klipler + sahne sorguları; Pexels/kota yok; başkasının projesi, kapı kapalı, satır yok → 404", async () => {
  const db = freshDb();
  const S = ATAMA().s.map(x => x.sahne_i === 2 ? { ...x, klip: "warehouse shelves" } : x);
  await kurulu(db, "proje-deg-1", { s: S });
  const once = await sayac(db);
  let r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-deg-1" });
  assert.equal(r.status, 200, r.text);
  assert.equal(r.body.ok, true);
  assert.deepEqual(r.body.klip.map(k => [k.sahne_i, k.id]), [[1, 11], [2, 13], [3, 14]]);
  assert.match(r.body.klip[0].url, /^https:\/\/videos\.pexels\.com\//);
  assert.deepEqual(r.body.sorgu, { 2: "warehouse shelves" });
  assert.equal(r.f.pex.length, 0);
  assert.deepEqual(await sayac(db), once);
  assert.equal(vgAy(db), 0);
  // değiştirilen klip okunur
  await deg(db, {}, { pex: pexOf(15) });
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-deg-1" });
  assert.equal(r.body.klip.find(k => k.sahne_i === 2).id, 15);
  // başka yönetim hesabı aynı proje kimliğiyle → 404
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (1, 'admin')").run();
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-deg-1" }, { who: "A" });
  assert.equal(r.status, 404, r.text);
  // satır yok → 404; geçersiz kimlik → 400
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-yok-1" });
  assert.equal(r.status, 404);
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "../x" });
  assert.equal(r.status, 400);
  // kapı: klip:true yok / bayrak kapalı / anahtar yok / yönetim değil
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", proje_id: "proje-deg-1" });
  assert.equal(r.status, 404);
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-deg-1" }, { env: { PEXELS_API_KEY: "" } });
  assert.equal(r.status, 404);
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-deg-1" }, { who: "E" });
  assert.equal(r.status, 404);
  ayar(db, "aivideo_klip", "0");
  r = await post(db, "/gen/aivideo", { mod: "klip_oku", klip: true, proje_id: "proje-deg-1" });
  assert.equal(r.status, 404);
});

test("klipKalit (Geliştir çocuğu): geçerli klip_<i> + arama işareti + sorgu kalıtılır; sahne sayfa/sayaç ve bozuk kayıt kalıtılmaz", () => {
  const eb = { klip_1: KL(11), klip_2: KL(13), klip_4: { id: 9, url: "http://kotu.test/a.mp4" }, klip_ara: 1, klip_sorgu: "warehouse",
    klip_sayfa_2: 3, klip_deg_2: 2 };
  const s = [1, 2, 3, 4].map(i => ({ sahne_i: i }));
  assert.deepEqual(klipKalit(eb, s), { klip_1: KL(11), klip_2: KL(13), klip_ara: 1, klip_sorgu: "warehouse" });
  assert.deepEqual(klipKalit(eb, [{ sahne_i: 2 }]), { klip_2: KL(13), klip_ara: 1, klip_sorgu: "warehouse" });
  assert.deepEqual(klipKalit({ klip_ara: 1, klip_sorgu: "x" }, s), {}, "klip yoksa işaret de yok (yeni arama hakkı)");
  assert.deepEqual(klipKalit(null, s), {});
  assert.deepEqual(klipKalit({ klip_1: KL(11), klip_sorgu: "y".repeat(300) }, s).klip_sorgu.length, 200);
});

test("klipOut: yazar adı denetim/sıfır genişlik/yön karakterlerinden arınır, boşluk tek, ≤120", () => {
  const v = video(41, { user: { name: "Ali\u202e\u200bVeli\n\tX\u2066Y\u0007", url: "https://www.pexels.com/@ali" } });
  assert.equal(klipOut(v, "9:16").yazar, "Ali Veli X Y");
  assert.equal(klipOut(video(42, { user: { name: "a".repeat(300) } }), "9:16").yazar.length, 120);
  assert.equal(klipOut(video(43, { user: { name: 5 } }), "9:16").yazar, "");
});
