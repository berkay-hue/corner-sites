// node --test src/aivideo-pro-arka.test.mjs — vpux35a: Viral Pro yönetmeni kuyrukta (aivideo-pro-arka.js, aivideo-pro.js yonetAc/yonetKos,
// /pro/yonet arka dalı, index.js queue, wrangler.toml kuyruk bağlaması). D1 yerine node:sqlite, sahte kuyruk ve sahte LLM; gerçek ağ/LLM yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { freshDb, call, d1, sahteFetch, akis, ikili, F18, HATA_YOK, isOku, kullanim, OPUS_MUSD, sahneAkis, isEkle, SAHNE_IDLER, KOD, RED, SONNET_MUSD,
  callHam, png, ozet, hepsiKod, r2Sahte, VARLIK_ANAHTAR } from "./aivideo-pro-test-ortam.mjs";
// cloudflare:* saplaması test-ortam'da kurulur: worker modülleri ondan sonra (dinamik) yüklenir
const ARKA = await import("./aivideo-pro-arka.js");
const { arkaAcik, proAyar, PRO_KILIT_MS, ARKA_MESAJ_MAX } = await import("./aivideo-pro.js");

// vpux39: istem ikili fikstürünün konusunu taşır (konu_kopuk: "bu hafta", "taktik")
const GOVDE = { istem: "Satış ekiplerinin bu hafta taktik seçerken yaptığı 4 hata", bicim: "ikili_sec", dil: "tr", sure_sn: 30 };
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
  // vpux41: istem "… yaptığı 4 hata" liste yapısı taşır → yeni iş girdi.yapi liste, adaylar yapının çapasıyla (kaynağın kanca_tur'u yine hariç)
  assert.equal(JSON.parse(yeni.girdi).yapi, "liste");
  assert.deepEqual(aday, kancaAday(GOVDE.istem, yeni.tohum, "tr", "hata", "liste"));
  assert.ok(!aday.includes("hata"));
  const s = sirali([akis()]);
  await ARKA.proArkaAdim(ENVK(db), q.mesajlar[0], { fetch: s.f });
  const m = JSON.stringify(s.ist[0].messages);
  assert.ok(!m.includes("kanca_aday_disi") && m.includes("- kanca_aday: " + aday.join(", ")));
});

// ================================================================ vpux35b: sahneler kuyrukta, bekçi ================================================================
// Kayıtlı kuyruk: send (seçenekli) ve sendBatch; her mesaj { body, gecikme }
function kuyrukB({ hata = false, batch = true } = {}) {
  const k = [];
  const q = { k, govde: () => k.map(x => x.body), send: async (m, o) => { if (hata) throw new Error("Queue send failed"); k.push({ body: JSON.parse(JSON.stringify(m)), gecikme: o?.delaySeconds ?? 0 }); } };
  if (batch) q.sendBatch = async l => { if (hata) throw new Error("Queue send failed"); for (const x of l) k.push({ body: JSON.parse(JSON.stringify(x.body)), gecikme: x.delaySeconds ?? 0 }); };
  return q;
}
const SAHNE_SON = 'SELECT s.kod, s.deneme, s.yedek, i.durum FROM aivideo_pro_sahne s';
// Kuyrukta başlatılmış iş: HTTP 202 + tüketicide yönetmen. → { db, q, isId, yonetM, bekci1 }
async function arkaIs({ sahne = true, proje = null } = {}) {
  const db = freshDb(), q = kuyrukB();
  const r = await call(db, { ...GOVDE, arka: 1, ...(sahne && { arka_sahne: 1 }) }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
  assert.equal(r.status, 202);
  return { db, q, isId: r.body.is_id };
}
const ENVQ = (db, q, ek = {}) => ENVK(db, { AVPRO_Q: q, ...ek });

test("vpux35b HTTP: arka_sahne:1 → yönetmen mesajı sahne:1 + bekçi n:1 (60 sn, yönetmen mesajının kopyası); arka_sahne yoksa 35a (tek mesaj, sahne alanı yok)", async () => {
  const { q, isId } = await arkaIs();
  assert.equal(q.k.length, 2);
  const [y, b] = q.k;
  assert.equal(y.gecikme, 0);
  assert.equal(y.body.sahne, 1);
  assert.equal(y.body.adim, "yonet");
  assert.deepEqual(b, { body: { v: 1, adim: "bekci", is_id: isId, n: 1, yonet: y.body }, gecikme: 60 });
  assert.ok(!JSON.stringify(q.k).includes("Satış"), "istem mesaja girmez");
  const e = await arkaIs({ sahne: false });
  assert.equal(e.q.k.length, 1);
  assert.equal("sahne" in e.q.k[0].body, false, "eski ?v sekmesi: 35a mesajı bayt bayt");
  // arka_sahne yalnız 1 sayısıyla
  const db = freshDb(), q3 = kuyrukB();
  await call(db, { ...GOVDE, arka: 1, arka_sahne: true }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q3 } });
  assert.equal(q3.k.length, 1);
  // bekçi gönderilemese de yönetmen kuyrukta (202)
  const db4 = freshDb();
  let n = 0;
  const q4 = { send: async m => { if (++n === 2) throw new Error("bekçi düştü"); } };
  const r4 = await call(db4, { ...GOVDE, arka: 1, arka_sahne: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q4 } });
  assert.equal(r4.status, 202);
});

