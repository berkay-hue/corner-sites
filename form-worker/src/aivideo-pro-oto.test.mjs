// vpux31b (YOL vpux3 §1): Viral Pro "Otomatik" deterministik bekçisi — aivideo-pro-oto.js. Saf modül; D1, ağ, LLM yok.
// Ölçütler: D1'deki gerçek istem ve Berkay'ın ifadesi kart oyununa gidemez; 20 B2B konusu (tuzak satırlar dahil: DM, WhatsApp, choose your,
// pick the right, "mi … mi") 20/20 konu ilk ve ikili seç listede yok; 10 açık oyun istemi kendi biçimi ilk; istemci yanlış pozitif listesi
// aynen geçer (oyun açılmaz); parite: sunucu güçlü işaretleri ⊆ istemci (güçlü ∪ zayıf); CPU medyan + p99 (2000 kod noktası).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const O = await import("./aivideo-pro-oto.js");
const { PRO_SURE_SN, PRO_BICIM, PRO_BICIM_BETA, proOtoIzinli } = await import("./aivideo-pro-sema.js");
const { PRO_ISTEM_MAX, PRO_ISTEM_SURUM } = await import("./aivideo-pro-istem.js");
const require = createRequire(import.meta.url);
const P = require(fileURLToPath(new URL("../../sites/app.socialmediacorner.co/assets/aivideo-pro.js", import.meta.url)));

const KAPALI = {}, ACIK = { oto_beta: true };
const liste = (s, pro = KAPALI, sn = 30) => O.proOtoIzinliIstem(pro, sn, s);

// D1 iş 186d5f93'ün gerçek istemi + Berkay'ın 24.12 23:29 ifadesi
const DAY_TRADER = ["Day trader bir günde nasıl işlemler almalıdır?", "day trader'ın gününü değiştirecek şeyler", "Day trader'ın gününü değiştirecek şeyler"];

// 20 B2B konusu; ilk 9'u yanlış pozitif tuzağı (zayıf işaret ya da yıl/puan aralığı)
const B2B = [
  ["LinkedIn DM stratejisi", "tuzak: dm"],
  ["LinkedIn'de DM ile müşteri bulmanın 5 yolu", "tuzak: dm"],
  ["WhatsApp Business ile satış", "tuzak: whatsapp"],
  ["How to choose your CRM", "tuzak: choose your"],
  ["Pick the right pricing model for your SaaS", "tuzak: pick the"],
  ["Excel mi Notion mı? Küçük ekipler için", "tuzak: mi … mi"],
  ["2020–2025 arasında SaaS fiyatları nasıl değişti", "tuzak: yıl aralığı"],
  ["Müşteri memnuniyetini 1–10 arası puanlatmanın yolları", "tuzak: NPS aralığı"],
  ["E-posta yazışmalarında müşteriyi kaybettiren 5 hata", "tuzak: çıplak yazışma"],
  ["SaaS satış ekiplerinin pazartesi sabahı yaptığı 4 hata", "SaaS satış"],
  ["İK: yeni çalışanın ilk haftasını kolaylaştıran 5 adım", "İK"],
  ["Muhasebe ofisleri için yıl sonu kapanış kontrol listesi", "muhasebe"],
  ["Emlak danışmanlarının ilan fotoğrafında yaptığı hatalar", "emlak"],
  ["E-ticarette sepet terkini azaltan 3 küçük değişiklik", "e-ticaret"],
  ["B2B soğuk e-postada yanıt oranını artıran konu satırları", "satış e-postası"],
  ["Ajansların müşteri raporunda gösterdiği yanlış metrikler", "ajans"],
  ["Lojistik firmaları teslim süresini nasıl kısaltır", "lojistik"],
  ["Startup kurucuları için yatırımcı sunumunda ilk 30 saniye", "girişim"],
  ["Remote teams: 4 meeting habits that save hours", "EN uzaktan çalışma"],
  ["Why your B2B landing page doesn't convert", "EN dönüşüm"],
];

