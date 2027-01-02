// node --test src/aivideo-pro-is.test.mjs — F19-5 + F19-6: iş kaydı (/pro/is), sahne yazarı (/pro/sahne), idempotent LLM adımı,
// iş başı video tavanı, günlük Pro havuzu, arıza + iade (ONAY #39), ücretsiz yeniden deneme. D1 yerine node:sqlite; gerçek ağ/LLM yok.
import { test } from "node:test";
import assert from "node:assert/strict";
import { butce, butceOlc, ornekle } from "./test-sure.mjs";
import {
  freshDb, call, sahteFetch, HATA_YOK, akis, sahneAkis, RED, F18, isEkle, isOku, kullanim, hepsiKod, SAHNE_IDLER,
  SONNET_MUSD, OPUS_MUSD, KOD, ikili,
} from "./aivideo-pro-test-ortam.mjs";

const SAHNE = "/gen/aivideo/pro/sahne", YONET = "/gen/aivideo/pro/yonet";
const GOVDE = { istem: "1–4 arası bir kutu seç: pazarlama taktiği", bicim: "oto", dil: "tr", sure_sn: 30 };
const adimlar = (db, isId) => db.prepare("SELECT tur_no, adim, sonuc IS NOT NULL AS dolu, musd FROM aivideo_pro_adim WHERE is_id = ? ORDER BY adim").all(isId).map(r => ({ ...r }));
const iadeler = (db, uid) => db.prepare("SELECT * FROM aivideo_pro_iade WHERE kullanici = ? ORDER BY zaman").all(uid).map(r => ({ ...r }));
const acikRezerv = db => db.prepare("SELECT COUNT(*) AS n FROM aivideo_pro_rezerv WHERE bitti = 0").get().n;

test("akış: /yonet iş kaydı açar (durum sahne, usd = ölçüm) → /is proje + sunucunun kurduğu sahne verisi", async () => {
  const db = freshDb();
  const { f } = sahteFetch(akis());
  const y = await call(db, GOVDE, { path: YONET, f });
  assert.equal(y.status, 200);
  assert.match(y.body.is_id, /^[0-9a-f]{32}$/);
  const is = isOku(db, y.body.is_id);
  assert.equal(is.durum, "sahne");
  assert.equal(is.kullanici, 2);
  assert.equal(is.usd, OPUS_MUSD);
  assert.equal(JSON.parse(is.proje).tohum, is.tohum);
  const r = await call(db, { is_id: y.body.is_id });
  assert.equal(r.status, 200);
  assert.equal(r.body.durum, "sahne");
  assert.equal(r.body.tur_no, 0);
  assert.equal(r.body.tur_max, 4);
  assert.deepEqual(r.body.sahneler.map(s => s.id), SAHNE_IDLER);
  const k = r.body.sahneler[0];
  assert.equal(k.kod, null);
  assert.equal(k.yedek, false);
  assert.equal(k.veri.pro.sahne, "kapak");
  assert.equal(k.sure, 3);
  // yönetici: usd + video tavanı görünür
  assert.equal(r.body.usd, OPUS_MUSD / 1e6);
  assert.equal(r.body.tavan_usd, 4.5);
});

test("erişim: üye (yönetim değil) 404; başkasının işi 404; bozuk is_id 400; olmayan iş 404; oturumsuz 404", async () => {
  const db = freshDb();
  const benim = isEkle(db), onun = isEkle(db, { kullanici: 3 });
  assert.equal((await call(db, { is_id: benim }, { who: "A" })).status, 404);
  assert.equal((await call(db, { is_id: benim }, { who: null })).status, 404);
  const b = await call(db, { is_id: onun });
  assert.equal(b.status, 404);
  assert.equal(b.body.error, "not_found");
  assert.equal((await call(db, { is_id: "0".repeat(32) })).status, 404);
  const k = await call(db, { is_id: "XYZ" });
  assert.equal(k.status, 400);
  assert.equal(k.body.field, "is_id");
  // sahne ucu da aynı
  assert.equal((await call(db, { is_id: onun, sahne: "kapak" }, { path: SAHNE })).status, 404);
  assert.equal((await call(db, { is_id: benim, sahne: "Kapak!" }, { path: SAHNE })).body.field, "sahne");
  // gölge liste: kullanıcı 3 kendi işini görür, B'ninkini görmez
  const env = { AIVIDEO_F18: F18({ acik: "3" }) };
  assert.equal((await call(db, { is_id: onun }, { who: "P", env })).status, 200);
  const p = await call(db, { is_id: benim }, { who: "P", env });
  assert.equal(p.status, 404);
  // yönetici olmayan: usd alanı yok
  assert.equal((await call(db, { is_id: onun }, { who: "P", env })).body.usd, undefined);
});

test("göç öncesi: 0047 yoksa /is ve /sahne 503 migration_pending", async () => {
  const db = freshDb({ is: false });
  const r = await call(db, { is_id: "a".repeat(32) });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "migration_pending");
  assert.equal((await call(db, { is_id: "a".repeat(32), sahne: "kapak" }, { path: SAHNE })).status, 503);
});

test("sahne: Sonnet yazar → kod kaydı, usd += ölçüm; aynı istek yeniden → kayıtlı sonuç, fetch yok, ücret yok", async () => {
  const db = freshDb();
  const isId = isEkle(db, { usd: 1000 });
  const { f, istekler } = sahteFetch(sahneAkis());
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  assert.equal(r.status, 200);
  assert.equal(r.body.kod, KOD);
  assert.equal(r.body.yedek, false);
  assert.equal(r.body.deneme, 1);
  assert.equal(r.body.hata, null);
  assert.equal(r.body.tekrar, false);
  assert.equal(r.body.durum, "sahne");
  assert.equal(istekler.length, 1);
  const b = istekler[0].body;
  assert.equal(b.model, "claude-sonnet-5-5");
  assert.equal(b.output_config.effort, "low");
  assert.equal(b.stream, true);
  assert.match(b.messages[0].content, /<yonerge>/);
  assert.equal(isOku(db, isId).usd, 1000 + SONNET_MUSD);
  assert.deepEqual(adimlar(db, isId), [{ tur_no: 0, adim: "sahne:kapak:0", dolu: 1, musd: SONNET_MUSD }]);
  assert.equal(kullanim(db, "avpro_sahne").length, 1);
  assert.equal(acikRezerv(db), 0);
  const t = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f: HATA_YOK });
  assert.equal(t.status, 200);
  assert.equal(t.body.kod, KOD);
  assert.equal(t.body.tekrar, true);
  assert.equal(isOku(db, isId).usd, 1000 + SONNET_MUSD);
  assert.equal(kullanim(db, "avpro_sahne").length, 1);
  // /is sahne satırını gösterir
  const s = (await call(db, { is_id: isId })).body.sahneler.find(x => x.id === "kapak");
  assert.equal(s.kod, KOD);
  assert.equal(s.deneme, 1);
});

