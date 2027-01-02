// node --test src/gen-quota-paralel.test.mjs — kaux12 (HI-5): /gen/quota hesap okumaları paralel.
// 1) Anlık görüntü: 8 hesap türünün (demo, demo bitti, Basic, Pro, Pro + ek hak, Enterprise, yönetici, AI Video + Viral açık) + anonim
//    yanıtı BAYT BAYT aynı (anahtar sırası dahil; yalnız saate bağlı reset_at / trial_ends_at yer tutucuya çevrilir). Beklenenler
//    paralelleştirmeden ÖNCEKİ kodla üretildi.
//    Ek olarak AI Video yolunun üç kolu (ek video hakkı olan Pro, AI Video açık demo, viral_pro'lu Enterprise) da kilitlenir.
// 2) Sıralı D1 turu: sahte D1 sorguları 25 ms'lik dalgalarla teslim eder; aynı dalgaya yetişen sorgular tek tur sayılır. Hesaplı yol ≤ 3.
// 3) Hata davranışı: birden çok okuma düşerse sıralı koddaki gibi SIRADA ilk olanın hatası yanıtı belirler (503 not_ready / 500 server);
//    0018 (gen_month) yoksa öbür okumalar düşse de anonim yola iner.
// 4) kaux12b: aynı turdaki okumalar tek D1 batch'inde (topluOkuyucu): hesaplı yol oturum + 1 batch; batch düşerse deyimler tek tek (1–3 aynen geçer).
// Gerçek D1/ağ yok; D1 yerine node:sqlite (schema.sql + tüm göçler). Yazma yok: uç salt okur (sayaçlar test sonunda değişmez).
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { registerHooks } from "node:module";
import { readFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === "cloudflare:sockets") return { url: "data:text/javascript,export const connect=()=>{throw new Error('ag yok')}", shortCircuit: true };
    if (spec === "cloudflare:email") return { url: "data:text/javascript,export class EmailMessage{}", shortCircuit: true };
    return next(spec, ctx);
  },
});

// kaux12b inceleme: Node'da crypto.subtle.digest iş parçacığında çözülür; yük altında topluOkuyucu'nun setTimeout(0) penceresini kaçırıp
// okumaları iki batch'e bölebiliyordu (test kararsızdı). workerd'daki gibi aynı turda (mikro görevde) çözülen eşdeğer SHA-256 verilir:
// çıktı aynı, yalnız zamanlama belirlenir.
Object.defineProperty(globalThis.crypto.subtle, "digest", {
  configurable: true,
  value: async (alg, veri) => {
    if (alg !== "SHA-256" && alg?.name !== "SHA-256") throw new Error(`test digest: ${alg}`);
    const b = createHash("sha256").update(new Uint8Array(ArrayBuffer.isView(veri) ? veri.buffer.slice(veri.byteOffset, veri.byteOffset + veri.byteLength) : veri)).digest();
    return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  },
});

const { generate, genDay } = await import("./generate.js");

const read = p => readFileSync(new URL(p, import.meta.url), "utf8");
const MIG = readdirSync(new URL("../migrations/", import.meta.url)).filter(f => f.endsWith(".sql")).sort();
const hash = t => createHash("sha256").update(t).digest("hex");
const SALT = "kaux12-tuz";
const anahtar = (day, kind, v) => hash(`${SALT}|${day}|${kind}|${v}`);   // generate.js keyOf ile aynı
const APP = "https://app.socialmediacorner.co", SMC = "app.socialmediacorner.co";
const ANON = "11111111-2222-4333-8444-555555555555";