test("vpux35b tüketici: yönetmen bitince her sahne için ayrı mesaj (deneme 0, tek sendBatch) + bekçi devri (sıradaki boş yuva); adım sonucu sahne:1, /pro/is arka:true; sahne:1 yoksa dağıtım yok ve /pro/is alanı yok", async () => {
  const { db, q, isId } = await arkaIs();
  const yonetM = q.k[0].body;
  const tq = kuyrukB();
  const t = await ARKA.proArkaAdim(ENVQ(db, tq), yonetM, { fetch: sirali([akis()]).f });
  assert.deepEqual(t, { sonuc: "tamam", durum: 200 });
  assert.equal(isOku(db, isId).durum, "sahne");
  const sahneM = tq.k.filter(x => x.body.adim === "sahne");
  assert.deepEqual(sahneM.map(x => x.body), SAHNE_IDLER.map(sahne => ({ v: 1, adim: "sahne", is_id: isId, sahne, deneme: 0 })));
  // inceleme 3/9: kademeli (0/5/10/15 sn, kalanlar 15 sn): ilk çağrı önbelleği yazar, kısa aşırı yükte ilk dalga birden düşmez
  assert.deepEqual(sahneM.map(x => x.gecikme), SAHNE_IDLER.map((_, i) => Math.min(i, 3) * 5));
  assert.deepEqual(tq.k.filter(x => x.body.adim === "bekci"), [{ body: { v: 1, adim: "bekci", is_id: isId, n: 1 }, gecikme: 60 }], "yönetmen evresinde yuva kullanılmadı → n 1");
  assert.deepEqual(JSON.parse(db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND adim = 'yonet'").get(isId).sonuc), { durum: 200, sahne: 1 });
  const g = await call(db, { is_id: isId }, { env: { AIVIDEO_F18: ARKA_F18 } });
  assert.equal(g.body.arka, true);
  // 35a mesajı (sahne alanı yok): dağıtım yok, adım sonucu eski, /pro/is'te alan yok
  const e = await arkaIs({ sahne: false });
  const eq = kuyrukB();
  await ARKA.proArkaAdim(ENVQ(e.db, eq), e.q.k[0].body, { fetch: sirali([akis()]).f });
  assert.equal(eq.k.length, 0);
  assert.deepEqual(JSON.parse(e.db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE adim = 'yonet'").get().sonuc), { durum: 200 });
  const g2 = await call(e.db, { is_id: e.isId }, { env: { AIVIDEO_F18: ARKA_F18 } });
  assert.equal("arka" in g2.body, false);
  // yönetmen evresinde iki yuva kullanılmışsa devir n = 3; üçü de doluysa bekçi yok
  for (const [dolu, beklenen] of [[2, [3]], [3, []]]) {
    const x = await arkaIs();
    for (let i = 1; i <= dolu; i++) x.db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, '{}', 0, ?)").run(x.isId, "bekci:" + i, Date.now());
    const xq = kuyrukB();
    await ARKA.proArkaAdim(ENVQ(x.db, xq), x.q.k[0].body, { fetch: sirali([akis()]).f });
    assert.deepEqual(xq.k.filter(m => m.body.adim === "bekci").map(m => [m.body.n, m.gecikme]), beklenen.map(n => [n, 310]), "dolu " + dolu + " (son yuva 310 sn sonra)");
  }
  // denetim taslağı (onarım da tutmadı): dağıtım yok
  const d = await arkaIs();
  const dq = kuyrukB();
  await ARKA.proArkaAdim(ENVQ(d.db, dq), d.q.k[0].body, { fetch: sirali([akis(kotu()), akis(kotu())]).f });
  assert.equal(isOku(d.db, d.isId).durum, "taslak");
  assert.equal(dq.k.length, 0);
  // sendBatch yoksa tek tek send; gönderim düşerse tüketici yine tamam (bekçi/istemci yedeği)
  const s1 = await arkaIs(), sq = kuyrukB({ batch: false });
  await ARKA.proArkaAdim(ENVQ(s1.db, sq), s1.q.k[0].body, { fetch: sirali([akis()]).f });
  assert.equal(sq.k.filter(m => m.body.adim === "sahne").length, SAHNE_IDLER.length);
  const s2 = await arkaIs();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(s2.db, kuyrukB({ hata: true })), s2.q.k[0].body, { fetch: sirali([akis()]).f }), { sonuc: "tamam", durum: 200 });
});

test("vpux35b sahne mesajı: tek deneme → kod; son sahne 'tur'a geçer ve gorulmedi = now yazar (aynı UPDATE), sahibi /pro/is ile açınca NULL; LLM = sahne sayısı; istem tarayıcı yoluyla aynı", async () => {
  const db = freshDb();
  const isId = isEkle(db, { kullanici: 2 });
  const tq = kuyrukB(), s = sirali(SAHNE_IDLER.map(() => sahneAkis()));
  const T = Date.now();
  for (const [i, id] of SAHNE_IDLER.entries()) {
    const r = await ARKA.proArkaAdim(ENVQ(db, tq), { v: 1, adim: "sahne", is_id: isId, sahne: id, deneme: 0 }, { fetch: s.f });
    assert.deepEqual(r, { sonuc: "tamam", durum: i === SAHNE_IDLER.length - 1 ? "tur" : "sahne" }, id);
  }
  assert.equal(s.ist.length, SAHNE_IDLER.length);
  assert.equal(tq.k.length, 0, "başarılı denemede yeni mesaj yok");
  const is = isOku(db, isId);
  assert.equal(is.durum, "tur");
  assert.ok(is.gorulmedi >= T, "izlenebilir");
  assert.equal(is.usd, SAHNE_IDLER.length * SONNET_MUSD, "her sahne bir kez ücretlendi");
  const g = await call(db, { is_id: isId }, { env: { AIVIDEO_F18: ARKA_F18 } });
  assert.equal(g.body.durum, "tur");
  assert.equal("arka" in g.body, false, "turlar tarayıcıda");
  assert.equal(isOku(db, isId).gorulmedi, null, "sahibi gördü");
  // istem: aynı sahne tarayıcı yolundan (/pro/sahne) yazılsa da aynı LLM gövdesi
  const db2 = freshDb(), is2 = isEkle(db2, { kullanici: 2 });
  const s2 = sirali([sahneAkis()]);
  await call(db2, { is_id: is2, sahne: "kapak" }, { path: "/gen/aivideo/pro/sahne", f: s2.f });
  assert.deepEqual(s2.ist[0], s.ist[0]);
});

test("vpux35b çift mesaj: aynı sahnenin ikinci mesajı LLM 0 (yazılmış → tamam, eski deneme → atla); eşzamanlı ikinci teslim llmAdim kilidi → 310 sn sonra (LLM yine 1); iş sahne dışında / bozuk mesaj → atla", async () => {
  const db = freshDb();
  const isId = isEkle(db, { kullanici: 2 });
  const m = { v: 1, adim: "sahne", is_id: isId, sahne: "kapak", deneme: 0 };
  let ikinci;
  const s = sirali([sahneAkis()], async () => { ikinci = await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), m, { fetch: HATA_YOK }); });
  const bir = await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), m, { fetch: s.f });
  assert.deepEqual(bir, { sonuc: "tamam", durum: "sahne" });
  assert.deepEqual(ikinci, { tekrar: 310 }, "aynı deneme sürerken");
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), m, { fetch: HATA_YOK }), { sonuc: "tamam", durum: "sahne" }, "yazılmış sahne: kayıtlı sonuç");
  assert.equal(s.ist.length, 1, "toplam LLM 1");
  assert.equal(kullanim(db, "avpro_sahne").length, 1);
  // eski deneme: sahne 1 deneme ilerlemiş (başarısız yazım), deneme 0 mesajı yeniden gelir → LLM yok
  db.prepare("INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, 'cevap_1', NULL, 1, 0, ?)").run(isId, Date.now());
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), { ...m, sahne: "cevap_1" }, { fetch: HATA_YOK }), { sonuc: "atla", neden: "eski_deneme" });
  for (const bozuk of [{ ...m, deneme: 3 }, { ...m, deneme: -1 }, { ...m, deneme: "0" }, { ...m, sahne: "Kapak" }, { ...m, is_id: "x" }]) {
    assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), bozuk, { fetch: HATA_YOK }), { sonuc: "atla", neden: "mesaj" }, JSON.stringify(bozuk));
  }
  db.prepare("UPDATE aivideo_pro_is SET durum = 'tur' WHERE is_id = ?").run(isId);
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), { ...m, sahne: "cevap_2" }, { fetch: HATA_YOK }), { sonuc: "atla", neden: "durum" });
  // erişim kapandı: LLM yok
  const db2 = freshDb(), is2 = isEkle(db2, { kullanici: 2 });
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db2, kuyrukB(), { AIVIDEO_F18: F18(false) }), { ...m, is_id: is2 }, { fetch: HATA_YOK }), { sonuc: "atla", neden: "kapi" });
  // kuyruk sarmalayıcısı: tekrar → retry(n), öteki → ack
  const { k, b } = batch({ ...m, sahne: "kapak" }, { ...m, deneme: 9 });
  await ARKA.proArkaKuyruk(b, ENVQ(db, kuyrukB()), {}, { fetch: HATA_YOK });
  assert.deepEqual(k, [["ack", 0], ["ack", 1]]);
});