// 10 açık oyun istemi → kendi biçimi ilk (beta biçimler oto_beta açıkken; 30 sn)
const OYUN = [
  ["1–8 arası bir kutu seç: bu hafta işine yarayacak pazarlama taktiği", "ikili_sec"],
  ["Bir kapı seç, arkasında hangi satış hatası var?", "ikili_sec"],
  ["Pick a box from 1 to 8: the marketing tactic you need this week", "ikili_sec"],
  ["Müşteriyle destek ekibi arasında komik bir yazışma: “Kargom nerede?”", "sohbet"],
  ["Satış müdürüyle stajyer arasında WhatsApp mesajlaşması", "sohbet"],
  ["A funny chat between a customer and support: “Where is my package?”", "sohbet"],
  ["Burçlar pazartesi sabahı ofise gelince ne yapar?", "burc_izgara"],
  ["İlk ne gördün: kuş mu, ağaç mı, yüz mü?", "ilk_ne_gordun"],
  ["Bir mum seç: kırmızı, mavi ya da yeşil. Anlamı sonraki videoda.", "test"],
  ["Choose a card; the answers are in the next video", "test"],
];

// aivideo-pro-istemci.test.mjs NIYET_YANLIS_POZITIF (vpux27 inceleme 1) — aynen; sunucuda hiçbiri oyun biçimini açmaz
const NIYET_YANLIS_POZITIF = [
  ["Promo video for our candle shop", "bicim_disi"],
  ["Should we do a product demo or a tutorial?", "bicim_disi"],
  ["Which launch video for our app or website?", "bicim_disi"],
  ["SMS kampanyamızı duyuran video", "bicim_disi"],
  ["12 farklı ürün özelliğini anlatan video", "bicim_disi"],
  ["Part 2 of our brand story", "bicim_disi"],
  ["A conversation-style explainer about our new features", "bicim_disi"],
  ["Sohbet botumuzun tanıtım videosu", "bicim_disi"],
  ["Kediler mi köpekler mi daha iyi?", "ikili_sec"],
  ["Mumlarımızın yeni koleksiyon lansmanı", "bicim_disi"],
];

const DERLEM = [...DAY_TRADER, ...B2B.map(x => x[0]), ...OYUN.map(x => x[0]), ...NIYET_YANLIS_POZITIF.map(x => x[0]),
  "Yeni CRM ürünümüzün tanıtımı, 1-6 arası bir kart seç", "Burçlar arasında komik bir yazışma", "Bir kart seç, cevabı sonraki videoda",
  "Sonraki videoda fiyatlandırmayı anlatacağız", "Marka rengi için bir renk seçimi nasıl yapılır", "The illusion of productivity in sales teams"];

test("vpux31b D1 istemi + Berkay'ın ifadesi → [konu, sohbet]; ikili seç yok (beta kapalı/açık, her süre)", () => {
  for (const s of DAY_TRADER) for (const pro of [KAPALI, ACIK]) for (const sn of PRO_SURE_SN) {
    assert.deepEqual(liste(s, pro, sn), ["konu", "sohbet"], `${s} ${sn}`);
  }
  assert.deepEqual(O.otoIsaret(DAY_TRADER[0]), { guclu: [], zayif: [], disi: false, celiski: false, ham: [] });
});

test("vpux31b 20 B2B konusu → 20/20 konu ilk, ikili seç listede yok; tuzak satırlarda zayıf işaret görülür ama oyun açılmaz", () => {
  assert.equal(B2B.length, 20);
  const yanlis = B2B.filter(([s]) => { const l = liste(s); return l[0] !== "konu" || l.includes("ikili_sec"); }).map(([s]) => `${s} → ${liste(s).join(",")}`);
  assert.deepEqual(yanlis, [], "20/20");
  for (const [s] of B2B) assert.deepEqual(liste(s, ACIK), ["konu", "sohbet"], "beta açıkken de: " + s);
  // tuzaklar gerçekten zayıf işaret taşıyor (test boşa geçmesin)
  const z = s => O.otoIsaret(s).zayif;
  assert.deepEqual(z("LinkedIn DM stratejisi"), ["sohbet"]);
  assert.deepEqual(z("WhatsApp Business ile satış"), ["sohbet"]);
  assert.deepEqual(z("How to choose your CRM"), ["ikili_sec"]);
  assert.deepEqual(z("Excel mi Notion mı? Küçük ekipler için"), ["ikili_sec"]);
  assert.deepEqual(z("Müşteri memnuniyetini 1–10 arası puanlatmanın yolları"), ["ikili_sec"]);
  assert.deepEqual(z("E-posta yazışmalarında müşteriyi kaybettiren 5 hata"), ["sohbet"]);
  for (const [s] of B2B) assert.deepEqual(O.otoIsaret(s).guclu, [], s);
});