test("sahne: denetimden geçmeyen kod → 2 yeniden yazım (önceki hata istemde), 3.'de kütüphane sahnesi (yedek)", async () => {
  const db = freshDb();
  const isId = isEkle(db);
  const kotu = "x";
  const { f, istekler } = sahteFetch(sahneAkis(kotu), sahneAkis(kotu), sahneAkis(kotu));
  const r1 = await call(db, { is_id: isId, sahne: "cevap_1" }, { path: SAHNE, f });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.kod, null);
  assert.equal(r1.body.yedek, false);
  assert.equal(r1.body.deneme, 1);
  assert.ok(r1.body.hata);
  assert.doesNotMatch(istekler[0].body.messages[0].content, /Önceki yazım/);
  const r2 = await call(db, { is_id: isId, sahne: "cevap_1" }, { path: SAHNE, f });
  assert.equal(r2.body.deneme, 2);
  assert.match(istekler[1].body.messages[0].content, /Önceki yazım/);
  const r3 = await call(db, { is_id: isId, sahne: "cevap_1" }, { path: SAHNE, f });
  assert.equal(r3.body.deneme, 3);
  assert.equal(r3.body.yedek, true);
  assert.equal(r3.body.kod, null);
  assert.equal(istekler.length, 3);
  // yedek kesin: dördüncü istek kayıtlı sonuç (fetch yok)
  const r4 = await call(db, { is_id: isId, sahne: "cevap_1" }, { path: SAHNE, f: HATA_YOK });
  assert.equal(r4.body.tekrar, true);
  assert.equal(r4.body.yedek, true);
  assert.equal(isOku(db, isId).usd, 3 * SONNET_MUSD);
});

test("sahne: model reddi başarısız yazım sayılır (hata red), iş arızaya düşmez, iade yok", async () => {
  const db = freshDb();
  const isId = isEkle(db);
  const { f, istekler } = sahteFetch(RED("claude-sonnet-5-5"), sahneAkis());
  const r = await call(db, { is_id: isId, sahne: "kapanis" }, { path: SAHNE, f });
  assert.equal(r.status, 200);
  assert.equal(r.body.hata, "red");
  assert.equal(r.body.deneme, 1);
  assert.equal(isOku(db, isId).durum, "sahne");
  assert.equal(isOku(db, isId).hata_say, 0);
  const r2 = await call(db, { is_id: isId, sahne: "kapanis" }, { path: SAHNE, f });
  assert.equal(r2.body.kod, KOD);
  assert.equal(r2.body.deneme, 2);
  assert.match(istekler[1].body.messages[0].content, /model reddi/);
  assert.deepEqual(iadeler(db, 2), []);
});

test("sahne: son sahne yazılınca iş 'tur'a geçer; 'tur'da yazılmamış sahne 409 durum; olmayan sahne 404", async () => {
  const db = freshDb();
  const kodlar = hepsiKod();
  delete kodlar.kapanis;
  kodlar.cevap_4 = null;   // yedek
  const isId = isEkle(db, { kodlar });
  assert.equal((await call(db, { is_id: isId, sahne: "yok_boyle" }, { path: SAHNE })).body.error, "sahne_yok");
  const { f } = sahteFetch(sahneAkis());
  const r = await call(db, { is_id: isId, sahne: "kapanis" }, { path: SAHNE, f });
  assert.equal(r.status, 200);
  assert.equal(r.body.durum, "tur");
  assert.equal(isOku(db, isId).durum, "tur");
  const i = await call(db, { is_id: isId });
  assert.equal(i.body.durum, "tur");
  assert.equal(i.body.sahneler.find(s => s.id === "cevap_4").yedek, true);
  const db2 = freshDb();
  const t = isEkle(db2, { durum: "tur" });
  const d = await call(db2, { is_id: t, sahne: "kapak" }, { path: SAHNE });
  assert.equal(d.status, 409);
  assert.equal(d.body.error, "durum");
});

test("tavan (video): azami tahmin iş tavanını aşarsa çağrı yok, iş taslak + 1 ücretsiz deneme hakkı, 409 tavan_video", async () => {
  const db = freshDb();
  const isId = isEkle(db, { usd: 5000 });
  const env = { AIVIDEO_F18: F18({ acik: "", tavan: 0.01 }) };
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, env, f: HATA_YOK });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "tavan_video");
  assert.equal(r.body.taslak, true);
  const is = isOku(db, isId);
  assert.equal(is.durum, "taslak");
  assert.equal(is.deneme_hak, 1);
  assert.equal(is.usd, 5000);
  assert.ok(is.bitis > 0);
  assert.deepEqual(adimlar(db, isId), []);
  // ücretsiz denemenin kendisi taslağa düşerse yeni hak doğmaz
  const db2 = freshDb();
  const k = isEkle(db2, { kaynak_is: "b".repeat(32) });
  await call(db2, { is_id: k, sahne: "kapak" }, { path: SAHNE, env });
  assert.equal(isOku(db2, k).deneme_hak, 0);
});

test("tavan (havuz): günlük Pro havuzu dolu → 503 tavan, fetch yok, usd ve adım geri alınır", async () => {
  const db = freshDb();
  const isId = isEkle(db, { usd: 777 });
  const env = { AIVIDEO_F18: F18({ acik: "", havuz: 0.01 }) };
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, env, f: HATA_YOK });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "tavan");
  assert.equal(isOku(db, isId).usd, 777);
  assert.equal(isOku(db, isId).durum, "sahne");
  assert.deepEqual(adimlar(db, isId), []);
  assert.equal(acikRezerv(db), 0);
});

