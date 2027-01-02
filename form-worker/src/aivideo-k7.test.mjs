// node --test src/aivideo-k7.test.mjs — video3 F6 (sunucu): AIVIDEO_F18.k7 ayarı, kabuk 3/7 kapısı, plan/sahne/düzeltme/geliştir, palet, kart ağırlığı,
// damgalar. Ayar kapalıyken bayt referansları F6'dan önceki koddan (396105934) alındı. D1 yerine node:sqlite; gerçek ağ yok.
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

const AVM = await import("./aivideo.js"), { mulberry } = AVM;
const K = await import("./aivideo-k7.js");
const IST = await import("./aivideo-istem.js"), { ORNEK_FILM_1 } = IST;
const SI = await import("./aivideo-sahne-istem.js");

const T = await import("./aivideo-turev.js");
const KON = await import("./aivideo-sahne-kontrol.js");
const GD = await import("./aivideo-gorsel-dil.js");
const { puanSurum } = await import("./aivideo-puan.js");
const { kabukAd } = await import("./aivideo-puan-ogren.js");
const { generate } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const GOC = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0018_plans", "0025_user_disable", "0036_llm_usage", "0037_aivideo_sonuc",
  "0039_aivideo_sahne", "0040_aivideo_turev"].map(n => read(`../migrations/${n}.sql`));
const sha = t => createHash("sha256").update(t).digest("hex"), h16 = x => sha(typeof x === "string" ? x : JSON.stringify(x)).slice(0, 16);
const bayt = s => Buffer.byteLength(typeof s === "string" ? s : s.map(x => x.text).join("")), kopya = x => JSON.parse(JSON.stringify(x));
const tok = ch => ch.repeat(43), SMC = "app.socialmediacorner.co";

function d1(db) {
  const stmt = (sql, args = []) => ({ sql, args, bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes), last_row_id: Number(i.lastInsertRowid) } }; } });
  return { prepare: sql => stmt(sql), batch: async l => l.map(s => {
    const p = db.prepare(s.sql);
    if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), success: true, meta: {} };
    return { results: [], success: true, meta: { changes: Number(p.run(...s.args).changes) } };
  }) };
}
// E=1 enterprise, Y=2 enterprise + admin
function freshDb() {
  const db = new DatabaseSync(":memory:");
  for (const m of [SCHEMA, ...GOC]) db.exec(m);
  for (const ch of ["E", "Y"]) {
    const id = Number(db.prepare("INSERT INTO users (site, email, name, role, pass, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', 'enterprise', ?, datetime('now'))")
      .run(SMC, `${ch.toLowerCase()}@ornek.test`, '{"linkedin_blog":5,"video_gorsel":30}').lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(sha(tok(ch)), id);
  }
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  return db;
}
const llm = obj => ({ id: "msg_av", model: "claude-sonnet-5-5-20261201", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify(obj) }],
  usage: { input_tokens: 900, output_tokens: 1500, cache_read_input_tokens: 2400, cache_creation_input_tokens: 0 } });
async function call(db, body, { who = "E", q = [], k7 = "acik", env = {}, yol = "/gen/aivideo" } = {}) {
  const bodies = [], pending = [], f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url !== "https://api.anthropic.com/v1/messages") throw new Error("beklenmeyen fetch " + url);
    bodies.push(JSON.parse(init.body));
    if (!q.length) throw new Error("LLM kuyruğu boş");
    return Response.json(llm(q.shift()));
  };
  const e = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10", GEN_DAILY_CAP: "300", AIVIDEO_ENABLED: "1", AIVIDEO_YARATICI: "1", ...(k7 === null ? {} : { AIVIDEO_F18: JSON.stringify({ k7 }) }), ...env };
  const text = body ? JSON.stringify(body) : undefined, headers = { authorization: `Bearer ${tok(who)}`, "cf-connecting-ip": "203.0.113.7",
    ...(text ? { "content-type": "application/json", "content-length": String(Buffer.byteLength(text)) } : {}) };
  const req = new Request("https://forms.test" + yol, { method: text ? "POST" : "GET", headers, body: text });
  const res = await generate(req, new URL(req.url), e, `https://${SMC}`, { waitUntil: p => pending.push(p) }, { fetch: f });
  await Promise.all(pending);
  return { status: res.status, body: await res.json(), bodies };
}
const metinOf = b => (typeof b.messages[0].content === "string" ? b.messages[0].content : b.messages[0].content.map(x => x.text).join("\n"));
const sistemOf = b => (typeof b.system === "string" ? b.system : b.system.map(x => x.text).join(""));
const at = (db, p) => JSON.parse(db.prepare("SELECT atama FROM aivideo_yaratici WHERE proje_id = ? ORDER BY created_at DESC LIMIT 1").get(p).atama);
const vg = db => db.prepare("SELECT COALESCE(SUM(n), 0) n FROM gen_month WHERE kind = 'vg'").get().n;

const FILM = ORNEK_FILM_1.sahneler, SON = FILM.length - 1;
const filmYap = (sahneEk = () => ({}), ek = {}) => ({ ...kopya(ORNEK_FILM_1), sahneler: FILM.map((s, i) => ({ ...kopya(s), gorsel: `Atölyede ${i + 1}. an, öndeki dolap büyür`, ...sahneEk(i) })), ...ek });
const KAD = ["genis", "yakin", "orta", "yandan", "genis", "ustten", "orta"];
const k7Film = (ek = {}) => filmYap(i => ({ kadraj: KAD[i % 7], ...(i === 0 ? { karakterler: [{ ad: "Müşteri", poz: "isaret", ifade: "gulen" }] } : {}),
  ...(i === 2 ? { karakterler: [{ ad: "Usta", poz: "omuzsilk", ifade: "saskin" }, { ad: "müşteri", poz: "otur", ifade: "kizgin" }] } : {}) }), { anlati: "beklenti_gercek", ...ek });
