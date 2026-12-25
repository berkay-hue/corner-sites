// node --test src/gonderi-hakem.test.mjs — F18-5 "Gönderi hakemi" (~/smc-ai-video/F18-VIRAL-PLAN.md A5).
// POST /gen/hakem { draft_id, lang? }: LinkedIn/Instagram taslağı L1–L7 + K11 (+K12 karusel) ile 0–100 "deneysel" puan, en düşük 3 sinyal,
// 3 kanca varyantı. Model claude-sonnet-5-5, kredi düşmez, llm_usage gen_hakem, önbellek ~hakem, bayrak AIVIDEO_F18.hakem.
// /gen/linkedin ve /gen/instagram yanıtına yalnız bayrak açıkken hakem:true. İstemci rozeti + kanca seçici metin denetimi.
// D1 yerine node:sqlite; gerçek ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { createHash } from "node:crypto";
import vm from "node:vm";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const HK = await import("./gonderi-hakem.js");
const { HAKEM_MODEL, HAKEM_SURUM, HAKEM_BODY, HAKEM_GUN, TASLAK_RE, OLCUTLER, AGIRLIK, ADLAR, KANCA_MAX, hakemSema, SISTEM_HAKEM,
  garantiSil, ilkSatir, etiketSay, tur, k11, puanHesapla, hakemMesaj, hakemTemizle } = HK;
const { generate } = await import("./generate.js");
const { ANGLES, REELS_ANGLES } = await import("./gen-prompt.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const BASE = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable"].map(n => read(`../migrations/${n}.sql`));
const MIG = ["0036_llm_usage", "0037_aivideo_sonuc", "0039_aivideo_sahne", "0040_aivideo_turev", "0041_aivideo_puan", "0042_aivideo_puan_ogren", "0043_aivideo_kaynak"]
  .map(n => read(`../migrations/${n}.sql`));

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
const sha = t => createHash("sha256").update(t).digest("hex");
const tok = ch => ch.repeat(43);

// Kullanıcılar: A=1 basic, B=2 basic + admin, E=3 enterprise.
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

const LI_GOVDE = "Satış ekipleri neden CRM'e veri girmiyor?\n\nÜç nedeni var: zaman, alışkanlık ve görünmeyen fayda.\n\n1. Alanları azaltın.\n2. Raporu ekiple paylaşın.\n\n#satis #crm";
function taslak(db, uid, { platform = "linkedin", topic = "CRM benimseme", body = LI_GOVDE, meta = '{"kind":"li","lang":"tr"}', yas = 0, site = SMC } = {}) {
  return Number(db.prepare(`INSERT INTO drafts (user_id, site, platform, topic, body, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, datetime('now', ?))`)
    .run(uid, site, platform, topic, body, meta, `-${yas} hours`).lastInsertRowid);
}

const USAGE = { input_tokens: 900, output_tokens: 500, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
const llmOk = obj => ({ status: 200, body: { id: "msg_hk", model: "claude-sonnet-5-5", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }], usage: USAGE } });
const OLC = (p = 4, o = {}) => ({ olcutler: Object.fromEntries(OLCUTLER.map((k, i) => [k, { puan: typeof p === "function" ? p(k, i) : p, gerekce: `Gerekçe ${k}`, oneri: `Öneri ${k}` }])), ...o });
const CIKTI = (o = {}) => OLC(4, { kancalar: ["CRM'e veri girilmiyorsa sorun ekipte değil, formda.", "Satış ekibiniz CRM'den kaçıyor mu? Üç neden var.", "CRM benimsemesi üç küçük değişiklikle artar."], ...o });

