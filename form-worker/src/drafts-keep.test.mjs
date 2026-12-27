// node --test src/drafts-keep.test.mjs — A15 taslak geçmişi 3 gün: keepDays (src/platform.js) eski taslakları siler, son
// durumdaki blog yazılarının gövdesini boşaltır (satır kalır), 0020 tablo yeniden kurulumu satırları ve kimlikleri korur,
// saatlik cron'un D1 bütçesi 50'yi aşmaz. D1 yerine node:sqlite; ağ yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});
globalThis.fetch = async () => { throw new Error("gerçek ağ çağrısı yasak"); };

const { keepDays, cleanup, smcRetention, DRAFT_KEEP_DAYS, CMS_DONE_STATES } = await import("./platform.js");
const { genCleanup } = await import("./generate.js");
const { ytRetention } = await import("./oauth.js");
const { botCleanup } = await import("./chatbot.js");
const { puanTemizlikDeyim } = await import("./aivideo-puan-ogren.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const MIG = ["0001_metrics", "0002_oauth", "0003_sync", "0004_sync_changes", "0006_posts", "0014_gen", "0018_plans", "0019_cms", "0021_cms_send_now", "0060_cms_posts_meta"].map(n => read(`../migrations/${n}.sql`));
const M0017 = read("../migrations/0017_accounts.sql");
const M0020 = read("../migrations/0020_drafts_3gun.sql");

// prepare sayacıyla D1 taklidi (batch içindeki her ifade de bir prepare sayılır)
function d1(db, count = { n: 0 }) {
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    all: async () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })) }),
    first: async () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    run: async () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; },
    raw: () => ({ sql, args }),
  });
  const batch = async list => {
    db.exec("BEGIN");
    try {
      const out = list.map(s => { const { sql, args } = s.raw(), i = db.prepare(sql).run(...args); return { results: [], meta: { changes: Number(i.changes) } }; });
      db.exec("COMMIT");
      return out;
    } catch (e) { db.exec("ROLLBACK"); throw e; }
  };
  return { prepare: sql => { count.n++; return stmt(sql); }, batch };
}

function freshDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  for (const m of MIG) db.exec(m);
  db.prepare("INSERT INTO users (site, email, name, role, pass) VALUES ('app.socialmediacorner.co', 'a@ornek.test', 'a', 'brand', 'x')").run();
  return db;
}
const draft = (db, platform, age, meta = "{}") => Number(db.prepare(
  "INSERT INTO drafts (user_id, site, created_at, platform, topic, body, meta) VALUES (1, 'app.socialmediacorner.co', datetime('now', ?), ?, 'k', 'g', ?)",
).run(age, platform, meta).lastInsertRowid);

test("A15: keepDays 3 günden eski taslakları siler, yenileri bırakır; tam 2 ifade", async () => {
  assert.equal(DRAFT_KEEP_DAYS, 3);
  const db = freshDb();
  const eski = [draft(db, "linkedin", "-4 days"), draft(db, "blog", "-75 hours", '{"kind":"blog"}'), draft(db, "video", "-73 hours", '{"kind":"carousel"}')];
  const yeni = [draft(db, "instagram", "-71 hours", '{"kind":"reels"}'), draft(db, "video", "-1 hours"), draft(db, "blog", "+0 seconds")];
  const count = { n: 0 };
  const out = await keepDays({ DB: d1(db, count) });
  assert.equal(count.n, 2);
  assert.equal(out.drafts, eski.length);
  assert.deepEqual(db.prepare("SELECT id FROM drafts ORDER BY id").all().map(r => r.id), yeni);
});

