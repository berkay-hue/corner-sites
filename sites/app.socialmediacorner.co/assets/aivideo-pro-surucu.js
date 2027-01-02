/* F19-9 Viral Pro istemci sürücüsü (yalnız yönetim hesabı; aivideo-vp-kapi.js /gen/quota aivideo_pro alanı gelince yükler).
   Akış: /pro/yonet (NDJSON) → sahne sahne /pro/sahne → /pro/is → tur döngüsü: kp1 temas sayfası (SmcAvPro.temasSayfasi) →
   sayfaOzet → /pro/imza → /pro/sayfa (ham PNG, NDJSON; vpux36: kuyruktaysa /pro/is yoklaması) → sunucunun döndürdüğü sahne kodu →
   sunucu bitti/taslak deyince son.
   Tur sayısı, harcama ve kalite eşiği SUNUCUDADIR: istemci bunları hiç göndermez, yalnız gösterir.
   Sekme kapanır/yenilenirse is_id localStorage'dan okunur, D1'deki iş /pro/is ile son turundan sürer (plan #44 seçenek A).
   İnsan mesajı aynı aşamada en çok 90 sn'de bir (#47); aşama değişince hemen (AX7 C05-2). Klasik <script defer>; window.SmcAvProSurucu; Node'da module.exports (test).
   vpux23 (?v=p13→p14, Y4): denetim taslağı (taslak + taslak_neden 'denetim') sahnesiz sonuçlanır: proje yalnız { bicim }, sahneler [],
   denetim_kodlari (sunucu /pro/is; yoksa bu koşunun yönetmen yanıtı) — denetimden geçmemiş metin YEDEK_KOD ile çizilmez.
   vpux28 (?v=p17, inceleme p18; G16/N2.1/N2.3): 'is' olayı koşu başına bir kez: yönetmen yanıtında { is_id, proje, devam: false, hazir: 0 } (denetimden
   geçmeyen projede proje null: metin gösterilmez), kaldığı yerden sürmede /pro/is okumasından { proje, devam: true, hazir: biten sahne sayısı }
   (iş sahne/tur aşamasındaysa). Sahne aşamasının insan mesajı biçime göre (MESAJ_BICIM; biçim yoksa ya da tabloda yoksa genel MESAJ.sahne);
   mesajListe(adim, bicim, en) arayüzle ortak.
   vpux211 (?v=p19; B2.3): yönetmen ilk planı denetimden geçmezse sunucu aynı akışta bir onarım turu yapar ve bekle satırlarına onarim: 1
   koyar; sürücü yönetmen adımındayken bir kez 'onarim' adımına geçer ("Plan biçimin kurallarına göre düzeltiliyor" + MESAJ.onarim). Aşama
   listesinde Plan etkin kalır (arayüz ASAMA_NO'da 'onarim' yok).
   vpux211 inceleme (?v=p20): onarım cümleleri çok ihlale uyar ("kurallarına tam uymadı"); ikinci cümle onarımın da kalabileceği için söz
   vermez ("kontrol edilecek; uyarsa sahnelere geçilir").
   vpux214 (?v=p21; Y2/Y9/GX5.1): tarayıcı kaydı tek iş değil, en çok 3 işlik liste (DEPO_MAX; her biri 24 sa, en yeni başta; eski tek
   nesne biçimi okunur): iki sekmede başlatılan iki iş birbirinin kaydını ezmez; iptal/temizle yalnız o işi siler (temizle(is_id), unut).
   acilis(): kayıtlı işleri yeniden eskiye /pro/is ile okur; süren (bitmemiş) ilk iş { tur: 'devam', is_id }, yoksa en yeni biten iş
   { tur: 'son', sonuc } (bekleme ekranı kurulmadan doğrudan sonuç), hiçbiri yoksa { tur: 'yok' }; 404 (başka cihazda silinmiş) kayıt
   sessizce düşer. sonuc(is_id): Projeler'den açılan işin sonucu (bitmemişse { bitmedi: true }). liste(imlec) / sil(is_id): vpux213 uçları;
   silmede 404 başarı sayılır (iş zaten yok), keepalive sayfadan çıkışta. Sonuç nesnesi girdi_bicim ("oto"/biçim) ve kabuk_surum
   ("kp1?v=3" | "kp1?v=2" | null; Projeler yeniden çizim uyumu) taşır.
   vpux212 (?v=p24; B2.5): yedek sahne kodu biçime göre (yedekKod(bicim); biçim sahne verisinin pro.bicim alanı): burç ızgarası/burç rozeti,
   ilk ne gördün algı resmi, mum dizisi; öteki biçimler bugünkü genel düzen (YEDEK_KOD). Sabit "Sohbet"/"..." metinleri kalktı. kp1 değişmez.
   vpux212 inceleme (?v=p25): ad eşlemesi tam ad ya da bilinen ek (önek yanlış pozitifi yok), aynı burç ikinci kez hücre almaz, iki karakter
   ayrık + balon başın üstünde, mum ve ilk ne gördün çizilemezse düşüş, sira yoksa kapak düzene göre.
   vpux216 (?v=p26→p27; GX3.4): metin(is_id, metinler) → POST /pro/metin (ücretsiz, LLM'siz "Metni düzelt"; koşudan bağımsız). /pro/is
   duzenlendi + metin_ozgun döndürdüyse sonuç nesnesi metin_duzen: { ozgun: { yol: n } } taşır (düzeltilmemiş işte alan yok).
   vpux219 (?v=p28, inceleme p29; GX4.1 / G11): baslat(g) g.marka_sesi boolean ise gövdeye taşır (yoksa alan gitmez). markaSesi({ yenile }) → hesabın marka
   sesi ÖZETİ (GET /app/voice, Marka sesi sayfasının ucu; LLM yok, ücret yok): { durum: 'var'|'kismi'|'yok', tonlar, yasak_n }. Yalnız
   bilinen ton kimlikleri ve yasak kelime SAYISI arayüze geçer (örnek gönderi ve kelimelerin kendisi tutulmaz). Başarılı yanıt sayfa boyunca
   önbellekte (yenile: true yeniden okur); hata önbelleğe girmez; 10 sn'de yanıt yoksa 'ag'.
   vpux34 (?v=p32; YOL vpux34-2/3): kaldığı yerden sürmede iş hâlâ 'yonetmen'deyse "birkaç dakika sonra yenile" hatası yok: 'yonet' adımı
   + 25 sn'de bir /pro/is (YONET_BEKLE_UST × 25 sn = 10 dk > yönetmen + onarım turu). Sunucu kesilen yönetmeni /pro/is'te zaman aşımı
   arızasıyla kapatır (iade/inceleme kaydı) → 'ariza' hatası (vpux24 hata sözleşmesi). devam(is_id) Projeler'den açılan işi tarayıcı
   kaydından bağımsız sürdürür (başka cihazda başlamış iş de); ilk okuma işin sürdüğünü doğrularsa kaydeder, arızalı iş kayda girmez (inceleme
   1). Projesiz zaman arızasında deneme_hak hataya taşınmaz (inceleme 6). liste() tur_max taşır (Projeler "Kalite turları bekliyor · n/m").
   vpux35a (?v=p33; YOL vpux35a-5): baslat/tekrar/revize gövdesi arka: 1 taşır. Sunucu yönetmeni kuyruğa aldıysa yanıt NDJSON değil JSON
   { is_id, kuyrukta: true } olur: iş kaydedilir, 'yonet' adımı sürer ve /pro/is yoklanır — sayfa görünürken 3 sn'de bir, gizliyken 15 sn'de
   bir (3 sn'lik uykularla: sekmeye dönünce en geç 3 sn'de okunur). Bekleme cümleleri aynı (MESAJ, 90 sn kuralı). Plan kartı yeni koşu gibi
   kurulur (devam: false). Üst sınır 10 dk (sonra eski 'suruyor'); sunucu kesilen işi zaman aşımı arızasıyla kapatır. kuyrukta gelmezse
   (eski sunucu, bayrak kapalı, kuyruk hatası) bugünkü akış.
   vpux35a inceleme (?v=p34): kuyrukta yönetmen LLM hatasıyla biterse (llm_busy/refused/llm_timeout/llm_fail) hata NDJSON yolundakinin
   aynısı (genel arıza değil); projesiz bu arızalarda hak satırı yok; durum() kuyruk bayrağını verir (iptal onayı).
   vpux33 (?v=p35; YOL vpux3 vpux33-3/4): yorum(proje) → { kanca, kitle, aci } | null (yönetmenin kanca ailesi ve brif'i biçimce süzülür;
   arayüz plan kartında gösterir, soru sorulmaz). Yedek kodda konu × madde dalı: büyük sıra numarası + başlık + alt (maddeNo: sahne
   listesindeki madde sırası; sahneListe ve tur sonucu aynı numarayı verir). Ağ akışı ve gövde değişmez.
   vpux35b (?v=p38; YOL vpux3 vpux35b-3): yonet gövdesi arka_sahne: 1 da taşır (sunucu sahneleri de kuyrukta yazabilir; eski sunucu alanı yok
   sayar). /pro/is arka: true derse (adımlar sunucuda kuyrukta) 'sahne' aşamasında /pro/sahne istenmez: /pro/is aynı aralıkla yoklanır
   (görünürken 3 sn, gizliyken 15 sn) ve "Sahne n / m" sayacı yanıttaki yazılmış sahne sayısından gelir; iş 'tur'a geçince turlar bugünkü
   gibi tarayıcıda. Sunucu ARKA_DURGUN_MS boyunca yeni sahne yazmazsa (kuyruk gönderimi düştü, havuz doldu…) sürücü kalan sahneleri bugünkü
   yoldan kendisi ister (llmAdim idempotent: aynı deneme ikinci kez ücretlenmez, süren sahne 409 suruyor). Bayrak kapalı, eski sunucu ya da
   arka alanı yoksa bugünkü yol. Kaldığı yerden sürmede 'yonetmen'deki iş arka: true ise 25 sn değil 3 sn'lik yoklama. durum().arka: bu
   koşunun adımları sunucuda (arayüz kapatma uyarısı ve iptal onayı); kuyruğa girilince ve durgunlukta tarayıcıya dönülünce 'arka' olayı
   ({ arka: true|false }) gider. İnceleme (aynı ?v): yeni deneme de ilerleme sayılır; durgunlukta sunucu sahneyi hâlâ yazıyorsa (409) yoklamaya
   dönülür; 'sahne'de arka alanı art arda 2 okumada yoksa tarayıcı yolu.
   vpux36 (?v=p39, inceleme p40; YOL vpux3 vpux36): /pro/sayfa sorgusu arka=1 taşır (eski sunucu alanı yok sayar). Sunucu eleştiriyi kuyruğa aldıysa yanıt
   NDJSON değil JSON { kuyrukta: true } olur: /pro/is { is_id, tur } yoklanır (görünürken 3 sn, gizliyken 15 sn) ve tur işlenince sonuç
   yanıttaki elestiri.sonuc'tan (sayfa yanıtıyla aynı gövde) okunur; 'tur' olayı ve sonraki akış aynı. Sunucuda süren adım (elestiri.acik)
   beklemeyi sürdürür; açık adım görülmeden ELESTIRI_DURGUN_MS geçerse ya da toplam KUYRUK_UST_MS dolarsa aynı sayfa bugünkü yoldan (NDJSON,
   arka yok) gönderilir: llmAdim idempotent (süren adım 409 suruyor, bitmiş adım ücretsiz tekrar). İş başka yere geçtiyse 'durum' → ilerlet
   yeniden okur. Kuyruk gelmezse bugünkü akış.
   vpux37 (?v=p42; YOL vpux3 vpux37): 'ara' olayı — video izlenebilir (bütün sahnelerin kodu var) ve bu koşu sahneleri kendisi yazmadıysa
   (kaldığı yerden sürmede ilk okuma 'tur': Projeler'den, açılışta ya da Kaldığı yerden dene; ya da sahneler sunucuda kuyruktayken iş
   'tur'a geçti) ilk turdan önce bir kez { is_id, durum: 'tur', proje, kabuk, sahneler, tur (biten tur), tur_max, puan, esik, …, ara: true,
   arkadan } gider; arkadan = sahneler sunucuda bitti, kullanıcı o an bakmıyor olabilir (arayüz kapıya 'avp-izlenebilir' bildirir). Her tur
   bitip iş sürerken aynı olay o ana kadarki en iyi turun kodlarıyla yeniden gider (inceleme 2: puanı düşmediyse o turda puanlanan sürüm,
   düştüyse sunucunun döndürdüğü en iyi tur; yamalı ama henüz puanlanmamış kodlar önizlemeye girmez); son durum yine 'son'. Sahneleri tarayıcının
   kendisinin yazdığı canlı koşuda (kuyruk yok) olay yok: bekleme ekranı turlarda da bugünkü gibi. 'elestiri' olayı { kuyruk } — turun
   eleştirisi sunucuda kuyrukta mı (kapatma uyarısı: bu tur sunucuda biter, sonraki turlar sekme ister); durum() ara ve elestiriArka taşır.
   durdur(): koşu durur, kayıt kalır (iptal()'den farkı; izlenebilir sonuçtan başka ekrana geçince).
   Ağ akışı ve gövdeler değişmez.
   vpux42 (?v=p43; sunucu vpux41): yedek kodda konu × an dalı (ykAn: rol "ust" kapsül hap + başlık + alt, sahnenin karakteri kp1
   y.pro.karakter ile); mesajListe(adim, bicim, en, yapi) an yapılarında (gün akışı, perde arkası, hikâye, öncesi-sonrası, POV) sahne
   aşamasında MESAJ_AN; D.yapi planın yapısı (planYapi). Ağ akışı ve gövdeler değişmez.
   vpux42 inceleme (?v=p44): an yedek çiziminde alt yazı başlığın satır sayısına göre konumlanır (tek satırlık başlıkta kopuk boşluk yok).
   vpux44 (?v=p47; sunucu aivideo-pro-kapi.js): kuralOlc sahne başı kp1 ölçüm sayaçlarını da gönderir (sahne: [{ s, kare, ms, ka, iy, ad, at, bos, n }],
   temasSayfasi olcum; ≤ 24 kayıt, 8 KB içinde). /pro/imza gövdesi onar: 1 + akis: true taşır: sunucu çalışma anı hatası, ölçüm ihlali ya da
   önceki turun eleştirmen "yeniden" listesi için sahneyi Opus'tan önce Sonnet'e baştan yazdırırsa imza yerine { yeniden_ciz, sahneler } döner;
   sürücü aynı turu yeni kodla bir kez daha çizer ve imzayı yeniden ister (sunucu kapıyı turda bir kez açar; ikinci istek imzayı verir). Kapı
   sürerken NDJSON bekle satırı onarim: 1 taşır → 'onar' adımı ("Sorunlu sahneler yeniden yazılıyor"). Eski sunucu onar alanını yok sayar
   (imza döner, akış eskisi).
   vpux44 inceleme (?v=p48): yeniden çizim ayrı 'yeniciz' adımı ("Yeni sahneler çiziliyor"; arayüzde İnceleme aşaması, liste geri gitmez) ve imza
   onar: 2 ile istenir (kapı yeniden açılmaz); kapı başka istekte sürüyorsa 409 suruyor → bekle + /pro/is, aynı çizimle yeniden sorulur.
   'onar' cümlesi kaynaktan bağımsız (eleştirmen isteği de olabilir): "Bazı sahneler baştan yazılıyor; eleştirmen yeni hâllerine bakacak."
   vpux45 (?v=p49 → inceleme p50): kuralOlc kd/uc/ck sayaçlarını geçirir (kp1?v=4 ölçümü); p50 kod aynı, yeniden sürüm (ölçümde ara sürüm
   çağrılmış olabilir). */