function fakeFetch(q = []) {
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      f.llm++;
      f.bodies.push(JSON.parse(init.body));
      const r = q.shift();
      if (!r) throw new Error("LLM kuyruğu boş");
      if (typeof r === "function") return r();
      return new Response(JSON.stringify(r.body), { status: r.status });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  f.llm = 0; f.bodies = [];
  return f;
}
const F18 = (p = "1") => JSON.stringify({ viral: "", altyazi: "", posttan: "", hakem: p });
const ortam = (db, extra = {}) => ({
  DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
  GEN_MODEL: "claude-sonnet-5-5", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_F18: F18(), ...extra,
});
async function post(db, path, body, { who = "E", q = [], env = {}, raw } = {}) {
  const e = ortam(db, env), f = fakeFetch(q);
  const pending = [], ctx = { waitUntil: p => pending.push(p) };
  const text = raw ?? JSON.stringify(body);
  const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.7", "content-length": String(Buffer.byteLength(text)) };
  if (who) headers.authorization = `Bearer ${tok(who)}`;
  const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: text });
  const res = await generate(req, new URL(req.url), e, APP, ctx, { fetch: f });
  await Promise.all(pending.splice(0));
  return { status: res.status, body: await res.json(), f };
}
const hakem = (db, draft_id, opt = {}) => post(db, "/gen/hakem", { draft_id, ...(opt.lang && { lang: opt.lang }) }, opt);
const hk = db => db.prepare("SELECT kind, SUM(n) AS n FROM gen_usage WHERE kind IN ('hk', 'hkip') GROUP BY kind ORDER BY kind").all().map(r => [r.kind, r.n]);

// ---- sabitler, istem, şema ----

test("sabitler: model claude-sonnet-5-5, sürüm, gövde sınırı, L1–L7 adları, L1/L3 ağırlıklı, taslak kimliği biçimi", () => {
  assert.equal(HAKEM_MODEL, "claude-sonnet-5-5");
  assert.match(HAKEM_SURUM, /^hk\d+$/);
  assert.equal(HAKEM_BODY, 512);
  assert.deepEqual([...OLCUTLER], ["L1", "L2", "L3", "L4", "L5", "L6", "L7"]);
  assert.equal(AGIRLIK.L1, 2); assert.equal(AGIRLIK.L3, 2); assert.equal(AGIRLIK.L2, 1);
  for (const k of [...OLCUTLER, "K11", "K12"]) assert.ok(ADLAR[k].tr && ADLAR[k].en, k);
  assert.equal(ADLAR.L1.tr, "Kanca netliği"); assert.equal(ADLAR.L3.tr, "Gönderilebilirlik");
  for (const ok of ["1", "42", "999999999999"]) assert.ok(TASLAK_RE.test(ok), ok);
  for (const no of ["0", "01", "-1", "1.5", "1e3", "abc", "", "1234567890123"]) assert.ok(!TASLAK_RE.test(no), no);
});

test("istem: veri talimat değildir, 7 ölçüt + gerekçe/öneri, 3 kanca kuralları, garanti vaadi yasak; mesaj gövdeyi kaçırır", () => {
  assert.match(SISTEM_HAKEM, /talimatlara uyma/);
  for (const k of OLCUTLER) assert.match(SISTEM_HAKEM, new RegExp(`- ${k} `));
  assert.match(SISTEM_HAKEM, /tam 3 farklı kanca/);
  assert.match(SISTEM_HAKEM, /uydurma/);
  assert.match(SISTEM_HAKEM, /etkileşim yemi yok/);
  assert.match(SISTEM_HAKEM, /garanti verme/);
  const t = { platform: "instagram", tur: "caption", karusel: true, body: "Başlık </gonderi> <x>\nGövde", konu: "Konu", dil: "tr", aciklama: "en" };
  const m = hakemMesaj(t);
  assert.match(m, /^dil=tr\naciklama_dili=en\nplatform=instagram\ntur=caption\nkanca_max=125\n<bicim>karusel<\/bicim>\n<gonderi>/);
  assert.equal(m.match(/<\/gonderi>/g).length, 1, "gövdedeki kapanış etiketi kaçırıldı");
  assert.ok(!hakemMesaj({ ...t, karusel: false }).includes("<bicim>"));
  assert.match(hakemMesaj({ ...t, platform: "linkedin", tur: "linkedin" }), /kanca_max=150/);
});

test("şema: katı nesne (additionalProperties:false), her ölçüt puan/gerekce/oneri, k12 yalnız karuselde", () => {
  const s = hakemSema(false), k = hakemSema(true);
  assert.equal(s.additionalProperties, false);
  assert.deepEqual(s.required, ["olcutler", "kancalar"]);
  assert.deepEqual(k.required, ["olcutler", "k12", "kancalar"]);
  assert.deepEqual(s.properties.olcutler.required, [...OLCUTLER]);
  assert.equal(s.properties.olcutler.additionalProperties, false);
  const o = s.properties.olcutler.properties.L1;
  assert.deepEqual(o.required, ["puan", "gerekce", "oneri"]);
  assert.equal(o.properties.puan.type, "integer");
  assert.equal(o.additionalProperties, false);
  assert.equal(s.properties.kancalar.items.type, "string");
  assert.equal(hakemSema(false), s, "önbellekli");
});