const planBody = (p, o = {}) => ({ mod: "plan", proje_id: p, konu: "Mobilya siparişinde beklenti ve gerçek, karikatür gibi", sure: 30, ts: "tok", kip: "yaratici", ...o });
const KOD = `sahne(function (c, t, y) {
  var p = y.palet, m = y.veri.metinler;
  c.fillStyle = p.bg; c.fillRect(0, 0, y.w, y.h);
  var a = y.karakter('k1', { x: y.w * 0.5, y: y.h * 0.9, h: y.h * 0.5, poz: 'isaret', ifade: 'gulen' });
  y.balon(m[0] || '', a, { bas: 0.4 });
  y.metin(m[1] || '', y.w * 0.1, y.h * 0.2, { boyut: y.h * 0.05, renk: p.metin });
});`;
const KOD3 = KOD.replace(/  var a = y\.karakter[^\n]+\n  y\.balon[^\n]+\n/, "  y.kutu(c, y.w * 0.2, y.h * 0.4, y.w * 0.5, y.h * 0.3, { dolgu: p.vurgu });\n");
const sahneIste = (db, p, i, o = {}, kod = KOD) => call(db, { mod: "sahne", proje_id: p, sahne_i: i, kabuk: 7, ...o }, { q: [{ kod }] });

// ---- ayar ve kapı ----
test("AIVIDEO_F18.k7: boş/bilinmeyen kapalı, yonetim yalnız yönetici, acik herkes", async () => {
  for (const d of [undefined, "", "1", "true", "ACIK ama", "herkes"]) assert.equal(await K.k7Acik({ env: { AIVIDEO_F18: JSON.stringify({ k7: d }) } }, 1, () => true), false, String(d));
  assert.equal(await K.k7Acik({ env: { AIVIDEO_F18: JSON.stringify({ k7: "yonetim" }) } }, 1, () => false), false);
  assert.equal(await K.k7Acik({ env: { AIVIDEO_F18: JSON.stringify({ k7: "yonetim" }) } }, 1, () => true), true);
  assert.equal(await K.k7Acik({ env: { AIVIDEO_F18: JSON.stringify({ k7: "acik" }) } }, 1, () => false), true);
  for (const d of [undefined, "", "{bozuk", "null", "3", "[]"]) assert.equal(K.k7Kip({ AIVIDEO_F18: d }), "", String(d));
  const wr = read("../wrangler.toml");
  assert.equal(K.k7Kip({ AIVIDEO_F18: wr.match(/^AIVIDEO_F18 = '(.+)'$/m)[1] }), "yonetim", "yalnız yöneticilere açık; müşteriye (acik) geçiş ayrı karar");
  assert.doesNotMatch(wr, /^AIVIDEO_K7\b/m, "ayrı değişken 64 sınırını aşar");
});

test("/gen/quota: aivideo_kredi.k7_acik yalnız açıkken; kapalıyken alan hiç yok", async () => {
  const db = freshDb(), sor = async (who, k7) => (await call(db, { anon: "11111111-1111-4111-8111-111111111111" }, { who, k7, yol: "/gen/quota" })).body.aivideo_kredi;
  assert.ok(await sor("E", ""), "aivideo_kredi var");
  for (const [who, k7, var_] of [["E", "", 0], ["E", null, 0], ["Y", "belki", 0], ["E", "yonetim", 0], ["Y", "yonetim", 1], ["E", "acik", 1]]) {
    const a = await sor(who, k7);
    assert.equal("k7_acik" in a, !!var_, `${who}/${k7}`);
    if (var_) assert.equal(a.k7_acik, true);
  }
});

// ---- kapalıyken bayt bayt aynı ----
const ESKI = { "YAR": "20698803cc6e3e07", "YAR3": "708281afc41ff6ae", "YARK": "bd54fce1570b5687", "SEMA": "86f1412ae327654f", "REV": "e8b59c1df48da7c1", "GEL": "68c822288500044e" };
test("eski istem blokları ve şemaları F6 öncesiyle bayt bayt aynı", () => {
  assert.deepEqual({ YAR: h16(IST.SISTEM_YAR_BLOK), YAR3: h16(SI.SAHNE_SISTEM_YAR3_BLOK), YARK: h16(SI.SAHNE_SISTEM_YARK_BLOK), SEMA: h16(AVM.FILM_SEMA_YAR),
    REV: h16(AVM.REVIZE_SEMA_YAR), GEL: h16(T.gelSemaYar()) }, ESKI);
});

test("plan: ayar kapalı + kabuk 7 = kabuk 3 açık = kabuksuz istek (giden LLM gövdesi, yanıt alanları, atama biçimi aynı)", async () => {
  const yol = async (k7, o) => {
    const db = freshDb(), r = await call(db, planBody("proje-esit-0001", o), { k7, q: [k7Film()] });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    return { giden: r.bodies[0], film: r.body.film, at: at(db, "proje-esit-0001"), vg: vg(db) };
  };
  const a = await yol("", {}), b = await yol("", { kabuk: 7 }), c = await yol("acik", { kabuk: 3 }), d = await yol("yonetim", { kabuk: 7 });
  for (const x of [b, c, d]) { assert.deepEqual(x.giden, a.giden); assert.deepEqual(x.film, a.film); assert.deepEqual(x.at, a.at); assert.equal(x.vg, a.vg); }
  assert.deepEqual(a.giden.system, kopya(IST.SISTEM_YAR_BLOK));
  assert.ok(!("k7" in a.at) && a.at.s.every(x => !x.kd && !x.kr && !x.vl));
  assert.ok(a.film.sahneler.every(s => !("kadraj" in s) && !("karakterler" in s)) && !("anlati" in a.film), "eski yolda k7 alanları düşer");
});

// ---- k7 plan ----
test("plan k7: kendi bloğu ve şeması, damga, kadraj/karakterler/anlati ve atama; hak bugünkü kadar düşer", async () => {
  const db = freshDb(), r = await call(db, planBody("proje-k7-00001", { kabuk: 7 }), { q: [k7Film()] });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual(r.bodies[0].system, kopya(IST.SISTEM_YAR7_BLOK));
  const f = r.body.film;
  assert.equal(f.anlati, "beklenti_gercek");
  assert.ok(f.sahneler.every(s => K.KADRAJ.includes(s.kadraj)));
  f.sahneler.forEach((s, i) => { if (i) assert.notEqual(s.kadraj, f.sahneler[i - 1].kadraj, `ardışık kadraj ${i}`); });
  assert.deepEqual(f.sahneler[2].karakterler.map(k => k.ad), ["Usta", "Müşteri"], "aynı kişi filmde tek yazımla");
  const a = at(db, "proje-k7-00001");
  assert.deepEqual([a.k7.v, a.k7.kr], [1, ["Müşteri", "Usta"]]);
  assert.ok(a.k7.kk.length === 2 && a.k7.kk.every(x => K.KIMLIK.includes(x)) && a.k7.kk[0] !== a.k7.kk[1]);
  assert.ok(a.s.every(x => x.kd));
  assert.ok(f.sahneler.every(s => s.tur === "ozel"), "yaratıcıda tüm sahneler özel");
  const db2 = freshDb(); await call(db2, planBody("proje-k7-00001"), { q: [k7Film()] });
  assert.equal(vg(db), vg(db2));
});

