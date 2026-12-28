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
// cronpzt: saatlik dalın tur günü sabit ve haftalık puan raporu penceresinin (Pazartesi UTC 03–14) dışında: 29.12.2026 Salı. Dal pencereyi
// scheduledTime'dan okur (gerçek saatten değil); 28.12.2026 Pazartesi olduğundan eski varsayılan (28) saat 3–5 turlarına rapor adımı katardı
const GUN = 29;
// cronpzt: Pazartesi 03–14 UTC'de kırmızı olan 5 test (uçtan uca, boş saat, senkron turu, cron17b index.js, cron17b inceleme 1) + aynı yoldaki
// e-posta inceleme 1, en sondaki testte Date.now Pazartesi 05:00 UTC'ye kaydırılarak yeniden koşar
const PZT = new Map();
const pzttest = (ad, fn) => { PZT.set(ad, fn); test(ad, fn); };
const kos = async (env, saat, gun = GUN) => {
  const log = console.log, satir = [];
  console.log = (...a) => satir.push(a.join(" "));
  try { await worker.scheduled({ cron: "17 * * * *", scheduledTime: Date.UTC(2026, 11, gun, saat, 17) }, env); } finally { console.log = log; }
  return satir;
};
// cron17c: */5 dalı (senkron turu UTC dakika 40); yayın/cms kapalı (bayrak yok) → yalnız senkron
const VADE = "SELECT id, user_id, platform, next_sync_at, COALESCE(next_sync_at, connected_at, created_at) AS vade FROM social_accounts";
const senkronVar = c => c.sql.some(x => x.startsWith(VADE) || x.startsWith("UPDATE social_accounts SET next_sync_at"));
const kos5 = async (env, dk, saat = 10, gun = 28) => {
  const log = console.log, satir = [];
  console.log = (...a) => satir.push(a.join(" "));
  try { await worker.scheduled({ cron: "*/5 * * * *", scheduledTime: Date.UTC(2026, 11, gun, saat, dk) }, env); } finally { console.log = log; }
  return satir;
};
const n = (db, sql) => db.prepare(sql).get().n;
// Senkron açık + iki platform hazır (gerçek secret yok; OAuth anahtarı 32 bayt)
const SENKRON_ENV = { METRICS_ENABLED: "1", TIKTOK_CLIENT_KEY: "x", TIKTOK_CLIENT_SECRET: "x", YOUTUBE_CLIENT_ID: "x", YOUTUBE_CLIENT_SECRET: "x", OAUTH_TOKEN_KEY: "A".repeat(43) };