(function (kok, fab) {
  const api = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvProSurucu) kok.SmcAvProSurucu = api;
})(typeof window !== 'undefined' ? window : globalThis, function (kok) {
  'use strict';
  const SURUM = 'p1';
  const DEPO_ANAHTAR = 'smc-avpro-is';
  const DEPO_OMUR = 24 * 3600 * 1000;
  const DEPO_MAX = 3;              // vpux214 (Y2): en çok 3 iş kaydı (iki sekmede iki iş birbirini ezmez)
  const MESAJ_ARALIK = 90 * 1000;
  const SAHNE_DENEME = 4;          // sunucu 3 başarısız denemede yedek=true der; 4. çağrı kayıtlı sonucu okur
  const DONGU_UST = 40;            // savunma: sunucu durumu ilerlemezse sonsuz döngü yok
  const IS_RE = /^[0-9a-f]{32}$/;   // sunucu IS_ID_RE (aivideo-pro.js)
  const YENIDEN_OKU = ['durum', 'tur_sira', 'tavan_video'];   // iş başka yere geçti: /pro/is yeniden okunur
  /* /pro/sahne ve /pro/sayfa 409 'suruyor' = aynı adımı başka çağrı (önceki sekme/kopan bağlantı) hâlâ yürütüyor (sunucu
     llmAdim kilidi PRO_KILIT_MS 300 sn). Sınırlı bekle + /pro/is'i yeniden oku + aynı adımı yeniden dene; 13 × 25 sn > 5 dk:
     bayat kilit sunucuda devralınır. Sınır aşılırsa 'adim_suruyor'. */
  const BEKLE_MS = 25 * 1000;
  const BEKLE_UST = 13;
  const SUREN_DURUM = ['yonetmen', 'sahne', 'tur'];   // vpux34: sunucu ACIK_DURUM ile eş (süren iş)
  const YONET_BEKLE_UST = 24;      // vpux34: iş 'yonetmen'de → 24 × 25 sn = 10 dk (2 × PRO_KILIT_MS); sonra sunucu işi zaman aşımıyla kapatmış olur
  /* vpux35a: kuyruktaki yönetmen işinin yoklaması — görünürken 3 sn, gizliyken 15 sn (3 sn'lik uykularla; görünür olunca hemen); toplam
     bekleme üst sınırı vpux34 yönetmen beklemesiyle aynı (10 dk) */
  const KUYRUK_MS = 3000, KUYRUK_GIZLI_MS = 15000, KUYRUK_UST_MS = YONET_BEKLE_UST * 25 * 1000;
  /* vpux35b: kuyruktaki sahnelerde ilerleme (yeni sahne ya da yeni deneme) olmadan geçen bu süreden sonra sürücü kalanları kendisi ister
     (sunucu bekçisi 90 sn bayat + 60 sn aralık: önce bekçiye şans). İnceleme 1: sunucu o sahneyi hâlâ yazıyorsa (409 suruyor) sürücü
     yoklamaya döner (en çok ARKA_DON_UST kez; sonra bugünkü bekleme). İnceleme 6: 'sahne'de /pro/is arka alanı art arda 2 okumada yoksa
     (35a işi, geri alınan worker) hemen tarayıcı yolu (tek okumalık pay: yönetmenin iş durumu ile adım sonucu arasındaki an) */
  const ARKA_DURGUN_MS = 150 * 1000, ARKA_DON_UST = 3, ARKA_YOK_UST = 2;
  /* vpux36: kuyruktaki eleştiride sunucunun adımı açmadığı (ya da kapatıp yeniden açmadığı) en uzun süre (uyku toplamı); kuyruk teslimi
     saniyeler, geçici LLM hatasında yeniden deneme 30 sn. Aşılırsa bugünkü yol (mesaj kayboldu, havuz doldu: hata kullanıcıya görünür) */
  const ELESTIRI_DURGUN_MS = 90 * 1000;
  /* vpux36 inceleme 3: yoklamada art arda en çok bu kadar geçici /pro/is hatası (ağ, sunucu, 5xx) yutulur; bekleme durgunluğa sayılır,
     bir sonraki hata kullanıcıya gider (NDJSON yolundaki tek bağlantıya göre 15–20 ek istek tek hatayla koşuyu düşürmesin) */
  const YOKLAMA_HATA_UST = 2;
  const yoklamaGecici = e => !!e && e.kod !== 'iptal' && (e.kod === 'ag' || e.kod === 'server' || e.http >= 500);
  /* vpux35a inceleme 1: yönetmenin LLM hata kodları → HTTP durumu (sunucu LLM_HATA ile eş; NDJSON hata satırındaki durum) */
  const LLM_ARIZA = Object.freeze({ llm_busy: 503, refused: 422, llm_timeout: 503, llm_fail: 502 });
  const YOL = {
    yonet: '/gen/aivideo/pro/yonet', is: '/gen/aivideo/pro/is', sahne: '/gen/aivideo/pro/sahne',
    imza: '/gen/aivideo/pro/imza', sayfa: '/gen/aivideo/pro/sayfa', geri: '/gen/aivideo/pro/geri',
    liste: '/gen/aivideo/pro/liste', sil: '/gen/aivideo/pro/sil', metin: '/gen/aivideo/pro/metin',
  };
  const NOT_MAX = 500;             // sunucu REVIZE_NOT_MAX (aivideo-pro.js)
  /* vpux219: Marka sesi ucu (platform.js /app/voice) ve ton kimlikleri (platform.js VOICE_TONES = sunucu PRO_MARKA_TON, parite testi) */
  const SES_YOL = '/app/voice', SES_SURE = 10000;
  const MARKA_TON = ['samimi', 'kurumsal', 'esprili', 'ogretici', 'ilham', 'net', 'veri'];
  /* /app/voice voice nesnesi → { durum, tonlar (≤3, bilinen), yasak_n (≤30) }. var: ton ya da yasak kelime var (Pro bunları kullanır);
     kismi: profil var ama yalnız sektör/örnek (Pro'ya geçecek bir şey yok); yok: profil yok ya da boş */
  function markaOzet(v) {
    if (!v || typeof v !== 'object') return { durum: 'yok', tonlar: [], yasak_n: 0 };
    const tonlar = [];
    (Array.isArray(v.tones) ? v.tones : []).forEach(t => { if (MARKA_TON.indexOf(t) >= 0 && tonlar.indexOf(t) < 0 && tonlar.length < 3) tonlar.push(t); });
    const yasak_n = Math.min(30, (Array.isArray(v.banned) ? v.banned : []).filter(x => typeof x === 'string' && x.trim()).length);
    const diger = (typeof v.sector === 'string' && v.sector) || (Array.isArray(v.samples) && v.samples.some(x => typeof x === 'string' && x.trim()));
    return { durum: tonlar.length || yasak_n ? 'var' : diger ? 'kismi' : 'yok', tonlar, yasak_n };
  }
  const TASLAK_NEDEN = ['tavan', 'tur', 'esik', 'denetim'];

  /* kuralOlc(ts) → temas sayfasının deterministik ölçümü (/pro/imza 'kurallar', ≤ 8 KB): çizilemeyen kareler ve reddedilen sahneler.
     Eleştirmen bunu görselle birlikte görür; LLM yok, ek ücret yok. vpux44: sahne = kp1'in sahne başı ölçüm sayaçları (temasSayfasi olcum;
     ms sığmayan metin, ka kırpılan alan px², iy bilinmeyen ikon + ad, at atlanan öğe, bos boş kare, n çizilemedi nedeni). Sunucu kapısı bunlarla
     sahneyi Opus'tan önce yeniden yazdırır; eleştirmen sayıyı görür, görüntüden tahmin etmez. vpux45 (kp1?v=4): kd düşük kontrast, uc saat ile
     zaman çizgisi çakışması, ck kapanışta CTA nottan küçük. */
  const SAYAC = v => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.min(Math.round(v), 1e9) : 0);
  const IKON_AD = /^[A-Za-z0-9_-]{1,40}$/;   // sunucu kuralSahne IKON_RE ile aynı küme (ASCII)
  const KURAL_SINIR = 8000;                  // sunucu KURAL_MAX 8192 bayt; pay bırakılır, sahne kayıtları sondan düşer
  const bayt = o => { const j = JSON.stringify(o); return typeof TextEncoder === 'function' ? new TextEncoder().encode(j).length : j.length * 3; };
  function kuralOlc(ts) {
    const kr = Array.isArray(ts && ts.kareler) ? ts.kareler : [];
    const kes = (v, n) => String(v == null ? '' : v).slice(0, n);
    const o = {
      kare: kr.length,
      cizilemeyen: kr.filter(k => k && k.durum === 'yedek').slice(0, 12).map(k => ({ k: Number(k.k) || 0, sahne: kes(k.sahne, 40) })),
      red: (Array.isArray(ts && ts.red) ? ts.red : []).slice(0, 24).map(r => ({ sahne: kes(r && r.id, 40), hata: kes(r && r.hata, 24) })),
      boyut: Number(ts && ts.boyut) || 0,
      sahne: (Array.isArray(ts && ts.olcum) ? ts.olcum : []).filter(x => x && typeof x === 'object').slice(0, 24).map(x => ({
        s: kes(x.s, 40), kare: SAYAC(x.kare), ms: SAYAC(x.ms), ka: SAYAC(x.ka), iy: SAYAC(x.iy),
        ad: (Array.isArray(x.ad) ? x.ad : []).filter(a => typeof a === 'string' && IKON_AD.test(a)).slice(0, 4), at: SAYAC(x.at),
        bos: x.bos === 1 ? 1 : 0, n: kes(x.n, 24), kd: SAYAC(x.kd), uc: SAYAC(x.uc), ck: SAYAC(x.ck) })),
    };
    while (o.sahne.length && bayt(o) > KURAL_SINIR) o.sahne.pop();
    return o;
  }
  /* Sunucu yanıtından sonuç ekranı alanları (eski sunucuda alan yoksa null) */
  function sonucEk(r) {
    const sayi = v => (typeof v === 'number' && isFinite(v) ? v : null);
    const tp = sayi(r && r.teslim_puan);
    return {
      deneme_hak: Number(r && r.deneme_hak) || 0,
      puan: tp !== null ? tp : sayi(r && r.puan),
      esik: sayi(r && r.esik),
      taslak_neden: r && TASLAK_NEDEN.indexOf(r.taslak_neden) >= 0 ? r.taslak_neden : null,
      geri_tur: Number(r && r.geri_tur) || 0,
    };
  }
  /* vpux23 (Y4): denetim taslağı. İhlal kodları yalnız [a-z0-9_] (sunucu /pro/is denetim_kodlari; eski sunucuda yönetmen yanıtının
     denetim.hatalar'ı), tekil, en çok 8. Proje metni sonuca taşınmaz: yalnız biçim kimliği; sahne listesi boş (önizleme/indirme kurulmaz). */
  const DENETIM_KOD_MAX = 8, KOD_RE = /^[a-z][a-z0-9_]{0,31}$/;
  function denetimKodlari(l) {
    const o = [];
    (Array.isArray(l) ? l : []).forEach(k => { if (typeof k === 'string' && KOD_RE.test(k) && o.indexOf(k) < 0 && o.length < DENETIM_KOD_MAX) o.push(k); });
    return o;
  }
  const denetimMi = (durum, ek) => durum === 'taslak' && !!ek && ek.taslak_neden === 'denetim';
  const SON_DURUM = ['bitti', 'taslak'];
  /* vpux214: /pro/is'in girdi alanları yalnız bilinen biçimde taşınır (sunucu girdiBicim / kabukOku ile aynı desen) */
  const KABUK_RE = /^kp[0-9]{1,2}\?v=[0-9]{1,4}$/;
  /* vpux216: düzeltilmiş işin özgün metin uzunlukları (yalnız bilinen yol + pozitif tamsayı); düzeltilmemiş işte null */
  const METIN_YOL_RE = /^(?:baslik|secenekler\.\d{1,2}\.etiket|karakterler\.\d{1,2}\.ad|sahneler\.\d{1,2}\.metinler\.\d{1,2}\.metin)$/;
  function metinDuzen(d) {
    if (!d || d.duzenlendi !== true || !d.metin_ozgun || typeof d.metin_ozgun !== 'object') return null;
    const ozgun = {};
    Object.keys(d.metin_ozgun).forEach(k => { const n = d.metin_ozgun[k]; if (METIN_YOL_RE.test(k) && Number.isInteger(n) && n > 0 && n <= 400) ozgun[k] = n; });
    return Object.keys(ozgun).length ? { ozgun } : null;
  }
  function girdiEk(d) {
    const b = d && d.girdi_bicim, k = d && d.kabuk;
    return { girdi_bicim: typeof b === 'string' && (b === 'oto' || KOD_RE.test(b)) ? b : null, kabuk_surum: typeof k === 'string' && KABUK_RE.test(k) ? k : null };
  }
  const KABUK = { w: 1080, h: 1920, fps: 30, guvenli: { x: 80, y: 200, w: 920, h: 1520 } };

  /* Sunucu kod üretemeyip yedek=true dediği sahne için deterministik kp1 kodu (LLM yok). Sunucu denetimi
     (aivideo-sahne-kontrol.js denetleOnar) bu metni kabul eder: test aivideo-pro-surucu.test.mjs.
     vpux212 (B2.5): deneme biçimlerinin imzası yedek sahnede de kalır. yedekKod(bicim, duzen): biçim sahnenin kendi verisinden (y.veri.pro.bicim
     ve .duzen, sunucu proSahneVeri). Deneme biçiminde (burc_izgara, ilk_ne_gordun, test) o sahneye gereken parçalar birleşir: ortak baş +
     biçim dalı + o düzenin genel dalı (düzen PRO_DUZEN'de değilse bütün genel dallar). Öbür biçimlerde (ikili_sec, sohbet, biçimsiz/eski
     veri) bugünkü gibi tek genel kod YEDEK_KOD.
     burc_izgara: ızgara/kapak sahnesi P.burcIzgara (etiket burç adıysa kendi işaretinin hücresine), karakter/cevap sahnesi en çok iki karakter,
     üstte P.burc rozeti ve adı; ilk_ne_gordun: kapakta seçeneklerin motifleri P.ilkGor ile iç içe (id ya da etiket kp1 motif adı ya da
     İngilizcesi; hiçbiri eşleşmezse kus·yuz·agac), cevap sahnesinde o okumanın motifi vurgulu; test: seçenek sayısı kadar P.mum, altında
     etiketi. Dalın çizemediği sahne (kp1 işlevi undefined, seçeneksiz mum sahnesi) genel düzene düşer; ilk ne gördün'de resim
     çizilemezse aynı dalda düz metin düzeni (rastgele karakter yok). Ad eşlemesi tam ad ya da ad + bilinen ek (-lar/-ler, -(s)ı/-(s)u,
     -nın/-nun, EN -s): "Kocaman" Koç, "Yayıncı" Yay, "kusursuz" kuş sayılmaz; aynı burç adı ikinci kez gelirse hücre almaz. GX0: sabit "Sohbet" ve "..." yok;
     ekrandaki her yazı y.veri'den, yazı yoksa o öğe çizilmez. Yazı boyları ve elle verilen ölçüler 1080 genişliğe göredir ve y.w / 1080 ile
     ölçeklenir (kp1 önizleme ve temas karelerini küçük tuvalde çizer; eski kodda 64 px başlık 360 px karede üç kat iri çıkıyordu); yazı
     ailesi kabuğun y.font'u. Kod bütçesi: temas sayfasının toplam kodu 40 KB (SmcAvPro TOPLAM_MAX) ve yedek sahneler bunu paylaşır;
     deneme biçiminde sahne başına yalnız gereken dal + girintisiz satır → o sahnelerin kodu eski tek koddan (3,0 KB) küçük kalır (test). */
  const YK_BAS = [
    'sahne(function (c, t, y) {',
    '  var v = y.veri || {}, p = v.pro || {}, m = p.metinler || [], d = p.duzen || "metin", k = y.palet || {}, P = y.pro;',
    '  var sc = (p.secenekler || []).filter(function (x) { return x; }), g = y.guvenli || {x: 0, y: 0, w: y.w, h: y.h}, s = y.sure > 0 ? y.sure : 1;',
    '  var A = y.aralik(t, 0, s * 0.6), u = y.w / 1080, z = 0, et = [], i, j, n, kb;',
    '  function H(f) { return g.y + g.h * f; }',
    '  function al(r) { for (var i = 0; i < m.length; i++) { if (m[i] && m[i].rol === r && m[i].metin) return m[i].metin; } return ""; }',
    '  function yaz(z, x, yy, bo, mw) { c.fillStyle = k.fg || "white"; c.font = "700 " + Math.round(bo * u) + "px " + (y.font || "sans-serif"); c.textAlign = "center"; c.textBaseline = "middle"; if (z) c.fillText(String(z), x, yy, mw); }',
    '  function yazi(z, yy, bo) {',
    '    if (!z) return;',
    '    yaz("", 0, 0, bo);',
    '    var sz = String(z).split(" "), sat = [], cur = "";',
    '    for (var i = 0; i < sz.length; i++) { var dn = cur ? cur + " " + sz[i] : sz[i]; if (c.measureText(dn).width > g.w && cur) { sat.push(cur); cur = sz[i]; } else cur = dn; }',
    '    if (cur) sat.push(cur);',
    '    for (var j = 0; j < sat.length && j < 5; j++) c.fillText(sat[j], y.w / 2, yy + j * bo * u * 1.2);',
    '  }',
    '  var bas = al("baslik") || v.baslik || "", alt = al("alt") || al("not") || al("cta");',   // lint-izin: üretilen kodda alan adı, kullanıcı metni değil
    '  c.fillStyle = k.bg || "black"; c.fillRect(0, 0, y.w, y.h);',
  ];
  const YK_BUL = [
    '  function bul(z, L) {',
    '    var a = "çğıöşüâî", b = "cgiosuai", o = "", i, j, h; z = String(z || "").toLocaleLowerCase("tr");',
    '    for (i = 0; i < z.length; i++) { h = z.charAt(i); j = a.indexOf(h); o += j >= 0 ? b.charAt(j) : h; }',
    '    o = o.split(/[^a-z0-9]+/);',   // Türkçe harfler önce ASCII'ye eşlendi (tr küçük harf); ASCII anahtar = kp1 burç/motif adı
    '    for (i = 0; i < o.length; i++) for (j = 0; j < L.length; j++) { h = o[i].slice(L[j].length); if (!o[i].indexOf(L[j]) && (!h || L[j][2] && /^(s|l[ae]r|s?[iu]|n[iu]n)$/.test(h))) return j; }',
    '    return -1;',
    '  }',
    '  function no(z, L, E) { var i = bul(z, L); return i < 0 ? bul(z, E.split(" ")) : i; }',
  ];
  const YK_BE = '  var BE = "aries taurus gemini cancer leo virgo libra scorpio sagittarius capricorn aquarius pisces";';
  /* biçim dalları: kosul(d) → dal bu düzende var mı; tam → dal her zaman çizer (genel dal eklenmez) */
  const YK_DAL = {
    burc_izgara: [
      { kosul: d => d === 'izgara' || d === 'secim' || d === 'kapak', tam: false, satir: YK_BUL.concat([YK_BE,
        '  if (d === "izgara" || d === "secim" || d === "kapak") {',
        '    var kal = [];',
        '    for (i = 0; i < sc.length && i < 12; i++) { var e = sc[i].etiket || ""; j = no(e, P.burclar, BE); if (j < 0) kal.push(e); else if (!et[j]) et[j] = e; }',
        '    for (i = 0; i < 12; i++) if (!et[i]) et[i] = kal.shift() || "";',
        '    z = P.burcIzgara(c, {alan: {x: g.x, y: H(0.14), w: g.w, h: g.h * 0.84}, etiketler: et, ilerleme: A});',
        '    if (z) yazi(bas, H(0.05), 64);',
        '    et = [];',
        '  }',
      ]) },
      { kosul: d => d === 'karakter' || d === 'cevap', tam: true, satir: YK_BUL.concat([YK_BE,
        '  var kr = p.karakterler || [];',
        '  n = Math.max(1, Math.min(2, kr.length));',
        '  for (i = 0; i < n; i++) {',
        '    var ki = kr[i] || {}, x = g.x + g.w * (n > 1 ? 0.24 + i * 0.52 : 0.5), hb = g.h * (n > 1 ? 0.42 : 0.5), o = {t: t, konus: !i, ayna: i === 1, ifade: P.ifadeler.indexOf(ki.ifade) >= 0 ? ki.ifade : "mutlu"};',
        '    var kk = P.karakter(c, ki.id, x, H(1), hb, o) || P.karakter(c, ((p.sira || 0) * 2 + i) % 16, x, H(1), hb, o), ad = ki.ad || "";',
        '    for (var q = 0; q < sc.length; q++) if (ki.id && sc[q].karakter === ki.id) ad = sc[q].etiket || ad;',
        '    j = no(ad, P.burclar, BE);',
        '    if (j >= 0) P.burc(c, j, x, H(0.08), 150 * u, {zemin: true, t: t, ilerleme: A});',
        '    yaz(ad, x, H(j >= 0 ? 0.16 : 0.1), 48, g.w / n * 0.9);',
        '    if (!i) kb = kk;',
        '  }',
        '  var soz = al("balon") || al("cevap") || al("alt") || bas;',   // lint-izin: üretilen kodda alan adı, kullanıcı metni değil
        '  if (kb && soz) P.balon(c, soz, kb.basX, kb.basY - kb.r, {konum: "ust", ilerleme: y.aralik(t, 0.2, Math.min(1, s * 0.4))});',
        '  else yazi(soz, H(0.3), 64);',
      ]) },
    ],
    ilk_ne_gordun: [
      { kosul: d => d !== 'kapanis', tam: true, satir: YK_BUL.concat([
        '  var ME = "bird fish heart moon star eye tree house cat face", pr = [], kap = typeof p.sira === "number" ? !p.sira : d === "kapak";',
        '  for (i = 0; i < sc.length && pr.length < 4; i++) { j = no(sc[i].id, P.motifler, ME); if (j < 0) j = no(sc[i].etiket, P.motifler, ME); if (j >= 0 && pr.indexOf(j) < 0) pr.push(j); }',
        '  if (!pr.length && kap) pr = [0, 9, 6].slice(0, Math.max(2, Math.min(3, sc.length)));',
        '  var R = kap ? g.w * 0.92 : g.w * 0.6;',
        '  if (pr.length) z = P.ilkGor(c, pr, t, {alan: {x: (y.w - R) / 2, y: H(kap ? 0.22 : 0.18), w: R, h: R}, zemin: true, vurgu: kap ? -1 : 0, ilerleme: A});',
        '  yazi(bas, H(z ? 0.06 : 0.36), kap ? 72 : 64);',
        '  if (kap) { for (i = 0; i < sc.length; i++) if (sc[i].etiket) et.push(sc[i].etiket); yazi(et.join(" · "), H(z ? 0.88 : 0.6), 48); }',
        '  else yazi(al("cevap") || alt, H(z ? 0.64 : 0.6), 52);',   // lint-izin: üretilen kodda alan adı, kullanıcı metni değil
      ]) },
    ],
    test: [
      { kosul: d => d !== 'kapanis', tam: false, satir: [
        '  if (sc.length) {',
        '    n = Math.min(8, sc.length);',
        '    var sr = n > 4 ? 2 : 1, su = Math.ceil(n / sr), cw = g.w / su, rh = g.h * 0.62 / sr, by = Math.min(cw * 1.4, rh * 0.72);',
        '    for (i = 0; i < n; i++) {',
        '      var mx = g.x + cw * (i % su + 0.5), my = H(0.2) + rh * (Math.floor(i / su) + 0.45);',
        '      if (P.mum(c, mx, my, by, {t: t, tohum: i + 1, ilerleme: y.aralik(t, s * 0.05 * i, s * 0.05 * i + s * 0.4)})) { z = 1; yaz(sc[i].etiket || String(i + 1), mx, my + by * 0.5 + 44 * u, 48, cw * 0.9); }',
        '    }',
        '    if (z) { yazi(bas, H(0.05), 64); if (d !== "kapak") yazi(alt, H(0.9), 56); }',
        '  }',
      ] },
    ],
  };
  /* genel dallar (düzen grubuna göre); sırayla else if zinciri, sonda düz metin */
  const YK_GENEL = {
    sohbet: ['if (d === "sohbet") {',
      '  var ms = [], kn = ((p.karakterler || [])[0] || {}).ad;',
      '  for (i = 0; i < m.length && ms.length < 12; i++) { var r = m[i] && m[i].rol; if ((r === "gelen" || r === "giden") && m[i].metin) ms.push({yazi: m[i].metin, ben: r === "giden", zaman: 0.3 + ms.length * 0.9}); }',
      '  if (!(ms.length && P.sohbet(c, ms, t, {baslik: kn || bas || undefined}))) { yazi(bas, H(0.36), 84); yazi(alt, H(0.6), 52); }',   // lint-izin: üretilen kodda alan adı, kullanıcı metni değil
      '}'],
    izgara: ['if (d === "izgara" || d === "secim") {',
      '  for (i = 0; i < sc.length && et.length < 16; i++) if (sc[i].etiket) et.push(sc[i].etiket);',
      '  for (i = 0; i < m.length && !et.length; i++) if (m[i] && m[i].rol === "secenek") et.push(m[i].metin);',
      '  n = Math.max(1, Math.min(16, et.length || 2));',
      '  var su2 = n <= 2 ? n : n <= 4 ? 2 : n <= 9 ? 3 : 4, sa = Math.max(1, Math.min(4, Math.ceil(n / su2)));',
      '  P.kafes(c, su2, sa, {etiketler: et, ilerleme: y.aralik(t, 0, s * 0.5), alan: {x: g.x, y: H(0.24), w: g.w, h: g.h * 0.7}});',
      '  yazi(bas, H(0.08), 64);',
      '}'],
    karakter: ['if (d === "karakter" || d === "cevap") {',
      '  var k0 = (p.karakterler || [])[0] || {}, o2 = {t: t, konus: true, ifade: P.ifadeler.indexOf(k0.ifade) >= 0 ? k0.ifade : "mutlu"};',
      '  kb = P.karakter(c, k0.id, y.w / 2, H(1), g.h * 0.55, o2) || P.karakter(c, (p.sira || 0) % 16, y.w / 2, H(1), g.h * 0.55, o2);',
      '  var sz2 = al("balon") || al("cevap") || bas;',   // lint-izin: üretilen kodda alan adı, kullanıcı metni değil
      '  if (kb && sz2) P.balon(c, sz2, kb.agizX, kb.agizY, {ilerleme: y.aralik(t, 0.2, Math.min(1, s * 0.4))});',
      '  else yazi(sz2, H(0.2), 64);',
      '}'],
    /* vpux43: sayı sunucunun veri.sayilar'ından (sahne metnindeki gerçek sayı, ör. "%80'den fazlası" → 80; eskiden hep [] → 100 sayıyordu);
       sahne metinlerinden birinde "%80" ise önek, "80%" ise sonek % (inceleme: yalnız başlığa bakınca "%80'i" alt satırdayken çıplak 80 çıkıyordu;
       sunucu oranı sayilar'ın başına koyar; RegExp test diziyi virgülle birleştirir); ondalıklı sayı tek basamak. Sayı yoksa sayaç çizilmez, başlık ortada düz metin (genel kod ≤ 3300 B). */
    sayac: ['if (d === "sayac") {',
      '  var sy = (v.sayilar || [])[0], tm = v.metinler, on = /%\\d/.test(tm) ? "%" : "";',
      '  if (sy >= 0) P.skor(c, sy, y.aralik(t, 0, s * .7), {etiket: alt || undefined, onEk: on, sonEk: !on && /\\d%/.test(tm) ? "%" : "", ondalik: sy % 1 && 1});',
      '  yazi(bas, H(sy >= 0 ? .15 : .4), 64);',
      '}'],
    kapak: ['if (d === "kapak" || d === "kapanis") {',
      '  var kt = bas || alt || (v.etiketler || [])[0];',
      '  if (kt) P.kapak(c, kt, t, {alt: d === "kapanis" ? al("cta") || alt || undefined : alt || undefined});',
      '}'],
  };
  const YK_SON = ['{', '  yazi(bas, H(0.36), 84);', '  yazi(alt, H(0.6), 52);', '}'];
  /* vpux31a: madde (konu biçiminin değer sahnesi) düzen grubu yok (genel dallarda düz yazı). vpux33: konu × madde kendi dalını alır
     (ykMadde: büyük sıra numarası vurgu renginde + kısa çizgi + madde başlığı + alt yazı; numara sahne listesinden, maddeNo) */
  const YK_GRUP = { sohbet: 'sohbet', izgara: 'izgara', secim: 'izgara', karakter: 'karakter', cevap: 'karakter', sayac: 'sayac', kapak: 'kapak', kapanis: 'kapak', metin: '', madde: '' };
  const ykZincir = l => l.reduce((o, g, i) => o.concat(i ? ['else ' + YK_GENEL[g][0]] : [YK_GENEL[g][0]], YK_GENEL[g].slice(1)), [])
    .concat(l.length ? ['else ' + YK_SON[0]] : [YK_SON[0]], YK_SON.slice(1));
  const ykKur = l => YK_BAS.concat(l, ['});']).map(x => x.trim()).join('\n');   // girinti yalnız kaynakta (kod bütçesi)
  const YEDEK_KOD = ykKur(ykZincir(Object.keys(YK_GENEL)));
  /* vpux33 (YOL vpux3 vpux33-4): konu biçiminin madde sahnesi. Ölçüler 1080 genişliğe göre (× u): numara 220 px merkezi H(0.16) (üstü
     güvenli alanın içinde), çizgi H(0.25), başlık 64 px H(0.34)'ten en çok 5 satır (son satır ≈ H(0.55)), alt yazı 44 px H(0.68)'den en çok
     5 satır (güvenli alanın altında biter): satırlar birbirine binmez, yazı g.w'de sarılır. Numara yoksa (sıra bilinmiyor) başlık ve alt
     yukarı kayar. Numara koda sayı olarak gömülür (kullanıcı metni değil); başlığın başındaki "1." gibi sıra eki tekrar çizilmez ("1)" değil:
     sunucu tekCagri düzenli ifadedeki dengesiz parantezi, KACIS_RE \x kaçışını reddeder). İnceleme 4: yalnız madde numarasının kendisi
     (numarasızda 1–2 basamak) ve ardından "." ya da ":" + boşluk atılır; "5–10 dakikalık", "1.5 saatlik", "3-5 kişilik" rakamı bozulmaz. */
  const ykMadde = n => [
    '  var no = ' + (Number.isInteger(n) && n > 0 && n < 100 ? n : 0) + ', bm = String(bas).replace(/^\\s*' + (Number.isInteger(n) && n > 0 && n < 100 ? n : '\\d{1,2}')
      + '\\s*[.:]\\s+/, "");',
    '  if (no) { c.fillStyle = k.vurgu || k.fg || "white"; c.font = "800 " + Math.round(220 * u) + "px " + (y.font || "sans-serif"); c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(no), y.w / 2, H(0.16)); c.fillRect(y.w / 2 - 60 * u, H(0.25), 120 * u, 8 * u); }',
    '  yazi(bm, H(no ? 0.34 : 0.2), 64);',
    '  yazi(al("alt"), H(no ? 0.68 : 0.56), 44);',
  ];
  /* vpux42 (sunucu vpux41 an düzeni): konu biçiminin "an" sahnesi (gün akışı, perde arkası, hikâye, öncesi-sonrası, POV). Üstte rol "ust"
     (saat ya da Önce/Sonra) vurgu renginde kapsül hap (yazı vurguUstu, yoksa zemin rengi; 44 px, hap 88 px, merkezi H(0.02)+44), altında
     rol "baslik" ve "alt". Sahnenin ilk karakteri varsa kp1 y.pro.karakter ile alt yarıda (sunucu kadroEsle: k.kim + k.renk; aynı kişi her
     sahnede aynı figür; kim çizilemezse 0 numaralı figür): başlık 64 px H(0.12)'den; alt yazı 44 px, başlığın son satırının hemen altından
     (inceleme 3: başlığın satır sayısı yazi() ile aynı sarma kuralıyla sayılır — ortak yazi() değişmez, öteki dalların bayt bütçesi
     dolu —; alt = başlık + satır (≤ 5) × 1,2 × punto + 28 px; tek satırlık başlıkta kopuk boşluk
     kalmaz; 5 + 5 satırda ≈ H(0.5)'te biter), figürün başı ≈ H(0.56) → birbirine binmez. Karakter yoksa başlık 72 px H(0.3), alt aynı
     kuralla (başlık yoksa alt başlığın yerinde).
     Ölçüler × u, yazı g.w'de sarılır; hap yazısı en çok g.w genişliğinde. Kapsül c.roundRect ile (yoksa dikdörtgen). Kod ≤ 3 KB (test). */
  const ykAn = () => [
    '  var us = al("ust"), kr = (p.karakterler || [])[0], kf = kr ? {t: t, renk: kr.renk || undefined, ifade: P.ifadeler.indexOf(kr.ifade) >= 0 ? kr.ifade : "notr"} : 0;',   // lint-izin: üretilen kodda alan adı, kullanıcı metni değil
    '  if (kf) kb = P.karakter(c, kr.kim || kr.id, y.w / 2, H(1), g.h * 0.44, kf) || P.karakter(c, 0, y.w / 2, H(1), g.h * 0.44, kf);',
    '  if (us) {',
    '    yaz("", 0, 0, 44);',
    '    var uw = Math.min(g.w, c.measureText(us).width + 72 * u), uh = 88 * u, ux = (y.w - uw) / 2, uy = H(0.02);',
    '    c.fillStyle = k.vurgu || k.fg || "white"; c.beginPath();',
    '    if (c.roundRect) c.roundRect(ux, uy, uw, uh, uh / 2); else c.rect(ux, uy, uw, uh);',
    '    c.fill(); c.fillStyle = k.vurguUstu || k.bg || "black"; c.fillText(us, y.w / 2, uy + uh / 2, uw - 48 * u);',
    '  }',
    '  var bo = kb ? 64 : 72, by = H(kb ? 0.12 : 0.3), ws = String(bas).split(" "), cu = "";',
    '  yaz("", 0, 0, bo); n = bas ? 1 : 0;',
    '  for (i = 0; i < ws.length; i++) { var dn = cu ? cu + " " + ws[i] : ws[i]; if (c.measureText(dn).width > g.w && cu) { n++; cu = ws[i]; } else cu = dn; }',
    '  yazi(bas, by, bo);',
    '  yazi(alt, by + (n ? Math.min(n, 5) * bo * 1.2 + 28 : 0) * u, kb ? 44 : 52);',
  ];
  const ykOnbellek = new Map();
  /* yedekKod(bicim, duzen, no) → o sahne için kod (aynı girdi aynı dizgi; önbellekli). Deneme biçimi değilse YEDEK_KOD. vpux33: konu × madde
     kendi dalı (no: madde sırası, 1…; yoksa numarasız); vpux42: konu × an kendi dalı (ykAn; numarasız); konu'nun öteki düzenleri YEDEK_KOD */
  function yedekKod(b, d, no) {
    const has = (o, x) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(o, x);
    if (b === 'konu' && d === 'madde') {
      const n = Number.isInteger(no) && no > 0 && no < 100 ? no : 0, an = 'konu|madde|' + n;
      if (!ykOnbellek.has(an)) ykOnbellek.set(an, ykKur(ykMadde(n)));
      return ykOnbellek.get(an);
    }
    if (b === 'konu' && d === 'an') {
      if (!ykOnbellek.has('konu|an')) ykOnbellek.set('konu|an', ykKur(ykAn()));
      return ykOnbellek.get('konu|an');
    }
    const bc = has(YK_DAL, b) ? b : '', dz = has(YK_GRUP, d) ? d : '';
    const an = bc + '|' + dz;
    if (ykOnbellek.has(an)) return ykOnbellek.get(an);
    const dal = bc ? YK_DAL[bc].find(x => x.kosul(dz || '?')) : null;
    let kod;
    if (!bc || (!dz && !dal)) kod = YEDEK_KOD;
    else {
      const genel = dal && dal.tam ? [] : ykZincir(dz ? (YK_GRUP[dz] ? [YK_GRUP[dz]] : []) : Object.keys(YK_GENEL));
      kod = ykKur((dal ? dal.satir.concat(genel.length ? ['if (z) return;'] : []) : []).concat(genel));
    }
    ykOnbellek.set(an, kod);
    return kod;
  }
  /* sahne verisinden biçim ve düzen (sunucu proSahneVeri: veri.pro.bicim, veri.pro.duzen) */
  const sahnePro = s => { const p = s && s.veri && s.veri.pro; return p && typeof p === 'object' ? p : {}; };
  const sahneYedek = (s, no) => { const p = sahnePro(s); return yedekKod(typeof p.bicim === 'string' ? p.bicim : '', typeof p.duzen === 'string' ? p.duzen : '', no); };
  /* vpux33: konu biçiminde madde sahnelerinin sırası (sunucu kuralıyla aynı: ilk ve son sahne madde sayılmaz) → Map(id → 1…) */
  function maddeNo(L) {
    const m = new Map();
    let n = 0;
    (Array.isArray(L) ? L : []).forEach(s => {
      const p = sahnePro(s), son = Number.isInteger(p.toplam) && p.sira === p.toplam - 1;
      if (s && typeof s.id === 'string' && p.bicim === 'konu' && p.duzen === 'madde' && p.sira !== 0 && !son) m.set(s.id, ++n);
    });
    return m;
  }
  /* vpux33 (YOL vpux3 vpux33-3): yönetmenin yorumu — proje.kanca_tur (yalnız bilinen B2B aile; "oyun" gösterilmez) ve proje.brif'ten kitle
     ile açı. Biçimce süzülür: düz metin, kontrol karakteri ve fazla boşluk atılır, sunucu sınırını (kitle 60, açı 80 kod noktası) aşan alan
     gösterilmez. Arayüz plan kartında ve sonuç Ayrıntılar'ında kullanır; alan yoksa (eski proje) null. */
  const KANCA_ID = Object.freeze(['liste', 'hata', 'atliyor', 'keske', 'karsi_sezgi', 'gizli_bedel', 'kimlik', 'senaryo', 'once_sonra', 'tek_degisiklik', 'soru',
    'kontrol', 'perde_arkasi', 'karsilastirma', 'rakam', 'uyari']);
  const BRIF_MAX = Object.freeze({ kitle: 60, aci: 80 });
  function yorum(proje) {
    const p = proje && typeof proje === 'object' && !Array.isArray(proje) ? proje : null;
    if (!p) return null;
    const kanca = typeof p.kanca_tur === 'string' && KANCA_ID.indexOf(p.kanca_tur) >= 0 ? p.kanca_tur : null;
    const b = p.brif && typeof p.brif === 'object' && !Array.isArray(p.brif) ? p.brif : {};
    const tek = (v, n) => {
      if (typeof v !== 'string') return '';
      const t = v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]+/g, ' ').replace(/\s+/g, ' ').trim();
      return Array.from(t).length <= n ? t : '';
    };
    const kitle = tek(b.kitle, BRIF_MAX.kitle), aci = tek(b.aci, BRIF_MAX.aci);
    return kanca || kitle || aci ? { kanca, kitle, aci } : null;
  }

  /* ---- TR/EN metinler (aynı anahtarlar; parite testi). vpux24: email_unverified, pro_mesgul, refused, bad_input arayüzde koda göre
     başlık alır (aivideo-pro-arayuz.js BASLIK_KOD); metin başlığı tekrar etmez ---- */
  const HATA = {
    tr: {
      not_found: 'Viral Pro bu hesapta açık değil.',
      login_required: 'Viral Pro için giriş yapman gerekiyor.',
      email_unverified: 'Doğrulama e-postasını Ayarlar sayfasından yeniden gönderebilirsin.',
      bad_input: '3 ile 2000 karakter arasında bir anlatım yaz.',
      migration_pending: 'Pro altyapısı henüz hazır değil. Biraz sonra yeniden dene.',
      pro_mesgul: 'Aynı anda tek Pro video hazırlanabilir.',
      pro_gunluk: 'Bugünkü Pro video sınırına ulaştın. Sınırın her gece 00:00’da (Türkiye saati) sıfırlanır.',
      tavan: 'Viral Pro bugünlük dolu; bu senin kişisel sınırın değil. Kapasite her gece 00:00’da (Türkiye saati) yenilenir.',
      tavan_video: 'Bu video için bütçe tavanı doldu; elimizdeki en iyi sürüm gösteriliyor.',
      kilit: 'Bu iş başka bir sekmede ilerliyor. Birkaç dakika sonra yeniden dene.',
      durum: 'İş beklenen aşamada değil; durum yeniden okunuyor.',
      tur_sira: 'Tur sırası kaydı; iş son kaydedilen turdan sürecek.',
      suruyor: 'Yönetmen hâlâ planı yazıyor. Birkaç dakika sonra sayfayı yenile.',
      adim_suruyor: 'Önceki adım hâlâ sürüyor. Birkaç dakika sonra sayfayı yenile; iş kaldığı yerden sürer.',
      deneme_yok: 'Bu iş için ücretsiz yeniden deneme hakkı yok.',
      sahne_yok: 'Sahne bulunamadı.',
      imza: 'Sayfa doğrulaması tutmadı. Yeniden dene.',
      ariza: 'Bu iş bir sorun yüzünden yarıda kaldı.',
      llm_busy: 'Model şu anda yoğun. Birkaç dakika sonra yeniden dene.',
      llm_timeout: 'Model zamanında yanıt vermedi. Yeniden dene.',
      llm_fail: 'Model yanıtı alınamadı. Yeniden dene.',
      refused: 'Anlatımı değiştirip yeniden dene.',
      server: 'Sunucu hatası. Biraz sonra yeniden dene.',
      ag: 'Bağlantı koptu. İnternetini kontrol edip yeniden dene.',
      iptal: 'Pro video iptal edildi.',
      temas: 'Sahneler tarayıcıda çizilemedi. Sayfayı yenileyip yeniden dene.',
      genel: 'Beklenmedik bir hata oluştu. Yeniden dene.',
    },
    en: {
      not_found: 'Viral Pro is not enabled for this account.',
      login_required: 'Please sign in to use Viral Pro.',
      email_unverified: 'You can resend the verification email from Settings.',
      bad_input: 'Write a description between 3 and 2000 characters.',
      migration_pending: 'Pro is not ready yet. Please try again shortly.',
      pro_mesgul: 'Only one Pro video can be prepared at a time.',
      pro_gunluk: 'You have reached today’s Pro video limit. It resets every night at midnight Turkey time (21:00 UTC).',
      tavan: 'Viral Pro is full for today; this is not your personal limit. Capacity renews every night at midnight Turkey time (21:00 UTC).',
      tavan_video: 'This video reached its budget cap; showing the best version so far.',
      kilit: 'This job is progressing in another tab. Try again in a few minutes.',
      durum: 'The job is not at the expected step; reloading its state.',
      tur_sira: 'Round order shifted; the job will continue from the last saved round.',
      suruyor: 'The director is still writing the plan. Reload the page in a few minutes.',
      adim_suruyor: 'The previous step is still running. Reload the page in a few minutes; the job continues where it left off.',
      deneme_yok: 'There is no free retry left for this job.',
      sahne_yok: 'Scene not found.',
      imza: 'Page verification failed. Please try again.',
      ariza: 'This job stopped partway because of a problem.',
      llm_busy: 'The model is busy right now. Try again in a few minutes.',
      llm_timeout: 'The model did not respond in time. Please try again.',
      llm_fail: 'Could not get a model response. Please try again.',
      refused: 'Change the description and try again.',
      server: 'Server error. Please try again shortly.',
      ag: 'Connection lost. Check your internet and try again.',
      iptal: 'Pro video cancelled.',
      temas: 'Scenes could not be drawn in the browser. Reload the page and try again.',
      genel: 'Something unexpected happened. Please try again.',
    },
  };
  const ADIM = {
    tr: { yonet: 'Yönetmen planı yazıyor', sahne: 'Sahneler hazırlanıyor', temas: 'Sahneler çiziliyor', imza: 'Kareler kontrol ediliyor',
      elestiri: 'Eleştirmen inceliyor', son: 'Son video hazırlanıyor', bitti: 'Hazır', devam: 'Kaldığın yerden sürüyor',
      bekle: 'Önceki adım bitiyor, bekleniyor', onarim: 'Plan biçimin kurallarına göre düzeltiliyor', onar: 'Sorunlu sahneler yeniden yazılıyor',
      yeniciz: 'Yeni sahneler çiziliyor' },
    en: { yonet: 'Director is writing the plan', sahne: 'Preparing the scenes', temas: 'Drawing the scenes', imza: 'Checking the frames',
      elestiri: 'Critic is reviewing', son: 'Preparing the final video', bitti: 'Ready', devam: 'Resuming where you left off',
      bekle: 'Waiting for the previous step to finish', onarim: 'Fixing the plan to fit the format’s rules', onar: 'Rewriting the scenes that had problems',
      yeniciz: 'Drawing the new scenes' },
  };
  const MESAJ = {
    tr: {
      yonet: ['Yönetmen hikâyeyi sahnelere bölüyor.', 'Kanca, akış ve kapanış planlanıyor.', 'Plan neredeyse hazır; sahneler sırada.'],
      sahne: ['Her sahne tek tek kuruluyor.', 'Karakterler, balonlar ve geçişler yerleşiyor.', 'Sahneler son kez gözden geçiriliyor.'],
      temas: ['Sahneler tarayıcında kare kare çiziliyor.'],
      imza: ['Çizilen kareler kontrol ediliyor.'],
      elestiri: ['Eleştirmen kareleri tek tek inceliyor.', 'Okunurluk ve tempo puanlanıyor.', 'Düzeltmeler bir sonraki tura işleniyor.'],
      son: ['Son dokunuşlar yapılıyor.'],
      bekle: ['Bu iş başka bir sekmede ya da kopan bağlantıda sürüyordu; o adımın bitmesini bekliyoruz.'],
      onarim: ['İlk plan biçimin kurallarına tam uymadı; yönetmen planı bir kez daha yazıyor.', 'Düzeltilen plan kontrol edilecek; uyarsa sahnelere geçilir.'],
      onar: ['Bazı sahneler baştan yazılıyor; eleştirmen yeni hâllerine bakacak.', 'Yeni sahneler birazdan yeniden çizilecek.'],
      yeniciz: ['Baştan yazılan sahneler tarayıcında çiziliyor.'],
    },
    en: {
      yonet: ['The director is splitting the story into scenes.', 'Planning the hook, flow and ending.', 'The plan is almost ready; scenes are next.'],
      sahne: ['Each scene is being built one by one.', 'Placing characters, bubbles and transitions.', 'Giving the scenes a final look.'],
      temas: ['Your browser is drawing the scenes frame by frame.'],
      imza: ['Checking the drawn frames.'],
      elestiri: ['The critic is reviewing every frame.', 'Scoring readability and pacing.', 'Fixes go into the next round.'],
      son: ['Final touches.'],
      bekle: ['This job was running in another tab or a dropped connection; waiting for that step to finish.'],
      onarim: ['The first plan didn’t fully follow the format’s rules; the director is writing it once more.', 'The fixed plan gets checked next; if it fits, scenes start.'],
      onar: ['A few scenes are being rewritten; the critic will review the new versions.', 'The new scenes will be drawn again in a moment.'],
      yeniciz: ['Your browser is drawing the rewritten scenes.'],
    },
  };

  /* vpux28 (N2.3): sahne aşamasında biçime göre insan mesajı (biçim yönetmenin planından gelir; Otomatik'te modelin seçtiği). Her biçimde
     genel listeyle aynı sayıda (3) cümle, TR/EN eş; jargon yok. Diğer aşamalar biçimden bağımsız (genel MESAJ). vpux31a: konu (kanca → maddeler → kapanış). */
  const MESAJ_BICIM = {
    tr: {
      ikili_sec: ['Seçenek kartları tek tek kuruluyor.', 'Her seçeneğin cevap sahnesi hazırlanıyor.', 'Kapanış ve takip çağrısı yerleşiyor.'],
      sohbet: ['Mesaj balonları sırayla yerleşiyor.', 'Yazışmanın temposu ayarlanıyor.', 'Sohbetin kapanışı hazırlanıyor.'],
      burc_izgara: ['12 burç ızgaraya yerleşiyor.', 'Her burcun tepkisi hazırlanıyor.', 'Kapanış ve yorum çağrısı yerleşiyor.'],
      ilk_ne_gordun: ['Algı resmi kuruluyor.', 'Her olası cevabın sahnesi hazırlanıyor.', 'Kapanış ve yorum çağrısı yerleşiyor.'],
      test: ['Seçenekler kuruluyor.', 'Merak sahnesi hazırlanıyor.', 'Cevabın sonraki videoda geleceğini söyleyen kapanış yerleşiyor.'],
      konu: ['Kanca ve açılış karesi kuruluyor.', 'Her madde kendi sahnesine yerleşiyor.', 'Kapanış ve takip çağrısı yerleşiyor.'],
    },
    en: {
      ikili_sec: ['Building the choice cards one by one.', 'Preparing an answer scene for each choice.', 'Placing the ending and the call to follow.'],
      sohbet: ['Placing the chat bubbles in order.', 'Tuning the pace of the conversation.', 'Preparing how the chat ends.'],
      burc_izgara: ['Placing the 12 signs on the grid.', 'Preparing each sign’s reaction.', 'Placing the ending and the call to comment.'],
      ilk_ne_gordun: ['Building the illusion image.', 'Preparing a scene for each possible answer.', 'Placing the ending and the call to comment.'],
      test: ['Setting up the choices.', 'Preparing the suspense scene.', 'Placing the ending that says the answer comes in the next video.'],
      konu: ['Building the hook and the opening frame.', 'Placing each point on its own scene.', 'Placing the ending and the call to follow.'],
    },
  };
  /* vpux42: konu biçiminde "an" düzenli anlatı yapıları (sunucu YAPI_KURAL düzeni an: gün akışı, perde arkası, hikâye, öncesi-sonrası, POV, beklenti/gerçek)
     sahne aşamasında maddeden değil anlardan söz eder (yapi verilmezse ya da madde yapısıysa bugünkü konu cümleleri) */
  const AN_YAPI = Object.freeze(['gun_akisi', 'perde_arkasi', 'hikaye', 'once_sonra', 'pov', 'beklenti_gercek']);
  const MESAJ_AN = {
    tr: ['Kanca ve açılış karesi kuruluyor.', 'Anlar sırayla kendi sahnelerine yerleşiyor.', 'Kapanış ve takip çağrısı yerleşiyor.'],
    en: ['Building the hook and the opening frame.', 'Placing each moment on its own scene, in order.', 'Placing the ending and the call to follow.'],
  };
  function mesajListe(adim, bicim, en, yapi) {
    if (adim === 'sahne' && bicim === 'konu' && AN_YAPI.indexOf(yapi) >= 0) return MESAJ_AN[en ? 'en' : 'tr'];
    const b = adim === 'sahne' && typeof bicim === 'string' ? MESAJ_BICIM[en ? 'en' : 'tr'][bicim] : null;
    if (Array.isArray(b) && b.length && Object.prototype.hasOwnProperty.call(MESAJ_BICIM.tr, bicim)) return b;
    const l = MESAJ[en ? 'en' : 'tr'][adim];
    return Array.isArray(l) ? l : [];
  }
  const planBicim = p => (p && typeof p === 'object' && typeof p.bicim === 'string' && KOD_RE.test(p.bicim) ? p.bicim : null);
  const planYapi = p => (p && typeof p === 'object' && p.bicim === 'konu' && typeof p.yapi === 'string' && KOD_RE.test(p.yapi) ? p.yapi : null);
  function metin(tablo, en, k) { const t = tablo[en ? 'en' : 'tr']; return t[k] || t.genel || ''; }
  function hataMetni(kod, en) { return metin(HATA, en, HATA.tr[kod] ? kod : 'genel'); }

  function ProHata(kod, http, ek, en) {
    const e = new Error(String(kod || 'genel'));
    e.name = 'ProHata';
    e.kod = String(kod || 'genel');
    e.http = Number(http) || 0;
    e.ek = ek && typeof ek === 'object' ? ek : {};
    e.metin = hataMetni(e.kod, en);
    e.is_id = typeof e.ek.is_id === 'string' ? e.ek.is_id : null;
    return e;
  }

  /* NDJSON okuyucu: {"t":"bekle"} satırları canlı tutma (cb), son satır {"t":"son"|"hata", durum, ...govde}.
     govde.durum (iş durumu dizgisi) HTTP durumunu ezer: http sayısı yalnız sayı olduğunda alınır. */
  async function ndjsonOku(yanit, bekleCb) {
    let son = null;
    const isle = satir => {
      const s = satir.trim();
      if (!s) return;
      let o;
      try { o = JSON.parse(s); } catch (e) { return; }
      if (!o || typeof o !== 'object') return;
      if (o.t === 'bekle') { if (bekleCb) { try { bekleCb(o); } catch (e) { /* arayüz */ } } return; }
      if (o.t === 'son' || o.t === 'hata') son = o;
    };
    const govde = yanit && yanit.body;
    if (govde && typeof govde.getReader === 'function' && typeof TextDecoder === 'function') {
      const r = govde.getReader(), dec = new TextDecoder();
      let tampon = '';
      for (;;) {
        const { value, done } = await r.read();
        if (done) break;
        tampon += dec.decode(value, { stream: true });
        let i;
        while ((i = tampon.indexOf('\n')) >= 0) { isle(tampon.slice(0, i)); tampon = tampon.slice(i + 1); }
      }
      tampon += dec.decode();
      isle(tampon);
    } else {
      const tum = await yanit.text();
      tum.split('\n').forEach(isle);
    }
    if (!son) throw ProHata('ag', 0);
    const t = son.t, http = typeof son.durum === 'number' ? son.durum : (t === 'son' ? 200 : 500);
    const o = Object.assign({}, son);
    delete o.t;
    if (typeof o.durum === 'number') delete o.durum;
    return { tamam: t === 'son' && o.ok !== false, http, govde: o };
  }

  function kabukProje(proje) {
    const p = proje && typeof proje === 'object' ? proje : {}, pl = p.palet && typeof p.palet === 'object' ? p.palet : {};
    const palet = {};
    if (pl.zemin) palet.bg = pl.zemin;
    if (pl.metin) palet.fg = pl.metin;
    if (pl.vurgu) palet.vurgu = pl.vurgu;
    if (pl.ikincil) palet.ikincil = pl.ikincil;
    return { w: KABUK.w, h: KABUK.h, fps: KABUK.fps, tohum: Number.isInteger(p.tohum) ? p.tohum >>> 0 : 1, palet,
      guvenli: Object.assign({}, KABUK.guvenli), dil: p.dil === 'en' ? 'en' : 'tr' };
  }
  function sahneListe(L) {
    const S = (Array.isArray(L) ? L : []).filter(s => s && typeof s.id === 'string'), no = maddeNo(S);
    return S.map(s => ({
      id: s.id, sure: Number(s.sure) > 0 ? Number(s.sure) : 3, veri: s.veri && typeof s.veri === 'object' ? s.veri : {},
      kod: typeof s.kod === 'string' && s.kod ? s.kod : sahneYedek(s, no.get(s.id)), yedek: !(typeof s.kod === 'string' && s.kod),
    }));
  }

  /* vpux214: /pro/is okumasından sonuç nesnesi (ilerlet'in bitti/taslak dalıyla aynı alanlar; acilis ve Projeler açılışı). Denetim taslağında
     proje metni ve sahne taşınmaz (vpux23). dntYedek: bu koşunun yönetmen yanıtındaki kodlar (eski sunucu) */
  function sonucKur(is_id, d, dntYedek) {
    const ek = Object.assign(sonucEk(d), girdiEk(d)), tur = Number(d && d.tur_no) || 0, tur_max = Number(d && d.tur_max) || 0;
    const proje = d && d.proje;
    if (denetimMi(d && d.durum, ek)) {
      const bc = proje && typeof proje.bicim === 'string' && KOD_RE.test(proje.bicim) ? proje.bicim : null;
      return Object.assign({ is_id, durum: d.durum, proje: { bicim: bc }, kabuk: kabukProje({ bicim: bc }), sahneler: [], tur, tur_max }, ek,
        { denetim_kodlari: denetimKodlari(Array.isArray(d.denetim_kodlari) ? d.denetim_kodlari : dntYedek) });
    }
    const md = metinDuzen(d);
    return Object.assign({ is_id, durum: d.durum, proje, kabuk: kabukProje(proje), sahneler: sahneListe(d.sahneler), tur, tur_max }, ek, md ? { metin_duzen: md } : {});
  }

  function olustur(o) {
    o = o || {};
    const en = !!o.en;
    const api0 = String(o.api || '').replace(/\/+$/, '');
    const getir = o.fetch || (typeof fetch === 'function' ? (u, i) => fetch(u, i) : null);
    const jeton = typeof o.jeton === 'function' ? o.jeton : () => null;
    const simdi = typeof o.simdi === 'function' ? o.simdi : () => Date.now();
    const olayCb = typeof o.olay === 'function' ? o.olay : () => {};
    const depo = o.depo || null;
    const aralik = Number(o.mesajAralik) > 0 ? Number(o.mesajAralik) : MESAJ_ARALIK;
    const Pro = () => o.Pro || kok.SmcAvPro;
    /* vpux35a: sayfa gizli mi (yoklama aralığı); test için o.gizli */
    const gizliMi = typeof o.gizli === 'function' ? o.gizli
      : () => { try { return !!(kok.document && kok.document.visibilityState === 'hidden'); } catch (e) { return false; } };
    /* sira/sus: iptal edilen koşu henüz kapanmadan yeni koşu istenirse yeni koşu onun bitmesini bekler; eski koşunun
       geç olayları (ör. 'iptal' hatası) susturulur, yeni koşunun ekranını ezmez. */
    const D = { calisiyor: false, adim: '', tur: 0, tur_max: 0, is_id: null, sahneI: 0, sahneN: 0, iptal: false, ac: null,
      mesajSon: -Infinity, mesajAdim: '', mesajSay: {}, sonuc: null, hata: null, bekleSay: 0, onceki: null, sira: false, siraIptal: false, sus: false,
      dntKod: null, bicim: null, yapi: null, planOlay: false, yonetBekle: 0, kuyruk: false, kuyrukMs: 0, arka: false, arkaMs: 0, arkaDurgun: false, arkaIz: 0, arkaDon: 0, arkaYok: 0,
      ara: false, ilkDurum: null, elestiriArka: false };   // vpux37: ara = 'ara' olayı bu koşuda gitti; ilkDurum = koşunun ilk /pro/is durumu; elestiriArka = turun eleştirisi kuyrukta   // dntKod: bu koşunun yönetmen yanıtındaki denetim kodları (eski sunucu yedeği); bicim: planın biçimi (mesaj tablosu); planOlay: bu koşuda 'is' gitti
    const uyku = typeof o.uyku === 'function' ? o.uyku : ms => new Promise(coz => {
      const sinyal = D.ac && D.ac.signal;
      const t = setTimeout(coz, ms);
      if (sinyal) sinyal.addEventListener('abort', () => { clearTimeout(t); coz(); }, { once: true });
    });

    function olayZorla(tip, veri) { try { olayCb(tip, veri); } catch (e) { /* arayüz hatası sürücüyü durdurmaz */ } }
    function olay(tip, veri) { if (!D.sus) olayZorla(tip, veri); }
    /* AX7 C05-2: 90 sn aralığı yalnız aynı aşama içinde; aşama değişince yeni aşamanın mesajı hemen yazılır (eski aşamanın
       cümlesi yeni aşamanın yanında kalmaz). Mesajı olmayan adım (devam, bitti) son mesaj aşamasını değiştirmez. */
    function mesajDene(adim) {
      const t = simdi();
      if (adim === D.mesajAdim && t - D.mesajSon < aralik) return;
      const liste = mesajListe(adim, D.bicim, en, D.yapi);
      if (!liste.length) return;
      const n = D.mesajSay[adim] || 0;
      D.mesajSay[adim] = n + 1;
      D.mesajSon = t; D.mesajAdim = adim;
      olay('mesaj', { metin: liste[n % liste.length], adim });
    }
    function adim(a, ek) {
      D.adim = a;
      olay('adim', Object.assign({ adim: a, metin: metin(ADIM, en, a), tur: D.tur, tur_max: D.tur_max, is_id: D.is_id,
        sahne_i: D.sahneI, sahne_n: D.sahneN }, ek || {}));
      mesajDene(a);
    }
    /* vpux214 (Y2): kayıt = [{ is_id, zaman }] en yeni başta, en çok DEPO_MAX; geçersiz/24 saati geçen satır okurken düşer (kalan yeniden
       yazılır). Eski tek nesne biçimi ({ is_id, zaman }) tek satırlık liste sayılır. */
    function depoListe() {
      if (!depo) return [];
      let v = null, ham = null;
      try { ham = depo.getItem(DEPO_ANAHTAR); v = JSON.parse(ham || 'null'); } catch (e) { v = null; }
      const l = (Array.isArray(v) ? v : v && typeof v === 'object' ? [v] : []).filter((x, i, a) => x && typeof x.is_id === 'string' && IS_RE.test(x.is_id)
        && simdi() - Number(x.zaman) < DEPO_OMUR && a.findIndex(y => y && y.is_id === x.is_id) === i)
        .sort((a, b) => Number(b.zaman) - Number(a.zaman)).slice(0, DEPO_MAX).map(x => ({ is_id: x.is_id, zaman: Number(x.zaman) }));
      if (ham != null && (!Array.isArray(v) || l.length !== v.length)) depoYazL(l);
      return l;
    }
    function depoYazL(l) {
      if (!depo) return;
      try { if (l.length) depo.setItem(DEPO_ANAHTAR, JSON.stringify(l)); else depo.removeItem(DEPO_ANAHTAR); } catch (e) { /* özel kip */ }
    }
    function depoYaz(is_id) { depoYazL([{ is_id, zaman: simdi() }].concat(depoListe().filter(x => x.is_id !== is_id)).slice(0, DEPO_MAX)); }
    function depoSil(is_id) {   // yalnız o iş; öteki sekmenin işi kalır
      if (!depo || !is_id) return;
      const l = depoListe();
      if (l.some(x => x.is_id === is_id)) depoYazL(l.filter(x => x.is_id !== is_id));
    }
    function depoOku() { const l = depoListe(); return l.length ? l[0].is_id : null; }
    function kontrol() { if (D.iptal) throw ProHata('iptal', 0, null, en); }

    async function istek(yol, govde, s) {
      s = s || {};
      if (!s.bagimsiz) kontrol();
      if (!getir || !api0) throw ProHata('ag', 0, null, en);
      const h = {};
      const tk = jeton();
      if (tk) h.authorization = 'Bearer ' + tk;
      h['content-type'] = s.ham ? 'image/png' : 'application/json';
      const init = { method: 'POST', headers: h, body: s.ham ? govde : JSON.stringify(govde), credentials: 'omit', cache: 'no-store' };
      if (D.ac && !s.bagimsiz) init.signal = D.ac.signal;
      if (s.keepalive) init.keepalive = true;   // vpux214: sayfadan çıkarken bekleyen silme gider
      let yanit;
      try { yanit = await getir(api0 + yol, init); } catch (e) { throw ProHata(D.iptal && !s.bagimsiz ? 'iptal' : 'ag', 0, null, en); }
      if (!s.bagimsiz) kontrol();
      let r;
      const ct = (yanit.headers && typeof yanit.headers.get === 'function' && yanit.headers.get('content-type')) || '';
      try {
        if (yanit.status === 200 && /ndjson/i.test(ct)) {
          /* vpux211 (B2.3): yönetmen onarım turu — sunucu bekle satırında onarim: 1 → 'onarim' adımı (bir kez; yalnız yönetmen akışında) */
          /* vpux44: imza adımında onarim: 1 = sunucunun kalite kapısı sahneleri yeniden yazıyor → 'onar' (bir kez) */
          r = await ndjsonOku(yanit, b => { if (b && b.onarim && D.adim === 'yonet') adim('onarim'); else if (b && b.onarim && D.adim === 'imza') adim('onar'); olay('bekle', b); mesajDene(D.adim); });
        } else {
          let j = null;
          try { j = await yanit.json(); } catch (e) { j = null; }
          r = { tamam: !!yanit.ok && !!j && j.ok !== false, http: yanit.status, govde: j || {} };
        }
      } catch (e) {
        if (e && e.name === 'ProHata') throw e;
        throw ProHata(D.iptal && !s.bagimsiz ? 'iptal' : 'ag', 0, null, en);
      }
      if (!s.bagimsiz) kontrol();
      if (!r.tamam) throw ProHata(r.govde.error || (r.http === 404 ? 'not_found' : 'server'), r.http, r.govde, en);
      return r.govde;
    }

    async function isOku(is_id) { return istek(YOL.is, { is_id }); }
    /* vpux219: koşudan bağımsız GET (iptal sinyali yok); 10 sn zaman aşımı */
    let markaP = null;
    function markaOku() {
      return (async () => {
        if (!getir || !api0) throw ProHata('ag', 0, null, en);
        const h = { accept: 'application/json' }, tk = jeton();
        if (tk) h.authorization = 'Bearer ' + tk;
        const init = { method: 'GET', headers: h, credentials: 'omit', cache: 'no-store' };
        let ac = null, z = null;
        if (typeof AbortController === 'function') { ac = new AbortController(); init.signal = ac.signal; z = setTimeout(() => { try { ac.abort(); } catch (e) { /* yok */ } }, SES_SURE); }
        try {
          let y;
          try { y = await getir(api0 + SES_YOL, init); } catch (e) { throw ProHata('ag', 0, null, en); }
          let j = null;
          try { j = await y.json(); } catch (e) { j = null; }
          if (!y.ok || !j || j.ok === false) throw ProHata((j && j.error) || (y.status === 401 ? 'login_required' : 'server'), y.status, null, en);
          return markaOzet('voice' in j ? j.voice : null);
        } finally { if (z) clearTimeout(z); }
      })();
    }
    const yokMu = e => !!e && e.kod === 'not_found';   // gövdesiz 404 istek()'te zaten not_found; başka kodlu 404 silinmiş sayılmaz
    /* vpux214: koşudan bağımsız okuma (açılış, Projeler); boşta ise sonuç ve iş kimliği temizle/yeniVideo için tutulur */
    async function sonucOku(is_id) {
      const d = await istek(YOL.is, { is_id }, { bagimsiz: true });
      if (SON_DURUM.indexOf(d && d.durum) < 0) return { is_id, bitmedi: true, durum: d && typeof d.durum === 'string' ? d.durum : '' };
      const r = sonucKur(is_id, d);
      if (!D.calisiyor) { D.is_id = is_id; D.sonuc = r; D.hata = null; }
      return r;
    }

    /* 'suruyor' sonrası sınırlı bekleme: hak kaldıysa ayrı adım iletisi + uyku; hak bittiyse 'adim_suruyor' */
    async function suruyorBekle(is_id) {
      if (D.bekleSay >= BEKLE_UST) throw ProHata('adim_suruyor', 409, { is_id }, en);
      D.bekleSay++;
      adim('bekle', { bekle_i: D.bekleSay, bekle_n: BEKLE_UST });
      await uyku(BEKLE_MS);
      kontrol();
    }

    /* vpux34: iş başka sekmede/kopan bağlantıda yönetmen aşamasında. Bekle + /pro/is yeniden okunur (ilerlet); yönetmen bitince sahneye geçer,
       kesildiyse sunucu işi arızayla kapatır. Sınır aşılırsa (sunucu kapatmadıysa) eski 'suruyor' metni */
    async function yonetmenBekle(is_id) {
      if (D.yonetBekle >= YONET_BEKLE_UST) throw ProHata('suruyor', 0, { is_id }, en);
      D.yonetBekle++;
      if (D.adim !== 'yonet') adim('yonet');
      await uyku(BEKLE_MS);
      kontrol();
    }

    /* vpux35a: yönetmen kuyrukta (bu koşu başlattı). Kısa aralıklı yoklama; gizli sayfada 15 sn'ye dek uyur ama görünür olunca sonraki 3 sn'de
       okur. Bekleme cümlesi aşama kuralıyla (90 sn). Üst sınır aşılırsa (sunucu kapatmadıysa) eski 'suruyor' metni */
    async function yokla() {
      let ms = 0;
      do { await uyku(KUYRUK_MS); ms += KUYRUK_MS; kontrol(); } while (gizliMi() && ms < KUYRUK_GIZLI_MS);
      return ms;
    }
    async function kuyrukBekle(is_id) {
      if (D.kuyrukMs >= KUYRUK_UST_MS) throw ProHata('suruyor', 0, { is_id }, en);
      if (D.adim !== 'yonet') adim('yonet');
      D.kuyrukMs += await yokla();
      mesajDene(D.adim);
    }

    /* vpux35b: sahneler sunucuda kuyrukta (/pro/is arka: true). Sayaç yanıttaki yazılmış sahne sayısı (kod ya da yedek); yeni sahne yazıldıkça
       adım olayı gider ve durgunluk sayacı sıfırlanır. Yoklama kuyruk yönetmeniyle aynı aralıkta (uyku toplamı sayılır, saat değil). Durgunluk
       ARKA_DURGUN_MS'i geçerse bu koşu kalan sahneleri bugünkü yoldan ister (arkaDurgun); sonsuz bekleme yok */
    async function sahneBekle(is_id, d) {
      const l = Array.isArray(d.sahneler) ? d.sahneler : [];
      const hazir = l.filter(x => x && (x.kod || x.yedek)).length;
      const iz = l.reduce((t, x) => t + (x && Number(x.deneme) > 0 ? Number(x.deneme) : 0), 0);   // inceleme 1: yeni deneme de ilerleme
      const ilk = D.adim !== 'sahne';
      if (ilk || hazir > D.sahneI || iz > D.arkaIz) D.arkaMs = 0;
      D.arkaIz = iz;
      if (ilk || hazir !== D.sahneI || l.length !== D.sahneN) { D.sahneN = l.length; D.sahneI = hazir; adim('sahne'); }
      if (D.arkaMs >= ARKA_DURGUN_MS) { D.arkaDurgun = true; olay('arka', { arka: false }); return; }
      D.arkaMs += await yokla();
      mesajDene(D.adim);
    }

    async function sahnelerYap(is_id, d) {
      const bekleyen = (d.sahneler || []).filter(s => s && !s.kod && !s.yedek);
      D.sahneN = (d.sahneler || []).length;
      D.sahneI = D.sahneN - bekleyen.length;
      for (const s of bekleyen) {
        adim('sahne');
        for (let k = 0; k < SAHNE_DENEME; k++) {
          let r;
          try { r = await istek(YOL.sahne, { is_id, sahne: s.id, akis: true }); } catch (e) {
            if (YENIDEN_OKU.indexOf(e.kod) >= 0) return;  // iş artık 'sahne' değil (taslak/tur): /pro/is yeniden okunur
            if (e.kod !== 'suruyor') throw e;
            /* vpux35b inceleme 1: sahneler kuyruktaydı, durgunlukta buraya dönüldü ama sunucu bu sahneyi hâlâ yazıyor → yoklamaya dön
               (kapatma uyarısı yeniden "sunucuda sürer"; 'başka sekme' bekleme cümlesi çıkmaz) */
            if (D.arka && D.arkaDurgun && D.arkaDon < ARKA_DON_UST) { D.arkaDon++; D.arkaDurgun = false; D.arkaMs = 0; olay('arka', { arka: true }); return; }
            /* bu sahneyi başka çağrı yazıyor: bekle → /pro/is → bittiyse sıradakine geç, değilse aynı sahneyi yeniden iste */
            await suruyorBekle(is_id);
            const g = await isOku(is_id);
            if (g.durum !== 'sahne') return;
            const gs = (Array.isArray(g.sahneler) ? g.sahneler : []).find(x => x && x.id === s.id);
            if (gs && (gs.kod || gs.yedek)) break;
            adim('sahne');
            k--;   // bekleme deneme sayılmaz; sınır BEKLE_UST
            continue;
          }
          D.bekleSay = 0;
          if (r.kod || r.yedek) break;
          if (typeof r.durum === 'string' && r.durum !== 'sahne') return;
        }
        D.sahneI++;
        olay('adim', { adim: 'sahne', metin: metin(ADIM, en, 'sahne'), tur: D.tur, tur_max: D.tur_max, is_id, sahne_i: D.sahneI, sahne_n: D.sahneN });
      }
    }

    /* vpux36: eleştiri kuyrukta. /pro/is { is_id, tur } yoklanır; tur işlendiyse elestiri.sonuc (= /pro/sayfa gövdesi) döner. Sunucu adımı açık
       tutarken (elestiri.acik) durgunluk sayılmaz. Durgunlukta ya da üst sınırda null (çağıran bugünkü yoldan gönderir); iş bu turu artık
       beklemiyorsa (başka sekme ilerletti, taslak, arıza, silindi) 'durum' → ilerlet yeniden okur. İnceleme 3: art arda ≤ YOKLAMA_HATA_UST
       geçici yoklama hatası yutulur (3.'sü atılır) */
    async function elestiriBekle(is_id, tur) {
      let durgun = 0, top = 0, hata = 0;
      for (;;) {
        const ms = await yokla();
        durgun += ms; top += ms;
        let g;
        try { g = await istek(YOL.is, { is_id, tur }); } catch (e) {
          if (!yoklamaGecici(e) || ++hata > YOKLAMA_HATA_UST) throw e;
          if (durgun >= ELESTIRI_DURGUN_MS || top >= KUYRUK_UST_MS) return null;
          continue;
        }
        hata = 0;
        const e = g && g.elestiri && typeof g.elestiri === 'object' ? g.elestiri : null;
        const n = Number(g && g.tur_no);
        if (n >= tur) {
          const so = e && e.sonuc && typeof e.sonuc === 'object' ? e.sonuc : null;
          if (n === tur && so && so.ok !== false && Number(so.tur) === tur) return so;
          throw ProHata('durum', 409, { is_id }, en);
        }
        if (!g || g.durum !== 'tur') throw ProHata('durum', 409, { is_id }, en);
        if (e && e.acik === true) durgun = 0;
        if (durgun >= ELESTIRI_DURGUN_MS || top >= KUYRUK_UST_MS) return null;
        mesajDene(D.adim);
      }
    }

    async function turYap(is_id, proje, L, tur_no) {
      const P = Pro();
      if (!P || typeof P.temasSayfasi !== 'function' || typeof P.sayfaOzet !== 'function') throw ProHata('temas', 0, null, en);
      const kabuk = kabukProje(proje);
      D.tur = tur_no + 1;
      D.cizilen = null;
      let ts, sha, im;
      /* vpux44: sunucu kapısı sahne yeniden yazdıysa (yeniden_ciz) aynı tur yeni kodla bir kez daha çizilir ('yeniciz' adımı: aşama listesi
         İnceleme'de kalır, geri gitmez) ve imza onar: 2 ile istenir (= kapının sonucunu çizdim; sunucu kapıyı yeniden açmaz, imzayı verir).
         Savunma: en çok 2 yeniden çizim (toplam 3); üçüncü istekte onar alanı gitmez. Kapı başka istekte sürüyorsa (kopan akış, öteki sekme)
         sunucu 409 suruyor döner: beklenir, iş hâlâ bu turdaysa aynı çizimle yeniden sorulur (kapı bittiyse sunucu yeniden_ciz ya da imza verir) */
      for (let cizim = 0; ; cizim++) {
        adim(cizim ? 'yeniciz' : 'temas');
        try {
          ts = await P.temasSayfasi(kabuk, L.map(s => ({ id: s.id, sure: s.sure, veri: s.veri, kod: s.kod })),
            { host: o.host || undefined, ilerleme: p => olay('ilerleme', { adim: 'temas', oran: p }) });
        } catch (e) { throw ProHata('temas', 0, null, en); }
        kontrol();
        if (!ts || !ts.blob) throw ProHata('temas', 0, null, en);
        sha = await P.sayfaOzet(ts.blob);
        adim('imza');
        const govde = Object.assign({ is_id, tur_no: D.tur, sha256: sha, kurallar: kuralOlc(ts) }, cizim < 2 ? { onar: cizim ? 2 : 1, akis: true } : {});
        for (;;) {
          try { im = await istek(YOL.imza, govde); break; } catch (e) {
            if (e.kod !== 'suruyor') throw e;
            await suruyorBekle(is_id);
            const g = await isOku(is_id);
            if (g.durum !== 'tur' || Number(g.tur_no) !== D.tur - 1) throw ProHata('durum', 409, { is_id }, en);
            adim('imza');
          }
        }
        if (!(im && im.yeniden_ciz === true && Array.isArray(im.sahneler))) break;
        const yeni = new Map(im.sahneler.filter(x => x && typeof x.id === 'string').map(x => [x.id, x])), no = maddeNo(L);
        L = L.map(s => {
          const y = yeni.get(s.id);
          if (!y) return s;
          const kod = typeof y.kod === 'string' && y.kod ? y.kod : null;
          return Object.assign({}, s, { kod: kod || sahneYedek(s, no.get(s.id)), yedek: !kod });
        });
        D.cizilen = L;   // ilerlet: bu turda puanlanan sürüm (önizleme)
      }
      adim('elestiri');
      const q = '?is=' + encodeURIComponent(is_id) + '&tur=' + D.tur + '&imza=' + encodeURIComponent(im.imza) + '&akis=1';
      let r, arka = true;   // vpux36: ilk gönderim arka=1 (sunucu eleştiriyi kuyruğa alabilir); kuyruk sonuçsuz kalırsa bugünkü yol
      for (;;) {
        try {
          r = await istek(YOL.sayfa + q + (arka ? '&arka=1' : ''), ts.blob, { ham: true });
          if (r && r.kuyrukta === true) {
            /* vpux37: eleştiri sunucuda kuyrukta (sekme kapansa da bu tur biter); arayüz kapatma uyarısını buna göre seçer */
            D.elestiriArka = true; olay('elestiri', { kuyruk: true });
            let k;
            try { k = await elestiriBekle(is_id, D.tur); } finally { D.elestiriArka = false; olay('elestiri', { kuyruk: false }); }
            if (k) { r = k; break; }
            arka = false; continue;
          }
          break;
        } catch (e) {
          if (e.kod !== 'suruyor') throw e;
          /* aynı turun eleştirisini başka çağrı yürütüyor: bekle → /pro/is; iş hâlâ bu turu bekliyorsa aynı sayfa + imza
             yeniden gönderilir (imza süresiz, yeniden çizim/yeni imza yok); iş ilerlediyse 'durum' → ilerlet yeniden okur */
          await suruyorBekle(is_id);
          const g = await isOku(is_id);
          if (g.durum !== 'tur' || Number(g.tur_no) !== D.tur - 1) throw ProHata('durum', 409, { is_id }, en);
          adim('elestiri');
        }
      }
      D.bekleSay = 0;
      olay('tur', { tur: D.tur, tur_max: D.tur_max, puan: r.puan, esik: r.esik, durum: r.durum, notlar: r.notlar, uygulanan: r.uygulanan });
      return r;
    }

    function sonYap(is_id, durum, proje, L, ek) {
      adim('bitti');
      const kabuk = kabukProje(proje);
      D.sonuc = Object.assign({ is_id, durum, proje, kabuk, sahneler: L, tur: D.tur, tur_max: D.tur_max }, ek || {});
      olay('son', D.sonuc);
      return D.sonuc;
    }

    /* vpux37: izlenebilir ara sonuç (sonuç nesnesinin alanları; durum 'tur', tur = biten tur). x: puan/eşik/hak kaynağı (/pro/is ya da tur yanıtı) */
    function araKur(is_id, proje, L, x, gEk, arkadan) {
      return Object.assign({ is_id, durum: 'tur', proje, kabuk: kabukProje(proje), sahneler: L, tur: D.tur, tur_max: D.tur_max }, sonucEk(x), gEk,
        { taslak_neden: null, ara: true, arkadan: !!arkadan });
    }

    /* kaydet (vpux34 inceleme 1): Projeler'den açılan, kayıtta olmayan iş ilk okumada süren üçlüdeyse (yonetmen/sahne/tur) kayda yazılır;
       arızalı/bitmiş iş yazılmaz (yoksa hata ekranı 24 saat her açılışta geri gelir) */
    async function ilerlet(is_id, kaydet) {
      D.is_id = is_id;
      let d = null, L = null, proje = null, gEk = {};
      for (let dongu = 0; dongu < DONGU_UST; dongu++) {
        kontrol();
        if (!d) {
          try { d = await isOku(is_id); } catch (e) {
            if (e.kod === 'not_found') depoSil(is_id);
            throw e;
          }
          if (kaydet) { kaydet = false; if (SUREN_DURUM.indexOf(d && d.durum) >= 0) depoYaz(is_id); }
          if (D.ilkDurum === null) D.ilkDurum = d && typeof d.durum === 'string' ? d.durum : '';
          if (d && d.arka === true && !D.arka) { D.arka = true; olay('arka', { arka: true }); }   // vpux35b: adımlar sunucuda kuyrukta (yalnız true; alan yoksa bugünkü yol)
          gEk = girdiEk(d);
          D.tur_max = Number(d.tur_max) || D.tur_max;
          D.tur = Number(d.tur_no) || 0;
          proje = d.proje;
          L = sahneListe(d.sahneler);
          if (planBicim(proje)) { D.bicim = planBicim(proje); D.yapi = planYapi(proje); }
          /* vpux28 (G16): kaldığı yerden sürmede plan kartı kayıtlı projeden kurulur (yönetmen yanıtı bu koşuda yok); biten sahneler işaretli */
          if (!D.planOlay && (d.durum === 'sahne' || d.durum === 'tur')) {
            D.planOlay = true;
            const hazir = (Array.isArray(d.sahneler) ? d.sahneler : []).filter(x => x && (x.kod || x.yedek)).length;
            olay('is', { is_id, proje, devam: !D.kuyruk, hazir });   // vpux35a: kuyrukta başlatılan koşunun planı yeni plan gibi (devam: false)
          }
        }
        const durum = d.durum;
        if (SON_DURUM.indexOf(durum) >= 0) {
          /* vpux23: denetim taslağında eski sunucu tam proje + sahne gönderse de çizilmez (sonucKur); vpux214: aynı kurucu acilis'te de */
          const r = sonucKur(is_id, d, D.dntKod);
          return sonYap(is_id, durum, r.proje, r.sahneler, r);
        }
        /* vpux34 inceleme 6: plan aşamasında zaman aşımıyla kapanan (projesiz) işte deneme hakkı hiç doğmadı → hak satırı yok.
           vpux35a inceleme 1: yönetmen LLM hatasıyla da (projesiz) aynı. Kuyrukta başlatılan koşuda bu hata NDJSON yolundaki hatanın
           aynısı olur (kod, HTTP, çare: meşgulde Yeniden başlat, retde İstemi düzenle; iş kimliği ve hak yok) ve kayıt düşer */
        if (durum === 'ariza') {
          const projesiz = d.proje === null || d.proje === undefined;
          if (D.kuyruk && projesiz && LLM_ARIZA[d.ariza]) {
            depoSil(is_id);
            D.is_id = null;   // NDJSON yolunda da hata anında iş kimliği yok (calistir eklemez)
            throw ProHata(d.ariza, LLM_ARIZA[d.ariza], { ok: false, error: d.ariza, charged: false }, en);
          }
          const hakYok = projesiz && (d.ariza === 'zaman' || !!LLM_ARIZA[d.ariza]);
          throw ProHata(d.ariza === 'tavan' ? 'tavan_video' : 'ariza', 0, hakYok ? { is_id } : { is_id, deneme_hak: d.deneme_hak }, en);
        }
        /* vpux35b: sahneler kuyruktaysa yoklanır (durgunlukta bugünkü yol); bekleme döngü sınırına sayılmaz (ARKA_DURGUN_MS) */
        if (durum === 'sahne' && D.arka && !D.arkaDurgun) {
          if (d.arka === true) D.arkaYok = 0;
          else if (++D.arkaYok >= ARKA_YOK_UST) { D.arka = false; olay('arka', { arka: false }); }   // inceleme 6: sahneler kuyrukta değil
          if (D.arka) { await sahneBekle(is_id, d); d = null; dongu--; continue; }
        }
        if (durum === 'sahne') { await sahnelerYap(is_id, d); d = null; continue; }
        if (durum === 'yonetmen') { await (D.kuyruk || D.arka ? kuyrukBekle(is_id) : yonetmenBekle(is_id)); d = null; dongu--; continue; }   // bekleme döngü sınırına sayılmaz (YONET_BEKLE_UST / KUYRUK_UST_MS)
        if (durum !== 'tur') throw ProHata('suruyor', 0, { is_id }, en);
        if (D.tur >= D.tur_max) { d = null; throw ProHata('tur_sira', 409, { is_id }, en); }
        /* vpux37: video izlenebilir; sahneleri bu koşu yazmadıysa (kaldığı yerden ya da sunucu kuyruğu) arayüz sonucu hemen açar, turlar sürer */
        if (!D.ara && (D.ilkDurum === 'tur' || (D.arka && !D.arkaDurgun))) {
          D.ara = true;
          olay('ara', araKur(is_id, proje, L, d, gEk, D.ilkDurum !== 'tur'));
        }
        let r;
        let Lonce = L;   // vpux37 inceleme 2: bu turda puanlanan sürüm (yamalar uygulanmadan önceki kodlar)
        try { r = await turYap(is_id, proje, L, D.tur); } catch (e) {
          if (YENIDEN_OKU.indexOf(e.kod) >= 0) { d = null; continue; }   // başka sekme ilerletti ya da tavan → taslak: durumu yeniden oku
          throw e;
        }
        if (D.cizilen) { Lonce = D.cizilen; L = D.cizilen; D.cizilen = null; }   // vpux44: kapı sahne yeniden yazdı; puanlanan sürüm yeni kodlu
        D.tur = Number(r.tur) || D.tur;
        D.tur_max = Number(r.tur_max) || D.tur_max;
        const yeni = new Map((Array.isArray(r.sahneler) ? r.sahneler : []).map(s => [s.id, s])), no = maddeNo(L);
        L = L.map(s => {
          const y = yeni.get(s.id);
          if (!y) return s;
          const kod = typeof y.kod === 'string' && y.kod ? y.kod : null;
          return Object.assign({}, s, { kod: kod || sahneYedek(s, no.get(s.id)), yedek: !kod });
        });
        if (SON_DURUM.indexOf(r.durum) >= 0 || r.bitti === true) {
          return sonYap(is_id, SON_DURUM.indexOf(r.durum) >= 0 ? r.durum : 'bitti', proje, L,
            Object.assign(sonucEk(r), gEk, { notlar: r.notlar }));
        }
        if (r.durum === 'ariza') throw ProHata('ariza', 0, { is_id, deneme_hak: r.deneme_hak }, en);
        /* vpux37: tur bitti, iş sürüyor: önizleme o ana kadarki en iyi turu gösterir (inceleme 2). Puan en iyinin altına düştüyse sunucu
           kodları en iyi turun görüntüsüne döndürdü (geri_tur > 0): yeni kodlar en iyi sürüm. Düşmediyse en iyi = bu turda puanlanan sürüm
           (Lonce); yamalı yeni kodlar henüz puanlanmadı, önizlemeye girmez (sonraki tur onları puanlar) */
        if (D.ara) olay('ara', araKur(is_id, proje, Number(r.geri_tur) > 0 ? L : Lonce, r, gEk, false));
        d = { durum: r.durum || 'tur', tur_no: D.tur, tur_max: D.tur_max, deneme_hak: r.deneme_hak };
      }
      throw ProHata('server', 0, { is_id }, en);
    }

    async function calistir(f) {
      if (D.sira || (D.calisiyor && !D.iptal)) {
        const h = ProHata('pro_mesgul', 0, null, en);
        olayZorla('hata', h);   // sessiz kayıp yok: arayüz hata ekranını kurar
        throw h;
      }
      if (D.calisiyor) {
        /* önceki koşu iptal edildi ama henüz kapanmadı: onu bekle, geç olaylarını sustur */
        D.sira = true; D.siraIptal = false; D.sus = true;
        try { await D.onceki; } catch (e) { /* iptal edilen koşunun hatası */ }
        D.sira = false; D.sus = false;
        if (D.siraIptal) {
          D.siraIptal = false;
          const h = ProHata('iptal', 0, null, en);
          D.hata = h;
          olay('hata', h);
          throw h;
        }
      }
      D.calisiyor = true; D.iptal = false; D.hata = null; D.sonuc = null; D.tur = 0; D.sahneI = 0; D.sahneN = 0;
      D.mesajSon = -Infinity; D.mesajAdim = ''; D.mesajSay = {}; D.bekleSay = 0; D.dntKod = null; D.bicim = null; D.yapi = null; D.planOlay = false; D.yonetBekle = 0;
      D.kuyruk = false; D.kuyrukMs = 0; D.arka = false; D.arkaMs = 0; D.arkaDurgun = false; D.arkaIz = 0; D.arkaDon = 0; D.arkaYok = 0;
      D.ara = false; D.ilkDurum = null; D.elestiriArka = false;
      D.ac = typeof AbortController === 'function' ? new AbortController() : null;
      const p = (async () => {
        try { return await f(); } catch (e) {
          const h = e && e.name === 'ProHata' ? e : ProHata(D.iptal ? 'iptal' : 'genel', 0, null, en);
          if (!h.is_id && D.is_id) h.is_id = D.is_id;
          D.hata = h;
          olay('hata', h);
          throw h;
        } finally { D.calisiyor = false; D.ac = null; }
      })();
      D.onceki = p;
      return p;
    }

    /* kaynak: tekrar/revize edilen iş. yonet hatası bu işi kaynak_is olarak taşır: kaynak başka cihazda silindiyse (404 not_found)
       arayüz VP-404 "bu hesapta açık değil" yerine yumuşak "silinmiş" bilgisi gösterir (vpux214 inceleme 2) */
    /* video3 F2: bu sayfanın oynatabildiği sahne kabuğu (SmcAvPro.KAYNAK'ın sonu). Sunucu v5 belgesini yalnız bunu bildiren işe verir;
       eski sunucu alanı yok sayar, alan yoksa sunucu eski belgeyle açar */
    const kabukAdi = () => { const m = /kp1\?v=[0-9]{1,4}$/.exec(String((Pro() || {}).KAYNAK || '')); return m ? { kabuk: m[0] } : {}; };
    function yonetBasla(govde, kaynak) {
      return calistir(async () => {
        D.is_id = null;
        adim('yonet');
        let r;
        /* vpux35a: arka: 1 = sunucu bayrak açıksa yönetmeni kuyruğa alabilir (yanıt JSON kuyrukta); eski sunucu alanı yok sayar */
        try { r = await istek(YOL.yonet, Object.assign({}, govde, { akis: true, arka: 1, arka_sahne: 1 }, kabukAdi())); } catch (e) {
          if (e && e.name === 'ProHata' && kaynak && IS_RE.test(kaynak)) e.kaynak_is = kaynak;
          throw e;
        }
        if (typeof r.is_id !== 'string' || !IS_RE.test(r.is_id)) throw ProHata('server', 0, null, en);
        D.is_id = r.is_id;
        if (r.kuyrukta === true) {
          /* plan sunucuda yazılıyor: kayıt hemen (sekme kapanırsa açılışta sürer), plan kartı /pro/is 'sahne'ye geçince kurulur */
          D.kuyruk = true;
          depoYaz(r.is_id);
          olay('arka', { arka: true });   // vpux35b: arayüz kapatma uyarısını seçer
          return ilerlet(r.is_id);
        }
        if (r.denetim && r.denetim.ok === false && Array.isArray(r.denetim.hatalar)) D.dntKod = denetimKodlari(r.denetim.hatalar.map(h => h && h.kod));
        depoYaz(r.is_id);
        /* vpux28 (G16): plan kartı. Denetimden geçmeyen projenin metni gösterilmez (Y4): proje null */
        const gecti = !(r.denetim && r.denetim.ok === false);
        if (gecti && planBicim(r.proje)) { D.bicim = planBicim(r.proje); D.yapi = planYapi(r.proje); }
        D.planOlay = true;
        olay('is', { is_id: r.is_id, proje: gecti ? r.proje : null, devam: false, hazir: 0 });
        return ilerlet(r.is_id);
      });
    }

    return Object.freeze({
      /* yalnız kullanıcı girdisi; tur/harcama/kalite sunucuda */
      baslat(g) {
        g = g || {};
        const govde = { istem: String(g.istem || ''), bicim: typeof g.bicim === 'string' ? g.bicim : 'oto', dil: g.dil === 'en' ? 'en' : 'tr' };
        if (Number.isInteger(g.sure_sn)) govde.sure_sn = g.sure_sn;
        if (typeof g.marka_sesi === 'boolean') govde.marka_sesi = g.marka_sesi;   // vpux219
        return yonetBasla(govde);
      },
      /* vpux219 (GX4.1): hesabın marka sesi özeti; başarılı yanıt önbellekte, hata değil */
      markaSesi(s) {
        if (markaP && !(s && s.yenile)) return markaP;
        const p = markaOku();
        markaP = p;
        p.catch(() => { if (markaP === p) markaP = null; });
        return p;
      },
      tekrar(is_id) { return yonetBasla({ tekrar: String(is_id || '') }, String(is_id || '')); },
      /* önceki işin projesi + kullanıcı notu → yeni ücretli iş (kaynak_is = önceki; tavan/rezerv/günlük adet aynı) */
      revize(is_id, not) { return yonetBasla({ revize: String(is_id || ''), not: Array.from(String(not || '')).slice(0, NOT_MAX).join('') }, String(is_id || '')); },
      /* yalnız kaydeder (LLM yok, ücret yok); çalışan koşudan bağımsız. vpux210 inceleme: s = { keepalive } sayfadan çıkarken bekleyen kayıt */
      geri(is_id, puan, not, s) {
        const g = { is_id: String(is_id || '') };
        if (Number.isInteger(puan) && puan >= 1 && puan <= 5) g.puan = puan;
        if (typeof not === 'string' && not.trim()) g.not = Array.from(not).slice(0, NOT_MAX).join('');
        return istek(YOL.geri, g, { bagimsiz: true, keepalive: !!(s && s.keepalive) });
      },
      /* vpux216 (GX3.4): ücretsiz metin düzeltmesi (LLM yok, hak yok); çalışan koşudan bağımsız. metinler = [{ yol, metin }] →
         { duzenlendi, metin_ozgun, metinler } (hata ProHata: bad_input + ek { field, yol, kod, max }) */
      metin(is_id, metinler) {
        const l = (Array.isArray(metinler) ? metinler : []).map(x => ({ yol: String(x && x.yol || ''), metin: String(x && x.metin != null ? x.metin : '') }));
        return istek(YOL.metin, { is_id: String(is_id || ''), metinler: l }, { bagimsiz: true }).then(r => ({
          duzenlendi: r.duzenlendi === true, metin_duzen: metinDuzen(r), metinler: Array.isArray(r.metinler) ? r.metinler : [] }));
      },
      /* vpux214 (Y2): kayıt listesi (en yeni başta, ≤3, 24 sa); bekleyen() en yeni işi verir (eski arayüz sözleşmesi) */
      bekleyen() { return depoOku(); },
      bekleyenler() { return depoListe().map(x => x.is_id); },
      /* vpux34: is_id verilirse (Projeler'den, başka cihazda başlamış olabilir) kayıtta olmayan iş ilk /pro/is okuması sürdüğünü
         doğrularsa tarayıcı kaydına yazılır (inceleme 1: arızalı iş yazılmaz); sayfa kapanırsa açılışta sürer. Kayıttaki işin zamanı
         yenilenmez (24 saatlik ömür açılıştan sayılır) */
      devam(is_id) {
        const acik = typeof is_id === 'string' && IS_RE.test(is_id);
        const id = acik ? is_id : depoOku();
        if (!id) return Promise.resolve(null);
        return calistir(async () => { adim('devam'); return ilerlet(id, acik && !depoListe().some(x => x.is_id === id)); });
      },
      iptal() {
        if (D.sira) D.siraIptal = true;
        D.iptal = true;
        depoSil(D.is_id);   // yalnız bu koşunun işi; öteki sekmenin kaydı kalır
        if (D.ac) { try { D.ac.abort(); } catch (e) { /* yok */ } }
      },
      /* vpux37: koşuyu durdurur ama kaydı silmez (izlenebilir sonuçtan başka ekrana geçildi): iş Projeler'de ve sonraki açılışta kaldığı
         yerden sürer. Söz iptal hatasıyla düşer (arayüz o koşuyu artık dinlemiyor) */
      durdur() {
        if (D.sira) D.siraIptal = true;
        D.iptal = true;
        if (D.ac) { try { D.ac.abort(); } catch (e) { /* yok */ } }
      },
      /* is_id verilirse yalnız o kayıt düşer (koşu sürse de; başka işin kaydı); verilmezse boştayken bu koşunun işi */
      temizle(is_id) {
        if (typeof is_id === 'string' && is_id) { depoSil(is_id); if (!D.calisiyor && D.is_id === is_id) { D.sonuc = null; D.hata = null; } return; }
        if (!D.calisiyor) { depoSil(D.is_id); D.sonuc = null; D.hata = null; }
      },
      unut(is_id) { depoSil(String(is_id || '')); },
      /* vpux214 (Y9): açılışta kayıtlı işler yeniden eskiye okunur. Süren ilk iş → devam; hepsi bitmişse en yeni sonuç doğrudan (bekleme
         ekranı yok); 404 (başka cihazda silinmiş) kayıt sessizce düşer; okunamayan (ağ) iş eski yol gibi devam ekranına (hata orada) */
      async acilis() {
        let son = null;
        for (const x of depoListe()) {
          let r;
          try { r = await sonucOku(x.is_id); } catch (e) {
            if (yokMu(e)) { depoSil(x.is_id); continue; }
            return { tur: 'devam', is_id: x.is_id };
          }
          if (r.bitmedi) return { tur: 'devam', is_id: x.is_id };
          if (!son) son = r;
        }
        if (son && !D.calisiyor) { D.is_id = son.is_id; D.sonuc = son; }
        return son ? { tur: 'son', sonuc: son } : { tur: 'yok' };
      },
      /* vpux214 (GX5.1): Projeler'den açılan işin sonucu (bitmemişse { bitmedi: true }); 404 → ProHata not_found */
      sonuc(is_id) {
        if (typeof is_id !== 'string' || !IS_RE.test(is_id)) return Promise.reject(ProHata('not_found', 404, null, en));
        return sonucOku(is_id);
      },
      /* vpux213 uçları: liste (bitti/taslak + vpux34 süren işler, son 30 gün, sayfa 30) ve sil. Silmede 404 başarı: iş zaten yok (vpux213 a) */
      async liste(imlec) {
        const r = await istek(YOL.liste, typeof imlec === 'string' && imlec ? { imlec } : {}, { bagimsiz: true });
        const isler = (Array.isArray(r.isler) ? r.isler : []).filter(x => x && typeof x.is_id === 'string' && IS_RE.test(x.is_id));
        const tm = Number(r.tur_max);   // vpux34: süren işin "n/m" rozeti (eski sunucuda yok → 0)
        return { isler, imlec: typeof r.imlec === 'string' && r.imlec ? r.imlec : null, saklama_gun: Number(r.saklama_gun) || 30,
          tur_max: Number.isInteger(tm) && tm > 0 && tm <= 9 ? tm : 0 };
      },
      async sil(is_id, s) {
        const id = String(is_id || '');
        try { await istek(YOL.sil, { is_id: id }, { bagimsiz: true, keepalive: !!(s && s.keepalive) }); } catch (e) { if (!yokMu(e)) throw e; }
        depoSil(id);
        return { is_id: id, silindi: true };
      },
      durum() {
        /* vpux35a inceleme 2: kuyruk = bu koşunun yönetmeni sunucuda kuyrukta (iptal planı durdurmaz; arayüz onay metnini buna göre seçer) */
        return { calisiyor: D.calisiyor, adim: D.adim, tur: D.tur, tur_max: D.tur_max, is_id: D.is_id, sahne_i: D.sahneI,
          sahne_n: D.sahneN, sonuc: D.sonuc, hata: D.hata ? { kod: D.hata.kod, metin: D.hata.metin } : null, kuyruk: D.kuyruk,
          arka: D.arka && !D.arkaDurgun,   // vpux35b: bu koşunun adımları sunucuda kuyrukta (durgunlukta tarayıcıya geçtiyse false)
          ara: D.ara, elestiriArka: D.elestiriArka };   // vpux37: izlenebilir ara sonuç gitti; turun eleştirisi sunucuda kuyrukta
      },
    });
  }

  return Object.freeze({ SURUM, DEPO_ANAHTAR, MESAJ_ARALIK, YEDEK_KOD, yedekKod, HATA, ADIM, MESAJ, MESAJ_BICIM, MESAJ_AN, AN_YAPI, YOL, NOT_MAX, olustur, hataMetni, kabukProje,
    sahneListe, ndjsonOku, ProHata, kuralOlc, sonucEk, denetimKodlari, mesajListe, metinDuzen, MARKA_TON, markaOzet, maddeNo, yorum, KANCA_ID, BRIF_MAX });
});