test("A15: keepDays son durumdaki eski blog yazılarının gövdesini boşaltır, satırı ve süren işleri bırakır", async () => {
  const db = freshDb();
  db.prepare("INSERT INTO cms_sites (user_id, site, platform) VALUES (1, 'app.socialmediacorner.co', 'wordpress')").run();
  const post = (state, age, md = "# Yazı") => Number(db.prepare(
    "INSERT INTO cms_posts (cms_site_id, user_id, slot, title, markdown, state, updated_at) VALUES (1, 1, ?, 'Başlık', ?, ?, datetime('now', ?))",
  ).run(`${state}${age}`, md, state, age).lastInsertRowid);
  const bos = CMS_DONE_STATES.map(s => post(s, "-4 days"));
  const kalan = [
    post("hazir", "-10 days"), post("uretiliyor", "-10 days"), post("gonderiliyor", "-10 days"),
    post("yayinlandi", "-2 days"), post("basarisiz", "-1 hours"),
  ];
  post("iptal", "-5 days", null); // zaten boş: değişiklik sayılmaz
  const out = await keepDays({ DB: d1(db) });
  assert.equal(out.cms_posts, bos.length);
  const rows = Object.fromEntries(db.prepare("SELECT id, markdown, title FROM cms_posts").all().map(r => [r.id, r]));
  assert.equal(Object.keys(rows).length, bos.length + kalan.length + 1, "satır silinmez");
  for (const id of bos) { assert.equal(rows[id].markdown, null); assert.equal(rows[id].title, "Başlık"); }
  for (const id of kalan) assert.equal(rows[id].markdown, "# Yazı");
  // updated_at ilerlemez: boşaltma saklama süresini uzatmaz, cmsPurge 90 gün sayımı bozulmaz
  assert.equal(db.prepare("SELECT count(*) n FROM cms_posts WHERE updated_at > datetime('now', '-3 days') AND id IN (" + bos.join(",") + ")").get().n, 0);
});

test("A15: keepDays tablo yoksa sessiz geçer (0017/0019 uygulanmamış)", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA.replace(/CREATE TABLE IF NOT EXISTS drafts[\s\S]*?\);/, "").replace(/CREATE INDEX IF NOT EXISTS drafts_\w+ ON drafts[^;]*;/g, ""));
  const logs = [], log = console.log;
  console.log = (...a) => logs.push(a.join(" "));
  try { assert.deepEqual(await keepDays({ DB: d1(db) }), { drafts: 0, cms_posts: 0 }); } finally { console.log = log; }
  assert.deepEqual(logs, []);
});

test("A15: 0020 0017 tablosunu yeniden kurar: satırlar ve kimlikler korunur, blog/video kabul, başkası red, yeni kimlik var olan en büyüğün üstünde (sqlite_sequence'e yazılmaz)", () => {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("CREATE TABLE users (id INTEGER PRIMARY KEY AUTOINCREMENT, site TEXT, email TEXT)");
  db.prepare("INSERT INTO users (site, email) VALUES ('s', 'e')").run();
  db.exec(M0017.match(/CREATE TABLE IF NOT EXISTS drafts[\s\S]*?\);/)[0]);
  db.exec("CREATE INDEX drafts_user ON drafts (user_id, id DESC)");
  const ins = (p, id) => db.prepare(`INSERT INTO drafts (${id ? "id, " : ""}user_id, site, platform, body, meta) VALUES (${id ? "?, " : ""}1, 's', ?, 'g', '{"a":1}')`).run(...(id ? [id, p] : [p]));
  ins("linkedin"); ins("instagram", 41); ins("linkedin");
  db.exec("DELETE FROM drafts WHERE id = 42"); // AUTOINCREMENT: silinen en büyük kimlik yeniden verilmez
  assert.throws(() => ins("blog"), /CHECK/);
  const once = db.prepare("SELECT * FROM drafts ORDER BY id").all().map(r => ({ ...r }));
  db.exec(M0020);
  assert.deepEqual(db.prepare("SELECT * FROM drafts ORDER BY id").all().map(r => ({ ...r })), once);
  // sayaç taşınmaz (canlıda drafts hiç satır almamıştı): yeni kimlik var olan en büyük kimliğin (41) üstünden sürer
  assert.ok(Number(ins("blog").lastInsertRowid) > 41);
  assert.ok(Number(ins("video").lastInsertRowid) > 41);
  assert.throws(() => ins("tiktok"), /CHECK/);
  const idx = db.prepare("SELECT name FROM sqlite_master WHERE type = 'index' AND tbl_name = 'drafts' ORDER BY name").all().map(r => r.name);
  assert.ok(idx.includes("drafts_user") && idx.includes("drafts_age"));
  // kullanıcı silinince taslakları gider (ON DELETE CASCADE yeni tabloda da)
  db.exec("DELETE FROM users WHERE id = 1");
  assert.equal(db.prepare("SELECT count(*) n FROM drafts").get().n, 0);
  assert.deepEqual(db.prepare("PRAGMA foreign_key_check").all(), []);
});