// ---- 1. Plan: her saat tek batch, ağır temizlikler 3 saatte bir ----
test("cron17 plan: her saatlik işler 24 saatte 24 kez, gruptakiler 8 kez (UTC saat % 3); saat başına 18/17/20 ifade (cron17c: senkron vade listesi yok); bekleyen sınırı + en kötü yük = 50", () => {
  const kac = new Map();
  for (let h = 0; h < 24; h++) for (const ad of C.saatlikIsler(h)) kac.set(ad, (kac.get(ad) || 0) + 1);
  for (const ad of C.SAATLIK_HER) assert.equal(kac.get(ad), 24, ad);
  for (const g of C.SAATLIK_GRUP) for (const ad of g) assert.equal(kac.get(ad), 8, ad);
  // her iş tam bir grupta (aynı iş iki kez koşmaz, hiçbiri dışarıda kalmaz)
  const hepsi = [...C.SAATLIK_HER, ...C.SAATLIK_GRUP.flat()];
  assert.equal(new Set(hepsi).size, hepsi.length);
  assert.deepEqual(new Set(hepsi), new Set(["bekleyen", "keepDays", "genSaatlik", "varlikSec", "girisDeneme", "cleanup", "smcRetention", "ytRetention", "genSayac", "botCleanup", "puanSaklama", "yoklama"]));
  const db = d1(tamDb());
  const ifade = (h, env) => C.saatlikPlan(db, h, Date.now(), env).reduce((a, p) => a + p.st.length, 0);
  // cron17b: + yoklama (her saat 1). cron17c: senkron açık da olsa vade listesi saatlik planda yok (senkron */5 dalının senkron turunda)
  assert.deepEqual([0, 1, 2, 3, 23].map(h => ifade(h)), [18, 17, 20, 18, 20]);
  assert.deepEqual([0, 1, 2].map(h => ifade(h, SENKRON_ENV)), [18, 17, 20], "senkron açık: saatlik planda vade listesi yok");
  // inceleme 1: SAATLIK_EN_COK plandan sayılan en kalabalık saat; bekleyen okuması + en kötü sabit yük (batch + varlık silmesi) = 50
  assert.equal(Math.max(...Array.from({ length: 24 }, (_, h) => ifade(h, SENKRON_ENV))), C.SAATLIK_EN_COK);
  assert.equal(C.BEKLEYEN_EN_COK + C.SAATLIK_EN_COK + C.VARLIK_SIL_D1, 50);
  assert.deepEqual([C.SAATLIK_EN_COK, C.BEKLEYEN_EN_COK], [20, 28]);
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
  // cronpzt: her satır kendi temizliğinin saatine göre yaşlanır (aivideo_sonuc SQL 'now' ile, örnek izi JS now ile silinir): Date.now kaydırılsa da yaş aynı
  const now = Date.now(), sqlNow = db.prepare("SELECT CAST(strftime('%s', 'now') AS INTEGER) * 1000 AS t").get().t;
  db.prepare("INSERT INTO aivideo_sonuc (user_id, proje_id, istem_hash, mod, sonuc, created_at) VALUES (1, 'p', 'eski', 'plan', '{}', ?), (1, 'p', 'taze', 'plan', '{}', ?)").run(sqlNow - 2 * GUN_MS, sqlNow);
  db.prepare("INSERT INTO aivideo_ornek_iz (kod_id, user_id, ornek_kod_id, kip, created_at) VALUES (1, 1, 1, 'golge', ?), (2, 1, 1, 'golge', ?)").run(now - 91 * GUN_MS, now);
}
const KALAN = {
  her: db => [n(db, "SELECT count(*) n FROM drafts"), n(db, "SELECT count(*) n FROM aivideo_sonuc"), n(db, "SELECT count(*) n FROM marka_varlik")],
  g0: db => [n(db, "SELECT count(*) n FROM sessions"), n(db, "SELECT count(*) n FROM auth_attempts"), n(db, "SELECT count(*) n FROM submissions")],
  g1: db => [n(db, "SELECT count(*) n FROM gen_usage"), n(db, "SELECT count(*) n FROM llm_usage")],
  g2: db => [n(db, "SELECT count(*) n FROM bot_leads"), n(db, "SELECT count(*) n FROM aivideo_ornek_iz")],
};

pzttest("cron17 uçtan uca: saat 0 her saatlik + grup 0'ı siler, grup 1/2'nin eskileri saat 1 ve 2'de gider; taze satırlar kalır; temizlik tek batch", async () => {
  const db = tamDb();
  tohum(db);
  const D = d1(db), R2 = r2();
  R2.m.set("v/eski", 1); R2.m.set("v/taze", 1);
  const env = { DB: D, VARLIK: R2 };
  const log0 = await kos(env, 0);
  assert.deepEqual(log0.filter(x => x.startsWith("saatlik toplu") || (x.startsWith("saatlik f") && !x.includes(" tb=ok "))), [], "tam şemada batch düşmez");
  // cron17c gözlem: varlık silmesi koştu → tek satır (faz 0, batch tuttu, yoklama boş, adımlar tm → vr → gc)
  assert.deepEqual(log0.length, 1, log0.join("\n"));
  assert.match(log0[0], /^saatlik f0 tb=ok y=o0r0 tm:\d+ms\/0i\/18d vr:\d+ms\/1i\/2d gc:\d+ms\/1i\/0d t=\d+ms\/2i\/20d$/);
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

pzttest("cron17b boş saat: D1'e yalnız temizlik batch'i (1 çağrı); ödeme/radar işi yoksa hiç çağrılmaz (cron17c: senkron saatlik turda hiç yok), kayıt satırı yok", async () => {
  for (const h of [0, 1, 2]) for (const env0 of [{}, SENKRON_ENV]) {
    const c = { cagri: 0, ifade: 0, sql: [] };
    const env = { ...env0, DB: d1(tamDb(), c), VARLIK: r2() };
    const log = await kos(env, h);
    // eskiden temizlik batch'i + ödeme (okuma + bekleyen temizliği = 2; iyzico anahtarıyla 6) + radar okuması (1) + senkron vade listesi (1)
    assert.equal(c.batch, 1, `saat ${h}: tek batch`);
    assert.equal(c.cagri, 1, `saat ${h}: ${c.cagri} çağrı`);
    assert.equal(c.ifade, [18, 17, 20][h], `saat ${h}: ${c.ifade} ifade`);
    assert.deepEqual(log, [], "boş turda console.log yok (cron17c ölçümü: yalıtımın ilk console.log'u soğukta ≈ 1 ms CPU)");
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
  assert.equal(tm.d1, 2 * 20);
  assert.equal(tm.cagri, 1 + 20);
  assert.deepEqual(tm.yoklama, { odeme: 0, radar: 0 }, "yoklama tek tek koşuda da okunur");
  assert.equal("senkron" in tm, false, "cron17c: saatlik turda senkron vade listesi yok");
  assert.ok(log.some(x => /^saatlik toplu no such table: aivideo_ornek_iz/.test(x)), log.join("\n"));
  assert.ok(!log.some(x => /^saatlik puanSaklama/.test(x)), "tablo yok hatası tek tek koşuda sessiz (eski davranış)");
  assert.deepEqual([KALAN.her(db).slice(0, 2), n(db, "SELECT count(*) n FROM bot_leads")], [[1, 1], 1], "öbür ifadeler koştu");
  assert.equal(tm.varlik.length, 1, "varlık seçimi tek tek koşuda da döner");
  assert.equal(tm.bekleyen.length, 0);
});

// ---- 3b. inceleme 1: bekleyen e-posta birikmesi D1 sınırını aşmaz (çift e-posta yok, tur yarıda kalmaz) ----
pzttest("cron17 inceleme 1: 40 bekleyen e-postada en kalabalık saat 28'ini gönderir (cron17c: batch'te yoklama var, vade listesi yok), D1 ≤ 50, kalan 12 sonraki saat; batch düşerse pay daralır", async () => {
  const db = tamDb();
  for (let i = 0; i < 40; i++) db.prepare("INSERT INTO submissions (site, page, fields, emailed) VALUES (?, '/iletisim', '[[\"ad\",\"A\"]]', 0)").run(SMC);
  const giden = [];
  const mail = { send: async m => { giden.push(m); } };
  for (const [h, beklenen] of [[2, 28], [5, 12]]) {
    const c = { cagri: 0, ifade: 0, sql: [] };
    const env = { ...SENKRON_ENV, DB: d1(db, c), VARLIK: r2(), MAIL: mail, MAIL_FROM: "form@ornek.test", MAIL_TO: "biz@ornek.test" };
    const log = await kos(env, h);
    assert.equal(giden.length, h === 2 ? 28 : 40, `saat ${h}: ${giden.length} e-posta`);
    assert.ok(c.ifade <= 50, `saat ${h}: ${c.ifade} D1 ifadesi ≤ 50`);
    assert.equal(c.sql.filter(x => x.startsWith("UPDATE submissions SET emailed = 1")).length, beklenen);
    assert.deepEqual(log.filter(x => /^(saatlik (?!f\d )|odeme cron|sync|radar|puan rapor)/.test(x)), [], log.join("\n"));
    // cron17c gözlem: e-posta adımı satıra girer (alt istek = D1 işareti = gönderilen)
    assert.deepEqual(log.filter(x => x.startsWith("saatlik f")).map(x => x.match(/ ep:\d+ms\/(\d+)i\/(\d+)d /)?.slice(1).map(Number)), [[beklenen, beklenen]], log.join("\n"));
  }
  assert.equal(n(db, "SELECT count(*) n FROM submissions WHERE emailed = 0"), 0);
  // batch düştüyse bütçeden 2 × ifade düşülür: işaret payı daralır, seçilen ama gönderilmeyenler sonraki saate kalır
  assert.deepEqual([C.epostaPayi(C.SAATLIK_EN_COK), C.epostaPayi(2 * C.SAATLIK_EN_COK), C.epostaPayi(60), C.epostaPayi(undefined)], [28, 8, 0, 28]);
});

// ---- 4. Senkron: cron17'de saatlik turda yeniden çalıştı (turda 1 hesap); cron17c'de */5 dalının senkron turuna taşındı ----
pzttest("cron17c senkron turu: saatlik turda senkron yok (ne vade sorgusu ne kira); */5 dalında yalnız senkron dakikalarında (synctik: 10, 20, 30, 40, 50), tikte en çok SYNC_TUR (1) hesabın SYNC_PARCA (1) parçası", async () => {
  const { SYNC_D1 } = await import("./oauth.js");
  assert.equal(C.SYNC_TUR, 1);
  assert.equal(C.SYNC_PARCA, 1);
  assert.deepEqual(C.SENKRON_DKLAR, [10, 20, 30, 40, 50]);
  // synctik: senkron tiki saatte beş */5 tiki (tur birkaç parça); saatlik tur (17), geçici temizlik turları (5, 15, …, 55) ve blog
  // tikinin temizlik adımı (cmsPurge, dakika 0–4) ile çakışmaz
  const { geciciTuru } = await import("./aivideo-pro-gecici.js");
  const dk = Array.from({ length: 12 }, (_, i) => i * 5).filter(m => C.senkronTuru(Date.UTC(2026, 11, 28, 3, m)));
  assert.deepEqual(dk, [10, 20, 30, 40, 50]);
  for (const m of dk) assert.equal(geciciTuru(Date.UTC(2026, 11, 28, 3, m)), false, `dakika ${m} geçici temizlik turu değil`);
  assert.ok(dk.every(m => m >= 5), "blog temizliği (dakika 0–4) ile aynı çağrıda değil");
  assert.match(read("./cms.js"), /if \(new Date\(now\(\)\)\.getUTCMinutes\(\) < 5\) await step\("purge"/);
  assert.equal(C.senkronTuru(Date.UTC(2026, 11, 28, 3, 44, 59)), true);
  assert.equal(C.senkronTuru(Date.UTC(2026, 11, 28, 3, 45)), false);
  assert.equal(C.senkronTuru(Date.UTC(2026, 11, 28, 3, 54, 59)), true);
  assert.equal(C.senkronTuru(Date.UTC(2026, 11, 28, 3, 55)), false);
  assert.equal(typeof C.senkronTuru(undefined), "boolean");
  const kur = () => {
    const db = tamDb();
    for (const [id, p] of [[1, "tiktok"], [2, "youtube"]])
      db.prepare("INSERT INTO social_accounts (id, user_id, platform, external_id, status) VALUES (?, 1, ?, 'e', 'connected')").run(id, p);
    return db;
  };
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try {
    // saatlik tur: vadeli iki hesap olsa da senkron sorgusu ve kira yok
    for (const h of [0, 1, 2]) {
      const c = { cagri: 0, ifade: 0, sql: [] };
      await kos({ ...SENKRON_ENV, DB: d1(kur(), c), VARLIK: r2() }, h);
      assert.ok(!senkronVar(c), `saat ${h}: saatlik turda senkron yok`);
      assert.equal(c.cagri, 1, `saat ${h}: yalnız temizlik batch'i`);
    }
    // */5 dakika 40: vade sorgusu + tek kira (SYNC_TUR); öbür dakikalarda senkron yok
    const c = { cagri: 0, ifade: 0, sql: [] };
    const log = await kos5({ ...SENKRON_ENV, DB: d1(kur(), c) }, 40);
    assert.equal(c.sql.filter(x => x.startsWith("SELECT id, user_id, platform, next_sync_at, COALESCE(next_sync_at, connected_at, created_at) AS vade FROM social_accounts")).length, 1, "vade sorgusu (syncDue kendisi)");
    assert.equal(c.sql.filter(x => x.startsWith(KIRA)).length, 1, "tek hesap kiralandı");
    assert.ok(c.ifade <= 1 + SYNC_D1, `${c.ifade} D1 ifadesi`);
    // gözlem satırı: kira denendi (sağlayıcı 500 → başarısız), gerçek alt istek sayısı ve sağlayıcı kodu
    assert.deepEqual(log.filter(x => x.startsWith("senkron ")).length, 1, log.join("\n"));
    assert.match(log.find(x => x.startsWith("senkron ")), /^senkron sn:\d+ms\/0i\/\d+d\/tt o>x s0f1c0b0e1$/, "token yok → sağlayıcıya gidilmeden başarısız (gönderisiz: ölçüm parçası); ikinci hesap ertelendi");
    for (const m of [0, 5, 15, 25, 35, 45, 55]) {
      const c2 = { cagri: 0, ifade: 0, sql: [] };
      await kos5({ ...SENKRON_ENV, DB: d1(kur(), c2) }, m);
      assert.ok(!senkronVar(c2), `dakika ${m}: senkron yok`);
    }
    // senkron kapalı (METRICS_ENABLED yok): dakika 40'ta da sorgu yok
    const c3 = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, METRICS_ENABLED: "0", DB: d1(kur(), c3) }, 40);
    assert.equal(c3.cagri, 0);
  } finally { globalThis.fetch = f; }
  const src = read("./index.js");
  const yayin = src.slice(src.indexOf("if (event?.cron === PUBLISH_CRON)"), src.indexOf("return;\n    }"));
  // synctik3: yoklamanın vade listesinde hazır hesap varsa senkron sırası (blog tiki koşmaz); yoksa bugünkü koşul (blog boştaysa)
  // synctik3 inceleme 6: vade listesi yalnız senkron dakikasında çözülür
  assert.match(yayin, /const senkronDk = senkronTuru\(event\.scheduledTime\), liste = senkronDk \? senkronYoklama\(yk\) : null;/);
  assert.match(yayin, /const senkronSirasi = senkronDk && yk\.senkron === 1 && used\.sub === 0 && metricsEnabled\(env\) && senkronHazir\(env, liste\);/);
  assert.match(yayin, /if \(senkronSirasi \|\| \(senkronDk && yk\.senkron !== 0 && used\.sub === 0 && cmsBosta\(co, cf\.n\) && metricsEnabled\(env\)\)\) \{/);
  assert.match(yayin, /await syncDue\(env, fx\.f, \{ budget: Math\.min\(40, cb\.sub\), d1: cb\.d1, max: SYNC_TUR, parca: SYNC_PARCA, liste \}\)/);
  assert.ok(yayin.indexOf("await syncDue(") > yayin.indexOf("cmsTick(env"), "inceleme 2: blog tikinden sonra (blog önce, senkron kalan payla)");
  assert.ok(!src.slice(src.indexOf("    const saat = cronSaat(event?.scheduledTime);")).includes("syncDue("), "saatlik dalda senkron yok");
  assert.ok(!/\bradarPay\b/.test(src) && !/import \{[^}]*\bRD_ALT\b/.test(src), "radar payı kalktı (senkron ayrı turda)");
});

test("cron17c senkron turu bütçesi: yayın kuyruğu bu turda dış istek yaptıysa ya da hata verdiyse senkron sıradaki senkron tikine kalır; blog tiki önce koşar, senkron kalan payı alır", async () => {
  const P = await import("./publish.js");
  const src = read("./index.js");
  // publishTick hata → used = { sub: 50, d1: 50 } (eski kural) → used.sub === 0 değil, senkron atlanır
  assert.match(src, /let used = \{ sub: 50, d1: 50 \};/);
  // inceleme 2: cmsTick kalan payı yerinde düşülen bütçe nesnesiyle alır; senkron ondan sonra, cb'de kalanla
  // synctik3: senkron sırasında (yoklamada hazır vadeli hesap) blog tiki koşmaz; öbür turlarda aynen
  assert.match(src, /const cb = \{ d1: Math\.max\(0, 50 - used\.d1\), sub: Math\.max\(0, 50 - used\.sub\) \};\n      const cf = sayanFetch\(fetch\);\n(      \/\/.*\n)+      const senkronDk = [^\n]*;\n      const senkronSirasi = [^\n]*;\n      let co = null;\n      if \(!senkronSirasi\) try \{ co = await cmsTick\(env, cf\.f, \{ butce: cb \}\); \}/);
  assert.equal(P.PUBLISH_CRON, "*/5 * * * *");
  // yayın bayrağı açık ama kuyruk boş → publishTick 0 alt istek → senkron koşar (vade sorgusu)
  const db = tamDb(); hesap(db, 1, "tiktok");
  const c = { cagri: 0, ifade: 0, sql: [] };
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try { await kos5({ ...SENKRON_ENV, PUBLISH_ENABLED: "1", PUBLISH_SITES: SMC, PUBLISH_PLATFORMS: "instagram", PUBLISH_PER_RUN: "3", DB: d1(db, c) }, 40); }
  finally { globalThis.fetch = f; }
  assert.equal(c.sql.filter(x => x.startsWith(KIRA)).length, 1, "boş kuyrukta senkron koştu");
});

test("cron17c inceleme 2: blog tiki dışarı iş yaptıysa (gönderim, yeniden denenecek hata dahil; e-posta) senkron o tik koşmaz; boşta blog tikinden sonra kalan pay Instagram/YouTube senkronuna yeter", async () => {
  const { cmsTick } = await import("./cms.js");
  // cmsBosta: dönüş yok (hata) → koşmuş; gerçek alt istek ya da e-posta/gönderim/üretim sayacı → koşmuş; yalnız D1 işi (stale, zamanlama) → boşta
  assert.equal(C.cmsBosta(null), false);
  assert.equal(C.cmsBosta({}), true);
  assert.equal(C.cmsBosta({ stale: 2, scheduled: 1, quota: 1, cancelled: 1 }), true);
  for (const k of ["pushed", "push_failed", "produced", "produce_failed", "mailed", "mail_skipped"]) assert.equal(C.cmsBosta({ [k]: 1 }), false, k);
  assert.equal(C.cmsBosta({}, 1), false, "sayaçsız gerçek istek (yeniden denenecek gönderim hatası)");
  // boşta blog tiki (CMS + üretim açık, iş yok): muhasebe payı düşülür, kalan senkrona yeter (YouTube COST 35 en büyüğü, D1 1 + 10)
  const GEN = { CMS_ENABLED: "1", GEN_ENABLED: "1", ANTHROPIC_API_KEY: "x", GEN_SALT: "x", TURNSTILE_SECRET: "x" };
  const cb = { d1: 50, sub: 50 };
  const c0 = { cagri: 0, ifade: 0, sql: [] };
  const out = await cmsTick({ ...GEN, DB: d1(tamDb(), c0) }, async () => { throw new Error("ağ yok"); }, { butce: cb, log: () => {}, now: () => Date.UTC(2026, 11, 28, 10, 40) });
  assert.equal(C.cmsBosta(out), true);
  assert.ok(cb.sub >= 35 && cb.d1 >= 11, `kalan ${JSON.stringify(cb)}`);
  assert.ok(c0.ifade <= 50 - cb.d1, "gerçek D1 ≤ muhasebe");
  // butce verilmezse eski davranış (d1/sub sayıları)
  const out2 = await cmsTick({ ...GEN, DB: d1(tamDb()) }, async () => { throw new Error("ağ yok"); }, { d1: 50, sub: 50, log: () => {} });
  assert.deepEqual(out2, out);
  // uçtan uca dakika 40: boşta blog + vadeli YouTube → senkron kiralar
  const f = globalThis.fetch;
  try {
    globalThis.fetch = async () => new Response("{}", { status: 500 });
    let db = tamDb(); hesap(db, 3, "youtube");
    let c = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, ...GEN, DB: d1(db, c) }, 40);
    assert.ok(c.sql.some(x => x.startsWith("SELECT EXISTS (SELECT 1 FROM cms_posts")), "blog tiki koştu (boşta yoklaması)");
    assert.equal(c.sql.filter(x => x.startsWith(KIRA)).length, 1, "boşta blogdan sonra YouTube kiralandı");
    assert.ok(c.ifade <= 50, `${c.ifade} D1`);
    // blog gönderimi dışarı istek yaptı (sağlayıcı 500 → yeniden denenecek hata, sayaç artmaz): senkron yok, hesap vadeli kalır
    db = tamDb(); hesap(db, 3, "youtube");
    const { encrypt } = await import("./oauth.js");
    const kutu = await encrypt({ OAUTH_TOKEN_KEY: SENKRON_ENV.OAUTH_TOKEN_KEY }, JSON.stringify({ app_password: "p" }));
    const site = Number(db.prepare("INSERT INTO cms_sites (user_id, site, platform, base_url, config, secret_box, state) VALUES (1, ?, 'wordpress', 'https://blog.ornek.test', ?, ?, 'aktif')").run(SMC, JSON.stringify({ api_root: "https://blog.ornek.test/wp-json/", username: "u" }), kutu).lastInsertRowid);
    db.prepare("INSERT INTO cms_posts (cms_site_id, user_id, slot, state, title, markdown) VALUES (?, 1, 'x', 'hazir', 'T', 'gövde')").run(site);
    let istek = 0;
    globalThis.fetch = async () => { istek++; return new Response("{}", { status: 500 }); };
    c = { cagri: 0, ifade: 0, sql: [] };
    const log = await kos5({ ...SENKRON_ENV, ...GEN, DB: d1(db, c) }, 40);
    assert.ok(c.sql.some(x => x.startsWith("UPDATE cms_posts SET state = 'gonderiliyor'")), "gönderim denendi");
    assert.ok(!senkronVar(c), `blog dışarı iş yaptı → senkron sıradaki tike (${istek} istek) ` + log.join(" | "));
    assert.ok(!log.some(x => x.startsWith("senkron ")));
    assert.ok(istek > 0, "gönderim sağlayıcıya gitti");
    assert.equal(db.prepare("SELECT state FROM cms_posts").get().state, "hazir", "yeniden denenecek hata: sayaç artmadı, yalnız sayanFetch yakaladı");
  } finally { globalThis.fetch = f; }
});

// ---- 5. index.js saatlik dalı ve yorum düzeltmesi ----
test("cron17 index.js: saatlik dal saatlikTemizlik'i scheduledTime'ın UTC saatiyle çağırır; eski tek tek temizlik çağrıları yok; yanlış 'p99 ≤ 8 ms' yorumu kalktı", () => {
  const src = read("./index.js");
  const dal = src.slice(src.indexOf("    const saat = cronSaat(event?.scheduledTime);"), src.indexOf("// salescorner rakip analizi"));
  assert.ok(dal.length > 500);
  assert.match(dal, /const tm = await saatlikTemizlik\(env, saat\);\n    iz\.adim\("tm", bas, 0, tm\.d1, false\);\n.*\n    const results = tm\.bekleyen\.slice\(0, epostaPayi\(tm\.d1\)\);/);
  for (const eski of ["await cleanup(env)", "await ytRetention(env)", "await genCleanup(", "await keepDays(env)", "await botCleanup(env)", "await smcRetention(env)", "puanTemizlikDeyim("])
    assert.ok(!dal.includes(eski), eski);
  assert.match(dal, /if \(tm\.varlik\.length\) \{\n      bas = Date\.now\(\);\n      try \{ vd1 = await varlikTemizUygula\(env, tm\.varlik\); \}/);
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

// ---- 7. cron17b: yoklama (ödeme + radar) ve senkron vade listesi batch'te; işi olmayan adım çağrılmaz ----
// Canlı 26.12: boş saatlik tur 11 ms (*/5 turu p50 3 ms). Yerel workerd + V8 profili: soğuk yalıtımda saatlik yol 12–15 ms, aynı tur sıcak
// 3 ms; payın çoğu odemeCron'un 6 boş çağrısı, senkron vade listesi, radar seçimi ve yalıtımın ilk console.log'u ("sync deferred 2").
const tek = s => String(s).replace(/\s+/g, " ").trim();
const IZSIZ = "iyz_odeme_ref IS NULL AND odenen IS NULL";
// odemeCron (odeme.js) ve paketCron (odeme-paket.js) işinin koşulları: kaynaktaki WHERE'lerle birebir (değişirse yoklama da güncellenmeli)
const ODEME_KOSUL = [
  "durum IN ('iptal', 'odenmedi') AND donem_bitis IS NOT NULL AND datetime(donem_bitis, '+3 days') < datetime('now')",
  "durum = 'bekliyor' AND created_at < datetime('now', '-7 days')",
  "durum = 'aktif' AND iyz_abonelik_ref IS NOT NULL AND donem_bitis IS NOT NULL AND datetime(donem_bitis, '+3 days') < datetime('now')",
  "a.tur = 'viral' AND a.durum IN ('aktif', 'odenmedi') AND a.iyz_abonelik_ref IS NOT NULL AND COALESCE(u.plan, 'demo') = 'demo'",
];
const PAKET_KOSUL = [
  "durum = 'bekliyor' AND ((${IZSIZ} AND created_at <= datetime('now', '-2 days')) OR created_at <= datetime('now', '-30 days'))",
  "durum IN ('bekliyor', 'hata') AND ${IZSIZ} AND created_at < datetime('now', '-30 days')",
  "durum = 'bekliyor' AND token_hash IS NOT NULL AND created_at < datetime('now', '-10 minutes') AND (created_at > datetime('now', '-2 days') OR NOT (${IZSIZ}))",
];
const govde = (src, bas) => { const i = src.indexOf(bas); assert.ok(i >= 0, bas); return src.slice(i, src.indexOf("\n}\n", i)); };

test("cron17b yoklama kaynağı: ödeme/paket koşulları odemeCron ve paketCron'daki WHERE'lerin aynısı; radar koşulu radarTick seçiminin JOIN + WHERE'inin tamamı (inceleme 1); yeni ifade eklenirse test uyarır", () => {
  const Y = tek(C.YOKLAMA_SQL);
  const od = tek(govde(read("./odeme.js"), "export async function odemeCron(")), pk = tek(govde(read("./odeme-paket.js"), "export async function paketCron("));
  for (const k of ODEME_KOSUL) { assert.ok(od.includes(tek(k)), `odeme.js: ${k}`); assert.ok(Y.includes(tek(k)), `yoklama: ${k}`); }
  for (const k of PAKET_KOSUL) { assert.ok(pk.includes(tek(k)), `odeme-paket.js: ${k}`); assert.ok(Y.includes(tek(k.replaceAll("${IZSIZ}", IZSIZ))), `yoklama: ${k}`); }
  assert.match(read("./odeme-paket.js"), new RegExp(`^const IZSIZ = "${IZSIZ}";$`, "m"));
  // işin bütün ifadeleri sayılı: ilk okumalar (4 + 3) dışında kalanlar yalnız bu okumaların satırı varken koşar; sayı değişirse yoklamayı gözden geçir
  assert.equal(govde(read("./odeme.js"), "export async function odemeCron(").split("env.DB.prepare(").length - 1, 11);
  assert.equal(govde(read("./odeme-paket.js"), "export async function paketCron(").split("env.DB.prepare(").length - 1, 4);
  // radar (inceleme 1): radarTick seçiminin JOIN'leri ve WHERE'inin tamamı (zaman + kaynak koşulu), radar.js'teki dize parçaları birleştirilerek
  const rs = read("./radar.js"), bas = rs.indexOf("const secim = yon => DB.prepare(");
  assert.ok(bas >= 0);
  const secimSql = [...rs.slice(bas, rs.indexOf(").bind(", bas)).matchAll(/"((?:[^"\\]|\\.)*)"|`([^`]*)`/g)].map(m => m[1] ?? m[2]).join("");
  const w = secimSql.slice(secimSql.indexOf("WHERE ") + 6, secimSql.indexOf(" ORDER BY"));
  assert.equal(w, C.RADAR_KOSUL);
  assert.ok(secimSql.includes("FROM radar_durum d JOIN radar_firma f ON f.id = d.firma_id JOIN users u ON u.id = f.user_id WHERE "));
  assert.ok(Y.endsWith(tek(`AS odeme, EXISTS (SELECT 1 FROM radar_durum d JOIN radar_firma f ON f.id = d.firma_id JOIN users u ON u.id = f.user_id WHERE ${C.RADAR_KOSUL}) AS radar`)));
  assert.match(rs, /\)\.bind\(t, LL\.hepsi \? 1 : 0, JSON\.stringify\(LL\.ids\)\)\.all\(\);/);
});

const IYZ = JSON.stringify({ k: "sandbox-yerel", s: "yerel", m: "1", planlar: { basic_aylik_try: "a1", basic_yillik_try: "a2", pro_aylik_try: "a3", pro_yillik_try: "a4" } });
const ODEME_DURUM = {
  bos: [],
  iptalBitti: ["INSERT INTO abonelik (user_id, plan, donem, durum, donem_bitis) VALUES (1, 'pro', 'aylik', 'iptal', datetime('now', '-4 days'))"],
  iptalSuruyor: ["INSERT INTO abonelik (user_id, plan, donem, durum, donem_bitis) VALUES (1, 'pro', 'aylik', 'iptal', datetime('now', '-2 days'))"],
  bekliyorEski: ["INSERT INTO abonelik (user_id, plan, donem, durum, created_at) VALUES (1, 'pro', 'aylik', 'bekliyor', datetime('now', '-8 days'))"],
  bekliyorTaze: ["INSERT INTO abonelik (user_id, plan, donem, durum, created_at) VALUES (1, 'pro', 'aylik', 'bekliyor', datetime('now', '-6 days'))"],
  aktifGecmis: ["INSERT INTO abonelik (user_id, plan, donem, durum, iyz_abonelik_ref, donem_bitis) VALUES (1, 'pro', 'aylik', 'aktif', 'r1', datetime('now', '-4 days'))"],
  aktifSuruyor: ["INSERT INTO abonelik (user_id, plan, donem, durum, iyz_abonelik_ref, donem_bitis) VALUES (1, 'pro', 'aylik', 'aktif', 'r1', datetime('now', '+10 days'))"],
  aktifRefsiz: ["INSERT INTO abonelik (user_id, plan, donem, durum, donem_bitis) VALUES (1, 'pro', 'aylik', 'aktif', datetime('now', '-4 days'))"],
  viralDemo: ["INSERT INTO users (id, site, email, name, role, pass, plan) VALUES (2, 'app.socialmediacorner.co', 'b@ornek.test', 'B', 'brand', 'x', 'demo')",
    "INSERT INTO abonelik (user_id, tur, plan, donem, durum, iyz_abonelik_ref, donem_bitis) VALUES (2, 'viral', 'viral', 'aylik', 'aktif', 'v1', datetime('now', '+10 days'))"],
  viralPro: ["INSERT INTO abonelik (user_id, tur, plan, donem, durum, iyz_abonelik_ref, donem_bitis) VALUES (1, 'viral', 'viral', 'aylik', 'aktif', 'v1', datetime('now', '+10 days'))"],
  paketIzsizEski: ["INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, conv_id, created_at) VALUES (1, 'vr_tekli', 'vr', 1, 100, 'TRY', 'c1', datetime('now', '-3 days'))"],
  paketHataEski: ["INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, durum, conv_id, created_at) VALUES (1, 'vr_tekli', 'vr', 1, 100, 'TRY', 'hata', 'c1', datetime('now', '-31 days'))"],
  paketHataIzli: ["INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, durum, conv_id, iyz_odeme_ref, created_at) VALUES (1, 'vr_tekli', 'vr', 1, 100, 'TRY', 'hata', 'c1', 'p1', datetime('now', '-31 days'))"],
  paketYoklanacak: ["INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, conv_id, token_hash, created_at) VALUES (1, 'vr_tekli', 'vr', 1, 100, 'TRY', 'c1', 'h', datetime('now', '-20 minutes'))"],
  paketYeni: ["INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, conv_id, token_hash, created_at) VALUES (1, 'vr_tekli', 'vr', 1, 100, 'TRY', 'c1', 'h', datetime('now', '-5 minutes'))"],
  paketOdendi: ["INSERT INTO paket_siparis (user_id, paket, tur, adet, tutar, para, durum, conv_id, odenen, created_at) VALUES (1, 'vr_tekli', 'vr', 1, 100, 'TRY', 'odendi', 'c1', 100, datetime('now', '-40 days'))"],
};
const ISLI = ["iptalBitti", "bekliyorEski", "aktifGecmis", "viralDemo", "paketIzsizEski", "paketHataEski", "paketYoklanacak"];

test("cron17b yoklama davranışı: odeme 0 ⇔ odemeCron (iyzico açık) hiçbir satıra dokunmaz ve iyzico'ya sormaz; her iş koşulu tek başına yoklamayı 1 yapar", async () => {
  const { odemeCron } = await import("./odeme.js");
  const f = globalThis.fetch, log = console.log;
  let istek = 0;
  globalThis.fetch = async () => { istek++; return new Response("{}", { status: 500 }); };
  console.log = () => {};
  try {
    for (const [ad, ekle] of Object.entries(ODEME_DURUM)) {
      const db = tamDb();
      for (const sql of ekle) db.exec(sql);
      const y = db.prepare(C.YOKLAMA_SQL).get(Date.now());
      istek = 0;
      const once = db.prepare("SELECT total_changes() n").get().n;
      await odemeCron({ DB: d1(db), IYZICO: IYZ }, { sub: 6, d1: 14 });
      const degisti = db.prepare("SELECT total_changes() n").get().n - once;
      assert.equal(y.odeme, ISLI.includes(ad) ? 1 : 0, `${ad}: yoklama`);
      assert.equal(y.odeme === 0, degisti === 0 && istek === 0, `${ad}: yoklama ${y.odeme}, değişen satır ${degisti}, iyzico isteği ${istek}`);
      assert.equal(y.radar, 0);
    }
  } finally { globalThis.fetch = f; console.log = log; }
});

const radarVadeli = db => {
  db.exec("INSERT INTO radar_firma (id, user_id, site, ad, web, created_at) VALUES (1, 1, 'app.socialmediacorner.co', 'Örnek', 'https://ornek.test/', 0)");
  db.prepare("INSERT INTO radar_durum (firma_id, sonraki) VALUES (1, ?)").run(Date.now() - 60e3);
};
const hesap = (db, id, p, sonraki = null) =>
  db.prepare("INSERT INTO social_accounts (id, user_id, platform, external_id, status, next_sync_at) VALUES (?, 1, ?, 'e', 'connected', ?)").run(id, p, sonraki);
// synctik: senkron kirası parça imleçli (oauth.js KIRA: strftime + milisaniye hanesinde parça numarası)
const KIRA = "UPDATE social_accounts SET next_sync_at = strftime('%Y-%m-%d %H:%M:%S', 'now', ?, '-1 seconds') || printf('.%03d', ?)";
// radarTick seçimi (yoklamanın radar EXISTS'i de "FROM radar_durum d JOIN radar_firma f" içerir; ayırt edici baş kullanılır)
const RADAR_SECIM = "SELECT f.id, f.user_id, f.site, f.web, f.feed, f.li, f.takip_id";
const kosFetch = async (env, saat) => {
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try { return await kos(env, saat); } finally { globalThis.fetch = f; }
};

pzttest("cron17b index.js: ödeme işi varsa odemeCron koşar, yoksa çağrılmaz; radar vadeliyse radarTick koşar, değilse ne seçim ne pay", async () => {
  // ödeme işi: dönemi + 3 gün geçmiş iptal → bitti (eskisi gibi)
  let db = tamDb();
  for (const sql of ODEME_DURUM.iptalBitti) db.exec(sql);
  let c = { cagri: 0, ifade: 0, sql: [] };
  await kosFetch({ DB: d1(db, c), VARLIK: r2() }, 4);
  assert.equal(db.prepare("SELECT durum FROM abonelik").get().durum, "bitti");
  assert.ok(c.sql.some(s => s.startsWith("SELECT id, tur FROM abonelik")), "odemeCron koştu");
  // ödeme işi yok: odemeCron'un hiçbir ifadesi yok
  db = tamDb();
  for (const sql of ODEME_DURUM.iptalSuruyor) db.exec(sql);
  c = { cagri: 0, ifade: 0, sql: [] };
  await kosFetch({ DB: d1(db, c), VARLIK: r2(), IYZICO: IYZ }, 4);
  assert.ok(!c.sql.some(s => /FROM abonelik WHERE|FROM paket_siparis WHERE|^DELETE FROM abonelik/.test(s) && !s.startsWith("SELECT (")), c.sql.filter(s => /abonelik|paket/.test(s)).join("\n"));
  assert.equal(c.cagri, 1);
  // radar vadeli: seçim koşar; vadeli değil: seçim yok
  db = tamDb(); radarVadeli(db);
  c = { cagri: 0, ifade: 0, sql: [] };
  await kosFetch({ DB: d1(db, c), VARLIK: r2() }, 4);
  assert.ok(c.sql.some(s => s.includes(RADAR_SECIM)), "radarTick seçimi");
  db = tamDb(); radarVadeli(db); db.exec(`UPDATE radar_durum SET sonraki = ${Date.now() + 36e5}`);
  c = { cagri: 0, ifade: 0, sql: [] };
  await kosFetch({ DB: d1(db, c), VARLIK: r2() }, 4);
  assert.ok(!c.sql.some(s => s.includes(RADAR_SECIM)), "vadesi gelmemiş radar: seçim yok");
});

test("cron17c senkron: YouTube (COST 35) */5 senkron turunda radar vadeli olsa da sığar ve kiralanır (25.12–26.12 radar payı yüzünden ertelenirdi); saatlik turda radar koşar, senkron yok", async () => {
  // radar vadeli + 6 saatten eski YouTube: saatlik tur radarı koşturur, senkrona dokunmaz, "sync deferred" yok
  let db = tamDb(); hesap(db, 3, "youtube", "2026-12-25 02:12:50"); radarVadeli(db);
  let c = { cagri: 0, ifade: 0, sql: [] };
  let log = await kosFetch({ ...SENKRON_ENV, DB: d1(db, c), VARLIK: r2() }, 4);
  assert.ok(c.sql.some(s => s.includes(RADAR_SECIM)), "radar koştu");
  assert.ok(!senkronVar(c), "saatlik turda senkron yok");
  assert.ok(!log.some(x => x.startsWith("sync deferred")), log.join("\n"));
  // cron17c gözlem: radar adımı satırda (yoklama r1)
  assert.ok(log.some(x => /^saatlik f1 tb=ok y=o0r1 tm:\d+ms\/0i\/17d gc:\d+ms\/1i\/0d rk:\d+ms\/\d+i\/\d+d t=/.test(x)), log.join("\n"));
  // aynı durum, */5 senkron turu: bütçe 40 → YouTube 35 sığar (radar payı yok), vade sorgusu 1 kez
  c = { cagri: 0, ifade: 0, sql: [] };
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try { log = await kos5({ ...SENKRON_ENV, DB: d1(db, c) }, 40, 4); } finally { globalThis.fetch = f; }
  assert.equal(c.sql.filter(s => s.startsWith(KIRA)).length, 1, "YouTube kiralandı");
  assert.equal(c.sql.filter(s => s.startsWith(VADE)).length, 1);
  assert.ok(!c.sql.some(s => s.includes(RADAR_SECIM)), "senkron turunda radar yok");
  assert.ok(!log.some(x => x.startsWith("sync deferred")), log.join("\n"));
  // vadeli hesap yok: senkron turunda yalnız vade sorgusu (1 çağrı), kira yok, kayıt satırı yok
  db = tamDb(); hesap(db, 3, "youtube", "2099-01-01 00:00:00");
  c = { cagri: 0, ifade: 0, sql: [] };
  log = await kos5({ ...SENKRON_ENV, DB: d1(db, c) }, 40);
  assert.equal(c.cagri, 1, "yalnız vade sorgusu");
  assert.equal(c.sql.filter(s => s.startsWith(KIRA)).length, 0);
  assert.deepEqual(log, []);
});

// synctik: cron17b'nin adaylar yolu (önceden alınmış vade listesi) cron17c'den beri kullanılmıyordu (cron17c inceleme 8); kaldırıldı.
// Erteleme kaydı aynı kuralla vade sorgusunun satırlarından
test("synctik syncDue erteleme: olağan erteleme kayıtsız, 6 saatten eski erteleme kayıtlı (vade ya da NULL'da bağlanma anı); adaylar seçeneği yok", async () => {
  const { syncDue, SYNC_D1, SYNC_GECIKME_MS } = await import("./oauth.js");
  assert.ok(!/\badaylar\b/.test(read("./oauth.js").replace(/\/\/.*$/gm, "")), "adaylar yolu kalktı");
  const log = console.log, satir = [];
  console.log = (...a) => satir.push(a.join(" "));
  const now = Date.now();
  const iso = ms => new Date(ms).toISOString().slice(0, 19).replace("T", " ");
  try {
    // bütçe YouTube ölçüm parçasına yetmez (29 > 20) → ertelenir; tek D1 (vade sorgusu)
    for (const [vade, kayit] of [[now - SYNC_GECIKME_MS - 6e4, true], [now - 36e5, false]]) {
      const db = tamDb(); hesap(db, 3, "youtube", iso(vade));
      const c = { cagri: 0, ifade: 0, sql: [] };
      satir.length = 0;
      const r = await syncDue({ ...SENKRON_ENV, DB: d1(db, c) }, fetch, { budget: 20, d1: 1 + SYNC_D1, max: 1, parca: 1, now });
      assert.deepEqual([r.deferred, r.d1, c.cagri], [1, 1, 1]);
      assert.deepEqual(satir, kayit ? ["sync deferred 1 gecikmis 1"] : [], iso(vade));
    }
    // inceleme 3: next_sync_at NULL (yeni/yeniden bağlanmış) → vade = bağlanma anı (sorgunun vade sütunu); 6 saatten eskiyse kayıt
    for (const [bag, kayit] of [[now - SYNC_GECIKME_MS - 6e4, true], [now - 36e5, false]]) {
      const db = tamDb(); hesap(db, 3, "youtube");
      db.prepare("UPDATE social_accounts SET connected_at = ?").run(iso(bag));
      satir.length = 0;
      const r = await syncDue({ ...SENKRON_ENV, DB: d1(db) }, fetch, { budget: 20, d1: 1 + SYNC_D1, max: 1, parca: 1, now });
      assert.equal(r.deferred, 1);
      assert.deepEqual(satir, kayit ? ["sync deferred 1 gecikmis 1"] : [], "NULL vade, bağlanma " + iso(bag));
    }
  } finally { console.log = log; }
});

test("cron17b batch düşer ve yoklama da okunamazsa (abonelik tablosu yok) adımlar eskisi gibi koşar (temkinli yol)", async () => {
  const db = tamDb();
  db.exec("DROP TABLE abonelik");
  const c = { cagri: 0, ifade: 0, sql: [] };
  const env = { DB: d1(db, c), VARLIK: r2() };
  const tm = await (async () => { const log = console.log; console.log = () => {}; try { return await C.saatlikTemizlik(env, 4); } finally { console.log = log; } })();
  assert.deepEqual([tm.toplu, tm.yoklama], [false, null]);
  const c2 = { cagri: 0, ifade: 0, sql: [] };
  const log = await kos({ DB: d1(db, c2), VARLIK: r2() }, 4);
  assert.ok(c2.sql.some(s => s.startsWith("SELECT id, tur FROM abonelik")), "odemeCron denendi (tablo yok → sessiz)");
  assert.ok(c2.sql.some(s => s.includes(RADAR_SECIM)), "radarTick denendi");
  assert.ok(log.some(x => x.startsWith("saatlik toplu")), log.join("\n"));
});

// ---- 8. inceleme 1: radar yoklaması radarTick seçimiyle birebir (kaynak koşulu dahil) ----
pzttest("cron17b inceleme 1: yoklamanın radar biti ⇔ radarTick seçimi boş değil (site/RSS, yalnız IG, LinkedIn bayrağı, zaman, kilit); yalnız IG'li rakipte YouTube aç kalmaz", async () => {
  const { radarTick } = await import("./radar.js");
  const simdi = Date.now();
  const DURUM = [
    // [ad, radar_firma alanları, radar_durum alanları, RADAR_LI, beklenen]
    ["site", { web: "https://ornek.test/" }, {}, "", 1],
    ["yalniz RSS", { feed: "https://ornek.test/rss" }, {}, "", 1],
    ["yalniz IG", { ig: "https://www.instagram.com/ornek/" }, {}, "", 0],
    ["yalniz IG, LinkedIn herkese acik", { ig: "https://www.instagram.com/ornek/" }, {}, "1", 0],
    ["yalniz LinkedIn sirket, bayrak kapali", { li: "https://www.linkedin.com/company/ornek/" }, {}, "", 0],
    ["yalniz LinkedIn sirket, bayrak 0", { li: "https://www.linkedin.com/company/ornek/" }, {}, "0", 0],
    ["yalniz LinkedIn sirket, bayrak herkes", { li: "https://www.linkedin.com/company/ornek/" }, {}, "1", 1],
    ["yalniz LinkedIn sirket, pilot listesinde", { li: "https://www.linkedin.com/company/ornek/" }, {}, "5,1", 1],
    ["yalniz LinkedIn sirket, pilot disinda", { li: "https://www.linkedin.com/company/ornek/" }, {}, "5,6", 0],
    ["LinkedIn kisi sayfasi", { li: "https://www.linkedin.com/in/ornek/" }, {}, "1", 0],
    ["sitede bulunan sirket sayfasi", {}, { li_bul: "https://www.linkedin.com/company/ornek/" }, "1", 1],
    ["sitede bulunan, bayrak kapali", {}, { li_bul: "https://www.linkedin.com/company/ornek/" }, "", 0],
    ["site, vadesi gelmemis", { web: "https://ornek.test/" }, { sonraki: simdi + 36e5 }, "", 0],
    ["site, kilitli", { web: "https://ornek.test/" }, { kilit: simdi + 36e5 }, "", 0],
  ];
  const log = console.log, f = globalThis.fetch;
  console.log = () => {};
  globalThis.fetch = async () => new Response("", { status: 500 });
  try {
    for (const [ad, firma, durum, li, beklenen] of DURUM) {
      const db = tamDb();
      const fa = { web: "", feed: "", ig: "", li: "", ...firma };
      db.prepare("INSERT INTO radar_firma (id, user_id, site, ad, web, feed, ig, li, created_at) VALUES (1, 1, ?, 'Örnek', ?, ?, ?, ?, 0)").run(SMC, fa.web, fa.feed, fa.ig, fa.li);
      db.exec("UPDATE radar_firma SET takip_id = id");
      const da = { sonraki: simdi - 60e3, kilit: 0, li_bul: "", ...durum };
      db.prepare("INSERT INTO radar_durum (firma_id, sonraki, kilit, li_bul) VALUES (1, ?, ?, ?)").run(da.sonraki, da.kilit, da.li_bul);
      const env = { DB: d1(db), VARLIK: r2(), ...(li ? { RADAR_LI: li } : {}) };
      const tm = await C.saatlikTemizlik(env, 4, simdi);
      assert.equal(tm.toplu, true, ad);
      assert.equal(tm.yoklama?.radar, beklenen, `${ad}: yoklama`);
      // radarTick'in kendi seçimi (aynı veri, aynı bayrak): satır sayısı
      let secilen = null;
      const yakala = { ...env.DB, prepare: sql => {
        const st = env.DB.prepare(sql);
        if (!sql.includes(RADAR_SECIM)) return st;
        return { ...st, bind: (...a) => { const b = st.bind(...a); return { ...b, all: async () => { const r = await b.all(); secilen = r.results.length; return r; } }; } };
      } };
      await radarTick({ ...env, DB: yakala }, globalThis.fetch, { sub: 40, d1: 50, now: () => simdi });
      assert.equal(secilen === null ? null : Math.min(1, secilen), beklenen, `${ad}: radarTick seçimi ${secilen}`);
    }
  } finally { console.log = log; globalThis.fetch = f; }
  // yalnız IG'li rakip (sonraki hiç ilerlemez) + vadesi 6 saati geçmiş YouTube: radar payı ayrılmaz, YouTube kiralanır, kayıt yok; ardışık saatler
  const db = tamDb(); hesap(db, 3, "youtube", "2026-12-25 02:12:50");
  db.prepare("INSERT INTO radar_firma (id, user_id, site, ad, web, ig, created_at, takip_id) VALUES (1, 1, ?, 'Örnek', '', 'https://www.instagram.com/ornek/', 0, 1)").run(SMC);
  db.prepare("INSERT INTO radar_durum (firma_id, sonraki) VALUES (1, 0)").run();
  for (const saat of [4, 5]) {
    const c = { cagri: 0, ifade: 0, sql: [] };
    const satir = await kosFetch({ ...SENKRON_ENV, DB: d1(db, c), VARLIK: r2() }, saat);
    assert.ok(!c.sql.some(s => s.includes(RADAR_SECIM)), `saat ${saat}: radarTick çağrılmadı`);
    assert.ok(!satir.some(x => x.startsWith("sync deferred")), satir.join("\n"));
    assert.deepEqual(satir, [], `saat ${saat}: boş tur, kayıt yok`);
    // cron17c: YouTube senkron turunda (*/5, dakika 40) kiralanır; radar onu hiç etkilemez
    const c5 = { cagri: 0, ifade: 0, sql: [] };
    const f5 = globalThis.fetch;
    globalThis.fetch = async () => new Response("{}", { status: 500 });
    try { await kos5({ ...SENKRON_ENV, DB: d1(db, c5) }, 40, saat); } finally { globalThis.fetch = f5; }
    assert.equal(c5.sql.filter(s => s.startsWith(KIRA)).length, 1, `saat ${saat}: YouTube kiralandı`);
    db.exec("UPDATE social_accounts SET next_sync_at = '2026-12-25 02:12:50'");
  }
});

// ---- 9. cron17c gözlem satırı: biçim sabit, kişisel veri yok, log izleyicinin hata desenine takılmaz, boş turda yazılmaz ----
// ~/.smc-log/suz.py HATA_ONEK (26.12) ve seviye öneki kuralı: satır "log " + mesaj olarak bu desenle sınanır; eşleşen satır hata sayılır
// ~/.smc-log/suz.py (repo dışı log izleyici) HATA_ONEK'in 26.12.2026 kopyası (satır 7) ve log süzgeci (satır 34: error/warn ile başlayan ya da
// HATA_ONEK'e uyan satır hata sayılır). suz.py değişirse bu kopya ELLE güncellenmeli; test kendiliğinden fark etmez
const HATA_ONEK = /"olay"\s*:\s*"hata"|iade|cleanup|retention|publish|^cms|avpro gecici|odeme cron|radar|hata|error|fail|exception/i;
const izleyiciHata = satir => ["error", "warn"].some(x => `log ${satir}`.startsWith(x)) || HATA_ONEK.test(`log ${satir}`);
const SATIR_BICIM = /^saatlik f[012] tb=(ok|tek) y=o[01?]r[01?]( (tm|ep|vr|gc|od|rk|pr):\d+ms\/\d+i\/\d+d)+ t=\d+ms\/\d+i\/\d+d$/;
// synctik: sağlayıcıdan sonra denenen parçalar "<parça>><sonraki|ok|x>" (virgüllü; l<k> liste dilimi, o ölçüm, o1/o2/k Instagram ölçümü,
// v1/v2 YouTube video raporları, s/s2 LinkedIn şirket sayfaları (synctik2: sb/s2b sayfanın ikinci gönderi dilimi), li LinkedIn elle eklenenler)
// synctik3: ob (LinkedIn ikinci toplam grubu), sk (şirket sayfası künyesi), y (TikTok yalnız token yenilemesi; yalnız solda)
// synctik4: o1b (Instagram ölçümünün ikinci üçte biri); synctik5: o1c (üçüncü üçte biri)
const PARCA_IZ = "(l\\d{1,2}|o|o1[bc]?|o2|ob|k|v1|v2|sk|s2?b?|li|y)>(l\\d{1,2}|o|o1[bc]?|o2|ob|k|v1|v2|sk|s2?b?|li|ok|x)";
const SENKRON_BICIM = new RegExp(`^senkron sn:\\d+ms/\\d+i/\\d+d/(ig|tt|yt|li|x)( ${PARCA_IZ}(,${PARCA_IZ})*)? s\\d+f\\d+c\\d+b\\d+e\\d+$`);

test("cron17c saatlikIz: koşan adımlar sırasıyla, toplam alt istek/D1 adımların toplamı; boş tur (yalnız tm + boş gc, batch tuttu, < 1 sn) satırsız", () => {
  let t = 1000;
  const saat = () => t;
  const iz = C.saatlikIz(5, saat);
  iz.adim("tm", t, 0, 18, false); t += 12;
  iz.adim("gc", t, 1, 0, false); t += 30;
  assert.equal(iz.satir({ toplu: true, yoklama: { odeme: 0, radar: 0 } }), null, "boş tur");
  let b = t; t += 4706;
  iz.adim("rk", b, 3, 6);
  const s = iz.satir({ toplu: true, yoklama: { odeme: 0, radar: 1 } });
  assert.equal(s, "saatlik f2 tb=ok y=o0r1 tm:0ms/0i/18d gc:0ms/1i/0d rk:4706ms/3i/6d t=4748ms/4i/24d");
  assert.match(s, SATIR_BICIM);
  // batch düştü ya da yoklama okunamadı: satır yazılır, ? ile
  const iz2 = C.saatlikIz(0, saat);
  iz2.adim("tm", t, 0, 40, false);
  assert.equal(iz2.satir({ toplu: false, yoklama: null }), "saatlik f0 tb=tek y=o?r? tm:0ms/0i/40d t=0ms/0i/40d");
  // uzun tur (≥ IZ_ESIK_MS) adım olmasa da yazılır; bozuk sayılar 0
  const iz3 = C.saatlikIz(1, saat);
  b = t; t += C.IZ_ESIK_MS;
  iz3.adim("tm", b, -3, "x", false);
  assert.equal(iz3.satir(), `saatlik f1 tb=ok y=o?r? tm:${C.IZ_ESIK_MS}ms/0i/0d t=${C.IZ_ESIK_MS}ms/0i/0d`);
  // inceleme 4: tek adım IZ_ADIM_ESIK_MS'yi aşarsa (ör. yavaş temizlik batch'i) tur 1 sn'nin altında da olsa satır yazılır; altındaysa yazılmaz
  assert.equal(C.IZ_ADIM_ESIK_MS, 300);
  for (const [sure, yazilir] of [[C.IZ_ADIM_ESIK_MS - 1, false], [C.IZ_ADIM_ESIK_MS, true]]) {
    const iz4 = C.saatlikIz(2, saat);
    b = t; t += sure;
    iz4.adim("tm", b, 0, 20, false);
    iz4.adim("gc", t, 1, 0, false);
    const s4 = iz4.satir({ toplu: true, yoklama: { odeme: 0, radar: 0 } });
    assert.equal(s4, yazilir ? `saatlik f2 tb=ok y=o0r0 tm:${sure}ms/0i/20d gc:0ms/1i/0d t=${sure}ms/1i/20d` : null, `tm ${sure} ms`);
  }
});

test("cron17c gözlem satırları log izleyicide hata sayılmaz, kişisel veri taşımaz (yalnız sayı ve kod), satır kurma maliyeti ≪ 0,1 ms", () => {
  const ornek = [
    "saatlik f2 tb=ok y=o0r1 tm:12ms/0i/20d ep:310ms/3i/3d vr:40ms/1i/2d gc:41ms/2i/0d od:900ms/2i/6d rk:3120ms/4i/6d pr:30ms/0i/5d t=4500ms/12i/42d",
    "saatlik f0 tb=tek y=o?r? tm:80ms/0i/40d gc:20ms/1i/0d od:30ms/0i/2d rk:10ms/0i/1d t=140ms/1i/43d",
    C.senkronSatir({ synced: 1, failed: 0, changed: 0, busy: 0, deferred: 2, d1: 9 }, 4612, { n: 22, pl: "ig" }),
    C.senkronSatir({ synced: 0, failed: 1, changed: 0, busy: 0, deferred: 0, d1: 3 }, 583, { n: 1, pl: "yt" }),
    // synctik: parça bilgisi (syncDue'nun pl ve iz'i); ara parça kaydı s'ye sayılır
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 1, d1: 6, pl: "ig", iz: ["l2>l3"] }, 812, { n: 3, pl: "ig" }),
    C.senkronSatir({ synced: 1, ara: 0, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 7, pl: "yt", iz: ["o>ok"] }, 2310, { n: 14, pl: "yt" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 1, busy: 0, deferred: 0, d1: 12, pl: "li", iz: ["o>li", "li>x"] }, 901, { n: 20, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 0, failed: 1, changed: 0, busy: 0, deferred: 0, d1: 3, pl: "tt", iz: ["l1>x"] }, 40, { n: 1, pl: "tt" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 9, pl: "ig", iz: ["o2>k"] }, 640, { n: 8, pl: "ig" }),
    C.senkronSatir({ synced: 1, ara: 0, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 6, pl: "ig", iz: ["k>ok"] }, 520, { n: 9, pl: "ig" }),
    // synctik inceleme 2/3: YouTube o → v1 → v2, LinkedIn o → s → li; süresi dolmuş kira (x, sağlayıcı isteği yok) + sıradaki hesap
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 7, pl: "yt", iz: ["v1>v2"] }, 700, { n: 10, pl: "yt" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 9, pl: "li", iz: ["s2>li"] }, 900, { n: 11, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 1, changed: 0, busy: 0, deferred: 0, d1: 8, pl: "ig", iz: ["o2>x", "l1>l2"] }, 300, { n: 3, pl: "ig" }),
    // synctik2: LinkedIn şirket sayfasının ikinci gönderi dilimi (s → sb → s2 → s2b → li)
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 7, pl: "li", iz: ["s>sb"] }, 650, { n: 7, pl: "li" }),
    C.senkronSatir({ synced: 1, ara: 0, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 7, pl: "li", iz: ["s2b>ok"] }, 480, { n: 5, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 6, pl: "li", iz: ["sb>s2"] }, 410, { n: 4, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 6, pl: "li", iz: ["s2b>li"] }, 405, { n: 4, pl: "li" }),
    // synctik3: LinkedIn o → ob → sk → s, TikTok y → l1 (yalnız token yenilemesi), y düşerse y>x
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 6, pl: "li", iz: ["o>ob"] }, 820, { n: 7, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 6, pl: "li", iz: ["ob>sk"] }, 700, { n: 6, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 7, pl: "li", iz: ["sk>s"] }, 600, { n: 5, pl: "li" }),
    C.senkronSatir({ synced: 1, ara: 0, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 7, pl: "li", iz: ["sk>ok"] }, 600, { n: 3, pl: "li" }),
    C.senkronSatir({ synced: 0, ara: 1, failed: 0, changed: 0, busy: 0, deferred: 0, d1: 5, pl: "tt", iz: ["y>l1"] }, 300, { n: 1, pl: "tt" }),
    C.senkronSatir({ synced: 0, ara: 0, failed: 1, changed: 0, busy: 0, deferred: 0, d1: 4, pl: "tt", iz: ["y>x"] }, 300, { n: 1, pl: "tt" }),
  ];
  for (const s of ornek) {
    assert.ok(SATIR_BICIM.test(s) || SENKRON_BICIM.test(s), s);
    assert.equal(izleyiciHata(s), false, `izleyici hata saymamalı: ${s}`);
    assert.ok(s.length <= 300, "suz.py log satırını 300 karakterde keser");
    assert.ok(!/@|https?:|token|[A-ZÇĞİÖŞÜ][a-zçğıöşü]+ [A-ZÇĞİÖŞÜ]/.test(s), "adres/e-posta/ad yok");
  }
  assert.equal(ornek[2], "senkron sn:4612ms/22i/9d/ig s1f0c0b0e2");
  assert.deepEqual(ornek.slice(4), ["senkron sn:812ms/3i/6d/ig l2>l3 s1f0c0b0e1", "senkron sn:2310ms/14i/7d/yt o>ok s1f0c0b0e0",
    "senkron sn:901ms/20i/12d/li o>li,li>x s1f0c1b0e0", "senkron sn:40ms/1i/3d/tt l1>x s0f1c0b0e0",
    "senkron sn:640ms/8i/9d/ig o2>k s1f0c0b0e0", "senkron sn:520ms/9i/6d/ig k>ok s1f0c0b0e0",
    "senkron sn:700ms/10i/7d/yt v1>v2 s1f0c0b0e0", "senkron sn:900ms/11i/9d/li s2>li s1f0c0b0e0", "senkron sn:300ms/3i/8d/ig o2>x,l1>l2 s1f1c0b0e0",
    "senkron sn:650ms/7i/7d/li s>sb s1f0c0b0e0", "senkron sn:480ms/5i/7d/li s2b>ok s1f0c0b0e0", "senkron sn:410ms/4i/6d/li sb>s2 s1f0c0b0e0",
    "senkron sn:405ms/4i/6d/li s2b>li s1f0c0b0e0", "senkron sn:820ms/7i/6d/li o>ob s1f0c0b0e0", "senkron sn:700ms/6i/6d/li ob>sk s1f0c0b0e0",
    "senkron sn:600ms/5i/7d/li sk>s s1f0c0b0e0", "senkron sn:600ms/3i/7d/li sk>ok s1f0c0b0e0", "senkron sn:300ms/1i/5d/tt y>l1 s1f0c0b0e0",
    "senkron sn:300ms/1i/4d/tt y>x s0f1c0b0e0"]);
  // synctik3: tanınmayan grup harfi (oc) ve y'nin sağda olması satıra girmez
  assert.equal(C.senkronSatir({ ara: 1, iz: ["ob>oc", "l1>y"], pl: "li" }, 9, { n: 3 }), "senkron sn:9ms/3i/0d/li ?,? s1f0c0b0e0");
  // tanınmayan dilim kodu (ör. sc, s3) satıra girmez
  assert.equal(C.senkronSatir({ ara: 1, iz: ["sb>sc", "s2>s3"], pl: "li" }, 9, { n: 3 }), "senkron sn:9ms/3i/0d/li ?,? s1f0c0b0e0");
  // synctik4: Instagram o1 → o1b → o2; iz denetimi (küme + küçük ifade) synctik3'ün alternatifli ifadesiyle aynı kararı verir (+ o1b)
  const o1b = C.senkronSatir({ ara: 1, iz: ["o1>o1b", "o1b>o2"], pl: "ig" }, 700, { n: 5 });
  assert.equal(o1b, "senkron sn:700ms/5i/0d/ig o1>o1b,o1b>o2 s1f0c0b0e0");
  assert.match(o1b, SENKRON_BICIM);
  // synctik5: o1b → o1c → o2
  const o1c = C.senkronSatir({ ara: 1, iz: ["o1b>o1c", "o1c>o2"], pl: "ig" }, 700, { n: 5 });
  assert.equal(o1c, "senkron sn:700ms/5i/0d/ig o1b>o1c,o1c>o2 s1f0c0b0e0");
  assert.match(o1c, SENKRON_BICIM);
  const ESKI = /^(l\d{1,2}|o|o1|o2|ob|k|v1|v2|sk|s2?b?|li|y)>(l\d{1,2}|o|o1|o2|ob|k|v1|v2|sk|s2?b?|li|ok|x)$/;
  const kod = ["l1", "l9", "l14", "l20", "l99", "l100", "l", "o", "o1", "o1b", "o1c", "o1d", "o2", "o2b", "ob", "oc", "k", "v1", "v2", "v3", "sk", "s", "sb", "s2", "s2b", "s3", "sc", "li",
    "y", "ok", "x", "", "?", "O1", " o", "o ", "l1x", "1"];
  for (const a of kod) for (const b of kod) {
    const x = `${a}>${b}`;
    const yeni = ["o1b", "o1c"].some(k => a === k || b === k);
    assert.equal(C.izGecerli(x), ESKI.test(x) || (yeni && ESKI.test(x.replaceAll("o1b", "o1").replaceAll("o1c", "o1"))), x);
  }
  for (const x of ["o1>o2>k", ">o1", "o1>", "o1", null, 5, { toString: () => "o1>o2" }]) assert.equal(C.izGecerli(x), false, String(x));
  // parça izi yalnız [a-z0-9>] ve kısa: syncDue dışından gelen beklenmedik değer satıra metin taşıyamaz; pl syncDue'nunki önce
  assert.equal(C.senkronSatir({ synced: 1, pl: "ig", iz: ["Ayşe Hata <x@y>", "o>ok"] }, 1, { n: 1, pl: "yt" }), "senkron sn:1ms/1i/0d/ig ?,o>ok s1f0c0b0e0");
  assert.equal(C.senkronSatir({ synced: 1, pl: "hata", iz: ["l1>hata"] }, 1, { n: 1, pl: "yt" }), "senkron sn:1ms/1i/0d/yt ? s1f0c0b0e0");
  // yalnız ara parça kaydı da satır yazar (kira denendi)
  assert.equal(C.senkronSatir({ ara: 1, iz: ["l1>o"], pl: "tt" }, 9, { n: 3 }), "senkron sn:9ms/3i/0d/tt l1>o s1f0c0b0e0");
  // senkron satırı yalnız kira denendiyse; boş liste ya da yalnız erteleme → null
  assert.equal(C.senkronSatir({ synced: 0, failed: 0, changed: 0, busy: 0, deferred: 3, d1: 0 }, 50, { n: 0, pl: "" }), null);
  assert.equal(C.senkronSatir(undefined, 0, undefined), null);
  assert.equal(C.senkronSatir({ busy: 1 }, 5, {}), "senkron sn:5ms/0i/0d/x s0f0c0b1e0");
  // mevcut kayıt satırları da (karşılaştırma): radar/odeme/avpro izleyicide hata sayılır — gözlem satırı bu sözcükleri kullanmaz
  assert.equal(izleyiciHata("radar tarandi=1 hata=0"), true);
  // CPU: satır kurma (JS) — 20 000 satır; console.log'un kendisi workerd'de ölçüldü (PR.md: sıcak ≈ 2–3 µs, yalıtımın ilk çağrısı ≈ 1 ms)
  let en = Infinity;
  for (let k = 0; k < 5; k++) {
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < 20000; i++) {
      const iz = C.saatlikIz(i % 24, () => i);
      iz.adim("tm", i, 0, 20, false); iz.adim("rk", i, 3, 6);
      iz.satir({ toplu: true, yoklama: { odeme: 0, radar: 1 } });
    }
    en = Math.min(en, Number(process.hrtime.bigint() - t0) / 1e6 / 20000);
  }
  assert.ok(en < 0.1, `satır başına ${en.toFixed(4)} ms`);
});

