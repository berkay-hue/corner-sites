// node --test src/aivideo-pro-olgu.test.mjs — vpux32c: rakam kuralı (rakamDenetle), D2 uyarı notu (uyariNotu, aciklamaNotEkle), kaynaklar
// (kaynakKur, kaynakOlgu) ve kullanıcı mesajı satırları (istemdeki_rakamlar, kapanis_notu, <arastirma>). Saf fonksiyonlar; LLM/ağ/D1 yok.
import { test } from "node:test";
import assert from "node:assert/strict";

const O = await import("./aivideo-pro-olgu.js");
const { metinSayilari, sayiKumesi, istemSayilari, rakamDenetle, uyariNotu, aciklamaNotEkle, kaynakKur, kaynakOlgu, kaynakOlguTam, olguBirlestir, katlaTr, UYARI } = O;
const { proDenetle, PRO_SINIR } = await import("./aivideo-pro-sema.js");
const { proIstem, rakamSatiri, uyariSatiri, arastirmaSatirlari, ONARIM_ACIKLAMA, PRO_SISTEM_BLOK } = await import("./aivideo-pro-istem.js");

const PALET = { zemin: "#fff7e6", metin: "#1a1a1a", vurgu: "#ffb71b", ikincil: "#3a6ea5" };
const BRIF = { kitle: "B2B satış ekipleri", sorun: "Takip e-postası geç gidiyor", aci: "Küçük alışkanlık büyük fark", vaat: "Bu hafta denenecek dört alışkanlık" };
// 4 maddeli konu projesi; maddeler parametreli (rakam denemeleri için)
function konu({ baslik = "Satış ekibini değiştiren 4 alışkanlık", maddeler = ["Açılıştan önce plan", "Tek takip saati", "Öğle molası ekransız", "Gün sonu not"],
  alt = "Kısa bir nasıl cümlesi.", kapanis = "Takip et.", cta = "Hangisini yapıyorsun? Yorumlara yaz.", aciklama = "" } = {}) {
  const bos = { karakterler: [], secenekler: [], yonerge: "", seslendirme: "" };
  return { sema: "pro1", brif: { ...BRIF }, bicim: "konu", dil: "tr", baslik, sure_ms: 30000, tohum: 1, palet: { ...PALET }, karakterler: [], secenekler: [],
    sahneler: [{ id: "kapak", duzen: "kapak", sure_ms: 4000, ...bos, metinler: [{ rol: "baslik", metin: "Bu hafta dene" }] },
      ...maddeler.map((b, i) => ({ id: `m${i + 1}`, duzen: "madde", sure_ms: 5500, ...bos, metinler: [{ rol: "baslik", metin: b }, { rol: "alt", metin: alt }] })),
      { id: "son", duzen: "kapanis", sure_ms: 4000, ...bos, metinler: [{ rol: "cta", metin: cta }] }],
    kapanis, aciklama, etiketler: [] };
}
const kodlar = (obj, r) => { const h = []; rakamDenetle(h, obj, r); return h; };
const R = (o = {}) => ({ istem: "Satış ekipleri için takip alışkanlıkları", not: "", olgular: [], sure_sn: 30, ...o });
const madde2 = metin => konu({ maddeler: ["Açılıştan önce plan", metin, "Öğle molası ekransız", "Gün sonu not"] });

test("vpux32c metinSayilari: oran (%90, yüzde 30, 12 percent), binlik/ondalık yorumları, saat 09:29 / 7/24 / B2B / Q4 sayı değil, sıra bağlamı", () => {
  const l = metinSayilari("%90 kişi, 10.000 TL, saat 09:29, 7/24 destek, B2B Q4 H1, 4,5 kat, yüzde 30 ve 12 percent; 2026");
  assert.deepEqual(l.map(s => [s.d, s.oran]), [[[90], true], [[10000, 10], false], [[4.5], false], [[30], true], [[12], true], [[2026], false]]);
  assert.deepEqual(metinSayilari("Saat 9:05'te 24/7 açık"), []);
  assert.deepEqual(metinSayilari("1.234.567 kullanıcı")[0].d, [1234567]);
  assert.deepEqual(metinSayilari("15dk ve 10x")[0].d, [15]);
  assert.equal(metinSayilari("3. adım")[0].sira, true);
  assert.equal(metinSayilari("Adım 2")[0].sira, true);
  assert.equal(metinSayilari("3 yıl")[0].sira, false);
  assert.equal(metinSayilari("3")[0].sira, true, "yalnız sayı (rozet)");
  for (const v of [null, 5, "", "rakamsız metin"]) assert.deepEqual(metinSayilari(v), []);
  assert.equal(metinSayilari("1 ".repeat(500)).length, 64, "üst sınır");
  assert.deepEqual([...sayiKumesi("10.000", 7, ["%5"])].sort(), ["10", "10000", "5", "7"]);
  assert.deepEqual(istemSayilari("5 yolda 3 hata", "5 ve 2"), [2, 3, 5]);
});

