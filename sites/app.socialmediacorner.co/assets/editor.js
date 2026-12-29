/* editor.js?v=f48 — SMC Editör (E1a + E1b + E5 + E2 + E3/E4 bağlama + E6a elle kurgu + E6b görsel iz + E8 düzen + UX E4 dışa aktarma penceresi + E6c-ek WebM süre/uzun klip uyarısı + E4-ek bitti birincili altlıkta + E6c-ek-3 süresiz WebM kaydına süre onarımı + E6c-ek-4 geçici hatada sınırlı yeniden deneme ve eklerken WebM ön uyarısı + puan turu 2: WebM süre okuma en çok 3 paralel, hata durumlarında "Kod: …", liste hatasında yerinde Yeniden dene, yüklenirken iskelet, kapalı/kilitte başlık dışa aktar düğmesi gizli) sayfası: /editor, /en/editor. window.smcEditorBasla(a) smc-hesap.js çağırır
   f20 (UX adım 1 / E1): "Kaydedildi · SS:DD" editörün kendi durum alanında (tek aria-live=polite, kabuk #not bandı kullanılmaz), Kaydet temizken
     ikincil kirliyken birincil (tek data-birincil, smcBirincil yeniden çalışır), liste görünümünde "MP4 dışa aktar" gizli, 0 klipte dışa aktarma pasif
     ve nedeni yazılı (aria-describedby=ed-disa-neden), bırakma notunda WebP, Kütüphaneden ekle alt bilgisinde birincil "N öğeyi ekle" (0 seçimde pasif + neden).
   f21 (UX adım 1 inceleme): seçim çubuğu + alt bilgi tek yapışkan dipte (.ed-sec-dip; uzun Kütüphanede "N öğeyi ekle" hep görünür, dibin
     altında kalan odaklı öğe görünür alana kaydırılır), tekil "Öğeyi ekle", aynı metinle biten ikinci kayıtta durum yeniden duyurulur.
   f22 (UX adım 2 / E2): tek durum görünümü durumKur (kit ck-durum--hata bölge / ck-uyari satır, kod yalnız ck-durum__kod, tek eylem): bayrak
     ve liste hatası ona geçti, liste gelmeden "Yeni proje" pasif + nedeni yazılı; yükleme hatası satırda bir kez (bant yalnız satır görünmüyorsa,
     odak sayfa başına kaymaz), satırda ad tek; süren işte düğmede süren fiil (surenKur); dışa aktarma bitince "Klip hazırlanıyor" kalkar,
     pencere sonucu gösterirken hata/iptal bandı yazılmaz.
   f24 (UX adım 3 / E3): dışa aktarma penceresi varken aşama değişimi kabuk duyurusuna (duyur) ayrıca yazılmaz; pencerenin tek canlı
     bölgesi (#ed-dp-canli) seyrek duyurur (aşama + %25/50/75). Pencere yoksa eski duyuru sürer.
   f23 (UX adım 2 inceleme): yükleme hatası satırı alt çubuğun (#ed-mb) / üst barın arkasında ya da kesikse görünmüyor sayılır
     (gorunurSinir + tam satır), "Kaydediliyor…" tek canlı bölgeden okunur, süren fiil düğmeyi genişletiyorsa etiket yerinde kalır,
     bölge başlıkları h2/h3 (seviye atlamaz), liste hatası başlıklı (kit §14), bayrak metni düğmeyi tekrarlamaz, dışa aktarma
     bitince "Klip hazırlanıyor" oynatıcının gerçek bekleme durumuna göre yeniden yazılır.
   f26 (UX adım 4 / E4, I29, O11): AI paneline sekmeAc verilir (araç satırındaki "AI ile kurgula" yalnız AI bölümünü açar; pencere
     yalnız bölümdeki "Yeni kurgu oluştur"dan açılır, kurgu hatası da orada: .eap-kurgu-hata artık önizleme üstüne taşınmaz).
     AI sonucunda sonucGoster(kip, fark) değişen klipleri çizelgede ve metinleri Metin bölümünde bir kez 8 sn çerçeveler
     (aiVurguKur; .ed-ai-degisti, ilk çizimde --ilk ile tek nabız; hareket azaltılmışsa CSS animasyonsuz). Sonraki her elle değişiklik,
     geri al / yinele ve proje değişimi vurguyu kaldırır (dizinler artık o öğeleri göstermez). Kalan kredi Düzelt'in hemen üstündeki
     kredi satırına (.eap-kredi-yuva) aynı satır olarak eklenir.
     İnceleme: "AI ile kurgula" kısayolu sekme seçimini hatırlamaz; özetteki "Değişen metinleri göster" (metinGoster → aiMetinGoster)
     Metin bölümünü açıp metin vurgusunu orada yeniden başlatır; art arda sonuçta nabız yeniden başlar (düzen okuması).
   f27 (UX adım 4 inceleme): yukarıdaki inceleme maddeleri bu sürümde.
   f28 (UX adım 5 / E5, D07): ?yeni=1 (palet "Yeni Editör projesi") açılışta bir kez okunur, adresten hemen silinir (replaceState);
     ilk liste yanıtı gelince "Yeni proje" akışı bir kez başlar (kapalı / kilitli / liste hatasında hiçbir şey; ?proje= önce gelir).
   f29 (UX adım 5 inceleme): ?yeni=1 tüketiminde hep doğru olan yeniKilit koşulu kalktı (200 dalında kilit hiç kurulmaz).
   f30 (UX adım 6 / YOL E6, genel düzen): çizelge ipucu paragrafı çizelgenin altında (önizleme + çizelge ilk ekrana sığsın; yükseklik
     editor-e6.css E6 bölümünde). "Klip silindi. Geri al" ve "Bu konumda bölünemez" notları araç çubuğunun altında yüzer (.ed6-yuzen,
     akışı itmez; telefonda alt çubuğun üstünde), biri açılınca öteki kalkar, sonraki işlemde kalkar. Sayaç "{n}/{m} klip", sınır title + ekran okuyucu metniyle
     (sayac_sinir); görsel iz yüklüyse araç çubuğunda "Mıknatıs açık · Alt ile kapat" (mıknatıs davranışı editor-iz.js'te, değişmedi).
   f31 (UX adım 6 inceleme): yüzen not sayacın sağından başlar, sayaç gizlenmez (editor-e6.css); telefonda alt çubuğun üstündeki
     "Bu konumda bölünemez" notu 8 sn sonra kalkar (fare üstünde / odakta beklerken kalmaz); mıknatıs açıklamasında "Mac'te Option";
     EN sınır aşımında tek klip "Delete 1 clip".
   f32 (Berkay 22.12, önizlemeden yükle): boş projede (0 klip) siyah önizleme alanı yükleme alanıdır (#ed-oniz-bos: simge, "Videolarını
     buraya bırak", birincil "Bilgisayardan seç" — boş projede sayfanın tek birinciliyse o; Kaydet kirli olsa da ikincil —, ikincil
     "Kütüphaneden seç", biçim/boyut ve Kütüphane notu); alanın boş yerine tıklama dosya seçiciyi açar, sürüklerken alan vurgulanır
     (sayfa kaplaması yerine). Boş projede oynat satırı ve alttaki ekle grubu gizli; çizelgede büyük kesikli kutu yerine ince şerit
     "Klip ekleyince burada sıralanır." + dışa aktarma nedeni (#ed-disa-neden). Klip varken alt grup: "Bilgisayardan ekle" ·
     "Kütüphaneden ekle" · "Klibi değiştir" (kit açılır paneli: Bilgisayardan · Kütüphaneden; yalnız tek klip seçiliyken etkin, değilse
     aria-disabled + nedeni title/aria-describedby, pasife dokunma nedeni duyurur). Değiştirme aynı yükleme/Kütüphane akışını kullanır
     (dosyalarEkle deg / secAc deg kipi: tek seçim, "Bununla değiştir"); klipDegistir kaynak, tür, kesim, süre ve biçimi yeniler, sıra
     ve öbür alanlar (ses, AI/geçiş, etiket) kalır; tek geri al adımı. Proje JSON şeması ve sunucu değişmedi.
   f33 (önizlemeden yükle inceleme): boş projede yükleme sürerken alan "N dosya yükleniyor…" + İlerlemeyi gör (satırlara kaydırır);
     alan görüş dışındayken sürüklemede eski sayfa kaplaması; değiştirme hedefi nesne + sıra + iz (kaynak/tür/kesim) ile bulunur (AI
     panelinden geri al ya da Kaydet eşitlemesi klipleri kopyalasa da düşmez); boş projede ilk eklemeden sonra odak yeni klibe; alan
     tıklaması kutunun tamamında; değiştirme penceresinde sıra rozeti yok, seçim metni "Seçtiğin öğe klibin yerine konacak."; pencere
     değiştirme kipinde data-ed-degistir taşır (boş tür bloğu klibi değiştirir); alan kabuk .ters bağlamında (odak halkası).
   f34: içerik f33 ile aynı; ?v yayın öncesi bir kez daha artırıldı (f33 yerel ölçümde çağrıldı).
   f35 (UX adım 10 / YOL E10, I37–I40): güvenli kayıt editor-kayit.js'te (window.smcEditorKayit; yoksa eski elle Kaydet). Burada yalnız
     bağlantı: KY proje başına kurulur (projeGoster) / yokEt (oynaticiKapat); kirliKur her çağrıda KY.degisti() (değişiklik imzası
     aynıysa zamanlayıcı yeniden kurulmaz), otomatik kayıt yakında/sürüyorken durum "Kaydediliyor…", Kaydet yalnız otomatik kayıt
     takıldığında (ya da yokken) birincil; kaydet(b, {kip, bitti}): 'elle' eskisi gibi (meşgul + bildir), 'oto' düğmeyi meşgul etmez,
     bildirim vermez, ad kutusuna yazmaz, 409'da odağı çekmez; 'sessiz' (Kaydet ve çık / Yeniden dene) sonucu çağırana bırakır; her
     yol bitti'yi bir kez çağırır. Süren klip yüklemesi (yukSay) ve dışa aktarma (DS) otomatik kaydı bekletir. Kaydet düğmesi ve ⌘S
     KY.elle; terkSor KY.terkHazirla (üçüncü düğme "Kaydet ve çık"), terkGec ortak çıkış yolu.
   f36 (UX adım 10 inceleme): otomatik kayıtta boyut sınırı uyarısı proje başına bir kez (elle kayıtta eskisi gibi); takılı kayıt,
     404 kilidi, kopyayı yeniden açma ve proje kapanınca "Kaydet ve çık" meşguliyeti editor-kayit.js f2'de. ?v yayın öncesi bir kez daha artırıldı.
   f37 (UX adım 9 / YOL E9 + E8, I10–I12, I20; O13, O15, O6): proje listesi 2.0 ve "Yeni video" penceresi editor-liste.js'te
     (window.smcEditorListe; yoksa eski satırlar). Burada yalnız bağlantı: liste çizimi LS.ciz (küçük resimli O13 satırı, ⋯ Yeniden
     adlandır · Kopyala · Sil, 8 üstünde arama/sıralama, "Kaldığın yerden devam et", saklama satırı); "Yeni proje" / boş liste eylemi /
     ?yeni=1 önce pencereyi açar (yeniAc; oran ck-seg + ad, iptalde proje açılmaz), yeniProje(b, {oran, ad, adOto}) seçimle POST eder
     (sabit 9:16 + "Adsız proje" kalktı). Adı boş bırakılan projede ilk eklenen dosyanın (yükleme ya da Kütüphane) adı proje adı olur
     (adOtoUygula, bir kez; ad kutusuna yazılınca kapanır). Listeye dosya bırakmak pencere açmaz (son oran + tarih adı, ad dosyadan).
   f38 (UX adım 9 inceleme): adOtoUygula proje doluysa (ör. ilk klipler AI ile eklendi) kapanır, ad değişmez; "Yeni proje" gizliyken
     (boş liste) pencerenin odak dönüşü görünür boş durum eylemine (yoksa "Projeler" başlığına); silme onayından sonra odak listede
     aynı sıradaki satırın Aç düğmesine (son satırsa bir öncekine, liste boşaldıysa "Projeler" başlığına).
   f39: içerik f38 ile aynı; ?v yayın öncesi bir kez daha artırıldı (f38 yerel ölçümde çağrıldı).
   f40 (UX adım 11 / YOL E11, I55–I56): dışa aktarma sonucu (sonucKur) — küçük video önizlemesi (aynı Blob'un object URL'si; sessiz,
     denetimli, kendiliğinden oynamaz, oran kutusu data-oran; URL birak()'ta bırakılır, pencere kapanınca durur) ve "0:11 · 0,4 MB"
     satırı; kayıt sonrası "Kütüphanede gör" bağlantısı (Kütüphane sayfası, yeni sekme); kanal satırı yerinde kalır ama yalnız bağlı
     hesapları sayar (GET /app/connections, status 'connected'; okunamazsa gizli) + "Kuyrukta gör" / bağlı yoksa "Hesap bağla"
     (yeni sekme; sekmeye dönüşte yeniden okunur). Sunucu, studyo-kurgu-yayin.js ve otomatik Kütüphane kaydı davranışı değişmedi.
   f41 (E11 inceleme): kanal satırı düz satır içi akış (ayraç önceki sözcüğe bölünmez boşlukla bağlı, kırılınca "·" satır başına
     düşmez); yanıt beklenirken görünmez yer tutucu (data-bekle, geç yanıtta pencere altlığı kaymaz); okunamazsa yalnız "Kuyrukta
     gör"; Yayınla açıklaması yalnız metin kısmı (#ed-sonuc-kanal-m); 25 MB üstünde boyut uyarıyla aynı sayı (mbYaz); önizleme
     etiketi proje adıyla.
   f43 (UX adım 7 / YOL E7, I25–I28, O9): metin öğeleri çizelgede salt görünür ince şeritte (editor-iz f2, ciz({metinler}); sürükleme yok,
     JSON ve sunucu aynı); Metin sekmesinde Konum seçilirken (odak ya da fare segmentte; dokunmada 2,5 sn) 9:16 projede önizlemede güvenli
     alan kılavuzu (.ed-guvenli, aria-hidden; tuvalin kutusuna oturur, konumu CSS değişkeniyle; açıklaması segmentin aria-describedby'si);
     metin kutusunun "Metin" etiketi kart başlığı "Metin 1" ile çift olduğu için yalnız ekran okuyucuya. Denetçi select'leri editor-ses f3.
   f44 (E7 inceleme): kılavuz yalnız kesikli çerçeve (perde yok), sağ pay geniş, açıklama dürüst ("dışına taşarsa … altında kalabilir");
     odakla açılma yalnız klavyede (:focus-visible), fare çıkınca ve dokunmada 2,5 sn sonra her durumda kapanır; metin listesi yeniden
     çizilince kılavuz kapanır (Safari/Firefox'ta silinen öğe focusout vermez). Denetçi açılır listeleri editor-ses f4.
   (a = {istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici}).
   - Bayrak: window.smcHak.editor (hak-cip.js; {acik:true|false|null, kilit:bool}). Kapalıysa boş durum (#ed-kapali) gösterilir ve HİÇBİR istek
     atılmaz. S fazı: bayrak açık ama plan Pro/Enterprise değilse (kilit:true) #ed-kilit ("Pro’da var" + Planını yükselt) gösterilir, yine
     HİÇBİR istek atılmaz; liste/yeni proje isteği 403 plan_required dönerse de aynı kilit durumuna geçilir. hak-cip henüz yanıt almadıysa 'smc:editor' olayı beklenir (15 sn yedek). Karar 'hata' ise (/gen/quota okunamadı ya da
     yanıt gecikti) #ed-kok'ta kalıcı hata durumu + Yeniden dene; geç gelen 'smc:editor' olayı yine dinlenir ve kararı uygular.
   - Proje: liste / yeni / aç / kaydet / sil (/app/editor uçları). Kayıt: Kaydet düğmesi, ⌘S ve (f35) otomatik kayıt editor-kayit.js'te;
     kaydedilmemiş değişiklik varken beforeunload uyarısı; açık projeden çıkış (Projelere dön) ya da projeyi yeniden açma (409 Yeniden yükle) kaydedilmemiş
     değişiklik varken #dlg-ed-terk onayı ister. PUT gövdesi {json, surum, created_at[, ad]}; 409 (sürüm) "Bu proje başka yerde
     değişti" + Kopya olarak kaydet + Sayfayı yenile (bandı editor-kayit.js doldurur; KY yoksa eski metin + Yeniden yükle).
   - Çizelge (editor-cizelge.js): sürükle-bırak ve klavye (Alt + sol/sağ ok taşır, Delete siler) ile sıralama; kırpma tutamakları
     (aralık girdileri), oynatma konumundan bölme, silme; oran 9:16 / 1:1 / 16:9, yerleşim kapla / sığdır (json.kip, sunucu korur).
   - Klip ekleme: kütüphaneden (video/görsel, #dlg-ed-sec) ya da bilgisayardan (varlik.js yukle akışı; kopya yok).
     .mov / HEVC: canPlayType('video/mp4; codecs="hvc1"') + yerel meta yoklaması; açılamıyorsa engel, açılırsa uyarı.
   - Önizleme editor-oynat.js (en çok 2 <video>).
   - E1b metin katmanı: json.metinler [{metin, konum ust|orta|alt, bas, sure}] (en çok 20; sunucu bilinmeyen alanı korur); ekle / düzenle /
     sil paneli, önizlemede ve dışa aktarılan videoda görünür; kaydetmeden önce C.metinlerDogrula.
   - E1b dışa aktarma: başlıktaki #ed-disa → editor-disa.js aktar (sınır denetimi → varlık denetimi → kodla). İlerleme <progress>
     (role=progressbar) + İptal (AbortController); projeden çıkınca ya da başka proje açılınca dışa aktarma iptal edilir.
     Bitince (E5) panelde sonuç satırı: İndir (a[download], ad proje adından güvenli, objectURL geri alınır) + Kütüphaneye kaydet
     (varlik.js yukle = K1 akışı; bayrak kapalı 404 / kota 413 / ağ hatası kendi metniyle) + Yayınla / Paylaş (studyo-kurgu-yayin.js
     window.SmcYayin.ac, GENEL kip, aynı Blob; kanallar YAYIN_PLATFORM = publish.js PLATFORMS; /publish/media sınırı 25 MB: aşımda
     bilgi uyarısı, kart yine açılır, hızlı paylaş her boyutta çalışır, otomatik yayın sınırını kart denetler; kart açıkken düğme
     yeni kart açmaz, karta odaklanır). Blob tek elde: yeni dışa aktarma, projeden çıkış, başka proje ya da pagehide eski sonucu bırakır (kart kapanır).
   - E3/E4 (AI ile kurgula / düzelt): editor-ai-panel.js (window.smcEditorAIPanel) yalnız bayrak açıkken (ÖRNEK değil) projeye kurulur;
     ÖRNEK ve bayrak kapalıyken DOM ve davranış E2 ile aynıdır. AI ayrı bayrak taşımaz: sunucuda E3/E4 uçları editör bayrağının
     arkasındadır. Bağlama: her elle değişiklikten önce panel.adim(önceki json), değişiklikten sonra panel.guncelle() (elle değişen AI
     öğesi kilitlenir); PUT'tan hemen önce json = panel.kaydetOncesi(json), başarılı PUT'tan sonra panel.kaydedildi(); proje değişince
     (projeKur, liste, 409 Yeniden yükle) panel.yokEt() ve yeni projede yeniden kur. Panelin kendi yazımı (projeYaz) yalnız YEREL json'u
     değiştirir; AI yazımında E2 alanları (muzik, seslendirme, altyazi, logo) e2Koru ile korunur; geri al / geçmiş E2 alanlarını
     değiştirdiyse E2 paneli yeniden kurulur. AI isteği aiIstekKur ile (sinyal + 90 sn), öbür istekler a.istek ile (12 sn).
   - E6a elle kurgu: çizelge araç çubuğu (Geri al · Yinele · Böl (S) · Sil + "Klip n/40" sayacı + dışa aktarma uyarıları); AI paneli
     varsa düğmeler panelin geriAl/yinele'sini çağırır, yoksa yerel yığın (50 adım, aynı anahtar 1,5 sn içinde tek adım). Kırpma
     sürüklemesi 'kirp:i:alan' anahtarıyla tek adım. Boş projede bırakma alanı; sayfaya dosya bırakma (yalnız types 'Files') sayfadan
     çıkmaz: açık projede sona eklenir, listede yeni proje açılıp eklenir. Çoklu yükleme doğal ad sırasıyla, yer tutucularla (ad, %,
     İptal / Kaldır) sırayla yüklenir ve tek adımda (C.ekleCok) eklenir. Video 50 MB ön denetimi (V.TUR_MAX.video). Kütüphane
     seçicisinde çoklu seçim (tık seçer, çift tık / Enter hemen ekler). Silme sonrası 8 sn "Geri al". S böl, Boşluk oynat/duraklat
     (yalnız .ed-duzen ve çizelge kapsayıcısında, metin alanı dışında).
   - E6b görsel iz: editor-iz.js (window.smcEditorIz) yüklendiyse #ed-cizelge süreyle orantılı blokları olan izin liste kutusudur
     (tutamakla kırpma, oynatma başı, yakınlaştırma, çoklu seçim + tek adımda silme, konuma dosya bırakma); yüklenmezse E6a düğme
     listesi yedek olarak çizilir. İzde sayı/aralık girişleri seçili klip panelinde "Kesin değer" açılır bölümündedir; #ed-konum DOM'da
     kalır, gizlenir. Yükleme İptal'i süren PUT'u gerçekten durdurur (yukleKur: kendi XHR'ı abort + V.sil; şifrelemeye dokunmaz).
   DOM'suz saf işlevler module.exports ile Node testine açılır. Metinler M sözlüğünde (tr/en aynı anahtarlar). */
