// SMC sohbet — e-ticaret hazır sistem paketi (sites/app.socialmediacorner.co/assets/chatbot-paket.js) testleri.
// Paket tarayıcı betiğidir (modül değil); vm ile ayrı bağlamda yüklenir, window.SMC_CB_PAKET okunur.
// Eşleştirme gerçek motorla (chatbot-kural.js botDizin + botEslestir) sınanır; botDogrula ile kayıt uygunluğu.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { botDogrula, botDizin, botEslestir, BOT_LIM, SABLON } from "./chatbot-kural.js";

const KAYNAK = readFileSync(new URL("../../sites/app.socialmediacorner.co/assets/chatbot-paket.js", import.meta.url), "utf8");
function yukle() {
  const ctx = { window: {} };
  vm.runInNewContext(KAYNAK, ctx);
  return ctx.window.SMC_CB_PAKET;
}
const PK = yukle();
const DILLER = ["tr", "en"];
const SEKTORLER = ["giyim", "kozmetik", "elektronik", "gida"];
const BOS = { tr: "[buraya yaz]", en: "[write here]" };
const jsonKopya = (x) => JSON.parse(JSON.stringify(x));

const DOLU = {
  tr: {
    magaza: "Lina Butik", takip_url: "https://lina.example.com/siparis-takip", kargo_firma: "Yurtiçi Kargo",
    kargo_gun: "1-3 iş günü içinde kargoya verilir", kargo_ucret: "49,90 TL", ucretsiz_kargo: "750 TL ve üzeri siparişlerde ücretsiz",
    iade_gun: "teslimattan itibaren 14 gün", odeme: "kredi kartı, banka kartı, havale/EFT, kapıda ödeme",
    taksit: "anlaşmalı kartlara 9 taksite kadar", iletisim: "WhatsApp 0555 000 00 00, destek@lina.example.com", saat: "hafta içi 09:00-18:00"
  },
  en: {
    magaza: "Lina Boutique", takip_url: "https://lina.example.com/track", kargo_firma: "DHL",
    kargo_gun: "dispatched within 1-3 business days", kargo_ucret: "$4.90", ucretsiz_kargo: "free on orders over $50",
    iade_gun: "14 days from delivery", odeme: "credit card, debit card, bank transfer", taksit: "up to 6 instalments",
    iletisim: "support@lina.example.com", saat: "Mon-Fri 09:00-18:00"
  }
};

function govde(c) { return { surum: 1, karsilama: c.karsilama, niyetler: c.niyetler, menu: c.menu }; }
function dogrulaGecer(c, etiket) {
  // vm bağlamından gelen nesne JSON gövdesi gibi gönderilir (panel worker'a JSON yollar)
  const r = botDogrula(jsonKopya(govde(c)));
  assert.equal(r.ok, true, etiket + ": botDogrula " + JSON.stringify(r));
}
function eslestir(niyetler, soru) { return botEslestir(botDizin(niyetler), soru); }