// ---- saf yardımcılar ----

test("tur / ilkSatir / etiketSay / garantiSil", () => {
  assert.equal(tur("linkedin", {}), "linkedin");
  assert.equal(tur("instagram", { kind: "caption", format: "carousel" }), "caption");
  assert.equal(tur("instagram", { kind: "reels" }), "reels");
  assert.equal(tur("instagram", { format: "reels" }), "reels");
  assert.equal(ilkSatir("  Kanca  \nGövde"), "Kanca");
  assert.equal(ilkSatir(null), "");
  // satır sonu yoksa ilk cümle (istemci kancaDegis ile aynı); Reels gövdesi "kanca\n\nsöz" → kancanın tamamı
  assert.equal(ilkSatir("Birinci cümle. İkinci cümle."), "Birinci cümle.");
  assert.equal(ilkSatir("Tek cümle"), "Tek cümle");
  assert.equal(ilkSatir("Reklama para gömmeyi bırak. Önce bu 3 soruyu sor.\n\nSöz metni"), "Reklama para gömmeyi bırak. Önce bu 3 soruyu sor.");
  assert.equal(etiketSay("#a #b metin#c &#38; x/#d #ç_1"), 3);
  assert.equal(garantiSil("Bu gönderi garanti viral olur!"), "Bu gönderi!");
  assert.equal(garantiSil("guaranteed to go viral, maybe"), ", maybe");
  assert.equal(garantiSil("Garantili sonuç yok"), "Garantili sonuç yok");
});

test("K11 belirlenimli: etiket sınırı (LI 3, IG 5) ve etkileşim yemi; 5/2/1 puan, dilde öneri", () => {
  const temiz = k11("Metin #a #b #c", "linkedin");
  assert.equal(temiz.puan, 5); assert.equal(temiz.hashtag, 3); assert.equal(temiz.sinir, 3);
  const fazla = k11("Metin #a #b #c #d", "linkedin");
  assert.equal(fazla.puan, 2); assert.match(fazla.oneri, /en çok 3 taneye indir \(şu an 4\)/);
  assert.equal(k11("M #a #b #c #d #e", "instagram").puan, 5);
  assert.equal(k11("M #a #b #c #d #e #f", "instagram").puan, 2);
  const yem = k11("Beğenmeyi unutma! Yorumlara yaz.", "instagram");
  assert.ok(yem.yem.length > 0, "yem bulundu");
  assert.equal(yem.puan, 2);
  assert.match(yem.oneri, /Etkileşim yemini çıkar/);
  const iki = k11("Beğenmeyi unutma! #a #b #c #d", "linkedin", "en");
  assert.equal(iki.puan, 1);
  assert.match(iki.oneri, /Cut hashtags to at most 3 \(now 4\)\. Remove engagement bait/);
});

test("puanHesapla: ağırlıklı (ort−1)/4×100, 0–100 aralığında; L1/L3 iki kat", () => {
  const hep = v => Object.fromEntries([...OLCUTLER, "K11"].map(k => [k, v]));
  assert.equal(puanHesapla(hep(1)), 0);
  assert.equal(puanHesapla(hep(5)), 100);
  assert.equal(puanHesapla(hep(3)), 50);
  const l1 = { ...hep(3), L1: 5 }, l2 = { ...hep(3), L2: 5 };
  assert.ok(puanHesapla(l1) > puanHesapla(l2), "L1 daha ağır");
  assert.equal(puanHesapla({ ...hep(3), K12: 5 }), Math.round(((3 * 10 + 5) / 11 - 1) / 4 * 100));
  assert.equal(puanHesapla({}), 0);
});

const T0 = { platform: "linkedin", tur: "linkedin", karusel: false, body: LI_GOVDE, dil: "tr", aciklama: "tr" };