// Sahte D1: her sorgu (first/all/run/batch) kuyruğa girer; 25 ms'lik dalga dolunca kuyruktaki HER ŞEY birlikte çalışır (tur++).
// Bir sorgu ancak bağımlı olduğu sorgu teslim edildikten sonra sorulabildiğinden sıralı zincir tur sayısını verir.
// hata: [{ re, arg?, mesaj }] → SQL eşleşirse (arg verildiyse bağlanan değerlerden biri de eşleşirse) teslimde Error(mesaj) ile düşer.
function d1(db, { hata = [] } = {}) {
  const say = { tur: 0, sorgu: 0, yazma: 0, batch: 0, batchDeyim: 0 };
  let kuyruk = [], zaman = null;
  const dalga = () => {
    zaman = null;
    const iş = kuyruk; kuyruk = [];
    say.tur++;
    for (const k of iş) {
      try { k.ok(k.fn()); } catch (e) { k.no(e); }
    }
  };
  const eslesen = (sql, args) => hata.find(x => x.re.test(sql) && (!x.arg || args.some(a => x.arg.test(String(a)))));
  const sor = (sql, fn, args = [], h = eslesen(sql, args)) => new Promise((ok, no) => {
    say.sorgu++;
    if (/^\s*(INSERT|UPDATE|DELETE)/i.test(sql)) say.yazma++;
    kuyruk.push({ ok, no, fn: h ? () => { throw new Error(h.mesaj); } : fn });
    if (!zaman) zaman = setTimeout(dalga, 25);  // keyOf (crypto.subtle) iş parçacığında; yük altında da aynı dalgaya yetişsin
  });
  const stmt = (sql, args = []) => ({
    sql, args,
    bind: (...a) => stmt(sql, a),
    all: () => sor(sql, () => ({ results: db.prepare(sql).all(...args).map(r => ({ ...r })), success: true }), args),
    first: () => sor(sql, () => { const r = db.prepare(sql).get(...args); return r ? { ...r } : null; }, args),
    run: () => sor(sql, () => { const i = db.prepare(sql).run(...args); return { success: true, meta: { changes: Number(i.changes) } }; }, args),
  });
  // kaux12b: D1 batch tek işlem; bir deyim düşerse batch bütün olarak o deyimin hatasıyla düşer (hata eşleyicisi deyim başına, kendi bağlanan değerleriyle)
  const batch = list => {
    say.batch++; say.batchDeyim += list.length;
    const h = list.map(s => eslesen(s.sql, s.args)).find(Boolean);
    return sor(list.map(s => s.sql).join(";"), () => list.map(s => ({ results: db.prepare(s.sql).all(...s.args).map(r => ({ ...r })), success: true })), [], h || null);
  };
  return { prepare: sql => stmt(sql), batch, say };
}

// Hesaplar (id sırası): 1 demo, 2 demo bitti, 3 basic, 4 pro, 5 pro + ek hak, 6 enterprise, 7 yönetici (pro), 8 AI Video + Viral açık (pro);
// AI Video + Viral açık ek kollar: 9 pro + ek video hakkı, 10 demo (deneme sürüyor → ay 0, Viral kilitli), 11 enterprise + viral_pro
const HESAP = [
  ["demo", "demo", null, "-2 days"],
  ["demobitti", "demo", null, "2020-01-15 10:00:00"],
  ["basic", "basic", null],
  ["pro", "pro", null],
  ["proek", "pro", null],
  ["ent", "enterprise", '{"linkedin_blog":50,"video_gorsel":20,"seslendirme":12,"viral":3}'],
  ["yonetici", "pro", null],
  ["viral", "pro", null],
  ["avek", "pro", null],
  ["avdemo", "demo", null, "-2 days"],
  ["aventvp", "enterprise", '{"viral":1,"viral_pro":2}'],
];
const TOK = Object.fromEntries(HESAP.map(([ad], i) => [ad, String.fromCharCode(65 + i).repeat(43)]));
const ID = Object.fromEntries(HESAP.map(([ad], i) => [ad, i + 1]));

