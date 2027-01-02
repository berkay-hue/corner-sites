// vpux32b (YOL vpux3 §1, inceleme-bicim §3–§4) — Viral Pro B2B kanca kütüphanesi ve otomatik kanca ataması. Saf modül: D1, ağ, LLM yok.
// Kullanıcıya hiçbir şey sorulmaz (Berkay 24.12: "seçilmeden, duruma göre kendisi atasın"). Akış karma:
//   1. sunucu istemden aday aileleri çıkarır (kancaAday; deterministik, tohumla çeşitlenir),
//   2. yönetmen aynı çağrıda konuya en uygun olanı seçer (kullanıcı mesajında "- kanca_aday: …" satırı, şemada kanca_tur),
//   3. sunucu kanca_tur ∈ aday denetler (aivideo-pro-sema.js kancaDenetle → kanca_aday_disi → onarım turu).
// Adaylar girdi.kanca_aday olarak saklanır: revize aynı listeyi kullanır, ücretsiz yeniden deneme (yeni tohum) yeni liste üretir.
//   PRO_KANCA                → 17 satırlık sabit tablo (16 B2B aile + oyun); sistem bloğu §7 bu tablodan kurulur (statik, sha'lı)
//   kancaAday(istem, tohum, dil) → 3 aile kimliği (oyun hiçbir zaman aday değil; "rakam" yalnız istemde rakam varsa)
//   istemRakam(istem)        → istemdeki sayılar (artan, tekrarsız; vpux32c araştırma/koruma bunu kullanır)
// Sınıflandırma katlanmış metinde (aivideo-pro-sema.js katla: Türkçe harf → ASCII, küçük harf; yasak kelime ile ortak). Her ailenin tek
// düzenli ifadesi var; desenler \b ile kelime başına bağlı, iç içe niceleyicisiz, tek pencere {1,40} sınırlı → doğrusal (istem ≤ 2000 kod
// noktası). Puan = eşleşme sayısı (en çok 3), eşitlikte tablo sırası. Havuz = en çok 5 eşleşen aile; 3'ten azsa önce varsayılanlarla
// (liste, kimlik, soru), sonra konuya nötr yedeklerle (tek_degisiklik, hata, atliyor, karsi_sezgi) 5'e tamamlanır (inceleme 32b-1: yalnız 3'e
// tamamlanınca tohum kümeyi değiştirmiyordu). En yüksek puanlı eşleşen aile ("çapa") her adayda kalır, öteki iki yer havuzun geri kalanından
// tohumla döner; eşleşme yoksa 3'lü pencere havuzda döner. Tohum ayrıca sırayı döndürür: aynı tohum aynı sırayı, farklı tohum farklı ilk adayı
// verir. haric (ücretsiz yeniden deneme: kaynak projenin kanca_tur'u) havuza hiç girmez → ikinci deneme başka bir açı dener (§5-17).
// dil: işaretler TR ∪ EN birlikte arandığı için sıralamayı etkilemez (TR istem + dil en işinde de aile doğru çıkar); imza YOL ile aynı kalsın
// diye alınır.
// Berkay 25.12 D1: kanca rakam içerebilir ama kaynaksız rakam yazılmaz; "rakam" ailesi bu yüzden yalnız istemde rakam varken aday olur
// (araştırılmış rakam vpux32c'de gelir). Kalıplardaki oranlar "çoğu" ile kurulur.

import { PRO_KANCA_ID, PRO_KANCA_OYUN, PRO_KANCA_ADAY_MAX, katla } from "./aivideo-pro-sema.js";

export const KANCA_VARSAYILAN = Object.freeze(["liste", "kimlik", "soru"]);
export const KANCA_YEDEK = Object.freeze(["tek_degisiklik", "hata", "atliyor", "karsi_sezgi"]);
export const KANCA_HAVUZ = 5;
const ISTEM_KESIM = 4000;   // UTF-16 birimi: 2000 kod noktasının üst sınırı (proGovde zaten ≤ 2000 kod noktası geçirir)