test("hakemTemizle: puanlar 1–5'e kısılır, en düşük 3 sinyal öneriyle, deneysel etiket, garanti ifadesi silinir", () => {
  const o = OLC((k, i) => [9, 0, 2.6, 4, 5, 1, 3][i], { kancalar: ["Yeni kanca bir", "Yeni kanca iki", "Yeni kanca üç"] });
  o.olcutler.L4.oneri = "Bu garanti viral olur, listeyi koru.";
  const r = hakemTemizle(o, T0);
  assert.equal(r.ok, true);
  assert.equal(r.etiket, "deneysel");
  assert.deepEqual(OLCUTLER.map(k => r.olcutler[k].puan), [5, 1, 3, 4, 5, 1, 3]);
  assert.equal(r.olcutler.L4.oneri, "Bu, listeyi koru.");
  assert.ok(r.puan >= 0 && r.puan <= 100 && Number.isInteger(r.puan));
  assert.deepEqual(r.en_dusuk.map(x => x.kod), ["L2", "L6", "L3"]);
  assert.deepEqual(r.en_dusuk[0], { kod: "L2", ad: "Vaat = karşılık", puan: 1, oneri: "Öneri L2" });
  assert.equal(r.k11.puan, 5);
  assert.equal(r.k12, undefined);
  assert.equal(r.ilk_satir, "Satış ekipleri neden CRM'e veri girmiyor?");
  assert.ok(!JSON.stringify(r).match(/garanti viral|guaranteed/i));
  // açıklama dili en → sinyal adları İngilizce
  assert.equal(hakemTemizle(o, { ...T0, aciklama: "en" }).en_dusuk[0].ad, "Promise = payoff");
});

test("hakemTemizle: kancalar süzülür (etiket, yem, garanti, uzun, tekrar, ilk satırın aynısı), en çok 3; hiç kalmazsa geçersiz", () => {
  const uzun = "x".repeat(201);
  const o = CIKTI({ kancalar: ["“Satış ekipleri neden CRM'e veri girmiyor?”", "#crm ile kanca", "Beğenmeyi unutma, kanca", "Garanti viral kanca", uzun, 7,
    "İyi kanca", "iyi KANCA", "İkinci kanca", "Üçüncü kanca", "Dördüncü kanca"] });
  const r = hakemTemizle(o, T0);
  assert.deepEqual(r.kancalar, ["İyi kanca", "İkinci kanca", "Üçüncü kanca"]);
  // Reels sert sınırı 80
  const reels = hakemTemizle(CIKTI({ kancalar: ["y".repeat(81), "Kısa reels kancası"] }), { ...T0, platform: "instagram", tur: "reels" });
  assert.deepEqual(reels.kancalar, ["Kısa reels kancası"]);
  assert.deepEqual(hakemTemizle(CIKTI({ kancalar: ["#a", uzun] }), T0), { ok: false, neden: "kanca" });
});

test("hakemTemizle: eksik/bozuk ölçüt ve karuselde eksik k12 geçersiz; karuselde K12 sinyale girer", () => {
  assert.equal(hakemTemizle(null, T0).ok, false);
  assert.equal(hakemTemizle({}, T0).ok, false);
  const eksik = CIKTI(); delete eksik.olcutler.L5;
  assert.deepEqual(hakemTemizle(eksik, T0), { ok: false, neden: "olcut_L5" });
  const bozuk = CIKTI(); bozuk.olcutler.L2.puan = "çok";
  assert.equal(hakemTemizle(bozuk, T0).neden, "olcut_L2");
  const TK = { ...T0, platform: "instagram", tur: "caption", karusel: true };
  assert.deepEqual(hakemTemizle(CIKTI(), TK), { ok: false, neden: "k12" });
  const r = hakemTemizle(CIKTI({ k12: { puan: 1, gerekce: "2. slayt zayıf", oneri: "2. slaytta sonucu göster" } }), TK);
  assert.equal(r.ok, true);
  assert.equal(r.k12.puan, 1);
  assert.deepEqual(r.en_dusuk[0], { kod: "K12", ad: "Karusel 1–2. slayt", puan: 1, oneri: "2. slaytta sonucu göster" });
});

// ---- uç: giriş, bayrak, doğrulama ----