function freshDb({ atla = [] } = {}) {
  const db = new DatabaseSync(":memory:");
  db.exec(read("../schema.sql"));
  for (const f of MIG) {
    if (atla.some(a => f.startsWith(a))) continue;
    try { db.exec(read(`../migrations/${f}`)); } catch (e) { if (!/duplicate column/.test(e.message)) throw e; }
  }
  for (const [ad, plan, lim, yas] of HESAP) {
    const created = !yas ? "datetime('now', '-40 days')" : yas.startsWith("-") ? `datetime('now', '${yas}')` : `'${yas}'`;
    db.prepare(`INSERT INTO users (site, email, name, role, pass, email_verified, plan, plan_limits, created_at) VALUES (?, ?, 'Ad', 'brand', 'x', 1, ?, ?, ${created})`)
      .run(SMC, `${ad}@ornek.test`, plan, lim);
    db.prepare("INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, datetime('now', '+30 days'))").run(hash(TOK[ad]), ID[ad]);
  }
  const day = genDay(), ay = day.slice(0, 7), now = Date.now();
  const gm = (uid, kind, n) => db.prepare("INSERT INTO gen_month (month, user_id, kind, n) VALUES (?, ?, ?, ?)").run(ay, uid, kind, n);
  const gu = (d, key, kind, n) => db.prepare("INSERT INTO gen_usage (day, key, kind, n) VALUES (?, ?, ?, ?)").run(d, key, kind, n);
  gm(ID.demo, "lb", 2); gm(ID.demo, "vg", 1);
  gm(ID.basic, "lb", 4);
  gu("stock_trial", anahtar("stock_trial", "pt", ID.basic), "pt", 2);
  gm(ID.pro, "lb", 7); gm(ID.pro, "vg", 3);
  gu(day, anahtar(day, "u", ID.pro), "u", 5);
  gu("ses:" + ay, "u:" + ID.pro, "ss", 2);
  gm(ID.proek, "lb", 30); gm(ID.proek, "vg", 12);
  gu("lb_ek", "u:" + ID.proek, "lbe", 10); gu("vg_ek", "u:" + ID.proek, "vge", 4); gu("ses_ek", "u:" + ID.proek, "se", 3);
  gm(ID.ent, "vg", 6);
  gu(day, "all", "all", 30);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (?, 'admin')").run(ID.yonetici);
  gm(ID.yonetici, "vg", 5);
  db.prepare("INSERT INTO llm_ayar (anahtar, deger, updated_at) VALUES ('aivideo_klip', '1', 0)").run();
  const beg = (uid, p) => db.prepare("INSERT INTO aivideo_begeni (user_id, proje_id, created_at) VALUES (?, ?, ?)").run(uid, p, now);
  beg(ID.yonetici, "p1"); beg(ID.yonetici, "p2"); beg(ID.viral, "p3");
  gm(ID.viral, "vg", 2);
  gu(day, anahtar(day, "avp", ID.viral), "avp", 1);
  gu("viral:" + ay, "u:" + ID.viral, "vr", 1);
  const bak = (tur, adet, kalan) => db.prepare("INSERT INTO aivideo_bakiye (user_id, tur, adet, kalan, kaynak, created_at, son_kullanma) VALUES (?, ?, ?, ?, 'elle', ?, ?)")
    .run(ID.viral, tur, adet, kalan, now, now + 30 * 864e5);
  bak("vr", 5, 3); bak("vp", 3, 1);
  gm(ID.avek, "vg", 12); gu("vg_ek", "u:" + ID.avek, "vge", 3);
  gm(ID.avdemo, "vg", 1);
  gu("viral:" + ay, "p:u:" + ID.aventvp, "vp", 1);
  return db;
}

const PLANLAR = {
  basic_aylik_try: "ref-ba-try", basic_yillik_try: "ref-by-try", pro_aylik_try: "ref-pa-try", pro_yillik_try: "ref-py-try",
  viral_aylik_try: "ref-vr-try",
};
const ENV = {
  GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "test", GEN_SALT: SALT, TURNSTILE_SECRET: "t", GEN_PER_DAY: "3", GEN_IP_PER_DAY: "10",
  GEN_DAILY_CAP: "3000", GEN_USER_PER_DAY: "40", PEXELS_API_KEY: "pk", ALLOWED_HOSTS: "socialmediacorner.co,app.socialmediacorner.co",
  AIVIDEO_ENABLED: [ID.viral, ID.avek, ID.avdemo, ID.aventvp].join(","), AIVIDEO_YARATICI: String(ID.viral),
  AIVIDEO_F18: JSON.stringify({ viral: [ID.viral, ID.avek, ID.avdemo, ID.aventvp].join(","), posttan: String(ID.viral), pro: { acik: String(ID.viral) }, kutuphane: "1", editor: "1" }),
  ODEME_ENABLED: "1", IYZICO_API_KEY: "k", IYZICO_SECRET: "s", IYZICO_MERCHANT_ID: "1", IYZICO_PLANLAR: JSON.stringify(PLANLAR),
};

