// node --test src/aivideo-pro-arka.test.mjs — vpux35a: Viral Pro yönetmeni kuyrukta (aivideo-pro-arka.js, aivideo-pro.js yonetAc/yonetKos,
// /pro/yonet arka dalı, index.js queue, wrangler.toml kuyruk bağlaması). D1 yerine node:sqlite, sahte kuyruk ve sahte LLM; gerçek ağ/LLM yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshDb, call, d1, sahteFetch, akis, ikili, F18, HATA_YOK, isOku, kullanim, OPUS_MUSD } from "./aivideo-pro-test-ortam.mjs";
// cloudflare:* saplaması test-ortam'da kurulur: worker modülleri ondan sonra (dinamik) yüklenir
const ARKA = await import("./aivideo-pro-arka.js");
const { arkaAcik, proAyar, PRO_KILIT_MS, ARKA_MESAJ_MAX } = await import("./aivideo-pro.js");

const GOVDE = { istem: "Satış ekiplerinin pazartesi sabahı en sık yaptığı 4 hata", bicim: "ikili_sec", dil: "tr", sure_sn: 30 };
const ARKA_F18 = F18({ acik: "", arka: "" });
const read = p => readFileSync(new URL(p, import.meta.url), "utf8");

// Sahte kuyruk bağlaması: gönderilen mesajlar; hata: send fırlatır
function kuyruk({ hata = false } = {}) {
  const mesajlar = [];
  return { mesajlar, send: async m => { if (hata) throw new Error("Queue send failed: daily limit"); mesajlar.push(JSON.parse(JSON.stringify(m))); } };
}
const ENVK = (db, ek = {}) => ({ DB: d1(db), GEN_ENABLED: "1", ACCOUNTS_ENABLED: "1", ANTHROPIC_API_KEY: "k", GEN_SALT: "s", TURNSTILE_SECRET: "t",
  GEN_MODEL: "claude-sonnet-5-5", AIVIDEO_ENABLED: "1", AIVIDEO_F18: ARKA_F18, ...ek });
// LLM isteklerini kaydeden sıralı sahte fetch
function sirali(list, her = null) {
  const ist = [];
  const s = list.map(x => sahteFetch(x));
  return { ist, f: async (u, i) => { ist.push(JSON.parse(i.body)); if (her) await her(ist.length); const n = s.shift(); if (!n) throw new Error("beklenmeyen fetch"); return n.f(u, i); } };
}
const kotu = () => ({ ...ikili(), sema: "yanlis" });
// Deterministik rastgele + sabit saat (iki yolun istemi, is_id'si ve D1 satırları bayt bayt karşılaştırılabilsin)
async function sabit(fn, T0 = Date.UTC(2026, 11, 25, 9, 0, 0)) {
  const rv = crypto.getRandomValues, dn = Date.now;
  let k = 0;
  crypto.getRandomValues = a => { for (let i = 0; i < a.length; i++) a[i] = ((k++ * 2654435761 + 12345) >>> 0) & (a instanceof Uint8Array ? 0xff : 0xffffffff); return a; };
  Date.now = () => T0;
  try { return await fn(); } finally { crypto.getRandomValues = rv; Date.now = dn; }
}
const dok = db => Object.fromEntries(["aivideo_pro_is", "aivideo_pro_rezerv", "llm_usage", "aivideo_pro_iade", "aivideo_pro_adim"]
  .map(t => [t, db.prepare(`SELECT * FROM ${t}`).all().map(r => ({ ...r }))]));
// SQL kaydı tutan D1 sarmalayıcısı
function kayitliD1(db) {
  const ham = d1(db), sql = [];
  const sar = st => ({ ...st, bind: (...a) => sar(st.bind(...a)), run: () => { sql.push(st.sql); return st.run(); }, first: () => { sql.push(st.sql); return st.first(); }, all: () => { sql.push(st.sql); return st.all(); } });
  return { sql, d: { prepare: q => sar(ham.prepare(q)), batch: l => { l.forEach(x => sql.push(x.sql)); return ham.batch(l); } } };
}
const ac = (o = {}) => ({ messages: [], ...o });
function batch(...govdeler) {
  const k = [];
  return { k, b: { queue: ARKA.ARKA_KUYRUK, messages: govdeler.map((body, i) => ({ id: "m" + i, body, attempts: 1, ack: () => k.push(["ack", i]), retry: o => k.push(["retry", i, o?.delaySeconds]) })) } };
}

// ---------------------------------------------------------------- kapı ve sabitler ----------------------------------------------------------------
test("vpux35a kapı: pro.arka '' = yalnız yönetim, '3,7' = liste + yönetim, '1' = herkes; anahtar yok / false / nesne → kapalı", async () => {
  const db = freshDb();
  const c = { env: {}, db: d1(db) };
  const T = async (arka, uid) => arkaAcik(c, arka === undefined ? {} : { arka }, uid);
  assert.equal(await T("", 2), true, "yönetici");
  assert.equal(await T("", 1), false, "üye");
  assert.equal(await T("1, 3", 1), true);
  assert.equal(await T("1, 3", 3), true);
  assert.equal(await T("3", 1), false);
  assert.equal(await T("1", 1), true);
  for (const v of [undefined, false, null, {}, ["1"]]) { assert.equal(await T(v, 2), false, String(v)); }
  // canlı wrangler biçimi: pro yalnız arka ⇒ Pro kapısı bugünkü gibi yalnız yönetim (acik yok), arka yalnız yönetimde
  assert.deepEqual(proAyar({ AIVIDEO_F18: ARKA_F18 }), { acik: "", arka: "" });
  const W = read("../wrangler.toml");
  const m = W.match(/^AIVIDEO_F18\s*=\s*'([^']*)'/m);
  const f18 = JSON.parse(m[1]);
  // inceleme 5: ilk yayında arka kapalı (false); 25.12 canlı dene geçti (40 sorgu 6 ms CPU) → "" (yalnız yönetim)
  // vpux32c: pro.arastir "" (araştırma adımı yalnız yönetimde, ilk yayın); öteki anahtarlar aynı
  assert.deepEqual(f18.pro, { arka: "", arastir: "" });
  assert.equal(f18.viral, "", "Viral bayrağı korunur");
  assert.equal(String(proAyar({ AIVIDEO_F18: m[1] }).acik ?? ""), "", "Pro yine yalnız yönetim");
  assert.equal(proAyar({ AIVIDEO_F18: m[1] }).arka, "");
});

