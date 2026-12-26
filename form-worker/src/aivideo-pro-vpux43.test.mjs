// node --test src/aivideo-pro-vpux43.test.mjs — vpux43: anlatı primitifleri (kp1?v=3 y.pro.saat / zamanCizgisi / ortam) için sunucu tarafı:
// sahne yazarı avps5 (A/K/M kuralları, PRO_DOC), kullanıcı mesajında sunucunun deterministik önerileri (Yerleşim, Önerilen ikonlar,
// Önerilen ortam; yalnız konu), konu × an verisi (saat, onceki_saat, isik, duraklar), sayaç sahnesinin gerçek sayıları (veri.sayilar),
// eleştirmen avpe6, Metni düzelt'te rol "ust" sınırı UST_MAX 24 (sunucu metinAlan + istemci MD_MAX / hataKod) ve istemci önizleme
// paritesi (aivideo-pro-devam.js uygula). D1 yerine node:sqlite; gerçek ağ/LLM yok; kredi harcanmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { freshDb, call, isEkle, PALET } from "./aivideo-pro-test-ortam.mjs";
import { butceOlc } from "./test-sure.mjs";
const { proSahneVeri, sahneIstem, PRO_SAHNE_SURUM, PRO_SAHNE_EK, ikonOneri, ortamOneri, saatDk, isikHesap, sayacSayilari, YERLESIM_ACIKLAMA,
  PRO_YERLESIM } = await import("./aivideo-pro-sahne.js");
const { PRO_DOC, PRO_ORTAM, PRO_AD, PRO_KABUK_V } = await import("./aivideo-pro-kutuphane-doc.js");
const { IKON_AD_SET } = await import("./aivideo-ikon-esle.js");
const { PRO_ELESTIRI_SURUM, ELESTIRI_SISTEM } = await import("./aivideo-pro-elestir.js");
const { metinAlan, metinSinir } = await import("./aivideo-pro-metin.js");
const { PRO_SINIR } = await import("./aivideo-pro-sema.js");
const require = createRequire(import.meta.url);
const DV = require("../../sites/app.socialmediacorner.co/assets/aivideo-pro-devam.js");

// Gün akışı (vpux41 fikstürü kısaltılmış): kapak + 5 an + kapanış, aynı ana karakter, artan saatler
const AN = [["06:45", "Kaan haberleri tarar", "Riski açılıştan önce görür"], ["08:30", "Listeyi üç hisseye indirir", "Az seçenek, net odak"],
  ["10:00", "Seans açılır, ilk işleme girer", "Zarar durdur işlemle birlikte"], ["12:30", "Öğle arası ekranı kapatır", "Yorgun kafa plan dışı işlem açar"],
  ["18:30", "İşlem günlüğünü yazar", "Ne işe yaradı, ne yaramadı"]];
function gunAkisi(saatler = AN.map(a => a[0]), bicim = "konu") {
  const b = { secenekler: [] };
  return {
    sema: "pro1", brif: { kitle: "Trader", sorun: "Plansız işlem", aci: "Disiplinli bir day trader'ın günü", vaat: "Günün saat saat akışı" },
    yapi: "gun_akisi", kanca_tur: "senaryo", bicim, dil: "tr", baslik: "Day trader'ın bir günü", sure_ms: 30000, tohum: 7, palet: { ...PALET },
    karakterler: [{ id: "kaan", ad: "Kaan", rol: "day trader", ifade: "odaklı" }], secenekler: [],
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 3500, ...b, karakterler: ["kaan"], metinler: [{ rol: "baslik", metin: "Day trader'ın bir günü" }],
        yonerge: "Masa başında Kaan; iki ekranda mum grafiği, yanında kahve fincanı.", seslendirme: "" },
      ...AN.map(([, baslik, alt], i) => ({ id: `an_${i + 1}`, duzen: "an", sure_ms: 4500, ...b, karakterler: ["kaan"],
        metinler: [{ rol: "ust", metin: saatler[i] }, { rol: "baslik", metin: baslik }, { rol: "alt", metin: alt }],
        yonerge: `${saatler[i]} · ev ofisi · Kaan · iki ekran ve saat ikonu · ışık değişir`, seslendirme: baslik })),
      { id: "kanit", duzen: "sayac", sure_ms: 4000, ...b, karakterler: [], metinler: [{ rol: "baslik", metin: "%80'den fazlası" }, { rol: "alt", metin: "6 ayda para kaybetti" }],
        yonerge: "Ekranın ortasında büyük sayaç.", seslendirme: "" },
      { id: "kapanis", duzen: "kapanis", sure_ms: 4000, ...b, karakterler: [], metinler: [{ rol: "cta", metin: "Senin rutinin ne? Yorumlara yaz." }], yonerge: "", seslendirme: "" },
    ],
    kapanis: "Takip et.", aciklama: "", etiketler: [],
  };
}
const pv = (p, id) => proSahneVeri(p, id).veri;
const user = (p, id) => sahneIstem(p, id, pv(p, id)).user;