test("vpux35b başarısız deneme: yerel onarım tutmazsa aynı sahnenin sıradaki denemesi yeni mesajla (önceki hata istemde); 3. başarısızlıkta yedek, mesaj yok (SAHNE_DENEME_MAX aynen); model reddi başarısız yazım sayılır", async () => {
  const db = freshDb();
  const isId = isEkle(db, { kullanici: 2 });
  const s = sirali([sahneAkis("x"), RED("claude-sonnet-5-5"), sahneAkis("x")]);
  let m = { v: 1, adim: "sahne", is_id: isId, sahne: "cevap_1", deneme: 0 };
  const zincir = [];
  for (let i = 0; i < 3; i++) {
    const tq = kuyrukB();
    const r = await ARKA.proArkaAdim(ENVQ(db, tq), m, { fetch: s.f });
    zincir.push([r, tq.govde()]);
    if (tq.k.length) m = tq.k[0].body;
  }
  assert.deepEqual(zincir.map(([r, q]) => [r.yeniden ?? null, q.map(x => x.deneme)]), [[1, [1]], [1, [2]], [null, []]]);
  assert.equal(s.ist.length, 3);
  assert.match(s.ist[1].messages[0].content, /Önceki yazım/);
  const r = db.prepare("SELECT kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ? AND sahne = 'cevap_1'").get(isId);
  assert.deepEqual({ ...r }, { kod: null, deneme: 3, yedek: 1 });
  assert.equal(isOku(db, isId).durum, "sahne", "iş arızaya düşmez");
  // yedek kesin: aynı sahnenin geç gelen mesajı LLM'siz biter
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), { ...m, deneme: 2 }, { fetch: HATA_YOK }), { sonuc: "tamam", durum: "sahne" });
});

test("vpux35b geçici LLM hatası → 30 sn sonra yeniden (kuyruk); 3. hatada iş arızaya düşer (HATA_SINIR, iade) → atla; havuz dolu → atla (istemci yedeği hatayı gösterir)", async () => {
  const db = freshDb();
  const isId = isEkle(db, { kullanici: 2 });
  const m = { v: 1, adim: "sahne", is_id: isId, sahne: "kapak", deneme: 0 };
  const s = sirali([{ status: 500 }, { status: 529 }, { status: 500 }]);
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), m, { fetch: s.f }), { tekrar: 30 });
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), m, { fetch: s.f }), { tekrar: 30 });
  const r3 = await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), m, { fetch: s.f });
  assert.equal(r3.sonuc, "atla");
  assert.equal(isOku(db, isId).durum, "ariza");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 1);
  const db2 = freshDb(), is2 = isEkle(db2, { kullanici: 2 });
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db2, kuyrukB(), { AIVIDEO_F18: F18({ acik: "", arka: "", havuz: 0.0001 }) }), { ...m, is_id: is2 }, { fetch: HATA_YOK }),
    { sonuc: "atla", neden: "tavan" });
  assert.equal(isOku(db2, is2).durum, "sahne");
});

test("vpux35b bekçi sahne evresi: son ilerleme < 90 sn → yalnız sonraki bekçi (60 sn); ≥ 90 sn → yazılmamış sahnelerin sıradaki denemesi (taze süren deneme hariç); n = 3'te zincir biter; çift teslim ve bitmiş iş bir şey yapmaz", async () => {
  const db = freshDb();
  const T0 = Date.now();
  const isId = isEkle(db, { kullanici: 2, kodlar: { kapak: KOD } });   // kapak yazılmış
  db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(T0 - 600000, isId);
  db.prepare("UPDATE aivideo_pro_sahne SET guncelleme = ? WHERE is_id = ?").run(T0 - 50000, isId);
  // cevap_1: deneme 1'de başarısız; cevap_2: deneme 0 taze sürüyor; cevap_3: deneme 0 bayat (ölü) sürüyor
  db.prepare("INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, 'cevap_1', NULL, 1, 0, ?)").run(isId, T0 - 60000);
  const adim = (ad, sonuc, zaman) => db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, ?, 0, ?)").run(isId, ad, sonuc, zaman);
  adim("sahne:cevap_2:0", null, T0 - 80000);
  adim("sahne:cevap_3:0", null, T0 - 400000);
  const b = n => ({ v: 1, adim: "bekci", is_id: isId, n });
  // taze (en son ilerleme 50 sn önce): yeniden kuyruğa yok, zincir sürer
  let q = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, q), b(1), { now: T0 }), { sonuc: "tamam", durum: "sahne", yeniden: 0 });
  assert.deepEqual(q.k, [{ body: b(2), gecikme: 60 }]);
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), b(1), { now: T0 }), { sonuc: "atla", neden: "kayitli" }, "çift teslim");
  // 100 sn sonra: en yeni ilerleme (kapak, T0 − 50 sn) 150 sn önce → bayat
  q = kuyrukB();
  const r = await ARKA.proArkaAdim(ENVQ(db, q), b(2), { now: T0 + 100000 });
  assert.equal(r.yeniden, 4);
  const yeni = q.k.filter(x => x.body.adim === "sahne").map(x => [x.body.sahne, x.body.deneme]);
  assert.deepEqual(yeni, [["cevap_1", 1], ["cevap_3", 0], ["cevap_4", 0], ["kapanis", 0]], "kapak yazılmış, cevap_2 taze sürüyor (< 300 sn)");
  assert.deepEqual(q.k.filter(x => x.body.adim === "sahne").map(x => x.gecikme), [0, 5, 10, 15], "yeniden koyma da kademeli");
  assert.deepEqual(q.k.filter(x => x.body.adim === "bekci"), [{ body: b(3), gecikme: 310 }], "son bekçi kilit süresinden sonra (inceleme 5)");
  // n = 3: zincir biter (4. bekçi yok)
  q = kuyrukB();
  await ARKA.proArkaAdim(ENVQ(db, q), b(3), { now: T0 + 200000 });
  assert.equal(q.k.filter(x => x.body.adim === "bekci").length, 0);
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), b(4), { now: T0 }), { sonuc: "atla", neden: "mesaj" });
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_adim WHERE is_id = ? AND adim LIKE 'bekci:%'").get(isId).n, 3, "iş başına en çok 3 yuva");
  // bitmiş iş: bekçi bir şey yapmaz
  const db2 = freshDb(), is2 = isEkle(db2, { kullanici: 2, durum: "tur" });
  q = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db2, q), { v: 1, adim: "bekci", is_id: is2, n: 1 }), { sonuc: "atla", neden: "durum" });
  assert.equal(q.k.length, 0);
  // bekçi yuvaları sonuçlu: silme korkuluğu (açık adım) takılmaz
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_adim WHERE is_id = ? AND adim LIKE 'bekci:%' AND sonuc IS NULL").get(isId).n, 0);
});

