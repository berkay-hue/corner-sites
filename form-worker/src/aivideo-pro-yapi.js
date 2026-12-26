// vpux41 (Berkay 26.12 16:10: "Day traderın bir günü dedim … 'Seans açılmadan bir dakika önce: day trader masası' bu çıktı; anlaşılmıyorum") —
// Viral Pro isteğin BİÇİMİNİ tanır. Saf modül: D1, ağ, LLM yok. Kullanıcıya soru sorulmaz (smc-viral-pro-yon: kanca ve yapı otomatik).
// Model isteği çoğu zaman doğru anlıyordu (brif.aci "açılış öncesinden kapanış sonrasına"), ama "konu" biçiminin tek iskeleti listeydi ve
// isteğin biçimini taşıyan bir kanal yoktu. Bu modül istemden anlatı yapısını çıkarır; yonetAc onu girdi.yapi olarak saklar, yönetmen kullanıcı
// mesajında BAĞLAYICI "- istek_yapisi:" satırını görür, denetim yapi_istek_disi + yapının iskelet kuralı (aivideo-pro-sema.js YAPI_KURAL) +
// başlık sadakatini (baslik_vaat) ister. Uyumsuz plan render'dan ÖNCE onarım turuna gider (vpux211).
//   yapiIsaret(istem)   → { yapi: string|null, guclu: [yapı…], celiski }  (öncelik sırasındaki ilk güçlü işaret)
//   yapiSec(g, onceki)  → girdinin yapısı ya da null (revize notu > revizede önceki projenin yapısı > istem; biçim konu/oto değilse null)
// Katlama aivideo-pro-oto.js otoMetni (küçük harf, ç→c ğ→g ı→i ö→o ş→s ü→u, aksanlar atılır, kesme işareti tek tür, tek boşluk).
// Desenler \b ile kelime başına bağlı, iç içe niceleyicisiz, pencereler ≤ 40 → istem ≤ 2000 kod noktasında doğrusal (CPU testi: medyan ≤ 1 ms,
// p99 ≤ 8 ms; Cloudflare ücretsiz planda istek başına ~10 ms).
// Bilinçli olarak ZAYIF bırakılanlar (yapı açmaz): "gün içinde", "günlük rapor", "gün boyu", "günümüzde", "24 saatte", çıplak "bir gün",
// "day trading" (yanlış pozitif derlemi aivideo-pro-vpux41.test.mjs'te). Yanlış tanımanın bedeli bir onarım turu ya da yanlış iskelettir; bu
// yüzden yalnız kalıp ifadeler bağlar.

import { otoMetni } from "./aivideo-pro-oto.js";
import { yapiSuz } from "./aivideo-pro-sema.js";