test("karikatür isteğinde model kişi vermezse iki sahneye eklenir; sıradan istemde eklenmez", async () => {
  const say = async konu => (await call(freshDb(), planBody("proje-kr-00001", { kabuk: 7, konu }), { q: [filmYap(i => ({ kadraj: KAD[i % 7] }), { anlati: "duz" })] })).body.film.sahneler.filter(s => s.karakterler).length;
  assert.equal(await say("Karikatürle müşterinin beklentisini ve gerçeği göster"), 2);
  assert.equal(await say("Haftalık raporu tek ekranda topla"), 0);
});

test("karakterIstegi: karikatür cümleleri tanınır, olumsuz ve 20 sıradan istem tetiklemez", () => {
  for (const s of ["Karikatürle müşterinin beklentisini ve gerçeği göster", "KARİKATÜR tarzı kargo videosu", "Çizgi film tadında anlat", "Cartoon about customer expectations",
    "Bizim mobilyanın hayal edilen ve gelen hali, karikatür gibi"]) assert.ok(K.karakterIstegi(s).abarti, s);
  assert.equal(K.karakterIstegi("Diş kliniğimiz için beklenti ve gerçek videosu").anlati, "beklenti_gercek");
  assert.equal(K.karakterIstegi("Expectation vs reality for our gym").anlati, "beklenti_gercek");
  for (const s of ["Karikatür istemiyorum, sade olsun", "No cartoons please, just product shots", "karikatürsüz anlat"]) assert.ok(!K.karakterIstegi(s).abarti, s);
  const SIRADAN = ["Yeni ürün lansmanı duyurusu", "Yaz indirimi başladı, %20", "Kafemizin kahvaltı menüsü", "Ağrısız implant, 10 yıl garanti", "E-ticaret siparişlerini tek panelde topla",
    "Spor salonu üyelik kampanyası", "Emlak danışmanlığı için güven veren tanıtım", "B2B satış ekibine CRM anlat", "Kuaförde saç bakım önerileri", "Muhasebe yazılımı nasıl zaman kazandırır",
    "Beklentileri aşan müşteri hizmeti nasıl yapılır", "Gerçek müşteri yorumları", "Temizlik şirketi haftalık plan", "Oto servis bakım hatırlatması", "Online course launch for teachers",
    "Behind every great coffee is a good bean", "Our new bakery opens on Monday", "How to choose a mattress", "Weekly newsletter tips for founders", "Kargo takip özelliğimiz yayında"];
  assert.equal(SIRADAN.length, 20);
  for (const s of SIRADAN) assert.deepEqual([!!K.karakterIstegi(s).abarti, K.karakterIstegi(s).anlati], [false, undefined], s);
});

// ---- şema ve tavanlar ----
// Yapılandırılmış çıktı sınırı: isteğe bağlı parametre ≤24, birleşim (anyOf / tür dizisi) ≤16, her nesnede additionalProperties:false
function semaOlc(s, o = { istege: 0, birlesim: 0, nesne: 0 }) {
  if (!s || typeof s !== "object") return o;
  if (Array.isArray(s.anyOf) || Array.isArray(s.type)) o.birlesim++;
  for (const x of s.anyOf || []) semaOlc(x, o);
  if (s.type === "object") {
    o.nesne++;
    assert.equal(s.additionalProperties, false);
    for (const [k, v] of Object.entries(s.properties)) { if (!(s.required || []).includes(k)) o.istege++; semaOlc(v, o); }
  }
  if (s.items) semaOlc(s.items, o);
  return o;
}
test("k7 şemaları yapılandırılmış çıktı sınırına sığar", () => {
  for (const [ad, s] of Object.entries({ YAR7: AVM.FILM_SEMA_YAR7, YARK7: AVM.FILM_SEMA_YARK7, V7: AVM.FILM_SEMA_YAR7_VIRAL, VK7: AVM.FILM_SEMA_YARK7_VIRAL, REV7: AVM.REVIZE_SEMA_YAR7,
    GEL7: T.gelSemaYar7(), VARLIK: AVM.semaVarlik ? AVM.semaVarlik(AVM.FILM_SEMA_YARK7_VIRAL) : AVM.FILM_SEMA_YARK7_VIRAL })) {
    const o = semaOlc(s);
    assert.ok(o.istege <= 24 && o.birlesim <= 16, `${ad} ${JSON.stringify(o)}`);
  }
  const sh = AVM.FILM_SEMA_YAR7.properties.sahneler.items;
  assert.ok(sh.required.includes("kadraj") && !sh.required.includes("karakterler"));
  assert.deepEqual(AVM.FILM_SEMA_YAR7.properties.anlati.enum, [...K.ANLATI]);
});

test("bayt tavanları: bloklar ≤6144; karakter/veri belgesi yalnız o aracı kullanan sahnede ve kendi tavanında", () => {
  for (const [ad, b] of Object.entries({ plan: IST.SISTEM_YAR7_BLOK, sahne: SI.SAHNE_SISTEM_YAR7_BLOK, klip: SI.SAHNE_SISTEM_YARK7_BLOK })) assert.ok(bayt(b) <= 6144, `${ad} ${bayt(b)}`);
  assert.ok(bayt(K.KARAKTER_BELGE) <= K.KARAKTER_BELGE_MAX && bayt(K.VERI_BELGE) <= K.VERI_BELGE_MAX);
  for (const b of [SI.SAHNE_SISTEM_YAR7_BLOK, SI.SAHNE_SISTEM_YARK7_BLOK]) { assert.ok(!b.includes(K.KARAKTER_BELGE)); assert.ok(!b.includes(K.VERI_BELGE)); }
});

