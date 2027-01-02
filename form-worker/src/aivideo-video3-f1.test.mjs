// node --test src/aivideo-video3-f1.test.mjs — video3 F1: AI Video ve Viral Pro örnekleri müşteri işine göre, oyunlar sonda. Ağ yok.
// Örneklerin yapısı GERÇEK eşleme koduyla ölçülür: istemci (aivideo-pro.js) ve sunucu (aivideo-pro-yapi.js, aivideo-pro-oto.js) aynı sonucu verir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { yapiIsaret } from "./aivideo-pro-yapi.js";
import { otoIsaret } from "./aivideo-pro-oto.js";

const SITE = new URL("../../sites/app.socialmediacorner.co/", import.meta.url);
const require = createRequire(import.meta.url);
const yol = (p) => new URL("assets/" + p, SITE).pathname;
const A = require(yol("aivideo-pro-arayuz.js")), P = require(yol("aivideo-pro.js")), AR = require(yol("aivideo-arayuz.js")), S = require(yol("aivideo-pro-surucu.js")), SE = require(yol("aivideo-sema.js"));

const DIL = ["tr", "en"];
const OYUN = ["ikili_sec", "ilk_ne_gordun", "burc_izgara", "test"];
const OYUN_SOZ = /fincan|\bmum\b|burç|zodyak|ilk ne gördün|kart seç|\bcups?\b|candle|zodiac|horoscope|what did you see first|pick a (card|cup)/i;
/* uydurma iddia: yüzde, katlı artış, "araştırmaya göre", büyük sayı */
const IDDIA = /%|\byüzde\b|percent|\b\d+\s*(kat|x)\b|araştırma(ya|lara) göre|studies show|according to|\b\d{3,}\b/i;
/* örnek kimliği → beklenen konu yapısı (Yazışma konu değil, kendi biçimi) */
const YAPI = { once_sonra: "once_sonra", konu: "liste", mit_gercek: "mit_gercek", karsilastirma: "karsilastirma", perde_arkasi: "perde_arkasi" };

test("Viral Pro çipleri: her örnek istem TR ve EN'de istemcide ve sunucuda beklenen yapıya düşer, güçlü oyun işareti yok", () => {
  assert.deepEqual(A.ORNEK_SIRA.map((o) => o.id), [...Object.keys(YAPI), "sohbet"]);
  for (const dil of DIL) for (const o of A.ORNEK_SIRA) {
    const x = A.METIN[dil]["ornek_" + o.id], ad = o.id + " " + dil, oto = otoIsaret(x);
    assert.ok(x.length <= 300, ad + " uzunluk " + x.length);
    if (o.id === "sohbet") {
      assert.deepEqual([...oto.guclu], ["sohbet"], ad);
      assert.equal(P.niyetIpucu(x).bicim, "sohbet", ad);
      continue;
    }
    for (const r of [P.yapiIpucu(x), yapiIsaret(x)]) { assert.equal(r.yapi, YAPI[o.id], ad); assert.equal(r.celiski, false, ad); }
    assert.deepEqual([...oto.guclu], [], ad + " oyun işareti yok");
    const n = P.niyetIpucu(x);
    assert.ok(!n || !OYUN.includes(n.bicim) || !n.guclu, ad + " istemcide güçlü oyun önerisi yok");
  }
});

test("AI Video örnekleri: kısa etiket görünür, istemin kendisi değil; istem ≤300; yapılar beklenen (önce/sonra, serbest tanıtım, karşılaştırma)", () => {
  const BEK = ["once_sonra", null, "karsilastirma"];
  assert.equal(AR.ORNEKLER.length, 3);
  assert.deepEqual(AR.ORNEKLER.map((o) => [o[3], o[4]]), [["Önce ve sonra", "Before and after"], ["İşini 30 saniyede anlat", "Your business in 30 sec"], ["Karşılaştırma", "Side by side"]]);
  AR.ORNEKLER.forEach((o, i) => {
    for (const [istem, etiket] of [[o[1], o[3]], [o[2], o[4]]]) {
      assert.ok(istem.length >= 60 && istem.length <= 300, etiket + " " + istem.length);
      assert.ok(etiket.length <= 24 && etiket !== istem, etiket);
      assert.equal(yapiIsaret(istem).yapi, BEK[i], etiket); assert.equal(P.yapiIpucu(istem).yapi, BEK[i], etiket);
      assert.deepEqual([...otoIsaret(istem).guclu], [], etiket);
    }
  });
  /* kartın ikinci satırı: dolu, kısa, istemin ve etiketin kopyası değil; Viral Pro sekmesiyle aynı istem iki yerde durmaz */
  for (const o of AR.ORNEKLER) for (const [oz, istem, etiket] of [[o[5], o[1], o[3]], [o[6], o[2], o[4]]]) {
    assert.ok(oz && oz.length <= 45 && oz !== istem && oz !== etiket, oz);
  }
  for (const [dil, i] of [["tr", 1], ["en", 2]]) {
    const vp = new Set(A.ORNEK_SIRA.map((o) => A.METIN[dil]["ornek_" + o.id]));
    for (const o of AR.ORNEKLER) assert.ok(!vp.has(o[i]), o[i]);
  }
});