test("arıza: 3. geçici LLM hatası (API 500) → iş 'ariza' + iade 1; usd faturasız hatada değişmez; adım kilidi bırakılır", async () => {
  const db = freshDb();
  const isId = isEkle(db, { usd: 100 });
  const { f } = sahteFetch({ status: 500 }, { status: 529 }, { status: 500 });
  const r1 = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  assert.equal(r1.status, 503);
  assert.equal(r1.body.error, "llm_busy");
  assert.equal(r1.body.ariza, undefined);
  assert.equal(isOku(db, isId).hata_say, 1);
  assert.equal(isOku(db, isId).usd, 100);
  assert.deepEqual(adimlar(db, isId), []);
  await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  const r3 = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  assert.equal(r3.status, 503);
  assert.equal(r3.body.ariza, true);
  assert.equal(r3.body.iade, 1);
  const is = isOku(db, isId);
  assert.equal(is.durum, "ariza");
  assert.equal(is.ariza, "llm_busy");
  assert.equal(is.iade, 1);
  assert.equal(acikRezerv(db), 0);
  // arızalı işte sahne yazılmaz
  const s = await call(db, { is_id: isId, sahne: "cevap_1" }, { path: SAHNE });
  assert.equal(s.status, 409);
  assert.equal((await call(db, { is_id: isId })).body.ariza, "llm_busy");
});

test("iade: ayda en çok 2 iade (durum 1); üçüncü arıza yönetim incelemesine (durum 2)", async () => {
  const db = freshDb();
  const sonuc = [];
  for (let n = 0; n < 3; n++) {
    const isId = isEkle(db, { kodlar: null });
    db.prepare("UPDATE aivideo_pro_is SET hata_say = 2 WHERE is_id = ?").run(isId);
    const { f } = sahteFetch({ status: 500 });
    const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
    sonuc.push(r.body.iade);
    assert.equal(isOku(db, isId).iade, r.body.iade);
  }
  assert.deepEqual(sonuc, [1, 1, 2]);
  assert.deepEqual(iadeler(db, 2).map(r => r.durum), [1, 1, 2]);
  // başka kullanıcının sayacı ayrı
  const env = { AIVIDEO_F18: F18({ acik: "3" }) };
  const p = isEkle(db, { kullanici: 3 });
  db.prepare("UPDATE aivideo_pro_is SET hata_say = 2 WHERE is_id = ?").run(p);
  const r = await call(db, { is_id: p, sahne: "kapak" }, { who: "P", env, path: SAHNE, f: sahteFetch({ status: 500 }).f });
  assert.equal(r.body.iade, 1);
});

test("hata: faturasız 400 (llm_fail) da arıza sayacını artırır; 4xx ölçüm yazmaz", async () => {
  const db = freshDb();
  const isId = isEkle(db);
  const { f } = sahteFetch({ status: 400 });
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  assert.equal(r.status, 502);
  assert.equal(r.body.error, "llm_fail");
  assert.equal(isOku(db, isId).hata_say, 1);
  assert.equal(isOku(db, isId).usd, 0);
  assert.equal(kullanim(db, "avpro_sahne").length, 0);
});

test("idempotent: sürmekte olan adım (taze kilit) → 409 suruyor, fetch yok; bayat kilit devralınır", async () => {
  const db = freshDb();
  const isId = isEkle(db);
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 0, 'sahne:kapak:0', NULL, 0, ?)").run(isId, Date.now());
  const r = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f: HATA_YOK });
  assert.equal(r.status, 409);
  assert.equal(r.body.error, "suruyor");
  db.prepare("UPDATE aivideo_pro_adim SET zaman = ? WHERE is_id = ?").run(Date.now() - 10 * 60e3, isId);
  const { f } = sahteFetch(sahneAkis());
  const r2 = await call(db, { is_id: isId, sahne: "kapak" }, { path: SAHNE, f });
  assert.equal(r2.status, 200);
  assert.equal(r2.body.kod, KOD);
});

test("NDJSON: akis:true → bekle satırı + son satırı (kod)", async () => {
  const db = freshDb();
  const isId = isEkle(db);
  const { f } = sahteFetch(sahneAkis());
  const r = await call(db, { is_id: isId, sahne: "kapak", akis: true }, { path: SAHNE, f, ham: true });
  assert.equal(r.status, 200);
  assert.match(r.type, /ndjson/);
  const satir = r.metin.trim().split("\n").map(s => JSON.parse(s));
  assert.equal(satir[0].t, "bekle");
  const son = satir.at(-1);
  assert.equal(son.t, "son");
  assert.equal(son.kod, KOD);
});

test("yeniden deneme: taslak işte {tekrar} → yeni iş (kaynak_is, aynı girdi; vpux25: oto kaynağın biçiminde kilitli), kaynakta hak 2; ikinci deneme 409 deneme_yok", async () => {
  const db = freshDb();
  const k = isEkle(db, { durum: "taslak", deneme_hak: 1 });
  const { f } = sahteFetch(akis());
  const r = await call(db, { tekrar: k }, { path: YONET, f });
  assert.equal(r.status, 200);
  const yeni = isOku(db, r.body.is_id);
  assert.equal(yeni.kaynak_is, k);
  // vpux213 (Y6): yeni iş kabuk sürümünü yazar (kaynak eski iş: kabuksuz); vpux32b: ücretsiz tekrar kendi kanca adaylarını yazar (yeni tohum)
  const { kanca_aday, ...yg } = JSON.parse(yeni.girdi);
  // vpux39: yeni iş bugünkü kural sürümünü yazar (kaynak eski iş: kuralsız) → kalite kuralları yeni işte (vpux41: kural 3)
  assert.deepEqual(yg, { ...JSON.parse(isOku(db, k).girdi), bicim: "ikili_sec", kural: 3, kabuk: "kp1?v=4" }, "istem/dil/süre aynı, oto → kaynak proje biçimi (vpux43: yeni iş kabuk v3; vpux45: v4; video3 F2: kabuk bildirmeyen istek v4 kalır)");
  assert.equal(kanca_aday.length, 3);
  assert.equal(isOku(db, k).deneme_hak, 2);
  const r2 = await call(db, { tekrar: k }, { path: YONET, f: HATA_YOK });
  assert.equal(r2.status, 409);
  assert.equal(r2.body.error, "deneme_yok");
  // başkasının işi 404, hakkı olmayan iş 409
  const o = isEkle(db, { kullanici: 3, durum: "taslak", deneme_hak: 1 });
  assert.equal((await call(db, { tekrar: o }, { path: YONET })).status, 404);
  const h = isEkle(db, { durum: "bitti" });
  assert.equal((await call(db, { tekrar: h }, { path: YONET })).body.error, "deneme_yok");
  assert.equal((await call(db, { tekrar: "x" }, { path: YONET })).body.field, "tekrar");
});