test("vpux31b 10 açık oyun istemi → kendi biçimi ilk, ardından konu; beta biçim kapalıyken [konu, sohbet] (K13)", () => {
  assert.equal(OYUN.length, 10);
  for (const [s, b] of OYUN) {
    assert.deepEqual(liste(s, ACIK), [b, "konu"], s);
    assert.deepEqual(O.otoIsaret(s).guclu, [b], s);
    const beta = PRO_BICIM_BETA.includes(b);
    // beta kapalı: mum seç "bir kart seç" (kapsanan ikili seç) taşımıyorsa oyun açılmaz
    if (beta && !O.otoIsaret(s).ham.includes("ikili_sec")) assert.deepEqual(liste(s, KAPALI), ["konu", "sohbet"], "beta kapalı: " + s);
    if (!beta) assert.deepEqual(liste(s, KAPALI), [b, "konu"], s);
  }
  // kısmi oto_beta: yalnız adı geçen beta açılır
  assert.deepEqual(liste("Burçlar pazartesi sabahı ofise gelince ne yapar?", { oto_beta: ["test"] }), ["konu", "sohbet"]);
  assert.deepEqual(liste("Burçlar pazartesi sabahı ofise gelince ne yapar?", { oto_beta: "burc_izgara" }), ["burc_izgara", "konu"]);
});

test("vpux31b kapsama ve süre: 'Bir kart seç, cevabı sonraki videoda' test'tir (ikili seç çelişki sayılmaz); test kapalıyken hazır ikili seçe döner; 60 sn'de test, 15 sn'de burç yok", () => {
  const s = "Bir kart seç, cevabı sonraki videoda";
  assert.deepEqual(O.otoIsaret(s), { guclu: ["test"], zayif: [], disi: false, celiski: false, ham: ["test", "ikili_sec"] });
  assert.deepEqual(liste(s, ACIK), ["test", "konu"]);
  assert.deepEqual(liste(s, KAPALI), ["ikili_sec", "konu"]);
  assert.deepEqual(liste(s, ACIK, 60), ["ikili_sec", "konu"], "60 sn: test izinsiz");
  assert.deepEqual(liste("Bir mum seç, anlamı sonraki videoda", ACIK, 60), ["konu", "sohbet"]);
  assert.deepEqual(liste("Burçlar pazartesi sabahı ofise gelince ne yapar?", ACIK, 15), ["konu", "sohbet"], "15 sn: burç izinsiz");
});

test("vpux31b çelişki (vpux221 guclu/celiski): güçlü biçim + biçim dışı ya da iki güçlü biçim → konu başa, güçlü biçimler listede", () => {
  const t = "Yeni CRM ürünümüzün tanıtımı, 1-6 arası bir kart seç";
  assert.deepEqual(O.otoIsaret(t), { guclu: ["ikili_sec"], zayif: [], disi: true, celiski: true, ham: ["ikili_sec"] });
  assert.deepEqual(liste(t), ["konu", "ikili_sec"]);
  const c = "Burçlar arasında komik bir yazışma";
  assert.equal(O.otoIsaret(c).celiski, true);
  assert.deepEqual(liste(c, ACIK), ["konu", "burc_izgara", "sohbet"]);
  assert.deepEqual(liste(c, KAPALI), ["sohbet", "konu"], "beta kapalı: tek güçlü biçim kalır, çelişki yok");
  // istemci yanlış pozitif listesi: hiçbiri oyun biçimini açmaz (biçim dışı ya da zayıf işaret)
  for (const [s, b] of NIYET_YANLIS_POZITIF) {
    assert.deepEqual(liste(s, ACIK), ["konu", "sohbet"], s);
    assert.equal(P.niyetIpucu(s)?.bicim_disi ? "bicim_disi" : P.niyetIpucu(s)?.bicim, b, "istemci beklentisi aynen: " + s);
  }
});