test("cron17c sayanFetch: gerçek alt istekleri sayar, ilk isteğin sağlayıcı kodunu yalnız ana makine adından çıkarır; isteği aynen iletir", async () => {
  const gelen = [];
  const sahte = async (u, init) => { gelen.push([String(u), init?.method || "GET"]); return new Response("{}"); };
  const fx = C.sayanFetch(sahte);
  await fx.f("https://graph.instagram.com/v23.0/me?fields=id&access_token=GIZLI", { method: "GET" });
  await fx.f("https://graph.instagram.com/v23.0/1/insights?metric=reach&access_token=GIZLI");
  await fx.f(new Request("https://open.tiktokapis.com/v2/user/info/", { method: "POST" }), { method: "POST" });
  assert.deepEqual([fx.n, fx.pl], [3, "ig"], "ilk istek belirler");
  assert.equal(gelen.length, 3);
  assert.equal(gelen[0][0], "https://graph.instagram.com/v23.0/me?fields=id&access_token=GIZLI", "adres değişmeden iletilir");
  assert.deepEqual(["https://oauth2.googleapis.com/token", "https://youtubeanalytics.googleapis.com/v2/reports", "https://www.googleapis.com/youtube/v3/videos",
    "https://api.linkedin.com/rest/posts", "https://open.tiktokapis.com/v2/video/list/", "https://graph.facebook.com/x", "https://ornek.test/x?u=instagram.com", "bozuk adres"].map(C.saglayiciKod),
    ["yt", "yt", "yt", "li", "tt", "ig", "x", "x"]);
});