async function quota(who, { db = freshDb(), hata = [], env = {} } = {}) {
  const D = d1(db, { hata });
  const log = [], eski = console.log;
  console.log = (...a) => log.push(a.join(" "));
  try {
    const s = JSON.stringify({ anon: ANON });
    const headers = { "content-type": "application/json", "cf-connecting-ip": "203.0.113.9", "content-length": String(Buffer.byteLength(s)) };
    if (who) headers.authorization = `Bearer ${TOK[who]}`;
    const req = new Request("https://forms.test/gen/quota", { method: "POST", headers, body: s });
    const res = await generate(req, new URL(req.url), { ...ENV, DB: D, ...env }, APP, { waitUntil() {} }, { fetch: () => { throw new Error("ag yok"); } });
    return { status: res.status, metin: await res.text(), say: D.say, log };
  } finally { console.log = eski; }
}
// Saate bağlı alanlar yer tutucuya; anahtar sırası JSON.stringify ile korunur
const ZAMAN = new Set(["reset_at", "trial_ends_at"]);
const sabit = metin => JSON.stringify(JSON.parse(metin), (k, v) => ZAMAN.has(k) && typeof v === "string" ? "<zaman>" : v);

// Paralelleştirmeden önceki kodla (origin/main 61aa69c3) alınan yanıtlar
const SNAP = {
  anonim:
    '{"ok":true,"charged":false,"left":3,"cap":3,"reset_at":"<zaman>","scope":"anon","plan":"anon","stock":false}',
  demo:
    '{"ok":true,"charged":false,"left":2,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"demo","month":{"linkedin_blog":{"used":2,"limit":4},"video_gorsel":{"used":1,"limit":1}},"trial_ends_at":"<zaman>","trial_ended":false,"stock":true,"stock_trial":{"limit":1,"used":0},"seslendirme":{"limit":0,"used":0,"ek":0,"kalan":0,"reset_at":"<zaman>"},"kutuphane":false,"kutuphane_kilit":true,"editor":false,"editor_kilit":true}',
  demobitti:
    '{"ok":true,"charged":false,"left":0,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"demo","month":{"linkedin_blog":{"used":0,"limit":4},"video_gorsel":{"used":0,"limit":1}},"trial_ends_at":"<zaman>","trial_ended":true,"stock":false,"seslendirme":{"limit":0,"used":0,"ek":0,"kalan":0,"reset_at":"<zaman>"},"kutuphane":false,"kutuphane_kilit":true,"editor":false,"editor_kilit":true}',
  basic:
    '{"ok":true,"charged":false,"left":4,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"basic","month":{"linkedin_blog":{"used":4,"limit":8},"video_gorsel":{"used":0,"limit":2}},"stock":false,"stock_trial":{"limit":1,"used":1},"seslendirme":{"limit":1,"used":0,"ek":0,"kalan":1,"reset_at":"<zaman>"},"kutuphane":false,"kutuphane_kilit":true,"editor":false,"editor_kilit":true}',
  pro:
    '{"ok":true,"charged":false,"left":33,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"pro","month":{"linkedin_blog":{"used":7,"limit":40},"video_gorsel":{"used":3,"limit":12}},"stock":true,"seslendirme":{"limit":6,"used":2,"ek":0,"kalan":4,"reset_at":"<zaman>"},"kutuphane":true,"editor":true}',
  proek:
    '{"ok":true,"charged":false,"left":20,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"pro","month":{"linkedin_blog":{"used":30,"limit":40,"ek":10},"video_gorsel":{"used":12,"limit":12,"ek":4}},"stock":true,"seslendirme":{"limit":6,"used":0,"ek":3,"kalan":9,"reset_at":"<zaman>"},"kutuphane":true,"editor":true}',
  ent:
    '{"ok":true,"charged":false,"left":40,"cap":40,"reset_at":"<zaman>","scope":"user","plan":"enterprise","month":{"linkedin_blog":{"used":0,"limit":50},"video_gorsel":{"used":6,"limit":20}},"stock":true,"seslendirme":{"limit":12,"used":0,"ek":0,"kalan":12,"reset_at":"<zaman>"},"kutuphane":true,"editor":true}',
  yonetici:
    '{"ok":true,"charged":false,"left":1000000,"cap":1000000,"reset_at":"<zaman>","scope":"yonetici","plan":"pro","unlimited":true,"yonetici":true,"month":{"linkedin_blog":{"used":0,"limit":null,"ek":0,"sinirsiz":true},"video_gorsel":{"used":5,"limit":null,"ek":0,"sinirsiz":true}},"stock":true,"seslendirme":{"limit":null,"used":0,"ek":0,"kalan":1000000,"sinirsiz":true,"reset_at":"<zaman>"},"aivideo":true,"aivideo_kalan":{"ay":100,"gun":1000000,"sinirsiz":true},"aivideo_kredi":{"birim":5,"standart":5,"yaratici":20,"gelistir":15,"benzer":20,"kalan":500,"yaratici_acik":true,"viral":{"dahil_kalan":1,"paket_kalan":0,"pro_paket_kalan":0,"satin_al":{"paket":["vr_tekli","vr_besli","vp_tekli","vp_uclu"],"ek":true,"para":["try"]},"sinirsiz":true},"klip_acik":true},"begeni_n":2,"aivideo_posttan":true,"aivideo_pro":{"bicim":["ikili_sec","sohbet","burc_izgara","ilk_ne_gordun","test","konu"],"beta":["burc_izgara","ilk_ne_gordun","test"],"yapi":["liste","gun_akisi","hikaye","once_sonra","adim","karsilastirma","mit_gercek","pov","perde_arkasi","beklenti_gercek"],"sure_sn":[15,30,45,60],"tur_max":4,"gunluk":null,"hak":0,"sinirsiz":true},"kutuphane":true,"editor":true}',
  viral:
    '{"ok":true,"charged":false,"left":40,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"pro","month":{"linkedin_blog":{"used":0,"limit":40},"video_gorsel":{"used":2,"limit":12}},"stock":true,"seslendirme":{"limit":6,"used":0,"ek":0,"kalan":6,"reset_at":"<zaman>"},"aivideo":true,"aivideo_kalan":{"ay":10,"gun":5},"aivideo_kredi":{"birim":5,"standart":5,"yaratici":20,"gelistir":15,"benzer":20,"kalan":50,"yaratici_acik":true,"viral":{"dahil_kalan":0,"paket_kalan":3,"pro_paket_kalan":1,"satin_al":{"paket":["vr_tekli","vr_besli","vp_tekli","vp_uclu"],"ek":true,"para":["try"]}}},"begeni_n":1,"aivideo_posttan":true,"aivideo_pro":{"bicim":["ikili_sec","sohbet","burc_izgara","ilk_ne_gordun","test","konu"],"beta":["burc_izgara","ilk_ne_gordun","test"],"yapi":["liste","gun_akisi","hikaye","once_sonra","adim","karsilastirma","mit_gercek","pov","perde_arkasi","beklenti_gercek"],"sure_sn":[15,30,45,60],"tur_max":4,"gunluk":10,"hak":0},"kutuphane":true,"editor":true}',
  avek:
    '{"ok":true,"charged":false,"left":40,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"pro","month":{"linkedin_blog":{"used":0,"limit":40},"video_gorsel":{"used":12,"limit":12,"ek":3}},"stock":true,"seslendirme":{"limit":6,"used":0,"ek":0,"kalan":6,"reset_at":"<zaman>"},"aivideo":true,"aivideo_kalan":{"ay":3,"gun":6},"aivideo_kredi":{"birim":5,"standart":5,"yaratici":20,"kalan":15,"yaratici_acik":false,"viral":{"dahil_kalan":1,"paket_kalan":0,"pro_paket_kalan":0,"satin_al":{"paket":["vr_tekli","vr_besli"],"ek":true,"para":["try"]}}},"kutuphane":true,"editor":true}',
  avdemo:
    '{"ok":true,"charged":false,"left":4,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"demo","month":{"linkedin_blog":{"used":0,"limit":4},"video_gorsel":{"used":1,"limit":1}},"trial_ends_at":"<zaman>","trial_ended":false,"stock":true,"stock_trial":{"limit":1,"used":0},"seslendirme":{"limit":0,"used":0,"ek":0,"kalan":0,"reset_at":"<zaman>"},"aivideo":true,"aivideo_kalan":{"ay":0,"gun":0},"aivideo_kredi":{"birim":5,"standart":5,"yaratici":20,"kalan":0,"yaratici_acik":false,"viral":{"dahil_kalan":0,"paket_kalan":0,"pro_paket_kalan":0,"kilitli":true,"satin_al":{"paket":["vr_tekli","vr_besli"],"ek":false,"para":["try"]}}},"kutuphane":false,"kutuphane_kilit":true,"editor":false,"editor_kilit":true}',
  aventvp:
    '{"ok":true,"charged":false,"left":40,"cap":40,"reset_at":"<zaman>","scope":"plan","plan":"enterprise","month":{"linkedin_blog":{"used":0,"limit":40},"video_gorsel":{"used":0,"limit":12}},"stock":true,"seslendirme":{"limit":6,"used":0,"ek":0,"kalan":6,"reset_at":"<zaman>"},"aivideo":true,"aivideo_kalan":{"ay":12,"gun":20},"aivideo_kredi":{"birim":5,"standart":5,"yaratici":20,"kalan":60,"yaratici_acik":false,"viral":{"dahil_kalan":1,"paket_kalan":0,"pro_paket_kalan":0,"pro_dahil_kalan":1,"satin_al":{"paket":["vr_tekli","vr_besli"],"ek":false,"para":["try"]}}},"kutuphane":true,"editor":true}',
};