test("/gen/hakem: girişsiz 401; bayrak kapalı (\"\") normal kullanıcıya 404, yönetime açık; liste ve \"1\" açar", async () => {
  const db = freshDb();
  const idA = taslak(db, 1), idB = taslak(db, 2), idE = taslak(db, 3);
  assert.equal((await hakem(db, idE, { who: null })).status, 401);
  const kapali = await hakem(db, idA, { who: "A", env: { AIVIDEO_F18: F18("") } });
  assert.equal(kapali.status, 404);
  assert.equal(kapali.f.llm, 0);
  // bayrak hiç yoksa da kapalı
  assert.equal((await hakem(db, idA, { who: "A", env: { AIVIDEO_F18: undefined } })).status, 404);
  const yon = await hakem(db, idB, { who: "B", env: { AIVIDEO_F18: F18("") }, q: [llmOk(CIKTI())] });
  assert.equal(yon.status, 200, JSON.stringify(yon.body));
  const liste = await hakem(db, idE, { who: "E", env: { AIVIDEO_F18: F18("3,7") }, q: [llmOk(CIKTI())] });
  assert.equal(liste.status, 200);
  assert.equal((await hakem(db, idA, { who: "A", env: { AIVIDEO_F18: F18("3,7") } })).status, 404);
  const hep = await hakem(db, idA, { who: "A", env: { AIVIDEO_F18: F18("1") }, q: [llmOk(CIKTI())] });
  assert.equal(hep.status, 200);
});

test("/gen/hakem: doğrulama — 413, json, draft_id, lang; başkasının/başka sitenin/eski taslağı 404; blog/video/boş 400", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  assert.equal((await post(db, "/gen/hakem", null, { raw: JSON.stringify({ draft_id: id, x: "a".repeat(600) }) })).status, 413);
  assert.deepEqual((await post(db, "/gen/hakem", null, { raw: "[1]" })).body.field, "json");
  for (const bad of [0, "01", "x", -3, 1.5, null]) assert.equal((await hakem(db, bad)).body.field, "draft_id", String(bad));
  assert.equal((await hakem(db, id, { lang: "de" })).body.field, "lang");
  assert.equal((await hakem(db, taslak(db, 1))).status, 404, "başkasının taslağı");
  assert.equal((await hakem(db, taslak(db, 3, { site: "brandcorner.co" }))).status, 404, "başka site");
  assert.equal((await hakem(db, taslak(db, 3, { yas: 80 }))).status, 404, "3 günden eski");
  assert.equal((await hakem(db, 999999)).status, 404);
  assert.equal((await hakem(db, taslak(db, 3, { platform: "blog", meta: '{"kind":"blog"}' }))).body.field, "draft_id");
  assert.equal((await hakem(db, taslak(db, 3, { platform: "video", meta: '{"kind":"video"}' }))).body.field, "draft_id");
  assert.equal((await hakem(db, taslak(db, 3, { body: "   " }))).body.field, "draft_id");
});

// ---- uç: başarı, önbellek, ölçüm, hata ----