test("vpux43 avps5: A/K/M anlatı primitiflerini anar (saat hapı, ortam ilk çizim, zaman çizgisi; elle saat/masa/ekran yok); PRO_DOC kp1 v3 belgesi; vpux41 maddeleri kalır", () => {
  assert.equal(PRO_SAHNE_SURUM, "avps5");
  for (const k of ["saat (analog, dijital, hap), zaman çizgisi ve mekân (ortam: masa, ofis, ev, kafe, sahne, sehir)", "y.pro.ortam ile ilk çizim", "kullanıcı mesajında önerilen ortam varsa o",
    "Kullanıcı mesajında önerilen ikonlar varsa nesneleri o adlarla çiz", "y.pro.saat(c, ust, x, y, boy, {tur: 'hap', onceki: y.veri.pro.onceki_saat", "y.veri.pro.isik verildiyse {isik}",
    "y.pro.zamanCizgisi(c, duraklar, no - 1", "Saati, masayı, ekranı elle çizme.", "Arka düzlem bir mekândır", "y.pro.kapak'ın kendi dekoru serbest", "rol \"ust\" metni üstte küçük hap",
    "zemin paleti aynı kalır"]) assert.ok(PRO_SAHNE_EK.includes(k), k);
  assert.equal(PRO_KABUK_V, "3");
  assert.deepEqual([...PRO_ORTAM], ["masa", "ofis", "ev", "kafe", "sahne", "sehir"]);
  for (const a of ["saat", "zamanCizgisi", "ortam"]) { assert.ok(PRO_AD.includes(a), a); assert.ok(PRO_DOC.includes("y.pro." + a + "("), "PRO_DOC y.pro." + a); }
  assert.ok(PRO_DOC.length <= 9000, "PRO_DOC ≤ 9000 karakter: " + PRO_DOC.length);
  // ölçüm (1080×1920): zaman çizgisi varsayılan üst bantta; örnek saat hapını onun altına koyar (üst üste binme ölçümde görüldü, düzeltildi)
  assert.ok(PRO_DOC.includes("sy = z ? z.y + z.h + 60 * u : b.y + 70 * u"), "PRO_DOC an örneği hap/zaman çizgisi çakışmasız");
  assert.ok(PRO_SAHNE_EK.includes("saat hapını onun döndürdüğü kutunun altına koy; ikisi üst üste binmez"));
  // sistem bloğu önbellekte (değişmeyen önek): sahneye göre değişen öneri satırı sistemde değil, kullanıcı mesajında
  const ist = sahneIstem(gunAkisi(), "an_1", pv(gunAkisi(), "an_1"));
  assert.ok(!JSON.stringify(ist.system || ist.sistem || "").includes("Önerilen ikonlar (y.ikon adı):"));
});

