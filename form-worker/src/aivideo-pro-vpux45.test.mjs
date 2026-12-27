// node --test src/aivideo-pro-vpux45.test.mjs — vpux45 (canlı ilk koşu 27.12, gün akışı: eleştiri 6 → 6 → 7 → 7; an_1'de saat hapı 3 tur zaman
// çizgisinin üstüne bindi, eleştirmen "yeniden"i hiç kullanmadı ve son tur "güvenli bir yama yazamadım" dedi; kapanışta CTA uyarı notundan küçük;
// kapakta soluk pembe alt yazı):
//   (1) kp1?v=4 zamanCizgisi saat yuvası (kabuk testleri apps/smc-sahne/test/kabuk.test.mjs; burada sahne yazarı kuralı avps6);
//   (2) sunucu otomatik yeniden: aynı sahne iki tur üst üste notta + puan artmadı ("tekrar") ya da yama yazılamadı ("yamasiz") → sahne yazarı
//       baştan yazar (eleştirmen isteğiyle aynı yol, avpro_yeniden, deneme sayacı, turda ≤ KAPI_MAX); eleştirmen istemi avpe8 kuralı söyler;
//   (3) kapanış hiyerarşisi (N kuralı + ölçüm ck) ve (4) okunur kontrast (O kuralı + ölçüm kd) → kurallar 'sahne' → Sonnet kapısı.
// D1 yerine node:sqlite; gerçek ağ/LLM yok (kayıtlı biçimli sahte SSE); kredi harcanmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { freshDb, call, callHam, sahteFetch, HATA_YOK, akis, isEkle, isOku, kullanim, hepsiKod, png, ozet, KOD, sahneAkis } from "./aivideo-pro-test-ortam.mjs";
import { butceOlc } from "./test-sure.mjs";
const K = await import("./aivideo-pro-kapi.js");
const E = await import("./aivideo-pro-elestir.js");
const { PRO_SAHNE_SURUM, PRO_SAHNE_EK, SAHNE_DENEME_MAX } = await import("./aivideo-pro-sahne.js");
const { PRO_DOC, PRO_KABUK_V } = await import("./aivideo-pro-kutuphane-doc.js");

const IMZA = "/gen/aivideo/pro/imza";
const KOD3 = KOD.replace("var n=12", "var n=15");
const sahneSatir = (db, isId, s) => ({ ...db.prepare("SELECT kod, deneme, yedek FROM aivideo_pro_sahne WHERE is_id = ? AND sahne = ?").get(isId, s) });
const adim = (db, isId, tur, a) => { const r = db.prepare("SELECT sonuc FROM aivideo_pro_adim WHERE is_id = ? AND tur_no = ? AND adim = ?").get(isId, tur, a); return r ? JSON.parse(r.sonuc ?? "null") : undefined; };
const turIs = (db, o = {}) => isEkle(db, { durum: "tur", kodlar: hepsiKod(), ...o });
const elestiri = (o = {}) => akis({ bitti: false, puan: 6, notlar: "Kare 3 boş.", yamalar: [], icerik: { kanca: 6, deger: 6, konu: 7, istek: 6 }, yeniden: [], ...o });
const imza = (db, isId, tur, bayt, govde = {}, o = {}) => call(db, { is_id: isId, tur_no: tur, sha256: ozet(bayt), ...govde }, { path: IMZA, ...o });
const S = (deneme = 1) => ["kapak", "cevap_1", "cevap_2", "cevap_3", "cevap_4", "kapanis"].map(id => ({ id, kod: KOD, deneme, yedek: false }));
const IDLER = ["kapak", "cevap_1", "cevap_2", "cevap_3", "cevap_4", "kapanis", "an_1", "an_10"];
const yamaIstem = o => JSON.stringify(o.body.messages[0].content);