test("vpux32c rakamDenetle: konu biçiminde kaynaksız oran → uydurma_oran, kaynaksız rakam → uydurma_rakam; '4 alışkanlık' (madde sayısı), '3. adım', süre, yalın yıl, saat, B2B/Q4 geçer", () => {
  assert.deepEqual(kodlar(konu(), R()), [], "temel proje temiz");
  // YOL ölçütleri
  assert.deepEqual(kodlar(konu({ baslik: "Satışçıların %90'ı bunu atlıyor" }), R()), [{ yol: "baslik", kod: "uydurma_oran", n: 90 }]);
  assert.deepEqual(kodlar(madde2("3 yıl kazanırdım"), R()), [{ yol: "sahneler.2.metinler.0.metin", kod: "uydurma_rakam", n: 3 }]);
  assert.deepEqual(kodlar(konu({ baslik: "4 alışkanlık" }), R()), [], "madde sayısı yapısal");
  for (const t of ["3. adım", "Adım 2", "1)", "2/4", "3’üncü kural", "1st step", "3", "30 saniyede", "09:29 toplantısı", "B2B ve Q4 planı", "7/24 takip", "2026 planı"])
    assert.deepEqual(kodlar(madde2(t), R()), [], t);
  for (const t of ["5 dakika", "3 yıl", "12 müşteri", "%40 daha hızlı", "yüzde 40", "6 kat"]) assert.equal(kodlar(madde2(t), R()).length, 1, t);
  // kaynaklar: istem, revize notu, olgu sayısı ve olgunun metnindeki öteki sayılar
  assert.deepEqual(kodlar(konu({ baslik: "Satışçıların %90'ı bunu atlıyor" }), R({ istem: "Satışçıların %90'ı takibi atlıyor" })), []);
  assert.deepEqual(kodlar(madde2("5 dakika yeter"), R({ not: "5 dakikalık bir ipucu ekle" })), []);
  const olgu = { sayi: 75, metin: "B2B alıcıların %75'i 2025'te satın almadan önce 3 kaynağa bakıyor (1.200 kişi)." };
  assert.deepEqual(kodlar(konu({ baslik: "Alıcıların %75'i önce araştırıyor" }), R({ olgular: [olgu] })), []);
  assert.deepEqual(kodlar(madde2("1.200 kişiye soruldu"), R({ olgular: [olgu] })), []);
  assert.equal(kodlar(madde2("%76 önce araştırır"), R({ olgular: [olgu] }))[0].kod, "uydurma_oran", "yakın ama başka sayı");
  // kural kapsamı: yalnız konu ve yalnız r verilince; kod başına alan başına bir hata; kapanış ve alt metinler denetlenir
  assert.deepEqual(kodlar({ ...konu({ baslik: "%90" }), bicim: "ikili_sec" }, R()), []);
  assert.deepEqual(kodlar(konu({ baslik: "%90" }), null), []);
  assert.deepEqual(kodlar(konu({ baslik: "%90 ve %80, 7 ve 9 kişi" }), R()).map(h => h.kod), ["uydurma_oran", "uydurma_rakam"]);
  assert.deepEqual(kodlar(konu({ kapanis: "Takip et, 9 ipucu daha" }), R()).map(h => h.yol), ["kapanis"]);
  assert.deepEqual(kodlar(konu({ alt: "Bunu 8 hafta dene." }), R()).map(h => h.yol), [1, 2, 3, 4].map(i => `sahneler.${i}.metinler.1.metin`));
});