// Öncelik: daha özgül olan önce (POV ve gün akışı listeden ve adımdan önce gelir: "Bir ajansın perde arkası: kampanya nasıl hazırlanır" =
// perde arkası; "Satış ekiplerinin pazartesi sabahı yaptığı 4 hata" = liste, "sabahı" gün akışı değil).
export const YAPI_SIRA = Object.freeze(["pov", "gun_akisi", "once_sonra", "mit_gercek", "karsilastirma", "hikaye", "perde_arkasi", "adim", "liste"]);
const kalip = l => new RegExp(l.join("|"));
const satir = (yapi, desen) => Object.freeze({ yapi, desen: Object.freeze(desen), re: kalip(desen) });
export const YAPI_ISARET = Object.freeze([
  satir("pov", ["\\bpov\\b", "\\bgozunden\\b", "\\bben bir \\w+ olarak\\b", "\\bpoint of view\\b", "\\bthrough the eyes of\\b"]),
  satir("gun_akisi", [
    // "Day traderın bir günü", "Bir emlak danışmanının bir günü", "trader'ın günü", "bir günüm"; çıplak "bir gün" değil
    "\\bbir gun(?:u|unu|unun)\\b", "\\b\\w+'?(?:in|un|nin|nun) (?:bir )?gunu\\b", "\\bbir gece(?:si|sini)\\b", "\\bbir gunum\\b",
    "\\bsabahtan aksama\\b", "\\bsabah(?:tan)? (?:aksam|gece)(?:a|ya)? kadar\\b", "\\b24 saati\\b", "\\b(?:sabah|aksam|gunluk) rutin",
    "\\bgun akisi\\b", "\\bsaat saat\\b",
    "\\b(?:a )?day in (?:the|my) life\\b", "\\b(?:a|one|my) (?:typical |normal |full )?day (?:of|as) (?:a|an|my)\\b", "\\b(?:morning|daily|night) routine\\b",
    "\\bfrom (?:morning|sunrise) (?:to|till|until) (?:night|evening|sunset)\\b", "\\b24 hours (?:of|in the life|as)\\b"]),
  satir("once_sonra", ["\\boncesi (?:ve )?sonrasi\\b", "\\bonce(?:si)? (?:ve|/) sonra(?:si)?\\b", "\\bbefore ?(?:and|&|vs\\.?|/) ?after\\b"]),
  satir("mit_gercek", ["\\befsane(?:ler|leri|si)?\\b", "\\byanlis bilinen\\b", "\\bsanilanin aksine\\b", "\\bmitler(?:i)?\\b", "\\bmit ve gercek",
    "\\bmyths?\\b", "\\bmisconceptions?\\b"]),
  satir("karsilastirma", ["\\bm[iu]\\b[^.!?,;\\n]{1,40}?\\bm[iu]\\b", "\\b(?:vs|versus|karsilastirma|kiyas)\\b", "\\barasindaki fark",
    "\\bvs\\.?\\b", "\\bcompared to\\b", "\\bdifference between\\b"]),
  satir("hikaye", ["\\bhikaye(?:si|sini|miz|mizi)?\\b", "\\bvaka\\b", "\\bnasil \\w+ (?:oldu|basardi|buldu|kazandi|batti|kurtardi)\\b",
    "\\bstory of\\b", "\\b(?:success|customer|origin) story\\b", "\\bcase study\\b", "\\bhow (?:i|we|she|he|they) (?:built|grew|lost|turned|went|made|got)\\b"]),
  satir("perde_arkasi", ["\\bperde arkas", "\\bisin mutfag", "\\bbehind the scenes\\b", "\\binside look\\b"]),
  satir("adim", ["\\badim adim\\b", "\\bnasil (?:yapilir|kurulur|hazirlanir|olusturulur|yazilir|kullanilir|ayarlanir)\\b", "\\b\\d{1,2} adim(?:da)?\\b",
    "\\bhow to\\b", "\\bstep[- ]by[- ]step\\b", "\\b\\d{1,2} steps?\\b"]),
  satir("liste", ["\\b\\d{1,2} (?:hata|ipucu|yol|madde|kural|sey|taktik|yontem|aliskanlik|soru|neden|isaret|arac)", "\\bliste (?:yap|olsun|halinde|seklinde)",
    "\\bmadde madde\\b", "\\b\\d{1,2} (?:mistakes|tips|ways|things|rules|habits|reasons|signs|tools|questions)\\b", "\\btop \\d{1,2}\\b",
    "\\b(?:make it|as) a list\\b"]),
]);

// istem → { yapi, guclu, celiski }. guclu: işareti tutan bütün yapılar (öncelik sırası); celiski: birden çok yapı (bilgi). Hiç fırlatmaz.
export function yapiIsaret(istem) {
  const s = otoMetni(istem);
  const guclu = s ? YAPI_ISARET.filter(k => k.re.test(s)).map(k => k.yapi) : [];
  return { yapi: guclu[0] || null, guclu, celiski: guclu.length > 1 };
}

const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);
// g: yonetAc girdisi ({ istem, bicim, revize? }); onceki: revize kaynağının projesi (sahip denetimli; denetim taslağında null).
// Seçili biçim konu ya da oto değilse null: sohbet, ikili seç gibi biçimi kendisi seçen kullanıcıya yapı uygulanmaz.
// Sıra: revize notunun güçlü işareti ("liste yap", "gün akışı olsun") → revizede önceki konu projesinin yapısı (aynı video) → istemin işareti.
export function yapiSec(g, onceki = null) {
  if (!nesne(g) || (g.bicim !== "konu" && g.bicim !== "oto")) return null;
  const not = typeof g.revize?.not === "string" ? yapiIsaret(g.revize.not).yapi : null;
  if (not) return not;
  if (g.revize && nesne(onceki) && onceki.bicim === "konu") { const y = yapiSuz(onceki.yapi); if (y) return y; }
  return typeof g.istem === "string" ? yapiIsaret(g.istem).yapi : null;
}

// Yönetmen kullanıcı mesajının "- istek_yapisi:" satırındaki sabit tarifler (kullanıcı metni girmez). Anahtarlar PRO_YAPI ile birebir (test).
export const YAPI_SATIR = Object.freeze({
  liste: "konunun en sık sorununa karşı 3–6 kısa madde",
  gun_akisi: "sabahtan akşama saat damgalı gün akışı; aynı ana karakter her anda, günün başından sonuna",
  hikaye: "bir karakterin durum → engel → dönüm → sonuç sırasıyla anlatılan hikâyesi",
  once_sonra: "önce bölümü ve sonra bölümü; aynı durumun iki hâli zamanda sırayla",
  adim: "sırayla uygulanan 3–6 adım; her madde sıradaki eylem",
  karsilastirma: "iki yaklaşımın 3–6 ölçütte yan yana kıyası",
  mit_gercek: "2–5 yaygın inanç ve her birinin gerçeği",
  pov: "ben dilinde, ana karakterin gözünden anlar",
  perde_arkasi: "işin perde arkası; aşama ya da saat etiketli, karakterli anlar",
});