// ============================================================ istemler ============================================================
test("avps6: M kuralı hapı zaman çizgisinin kendi yuvasına çizdirir (alan yok, elle konum yok); N kapanış hiyerarşisi; O okunur kontrast; PRO_DOC örneği o.saat ile, kabuk v4", () => {
  assert.equal(PRO_SAHNE_SURUM, "avps6");
  assert.equal(PRO_KABUK_V, "4");
  for (const k of ["{t: t, saat: ust, onceki: y.veri.pro.onceki_saat, akis: …}", "hapı kendi yuvasına çizer (alan verme; hapı ayrıca y.pro.saat ile çizme, konumunu elle hesaplama; ikisi üst üste binmez)",
    "duraklar yoksa hap y.pro.saat(c, ust, x, y, boy, {tur: 'hap'", "zaman çizgisinin döndürdüğü alt sınırın altında",
    "N. duzen \"kapanis\": rol \"cta\" sahnenin en baskın yazısıdır (en büyük ve en kalın, 72–96 * u, ağırlık 800",
    "rol \"not\" (uyarı ya da feragat) varsa ondan açıkça küçük ve sade (en çok cta boyunun yarısı, ağırlık 500, altta, yine okunur)",
    "O. Her yazı zeminiyle okunur kontrastta: küçük yazı en az 4,5:1, büyük yazı (en az 65 * u, kalınsa 50 * u) en az 3:1",
    "Yazıyı globalAlpha ile soldurma", "açık vurgu rengini (pembe, sarı gibi) açık zeminde küçük yazıda kullanma"]) assert.ok(PRO_SAHNE_EK.includes(k), k);
  assert.ok(!PRO_SAHNE_EK.includes("saat hapını onun döndürdüğü kutunun altına koy"), "canlıda 3 tur binen elle yerleşim kuralı kalktı");
  assert.ok(PRO_DOC.includes("saat: {x, y, w, h}") && PRO_DOC.includes("{t: t, saat: v.saat, onceki: v.onceki_saat"));
  assert.ok(PRO_SAHNE_EK.length <= 16384, "sahne eki ≤ 16 KB: " + PRO_SAHNE_EK.length);
});

test("avpe8: eleştirmen 'güvenli yama yazamıyorsan ya da sorun önceki turda da vardıysa yeniden iste' kuralını ve yeni sayaçları (kd, uc, ck) bilir; avpe7 kuralları aynen", () => {
  assert.equal(E.PRO_ELESTIRI_SURUM, "avpe8");
  assert.match(E.ELESTIRI_SISTEM, /Bir sahneye güvenli bir yama yazamıyorsan \(konumlar kodla birebir eşleşmiyor, düzeltme birçok satırı değiştiriyor\) ya da aynı sorun önceki turda da vardı ve yamayla düzelmedi, o sahneyi yamalamaya çalışma: id'sini "yeniden"e yaz/);
  assert.match(E.ELESTIRI_SISTEM, /Sunucu da iki tur üst üste notta geçip puanı artmayan ya da yama yazılamayan sahneyi kendiliğinden yeniden yazdırır\./);
  assert.match(E.ELESTIRI_SISTEM, /kd = zeminle kontrastı düşük metin .* uc = saat ile zaman çizgisi üst üste, ck = kapanışta CTA yazısı uyarı notundan büyük değil\./);
  assert.match(E.ELESTIRI_SISTEM, /<kodlar>'da yeniden="0" işaretli sahne baştan yazılamaz \(hakkı bitti\): onu "yeniden"e yazma, yamayla düzelt\./);
  assert.match(E.ELESTIRI_SISTEM, /Yamayla düzelen sorun için "yeniden" kullanma; gerek yoksa boş liste\./);
});

// ============================================================ ölçüm → kapı ============================================================
test("kp1?v=4 ölçümü kapı adayıdır: kd → kontrast, uc → cakisma, ck → cta_kucuk (sabit neden cümleleri); 0, eksi, sayı olmayan yok sayılır", () => {
  const m = K.kuralSahne({ sahne: [{ s: "kapak", kd: 1 }, { s: "cevap_1", uc: 2 }, { s: "kapanis", ck: 1, kd: 3 }, { s: "cevap_2", kd: 0, uc: -1, ck: "1" }] });
  assert.deepEqual([...m.entries()].map(([id, x]) => [id, x.neden]), [["kapak", ["kontrast"]], ["cevap_1", ["cakisma"]], ["kapanis", ["kontrast", "cta_kucuk"]]]);
  const a = K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "kapak", kd: 1 }, { s: "kapanis", ck: 1 }] } });
  assert.deepEqual(a.map(x => [x.id, x.kaynak, x.neden]), [["kapak", "kapi", ["kontrast"]], ["kapanis", "kapi", ["cta_kucuk"]]]);
  assert.match(K.kapiNeden(a[0]), /^bir metin zeminiyle düşük kontrastta \(küçük yazıda 4,5:1, büyük yazıda 3:1 altı\); yazıyı globalAlpha ile soldurma/);
  assert.match(K.kapiNeden(a[1]), /^kapanışta CTA yazısı uyarı notundan büyük değil; CTA en büyük ve en kalın yazı olmalı/);
  assert.match(K.kapiNeden({ id: "cevap_1", neden: ["cakisma"], ikon: [] }), /^saat hapı zaman çizgisinin üstüne biniyor; hapı ayrıca çizme, y\.pro\.zamanCizgisi'ne saat seçeneğiyle ver/);
});

