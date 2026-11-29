// node --test src/seslendirme-sure.test.mjs — 29.11 seslendirme süre bütçesi (gen-prompt.js): 30 sn video 0:48 ses verdi.
// Kelime hızı TR 2,3 / EN 2,6 kelime/sn, ~%10 pay; sahne sub'ı cümle sınırında kısalır, ekran başlığı text kısalmaz.
import { test } from "node:test";
import assert from "node:assert/strict";
import { KELIME_HIZI, SES_PAYI, kelimeSay, kelimeButcesi, sesSuresi, sahneHizi, sesKisalt, sahneSesButcesi, userVideo, SYSTEM_VIDEO } from "./gen-prompt.js";

test("hız sabitleri ve kelime bütçesi: 30 sn TR 62, EN 70; 15/60 sn; dil kodu bölgeli de olur; en az 1", () => {
  assert.deepEqual(KELIME_HIZI, { tr: 2.3, en: 2.6 });
  assert.equal(SES_PAYI, 0.9);
  assert.equal(kelimeButcesi(30, "tr"), 62);
  assert.equal(kelimeButcesi(30, "en"), 70);
  assert.equal(kelimeButcesi(15, "tr"), 31);
  assert.equal(kelimeButcesi(60, "en"), 140);
  assert.equal(kelimeButcesi(30, "tr-TR"), 62);
  assert.equal(kelimeButcesi(30, "en-GB"), 70);
  // bilinmeyen dil Türkçe hızına düşer (daha sıkı)
  assert.equal(kelimeButcesi(30, "de-DE"), 62);
  assert.equal(kelimeButcesi(0, "tr"), 1);
  assert.equal(kelimeButcesi("x", "tr"), 1);
  assert.equal(sahneHizi("tr"), 2);
  assert.equal(sahneHizi("en"), 2.3);
});

test("kelimeSay: boşlukla ayrılmış, harf/rakam taşıyan parçalar; tire/üç nokta sayılmaz; dize değilse 0", () => {
  assert.equal(kelimeSay("Merhaba  dünya"), 2);
  assert.equal(kelimeSay("  Fiyat 3.5 kat — arttı …  "), 4);
  assert.equal(kelimeSay("İş'te %40 büyüme!"), 3);
  assert.equal(kelimeSay(""), 0);
  assert.equal(kelimeSay(null), 0);
  assert.equal(kelimeSay(42), 0);
});

test("sesSuresi: kelime / hız, 0,1 hassasiyet", () => {
  assert.equal(sesSuresi("bir iki üç dört beş altı yedi sekiz dokuz on", "tr"), 4.3);
  assert.equal(sesSuresi("one two three four five six seven eight nine ten", "en"), 3.8);
  assert.equal(sesSuresi("", "tr"), 0);
});

test("sesKisalt: bütçe içindeyse aynen (boşluk düzeltilir); cümle sınırında keser; kelime ortası yok; 3.5 bölünmez", () => {
  assert.equal(sesKisalt("Kısa  metin.", 5), "Kısa metin.");
  assert.equal(sesKisalt("Bir iki üç. Dört beş altı yedi. Sekiz.", 5), "Bir iki üç.");
  assert.equal(sesKisalt("Bir iki üç. Dört beş altı yedi. Sekiz.", 7), "Bir iki üç. Dört beş altı yedi.");
  assert.equal(sesKisalt("Ne dersin? Harika! Devam ediyoruz ve büyüyoruz.", 3), "Ne dersin? Harika!");
  // ilk cümle bile sığmıyor: bütün kelimeler, sondaki virgül atılır, "…" eklenir
  assert.equal(sesKisalt("Fiyat 3.5 kat arttı, ama talep düşmedi.", 4), "Fiyat 3.5 kat arttı…");
  assert.equal(sesKisalt("Sürüm v2.1 çıktı ve herkes memnun kaldı.", 3), "Sürüm v2.1 çıktı…");
  for (const [m, b] of [["Uzun bir cümle burada sürüp gidiyor durmadan.", 2], ["Tek. İki üç dört beş.", 3]]) {
    const out = sesKisalt(m, b);
    assert.ok(kelimeSay(out) <= b, out);
    for (const w of out.replace(/…$/, "").split(" ")) assert.ok(m.includes(w), w);
  }
  assert.equal(sesKisalt("", 5), "");
  assert.equal(sesKisalt(null, 5), "");
  assert.equal(sesKisalt("   ", 5), "");
});