test("vpux35b inceleme 5: son bekçi sahne sahne bakar — iş ilerlerken kaybolan tek sahne mesajı (başarısız denemeden sonraki) yeniden kuyruğa; taze sahne, süren deneme ve yazılmış sahne konmaz; önceki bekçiler iş taze iken koymaz", async () => {
  const db = freshDb();
  const T0 = Date.now();
  const isId = isEkle(db, { kullanici: 2, kodlar: { kapak: KOD, cevap_2: KOD } });
  db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(T0 - 900000, isId);
  db.prepare("UPDATE aivideo_pro_sahne SET guncelleme = ? WHERE is_id = ?").run(T0 - 20000, isId);   // iş taze: 20 sn önce sahne yazıldı
  const adim = (ad, sonuc, zaman) => db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, ?, ?, 0, ?)").run(isId, ad, sonuc, zaman);
  // cevap_1: deneme 0 başarısız (200 sn önce), deneme 1 mesajı kayboldu; cevap_3: deneme 0 taze sürüyor; cevap_4: 30 sn önce başarısız (taze)
  db.prepare("INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, 'cevap_1', NULL, 1, 0, ?)").run(isId, T0 - 200000);
  adim("sahne:cevap_1:0", '{"kod":"x"}', T0 - 260000);
  adim("sahne:cevap_3:0", null, T0 - 40000);
  db.prepare("INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, 'cevap_4', NULL, 1, 0, ?)").run(isId, T0 - 30000);
  adim("sahne:kapanis:0", null, T0 - 10000);
  const b = n => ({ v: 1, adim: "bekci", is_id: isId, n });
  let q = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, q), b(2), { now: T0 }), { sonuc: "tamam", durum: "sahne", yeniden: 0 }, "ara bekçi: iş taze");
  q = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, q), b(3), { now: T0 }), { sonuc: "tamam", durum: "sahne", yeniden: 1 });
  assert.deepEqual(q.govde(), [{ v: 1, adim: "sahne", is_id: isId, sahne: "cevap_1", deneme: 1 }]);
  // yeniden konan mesaj işlenir: LLM bir kez, sahne yazılır
  const s = sirali([sahneAkis()]);
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), q.k[0].body, { fetch: s.f }), { sonuc: "tamam", durum: "sahne" });
  assert.equal(s.ist.length, 1);
});

test("vpux35b bekçi: bütün sahneler yazılmış ama 'tur' geçişi kaçmış → geçiş bekçide (gorulmedi ile); sonsuz döngü yok — kendi ürettiği mesajlar sonuna dek koşturulunca en çok 3 bekçi, LLM yalnız eksik sahneler kadar", async () => {
  const db = freshDb();
  const T0 = Date.now();
  const isId = isEkle(db, { kullanici: 2, kodlar: Object.fromEntries(SAHNE_IDLER.map(id => [id, KOD])) });
  db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(T0 - 600000, isId);
  db.prepare("UPDATE aivideo_pro_sahne SET guncelleme = ? WHERE is_id = ?").run(T0 - 200000, isId);
  await ARKA.proArkaAdim(ENVQ(db, kuyrukB()), { v: 1, adim: "bekci", is_id: isId, n: 1 }, { now: T0 });
  const is = isOku(db, isId);
  assert.equal(is.durum, "tur");
  assert.equal(is.gorulmedi, T0);
  // döngü: hiç ilerleme olmayan iş (sahneler hiç yazılmıyor: gönderilen sahne mesajları kaybolur), bekçi kendi zincirini koşturur
  const db2 = freshDb(), is2 = isEkle(db2, { kullanici: 2 });
  db2.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(T0 - 600000, is2);
  const kuyruk = [{ v: 1, adim: "bekci", is_id: is2, n: 1 }], islenen = [];
  let saat = T0;
  const q = { send: async (m) => { kuyruk.push(JSON.parse(JSON.stringify(m))); }, sendBatch: async l => { for (const x of l) kuyruk.push(JSON.parse(JSON.stringify(x.body))); } };
  for (let i = 0; i < 100 && kuyruk.length; i++) {
    const m = kuyruk.shift();
    islenen.push(m.adim);
    if (m.adim === "sahne") continue;   // sahne mesajı kayboldu
    saat += 61000;
    await ARKA.proArkaAdim(ENVQ(db2, q), m, { now: saat });
  }
  assert.equal(kuyruk.length, 0, "kuyruk boşaldı");
  assert.equal(islenen.filter(x => x === "bekci").length, 3);
  assert.equal(islenen.filter(x => x === "sahne").length, 3 * SAHNE_IDLER.length, "her bekçi bir kez yeniden koydu");
});