test("pembe kapak alt yazısı (kontrast ihlali, kd) uçtan uca: imza → Sonnet kapısı kapak'ı baştan yazar (avpro_kapi, deneme sayacı) → yeniden_ciz", async () => {
  const db = freshDb(), isId = turIs(db), p1 = png(4096, 41);
  const KURAL = { kare: 12, cizilemeyen: [], red: [], boyut: 4096, sahne: [{ s: "kapak", kare: 3, ms: 0, ka: 0, iy: 0, ad: [], at: 0, bos: 0, n: "", kd: 1, uc: 0, ck: 0 }] };
  const s = sahteFetch(sahneAkis(KOD3));
  const r = await imza(db, isId, 1, p1, { onar: 1, kurallar: KURAL }, { f: s.f });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.deepEqual([r.body.yeniden_ciz, r.body.onarilan], [true, ["kapak"]]);
  assert.equal(s.istekler[0].body.model, "claude-sonnet-5-5");
  assert.ok(yamaIstem(s.istekler[0]).includes("bir metin zeminiyle düşük kontrastta"), "neden sahne yazarına gider");
  assert.deepEqual(sahneSatir(db, isId, "kapak"), { kod: KOD3, deneme: 2, yedek: 0 });
  assert.equal(kullanim(db, K.KAPI_OZELLIK).length, 1);
  assert.deepEqual(adim(db, isId, 1, K.KAPI_ADIM), [{ id: "kapak", kaynak: "kapi", neden: ["kontrast"], ok: true }]);
});

test("kapanışta CTA nottan küçük (ck) ve saat/zaman çizgisi çakışması (uc) aynı turda: ikisi de kapıda (≤ KAPI_MAX), sahne yazarına kendi cümlesi", async () => {
  const db = freshDb(), isId = turIs(db), p1 = png(4096, 42);
  const KURAL = { kare: 12, cizilemeyen: [], red: [], boyut: 4096, sahne: [{ s: "cevap_1", kare: 2, uc: 1 }, { s: "kapanis", kare: 2, ck: 1 }] };
  const s = sahteFetch(sahneAkis(KOD3), sahneAkis(KOD3));
  const r = await imza(db, isId, 1, p1, { onar: 1, kurallar: KURAL }, { f: s.f });
  assert.deepEqual(r.body.onarilan.sort(), ["cevap_1", "kapanis"]);
  const metin = s.istekler.map(yamaIstem).join("\n");
  assert.ok(metin.includes("saat hapı zaman çizgisinin üstüne biniyor") && metin.includes("kapanışta CTA yazısı uyarı notundan büyük değil"));
});

