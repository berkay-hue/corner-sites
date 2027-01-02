// vpux41 (Berkay 26.12 16:10: "Day traderın bir günü dedim … 'Seans açılmadan bir dakika önce: day trader masası' bu çıktı; anlaşılmıyorum") —
// Viral Pro isteğin BİÇİMİNİ tanır. Saf modül: D1, ağ, LLM yok. Kullanıcıya soru sorulmaz (smc-viral-pro-yon: kanca ve yapı otomatik).
// Model isteği çoğu zaman doğru anlıyordu (brif.aci "açılış öncesinden kapanış sonrasına"), ama "konu" biçiminin tek iskeleti listeydi ve
// isteğin biçimini taşıyan bir kanal yoktu. Bu modül istemden anlatı yapısını çıkarır; yonetAc onu girdi.yapi olarak saklar, yönetmen kullanıcı
// mesajında BAĞLAYICI "- istek_yapisi:" satırını görür, denetim yapi_istek_disi + yapının iskelet kuralı (aivideo-pro-sema.js YAPI_KURAL) +
// başlık sadakatini (baslik_vaat) ister. Uyumsuz plan render'dan ÖNCE onarım turuna gider (vpux211).
//   yapiIsaret(istem)   → { yapi: string|null, guclu: [yapı…], celiski }  (öncelik sırasındaki ilk güçlü işaret)
//   yapiSec(g, onceki)  → girdinin yapısı ya da null (revize notu > revizede önceki projenin yapısı > istem; biçim konu/oto değilse null)
// Katlama aivideo-pro-oto.js otoMetni (küçük harf, ç→c ğ→g ı→i ö→o ş→s ü→u, aksanlar atılır, kesme işareti tek tür, tek boşluk).
// Desenler \b ile kelime başına bağlı, iç içe niceleyicisiz, pencereler ≤ 80 (POV soru bakışı) → istem ≤ 2000 kod noktasında doğrusal (CPU testi: medyan ≤ 1 ms,
// p99 ≤ 8 ms; Cloudflare ücretsiz planda istek başına ~10 ms).
// Bilinçli olarak ZAYIF bırakılanlar (yapı açmaz): "gün içinde", "günlük rapor", "gün boyu", "günümüzde", "24 saatte", çıplak "bir gün",
// "day trading" (yanlış pozitif derlemi aivideo-pro-vpux41.test.mjs'te). Yanlış tanımanın bedeli bir onarım turu ya da yanlış iskelettir; bu
// yüzden yalnız kalıp ifadeler bağlar.

import { otoMetni } from "./aivideo-pro-oto.js";
import { yapiSuz } from "./aivideo-pro-sema.js";