test("vpux35b bekçi yönetmen evresi: mesaj alınmadı (adım satırı yok) ≥ 90 sn → yönetmen bir kez yeniden kuyruğa; ikincisinde bayat yol (zaman + iade tek kez); süren yönetmen → kilit bayatlayınca bakılır (inceleme 4); < 90 sn → izlemeye devam", async () => {
  const { db, q, isId } = await arkaIs();
  const [y, b1] = q.k.map(x => x.body);
  const T0 = Number(isOku(db, isId).olusturma);
  // 60 sn: henüz bayat değil → sonraki bekçi (yönetmen kopyasıyla)
  let tq = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, tq), b1, { now: T0 + 60000 }), { sonuc: "tamam", durum: "yonetmen", yeniden: 0 });
  assert.deepEqual(tq.govde(), [{ ...b1, n: 2 }]);
  // 120 sn: bayat → yönetmen bir kez yeniden
  tq = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, tq), { ...b1, n: 2 }, { now: T0 + 120000 }), { sonuc: "tamam", durum: "yonetmen", yeniden: 1 });
  assert.deepEqual(tq.govde(), [y, { ...b1, n: 3 }]);
  // 400 sn: hâlâ alınmadı → bayat yol (rezerv kilidi de bayat: bas açılışta)
  tq = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(db, tq), { ...b1, n: 3 }, { now: T0 + 400000 }), { sonuc: "tamam", durum: "yonetmen", yeniden: 0 });
  assert.equal(tq.k.length, 0, "n = 3: zincir biter");
  const is = isOku(db, isId);
  assert.equal(is.durum, "ariza");
  assert.equal(is.ariza, "zaman");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 1);
  // inceleme 4: süren yönetmen (adım kilidi taze): zincir bitmez, sıradaki bekçi kilidin bayatlayacağı ana (kalan + 10 sn) kurulur;
  // yönetmen biterse devir aynı yuvayı ister, ikisinden biri boşa düşer
  const x = await arkaIs();
  const xz = Date.now();
  x.db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'yonet', NULL, 0, ?)").run(x.isId, xz);
  tq = kuyrukB();
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(x.db, tq), x.q.k[1].body, { now: xz + 200000 }), { sonuc: "tamam", durum: "yonetmen", yeniden: 0 });
  assert.deepEqual(tq.k, [{ body: { ...x.q.k[1].body, n: 2 }, gecikme: 110 }], "kilit 200 sn'lik: 100 + 10 sn sonra");
  const xq = kuyrukB();
  x.db.prepare("DELETE FROM aivideo_pro_adim WHERE is_id = ? AND adim = 'yonet'").run(x.isId);
  await ARKA.proArkaAdim(ENVQ(x.db, xq), x.q.k[0].body, { fetch: sirali([akis()]).f });
  assert.deepEqual(xq.k.filter(m => m.body.adim === "bekci").map(m => m.body.n), [2], "devir sıradaki boş yuva");
  assert.equal((await ARKA.proArkaAdim(ENVQ(x.db, kuyrukB()), tq.k[0].body, { now: xz + 320000 })).sonuc, "tamam", "ilk gelen yuvayı alır");
  assert.deepEqual(await ARKA.proArkaAdim(ENVQ(x.db, kuyrukB()), xq.k.find(m => m.body.adim === "bekci").body, { now: xz + 330000 }), { sonuc: "atla", neden: "kayitli" }, "ikincisi boşa");
  // inceleme 4: tüketici yönetmen ortasında öldü (adım kilidi bayat) → bekçi yönetmeni bir kez yeniden kuyruğa; o da ölürse sıradaki bekçi
  // (kilit süresi sonra) bayat yolu (zaman arızası + tek iade) çalıştırır — zincir 3 bekçiyle biter, iş 'yonetmen'de kalmaz
  const o = await arkaIs();
  const [oy, ob] = o.q.k.map(m => m.body);
  const oT = Number(isOku(o.db, o.isId).olusturma);
  o.db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'yonet', NULL, 0, ?)").run(o.isId, oT + 1000);
  o.db.prepare("UPDATE aivideo_pro_rezerv SET bas = ?").run(oT + 1000);
  const zincir = [];
  let om = ob, saat = oT + 60000;
  for (let i = 0; i < 5 && om; i++) {
    const oq = kuyrukB();
    const r = await ARKA.proArkaAdim(ENVQ(o.db, oq), om, { now: saat });
    const sonraki = oq.k.find(m => m.body.adim === "bekci");
    zincir.push([om.n, r.yeniden, oq.k.filter(m => m.body.adim === "yonet").length, sonraki?.gecikme ?? null]);
    om = sonraki?.body; saat += (sonraki?.gecikme || 0) * 1000;
  }
  assert.deepEqual(zincir, [[1, 0, 0, 251], [2, 1, 1, 310], [3, 0, 0, null]], "n1 kilit taze → kilit bayatlayınca; n2 yeniden kuyruk; n3 bayat yol");
  assert.deepEqual(oy, o.q.k[0].body);
  assert.equal(isOku(o.db, o.isId).durum, "ariza");
  assert.equal(isOku(o.db, o.isId).ariza, "zaman");
  assert.equal(o.db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade").get().n, 1);
  // bekçinin taşıdığı yönetmen mesajı başka işinse kullanılmaz (yalnız bayat yol)
  const z = await arkaIs();
  const zb = { ...z.q.k[1].body, yonet: { ...z.q.k[0].body, is_id: "f".repeat(32) } };
  tq = kuyrukB();
  await ARKA.proArkaAdim(ENVQ(z.db, tq), zb, { now: Number(isOku(z.db, z.isId).olusturma) + 120000 });
  assert.equal(tq.k.filter(m => m.body.adim === "yonet").length, 0);
});