test("yönetmen arızası: model reddi → iş 'ariza' + iade 1 (yanıt biçimi değişmez: 422 refused)", async () => {
  const db = freshDb();
  const { f } = sahteFetch(RED());
  const r = await call(db, GOVDE, { path: YONET, f });
  assert.equal(r.status, 422);
  assert.equal(r.body.error, "refused");
  const is = db.prepare("SELECT * FROM aivideo_pro_is").get();
  assert.equal(is.durum, "ariza");
  assert.equal(is.iade, 1);
  assert.equal(iadeler(db, 2).length, 1);
});

// ---- vpux23 (Y4): denetim taslağı güvenli: /pro/is metin ve sahne sızdırmaz, revize önceki projeyi taşımaz ----
const IS_YOL = "/gen/aivideo/pro/is";
const kotuProje = () => {
  const p = ikili();
  p.baslik = "Detaylar için www.ornek.com";                       // baglanti
  p.sahneler[1].metinler[1].metin = "Linke tıkla: https://ornek.com"; // baglanti (sahne metni)
  return p;
};

test("vpux23 Y4: denetim taslağında /pro/is sahne ve metin döndürmez; proje yalnız {baslik, bicim}, ihlal kodları tekil (TR)", async () => {
  const db = freshDb();
  const y = await call(db, GOVDE, { path: YONET, f: sahteFetch(akis(kotuProje())).f });
  assert.equal(y.status, 200);
  assert.equal(y.body.denetim.ok, false);
  // yönetmen yanıtı da denetimden geçmeyen metni taşımaz (ihlaller metinsiz denetim.hatalar'da)
  assert.deepEqual(y.body.proje, { baslik: "", bicim: "ikili_sec" });
  assert.equal(/ornek\.com|Linke tıkla|kutu seç/i.test(JSON.stringify(y.body)), false);
  const is = isOku(db, y.body.is_id);
  assert.deepEqual([is.durum, is.taslak_neden, is.deneme_hak], ["taslak", "denetim", 1]);
  const r = await call(db, { is_id: y.body.is_id }, { path: IS_YOL });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.sahneler, []);
  assert.deepEqual(r.body.proje, { baslik: "", bicim: "ikili_sec" }, "başlık ihlalliyse boş");
  assert.deepEqual(r.body.denetim_kodlari, ["baglanti"], "tekilleştirilmiş");
  assert.equal(r.body.deneme_hak, 1);
  assert.equal(r.body.taslak_neden, "denetim");
  assert.equal(/ornek\.com|Linke tıkla|taktiği dene|Kutu 1/i.test(JSON.stringify(r.body)), false, "hiçbir proje metni yanıtta yok");
});

test("vpux23 Y4: yalnız biçim kuralı çiğnenirse temiz başlık döner; kodlar tekil; proje silinmişse (30 gün) null + boş kod; öteki taslaklar sahneli", async () => {
  const db = freshDb();
  const p = ikili();
  p.secenekler = p.secenekler.slice(0, 3);   // ikili_sec 4/6/8/16 ister
  p.sahneler[0].secenekler = ["k1", "k2", "k3"];
  p.sahneler = p.sahneler.filter(s => s.id !== "cevap_4");
  p.sure_ms = 25000;
  const y = await call(db, GOVDE, { path: YONET, f: sahteFetch(akis(p)).f });
  assert.equal(isOku(db, y.body.is_id).taslak_neden, "denetim");
  const r = await call(db, { is_id: y.body.is_id }, { path: IS_YOL });
  assert.deepEqual(r.body.proje, { baslik: "1–4 arası bir kutu seç", bicim: "ikili_sec" });
  assert.deepEqual(r.body.denetim_kodlari, ["secenek_sayisi"]);
  assert.deepEqual(r.body.sahneler, []);
  // bozuk proje (kök düzeyde çok ihlal): kodlar tekil, başlık ve biçim gitmez
  const cok = { sema: "x", bicim: "yok", dil: "xx", baslik: "", kapanis: "", aciklama: 3, tohum: -1, palet: null, etiketler: null, karakterler: null, secenekler: null, sahneler: null, sure_ms: 0 };
  const k = isEkle(db, { durum: "taslak", proje: cok });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'denetim' WHERE is_id = ?").run(k);
  const rk = await call(db, { is_id: k }, { path: IS_YOL });
  assert.ok(rk.body.denetim_kodlari.length >= 3 && rk.body.denetim_kodlari.length <= 8, JSON.stringify(rk.body.denetim_kodlari));
  assert.equal(new Set(rk.body.denetim_kodlari).size, rk.body.denetim_kodlari.length, "tekil");
  assert.deepEqual(rk.body.proje, { baslik: "", bicim: null });
  // vpux22 saklama: proje NULL → proje null, kod yok, atmaz
  db.prepare("UPDATE aivideo_pro_is SET proje = NULL WHERE is_id = ?").run(k);
  const rn = await call(db, { is_id: k }, { path: IS_YOL });
  assert.equal(rn.status, 200);
  assert.deepEqual([rn.body.proje, rn.body.denetim_kodlari, rn.body.sahneler], [null, [], []]);
  // tur/eşik taslağı ve biten iş: sahneler ve proje aynen (davranış değişmez), denetim_kodlari alanı yok
  const t = isEkle(db, { durum: "taslak", kodlar: hepsiKod() });
  db.prepare("UPDATE aivideo_pro_is SET taslak_neden = 'tur' WHERE is_id = ?").run(t);
  const rt = await call(db, { is_id: t }, { path: IS_YOL });
  assert.deepEqual(rt.body.sahneler.map(s => s.id), SAHNE_IDLER);
  assert.equal(rt.body.proje.baslik, "1–4 arası bir kutu seç");
  assert.equal("denetim_kodlari" in rt.body, false);
});

