// node --test src/smc-gecmis-igux10.test.mjs — İçerik geçmişi igux10 (worker; YOL igux10 + igux9 inceleme B2 düzeltmesi). Ağ yok.
// 1) GET /app/drafts?bitiyor=1: yalnız silinmesine ≤ 24 saat kalanlar (created_at < now − 48 saat; DRAFT_KEEP_DAYS'ten türer), en acil
//    önce (id ASC), aynı 50 tavanı, öteki süzgeçlerle birleşir, başka değer 400. Yalnız SELECT. İstemci (smc-hesap.js, igux9) yanıtı
//    sunucuBitiyor ile tanır, yeniden yeniye çevirir (istemci değişmez).
// 2) /gen/refine draft_id: kaynak taslak aynı kullanıcının (aynı site, süresi dolmamış) ise konusu yeni satırın topic'ine yazılır;
//    başkasının / başka sitenin / eski / olmayan / biçim dışı id → konu boş, hata yok, yanıt aynı. Alan LLM'e gitmez. Plan yolu (0018)
//    ve plansız yol. D1 yerine node:sqlite.
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async u => { throw new Error("gerçek ağ çağrısı yasak " + u); };

const { platform, DRAFT_KEEP_DAYS } = await import("./platform.js");
const { generate } = await import("./generate.js");
const { ANGLES, SYSTEM_REFINE } = await import("./gen-prompt.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql"), MIG18 = read("../migrations/0018_plans.sql");
const PLATFORM_SRC = read("./platform.js"), GEN_SRC = read("./generate.js");
const HESAP = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/smc-hesap.js", import.meta.url), "utf8");

function d1(db, log = []) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { log.push(sql); return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    first: async () => { log.push(sql); const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { log.push(sql); const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => { log.push(s.sql); return { results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true, meta: {} }; });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch };
}

const APP = "https://app.socialmediacorner.co", SITE = "app.socialmediacorner.co";
const ANON = "11111111-2222-4333-8444-555555555555", IP = "203.0.113.7";
const hash = t => createHash("sha256").update(t).digest("hex");
const TOK = { a: "A".repeat(42) + "b", b: "B".repeat(42) + "c", bc: "C".repeat(42) + "d" };
let ridN = 0;
const rid = () => `00000000-0000-4000-8000-${String(++ridN).padStart(12, "0")}`;

// a, b: app kullanıcıları; bc: brandcorner kullanıcısı (başka site). mig18: users.plan (refinePlan yolu); yoksa plansız refine
function freshDb({ mig18 = false } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  if (mig18) db.exec(MIG18);
  const ids = {};
  for (const [who, site] of [["a", SITE], ["b", SITE], ["bc", "brandcorner.co"]]) {
    ids[who] = Number(db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES (?, ?, 'Ad', 'brand', 'x')").run(site, `${who}@ornek.test`).lastInsertRowid);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(TOK[who]), ids[who]);
  }
  return { db, ids };
}
// saat: oluşturulalı kaç saat oldu (3 gün = 72 saat saklama; kalan = 72 − saat)
const ekle = (db, userId, { saat = 0, site = SITE, platform = "linkedin", topic = "konu", meta = { kind: "li" } } = {}) =>
  Number(db.prepare("INSERT INTO drafts (user_id, site, platform, topic, body, meta, created_at) VALUES (?, ?, ?, ?, 'metin', ?, datetime('now', ?))")
    .run(userId, site, platform, topic, JSON.stringify(meta), `-${saat * 3600} seconds`).lastInsertRowid);

function listeKur(o) {
  const { db, ids } = freshDb(o);
  const log = [];
  const env = { DB: d1(db, log), ACCOUNTS_ENABLED: "1", PBKDF2_ITER: "10000" };
  const call = async (path, who = "a") => {
    const req = new Request(`https://forms.test${path}`, { method: "GET", headers: { "cf-connecting-ip": "10.0.9.1", authorization: `Bearer ${TOK[who]}` } });
    const res = await platform(req, new URL(req.url), env, APP, async () => {});
    return { status: res.status, body: await res.json() };
  };
  return { db, ids, call, log };
}

/* ---------- 1) ?bitiyor=1 ---------- */
test("igux10 #1: bitiyor=1 yalnız ≤24 saat kalanları döndürür, daha yenileri döndürmez; en acil önce (id ASC); süresi dolmuş gelmez", async () => {
  const s = listeKur();
  // oluşturma sırası = id sırası (eskiden yeniye)
  const dolmus = ekle(s.db, s.ids.a, { saat: 73 });   // süresi doldu (cron silmeden de görünmez)
  const k1 = ekle(s.db, s.ids.a, { saat: 71 });       // 1 saat kalan
  const k23 = ekle(s.db, s.ids.a, { saat: 49 });      // 23 saat kalan
  const k24 = ekle(s.db, s.ids.a, { saat: 48.02 });   // 24 saatten biraz az kalan (sınırın içi)
  const k25 = ekle(s.db, s.ids.a, { saat: 47 });      // 25 saat kalan: döndürülmez
  const yeni = ekle(s.db, s.ids.a, { saat: 1 });      // 71 saat kalan: döndürülmez
  const r = await s.call("/app/drafts?bitiyor=1");
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.drafts.map(x => x.id), [k1, k23, k24], "≤24 saat kalanlar, eskiden yeniye");
  assert.equal(r.body.next, null);
  for (const id of [dolmus, k25, yeni]) assert.ok(!r.body.drafts.some(x => x.id === id), String(id));
  assert.deepEqual(Object.keys(r.body.drafts[0]).sort(), ["body", "created_at", "id", "meta", "platform", "topic"], "liste biçimi aynı");
  // süzgeçsiz liste değişmedi: yeniden eskiye, süresi dolmuş yok
  assert.deepEqual((await s.call("/app/drafts")).body.drafts.map(x => x.id), [yeni, k25, k24, k23, k1]);
});