test("vpux32c inceleme 1 + 7: noktalı saat yalnız saat bağlamında, 1:1 / 80/20 sabit terim; yıl yalnız birimsiz ('1999 TL', '$1999', '2000 müşteriye' yıl değil)", () => {
  for (const t of ["Piyasa 10.00'da açılır", "Saat 09.30 toplantısı", "sabah 8.45 planı", "09.00–18.00 arası", "Meet at 9.30 pm", "17.30 da kapat", "1:1 görüşme", "80/20 kuralı", "1-on-1 meeting"])
    assert.deepEqual(metinSayilari(t), [], t);
  assert.deepEqual(metinSayilari("Fiyat 4.50 oldu")[0].d, [4.5], "bağlamsız noktalı sayı saat değil");
  assert.deepEqual(metinSayilari("Saat 25.30'da")[0].d, [25.3], "geçersiz saat sayıdır");
  for (const t of ["Piyasa 10.00'da açılır", "Saat 09.30 toplantısı", "1:1 görüşme", "80/20 kuralı", "2026 planı", "2026'da yeni dönem", "In 2025 buyers changed"])
    assert.deepEqual(kodlar(madde2(t), R()), [], t);
  for (const t of ["2000 müşteriye ulaş", "1999 TL", "$1999 tasarruf", "2500 lead topla"])
    assert.deepEqual(kodlar(madde2(t), R()).map(h => h.kod), ["uydurma_rakam"], t);
});

test("vpux32c proDenetle opt.rakam: kodlar denetim listesine girer (onarım turu alır); opt.rakam yoksa (metin düzeltme, eski çağrı) kural yok", () => {
  const p = konu({ baslik: "Satışçıların %90'ı bunu atlıyor" });
  const d = proDenetle(p, { bicim: "konu", dil: "tr", rakam: R() });
  assert.equal(d.ok, false);
  assert.deepEqual(d.hatalar.filter(h => h.kod.startsWith("uydurma")).map(h => h.kod), ["uydurma_oran"]);
  assert.equal(proDenetle(p, { bicim: "konu", dil: "tr" }).hatalar.some(h => h.kod.startsWith("uydurma")), false);
  // onarım açıklaması tabloda; kullanıcı metni onarım satırına girmez (yalnız bulunan sayı)
  assert.ok(ONARIM_ACIKLAMA.uydurma_oran && ONARIM_ACIKLAMA.uydurma_rakam);
  const u = proIstem({ istem: "Satış takibi", bicim: "konu", dil: "tr", sure_sn: 30, tohum: 1, onarim: d.hatalar }).user;
  assert.ok(u.includes("uydurma_oran"), u.slice(0, 400));
  assert.ok(!u.includes("bunu atlıyor"), "proje metni onarım satırına girmez");
});

test("vpux32c D2 uyarıNotu: trader / borsa / hisse / kripto / forex / yatırım → finans; sağlık; hukuk; dar desenler (hissetmek, davet, investigate) eşleşmez; EN metin", () => {
  for (const s of ["Day trader bir günde nasıl işlem almalı?", "Borsa İstanbul'da ilk adım", "Hisse seçerken 3 hata", "Kripto cüzdan güvenliği", "Forex'te risk",
    "Yatırım yaparken", "How investors read reports", "stock picking tips", "YATIRIM"]) assert.deepEqual(uyariNotu(s, "tr"), { alan: "finans", metin: "Yatırım tavsiyesi değildir." }, s);
  assert.deepEqual(uyariNotu("Day trader routine", "en"), { alan: "finans", metin: "Not financial advice." });
  assert.deepEqual(uyariNotu("Ofiste sağlıklı atıştırmalık", "tr"), { alan: "saglik", metin: "Tıbbi tavsiye değildir." });
  assert.deepEqual(uyariNotu("Diet for busy founders", "en"), { alan: "saglik", metin: "Not medical advice." });
  assert.deepEqual(uyariNotu("KVKK'ya uygun e-posta listesi", "tr"), { alan: "hukuk", metin: "Hukuki tavsiye değildir." });
  assert.deepEqual(uyariNotu("How to choose a lawyer", "en"), { alan: "hukuk", metin: "Not legal advice." });
  // inceleme 4: iş dili tuzakları not almaz; gerçek sağlık/finans/hukuk yine alır
  for (const s of ["Satış pipeline health nasıl ölçülür", "Customer health score rehberi", "Şirketinde sağlıklı büyüme", "Stock fotoğraf siteleri", "Best stock photo sites",
    "Hukuk bürosu için LinkedIn", "Avukatlar için LinkedIn içeriği", "Law firm marketing", "Out of stock emails", "Account health check"])
    assert.equal(uyariNotu(s, "tr"), null, s);
  for (const [s, alan] of [["Sağlık sektöründe satış", "saglik"], ["Sağlıksız beslenme ve verim", "saglik"], ["Health tips for founders", "saglik"], ["Avukat seçerken 3 soru", "hukuk"],
    ["Hukuki süreçte e-imza", "hukuk"], ["Stock picking", "finans"]]) assert.equal(uyariNotu(s, "tr")?.alan, alan, s);
  for (const s of ["Bu his seni hissettiriyor", "Müşteriyi etkinliğe davet et", "Investigate churn", "Satış ekibinin pazartesi hataları", "", null])
    assert.equal(uyariNotu(s, "tr"), null, String(s));
  assert.equal(uyariNotu("Yatırımcı sunumunda dava riski", "tr").alan, "finans", "birden çok alan: sıra finans → sağlık → hukuk");
  assert.equal(UYARI.length, 3);
  assert.equal(katlaTr("İŞLEM Çığır"), "islem cigir");
});