test("vpux35b ölçüt: tek sahne mesajında D1 sorgusu ≤ 30 (başarısız denemenin yeniden yazımı dahil), bekçide ≤ 10, yönetmen + dağıtımda ≤ 50; bayrak kapalıyken /pro/sahne SQL'i ve /pro/is yanıtı bayt bayt eskisi", async () => {
  const say = async (fn) => { const db = freshDb(), k = kayitliD1(db); const r = await fn(db, k.d); return { n: k.sql.length, r, sql: k.sql }; };
  const s1 = await say(async (db, d) => { const isId = isEkle(db, { kullanici: 2 }); return ARKA.proArkaAdim(ENVQ(db, kuyrukB(), { DB: d }), { v: 1, adim: "sahne", is_id: isId, sahne: "kapak", deneme: 0 }, { fetch: sirali([sahneAkis()]).f }); });
  assert.equal(s1.r.sonuc, "tamam");
  assert.ok(s1.n <= 30, "sahne " + s1.n);
  const s2 = await say(async (db, d) => {
    const isId = isEkle(db, { kullanici: 2 });
    db.prepare("INSERT INTO aivideo_pro_sahne (is_id, sahne, kod, deneme, yedek, guncelleme) VALUES (?, 'kapak', NULL, 1, 0, ?)").run(isId, Date.now());
    db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'sahne:kapak:0', ?, 0, ?)").run(isId, JSON.stringify({ kod: "x" }), Date.now());
    return ARKA.proArkaAdim(ENVQ(db, kuyrukB(), { DB: d }), { v: 1, adim: "sahne", is_id: isId, sahne: "kapak", deneme: 1 }, { fetch: sirali([sahneAkis()]).f });
  });
  assert.ok(s2.n <= 30, "yeniden yazım " + s2.n);
  const s3 = await say(async (db, d) => { const isId = isEkle(db, { kullanici: 2 }); db.prepare("UPDATE aivideo_pro_is SET olusturma = 0 WHERE is_id = ?").run(isId); return ARKA.proArkaAdim(ENVQ(db, kuyrukB(), { DB: d }), { v: 1, adim: "bekci", is_id: isId, n: 1 }); });
  assert.equal(s3.r.yeniden, SAHNE_IDLER.length);
  assert.ok(s3.n <= 10, "bekçi " + s3.n);
  const s4 = await say(async (db, d) => {
    const q = kuyrukB();
    await call(db, { ...GOVDE, arka: 1, arka_sahne: 1 }, { f: HATA_YOK, path: "/gen/aivideo/pro/yonet", env: { AIVIDEO_F18: ARKA_F18, AVPRO_Q: q } });
    return ARKA.proArkaAdim(ENVQ(db, kuyrukB(), { DB: d }), q.k[0].body, { fetch: sirali([akis()]).f });
  });
  assert.ok(s4.n <= 50, "yönetmen + dağıtım (HTTP dahil) " + s4.n);
  // tarayıcı yolu: 'tur' geçişi SQL'i bugünkü dizgiyle aynı; gorulmedi yazılmaz; /pro/is arka alanı yok
  const eski = `UPDATE aivideo_pro_is SET durum = 'tur' WHERE is_id = ? AND durum = 'sahne'
    AND (SELECT COUNT(*) FROM aivideo_pro_sahne WHERE is_id = ? AND (kod IS NOT NULL OR yedek = 1)) >= ?`;
  const db = freshDb(), k = kayitliD1(db);
  const isId = isEkle(db, { kullanici: 2, kodlar: Object.fromEntries(SAHNE_IDLER.slice(1).map(id => [id, KOD])) });
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: "/gen/aivideo/pro/sahne", f: sirali([sahneAkis()]).f, env: { DB: k.d } });
  assert.equal(r.body.durum, "tur");
  assert.ok(k.sql.includes(eski), "tarayıcı yolunun geçiş SQL'i aynı");
  assert.ok(!k.sql.some(x => /gorulmedi = \?/.test(x)), "gorulmedi yalnız kuyrukta");
  assert.equal(isOku(db, isId).gorulmedi, null);
  const g = await call(db, { is_id: isId });
  assert.equal("arka" in g.body, false);
  assert.ok(!k.sql.some(x => x.includes("adim = 'yonet'")), "arka sayacı 0: ek sorgu yok");
});

// ---------------------------------------------------------------- vpux36: eleştiri kuyrukta (tüketici) ----------------------------------------------------------------
const GEC = await import("./aivideo-pro-gecici.js");
const elestiriA = (o = {}) => akis({ bitti: false, puan: 6, notlar: "Halka küçük; sayı artsın.", yamalar: [{ sahne: "kapak", eski: "var n=12", yeni: "var n=16" }], ...o });
const turIs36 = (db, o = {}) => isEkle(db, { durum: "tur", kodlar: hepsiKod(), ...o });
// iş satırı ve sahneleri aynı is_id ile başka bir D1'e (iki yolu bayt bayt karşılaştırmak için)
function kopyala(src, dst, isId) {
  for (const t of ["aivideo_pro_is", "aivideo_pro_sahne"]) for (const r of src.prepare(`SELECT * FROM ${t} WHERE is_id = ?`).all(isId)) {
    const k = Object.keys(r);
    dst.prepare(`INSERT INTO ${t} (${k.join(", ")}) VALUES (${k.map(() => "?").join(", ")})`).run(...k.map(x => r[x]));
  }
}
const ENV36 = (db, o = {}) => { const R2 = o.R2 || r2Sahte(), Q = o.Q || kuyrukB(); return { R2, Q, env: ENVK(db, { AVPRO_Q: Q, VARLIK: R2, VARLIK_ANAHTAR, ...(o.env || {}) }) }; };
// HTTP: imza + arka=1 yükleme → { mesaj, R2, Q, env }
async function kuyrukla(db, isId, p, o = {}) {
  const k = ENV36(db, o);
  const imza = (await call(db, { is_id: isId, tur_no: o.tur || 1, sha256: ozet(p) }, { path: "/gen/aivideo/pro/imza", env: k.env })).body.imza;
  const r = await callHam(db, p, { is: isId, tur: String(o.tur || 1), imza, akis: "1", arka: "1" }, { env: k.env, f: HATA_YOK });
  assert.equal(r.status, 202, JSON.stringify(r.body));
  return { ...k, imza, mesaj: k.Q.k.at(-1)?.body };
}
const satirsiz = (rows, at = []) => rows.map(r => { const x = { ...r }; for (const a of ["zaman", "guncelleme", ...at]) delete x[a]; return x; });