// ============================================================ otomatik yeniden (saf) ============================================================
test("otoYeniden 'tekrar': sahne iki turun notunda + puan artmadı → aday (son notta anılma sırası); puan arttıysa yok; id sınırı (an_1 ≠ an_10); önceki tur yoksa yalnız yamasız kuralı", () => {
  const yama = { uygulanan: [0, 1] };
  const e0 = { puan: 6, notlar: "an_1: saat hapı zaman çizgisinin üstüne biniyor. kapak alt yazısı soluk." };
  const e1 = { puan: 6, notlar: "kapak düzeldi. an_1'de saat hapı hâlâ zaman çizgisinin üstünde. an_10 iyi.", yamalar: [{ sahne: "an_1" }, { sahne: "kapak" }] };
  assert.deepEqual(K.otoYeniden({ idler: IDLER, e1, y1: yama, e0 }), [{ id: "kapak", neden: "tekrar" }, { id: "an_1", neden: "tekrar" }]);
  assert.deepEqual(K.otoYeniden({ idler: IDLER, e1: { ...e1, puan: 7 }, y1: yama, e0 }), [], "puan arttı: yamalar işliyor");
  assert.deepEqual(K.otoYeniden({ idler: IDLER, e1: { ...e1, puan: 5 }, y1: yama, e0 }).map(x => x.id), ["kapak", "an_1"], "puan düştü de sayılır");
  const e0b = { puan: 6, notlar: "an_10 boş." };
  assert.deepEqual(K.otoYeniden({ idler: IDLER, e1: { puan: 6, notlar: "an_1 boş.", yamalar: [{ sahne: "an_1" }] }, y1: { uygulanan: [0] }, e0: e0b }), [], "an_10 notu an_1 sayılmaz");
  assert.deepEqual(K.otoYeniden({ idler: IDLER, e1, y1: yama, e0: null }), [], "tur 2: önceki tur yok, iki sahneye de yama uygulandı");
  assert.deepEqual(K.otoYeniden({ idler: IDLER, e1: { puan: 6, notlar: "" }, y1: null, e0 }), [], "not yok");
  assert.deepEqual(K.otoYeniden({ idler: ["<x>", 5, "an_1"], e1: { puan: 6, notlar: "an_1 kötü <x>" }, y1: { uygulanan: [] }, e0: null }), [{ id: "an_1", neden: "yamasiz" }], "biçimsiz id yok sayılır");
});

test("otoYeniden 'yamasiz': o turda hiç yama uygulanmadı ya da not 'yama yazamadım' diyor → notta anılan ve yaması uygulanmayan sahne aday; yamalı sahne aday değil", () => {
  const canli = { puan: 7, notlar: "Son tur. an_1'de saat hapı zaman çizgisinin üstüne biniyor. an_3'te başlık farklı. Konumlar kodla birebir eşleşmediği için güvenli bir yama yazamadım.", yamalar: [{ sahne: "an_3" }] };
  assert.deepEqual(K.otoYeniden({ idler: ["kapak", "an_1", "an_3"], e1: canli, y1: { uygulanan: [0] }, e0: null }), [{ id: "an_1", neden: "yamasiz" }], "canlı 4. tur notu: an_3 yamalı");
  assert.deepEqual(K.otoYeniden({ idler: ["an_1", "an_3"], e1: { ...canli, notlar: "an_1 ve an_3 küçük." }, y1: { uygulanan: [] }, e0: null }).map(x => x.id), ["an_1", "an_3"], "hiç yama uygulanmadı");
  assert.deepEqual(K.otoYeniden({ idler: ["an_1", "an_3"], e1: { ...canli, notlar: "an_1 ve an_3 küçük." }, y1: null, e0: null }).map(x => x.id), ["an_1", "an_3"], "yama kaydı yok");
  assert.deepEqual(K.otoYeniden({ idler: ["an_1", "an_3"], e1: { ...canli, notlar: "an_1 küçük, düzeltildi." }, y1: { uygulanan: [0] }, e0: null }), [], "yama uygulandı ve not yamasızlık demiyor");
  for (const t of ["an_1 için yama yazılamadı.", "an_1 yamalayamadım.", "an_1 yamayla düzelmedi.", "an_1: I could not write a safe patch."])
    assert.deepEqual(K.otoYeniden({ idler: ["an_1", "an_3"], e1: { ...canli, notlar: t }, y1: { uygulanan: [0] }, e0: null }).map(x => x.id), ["an_1"], t);
  for (const t of ["an_1 yama yazdım.", "an_1 yamalar uygulandı.", "an_1 metin yazılamadı ama sığdı."]) assert.ok(!K.YAMASIZ_RE.test(t), t);
  // tekrar ile yamasız aynı sahnede: tek kayıt ("tekrar" önce)
  const e0 = { puan: 7, notlar: "an_1 binme." };
  assert.deepEqual(K.otoYeniden({ idler: ["an_1", "an_3"], e1: canli, y1: { uygulanan: [0] }, e0 }), [{ id: "an_1", neden: "tekrar" }]);
});

