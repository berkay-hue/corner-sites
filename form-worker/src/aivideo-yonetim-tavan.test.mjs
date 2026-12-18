// node --test src/aivideo-yonetim-tavan.test.mjs — 18.12 yönetim (user_perms admin) ayrı tavan havuzu, tavan × AV.YONETIM_TAVAN_KAT.
// tavanDurum(c, day, yon): true = yalnız yönetim satırları + katlı tavan; false = yönetim satırları hariç, tavan aynen;
// verilmezse ortak (eski davranış). Tek sorgu, bind (day, day). D1 yerine node:sqlite; gerçek ağ yok.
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

const AVM = await import("./aivideo.js");
const { AV, tavanDurum, TAVAN_SQL } = AVM;

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const SCHEMA = read("../schema.sql");
const M0036 = read("../migrations/0036_llm_usage.sql");

function d1(db, c = { n: 0, log: [] }) {
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    first: async () => { c.n++; c.log.push({ sql, args }); const r = db.prepare(sql).get(...args); return r ? { ...r } : null; },
    all: async () => { c.n++; c.log.push({ sql, args }); return { results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }; },
    run: async () => { c.n++; c.log.push({ sql, args }); db.prepare(sql).run(...args); return { success: true, meta: {} }; },
  });
  return { prepare: sql => stmt(sql) };
}

const DAY = "2026-12-18", MODEL = "m-test", YON = 6, NORMAL = 7, YON2 = 9;
// Fiyat: çıkış 10 USD/MTok → 100 000 çıkış tokeni = 1 $ (µUSD = token × USD/MTok)
function freshDb({ admin = [YON] } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec(M0036);
  db.prepare("INSERT INTO llm_price (model, gecerli_gun, in_per_m, out_per_m, cr_per_m, cw5_per_m, cw1h_per_m, updated_at) VALUES (?, '2026-01-01', 0, 10, 0, 0, 0, 0)").run(MODEL);
  for (const u of [YON, NORMAL, YON2]) db.prepare("INSERT INTO users (id, site, email, name, role, pass) VALUES (?, 'app.socialmediacorner.co', ?, 'Ad', 'brand', 'x')").run(u, `u${u}@ornek.test`);
  for (const u of admin) db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'admin')").run(u);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'edit_metrics')").run(NORMAL);  // admin olmayan yetki sayılmaz
  return db;
}
const harca = (db, uid, feature, usd, model = MODEL, day = DAY) =>
  db.prepare(`INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_out) VALUES (?, ?, 'app.socialmediacorner.co', ?, ?, 1, ?)
    ON CONFLICT (day, user_id, site, feature, model) DO UPDATE SET tok_out = tok_out + excluded.tok_out`).run(day, uid, feature, model, Math.round(usd * 1e5));