test("vpux35a wrangler: kuyruk smc-avpro üretici AVPRO_Q + tüketici (batch 1, timeout 1, retries 3, concurrency 4); index.js queue → proArkaKuyruk", async () => {
  const W = read("../wrangler.toml");
  assert.match(W, /\[\[queues\.producers\]\]\nqueue = "smc-avpro"\nbinding = "AVPRO_Q"\n/);
  assert.match(W, /\[\[queues\.consumers\]\]\nqueue = "smc-avpro"\nmax_batch_size = 1\nmax_batch_timeout = 1\nmax_retries = 3\nmax_concurrency = 4\n/);
  assert.equal((W.match(/^crons = /gm) || []).length, 1);
  assert.match(W, /^crons = \["17 \* \* \* \*", "\*\/5 \* \* \* \*"\]$/m, "Plan B tetiği yok: cron'lar aynen");
  const I = read("./index.js");
  assert.ok(I.includes('import { proArkaKuyruk } from "./aivideo-pro-arka.js";'));
  assert.match(I, /async queue\(batch, env, ctx\) \{\n\s+await proArkaKuyruk\(batch, env, ctx\);\n\s+\},/);
  assert.equal(ARKA.ARKA_KUYRUK, "smc-avpro");
  assert.equal(ARKA.ARKA_TEKRAR_SN * 1000 > PRO_KILIT_MS, true, "yeniden deneme adım kilidinden sonra");
  assert.equal(ARKA.ARKA_TEKRAR_SN, 310);
  const { default: W2 } = await import("./index.js");
  assert.equal(typeof W2.queue, "function");
  const { k, b } = batch({ adim: "yok" });
  await W2.queue(b, ENVK(freshDb()), {});
  assert.deepEqual(k, [["ack", 0]], "bilinmeyen adım onaylanır (yeniden denenmez)");
});

// ---------------------------------------------------------------- bayt bayt eski yol ----------------------------------------------------------------
test("vpux35a eski yol: bayrak kapalı / bağlama yok / arka gönderilmedi / üye (yönetim değil) → /pro/yonet yanıtı, istem ve D1 bayt bayt aynı; kuyruğa mesaj yok", async () => {
  const kos = (body, env) => sabit(async () => {
    const db = freshDb(), s = sirali([akis()]);
    const r = await call(db, body, { f: s.f, path: "/gen/aivideo/pro/yonet", ham: true, who: env.who || "B", env: env.env });
    return { r, llm: s.ist, d1: dok(db) };
  });
  const q = kuyruk();
  const taban = await kos(GOVDE, { env: {} });
  assert.equal(taban.r.status, 200);
  const varyant = [
    ["arka yok", GOVDE, { env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } }],
    ["bağlama yok", { ...GOVDE, arka: 1 }, { env: { AIVIDEO_F18: ARKA_F18 } }],
    ["bayrak yok", { ...GOVDE, arka: 1 }, { env: { AVPRO_Q: q } }],
    ["bayrak false", { ...GOVDE, arka: 1 }, { env: { AVPRO_Q: q, AIVIDEO_F18: F18({ acik: "", arka: false }) } }],
    ["arka true (1 değil)", { ...GOVDE, arka: true }, { env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } }],
  ];
  for (const [ad, body, env] of varyant) {
    const v = await kos(body, env);
    assert.equal(v.r.metin, taban.r.metin, ad + " yanıt");
    assert.deepEqual(v.llm, taban.llm, ad + " istem");
    assert.deepEqual(v.d1, taban.d1, ad + " D1");
  }
  // üye: Pro herkese açık (acik "1") ama arka yalnız yönetimde → eski yol (aynı istek A ile iki ortamda)
  const uye = await kos({ ...GOVDE, arka: 1 }, { who: "A", env: { AVPRO_Q: q, AIVIDEO_F18: F18({ acik: "1", arka: "" }) } });
  const uyeTaban = await kos(GOVDE, { who: "A", env: { AIVIDEO_F18: F18({ acik: "1" }) } });
  assert.equal(uye.r.metin, uyeTaban.r.metin);
  assert.deepEqual(uye.d1, uyeTaban.d1);
  // NDJSON de aynı
  const nd = await kos({ ...GOVDE, akis: true }, { env: {} });
  const nd2 = await kos({ ...GOVDE, akis: true, arka: 1 }, { env: { AIVIDEO_F18: ARKA_F18 } });
  assert.equal(nd2.r.metin, nd.r.metin);
  assert.deepEqual(nd2.d1, nd.d1);
  assert.equal(q.mesajlar.length, 0);
});

