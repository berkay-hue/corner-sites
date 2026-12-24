// vpux31b (YOL vpux3 §1) — Viral Pro "Otomatik" için deterministik bekçi. Saf modül: D1, ağ, LLM yok.
// Kök neden (K-a): yönetmen kararsız kalınca listedeki oyun biçimine (ikili_sec ızgarası) düşüyordu. Bekçi, "oto"da yönetmene verilen
// izinli listeyi istemin kendisine göre daraltır: istem bir oyun biçiminin KALIBINI açıkça tarif etmiyorsa liste ["konu", "sohbet"] olur
// ve kart oyunu hiç listede olmaz (model yine yazarsa bicim_izinsiz + onarım turu, vpux211).
//   otoIsaret(istem)                        → { guclu: [biçim…], zayif: [biçim…], disi, celiski, ham: [kapsama öncesi güçlü biçimler] }
//   proOtoIzinliIstem(pro, sure_sn, istem)  → izinli biçim listesi (girdi.oto_izinli olarak saklanır; isDenetle eski işi kendi listesiyle denetler)
// Güçlü işaret yalnız biçimin kalıbını anlatan ifade: "1–N arası", "bir <nesne> seç", "yazışma ekranı / skeci", "burç", "ilk ne gördün",
// "cevap sonraki videoda". İstemci süzgecinin (assets/aivideo-pro.js NIYET) birebir kopyası DEĞİL (YOL §5-12): platform/araç adları
// (whatsapp, dm, imessage), "pick|choose (a|one|your)", "hangisini seç", çıplak "yazışma" ve "sonraki videoda" B2B istemlerde sık geçer
// ("LinkedIn'de DM ile müşteri bulmanın 5 yolu", "How to choose your CRM", "E-posta yazışmalarında 5 hata") → zayıf. Zayıf işaret oyun
// biçimini AÇMAZ; yalnız bilgi olarak döner. Parite: her güçlü işaret istemcinin aynı biçimdeki (güçlü ∪ zayıf) işaretlerinden birine de
// uyar (aivideo-pro-oto.test.mjs); istemci vpux33'te sunucuya hizalanır.
// vpux221 WIP (7057fff6) istemci niyetIpucu'nun guclu/celiski mantığı buraya alındı: celiski = birden çok biçimin güçlü işareti ya da güçlü
// işaretle birlikte biçim dışı (tanıtım / anlatım / eğitim) işareti. Çelişkide "konu" başa geçer, güçlü biçimler listede kalır.
// Kararlar: güçlü işaret yok → ["konu","sohbet"]; güçlü işaretli biçim bu kullanıcının "oto" listesinde (proOtoIzinli: beta yalnız
// pro.oto_beta ile, süreye göre süzülür) yoksa — ör. beta burç, 60 sn'de mum testi — yine ["konu","sohbet"] (K13); varsa [biçim, "konu"].
// CPU: istem ≤ PRO_ISTEM_MAX (2000) kod noktası; desenler \b ile kelime başına bağlı, iç içe niceleyicisiz, pencereler {0,60} sınırlı →
// doğrusal (yerel ölçüm 2000 kod noktalı kötü durum istemlerinde p99 < 0,2 ms; test medyan ≤ 1 ms, p99 ≤ 8 ms).

import { proOtoIzinli } from "./aivideo-pro-sema.js";

export const OTO_VARSAYILAN = Object.freeze(["konu", "sohbet"]);
const ISTEM_KESIM = 4000;   // UTF-16 birimi: 2000 kod noktasının üst sınırı (proGovde zaten ≤ 2000 kod noktası geçirir)

