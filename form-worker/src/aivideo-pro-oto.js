// vpux31b (YOL vpux3 §1) — Viral Pro "Otomatik" için deterministik bekçi. Saf modül: D1, ağ, LLM yok.
// Kök neden (K-a): yönetmen kararsız kalınca listedeki oyun biçimine (ikili_sec ızgarası) düşüyordu. Bekçi, "oto"da yönetmene verilen
// izinli listeyi istemin kendisine göre daraltır: istem bir oyun biçiminin KALIBINI açıkça tarif etmiyorsa liste ["konu", "sohbet"] olur
// ve kart oyunu hiç listede olmaz (model yine yazarsa bicim_izinsiz + onarım turu, vpux211).
//   otoIsaret(istem)                        → { guclu: [biçim…], zayif: [biçim…], disi, celiski, ham: [kapsama öncesi güçlü biçimler] }
//   proOtoIzinliIstem(pro, sure_sn, istem)  → izinli biçim listesi (girdi.oto_izinli olarak saklanır; isDenetle eski işi kendi listesiyle denetler)
// Güçlü işaret yalnız biçimin kalıbını anlatan ifade: "1–N arası … seç", "bir kutu/kart/kapı seç", "8 kutudan birini seç", "yazışma ekranı /
// skeci", "burç", "ilk ne gördün", "cevap sonraki videoda". İstemci süzgecinin (assets/aivideo-pro.js NIYET) birebir kopyası DEĞİL (YOL §5-12): platform/araç adları
// (whatsapp, dm, imessage), "pick|choose (a|one|your)", "hangisini seç", çıplak "yazışma" ve "sonraki videoda" B2B istemlerde sık geçer
// ("LinkedIn'de DM ile müşteri bulmanın 5 yolu", "How to choose your CRM", "E-posta yazışmalarında 5 hata") → zayıf. Zayıf işaret oyun
// biçimini AÇMAZ; yalnız bilgi olarak döner. Parite: her güçlü işaret istemcinin aynı biçimdeki (güçlü ∪ zayıf) işaretlerinden birine de
// uyar (aivideo-pro-oto.test.mjs: hem derlem hem her alt desenin örnek cümlesi); istemci vpux33'te sunucuya hizalanır. Biçimin kendi adı
// ("ikili seç videosu", "4 kutulu seç videosu") istemcide işaret olmadığı için burada da güçlü değil; iki taraf vpux33'te birlikte ekler.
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
// İnceleme (vpux31b): seçim ızgarasının nesneleri yalnız gerçek ızgara nesneleri. "renk, sayı, numara, hediye, anahtar / colour, number,
// gift, key" B2B dilinde sık ("Logon için bir renk seç", "Choose one key message", "Choose a number that sells") → yalnız sayı/ızgara
// bağlamında güçlü ("1–10 arası bir sayı seç", "8 numaradan birini seç"). TR kökler istemcinin "bir (…)\w* sec" listesindekilerle aynı
// yazım (parite); kökten sonra en çok 3 harf ek ("kapıyı", "kartı"; "kartvizit" değil).
const NESNE_TR = "(kutu|kart|kapi|zarf|bardak|fincan|sandik|kupa)";
const NESNE_EN = "(box|card|door|envelope|cup|mug|chest)";
const NESNE_EN_COK = "(boxes|cards|doors|envelopes|cups|mugs|chests)";
// EN'de nesneden sonra ifade biter (noktalama ya da metin sonu): "Choose your door: 4 sales mistakes" güçlü, "Choose your card wisely" değil
const SON = "(?=\\s?([,.;:!?\"“”()\\[\\]—–-]|$))";
// Sıra özgülüğe göre (istemci NIYET sırası): ilk ne gördün → burç → test (cevap sonraki videoda) → sohbet → ikili seç.
// kapsar: o biçimin güçlü işareti varken kapsanan biçimin güçlü işareti çelişki sayılmaz ("Bir kart seç, cevabı sonraki videoda" = test).
// desen: güçlü işaretin alt desenleri (aivideo-pro-oto.test.mjs her alt desen için örnek cümle ister ve örneği istemciyle de sınar).
const satir = (bicim, kapsar, desen, zayif) =>
  Object.freeze({ bicim, kapsar: Object.freeze(kapsar), desen: Object.freeze(desen), guclu: kalip(desen), zayif: kalip(zayif) });