// Örneklerde olmayan gerçekçi sorular (TR'de yazım hatası ve eksik ek dahil). Her niyet için ≥3.
const GERCEK = {
  tr: {
    takip: ["kargom nerde", "siparisim gelmedi", "kargo takip no lazım", "paketim hala gelmedi", "siparişimi takip etmek istiyorum"],
    kargo_sure: ["kac gunde gelir", "siparis ne zaman gelir", "teslimat suresi kac gun", "bugün verirsem ne zaman gelir"],
    kargo_ucret: ["kargo ucreti ne kadar", "ucretsiz kargo var mi", "kargo bedava mi", "kaç liradan sonra kargo bedava"],
    kargo_firma: ["hangi kargo ile geliyor", "kargo firmasi ne", "hangi kargo şirketi"],
    iade: ["iade etmek istiyorum", "urunu iade edicem", "iade suresi ne kadar", "paramı geri istiyorum"],
    degisim: ["degisim yapmak istiyorum", "urunu degistirmek istiyorum", "bedeni küçük geldi değiştirebilir miyim"],
    iptal: ["siparisi iptal et", "siparişi iptal ettirmek istiyorum", "iptal edebilir miyim", "vazgectim siparisten"],
    taksit: ["taksit var mi", "kac taksit yapiyorsunuz", "taksitle alabilir miyim"],
    kapida: ["kapida odeme var mi", "kapıda ödeme yapılıyor mu", "kapida kartla odenir mi"],
    odeme: ["odeme yontemleri neler", "kredi karti ile odeme", "havale ile odeyebilir miyim", "eft yapsam olur mu"],
    fatura: ["fatura istiyorum", "faturam nerde", "kurumsal fatura kesiyor musunuz"],
    stok: ["stokta var mi", "urun stoga girecek mi", "bu urun tukendi mi", "beden tukenmis tekrar gelir mi"],
    indirim: ["indirim kodu", "kupon kodu calismiyor", "kampanya var mi", "indirim var mı"],
    hasar: ["urun kirik geldi", "eksik urun geldi", "kutu ezik geldi", "yanlis urun gonderdiniz"],
    yurtdisi: ["yurt disina gonderiyor musunuz", "yurtdisi kargo var mi", "kktc ye gonderim", "almanyaya kargo yapiyor musunuz"],
    iletisim: ["telefon numaraniz", "size nasil ulasirim", "whatsapp numarası", "musteri hizmetleri"],
    uyelik: ["sifremi unuttum", "giris yapamiyorum hesabima", "uye olmak istiyorum", "sifre degistirme"],
    beden: ["beden tablosu", "hangi bedeni almaliyim", "kalibi dar mi", "boyum 165 hangi beden"],
    kumas: ["kumasi ne", "yikaninca ceker mi", "pamuklu mu bu", "utu yapilir mi"],
    orijinal: ["urunler orjinal mi", "orijinal mi", "sahte mi bunlar"],
    kozmetik_skt: ["skt ne zaman", "son kullanma tarihi", "tarihi yakin mi bu urunlerin"],
    cilt: ["yagli cildim var ne onerirsiniz", "hassas ciltler icin uygun mu", "sivilce icin ne kullanayim", "cilt tipime gore oneri"],
    garanti: ["garantisi var mi", "garanti suresi ne kadar", "kac yil garanti"],
    servis: ["urun calismiyor", "cihaz bozuldu", "ariza var", "teknik servis"],
    gida_skt: ["son tuketim tarihi ne", "taze mi", "raf omru ne kadar", "kac gun dayanir"],
    saklama: ["nasil saklanir", "buzdolabinda mi saklanmali", "soguk zincir var mi", "sicakta bozulur mu"]
  },
  en: {
    takip: ["wheres my order", "track order", "my parcel hasn't arrived", "order not received yet"],
    kargo_sure: ["how long is delivery", "delivery time please", "how many days for shipping", "when do you dispatch"],
    kargo_ucret: ["shipping cost?", "is there free shipping", "how much is shipping to my address", "delivery fee"],
    kargo_firma: ["which courier", "what shipping company do you use", "which carrier delivers"],
    iade: ["i want a refund", "return my item", "how do returns work", "refund status"],
    degisim: ["exchange for another size", "can i swap it", "i want an exchange"],
    iptal: ["cancel order", "cancel my order please", "i ordered by mistake"],
    taksit: ["installments available?", "pay in instalments", "can i split payment"],
    kapida: ["cash on delivery?", "pay on delivery possible", "can i pay cash on delivery"],
    odeme: ["payment options", "do you accept paypal", "can i pay with credit card", "payment failed"],
    fatura: ["invoice please", "i need an invoice", "billing details change"],
    stok: ["in stock?", "back in stock when", "is it sold out", "restock date"],
    indirim: ["discount code", "coupon not working", "any promo codes", "is there a sale"],
    hasar: ["item arrived broken", "missing item", "package damaged", "wrong item received"],
    yurtdisi: ["international shipping?", "ship abroad", "do you ship worldwide", "ship overseas"],
    iletisim: ["contact number", "phone number please", "customer service email", "opening hours"],
    uyelik: ["forgot password", "cant log in", "create account", "reset password"],
    beden: ["size chart", "which size for me", "does it fit true to size", "size guide please"],
    kumas: ["what fabric is it", "will it shrink", "is it cotton", "washing instructions"],
    orijinal: ["are they original", "is it authentic", "fake or real"],
    kozmetik_skt: ["expiry date", "when does this expire", "shelf life after opening"],
    cilt: ["good for oily skin", "for sensitive skin", "acne prone skin product", "best moisturiser for dry skin"],
    garanti: ["warranty?", "how long is the warranty period", "is there a guarantee"],
    servis: ["device not working", "need repair", "it stopped working", "phone won't charge"],
    gida_skt: ["best before date", "is it fresh", "how long will it keep"],
    saklama: ["how to store", "keep in fridge?", "cold chain shipping", "can it be frozen"]
  }
};
const ILGISIZ = {
  tr: { bos: ["hava nasıl", "bugün hava nasıl olacak", "maç kaç kaç bitti"], kabul: ["merhaba", "teşekkürler", "iyi günler"] },
  en: { bos: ["how is the weather", "what's the weather like today", "who won the match"], kabul: ["hello", "thanks", "good morning"] }
};