for (const who of [null, ...HESAP.map(h => h[0])]) {
  test(`anlık görüntü: ${who || "anonim"} yanıtı bayt bayt aynı (anahtar sırası dahil), yazma yok`, async () => {
    const r = await quota(who);
    assert.equal(r.status, 200);
    assert.equal(r.say.yazma, 0, "uç yazma yapmaz");
    assert.equal(sabit(r.metin), SNAP[who || "anonim"]);
  });
}

// ---- hata davranışı (paralelleştirmeden önceki kodla da yeşil) ----
// Sorgu eşleyicileri: kullanıcı sayacı (counts u+all: bağlanan "all"), ses (gen_usage key + 'ses_ek'), plan (gen_month), Viral sayaç
// (day "viral:YYYY-MM"), Viral paket (aivideo_bakiye), beğeni (aivideo_begeni)
const Q = {
  sayac: { re: /SELECT key, n FROM gen_usage WHERE day = \? AND key IN/, arg: /^all$/ },
  ses: { re: /'ses_ek'\)/ },
  plan: { re: /FROM gen_month/ },
  viralSayac: { re: /SELECT key, n FROM gen_usage WHERE day = \? AND key IN/, arg: /^viral:/ },
  paket: { re: /FROM aivideo_bakiye/ },
  begeni: { re: /FROM aivideo_begeni/ },
};
const H = (q, mesaj) => ({ ...q, mesaj });
const govde = r => JSON.parse(r.metin);