(function(kok){
'use strict';
var M={tr:{
  projeler:'Projeler',
  yeni:'Yeni proje',
  adsiz:'Adsız proje',
  ornek_ad:'Örnek proje',
  ac:'Aç',
  sil:'Sil',
  guncellendi:'Son değişiklik: {t}',
  bos:'Henüz proje yok. Yeni bir proje oluştur; kütüphanendeki ya da bilgisayarındaki videolarla başla.',
  yukleniyor:'Yükleniyor…',
  geri:'Projelere dön',
  ad:'Proje adı',
  kaydet:'Kaydet',
  kaydedildi:'Kaydedildi',
  kaydedildi_saat:'Kaydedildi · {s}',
  kaydedilmedi:'Kaydedilmemiş değişiklikler var',
  kaydediliyor:'Kaydediliyor…',
  cakisma:'Proje başka sekmede değişti',
  cakisma_aciklama:'Kaydetmeden önce en son hâlini yükle. Bu sekmedeki kaydedilmemiş değişiklikler kaybolur.',
  yeniden:'Yeniden yükle',
  onizleme:'Önizleme',
  oran:'En-boy oranı',
  kip:'Yerleşim',
  kapla:'Kapla',
  sigdir:'Sığdır',
  oynat:'Oynat',
  durdur:'Duraklat',
  konum:'Oynatma konumu',
  kutuphane:'Kütüphaneden ekle',
  bilgisayar:'Bilgisayardan ekle',
  dosya_sec:'Video ya da görsel dosyası seç',
  cizelge:'Zaman çizelgesi',
  cizelge_ipucu:'Klibi seçip Alt + sol/sağ okla taşı, Delete ile sil. Fareyle sürükleyerek de sıralayabilirsin.',
  cizelge_ipucu_iz:'Klibe dokun ya da tıkla; kenarlarındaki tutamakları sürükleyerek kes. Sıralamak için fareyle sürükle, telefonda klibe basılı tutup kaydır. Klavyede Alt + sol/sağ ok taşır, Delete siler.',
  bos_cizelge:'Çizelge boş. Kütüphaneden ya da bilgisayarından klip ekle.',
  klip:'Klip {n}: {tur}, {s}',
  secili:'Seçili klip',
  ed8_denetci:'Düzenleme bölümleri',
  ed8_klip:'Klip',
  ed8_metin:'Metin',
  ed8_ses:'Ses',
  ed8_altyazi:'Altyazı',
  ed8_logo:'Logo',
  ed8_ai:'AI',
  secili_yok:'Düzenlemek için çizelgeden bir klip seç.',
  baslangic:'Başlangıç',
  bitis:'Bitiş',
  sure:'Süre',
  bol:'Oynatma konumundan böl',
  sola:'Sola taşı',
  saga:'Sağa taşı',
  klip_sil:'Klibi sil',
  klip_sil_n:'{n} klibi sil',
  bolunemez:'Bu konumda bölünemez. Oynatma konumunu klibin içine al (kenarlardan en az 0,1 sn).',
  tasindi:'Klip {n}. sıraya taşındı',
  silindi:'Klip silindi',
  eklendi:'Klip eklendi',
  bolundu:'Klip ikiye bölündü',
  video:'Video',
  gorsel:'Görsel',
  daha:'Daha fazla göster',
  sec_bos:'Bu türde hazır dosya yok.',
  sec_ekle:'{ad} ekle',
  yukleme:'{ad} yükleniyor',
  tur_yok:'Bu dosya türü eklenemez. MP4, MOV, WebM, PNG, JPEG ya da WebP seç.',
  hevc:'Bu video (büyük olasılıkla iPhone HEVC) tarayıcında açılamıyor. Telefonda Ayarlar › Kamera › Biçimler › En Uyumlu seçip yeniden çek ya da MP4 (H.264) olarak kaydet.',
  hevc_uyari:'MOV dosyası eklendi. iPhone HEVC videoları bazı tarayıcılarda oynatılamaz; önizleme açılmazsa MP4 (H.264) kullan.',
  oynatilamaz:'Bu video tarayıcında açılamıyor. MP4 (H.264) olarak kaydedip yeniden dene.',
  sure_yok:'Videonun süresi okunamadı; çizelgeye eklenemedi.',
  sure_okunuyor:'Video süresi okunuyor ({i}/{n})…',
  sure_yok_webm:'Bu WebM videonun süresi okunamadı (ekran kayıtlarında sık olur); çizelgeye eklenemedi. Videonun MP4 sürümünü yükle.',
  boyut_uyari:'Proje boyut sınırına yaklaştı ({b} / {m} bayt).',
  boyut_asim:'Proje çok büyük; bazı klipleri silip yeniden kaydet.',
  klip_max:'Bir projede en çok {n} klip olabilir.',
  ad_gecersiz:'Proje adı 1–80 karakter olmalı.',
  dogrula:'Proje kaydedilemedi: çizelgede geçersiz bir klip var.',
  ornek:'Örnek kipte kayıt ve yükleme yapılmaz.',
  sil_metin:'“{ad}” kalıcı olarak silinecek. Kütüphanendeki dosyalar silinmez.',
  sil_ok:'Proje silindi',
  proje_yok:'Proje bulunamadı; silinmiş olabilir.',
  limit:'En çok {max} proje olabilir. Yenisi için birini sil.',
  cok_istek:'Çok fazla deneme. Biraz bekleyip yeniden dene.',
  bad_input:'Proje kaydedilemedi: geçersiz veri.',
  varlik:'Çizelgedeki bir dosya artık kütüphanende yok. O klibi silip yeniden kaydet.',
  varlik_tur:'Çizelgedeki bir dosyanın türü uygun değil.',
  not_ready:'Editör şu an hazırlanıyor. Biraz sonra yeniden dene.',
  genel:'Bir sorun oldu. Yeniden dene.',
  ag:'Bağlantı kurulamadı. İnternetini kontrol edip yeniden dene.',
  bayrak_hata:'Editörün hesabında açık olup olmadığı denetlenemedi. Bağlantını kontrol et.',
  yeniden_dene:'Yeniden dene',
  kod:'Kod: {k}',
  liste_hata:'Projelerin yüklenemedi',
  liste_hata_d:'Liste şu an gelmedi; projelerin yerinde duruyor.',
  yeni_neden:'Proje listen yüklenince yeni proje açabilirsin.',
  olusturuluyor:'Oluşturuluyor…',
  siliniyor:'Siliniyor…',
  aciliyor:'Açılıyor…',
  bayrak_hata_b:'Editör şu an açılamadı',
  yer_hata_n:'{n} dosya eklenemedi; nedenleri Yüklenen dosyalar listesinde.',
  terk_yeniden:'Yeniden yüklersen bu sekmedeki kaydedilmemiş değişiklikler kaybolur.',
  terk_yeniden_evet:'Değişiklikleri at ve yükle',
  metinler:'Metin katmanı',
  metin_ipucu:'Başlık metinleri önizlemede ve dışa aktarılan videoda görünür. Yeni metin oynatma konumundan başlar.',
  metin_ekle:'Metin ekle',
  metin_bos:'Henüz metin yok.',
  metin_oge:'Metin {n}',
  metin_alan:'Metin',
  metin_konum:'Konum',
  guvenli_alan:'Güvenli alan',
  konum_kilavuz:'Seçerken önizlemede güvenli alan çerçevesi çıkar. Metnin çerçevenin dışına taşarsa Reels, TikTok ve Shorts’ta düğmelerin altında kalabilir.',
  ust:'Üst',
  orta:'Orta',
  alt:'Alt',
  metin_sil:'Metni sil',
  metin_sil_ad:'Metin {n} sil',
  metin_varsayilan:'Başlık',
  metin_gecersiz:'Metin 1–120 karakter olmalı ve tek başına bir dosya bağlantısı olamaz.',
  metin_max:'Bir projede en çok {n} metin olabilir.',
  metin_eklendi:'Metin eklendi',
  metin_silindi:'Metin silindi',
  metin_kayit:'Proje kaydedilemedi: metin katmanında geçersiz bir öğe var.',
  disa_ornek:'Örnek kipte dışa aktarma yapılmaz.',
  disa_neden:'Dışa aktarmak için önce bir klip ekle.',
  disa_suruyor:'Dışa aktarma sürüyor. Bitmesini bekle ya da iptal et.',
  sonuc_baslik:'Video hazır',
  hazir_sonuc:'{ad} hazır. İndirebilir, kütüphaneye kaydedebilir ya da paylaşabilirsin.',
  indir:'İndir',
  kutuphane_kaydet:'Kütüphaneye kaydet',
  kutuphane_suruyor:'Kütüphaneye kaydediliyor…',
  kutuphane_ok:'Video kütüphaneye kaydedildi.',
  kutuphane_gor:'Kütüphanede gör',
  kutuphane_kapali:'Kütüphane hesabında henüz açık değil. Videoyu indirip saklayabilirsin.',
  kutuphane_kota:'Kütüphane kotan dolu. Kütüphaneden kullanmadığın varlıkları silip yeniden dene; videoyu bu arada indirebilirsin.',
  kutuphane_boyut:'Video kütüphane için çok büyük. Daha kısa bir kurgu dışa aktar ya da videoyu indir.',
  kutuphane_ag:'Bağlantı kurulamadı; video kütüphaneye kaydedilmedi. İnternet bağlantını denetleyip yeniden dene.',
  ai_kredi:'Kalan AI Video kredisi: {n}',ai_kredi_yon:'AI Video kredisi: Sınırsız · yönetici',
  yayinla:'Yayınla / Paylaş',
  yayin_boyut:'Video {mb} MB; otomatik yayın en çok 25 MB kabul eder. Hızlı paylaş (indir, açıklamayı kopyala, sayfayı aç) her boyutta çalışır; otomatik yayın için daha kısa bir kurgu dışa aktar.',
  yayin_yok:'Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.',
  kanal_bagli:'Bağlı hesapların: {l}',
  kanal_yok:'Bağlı hesap yok',
  hesap_bagla:'Hesap bağla',
  kuyrukta_gor:'Kuyrukta gör',
  yeni_sekme:' (yeni sekmede açılır)',
  sonuc_oniz:'Önizleme: {ad}',
  arac:'Kurgu araçları',
  geri_al:'Geri al',
  uyari_kapat:'Kapat',
  yinele:'Yinele',
  bol_kisa:'Böl (S)',
  sil_kisa:'Sil',
  sayac:'{n}/{m} klip',
  sayac_sinir:'MP4 dışa aktarma en çok {m} klip alır',
  miknatis:'Mıknatıs açık · Alt ile kapat',
  miknatis_aciklama:'Kırparken klip kenarı oynatma başına ve klip sınırlarına yapışır. Kapatmak için sürüklerken Alt’ı (Mac’te Option) basılı tut.',
  sinir_asim:'Kurguda {n} klip var; MP4 dışa aktarma en çok {m} klip kabul eder. Dışa aktarmak için {f} klibi sil.',
  sinir_asim_1:'Kurguda {n} klip var; MP4 dışa aktarma en çok {m} klip kabul eder. Dışa aktarmak için 1 klibi sil.',
  uzun_uyari:'{n}. klip: {m}',
  bol_ipucu:'Oynatma başını bir klibin içine getir',
  geri_alindi:'Geri alındı',
  yinelendi:'Yinelendi',
  geri_yok:'Geri alınacak bir adım yok',
  yinele_yok:'Yinelenecek bir adım yok',
  birak_b:'Videolarını buraya bırak',
  birak_alt:'Birden fazla video seçebilirsin. Sırayla birleştirilir.',
  pc_sec:'Bilgisayardan seç',
  kut_sec:'Kütüphaneden seç',
  birak_not:'MP4, MOV, WebM, PNG, JPG, WebP · video en fazla {mb}',
  kutuphane_not:'Yüklediğin her dosya Kütüphanene de kaydedilir.',
  kaplama:'Bırak, sona eklensin',
  kaplama_liste:'Bırak, yeni projeye eklensin',
  video_buyuk:'Bu video {mb}; en fazla {max} olabilir. Telefonundan 1080p olarak dışa aktar ya da videoyu kısaltıp yeniden dene.',
  cok_eklendi:'{n} klip eklendi',
  yerler:'Yüklenen dosyalar',
  iptal:'İptal',
  kaldir:'Kaldır',
  iptal_ad:'{ad} yüklemesini iptal et',
  kaldir_ad:'{ad} satırını kaldır',
  yer_hata:'{ad}: {neden}',
  yer_bekliyor:'Sırada',
  yer_iptal:'İptal edildi',
  yer_iptal_suruyor:'Projeye eklenmeyecek; yükleme başladığı için dosya Kütüphane\'ye yine kaydedilebilir',
  yer_durdu:'Yükleme durduruldu; dosya Kütüphane\'ye kaydedilmedi',
  cok_silindi:'{n} klip silindi',
  kesin_deger:'Kesin değer',
  cok_secili:'{n} klip seçili; Sil hepsini kaldırır',
  sil_geri:'Klip silindi.',
  sec_cok:'{n} öğeyi ekle',
  sec_cok_1:'Öğeyi ekle',
  sec_secildi:'{n} öğe seçildi',
  sec_ipucu:'Tıklayarak birden fazla seç; çift tık ya da Enter seçtiklerinle birlikte bunu da hemen ekler.',
  sec_yok:'Eklemek için seç',
  sec_neden:'Henüz seçim yok. Eklemek için en az bir öğe seç.',
  birak_kapali:'Dosya eklemek için önce açık pencereyi kapat.',
  birak_geride:'Bıraktığın dosyalar eklenmedi. Onlar için açılan boş proje, proje listende duruyor.',birak_eksik:'Bıraktığın dosyalar eklenmedi.',birak_mesgul:'Önceki dosyalar hâlâ hazırlanıyor; bitince yeniden bırak.',
  kisayol_ipucu:'Kısayollar: S böl, Boşluk oynat, Delete sil, Cmd/Ctrl+Z geri al.',
  ekle_grup:'Klip ekle',
  cizelge_bos:'Klip ekleyince burada sıralanır.',
  degistir:'Klibi değiştir',
  degistir_pc:'Bilgisayardan',
  degistir_kut:'Kütüphaneden',
  degistir_neden:'Değiştirmek için çizelgeden bir klip seç.',
  degistir_tek:'Değiştirmek için yalnız bir klip seç.',
  degistirildi:'Klip {n} değiştirildi.',
  degistir_kayip:'Klip bu arada değiştiği için yeni dosya yerine konmadı. Dosyan Kütüphanende.',
  degistir_ipucu:'Seçili klibin yerine koyacağın öğeyi seç. Kesim yeni dosyaya göre baştan ayarlanır; metin, ses ve geçişler kalır.',
  degistir_uygula:'Bununla değiştir',
  degistir_sec_yok:'Değiştirmek için seç',
  degistir_sec_neden:'Henüz seçim yok. Yerine koymak için bir öğe seç.',
  degistir_secildi:'Seçtiğin öğe klibin yerine konacak.',
  bos_yuk_1:'1 dosya yükleniyor…',
  bos_yuk:'{n} dosya yükleniyor…',
  yer_gor:'İlerlemeyi gör'
},en:{
  projeler:'Projects',
  yeni:'New project',
  adsiz:'Untitled project',
  ornek_ad:'Sample project',
  ac:'Open',
  sil:'Delete',
  guncellendi:'Last changed: {t}',
  bos:'No projects yet. Create a new project and start with videos from your library or your computer.',
  yukleniyor:'Loading…',
  geri:'Back to projects',
  ad:'Project name',
  kaydet:'Save',
  kaydedildi:'Saved',
  kaydedildi_saat:'Saved · {s}',
  kaydedilmedi:'You have unsaved changes',
  kaydediliyor:'Saving…',
  cakisma:'Project changed in another tab',
  cakisma_aciklama:'Reload the latest version before saving. Unsaved changes in this tab will be lost.',
  yeniden:'Reload',
  onizleme:'Preview',
  oran:'Aspect ratio',
  kip:'Framing',
  kapla:'Fill',
  sigdir:'Fit',
  oynat:'Play',
  durdur:'Pause',
  konum:'Playhead',
  kutuphane:'Add from library',
  bilgisayar:'Add from computer',
  dosya_sec:'Choose a video or image file',
  cizelge:'Timeline',
  cizelge_ipucu:'Select a clip, move it with Alt + left/right arrow and delete it with Delete. You can also drag to reorder.',
  cizelge_ipucu_iz:'Tap or click a clip, then drag the handles on its edges to trim it. To reorder, drag it with the mouse, or on a phone press and hold the clip, then slide. On the keyboard, Alt + left/right arrow moves it and Delete removes it.',
  bos_cizelge:'The timeline is empty. Add clips from your library or your computer.',
  klip:'Clip {n}: {tur}, {s}',
  secili:'Selected clip',
  ed8_denetci:'Editing sections',
  ed8_klip:'Clip',
  ed8_metin:'Text',
  ed8_ses:'Audio',
  ed8_altyazi:'Captions',
  ed8_logo:'Logo',
  ed8_ai:'AI',
  secili_yok:'Select a clip in the timeline to edit it.',
  baslangic:'Start',
  bitis:'End',
  sure:'Duration',
  bol:'Split at playhead',
  sola:'Move left',
  saga:'Move right',
  klip_sil:'Delete clip',
  klip_sil_n:'Delete {n} clips',
  bolunemez:'Can’t split here. Move the playhead inside a clip (at least 0.1 s from its edges).',
  tasindi:'Clip moved to position {n}',
  silindi:'Clip deleted',
  eklendi:'Clip added',
  bolundu:'Clip split in two',
  video:'Video',
  gorsel:'Image',
  daha:'Show more',
  sec_bos:'No ready files of this type.',
  sec_ekle:'Add {ad}',
  yukleme:'Uploading {ad}',
  tur_yok:'This file type can’t be added. Choose MP4, MOV, WebM, PNG, JPEG or WebP.',
  hevc:'Your browser can’t open this video (most likely iPhone HEVC). On the phone, choose Settings › Camera › Formats › Most Compatible and record again, or save it as MP4 (H.264).',
  hevc_uyari:'MOV file added. iPhone HEVC videos don’t play in some browsers; if the preview doesn’t open, use MP4 (H.264).',
  oynatilamaz:'Your browser can’t open this video. Save it as MP4 (H.264) and try again.',
  sure_yok:'Couldn’t read the video’s length, so it wasn’t added to the timeline.',
  sure_okunuyor:'Reading video length ({i}/{n})…',
  sure_yok_webm:'Couldn’t read the length of this WebM video (common with screen recordings), so it wasn’t added to the timeline. Upload an MP4 version.',
  boyut_uyari:'The project is close to its size limit ({b} / {m} bytes).',
  boyut_asim:'The project is too large; delete some clips and save again.',
  klip_max:'A project can have at most {n} clips.',
  ad_gecersiz:'Project name must be 1–80 characters.',
  dogrula:'Couldn’t save: the timeline has an invalid clip.',
  ornek:'Saving and uploading are off in sample mode.',
  sil_metin:'“{ad}” will be deleted permanently. Files in your library stay.',
  sil_ok:'Project deleted',
  proje_yok:'Project not found; it may have been deleted.',
  limit:'You can have up to {max} projects. Delete one to create a new one.',
  cok_istek:'Too many attempts. Wait a moment and try again.',
  bad_input:'Couldn’t save: invalid data.',
  varlik:'A file in the timeline is no longer in your library. Delete that clip and save again.',
  varlik_tur:'A file in the timeline has an unsupported type.',
  not_ready:'The editor is getting ready. Try again shortly.',
  genel:'Something went wrong. Try again.',
  ag:'Couldn’t connect. Check your internet and try again.',
  bayrak_hata:'Couldn’t check whether the editor is on for your account. Check your connection.',
  yeniden_dene:'Try again',
  kod:'Code: {k}',
  liste_hata:'Couldn’t load your projects',
  liste_hata_d:'The list didn’t arrive just now; your projects are safe.',
  yeni_neden:'You can start a new project once your project list loads.',
  olusturuluyor:'Creating…',
  siliniyor:'Deleting…',
  aciliyor:'Opening…',
  bayrak_hata_b:'The editor can’t open right now',
  yer_hata_n:'{n} files couldn’t be added; the reasons are in the Uploading files list.',
  terk_yeniden:'If you reload, the unsaved changes in this tab will be lost.',
  terk_yeniden_evet:'Discard changes and reload',
  metinler:'Text layer',
  metin_ipucu:'Title text shows in the preview and in the exported video. New text starts at the playhead.',
  metin_ekle:'Add text',
  metin_bos:'No text yet.',
  metin_oge:'Text {n}',
  metin_alan:'Text',
  metin_konum:'Position',
  guvenli_alan:'Safe area',
  konum_kilavuz:'While you choose, the preview shows the safe area frame. If your text goes outside it, Reels, TikTok and Shorts buttons may cover it.',
  ust:'Top',
  orta:'Middle',
  alt:'Bottom',
  metin_sil:'Delete text',
  metin_sil_ad:'Delete text {n}',
  metin_varsayilan:'Title',
  metin_gecersiz:'Text must be 1–120 characters and can’t be just a file link.',
  metin_max:'A project can have at most {n} text items.',
  metin_eklendi:'Text added',
  metin_silindi:'Text deleted',
  metin_kayit:'Couldn’t save: the text layer has an invalid item.',
  disa_ornek:'Export is off in sample mode.',
  disa_neden:'Add a clip first to export.',
  disa_suruyor:'An export is running. Wait for it to finish or cancel it.',
  sonuc_baslik:'Video ready',
  hazir_sonuc:'{ad} is ready. You can download it, save it to your library or share it.',
  indir:'Download',
  kutuphane_kaydet:'Save to library',
  kutuphane_suruyor:'Saving to your library…',
  kutuphane_ok:'The video was saved to your library.',
  kutuphane_gor:'See in library',
  kutuphane_kapali:'The library is not turned on for your account yet. You can download the video to keep it.',
  kutuphane_kota:'Your library quota is full. Delete assets you no longer use from the library and try again; you can download the video meanwhile.',
  kutuphane_boyut:'The video is too large for the library. Export a shorter edit or download the video.',
  kutuphane_ag:'Could not connect; the video was not saved to your library. Check your internet connection and try again.',
  ai_kredi:'AI Video credits left: {n}',ai_kredi_yon:'AI Video credits: Unlimited · admin',
  yayinla:'Publish / Share',
  yayin_boyut:'The video is {mb} MB; automatic publishing accepts up to 25 MB. Quick share (download, copy the caption, open the page) works at any size; export a shorter edit for automatic publishing.',
  yayin_yok:'The sharing component did not load; download the video and share it manually.',
  kanal_bagli:'Connected accounts: {l}',
  kanal_yok:'No connected accounts',
  hesap_bagla:'Connect an account',
  kuyrukta_gor:'See the queue',
  yeni_sekme:' (opens in a new tab)',
  sonuc_oniz:'Preview: {ad}',
  arac:'Editing tools',
  geri_al:'Undo',
  uyari_kapat:'Dismiss',
  yinele:'Redo',
  bol_kisa:'Split (S)',
  sil_kisa:'Delete',
  sayac:'{n}/{m} clips',
  sayac_sinir:'MP4 export takes up to {m} clips',
  miknatis:'Snapping on · hold Alt to turn off',
  miknatis_aciklama:'While trimming, clip edges snap to the playhead and clip boundaries. Hold Alt (Option on Mac) while dragging to turn it off.',
  sinir_asim:'The edit has {n} clips; MP4 export accepts at most {m} clips. Delete {f} clips to export.',
  sinir_asim_1:'The edit has {n} clips; MP4 export accepts at most {m} clips. Delete 1 clip to export.',
  uzun_uyari:'Clip {n}: {m}',
  bol_ipucu:'Move the playhead inside a clip',
  geri_alindi:'Undone',
  yinelendi:'Redone',
  geri_yok:'Nothing to undo',
  yinele_yok:'Nothing to redo',
  birak_b:'Drop your videos here',
  birak_alt:'You can pick several. They are joined in order.',
  pc_sec:'Choose from computer',
  kut_sec:'Choose from library',
  birak_not:'MP4, MOV, WebM, PNG, JPG, WebP · video up to {mb}',
  kutuphane_not:'Every file you upload is also saved to your Library.',
  kaplama:'Drop to add at the end',
  kaplama_liste:'Drop to add to a new project',
  video_buyuk:'This video is {mb}; videos can be up to {max}. Export it from your phone at 1080p or trim it and try again.',
  cok_eklendi:'{n} clips added',
  yerler:'Uploading files',
  iptal:'Cancel',
  kaldir:'Remove',
  iptal_ad:'Cancel the upload of {ad}',
  kaldir_ad:'Remove the row for {ad}',
  yer_hata:'{ad}: {neden}',
  yer_bekliyor:'Queued',
  yer_iptal:'Canceled',
  yer_iptal_suruyor:'Won\'t be added to the project; the upload had already started, so the file may still be saved to your Library',
  yer_durdu:'Upload stopped; the file wasn\'t saved to your Library',
  cok_silindi:'{n} clips deleted',
  kesin_deger:'Exact values',
  cok_secili:'{n} clips selected; Delete removes them all',
  sil_geri:'Clip deleted.',
  sec_cok:'Add {n} items',
  sec_cok_1:'Add 1 item',
  sec_secildi:'{n} items selected',
  sec_ipucu:'Click to select several; double-click or Enter adds this one together with your selection right away.',
  sec_yok:'Select to add',
  sec_neden:'Nothing selected yet. Select at least one item to add.',
  birak_kapali:'Close the open window first to add files.',
  birak_geride:'The files you dropped weren’t added. The empty project created for them is in your project list.',birak_eksik:'The files you dropped weren’t added.',birak_mesgul:'The previous files are still being set up; drop again when it finishes.',
  kisayol_ipucu:'Shortcuts: S split, Space play, Delete remove, Cmd/Ctrl+Z undo.',
  ekle_grup:'Add clip',
  cizelge_bos:'Clips line up here once you add them.',
  degistir:'Replace clip',
  degistir_pc:'From computer',
  degistir_kut:'From library',
  degistir_neden:'Select a clip in the timeline to replace it.',
  degistir_tek:'Select just one clip to replace it.',
  degistirildi:'Clip {n} replaced.',
  degistir_kayip:'The clip changed in the meantime, so the new file wasn’t put in its place. Your file is in your Library.',
  degistir_ipucu:'Pick the item to put in place of the selected clip. The trim resets to the new file; text, audio and transitions stay.',
  degistir_uygula:'Replace with this',
  degistir_sec_yok:'Select to replace',
  degistir_sec_neden:'Nothing selected yet. Select one item to put in its place.',
  degistir_secildi:'The item you picked will take the clip’s place.',
  bos_yuk_1:'Uploading 1 file…',
  bos_yuk:'Uploading {n} files…',
  yer_gor:'See progress'
}};
var HEVC_TIP='video/mp4; codecs="hvc1"',BEKLE_MS=15000,YOKLA_MS=8000;

/* ---- E6c-ek-3 süre onarımı (DOM'suz, Node testine açık) ----
   Süresi okunamadan yüklenmiş videolar (MediaRecorder WebM; Kütüphane kaydında sure null) Editöre eklenirken süre okunursa kayda
   geriye dönük yazılır: POST /app/varlik/:id {sure} (V.guncelle). Sunucu yalnız oturum sahibinin video satırına, yalnız sure NULL iken
   yazar (ezmez; 0,1..36000 sn, 0,1 sn'ye yuvarlar). İstemci: sessiz (hata kullanıcıyı durdurmaz, bildirim yok); okunan süre yerel
   önbellekte tutulur ki aynı oturumda yeniden eklemede "süre bilinmiyor" uyarısı çıkmasın.
   E6c-ek-4: geçici hata (ağ/zaman aşımı = _s 0, 5xx, 408, 429, reddedilen/atan istek) oturum boyu "bitti" sayılmaz; kayıt bir
   sonraki fırsatta (seçici öğeyi yeniden çizer ya da süre önbellekten gelir) yeniden onarılır. Kayıt başına en çok SURE_DENEME
   (1 + 2 ek) istek; 2xx ya da kalıcı hata (öbür 4xx, ör. 400 bad_input) → o kayıt için oturumda bir daha istek yok. Uçuştaki istek
   bitmeden ikinci istek gitmez.
   E6c-ek-4 inceleme: geçici hatadan sonra en az SURE_BEKLE_MS (5 sn) beklenir (seçici art arda yeniden çizilirse ek denemeler
   saniyeler içinde tükenmesin); 401 geçici (oturum aynı sekmede yenilenebilir; yine en çok SURE_DENEME). */
var SURE_ONAR_MIN=0.1,SURE_ONAR_MAX=36000,SURE_DENEME=3,SURE_BEKLE_MS=5000,SURE_PARALEL=3;
function sureGecerli(s){return typeof s==='number'&&isFinite(s)&&s>=SURE_ONAR_MIN&&s<=SURE_ONAR_MAX}
/* geçici mi: varlik.js jsonIstek ağ hatası/zaman aşımında {_s:0} döner (reddetmez); _s'siz değer (Error, undefined) de geçici sayılır.
   401: oturum süresi sayfa açıkken dolmuş olabilir, kullanıcı aynı sekmede yeniden girebilir → geçici. 403/404/400 kalıcı. */
function geciciMi(r){var s=r&&typeof r==='object'&&typeof r._s==='number'?r._s:0;return s===0||s>=500||s===401||s===408||s===429}
function basariMi(r){return !!r&&typeof r==='object'&&(r.ok===true||(typeof r._s==='number'&&r._s>=200&&r._s<300))}
function sureOnarKur(V,simdi){
  var onb=new Map(),dur=new Map();   // dur: anahtar → {n: gönderilen istek, ucus: yanıt bekleniyor, bitti: 2xx/kalıcı hata/yaz, t: son geçici hata anı}
  var an0=typeof simdi==='function'?simdi:function(){return Date.now()};   // saat (test enjekte eder)
  function an(id){return id==null||id===''?'':String(id)}
  function bo(b){return typeof b==='number'&&isFinite(b)&&b>0?b:null}
  /* id yeniden kullanılabilir (marka_varlik'te AUTOINCREMENT yok, kalıcı silme var): girdi boyutla saklanır; iki tarafta da boyut
     biliniyor ve farklıysa girdi başka (silinmiş) kayda aittir → düşer, yeni kayıt için onarım hakkı da açılır */
  function eskiyse(k,b){var e=onb.get(k),bb=bo(b);if(e&&e.b!=null&&bb!=null&&e.b!==bb){onb.delete(k);dur.delete(k)}}
  function koy(k,s,b){var e=onb.get(k),bb=bo(b);onb.set(k,{s:s,b:bb!=null?bb:(e?e.b:null)})}
  function al(id,b){var k=an(id);if(!k)return null;eskiyse(k,b);return onb.has(k)?onb.get(k).s:null}
  /* yaz: süre sunucuda zaten var (ana yükleme yolu POST /app/varlik ile yazdı) → yalnız önbellek, onarım isteği gerekmez */
  function yaz(id,s,b){var k=an(id);if(!k||!sureGecerli(s))return;eskiyse(k,b);koy(k,s,b);if(!dur.has(k))dur.set(k,{n:0,ucus:false,bitti:true})}
  /* true: istek bu çağrıda gönderildi; false: geçersiz değer, istek uçuşta, kayıt bitti, deneme hakkı doldu ya da geçici hatadan
     sonraki bekleme (SURE_BEKLE_MS) sürüyor */
  function onar(id,s,b){
    var k=an(id);if(!k||!sureGecerli(s))return false;
    eskiyse(k,b);koy(k,s,b);
    var st=dur.get(k);if(!st){st={n:0,ucus:false,bitti:false};dur.set(k,st)}
    if(st.bitti||st.ucus||st.n>=SURE_DENEME||(st.t!=null&&an0()-st.t<SURE_BEKLE_MS))return false;
    st.n++;
    if(!V||typeof V.guncelle!=='function'){st.bitti=true;return true}
    st.ucus=true;
    function son(r){if(dur.get(k)!==st)return;st.ucus=false;if(basariMi(r)||!geciciMi(r))st.bitti=true;else st.t=an0()}
    try{Promise.resolve(V.guncelle(id,{sure:s})).then(son,function(){son(null)}).then(null,function(){})}catch(_){son(null)}
    return true;
  }
  return {al:al,yaz:yaz,onar:onar};
}
/* Kütüphane seçicisi süre tamamlayıcı (DOM'suz; seçici bağlar). o = {al(x)→sn|null (önbellek), oku(id)→Promise<sn|null>,
   onar(x,sn), etiket(s), oturum()→jeton, durum(i,n) | durum(null), mesgul()}. tamamla(listeAl, devam):
   - süresi bilinmeyen (sure null) video yoksa devam AYNI ANDA çağrılır (eski akış);
   - varsa en çok o.paralel() (varsayılan SURE_PARALEL = 3; yavaş ağda sureParalel → 1) kayıt aynı anda okunur (havuz: biten işçi
     sıradakini alır). İnceleme düzeltmesi: durum(i,n) BİTEN kayıt sayısıdır (başta bir kez durum(önceki,n), her okuma bitince +1);
     eşzamanlılık sınırı oturumlar arası ortaktır (yuva sayacı) ve uçuştaki kayıt yeniden okunmaz: yeni oturum aynı id için
     uçuştaki okumanın sözünü bekler (seçici kapanıp hemen açılınca 3+3 okuma ve çift imza isteği olmaz);
     tüm okumalar bitince liste YENİDEN alınır (okuma sırasında seçime eklenen süresiz video da okunur), her kayıt
     bu tamamlama içinde en çok bir kez denenir, sonra devam (okunamayanlar için klipKur'un "süre bilinmiyor" iletisi);
   - kilit oturum jetonuna bağlı: aynı oturumda ikinci tamamlama başlamaz (mesgul); oturum değişince (pencere kapandı, tür
     değişti) devam çağrılmaz ve kilit kendiliğinden geçersizleşir, yeni oturumdaki ekleme beklemez.
   - E6c-ek-4: okunamayan kayıt oturum boyu "okunamadı" diye saklanmaz; sonraki tamamlamada yeniden okunur, ama seçici oturumu
     (o.oturum jetonu: seçici açılışı/arama/kapanış) başına kayıt başına en çok SURE_DENEME okuma (1 + 2 ek); yeni seçici oturumunda
     sayaç sıfırlanır (yavaş bağlantıda üç zaman aşımı sayfa yenilemeden kurtarılabilir). oku kalıcı hatayla reddederse (geciciMi
     değil: ör. imza 404/403) kayıt sayfa boyu bir daha okunmaz.
   - süre önbellekte varsa (okundu, sunucu onarımı geçici hatayla kaldıysa) onar yeniden çağrılır; sureOnarKur gerekmiyorsa istek atmaz. */
function sureTamamlaKur(o){
  var kilit=null,okunan=new Map(),okJ=null,kalici=new Set();   // okunan: kayıt id → bu seçici oturumundaki okuma sayısı; kalici: sayfa boyu
  var ucus=new Map(),aktif=0,yuvaSira=[];                       // oturumdan bağımsız: uçuştaki okuma sözü (id → Promise) + ortak yuva
  function sinir(){var p=typeof o.paralel==='function'?o.paralel():SURE_PARALEL;return typeof p==='number'&&p>=1?Math.floor(p):1}
  function yuva(){return new Promise(function(r){if(aktif<sinir()){aktif++;r()}else yuvaSira.push(r)})}
  function yuvaBirak(){aktif--;while(yuvaSira.length&&aktif<sinir()){aktif++;yuvaSira.shift()()}}
  /* aynı id uçuştaysa aynı söz; değilse ortak yuva alınınca okunur (sırada beklerken oturum kapansa da okuma yapılır: sonuç önbelleğe
     ve sunucu onarımına gider, yeni oturum aynı sözü bekler) */
  function okuPaylas(id,k){
    var p=ucus.get(k);if(p)return p;
    p=yuva().then(function(){return Promise.resolve().then(function(){return o.oku(id)}).then(function(v){yuvaBirak();return v},function(e){yuvaBirak();throw e})});
    ucus.set(k,p);
    function temiz(){if(ucus.get(k)===p)ucus.delete(k)}
    p.then(temiz,temiz);
    return p;
  }
  function okuyorMu(){return kilit!==null&&kilit===o.oturum()}
  function tamamla(listeAl,devam){
    var j=o.oturum(),denenen=new Set();
    if(okuyorMu()){if(o.mesgul)o.mesgul();return 'mesgul'}
    if(j!==okJ){okJ=j;okunan=new Map()}
    function eksikMi(s){
      var x=s&&s.x;if(!x||x.tur!=='video'||x.sure!=null||x.id==null)return false;
      var c=o.al(x);if(c!=null){x.sure=c;o.onar(x,c);o.etiket(s);return false}
      var k=String(x.id);return !denenen.has(k)&&!kalici.has(k)&&(okunan.get(k)||0)<SURE_DENEME;
    }
    function birak(){if(kilit===j){kilit=null;o.durum(null)}}
    function tur(){
      if(o.oturum()!==j){birak();return}
      var eksik=(listeAl()||[]).filter(eksikMi);
      if(!eksik.length){birak();devam();return}
      kilit=j;
      var once=denenen.size,n=once+eksik.length,sira=0,biten=0,isci=[];
      o.durum(once,n);
      function sonraki(){                                         // havuz işçisi: sıradaki kaydı alır, bitince bir sonrakine geçer
        if(o.oturum()!==j||sira>=eksik.length)return;
        var s=eksik[sira++],k=String(s.x.id);denenen.add(k);okunan.set(k,(okunan.get(k)||0)+1);
        return okuPaylas(s.x.id,k).then(function(sn){
          if(!sureGecerli(sn)||s.x.sure!=null)return;
          s.x.sure=sn;o.onar(s.x,sn);o.etiket(s);
        },function(e){if(!geciciMi(e))kalici.add(k)}).then(null,function(){})
          .then(function(){biten++;if(o.oturum()===j&&kilit===j)o.durum(once+biten,n)}).then(null,function(){}).then(sonraki);
      }
      for(var w=0;w<Math.min(sinir(),eksik.length);w++)isci.push(Promise.resolve().then(sonraki).then(null,function(){}));
      Promise.all(isci).then(tur);
    }
    tur();
    return okuyorMu()?'okuyor':'bitti';
  }
  return {tamamla:tamamla,okuyorMu:okuyorMu};
}
/* yavaş bağlantı (Network Information API: effectiveType slow-2g/2g/3g ya da saveData) → süre okuma tek tek (paralel indirmeler aynı
   bant genişliğini paylaşıp YOKLA_MS/SURE_MS sınırını aşar, SURE_DENEME hakkını yer); bilgi yoksa SURE_PARALEL */
function sureParalel(c){return c&&typeof c==='object'&&(c.saveData===true||/(^|-)[23]g$/.test(String(c.effectiveType||'')))?1:SURE_PARALEL}
/* uzak (imzalı) video URL'sinin süresi (DOM'suz bağımlılıklarla; o = {belge, disa, ms}): videoYokla ile aynı kural (Infinity/0 →
   editor-disa sureOku), 0,1 sn'ye aşağı yuvarlanır; hata/zaman aşımı → null */
function urlSureOku(u,o){
  return new Promise(function(coz){
    var v,bitti=false,z=0;
    function son(sn){if(bitti)return;bitti=true;clearTimeout(z);try{v.removeAttribute('src');v.load()}catch(_){}
      coz(typeof sn==='number'&&isFinite(sn)&&sn>0?Math.floor(sn*10)/10:null)}
    try{v=o.belge.createElement('video')}catch(_){coz(null);return}
    v.preload='metadata';v.muted=true;
    v.addEventListener('loadedmetadata',function(){var sn=v.duration,D=o.disa;
      if((isFinite(sn)&&sn>0)||!D||typeof D.sureOku!=='function'){son(sn);return}
      clearTimeout(z);Promise.resolve().then(function(){return D.sureOku(v,o.ms)}).then(son,function(){son(null)})});
    v.addEventListener('error',function(){son(null)});
    z=setTimeout(function(){son(null)},o.ms);
    v.src=u;
  });
}
/* yükleme sonu (dosyaHazirla): ana yol (yukleKur) süreyi POST /app/varlik ile zaten yazdı → yalnız önbellek; yedek yol (V.yukle,
   ekSure taşımaz) → tek onarım isteği. r.sure videoYokla'da 0,1 sn'ye aşağı yuvarlanmış gelir (sunucu yuvarlaması bunu değiştirmez). */
function yuklemeSure(SO,tur,id,anaYol,sure,boyut){
  if(!SO||tur!=='video'||id==null)return false;
  if(anaYol){SO.yaz(id,sure,boyut);return false}
  return SO.onar(id,sure,boyut);
}

/* E6c-ek-4 WebM ön uyarısı (DOM'suz, Node testine açık): eklenen kliplerden ilk WebM'in uyarısı (editor-disa klipUyari; eşik
   SINIR.KLIP_SN = 180 sn, süre bilinmiyorsa p.bilinmiyor) ya da null. WebM olmayan klipler burada yok sayılır (eski bildirim yolu).
   Not: p.bilinmiyor kolu bugün savunma amaçlı: C.klipYap süresiz video klibi kurmaz (editor-disa klipUyari yorumu), süresi
   okunamayan WebM çizelgeye girmeden "sure_yok_webm" iletisi alır. Kol birim testinde açıkça çalıştırılır. */
function webmOnUyari(klipler,C,D){
  if(!D||typeof D.klipUyari!=='function'||typeof D.webmMi!=='function'||!klipler||typeof klipler.length!=='number')return null;
  for(var i=0;i<klipler.length;i++){var k=klipler[i];if(!D.webmMi(k))continue;var u=D.klipUyari(k,C);if(u)return u}
  return null;
}
/* E6c-ek-4 inceleme: notun ait olduğu klip mi (WebM + uyarı metni notla aynı). m boşsa false. */
function webmNotEsler(x,C,D,dil,m){
  if(!m||!D||typeof D.webmMi!=='function'||typeof D.klipUyari!=='function'||typeof D.metin!=='function'||!D.webmMi(x))return false;
  var u=D.klipUyari(x,C);return !!u&&D.metin(dil,u.kod,u.p)===m;
}
/* araç çubuğu altındaki klip uyarı listesi (aracCiz): nm = görünür WebM notunun metni ('' = not kapalı).
   → {notKalir, satirlar:[{n: 1 tabanlı sıra, m: metin}]}. Not görünürken notla aynı metinli WebM satırları listeye girmez (aynı cümle
   iki kez görünmez/okunmaz); notun klibi çizelgede kalmadıysa (silindi, geri alındı ya da başka uyarılı WebM kaldı) notKalir false
   ve satırlar not kapalıymış gibi (hepsi) döner. */
function klipUyariSatir(klipler,C,D,dil,nm){
  var r={notKalir:false,satirlar:[]};if(!D||typeof D.klipUyari!=='function'||!klipler)return r;
  var i;nm=nm||'';
  if(nm)for(i=0;i<klipler.length&&!r.notKalir;i++)r.notKalir=webmNotEsler(klipler[i],C,D,dil,nm);
  if(!r.notKalir)nm='';
  for(i=0;i<klipler.length;i++){var x=klipler[i],u=D.klipUyari(x,C);if(u&&!webmNotEsler(x,C,D,dil,nm))r.satirlar.push({n:i+1,m:D.metin(dil,u.kod,u.p)})}
  return r;
}
/* eklemeUyar ayrımı: w = WebM ön uyarısı (nota), digeri = WebM dışı ilk uyarı (not açılınca bildirim), ilk = tüm kliplerde ilk uyarı
   (not açılamazsa eski bildirim) */
function eklemeUyariAyir(klipler,C,D){
  var r={w:webmOnUyari(klipler,C,D),digeri:null,ilk:null};if(!D||typeof D.klipUyari!=='function'||!klipler)return r;
  for(var i=0;i<klipler.length&&!(r.digeri&&r.ilk);i++){var u=D.klipUyari(klipler[i],C);if(!u)continue;
    if(!r.ilk)r.ilk=u;if(!r.digeri&&!(typeof D.webmMi==='function'&&D.webmMi(klipler[i])))r.digeri=u}
  return r;
}
/* aynı işlem adımındaki "eklendi" duyurusuyla WebM uyarısı tek ckDuyur çağrısında (art arda çağrıda kit yalnız sonuncuyu okur) */
function duyuruBirlestir(onceki,m){
  if(!m)return onceki||'';if(!onceki)return m;
  return onceki.slice(-m.length)===m?onceki:onceki+' '+m;
}

/* ---- E6a saf yardımcılar (DOM'suz, Node testine açık) ---- */
/* Yerel geri al yığını (AI paneli yokken): elle değişiklikten ÖNCEKİ json saklanır; aynı anahtar 1,5 sn içinde tek adım (aiAdim kuralı) */
var BIRLESTIR_MS=1500,YEREL_MAX=50;
function adimBirlestir(son,anahtar,t){return !!anahtar&&!!son&&anahtar===son.a&&typeof son.t==='number'&&t-son.t<BIRLESTIR_MS}
function yerelYigin(){return {geri:[],ileri:[],son:{a:null,t:0}}}
/* true: yeni adım yazıldı; false: önceki adımla birleşti (yalnız zaman tazelenir) */
function yerelKaydet(y,json,anahtar,t){
  if(adimBirlestir(y.son,anahtar,t)){y.son.t=t;return false}
  y.geri.push(json);if(y.geri.length>YEREL_MAX)y.geri.shift();
  y.ileri=[];y.son={a:anahtar||null,t:t};return true;
}
/* geri / yinele: {json} ya da null (yığın boş); şimdiki json karşı yığına itilir, birleştirme sıfırlanır */
function yerelGeri(y,simdiki){
  if(!y.geri.length)return null;
  var j=y.geri.pop();y.ileri.push(simdiki);y.son={a:null,t:0};return {json:j};
}
function yerelYinele(y,simdiki){
  if(!y.ileri.length)return null;
  var j=y.ileri.pop();y.geri.push(simdiki);if(y.geri.length>YEREL_MAX)y.geri.shift();y.son={a:null,t:0};return {json:j};
}
/* sürüklenen şey dosya mı (H6: yalnız o zaman sayfa düzeyinde preventDefault) */
function dosyaSurukleMi(dt){
  var t=dt&&dt.types;if(!t)return false;
  if(typeof t.indexOf==='function')return t.indexOf('Files')>=0;
  if(typeof t.contains==='function')return t.contains('Files');
  return false;
}
/* H11: video boyut ön denetimi (sınır varlik.js TUR_MAX'tan okunur, sabit yazılmaz) */
function buyukMu(f,max){return !!f&&typeof f.size==='number'&&typeof max==='number'&&max>0&&f.size>max}
/* f32 (Berkay 22.12) Klibi değiştir: i. klibin kaynağı yeni klipten gelir. Kaynak, tür, kesim (bas/bit), kaynak süresi ve WebM biçimi
   yeniden yazılır (kesim yeni dosyanın tamamına, görselde varsayılan görsel süresine döner); öbür alanlar (klip sesi, AI/geçiş bilgisi,
   sahne etiketi, sunucunun koruduğu bilinmeyen alanlar) aynen kalır. Sıra değişmez. Geçersiz girdide AYNI dizi (kirli sayılmaz). */
var DEGISIR_ALAN=['kaynak','tur','bas','bit','sure','bicim'];
function klipDegistir(k,i,yeni){
  if(!Array.isArray(k)||!Number.isInteger(i)||i<0||i>=k.length||!yeni||typeof yeni!=='object'||typeof yeni.kaynak!=='string'||!yeni.kaynak)return k;
  var e=k[i],o={},a;
  if(e&&typeof e==='object')for(a in e)if(Object.prototype.hasOwnProperty.call(e,a)&&DEGISIR_ALAN.indexOf(a)<0)o[a]=e[a];
  DEGISIR_ALAN.forEach(function(x){if(yeni[x]!==undefined)o[x]=yeni[x]});
  var y=k.slice();y[i]=o;return y;
}
/* inceleme: değiştirme hedefinin izi (kaynak, tür, kesim). degBul: önce aynı nesne, sonra kayıtlı sırada aynı iz, sonra listede TEK
   eşleşen iz; bulunamazsa -1 (yanlış klibin üstüne yazılmaz) */
function degIz(x){return x&&typeof x==='object'?[x.kaynak,x.tur,x.bas,x.bit].join('|'):''}
function degBul(k,h){
  if(!Array.isArray(k)||!h||typeof h!=='object')return -1;
  var i=h.x?k.indexOf(h.x):-1;if(i>=0)return i;
  if(!h.iz)return -1;
  if(Number.isInteger(h.i)&&h.i>=0&&h.i<k.length&&degIz(k[h.i])===h.iz)return h.i;
  var bul=-1;for(var j=0;j<k.length;j++)if(degIz(k[j])===h.iz){if(bul>=0)return -1;bul=j}
  return bul;
}
/* tek tuş kısayolu (S böl, Boşluk oynat, Delete/Backspace sil): değiştirici tuşla ya da tekrar eden basışta yok */
function tekTus(ev){
  if(!ev||ev.metaKey||ev.ctrlKey||ev.altKey||ev.repeat)return null;
  if(ev.key==='s'||ev.key==='S')return 'bol';
  if(ev.key===' '||ev.key==='Spacebar'||ev.code==='Space')return 'oynat';
  if(!ev.shiftKey&&(ev.key==='Delete'||ev.key==='Backspace'))return 'sil';
  return null;
}
/* sayaç/uyarı durumu: n klip, dışa aktarma sınırı m → {asim, fazla} */
function sinirAsim(n,m){var f=n-m;return {asim:f>0,fazla:f>0?f:0}}
/* AI paneli betiği yüklenmediyse kullanılan yedekler (editor-ai-panel.js kisayol / metinAlaniMi ile aynı kural) */
function kisayolYedek(ev){
  if(!ev||ev.altKey||!(ev.metaKey||ev.ctrlKey))return null;
  if(ev.key==='z'||ev.key==='Z'||ev.code==='KeyZ')return ev.shiftKey?'yinele':'geri';
  if(ev.ctrlKey&&!ev.shiftKey&&(ev.key==='y'||ev.key==='Y'||ev.code==='KeyY'))return 'yinele';
  return null;
}
var METIN_TUR=['text','search','number','email','url','tel','password'];
function metinAlaniYedek(t){
  if(!t)return false;
  var ad=typeof t.tagName==='string'?t.tagName.toLocaleUpperCase('en-US'):'';
  if(ad==='INPUT'){var tur=String(t.type||(typeof t.getAttribute==='function'&&t.getAttribute('type'))||'text').toLocaleLowerCase('en-US');return METIN_TUR.indexOf(tur)>=0}
  return ad==='TEXTAREA'||ad==='SELECT'||t.isContentEditable===true;
}
/* Boşluk tuşu oynat/durdur için yutulabilir mi: yazı alanı, düğme, radyo, onay kutusu, bağlantı, özet değilse (sürgüde çalışır).
   Çizelgedeki klip düğmeleri data-ed6-bosluk taşır: odak çoğu zaman oradadır, Boşluk orada da oynatır (seçim Enter/tıklamayla). */
function boslukHedefMi(t){
  if(!t)return true;
  if(metinAlaniYedek(t))return false;
  var rol=typeof t.getAttribute==='function'?t.getAttribute('role'):null;
  if(typeof t.getAttribute==='function'&&t.getAttribute('data-ed6-bosluk')==='1')return true;
  var ad=typeof t.tagName==='string'?t.tagName.toLocaleUpperCase('en-US'):'';
  if(ad==='BUTTON'||ad==='A'||ad==='SUMMARY')return false;
  if(ad==='INPUT'){var tur=String(t.type||(typeof t.getAttribute==='function'&&t.getAttribute('type'))||'text').toLocaleLowerCase('en-US');return tur==='range'}
  return !(rol==='button'||rol==='radio'||rol==='checkbox'||rol==='switch'||rol==='tab'||rol==='menuitem'||rol==='option');
}

function metin(dil,k,p){
  var s=M[dil==='en'?'en':'tr'],r=Object.prototype.hasOwnProperty.call(s,k)?s[k]:k;
  if(p)r=r.replace(/\{(\w+)\}/g,function(m,a){return p[a]!=null?String(p[a]):m});
  return r;
}
/* Bayrak kararı: 'ornek' | 'acik' | 'kilit' (bayrak açık, plan Pro değil) | 'kapali' | 'hata' (hak okunamadı) | 'bekle' (hak-cip henüz yanıt almadı) */
function bayrakKarar(H,ornek){
  if(ornek)return 'ornek';
  var e=H&&typeof H==='object'?H.editor:null;
  if(!e||typeof e!=='object')return 'bekle';
  if(e.acik===true)return 'acik';
  if(e.kilit===true)return 'kilit';
  if(e.acik===null)return 'hata';
  return 'kapali';
}
/* PUT /app/editor/:id gövdesi: sunucu şeması {json, surum, created_at[, ad]} — ad yalnız değiştiyse */
function kayitGovde(D){
  var g={json:D.json,surum:D.surum,created_at:D.created_at};
  if(typeof D.ad==='string'&&D.ad!==D.kayitliAd)g.ad=D.ad;
  return g;
}
function hataMetin(j,dil){
  j=j&&typeof j==='object'?j:{};var s=j._s,k=j.error;
  if(!s||k==='network')return metin(dil,'ag');
  if(s===404)return metin(dil,'proje_yok');
  if(s===413||k==='boyut')return metin(dil,'boyut_asim');
  if(s===429)return k==='limit'?metin(dil,'limit',{max:typeof j.max==='number'?j.max:50}):metin(dil,'cok_istek');
  if(s===403&&k==='varlik')return metin(dil,'varlik');
  if(k==='varlik_tur')return metin(dil,'varlik_tur');
  if(s===400&&k==='bad_input')return j.field==='ad'?metin(dil,'ad_gecersiz'):metin(dil,'bad_input');
  if(s===503)return metin(dil,'not_ready');
  return metin(dil,'genel');
}
/* puan turu 2 (#4): destek için kısa hata kodu (hata metninin altında "Kod: …"): sunucu error alanı, yoksa HTTP durumu, ikisi de
   yoksa (ağ) 'network'. Yalnız [a-z0-9_.-] (en çok 40 karakter); başka değer 'genel'. */
function hataKod(j){
  j=j&&typeof j==='object'?j:{};
  var k=typeof j.error==='string'&&j.error?j.error:(typeof j._s==='number'&&j._s>0?String(j._s):'network');
  return /^[A-Za-z0-9_.-]{1,40}$/.test(k)?k:'genel';
}
/* puan turu 2 (#4): dışa aktarma hatasının destek kodu: hattın e.kod'u (geçerli biçimdeyse), HTTP yanıtıysa hataKod, yoksa 'export_error' */
function disaHataKod(e){
  if(e&&typeof e.kod==='string'&&/^[A-Za-z0-9_.-]{1,40}$/.test(e.kod))return e.kod;
  return e&&typeof e==='object'&&(typeof e._s==='number'||typeof e.error==='string')?hataKod(e):'export_error';
}
/* UX adım 2 (E2): editörün tek durum görünümü (AI Video SmcAvBrif.durum sözleşmesinin AYRI kopyası; kit/ dosyalarına dokunmaz).
   durumKur(d, dil, kap, tur, metin, kod, eylem, ek) → kap öğesini (yoksa yeni div) kit durumuna çevirir ve döndürür:
   - tur 'hata' (bölge): .ck-durum.ck-durum--hata role=alert > [h3.ck-durum__baslik] + p.ck-durum__metin + .ck-durum__eylem + p.ck-durum__kod
     (kit §14 sırası). Bir veri bölgesinin yerini alan arıza (bayrak okunamadı, proje listesi gelmedi).
   - tur 'uyari' | 'bilgi' ya da ek.satir: .ck-uyari[.ck-uyari--uyari|--hata] > .ck-uyari__govde > [p.ck-uyari__baslik] + p.ck-uyari__metin +
     p.ck-durum__kod + .ck-uyari__eylem (AV ile aynı iç düzen). Hata role=alert, öbürü role=status; ek.rolsuz → rol yok (kap zaten canlı bölge).
   Sınır/kota uyarı tonu, arıza hata tonu; renk kittedir (editör renk vermez). Hata kodu YALNIZ .ck-durum__kod içinde ("Kod: …"). En çok tek eylem
   düğmesi ({yazi, fn}); eylem varken metnin sonundaki "Yeniden dene." cümlesi düşer (düğme zaten söylüyor). innerHTML yok. */
function eylemsizMetin(m){
  m=String(m==null?'':m);
  var r=m.replace(/(^|[.!?…])\s*(Yeniden dene|Try again|Please try again)\.$/,'$1').trim();
  return r||m;
}
function durumKur(d,dil,kap,tur,m,kod,eylem,ek){
  ek=ek&&typeof ek==='object'?ek:{};
  tur=tur==='hata'||tur==='uyari'?tur:'bilgi';
  var k=kap||d.createElement('div'),bolge=tur==='hata'&&!ek.satir,on=bolge?'ck-durum__':'ck-uyari__';
  k.textContent='';while(k.firstChild)k.removeChild(k.firstChild);
  k.className=bolge?'ck-durum ck-durum--hata':'ck-uyari'+(tur==='bilgi'?'':' ck-uyari--'+tur);
  if(ek.rolsuz)k.removeAttribute('role');else k.setAttribute('role',tur==='hata'?'alert':'status');
  function p(etiket,cls,t){var e=d.createElement(etiket);e.className=cls;e.textContent=t;return e}
  var govde=k;
  if(!bolge){govde=d.createElement('div');govde.className='ck-uyari__govde';k.appendChild(govde)}
  else if(typeof d.createElementNS==='function'){
    /* kit §14: bölge hatasının işareti ikon dairesi (.ck-durum__ikon; renk kitten). Simge süs: aria-hidden */
    var NS='http://www.w3.org/2000/svg',ik=d.createElement('span'),sv=d.createElementNS(NS,'svg');
    ik.className='ck-durum__ikon';ik.setAttribute('aria-hidden','true');
    sv.setAttribute('viewBox','0 0 24 24');sv.setAttribute('focusable','false');sv.setAttribute('class','ed-ikon');
    ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18','M12 8v5','M12 16h.01'].forEach(function(x){var y=d.createElementNS(NS,'path');y.setAttribute('d',x);sv.appendChild(y)});
    ik.appendChild(sv);k.appendChild(ik);
  }
  /* inceleme (E2): bölge başlığı sayfa ağacına uyar: h1 "Editör" altında h2 (I03), "Projeler" h2'si altında h3 (I04, ek.seviye 3) */
  if(ek.baslik)govde.appendChild(p(bolge?(ek.seviye===3?'h3':'h2'):'p',on+'baslik',String(ek.baslik)));
  govde.appendChild(p('p',on+'metin',eylem&&eylem.yazi?eylemsizMetin(m):String(m==null?'':m)));
  var kp=kod?p('p','ck-durum__kod',metin(dil,'kod',{k:kod})):null;
  if(kp&&!bolge)govde.appendChild(kp);
  if(eylem&&eylem.yazi){
    var ey=d.createElement('div');ey.className=on+'eylem';
    var b=d.createElement('button');b.type='button';b.className='btn btn-cizgi btn-kucuk';b.textContent=eylem.yazi;
    if(typeof eylem.fn==='function')b.addEventListener('click',eylem.fn);
    ey.appendChild(b);govde.appendChild(ey);
  }
  if(kp&&bolge)govde.appendChild(kp);
  return k;
}
/* UX adım 2 (E2, O4): süren işte düğmenin görünür metni süren fiile döner ("Açılıyor…") + kabuk mesgul (aria-busy + aria-disabled +
   dönme simgesi + duyuru). inceleme: süren fiil düğmeyi genişletiyorsa (kısa "Aç" → "Açılıyor…") görünür etiket yerinde kalır, satır
   kaymaz (kabuk Faz 4 kuralı); süren iş simge + aria-busy + duyuruyla söylenir. Dönen bitir() önce kabuğun bitir işlevini çağırır, sonra
   (metin değiştiyse) düğmenin eski içeriğini (simge dahil) geri koyar. */
function genislik(b){try{return typeof b.getBoundingClientRect==='function'?b.getBoundingClientRect().width||0:0}catch(_){return 0}}
function surenKur(a,b,m){
  var once=Array.prototype.slice.call(b.childNodes||[]),bitir=a.mesgul(b,m),w0=genislik(b);
  b.textContent=m;
  var yazili=!(w0>0&&genislik(b)>w0+0.5);
  if(!yazili){b.textContent='';once.forEach(function(x){b.appendChild(x)})}
  return function(){
    bitir();
    if(!yazili||b.textContent!==m)return;   // fiil yazılmadıysa ya da bitişte metni başka kod değiştirdiyse dokunma
    b.textContent='';once.forEach(function(x){b.appendChild(x)});
  };
}
/* UX adım 2 (E2, I35): öğe görünür alanda mı? rect = getBoundingClientRect(); alt = görünür alanın alt sınırı (innerHeight ya da sabit alt
   çubuğun üst kenarı), ust = üst sınır (yapışkan üst barın alt kenarı; yoksa 0). inceleme: satırın TAMAMI bu aralıkta olmalı — 390 px'te
   alt çubuğun (.ed-mb) arkasında kalan ya da neden metni kesik satır görünmüyor sayılır. */
function gorunurMu(r,alt,ust){
  if(!r||typeof r.top!=='number'||typeof r.bottom!=='number')return false;
  alt=typeof alt==='number'&&alt>0?alt:0;ust=typeof ust==='number'&&ust>0?ust:0;
  return r.bottom>r.top&&r.top>=ust-1&&r.bottom<=alt+1;
}
/* inceleme (E2, I35): görünür alanın sınırları. Üst: yapışkan üst bar (.st-ust) alt kenarı. Alt: innerHeight ile ekranın altına yapışık
   görünür çubukların (editör alt çubuğu #ed-mb, kabuk alt sekmesi .st-sekme, çerez bandı .ckb) üst kenarının en küçüğü. */
var ALT_CUBUK=['#ed-mb','.st-sekme','.ckb'];
function gorunurSinir(d,h){
  h=typeof h==='number'&&h>0?h:0;var alt=h,ust=0;
  function rect(x){try{return x&&typeof x.getBoundingClientRect==='function'?x.getBoundingClientRect():null}catch(_){return null}}
  var u=d&&typeof d.querySelector==='function'?rect(d.querySelector('.st-ust')):null;
  if(u&&u.bottom>0&&u.bottom<h)ust=u.bottom;
  ALT_CUBUK.forEach(function(s){
    var r=d&&typeof d.querySelector==='function'?rect(d.querySelector(s)):null;
    if(r&&r.bottom>r.top&&r.top>0&&r.top<alt&&r.bottom>=h-1)alt=r.top;
  });
  return {ust:ust,alt:alt};
}
/* UX adım 2 (E2, I04): liste hatası metni + tonu. Sınır/kota (429) uyarı, öbürü hata. Genel metin tekrar etmez. */
function listeHata(j,dil){
  j=j&&typeof j==='object'?j:{};
  var hm=hataMetin(j,dil),g=metin(dil,'genel');
  /* inceleme: kit §14 iskeleti (ikon, başlık, metin, eylem): başlık "Projelerin yüklenemedi", metin nedeni (genelse güvence cümlesi) */
  return {tur:j._s===429?'uyari':'hata',baslik:metin(dil,'liste_hata'),metin:hm===g?metin(dil,'liste_hata_d'):hm,kod:hataKod(j)};
}
/* Kaydet yanıtı: ok (yeni sürüm) | cakisma (409) | genel (ağ/oturum/yetki: smc-hesap genelHata) | hata (metinli) */
function kayitYorum(j,dil){
  j=j&&typeof j==='object'?j:{};var s=j._s;
  if(s===200&&j.proje&&typeof j.proje.surum==='number')return {durum:'ok',surum:j.proje.surum};
  if(s===409)return {durum:'cakisma',metin:metin(dil,'cakisma'),surum:typeof j.surum==='number'?j.surum:null};
  if(!s||s===401||(s===403&&j.error!=='varlik'))return {durum:'genel'};
  return {durum:'hata',metin:hataMetin(j,dil)};
}
/* Silme yanıtı → bildirim + ekran okuyucu duyurusu aynı metin: 200 silindi (ok), 404 bulunamadı (uyari); öbürleri null (hata yolu) */
function silSonuc(j,dil){
  var s=j&&typeof j==='object'?j._s:0;
  if(s===200)return {metin:metin(dil,'sil_ok'),tur:'ok'};
  if(s===404)return {metin:metin(dil,'proje_yok'),tur:'uyari'};
  return null;
}
/* HEVC/.mov kararı. dosya {type,name}; hvc = canPlayType(HEVC_TIP) boş değil; yoklama true (açıldı) | false (açılmadı) | null (bilinmiyor).
   Dönüş null (sorun yok) ya da {engel, kod}: engel=true eklenmez. */
function hevcKarar(dosya,hvc,yoklama){
  var tip=dosya&&typeof dosya.type==='string'?dosya.type:'',ad=dosya&&typeof dosya.name==='string'?dosya.name:'';
  var mov=tip==='video/quicktime'||/\.mov$/i.test(ad);
  if(yoklama===false)return {engel:true,kod:mov&&!hvc?'hevc':'oynatilamaz'};
  if(mov)return {engel:false,kod:'hevc_uyari'};
  return null;
}
/* Sunucu tarihi UTC "YYYY-MM-DD HH:MM:SS" */
function tarihCoz(s){
  if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s))return null;
  var t=new Date(s.replace(' ','T')+'Z');return isNaN(t.getTime())?null:t;
}
function projeIdOku(arama){var m=/[?&]proje=(\d{1,15})(?:&|$)/.exec(typeof arama==='string'?arama:'');return m?Number(m[1]):0}
/* UX adım 5 (E5): palet "Yeni Editör projesi" → ?yeni=1. yeniIstekOku: yalnız tam yeni=1 ve proje= yokken true (açılacak proje önce gelir).
   yeniTemizle: aramadan yeni parametresini (her değeriyle) atar, ötekileri sırasıyla korur ('' ya da '?a=b') */