const re = s => (s instanceof RegExp ? s : s ? new RegExp(s, "g") : null);
// inceleme 32b-2: sayı = harfe ya da rakama bitişik olmayan rakam dizisi ("B2B", "Q4", "H1" sayı değil); yalın 19xx/20xx yılı sayılmaz
// ("2026 trendleri" rakam kancası istemez). Eşleşme sayı başına (basamak başına değil). istemRakam aynı başlangıç sınırını kullanır.
const SAYI_ON = "(?<![\\p{L}\\d.,])";
const RAKAM_ISARET = new RegExp(SAYI_ON + "(?!(?:19|20)\\d\\d(?![\\d]|[.,]\\d))\\d+(?:[.,]\\d+)?", "gu");
const ISTEM_SAYI = new RegExp(SAYI_ON + "\\d+(?:[.,]\\d+)?", "gu");
// vpux41: İngilizce meslek adına Türkçe ek ("traderın", "founderlar", "CEO'ya" değil: yalnız iyelik/yönelme/çoğul ekleri); "managerial",
// "cooperation" yakalanmaz (kelime sonu ister). Tek pencere {0,4}, iç içe niceleyici yok.
const KIMLIK_EK_S = "s?(?:'?(?:[iu]n|n[iu]n|[ae]|[iu]|l[ae]r[a-z]{0,4}))?\\b";
const satir = (id, tr, en, uygun, degil, isaret) => Object.freeze({ id, tr, en, uygun, degil, isaret: re(isaret) });
// Sıra PRO_KANCA_ID ile aynı (test). tr/en/uygun/degil yalnız sistem bloğu §7'ye girer; isaret yalnız sınıflandırıcıda.
export const PRO_KANCA = Object.freeze([
  satir("liste", "{Kitle}'ın gününü değiştiren {n} alışkanlık", "{n} habits that change a {role}'s day",
    "alışkanlık, ipucu, yol, taktik, \"nasıl\" istekleri; güvenli varsayılan", "tek fikirli konu",
    "\\b(?:seyler|sey\\b|nasil\\b|how to\\b|aliskanlik|ipucu|ipuclari|taktik|yontem|yol(?:u|lar|lari)?\\b|madde|oneri|kural|strateji|habits?\\b|tips?\\b|ways?\\b|things\\b|tactics?\\b|rules\\b)"),
  satir("hata", "{Konu} yaparken çoğu kişinin yaptığı {n} hata", "{n} mistakes most {role}s make with {topic}",
    "süreç ve uygulama; hata, yanlış, kaçın", "olumlu ya da ilham konusu",
    "\\b(?:hata(?!y)|yanlis|kacin|mistakes?\\b|avoid|wrong\\b|errors?\\b|pitfalls?\\b)"),
  satir("atliyor", "{Kitle} çoğu zaman bu adımı atlıyor", "Most {role}s skip this one step",
    "kontrol listesi, süreç, adım", "adımı olmayan konu",
    "\\b(?:adim|atla|unut|gozden kac|kontrol listesi|skip|steps?\\b|checklist|forget|overlook)"),
  satir("keske", "Bunu ilk günden bilseydim…", "I wish I knew this on day one",
    "kariyer, tecrübe, kurucu ya da uzman sesi", "kurumsal veri tonu; uydurma kişisel tanıklık",
    "\\b(?:keske|bilseydim|bilmek isterdim|ilk gunden|tecrube|kariyer|dersler\\b|ogrendi|wish i\\b|i wish\\b|day one\\b|career|lessons?\\b|learned)"),
  satir("karsi_sezgi", "{Konu} hakkındaki en yaygın tavsiye eksik", "The most common {topic} advice is missing something",
    "yerleşik inanç ya da efsane", "sağlık ve finansta kesin hüküm (\"eksik\" de, \"yanlış\" deme)",
    "\\b(?:efsane|sanilan|sanild|aslinda|yanlis bilinen|dogru bilinen|myths?\\b|actually|misconceptions?\\b|truth about|overrated|counterintuitive)"),
  satir("gizli_bedel", "Bu alışkanlık sana sessizce zaman kaybettiriyor", "This habit is quietly costing you",
    "maliyet, verim, zaman kaybı", "kesin kayıp miktarı (finansta \"kaybettirebilir\" de)",
    "\\b(?:maliyet|kayip|kaybet|bosa|zarar|para kayb|zaman kayb|verim|israf|costs?\\b|costing|waste|losing|lose\\b|leaks?\\b|hidden)"),
  satir("kimlik", "{Kitle}'san bu video senin için", "If you're a {role}, this one's for you",
    "kitle net bir meslek ya da rol", "kitle belirsiz",
    `\\b(?:day ?trader${KIMLIK_EK_S}|trader${KIMLIK_EK_S}|yatirimci|investor${KIMLIK_EK_S}|satis (?:ekib|mudur|temsilci|yonetici|uzman)|satisci|sdr${KIMLIK_EK_S}|account executive${KIMLIK_EK_S}|sales (?:reps?|teams?|managers?|leaders?|leads?)\\b|(?:cfo|ceo|cto|cmo|coo)${KIMLIK_EK_S}|kurucu|girisimci|founder${KIMLIK_EK_S}|entrepreneur${KIMLIK_EK_S}|pazarlamaci|marketer${KIMLIK_EK_S}|pazarlama (?:ekib|mudur|uzman)|emlakci|emlak danisman|real estate agent${KIMLIK_EK_S}|realtor${KIMLIK_EK_S}|insan kaynaklari|ik (?:ekib|uzman|mudur)|hr (?:teams?|managers?|leads?)\\b|recruiter${KIMLIK_EK_S}|yazilimci|gelistirici|developer${KIMLIK_EK_S}|muhasebeci|mali musavir|accountant${KIMLIK_EK_S}|avukat|lawyer${KIMLIK_EK_S}|doktor|hekim|eczaci|ogretmen|teacher${KIMLIK_EK_S}|egitmen|danisman|consultant${KIMLIK_EK_S}|freelancer|serbest calisan|tasarimci|designer${KIMLIK_EK_S}|urun yonetici|product manager${KIMLIK_EK_S}|proje yonetici|project manager${KIMLIK_EK_S}|yonetici|manager${KIMLIK_EK_S}|mudur|e-?ticaretci|magaza sahib|esnaf|restoranci|restoran sahib|kafe sahib|business owner${KIMLIK_EK_S}|kobi)`),
  // vpux41: kalıp kapsamı daraltmasın ("Seans açılmadan bir dakika önce" aynen kopyalandı, bütün gün tek ana indi)
  satir("senaryo", "Saat {saat}: {kitle}'ın günü başlıyor", "{time}: a {role}'s day begins",
    "gün akışı, rutin, toplantı ya da açılış anıyla açmak; başlık yine bütün kapsamı taşır", "soyut kavram; istem bütün bir gün ya da süreçken kapsamı tek ana daraltmak",
    "\\b(?:sabah|aksam|saat(?:te|ler|i)?\\b|gun(?:unu|unun|unde|un|u|de|e|ler|luk)?\\b|acilis|acilmadan|toplanti|pazartesi|mesai|morning|day\\b|open\\b|meetings?\\b|monday|shift)"),
  satir("once_sonra", "Önce: {kötü durum}. Sonra: {iyi durum}.", "Before: … After: …",
    "dönüşüm, süreç iyileştirme", "ölçülemeyen dönüşüm vaadi",
    "\\b(?:once ve sonra|oncesi (?:ve )?sonrasi|donusum|donustur|before (?:and|&) after|before\\/after|transform|makeover)"),
  satir("tek_degisiklik", "Tek bir değişiklik: {konu} bambaşka olur", "One change that fixes {topic}",
    "değiştiren, fark yaratan tek ana fikir", "eşit ağırlıklı 3+ madde",
    "\\b(?:degistir|fark yarat|tek\\b|game ?changer|one (?:thing|change|habit|rule|move)\\b|changes?\\b|changing)"),
  satir("soru", "{Konu}'da en çok neyi erteliyorsun?", "What's the one {topic} thing you keep putting off?",
    "yorum etkileşimi; konuya özgü açık soru", "evet/hayır sorusu; genel \"Biliyor muydunuz?\"",
    "\\b(?:yorum|anket|fikrin|sence|ne dusun|comments?\\b|polls?\\b|what do you think|your take)"),
  satir("kontrol", "Bu {n} maddeden kaçını yapıyorsun?", "How many of these {n} do you actually do?",
    "öz değerlendirme; liste ve yorum", "3'ten az madde",
    "\\b(?:kacini\\b|kacinizi\\b|kendini (?:test|olc|degerlendir)|oz ?degerlendirme|test et|self.?assess|how many of|score yourself|audit)"),
  satir("perde_arkasi", "İyi {kitle}'ın kimseye anlatmadığı rutin", "The routine top {role}s don't talk about",
    "uzmanlık, profesyonel rutin", "komplo ya da sır vaadi; gerçek kişi adı",
    "\\b(?:perde arkas|rutin|kimsenin (?:anlatmad|bilmed|soylemed)|sir(?:ri|lar|lari)?\\b|uzman|behind the scenes|routines?\\b|secrets?\\b|nobody tells|insiders?\\b|experts?\\b)"),
  satir("karsilastirma", "{A} mı {B} mi? Çoğu kişi yanlış yerden başlıyor", "{A} or {B}? Most start in the wrong place",
    "iki yaklaşım (\"mı … mı\", vs)", "gerçek marka ya da ürün kıyası",
    "\\bm[iu]\\b[^.!?,;\\n]{1,40}?\\bm[iu]\\b|\\b(?:vs|versus|karsilastir|kiyas|hangisi|which is better|compared?\\b|comparison)"),
  satir("rakam", "Günde {n} dakika: {konu}", "{n} minutes a day: {topic}",
    "YALNIZ istemde rakam ya da süre varsa; {n} istemden", "istemde rakam yoksa (sunucu zaten aday yapmaz)",
    RAKAM_ISARET),
  satir("uyari", "{Kitle}, bunu kontrol etmeden başlama", "Don't {action} before you check this",
    "risk, uyum, güvenlik; dikkat, önce kontrol", "korku tellallığı; finansta kesin hüküm",
    "\\b(?:risk|dikkat|uyari|uyar|once kontrol|sakinca|tehlike|ceza|warnings?\\b|careful|danger|before you\\b|never\\b|asla)"),
  satir(PRO_KANCA_OYUN, "1–6 arası bir kutu seç: …", "Pick a box from 1 to 6: …",
    "yalnız seçim oyunu biçimleri (ikili_sec, burc_izgara, ilk_ne_gordun, test)", "konu ve sohbet", ""),
]);
const ISARETLI = PRO_KANCA.filter(k => k.isaret);
const IDX = new Map(PRO_KANCA_ID.map((id, i) => [id, i]));