test("hata sırası: sayaç (sırada önce) genel hata + ses 'no such column' birlikte → sayacın hatası: 500 server", async () => {
  const r = await quota("viral", { hata: [H(Q.sayac, "boom-sayac"), H(Q.ses, "no such column: zz")] });
  assert.equal(r.status, 500);
  assert.equal(govde(r).error, "server");
  assert.ok(r.log.some(l => l.includes("gen quota boom-sayac")), r.log.join("|"));
});

test("hata sırası: ses (önce) genel hata + beğeni 'no such column' → 500, ses hatası loglanır", async () => {
  const r = await quota("viral", { hata: [H(Q.ses, "boom-ses"), H(Q.begeni, "no such column: yy")] });
  assert.equal(r.status, 500);
  assert.ok(r.log.some(l => l.includes("gen quota boom-ses")), r.log.join("|"));
});

test("hata sırası: Viral paket 'no such column' (önce) + beğeni genel hata → 503 not_ready", async () => {
  const r = await quota("viral", { hata: [H(Q.paket, "no such column: kalan"), H(Q.begeni, "boom-begeni")] });
  assert.equal(r.status, 503);
  assert.equal(govde(r).error, "not_ready");
  assert.ok(!r.log.some(l => l.includes("boom-begeni")), r.log.join("|"));
});

test("hata sırası: Viral sayaç + Viral paket ikisi de genel hata → sayacın hatası (sırada önce)", async () => {
  const r = await quota("viral", { hata: [H(Q.paket, "boom-paket"), H(Q.viralSayac, "boom-vsayac")] });
  assert.equal(r.status, 500);
  assert.ok(r.log.some(l => l.includes("gen quota boom-vsayac")), r.log.join("|"));
  assert.ok(!r.log.some(l => l.includes("boom-paket")), r.log.join("|"));
});