// Öncelik: daha özgül olan önce (POV ve gün akışı listeden ve adımdan önce gelir: "Bir ajansın perde arkası: kampanya nasıl hazırlanır" =
// perde arkası; "Satış ekiplerinin pazartesi sabahı yaptığı 4 hata" = liste, "sabahı" gün akışı değil).
export const YAPI_SIRA = Object.freeze(["pov", "beklenti_gercek", "gun_akisi", "once_sonra", "mit_gercek", "karsilastirma", "hikaye", "perde_arkasi", "adim", "liste"]);
const kalip = l => new RegExp(l.join("|"));
const satir = (yapi, desen) => Object.freeze({ yapi, desen: Object.freeze(desen), re: kalip(desen) });
// vpux41 inceleme (doğruluk Y2, sadakat Y1–Y2): iyelikli "günü" deseni sıfatla ("en yoğun günü", "altın günü", "bütün günü") ve deyimle ("günü
// kurtaran") yanlış tanıyordu; "sabah/akşam rutini" ile "bir sabahı/haftası" 6 saatlik gün akışına bağlanıp isteği çarpıtıyordu → perde_arkasi
// (aşama ya da saat etiketli anlar, kapsam şartı yok); "günlük rutin işleri / daily routine tasks" rutin değil; tavsiye sorusu ("Ben bir X olarak
// ne yapmalıyım") POV değil; "işe yarar mı … mı", "doğru mu yanlış mı" karşılaştırma değil. Tanınmayan sık biçimler eklendi ("Day trader olarak
// bir gün", "Ofiste bir gün", "ilk günü", "pazartesisi", "24 saatim", "gözümden", "nasıl büyüdü").
const SIFAT_GUN = "(?<!\\ben )\\b(?!(?:yogun|uzun|butun|altin|uygun|olgun|derin|serin|kalin)\\b)\\w+'?(?:in|un|nin|nun) (?:bir )?";
const RUTIN_EK = "(?:i|im|imiz|in|iniz)?\\b(?! (?:is|gorev|kontrol|rapor|takip))";
export const YAPI_ISARET = Object.freeze([
  satir("pov", ["\\bpov\\b", "\\bgoz(?:un|um|umuz)den\\b",
    "\\bben bir \\w+(?: \\w+)? olarak\\b(?![^.!?]{0,80}(?:\\?|\\bm[iu]\\b|mal[iy]|mel[iy]|\\bnereden\\b|\\bnasil\\b|\\bne yap))",
    "\\bpoint of view\\b", "\\bthrough the eyes of\\b"]),
  // video3 F3: beklenti/gerçek, karşılaştırmadan ("expectation vs reality" içinde vs var) ve gün akışından önce. "Beklentileri aşan …", "gerçekçi",
  // "gerçek zamanlı" işaret değil; karikatür tek başına yapı değildir (karikaturIstek), beklenti ile birlikte bu yapıdır.
  satir("beklenti_gercek", [
    "\\bbeklenti\\w* ?(?:ve|ile|vs\\.?|/|-|,|:)? ?(?:\\w+ ){0,2}gerce(?:k|kler|kleri|klik|kligi|kte|gi|gini)\\b(?! (?:zaman|hayat|kisi|musteri|veri))",
    "\\bgerce(?:k|kler|klik) ?(?:ve|ile|vs\\.?|/) ?beklenti\\w*", "\\bbeklentide\\b[^]{0,160}?\\bgercekte\\b", "\\bbeklenti ?:[^]{0,160}?\\bgercek ?:",
    "\\bne (?:bekl|um)\\w+[^.!?]{0,30}\\bne (?:bul|al|gor|gel|cik|yas)\\w+", "\\bhayal (?:edilen|ettig\\w*)\\b[^.!?]{0,30}\\b(?:gelen|gercek|gercegi|cikan|aldig\\w*)\\b",
    "\\bsiparis (?:edilen|ettig\\w*)\\b[^.!?]{0,30}\\bgelen\\b", "\\bexpect(?:ations?|ed|ing)? ?(?:vs\\.?|versus|and|or|/|meets?|-) ?(?:the )?(?:reality|actual)\\b",
    "\\bexpect(?:ations?|ed) ?:[^]{0,160}?\\breality ?:", "\\binstagram (?:vs\\.?|versus) reality\\b",
    "\\bwhat (?:\\w+ ){1,3}expect\\w*[^.!?]{0,30}\\bwhat (?:\\w+ ){1,3}(?:get|gets|got|receive|receives|find|finds)\\b",
    "\\b(?:karikatur|cartoon)[^.!?]{0,60}\\bbeklen(?:ti|en)\\w*\\b(?! (?:as|yonet))", "\\bbeklen(?:ti|en)\\w*\\b(?! (?:as|yonet))[^.!?]{0,60}\\bkarikatur",
    "\\bcartoon[^.!?]{0,60}\\bexpectations?\\b", "\\bexpectations?\\b[^.!?]{0,60}\\bcartoon"]),
  satir("gun_akisi", [
    // "Day traderın bir günü", "Bir emlak danışmanının bir günü", "trader'ın günü", "bir günüm"; çıplak "bir gün" değil
    "\\bbir gun(?:u|unu|unun)\\b", SIFAT_GUN + "gunu\\b(?! kurtar)", "\\bbir gece(?:si|sini)\\b", "\\bbir gunum\\b",
    "\\bolarak (?:bir|1) gun(?:um|u)?\\b", "\\b\\w+(?:da|de|ta|te) (?:bir|1) gun(?:um|u)?(?=$|\\s?[:?!.,;()\\-\u2013\u2014])", "\\bilk gun(?:u|um|umuz)\\b",
    SIFAT_GUN + "(?:pazartesisi|salisi|carsambasi|persembesi|cumasi|cumartesisi)\\b",
    "\\bsabahtan aksama\\b", "\\bsabah(?:tan)? (?:aksam|gece)(?:a|ya)? kadar\\b", "\\b24 saati(?:m)?\\b", "\\bgunluk rutin" + RUTIN_EK,
    "\\bgun akisi\\b", "\\bsaat saat\\b",
    "\\b(?:a )?day in (?:the|my) life\\b", "\\b(?:a|one|my) (?:typical |normal |full )?day (?:of|as) (?:a|an|my)\\b",
    "\\bdaily routine\\b(?! (?:tasks?|reports?|work|jobs?|chores?|checks?))",
    "\\bfrom (?:morning|sunrise) (?:to|till|until) (?:night|evening|sunset)\\b", "\\b24 hours (?:of|in the life|as)\\b"]),
  satir("once_sonra", ["\\boncesi (?:ve )?sonrasi\\b", "\\bonce(?:si)? (?:ve|/) sonra(?:si)?\\b", "\\bbefore ?(?:and|&|vs\\.?|/) ?after\\b"]),
  satir("mit_gercek", ["\\befsane(?:ler|leri|si)?\\b", "\\byanlis bilinen\\b", "\\bsanilanin aksine\\b", "\\bmitler(?:i)?\\b", "\\bmit ve gercek",
    "\\bmyths?\\b", "\\bmisconceptions?\\b"]),
  // "X mı Y mı": iki seçenek; yüklemli evet/hayır sorusu ("işe yarar mı", "şart mı") ve "doğru mu yanlış mı" deyimi karşılaştırma değil
  satir("karsilastirma", [
    "(?<!\\b(?:dogru|yarar|olur|gerekir|sart|lazim|mumkun|var|yok|ise|yeter) )\\bm[iu]\\b[^.!?,;\\n]{1,40}?(?<!\\b(?:dogru|yanlis|yarar|olur|gerekir|sart|lazim|mumkun|var|yok|ise|yeter) )\\bm[iu]\\b",
    "\\b(?:vs|versus|karsilastirma|kiyas)\\b", "\\barasindaki fark", "\\bvs\\.?\\b", "\\bcompared to\\b", "\\bdifference between\\b"]),
  satir("hikaye", ["\\bhikaye(?:si|sini|miz|mizi)?\\b", "\\bvaka\\b",
    "\\bnasil (?:\\w+ )?(?:oldu|basardi|buldu|kazandi|batti|kurtardi|buyudu|kuruldu|degisti|donustu|olceklendi)\\b",
    "\\bstory of\\b", "\\b(?:success|customer|origin) story\\b", "\\bcase study\\b", "\\bhow (?:i|we|she|he|they) (?:built|grew|lost|turned|went|made|got)\\b"]),
  // perde arkası: işin mutfağı ve günün bir dilimi (sabah/akşam rutini, bir sabahı, bir haftası): aşama ya da saat etiketli anlar, 6 saat şartı yok
  satir("perde_arkasi", ["\\bperde arkas", "\\bisin mutfag", "\\bbehind the scenes\\b", "\\binside look\\b",
    "\\b(?:sabah|aksam|gece) rutin" + RUTIN_EK, SIFAT_GUN + "(?:sabahi|aksami|haftasi)\\b", "\\bbir haftam\\b",
    "\\b(?:morning|evening|night) routines?\\b"]),
  satir("adim", ["\\badim adim\\b", "\\bnasil (?:yapilir|kurulur|hazirlanir|olusturulur|yazilir|kullanilir|ayarlanir)\\b", "\\b\\d{1,2} adim(?:da)?\\b",
    "\\bhow to\\b", "\\bstep[- ]by[- ]step\\b", "\\b\\d{1,2} steps?\\b"]),
  satir("liste", ["\\b\\d{1,2} (?:hata|ipucu|yol|madde|kural|sey|taktik|yontem|aliskanlik|soru|neden|isaret|arac)", "\\bliste (?:yap|olsun|halinde|seklinde)",
    "\\bmadde madde\\b", "\\b\\d{1,2} (?:mistakes|tips|ways|things|rules|habits|reasons|signs|tools|questions)\\b", "\\btop \\d{1,2}\\b",
    "\\b(?:make it|as) a list\\b"]),
]);
// vpux41 inceleme (doğruluk Y2): açık sayılı liste ya da adım ("5 ipucu", "3 hata", "4 adımda") gün akışı ve perde arkası işaretinden önce gelir —
// "Haftanın en yoğun günü için 5 ipucu", "Sabah rutini olmayan satışçıların 3 hatası" listedir. POV, öncesi-sonrası, mit, karşılaştırma ve hikâye önceliği aynı.
const SAYILI_RE = new RegExp(["\\b\\d{1,2} (?:hata|ipucu|yol|madde|kural|sey|taktik|yontem|aliskanlik|soru|neden|isaret|arac)",
  "\\b\\d{1,2} (?:mistakes|tips|ways|things|rules|habits|reasons|signs|tools|questions)\\b", "\\btop \\d{1,2}\\b",
  "\\b\\d{1,2} adim(?:da)?\\b", "\\b\\d{1,2} steps?\\b"].join("|"));