export const OTO_ISARET = Object.freeze([
  // yalnız soru biçimi: "ilk ne gördün", "ilk gördüğün şey ne", "gözüne ilk ne çarptı"; "ilk gördüğü 3 şey", "gözüne ilk çarpan detay" değil
  satir("ilk_ne_gordun", [], [
    "\\bilk (ne|neyi|hangisini|hangi \\w+) gor", "\\bilk gordugun (\\w+ )?(ne|neydi|hangisi)\\b", "\\bgozune ilk (ne|hangisi|hangi)\\b",
    "\\balgi (testi|resmi|yanilsamasi)", "\\bgoz yanilsamasi", "\\bwhat (did|do) you (see|notice) first",
    "\\bwhat('s| is| was)? (the )?first (thing )?you (see|saw|notice)", "\\boptical illusion", "\\bperception test"],
  ["\\bne goruyorsun", "\\billuzyon", "\\billusion", "\\bsee first\\b", "\\bilk gordug", "\\bgozune ilk", "\\bfirst (thing )?you (see|saw|notice)"]),
  // "Burcu", "Burçin" kişi adı (\bburc onları da yakalardı)
  satir("burc_izgara", [], ["\\bburc(?!u\\b|in\\b)", "\\bzodiac", "\\bhoroscope", "\\bastrolog", "\\bstar signs?\\b"],
    ["\\b12 (karakter|tip|kisilik|farkli)", "\\b(12|twelve) (characters|types|personalities)\\b"]),
  // TR yalnız "sonraki video": "sonraki bölümde anlatacağız" dizi/eğitim dilinde sık. "cevab-" kökü istemcide yok → yalnız "sonraki videoda" ile.
  // "mum seç / yak" yalnız buyruk ("bir mum yakmanın 5 faydası" değil)
  satir("test", ["ikili_sec"], [
    "\\b(cevap|yanit|anlam)\\w* (da |de )?(bir )?sonraki video", "\\bcevab\\w* (da |de )?(bir )?sonraki videoda\\b",
    "\\banswers? (is |are |come |comes |will come |will be )?(in|on) (the |my |our )?next (video|post|part)",
    "\\bmum (sec|yak)(in|iniz)?\\b", "\\b(pick|choose) a candle\\b"],
  ["\\bsonraki videoda\\b", "\\bsonraki bolum", "\\bcevab\\w* (da |de )?(bir )?sonraki", "\\b(in|on) the next video\\b", "\\bikinci bolumde\\b",
    "\\bpart 2\\b", "\\bbir mum\\b", "\\bmumlar\\b", "\\bcandles?\\b"]),
  // "kısa mesajlaşma" = SMS; "yazışıyorsunuz / yazıştığın", "arasındaki yazışma kuralları", "conversation between the teams",
  // "DM thread" B2B dilinde sık → zayıf. Güçlü: ekran/skeç/balon/video, komik yazışma, iki taraf arasında "-sı" ad tamlaması
  // ("arasında WhatsApp mesajlaşması"), "X ile Y WhatsApp konuşması", "text conversation between", komik sohbet.
  satir("sohbet", [], [
    "\\b(yazisma|mesajlasma|sohbet) (ekran|skec|balon|videosu)", "\\bmesaj (balon|ekran)", "\\bkomik (bir )?(yazisma|mesajlasma)",
    "\\barasinda(ki)? (\\w+ )?(yazismasi|mesajlasmasi)\\b", "\\b\\w+ (ile|ve) \\w+ (arasinda(ki)? )?(whatsapp|imessage) (konusmasi|yazismasi|mesajlasmasi)\\b",
    "\\b(whatsapp|imessage|chat|dm) screens?\\b", "\\bmessage bubbles?\\b", "\\btext (conversation|messages?|thread) between\\b",
    "\\bfunny (chats?|texting|whatsapp|dms?|conversation|text (messages?|conversation|thread))\\b", "\\b(chat|conversation|whatsapp|dm) skit\\b"],
  ["\\byazism", "\\byazisiyor", "\\byazistig", "\\bmesajlas", "\\bwhatsapp", "\\bimessage", "\\bdm\\b", "\\bdms\\b", "\\btexting\\b",
    "\\btext(ing)? (thread|conversation|messages?)\\b", "\\bsohbet", "\\bchat\\b", "\\bchats\\b", "\\bchatting\\b", "\\bconversation", "\\bmessaging\\b",
    "\\bsms\\b", "\\bdiyalog", "\\bdialog(ue)?\\b"]),
  satir("ikili_sec", [], [
    // "1–N arası" yalnız ardından (≤ 30 karakterde, aynı cümlede) seçim gelirse: "1–8 arası bir kutu seç", "1-8 arası kutulardan birini seç";
    // "1–10 arası puanlama" (NPS) ve yıl aralıkları güçlü değil. "seç" yalnız buyruk ("seçin"; "seçim", "seçenek" değil).
    "\\b1 ?[-–] ?\\d{1,2} arasi[^.!?]{0,30}?\\bsec(in|iniz)?\\b", "\\b1 ?[-–] ?\\d{1,2} arasi[^.!?]{0,30}?\\bbirini sec",
    `\\bbir ${NESNE_TR}\\w{0,3} sec(in|iniz)?\\b`,
    // "8 kutudan birini seç", "4 bardak, birini seç", "5 numaradan birini seçin"
    "\\b\\d{1,2} (kutu|kart|kapi|zarf|bardak|fincan|sandik|kupa|sayi|numara)\\w{0,6}[^.!?]{0,20}?\\bbirini sec",
    `\\b(pick|choose) (a|one|your) ${NESNE_EN}${SON}`, `\\b(pick|choose) (a|one) ${NESNE_EN} from 1 to \\d`,
    `\\b(pick|choose) one of (the |these )?\\d{1,2} ${NESNE_EN_COK}\\b`],
  ["\\b\\d{1,2} ?[-–] ?\\d{1,2} arasi", "\\bfrom 1 to \\d{1,2}\\b", "\\bbirini sec", "\\bhangisini sec", "\\bhangi tipsin", "\\bhangisisin",
    "\\bbir (sayi|renk|numara|hediye|anahtar)\\w* sec", "\\bpick (a|one|your)\\b", "\\bchoose (a|one|your)\\b", "\\bwhich one are you",
    "\\bwhich (one )?would you (pick|choose)", "\\bm[iu]\\b[^?.!]{1,60}\\bm[iu]\\b", "\\b\\w+ or \\w+[^?.!,;]{0,30}\\?"]),
]);
// Biçim dışı (tanıtım / anlatım / eğitim) işareti: istemci NIYET_DISI ile aynı liste; YALNIZ çelişki sırası için (güçlü biçim + bu işaret →
// "konu" başa). Niyet ucu pn2'nin bicim_disi tanımından (yalnız demo, lansman, duyuru, haber, röportaj) geniştir: eğitim işaretleri ("how to",
// "adım adım") burada konuyu öne almaya yarar, istemi biçim dışı saymaz. Tek tabloya inme vpux33'te (istemci hizalaması).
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