// ---------------------------------------------------------------- kuyruk yolu ----------------------------------------------------------------
test("vpux35a kuyruk: arka:1 + bağlama + bayrak → 202 { is_id, kuyrukta } (LLM yok, iş 'yonetmen', rezerv açık); mesajda kullanıcı metni yok; tüketici yönetmeni yürütür → 'sahne'", async () => {
  const db = freshDb(), q = kuyruk();
  const r = await call(db, { ...GOVDE, akis: true, arka: 1 }, { path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q }, f: HATA_YOK });
  assert.equal(r.status, 202);
  assert.deepEqual(Object.keys(r.body).sort(), ["charged", "is_id", "kuyrukta", "ok"]);
  assert.equal(r.body.kuyrukta, true);
  const isId = r.body.is_id;
  let is = isOku(db, isId);
  assert.equal(is.durum, "yonetmen");
  assert.equal(is.proje, null);
  assert.equal(is.arka, 0);
  const rez = db.prepare("SELECT * FROM aivideo_pro_rezerv").all();
  assert.equal(rez.length, 1);
  assert.equal(rez[0].bitti, 0);
  assert.equal(q.mesajlar.length, 1);
  const m = q.mesajlar[0];
  assert.deepEqual(m, { v: 1, adim: "yonet", is_id: isId, rez: { id: rez[0].id, musd: rez[0].musd } });
  assert.ok(!JSON.stringify(m).includes("Satış"), "istem mesaja girmez");
  // tüketici
  const s = sirali([akis()]);
  const t = await ARKA.proArkaAdim(ENVK(db), m, { fetch: s.f });
  assert.deepEqual(t, { sonuc: "tamam", durum: 200 });
  assert.equal(s.ist.length, 1);
  is = isOku(db, isId);
  assert.equal(is.durum, "sahne");
  assert.equal(JSON.parse(is.proje).tohum, is.tohum, "tohum sunucunun (kayıtlı)");
  assert.equal(is.usd, OPUS_MUSD);
  assert.equal(is.arka, 1, "teşhis sayacı");
  const z = db.prepare("SELECT * FROM aivideo_pro_rezerv WHERE id = ?").get(rez[0].id);
  assert.equal(z.bitti, 1);
  assert.equal(z.musd, 0);
  assert.equal(kullanim(db, "avpro_yonet").length, 1);
  const ad = db.prepare("SELECT * FROM aivideo_pro_adim WHERE is_id = ?").all(isId);
  assert.equal(ad.length, 1);
  assert.equal(ad[0].adim, "yonet");
  assert.equal(ad[0].tur_no, 0);
  assert.deepEqual(JSON.parse(ad[0].sonuc), { durum: 200 });
  // /pro/is sonucu istemcinin göreceği gibi
  const g = await call(db, { is_id: isId }, { env: { AIVIDEO_F18: ARKA_F18 } });
  assert.equal(g.body.durum, "sahne");
  assert.equal(g.body.sahneler.length, 6);
});