function yeniIstekOku(arama){var s=typeof arama==='string'?arama:'';return /[?&]yeni=1(?:&|$)/.test(s)&&!projeIdOku(s)}
function yeniTemizle(arama){
  var p=(typeof arama==='string'?arama:'').replace(/^\?/,'').split('&').filter(function(x){return !!x&&!/^yeni(?:=|$)/.test(x)});
  return p.length?'?'+p.join('&'):'';
}
/* Açılan projenin json'u: dize ise ayrıştır, bozuksa boş proje; kip yalnız 'sigdir' ya da yok ('kapla') */
function projeJson(C,ham){
  var j=typeof ham==='string'?C.ayristir(ham):ham;
  if(!j||typeof j!=='object'||Array.isArray(j))j=C.yeniProje('9:16');
  if(!Array.isArray(j.klipler))j.klipler=[];
  if(C.SABIT.ORAN.indexOf(j.oran)<0)j.oran=C.SABIT.ORAN[0];
  return j;
}
function kipAl(j){return j&&j.kip==='sigdir'?'sigdir':'kapla'}
function kopya(o,ek){var y={},a;for(a in o)if(Object.prototype.hasOwnProperty.call(o,a))y[a]=o[a];for(a in ek)y[a]=ek[a];return y}

/* ---- E3/E4 bağlama: AI isteği ----
   smc-hesap.js istek() 12 sn'de keser ve sinyal almaz; AI ucu (sunucuda LLM sınırı 60 sn) bu sürede yanıt veremeyebilir. smc-hesap.js
   33 sayfada yüklenir ve 6 pin testi ?v'sine bağlı; değiştirmek paralel dallarla çakışır. Bu yüzden YALNIZ /app/editor/:id/ai için
   burada kendi fetch'imiz var (aynı başlıklar, aynı {_s} biçimi), öbür bütün çağrılar a.istek'e (12 sn) değişmeden gider.
   o = {fetch, api, jeton(), istek, setTimeout, clearTimeout, AbortController, zaman?}.
   Dönüş istek(yol, yontem, govde, {signal}) → Promise<json>: süre dolunca {error:'zaman', _s:0}; ağ hatası {error:'network', _s:0};
   dışarıdan iptal (signal) → reject (editor-ai denetleyicisi 'iptal' sayar).
   editor.js'te fetch ve oturum deposu YALNIZ bu bölgede geçer (E1a testi bölge dışını yasaklar; bölge sonu işaretlidir). */
var AI_ZAMAN=90000,AI_YOL=/^\/app\/editor\/\d{1,15}\/ai$/,TOKEN_RE=/^[A-Za-z0-9_-]{43}$/;
/* smc-hesap tokenAl ve API ile aynı kaynak: önce sessionStorage, sonra localStorage 'smc-oturum'; meta[name="api-base"] */
function jetonOku(w){
  var r=null;
  ['sessionStorage','localStorage'].some(function(k){try{var s=w&&w[k],v=s&&s.getItem('smc-oturum');if(v&&TOKEN_RE.test(v)){r=v;return true}}catch(_){}return false});
  return r;
}
function apiTaban(belge){
  var m=belge&&typeof belge.querySelector==='function'?belge.querySelector('meta[name="api-base"]'):null;
  return m?String(m.getAttribute('content')||'').trim().replace(/\/+$/,''):'';
}
function aiFetch(w){return function(u,ist){return w.fetch(u,ist)}}
/* AI kredi bakiyesi (krediYenile(null)) /gen/quota'dan okunur (a.istek, 12 sn); sunucu gövdede anon UUID ister (girişli hesapta yalnız biçimi
   denetlenir). smc-anon YALNIZ okunur (yazılmaz); yoksa ya da geçersizse geçici UUID (crypto.randomUUID), o da yoksa '' (istek atılmaz). */
var ANON_RE=/^[0-9a-f-]{36}$/;
function anonOku(w){
  var v='';try{v=w&&w.localStorage?String(w.localStorage.getItem('smc-anon')||''):''}catch(_){v=''}
  if(ANON_RE.test(v))return v;
  var c=w&&w.crypto;try{v=c&&typeof c.randomUUID==='function'?String(c.randomUUID()):''}catch(_){v=''}
  return ANON_RE.test(v)?v:'';
}
function aiIstekKur(o){
  var sinir=Number(o.zaman)>0?Number(o.zaman):AI_ZAMAN;
  return function(yol,yontem,govde,sec){
    if(!AI_YOL.test(String(yol||'')))return o.istek(yol,yontem,govde);
    var dis=sec&&sec.signal?sec.signal:null;
    if(dis&&dis.aborted)return Promise.reject(new Error('iptal'));
    var h={'Accept':'application/json'},tok=typeof o.jeton==='function'?o.jeton():null;
    var ist={method:yontem||'POST',headers:h,credentials:'omit',cache:'no-store',mode:'cors'};
    if(tok)h.Authorization='Bearer '+tok;
    if(govde!==undefined){h['Content-Type']='application/json';ist.body=JSON.stringify(govde)}
    var AC=o.AbortController,ac=typeof AC==='function'?new AC():null,doldu=false,z=null;
    function dur(){if(ac&&!ac.signal.aborted)ac.abort()}
    if(ac){ist.signal=ac.signal;z=o.setTimeout(function(){doldu=true;dur()},sinir)}
    if(dis&&typeof dis.addEventListener==='function')dis.addEventListener('abort',dur);
    function temiz(){if(z!==null)o.clearTimeout(z);z=null;if(dis&&typeof dis.removeEventListener==='function')dis.removeEventListener('abort',dur)}
    var p;
    try{p=Promise.resolve(o.fetch(String(o.api||'')+yol,ist))}catch(e){p=Promise.reject(e)}
    return p.then(function(r){return r.text().then(function(x){var j=null;try{j=x?JSON.parse(x):{}}catch(_){j={}}
      if(!j||typeof j!=='object'||Array.isArray(j))j={veri:j};j._s=r.status;temiz();return j})})
    .then(null,function(e){
      temiz();
      if(dis&&dis.aborted&&!doldu)throw e instanceof Error?e:new Error('iptal');
      return doldu?{error:'zaman',_s:0}:{error:'network',_s:0};
    });
  };
}
/* ---- E3/E4 AI isteği bölgesi sonu ---- */
/* ---- E6b bağlama: iptal edilebilir yükleme ----
   varlik.js yukle() XHR'yi dışarı vermez; İptal başlamış yüklemeyi durduramıyordu (dosya Kütüphane'ye yine düşüyordu). varlik.js
   23 sayfada yüklenir ve şifreleme/K1 akışına bağlı; ona dokunmadan aynı adımlar (V.hazirla → V.olustur → PUT /app/varlik/:id/dosya →
   V.kucukPut) burada, YALNIZ dosya PUT'u kendi XHR'imizle yürür; iptal() XHR'yi abort eder ve açılmış satırı V.sil ile kaldırır.
   o = {V, xhr: () => XMLHttpRequest, taban: () => api kökü, jeton: () => oturum}. Önkoşul yoksa yukleKur null döner ve çağıran
   V.yukle'ye düşer (eski davranış). Dönüş yukle(file, ilerle) → {p: Promise<sonuç>, iptal: () => bool}; sonuç V.yukle ile aynı biçim
   ({ok:true,id,kucuk} | {ok:false,hata,id?,kaldirildi?}), iptalde {ok:false,iptal:true,id?,kaldirildi?}. iptal() yalnız gerçekten durdurduysa
   true döner (dosya PUT'u bittiyse false: dosya Kütüphane'dedir). Bu bölgede fetch, oturum deposu yazımı ve innerHTML yoktur (E1a testi). */
var YUKLE_YOL=/^\/app\/varlik\/[1-9]\d{0,15}\/dosya$/,YUKLE_ZAMAN=300000,YUKLE_AD=120;
function yukleXhr(w){return w&&typeof w.XMLHttpRequest==='function'?function(){return new w.XMLHttpRequest()}:null}
function yukleTamsayi(n,ust){n=Math.round(Number(n));return isFinite(n)&&n>0&&n<=ust?n:undefined}
/* varlik.js yukle() gövdesiyle aynı alanlar (ad temizliği, svg→png adı, en/boy ≤ 20000, süre 0,1 sn) */
function yukleGovde(h,file){
  var ad=String(file&&file.name!=null?file.name:'').replace(/[\u0000-\u001f\u007f]/g,' ').replace(/\s+/g,' ').trim().slice(0,YUKLE_AD);
  if(h.mime==='image/png'&&/\.svg$/i.test(ad))ad=ad.replace(/\.svg$/i,'.png');
  var g={tur:h.tur,mime:h.mime,boyut:h.govde&&h.govde.size};
  if(ad)g.ad=ad;
  var en=yukleTamsayi(h.en,20000),boy=yukleTamsayi(h.boy,20000),sure=h.sure!=null?Math.min(36000,Math.max(0,Math.round(h.sure*10)/10)):undefined;
  if(en)g.en=en;if(boy)g.boy=boy;if(sure)g.sure=sure;
  return g;
}
function yukleKur(o){
  var V=o&&o.V,yeni=o&&o.xhr;
  if(!V||typeof yeni!=='function'||typeof V.hazirla!=='function'||typeof V.olustur!=='function'||typeof V.sil!=='function')return null;
  return function(file,ilerle,ekSure){
    ilerle=typeof ilerle==='function'?ilerle:function(){};
    var durdu=false,tamam=false,x=null;
    function kaldir(id,ek){
      return Promise.resolve(V.sil(id)).then(function(sj){ek.kaldirildi=!!(sj&&sj._s>=200&&sj._s<300);return ek},
        function(){ek.kaldirildi=false;return ek});
    }
    function put(id,h){
      return new Promise(function(coz){
        var api=String(typeof o.taban==='function'&&o.taban()||''),yol='/app/varlik/'+id+'/dosya';
        if(!api||!YUKLE_YOL.test(yol)){coz({error:'network',_s:0});return}
        try{x=yeni();x.open('PUT',api+yol,true)}catch(_){x=null;coz({error:'network',_s:0});return}
        x.setRequestHeader('Content-Type',h.mime);
        var t=typeof o.jeton==='function'?o.jeton():null;if(t)x.setRequestHeader('Authorization','Bearer '+t);
        x.withCredentials=false;x.timeout=YUKLE_ZAMAN;
        if(x.upload)x.upload.onprogress=function(ev){if(ev&&ev.lengthComputable&&ev.total>0)ilerle('dosya',ev.loaded/ev.total)};
        var xx=x;
        x.onload=function(){var j={};try{j=JSON.parse(xx.responseText||'{}')}catch(_){j={}}j=j&&typeof j==='object'&&!Array.isArray(j)?j:{};
          j._s=xx.status;if(xx.status<200||xx.status>=300)j.ok=false;coz(j)};
        x.onerror=x.ontimeout=function(){coz({error:'network',_s:0})};
        x.onabort=function(){coz({iptal:true,_s:0})};
        x.send(h.govde);
      });
    }
    var p=Promise.resolve().then(function(){ilerle('hazirlik',0);return V.hazirla(file,false)}).then(function(h){
      if(durdu)return {ok:false,iptal:true};
      if(!h||h.hata)return {ok:false,hata:h&&h.hata?h.hata:{}};
      /* E6c-ek-2: V.hazirla Infinity süreli (MediaRecorder) WebM'de süre vermez; Editör sureOku ile okuduysa kayda o yazılır */
      if(h.tur==='video'&&h.sure==null&&typeof ekSure==='number'&&isFinite(ekSure)&&ekSure>0)h.sure=ekSure;
      return Promise.resolve(V.olustur(yukleGovde(h,file))).then(function(j){
        if(!j||!j.ok||!j.id)return {ok:false,hata:j||{}};
        var id=j.id;
        if(durdu)return kaldir(id,{ok:false,iptal:true,id:id});
        ilerle('dosya',0);
        return put(id,h).then(function(r){
          x=null;
          if(r.iptal||durdu)return kaldir(id,{ok:false,iptal:true,id:id});
          if(r._s<200||r._s>=300){
            var dokunma=r._s===401||r._s===403||r._s===404||r._s===409||(r._s===415&&r.error==='icerik');
            if(dokunma)return {ok:false,hata:r,id:id};
            return kaldir(id,{ok:false,hata:r,id:id});
          }
          tamam=true;
          if(!h.kucuk||typeof V.kucukPut!=='function'){ilerle('bitti',1);return {ok:true,id:id,kucuk:false}}
          ilerle('kucuk',1);
          return Promise.resolve(V.kucukPut(id,h.kucuk)).then(function(k){ilerle('bitti',1);return {ok:true,id:id,kucuk:!!(k&&k._s===200)}},
            function(){ilerle('bitti',1);return {ok:true,id:id,kucuk:false}});
        });
      });
    });
    return {p:p,iptal:function(){
      if(tamam||durdu)return false;
      durdu=true;
      if(x)try{x.abort()}catch(_){}
      return true;
    }};
  };
}
/* ---- E6b yükleme bölgesi sonu ---- */
/* ---- E8 düzen: denetçi sekmesi belleği ----
   Seçili denetçi sekmesi yalnız 'smc-ed8-sekme' anahtarında (proje verisi değil, yalnız arayüz tercihi); depolama kapalıysa sessiz. */
var ED8_SEKMELER=['klip','metin','ses','altyazi','logo','ai'],ED8_ANAHTAR='smc-ed8-sekme';
function sekmeOku(w){var v='';try{v=w&&w.localStorage?String(w.localStorage.getItem(ED8_ANAHTAR)||''):''}catch(_){v=''}return ED8_SEKMELER.indexOf(v)>=0?v:''}
function sekmeYaz(w,v){if(ED8_SEKMELER.indexOf(v)<0)return;try{if(w&&w.localStorage)w.localStorage.setItem(ED8_ANAHTAR,v)}catch(_){}}
/* ---- E8 sekme belleği sonu ---- */
/* AI yanıtı proje json'unu değiştirirken E2 alanları (muzik, seslendirme, altyazi, logo — ve AI'ın dokunmadığı başka üst alanlar)
   kaybolmasın: yeni json'da yoksa eskisinden geri konur. klipler/metinler/ai AI'ındır. Değişiklik yoksa aynı nesne döner. */
var E2_ALAN=['muzik','seslendirme','altyazi','logo'],AI_ALAN={klipler:1,metinler:1,ai:1};
function e2Koru(onceki,yeni){
  if(!onceki||typeof onceki!=='object'||!yeni||typeof yeni!=='object')return yeni;
  var has=Object.prototype.hasOwnProperty,ek=null,k;
  for(k in onceki){
    if(!has.call(onceki,k)||has.call(AI_ALAN,k)||has.call(yeni,k)||onceki[k]===undefined)continue;
    if(!ek)ek={};ek[k]=onceki[k];
  }
  return ek?kopya(yeni,ek):yeni;
}
/* /gen/quota yanıtı → AI Video kredi bakiyesi (aivideo_kredi.kalan; editör AI'ı aynı aylık vg havuzundan düşer) | null (alan yok/geçersiz) */
function krediKalan(r){var k=r&&typeof r==='object'&&r._s!==0&&r.aivideo_kredi;var n=k&&typeof k==='object'?k.kalan:null;return typeof n==='number'&&isFinite(n)&&n>=0?Math.floor(n):null}
/* 23.12 yönetici hesabı (sunucu aivideo_kalan.sinirsiz, user_perms 'admin'): kredi satırı sayı yerine "Sınırsız · yönetici" */
function krediYon(r){var k=r&&typeof r==='object'&&r._s!==0&&r.aivideo_kalan;return !!(k&&typeof k==='object'&&k.sinirsiz===true)}
/* AI panelinin istekleri (AI ucu, geçmiş, geri bildirim) 401'de editörün öbür çağrıları gibi smc-hesap genelHata'ya gider (oturum bitti
   yönlendirmesi); yanıt panele aynen döner (panel kendi metnini de yazar). Öbür durumlar (ağ, zaman, 402, 409…) panelde kalır. */
function oturumSar(istek,genelHata){
  return function(yol,yontem,govde,sec){
    return Promise.resolve(istek(yol,yontem,govde,sec)).then(function(j){
      if(j&&typeof j==='object'&&j._s===401&&typeof genelHata==='function'){try{genelHata(j)}catch(_){}}
      return j;
    });
  };
}

/* ---- E5: dışa aktarma sonucu (İndir / Kütüphaneye kaydet / Yayınla / Paylaş) ----
   Yayın kanalları form-worker publish.js PLATFORMS ile birebir (test denetler); kart (studyo-kurgu-yayin.js, GENEL kip) aynı dört
   kanalı gösterir. /publish/media en çok 25 MB kabul eder (kurgu-yayin MAX ile aynı): aşımda bilgi uyarısı gösterilir ama kart yine açılır; API'siz
   hızlı paylaş (indir + açıklamayı kopyala + sayfayı aç) her boyutta çalışır, otomatik yayın sınırını kart yüklemeden önce denetler.
   Kart açıkken Yayınla düğmesi yeni kart açmaz (çift yayın işi oluşmasın), açık karta odaklanır. */
