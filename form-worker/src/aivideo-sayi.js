// AI Video: Türkçe sayı sözcüğü düzeltmesi. aivideo.js'ten olduğu gibi taşındı (video3 F6); yaprak modül, içe aktarım yok.
// İstemci kopyası: assets/aivideo-sema.js sayiDuzelt (davranış birebir aynı kalmalı).

// Türkçe sayı sözcükleri birimden önce rakama (yalnız dil tr; "bir" dönüştürülmez): "üç saat" → "3 saat", "iki buçuk gün" → "2,5 gün",
// "3.5" → "3,5". \b yerine Unicode bakışları (Türkçe harfler \w değildir).
const BIRLER = { iki: 2, "üç": 3, "dört": 4, "beş": 5, "altı": 6, yedi: 7, sekiz: 8, dokuz: 9 };
const ONLAR = { on: 10, yirmi: 20, otuz: 30, "kırk": 40, elli: 50 };
const UZUN = "saat|dakika|saniye|hafta|kişi|adım|sayfa|puan|müşteri|ürün|proje|ülke|şehir|çalışan";
const KISA = "ay|gün|yıl|kat|kez|dk|sn";
const EK = "(?:l[ıiuü]k|l[ae]r\\p{L}*|d[ae]n?|t[ae]n?|[ıiuü]n?|n[ıiuü]n)?";
const SAYI_RE = new RegExp(
  `(?<![\\p{L}\\p{N}])(?:(${Object.keys(ONLAR).join("|")})(?:\\s+(bir|${Object.keys(BIRLER).join("|")}))?|(${Object.keys(BIRLER).join("|")})|(yüz))(\\s+buçuk)?`
  + `(?=\\s+(?:(?:${UZUN})\\p{L}*|(?:${KISA})${EK}(?!\\p{L})))`, "gu");
const BIR_SAYI = { bir: 1, ...BIRLER };
export function sayiDuzelt(s) {
  if (!s) return s;
  return s.replace(SAYI_RE, (_, on, birlik, tek, yuz, bucuk) => {
    const n = on ? ONLAR[on] + (birlik ? BIR_SAYI[birlik] : 0) : tek ? BIRLER[tek] : 100;
    return bucuk ? `${n},5` : String(n);
  }).replace(/(?<![\p{L}\p{N}.,])(\d+)\.(\d)(?![\p{N}.,])/gu, "$1,$2");
}