test("plan sayacı genel hata → 500 (öbür okumalar düşse de plan hatası)", async () => {
  const r = await quota("viral", { hata: [H(Q.plan, "boom-plan"), H(Q.ses, "no such column: q")] });
  assert.equal(r.status, 500);
  assert.ok(r.log.some(l => l.includes("gen quota boom-plan")), r.log.join("|"));
});

test("0018 yok (gen_month 'no such table') → öbür okumalar düşse de anonim yanıt 200", async () => {
  const r = await quota("viral", { hata: [H(Q.plan, "no such table: gen_month"), H(Q.ses, "boom-ses"), H(Q.begeni, "boom-begeni")] });
  assert.equal(r.status, 200);
  assert.equal(sabit(r.metin), SNAP.anonim);
});

test("tablo yok toleransı aynı: ses/paket/beğeni 'no such table' → alan yok / 0, yanıt 200", async () => {
  const r = await quota("viral", { hata: [H(Q.ses, "no such table: gen_usage"), H(Q.paket, "no such table: aivideo_bakiye"), H(Q.begeni, "no such table: aivideo_begeni")] });
  assert.equal(r.status, 200);
  const b = govde(r), s = JSON.parse(SNAP.viral);
  assert.equal(b.seslendirme, undefined);
  assert.equal(b.aivideo_kredi.viral.paket_kalan, 0);
  assert.equal(b.aivideo_kredi.viral.pro_paket_kalan, 0);
  assert.equal(b.begeni_n, 0);
  assert.deepEqual(Object.keys(b), Object.keys(s).filter(k => k !== "seslendirme"));
});

// ---- sıralı D1 turu (ölçüt ≤ 3; paralelleştirmeden önce demo/Basic 5, demo bitti/Pro/Pro + ek/Enterprise 4, AI Video + Viral 9, yönetici 10) ----
// Tam 2 beklenmez: yük altında bir okuma sonraki dalgaya kayabilir; ölçüt ≤ 3 (eski kod 4–10 olduğundan gerileme yine yakalanır).
test("sıralı D1 turu: her hesap türünde ≤ 3 (oturum + tek okuma turu), anonimde 1", async () => {
  const tur = {};
  for (const who of [null, ...HESAP.map(h => h[0])]) {
    const r = await quota(who);
    assert.equal(r.status, 200);
    tur[who || "anonim"] = r.say.tur;
  }
  for (const [k, n] of Object.entries(tur)) assert.ok(n <= 3, `${k}: ${n} tur`);
  assert.equal(tur.anonim, 1);
});

test("sirayla: değerler sırayla; birden çok düşerse zamanca değil SIRADA ilk olanın hatası", async () => {
  const { sirayla } = await import("./generate.js");
  const gec = (ms, v, hata) => new Promise((ok, no) => setTimeout(() => (hata ? no(new Error(v)) : ok(v)), ms));
  assert.deepEqual(await sirayla([gec(5, "a"), gec(1, "b"), null, 3]), ["a", "b", null, 3]);
  await assert.rejects(sirayla([gec(1, "x"), gec(8, "ilk", true), gec(1, "erken", true)]), /^Error: ilk$/);
});

// ---- kaux12b: aynı turdaki okumalar tek D1 batch'inde (topluOkuyucu) ----
// Canlıda kaux12 sonrası üye isteklerinde CPU 4–9 → 8–15 ms görüldü; workerd'da her D1 sorgusu ayrı alt istek (JSON + fetch işi).
// Okumalar artık tek batch: hesaplı yol = oturum + 1 batch. Batch düşerse her deyim tek başına sorulur (hata davranışı yukarıdaki testlerle aynı).
test("kaux12b D1 isteği: hesaplı yolda oturum + tek batch (≤ 3 istek; eskiden yönetici 10, AI Video + Viral 9), anonimde 1", async () => {
  for (const who of [null, ...HESAP.map(h => h[0])]) {
    const r = await quota(who);
    assert.equal(r.status, 200);
    if (!who) { assert.equal(r.say.sorgu, 1); continue; }
    assert.ok(r.say.sorgu <= 3, `${who}: ${r.say.sorgu} D1 isteği`);
    assert.ok(r.say.batch >= 1, `${who}: batch yok`);
  }
  const y = await quota("yonetici");
  assert.ok(y.say.batchDeyim >= 8, `yönetici batch deyimi ${y.say.batchDeyim}`);
});