var YAYIN_PLATFORM=['linkedin','instagram','tiktok','youtube'];
var YAYIN_MAX=25000000;
var PLATFORM_AD={linkedin:'LinkedIn',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube Shorts'};
/* null (paylaşılabilir) | 'boyut' (25 MB üstü) | 'yok' (boş/eksik Blob) */
function yayinDenetle(blob){var n=blob&&typeof blob.size==='number'?blob.size:0;if(!(n>0))return 'yok';return n>YAYIN_MAX?'boyut':null}
function mbYaz(n,dil){var v=(Math.ceil((Number(n)||0)/1e5)/10).toFixed(1);return dil==='en'?v:v.replace('.',',')}
/* E11: kanal satırı yalnız bağlı hesapları sayar. l = bagliSuz sonucu (YAYIN_PLATFORM sırasıyla platform anahtarları) */
function kanalMetin(dil,l){
  l=Array.isArray(l)?l:[];
  return l.length?metin(dil,'kanal_bagli',{l:l.map(function(p){return PLATFORM_AD[p]}).join(', ')}):metin(dil,'kanal_yok');
}
/* GET /app/connections yanıtı → bağlı (status 'connected') yayın kanalları, YAYIN_PLATFORM sırasıyla; okunamadıysa null. 'error'
   (bağlı ama yeniden bağlanmalı), 'available', 'not_configured' sayılmaz. */
function bagliSuz(j){
  if(!j||typeof j!=='object'||j._s!==200||!Array.isArray(j.connections))return null;
  var b={};j.connections.forEach(function(r){if(r&&r.status==='connected'&&typeof r.platform==='string')b[r.platform]=true});
  return YAYIN_PLATFORM.filter(function(p){return b[p]===true});
}
/* E11 sonuç bilgisi: süre "0:11" / "1:02:03" (proje listesiyle aynı biçim) · boyut "0,4 MB" (E3 boyut biçimi, ölçülmüş olduğu için ≈ yok) */
function sonucSure(sn){
  if(typeof sn!=='number'||!isFinite(sn)||sn<=0)return '';
  var t=Math.max(1,Math.round(sn)),h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;
  return (h?h+':'+(m<10?'0':''):'')+m+':'+(s<10?'0':'')+s;
}
function sonucBoyut(n,dil){
  /* 25 MB üstünde uyarıyla aynı sayı (mbYaz, 0,1'e yukarı): "25 MB" yanında "25,1 MB; en çok 25 MB" çelişkisi olmaz */
  if(Number(n)>YAYIN_MAX)return mbYaz(n,dil)+' MB';
  var mb=Number(n)/1e6;if(!(mb>0))return '';
  var t=mb<10?(Math.max(0.1,Math.round(mb*10)/10)).toFixed(1):String(Math.round(mb));
  if(/\.0$/.test(t))t=t.slice(0,-2);
  return (dil==='en'?t:t.replace('.',','))+' MB';
}
function sonucBilgi(sn,bayt,dil){return [sonucSure(sn),sonucBoyut(bayt,dil)].filter(Boolean).join(' · ')}
/* E11 bağlantıları (smc-hesap.js YOL ile aynı adresler); sonuç Blob'u bellekte olduğundan yeni sekmede açılır */
var SONUC_YOL={kutuphane:['/kutuphane','/en/library'],kuyruk:['/yayin-kuyrugu','/en/publish-queue'],baglantilar:['/hesap/baglantilar','/en/hesap/connections']};
function sonucYol(k,dil){var y=SONUC_YOL[k];return y?y[dil==='en'?1:0]:''}
var SONUC_ORAN=['9:16','4:5','1:1','16:9'];
/* varlik.js turBul MIME'yi tam eşler ('video/mp4' | 'video/webm'): codecs ekli tür sadeleşir, Blob kopyalanmaz (slice) */
function videoMime(blob,uzanti){return /webm/i.test(String((blob&&blob.type)||uzanti||''))?'video/webm':'video/mp4'}
function kayitDosya(blob,uzanti){var t=videoMime(blob,uzanti);return blob.type===t?blob:blob.slice(0,blob.size,t)}
/* K1 yükleme hatası → {tur:'genel'} (oturum/yetki: smc-hesap genelHata) | {tur:'hata', metin}. Kütüphane bayrağı kapalıyken
   /app/varlik uçları 404 döner (varlik.js not_found metni bu durumu anlatmaz). */
function kutuphaneSonuc(j,dil,V){
  j=j&&typeof j==='object'?j:{};var s=Number(j._s)||0,k=typeof j.error==='string'?j.error:'';
  if(!s||k==='network')return {tur:'hata',metin:metin(dil,'kutuphane_ag')};
  if(s===401||(s===403&&k!=='email_unverified'))return {tur:'genel'};
  if(s===404)return {tur:'hata',metin:metin(dil,'kutuphane_kapali')};
  if(s===413)return {tur:'hata',metin:metin(dil,k==='kota_adet'||k==='kota_boyut'?'kutuphane_kota':'kutuphane_boyut')};
  var m=V&&typeof V.hataMesaj==='function'?V.hataMesaj(j,dil):'';
  return {tur:'hata',metin:m||metin(dil,'genel')};
}
/* Sonuç satırı. o = {belge, kap, r (aktar sonucu), dil, baslik, a (bildir/genelHata/mesgul/bosMu), V (smcVarlik), D (smcEditorDisa),
   Y() → window.SmcYayin, hak() → window.smcHak, URLs, istek (E11: a.istek; GET /app/connections), oran (E11: önizleme kutusu)}. Dönüş {birak(), odak, durum}. birak(): yayın kartı kapanır, satır kalkar,
   Blob başvurusu bırakılır; sonradan gelen yükleme yanıtı arayüze dokunmaz. */
function sonucKur(o){
  var d=o.belge,dil=o.dil,a=o.a,r=o.r,V=o.V,D=o.D;
  var s={blob:r.blob,ad:r.ad,uzanti:r.uzanti,sure:r.sure,yayin:null,kayitId:0,birakildi:false,url:'',bagli:null,bagSira:0};
  function T(k,p){return metin(dil,k,p)}
  function el(tag,cls,txt,ozn){
    var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
    if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);
    return x;
  }
  function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
  var kutu=el('div','ed-sonuc',null,{role:'group','aria-labelledby':'ed-sonuc-b'});
  kutu.appendChild(el('h3','ed-sonuc-b',T('sonuc_baslik'),{id:'ed-sonuc-b'}));
  /* E11: küçük önizleme (aynı Blob'un object URL'si; sessiz, denetimli, kendiliğinden oynamaz) + "süre · boyut". URL birak()'ta
     (yeni dışa aktarma, projeden çıkış, pagehide) bırakılır; pencere kapanınca video durur (sonuç yaşadığı için URL kalır). */
  var URLs=o.URLs,vid=null,oniz=el('div','ed-sonuc-oniz');
  try{s.url=s.blob&&URLs&&typeof URLs.createObjectURL==='function'?String(URLs.createObjectURL(s.blob)||''):''}catch(_){s.url=''}
  if(s.url){
    vid=el('video','ed-sonuc-video',null,{'aria-label':T('sonuc_oniz',{ad:o.baslik||s.ad}),'data-oran':SONUC_ORAN.indexOf(o.oran)>=0?o.oran:'',preload:'metadata',playsinline:'',controls:'',muted:''});
    vid.muted=true;vid.controls=true;vid.autoplay=false;vid.src=s.url;oniz.appendChild(vid);
  }
  var bilgiM=sonucBilgi(s.sure,s.blob&&s.blob.size,dil);
  if(bilgiM)oniz.appendChild(el('p','ed-sonuc-bilgi',bilgiM));
  if(oniz.children.length)kutu.appendChild(oniz);
  var sira=el('div','ed-sonuc-sira');
  var indirB=dugme('btn btn-cizgi btn-kucuk ed-sonuc-indir',T('indir'));
  var kayB=dugme('btn btn-cizgi btn-kucuk ed-sonuc-kaydet',T('kutuphane_kaydet'));
  var yayB=dugme('btn btn-ana btn-kucuk ed-sonuc-yayinla',T('yayinla'),{'aria-controls':'ed-yy-kart','aria-expanded':'false','aria-describedby':'ed-sonuc-kanal-m ed-sonuc-uyari'});
  sira.appendChild(indirB);sira.appendChild(kayB);sira.appendChild(yayB);kutu.appendChild(sira);
  /* E4-ek: kanal satırı + 25 MB uyarısı Yayınla'nın açıklaması (düğme pencere altlığına taşınsa da bağ kalır; E11: yalnız metin
     kısmı, bağlantı adları açıklamaya karışmaz) */
  /* E11: kanal satırı (yeri aynı) yalnız bağlı hesapları sayar: "Bağlı hesapların: … · Kuyrukta gör" ya da "Bağlı hesap yok ·
     Hesap bağla"; okunamazsa yalnız "Kuyrukta gör" (yanlış kanal listesi gösterilmez, kuyruk yolu kalır). Yanıt gelene dek satır
     görünmez ama yerini tutar (data-bekle; geç yanıtta pencere altlığı kaymaz). */
  var kanalP=el('p','ed-sonuc-kanal','',{id:'ed-sonuc-kanal'});kutu.appendChild(kanalP);
  var uy=el('p','ed-sonuc-uyari','',{id:'ed-sonuc-uyari'});uy.hidden=true;kutu.appendChild(uy);
  var not=el('p','ed-sonuc-not','',{role:'status'});kutu.appendChild(not);
  var host=el('div','ed-yy-kart',null,{id:'ed-yy-kart'});kutu.appendChild(host);
  o.kap.appendChild(kutu);
  function yeniSekme(a){a.setAttribute('target','_blank');a.setAttribute('rel','noopener');a.appendChild(el('span','sr',T('yeni_sekme')));return a}
  function bag(cls,txt,k){return yeniSekme(el('a',cls,txt,{href:sonucYol(k,dil)}))}
  /* l: bagliSuz sonucu; null = okunamadı → yalnız Kuyrukta gör. Ayraç önceki sözcüğe bölünmez boşlukla bağlı: dar ekranda satır
     kırılırsa "·" yeni satırın başına düşmez, bağlantı alt satıra geçer */
  function kanalYaz(l){
    while(kanalP.lastChild)kanalP.removeChild(kanalP.lastChild);
    s.bagli=l;kanalP.removeAttribute('data-bekle');
    if(l){
      kanalP.appendChild(el('span','ed-sonuc-kanal-m',kanalMetin(dil,l),{id:'ed-sonuc-kanal-m'}));
      kanalP.appendChild(el('span','ed-sonuc-ayrac','\u00a0· ',{'aria-hidden':'true'}));
    }
    kanalP.appendChild(l&&!l.length?bag('ed-sonuc-bag ed-sonuc-bagla',T('hesap_bagla'),'baglantilar'):bag('ed-sonuc-bag ed-sonuc-kuyruk',T('kuyrukta_gor'),'kuyruk'));
  }
  /* bekleme: tek satırlık yer tutucu (okunamadı hâliyle aynı yükseklik), görünmez ve erişilebilirlik ağacının dışında */
  kanalYaz(null);
  if(typeof o.istek==='function')kanalP.setAttribute('data-bekle','');
  /* sekmeye dönüşte (ör. yeni sekmede hesap bağlandı) yeniden okunur; yeni okuma başarısızsa eski doğru bilgi kalır */
  function baglarOku(){
    if(typeof o.istek!=='function'||s.birakildi)return;
    var n=++s.bagSira,p;
    try{p=o.istek('/app/connections','GET')}catch(_){p=null}
    Promise.resolve(p).then(function(j){
      if(s.birakildi||n!==s.bagSira)return;
      var l=bagliSuz(j);if(l||!s.bagli)kanalYaz(l);
    },function(){if(!s.birakildi&&n===s.bagSira&&!s.bagli)kanalYaz(null)});
  }
  function gorunurOl(){if(d.visibilityState==='visible')baglarOku()}
  baglarOku();
  if(typeof d.addEventListener==='function')d.addEventListener('visibilitychange',gorunurOl);
  /* pencere kapanınca oynayan önizleme durur */
  var dlg=typeof kutu.closest==='function'?kutu.closest('dialog'):null;
  function dlgKapandi(){if(vid&&typeof vid.pause==='function')try{vid.pause()}catch(_){}}
  if(dlg&&vid)dlg.addEventListener('close',dlgKapandi);
  function boyutUyari(){var m=T('yayin_boyut',{mb:mbYaz(s.blob.size,dil)});uy.textContent=m;uy.hidden=false;return m}
  if(yayinDenetle(s.blob)==='boyut')boyutUyari();
  function yaz(m,tur){if(s.birakildi)return;not.textContent=m;a.bildir(m,tur)}
  indirB.addEventListener('click',function(){
    if(!s.blob)return;
    D.indir(s.blob,s.ad,d,o.URLs);
    a.bildir(D.metin(dil,'bitti',{ad:s.ad}),'ok');
  });
  kayB.addEventListener('click',function(){
    if(!s.blob||s.kayitId||a.bosMu(kayB))return;
    var h=typeof o.hak==='function'?o.hak():null;
    if(h&&h.kutuphane&&h.kutuphane.acik===false){yaz(T('kutuphane_kapali'),'uyari');return}
    if(!V||typeof V.yukle!=='function'){yaz(T('genel'),'hata');return}
    var bitir=surenKur(a,kayB,T('kutuphane_suruyor'));
    var y0;
    try{y0=V.yukle(kayitDosya(s.blob,s.uzanti),{ad:s.ad},null)}catch(_){y0=Promise.resolve({ok:false,hata:{_s:0,error:'network'}})}
    Promise.resolve(y0).then(function(y){
      bitir();if(s.birakildi)return;
      /* kayıt tek sefer. E11: düğme yerine aynı yerde "Kütüphanede gör" bağlantısı (Kütüphane sayfası; varlığa giden adres
         parametresi yok, en yeni önce sıralı listede başta durur); odak düğmedeyse bağlantıya geçer */
      if(y&&y.ok){
        s.kayitId=y.id||1;
        var git=bag('btn btn-cizgi btn-kucuk ed-sonuc-kutuphane',T('kutuphane_gor'),'kutuphane'),odakta=d.activeElement===kayB;
        if(kayB.parentNode)kayB.parentNode.replaceChild(git,kayB);
        if(odakta&&typeof git.focus==='function')git.focus();
        yaz(T('kutuphane_ok'),'ok');return;
      }
      var hj=y&&y.hata?y.hata:{},k=kutuphaneSonuc(hj,dil,V);
      if(k.tur==='genel'){a.genelHata(hj);return}
      yaz(k.metin,'hata');
    },function(){bitir();yaz(T('kutuphane_ag'),'hata')});
  });
  yayB.addEventListener('click',function(){
    if(!s.blob)return;
    /* kart açıksa yeniden kurma: süren otomatik yayın (medya yükleme + kanal işi) iptal edilemez, ikinci kart çift iş doğurur */
    if(kartAcik()){kartOdak();return}
    s.yayin=null;
    var Y=typeof o.Y==='function'?o.Y():null;
    if(!Y||typeof Y.ac!=='function'){yaz(T('yayin_yok'),'hata');return}
    /* 25 MB üstü: kart yine açılır (hızlı paylaş her boyutta); uyarı yalnız bilgi, otomatik yayın sınırını kart denetler */
    if(yayinDenetle(s.blob)==='boyut')a.bildir(boyutUyari(),'uyari');
    s.yayin=Y.ac({blob:s.blob,mime:videoMime(s.blob,s.uzanti),sureSn:s.sure,caption:'',baslik:o.baslik||'',aiEtiketi:false,aiUretim:false,kok:host});
    yayB.setAttribute('aria-expanded',s.yayin?'true':'false');
    /* E4-ek: düğme pencere altlığındaysa kart DOM'da ondan önce açılır; odak (ve kaydırma) kartın başlığına */
    if(s.yayin&&yayB.parentNode!==sira)kartOdak();
    if(!s.yayin)yaz(T('yayin_yok'),'hata');
  });
  function kartAcik(){var k=s.yayin&&s.yayin.kok;return !!k&&k.isConnected!==false}
  function kartOdak(){
    var k=s.yayin.kok,h=typeof k.querySelector==='function'?k.querySelector('.kr-yy-baslik'):null,t=h||k;
    if(typeof t.focus==='function')t.focus();
  }
  function birak(){
    if(s.birakildi)return;s.birakildi=true;
    if(s.yayin){try{s.yayin.kapat()}catch(_){}s.yayin=null}
    /* E11: önizleme URL'si ve dinleyiciler bırakılır */
    if(typeof d.removeEventListener==='function')d.removeEventListener('visibilitychange',gorunurOl);
    if(dlg&&vid)dlg.removeEventListener('close',dlgKapandi);
    if(s.url){try{URLs.revokeObjectURL(s.url)}catch(_){}s.url=''}
    if(kutu.parentNode)kutu.parentNode.removeChild(kutu);
    /* E4-ek: pencere bitti'de Yayınla'yı altlığa taşımış olabilir; kartla birlikte gider (altlıkta yetim düğme kalmaz) */
    if(yayB.parentNode&&yayB.parentNode!==sira)yayB.parentNode.removeChild(yayB);
    s.blob=null;
  }
  return {birak:birak,odak:indirB,durum:s};
}