test("vpux35a kuyruk: tüketicinin istemi HTTP yolunun istemiyle bayt bayt aynı (girdi + kayıtlı tohum + izinli liste); revize ve marka sesi dahil", async () => {
  const ornekler = [
    ["oto", { ...GOVDE, bicim: "oto" }, null],
    ["elle", GOVDE, null],
    ["marka", { ...GOVDE, bicim: "oto", marka_sesi: true }, db => db.exec(`INSERT INTO brand_voice (user_id, site, tones, banned) VALUES (2, 'app.socialmediacorner.co', '["samimi","net"]', '["ucuz"]')`)],
    ["revize", null, db => db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, usd, olusturma, girdi, tohum, proje, deneme_hak) VALUES (?, 2, 'bitti', 0, 1, ?, 5, ?, 0)`)
      .run("d".repeat(32), JSON.stringify({ ...GOVDE, kabuk: "kp1?v=2" }), JSON.stringify(ikili()))],
  ];
  for (const [ad, govde, kur] of ornekler) {
    const body = govde || { revize: "d".repeat(32), not: "Kancayı güçlendir lütfen" };
    const http = await sabit(async () => {
      const db = freshDb(); if (kur) kur(db);
      const s = sirali([akis()]);
      await call(db, body, { f: s.f, path: "/gen/aivideo/pro/yonet" });
      return { llm: s.ist, d1: dok(db) };
    });
    const arka = await sabit(async () => {
      const db = freshDb(); if (kur) kur(db);
      const q = kuyruk();
      const r = await call(db, { ...body, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
      assert.equal(r.body.kuyrukta, true, ad);
      const s = sirali([akis()]);
      await ARKA.proArkaAdim(ENVK(db), q.mesajlar[0], { fetch: s.f });
      return { llm: s.ist, d1: dok(db) };
    });
    assert.deepEqual(arka.llm, http.llm, ad + " istem");
    assert.ok(arka.llm.length >= 1, ad);
    if (ad === "marka") assert.ok(JSON.stringify(arka.llm).includes("marka_sesi"), "marka sesi bloğu tüketicide de");
    if (ad === "revize") assert.ok(JSON.stringify(arka.llm).includes("Kancayı güçlendir") && JSON.stringify(arka.llm).includes("1–4 arası bir kutu seç"), "revize notu + önceki proje tüketicide de");
    // iş satırı ve ölçüm aynı; fark yalnız teşhis sayacı (arka) ve adım kaydı
    const isH = http.d1.aivideo_pro_is.map(x => ({ ...x, arka: 0 })), isA = arka.d1.aivideo_pro_is.map(x => ({ ...x, arka: 0 }));
    assert.deepEqual(isA, isH, ad + " iş");
    assert.deepEqual(arka.d1.llm_usage, http.d1.llm_usage, ad + " ölçüm");
    assert.deepEqual(arka.d1.aivideo_pro_rezerv, http.d1.aivideo_pro_rezerv, ad + " rezerv");
  }
});

test("vpux35a kuyruk: tüketicide maliyet kapıları aynı sırayla (rezerv al → ölçüm → onarım rezervi → kapanış); fark yalnız kilit yenileme", async () => {
  const sira = sql => sql.filter(x => /aivideo_pro_rezerv|llm_usage/.test(x) && !/^SELECT COALESCE\(\(SELECT SUM/.test(x))
    .map(x => x.replace(/\s+/g, " ").slice(0, 70));
  const http = await sabit(async () => {
    const db = freshDb(), k = kayitliD1(db), s = sirali([akis(kotu()), akis()]);
    await call(db, GOVDE, { f: s.f, path: "/gen/aivideo/pro/yonet", env: { DB: k.d } });
    return sira(k.sql);
  });
  const arka = await sabit(async () => {
    const db = freshDb(), k = kayitliD1(db), q = kuyruk();
    await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { DB: k.d, AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
    const s = sirali([akis(kotu()), akis()]);
    await ARKA.proArkaAdim(ENVK(db, { DB: k.d }), q.mesajlar[0], { fetch: s.f });
    return sira(k.sql);
  });
  const kilit = arka.filter(x => x.startsWith("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ? AND user_id = ?"));
  assert.equal(kilit.length, 1, "kilit bir kez yenilenir");
  assert.deepEqual(arka.filter(x => !kilit.includes(x)), http);
  assert.ok(http.some(x => x.startsWith("INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti, adim)")), "onarım rezervi (REZ_ADIM) iki yolda da");
});

test("vpux35a çift teslim: aynı mesaj ikinci kez → LLM 0 (iş artık 'yonetmen' değil); eşzamanlı ikinci teslim → 310 sn sonra yeniden (LLM yine 1)", async () => {
  const db = freshDb(), q = kuyruk();
  await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  const m = q.mesajlar[0];
  let ikinci;
  const s = sirali([akis()], async () => { ikinci = await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK }); });
  const bir = await ARKA.proArkaAdim(ENVK(db), m, { fetch: s.f });
  assert.equal(bir.sonuc, "tamam");
  assert.deepEqual(ikinci, { tekrar: 310 }, "çağrı sürerken ikinci teslim yeniden denenir");
  const uc = await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK });
  assert.deepEqual(uc, { sonuc: "atla", neden: "durum" });
  assert.equal(s.ist.length, 1, "toplam LLM çağrısı 1");
  assert.equal(isOku(db, m.is_id).arka, 1, "sayaç yalnız sahiplikte");
  // kuyruk sarmalayıcısı: tekrar → retry(310), öteki → ack
  const { k, b } = batch(m, { adim: "yonet", is_id: "x" });
  await ARKA.proArkaKuyruk(b, ENVK(db), {}, { fetch: HATA_YOK });
  assert.deepEqual(k, [["ack", 0], ["ack", 1]]);
});

test("vpux35a bayat kilit: önceki teslim yarıda öldü (adım kilidi > 300 sn, rezerv açık) → devralınır, LLM 1; ölü çağrının tahmini gün boyu sayılır (ek rezerv adim=1); taze kilitte 310 sn", async () => {
  const db = freshDb(), q = kuyruk();
  const T0 = Date.now();
  await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  const m = q.mesajlar[0];
  // ölü teslim: adım satırı sonuçsuz, rezerv açık (bas eski)
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'yonet', NULL, 0, ?)").run(m.is_id, T0);
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK, now: T0 + 299000 }), { tekrar: 310 }, "taze kilit");
  // adım kilidi bayat ama rezerv kilidi tazeyse (eski teslim onarım turunda) yine bekler
  db.prepare("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ?").run(T0 + 200000, m.rez.id);
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK, now: T0 + 310000 }), { tekrar: 310 }, "rezerv kilidi taze");
  db.prepare("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ?").run(T0, m.rez.id);
  db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ?").run(T0, m.is_id);
  const s = sirali([akis()]);
  const r = await ARKA.proArkaAdim(ENVK(db), m, { fetch: s.f, now: T0 + 310000 });
  assert.equal(r.sonuc, "tamam");
  assert.equal(s.ist.length, 1);
  assert.equal(isOku(db, m.is_id).durum, "sahne");
  const rz = db.prepare("SELECT adim, bitti, musd FROM aivideo_pro_rezerv ORDER BY id").all().map(x => ({ ...x }));
  // inceleme 4: ek pay kilitten önce alınır; eski sahip tazeyken (ikinci teslim) alınan ek pay 0 ile kapandı (havuzda yer tutmaz)
  assert.deepEqual(rz, [{ adim: 0, bitti: 1, musd: 0 }, { adim: 1, bitti: 1, musd: 0 }, { adim: 1, bitti: 1, musd: m.rez.musd }]);
});

test("vpux35a kilit tutulamıyor: rezerv kapanmış (beklenmedik hata sonrası) → LLM yok; bayat yol işi zaman arızası + iade ile tek kez kapatır; başka işin taze kilidi varken kapatmaz", async () => {
  const db = freshDb(), q = kuyruk();
  const T0 = Date.now();
  await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  const m = q.mesajlar[0];
  db.prepare("UPDATE aivideo_pro_rezerv SET bitti = 1 WHERE id = ?").run(m.rez.id);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'yonet', NULL, 0, ?)").run(m.is_id, T0);
  const r = await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK, now: T0 + 310000 });
  assert.deepEqual(r, { sonuc: "atla", neden: "kilit" });
  const is = isOku(db, m.is_id);
  assert.equal(is.durum, "ariza");
  assert.equal(is.ariza, "zaman");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 1);
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK, now: T0 + 320000 }), { sonuc: "atla", neden: "durum" });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 1, "iade tek kez");
  // başka işin taze kilidi: ilk teslimde kilit yok, iş açık kalır (sonra /pro/is kapatır)
  const db2 = freshDb(), q2 = kuyruk();
  await call(db2, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q2 } });
  const m2 = q2.mesajlar[0];
  db2.prepare("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ?").run(T0 - 400000, m2.rez.id);
  db2.prepare("INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti) VALUES (2, '2026-12-25', ?, 5, 0)").run(T0);
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db2), m2, { fetch: HATA_YOK, now: T0 + 1000 }), { sonuc: "atla", neden: "kilit" });
  assert.equal(isOku(db2, m2.is_id).durum, "yonetmen");
});

test("vpux35a tüketici kapı ve arıza: Pro kapandıysa LLM yok (atla kapi); LLM 500 → iş 'ariza' + iade, rezerv kapanır (HTTP ile aynı); devralmada havuz doluysa LLM yok", async () => {
  const db = freshDb(), q = kuyruk();
  await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  const m = q.mesajlar[0];
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db, { AIVIDEO_F18: F18(false) }), m, { fetch: HATA_YOK }), { sonuc: "atla", neden: "kapi" });
  // üyenin işi: AI Video bayrağı kapandıysa (bayrakAcik) yine LLM yok
  db.prepare("UPDATE aivideo_pro_is SET kullanici = 1 WHERE is_id = ?").run(m.is_id);
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db, { AIVIDEO_ENABLED: "", AIVIDEO_F18: F18({ acik: "1", arka: "1" }) }), m, { fetch: HATA_YOK }), { sonuc: "atla", neden: "kapi" });
  db.prepare("UPDATE aivideo_pro_is SET kullanici = 2 WHERE is_id = ?").run(m.is_id);
  // inceleme 4: hiç teslim başlamadan çıkıldı → açık rezerv 0 ile kapandı (kilit ve havuz payı boşa tutulmaz); adım satırı yok
  assert.deepEqual({ ...db.prepare("SELECT bitti, musd FROM aivideo_pro_rezerv WHERE id = ?").get(m.rez.id) }, { bitti: 1, musd: 0 });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_adim").get().n, 0);
  // sürdürmek için rezerv yeniden açılır (Pro yeniden açıldı senaryosu)
  db.prepare("UPDATE aivideo_pro_rezerv SET bitti = 0, musd = ? WHERE id = ?").run(m.rez.musd, m.rez.id);
  const s = sirali([{ status: 500 }]);
  const r = await ARKA.proArkaAdim(ENVK(db), m, { fetch: s.f });
  assert.equal(r.durum, 503);
  const is = isOku(db, m.is_id);
  assert.equal(is.durum, "ariza");
  assert.equal(is.ariza, "llm_busy", "HTTP yolundaki eşlemeyle aynı (LLM_HATA)");
  assert.equal(db.prepare("SELECT bitti FROM aivideo_pro_rezerv WHERE id = ?").get(m.rez.id).bitti, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 1);
  // devralma + havuz dolu
  const db2 = freshDb(), q2 = kuyruk(), T0 = Date.now();
  await call(db2, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q2 } });
  const m2 = q2.mesajlar[0];
  db2.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'yonet', NULL, 0, ?)").run(m2.is_id, T0 - 400000);
  db2.prepare("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ?").run(T0 - 400000, m2.rez.id);
  const r2 = await ARKA.proArkaAdim(ENVK(db2, { AIVIDEO_F18: F18({ acik: "", arka: "", havuz: 0.0001 }) }), m2, { fetch: HATA_YOK });
  assert.deepEqual(r2, { sonuc: "atla", neden: "tavan" });
});

test("vpux35a send hatası / büyük mesaj → aynı istekte bugünkü yol (akis: NDJSON son satırı, değilse JSON); iş tek, rezerv tek", async () => {
  const db = freshDb();
  const s = sirali([akis()]);
  const r = await call(db, { ...GOVDE, akis: true, arka: 1 }, { f: s.f, path: "/gen/aivideo/pro/yonet", ham: true, env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: kuyruk({ hata: true }) } });
  assert.equal(r.status, 200);
  assert.match(r.type, /ndjson/);
  const son = r.metin.trim().split("\n").map(x => JSON.parse(x)).at(-1);
  assert.equal(son.t, "son");
  assert.equal(son.ok, true);
  assert.equal(isOku(db, son.is_id).durum, "sahne");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_is").get().n, 1);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_rezerv").get().n, 1);
  const db2 = freshDb();
  const r2 = await call(db2, { ...GOVDE, arka: 1 }, { f: sirali([akis()]).f, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: kuyruk({ hata: true }) } });
  assert.equal(r2.status, 200);
  assert.equal(r2.body.proje.bicim, "ikili_sec");
  // rezerv reddi kuyruk dalında da JSON (meşgul)
  const db3 = freshDb();
  db3.prepare("INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti) VALUES (2, '2026-12-25', ?, 5, 0)").run(Date.now());
  const q3 = kuyruk();
  const r3 = await call(db3, { ...GOVDE, arka: 1, akis: true }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q3 } });
  assert.equal(r3.status, 429);
  assert.equal(r3.body.error, "pro_mesgul");
  assert.equal(q3.mesajlar.length, 0);
  // büyük mesaj sınırı (kaynak hataları): sınır üstü gönderilmez
  const buyuk = Array.from({ length: 3000 }, (_, i) => ({ yol: "sahneler." + i + ".metinler.0.metin", kod: "uzun", max: 60, n: 99 }));
  const q4 = kuyruk();
  assert.equal(await (await import("./aivideo-pro.js")).arkaGonder({ AVPRO_Q: q4 }, { isId: "a".repeat(32), rez: { id: 1, musd: 1 } }, buyuk), false);
  assert.ok(JSON.stringify(buyuk).length > ARKA_MESAJ_MAX);
  assert.equal(q4.mesajlar.length, 0);
});

test("vpux35a denetim taslağının ücretsiz tekrarı kuyrukta: kaynak hataları mesajla gider (yalnız kod/yol), istem HTTP ile aynı; deneme hakkı HTTP'de düşer", async () => {
  const kur = db => db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, usd, olusturma, girdi, tohum, proje, deneme_hak, taslak_neden) VALUES (?, 2, 'taslak', 0, 1, ?, 5, ?, 1, 'denetim')`)
    .run("c".repeat(32), JSON.stringify({ ...GOVDE, bicim: "oto", oto_izinli: ["konu", "sohbet"], kabuk: "kp1?v=2" }), JSON.stringify(kotu()));
  const http = await sabit(async () => { const db = freshDb(); kur(db); const s = sirali([akis()]); await call(db, { tekrar: "c".repeat(32) }, { f: s.f, path: "/gen/aivideo/pro/yonet" }); return s.ist; });
  const db = freshDb(); kur(db);
  const q = kuyruk();
  const arka = await sabit(async () => {
    await call(db, { tekrar: "c".repeat(32), arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
    assert.equal(isOku(db, "c".repeat(32)).deneme_hak, 2, "hak HTTP'de düştü");
    const s = sirali([akis()]);
    await ARKA.proArkaAdim(ENVK(db), q.mesajlar[0], { fetch: s.f });
    return s.ist;
  });
  assert.ok(Array.isArray(q.mesajlar[0].onarim) && q.mesajlar[0].onarim.length > 0);
  assert.ok(q.mesajlar[0].onarim.every(h => Object.keys(h).every(k => ["yol", "kod", "max", "n", "beklenen", "izin"].includes(k))), "yalnız kod/yol/sayı");
  assert.deepEqual(arka, http);
});

test("vpux35a dene: LLM'siz canlı ölçüm — en çok 40 okuma, yazım yok, bekleme sınırlı; Pro kapalıysa atlanır; sonuç günlükte", async () => {
  const db = freshDb();
  const k = kayitliD1(db);
  const once = dok(db);
  const loglar = [], cl = console.log;
  console.log = (...a) => loglar.push(a.join(" "));
  let r;
  try { r = await ARKA.proArkaAdim(ENVK(db, { DB: k.d }), { adim: "dene", sorgu: 99, bekle_ms: 5, etiket: "canli-1" }, { fetch: HATA_YOK }); }
  finally { console.log = cl; }
  assert.equal(r.sonuc, "tamam");
  assert.equal(r.dene.sorgu, 40);
  assert.equal(r.dene.bekle_ms, 5);
  assert.ok(r.dene.duvar_ms >= 5);
  assert.equal(k.sql.length, 40);
  assert.ok(k.sql.every(x => x.startsWith("SELECT ")), "yalnız okuma");
  assert.deepEqual(dok(db), once);
  assert.ok(loglar.some(x => x.startsWith("avpro arka dene {") && x.includes('"etiket":"canli-1"')));
  const r2 = await ARKA.proArkaAdim(ENVK(db), { adim: "dene", sorgu: -3, bekle_ms: "x" }, { fetch: HATA_YOK });
  assert.equal(r2.dene.sorgu, 0);
  assert.equal(r2.dene.bekle_ms, 0);
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db, { AIVIDEO_F18: F18(false) }), { adim: "dene" }), { sonuc: "atla", neden: "kapi" });
  assert.equal(ARKA.DENE_BEKLE_MAX, 600000);
  assert.equal(ARKA.DENE_SORGU_MAX, 40);
});