// ---- sahne ----
test("sahne: kabuk 7 k7 istemi + belge + veri.k7 işareti; kabuk 3 bugünkü blok ve damga; k7 kodu k6 sekmeye verilmez", async () => {
  const db = freshDb(), p = "proje-sh-00001";
  await call(db, planBody(p, { kabuk: 7 }), { q: [k7Film()] });
  const r = await sahneIste(db, p, 0);
  assert.equal(r.body.ok, true, JSON.stringify(r.body));
  assert.ok(sistemOf(r.bodies[0]).includes(SI.SAHNE_SISTEM_YAR7_BLOK));
  const m = metinOf(r.bodies[0]);
  assert.ok(m.includes(K.KARAKTER_BELGE.replaceAll("'k1'", `'${at(db, p).k7.kk[0]}'`)) && !m.includes(K.VERI_BELGE) && !/\bk[12]\b(?=')/.test(m), "kişili sahne: yalnız karakter belgesi");
  assert.deepEqual([r.body.k7.v, r.body.k7.dil, Array.isArray(r.body.k7.veriler)], [1, "tr", true]);
  assert.match(r.body.k7.kart, /^(hy|im|kk|ic|vr|kl|ec|ub|gb|rg|fm|ng)$/);
  const dm = i => db.prepare("SELECT istem_surum FROM aivideo_sahne_kod WHERE sahne_i = ? ORDER BY id DESC LIMIT 1").get(i).istem_surum;
  assert.equal(dm(0), K.K7_SAHNE_SURUM);
  const r1 = await sahneIste(db, p, 1, {}, KOD3);
  assert.ok(!metinOf(r1.bodies[0]).includes(K.KARAKTER_BELGE), "kişisiz sahnede belge yok");
  // açık eski sekme
  const e = await sahneIste(db, p, 3, { kabuk: 3 }, KOD3);
  assert.equal(e.body.ok, true, JSON.stringify(e.body));
  assert.ok(sistemOf(e.bodies[0]).includes(SI.SAHNE_SISTEM_YAR3_BLOK) && !("k7" in e.body));
  assert.equal(dm(3), SI.SAHNE_YAR_SURUM);
  const e0 = await call(db, { mod: "sahne", proje_id: p, sahne_i: 0, kabuk: 3 }, { q: [{ kod: KOD3 }] });
  assert.ok(e0.body.onbellek !== true && !K.k7Kod(e0.body.kod || ""), "k7 kodu önbellekten k6 sekmeye dönmez");
});

test("ayar sonradan kapanınca k7 projesi üretilir ve önbellekten işaretiyle döner; eski proje kabuk 7 ile eski istemi alır", async () => {
  const db = freshDb(), p = "proje-kapan-001";
  await call(db, planBody(p, { kabuk: 7 }), { q: [k7Film()] });
  const s = i => call(db, { mod: "sahne", proje_id: p, sahne_i: i, kabuk: 7 }, { k7: "", q: [{ kod: KOD }] });
  const r = await s(0), r2 = await s(0);
  assert.ok(r.body.ok && r.body.k7.v === 1, JSON.stringify(r.body));
  assert.ok(r2.body.onbellek && r2.bodies.length === 0);
  assert.deepEqual(r2.body.k7, r.body.k7);
  await call(db, planBody("proje-eski-0001"), { q: [filmYap()] });
  const e = await sahneIste(db, "proje-eski-0001", 0, {}, KOD3);
  assert.ok(e.body.ok && sistemOf(e.bodies[0]).includes(SI.SAHNE_SISTEM_YAR3_BLOK) && !("k7" in e.body));
});

test("denetle: k7 yardımcıları yalnız k7 kipinde önek onarımı alır", () => {
  const c = KOD.replace("y.karakter(", "karakter(");
  assert.match(KON.denetleOnar(c, new Set(), { k7: true }).kod || "", /y\.karakter\(/);
  assert.doesNotMatch(KON.denetleOnar(c, new Set()).kod || c, /y\.karakter\(/);
});

// ---- palet ve kart ağırlığı ----
test("paletSec: yoksa amber; varsa model ya da konu paleti; seçilen palet ve marka rengi korunur", async () => {
  const pal = async (o, film = {}, k7 = "acik") => (await call(freshDb(), planBody("proje-pal-0001", { kabuk: 7, palet: "smc-amber", ...o }), { k7, q: [k7Film(film)] })).body.film;
  assert.equal((await pal({}, { palet: "orman" })).palet, "smc-amber");
  assert.equal((await pal({ paletSec: true }, { palet: "orman" }, "")).palet, "smc-amber", "ayar kapalı: davranış aynı");
  assert.equal((await pal({ paletSec: true }, { palet: K.KONU_PALET[1] })).palet, K.KONU_PALET[1]);
  assert.equal((await pal({ paletSec: true }, { palet: "bilinmeyen" })).palet, K.konuPaleti(planBody("").konu));
  assert.equal((await pal({ paletSec: true, palet: "orman" }, { palet: K.KONU_PALET[2] })).palet, "orman", "kullanıcının seçtiği palet");
  const m = await pal({ paletSec: true, renkler: ["#123456", "#abcdef"] }, { palet: K.KONU_PALET[1] });
  assert.equal(m.palet, "smc-amber", "marka rengi varken palet seçilmez");
});

test("gorselSec agirlik: verilmeyince sonuç aynı; verilince 1000 seçimde 12 kartın hepsi çıkar, kat ≤3", () => {
  const ag = K.konuAgirlik("Restoranımızın yeni menüsü") || K.konuAgirlik("Mobilya atölyesi");
  assert.ok(ag && Object.values(ag).every(x => x > 0 && x <= 3), JSON.stringify(ag));
  const sec = (rnd, o) => GD.gorselSec(rnd, o), kod = x => (typeof x === "string" ? x : x.kod);
  for (let i = 0; i < 200; i++) assert.deepEqual(sec(mulberry(i), { son: ["hy"] }), sec(mulberry(i), { son: ["hy"], agirlik: undefined }));
  const gor = new Map(), r = mulberry(11);
  for (let i = 0; i < 1000; i++) { const k = kod(sec(r, { agirlik: ag })); gor.set(k, (gor.get(k) || 0) + 1); }
  assert.equal(gor.size, 12, JSON.stringify([...gor]));
});

// ---- düzeltme: iki damga ----
test("revize: kadrajlı (k7) proje ayar kapalıyken de k7 istemiyle; kadrajsız eski proje eski blok, şema ve mesajla", async () => {
  const dz = async sh => { const db = freshDb(), r = await call(db, { mod: "revize", proje_id: "proje-rev-0001", kip: "yaratici", talimat: "daha canlı", ts: "tok", kabuk: 7,
    film_ozet: { baslik: "B", bpm: 110, sure: 30, dil: "tr", palet: "orman", tarz: "minimal", sahne_sayisi: 7 }, sahneler: [{ i: 1, sahne: sh }] },
  { k7: "", q: [{ sahneler: [{ i: 1, sahne: { ...sh, satirlar: ["Yeni satır"] } }] }] }); assert.equal(r.status, 200, JSON.stringify(r.body)); return r; };
  const eskiSh = { ...kopya(FILM[1]), gorsel: "Dolap büyür" };
  const a = await dz(eskiSh), b = await dz({ ...eskiSh, kadraj: "yakin", karakterler: [{ ad: "Usta", poz: "isaret", ifade: "gulen" }] });
  assert.deepEqual(a.bodies[0].system, kopya(IST.SISTEM_YAR_BLOK));
  assert.deepEqual(a.bodies[0].output_config.format.schema, kopya(AVM.REVIZE_SEMA_YAR));
  assert.ok(!metinOf(a.bodies[0]).includes("kadraj"));
  assert.deepEqual(b.bodies[0].system, kopya(IST.SISTEM_YAR7_BLOK));
  assert.deepEqual(b.bodies[0].output_config.format.schema, kopya(AVM.REVIZE_SEMA_YAR7));
  const s = b.body.sahneler[0].sahne;
  assert.deepEqual([s.kadraj, s.karakterler[0].ad], ["yakin", "Usta"]);
});

// ---- geliştir ----
test("geliştir: k7 ebeveynin çocuğu k7 kalır, kişi kod adları korunur, seçilmeyen sahne kodu ve işareti geçer; eski ebeveyn eski yolda", async () => {
  const Y = { tempo: "hizli", yogunluk: "ayni", vurgu: "ayni", renk: "ayni", derinlik: "ayni", teknik: "koru" };
  const kur = async k7 => {
    const db = freshDb(), p = "proje-gel-00001", r = await call(db, planBody(p, { kabuk: 7 }), { k7, q: [k7 ? k7Film() : filmYap()] });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const s0 = await call(db, { mod: "sahne", proje_id: p, sahne_i: 0, kabuk: 7 }, { k7, q: [{ kod: k7 ? KOD : KOD3 }] });
    db.prepare("UPDATE aivideo_sahne_kod SET durum = 'cizildi'").run();
    const sh = r.body.film.sahneler[2];
    const g = await call(db, { mod: "gelistir", ebeveyn_id: p, sahneler: [2], istek: "Ustanın yerine çırak gelsin", ts: "tok", kabuk: 7,
      film_ozet: { baslik: "B", bpm: 120, sure: 30, dil: "tr", palet: r.body.film.palet, tarz: r.body.film.tarz, sahne_sayisi: FILM.length }, secili: [{ i: 2, sahne: sh }] },
    { k7: "", q: [{ sahneler: [{ i: 2, sahne: { ...kopya(FILM[2]), gorsel: "Çırak dolabı taşır", kadraj: "yakin", karakterler: [{ ad: "Çırak", poz: "tasi", ifade: "yorgun" }, { ad: "Müşteri", poz: "ayakta", ifade: "gulen" }] }, yonerge: Y }] }] });
    assert.equal(g.status, 200, JSON.stringify(g.body));
    return { db, p, s0, g, at: at(db, g.body.proje_id) };
  };
  const a = await kur("acik");
  assert.deepEqual(a.g.bodies[0].system, kopya(IST.SISTEM_YAR7_BLOK));
  assert.ok(metinOf(a.g.bodies[0]).includes("karakterler"));
  assert.deepEqual([a.at.k7.v, a.at.k7.kr], [1, ["Müşteri", "Çırak"]], "Müşteri yerinde kalır, Usta'nın yeri Çırak'a geçer");
  const ebk = at(a.db, a.p).k7;
  assert.deepEqual(ebk.kr, ["Müşteri", "Usta"]);
  assert.ok(a.at.k7.kk[0] === ebk.kk[0] && !ebk.kk.includes(a.at.k7.kk[1]), "aynı kişi aynı yüz, yeni kişi yeni yüz");
  assert.equal(a.at.s.find(x => x.sahne_i === 2).kd, "yakin");
  const s0 = await call(a.db, { mod: "sahne", proje_id: a.g.body.proje_id, sahne_i: 0, kabuk: 7 }, { k7: "" });
  assert.deepEqual([s0.body.kaynak, s0.body.kod, s0.body.k7], ["ebeveyn", a.s0.body.kod, a.s0.body.k7]);
  const b = await kur("");
  assert.deepEqual(b.g.bodies[0].system, kopya(IST.SISTEM_YAR_BLOK));
  assert.deepEqual(b.g.bodies[0].output_config.format.schema, kopya(T.gelSemaYar()));
  assert.ok(!/kadraj|karakterler/.test(metinOf(b.g.bodies[0])));
  assert.ok(!("k7" in b.at) && b.at.s.every(x => !x.kd && !x.kr));
});

test("kisiKalit: yer korunur, kullanılmayan yer yeni kişiye geçer, üçüncü kişi düşer", () => {
  const kr = (...l) => [{ kr: l.map(ad => ({ ad })) }];
  assert.deepEqual(K.kisiKalit(["A", "B"], kr("b")), ["A", "B"]);
  assert.deepEqual(K.kisiKalit(["A", "B"], kr("C", "B")), ["C", "B"]);
  assert.deepEqual(K.kisiKalit(["A", "B"], kr("A", "B", "C")), ["A", "B"]);
  assert.deepEqual(K.kisiKalit(undefined, [{}]), []);
});

// ---- damga ----
test("damgalar: eski sabitler değişmedi, k7 damgaları ayrı; puan kaydı filmin istemini yazar", () => {
  const e = JSON.parse(puanSurum(null, { kabuk: "k7", kol: null })), y = JSON.parse(puanSurum(null, { kabuk: "k7", kol: null, k7: true }));
  assert.equal(e.YAR_SURUM, "av1.3-y7");
  assert.deepEqual([y.YAR_SURUM, y.ISTEM_FIKIR_SURUM, y.GELISTIR_SURUM, y.SAHNE_YAR_SURUM], [K.K7_YAR_SURUM, K.K7_FIKIR_SURUM, K.K7_GELISTIR_SURUM, K.K7_SAHNE_SURUM]);
  assert.deepEqual([kabukAd(7), kabukAd("k7"), kabukAd(3), kabukAd(9)], ["k7", "k7", "k3", null]);
  for (const d of [K.K7_SAHNE_SURUM, K.K7_KLIP_SURUM]) assert.ok(K.k7Damga(d));
  assert.ok(![SI.SAHNE_YAR_SURUM, SI.SAHNE_YARK_SURUM, null].some(K.k7Damga));
});

test("kisiKod: aynı projede sabit, projeden projeye çeşitli; açık cinsiyet tutar; iki kişi farklı", () => {
  const say = new Map(), N = 800;
  for (let i = 0; i < N; i++) {
    const [a, b] = K.kisiKodlari(["Müşteri", "Usta"], `proje-${i}`);
    assert.notEqual(a, b);
    assert.deepEqual(K.kisiKodlari(["müşteri", "USTA"], `proje-${i}`), [a, b]);
    say.set(a, (say.get(a) || 0) + 1);
  }
  assert.equal(say.size, 16, "on altı kimliğin hepsi çıkar");
  assert.ok(Math.max(...say.values()) < N / 8, "hiçbiri baskın değil");
  const K8 = ["ada", "beren", "ece", "lale", "nil", "selin", "yaren", "zeynep"];
  for (let i = 0; i < 60; i++) {
    for (const r of ["Anne", "Kadın müşteri", "the woman"]) assert.ok(K8.includes(K.kisiKod(r, i)), r);
    for (const r of ["Baba", "Mehmet Bey", "old man"]) assert.ok(!K8.includes(K.kisiKod(r, i)), r);
  }
  assert.ok(K.kisiKodlari(["Anne", "Teyze"], "x").every(x => K8.includes(x)));
});

// Belgeden elle yazılmış örnek sahneler (yerel k7 kabuğunda 9:16, 1:1, 16:9 çekilip bakıldı): beklenti/gerçek, yakın tepki, itiraza cevap,
// veri yarışı, perde arkası, masa, kutu yığını. Denetim kodu değiştirmeden geçirmeli.
const ORNEK = {
  bg: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\ny.kareler(2,{baslik:[m[0],m[1]],yon:D?'dikey':'yatay',sira:[0,0.9]},function(k,i){\ny.kutu(c,k.x-20,k.zemin-20,k.w+40,y.h,{r:0,dolgu:i?p.ikincil:p.vurgu});\nvar s=Math.min(k.w*0.34,k.boy*0.5);y.ikon(c,'koltuk',k.x+k.w*0.72,k.zemin-s*(i?0.3:0.42),i?s*0.55:s,{stil:'dolu',renk:p.fg});\nvar a=y.karakter('ada',{x:k.x+k.w*0.3,y:k.zemin,h:k.boy*(D?0.9:0.66),poz:i?'omuzsilk':'seviniyor',ifade:i?'saskin':'gulen',abarti:0.8});\nif(i)y.etki('ter',a);});});",
  yakin: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\nvar x=G?y.w*0.72:y.w*0.5,z=y.h*(D?0.86:0.94),h=y.h*(D?0.5:G?0.66:0.54),q=y.ease.inOut(y.aralik(t,1.3,2));\nc.save();y.kamera({yakin:1+q*0.35,x:x,y:z-h*0.85});\ny.sekil(c,'kemer',x,z-h*0.55,h*0.95,h*1.1,{renk:p.ikincil});\ny.kutu(c,-y.w,z,y.w*3,y.h,{r:0,dolgu:p.vurgu});\nvar a=y.karakter('deniz',{x:x,y:z,h:h,poz:['ayakta','omuzsilk'],ifade:['mutlu','kizgin'],gec:y.aralik(t,1.5,2),tut:'telefon',abarti:0.8});\nif(t>2)y.etki('unlem',a);\nc.restore();\ny.metin(c,t<1.7?m[0]:m[1],{x:G?v.x:y.w/2,y:G?y.h*0.45:v.y+e*2.5,boyut:e*(G?3:2.9),agirlik:800,renk:p.fg,hiza:G?'left':'center',maxGenislik:G?y.w*0.4:v.w,satir:2});});",
  itiraz: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\nvar z=y.h*(D?0.84:0.94),h=y.h*(D?0.4:G?0.6:0.48),q=y.aralik(t,1.8,2.3);\ny.kutu(c,0,z,y.w,y.h,{r:0,dolgu:p.ikincil});\ny.sekil(c,'squircle',y.w*0.5,z-h*0.3,y.w*0.2,h*0.6,{renk:p.soluk});\nvar a=y.karakter('beren',{x:y.w*(G?0.3:0.24),y:z,h:h,poz:'omuzsilk',ifade:['dusunceli','mutlu'],giysi:'hirka',gec:y.aralik(t,2.6,3.1),yon:1});\nvar b=y.karakter('mert',{x:y.w*(G?0.7:0.76),y:z,h:h,poz:['ayakta','isaret'],ifade:'gulen',gec:q,yon:-1,giysi:'onluk'});\nif(t<1.9)y.balon(m[0],a,{bas:0.1,tur:'dusunce'});\nif(t>=1.9)y.balon(m[1],b,{bas:1.9});});",
  veri: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\ny.metin(c,m[0],{x:G?v.x:y.w/2,y:G?y.h*0.45:v.y+e*3,boyut:e*3,agirlik:800,renk:p.fg,hiza:G?'left':'center',maxGenislik:G?y.w*0.34:v.w,satir:2});\ny.yaris(['d1','d2'],{one:'d2',tur:'sutun',x:G?y.w*0.5:v.x,y:G?v.y+v.h*0.06:v.y+v.h*0.26,w:G?y.w*0.42:v.w,h:G?v.h*0.8:v.h*0.62,bas:0.3});});",
  firin: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\nvar z=y.h*(D?0.84:0.92),h=y.h*(D?0.48:G?0.62:0.5),q=y.ease.inOut(y.aralik(t,0.2,2.2)),fx=y.w*(G?0.86:0.84);\ny.kutu(c,0,z,y.w,y.h,{r:0,dolgu:p.ikincil});\ny.sekil(c,'kemer',fx,z-h*0.5,h*0.62,h,{renk:p.fg});\ny.sekil(c,'kemer',fx,z-h*0.32,h*0.4,h*0.5,{renk:p.vurgu});\ny.ikon(c,'ates',fx,z-h*0.26,h*(0.2+0.03*y.vurus(t,2)),{stil:'dolu',renk:p.ikincil});\nvar a=y.karakter('beren',{x:y.w*(G?0.5:0.26)+q*y.w*(G?0.14:0.1),y:z,h:h,poz:t<2.2?'yuruyor':'tasiyor',ifade:'mutlu',tut:'kutu',giysi:'onluk',yon:1,t:t});\nif(t<2.2)y.etki('toz',a);\ny.metin(c,m[0],{x:G?v.x:y.w/2,y:G?y.h*0.42:v.y+e*3,boyut:e*3,agirlik:800,renk:p.fg,hiza:G?'left':'center',maxGenislik:G?y.w*0.36:v.w,satir:2});});",
  masa: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\nvar z=y.h*(D?0.84:0.93),h=y.h*(D?0.48:G?0.62:0.5),x=y.w*(G?0.74:0.4),i,A=['hedef','makas','parilti'];\ny.daire(c,x+h*0.34,z-h*0.9,h*0.2,{dolgu:p.ikincil});\ny.ikon(c,'ay',x+h*0.34,z-h*0.9,h*0.2,{stil:'dolu',renk:p.fg});\ny.kutu(c,0,z,y.w,y.h,{r:0,dolgu:p.vurgu});\ny.karakter('mert',{x:x,y:z,h:h,poz:'yaziyor',ifade:['dusunceli','gulen'],gec:y.aralik(t,2.8,3.3),giysi:'onluk'});\ny.metin(c,m[0],{x:G?v.x:y.w/2,y:G?y.h*0.22:v.y+e*2,boyut:e*3,agirlik:800,renk:p.fg,hiza:G?'left':'center',maxGenislik:G?y.w*0.42:v.w,satir:1});\nfor(i=0;i<3;i++){var q=y.ease.out(y.aralik(t,0.4+i*0.8,0.8+i*0.8)),px=G?v.x+e*2:y.w*(0.22+i*0.28),py=G?y.h*(0.42+i*0.17):v.y+e*(D?8:6.2);\nc.globalAlpha=q;y.ikon(c,A[i],px,py,e*(D?4:3),{stil:'dolu',renk:p.vurgu});\ny.metin(c,m[i+1]||'',{x:G?px+e*3.4:px,y:G?py:py+e*(D?3.6:2.7),boyut:e*1.5,agirlik:700,renk:p.fg,hiza:G?'left':'center',maxGenislik:e*9,satir:1});c.globalAlpha=1;}});",
  kutu: "sahne(function(c,t,y){var D=y.h>y.w*1.2,G=y.w>y.h*1.2,p=y.palet,m=y.veri.metinler,v=y.guvenli,e=Math.min(y.w,y.h*1.3)/34;c.fillStyle=p.bg;c.fillRect(0,0,y.w,y.h);\nvar z=y.h*(D?0.84:0.93),h=y.h*(D?0.48:G?0.6:0.5),x=y.w*(G?0.72:0.5),b=h*0.3,i;\ny.kutu(c,0,z,y.w,y.h,{r:0,dolgu:p.ikincil});\ny.grup(function(c){\ny.karakter('yaren',{x:x,y:z,h:h,poz:['ayakta','omuzsilk'],ifade:['mutlu','saskin'],gec:y.aralik(t,1.2,1.7),abarti:0.9});\nfor(i=0;i<5;i++){var q=y.ease.back(y.aralik(t,0.2+i*0.35,0.6+i*0.35)),s=i%2?1:-1,k=Math.floor(i/2);\nc.globalAlpha=Math.min(1,Math.max(0,q));y.ikon(c,'paket',x+s*Math.min(h*0.48,y.w*0.5-b*0.7),z-b*(0.5+k*0.95)-(1-q)*h*0.35,b,{stil:'dolu',renk:i%2?p.vurgu:p.fg});}c.globalAlpha=1;});\ny.metin(c,m[0],{x:G?v.x:y.w/2,y:G?y.h*0.45:v.y+e*3,boyut:e*3,agirlik:800,renk:p.fg,hiza:G?'left':'center',maxGenislik:G?y.w*0.34:v.w,satir:2});});"
};
test("örnek sahneler sunucu denetiminden değişmeden geçer", () => {
  for (const [ad, kod] of Object.entries(ORNEK)) {
    const d = KON.denetleOnar(kod, new Set(), { k7: true });
    assert.deepEqual([d.ok, d.kod], [true, kod], ad + " " + d.hata);
  }
});