test("vpux32c D2 aciklamaNotEkle: not açıklamanın sonunda (boş satırla), zaten varsa tekrar yok; ACIKLAMA_MAX 2200 içinde, sığmazsa açıklama '…' ile kısalır", () => {
  const N = "Yatırım tavsiyesi değildir.";
  assert.equal(aciklamaNotEkle("Günün rutini.\n#trader", N), "Günün rutini.\n#trader\n\n" + N);
  assert.equal(aciklamaNotEkle("", N), N);
  assert.equal(aciklamaNotEkle("Not: yatirim tavsiyesi degildir.", N), "Not: yatirim tavsiyesi degildir.", "katlanmış eşleşme");
  assert.equal(aciklamaNotEkle("x", ""), "x");
  assert.equal(PRO_SINIR.ACIKLAMA_MAX, 2200);
  for (const n of [2100, 2172, 2173, 2195, 2200, 5000]) {
    const a = aciklamaNotEkle("ğ".repeat(n), N);
    assert.ok([...a].length <= 2200, `${n}: ${[...a].length}`);
    assert.ok(a.endsWith("\n\n" + N), String(n));
    if (n > 2171) assert.ok(a.includes("…\n\n"), "kısaldı " + n);
  }
  assert.equal([...aciklamaNotEkle("a".repeat(2171), N)].length, 2200, "tam sığan sınır");
  assert.equal(aciklamaNotEkle("a".repeat(2171), N).includes("…"), false);
});

test("vpux32c kaynakKur / kaynakOlgu: yalnız projede sayısı geçen olgular saklanır ({metin, sayi, kaynak_url, kaynak_ad}); kaynakOlgu aynı sayıları geri verir", () => {
  const olgular = [
    { metin: "B2B alıcıların %75'i satın almadan önce araştırıyor.", sayi: 75, birim: "%", kaynak_url: "https://ornek.org/a", kaynak_ad: "Örnek Enstitü", tarih: "2025" },
    { metin: "Satış e-postalarının 1.200 tanesinden 40'ı yanıt alıyor.", sayi: 40, birim: "", kaynak_url: "https://ornek.org/b", kaynak_ad: "Örnek", tarih: "" },
    { metin: "Toplantıların yarısı gereksiz bulunuyor: 52 dakika.", sayi: 52, birim: "dakika", kaynak_url: "https://ornek.org/c", kaynak_ad: "C", tarih: "" },
  ];
  const p = konu({ baslik: "Alıcıların %75'i önce araştırıyor", alt: "1.200 e-postadan yalnız bir kısmı yanıt alır." });
  const k = kaynakKur(p, olgular);
  assert.deepEqual(k, [
    { metin: olgular[0].metin, sayi: 75, kaynak_url: "https://ornek.org/a", kaynak_ad: "Örnek Enstitü" },
    { metin: olgular[1].metin, sayi: 40, kaynak_url: "https://ornek.org/b", kaynak_ad: "Örnek" },
  ], "1.200 olgunun metnindeki sayı: olgu kullanıldı sayılır; 52 projede yok");
  assert.deepEqual(kaynakKur(p, []), []);
  assert.deepEqual(kaynakKur(p, null), []);
  // /pro/is yeniden denetimi: kaydedilen kaynaklar aynı sonucu verir
  const pk = { ...p, kaynaklar: k };
  assert.deepEqual(kodlar(pk, R({ olgular: kaynakOlgu(pk) })), []);
  assert.deepEqual([...new Set(kodlar(pk, R({ olgular: kaynakOlgu({ ...p }) })).map(h => h.kod))], ["uydurma_oran", "uydurma_rakam"], "kaynaksız proje");
  for (const v of [null, {}, { kaynaklar: "x" }, { kaynaklar: [null, { sayi: "x" }] }]) assert.deepEqual(kaynakOlgu(v), [], JSON.stringify(v));
});