const SAYI_EZER = new Set(["gun_akisi", "perde_arkasi"]);

// istem → { yapi, guclu, celiski }. guclu: işareti tutan bütün yapılar (öncelik sırası); celiski: birden çok yapı (bilgi). Hiç fırlatmaz.
export function yapiIsaret(istem) {
  const s = otoMetni(istem);
  const tutan = s ? YAPI_ISARET.filter(k => k.re.test(s)).map(k => k.yapi) : [];
  // video3 F3: "expectation vs reality" içindeki vs ayrı bir karşılaştırma isteği değil; beklenti/gerçek onu kapsar
  const guclu = tutan.includes("beklenti_gercek") ? tutan.filter(y => y !== "karsilastirma") : tutan;
  const sayili = SAYI_EZER.has(guclu[0]) && SAYILI_RE.test(s) ? guclu.find(y => y === "liste" || y === "adim") : null;
  return { yapi: sayili || guclu[0] || null, guclu, celiski: guclu.length > 1 };
}

// video3 F3: karikatür isteği yapıdan bağımsız tanınır (görsel dil kartı değişmez; yalnız çizim tonu). Olumsuz istek ("karikatür olmasın", "not a
// cartoon") kapatır; karikatürün kendisi konuysa (karikatürist, karikatür dergisi, Cartoon Network) istek sayılmaz. true | false | null (söz yok).
const KARIKATUR_RE = /\b(?:karikatur(?!ist|cu)\w*(?! (?:muze|dergi|yarisma|sergi|kursu|tarih))|cartoon(?!ist|s? network|s? (?:museum|magazine|contest))\w*|caricature\w*|cizgi film (?:gibi|tarzi|olsun|seklinde|havasinda))\b/;
const KARIKATUR_YOK_RE = /\b(?:karikatur\w*|cizgi film) (?:\w+ ){0,2}(?:olmasin|istemi\w+|yapma\w*|kullanma\w*|degil|olmadan)\b|\b(?:no|not|without|avoid|don't|isn't) (?:\w+ ){0,3}(?:cartoon|caricature)/;
export function karikaturIstek(istem) {
  const s = otoMetni(istem);
  return KARIKATUR_YOK_RE.test(s) ? false : KARIKATUR_RE.test(s) ? true : null;
}
// g: yonetAc girdisi; revize notunun açık sözü istemden önce gelir
export function karikaturSec(g) {
  if (!nesne(g)) return false;
  const not = typeof g.revize?.not === "string" ? karikaturIstek(g.revize.not) : null;
  return not === null ? typeof g.istem === "string" && karikaturIstek(g.istem) === true : not;
}