// ---- yayın öncesi inceleme ----
test("konu sözlüğü: benzer yazılan söz yanlış alana düşmez", () => {
  const P = { "Balkon camlama": "smc-amber", "Balayı oteli": "okyanus", "Balıkçı restoranı": "okyanus", "Bal üreticisi": "orman", "Economics tutoring": "kagit", "Apple pie bakery": "kagit",
    "Technical translation": "kagit", "Dış cephe boyama": "smc-amber", "Oyuncak mağazası": "smc-amber", "Appliance repair": "smc-amber", "Ekonomik ofis temizliği": "okyanus",
    "Diş hekimi": "okyanus", "Diş kliniği": "okyanus", "Gece kremi": "kagit", "Kuaför": "kagit", "Takip yazılımı": "gece", "Booking app": "gece", "Takı tasarımı": "mono" };
  for (const [k, p] of Object.entries(P)) assert.deepEqual([k, K.konuPaleti(k)], [k, p]);
});
test("karikatür: çizgi desenli ürün satışı istek değildir, video sözü varsa istektir", () => {
  for (const x of ["Çizgi film karakterli çocuk yatağı satıyoruz", "Karikatürlü kupa satıyoruz", "We sell cartoon mugs"]) assert.equal(K.karikaturIstegi(x), false, x);
  for (const x of ["Karikatür tarzında kupa satan dükkan", "Kupa satıyoruz, karikatür olsun", "Mağazamız için karikatür video", "Karikatürlerle mağazamızı anlat"]) assert.equal(K.karikaturIstegi(x), true, x);
  assert.equal(K.karakterIstegi("Sipariş edilen ve gerçekte gelen").anlati, "beklenti_gercek");
});
test("film: kişili sahnede ustten kalmaz; eklenen kişinin duruşu konuya göre değişir", () => {
  const s = K.sahneK7Temizle({ kadraj: "ustten", karakterler: [{ ad: "Usta", poz: "ayakta", ifade: "mutlu" }] }, {});
  assert.equal(s.kadraj, "orta");
  assert.equal(K.sahneK7Temizle({ kadraj: "ustten" }, {}).kadraj, "ustten");
  const g = new Set();
  for (const tohum of ["kafe", "emlak ofisi", "yazılım", "kuaför", "muhasebe", "diş kliniği", "oto yıkama", "çiçekçi"]) {
    const f = ["genis", "ustten", "orta", "yakin"].map(kadraj => ({ kadraj })); K.filmK7Duzelt(f, { abarti: true, tohum });
    const k = f.filter(x => x.karakterler); assert.equal(k.length, 2);
    assert.ok(k.every(x => x.kadraj !== "ustten") && f.every((x, i) => !i || x.kadraj !== f[i - 1].kadraj));
    assert.notDeepEqual(k[0].karakterler[0].poz, k[1].karakterler[0].poz);
    g.add(JSON.stringify(k.map(x => x.karakterler[0].poz)));
  }
  assert.ok(g.size >= 3, [...g].join());
});
test("revize: kayıtlı ataması k7 taşımayan eski proje kadraj gönderilse de eski istemle düzelir", async () => {
  const yap = async k7 => {
    const db = freshDb(), p = "proje-rev-0002", r = await call(db, planBody(p, { kabuk: 7 }), { k7, q: [k7 ? k7Film() : filmYap()] });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    const sh = { ...kopya(FILM[1]), gorsel: "Dolap büyür", kadraj: "yakin" };
    const z = await call(db, { mod: "revize", proje_id: p, kip: "yaratici", talimat: "daha canlı", ts: "tok", kabuk: 7,
      film_ozet: { baslik: "B", bpm: 110, sure: 30, dil: "tr", palet: "orman", tarz: "minimal", sahne_sayisi: 7 }, sahneler: [{ i: 1, sahne: sh }] },
    { k7: "", q: [{ sahneler: [{ i: 1, sahne: { ...sh, satirlar: ["Yeni satır"] } }] }] });
    assert.equal(z.status, 200, JSON.stringify(z.body)); return z;
  };
  const eski = await yap(""), yeni = await yap("acik");
  assert.deepEqual(eski.bodies[0].system, kopya(IST.SISTEM_YAR_BLOK));
  assert.ok(!metinOf(eski.bodies[0]).includes("kadraj") && !eski.body.sahneler[0].sahne.kadraj);
  assert.deepEqual(yeni.bodies[0].system, kopya(IST.SISTEM_YAR7_BLOK));
});