// ---- synctik2: boş senkron tiki — vadeli hesap yokken senkron dalı D1'e gitmez (yayın kuyruğunun boşta yoklamasına katılır) ----
test("synctik2 boş senkron tiki: vadeli hesap yoksa dakika 40'ta tek D1 çağrısı (yayın kuyruğunun boşta yoklaması; vade listesi, kira, satır yok); vadeli hesap varsa syncDue bugünkü gibi; yoklama biti bilinmiyorsa syncDue kendisi sorar", async () => {
  const P = await import("./publish.js");
  const { SENKRON_VADE_SQL, syncDueDeyim } = await import("./oauth.js");
  const YAYIN = { PUBLISH_ENABLED: "1", PUBLISH_SITES: SMC, PUBLISH_PLATFORMS: "instagram", PUBLISH_PER_RUN: "3" };
  const gelecek = "2099-01-01 00:00:00";
  assert.ok(P.IDLE_SQL.includes(`${SENKRON_VADE_SQL} AS s`), "boşta yoklamasında s sütunu");
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try {
    // 1) vadeli hesap yok: yalnız yoklama (1 çağrı), senkron dalı hiç D1'e gitmez, satır yok
    let db = tamDb(); hesap(db, 1, "tiktok", gelecek); hesap(db, 2, "youtube", gelecek);
    let c = { cagri: 0, ifade: 0, sql: [] };
    let log = await kos5({ ...SENKRON_ENV, ...YAYIN, DB: d1(db, c) }, 40);
    assert.deepEqual([c.cagri, c.sql], [1, [P.IDLE_SQL]], "dakika 40, vadeli hesap yok: tek yoklama");
    assert.ok(!senkronVar(c) && !log.some(x => x.startsWith("senkron ")), log.join("\n"));
    // dakika 30 ve 50 de senkron tiki: aynı
    for (const dk of [30, 50]) {
      const c2 = { cagri: 0, ifade: 0, sql: [] };
      await kos5({ ...SENKRON_ENV, ...YAYIN, DB: d1(db, c2) }, dk);
      assert.equal(c2.cagri, 1, `dakika ${dk}`);
    }
    // 2) vadeli hesap var: syncDue kiralar; synctik3: vade listesi yoklamadan (ayrı vade sorgusu yok), blog tiki bu tik koşmaz
    db = tamDb(); hesap(db, 1, "tiktok", gelecek); hesap(db, 2, "youtube");
    c = { cagri: 0, ifade: 0, sql: [] };
    log = await kos5({ ...SENKRON_ENV, ...YAYIN, DB: d1(db, c) }, 40);
    assert.equal(c.sql.filter(x => x.startsWith(VADE)).length, 0, "vade listesi yoklamada");
    assert.equal(c.sql.filter(x => x.startsWith(KIRA)).length, 1, "kira");
    assert.match(log.find(x => x.startsWith("senkron ")) || "", /^senkron sn:\d+ms\/0i\/\d+d\/yt o>x s0f1c0b0e0$/);
    // 3) süresi dolmuş kira (imleç ≥ 500) da vadeli sayılır: syncDue NEXT.fail yazar (synctik3: liste yoklamadan)
    db = tamDb(); hesap(db, 1, "tiktok", "2026-01-01 00:00:00.550");
    c = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, ...YAYIN, DB: d1(db, c) }, 40);
    assert.equal(c.sql.filter(x => x.startsWith(VADE)).length, 0);
    assert.equal(db.prepare("SELECT next_sync_at > datetime('now', '+5 hours') AS v FROM social_accounts").get().v, 1, "NEXT.fail");
    // 4) yoklama biti okunamazsa (yayın kapalı: publishTick yoklamaz) syncDue kendisi sorar (vadeli hesap olmasa da 1 vade sorgusu)
    db = tamDb(); hesap(db, 1, "tiktok", gelecek);
    c = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, DB: d1(db, c) }, 40);
    assert.deepEqual(c.sql.map(x => x.slice(0, VADE.length)), [VADE]);
    // 5) senkron tiki olmayan dakikada yoklama biti 1 olsa da senkron yok
    db = tamDb(); hesap(db, 2, "youtube");
    c = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, ...YAYIN, DB: d1(db, c) }, 35);
    assert.ok(!senkronVar(c));
  } finally { globalThis.fetch = f; }
  // Üst küme: hesap hangi durumda olursa olsun vade listesi satır döndürüyorsa s = 1 (s = 0 → liste kesin boş). Hazır olmayan platform
  // (Instagram/LinkedIn anahtarı yok) s'yi 1 yapar ama listeye girmez: syncDue bugünkü gibi boş döner (yanlış "boş" yok, yalnız fazladan sorgu)
  const durumlar = [["connected", "e", null], ["connected", "e", "2026-01-01 00:00:00"], ["connected", "e", gelecek], ["connected", null, null],
    ["error", "e", null], ["connected", "e", "2026-01-01 00:00:00.052"], ["connected", "e", "2026-01-01 00:00:00.556"], ["connected", "e", "2099-01-01 00:00:00.556"]];
  for (const p of ["tiktok", "instagram"]) for (const [status, ext, sonraki] of durumlar) {
    const db = tamDb();
    db.prepare("INSERT INTO social_accounts (id, user_id, platform, external_id, status, next_sync_at) VALUES (1, 1, ?, ?, ?, ?)").run(p, ext, status, sonraki);
    const s = db.prepare(P.IDLE_SQL).get().s;
    const liste = syncDueDeyim({ ...SENKRON_ENV, DB: d1(db) });
    const n = (await liste.all()).results.length;
    assert.ok(s === 0 || s === 1, `${s}`);
    if (n > 0) assert.equal(s, 1, `${p} ${status} ${ext} ${sonraki}`);
    assert.equal(s, status === "connected" && ext && (!sonraki || sonraki < "2026-12-31") ? 1 : 0, `${p} ${status} ${ext} ${sonraki}`);
  }
});