test("igux10 #1: sınır DRAFT_KEEP_DAYS'ten türer (3 gün → 48 saat önce), sabit yazılmaz; yalnız SELECT, tek D1 ifadesi", async () => {
  assert.equal(DRAFT_KEEP_DAYS, 3, "saklama süresi değişmedi");
  assert.match(PLATFORM_SRC, /const BITIYOR = `-\$\{\(DRAFT_KEEP_DAYS - 1\) \* 24\} hours`;/);
  assert.doesNotMatch(PLATFORM_SRC, /-48 hours|-60 hours/);
  const s = listeKur();
  ekle(s.db, s.ids.a, { saat: 60 });
  await s.call("/app/drafts?bitiyor=1");
  const sorgu = s.log.filter(q => /FROM drafts/.test(q));
  assert.equal(sorgu.length, 1);
  assert.match(sorgu[0], /^SELECT /);
  assert.match(sorgu[0], /created_at < datetime\('now', \?\)/);
  assert.match(sorgu[0], /ORDER BY id ASC LIMIT 51/);
  const fn = PLATFORM_SRC.slice(PLATFORM_SRC.indexOf("async function listDrafts("), PLATFORM_SRC.indexOf("async function getDraft("));
  assert.doesNotMatch(fn, /INSERT|UPDATE|DELETE/);
});

test("igux10 #1: aynı 50 tavanı — 55 silinecekte en acil 50 gelir, next dolu ('daha var'); başkasının ve başka sitenin satırı gelmez", async () => {
  const s = listeKur();
  const ids = [];
  for (let i = 0; i < 55; i++) ids.push(ekle(s.db, s.ids.a, { saat: 70 - i * 0.3 }));
  ekle(s.db, s.ids.b, { saat: 60 });
  ekle(s.db, s.ids.a, { saat: 60, site: "brandcorner.co" });
  const r = await s.call("/app/drafts?bitiyor=1");
  assert.equal(r.body.drafts.length, 50);
  assert.deepEqual(r.body.drafts.map(x => x.id), ids.slice(0, 50), "en eski (en acil) 50");
  assert.ok(r.body.next !== null, "daha var");
  assert.deepEqual((await s.call("/app/drafts?bitiyor=1", "b")).body.drafts.length, 1);
});