test("kaux12b batch düşerse her okuma tek başına sorulur: sonuç ve hata sırası aynı (Viral paket 'no such column' önce → 503)", async () => {
  const r = await quota("viral", { hata: [H(Q.paket, "no such column: kalan"), H(Q.begeni, "boom-begeni")] });
  assert.equal(r.status, 503);
  assert.equal(r.say.batch, 1, "önce tek batch denenir");
  assert.ok(r.say.sorgu >= 8, `düşen batch'ten sonra okumalar tek tek: ${r.say.sorgu}`);
  const t = await quota("viral", { hata: [H(Q.begeni, "no such table: aivideo_begeni")] });  // tablo yok toleransı tek tek yolda da aynı
  assert.equal(t.status, 200);
  assert.equal(govde(t).begeni_n, 0);
});

test("kaux12b topluOkuyucu: aynı turdaki all/first tek batch; tek deyim, yazma, raw, first(sütun) batch'siz; batch yoksa db aynen", async () => {
  const { topluOkuyucu } = await import("./generate.js");
  const iz = [];
  const st = (sql, args = []) => ({ sql, args, bind: (...a) => st(sql, a),
    all: async () => { iz.push(["all", sql]); return { results: [{ sql, args }], success: true }; },
    first: async c => { iz.push(["first", sql, c]); return c ? "sutun" : { sql, args }; },
    run: async () => { iz.push(["run", sql]); return { success: true, meta: {} }; },
    raw: async () => { iz.push(["raw", sql]); return [[1]]; } });
  const db = { prepare: sql => st(sql), batch: async l => { iz.push(["batch", l.map(s => s.sql)]); return l.map(s => ({ results: s.sql === "B" ? [] : [{ sql: s.sql, args: s.args }], success: true })); } };
  const t = topluOkuyucu(db);
  const [a, b, c] = await Promise.all([t.prepare("A").bind(1).all(), t.prepare("B").first(), Promise.resolve().then(() => t.prepare("C").bind(2, 3).first())]);
  assert.deepEqual(iz, [["batch", ["A", "B", "C"]]]);
  assert.deepEqual(a.results, [{ sql: "A", args: [1] }]);
  assert.equal(b, null, "boş sonuçta first null");
  assert.deepEqual(c, { sql: "C", args: [2, 3] });
  iz.length = 0;
  assert.deepEqual(await t.prepare("D").first(), { sql: "D", args: [] });
  assert.equal(await t.prepare("E").first("n"), "sutun");
  await t.prepare("UPDATE x").run(); await t.prepare("F").raw();
  assert.deepEqual(iz, [["first", "D", undefined], ["first", "E", "n"], ["run", "UPDATE x"], ["raw", "F"]]);
  const yalin = { prepare: sql => st(sql) };
  assert.equal(topluOkuyucu(yalin), yalin, "batch'siz D1 (eski sahte) aynen");
});

test("kaux12b topluOkuyucu: batch düşer ya da biçimi bozuksa her deyim tek başına; herkes kendi sonucunu/hatasını alır", async () => {
  const { topluOkuyucu } = await import("./generate.js");
  for (const kotu of [async () => { throw new Error("D1_ERROR: no such table: z"); }, async l => l.slice(1).map(() => ({ results: [] })), async () => null]) {
    const iz = [];
    const st = sql => ({ bind: () => st(sql),
      all: async () => { iz.push(sql); if (sql === "Z") throw new Error("no such table: z"); return { results: [{ sql }] }; },
      first: async () => { iz.push(sql); return { sql }; } });
    const t = topluOkuyucu({ prepare: st, batch: kotu });
    const r = await Promise.allSettled([t.prepare("A").all(), t.prepare("Z").all(), t.prepare("C").first()]);
    assert.deepEqual(r.map(x => x.status), ["fulfilled", "rejected", "fulfilled"]);
    assert.deepEqual(r[0].value.results, [{ sql: "A" }]);
    assert.match(r[1].reason.message, /^no such table: z$/);
    assert.deepEqual(r[2].value, { sql: "C" });
    assert.deepEqual(iz.sort(), ["A", "C", "Z"]);
  }
});