test("synctik2 publishTick yoklama nesnesi: boşta yoklamasının s biti yoklama.senkron'a yazılır (0/1; satır yoksa null); dönüş ve yayın yolu aynen", async () => {
  const P = await import("./publish.js");
  const YAYIN = { PUBLISH_ENABLED: "1", PUBLISH_SITES: SMC, PUBLISH_PLATFORMS: "instagram", PUBLISH_PER_RUN: "3" };
  for (const [sonraki, bit] of [["2099-01-01 00:00:00", 0], [null, 1]]) {
    const db = tamDb(); hesap(db, 1, "tiktok", sonraki);
    const yk = {};
    const r = await P.publishTick({ ...YAYIN, DB: d1(db) }, async () => { throw new Error("ağ yok"); }, { yoklama: yk });
    assert.deepEqual(r, { leased: 0, done: [], released: 0, sub: 0, d1: P.IDLE_D1, idle: true });
    assert.equal(yk.senkron, bit);
  }
  // Satır okunamazsa bilinmiyor (null): index.js senkronu bugünkü gibi dener (bu sahtede yayın yolu sonra düşer; index.js'te hata = tam bütçe)
  const yk = {};
  const DB = { prepare: () => ({ first: async () => null }), batch: async () => { throw new Error("yok"); } };
  await P.publishTick({ ...YAYIN, DB }, fetch, { yoklama: yk }).catch(() => {});
  assert.equal(yk.senkron, null);
  // yoklama verilmezse eski çağrı biçimi
  const r = await P.publishTick({ ...YAYIN, DB: d1(tamDb()) }, fetch);
  assert.equal(r.idle, true);
});