test("kapiAday oto: eleştirmenin açık isteği önce, sonra otomatik yeniden, sonra ölçüm ihlali; en çok KAPI_MAX; hakkı biten sahne yok; kaynak 'oto' ve notlu cümle", () => {
  const oto = [{ id: "cevap_3", neden: "tekrar" }, { id: "cevap_1", neden: "yamasiz" }];
  assert.equal(K.KAPI_MAX, 2);
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "kapak", kd: 1 }] }, oto }).map(a => [a.id, a.kaynak, a.neden.join("+")]),
    [["cevap_3", "oto", "tekrar"], ["cevap_1", "oto", "yamasiz"]]);
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: null, yeniden: ["cevap_1"], oto }).map(a => [a.id, a.kaynak, a.neden.join("+")]),
    [["cevap_1", "yeniden", "elestiri"], ["cevap_3", "oto", "tekrar"]], "eleştirmen isteği öncelikli; aynı sahnede tek kayıt");
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: { sahne: [{ s: "cevap_2", n: "calisma" }, { s: "cevap_3", ck: 1 }] }, oto }).map(a => [a.id, a.kaynak, a.neden.join("+")]),
    [["cevap_2", "kapi", "calisma"], ["cevap_3", "oto", "tekrar+cta_kucuk"]], "çalışma hatası en önde; oto sahnenin ölçüm nedeni de gider");
  assert.deepEqual(K.kapiAday({ sahneler: S(SAHNE_DENEME_MAX), kurallar: null, oto }), [], "deneme hakkı bitti");
  assert.deepEqual(K.kapiAday({ sahneler: S(), kurallar: null, oto: [{ id: "yok", neden: "tekrar" }, { id: "cevap_1", neden: "uydurma" }, null] }), [], "projede yok / bilinmeyen neden");
  const n = "cevap_3: saat hapı zaman çizgisinin üstünde <b>. kapak iyi.";
  assert.match(K.kapiNeden({ id: "cevap_3", neden: ["tekrar"], ikon: [] }, n),
    /^bu sahnedeki sorun iki eleştiri turunda üst üste notta geçti ve yamayla düzelmedi \(puan artmadı\); sahne baştan yazılıyor; eleştirmenin notu \(yalnız cevap_3 ile ilgili kısmını uygula\): "cevap_3: saat hapı zaman çizgisinin üstünde  b \."$/);
  assert.match(K.kapiNeden({ id: "cevap_1", neden: ["yamasiz", "kontrast"], ikon: [] }, "cevap_1 soluk."),
    /^kalite eleştirmeni bu sahneye güvenli bir yama yazamadı \(konumlar kodla eşleşmedi\); sahne baştan yazılıyor; eleştirmenin notu \(yalnız cevap_1 ile ilgili kısmını uygula\): "cevap_1 soluk\."; bir metin zeminiyle düşük kontrastta/);
});