test("vpux36 tüketici: PNG'yi R2'den okur, eleştiri + yama bugünkü yolla aynı (LLM gövdesi, sahne kodları, adım satırları, ücret), sonra nesneyi siler; /pro/is { tur } elestiri.sonuc = /pro/sayfa gövdesi", async () => {
  const dbA = freshDb(), dbB = freshDb();
  const isId = turIs36(dbA);
  kopyala(dbA, dbB, isId);
  const p = png(40000, 31);
  // A: bugünkü yol (HTTP, NDJSON değil JSON)
  const sA = sahteFetch(elestiriA());
  const iA = (await call(dbA, { is_id: isId, tur_no: 1, sha256: ozet(p) }, { path: "/gen/aivideo/pro/imza" })).body.imza;
  const yA = await callHam(dbA, p, { is: isId, tur: "1", imza: iA }, { f: sA.f });
  assert.equal(yA.status, 200);
  // B: kuyruk yolu
  const { R2, mesaj, env } = await kuyrukla(dbB, isId, p);
  assert.equal(R2.m.size, 1);
  const sB = sahteFetch(elestiriA());
  const r = await ARKA.proArkaAdim(env, mesaj, { fetch: sB.f });
  assert.deepEqual(r, { sonuc: "tamam", durum: "tur", tur: 1 });
  assert.deepEqual(sB.istekler[0].body, sA.istekler[0].body, "eleştirmen istemi ve görsel bloğu aynı (istem/şema değişmez)");
  assert.equal(R2.m.size, 0, "nesne silindi");
  assert.deepEqual(R2.ops.map(x => x[0]), ["put", "get", "delete"]);
  const tablo = (db, t) => satirsiz(db.prepare(`SELECT * FROM ${t} WHERE is_id = ? ORDER BY 1, 2, 3`).all(isId).map(x => ({ ...x })));
  assert.deepEqual(tablo(dbB, "aivideo_pro_sahne"), tablo(dbA, "aivideo_pro_sahne"));
  assert.deepEqual(tablo(dbB, "aivideo_pro_adim"), tablo(dbA, "aivideo_pro_adim"));
  const isA = isOku(dbA, isId), isB = isOku(dbB, isId);
  for (const a of ["tur_no", "son_hash", "durum", "usd", "deneme_hak", "hata_say"]) assert.equal(isB[a], isA[a], a);
  assert.equal(isB.arka, 1, "teşhis sayacı");
  assert.equal(kullanim(dbB, "avpro_elestiri").length, 1);
  // /pro/is { tur }: sonuç sayfa gövdesiyle aynı (tekrar: true)
  const g = await call(dbB, { is_id: isId, tur: 1 }, { env });
  assert.deepEqual(g.body.elestiri, { tur: 1, acik: false, sonuc: { ...yA.body, tekrar: true } });
  // tur verilmezse alan yok; geçersiz tur yok sayılır
  assert.equal("elestiri" in (await call(dbB, { is_id: isId }, { env })).body, false);
  for (const t of [0, 7, "1", 1.5]) assert.equal("elestiri" in (await call(dbB, { is_id: isId, tur: t }, { env })).body, false, String(t));
  // sıradaki tur henüz işlenmedi: acik false, sonuç yok
  assert.deepEqual((await call(dbB, { is_id: isId, tur: 2 }, { env })).body.elestiri, { tur: 2, acik: false });
});

test("vpux36 tüketici çift teslim ve yarışlar: işlenmiş tur → LLM 0, nesne silinir; adım başka çağrıda taze → 310 sn, nesne kalır; nesne yok → atla; özet farklı (yeni yükleme) → atla, nesneye dokunulmaz", async () => {
  const db = freshDb();
  const isId = turIs36(db), p = png(9000, 32);
  const { R2, mesaj, env } = await kuyrukla(db, isId, p);
  // eşzamanlı: adım kilidi taze (başka teslim/sekme yürütüyor)
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 1, 'elestiri', NULL, 0, ?)").run(isId, Date.now());
  assert.deepEqual(await ARKA.proArkaAdim(env, mesaj, { fetch: HATA_YOK }), { tekrar: 310 });
  assert.equal(R2.m.size, 1);
  // /pro/is { tur } acik: true
  assert.deepEqual((await call(db, { is_id: isId, tur: 1 }, { env })).body.elestiri, { tur: 1, acik: true });
  db.prepare("DELETE FROM aivideo_pro_adim WHERE is_id = ?").run(isId);
  // birinci teslim işler, ikinci LLM'siz biter
  const s = sahteFetch(elestiriA());
  assert.equal((await ARKA.proArkaAdim(env, mesaj, { fetch: s.f })).sonuc, "tamam");
  await R2.put(GEC.geciciAnahtar(isId, 1), p, { customMetadata: { sha: ozet(p) } });   // (ör. ikinci sekmenin yüklemesi)
  assert.deepEqual(await ARKA.proArkaAdim(env, mesaj, { fetch: HATA_YOK }), { sonuc: "atla", neden: "durum" });
  assert.equal(R2.m.size, 0, "işlenmiş turun nesnesi silinir");
  assert.equal(s.istekler.length, 1);
  // nesne yok (send hatasında HTTP sildi / cron sildi) → atla, LLM yok
  const b = turIs36(db), pb = png(9000, 33);
  const k2 = await kuyrukla(db, b, pb);
  k2.R2.m.clear();
  assert.deepEqual(await ARKA.proArkaAdim(k2.env, k2.mesaj, { fetch: HATA_YOK }), { sonuc: "atla", neden: "png_yok" });
  // aynı tura yeni yükleme (başka PNG) nesnenin üstüne yazdı: eski mesaj atlar ve nesneye dokunmaz; yeni mesaj işler
  const c = turIs36(db), p1 = png(9000, 34), p2 = png(9000, 35);
  const k3 = await kuyrukla(db, c, p1);
  const imza2 = (await call(db, { is_id: c, tur_no: 1, sha256: ozet(p2) }, { path: "/gen/aivideo/pro/imza", env: k3.env })).body.imza;
  assert.equal((await callHam(db, p2, { is: c, tur: "1", imza: imza2, arka: "1" }, { env: k3.env })).status, 202);
  const [m1, m2] = k3.Q.k.map(x => x.body);
  assert.notEqual(m1.sha, m2.sha);
  assert.deepEqual(await ARKA.proArkaAdim(k3.env, m1, { fetch: HATA_YOK }), { sonuc: "atla", neden: "eski" });
  assert.equal(k3.R2.m.size, 1);
  const s3 = sahteFetch(elestiriA());
  assert.equal((await ARKA.proArkaAdim(k3.env, m2, { fetch: s3.f })).sonuc, "tamam");
  assert.equal(isOku(db, c).son_hash, ozet(p2));
  assert.equal(k3.R2.m.size, 0);
});