test("vpux43 öneri satırları: yalnız konu; Yerleşim sunucunun atadığı yerleşimle aynı, ikonlar kanonik ikon adı (≤ 3), ortam 6 türden biri; ikili seçte satır yok", () => {
  const p = gunAkisi();
  const u1 = user(p, "an_1");
  assert.match(u1, /Yerleşim \(sunucu atadı, uygula\): gorsel_ust — ana görsel üst yarıda, metin altta\./);
  assert.match(u1, /Önerilen ikonlar \(y\.ikon adı\): saat, masaustu\./, "'saat ikonu' önce, 'iki ekran' nesne; 'ev ofisi' mekândır (bina ikonu değil)");
  assert.match(u1, /Önerilen ortam \(y\.pro\.ortam türü\): ev\./, "ev ofisi → ev");
  assert.match(user(p, "an_2"), /Yerleşim \(sunucu atadı, uygula\): gorsel_alt/);
  const uk = user(p, "kapak");
  assert.ok(!uk.includes("Yerleşim"), "kapakta yerleşim yok");
  assert.match(uk, /Önerilen ikonlar \(y\.ikon adı\): sutun_grafik, kahve_fincani\./);
  assert.match(uk, /Önerilen ortam \(y\.pro\.ortam türü\): masa\./);
  assert.ok(!user(p, "kanit").includes("Önerilen ortam"), "'ekranın ortasında' videonun karesidir, mekân değil");
  for (const id of p.sahneler.map(s => s.id)) {
    const u = user(p, id);
    const ik = /Önerilen ikonlar \(y\.ikon adı\): ([^\n.]+)\./.exec(u), or = /Önerilen ortam \(y\.pro\.ortam türü\): ([a-z]+)\./.exec(u);
    if (ik) { const l = ik[1].split(", "); assert.ok(l.length <= 3 && l.every(a => IKON_AD_SET.has(a)), id + " " + ik[1]); }
    if (or) assert.ok(PRO_ORTAM.includes(or[1]), id);
  }
  const ik = gunAkisi(undefined, "ikili_sec");
  for (const id of ["kapak", "an_1", "kanit"]) { const u = user(ik, id); assert.ok(!/Yerleşim|Önerilen/.test(u), id); }
  assert.deepEqual(Object.keys(YERLESIM_ACIKLAMA), [...PRO_YERLESIM]);
});

test("vpux43 ikonOneri / ortamOneri: 'ikonu' önündeki sözcük önce, renk tarifi ve belirsiz sözcükler sayılmaz, ekran = kare (çoğul ya da sayılı değilse); kullanıcı metni geçmez", () => {
  assert.deepEqual(ikonOneri("Masa başında trader; iki ekranda mum grafiği, yanında kahve fincanı."), ["sutun_grafik", "kahve_fincani"]);
  assert.deepEqual(ikonOneri("Sol üstte sıra numarası 1. Yanında bir not defteri ikonu."), ["defter"]);
  assert.deepEqual(ikonOneri("Deniz mavisi zemin, ortada bir kalkan ikonu"), ["kalkan"], "deniz mavisi renk: gemi değil");
  assert.deepEqual(ikonOneri("Yaz bitti, plan dışı yeni fırsat"), [], "yaz/dışı/yeni/fırsat belirsiz");
  assert.deepEqual(ikonOneri("Ekranın ortasında büyük sayaç"), []);
  assert.deepEqual(ikonOneri("Center of the screen, a big clock"), ["saat"]);
  assert.deepEqual(ikonOneri("A laptop and a coffee cup on a desk, calendar on the wall, a phone, a rocket"), ["dizustu", "kahve_fincani", "takvim"], "en çok 3");
  for (const y of [null, 7, "", "<script>alert(1)</script>", "x".repeat(5000)]) assert.deepEqual(ikonOneri(y).filter(a => !IKON_AD_SET.has(a)), [], String(y).slice(0, 20));
  const or = [["Masa başında trader", "masa"], ["Kafede laptopla çalışan kadın", "kafe"], ["Laptopla kafede", "masa"], ["Kafede çalışan kadın", "kafe"], ["Akşam evde koltukta telefon", "ev"],
    ["Ofiste toplantı", "ofis"], ["Konferans podyumunda konuşmacı", "sahne"], ["Sahne boyunca yazı kayar", ""], ["Şehirde trafik", "sehir"], ["Two screens on a desk", "masa"],
    ["Ekranın ortasında büyük sayaç", ""], ["masaj salonu", ""], ["salonda kanepe", "ev"], ["", ""], [null, ""]];
  for (const [y, b] of or) assert.equal(ortamOneri(y), b, String(y));
});