// ============================================================ otomatik yeniden (uçtan uca) ============================================================
test("aynı not iki tur + puan artmadı uçtan uca: tur 1 ve tur 2 cevap_3'e yama (puan 6, 6) → tur 3 başında sahne yazarı notla baştan yazar (oto/tekrar, avpro_yeniden, deneme 1→2) → tur 3 puan 8 → bitti", async () => {
  const db = freshDb(), isId = turIs(db), p1 = png(4096, 51), p2 = png(4096, 52), p3 = png(4096, 53), p4 = png(4096, 54);
  const i1 = await imza(db, isId, 1, p1, { onar: 1 });
  const t1 = await callHam(db, p1, { is: isId, tur: "1", imza: i1.body.imza }, { f: sahteFetch(elestiri({ puan: 6, notlar: "cevap_3: saat hapı zaman çizgisinin üstüne biniyor; aşağı alındı.",
    yamalar: [{ sahne: "cevap_3", eski: "var n=12", yeni: "var n=13" }] })).f });
  assert.deepEqual([t1.body.durum, adim(db, isId, 1, "yama").uygulanan], ["tur", [0]]);
  // tur 2: önceki tur tek; cevap_3'e yama uygulanmıştı → aday yok, LLM yok, imza
  const i2 = await imza(db, isId, 2, p2, { onar: 1 }, { f: HATA_YOK });
  assert.match(i2.body.imza ?? "", /^[0-9a-f]{64}$/, JSON.stringify(i2.body).slice(0, 200));
  const t2 = await callHam(db, p2, { is: isId, tur: "2", imza: i2.body.imza }, { f: sahteFetch(elestiri({ puan: 6, notlar: "cevap_3'te saat hapı hâlâ zaman çizgisinin üstünde; yukarı alındı.",
    yamalar: [{ sahne: "cevap_3", eski: "var n=13", yeni: "var n=17" }] })).f });
  assert.deepEqual([t2.body.durum, t2.body.puan], ["tur", 6]);
  // tur 3: iki tur üst üste notta, puan artmadı → sahne yazarı (eleştirmen "yeniden" demedi)
  const s = sahteFetch(sahneAkis(KOD3));
  const i3 = await imza(db, isId, 3, p3, { onar: 1 }, { f: s.f });
  assert.deepEqual([i3.body.yeniden_ciz, i3.body.onarilan], [true, ["cevap_3"]]);
  assert.equal(s.istekler[0].body.model, "claude-sonnet-5-5");
  assert.ok(yamaIstem(s.istekler[0]).includes("bu sahnedeki sorun iki eleştiri turunda üst üste notta geçti ve yamayla düzelmedi (puan artmadı); sahne baştan yazılıyor; eleştirmenin notu (yalnız cevap_3 ile ilgili kısmını uygula): \\\"cevap_3'te saat hapı hâlâ"));
  assert.ok(yamaIstem(s.istekler[0]).includes("<onceki_kod>"), "önceki kod VERİ");
  assert.deepEqual(sahneSatir(db, isId, "cevap_3"), { kod: KOD3, deneme: 2, yedek: 0 }, "deneme sayacı içinde");
  assert.deepEqual(adim(db, isId, 3, K.KAPI_ADIM), [{ id: "cevap_3", kaynak: "oto", neden: ["tekrar"], ok: true }]);
  assert.deepEqual([kullanim(db, K.YENIDEN_OZELLIK).length, kullanim(db, K.KAPI_OZELLIK).length], [1, 0], "maliyet avpro_yeniden'de");
  assert.ok(Number(isOku(db, isId).usd) > 0, "video tavanı sayacında");
  const i4 = await imza(db, isId, 3, p4, { onar: 2 }, { f: HATA_YOK });
  const e3 = sahteFetch(elestiri({ puan: 8, bitti: true, notlar: "cevap_3 düzeldi." }));
  const t3 = await callHam(db, p4, { is: isId, tur: "3", imza: i4.body.imza }, { f: e3.f });
  assert.deepEqual([t3.body.durum, t3.body.teslim_puan], ["bitti", 8], "puan arttı, eşik geçti");
  assert.ok(e3.istekler[0].body.messages[0].content[1].text.includes(KOD3), "eleştirmen yeniden yazılmış kodu görür");
});