test("vpux36 tüketici: iş artık beklemiyor (silindi / taslak / arıza) ya da kapı kapalı → nesne silinir, LLM yok; bozuk mesaj atla; SSE-C anahtarı tutmazsa 30 sn sonra yeniden", async () => {
  const db = freshDb();
  for (const durum of ["silindi", "taslak", "ariza"]) {
    const isId = turIs36(db), p = png(5000, 40);
    const k = await kuyrukla(db, isId, p);
    db.prepare("UPDATE aivideo_pro_is SET durum = ? WHERE is_id = ?").run(durum, isId);
    assert.deepEqual(await ARKA.proArkaAdim(k.env, k.mesaj, { fetch: HATA_YOK }), { sonuc: "atla", neden: "durum" }, durum);
    assert.equal(k.R2.m.size, 0, durum);
  }
  const isId = turIs36(db), p = png(5000, 41);
  const k = await kuyrukla(db, isId, p);
  const kapali = ENVK(db, { VARLIK: k.R2, VARLIK_ANAHTAR, AIVIDEO_F18: F18({ acik: "7" }) });
  db.prepare("DELETE FROM user_perms WHERE user_id = 2").run();
  assert.deepEqual(await ARKA.proArkaAdim(kapali, k.mesaj, { fetch: HATA_YOK }), { sonuc: "atla", neden: "kapi" });
  assert.equal(k.R2.m.size, 0);
  db.prepare("INSERT INTO user_perms (user_id, perm) VALUES (2, 'admin')").run();
  for (const m of [{ adim: "elestiri" }, { adim: "elestiri", is_id: isId, tur: 0, sha: ozet(p) }, { adim: "elestiri", is_id: isId, tur: 7, sha: ozet(p) },
    { adim: "elestiri", is_id: isId, tur: 1, sha: "x" }, { adim: "elestiri", is_id: "../x", tur: 1, sha: ozet(p) }]) {
    assert.deepEqual(await ARKA.proArkaAdim(k.env, m, { fetch: HATA_YOK }), { sonuc: "atla", neden: "mesaj" }, JSON.stringify(m));
  }
  // ana sır değişti (SSE-C okuma hatası) → kısa yeniden deneme, nesne kalır (cron ≤ 1 sa'te siler)
  const b = turIs36(db), pb = png(5000, 42);
  const kb = await kuyrukla(db, b, pb);
  const baskaSir = { ...kb.env, VARLIK_ANAHTAR: "cd".repeat(32) };
  assert.deepEqual(await ARKA.proArkaAdim(baskaSir, kb.mesaj, { fetch: HATA_YOK }), { tekrar: 30 });
  assert.equal(kb.R2.m.size, 1);
});

test("vpux36 tüketici: geçici LLM hatası → 30 sn sonra yeniden (nesne kalır, kilit bırakılır); 3. hatada iş arıza + iade → atla, nesne silinir; model reddi → arıza (bugünkü gibi); havuz kuyruktayken dolarsa → atla", async () => {
  const db = freshDb();
  const isId = turIs36(db), p = png(5000, 43);
  const { R2, mesaj, env } = await kuyrukla(db, isId, p);
  const mesgul = { status: 529, govde: { type: "error", error: { type: "overloaded_error", message: "x" } } };
  for (let i = 1; i <= 2; i++) {
    assert.deepEqual(await ARKA.proArkaAdim(env, mesaj, { fetch: sahteFetch(mesgul).f }), { tekrar: 30 }, "deneme " + i);
    assert.equal(R2.m.size, 1);
    assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_adim WHERE is_id = ? AND adim = 'elestiri'").get(isId).n, 0, "kilit bırakıldı");
  }
  const r3 = await ARKA.proArkaAdim(env, mesaj, { fetch: sahteFetch(mesgul).f });
  assert.equal(r3.sonuc, "atla");
  assert.equal(isOku(db, isId).durum, "ariza");
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_iade WHERE is_id = ?").get(isId).n, 1);
  assert.equal(R2.m.size, 0);
  // red
  const b = turIs36(db), pb = png(5000, 44);
  const kb = await kuyrukla(db, b, pb);
  assert.deepEqual(await ARKA.proArkaAdim(kb.env, kb.mesaj, { fetch: sahteFetch(RED()).f }), { sonuc: "atla", neden: "refused" });
  assert.equal(isOku(db, b).durum, "ariza");
  assert.equal(kb.R2.m.size, 0);
  // günlük havuz kuyruğa girdikten sonra doldu (inceleme 1: dolu havuzda HTTP kuyruğa hiç almaz, aivideo-pro-sayfa.test) → atla
  // (istemci durgunlukta bugünkü yoldan aynı hatayı görür)
  const c = turIs36(db), pc = png(5000, 45);
  const kc = await kuyrukla(db, c, pc);
  const rc = await ARKA.proArkaAdim({ ...kc.env, AIVIDEO_F18: F18({ acik: "", arka: "", havuz: 0 }) }, kc.mesaj, { fetch: HATA_YOK });
  assert.equal(rc.sonuc, "atla");
  assert.equal(isOku(db, c).durum, "tur");
  assert.equal(kc.R2.m.size, 0);
});

test("vpux36 ölçüt: tek eleştiri mesajında D1 sorgusu ≤ 30 (8 sahne yamalı tur dahil); HTTP arka yüklemesi ≤ 12; kuyruk sarmalayıcısı retry/ack", async () => {
  const db = freshDb(), k = kayitliD1(db);
  const isId = turIs36(db), p = png(60000, 46);
  const q = await kuyrukla(db, isId, p);
  const n0 = k.sql.length;
  const env = { ...q.env, DB: k.d };
  const r = await ARKA.proArkaAdim(env, q.mesaj, { fetch: sahteFetch(elestiriA()).f });
  assert.equal(r.sonuc, "tamam");
  const n = k.sql.length - n0;
  assert.ok(n <= 30, "eleştiri mesajı D1 " + n);
  // HTTP yüklemesi (oturum + imza + iş + temas + adım + kapı)
  const db2 = freshDb(), k2 = kayitliD1(db2);
  const b = turIs36(db2), pb = png(6000, 47);
  const e2 = ENV36(db2);
  const imza = (await call(db2, { is_id: b, tur_no: 1, sha256: ozet(pb) }, { path: "/gen/aivideo/pro/imza", env: e2.env })).body.imza;
  const r2 = await callHam(db2, pb, { is: b, tur: "1", imza, arka: "1" }, { env: { ...e2.env, DB: k2.d } });
  assert.equal(r2.status, 202);
  assert.ok(k2.sql.length <= 12, "HTTP arka yüklemesi D1 " + k2.sql.length);
  // sarmalayıcı: geçici hata → retry 30, başarı → ack
  const db3 = freshDb();
  const c = turIs36(db3), pc = png(5000, 48);
  const q3 = await kuyrukla(db3, c, pc);
  const b1 = batch(q3.mesaj);
  await ARKA.proArkaKuyruk(b1.b, q3.env, {}, { fetch: sahteFetch({ status: 529, govde: { type: "error", error: { type: "overloaded_error", message: "x" } } }).f });
  assert.deepEqual(b1.k, [["retry", 0, 30]]);
  const b2 = batch(q3.mesaj);
  await ARKA.proArkaKuyruk(b2.b, q3.env, {}, { fetch: sahteFetch(elestiriA()).f });
  assert.deepEqual(b2.k, [["ack", 0]]);
});