test("vpux43 konu × an verisi: saat (ust SS:DD), onceki_saat, isik (saatten), duraklar (bütün an saatleri); saat olmayan ust'te saat yok; kapak/kanıt ve ikili seç eskisi", () => {
  const p = gunAkisi();
  const v1 = pv(p, "an_1").pro, v3 = pv(p, "an_3").pro, v5 = pv(p, "an_5").pro;
  assert.deepEqual([v1.saat, v1.onceki_saat, v1.isik], ["06:45", undefined, 0.63]);
  assert.deepEqual([v3.saat, v3.onceki_saat, v3.isik], ["10:00", "08:30", 1]);
  assert.deepEqual([v5.saat, v5.onceki_saat, v5.isik], ["18:30", "12:30", 0.55]);
  assert.deepEqual(v1.duraklar, ["06:45", "08:30", "10:00", "12:30", "18:30"]);
  assert.deepEqual(v5.duraklar, v1.duraklar, "her an sahnesinde aynı duraklar (zaman çizgisi tutarlı)");
  for (const id of ["kapak", "kanit", "kapanis"]) for (const k of ["saat", "onceki_saat", "isik", "duraklar"]) assert.equal(k in pv(p, id).pro, false, id + " " + k);
  // saat olmayan ust (aşama adı): hap etiketi kodda ust metninden; saat/duraklar yok
  const a = gunAkisi(["Sabah", "Açılış", "Öğle", "Kapanış", "Akşam"]);
  for (const k of ["saat", "onceki_saat", "isik", "duraklar"]) assert.equal(k in pv(a, "an_2").pro, false, k);
  // karışık: biri saat değilse duraklar yok, saatli sahnede saat var; önceki saat değilse onceki_saat yok
  const k = gunAkisi(["06:45", "Açılış", "10.00", "12:30", "18:30"]);
  assert.deepEqual([pv(k, "an_3").pro.saat, pv(k, "an_3").pro.onceki_saat, "duraklar" in pv(k, "an_3").pro], ["10.00", undefined, false]);
  // ikili seç (konu değil): yeni alan yok
  const ik = gunAkisi(undefined, "ikili_sec");
  for (const kk of ["saat", "onceki_saat", "isik", "duraklar"]) assert.equal(kk in pv(ik, "an_1").pro, false, kk);
  assert.ok(Buffer.byteLength(JSON.stringify(pv(p, "an_3"))) <= 16384);
  // saat ve ışık kuralı (kp1 saatDk ile aynı kalıp)
  assert.deepEqual(["06:45", "6.30", " 23:59", "24:00", "9:5", "09:30'da", "abc", "", null, 930].map(saatDk), [405, 390, 1439, -1, -1, 570, -1, -1, -1, -1]);
  assert.deepEqual([0, 300, 360, 420, 480, 540, 1020, 1080, 1140, 1200].map(isikHesap), [0.1, 0.1, 0.4, 0.7, 0.85, 1, 1, 0.7, 0.4, 0.1]);
});

test("vpux43 sayaç: veri.sayilar metindeki gerçek sayılar (%80 → 80; sıra numarası ve saat sayılmaz, oran önce); sayaç dışı düzende []", () => {
  const p = gunAkisi();
  assert.deepEqual(pv(p, "kanit").sayilar, [80, 6]);
  assert.deepEqual(pv(p, "an_1").sayilar, []);
  assert.deepEqual(pv(p, "kapak").sayilar, []);
  const t = [[["%80'den fazlası", "kaybetti"], [80]], [["3 adımda %40 tasarruf"], [40, 3]], [["Adım 3", "1.250 müşteri"], [1250]], [["10.00'da 2,5 kat"], [2.5]],
    [["Saat 09:30", "7/24 destek"], []], [["3… 2… 1…"], [3, 2, 1]], [["yüzde 12 artış"], [12]], [["1. aşama", "%5"], [5]], [[], []], [[null, 4], []]];
  for (const [m, b] of t) assert.deepEqual(sayacSayilari(m), b, JSON.stringify(m));
  assert.equal(sayacSayilari(Array(20).fill("1 2 3")).length, 8);
});

