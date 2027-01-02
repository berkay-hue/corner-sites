// AI Video Pro (F19-3) — yönetmen modelinin yazdığı proje JSON'u, şema sürümü "pro1" (plan: ~/smc-ai-video/F19-YONETMEN-PLAN.md §2.2 b).
// Şema yapılandırılmış çıktı için (output_config.format); aivideo.js geleneği: uzunluk/sayı sınırı şemada YOK (API desteklemiyor
// ya da sessizce yok sayıyor), sınırlar burada proDenetle ile deterministik denetlenir. Bu modül yalnız saf fonksiyondur:
// D1, ağ, LLM yok. Kullanıcı istemi VERİDİR: modelin çıktısındaki metinlerde kod, etiket, bağlantı veya istem etiketi yankısı
// görülürse proje reddedilir (istem enjeksiyonu savunması; asıl çizim sınırı kp1 kabuğundaki sandbox).
// CPU: girdi en çok VERI_MAX (16 KB); tüm taramalar doğrusal düzenli ifade, döngüler ≤24 sahne × ≤8 metin.

import { YASAK, utf8Boy } from "./aivideo-sahne-kontrol.js";
import { fold } from "./gen-prompt.js";
import { rakamDenetle } from "./aivideo-pro-olgu.js";
import { yemBul } from "./aivideo-platform.js";      // yaprak modül (etkileşim yemi; AI Video viral kancası ile aynı desen)
import { garantiSil } from "./gonderi-garanti.js";  // yaprak modül ("garanti viral")

export const PRO_SEMA_SURUM = "pro1";
// Plan #49 sırası: ikili SEÇ önce, sonra sohbet, sonra burç ızgarası / ilk ne gördün; test beta. vpux31a: "konu" (konu odaklı, oyunsuz)
// SONA eklendi: indeks/sıra varsayımları bozulmaz; Otomatik önceliği sıradan değil istem §1 metninden gelir (formda öne alınır: BICIM_SIRA).
export const PRO_BICIM = Object.freeze(["ikili_sec", "sohbet", "burc_izgara", "ilk_ne_gordun", "test", "konu"]);
// Formun hedef süre seçenekleri (sn). vpux25: aivideo-pro-istem.js'ten buraya taşındı (biçim–süre matrisi için); istem modülü yeniden dışa verir.
export const PRO_SURE_SN = Object.freeze([15, 30, 45, 60]);
// F19-11: biçim üst verisi (istemci seçim çipleri bunu gösterir). beta=true → arayüzde "beta" etiketi; sıra PRO_BICIM ile aynı.
// vpux25 (B1.2): sure = o biçimde izinli hedef süreler (PRO_SURE_SN alt kümesi, artan). Burç ≥ 30 sn (kapak + 12 karakter sahnesi + kapanış
// tempo kuralına 15 sn'de sığmaz), mum seç ≤ 45 sn (PRO_SINIR.TEST_SURE_MAX_MS). İstemci BICIMLER (assets/aivideo-pro.js) ile birebir (parite testi).
const SURE_HEPSI = PRO_SURE_SN;
export const PRO_BICIM_BILGI = Object.freeze([
  Object.freeze({ id: "ikili_sec", tr: "İkili SEÇ", en: "Pick one", beta: false, sure: SURE_HEPSI }),
  Object.freeze({ id: "sohbet", tr: "Sohbet", en: "Chat", beta: false, sure: SURE_HEPSI }),
  Object.freeze({ id: "burc_izgara", tr: "Burç ızgarası", en: "Zodiac grid", beta: true, sure: Object.freeze([30, 45, 60]) }),
  Object.freeze({ id: "ilk_ne_gordun", tr: "İlk ne gördün", en: "What did you see first", beta: true, sure: SURE_HEPSI }),
  Object.freeze({ id: "test", tr: "Mum seç testi", en: "Candle pick quiz", beta: true, sure: Object.freeze([15, 30, 45]) }),
  // vpux31a: hazır (beta değil) — beta olsaydı Otomatik onu hiç seçemezdi (K13, proOtoIzinli); Pro bugün yalnız yönetime açık
  Object.freeze({ id: "konu", tr: "Konu odaklı", en: "Topic-led", beta: false, sure: SURE_HEPSI }),
]);
// Sunucu bilgisi (/gen/quota aivideo_pro.beta) ve istemci çipleri için hazır liste: ["burc_izgara", "ilk_ne_gordun", "test"]
export const PRO_BICIM_BETA = Object.freeze(PRO_BICIM_BILGI.filter(b => b.beta).map(b => b.id));

// vpux25 (B1.2): istenen süre biçimin listesinde yoksa en yakın izinli süre (eşitlikte kısa olan): burç 15 → 30, test 60 → 45.
// Bilinmeyen biçim ya da "oto": süre aynen (oto'da izinli liste süreye göre süzülür, proOtoIzinli).
export function proSureUydur(bicim, sn) {
  const b = PRO_BICIM_BILGI.find(x => x.id === bicim);
  if (!b || b.sure.includes(sn)) return sn;
  return b.sure.reduce((en, s) => (Math.abs(s - sn) < Math.abs(en - sn) ? s : en));
}
// vpux25 (N1.2, §4-K13): oto'da beta biçimler yalnız AIVIDEO_F18.pro.oto_beta ile izinli listeye girer — true / 1 / "1" = hepsi,
// dizi ya da "burc_izgara,test" = yalnız adı geçenler; ayar yok ya da başka değer = hiçbiri (KAPALI başlar). Sıra PRO_BICIM_BETA.
export function proOtoBeta(pro) {
  const v = pro?.oto_beta;
  if (v === true || v === 1 || v === "1") return [...PRO_BICIM_BETA];
  const l = Array.isArray(v) ? v : typeof v === "string" ? v.split(",") : [];
  return PRO_BICIM_BETA.filter(b => l.some(x => typeof x === "string" && x.trim() === b));
}
// vpux25 (N1.2): "oto"da yönetmenin seçebileceği biçimler (PRO_BICIM sırası): hazır biçimler + açılmış betalar, hedef sürenin izinli
// olduğu biçimlerle süzülür (test yalnız ≤ 45 sn, burç ≥ 30 sn). Geçersiz süre 30 sayılır (proIstem varsayılanı). Hazır biçimler her
// süreye açık olduğundan liste hiç boş kalmaz.
export function proOtoIzinli(pro, sure_sn) {
  const sn = PRO_SURE_SN.includes(sure_sn) ? sure_sn : 30, beta = proOtoBeta(pro);
  return PRO_BICIM_BILGI.filter(b => (!b.beta || beta.includes(b.id)) && b.sure.includes(sn)).map(b => b.id);
}
// vpux25 (inceleme): proIstem ile proDenetle'nin ORTAK süzgeci — verilen listeden yalnız bilinen biçimler; liste dizi değilse ya da
// süzgeçten boş çıkarsa güvenli varsayılan proOtoIzinli(null, süre) (beta kapalı). Böylece istem ile denetim aynı listeyi görür.
export function proIzinliSuz(izinli, sure_sn) {
  const l = Array.isArray(izinli) ? izinli.filter(x => PRO_BICIM.includes(x)) : [];
  return l.length ? l : proOtoIzinli(null, sure_sn);
}
export const PRO_DIL = Object.freeze(["tr", "en"]);
// vpux31a: "madde" = konu biçiminin değer sahnesi (rol baslik + alt; yeni rol yok). Sona eklendi; kp1 düzene göre dallanmaz, sahne yazarı
// düzeni yalnız metin olarak görür.
// vpux41: "an" = anlatı yapılarının (gün akışı, hikâye, öncesi-sonrası, POV, perde arkası) zaman ya da olay durağı; "ust" = küçük üst etiket
// (saat SS:DD, "Önce"/"Sonra", ölçüt adı; ≤ UST_MAX). İkisi de SONA eklendi (indeks varsayımları bozulmaz); istemci yedek kodu bilinmeyen
// düzende genel yedeği çizer.
export const PRO_DUZEN = Object.freeze(["kapak", "izgara", "secim", "cevap", "sohbet", "karakter", "metin", "sayac", "kapanis", "madde", "an"]);
export const PRO_METIN_ROL = Object.freeze(["baslik", "alt", "balon", "secenek", "cevap", "gelen", "giden", "cta", "not", "ust"]);
// vpux41 (Berkay 26.12: "Day traderın bir günü" → kapak/sorun/4 ipucu kalıbı = "anlaşılmıyorum"): konu biçiminin anlatı yapısı. Kullanıcının
// istediği biçim (aivideo-pro-yapi.js yapiIsaret) BAĞLAYICIDIR; yapı konu biçiminin içindeki alt kurgudur, otomatik seçilir (soru yok).
// Sıra = şema enum sırası; liste ilk (bugünkü iskelet; istek yoksa yönetmen istemin doğal anlatısını seçer, avp6).
export const PRO_YAPI = Object.freeze(["liste", "gun_akisi", "hikaye", "once_sonra", "adim", "karsilastirma", "mit_gercek", "pov", "perde_arkasi", "beklenti_gercek"]);
// girdi.yapi / opt.yapi / proje.yapi → bilinen yapı ya da null (kancaAdaySuz deseni; istem ile denetimin ortak süzgeci)
export const yapiSuz = v => (typeof v === "string" && PRO_YAPI.includes(v) ? v : null);
export const PRO_PALET = Object.freeze(["zemin", "metin", "vurgu", "ikincil"]);