test("sahneSesButcesi: text kısalmaz; sub cümle sınırında kısalır ya da boşalır; bütçe içindeki sahne aynı nesne", () => {
  const sub = "Birinci cümle kısa. İkinci cümle biraz daha uzun ve sahneye sığmaz. Üçüncü cümle de var.";
  const sc = [
    { text: "Kanca başlığı burada", sub: "Kısa alt.", secs: 5 },
    { text: "Üç kelime başlık", sub, secs: 4 },
    { text: "Çok uzun bir ekran başlığı ki sahneye hiç yer kalmasın", sub: "Bu alt yazı silinir.", secs: 3 },
  ];
  const out = sahneSesButcesi(sc, "15", "tr");
  assert.equal(out[0], sc[0]);
  assert.deepEqual(out.map(x => x.text), sc.map(x => x.text));
  // 4 sn × 2,3 × 0,9 = 8 kelime; text 3 → sub en çok 5
  assert.equal(kelimeButcesi(4, "tr"), 8);
  assert.equal(out[1].sub, "Birinci cümle kısa.");
  assert.equal(out[2].sub, "");
  assert.equal(out[1].secs, 4);
  // girdi değişmez
  assert.equal(sc[1].sub, sub);
});

test("sahneSesButcesi: secs toplamı uzunluğu aşarsa bütçeler orantıyla küçülür; toplam ses 30 sn'ye sığar", () => {
  const uzun = "Bu cümle tam altı kelimedir. Bu da ikinci altılı cümledir. Üçüncü cümle de altı kelime.";
  const sc = Array.from({ length: 7 }, (_, i) => ({ text: `Sahne ${i + 1} başlığı`, sub: uzun, secs: 5 }));
  // 7 × 5 = 35 sn > 30: oran 30/35, sahne bütçesi floor(4,29 × 2,07) = 8
  const out = sahneSesButcesi(sc, "30", "tr");
  for (const x of out) assert.ok(kelimeSay(x.text) + kelimeSay(x.sub) <= 8, x.sub);
  const top = out.reduce((a, x) => a + kelimeSay(x.text) + kelimeSay(x.sub), 0);
  assert.ok(top <= kelimeButcesi(30, "tr"), String(top));
  assert.ok(sesSuresi(out.map(x => x.text + ". " + x.sub).join(" "), "tr") <= 30);
  // eskiden (kısaltmasız) aynı taslak 30 sn'yi aşıyordu
  assert.ok(sesSuresi(sc.map(x => x.text + ". " + x.sub).join(" "), "tr") > 30);
});

test("sahneSesButcesi: carousel (secs 0) ve dizi olmayan girdi dokunulmaz", () => {
  const car = [{ text: "Slayt", sub: "Çok ".repeat(40).trim(), secs: 0 }];
  assert.deepEqual(sahneSesButcesi(car, "7", "tr"), car);
  assert.equal(sahneSesButcesi(null, "30", "tr"), null);
  assert.equal(sahneSesButcesi(undefined, "30", "tr"), undefined);
});

test("istem: video kullanıcı mesajında toplam ve sahne başı kelime sınırı; carousel'de yok; sistem isteminde kural", () => {
  const base = { kind: "video", topic: "Konu", sector: "Yazılım", tone: "samimi", length: "30", style: "" };
  const t = userVideo({ ...base, lang: "tr" });
  assert.ok(t.includes("30 saniyelik bir video"), t);
  assert.ok(t.includes("en çok 62 kelime"), t);
  assert.ok(t.includes("secs × 2 kelime"), t);
  const e = userVideo({ ...base, lang: "en" });
  assert.ok(e.includes("en çok 70 kelime"), e);
  assert.ok(e.includes("secs × 2,3 kelime"), e);
  const c = userVideo({ ...base, kind: "carousel", length: "7", lang: "tr" });
  assert.ok(!c.includes("Seslendirme sınırı"), c);
  assert.ok(SYSTEM_VIDEO.includes("video seslendirme süresi"));
  assert.ok(SYSTEM_VIDEO.includes("değerini aşmaz"));
});