test("A15 + cron17: saatlik cron D1 bütçesi: temizlik batch'inin ifadeleri modüllerin ifadeleriyle aynı, en kötü saatte de toplam 50'yi aşmaz", async () => {
  const src = read("./index.js");
  // cron17: sabit temizlikler tek batch'te (cron-saatlik.js saatlikTemizlik); harcadığı (tm.d1), e-posta işaretleri ve varlık silmesi (vd1)
  // baştan düşülür; ödeme, radar ve rapor kalan d1'den (kalan()) harcar (cron17c: senkron */5 dalının senkron turunda)
  assert.match(src, /let d1 = Math\.max\(0, 50 - tm\.d1 - results\.length - vd1\);/, "index.js d1 bütçe satırı");
  assert.match(src, /const results = tm\.bekleyen\.slice\(0, epostaPayi\(tm\.d1\)\);/, "işaret payı (cron17 inceleme 1)");
  const { saatlikPlan, SAATLIK_GRUP } = await import("./cron-saatlik.js");
  const db = freshDb();
  const say = async fn => { const c = { n: 0 }; await fn({ DB: d1(db, c) }); return c.n; };
  // modüllerin kendi fonksiyonlarının koştuğu ifade sayısı (boş tablolar; varlık temizliği seçim + en çok 2)
  // cron17 inceleme 3: auth_attempts (1 gün) her saat girisDeneme'de, cleanup grubunda kalan 4 ifade
  const tek = { cleanup: await say(cleanup), ytRetention: await say(ytRetention), keepDays: await say(keepDays), botCleanup: await say(botCleanup),
    smcRetention: await say(smcRetention), puanSaklama: 3 };
  assert.deepEqual(tek, { cleanup: 5, ytRetention: 5, keepDays: 2, botCleanup: 4, smcRetention: 1, puanSaklama: puanTemizlikDeyim(d1(db), Date.now()).length });
  const plan = h => Object.fromEntries(saatlikPlan(d1(db), h).map(p => [p.ad, p.st.length]));
  for (let h = 0; h < 3; h++) {
    const p = plan(h);
    for (const ad of SAATLIK_GRUP[h]) if (ad in tek) assert.equal(p[ad], tek[ad] - (ad === "cleanup" ? 1 : 0), `${ad} (saat ${h})`);
    assert.equal(p.cleanup === undefined ? 0 : p.cleanup + p.girisDeneme, h === 0 ? tek.cleanup : 0, "cleanup'ın beş ifadesi saat 0'da tam");
    assert.deepEqual([p.bekleyen, p.keepDays, p.genSaatlik, p.varlikSec, p.ytRetention, p.girisDeneme], [1, 2, 2, 1, tek.ytRetention, 1]);
    // cron17b: yoklama (ödeme + radar) her saat 1; cron17c: senkron vade listesi saatlik planda yok (senkron */5 dalında)
    assert.deepEqual([p.yoklama, p.senkron], [1, undefined]);
  }
  assert.equal(plan(1).genSayac, 4);
  const toplam = [0, 1, 2].map(h => Object.values(plan(h)).reduce((a, b) => a + b, 0));
  assert.deepEqual(toplam, [18, 17, 20], "UTC saat % 3 = 0, 1, 2");
  // en kötü saat: 20 + varlık silmesi 2 = 22 (cron17b: + senkron vade listesi 1 = 23; cron17: 19 + 2; eskiden her saat 1 + 26 + puan 3 = 30);
  // bekleyen okuması en çok 28 satır → toplam 50'yi aşmaz
  const sabit = Math.max(...toplam) + 2;
  assert.equal(sabit, 22);
  const { BEKLEYEN_EN_COK } = await import("./cron-saatlik.js");
  assert.equal(50 - sabit, BEKLEYEN_EN_COK);
  // F13-2b: rapor adımı en çok PUAN_RAPOR_D1_MAX ifade; en kötü durumda da pay kalır
  const { PUAN_RAPOR_D1_MAX } = await import("./aivideo-puan-rapor.js");
  assert.equal(PUAN_RAPOR_D1_MAX, 10);
  assert.ok(50 - sabit - PUAN_RAPOR_D1_MAX > 0);
});