test("veri: kaynaksız rakamın kaynak satırı \"örnek veri\"dir, \"firma verisi\" denmez; kaynaklıda ad yazılmaz", async () => {
  const { k7Veriler } = await import("./aivideo-k7.js");
  const g = kaynakli => ({ grafik: { noktalar: [{ e: "A", d: 6 }], birim: "saat", kaynakli } });
  assert.equal(k7Veriler(g(false), "tr")[0].kaynakAd, "örnek veri");
  assert.equal(k7Veriler(g(undefined), "en")[0].kaynakAd, "sample data");
  assert.equal("kaynakAd" in k7Veriler(g(true), "tr")[0], false);
  assert.equal(k7Veriler(g(false), "tr")[0].donem, "");
});

test("F8 iç not: kaynaklı rakam yokluğunu anlatan sahne ve açıklama cümlesi çıkar; meşru cümle ve kullanıcının sözü kalır", () => {
  for (const s of ["Güncel, kaynaklı rakamlar bu videoda yok", "Kaynaklı rakam verilmedi. Bu yüzden sayı uydurmuyoruz.", "KAYNAKLI SAYI YOK", "Brifte rakam verilmedi",
    "No sourced numbers here", "Verified figures were not provided", "We don't make up numbers"]) assert.ok(K.icNot(s), s);
  for (const s of ["Kaynak yoksa karar da yok", "Güncel stok verisi yok mu?", "Boş oda, geri gelmeyen gece", "Rakam uydurmayın, faturaya bakın", "Kaynaklı rakam yoksa tahmin edersiniz",
    "Net bir brif hazırlayın", "Your data is missing", "We don't share your data"]) assert.ok(!K.icNot(s), s);
  const sh = (...satirlar) => ({ satirlar, gorsel: "oda", vurus: 4 }), ob = { aciklama: "Boş oda gelir getirmez. Kaynaklı rakam verilmedi. Doluluğu planlayın.",
    sahneler: [sh("Boş oda"), sh("Kaynaklı rakam", "verilmedi"), sh("Gece geçti"), sh("Planlayın")] }, once = JSON.stringify(ob), uy = [];
  const r = K.icNotSil(ob, "Otelde boş oda neye mal olur? Güncel ve kaynaklı rakamlarla anlat.", uy);
  assert.deepEqual(r.sahneler, [ob.sahneler[0], ob.sahneler[2], ob.sahneler[3]]);
  assert.equal(r.aciklama, "Boş oda gelir getirmez. Doluluğu planlayın.");
  assert.deepEqual(uy, [{ kod: "ic_not_silindi", sahne: 1 }]);
  assert.equal(JSON.stringify(ob), once);
  const u2 = [];
  assert.equal(K.icNotSil(ob, "Sayı uydurmuyoruz diyen bir video", u2), ob);
  assert.equal(K.icNotSil({ ...ob, sahneler: Array(3).fill(ob.sahneler[1]) }, "", u2).sahneler.length, 2, "en az 2 sahne");
  const temiz = { aciklama: "Tamam.", sahneler: [ob.sahneler[0]] };
  assert.equal(K.icNotSil(temiz, "", []), temiz);
  assert.equal(K.icNotSil(null, "", []), null);
});
