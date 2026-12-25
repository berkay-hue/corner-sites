// node --test src/cron-saatlik.test.mjs — cron17: saatlik cron'un CPU payı (ücretsiz plan 10 ms). Saklama temizliği her saat tek D1 batch'i
// (cron-saatlik.js), ağır temizlikler UTC saat % 3'e göre dönüşümlü; saklama sözleri en geç bir tur gecikmeyle tutulur; senkron yeniden
// çalışır (25.12 radar payından beri D1 payı yetmiyordu), turda en çok 1 hesap; classify sözlüğü ilk kullanımda kurulur (publish IST bilerek
// modül düzeyinde, inceleme 2). D1 yerine node:sqlite; şema = schema.sql + bütün göçler (çakışan ifade atlanır, canlı D1 gibi).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

const C = await import("./cron-saatlik.js");
const worker = (await import("./index.js")).default;
const { YT_RETAIN_DAYS } = await import("./oauth.js");
const { DRAFT_KEEP_DAYS } = await import("./platform.js");
const { SAKLAMA_30 } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SMC = "app.socialmediacorner.co";
const SAAT_MS = 36e5, GUN_MS = 864e5;

function tamDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const f of readdirSync(new URL("../migrations/", import.meta.url)).filter(f => f.endsWith(".sql")).sort()) {
    const sql = read(`../migrations/${f}`);
    try { db.exec(sql); continue; } catch {}
    for (const p of sql.split(/;\s*\n/)) { if (p.trim()) try { db.exec(p + ";"); } catch {} }
  }
  db.prepare("INSERT INTO users (id, site, email, name, role, pass, plan) VALUES (1, ?, 'a@ornek.test', 'A', 'brand', 'x', 'pro')").run(SMC);
  return db;
}
// D1 sahtesi: c.cagri bağlama çağrısı (batch = 1), c.ifade D1 ifadesi (batch'teki her biri), c.sql çalışan ifadeler
function d1(db, c = { cagri: 0, ifade: 0, sql: [] }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: async () => { c.cagri++; c.ifade++; c.sql.push(sql); return { results: db.prepare(sql).all(...args).map(r => ({ ...r })) }; },
    first: async () => { c.cagri++; c.ifade++; c.sql.push(sql); const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    raw: async () => { c.cagri++; c.ifade++; return db.prepare(sql).all(...args).map(r => Object.values(r)); },
    run: async () => { c.cagri++; c.ifade++; c.sql.push(sql); const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
  });
  const batch = async list => {
    c.cagri++; c.ifade += list.length; c.batch = (c.batch || 0) + 1;
    db.exec("BEGIN");
    try {
      const out = list.map(s => {
        c.sql.push(s.sql);
        const p = db.prepare(s.sql);
        if (p.columns().length) return { results: p.all(...s.args).map(r => ({ ...r })), meta: {} };
        return { results: [], meta: { changes: Number(p.run(...s.args).changes) } };
      });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => stmt(sql), batch, c };
}
const r2 = () => { const m = new Map(); return { m, list: async () => ({ objects: [], truncated: false }), delete: async k => { for (const x of [].concat(k)) m.delete(x); } }; };
const kos = async (env, saat, gun = 28) => {
  const log = console.log, satir = [];
  console.log = (...a) => satir.push(a.join(" "));
  try { await worker.scheduled({ cron: "17 * * * *", scheduledTime: Date.UTC(2026, 11, gun, saat, 17) }, env); } finally { console.log = log; }
  return satir;
};
const n = (db, sql) => db.prepare(sql).get().n;

// ---- 1. Plan: her saat tek batch, ağır temizlikler 3 saatte bir ----
test("cron17 plan: her saatlik işler 24 saatte 24 kez, gruptakiler 8 kez (UTC saat % 3); saat başına 17/16/19 ifade; bekleyen sınırı + en kötü yük = 50", () => {
  const kac = new Map();
  for (let h = 0; h < 24; h++) for (const ad of C.saatlikIsler(h)) kac.set(ad, (kac.get(ad) || 0) + 1);
  for (const ad of C.SAATLIK_HER) assert.equal(kac.get(ad), 24, ad);
  for (const g of C.SAATLIK_GRUP) for (const ad of g) assert.equal(kac.get(ad), 8, ad);
  // her iş tam bir grupta (aynı iş iki kez koşmaz, hiçbiri dışarıda kalmaz)
  const hepsi = [...C.SAATLIK_HER, ...C.SAATLIK_GRUP.flat()];
  assert.equal(new Set(hepsi).size, hepsi.length);
  assert.deepEqual(new Set(hepsi), new Set(["bekleyen", "keepDays", "genSaatlik", "varlikSec", "girisDeneme", "cleanup", "smcRetention", "ytRetention", "genSayac", "botCleanup", "puanSaklama"]));
  const db = d1(tamDb());
  const ifade = h => C.saatlikPlan(db, h).reduce((a, p) => a + p.st.length, 0);
  assert.deepEqual([0, 1, 2, 3, 23].map(ifade), [17, 16, 19, 17, 19]);
  // inceleme 1: SAATLIK_EN_COK plandan sayılan en kalabalık saat; bekleyen okuması + en kötü sabit yük (batch + varlık silmesi) = 50
  assert.equal(Math.max(...Array.from({ length: 24 }, (_, h) => ifade(h))), C.SAATLIK_EN_COK);
  assert.equal(C.BEKLEYEN_EN_COK + C.SAATLIK_EN_COK + C.VARLIK_SIL_D1, 50);
  assert.match(C.BEKLEYEN_SQL, new RegExp(`LIMIT ${C.BEKLEYEN_EN_COK}$`));
  // inceleme 3: gizlilik metnindeki iki süre (YouTube 29 gün, giriş denemeleri 1 gün) her saat
  assert.ok(C.SAATLIK_HER.includes("ytRetention") && C.SAATLIK_HER.includes("girisDeneme"));
  assert.deepEqual(C.saatlikPlan(db, 4).find(p => p.ad === "girisDeneme").st.map(x => x.sql), ["DELETE FROM auth_attempts WHERE created_at < datetime('now', '-1 day')"]);
  assert.ok(!C.saatlikPlan(db, 0).find(p => p.ad === "cleanup").st.some(x => x.sql.includes("auth_attempts")), "deneme silmesi iki kez koşmaz");
  assert.equal(C.saatlikPlan(db, 5)[0].ad, "bekleyen", "bekleyen e-posta okuması ilk ifade (eski dalda da ilk sorguydu)");
  // saat sınırları: negatif/kesirli/geçersiz saat grubu bozmaz; scheduledTime yoksa şimdiki saat
  assert.deepEqual([-1, 25, 2.9, NaN, "x"].map(C.saatGrubu), [2, 1, 2, 0, 0]);
  assert.equal(C.cronSaat(Date.UTC(2026, 11, 28, 13, 17, 59)), 13);
  assert.equal(C.cronSaat(undefined), new Date().getUTCHours());
});

// ---- 2. Saklama sözleri: en geç bir tur gecikme (kanıt: plan üzerinden en uzun aralık, bir tur atlanınca da) ----
test("cron17 saklama sözleri: her işin iki koşusu arası en çok 1 tur (her saat 1 sa, grup 3 sa); bir tur atlanırsa 2 tur; YouTube 30 günü aşmaz", () => {
  const SAAT = 72;
  const koşular = ad => Array.from({ length: SAAT }, (_, h) => h).filter(h => C.saatlikIsler(h).includes(ad));
  const enUzun = (h, atla = -1) => { const a = h.filter(x => x !== atla); let m = 0; for (let i = 1; i < a.length; i++) m = Math.max(m, a[i] - a[i - 1]); return m; };
  const tur = ad => (C.SAATLIK_HER.includes(ad) ? 1 : C.SAATLIK_DONUS);
  // söz (gün) → en kötü silinme = söz + bir tur atlanınca aralık
  const SOZ = { keepDays: DRAFT_KEEP_DAYS, genSaatlik: 1, varlikSec: 1, girisDeneme: 1, cleanup: 1, smcRetention: 365, ytRetention: YT_RETAIN_DAYS, genSayac: 2, botCleanup: 90, puanSaklama: 90 };
  for (const [ad, gun] of Object.entries(SOZ)) {
    const h = koşular(ad);
    assert.equal(enUzun(h), tur(ad), `${ad}: olağan aralık`);
    assert.ok(tur(ad) <= C.SAATLIK_DONUS, `${ad}: tur ≤ 3 sa`);
    // herhangi bir koşu atlanırsa (iş hata verdi / tur düştü) aralık en çok 2 tur
    const atlamali = Math.max(...h.slice(1, -1).map(x => enUzun(h, x)));
    assert.equal(atlamali, 2 * tur(ad), `${ad}: bir tur atlanınca`);
    assert.ok(gun * GUN_MS + atlamali * SAAT_MS < (gun + 1) * GUN_MS, `${ad}: ${gun} gün + ${atlamali} sa bir sonraki güne taşmaz`);
  }
  // YouTube: gizlilik metni "en fazla 29 gün" eskisi gibi 1 sa (atlanırsa 2 sa) gecikmeyle; politika (III.E.4) 30 günü hiç aşmaz
  assert.equal(enUzun(koşular("ytRetention")), 1);
  assert.ok(YT_RETAIN_DAYS * GUN_MS + 2 * SAAT_MS < 30 * GUN_MS);
  // SAKLAMA_30 sırası değişmedi: her ifade 6 saatte bir (günde 4), 30 güne en çok 6 sa (atlanırsa 12)
  const s30 = new Map();
  for (let h = 0; h < 24; h++) { const [, sql] = C.saatlikPlan(d1(tamDb()), h).find(p => p.ad === "genSaatlik").st.map(s => s.sql); s30.set(sql, (s30.get(sql) || 0) + 1); }
  assert.deepEqual([...s30.values()], [4, 4, 4, 4, 4, 4]);
  assert.deepEqual([...s30.keys()], SAKLAMA_30);
});

// ---- 3. Uçtan uca: tam şemada eski satırlar silinir, taze satırlar kalır; dönüşüm ve tek batch ----
function tohum(db) {
  const gunOnce = g => `datetime('now', '-${g} days')`;
  db.exec(`
    INSERT INTO drafts (user_id, site, created_at, platform, body) VALUES (1, '${SMC}', ${gunOnce(4)}, 'blog', 'eski'), (1, '${SMC}', ${gunOnce(1)}, 'blog', 'taze');
    INSERT INTO sessions (token_hash, user_id, expires_at) VALUES ('eski', 1, ${gunOnce(1)}), ('taze', 1, datetime('now', '+1 day'));
    INSERT INTO auth_attempts (created_at, ip, kind, ok) VALUES (${gunOnce(2)}, '1.1.1.1', 'login', 0), (datetime('now'), '1.1.1.1', 'login', 0);
    INSERT INTO submissions (created_at, site, fields, emailed) VALUES (datetime('now', '-13 months'), '${SMC}', '[]', 1), (datetime('now', '-1 month'), '${SMC}', '[]', 1);
    INSERT INTO gen_usage (day, key, kind, n) VALUES (date('now', '-5 days'), 'k', 'x', 1), (date('now'), 'k', 'x', 1);
    INSERT INTO llm_usage (day, user_id, feature) VALUES (date('now', '-14 months'), 1, 'f'), (date('now'), 1, 'f');
    INSERT INTO chatbots (id, user_id, ad, web_anahtar) VALUES (1, 1, 'Bot', 'w1');
    INSERT INTO bot_leads (bot_id, kanal, created_at) VALUES (1, 'web', ${gunOnce(366)}), (1, 'web', ${gunOnce(10)});
    INSERT INTO marka_varlik (id, user_id, site, tur, mime, boyut, anahtar, durum, created_at) VALUES
      (1, 1, '${SMC}', 'gorsel', 'image/png', 1, 'v/eski', 'yukleniyor', ${gunOnce(2)}), (2, 1, '${SMC}', 'gorsel', 'image/png', 1, 'v/taze', 'yukleniyor', datetime('now'));
  `);
  const now = Date.now();
  db.prepare("INSERT INTO aivideo_sonuc (user_id, proje_id, istem_hash, mod, sonuc, created_at) VALUES (1, 'p', 'eski', 'plan', '{}', ?), (1, 'p', 'taze', 'plan', '{}', ?)").run(now - 2 * GUN_MS, now);
  db.prepare("INSERT INTO aivideo_ornek_iz (kod_id, user_id, ornek_kod_id, kip, created_at) VALUES (1, 1, 1, 'golge', ?), (2, 1, 1, 'golge', ?)").run(now - 91 * GUN_MS, now);
}
const KALAN = {
  her: db => [n(db, "SELECT count(*) n FROM drafts"), n(db, "SELECT count(*) n FROM aivideo_sonuc"), n(db, "SELECT count(*) n FROM marka_varlik")],
  g0: db => [n(db, "SELECT count(*) n FROM sessions"), n(db, "SELECT count(*) n FROM auth_attempts"), n(db, "SELECT count(*) n FROM submissions")],
  g1: db => [n(db, "SELECT count(*) n FROM gen_usage"), n(db, "SELECT count(*) n FROM llm_usage")],
  g2: db => [n(db, "SELECT count(*) n FROM bot_leads"), n(db, "SELECT count(*) n FROM aivideo_ornek_iz")],
};

test("cron17 uçtan uca: saat 0 her saatlik + grup 0'ı siler, grup 1/2'nin eskileri saat 1 ve 2'de gider; taze satırlar kalır; temizlik tek batch", async () => {
  const db = tamDb();
  tohum(db);
  const D = d1(db), R2 = r2();
  R2.m.set("v/eski", 1); R2.m.set("v/taze", 1);
  const env = { DB: D, VARLIK: R2 };
  const log0 = await kos(env, 0);
  assert.deepEqual(log0.filter(x => x.startsWith("saatlik")), [], "tam şemada batch düşmez");
  assert.deepEqual(KALAN.her(db), [1, 1, 1], "3 gün taslak, 24 saat önbellek, 1 gün yarım varlık: her saat");
  assert.deepEqual([...R2.m.keys()], ["v/taze"], "yarım yüklemenin R2 nesnesi de silinir");
  assert.deepEqual(KALAN.g0(db), [1, 1, 1], "grup 0: oturum, deneme, 12 ay smc formu");
  assert.deepEqual(KALAN.g1(db), [2, 2], "grup 1 henüz koşmadı");
  assert.deepEqual(KALAN.g2(db), [2, 2], "grup 2 henüz koşmadı");
  // temizlik batch'i saatin ilk çağrısı; ayrı DELETE çağrısı yok (eskiden 23 çağrı)
  const ilk = D.c.sql.slice(0, 12);
  assert.equal(ilk[0].startsWith("SELECT * FROM submissions"), true);
  assert.equal(D.c.batch >= 2, true, "temizlik batch'i + varlık silme batch'i");
  await kos(env, 1);
  assert.deepEqual(KALAN.g1(db), [1, 1], "saat 1: 2 gün sayaç, 13 ay LLM ölçümü");
  assert.deepEqual(KALAN.g2(db), [2, 2]);
  await kos(env, 2);
  assert.deepEqual(KALAN.g2(db), [1, 1], "saat 2: 365 gün lead, 90 gün örnek izi");
  assert.deepEqual([KALAN.her(db), KALAN.g0(db), KALAN.g1(db)], [[1, 1, 1], [1, 1, 1], [1, 1]], "taze satırlar kalır");
});

test("cron17 boş saat: D1'e tek temizlik batch'i + ödemenin okuması; ayrı temizlik çağrısı yok, ifadeler batch'te", async () => {
  for (const h of [0, 1, 2]) {
    const c = { cagri: 0, ifade: 0, sql: [] };
    const env = { DB: d1(tamDb(), c), VARLIK: r2() };
    await kos(env, h);
    // temizlik batch'i (1 çağrı) + ödeme (iyzico anahtarı yok: okuma + bekleyen temizliği = 2) + radar okuması (1); senkron kapalı (METRICS_ENABLED yok)
    assert.equal(c.batch, 1, `saat ${h}: tek batch`);
    assert.equal(c.cagri, 1 + 2 + 1, `saat ${h}: ${c.cagri} çağrı`);
    assert.equal(c.ifade, [17, 16, 19][h] + 2 + 1, `saat ${h}: ${c.ifade} ifade`);
  }
});

test("cron17 bir tur atlanırsa (saat 1 hiç koşmadı) grup 1'in eskileri bir sonraki turda (saat 4) gider; kalanlar zamanında", async () => {
  const db = tamDb();
  tohum(db);
  const env = { DB: d1(db), VARLIK: r2() };
  await kos(env, 0);
  await kos(env, 2);
  await kos(env, 3);
  assert.deepEqual(KALAN.g1(db), [2, 2], "saat 1 atlandı: grup 1 bekliyor");
  await kos(env, 4);
  assert.deepEqual([KALAN.her(db), KALAN.g0(db), KALAN.g1(db), KALAN.g2(db)], [[1, 1, 1], [1, 1, 1], [1, 1], [1, 1]]);
});

test("cron17 batch düşerse (eksik tablo) ifadeler tek tek koşar: öbür tablolar yine temizlenir, hata kaydı; bütçeden 2 × ifade düşülür", async () => {
  const db = tamDb();
  tohum(db);
  db.exec("DROP TABLE aivideo_ornek_iz");
  const c = { cagri: 0, ifade: 0, sql: [] };
  const env = { DB: d1(db, c), VARLIK: r2() };
  const out = await (async () => { const log = console.log, s = []; console.log = (...a) => s.push(a.join(" ")); try { return [await C.saatlikTemizlik(env, 2), s]; } finally { console.log = log; } })();
  const [tm, log] = out;
  assert.equal(tm.toplu, false);
  assert.equal(tm.d1, 2 * 19);
  assert.equal(tm.cagri, 1 + 19);
  assert.ok(log.some(x => /^saatlik toplu no such table: aivideo_ornek_iz/.test(x)), log.join("\n"));
  assert.ok(!log.some(x => /^saatlik puanSaklama/.test(x)), "tablo yok hatası tek tek koşuda sessiz (eski davranış)");
  assert.deepEqual([KALAN.her(db).slice(0, 2), n(db, "SELECT count(*) n FROM bot_leads")], [[1, 1], 1], "öbür ifadeler koştu");
  assert.equal(tm.varlik.length, 1, "varlık seçimi tek tek koşuda da döner");
  assert.equal(tm.bekleyen.length, 0);
});

// ---- 3b. inceleme 1: bekleyen e-posta birikmesi D1 sınırını aşmaz (çift e-posta yok, tur yarıda kalmaz) ----
test("cron17 inceleme 1: 40 bekleyen e-postada en kalabalık saat 29'unu gönderir, D1 ≤ 50, kalan 11 sonraki saat; batch düşerse pay daralır", async () => {
  const db = tamDb();
  for (let i = 0; i < 40; i++) db.prepare("INSERT INTO submissions (site, page, fields, emailed) VALUES (?, '/iletisim', '[[\"ad\",\"A\"]]', 0)").run(SMC);
  const giden = [];
  const mail = { send: async m => { giden.push(m); } };
  for (const [h, beklenen] of [[2, 29], [5, 11]]) {
    const c = { cagri: 0, ifade: 0, sql: [] };
    const env = { DB: d1(db, c), VARLIK: r2(), MAIL: mail, MAIL_FROM: "form@ornek.test", MAIL_TO: "biz@ornek.test" };
    const log = await kos(env, h);
    assert.equal(giden.length, h === 2 ? 29 : 40, `saat ${h}: ${giden.length} e-posta`);
    assert.ok(c.ifade <= 50, `saat ${h}: ${c.ifade} D1 ifadesi ≤ 50`);
    assert.equal(c.sql.filter(x => x.startsWith("UPDATE submissions SET emailed = 1")).length, beklenen);
    assert.deepEqual(log.filter(x => /^(saatlik|odeme cron|sync|radar|puan rapor)/.test(x)), [], log.join("\n"));
  }
  assert.equal(n(db, "SELECT count(*) n FROM submissions WHERE emailed = 0"), 0);
  // batch düştüyse bütçeden 2 × ifade düşülür: işaret payı daralır, seçilen ama gönderilmeyenler sonraki saate kalır
  assert.deepEqual([C.epostaPayi(C.SAATLIK_EN_COK), C.epostaPayi(2 * C.SAATLIK_EN_COK), C.epostaPayi(60), C.epostaPayi(undefined)], [29, 10, 0, 29]);
});

// ---- 4. Senkron: 25.12 radar payından beri hiç çalışmıyordu; şimdi turda en çok 1 hesap ----
test("cron17 senkron: boş saatte hesap sorgusu yine yapılır (D1 payı ≥ 1 + SYNC_D1) ve turda en çok SYNC_TUR (1) hesap kiralanır", async () => {
  const { SYNC_D1 } = await import("./oauth.js");
  assert.equal(C.SYNC_TUR, 1);
  const db = tamDb();
  for (const [id, p] of [[1, "tiktok"], [2, "youtube"]])
    db.prepare("INSERT INTO social_accounts (id, user_id, platform, external_id, status) VALUES (?, 1, ?, 'e', 'connected')").run(id, p);
  const c = { cagri: 0, ifade: 0, sql: [] };
  const env = { DB: d1(db, c), VARLIK: r2(), METRICS_ENABLED: "1", TIKTOK_CLIENT_KEY: "x", TIKTOK_CLIENT_SECRET: "x", YOUTUBE_CLIENT_ID: "x", YOUTUBE_CLIENT_SECRET: "x",
    OAUTH_TOKEN_KEY: "A".repeat(43) };
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try { await kos(env, 0); } finally { globalThis.fetch = f; }
  assert.ok(c.sql.some(s => s.includes("SELECT id, user_id, platform FROM social_accounts")), "senkron sorgusu");
  assert.equal(c.sql.filter(s => s.includes("UPDATE social_accounts SET next_sync_at = datetime('now', '+15 minutes')")).length, 1, "tek hesap kiralandı");
  assert.ok(SYNC_D1 + 1 <= 50 - C.SAATLIK_EN_COK - 14 - 5, "en kötü temizlik batch'i (19) + ödeme tavanı (14) + radar payı (5) sonrası tek hesaba pay kalır");
  const src = read("./index.js");
  assert.match(src, /await syncDue\(env, fetch, \{ budget: Math\.max\(0, 40 - results\.length - o\.sub - RD_ALT\), d1: Math\.max\(0, d1 - 5\), max: SYNC_TUR \}\)/);
});

// ---- 5. index.js saatlik dalı ve yorum düzeltmesi ----
test("cron17 index.js: saatlik dal saatlikTemizlik'i scheduledTime'ın UTC saatiyle çağırır; eski tek tek temizlik çağrıları yok; yanlış 'p99 ≤ 8 ms' yorumu kalktı", () => {
  const src = read("./index.js");
  const dal = src.slice(src.indexOf("    const saat = cronSaat(event?.scheduledTime);"), src.indexOf("// salescorner rakip analizi"));
  assert.ok(dal.length > 500);
  assert.match(dal, /const tm = await saatlikTemizlik\(env, saat\);\n.*\n    const results = tm\.bekleyen\.slice\(0, epostaPayi\(tm\.d1\)\);/);
  for (const eski of ["await cleanup(env)", "await ytRetention(env)", "await genCleanup(", "await keepDays(env)", "await botCleanup(env)", "await smcRetention(env)", "puanTemizlikDeyim("])
    assert.ok(!dal.includes(eski), eski);
  assert.match(dal, /if \(tm\.varlik\.length\) \{ try \{ vd1 = await varlikTemizUygula\(env, tm\.varlik\); \}/);
  assert.ok(dal.includes("geciciTemizle(env, Date.now());"), "D4 saatlik geçici temizliği aynen");
  assert.ok(!/cron turu p99 ≤ 8 ms/.test(src) && !/cron turu p99 ≤ 8 ms/.test(read("./aivideo-puan-rapor.js")));
  // */5 dalı değişmedi (cron5)
  assert.match(src, /if \(geciciTuru\(event\.scheduledTime\) && 50 - used\.sub >= 2\) \{/);
});

// ---- 6. Modül üst düzeyi: classify sözlüğü ilk kullanıma ertelendi; publish IST bilerek modül düzeyinde (inceleme 2) ----
test("cron17 inceleme 2: publish.js saat dilimli biçimleyicisi modül düzeyinde kalır (ICU ilk yükü /publish isteğine taşınmaz), run_at aynen", async () => {
  const P = await import("./publish.js");
  assert.equal(P.parseRunAt("2026-12-28T10:00"), "2026-12-28 07:00:00");
  assert.equal(P.parseRunAt("2026-07-01 09:30"), "2026-07-01 06:30:00");
  const src = read("./publish.js");
  assert.match(src, /^const IST = new Intl\.DateTimeFormat\("en-US", \{ timeZone: "Europe\/Istanbul"/m);
  assert.ok(!/IST \?\?=/.test(src), "tembel kurulum geri gelmedi");
});

test("cron17 tembel kurulum: classify.js içe aktarılınca sözlük kurulmaz (toLocaleLowerCase çağrısı yok), ilk sınıflandırmada bir kez kurulur", async () => {
  const T = await import("./classify.js");   // karşılaştırma için önceden yüklenmiş kopya
  const beklenen = [T.resolveNiche("Skincare"), T.classify("#makyaj ruj önerileri ve cilt bakımı").niches];
  const orj = String.prototype.toLocaleLowerCase;
  let say = 0;
  String.prototype.toLocaleLowerCase = function (...a) { say++; return orj.apply(this, a); };
  try {
    const K = await import(`./classify.js?tembel=${Date.now()}`);
    assert.equal(say, 0, "içe aktarmada sözlük kurulmadı");
    assert.equal(K.resolveNiche("Skincare"), beklenen[0]);
    const kurulum = say;
    assert.ok(kurulum > 50, `ilk kullanımda sözlük kuruldu (${kurulum})`);
    assert.deepEqual(K.classify("#makyaj ruj önerileri ve cilt bakımı").niches, beklenen[1]);
    assert.ok(beklenen[1].length > 0);
    assert.ok(say - kurulum < 10, "ikinci kullanımda yeniden kurulmaz");
  } finally { String.prototype.toLocaleLowerCase = orj; }
});