test("A15: postOut content_deleted yalnız içeriği olmuş ve boşaltılmış yazıda; istemci yeniden göndermeyi gizler", async () => {
  const { postOut } = await import("./cms.js");
  const p = (state, markdown, title = "Başlık") => postOut({ id: 1, state, markdown, title }).content_deleted;
  for (const s of ["gonderildi", "yayinlandi", "basarisiz"]) { assert.equal(p(s, null), true, s); assert.equal(p(s, "# m"), false, s); }
  for (const s of ["uretiliyor", "hazir", "gonderiliyor", "kota", "iptal"]) assert.equal(p(s, null), false, s);
  // obux2 E3.1: yazılamayan (başlıksız) başarısız yazıda içerik hiç olmadı → silindi denmez
  for (const t of [null, "", "   "]) assert.equal(p("basarisiz", null, t), false, JSON.stringify(t));
  assert.equal("markdown" in postOut({ id: 1, state: "gonderildi", markdown: "# m" }), false, "gövde istemciye gitmez");
});

test("obux2 E3.3: postOut keep_until keepDaysDeyim ile aynı kural: bitmiş + gövde duruyor → updated_at + DRAFT_KEEP_DAYS; sınırın iki yanı", async () => {
  const { postOut } = await import("./cms.js");
  const ku = o => postOut({ id: 1, title: "T", markdown: "# m", updated_at: "2026-12-20 09:30:00", ...o }).keep_until;
  for (const st of CMS_DONE_STATES) assert.equal(ku({ state: st }), "2026-12-23 09:30:00", st);
  for (const st of ["uretiliyor", "hazir", "gonderiliyor"]) assert.equal(ku({ state: st }), null, st);
  assert.equal(ku({ state: "gonderildi", markdown: null }), null, "gövde zaten boşaltılmış");
  assert.equal(ku({ state: "gonderildi", updated_at: null }), null, "bozuk zaman");
  // D1: keep_until'ı geçmiş yazı keepDays'te boşalır, geçmemiş kalır (saatlik turun aynı ölçütü)
  const db = freshDb(), env = { DB: d1(db) };
  db.prepare("INSERT INTO cms_sites (user_id, site, platform, state) VALUES (1, 'app.socialmediacorner.co', 'wordpress', 'aktif')").run();
  const ekle = (slot, yas) => Number(db.prepare(`INSERT INTO cms_posts (cms_site_id, user_id, slot, title, markdown, state, updated_at) VALUES (1, 1, ?, 'T', '# m', 'gonderildi',
    datetime('now', ?))`).run(slot, yas).lastInsertRowid);
  const gecti = ekle("a", `-${DRAFT_KEEP_DAYS * 24 * 60 + 1} minutes`), kaldi = ekle("b", `-${DRAFT_KEEP_DAYS * 24 * 60 - 1} minutes`);
  const satir = id => db.prepare("SELECT * FROM cms_posts WHERE id = ?").get(id), simdi = new Date().toISOString().slice(0, 19).replace("T", " ");
  assert.ok(postOut(satir(gecti)).keep_until < simdi && postOut(satir(kaldi)).keep_until > simdi);
  await keepDays(env);
  assert.deepEqual([satir(gecti).markdown, satir(kaldi).markdown], [null, "# m"]);
  assert.deepEqual([postOut(satir(gecti)).keep_until, postOut(satir(gecti)).content_deleted], [null, true]);
});