const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);
// g: yonetAc girdisi ({ istem, bicim, revize? }); onceki: revize kaynağının projesi (sahip denetimli; denetim taslağında null).
// Seçili biçim konu ya da oto değilse null: sohbet, ikili seç gibi biçimi kendisi seçen kullanıcıya yapı uygulanmaz.
// Sıra: revize notunun güçlü işareti ("liste yap", "gün akışı olsun") → revizede önceki konu projesinin yapısı (aynı video) → istemin işareti.
// vpux41 inceleme (doğruluk O1): revize notu yazılmış ama yapı işareti yoksa ("Sadece öğle arası molasını anlat") yapı BAĞLANMAZ (null): ne önceki
// projenin ne istemin yapısı — not kapsamı değiştirmiş olabilir ve bağlayıcı gün akışı (6 saat kapsam) o planı imkânsız kılar. Yönetmen önceki
// projeyi (yapi alanıyla) veri bloğunda görür; denetim yine modelin seçtiği yapının iskeletini ister. Not boşsa önceki proje, o da yoksa istem.
export function yapiSec(g, onceki = null) {
  if (!nesne(g) || (g.bicim !== "konu" && g.bicim !== "oto")) return null;
  const notMetin = typeof g.revize?.not === "string" ? g.revize.not.trim() : "";
  const not = notMetin ? yapiIsaret(notMetin).yapi : null;
  if (not) return not;
  if (g.revize && notMetin) return null;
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
  beklenti_gercek: "2–3 beklenti/gerçek çifti; aynı kişi iki tarafta, fark bedeninde, olayda ve abartıda; sonra dönüm ve çözüm",
  perde_arkasi: "işin perde arkası ya da günün bir dilimi (sabah rutini, bir sabah, bir hafta); aşama ya da saat etiketli, karakterli anlar",
});