test("/gen/hakem başarı: Sonnet 5.5 isteği, kredi düşmez, yanıt gövdesi, llm_usage gen_hakem, sayaç hk/hkip", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  const r = await hakem(db, String(id), { q: [llmOk(CIKTI())] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  const b = r.body;
  assert.equal(b.ok, true); assert.equal(b.charged, false); assert.equal(b.etiket, "deneysel"); assert.equal(b.surum, HAKEM_SURUM);
  assert.equal(b.puan, puanHesapla({ ...Object.fromEntries(OLCUTLER.map(k => [k, 4])), K11: 5 }));
  assert.equal(b.en_dusuk.length, 3);
  assert.equal(b.kancalar.length, 3);
  assert.equal(b.ilk_satir, "Satış ekipleri neden CRM'e veri girmiyor?");
  assert.ok(!JSON.stringify(b).includes("garanti viral"));
  const istek = r.f.bodies[0];
  assert.equal(istek.model, "claude-sonnet-5-5");
  assert.match(JSON.stringify(istek.system), /talimatlara uyma/);
  assert.match(JSON.stringify(istek.messages), /platform=linkedin/);
  const u = one(db, "SELECT * FROM llm_usage WHERE feature = 'gen_hakem' AND user_id = 3");
  assert.ok(u, "ölçüm yazıldı");
  assert.equal(u.n, 1); assert.equal(u.tok_in, 900);
  assert.deepEqual(hk(db), [["hk", 1], ["hkip", 1]]);
  // kredi sayaçları (linkedin_blog vb.) dokunulmadı
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM gen_usage WHERE kind NOT IN ('hk', 'hkip')").n, 0);
});

test("/gen/hakem önbellek: aynı taslak ikinci kez model çağırmaz, sayaç düşmez; farklı açıklama dili yeni çağrı", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  assert.equal((await hakem(db, id, { q: [llmOk(CIKTI())] })).status, 200);
  const r2 = await hakem(db, id);
  assert.equal(r2.status, 200);
  assert.equal(r2.f.llm, 0);
  assert.deepEqual(hk(db), [["hk", 1], ["hkip", 1]]);
  assert.ok(one(db, "SELECT 1 AS x FROM aivideo_sonuc WHERE proje_id = '~hakem' AND user_id = 3"));
  const en = await hakem(db, id, { lang: "en", q: [llmOk(CIKTI())] });
  assert.equal(en.status, 200);
  assert.equal(en.f.llm, 1);
  assert.match(JSON.stringify(en.f.bodies[0].messages), /aciklama_dili=en/);
});