test("örnek önizleme: bir işletmenin önce/sonra filmi; gerçek şema uyarısız kurar, oyun sözü ve rakam iddiası yok (TR/EN)", () => {
  for (const dil of DIL) {
    const d = AR.ORNEK_FILM[dil], r = SE.sablonUret("once-sonra", d, { dil, sure: 30 });
    assert.equal(r.ok, true, dil); assert.ok(!(r.uyarilar || []).length, dil);
    const metin = JSON.stringify(r.film);
    for (const x of Object.values(d)) { assert.ok(metin.includes(x), x); assert.ok(!OYUN_SOZ.test(x) && !IDDIA.test(x) && !x.includes("'"), x); }
  }
  assert.ok(readFileSync(yol("aivideo-arayuz.js"), "utf8").includes("S.sablonUret('once-sonra', EN ? ORNEK_FILM.en : ORNEK_FILM.tr"));
});

test("ilk ekran: çiplerde, örnek istemlerde ve varsayılan örnekte oyun adı yok; kaynaksız rakam iddiası yok; düz kesme yok (TR/EN)", () => {
  for (const dil of DIL) {
    const M = A.METIN[dil], gorunen = [M.ornek_konu, ...A.ORNEK_SIRA.flatMap((o) => [M["cip_" + o.id], M["ornek_" + o.id]]),
      ...AR.ORNEKLER.flatMap((o) => (dil === "en" ? [o[2], o[4], o[6]] : [o[1], o[3], o[5]]))];
    for (const x of gorunen) {
      assert.ok(x && !OYUN_SOZ.test(x), dil + ": " + x);
      assert.ok(!IDDIA.test(x), "iddia " + dil + ": " + x);
      assert.ok(!x.includes("'"), x);
    }
  }
  assert.ok(A.ORNEK_SIRA.every((o) => !OYUN.includes(o.bicim)));
});

test("çip bütçesi: TR ≤56, EN ≤57 karakter toplam; bugün üretilemeyen tür (beklenti/gerçek, veri hikâyesi) çip olarak görünmez", () => {
  for (const [dil, ust] of [["tr", 56], ["en", 57]]) {
    const c = A.ORNEK_SIRA.map((o) => A.METIN[dil]["cip_" + o.id]);
    assert.ok(c.join("").length <= ust, dil + " " + c.join("").length);
    assert.equal(new Set(c).size, c.length);
    assert.ok(!/beklenti|karikatür|rakamlarla|expectation|cartoon|by the numbers|in numbers/i.test(c.join(" ")), dil);
  }
  for (const k of ["beklenti_gercek", "veri_hikayesi"]) assert.ok(!A.ORNEK_SIRA.some((o) => o.id === k) && !("cip_" + k in A.METIN.tr), k);
});

test("biçim listesi: oyunlar sonda ama duruyor; Otomatik oyuna yalnız açık istekle gider (TR/EN)", () => {
  assert.deepEqual([...A.BICIM_SIRA].slice(-4), OYUN);
  const ACIK = [["Bir fincan seç", "ikili_sec"], ["Pick a cup", "ikili_sec"], ["Choose a cup", "ikili_sec"], ["Bir mum seç", "test"], ["Pick a candle", "test"],
    ["Burçlara göre", "burc_izgara"], ["By zodiac sign", "burc_izgara"], ["İlk ne gördün?", "ilk_ne_gordun"], ["What did you see first?", "ilk_ne_gordun"]];
  for (const [x, b] of ACIK) { assert.deepEqual([...otoIsaret(x).guclu], [b], x); const n = P.niyetIpucu(x); assert.deepEqual([n.bicim, n.guclu], [b, true], x); }
});