export const PRO_SINIR = Object.freeze({
  SAHNE_MIN: 2, SAHNE_MAX: 24,          // kp1 profili (§2.3): VIDEO_SAHNE_MAX 24
  SURE_MIN_MS: 8000, SURE_MAX_MS: 90000, // Shorts/Reels hedefi
  SAHNE_MS_MIN: 500, SAHNE_MS_MAX: 15000,
  SURE_TOLERANS_MS: 250,                // sahne süreleri toplamı ile sure_ms farkı
  METIN_SAHNE_MAX: 16,                  // 16'lı ızgara tek sahnede 16 seçenek metni taşıyabilir
  METIN_MAX: 120, BASLIK_MAX: 80, KAPANIS_MAX: 120, YONERGE_MAX: 400, SESLENDIRME_MAX: 300, ACIKLAMA_MAX: 2200,
  ETIKET_SAY: 10, ETIKET_MAX: 40,
  KARAKTER_MAX: 16, AD_MAX: 40, ROL_MAX: 80, IFADE_MAX: 40,
  SECENEK_MAX: 16, SECENEK_ETIKET_MAX: 40,
  IKILI_SECENEK: Object.freeze([4, 6, 8, 16]), BURC_SECENEK: 12,
  BURC_SAHNE_MIN: 6,                    // vpux211 (B2.4b): kapak ile kapanış arasında en az 6 karakter/cevap sahnesi (tam 12 istenmez: matris 30 sn)
  SOHBET_MESAJ_MIN: 6, SOHBET_MESAJ_MAX: 12,
  ILK_SECENEK_MIN: 2, ILK_SECENEK_MAX: 4,  // F19-11 beta: algı resminde 2–4 okuma
  TEST_SECENEK_MIN: 2, TEST_SECENEK_MAX: 8, // F19-11 beta: mum seç (cevap sonraki videoda)
  TEST_SURE_MAX_MS: 45000,                  // F19-11 beta: test kısa (kapak + ≤1 merak/sayaç + kapanış); hedef süre istemde buna kırpılır
  KONU_MADDE_MIN: 3, KONU_MADDE_MAX: 6,     // vpux31a: konu biçiminde kapak ile kapanış arasındaki "madde" sahnesi sayısı
  KONU_KANIT_MAX: 1,                        // vpux31a: konu biçiminde en çok bir kanıt (sayac) sahnesi
  BRIF_KITLE_MAX: 60, BRIF_SORUN_MAX: 80, BRIF_ACI_MAX: 80, BRIF_VAAT_MAX: 120,  // vpux32a: brif (istemi geliştir) alanları, kod noktası
  VERI_MAX: 16384,                      // kabuğa veri olarak verilen proje JSON'u (§2.2 c, değişmez)
  // vpux39: kanca ve metin kalite kuralları (yalnız girdi.kural ≥ PRO_KURAL_SURUM olan yeni işler; şema/istem sınırları aynı kalır)
  KANCA_BASLIK_MAX: 60, KANCA_KELIME_MAX: 9,  // başlık: kod noktası ve kelime
  DEGER_MAX: 60,                        // madde ve cevap metni (D1: 65–83 kod noktalık cevaplar ekranda okunmadı)
  // konu_kopuk: istemin ≥4 harfli kelimelerinin 4 harflik kökleri + 2–4 harflik kısaltmalar (CRM, KOBİ, B2B); kök ≤ KONU_KOK_AZ ise 1 eşleşme
  // yeter, değilse KONU_KOK_ESIK (inceleme 1: 5 harflik kök Türkçe ekte "seçimi"/"seçerken", 4 harfli gövdede "kutu"/"kutulu" yanlış red verirdi)
  KONU_KOK_MAX: 12, KONU_KOK_HARF: 4, KONU_KELIME_MIN: 4, KONU_KOK_ESIK: 2, KONU_KOK_AZ: 3, KONU_KISALTMA_MIN: 2,
  // vpux41: anlatı yapıları. UST_MAX = rol "ust" (saat, Önce/Sonra, ölçüt adı); AN_SAYI = hedef süreye (sn, en yakın PRO_SURE_SN) göre kapak ile
  // kapanış arasındaki "an" sahnesi sayısı [en az, en çok]; AN_KAPSAM_DK = gün akışında ilk ile son saat arası en az (dakika)
  UST_MAX: 24,
  AN_SAYI: Object.freeze({ 15: Object.freeze([3, 4]), 30: Object.freeze([4, 6]), 45: Object.freeze([5, 7]), 60: Object.freeze([6, 8]) }),
  AN_KAPSAM_DK: 360,
  MIT_MADDE_MIN: 2, MIT_MADDE_MAX: 5,
});
// vpux39: kalite kurallarının sürümü. yonetAc yeni işin girdisine yazar (girdi.kural); isDenetle / yönetmen denetimi yalnız kural ≥ bu değer
// olan işte opt.kalite verir. Alansız ya da küçük sürümlü kayıtlı projeler eski kurallarla denetlenir (/pro/is, ücretsiz tekrar, Projeler).
// vpux41: sürüm 3 = yapı kuralları (YAPI_KURAL, yapi_istek_disi, baslik_vaat). Eşikler ayrıldı: kalite kuralları (vpux39) kural ≥ PRO_KURAL_KALITE
// olan bütün işlerde, yapı kuralları yalnız kural ≥ PRO_KURAL_YAPI olan yeni işlerde koşar (kural 2 işleri vpux39 kurallarını kaybetmez).
// video3 F3: sürüm 4 = karikatür isteği ve beklenti/gerçek sahne satırları (PRO_KURAL_BEKLENTI); kural 2–3 işinin iletileri değişmez.
export const PRO_KURAL_SURUM = 4;
export const PRO_KURAL_KALITE = 2, PRO_KURAL_YAPI = 3, PRO_KURAL_BEKLENTI = 4;
export const PRO_KALITE_KOD = Object.freeze(["kanca_giris", "kanca_yem", "baslik_uzun", "deger_uzun", "konu_kopuk"]);
// vpux41: istek uyumu kodları — başlığı gizlemez (denetimOzeti). PRO_KALITE_KOD'a bilerek eklenmedi: istemci parite testi yeni kodun istemci
// metni olmadan oraya girmesine izin vermiyor (istemci metinleri sonraki PR).
export const PRO_ISTEK_KOD = Object.freeze(["baslik_vaat"]);

// vpux32a: brif = yönetmenin istemi geliştirdiği plan (kitle, sorun, tek açı, somut vaat); ekranda görünmez. Alan sırası şemadaki sıra.
export const PRO_BRIF_ALAN = Object.freeze(["kitle", "sorun", "aci", "vaat"]);
const BRIF_MAX = Object.freeze({ kitle: PRO_SINIR.BRIF_KITLE_MAX, sorun: PRO_SINIR.BRIF_SORUN_MAX, aci: PRO_SINIR.BRIF_ACI_MAX, vaat: PRO_SINIR.BRIF_VAAT_MAX });

// vpux32b: kanca aileleri. Tablo (kalıp, uygunluk, işaretler) aivideo-pro-kanca.js'te; kimlik listesi burada, çünkü şema enum'u ve denetim
// bunu kullanır (kanca modülü bu modülü içe aktarır, tersi değil: döngü yok; test iki listeyi birebir karşılaştırır). Sıra tablo sırası.
// "oyun" yalnız seçim oyunu biçimlerinin kancasıdır (PRO_OYUN_BICIM); sunucu onu hiçbir zaman aday olarak önermez.
export const PRO_KANCA_OYUN = "oyun";
export const PRO_KANCA_ID = Object.freeze(["liste", "hata", "atliyor", "keske", "karsi_sezgi", "gizli_bedel", "kimlik", "senaryo", "once_sonra",
  "tek_degisiklik", "soru", "kontrol", "perde_arkasi", "karsilastirma", "rakam", "uyari", PRO_KANCA_OYUN]);
export const PRO_OYUN_BICIM = Object.freeze(["ikili_sec", "burc_izgara", "ilk_ne_gordun", "test"]);
export const PRO_KANCA_ADAY_MAX = 3;
// girdi.kanca_aday (ya da proIstem/proDenetle kanca) → bilinen, oyun dışı, tekrarsız en çok 3 kimlik; dizi değilse ya da süzgeçten boş çıkarsa
// null (kural yok / satır yok). istem ile denetimin ORTAK süzgeci (proIzinliSuz deseni): ikisi aynı listeyi görür.
export function kancaAdaySuz(v) {
  if (!Array.isArray(v)) return null;
  const l = [];
  for (const x of v.slice(0, 8)) if (typeof x === "string" && x !== PRO_KANCA_OYUN && PRO_KANCA_ID.includes(x) && !l.includes(x) && l.length < PRO_KANCA_ADAY_MAX) l.push(x);
  return l.length ? l : null;
}
// Projenin biçimine göre izinli kanca aileleri: seçim oyunu biçiminde yalnız "oyun", öteki biçimlerde sunucunun adayları
export const kancaIzin = (bicim, aday) => (PRO_OYUN_BICIM.includes(bicim) ? [PRO_KANCA_OYUN] : aday);

// ---- yapılandırılmış çıktı şeması (aivideo.js:106-109 yardımcılarıyla aynı biçim) ----
const S = { type: "string" }, I = { type: "integer" };
const E = list => ({ type: "string", enum: [...list] });
const O = (properties, required = Object.keys(properties)) => ({ type: "object", properties, required, additionalProperties: false });
const A = items => ({ type: "array", items });

const METIN_SEMA = O({ rol: E(PRO_METIN_ROL), metin: S });
const SAHNE_SEMA = O({
  id: S, duzen: E(PRO_DUZEN), sure_ms: I, metinler: A(METIN_SEMA), karakterler: A(S), secenekler: A(S), yonerge: S, seslendirme: S,
});
// vpux32a: brif sema'dan hemen sonra, biçim ve başlıktan ÖNCE — yapılandırılmış çıktı alanları şema sırasıyla yazılır, böylece model önce
// konuyu planlar (ucuz "önce planla" adımı, ek LLM çağrısı yok). Şemada zorunlu (her biçimde yazılır); PRO_SEMA_SURUM aynı (geriye uyumlu ek).
export const PRO_SEMA = O({
  sema: E([PRO_SEMA_SURUM]),
  brif: O(Object.fromEntries(PRO_BRIF_ALAN.map(k => [k, S]))),
  // vpux41: anlatı yapısı brif'ten hemen sonra, kanca'dan önce (yazım sırası: plan → yapı → kanca → biçim); konu dışı biçimlerde "liste"
  yapi: E(PRO_YAPI),
  // vpux32b: kanca ailesi brif'ten hemen sonra, biçimden önce (sıra = yazım sırası: önce plan, sonra açı, sonra biçim)
  kanca_tur: E(PRO_KANCA_ID),
  bicim: E(PRO_BICIM),
  dil: E(PRO_DIL),
  baslik: S,
  sure_ms: I,
  tohum: I,
  palet: O(Object.fromEntries(PRO_PALET.map(k => [k, S]))),
  karakterler: A(O({ id: S, ad: S, rol: S, ifade: S })),
  secenekler: A(O({ id: S, etiket: S, karakter: S })),
  sahneler: A(SAHNE_SEMA),
  kapanis: S,
  aciklama: S,
  etiketler: A(S),
});

