// node --test src/aivideo-pro-vpux41.test.mjs — vpux41: Viral Pro "konu" biçiminde anlatı yapısı (gün akışı, hikâye, önce/sonra, adım,
// karşılaştırma, mit/gerçek, POV, perde arkası, liste). Kural tabanlı yapı işareti (aivideo-pro-yapi.js), girdi.yapi, yönetmen istemi avp6
// (istek_yapisi satırı), YAPI_KURAL iskelet denetimi, yapi_istek_disi + baslik_vaat, kanca adayları, oto daraltma, sahne yazarı avps4
// (göreli ölçü, kod bütçesi, ikon/karakter, an düzeni), eleştirmen avpe5 (istek puanı). D1 yerine node:sqlite; gerçek ağ/LLM yok (sahte SSE).
// Berkay 26.12: "Day traderın bir günü" → "Seans açılmadan bir dakika önce: day trader masası" (liste + tek an). Bu dosya o vakayı sabitler.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { freshDb, call, akis, PALET, HATA_YOK } from "./aivideo-pro-test-ortam.mjs";
import { butceOlc } from "./test-sure.mjs";

const { yapiIsaret, yapiSec, YAPI_SIRA, YAPI_ISARET, YAPI_SATIR } = await import("./aivideo-pro-yapi.js");
const { proDenetle, PRO_YAPI, YAPI_KURAL, PRO_SINIR, anSayisi, saatDk, PRO_KURAL_SURUM, PRO_KURAL_KALITE, PRO_KURAL_YAPI, PRO_SEMA, PRO_DUZEN, PRO_METIN_ROL,
  PRO_KALITE_KOD, PRO_ISTEK_KOD, yapiSuz } = await import("./aivideo-pro-sema.js");
const { kancaAday, kancaIsaret, YAPI_KANCA, KANCA_HAVUZ } = await import("./aivideo-pro-kanca.js");
const { proIstem, PRO_SISTEM_BLOK, PRO_ISTEM_SURUM, ONARIM_ACIKLAMA, rakamSatiri, kaliteSatiri } = await import("./aivideo-pro-istem.js");
const { isDenetle, otoYapiDaralt, kaliteOpt, yapiOpt, proAyar } = await import("./aivideo-pro.js");
const { proSahneVeri, sahneIstem, PRO_SAHNE_EK, PRO_SAHNE_SURUM, PRO_YAPI_AD, kodButce } = await import("./aivideo-pro-sahne.js");
const { IKON_LISTE } = await import("./aivideo-sahne-istem.js");
const { PRO_ELESTIRI_SURUM, ICERIK_ALAN, icerikTemizle } = await import("./aivideo-pro-elestir.js");

const YONET = "/gen/aivideo/pro/yonet";
const GUN = "Day traderın bir günü";
const kod = r => r.hatalar.map(h => h.kod);
const mesajMetni = ist => ist.body.messages.map(m => (typeof m.content === "string" ? m.content : m.content.map(b => b.text || "").join("\n"))).join("\n");
const isGirdi = (db, id) => JSON.parse(db.prepare("SELECT girdi FROM aivideo_pro_is WHERE is_id = ?").get(id).girdi);
// sıralı sahte LLM (i. çağrı yanitlar[i]); fazlası "beklenmeyen fetch"
function siraliFetch(yanitlar) {
  const istekler = [];
  const f = async (u, i) => {
    const n = istekler.length;
    istekler.push({ u, body: JSON.parse(i.body) });
    const y = yanitlar[n];
    if (!y) throw new Error("beklenmeyen fetch " + n);
    const enc = new TextEncoder();
    let k = 0;
    return new Response(new ReadableStream({ pull(ctrl) { if (k < y.length) ctrl.enqueue(enc.encode(y[k++])); else ctrl.close(); } }), { status: 200, headers: { "content-type": "text/event-stream" } });
  };
  return { istekler, f };
}

// ---------------------------------------------------------------- fikstürler ----------------------------------------------------------------
// D1'deki gerçek iş (26.12, istem "Day traderın bir günü", avp5): başlık tek ana daralır, iskelet liste (4 madde + kanıt), karakter yok.
// Kaynaklar araştırmadan (Cabot Wealth); seslendirme ve yönerge kısaltılmadı. yapi alanı yok (avp5).
function daytraderOrnek() {
  const b = { karakterler: [], secenekler: [] };
  return {
    sema: "pro1",
    brif: { kitle: "Day trade'e ilgi duyan bireysel yatırımcı", sorun: "Günü ekran başında plansız ve duygusal işlemlerle geçirmek",
      aci: "Disiplinli bir day traderın günü: açılış öncesinden kapanış sonrasına", vaat: "Gün içi işlem rutininin dört aşamasını ve her aşamadaki risk kontrol adımını görmek" },
    kanca_tur: "senaryo", bicim: "konu", dil: "tr", baslik: "Seans açılmadan bir dakika önce: day trader masası", sure_ms: 30000, tohum: 2920447128,
    palet: { zemin: "#E8FBF5", metin: "#0F2A2A", vurgu: "#C62F28", ikincil: "#6FBFE6" }, karakterler: [], secenekler: [],
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 3000, ...b, metinler: [{ rol: "baslik", metin: "Seans açılmadan bir dakika önce" }, { rol: "alt", metin: "Disiplinli bir day traderın günü" }],
        yonerge: "Parlak nane zemin. Ortada büyük, kalın başlık; altında küçük alt satır. Arka planda sade bir masa siluetinde iki ekran ve yanıp sönen bir saat ikonu.",
        seslendirme: "Seans açılmadan bir dakika önce. Disiplinli bir day traderın masasında neler oluyor?" },
      { id: "sorun", duzen: "metin", sure_ms: 3500, ...b, metinler: [{ rol: "baslik", metin: "Plansız ekran, duygusal işlem" }],
        yonerge: "Ortada tek büyük cümle. Etrafında dağınık, titreyen küçük grafik çizgileri.", seslendirme: "Çoğu kişi güne plansız başlar ve ekrandaki her harekete duygusal tepki verir." },
      { id: "madde_1", duzen: "madde", sure_ms: 4000, ...b, metinler: [{ rol: "baslik", metin: "Açılıştan önce: planı yazıya dök" }, { rol: "alt", metin: "Giriş, çıkış ve vazgeçme noktası net olsun" }],
        yonerge: "Sol üstte büyük sıra numarası 1. Yanında bir not defteri ikonu.", seslendirme: "Açılıştan önce plan yazılır." },
      { id: "madde_2", duzen: "madde", sure_ms: 4000, ...b, metinler: [{ rol: "baslik", metin: "Her işlemde riski önceden sınırla" }, { rol: "alt", metin: "Zarar durdur seviyesi işlemden önce belirlenir" }],
        yonerge: "Sıra numarası 2. Yanında bir kalkan ikonu.", seslendirme: "Her işlemde kabul edilebilir risk önceden belirlenir." },
      { id: "madde_3", duzen: "madde", sure_ms: 4000, ...b, metinler: [{ rol: "baslik", metin: "Plan dışı işleme hayır de" }, { rol: "alt", metin: "Fırsat kaçtı hissi yeni bir plan değildir" }],
        yonerge: "Sıra numarası 3. Üstü çizilen küçük bir alış butonu ikonu.", seslendirme: "Plan dışı işleme hayır demek de bir beceridir." },
      { id: "madde_4", duzen: "madde", sure_ms: 4000, ...b, metinler: [{ rol: "baslik", metin: "Kapanıştan sonra günlüğe yaz" }, { rol: "alt", metin: "Ne işe yaradı, ne yaramadı, neden?" }],
        yonerge: "Sıra numarası 4. Açık bir defter ikonu.", seslendirme: "Her işlem günlüğe yazılır." },
      { id: "kanit", duzen: "sayac", sure_ms: 4000, ...b, metinler: [{ rol: "baslik", metin: "%80'den fazlası" }, { rol: "alt", metin: "Altı ayda maliyetler sonrası para kaybetti" }],
        yonerge: "Büyük sayaç sıfırdan 80'e sayar.", seslendirme: "Day traderların yüzde sekseninden fazlası maliyetler sonrası para kaybetti." },
      { id: "kapanis", duzen: "kapanis", sure_ms: 3500, ...b, metinler: [{ rol: "cta", metin: "Senin rutinin ne? Yorumlara yaz, takip et" }, { rol: "not", metin: "Yatırım tavsiyesi değildir." }],
        yonerge: "Ortada büyük çağrı metni, altında küçük not satırı.", seslendirme: "Senin işlem rutinin nasıl? Yorumlara yaz." },
    ],
    kapanis: "Senin rutinin ne? Yorumlara yaz, takip et",
    aciklama: "Seans açılmadan bir dakika önce başlayan bir gün: disiplinli bir day traderın rutini dört adımda.\n\nYatırım tavsiyesi değildir.",
    etiketler: ["daytrade", "borsa", "rutin", "disiplin"],
    kaynaklar: [{ metin: "Tayvan'daki araştırmaya göre tipik bir altı aylık dönemde day traderların %80'inden fazlası maliyetler sonrası para kaybetti.", sayi: 80,
      kaynak_url: "https://www.cabotwealth.com/daily/how-to-invest/risks-very-limited-rewards-day-trading", kaynak_ad: "Cabot Wealth Network (Barber ve ark.)" }],
  };
}
// İstenen video: sabahtan akşama 5 an, aynı ana karakter, artan saatler (06:45 → 18:30), kanıt sahnesi yok, başlık bütün günü vaat eder.
const AN = [["06:45", "Kaan haberleri ve ekonomik takvimi tarar", "Günün riskini açılıştan önce görür"],
  ["08:30", "İzleme listesini üç hisseye indirir", "Az seçenek, net odak"],
  ["10:00", "Seans açılır, plandaki ilk işleme girer", "Zarar durdur emri işlemle birlikte"],
  ["12:30", "Öğle arası ekranı kapatıp yürür", "Yorgun kafa plan dışı işlem açar"],
  ["18:30", "Kapanıştan sonra işlem günlüğünü yazar", "Ne işe yaradı, ne yaramadı"]];