test("igux10 #1: öteki süzgeçlerle birleşir (platform, kind, q); bitiyor'un başka değeri 400 bitiyor, boş değer süzgeçsiz", async () => {
  const s = listeKur();
  const li = ekle(s.db, s.ids.a, { saat: 60, topic: "Lansman duyurusu" });
  const ig = ekle(s.db, s.ids.a, { saat: 61, platform: "instagram", meta: { kind: "caption" }, topic: "Kampanya" });
  ekle(s.db, s.ids.a, { saat: 10, platform: "instagram", meta: { kind: "caption" } });
  assert.deepEqual((await s.call("/app/drafts?bitiyor=1&platform=instagram")).body.drafts.map(x => x.id), [ig]);
  assert.deepEqual((await s.call("/app/drafts?bitiyor=1&kind=li")).body.drafts.map(x => x.id), [li]);
  assert.deepEqual((await s.call("/app/drafts?bitiyor=1&q=lansman")).body.drafts.map(x => x.id), [li]);
  for (const v of ["0", "2", "true", "evet"]) {
    const r = await s.call(`/app/drafts?bitiyor=${v}`);
    assert.deepEqual([r.status, r.body.error], [400, "bitiyor"], v);
  }
  assert.equal((await s.call("/app/drafts?bitiyor=")).body.drafts.length, 3);
});

// istemci: smc-hesap.js taslakGetir + sunucuBitiyor (igux9) bu worker'ın gerçek yanıtıyla
function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, "bulunamadı: " + bas);
  let j = src.indexOf("{", i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === "\\") { j++; continue } if (c === q) q = null; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "/") { const n = src.indexOf("\n", j); j = n < 0 ? src.length : n; continue }
    if (c === "/" && src[j - 1] !== "\\" && src[j + 1] === "*") { const n = src.indexOf("*/", j + 2); j = n < 0 ? src.length : n + 1; continue }
    if (c === "'" || c === '"' || c === "`") { q = c; continue }
    if (c === "{") der++;
    else if (c === "}" && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error("kapanmadı: " + bas);
}
const F = (...adlar) => adlar.map(a => kes(HESAP, "function " + a + "(")).join("\n");
test("igux10 #1 istemci uyumu: smc-hesap.js taslakGetir worker yanıtını süzülmüş tanır (listeBit), yeniden yeniye çevirir; süzgeçsizde dokunmaz", async () => {
  const s = listeKur();
  const k1 = ekle(s.db, s.ids.a, { saat: 70 }), k2 = ekle(s.db, s.ids.a, { saat: 55 }), k3 = ekle(s.db, s.ids.a, { saat: 50 });
  ekle(s.db, s.ids.a, { saat: 5 });
  const kur = bitiyor0 => {
    const istekler = [];
    const api = new Function("istek", "bitiyor0", kes(HESAP, "var PAD=") + ";\nvar q='',plat='hepsi',bitiyor=bitiyor0,listeBit=false,listeBitIstek=false,liste=[],dahaVar=false,gecmisIstek=0,bekleyen=[],gidenler=[],silNesil=0;\n" +
      "function taslakCevir(x){return {id:String(x.id),tarih:x.created_at}}\n" + F("bekleyenMi", "sunucuBitiyor", "taslakGetir") +
      "\nreturn {getir:taslakGetir,durum:function(){return {liste:liste.map(function(x){return x.id}),listeBit:listeBit,dahaVar:dahaVar}}};")(
      async u => { istekler.push(u); const r = await s.call(u); return { _s: r.status, ...r.body }; }, bitiyor0);
    return { api, istekler };
  };
  const on = kur(true);
  await on.api.getir(false);
  assert.deepEqual(on.istekler, ["/app/drafts?bitiyor=1"]);
  assert.deepEqual(on.api.durum(), { liste: [k3, k2, k1].map(String), listeBit: true, dahaVar: false });
  const off = kur(false);
  await off.api.getir(false);
  assert.equal(off.api.durum().listeBit, false);
  assert.equal(off.api.durum().liste.length, 4);
  // istemci bu fazda değişmedi: igux9 sözleşmesi (bitiyor=1 parametresi, sunucuBitiyor) yerinde
  assert.ok(HESAP.includes("if(bitiyor&&!ekle)s.set('bitiyor','1');"));
});