function basla(a){
  if(!kok||!kok.document||!a)return;
  var d=kok.document,DIL=a.dil==='en'?'en':'tr';
  var kokEl=d.getElementById('ed-kok'),kapali=d.getElementById('ed-kapali'),kilitEl=d.getElementById('ed-kilit');
  if(!kokEl)return;
  function T(k,p){return metin(DIL,k,p)}
  /* UX adım 5 (E5): ?yeni=1 açılışta bir kez okunur ve adresten hemen silinir (yenileme ikinci proje açmaz; kapalı/kilitli/hata
     durumunda da kalmaz). İstek ilk liste yanıtında tüketilir: liste geldiyse "Yeni proje" akışı bir kez başlar, gelmediyse hiçbir şey. */
  var yeniIstek=false;
  (function(){var L=kok.location,s=L&&typeof L.search==='string'?L.search:'';yeniIstek=yeniIstekOku(s);
    if(/[?&]yeni(?:=|&|$)/.test(s))try{kok.history.replaceState(null,'',L.pathname+yeniTemizle(s)+L.hash)}catch(_){}})();
  /* UX adım 2 (E2): editörün tek hata/durum görünümü — kap (yoksa yeni div), tur 'hata'|'uyari'|'bilgi', metin, kod, eylem {yazi, fn},
     ek {baslik, satir, rolsuz} (durumKur) */
  function durumYaz(kap,tur,m,kod,eylem,ek){return durumKur(d,DIL,kap,tur,m,kod,eylem,ek)}
  /* puan turu 2 (#5): kapalı/kilitli durumda başlıktaki "MP4 dışa aktar" (devre dışı, işe yaramaz) yuvasıyla gizlenir; yuva
     açılışta alınır (proje açılınca düğme üst çubuğa taşınır, yuva yerinde kalır) */
  var basEylem=(function(){var b=d.getElementById('ed-disa');return b&&b.parentNode||null})();
  function eylemGizle(){if(basEylem)basEylem.hidden=true}
  function kapaliGoster(){if(kapali)kapali.hidden=false;kokEl.hidden=true;eylemGizle()}
  function kilitGoster(){if(!kilitEl){kapaliGoster();return}kilitEl.hidden=false;if(kapali)kapali.hidden=true;kokEl.hidden=true;eylemGizle()}
  function proMu(j){return !!j&&j._s===403&&j.error==='plan_required'}
  var kararVerildi=false,hataEl=null;
  function karar(k,kod){
    if(kararVerildi)return;
    if(k==='kapali'||k==='kilit'||k==='acik'||k==='ornek'){
      kararVerildi=true;d.removeEventListener('smc:editor',gecDinle);
      if(hataEl&&hataEl.parentNode)hataEl.parentNode.removeChild(hataEl);hataEl=null;
      if(k==='kapali')kapaliGoster();else if(k==='kilit')kilitGoster();else uygulama(k==='ornek');
      return;
    }
    hataGoster(kod||'flag_unavailable');
  }
  /* Bayrak okunamadı: kalıcı durum + Yeniden dene (o an hak-cip yanıtı geldiyse onu uygular, yoksa sayfayı yeniler — /gen/quota'yı
     hak-cip tek kez ister). Bu arada gelen 'smc:editor' olayı kararı kendiliğinden uygular. İstek atılmaz. */
  function hataGoster(kod){
    if(hataEl)return;
    eylemGizle();   // inceleme: kapalı/kilitle tutarlı — bayrak okunamadıysa devre dışı "MP4 dışa aktar" görünmez (açılınca listeGoster geri açar)
    /* UX adım 2 (E2, I03): tek durum görünümü (durumYaz, bölge hatası): başlık + metin + tek "Yeniden dene" + "Kod: …" (.ck-durum__kod) */
    hataEl=durumYaz(null,'hata',T('bayrak_hata'),kod,{yazi:T('yeniden_dene'),fn:function(){
      var k=bayrakKarar(kok.smcHak,false);
      if(k==='acik'||k==='kapali'||k==='kilit'){karar(k);return}
      try{kok.location.reload()}catch(_){}
    }},{baslik:T('bayrak_hata_b')});
    hataEl.className+=' sheet ed-hata-kutu';kokEl.appendChild(hataEl);
    d.addEventListener('smc:editor',gecDinle);
  }
  function gecDinle(ev){var k=bayrakKarar({editor:ev&&ev.detail},false);if(k==='acik'||k==='kapali'||k==='kilit')karar(k)}
  var k0=bayrakKarar(kok.smcHak,!!a.ORNEK);
  if(k0!=='bekle'){karar(k0);return}
  var bitti=false,zm=0;
  function dinle(ev){
    if(bitti)return;bitti=true;clearTimeout(zm);d.removeEventListener('smc:editor',dinle);
    // inceleme: olay geldi ama detail bozuk → flag_invalid (zaman aşımı değil; flag_timeout yalnız zamanlayıcı yolunda)
    var k=bayrakKarar({editor:ev&&ev.detail},false);karar(k==='bekle'?'hata':k,k==='bekle'?'flag_invalid':'');
  }
  d.addEventListener('smc:editor',dinle);
  zm=setTimeout(function(){if(bitti)return;bitti=true;d.removeEventListener('smc:editor',dinle);
    var k=bayrakKarar(kok.smcHak,false);karar(k==='bekle'?'hata':k,k==='bekle'?'flag_timeout':'')},BEKLE_MS);

  /* ---------------- uygulama (bayrak açık ya da ÖRNEK) ---------------- */
  function uygulama(ORNEK){
    var C=kok.smcEditorCizelge,O=kok.smcEditorOynat,V=kok.smcVarlik;
    if(!C||!O||!V){a.bildir(T('genel'),'hata');return}
    var SO=sureOnarKur(V);   // E6c-ek-3: oturum boyu süre önbelleği + kayıt başına onarım isteği (E6c-ek-4: geçici hatada en çok 2 ek deneme)
    var SB=C.SABIT,TF=null;
    try{TF=new Intl.DateTimeFormat(DIL==='en'?'en-GB':'tr-TR',{dateStyle:'medium',timeStyle:'short'})}catch(_){TF=null}
    var SF=null;   // UX adım 1 (E1): kayıt durumunda yalnız yerel saat (14:05)
    try{SF=new Intl.DateTimeFormat(DIL==='en'?'en-GB':'tr-TR',{hour:'2-digit',minute:'2-digit'})}catch(_){SF=null}
    var HVC=false;
    try{var tv=d.createElement('video');HVC=typeof tv.canPlayType==='function'&&tv.canPlayType(HEVC_TIP)!==''}catch(_){HVC=false}
    var S={liste:[],proje:null,sec:-1,secler:null,kesinAcik:false,kaydedildi:false,kayitSaat:''},P=null,E2=null,U={},surukle=-1,cikisDinle=false;
    /* E3/E4: AI paneli (yalnız bayrak açıkken), panelin yerel yazımı sürerken guncelle çağrılmaz (aiYaziyor), adım birleştirme
       (aiSon: aynı sürekli değişiklik — kırpma, metin yazma, E2 kaydırıcı — 1,5 sn içinde tek geri al adımı), imzalı URL önbelleği */
    var AI=null,aiYaziyor=false,aiKalsin,aiSon={a:null,t:0},aiUrl=new Map();
    /* aiNesil: proje değişince artar; eski projeden geç dönen imza sözleri (V.imza / imzaYenile) yeni projenin önbelleğine yazmaz.
       aiKrediEl: AI paneli altındaki bakiye satırı (krediYenile), aiKrediSira: yalnız en son bakiye okuması yazar */
    var aiNesil=0,aiIsit={},aiKrediEl=null,aiKrediSira=0,aiYon=false;  /* aiYon: 23.12 yönetici (quota aivideo_kalan.sinirsiz) */
    /* UX adım 4 (E4): AI sonrası vurgu durumu: klip/metin dizinleri, zamanlayıcı, ilk çizim (tek nabız) bayrağı */
    var AIV={k:[],m:[],z:0,ilk:false,sm:[]},AIV_SN=8000;
    var aiIstek=aiIstekKur({fetch:aiFetch(kok),api:apiTaban(d),jeton:function(){return jetonOku(kok)},istek:a.istek,
      setTimeout:function(f,ms){return kok.setTimeout(f,ms)},clearTimeout:function(z){kok.clearTimeout(z)},
      AbortController:typeof kok.AbortController==='function'?kok.AbortController:null});
    var disaB=d.getElementById('ed-disa'),DS=null,SON=null,disaYuva=disaB&&disaB.parentNode,kolEl=kokEl&&kokEl.closest?kokEl.closest('.ed-kol'):null;
    /* UX E4: dışa aktarma penceresi + boş durumlar + mobil alt çubuk (editor-disa-pencere.js; yoksa eski doğrudan dışa aktarma).
       baslat: disaBaslat başlamazsa nedenini (a.bildir metni) pencereye döndürür; bildirim pencere açıkken modalın arkasında kalır */
    var DP=kok.smcEditorDisaPencere?kok.smcEditorDisaPencere.kur({belge:d,kok:kok,dil:DIL,C:C,tetik:disaB,dlgAc:a.dlgAc,ornek:!!ORNEK,bildir:a.bildir,durumYaz:durumYaz,
      baslat:function(o){var b=a.bildir,n='';a.bildir=function(m,t){n=m;return b(m,t)};try{return disaBaslat(o)===true||n||false}finally{a.bildir=b}},iptal:function(){if(U.disaIptal)U.disaIptal.click()},proje:function(){return S.proje},panel:function(){return U.disa}}):null;
    /* E6a: YY yerel geri al yığını (AI paneli yokken), geriTus belge düzeyi Cmd/Ctrl+Z (yalnız AI yokken; AI paneli kendi dinler),
       silZ silme sonrası "Geri al" satırının zamanlayıcısı, bekleyen proje listesine bırakılan dosyalar (yeni proje kurulunca eklenir),
       yerSira dosya yükleme partisi (yer tutucu satırlar), secSecim kütüphane seçicisinde çoklu seçim sırası */
    var yeniKilit=false;   // UX adım 2 (E2, I04): liste hatasında "Yeni proje" (ve listeye bırakma) liste gelene kadar kapalı
    var YY=yerelYigin(),geriTus=null,silZ=0,bolZ=0,bekleyen=null,surukleSay=0,kaplamaEl=null,yerParti=0;
    /* hata2: açma sırası. Her projeAc/yeniProje isteği, projeKur ve listeGoster acSira'yı artırır; yanıt geldiğinde numara eskiyse
       ekran değişmez (yalnız son istenen açık kalır). acSon: son proje isteği {no, id} */
    var acSira=0,acSon={no:0,id:0};
    var KY=null,yukSay=0,boyutOto=null;   // UX adım 10 (E10): güvenli kayıt (editor-kayit.js, proje başına) + süren klip yükleme partisi sayısı + boyut uyarısı otomatik kayıtta gösterilen proje
    /* E6b: iptal edilebilir yükleme (yukleKur; önkoşul yoksa null → V.yukle). IZ: görsel zaman çizelgesi (editor-iz.js; yoksa liste yedeği) */
    var yukleIptalli=yukleKur({V:V,xhr:yukleXhr(kok),taban:function(){return apiTaban(d)},jeton:function(){return jetonOku(kok)}});
    var IZ=kok.smcEditorIz&&typeof kok.smcEditorIz.kur==='function'?kok.smcEditorIz:null;
    /* UX adım 9 (YOL E9 + E8): proje listesi 2.0 + "Yeni video" penceresi editor-liste.js'te (window.smcEditorListe; yoksa eski satırlar
       ve doğrudan yeni proje). Burada yalnız bağlantı. adOtoId: penceresinde adı boş bırakılan yeni proje (ilk eklenen dosyanın adını alır) */
    var LS=kok.smcEditorListe&&typeof kok.smcEditorListe.kur==='function'?kok.smcEditorListe.kur({belge:d,dil:DIL,ornek:!!ORNEK,istek:a.istek,
      dlgAc:a.dlgAc,bosMu:a.bosMu,bildir:a.bildir,duyur:duyur,durumYaz:durumYaz,surenKur:function(b,m){return surenKur(a,b,m)},
      hataBildir:hataBildir,hataMetin:function(j){return hataMetin(j,DIL)},hataKod:hataKod,
      kucukUrl:function(id){return ORNEK||typeof V.blobUrl!=='function'?null:V.blobUrl(id,true)},
      kucukBirak:function(ids){if(typeof V.kucukBirakHaric==='function')V.kucukBirakHaric(ids)},
      liste:function(){return S.liste},listeYaz:function(l){S.liste=l;if(U.listeCiz)U.listeCiz()},
      ac:function(p,b){projeAc(p.id,b)},sil:function(p,b){silSor(p,b)}}):null;
    var adOtoId=0;

    /* ---- küçük DOM yardımcıları ---- */
    function el(tag,cls,txt,ozn){
      var x=d.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;
      if(ozn)for(var k in ozn)if(Object.prototype.hasOwnProperty.call(ozn,k))x.setAttribute(k,ozn[k]);
      return x;
    }
    function dugme(cls,txt,ozn){var b=el('button',cls,txt,ozn);b.type='button';return b}
    function temizle(x){while(x&&x.firstChild)x.removeChild(x.firstChild)}
    var IKON={gorsel:['M3 5h18v14H3z','M8.5 10a1.5 1.5 0 1 0 0-.01','M21 15l-5-5L5 19'],video:['M3 6h13v12H3z','M16 10l5-3v10l-5-3'],
      geri:['M9 14L4 9l5-5','M4 9h11a5 5 0 0 1 0 10h-3'],yinele:['M15 14l5-5-5-5','M20 9H9a5 5 0 0 0 0 10h3'],
      bol:['M3 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0','M3 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0','M20 4L8.12 15.88','M14.47 14.48L20 20','M8.12 8.12L12 12'],
      sil:['M3 6h18','M8 6V4h8v2','M19 6l-1 14H6L5 6'],yukle:['M12 15V4','M7 9l5-5 5 5','M4 15v5h16v-5'],asagi:['m6 9 6 6 6-6']};
    function ikon(ad){
      var NS='http://www.w3.org/2000/svg',s=d.createElementNS(NS,'svg');
      s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');s.setAttribute('class','ed-ikon');
      (IKON[ad]||IKON.video).forEach(function(p){var y=d.createElementNS(NS,'path');y.setAttribute('d',p);s.appendChild(y)});
      return s;
    }
    /* sonDuyuru: aynı eşzamanlı adımda (mikrogörevde sıfırlanır) son duyuru; webmGoster onu WebM uyarısıyla birleştirir */
    var sonDuyuru='';
    function duyur(m){sonDuyuru=m;Promise.resolve().then(function(){sonDuyuru=''});if(typeof kok.ckDuyur==='function')kok.ckDuyur(m)}
    function genelMi(j){var s=j&&j._s;return !s||s===401||(s===403&&j.error!=='varlik')}
    function hataBildir(j){if(proMu(j)){kilitGoster();return}if(genelMi(j))a.genelHata(j);else a.bildir(hataMetin(j,DIL),'hata')}
    function urlYaz(id){try{kok.history.replaceState(null,'',kok.location.pathname+(id?'?proje='+id:'')+kok.location.hash)}catch(_){}}
    function tarihYaz(s){var t=tarihCoz(s);if(!t||!TF)return '';try{return TF.format(t)}catch(_){return ''}}
    function kl(){return S.proje?S.proje.json.klipler:[]}
    function mt(){var m=S.proje?S.proje.json.metinler:null;return Array.isArray(m)?m:[]}

    /* ---- kaydedilmemiş değişiklik ---- */
    function kirliMi(){var p=S.proje;return !!p&&(C.serilestir(p.json)!==p.kayitli||p.ad!==p.kayitliAd)}
    function cikisUyari(ev){ev.preventDefault();ev.returnValue='';return ''}
    function kirliKur(){
      if(KY)KY.degisti();   // E10: otomatik kayıt zamanlayıcısı (imza aynıysa dokunmaz)
      var k=kirliMi();
      if(k&&!cikisDinle){kok.addEventListener('beforeunload',cikisUyari);cikisDinle=true}
      else if(!k&&cikisDinle){kok.removeEventListener('beforeunload',cikisUyari);cikisDinle=false}
      /* UX adım 1 (E1): "Kaydedildi · 14:05" editörün kendi durum alanında (kabuk #not bandına gitmez); metin yalnız değişince
         yazılır (tek sakin aria-live=polite). Kaydet temizken ikincil (btn-cizgi), kirliyken birincil (btn-ana + data-birincil);
         panel.js isaretle() data-ck-birincil'i tek öğeye verir, hemen çağrılır ki geçişte iki dolu düğme görünmesin. */
      var m=k?(KY&&KY.bekliyorMu()?T('kaydediliyor'):T('kaydedilmedi')):(S.kaydedildi?(S.kayitSaat?T('kaydedildi_saat',{s:S.kayitSaat}):T('kaydedildi')):'');
      if(U.kayitDurum&&U.kayitDurum.textContent!==m)U.kayitDurum.textContent=m;
      // f32: boş projede (0 klip) sayfanın birincili önizlemedeki "Bilgisayardan seç"; Kaydet kirli olsa da ikincil kalır
      // E10: otomatik kayıt sağlıklıyken Kaydet ikincil kalır; takıldıysa (hata, çevrimdışı, yerel hata) birincile döner, kilitte asla
      var kb=U.kaydetB,kbB=k&&kl().length>0&&(!KY||KY.elleGerek());
      if(kb&&kb.hasAttribute('data-birincil')!==kbB){kb.classList.toggle('btn-ana',kbB);kb.classList.toggle('btn-cizgi',!kbB);
        if(kbB)kb.setAttribute('data-birincil','');else kb.removeAttribute('data-birincil');
        if(typeof kok.smcBirincil==='function')kok.smcBirincil()}
    }
    function saatYaz(){try{return SF?SF.format(new Date()):''}catch(_){return ''}}

    /* ---- ÖRNEK veri (istek yok, medya yok) ---- */
    function ornekProje(){return {id:1,ad:T('ornek_ad'),surum:1,created_at:'2026-12-21 09:00:00',updated_at:'2026-12-21 09:00:00',
      json:{surum:1,oran:'9:16',klipler:[{kaynak:'varlik:1',tur:'video',bas:0,bit:4,sure:6},{kaynak:'varlik:2',tur:'video',bas:1,bit:5,sure:5},
        {kaynak:'varlik:3',tur:'gorsel',bas:0,bit:3}]}}}

    /* ================= proje listesi ================= */
    function oynaticiKapat(){if(KY){KY.yokEt();KY=null}ed8Kapat();aiVurguBitir();if(P){P.yokEt();P=null}if(E2){E2.yokEt();E2=null}if(AI){AI.yokEt();AI=null}aiUrl.clear();aiIsit={};aiNesil++;aiKrediEl=null;aiKrediSira++;aiSon={a:null,t:0};
      YY=yerelYigin();if(geriTus){d.removeEventListener('keydown',geriTus);geriTus=null}if(silZ){clearTimeout(silZ);silZ=0}if(bolZ){clearTimeout(bolZ);bolZ=0}yerParti++}
    function listeGoster(odak){
      acSira++;
      disaIptal();sonBirak();oynaticiKapat();S.proje=null;S.sec=-1;S.secler=null;if(U.iz)U.iz.yokEt();U={};kirliKur();urlYaz(0);disaDurum();
      if(bekleyen&&bekleyen.id!==null)bekleyenDusur();
      if(disaB&&disaYuva&&disaB.parentNode!==disaYuva)disaYuva.appendChild(disaB);
      if(disaYuva)disaYuva.hidden=true;   // UX adım 1 (E1): proje listesinde "MP4 dışa aktar" gizli (açık proje yokken anlamsız)
      if(kolEl)kolEl.classList.remove('ed8-acik');
      temizle(kokEl);
      var bol=el('section','ed-liste',null,{'aria-labelledby':'ed-liste-b'});
      var bas=el('div','ed-liste-bas');
      bas.appendChild(el('h2','ed-liste-b',T('projeler'),{id:'ed-liste-b',tabindex:'-1'}));
      var yeniB=dugme('btn btn-ana',T('yeni'),{id:'ed-yeni'});bas.appendChild(yeniB);
      /* puan turu 2 (#4): yüklenirken görünür metin yerine 3 iskelet satırı (aria-hidden) + liste aria-busy; "Yükleniyor…" ekran
         okuyucuya durum satırında (sr) kalır */
      var durum=el('p','ince ed-durum sr',T('yukleniyor'),{role:'status'});
      var ul=el('ul','ed-projeler',null,{'aria-busy':'true'});
      for(var ik=0;ik<3;ik++){var isk=el('li','ed-proje-satir ed-iskelet',null,{'aria-hidden':'true'}),ism=el('div','ed-proje-metin');
        ism.appendChild(el('span','ck-iskelet ck-iskelet--metin ck-iskelet--w60'));ism.appendChild(el('span','ck-iskelet ck-iskelet--metin ck-iskelet--w40'));
        isk.appendChild(ism);ul.appendChild(isk)}
      bol.appendChild(bas);bol.appendChild(durum);bol.appendChild(ul);kokEl.appendChild(bol);
      function yuklendi(){durum.classList.remove('sr');ul.removeAttribute('aria-busy');temizle(ul)}
      yeniKilit=false;
      yeniB.addEventListener('click',function(){if(yeniKilit){duyur(T('yeni_neden'));return}yeniAc(yeniB)});
      if(odak){var hb=d.getElementById('ed-liste-b');if(hb)hb.focus()}
      function ciz(){
        yuklendi();
        durum.textContent=S.liste.length?'':T('bos');if(DP)DP.bosListe(durum,yeniB,!S.liste.length);
        if(LS){LS.ciz({bol:bol,bas:bas,ul:ul,durum:durum,yeniB:yeniB});return}   // UX adım 9 (E9): O13 satırları, ⋯, arama/sıralama, tepe kart
        S.liste.forEach(function(p){
          var ad=typeof p.ad==='string'&&p.ad?p.ad:T('adsiz'),li=el('li','ed-proje-satir');
          var m=el('div','ed-proje-metin');m.appendChild(el('span','ed-proje-ad',ad));
          var tr=tarihYaz(p.updated_at);if(tr)m.appendChild(el('span','ince ed-proje-t',T('guncellendi',{t:tr})));
          var e=el('div','ed-proje-eylem');
          var acB=dugme('btn btn-cizgi btn-kucuk',T('ac'),{'aria-label':T('ac')+': '+ad});
          var silB=dugme('btn btn-metin btn-kucuk',T('sil'),{'aria-label':T('sil')+': '+ad});
          acB.addEventListener('click',function(){projeAc(p.id,acB)});
          silB.addEventListener('click',function(){silSor(p,silB)});
          e.appendChild(acB);e.appendChild(silB);li.appendChild(m);li.appendChild(e);ul.appendChild(li);
        });
      }
      U.listeCiz=ciz;
      /* E5: ?yeni=1 isteği ilk liste yanıtında tüketilir; yalnız liste geldiyse (bayrak açık, kilit yok) yeni proje bir kez açılır */
      function yeniTuket(){var y=yeniIstek;yeniIstek=false;return y}
      if(ORNEK){S.liste=[ornekProje()];ciz();if(yeniTuket())yeniAc(yeniB);return}
      a.istek('/app/editor','GET').then(function(j){
        if(U.listeCiz!==ciz)return;
        var yeniIste=yeniTuket();
        if(j._s===200&&Array.isArray(j.projeler)){S.liste=j.projeler;ciz();if(yeniIste)yeniAc(yeniB);return}
        yuklendi();durum.textContent='';
        if(j._s===404){kapaliGoster();return}
        if(proMu(j)){kilitGoster();return}
        /* inceleme: oturum/yetki (401/403) → yalnız genel katman (yerinde Yeniden dene yine 401 alır); öteki hatalar (ağ, 5xx, 429)
           yalnız yerinde (role=status tek duyuru; ek bildirim/genel katman yok) */
        if(j._s===401||j._s===403){hataBildir(j);return}
        /* puan turu 2 (#4) + UX adım 2 (E2, I04): hata listenin yerinde tek durum görünümünde (durumYaz): metin + "Kod: …" + tek
           Yeniden dene; sınır/kota (429) uyarı tonu. Liste gelmeden "Yeni proje" pasif (aria-disabled) ve nedeni yazılı. */
        var lh=listeHata(j,DIL);
        yeniKilit=true;yeniB.setAttribute('aria-disabled','true');yeniB.setAttribute('aria-describedby','ed-yeni-neden');
        var hs=durumYaz(null,lh.tur,lh.metin,lh.kod,{yazi:T('yeniden_dene'),fn:function(){listeGoster(true)}},{baslik:lh.baslik,seviye:3});
        bas.appendChild(el('p','ince ed-yeni-neden',T('yeni_neden'),{id:'ed-yeni-neden'}));
        hs.className+=' ed-liste-hata';bol.insertBefore(hs,ul);
        if(lh.tur!=='hata')duyur(lh.baslik+'. '+lh.metin);
      });
    }
    /* UX adım 9 (E8): "Yeni proje" (düğme, boş liste eylemi, ?yeni=1) önce "Yeni video" penceresini açar (oran + ad); proje yalnız
       "Oluştur"la kurulur, pencere iptal edilirse hiçbir şey açılmaz. Boş listedeki eylem düğmesi gizli yeniB'yi tıklar: odak dönüşü
       tıklanan görünür düğmeye. Modül yoksa eski doğrudan yeni proje. */
    function yeniAc(b){
      // gizli yeniB'ye odak dönemez: tıklanan görünür öğe; ?yeni=1 / paletle açılışta odak body'deyse boş durum eylemi ya da başlık
      var ae=d.activeElement,t=b;
      if(b&&b.hidden)t=ae&&ae!==d.body&&ae!==d.documentElement&&ae.isConnected!==false?ae:(d.querySelector('.ed-dp-bos-eylem')||d.getElementById('ed-liste-b')||b);
      if(LS){LS.yeniAc(t,function(o){yeniProje(b,o)});return}
      yeniProje(b,null);
    }
    /* o {oran, ad, adOto}: penceredeki seçim (E:1197 sabit oran ve "Adsız proje" kalktı); listeye dosya bırakılınca pencere açılmaz:
       son seçilen oran + tarih adı, ad ilk dosyadan (adOto) */
    function yeniProje(b,o){
      if(a.bosMu(b))return;
      if(ORNEK){projeKur(ornekProje());return}
      o=o&&typeof o==='object'?o:(LS?{oran:LS.sonOran(),ad:LS.tarihAd(),adOto:true}:{oran:SB.ORAN[0],ad:T('adsiz')});
      var bitir=surenKur(a,b,T('olusturuluyor'));   // UX adım 2 (E2, O4): düğmede süren fiil
      var no=++acSira;acSon={no:no,id:0};
      a.istek('/app/editor','POST',{ad:C.adDogrula(o.ad)||T('adsiz'),json:C.yeniProje(o.oran)}).then(function(j){
        bitir();
        /* hata2: bu sırada başka proje istendiyse yeni proje onu kapatmaz (listede durur); bırakılan dosyaların projesi yine açılır */
        if(acSon.no!==no&&!(bekleyen&&bekleyen.id===null)){if(!(j._s===200&&j.proje&&j.proje.id))hataBildir(j);return}
        if(j._s===200&&j.proje&&j.proje.id){if(bekleyen&&bekleyen.id===null)bekleyen.id=j.proje.id;adOtoId=o.adOto?j.proje.id:0;projeAc(j.proje.id,null);return}
        bekleyen=null;
        if(j._s===404){kapaliGoster();return}
        if(proMu(j)){kilitGoster();return}
        hataBildir(j);
      });
    }
    function listeSatirlar(){var u=d.querySelector('.ed-projeler');return u?Array.prototype.slice.call(u.querySelectorAll('.ed-proje-satir')):[]}
    function satirSira(id){var l=listeSatirlar();for(var i=0;i<l.length;i++)if(l[i].getAttribute('data-id')===String(id))return i;return -1}
    function silOdak(sx){
      var l=listeSatirlar(),s=l.length?l[Math.min(Math.max(sx,0),l.length-1)]:null,b=s?(s.querySelector('.ed-pl-ac')||s.querySelector('button')):null;
      if(!b)b=d.getElementById('ed-liste-b');if(b&&typeof b.focus==='function')b.focus();
    }
    var silDlg=d.getElementById('dlg-ed-sil'),silMetin=d.getElementById('ed-sil-metin'),silEvet=d.getElementById('ed-sil-evet'),silHedef=null;
    function silSor(p,b){
      if(!silDlg)return;
      silHedef=p;if(silMetin)silMetin.textContent=T('sil_metin',{ad:typeof p.ad==='string'&&p.ad?p.ad:T('adsiz')});
      a.dlgAc(silDlg,b);
    }
    if(silEvet)silEvet.addEventListener('click',function(){
      var p=silHedef;if(!p||a.bosMu(silEvet))return;
      if(ORNEK){silDlg.close();a.bildir(T('ornek'),'bilgi');return}
      var bitir=surenKur(a,silEvet,T('siliniyor'));
      a.istek('/app/editor/'+p.id+'/sil','POST').then(function(j){
        bitir();silHedef=null;
        if(j._s===200||j._s===404){
          var sx=satirSira(p.id);
          silDlg.close();S.liste=S.liste.filter(function(x){return x.id!==p.id});if(U.listeCiz)U.listeCiz();
          silOdak(sx);   // inceleme: tetik (⋯) yeniden çizimle gitti; odak listede kalır (kabuğun close dinleyicisi odak sayfadaysa dokunmaz)
          var ss=silSonuc(j,DIL);a.bildir(ss.metin,ss.tur);duyur(ss.metin);return;
        }
        silDlg.close();hataBildir(j);
      });
    });

    /* ================= proje açma ================= */
    /* hata4: bırakılan dosyalar için kurulan proje geride kaldı (başka proje ya da liste açıldı): dosyalar eklenmez, bu sessiz geçilmez */
    function bekleyenDusur(){bekleyen=null;a.bildir(T('birak_geride'),'uyari')}
    function projeAc(id,b,onayli){
      // açık projede kaydedilmemiş değişiklik varken (ör. 409 Yeniden yükle) yerel düzenlemeler onaysız silinmez
      if(!onayli&&S.proje&&kirliMi()&&terkDlg){terkSor('yeniden',b,function(){projeAc(id,b,true)},function(){if(bekleyen&&bekleyen.id===id)bekleyenDusur()});return}
      if(ORNEK){projeKur(ornekProje());return}
      if(b&&a.bosMu(b))return;
      var bitir=b?surenKur(a,b,T('aciliyor')):function(){},no=++acSira;acSon={no:no,id:id};
      a.istek('/app/editor/'+id,'GET').then(function(j){
        bitir();
        if(no!==acSira){if(bekleyen&&bekleyen.id===id&&acSon.id!==id)bekleyenDusur();return}
        if(j._s===200&&j.proje&&j.proje.id){projeKur(j.proje);return}
        /* bırakılan dosyaların projesi açılamadıysa dosyaların eklenmediği aynı bildirimde yazılır (#not tek mesaj tutar: liste önce çizilir,
           mesaj sonra); oturum ve plan (401/403) kendi ekranını gösterir */
        var br=!!bekleyen&&bekleyen.id===id,kalan=!!bekleyen&&!br&&bekleyen.id!==null;if(br)bekleyen=null;
        if(j._s===404){listeGoster();a.bildir(T('proje_yok')+(br?' '+T('birak_eksik'):kalan?' '+T('birak_geride'):''),'uyari');return}
        if(br&&!proMu(j)&&(!j._s||!genelMi(j))){if(!S.proje)listeGoster(kokEl.contains(d.activeElement));a.bildir(hataMetin(j,DIL)+' '+T('birak_geride'),'hata');return}
        hataBildir(j);
        if(!S.proje&&!U.listeCiz)listeGoster();
      });
    }
    function projeKur(p){
      acSira++;
      disaIptal();sonBirak();oynaticiKapat();
      var js=projeJson(C,p.json),ad=typeof p.ad==='string'?p.ad:'';
      S.proje={id:p.id,ad:ad,kayitliAd:ad,surum:p.surum,created_at:p.created_at,updated_at:p.updated_at,json:js,kayitli:C.serilestir(js),
        adOto:!ORNEK&&!!adOtoId&&adOtoId===p.id&&!js.klipler.length};adOtoId=0;   // E8: adı boş bırakılan yeni proje
      S.sec=js.klipler.length?0:-1;S.kaydedildi=false;S.kayitSaat='';
      urlYaz(ORNEK?0:p.id);
      projeGoster();
      // E6a: proje listesine bırakılan dosyalar YALNIZ onlar için kurulan yeni projeye eklenir (POST sürerken başka proje açılırsa
      // dosyalar ona gitmez); kimliği belli bekleyen başka bir proje açılınca düşer
      if(bekleyen){
        if(bekleyen.id===p.id){var b=bekleyen.dosyalar;bekleyen=null;dosyalarEkle(b)}
        else if(bekleyen.id!==null)bekleyenDusur();
      }
    }

    /* ================= proje görünümü ================= */
    function seg(id,baslik,secenekler,deger,degis){
      var k=el('div','ed-grup');
      k.appendChild(el('span','ed-etiket',baslik,{id:id+'-b'}));
      var g=el('div','ck-seg ed-seg',null,{role:'radiogroup','aria-labelledby':id+'-b',id:id});
      secenekler.forEach(function(s){
        var b=dugme('',s[1],{role:'radio','aria-checked':s[0]===deger?'true':'false','data-deger':s[0]});
        b.tabIndex=s[0]===deger?0:-1;g.appendChild(b);
      });
      g.addEventListener('ck-secim',function(ev){var v=ev&&ev.detail&&ev.detail.deger;if(v)degis(v)});
      if(!(kok.ck&&typeof kok.ck.baslat==='function'))g.addEventListener('click',function(ev){
        var b=ev.target&&ev.target.closest?ev.target.closest('[role="radio"]'):null;if(!b)return;
        Array.prototype.forEach.call(g.querySelectorAll('[role="radio"]'),function(x){x.setAttribute('aria-checked',x===b?'true':'false');x.tabIndex=x===b?0:-1});
        degis(b.getAttribute('data-deger'));
      });
      k.appendChild(g);return k;
    }
    function projeGoster(){
      var p=S.proje,js=p.json;temizle(kokEl);if(U.iz)U.iz.yokEt();U={};S.secler=null;
      var bol=el('section','ed-proje',null,{'aria-labelledby':'ed-proje-b'});
      bol.appendChild(el('h2','sr',p.ad||T('adsiz'),{id:'ed-proje-b',tabindex:'-1'}));
      // üst sıra: geri, ad, kaydet
      var ust=el('div','ed-ust');
      var geri=dugme('btn btn-metin ed-geri',T('geri'));
      var adK=el('div','alan-k ed-ad');
      adK.appendChild(el('label','etiket',T('ad'),{'for':'ed-ad'}));
      var adI=el('input','kutu',null,{id:'ed-ad',type:'text',maxlength:String(SB.AD_MAX),autocomplete:'off'});adI.value=p.ad;
      adK.appendChild(adI);
      var kayitK=el('div','ed-kayit');
      var kaydetB=dugme('btn btn-cizgi',T('kaydet'),{id:'ed-kaydet'});
      U.kayitDurum=el('span','ince ed-kayit-durum',null,{'aria-live':'polite'});
      kayitK.appendChild(kaydetB);kayitK.appendChild(U.kayitDurum);U.kaydetB=kaydetB;
      if(disaYuva&&disaB&&disaB.parentNode===disaYuva)disaYuva.hidden=false;   // ed8Kur kurulamazsa eski yerinde görünür
      ust.appendChild(geri);ust.appendChild(adK);ust.appendChild(kayitK);bol.appendChild(ust);
      // 409 bandı
      var cak=el('div','ed-cakisma',null,{role:'alert',id:'ed-cakisma'});cak.hidden=true;
      cak.appendChild(el('p','ed-cakisma-b',T('cakisma')));
      cak.appendChild(el('p',null,T('cakisma_aciklama')));
      var yenidenB=dugme('btn btn-cizgi btn-kucuk',T('yeniden'));cak.appendChild(yenidenB);
      bol.appendChild(cak);U.cakisma=cak;
      // dışa aktarma paneli (#ed-disa ile açılır)
      var dp=el('div','ed-disa-panel',null,{role:'group','aria-labelledby':'ed-disa-b'});dp.hidden=true;
      dp.appendChild(el('h2','ed-h2',disaMetin('baslik'),{id:'ed-disa-b'}));
      var dpDurum=el('p','ed-disa-durum','',{id:'ed-disa-durum'});
      var dpP=el('progress','ck-ilerleme ed-disa-ilerleme',null,{max:'100',role:'progressbar','aria-label':disaMetin('ilerleme_etiket'),
        'aria-describedby':'ed-disa-durum'});dpP.value=0;
      var dpU=el('ul','ed-disa-uyari');
      var dpIptal=dugme('btn btn-cizgi btn-kucuk ed-disa-iptal',disaMetin('iptal'));
      dp.appendChild(dpDurum);dp.appendChild(dpP);dp.appendChild(dpU);dp.appendChild(dpIptal);bol.appendChild(dp);
      U.disa=dp;U.disaDurum=dpDurum;U.disaP=dpP;U.disaUyari=dpU;U.disaIptal=dpIptal;
      // E3/E4 AI paneli: yalnız bayrak açıkken (ÖRNEK'te ve bayrak kapalıyken yok → DOM E2 ile aynı)
      if(!ORNEK&&kok.smcEditorAIPanel&&typeof kok.smcEditorAIPanel.kur==='function'){
        var aiK=el('div','ed-ai');bol.appendChild(aiK);
        AI=aiKur(aiK,p);
        if(!AI)bol.removeChild(aiK);
        else{
          // UX adım 4 (O11): kalan bakiye Düzelt'in hemen üstündeki kredi satırına (.eap-kredi-yuva) eklenir; yuva yoksa panelin altına
          var kYuva=aiK.querySelector('.eap-kredi-yuva');
          aiKrediEl=el(kYuva?'span':'p',kYuva?'ed-ai-kredi':'ince eap-kredi ed-ai-kredi');aiKrediEl.hidden=true;(kYuva||aiK).appendChild(aiKrediEl);aiKrediIlk();
        }
      }
      // önizleme + ayarlar
      var duzen=el('div','ed-duzen');
      var on=el('div','ed-onizleme',null,{role:'group','aria-label':T('onizleme')});
      var tk=el('div','ed-tuval-k');
      var tuval=el('canvas','ed-tuval',null,{role:'img','aria-label':O.metin(DIL,'tuval')});
      var tNot=el('p','ed-tuval-not',null,{role:'status'});tNot.hidden=true;
      var medya=el('div','ed-medya',null,{'aria-hidden':'true'});
      tk.appendChild(tuval);tk.appendChild(tNot);
      /* f43 (UX adım 7): 9:16 güvenli alan kılavuzu — yalnız metin konumu seçilirken görünür (kilavuz); tuvalin kutusuna oturur */
      var kil=el('div','ed-guvenli',null,{'aria-hidden':'true'});kil.hidden=true;
      var kilIc=el('div','ed-guvenli-ic');kilIc.appendChild(el('span','ed-guvenli-m',T('guvenli_alan')));kil.appendChild(kilIc);tk.appendChild(kil);
      /* f32 (Berkay 22.12): boş projede siyah önizleme alanının kendisi yükleme alanı. Tuval yerinde kalır (oran kutuyu boyutlandırmaya
         devam eder), alan onun üstüne aynı hücreye yığılır. Alanın boş yerine tıklama dosya seçiciyi açar; düğmeler kendi işini yapar
         (çift açılma yok); alan sekme durağı değil, düğmeler odaklanır. Bırakma sayfa düzeyinde (sona ekler); sürüklerken bu alan vurgulanır. */
      var bosO=el('div','ed-oniz-bos ters',null,{id:'ed-oniz-bos',role:'group','aria-labelledby':'ed-oniz-bos-b'});bosO.hidden=true;
      bosO.appendChild(ikon('yukle'));
      bosO.appendChild(el('p','ed-oniz-bos-b',T('birak_b'),{id:'ed-oniz-bos-b'}));
      // inceleme: yükleme sürerken alan ne olduğunu söyler (satırlar çizelgenin altında; 390'da görüş dışında kalıyordu)
      var bosY=el('p','ed-oniz-bos-y','',{role:'status'});bosY.hidden=true;bosO.appendChild(bosY);
      var bosE=el('div','ed-oniz-bos-eylem');
      var bosPc=dugme('btn btn-ana',T('pc_sec'),{id:'ed6-bos-pc','data-birincil':''}),bosKut=dugme('btn btn-cizgi',T('kut_sec'),{id:'ed6-bos-kut'});
      bosE.appendChild(bosPc);bosE.appendChild(bosKut);bosO.appendChild(bosE);
      var vmax=V.TUR_MAX&&V.TUR_MAX.video;
      bosO.appendChild(el('p','ed-oniz-bos-not',T('birak_not',{mb:typeof V.boyutYaz==='function'&&vmax?V.boyutYaz(vmax,DIL):'50 MB'})));
      bosO.appendChild(el('p','ed-oniz-bos-not ed-oniz-bos-kut',T('kutuphane_not')));
      var bosYB=dugme('btn btn-cizgi btn-kucuk ed-oniz-bos-yb',T('yer_gor'));bosYB.hidden=true;bosO.appendChild(bosYB);
      bosO.appendChild(el('p','ed-oniz-bos-m',T('kaplama'),{'aria-hidden':'true'}));
      tk.appendChild(bosO);
      on.appendChild(tk);on.appendChild(medya);
      var oy=el('div','ed-oynat-sira');
      var oynatB=dugme('btn btn-cizgi btn-kucuk ed-oynat',T('oynat'),{'aria-pressed':'false'});
      var zaman=el('span','ed-zaman','');
      var kI=el('input','ed-konum',null,{id:'ed-konum',type:'range',min:'0',max:'0',step:'0.1'});kI.value='0';
      oy.appendChild(oynatB);oy.appendChild(zaman);
      oy.appendChild(el('label','sr',T('konum'),{'for':'ed-konum'}));oy.appendChild(kI);
      on.appendChild(oy);
      var ayar=el('div','ed-ayar');
      ayar.appendChild(seg('ed-oran',T('oran'),SB.ORAN.map(function(o){return [o,o]}),js.oran,function(v){
        if(SB.ORAN.indexOf(v)<0||v===S.proje.json.oran)return;jsonKur({oran:v});degisti(false)}));
      ayar.appendChild(seg('ed-kip',T('kip'),[['kapla',T('kapla')],['sigdir',T('sigdir')]],kipAl(js),function(v){
        if(v!=='kapla'&&v!=='sigdir'||v===kipAl(S.proje.json))return;jsonKur({kip:v});degisti(false)}));
      /* f32: klip varken önizlemenin altında iki iş — ekle (Bilgisayardan · Kütüphaneden, sırası boş alanla aynı) ve Klibi değiştir
         (kit açılır paneli: Bilgisayardan · Kütüphaneden; yalnız tek klip seçiliyken etkin, değilse aria-disabled + nedeni title ve
         aria-describedby). Boş projede grup gizli: aynı iş önizleme alanında. Mobil alt çubuğun "Ekle"si #ed-kutuphane'yi tıklar (gizliyken de). */
      var ekle=el('div','ed-ekle',null,{role:'group','aria-label':T('ekle_grup')});
      var pcB=dugme('btn btn-cizgi',T('bilgisayar'),{id:'ed-bilgisayar'});
      var kutB=dugme('btn btn-cizgi',T('kutuphane'),{id:'ed-kutuphane'});
      var KABUL='video/mp4,video/quicktime,video/webm,.mov,image/png,image/jpeg,image/webp';
      var dosyaI=el('input','ck-gizli',null,{type:'file',multiple:'',tabindex:'-1','aria-label':T('dosya_sec'),accept:KABUL});
      var dosyaD=el('input','ck-gizli',null,{type:'file',tabindex:'-1','aria-label':T('dosya_sec'),accept:KABUL,id:'ed-degistir-dosya'});
      var degK=el('div','ck-acilir ed-degistir-k');
      var degB=dugme('btn btn-cizgi ed-degistir',T('degistir'),{id:'ed-degistir','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'ed-degistir-p','aria-describedby':'ed-degistir-neden'});
      degB.appendChild(ikon('asagi'));
      // Klibi değiştir: pasifken ok tuşu paneli açmaz (kit tıklamayı zaten keser; bu dinleyici kit bağlamasından ÖNCE kurulur)
      degB.addEventListener('keydown',function(ev){if(degB.getAttribute('aria-disabled')==='true'&&(ev.key==='ArrowDown'||ev.key==='ArrowUp')){ev.preventDefault();ev.stopImmediatePropagation()}});
      var degP=el('div','ck-acilir__panel ck-acilir__panel--sol ed-degistir-p',null,{id:'ed-degistir-p'});degP.hidden=true;
      var degUl=el('ul','ck-acilir__liste',null,{'aria-label':T('degistir')});
      var degPc=dugme('ck-acilir__oge',T('degistir_pc'),{id:'ed-degistir-pc'}),degKut=dugme('ck-acilir__oge',T('degistir_kut'),{id:'ed-degistir-kut','aria-haspopup':'dialog'});
      [degPc,degKut].forEach(function(b){var li=el('li');li.appendChild(b);degUl.appendChild(li)});
      degP.appendChild(degUl);
      var degN=el('span','sr','',{id:'ed-degistir-neden'});
      degK.appendChild(degB);degK.appendChild(degP);degK.appendChild(degN);
      ekle.appendChild(pcB);ekle.appendChild(kutB);ekle.appendChild(degK);ekle.appendChild(dosyaI);ekle.appendChild(dosyaD);
      // E6a yükleme yer tutucuları (dosya başına satır: ad, durum, ilerleme, İptal / Kaldır). Çizelge bölümünde, araç çubuğunun
      // altında durur (dosyalar oraya bırakılır; 360 px'te de görüş alanında); eski genel "yükleniyor" çubuğunun yerine geçer
      var yerK=el('div','ed6-yer-k',null,{role:'group','aria-labelledby':'ed6-yer-b'});yerK.hidden=true;
      yerK.appendChild(el('h3','ed6-yer-b',T('yerler'),{id:'ed6-yer-b'}));
      var yerUl=el('ul','ed6-yer');yerK.appendChild(yerUl);
      ayar.appendChild(ekle);
      duzen.appendChild(on);duzen.appendChild(ayar);bol.appendChild(duzen);
      // çizelge
      var cb=el('section','ed-cizelge-k',null,{'aria-labelledby':'ed-cizelge-b'});
      cb.appendChild(el('h2','ed-h2',T('cizelge'),{id:'ed-cizelge-b'}));
      // YOL E6: ipucu paragrafı çizelgenin ALTINDA (aşağıda cb'ye eklenir): önizleme ile çizelge arasında 2 satır yer tutmasın
      var ipP=el('p','ince ed-ipucu',T('cizelge_ipucu'),{id:'ed-cizelge-ipucu'});
      // E6a araç çubuğu (Geri al / Yinele / Böl / Sil, sayaç, ekleme anı uyarıları) + silme sonrası "Geri al" satırı
      var arac=aracKur();cb.appendChild(arac.k);cb.appendChild(yerK);
      var ol=el('ol','ed-cizelge',null,{id:'ed-cizelge','aria-describedby':'ed-cizelge-ipucu'});
      // E6b görsel iz (editor-iz.js): yüklendiyse #ed-cizelge izin içindeki liste kutusudur; yüklenmezse yukarıdaki düğme listesi yedektir
      var iz=IZ?IZ.kur(d,izSecenek()):null;
      if(iz){ol=iz.ol;U.iz=iz;kI.hidden=true;ipP.textContent=T('cizelge_ipucu_iz');var kL=oy.querySelector('label[for="ed-konum"]');if(kL)kL.hidden=true;arac.mk.hidden=false}
      // f32: boş çizelge ince şerit + tek satır (bırakma alanı ve seçim düğmeleri önizlemeye taşındı). UX adım 1 (E1): 0 klipte dışa
      // aktarma nedeni (#ed-disa-neden, dışa aktar düğmesinin aria-describedby'ı) aynı satırda kalır
      var bosP=el('div','ed-cizelge-bos',null,{id:'ed6-bos'});
      var bosSatir=el('p','ince ed-cizelge-bos-m');
      bosSatir.appendChild(el('span',null,T('cizelge_bos')));bosSatir.appendChild(d.createTextNode(' '));
      bosSatir.appendChild(el('span','ed-disa-neden',T('disa_neden'),{id:'ed-disa-neden'}));
      bosP.appendChild(bosSatir);
      cb.appendChild(iz?iz.k:ol);cb.appendChild(bosP);cb.appendChild(ipP);bol.appendChild(cb);
      // seçili klip
      var sk=el('section','ed-secili',null,{'aria-labelledby':'ed-secili-b'});
      sk.appendChild(el('h2','ed-h2',T('secili'),{id:'ed-secili-b'}));
      var skIc=el('div','ed-secili-ic');sk.appendChild(skIc);bol.appendChild(sk);
      // metin katmanı
      var mk=el('section','ed-metinler',null,{'aria-labelledby':'ed-metinler-b'});
      var mkBas=el('div','ed-metinler-bas');
      mkBas.appendChild(el('h2','ed-h2',T('metinler'),{id:'ed-metinler-b'}));
      var mEkleB=dugme('btn btn-cizgi btn-kucuk',T('metin_ekle'),{id:'ed-metin-ekle','aria-describedby':'ed-metin-ipucu'});
      mkBas.appendChild(mEkleB);mk.appendChild(mkBas);
      mk.appendChild(el('p','ince ed-ipucu',T('metin_ipucu'),{id:'ed-metin-ipucu'}));
      mk.appendChild(el('p','sr',T('konum_kilavuz'),{id:'ed-metin-kilavuz-i'}));
      var mUl=el('ul','ed-metin-liste');var mBos=el('p','ince ed-bos',T('metin_bos'));
      mk.appendChild(mUl);mk.appendChild(mBos);bol.appendChild(mk);
      // E2 ses ve görünüm (editor-ses.js; yoksa bölüm yok)
      var e2El=e2Kur(p);
      // E8 düzen: önizleme + çizelge solda, denetçi sekmeleri sağda (dar ekranda açılır-kapanır); E2 grupları sekmelere dağılır
      if(!ed8Kur(bol,{duzen:duzen,cb:cb,sk:sk,mk:mk,aiK:AI?aiK:null,e2El:e2El,kayitK:kayitK,kaydetB:kaydetB}))if(e2El)bol.appendChild(e2El);
      kokEl.appendChild(bol);
      if(kok.ck&&typeof kok.ck.baslat==='function')kok.ck.baslat(ayar);
      U.ol=ol;U.bos=bosP;U.secili=skIc;U.zaman=zaman;U.konum=kI;U.oynat=oynatB;U.tNot=tNot;U.kutB=kutB;U.ad=adI;
      U.metinUl=mUl;U.metinBos=mBos;U.metinEkle=mEkleB;U.arac=arac;U.cb=cb;U.yerK=yerK;U.yer=yerUl;U.pcB=pcB;
      U.tk=tk;U.tuval=tuval;U.kil=kil;U.oy=oy;U.ekle=ekle;U.bosO=bosO;U.bosPc=bosPc;U.degB=degB;U.degP=degP;U.degN=degN;U.bosY=bosY;U.bosYB=bosYB;

      // olaylar
      geri.addEventListener('click',function(){if(kirliMi()&&terkDlg){terkSor('cik',geri,function(){listeGoster(true)});return}listeGoster(true)});
      adI.addEventListener('input',function(){if(S.proje===p){p.ad=adI.value;p.adOto=false;kirliKur()}});
      kaydetB.addEventListener('click',function(){if(KY)KY.elle(kaydetB);else kaydet(kaydetB)});
      yenidenB.addEventListener('click',function(){if(ORNEK){projeKur(ornekProje());return}projeAc(p.id,yenidenB)});
      oynatB.addEventListener('click',function(){if(!P)return;if(P.oynuyorMu())P.durdur();else P.oynat()});
      kI.addEventListener('input',function(){if(P)P.git(Number(kI.value))});
      kutB.addEventListener('click',function(){secAc(kutB)});
      mEkleB.addEventListener('click',metinEkleTik);
      dpIptal.addEventListener('click',function(){if(DS){dpIptal.disabled=true;DS.ac.abort()}});
      pcB.addEventListener('click',function(){
        if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
        if(kl().length>=SB.KLIP_MAX){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return}
        dosyaI.click();
      });
      dosyaI.addEventListener('change',function(){var f=Array.prototype.slice.call(dosyaI.files||[]);dosyaI.value='';dosyalarEkle(f)});
      bosPc.addEventListener('click',function(){pcB.click()});
      bosKut.addEventListener('click',function(){secAc(bosKut)});
      // alanın boş yerine tıklama = Bilgisayardan seç (düğmeler kendi işini yapar; ikisi birden açılmaz). inceleme: dinleyici kutunun
      // tamamında (el imleci çıkan dolgu şeridi de tıklanır); yalnız boş projede
      tk.addEventListener('click',function(ev){var t=ev.target;if(bosO.hidden||t&&t.closest&&t.closest('button'))return;pcB.click()});
      bosYB.addEventListener('click',function(){
        if(typeof yerK.scrollIntoView==='function')try{yerK.scrollIntoView({block:'center'})}catch(_){}
        var b=yerUl.querySelector('.ed6-yer-iptal');if(b)b.focus({preventScroll:true});
      });
      degPc.addEventListener('click',function(){
        if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
        var h=degHedefAl();if(!h)return;degBekle=h;degB.focus();dosyaD.click();
      });
      degKut.addEventListener('click',function(){var h=degHedefAl();if(h)secAc(degB,h)});
      dosyaD.addEventListener('change',function(){var f=Array.prototype.slice.call(dosyaD.files||[]),h=degBekle;dosyaD.value='';degBekle=null;
        if(f.length&&h)dosyalarEkle(f.slice(0,1),null,h)});
      degPasifDinle();
      // E6a tek tuş kısayolları: yalnız düzenleme kapları (önizleme + ayarlar, çizelge) dinler, yazı alanında çalışmaz
      duzen.addEventListener('keydown',tekTusDinle);cb.addEventListener('keydown',tekTusDinle);
      geriTusKur();
      if(KY)KY.yokEt();KY=kayitKur(p,kaydetB,cak,yenidenB);   // E10: güvenli kayıt (ilk degisti'den önce)

      P=O.olustur({belge:d,C:C,tuval:tuval,kap:medya,olay:oynatOlay,
        url:function(kaynak,tur){if(ORNEK)return null;var id=C.varlikId(kaynak);if(!id)return null;
          return tur==='gorsel'?V.blobUrl(id,false):V.imza(id).then(function(r){var u=r&&r.url;if(u)aiUrl.set(kaynak,u);return u})},
        yenile:aiYenile,
        birak:function(kaynak){var id=C.varlikId(kaynak);if(id&&typeof V.tamBirak==='function')V.tamBirak(id)}});
      degisti(false);
      var h=d.getElementById('ed-proje-b');if(h&&h.focus)h.focus();
    }
    function oynatOlay(ad,v){
      if(!U.zaman)return;
      if(ad==='zaman'){zamanCiz(v);aracCiz();return}
      if(ad==='durum'){var o=!!(v&&v.oynuyor);U.oynat.textContent=o?T('durdur'):T('oynat');U.oynat.setAttribute('aria-pressed',o?'true':'false');return}
      if(ad==='bekle'){if(v){U.tNot.textContent=O.metin(DIL,'hazirlaniyor');U.tNot.hidden=false}else if(!U.tNot.dataset.hata)U.tNot.hidden=true;return}
      if(ad==='hata'){U.tNot.textContent=O.metin(DIL,v&&v.kod==='oynatilamaz'?'oynatilamaz':'yuklenemedi');U.tNot.dataset.hata='1';U.tNot.hidden=false}
    }
    function zamanCiz(t){
      var top=C.toplamSure(kl()),x=typeof t==='number'?t:(P?P.t():0);
      U.zaman.textContent=C.sureBicim(x)+' / '+C.sureBicim(top);
      U.konum.max=String(top);U.konum.value=String(x);U.konum.setAttribute('aria-valuetext',C.sureBicim(x));
      U.konum.disabled=!kl().length;U.oynat.disabled=!kl().length;
      if(U.iz)U.iz.zaman(x);
    }
    function jsonKur(ek,anahtar){aiAdim(anahtar);S.proje.json=kopya(S.proje.json,ek);silGizle()}

    /* ---- E2 kurulumu (geri al / geçmiş E2 üst alanlarını değiştirirse yeniden kurulur: E2 paneli json'dan bir kez çizilir) ---- */
    function e2Kur(p){
      var ES=kok.smcEditorSes;if(!(ES&&typeof ES.kur==='function'))return null;
      E2=ES.kur({belge:d,dil:DIL,projeId:p.id,ornek:!!ORNEK,V:V,C:C,bildir:a.bildir,
        al:function(){return S.proje.json},kur:function(ek){jsonKur(ek,'e2:'+Object.keys(ek||{}).join(','))},
        degisti:function(k){if(S.proje===p)degisti(false,k)}});
      U.e2El=E2.panel();return U.e2El;
    }
    function e2Yenile(p){
      if(ED8&&ED8.tut){
        if(!E2)return;E2.yokEt();E2=null;var t=ED8.tut;[t.ses,t.altyazi,t.logo].forEach(temizle);
        var y8=e2Kur(p);if(y8)ed8Dagit(y8,t);return;
      }
      var eski=U.e2El,ust=eski&&eski.parentNode;if(!E2||!ust)return;
      E2.yokEt();E2=null;var yeni=e2Kur(p);
      if(yeni)ust.replaceChild(yeni,eski);else ust.removeChild(eski);
    }
    /* ---- E8 düzen: geniş ekranda (≥1100 px) iki sütun — solda AI araç satırı + önizleme + çizelge, sağda yapışkan denetçi
       (Klip · Metin · Ses · Altyazı · Logo · AI sekmeleri; role=tablist, ok/Home/End, seçili sekme sekmeYaz ile hatırlanır);
       dar ekranda aynı paneller açılır-kapanır bölümler (düğme + aria-expanded). Düğümler id ve olay bağlarıyla yalnız TAŞINIR. ---- */
    var ED8=null,ED8_GENIS='(min-width: 1100px)';
    function ed8Dagit(e2El,tut){
      Array.prototype.forEach.call(e2El.querySelectorAll('[data-ed8]'),function(g){
        var ad=g.getAttribute('data-ed8'),h=ad==='muzik'?tut.ses:tut[ad];if(!h)return;
        // sekme adı grup başlığıyla aynıysa başlık yalnız ekran okuyucuya (çift başlık yok); Ses sekmesinde Müzik / Seslendirme ayrımı görünür kalır
        if(ad==='altyazi'||ad==='logo'){var lg=g.querySelector('legend');if(lg)lg.classList.add('sr')}
        h.appendChild(g);
      });
    }
    function ed8Kur(bol,o){
      if(!o||!o.duzen||!o.cb||!o.sk||!o.mk)return false;
      ed8Kapat();
      var alan=el('div','ed8-alan'),sol=el('div','ed8-sol'),sag=el('div','ed8-denetci');
      bol.insertBefore(alan,o.duzen);
      // AI ile kurgula · Geri al · Yinele · Sürüm geçmişi önizlemenin hemen üstünde (pencere de buraya: gizli sekmede açılamaz)
      var as=null;
      if(o.aiK){
        as=el('div','ed8-arac-satir');
        ['.eap-arac','.eap-durum','dialog'].forEach(function(q){var x=o.aiK.querySelector(q);if(x)as.appendChild(x)});
        if(as.firstChild)sol.appendChild(as);else as=null;
      }
      sol.appendChild(o.duzen);sol.appendChild(o.cb);
      [o.sk,o.mk].forEach(function(b){var h=b.querySelector('h2');if(h)h.classList.add('sr')});
      var bolumler=[['klip',o.sk],['metin',o.mk]],tut=null;
      if(o.e2El){
        tut={ses:el('div','ed8-tut'),altyazi:el('div','ed8-tut'),logo:el('div','ed8-tut')};ed8Dagit(o.e2El,tut);
        bolumler.push(['ses',tut.ses],['altyazi',tut.altyazi],['logo',tut.logo]);
      }
      if(o.aiK)bolumler.push(['ai',o.aiK]);
      var liste=el('div','ck-sekmeler__liste ed8-sekmeler',null,{role:'tablist','aria-label':T('ed8_denetci')});
      sag.appendChild(liste);
      var s={alan:alan,liste:liste,ad:[],t:{},p:{},a:{},acik:{},sec:'klip',secildi:false,genis:true,mq:null,dinle:null,tut:tut};
      bolumler.forEach(function(b){
        var ad=b[0],ti='ed8-t-'+ad,pi='ed8-p-'+ad,ai='ed8-a-'+ad;
        var t=dugme('ck-sekme ed8-sekme',T('ed8_'+ad),{id:ti,role:'tab','aria-controls':pi,'aria-selected':'false'});t.tabIndex=-1;
        var a=dugme('ed8-akordeon',null,{id:ai,'aria-expanded':'false','aria-controls':pi});
        a.appendChild(el('span','ed8-akordeon-ad',T('ed8_'+ad)));a.appendChild(el('span','ed8-ok',null,{'aria-hidden':'true'}));
        var pn=el('div','ck-sekme-panel ed8-panel',null,{id:pi});pn.appendChild(b[1]);
        liste.appendChild(t);sag.appendChild(a);sag.appendChild(pn);
        s.ad.push(ad);s.t[ad]=t;s.p[ad]=pn;s.a[ad]=a;
        t.addEventListener('click',function(){ed8Sec(ad,false,true)});
        a.addEventListener('click',function(){
          var ac=a.getAttribute('aria-expanded')!=='true';s.acik[ad]=ac;if(ac){s.sec=ad;s.secildi=true;sekmeYaz(kok,ad)}ed8Goster();
        });
      });
      liste.addEventListener('keydown',function(e){
        var i=s.ad.indexOf(s.sec),n=s.ad.length,j=-1;
        if(e.key==='ArrowRight')j=(i+1)%n;else if(e.key==='ArrowLeft')j=(i-1+n)%n;else if(e.key==='Home')j=0;else if(e.key==='End')j=n-1;
        if(j<0)return;e.preventDefault();ed8Sec(s.ad[j],true,true);
      });
      if(as){var gb=as.querySelector('.eap-gecmis-ac');if(gb)gb.addEventListener('click',function(){if(gb.getAttribute('aria-expanded')==='true')ed8Sec('ai',false,false)})}
      var kayitli=sekmeOku(kok);if(kayitli&&s.p[kayitli]){s.sec=kayitli;s.secildi=true}
      s.acik[s.sec]=true;
      alan.appendChild(sol);alan.appendChild(sag);
      // üst çubuk tek satır: ← Projeler · ad · kayıt durumu · Kaydet · MP4 dışa aktar (sayfa başındaki düğme taşınır, listeye dönüşte geri gider)
      if(o.kayitK&&o.kaydetB&&U.kayitDurum)o.kayitK.insertBefore(U.kayitDurum,o.kaydetB);
      if(o.kayitK&&disaB)o.kayitK.appendChild(disaB);
      // sayfa başındaki eylem kutusu boşaldı (MP4 düğmesi üst çubukta): boşluk kalmasın (:empty boşluk metni yüzünden eşleşmez)
      if(disaYuva&&disaB&&disaB.parentNode!==disaYuva)disaYuva.hidden=true;
      // "Proje adı" etiketi görsel olarak gizli (ekran okuyucu okur): üst çubuk tek satır kalır
      var adEt=o.kayitK&&o.kayitK.parentNode?o.kayitK.parentNode.querySelector('.ed-ad .etiket'):null;if(adEt)adEt.classList.add('sr');
      if(kolEl)kolEl.classList.add('ed8-acik');
      ED8=s;
      var mq=typeof kok.matchMedia==='function'?kok.matchMedia(ED8_GENIS):null;
      if(mq){
        s.mq=mq;s.genis=!!mq.matches;s.dinle=function(){s.genis=!!mq.matches;ed8Goster()};
        if(typeof mq.addEventListener==='function')mq.addEventListener('change',s.dinle);else if(typeof mq.addListener==='function')mq.addListener(s.dinle);
      }
      ed8Goster();
      return true;
    }
    /* geniş: yalnız seçili sekmenin paneli; dar: her bölüm kendi aç/kapa durumunda (sekme listesi gizli, bölüm düğmeleri görünür) */
    function ed8Goster(){
      var s=ED8;if(!s)return;
      s.alan.classList.toggle('ed8-genis',s.genis);s.liste.hidden=!s.genis;
      s.ad.forEach(function(ad){
        var t=s.t[ad],a=s.a[ad],pn=s.p[ad],on=ad===s.sec,ac=!!s.acik[ad];
        t.setAttribute('aria-selected',on?'true':'false');t.tabIndex=on?0:-1;
        a.hidden=s.genis;a.setAttribute('aria-expanded',ac?'true':'false');
        if(s.genis){pn.setAttribute('role','tabpanel');pn.setAttribute('aria-labelledby',t.id);pn.tabIndex=0;pn.hidden=!on}
        else{pn.setAttribute('role','region');pn.setAttribute('aria-labelledby',a.id);pn.removeAttribute('tabindex');pn.hidden=!ac}
      });
    }
    /* kalici: kullanıcı seçimi (hatırlanır); bağlamdan açılış (klip seçimi, geçmiş) hatırlanmaz */
    function ed8Sec(ad,odak,kalici){
      var s=ED8;if(!s||!s.p[ad])return;
      s.sec=ad;s.acik[ad]=true;if(kalici){s.secildi=true;sekmeYaz(kok,ad)}ed8Goster();
      if(odak&&s.genis&&s.t[ad].focus)s.t[ad].focus();
    }
    /* klip seçimi bağlamı: kullanıcı hiç sekme seçmediyse ya da Klip/Metin açıksa Klip'e geçer; açık Ses/Altyazı/Logo/AI ezilmez */
    function ed8Baglam(ad){
      var s=ED8;if(!s)return;
      if(s.secildi&&s.sec!=='klip'&&s.sec!=='metin')return;
      ed8Sec(ad,false,false);
    }
    function ed8Kapat(){
      var s=ED8;ED8=null;if(!s||!s.mq||!s.dinle)return;
      if(typeof s.mq.removeEventListener==='function')s.mq.removeEventListener('change',s.dinle);else if(typeof s.mq.removeListener==='function')s.mq.removeListener(s.dinle);
    }
    function e2Imza(j){try{return JSON.stringify(E2_ALAN.map(function(k){return j&&j[k]}))}catch(_){return ''}}

    /* ---- E3/E4 AI paneli bağlantısı ---- */
    /* elle değişiklikten ÖNCE geri al adımı; aynı sürekli değişiklik (anahtar) 1,5 sn içinde tek adım sayılır */
    function aiAdim(anahtar){
      if(aiYaziyor||!S.proje)return;
      var t=Date.now();
      if(!AI){yerelKaydet(YY,S.proje.json,anahtar,t);return}
      if(anahtar&&anahtar===aiSon.a&&t-aiSon.t<1500){aiSon.t=t;return}
      AI.adim(S.proje.json);aiSon={a:anahtar||null,t:t};
    }
    /* E6a geri al / yinele: AI paneli varsa onun yığını (bildirimi panel yapar), yoksa yerel yığın (YY) */
    function yerelUygula(r,ileti){
      var p=S.proje,eski=p.json;p.json=r.json;
      if(E2&&e2Imza(eski)!==e2Imza(r.json))e2Yenile(p);
      degisti(false);duyur(T(ileti));
    }
    function geriAlE(){
      if(!S.proje)return false;
      if(AI){var g=AI.geriAl();if(!g)duyur(T('geri_yok'));aracCiz();return g}
      var r=yerelGeri(YY,S.proje.json);if(!r){duyur(T('geri_yok'));return false}
      yerelUygula(r,'geri_alindi');return true;
    }
    function yineleE(){
      if(!S.proje)return false;
      if(AI){var g=AI.yinele();if(!g)duyur(T('yinele_yok'));aracCiz();return g}
      var r=yerelYinele(YY,S.proje.json);if(!r){duyur(T('yinele_yok'));return false}
      yerelUygula(r,'yinelendi');return true;
    }
    function geriDurum(){
      if(AI&&typeof AI.durum==='function'){var x=AI.durum()||{};return {geri:!!x.geri,yinele:!!x.yinele}}
      return {geri:YY.geri.length>0,yinele:YY.ileri.length>0};
    }
    /* AI paneli yokken belge düzeyi Cmd/Ctrl+Z (panel varsa kendi dinleyicisi var; çift işlem olmasın) */
    function geriTusKur(){
      if(geriTus||AI)return;
      var AP=kok.smcEditorAIPanel;
      geriTus=function(ev){
        if(!S.proje||AI)return;
        var k=AP&&typeof AP.kisayol==='function'?AP.kisayol(ev):kisayolYedek(ev);if(!k)return;
        var t=ev.target;
        if(AP&&typeof AP.metinAlaniMi==='function'?AP.metinAlaniMi(t):metinAlaniYedek(t))return;
        if(t&&t.closest&&t.closest('dialog'))return;
        if(k==='geri'?geriAlE():yineleE())ev.preventDefault();
      };
      d.addEventListener('keydown',geriTus);
    }
    /* panelin YEREL yazımı (PUT yok; kayıt Kaydet'te). Başka proje açıldıysa 409 gibi reddedilir. */
    function aiYaz(p,yeni,sec){
      if(S.proje!==p||!yeni||typeof yeni!=='object')return {_s:409};
      var neden=sec&&sec.neden,eski=p.json;
      if(neden==='ai_kurgu'||neden==='ai_revize')yeni=e2Koru(eski,yeni);
      // UX adım 4: AI dışındaki her yazım (elle kilit, geri al, yinele, sürüm) eski vurgunun dizinlerini geçersiz kılar
      else if(neden!=='elle')aiVurguBitir();
      if(!Array.isArray(yeni.klipler))yeni=projeJson(C,yeni);
      aiYaziyor=true;
      try{
        p.json=yeni;aiSon={a:null,t:0};
        if(neden!=='elle'&&E2&&e2Imza(eski)!==e2Imza(yeni))e2Yenile(p);
        degisti(false,neden==='elle'?aiKalsin:undefined);
      }finally{aiYaziyor=false}
    }
    function aiKlipler(){
      var gor={},out=[];
      kl().forEach(function(x){
        var k=x&&x.kaynak;if(typeof k!=='string'||gor[k])return;gor[k]=1;
        var tur=x.tur==='gorsel'?'gorsel':'video',b={kaynak:k,tur:tur,url:tur==='video'?(aiUrl.get(k)||null):null};
        if(typeof x.sure==='number'&&x.sure>0)b.sure=x.sure;
        out.push(b);
      });
      return out;
    }
    function aiYenile(k){
      var id=C.varlikId(k),n=aiNesil;if(!id)return Promise.resolve(null);
      return V.imzaYenile(id).then(function(r){var u=r&&r.url||null;if(u&&n===aiNesil)aiUrl.set(k,u);return u});
    }
    /* sinyal analizi eşzamanlı klipBilgileri ister: video kaynaklarının imzalı URL'si önceden alınır (V.imza önbellekli).
       Isıtma kaydı (aiIsit) ve önbellek proje değişince sıfırlanır (oynaticiKapat); geç dönen eski nesil söz hiçbir şey yazmaz. */
    function aiUrlIsit(){
      if(!AI||ORNEK)return;
      kl().forEach(function(x){
        var k=x&&x.kaynak;if(x.tur==='gorsel'||typeof k!=='string'||aiUrl.has(k)||aiIsit[k])return;
        var id=C.varlikId(k);if(!id)return;
        var n=aiNesil,is=aiIsit;is[k]=1;
        V.imza(id).then(function(r){delete is[k];var u=r&&r.url;if(u&&n===aiNesil)aiUrl.set(k,u)},function(){delete is[k]});
      });
    }
    /* krediYenile: {dusen, bakiye} (AI yanıtı) → bakiye doğrudan; null (eski / iptal / 402) → /gen/quota yeniden okunur. Bakiye satırı
       yalnız sayı bilinince görünür; yalnız en son okuma ve yalnız aynı projede yazar. */
    function aiKrediYaz(n){
      if(!aiKrediEl)return;
      if(typeof n!=='number'||!isFinite(n)||n<0){aiKrediEl.hidden=true;aiKrediEl.textContent='';return}
      aiKrediEl.textContent=aiYon?T('ai_kredi_yon'):T('ai_kredi',{n:String(Math.floor(n))});aiKrediEl.hidden=false;
    }
    function aiKrediYenile(k){
      if(ORNEK)return;
      var sira=++aiKrediSira;
      if(k&&typeof k==='object'&&typeof k.bakiye==='number'){aiKrediYaz(k.bakiye);return}
      var an=anonOku(kok);if(!an)return;
      a.istek('/gen/quota','POST',{anon:an}).then(function(r){if(sira!==aiKrediSira||!AI)return;var n=krediKalan(r);if(r&&r._s!==0)aiYon=krediYon(r);if(n!==null)aiKrediYaz(n)});
    }
    function aiKrediIlk(){var H=kok.smcHak;if(H&&H.hazir)aiYon=krediYon(H.son);aiKrediYaz(H&&H.hazir?krediKalan(H.son):null)}
    function aiKur(kap,p){
      return kok.smcEditorAIPanel.kur(kap,{dil:DIL,istek:oturumSar(aiIstek,a.genelHata),krediYenile:aiKrediYenile,
        projeAl:function(){var q=S.proje;return q?{id:q.id,surum:q.surum,json:q.json}:{id:null,surum:null,json:{}}},
        projeYaz:function(yeni,sec){return aiYaz(p,yeni,sec)},
        kayitliSurumAl:function(){return S.proje?S.proje.surum:null},
        klipBilgileri:aiKlipler,yenile:aiYenile,duyur:duyur,durumDegisti:function(){aracCiz()},
        sonucGoster:function(kip,fark){ed8Sec('ai',false,false);aiVurguKur(fark)},
        // inceleme: araç satırındaki kısayol kullanıcının sekme seçimi sayılmaz (hatırlanmaz; klip seçimi yine Klip'e geçirir)
        sekmeAc:function(){if(!ED8)return false;ed8Sec('ai',false,false);return true},
        metinGoster:aiMetinGoster});
    }
    /* ---- UX adım 4 (E4): AI sonucundan sonra değişen klip (çizelge) ve metin (Metin bölümü) kartları bir kez, 8 sn çerçevelenir.
       fark: editor-ai-panel farkBul (yeni dizinler). Çizim yenilenirse (liste yeniden kurulursa) çerçeve süre bitene dek yeniden
       konur ama nabız (--ilk) yalnız ilk çizimde: vurgu bir kez görünür. Renk kabuk belirteci (--ink), CSS editor.css sonunda. */
    function aiVurguKur(f){
      aiVurguBitir();
      var k=f&&Array.isArray(f.klip)?f.klip:[],m=f&&Array.isArray(f.metin)?f.metin:[];
      if(!k.length&&!m.length)return;
      AIV.k=k.slice();AIV.m=m.slice();AIV.sm=m.slice();AIV.ilk=true;
      AIV.z=setTimeout(aiVurguSondur,AIV_SN);
      // inceleme: bloklar yeniden kullanılır; sınıf aynı karede kalkıp geri gelirse nabız baştan başlamaz (düzen okuması ayırır)
      if(U.ol)void U.ol.offsetWidth;
      aiVurguUygula();
    }
    /* inceleme: metin kartları çoğu zaman başka bölümde: özetteki "Değişen metinleri göster" Metin bölümünü açar (hatırlanmaz), metin
       vurgusunu yeni 8 sn ile baştan başlatır (süren klip vurgusu korunur) ve odağı ilk değişen metnin yazı alanına taşır.
       Dizinler (AIV.sm) yalnız sonraki değişikliğe dek geçerli: aiVurguBitir siler, süre dolması (aiVurguSondur) silmez. */
    function aiMetinGoster(){
      var m=AIV.sm.slice();if(!m.length)return false;
      if(ED8)ed8Sec('metin',false,false);
      aiVurguKur({klip:AIV.z?AIV.k:[],metin:m});
      var li=aiVurguOgeler().m[m[0]],g=li&&li.querySelector?li.querySelector('.ed-metin-alan .kutu'):null;
      if(g&&typeof g.focus==='function')g.focus();
      return true;
    }
    function aiVurguOgeler(){
      var lk=U.ol?Array.prototype.filter.call(U.ol.children,function(x){return x.tagName==='LI'}):[];
      var lm=U.metinUl?Array.prototype.filter.call(U.metinUl.children,function(x){return x.tagName==='LI'}):[];
      return {k:lk,m:lm};
    }
    function aiVurguUygula(){
      if(!AIV.z)return;
      var L=aiVurguOgeler(),ilk=AIV.ilk;AIV.ilk=false;
      [[L.k,AIV.k],[L.m,AIV.m]].forEach(function(c){
        c[1].forEach(function(i){var x=c[0][i];if(!x)return;x.classList.add('ed-ai-degisti');if(ilk)x.classList.add('ed-ai-degisti--ilk')});
      });
    }
    /* süre doldu: çerçeve kalkar, dizinler (AIV.sm) "Değişen metinleri göster" için kalır */
    function aiVurguSondur(){
      if(AIV.z){clearTimeout(AIV.z);AIV.z=0}
      AIV.k=[];AIV.m=[];AIV.ilk=false;
      var L=aiVurguOgeler();
      L.k.concat(L.m).forEach(function(x){x.classList.remove('ed-ai-degisti','ed-ai-degisti--ilk')});
    }
    /* proje değişti: dizinler artık o öğeleri göstermez */
    function aiVurguBitir(){aiVurguSondur();AIV.sm=[]}
    /* metin düzenlenirken liste yeniden çizilmez (odak kalsın): yalnız rozetler tazelenir */
    function metinRozetYenile(){
      if(!AI||!U.metinUl)return;
      var m=mt();
      Array.prototype.forEach.call(U.metinUl.querySelectorAll('.ed-metin-ust'),function(bas,i){
        var r=bas.querySelector('.eap-rozet,.eap-rozet-yok');if(r)bas.removeChild(r);
        if(m[i])bas.insertBefore(AI.rozet(m[i],'metin',i),bas.lastChild);
      });
    }
    /* Her değişiklikten sonra: çizelge + paneller + oynatıcı + kirli durum. kalsin: o an sürüklenen paneli yeniden kurma
       ('secili' kırpma, 'metin' metin düzenleme) */
    function degisti(odakla,kalsin){
      var js=S.proje.json;S.secler=null;
      if(!aiYaziyor)aiVurguBitir();
      if(S.sec>=js.klipler.length)S.sec=js.klipler.length-1;
      if(U.tNot){delete U.tNot.dataset.hata;U.tNot.hidden=true}
      cizelgeCiz(odakla);if(kalsin!=='secili')seciliCiz();if(kalsin!=='metin')metinlerCiz();
      if(P)P.yukle(js.klipler,js.oran,kipAl(js),js.metinler,E2?E2.ek():null);
      zamanCiz();kirliKur();disaDurum();aracCiz(true);bolGizle();
      // E6a: silmeden sonra gelen her değişiklik (yeni adım, geri al, yinele) "Klip silindi. Geri al" satırını kapatır; satırdaki
      // Geri al böylece hep silmenin kendisini geri alır (klipSil satırı degisti'den SONRA açar)
      silGizle();
      if(AI&&!aiYaziyor){aiKalsin=kalsin;try{AI.guncelle()}finally{aiKalsin=undefined}if(kalsin==='metin')metinRozetYenile()}
      aiUrlIsit();
    }

    /* ---- çizelge ---- */
    /* f10 (E1r): AI Video'dan "Editörde düzenle" ile gelen klip sahne etiketini (x.etiket, sunucu olduğu gibi saklar) taşır; çizelgede ve seçili klipte gösterilir */
    function klipEtiket(x){return x&&typeof x.etiket==='string'?x.etiket.replace(/\s+/g,' ').trim().slice(0,80):''}
    function cizelgeCiz(odakla){
      ekleCiz();
      if(U.iz){var kz=kl();U.bos.hidden=kz.length>0;U.iz.ciz({klipler:kz,metinler:mt(),secili:secIndeksler(),aktif:S.sec,t:P?P.t():0,odakla:!!odakla});
        aiVurguUygula();if(odakla&&!(S.sec>=0&&S.sec<kz.length))ekleOdak();return}
      var ol=U.ol,k=kl();temizle(ol);U.bos.hidden=k.length>0;
      k.forEach(function(x,i){
        var li=el('li','ed-klip'+(i===S.sec?' ed-klip--secili':''));li.draggable=true;
        li.style.setProperty('--ed-g',String(Math.max(C.klipSure(x),SB.MIN_SURE)));
        var tur=x.tur==='gorsel'?'gorsel':'video',s=C.sureBicim(C.klipSure(x)),et=klipEtiket(x);
        var D6=kok.smcEditorDisa,uz=D6&&typeof D6.klipUyari==='function'?D6.klipUyari(x,C):null;
        var b=dugme('ed-klip-sec',null,{'aria-pressed':i===S.sec?'true':'false','aria-label':T('klip',{n:i+1,tur:T(tur),s:s})+(et?' – '+et:'')+(uz?'. '+D6.metin(DIL,'klip_uzun_rozet',uz.p):'')});
        b.appendChild(ikon(tur));b.appendChild(el('span','ed-klip-n',String(i+1)));
        if(et){var be=el('span','ed-klip-e ck-kes',et);be.title=et;b.appendChild(be)}
        b.appendChild(el('span','ed-klip-s',s));
        // E6a ekleme anı uyarısı: dışa aktarma klip başına 180 sn sınırını aşan klipte rozet (ayrıntı araç çubuğu uyarı listesinde)
        if(uz)b.appendChild(el('span','ed6-rozet',D6.metin(DIL,'klip_uzun_rozet',uz.p),{'aria-hidden':'true'}));
        b.addEventListener('click',function(){secKur(i)});
        // E6a: odak çoğu zaman klip düğmesinde; Boşluk burada da oynat/durdur (tekTusDinle), düğmeyi etkinleştirmez
        b.setAttribute('data-ed6-bosluk','1');
        b.addEventListener('keyup',function(ev){if(ev.key===' '||ev.code==='Space')ev.preventDefault()});
        b.addEventListener('keydown',function(ev){
          var sol=ev.key==='ArrowLeft',sag=ev.key==='ArrowRight';
          if(ev.altKey&&(sol||sag)){ev.preventDefault();tasi(i,sol?i-1:i+1);return}
          if(ev.key==='Delete'||ev.key==='Backspace'){ev.preventDefault();klipSil(i);return}
          if(sol||sag||ev.key==='Home'||ev.key==='End'){
            var n=ev.key==='Home'?0:ev.key==='End'?k.length-1:(sol?i-1:i+1);
            if(n>=0&&n<k.length){ev.preventDefault();var bs=ol.querySelectorAll('.ed-klip-sec');if(bs[n])bs[n].focus()}
          }
        });
        li.addEventListener('dragstart',function(ev){surukle=i;li.classList.add('ed-klip--tasiniyor');
          try{ev.dataTransfer.effectAllowed='move';ev.dataTransfer.setData('text/plain',String(i))}catch(_){}});
        li.addEventListener('dragend',function(){surukle=-1;li.classList.remove('ed-klip--tasiniyor')});
        li.addEventListener('dragover',function(ev){if(surukle<0)return;ev.preventDefault();li.classList.add('ed-klip--hedef');
          try{ev.dataTransfer.dropEffect='move'}catch(_){}});
        li.addEventListener('dragleave',function(){li.classList.remove('ed-klip--hedef')});
        li.addEventListener('drop',function(ev){if(surukle<0)return;ev.preventDefault();var f=surukle;surukle=-1;tasi(f,i)});
        li.appendChild(b);
        if(AI){li.appendChild(AI.rozet(x,'klip',i));if(x.ai&&x.ai.gecis)li.appendChild(AI.rozet(x,'gecis',i))}
        ol.appendChild(li);
      });
      aiVurguUygula();
      if(odakla){var bs=ol.querySelectorAll('.ed-klip-sec');if(S.sec>=0&&bs[S.sec])bs[S.sec].focus();else ekleOdak()}
    }
    function secKur(i,coklu){
      var k=kl();if(i<0||i>=k.length)return;S.sec=i;S.secler=Array.isArray(coklu)&&coklu.length>1?coklu.slice():null;
      var bas=C.klipBaslangic(k,i),t=P?P.t():0;
      if(P&&(t<bas||t>=bas+C.klipSure(k[i])))P.git(bas);
      bolGizle();cizelgeCiz(true);seciliCiz();ed8Baglam('klip');
    }
    function tasi(from,to){
      var k=kl(),y=C.tasi(k,from,to);if(y===k)return;
      jsonKur({klipler:y});S.sec=to;degisti(true);duyur(T('tasindi',{n:to+1}));
    }
    function klipSil(i){
      var k=kl(),y=C.sil(k,i);if(y===k)return;
      jsonKur({klipler:y});S.sec=y.length?Math.min(i,y.length-1):-1;degisti(true);duyur(T('silindi'));silGoster();
    }
    /* E6b çoklu seçim (yalnız istemcide; S.secler null = yalnız S.sec). Sil hepsini TEK geri al adımıyla kaldırır */
    function secIndeksler(){
      var n=kl().length;
      if(S.secler&&S.secler.length>1){var s=S.secler.filter(function(i){return Number.isInteger(i)&&i>=0&&i<n});if(s.length>1)return s}
      return S.sec>=0&&S.sec<n?[S.sec]:[];
    }
    function silSecili(){
      var k=kl(),s=secIndeksler(),y=C.cokluSil(k,s);if(y===k)return;
      jsonKur({klipler:y});S.sec=y.length?Math.min(s[0],y.length-1):-1;degisti(true);duyur(T('cok_silindi',{n:k.length-y.length}));silGoster();
    }
    function secSil(){if(secIndeksler().length>1)silSecili();else if(S.sec>=0)klipSil(S.sec)}
    /* E6b iz kırpma: ilk hareket bir geri al adımı açar (jsonKur), aynı sürüklemenin sonraki hareketleri adım açmaz (devam) */
    function izKirp(i,d2,alan,devam){
      var kk=kl(),y=C.kirp(kk,i,d2);
      if(y!==kk){S.sec=i;if(devam){S.proje.json=kopya(S.proje.json,{klipler:y});silGizle()}else jsonKur({klipler:y},'kirp:'+i+':'+alan);degisti(false,'secili')}
      var son=kl()[i],bas=C.klipBaslangic(kl(),i);
      if(P&&son)P.git(alan==='bit'?Math.max(bas,bas+C.klipSure(son)-0.05):bas);
      return son;
    }
    function izSecenek(){
      return {C:C,dil:DIL,ikon:ikon,etiket:klipEtiket,duyur:duyur,
        kucukUrl:function(x){if(ORNEK||typeof V.blobUrl!=='function')return null;var id=C.varlikId(x&&x.kaynak);return id?V.blobUrl(id,true):null},
        uyari:function(x){var D6=kok.smcEditorDisa,uz=D6&&typeof D6.klipUyari==='function'?D6.klipUyari(x,C):null;return uz?D6.metin(DIL,'klip_uzun_rozet',uz.p):null},
        sec:function(dizi,i){secKur(i,dizi)},
        tasi:function(f,t){tasi(f,t)},
        sil:secSil,
        kirp:izKirp,
        kirpBitti:function(){seciliCiz();aracCiz(true)},
        git:function(t){if(P)P.git(t)}};
    }
    function projeIdler(){var r=[];kl().forEach(function(x){var id=C.varlikId(x&&x.kaynak);if(id&&r.indexOf(id)<0)r.push(id)});return r}
    /* UX adım 9 (E8): "Yeni video" penceresinde adı boş bırakılan projede ilk eklenen dosyanın adı proje adı olur (bir kez; kullanıcı
       ad kutusuna yazdıysa ya da proje boş değilse dokunulmaz). Ad kutusu ve sayfa başlığı güncellenir, kayıt (otomatik) adı da yazar. */
    function adOtoUygula(dosya){
      var p=S.proje;if(!p||!p.adOto)return;p.adOto=false;
      if(kl().length)return;   // inceleme: ilk klipler başka yoldan (ör. AI) geldiyse dolu projenin adı sonraki eklemede değişmez
      var y=LS?LS.dosyaAd(dosya):'';if(!y)return;
      p.ad=y;var i=d.getElementById('ed-ad');if(i)i.value=y;var h=d.getElementById('ed-proje-b');if(h)h.textContent=y;
      kirliKur();
    }
    function klipEkle(x){
      var k=kl(),y=C.ekle(k,x);
      if(y===k){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return false}
      jsonKur({klipler:y});S.sec=y.length-1;degisti(false);duyur(T('eklendi'));return true;
    }
    /* ---- f32 (Berkay 22.12) Klibi değiştir ---- */
    // hedef klip nesnesi + sırası + izi (kaynak/tür/kesim) ile tutulur: yükleme sürerken klip taşınırsa yeni yerinde değişir. inceleme: AI
    // panelinden geri al ya da Kaydet'in eşitlemesi klipleri JSON kopyasıyla yeni nesnelere çevirir; o zaman önce aynı sırada aynı iz,
    // yoksa listede tek eşleşen iz aranır. Hiçbiri yoksa (silindi, kesildi, kaynağı değişti) yerine konmaz, dosya Kütüphanede kalır
    var degBekle=null,degPasifKur=false;
    function degHedefAl(){var k=kl(),s=secIndeksler();return s.length===1&&k[s[0]]?{x:k[s[0]],i:s[0],iz:degIz(k[s[0]])}:null}
    function degNeden(){var s=secIndeksler();return s.length===1?'':T(s.length>1?'degistir_tek':'degistir_neden')}
    function degistirUygula(h,yeni,hevc){
      var k=kl(),i=h?degBul(k,h):-1;
      if(i<0){a.bildir(T('degistir_kayip'),'uyari');return false}
      var y=klipDegistir(k,i,yeni);if(y===k)return false;
      jsonKur({klipler:y});S.sec=i;degisti(false);duyur(T('degistirildi',{n:i+1}));
      eklemeUyar([y[i]],hevc);return true;
    }
    // pasif "Klibi değiştir"e tıklama/dokunma sessiz kalmaz (dokunmatikte title görünmez): neden kabukta duyurulur. Kit aria-disabled
    // tıklamasını document yakalamada durdurur; bu yüzden pencere yakalamada (bolPasifDinle gibi, sayfa başına bir dinleyici)
    function degPasifDinle(){
      if(degPasifKur)return;degPasifKur=true;
      kok.addEventListener('click',function(ev){
        var b=ev.target&&ev.target.closest?ev.target.closest('#ed-degistir'):null;
        if(!b||b!==U.degB||b.getAttribute('aria-disabled')!=='true')return;
        var m=degNeden();if(m)a.bildir(m,'bilgi');
      },true);
    }
    /* boş proje ↔ klip var: önizleme yükleme alanı, oynat satırı ve ekle grubu; Klibi değiştir'in etkinliği (cizelgeCiz her çizimde) */
    function ekleCiz(){
      if(!U.bosO)return;
      var bos=!kl().length;
      if(U.bosO.hidden===bos){U.bosO.hidden=!bos;U.tk.classList.toggle('ed-tuval-k--bos',bos);U.oy.hidden=bos;U.ekle.hidden=bos}
      if(!bos)U.bosO.classList.remove('ed-oniz-bos--surukle');
      var m=degNeden(),b=U.degB;
      if(m&&b.getAttribute('aria-expanded')==='true'&&b.getAttribute('aria-disabled')!=='true')b.click();   // seçim gidince açık panel kapanır
      pasif(b,!!m);
      if(m){if(b.title!==m)b.title=m}else if(b.hasAttribute('title'))b.removeAttribute('title');
      if(U.degN.textContent!==m)U.degN.textContent=m;
      bosYukCiz();
    }
    /* inceleme (390): boş projede yükleme sürerken önizleme alanı durumu söyler ("N dosya yükleniyor…" + İlerlemeyi gör); başlık ve
       notlar o sırada gizli, seçim düğmeleri kalır (yeni dosya eklenebilir). Sayılan: bitmemiş (Kaldır'a dönmemiş) yükleme satırları */
    function bosYukCiz(){
      if(!U.bosO||!U.bosY)return;
      var n=!U.bosO.hidden&&U.yer?U.yer.querySelectorAll('.ed6-yer-s:not(.ed6-yer-s--son)').length:0;
      var m=n?T(n===1?'bos_yuk_1':'bos_yuk',{n:n}):'';
      U.bosO.classList.toggle('ed-oniz-bos--yuk',n>0);U.bosY.hidden=!n;U.bosYB.hidden=!n;
      if(U.bosY.textContent!==m)U.bosY.textContent=m;
    }
    /* odak dönüşü: boş projede ekleme düğmeleri gizli → önizlemedeki birincil; pc=true ise bilgisayar düğmesi */
    function ekleOdak(pc){var b=!kl().length&&U.bosPc?U.bosPc:(pc?U.pcB:U.kutB);if(b&&b.focus)b.focus()}
    function bol(){
      var k=kl(),t=P?P.t():0,y=C.bol(k,t);
      if(y===k){bolUyar();return}
      var z=C.zamanKlip(k,t);jsonKur({klipler:y});S.sec=z?z.index+1:S.sec;degisti(true);duyur(T('bolundu'));
    }

    /* ---- E6a araç çubuğu: Geri al / Yinele / Böl / Sil (AI paneli olsun olmasın), klip sayacı, ekleme anı uyarıları ---- */
    // pasif Böl'e tıklama: S tuşuyla aynı görünür bildirim. Kit (bilesenler.js) aria-disabled tıklamasını document
    // yakalama aşamasında durdurur; bu yüzden neden window yakalama aşamasında verilir (sayfa başına bir dinleyici)
    var bolPasifKur=false;
    function bolPasifDinle(){
      if(bolPasifKur)return;bolPasifKur=true;
      kok.addEventListener('click',function(ev){
        var b=ev.target&&ev.target.closest?ev.target.closest('[data-ed6="bol"]'):null;
        if(!b||!U.arac||b!==U.arac.b||b.getAttribute('aria-disabled')!=='true'||!kl().length)return;
        bolUyar();
      },true);
    }
    /* E8: "Bu konumda bölünemez" artık sayfa başındaki kendiliğinden kapanmayan afiş değil; araç çubuğunun hemen altında not.
       Sonraki işlemde (başarılı değişiklik, geri al/yinele, seçim değişimi, Böl yeniden mümkün olunca) kalkar. YOL E6: not yüzer
       (.ed6-yuzen, akışı itmez); açık "Klip silindi" satırını kapatır (aynı yerde ikisi üst üste binmez) */
    function bolUyar(){
      var A=U.arac;if(!A){a.bildir(T('bolunemez'),'uyari');return}
      silGizle();A.bn.textContent=T('bolunemez');A.bn.hidden=false;duyur(T('bolunemez'));
      // inceleme (bulgu 4): telefonda not alt çubuğun üstünde sabit (position:fixed) ve kaydırılan içeriği örter; orada silme satırı gibi
      // 8 sn sonra kalkar (fare üstünde / odak içindeyken beklemez). Masaüstünde akış dışında yüzer, sonraki işlemde kalkar (E8 A5)
      var sabit=false;try{sabit=kok.getComputedStyle(A.bn).position==='fixed'}catch(_){}
      if(sabit)bolZamanla();
    }
    function bolZamanla(){
      if(bolZ)clearTimeout(bolZ);
      bolZ=setTimeout(function(){
        bolZ=0;var A=U.arac;if(!A||A.bn.hidden)return;
        var ust=false;try{ust=A.bn.matches(':hover')}catch(_){}
        if(ust||A.bn.contains(d.activeElement)){bolZamanla();return}
        bolGizle();
      },8000);
    }
    function bolGizle(){var A=U.arac;if(A&&!A.bn.hidden){A.bn.hidden=true;A.bn.textContent=''}if(bolZ){clearTimeout(bolZ);bolZ=0}}
    function aracKur(){
      bolPasifDinle();
      var k=el('div','ed6-arac-k');
      var bar=el('div','ed6-arac',null,{role:'toolbar','aria-label':T('arac'),'aria-controls':'ed-cizelge'});
      var dg=[];
      function ab(ad,mk,kis,f){
        var b=dugme('btn btn-cizgi btn-kucuk ed6-arac-b',null,{'aria-label':T(mk),'aria-keyshortcuts':kis,'data-ed6':ad});
        b.appendChild(ikon(ad));b.appendChild(el('span','ed6-arac-m',T(mk)));
        b.addEventListener('click',function(){if(b.getAttribute('aria-disabled')!=='true')f()});
        b.tabIndex=dg.length?-1:0;dg.push(b);bar.appendChild(b);return b;
      }
      var gB=ab('geri','geri_al','Meta+Z Control+Z',geriAlE);
      var yB=ab('yinele','yinele','Meta+Shift+Z Control+Shift+Z Control+Y',yineleE);
      var bB=ab('bol','bol_kisa','S',bol);
      var sB=ab('sil','sil_kisa','Delete',secSil);
      // YOL E6: mıknatıs durumu araç çubuğunda (yalnız görsel iz yüklüyse görünür: mıknatıs editor-iz.js kırpmasında; davranış değişmez)
      var mk=el('span','ince ed6-miknatis',T('miknatis'),{title:T('miknatis_aciklama')});mk.hidden=true;bar.appendChild(mk);
      // araç çubuğu deseni: tek sekme durağı, oklarla dolaşma
      bar.addEventListener('keydown',function(ev){
        var i=dg.indexOf(ev.target);if(i<0)return;
        var n=ev.key==='ArrowRight'?i+1:ev.key==='ArrowLeft'?i-1:ev.key==='Home'?0:ev.key==='End'?dg.length-1:null;
        if(n===null)return;ev.preventDefault();n=(n+dg.length)%dg.length;
        dg.forEach(function(b,j){b.tabIndex=j===n?0:-1});dg[n].focus();
      });
      var bilgi=el('div','ed6-arac-bilgi');
      // YOL E6: "{n}/{m} klip"; sınır fareyle title'da, ekran okuyucuda aynı span içindeki .sr metinde (aria-label genel span'de geçersiz).
      // İnceleme (bulgu 1): yüzen not sayacın sağından başlar (editor-e6.css --ed6-sayac-yer); not açıkken yalnız kısayol ipucu gizlenir
      var sayac=el('span','ed6-sayac',null,{id:'ed6-sayac'}),sayacN=el('span','ed6-sayac-n'),sayacS=el('span','sr');
      sayac.appendChild(sayacN);sayac.appendChild(sayacS);
      var bolIp=el('span','sr',T('bol_ipucu'),{id:'ed6-bol-ipucu'});
      bilgi.appendChild(sayac);bilgi.appendChild(bolIp);
      bilgi.appendChild(el('span','ince ed6-kisayol',T('kisayol_ipucu')));
      /* E6c-ek-4: 180 sn üstü ya da süresi bilinmeyen WebM ön uyarısı (eklerken; dışa aktarma bitmeden): tek satır, Kapat ile kapanır.
         Görünür not mevcut .ed6-uyari/.ed6-bol-not deseni. Duyuru ayrı canlı bölgeden değil, "eklendi" duyurusuyla birleşik tek
         ckDuyur çağrısıyla (iki polite bölge aynı anda güncellenmez; DOM'da kalıcı gizli kopya yok) */
      var uy=el('ul','ed6-uyari');uy.hidden=true;
      var bn=el('p','ed6-uyari ed6-bol-not ed6-yuzen',null,{id:'ed6-bol-not'});bn.hidden=true;
      var wn=el('p','ed6-uyari ed6-bol-not ed6-webm-not',null,{id:'ed6-webm-not'});wn.hidden=true;
      var wm=el('span','ed6-sil-m',null,{id:'ed6-webm-m'});
      var wk=dugme('btn btn-metin btn-kucuk ed6-webm-kapat',T('uyari_kapat'),{'aria-describedby':'ed6-webm-m'});
      wk.addEventListener('click',webmKapat);
      wn.appendChild(wm);wn.appendChild(d.createTextNode(' '));wn.appendChild(wk);
      var silS=el('div','ed6-sil ed6-yuzen');silS.hidden=true;
      var silM=el('span','ed6-sil-m',T('sil_geri'));
      var silG=dugme('btn btn-metin btn-kucuk ed6-sil-geri',T('geri_al'));
      silG.addEventListener('click',function(){geriAlE();silGizle()});
      silS.appendChild(silM);silS.appendChild(silG);
      // YOL E6: bölme notu ve silme satırı araç çubuğunun hemen altında yüzer (.ed6-yuzen-yer sıfır yükseklik; akışı itmez,
      // okuma sırasında araç çubuğunun ardından gelir); telefonda alt çubuğun hemen üstünde (editor-e6.css)
      var yz=el('div','ed6-yuzen-yer');yz.appendChild(bn);yz.appendChild(silS);
      k.appendChild(bar);k.appendChild(yz);k.appendChild(bilgi);k.appendChild(wn);k.appendChild(uy);
      return {k:k,g:gB,y:yB,b:bB,s:sB,mk:mk,sayac:sayac,sayacN:sayacN,sayacS:sayacS,uy:uy,bn:bn,wn:wn,wm:wm,sil:silS,ozet:''};
    }
    /* tek not: yeni ekleme metni değiştirir (ikinci satır açılmaz); her eklemede "eklendi" ile birlikte bir kez duyurulur. Liste
       yeniden çizilir: not görünürken aynı metinli WebM satırı listede yok (klipUyariSatir) */
    function webmGoster(m){
      var A=U.arac;if(!A||!m)return false;
      A.wm.textContent=m;A.wn.hidden=false;duyur(duyuruBirlestir(sonDuyuru,m));aracCiz(true);return true;
    }
    /* odak nottaysa çizelgeye (iz/seçili klip) ya da Geri al'a taşınır (aracOdak) */
    function webmGizle(){
      var A=U.arac;if(!A||A.wn.hidden)return;
      var odak=A.wn.contains(d.activeElement);A.wn.hidden=true;A.wm.textContent='';if(odak)aracOdak();
    }
    /* Kapat: not kapanır, uyarı klip listesindeki "N. klip: …" satırına (ve klip rozetine) iner — dışa aktarma uyarısı kaybolmaz */
    function webmKapat(){webmGizle();aracCiz(true)}
    function pasif(b,p){var v=p?'true':null;if(b.getAttribute('aria-disabled')!==v){if(v)b.setAttribute('aria-disabled',v);else b.removeAttribute('aria-disabled')}}
    function aracCiz(tam){
      var A=U.arac;if(!A||!S.proje)return;
      var k=kl(),g=geriDurum(),t=P?P.t():0,bolOk=k.length>0&&C.bol(k,t)!==k;
      pasif(A.g,!g.geri);pasif(A.y,!g.yinele);pasif(A.s,!(S.sec>=0&&S.sec<k.length));pasif(A.b,!bolOk);if(bolOk)bolGizle();
      var db=bolOk?null:'ed6-bol-ipucu';if(A.b.getAttribute('aria-describedby')!==db){if(db)A.b.setAttribute('aria-describedby',db);else A.b.removeAttribute('aria-describedby')}
      if(!tam)return;
      var D=kok.smcEditorDisa,m=D&&D.SINIR?D.SINIR.KLIP_MAX:40,sa=sinirAsim(k.length,m);
      var sm=T('sayac_sinir',{m:m});A.sayacN.textContent=T('sayac',{n:k.length,m:m});A.sayacS.textContent=', '+sm;A.sayac.title=sm;
      A.sayac.classList.toggle('ed6-sayac--asim',sa.asim);
      var satirlar=[],ku=klipUyariSatir(k,C,D,DIL,A.wn.hidden?'':A.wm.textContent);
      if(sa.asim)satirlar.push(T(sa.fazla===1?'sinir_asim_1':'sinir_asim',{n:k.length,m:m,f:sa.fazla}));
      ku.satirlar.forEach(function(s){satirlar.push(T('uzun_uyari',s))});
      if(!A.wn.hidden&&!ku.notKalir)webmGizle();   // E6c-ek-4: notun klibi çizelgeden çıktı (silindi/geri alındı) → not kalkar (metin bayatlamaz)
      var oz=satirlar.join('\n');if(oz===A.ozet)return;A.ozet=oz;
      temizle(A.uy);satirlar.forEach(function(s){A.uy.appendChild(el('li',null,s))});A.uy.hidden=!satirlar.length;
    }
    /* "Klip silindi. Geri al" satırı: odak satırdayken gizlenirse odak seçili klibe (yoksa araç çubuğundaki Geri al'a) taşınır,
       sayfa başına düşmez. Zamanlayıcı satır odakta ya da fare üstündeyken kapatmaz, yeniden kurulur (WCAG 2.2.1 / 2.4.3) */
    function aracOdak(){
      if(U.iz&&U.iz.odakla())return;
      var b=U.ol&&U.ol.querySelector('.ed-klip--secili .ed-klip-sec');
      if(b)b.focus();else if(U.arac)U.arac.g.focus();
    }
    function silGizle(){
      if(silZ){clearTimeout(silZ);silZ=0}
      var A=U.arac;if(!A||A.sil.hidden)return;
      var odak=A.sil.contains(d.activeElement);A.sil.hidden=true;if(odak)aracOdak();
    }
    function silZamanla(){
      silZ=setTimeout(function(){
        silZ=0;var A=U.arac;if(!A||A.sil.hidden)return;
        var ust=false;try{ust=A.sil.matches(':hover')}catch(_){}
        if(ust||A.sil.contains(d.activeElement)){silZamanla();return}
        A.sil.hidden=true;
      },8000);
    }
    function silGoster(){
      if(!U.arac)return;silGizle();bolGizle();U.arac.sil.hidden=false;silZamanla();
    }
    /* S böl, Delete sil, Boşluk oynat/durdur: düzenleme kaplarında (belgede değil), yazı alanında değil; Boşluk düğmelerde değil
       (klip düğmeleri hariç, boslukHedefMi) */
    function tekTusDinle(ev){
      if(ev.defaultPrevented||!S.proje)return;
      var k=tekTus(ev);if(!k)return;
      var t=ev.target,AP=kok.smcEditorAIPanel;
      if(AP&&typeof AP.metinAlaniMi==='function'?AP.metinAlaniMi(t):metinAlaniYedek(t))return;
      if(k==='bol'){ev.preventDefault();bol();return}
      // Delete seçili klibi siler (araç çubuğundaki Sil'in aria-keyshortcuts="Delete" sözü her düzenleme kabında tutulur);
      // Backspace yalnız çizelge bölümünde (ayar düğmelerinde kazara silme olmasın)
      if(k==='sil'){if(ev.key==='Backspace'&&ev.currentTarget!==U.cb)return;if(S.sec>=0&&S.sec<kl().length){ev.preventDefault();if(secIndeksler().length>1)silSecili();else klipSil(S.sec)}return}
      if(!boslukHedefMi(t)||!P||!kl().length)return;
      ev.preventDefault();if(P.oynuyorMu())P.durdur();else P.oynat();
    }

    /* ---- seçili klip paneli (kırpma tutamakları + eylemler) ---- */
    function aralik(id,etiket,min,max,deger,degis){
      var k=el('div','ed-aralik');
      var lb=el('label','ed-etiket',etiket,{'for':id});
      var c=el('span','ed-aralik-d',C.sureBicim(deger),{'aria-hidden':'true'});
      var r=el('input','ed-aralik-i',null,{id:id,type:'range',min:String(min),max:String(max),step:'0.1'});
      r.value=String(deger);r.setAttribute('aria-valuetext',C.sureBicim(deger));
      r.addEventListener('input',function(){var v=degis(Number(r.value));r.value=String(v);r.setAttribute('aria-valuetext',C.sureBicim(v));c.textContent=C.sureBicim(v)});
      var bs=el('div','ed-aralik-bas');bs.appendChild(lb);bs.appendChild(c);
      k.appendChild(bs);k.appendChild(r);return k;
    }
    function seciliCiz(){
      var ic=U.secili;temizle(ic);var k=kl(),i=S.sec,x=k[i];
      if(!x){ic.appendChild(el('p','ince',T('secili_yok')));return}
      var tur=x.tur==='gorsel'?'gorsel':'video';
      var et=klipEtiket(x);ic.appendChild(el('p','ed-secili-ad',T('klip',{n:i+1,tur:T(tur),s:C.sureBicim(C.klipSure(x))})+(et?' – '+et:'')));
      function kirp(d2,an){
        var kk=kl(),y=C.kirp(kk,S.sec,d2);if(y!==kk){jsonKur({klipler:y},'kirp:'+S.sec+':'+an);degisti(false,'secili')}
        var son=kl()[S.sec],bas=C.klipBaslangic(kl(),S.sec);
        if(P)P.git(an==='bit'?Math.max(bas,bas+C.klipSure(son)-0.05):bas);
        var ad=ic.querySelector('.ed-secili-ad');if(ad)ad.textContent=T('klip',{n:S.sec+1,tur:T(tur),s:C.sureBicim(C.klipSure(son))});
        return son;
      }
      var tut=el('div','ed-tutamak');
      if(tur==='video'){
        var ust=typeof x.sure==='number'&&x.sure>0?x.sure:x.bit;
        tut.appendChild(aralik('ed-bas',T('baslangic'),0,ust,x.bas,function(v){return kirp({bas:v},'bas').bas}));
        tut.appendChild(aralik('ed-bit',T('bitis'),0,ust,x.bit,function(v){return kirp({bit:v},'bit').bit}));
      }else{
        tut.appendChild(aralik('ed-sure',T('sure'),SB.MIN_SURE,SB.GORSEL_MAX,C.klipSure(x),function(v){var s=kirp({bit:v},'bit');return C.klipSure(s)}));
      }
      if(U.iz){
        // E6b: izde tutamaklar asıl kırpma yolu; sayı/aralık girişleri "Kesin değer" açılır bölümüne taşınır. AI rozetleri
        // (düğme; liste kutusu seçeneğinin içine konamaz) seçili klip panelinde durur
        var cs=secIndeksler();if(cs.length>1)ic.appendChild(el('p','ince ed-cok-secili',T('cok_secili',{n:cs.length})));
        if(AI){var rz=el('div','ed-secili-rozet');rz.appendChild(AI.rozet(x,'klip',i));if(x.ai&&x.ai.gecis)rz.appendChild(AI.rozet(x,'gecis',i));ic.appendChild(rz)}
        var ks=el('details','ed-kesin');if(S.kesinAcik)ks.open=true;
        ks.appendChild(el('summary','ed-kesin-b',T('kesin_deger')));ks.appendChild(tut);
        ks.addEventListener('toggle',function(){S.kesinAcik=ks.open});ic.appendChild(ks);
      }else ic.appendChild(tut);
      var e=el('div','ed-secili-eylem');
      var bolB=dugme('btn btn-cizgi btn-kucuk',T('bol'));
      // E6b çoklu seçim: Sil hepsini kaldırdığı için düğme sayıyı söyler; Sola/Sağa yalnız tek klibi taşır, çoklu seçimde pasif
      var cokN=secIndeksler().length;
      var solB=dugme('btn btn-cizgi btn-kucuk',T('sola'));solB.disabled=i===0||cokN>1;
      var sagB=dugme('btn btn-cizgi btn-kucuk',T('saga'));sagB.disabled=i>=k.length-1||cokN>1;
      var silB=dugme('btn btn-tehlike btn-kucuk',cokN>1?T('klip_sil_n',{n:cokN}):T('klip_sil'));
      bolB.addEventListener('click',bol);
      solB.addEventListener('click',function(){tasi(S.sec,S.sec-1)});
      sagB.addEventListener('click',function(){tasi(S.sec,S.sec+1)});
      silB.addEventListener('click',secSil);
      e.appendChild(bolB);e.appendChild(solB);e.appendChild(sagB);e.appendChild(silB);ic.appendChild(e);
      if(E2)ic.appendChild(E2.klipAyar(i));
    }

    /* ---- metin katmanı ---- */
    function metinKur(y,kalsin){
      aiAdim(kalsin==='metin'?'metin':null);
      var j=kopya(S.proje.json,{metinler:y});
      if(!y.length)delete j.metinler; // boş katman kayıtlı belgeyle aynı kalsın (kirli sayılmasın)
      S.proje.json=j;degisti(false,kalsin);
    }
    function metinEkleTik(){
      var m=mt();
      if(m.length>=SB.METIN_MAX){a.bildir(T('metin_max',{n:SB.METIN_MAX}),'uyari');return}
      var top=C.toplamSure(kl()),t=P?P.t():0;if(!(t<top))t=0;
      var y=C.metinEkle(m,C.metinYap(t,T('metin_varsayilan'),'alt',SB.METIN_SURE));
      if(y===m){a.bildir(T('metin_gecersiz'),'hata');return}
      metinKur(y);duyur(T('metin_eklendi'));
      var g=d.getElementById('ed-metin-'+(y.length-1)+'-m');if(g){g.focus();if(g.select)g.select()}
    }
    function metinSilTik(i){
      var m=mt(),y=C.metinSil(m,i);if(y===m)return;
      metinKur(y);duyur(T('metin_silindi'));
      var g=d.getElementById('ed-metin-'+Math.min(i,y.length-1)+'-m')||U.metinEkle;if(g)g.focus();
    }
    function metinlerCiz(){
      var ul=U.metinUl;if(!ul)return;
      kilavuz(false); // inceleme (E7): segment yeniden çizilince focusout/pointerleave her tarayıcıda gelmez; kılavuz takılı kalmasın
      temizle(ul);
      var m=mt(),top=Math.max(C.toplamSure(kl()),SB.MIN_SURE);U.metinBos.hidden=m.length>0;
      m.forEach(function(x,i){
        var on='ed-metin-'+i,li=el('li','ed-metin-oge',null,{role:'group','aria-labelledby':on+'-b'});
        var bas=el('div','ed-metin-ust');
        bas.appendChild(el('h3','ed-metin-b',T('metin_oge',{n:i+1}),{id:on+'-b'}));
        var silB=dugme('btn btn-metin btn-kucuk',T('metin_sil'),{'aria-label':T('metin_sil_ad',{n:i+1})});
        silB.addEventListener('click',function(){metinSilTik(i)});
        if(AI)bas.appendChild(AI.rozet(x,'metin',i));
        bas.appendChild(silB);li.appendChild(bas);
        var ak=el('div','alan-k ed-metin-alan');
        // f43: kart başlığı "Metin 1" zaten adlandırıyor; "Metin" etiketi yalnız ekran okuyucuya (çift başlık yok)
        ak.appendChild(el('label','etiket sr',T('metin_alan'),{'for':on+'-m'}));
        var gi=el('input','kutu',null,{id:on+'-m',type:'text',maxlength:String(SB.METIN_UZ),autocomplete:'off'});gi.value=x.metin;
        gi.addEventListener('change',function(){
          var a0=mt(),y=C.metinGuncelle(a0,i,{metin:gi.value});
          if(y!==a0){metinKur(y,'metin');gi.value=mt()[i].metin;return}
          if(gi.value.trim()!==a0[i].metin){a.bildir(T('metin_gecersiz'),'uyari');gi.value=a0[i].metin}
        });
        ak.appendChild(gi);li.appendChild(ak);
        var kS=seg(on+'-k',T('metin_konum'),SB.KONUM.map(function(k){return [k,T(k)]}),x.konum,function(v){
          var a0=mt(),y=C.metinGuncelle(a0,i,{konum:v});if(y!==a0)metinKur(y,'metin')});
        li.appendChild(kS);kilavuzBagla(kS.lastChild);
        var tut=el('div','ed-tutamak');
        function zaman(ek){
          var a0=mt(),y=C.metinGuncelle(a0,i,ek);if(y!==a0)metinKur(y,'metin');
          var s=mt()[i];if(P)P.git(Math.min(s.bas,Math.max(0,top-0.05)));return s;
        }
        tut.appendChild(aralik(on+'-bas',T('baslangic'),0,top,Math.min(x.bas,top),function(v){return zaman({bas:v}).bas}));
        tut.appendChild(aralik(on+'-sure',T('sure'),SB.MIN_SURE,Math.max(top,SB.METIN_SURE),x.sure,function(v){return zaman({sure:v}).sure}));
        li.appendChild(tut);ul.appendChild(li);
        if(kok.ck&&typeof kok.ck.baslat==='function')kok.ck.baslat(li);
      });
      aiVurguUygula();
    }

    /* f43 (UX adım 7): güvenli alan kılavuzu. Yalnız 9:16 projede, klip varken ve Konum segmenti etkileşimdeyken görünür: klavye odağı
       içindeyken (:focus-visible), fare üstündeyken (çıkınca kapanır, tıklayınca kalan odak tutmaz), dokunmada 2,5 sn (odaktan bağımsız
       kapanır: Android dokunuşta odak verir, iOS vermez — iki platform aynı). Konum/boyut tuvalin kutusundan CSS değişkeniyle. */
    function kilavuz(ac){
      var k=U.kil,tv=U.tuval,tk=U.tk;if(!k)return;
      ac=!!ac&&!!S.proje&&S.proje.json.oran==='9:16'&&kl().length>0;
      if(ac&&tv&&tk&&typeof tv.getBoundingClientRect==='function'){
        var a=tv.getBoundingClientRect(),b=tk.getBoundingClientRect(),kx=tk.clientLeft||0,ky=tk.clientTop||0;
        if(!(a.width>0&&a.height>0))ac=false;
        else{
          var px=function(v){return (Math.round(v*100)/100)+'px'};
          k.style.setProperty('--ed-gx',px(a.left-b.left-kx));k.style.setProperty('--ed-gy',px(a.top-b.top-ky));
          k.style.setProperty('--ed-gw',px(a.width));k.style.setProperty('--ed-gh',px(a.height));
        }
      }
      k.hidden=!ac;
    }
    function kilavuzBagla(g){
      if(!g||typeof g.addEventListener!=='function')return;
      if(S.proje&&S.proje.json.oran==='9:16')g.setAttribute('aria-describedby','ed-metin-kilavuz-i');
      var zam=0;
      function klavye(x){try{return !!(x&&typeof x.matches==='function'&&x.matches(':focus-visible'))}catch(_){return false}}
      function icte(){var x=d.activeElement;return !!(x&&typeof g.contains==='function'&&g.contains(x)&&klavye(x))}
      function kapat(){if(zam){clearTimeout(zam);zam=0}kilavuz(false)}
      g.addEventListener('focusin',function(ev){if(klavye(ev&&ev.target))kilavuz(true)});
      g.addEventListener('focusout',function(ev){var r=ev&&ev.relatedTarget;if(!r||typeof g.contains!=='function'||!g.contains(r))kapat()});
      g.addEventListener('pointerenter',function(ev){if(ev&&ev.pointerType==='mouse')kilavuz(true)});
      g.addEventListener('pointerleave',function(ev){if(ev&&ev.pointerType==='mouse'&&!icte())kapat()});
      g.addEventListener('pointerdown',function(ev){
        if(!ev||ev.pointerType==='mouse')return;
        kilavuz(true);if(zam)clearTimeout(zam);
        zam=setTimeout(function(){zam=0;kilavuz(false)},2500);
      });
    }

    /* ---- MP4 dışa aktarma (editor-disa.js) ---- */
    function disaMetin(k,p){var D=kok.smcEditorDisa;return D?D.metin(DIL,k,p):''}
    function disaDurum(){if(!disaB)return;disaB.disabled=!S.proje||!kl().length||!!DS;
      /* UX adım 1 (E1): açık projede klip yokken kapalı düğme nedenini boş alandaki yazılı satırdan okur */
      if(S.proje&&!kl().length&&!DS&&d.getElementById('ed-disa-neden'))disaB.setAttribute('aria-describedby','ed-disa-neden');else disaB.removeAttribute('aria-describedby')}
    function disaIptal(){if(DS){var ds=DS;DS=null;try{ds.ac.abort()}catch(_){}}}
    /* E5: eski sonuç (Blob + yayın kartı) yeni dışa aktarmada, projeden çıkışta, başka projede ve pagehide'da bırakılır */
    function sonBirak(){if(SON){var x=SON;SON=null;x.birak()}}
    if(typeof kok.addEventListener==='function')kok.addEventListener('pagehide',sonBirak);
    function disaBitir(ds,m,tur,kod){
      if(ds.bitti)return;ds.bitti=true;if(DS===ds)DS=null;
      var ayni=S.proje===ds.proje&&U.disa===ds.panel;
      if(ayni){
        U.disaDurum.textContent=m;U.disaIptal.hidden=true;
        if(tur==='ok')U.disaP.value=100;
      }
      /* UX adım 2 (E2, I53/I54): önizlemede "Klip hazırlanıyor…" katmanı dışa aktarma bitince kalmaz (oynatıcı hata notu dışında);
         pencere sonucu gösteriyorsa hata/iptal metni kabuk bandına ayrıca yazılmaz (aynı sonuç iki kez görünmez) */
      /* inceleme: katman koşulsuz gizlenmez; oynatıcı duruyorsa aynı ana yeniden konumlanır ve 'bekle' olayı gerçek durumu yeniden yazar
         (kare hazırsa gizli kalır, gerçekten bekliyorsa yeniden görünür) */
      if(ayni&&U.tNot&&!U.tNot.dataset.hata){U.tNot.hidden=true;if(P&&!P.oynuyorMu())P.git(P.t())}
      var dpS=DP&&typeof DP.durum==='function'?DP.durum():'',dpGos=tur!=='ok'&&(dpS==='aktariliyor'||dpS==='onay');
      disaDurum();if(!dpGos)a.bildir(m,tur);
      if(DP)DP.bitti(tur,m,kod);
      if(ayni&&disaB&&!disaB.disabled)disaB.focus();
    }
    function disaBaslat(o){
      var p=S.proje;if(!p)return;
      if(DS){a.bildir(T('disa_suruyor'),'bilgi');return}
      if(ORNEK){a.bildir(T('disa_ornek'),'bilgi');return}
      var D=kok.smcEditorDisa,K=kok.SmcVideoKodla;
      if(!D||!K||typeof kok.AbortController!=='function'){a.bildir(T('genel'),'hata');return}
      var js=o&&o.oran?Object.assign({},p.json,{oran:o.oran}):p.json,kisa=o&&o.kisa?o.kisa:undefined;
      var s=D.sinirDenetle(js,C,kisa);
      if(s){a.bildir(D.uyariMetin(s.kod,s.p,DIL),'uyari');return}
      if(P&&P.oynuyorMu())P.durdur();
      sonBirak();
      var ds={ac:new kok.AbortController(),proje:p,panel:U.disa,asama:'',bitti:false};DS=ds;disaDurum();
      temizle(U.disaUyari);U.disa.hidden=false;U.disaP.value=0;U.disaP.setAttribute('aria-valuetext','0%');
      U.disaDurum.textContent=D.metin(DIL,'denetim');U.disaIptal.hidden=false;U.disaIptal.disabled=false;U.disaIptal.focus();
      function canli(){return DS===ds&&U.disa===ds.panel}
      /* AudioContext bu tıklamada (jest içinde) kurulur ve sürdürülür; Safari'de await zinciri sonrası kurulan bağlam askıda kalır.
         aktar her durumda kapatır. */
      var bg=typeof D.baglamKur==='function'?D.baglamKur(kok):null;
      D.aktar({json:js,kisa:kisa,ad:p.ad||T('adsiz'),kip:kipAl(js),sinyal:ds.ac.signal,C:C,O:O,V:V,Kodla:K,belge:d,g:kok,baglam:bg,E2:E2?E2.disa():null,
        ilerleme:function(r,asama){
          if(!canli())return;var y=Math.round(r*100),m=D.metin(DIL,asama,{p:y});
          U.disaP.value=y;U.disaP.setAttribute('aria-valuetext',m);
          if(asama!==ds.asama){ds.asama=asama;U.disaDurum.textContent=m;if(!DP)duyur(m)}
          else if(asama==='kodlama'||asama==='kayit')U.disaDurum.textContent=m;
          if(DP)DP.ilerle(y,asama,m);
        },
        uyari:function(k){if(!canli())return;var m=D.metin(DIL,k);U.disaUyari.appendChild(el('li',null,m));duyur(m)}
      }).then(function(r){
        if(ds.ac.signal.aborted){disaBitir(ds,D.metin(DIL,'iptal_edildi'),'bilgi');return}
        var ayni=S.proje===ds.proje&&U.disa===ds.panel;
        if(ayni)SON=sonucKur({belge:d,kap:U.disa,r:r,dil:DIL,baslik:p.ad||T('adsiz'),a:a,V:V,D:D,URLs:kok.URL,istek:a.istek,oran:js.oran,
          Y:function(){return kok.SmcYayin},hak:function(){return kok.smcHak}});
        disaBitir(ds,T('hazir_sonuc',{ad:r.ad}),'ok');
        /* E4-ek: pencere bitti'deyse odağı pencere verir (altlıktaki birincil Yayınla); İndir'e çekilmez */
        if(ayni&&SON&&!(DP&&DP.durum()==='bitti'))SON.odak.focus();
      },function(e){
        disaBitir(ds,D.hataMetin(e,DIL),e&&e.kod==='iptal'?'bilgi':'hata',disaHataKod(e));
      });
      return true;
    }
    if(disaB)disaB.addEventListener('click',function(){if(DP)DP.ac();else disaBaslat()});

    /* ---- kaydet / 409 ---- */
    /* E10: o {kip, bitti(r, j)} (editor-kayit.js). kip 'elle' (varsayılan; Kaydet düğmesi, ⌘S): eskisi gibi meşgul + bildirim;
       'oto' (otomatik kayıt): düğme meşgul olmaz, bildirim yok, ad kutusuna yazılmaz (yazarken imleç kaymaz), 409'da odak çekilmez;
       'sessiz' (Kaydet ve çık, Yeniden dene): düğmeyi ve hatayı çağıran gösterir. Her yol bitti'yi bir kez çağırır:
       r = kayitYorum sonucu | {durum:'yerel', metin} (yerel doğrulama) | 'mesgul' | 'ornek' | 'eski' (proje değişti). */
    function kaydet(b,o){
      var kip=o&&o.kip||'elle',oto=kip==='oto',sessiz=kip!=='elle';
      function son(r,j){if(o&&typeof o.bitti==='function')o.bitti(r,j);return r}
      function yerel(m){if(!sessiz)a.bildir(m,'hata');return son({durum:'yerel',metin:m})}
      if(!sessiz&&a.bosMu(b))return son({durum:'mesgul'});
      if(ORNEK){a.bildir(T('ornek'),'bilgi');return son({durum:'ornek'})}
      var p=S.proje;if(!p)return son({durum:'eski'});
      var ad=C.adDogrula(U.ad?U.ad.value:p.ad);
      if(ad===null){if(!sessiz&&U.ad)U.ad.focus();return yerel(T('ad_gecersiz'))}
      p.ad=ad;if(U.ad&&!oto)U.ad.value=ad;
      // E3/E4: PUT'tan hemen önce elle değişen AI öğeleri kilitlenir (yerel yazım; değiştiyse görünüm de tazelenir)
      if(AI){var kj=AI.kaydetOncesi(p.json);if(kj!==p.json)aiYaz(p,kj,{neden:'elle'})}
      var h=C.dogrula(p.json);
      if(h)return yerel(h.hata==='boyut'?T('boyut_asim'):T('dogrula'));
      if(C.metinlerDogrula(p.json.metinler))return yerel(T('metin_kayit'));
      var e2h=E2?E2.dogrula():'';if(e2h)return yerel(e2h);
      var bd=C.boyutDurum(p.json),gonderilen=C.serilestir(p.json),govde=kayitGovde(p);
      /* UX adım 2 (E2, O4): Kaydet düğmesinin genişliği E1 turunda sabitlendi (meşgul simgesi iç boşlukta); süren fiil yanındaki sabit ölçülü
         kayıt durum alanına yazılır, iş bitince kirliKur gerçek durumu geri koyar */
      /* inceleme: "Kaydediliyor…" yalnız kayıt durum alanından (aria-live) okunur; kabuk duyurusu boş geçilir (tek canlı bölge, E1 kararı) */
      var bitir=sessiz?function(){}:a.mesgul(b,'');
      if(U.kayitDurum)U.kayitDurum.textContent=T('kaydediliyor');
      /* hata2: yanıtı kaybolan PUT sunucuda işlenmiş olabilir; gövdesi projede (p.kayip) saklanır. Sonraki 409 tam o sürümün bir üstünü
         gösteriyorsa GET ile bakılır: içerik ve ad bizimkiyse sürüm benimsenir, sonra değişiklik varsa güncel hâl yeni sürümle gönderilir.
         Emin olunamayan her durumda (içerik farklı, GET okunamadı, ikinci 409) çakışma bandı çıkar; başkasının değişikliği ezilmez. */
      var KK=kok.smcEditorKayit;
      a.istek('/app/editor/'+p.id,'PUT',govde).then(function(j){
        if(S.proje!==p){bitir();return son({durum:'eski'})}
        var y=kayitYorum(j,DIL);
        if(KK&&KK.kayipMi(j,y))p.kayip=KK.kayipEkle(p.kayip,p.kayitliAd,govde,gonderilen);
        if(y.durum!=='cakisma'||!KK||!KK.kayipAday(p.kayip,y.surum)){isle(j,y);return}
        a.istek('/app/editor/'+p.id,'GET').then(function(g){
          if(S.proje!==p){bitir();return son({durum:'eski'})}
          var gy=kayitYorum(g,DIL),k=gy.durum==='ok'?KK.kayipBul(p.kayip,g.proje):null;p.kayip=null;
          if(!k){isle(j,y);return}
          p.surum=gy.surum;p.kayitli=k.kayitli;p.kayitliAd=k.ad;if(g.proje.updated_at)p.updated_at=g.proje.updated_at;
          if(kirliMi()){bitir();kaydet(b,o);return}
          gonderilen=k.kayitli;isle(g,gy);
        });
      });
      /* hata4: başarısız kaydın sayfa bandı (#not) durumu düzelince kapanır. Yalnız bu projenin yazdığı bant: araya başka mesaj girdiyse
         ona dokunulmaz. Odak banttaysa hedefe geçer (kapanınca sayfa başına düşmez) */
      function notTut(yaz){var n=d.getElementById('not'),e=n&&n.lastElementChild;yaz();p.kayitNot=n&&n.lastElementChild!==e?n.lastElementChild:null}
      function notKapat(hedef){
        var n=d.getElementById('not'),e=p.kayitNot;p.kayitNot=null;
        if(n&&e&&e.parentNode===n){
          var odak=n.contains(d.activeElement);a.bildir('');
          if(odak&&hedef)hedef.focus();
        }
      }
      function isle(j,y){
        bitir();
        if(y.durum!=='ok')kirliKur();
        if(y.durum==='ok'){
          p.kayip=null;p.surum=y.surum;p.kayitli=gonderilen;p.kayitliAd=govde.ad!=null?govde.ad:p.kayitliAd;
          if(j.proje.updated_at)p.updated_at=j.proje.updated_at;
          S.kayitSaat=saatYaz();   // UX adım 1 (E1): başarı kabuk bandına değil durum alanına ("Kaydedildi · 14:05")
          var kdEl=U.kayitDurum,kdOnce=kdEl?kdEl.textContent:'';
          S.kaydedildi=true;kirliKur();
          /* inceleme: aynı dakikada ikinci kayıtta metin değişmez, aria-live duyurmaz; kısa boşaltıp yeniden yazılır (kutu sabit ölçülü, kayma yok) */
          if(kdEl&&kdEl.textContent===kdOnce&&kdOnce){kdEl.textContent='';setTimeout(function(){if(kdEl.isConnected&&U.kayitDurum===kdEl)kirliKur()},120)}
          if(AI)AI.kaydedildi();
          notKapat(U.kaydetB);
          // E10 inceleme: otomatik turda boyut uyarısı proje başına bir kez (her kayıtta bant açılmaz; elle kayıtta eskisi gibi her sefer)
          if(bd.uyari&&(!oto||boyutOto!==p)){if(oto)boyutOto=p;a.bildir(T('boyut_uyari',{b:bd.bayt,m:bd.max}),'uyari')}
          son(y,j);return;
        }
        son(y,j);   // E10: 409'da editor-kayit bandı doldurur ve Kaydet'i kilitler (band aşağıda görünür olur)
        if(y.durum==='cakisma'){if(U.cakisma){U.cakisma.hidden=false;var yb=U.cakisma.querySelector('button');if(yb&&!oto)yb.focus();notKapat(yb)}return}
        if(sessiz)return;
        if(y.durum==='genel'){notTut(function(){a.genelHata(j)});return}
        notTut(function(){a.bildir(y.metin,'hata')});
      }
    }
    /* E10: güvenli kayıt bağlantısı (editor-kayit.js kur; modül yoksa null → yalnız elle Kaydet). Kopya: AI kilitleri kaydetteki gibi
       önce uygulanır, ad geçersizse "Adsız proje"; başarıda kopya onaysız açılır (değişiklikler kopyada). */
    function kayitKur(p,kaydetB,cak,yenidenB){
      var KK=kok.smcEditorKayit;if(!(KK&&typeof KK.kur==='function'))return null;
      return KK.kur({belge:d,kok:kok,dil:DIL,oto:!ORNEK,projeId:p.id,kaydetB:kaydetB,kayitDurum:U.kayitDurum,cakisma:cak,yenidenB:yenidenB,
        terkDlg:terkDlg,terkKaydet:d.getElementById('ed-terk-kaydet'),adMax:SB.AD_MAX,kirliMi:kirliMi,
        imza:function(){return S.proje===p?C.serilestir(p.json)+'\n'+p.ad:''},
        engel:function(){return DS?'disa':(yukSay>0?'yukleme':'')},
        kaydet:function(kip,b,bitti){kaydet(b,{kip:kip,bitti:bitti})},yenile:kirliKur,
        kopyaVeri:function(){if(S.proje!==p)return null;if(AI){var kj=AI.kaydetOncesi(p.json);if(kj!==p.json)aiYaz(p,kj,{neden:'elle'})}
          return {ad:C.adDogrula(U.ad?U.ad.value:p.ad)||T('adsiz'),json:p.json}},
        ac:function(id){projeAc(id,null,true)},cik:terkGec,kaydedildi:function(){S.kaydedildi=true;S.kayitSaat=saatYaz()},
        istek:a.istek,bosMu:a.bosMu,genelHata:a.genelHata,surenKur:function(b,m){return surenKur(a,b,m)},durumYaz:durumYaz,
        hataMetin:function(j){return hataMetin(j,DIL)},hataKod:hataKod,eylemsiz:eylemsizMetin,kodMetin:function(k){return T('kod',{k:k})}});
    }
    var terkDlg=d.getElementById('dlg-ed-terk'),terkEvet=d.getElementById('ed-terk-evet'),terkMetin=d.getElementById('ed-terk-metin'),
      terkEylem=null,terkVazgec=null,terkIlk={metin:terkMetin?terkMetin.textContent:'',evet:terkEvet?terkEvet.textContent:''};
    /* Kaydedilmemiş değişiklik onayı: tip 'cik' (Projelere dön; HTML metni) ya da 'yeniden' (409 Yeniden yükle / projeyi yeniden aç) */
    function terkSor(tip,b,eylem,vazgec){
      terkEylem=eylem;terkVazgec=vazgec||null;if(KY)KY.terkHazirla(tip);   // E10: "Kaydet ve çık" yalnız 'cik' onayında (çakışmada gizli)
      if(terkMetin)terkMetin.textContent=tip==='yeniden'?T('terk_yeniden'):terkIlk.metin;
      if(terkEvet)terkEvet.textContent=tip==='yeniden'?T('terk_yeniden_evet'):terkIlk.evet;
      a.dlgAc(terkDlg,b);
    }
    /* dlgKur kapanışta odağı tetikleyiciye döndürür; eylem o 'close' işlendikten sonra çalışır ki odak yeni görünüme geçsin */
    /* E10: ortak çıkış yolu — "Kaydetmeden çık" ve başarılı "Kaydet ve çık" (editor-kayit.js) */
    function terkGec(){
      var f=terkEylem;terkEylem=null;terkVazgec=null;if(!f||!terkDlg)return;
      terkDlg.addEventListener('close',function(){setTimeout(f,0)},{once:true});terkDlg.close();
    }
    if(terkEvet&&terkDlg)terkEvet.addEventListener('click',terkGec);
    if(terkDlg)terkDlg.addEventListener('close',function(){var v=terkVazgec;terkEylem=null;terkVazgec=null;if(v)v()});

    /* ---- kütüphaneden ekle (#dlg-ed-sec) ---- */
    var secDlg=d.getElementById('dlg-ed-sec'),secIz=d.getElementById('ed-sec-izgara'),secDurum=d.getElementById('ed-sec-durum'),
      secDaha=d.getElementById('ed-sec-daha'),secTur='video',secOnce=null,secSira=0,secIdler=[];
    /* E6a çoklu seçim: tıklama seçer/bırakır (sıra rozeti), çift tıklama ya da Enter o öğeyi seçimin sonuna katıp hepsini hemen ekler
       (seçim yoksa yalnız onu; önceden seçilenler düşmez); alt çubuk "N klip ekle" hepsini
       tek geri al adımıyla ekler. Seçim tür değişince, yeniden yüklemede ve kapanışta sıfırlanır. */
    var secSecim=[],secCubuk=null,secSayi=null,secCokB=null;
    if(secDlg){
      var dAlt=secDlg.querySelector('.dlg-alt');
      secCubuk=el('div','ed6-sec-cubuk');
      /* UX adım 1 (E1): alt bilgi tek satır — solda Kapat, sağda birincil "N öğeyi ekle" (pencere içi tek data-ck-birincil; panel.js
         pencereleri atlar). 0 seçimde birincil aria-disabled ve neden satırı (#ed6-sec-sayi) aria-describedby ile bağlı. */
      secSayi=el('p','ince ed6-sec-sayi',T('sec_neden'),{role:'status',id:'ed6-sec-sayi'});
      secCokB=dugme('btn btn-ana ed6-sec-cok',T('sec_yok'),{'aria-disabled':'true','data-ck-birincil':'','aria-describedby':'ed6-sec-sayi'});
      secCubuk.appendChild(el('p','ince ed6-sec-ipucu',T('sec_ipucu'),{id:'ed6-sec-ipucu'}));
      secCubuk.appendChild(secSayi);
      /* inceleme: seçim çubuğu ve alt bilgi tek yapışkan dipte (.ed-sec-dip); "N öğeyi ekle" uzun Kütüphanede de kaydırmadan görünür */
      var secDip=el('div','ed-sec-dip');
      if(dAlt&&dAlt.parentNode){dAlt.parentNode.insertBefore(secDip,dAlt);secDip.appendChild(secCubuk);secDip.appendChild(dAlt);dAlt.appendChild(secCokB)}
      secCokB.addEventListener('click',function(){if(secCokB.getAttribute('aria-disabled')==='true')return;secHepsiEkle()});
      /* yapışkan dibin altında kalan odaklı öğe (ızgara düğmesi, "Daha fazla göster") görünür alana kaydırılır (odak örtülmez) */
      secDlg.addEventListener('focusin',function(ev){var h=ev.target;
        if(!h||!secDip.isConnected||secDip.contains(h)||typeof h.getBoundingClientRect!=='function'||typeof h.scrollIntoView!=='function')return;
        if(h.getBoundingClientRect().bottom>secDip.getBoundingClientRect().top)h.scrollIntoView({block:'center'})});
    }
    function secCiz(){
      if(!secIz)return;
      Array.prototype.forEach.call(secIz.querySelectorAll('.ed-sec-b'),function(b){
        var i=-1;for(var j=0;j<secSecim.length;j++)if(secSecim[j].b===b)i=j;
        b.setAttribute('aria-pressed',i>=0?'true':'false');
        var r=b.querySelector('.ed6-sira');if(r)r.textContent=i>=0&&!secDeg?String(i+1):'';   // inceleme: değiştirmede tek seçim, sıra rozeti yok
      });
      var n=secSecim.length;
      var sm=secDeg?T(n?'degistir_secildi':'degistir_sec_neden'):(n?T('sec_secildi',{n:n}):T('sec_neden'));if(secSayi&&secSayi.textContent!==sm)secSayi.textContent=sm;
      if(secCokB){secCokB.textContent=secDeg?T(n?'degistir_uygula':'degistir_sec_yok'):(n?(n===1?T('sec_cok_1'):T('sec_cok',{n:n})):T('sec_yok'));if(n&&!(secST&&secST.okuyorMu()))secCokB.removeAttribute('aria-disabled');else secCokB.setAttribute('aria-disabled','true')}
    }
    function secSifirla(){secSecim=[];secCiz()}
    /* E6c-ek-3: süresiz Kütüphane videoları (sure null) eklenmeden önce imzalı URL'den süre okunur; okunursa öğe + düğme etiketi
       güncellenir ve kayıt sessizce onarılır (SO.onar). Akış sureTamamlaKur'da (Node testli): kilit secOturum jetonuna bağlı (yalnız
       pencere kapanışı ve baştan yükleme/tür değişimi artırır; "Daha fazla" okumayı kesmez), okuma sürerken durum satırı "Süre okunuyor
       (i/n)", ızgara aria-busy, "N klip ekle" kapalı; okuma sırasında seçime eklenen süresiz video da okunur. Okunamazsa devam yine
       çağrılır ve klipKur'un mevcut "süre bilinmiyor" iletisi çıkar. */
    var secOturum=0,secSonDurum='';
    function secSureEtiket(b,x){
      if(!b||typeof x.sure!=='number'||b.querySelector('.ed-sec-s'))return;
      var r=b.querySelector('.ed6-sira'),sp=el('span','ince ed-sec-s',C.sureBicim(x.sure));
      if(r)b.insertBefore(sp,r);else b.appendChild(sp);
    }
    function secDurumYaz(i,n){
      if(i==null){
        if(secIz)secIz.removeAttribute('aria-busy');
        if(secDurum&&secSonDurum&&secDurum.textContent===secSonDurum)secDurum.textContent='';
        secSonDurum='';secCiz();return;
      }
      secSonDurum=T('sure_okunuyor',{i:i,n:n});if(secDurum)secDurum.textContent=secSonDurum;
      if(secIz)secIz.setAttribute('aria-busy','true');secCiz();
    }
    var secST=sureTamamlaKur({
      al:function(x){return SO.al(x.id,x.boyut)},
      oku:kutuphaneSureOku,
      onar:function(x,sn){SO.onar(x.id,sn,x.boyut)},
      etiket:function(s){secSureEtiket(s.b,s.x)},
      oturum:function(){return secOturum},
      paralel:function(){var nv=kok.navigator;return sureParalel(nv&&nv.connection)},
      durum:secDurumYaz,
      mesgul:function(){if(secDurum&&secSonDurum)secDurum.textContent=secSonDurum}
    });
    function kutuphaneSureOku(id){
      if(ORNEK||typeof V.imza!=='function')return Promise.resolve(null);
      // imza hatası: geçici (ağ/5xx/401/408/429) → null (sonraki tamamlamada yeniden denenir); kalıcı (404/403…) → ret, sureTamamlaKur kaydı sayfa boyu okumaz
      return Promise.resolve().then(function(){return V.imza(id)}).then(function(r){var u=r&&r.url;return u?urlSureOku(u,{belge:d,disa:kok.smcEditorDisa,ms:YOKLA_MS}):null},function(e){if(geciciMi(e))return null;throw e});
    }
    function secHepsiEkle(){
      if(!S.proje||!secSecim.length)return;
      secST.tamamla(function(){return secSecim.slice()},secHepsiEkleSureli);
    }
    function secHepsiEkleSureli(){
      if(!S.proje||!secSecim.length)return;
      if(secDeg){
        var sx=secSecim[0].x,dk=klipKur(sx,sx.sure,sx.mime,sx.ad),dh=secDeg;
        if(!dk){if(secDurum)secDurum.textContent=T(webmMi(sx.mime,sx.ad)?'sure_yok_webm':'sure_yok');return}
        secDlg.close();degistirUygula(dh,dk,sx.tur==='video'&&!!hevcKarar({type:sx.mime,name:sx.ad},HVC,null));return;
      }
      var yeni=[],hevc=false,yok=0,yokW=false,ilkAd=null;
      secSecim.forEach(function(s){var k=klipKur(s.x,s.x.sure,s.x.mime,s.x.ad);if(!k){yok++;if(webmMi(s.x.mime,s.x.ad))yokW=true;return}yeni.push(k);if(ilkAd===null)ilkAd=s.x.ad;
        if(s.x.tur==='video'&&hevcKarar({type:s.x.mime,name:s.x.ad},HVC,null))hevc=true});
      if(!yeni.length){if(secDurum)secDurum.textContent=T(yok===1&&yokW?'sure_yok_webm':'sure_yok');return}
      var k=kl(),r=C.ekleCok(k,yeni,k.length);
      if(!r.eklenen){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return}
      secDlg.close();adOtoUygula(ilkAd);
      // inceleme: boş projede pencereyi açan düğme eklemeyle gizlenir; odak yeni klibe (kapanış odağı gizli düğmeden sayfa başlığına
      // düşmez; kabuğun close dinleyicisi odak sayfadaysa dokunmaz)
      jsonKur({klipler:r.klipler});S.sec=k.length;degisti(!k.length);
      duyur(r.eklenen>1?T('cok_eklendi',{n:r.eklenen}):T('eklendi'));
      if(r.atlanan)a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');else if(yok)a.bildir(T(yok===1&&yokW?'sure_yok_webm':'sure_yok'),'uyari');
      eklemeUyar(yeni.slice(0,r.eklenen),hevc);
    }
    /* f32: deg {x} verilirse pencere "Klibi değiştir" kipinde açılır: başlık ve ipucu değişir, tek seçim, birincil "Bununla değiştir";
       kapanınca ekleme kipine döner. Klip sınırı denetimi yalnız eklemede (değiştirmede klip sayısı aynı) */
    var secDeg=null,secBasEl=d.getElementById('ed-sec-b');
    function secKipYaz(){
      if(secBasEl)secBasEl.textContent=secDeg?T('degistir'):T('kutuphane');
      var ip=d.getElementById('ed6-sec-ipucu');if(ip)ip.textContent=secDeg?T('degistir_ipucu'):T('sec_ipucu');
      // inceleme: değiştirme kipinde "Bu türde dosya yok" bloğunun "Bilgisayarından yükle"si yeni klip eklemez, klibi değiştirir (editor-disa-pencere bosSec)
      if(secDlg){if(secDeg)secDlg.setAttribute('data-ed-degistir','');else secDlg.removeAttribute('data-ed-degistir')}
    }
    function secAc(b,deg){
      if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
      if(!secDlg||!secIz)return;
      if(!deg&&kl().length>=SB.KLIP_MAX){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return}
      secDeg=deg||null;secKipYaz();
      a.dlgAc(secDlg,b);secYukle(true);
    }
    function secYukle(bastan){
      var sira=++secSira;
      if(bastan){secOturum++;if(secIz)secIz.removeAttribute('aria-busy');temizle(secIz);secOnce=null;secIdler=[];secSifirla()}
      if(secDurum)secDurum.textContent=T('yukleniyor');if(secDaha)secDaha.hidden=true;if(DP)DP.bosSec(secDurum,false);
      var f={tur:secTur};if(!bastan&&secOnce)f.once=secOnce;
      V.liste(f).then(function(j){
        if(sira!==secSira)return;
        if(j._s!==200||!Array.isArray(j.varliklar)){if(secDurum)secDurum.textContent=V.hataMesaj(j,DIL);return}
        j.varliklar.filter(function(x){return x&&x.durum==='hazir'&&(x.tur==='video'||x.tur==='gorsel')}).forEach(ogeCiz);
        secOnce=j.sonraki||null;if(secDaha)secDaha.hidden=!secOnce;
        if(secDurum)secDurum.textContent=secIz.children.length?'':T('sec_bos');if(DP)DP.bosSec(secDurum,!secIz.children.length);
        // puanlama: boş seçicide tek eylem boş durum düğmesi kalsın (çoklu ekleme çubuğu gizli)
        if(secCubuk)secCubuk.hidden=!secIz.children.length;
        if(secCokB)secCokB.hidden=!secIz.children.length;   // UX adım 1 (E1): boş Kütüphanede alt bilgide yalnız Kapat
        if(typeof V.kucukBirakHaric==='function')V.kucukBirakHaric(secIdler.concat(projeIdler()));
      });
    }
    function ogeCiz(x){
      // önbellekte süre var ama sunucu satırı hâlâ NULL: onarım geçici hatayla kaldıysa yeniden dener (SO.onar gerekmiyorsa istek atmaz)
      if(x.tur==='video'&&x.sure==null){var so=SO.al(x.id,x.boyut);if(so!=null){x.sure=so;SO.onar(x.id,so,x.boyut)}}
      var ad=typeof x.ad==='string'&&x.ad?x.ad:'#'+x.id,li=el('li','ed-sec-oge');
      var b=dugme('ed-sec-b',null,{'aria-label':ad,'aria-pressed':'false','aria-describedby':'ed6-sec-ipucu'});
      var g=el('span','ed-sec-g');
      if(x.kucuk){var im=el('img','ed-sec-img',null,{alt:'',decoding:'async'});g.appendChild(im);secIdler.push(x.id);
        V.blobUrl(x.id,true).then(function(u){im.src=u},function(){g.removeChild(im);g.appendChild(ikon(x.tur))})}
      else g.appendChild(ikon(x.tur));
      b.appendChild(g);b.appendChild(el('span','ed-sec-ad',ad));
      if(x.tur==='video'&&typeof x.sure==='number')b.appendChild(el('span','ince ed-sec-s',C.sureBicim(x.sure)));
      b.appendChild(el('span','ed6-sira','',{'aria-hidden':'true'}));
      function tekEkle(){
        if(secDeg){secSecim=[{x:x,b:b}];secCiz();secHepsiEkle();return}   // f32: değiştirme kipinde çift tık / Enter bunu hemen koyar
        if(secSecim.length){
          var icinde=false;for(var j=0;j<secSecim.length;j++)if(secSecim[j].b===b)icinde=true;
          if(!icinde)secSecim.push({x:x,b:b});
          secHepsiEkle();return;
        }
        secST.tamamla(function(){return [{x:x,b:b}]},tekEkleSureli);
      }
      function tekEkleSureli(){
        if(!S.proje)return;
        var k=klipKur(x,x.sure,x.mime,x.ad);
        if(!k){if(secDurum)secDurum.textContent=T(webmMi(x.mime,x.ad)?'sure_yok_webm':'sure_yok');return}
        secDlg.close();
        adOtoUygula(x.ad);
        if(klipEkle(k)){eklemeUyar([k],x.tur==='video'&&!!hevcKarar({type:x.mime,name:x.ad},HVC,null))}
      }
      b.addEventListener('click',function(ev){
        if(ev.detail>1)return;
        var i=-1;for(var j=0;j<secSecim.length;j++)if(secSecim[j].b===b)i=j;
        if(i>=0)secSecim.splice(i,1);
        else if(secDeg)secSecim=[{x:x,b:b}];   // f32: değiştirme kipinde tek seçim (yenisi öncekinin yerine)
        else{
          if(kl().length+secSecim.length>=SB.KLIP_MAX){if(secDurum)secDurum.textContent=T('klip_max',{n:SB.KLIP_MAX});return}
          secSecim.push({x:x,b:b});
        }
        secCiz();
      });
      b.addEventListener('dblclick',function(ev){ev.preventDefault();tekEkle()});
      b.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&!ev.repeat){ev.preventDefault();tekEkle()}});
      li.appendChild(b);secIz.appendChild(li);
    }
    if(secDlg){
      Array.prototype.forEach.call(secDlg.querySelectorAll('[data-ed-tur]'),function(b){
        b.addEventListener('click',function(){
          var t=b.getAttribute('data-ed-tur');if(t===secTur)return;secTur=t;
          Array.prototype.forEach.call(secDlg.querySelectorAll('[data-ed-tur]'),function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
          secYukle(true);
        });
      });
      if(secDaha)secDaha.addEventListener('click',function(){secYukle(false)});
      secDlg.addEventListener('close',function(){secSira++;secOturum++;if(secDeg){secDeg=null;secKipYaz()}secSifirla();if(typeof V.kucukBirakHaric==='function')V.kucukBirakHaric(projeIdler())});
    }

    /* ---- bilgisayardan yükle (varlik.js yukle) ---- */
    function videoYokla(f){
      return new Promise(function(coz){
        var URLs=kok.URL,u='',v=d.createElement('video'),bitti2=false,z=0;
        function son(r){if(bitti2)return;bitti2=true;clearTimeout(z);try{v.removeAttribute('src');v.load()}catch(_){}
          if(u)try{URLs.revokeObjectURL(u)}catch(_){}coz(r)}
        try{u=URLs.createObjectURL(f)}catch(_){son({ok:null,sure:null});return}
        v.preload='metadata';v.muted=true;
        // E6c-ek: MediaRecorder WebM'lerinde duration Infinity/0 gelir → editor-disa sureOku sona seek ile gerçek süreyi okur
        function bitir(s){son({ok:v.videoWidth>0,sure:isFinite(s)&&s>0?Math.floor(s*10)/10:null})}
        v.addEventListener('loadedmetadata',function(){var s=v.duration,D=kok.smcEditorDisa;
          if((isFinite(s)&&s>0)||!D||typeof D.sureOku!=='function'){bitir(s);return}
          clearTimeout(z);D.sureOku(v,YOKLA_MS).then(bitir,function(){bitir(null)})});   // sureOku kendi süresinde hep çözülür
        v.addEventListener('error',function(){son({ok:false,sure:null})});
        z=setTimeout(function(){son({ok:null,sure:null})},YOKLA_MS);
        v.src=u;
      });
    }
    /* E6a: dosya başına yer tutucu satır (ad, durum, ilerleme, İptal → Kaldır). Başarılı satır kalkar; hata/iptal satırı Kaldır'a dek kalır */
    function yerSatir(ad){
      var li=el('li','ed6-yer-s'),m=el('span','ed6-yer-ad',ad),dm=el('span','ince ed6-yer-d',T('yer_bekliyor'));
      var pr=el('progress','ck-ilerleme ed6-yer-p',null,{max:'1','aria-label':T('yukleme',{ad:ad})});pr.hidden=true;
      var b=dugme('btn btn-metin btn-kucuk ed6-yer-iptal',T('iptal'),{'aria-label':T('iptal_ad',{ad:ad})});
      var r={iptal:false,bitti:false,basladi:false,li:li,b:b};
      function kaldirKip(){r.bitti=true;li.classList.add('ed6-yer-s--son');pr.hidden=true;b.textContent=T('kaldir');b.setAttribute('aria-label',T('kaldir_ad',{ad:ad}));bosYukCiz()}
      r.durum=function(m2){dm.textContent=m2};
      r.ilerle=function(o){pr.hidden=false;if(typeof o==='number')pr.value=o;else pr.removeAttribute('value')};
      r.hata=function(m2){li.classList.add('ed6-yer-s--hata');dm.textContent=m2;kaldirKip()};
      r.kaldir=function(){if(li.parentNode)li.parentNode.removeChild(li);if(U.yer&&U.yerK&&!U.yer.children.length)U.yerK.hidden=true;bosYukCiz()};
      b.addEventListener('click',function(){
        if(r.bitti){r.kaldir();ekleOdak(true);return}
        // E6b: süren yükleme r.dur() ile gerçekten durur (XHR abort + açılmış satır silinir). r.dur yoksa (yedek V.yukle) ya da dosya
        // PUT'u bittiyse durdurulamaz: sonuç yalnız projeye eklenmez, dosya Kütüphane'ye yine kaydedilebilir (metin bunu söyler)
        var durdu=typeof r.dur==='function'?r.dur():false;
        var im=T(durdu?'yer_durdu':(r.basladi?'yer_iptal_suruyor':'yer_iptal'));
        r.iptal=true;dm.textContent=im;kaldirKip();duyur(im+': '+ad);
      });
      li.appendChild(m);li.appendChild(dm);li.appendChild(pr);li.appendChild(b);
      if(U.yer){U.yer.appendChild(li);U.yerK.hidden=false}
      bosYukCiz();
      return r;
    }
    /* UX adım 2 (E2, I35): yükleme hatası özeti. Hatalı satırlardan biri görünür alandaysa yalnız ekran okuyucuya duyurulur (satır zaten
       yazıyor; bant + satır = çift hata olurdu). Hiçbiri görünmüyorsa ilk hatalı satır görünür alanın ortasına getirilir (sayfa başa değil,
       hatanın yanına gider; alt çubuğun altında kalmaz) ve özet kabuk bandına da yazılır (canlı bölge). Odak sayfada değilse (dosya seçici
       kapandı) kabuk bandı odaklayıp sayfayı başa kaydırmasın diye odak önce kaydırmadan o satırın Kaldır düğmesine alınır. */
    function hataOzet(m,satirlar){
      var g=gorunurSinir(d,kok.innerHeight),gor=satirlar.some(function(r){return r.li&&r.li.isConnected!==false&&typeof r.li.getBoundingClientRect==='function'&&gorunurMu(r.li.getBoundingClientRect(),g.alt,g.ust)});
      if(gor){duyur(m);return}
      var ilk=satirlar[0],ae=d.activeElement,ilkB=ilk&&ilk.b;
      if(ilk&&ilk.li&&ilk.li.isConnected!==false&&typeof ilk.li.scrollIntoView==='function')try{ilk.li.scrollIntoView({block:'center'})}catch(_){}
      if((!ae||ae===d.body||ae.isConnected===false)&&ilkB&&ilkB.isConnected!==false&&typeof ilkB.focus==='function')try{ilkB.focus({preventScroll:true})}catch(_){}
      a.bildir(m,'hata');
    }
    /* E6a çoklu ekleme: doğal ad sırasıyla, önce tür/boyut/kapasite ön denetimi, yüklemeler sırayla; sonunda TEK geri al adımıyla
       hepsi birlikte çizelgeye eklenir (C.ekleCok). Yükleme sürerken proje değişirse (yerParti) sonuç yazılmaz. */
    function dosyalarEkle(liste,konum,deg){
      var p=S.proje;if(!p||!liste||!liste.length)return Promise.resolve();
      if(ORNEK){a.bildir(T('ornek'),'bilgi');return Promise.resolve()}
      // f32 deg {x}: Klibi değiştir — tek dosya, aynı yükleme/doğrulama akışı; sonunda eklemek yerine klibin kaynağı değişir (klip sayısı aynı)
      if(deg)liste=liste.slice(0,1);
      var parti=yerParti,vmax=V.TUR_MAX&&V.TUR_MAX.video,bos=deg?1:SB.KLIP_MAX-kl().length,kuyruk=[],ilk=null,hataSay=0,hataliR=[];
      /* UX adım 2 (E2, I35): hata satırda bir kez yazılır (r.hata, ad satırın kendi adında; neden metni adı tekrarlamaz); toplu özet yalnız
         hatalı satırların hiçbiri görünür alanda değilse kabuk bandına gider (hataOzet) */
      function ilkYaz(m,r){hataSay++;if(!ilk)ilk=m;if(r)hataliR.push(r)}
      C.dogalSirala(liste,function(f){return f&&f.name}).forEach(function(f){
        var ad=(typeof V.adTemiz==='function'&&V.adTemiz(f.name))||f.name||'',t=V.turBul(f.type,f.name,false),r=yerSatir(ad),m=null;
        if(!t||(t.tur!=='video'&&t.tur!=='gorsel'))m=T('tur_yok');
        else if(t.tur==='video'&&buyukMu(f,vmax))m=T('video_buyuk',{mb:V.boyutYaz(f.size,DIL),max:V.boyutYaz(vmax,DIL)});
        else if(kuyruk.length>=bos)m=T('klip_max',{n:SB.KLIP_MAX});
        if(m){r.hata(m);ilkYaz(T('yer_hata',{ad:ad,neden:m}),r);return}
        kuyruk.push({f:f,t:t,r:r,ad:ad});
      });
      var yeni=[],adlar=[],hevc=false,sira=Promise.resolve();
      kuyruk.forEach(function(q){sira=sira.then(function(){
        if(parti!==yerParti||q.r.iptal)return;
        q.r.basladi=true;q.r.durum(T('yukleniyor'));   // UX adım 2 (E2, O5): ad satırda zaten yazılı; ilerleme etiketi adı taşır
        return dosyaHazirla(q).then(function(s){
          if(parti!==yerParti||q.r.iptal)return;
          if(s&&s.k){yeni.push(s.k);adlar.push(q.ad);if(s.hevc)hevc=true;q.r.kaldir();return}
          var m=s&&s.hata?s.hata:T('genel');q.r.hata(m);ilkYaz(T('yer_hata',{ad:q.ad,neden:m}),q.r);
        });
      })});
      // E10: yükleme sürerken otomatik kayıt bekler (yarım varlık kaydedilmez); parti bitince (başarı/hata/iptal) sayaç iner
      if(kuyruk.length){yukSay++;var yukBitti=function(){if(yukSay>0)yukSay--};sira.then(yukBitti,yukBitti)}
      return sira.then(function(){
        if(parti!==yerParti||S.proje!==p)return;
        if(ilk)hataOzet(hataSay>1?T('yer_hata_n',{n:hataSay}):ilk,hataliR);
        if(!yeni.length)return;
        if(deg){degistirUygula(deg,yeni[0],hevc);return}
        // E6b: dosya izde bir konuma bırakıldıysa o sıraya (yükleme sırasında klip silindiyse sona doğru kırpılır)
        var k=kl(),yer=Number.isInteger(konum)&&konum>=0?Math.min(konum,k.length):k.length,r=C.ekleCok(k,yeni,yer);
        if(!r.eklenen){a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');return}
        if(!k.length)adOtoUygula(adlar[0]);   // E8: ad boş bırakıldıysa ilk yüklenen dosyanın adı
        var ae=d.activeElement,bosOdak=!k.length&&!!U.bosO&&!!ae&&U.bosO.contains(ae);
        jsonKur({klipler:r.klipler});S.sec=yer;degisti(bosOdak);   // inceleme: boş alandaki düğme gizlendi; odak yeni klibe
        duyur(r.eklenen>1?T('cok_eklendi',{n:r.eklenen}):T('eklendi'));
        if(r.atlanan)a.bildir(T('klip_max',{n:SB.KLIP_MAX}),'uyari');
        eklemeUyar(yeni.slice(0,r.eklenen),hevc);
      });
    }
    /* E6c-ek: klip + kaynak biçimi. WebM videoda klibe bicim:'webm' yazılır (sunucu bilinmeyen klip alanını korur, kirp/bol kopyalar):
       WebM'de ses yalnız kullanılan bölümden çözülemediği için sınır kaynak süresine uygulanır (editor-disa klipUyari/sinirDenetle) */
    function webmMi(mime,ad){var D=kok.smcEditorDisa;return !!(D&&typeof D.bicimBul==='function'&&D.bicimBul(mime,ad)==='webm')}
    function klipKur(x,sure,mime,ad){
      var k=C.klipYap({id:x.id,tur:x.tur,sure:sure});
      if(k&&k.tur==='video'&&webmMi(mime,ad))k.bicim='webm';
      return k;
    }
    /* ekleme anı uyarıları: dışa aktarma klip başına 180 sn sınırı (editor-disa.js klipUyari) ve HEVC.
       E6c-ek-4: WebM (180 sn üstü ya da süresi bilinmiyor) araç çubuğu altındaki kapatılabilir nota (webmGoster); öbür klipler
       (MP4 vb.) eskisi gibi tek bildirim */
    function eklemeUyar(klipler,hevc){
      var D=kok.smcEditorDisa,r=eklemeUyariAyir(klipler,C,D),wv=!!(r.w&&webmGoster(D.metin(DIL,r.w.kod,r.w.p))),uz=wv?r.digeri:r.ilk;
      if(uz)a.bildir(D.metin(DIL,'klip_uzun',uz.p),'uyari');
      if(hevc)a.bildir(T('hevc_uyari'),'uyari');
    }
    /* tek dosya: yokla + yükle → {k: klip, hevc} | {hata: metin}; çizelgeye EKLEMEZ (toplu ekleme dosyalarEkle'de) */
    function dosyaHazirla(q){
      var f=q.f,t=q.t,yokla=t.tur==='video'?videoYokla(f):Promise.resolve({ok:true,sure:null});
      return yokla.then(function(r){
        var h=t.tur==='video'?hevcKarar({type:t.mime,name:f.name},HVC,r.ok):null;
        if(h&&h.engel)return {hata:T(h.kod)};
        var sy=T(t.tur==='video'&&webmMi(t.mime,f.name)?'sure_yok_webm':'sure_yok');
        if(t.tur==='video'&&!(r.sure>=SB.MIN_SURE))return {hata:sy};
        if(q.r.iptal)return null;
        var adimIlerle=function(asama,oran){q.r.ilerle(asama==='dosya'?oran:(asama==='bitti'||asama==='kucuk')?1:null)};
        var yi=yukleIptalli?yukleIptalli(f,adimIlerle,r.sure):null;
        if(yi)q.r.dur=yi.iptal;
        return (yi?yi.p:V.yukle(f,{},adimIlerle)).then(function(y){
          q.r.dur=null;
          if(y&&y.iptal)return null;
          if(!y||!y.ok){var hj=y&&y.hata?y.hata:{};if(genelMi(hj)){a.genelHata(hj);return {hata:T('genel')}}return {hata:V.hataMesaj(hj,DIL)}}
          /* E6c-ek-3: yedek yol (yukleKur yok → V.yukle) ekSure taşımaz; okunan süre yükleme bitince onarım isteğiyle kayda yazılır.
             varlik.js yukle'ye 'sure' seçeneği eklenmedi: o dosya Kütüphane dahil ~23 sayfada yüklü, değişirse hepsinde ?v artırmak gerekirdi.
             Ana yolda süre zaten POST /app/varlik'a gider; yalnız yerel önbelleğe yazılır. */
          yuklemeSure(SO,t.tur,y.id,!!yi,r.sure,f.size);
          var k=klipKur({id:y.id,tur:t.tur},r.sure,t.mime,f.name);
          if(!k)return {hata:sy};
          return {k:k,hevc:!!(h&&h.kod==='hevc_uyari')};
        });
      });
    }

    /* ---- E6a sayfa düzeyi dosya bırakma (H6): yalnız dosya sürüklenirken; video sayfanın herhangi bir yerine bırakılınca tarayıcı
       dosyayı açıp editörden çıkmaz. Projede: çizelgeye ekler; listede: yeni proje kurulur, dosyalar ona eklenir ---- */
    function bosGorunur(){
      if(typeof U.bosO.getBoundingClientRect!=='function')return true;
      var s=gorunurSinir(d,kok.innerHeight);return gorunurMu(U.bosO.getBoundingClientRect(),s.alt,s.ust);
    }
    function kaplamaGoster(g){
      // f32: boş projede vurgu önizlemedeki yükleme alanında (sayfayı örten kaplama yok); bırakma yine sayfa düzeyinde. inceleme: alan
      // görüş alanında değilse (390'da sayfa çizelgeye kaydırılmış) eski sayfa kaplaması gösterilir, ipucusuz sürükleme kalmaz
      if(U.bosO){var bo=!!g&&!U.bosO.hidden&&!!S.proje&&bosGorunur();U.bosO.classList.toggle('ed-oniz-bos--surukle',bo);if(bo){if(kaplamaEl)kaplamaEl.hidden=true;return}}
      if(g&&!kaplamaEl){
        kaplamaEl=el('div','ed6-kaplama',null,{'aria-hidden':'true'});
        var ic=el('div','ed6-kaplama-ic');ic.appendChild(ikon('yukle'));ic.appendChild(el('p','ed6-kaplama-m',''));kaplamaEl.appendChild(ic);
        d.body.appendChild(kaplamaEl);
      }
      if(!kaplamaEl)return;
      if(g)kaplamaEl.querySelector('.ed6-kaplama-m').textContent=S.proje?T('kaplama'):T('kaplama_liste');
      kaplamaEl.hidden=!g;
    }
    function editorGizli(){return !kokEl||kokEl.hidden}
    function dlgAcik(){return !!d.querySelector('dialog[open]')}
    function birakKapali(){return editorGizli()||dlgAcik()}
    /* E6b: dosya izin üstündeyken "Buraya eklenecek" çizgisi; bırakma sırası döner (izin dışında null = sona) */
    function izBirak(ev){
      if(!U.iz||!S.proje||birakKapali())return null;
      var ust=ev.target&&U.iz.k.contains(ev.target);
      U.iz.birakGoster(ust?ev.clientX:null);
      return ust?U.iz.birakSira(ev.clientX):null;
    }
    /* editör gizliyken (kilit/kapalı ekranı kendi mesajını gösterir) bırakma sessizce yok sayılır; pencere açıkken ya da önceki
       bırakma hâlâ proje kuruyorken görünür bildirim çıkar (dosya sessizce kaybolmaz) */
    function birak(dosyalar,konum){
      if(!dosyalar.length||editorGizli())return;
      if(dlgAcik()){a.bildir(T('birak_kapali'),'uyari');return}
      if(ORNEK){a.bildir(T('ornek'),'bilgi');return}
      if(S.proje){dosyalarEkle(dosyalar,konum);return}
      var yb=d.getElementById('ed-yeni');if(!yb)return;
      if(yeniKilit){a.bildir(T('yeni_neden'),'uyari');return}
      if(a.bosMu(yb)||bekleyen){a.bildir(T('birak_mesgul'),'uyari');return}
      bekleyen={dosyalar:dosyalar,id:null};yeniProje(yb,null);
    }
    if(typeof kok.addEventListener==='function'){
      kok.addEventListener('dragenter',function(ev){
        if(!dosyaSurukleMi(ev.dataTransfer))return;ev.preventDefault();
        surukleSay++;if(!birakKapali())kaplamaGoster(true);
      });
      kok.addEventListener('dragover',function(ev){
        if(!dosyaSurukleMi(ev.dataTransfer))return;ev.preventDefault();
        try{ev.dataTransfer.dropEffect=editorGizli()?'none':'copy'}catch(_){}
        izBirak(ev);
      });
      kok.addEventListener('dragleave',function(ev){
        if(!dosyaSurukleMi(ev.dataTransfer))return;
        surukleSay=Math.max(0,surukleSay-1);if(!surukleSay){kaplamaGoster(false);if(U.iz)U.iz.birakGoster(null)}
      });
      kok.addEventListener('drop',function(ev){
        if(!dosyaSurukleMi(ev.dataTransfer))return;ev.preventDefault();
        surukleSay=0;kaplamaGoster(false);
        var konum=izBirak(ev);if(U.iz)U.iz.birakGoster(null);
        birak(Array.prototype.slice.call(ev.dataTransfer.files||[]),konum);
      });
    }

    /* ---- başlangıç ---- */
    var id0=ORNEK?0:projeIdOku(kok.location&&kok.location.search);
    if(id0)projeAc(id0,null);else listeGoster();
  }
}

var E={M:M,sekmeOku:sekmeOku,sekmeYaz:sekmeYaz,ED8_SEKMELER:ED8_SEKMELER,metin:metin,aiIstekKur:aiIstekKur,e2Koru:e2Koru,anonOku:anonOku,krediKalan:krediKalan,krediYon:krediYon,oturumSar:oturumSar,jetonOku:jetonOku,apiTaban:apiTaban,AI_ZAMAN:AI_ZAMAN,E2_ALAN:E2_ALAN,bayrakKarar:bayrakKarar,kayitGovde:kayitGovde,hataMetin:hataMetin,kayitYorum:kayitYorum,silSonuc:silSonuc,hevcKarar:hevcKarar,
  tarihCoz:tarihCoz,projeIdOku:projeIdOku,yeniIstekOku:yeniIstekOku,yeniTemizle:yeniTemizle,projeJson:projeJson,kipAl:kipAl,HEVC_TIP:HEVC_TIP,basla:basla,
  YAYIN_PLATFORM:YAYIN_PLATFORM,YAYIN_MAX:YAYIN_MAX,yayinDenetle:yayinDenetle,mbYaz:mbYaz,kanalMetin:kanalMetin,videoMime:videoMime,kayitDosya:kayitDosya,
  kutuphaneSonuc:kutuphaneSonuc,sonucKur:sonucKur,bagliSuz:bagliSuz,sonucSure:sonucSure,sonucBoyut:sonucBoyut,sonucBilgi:sonucBilgi,sonucYol:sonucYol,SONUC_YOL:SONUC_YOL,
  BIRLESTIR_MS:BIRLESTIR_MS,YEREL_MAX:YEREL_MAX,adimBirlestir:adimBirlestir,yerelYigin:yerelYigin,yerelKaydet:yerelKaydet,yerelGeri:yerelGeri,
  yerelYinele:yerelYinele,dosyaSurukleMi:dosyaSurukleMi,buyukMu:buyukMu,klipDegistir:klipDegistir,DEGISIR_ALAN:DEGISIR_ALAN,degIz:degIz,degBul:degBul,tekTus:tekTus,sinirAsim:sinirAsim,
  kisayolYedek:kisayolYedek,metinAlaniYedek:metinAlaniYedek,boslukHedefMi:boslukHedefMi,
  yukleKur:yukleKur,yukleGovde:yukleGovde,yukleXhr:yukleXhr,
  SURE_ONAR_MIN:SURE_ONAR_MIN,SURE_ONAR_MAX:SURE_ONAR_MAX,SURE_DENEME:SURE_DENEME,webmOnUyari:webmOnUyari,webmNotEsler:webmNotEsler,klipUyariSatir:klipUyariSatir,eklemeUyariAyir:eklemeUyariAyir,duyuruBirlestir:duyuruBirlestir,SURE_BEKLE_MS:SURE_BEKLE_MS,SURE_PARALEL:SURE_PARALEL,sureParalel:sureParalel,hataKod:hataKod,disaHataKod:disaHataKod,eylemsizMetin:eylemsizMetin,durumKur:durumKur,surenKur:surenKur,gorunurMu:gorunurMu,gorunurSinir:gorunurSinir,ALT_CUBUK:ALT_CUBUK,listeHata:listeHata,sureGecerli:sureGecerli,geciciMi:geciciMi,basariMi:basariMi,sureOnarKur:sureOnarKur,sureTamamlaKur:sureTamamlaKur,
  urlSureOku:urlSureOku,yuklemeSure:yuklemeSure};
if(kok){kok.smcEditor=E;kok.smcEditorBasla=basla}
if(typeof module==='object'&&module.exports){module.exports=E}
})(typeof window!=='undefined'?window:null);