function gunAkisi(saatler = AN.map(a => a[0])) {
  const b = { secenekler: [] };
  return {
    sema: "pro1",
    brif: { kitle: "Gün içi işlem yapan bireysel trader'lar", sorun: "Gün boyu plansız ve duygusal işlem", aci: "Disiplinli bir day trader'ın sabahtan akşama günü",
      vaat: "Bir işlem gününün saat saat akışını görmek" },
    yapi: "gun_akisi", kanca_tur: "senaryo", bicim: "konu", dil: "tr", baslik: "Day trader'ın bir günü: sabahtan akşama", sure_ms: 30000, tohum: 7,
    palet: { ...PALET }, karakterler: [{ id: "kaan", ad: "Kaan", rol: "day trader", ifade: "odaklı" }], secenekler: [],
    sahneler: [
      { id: "kapak", duzen: "kapak", sure_ms: 3500, ...b, karakterler: ["kaan"], metinler: [{ rol: "baslik", metin: "Day trader'ın bir günü" }, { rol: "alt", metin: "Sabahtan akşama tek masa" }],
        yonerge: "ev ofisi · Kaan iki ekranın başında · kahve fincanı · ekranlarda grafik açılıyor", seslendirme: "Bir day trader'ın günü nasıl geçer?" },
      ...AN.map(([, baslik, alt], i) => ({ id: `an_${i + 1}`, duzen: "an", sure_ms: 4500, ...b, karakterler: ["kaan"],
        metinler: [{ rol: "ust", metin: saatler[i] }, { rol: "baslik", metin: baslik }, { rol: "alt", metin: alt }],
        yonerge: `${saatler[i]} · ev ofisi · Kaan · ekran ve saat ikonu · ışık değişir`, seslendirme: baslik })),
      { id: "kapanis", duzen: "kapanis", sure_ms: 4000, ...b, karakterler: [], metinler: [{ rol: "cta", metin: "Senin rutinin ne? Yorumlara yaz." }],
        yonerge: "Ortada büyük çağrı metni.", seslendirme: "Senin rutinin ne? Yorumlara yaz." },
    ],
    kapanis: "Takip et.", aciklama: "Bir day trader'ın sabahtan akşama günü.", etiketler: [],
  };
}
// /pro/yonet'in kayıtlı girdisi gibi (yeni iş: kural 3, yapi gun_akisi)
const GIRDI3 = { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30, kural: 3, yapi: "gun_akisi", oto_izinli: ["konu"], kanca_aday: ["senaryo", "kimlik", "perde_arkasi"] };

// ---------------------------------------------------------------- 3.1 derlem: yapı işareti ----------------------------------------------------------------
const DERLEM = [
  ["Day traderın bir günü", "gun_akisi"], ["Bir emlak danışmanının bir günü", "gun_akisi"], ["A day in the life of a SaaS account executive", "gun_akisi"],
  ["Muhasebecinin sabahtan akşama mesaisi", "gun_akisi"], ["My morning routine as a startup founder", "perde_arkasi"],
  ["Bir KOBİ'nin dijitalleşme hikâyesi", "hikaye"], ["How we grew from 0 to 100 customers", "hikaye"],
  ["CRM kullanmadan önce ve sonra satış ekibi", "once_sonra"], ["Before and after: onboarding emails", "once_sonra"],
  ["LinkedIn şirket sayfası nasıl kurulur", "adim"], ["Step-by-step guide to setting up a sales pipeline", "adim"],
  ["Excel mi CRM mi?", "karsilastirma"], ["Spreadsheet vs CRM for small sales teams", "karsilastirma"],
  ["Soğuk arama hakkındaki 5 efsane", "mit_gercek"], ["Cold email myths", "mit_gercek"],
  ["POV: ilk müşteri toplantısına giren yeni SDR", "pov"], ["Through the eyes of a support agent", "pov"],
  ["Bir ajansın perde arkası: kampanya nasıl hazırlanır", "perde_arkasi"], ["Behind the scenes of a product launch", "perde_arkasi"],
  ["Satış ekiplerinin pazartesi sabahı yaptığı 4 hata", "liste"], ["10 tips for better LinkedIn posts", "liste"],
  // yanlış pozitif tuzakları (22–27)
  ["Günlük satış raporu nasıl hazırlanır", "adim"], ["Gün içinde 5 dakikalık mola", null], ["24 saatte teslimat", null],
  ["Day trading için risk yönetimi", null], ["Günümüzde B2B pazarlama", null], ["Bir gün müşteri aradı", null],
];
// vpux41 inceleme (doğruluk Y2, sadakat Y1–Y2): sıfatlı "günü", deyim, rutin işler, tavsiye sorusu ve evet/hayır sorusu yapı açmaz; açık sayılı liste
// gün akışı ve perde arkası işaretini ezer; "sabah/akşam rutini", "bir sabahı/haftası" perde arkasıdır (6 saat şartı yok); sık biçimler tanınır.
const DERLEM_INCELEME = [
  ["Haftanın en yoğun günü için 5 ipucu", "liste"], ["Müşterinin günü kurtaran 3 cümle", null], ["Günlük rutin işleri otomatikleştirmenin 5 yolu", "liste"],
  ["Sabah rutini olmayan satışçıların 3 hatası", "liste"], ["Muhasebe ekibinin günlük rutin işleri için CRM", null], ["Daily routine tasks you should automate", null],
  ["How to automate your daily routine reports", "adim"], ["Bütün günü toplantıda geçiren yöneticiler", null], ["Black Friday: e-ticaretin en yoğun günü", null],
  ["Sezonun en uzun günü", null], ["Kampanyanın altın günü", null], ["Ben bir pazarlamacı olarak nereden başlamalıyım", null],
  ["Ben bir satışçı olarak ne yapmalıyım", null], ["LinkedIn reklamı işe yarar mı yoksa para kaybı mı", null], ["Doğru mu yanlış mı bilmiyorum ama CRM şart mı", null],
  ["Day trader olarak bir gün", "gun_akisi"], ["Ofiste bir gün", "gun_akisi"], ["Bir pazarlama ajansında 1 gün", "gun_akisi"], ["Yeni bir çalışanın ilk günü", "gun_akisi"],
  ["Bir CFO'nun pazartesisi", "gun_akisi"], ["Kurucu olarak 24 saatim", "gun_akisi"], ["Günlük rutinim", "gun_akisi"], ["My daily routine as a CFO", "gun_akisi"],
  ["Bir yazılımcının sabahı", "perde_arkasi"], ["Bir satış müdürünün haftası", "perde_arkasi"], ["Muhasebeci olmak: bir haftam", "perde_arkasi"],
  ["Bir girişimcinin sabah rutini", "perde_arkasi"], ["Akşam rutinim", "perde_arkasi"],
  ["Bir startup nasıl büyüdü", "hikaye"], ["Kendi gözümden satış", "pov"], ["Ben bir satış temsilcisi olarak", "pov"], ["Excel mi yoksa CRM mi", "karsilastirma"],
  ["Toplantıda bir gün müşteri itiraz etti", null], ["İlk günden sonuç alan 3 taktik", "liste"],
];

test("vpux41 derlem: 27 istemde yapı işareti beklenen yapıyı verir (TR + EN; yanlış pozitif tuzakları null); öncelik sırası tablo ile aynı", () => {
  for (const [istem, beklenen] of [...DERLEM, ...DERLEM_INCELEME]) assert.equal(yapiIsaret(istem).yapi, beklenen, istem);
  assert.deepEqual([...YAPI_SIRA], ["pov", "beklenti_gercek", "gun_akisi", "once_sonra", "mit_gercek", "karsilastirma", "hikaye", "perde_arkasi", "adim", "liste"]);
  assert.deepEqual(new Set(YAPI_SIRA), new Set(PRO_YAPI), "her yapının bir öncelik yeri var");
  assert.deepEqual([...PRO_YAPI_AD], [...PRO_YAPI], "sahne modülündeki kopya sema ile birebir");
  for (const y of PRO_YAPI) assert.ok(typeof YAPI_SATIR[y] === "string" && YAPI_SATIR[y].length > 10 && !/[<>]/.test(YAPI_SATIR[y]), y);
  // perde arkası "nasıl hazırlanır" (adım) ile birlikte: öncelik perde_arkasi, çelişki işaretli
  const pa = yapiIsaret("Bir ajansın perde arkası: kampanya nasıl hazırlanır");
  assert.equal(pa.yapi, "perde_arkasi");
  assert.equal(pa.celiski, true);
  // bozuk girdi fırlatmaz
  for (const v of [null, undefined, 5, {}, [], ""]) assert.deepEqual(yapiIsaret(v).yapi, null, String(v));
  // büyük harf ve Türkçe harf farkı sonucu değiştirmez
  assert.equal(yapiIsaret("DAY TRADERIN BİR GÜNÜ").yapi, "gun_akisi");
  assert.ok(YAPI_ISARET.length >= PRO_YAPI.length);
});