/* ---------- 2) refine draft_id ---------- */
const llmBody = drafts => ({ id: "msg_x", model: "claude-sonnet-5-5", stop_reason: "end_turn", content: [{ type: "text", text: JSON.stringify({ drafts }) }], usage: { input_tokens: 100, output_tokens: 200 } });
function genKur(o = {}) {
  const { db, ids } = freshDb(o);
  const llm = [];
  const f = async (url, init) => {
    if (url.startsWith("https://challenges.cloudflare.com/")) return Response.json({ success: true });
    if (url === "https://api.anthropic.com/v1/messages") {
      const body = JSON.parse(init.body);
      llm.push(init.body);
      const drafts = body.system === SYSTEM_REFINE ? [{ angle: ANGLES[0], text: "Kısa hali" }] : ANGLES.map(a => ({ angle: a, text: `Taslak ${a}` }));
      return new Response(JSON.stringify(llmBody(drafts)), { status: 200 });
    }
    throw new Error("beklenmeyen fetch " + url);
  };
  const env = { DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t", GEN_MODEL: "claude-sonnet-5-5",
    GEN_PER_DAY: "50", GEN_IP_PER_DAY: "100", GEN_DAILY_CAP: "3000", GEN_USER_PER_DAY: "1000", GEN_REFINE_PER_DAY: "100", GEN_REFINE_IP_PER_DAY: "100" };
  const pending = [];
  const call = async (path, body, who) => {
    const sb = JSON.stringify(body);
    const headers = { "content-type": "application/json", "cf-connecting-ip": IP, "content-length": String(Buffer.byteLength(sb)) };
    if (who) headers.authorization = `Bearer ${TOK[who]}`;
    const req = new Request(`https://forms.test${path}`, { method: "POST", headers, body: sb });
    const res = await generate(req, new URL(req.url), env, APP, { waitUntil: p => pending.push(p) }, { fetch: f });
    await Promise.all(pending.splice(0));
    return { status: res.status, body: JSON.parse(await res.text()) };
  };
  const satir = id => ({ ...db.prepare("SELECT user_id, topic, body, meta FROM drafts WHERE id = ?").get(id) });
  const uret = who => call("/gen/linkedin", { anon: ANON, topic: `Konu ${who}`, sector: "Yazılım", tone: "samimi", lang: "tr", rid: rid(), t: 4000, ts: "tok", hp: "" }, who);
  const ref = (who, draft_id) => call("/gen/refine", { anon: ANON, op: "shorten", text: "Uzun bir taslak metni", lang: "tr", angle: ANGLES[0], ...(draft_id !== undefined && { draft_id }) }, who);
  return { db, ids, call, satir, uret, ref, llm };
}

for (const mig18 of [false, true]) {
  const yol = mig18 ? "plan yolu (0018)" : "plansız yol";
  test(`igux10 #2 ${yol}: kendi taslağının id'siyle refine konusu yeni satırın topic'ine yazılır; id sayı ya da dize`, async () => {
    const s = genKur({ mig18 });
    const g = await s.uret("a");
    assert.equal(g.status, 200);
    const kaynak = g.body.draft_ids[1];
    assert.equal(s.satir(kaynak).topic, "Konu a");
    for (const id of [kaynak, String(kaynak)]) {
      const r = await s.ref("a", id);
      assert.equal(r.status, 200, JSON.stringify(r.body));
      const [yeni] = r.body.draft_ids;
      assert.deepEqual([s.satir(yeni).user_id, s.satir(yeni).topic, s.satir(yeni).body], [s.ids.a, "Konu a", "Kısa hali"]);
      assert.deepEqual(JSON.parse(s.satir(yeni).meta), { kind: "li", op: "shorten", lang: "tr", angle: ANGLES[0] }, "meta değişmedi (kaynak id yazılmaz)");
    }
  });

  test(`igux10 #2 ${yol}: başka kullanıcının id'siyle refine konusu alınmaz (hata değil, sessizce boş); başka site, eski, olmayan da boş`, async () => {
    const s = genKur({ mig18 });
    const b = await s.uret("b");
    const baskasi = b.body.draft_ids[0];
    assert.equal(s.satir(baskasi).topic, "Konu b");
    await s.uret("a");
    const baskaSite = ekle(s.db, s.ids.a, { site: "brandcorner.co", topic: "Başka site konusu" });
    const eski = ekle(s.db, s.ids.a, { saat: 73, topic: "Süresi dolmuş konu" });
    const bcUser = ekle(s.db, s.ids.bc, { site: "brandcorner.co", topic: "BC konusu" });
    const yanit = [];
    for (const id of [baskasi, baskaSite, eski, bcUser, 999999]) {
      const r = await s.ref("a", id);
      assert.equal(r.status, 200, String(id));
      const [yeni] = r.body.draft_ids;
      assert.deepEqual([s.satir(yeni).user_id, s.satir(yeni).topic], [s.ids.a, ""], String(id));
      yanit.push(JSON.stringify([r.body.ok, r.body.charged, r.body.drafts, Object.keys(r.body).sort()]));
    }
    assert.equal(new Set(yanit).size, 1, "yanıt hep aynı biçimde (id'nin varlığı sızmaz)");
    assert.equal(s.satir(baskasi).topic, "Konu b", "kaynak satır değişmedi");
  });

  test(`igux10 #2 ${yol}: biçim dışı draft_id yok sayılır (konusuz, 200); alan LLM isteğine gitmez`, async () => {
    const s = genKur({ mig18 });
    const g = await s.uret("a");
    const kaynak = g.body.draft_ids[0];
    for (const id of [0, -1, 1.5, "abc", `${kaynak}x`, "0", "-3", " 1", null, true, [kaynak], { id: kaynak }, 2 ** 53, "12345678901234567"]) {
      const r = await s.ref("a", id);
      assert.equal(r.status, 200, JSON.stringify(id));
      assert.equal(s.satir(r.body.draft_ids[0]).topic, "", JSON.stringify(id));
    }
    const once = s.llm.length;
    await s.ref("a", kaynak);
    await s.ref("a");
    assert.equal(s.llm[once], s.llm[once + 1], "draft_id'li ve id'siz refine aynı LLM isteğini yapar");
    assert.ok(!s.llm[once].includes("draft_id") && !s.llm[once].includes("Konu a"));
  });
}