// Tek aile puanı: eşleşme sayısı, en çok 3 (uzun istemde tek ailenin kelime tekrarı öteki aileleri ezmesin)
const puan = (r, t) => { r.lastIndex = 0; let n = 0; while (n < 3 && r.exec(t)) n++; return n; };
// istem → [{ id, puan }] (puanı > 0 olanlar; puan azalan, eşitlikte tablo sırası)
export function kancaIsaret(istem) {
  const t = katla(String(istem == null ? "" : istem).slice(0, ISTEM_KESIM));
  const l = [];
  for (const k of ISARETLI) { const p = puan(k.isaret, t); if (p) l.push({ id: k.id, puan: p }); }
  return l.sort((a, b) => b.puan - a.puan || IDX.get(a.id) - IDX.get(b.id));
}
const don = (l, r) => [...l.slice(r % l.length), ...l.slice(0, r % l.length)];
// vpux41: istenen anlatı yapısına (aivideo-pro-yapi.js yapiSec; girdi.yapi) uyan aileler. Yapı verilince bu aileler işaret ailelerinin ÖNÜNE
// geçer (tekrarsız): ilki çapadır, her adayda kalır. Algoritmanın geri kalanı aynı; yapı verilmezse sonuç bayt bayt eskisi (tohum dağılımı ve 24
// hücre testleri değişmez).
// İnceleme (sadakat O1 + D4): gün akışının çapası senaryo ("Saat {saat}: {kitle}'ın günü başlıyor" kapsamı korur; perde_arkasi kalıbı "… rutin"
// başlığına götürüyordu). Her yapının listesi KANCA_HAVUZ (5) aile: çapa sabit, öteki iki aday tohumla dört aile arasında döner (eskiden üç aile
// her tohumda aynıydı, yalnız sıra değişiyordu). Listeler yapıya uygun ailelerden; rakam ailesi yok (yalnız istemde sayı varken işaretten gelir).
export const YAPI_KANCA = Object.freeze({
  gun_akisi: Object.freeze(["senaryo", "kimlik", "perde_arkasi", "keske", "soru"]),
  pov: Object.freeze(["kimlik", "keske", "senaryo", "soru", "karsi_sezgi"]),
  hikaye: Object.freeze(["keske", "once_sonra", "kimlik", "karsi_sezgi", "tek_degisiklik"]),
  perde_arkasi: Object.freeze(["perde_arkasi", "kimlik", "uyari", "senaryo", "keske"]),
  once_sonra: Object.freeze(["once_sonra", "tek_degisiklik", "gizli_bedel", "keske", "karsi_sezgi"]),
  beklenti_gercek: Object.freeze(["once_sonra", "karsi_sezgi", "keske", "gizli_bedel", "kimlik"]),
  adim: Object.freeze(["atliyor", "liste", "kontrol", "uyari", "hata"]),
  karsilastirma: Object.freeze(["karsilastirma", "karsi_sezgi", "soru", "gizli_bedel", "kimlik"]),
  mit_gercek: Object.freeze(["karsi_sezgi", "hata", "soru", "uyari", "keske"]),
  liste: Object.freeze(["liste", "hata", "kontrol", "kimlik", "atliyor"]),
});
// istem + tohum (+ haric: dışarıda tutulacak aile kimliği ya da listesi; + yapi) → 3 aday aile (oyun asla; rakam yalnız istemde sayı varken). Doğrusal.
export function kancaAday(istem, tohum, dil, haric = null, yapi = null) {
  void dil;
  const dis = new Set(typeof haric === "string" ? [haric] : Array.isArray(haric) ? haric : []);
  const yk = typeof yapi === "string" && Object.hasOwn(YAPI_KANCA, yapi) ? YAPI_KANCA[yapi] : [];
  const es = [...new Set([...yk, ...kancaIsaret(istem).map(x => x.id)])].filter(id => !dis.has(id)).slice(0, KANCA_HAVUZ);
  const havuz = [...es];
  if (havuz.length < PRO_KANCA_ADAY_MAX) for (const v of [...KANCA_VARSAYILAN, ...KANCA_YEDEK]) if (havuz.length < KANCA_HAVUZ && !havuz.includes(v) && !dis.has(v)) havuz.push(v);
  const t = Number.isInteger(tohum) && tohum >= 0 ? tohum : 0, sira = t % PRO_KANCA_ADAY_MAX, pencere = Math.floor(t / PRO_KANCA_ADAY_MAX);
  const sec = es.length ? [havuz[0], ...don(havuz.slice(1), pencere).slice(0, PRO_KANCA_ADAY_MAX - 1)] : don(havuz, pencere).slice(0, PRO_KANCA_ADAY_MAX);
  return don(sec, sira);
}
// istemdeki sayılar (ondalık ayırıcı , ya da .): artan, tekrarsız, en çok 20. "09:29" iki sayı verir (9 ve 29); süzgeç vpux32c'de.
// Harfe bitişik başlayan rakam sayı değil ("B2B", "Q4"); yıl burada kalır (istemdeki "2026" uydurma sayılmaz).
export const ISTEM_RAKAM_MAX = 20;
export function istemRakam(istem) {
  const m = String(istem == null ? "" : istem).slice(0, ISTEM_KESIM).match(ISTEM_SAYI) || [];
  const s = [...new Set(m.map(x => Number(x.replace(",", "."))).filter(Number.isFinite))].sort((a, b) => a - b);
  return s.slice(0, ISTEM_RAKAM_MAX);
}
// Sistem bloğu §7'nin aile satırları (statik: yalnız tablodan; aivideo-pro-istem.js bloğa gömer)
export const kancaSatirlari = () => PRO_KANCA.map(k => `- ${k.id} — "${k.tr}" / "${k.en}". Uygun: ${k.uygun}. Değil: ${k.degil}.`);