test("vpux41 yapiSec: yalnız konu/oto; revize notu istemi ezer; revizede boş notta önceki konu projesinin yapısı, işaretsiz notta yapı bağlanmaz; seçili sohbet → null", () => {
  assert.equal(yapiSec({ istem: GUN, bicim: "oto" }), "gun_akisi");
  assert.equal(yapiSec({ istem: GUN, bicim: "konu" }), "gun_akisi");
  for (const bicim of ["sohbet", "ikili_sec", "burc_izgara", "ilk_ne_gordun", "test"]) assert.equal(yapiSec({ istem: GUN, bicim }), null, bicim);
  assert.equal(yapiSec({ istem: "Kurumsal kimlik", bicim: "oto" }), null, "işaretsiz istem: yapı yok (model seçer)");
  assert.equal(yapiSec({ istem: GUN, bicim: "oto", revize: { kaynak: "x", not: "liste yap, madde madde olsun" } }, gunAkisi()), "liste", "not istemi ezer");
  assert.equal(yapiSec({ istem: "Kurumsal kimlik", bicim: "oto", revize: { kaynak: "x", not: "" } }, gunAkisi()), "gun_akisi", "boş not: önceki projenin yapısı");
  // inceleme (doğruluk O1): işaretsiz not kapsamı değiştirmiş olabilir → bağlayıcı yapı yok (ne önceki proje ne istem); model önceki projeyi görür
  assert.equal(yapiSec({ istem: GUN, bicim: "oto", revize: { kaynak: "x", not: "Sadece öğle arası molasını anlat" } }, gunAkisi()), null, "işaretsiz not");
  assert.equal(yapiSec({ istem: GUN, bicim: "oto", revize: { kaynak: "x", not: "Daha kısa olsun" } }, gunAkisi()), null);
  assert.equal(yapiSec({ istem: GUN, bicim: "oto", revize: { kaynak: "x", not: "" } }, { ...gunAkisi(), bicim: "sohbet" }), "gun_akisi", "önceki konu değilse istem");
  assert.equal(yapiSec(null), null);
});

test("vpux41 oto daraltma: an düzenli yapı tanındıysa [konu, sohbet] → [konu]; POV ve madde yapılarında sohbet kalır; oyunlu liste ve yapısız istem aynen", () => {
  assert.deepEqual(otoYapiDaralt(["konu", "sohbet"], "gun_akisi"), ["konu"]);
  // inceleme (doğruluk O3): yalnız an düzenli anlatılar daraltır; madde yapıları sohbeti korur
  for (const y of ["hikaye", "once_sonra", "perde_arkasi"]) assert.deepEqual(otoYapiDaralt(["konu", "sohbet"], y), ["konu"], y);
  for (const y of ["liste", "adim", "karsilastirma", "mit_gercek"]) assert.deepEqual(otoYapiDaralt(["konu", "sohbet"], y), ["konu", "sohbet"], y);
  assert.deepEqual(otoYapiDaralt(["konu", "sohbet"], "pov"), ["konu", "sohbet"]);
  assert.deepEqual(otoYapiDaralt(["ikili_sec", "konu"], "liste"), ["ikili_sec", "konu"]);
  assert.deepEqual(otoYapiDaralt(["konu", "sohbet"], null), ["konu", "sohbet"]);
  assert.deepEqual(otoYapiDaralt(["konu", "sohbet"], "uydurma"), ["konu", "sohbet"]);
  assert.equal(otoYapiDaralt(null, "gun_akisi"), null);
});

test("vpux41 kanca: kimlik eki (traderın, founderlar, CEO'lar) tanınır, İngilizce ortak kelimeler kimlik değil; yapılı adaylar her tohumda yapının çapası; yapısız çağrı aynen", () => {
  const ids = s => kancaIsaret(s).map(x => x.id);
  assert.ok(kancaIsaret(GUN).find(x => x.id === "kimlik")?.puan >= 1, "Day traderın → kimlik");
  assert.ok(ids("Founderlar için 3 hata").includes("kimlik"));
  assert.ok(ids("CEO'lar neden LinkedIn kullanmalı").includes("kimlik"));
  assert.ok(!ids("Cooperation across departments").includes("kimlik"));
  assert.ok(!ids("managerial skills").includes("kimlik"));
  const setler = new Set();
  assert.equal(YAPI_KANCA.gun_akisi[0], "senaryo", "inceleme (sadakat O1): gün akışı çapası senaryo (kapsamı korur)");
  for (let t = 0; t < 60; t++) {
    const a = kancaAday(GUN, t, "tr", null, "gun_akisi");
    assert.ok(a.includes("senaryo") && a.length === 3 && new Set(a).size === 3, t + " " + a);
    assert.ok(a.every(x => YAPI_KANCA.gun_akisi.includes(x)), "adaylar yapının ailelerinden");
    setler.add([...a].sort().join());
    assert.deepEqual(kancaAday(GUN, t, "tr", null, null), kancaAday(GUN, t, "tr"), "yapısız çağrı eskisiyle aynı");
    assert.deepEqual(kancaAday(GUN, t, "tr", null, "uydurma"), kancaAday(GUN, t, "tr"), "bilinmeyen yapı yok sayılır");
  }
  assert.ok(setler.size >= 4, "inceleme (sadakat D4): tohum aday kümesini değiştirir: " + setler.size);
  assert.deepEqual(new Set(Object.keys(YAPI_KANCA)), new Set(PRO_YAPI));
  for (const [y, l] of Object.entries(YAPI_KANCA)) assert.ok(l.length <= KANCA_HAVUZ && !l.includes("oyun"), y);
});