function sektorNiyetleri(dil, s) { return PK.eticaret[dil].sektorler[s].niyetler.map((n) => n.k); }

test("1) yasak API ve DOM erişimi yok", () => {
  const YASAK = [/innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\beval\s*\(/, /new\s+Function/, /document\.write/, /localStorage/, /\bdocument\./];
  for (const re of YASAK) assert.ok(!re.test(KAYNAK), "yasak: " + re);
  assert.ok(KAYNAK.startsWith("/* SMC sohbet — e-ticaret hazır sistem paketi (AI'sız hazır cevaplar)."), "ilk satır yorumu");
  assert.ok(!/^\s*(import|export)\s/m.test(KAYNAK), "modül sözdizimi olmamalı");
});

test("genel yapı: alanlar, sektörler, sınırlar", () => {
  assert.equal(typeof PK.doldur, "function");
  for (const dil of DILLER) {
    const D = PK.eticaret[dil];
    const al = jsonKopya(PK.alanlar(dil).map((a) => a.a));
    assert.deepEqual(al, ["magaza", "takip_url", "kargo_firma", "kargo_gun", "kargo_ucret", "ucretsiz_kargo", "iade_gun", "odeme", "taksit", "iletisim", "saat"]);
    assert.deepEqual(jsonKopya(PK.sektorler(dil).map((s) => s.k)), SEKTORLER);
    assert.ok(D.menu.length <= 8);
    for (const b of D.menu) { assert.ok(b.etiket.length <= 20, b.etiket); assert.match(b.hedef, /^n:[a-z0-9_-]{1,24}$/); }
    const tum = D.niyetler.concat(...SEKTORLER.map((s) => D.sektorler[s].niyetler));
    const kler = new Set();
    for (const n of tum) {
      assert.match(n.k, /^[a-z0-9_-]{1,24}$/);
      assert.ok(!kler.has(n.k), "tekrar k: " + n.k); kler.add(n.k);
      assert.ok(n.ad.length <= BOT_LIM.NIYET_AD, n.k);
      assert.ok(n.ornekler.length >= 6 && n.ornekler.length <= 12, n.k + " örnek sayısı " + n.ornekler.length);
      assert.ok(n.anahtarlar.length >= 3 && n.anahtarlar.length <= 8, n.k + " anahtar sayısı " + n.anahtarlar.length);
      for (const o of n.ornekler) assert.ok(o.length <= BOT_LIM.ORNEK_LEN, o);
      for (const a of n.anahtarlar) assert.ok(a.length <= BOT_LIM.ANAHTAR_LEN, a);
      const cumle = n.cevap.split(/[.!?](\s|$)/).filter((x) => x && x.trim()).length;
      assert.ok(cumle >= 1 && cumle <= 4, n.k + " cevap cümle sayısı " + cumle);
      for (const m of n.cevap.matchAll(/\{([a-z_]+)\}/g)) assert.ok(al.includes(m[1]), n.k + " bilinmeyen alan " + m[1]);
    }
    // EN ve TR aynı niyet anahtarlarını taşır
    assert.deepEqual([...kler].sort(), [...new Set(PK.eticaret.tr.niyetler.concat(...SEKTORLER.map((s) => PK.eticaret.tr.sektorler[s].niyetler)).map((n) => n.k))].sort());
  }
});

test("2) tam dolu + tüm sektörler: botDogrula geçer, yer tutucu kalmaz, url butonu var", () => {
  for (const dil of DILLER) {
    const c = PK.doldur(dil, DOLU[dil], SEKTORLER);
    dogrulaGecer(c, dil);
    assert.ok(c.karsilama.length <= 300 && c.karsilama.includes(DOLU[dil].magaza));
    assert.equal(c.niyetler.length, PK.eticaret[dil].niyetler.length + SEKTORLER.reduce((t, s) => t + sektorNiyetleri(dil, s).length, 0));
    for (const n of c.niyetler) {
      assert.deepEqual(jsonKopya(Object.keys(n).sort()), ["ad", "aktif", "anahtarlar", "butonlar", "cevap", "k", "ornekler"]);
      assert.equal(n.aktif, true);
      assert.ok(!/\{[a-z_]+\}/.test(n.cevap), n.k + " doldurulmamış yer tutucu");
      assert.ok(!n.cevap.includes(BOS[dil]), n.k);
      assert.ok(n.cevap.length <= BOT_LIM.CEVAP);
    }
    const takip = c.niyetler.find((n) => n.k === "takip");
    assert.ok(takip.cevap.includes(DOLU[dil].takip_url));
    assert.ok(takip.butonlar.some((b) => b.hedef === "url:" + DOLU[dil].takip_url));
  }
});

test("2b) en uzun değerlerle sınırlar aşılmaz (cevap ≤1000, karşılama ≤300)", () => {
  for (const dil of DILLER) {
    const uzun = {};
    for (const a of PK.alanlar(dil)) uzun[a.a] = a.tur === "url" ? "https://" + "a".repeat(400) : "x".repeat(a.max + 50);
    const c = PK.doldur(dil, uzun, SEKTORLER);
    dogrulaGecer(c, dil + " uzun");
    for (const n of c.niyetler) assert.ok(n.cevap.length <= BOT_LIM.CEVAP, n.k + " " + n.cevap.length);
    assert.ok(c.karsilama.length <= 300);
    // 300'ü aşan url butonu düşer
    assert.ok(!c.niyetler.find((n) => n.k === "takip").butonlar.some((b) => b.hedef.startsWith("url:")));
  }
});

test("3) boş değerler: yer tutucu yazılır, url butonu düşer, botDogrula geçer", () => {
  for (const dil of DILLER) {
    for (const deger of [{}, undefined, Object.fromEntries(PK.alanlar(dil).map((a) => [a.a, "  \n "]))]) {
      const c = PK.doldur(dil, deger, SEKTORLER);
      dogrulaGecer(c, dil + " boş");
      assert.ok(c.karsilama.includes(BOS[dil]));
      const takip = c.niyetler.find((n) => n.k === "takip");
      assert.ok(takip.cevap.includes(BOS[dil]));
      assert.ok(!takip.butonlar.some((b) => b.hedef.startsWith("url:")), "url butonu düşmeli");
      assert.ok(takip.butonlar.length >= 1);
      for (const n of c.niyetler) assert.ok(!/\{[a-z_]+\}/.test(n.cevap + JSON.stringify(n.butonlar)), n.k);
    }
    // geçersiz url'ler de düşer
    for (const u of ["http://a.com", "https://a b.com", "javascript:alert(1)", "lina.com"]) {
      const c = PK.doldur(dil, { ...DOLU[dil], takip_url: u }, []);
      dogrulaGecer(c, dil + " url " + u);
      assert.ok(!c.niyetler.find((n) => n.k === "takip").butonlar.some((b) => b.hedef.startsWith("url:")), u);
    }
    // satır sonu boşluğa çevrilir ve kırpılır
    const c = PK.doldur(dil, { magaza: "  Lina\nButik  " }, []);
    assert.ok(c.karsilama.includes("Lina Butik"));
    // sektörsüz: yalnız çekirdek; bilinmeyen sektör yok sayılır
    assert.equal(PK.doldur(dil, DOLU[dil], ["yok", "giyim", "giyim"]).niyetler.length, PK.eticaret[dil].niyetler.length + 2);
  }
});

test("4) her örnek kendi niyetine eşleşir (tüm sektörler)", () => {
  for (const dil of DILLER) {
    const c = PK.doldur(dil, DOLU[dil], SEKTORLER);
    const dz = botDizin(c.niyetler);
    const hata = [];
    for (const n of c.niyetler) for (const o of n.ornekler) {
      const r = botEslestir(dz, o);
      if (!r || r.k !== n.k) hata.push(`${dil}/${n.k}: "${o}" → ${r ? r.k + " " + r.puan : "null"}`);
    }
    assert.deepEqual(hata, []);
  }
});

test("5) örnekte olmayan gerçekçi sorular kendi niyetine eşleşir", () => {
  for (const dil of DILLER) {
    const tum = PK.doldur(dil, DOLU[dil], SEKTORLER).niyetler;
    const hata = [];
    const kapsanan = new Set();
    for (const [k, sorular] of Object.entries(GERCEK[dil])) {
      assert.ok(sorular.length >= 3, k);
      const n = tum.find((x) => x.k === k);
      assert.ok(n, dil + " niyet yok: " + k);
      const ornekN = new Set(n.ornekler.map((o) => o.toLocaleLowerCase("tr-TR")));
      const sektor = SEKTORLER.find((s) => sektorNiyetleri(dil, s).includes(k));
      // tüm sektörler açıkken ve (sektör niyetiyse) yalnız kendi sektörüyle
      const kumeler = [tum];
      if (sektor) kumeler.push(PK.doldur(dil, DOLU[dil], [sektor]).niyetler);
      else kumeler.push(PK.doldur(dil, DOLU[dil], []).niyetler);
      for (const s of sorular) {
        assert.ok(!ornekN.has(s.toLocaleLowerCase("tr-TR")), "örnekte var: " + s);
        for (const ns of kumeler) {
          const r = eslestir(ns, s);
          if (!r || r.k !== k) hata.push(`${dil}/${k}: "${s}" → ${r ? r.k + " " + r.puan : "null"}`);
        }
      }
      kapsanan.add(k);
    }
    for (const n of tum) assert.ok(kapsanan.has(n.k), dil + " gerçekçi soru eksik: " + n.k);
    assert.deepEqual(hata, []);
  }
  // istenen yazım hataları açıkça
  const tr = PK.doldur("tr", DOLU.tr, SEKTORLER).niyetler;
  assert.equal(eslestir(tr, "kargom nerde")?.k, "takip");
  assert.equal(eslestir(tr, "siparisim gelmedi")?.k, "takip");
});

test("6) ilgisiz sorular niyete düşmez", () => {
  for (const dil of DILLER) {
    const tum = PK.doldur(dil, DOLU[dil], SEKTORLER).niyetler;
    for (const s of ILGISIZ[dil].bos) assert.equal(eslestir(tum, s), null, dil + ": " + s);
    for (const s of ILGISIZ[dil].kabul) assert.equal(eslestir(tum, s), null, dil + ": " + s);
  }
  assert.equal(eslestir(PK.doldur("tr", {}, SEKTORLER).niyetler, "hava nasıl"), null);
});

test("7) genel SABLON eklenince paket soruları yine paket niyetlerine gider", () => {
  for (const dil of DILLER) {
    const paket = PK.doldur(dil, DOLU[dil], SEKTORLER).niyetler;
    const pk = new Set(paket.map((n) => n.k));
    // SABLON'daki çakışan k'ler (saat, iletisim, iade) atlanır; kalanlar paketin ardına eklenir
    const ek = SABLON[dil].niyetler.filter((n) => !pk.has(n.k)).map((n) => ({ ...jsonKopya(n), aktif: true }));
    assert.ok(ek.length >= 1);
    const birlesik = paket.concat(ek);
    const hata = [];
    for (const [k, sorular] of Object.entries(GERCEK[dil])) for (const s of sorular) {
      const r = eslestir(birlesik, s);
      if (!r || r.k !== k) hata.push(`${dil}/${k}: "${s}" → ${r ? r.k + " " + r.puan : "null"}`);
    }
    assert.deepEqual(hata, []);
  }
});

test("8) doldur kaynak nesneyi değiştirmez; çıktı derin kopyadır", () => {
  const once = jsonKopya(PK.eticaret);
  const c1 = PK.doldur("tr", DOLU.tr, SEKTORLER);
  PK.doldur("en", {}, SEKTORLER);
  c1.niyetler[0].ornekler.push("bozma");
  c1.niyetler[0].anahtarlar.push("bozma");
  c1.niyetler[0].butonlar.push({ etiket: "x", hedef: "lead" });
  c1.niyetler[0].butonlar[0].etiket = "bozuldu";
  c1.menu[0].etiket = "bozuldu";
  const al = PK.alanlar("tr"); al[0].max = 1;
  assert.deepEqual(jsonKopya(PK.eticaret), once);
  const c2 = PK.doldur("tr", DOLU.tr, SEKTORLER);
  assert.notEqual(c2.niyetler[0].ornekler, c1.niyetler[0].ornekler);
  assert.ok(!c2.niyetler[0].ornekler.includes("bozma"));
});

test("9) hızlı entegrasyon: iki dilde 8 altyapı, adımlar dolu, tek GTM kaydı", () => {
  assert.equal(typeof PK.platformlar, "function");
  const adlar = {};
  for (const dil of DILLER) {
    const l = PK.platformlar(dil);
    assert.equal(l.length, 8, dil);
    adlar[dil] = l.map((p) => p.kod);
    for (const p of l) {
      assert.ok(typeof p.ad === "string" && p.ad.length > 0, dil + " ad");
      assert.ok(p.kod === "satir" || p.kod === "gtm", dil + " kod " + p.kod);
      assert.ok(Array.isArray(p.adimlar) && p.adimlar.length >= 3, dil + " " + p.ad + " adım sayısı");
      for (const a of p.adimlar) assert.ok(typeof a === "string" && a.trim().length > 10, dil + " " + p.ad + " boş adım");
      assert.ok(!/<script/i.test(p.adimlar.join(" ")), dil + " " + p.ad + " adımda kod satırı olmamalı");
    }
    assert.equal(l.filter((p) => p.kod === "gtm").length, 1, dil + " tek GTM");
    l[0].adimlar.push("x");
    assert.notEqual(PK.platformlar(dil)[0].adimlar.at(-1), "x", "kopya döndürmeli");
  }
  assert.deepEqual(adlar.tr, adlar.en, "TR ve EN aynı sırada");
  assert.equal(PK.platformlar("de").length, 8, "bilinmeyen dil TR'ye düşer");
});

test("10) inceleme bulguları: yanlış niyete düşme regresyonları", () => {
  const tr = PK.doldur("tr", DOLU.tr, SEKTORLER).niyetler;
  const en = PK.doldur("en", DOLU.en, SEKTORLER).niyetler;
  const k = (ns, s) => eslestir(ns, s)?.k ?? null;
  // 'gelmedi' tek başına takip değil: iade parası gelmediyse takip cevabı yanlış olur
  assert.notEqual(k(tr, "İadem gelmedi"), "takip");
  // 'hesaba' ≠ 'hesabım' (üyelik); havale ödeme niyetidir
  assert.notEqual(k(tr, "Hangi hesaba havale yapacağım?"), "uyelik");
  assert.equal(k(tr, "Hangi hesaba havale yapacağım?"), "odeme");
  // dolgu fiilleri (yapmak/etmek istiyorum) tek başına niyet seçtirmez
  assert.ok([null, "odeme"].includes(k(tr, "Havale yapmak istiyorum")), "havale → " + k(tr, "Havale yapmak istiyorum"));
  assert.notEqual(k(tr, "Şikayet etmek istiyorum"), "iade");
  assert.notEqual(k(tr, "Sipariş vermek istiyorum"), "iptal");
  assert.notEqual(k(tr, "Ürün almak istiyorum"), "iade");
  // kozmetik: 'temin' tek başına orijinallik sorusu değil
  assert.notEqual(k(PK.doldur("tr", DOLU.tr, ["kozmetik"]).niyetler, "Ürün ne zaman temin edilir?"), "orijinal");
  // gıda EN: 'store' (mağaza) saklama değil
  const gida = PK.doldur("en", DOLU.en, ["gida"]).niyetler;
  assert.notEqual(k(gida, "Where is your store?"), "saklama");
  assert.notEqual(k(gida, "Do you have a physical store?"), "saklama");
  assert.notEqual(k(en, "Where is your store?"), "saklama");
});

test("11) birlestir: şablon yer tutucuları paketle değişir, düzenlenmiş cevap korunur, sınır aşılmaz", () => {
  assert.equal(typeof PK.birlestir, "function");
  for (const dil of DILLER) {
    const paket = PK.doldur(dil, DOLU[dil], SEKTORLER).niyetler;
    // önce genel şablonla kurulmuş bot
    const liste = SABLON[dil].niyetler.map((n) => ({ ...jsonKopya(n), aktif: true }));
    const r = PK.birlestir(liste, paket, BOT_LIM.NIYET);
    const kler = liste.map((n) => n.k);
    // iade + iletisim yer tutuculu → paketinkiyle değişir; fiyat/saat pakette yok → kalır.
    // Sıra: doldurulmuş niyetler, paket (kendi sırasıyla), yer tutuculu şablon artıkları (eşit puanda öndeki kazanır)
    assert.deepEqual(jsonKopya(r.degisen.map((n) => n.k).sort()), ["iade", "iletisim"], dil);
    assert.equal(r.atlanan, 0, dil);
    assert.deepEqual(jsonKopya(kler.slice(-2)), ["fiyat", "saat"], dil + ": yer tutuculu şablon artıkları sonda");
    assert.deepEqual(jsonKopya(kler.slice(0, -2)), jsonKopya(paket.map((n) => n.k)), dil + ": paket sırası korunur");
    assert.equal(new Set(kler).size, kler.length, dil + ": tekrar yok");
    assert.equal(liste.length, 4 + paket.length - 2, dil);
    assert.ok(!liste.find((n) => n.k === "iade").cevap.includes("[buraya yaz]") || dil === "en");
    assert.equal(liste.find((n) => n.k === "iade").cevap, paket.find((n) => n.k === "iade").cevap);
    dogrulaGecer({ karsilama: "x", niyetler: liste, menu: [] }, dil + " birlesik");
    // birleşik listede paket soruları paket niyetlerine gider (şablon iade'si artık kargo sorularını çalmaz)
    const hata = [];
    for (const [k, sorular] of Object.entries(GERCEK[dil])) for (const s of sorular) {
      const m = eslestir(liste, s);
      // şablonun "saat" niyeti çalışma saati sorusunu (paketin iletisim'i yerine) kendisi karşılar: doğru konu
      if (m && k === "iletisim" && m.k === "saat" && /hour/.test(s)) continue;
      if (!m || m.k !== k) hata.push(`${dil}/${k}: "${s}" → ${m ? m.k + " " + m.puan : "null"}`);
    }
    assert.deepEqual(hata, []);
    // ikinci kez eklemek hiçbir şeyi değiştirmez (paket cevapları dolu, yer tutucu yok)
    const once = jsonKopya(liste);
    const r2 = PK.birlestir(liste, PK.doldur(dil, DOLU[dil], SEKTORLER).niyetler, BOT_LIM.NIYET);
    assert.equal(r2.eklenen.length + r2.degisen.length, 0, dil);
    assert.deepEqual(jsonKopya(liste), once);
  }
  // sahibin düzenlediği cevap korunur
  const elle = [{ k: "iade", ad: "İade", ornekler: ["iade"], anahtarlar: ["iade"], cevap: "14 gün içinde iade.", aktif: true }];
  const r = PK.birlestir(elle, PK.doldur("tr", DOLU.tr, []).niyetler, BOT_LIM.NIYET);
  assert.equal(elle[0].cevap, "14 gün içinde iade.");
  assert.equal(r.atlanan, 1);
  // sınır: yer yoksa yeni niyet eklenmez, sayılır
  const dolu = Array.from({ length: 5 }, (_, i) => ({ k: "x" + i, cevap: "dolu" }));
  const r3 = PK.birlestir(dolu, PK.doldur("tr", DOLU.tr, []).niyetler, 6);
  assert.equal(dolu.length, 6);
  assert.equal(r3.eklenen.length, 1);
  assert.equal(r3.atlanan, PK.eticaret.tr.niyetler.length - 1);
});