test("vpux35a kuyruk sarmalayıcısı: beklenmedik hata → retry 310 (adım kilidi o zaman devralınır); bozuk mesaj ack", async () => {
  const db = freshDb();
  const bozukEnv = { ...ENVK(db), DB: { prepare: () => { throw new Error("D1 düştü"); }, batch: async () => { throw new Error("D1"); } } };
  const { k, b } = batch({ v: 1, adim: "yonet", is_id: "a".repeat(32), rez: { id: 1, musd: 1 } }, "bozuk", null, { adim: "yonet", is_id: "zz" });
  await ARKA.proArkaKuyruk(b, bozukEnv, {});
  assert.deepEqual(k, [["retry", 0, 310], ["ack", 1], ["ack", 2], ["ack", 3]]);
});

// ---------------------------------------------------------------- inceleme 3 ve 4 ----------------------------------------------------------------
test("vpux35a inceleme 3: send hata verdi ama mesaj kuyruğa girdi → tek yönetmen çağrısı: tüketici önce aldıysa HTTP 202 kuyrukta (LLM 0); HTTP önce aldıysa tüketici sürüyor görür, sonra bırakır", async () => {
  // (a) tüketici send sırasında koşar (mesaj girdi), send yine de fırlatır
  const db = freshDb(), s = sirali([akis()]);
  const q = { mesajlar: [], send: async m => { q.mesajlar.push(m); await ARKA.proArkaAdim(ENVK(db), JSON.parse(JSON.stringify(m)), { fetch: s.f }); throw new Error("Queue send timed out"); } };
  const r = await call(db, { ...GOVDE, akis: true, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  assert.equal(r.status, 202);
  assert.equal(r.body.kuyrukta, true);
  assert.equal(s.ist.length, 1, "yalnız tüketici çağırdı");
  assert.equal(isOku(db, r.body.is_id).durum, "sahne");
  assert.equal(kullanim(db, "avpro_yonet").length, 1, "tek ölçüm (tek ücret)");
  // (b) mesaj girdi, tüketici HTTP yedeği LLM'deyken gelir
  const db2 = freshDb(), q2 = { mesajlar: [], send: async m => { q2.mesajlar.push(JSON.parse(JSON.stringify(m))); throw new Error("Queue send timed out"); } };
  let ara;
  const s2 = sirali([akis()], async () => { ara = await ARKA.proArkaAdim(ENVK(db2), q2.mesajlar[0], { fetch: HATA_YOK }); });
  const r2 = await call(db2, { ...GOVDE, arka: 1 }, { f: s2.f, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q2 } });
  assert.equal(r2.status, 200);
  assert.equal(r2.body.proje.bicim, "ikili_sec");
  assert.deepEqual(ara, { tekrar: 310 }, "HTTP sürerken tüketici yeniden dener");
  const ad = db2.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = 0 AND adim = 'yonet'").get(r2.body.is_id);
  assert.deepEqual(JSON.parse(ad.sonuc), { durum: 200 }, "HTTP yedeği sonucu yazdı");
  assert.deepEqual(await ARKA.proArkaAdim(ENVK(db2), q2.mesajlar[0], { fetch: HATA_YOK }), { sonuc: "atla", neden: "durum" });
  assert.equal(s2.ist.length, 1, "toplam LLM 1");
  assert.equal(kullanim(db2, "avpro_yonet").length, 1);
});

test("vpux35a inceleme 4: LLM'siz erken çıkışta açık rezerv kapanır — girdi bozuk (0), iş kuyrukta beklerken bayat kapandı (0), kapanmış rezervin ölçüsü ezilmez; devralmada havuz dolu → ana rezervin kilidi tazelenmez", async () => {
  const yeni = async () => { const db = freshDb(), q = kuyruk(); await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } }); return { db, m: q.mesajlar[0] }; };
  const rez = (db, id) => ({ ...db.prepare("SELECT bitti, musd, bas FROM aivideo_pro_rezerv WHERE id = ?").get(id) });
  // girdi bozuk
  { const { db, m } = await yeni();
    db.prepare("UPDATE aivideo_pro_is SET girdi = '{' WHERE is_id = ?").run(m.is_id);
    assert.deepEqual(await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK }), { sonuc: "atla", neden: "girdi" });
    assert.equal(rez(db, m.rez.id).bitti, 1); assert.equal(rez(db, m.rez.id).musd, 0);
    // kilit serbest: aynı kullanıcı yeni Pro video başlatabilir (pro_mesgul yok)
    const r = await call(db, { ...GOVDE, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: kuyruk() } });
    assert.equal(r.status, 202); }
  // iş kuyrukta beklerken bayat yoldan kapandı (hiç teslim başlamadı)
  { const { db, m } = await yeni();
    db.prepare("UPDATE aivideo_pro_is SET durum = 'ariza', ariza = 'zaman' WHERE is_id = ?").run(m.is_id);
    assert.deepEqual(await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK }), { sonuc: "atla", neden: "durum" });
    assert.deepEqual([rez(db, m.rez.id).bitti, rez(db, m.rez.id).musd], [1, 0]); }
  // kapanmış rezerv (yonetKos ölçtü): ikinci teslim ölçüyü ezmez
  { const { db, m } = await yeni();
    await ARKA.proArkaAdim(ENVK(db), m, { fetch: sirali([akis()]).f });
    db.prepare("UPDATE aivideo_pro_rezerv SET musd = 77 WHERE id = ?").run(m.rez.id);
    assert.deepEqual(await ARKA.proArkaAdim(ENVK(db), m, { fetch: HATA_YOK }), { sonuc: "atla", neden: "durum" });
    assert.equal(rez(db, m.rez.id).musd, 77); }
  // devralma + havuz dolu: ana rezervin bas'ı eski kalır (kilit bayat, iş hemen bayat yoldan kapanabilir), tahmini sayılır
  { const { db, m } = await yeni(), T0 = Date.now();
    db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'yonet', NULL, 0, ?)").run(m.is_id, T0 - 400000);
    db.prepare("UPDATE aivideo_pro_rezerv SET bas = ? WHERE id = ?").run(T0 - 400000, m.rez.id);
    db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(T0 - 400000, m.is_id);
    assert.deepEqual(await ARKA.proArkaAdim(ENVK(db, { AIVIDEO_F18: F18({ acik: "", arka: "", havuz: 0.0001 }) }), m, { fetch: HATA_YOK, now: T0 }), { sonuc: "atla", neden: "tavan" });
    assert.deepEqual(rez(db, m.rez.id), { bitti: 0, musd: m.rez.musd, bas: T0 - 400000 });
    const g = await call(db, { is_id: m.is_id }, { env: { AIVIDEO_F18: ARKA_F18 } });
    assert.equal(g.body.durum, "ariza", "bayat yol hemen kapatır (zaman + iade)"); }
});