test("vpux43 istemci paritesi: Metni düzelt önizlemesi (DV.uygula) sunucu proSahneVeri ile birebir — saati değiştirince saat/isik/duraklar, sayacı değiştirince sayilar", () => {
  const p = gunAkisi();
  const L = p.sahneler.map(s => ({ id: s.id, kod: "sahne(function(){});", sure: s.sure_ms / 1000, veri: pv(p, s.id) }));
  const deg = { "sahneler.2.metinler.0.metin": "09:15", "sahneler.6.metinler.0.metin": "%65'i" };
  const u = DV.uygula(p, L, deg);
  const bek = JSON.parse(JSON.stringify(p));
  bek.sahneler[2].metinler[0].metin = "09:15"; bek.sahneler[6].metinler[0].metin = "%65'i";
  for (const s of u.L) assert.deepEqual(s.veri, pv(bek, s.id), s.id);
  assert.deepEqual([u.L[2].veri.pro.saat, u.L[3].veri.pro.onceki_saat, u.L[1].veri.pro.duraklar[1], u.L[6].veri.sayilar[0]], ["09:15", "09:15", "09:15", 65]);
  // saat yerine etiket: saat ve duraklar düşer (sunucuyla aynı)
  const u2 = DV.uygula(p, L, { "sahneler.3.metinler.0.metin": "Açılış" });
  for (const s of u2.L) assert.deepEqual(s.veri, pv(JSON.parse(JSON.stringify(u2.proje)), s.id), "etiket " + s.id);
  const cumle = ["%80'den fazlası", "3 adımda %40 tasarruf", "Adım 3 ve 1.250 müşteri", "10.00'da 2,5 kat", "Saat 09:30, 7/24", "3… 2… 1…", "yüzde 12", "1. aşama %5",
    "10.000 takipçi", "4,5 kat", "1.234.567 TL", "#2 sırada 30 gün", "3/5 kişi", "2026 planı 20 kişi", "sabah 8.45'te 15 dk", "", "x".repeat(300)];
  for (const c of cumle) assert.deepEqual(DV.sayacSayilari([c]), sayacSayilari([c]), c);
  for (const s of ["06:45", "6.30", "23:59", "24:00", "x", "", null]) assert.equal(DV.saatDk(s), saatDk(s), String(s));
  for (let dk = 0; dk < 1440; dk += 15) assert.equal(DV.isikHesap(dk), isikHesap(dk), String(dk));
});

test("vpux43 Metni düzelt: rol ust (saat/etiket hapı) sınırı UST_MAX 24 — sunucu metinAlan + ilk denetimde anlaşılır ret (alan yolu, max 24); istemci aynı sınır ve hap cümlesi (TR/EN)", async () => {
  const p = gunAkisi(["06:45", "Sabah hazırlığı ve haberler", "10:00", "12:30", "18:30"]);   // 2. an: 27 değil 24 sınırına yakın uzun etiket
  p.sahneler[2].metinler[0].metin = "Sabah hazırlığı ve haber";   // 24 kod noktası
  assert.equal([...p.sahneler[2].metinler[0].metin].length, 24);
  assert.equal(metinAlan("sahneler.2.metinler.0.metin", p).max, PRO_SINIR.UST_MAX);
  assert.equal(metinAlan("sahneler.2.metinler.1.metin", p).max, PRO_SINIR.METIN_MAX, "baslik rolü 120");
  assert.equal(metinAlan("sahneler.2.metinler.0.metin").max, PRO_SINIR.METIN_MAX, "proje verilmezse eski davranış (ozgunBoy süzgeci)");
  assert.equal(metinSinir(24, 120), 28, "eskiden ⌈24 × 1,15⌉ = 28 kabul edilip proDenetle'de reddediliyordu");
  const db = freshDb();
  const kod = Object.fromEntries(p.sahneler.map(s => [s.id, "sahne(function(c,t,y){});"]));
  const id = isEkle(db, { durum: "bitti", tur_no: 2, proje: p, kodlar: kod });
  const r = await call(db, { is_id: id, metinler: [{ yol: "sahneler.2.metinler.0.metin", metin: "Sabah hazırlığı ve haberl" }] }, { path: "/gen/aivideo/pro/metin" });
  assert.equal(r.status, 400);
  assert.deepEqual([r.body.error, r.body.field, r.body.yol, r.body.kod, r.body.max, r.body.n], ["bad_input", "metin", "sahneler.2.metinler.0.metin", "uzun", 24, 25]);
  const ok = await call(db, { is_id: id, metinler: [{ yol: "sahneler.2.metinler.0.metin", metin: "Sabah hazırlığı" }] }, { path: "/gen/aivideo/pro/metin" });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  // istemci: alanın sınırı ve türü; hata cümlesi hapı anlatır
  assert.equal(DV.MD_MAX.ust, PRO_SINIR.UST_MAX);
  for (const EN of [false, true]) {
    const G = DV.metinAlanlar(p, p.sahneler.map(s => ({ id: s.id, kod: "", veri: pv(p, s.id) })), null, EN);
    const al = G.flatMap(g => g.alanlar || []), ust = al.find(x => x.yol === "sahneler.2.metinler.0.metin"), bas = al.find(x => x.yol === "sahneler.2.metinler.1.metin");
    assert.deepEqual([ust.tur, ust.max, ust.cok], ["ust", 24, false], "uzun etiket 28'e değil 24'e");
    assert.deepEqual([al.find(x => x.yol === "sahneler.1.metinler.0.metin").max], [6], "06:45 → ⌈5 × 1,15⌉");
    assert.equal(bas.tur, "metin");
    assert.ok(DV.METIN[EN ? "en" : "tr"].mdUzunUst.includes("{m}"));
  }
  const M = { mdUzun: "En çok {m} karakter yazabilirsin; yazı sahneye sığsın.", mdUzunUst: "Saat ya da etiket en çok {m} karakter olabilir; küçük hapın içine sığsın.", mdKural: "x" };
  assert.equal(DV.hataKod("uzun", 24, M, "ust"), "Saat ya da etiket en çok 24 karakter olabilir; küçük hapın içine sığsın.");
  assert.equal(DV.hataKod("uzun", 120, M, "metin"), "En çok 120 karakter yazabilirsin; yazı sahneye sığsın.");
  assert.equal(DV.hataKod("uzun", 120, M), "En çok 120 karakter yazabilirsin; yazı sahneye sığsın.", "tür verilmezse eski cümle");
});