const ctx = (db, c) => ({ db: d1(db, c), env: { GEN_MODEL: "m" } });
const yakin = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg}: ${a} ≈ ${b}`);

test("sabit: YONETIM_TAVAN_KAT = 2 (Berkay 18.12), varsayılan tavan 10 $", () => {
  assert.equal(AV.YONETIM_TAVAN_KAT, 2);
  assert.equal(AV.USD_VARSAYILAN, 10);
  assert.ok(Object.isFrozen(TAVAN_SQL));
  assert.deepEqual(Object.keys(TAVAN_SQL).sort(), ["diger", "ortak", "yonetim"]);
});

test("yönetim 4,67 $ sahne harcamışken: yönetim için sahneDolu=false + sahneKalanUsd≈5,33; normal kullanıcı harcamayı 0 görür", async () => {
  const db = freshDb();
  harca(db, YON, "aivideo_sahne", 4.67);
  const y = await tavanDurum(ctx(db), DAY, true);
  assert.equal(y.tavan, 20);
  assert.equal(y.tok, 4000000);
  assert.equal(y.sahneDolu, false);
  assert.equal(y.dolu, false);
  yakin(y.sahneKalanUsd, 5.33, "yönetim sahne kalan");
  yakin(y.musd, 4.67e6, "yönetim musd");
  const n = await tavanDurum(ctx(db), DAY, false);
  assert.equal(n.tavan, 10);
  assert.equal(n.tok, 2000000);
  assert.equal(n.musd, 0);
  assert.equal(n.sahneDolu, false);
  yakin(n.sahneKalanUsd, 5, "normal sahne kalan");
  // Eski (ortak) davranışta aynı harcama 10 $ tavanın sahne payını (5 $) neredeyse bitirmişti
  const o = await tavanDurum(ctx(db), DAY);
  assert.equal(o.tavan, 10);
  yakin(o.sahneKalanUsd, 0.33, "ortak sahne kalan");
});

test("normal kullanıcı 5 $ sahneye ulaşınca normal havuz dolu, yönetim etkilenmez", async () => {
  const db = freshDb();
  harca(db, NORMAL, "aivideo_sahne", 5);
  harca(db, YON, "aivideo_sahne", 1);
  const n = await tavanDurum(ctx(db), DAY, false);
  assert.equal(n.sahneDolu, true);
  yakin(n.musd, 5e6, "normal musd");
  const y = await tavanDurum(ctx(db), DAY, true);
  assert.equal(y.sahneDolu, false);
  assert.equal(y.dolu, false);
  yakin(y.musd, 1e6, "yönetim musd (normal satırlar sayılmaz)");
  yakin(y.sahneKalanUsd, 9, "yönetim sahne kalan");
  // ortak = ikisinin toplamı (kapsamsız çağrı geriye uyumlu)
  yakin((await tavanDurum(ctx(db), DAY)).musd, 6e6, "ortak musd");
});

test("KAT çarpımı: yönetim sahne payı 10 $ (20 × 0,5), genel tavan 18 $ (0,9 × 20), istem 4 $ (0,2 × 20); llm_ayar tavanı da katlanır", async () => {
  const db = freshDb();
  harca(db, YON, "aivideo_sahne", 9.99);
  let y = await tavanDurum(ctx(db), DAY, true);
  assert.equal(y.sahneDolu, false);
  harca(db, YON, "aivideo_sahne", 0.01);
  y = await tavanDurum(ctx(db), DAY, true);
  assert.equal(y.sahneDolu, true);
  assert.equal(y.dolu, false);
  harca(db, YON, "aivideo_istem", 3.99);
  assert.equal((await tavanDurum(ctx(db), DAY, true)).istemDolu, false);
  harca(db, YON, "aivideo_istem", 0.01);
  assert.equal((await tavanDurum(ctx(db), DAY, true)).istemDolu, true);
  harca(db, YON, "aivideo_plan", 3.99);  // toplam 17,99
  assert.equal((await tavanDurum(ctx(db), DAY, true)).dolu, false);
  harca(db, YON, "aivideo_plan", 0.01);  // 18
  assert.equal((await tavanDurum(ctx(db), DAY, true)).dolu, true);
  // Yönetimden değiştirilmiş tavan (15 $) → yönetim 30 $, diğer 15 $
  db.prepare("UPDATE llm_ayar SET deger = '15' WHERE anahtar = 'gunluk_usd_tavan'").run();
  db.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES ('gunluk_cikis_token_tavani', '1000000', 0)").run();
  y = await tavanDurum(ctx(db), DAY, true);
  const n = await tavanDurum(ctx(db), DAY, false);
  assert.deepEqual([y.tavan, y.tok, n.tavan, n.tok], [30, 2000000, 15, 1000000]);
  // Tavan 0 = kapalı: katlanınca da 0, iki havuz da dolu
  db.prepare("UPDATE llm_ayar SET deger = '0' WHERE anahtar = 'gunluk_usd_tavan'").run();
  assert.equal((await tavanDurum(ctx(db), DAY, true)).dolu, true);
  assert.equal((await tavanDurum(ctx(db), DAY, false)).dolu, true);
});

test("fiyatsız model token tavanı da havuza ayrılır ve katlanır", async () => {
  const db = freshDb();
  // fiyatsız modelde çıkış tokeni sayılır: 1 900 000 token (0,9 × 2M = 1,8M sınırı aşar)
  db.prepare("INSERT INTO llm_usage (day, user_id, site, feature, model, n, tok_out) VALUES (?, ?, 's', 'aivideo_plan', 'fiyatsiz', 1, 1900000)").run(DAY, YON);
  const y = await tavanDurum(ctx(db), DAY, true);
  assert.equal(y.fiyatsiz, 1900000);
  assert.equal(y.dolu, false, "yönetim tok tavanı 4M, sınır 3,6M");
  const n = await tavanDurum(ctx(db), DAY, false);
  assert.equal(n.fiyatsiz, 0);
  assert.equal(n.dolu, false);
  assert.equal((await tavanDurum(ctx(db), DAY)).dolu, true, "ortak havuzda eski davranış: dolu");
});

test("yönetim havuzu tüm admin hesaplarını kapsar; edit_metrics yetkisi ve başka gün sayılmaz", async () => {
  const db = freshDb({ admin: [YON, YON2] });
  harca(db, YON, "aivideo_sahne", 2);
  harca(db, YON2, "aivideo_sahne", 3);
  harca(db, NORMAL, "aivideo_sahne", 1);
  harca(db, NORMAL, "aivideo_sahne", 4, MODEL, "2026-12-17");
  harca(db, NORMAL, "chatbot_yanit", 4);  // aivideo_ dışı sayılmaz
  yakin((await tavanDurum(ctx(db), DAY, true)).musd, 5e6, "yönetim (6 + 9)");
  yakin((await tavanDurum(ctx(db), DAY, false)).musd, 1e6, "diğer (edit_metrics yetkili 7 dahil)");
  yakin((await tavanDurum(ctx(db), DAY)).musd, 6e6, "ortak");
});

test("tek sorgu (c.n = 1), bind sırası (day, day), SQL varyantı kapsama göre; ek parametre yok", async () => {
  const db = freshDb();
  for (const [yon, ad] of [[true, "yonetim"], [false, "diger"], [undefined, "ortak"]]) {
    const c = { n: 0, log: [] };
    await tavanDurum(ctx(db, c), DAY, yon);
    assert.equal(c.n, 1, ad);
    assert.deepEqual(c.log[0].args, [DAY, DAY], ad);
    assert.equal(c.log[0].sql, TAVAN_SQL[ad], ad);
    assert.equal((c.log[0].sql.match(/\?/g) || []).length, 2, `${ad}: yalnız iki yer tutucu`);
  }
  const say = (s, re) => (s.match(re) || []).length;
  assert.equal(say(TAVAN_SQL.yonetim, /l\.user_id IN \(SELECT up\.user_id FROM user_perms up WHERE up\.perm = 'admin'\)/g), 2);
  assert.equal(say(TAVAN_SQL.diger, /l\.user_id NOT IN \(SELECT up\.user_id FROM user_perms up WHERE up\.perm = 'admin'\)/g), 2);
  assert.equal(say(TAVAN_SQL.ortak, /user_perms/g), 0);
  // dönüş şekli kapsamdan bağımsız
  const k = async yon => Object.keys(await tavanDurum(ctx(db), DAY, yon)).sort();
  assert.deepEqual(await k(true), await k(undefined));
  assert.deepEqual(await k(false), await k(undefined));
});

test("çağıranlar kapsamı geçirir: tüm tavanDurum çağrıları üçüncü argümanla (yon)", () => {
  const dosyalar = ["aivideo.js", "aivideo-sahne.js", "aivideo-turev.js"].map(f => [f, read(`./${f}`)]);
  let toplam = 0;
  for (const [f, s] of dosyalar) {
    for (const m of s.matchAll(/tavanDurum\(([^)]*)\)/g)) {
      if (s.slice(Math.max(0, m.index - 30), m.index).includes("function")) continue;  // tanım
      if (m[1] === "c, day, yon") { toplam++; continue; }
      assert.fail(`${f}: kapsamsız çağrı tavanDurum(${m[1]})`);
    }
  }
  assert.equal(toplam, 5);
});