test("vpux23 Y4: denetim taslağından revize önceki projeyi taşımaz (yalnız istem + not); ücretsiz tekrarı da; normal revize aynen", async () => {
  const db = freshDb();
  const y = await call(db, GOVDE, { path: YONET, f: sahteFetch(akis(kotuProje())).f });
  const k = y.body.is_id;
  const { istekler, f } = sahteFetch(akis());
  const r = await call(db, { revize: k, not: "Bağlantı olmasın, kapanış daha net" }, { path: YONET, f });
  assert.equal(r.status, 200);
  const u = istekler[0].body.messages.map(m => typeof m.content === "string" ? m.content : JSON.stringify(m.content)).join("\n");
  assert.equal(/onceki_proje/.test(u), false, "önceki proje bloğu yok");
  assert.equal(/ornek\.com|Linke tıkla/.test(u), false, "denetimden geçmeyen metin yönetmene dönmez");
  assert.match(u, /<kullanici_notu>\nBağlantı olmasın, kapanış daha net\n<\/kullanici_notu>/);
  assert.match(u, /<kullanici_istemi>\n1–4 arası bir kutu seç: pazarlama taktiği\n<\/kullanici_istemi>/);
  // revize işi tavanla taslağa düşerse ücretsiz tekrarı da önceki projeyi okumaz, notu yine taşır
  const rv = r.body.is_id;
  const env = { AIVIDEO_F18: F18({ acik: "", tavan: 0.000001 }) };
  await call(db, { is_id: rv, sahne: "kapak" }, { path: SAHNE, env });
  assert.equal(isOku(db, rv).deneme_hak, 1);
  const t = sahteFetch(akis());
  const r2 = await call(db, { tekrar: rv }, { path: YONET, f: t.f });
  assert.equal(r2.status, 200);
  const u2 = JSON.stringify(t.istekler[0].body.messages);
  assert.equal(/onceki_proje|ornek\.com/.test(u2), false);
  assert.match(u2, /Bağlantı olmasın/);
  // normal (bitmiş) işten revize: önceki proje bloğu yine gider
  const b = isEkle(db, { durum: "bitti" });
  const n = sahteFetch(akis());
  await call(db, { revize: b, not: "Daha hızlı tempo" }, { path: YONET, f: n.f });
  assert.match(JSON.stringify(n.istekler[0].body.messages), /onceki_proje/);
});