test("vpux43 eleştirmen avpe6: görsel anlatım maddesi elle saat/mekânı y.pro.saat / y.pro.ortam'a geçirmeyi ve an sahnelerinde zamanın akışını söyler; vpux41 cümlesi kalır", () => {
  assert.equal(PRO_ELESTIRI_SURUM, "avpe6");
  for (const k of ["konu biçiminde görsel anlatım", "bunları yamayla y.ikon ya da y.pro.karakter'e geçir", "elle çizilmiş saati y.pro.saat'e", "y.pro.ortam'a geçir",
    "saat hapı, varsa y.pro.zamanCizgisi ve pencere ışığı sahneden sahneye ilerlemeli", "zemin paleti aynı kalmalı"]) assert.ok(ELESTIRI_SISTEM.includes(k), k);
});

test("vpux43 CPU: 400 karakterlik kötü durum yönergesinde ikonOneri + ortamOneri medyan ≤ 1 ms; 24 sahnelik gün akışında sahneIstem (bütün sahneler) medyan ≤ 5 ms", async () => {
  const kotu = ["kahve ".repeat(80), "ekran ".repeat(80), "ikonu ".repeat(80), "ğ".repeat(400), "masa ekranlar iki ekran ".repeat(17), "a1 ".repeat(133)].map(s => s.slice(0, 400));
  let j = 0;
  const a = await butceOlc(() => { const y = kotu[j++ % kotu.length]; ikonOneri(y); ortamOneri(y); }, { isinma: 30, ornek: 300, kosul: s => s.medyan <= 1 });
  assert.ok(a.medyan <= 1, `öneri medyan ${a.medyan.toFixed(3)} ms`);
  const p = gunAkisi();
  const an = p.sahneler[1];
  p.sahneler = [p.sahneler[0], ...Array.from({ length: 22 }, (_, i) => ({ ...an, id: `an_${i + 1}`, yonerge: "y".repeat(380) + " kahve masa", metinler: [{ rol: "ust", metin: `${String(6 + (i % 14)).padStart(2, "0")}:00` }, ...an.metinler.slice(1)] })), p.sahneler.at(-1)];
  const b = await butceOlc(() => { for (const s of p.sahneler) sahneIstem(p, s.id, pv(p, s.id)); }, { isinma: 5, ornek: 60, kosul: s => s.medyan <= 5 });
  assert.ok(b.medyan <= 5, `24 sahne sahneIstem medyan ${b.medyan.toFixed(3)} ms`);
});