// İstemci niyetMetni ile aynı katlama (parite): küçük harf + ASCII (İ/I → i, ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u; aksanlar atılır), tek boşluk
const ASCII = Object.freeze({ "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u" });
export const otoMetni = s => String(s == null ? "" : s).slice(0, ISTEM_KESIM).replace(/[İI]/g, "i").toLocaleLowerCase("tr")
  .replace(/[çğıöşü]/g, h => ASCII[h]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[’'`]/g, "'").replace(/\s+/g, " ");

const kalip = l => new RegExp(l.join("|"));
// seçim ızgarasının nesneleri (TR kök, EN) — "bir kart seç", "pick a box"
const NESNE_TR = "(kutu|kart|kapi|zarf|bardak|fincan|sayi|renk|numara|hediye|anahtar|sandik|kupa)";
const NESNE_EN = "(box|card|door|envelope|cup|mug|number|colou?r|gift|key|chest)";
// Sıra özgülüğe göre (istemci NIYET sırası): ilk ne gördün → burç → test (cevap sonraki videoda) → sohbet → ikili seç.
// kapsar: o biçimin güçlü işareti varken kapsanan biçimin güçlü işareti çelişki sayılmaz ("Bir kart seç, cevabı sonraki videoda" = test).
export const OTO_ISARET = Object.freeze([
  Object.freeze({ bicim: "ilk_ne_gordun", kapsar: Object.freeze([]), guclu: kalip([
    "\\bilk (ne|neyi|hangisini|hangi \\w+) gor", "\\bilk gordug", "\\bgozune ilk", "\\balgi (testi|resmi|yanilsamasi)", "\\bgoz yanilsamasi",
    "\\bwhat (did|do) you (see|notice) first", "\\bfirst thing you (see|saw|notice)", "\\boptical illusion", "\\bperception test"]),
    zayif: kalip(["\\bne goruyorsun", "\\billuzyon", "\\billusion", "\\bsee first\\b"]) }),
  Object.freeze({ bicim: "burc_izgara", kapsar: Object.freeze([]), guclu: kalip(["\\bburc", "\\bzodiac", "\\bhoroscope", "\\bastrolog", "\\bstar signs?\\b"]),
    zayif: kalip(["\\b12 (karakter|tip|kisilik|farkli)", "\\b(12|twelve) (characters|types|personalities)\\b"]) }),
  Object.freeze({ bicim: "test", kapsar: Object.freeze(["ikili_sec"]), guclu: kalip([
    "\\b(cevap|cevab|yanit|anlam)\\w* (da |de )?(bir )?sonraki (video|bolum)",
    "\\banswers? (is |are |come |comes |will come |will be )?(in|on) (the |my |our )?next (video|post|part)",
    "\\bmum (sec|yak)", "\\b(pick|choose) a candle\\b"]),
    zayif: kalip(["\\bsonraki videoda\\b", "\\b(in|on) the next video\\b", "\\bikinci bolumde\\b", "\\bpart 2\\b", "\\bbir mum\\b", "\\bmumlar\\b", "\\bcandles?\\b"]) }),
  Object.freeze({ bicim: "sohbet", kapsar: Object.freeze([]), guclu: kalip([
    "\\b(yazisma|mesajlasma|sohbet) (ekran|skec|balon)", "\\bmesaj (balon|ekran)", "\\b(komik|kisa) (bir )?(yazisma|mesajlasma)",
    "\\barasinda(ki)? (\\w+ )?(yazisma|mesajlasma|whatsapp)", "\\byazisiyor", "\\byazistig",
    "\\b(text|chat|whatsapp|imessage|dm) (screen|thread)\\b", "\\bmessage bubbles?\\b", "\\bfunny (chat|text|texting|whatsapp|dm|message)",
    "\\b(chat|conversation|text messages?|dms?) between (a|an|the|my|our|two)\\b"]),
    zayif: kalip(["\\byazism", "\\bmesajlas", "\\bwhatsapp", "\\bimessage", "\\bdm\\b", "\\bdms\\b", "\\btexting\\b", "\\btext(ing)? (thread|conversation|messages?)\\b",
      "\\bsohbet", "\\bchat\\b", "\\bchats\\b", "\\bchatting\\b", "\\bconversation", "\\bmessaging\\b", "\\bsms\\b", "\\bdiyalog", "\\bdialog(ue)?\\b"]) }),
  Object.freeze({ bicim: "ikili_sec", kapsar: Object.freeze([]), guclu: kalip([
    // "1–N arası" yalnız ardından seçim gelirse ("1–8 arası bir kutu seç"); "1–10 arası puanlama" (NPS) ve yıl aralıkları güçlü değil.
    // "bir <nesne> seç" yalnız buyruk ("seç", "seçin"); "bir renk seçimi" (marka rengi) güçlü değil.
    `\\b1 ?[-–] ?\\d{1,2} arasi (bir )?(${NESNE_TR}\\w* |\\w+ )?sec(in|iniz)?\\b`, `\\bbir ${NESNE_TR}\\w* sec(in|iniz)?\\b`,
    `\\b(pick|choose) (a|one) ${NESNE_EN}\\b`]),
    zayif: kalip(["\\b\\d{1,2} ?[-–] ?\\d{1,2} arasi", "\\bfrom 1 to \\d{1,2}\\b", "\\bbirini sec", "\\bhangisini sec", "\\bhangi tipsin", "\\bhangisisin", "\\bpick (a|one|your)\\b",
      "\\bchoose (a|one|your)\\b", "\\bwhich one are you", "\\bwhich (one )?would you (pick|choose)", "\\bm[iu]\\b[^?.!]{1,60}\\bm[iu]\\b",
      "\\b\\w+ or \\w+[^?.!,;]{0,30}\\?"]) }),
]);
// Biçim dışı (tanıtım / anlatım / eğitim) işareti: istemci NIYET_DISI ile aynı liste; yalnız çelişki hesabında kullanılır
export const OTO_DISI = kalip([
  "\\btanit", "\\blansman", "\\bozelli[kg]", "\\bnasil kullanilir", "\\badim adim", "\\begitim videosu", "\\bkampanya", "\\bduyuru", "\\bdemo\\b",
  "\\bvaka (calismasi|analizi)", "\\bmusteri (yorumu|hikayesi)", "\\breferans video", "\\bwebinar", "\\bkurumsal (video|film)", "\\bhakkimizda",
  "\\bmarka (hikayesi|filmi)", "\\bexplainer", "\\bproduct (launch|demo|tour|video|overview)", "\\bfeatures?\\b", "\\bhow to\\b", "\\btutorial",
  "\\bstep[- ]by[- ]step", "\\bwalkthrough", "\\bannounce", "\\bpromo(tional)?\\b", "\\btestimonial", "\\bcase study", "\\bonboarding",
  "\\babout us\\b", "\\bbrand (story|film)", "\\blaunch"]);

// Kapsama: güçlü listede kapsayan biçim varsa kapsanan düşer (yalnız verilen listedeki kapsayanlar sayılır; böylece beta test kapalıyken
// "Bir kart seç, cevabı sonraki videoda" hazır ikili seçe döner, beta burç gibi başka güçlü işaret olmadan oyun açılmaz).
function kapsamSuz(liste) {
  const kapsanan = new Set(OTO_ISARET.filter(k => liste.includes(k.bicim)).flatMap(k => k.kapsar));
  return liste.filter(b => !kapsanan.has(b));
}

// istem → { guclu, zayif, disi, celiski }. guclu: güçlü işareti olan biçimler (OTO_ISARET sırası; kapsanan biçim düşer). zayif: güçlü
// işareti olmayıp yalnız zayıf işareti olan biçimler (bilgi; oyun açmaz). disi: biçim dışı işareti. celiski (vpux221): birden çok güçlü
// biçim ya da güçlü biçim + biçim dışı. Hiç fırlatmaz.
export function otoIsaret(istem) {
  const s = otoMetni(istem);
  const g = OTO_ISARET.filter(k => k.guclu.test(s)).map(k => k.bicim);
  const guclu = kapsamSuz(g);
  const zayif = OTO_ISARET.filter(k => !g.includes(k.bicim) && k.zayif.test(s)).map(k => k.bicim);
  const disi = OTO_DISI.test(s);
  return { guclu, zayif, disi, celiski: guclu.length > 1 || (guclu.length > 0 && disi), ham: g };
}

// "oto"da yönetmenin seçebileceği biçimler (W-PRO yonet; istem + denetim aynı listeyi görür). Liste her zaman "konu" içerir ve proOtoIzinli
// (pro, sure_sn) alt kümesidir. Güçlü işaretli biçim bu kullanıcıya izinli değilse (beta kapalı, süre uymuyor) işaret yok sayılır.
// Çelişkide (birden çok izinli güçlü biçim ya da biçim dışı işareti) "konu" başa geçer; yoksa [biçim, "konu"].
export function proOtoIzinliIstem(pro, sure_sn, istem) {
  const izin = proOtoIzinli(pro, sure_sn);
  const is = otoIsaret(istem);
  const g = kapsamSuz(is.ham.filter(b => izin.includes(b) && b !== "konu"));
  if (!g.length) {
    const v = OTO_VARSAYILAN.filter(b => izin.includes(b));
    return v.length ? v : izin;
  }
  const l = g.length > 1 || is.disi ? ["konu", ...g] : [g[0], "konu"];
  return [...new Set(l)].filter(b => izin.includes(b));
}