// ---- synctik3: vade listesi boşta yoklamasında; senkron sırasında blog tiki koşmaz ----
test("synctik3 boşta yoklamasının l sütunu: vade listesi syncDueDeyim'in satırlarıyla aynı (sıra, tavan, imleç, NULL vade); hazır olmayan platform listede ama syncDue'da süzülür; bozuk/aşırı liste null", async () => {
  const P = await import("./publish.js");
  const O = await import("./oauth.js");
  assert.ok(P.IDLE_SQL.includes(`${O.SENKRON_LISTE_SQL} AS l`));
  const hesap = (db, id, p, v) => {
    db.prepare("INSERT OR IGNORE INTO users (id, site, email, name, role, pass, plan) VALUES (?, ?, ?, 'U', 'brand', 'x', 'pro')").run(id, SMC, `u${id}@ornek.test`);
    db.prepare("INSERT INTO social_accounts (id, user_id, platform, external_id, status, next_sync_at) VALUES (?, ?, ?, ?, 'connected', ?)").run(id, id, p, `e${id}`, v);
  };
  const db = tamDb();
  const sat = [[1, "tiktok", null], [2, "youtube", "2026-01-01 00:00:00"], [3, "tiktok", "2026-01-01 00:00:00.052"], [4, "youtube", "2025-06-01 00:00:00"],
    [5, "tiktok", "2099-01-01 00:00:00"], [6, "linkedin", null], [7, "youtube", "2026-01-01 00:00:00.556"], [8, "tiktok", "2025-01-01 10:00:00.003"]];
  for (const [id, p, v] of sat) hesap(db, id, p, v);
  db.prepare("INSERT INTO users (id, site, email, name, role, pass, plan) VALUES (9, ?, 'u9@ornek.test', 'U', 'brand', 'x', 'pro')").run(SMC);
  db.prepare("INSERT INTO social_accounts (id, user_id, platform, status, next_sync_at) VALUES (9, 9, 'tiktok', 'connected', NULL)").run();
  const row = db.prepare(P.IDLE_SQL).get();
  const liste = O.senkronListe(row.l);
  const beklenen = (await O.syncDueDeyim({ ...SENKRON_ENV, DB: d1(db) }).all()).results;
  // LinkedIn anahtarı yok: listede var (platform süzgeci yok), syncDue'da süzülür; geri kalanı satır satır aynı
  assert.deepEqual(liste.filter(a => a.platform !== "linkedin"), beklenen);
  assert.deepEqual(liste.map(a => a.id), [8, 3, 7, 1, 6, 4, 2], "yarım tur önce (imleçli), sonra hiç senkronlanmamış, sonra en eski vade; gelecek vade ve external_id'siz yok");
  assert.equal(O.senkronHazir(SENKRON_ENV, liste), true);
  assert.equal(O.senkronHazir(SENKRON_ENV, liste.filter(a => a.platform === "linkedin")), false, "yalnız hazır olmayan platform");
  assert.equal(O.senkronHazir(SENKRON_ENV, null), false);
  // Tavan: 25 vadeli hesap → 20 satır, sıra aynı
  const db2 = tamDb();
  for (let i = 1; i <= 25; i++) hesap(db2, i, i % 2 ? "tiktok" : "youtube", `2026-01-${String(1 + (i % 9)).padStart(2, "0")} 00:00:00`);
  const l2 = O.senkronListe(db2.prepare(P.IDLE_SQL).get().l);
  assert.equal(l2.length, O.SENKRON_LISTE_N);
  assert.deepEqual(l2, (await O.syncDueDeyim({ ...SENKRON_ENV, DB: d1(db2) }).all()).results);
  // Ayrıştırma: sıra alt sorguya güvenmez (karışık gelse de aynı sıra); bozuk JSON, beklenmeyen satır ve tavandan uzun liste → null
  const karisik = JSON.stringify([[2, 1, "youtube", null, "x"], [1, 1, "tiktok", "2026-01-01 00:00:00.051", "y"]]);
  assert.deepEqual(O.senkronListe(karisik).map(a => a.id), [1, 2]);
  for (const bozuk of ["{", "{}", JSON.stringify([["1", 1, "tiktok"]]), JSON.stringify([[1, 1, 3]]), JSON.stringify(Array.from({ length: 21 }, (_, i) => [i, 1, "tiktok", null, null])), null, 5])
    assert.equal(O.senkronListe(bozuk), null, String(bozuk));
  assert.deepEqual(O.senkronListe("[]"), []);
  // publishTick yoklaması ham metni taşır (inceleme 6: ayrıştırma yok); senkronYoklama s 1 iken çözer, s 0 iken boş; satır yoksa bilinmiyor
  const YAYIN = { PUBLISH_ENABLED: "1", PUBLISH_SITES: SMC, PUBLISH_PLATFORMS: "instagram", PUBLISH_PER_RUN: "3" };
  const yk = {};
  await P.publishTick({ ...YAYIN, DB: d1(db) }, async () => { throw new Error("ağ yok"); }, { yoklama: yk });
  assert.equal(typeof yk.listeHam, "string");
  assert.deepEqual([yk.senkron, O.senkronYoklama(yk)?.map(a => a.id)], [1, [8, 3, 7, 1, 6, 4, 2]]);
  const db3 = tamDb(); hesap(db3, 1, "tiktok", "2099-01-01 00:00:00");
  const yk3 = {};
  await P.publishTick({ ...YAYIN, DB: d1(db3) }, async () => { throw new Error("ağ yok"); }, { yoklama: yk3 });
  assert.deepEqual([yk3.senkron, O.senkronYoklama(yk3)], [0, []]);
  assert.deepEqual([O.senkronYoklama({}), O.senkronYoklama(null), O.senkronYoklama({ senkron: 1, listeHam: "{" })], [null, null, null]);
  // index.js: senkron dakikası olmayan tikte JSON.parse çağrılmaz
  const src = read("./index.js");
  assert.ok(src.indexOf("senkronYoklama(yk)") > 0 && !src.includes("yk.liste"), "yoklamanın listesi yalnız senkronYoklama ile");
});