test("vpux32c inceleme 8 + 6: sıra bağlamındaki küçük sayı ('3. adım') olguyu kullanıldı saymaz, sıra dışı eşleşme sayar; kaynakOlguTam + olguBirlestir", () => {
  const ol = [{ metin: "Satış ekipleri haftada 3 toplantıyı gereksiz buluyor.", sayi: 3, kaynak_url: "https://ornek.org/t", kaynak_ad: "T" }];
  assert.deepEqual(kaynakKur(madde2("3. adım: takvimi temizle"), ol), [], "yalnız sıra bağlamı");
  assert.equal(kaynakKur(madde2("Haftada 3 toplantı gereksiz"), ol).length, 1, "sıra dışı");
  const ol9 = [{ ...ol[0], metin: "Satış ekipleri haftada 9 toplantıyı gereksiz buluyor.", sayi: 9 }];
  assert.equal(kaynakKur(madde2("9."), ol9).length, 1, "madde sayısından büyük sıra numarası kaynaklıdır (rakamDenetle de kaynak ister)");
  // /pro/is yeniden denetimiyle tutarlı: kaynak saklanmayan "3. adım" yapısal geçer
  assert.deepEqual(kodlar(madde2("3. adım: takvimi temizle"), R({ olgular: [] })), []);
  const p = { kaynaklar: [{ metin: "a %5", sayi: 5, kaynak_url: "https://a.org", kaynak_ad: "A" }, { metin: "b", sayi: "x", kaynak_url: "https://b.org" }, { sayi: 1, metin: "c" }, null] };
  assert.deepEqual(kaynakOlguTam(p), [{ metin: "a %5", sayi: 5, kaynak_url: "https://a.org", kaynak_ad: "A" }]);
  assert.deepEqual(kaynakOlguTam(null), []);
  const a = { metin: "x", kaynak_url: "u1", sayi: 1 }, b = { metin: "y", kaynak_url: "u2", sayi: 2 };
  assert.deepEqual(olguBirlestir([a], [a, b]), [a, b], "tekrarsız, önce a");
  assert.equal(olguBirlestir(Array.from({ length: 6 }, (_, i) => ({ ...a, metin: "m" + i })), Array.from({ length: 6 }, (_, i) => ({ ...b, metin: "n" + i }))).length, 8);
  assert.deepEqual(olguBirlestir(null, undefined), []);
});