// ---------------------------------------------------------------- istem avp6 ----------------------------------------------------------------
test("vpux41 proIstem avp6: istek_yapisi satırı tam bir kez, kanca satırından önce, kullanıcı metni yok; yapısız istemde kullanıcı mesajı satır dışında aynı; sistem bloğu girdiden bağımsız", () => {
  assert.equal(PRO_ISTEM_SURUM, "avp7");
  const gir = { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30, tohum: 7, kanca: ["perde_arkasi", "kimlik", "senaryo"], izinli: ["konu"], kural: 3 };
  const y = proIstem({ ...gir, yapi: "gun_akisi" }), n = proIstem(gir);
  assert.equal(JSON.stringify(y.system), JSON.stringify(n.system), "sistem bloğu yapıdan bağımsız (önbellek)");
  assert.equal(y.user.match(/^- istek_yapisi: gun_akisi \(/gm).length, 1);
  assert.ok(y.user.indexOf("- istek_yapisi:") < y.user.indexOf("- kanca_aday:"), "yapı kancadan önce");
  const satir = y.user.split("\n").find(x => x.startsWith("- istek_yapisi:"));
  assert.ok(!satir.includes("trader"), "satırda kullanıcı metni yok");
  assert.match(satir, /BAĞLAYICI: yapi alanına gun_akisi yaz ve §1 1\)'daki gun_akisi iskeletini kur; başlık isteğin vaadini taşır, kanca yalnız açılıştır\)$/);
  assert.equal(n.user, y.user.replace(satir + "\n", ""), "satır dışında bayt bayt aynı");
  for (const v of [null, undefined, "", "uydurma", 5]) assert.equal(proIstem({ ...gir, yapi: v }).user, n.user, String(v));
  // sistem bloğunda yapı iskeletleri (sayılar sınır tablosundan) ve an düzeni
  for (const k of ["Önce yapi'yi seç: kullanıcı mesajında istek_yapisi varsa o", "15 sn 3–4, 30 sn 4–6, 45 sn 5–7, 60 sn 6–8", "arada en az 6 saat", "Günü tek bir ana daraltma.",
    "\"Bir emlak danışmanının bir günü\" (gun_akisi)"]) assert.ok(PRO_SISTEM_BLOK.includes(k), k);
  assert.match(PRO_SISTEM_BLOK, /- yapi: konu biçiminin anlatı yapısı \(liste \| gun_akisi \| hikaye \| once_sonra \| adim \| karsilastirma \| mit_gercek \| pov \| perde_arkasi \| beklenti_gercek\)/);
  assert.match(PRO_SISTEM_BLOK, /duzen: [^\n]*\| madde \| an\./);
  assert.match(PRO_SISTEM_BLOK, /rol: [^\n]*\| ust\b/);
});

test("vpux41 istem kural eşikleri: kalite satırı kural ≥ 2'de (kural 2 metni aynı), kural 3 varyantı an başlığını sayar; rakam satırı saat damgasını yalnız kural 3'te anar", () => {
  assert.equal(PRO_KURAL_SURUM, 4);
  assert.deepEqual([PRO_KURAL_KALITE, PRO_KURAL_YAPI], [2, 3]);
  assert.equal(kaliteSatiri(1), null);
  assert.match(kaliteSatiri(2), /cevap metinleri ve konu maddeleri \(rol "baslik"\) en çok 60 karakter/);
  assert.match(kaliteSatiri(3), /cevap metinleri, konu maddeleri ve an başlıkları \(rol "baslik"\) en çok 60 karakter, ayrıntı rol "alt" satırında ve görselde/);
  const r2 = rakamSatiri("konu", true, "Günde 15 dakika", "", false, 2), r3 = rakamSatiri("konu", true, "Günde 15 dakika", "", false, 3);
  if (r2 !== null) { assert.ok(!r2.includes("saat damgası")); assert.ok(r3.includes("saat damgası (SS:DD)")); }
  for (const k of ["yapi_istek_disi", "an_sayisi", "yapi_rol", "an_saat", "an_saat_sira", "an_kapsam", "an_karakter", "yapi_sayac", "baslik_vaat"])
    assert.ok(typeof ONARIM_ACIKLAMA[k] === "string" && ONARIM_ACIKLAMA[k].length > 20, k);
  assert.ok(!PRO_SISTEM_BLOK.includes("yapi_istek_disi") && !PRO_SISTEM_BLOK.includes("baslik_vaat"), "kodlar sistem bloğuna girmez");
});

// ---------------------------------------------------------------- denetim ----------------------------------------------------------------
test("vpux41 şema: yapi enum brif ile kanca_tur arasında; PRO_DUZEN sonuna an, PRO_METIN_ROL sonuna ust; sınırlar", () => {
  const k = Object.keys(PRO_SEMA.properties);
  assert.equal(k.indexOf("yapi"), k.indexOf("brif") + 1);
  assert.equal(k.indexOf("kanca_tur"), k.indexOf("yapi") + 1);
  assert.deepEqual(PRO_SEMA.properties.yapi.enum, [...PRO_YAPI]);
  assert.equal(PRO_DUZEN.at(-1), "an");
  assert.equal(PRO_METIN_ROL.at(-1), "ust");
  assert.deepEqual(Object.fromEntries(Object.entries(PRO_SINIR.AN_SAYI).map(([a, b]) => [a, [...b]])), { 15: [3, 4], 30: [4, 6], 45: [5, 7], 60: [6, 8] });
  assert.deepEqual([PRO_SINIR.UST_MAX, PRO_SINIR.AN_KAPSAM_DK, PRO_SINIR.MIT_MADDE_MIN, PRO_SINIR.MIT_MADDE_MAX], [24, 360, 2, 5]);
  assert.deepEqual(anSayisi(30000), [4, 6]);
  assert.deepEqual(anSayisi(52000), [5, 7], "eşitlikte kısa olan");
  assert.deepEqual([saatDk("06:45"), saatDk("7:05"), saatDk("23:59"), saatDk("09.30"), saatDk("Sabah"), saatDk("25:00"), saatDk(null)], [405, 425, 1439, null, null, null, null]);
  // inceleme (sadakat D2): İngilizce 12 saat biçimi
  assert.deepEqual(["6:45 AM", "6:30 pm", "12:15 AM", "12:00 PM", "9:05 a.m.", "13:00 PM", "0:30 AM"].map(saatDk), [405, 1110, 15, 720, 545, null, null]);
  assert.equal(yapiSuz("gun_akisi"), "gun_akisi");
  assert.equal(yapiSuz("x"), null);
  assert.deepEqual([...PRO_ISTEK_KOD], ["baslik_vaat"]);
  assert.ok(!PRO_KALITE_KOD.includes("baslik_vaat"), "istemci parite listesi değişmedi");
  assert.equal(Object.keys(YAPI_KURAL).length, PRO_YAPI.length);
  assert.equal(proDenetle({ ...gunAkisi(), yapi: "senaryo" }).hatalar.some(h => h.yol === "yapi" && h.kod === "enum"), true);
});

test("vpux41 proDenetle (a)–(e): örnek iş gün akışı isteğiyle reddedilir; liste yazan proje yapi_istek_disi alır; doğru gün akışı geçer; saat sırası/kapsam/biçim; eski iş aynen", () => {
  // (a) örnek proje gün akışı yapısında yazılmış olsaydı: an yok, karakter yok, kanıt var, başlık tek an
  const a = isDenetle({ ...daytraderOrnek(), yapi: "gun_akisi" }, GIRDI3, {});
  for (const k of ["an_sayisi", "yapi_sayac", "baslik_vaat"]) assert.ok(kod(a).includes(k), k + " " + kod(a));
  // (b) örnek proje liste yazdı, istek gün akışı → yapi_istek_disi + baslik_vaat (başlık ve kapak yüzeyinden yalnız başlık; kapak alt satırı günü vaat eder)
  const b = isDenetle({ ...daytraderOrnek(), yapi: "liste" }, GIRDI3, {});
  assert.ok(kod(b).includes("yapi_istek_disi") && kod(b).includes("baslik_vaat"), kod(b));
  assert.deepEqual(b.hatalar.find(h => h.kod === "yapi_istek_disi"), { yol: "yapi", kod: "yapi_istek_disi", beklenen: "gun_akisi" });
  assert.deepEqual(b.hatalar.filter(h => h.kod === "baslik_vaat").map(h => h.yol), ["baslik"], "kapak 'Disiplinli bir day traderın günü' geçer");
  // yapısız proje de istek dışı sayılır (avp6 yönetmeni yapi yazmak zorunda)
  assert.ok(kod(isDenetle(daytraderOrnek(), GIRDI3, {})).includes("yapi_istek_disi"));
  // (c) doğru gün akışı geçer (kural 3, istekli)
  assert.deepEqual(isDenetle(gunAkisi(), GIRDI3, {}), { ok: true, hatalar: [] });
  assert.deepEqual(proDenetle(gunAkisi()), { ok: true, hatalar: [] }, "seçeneksiz çağrı: yalnız iskelet");
  // (d) saat sırası, kapsam, biçim
  assert.deepEqual(kod(proDenetle(gunAkisi(["06:45", "08:30", "12:00", "09:30", "18:30"]))), ["an_saat_sira"]);
  assert.deepEqual(proDenetle(gunAkisi(["09:00", "09:30", "10:00", "11:00", "12:00"])).hatalar, [{ yol: "sahneler", kod: "an_kapsam", min: 360, n: 180 }]);
  assert.deepEqual(proDenetle(gunAkisi(["Sabah", "08:30", "10:00", "12:30", "18:30"])).hatalar, [{ yol: "sahneler.1", kod: "an_saat" }]);
  assert.deepEqual(kod(proDenetle(gunAkisi(["20:00", "22:00", "23:30", "01:00", "03:00"]))), [], "gece yarısı sarması ≥18:00 → <06:00");
  const karaktersiz = gunAkisi(); karaktersiz.sahneler.forEach(s => { s.karakterler = []; });
  assert.deepEqual(proDenetle(karaktersiz).hatalar, [{ yol: "sahneler", kod: "an_karakter", min: 3, n: 0 }]);
  const iki = gunAkisi(); iki.sahneler.splice(2, 3); iki.sure_ms = 30000 - 3 * 4500;
  assert.deepEqual(kod(proDenetle(iki)), ["an_sayisi"]);
  const ustsuz = gunAkisi(); ustsuz.sahneler[2].metinler.shift();
  assert.deepEqual(kod(proDenetle(ustsuz)), ["yapi_rol", "an_saat"]);
  const kanitli = gunAkisi(); kanitli.sure_ms += 3000; kanitli.sahneler.splice(6, 0, { id: "k", duzen: "sayac", sure_ms: 3000, karakterler: [], secenekler: [], metinler: [{ rol: "baslik", metin: "Çoğu" }], yonerge: "", seslendirme: "" });
  assert.ok(kod(proDenetle(kanitli)).includes("yapi_sayac"));
  // (e) geri uyum: yapısız örnek proje kural 2 işinde bugünkü gibi geçer; kural 3 ama istek yoksa (yapısız istem) yapı kuralı da baslik_vaat da yok
  const g2 = { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30, kural: 2, oto_izinli: ["konu", "sohbet"], kanca_aday: ["senaryo", "liste", "kimlik"] };
  assert.deepEqual(isDenetle(daytraderOrnek(), g2, {}), { ok: true, hatalar: [] }, "D1'deki iş /pro/is'te değişmez");
  assert.deepEqual(isDenetle(daytraderOrnek(), { ...g2, kural: 3 }, {}), { ok: true, hatalar: [] }, "girdi.yapi yok → istek kuralı yok");
  assert.deepEqual(yapiOpt(g2), {});
  assert.deepEqual(yapiOpt({ ...g2, yapi: "gun_akisi" }), {}, "kural 2 işinde yapı isteği denetime gitmez");
  assert.deepEqual(yapiOpt(GIRDI3), { yapi: "gun_akisi" });
  assert.deepEqual(kaliteOpt(g2), { kalite: { istem: GUN, not: "" } });
  assert.deepEqual(kaliteOpt(GIRDI3), { kalite: { istem: GUN, not: "", vaat: true, yapi: "gun_akisi" } });
});

test("vpux41 iskeletler: her yapının asgari geçerli projesi geçer; mit_gercek 2–5 madde ve alt satır; karşılaştırma ust; önce/sonra en az 2 an; POV her an'da karakter", () => {
  const b = { karakterler: [], secenekler: [], yonerge: "", seslendirme: "" };
  const kabuk = (yapi, sahneler, baslik = "Konu başlığı") => ({ sema: "pro1", brif: { kitle: "Satış ekipleri", sorun: "Sorun", aci: "Açı", vaat: "Vaat" }, yapi, kanca_tur: "liste",
    bicim: "konu", dil: "tr", baslik, sure_ms: 30000, tohum: 1, palet: { ...PALET }, karakterler: [{ id: "ece", ad: "Ece", rol: "SDR", ifade: "meraklı" }], secenekler: [],
    sahneler: [{ id: "kapak", duzen: "kapak", sure_ms: 4000, ...b, metinler: [{ rol: "baslik", metin: baslik }] }, ...sahneler,
      { id: "son", duzen: "kapanis", sure_ms: 4000, ...b, metinler: [{ rol: "cta", metin: "Yorumlara yaz." }] }], kapanis: "Takip et.", aciklama: "", etiketler: [] });
  const kabukT = (...a) => { const p = kabuk(...a); p.sure_ms = p.sahneler.reduce((t, x) => t + x.sure_ms, 0); return p; };
  const madde = (n, ek = []) => Array.from({ length: n }, (_, i) => ({ id: `m${i + 1}`, duzen: "madde", sure_ms: 5000, ...b, metinler: [...ek, { rol: "baslik", metin: `Madde ${"abcdef"[i]}` }, { rol: "alt", metin: "Kısa açıklama" }] }));
  const an = (n, { ust = i => `Aşama ${"abcdef"[i]}`, kar = true } = {}) => Array.from({ length: n }, (_, i) => ({ id: `a${i + 1}`, duzen: "an", sure_ms: 5000, ...b,
    karakterler: kar ? ["ece"] : [], metinler: [{ rol: "ust", metin: ust(i) }, { rol: "baslik", metin: `Olay ${"abcdef"[i]}` }] }));
  assert.deepEqual(kod(proDenetle(kabukT("liste", madde(4)))), []);
  assert.deepEqual(kod(proDenetle(kabukT("adim", madde(3)))), []);
  assert.deepEqual(kod(proDenetle(kabukT("karsilastirma", madde(4, [{ rol: "ust", metin: "Fiyat" }])))), []);
  assert.deepEqual(kod(proDenetle(kabukT("karsilastirma", madde(4)))), ["yapi_rol", "yapi_rol", "yapi_rol", "yapi_rol"]);
  assert.deepEqual(kod(proDenetle(kabukT("mit_gercek", madde(2)))), []);
  assert.deepEqual(proDenetle(kabukT("mit_gercek", madde(6))).hatalar, [{ yol: "sahneler", kod: "madde_sayisi", min: 2, max: 5, n: 6 }]);
  assert.deepEqual(kod(proDenetle(kabukT("perde_arkasi", an(4)))), []);
  assert.deepEqual(kod(proDenetle(kabukT("hikaye", an(4)))), []);
  assert.deepEqual(kod(proDenetle(kabukT("hikaye", an(4, { kar: false })))), ["an_karakter"]);
  assert.deepEqual(kod(proDenetle(kabukT("once_sonra", an(2, { ust: i => (i ? "Sonra" : "Önce") })))), [], "önce/sonra 2 an yeter (süre tablosu değil)");
  // inceleme (sadakat D3): Önce/Sonra etiketi ve sırası
  assert.deepEqual(kod(proDenetle(kabukT("once_sonra", an(3, { ust: i => ["Önce: Excel", "Önce", "Sonra: CRM"][i] })))), []);
  assert.deepEqual(kod(proDenetle(kabukT("once_sonra", an(2, { ust: () => "Before" })))), ["an_once_sonra"], "hepsi Önce");
  assert.deepEqual(kod(proDenetle(kabukT("once_sonra", an(2, { ust: i => (i ? "Before" : "After") })))), ["an_once_sonra"], "sıra ters");
  assert.deepEqual(kod(proDenetle(kabukT("once_sonra", an(2, { ust: i => (i ? "After" : "Before") })))), []);
  assert.deepEqual(kod(proDenetle(kabukT("pov", an(4)))), []);
  const pov = kabukT("pov", an(4)); pov.sahneler[1].karakterler = []; pov.sahneler[2].karakterler = [];
  assert.deepEqual(kod(proDenetle(pov)), ["an_karakter"], "POV: en çok bir an karaktersiz");
  // inceleme (sadakat Y1): sabah rutini = perde_arkasi: 05:30 → 08:30 geçer (gün akışının 6 saat şartı yok)
  assert.deepEqual(kod(proDenetle(kabukT("perde_arkasi", an(4, { ust: i => ["05:30", "06:15", "07:30", "08:30"][i] })))), []);
  assert.equal(yapiIsaret("Bir girişimcinin sabah rutini").yapi, "perde_arkasi");
  // yapısız kayıtlı proje: bugünkü liste kuralı (aynı hata sırası)
  const eski = kabukT(undefined, madde(2)); delete eski.yapi;
  assert.deepEqual(proDenetle(eski).hatalar, [{ yol: "sahneler", kod: "madde_sayisi", min: 3, max: 6, n: 2 }]);
  // ust uzunluğu
  const uzun = kabukT("perde_arkasi", an(4, { ust: () => "Ü".repeat(PRO_SINIR.UST_MAX + 1) }));
  assert.ok(proDenetle(uzun).hatalar.some(h => h.kod === "uzun" && /metinler\.0/.test(h.yol)), kod(proDenetle(uzun)).join());
});

test("vpux41 baslik_vaat: istek kapsamını taşıyan başlık geçer, tek ana daralan başlık kalır (TR + EN; derlem 1–3, 6); yalnız yapı tanınmış konu işinde", () => {
  const vaat = (istem, yapi, baslik, kapak = baslik, dil = "tr") => {
    const p = { ...gunAkisi(), yapi, baslik, dil };
    p.sahneler = p.sahneler.map((s, i) => (i === 0 ? { ...s, metinler: [{ rol: "baslik", metin: kapak }] } : s));
    return kod(proDenetle(p, { kalite: { istem, not: "", vaat: true, yapi }, yapi, dil })).filter(k => k === "baslik_vaat").length;
  };
  assert.equal(vaat(GUN, "gun_akisi", "Day trader'ın bir günü: sabahtan akşama"), 0);
  assert.equal(vaat(GUN, "gun_akisi", "Seans açılmadan bir dakika önce: day trader masası"), 2);
  assert.equal(vaat("Bir emlak danışmanının bir günü", "gun_akisi", "Emlak danışmanının bir günü"), 0);
  assert.equal(vaat("Bir emlak danışmanının bir günü", "gun_akisi", "Saat 09:00, ilk randevu"), 2);
  assert.equal(vaat("A day in the life of a SaaS account executive", "gun_akisi", "A day in the life of an account executive", undefined, "en"), 0);
  assert.equal(vaat("A day in the life of a SaaS account executive", "gun_akisi", "One minute before the demo call", undefined, "en"), 2);
  // inceleme (doğruluk Y1): hikâye, liste, adım, karşılaştırma ve mitte kapak tasarım gereği kancadır → baslik_vaat koşmaz (konu_kopuk korur)
  assert.equal(vaat("Bir KOBİ'nin dijitalleşme hikâyesi", "hikaye", "Kâğıt faturaya veda"), 0);
  // §1 6) örneği ve PR öncesi geçen en yaygın istem türü: makul başlık + kanca kapak geçer (TR + EN)
  const kancaKapak = [["Satış ekiplerinin pazartesi sabahı yaptığı 4 hata", "liste", "Pazartesi sabahı satışı öldüren 4 hata", "Pazartesi 09:00. Pipeline hâlâ boş."],
    ["LinkedIn'de DM ile müşteri bulmanın 5 yolu", "liste", "DM ile müşteri bulmanın 5 yolu", "İlk mesajın neden yanıtsız kalıyor?"],
    ["LinkedIn şirket sayfası nasıl kurulur", "adim", "Şirket sayfanı 4 adımda kur", "Sayfan boş görünüyor mu?"],
    ["Excel mi CRM mi?", "karsilastirma", "Excel mi CRM mi: 4 ölçüt", "Hangisi seni yavaşlatıyor?"],
    ["Soğuk arama hakkındaki 5 efsane", "mit_gercek", "Soğuk aramanın 5 efsanesi", "Herkes bunu yanlış biliyor"]];
  for (const [istem, y, b, k] of kancaKapak) assert.equal(vaat(istem, y, b, k), 0, istem);
  assert.equal(vaat("10 tips for better LinkedIn posts", "liste", "Better LinkedIn posts in 4 moves", "Nobody reads your posts?", "en"), 0);
  // yapı yok (opt.kalite.yapi null) → baslik_vaat koşmaz (konu_kopuk ayrı kural)
  const p = { ...gunAkisi(), baslik: "Kâğıt faturaya veda" };
  assert.equal(kod(proDenetle(p, { kalite: { istem: "Bir KOBİ'nin dijitalleşme hikâyesi", not: "", vaat: true, yapi: null }, dil: "tr" })).includes("baslik_vaat"), false);
  // kök kuralı yalnız istem dili proje diliyle aynıyken; değilse yapının vaat deseni (gün akışında "gün", "sabahtan", "daily" …)
  assert.equal(vaat(GUN, "gun_akisi", "A trader's daily routine", undefined, "en"), 0);
  // inceleme (sadakat O1): "rutin" gün akışı vaadi değil (istem rutin demiyorsa); dilim kelimesi başlığı düşürür, kapak alt satırla vaadi taşıyabilir
  assert.equal(vaat(GUN, "gun_akisi", "Day trader'ın seans öncesi rutini", "Day trader'ın bir günü"), 1, "başlık daralttı");
  assert.equal(vaat(GUN, "gun_akisi", "Day trader'ın sabah rutini", "Day trader'ın bir günü"), 1, "rutin vaat değil");
  assert.equal(vaat("Bir CFO'nun günlük rutini", "gun_akisi", "CFO'nun günlük rutini"), 0, "istem rutin diyorsa vaat");
  assert.equal(vaat(GUN, "gun_akisi", "Seans açılmadan: trader'ın bir günü", "Trader'ın bir günü"), 1, "vaat olsa da dilim kelimesi başlığı düşürür");
  assert.equal(vaat("Day traderın seans öncesi günü", "gun_akisi", "Day trader'ın seans öncesi günü"), 0, "istemde geçen dilim serbest");
  // inceleme (doğruluk D3): POV'da "CRM'i" tek "i" değil; öncesi-sonrası iki ucu birlikte ister
  assert.equal(vaat("POV: CRM'e geçen satış ekibi", "pov", "Ekip CRM'i seviyor", undefined, "en"), 2);
  assert.equal(vaat("POV: CRM'e geçen satış ekibi", "pov", "POV: I run the sales team", undefined, "en"), 0);
  assert.equal(vaat("CRM kullanmadan önce ve sonra satış ekibi", "once_sonra", "Toplantıdan sonra", undefined, "en"), 2);
  assert.equal(vaat("CRM kullanmadan önce ve sonra satış ekibi", "once_sonra", "Önce Excel, sonra CRM", undefined, "en"), 0);
  assert.equal(vaat(GUN, "gun_akisi", "One minute before the bell", undefined, "en"), 2);
  // revize notu yeni kapsamı söylüyorsa notun kökleri de geçer (başlık notu taşır; yapiSec işaretsiz notta yapı bağlamaz, bu yalnız bir güvenlik ağıdır)
  const rv = { ...gunAkisi(), baslik: "Trader'ın öğle arası molası" };
  const rvOpt = not => ({ kalite: { istem: GUN, not, vaat: true, yapi: "gun_akisi" }, dil: "tr" });
  const rvBaslik = not => proDenetle(rv, rvOpt(not)).hatalar.some(h => h.yol === "baslik" && h.kod === "baslik_vaat");
  assert.equal(rvBaslik(""), true, "notsuz: istemin kapsamı (bütün gün) yok");
  assert.equal(rvBaslik("Sadece öğle arası molasını anlat"), false, "not kapsamı daralttı: başlık notu taşıyor");
});

test("vpux41 rakam: an saatleri (06:45) ve an sayısı yapısal; saatli başlık uydurma_rakam almaz", () => {
  const p = gunAkisi(); p.baslik = "Day trader'ın bir günü: 06:45'ten 18:30'a";
  assert.deepEqual(isDenetle(p, GIRDI3, {}), { ok: true, hatalar: [] });
  const be = gunAkisi(); be.sahneler[0].metinler[1].metin = "5 an, tek masa";
  assert.deepEqual(isDenetle(be, GIRDI3, {}).hatalar, [], "an sayısı yapısal sayı");
  const uy = gunAkisi(); uy.sahneler[2].metinler[2].metin = "Üç hisse yerine 37 hisse";
  assert.ok(kod(isDenetle(uy, GIRDI3, {})).includes("uydurma_rakam"), "yapısal olmayan sayı yine yakalanır");
});

// ---------------------------------------------------------------- sahne yazarı avps4 ----------------------------------------------------------------
test("vpux41 sahne avps4 (vpux43: avps5): göreli ölçü, kod bütçesi satırı yalnız konuda (n=8 → 4608, n=24 → 1194), J–M yalnız konu, kadro ve yerleşim, an düzeni; açı veride değil ≤ 16 KB", () => {
  assert.equal(PRO_SAHNE_SURUM, "avps8", "vpux43: anlatı primitifleri + öneri satırları; vpux45: hap zaman çizgisinin yuvasında, N kapanış, O kontrast");
  for (const k of ["Bütün ölçüler göreli: var u = y.w / 1080", "sabit piksel yazma", "Kullanıcı mesajında kod bütçesi varsa", "yoksa KURALLAR 8 (en çok 12 KB, hedef 10 KB)", "İKON ADLARI",
    "J–M yalnız y.veri.pro.bicim \"konu\" iken geçerlidir", "elle yol çizerek insan, ekran, masa yapma", "y.pro.karakter(c, k.kim, x, y, boy, {renk: k.renk",
    "Arka düzlem bir mekândır", "y.pro.kapak'ın kendi dekoru serbest", "y.veri.pro.yerlesim verildiyse uygula", "gorsel_ust", "gorsel_alt", "yakin_plan",
    "duzen \"an\"", "rol \"ust\" metni üstte küçük hap", "zemin paleti aynı kalır"]) assert.ok(PRO_SAHNE_EK.includes(k), k);
  assert.ok(!PRO_SAHNE_EK.includes("Ardışık iki sahne aynı yerleşimi kullanmaz"), "inceleme (sadakat O2): komşuyu görmeyen yazara uyulamaz kural kalktı");
  assert.ok(PRO_SAHNE_EK.includes(IKON_LISTE), "ikon listesi YAR3 ile aynı kaynaktan");
  assert.deepEqual([kodButce(8), kodButce(24), kodButce(3), kodButce(0)], [4608, 1194, 6144, 6144]);
  const p = gunAkisi();
  const v = proSahneVeri(p, "an_2").veri;
  assert.equal(v.pro.no, 2);
  assert.equal(v.pro.adet, 5);
  assert.equal(v.pro.yapi, "gun_akisi");
  // inceleme (doğruluk D1): brif.aci veriye girmez (ekrana çıkmasın); kullanıcı mesajında "ekrana yazma" notlu bağlam satırı
  assert.equal("aci" in v.pro, false);
  assert.match(JSON.stringify(sahneIstem(p, "an_2", v).user), /Videonun açısı \(yalnız bağlam; ekrana yazma\): Disiplinli bir day trader'ın sabahtan akşama günü/);
  // inceleme (sadakat Y3): kadroda olan ad korunur, gömlek ana karakterde vurgu; inceleme (sadakat O2): değer sahnesi sırayla yerleşim alır
  assert.deepEqual(v.pro.karakterler, [{ id: "kaan", ad: "Kaan", rol: "day trader", ifade: "odaklı", kim: "kaan", renk: "vurgu" }]);
  assert.deepEqual(AN.map((_, i) => proSahneVeri(p, `an_${i + 1}`).veri.pro.yerlesim), ["gorsel_ust", "gorsel_alt", "yakin_plan", "gorsel_ust", "gorsel_alt"]);
  assert.equal(proSahneVeri(p, "kapak").veri.pro.yerlesim, undefined, "kapakta yerleşim yok");
  // kadroda olmayan adlar çakışmasız sabit kadro adı alır; aynı proje her sahnede aynı figür
  const kad = { ...p, karakterler: [{ id: "a", ad: "Elif", rol: "trader", ifade: "" }, { id: "b", ad: "Ada", rol: "müdür", ifade: "" }, { id: "c", ad: "Kerem", rol: "analist", ifade: "" }] };
  kad.sahneler = p.sahneler.map(x => ({ ...x, karakterler: ["a", "b", "c"] }));
  const kl = id => proSahneVeri(kad, id).veri.pro.karakterler.map(k => [k.id, k.kim, k.renk].join(":"));
  assert.deepEqual(kl("an_1"), ["a:arda:vurgu", "b:ada:ikincil", "c:beren:ikincil"]);
  assert.deepEqual(kl("an_4"), kl("an_1"), "sahneden bağımsız");
  assert.ok(Buffer.byteLength(JSON.stringify(v)) <= 16384);
  const kv = proSahneVeri(p, "kapak").veri;
  assert.equal(kv.pro.no, undefined, "kapakta sıra yok");
  assert.equal(kv.pro.adet, 5);
  const ornek = daytraderOrnek();
  const pv = (pr, id) => proSahneVeri(pr, id).veri.pro;
  assert.deepEqual([pv(ornek, "madde_3").no, pv(ornek, "madde_3").adet, pv(ornek, "kanit").no], [3, 4, undefined]);
  assert.equal(pv(ornek, "madde_1").yapi, undefined, "yapısız eski proje: alan yok");
  const uzunAci = { ...gunAkisi(), brif: { ...gunAkisi().brif, aci: "a".repeat(200) } };
  assert.match(JSON.stringify(sahneIstem(uzunAci, "an_1", proSahneVeri(uzunAci, "an_1").veri).user), new RegExp("ekrana yazma\\): " + "a".repeat(80) + "\\\\n"));
  // ikili seç (konu değil): yeni alanlar yazılmaz (eski veri bayt bayt)
  const ik = { ...gunAkisi(), bicim: "ikili_sec" };
  const iv = pv(ik, "an_1");
  assert.ok(!("no" in iv) && !("adet" in iv) && !("yapi" in iv) && !("aci" in iv) && !("yerlesim" in iv));
  assert.deepEqual(iv.karakterler, [{ id: "kaan", ad: "Kaan", rol: "day trader", ifade: "odaklı" }], "konu dışında kadro alanı yok");
  // inceleme (doğruluk O2, sadakat D6): bütçe ve açı satırı yalnız konuda; öteki biçimde kullanıcı mesajı eskisi (KURALLAR 8)
  const iu = sahneIstem(ik, "an_1", proSahneVeri(ik, "an_1").veri).user;
  assert.ok(!iu.includes("Kod bütçesi") && !iu.includes("Videonun açısı"), iu);
  const metin = x => JSON.stringify(x);
  assert.match(metin(sahneIstem(p, "an_2", v)), /Kod bütçesi: en çok 5339 bayt\./, "7 sahne: floor(40960 / 7) − 512");
  assert.match(metin(sahneIstem(ornek, "madde_1", proSahneVeri(ornek, "madde_1").veri)), /Kod bütçesi: en çok 4608 bayt\./, "8 sahne");
  const cok = { ...ornek, sahneler: Array.from({ length: 24 }, (_, i) => ({ ...ornek.sahneler[2], id: `s${i}` })) };
  assert.match(metin(sahneIstem(cok, "s3", proSahneVeri(cok, "s3").veri)), /Kod bütçesi: en çok 1194 bayt\./, "24 sahne");
});

test("vpux41 sahne paritesi: PRO_SAHNE_EK'te anılan her y yardımcısı kp1 YARDIM'da, y.pro.<ad> kp1 PRO'da; ikon adları kp1 IKON_VERI'de", t => {
  let kp1;
  // vpux43: önce çalışma ağacındaki kp1 (aynı commit'te değişen kabukla parite), sparse checkout'ta yoksa HEAD'deki
  try { kp1 = readFileSync(fileURLToPath(new URL("../../apps/smc-sahne/public/kp1.html", import.meta.url)), "utf8"); } catch { kp1 = null; }
  if (!kp1) try { kp1 = execFileSync("git", ["show", "HEAD:apps/smc-sahne/public/kp1.html"], { cwd: fileURLToPath(new URL(".", import.meta.url)), encoding: "utf8", maxBuffer: 8 << 20, stdio: ["ignore", "pipe", "ignore"] }); } catch { kp1 = null; }
  if (!kp1) { t.skip("kp1.html okunamadı (sparse / git yok)"); return; }
  const anahtar = blok => [...blok.matchAll(/(?:^|[{,\s])([a-zA-Z]+)\s*:/g)].map(m => m[1]);
  const yardim = new Set(anahtar(kp1.match(/var YARDIM = _dondur\(\{([\s\S]*?)\}\);/)[1]));
  const pro = new Set(anahtar(kp1.match(/var PRO = _dondur\(\{([\s\S]*?)\}\);/)[1]));
  const alan = new Set(["w", "h", "sure", "ilerleme", "fps", "guvenli", "rnd", "tohum", "palet", "font", "dil", "veri"]);
  const adlar = [...new Set([...PRO_SAHNE_EK.matchAll(/\by\.([a-zA-Z]+)(?:\.([a-zA-Z]+))?/g)].map(m => [m[1], m[2]]).map(x => x.join(".")))];
  for (const a of adlar) {
    const [b, c] = a.split(".");
    if (alan.has(b)) continue;
    assert.ok(yardim.has(b), "YARDIM'da yok: y." + b);
    if (b === "pro" && c) assert.ok(pro.has(c), "PRO'da yok: y.pro." + c);
  }
  const ikonBlok = kp1.slice(kp1.indexOf("var IKON_VERI = {"), kp1.indexOf("};", kp1.indexOf("var IKON_VERI = {")));
  const ikon = new Set([...ikonBlok.matchAll(/^\s+([a-z_0-9]+): '/gm)].map(m => m[1]));
  assert.ok(ikon.size > 100, "IKON_VERI okundu: " + ikon.size);
  const liste = IKON_LISTE.split("\n").flatMap(s => s.split(":")[1].trim().split(/\s+/));
  for (const ad of liste) assert.ok(ikon.has(ad), "IKON_VERI'de yok: " + ad);
});

// ---------------------------------------------------------------- eleştirmen avpe5 ----------------------------------------------------------------
test("vpux41 eleştirmen avpe5 (vpux43: avpe6): içerik puanında istek alanı (yalnız ölçüm); avpe4 üç alanlı kayıt üç alanla döner; görsel anlatım maddesi yalnız konu", async () => {
  assert.equal(PRO_ELESTIRI_SURUM, "avpe10", "vpux43: görsel anlatım maddesi anlatı primitiflerini anar; vpux44: yeniden alanı; vpux45: yama yazamıyorsan yeniden");
  assert.deepEqual([...ICERIK_ALAN], ["kanca", "deger", "konu", "istek"]);
  assert.deepEqual(icerikTemizle({ kanca: 8, deger: 7, konu: 9, istek: 2 }), { kanca: 8, deger: 7, konu: 9, istek: 2 });
  // inceleme (doğruluk D5): avpe4 kaydı (istek yok) ölçümü kaybetmez; başka alan eksikse yine null
  assert.deepEqual(icerikTemizle({ kanca: 8, deger: 7, konu: 9 }), { kanca: 8, deger: 7, konu: 9 });
  assert.equal(icerikTemizle({ kanca: 8, deger: 7, istek: 9 }), null);
  assert.equal(icerikTemizle({ kanca: 8 }), null);
  const { ELESTIRI_SISTEM } = await import("./aivideo-pro-elestir.js");
  assert.ok(ELESTIRI_SISTEM.includes("konu biçiminde görsel anlatım"), "inceleme (doğruluk O2): görsel anlatım maddesi yalnız konu");
  assert.ok(ELESTIRI_SISTEM.includes("anlatı yapılarında: akışı ve dönümü somut anlarla görüyor mu"), "inceleme (sadakat O4)");
});

// ---------------------------------------------------------------- CPU ----------------------------------------------------------------
test("vpux41 CPU: 2000 kod noktalı kötü durum istemlerinde yapiIsaret medyan ≤ 1 ms, p99 ≤ 8 ms; en büyük gün akışı projesinde istekli proDenetle medyan < 1 ms", async () => {
  const kotu = ["gün ".repeat(500), "bir günü ".repeat(222), "a".repeat(2000), "önce sonra ".repeat(181), "day in the life ".repeat(125), "nasıl ".repeat(333), "ğ1:".repeat(666),
    "mi mı vs ".repeat(222), "perde arkası ".repeat(153), "ben bir satış uzmanı olarak ".repeat(72), "haftanın en yoğun günü ".repeat(87), "ofiste bir gün ".repeat(134),
    "yarar mı şart mı ".repeat(118)].map(s => [...s].slice(0, 2000).join(""));
  let j = 0;
  const { medyan, p99 } = await butceOlc(() => yapiIsaret(kotu[j++ % kotu.length]), { isinma: 50, ornek: 400, kosul: s => s.medyan <= 1 && s.p99 <= 8 });
  assert.ok(medyan <= 1, `yapiIsaret medyan ${medyan.toFixed(3)} ms`);
  assert.ok(p99 <= 8, `yapiIsaret p99 ${p99.toFixed(3)} ms`);
  const buyuk = gunAkisi(); buyuk.sure_ms = 60000;
  buyuk.sahneler.forEach(s => { s.yonerge = "y".repeat(PRO_SINIR.YONERGE_MAX); s.seslendirme = "Ş".repeat(200); });
  const g = { ...GIRDI3, istem: "ğ ".repeat(1000), sure_sn: 60 };
  assert.ok(Buffer.byteLength(JSON.stringify(buyuk)) <= PRO_SINIR.VERI_MAX);
  const d = await butceOlc(() => isDenetle(buyuk, g, {}), { isinma: 50, ornek: 300, kosul: s => s.medyan < 1 && s.p99 <= 8 });
  assert.ok(d.medyan < 1, `isDenetle medyan ${d.medyan.toFixed(3)} ms`);
  assert.ok(d.p99 <= 8, `isDenetle p99 ${d.p99.toFixed(3)} ms`);
});

// ---------------------------------------------------------------- 3.2 uçtan uca (sahte LLM) ----------------------------------------------------------------
test("vpux41 uç 1: 'Day traderın bir günü' → örnek liste planı reddedilir (yapi_istek_disi + baslik_vaat) → onarım turu gün akışı yazar → iş sahne; girdi yapi/oto/kural/avp6", async () => {
  const db = freshDb();
  const s = siraliFetch([akis({ ...daytraderOrnek(), yapi: "liste" }), akis(gunAkisi())]);
  const r = await call(db, { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30 }, { f: s.f, path: YONET });
  assert.equal(r.status, 200, JSON.stringify(r.body));
  assert.equal(s.istekler.length, 2, "tek onarım çağrısı");
  assert.deepEqual(r.body.denetim, { ok: true, hatalar: [] });
  assert.equal(r.body.istem_surum, "avp7");
  assert.equal(r.body.proje.yapi, "gun_akisi");
  const m0 = mesajMetni(s.istekler[0]), m1 = mesajMetni(s.istekler[1]);
  assert.equal(m0.match(/^- istek_yapisi: gun_akisi \(/gm).length, 1);
  assert.ok(m0.includes("- bicim: oto (konuya göre sen seç; §1'e göre; yalnız şunlar: konu)"), "oto daraltıldı");
  const blok = m1.split("<denetim_hatalari>")[1].split("</denetim_hatalari>")[0];
  assert.match(blok, /\n- yapi_istek_disi \(yapi; beklenen: gun_akisi\): /);
  assert.match(blok, /\n- baslik_vaat \(baslik\): /);
  assert.ok(!blok.includes("Seans"), "model metni bloğa girmez");
  assert.equal(m1.match(/^- istek_yapisi: gun_akisi \(/gm).length, 1, "onarımda da istek satırı");
  assert.deepEqual(s.istekler[1].body.system, s.istekler[0].body.system, "sistem bloğu aynı (önbellek)");
  assert.deepEqual(s.istekler[0].body.output_config.format.schema.properties.yapi.enum, [...PRO_YAPI]);
  const is = db.prepare("SELECT durum, girdi FROM aivideo_pro_is").get();
  assert.equal(is.durum, "sahne");
  const g = JSON.parse(is.girdi);
  assert.equal(g.yapi, "gun_akisi");
  assert.deepEqual(g.oto_izinli, ["konu"]);
  assert.equal(g.kural, 4);
  assert.ok(g.kanca_aday.length === 3 && g.kanca_aday.includes("senaryo") && g.kanca_aday.every(x => YAPI_KANCA.gun_akisi.includes(x)), g.kanca_aday.join());
});

test("vpux41 uç 2–3: uyumlu plan tek çağrıda geçer; iki plan da uymazsa denetim taslağı, ücretsiz tekrarın ilk çağrısı yapi_istek_disi'yi taşır", async () => {
  let db = freshDb();
  let s = siraliFetch([akis(gunAkisi())]);
  let r = await call(db, { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30 }, { f: s.f, path: YONET });
  assert.equal(s.istekler.length, 1);
  assert.deepEqual(r.body.denetim, { ok: true, hatalar: [] });
  db = freshDb();
  s = siraliFetch([akis({ ...daytraderOrnek(), yapi: "liste" }), akis({ ...daytraderOrnek(), yapi: "liste" })]);
  r = await call(db, { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30 }, { f: s.f, path: YONET });
  assert.equal(r.status, 200);
  assert.ok(kod(r.body.denetim).includes("yapi_istek_disi") && kod(r.body.denetim).includes("baslik_vaat"), kod(r.body.denetim));
  const k = r.body.is_id;
  assert.deepEqual({ ...db.prepare("SELECT durum, taslak_neden FROM aivideo_pro_is WHERE is_id = ?").get(k) }, { durum: "taslak", taslak_neden: "denetim" });
  const st = await call(db, { is_id: k });
  assert.ok(st.body.denetim_kodlari.includes("yapi_istek_disi"), "isDenetle kayıtlı girdiyle (kural 3, yapi)");
  // ücretsiz tekrar kaynağın ailesini (senaryo) dışarıda tutar → çapa kimlik
  const t = siraliFetch([akis({ ...gunAkisi(), kanca_tur: "kimlik" })]);
  const rt = await call(db, { tekrar: k }, { f: t.f, path: YONET });
  assert.equal(rt.status, 200, JSON.stringify(rt.body));
  const mt = mesajMetni(t.istekler[0]);
  assert.match(mt.split("<denetim_hatalari>")[1] || "", /- yapi_istek_disi \(yapi; beklenen: gun_akisi\)/);
  assert.deepEqual(rt.body.denetim, { ok: true, hatalar: [] });
  assert.equal(isGirdi(db, rt.body.is_id).yapi, "gun_akisi", "tekrar yapıyı yeniden çıkarır");
});

test("vpux41 uç 5–6: seçili sohbet → istek satırı ve yapı yok; yapısız istem → girdi.yapi yok, mesaj satırsız; kural 2 kayıtlı iş /pro/is'te değişmez", async () => {
  let db = freshDb();
  let s = siraliFetch([akis()]);
  await call(db, { istem: GUN, bicim: "sohbet", dil: "tr", sure_sn: 30 }, { f: s.f, path: YONET });
  assert.ok(!mesajMetni(s.istekler[0]).includes("istek_yapisi"));
  let g = JSON.parse(db.prepare("SELECT girdi FROM aivideo_pro_is").get().girdi);
  assert.equal("yapi" in g, false);
  assert.equal(g.kural, 4);
  db = freshDb();
  s = siraliFetch([akis()]);
  await call(db, { istem: "1–4 arası bir kutu seç: pazarlama taktiği", bicim: "oto", dil: "tr", sure_sn: 30 }, { f: s.f, path: YONET });
  assert.ok(!mesajMetni(s.istekler[0]).includes("istek_yapisi"));
  g = JSON.parse(db.prepare("SELECT girdi FROM aivideo_pro_is").get().girdi);
  assert.equal("yapi" in g, false);
  assert.ok(!(Array.isArray(g.oto_izinli) && g.oto_izinli.length === 1 && g.oto_izinli[0] === "konu"), "yapısız istemde oto daralmaz");
  // kural 2 kayıtlı iş: D1'deki örnek proje ve girdisi → /pro/is denetimi temiz (bugünkü)
  db = freshDb();
  const g2 = { istem: GUN, bicim: "oto", dil: "tr", sure_sn: 30, marka_sesi: true, kural: 2, oto_izinli: ["konu", "sohbet"], kanca_aday: ["senaryo", "liste", "kimlik"], kabuk: "kp1?v=2" };
  // denetim_kodlari yalnız denetim taslağında döner: kayıtlı kural 2 işinde örnek proje (yapısız) yeni kod almaz
  db.prepare(`INSERT INTO aivideo_pro_is (is_id, kullanici, durum, usd, olusturma, girdi, tohum, proje, deneme_hak, taslak_neden) VALUES (?, 2, 'taslak', 0, 1, ?, 5, ?, 0, 'denetim')`)
    .run("e".repeat(32), JSON.stringify(g2), JSON.stringify(daytraderOrnek()));
  const st = await call(db, { is_id: "e".repeat(32) }, { f: HATA_YOK });
  assert.equal(st.status, 200);
  assert.deepEqual(st.body.denetim_kodlari, []);
});

test("vpux41 uç 4: kuyruk tüketicisi (arkaIstem) girdi.yapi'yı iş satırından okur — kullanıcı mesajı HTTP yoluyla aynı satırı taşır", async () => {
  const ARKA = await import("./aivideo-pro-arka.js");
  const { d1 } = await import("./aivideo-pro-test-ortam.mjs");
  const db = freshDb();
  const pro = proAyar({ AIVIDEO_F18: JSON.stringify({ pro: { acik: "" } }) });
  const g = { ...GIRDI3, kabuk: "kp1?v=2" };
  const is = { is_id: "f".repeat(32), girdi: JSON.stringify(g), tohum: 9 };
  const ist = await ARKA.arkaIstem({ db: d1(db), env: {} }, pro, is, { user: { id: 2 }, site: "app.socialmediacorner.co" });
  assert.equal(ist.istem.user.match(/^- istek_yapisi: gun_akisi \(/gm).length, 1);
  const { yapi: _y, ...yapisiz } = g;
  const ist2 = await ARKA.arkaIstem({ db: d1(db), env: {} }, pro, { ...is, girdi: JSON.stringify(yapisiz) }, { user: { id: 2 }, site: "app.socialmediacorner.co" });
  assert.equal(ist.istem.user.replace(/^- istek_yapisi: [^\n]*\n/m, ""), ist2.istem.user, "satır dışında aynı");
});