test("synctik3 senkron sırası: dakika 40'ta yayın boşken yoklamada hazır vadeli hesap varsa blog tiki koşmaz ve syncDue ayrı vade sorgusu yapmaz; hazır hesap yoksa, senkron dakikası değilse ya da yoklama yoksa blog tiki aynen", async () => {
  const YAYIN = { PUBLISH_ENABLED: "1", PUBLISH_SITES: SMC, PUBLISH_PLATFORMS: "instagram", PUBLISH_PER_RUN: "3" };
  const GEN = { CMS_ENABLED: "1", GEN_ENABLED: "1", ANTHROPIC_API_KEY: "x", GEN_SALT: "x", TURNSTILE_SECRET: "x" };
  const CMS = "SELECT EXISTS (SELECT 1 FROM cms_posts";
  const blogVar = c => c.sql.some(x => x.startsWith(CMS));
  const f = globalThis.fetch;
  globalThis.fetch = async () => new Response("{}", { status: 500 });
  try {
    // 1) hazır vadeli hesap (TikTok): yoklama (1) + kira batch'i (1) + işaret (1) + kira bırakma (1); blog yok, vade sorgusu yok
    let db = tamDb(); hesap(db, 1, "tiktok");
    let c = { cagri: 0, ifade: 0, sql: [] };
    let log = await kos5({ ...SENKRON_ENV, ...YAYIN, ...GEN, DB: d1(db, c) }, 40);
    assert.ok(!blogVar(c), "senkron sırasında blog tiki yok");
    assert.equal(c.sql.filter(x => x.startsWith(VADE)).length, 0, "vade listesi yoklamadan");
    assert.equal(c.sql.filter(x => x.startsWith(KIRA)).length, 1, "kira");
    assert.ok(c.cagri <= 4, `${c.cagri} bağlama çağrısı`);
    assert.match(log.find(x => x.startsWith("senkron ")) || "", /^senkron sn:\d+ms\/0i\/\d+d\/tt o>x s0f1c0b0e0$/);
    // 2) vadeli hesap yalnız hazır olmayan platformda (LinkedIn anahtarı yok): blog tiki koşar, senkron D1'e gitmez
    db = tamDb(); hesap(db, 1, "linkedin");
    c = { cagri: 0, ifade: 0, sql: [] };
    log = await kos5({ ...SENKRON_ENV, ...YAYIN, ...GEN, DB: d1(db, c) }, 40);
    assert.ok(blogVar(c), "blog tiki koştu");
    assert.ok(!senkronVar(c) && !log.some(x => x.startsWith("senkron ")), "senkron yok: " + log.join(" | "));
    // 3) senkron dakikası değil (35): blog tiki aynen, senkron yok
    db = tamDb(); hesap(db, 1, "tiktok");
    c = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, ...YAYIN, ...GEN, DB: d1(db, c) }, 35);
    assert.ok(blogVar(c) && !senkronVar(c));
    // 4) yoklama yok (yayın kapalı): blog tiki koşar, syncDue vade listesini kendisi sorar (bugünkü yol)
    db = tamDb(); hesap(db, 1, "tiktok");
    c = { cagri: 0, ifade: 0, sql: [] };
    await kos5({ ...SENKRON_ENV, ...GEN, DB: d1(db, c) }, 40);
    assert.ok(blogVar(c));
    assert.equal(c.sql.filter(x => x.startsWith(VADE)).length, 1);
  } finally { globalThis.fetch = f; }
});