test("igux10 #2: anonim refine draft_id ile de satır yazmaz, yanıtta draft_ids yok", async () => {
  const s = genKur();
  const g = await s.uret("a");
  await s.call("/gen/linkedin", { anon: ANON, topic: "Anonim", sector: "Yazılım", tone: "samimi", lang: "tr", rid: rid(), t: 4000, ts: "tok", hp: "" });
  const n = s.db.prepare("SELECT COUNT(*) n FROM drafts").get().n;
  const r = await s.ref(undefined, g.body.draft_ids[0]);
  assert.equal(r.status, 200);
  assert.equal(r.body.draft_ids, undefined);
  assert.equal(s.db.prepare("SELECT COUNT(*) n FROM drafts").get().n, n);
});

test("igux10 #2: konu aynı INSERT'te alt sorguyla (ek D1 ifadesi yok); sahiplik + site + saklama süzgeci; şema, göç, saklama, cron değişmedi", () => {
  const sql = GEN_SRC.slice(GEN_SRC.indexOf("const DRAFT_KAYNAK_SQL"), GEN_SRC.indexOf("const kaynakKeep"));
  assert.match(sql, /INSERT INTO drafts .*COALESCE\(\(SELECT k\.topic FROM drafts k/s);
  assert.match(sql, /k\.id = \? AND k\.user_id = \? AND k\.site = \? AND k\.created_at >= datetime\('now', \?\)/);
  assert.match(GEN_SRC, /const kaynakKeep = \(\) => `-\$\{DRAFT_KEEP_DAYS\} days`;/);
  assert.match(GEN_SRC, /bind\(user\.id, site, save\.platform, save\.kaynak, user\.id, site, kaynakKeep\(\),/);
  assert.equal((GEN_SRC.match(/kaynak: kaynakId\(c\.body\.draft_id\)/g) || []).length, 2, "iki refine yolu (plansız + plan)");
  const tablo = SCHEMA.slice(SCHEMA.indexOf("CREATE TABLE IF NOT EXISTS drafts"), SCHEMA.indexOf(");", SCHEMA.indexOf("CREATE TABLE IF NOT EXISTS drafts")));
  assert.ok(tablo.length > 0);
  assert.doesNotMatch(tablo, /draft_id|kaynak|source/, "drafts tablosuna sütun eklenmedi (göç yok)");
  assert.match(PLATFORM_SRC, /export const DRAFT_KEEP_DAYS = 3;/);
});