test("vpux32c kullanıcı mesajı: '- istemdeki_rakamlar' konu / oto-konu'da; '- kapanis_notu' işarette; <arastirma> bloğu olguyla (URL'siz, kaçışlı); yoksa mesaj eskisi; sistem bloğu avp5 aynı", () => {
  const g = { istem: "Satış ekipleri için 3 takip alışkanlığı", dil: "tr", sure_sn: 30, tohum: 4 };
  const satir = (u, on) => u.split("\n").filter(x => x.startsWith(on));
  assert.deepEqual(satir(proIstem({ ...g, bicim: "konu" }).user, "- istemdeki_rakamlar:").map(x => x.split(" (")[0]), ["- istemdeki_rakamlar: 3"]);
  assert.equal(satir(proIstem({ ...g, bicim: "ikili_sec" }).user, "- istemdeki_rakamlar:").length, 0, "oyun biçiminde yok");
  assert.equal(satir(proIstem({ ...g, bicim: "oto", izinli: ["ikili_sec", "sohbet"] }).user, "- istemdeki_rakamlar:").length, 0);
  assert.equal(satir(proIstem({ ...g, bicim: "oto", izinli: ["konu", "sohbet"] }).user, "- istemdeki_rakamlar:").length, 1);
  assert.equal(rakamSatiri("konu", null, "rakamsız", "", false).startsWith("- istemdeki_rakamlar: yok ("), true);
  assert.ok(rakamSatiri("konu", null, "x", "", true).includes("araştırma bloğundaki sayılar"));
  // D2
  const d = proIstem({ ...g, istem: "Day trader'ın sabah rutini", bicim: "konu" }).user;
  assert.deepEqual(satir(d, "- kapanis_notu:").map(x => x.split(" (")[0]), ["- kapanis_notu: Yatırım tavsiyesi değildir."]);
  assert.equal(uyariSatiri("Day trader routine", "en").startsWith("- kapanis_notu: Not financial advice. ("), true);
  assert.equal(uyariSatiri("satış ekibi", "tr"), null);
  assert.equal(satir(proIstem({ ...g, istem: "Day trader'ın sabah rutini", bicim: "ikili_sec" }).user, "- kapanis_notu:").length, 1, "not her biçimde");
  // araştırma bloğu
  const ol = [{ metin: "Alıcıların %75'i <b>önce</b> araştırıyor.", sayi: 75, birim: "%", kaynak_url: "https://ornek.org/a", kaynak_ad: "Örnek", tarih: "2025" }];
  const u = proIstem({ ...g, bicim: "konu", arastirma: ol }).user;
  assert.ok(u.includes("<arastirma>\n- arastirma: ["), u);
  assert.ok(u.indexOf("<arastirma>") < u.indexOf("<kullanici_istemi>"));
  assert.ok(!u.includes("https://ornek.org"), "URL yönetmene gitmez");
  assert.ok(!u.includes("<b>"), "kaçışlı");
  assert.equal(u.match(/<\/arastirma>/g).length, 1);
  const eski = proIstem({ ...g, bicim: "konu" });
  for (const a of [null, [], [{ metin: 5 }], [{ metin: "x", sayi: "y" }], "x"]) assert.equal(proIstem({ ...g, bicim: "konu", arastirma: a }).user, eski.user, JSON.stringify(a));
  assert.deepEqual(arastirmaSatirlari(Array.from({ length: 9 }, (_, i) => ({ metin: `Olgu ${i} için 1${i} kişi.`, sayi: 10 + i }))).length, 6);
  assert.equal(JSON.parse(arastirmaSatirlari(Array.from({ length: 9 }, (_, i) => ({ metin: `Olgu ${i}`, sayi: i })))[2].slice("- arastirma: ".length).replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&")).length, 8, "en çok 8 (araştırma ≤ 5 + revizede önceki kaynaklar)");
  // sistem bloğu: araştırma, rakam ve not satırları sistem bloğunu değiştirmez (avp5 önbellek öneki)
  assert.deepEqual(proIstem({ ...g, bicim: "konu", arastirma: ol, istem: "Day trader" }).system, eski.system);
  assert.equal(eski.system[0].text, PRO_SISTEM_BLOK);
});

test("vpux32c CPU: rakamDenetle + kaynakKur en büyük konu projesinde (6 madde, uzun metinler, sayı dolu) medyan ≤ 2 ms, p99 ≤ 8 ms (ısınmadan sonra)", () => {
  const uzun = "Ekip %75 ile 1.200 kişi, 3 yıl, 09:29 ve B2B Q4 2026 ".repeat(8).slice(0, 220);
  const p = konu({ baslik: uzun.slice(0, 80), maddeler: Array.from({ length: 6 }, () => uzun.slice(0, 60)), alt: uzun, kapanis: uzun.slice(0, 120), cta: uzun.slice(0, 100) });
  const r = R({ istem: "ğ1 ".repeat(660), not: "%5 ".repeat(100), olgular: Array.from({ length: 5 }, (_, i) => ({ sayi: 70 + i, metin: `Olgu %${70 + i} ve ${i}.000 kişi 2025.` })) });
  const ol = r.olgular.map(o => ({ ...o, kaynak_url: "https://o.org/x", kaynak_ad: "O" }));
  for (let i = 0; i < 50; i++) { kodlar(p, r); kaynakKur(p, ol); }
  const tur = () => {
    const xs = [];
    for (let i = 0; i < 300; i++) { const t = performance.now(); kodlar(p, r); kaynakKur(p, ol); xs.push(performance.now() - t); }
    xs.sort((a, b) => a - b);
    return [xs[Math.floor(xs.length * 0.5)], xs[Math.floor(xs.length * 0.99)]];
  };
  const x = [tur(), tur(), tur()];
  const med = Math.min(...x.map(v => v[0])), p99 = Math.min(...x.map(v => v[1]));
  assert.ok(med <= 2, `medyan ${med.toFixed(3)} ms`);
  assert.ok(p99 <= 8, `p99 ${p99.toFixed(3)} ms`);
});