test("vpux31b değişmezler: liste ⊆ proOtoIzinli(pro, süre), konu hep var, tekrar yok, en çok 3; bozuk girdi fırlatmaz → [konu, sohbet]", () => {
  const pros = [KAPALI, ACIK, { oto_beta: ["test"] }, { oto_beta: "burc_izgara,ilk_ne_gordun" }, null, undefined];
  for (const s of DERLEM) for (const pro of pros) for (const sn of [...PRO_SURE_SN, 20, null]) {
    const l = O.proOtoIzinliIstem(pro, sn, s), izin = proOtoIzinli(pro, sn);
    assert.ok(l.includes("konu") && l.every(b => izin.includes(b) && PRO_BICIM.includes(b)), `${s} ${sn} ${l}`);
    assert.equal(new Set(l).size, l.length);
    assert.ok(l.length >= 2 && l.length <= 3, l.join());
  }
  for (const x of [null, undefined, "", "   ", 42, {}, [], "ab"]) assert.deepEqual(O.proOtoIzinliIstem(null, 30, x), ["konu", "sohbet"], String(x));
  assert.ok(Object.isFrozen(O.OTO_ISARET) && O.OTO_ISARET.every(Object.isFrozen) && Object.isFrozen(O.OTO_VARSAYILAN));
  assert.deepEqual(O.OTO_ISARET.map(k => k.bicim).sort(), PRO_BICIM.filter(b => b !== "konu").sort(), "konu dışında her biçimin satırı var");
  // büyük harf / Türkçe harf / aksan farkı sonucu değiştirmez
  assert.deepEqual(liste("BURÇLAR PAZARTESİ", ACIK), liste("burclar pazartesi", ACIK));
  assert.deepEqual(liste("İLK NE GÖRDÜN?", ACIK), ["ilk_ne_gordun", "konu"]);
  assert.equal(PRO_ISTEM_SURUM, "avp3", "sistem bloğu değişmez (bekçi yalnız izinli listeyi daraltır)");
});

test("vpux31b parite: her sunucu güçlü işareti istemcinin aynı biçimdeki (güçlü ∪ zayıf) işaretine de uyar; katlama aynı", () => {
  const ist = Object.fromEntries(P.NIYET.map(k => [k.bicim, k]));
  const eksik = [];
  for (const s of DERLEM) {
    const m = O.otoMetni(s);
    for (const b of O.otoIsaret(s).ham) {
      const k = ist[b];
      if (!k || !(k.re.test(m) || (k.zayif && k.zayif.test(m)))) eksik.push(`${b}: ${s}`);
    }
  }
  assert.deepEqual(eksik, []);
  // derlemin güçlü işaretli satırları gerçekten var (parite boşa geçmesin)
  assert.ok(DERLEM.filter(s => O.otoIsaret(s).ham.length).length >= 13);
  for (const s of ["İLK NE GÖRDÜN?", "Müşteri yazışması — “Kargom nerede?”", "Çağrı  merkezi\tŞÖLEN"]) {
    assert.equal(O.otoMetni(s), String(s).replace(/[İI]/g, "i").toLocaleLowerCase("tr").replace(/[çğıöşü]/g, h => ({ "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u" })[h])
      .normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`]/g, "'").replace(/\s+/g, " "));
  }
});

test("vpux31b CPU: proOtoIzinliIstem 2000 kod noktalı istem medyan ≤ 1 ms, p99 ≤ 8 ms (CF 10 ms bütçesi; ısınmadan sonra)", () => {
  const uzun = [
    ("mi ".repeat(30) + "Ğ".repeat(40) + " or x ").repeat(40),
    "1 - ".repeat(500),
    "Ş".repeat(PRO_ISTEM_MAX),
    ("bir kutu bir kart arasinda ").repeat(80),
    ("x or y ").repeat(285) + "?",
    "a ".repeat(1000),
  ].map(s => [...s].slice(0, PRO_ISTEM_MAX).join(""));
  for (const s of uzun) assert.equal([...s].length <= PRO_ISTEM_MAX, true);
  for (let i = 0; i < 50; i++) for (const s of uzun) O.proOtoIzinliIstem(ACIK, 30, s);
  // kapı paralel koşar: 3 turun en iyisi (vpux31a deseni); medyan asıl maliyet, p99 yük altındaki duvar saati
  const tur = () => {
    const xs = [];
    for (let i = 0; i < 100; i++) for (const s of uzun) { const t = performance.now(); O.proOtoIzinliIstem(ACIK, 30, s); xs.push(performance.now() - t); }
    xs.sort((a, b) => a - b);
    return [xs[Math.floor(xs.length * 0.5)], xs[Math.floor(xs.length * 0.99)]];
  };
  const r = [tur(), tur(), tur()];
  const med = Math.min(...r.map(x => x[0])), p99 = Math.min(...r.map(x => x[1]));
  assert.ok(med <= 1, `medyan ${med.toFixed(3)} ms`);
  assert.ok(p99 <= 8, `p99 ${p99.toFixed(3)} ms`);
});
