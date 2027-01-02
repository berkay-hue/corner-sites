/* aivideo-pro.js — SmcAvPro (F19-4, yalnız yönetim; plan F19-YONETMEN-PLAN.md §2.2 c-e, §2.3): Viral Pro projesini kp1 kabuğunda
   (https://smc-sahne.pages.dev/kp1, k5 + gömülü y.pro kütüphanesi) çizdirir ve temas sayfası (contact sheet) üretir.
   - Çizim SmcAvSahne.olustur({kaynak: kp1, motor: () => null, sahneMax: 24}) ile ayrı, kum havuzlu iframe'lerde olur (k5 hattı aynen; kod bu
     sayfada ASLA çalışmaz, iframe havuzu AKTIF_IFRAME 3). Varsayılan SmcAvSahne örneğine (k5, motor bağlı) dokunulmaz.
   - temasSayfasi(proje, sahneler, o) → { blob: PNG 1080×2560, kareler, zamanlar, boyut }: video boyunca 12 eşit aralıklı an
     ((k + 0,5) / 12), 3 sütun × 4 satır, kare başı 360×640. Gereken sahneler (≤ 12) yüklenir; gelmeyen kare düz gri yer tutucu.
   - Pro sınırları (k6-pro profili, kabuk adı kp1): sahne ≤ 24, sahne kodu ≤ 12 KB, toplam kod ≤ 40 KB, veri ≤ 16 KB (JSON).
     Sahneler arası durum (plan §2.2c) veri.pro altında gider: host (f12) düz nesneyi geçirir, kp1 düz JSON olarak süzer → y.veri.pro.
   - F19-7 kancaları: yamaUygula (eski tam bir kez eşleşir, yama ≤ 2 KB, tur ≤ 8 yama, tur sonu sınır denetimi), dongu (eleştiri
     çağrısı DIŞARIDAN verilir; bu dosya ağ isteği yapmaz), sayfaOzet (F19-6 iş imzası için SHA-256 onaltılık).
   - F19-11: BICIMLER (id, tr, en, beta; sunucu PRO_BICIM_BILGI ile aynı) + bicimBilgi(id): Pro arayüzü beta biçimlere "beta" çipi koyar
     (burç ızgarası, ilk ne gördün, mum seç testi). kp1?v=2 bu biçimlerin çizimlerini (y.pro.burc/burcIzgara/ilkGor/mum) taşır.
   - vpux43: kp1?v=3 anlatı primitifleri (y.pro.saat, y.pro.zamanCizgisi, y.pro.ortam). Yalnız ekleme: v=2 işleri aynı dosyada aynen oynar
     (Projeler kabukUyum "kp1?v=2" → uyumlu).
   - vpux25: BICIMLER her biçime izinli süre listesi (sure) taşır (biçim–süre matrisi; sunucuyla birebir). Form vpux26'da kullanır.
   - vpux27: niyetIpucu(istem) yerel niyet süzgeci (TR/EN anahtar kelime tablosu, ağsız); Pro formu biçim önerisi ve AI Video yönlendirmesi için kullanır.
   - vpux31a: BICIMLER'e "konu" (Konu odaklı / Topic-led, hazır, her süre; sunucu PRO_BICIM_BILGI ile aynı sırada, sonda).
   - vpux33: niyetIpucu konuyu tanır (konu işaretleri), oyun işaretleri sunucu bekçisiyle (aivideo-pro-oto.js) birebir, biçim dışı yalnız
     kendi ürün/marka/etkinlik tanıtımı; yanıt guclu + celiski taşır (vpux221 WIP'ten). İşaret yoksa null: Otomatik'te sunucu konuyu seçer.
   - vpux29: gorulmeyen(sureler) temas örneklemesinin dışında kalan sahne sayısı (Y5 ara çözüm; arayüz "Kalite kontrolünden geçti" etiketini buna göre yazar).
   - vpux42 (?v=p14): yapiIpucu(istem) → { yapi, guclu, celiski }, sunucu yapiIsaret'in kopyası (YAPI_ISARET, YAPI_SIRA, DARALT_YAPI); yalnız ipucu,
     karar sunucuda. otoYapiKonu(istem, izin): sunucu Otomatik'te listeyi konuya daraltacak mı (otoYapiDaralt paritesi).
   - vpux44 (?v=p17): temasSayfasi sahne başı kp1 ölçümünü de döndürür (olcum: host 'kare' olayındaki olcum, kare başı en kötü değer; host 'yedek'
     olayının nedeni). Sürücü bunu /pro/imza kurallarına koyar; sunucu çalışma anı hatası ya da ölçüm ihlali olan sahneyi Opus'tan önce Sonnet'e
     yeniden yazdırır (aivideo-pro-kapi.js). Host'ta on() yoksa (eski host, sınama) olcum boş dizi.
   - vpux44 inceleme (?v=p18): kod aynı, yeniden sürüm (ölçümde ara sürüm çağrılmış olabilir).
   - vpux45 (?v=p20): KAYNAK kp1?v=4; olcum'a kd/uc/ck (kontrast, saat/zaman çizgisi çakışması, kapanışta küçük CTA); kd yalnız sahnenin
     yerel süresinin %20–%80'indeki karelerde sayılır (giriş/çıkış animasyonu ihlal değil).
   - video3 F2 (?v=p21): KAYNAK kp1?v=5 (yalnız ekleme; eski işler aynı kabukta oynar).
   - video3 F3 (?v=p22): beklenti_gercek yapısı (işaret sunucuyla aynı, karsilastirma'dan önce; otomatik daraltma konu'ya).
   - video3 kp6 (?v=p23): KAYNAK kp1?v=6 (balon, kaynak satırı, karakter ve veri çizimi düzeltmeleri; v4 ve öncesi sahneler piksel piksel aynı).
   - Arayüz yok, kendiliğinden çalışmaz: yalnız hesap/admin.html yükler; sunucu kapısı AIVIDEO_F18.pro F19 sunucu şeridindedir.
   Klasik <script defer>; tek genel ad window.SmcAvPro; Node'da module.exports. */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports;
  const api = kur(kok, node ? (ad => { try { return require('./' + ad); } catch (e) { return null; } }) : null);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvPro) kok.SmcAvPro = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, gerek) {
  'use strict';

  const KAYNAK = 'https://smc-sahne.pages.dev/kp1?v=6';   // v=2: F19-11 beta çizimleri (burc, burcIzgara, ilkGor, mum); v=3 (vpux43): saat, zamanCizgisi, ortam;
  // v=4 (vpux45): zamanCizgisi saat yuvası + ölçüm ekleri (kontrastDusuk, ustCakisma, ctaKucuk); v3 çizimleri piksel piksel aynı
  // v=5 (video3 F2): gövdeli karakter, çizgi roman kareleri, kamera, veri göstergeleri; yalnız ekleme, eski sahneler aynı çizilir. Sürücü bu sürümü /pro/yonet'e bildirir
  // v=6 (video3 kp6): v5 işlevlerinin çizim düzeltmeleri + y.grup; hazırlık kuralları yalnız veri.pro.kabuk 6 olan sahnede açılır
  const SURUM = 'pro1';
  const PRO_SAHNE_MAX = 24, AKTIF_IFRAME = 3, VERI_MAX = 16384, KOD_MAX = 12288, TOPLAM_MAX = 40960;
  const SAYFA = Object.freeze({ w: 1080, h: 2560, sutun: 3, satir: 4, kw: 360, kh: 640 });
  const KARE_SAYI = SAYFA.sutun * SAYFA.satir;
  const YAMA_BOY = 2048, YAMA_MAX = 8, TUR_MAX = 6;
  const ID_RE = /^[A-Za-z0-9_-]{1,40}$/;
  const YER_TUTUCU = '#3a3d44', ZEMIN = '#16181d';
  // F19-11: biçim üst verisi (sunucu PRO_BICIM_BILGI ile aynı; parite testi). beta=true → arayüzde "beta" etiketi gösterilir.
  // vpux25: sure = o biçimde izinli hedef süreler (sn, artan; sunucu süreyi en yakın izinliye çeker). Burç ≥ 30, mum seç ≤ 45 sn.
  const SURE_HEPSI = Object.freeze([15, 30, 45, 60]);
  const BICIMLER = Object.freeze([
    Object.freeze({ id: 'ikili_sec', tr: 'İkili SEÇ', en: 'Pick one', beta: false, sure: SURE_HEPSI }),
    Object.freeze({ id: 'sohbet', tr: 'Sohbet', en: 'Chat', beta: false, sure: SURE_HEPSI }),
    Object.freeze({ id: 'burc_izgara', tr: 'Burç ızgarası', en: 'Zodiac grid', beta: true, sure: Object.freeze([30, 45, 60]) }),
    Object.freeze({ id: 'ilk_ne_gordun', tr: 'İlk ne gördün', en: 'What did you see first', beta: true, sure: SURE_HEPSI }),
    Object.freeze({ id: 'test', tr: 'Mum seç testi', en: 'Candle pick quiz', beta: true, sure: Object.freeze([15, 30, 45]) }),
    Object.freeze({ id: 'konu', tr: 'Konu odaklı', en: 'Topic-led', beta: false, sure: SURE_HEPSI }),   // vpux31a: hazır, oyunsuz; sunucuda sona eklendi
  ]);
  const bicimBilgi = id => BICIMLER.find(b => b.id === id) || null;

  /* vpux27 (N1.3/N3.3): yerel niyet süzgeci — LLM yok, ağ yok, ücretsiz; yalnız öneri (sunucu Otomatik'te kendi seçer).
     niyetIpucu(istem) → { bicim, neden: bicim, guclu, celiski } | { bicim_disi: true, neden: 'anlatim' } | null.
     İstem küçük harfe ve ASCII'ye indirilir (İ/I → i, ç→c, ğ→g, ı→i, ö→o, ş→s, ü→u; aksanlar atılır). Her oyun biçiminin iki işaret listesi
     var: re (güçlü: biçimin KALIBINI anlatır) ve zayif (tek başına belirsiz). Yeni biçim eklenince satırı burada açılır (YOL §2-2 kontrol
     listesi); tablo testi aivideo-pro-istemci.test.mjs (TR/EN istem + yanlış pozitif listesi).
     vpux33 (YOL vpux3 §1 vpux33-2): oyun biçimlerinin güçlü ve zayıf işaretleri sunucu bekçisinin (form-worker/src/aivideo-pro-oto.js
     OTO_ISARET) BİREBİR kopyası (parite testi kaynak düzeyinde): "dm", "whatsapp", "imessage", "pick|choose (a|one|your)", çıplak "yazışma"
     B2B istemlerde sık geçtiği için zayıf. Zayıf işaret sunucuda Otomatik'te oyun açmaz; arayüz bu yüzden "Önerimiz"i yalnız konuda ya da
     çelişkisiz güçlü işarette yazar (sohbet de: zayıf sohbet işaretinde sunucu konuyu başa alır). celiski (vpux221 WIP): birden çok güçlü
     biçim (kapsanan düşer: "bir kart seç, cevabı sonraki videoda" yalnız test) ya da güçlü biçim + sunucunun çelişki listesi (NIYET_CELISKI =
     sunucu OTO_DISI'nin birebir kopyası, biçim dışı kutusunun dar listesinden geniş); sunucu o zaman konuyu başa alır, arayüz söz vermez.
     Sıra: 1) güçlü oyun işareti, 2) biçim dışı (yalnız kullanıcının KENDİ ürününü, markasını ya da etkinliğini tanıtan video: ürün demosu,
     lansman, ürün turu, marka filmi, duyuru, kampanya, webinar; "AI Video’da aç" kutusu yalnız bu dar kümede çıkar; konu işareti de varsa
     yalnız iyelikli ürün işareti NIYET_URUN biçim dışı kalır: "Lansmanda yapılan 3 hata" konu, "Ürün demomuzda 3 hata" biçim dışı), 3) konu
     (ipucu, taktik, alışkanlık, hata, tavsiye, strateji, nasıl, neden, adım adım, eğitim videosu, how to, tutorial, step-by-step,
     features…; genel bir konunun anlatımı Viral Pro'da kalır, Otomatik sunucuda da konuyu varsayılan seçer), 4) zayıf oyun işareti.
     İnceleme 1: zayıf işaret biçim dışını ezmez ("Promo video for our candle shop" → biçim dışı). */
  const kalip = l => new RegExp(l.join('|'));
  const NESNE_TR = '(kutu|kart|kapi|zarf|bardak|fincan|sandik|kupa)', NESNE_EN = '(box|card|door|envelope|cup|mug|chest)';
  const NESNE_EN_COK = '(boxes|cards|doors|envelopes|cups|mugs|chests)', SON = '(?=\\s?([,.;:!?"“”()\\[\\]—–-]|$))';
  const satir = (bicim, kapsar, re, zayif) => Object.freeze({ bicim, kapsar: Object.freeze(kapsar), re: kalip(re), zayif: zayif ? kalip(zayif) : null });
  const NIYET = Object.freeze([
    satir('ilk_ne_gordun', [], [
      '\\bilk (ne|neyi|hangisini|hangi \\w+) gor', '\\bilk gordugun (\\w+ )?(ne|neydi|hangisi)\\b', '\\bgozune ilk (ne|hangisi|hangi)\\b',
      '\\balgi (testi|resmi|yanilsamasi)', '\\bgoz yanilsamasi', '\\bwhat (did|do) you (see|notice) first',
      '\\bwhat(\'s| is| was)? (the )?first (thing )?you (see|saw|notice)', '\\boptical illusion', '\\bperception test'],
    ['\\bne goruyorsun', '\\billuzyon', '\\billusion', '\\bsee first\\b', '\\bilk gordug', '\\bgozune ilk', '\\bfirst (thing )?you (see|saw|notice)']),
    satir('burc_izgara', [], ['\\bburc(?!u\\b|in\\b)', '\\bzodiac', '\\bhoroscope', '\\bastrolog', '\\bstar signs?\\b'],
      ['\\b12 (karakter|tip|kisilik|farkli)', '\\b(12|twelve) (characters|types|personalities)\\b']),
    satir('test', ['ikili_sec'], [
      '\\b(cevap|yanit|anlam)\\w* (da |de )?(bir )?sonraki video', '\\bcevab\\w* (da |de )?(bir )?sonraki videoda\\b',
      '\\banswers? (is |are |come |comes |will come |will be )?(in|on) (the |my |our )?next (video|post|part)',
      '\\bmum (sec|yak)(in|iniz)?\\b', '\\b(pick|choose) a candle\\b'],
    ['\\bsonraki videoda\\b', '\\bsonraki bolum', '\\bcevab\\w* (da |de )?(bir )?sonraki', '\\b(in|on) the next video\\b', '\\bikinci bolumde\\b',
      '\\bpart 2\\b', '\\bbir mum\\b', '\\bmumlar\\b', '\\bcandles?\\b']),
    satir('sohbet', [], [
      '\\b(yazisma|mesajlasma|sohbet) (ekran|skec|balon|videosu)', '\\bmesaj (balon|ekran)', '\\bkomik (bir )?(yazisma|mesajlasma)',
      '\\barasinda(ki)? (\\w+ )?(yazismasi|mesajlasmasi)\\b', '\\b\\w+ (ile|ve) \\w+ (arasinda(ki)? )?(whatsapp|imessage) (konusmasi|yazismasi|mesajlasmasi)\\b',
      '\\b(whatsapp|imessage|chat|dm) screens?\\b', '\\bmessage bubbles?\\b', '\\btext (conversation|messages?|thread) between\\b',
      '\\bfunny (chats?|texting|whatsapp|dms?|conversation|text (messages?|conversation|thread))\\b', '\\b(chat|conversation|whatsapp|dm) skit\\b'],
    ['\\byazism', '\\byazisiyor', '\\byazistig', '\\bmesajlas', '\\bwhatsapp', '\\bimessage', '\\bdm\\b', '\\bdms\\b', '\\btexting\\b',
      '\\btext(ing)? (thread|conversation|messages?)\\b', '\\bsohbet', '\\bchat\\b', '\\bchats\\b', '\\bchatting\\b', '\\bconversation', '\\bmessaging\\b',
      '\\bsms\\b', '\\bdiyalog', '\\bdialog(ue)?\\b']),
    satir('ikili_sec', [], [
      '\\b1 ?[-–] ?\\d{1,2} arasi[^.!?]{0,30}?\\bsec(in|iniz)?\\b', '\\b1 ?[-–] ?\\d{1,2} arasi[^.!?]{0,30}?\\bbirini sec',
      '\\bbir ' + NESNE_TR + '\\w{0,3} sec(in|iniz)?\\b',
      '\\b\\d{1,2} (kutu|kart|kapi|zarf|bardak|fincan|sandik|kupa|sayi|numara)\\w{0,6}[^.!?]{0,20}?\\bbirini sec',
      '\\b(pick|choose) (a|one|your) ' + NESNE_EN + SON, '\\b(pick|choose) (a|one) ' + NESNE_EN + ' from 1 to \\d',
      '\\b(pick|choose) one of (the |these )?\\d{1,2} ' + NESNE_EN_COK + '\\b'],
    ['\\b\\d{1,2} ?[-–] ?\\d{1,2} arasi', '\\bfrom 1 to \\d{1,2}\\b', '\\bbirini sec', '\\bhangisini sec', '\\bhangi tipsin', '\\bhangisisin',
      '\\bbir (sayi|renk|numara|hediye|anahtar)\\w* sec', '\\bpick (a|one|your)\\b', '\\bchoose (a|one|your)\\b', '\\bwhich one are you',
      '\\bwhich (one )?would you (pick|choose)', '\\bm[iu]\\b[^?.!]{1,60}\\bm[iu]\\b', '\\b\\w+ or \\w+[^?.!,;]{0,30}\\?']),
  ]);
  /* biçim dışı (vpux33 dar küme): kendi ürünü/markası/etkinliği. "Google Ads kampanyasında 5 hata", "Demo görüşmesinde 3 hata", "Webinar
     katılımını artırmanın yolları", "How to launch on Product Hunt" konudur; "ürün demomuz", "kampanyamızın duyurusu", "our app" değil.
     NIYET_URUN: iyelikli ürün işareti ya da tekil, açık tanıtım videosu isteği ("tanıtım videosu", "launch video"); konu işaretiyle birlikte
     de biçim dışı ("Ürünümüzün 5 özelliği"). NIYET_DISI'nin öteki kökleri (tanıtım, lansman, duyuru, kampanyamız, webinarımız…) konu işareti
     varsa konuya bırakır ("Duyuru e-postalarında 3 hata", "Tanıtım videolarında 5 hata", "5 mistakes in product launch videos"). */
  const URUN = ['\\burun ozelli', '\\bdemomuz', '\\bdemo of our\\b',
    '\\b(urunumuz|urunlerimiz|uygulamamiz|platformumuz|yazilimimiz|hizmetimiz|hizmetlerimiz)', '\\bour (new )?(app|product|platform|software|tool|service|features?)\\b',
    '\\b(tanitim|lansman|duyuru|demo) (videosu|filmi)\\b', '\\bmarka (filmi|videosu)\\b', '\\b(launch|promo(tional)?|demo|announcement|brand) (video|film|clip)\\b'];
  const NIYET_URUN = kalip(URUN);
  const NIYET_DISI = kalip(URUN.concat([
    '\\btanitim', '\\btanitan (bir |kisa )?(video|film|reels)', '\\blansman', '\\b(urun|product) (demo|turu|tour|filmi|film|launch|video|overview)',
    '\\bdemo (video|videosu)', '\\bmarka (hikayesi|filmi)', '\\bbrand (film|video)\\b', '\\bour brand\\b', '\\bkurumsal (video|film|tanitim)',
    '\\bhakkimizda', '\\babout us\\b', '\\bduyuru', '\\bannounc\\w* (our|my)\\b', '\\bannouncement (video|post)', '\\bkampanyamiz', '\\bour (\\w+ )?(sale|campaign)\\b',
    '\\bwebinar(imiz|a davet| duyuru| tanitim)', '\\b(our|join our) webinar', '\\bwebinar (invite|invitation|announcement|promo)', '\\bpromo(tional)? (video|clip|film)',
    '\\b(launch|lansman) (video|videosu)', '\\blaunch(ing)? (of )?our\\b']));
  /* çelişki listesi: sunucu aivideo-pro-oto.js OTO_DISI'nin BİREBİR kopyası (parite testi kaynak düzeyinde). Yalnız güçlü oyun işaretinin
     çelişkisi için (sunucu bu işarette konuyu başa alır); biçim dışı kutusu dar NIYET_DISI ile kalır. */
  const NIYET_CELISKI = kalip([
    '\\btanit', '\\blansman', '\\bozelli[kg]', '\\bnasil kullanilir', '\\badim adim', '\\begitim videosu', '\\bkampanya', '\\bduyuru', '\\bdemo\\b',
    '\\bvaka (calismasi|analizi)', '\\bmusteri (yorumu|hikayesi)', '\\breferans video', '\\bwebinar', '\\bkurumsal (video|film)', '\\bhakkimizda',
    '\\bmarka (hikayesi|filmi)', '\\bexplainer', '\\bproduct (launch|demo|tour|video|overview)', '\\bfeatures?\\b', '\\bhow to\\b', '\\btutorial',
    '\\bstep[- ]by[- ]step', '\\bwalkthrough', '\\bannounce', '\\bpromo(tional)?\\b', '\\btestimonial', '\\bcase study', '\\bonboarding',
    '\\babout us\\b', '\\bbrand (story|film)', '\\blaunch']);
  /* konu işareti (vpux33): genel bir konunun anlatımı. Oyun işaretinden sonra, zayıf oyun işaretinden önce (B2B istem "Excel mi Notion mı? 5
     fark" konu olur). "şey" tek başına değil ("ilk gördüğün şey" algı testidir), "fikir" değil ("hediye fikri: pick a gift" seçimdir). */
  const NIYET_KONU = kalip([
    '\\bipucu', '\\bipuclari', '\\btaktik', '\\baliskanlik', '\\bhata', '\\btavsiye', '\\bstrateji', '\\bnasil\\b', '\\bneden\\b', '\\badim adim',
    '\\begitim videosu', '\\byontem', '\\bkontrol listesi', '\\brehber', '\\bseyler\\b', '\\bozelli[kg]', '\\bdikkat edil', '\\bkacin',
    '\\b\\d{1,2} (yol|adim|kural|madde|soru|ders|sir|isaret|fark)\\w*',
    '\\btips?\\b', '\\bhabits?\\b', '\\bmistakes?\\b', '\\bways? to\\b', '\\bhow to\\b', '\\bhow (do|does|can|should)\\b', '\\btutorial', '\\bstep[- ]by[- ]step',
    '\\bfeatures?\\b', '\\bwhy\\b', '\\bthings\\b', '\\blessons?\\b', '\\bchecklist', '\\bguide\\b', '\\brules\\b', '\\bbest practices', '\\bstrateg',
    '\\btactics?\\b', '\\badvice\\b', '\\bexplainer', '\\bwalkthrough', '\\b\\d{1,2} (ways|reasons|steps|signs|questions|secrets)\\b']);
  const ASCII = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u' };
  const niyetMetni = s => String(s == null ? '' : s).replace(/[İI]/g, 'i').toLocaleLowerCase('tr').replace(/[çğıöşü]/g, h => ASCII[h])
    .normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[’'`]/g, '\'').replace(/\s+/g, ' ');
  function niyetIpucu(istem) {
    const s = niyetMetni(istem);
    if (s.replace(/[^a-z0-9]/g, '').length < 3) return null;
    const ham = NIYET.filter(k => k.re.test(s)), kapsanan = new Set(ham.flatMap(k => k.kapsar)), guclu = ham.filter(k => !kapsanan.has(k.bicim));
    if (guclu.length) return { bicim: guclu[0].bicim, neden: guclu[0].bicim, guclu: true, celiski: guclu.length > 1 || NIYET_CELISKI.test(s) };
    const konu = NIYET_KONU.test(s);
    if (konu ? NIYET_URUN.test(s) : NIYET_DISI.test(s)) return { bicim_disi: true, neden: 'anlatim' };
    if (konu) return { bicim: 'konu', neden: 'konu', guclu: false, celiski: false };
    for (const k of NIYET) if (k.zayif && k.zayif.test(s)) return { bicim: k.bicim, neden: k.bicim, guclu: false, celiski: false };
    return null;
  }

  /* vpux42: anlatı yapısı ipucu — sunucu aivideo-pro-yapi.js yapiIsaret'in BİREBİR kopyası (parite testi kaynak düzeyinde + vpux41 derlemi).
     Yalnız ipucu: arayüz Konu odaklı'nın yardımında yapıya uyan sözü ve Otomatik'te "Önerimiz"i gösterir; karar sunucuda (yapiSec,
     otoYapiDaralt). Katlama sunucu otoMetni ile aynı (niyetMetni + 4000 UTF-16 kesimi). yapiIpucu(istem) → { yapi, guclu, celiski }.
     DARALT_YAPI: sunucunun Otomatik'te listeyi konuya daralttığı "an" yapıları (YAPI_KURAL düzeni an, POV hariç; vpux42 inceleme 5: ad
     daraltmaya özgü, sürücünün an düzeni listesi AN_YAPI POV'u da içerir). */
  const YAPI_SIRA = Object.freeze(['pov', 'beklenti_gercek', 'gun_akisi', 'once_sonra', 'mit_gercek', 'karsilastirma', 'hikaye', 'perde_arkasi', 'adim', 'liste']);
  const DARALT_YAPI = Object.freeze(['beklenti_gercek', 'gun_akisi', 'perde_arkasi', 'hikaye', 'once_sonra']);
  const ysatir = (yapi, desen) => Object.freeze({ yapi, re: kalip(desen) });
  const SIFAT_GUN = '(?<!\\ben )\\b(?!(?:yogun|uzun|butun|altin|uygun|olgun|derin|serin|kalin)\\b)\\w+\u0027?(?:in|un|nin|nun) (?:bir )?';
  const RUTIN_EK = '(?:i|im|imiz|in|iniz)?\\b(?! (?:is|gorev|kontrol|rapor|takip))';
  const YAPI_ISARET = Object.freeze([
    ysatir('pov', ['\\bpov\\b', '\\bgoz(?:un|um|umuz)den\\b',
      '\\bben bir \\w+(?: \\w+)? olarak\\b(?![^.!?]{0,80}(?:\\?|\\bm[iu]\\b|mal[iy]|mel[iy]|\\bnereden\\b|\\bnasil\\b|\\bne yap))',
      '\\bpoint of view\\b', '\\bthrough the eyes of\\b']),
    ysatir('beklenti_gercek', [
      '\\bbekle?nti\\w{0,12} ?(?:ve|ile|vs\\.?|/|-|,|:)? ?(?:\\w{1,20} ){0,2}gerce(?:k|kler|kleri|klik|kligi|kte|gi|gini|gimiz)\\b(?! (?:zaman|hayat\\w|kisi|mus[t]eri|veri|bir\\b|getiri|teslim|piyasa|fiyat|maliyet|ihtiyac|neden|vaka|hikaye))',
      '\\bgerce(?:k|kler|klik) ?(?:ve|ile|vs\\.?|/) ?bekle?nti\\w{0,12}\\b', '\\bbeklentide\\b[^]{0,160}?\\bgercekte\\b', '\\bbeklenti ?:[^]{0,160}?\\bgercek ?:',
      '\\bbeklenen ?(?:ve|ile|vs\\.?|/|-) ?(?:gelen|gerceklesen|cikan|bulunan|alinan)\\b(?! (?:rakam|oran|deger|veri))',
      '\\b(?:bekledig|umdug|hayal ettig|sandig)\\w{0,8}\\b[^.!?]{0,30}?(?: (?:ve|ile|vs\\.?|ama) |/ ?|, ?)[^.!?]{0,30}?\\b(?:aldig|buldug|gordug|yasadig|karsilastig|gercekte|gercegi|gelen)\\w{0,8}\\b',
      '\\bne (?:bekl(?:iyor|en|er|ed)|um(?:uyor|ar|du))\\w{0,8}[^.!?]{0,30}\\bne (?:bul(?:uyor|du|ur)|al(?:iyor|di|ir)|gor(?:uyor|du|ur)|gel(?:iyor|di|ir)|c[i]k(?:iyor|ti|ar)|yas(?:iyor|adi|ar))\\w{0,6}\\b',
      '\\bne (?:san|bekli|umu)\\w{1,10}[^.!?]{0,30}[ ,]gercekte\\b', '\\bhayal(?:ler|leri|lerimiz)? ?(?:ve|ile|vs\\.?|/|,|-) ?(?:gercek(?:ler|leri|lik|te)?|hayatlar)\\b(?! (?:ol|bir\\b|zaman|hikaye))',
      '\\bhayal (?:edilen|ettig\\w{0,6})\\b[^.!?]{0,30}\\b(?:gelen|gercek|gercegi|cikan|aldig\\w{0,6})\\b', '\\bsiparis (?:edilen|ettig\\w{0,6})\\b[^.!?]{0,30}\\bgelen\\b',
      '\\b(?:aldig\\w{0,5}|reklamda(?:ki)?|fotografta(?:ki)?|internetteki|katalogdaki|kafa\\w{0,6}daki|umdug\\w{0,5}|bekledig\\w{0,5}) (\\w{2,20}) (?:ve|ile|vs\\.?) (?:gelen|gercekteki|gercek|yasadig\\w{0,6}|buldug\\w{0,6}) \\1',
      '\\b(?:fotografta|reklamda|katalogda|internette|kagitta|kagit uzerinde|gozunde)(?: \\w{1,20}){0,2} (?:ve|ile|vs\\.?) gercekte\\b',
      '\\bexpect(?:ations?|ed|ing)? ?(?:vs\\.?|versus|and|or|/|meets?|-) ?(?:the )?(?:real{1,2}ity|actual)\\b', '\\breality ?(?:vs\\.?|versus|and|/) ?(?:the )?expectations?\\b',
      '\\bexpect(?:ations?|ed) ?:[^]{0,160}?\\breality ?:', '\\b(?:instagram|dreams?|fantasy) (?:vs\\.?|versus) reality\\b',
      '\\bwhat (?:\\w{1,15} ){1,3}(?:expect|order|want)\\w{0,3}\\b[^.!?]{0,30}\\bwhat (?:\\w{1,15} ){1,3}(?:get|gets|got|receive|receives|find|finds)\\b(?! (?:ready|started))',
      '\\b(?:thinks?|thought|imagined?)\\b[^.!?]{0,40}\\b(?:vs\\.?|versus|and) (?:how|what) [^.!?]{0,20}\\b(?:really|actually)\\b',
      '\\b(?:kari?katur|cartoon)[^.!?]{0,60}\\bbeklen(?:ti|en|il)\\w{0,12}\\b(?! (?:as|yonet))', '\\bbeklen(?:ti|en|il)\\w{0,12}\\b(?! (?:as|yonet))[^.!?]{0,60}\\bkari?katur',
      '\\bcartoon[^.!?]{0,60}\\bexpectations?\\b', '\\bexpectations?\\b[^.!?]{0,60}\\bcartoon']),
    ysatir('gun_akisi', [
      '\\bbir gun(?:u|unu|unun)\\b', SIFAT_GUN + 'gunu\\b(?! kurtar)', '\\bbir gece(?:si|sini)\\b', '\\bbir gunum\\b',
      '\\bolarak (?:bir|1) gun(?:um|u)?\\b', '\\b\\w+(?:da|de|ta|te) (?:bir|1) gun(?:um|u)?(?=$|\\s?[:?!.,;()\\-\u2013\u2014])', '\\bilk gun(?:u|um|umuz)\\b',
      SIFAT_GUN + '(?:pazartesisi|salisi|carsambasi|persembesi|cumasi|cumartesisi)\\b',
      '\\bsabahtan aksama\\b', '\\bsabah(?:tan)? (?:aksam|gece)(?:a|ya)? kadar\\b', '\\b24 saati(?:m)?\\b', '\\bgunluk rutin' + RUTIN_EK,
      '\\bgun akisi\\b', '\\bsaat saat\\b',
      '\\b(?:a )?day in (?:the|my) life\\b', '\\b(?:a|one|my) (?:typical |normal |full )?day (?:of|as) (?:a|an|my)\\b',
      '\\bdaily routine\\b(?! (?:tasks?|reports?|work|jobs?|chores?|checks?))',
      '\\bfrom (?:morning|sunrise) (?:to|till|until) (?:night|evening|sunset)\\b', '\\b24 hours (?:of|in the life|as)\\b']),
    ysatir('once_sonra', ['\\boncesi (?:ve )?sonrasi\\b', '\\bonce(?:si)? (?:ve|/) sonra(?:si)?\\b', '\\bbefore ?(?:and|&|vs\\.?|/) ?after\\b']),
    ysatir('mit_gercek', ['\\befsane(?:ler|leri|si)?\\b', '\\byanlis bilinen\\b', '\\bsanilanin aksine\\b', '\\bmitler(?:i)?\\b', '\\bmit ve gercek',
      '\\bmyths?\\b', '\\bmisconceptions?\\b']),
    ysatir('karsilastirma', [
      '(?<!\\b(?:dogru|yarar|olur|gerekir|sart|lazim|mumkun|var|yok|ise|yeter) )\\bm[iu]\\b[^.!?,;\\n]{1,40}?(?<!\\b(?:dogru|yanlis|yarar|olur|gerekir|sart|lazim|mumkun|var|yok|ise|yeter) )\\bm[iu]\\b',
      '\\b(?:vs|versus|karsilastirma|kiyas)\\b', '\\barasindaki fark', '\\bvs\\.?\\b', '\\bcompared to\\b', '\\bdifference between\\b']),
    ysatir('hikaye', ['\\bhikaye(?:si|sini|miz|mizi)?\\b', '\\bvaka\\b',
      '\\bnasil (?:\\w+ )?(?:oldu|basardi|buldu|kazandi|batti|kurtardi|buyudu|kuruldu|degisti|donustu|olceklendi)\\b',
      '\\bstory of\\b', '\\b(?:success|customer|origin) story\\b', '\\bcase study\\b', '\\bhow (?:i|we|she|he|they) (?:built|grew|lost|turned|went|made|got)\\b']),
    ysatir('perde_arkasi', ['\\bperde arkas', '\\bisin mutfag', '\\bbehind the scenes\\b', '\\binside look\\b',
      '\\b(?:sabah|aksam|gece) rutin' + RUTIN_EK, SIFAT_GUN + '(?:sabahi|aksami|haftasi)\\b', '\\bbir haftam\\b',
      '\\b(?:morning|evening|night) routines?\\b']),
    ysatir('adim', ['\\badim adim\\b', '\\bnasil (?:yapilir|kurulur|hazirlanir|olusturulur|yazilir|kullanilir|ayarlanir)\\b', '\\b\\d{1,2} adim(?:da)?\\b',
      '\\bhow to\\b', '\\bstep[- ]by[- ]step\\b', '\\b\\d{1,2} steps?\\b']),
    ysatir('liste', ['\\b\\d{1,2} (?:hata|ipucu|yol|madde|kural|sey|taktik|yontem|aliskanlik|soru|neden|isaret|arac)', '\\bliste (?:yap|olsun|halinde|seklinde)',
      '\\bmadde madde\\b', '\\b\\d{1,2} (?:mistakes|tips|ways|things|rules|habits|reasons|signs|tools|questions)\\b', '\\btop \\d{1,2}\\b',
      '\\b(?:make it|as) a list\\b']),
  ]);
  const SAYILI_RE = new RegExp(['\\b\\d{1,2} (?:hata|ipucu|yol|madde|kural|sey|taktik|yontem|aliskanlik|soru|neden|isaret|arac)',
    '\\b\\d{1,2} (?:mistakes|tips|ways|things|rules|habits|reasons|signs|tools|questions)\\b', '\\btop \\d{1,2}\\b',
    '\\b\\d{1,2} adim(?:da)?\\b', '\\b\\d{1,2} steps?\\b'].join('|'));
  const SAYI_EZER = new Set(['beklenti_gercek', 'gun_akisi', 'perde_arkasi']), CIZIM_RE = /\b(?:kari?katur|cartoon|caricatur|cizgi film|comic)/;

  function yapiIpucu(istem) {
    const s = niyetMetni(typeof istem === 'string' ? istem.slice(0, 4000) : istem == null ? '' : String(istem).slice(0, 4000));
    const tutan = s ? YAPI_ISARET.filter(k => k.re.test(s)).map(k => k.yapi) : [];
    const guclu = tutan.indexOf('beklenti_gercek') >= 0 ? tutan.filter(y => y !== 'karsilastirma') : tutan; // "expectation vs reality" karşılaştırma sayılmaz
    const sayili = SAYI_EZER.has(guclu[0]) && SAYILI_RE.test(s) && !(guclu[0] === 'beklenti_gercek' && CIZIM_RE.test(s)) ? guclu.find(y => y === 'liste' || y === 'adim') : null;
    return { yapi: sayili || guclu[0] || null, guclu, celiski: guclu.length > 1 };
  }
  /* vpux42 inceleme 1: otoYapiKonu(istem, izin) → sunucu Otomatik'te listeyi konuya daraltacaksa o yapı, yoksa ''. Sunucu
     otoYapiDaralt(proOtoIzinliIstem(pro, süre, istem), yapiSec(...)) ile aynı koşul: yapı DARALT_YAPI'da ve izinli biçimler arasında konu ile
     sohbet dışında güçlü (kapsanmamış) oyun işareti yok. Güçlü ya da zayıf sohbet işareti daraltmayı bozmaz ("bir stajyerin ilk günü,
     mesajlaşma ekranında" → Konu odaklı · Gün akışı). izin: Otomatik'in seçebileceği biçimler (dizi değilse hepsi). Katlama yapiIpucu gibi. */
  function otoYapiKonu(istem, izin) {
    const y = yapiIpucu(istem).yapi;
    if (!y || DARALT_YAPI.indexOf(y) < 0) return '';
    const s = niyetMetni(typeof istem === 'string' ? istem.slice(0, 4000) : String(istem).slice(0, 4000));
    const ok = b => b !== 'konu' && (!Array.isArray(izin) || izin.indexOf(b) >= 0);
    const ham = NIYET.filter(k => ok(k.bicim) && k.re.test(s)), kapsanan = new Set(ham.flatMap(k => k.kapsar));
    return ham.some(k => !kapsanan.has(k.bicim) && k.bicim !== 'sohbet') ? '' : y;
  }

  const sayi = x => typeof x === 'number' && Number.isFinite(x);
  const duzNesne = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function utf8(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length && (s.charCodeAt(i + 1) & 0xfc00) === 0xdc00) { n += 4; i++; } else n += 3;
    }
    return n;
  }
  const Host = () => (kok && kok.SmcAvSahne) || (gerek && gerek('aivideo-sahne-host.js'));

  /* sahnelerDenetle(liste) → { tamam:[{id,sure,veri,kod}], red:[{id,hata}], toplam } — sessiz kesme yok: sınırı aşan sahne red'e girer.
     hata: 'bicim' (id/kod yok), 'boyut' (kod > 12 KB), 'veri' (veri JSON > 16 KB ya da serileşmez), 'sinir' (25. sahne / toplam > 40 KB). */
  function sahnelerDenetle(liste) {
    const tamam = [], red = [], gor = new Set();
    let toplam = 0;
    for (const s of Array.isArray(liste) ? liste : []) {
      const id = duzNesne(s) && typeof s.id === 'string' && ID_RE.test(s.id) && !gor.has(s.id) ? s.id : null;
      if (!id) { red.push({ id: duzNesne(s) && typeof s.id === 'string' ? s.id.slice(0, 40) : '', hata: 'bicim' }); continue; }
      gor.add(id);
      if (typeof s.kod !== 'string' || !s.kod.length) { red.push({ id, hata: 'bicim' }); continue; }
      const n = utf8(s.kod);
      if (n > KOD_MAX) { red.push({ id, hata: 'boyut' }); continue; }
      let veri = {};
      if (s.veri !== undefined) {
        let j = null;
        try { j = duzNesne(s.veri) ? JSON.stringify(s.veri) : null; } catch (e) { j = null; }
        if (typeof j !== 'string' || utf8(j) > VERI_MAX) { red.push({ id, hata: 'veri' }); continue; }
        veri = JSON.parse(j);
      }
      if (tamam.length >= PRO_SAHNE_MAX || toplam + n > TOPLAM_MAX) { red.push({ id, hata: 'sinir' }); continue; }
      toplam += n;
      tamam.push({ id, sure: sayi(s.sure) && s.sure > 0 && s.sure <= 120 ? s.sure : 4, veri, kod: s.kod });
    }
    return { tamam, red, toplam };
  }

  /* zamanlar(sureler, n = 12) → [{k, t, sahne, yerel}] — k. an (k + 0,5) / n × toplam süre; sahne = o anı içeren sahnenin sırası,
     yerel = sahne içi saniye (1/30 sn'ye yuvarlı, sahne sonunu aşmaz). Geçersiz süre listesi → []. */
  function zamanlar(sureler, n) {
    n = Number.isInteger(n) && n > 0 && n <= 64 ? n : KARE_SAYI;
    if (!Array.isArray(sureler) || !sureler.length || !sureler.every(s => sayi(s) && s > 0)) return [];
    const top = sureler.reduce((a, b) => a + b, 0), out = [];
    for (let k = 0; k < n; k++) {
      const T = (k + 0.5) / n * top;
      let bas = 0, i = 0;
      while (i < sureler.length - 1 && T >= bas + sureler[i]) { bas += sureler[i]; i++; }
      const yerel = Math.min(Math.round((T - bas) * 30) / 30, Math.max(0, Math.floor(sureler[i] * 30 - 1) / 30));
      out.push({ k, t: T, sahne: i, yerel });
    }
    return out;
  }
  /* vpux29 (Y5 ara çözüm): gorulmeyen(sureler, n = 12) → temas sayfasının n anının hiçbirine düşmeyen sahne sayısı (zamanlar ile aynı
     örnekleme; süre kuralı sahnelerDenetle ile aynı: geçersiz ya da 120 sn'yi aşan süre 4 sn sayılır). Eleştirmen o sahneleri görmedi:
     arayüz sıfırdan büyükse "Kalite kontrolünden geçti" yazmaz. Örnekleme ve sunucuya giden ölçüm değişmez. Boş liste → 0. */
  function gorulmeyen(sureler, n) {
    if (!Array.isArray(sureler) || !sureler.length) return 0;
    const L = sureler.map(s => (sayi(s) && s > 0 && s <= 120 ? s : 4));
    const gor = new Set(zamanlar(L, n).map(z => z.sahne));
    return L.length - gor.size;
  }
  /* hucre(k) → temas sayfasında k. karenin yeri (satır satır, soldan sağa) */
  function hucre(k) {
    return { x: (k % SAYFA.sutun) * SAYFA.kw, y: Math.floor(k / SAYFA.sutun) * SAYFA.kh, w: SAYFA.kw, h: SAYFA.kh };
  }

  const tuvalYap = (w, h) => {
    if (typeof kok.OffscreenCanvas === 'function') return new kok.OffscreenCanvas(w, h);
    const cv = kok.document.createElement('canvas'); cv.width = w; cv.height = h; return cv;
  };
  const blobAl = (cv, tur) => (typeof cv.convertToBlob === 'function' && !cv.toBlob
    ? cv.convertToBlob({ type: tur })
    : new Promise((ok, red) => cv.toBlob(b => (b ? ok(b) : red(new Error('sayfa'))), tur)));

  /* vpux44: sahne başı kp1 ölçüm toplayıcısı. kare(id, olcum): o karenin sayaçları (en kötü değer kalır); yedek(id, neden): host yedek nedeni
     (ilk neden kalır). liste() → [{ s, kare, ms, ka, iy, ad, at, bos, n, kd, uc, ck }] (yalnız sorunlu sahneler; alanlar sunucu kuralSahne ile eş).
     vpux45 (kp1?v=4): kd düşük kontrastlı metin, uc saat/zaman çizgisi çakışması, ck kapanışta CTA nottan küçük (karelerin en kötüsü).
     İnceleme: kd yalnız sahnenin orta bölümündeki karelerde sayılır (kare(id, olcum, orta); orta === false → kd atlanır): giriş/çıkış
     animasyonunda soluklaşan yazı ihlal değildir (sahne istemi O kuralı ile eş). */
  const KD_ORTA = Object.freeze([0.2, 0.8]);   // sahnenin yerel süresinin kd sayılan bölümü
  const OLCUM_SAHNE_MAX = 24;
  function olcumTopla() {
    const m = new Map();
    const al = id => {
      if (typeof id !== 'string' || !ID_RE.test(id)) return null;
      if (!m.has(id)) { if (m.size >= OLCUM_SAHNE_MAX) return null; m.set(id, { s: id, kare: 0, ms: 0, ka: 0, iy: 0, ad: [], at: 0, bosKare: 0, n: '', kd: 0, uc: 0, ck: 0 }); }
      return m.get(id);
    };
    const say = v => (typeof v === 'number' && isFinite(v) && v > 0 ? Math.round(v) : 0);
    return {
      kare(id, o, orta) {
        const x = al(id);
        if (!x || !duzNesne(o)) return;
        x.kare++;
        x.ms = Math.max(x.ms, say(o.metinSigmadi)); x.ka = Math.max(x.ka, say(o.kirpilanAlan)); x.iy = Math.max(x.iy, say(o.ikonYok));
        x.at = Math.max(x.at, say(o.atlanan));
        if (orta !== false) x.kd = Math.max(x.kd, say(o.kontrastDusuk));
        x.uc = Math.max(x.uc, say(o.ustCakisma)); x.ck = Math.max(x.ck, say(o.ctaKucuk));
        if (typeof o.eleman === 'number' && o.eleman === 0) x.bosKare++;
        if (Array.isArray(o.ikonAd)) for (const a of o.ikonAd) if (typeof a === 'string' && x.ad.length < 4 && x.ad.indexOf(a.slice(0, 40)) < 0) x.ad.push(a.slice(0, 40));
      },
      yedek(id, neden) { const x = al(id); if (x && !x.n && typeof neden === 'string') x.n = neden.slice(0, 24); },
      liste() {
        const o = [];
        for (const x of m.values()) {
          const bos = x.kare > 0 && x.bosKare === x.kare ? 1 : 0;
          if (!(x.ms || x.iy || x.at || x.ka || bos || x.n || x.kd || x.uc || x.ck)) continue;
          o.push({ s: x.s, kare: x.kare, ms: x.ms, ka: x.ka, iy: x.iy, ad: x.ad, at: x.at, bos, n: x.n, kd: x.kd, uc: x.uc, ck: x.ck });
        }
        return o;
      },
    };
  }

  /* temasSayfasi(proje, sahneler, o) → Promise<{ blob, kareler:[{k, sahne, t, yerel, durum:'ok'|'yedek'}], zamanlar, boyut, red, olcum }>
     proje: kabuğun proje nesnesi (w, h, fps, tohum, palet, guvenli, dil; SmcAvSahne.projeTemizle süzer).
     o: { host (sınama/yeniden kullanım; verilmezse kp1 için yeni host açılır ve sonunda kapanır), tuval(w, h), ilerleme(oran) } */
  async function temasSayfasi(proje, sahneler, o) {
    o = o || {};
    const D = sahnelerDenetle(sahneler);
    if (!D.tamam.length) throw new Error('sahne');
    const Z = zamanlar(D.tamam.map(s => s.sure));
    const gerekli = [...new Set(Z.map(z => z.sahne))].map(i => D.tamam[i]);   // ≤ 12 sahne (host sınırı 16'nın altında)
    const H0 = o.host || null, HM = H0 ? null : Host();
    if (!H0 && !(HM && typeof HM.olustur === 'function')) throw new Error('host');
    const H = H0 || HM.olustur({ kaynak: KAYNAK, motor: () => null, sahneMax: PRO_SAHNE_MAX });
    const cv = (typeof o.tuval === 'function' ? o.tuval : tuvalYap)(SAYFA.w, SAYFA.h), ctx = cv.getContext('2d');
    const kareler = [], OL = olcumTopla(), birak = [];
    let an = null;   // şu an istenen kare: host 'kare' olayını kare sözü çözülmeden, aynı mesajda yayar
    if (typeof H.on === 'function') {
      try {
        birak.push(H.on('kare', x => { if (x && x.olcum) OL.kare(x.id, x.olcum, !(an && an.id === x.id && !an.orta)); }),
          H.on('yedek', x => { if (x) OL.yedek(x.id, x.neden); }));
      } catch (e) { /* eski host */ }
    }
    try {
      await H.ac({ proje });
      const sonuc = await H.yukle(gerekli.map(s => ({ id: s.id, sure: s.sure, veri: s.veri, kod: s.kod })));
      ctx.fillStyle = ZEMIN; ctx.fillRect(0, 0, SAYFA.w, SAYFA.h);
      for (const z of Z) {
        const s = D.tamam[z.sahne], r = hucre(z.k);
        let bmp = null;
        // yukle yalnız ilk aktifMax sahneyi bekler; kalanlar sonuc'ta yoktur ('bekliyor') ve host.kare onları tembel açar.
        // Bu yüzden YALNIZ açıkça reddedilen (ok === false) sahne atlanır; yedek/reddedilen sahnede host.kare zaten null döner.
        if (!(sonuc && sonuc[s.id] && sonuc[s.id].ok === false)) {
          an = { id: s.id, orta: z.yerel >= KD_ORTA[0] * s.sure && z.yerel <= KD_ORTA[1] * s.sure };
          try { bmp = await H.kare(s.id, z.yerel, SAYFA.kw, SAYFA.kh); } catch (e) { bmp = null; }
          an = null;
        }
        if (bmp) ctx.drawImage(bmp, r.x, r.y, r.w, r.h);    // bitmap sahibi host'tur; burada kapatılmaz
        else { ctx.fillStyle = YER_TUTUCU; ctx.fillRect(r.x + 8, r.y + 8, r.w - 16, r.h - 16); }
        kareler.push({ k: z.k, sahne: s.id, t: z.t, yerel: z.yerel, durum: bmp ? 'ok' : 'yedek' });
        if (typeof o.ilerleme === 'function') { try { o.ilerleme((z.k + 1) / Z.length); } catch (e) { /* arayüz */ } }
      }
      const blob = await blobAl(cv, 'image/png');
      return { blob, kareler, zamanlar: Z, boyut: blob && blob.size, red: D.red, olcum: OL.liste() };
    } finally {
      for (const f of birak) { try { if (typeof f === 'function') f(); } catch (e) { /* yok */ } }
      if (!H0) { try { H.kapat(); } catch (e) { /* yok */ } }
    }
  }

  /* yamaUygula(sahneler, yamalar) → { sahneler (yeni dizi; girdi değişmez), uygulanan:[i], hatalar:[{i, sahne, hata}] }
     yama: { sahne: id, eski, yeni } — eski sahne kodunda tam bir kez geçmeli ('yok' | 'cok'); eski+yeni ≤ 2 KB ('boyut');
     tur başı ≤ 8 yama (fazlası 'sinir'); yamalı sahne kodu 12 KB / toplam 40 KB'ı aşarsa o yama geri alınır ('kod_boyut').
     YASAK + sözdizimi denetimi kabukta (yukle → 'yasak' | 'derleme') ve sunucuda (aivideo-sahne-kontrol.js) yeniden çalışır. */
  function yamaUygula(sahneler, yamalar) {
    const L = (Array.isArray(sahneler) ? sahneler : []).map(s => (duzNesne(s) ? Object.assign({}, s) : s));
    const uygulanan = [], hatalar = [];
    const toplam = () => L.reduce((a, s) => a + (duzNesne(s) && typeof s.kod === 'string' ? utf8(s.kod) : 0), 0);
    (Array.isArray(yamalar) ? yamalar : []).forEach((y, i) => {
      const id = duzNesne(y) && typeof y.sahne === 'string' ? y.sahne : '';
      const hata = h => hatalar.push({ i, sahne: id.slice(0, 40), hata: h });
      if (i >= YAMA_MAX) return hata('sinir');
      if (!id || typeof y.eski !== 'string' || !y.eski.length || typeof y.yeni !== 'string') return hata('bicim');
      if (utf8(y.eski) + utf8(y.yeni) > YAMA_BOY) return hata('boyut');
      const s = L.find(x => duzNesne(x) && x.id === id);
      if (!s || typeof s.kod !== 'string') return hata('sahne');
      const a = s.kod.indexOf(y.eski);
      if (a < 0) return hata('yok');
      if (s.kod.indexOf(y.eski, a + 1) >= 0) return hata('cok');
      const eski = s.kod;
      s.kod = eski.slice(0, a) + y.yeni + eski.slice(a + y.eski.length);
      if (!s.kod.length || utf8(s.kod) > KOD_MAX || toplam() > TOPLAM_MAX) { s.kod = eski; return hata('kod_boyut'); }
      uygulanan.push(i);
    });
    return { sahneler: L, uygulanan, hatalar };
  }

  /* sayfaOzet(blob) → Promise<string> SHA-256 onaltılık (F19-6 iş imzası is_id|tur_no|sha256 için; imza sunucuda) */
  async function sayfaOzet(blob) {
    const C = kok.crypto && kok.crypto.subtle;
    if (!C || !blob || typeof blob.arrayBuffer !== 'function') throw new Error('ozet');
    const h = new Uint8Array(await C.digest('SHA-256', await blob.arrayBuffer()));
    return Array.from(h, b => b.toString(16).padStart(2, '0')).join('');
  }

  /* dongu(proje, sahneler, o) → Promise<{ sahneler, turlar:[{tur, sayfa, yama}], durum:'bitti'|'tur_max'|'durdu' }> — F19-7 kancası.
     o.elestir(sayfa, {tur, sahneler}) → Promise<{ yamalar, bitti }> ÇAĞIRANDAN gelir (sunucu ucu F19-6/7'de; burada ağ yok).
     o.onTur({tur, sayfa, yama}) her turdan sonra (arayüz ilerlemesi); o.turMax ≤ 6 (varsayılan 3); o.dur() true → durur. */
  async function dongu(proje, sahneler, o) {
    o = o || {};
    if (typeof o.elestir !== 'function') throw new Error('elestir');
    const turMax = Number.isInteger(o.turMax) && o.turMax >= 1 ? Math.min(o.turMax, TUR_MAX) : 3;
    let L = sahnelerDenetle(sahneler).tamam;
    const turlar = [];
    for (let tur = 1; tur <= turMax; tur++) {
      if (typeof o.dur === 'function' && o.dur()) return { sahneler: L, turlar, durum: 'durdu' };
      const sayfa = await temasSayfasi(proje, L, { host: o.host, tuval: o.tuval });
      const c = (await o.elestir(sayfa, { tur, sahneler: L })) || {};
      const yama = yamaUygula(L, c.yamalar);
      L = sahnelerDenetle(yama.sahneler).tamam;
      const kayit = { tur, sayfa, yama };
      turlar.push(kayit);
      if (typeof o.onTur === 'function') { try { o.onTur(kayit); } catch (e) { /* arayüz */ } }
      if (c.bitti === true || !yama.uygulanan.length) return { sahneler: L, turlar, durum: 'bitti' };
    }
    return { sahneler: L, turlar, durum: 'tur_max' };
  }

  return Object.freeze({ KAYNAK, SURUM, PRO_SAHNE_MAX, AKTIF_IFRAME, VERI_MAX, KOD_MAX, TOPLAM_MAX, SAYFA, KARE_SAYI, YAMA_BOY, YAMA_MAX, TUR_MAX,
    BICIMLER, bicimBilgi, NIYET, NIYET_DISI, NIYET_URUN, NIYET_CELISKI, NIYET_KONU, niyetIpucu, niyetMetni, YAPI_SIRA, YAPI_ISARET, DARALT_YAPI, yapiIpucu, otoYapiKonu, sahnelerDenetle, zamanlar, gorulmeyen, hucre, temasSayfasi, yamaUygula, sayfaOzet, dongu, utf8 });
});