// ---- deterministik kural denetimi ----
// Kimlikler sahne kodunda alan/değişken adı olarak kullanılabilir: küçük harf ASCII ve YASAK listesi dışı (büyük/küçük harf duyarsız)
const ID_RE = /^[a-z][a-z0-9_]{0,23}$/;
const YASAK_KUCUK = new Set(YASAK.map(s => s.toLowerCase()));
// Görünür metinde kod biçimi: YASAK adının hemen ardından çağrı/erişim (fetch( · document.cookie · window[ ); prose'daki "open." gibi
// cümle sonları yakalanmasın diye nokta ardından boşluksuz tanımlayıcı aranır.
const KOD_RE = new RegExp(`(?<![A-Za-z0-9_$])(?:${YASAK.join("|")})(?:\\(|\\[|\\.[A-Za-z_$])`);
const ETIKET_RE = /<\s*\/?\s*[A-Za-z!?]/;   // HTML/XML etiketi, istem etiketi yankısı (<kullanici_istemi>, </system> …)
const KACIS_RE = /`|\$\{|=>|\\u[0-9a-fA-F]{4}|\\x[0-9a-fA-F]{2}|javascript\s*:|data\s*:\s*text\/html/i;
const BAGLANTI_RE = /https?:\/\/|\bwww\.[a-z0-9-]+\.[a-z]/i;  // öğrenilen kural: sonda uygulama/mağaza bağlantısı yok
const KONTROL_RE = /[\u0000-\u0009\u000b-\u001f\u007f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;  // \n serbest; yön/ayraç hileleri yok
const IST_RE = /kullanici_istemi|kullanıcı_istemi/i;
const HEX_RE = /^#[0-9a-fA-F]{6}$/;
// F19-11: burç işareti (♈–♓, ⛎) ve emoji ekranda metin olarak yazılmaz; işaretler kp1'de vektörle çizilir (y.pro.burc).
// Yalnız burç + emoji aralıkları: Extended_Pictographic ©, ®, ™, ↔ gibi sıradan tipografik karakterleri de yakalıyordu
// (marka adı "Acme™" kullanıcı ifadesi olarak aynen korunur, F11d-7). FE0F = emoji sunum seçicisi (☺️ gibi metin varsayılanlı simgeler).
const BURC_ISARET_RE = /[\u2648-\u2653\u26ce\ufe0f\u{1F300}-\u{1FAFF}]|\p{Emoji_Presentation}/u;
// F19-11 test biçimi: kapanış çağrısı cevabın sonraki videoda olduğunu söyler
const SONRAKI_RE = /sonrak[iıİI]\s+(video|bölüm|bolum|klip)|yeni\s+videoda|devam\s+videosu|2\.\s?bölüm|ikinci\s+bölüm|next\s+(video|part|episode|clip)|part\s?(2|two)|follow-?up\s+video/i;

// vpux31a (§5-13): konu biçiminin başlığında/kapağında seçim oyunu kalıbı — katlanmış metinde (katla: Türkçe harf → ASCII, küçük harf).
// Dar desen: yıl aralıkları ("2020–2025 arasında") ve "how to choose a CRM" geçer. "bir … seç" yalnız oyun nesneleriyle (EN koluyla
// aynı liste) ve kelime sonunda ya da -in/-iniz ekiyle (emir kipi): "Bir CRM seçerken 4 hata", "Doğru bir CRM seç: 4 kriter" geçer
// (inceleme 2: araç/tedarikçi seçimi meşru B2B kancası). Doğrusal, geri izlemesiz.
const OYUN_NESNE_TR = "(?:kart|kutu|fincan|bardak|mum|kapi|zarf|sayi|numara|renk)", OYUN_NESNE_EN = "(?:card|box|number|cup|candle|door|envelope|colou?r)";
const OYUN_KALIBI_RE = new RegExp(`\\b1\\s*[–-]\\s*\\d{1,2}\\s*aras|\\bbir ${OYUN_NESNE_TR} sec(?:in|iniz)?\\b|\\b(?:pick|choose) (?:a|one) ${OYUN_NESNE_EN}\\b|\\bfrom 1 to \\d{1,2}\\b|yorumlara (?:yaz|numara)`);
export const oyunKalibi = v => typeof v === "string" && OYUN_KALIBI_RE.test(katla(v));

const cp = s => [...s].length;
const nesne = v => v !== null && typeof v === "object" && !Array.isArray(v);

// Tek metin alanı: tür, uzunluk (kod noktası), içerik güvenliği. bos=true ise "" kabul.
function metinDenetle(h, yol, v, max, bos = false) {
  if (typeof v !== "string") return h.push({ yol, kod: "tur" });
  const n = cp(v);
  if (n === 0 ? !bos : v.trim() === "" && !bos) return h.push({ yol, kod: "bos" });
  if (n > max) return h.push({ yol, kod: "uzun", max, n });
  if (KONTROL_RE.test(v)) return h.push({ yol, kod: "kontrol" });
  if (ETIKET_RE.test(v) || IST_RE.test(v)) return h.push({ yol, kod: "etiket" });
  if (KACIS_RE.test(v) || KOD_RE.test(v)) return h.push({ yol, kod: "kod" });
  if (BAGLANTI_RE.test(v)) return h.push({ yol, kod: "baglanti" });
}
// vpux213: Projeler listesinde denetim taslağının başlığı /pro/is ile aynı kuralla gider (denetimOzeti: başlık yalnız kendisi denetlenip
// geçtiyse ve kök düzey hata yoksa). Liste projeyi ayrıştırmaz: başlık SQL json_extract ile, boyut kayıtlı JSON'un bayt sayısıyla gelir.
// Kök düzey hatalardan yalnız veri_buyuk olabilir (kayıtlı proje her zaman JSON nesnesi; json_extract nesne değilse NULL verir).
// İnceleme: burç ızgarasında başlıktaki burç işareti/emoji (burc_isaret) de başlığı düşürür. proDenetle bu kuralı yalnız öteki hatalar yokken
// koşar; denetimOzeti başlığı kural koşmamış olsa da aynı koşulla gizler (burcBaslikIsaret) → liste ile /pro/is birebir aynı, ayrıştırmasız.
// bicim: kayıtlı projenin ham biçim alanı.
export function proBaslikGecer(baslik, boy, bicim) {
  if (Number(boy) > PRO_SINIR.VERI_MAX || burcBaslikIsaret(bicim, baslik)) return false;
  const h = [];
  metinDenetle(h, "baslik", baslik, PRO_SINIR.BASLIK_MAX);
  return h.length === 0;
}
// Burç ızgarası başlığında burç simgesi ya da emoji (bicimKurallari burc_isaret ile aynı düzenli ifade)
export const burcBaslikIsaret = (bicim, baslik) => bicim === "burc_izgara" && typeof baslik === "string" && BURC_ISARET_RE.test(baslik);
function idDenetle(h, yol, v) {
  if (typeof v !== "string" || !ID_RE.test(v)) return h.push({ yol, kod: "id" });
  if (YASAK_KUCUK.has(v)) return h.push({ yol, kod: "yasak_id" });
}

// ---- vpux219 (GX4.1 / G11): marka sesinin yasak kelimeleri ----
// Eşleşme katlanmış metinde (gen-prompt fold: Türkçe harf, büyük/küçük, tam genişlik, görünmez karakter; AI içerik araçlarının banMatch'i ile
// aynı katlama). Kelime başında aranır (önünde harf/rakam yok): 4+ karakterli kelimenin ardından ek gelebilir ("ucuz" → "ucuza",
// "ucuzluk"); daha kısa kelime tam kelime olmalı ("en" → "enerji" yakalanmaz). İstisna (vpux219 inceleme 4): olumsuzluk eki anlamı
// tersine çevirir — -sız/-siz/-suz/-süz (katlanmış "siz"/"suz", -sızlık dahil) ve İngilizce -less ("ücret" yasakken "ücretsiz",
// "price" yasakken "priceless" yakalanmaz; o kelime yasaksa kendisi listeye yazılır). Kelime öbeği de aynı kural. Görünür metinler
// denetlenir (sahne yazarına giden yonerge hariç). Hata yalnız yol + kod taşır; kelimenin kendisi yanıta ve onarım bloğuna girmez (onarım
// turu kullanıcı mesajındaki <marka_sesi> listesine bakar). CPU (inceleme 5): katlama karakter başına önbellekli (fold tek karakterde
// bağımsızdır: fold(s).f === karakterlerin fold(c).f birleşimi), saf ASCII metinde yalnız küçük harf; alan başına ≤30 indexOf taraması.
export const YASAK_EK_MIN = 4;
const HARF_RE = /[\p{L}\p{N}]/u;
const OLUMSUZ_EK = ["siz", "suz", "less"];
const ASCII_RE = /^[\x09\x0a\x0d\x20-\x7e]*$/;
const KAT_ON = new Map();
// vpux32b: kanca sınıflandırıcısı (aivideo-pro-kanca.js) aynı katlamayı kullanır
export function katla(s) {
  if (ASCII_RE.test(s)) return s.toLowerCase();
  let f = "";
  for (const c of s) {
    let x = KAT_ON.get(c);
    if (x === undefined) { x = fold(c).f; if (KAT_ON.size >= 4096) KAT_ON.clear(); KAT_ON.set(c, x); }
    f += x;
  }
  return f;
}
export const yasakKatla = l => (Array.isArray(l) ? l : []).map(k => (typeof k === "string" ? katla(k).replace(/\s+/g, " ").trim() : "")).filter(Boolean);
// metin içinde (katlanmış) yasak kelime var mı; kat = yasakKatla çıktısı
export function yasakVar(metin, kat) {
  if (typeof metin !== "string" || !metin || !kat.length) return false;
  const t = katla(metin).replace(/\s+/g, " ");
  for (const k of kat) {
    const tam = [...k].length < YASAK_EK_MIN;
    for (let i = t.indexOf(k); i >= 0; i = t.indexOf(k, i + 1)) {
      if (i > 0 && HARF_RE.test(t[i - 1])) continue;
      const j = i + k.length;
      if (j < t.length && HARF_RE.test(t[j]) && (tam || OLUMSUZ_EK.some(e => t.startsWith(e, j)))) continue;
      return true;
    }
  }
  return false;
}
// vpux32a: brif. Alan hiç yoksa kural yok (avp4 öncesi kayıtlı projeler: isDenetle, /pro/is, /pro/metin geri uyum). Varsa her alan metin
// güvenliğinden geçer (bağlantı, kod, etiket yankısı, kontrol, uzunluk); konu biçiminde dört alan da dolu olmalı (brif_bos), öteki biçimlerde
// boş serbest. Biçim kurallarından SONRA koşar (yasakDenetle gibi): brif görünmez, hatası biçim kurallarını gizlemesin; onarım turu ikisini
// birlikte alır (inceleme: brif_bos tek başına madde_sayisi'ni saklıyordu → ikinci denetimde taslak).
function brifDenetle(h, obj) {
  if (obj.brif === undefined) return;
  if (!nesne(obj.brif)) return h.push({ yol: "brif", kod: "tur" });
  for (const k of PRO_BRIF_ALAN) {
    const v = obj.brif[k], y = `brif.${k}`;
    if (obj.bicim === "konu" && (v === undefined || (typeof v === "string" && v.trim() === ""))) h.push({ yol: y, kod: "brif_bos" });
    else if (v !== undefined) metinDenetle(h, y, v, BRIF_MAX[k], true);
  }
}
// vpux32b: kanca ailesi. Alan hiç yoksa kural yok (avp5 öncesi kayıtlı projeler). Varsa kimlik listede olmalı (enum); aday listesi verildiyse
// (opt.kanca = girdi.kanca_aday) seçim oyunu biçiminde yalnız "oyun", öteki biçimlerde yalnız adaylardan biri (kanca_aday_disi; izin = izinli
// aileler, onarım satırına sayı/enum olarak gider). Biçim kurallarından ve brif'ten sonra koşar: onarım turu hepsini birlikte alır.
function kancaDenetle(h, obj, kanca) {
  if (obj.kanca_tur === undefined) return;
  if (typeof obj.kanca_tur !== "string" || !PRO_KANCA_ID.includes(obj.kanca_tur)) return h.push({ yol: "kanca_tur", kod: "enum" });
  const aday = kancaAdaySuz(kanca);
  if (!aday) return;
  const izin = kancaIzin(obj.bicim, aday);
  if (!izin.includes(obj.kanca_tur)) h.push({ yol: "kanca_tur", kod: "kanca_aday_disi", izin: [...izin] });
}
// vpux41: istek uyumu. Kullanıcının istediği yapı (opt.yapi = girdi.yapi; aivideo-pro-yapi.js yapiSec) varsa konu projesinin yapi'si o olmalı
// (yapi_istek_disi; beklenen onarım satırına enum olarak gider). Konu dışı biçimde kural yok (seçili sohbet vb.; Otomatik'te yapı tanınınca
// izinli liste ["konu"] olur). Biçim kurallarından, brif'ten ve kancadan sonra koşar: onarım turu hepsini birlikte alır.
function yapiDenetle(h, obj, istek) {
  const y = yapiSuz(istek);
  if (!y || obj.bicim !== "konu" || obj.yapi === y) return;
  h.push({ yol: "yapi", kod: "yapi_istek_disi", beklenen: y });
}
function yasakDenetle(h, obj, kat) {
  const bak = (yol, v) => { if (yasakVar(v, kat)) h.push({ yol, kod: "yasak_kelime" }); };
  const liste = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);
  // vpux32a: brif ekranda görünmez ama yönetmenin planıdır; sahnelere taşınmasın diye yasak kelime burada da aranır
  if (nesne(obj.brif)) for (const k of PRO_BRIF_ALAN) bak(`brif.${k}`, obj.brif[k]);
  bak("baslik", obj.baslik); bak("kapanis", obj.kapanis); bak("aciklama", obj.aciklama);
  liste(obj.etiketler, PRO_SINIR.ETIKET_SAY).forEach((e, i) => bak(`etiketler.${i}`, e));
  liste(obj.karakterler, PRO_SINIR.KARAKTER_MAX).forEach((k, i) => { if (nesne(k)) { bak(`karakterler.${i}.ad`, k.ad); bak(`karakterler.${i}.rol`, k.rol); bak(`karakterler.${i}.ifade`, k.ifade); } });
  liste(obj.secenekler, PRO_SINIR.SECENEK_MAX).forEach((x, i) => { if (nesne(x)) bak(`secenekler.${i}.etiket`, x.etiket); });
  liste(obj.sahneler, PRO_SINIR.SAHNE_MAX).forEach((sh, i) => {
    if (!nesne(sh)) return;
    bak(`sahneler.${i}.seslendirme`, sh.seslendirme);
    liste(sh.metinler, PRO_SINIR.METIN_SAHNE_MAX).forEach((m, j) => { if (nesne(m)) bak(`sahneler.${i}.metinler.${j}.metin`, m.metin); });
  });
}

// ---- vpux39: kanca ve metin kalite kuralları (deterministik; onarım turuna bağlı) ----
// Yalnız opt.kalite verildiğinde (girdi.kural ≥ PRO_KURAL_SURUM) ve yapı denetimi temizken (bicimKurallari ile aynı koşul) koşar; biçim, brif,
// kanca ve rakam kurallarından SONRA, onlarla birlikte raporlanır (onarım turu hepsini birlikte alır). /pro/metin (kullanıcının kendi metni)
// ve eski işler kural almaz. CPU: alan başına tek doğrusal tarama, katla önbelleği ortak; proje ≤ 16 KB, istem ≤ 2000 kod noktası.
//   kanca_giris: başlık ya da kapak seslendirmesi selamlama / "bu videoda" girişiyle açılıyor (katlanmış metnin başında; tırnak, tire serbest)
//   kanca_yem:   başlıkta ya da kapak metinlerinde/seslendirmesinde "garanti viral" (her biçimde) ya da etkileşim yemi (yemBul; yalnız oyun
//                dışı biçimlerde: seçim oyununun kapağı "seç, yorumlara yaz" der). Kapanış zorunlu CTA olduğu için kapanışa uygulanmaz.
//   baslik_uzun: başlık > KANCA_BASLIK_MAX kod noktası ya da > KANCA_KELIME_MAX kelime (BASLIK_MAX 80 'uzun' ayrı kalır)
//   deger_uzun:  rol "cevap" metni (her biçim) ya da konu biçiminde madde sahnesinin rol "baslik" metni (maddenin kendisi) > DEGER_MAX kod
//                noktası (METIN_MAX 120 'uzun' ayrı). Maddenin rol "alt" satırı ("tek cümle nasıl", inceleme 5) sınıra girmez.
//   konu_kopuk:  istemin kökleri (≥4 harfli, durak kelimesi dışı kelimelerin ilk 4 harfi + 2–4 harflik kısaltmalar, en çok 12) görünür metinde
//                (başlık, sahne metinleri, seslendirme, kapanış) yeterince geçmiyor: kök ≤ 3 ise 1, değilse 2 eşleşme gerekir. Kısaltma kökü
//                ("crm") plandaki aynı kelimeyle, 4 harflik kök plandaki kelimenin ilk 4 harfiyle eşleşir. Yalnız istemin dili (Türkçe harf ya da
//                TR durak kelimesi → tr, değilse en) dil parametresiyle aynıysa: TR istem + dil en işinde kökler eşleşemez. Revizede (inceleme 3)
//                revize notunun kökleri de sayılır: istemin ya da notun kökleri yeterince geçiyorsa plan konuda.
const GIRIS_RE = /^[\s"'“”‘’«»„\-–—:.,!¡?¿…*]*(?:merhabalar|merhaba|selamlar|selam|bugun (?:size|sizlere|sana|sizinle)|bu videoda|bu videomuzda|hi (?:guys|everyone|all|there)|hey (?:guys|everyone|there)|hello (?:guys|everyone|all|there)|in (?:this|today['’]?s) video|today (?:i|we)(?:['’]ll| will| are going to| am going to|['’]m going to|['’]re going to| want to))(?![\p{L}\p{N}])/u;
export const kancaGiris = v => typeof v === "string" && GIRIS_RE.test(katla(v));
const garantiVar = s => garantiSil(s) !== s.replace(/\s+/g, " ").replace(/\s+([.,;:!?])/g, "$1").trim();
// inceleme 6: seçim oyunu biçimlerinde yalnız yorum çağrısı ("seç, yorumlara yaz", "comment below") serbest; beğen/takip et/paylaş yine yem
const OYUN_YORUM_RE = /^(?:yorum(?:a|lara)? (?:yaz|yap|bırak)(?:ın)?|comment (?:below|down|if you)|(?:drop|leave) a comment)$/u;
export const kancaYem = (v, oyun) => typeof v === "string" && v !== "" && (garantiVar(v) || yemBul(v).some(x => !oyun || !OYUN_YORUM_RE.test(x)));
const KELIME_RE = /[\p{L}\p{N}]+/gu, HARF_SAYI_RE = /[\p{L}\p{N}]/u;
// kelime = boşlukla ayrılan, harf ya da rakam taşıyan parça ("1–8" bir kelime; tek başına "—" sayılmaz)
const kelimeSay = s => s.trim().split(/\s+/).filter(w => HARF_SAYI_RE.test(w)).length;
// durak kelimeleri (katlanmış, ≥ 4 harf: daha kısası zaten kök olmaz) — bağlaç/zamir ve video isteme fiilleri ("… hakkında video hazırla")
const DURAK_TR = ["icin", "gibi", "seyler", "seyleri", "seyi", "sey", "nasil", "neden", "niye", "nedir", "daha", "olan", "olarak", "kadar", "sonra",
  "once", "gore", "veya", "yada", "hakkinda", "uzerine", "ilgili", "yapmak", "yapan", "yapar", "yapin", "yapalim", "etmek", "olmak", "bunu",
  "bunlar", "sunu", "sunlar", "onlar", "onun", "bizim", "sizin", "benim", "hangi", "degil", "gerek", "lazim", "istiyorum", "isterim", "hazirla",
  "hazirlar", "hazirlayin", "olustur", "olusturun", "anlat", "anlatan", "anlatir", "anlatsin", "goster", "gosteren", "video", "videosu", "videoda",
  "videolar", "videoyu", "icerik", "icerigi", "konu", "konulu", "konusu", "kisa", "viral", "reels", "shorts", "tiktok", "instagram", "linkedin",
  "olsun", "ederek", "edecek", "eden", "icinde", "arasinda", "boyle", "soyle", "baska", "tane", "biraz", "cok", "hepsi", "herkes", "artik"];
const DURAK_EN = ["with", "from", "that", "this", "these", "those", "what", "when", "which", "where", "about", "your", "their", "them", "they",
  "have", "will", "would", "should", "could", "make", "making", "create", "video", "videos", "reel", "reels", "short", "shorts", "tiktok",
  "content", "post", "posts", "into", "than", "then", "more", "most", "some", "very", "just", "like", "also", "only", "over", "here", "there",
  "need", "want", "does", "doing", "done", "being", "been", "were", "give", "show", "tell", "explain", "explaining", "showing", "topic",
  "viral", "instagram", "linkedin", "every", "really", "things", "thing", "stuff", "people", "while", "each", "other"];
const DURAK = new Set([...DURAK_TR, ...DURAK_EN]);
// kısaltma adayı olan kısa kelimeler (büyük harfle yazılmış istemde "VE", "BU", "THE" kök sayılmasın)
const DURAK_KISA = new Set(["ve", "bir", "bu", "ile", "da", "de", "ki", "mi", "mu", "ne", "su", "o", "en", "cok", "the", "and", "for", "how", "to",
  "of", "is", "are", "my", "our", "why", "an", "a", "do", "you", "in", "on", "at", "it", "or", "vs", "ya", "ama", "her", "az"]);
// â, î, û katla'da kalır (yasak kelime eşleşmesi değişmesin); konu kökünde "zekâ" ile "zeka" aynı kelime (inceleme 7)
const SAPKA = { "â": "a", "î": "i", "û": "u" };
const konuKatla = s => katla(s).replace(/[âîû]/g, c => SAPKA[c]);
const BUYUK_RE = /\p{Lu}/gu;
// İstemin dili (vpux39, §5-15): "tr" = Türkçe harf, sık TR durak kelimesi ya da belirgin TR eki (-iyor, -ları/-leri, -ması/-mesi); değilse
// "en" = sık İngilizce durak kelimesi; ikisi de yoksa null (belirsiz → konu_kopuk koşmaz: yanlış red vermektense kural atlanır).
const TR_HARF_RE = /[çğıöşüÇĞİÖŞÜ]/;
const TR_DURAK_RE = /(?<![\p{L}\p{N}])(?:ve|bir|bu|ile|icin|gibi|nasil|neden|daha|cok|ne|mi|mu|da|de|ki|olan|hakkinda|degil|nedir)(?![\p{L}\p{N}])/iu;
const TR_EK_RE = /\p{L}{2}(?:iyor|uyor|lari|leri|larin|lerin|masi|mesi)(?![\p{L}\p{N}])/iu;
const EN_DURAK_RE = /(?<![\p{L}\p{N}])(?:the|and|for|with|how|to|of|your|my|our|why|what|is|are|a|an|that|this|from|about|should|do|does|you)(?![\p{L}\p{N}])/iu;
export const istemDili = s => (typeof s !== "string" ? null : TR_HARF_RE.test(s) || TR_DURAK_RE.test(s) || TR_EK_RE.test(s) ? "tr"
  : EN_DURAK_RE.test(s) ? "en" : null);
// İstemin kökleri (katlanmış, tekrarsız, sıra korunur, en çok KONU_KOK_MAX): ≥4 harfli kelimenin ilk 4 harfi; 2–4 harflik, en az iki büyük
// harfli kelime (CRM, KOBİ, İK, SaaS, B2B) kısaltmadır, olduğu gibi kök olur. Kelimeler özgün metinden ayrılır (büyük harf kısaltmayı söyler).
export function konuKokleri(istem) {
  if (typeof istem !== "string" || !istem) return [];
  const l = [];
  for (const m of istem.slice(0, 4000).matchAll(KELIME_RE)) {
    const o = m[0], w = konuKatla(o);
    if (/^\d+$/.test(w) || DURAK.has(w)) continue;
    let k = null;
    if (w.length >= PRO_SINIR.KONU_KELIME_MIN) k = w.slice(0, PRO_SINIR.KONU_KOK_HARF);
    else if (w.length >= PRO_SINIR.KONU_KISALTMA_MIN && !DURAK_KISA.has(w) && (o.match(BUYUK_RE) || []).length >= 2) k = w;
    if (k && !l.includes(k)) { l.push(k); if (l.length >= PRO_SINIR.KONU_KOK_MAX) break; }
  }
  return l;
}
// görünür metinlerde kaç kök geçiyor: ≥4 harfli kelimenin ilk 4 harfi, daha kısa kelimenin kendisi (kısaltma kökü "crm" yalnız "CRM" ile)
export function konuKokEslesen(kokler, metinler) {
  const on = new Set();
  for (const v of metinler) {
    if (typeof v !== "string" || !v) continue;
    for (const m of konuKatla(v).matchAll(KELIME_RE)) on.add(m[0].slice(0, PRO_SINIR.KONU_KOK_HARF));
  }
  return kokler.filter(k => on.has(k)).length;
}
export const konuEsik = n => (n <= PRO_SINIR.KONU_KOK_AZ ? 1 : Math.min(PRO_SINIR.KONU_KOK_ESIK, n));
function kaliteDenetle(h, obj, sahneler, kalite, dil) {
  const ilk = sahneler[0], oyun = PRO_OYUN_BICIM.includes(obj.bicim), son = sahneler.length - 1;
  // kanca yüzeyi: başlık + kapak (sahneler[0]) metinleri ve seslendirmesi
  if (kancaGiris(obj.baslik)) h.push({ yol: "baslik", kod: "kanca_giris" });
  if (kancaGiris(ilk.seslendirme)) h.push({ yol: "sahneler.0.seslendirme", kod: "kanca_giris" });
  if (kancaYem(obj.baslik, oyun)) h.push({ yol: "baslik", kod: "kanca_yem" });
  ilk.metinler.forEach((m, j) => { if (kancaYem(m.metin, oyun)) h.push({ yol: `sahneler.0.metinler.${j}.metin`, kod: "kanca_yem" }); });
  if (kancaYem(ilk.seslendirme, oyun)) h.push({ yol: "sahneler.0.seslendirme", kod: "kanca_yem" });
  // inceleme 8: birim onarım satırında görünür ("en çok: 9; bulunan: 11; birim: kelime"), model karakter mi kelime mi bilir
  const bn = cp(obj.baslik), bk = kelimeSay(obj.baslik);
  if (bn > PRO_SINIR.KANCA_BASLIK_MAX) h.push({ yol: "baslik", kod: "baslik_uzun", max: PRO_SINIR.KANCA_BASLIK_MAX, n: bn, birim: "karakter" });
  else if (bk > PRO_SINIR.KANCA_KELIME_MAX) h.push({ yol: "baslik", kod: "baslik_uzun", max: PRO_SINIR.KANCA_KELIME_MAX, n: bk, birim: "kelime" });
  sahneler.forEach((sh, i) => {
    // vpux41: anlatı yapılarının an sahnesinin başlığı da değer metnidir (aynı sınır; ayrıntı rol "alt" satırında)
    const madde = obj.bicim === "konu" && (sh.duzen === "madde" || sh.duzen === "an") && i > 0 && i < son;
    sh.metinler.forEach((m, j) => {
      if (m.rol !== "cevap" && !(madde && m.rol === "baslik")) return;
      const n = cp(m.metin);
      if (n > PRO_SINIR.DEGER_MAX) h.push({ yol: `sahneler.${i}.metinler.${j}.metin`, kod: "deger_uzun", max: PRO_SINIR.DEGER_MAX, n });
    });
  });
  if (dil && istemDili(kalite.istem) === dil) {
    const kok = konuKokleri(kalite.istem);
    if (kok.length) {
      const gor = [obj.baslik, obj.kapanis];
      sahneler.forEach(sh => { gor.push(sh.seslendirme); sh.metinler.forEach(m => gor.push(m.metin)); });
      const n = konuKokEslesen(kok, gor), esik = konuEsik(kok.length);
      // inceleme 3: revize notu konuyu bilerek kaydırabilir ("fiyatlandırmaya odaklan"); notun kökleri de yeterince geçiyorsa plan konuda
      const notKok = n < esik && typeof kalite.not === "string" && kalite.not ? konuKokleri(kalite.not) : [];
      if (n < esik && !(notKok.length && konuKokEslesen(notKok, gor) >= konuEsik(notKok.length))) h.push({ yol: "", kod: "konu_kopuk", min: esik, n });
    }
  }
  // vpux41 (uygulama kararı): yalnız yapı tanınmış işte (kalite.yapi). Yapısız istemde konu kayması konu_kopuk'ta; tek başlıktaki kök eşleşmesi Türkçe
  // ekte kırılgan ("bulur" / "bulmanın") ve ikinci ret videosuz denetim taslağı demek. Kapsam D6 ölçümüyle genişletilebilir.
  // İnceleme (doğruluk Y1): yalnız kapsamı bir zaman ya da dönüşüm aralığı olan anlatı yapılarında (YAPI_VAAT anahtarları: gun_akisi, once_sonra, pov,
  // perde_arkasi). Liste, adım, karşılaştırma, mit ve hikâyede kapak tasarım gereği kancadır ("Pazartesi 09:00. Pipeline hâlâ boş.") ve istemin
  // köklerini tekrarlamaz; bu yapılarda konu kayması konu_kopuk ile korunur.
  if (kalite.vaat && obj.bicim === "konu" && yapiSuz(kalite.yapi) && YAPI_VAAT[kalite.yapi]) baslikVaat(h, obj, ilk, kalite, dil);
}
// ---- vpux41: başlık sadakati (baslik_vaat; yalnız kalite.vaat = kural ≥ PRO_KURAL_YAPI, yalnız konu biçimi, yalnız YAPI_VAAT yapıları) ----
// Başlık ve kapak (sahneler[0] rol baslik + alt) isteğin çekirdeğini ve vaadini taşımalı: kanca açılış olabilir, kapsamı daraltmaz ("Day traderın
// bir günü" → "Seans açılmadan bir dakika önce: day trader masası" kalır). İki yüzey ayrı denetlenir. Kök kuralı (konuKokleri, konu_kopuk ile
// aynı kökler) yalnız istem kısaysa (≤ 15 kelime; istemKisaMi ile eş) ve istemin dili dil parametresiyle aynıysa uygulanır. Eşik: kök ≤ 2 → hepsi,
// ≤ 5 → 2, değilse 3. Yüzey geçer ⇔ eşik kadar kök geçer ya da yapının vaat deseni (YAPI_VAAT; katlanmış metinde) + en az 1 kök. Kök kuralı
// uygulanmıyorsa yüzey geçer ⇔ yapının vaat deseni tutuyorsa. Revize notunun kökleri yeterince geçiyorsa yüzey geçer (konu_kopuk
// inceleme 3 ile aynı). CPU: iki kısa dizgide kök ve tek düzenli ifade taraması.
// İnceleme (sadakat O1, doğruluk D3): gün akışında "rutin/routine" yalnız istem rutin diyorsa vaat sayılır ("seans öncesi rutini" günü daraltır);
// istemde geçmeyen dilim kelimesi (öncesi, sonrası, dakika, ilk saat, açılmadan, before, minute) gün akışı BAŞLIĞINI her durumda düşürür (Projeler'deki
// ad; kapakta kanca açılışı olabilir, kapak yüzeyi alt satırla birlikte vaadi taşıyorsa geçer). POV'da tek
// "i" yalnız kesme işaretsiz ("CRM'i" değil); öncesi-sonrası iki ucu birlikte ister ("sonra" tek başına yaygın kelime).
export const YAPI_VAAT = Object.freeze({
  gun_akisi: /\bgun(?:u|um|un|unu|unun)?\b|\bsabahtan\b|\baksama\b|\b24 saat|\bday\b(?! ?traders?\b)|\bdaily\b|\bmorning to\b/,
  once_sonra: /\bonce(?:si)?\b[^]{0,80}?\bsonra(?:si)?\b|\bsonra(?:si)?\b[^]{0,80}?\bonce(?:si)?\b|\bbefore\b[^]{0,80}?\bafter\b|\bafter\b[^]{0,80}?\bbefore\b/,
  pov: /\bpov\b|\bben\b|\bgoz(?:un|um|umuz)den\b|(?<!')\bi\b/,
  beklenti_gercek: /\bbeklen(?:ti|en)|\bne (?:bekl|um)\w+[^]{0,60}?\bne\b|\bhayal\b[^]{0,60}?\b(?:gelen|gerce[kg])|\bexpect|\breality\b/,
  perde_arkasi: /\bperde\b|\brutin|\bmutfa|\bbehind\b|\broutines?\b|\bsabah|\bhafta/,
});
const RUTIN_VAAT = /\brutin|\broutines?\b/;
const GUN_DILIM_RE = /\b(?:oncesi|sonrasi|dakika|ilk saat|acilmadan|before|minutes?)\b/g;
export const ISTEM_KISA_KELIME_SEMA = 15;   // aivideo-pro-istem.js ISTEM_KISA_KELIME ile eş (test; döngü olmasın diye burada)
const kisaMi = s => { const t = typeof s === "string" ? s.trim() : ""; return t !== "" && t.split(/\s+/).length <= ISTEM_KISA_KELIME_SEMA; };
export const vaatEsik = n => (n <= 2 ? n : n <= 5 ? 2 : 3);
function baslikVaat(h, obj, ilk, kalite, dil) {
  const y = yapiSuz(kalite.yapi), vd = y ? YAPI_VAAT[y] || null : null;
  if (!vd) return;
  const istemK = typeof kalite.istem === "string" ? konuKatla(kalite.istem.slice(0, 4000)) : "";
  const gun = y === "gun_akisi", rutinIstem = gun && RUTIN_VAAT.test(istemK);
  const kokUyg = !!dil && typeof kalite.istem === "string" && istemDili(kalite.istem) === dil && kisaMi(kalite.istem);
  const kok = kokUyg ? konuKokleri(kalite.istem) : [];
  const notKok = kokUyg && typeof kalite.not === "string" && kalite.not ? konuKokleri(kalite.not) : [];
  const dilimli = m => { for (const x of m.matchAll(GUN_DILIM_RE)) if (!istemK.includes(x[0])) return true; return false; };
  const gecer = (metin, baslik) => {
    const mk = konuKatla(metin);
    if (baslik && gun && dilimli(mk)) return false;
    const vaat = vd.test(mk) || (rutinIstem && RUTIN_VAAT.test(mk));
    if (!kokUyg) return vaat;
    const n = konuKokEslesen(kok, [metin]);
    if (n >= vaatEsik(kok.length) || (vaat && n >= 1)) return true;
    return notKok.length > 0 && konuKokEslesen(notKok, [metin]) >= vaatEsik(notKok.length);
  };
  if (!gecer(obj.baslik, true)) h.push({ yol: "baslik", kod: "baslik_vaat" });
  const kapak = ilk.metinler.filter(m => m.rol === "baslik" || m.rol === "alt").map(m => m.metin).join(" ");
  if (kapak && !gecer(kapak, false)) h.push({ yol: "sahneler.0", kod: "baslik_vaat" });
}

// obj: modelin çıktısı (JSON.parse sonrası). opt.bicim: kullanıcının seçtiği biçim ("oto"/yok = model seçer). opt.izinli (vpux25): "oto"da
// modelin seçebileceği biçimler (proOtoIzinli); proje biçimi listede değilse bicim_izinsiz. Verilmezse biçim kısıtı yok (eski çağrılar).
// Liste proIstem ile aynı süzgeçten geçer (proIzinliSuz; boş/geçersiz → güvenli varsayılan, opt.sure_sn ile süzülür).
// opt.yasak (vpux219): marka sesinin yasak kelimeleri; yönetmen çıktısında görünür metinde (vpux32a: ve brif'te) geçerse yasak_kelime (biçim
// kurallarından sonra, onlarla birlikte raporlanır). Verilmezse ya da boşsa kural yok (metin düzeltme ve eski çağrılar).
// opt.kanca (vpux32b): sunucunun bu iş için seçtiği kanca adayları (girdi.kanca_aday); proje kanca_tur'u bunların dışındaysa kanca_aday_disi.
// Verilmezse yalnız kimlik (enum) denetlenir.
// opt.rakam (vpux32c, Berkay 25.12 D1): { istem, not?, olgular?, sure_sn? } — konu biçiminde başlık, sahne metinleri ve kapanıştaki oran/rakam
// istemde, revize notunda, araştırma olgularında ya da yapısal sayılarda (1…madde sayısı, süre) olmalı; değilse uydurma_oran / uydurma_rakam
// (aivideo-pro-olgu.js). Verilmezse kural yok (metin düzeltme: kullanıcının kendi metni; eski çağrılar).
// opt.yapi (vpux41): kullanıcının istediği anlatı yapısı (girdi.yapi, kural ≥ PRO_KURAL_YAPI); konu projesinin yapi'si başkaysa yapi_istek_disi.
// Verilmezse yalnız projenin kendi yapi'sinin iskelet kuralı (YAPI_KURAL) koşar.
// Dönüş { ok, hatalar: [{yol, kod, …}] }. Hiç fırlatmaz; ilk 40 hatadan sonra durur (çıktı boyu sınırlı kalsın).
export function proDenetle(obj, opt = {}) {
  const h = [];
  const sonuc = () => ({ ok: h.length === 0, hatalar: h.slice(0, 40) });
  if (!nesne(obj)) { h.push({ yol: "", kod: "tur" }); return sonuc(); }
  let boy;
  try { boy = utf8Boy(JSON.stringify(obj)); } catch { h.push({ yol: "", kod: "json" }); return sonuc(); }
  if (boy > PRO_SINIR.VERI_MAX) { h.push({ yol: "", kod: "veri_buyuk", max: PRO_SINIR.VERI_MAX, n: boy }); return sonuc(); }

  if (obj.sema !== PRO_SEMA_SURUM) h.push({ yol: "sema", kod: "surum" });
  if (!PRO_BICIM.includes(obj.bicim)) h.push({ yol: "bicim", kod: "enum" });
  else if (opt.bicim && opt.bicim !== "oto" && opt.bicim !== obj.bicim) h.push({ yol: "bicim", kod: "secilen_degil", beklenen: opt.bicim });
  else if ((!opt.bicim || opt.bicim === "oto") && Array.isArray(opt.izinli)) {
    const izin = proIzinliSuz(opt.izinli, opt.sure_sn);
    if (!izin.includes(obj.bicim)) h.push({ yol: "bicim", kod: "bicim_izinsiz", izin });
  }
  if (!PRO_DIL.includes(obj.dil)) h.push({ yol: "dil", kod: "enum" });
  else if (opt.dil && opt.dil !== obj.dil) h.push({ yol: "dil", kod: "secilen_degil", beklenen: opt.dil });
  // vpux41: yapı alanı hiç yoksa kural yok (avp6 öncesi kayıtlı projeler: /pro/is, ücretsiz tekrar, metin düzeltme); varsa enum
  if (obj.yapi !== undefined && !PRO_YAPI.includes(obj.yapi)) h.push({ yol: "yapi", kod: "enum" });
  metinDenetle(h, "baslik", obj.baslik, PRO_SINIR.BASLIK_MAX);
  metinDenetle(h, "kapanis", obj.kapanis, PRO_SINIR.KAPANIS_MAX);
  metinDenetle(h, "aciklama", obj.aciklama, PRO_SINIR.ACIKLAMA_MAX, true);
  if (!Number.isInteger(obj.tohum) || obj.tohum < 0 || obj.tohum > 0xffffffff) h.push({ yol: "tohum", kod: "aralik" });

  if (!nesne(obj.palet)) h.push({ yol: "palet", kod: "tur" });
  else for (const k of PRO_PALET) if (typeof obj.palet[k] !== "string" || !HEX_RE.test(obj.palet[k])) h.push({ yol: `palet.${k}`, kod: "renk" });

  if (!Array.isArray(obj.etiketler)) h.push({ yol: "etiketler", kod: "tur" });
  else {
    if (obj.etiketler.length > PRO_SINIR.ETIKET_SAY) h.push({ yol: "etiketler", kod: "cok", max: PRO_SINIR.ETIKET_SAY });
    obj.etiketler.slice(0, PRO_SINIR.ETIKET_SAY).forEach((e, i) => metinDenetle(h, `etiketler.${i}`, e, PRO_SINIR.ETIKET_MAX));
  }

  // karakterler
  const kar = new Set();
  if (!Array.isArray(obj.karakterler)) h.push({ yol: "karakterler", kod: "tur" });
  else {
    if (obj.karakterler.length > PRO_SINIR.KARAKTER_MAX) h.push({ yol: "karakterler", kod: "cok", max: PRO_SINIR.KARAKTER_MAX });
    obj.karakterler.slice(0, PRO_SINIR.KARAKTER_MAX).forEach((k, i) => {
      const y = `karakterler.${i}`;
      if (!nesne(k)) return h.push({ yol: y, kod: "tur" });
      idDenetle(h, `${y}.id`, k.id);
      if (kar.has(k.id)) h.push({ yol: `${y}.id`, kod: "tekrar" });
      kar.add(k.id);
      metinDenetle(h, `${y}.ad`, k.ad, PRO_SINIR.AD_MAX);
      metinDenetle(h, `${y}.rol`, k.rol, PRO_SINIR.ROL_MAX, true);
      metinDenetle(h, `${y}.ifade`, k.ifade, PRO_SINIR.IFADE_MAX, true);
    });
  }

  // seçenekler (ızgara biçimleri)
  const sec = new Set();
  if (!Array.isArray(obj.secenekler)) h.push({ yol: "secenekler", kod: "tur" });
  else {
    if (obj.secenekler.length > PRO_SINIR.SECENEK_MAX) h.push({ yol: "secenekler", kod: "cok", max: PRO_SINIR.SECENEK_MAX });
    obj.secenekler.slice(0, PRO_SINIR.SECENEK_MAX).forEach((s, i) => {
      const y = `secenekler.${i}`;
      if (!nesne(s)) return h.push({ yol: y, kod: "tur" });
      idDenetle(h, `${y}.id`, s.id);
      if (sec.has(s.id)) h.push({ yol: `${y}.id`, kod: "tekrar" });
      sec.add(s.id);
      metinDenetle(h, `${y}.etiket`, s.etiket, PRO_SINIR.SECENEK_ETIKET_MAX);
      if (s.karakter !== "" && !kar.has(s.karakter)) h.push({ yol: `${y}.karakter`, kod: "bilinmeyen" });
    });
  }

  // sahneler + zaman
  const sahneler = Array.isArray(obj.sahneler) ? obj.sahneler : null;
  if (!sahneler) h.push({ yol: "sahneler", kod: "tur" });
  else if (sahneler.length < PRO_SINIR.SAHNE_MIN || sahneler.length > PRO_SINIR.SAHNE_MAX)
    h.push({ yol: "sahneler", kod: "sahne_sayisi", min: PRO_SINIR.SAHNE_MIN, max: PRO_SINIR.SAHNE_MAX, n: sahneler.length });
  let toplam = 0, mesaj = 0, sohbetSahne = 0;
  const sid = new Set();
  if (sahneler && sahneler.length <= PRO_SINIR.SAHNE_MAX) sahneler.forEach((s, i) => {
    const y = `sahneler.${i}`;
    if (!nesne(s)) return h.push({ yol: y, kod: "tur" });
    idDenetle(h, `${y}.id`, s.id);
    if (sid.has(s.id)) h.push({ yol: `${y}.id`, kod: "tekrar" });
    sid.add(s.id);
    if (!PRO_DUZEN.includes(s.duzen)) h.push({ yol: `${y}.duzen`, kod: "enum" });
    if (!Number.isInteger(s.sure_ms) || s.sure_ms < PRO_SINIR.SAHNE_MS_MIN || s.sure_ms > PRO_SINIR.SAHNE_MS_MAX)
      h.push({ yol: `${y}.sure_ms`, kod: "aralik", min: PRO_SINIR.SAHNE_MS_MIN, max: PRO_SINIR.SAHNE_MS_MAX });
    else toplam += s.sure_ms;
    metinDenetle(h, `${y}.yonerge`, s.yonerge, PRO_SINIR.YONERGE_MAX, true);
    metinDenetle(h, `${y}.seslendirme`, s.seslendirme, PRO_SINIR.SESLENDIRME_MAX, true);
    if (s.duzen === "sohbet") sohbetSahne++;
    if (!Array.isArray(s.metinler)) h.push({ yol: `${y}.metinler`, kod: "tur" });
    else {
      if (s.metinler.length > PRO_SINIR.METIN_SAHNE_MAX) h.push({ yol: `${y}.metinler`, kod: "cok", max: PRO_SINIR.METIN_SAHNE_MAX });
      s.metinler.slice(0, PRO_SINIR.METIN_SAHNE_MAX).forEach((m, j) => {
        const ym = `${y}.metinler.${j}`;
        if (!nesne(m)) return h.push({ yol: ym, kod: "tur" });
        if (!PRO_METIN_ROL.includes(m.rol)) h.push({ yol: `${ym}.rol`, kod: "enum" });
        if (m.rol === "gelen" || m.rol === "giden") mesaj++;
        metinDenetle(h, `${ym}.metin`, m.metin, m.rol === "ust" ? PRO_SINIR.UST_MAX : PRO_SINIR.METIN_MAX);
      });
    }
    for (const [alan, kume] of [["karakterler", kar], ["secenekler", sec]]) {
      if (!Array.isArray(s[alan])) { h.push({ yol: `${y}.${alan}`, kod: "tur" }); continue; }
      if (s[alan].length > PRO_SINIR.SECENEK_MAX) { h.push({ yol: `${y}.${alan}`, kod: "cok", max: PRO_SINIR.SECENEK_MAX }); continue; }
      s[alan].forEach((r, j) => { if (!kume.has(r)) h.push({ yol: `${y}.${alan}.${j}`, kod: "bilinmeyen" }); });
    }
  });
  if (!Number.isInteger(obj.sure_ms) || obj.sure_ms < PRO_SINIR.SURE_MIN_MS || obj.sure_ms > PRO_SINIR.SURE_MAX_MS)
    h.push({ yol: "sure_ms", kod: "aralik", min: PRO_SINIR.SURE_MIN_MS, max: PRO_SINIR.SURE_MAX_MS });
  else if (sahneler && Math.abs(toplam - obj.sure_ms) > PRO_SINIR.SURE_TOLERANS_MS) h.push({ yol: "sure_ms", kod: "toplam", n: toplam });

  // biçim kuralları (Fallansana'dan öğrenilenler: F18-FALLANSANA-NOT.md)
  const temiz = !!(sahneler && sahneler.length && h.length === 0);
  if (temiz) bicimKurallari(h, obj, sahneler, { mesaj, sohbetSahne });
  brifDenetle(h, obj);
  kancaDenetle(h, obj, opt.kanca);
  yapiDenetle(h, obj, opt.yapi);
  rakamDenetle(h, obj, opt.rakam);
  const kat = yasakKatla(opt.yasak);
  if (kat.length) yasakDenetle(h, obj, kat);
  // vpux39: yapı temizken (metinler dizgi, sahneler nesne) kalite kuralları; yalnız yeni işte (opt.kalite)
  if (temiz && nesne(opt.kalite)) kaliteDenetle(h, obj, sahneler, opt.kalite, PRO_DIL.includes(opt.dil) ? opt.dil : null);
  return sonuc();
}

// Her seçenek kapak dışı ve kapanış dışı bir sahnede (id'si o sahnenin secenekler alanında) rol "cevap" metniyle açılır: kapanışa sıkıştırılan
// cevaplar CTA ile aynı karede kalır (cevap kendi sahnesinde açılmaz). İlk ne gördün (F19-11) ve İkili seç (vpux211, B2.4a) ortak.
function cevapDenetle(h, obj, sahneler) {
  obj.secenekler.forEach((s, i) => {
    if (!sahneler.some((sh, j) => j > 0 && j < sahneler.length - 1 && sh.secenekler.includes(s.id) && sh.metinler.some(m => m.rol === "cevap")))
      h.push({ yol: `secenekler.${i}`, kod: "cevap_yok" });
  });
}

// ---- vpux41: anlatı yapılarının iskelet kuralları (konu biçimi) ----
// duzen: değer sahnesinin düzeni (kapak ile kapanış arasında sayılır; yanlış düzendeki sahne sayıya girmez → sayı hatası → onarım turu).
// say: madde sayısı [en az, en çok]; an yapılarında sayı hedef süreden (anSayisi), once_sonra'da alt sınır min. rol: her değer sahnesinde
// rol "baslik"tan başka zorunlu roller (yapi_rol). karakter: an sahnelerinin karakter taşıma oranı (0,5 = en az yarısı; 1 = her biri, bir eksik
// tolere). saat: gün akışında rol "ust" SS:DD, artan (gece yarısında tek sarma serbest), ilk–son ≥ AN_KAPSAM_DK. sayac: en çok kanıt sahnesi
// (0 → yapi_sayac; değilse kanit_cok). Sabit tablo; denetim O(sahne × metin).
const MADDE_SAY = Object.freeze([PRO_SINIR.KONU_MADDE_MIN, PRO_SINIR.KONU_MADDE_MAX]);
const K = o => Object.freeze({ rol: Object.freeze([]), karakter: 0, saat: false, ...o });
export const YAPI_KURAL = Object.freeze({
  liste: K({ duzen: "madde", say: MADDE_SAY, sayac: PRO_SINIR.KONU_KANIT_MAX }),
  adim: K({ duzen: "madde", say: MADDE_SAY, sayac: PRO_SINIR.KONU_KANIT_MAX }),
  karsilastirma: K({ duzen: "madde", say: MADDE_SAY, rol: Object.freeze(["ust"]), sayac: PRO_SINIR.KONU_KANIT_MAX }),
  mit_gercek: K({ duzen: "madde", say: Object.freeze([PRO_SINIR.MIT_MADDE_MIN, PRO_SINIR.MIT_MADDE_MAX]), rol: Object.freeze(["alt"]), sayac: PRO_SINIR.KONU_KANIT_MAX }),
  gun_akisi: K({ duzen: "an", rol: Object.freeze(["ust"]), karakter: 0.5, saat: true, sayac: 0 }),
  perde_arkasi: K({ duzen: "an", rol: Object.freeze(["ust"]), karakter: 0.5, sayac: PRO_SINIR.KONU_KANIT_MAX }),
  hikaye: K({ duzen: "an", karakter: 0.5, sayac: PRO_SINIR.KONU_KANIT_MAX }),
  once_sonra: K({ duzen: "an", min: 2, rol: Object.freeze(["ust"]), sayac: PRO_SINIR.KONU_KANIT_MAX, etiket: true }),
  pov: K({ duzen: "an", karakter: 1, sayac: 0 }),
  // video3 F3: 2–3 çift (tek sahnede iki "ust" ya da art arda iki sahne), ardından dönüm ve çözüm; iki tarafta aynı karakter (ciftDenetle)
  beklenti_gercek: K({ duzen: "an", min: 3, karakter: 1, sayac: PRO_SINIR.KONU_KANIT_MAX, cift: true }),
});
// hedef süre (ms) → [en az, en çok] an sahnesi: round(sn)'ye en yakın PRO_SURE_SN (eşitlikte kısa olan)
export function anSayisi(sure_ms) {
  const sn = Math.round((Number(sure_ms) || 0) / 1000);
  return PRO_SINIR.AN_SAYI[PRO_SURE_SN.reduce((en, s) => (Math.abs(s - sn) < Math.abs(en - sn) ? s : en))];
}
// "06:45" → 405 dakika; SS:DD dışı (09.30, "Sabah", 25:00) → null. Tek ve iki basamaklı saat (7:05) kabul.
// İnceleme (sadakat D2): İngilizce 12 saat biçimi de kabul ("6:45 AM" → 405, "6:30 pm" → 1110, "12:15 AM" → 15); gereksiz onarım turu açılmaz.
const SAAT_DD_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;
const SAAT_AMPM_RE = /^(0?[1-9]|1[0-2]):([0-5]\d) ?([ap])\.? ?m\.?$/i;
export const saatDk = v => {
  if (typeof v !== "string") return null;
  const t = v.trim(), m = SAAT_DD_RE.exec(t);
  if (m) return Number(m[1]) * 60 + Number(m[2]);
  const a = SAAT_AMPM_RE.exec(t);
  return a ? (Number(a[1]) % 12 + (a[3].toLowerCase() === "p" ? 12 : 0)) * 60 + Number(a[2]) : null;
};
// İnceleme (sadakat D3): öncesi-sonrası an sahnelerinin rol "ust" etiketi Önce/Before ya da Sonra/After ile başlar; en az birer tane, önceler sonralardan
// önce (an_once_sonra). Katlanmış metinde baş eşleşmesi; sabit maliyet.
const ONCE_RE = /^(?:once|before)\b/, SONRA_RE = /^(?:sonra|after)\b/;
// gece yarısı sarması yalnız geç saatten (≥ 18:00) erken saate (< 06:00): 12:00 → 09:30 sarma değil, sıra hatasıdır
const SARMA_ONCE = 18 * 60, SARMA_SONRA = 6 * 60;
// video3 F3: beklenti/gerçek çiftleri. Taraf rol "ust" etiketinden okunur (katlanmış; "/" iki etiketi ayırır). Açık söz (beklenti, hayal, gerçek,
// gelen) önce; yoksa zayıf söz ("Sipariş", "Umduğun", "Bulduğun", "Ordered", "Got"). Çift: iki etiket tek sahnede ya da Beklenti sahnesinin hemen
// ardından Gerçek sahnesi. En az iki çift kapandıktan sonra eşi olmayan etiket ("Gerçek çözüm", "Beklentiyi baştan yaz") çift değil, dönüm ya da
// çözümdür. Son çiftten sonra an: kısa videoda (≤ 20 sn) en az 1 (dönüm ve çözüm birlikte), uzunda 2. Tek kod an_beklenti; neden sabit kümeden
// (cift | sira | cozum | kisi). O(sahne × metin).
export const CIFT_SAYI = Object.freeze([2, 3]);
const BEKLENTI_RE = /\b(?:beklen|hayal|expect|imagin)/, GERCEK_RE = /\b(?:gerce[kg]|gelen\b|realit|actual)/;
const BEKLENTI_ZAYIF_RE = /\b(?:bekledi|siparis|umdu|umul|order|dream|reklamda|fotografta)/, GERCEK_ZAYIF_RE = /\b(?:buldu|bulun|aldigi|got\b|gets?\b|received)/;
export const ciftTaraf = sh => {
  let b = false, g = false;
  for (const m of sh.metinler) if (m.rol === "ust") for (const p of katla(m.metin).split(/[/|]/)) {
    const gb = BEKLENTI_RE.test(p), gg = GERCEK_RE.test(p);
    if (gb || gg) { b ||= gb; g ||= gg; } else { b ||= BEKLENTI_ZAYIF_RE.test(p); g ||= GERCEK_ZAYIF_RE.test(p); }
  }
  return b && g ? "iki" : b ? "beklenti" : g ? "gercek" : "";
};
// Çift sayımının tek yeri: denetim ve sahne yazarının iletisi aynı sonucu okur. Girdi kapak ile kapanış arasındaki sahneler;
// an[i] = { taraf: iki | beklenti | gercek | "" (dönüm/çözüm ya da an dışı), no: kaçıncı çift }.
export function ciftAkisi(sahneler) {
  const an = [], tr = sahneler.map(sh => sh.duzen === "an" ? ciftTaraf(sh) : "");
  let cift = 0, acik = false, sira = true, son = 0;
  sahneler.forEach((sh, i) => {
    let t = tr[i];
    if (!acik && cift >= CIFT_SAYI[0] && (t === "gercek" || (t === "beklenti" && tr[i + 1] !== "gercek"))) t = "";
    if (acik && t !== "gercek") sira = false;
    if (t === "gercek" && !acik) sira = false;
    if (!t && sh.duzen === "an") son++;
    if (t === "iki" || (t === "gercek" && acik)) { cift++; son = 0; }
    acik = t === "beklenti" || (acik && sh.duzen !== "an");
    an.push({ taraf: t, no: t === "beklenti" ? cift + 1 : cift });
  });
  return { an, cift, son, sira: sira && !acik };
}
function ciftDenetle(h, obj, sahneler) {
  const hata = neden => h.push({ yol: "sahneler", kod: "an_beklenti", neden });
  const ic = sahneler.slice(1, -1), { an, cift, son, sira } = ciftAkisi(ic);
  let ortak = null;
  ic.forEach((sh, i) => { if (an[i].taraf) ortak = ortak === null ? sh.karakterler.slice() : ortak.filter(x => sh.karakterler.includes(x)); });
  if (!sira) hata("sira");
  else if (cift < CIFT_SAYI[0] || cift > CIFT_SAYI[1]) hata("cift");
  else if (son < (Number(obj.sure_ms) <= 20000 ? 1 : 2)) hata("cozum");
  if (ortak && !ortak.length) hata("kisi");
}
function yapiKurallari(h, obj, sahneler, k) {
  const son = sahneler.length - 1;
  let deger = 0, kanit = 0, kar = 0, sonOnce = -1, ilkSonra = -1;
  const saat = [];
  sahneler.forEach((sh, i) => {
    if (sh.duzen === "sayac") kanit++;
    if (sh.duzen !== k.duzen || i === 0 || i === son) return;
    deger++;
    const rolMetin = r => sh.metinler.find(m => m.rol === r && m.metin.trim());
    if (!rolMetin("baslik")) h.push(k.duzen === "madde" ? { yol: `sahneler.${i}`, kod: "madde_baslik" } : { yol: `sahneler.${i}`, kod: "yapi_rol", beklenen: "baslik" });
    for (const r of k.rol) if (!rolMetin(r)) h.push({ yol: `sahneler.${i}`, kod: "yapi_rol", beklenen: r });
    if (sh.karakterler.length) kar++;
    if (k.etiket) {
      const u = katla(rolMetin("ust")?.metin.trim() || "");
      if (ONCE_RE.test(u)) sonOnce = i;
      else if (SONRA_RE.test(u) && ilkSonra < 0) ilkSonra = i;
    }
    if (k.saat) {
      const dk = saatDk(rolMetin("ust")?.metin);
      if (dk === null) h.push({ yol: `sahneler.${i}`, kod: "an_saat" });
      saat.push(dk);
    }
  });
  if (k.duzen === "madde") {
    if (deger < k.say[0] || deger > k.say[1]) h.push({ yol: "sahneler", kod: "madde_sayisi", min: k.say[0], max: k.say[1], n: deger });
  } else {
    const [a, b] = anSayisi(obj.sure_ms), min = k.min ?? a;
    if (deger < min || deger > b) h.push({ yol: "sahneler", kod: "an_sayisi", min, max: b, n: deger });
  }
  if (k.etiket && deger && (sonOnce < 0 || ilkSonra < 0 || ilkSonra < sonOnce)) h.push({ yol: "sahneler", kod: "an_once_sonra" });
  if (k.cift) ciftDenetle(h, obj, sahneler);
  if (kanit > k.sayac) h.push(k.sayac === 0 ? { yol: "sahneler", kod: "yapi_sayac", max: 0, n: kanit } : { yol: "sahneler", kod: "kanit_cok", max: k.sayac, n: kanit });
  if (k.karakter && deger) {
    const gerek = k.karakter >= 1 ? Math.max(1, deger - 1) : Math.ceil(deger * k.karakter);
    if (kar < gerek) h.push({ yol: "sahneler", kod: "an_karakter", min: gerek, n: kar });
  }
  // saat sırası ve kapsamı yalnız bütün saatler okunduysa (eksik saat zaten an_saat aldı)
  if (k.saat && saat.length >= 2 && !saat.includes(null)) {
    let ek = 0, once = -1, ilk = saat[0], sira = true;
    for (const dk of saat) {
      let t = dk + ek;
      if (t <= once && ek === 0 && once - ek >= SARMA_ONCE && dk < SARMA_SONRA) { ek = 1440; t = dk + ek; }
      if (t <= once) { sira = false; break; }
      once = t;
    }
    if (!sira) h.push({ yol: "sahneler", kod: "an_saat_sira" });
    else if (once - ilk < PRO_SINIR.AN_KAPSAM_DK) h.push({ yol: "sahneler", kod: "an_kapsam", min: PRO_SINIR.AN_KAPSAM_DK, n: once - ilk });
  }
}

function bicimKurallari(h, obj, sahneler, { mesaj, sohbetSahne }) {
  const ilk = sahneler[0], son = sahneler[sahneler.length - 1];
  // kapak = kare 0: büyük kanca başlığı (karanlık açılış izlenmeyi düşürdü; parlaklık kp1 kabuğunda ölçülür)
  if (!ilk.metinler.some(m => m.rol === "baslik")) h.push({ yol: "sahneler.0", kod: "kapak_baslik" });
  // sonda takip/paylaş/yorum çağrısı; uygulama/mağaza kartı yok (bağlantı zaten metin denetiminde reddedilir)
  if (son.duzen !== "kapanis" || !son.metinler.some(m => m.rol === "cta")) h.push({ yol: `sahneler.${sahneler.length - 1}`, kod: "kapanis_cta" });
  const n = obj.secenekler.length;
  if (obj.bicim === "ikili_sec") {
    if (!PRO_SINIR.IKILI_SECENEK.includes(n)) h.push({ yol: "secenekler", kod: "secenek_sayisi", izin: PRO_SINIR.IKILI_SECENEK, n });
    // kare 0 tüm seçenekleri gösterir (kapak = ızgara); "1–N arası seç, yorumlara yaz"
    else if (new Set(ilk.secenekler).size !== n) h.push({ yol: "sahneler.0.secenekler", kod: "kapak_tum_secenek" });
    // vpux211 (B2.4a): "SEÇ → CEVAP" vaadi — her seçeneğin cevabı kapak ile kapanış arasında açılır (İlk ne gördün deseni; birkaç seçenek tek sahnede olabilir)
    else cevapDenetle(h, obj, sahneler);
  } else if (obj.bicim === "burc_izgara") {
    if (n !== PRO_SINIR.BURC_SECENEK) h.push({ yol: "secenekler", kod: "secenek_sayisi", izin: [PRO_SINIR.BURC_SECENEK], n });
    else if (new Set(ilk.secenekler).size !== n) h.push({ yol: "sahneler.0.secenekler", kod: "kapak_tum_secenek" });
    // vpux211 (B2.4b): karakter skeci — her seçenek bir karaktere bağlı (boş karakter yok; bilinmeyen id zaten şema düzeyinde) ve kapak ile
    // kapanış arasında en az BURC_SAHNE_MIN karakter/cevap sahnesi (karakter taşıyan ya da rol "cevap" metinli sahne). Tam 12 istenmez.
    obj.secenekler.forEach((s, i) => { if (s.karakter === "") h.push({ yol: `secenekler.${i}.karakter`, kod: "karakter_eksik" }); });
    const ks = sahneler.filter((sh, j) => j > 0 && j < sahneler.length - 1 && (sh.karakterler.length > 0 || sh.metinler.some(m => m.rol === "cevap"))).length;
    if (ks < PRO_SINIR.BURC_SAHNE_MIN) h.push({ yol: "sahneler", kod: "karakter_sahne_sayisi", min: PRO_SINIR.BURC_SAHNE_MIN, n: ks });
  } else if (obj.bicim === "sohbet") {
    if (!sohbetSahne) h.push({ yol: "sahneler", kod: "sohbet_sahnesi_yok" });
    if (mesaj < PRO_SINIR.SOHBET_MESAJ_MIN || mesaj > PRO_SINIR.SOHBET_MESAJ_MAX)
      h.push({ yol: "sahneler", kod: "mesaj_sayisi", min: PRO_SINIR.SOHBET_MESAJ_MIN, max: PRO_SINIR.SOHBET_MESAJ_MAX, n: mesaj });
  } else if (obj.bicim === "ilk_ne_gordun") {
    // beta: kapak = tek algı resmi + "İlk ne gördün?"; her okuma (seçenek) kapak dışı bir sahnede kısa cevapla açılır
    if (n < PRO_SINIR.ILK_SECENEK_MIN || n > PRO_SINIR.ILK_SECENEK_MAX)
      h.push({ yol: "secenekler", kod: "secenek_sayisi", min: PRO_SINIR.ILK_SECENEK_MIN, max: PRO_SINIR.ILK_SECENEK_MAX, n });
    else if (new Set(ilk.secenekler).size !== n) h.push({ yol: "sahneler.0.secenekler", kod: "kapak_tum_secenek" });
    else cevapDenetle(h, obj, sahneler);
  } else if (obj.bicim === "test") {
    // beta: "mum seç, cevap sonraki videoda" — bu videoda cevap yok, kapanış sonraki videoyu söyler
    if (n < PRO_SINIR.TEST_SECENEK_MIN || n > PRO_SINIR.TEST_SECENEK_MAX)
      h.push({ yol: "secenekler", kod: "secenek_sayisi", min: PRO_SINIR.TEST_SECENEK_MIN, max: PRO_SINIR.TEST_SECENEK_MAX, n });
    else if (new Set(ilk.secenekler).size !== n) h.push({ yol: "sahneler.0.secenekler", kod: "kapak_tum_secenek" });
    if (obj.sure_ms > PRO_SINIR.TEST_SURE_MAX_MS + PRO_SINIR.SURE_TOLERANS_MS) h.push({ yol: "sure_ms", kod: "test_sure", max: PRO_SINIR.TEST_SURE_MAX_MS, n: obj.sure_ms });
    sahneler.forEach((sh, i) => sh.metinler.forEach((m, j) => {
      if (m.rol === "cevap") h.push({ yol: `sahneler.${i}.metinler.${j}`, kod: "test_cevap_var" });
    }));
    // "SONRAKİ VİDEO": /i İ'yi i'ye katlamaz → Türkçe küçük harfle de dene (İngilizce "VIDEO" düz küçük harfle yakalanır)
    if (!son.metinler.some(m => m.rol === "cta" && (SONRAKI_RE.test(m.metin) || SONRAKI_RE.test(m.metin.toLocaleLowerCase("tr")))))
      h.push({ yol: `sahneler.${sahneler.length - 1}`, kod: "sonraki_video_cta" });
  } else if (obj.bicim === "konu") {
    // vpux31a: konu odaklı — kanca (kapak) → 0–1 sorun (metin) → 3–6 değer (madde) → en çok 1 kanıt (sayac) → kapanış. Seçenek/ızgara yok.
    // vpux41: iskelet projenin yapi'sına göre (YAPI_KURAL); yapi alanı olmayan kayıtlı proje bugünkü liste kuralıyla (bayt bayt aynı hatalar).
    if (n !== 0) h.push({ yol: "secenekler", kod: "konu_secenek", n });
    yapiKurallari(h, obj, sahneler, YAPI_KURAL[obj.yapi === undefined ? "liste" : obj.yapi]);
    // seçim oyunu kalıbı yalnız kanca yüzeyinde: başlık ve kapak metinleri (kapanış CTA'sı "yorumlara yaz" diyebilir)
    if (oyunKalibi(obj.baslik)) h.push({ yol: "baslik", kod: "oyun_kalibi" });
    ilk.metinler.forEach((m, j) => { if (oyunKalibi(m.metin)) h.push({ yol: `sahneler.0.metinler.${j}.metin`, kod: "oyun_kalibi" }); });
  }
  if (obj.bicim === "burc_izgara") {
    const ekran = [["baslik", obj.baslik], ["kapanis", obj.kapanis]];
    // rol ve ifade de y.veri.pro ile sahne koduna gider; sahne yazarı ekrana basabilir
    obj.karakterler.forEach((k, i) => ekran.push([`karakterler.${i}.ad`, k.ad], [`karakterler.${i}.rol`, k.rol], [`karakterler.${i}.ifade`, k.ifade]));
    obj.secenekler.forEach((s, i) => ekran.push([`secenekler.${i}.etiket`, s.etiket]));
    sahneler.forEach((sh, i) => sh.metinler.forEach((m, j) => ekran.push([`sahneler.${i}.metinler.${j}.metin`, m.metin])));
    for (const [yol, v] of ekran) if (BURC_ISARET_RE.test(v)) h.push({ yol, kod: "burc_isaret" });
  }
}