test("vpux32b kuyruk: kanca adayları HTTP'de (yonetAc) bir kez üretilir, girdi.kanca_aday'dan okunur — tüketicinin kanca satırı HTTP ile aynı; mesajda aday yok; avp5 öncesi iş satırsız; bozuk liste süzülür", async () => {
  const kancaSatir = b => (JSON.stringify(b.messages).match(/- kanca_aday: ([a-z_, ]+) \(/) || [])[1] || null;
  const db = freshDb();
  const q = kuyruk();
  const govde = { ...GOVDE, bicim: "oto", istem: "day trader'ın gününü değiştirecek şeyler" };
  const r = await call(db, { ...govde, arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  assert.equal(r.body.kuyrukta, true);
  const g = JSON.parse(db.prepare("SELECT girdi FROM aivideo_pro_is").get().girdi);
  assert.equal(g.kanca_aday.length, 3, "aday listesi kuyruğa girmeden saklı");
  assert.ok(!JSON.stringify(q.mesajlar[0]).includes("kanca"), "mesajda aday yok (yalnız iş kimliği)");
  const s = sirali([akis()]);
  await ARKA.proArkaAdim(ENVK(db), q.mesajlar[0], { fetch: s.f });
  assert.equal(kancaSatir(s.ist[0]), g.kanca_aday.join(", "));
  // avp5 öncesi kuyruktaki iş (girdide kanca_aday yok): satır yok, kural yok (yeniden üretilmez)
  const ist = await ARKA.arkaIstem({ db: d1(db), env: ENVK(db) }, proAyar({ AIVIDEO_F18: ARKA_F18 }),
    { girdi: JSON.stringify({ ...govde, oto_izinli: ["konu", "sohbet"] }), tohum: 7 }, { user: { id: 2 } });
  assert.equal(ist.kanca, null);
  assert.ok(!JSON.stringify(ist.istem).includes("kanca_aday:"));
  // bozuk kayıtlı liste süzülür
  const ist2 = await ARKA.arkaIstem({ db: d1(db), env: ENVK(db) }, proAyar({ AIVIDEO_F18: ARKA_F18 }),
    { girdi: JSON.stringify({ ...govde, oto_izinli: ["konu", "sohbet"], kanca_aday: ["hata", "<b>", "oyun"] }), tohum: 7 }, { user: { id: 2 } });
  assert.deepEqual(ist2.kanca, ["hata"]);
  assert.match(JSON.stringify(ist2.istem), /- kanca_aday: hata \(birini seç/);
});

test("vpux32b inceleme 3 kuyruk: denetim taslağının ücretsiz tekrarında mesajın onarım listesi kanca_aday_disi taşımaz (öteki kodlar gider); yeni adaylar kaynağın kanca_tur'u hariç", async () => {
  const { isDenetle } = await import("./aivideo-pro.js");
  const { kancaAday } = await import("./aivideo-pro-kanca.js");
  const g0 = { ...GOVDE, bicim: "konu", kanca_aday: ["liste", "kimlik", "soru"], kabuk: "kp1?v=2" };
  const proje = { ...kotu(), kanca_tur: "hata" };
  const once = isDenetle(proje, g0, proAyar({ AIVIDEO_F18: ARKA_F18 })).hatalar.map(h => h.kod);
  assert.ok(once.includes("kanca_aday_disi") && once.length > 1, "kaynakta kanca_aday_disi ve başka hata var: " + once);
  const db = freshDb();
  db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, usd, olusturma, girdi, tohum, proje, deneme_hak, taslak_neden) VALUES (?, 2, 'taslak', 0, 1, ?, 5, ?, 1, 'denetim')`)
    .run("d".repeat(32), JSON.stringify(g0), JSON.stringify(proje));
  const q = kuyruk();
  const r = await call(db, { tekrar: "d".repeat(32), arka: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  assert.equal(r.body.kuyrukta, true);
  const o = q.mesajlar[0].onarim;
  assert.ok(Array.isArray(o) && o.length > 0 && !o.some(h => h.kod === "kanca_aday_disi"), JSON.stringify(o));
  const yeni = db.prepare("SELECT tohum, girdi FROM aivideo_pro_is WHERE is_id <> ?").get("d".repeat(32));
  const aday = JSON.parse(yeni.girdi).kanca_aday;
  assert.deepEqual(aday, kancaAday(GOVDE.istem, yeni.tohum, "tr", "hata"));
  assert.ok(!aday.includes("hata"));
  const s = sirali([akis()]);
  await ARKA.proArkaAdim(ENVK(db), q.mesajlar[0], { fetch: s.f });
  const m = JSON.stringify(s.ist[0].messages);
  assert.ok(!m.includes("kanca_aday_disi") && m.includes("- kanca_aday: " + aday.join(", ")));
});