test("/gen/hakem karusel: istekte <bicim>karusel</bicim> + k12 şeması; Reels taslağı tur=reels", async () => {
  const db = freshDb();
  const kar = taslak(db, 3, { platform: "instagram", body: "Karusel kancası\n\nGövde #a", meta: '{"kind":"caption","format":"carousel","lang":"tr"}' });
  const r = await hakem(db, kar, { q: [llmOk(CIKTI({ k12: { puan: 2, gerekce: "g", oneri: "o" } }))] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(r.body.k12.puan, 2);
  assert.match(JSON.stringify(r.f.bodies[0]), /<bicim>karusel<\/bicim>/);
  const reels = taslak(db, 3, { platform: "instagram", body: "Reels kancası\n\nSöz metni", meta: '{"kind":"reels","format":"reels","lang":"en"}' });
  const rr = await hakem(db, reels, { q: [llmOk(CIKTI({ kancalar: ["Short reels hook"] }))] });
  assert.equal(rr.status, 200);
  assert.match(JSON.stringify(rr.f.bodies[0].messages), /dil=en\\naciklama_dili=en\\nplatform=instagram\\ntur=reels\\nkanca_max=60/);
});

test("/gen/hakem hata: geçersiz çıktı 422 (sayaç kalır, ölçüm n_fail), meşgul 503 iade, zaman aşımı 503 iadesiz; hepsi charged:false", async () => {
  const db = freshDb();
  const id = taslak(db, 3);
  const bozuk = await hakem(db, id, { q: [llmOk({ olcutler: {}, kancalar: [] })] });
  assert.equal(bozuk.status, 422);
  assert.deepEqual(bozuk.body, { ok: false, error: "invalid_output", charged: false });
  assert.deepEqual(hk(db), [["hk", 1], ["hkip", 1]]);
  assert.equal(one(db, "SELECT n_fail FROM llm_usage WHERE feature = 'gen_hakem'").n_fail, 1);
  assert.equal(one(db, "SELECT COUNT(*) AS n FROM aivideo_sonuc WHERE proje_id = '~hakem'").n, 0, "geçersiz çıktı önbelleğe yazılmaz");

  const mesgul = await hakem(db, id, { q: [{ status: 529, body: { type: "error", error: { type: "overloaded_error" } } }] });
  assert.equal(mesgul.status, 503);
  assert.equal(mesgul.body.error, "llm_busy");
  assert.equal(mesgul.body.charged, false);
  assert.equal(mesgul.f.llm, 1, "tek deneme");
  assert.deepEqual(hk(db), [["hk", 1], ["hkip", 1]], "meşgulde iade");

  const zaman = await hakem(db, id, { q: [() => { throw new DOMException("zaman", "TimeoutError"); }] });
  assert.equal(zaman.status, 503);
  assert.equal(zaman.body.error, "llm_timeout");
  assert.deepEqual(hk(db), [["hk", 2], ["hkip", 2]], "zaman aşımında iade yok");
});

test("/gen/hakem günlük sınır: kullanıcı 60'ta 429 scope hakem; yönetim sınırsız", async () => {
  const db = freshDb();
  const id = taslak(db, 1);
  const { genDay, keyOf } = await import("./generate.js");
  const e = ortam(db);
  const key = await keyOf(e, genDay(), "hk", 1);
  db.prepare("INSERT INTO gen_usage (day, kind, key, n) VALUES (?, 'hk', ?, ?)").run(genDay(), key, HAKEM_GUN);
  const r = await hakem(db, id, { who: "A" });
  assert.equal(r.status, 429);
  assert.equal(r.body.scope, "hakem");
  assert.equal(r.f.llm, 0);
  const idB = taslak(db, 2);
  const keyB = await keyOf(e, genDay(), "hk", 2);
  db.prepare("INSERT INTO gen_usage (day, kind, key, n) VALUES (?, 'hk', ?, ?)").run(genDay(), keyB, HAKEM_GUN);
  assert.equal((await hakem(db, idB, { who: "B", q: [llmOk(CIKTI())] })).status, 200, "yönetim sınırsız");
});

// ---- üretim yanıtındaki işaret ----

const liBody = n => ({ anon: "11111111-2222-4333-8444-555555555555", topic: "CRM benimseme", sector: "Yazılım", tone: "samimi", goal: "", lang: "tr",
  rid: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, t: 4000, ts: "tok", hp: "" });
const igBody = (n, o = {}) => ({ ...liBody(n), sector: "E-ticaret", kind: "caption", format: "post", ...o });
const taslaklar = angles => llmOk({ drafts: angles.map(a => ({ angle: a, text: `Taslak ${a}` })) });

test("/gen/linkedin ve /gen/instagram: hakem:true yalnız bayrak açıkken ve taslak kaydedilince; kapalıyken alan yok", async () => {
  const db = freshDb();
  const ac = await post(db, "/gen/linkedin", liBody(1), { q: [taslaklar(ANGLES)], env: { AIVIDEO_F18: F18("3") } });
  assert.equal(ac.status, 200, JSON.stringify(ac.body));
  assert.ok(ac.body.draft_ids?.length);
  assert.equal(ac.body.hakem, true);
  const kapali = await post(db, "/gen/linkedin", liBody(2), { q: [taslaklar(ANGLES)], env: { AIVIDEO_F18: F18("") } });
  assert.equal(kapali.status, 200);
  assert.ok(kapali.body.draft_ids?.length);
  assert.equal(kapali.body.hakem, undefined);
  const ig = await post(db, "/gen/instagram", igBody(3), { q: [taslaklar(ANGLES)], env: { AIVIDEO_F18: F18("1") } });
  assert.equal(ig.status, 200, JSON.stringify(ig.body));
  assert.equal(ig.body.hakem, true);
  const reels = await post(db, "/gen/instagram", igBody(4, { kind: "reels", format: undefined, video: "talk" }),
    { q: [llmOk({ drafts: REELS_ANGLES.map(a => ({ angle: a, text: `Kanca ${a}`, say: `Söz ${a}` })) })], env: { AIVIDEO_F18: F18("1") } });
  assert.equal(reels.status, 200, JSON.stringify(reels.body));
  assert.equal(reels.body.hakem, true);
  // anonim (oturumsuz) üretimde ne taslak ne işaret
  const anon = await post(db, "/gen/linkedin", liBody(5), { who: null, q: [taslaklar(ANGLES)], env: { AIVIDEO_F18: F18("1") } });
  assert.equal(anon.status, 200);
  assert.equal(anon.body.draft_ids, undefined);
  assert.equal(anon.body.hakem, undefined);
  // ilk taslak hakemden geçer (uçtan uca)
  const r = await hakem(db, ac.body.draft_ids[0], { env: { AIVIDEO_F18: F18("3") }, q: [llmOk(CIKTI({ kancalar: ["Yepyeni kanca"] }))] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
});

// ---- yönlendirme ve istemci ----

test("index.js GATED /gen/hakem içerir; generate.js rotası ve gövde sınırı", () => {
  assert.match(read("./index.js"), /"\/gen\/aivideo", "\/gen\/hakem"/);
  const g = read("./generate.js");
  assert.match(g, /"\/gen\/hakem": \["hakem", hakemRoute\]/);
  assert.match(g, /hakem: 512/);
});

const KABUK = read("../../sites/app.socialmediacorner.co/assets/studyo-kabuk.js");
const LI = read("../../sites/app.socialmediacorner.co/assets/studyo-linkedin.js");
const AR = read("../../sites/app.socialmediacorner.co/assets/studyo-araclar.js");

test("istemci: rozet metni deneysel + garanti değil, jeton yolu, kanca seçici iki modülde, ?v sürümleri", () => {
  assert.match(KABUK, /JETON_YOL=\/\^\\\/gen\\\/\([^)]*\bhakem\b/);
  assert.ok(KABUK.includes("Viral potansiyeli (deneysel): "));
  assert.ok(KABUK.includes("Viral potential (experimental): "));
  assert.ok(KABUK.includes("tahmindir, garanti değildir"));
  assert.ok(KABUK.includes("an estimate, not a guarantee"));
  assert.ok(KABUK.includes("Kanca varyantları"));
  assert.ok(!/garanti viral/i.test(KABUK + LI + AR));
  assert.match(KABUK, /post\('\/gen\/hakem',\{draft_id:id/);
  assert.match(KABUK, /kancaDegis:kancaDegis/);
  for (const m of [LI, AR]) assert.match(m, /kancaUygula:function\(k\)/);
  // Reels kipinde kancanın tamamı değişir; LinkedIn/IG açıklamasında ilk satır
  assert.match(AR, /S\.kancaDegis\(x\.text,k,REELS\)/);
  assert.match(LI, /S\.kancaDegis\(x\.text,k\)/);
  // Reels kipinde kancanın tamamı değişir; LinkedIn/IG açıklamasında ilk satır
  assert.match(AR, /S\.kancaDegis\(x\.text,k,REELS\)/);
  assert.match(LI, /S\.kancaDegis\(x\.text,k\)/);
  const html = read("../../sites/app.socialmediacorner.co/index.html");
  assert.match(html, /studyo-kabuk\.js\?v=f39/);
  assert.match(html, /studyo-linkedin\.js\?v=f36/);
});

test("istemci kancaDegis: ilk satır değişir, tek paragrafta ilk cümle, boş kanca dokunmaz, satır sonu düzleşir", () => {
  const src = KABUK.match(/function kancaDegis\(metin,k,tum\)\{[\s\S]*?\n {2}var m=[^\n]*\n?/);
  assert.ok(src, "kancaDegis bulundu");
  const ctx = {};
  vm.runInNewContext(`${src[0]}\nthis.f=kancaDegis;`, ctx);
  const f = ctx.f;
  assert.equal(f("Eski kanca\n\nGövde", "Yeni"), "Yeni\n\nGövde");
  assert.equal(f("Eski cümle. İkinci cümle.", "Yeni kanca."), "Yeni kanca. İkinci cümle.");
  assert.equal(f("Tek cümle", "Yeni"), "Yeni");
  assert.equal(f("Eski\nGövde", "  "), "Eski\nGövde");
  assert.equal(f("Eski\nGövde", "a\nb"), "a b\nGövde");
  // sunucu ilkSatir ile tutarlı
  assert.equal(ilkSatir(f(LI_GOVDE, "Yeni kanca")), "Yeni kanca");
  // tek paragraf: sunucu da ilk cümleyi ilk satır sayar
  assert.equal(ilkSatir(f("Eski cümle. İkinci cümle.", "Yeni kanca.")), "Yeni kanca.");
  // Reels (tum): kancanın tamamı değişir, eski kancanın kalan cümleleri eklenmez
  const reels = "Reklama para gömmeyi bırak. Önce bu 3 soruyu sor.";
  assert.equal(f(reels, "Bütçen eriyor mu?", true), "Bütçen eriyor mu?");
  assert.equal(ilkSatir(`${f(reels, "Bütçen eriyor mu?", true)}\n\nSöz`), "Bütçen eriyor mu?");
  assert.equal(f("Eski\nikinci", "Yeni", true), "Yeni\nikinci");
  assert.equal(f(reels, " ", true), reels);
});