// ---- vpux25 (N1.2 c): oto işinin revizesi / ücretsiz tekrarı önceki projenin biçiminde kilitlenir ----
const sohbetProje = () => {
  const p = ikili();
  p.bicim = "sohbet"; p.secenekler = [];
  p.sahneler = [
    { id: "kapak", duzen: "kapak", sure_ms: 9000, metinler: [{ rol: "baslik", metin: "Müşteri indirim gününde yazıyor" }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
    { id: "mesaj", duzen: "sohbet", sure_ms: 15000, metinler: ["gelen", "giden", "gelen", "giden", "gelen", "giden"].map((rol, i) => ({ rol, metin: `Mesaj ${i + 1}` })), karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
    { id: "kapanis", duzen: "kapanis", sure_ms: 6000, metinler: [{ rol: "cta", metin: "Sen ne yazardın? Yorumla." }], karakterler: [], secenekler: [], yonerge: "", seslendirme: "" },
  ];
  return p;
};
const bicimSatiri = ist => JSON.stringify(ist.istekler[0].body.messages).split("\\n").find(x => x.startsWith("- bicim:"));

test("vpux25 revize: oto ile yapılmış Sohbet videosunun revizesi sohbet olarak kalır (girdi + istem satırı 'yalnız bu biçim'); model İkili seç döndürürse secilen_degil", async () => {
  const db = freshDb();
  const k = isEkle(db, { durum: "bitti", proje: sohbetProje() });
  assert.equal(JSON.parse(isOku(db, k).girdi).bicim, "oto");
  const s = sahteFetch(akis(sohbetProje()));
  const r = await call(db, { revize: k, not: "Kancayı güçlendir" }, { path: YONET, f: s.f });
  assert.equal(r.status, 200);
  assert.deepEqual(r.body.denetim, { ok: true, hatalar: [] });
  const g = JSON.parse(isOku(db, r.body.is_id).girdi);
  assert.equal(g.bicim, "sohbet");
  assert.equal(g.sure_sn, 30);
  assert.equal(bicimSatiri(s), "- bicim: sohbet (yalnız bu biçim)");
  // model biçimi değiştirirse denetim yakalar (taslak + ücretsiz deneme, sahneye geçmez)
  const s2 = sahteFetch(akis(ikili()));
  const r2 = await call(db, { revize: k, not: "Kancayı güçlendir" }, { path: YONET, f: s2.f });
  assert.deepEqual(r2.body.denetim.hatalar.map(h => h.kod), ["secilen_degil"]);
  assert.equal(isOku(db, r2.body.is_id).durum, "taslak");
});

test("vpux25 tekrar: oto + tur taslağı → kaynak projenin biçimi; denetim taslağında oto kalır (izinli listeyle); seçili biçimli girdi bayt bayt aynı", async () => {
  const db = freshDb();
  const k = isEkle(db, { durum: "taslak", deneme_hak: 1, proje: sohbetProje() });
  const s = sahteFetch(akis(sohbetProje()));
  const r = await call(db, { tekrar: k }, { path: YONET, f: s.f });
  assert.equal(r.status, 200);
  assert.equal(JSON.parse(isOku(db, r.body.is_id).girdi).bicim, "sohbet");
  assert.equal(bicimSatiri(s), "- bicim: sohbet (yalnız bu biçim)");
  // denetim taslağı: projesi geçerli sayılmaz → oto kalır, istem satırı izinli listeyi taşır
  const y = await call(db, GOVDE, { path: YONET, f: sahteFetch(akis({ ...ikili(), baslik: "Detay: www.ornek.com" })).f });
  assert.equal(isOku(db, y.body.is_id).taslak_neden, "denetim");
  const s2 = sahteFetch(akis());
  const r2 = await call(db, { tekrar: y.body.is_id }, { path: YONET, f: s2.f });
  assert.equal(r2.status, 200);
  assert.equal(JSON.parse(isOku(db, r2.body.is_id).girdi).bicim, "oto");
  // vpux31b: istem "1–4 arası bir kutu seç" güçlü ikili seç işareti → liste [ikili_sec, konu] (bekçi, aivideo-pro-oto.js)
  assert.equal(bicimSatiri(s2), "- bicim: oto (konuya göre sen seç; §1'e göre; yalnız şunlar: ikili_sec, konu)");
  // seçili biçimle açılmış iş: girdi değişmez (vpux32b: kanca adayları hariç — ücretsiz tekrar yeni tohumla yeni aday üretir, sıra aynı yerde)
  const yb = await call(db, { ...GOVDE, bicim: "ikili_sec" }, { path: YONET, f: sahteFetch(akis()).f });
  db.prepare("UPDATE aivideo_pro_is SET durum = 'taslak', deneme_hak = 1 WHERE is_id = ?").run(yb.body.is_id);
  const r3 = await call(db, { tekrar: yb.body.is_id }, { path: YONET, f: sahteFetch(akis()).f });
  const kancasiz = g => g.replace(/"kanca_aday":\[[^\]]*\],/, "");
  assert.equal(kancasiz(isOku(db, r3.body.is_id).girdi), kancasiz(isOku(db, yb.body.is_id).girdi));
  assert.match(isOku(db, r3.body.is_id).girdi, /"sure_sn":30,"kural":3,"kanca_aday":\["[a-z_]+","[a-z_]+","[a-z_]+"\],"kabuk"/);
});

test("vpux25 kilit + matris: eski oto girdisi 15 sn, kaynak proje burç → revize girdisi burc_izgara + 30 sn", async () => {
  const db = freshDb();
  const k = isEkle(db, { durum: "bitti" });
  const p = ikili(); p.bicim = "burc_izgara";
  db.prepare("UPDATE aivideo_pro_is SET proje = ?, girdi = ? WHERE is_id = ?").run(JSON.stringify(p), JSON.stringify({ istem: "Burçlar indirimde", bicim: "oto", dil: "tr", sure_sn: 15 }), k);
  const s = sahteFetch(akis());
  const r = await call(db, { revize: k, not: "Daha komik olsun" }, { path: YONET, f: s.f });
  assert.equal(r.status, 200);
  const g = JSON.parse(isOku(db, r.body.is_id).girdi);
  assert.deepEqual([g.bicim, g.sure_sn], ["burc_izgara", 30]);
  assert.match(JSON.stringify(s.istekler[0].body.messages), /- hedef_sure_sn: 30 /);
});

test("vpux25 /pro/is: oto denetim taslağının ihlal kodları izinli listeyle yeniden kurulur (bicim_izinsiz kaybolmaz)", async () => {
  const db = freshDb();
  const p = ikili(); p.bicim = "test";   // oto'da izinsiz beta (proje kuralları ayrıca bozuk olsa da biçim önce durur)
  const y = await call(db, GOVDE, { path: YONET, f: sahteFetch(akis(p)).f });
  assert.deepEqual(y.body.denetim.hatalar.map(h => h.kod), ["bicim_izinsiz"]);
  const r = await call(db, { is_id: y.body.is_id }, { path: "/gen/aivideo/pro/is" });
  assert.equal(r.status, 200);
  assert.equal(r.body.taslak_neden, "denetim");
  assert.deepEqual(r.body.denetim_kodlari, ["bicim_izinsiz"]);
  assert.deepEqual(r.body.proje, { baslik: "1–4 arası bir kutu seç", bicim: "test" });
  assert.deepEqual(r.body.sahneler, []);
});

test("vpux25 inceleme: /pro/is izinli listeyi açılışta saklanan listeyle kurar (ayar sonradan değişse de kodlar aynı); listesiz eski iş bugünkü ayarla", async () => {
  const db = freshDb();
  const p = ikili(); p.bicim = "test";
  // açılışta oto_beta açık: test izinli → biçim geçer, yalnız yapı kuralları kalır
  // vpux31b: istem mum testinin kalıbını anlatıyor (güçlü test işareti, ikili seçi kapsar) → oto_beta açıkken liste [test, konu]
  const ac = { AIVIDEO_F18: F18({ acik: "", oto_beta: true }) };
  const y = await call(db, { ...GOVDE, istem: "Bir kart seç, cevabı sonraki videoda" }, { path: YONET, f: sahteFetch(akis(p)).f, env: ac });
  const kod0 = y.body.denetim.hatalar.map(h => h.kod);
  assert.ok(kod0.length && !kod0.includes("bicim_izinsiz"), kod0.join());
  const g = JSON.parse(isOku(db, y.body.is_id).girdi);
  assert.deepEqual(g.oto_izinli, ["test", "konu"]);
  // ayar kapandıktan sonra da /pro/is aynı kodları kurar (bicim_izinsiz eklenmez)
  const r = await call(db, { is_id: y.body.is_id }, { path: "/gen/aivideo/pro/is" });
  assert.equal(r.status, 200);
  assert.ok(!r.body.denetim_kodlari.includes("bicim_izinsiz"), r.body.denetim_kodlari.join());
  // tekrar: eski liste taşınmaz, yeni işin listesi bugünkü ayarla yazılır; seçili biçimli işte liste hiç yok
  const t = await call(db, { tekrar: y.body.is_id }, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal(t.status, 200);
  // bugünkü ayar kapalı: beta test izinli değil, kapsanan ikili seç güçlü işaretiyle geri gelir
  assert.deepEqual(JSON.parse(isOku(db, t.body.is_id).girdi).oto_izinli, ["ikili_sec", "konu"]);
  const sb = await call(db, { ...GOVDE, bicim: "ikili_sec" }, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal("oto_izinli" in JSON.parse(isOku(db, sb.body.is_id).girdi), false);
  // listesiz eski iş (vpux25 öncesi girdi): bugünkü ayar (kapalı) → bicim_izinsiz
  const { oto_izinli: _x, ...eski } = g;
  db.prepare("UPDATE aivideo_pro_is SET girdi = ? WHERE is_id = ?").run(JSON.stringify(eski), y.body.is_id);
  const r2 = await call(db, { is_id: y.body.is_id }, { path: "/gen/aivideo/pro/is" });
  assert.deepEqual(r2.body.denetim_kodlari, ["bicim_izinsiz"]);
});

// ---- vpux34 (YOL vpux34-2/5): bayat yönetmen → zaman aşımı arızası + iade (tek kez), temas yazımı (en sık 30 sn), göç 0059 ----
const { PRO_KILIT_MS, yonetmenBayatKapat, yonetmenBayatMi, ARIZA_ZAMAN } = await import("./aivideo-pro.js");
const { TEMAS_ARALIK, ACIK_DURUM, temasGerek } = await import("./aivideo-pro-is.js");
const { imzala } = await import("./aivideo-pro-sayfa.js");
const { d1, callHam, png, ozet } = await import("./aivideo-pro-test-ortam.mjs");
// kesilen yönetmen işi: proje NULL, açılıştan ms önce
const yonetmenIs = (db, ms, kullanici = 2) => {
  const id = isEkle(db, { durum: "yonetmen", kullanici });
  db.prepare("UPDATE aivideo_pro_is SET proje = NULL, olusturma = ? WHERE is_id = ?").run(Date.now() - ms, id);
  return id;
};
const rezervEkle = (db, { uid = 2, basOnce, bitti = 0, adim = 0 }) => db.prepare("INSERT INTO aivideo_pro_rezerv (user_id, day, bas, musd, bitti, adim) VALUES (?, '2026-12-25', ?, 0, ?, ?)")
  .run(uid, Date.now() - basOnce, bitti, adim);

test("vpux34 bayat yönetmen: 300 sn'yi aşan, projesiz, rezervsiz iş /pro/is'te 'ariza' (zaman) + iade 1; ikinci ve eşzamanlı çağrıda iade tek kez", async () => {
  assert.equal(PRO_KILIT_MS, 300000, "kilit süresi değişmez");
  const db = freshDb();
  const id = yonetmenIs(db, PRO_KILIT_MS + 1000);
  rezervEkle(db, { basOnce: PRO_KILIT_MS + 1000 });   // yarıda ölen worker'ın açık kalan rezervi (bas eski): kilit düşmüş
  const [r1, r2] = await Promise.all([call(db, { is_id: id }), call(db, { is_id: id })]);
  for (const r of [r1, r2]) { assert.equal(r.status, 200); assert.equal(r.body.durum, "ariza"); assert.equal(r.body.ariza, ARIZA_ZAMAN); assert.equal(r.body.iade, 1); }
  const r3 = await call(db, { is_id: id });
  assert.equal(r3.body.durum, "ariza");
  const is = isOku(db, id);
  assert.equal(is.durum, "ariza"); assert.equal(is.ariza, "zaman"); assert.equal(is.iade, 1); assert.ok(is.bitis > 0);
  assert.deepEqual(iadeler(db, 2).map(x => [x.is_id, x.neden, x.durum]), [[id, "zaman", 1]], "iade/inceleme kaydı tam bir kez");
  // yardımcı doğrudan: kapanmış işte 0 (koşullu UPDATE)
  assert.equal(await yonetmenBayatKapat({ db: d1(db) }, { ...is, durum: "yonetmen", proje: null }, 2), 0);
  assert.equal(iadeler(db, 2).length, 1);
});

test("vpux34 bayat yönetmen: kapanmayanlar — 300 sn dolmadı, son 300 sn'de yönetmen rezervi açıldı (açık ya da kapanmış: onarım/az önce bitti), projeli iş, sahne aşaması; başka kullanıcının rezervi engellemez", async () => {
  const db = freshDb();
  const taze = yonetmenIs(db, PRO_KILIT_MS - 5000);
  assert.equal((await call(db, { is_id: taze })).body.durum, "yonetmen");
  const onarim = yonetmenIs(db, PRO_KILIT_MS + 200000);
  rezervEkle(db, { basOnce: 60000 });   // onarım turu bas'ı yeniledi (kilit onarım başından)
  assert.equal((await call(db, { is_id: onarim })).body.durum, "yonetmen");
  db.prepare("UPDATE aivideo_pro_rezerv SET bitti = 1").run();   // rezerv az önce kapandı, yönetmen yazımı birazdan
  assert.equal((await call(db, { is_id: onarim })).body.durum, "yonetmen");
  db.prepare("UPDATE aivideo_pro_rezerv SET bas = ?").run(Date.now() - PRO_KILIT_MS - 1);
  rezervEkle(db, { basOnce: 1000, adim: 1 });   // adım rezervi (sahne/eleştiri) yönetmen kilidi değil
  rezervEkle(db, { uid: 3, basOnce: 1000 });    // başkasının yönetmeni
  assert.equal((await call(db, { is_id: onarim })).body.durum, "ariza");
  const projeli = isEkle(db, { durum: "yonetmen" });
  db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(Date.now() - PRO_KILIT_MS - 9000, projeli);
  assert.equal(yonetmenBayatMi(isOku(db, projeli)), false);
  assert.equal((await call(db, { is_id: projeli })).body.durum, "yonetmen");
  const sahne = isEkle(db, { durum: "sahne" });
  db.prepare("UPDATE aivideo_pro_is SET olusturma = ? WHERE is_id = ?").run(Date.now() - 2 * PRO_KILIT_MS, sahne);
  assert.equal((await call(db, { is_id: sahne })).body.durum, "sahne");
  assert.deepEqual(iadeler(db, 2).map(x => x.is_id), [onarim]);
});

test("vpux34 bayat yönetmen: aylık 2 iade sınırı aynen (üçüncüsü yönetim incelemesi, durum 2); hak/iade politikası değişmez", async () => {
  const db = freshDb();
  const l = [];
  for (let i = 0; i < 3; i++) { const id = yonetmenIs(db, PRO_KILIT_MS + 1000 + i); l.push(id); await call(db, { is_id: id }); }
  assert.deepEqual(l.map(id => isOku(db, id).iade), [1, 1, 2]);
});

test("vpux34 yonet: yönetmen yanıtı geldiğinde iş bu arada kapatıldıysa (bayat/silme) yazılmaz, arıza geri alınmaz; yanıt llm_timeout", async () => {
  const db = freshDb();
  const { f: f0 } = sahteFetch(akis());
  const f = async (u, i) => { db.prepare("UPDATE aivideo_pro_is SET durum = 'ariza', ariza = 'zaman'").run(); return f0(u, i); };
  const r = await call(db, GOVDE, { path: YONET, f });
  assert.equal(r.status, 503);
  assert.equal(r.body.error, "llm_timeout");
  const is = db.prepare("SELECT * FROM aivideo_pro_is").get();
  assert.equal(is.durum, "ariza"); assert.equal(is.proje, null);
  assert.equal(acikRezerv(db), 0);
  // normal akış: yazım aynen (durum sahne)
  const db2 = freshDb();
  const y = await call(db2, GOVDE, { path: YONET, f: sahteFetch(akis()).f });
  assert.equal(y.status, 200); assert.equal(isOku(db2, y.body.is_id).durum, "sahne");
});

test("vpux34 temas: /pro/is, /pro/sahne, /pro/sayfa süren işe temas yazar; eski satırda NULL hata vermez; bitmiş işe yazılmaz", async () => {
  assert.equal(TEMAS_ARALIK, 30000);
  assert.deepEqual(ACIK_DURUM, ["yonetmen", "sahne", "tur"]);
  const db = freshDb();
  const sahne = isEkle(db, { durum: "sahne", kodlar: { kapak: KOD } }), bitti = isEkle(db, { durum: "bitti" });
  assert.equal(isOku(db, sahne).temas, null, "0059 sonrası eski satır: NULL");
  assert.equal(isOku(db, sahne).arka, 0);
  const t0 = Date.now();
  assert.equal((await call(db, { is_id: sahne })).status, 200);
  assert.ok(isOku(db, sahne).temas >= t0);
  assert.equal((await call(db, { is_id: bitti })).status, 200);
  assert.equal(isOku(db, bitti).temas, null, "bitmiş işe temas yazılmaz");
  // /pro/sahne (kayıtlı kod, LLM yok)
  db.prepare("UPDATE aivideo_pro_is SET temas = NULL WHERE is_id = ?").run(sahne);
  assert.equal((await call(db, { is_id: sahne, sahne: "kapak" }, { path: SAHNE })).status, 200);
  assert.ok(isOku(db, sahne).temas >= t0);
  // /pro/sayfa: iş henüz turda değil → 409 durum; temas yine yazılır (LLM yok)
  db.prepare("UPDATE aivideo_pro_is SET temas = NULL WHERE is_id = ?").run(sahne);
  const p = png(512);
  const s = await callHam(db, p, { is: sahne, tur: "1", imza: await imzala({ GEN_SALT: "s" }, sahne, 1, ozet(p)) });
  assert.equal(s.status, 409);
  assert.ok(isOku(db, sahne).temas >= t0);
  assert.equal(temasGerek({ durum: "tur", temas: null }), true);
  assert.equal(temasGerek({ durum: "tur", temas: Date.now() - 1000 }), false);
  assert.equal(temasGerek({ durum: "bitti", temas: null }), false);
});

test("vpux34 temas: 3 sn'lik yoklamada en çok 1 yazım / 30 sn (sahte saat; 0–60 sn arası 21 okuma → 2 yazım: 0 ve 33. sn, UPDATE sayısıyla)", async () => {
  const db = freshDb();
  const id = isEkle(db, { durum: "tur", kodlar: hepsiKod() });
  const D = d1(db), yazimlar = [];
  const sayan = { prepare: sql => { const st = D.prepare(sql); return /^UPDATE aivideo_pro_is SET temas/.test(sql) ? { ...st, bind: (...a) => { const b = st.bind(...a); return { ...b, run: () => { yazimlar.push(a[0]); return b.run(); } }; } } : st; }, batch: D.batch };
  const gercek = Date.now;
  let t = gercek();
  Date.now = () => t;
  try {
    for (let i = 0; i <= 20; i++) { const r = await call(db, { is_id: id }, { env: { DB: sayan } }); assert.equal(r.status, 200); t += 3000; }
  } finally { Date.now = gercek; }
  assert.equal(yazimlar.length, 2, "21 okumada yazım sayısı");
  assert.equal(yazimlar[1] - yazimlar[0], 33000, "ikinci yazım ilk yazımdan 30 sn sonraki ilk okumada");
});

test("vpux34 gorulmedi: sahibi /pro/is ile açınca NULL (bitmiş işte de); temas taze olsa da temizlenir; NULL'da yazım yok", async () => {
  const db = freshDb();
  const bitti = isEkle(db, { durum: "bitti" }), tur = isEkle(db, { durum: "tur", kodlar: hepsiKod() });
  db.prepare("UPDATE aivideo_pro_is SET gorulmedi = 123, temas = ?").run(Date.now());
  await call(db, { is_id: bitti }); await call(db, { is_id: tur });
  assert.equal(isOku(db, bitti).gorulmedi, null); assert.equal(isOku(db, tur).gorulmedi, null);
  assert.equal(isOku(db, bitti).temas > 0, true, "temas elle konuldu; bitmiş işte değişmez");
  // başkasının işi okunamaz → onunki kalır
  const onun = isEkle(db, { kullanici: 3, durum: "bitti" });
  db.prepare("UPDATE aivideo_pro_is SET gorulmedi = 5 WHERE is_id = ?").run(onun);
  assert.equal((await call(db, { is_id: onun })).status, 404);
  assert.equal(isOku(db, onun).gorulmedi, 5);
});

test("vpux34 göç öncesi (0059 yok): süren işte /pro/is ve /pro/sahne 503 migration_pending; bitmiş işte /pro/is, liste ve silme çalışır", async () => {
  const db = freshDb({ arka: false });
  const sahne = isEkle(db, { durum: "sahne", kodlar: { kapak: KOD } }), bitti = isEkle(db, { durum: "bitti" });
  for (const r of [await call(db, { is_id: sahne }), await call(db, { is_id: sahne, sahne: "kapak" }, { path: SAHNE })]) {
    assert.equal(r.status, 503); assert.equal(r.body.error, "migration_pending");
  }
  assert.equal((await call(db, { is_id: bitti })).status, 200);
  const l = await call(db, {}, { path: "/gen/aivideo/pro/liste" });
  assert.equal(l.status, 200); assert.equal(l.body.isler.length, 2);
  assert.equal((await call(db, { is_id: bitti }, { path: "/gen/aivideo/pro/sil" })).status, 200);
  // bayat yönetmen kapanışı yeni sütun istemez
  const y = yonetmenIs(db, PRO_KILIT_MS + 1000);
  const r = await call(db, { is_id: y });
  assert.equal(r.status, 200); assert.equal(r.body.durum, "ariza");
});

test("vpux34 CPU: /pro/is (süren iş, temas yazımı) ve bayat yönetmen kapanışı medyanı ≤ 10 ms (D1 sahtesi dahil, ısınmadan sonra)", async () => {
  const db = freshDb();
  // ana iş parçacığı CPU saati; turda 5 ısınma + 20 örnek (medyan = sıralı [10]), 3 turun en iyisi, bütçe aşılırsa en çok 3 yeniden ölçüm (test-sure.mjs)
  const tur = isEkle(db, { durum: "tur", kodlar: hepsiKod() });
  const temas = () => { db.prepare("UPDATE aivideo_pro_is SET temas = NULL WHERE is_id = ?").run(tur); return call(db, { is_id: tur }); };
  const { medyan: m1 } = await butceOlc(temas, { isinma: 5, ornek: 20, kosul: s => s.medyan <= 10 });
  // bayat yönetmen işi bir kez kapanır: her tur kendi 25 işini kurar ve sonunda siler (ölçüm dışında; tablo her turda aynı boyda)
  const sil = db.prepare("DELETE FROM aivideo_pro_is WHERE is_id = ?");
  const { medyan: m2 } = await butce(async () => {
    const idler = Array.from({ length: 25 }, (_, i) => yonetmenIs(db, PRO_KILIT_MS + 1000 + i));
    for (let i = 0; i < 5; i++) await call(db, { is_id: idler[i] });
    const o = await ornekle(i => call(db, { is_id: idler[5 + i] }), { ornek: 20 });
    for (const id of idler) sil.run(id);
    return o;
  }, { kosul: s => s.medyan <= 10 });
  assert.ok(m1 <= 10, "is " + m1); assert.ok(m2 <= 10, "bayat " + m2);
});