// ---- cronpzt: saatlik dalın haftalık puan raporu penceresi gerçek saatten değil turun anından (scheduledTime) ----
// Date.now'u verilen ana kaydırır (saat ilerlemeye devam eder: süre ölçümleri ve yaş eşikleri bozulmaz), fn bitince geri alır
const saatKaydir = async (an, fn) => {
  const eski = Date.now, r0 = eski(), fark = an - r0;
  Date.now = () => eski() + fark;
  try { return await fn(); } finally { Date.now = eski; }
};
const PZT_05 = Date.UTC(2026, 11, 28, 5, 0), SALI_05 = Date.UTC(2026, 11, 29, 5, 0);
const prAdim = log => log.filter(x => x.startsWith("saatlik f")).map(x => x.match(/ pr:\d+ms\/(\d+)i\/(\d+)d /)?.slice(1).map(Number) ?? null);
const kosAn = async (env, an) => {
  const log = console.log, satir = [];
  console.log = (...a) => satir.push(a.join(" "));
  try { await worker.scheduled({ cron: "17 * * * *", scheduledTime: an }, env); } finally { console.log = log; }
  return satir;
};

test("cronpzt: gerçek saat Pazartesi 05:00 UTC iken saatlik testler yine yeşil (tur günü Salı, rapor penceresi dışı); 5 test + e-posta inceleme 1 kaydırılmış saatle aynen geçer", async () => {
  assert.equal(new Date(PZT_05).getUTCDay(), 1, "28.12.2026 Pazartesi");
  assert.equal(new Date(Date.UTC(2026, 11, GUN)).getUTCDay(), 2, "testlerin tur günü Salı");
  assert.deepEqual([...PZT.keys()].map(x => x.split(":")[0]), ["cron17 uçtan uca", "cron17b boş saat", "cron17 inceleme 1", "cron17c senkron turu", "cron17b index.js", "cron17b inceleme 1"]);
  for (const [ad, fn] of PZT) await saatKaydir(PZT_05, async () => {
    assert.equal(new Date(Date.now()).getUTCDay(), 1, `${ad}: Date.now Pazartesi`);
    await fn();
  });
});

test("cronpzt: puan raporu adımı turun anına (scheduledTime) göre: Pazartesi 05:17 → adım var (gerçek saat Salı olsa da), Salı 05:17 → yok (gerçek saat Pazartesi olsa da); scheduledTime yoksa şimdiki an", async () => {
  // bayrak kapalı: pencere içinde yalnız kapı sorgusu (1 D1), satıra 'pr' adımı girer; pencere dışında 0 ifade, boş turda satır yok
  for (const [an, simdi, beklenen] of [[PZT_05 + 17 * 6e4, SALI_05, [[0, 1]]], [SALI_05 + 17 * 6e4, PZT_05, []]]) {
    const c = { cagri: 0, ifade: 0, sql: [] };
    const log = await saatKaydir(simdi, () => kosAn({ DB: d1(tamDb(), c), VARLIK: r2() }, an));
    assert.deepEqual(prAdim(log), beklenen, log.join("\n"));
    assert.equal(c.cagri, 1 + beklenen.length, `${new Date(an).toISOString()}: ${c.cagri} çağrı`);
  }
  // bayrak açık: Pazartesi 05:17'de sıradaki adım (1) yazılır, hafta 2026-W52 (raporlanan hafta); Salı 05:17'de hiç yazılmaz
  for (const [an, simdi, adim] of [[PZT_05 + 17 * 6e4, SALI_05, 1], [SALI_05 + 17 * 6e4, PZT_05, null]]) {
    const db = tamDb();
    db.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES ('puan_rapor', '1', 0)").run();
    const log = await saatKaydir(simdi, () => kosAn({ DB: d1(db), VARLIK: r2() }, an));
    assert.deepEqual(db.prepare("SELECT hafta, adim FROM aivideo_puan_rapor").all().map(r => [r.hafta, r.adim]), adim ? [["2026-W52", adim]] : [], log.join("\n"));
    assert.ok(!log.some(x => x.startsWith("puan rapor")), log.join("\n"));
  }
  // scheduledTime yoksa (elle tetik) şimdiki an: Date.now Pazartesi 05:00 → kapı sorgusu koşar, Salı → koşmaz
  for (const [simdi, beklenen] of [[PZT_05, [[0, 1]]], [SALI_05, []]]) {
    const log = await saatKaydir(simdi, () => kosAn({ DB: d1(tamDb()), VARLIK: r2() }, undefined));
    assert.deepEqual(prAdim(log), beklenen, log.join("\n"));
  }
  assert.equal(C.cronAn(PZT_05), PZT_05);
  assert.equal(await saatKaydir(SALI_05, () => C.cronAn(undefined)) >= SALI_05, true);
  for (const x of [NaN, null, "1", Infinity]) assert.equal(Math.abs(C.cronAn(x) - Date.now()) < 1000, true, String(x));
  // index.js: rapor pencere anı cronSaat ile aynı kaynaktan; Date.now() ile çağrı kalmadı
  const src = read("./index.js");
  assert.ok(src.includes("rp = await puanRaporTick(env, cronAn(event?.scheduledTime), { d1, agir });"));
  assert.ok(!src.includes("puanRaporTick(env, Date.now()"));
});