test("yama yazılamadı uçtan uca: tur 1 notu 'güvenli bir yama yazamadım' (yamalar boş) → tur 2 başında notta anılan sahne baştan yazılır (oto/yamasiz) → puan artar", async () => {
  const db = freshDb(), isId = turIs(db), p1 = png(4096, 61), p2 = png(4096, 62), p3 = png(4096, 63);
  const i1 = await imza(db, isId, 1, p1, { onar: 1 });
  await callHam(db, p1, { is: isId, tur: "1", imza: i1.body.imza }, { f: sahteFetch(elestiri({ puan: 6,
    notlar: "cevap_2'de saat hapı zaman çizgisinin üstüne biniyor. Konumlar kodla birebir eşleşmediği için güvenli bir yama yazamadım." })).f });
  const s = sahteFetch(sahneAkis(KOD3));
  const i2 = await imza(db, isId, 2, p2, { onar: 1 }, { f: s.f });
  assert.deepEqual([i2.body.yeniden_ciz, i2.body.onarilan], [true, ["cevap_2"]]);
  assert.ok(yamaIstem(s.istekler[0]).includes("kalite eleştirmeni bu sahneye güvenli bir yama yazamadı (konumlar kodla eşleşmedi); sahne baştan yazılıyor; eleştirmenin notu (yalnız cevap_2 ile ilgili kısmını uygula): \\\"cevap_2'de saat hapı"));
  assert.deepEqual(adim(db, isId, 2, K.KAPI_ADIM), [{ id: "cevap_2", kaynak: "oto", neden: ["yamasiz"], ok: true }]);
  const i3 = await imza(db, isId, 2, p3, { onar: 2 }, { f: HATA_YOK });
  const t2 = await callHam(db, p3, { is: isId, tur: "2", imza: i3.body.imza }, { f: sahteFetch(elestiri({ puan: 8, bitti: true })).f });
  assert.deepEqual([t2.body.durum, t2.body.teslim_puan], ["bitti", 8]);
});

test("otomatik yeniden yalnız kapı destekli koşuda (onar yok → kapı yok, LLM yok); önceki tur en iyi tura döndüyse (geri) yok; tur 1'de yok", async () => {
  const db = freshDb(), p = png(4096, 71);
  const notlu = { bitti: false, puan: 5, notlar: "cevap_1 kötü; güvenli bir yama yazamadım.", yamalar: [] };
  const a = turIs(db, { tur_no: 1 });
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 1, 'elestiri', ?, 0, 1)").run(a, JSON.stringify(notlu));
  assert.match((await imza(db, a, 2, p, {}, { f: HATA_YOK })).body.imza, /^[0-9a-f]{64}$/, "onar yok");
  const b = turIs(db, { tur_no: 2 });
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 2, 'elestiri', ?, 0, 1)").run(b, JSON.stringify(notlu));
  db.prepare("INSERT INTO aivideo_pro_adim (is_id, tur_no, adim, sonuc, musd, zaman) VALUES (?, 2, 'yama', ?, 0, 1)").run(b, JSON.stringify({ uygulanan: [], hatalar: [], teslim: 6, geri: 1 }));
  assert.match((await imza(db, b, 3, p, { onar: 1 }, { f: HATA_YOK })).body.imza, /^[0-9a-f]{64}$/, "geri dönülen tur");
  const { d1 } = await import("./aivideo-pro-test-ortam.mjs");
  assert.deepEqual(await K.oncekiYeniden({ db: d1(db) }, b, 1, ["cevap_1"]), { yeniden: [], notlar: "", oto: [] });
  assert.deepEqual((await K.oncekiYeniden({ db: d1(db) }, a, 2, ["cevap_1"])).oto, [{ id: "cevap_1", neden: "yamasiz" }]);
  assert.deepEqual((await K.oncekiYeniden({ db: d1(db) }, a, 2)).oto, [], "id listesi yoksa oto yok (eski çağrı)");
});

test("CPU: otoYeniden + kapiAday 24 sahne, 400 karakter not, medyan < 0,5 ms (istek başı ~10 ms bütçe)", async () => {
  const idler = Array.from({ length: 24 }, (_, i) => `s_${i}`);
  const not = idler.slice(0, 12).map(id => `${id} küçük.`).join(" ").slice(0, 380) + " yama yazamadım.";
  const e1 = { puan: 6, notlar: not, yamalar: idler.slice(0, 8).map(sahne => ({ sahne })) }, e0 = { puan: 6, notlar: not };
  const sahneler = idler.map(id => ({ id, kod: KOD, deneme: 1, yedek: false }));
  const kurallar = { sahne: idler.map(s => ({ s, kd: 1, uc: 1, ck: 1, ms: 1 })) };
  const o = await butceOlc(() => K.kapiAday({ sahneler, kurallar, oto: K.otoYeniden({ idler, e1, y1: { uygulanan: [0, 1, 2] }, e0 }) }), { isinma: 30, ornek: 300, kosul: x => x.medyan < 0.5 });
  assert.ok(o.medyan < 0.5, `medyan ${o.medyan.toFixed(3)} ms`);
});