/* YOL.md "Doğal yazılmış istekler" tablosu. Karşı örnek bugünden geçerli; diğerlerinin yeni yapısı F3/F4'te gelir —
   F1'in sözü: hiçbiri oyuna düşmez (o fazlar bu listeyi kendi yapısıyla değiştirir). */
test("doğal yazılmış istekler: karşı örnek 'adim'; F3/F4 istekleri bugün de oyuna düşmez", () => {
  const K = "Beklentileri aşan müşteri hizmeti nasıl yapılır";
  assert.equal(yapiIsaret(K).yapi, "adim"); assert.equal(P.yapiIpucu(K).yapi, "adim");
  for (const x of [K, "Karikatürle müşterinin beklentisini ve gerçeği göster", "Müşteri ne bekliyor, ne buluyor? Karikatür olsun", "Diş kliniğimiz için beklenti ve gerçek videosu",
    "Bizim mobilyanın hayal edilen ve gelen hali, karikatür gibi", "Cartoon about customer expectations", "Rakamlarla inşaat sektörü, çarpıcı olsun",
    "Kuaför salonları için çarpıcı istatistikler", "Türkiye'de e-ticaret ne kadar büyüdü, rakamlarla anlat", "Restoranlarda israfı datalarla anlat", "Shocking stats about restaurant food waste"]) {
    assert.deepEqual([...otoIsaret(x).guclu], [], x);
    const n = P.niyetIpucu(x); assert.ok(!n || !n.guclu || !OYUN.includes(n.bicim), x);
  }
});

test("burç ilerleme cümlesi yalnız burç biçiminde; konu, yazışma ve biçimi bilinmeyen işte '12 burç' ya da başka oyun sözü geçmez (TR/EN)", () => {
  for (const en of [false, true]) {
    assert.ok(OYUN_SOZ.test(S.mesajListe("sahne", "burc_izgara", en).join(" ")) || /12 signs/.test(S.mesajListe("sahne", "burc_izgara", en).join(" ")));
    for (const b of ["konu", "sohbet", undefined, null, "oto", ...OYUN.filter((x) => x !== "burc_izgara")])
      for (const yapi of [undefined, ...Object.values(YAPI)])
        for (const adim of ["sahne", "elestiri", "tur", "yonetmen"]) {
          const l = S.mesajListe(adim, b, en, yapi);
          const ad = [adim, b, yapi, en].join(" ");
          if (b === "konu" || b === "sohbet") {
            if (adim === "sahne") assert.ok(Array.isArray(l) && l.length, ad + " cümlesi var");
            if (l) assert.ok(!OYUN_SOZ.test(l.join(" ")), ad);
          }
          if (l) assert.ok(!/burç|12 signs|zodiac/i.test(l.join(" ")), ad);
        }
  }
});

test("önceki sürümün örnek metinleri tanınır: alanda kalan eski örnek kullanıcı metni sayılmaz (TR/EN)", () => {
  for (const dil of DIL) {
    const M = A.METIN[dil];
    for (const k of ["konu_eski", "konu2"]) assert.equal(A.ornekBicim(M, M["ornek_" + k]), "konu", k);
    for (const b of OYUN) assert.equal(A.ornekBicim(M, M["ornek_" + b]), b, b);
  }
});

test("sayfalar: yeni sürümler iki dilde yükleniyor; kapı arayüzü p80 ile çağırır", () => {
  for (const p of ["ai-video.html", "en/ai-video.html"]) {
    const h = readFileSync(new URL(p, SITE), "utf8");
    for (const s of ['/assets/aivideo.js?v=f103"', '/assets/aivideo.css?v=f74"', '/assets/aivideo-arayuz.js?v=f31"', '/assets/aivideo-vp-kapi.js?v=p105"']) assert.ok(h.includes(s), p + " " + s);
  }
  assert.ok(readFileSync(yol("aivideo-vp-kapi.js"), "utf8").includes("VA = 'p80'"));
});
