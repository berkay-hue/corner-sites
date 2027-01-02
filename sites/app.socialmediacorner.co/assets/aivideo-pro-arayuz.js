/* F19-9 Viral Pro arayüzü (yalnız aivideo-vp-kapi.js yükler: /gen/quota aivideo_pro alanı = sunucu kapısı geçti).
   E2/E1r: AI Video › Viral Pro sekmesinin #avp-panel bölümüne kurulur (kart çerçevesi yok, kökün önüne eklenmez; sekme geçişi vp-kapi'de);
   aivideo.js'e ve standart/Yaratıcı/Viral akışına dokunmaz.
   E1r-ek (?v=p6): panel role=tabpanel ve onu denetleyen sekme (.av-serit [role=tab][aria-controls=avp-panel], id'li) varsa
   erişilebilir ad o sekmeden gelir (APG); şerit/sekme yoksa (eski düzen) yedek ad panelin kendi başlığıdır (#avp-baslik).
   Giriş: serbest istem (sohbet gibi), biçim (sunucunun listesi, plan #49 sırası; vpux26'dan beri açılır kart listesi), süre,
   maliyet/süre notu (4–8 dk; hak bilgisi sunucudan). Bekleme: tur n / en çok, adım, ≤ 90 sn'de bir insan mesajı, İptal.
   YOL §17 (?v=p8): bekleme aşama listesi (ol, aria-current="step"; çubuk yalnız ölçülebilir ilerlemede), İptal ck.onayla onayıyla;
   hata ck-durum--hata (+ ck-durum__kod, hak satırı yalnız sunucu verdiyse), günlük sınır ck-uyari--uyari + "AI Video'ya geç";
   inceleme (?v=p9): kişisel sınır (pro_gunluk) ile sistem kapasitesi (tavan) ayrı başlık/metin, sıfırlanma saati (sunucu gun() = UTC+3,
   00:00 TSİ), işin ortasında tavan → iş bu tarayıcıda saklı kalır + "Kaldığı yerden dene"; durum kutusunda duyurulan bölüm yalnız
   başlık+metin (düğmeler ve kod satırı dışarıda), odak kutu başlığına gider.
   durum(tur, metin, kod, eylem) bu dosyanın kendi kopyası (AI Video hattıyla dosya paylaşmaz).
   Son: kp1 önizleme (SmcAvSahne host), WebCodecs + AivideoMux ile MP4 (yoksa MediaRecorder webm), İndir + SmcYayin kartı.
   F19-11: beta etiketi sunucunun beta listesi VEYA SmcAvPro.bicimBilgi(id).beta (biçim üst verisi) ile konur (betaMi):
   burç ızgarası, ilk ne gördün, mum seç testi; worker eski beta listesini gönderse de etiket görünür.
   Viral Pro sonuç ekranı (YOL §18 D01–D03, ?v=p11): sabit sonuç kartı (section; açılır panel yok), nötr Hazır/Taslak rozeti (ck-rozet)
   + ad + süre; taslak nedeni (sunucu taslak_neden: tavan/tur/esik/denetim; yoksa genel metin) sade dille ck-uyari kutusunda.
   Tek birincil "İndir": ayrı hazırlama adımı yok; basınca değerli ck-ilerleme (%) ve video hazır olunca indirme kendiliğinden başlar.
   Geri bildirim kademeli: önce yalnız 1–5 yıldız; yıldız seçilince ≤ 500 karakter not + hızlı not çipleri + ücretsiz Gönder
   (/pro/geri → "Kaydedildi.", role=status). Revize (/pro/yonet {revize, not}) hak harcar: maliyet notu düğmeden önce, ck.onayla ile
   sorulur, Gönder'den görsel olarak ayrı. Puan, hedef, tur ve yedek çizim sahneleri yalnız Ayrıntılar'da (vpux212: yarıdan çoğuysa meta notu).
   YOL §16 (?v=p12) form: "Viral Pro" sekmede yazdığından formda başlık + rozet yalnız ekran okuyucuya (O5; odak açıklama satırına);
   süre + tur ck-yardim satırında, maliyet + günlük sınır ayrı satırda birincil düğmenin hemen üstünde (O11, .avp-maliyet 14 px,
   düğmenin aria-describedby'ı); hak 0'da üstteki sayacın LinkedIn ve blog hakkını saydığı aynı cümlede (O16); seçili biçim çipi nötr,
   beta nötr ck-rozet (O6/O7), seçilen biçime tek satır yardım; istem alanında n / 2000 sayacı (sınıra yaklaşınca bir kez duyurulur).
   §16 inceleme (?v=p13): iptal onayından sonra odak açıklama satırına (kit başlığa geri verirse bir tur sonra alınır; donus'ta
   açıklama satırı görünmeyen başlıktan önce); yardım satırını yalnız seçili radyo okur; sınırı dolduran yapıştırmada
   "Sınıra ulaştın." ve sayaç kalın.
   AX1 (?v=p14→p15): "Yeni Pro video" indirilmemiş sonucu onaysız silmez (ck.onayla), indirilmişte Geri al toast'u + ertelenmiş kayıt silme;
   geçici hatalarda (genel, llm_*, server, ag, imza) ücretsiz tekrar → kaldığı yerden → "Yeniden başlat" (son girdi, günlük sayı notu);
   forma dönüşte bildiri durum() kutusunda (eski .not yok), günlük sınırdan sonra başlat aria-disabled + gerekçe, tavandan sonra etkin.
   AX1 inceleme (?v=p15): Geri al ile dönen indirilmiş sonuç yine onaysız; ücretsiz tekrar/devam son girdiyi silmez; form bildirisi
   rolsüz (tek duyuru); Geri al AI Video sekmesindeyken önce Viral Pro'ya geçer; not metni düğmeyi adıyla söyler.
   AX5 (?v=p16, O5/O7): "Pro" rozeti hiçbir ekranda görünmez (sekme "Viral Pro" diyor); h2 tek durum cümlesi ve yalnız bekleme ekranında
   görünür (form, hata, sınır ve sonuçta ekran okuyucuda kalır, durumu kutu/kart söyler). Bekleme: adım başlığı kalktı; aşama listesinin
   altında tek durum satırı (avp-mesaj): o aşamanın insan mesajı ya da listede olmayan durum (kaldığı yerden, bekleniyor, son video);
   aşamanın kendi cümlesi listeyi tekrar etmez (yalnız duyurulur), aşama değişince önceki aşamanın mesajı kalmaz; tur etiketi
   yalnız tur > 0 iken "Tur 2 / 3", büyük harf yok. Sonuç kartı: tam genişlikte h3 ad, altında tek meta satırı (rozet · süre · kalite
   notu); taslak kutusu tek cümle + "Notunla geliştir" yanında, taslak nedeni Ayrıntılar'da; odak kart başlığında.
   AX5 inceleme (?v=p17): rozet öğesi ve metni tamamen kalktı; aşama değişince durum satırı boş kalmaz: o aşamada son gösterilen
   insan mesajı, yoksa sürücü MESAJ tablosunun ilki hemen yazılır (sürücünün 90 sn aralığı beklenmez, sürücü değişmez); sonuç
   duyurusu noktayla biter.
   AX7 (?v=p18, C05-3/C05-4): bekleme ekranı sonuç ekranının ızgarasında: önizlemenin yerinde 9:16 ck-iskelet (aria-hidden; geniş ekranda
   solda, dar ekranda yazıların altında), yazılar sağ sütunda. Durum satırının altında "1:42 geçti · genelde 4–8 dk" (tabular-nums,
   aria-hidden, her saniye, canlı bölgeye yazılmaz; ekran okuyucu sabit "Hazırlanması 4–8 dakika sürer." cümlesini okur), kapatma uyarısı
   ayrı satırda bilgi tonunda rolsüz ck-uyari. İş bitince document'a 'avp-hazir' olayı (sekme başlığını kapı yönetir).
   AX7 inceleme (?v=p19): kaldığı yerden süren işte süre satırı görünmez (başlangıç anı bilinmez); 8 dk aşılınca satır "bu sefer biraz
   uzun sürüyor" der; iskelet genişliği önizlemeyle eş, parıltı üç geçişle sınırlı, forced-colors'ta çerçeveli (aivideo-pro.css).
   AX9 (?v=p21, D06-1/D01-5/D03-2): hazırlanırken İndir dolgusunu korur, çubuğun üstünde görsel "%n", ikincil "İptal" (iptal bayrağı
   WebCodecs ve MediaRecorder döngüsünde), "Bu sekmeyi açık tut; arka planda duraklar." bilgi kutusu, süreç alanı görünür alana kayar;
   İndir'in yanında baştan "Paylaş veya planla" (indirmeden SmcYayin kartı, odak kart başlığında); puan kutusu AI Video'yla tek
   görünüm: "Bu video nasıl?", çerçevesiz 44 px yuvarlak yıldız (renk aynı), hızlı notlar aria-pressed seçim çipi (nota cümle olarak eklenir).
   AX11 (?v=p23, C03-4/C03-5/C03-7/C06-3/C06-4/C08-2): açıklama fayda cümlesi (15–60 sn = PRO_SURE_SN); istem örneği seçili biçimden
   (ornek_<biçim>, placeholder biçimle değişir) + "Örnekle doldur" (dolu alanda önce sorar); hak 0 cümlesi "AI Video hakkından düşmez."
   (sayaç göndermesi yok); hata kutusunda kit ikon dairesi, uyarı kutusunda .ck-uyari>.ck-ikon; kod satırı "Kod: VP-ARZ" (KOD eşlemi,
   ham iç kod yalnız data-kod'da).
   vpux21 (?v=p27): paylaşım kartı doğru girdiyle açılır: AI beyanı sabit true değil SmcAvPlatform.aiUretimMi({ sahneler }) (yardımcı
   yoksa güvenli taraf true); açıklama = SmcAvDisa.yayinMetni(proje.aciklama + #etiketler; açıklama boşsa başlık); kare 0.6 sn'den
   JPEG kapak (ağ yok); dışa aktarım SmcAvDisa.varsayilanKalite kuralıyla 1080×1920 (iOS/düşük bellek kuralında 720×1280);
   dosya adı başlıktan (ASCII, ≤ 40) + "-viral-pro.mp4"; kart sağ sütunda değil sonuç kartında ızgaranın altında tam genişlik satır.
   vpux21 inceleme (?v=p28): düşük bellekte kısa filmde de 720×1280 (plan: "iOS ve düşük bellekte 720"); kapak karesi 3 sn içinde
   gelmezse kart kapaksız açılır (hazırlık %100'de asılı kalmaz), süresi dolan/iptal edilen çizim JPEG'e kodlanmaz.
   vpux23 (?v=p29, inceleme p30; Y4/B2.1/B2.2): denetim taslağında (taslak_neden 'denetim') video kartı kurulmaz: uyarı tonunda durum kutusu
   "Video planı bu biçimin kurallarına uymadı" + ilk 2 ihlal insan diliyle (DENETIM_KOD tablosu; bilinmeyen kod genel cümle) + "Kod: VP-DNT";
   önizleme, İndir, Paylaş ve puan kutusu yok. Birincil "Ücretsiz yeniden dene" (deneme_hak 1) ya da "Biçimi değiştir" (forma döner, istem
   ve son biçim korunur, odak biçim seçiminde). Tur/eşik/tavan taslağında hak varsa kutuda ikincil "Ücretsiz yeniden dene" (indirilmemiş
   taslakta önce sorar). Denetim ekranı 'avp-hazir' olayı göndermez (hazır video yok).
   vpux26 (?v=p33; U2.2/U2.3/B1.4/B1.7/N1.1): biçim ve süre AI Video "Akış · Otomatik ›" gibi details.st-acilir satırları ("Biçim · Otomatik ›",
   "Süre · 30 sn ›"). Biçim listesi radyo kartları: "Otomatik (önerilen)" ilk ve varsayılan (bicim 'oto'), "Hazır biçimler" / "Deneme aşamasında"
   grupları (beta rozeti grup başlığında + seçiliyse özette), kartta ad + yardım + izinli süre. Biçimin izinli olmadığı süre aria-disabled + gerekçe;
   uymaz hâle gelen süre en yakına geçer (tek duyuru). Son biçim/süre forma dönüşte gelir, Yeni Pro video sıfırlar. "Biçimi değiştir" (N3.2)
   Otomatik'i seçer, biçim satırını açar, odak seçili kartta. Denetim kodu bicim_izinsiz insan diliyle.
   vpux28 (?v=p35, inceleme p36; G16/N2.1/N2.2/U3.1–U3.3): bekleme ekranında 9:16 iskeletin yerinde plan kartı (aynı yerde, sabit yükseklik: önce kartın
   iskeleti, yönetmen planı gelince 'is' olayıyla kart): h3 başlık, meta "biçim · n sahne · süre" (bu oturumda Otomatik'le başlatıldıysa
   "(otomatik seçildi)", beta biçimde nötr rozet), en çok 6 sahne satırı (+n), sahneler hazırlandıkça satır ✓ alır; tek duyuru "Plan hazır: …"
   (kaldığı yerden sürmede kart sessiz kurulur). "Planı değiştir" iptal onayının aynısıyla işi durdurur, forma döner: istem yerinde, planın
   biçimi seçili, bilgi kutusu "Önceki plan: {başlık} · {biçim}" (+ günlük sınır varsa mevcut "Yeniden başlatmak…" cümlesi; iade vaadi yok).
   Aşama listesi ≥861'de dikey (aivideo-pro.css), bitmiş aşama ✓; "Tur 2 / 3" ayrı satır değil, etkin Çizim/İnceleme satırının ekinde.
   Kapatma uyarısı tek satır ck-yardim; süre satırı 14 px --ink. Otomatik yardımı plan kartına göre ("plan hazır olunca görürsün").
   vpux211 (?v=p37; B2.4b): burç ızgarasının yeni denetim kodları (karakter_eksik, karakter_sahne_sayisi) DENETIM_KOD'da insan diliyle (TR/EN).
   Onarım turunun bekleme cümlesi sürücüde (ADIM/MESAJ 'onarim'); aşama listesi değişmez (Plan etkin kalır).
   vpux211 inceleme (?v=p38): dnt_cevap (İkili seç + İlk ne gördün; birkaç seçenek aynı sahnede açılabilir) ve dnt_karakter_eksik "bazı
   seçenekler" diliyle; "her/kendi" yanlış okunmaz.
   vpux27 (?v=p39, inceleme p40; U2.1/N1.3/N1.5/N3.3/N4.1/B1.1/B1.5/B1.6): açıklama ve etiket Otomatik'e göre ("Ne istediğini yaz; uygun viral kalıbı biz
   seçelim ya da sen seç…", "Nasıl bir video istiyorsun?"); "Örnekle doldur" yerine istemin altında "Dene:" çipleri (her biçimden bir örnek; hazır
   biçimde Otomatik kalır, deneme biçiminin çipi o biçimi seçer; kullanıcı metni varken gizli); yerel niyet süzgeci (SmcAvPro.niyetIpucu, 400 ms): Otomatik'te "Önerimiz: …" yardım satırı,
   çelişen ya da deneme aşamasındaki öneride nötr kutu + "Sohbet’e geç", biçim dışı istekte "AI Video’da aç" (300 karakter, kısaltırsa söyler) +
   "Yine de Viral Pro ile yap"; sonuç meta satırında biçim ("(otomatik)" yalnız bu oturumda biliniyorsa). Örnekler sunucu kuralına uyar (İkili seç
   1–6 arası fincan, İlk ne gördün kuş/ağaç/yüz); y_test cevap videosunun ayrıca başlatıldığını söyler. Biçim adları (§4-K1/K2) aynı.
   vpux210 (?v=p45; GX3.1–GX3.5/U6.1/U6.2/Y8): "Bu video nasıl?" düğmesiz otomatik kayıt (yıldız/çip 700 ms, not 1,5 sn ya da odak çıkınca;
   her istekte puan + not birlikte; ikisi boşsa istek yok; tek "Kaydedildi.", hata kit ck-durum + kod + Yeniden dene). Revize ayrı bölümde
   ("Değiştirmek ister misin?" h3, kapalı "Notunla yeni sürüm iste ›", kendi not alanı, "Notumu kullan", maliyet ve onay metni aynen).
   Revize onayında bekleyen puan/not bir kez yazılır. Revize sonucu gelince kart başlığının altında kit segment "Sürüm 1 · Sürüm 2 (notunla)";
   revize beklemesinde önceki sürümün soluk karesi + "Sürüm 1 hazır kalıyor". Geri bildirim durumu iş başına bellekte (sürüm geçişinde kalır).
   vpux210 inceleme (?v=p46): sürüm numarası Projeler rozetiyle aynı kural (liste_surum + kaynak zinciri), ücretsiz tekrar da zincirde,
   "(notunla)" yalnız revizede; Yeniden dene istek bitene dek yerinde, odak düğmede ya da bölüm başlığında; Notumu kullan yazılanı silmez
   (sona ekler); not geçersizken puan son geçerli notla kaydedilir; ikisi boşa çekilince "Önceki geri bildirimin kayıtlı kalıyor";
   sekme gizlenince / sayfadan çıkarken bekleyen kayıt keepalive ile gider.
   vpux215 (?v=p47; GX1.1/GX5.2/GX5.3): sağ sütunda puanla revize arasında "Bu videoyla devam et" (Editör'de düzenle) ve Diğer menüsünün başında
   "Kütüphane'ye kaydet" — ikisi de aivideo-pro-devam.js'te; burada yalnız kancalar. Video İndir'in hazırladığı videodur (disaAktar 'hazirla':
   aynı ilerleme alanı, indirme ve paylaşım kartı yok, hazır video yeniden kodlanmaz). Dışa aktarım sonucu sure + fps taşır (Editör klipleri).
   vpux212 (?v=p50; B2.5): sahnelerin yarısından çoğu yedek çizimle tamamlandıysa meta satırının sonunda nötr not "Çoğu sahne yedek
   çizimle tamamlandı" / "Most scenes use a backup drawing" (Ayrıntılar'daki satırla aynı ad; sayı yine Ayrıntılar'da). Yedek çizimin kendisi biçime göre sürücüde (yedekKod).
   vpux216 (?v=p51→p52; GX3.4): "Değiştirmek ister misin?" içinde ilk yol "Metni düzelt · Ücretsiz" (aivideo-pro-devam.js duzelt(); burada yalnız
   kancalar): bölümün ilk satırı (geriBildirim ilkYol), önizlemeyi düzeltilmiş veriyle yeniden kurma (onizleme(…, t0): o anın karesi), sağ
   sütunun başında kaydedilmemiş önizleme notu, kaydedince r.proje/r.sahneler güncellenip kart yeniden kurulur (sonuç nesnesi aynı: sürüm
   zinciri, puan ve geri bildirim durumu korunur; hazır video bırakılır, İndir yeni metinle yeniden hazırlar). Düzeltilmiş işte (r.metin_duzen;
   Projeler'den açılınca /pro/is duzenlendi) meta satırında "Düzenlendi", "Kalite kontrolünden geçti" yazılmaz; Ayrıntılar'da "Metin: Elle
   düzeltildi; kalite puanı özgün metnin".
   vpux217 (?v=p53; GX6.1a, GX6.3a): önizlemenin altında "Ses: Yok · Müzik" (aivideo-pro-ses.js segment(); seçim bu tarayıcıda hatırlanır,
   varsayılan Yok; Seslendirme YOL §4-K5 kararına kadar yok). Müzik AI Video'nun SmcAvSes sentezi, biçime göre sabit tarz/tempo; AudioContext
   yalnız jestte (Oynat, segment, İndir/Paylaş/Diğer). Oynat müziği önizlemeyle birlikte çalar, çalarken segment değişirse anında. MP4'te AAC
   ses izi (WebCodecs), WebM gerçek zamanlı kayıtta AudioContext izi; ikisi de olmazsa video sessiz iner ve tek cümleyle söylenir. Ses değişince
   hazır videolar ve paylaşım kartı bırakılır (sonuc.ses eşleşmesi); hazırlık sürerken segment kilitli. Diğer › "Kare (1:1) indir · kenarlıklı"
   ve "Yatay (16:9) indir · kenarlıklı": 9:16 kare ortada tam yükseklikte, kenarlar kabuk.palet.bg (oranOlcu, kareCiz iç dikdörtgen); İndir'in
   süreç alanında hazırlanır, "-viral-pro-kare/-yatay" adıyla iner; önizleme açılmadıysa kapak gibi pasif + gerekçe.
   vpux217 inceleme (?v=p54): AAC desteği segment kurulurken öğrenilir; kesin değilse İndir/Paylaş/Diğer jesti ses bağlamını kurar (AAC'siz
   tarayıcıda Oynat'a basılmasa da müzik WebM kaydına girer). Ses değişince kart açıksa cümle söyler ve yazılan açıklama yeni karta taşınır;
   kart gönderirken ses değişmez. Önizleme açılmadıysa ses satırı gizli. Durdurma basışı bağlam kurmaz. Müzik eklenemediyse cümle indirme
   cümlesinden önce; Editör/Kütüphane yolunda toast. Kenarlıklıda İptal odağı Diğer'e döner. Sonuç ekranından çıkınca sentez önbelleği bırakılır.
   vpux219 (?v=p55, inceleme p56; GX4.1 / G11): formda Süre'nin altında AI Video deseninde kapalı "Ayrıntılar · Marka sesi açık ›" satırı (details.st-acilir).
   İçinde hesabın marka sesi (surucu.markaSesi → GET /app/voice özeti): profil varsa kit ck-onay "Marka sesimi kullan" (varsayılan açık; seçim
   bellekte, Yeni Pro video sıfırlar) + ck-meta "Ton: …, n yasak kelime" + "Düzenle" bağlantısı (Marka sesi sayfası); profil yoksa "Marka
   sesi tanımlı değil." + "Tanımla"; yalnız sektör/örnek varsa "ton ya da yasak kelime seçilmemiş" + "Düzenle"; okunamazsa onay kutusu yine
   var ("tanımlıysa yine kullanılır" — sunucu profili kendisi okur); okunurken yalnız "okunuyor". Gönderimde marka_sesi yalnız seçim anlamlıysa
   (var/okunamadı/okunuyor) gider; profil yoksa alan gitmez. Sayfa geri gelince (bfcache) özet yeniden okunur. Sürücüde markaSesi yoksa
   (eski önbellek) satır çıkmaz. Denetim taslağında yasak_kelime insan diliyle (dnt_yasak). Ses ve oran formda değil, sonuçta (GX4.2/4.3).
   vpux31a (?v=p57): yeni hazır biçim "Konu odaklı" (konu; oyunsuz: kanca → 3–6 madde → kapanış) BICIM_SIRA'nın ve "Hazır biçimler"
   grubunun başında; METIN b_/y_/n_/gec_/ornek_/cip_konu (TR/EN), Dene çiplerinin ilki finans dışı B2B örnek ("Satış hataları"); Otomatik'in
   placeholder örneği sunucu konu'yu tanıyorsa konu örneği. Denetim taslağında konu kodları insan diliyle (dnt_konu_secenek, dnt_madde_sayisi,
   dnt_madde_baslik, dnt_kanit, dnt_oyun). Sunucu konu'yu tanımıyorsa (eski worker) kart ve çip çıkmaz: liste sunucudan gelir.
   Satır içi stil/betik yok (CSP); metinler textContent. Node'da module.exports = { METIN, BICIM_SIRA, KOD, kodGor, betaMi, dosyaAdi,
   disaOlcu, yayinGirdi, ORAN, oranOlcu, DENETIM_KOD, denetimMetinleri, denetimMi, OTO, baslangicBicim, izinliSure, enYakin, sureNedeni, planOzeti,
   PLAN_SATIR, avIstem, AV_ISTEM_MAX, NIYET_MS, yalnizRakamMi, yalnizMetinMi, yalnizYapiMi, YAPI_KOD, kaynaklar, httpsAdres, YZ_DEPO, YZ_MAX, yzOku, yzYaz, notCiz } (parite + paylaşım +
   denetim + biçim/süre + plan kartı + istem alanı + kaynak/not testleri).
   vpux34 (?v=p59; YOL vpux34-3/6): kapatma uyarısı "bu tarayıcıda / 24 saat" demez (süren iş Projeler'de her cihazdan görünür): "…Viral Pro’yu
   açınca Projeler’den kaldığı yerden sürer." Projeler'den açılan süren iş (plan/sahne/kalite turları) devam akışıyla sürer (PJ devam kancası
   → devamEt(is_id)); hak metinleri değişmez.
   vpux35a inceleme 2 (?v=p60): plan kuyrukta yazılırken (surucu.durum().kuyruk, adım 'yonet') "İptal et" onayı işin durduğunu söylemez:
   "Beklemeyi bırakıyor musun?" — plan sunucuda sürer, bitince Projeler'de durur, o sürede yeni Pro video başlamaz (tek açık iş kilidi);
   tehlike tonu yok, onaydan sonraki bilgi satırı da buna göre. Kuyruk dışında metinler ve ton aynen.
   vpux32d (?v=p63; YOL §6 D1, vpux32c PR "Sonraki iş"): (1) sonuç Ayrıntılar'ında "Kaynaklar" — proje.kaynaklar'ın adı + dış bağlantı (yeni
   sekme, rel noopener noreferrer, yalnız https; URL metin olarak görünmez), altında olgu cümlesi; Metni düzelt ile rakamı silinen kaynak
   süzülür (kaynaklar()). (2) önizlemenin altında, sesin altında kit ck-onay "Videoya “Yapay zekâ verisidir” notu ekle" (varsayılan kapalı;
   seçim iş başına bu tarayıcıda, smc-vp-yz; revize/tekrar kaynağın seçimini alır): açıkken not kapanış sahnesinde küçük hap olarak
   çizilir (kareCiz → notCiz; önizleme, kareler, İndir, Paylaş, Editör/Kütüphane, kenarlıklı aynı yol), değişince hazır video bırakılır.
   Sunucu alanı yok: not tarayıcıda çizilir. (3) denetim taslağında uydurma_oran / uydurma_rakam insan diliyle (ikisi birlikteyse tek
   cümle); yalnız bunlarsa başlık "kaynaksız bir rakam", öneri "Ücretsiz yeniden dene" + ne olacağı, ikinci yol "Forma dön" (Biçimi
   değiştir değil; istemde rakam ipucu).
   vpux33 (?v=p65; YOL vpux3 vpux33): (1) "Dene:" çipleri örnek kimliğiyle (ORNEK_SIRA): iki B2B konu örneği önce (Satış hataları, soğuk
   e-posta), oyun örnekleri sonra; Burç çipi satırdan kalktı (biçim listesinde kalır). (2) Yerel süzgeç (SmcAvPro.niyetIpucu) konuyu tanır;
   Otomatik'te "Önerimiz" yalnız konu ya da çelişkisiz güçlü oyun işaretinde (sunucu bekçisiyle aynı), zayıf işaret söz vermez; "AI Video’da
   aç" kutusu yalnız kendi ürün/marka/etkinlik tanıtımında. (3) Plan kartında atanan kanca ("Kanca: Sık hata", meta'nın üçüncü
   satırı) ve yönetmenin brif'inden "Kitle: …" / "Açı: …" (iki satır; sürücü yorum(proje) süzer; soru yok, düzenlenmez); sonuç Ayrıntılar'ında "Kanca"
   satırı. Kanca adları METIN k_<aile> (sunucu PRO_KANCA_ID ile parite; "oyun" gösterilmez). Hak, maliyet ve Başlat düğmesi değişmez.
   vpux35b (?v=p67; YOL vpux3 vpux35b-4): kapatma uyarısı yalnız adımlar sunucuda kuyruktayken (bayrak açık: surucu.durum() plan aşamasında
   kuyruk/arka, sahne aşamasında arka) "Sekmeyi kapatabilirsin; plan ve sahneler sunucuda sürer. Kalite turları Viral Pro’yu açınca
   tamamlanır." der; kuyruk yoksa, kalite turlarında ve sürücü sahneleri kendisi yazmaya döndüyse vpux34 metni. Satır aynı öğe (metin
   değişir, rol yok, duyurulmaz); sürücünün 'arka' olayı ve her adım olayı yeniden seçer. Sahneler kuyruktayken İptal onayı da işin
   durduğunu söylemez ("Beklemeyi bırak"; sahneler sunucuda sürer, kalite turları Projeler'den) — sunucudaki işi durdurmak ayrı karar.
   İnceleme (aynı ?v): sahneler kuyruktayken "Planı değiştir" yeni planı sorar ("Yeni plan yazılsın mı?" / "Yeni plan yaz"; eski video
   sunucuda tamamlanıp Projeler'e düşer), bilgi kutusu bunu da söyler.
   vpux37 (?v=p69; YOL vpux3 vpux37, §5 not 8): dönüşte hazır. Sürücünün 'ara' olayında (kaldığı yerden süren 'tur' işi: Projeler'den,
   açılışta; ya da sahneleri sunucuda biten kuyruk koşusu) bekleme ekranı yerine izlenebilir sonuç kartı: başlık "Pro videon izlenebilir",
   rozet "İzlenebilir", kartın tek üst satırı "Kalite turları sürüyor · 2/3" + tek cümle sekme notu (sabit: yükseklik değişmez, CLS 0;
   bekleme ekranında inceleme kuyruktaysa kapatma uyarısı "Bu turun incelemesi sunucuda tamamlanır; sonraki turlar için sekme açık
   kalmalı."). Önizleme, İndir (tek amber), Paylaş, Diğer, ses, YZ notu, Ayrıntılar
   var; puan, revize ve Metni düzelt yok (sunucu yalnız biten işte kabul eder). Her tur bitince kart aynı yerde yeni kodlarla kurulur:
   odak kart içindeyse aynı öğeye döner, dışındaysa taşınmaz; kişi videoyla iş yaparken bekler (paylaşım kartı açıksa düğmeyle). Son hâl
   aynı yerde: "Kalite turları bitti." ve "Kalite kontrolünden geçti" yalnız eşik geçildiyse (dürüstlük kuralı). Turlar durursa kart kalır,
   "Turları sürdür". Karttan çıkınca koşu durdur() ile durur (kayıt kalır). Sahneler sunucuda bitince kapıya 'avp-izlenebilir' (sekme
   başlığı + Viral Pro görünmüyorsa toast; aivideo-vp-kapi.js). Kapatma uyarısı (kuyruk) son cümlesi dürüstleşti: sahneler bitince video
   Projeler'de izlenebilir, kalite turları sayfa açıkken sürer.
   vpux37 inceleme: (1) yenilemede odak, kendi avp-* sınıfı olmayan öğede (Ayrıntılar özeti, YZ notu kutusu, Editör düğmesi) en yakın
   avp-* atası + atadaki sırasıyla geri bulunur; (2) önizleme o ana kadarki en iyi turu gösterir (sürücü; aynı kodlarla gelen tur kartı
   yeniden kurmaz); (3) turlar sürerken Ayrıntılar'da puan/tur sayısı yok, tek sayım üst satırda (Projeler rozeti de sıradaki turu sayar);
   (4) turlar durunca neden düğmenin üstünde, duyuruda da; kod ck-durum__kod satırında; (5) Projeler'in Aç'ıyla açılan izlenebilir
   kartın üstünde "‹ Projeler"; (6) son hâlin notu "Önizleme teslim edilen sürümü gösteriyor."
   vpux39 (?v=p71; YOL vpux3 vpux39): sunucunun yeni kalite kodları (kanca_giris, kanca_yem, baslik_uzun, deger_uzun, konu_kopuk; yalnız
   yeni işlerde) denetim taslağında insan diliyle (dnt_*, TR/EN). Plan yalnız metin kalitesine takıldıysa (yanında kaynaksız rakam olabilir;
   yalnizMetinMi) başlık "Video planının metni kalite kurallarına uymadı", hak varken ek satır "Ücretsiz yeniden denemede plan bu kurallara
   göre yeniden yazılır.", ikinci düğme "Forma dön" (odak istemde); "Biçimi değiştir" önerilmez (sorun biçimde değil). Formdaki ipucu
   konu_kopuk varken "Konuyu ve kimin için olduğunu tek cümlede yaz", yoksa "Sorun istemde değil, planın metnindeydi" (inceleme 4).
   vpux42 (?v=p72; sunucu vpux41 anlatı yapıları, kural 3): (1) yeni denetim kodları insan diliyle (dnt_an_*, dnt_yapi_*, dnt_baslik_vaat;
   madde sayısı cümlesi yapıdan bağımsız); (2) baslik_vaat metin kalitesi sayılır (KALITE_KOD = sunucu PRO_KALITE_KOD + PRO_ISTEK_KOD);
   (3) plan kartı metası ve Ayrıntılar'ın Biçim satırı yapının adını taşır ("Konu odaklı · Gün akışı"), rol "ust" sahne satırının önünde
   ("07:30 · Kahve ve grafik"); (4) Konu odaklı'nın yardımı yapıdan bağımsız, istemden yapı okunduysa yapıya uygun söz; (5) kaynaklar'da
   sıra üst sınırı madde + an; (6) yerel süzgeçte yapı önerisi (SmcAvPro.yapiIpucu): oyun ya da konu işareti yokken an yapısı Konu odaklı
   önerir, neden yapıdan ("istemin bir günün akışını anlatıyor"); an yapılarında aşama cümlesi anlardan söz eder (sürücü mesajListe).
   vpux42 inceleme (?v=p73): (1) an yapısında Konu odaklı önerisi sunucu daraltmasıyla aynı koşulda (SmcAvPro.otoYapiKonu: sohbet işareti
   güçlü ya da zayıf olsa da; güçlü oyun işareti bozar); (2) yalnız yapı kodlarında ikinci düğme "Forma dön" (odak istemde, anlatımı istemde
   açık yazma ipucu), başlık "istediğin anlatıma tam uymadı"; (4) POV adı "Karakterin gözünden".
   vpux44 (?v=p74; sürücü p47): sürücünün yeni 'onar' adımı (kalite kapısı sorunlu sahneleri eleştirmenden önce yeniden yazıyor) aşama listesinde
   "İnceleme" aşamasıdır; izlenebilir sonuçtaki tur satırı bu adımda da tur numarasını günceller.
   vpux44 inceleme (?v=p75; sürücü p48): kapının yeniden yazdığı sahnelerin çizimi ayrı 'yeniciz' adımı ("Yeni sahneler çiziliyor") ve o da
   "İnceleme" aşamasıdır: liste Çizim'e geri dönmez, İnceleme'nin işareti kalmaz.
   video3 F1 (?v=p80; ürün sahibi 02.01): ilk bakışta işletmenin kendi işinde kullanacağı türler. Dene çipleri anlatı yapısı örnekleri
   (önce/sonra, 3 hata, doğru mu, hangisi, perde arkası) + yazışma; oyun çipi yok. Oyunlar (fincan, ilk bakış, burç, mum) kaldırılmadı:
   biçim listesinin en altında "Oyun biçimleri" grubunda, beta rozeti kendi kartında; istem açıkça isterse eskisi gibi çalışır. */
(function (kok, fab) {
  const api = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && kok.document) api.kur(kok);
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  /* plan #49; vpux31a: "Konu odaklı" hazır biçimlerin başında (Otomatik'in varsayılanı; sunucu PRO_BICIM'de sonda, sıra yalnız formun) */
  const BICIM_SIRA = ['konu', 'sohbet', 'ikili_sec', 'ilk_ne_gordun', 'burc_izgara', 'test'];
  /* video3 F1: oyun biçimleri; formda en altta kendi grubunda, varsayılan ve yedek örnek olmaz */
  const OYUN_BICIM = Object.freeze(['ikili_sec', 'ilk_ne_gordun', 'burc_izgara', 'test']);
  /* vpux33 → video3 F1 (YOL video3 §2): "Dene:" çipleri örnek kimliğiyle. Beşi Konu odaklı'nın bir anlatı yapısına düşen iş örneği (sunucu
     yapiIsaret, istemci yapiIpucu; aivideo-video3-f1 testi), altıncısı yazışma. Oyun örneği çip değil: biçim listesinden oyun seçilince alana
     kendi örneği yine yazılır. Çip yalnız istemi doldurur; biçimi ve görsel dili sabitlemez. 6 çip 1280'de tek satıra sığar
     (karakter bütçesi TR ≤ 56, EN ≤ 57, vpux27 CSS testi). Bugünkü sunucunun üretemediği türün çipi konmaz. */
  const ORNEK_SIRA = Object.freeze([['beklenti_gercek', 'konu'], ['once_sonra', 'konu'], ['konu', 'konu'], ['mit_gercek', 'konu'], ['karsilastirma', 'konu'], ['sohbet', 'sohbet']]
    .map(([id, bicim]) => Object.freeze({ id, bicim })));
  /* video3 F3: Beklenti/gerçek çipi yalnız sunucu bu yapıyı /gen/quota aivideo_pro.yapi listesinde bildirirse görünür (B.bicim kalıbı). Bildirmeyen
     eski sunucuda yerini, 1280'deki tek satır düzeni ve 6 çip korunarak, Perde arkası tutar (yeni sunucuda çipten iner; örneği tanınmayı sürdürür). */
  const ORNEK_YEDEK = Object.freeze({ id: 'perde_arkasi', bicim: 'konu' });
  function cipListe(B) {
    const bicim = B && Array.isArray(B.bicim) ? B.bicim : [], yapi = B && Array.isArray(B.yapi) ? B.yapi : [];
    const l = yapi.indexOf('beklenti_gercek') >= 0 ? ORNEK_SIRA.slice() : ORNEK_SIRA.slice(1, -1).concat(ORNEK_YEDEK, ORNEK_SIRA.slice(-1));
    return l.filter(o => bicim.indexOf(o.bicim) >= 0);
  }
  /* çipten kalkan eski konu örnekleri (taslakta ya da geri dönüşte alanda durabilir): örnek olarak tanınmayı sürdürür */
  const ORNEK_ESKI = Object.freeze(['konu_eski', 'konu2', 'perde_arkasi']);
  /* ornekBicim(M, metin) → alandaki metin bir örneğin aynısıysa o örneğin biçimi, değilse '' */
  function ornekBicim(M, v) {
    if (typeof v !== 'string' || !v) return '';
    const o = ORNEK_SIRA.find(x => M['ornek_' + x.id] === v);
    return o ? o.bicim : BICIM_SIRA.find(b => M['ornek_' + b] === v) || (ORNEK_ESKI.some(x => M['ornek_' + x] === v) ? 'konu' : '');
  }
  const METIN = {
    tr: {
      baslik: 'Viral Pro', beta: 'beta',
      aciklama: 'Ne istediğini yaz; uygun viral kalıbı biz seçelim ya da sen seç. AI 15–60 sn’lik dikey videoyu çizer, kontrol eder ve gerekirse düzeltir.',
      istem: 'Nasıl bir video istiyorsun?', istemYer: 'Örnek: {x}',
      ornek_beklenti_gercek: 'Muhasebe ofisinde ay sonu: beklenti ve gerçek. Karikatür olsun. Beklentide evraklar zamanında ve düzenli gelir; gerçekte hepsi son gün, poşet içinde gelir.',
      ornek_once_sonra: 'Dağınık bir ofisin verimli bir çalışma alanına dönüşümünü önce ve sonra olarak anlat. Aradaki adımları da göster: ölçü, yerleşim planı, uygulama.',
      ornek_konu: 'Kliniklerin randevu yönetiminde en sık yaptığı 3 hata ve her birinin kısa çözümü.',
      ornek_mit_gercek: 'Yurt dışına ilk kez ürün gönderecek firmalar için lojistikte doğru sanılan 3 efsane ve her birinin gerçeği. Dil sade olsun.',
      ornek_karsilastirma: 'Stok takibinde elektronik tablo mu, stok programı mı? Karşılaştırma yap: hız, hata riski, ekip kullanımı. Hangisinin kime uygun olduğunu söyle.',
      ornek_perde_arkasi: 'Bir kavanoz reçelin tarladan rafa yolculuğunu perde arkasıyla anlat: meyve seçimi, pişirme, kalite kontrol, paketleme. Sıcak ve iştah açıcı olsun.',
      ornek_konu_eski: 'Satış ekiplerinin pazartesi sabahı en sık yaptığı 4 hata ve her birinin kısa çözümü; sonda takip et çağrısı.',
      ornek_konu2: 'Soğuk e-postada en sık yapılan 3 hata ve her birinin kısa düzeltmesi; sonda takip et çağrısı.',
      ornek_ikili_sec: '1–6 arası bir fincan seç: bu hafta ofiste hangi tipsin? Her fincana kısa, esprili bir cevap; sonda takip et çağrısı.',
      ornek_sohbet: 'Müşteriyle destek ekibi arasında komik bir yazışma: “Kargom nerede?” Sonunda çözüm ve takip et çağrısı.',
      ornek_burc_izgara: 'Burçlar pazartesi sabahı ofise gelince ne yapar? Her burç için kısa, esprili bir tepki.',
      ornek_ilk_ne_gordun: 'İlk ne gördün: kuş mu, ağaç mı, yüz mü? Her cevaba eğlenceli, kısa bir yorum.',
      ornek_test: 'Bir mum seç: kırmızı, mavi ya da yeşil. İzleyici seçimini yoruma yazsın; anlamı sonraki videoda.',
      ornekBaslik: 'Dene:', ornekGrup: 'Bir örnekle dene', ornekSoru: 'Yazdığın metin örnekle değişsin mi?', ornekMetin: 'Şu an alandaki metin silinir.',
      ornekTamam: 'Örnekle değiştir', ornekVazgec: 'Vazgeç', ornekYazildi: 'Örnek alana yazıldı; istersen düzenleyebilirsin.', ornekGuncel: 'Alandaki örnek seçtiğin biçime göre güncellendi.',
      bicim: 'Biçim', sure: 'Süre',
      markaAcik: 'Marka sesi açık', markaKapali: 'Marka sesi kapalı', markaYokOzet: 'Marka sesi yok', markaEksikOzet: 'Marka sesi eksik',
      markaKullan: 'Marka sesimi kullan', markaTon: 'Ton: {t}', markaTonYok: 'Ton seçilmemiş', markaYasak: '{n} yasak kelime', markaYasakBir: '1 yasak kelime',
      markaYasakYok: 'yasak kelime yok', markaYok: 'Marka sesi tanımlı değil.', markaEksik: 'Marka sesinde ton seçilmemiş, yasak kelime de eklenmemiş.',
      markaOkunuyor: 'Marka sesin okunuyor…', markaOkunamadi: 'Marka sesin şu an gösterilemiyor; tanımlıysa yine kullanılır.',
      markaDuzenle: 'Düzenle', markaDuzenleAd: 'Marka sesini düzenle', markaTanimla: 'Tanımla', markaTanimlaAd: 'Marka sesini tanımla', markaYol: '/hesap/kurulum',
      ton_samimi: 'Samimi', ton_kurumsal: 'Kurumsal', ton_esprili: 'Esprili', ton_ogretici: 'Öğretici', ton_ilham: 'İlham verici', ton_net: 'Net ve kısa', ton_veri: 'Veri odaklı',
      b_konu: 'Konu odaklı', b_ikili_sec: 'İkili seç', b_sohbet: 'Sohbet', b_burc_izgara: 'Burç ızgarası', b_ilk_ne_gordun: 'İlk ne gördün', b_test: 'Mum seç testi',
      k_liste: 'Liste', k_hata: 'Sık hata', k_atliyor: 'Atlanan adım', k_keske: 'Keşke bilseydim', k_karsi_sezgi: 'Ters köşe', k_gizli_bedel: 'Gizli bedel',
      k_kimlik: 'Kitleye seslenme', k_senaryo: 'Bir anla açılış', k_once_sonra: 'Önce ve sonra', k_tek_degisiklik: 'Tek değişiklik', k_soru: 'Soru', k_kontrol: 'Kendini sına',
      k_perde_arkasi: 'Perde arkası', k_karsilastirma: 'Karşılaştırma', k_rakam: 'Çarpıcı rakam', k_uyari: 'Uyarı',
      cip_beklenti_gercek: 'Beklenti/gerçek', cip_once_sonra: 'Önce/sonra', cip_konu: '3 hata', cip_mit_gercek: 'Doğru mu?', cip_karsilastirma: 'Hangisi?', cip_perde_arkasi: 'Perde arkası', cip_sohbet: 'Yazışma', cip_ikili_sec: 'Fincan seç', cip_burc_izgara: 'Burçlar', cip_ilk_ne_gordun: 'İlk bakış', cip_test: 'Mum seç',
      niyetOneri: 'Önerimiz: {b} · {n}; kesin seçim planda.', niyetGec: '{n}; {b} daha uygun olabilir.', bicimGecti: 'Biçim: {b}.',
      n_konu: 'istemin bir konu anlatımına benziyor', n_ikili_sec: 'istemin bir seçim oyununa benziyor', n_sohbet: 'istemin bir yazışmaya benziyor', n_burc_izgara: 'istemin bir burç ya da karakter skecine benziyor',
      n_ilk_ne_gordun: 'istemin bir algı testine benziyor', n_test: 'istemin cevabı sonraki videoya bırakıyor',
      ny_liste: 'istemin bir listeye benziyor', ny_adim: 'istemin adım adım bir anlatıma benziyor', ny_karsilastirma: 'istemin bir karşılaştırmaya benziyor',
      ny_mit_gercek: 'istemin yaygın inançları ele alıyor', ny_gun_akisi: 'istemin bir günün akışını anlatıyor', ny_perde_arkasi: 'istemin bir perde arkası anlatımına benziyor',
      ny_hikaye: 'istemin bir hikâyeye benziyor', ny_once_sonra: 'istemin bir önce ve sonra anlatımına benziyor', ny_pov: 'istemin birinin gözünden anlatılıyor',
      ny_beklenti_gercek: 'istemin beklenen ile olanı karşılaştırıyor',
      ya_liste: 'Liste', ya_adim: 'Adım adım', ya_karsilastirma: 'Karşılaştırma', ya_mit_gercek: 'Efsane ve gerçek', ya_gun_akisi: 'Gün akışı',
      ya_perde_arkasi: 'Perde arkası', ya_hikaye: 'Hikâye', ya_once_sonra: 'Önce ve sonra', ya_pov: 'Karakterin gözünden', ya_beklenti_gercek: 'Beklenti ve gerçek',
      yy_liste: '3–6 kısa madde', yy_adim: 'sırayla 3–6 adım', yy_karsilastirma: 'ölçüt ölçüt yan yana kıyas', yy_mit_gercek: '2–5 yaygın inanç ve gerçeği',
      yy_gun_akisi: 'sabahtan akşama saat saat anlar', yy_perde_arkasi: 'aşama aşama perde arkası anları', yy_hikaye: 'dönümü ve sonucu olan bir hikâye',
      yy_once_sonra: 'önce ve sonra hâli sırayla', yy_pov: 'ana karakterin gözünden anlar',
      yy_beklenti_gercek: 'aynı kişi: beklenen ve gelen',
      gec_konu: 'Konu odaklı’ya geç', gec_ikili_sec: 'İkili seç’e geç', gec_sohbet: 'Sohbet’e geç', gec_burc_izgara: 'Burç ızgarası’na geç', gec_ilk_ne_gordun: 'İlk ne gördün’e geç', gec_test: 'Mum seç testi’ne geç',
      disiBaslik: 'Bu istek kendi ürününün ya da markanın tanıtımına benziyor; AI Video bunu daha iyi yapar.', avAc: 'AI Video’da aç', yineDe: 'Yine de Viral Pro ile yap',
      avTasindi: 'İstemin AI Video’ya taşındı.', avKisaldi: 'İstemin AI Video’nun {n} karakter sınırına göre kısaltıldı; sonunu kontrol et.',
      avKopya: 'AI Video şu an başka bir videoda açık; istemini panoya kopyaladık, alana yapıştırabilirsin.', avTasinmadi: 'AI Video şu an başka bir videoda açık; istemini taşıyamadık, buradan kopyalayabilirsin.',
      avSoru: 'AI Video’daki metin bu istemle değişsin mi?', avMetin: 'AI Video alanındaki metin silinir.', avTamam: 'İstemi taşı', metaOto: '{b} (otomatik)',
      notSure: 'Hazırlanması 4–8 dakika sürer.', notHak: 'Her Pro video {n} AI Video hakkı kullanır.',
      notHakYok: 'AI Video hakkından düşmez.',
      notGunluk: 'Günde en çok {n} Pro video başlatabilirsin.', notSinirsiz: 'Günlük Pro video sınırın yok (Sınırsız · yönetici).', notTur: 'Video en çok {n} inceleme turunda düzeltilir.',
      y_konu: 'Konuyu doğrudan anlatır: güçlü bir kanca, istemine uyan bir akış, sonda takip çağrısı.',
      y_konu_yapi: 'Konuyu doğrudan anlatır: güçlü bir kanca, {x}, sonda takip çağrısı.',
      y_ikili_sec: 'İzleyici ızgaradan birini seçer, cevaplar sırayla açılır.',
      y_sohbet: 'Mesaj balonlarıyla akan bir sohbet ekranı.',
      y_burc_izgara: '12 karakter tek ızgarada; sonra her biri kısa bir tepki verir.',
      y_ilk_ne_gordun: 'Tek algı resmi; cevap ilk görülen şeye göre açılır.',
      y_test: 'İzleyici seçimini yoruma yazar; cevap videosunu sonra ayrıca başlatırsın.',
      bicimOto: 'Otomatik (önerilen)', bicimOtoKisa: 'Otomatik', y_oto: 'Konuna en uygun biçimi biz seçeriz; hangisini seçtiğimizi plan hazır olunca görürsün.',
      grupHazir: 'Hazır biçimler', grupOyun: 'Oyun biçimleri', sureAralik: '{a}–{b} sn',
      sureEnCok: 'Bu biçim en çok {n} sn.', sureEnAz: 'Bu biçim en az {n} sn.', sureArasi: 'Bu biçim {a} ile {b} sn arası.', sureCekildi: 'Süre {n} sn’ye ayarlandı.',
      sayacSinir: 'Sınıra {n} karakter kaldı.', sayacTam: 'Sınıra ulaştın.',
      basla: 'Pro videoyu başlat', istemKisa: 'En az 3 karakter yaz.', istemUzun: 'En çok 2000 karakter yazabilirsin.',
      bekleBaslik: 'Pro video hazırlanıyor', tur: 'Tur {n} / {m}', sahneSay: 'Sahne {i} / {n}', sureGecti: '{s} geçti · genelde 4–8 dk', sureUzun: '{s} geçti · bu sefer biraz uzun sürüyor',
      iptal: 'İptal et', iptalNot: 'İptal edildi. Yeni bir istemle yeniden başlayabilirsin.',
      kapatUyari: 'Sekmeyi kapatırsan iş duraklar; Viral Pro’yu açınca Projeler’den kaldığı yerden sürer.',
      iptalSoru: 'Pro video iptal edilsin mi?', iptalMetin: 'İş durur ve kaldığı yerden sürdürülemez; yeniden başlatman gerekir.', iptalVazgec: 'Devam et', iptalTamam: 'Videoyu iptal et',
      iptalSoruArka: 'Beklemeyi bırakıyor musun?', iptalMetinArka: 'Plan sunucuda yazılmaya devam eder ve bitince Projeler’de durur; oradan kaldığı yerden sürdürebilirsin. Plan bitene kadar yeni Pro video başlatamazsın.',
      iptalTamamArka: 'Beklemeyi bırak', iptalNotArka: 'Plan arka planda yazılıyor; bitince Projeler’de bulursun.',
      kapatUyariArka: 'Sekmeyi kapatabilirsin; plan ve sahneler sunucuda sürer, sahneler bitince video Projeler’de izlenebilir. Kalite turları sayfa açıkken sürer.',
      kapatUyariTur: 'Bu turun incelemesi sunucuda tamamlanır; sonraki turlar için sekme açık kalmalı.',
      araBaslik: 'Pro videon izlenebilir', durumAra: 'İzlenebilir', araSurer: 'Kalite turları sürüyor · {n}/{m}', araSurerSayisiz: 'Kalite turları sürüyor',
      araNot: 'Sekmeyi kapatırsan kalite turları duraklar; video izlenebilir kalır.', araAcildi: 'Pro videon izlenebilir. Kalite turları sürüyor; her tur bitince önizleme yenilenir.',
      araYenilendi: 'Önizleme {n}. turla yenilendi.', araDurdu: 'Kalite turları durdu; video izlenebilir.', araSurdur: 'Turları sürdür', araBitti: 'Kalite turları bitti.',
      araSonHazir: 'Kalite turları bitti; son hâli hazır.', araSonGoster: 'Son hâlini göster', araGoster: 'Yeni hâlini göster', araSonNot: 'Önizleme teslim edilen sürümü gösteriyor.',
      iptalMetinArkaSahne: 'Sahneler sunucuda yazılmaya devam eder ve bitince video Projeler’de durur; kalite turlarını oradan sürdürebilirsin.',
      iptalNotArkaSahne: 'Sahneler arka planda yazılıyor; bitince videoyu Projeler’de bulursun.',
      planDegisSoruArka: 'Yeni plan yazılsın mı?', planDegisMetinArka: 'Bu video sunucuda tamamlanıp Projeler’e düşer; yeni plan yeni bir Pro video olarak başlar.',
      planDegisTamamArka: 'Yeni plan yaz', planDegisNotArka: 'Önceki video sunucuda tamamlanıyor; Projeler’de bulursun.',
      asamaListe: 'Hazırlık aşamaları', asamaBitti: 'tamamlandı', a_plan: 'Plan', a_sahne: 'Sahneler', a_cizim: 'Çizim', a_inceleme: 'İnceleme',
      planKanca: 'Kanca: {k}', planKitle: 'Kitle: {x}', planAci: 'Açı: {x}',
      planOto: '(otomatik seçildi)', planSahne: '{n} sahne', planListe: 'Sahne planı', planDaha: '+{n} sahne daha', planDaha1: '+1 sahne daha', planSahneNo: 'Sahne {i}',
      planHazir: 'Plan hazır: {b}, {n} sahne.', planDegistir: 'Planı değiştir', oncekiPlan: 'Önceki plan: {ad} · {b}',
      kod: 'Kod: {k}', hakVar: '{n} ücretsiz yeniden deneme hakkın var.', hakYok: 'Ücretsiz yeniden deneme hakkın bitti; formdan yeni bir video başlatabilirsin.',
      sinirBaslik: 'Bugünkü Pro video sınırı doldu', sinirMetin: 'Bugün başlatabileceğin Pro videoların hepsini kullandın.',
      sinirSaat: 'Sınırın her gece 00:00’da (Türkiye saati) sıfırlanır.', sinirNot: 'O zamana kadar AI Video ile devam edebilirsin.', avGec: 'AI Video’ya geç',
      tavanBaslik: 'Viral Pro bugünlük dolu', tavanMetin: 'Bugünkü toplam Viral Pro kapasitesi doldu; bu senin kişisel sınırın değil, gün içinde yer açılabilir.',
      tavanSaat: 'Kapasite her gece 00:00’da (Türkiye saati) yenilenir.', devamDene: 'Kaldığı yerden dene',
      yarim: 'Yarım kalan videon bu tarayıcıda 24 saat saklanır; yer açılınca Viral Pro’yu yeniden açtığında kaldığı yerden sürer.',
      hataBaslik: 'Pro video tamamlanamadı', tekrar: 'Ücretsiz yeniden dene', geri: 'Forma dön',
      hbEposta: 'Önce e-postanı doğrula', hbMesgul: 'Başka bir Pro videon hazırlanıyor', hbRet: 'Bu istemle video hazırlanamıyor', hbIstem: 'İstemi kontrol et',
      istemDuzenle: 'İstemi düzenle', istemDuruyor: 'İstemin formda duruyor.', mesgulSure: 'En geç 5 dakika içinde yenisini başlatabilirsin.',
      hbRetNot: 'Bu notla revize hazırlanamıyor', retNotMetin: 'Notunu değiştirip yeniden dene.', hesabaGit: 'Ayarlar sayfasına git',
      ayarGecersiz: 'Seçtiğin ayarlardan biri geçersiz. Sayfayı yenileyip yeniden dene.',
      sonBaslik: 'Pro videon hazır', taslakBaslik: 'Pro videonun taslağı hazır', taslakKutu: 'Hedef kaliteye tam ulaşmadı; en iyi sürüm gösteriliyor.',
      taslakTavan: 'Bu videonun hazırlama sınırı doldu.', taslakTur: 'Video birkaç kez düzeltildi ama hedef kaliteye ulaşmadı.',
      taslakEsik: 'Video hedef kaliteye ulaşmadı.', taslakDenetim: 'Video planı kontrolden geçmedi.',
      gelistir: 'Notunla geliştir',
      dntBaslik: 'Video planı bu biçimin kurallarına uymadı', dntBaslikMarka: 'Video planı marka sesine uymadı', dntGenel: 'Plan, biçimin yapı kurallarından birine uymadı.',
      bicimDegistir: 'Biçimi değiştir', dntForm: 'Otomatik’le yeniden dene ya da listeden bir biçim seç', dntFormIstem: 'İstemin yerinde duruyor.',
      dntFormMarka: 'İstersen marka sesini burada kapat ya da istemini değiştirip yeniden dene',
      dnt_secenek: 'Seçenek sayısı bu biçime uymadı.', dnt_kapak_secenek: 'Açılış karesi seçeneklerin hepsini göstermedi.',
      dnt_kapak_baslik: 'Açılış karesinde büyük bir başlık yoktu.', dnt_kapanis: 'Kapanışta takip et ya da yorum yaz çağrısı yoktu.',
      dnt_sonraki: 'Kapanış, cevabın sonraki videoda geleceğini söylemedi.', dnt_cevap: 'Bazı seçeneklerin cevabı videoda açılmadı.',
      dnt_test_cevap: 'Bu biçimde cevap sonraki videoya kalır ama bu videoda verildi.', dnt_test_sure: 'Video bu biçim için fazla uzun oldu.',
      dnt_burc: 'Metinde burç işareti ya da emoji vardı; videoda bunlar çizimle gösterilir.', dnt_sohbet: 'Yazışma sahnesi yoktu.',
      dnt_mesaj: 'Yazışmadaki mesaj sayısı bu biçime uymadı.', dnt_baglanti: 'Metinde bağlantı vardı; videoda bağlantı yer almaz.',
      dnt_karakter: 'Metinde videoya giremeyen işaretler vardı.', dnt_uzun: 'Metinlerden biri bu biçim için fazla uzundu.',
      dnt_secilen: 'Plan seçtiğin biçimde ya da dilde hazırlanmadı.', dnt_sahne: 'Sahne sayısı sınırların dışında kaldı.',
      dnt_sure: 'Sahne süreleri videonun süresini tutmadı.', dnt_bicim_izinsiz: 'Otomatik seçim, henüz kullanamadığı bir biçimi seçti.',
      dnt_karakter_eksik: 'Bazı seçeneklere karakter bağlanmamıştı.', dnt_karakter_sahne: 'Karakterlerin tepki verdiği sahne sayısı yetmedi.',
      dnt_yasak: 'Metinde marka sesindeki yasak kelimelerden biri geçti. Yeniden denemede yine kontrol edilir.',
      dnt_konu_secenek: 'Konu odaklı videoda seçenek olmaz ama plan seçenek ekledi.', dnt_madde_sayisi: 'Plandaki madde sayısı bu anlatım için az ya da fazlaydı.',
      dnt_madde_baslik: 'Bazı maddelerin ekranda başlığı yoktu.', dnt_kanit: 'Planda birden fazla sayı sahnesi vardı; bu biçimde en çok bir tane olur.',
      dnt_oyun: 'Videonun açılışı bir seçim oyunu gibi yazılmıştı; konu odaklı videoda konu doğrudan anlatılır.',
      dnt_uydurma_oran: 'Planda kaynağını gösteremediğimiz bir oran vardı; kaynaksız oranı videoya koymuyoruz.',
      dnt_uydurma_rakam: 'Planda kaynağını gösteremediğimiz bir rakam vardı; kaynaksız rakamı videoya koymuyoruz.',
      dnt_uydurma_ikisi: 'Planda kaynağını gösteremediğimiz oran ve rakamlar vardı; kaynaksız rakamları videoya koymuyoruz.',
      dntBaslikRakam: 'Video planında kaynaksız bir rakam vardı',
      dntRakamEk: 'Ücretsiz yeniden denemede kaynağı olmayan rakam yerine “çoğu ekip” gibi bir ifade istenir; istemindeki rakamlar kullanılabilir.',
      dntFormRakam: 'İstemini düzenleyip yeniden başlatabilirsin', dntFormRakamMetin: 'Videoda geçmesini istediğin bir rakam varsa istemine kendin yaz; istemdeki rakamlar kullanılabilir.',
      dnt_kanca_giris: 'Video selamlamayla ya da “bu videoda” diye açılıyordu; ilk saniyede doğrudan konuya girmeli.',
      dnt_kanca_yem: 'Başlıkta ya da açılışta “beğen, takip et” gibi bir çağrı ya da viral garantisi vardı; çağrı kapanışa aittir.',
      dnt_baslik_uzun: 'Başlık bir bakışta okunamayacak kadar uzundu; en çok 9 kelime ve 60 karakter olmalı.',
      dnt_deger_uzun: 'Madde ya da cevap metinlerinden biri ekranda okunamayacak kadar uzundu; en çok 60 karakter olmalı.',
      dnt_konu_kopuk: 'Plan yazdığın konudan uzaklaştı; istemindeki anahtar kelimeler videoda yeterince geçmedi.',
      dnt_baslik_vaat: 'Başlık ya da açılış, istediğin videonun tamamını değil yalnız bir parçasını söylüyordu.',
      dnt_yapi_istek: 'Plan istediğin anlatımı izlemedi; başka bir kurguyla yazılmıştı.',
      dnt_an_sayisi: 'Anlatılan an sayısı videonun süresine uymadı.', dnt_an_saat: 'Bazı anlarda saat yazmıyordu.',
      dnt_an_saat_sira: 'Saatler sırayla ilerlemiyordu.', dnt_an_kapsam: 'Anlar günün yalnız kısa bir dilimini gösterdi; gün akışı en az 6 saati kapsamalı.',
      dnt_an_karakter: 'Ana karakter anların çoğunda görünmüyordu.', dnt_an_once_sonra: 'Önce ve sonra bölümleri eksikti ya da sırası karışıktı.',
      dnt_an_beklenti: 'Beklenti ve gerçek aynı kişiyle yan yana gelmiyordu ya da sonunda çözüm yoktu.',
      dnt_yapi_rol: 'Bazı sahnelerde başlık, saat ya da kısa açıklama gibi gereken bir yazı eksikti.',
      dnt_yapi_sayac: 'Bu anlatımda sayı sahnesi olmaz ama plan bir sayı sahnesi ekledi.',
      dntBaslikMetin: 'Video planının metni kalite kurallarına uymadı', dntMetinEk: 'Ücretsiz yeniden denemede plan bu kurallara göre yeniden yazılır.',
      dntFormMetin: 'İstemini netleştirip yeniden başlatabilirsin', dntFormMetinAcik: 'Konuyu ve kimin için olduğunu tek cümlede yazarsan plan konudan kopmaz.',
      dntFormKalite: 'Formdan yeniden başlatabilirsin', dntFormKaliteMetin: 'Sorun istemde değil, planın metnindeydi; yeni planda başlık ve metinler bu kurallara göre yazılır.',
      dntBaslikYapi: 'Video planı istediğin anlatıma tam uymadı', dntYapiEk: 'Ücretsiz yeniden denemede plan aynı anlatımla, bu kurallara göre yeniden yazılır.',
      dntFormYapiMetin: 'İstemin yerinde. İstediğin anlatımı (saat saat, önce ve sonra gibi) istemde açıkça yazarsan plan ona göre kurulur.',
      aKaynak: 'Kaynaklar', kaynakYeni: ' (yeni sekmede açılır)', kaynakAd: 'Kaynak {n}',
      yzEtiket: 'Videoya “Yapay zekâ verisidir” notu ekle', yzYardim: 'Not, kapanış sahnesinde küçük yazıyla görünür.', yzNot: 'Yapay zekâ verisidir',
      yzAcildi: 'Not eklendi; önizleme kapanış sahnesini gösteriyor.', yzAcildiSonra: 'Not eklendi; kapanış sahnesinde görünecek.', yzKapandi: 'Not kaldırıldı.', yzDegisti: 'Not değişti; video yeniden hazırlanacak.',
      yzDegistiKart: 'Not değişti; video yeniden hazırlanacak. Paylaşım kartı kapandı: “Paylaş veya planla” ile yeniden aç, yazdığın açıklama yerinde.',
      yzPaylasimSurer: 'Paylaşım gönderiliyor; bitince notu değiştirebilirsin.',
      durumHazir: 'Hazır', durumTaslak: 'Taslak', hazirNeden: 'Kalite kontrolünden geçti', duzenlendi: 'Düzenlendi',
      aMetin: 'Metin', aMetinDuzen: 'Elle düzeltildi; kalite puanı özgün metne ait', yedekNot: 'Çoğu sahne yedek çizimle tamamlandı', ozetSure: '{n} sn',
      geriTurNot: 'Tur {n}; sonraki turlar daha düşük puan aldı.', ayrinti: 'Ayrıntılar',
      aNeden: 'Taslak nedeni', aIs: 'İş no', aBicim: 'Biçim', aKanca: 'Kanca', aSahne: 'Sahne sayısı', aSure: 'Süre', aTur: 'Düzeltme turu', aYedek: 'Yedek çizimle tamamlanan sahneler', aIstem: 'İstem',
      aPuan: 'Kalite puanı', puanDeger: '{p} (hedef {e})', turDeger: '{n} / {m}', aGeriTur: 'Gösterilen sürüm',
      gbBaslik: 'Bu video nasıl?', gbYildiz: 'Video puanı', yildiz: '5 üzerinden {n} yıldız', gbNot: 'Notun (isteğe bağlı)', sayac: '{n} / {m}',
      gbNotYer: 'Neyi beğendin, neyi değiştirelim?', gbCip: 'Hızlı notlar',
      cipTempo: 'Daha hızlı tempo', cipKisa: 'Metinleri kısalt', cipRenk: 'Renkler daha canlı', cipKanca: 'Kancayı güçlendir',
      gbTamam: 'Kaydedildi.', gbHata: 'Geri bildirimin kaydedilemedi', gbYeniden: 'Yeniden dene',
      gbPuanKisa: 'Puanın kaydedildi. Not en az 3 karakter olunca o da kaydedilir.', gbPuanUzun: 'Puanın kaydedildi. Not 500 karakteri geçtiği için kaydedilmedi.',
      gbKalir: 'Önceki geri bildirimin kayıtlı kalıyor.', notKisaKayit: 'Not en az 3 karakter olmalı; bu hâliyle kaydetmedik.',
      rvBaslik: 'Değiştirmek ister misin?', rvAc: 'Notunla yeni sürüm iste', rvNot: 'Neyi değiştirelim?',
      rvNotYer: 'Örn. Kancayı hızlandır, son karede ‘Takip et’ çağrısı daha büyük olsun.', notumuKullan: 'Notumu kullan',
      surumGrup: 'Sürüm', surum: 'Sürüm {n}', surumNotlu: 'Sürüm {n} (notunla)', surumGoster: 'Sürüm {n} gösteriliyor.',
      surumKalir: 'Sürüm {n} hazır kalıyor; yenisi gelince ikisini karşılaştırabilirsin.',
      notKisa: 'Revize için en az 3 karakterlik not yaz.', notUzun: 'Not en çok 500 karakter olabilir.', notUzunCip: 'Seçtiğin hızlı notlarla birlikte not en çok 500 karakter olabilir.',
      notGecersiz: 'Not geçersiz. 3 ile 500 karakter arasında yaz.', puanGecersiz: 'Puan 1 ile 5 arasında olmalı.',
      revize: 'Bu notla revize et', revizeBaslik: 'Notunla revize hazırlanıyor',
      maliyetHak: 'Revize, notunla yeni bir Pro video başlatır ve {n} AI Video hakkı kullanır.',
      maliyetHakYok: 'Revize, notunla yeni bir Pro video başlatır; AI Video hakkından düşmez.', maliyetGunluk: 'Günlük {n} Pro video sınırına sayılır.', maliyetSinirsiz: 'Günlük sınıra sayılmaz (Sınırsız · yönetici).',
      revizeSoru: 'Notunla yeni bir Pro video başlatılsın mı?', revizeTamam: 'Revizeyi başlat', revizeVazgec: 'Vazgeç',
      sonucaDon: 'Sonuca dön',
      oynat: 'Oynat', durdur: 'Durdur', hazirlaniyor: 'Hazırlanıyor…', indir: 'İndir', paylas: 'Paylaş veya planla',
      disaIptal: 'İptal', disaIptalNot: 'Video hazırlama iptal edildi.', sekmeAcik: 'Bu sekmeyi açık tut; arka planda duraklar.', sekmeKayit: 'Bu sekmeyi açık tut: kayıt gerçek zamanlı sürer ({s}), arka planda duraklar.', yuzde: '%{n}',
      ilerlemeAd: 'Video indirmeye hazırlanıyor', indirBasladi: 'İndirme başladı. Başlamadıysa İndir’e yeniden bas.',
      disaYok: 'Bu tarayıcı videoyu dışa aktaramıyor. Chrome ya da Edge ile dene.', disaHata: 'Video hazırlanamadı. Yeniden denemek için İndir’e bas.', disaHataPay: 'Video hazırlanamadı. Yeniden denemek için Paylaş veya planla’ya bas.',
      yayinYok: 'Paylaşım bileşeni yüklenemedi; videoyu indirip elle paylaşabilirsin.', yeni: 'Yeni Pro video',
      diger: 'Diğer', digerAd: 'Diğer işlemler', kapakIndir: 'Kapak görselini indir', kapakIndi: 'Kapak görseli indirildi.',
      kapakYok: 'Kapak görseli hazırlanamadı. Biraz sonra yeniden dene.', kapakOnizYok: 'Önizleme açılmadığı için kapak hazırlanamadı.', baskaBicim: 'Aynı istemle başka biçim',
      kareIndir: 'Kare (1:1) indir · kenarlıklı', yatayIndir: 'Yatay (16:9) indir · kenarlıklı', oranOnizYok: 'Önizleme açılmadığı için bu video hazırlanamadı.',
      oranBasladi: 'İndirme başladı. Başlamadıysa Diğer menüsünden yeniden seç.', disaHataOran: 'Video hazırlanamadı. Yeniden denemek için Diğer menüsünden seç.',
      disaSurer: 'Önce süren hazırlık bitsin; sonra yeniden seç.', sesDegisti: 'Ses değişti; video yeni sesle yeniden hazırlanacak.',
      sesDegistiKart: 'Ses değişti; video yeni sesle yeniden hazırlanacak. Paylaşım kartı kapandı: “Paylaş veya planla” ile yeniden aç, yazdığın açıklama yerinde.',
      sesPaylasimSurer: 'Paylaşım gönderiliyor; bitince sesi değiştirebilirsin.',
      sesEklenemedi: 'Bu tarayıcı videoya müzik ekleyemedi; video sessiz hazırlandı.',
      baskaBicimForm: 'İstemin yerinde; listeden başka bir biçim seç.', oncekiBicim: 'Bu videonun biçimi; başka bir biçim seç.',
      otoPasif: 'Otomatik aynı biçimi yeniden seçebilir; biçimi sen seç.', istemTam: 'Tamamını göster', istemAz: 'Daha az göster',
      isKopyala: 'İş numarasını kopyala', kopyala: 'Kopyala', kopyalandi: 'İş numarası kopyalandı.', kopyalanmadi: 'Kopyalanamadı. İş numaran: {id}',
      ayKalite: 'Kalite {p}', ayTur: '{n} tur', ayTur1: '1 tur', aySahne: '{n} sahne', aySahne1: '1 sahne',
      kareler: 'Sahne kareleri', kareAd: 'Sahne {i}', kareYok: 'Sahne kareleri çizilemedi; önizleme açılmadı.',
      kapatildi: 'Önceki video Projeler’e kaydedildi.', geriAl: 'Geri al', projeler: 'Projeler', sonVideon: 'Son videon',
      silinmis: 'Bu video artık yok; başka bir cihazda silinmiş olabilir.', acilisYukleniyor: 'Kaldığın yer yükleniyor…', yenidenBaslat: 'Yeniden başlat', yenidenNot: 'Yeniden başlatmak günlük Pro sayından düşer.',
      onizlemeAd: 'Pro video önizlemesi', onizlemeHata: 'Önizleme açılamadı. Sayfayı yenileyip yeniden dene.',
    },
    en: {
      baslik: 'Viral Pro', beta: 'beta',
      aciklama: 'Describe the video you want; we’ll pick the viral format, or you can. The AI draws a 15–60 s vertical video, checks it and fixes it if needed.',
      istem: 'What kind of video do you want?', istemYer: 'Example: {x}',
      ornek_beklenti_gercek: 'Month-end at an accounting office: expectation vs reality, as a cartoon. Expected: tidy files, on time. Reality: a bag full of receipts on the last day.',
      ornek_once_sonra: 'Show a cluttered office becoming an efficient workspace, before and after. Include the steps in between: measuring, layout plan, build.',
      ornek_konu: 'Show 3 mistakes clinics often make with appointments, and a quick fix for each.',
      ornek_mit_gercek: 'Explain 3 logistics myths, and the facts, for companies shipping abroad for the first time. Keep the language simple.',
      ornek_karsilastirma: 'Spreadsheets vs inventory software for stock tracking: compare speed, risk of errors and team use. Say who each one suits.',
      ornek_perde_arkasi: 'Go behind the scenes of a jar of jam, from field to shelf: picking fruit, cooking, quality check, packing. Make it warm and appetising.',
      ornek_konu_eski: 'The 4 mistakes sales teams make most on Monday mornings, each with a quick fix; ends with a follow call.',
      ornek_konu2: 'The 3 most common cold email mistakes, each with a quick fix; ends with a follow call.',
      ornek_ikili_sec: 'Pick a cup from 1 to 6: what kind of office type are you this week? A short, funny answer for each cup, ending with a follow call.',
      ornek_sohbet: 'A funny chat between a customer and support: “Where’s my package?” It ends with the fix and a follow call.',
      ornek_burc_izgara: 'What does each zodiac sign do on Monday morning at the office? A short, funny reaction for each.',
      ornek_ilk_ne_gordun: 'What did you see first: a bird, a tree or a face? A short, fun comment for each answer.',
      ornek_test: 'Pick a candle: red, blue or green. Viewers comment their pick; the meaning comes in the next video.',
      ornekBaslik: 'Try:', ornekGrup: 'Try an example', ornekSoru: 'Replace your text with the example?', ornekMetin: 'The text in the field will be removed.',
      ornekTamam: 'Replace with example', ornekVazgec: 'Cancel', ornekYazildi: 'The example is in the field; edit it if you like.', ornekGuncel: 'The example in the field now matches the format you picked.',
      bicim: 'Format', sure: 'Length',
      markaAcik: 'Brand voice on', markaKapali: 'Brand voice off', markaYokOzet: 'No brand voice', markaEksikOzet: 'Brand voice incomplete',
      markaKullan: 'Use my brand voice', markaTon: 'Tone: {t}', markaTonYok: 'No tone picked', markaYasak: '{n} banned words', markaYasakBir: '1 banned word',
      markaYasakYok: 'no banned words', markaYok: 'You haven’t set up a brand voice yet.', markaEksik: 'Your brand voice has no tone or banned words yet.',
      markaOkunuyor: 'Loading your brand voice…', markaOkunamadi: 'We can’t show your brand voice right now; if you’ve set one up, it’s still used.',
      markaDuzenle: 'Edit', markaDuzenleAd: 'Edit brand voice', markaTanimla: 'Set up', markaTanimlaAd: 'Set up brand voice', markaYol: '/en/hesap/setup',
      ton_samimi: 'Friendly', ton_kurumsal: 'Corporate', ton_esprili: 'Witty', ton_ogretici: 'Educational', ton_ilham: 'Inspiring', ton_net: 'Short and clear', ton_veri: 'Data-driven',
      b_konu: 'Topic-led', b_ikili_sec: 'Pick one', b_sohbet: 'Chat', b_burc_izgara: 'Zodiac grid', b_ilk_ne_gordun: 'What did you see first', b_test: 'Candle pick quiz',
      k_liste: 'List', k_hata: 'Common mistake', k_atliyor: 'Skipped step', k_keske: 'I wish I knew', k_karsi_sezgi: 'Counterintuitive', k_gizli_bedel: 'Hidden cost',
      k_kimlik: 'Calls out the audience', k_senaryo: 'Opens on a moment', k_once_sonra: 'Before and after', k_tek_degisiklik: 'One change', k_soru: 'Question', k_kontrol: 'Self-check',
      k_perde_arkasi: 'Behind the scenes', k_karsilastirma: 'Comparison', k_rakam: 'Striking number', k_uyari: 'Warning',
      cip_beklenti_gercek: 'Expect vs reality', cip_once_sonra: 'Before/after', cip_konu: '3 mistakes', cip_mit_gercek: 'Myths', cip_karsilastirma: 'Compare', cip_perde_arkasi: 'Behind the scenes', cip_sohbet: 'Chat', cip_ikili_sec: 'Pick a cup', cip_burc_izgara: 'Zodiac', cip_ilk_ne_gordun: 'First look', cip_test: 'Candle',
      niyetOneri: 'Our suggestion: {b} · {n}; final pick in the plan.', niyetGec: '{n}; {b} may fit better.', bicimGecti: 'Format: {b}.',
      n_konu: 'your prompt reads like a topic to explain', n_ikili_sec: 'your prompt sounds like a pick-one game', n_sohbet: 'your prompt sounds like a text conversation', n_burc_izgara: 'your prompt sounds like a zodiac or character skit',
      n_ilk_ne_gordun: 'your prompt sounds like a perception test', n_test: 'your prompt saves the answer for the next video',
      ny_liste: 'your prompt reads like a list', ny_adim: 'your prompt reads like a step-by-step guide', ny_karsilastirma: 'your prompt reads like a comparison',
      ny_mit_gercek: 'your prompt takes on common beliefs', ny_gun_akisi: 'your prompt describes a day in someone’s life', ny_perde_arkasi: 'your prompt reads like a behind-the-scenes look',
      ny_hikaye: 'your prompt reads like a story', ny_once_sonra: 'your prompt reads like a before and after', ny_pov: 'your prompt is told through someone’s eyes',
      ny_beklenti_gercek: 'your prompt sets expectation against reality',
      ya_liste: 'List', ya_adim: 'Step by step', ya_karsilastirma: 'Comparison', ya_mit_gercek: 'Myth vs. fact', ya_gun_akisi: 'Day in the life',
      ya_perde_arkasi: 'Behind the scenes', ya_hikaye: 'Story', ya_once_sonra: 'Before and after', ya_pov: 'POV', ya_beklenti_gercek: 'Expectation vs. reality',
      yy_liste: '3–6 short points', yy_adim: '3–6 steps in order', yy_karsilastirma: 'a point-by-point comparison', yy_mit_gercek: '2–5 common beliefs and the truth',
      yy_gun_akisi: 'timed moments from morning to evening', yy_perde_arkasi: 'behind-the-scenes moments in stages', yy_hikaye: 'a story with a turn and an outcome',
      yy_once_sonra: 'the before and the after, in order', yy_pov: 'moments seen through one person’s eyes',
      yy_beklenti_gercek: 'one person, hope vs. reality',
      gec_konu: 'Switch to Topic-led', gec_ikili_sec: 'Switch to Pick one', gec_sohbet: 'Switch to Chat', gec_burc_izgara: 'Switch to Zodiac grid', gec_ilk_ne_gordun: 'Switch to What did you see first', gec_test: 'Switch to Candle pick quiz',
      disiBaslik: 'This sounds like a promo for your own product or brand; AI Video does that better.', avAc: 'Open in AI Video', yineDe: 'Use Viral Pro anyway',
      avTasindi: 'Your prompt is now in AI Video.', avKisaldi: 'Your prompt was shortened to AI Video’s {n}-character limit; check the ending.',
      avKopya: 'AI Video is busy with another video; we copied your prompt, paste it into the field.', avTasinmadi: 'AI Video is busy with another video; we couldn’t move your prompt, copy it from here.',
      avSoru: 'Replace the text in AI Video with this prompt?', avMetin: 'The text in the AI Video field will be removed.', avTamam: 'Move prompt', metaOto: '{b} (automatic)',
      notSure: 'It takes 4–8 minutes.', notHak: 'Each Pro video uses {n} AI Video credits.',
      notHakYok: 'It doesn’t use your AI Video credits.',
      notGunluk: 'You can start up to {n} Pro videos a day.', notSinirsiz: 'You have no daily Pro video limit (Unlimited · admin).', notTur: 'The video is revised in up to {n} review rounds.',
      y_konu: 'Gets to the point: a strong hook, a flow that fits your prompt, a follow call at the end.',
      y_konu_yapi: 'Gets to the point: a strong hook, {x}, a follow call at the end.',
      y_ikili_sec: 'Viewers pick one from a grid; the answers follow.',
      y_sohbet: 'A chat screen with message bubbles.',
      y_burc_izgara: '12 characters in one grid, then a reaction from each.',
      y_ilk_ne_gordun: 'One illusion image; the answer depends on what viewers see first.',
      y_test: 'Viewers comment their pick; you start the answer video separately later.',
      bicimOto: 'Automatic (recommended)', bicimOtoKisa: 'Automatic', y_oto: 'We pick the format that best fits your topic; you’ll see which one once the plan is ready.',
      grupHazir: 'Ready formats', grupOyun: 'Game formats', sureAralik: '{a}–{b} s',
      sureEnCok: 'This format allows up to {n} s.', sureEnAz: 'This format needs at least {n} s.', sureArasi: 'This format allows {a} to {b} s.', sureCekildi: 'Length set to {n} s.',
      sayacSinir: '{n} characters left.', sayacTam: 'You’ve reached the limit.',
      basla: 'Start Pro video', istemKisa: 'Write at least 3 characters.', istemUzun: 'You can write up to 2000 characters.',
      bekleBaslik: 'Preparing your Pro video', tur: 'Round {n} / {m}', sahneSay: 'Scene {i} / {n}', sureGecti: '{s} elapsed · usually 4–8 min', sureUzun: '{s} elapsed · taking a bit longer this time',
      iptal: 'Cancel', iptalNot: 'Cancelled. You can start again with a new prompt.',
      kapatUyari: 'Closing the tab pauses the job; reopen Viral Pro and pick it up from Projects where it left off.',
      iptalSoru: 'Cancel this Pro video?', iptalMetin: 'The job stops and cannot pick up where it left off; you would need to start again.', iptalVazgec: 'Keep going', iptalTamam: 'Cancel video',
      iptalSoruArka: 'Stop waiting here?', iptalMetinArka: 'The plan keeps being written on our server and lands in Projects when it’s done; you can pick it up from there. You can’t start a new Pro video until the plan is finished.',
      iptalTamamArka: 'Stop waiting', iptalNotArka: 'The plan is being written in the background; you’ll find it in Projects when it’s done.',
      kapatUyariArka: 'You can close the tab; the plan and scenes keep going on our server, and once the scenes are done the video is ready to watch in Projects. Quality rounds run while the page is open.',
      kapatUyariTur: 'This round’s review finishes on our server; keep the tab open for the next rounds.',
      araBaslik: 'Your Pro video is ready to watch', durumAra: 'Ready to watch', araSurer: 'Quality rounds in progress · {n}/{m}', araSurerSayisiz: 'Quality rounds in progress',
      araNot: 'If you close the tab, the quality rounds pause; the video stays ready to watch.', araAcildi: 'Your Pro video is ready to watch. Quality rounds are in progress; the preview updates after each round.',
      araYenilendi: 'Preview updated after round {n}.', araDurdu: 'Quality rounds stopped; the video is still ready to watch.', araSurdur: 'Resume rounds', araBitti: 'Quality rounds are done.',
      araSonHazir: 'Quality rounds are done; the final version is ready.', araSonGoster: 'Show the final version', araGoster: 'Show the updated version', araSonNot: 'The preview shows the delivered version.',
      iptalMetinArkaSahne: 'The scenes keep being written on our server and the video lands in Projects when they’re done; you can continue the quality rounds from there.',
      iptalNotArkaSahne: 'The scenes are being written in the background; you’ll find the video in Projects when they’re done.',
      planDegisSoruArka: 'Write a new plan?', planDegisMetinArka: 'This video still gets finished on our server and lands in Projects; the new plan starts as a new Pro video.',
      planDegisTamamArka: 'Write a new plan', planDegisNotArka: 'The previous video is still being finished on our server; you’ll find it in Projects.',
      asamaListe: 'Preparation steps', asamaBitti: 'done', a_plan: 'Plan', a_sahne: 'Scenes', a_cizim: 'Drawing', a_inceleme: 'Review',
      planKanca: 'Hook: {k}', planKitle: 'Audience: {x}', planAci: 'Angle: {x}',
      planOto: '(picked automatically)', planSahne: '{n} scenes', planListe: 'Scene plan', planDaha: '+{n} more scenes', planDaha1: '+1 more scene', planSahneNo: 'Scene {i}',
      planHazir: 'Plan ready: {b}, {n} scenes.', planDegistir: 'Change plan', oncekiPlan: 'Previous plan: {ad} · {b}',
      kod: 'Code: {k}', hakVar: 'You have {n} free retry left.', hakYok: 'No free retries are left; you can start a new video from the form.',
      sinirBaslik: 'Today’s Pro video limit is reached', sinirMetin: 'You have used all the Pro videos you can start today.',
      sinirSaat: 'Your limit resets every night at midnight Turkey time (21:00 UTC).', sinirNot: 'Until then, you can keep going with AI Video.', avGec: 'Switch to AI Video',
      tavanBaslik: 'Viral Pro is full for today', tavanMetin: 'Today’s overall Viral Pro capacity is used up. This is not your personal limit, and space may open up later today.',
      tavanSaat: 'Capacity renews every night at midnight Turkey time (21:00 UTC).', devamDene: 'Try resuming',
      yarim: 'Your unfinished video is kept in this browser for 24 hours; when space opens up, reopen Viral Pro and it picks up where it left off.',
      hataBaslik: 'The Pro video could not be completed', tekrar: 'Retry for free', geri: 'Back to the form',
      hbEposta: 'Verify your email first', hbMesgul: 'Another of your Pro videos is in progress', hbRet: 'A video can’t be made from this prompt', hbIstem: 'Check your prompt',
      istemDuzenle: 'Edit your prompt', istemDuruyor: 'Your prompt is still in the form.', mesgulSure: 'You’ll be able to start a new one in 5 minutes at most.',
      hbRetNot: 'This note can’t be used for a revision', retNotMetin: 'Change your note and try again.', hesabaGit: 'Go to Settings',
      ayarGecersiz: 'One of the settings you picked isn’t valid. Reload the page and try again.',
      sonBaslik: 'Your Pro video is ready', taslakBaslik: 'Your Pro video draft is ready', taslakKutu: 'It didn’t fully reach the target quality; showing the best version.',
      taslakTavan: 'This video reached its preparation limit.', taslakTur: 'The video was revised several times but did not reach the target quality.',
      taslakEsik: 'The video did not reach the target quality.', taslakDenetim: 'The video plan did not pass our checks.',
      gelistir: 'Improve with a note',
      dntBaslik: 'The video plan didn’t follow this format’s rules', dntBaslikMarka: 'The video plan didn’t match your brand voice', dntGenel: 'The plan broke one of the format’s structure rules.',
      bicimDegistir: 'Change format', dntForm: 'Try Automatic again or pick a format from the list', dntFormIstem: 'Your prompt is still here.',
      dntFormMarka: 'You can turn off your brand voice here, or change your prompt and try again',
      dnt_secenek: 'The number of choices didn’t fit this format.', dnt_kapak_secenek: 'The opening frame didn’t show every choice.',
      dnt_kapak_baslik: 'The opening frame had no big headline.', dnt_kapanis: 'The ending had no call to follow or comment.',
      dnt_sonraki: 'The ending didn’t say the answer comes in the next video.', dnt_cevap: 'Some choices never got their answer in the video.',
      dnt_test_cevap: 'This format saves the answer for the next video, but it was given here.', dnt_test_sure: 'The video was too long for this format.',
      dnt_burc: 'The text had zodiac signs or emoji; the video draws these instead.', dnt_sohbet: 'There was no chat scene.',
      dnt_mesaj: 'The number of chat messages didn’t fit this format.', dnt_baglanti: 'The text had a link; videos don’t include links.',
      dnt_karakter: 'The text had characters that can’t go in a video.', dnt_uzun: 'One of the texts was too long for this format.',
      dnt_secilen: 'The plan wasn’t in the format or language you picked.', dnt_sahne: 'The number of scenes was outside the limits.',
      dnt_sure: 'The scene lengths didn’t add up to the video length.', dnt_bicim_izinsiz: 'Automatic picked a format it can’t use yet.',
      dnt_karakter_eksik: 'Some choices weren’t tied to a character.', dnt_karakter_sahne: 'There weren’t enough scenes where the characters react.',
      dnt_yasak: 'The text used one of your brand voice’s banned words. It’s checked again when you retry.',
      dnt_konu_secenek: 'Topic-led videos have no choices, but the plan added some.', dnt_madde_sayisi: 'The plan had too few or too many points for this kind of video.',
      dnt_madde_baslik: 'Some points had no on-screen heading.', dnt_kanit: 'The plan had more than one number scene; this format allows one.',
      dnt_oyun: 'The opening read like a pick-one game; topic-led videos get straight to the topic.',
      dnt_uydurma_oran: 'The plan had a percentage we couldn’t back with a source; we don’t put unsourced figures in a video.',
      dnt_uydurma_rakam: 'The plan had a number we couldn’t back with a source; we don’t put unsourced figures in a video.',
      dnt_uydurma_ikisi: 'The plan had percentages and numbers we couldn’t back with a source; we don’t put unsourced figures in a video.',
      dntBaslikRakam: 'The video plan had an unsourced figure',
      dntRakamEk: 'On the free retry, we ask for wording like “most teams” instead of figures without a source; figures in your prompt can be used.',
      dntFormRakam: 'Edit your prompt and start again', dntFormRakamMetin: 'If you want a figure in the video, write it in your prompt yourself; figures in your prompt can be used.',
      dnt_kanca_giris: 'The video opened with a greeting or “in this video”; the first second should get straight to the point.',
      dnt_kanca_yem: 'The title or opening asked viewers to like or follow, or promised going viral; calls to action belong in the ending.',
      dnt_baslik_uzun: 'The title was too long to read at a glance; it should be 9 words and 60 characters at most.',
      dnt_deger_uzun: 'One of the point or answer texts was too long to read on screen; it should be 60 characters at most.',
      dnt_konu_kopuk: 'The plan drifted from your topic; the key words from your prompt barely appeared in the video.',
      dnt_baslik_vaat: 'The title or opening promised only one part of the video you asked for, not the whole thing.',
      dnt_yapi_istek: 'The plan didn’t follow the kind of story you asked for; it used a different structure.',
      dnt_an_sayisi: 'The number of moments didn’t fit the video length.', dnt_an_saat: 'Some moments had no time on them.',
      dnt_an_saat_sira: 'The times didn’t move forward in order.', dnt_an_kapsam: 'The moments covered only a short part of the day; a day in the life should span at least 6 hours.',
      dnt_an_karakter: 'The main character was missing from most of the moments.', dnt_an_once_sonra: 'The before and after parts were missing or out of order.',
      dnt_an_beklenti: 'Expectation and reality weren’t paired with the same person, or the ending had no fix.',
      dnt_yapi_rol: 'Some scenes were missing a text they need, like a title, a time or a short line.',
      dnt_yapi_sayac: 'This kind of story has no number scene, but the plan added one.',
      dntBaslikMetin: 'The video plan’s text didn’t meet our quality rules', dntMetinEk: 'On the free retry, the plan is rewritten to follow these rules.',
      dntFormMetin: 'Make your prompt clearer and start again', dntFormMetinAcik: 'Say the topic and who it’s for in one sentence, and the plan stays on topic.',
      dntFormKalite: 'You can start again from the form', dntFormKaliteMetin: 'The issue was in the plan’s text, not your prompt; the new plan writes the title and texts to these rules.',
      dntBaslikYapi: 'The video plan didn’t fully follow the story you asked for', dntYapiEk: 'On the free retry, the plan is rewritten in the same structure, following these rules.',
      dntFormYapiMetin: 'Your prompt is still here. Spell out the structure you want (hour by hour, before and after) and the plan follows it.',
      aKaynak: 'Sources', kaynakYeni: ' (opens in a new tab)', kaynakAd: 'Source {n}',
      yzEtiket: 'Add an “AI-generated data” note to the video', yzYardim: 'The note appears in small type on the closing scene.', yzNot: 'AI-generated data',
      yzAcildi: 'Note added; the preview shows the closing scene.', yzAcildiSonra: 'Note added; it’ll show on the closing scene.', yzKapandi: 'Note removed.', yzDegisti: 'The note changed; the video will be prepared again.',
      yzDegistiKart: 'The note changed; the video will be prepared again. The share card closed: open it again with “Share or schedule”, your caption is kept.',
      yzPaylasimSurer: 'Your post is being sent; you can change the note once it’s done.',
      durumHazir: 'Ready', durumTaslak: 'Draft', hazirNeden: 'Passed the quality check', duzenlendi: 'Edited',
      aMetin: 'Text', aMetinDuzen: 'Edited by hand; the quality score is for the original text', yedekNot: 'Most scenes use a backup drawing', ozetSure: '{n} s',
      geriTurNot: 'Round {n}; later rounds scored lower.', ayrinti: 'Details',
      aNeden: 'Why it’s a draft', aIs: 'Job ID', aBicim: 'Format', aKanca: 'Hook', aSahne: 'Scenes', aSure: 'Length', aTur: 'Revision round', aYedek: 'Scenes finished with a backup drawing', aIstem: 'Prompt',
      aPuan: 'Quality score', puanDeger: '{p} (target {e})', turDeger: '{n} / {m}', aGeriTur: 'Version shown',
      gbBaslik: 'How is this video?', gbYildiz: 'Video rating', yildiz: '{n} of 5 stars', gbNot: 'Your note (optional)', sayac: '{n} / {m}',
      gbNotYer: 'What did you like, and what should change?', gbCip: 'Quick notes',
      cipTempo: 'Faster pacing', cipKisa: 'Shorten the text', cipRenk: 'More vivid colors', cipKanca: 'Stronger hook',
      gbTamam: 'Saved.', gbHata: 'Your feedback couldn’t be saved', gbYeniden: 'Try again',
      gbPuanKisa: 'Your rating is saved. The note will be saved once it has at least 3 characters.', gbPuanUzun: 'Your rating is saved. The note is over 500 characters, so it wasn’t saved.',
      gbKalir: 'Your earlier feedback stays saved.', notKisaKayit: 'The note needs at least 3 characters; we haven’t saved it like this.',
      rvBaslik: 'Want to change something?', rvAc: 'Ask for a new version with your note', rvNot: 'What should we change?',
      rvNotYer: 'E.g. Speed up the hook and make the follow prompt on the last frame bigger.', notumuKullan: 'Use my note',
      surumGrup: 'Version', surum: 'Version {n}', surumNotlu: 'Version {n} (with your note)', surumGoster: 'Showing version {n}.',
      surumKalir: 'Version {n} stays ready; you can compare both when the new one arrives.',
      notKisa: 'Write a note of at least 3 characters to revise.', notUzun: 'The note can be up to 500 characters.', notUzunCip: 'Together with the quick notes you picked, the note can be up to 500 characters.',
      notGecersiz: 'The note is not valid. Write between 3 and 500 characters.', puanGecersiz: 'The rating must be between 1 and 5.',
      revize: 'Revise with this note', revizeBaslik: 'Preparing a revision with your note',
      maliyetHak: 'Revising starts a new Pro video with your note and uses {n} AI Video credits.',
      maliyetHakYok: 'Revising starts a new Pro video with your note; it does not use AI Video credits.', maliyetGunluk: 'It counts toward your daily limit of {n} Pro videos.', maliyetSinirsiz: 'It doesn’t count toward a daily limit (Unlimited · admin).',
      revizeSoru: 'Start a new Pro video with your note?', revizeTamam: 'Start revision', revizeVazgec: 'Cancel',
      sonucaDon: 'Back to the result',
      oynat: 'Play', durdur: 'Stop', hazirlaniyor: 'Preparing…', indir: 'Download', paylas: 'Share or schedule',
      disaIptal: 'Cancel', disaIptalNot: 'Video preparation was cancelled.', sekmeAcik: 'Keep this tab open or the export pauses.', sekmeKayit: 'Keep this tab open: recording runs in real time ({s}) and pauses in the background.', yuzde: '{n}%',
      ilerlemeAd: 'Preparing the video for download', indirBasladi: 'Download started. If it did not, press Download again.',
      disaYok: 'This browser cannot export the video. Try Chrome or Edge.', disaHata: 'The video could not be prepared. Press Download to try again.', disaHataPay: 'The video could not be prepared. Press Share or schedule to try again.',
      yayinYok: 'The sharing component did not load; download the video and share it manually.', yeni: 'New Pro video',
      diger: 'More', digerAd: 'More actions', kapakIndir: 'Download cover image', kapakIndi: 'Cover image downloaded.',
      kapakYok: 'The cover image could not be prepared. Try again in a moment.', kapakOnizYok: 'The cover image could not be prepared because the preview did not open.', baskaBicim: 'Same prompt, another format',
      kareIndir: 'Download square (1:1) · with borders', yatayIndir: 'Download landscape (16:9) · with borders', oranOnizYok: 'This video can’t be prepared because the preview didn’t open.',
      oranBasladi: 'Download started. If it didn’t, pick it again from More.', disaHataOran: 'The video couldn’t be prepared. Pick it again from More to retry.',
      disaSurer: 'Let the current preparation finish, then pick it again.', sesDegisti: 'Sound changed; the video will be prepared again with it.',
      sesDegistiKart: 'Sound changed; the video will be prepared again with it. The share card closed: open it again with “Share or schedule”, your caption is kept.',
      sesPaylasimSurer: 'Your post is being sent; you can change the sound once it’s done.',
      sesEklenemedi: 'This browser couldn’t add music, so the video is silent.',
      baskaBicimForm: 'Your prompt is kept; pick another format from the list.', oncekiBicim: 'This video’s format; pick another one.',
      otoPasif: 'Automatic might pick the same format again; choose one yourself.', istemTam: 'Show all', istemAz: 'Show less',
      isKopyala: 'Copy job ID', kopyala: 'Copy', kopyalandi: 'Job ID copied.', kopyalanmadi: 'Couldn’t copy. Your job ID: {id}',
      ayKalite: 'Quality {p}', ayTur: '{n} rounds', ayTur1: '1 round', aySahne: '{n} scenes', aySahne1: '1 scene',
      kareler: 'Scene frames', kareAd: 'Scene {i}', kareYok: 'The scene frames could not be drawn; the preview did not open.',
      kapatildi: 'Previous video saved to Projects.', geriAl: 'Undo', projeler: 'Projects', sonVideon: 'Your last video',
      silinmis: 'This video no longer exists; it may have been deleted on another device.', acilisYukleniyor: 'Loading where you left off…', yenidenBaslat: 'Start again', yenidenNot: 'Starting again counts toward your daily Pro limit.',
      onizlemeAd: 'Pro video preview', onizlemeHata: 'The preview could not open. Reload the page and try again.',
    },
  };
  /* biçim beta mı: sunucu listesi (B.beta) ya da istemci üst verisi (P.bicimBilgi(id).beta === true); bilinmeyen biçim beta değil */
  function betaMi(b, B, P) {
    if (B && Array.isArray(B.beta) && B.beta.indexOf(b) >= 0) return true;
    let u = null;
    try { u = P && typeof P.bicimBilgi === 'function' ? P.bicimBilgi(b) : null; } catch (e) { u = null; }
    return !!u && u.beta === true;
  }
  /* AX11 C06-4 (O16): kullanıcıya görünen kod. İç kod (sürücü/sunucu) yalnız data-kod'da kalır; satır "Kod: VP-ARZ" (AI Video "Kod: AV-503"
     kalıbıyla eş). Sayısal olanlar HTTP karşılığı, ötekiler üç harf; bilinmeyen kod yanıtın HTTP durumuyla (4xx/5xx: VP-401, VP-429…;
     destekle paylaşılan kod hatayı ayırır), o da yoksa genel (VP-000) gibi görünür; ham kod hiç görünmez. */
  const KOD = { genel: 'VP-000', ariza: 'VP-ARZ', server: 'VP-500', ag: 'VP-AG', quota: 'VP-429', bad_input: 'VP-400', login_required: 'VP-401',
    email_unverified: 'VP-403', not_found: 'VP-404', pro_mesgul: 'VP-409', kilit: 'VP-423', migration_pending: 'VP-503', llm_busy: 'VP-M01',
    llm_timeout: 'VP-M02', llm_fail: 'VP-M03', refused: 'VP-M04', imza: 'VP-IMZ', temas: 'VP-CIZ', durum: 'VP-DRM', tur_sira: 'VP-TUR',
    suruyor: 'VP-SRY', adim_suruyor: 'VP-ADM', deneme_yok: 'VP-DNM', sahne_yok: 'VP-SHN', tavan_video: 'VP-TVV', pro_gunluk: 'VP-GUN', tavan: 'VP-TVN',
    denetim: 'VP-DNT', liste: 'VP-LST' };
  const kodGor = (k, http) => (Object.prototype.hasOwnProperty.call(KOD, k) ? KOD[k] : Number.isInteger(http) && http >= 400 && http <= 599 ? 'VP-' + http : KOD.genel);
  /* vpux23 (Y4): denetim ihlal kodu (sunucu proDenetle, aivideo-pro-sema.js) → insan dili METIN anahtarı. Aynı cümleye düşen kodlar bir
     kez yazılır, en çok 2 cümle. Önce tabloda karşılığı olan (somut) cümleler toplanır: sunucu şema düzeyi kodları (enum, renk…) biçim
     kurallarından önce yazdığı için genel cümle somut nedeni düşürmesin; genel cümle yalnız hiç somut neden yoksa (inceleme 2). Ham kod
     hiç görünmez. */
  const DENETIM_KOD = { secenek_sayisi: 'dnt_secenek', kapak_tum_secenek: 'dnt_kapak_secenek', kapak_baslik: 'dnt_kapak_baslik',
    kapanis_cta: 'dnt_kapanis', sonraki_video_cta: 'dnt_sonraki', cevap_yok: 'dnt_cevap', test_cevap_var: 'dnt_test_cevap',
    test_sure: 'dnt_test_sure', burc_isaret: 'dnt_burc', sohbet_sahnesi_yok: 'dnt_sohbet', mesaj_sayisi: 'dnt_mesaj',
    baglanti: 'dnt_baglanti', etiket: 'dnt_karakter', kod: 'dnt_karakter', kontrol: 'dnt_karakter', uzun: 'dnt_uzun',
    secilen_degil: 'dnt_secilen', sahne_sayisi: 'dnt_sahne', toplam: 'dnt_sure', bicim_izinsiz: 'dnt_bicim_izinsiz',
    karakter_eksik: 'dnt_karakter_eksik', karakter_sahne_sayisi: 'dnt_karakter_sahne',   // vpux211 (B2.4b): burç ızgarası kuralları
    yasak_kelime: 'dnt_yasak',   // vpux219: marka sesinin yasak kelimesi
    konu_secenek: 'dnt_konu_secenek', madde_sayisi: 'dnt_madde_sayisi', madde_baslik: 'dnt_madde_baslik', kanit_cok: 'dnt_kanit', oyun_kalibi: 'dnt_oyun',   // vpux31a: konu biçimi
    uydurma_oran: 'dnt_uydurma_oran', uydurma_rakam: 'dnt_uydurma_rakam',   // vpux32c/32d: kaynaksız oran / rakam (D1)
    kanca_giris: 'dnt_kanca_giris', kanca_yem: 'dnt_kanca_yem', baslik_uzun: 'dnt_baslik_uzun', deger_uzun: 'dnt_deger_uzun',
    konu_kopuk: 'dnt_konu_kopuk',   // vpux39: kanca ve metin kalite kuralları (yalnız yeni işler; sunucu PRO_KALITE_KOD)
    /* vpux42: anlatı yapısı kuralları (sunucu vpux41 YAPI_KURAL, yapi_istek_disi, baslik_vaat; yalnız kural 3 işleri) */
    baslik_vaat: 'dnt_baslik_vaat', yapi_istek_disi: 'dnt_yapi_istek', an_sayisi: 'dnt_an_sayisi', an_saat: 'dnt_an_saat', an_saat_sira: 'dnt_an_saat_sira',
    an_kapsam: 'dnt_an_kapsam', an_karakter: 'dnt_an_karakter', an_once_sonra: 'dnt_an_once_sonra', an_beklenti: 'dnt_an_beklenti', yapi_rol: 'dnt_yapi_rol', yapi_sayac: 'dnt_yapi_sayac' };
  const DENETIM_GOSTER = 2;
  /* vpux32d: iki rakam kodu birlikteyse birbirine çok benzeyen iki cümle yerine tek birleşik cümle (ilkinin yerinde) */
  const RAKAM_KOD = ['uydurma_oran', 'uydurma_rakam'];
  function denetimMetinleri(kodlar, M) {
    const L = Array.isArray(kodlar) ? kodlar : [];
    const ikisi = RAKAM_KOD.every(k => L.indexOf(k) >= 0);
    const o = [];
    L.forEach(k => {
      let x = typeof k === 'string' && Object.prototype.hasOwnProperty.call(DENETIM_KOD, k) ? M[DENETIM_KOD[k]] : '';
      if (x && ikisi && RAKAM_KOD.indexOf(k) >= 0) x = M.dnt_uydurma_ikisi;
      if (x && o.indexOf(x) < 0 && o.length < DENETIM_GOSTER) o.push(x);
    });
    return o.length ? o : [M.dntGenel];
  }
  /* vpux32d: plan yalnız kaynaksız rakama takıldıysa sorun biçimde değil: başlık rakamı söyler, öneri "Ücretsiz yeniden dene" (yeni denemede
     rakam kuralı yine çalışır), ikinci yol "Forma dön" ("Biçimi değiştir" değil) */
  const yalnizRakamMi = kodlar => Array.isArray(kodlar) && kodlar.length > 0 && kodlar.every(k => RAKAM_KOD.indexOf(k) >= 0);
  /* vpux39: plan yalnız metin kalitesine (kanca, başlık/cevap uzunluğu, konu kopukluğu; yanında kaynaksız rakam da olabilir) takıldıysa sorun
     biçimde değil: başlık metni söyler, hak varken ek satır ücretsiz denemenin ne yapacağını söyler, ikinci düğme "Forma dön" (odak istemde).
     vpux42: başlık sadakati (baslik_vaat) da metin kalitesidir (sunucu başlığı gizlemez: BASLIK_GIZLEMEZ = PRO_KALITE_KOD + PRO_ISTEK_KOD; parite testi) */
  const KALITE_KOD = ['kanca_giris', 'kanca_yem', 'baslik_uzun', 'deger_uzun', 'konu_kopuk', 'baslik_vaat'];
  const yalnizMetinMi = kodlar => Array.isArray(kodlar) && kodlar.some(k => KALITE_KOD.indexOf(k) >= 0) &&
    kodlar.every(k => KALITE_KOD.indexOf(k) >= 0 || RAKAM_KOD.indexOf(k) >= 0);
  /* vpux42 inceleme 2: plan yalnız anlatı yapısının kurallarına (sunucu vpux41: an sayısı/saati/sırası/kapsamı/karakteri, öncesi-sonrası,
     yapı rolleri, sayı sahnesi, istenen yapıdan sapma; yanında metin kalitesi ya da kaynaksız rakam olabilir) takıldıysa biçimi değiştirmek
     çözmez (Otomatik yine aynı yapıya daralır): başlık istediği anlatımı söyler, hak varken ek satır ücretsiz denemenin aynı anlatımla
     yeniden yazacağını söyler, ikinci düğme "Forma dön" (odak istemde; form anlatımı istemde açık yazma ipucu verir). */
  const YAPI_KOD = ['an_sayisi', 'an_saat', 'an_saat_sira', 'an_kapsam', 'an_karakter', 'an_once_sonra', 'an_beklenti', 'yapi_rol', 'yapi_sayac', 'yapi_istek_disi'];
  const yalnizYapiMi = kodlar => Array.isArray(kodlar) && kodlar.some(k => YAPI_KOD.indexOf(k) >= 0) &&
    kodlar.every(k => YAPI_KOD.indexOf(k) >= 0 || KALITE_KOD.indexOf(k) >= 0 || RAKAM_KOD.indexOf(k) >= 0);
  const denetimMi = r => !!r && r.durum === 'taslak' && r.taslak_neden === 'denetim';
  /* vpux32d (YOL §6 D1): sonuç Ayrıntılar'ındaki "Kaynaklar". proje.kaynaklar [{ metin, sayi, kaynak_url, kaynak_ad }] sunucunun alanı
     (aivideo-pro-olgu.js kaynakKur). Gösterilen: yalnız https bağlantısı (kimlik bilgisiz, ≤ 2048), ad kaynak_ad (boşsa "Kaynak n"); URL
     metin olarak hiç görünmez. Metni Düzelt (/pro/metin) ile rakamı videodan silinen kaynak süzülür: olgunun sayısı (ve metnindeki 10'dan
     büyük, yıl olmayan sayılar; sunucu olguSayilari) görünür metinde (başlık, sahne metinleri, seçenek etiketleri, kapanış) geçmeli; sıra
     bağlamındaki 1…madde sayısı sayılmaz. Sayı okuma sunucu metinSayilari ile aynı (saat, noktalı saat, 7/24, oran; yıl kuralında "2000
     müşteri" / "1999 TL" yıl değil). Tek fark: sunucu kaynakKur seslendirmeyi de tarar; Viral Pro'da seslendirme ne duyulur ne görünür,
     bu yüzden yalnız seslendirmede geçen rakamın kaynağı gösterilmez (bilinçli; test). En çok 8. */
  const KAYNAK_MAX = 8, KAYNAK_URL_MAX = 2048;
  function httpsAdres(u) {
    if (typeof u !== 'string' || !u || u.length > KAYNAK_URL_MAX || typeof URL !== 'function') return '';
    let x = null;
    try { x = new URL(u); } catch (e) { return ''; }
    return x.protocol === 'https:' && x.hostname && !x.username && !x.password ? x.href : '';
  }
  const SAAT_RE = /(?<![\p{L}\d])\d{1,2}:\d{2}(?!\d)/gu;
  const SABIT_RE = /(?<![\p{L}\d])(?:7\/24|24\/7|1:1|80\/20|1[- ]on[- ]1)(?![\d\p{L}])/giu;
  const NOKTA_SAAT_RE = /(?<![\p{L}\d.,%])(\d{1,2})\.(\d{2})(?![\d.,])/gu;
  const SAAT_ON_RE = /(?:\b(?:saat|sabah|öğle|ogle|öğleden sonra|akşam|aksam|gece|at|by|until|from)\s*|\d{1,2}[.:]\d{2}\s*[-–—]\s*)$/iu;
  const SAAT_ARD_RE = /^(?:[\u0027’](?:d[ae]|t[ae]|d[ae]n|t[ae]n|y?[ae]|e kadar|a kadar)(?!\p{L})|\s+(?:d[ae]|t[ae])(?!\p{L})|\s*(?:am|pm|a\.m\.|p\.m\.)(?!\p{L})|\s*[-–—]\s*\d{1,2}[.:]\d{2}(?!\d))/iu;
  function noktaSaat(t) {   // Türkçe "10.00'da", "saat 09.30": saat, sayı değil (sunucuyla aynı; \u0027 = kesme, lint dize sayacı için)
    if (t.indexOf('.') < 0) return t;
    return t.replace(NOKTA_SAAT_RE, (m, sa, dk, i) => (Number(sa) <= 23 && Number(dk) <= 59
      && (SAAT_ON_RE.test(t.slice(Math.max(0, i - 24), i)) || SAAT_ARD_RE.test(t.slice(i + m.length, i + m.length + 12))) ? ' '.repeat(m.length) : m));
  }
  const SAYI_RE = /(?<![\p{L}\d.,])\d+(?:[.,]\d+)*/gu;
  const ORAN_ON_RE = /(?:%|\b[yY][üu]zde|\bYÜZDE)\s*$/u, ORAN_ARD_RE = /^\s*(?:%|percent\b|per cent\b|pct\b)/iu;
  const YIL_DEGIL_ARD_RE = /^\s*(?:TL|₺|USD|EUR|GBP|\$|€|£|lira|dolar|euro|bin(?!\p{L})|milyon|milyar|k(?!\p{L})|x(?!\p{L})|adet|kişi|kisi|müşteri|musteri|firma|şirket|sirket|çalışan|calisan|kullanıcı|kullanici|takipçi|takipci|lead|people|users?(?!\p{L})|customers?|clients?|companies|firms|employees|followers|leads?(?!\p{L})|dk(?!\p{L})|dakika|saniye|sn(?!\p{L})|gün|gun(?!\p{L})|hafta|ay(?!\p{L})|minutes?|hours?|days?|weeks?|months?|seconds?|km|kg)/iu;
  const YIL_DEGIL_ON_RE = /(?:[$€£₺]|\b(?:TL|USD|EUR))\s*$/u;
  const SIRA_ON_RE = /(?:#|\b(?:ad[ıi]m|madde|step|tip|no\.?))\s*$/iu;
  const SIRA_ARD_RE = /^(?:[.)](?!\d)|\/\d|['’]?(?:inci|[ıi]nc[ıi]|uncu|üncü|nc[ıiuü]|st|nd|rd|th)(?!\p{L}))/iu;
  const sayiAnahtar = n => String(Math.round(n * 1e6) / 1e6);
  function sayiYorum(t) {   // "10.000" → [10000, 10]; "4,5" → [4.5]; "12" → [12]
    const ay = t.match(/[.,]/g);
    if (!ay) return [Number(t)];
    const d = [], g = t.split(/[.,]/);
    if (g[0].length <= 3 && g.slice(1).every(x => x.length === 3)) d.push(Number(g.join('')));
    if (ay.length === 1) d.push(Number(t.replace(',', '.')));
    return d.filter(Number.isFinite);
  }
  function metinSayilari(s) {
    if (typeof s !== 'string' || !/\d/.test(s)) return [];
    const t = noktaSaat(s.replace(SAAT_RE, ' ').replace(SABIT_RE, ' ')), l = [];
    for (const m of t.matchAll(SAYI_RE)) {
      const d = sayiYorum(m[0]);
      if (!d.length) continue;
      const on = t.slice(Math.max(0, m.index - 8), m.index), ard = t.slice(m.index + m[0].length, m.index + m[0].length + 12);
      const oran = ORAN_ON_RE.test(on) || ORAN_ARD_RE.test(ard);
      l.push({ d, sira: SIRA_ON_RE.test(on) || SIRA_ARD_RE.test(ard) || t.trim() === m[0],
        yil: !oran && d.length === 1 && /^(?:19|20)\d\d$/.test(m[0]) && !YIL_DEGIL_ARD_RE.test(ard) && !YIL_DEGIL_ON_RE.test(on) });
      if (l.length >= 64) break;
    }
    return l;
  }
  function kaynaklar(proje) {
    const p = proje && typeof proje === 'object' ? proje : null;
    const K = p && Array.isArray(p.kaynaklar) ? p.kaynaklar.filter(x => x && typeof x === 'object').slice(0, KAYNAK_MAX) : [];
    if (!K.length) return [];
    const S = Array.isArray(p.sahneler) ? p.sahneler.filter(x => x && typeof x === 'object').slice(0, 24) : [];
    /* vpux42: sıra bağlamındaki 1…n'in üst sınırı değer sahnesi sayısı (madde ya da an; sunucu proSahneVeri adet ile aynı) */
    const ust = Math.max(1, S.filter((x, i) => (x.duzen === 'madde' || x.duzen === 'an') && i > 0 && i < S.length - 1).length);
    const metin = [p.baslik, p.kapanis];
    (Array.isArray(p.secenekler) ? p.secenekler : []).forEach(x => { if (x && typeof x === 'object') metin.push(x.etiket); });
    S.forEach(x => (Array.isArray(x.metinler) ? x.metinler.slice(0, 16) : []).forEach(m => { if (m && typeof m === 'object') metin.push(m.metin); }));
    const gecen = new Set();
    metin.forEach(x => metinSayilari(x).forEach(n => {
      if (n.sira && n.d.length === 1 && Number.isInteger(n.d[0]) && n.d[0] >= 1 && n.d[0] <= ust) return;
      n.d.forEach(v => gecen.add(sayiAnahtar(v)));
    }));
    const olguSayi = o => [sayiAnahtar(o.sayi)].concat(...metinSayilari(typeof o.metin === 'string' ? o.metin : '')
      .filter(n => !n.yil && n.d[0] > 10).map(n => n.d.map(sayiAnahtar)));
    const o = [];
    K.forEach(x => {
      if (!(typeof x.sayi === 'number' && Number.isFinite(x.sayi)) || !olguSayi(x).some(k => gecen.has(k))) return;
      const url = httpsAdres(x.kaynak_url);
      if (!url) return;
      o.push({ ad: typeof x.kaynak_ad === 'string' ? x.kaynak_ad.replace(/\s+/g, ' ').trim().slice(0, 120) : '', url,
        metin: typeof x.metin === 'string' ? x.metin.replace(/\s+/g, ' ').trim().slice(0, 300) : '' });
    });
    return o;
  }
  /* vpux32d (YOL §6 D1): "Yapay zekâ verisidir" notu. Varsayılan kapalı; seçim iş başına bu tarayıcıda (localStorage smc-vp-yz: [[is_id, 0|1]],
     en yenisi sonda, en çok YZ_MAX iş). Not tarayıcıda çizilir (önizleme, sahne kareleri, İndir, Paylaş, Editör/Kütüphane'ye giden video,
     kenarlıklı oranlar): sunucu alanı gerekmez. Revize / ücretsiz tekrar sonucunda kayıt yoksa kaynağın seçimi geçer. */
  const YZ_DEPO = 'smc-vp-yz', YZ_MAX = 60, YZ_ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
  function yzListe(depo) {
    let l = null;
    try { l = depo ? JSON.parse(depo.getItem(YZ_DEPO) || '[]') : []; } catch (e) { l = []; }
    return (Array.isArray(l) ? l : []).filter(x => Array.isArray(x) && typeof x[0] === 'string' && YZ_ID_RE.test(x[0]) && (x[1] === 0 || x[1] === 1)).slice(-YZ_MAX);
  }
  /* → true | false | null (kayıt yok) */
  function yzOku(depo, id) {
    if (typeof id !== 'string' || !YZ_ID_RE.test(id)) return null;
    const x = yzListe(depo).filter(y => y[0] === id).pop();
    return x ? x[1] === 1 : null;
  }
  function yzYaz(depo, id, acik) {
    if (!depo || typeof id !== 'string' || !YZ_ID_RE.test(id)) return;
    const l = yzListe(depo).filter(y => y[0] !== id);
    l.push([id, acik ? 1 : 0]);
    try { depo.setItem(YZ_DEPO, JSON.stringify(l.slice(-YZ_MAX))); } catch (e) { /* dolu ya da kapalı */ }
  }
  /* notCiz(ctx, k, metin, zemin): kapanış sahnesinin üstüne küçük not. k = 9:16 karenin dikdörtgeni (kenarlıklıda iç kare). Güvenli alanın
     alt kenarına (1670/1920) oturan hap: zemin rengi %85, ince çerçeve, yazı zeminle kontrastlı (göreli parlaklık < 0,19 ise beyaz, değilse
     #111; ikisinin kontrastı bu noktada eşit); boy kısa
     kenarın %2,8'i (1080'de 30 px), en geniş güvenli alan (yanlarda 72/1080). AI Video'nun "Temsili veri" rozetiyle aynı dil. */
  const NOT_ALT = 1670 / 1920, NOT_YAN = 72 / 1080, NOT_PX = 0.028;
  function renkRgb(c) {
    const m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(c || '').trim());
    if (!m) return [22, 24, 29];
    const h = m[1].length === 3 ? m[1].split('').map(x => x + x).join('') : m[1];
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  }
  const parlak = c => { const v = renkRgb(c).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
  function notCiz(ctx, k, metin, zemin) {
    if (!ctx || !k || !(k.w > 0) || !(k.h > 0) || typeof metin !== 'string' || !metin) return false;
    const z = renkRgb(zemin), koyu = parlak(zemin) < 0.19, yazi = koyu ? '#ffffff' : '#111111';
    const px = Math.max(4, Math.round(Math.min(k.w, k.h * 9 / 16) * NOT_PX)), ic = px * 0.6, yh = Math.round(px * 1.9);
    ctx.save();
    ctx.font = '600 ' + px + 'px "Manrope", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const enG = k.w * (1 - 2 * NOT_YAN), gw = Math.min(enG, ctx.measureText(metin).width + ic * 2);
    const x = k.x + (k.w - gw) / 2, y = k.y + k.h * NOT_ALT - yh;
    ctx.fillStyle = 'rgba(' + z.join(',') + ',0.85)';
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, gw, yh, yh / 2); else ctx.rect(x, y, gw, yh);
    ctx.fill();
    ctx.strokeStyle = koyu ? 'rgba(255,255,255,0.35)' : 'rgba(17,17,17,0.35)';
    ctx.lineWidth = Math.max(1, px * 0.06);
    ctx.stroke();
    ctx.fillStyle = yazi;
    ctx.fillText(metin, x + gw / 2, y + yh / 2, gw - ic * 2);
    ctx.restore();
    return true;
  }
  /* vpux26: biçim "Otomatik" = sunucuya bicim 'oto' (model izinli listeden seçer, vpux25). Açılış seçimi: istenen (dönüş ya da son biçim)
     listedeyse o, değilse Otomatik (B1.7: listede yoksa varsayılana düşer). */
  const OTO = 'oto';
  const baslangicBicim = (iste, bicimler) => (iste === OTO || (Array.isArray(bicimler) && bicimler.indexOf(iste) >= 0) ? iste : OTO);
  /* izinli süreler: SmcAvPro.bicimBilgi(b).sure (vpux25 matrisi) ∩ sunucunun süre listesi; Otomatik, bilinmeyen biçim, üst verisi
     olmayan eski çekirdek ya da kesişim boşsa sunucunun bütün listesi (seçim hiç kilitlenmez; sunucu yine en yakına çeker) */
  function izinliSure(b, sureler, P) {
    const tum = (Array.isArray(sureler) ? sureler : []).slice();
    if (b === OTO || !P || typeof P.bicimBilgi !== 'function') return tum;
    let u = null;
    try { u = P.bicimBilgi(b); } catch (e) { u = null; }
    const l = u && Array.isArray(u.sure) ? tum.filter(n => u.sure.indexOf(n) >= 0) : [];
    return l.length ? l : tum;
  }
  const enYakin = (n, l) => (l.length ? l.reduce((a, x) => (Math.abs(x - n) < Math.abs(a - n) ? x : a), l[0]) : n);   // eşitlikte kısa olan
  /* süre gerekçesi: yalnız üst sınır → "en çok", yalnız alt sınır → "en az", ikisi → "arası"; kısıt yoksa boş */
  function sureNedeni(l, sureler, M) {
    const t = Array.isArray(sureler) ? sureler : [];
    if (!l.length || !t.length || l.length === t.length) return '';
    const a = Math.min.apply(null, l), b = Math.max.apply(null, l), ta = Math.min.apply(null, t), tb = Math.max.apply(null, t);
    const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o[k] != null ? String(o[k]) : ''));
    return a > ta && b < tb ? f(M.sureArasi, { a, b }) : b < tb ? f(M.sureEnCok, { n: b }) : a > ta ? f(M.sureEnAz, { n: a }) : '';
  }
  /* vpux28 (G16/N2.1): yönetmen planından kartın verisi. Satır metni sahnenin ilk görünür metni (öncelik: başlık, cevap, balon, gelen/giden
     mesaj, seçenek, alt yazı, çağrı), yoksa "Sahne n"; tek satır, en çok PLAN_HARF kod noktası (fazlası …). En çok PLAN_SATIR satır; kalanı
     "+n sahne daha". Süre proje.sure_ms'ten (yoksa sahne sürelerinin toplamı), saniyeye yuvarlı. Sahne listesi yoksa (denetim özeti, eski
     sunucu) null: kart kurulmaz, iskelet kalır.
     vpux33 (YOL vpux3 vpux33-3): yorum (sürücünün yorum(proje) süzgecinden: { kanca, kitle, aci } | null) karta taşınır — yönetmenin istemi
     nasıl yorumladığı görünür ama soru sorulmaz, düzenlenemez. Yorum yoksa (eski proje, eski sürücü) alanlar boş. */
  /* vpux42: anlatı yapıları (sunucu PRO_YAPI, vpux41; parite testi). Rol "ust" küçük üst etikettir (saat, Önce/Sonra, ölçüt adı): satırın
     önünde "07:30 · …" olarak durur; yalnız o varsa tek başına. Kartın metasında biçimin yanında yapının adı ("Konu odaklı · Gün akışı"). */
  const YAPI = Object.freeze(['liste', 'gun_akisi', 'hikaye', 'once_sonra', 'adim', 'karsilastirma', 'mit_gercek', 'pov', 'perde_arkasi', 'beklenti_gercek']);
  const yapiSuz = v => (typeof v === 'string' && YAPI.indexOf(v) >= 0 ? v : '');
  const PLAN_SATIR = 6, PLAN_HARF = 60, PLAN_ROL = ['baslik', 'cevap', 'balon', 'gelen', 'giden', 'secenek', 'alt', 'cta', 'ust'];
  function planOzeti(proje, yorum) {
    const p = proje && typeof proje === 'object' ? proje : null;
    const L = p && Array.isArray(p.sahneler) ? p.sahneler.filter(x => x && typeof x === 'object') : [];
    if (!L.length) return null;
    const kis = v => { const a = Array.from(String(v).replace(/\s+/g, ' ').trim()); return a.length > PLAN_HARF ? a.slice(0, PLAN_HARF - 1).join('').trimEnd() + '…' : a.join(''); };
    const satir = s => {
      const m = (Array.isArray(s.metinler) ? s.metinler : []).filter(x => x && typeof x.metin === 'string' && x.metin.trim());
      const x = PLAN_ROL.map(r => m.find(y => y.rol === r)).find(Boolean) || m.find(y => y.rol !== 'not');
      const u = x && x.rol !== 'ust' ? m.filter(y => y.rol === 'ust').map(y => y.metin.trim()).join(' / ') : ''; // iki etiketli sahne: "Beklenti / Gerçek · …"
      return x ? kis((u ? u + ' · ' : '') + x.metin) : '';
    };
    const ms = Number(p.sure_ms) > 0 ? Number(p.sure_ms) : L.reduce((t, x) => t + (Number(x.sure_ms) > 0 ? Number(x.sure_ms) : 0), 0);
    return {
      baslik: typeof p.baslik === 'string' ? p.baslik.trim() : '', bicim: typeof p.bicim === 'string' ? p.bicim : '',
      yapi: p.bicim === 'konu' ? yapiSuz(p.yapi) : '', n: L.length, sn: Math.round(ms / 1000), satirlar: L.slice(0, PLAN_SATIR).map(satir), daha: Math.max(0, L.length - PLAN_SATIR),
      kanca: yorum && typeof yorum.kanca === 'string' ? yorum.kanca : '', kitle: yorum && typeof yorum.kitle === 'string' ? yorum.kitle : '',
      aci: yorum && typeof yorum.aci === 'string' ? yorum.aci : '',
    };
  }
  const ISTEM_MAX = 2000;   // sunucu istem sınırı (UTF-16; maxLength ile aynı ölçü)
  /* vpux27 (N3.3): "AI Video’da aç" istemi AI Video alanına taşır. O alan 300 karakter (aivideo.js yazi(…, 300); maxLength ile aynı
     UTF-16 ölçü). avIstem(s, max) → { metin, kisaldi, max }: sığarsa aynen (baş/son boşluk atılır); sığmazsa vekil çift bölünmeden kesilir,
     son %20'de boşluk varsa kelime sınırına çekilir, sondaki boşluk/noktalama atılır. NIYET_MS: süzgecin yazma sonrası bekleme süresi. */
  const AV_ISTEM_MAX = 300, NIYET_MS = 400;
  function avIstem(s, max) {
    const m = Number.isInteger(max) && max > 0 ? max : AV_ISTEM_MAX;
    const t = String(s == null ? '' : s).trim();
    if (t.length <= m) return { metin: t, kisaldi: false, max: m };
    let x = '';
    for (const h of t) { if (x.length + h.length > m) break; x += h; }
    const b = Math.max(x.lastIndexOf(' '), x.lastIndexOf('\n'));
    if (b >= m * 0.8) x = x.slice(0, b);
    return { metin: x.replace(/[\s,;:–-]+$/, ''), kisaldi: true, max: m };
  }
  const ONIZ = { w: 360, h: 640 };
  const KARE = Object.freeze({ w: 144, h: 256 });   // vpux29 (G17): Ayrıntılar'daki sahne karesi (CSS 4,5rem; 2× keskin)
  /* vpux21 (GX1.5): dışa aktarım ölçüsü AI Video'nun kuralıyla (SmcAvDisa.varsayilanKalite: iOS'ta her zaman 720p); Pro ayrıca düşük
     bellekte film kısa olsa da 720p (1080 kodlama + 1080 kapak tuvali birlikte belleği zorlar; plan: "iOS ve düşük bellekte 720").
     Yardımcı yoksa bugünkü 720p (güvenli taraf). Kapak 1080×1920 JPEG, 0.6. saniyedeki kare (giriş animasyonu oturmuş). */
  const DISA_720 = Object.freeze({ w: 720, h: 1280, fps: 30, bit: 4e6 }), DISA_1080 = Object.freeze({ w: 1080, h: 1920, fps: 30, bit: 8e6 });
  const KAPAK = Object.freeze({ w: 1080, h: 1920, t: 0.6, kalite: 0.9, zaman: 3000 });
  /* vpux217 (GX6.3a): kenarlıklı oranlar. 9:16 kare tuvalin ortasına tam yükseklikte çizilir, kenarlar palet zemini (kabuk.palet.bg).
     Ölçü dikey taban ölçüsünden (1080×1920 ya da 720×1280): kare = kısa kenar², yatay = uzun × kısa; iç dikey kare kısa kenar
     yüksekliğinde, genişliği ×9/16 (yuvarlanmış). Bit hızı tabanla aynı. Bilinmeyen oran dikey. */
  const ORAN = Object.freeze(['dikey', 'kare', 'yatay']);
  function oranOlcu(oran, taban) {
    const t = taban && taban.w > 0 && taban.h > 0 ? taban : DISA_720;
    if (oran !== 'kare' && oran !== 'yatay') return Object.freeze({ w: t.w, h: t.h, fps: t.fps, bit: t.bit, ic: null });
    const kisa = Math.min(t.w, t.h), uzun = Math.max(t.w, t.h), W = oran === 'kare' ? kisa : uzun, iw = Math.round(kisa * 9 / 16);
    return Object.freeze({ w: W, h: kisa, fps: t.fps, bit: t.bit, ic: Object.freeze({ x: Math.floor((W - iw) / 2), y: 0, w: iw, h: kisa }) });
  }
  function disaOlcu(Dx, nav, sureSn) {
    if (!Dx || typeof Dx.varsayilanKalite !== 'function') return DISA_720;
    let k = '720';
    try {
      const dusuk = typeof Dx.dusukBellek === 'function' ? !!Dx.dusukBellek(nav) : true;
      k = dusuk ? '720' : Dx.varsayilanKalite({ ios: typeof Dx.ios === 'function' ? Dx.ios(nav) : true, dusuk, sureSn });
    } catch (e) { k = '720'; }
    return String(k) === '1080' ? DISA_1080 : DISA_720;
  }
  /* vpux21 (G10): indirilen dosyanın adı başlıktan: Türkçe harfler ASCII'ye, boşluk/noktalama "-", en çok 40 karakter, sonu
     "-viral-pro.<uzantı>"; başlık boşsa "viral-pro.<uzantı>" (bugünkü ad). */
  const TR_HARF = { 'ç': 'c', 'ğ': 'g', 'ı': 'i', 'ö': 'o', 'ş': 's', 'ü': 'u', 'â': 'a', 'î': 'i', 'û': 'u' };
  const AD_MAX = 40;
  function dosyaAdi(baslik, uzanti, ek) {
    let s = String(baslik == null ? '' : baslik).replace(/İ/g, 'i').replace(/I/g, 'i').toLocaleLowerCase('en-US');
    s = s.replace(/[çğıöşüâîû]/g, h => TR_HARF[h]).normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
    s = s.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, AD_MAX).replace(/-+$/g, '');
    const u = String(uzanti || '').replace(/[^a-z0-9]/gi, '').slice(0, 5).toLocaleLowerCase('en-US') || 'mp4';
    const e = String(ek || '').replace(/[^a-z0-9-]/g, '').slice(0, 12);   // vpux29: kapak görseli "-viral-pro-kapak.jpg"
    return (s ? s + '-' : '') + 'viral-pro' + (e ? '-' + e : '') + '.' + u;
  }
  /* vpux29 (U5.2): Ayrıntılar özetinin sağ yazısı "Kalite 8,4 · 2 tur · 4 sahne" — yalnız verisi olan parçalar (dizi; ayraç DOM'da, ekran
     okuyucuya okunmaz). Sayı TR'de ondalık virgülle, en çok bir hane (sayiYaz). kisaIs: Ayrıntılar'daki İş no satırı ilk 8 hane + "…" */
  const sayiYaz = (x, en) => Number(x).toLocaleString(en ? 'en-US' : 'tr-TR', { maximumFractionDigits: 1 });
  function ayrintiOzet(r, n, M, en) {
    const x = [], t = r && r.tur_max > 0 && r.tur > 0 ? Math.min(r.tur, r.tur_max) : 0;
    if (r && typeof r.puan === 'number' && Number.isFinite(r.puan)) x.push(M.ayKalite.replace('{p}', sayiYaz(r.puan, en)));
    if (t) x.push(t === 1 ? M.ayTur1 : M.ayTur.replace('{n}', t));
    if (n > 0) x.push(n === 1 ? M.aySahne1 : M.aySahne.replace('{n}', n));
    return x;
  }
  const kisaIs = id => (typeof id === 'string' && id.length > 12 ? id.slice(0, 8) + '…' : typeof id === 'string' ? id : '');
  /* vpux29 inceleme 2: Diğer paneli yönü. o = { ust, alt (tetikleyicinin üst/alt kenarı), ph (panel boyu), vh (görünür yükseklik), altPay
     (yapışık satırın alt ofseti), ustPay (sabit üst çubuğun altı) } → aşağıda sığmıyor ve yukarıda daha çok yer varsa 'yukari', yoksa ''.
     Ölçü yoksa (ph ya da vh 0) varsayılan aşağı. Aralık kitteki --ck-s4 (4 px) + 8 px pay */
  function menuYonu(o) {
    const x = o || {}, ph = Number(x.ph) || 0, vh = Number(x.vh) || 0;
    if (!ph || !vh) return '';
    const asagi = vh - (Number(x.altPay) || 0) - (Number(x.alt) || 0) - 12, yukari = (Number(x.ust) || 0) - (Number(x.ustPay) || 0) - 12;
    return ph > asagi && yukari > asagi ? 'yukari' : '';
  }
  /* vpux21 (G1/G2/GX2.1/GX2.2): SmcYayin.ac'a giden metin ve beyan. Açıklama yönetmenin proje.aciklama + etiketler alanından
     (SmcAvDisa.yayinMetni: sınır + "AI ile üretildi" payı + etiket kırpma orada); açıklama boşsa başlık gövde olur. Yardımcı yoksa
     bugünkü başlık. AI beyanı sahnelerden hesaplanır (SmcAvPlatform.aiUretimMi; tuval çizimi gerçekçi AI görüntü değil); yardımcı
     yoksa ya da hata verirse true (beyan eksik kalmaz). */
  function yayinGirdi(r, ilk, Dx, PL, en) {
    const pr = r && r.proje && typeof r.proje === 'object' ? r.proje : {};
    const ac = typeof pr.aciklama === 'string' ? pr.aciklama.trim() : '';
    const et = Array.isArray(pr.etiketler) ? pr.etiketler.filter(x => typeof x === 'string' && x.trim()) : [];
    let caption = ilk;
    if (Dx && typeof Dx.yayinMetni === 'function') {
      try { caption = Dx.yayinMetni({ aciklama: ac || ilk, etiketler: et, baslik: ilk }, { en: !!en }) || ilk; } catch (e) { caption = ilk; }
    }
    let aiUretim = true;
    if (PL && typeof PL.aiUretimMi === 'function') {
      try { aiUretim = PL.aiUretimMi({ sahneler: Array.isArray(r && r.sahneler) ? r.sahneler : [] }) === true; } catch (e) { aiUretim = true; }
    }
    return { caption, baslik: ilk, aiUretim };
  }
  const AVC = ['avc1.640028', 'avc1.4d0028', 'avc1.42e01f'];

  function kur(w) {
    const d = w.document;
    const B = w.SmcAvProBilgi, S = w.SmcAvProSurucu, P = w.SmcAvPro;
    const panel = d.getElementById('avp-panel');
    if (!B || !S || !P || !panel || d.getElementById('avp-baslik')) return;
    const EN = (d.documentElement.getAttribute('lang') || '').slice(0, 2) === 'en';
    const M = METIN[EN ? 'en' : 'tr'];
    const f = (s, o) => String(s).replace(/\{(\w+)\}/g, (_, k) => (o && o[k] != null ? String(o[k]) : ''));
    function el(t, c, x) { const e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
    function dugme(x, c, fn) { const b = el('button', 'btn ' + c, x); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
    const bicimAdi = b => (b === OTO ? M.bicimOtoKisa : M['b_' + b] || b);
    /* vpux33: yönetmenin yorumu sürücünün süzgecinden (yorum(proje); eski önbellekte sürücüde yoksa yorum gösterilmez) */
    const yorumAl = p => { try { return typeof S.yorum === 'function' ? S.yorum(p) : null; } catch (e) { return null; } };
    let uid = 0;
    const kimlik = on => 'avp-' + on + '-' + (++uid);
    function meta(n) { const m = d.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') || '' : ''; }
    function jeton() {
      const ds = [];
      try { ds.push(w.sessionStorage); } catch (e) { /* yok */ }
      try { ds.push(w.localStorage); } catch (e) { /* yok */ }
      for (const s of ds) {
        let v = null;
        try { v = s && s.getItem('smc-oturum'); } catch (e) { v = null; }
        if (!v) continue;
        let t = v;
        if (v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (e) { t = null; } }
        if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) return t;
      }
      return null;
    }
    let depo = null;
    try { depo = w.localStorage; } catch (e) { depo = null; }

    panel.textContent = '';   // vp-kapi'nin "yükleniyor" satırı
    panel.removeAttribute('aria-label');
    panel.removeAttribute('aria-busy');
    const sekme = panel.getAttribute('role') === 'tabpanel' ? d.querySelector('.av-serit [role="tab"][aria-controls="avp-panel"]') : null;
    panel.setAttribute('aria-labelledby', sekme && sekme.id ? sekme.id : 'avp-baslik');   // APG: tabpanel adını sekmesinden alır
    const kart = panel;
    const ust = el('div', 'avp-ust'), bas = el('h2', 'av-baslik', M.baslik);   // AX5 O5: "Pro" rozeti yok (sekme "Viral Pro" diyor)
    bas.id = 'avp-baslik'; bas.tabIndex = -1;
    ust.appendChild(bas); kart.appendChild(ust);
    const govde = el('div', 'avp-govde');
    kart.appendChild(govde);
    const canli = el('p', 'sr');
    canli.setAttribute('role', 'status'); canli.setAttribute('aria-live', 'polite');
    kart.appendChild(canli);
    /* vpux24 (U5.6/6): bekleyen duyuru tutulur; ekran değişince (temizle) canlı bölge boşalır ve geç kalan duyuru yazılmaz:
       hata/sınır/sonuç ekranında eski aşama cümlesi ("Yönetmen planı yazıyor") ekran okuyucuda dolaşılmaz */
    let duyurT = null;
    function duyur(x) { canli.textContent = ''; if (duyurT) clearTimeout(duyurT); duyurT = setTimeout(() => { duyurT = null; canli.textContent = x; }, 30); }
    function sustur() { if (duyurT) { clearTimeout(duyurT); duyurT = null; } canli.textContent = ''; }

    let G = null;   // görünür bölümün öğeleri
    let oniz = null;
    const ekUrl = new Set();   // vpux217: kenarlıklı 1:1 / 16:9 videoların Blob URL'leri (İndir'in 9:16 videosu indirUrl'de)
    function ekBirak() { ekUrl.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) { /* yok */ } }); ekUrl.clear(); }
    function temizle(araKal) {
      if (!araKal) araBirak();   // vpux37: izlenebilir sonuçtan başka ekrana geçince süren kalite turları durur (kayıt kalır)
      if (G && G.ara && G.ara.t) clearTimeout(G.ara.t);
      if (oniz) { oniz.kapat(); oniz = null; }
      if (indirUrl) { try { URL.revokeObjectURL(indirUrl); } catch (e) { /* yok */ } indirUrl = null; }   // sonuç ekranından çıkınca hazır video bellekte kalmaz
      ekBirak();
      if (PS) PS.birak();   // vpux217 inceleme 9: sentez önbelleği (~23 MB/60 sn) sonuç ekranından çıkınca bırakılır
      if (suren) { iptalEt(suren); suren = null; }   // AX9: sonuçtan çıkınca süren hazırlık durur (sonradan indirme başlamaz)
      if (G && G.sayac && typeof w.clearInterval === 'function') w.clearInterval(G.sayac);   // AX7: bekleme ekranından çıkınca süre sayacı durur
      if (G && G.planRO) G.planRO.disconnect();   // vpux28 inceleme 2: plan kartının sığdırma gözlemcisi
      if (G && G.cipRO) G.cipRO.disconnect();   // vpux27: Dene çiplerinin kenar solması gözlemcisi
      if (G && G.niyetT) clearTimeout(G.niyetT);   // vpux27: bekleyen süzgeç turu ekran değişince çalışmaz
      if (G && G.devam) G.devam.birak();   // vpux215: Editör aktarımının olay dinleyicisi ve bekleyen hazırlığı bırakılır
      if (G && G.kut && typeof G.kut.birak === 'function') G.kut.birak();   // vpux215 inceleme 6: Kütüphane öğesinin dinleyicisi hazır videoyu tutmaz
      if (G && G.md) G.md.birak();   // vpux216: Metni düzelt sayfası açıksa kapanır (taslak bellekte kalır)
      govde.textContent = ''; G = {};
      sustur();
      ust.className = 'avp-ust sr';   // AX5 O5: h2 ekran okuyucuda (yalnız bekle() başlığı gösterir)
    }

    const surucu = S.olustur({ api: meta('api-base'), jeton, depo, en: EN, olay: olayAl });
    /* vpux214 (GX5.1): Projeler ekranı (aivideo-pro-projeler.js; vp-kapi arayüzden önce yükler). Modül ya da sürücünün liste ucu yoksa
       giriş düğmesi çıkmaz (eski önbellek). Açılan iş son(r, { proje }) ile yeniden çizilir */
    const PJM = w.SmcAvProProjeler;
    const PJ = PJM && typeof PJM.kur === 'function' && typeof surucu.liste === 'function' ? PJM.kur({ w, d, EN, surucu, kaynak: P.KAYNAK, el, dugme,
      durum: (a, b, c, e, g) => durum(a, b, c, e, g), duyur, kimlik, bicimAdi, govde, temizle: () => { temizle(); sonR = null; },
      baslikYaz: x => { bas.textContent = x; }, odak: x => { G.odak = x; odakla(); }, ac: r => son(r, { proje: true }), devam: id => devamEt(id, true),
      forma: odakIstem => { bas.textContent = M.baslik; form(null, odakIstem ? { odakIstem: true } : null); odakla(); } }) : null;
    /* vpux215 (GX1.1/GX5.2/GX5.3): "Bu videoyla devam et" grubu (Editör'de düzenle) + Diğer › Kütüphane'ye kaydet (aivideo-pro-devam.js;
       vp-kapi arayüzden önce yükler). Modül yoksa (eski önbellek) grup ve menü öğesi çıkmaz; AR'de yalnız kancalar (YOL §2-11) */
    const DVM = w.SmcAvProDevam;
    /* vpux215 inceleme 4: durum() kutu başlığını G.odak yapar; Kütüphane uyarısı odağı taşımaz (odak Diğer'de kalır) ve geç biten kayıt
       (sürüm değişmiş olabilir) o ekranın odak hedefini bozmaz */
    const DV = DVM && typeof DVM.kur === 'function' ? DVM.kur({ w, d, EN, el, dugme, kimlik, duyur,
      durum: (a, b, c, e, g) => { const o = G && G.odak, k = durum(a, b, c, e, g); if (G) G.odak = o; return k; } }) : null;
    /* vpux217 (GX6.1a): "Ses: Yok · Müzik" (aivideo-pro-ses.js; vp-kapi arayüzden önce yükler). Modül ya da AI Video'nun ses modülü
       (SmcAvSes) yoksa segment çıkmaz, video bugünkü gibi sessiz. AudioContext yalnız jestte (Oynat, segment, İndir/Paylaş/Diğer) */
    const PS = w.SmcAvProSes && typeof w.SmcAvProSes.segment === 'function' && w.SmcAvSes && typeof w.SmcAvSes.sentezKanallarDilimli === 'function' ? w.SmcAvProSes : null;
    let depoY = null;
    try { depoY = w.localStorage || null; } catch (e) { depoY = null; }
    /* vpux217 inceleme 1: WebCodecs AAC desteği segment kurulurken önceden öğrenilir (isConfigSupported; AudioContext kurmaz). Kesin
       değilse (bilinmiyor ya da yok) İndir/Paylaş/Diğer jesti ses bağlamını kurar: müzik gerçek zamanlı kayda girer, Oynat'a basılmış olması gerekmez */
    let aacK = null, aacSoruldu = false;
    function aacOgren() {
      if (!PS || aacSoruldu) return;
      aacSoruldu = true;
      Promise.resolve(typeof w.AudioData === 'function' ? PS.aacVar(w.AudioEncoder, PS.ORNEK_HIZI) : false).then(x => { aacK = !!x; }, () => { aacK = false; });
    }
    let sonIstem = '', sonBicim = null, sonSure = null, aktif = false, kosu = 0, yenidenB = null;
    let sonMarka = null;   // vpux219: "Marka sesimi kullan" seçimi (null = varsayılan açık); forma dönüşte gelir, Yeni Pro video sıfırlar
    /* vpux219 inceleme 1: formdan Marka sesi sayfasına (aynı sekme) giderken istem ve seçimler sekme deposuna yazılır; sayfa önbellekten
       (bfcache) dönmez de yeniden yüklenirse açılışta bir kez okunur ve silinir (1 saatten eskisi yok sayılır). Önbellekten dönüşte
       form zaten yerinde: kayıt silinir. Yalnız bu sekme (sessionStorage); istem sunucuya ya da kalıcı depoya gitmez.
       video3 ara: aynı kayıt yazarken ve sayfadan çıkarken de tutulur (G.tut), yenilemede yazı geri gelir; üretim kabul edilince ('arka' /
       'is') silinir. "studyo-son-" öneki çıkışta hesap temizliğine girer; kayıt hesap etiketini taşır, etiket değiştiyse ne okunur ne yazılır. */
    const TASLAK_ANAHTAR = 'studyo-son-avp-taslak', TASLAK_MS = 3600000;
    let depoS = null;
    try { depoS = w.sessionStorage || null; } catch (e) { depoS = null; }
    const sahipOku = () => { try { return w.localStorage.getItem('smc-yerel-sahip') || ''; } catch (e) { return ''; } };
    let sahipIlk = sahipOku();   // sayfadaki yazının hesabı; sonradan değişirse (çıkış, başka hesap) yazı o hesaba yazılmaz
    function taslakYaz(o) {
      const sahip = sahipOku();
      if (!sahipIlk) sahipIlk = sahip;
      if (sahip !== sahipIlk) { taslakSil(); return; }
      try { if (depoS) depoS.setItem(TASLAK_ANAHTAR, JSON.stringify({ t: Date.now(), sahip, istem: String(o.istem || '').slice(0, ISTEM_MAX), bicim: o.bicim, sure: o.sure, marka: o.marka })); } catch (e) { /* dolu ya da kapalı */ }
    }
    function taslakSil() { try { if (depoS) depoS.removeItem(TASLAK_ANAHTAR); } catch (e) { /* yok */ } }
    function taslakOku() {
      let o = null;
      try { o = depoS ? JSON.parse(depoS.getItem(TASLAK_ANAHTAR) || 'null') : null; } catch (e) { o = null; }
      taslakSil();
      if (!o || typeof o !== 'object' || !(Date.now() - Number(o.t) < TASLAK_MS) || typeof o.istem !== 'string' || (o.sahip || '') !== sahipOku()) return false;
      sonIstem = o.istem.slice(0, ISTEM_MAX).replace(/[\uD800-\uDBFF]$/, '');   // sınırda bölünen emojinin yarısı atılır
      sonBicim = typeof o.bicim === 'string' ? o.bicim : null;
      sonSure = typeof o.sure === 'number' && isFinite(o.sure) ? o.sure : null;
      sonMarka = typeof o.marka === 'boolean' ? o.marka : null;
      return true;
    }
    /* vpux28: bu oturumda formdan Otomatik'le başlatılan koşu (ve aynı girdiyle ücretsiz tekrarı / yeniden başlatılması): plan kartı
       "(otomatik seçildi)" der. Kaldığı yerden sürmede (plan /pro/is'ten, devam:true; sayfa açılışı ya da "Kaldığı yerden dene") yazılmaz;
       revizede (biçim önceki sonuçtan) ve Yeni Pro video'da bayrak sıfırlanır. */
    let kosuOto = false;
    /* vpux27 (N4.1): bu koşunun planı kaldığı yerden sürmeden ('is' olayı devam:true) geldiyse sonuç meta satırı da "(otomatik)" demez
       (plan kartıyla aynı kural); her calis() sıfırlar */
    let kosuDevam = false;
    /* vpux37 inceleme 5: bu koşu Projeler'in Aç'ıyla başladı (izlenebilir kart projeIs alır); her calis() sıfırlar */
    let kosuProje = false;
    /* vpux210 (GX3.5): sürüm zinciri bu oturumda bellekte. Revize ya da ücretsiz tekrar sonucu gelince kaynak sonuçla aynı diziye eklenir
       (dizi her üyede aynı nesne); kart başlığının altındaki segment bu diziden kurulur. Denetim taslağı (önizlenmez) segmentte yer almaz,
       ama numarada sayılır. inceleme 4: numara Projeler'deki rozetle aynı kural (kaynak_is zinciri + 1; aivideo-pro-projeler.js surumNo):
       Projeler'den açılan işin numarası liste_surum ile gelir, sonraki sürümler kaynağın numarası + 1. "(notunla)" yalnız revize sonucunda. */
    let kosuKaynak = null;
    const surumZincir = new WeakMap(), surumNoH = new WeakMap(), oncul = new WeakMap(), notlu = new WeakSet();
    function surumNo(r) {
      const n = surumNoH.get(r);
      if (n) return n;
      const l = r ? Number(r.liste_surum) : 0;
      return Number.isInteger(l) && l >= 1 && l < 99 ? l : 1;
    }
    function zincirEkle(k, v, revize) {
      surumNoH.set(v, surumNo(k) + 1); oncul.set(v, k);
      if (revize) notlu.add(v);
      if (denetimMi(v)) return;
      let a = k;   // kaynak denetim taslağıysa zincir onun önizlenebilir öncülüne bağlanır
      for (let i = 0; a && denetimMi(a) && i < 99; i++) a = oncul.get(a);
      if (!a || denetimMi(a)) return;
      let z = surumZincir.get(a);
      if (!z) { z = [a]; surumZincir.set(a, z); }
      if (z.indexOf(v) < 0) z.push(v);
      surumZincir.set(v, z);
    }
    /* başlatıcıya kaynak sonucu bağlar (Yeniden başlat aynı işlevi çağırır, zincir kopmaz). cv/hazir: kaynağın önizleme tuvali (revize
       beklemesindeki soluk kare; yalnız kaynak ekrandaki sonuçsa) */
    function kaynakli(bf, r, revize) {
      bf.kaynak = { r, cv: sonR === r ? sonCv : null, hazir: sonR === r && sonHazir, revize: !!revize };
      return bf;
    }
    /* her başlatma kendi numarasını alır: reddedilen söz yalnız hâlâ güncel koşuysa ve hata olayı ekranı kurmadıysa
       hata ekranını kurar (sessiz kayıp yok); iptal kosu'yu ilerletir, eski koşunun geç reddi ekranı ezmez.
       AX1 C06-1: yeniden = kullanıcının son girdisiyle yeni iş başlatan koşu (form, revize); yalnız o koşu yeniden denenebilir
       hatada "Yeniden başlat" alır. Son girdi yalnız böyle koşuda yazılır: ücretsiz tekrar/devam onu silmez (yine hata verirse
       "Yeniden başlat" kalır); Yeni Pro video ve Forma dön sıfırlar. Bekleyen Geri al yeni koşuda kapanır (eski kayıt silinir). */
    function calis(baslat, baslik, yeniden) {
      eskiyiBirak();
      if (yeniden) yenidenB = { baslat, baslik };
      kosuKaynak = baslat && baslat.kaynak ? baslat.kaynak : null;   // vpux210 (GX3.5): revize / ücretsiz tekrar koşusunun önceki sonucu
      kosuDevam = false; kosuProje = false;
      const no = ++kosu;
      bekle(baslik);
      bas.focus();   // basılan düğme (Başla/Revize/Tekrar) DOM'dan kalktı: odak başlığa, body'ye düşmez
      aktif = true;
      let p;
      try { p = baslat(); } catch (e) { p = Promise.reject(e); }
      Promise.resolve(p).catch(red => {
        if (no !== kosu || !aktif) return;
        aktif = false;
        const sonuc = red && typeof red.metin === 'string' && red.kod ? red : { kod: 'genel', metin: S.hataMetni('genel', EN) };
        if (G && G.ara) { araDurdu(sonuc); return; }   // vpux37: izlenebilir video yerinde kalır
        hata(sonuc);
      });
    }

    /* ---- giriş formu ----
       AX1 C03-8: bildiri = { tur: 'uyari'|'bilgi', baslik, metin, kilit } → birincil düğmenin üstünde durum() kutusu (eski .not yok);
       kilit (son hata pro_gunluk): başlat aria-disabled + gerekçe aria-describedby (AI Video hakNot kalıbı); tavan sonrası etkin. */
    /* vpux23: ops = { bicim, odakBicim }: "Biçimi değiştir" dönüşünde ops.bicim seçili gelir (vpux26: Otomatik), biçim satırı açık, odak seçili kartta.
       vpux29: ops.pasifBicim: o biçimin ve Otomatik'in kartı aria-disabled ("Aynı istemle başka biçim"; varsayılan ilk somut biçim).
       vpux24: ops.odakIstem: ret/geçersiz istem dönüşünde odak istem alanında, imleç metnin sonunda */
    function form(bildiri, ops) {
      temizle();
      sonR = null;
      const ac = el('p', 'av-yazi avp-aciklama', M.aciklama);
      ac.tabIndex = -1; G.odak = ac;   // görünmeyen başlık yerine odak buraya (odakla)
      govde.appendChild(ac);
      /* vpux214 (GX5.1): "Projeler" formun üstünde (AV AX16 araç satırı kalıbı: btn-cizgi btn-kucuk; amber yalnız Başlat). Yazılan istem ve
         seçimler bellekte kalır: Projeler'den "Forma dön" aynı formu kurar */
      if (PJ) {
        const pa = el('div', 'avp-form-arac');
        pa.appendChild(dugme(M.projeler, 'btn-cizgi btn-kucuk avp-projeler-git', () => {
          if (G.ta === ta) { sonIstem = ta.value; sonBicim = bicimVar ? bSec : null; sonSure = sSec; }
          PJ.goster();
        }));
        govde.appendChild(pa);
      }
      const fm = el('form', 'avp-form');
      fm.noValidate = true;
      /* vpux24 (U2.4/F12): günlük sınır kilidinde kutu formun başında, açıklama satırının hemen altında (390'da sondaydı ve alt menünün
         altında kalıyordu) + ikincil "AI Video'ya geç" (sınır ekranındaki çare). Başlat aria-disabled kalır, istem alanı açık (yarına yazılabilir). */
      let bk = null, bkAcik = '';
      const kilitUst = !!(bildiri && bildiri.kilit);
      const bildiriKur = () => {
        const ey = kilitUst ? [{ x: M.avGec, sinif: 'btn-cizgi', fn: aiVideoyaGec }] : null;
        const idler = [];   // inceleme 3: Başlat'ın gerekçesi yalnız başlık + metin p'leri (eylem satırındaki "AI Video'ya geç" açıklamaya girmez)
        bk = durum(bildiri.tur, { baslik: bildiri.baslik, metin: bildiri.metin || '', idler }, null, ey, true);
        bk.id = kimlik('fb'); bkAcik = idler.join(' '); G.odak = ac;   // odak açıklama satırında kalır (§16); kutu rolsüz: metin yalnız panelin canlı bölgesinden bir kez duyurulur
        fm.appendChild(bk);
        duyur(bildiri.baslik + (bildiri.metin ? '. ' + bildiri.metin : ''));
      };
      const alan = el('div', 'alan-k avp-istem'), lb = el('label', null, M.istem), ta = el('textarea', 'st-girdi');
      ta.id = kimlik('istem'); lb.htmlFor = ta.id; ta.rows = 4; ta.maxLength = ISTEM_MAX; ta.value = sonIstem;
      ta.setAttribute('autocomplete', 'off');
      const ah = el('p', 'alan-hata'), sy = el('p', 'avp-sayac avp-istem-sayac');
      ah.id = kimlik('hata'); ah.hidden = true; sy.id = kimlik('isy');
      ta.setAttribute('aria-describedby', sy.id);
      let yakin = ta.value.length >= ISTEM_MAX * 0.9;   // sınıra yaklaşma (≥ %90) yazarken bir kez duyurulur; geri düşünce yeniden kurulur
      const say = () => {
        const n = ta.value.length;
        sy.textContent = f(M.sayac, { n, m: ISTEM_MAX });
        const y = n >= ISTEM_MAX * 0.9;
        if (y && !yakin) duyur(n >= ISTEM_MAX ? M.sayacTam : f(M.sayacSinir, { n: ISTEM_MAX - n }));   // yapıştırma sınırı doldurursa "0 kaldı" denmez
        yakin = y;
        if (n >= ISTEM_MAX) sy.setAttribute('data-tam', ''); else sy.removeAttribute('data-tam');   // sınırda kalın (renk değil, ağırlık)
        if (G.ta === ta) G.tut();   // video3 ara: yazı ve çip sekme deposuna
      };
      ta.addEventListener('input', say); say();
      /* AX11 C03-5: örnek seçili biçimden (placeholder biçimle değişir). vpux27 (U2.1): "Örnekle doldur" yerine istemin altında AX15 "Dene:"
         çipleri (aivideo.css .av-ornek-cipler görünümü; VP'nin kendi METIN.ornek_* tablosu, ortak SmcAvArayuz.ornekCip değişmez). Sunucunun her
         biçiminden bir örnek (plan #49 sırası); görünür etiket kısa (cip_<biçim>, erişilebilir ad aynı), alana o biçimin tam örneği yazılır. Çip
         hazır biçimi değiştirmez (Otomatik'te kalır; süzgeç önerisini gösterir), deneme biçiminin çipi o biçimi seçer (inceleme 3). Yalnız alan boşken ya da dokunulmamış bir örnek dururken görünür;
         kullanıcının kendi metni varsa gizlenir, yine de tıklanırsa bugünkü onay sorulur (kit diyaloğu, yoksa tarayıcı onayı). Odak çipte kalır
         (dokunmatikte klavye açılmaz), yazıldığı canlı bölgeden duyurulur; alan hatası varsa kalkar. */
      let bSec = null, sSec = null;
      /* vpux31a: Otomatik'in örneği (placeholder) konu odaklı — Otomatik'in varsayılanı artık konu; sunucu konu'yu henüz tanımıyorsa
         (Pages önce yayınlanır) yazışma örneği (video3 F1: yedek örnek oyun olmaz) */
      const otoOrnek = Array.isArray(B.bicim) && B.bicim.indexOf('konu') >= 0 ? 'konu' : 'sohbet';
      /* vpux33: çip örnek kimliğiyle (ORNEK_SIRA; iş örnekleri); örneğin biçimi ornekBicimi(metin) ile bulunur (alandaki
         dokunulmamış örnek o biçimin örneğiyse biçim değişince yerinde kalır: "Perde arkası" yazılıyken Konu odaklı seçmek onu silmez) */
      const ornek = b => M['ornek_' + b] || M['ornek_' + otoOrnek], ornekBicimi = v => ornekBicim(M, v), ornekMi = v => !!ornekBicimi(v);
      const cipler = cipListe(B);
      const cs = el('div', 'av-ornek-cipler avp-ornek-cipler'), csb = el('span', 'av-ornek-cip-baslik', M.ornekBaslik);
      csb.setAttribute('aria-hidden', 'true'); cs.appendChild(csb);
      cs.setAttribute('role', 'group'); cs.setAttribute('aria-label', M.ornekGrup);
      const cipGoster = () => { cs.hidden = !!ta.value.trim() && !ornekMi(ta.value); };
      let niyetYaz = () => '';   // aşağıda biçim satırı kurulunca gerçek süzgece bağlanır (çip ve biçim değişikliği hemen çalıştırır)
      /* örnek çipi biçime dokunmaz: yalnız metni yazar, yapı istemden anlaşılır (video3 F1; satırdaki altı örneğin biçimi de hazır) */
      const doldur = o => {
        const b = o.bicim;
        ta.value = M['ornek_' + o.id] || ornek(b); say(); cipGoster();
        ah.hidden = true; ta.removeAttribute('aria-invalid'); ta.setAttribute('aria-describedby', sy.id);
        const n = niyetYaz();
        duyur(M.ornekYazildi + (n ? ' ' + n : ''));   // tek duyuru: örnek + (varsa) öneri kutusu
      };
      (cipler.length ? cipler : [{ id: 'sohbet', bicim: 'sohbet' }]).forEach(o => {
        const b = o.bicim;
        const c = dugme('', 'btn-cizgi av-ornek-cip avp-ornek-cip', () => {
          if (!ta.value.trim() || ornekMi(ta.value)) { doldur(o); return; }
          const O = w.ckOdak, ck = w.ck;
          if (O && typeof O.onayDialog === 'function' && ck && typeof ck.onayla === 'function') {
            O.onayDialog({ baslik: M.ornekSoru, metin: M.ornekMetin, tamam: M.ornekTamam, iptal: M.ornekVazgec, tehlike: true, donus: [c] })
              .then(ok => { if (ok && ta.isConnected !== false) doldur(o); }, () => {});
            return;
          }
          if (typeof w.confirm === 'function' && !w.confirm(M.ornekSoru + ' ' + M.ornekMetin)) return;
          doldur(o);
        });
        c.setAttribute('data-bicim', b); c.setAttribute('data-ornek', o.id);
        c.appendChild(el('span', 'av-ornek-cip-yazi', M['cip_' + o.id] || bicimAdi(b)));
        cs.appendChild(c);
      });
      /* kenar solması (kit sekmeleriyle aynı sözleşme, data-tasma="sag|sol|iki"; AI Video tasmaYaz'ın kopyası, dosya paylaşılmaz): kaydırma + boyut */
      const tasma = () => {
        const g = cs.clientWidth, x = cs.scrollLeft || 0, sol = x > 1, sag = x + g < (cs.scrollWidth || 0) - 1, v = !g ? '' : sol && sag ? 'iki' : sol ? 'sol' : sag ? 'sag' : '';
        if (v) { if (cs.getAttribute('data-tasma') !== v) cs.setAttribute('data-tasma', v); } else if (cs.getAttribute('data-tasma') != null) cs.removeAttribute('data-tasma');
      };
      cs.addEventListener('scroll', tasma, { passive: true });
      if (typeof w.ResizeObserver === 'function') { G.cipRO = new w.ResizeObserver(tasma); G.cipRO.observe(cs); }
      ta.addEventListener('input', cipGoster); cipGoster();
      const ia = el('div', 'avp-istem-alt');
      ia.appendChild(sy);
      if (kilitUst) bildiriKur();
      alan.appendChild(lb); alan.appendChild(ta); alan.appendChild(ah); alan.appendChild(ia); fm.appendChild(alan);   // girdi → hata → sayaç
      fm.appendChild(cs);   // AX15 sırası: alanın hemen altında çipler
      const nk = el('div', 'avp-niyet');   // vpux27: öneri / yönlendirme kutusu (boşken gizli)
      nk.hidden = true; fm.appendChild(nk);

      /* vpux26 (U2.2/N1.1/B1.4, DENETIM §6-1): biçim düz çip satırı değil, AI Video "Akış · Otomatik ›" satırının eşi details.st-acilir
         "Biçim · {seçili} ›". Açılınca radyo kart listesi (yerel radyolar, aynı ad: oklar seçer, APG radiogroup): ilk kart "Otomatik
         (önerilen)" ve varsayılan (gönderimde bicim 'oto'), sonra "Hazır biçimler" ve en altta "Oyun biçimleri" grupları (video3 F1; beta rozeti
         kendi kartında, adın yanında ve seçiliyse özette). Kartta ad + yardım + izinli süre; adı yalnız ad okur (aria-labelledby), yardım ve süre
         açıklamadır. Kapalı satırın altında seçili biçimin yardımı (açıkken kartlar söyler, gizlenir).
         B1.7: son biçim/süre sonIstem gibi bellekte; Yeni Pro video sıfırlar; listede yoksa Otomatik. */
      const bicimler = BICIM_SIRA.filter(b => Array.isArray(B.bicim) && B.bicim.indexOf(b) >= 0);
      const bicimVar = bicimler.length > 1;
      /* vpux29 (N4.2) + inceleme 1: "Aynı istemle başka biçim" dönüşünde önceki biçim VE Otomatik seçilemez (sunucu 'oto'da biçimleri sabit
         sırayla dener; aynı istem büyük ihtimalle yine önceki biçime düşer ve günlük Pro hakkı gider). Varsayılan ilk seçilebilir somut biçim
         (önce hazır biçimler, oyunlar en sonda: kartların sırası); başlat yalnız başka bir somut biçimle gider. */
      const pasifB = bicimVar && ops && typeof ops.pasifBicim === 'string' ? ops.pasifBicim : '';
      const secilebilir = b => !pasifB || (b !== pasifB && b !== OTO);
      const iste = ops && typeof ops.bicim === 'string' ? ops.bicim : sonBicim;
      const oyunMu = b => OYUN_BICIM.indexOf(b) >= 0;
      const ilkSomut = () => bicimler.filter(b => !oyunMu(b)).concat(bicimler.filter(oyunMu)).find(secilebilir) || OTO;
      const varsay = !bicimVar ? OTO : pasifB ? ilkSomut() : baslangicBicim(iste, bicimler);
      const bAd = bicimAdi;
      const sureler = (Array.isArray(B.sure_sn) ? B.sure_sn : []).filter(n => Number.isInteger(n) && n > 0);
      const sureYaz = l => (l.length ? (l.length === 1 ? f(M.ozetSure, { n: l[0] }) : f(M.sureAralik, { a: l[0], b: l[l.length - 1] })) : '');
      const bd = el('details', 'st-acilir avp-secim avp-bicim-ac'), bsm = el('summary'), boz = el('span', 'st-ozet');
      bsm.appendChild(el('span', 'avp-secim-ad', M.bicim)); bsm.appendChild(boz); bd.appendChild(bsm);
      const bic = el('div', 'st-acilir-ic'), bs = el('fieldset', 'avp-bicim avp-secenekler'), by = el('p', 'ck-yardim avp-bicim-yardim');
      bs.appendChild(el('legend', 'sr', M.bicim)); bic.appendChild(bs); bd.appendChild(bic);
      by.id = kimlik('by'); bsm.setAttribute('aria-describedby', by.id);
      const ad = 'avp-bicim-' + (++uid), radyolar = [];
      let otoOneri = '';   // vpux27 (N1.3): Otomatik'te süzgecin hazır biçim önerisi (yardım satırında y_oto'nun yerine)
      /* vpux42: istemden okunan anlatı yapısı (SmcAvPro.yapiIpucu, sunucu yapiIsaret paritesi; karar sunucuda). Konu odaklı'nın yardımı yapıya
         uyan sözü söyler ("güçlü bir kanca, sabahtan akşama saat saat anlar, …"); yapı yoksa yapıdan bağımsız y_konu */
      let yapiIp = '', kyKonu = null;
      const yKonu = () => (yapiIp ? f(M.y_konu_yapi, { x: M['yy_' + yapiIp] }) : M.y_konu);
      const yardim = b => (b === OTO ? M.y_oto : b === 'konu' ? yKonu() : M['y_' + b] || '');
      const ozetYaz = () => {
        boz.textContent = bAd(bSec);
        if (bSec !== OTO && betaMi(bSec, B, P)) boz.appendChild(el('span', 'ck-rozet avp-beta', M.beta));
        by.textContent = bSec === OTO ? otoOneri || M.y_oto : yardim(bSec); by.hidden = !by.textContent.trim();
        if (kyKonu) kyKonu.textContent = yKonu();
      };
      const kartKur = (kap, b) => {
        const k = el('label', 'avp-secenek'), i = el('input'), ka = el('span', 'avp-secenek-ad', b === OTO ? M.bicimOto : bAd(b));
        let kn = ka, kb = null;
        /* video3 F1: beta rozeti adın yanında; radyonun adı yalnız ad (iç span), rozet açıklamada okunur */
        if (b !== OTO && betaMi(b, B, P)) { kn = el('span', null, bAd(b)); kb = el('span', 'ck-rozet avp-beta', M.beta); kb.id = kimlik('kb'); ka.textContent = ''; ka.appendChild(kn); ka.appendChild(kb); }
        const ky = el('span', 'avp-secenek-yardim', yardim(b)), ks = el('span', 'avp-secenek-sure', sureYaz(izinliSure(b, sureler, P)));
        if (b === 'konu' && secilebilir(b)) kyKonu = ky;
        i.type = 'radio'; i.name = ad; i.value = b; i.id = kimlik('b'); i.checked = b === varsay;
        kn.id = kimlik('ka'); ky.id = kimlik('ky'); ks.id = kimlik('ks');
        i.setAttribute('aria-labelledby', kn.id); i.setAttribute('aria-describedby', (kb ? kb.id + ' ' : '') + ky.id + (ks.textContent ? ' ' + ks.id : ''));
        /* vpux29 (N4.2): "Aynı istemle başka biçim" dönüşünde önceki videonun biçimi ve Otomatik seçilemez — süre seçeneklerindeki gibi
           aria-disabled (odaklanır, gerekçe yardım satırında okunur; kit tıkı yakalamada durdurur, bu dinleyici yedek) */
        const pasif = !secilebilir(b);
        if (pasif) {
          i.setAttribute('aria-disabled', 'true'); ky.textContent = b === OTO ? M.otoPasif : M.oncekiBicim; k.setAttribute('data-pasif', '');
          i.addEventListener('click', e => { if (e && typeof e.preventDefault === 'function') e.preventDefault(); });
        }
        i.addEventListener('change', () => { if (i.checked && !pasif) bicimSecildi(b); });
        k.appendChild(i); k.appendChild(ka); k.appendChild(ky); if (ks.textContent) k.appendChild(ks);
        kap.appendChild(k); radyolar.push(i);
      };
      const grupKur = (baslik, liste) => {
        if (!liste.length) return;
        const g = el('div', 'avp-grup'), gb = el('p', 'avp-grup-baslik'), gk = el('div', 'avp-grup-kartlar');
        gb.id = kimlik('gb'); gb.appendChild(el('span', null, baslik));
        g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', gb.id);
        g.appendChild(gb); g.appendChild(gk); liste.forEach(b => kartKur(gk, b)); bs.appendChild(g);
      };
      bSec = varsay;
      if (bicimVar) {
        const ok = el('div', 'avp-grup-kartlar avp-grup-oto');
        kartKur(ok, OTO); bs.appendChild(ok);
        grupKur(M.grupHazir, bicimler.filter(b => !oyunMu(b)));
        grupKur(M.grupOyun, bicimler.filter(oyunMu));
        ozetYaz();
      }
      ta.placeholder = f(M.istemYer, { x: ornek(varsay) });
      /* forma dönüşte alandaki dokunulmamış örnek seçili biçime uyar. vpux27: Otomatik'te dokunulmaz (Dene çipi her biçimin örneğini yazar,
         biçim Otomatik'te kalır; dönüşte kişinin seçtiği örnek değişmez) */
      if (varsay !== OTO && ornekMi(ta.value) && ornekBicimi(ta.value) !== varsay) { ta.value = ornek(varsay); say(); cipGoster(); }
      /* inceleme 3 (vpux23): "Biçimi değiştir" ile dönüşte bilgi kutusu biçim satırının hemen üstünde, satır açık (odak seçili kartta); 390/320'de
         formun sonunda yapışkan eylem çubuğunun altında ya da ekran dışında kalıyordu. Öteki bildiriler yerinde (birincil düğmenin üstü). */
      const bkUst = !kilitUst && !!(bildiri && ops && ops.odakBicim && bicimVar);
      if (bkUst) bildiriKur();
      if (bkUst && pasifB && bkAcik) bs.setAttribute('aria-describedby', bkAcik);   // inceleme 7: "başka biçim seç" grupla birlikte okunur (odak kartta)
      if (bicimVar) { bd.open = !!(ops && ops.odakBicim); fm.appendChild(bd); fm.appendChild(by); }

      /* vpux26 (U2.3/B1.2 istemci yarısı): "Süre · 30 sn ›" aynı satır deseni. Seçili biçimin izinli süreleri (SmcAvPro.bicimBilgi(b).sure,
         sunucu matrisiyle birebir) dışındaki süre aria-disabled + gerekçe ("Bu biçim en çok 45 sn."; seçilemez, odaklanır ve okunur).
         Biçim değişince uymaz hâle gelen süre en yakın izinliye geçer; değişiklik biçim değişikliğiyle birlikte tek duyuruda söylenir. */
      const sd = el('details', 'st-acilir avp-secim avp-sure-ac'), ssm = el('summary'), soz = el('span', 'st-ozet');
      ssm.appendChild(el('span', 'avp-secim-ad', M.sure)); ssm.appendChild(soz); sd.appendChild(ssm);
      const sic = el('div', 'st-acilir-ic'), ss = el('fieldset', 'cipler avp-sure-sec'), ssira = el('div', 'cip-sira'), sad = 'avp-sure-' + (++uid);
      const sn_ = el('p', 'ck-yardim avp-sure-neden');
      sn_.id = kimlik('sn'); sn_.hidden = true;
      ss.appendChild(el('legend', 'sr', M.sure)); ss.appendChild(ssira); ss.appendChild(sn_); sic.appendChild(ss); sd.appendChild(sic);
      const sRadyo = [];
      sSec = sureler.indexOf(sonSure) >= 0 ? sonSure : sureler.indexOf(30) >= 0 ? 30 : sureler[0];   // sunucu varsayılanı 30 sn
      sureler.forEach(n => {
        const c = el('div', 'cip'), i = el('input'), l = el('label', null, f(M.ozetSure, { n }));
        i.type = 'radio'; i.name = sad; i.value = String(n); i.id = kimlik('s'); l.htmlFor = i.id; i.checked = n === sSec;
        /* aria-disabled seçenek seçilmez. Tarayıcıda kit (bilesenler.js) tıkı (oklarla gezinme de tık üretir) yakalama aşamasında zaten durdurur;
           bu dinleyici yalnız kit yüklenmezse yedek: tık iptal, önceki seçim kalır. Gerekçe duyurulmaz, aria-describedby ile okunur (inceleme 2, vpux26). */
        i.addEventListener('click', e => { if (i.getAttribute('aria-disabled') === 'true' && e && typeof e.preventDefault === 'function') e.preventDefault(); });
        i.addEventListener('change', () => { if (i.checked && i.getAttribute('aria-disabled') !== 'true') { sSec = n; soz.textContent = f(M.ozetSure, { n }); } });
        c.appendChild(i); c.appendChild(l); ssira.appendChild(c); sRadyo.push(i);
      });
      const sureUyumla = () => {   // dönüş: süre değiştiyse duyurulacak cümle
        const l = izinliSure(bSec, sureler, P), sNot = sureNedeni(l, sureler, M);
        sn_.textContent = sNot; sn_.hidden = !sNot;
        sRadyo.forEach(i => {
          if (l.indexOf(Number(i.value)) >= 0) { i.removeAttribute('aria-disabled'); i.removeAttribute('aria-describedby'); }
          else { i.setAttribute('aria-disabled', 'true'); i.setAttribute('aria-describedby', sn_.id); }
        });
        let x = '';
        if (sureler.length && l.indexOf(sSec) < 0) {
          sSec = enYakin(sSec, l);
          sRadyo.forEach(i => { i.checked = Number(i.value) === sSec; });
          x = f(M.sureCekildi, { n: sSec }) + (sNot ? ' ' + sNot : '');
        }
        soz.textContent = sureler.length ? f(M.ozetSure, { n: sSec }) : '';
        return x;
      };
      /* on: duyurunun başına eklenecek cümleler (vpux27 "Sohbet’e geç": "Biçim: Sohbet.") */
      function bicimSecildi(b, on) {
        bSec = b; ozetYaz(); ta.placeholder = f(M.istemYer, { x: ornek(b) });
        const sozler = Array.isArray(on) ? on.slice() : [];
        if (b !== OTO && ornekMi(ta.value) && ornekBicimi(ta.value) !== b) { ta.value = ornek(b); say(); sozler.push(M.ornekGuncel); }   // alandaki dokunulmamış örnek yeni biçime uyar (Otomatik'te değil)
        const s = sureUyumla();
        if (s) sozler.push(s);
        const n = niyetYaz();
        if (n) sozler.push(n);
        if (sozler.length) duyur(sozler.join(' '));   // tek duyuru: örnek, süre ve öneri kutusu değişikliği birlikte
      }
      sureUyumla();   // açılışta (son süre / dönüş biçimi) sessiz uyum
      if (sureler.length) fm.appendChild(sd);
      /* vpux219: "Ayrıntılar · Marka sesi açık ›" (sürücüde markaSesi yoksa null). inceleme 1: Düzenle/Tanımla aynı sekmede Marka sesi
         sayfasını açar; yazılan istem ve seçimler önce sekme deposuna yazılır (taslakYaz), sayfa yeniden yüklenirse form onlarla açılır */
      const secimler = () => ({ istem: ta.value, bicim: bicimVar ? bSec : null, sure: sSec, marka: sonMarka });
      const mk = markaSatiri({ acik: !!(ops && ops.odakMarka), git: () => { if (G.ta === ta) taslakYaz(secimler()); } });
      if (mk) fm.appendChild(mk.kok);

      /* vpux27 (N1.3/N3.3): yerel niyet süzgeci (SmcAvPro.niyetIpucu; ağ yok, ücretsiz, yalnız öneri). Yazma durunca 400 ms sonra; çip, biçim
         değişikliği ve form açılışı hemen çalıştırır.
         - Otomatik + hazır biçim önerisi: biçim satırının yardımı "Önerimiz: Sohbet · istemin bir yazışmaya benziyor; kesin seçim planda."
           (özetin açıklaması; duyurulmaz; inceleme 6: sunucu Otomatik'te başka biçim seçebilir, söz verilmez).
         - Elle seçilen biçim öneriyle çelişirse ya da öneri deneme aşamasındaki bir biçimse (Otomatik onu seçmeyebilir): istemin altında nötr
           ck-uyari "İstemin bir yazışmaya benziyor; Sohbet daha uygun olabilir." + btn-cizgi "Sohbet’e geç" (biçimi seçer, odak biçim satırında).
         - Biçim dışı (tanıtım/anlatım): nötr ck-uyari + btn-cizgi "AI Video’da aç" (istemi taşır; 300'ü aşarsa kısaltır ve söyler) + btn-metin
           "Yine de Viral Pro ile yap" (bu formda kapanır, alan boşalınca yeniden açılır). Başlat hiç engellenmez, amber yalnız Başlat.
         Kutu rolsüz; yalnız değişince bir kez duyurulur (dönüş değeri çağıranın tek duyurusuna eklenir). */
      let niyetAnah = '', disiKapali = false;
      const ilkBuyuk = x => x.charAt(0).toLocaleUpperCase(EN ? 'en' : 'tr') + x.slice(1);
      const niyetKutu = (baslik, ey) => {
        const o = G.odak, k = durum('bilgi', { baslik }, null, ey, true);
        G.odak = o;   // durum() kutu başlığını odak hedefi yapar; formun odağı değişmez
        k.className += ' avp-niyet-kutu';
        return k;
      };
      niyetYaz = () => {
        if (G.niyetT) { clearTimeout(G.niyetT); G.niyetT = null; }
        let ip = null;
        try { ip = typeof P.niyetIpucu === 'function' ? P.niyetIpucu(ta.value) : null; } catch (e) { ip = null; }
        /* vpux42: anlatı yapısı (sunucu yapiIsaret ile birebir). "an" yapısında (gün akışı, perde arkası, hikâye, öncesi-sonrası; POV ve
           madde yapıları değil) sunucu Otomatik'te listeyi konuya daraltır (otoYapiDaralt). İnceleme 1: daraltma koşulu sunucuyla aynı
           (SmcAvPro.otoYapiKonu: güçlü oyun işareti yoksa; sohbet işareti güçlü ya da zayıf olsa da) → Otomatik'te ve elle seçilmiş Konu
           odaklı'da öneri Konu odaklı (Sohbet önerilmez, "Sohbet'e geç" açılmaz). Başka bir biçim elle seçiliyken yalnız istemde biçim işareti
           yoksa Konu odaklı önerilir (kişi bilerek Sohbet seçtiyse yazışma istemi ona bırakılır). Biçim dışı kutusu bundan etkilenmez. */
        let yp = null, anK = '';
        try { yp = typeof P.yapiIpucu === 'function' ? P.yapiIpucu(ta.value) : null; } catch (e) { yp = null; }
        yapiIp = yp && yapiSuz(yp.yapi) && M['yy_' + yp.yapi] ? yp.yapi : '';
        try { anK = yapiIp && typeof P.otoYapiKonu === 'function' ? P.otoYapiKonu(ta.value, bicimVar ? bicimler.filter(x => !betaMi(x, B, P)) : null) : ''; } catch (e) { anK = ''; }
        if (anK && !(ip && ip.bicim_disi === true) && (!ip || bSec === OTO || bSec === 'konu')) ip = { bicim: 'konu', neden: 'konu', guclu: false, celiski: false };
        if (!ta.value.trim()) disiKapali = false;
        const b = ip && ip.bicim && bicimVar && bicimler.indexOf(ip.bicim) >= 0 && ip.bicim !== pasifB ? ip.bicim : '';   // vpux29: önceki biçim önerilmez
        /* vpux33: "kesin" öneri = konu (sunucu güçlü işaret yokken ve çelişkide konuyu başa alır) ya da çelişkisiz güçlü oyun işareti (sunucu
           bekçisi o biçimi başa koyar). Sohbet de yalnız güçlü ve çelişkisiz işarette: zayıf sohbet işaretinde ("LinkedIn DM ile …") sunucu
           ["konu","sohbet"] döner, Otomatik söz vermez. Zayıf oyun işareti elle seçilmiş başka bir biçimde yalnız Konu odaklı seçili değilse
           "geç" önerir. Eski çekirdekte (guclu alanı yok) öneri eskisi gibi kesin sayılır. */
        const kesin = !!b && (b === 'konu' || (ip.guclu !== false && ip.celiski !== true));
        let tur = '';
        otoOneri = '';
        const nd = b === 'konu' && yapiIp ? M['ny_' + yapiIp] : M['n_' + b];   // vpux42: yapı biliniyorsa neden ondan ("istemin bir günün akışını anlatıyor")
        if (b && bSec === OTO) { if (kesin && !betaMi(b, B, P)) otoOneri = f(M.niyetOneri, { b: bAd(b), n: nd }); else if (kesin) tur = 'gec'; }
        else if (b && bSec !== b && (kesin || bSec !== 'konu')) tur = 'gec';
        else if (!b && ip && ip.bicim_disi === true && !disiKapali) tur = 'disi';
        if (bicimVar) ozetYaz();
        const anah = tur === 'gec' ? 'gec:' + b + ':' + (b === 'konu' ? yapiIp : '') : tur;
        if (anah === niyetAnah) return '';
        niyetAnah = anah; nk.textContent = ''; nk.hidden = !tur;
        if (!tur) return '';
        const baslik = tur === 'gec' ? f(M.niyetGec, { n: ilkBuyuk(nd), b: bAd(b) }) : M.disiBaslik;
        nk.appendChild(tur === 'gec' ? niyetKutu(baslik, [{ x: M['gec_' + b], sinif: 'btn-cizgi', fn: () => bicimeGec(b) }])
          : niyetKutu(baslik, [{ x: M.avAc, sinif: 'btn-cizgi', fn: avAc }, { x: M.yineDe, sinif: 'btn-metin', fn: yineDe }]));
        return baslik;
      };
      /* "Sohbet’e geç": radyo seçilir (biçim satırı kapalı kalır), tek duyuru "Biçim: Sohbet." (+ örnek/süre), odak biçim satırının özetinde
         (basılan düğme kutuyla birlikte kalkar) */
      function bicimeGec(b) {
        radyolar.forEach(i => { i.checked = i.value === b; });
        bicimSecildi(b, [f(M.bicimGecti, { b: bAd(b) })]);
        try { bsm.focus(); } catch (e) { /* yok */ }
      }
      /* "AI Video’da aç": istem AI Video alanına (300 karakter; uzunsa kelime sınırında kısaltılır ve söylenir) yazılır, sekme değişir, odak
         o alanda. Alanda başka metin varsa önce sorar (Dene çipinin onayıyla aynı desen). Alan yoksa (AI Video başka ekranda) sekme değişir,
         istem panoya kopyalanır ve toast söyler (inceleme 5). Bildiri kit toast'unda (VP paneli gizlenince canlı bölgesi okunmaz). */
      function avAc(e) {
        const t = d.querySelector('#aivideo-kok textarea.av-istem'), dg = e && (e.currentTarget || e.target);
        const x = avIstem(ta.value, t && t.maxLength > 0 ? t.maxLength : AV_ISTEM_MAX);
        const tasi = () => {
          const yaz = !!t && t.isConnected !== false;
          if (yaz) {
            t.value = x.metin;
            try { t.dispatchEvent(new w.Event('input', { bubbles: true })); } catch (er) { /* eski tarayıcı */ }
          }
          const ck = w.ck, bildir = m => { if (ck && typeof ck.toast === 'function') ck.toast({ metin: m, tur: 'bilgi' }); };
          if (!yaz) {   // inceleme 5: AI Video başka ekranda (alan yok) — istem panoya kopyalanır ve söylenir; sessizce kaybolmaz
            const pano = w.navigator && w.navigator.clipboard;
            let p = null;
            try { p = pano && typeof pano.writeText === 'function' ? pano.writeText(x.metin) : null; } catch (er) { p = null; }
            aiVideoyaGec();
            if (p && typeof p.then === 'function') p.then(() => bildir(M.avKopya), () => bildir(M.avTasinmadi)); else bildir(M.avTasinmadi);
            return;
          }
          aiVideoyaGec();
          try { t.focus(); } catch (er) { /* yok */ }
          bildir(x.kisaldi ? f(M.avKisaldi, { n: x.max }) : M.avTasindi);
        };
        const eski = t && typeof t.value === 'string' ? t.value.trim() : '';
        if (!eski || eski === x.metin) { tasi(); return; }
        const O = w.ckOdak, ck = w.ck;
        if (O && typeof O.onayDialog === 'function' && ck && typeof ck.onayla === 'function') {
          O.onayDialog({ baslik: M.avSoru, metin: M.avMetin, tamam: M.avTamam, iptal: M.ornekVazgec, tehlike: true, donus: [dg].filter(Boolean) })
            .then(ok => { if (ok) tasi(); }, () => {});
          return;
        }
        if (typeof w.confirm === 'function' && !w.confirm(M.avSoru + ' ' + M.avMetin)) return;
        tasi();
      }
      /* "Yine de Viral Pro ile yap": kutu bu formda kapanır (alan boşalınca yeniden açılabilir), odak Başlat'ta (sıradaki adım) */
      function yineDe() {
        disiKapali = true; niyetYaz();
        try { bb.focus(); } catch (e) { /* yok */ }
      }
      ta.addEventListener('input', () => {
        if (G.niyetT) clearTimeout(G.niyetT);
        G.niyetT = setTimeout(() => { G.niyetT = null; if (G.ta !== ta) return; const n = niyetYaz(); if (n) duyur(n); }, NIYET_MS);
      });

      /* O11: süre + tur bilgi satırında; maliyet + günlük sınır ayrı satırda, birincil düğmenin hemen üstünde (kural/rakam aynı) */
      fm.appendChild(el('p', 'ck-yardim avp-form-bilgi', Number(B.tur_max) > 0 ? M.notSure + ' ' + f(M.notTur, { n: B.tur_max }) : M.notSure));
      if (bildiri && !bkUst && !kilitUst) bildiriKur();
      if (ops && ops.odakBicim && bicimVar) G.odak = radyolar.filter(r => r.checked)[0] || G.odak;
      G.ta = ta;
      G.tut = () => { if (ta.value.trim()) taslakYaz(secimler()); else taslakSil(); };
      if (ops && ops.odakIstem) G.odak = ta;
      if (ops && ops.odakMarka && mk) G.odak = mk.tetik;   // vpux219 inceleme 3: yasak kelime taslağından dönüş   // vpux24 (U4.5): "İstemi düzenle" dönüşü; odakla() imleci sona koyar
      const mal = Number(B.hak) > 0 ? f(M.notHak, { n: B.hak }) : M.notHakYok;
      const ml = el('p', 'avp-maliyet avp-form-maliyet', B.sinirsiz === true ? mal + ' ' + M.notSinirsiz : Number(B.gunluk) > 0 ? mal + ' ' + f(M.notGunluk, { n: B.gunluk }) : mal);  // 23.12 yönetici: gunluk null + sinirsiz
      ml.id = kimlik('fm'); fm.appendChild(ml);
      const ey = el('div', 'av-eylem'), bb = dugme(M.basla, 'btn-ana');
      const kilit = !!(bk && bildiri.kilit);
      bb.type = 'submit'; bb.setAttribute('data-birincil', ''); bb.setAttribute('aria-describedby', kilit ? bkAcik : ml.id);
      if (kilit) bb.setAttribute('aria-disabled', 'true');
      ey.appendChild(bb); fm.appendChild(ey);
      niyetYaz();   // vpux27: açılışta (forma dönüş, Planı değiştir) sessiz: kutu kurulur, duyurulmaz
      fm.addEventListener('submit', e => {
        e.preventDefault();
        if (kilit) { duyur(bildiri.baslik + '. ' + bildiri.metin); return; }   // günlük sınır doldu: istek gitmez. Kit varken aria-disabled düğmenin olayını kit durdurur; bu dal kit yoksa güvenlik ağı
        const ist = ta.value.trim();
        const h = ist.length < 3 ? M.istemKisa : ist.length > ISTEM_MAX ? M.istemUzun : '';
        ah.textContent = h; ah.hidden = !h;
        if (h) { ta.setAttribute('aria-invalid', 'true'); ta.setAttribute('aria-describedby', sy.id + ' ' + ah.id); ta.focus(); return; }
        ta.removeAttribute('aria-invalid'); ta.setAttribute('aria-describedby', sy.id);
        sonIstem = ist; sonBicim = bicimVar ? bSec : null; sonSure = sSec;   // vpux26 B1.7: forma dönüşte son seçimler gelir
        G.tut();
        const g = { istem: ist, bicim: bicimVar && bSec ? bSec : OTO, dil: EN ? 'en' : 'tr' };
        kosuOto = g.bicim === OTO;
        if (sSec > 0) g.sure_sn = sSec;
        const ms = mk ? mk.deger() : null;   // vpux219: yalnız seçim anlamlıyken (profil var / okunamadı / okunuyor)
        if (ms !== null) { g.marka_sesi = ms; sonMarka = ms; }
        calis(() => surucu.baslat(g), '', true);
      });
      govde.appendChild(fm);
    }

    /* ---- vpux219 (GX4.1 / G11): formda "Ayrıntılar · Marka sesi açık ›" ----
       AI Video'nun kapalı Ayrıntılar satırı deseni (details.st-acilir, sağda o anki değer). Profil sürücüden okunur (GET /app/voice özeti:
       ton kimlikleri + yasak kelime sayısı); kişinin seçimi yalnız bu sayfada bellekte (sonMarka). Durumlar: okunuyor → var | kismi | yok |
       hata. var ve hata'da kit ck-onay "Marka sesimi kullan" (varsayılan açık; hata'da sunucu profili kendisi okur, yoksa blok gitmez); yok/kismi'de
       onay kutusu yok, Marka sesi sayfasına bağlantı (btn-metin). deger(): true/false (var, hata, okunuyor) | null (yok, kismi: alan gitmez).
       Özet ve iç metin yerinde değişir (satır kapalı: düzen kayması yok); duyuru yok (değişiklik kişinin eylemi değil). */
    function markaSatiri(mo) {
      if (typeof surucu.markaSesi !== 'function') return null;
      const md = el('details', 'st-acilir avp-secim avp-marka-ac'), msm = el('summary'), moz = el('span', 'st-ozet');
      if (mo && mo.acik) md.open = true;
      msm.appendChild(el('span', 'avp-secim-ad', M.ayrinti)); msm.appendChild(moz); md.appendChild(msm);
      const mic = el('div', 'st-acilir-ic avp-marka-ic');
      md.appendChild(mic);
      let durumM = 'okunuyor', acik = sonMarka !== false, ozet = null;
      const bag = (x, ad) => {
        const a = el('a', 'btn btn-metin avp-marka-bag', x); a.href = M.markaYol; a.setAttribute('aria-label', ad);
        if (mo && typeof mo.git === 'function') a.addEventListener('click', () => { try { mo.git(); } catch (e) { /* depo yok */ } });
        return a;
      };
      const ozetYaz = () => {
        moz.textContent = durumM === 'okunuyor' ? '' : durumM === 'yok' ? M.markaYokOzet : durumM === 'kismi' ? M.markaEksikOzet : acik ? M.markaAcik : M.markaKapali;
      };
      const metaYaz = () => {
        if (durumM === 'hata') return M.markaOkunamadi;
        const t = ozet.tonlar.map(x => M['ton_' + x] || x);
        const n = ozet.yasak_n;
        return [t.length ? f(M.markaTon, { t: t.join(', ') }) : M.markaTonYok, n === 1 ? M.markaYasakBir : n > 1 ? f(M.markaYasak, { n }) : M.markaYasakYok].join(' · ');
      };
      /* inceleme 2: yeniden çizim (Geri ile dönüşte güncel profil) odaktaki öğeyi silmesin: odak satırın içindeyse aynı türdeki yeni öğeye
         (onay kutusu ya da bağlantı) geçer; o tür artık yoksa satırın başlığına */
      const ciz = () => {
        const od = d.activeElement;
        const odTur = !od || od === mic || typeof mic.contains !== 'function' || !mic.contains(od) ? null : od === cbM ? 'kutu' : 'bag';
        cizIc();
        if (odTur) { const y = (odTur === 'kutu' ? cbM : bagM) || msm; try { y.focus(); } catch (e) { /* yok */ } }
      };
      let cbM = null, bagM = null;   // son çizimin onay kutusu ve bağlantısı
      const cizIc = () => {
        mic.textContent = ''; cbM = null; bagM = null;
        ozetYaz();
        if (durumM === 'okunuyor') { mic.appendChild(el('p', 'ck-meta avp-marka-meta', M.markaOkunuyor)); return; }
        if (durumM === 'yok' || durumM === 'kismi') {
          const sat = el('div', 'avp-marka-satir');
          sat.appendChild(el('p', 'ck-meta avp-marka-meta', durumM === 'yok' ? M.markaYok : M.markaEksik));
          bagM = sat.appendChild(durumM === 'yok' ? bag(M.markaTanimla, M.markaTanimlaAd) : bag(M.markaDuzenle, M.markaDuzenleAd));
          mic.appendChild(sat);
          return;
        }
        const lb = el('label', 'ck-onay avp-marka-onay'), cb = el('input');
        cb.type = 'checkbox'; cb.checked = acik; cb.id = kimlik('mk');
        cb.addEventListener('change', () => { acik = !!cb.checked; sonMarka = acik; ozetYaz(); });
        lb.appendChild(cb); lb.appendChild(el('span', null, M.markaKullan));
        const sat = el('div', 'avp-marka-satir'), mt = el('p', 'ck-meta avp-marka-meta', metaYaz());
        mt.id = kimlik('mm'); cb.setAttribute('aria-describedby', mt.id);
        sat.appendChild(mt); bagM = sat.appendChild(bag(M.markaDuzenle, M.markaDuzenleAd)); cbM = cb;
        mic.appendChild(lb); mic.appendChild(sat);
      };
      const oku = yenile => {
        let p;
        try { p = surucu.markaSesi(yenile ? { yenile: true } : undefined); } catch (e) { p = null; }
        if (!p || typeof p.then !== 'function') { durumM = 'hata'; ciz(); return; }
        p.then(o => {
          if (!md.isConnected && md.isConnected !== undefined) return;   // form başka ekrana geçti
          ozet = o && typeof o === 'object' ? o : { durum: 'yok', tonlar: [], yasak_n: 0 };
          durumM = ozet.durum === 'var' || ozet.durum === 'kismi' ? ozet.durum : 'yok';
          ciz();
        }, () => {
          if (!md.isConnected && md.isConnected !== undefined) return;
          durumM = 'hata'; ciz();
        });
      };
      ciz();
      oku(false);
      G.markaYenile = () => oku(true);
      return { kok: md, tetik: msm, deger: () => (durumM === 'yok' || durumM === 'kismi' ? null : acik) };
    }

    /* ---- durum sözleşmesi (O12, Viral Pro kopyası; AI Video hattıyla dosya paylaşmaz) ----
       durum(tur, metin, kod, eylem) → öğe. tur: 'hata' = ck-durum ck-durum--hata (role=alert, yalnız kullanıcı eyleminden sonra
       gelen sonuçta), 'uyari' = ck-uyari ck-uyari--uyari (role=status; hata değil). Rol yalnız başlık+metin+ek sarmalında: düğmeler ve
       kod satırı duyuruya girmez. metin: { baslik, metin, ek } (ek: veride varsa ikinci satır, uydurulmaz). kod: iç kod yalnız hata
       kutusunun ck-durum__kod satırında görünür. eylem: [{ x, sinif, fn, birincil }]; data-birincil (amber) yalnız ilk birincile konur.
       Kutu başlığı tabIndex=-1: G.odak (odakla() oraya taşır).
       AX1: 'bilgi' = nötr ck-uyari (kit varsayılanı, role=status); eylemde not → düğme satırının altında tek ck-yardim satırı,
       düğmenin aria-describedby'ı (ör. "Yeniden başlatmak günlük Pro sayından düşer."). rolsuz: kutuya role konmaz (form bildirisi;
       duyuru tek kaynaktan, duyur() ile — aynı metin iki canlı bölgeden okunmaz). */
    /* kit ikon ailesi (24×24, 1,75 çizgi; kit/panel/ornek i-uyari = üçgen + ünlem); süs: aria-hidden; createElementNS yoksa (eski ortam) ikonsuz.
       vpux27: "Örnekle doldur" düğmesinin simgesi Dene çipleriyle kalktı */
    const SVGNS = 'http://www.w3.org/2000/svg', UCGEN = ['M12 4l9 16H3z', 'M12 10v4M12 17v.5'];
    function ikon() {
      if (typeof d.createElementNS !== 'function') return null;
      const s = d.createElementNS(SVGNS, 'svg');
      s.setAttribute('class', 'ck-ikon avp-ikon'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
      UCGEN.forEach(x => { const p = d.createElementNS(SVGNS, 'path'); p.setAttribute('d', x); s.appendChild(p); });
      return s;
    }
    function durum(tur, metin, kod, eylem, rolsuz) {
      const uyari = tur === 'uyari' || tur === 'bilgi', on = uyari ? 'ck-uyari' : 'ck-durum';
      const k = el('div', tur === 'bilgi' ? 'ck-uyari avp-uyari' : uyari ? 'ck-uyari ck-uyari--uyari avp-uyari' : 'ck-durum ck-durum--hata avp-durum-kutu');
      if (kod) k.setAttribute('data-kod', kod);   // iç kod yalnız öznitelikte; görünen satır kodGor() ile
      const ik = tur === 'bilgi' ? null : ikon();   // AX11 C06-3/C08-2: hata = ikon dairesi (ck-durum__ikon), uyarı = .ck-uyari>.ck-ikon (renk kitten)
      if (ik && uyari) k.appendChild(ik);
      else if (ik) { const dk = el('span', 'ck-durum__ikon'); dk.setAttribute('aria-hidden', 'true'); dk.appendChild(ik); k.appendChild(dk); }
      const ic = el('div', uyari ? 'ck-uyari__govde' : 'avp-durum-ic');
      if (!rolsuz) ic.setAttribute('role', uyari ? 'status' : 'alert');
      const hb = el(uyari ? 'p' : 'h3', on + '__baslik', metin.baslik);
      hb.tabIndex = -1;
      if (G) G.odak = hb;
      ic.appendChild(hb);
      const mp = metin.metin ? ic.appendChild(el('p', on + '__metin', metin.metin)) : null;
      if (Array.isArray(metin.idler)) {   // vpux24 inceleme 3: aria-describedby için başlık + metin kimlikleri (eylem düğmeleri hariç)
        hb.id = kimlik('db'); metin.idler.push(hb.id);
        if (mp) { mp.id = kimlik('dm'); metin.idler.push(mp.id); }
      }
      if (Array.isArray(metin.liste) && metin.liste.length) {   // vpux23: ihlal cümleleri (en çok 2) madde listesi
        const ul = el('ul', on + '__metin avp-dnt-liste');
        metin.liste.forEach(x => ul.appendChild(el('li', null, x)));
        ic.appendChild(ul);
      }
      if (metin.ek) ic.appendChild(el('p', on + '__metin avp-durum-ek', metin.ek));
      k.appendChild(ic);
      const ey = el('div', on + '__eylem');
      let birincil = false, notP = null;
      (eylem || []).forEach(a => {
        let b;
        if (a.href) { b = el('a', 'btn ' + (a.sinif || 'btn-cizgi'), a.x); b.href = a.href; }   // vpux24: çare başka sayfadaysa bağlantı (Ayarlar sayfası)
        else b = dugme(a.x, a.sinif || 'btn-cizgi', a.fn);
        if (a.birincil && !birincil) { birincil = true; b.setAttribute('data-birincil', ''); }
        if (a.not && !notP) { notP = el('p', 'ck-yardim avp-eylem-not', a.not); notP.id = kimlik('en'); b.setAttribute('aria-describedby', notP.id); }
        ey.appendChild(b);
      });
      if (ey.firstChild) k.appendChild(ey);
      if (notP) k.appendChild(notP);
      if (kod && (!uyari || metin.kodGor)) k.appendChild(el('p', 'ck-durum__kod', f(M.kod, { k: kodGor(kod, metin.http) })));   // vpux23: uyarıda yalnız istenirse (VP-DNT)
      return k;
    }

    /* ---- bekleme: aşama listesi (ol, etkin aşamada aria-current="step"); çubuk yalnız ölçülebilir ilerlemede görünür ---- */
    const ASAMA = ['plan', 'sahne', 'cizim', 'inceleme'];
    const ASAMA_NO = { yonet: 0, sahne: 1, temas: 2, imza: 3, onar: 3, yeniciz: 3, elestiri: 3, bitti: ASAMA.length };   // vpux44: onar ve yeniciz (kapının yeniden çizimi) = inceleme
    /* vpux28: iptal onayı tek yerde: "İptal et" ve "Planı değiştir" aynı soruyu (metin, tehlike tonu aynı) sorar; onayda iş bu koşuysa
       sürücü durur ve sonra() ekranı kurar (form). Kit diyalog kapanırken odağı açılıştaki öğeye geri verir; o öğe artık .sr başlıksa (ya
       da odak düştüyse) bir tur sonra G.odak'a alınır — onayDialog'un kendi denetiminden sonra çalışır. Kit yoksa sormadan (eski davranış). */
    /* vpux35a inceleme 2: plan kuyrukta yazılıyorsa (sunucu yönetmeni tarayıcıdan bağımsız sürdürür) iptal planı durdurmaz: onay bunu
       söyler (tehlike tonu yok), onayda yalnız bu sayfadaki bekleme biter; plan bitince Projeler'de durur. sonra(arka) metni seçer */
    /* vpux35b: hangi aşama sunucuda kuyrukta → 'plan' (yönetmen: bu koşu kuyruğa aldı ya da /pro/is arka), 'sahne' (yalnız /pro/is arka;
       sürücü durgunlukta tarayıcıya döndüyse false gelir) ya da null (kuyruk yok, kalite turları) */
    function arkaPlan() {
      try {
        const s = surucu.durum();
        if (!s) return null;
        if (s.adim === 'yonet' && (s.kuyruk === true || s.arka === true)) return 'plan';
        if (s.adim === 'sahne' && s.arka === true) return 'sahne';
      } catch (e) { /* eski sürücü */ }
      return null;
    }
    /* vpux37: turun eleştirisi sunucuda kuyrukta mı (sürücü durum().elestiriArka; eski sürücüde false) */
    function elestiriKuyrukta() {
      try { const s = surucu.durum(); return !!(s && s.elestiriArka === true); } catch (e) { return false; }
    }
    /* vpux35b: kapatma uyarısı aşamaya göre (aynı öğe, yalnız metin; duyurulmaz). vpux37: kalite turunun incelemesi kuyruktaysa "bu tur
       sunucuda tamamlanır; sonraki turlar için sekme açık kalmalı" (vpux36 PR "Sonraki iş") */
    function kapatYaz() {
      if (!G || !G.kapat) return;
      const t = arkaPlan() ? M.kapatUyariArka : elestiriKuyrukta() ? M.kapatUyariTur : M.kapatUyari;
      if (G.kapat.textContent !== t) G.kapat.textContent = t;
    }
    /* vpux35b inceleme 2: sahneler kuyruktayken "Planı değiştir" (tip 'plan') beklemeyi bırakmayı değil yeni planı sorar: eski video sunucuda
       tamamlanır, yeni plan yeni bir Pro video olur (günlük sınır cümlesi planiDegistir'de, hak metni aynı) */
    function iptalSor(no, dg, sonra, tip) {
      const arka = arkaPlan(), pd = arka === 'sahne' && tip === 'plan';
      const yap = () => {
        if (!aktif || no !== kosu) return;
        aktif = false; kosu++; surucu.iptal(); bas.textContent = M.baslik; sonra(arka); odakla();
        w.setTimeout(() => { const a = d.activeElement; if (G.odak && (!a || a === d.body || a === bas || !a.isConnected)) odakla(); }, 0);
      };
      const O = w.ckOdak, ck = w.ck;
      if (!O || typeof O.onayDialog !== 'function' || !ck || typeof ck.onayla !== 'function') { yap(); return; }
      O.onayDialog({ baslik: pd ? M.planDegisSoruArka : arka ? M.iptalSoruArka : M.iptalSoru,
        metin: pd ? M.planDegisMetinArka : arka === 'sahne' ? M.iptalMetinArkaSahne : arka ? M.iptalMetinArka : M.iptalMetin,
        tamam: pd ? M.planDegisTamamArka : arka ? M.iptalTamamArka : M.iptalTamam,
        iptal: M.iptalVazgec, tehlike: !arka, donus: [dg, '#avp-panel .avp-aciklama', bas] })
        .then(ok => { if (ok) yap(); }, () => {});
    }
    function bekle(baslik) {
      temizle();
      const rev = baslik === M.revizeBaslik;   // revize: başlık işin kendisi ("Notunla revize hazırlanıyor"), durum satırında tekrar etmez
      ust.className = 'avp-ust';   // AX5 O5: tek görünür başlık; adım metni aşama listesinin altındaki durum satırında
      const b = el('div', 'avp-bekle');
      b.setAttribute('aria-busy', 'true');
      /* AX7 C05-3: sonuç ekranının ızgarası (sol sütun | yazılar). vpux28 (G16): sol sütunda (dar ekranda yazıların altında) plan kartının
         yeri: yönetmen planı gelene kadar kartın kendi ölçüsünde ck-iskelet satırları (aria-hidden), 'is' olayında kart aynı kutuda kurulur
         (kutu yüksekliği sabit, aivideo-pro.css: CLS 0; 9:16 boş levha kalktı, 390'da sayfa kısalır) */
      const izg = el('div', 'avp-sonuc-izgara avp-bekle-izgara'), sag = el('div', 'avp-bekle-sag'), pk = el('div', 'avp-plan avp-plan--bekliyor');
      pk.setAttribute('aria-hidden', 'true');
      ['ck-iskelet--baslik ck-iskelet--w80', 'ck-iskelet--metin ck-iskelet--w40', 'ck-iskelet--metin', 'ck-iskelet--metin ck-iskelet--w80', 'ck-iskelet--metin ck-iskelet--w60', 'ck-iskelet--metin ck-iskelet--w80']
        .forEach(c => pk.appendChild(el('div', 'ck-iskelet avp-plan-isk ' + c)));
      G.plan = pk; G.planSatir = []; G.sahneBitti = 0; G.planSus = false; G.turMetin = ''; G.rev = rev;
      G.asamalar = el('ol', 'avp-asamalar');
      G.asamalar.setAttribute('aria-label', M.asamaListe);
      G.asama = ASAMA.map(a => {
        const li = el('li', 'avp-asama'), ek = el('span', 'avp-asama-ek'), sr = el('span', 'sr');
        li.setAttribute('data-durum', 'bekliyor');
        li.appendChild(el('span', 'avp-asama-ad', M['a_' + a])); li.appendChild(ek); li.appendChild(sr);
        G.asamalar.appendChild(li);
        return { li, ek, sr };
      });
      G.asamaNo = -1;
      G.ilerleme = el('progress', 'ck-ilerleme av-ilerleme avp-ilerleme');
      G.ilerleme.setAttribute('data-bos', '');   // inceleme 10: hidden değil (kit :where([hidden]) yerini kaldırır); visibility ile yer korunur
      G.mesaj = el('p', 'av-yazi avp-mesaj', rev ? '' : baslik || '');   // tek durum satırı: aşamanın insan mesajı ya da listede olmayan durum
      G.mesajAdim = null; G.sonAdim = null; G.mesajlar = {};   // mesajlar: aşamaya dönülünce son gösterilen insan mesajı geri gelir
      sag.appendChild(G.asamalar); sag.appendChild(G.ilerleme); sag.appendChild(G.mesaj);
      /* geçen süre yalnız görsel (aria-hidden, canlı bölge dışında, her saniye); ekran okuyucu sabit süre cümlesini okur. vpux28 (U3.3): satır
         14 px --ink (bekleyen kişinin baktığı bilgi); kapatma uyarısı kutu değil tek satır ck-yardim (anlam aynı, rolsüz: kalıcı bilgi) */
      const sp = el('p', 'avp-sure'), sg = el('span', null), bilgi = el('p', 'ck-yardim avp-kapat', M.kapatUyari);
      G.kapat = bilgi;
      sg.setAttribute('aria-hidden', 'true');
      sp.appendChild(sg); sp.appendChild(el('span', 'sr', M.notSure));
      sag.appendChild(sp); sag.appendChild(bilgi);
      /* vpux210 (GX3.5): revize beklerken önceki sürüm kaybolmaz: özgün önizleme karesi soluk küçük resim (önizleme açıldıysa; tuvalden
         kopya, ağ yok) + "Sürüm n hazır kalıyor". Görsel süs (aria-hidden), cümle yardım satırı */
      const kk = rev && kosuKaynak && kosuKaynak.r ? kosuKaynak : null;
      if (kk) {
        const n = surumNo(kk.r);
        const fg = el('figure', 'avp-onceki');
        if (kk.hazir && kk.cv) {
          const c = el('canvas', 'avp-onceki-tuval');
          c.width = KARE.w; c.height = KARE.h; c.setAttribute('aria-hidden', 'true');
          try { const cx = c.getContext('2d'); if (cx) cx.drawImage(kk.cv, 0, 0, KARE.w, KARE.h); fg.appendChild(c); } catch (e) { /* kopyalanamadı: yalnız cümle */ }
        }
        fg.appendChild(el('figcaption', 'ck-yardim avp-onceki-not', f(M.surumKalir, { n })));
        sag.appendChild(fg);
      }
      /* AX7 inceleme: kaldığı yerden süren işte (sayfa yenilendi / "Kaldığı yerden dene") işin başlangıç anı bilinmez: süre satırı
         görünmez (0:00'dan sayıp "genelde 4–8 dk" demek yanıltır). 8 dk aşılınca beklenen süre yerine "bu sefer biraz uzun sürüyor" */
      const saat = () => (w.Date || Date).now(), t0 = saat();   // sekme arka plandayken aralık seyrekleşse de süre saatten hesaplanır
      const sure = () => { const n = Math.max(0, Math.floor((saat() - t0) / 1000)); sg.textContent = f(n > 480 ? M.sureUzun : M.sureGecti, { s: Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0') }); };
      if (baslik === (S.ADIM && S.ADIM[EN ? 'en' : 'tr'] || {}).devam) sg.hidden = true;
      else { sure(); if (typeof w.setInterval === 'function') G.sayac = w.setInterval(sure, 1000); }
      const ey = el('div', 'av-eylem');
      const no = kosu;
      const ib = dugme(M.iptal, 'btn-cizgi', () => iptalSor(no, ib, arka => form({ tur: 'bilgi', baslik: arka === 'sahne' ? M.iptalNotArkaSahne : arka ? M.iptalNotArka : M.iptalNot })));
      ey.appendChild(ib);
      sag.appendChild(ey);
      izg.appendChild(sag); izg.appendChild(pk); b.appendChild(izg);
      govde.appendChild(b);
      bas.textContent = rev ? baslik : M.bekleBaslik;
    }
    /* vpux28 (G16/N2.1/U3.1): plan kartı. İskeletin kutusunda (aynı öğe, sınıf değişir; rol yok, h3 adı yeter — inceleme 8): h3 başlık, meta
       iki satır (biçim [+ "(otomatik seçildi)"] [+ beta rozeti] / n sahne · süre), ol en çok 6 sahne satırı (+n sahne daha), "Planı değiştir"
       (revizede yok: onay notu ve önceki sonucu silip boş forma götürürdü — inceleme 5). Satırlar sahneler hazırlandıkça ✓ alır (planIsaretle).
       Duyuru tek: yeni planda "Plan hazır: biçim, n sahne. Başlık" (başlık sonda: kendi noktalaması cümleyi bozmaz; sıradaki adım cümlesi bir
       kez susar); kaldığı yerden sürmede sessiz. Sahne listesi yoksa (denetimden geçmeyen proje: metin gösterilmez) iskelet kalır. */
    function planKur(v) {
      if (!G || !G.plan) return;
      const o = planOzeti(v && v.proje, yorumAl(v && v.proje));
      if (!o) return;
      const k = G.plan;
      k.textContent = ''; k.className = 'avp-plan'; k.removeAttribute('aria-hidden');
      if (G.planRO) { G.planRO.disconnect(); G.planRO = null; }
      const h = el('h3', 'avp-plan-ad', o.baslik || M.a_plan), mt = el('p', 'avp-plan-meta'), bc = el('span', 'avp-plan-bicim'), sy = el('span', 'avp-plan-say');
      if (v.devam) kosuDevam = true;
      const oto = kosuOto && !kosuDevam;
      const ya = o.yapi && M['ya_' + o.yapi] ? M['ya_' + o.yapi] : '';   // vpux42: "Konu odaklı · Gün akışı"
      bc.textContent = bicimAdi(o.bicim) + (ya ? ' · ' + ya : '') + (oto ? ' ' + M.planOto : '');
      if (o.bicim && betaMi(o.bicim, B, P)) bc.appendChild(el('span', 'ck-rozet avp-beta', M.beta));
      if (o.bicim) mt.appendChild(bc);   // sunucu biçimi her zaman yazar (enum); eski/eksik veride boş ad ve fazladan ayraç yok
      sy.appendChild(el('span', null, f(M.planSahne, { n: o.n })));
      if (o.sn > 0) sy.appendChild(el('span', null, f(M.ozetSure, { n: o.sn })));
      mt.appendChild(sy);
      /* vpux33: atanan kanca (soru yok) meta'nın kendi satırında: dar ekranda "n sahne · süre ·" sonunda boşta ayraç kalmaz (inceleme 7) */
      if (o.kanca && M['k_' + o.kanca]) mt.appendChild(el('span', 'avp-plan-kanca', f(M.planKanca, { k: M['k_' + o.kanca] })));
      /* vpux33: yönetmenin brif'inden "Kitle: …" ve "Açı: …" ayrı satırda, her biri tek satır (…); Açı uzun Kitle'nin arkasında kaybolmaz
         (inceleme 6). Kart yüksekliği sabit, CLS 0 */
      const yr = el('p', 'avp-plan-yorum');
      if (o.kitle) yr.appendChild(el('span', null, f(M.planKitle, { x: o.kitle })));
      if (o.aci) yr.appendChild(el('span', null, f(M.planAci, { x: o.aci })));
      const ol = el('ol', 'avp-plan-sahne');
      ol.setAttribute('aria-label', M.planListe);
      G.planSatir = o.satirlar.map((x, i) => {
        const li = el('li', null), sr = el('span', 'sr');
        li.setAttribute('data-durum', 'bekliyor');
        li.appendChild(el('span', 'avp-plan-metin', x || f(M.planSahneNo, { i: i + 1 }))); li.appendChild(sr);
        ol.appendChild(li);
        return { li, sr };
      });
      const dh = el('p', 'avp-plan-daha');
      k.appendChild(h); k.appendChild(mt); if (yr.firstChild) k.appendChild(yr); k.appendChild(ol); k.appendChild(dh);
      G.planSig = { ol, daha: dh, satir: G.planSatir, toplam: o.n };
      dahaYaz(G.planSatir.length);
      if (!G.rev) {
        const no = kosu, eski = { baslik: o.baslik, bicim: o.bicim };
        const pd = dugme(M.planDegistir, 'btn-cizgi avp-plan-degistir', () => iptalSor(no, pd, arka => planiDegistir(eski, arka), 'plan'));
        k.appendChild(pd);
      }
      G.planBicim = o.bicim; G.planYapi = o.yapi;   // vpux42: an yapılarında aşama cümlesi anlardan söz eder
      if (Number(v.hazir) > G.sahneBitti) G.sahneBitti = Number(v.hazir);
      planIsaretle();
      planSigdir();
      /* yazı büyütme / genişlik değişince yeniden sığdır; yalnız ölçüsü satırlardan bağımsız öğeler izlenir (kart sabit, başlık, meta): döngü yok */
      if (typeof w.ResizeObserver === 'function') { G.planRO = new w.ResizeObserver(() => planSigdir()); [k, h, mt].forEach(x => G.planRO.observe(x)); }
      if (!v.devam) { duyur(f(M.planHazir, { b: bicimAdi(o.bicim) + (ya ? ' · ' + ya : ''), n: o.n }) + (o.baslik ? ' ' + o.baslik : '')); G.planSus = true; }
    }
    /* inceleme 2/4: "+n sahne daha" görünen satır sayısından (tekil EN "+1 more scene"); kalan yoksa gizli */
    function dahaYaz(gor) {
      const P = G && G.planSig;
      if (!P) return;
      const n = P.toplam - gor;
      P.daha.hidden = n <= 0;
      P.daha.textContent = n > 0 ? f(n === 1 ? M.planDaha1 : M.planDaha, { n }) : '';
    }
    /* inceleme 2 (WCAG 1.4.4): kart yüksekliği sabit (CLS 0); meta uzun sarılırsa ya da yazı büyütülünce sığmayan sahne satırı yarım kesilmez:
       sondan tam satır gizlenir, "+n sahne daha" onları da sayar (ilk satır hep kalır). Ölçü yoksa (eski tarayıcı) dokunulmaz. */
    function planSigdir() {
      const P = G && G.planSig;
      if (!P || !P.ol.isConnected || typeof P.ol.scrollHeight !== 'number') return;
      P.satir.forEach(x => { x.li.hidden = false; });
      let gor = P.satir.length;
      dahaYaz(gor);
      while (gor > 1 && P.ol.scrollHeight > P.ol.clientHeight + 1) { P.satir[--gor].li.hidden = true; dahaYaz(gor); }
    }
    /* N2.2: iş durdu (iptal onayıyla); form: istem yerinde (sonIstem), planın biçimi seçili (listede yoksa Otomatik), odak istem alanında,
       bilgi kutusu önceki planı söyler. Günlük sınır varsa mevcut "Yeniden başlatmak günlük Pro sayından düşer." cümlesi (hak metni aynı,
       iade vaadi yok); sınırsız yöneticide cümle yok. */
    function planiDegistir(eski, arka) {
      const gunluk = B.sinirsiz !== true && Number(B.gunluk) > 0;
      const metin = [arka === 'sahne' ? M.planDegisNotArka : '', gunluk ? M.yenidenNot : ''].filter(Boolean).join(' ');   // vpux35b inceleme 2
      form({ tur: 'bilgi', baslik: f(M.oncekiPlan, { ad: eski.baslik || M.a_plan, b: bicimAdi(eski.bicim) }), metin },
        { bicim: eski.bicim, odakIstem: true });
    }
    /* hazırlanan sahne sayısı kadar satır ✓ (renk değil biçim, CSS); ekran okuyucuya "(tamamlandı)". Sahne aşaması geçildiyse hepsi. */
    function planIsaretle() {
      if (!G || !G.planSatir) return;
      const n = G.asamaNo > 1 ? Infinity : G.sahneBitti;
      G.planSatir.forEach((x, i) => {
        const b = i < n;
        x.li.setAttribute('data-durum', b ? 'bitti' : 'bekliyor');
        x.sr.textContent = b ? ' (' + M.asamaBitti + ')' : '';
      });
    }
    function asamaYaz(i) {
      if (!G || !G.asama) return;
      G.asamaNo = i;
      G.asama.forEach((a, j) => {
        const dr = i < 0 || j > i ? 'bekliyor' : j < i ? 'bitti' : 'etkin';
        a.li.setAttribute('data-durum', dr);
        if (dr === 'etkin') a.li.setAttribute('aria-current', 'step'); else a.li.removeAttribute('aria-current');
        a.sr.textContent = dr === 'bitti' ? ' (' + M.asamaBitti + ')' : '';
        if (dr !== 'etkin') a.ek.textContent = '';
      });
      turEk();
      planIsaretle();
    }
    function cubuk(max, deger) {
      if (!G || !G.ilerleme) return;
      if (max > 0) {
        G.ilerleme.removeAttribute('data-bos'); G.ilerleme.max = max; G.ilerleme.value = Math.max(0, Math.min(max, deger));
        const a = G.asamaNo >= 0 && G.asamaNo < ASAMA.length ? M['a_' + ASAMA[G.asamaNo]] : M.asamaListe;
        G.ilerleme.setAttribute('aria-label', a);
      } else { G.ilerleme.setAttribute('data-bos', ''); G.ilerleme.removeAttribute('value'); }
    }
    /* vpux28 (U3.2): "Tur 2 / 3" ayrı satır değil, turun etkin satırının (Çizim ya da İnceleme) ekinde; yalnız tur > 0 iken (AX5 Y3) */
    function turYaz(v) {
      if (!G || !G.asama) return;
      const var_ = v.tur_max > 0 && v.tur > 0;
      G.turMetin = var_ ? f(M.tur, { n: Math.min(v.tur, v.tur_max), m: v.tur_max }) : '';
      turEk();
    }
    function turEk() {
      if (!G || !G.asama || G.asamaNo < 2 || G.asamaNo >= ASAMA.length) return;
      G.asama[G.asamaNo].ek.textContent = G.turMetin || '';
    }
    /* aşama değişince satır boş kalmaz (AX7 C05-2'den beri sürücü aşama değişince mesajı hemen gönderir; bu, aynı tikte yedek):
       o aşamada son gösterilen insan mesajı, yoksa sürücü tablosunun ilk mesajı; listede olmayan durum (devam, bekle, son) kendi cümlesiyle */
    function mesajYaz(v) {
      if (ASAMA_NO[v.adim] == null) { G.mesaj.textContent = v.metin; G.mesajAdim = null; return; }
      const t = S.MESAJ && S.MESAJ[EN ? 'en' : 'tr'];
      const l = typeof S.mesajListe === 'function' ? S.mesajListe(v.adim, G.planBicim, EN, G.planYapi) : t && t[v.adim];   // vpux28 N2.3: sahne aşamasında planın biçimine göre
      const m = G.mesajlar[v.adim] || (Array.isArray(l) && l[0]) || '';
      G.mesaj.textContent = m; G.mesajAdim = m ? v.adim : null;
    }
    function olayAl(tip, v) {
      if (tip === 'arka' || tip === 'is') taslakSil();   // video3 ara: üretim kabul edildi; yenilemede kayıtlı iş sürer, form değil
      if (!aktif) return;   // iptal sonrası gelen geç olaylar ekranı değiştirmez
      if (tip === 'son' || tip === 'hata') aktif = false;
      if (tip === 'ara') { araAl(v); return; }   // vpux37: video izlenebilir (kalite turları sürüyor)
      /* vpux37: izlenebilir sonuç açıkken turların olayları bekleme ekranını kurmaz; kartın üst satırını günceller */
      if (G && G.ara && tip !== 'son' && tip !== 'hata') {
        if (tip === 'adim') araSatir(v);   // 'elestiri' (kuyruk) kartın notunu değiştirmez: not tek cümle, satır yüksekliği sabit (CLS 0)
        return;
      }
      if (tip === 'adim') {
        if (!G || !G.asamalar) bekle();
        turYaz(v);
        if (G.sonAdim !== v.metin) {   // aynı aşamanın insan mesajı gösteriliyorsa adım olayı onu ezmez; aşama değişince eski mesaj kalmaz
          G.sonAdim = v.metin;
          if (G.planSus) G.planSus = false; else duyur(v.metin);   // aşama cümlesi listede görünür (etkin aşama), satıra yazılmaz: aynı durum iki kez okunmaz. vpux28: "Plan hazır" duyurusunun hemen ardındaki adım onu ezmez
          if (G.mesajAdim !== v.adim) mesajYaz(v);
        }
        if (v.adim === 'sahne' && Number(v.sahne_i) >= 0) G.sahneBitti = Number(v.sahne_i);   // vpux28: plan kartında hazırlanan sahneler ✓
        if (ASAMA_NO[v.adim] != null) asamaYaz(ASAMA_NO[v.adim]);   // devam/bekle: aşama değişmez
        if (v.adim === 'sahne' && v.sahne_n > 0) {
          G.asama[1].ek.textContent = f(M.sahneSay, { i: Math.min(v.sahne_i + 1, v.sahne_n), n: v.sahne_n });
          cubuk(v.sahne_n, v.sahne_i);
        } else if (v.adim !== 'bekle') cubuk(0);   // çizim oranı 'ilerleme' olayıyla gelir; bekle'de çubuk olduğu gibi kalır
        kapatYaz();   // vpux35b: kalite turlarına geçince (tarayıcıda) uyarı vpux34 metnine döner
      } else if (tip === 'arka' || tip === 'elestiri') {
        kapatYaz();   // vpux35b: sürücü adımların sunucuda (kuyruk) sürdüğünü ya da tarayıcıya döndüğünü bildirdi; vpux37: turun incelemesi kuyrukta
      } else if (tip === 'ilerleme' && G && G.ilerleme) {
        cubuk(1, Number(v.oran) || 0);
      } else if (tip === 'mesaj' && G && G.mesaj) {
        G.mesaj.textContent = v.metin; G.mesajAdim = v.adim; G.mesajlar[v.adim] = v.metin;
      } else if (tip === 'tur' && G && G.asama) {
        turYaz(v);
      } else if (tip === 'is') {
        if (!G || !G.asamalar) bekle();
        planKur(v);
      } else if (tip === 'son') {
        if (kosuKaynak && kosuKaynak.r && v && v !== kosuKaynak.r) zincirEkle(kosuKaynak.r, v, kosuKaynak.revize);
        kosuKaynak = null;
        if (G && G.ara) araSon(v); else son(v);   // vpux37: izlenebilir sonuç açıksa son hâl odağı ve yeri koruyarak gelir
        /* AX7 C05-3: iş bitti; sekme başlığını yöneten kapı (aivideo-vp-kapi.js) sekme arka plandaysa başa "Hazır · " koyar.
           vpux23: denetim taslağında hazır video yok, "Hazır" denmez (hata ekranı gibi olay gitmez) */
        if (!denetimMi(v)) try { if (typeof w.CustomEvent === 'function' && typeof d.dispatchEvent === 'function') d.dispatchEvent(new w.CustomEvent('avp-hazir')); } catch (e) { /* eski tarayıcı */ }
      } else if (tip === 'hata') {
        if (G && G.ara) araDurdu(v); else hata(v);
      }
    }

    /* ---- vpux37: dönüşte hazır — izlenebilir sonuç (YOL vpux3 vpux37, §5 not 8) ----
       Sürücünün 'ara' olayı: bütün sahnelerin kodu var, kalite turları sürüyor (kaldığı yerden süren 'tur' işi ya da sahneleri sunucuda
       biten kuyruk koşusu). Sonuç kartı hemen kurulur: önizleme, İndir (tek amber), Paylaş, Diğer, ses, YZ notu, Ayrıntılar. Geri bildirim,
       revize ve Metni düzelt yok (sunucu yalnız biten işte kabul eder). Başlık "Pro videon izlenebilir", rozet "İzlenebilir"; "Kalite
       kontrolünden geçti" yalnız son hâlde ve eşik geçildiyse (nedenMetni). Kartın tek üst satırı "Kalite turları sürüyor · 2/3" + sekme
       notu. Her tur bitince kart aynı yerde yeni kodlarla kurulur: odak kart içindeyse aynı öğeye (avp-* sınıfı + sırası) döner, dışındaysa
       dokunulmaz; kişi videoyla bir iş yapıyorsa (hazırlık, oynatma, açık menü, yazı alanı) yenileme bekler, paylaşım kartı açıksa
       kendiliğinden yenilenmez, "Yeni hâlini göster" / "Son hâlini göster" çıkar. Turlar durursa kart kalır: "Turları sürdür". */
    const araBildirilen = new Set();
    const araMi = r => !!(r && r.ara === true && r.durum === 'tur');
    function araSec(kok, f, l) {   // kart içinde koşula göre, belge sırasıyla (sahte DOM'da da çalışır)
      l = l || [];
      const ch = kok && kok.children ? Array.from(kok.children) : [];
      ch.forEach(x => { if (x && f(x)) l.push(x); araSec(x, f, l); });
      return l;
    }
    const araBul = (kok, c) => araSec(kok, x => (' ' + String(x.className || '') + ' ').indexOf(' ' + c + ' ') >= 0);
    /* inceleme 1: odağın yeniden bulunacağı anahtar. Öğenin kendi avp-* sınıfı yoksa (Ayrıntılar özeti, YZ notu kutusu, Editör düğmesi)
       en yakın avp-* sınıflı atası + atanın içinde aynı etiket/sınıf/tipteki öğeler arasındaki sırası. Ata yoksa null (satıra düşer) */
    const avpSinif = x => String((x && x.className) || '').split(/\s+/).filter(c => /^avp-/.test(c))[0] || '';
    const odakImza = x => String(x.tagName || x.tag || '').toLocaleUpperCase('en-US') + '|' + String(x.className || '') + '|' + String(x.type || '');
    function araYol(kok, h) {   // kök altından h'ye giden ata dizisi (h dahil) ya da null
      const ch = kok && kok.children ? Array.from(kok.children) : [];
      for (const x of ch) {
        if (x === h) return [x];
        const a = araYol(x, h);
        if (a) return [x].concat(a);
      }
      return null;
    }
    function odakAnahtar(ae) {
      const yol = araYol(govde, ae) || [];
      let i = yol.length - 1;
      while (i >= 0 && !avpSinif(yol[i])) i--;
      if (i < 0) return null;
      const ata = yol[i], c = avpSinif(ata), k = { c, ataSira: Math.max(0, araBul(govde, c).indexOf(ata)), imza: '', sira: 0 };
      if (ata !== ae) { k.imza = odakImza(ae); k.sira = Math.max(0, araSec(ata, x => odakImza(x) === k.imza).indexOf(ae)); }
      return k;
    }
    function odakBul(k) {
      if (!k) return null;
      const al = araBul(govde, k.c), ata = al[k.ataSira] || al[0] || null;
      if (!ata || !k.imza) return ata && !ata.hidden ? ata : null;
      const l = araSec(ata, x => odakImza(x) === k.imza), h = l[k.sira] || l[0] || null;
      return h && !h.hidden && !h.disabled ? h : null;
    }
    function araAl(v) {
      if (!v || !Array.isArray(v.sahneler)) return;
      /* sahneler sunucuda bitti: kapı (aivideo-vp-kapi.js) sekme arka plandaysa başlığa "Hazır · ", Viral Pro görünmüyorsa eylemli toast */
      if (v.arkadan && typeof v.is_id === 'string' && !araBildirilen.has(v.is_id)) {
        araBildirilen.add(v.is_id);
        try { if (typeof w.CustomEvent === 'function' && typeof d.dispatchEvent === 'function') d.dispatchEvent(new w.CustomEvent('avp-izlenebilir', { detail: { is_id: v.is_id } })); } catch (e) { /* eski tarayıcı */ }
      }
      const A = G && G.ara;
      if (A && A.r && A.r.is_id === v.is_id) { araYenile(v); return; }
      son(v, kosuProje ? { proje: true } : undefined);   // inceleme 5: Projeler'den açıldıysa "‹ Projeler" kartın üstünde
    }
    function araSatir(v) {
      const A = G && G.ara;
      if (!A || A.son || A.durdu || !v) return;
      if (['temas', 'imza', 'onar', 'yeniciz', 'elestiri'].indexOf(v.adim) >= 0 && Number(v.tur) > 0) A.n = Number(v.tur);
      if (Number(v.tur_max) > 0) A.m = Number(v.tur_max);
      araYaz();
    }
    /* üst satır durumdan çizilir; düğme yalnız amacı değişince yeniden kurulur (odak üstündeyse kaybolmaz) */
    function araYaz() {
      const A = G && G.ara;
      if (!A) return;
      const n = Math.min(A.n, A.m), bekleyenSon = A.bekleyen && !araMi(A.bekleyen);
      let t, not, dg = null, kod = '';
      if (A.durdu) {
        t = M.araDurdu; not = A.hataMetin || ''; dg = { x: M.araSurdur, sinif: 'btn-cizgi btn-kucuk avp-ara-surdur', fn: () => araSurdur(A.r) };
        kod = A.hataKod ? f(M.kod, { k: kodGor(A.hataKod, A.hataHttp) }) : '';   // inceleme 4: kod yalnız ck-durum__kod satırında
      }
      else if (A.son) { t = M.araBitti; not = M.araSonNot; }
      else if (bekleyenSon) { t = M.araSonHazir; not = ''; }
      else { t = n > 0 && A.m > 0 ? f(M.araSurer, { n, m: A.m }) : M.araSurerSayisiz; not = M.araNot; }
      if (!dg && A.bekleyen && A.sert) dg = { x: bekleyenSon ? M.araSonGoster : M.araGoster, sinif: 'btn-cizgi btn-kucuk avp-ara-goster', fn: () => { if (A.bekleyen) araKur(A.bekleyen); } };
      A.kok.setAttribute('data-durum', A.durdu ? 'durdu' : A.son || bekleyenSon ? 'bitti' : 'surer');   // CSS: süren turda nabız noktası
      if (A.satir.textContent !== t) A.satir.textContent = t;
      if (A.not.textContent !== not) A.not.textContent = not;
      A.not.hidden = !not;
      if (A.kod.textContent !== kod) A.kod.textContent = kod;
      A.kod.hidden = !kod;
      const eski = A.dugme;
      if (eski && (!dg || eski.textContent !== dg.x)) {
        const odakta = d.activeElement === eski;
        A.yuva.textContent = ''; A.dugme = null;   // yuva yalnız bu düğmeyi taşır (kod satırı ayrı; odaktaki düğme yerinden oynamaz)
        if (odakta && !dg) { try { A.satir.focus({ preventScroll: true }); } catch (e) { /* yok */ } }
      }
      if (dg && !A.dugme) {
        const b = dugme(dg.x, dg.sinif, dg.fn);
        A.dugme = b;
        A.yuva.appendChild(b);
      }
      A.yer.hidden = !A.dugme && !kod;
    }
    function araBlok(r, o) {
      const k = el('div', 'avp-ara'), st = el('p', 'avp-ara-satir'), yer = el('div', 'avp-ara-eylem'), nt = el('p', 'ck-yardim avp-ara-not');
      const yuva = el('span', 'avp-ara-dugme'), kd = el('p', 'ck-durum__kod avp-ara-kod');
      st.tabIndex = -1; kd.hidden = true; yer.hidden = true;
      yer.appendChild(yuva); yer.appendChild(kd);
      /* inceleme 4: okuma sırası satır → not (durunca insan dilinde neden) → eylem satırı [Turları sürdür / … hâlini göster][Kod: …]
         (boşken yer tutmaz) */
      k.appendChild(st); k.appendChild(nt); k.appendChild(yer);
      const e = o.araDurum || {};   // kart yeniden kurulurken önceki satır durumu (araKur)
      const m = Number(r.tur_max) > 0 ? Number(r.tur_max) : Number(e.m) || 0;
      G.ara = { r, kok: k, satir: st, yer, yuva, kod: kd, not: nt, dugme: null, son: !araMi(r), durdu: false, hataMetin: '', hataKod: '', hataHttp: 0,
        bekleyen: null, sert: false, t: null,
        n: araMi(r) ? Math.max(Number(e.n) || 0, Math.min((Number(r.tur) || 0) + 1, m || Infinity)) : 0, m };
      araYaz();
      return k;
    }
    /* kişi videoyla bir şey yapıyor mu: 'sert' = paylaşım kartı açık (yazdığı açıklama kaybolmasın), 'yumusak' = hazırlık, oynatma,
       açık menü ya da yazı alanında odak (bitince yenilenir) */
    function araMesgul() {
      const g = G || {}, dis = g.dis;
      if (dis && dis.kart) return 'sert';
      if (suren || (dis && (dis.surer || dis.surerEk))) return 'yumusak';
      if (oniz && typeof oniz.caliyor === 'function' && oniz.caliyor()) return 'yumusak';
      const ae = d.activeElement;
      if (ae && typeof govde.contains === 'function' && govde.contains(ae) && /^(INPUT|TEXTAREA|SELECT)$/i.test(String(ae.tagName || '')) && !/^(radio|checkbox)$/i.test(String(ae.type || ''))) return 'yumusak';
      if (araBul(govde, 'ck-acilir__panel').some(x => !x.hidden)) return 'yumusak';
      return '';
    }
    function araYenile(v) {
      const A = G.ara;
      if (A.durdu) { A.durdu = false; A.hataMetin = ''; A.hataKod = ''; A.hataHttp = 0; }
      /* aynı kodlar (sürdürmenin ilk okuması ya da en iyi tur değişmedi; inceleme 2): kart yeniden kurulmaz, yalnız satır. Bekleyen yeni
         hâl varsa düşer (gösterilen yine en iyisi) */
      const ayni = araMi(v) && Array.isArray(A.r.sahneler) && A.r.sahneler.length === v.sahneler.length
        && v.sahneler.every((x, i) => x && A.r.sahneler[i] && x.kod === A.r.sahneler[i].kod);
      if (ayni) { A.n = Math.max(A.n, Math.min(Number(v.tur) + 1, A.m || Infinity)); A.bekleyen = null; A.sert = false; araYaz(); return; }
      const ms = araMesgul();
      if (ms) {
        A.bekleyen = v; A.sert = ms === 'sert';
        if (araMi(v)) A.n = Math.max(A.n, Math.min(Number(v.tur) + 1, A.m || Infinity));
        araYaz();
        if (!A.sert) { if (A.t) clearTimeout(A.t); A.t = w.setTimeout(() => { A.t = null; if (G && G.ara === A && A.bekleyen) araYenile(A.bekleyen); }, 1000); }
        return;
      }
      araKur(v);
    }
    function araSon(v) {
      if (denetimMi(v)) { son(v); return; }
      araYenile(v);
    }
    /* kart aynı yerde yeni veriyle: Ayrıntılar'ın açık/kapalı hâli ve odak korunur (odak kart dışındaysa taşınmaz); tek duyuru */
    function araKur(v) {
      const A = G.ara, ae = d.activeElement;
      const icinde = !!(ae && ae !== d.body && typeof govde.contains === 'function' && govde.contains(ae));
      const anahtar = icinde ? odakAnahtar(ae) : null;   // inceleme 1: sınıfsız öğe (özet, kutu, Editör düğmesi) atasıyla bulunur
      const sonHal = !araMi(v);
      son(v, { yenile: true, onceki: A.r, ayAcik: G.ay ? !!G.ay.open : null, araDurum: { n: A.n, m: A.m } });
      if (icinde && G) {
        let h = odakBul(anahtar);
        if (!h) h = G.ara ? G.ara.satir : G.odak;
        try { h.focus({ preventScroll: true }); } catch (e) { /* yok */ }
      }
      if (sonHal) {
        const nd = nedenMetni(v), nokta = x => (/[.!?…]$/.test(x) ? x : x + '.');
        duyur(M.araBitti + ' ' + nokta(bas.textContent) + (v.durum === 'taslak' ? ' ' + nokta(M.taslakKutu) : nd ? ' ' + nokta(nd) : ''));
      } else duyur(f(M.araYenilendi, { n: Number(v.tur) || 1 }));
    }
    function araDurdu(h) {
      const A = G && G.ara;
      if (!A) { hata(h); return; }
      aktif = false;
      const iptal = !h || h.kod === 'iptal';
      A.durdu = true; A.hataMetin = !iptal && typeof h.metin === 'string' ? h.metin : '';
      A.hataKod = !iptal && typeof h.kod === 'string' ? h.kod : ''; A.hataHttp = !iptal && Number.isInteger(h.http) ? h.http : 0;
      araYaz();
      const nokta = x => (/[.!?…]$/.test(x) ? x : x + '.');
      duyur(M.araDurdu + (A.hataMetin ? ' ' + nokta(A.hataMetin) : ''));   // inceleme 4: neden de okunur (kod okunmaz, görünür satırda)
    }
    /* "Turları sürdür" ve Geri al: bekleme ekranı kurulmadan koşu kaldığı yerden sürer (sürücünün ilk okuması 'tur': 'ara' aynı kodlarla gelir) */
    function araSurdur(r) {
      if (!r || typeof r.is_id !== 'string') return;
      const A = G && G.ara;
      if (A) { A.durdu = false; A.hataMetin = ''; A.hataKod = ''; A.hataHttp = 0; araYaz(); }
      kosuKaynak = null; kosuDevam = true;
      const no = ++kosu;
      aktif = true;
      let p;
      try { p = surucu.devam(r.is_id); } catch (e) { p = Promise.reject(e); }
      Promise.resolve(p).catch(red => {
        if (no !== kosu || !aktif) return;
        aktif = false;
        const h = red && typeof red.metin === 'string' && red.kod ? red : { kod: 'genel', metin: S.hataMetni('genel', EN) };
        if (G && G.ara) araDurdu(h); else hata(h);
      });
    }
    /* izlenebilir sonuçtan çıkış: süren koşu durur, iş kaydı kalır (Projeler'de ve sonraki açılışta sürer) */
    function araBirak() {
      if (!G || !G.ara) return;
      if (G.ara.t) { clearTimeout(G.ara.t); G.ara.t = null; }
      if (!aktif) return;
      aktif = false; kosu++;
      try { if (typeof surucu.durdur === 'function') surucu.durdur(); else surucu.iptal(); } catch (e) { /* yok */ }
    }

    /* ---- hata (C06) ve günlük sınır (C08) ---- */
    /* pro_gunluk = kullanıcının günlük adedi; tavan = tüm kullanıcıların ortak günlük havuzu (kişisel sınır değil, rezervler
       bırakılınca gün içinde açılabilir). İkisi de sunucu gun() = UTC+3 tarihine bağlı: her gece 00:00 TSİ'de (21:00 UTC) sıfırlanır. */
    const SINIR = { pro_gunluk: 'sinir', tavan: 'tavan' };
    /* vpux24 (U4.1): başlamamış ya da kişinin düzeltebileceği durumlarda başlık koda göre; öteki kodlarda M.hataBaslik */
    const BASLIK_KOD = { email_unverified: 'hbEposta', pro_mesgul: 'hbMesgul', refused: 'hbRet', bad_input: 'hbIstem' };
    const YENIDEN = ['genel', 'llm_busy', 'llm_timeout', 'llm_fail', 'server', 'ag', 'imza'];   // AX1 C06-1: metni "tekrar dene" diyen geçici hatalar (bilinmeyen kod = genel)
    function aiVideoyaGec() {
      const t = d.querySelector('.av-serit [role="tab"][data-av-sekme="ai-video"]');
      if (t && !t.hidden) { t.click(); try { t.focus(); } catch (e) { /* yok */ } return; }
      w.location.href = (t && t.getAttribute('href')) || (EN ? '/en/ai-video' : '/ai-video');
    }
    function odakla() {
      const o = (G && G.odak) || bas;
      try { o.focus(); } catch (e) { bas.focus(); return; }
      if (o === (G && G.ta) && typeof o.setSelectionRange === 'function') { const n = String(o.value || '').length; try { o.setSelectionRange(n, n); } catch (e) { /* yok */ } }   // U4.5: imleç sonda
    }
    /* vpux214 (Y2): iş tarayıcı kaydında mı (kayıt listesi; eski sürücüde tek kayıt) */
    function kayitta(is_id) {
      try { return typeof surucu.bekleyenler === 'function' ? surucu.bekleyenler().indexOf(is_id) >= 0 : !!surucu.bekleyen(); } catch (e) { return false; }
    }
    /* vpux37 inceleme 5: proje = Projeler'in Aç'ı; bu koşunun izlenebilir kartı da "‹ Projeler" dönüşünü üstte taşır (calis sıfırlar, baslat kurar) */
    const devamEt = (is_id, proje) => calis(() => { kosuProje = !!proje; return surucu.devam(is_id); }, S.ADIM[EN ? 'en' : 'tr'].devam);
    function hata(h) {
      bas.textContent = M.baslik;
      if (h.kod === 'iptal') { form({ tur: 'bilgi', baslik: M.iptalNot }); odakla(); return; }
      /* vpux213 (b): kayıtlı iş başka cihazda silinmiş (/pro/is 404, iş kimliği belli): "Viral Pro bu hesapta açık değil" (VP-404) değil,
         formda yumuşak bilgi; kayıt sürücüde zaten düştü */
      if (h.kod === 'not_found' && h.is_id) { form({ tur: 'bilgi', baslik: M.silinmis }); odakla(); return; }
      /* vpux214 inceleme 2: ücretsiz tekrar / Geliştir'in kaynağı başka cihazda silinmiş (yonet 404, kaynak_is): aynı yumuşak bilgi;
         önceki sonuç artık yok (Sonuca dön yok), kaydı düşer */
      if (h.kod === 'not_found' && typeof h.kaynak_is === 'string' && h.kaynak_is) {
        if (typeof surucu.unut === 'function') surucu.unut(h.kaynak_is);
        yenidenB = null; form({ tur: 'bilgi', baslik: M.silinmis }); odakla(); return;
      }
      temizle();
      const sinir = SINIR[h.kod];
      if (sinir) {   // C08: hata değil uyarı; birincil eylem AI Video sekmesine geçiş
        const tavan = sinir === 'tavan';
        let yarim = false;   // işin ortasında (sahne/inceleme adımı) havuz doldu: iş tarayıcıda saklı, sonra sürer
        yarim = !!h.is_id && kayitta(h.is_id);
        const baslik = tavan ? M.tavanBaslik : M.sinirBaslik, saat = tavan ? M.tavanSaat : M.sinirSaat;
        const ey = [{ x: M.avGec, sinif: 'btn-ana', fn: aiVideoyaGec, birincil: true }];
        if (yarim) ey.push({ x: M.devamDene, fn: () => devamEt(h.is_id) });
        if (sonR) { const x = sonR; ey.push({ x: M.sonucaDon, fn: () => son(x) }); }   // revize sınıra takıldı: önceki sonuç kaybolmaz
        ey.push({ x: M.geri, fn: () => { if (!yarim) surucu.temizle(); yenidenB = null; form({ tur: 'uyari', baslik, metin: saat, kilit: !tavan }); odakla(); } });   // tavan: havuz gün içinde boşalabilir, başlat etkin
        const metin = (tavan ? M.tavanMetin : M.sinirMetin) + ' ' + saat, ek = yarim ? M.yarim : M.sinirNot;
        govde.appendChild(durum('uyari', { baslik, metin, ek }, h.kod, ey, true));
        odakla();
        duyur(metin + ' ' + ek);   // vpux24 (U5.6): kutu rolsüz; başlık odakla, gövde yalnız panelin canlı bölgesinden bir kez okunur (iki bölgeden değil)
        return;
      }
      const hak = h.is_id && h.ek && h.ek.deneme_hak != null && Number.isFinite(Number(h.ek.deneme_hak)) ? Number(h.ek.deneme_hak) : null;
      /* C06-1: geçici hatada yeniden deneme yolu. Sıra: ücretsiz tekrar (sunucu hakkı) → saklı işi kaldığı yerden sürdür (ücretsiz)
         → son girdiyle yeniden başlat (yeni iş, günlük Pro sayısına sayılır; not düğmenin altında). Sınır/tavan yolu yukarıda aynı. */
      const gecici = YENIDEN.indexOf(S.HATA && S.HATA.tr && !S.HATA.tr[h.kod] ? 'genel' : h.kod) >= 0;
      let sakli = false;
      sakli = gecici && !!h.is_id && kayitta(h.is_id);
      const yb = yenidenB;
      /* vpux24 (U4.1–U4.5, §2-6 hata durum sözleşmesi): başlık koda göre (başlamamış işe "tamamlanamadı" denmez); birincil eylem çare:
         Ayarlar sayfası (e-posta), İstemi düzenle (ret/geçersiz istem). Hak düşüren "Yeniden başlat" llm_busy'de birincil değil (yoğunlukta
         hemen basmak ikinci hata + bir günlük hak demek); birincil Forma dön / Sonuca dön.
         Meşgul (inceleme 1): sunucu kilidi yalnız yönetmen aşamasında tutulur, tarayıcı işi ancak yönetmen yanıtından sonra kaydeder; yani
         kilidi tutan iş hiçbir zaman bu tarayıcının kaydında değildir (kayıt varsa eski bir iştir). Çare yok, yalnız beklenir: amber yok,
         metin üst sınırı söyler (en çok 5 dk), Forma dön kaydı silmez (başka sekmede süren işin devam kaydı olabilir).
         Revize notu reddedilince (inceleme 2) sorun nottadır: başlık nota özel, birincil Sonuca dön (not alanı orada), İstemi düzenle yok. */
      const istemAlan = h.kod === 'refused' || (h.kod === 'bad_input' && !(h.ek && h.ek.field && h.ek.field !== 'istem'));
      const istemKod = istemAlan && !sonR;
      const revizeRet = h.kod === 'refused' && !!sonR;
      const istemVar = istemKod && !!sonIstem;   // ret metni neden uydurmaz; istem gerçekten formda duruyorsa söylenir
      const mesgul = h.kod === 'pro_mesgul';
      const ey = [];
      let pahali = null;
      if (hak > 0) ey.push({ x: M.tekrar, sinif: 'btn-ana', fn: () => calis(() => surucu.tekrar(h.is_id)), birincil: true });
      else if (sakli) ey.push({ x: M.devamDene, sinif: 'btn-ana', fn: () => devamEt(h.is_id), birincil: true });
      else if (gecici && yb) {
        const a = { x: M.yenidenBaslat, fn: () => calis(yb.baslat, yb.baslik, true), not: M.yenidenNot };
        if (h.kod === 'llm_busy') pahali = a; else ey.push(Object.assign(a, { sinif: 'btn-ana', birincil: true }));
      }
      if (h.kod === 'email_unverified') ey.push({ x: M.hesabaGit, sinif: 'btn-ana', href: EN ? '/en/hesap/settings' : '/hesap/ayarlar', birincil: true });
      let bos = ey.length === 0 && !mesgul;   // birincil yoksa dönüş eylemi birincil olur
      if (sonR) {   // revize hatası: önceki sonuç kaybolmaz; llm_busy'de ve not reddinde güvenli çare sonuca dönmek
        const x = sonR, bir = bos && (!!pahali || revizeRet);
        ey.push({ x: M.sonucaDon, sinif: bir ? 'btn-ana' : 'btn-cizgi', fn: () => son(x), birincil: bir });
        if (bir) bos = false;
      }
      ey.push({ x: istemVar ? M.istemDuzenle : M.geri, sinif: bos ? 'btn-ana' : 'btn-cizgi', birincil: bos,
        fn: () => { if (!mesgul) surucu.temizle(); yenidenB = null; bas.textContent = M.baslik; form(null, istemVar ? { odakIstem: true } : null); odakla(); } });
      if (pahali) ey.push(Object.assign(pahali, { sinif: 'btn-cizgi' }));
      if (mesgul) ey.push({ x: M.avGec, sinif: 'btn-cizgi', fn: aiVideoyaGec });
      const ek = hak == null ? '' : hak > 0 ? f(M.hakVar, { n: hak }) : M.hakYok;   // hak bilgisi yalnız iş kimliği + sunucu verisi varsa
      const fl = h.ek && h.ek.field;
      let metin = h.kod === 'bad_input' && fl === 'not' ? M.notGecersiz
        : h.kod === 'bad_input' && fl && fl !== 'istem' ? M.ayarGecersiz   // inceleme 4: biçim/dil/süre/json alanı; istem geçerli, "3–2000 karakter" denmez
        : revizeRet ? M.retNotMetin : h.metin;
      if (mesgul) metin += ' ' + M.mesgulSure;
      if (istemVar) metin += ' ' + M.istemDuruyor;
      const baslik = revizeRet ? M.hbRetNot : BASLIK_KOD[h.kod] && (h.kod !== 'bad_input' || istemKod) ? M[BASLIK_KOD[h.kod]] : M.hataBaslik;
      govde.appendChild(durum('hata', { baslik, metin, ek, http: h.http }, h.kod, ey));
      odakla();
    }

    /* ---- son (D01–D03): sabit sonuç kartı (section; açılır panel yok). AX5 D01-2: tam genişlikte ad (h3), altında tek meta
       satırı: nötr durum rozeti (ck-rozet) · süre · kalite notu; h2 ekran okuyucuda (durumu rozet söyler). D01-3: taslakta tek
       cümlelik ck-uyari + "Notunla geliştir" (birincil değil) yanında; neden Ayrıntılar'da. Önizleme | İndir (tek data-birincil)
       + değerli ilerleme çubuğu + geri bildirim. Puan, eşik, tur ve yedek çizim sahneleri yalnız "Ayrıntılar"da. vpux29: "Yeni Pro video"
       başlığın sağında, seyrek eylemler "Diğer ▾" menüsünde, Ayrıntılar sağ sütunda (st-acilir, özetli), Oynat önizlemenin ortasında ---- */
    const NEDEN = { tavan: 'taslakTavan', tur: 'taslakTur', esik: 'taslakEsik', denetim: 'taslakDenetim' };
    const CIPLER = ['cipTempo', 'cipKisa', 'cipRenk', 'cipKanca'];
    const NOT_MAX = 500, NOT_MIN = 3;   // sunucu REVIZE_NOT_MAX / REVIZE_NOT_MIN (aivideo-pro.js)
    const harf = s => Array.from(String(s || '')).length;
    let sonR = null, indirUrl = null, suren = null, sonCv = null, sonHazir = false;   // sonR: revize hatasında "Sonuca dön" için son sonuç; suren: süren indirme hazırlığının iptal bayrağı; sonCv/sonHazir: son sonucun önizleme tuvali ve açıldı mı (vpux210 revize beklemesindeki soluk kare)
    const projeIs = new WeakSet();   // vpux214: Projeler'den açılan sonuçlar (Geri al ile dönünce de "‹ Projeler" kalır)
    const indirilen = new WeakSet();   // AX1: indirilmiş sonuçlar (vpux214: Yeni Pro video artık hiç sormaz; küme indirme durumunu tutar)
    function nedenMetni(r) {
      if (r.durum === 'taslak') return M[NEDEN[r.taslak_neden]] || '';   // eski sunucu: neden yok (kutu cümlesi yeter)
      if (!(typeof r.puan === 'number' && typeof r.esik === 'number' && r.puan >= r.esik)) return '';
      if (r.metin_duzen) return '';   // vpux216 (§2-5): elle düzeltilen metin eleştiriden geçmedi; meta "Düzenlendi" der
      /* vpux29 (Y5 ara çözüm, §2-5): temas sayfasının 12 anına düşmeyen sahne varsa eleştirmen onu görmedi; "Kalite kontrolünden geçti"
         yazılmaz (SmcAvPro.gorulmeyen; sunucuya giden ölçüm değişmez). Yardımcı yoksa (eski çekirdek) iddia edilmez */
      const L = Array.isArray(r.sahneler) ? r.sahneler : [];
      return typeof P.gorulmeyen === 'function' && P.gorulmeyen(L.map(s => (s ? s.sure : 0))) === 0 ? M.hazirNeden : '';
    }
    /* vpux23 (Y4/B2.1): denetimden geçmemiş plan hiçbir zaman önizlenmez, indirilmez, paylaşılmaz. Video kartı yerine uyarı tonunda
       durum kutusu: başlık + ilk 2 ihlal (insan dili) + hak bitti satırı (yalnız hak yoksa) + eylemler + "Kod: VP-DNT". Odak kutu başlığında
       (bekleme ekranı kalktı; son()/hata() ile aynı), gövde canlı bölgeden bir kez duyurulur: kutu rolsüz (inceleme 5; dolu status bölgesi
       eklenince liste iki kez okunmasın), başlık odakla okunur. */
    function denetimTaslak(r) {
      temizle();
      sonR = null;   // revize/tekrar hatasında "Sonuca dön" bu ekrana dönmez (tekrar hakkı harcanmış olabilir)
      bas.textContent = M.baslik;
      const hak = Number(r.deneme_hak) === 1 && typeof r.is_id === 'string';
      /* vpux26 (N3.2): dönüşte biçim Otomatik'e alınır (kurala uymayan biçim seçili gelmez), biçim satırı açık, odak seçili kartta */
      const degistir = () => {
        surucu.temizle(); yenidenB = null; bas.textContent = M.baslik;
        form({ tur: 'bilgi', baslik: M.dntForm, metin: sonIstem ? M.dntFormIstem : '' }, { bicim: OTO, odakBicim: true }); odakla();
      };
      /* vpux219 inceleme 3: plan yalnız marka sesinin yasak kelimesine takıldıysa sorun biçimde değil: başlık marka sesini söyler, ikinci
         düğme "Forma dön" (biçim ve süre yerinde, marka sesi satırı açık, odak onun başlığında; kişi kapatabilir ya da istemi değiştirir) */
      const kodlar = Array.isArray(r.denetim_kodlari) ? r.denetim_kodlari : [];
      const yalnizMarka = kodlar.length > 0 && kodlar.every(x => x === 'yasak_kelime');
      const markayaDon = () => {
        surucu.temizle(); yenidenB = null; bas.textContent = M.baslik;
        form({ tur: 'bilgi', baslik: M.dntFormMarka, metin: sonIstem ? M.dntFormIstem : '' }, { odakMarka: true }); odakla();
      };
      /* vpux32d: plan yalnız kaynaksız oran/rakama takıldıysa (uydurma_oran / uydurma_rakam) başlık rakamı söyler, hak varken ek satır ücretsiz
         denemenin ne yapacağını söyler (öneri o), ikinci düğme "Forma dön": istem yerinde, odak istemde, rakamı isteme kendin yazma ipucu */
      const yalnizRakam = yalnizRakamMi(kodlar);
      const rakamaDon = () => {
        surucu.temizle(); yenidenB = null; bas.textContent = M.baslik;
        form({ tur: 'bilgi', baslik: M.dntFormRakam, metin: M.dntFormRakamMetin }, { odakIstem: true }); odakla();
      };
      /* vpux39: yalnız metin kalitesi (yanında kaynaksız rakam olabilir) → başlık metni söyler, "Forma dön" istemde. Konuyu netleştirme
         ipucu yalnız konu_kopuk varken; uzunluk/kanca kodlarında sorun istemde değil (inceleme 4) */
      const yalnizMetin = yalnizMetinMi(kodlar), konuKopuk = kodlar.indexOf('konu_kopuk') >= 0;
      const metneDon = () => {
        surucu.temizle(); yenidenB = null; bas.textContent = M.baslik;
        form({ tur: 'bilgi', baslik: konuKopuk ? M.dntFormMetin : M.dntFormKalite, metin: konuKopuk ? M.dntFormMetinAcik : M.dntFormKaliteMetin },
          { odakIstem: true }); odakla();
      };
      const yalnizYapi = !yalnizMetin && yalnizYapiMi(kodlar);
      const yapiyaDon = () => {
        surucu.temizle(); yenidenB = null; bas.textContent = M.baslik;
        form({ tur: 'bilgi', baslik: M.dntFormKalite, metin: M.dntFormYapiMetin }, { odakIstem: true }); odakla();
      };
      const ey = [];
      if (hak) ey.push({ x: M.tekrar, sinif: 'btn-ana', fn: () => calis(kaynakli(() => surucu.tekrar(r.is_id), r)), birincil: true });
      ey.push({ x: yalnizMarka || yalnizRakam || yalnizMetin || yalnizYapi ? M.geri : M.bicimDegistir, sinif: hak ? 'btn-cizgi' : 'btn-ana',
        fn: yalnizMarka ? markayaDon : yalnizRakam ? rakamaDon : yalnizMetin ? metneDon : yalnizYapi ? yapiyaDon : degistir, birincil: !hak });
      const liste = denetimMetinleri(r.denetim_kodlari, M);
      const ek = hak ? (yalnizRakam ? M.dntRakamEk : yalnizMetin ? M.dntMetinEk : yalnizYapi ? M.dntYapiEk : '') : M.hakYok;
      const k = durum('uyari', { baslik: yalnizMarka ? M.dntBaslikMarka : yalnizRakam ? M.dntBaslikRakam : yalnizMetin ? M.dntBaslikMetin
        : yalnizYapi ? M.dntBaslikYapi : M.dntBaslik,
        liste, ek, kodGor: true }, 'denetim', ey, true);
      k.className += ' avp-dnt';
      if (PJ && projeIs.has(r)) govde.appendChild(dugme(M.projeler, 'btn-metin avp-geri-git avp-projelere', () => PJ.goster()));   // vpux214: Projeler'den açıldı
      govde.appendChild(k);
      odakla();
      duyur(liste.join(' ') + (ek ? ' ' + ek : ''));
    }
    /* vpux23 (B2.2): tur/eşik/tavan taslağında ücretsiz deneme. Yeni iş başlar, bu taslak ekrandan gider. vpux214 (GX1.3): soru yok —
       taslak sunucuda kalır ve Projeler'den açılır (kaybolmaz) */
    function taslakTekrar(r) { calis(kaynakli(() => surucu.tekrar(r.is_id), r)); }   // vpux210 inceleme 4: tekrar da sürüm zincirine girer
    /* vpux214: o = { acilis } (Y9: sayfa açılışında biten iş doğrudan; görünür üst satır "Son videon") | { proje } (GX5.1: Projeler'den açıldı;
       üstte "‹ Projeler" dönüşü). İkisinde de bu oturumun istemi bu işin değildir: başlık yedeği ve Ayrıntılar'daki İstem satırı istemden
       alınmaz (disIs) */
    const disIs = new WeakSet();
    const istemYedek = r => (disIs.has(r) ? (typeof r.liste_baslik === 'string' ? r.liste_baslik : '') : sonIstem).slice(0, 80);
    /* vpux210 (GX3.5): kart başlığının altında kit segment (ck-seg, radiogroup) "Sürüm 1 · Sürüm 2 (notunla)". Seçim kartı o sürümle yeniden
       kurar: önizleme, İndir, paylaşım, puan ve Ayrıntılar o sürüme bağlanır (kart yapısı aynı: CLS 0). Kit bağlıysa oklar ck-secim ile,
       tıklama her iki yolda; aynı sürüme ikinci çağrı iş yapmaz. Öğeler kit segment düğmesi (SMC .btn değil). */
    function surumSecici(r) {
      const z = surumZincir.get(r);
      if (!z || z.length < 2) return null;
      const k = el('div', 'ck-seg avp-surum');
      k.setAttribute('role', 'radiogroup'); k.setAttribute('aria-label', M.surumGrup);
      let secili = null;
      const sec = x => { if (x && x !== sonR && z.indexOf(x) >= 0) son(x, { surum: true }); };
      z.forEach((x, i) => {
        const b = el('button', 'avp-surum-oge', f(notlu.has(x) ? M.surumNotlu : M.surum, { n: surumNo(x) }));
        b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', x === r ? 'true' : 'false');
        b.setAttribute('data-deger', String(i + 1)); b.tabIndex = x === r ? 0 : -1;
        b.addEventListener('click', () => sec(x));
        if (x === r) secili = b;
        k.appendChild(b);
      });
      k.addEventListener('ck-secim', e => { const i = Number(e && e.detail && e.detail.deger) - 1; sec(z[i]); });
      return { kok: k, secili, no: surumNo(r) };
    }
    /* vpux37: o.yenile = izlenebilir kart aynı yerde yeniden kuruluyor (araKur: odak ve duyuru orada; süren koşu durmaz), o.onceki = önceki
       sonuç (Projeler/açılış bayrakları geçer), o.ayAcik = Ayrıntılar'ın hâli, o.araDurum = üst satır durumu. araMi(r): izlenebilir ara sonuç */
    function son(r, o) {
      o = o || {};
      if (o.onceki && disIs.has(o.onceki)) disIs.add(r);
      if (o.onceki && projeIs.has(o.onceki)) projeIs.add(r);
      if (araMi(r) && !r.arkadan && !o.onceki) disIs.add(r);   // kaldığı yerden süren iş: bu oturumun istemi onun değil
      if (o.acilis || o.proje) disIs.add(r);
      if (o.proje) projeIs.add(r);
      if (denetimMi(r)) { denetimTaslak(r); return; }
      const araYeni = !!(o.yenile && G && G.ara);   // izlenebilir karttan geliyor (son hâlde de satır kalır: "Kalite turları bitti.")
      temizle(araYeni);
      sonR = r;
      const ara = araMi(r);
      const taslak = r.durum === 'taslak', L = r.sahneler || [], toplam = zamanla(L).toplam;
      bas.textContent = ara ? M.araBaslik : o.acilis ? M.sonVideon : taslak ? M.taslakBaslik : M.sonBaslik;
      const ad = (r.proje && typeof r.proje.baslik === 'string' && r.proje.baslik) || istemYedek(r) || M.baslik;
      if (PJ && projeIs.has(r)) {   // Projeler'den açılan iş: dönüş kartın üstünde (AV "‹ Yeni video" kalıbı, btn-metin)
        const pg = dugme(M.projeler, 'btn-metin avp-geri-git avp-projelere', () => PJ.goster());
        govde.appendChild(pg);
      }
      const neden = ara ? '' : nedenMetni(r);   // vpux37: turlar sürerken kalite iddiası yok
      const kutu = el('section', 'avp-sonuc'), ub = el('div', 'avp-sonuc-bas'), sa = el('h3', 'avp-sonuc-ad', ad), mt = el('p', 'avp-sonuc-meta');
      sa.id = kimlik('sa'); sa.tabIndex = -1; kutu.setAttribute('aria-labelledby', sa.id);
      if (ara || araYeni) ub.appendChild(araBlok(r, o));   // vpux37: tek üst satır "Kalite turları sürüyor · 2/3" + sekme notu
      else if (o.acilis) ub.appendChild(el('p', 'avp-sonuc-ust', M.sonVideon));   // Y9: görünür üst satır (h2 ekran okuyucuda aynı adı söyler)
      mt.appendChild(el('span', 'ck-rozet avp-durum', ara ? M.durumAra : taslak ? M.durumTaslak : M.durumHazir));
      if (toplam > 0) mt.appendChild(el('span', 'avp-sonuc-ek', f(M.ozetSure, { n: Math.round(toplam) })));
      /* vpux27 (N4.1): biçim meta satırında (Ayrıntılar'daki satır da kalır); "(otomatik)" yalnız bu oturumda Otomatik'le başlatılıp kaldığı
         yerden sürmeden biten işte (kalıcısı vpux213 girdi.bicim) */
      const mb = r.proje && typeof r.proje.bicim === 'string' ? r.proje.bicim : '';
      /* vpux214: kalıcı kaynak sunucunun girdi.bicim'i (girdi_bicim "oto"); yoksa (eski sunucu) bu oturumun bayrağı */
      const oto = typeof r.girdi_bicim === 'string' && r.girdi_bicim ? r.girdi_bicim === 'oto' : kosuOto && !kosuDevam;
      if (mb) mt.appendChild(el('span', 'avp-sonuc-bicim', oto ? f(M.metaOto, { b: bicimAdi(mb) }) : bicimAdi(mb)));
      if (!taslak && neden) mt.appendChild(el('span', 'avp-sonuc-neden', neden));
      if (r.metin_duzen) mt.appendChild(el('span', 'avp-sonuc-duzen', M.duzenlendi));   // vpux216: dürüstlük etiketi (taslakta da)
      /* vpux212 (B2.5, §2-5): sahnelerin yarısından çoğu yedek çizimle tamamlandıysa meta satırında nötr not (taslakta da; sayı Ayrıntılar'da) */
      const yedekSay = L.filter(s => s && s.yedek).length;
      if (yedekSay * 2 > L.length) mt.appendChild(el('span', 'avp-sonuc-yedek', M.yedekNot));
      ub.appendChild(sa); ub.appendChild(mt);
      /* vpux29 (U5.3): "Yeni Pro video" kart başlığının sağında (btn-cizgi btn-kucuk; amber yalnız İndir), vpux214'ten beri onaysız (toast +
         Geri al). ≤560'ta başlıkta gizlenir, Diğer menüsünün ilk öğesi olur (CSS kırılımı; kit yalnız görünür öğeye odaklanır) */
      ub.appendChild(dugme(M.yeni, 'btn-cizgi btn-kucuk avp-sonuc-yeni', () => yeniVideo(r)));
      kutu.appendChild(ub);
      const sg = surumSecici(r);
      if (sg) kutu.appendChild(sg.kok);
      let gb = null;
      if (taslak) {
        const ey = r.is_id ? [{ x: M.gelistir, sinif: 'btn-cizgi', fn: () => { if (gb) gb.ac(); } }] : [];
        if (r.is_id && Number(r.deneme_hak) === 1) ey.push({ x: M.tekrar, sinif: 'btn-cizgi avp-taslak-tekrar', fn: () => taslakTekrar(r) });   // B2.2
        const tk = durum('uyari', { baslik: M.taslakKutu }, null, ey);
        tk.className += ' avp-taslak'; kutu.appendChild(tk);
      }

      const izg = el('div', 'avp-sonuc-izgara'), sag = el('div', 'avp-sonuc-sag');
      const ob = el('div', 'av-onizleme avp-onizleme'), cv = el('canvas', 'av-tuval avp-tuval');
      cv.width = ONIZ.w; cv.height = ONIZ.h;
      cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', M.onizlemeAd);
      /* vpux29 (GX1.2): Oynat önizlemenin ortasında 56 px yuvarlak düğme (ad aria-label Oynat/Durdur; şekil CSS'te, renk değil biçim). Plan
         1280'de satırda Oynat + yanında Diğer diyordu; ölçüm: geniş ekranda sağ sütun ~245 px, "Paylaş veya planla · Oynat · Diğer" sığmıyor,
         Diğer üçüncü satıra iniyordu. Her genişlikte aynı yer: satırda İndir · Paylaş veya planla · Diğer */
      /* vpux217: Oynat jestinde müzik seçiliyse AudioContext eşzamanlı kurulur (sesJest), müzik önizlemeyle aynı andan çalar */
      /* inceleme 7: durdurmak için basış ses bağlamı kurmaz (yalnız durdurur) */
      const oynatJ = () => { if (oniz) oniz.oynat(oynatYaz, typeof oniz.caliyor === 'function' && oniz.caliyor() ? null : sesJest(r)); };
      const oyU = dugme('', 'btn-cizgi avp-oynat-ust', oynatJ), oyI = el('span', 'avp-oynat-ikon');
      oyI.setAttribute('aria-hidden', 'true'); oyU.appendChild(oyI); oyU.setAttribute('aria-label', M.oynat);
      cv.addEventListener('click', () => { if (oniz && !oyU.hidden) oynatJ(); });   // inceleme 4: tuvale tık da oynat/durdur (düğme klavye yolu)
      /* vpux217: sol sütun = önizleme + altında "Ses: Yok · Müzik" (≤860'ta önizlemenin hemen altı, İndir satırından önce) */
      const sol = el('div', 'avp-sonuc-sol');
      ob.appendChild(cv); ob.appendChild(oyU); sol.appendChild(ob); izg.appendChild(sol);
      /* AX9: İndir (tek birincil) + "Paylaş veya planla" (ikincil, indirmesiz yol) + hazırlanırken İptal + (vpux29) Diğer ▾. Süreç alanı
         ("%n" yalnız görsel, değerli çubuk, "sekmeyi açık tut" bilgi kutusu) satırın hemen altında, yalnız hazırlanırken görünür */
      const ey = el('div', 'av-eylem avp-sonuc-arac');
      const durumP = el('p', 'av-yazi avp-disa'), yayin = el('div', 'avp-yayin av-yy-kart'), ilr = el('progress', 'ck-ilerleme avp-disa-ilerleme');
      const sur = el('div', 'avp-disa-surec'), yz = el('p', 'avp-disa-yuzde'), bant = el('div', 'ck-uyari avp-uyari avp-disa-bant'), bg = el('div', 'ck-uyari__govde');
      /* hazırlanan video: ikinci basışta yeniden kodlanmaz (İndir doğrudan iner, Paylaş karta gider); ip: süren hazırlığın iptal bayrağı */
      const bm = el('p', 'ck-uyari__metin', M.sekmeAcik);
      const dis = { sonuc: null, ip: null, kart: null, ek: {}, ilr, sur, yz, bm, durumP, yayin };
      G.dis = dis;   // vpux37: izlenebilir kart yenilenmeden önce hazırlık / paylaşım kartı sorulur (araMesgul)
      const sesS = PS ? PS.segment({ el, kimlik, en: EN, depo: depoY, degisti: v => sesDegisti(r, dis, v) }) : null;
      if (sesS) { sol.appendChild(sesS.kok); G.ses = sesS; aacOgren(); }
      const yzS = yzKur(r, dis);   // vpux32d (D1): "Yapay zekâ verisidir" notu (varsayılan kapalı), sesin altında
      if (yzS) { sol.appendChild(yzS.kok); G.yz = yzS; }
      const ind = dugme(M.indir, 'btn-ana avp-indir', () => disaAktar(r, ind, dis, false));
      ind.setAttribute('data-birincil', '');
      const pay = dugme(M.paylas, 'btn-cizgi avp-paylas', () => disaAktar(r, pay, dis, true));
      const ipB = dugme(M.disaIptal, 'btn-cizgi avp-disa-iptal', () => { if (dis.ip) iptalEt(dis.ip); });
      ipB.hidden = true;
      const oynatYaz = x => {
        oyU.setAttribute('aria-label', x ? M.durdur : M.oynat);
        if (x) oyU.setAttribute('data-oynuyor', ''); else oyU.removeAttribute('data-oynuyor');
      };
      /* vpux29 (GX1.2): seyrek eylemler Diğer menüsünde. "Aynı istemle başka biçim" (N4.2) yalnız istemi bu oturumda bilinen işte (Projeler'den
         ya da açılışta gelen işin istemi tarayıcıda yok) ve birden çok biçim varken; "Projeler" yalnız Projeler'den açılmamış sonuçta (orada
         üstte "‹ Projeler" var); kapak yalnız sahne çizicisi yüklüyse */
      const bicimSay = BICIM_SIRA.filter(b => Array.isArray(B.bicim) && B.bicim.indexOf(b) >= 0).length;
      const dl_ = [{ x: M.yeni, sinif: 'avp-diger-yeni-oge', li: 'avp-diger-yeni', fn: () => yeniVideo(r) }];
      /* vpux215 (GX5.3): Kütüphane'ye kaydet seyrek eylemlerin başında (yalnız Kütüphane bu hesapta açıkken görünür); video İndir'le aynı hazırlık */
      const kutK = el('div', 'avp-kut-uyari'), hazirla = () => disaAktar(r, ind, dis, 'hazirla');
      const ks = DV ? DV.kutuphane(r, { hazirla, hazir: () => !!(dis.sonuc && indirUrl && dis.sonuc.ses === sesNe() && !!dis.sonuc.yz === yzSu()), neden: () => dis.neden || '', ad, yer: kutK, durumYaz: x => durumYaz(durumP, x) }) : null;
      if (ks) { dl_.push(ks); G.kut = ks; }
      if (w.SmcAvSahne && typeof w.SmcAvSahne.olustur === 'function') {
        dl_.push({ x: M.kapakIndir, sinif: 'avp-diger-kapak', fn: b => kapakIndir(r, dis, b), not: M.kapakOnizYok });
        /* vpux217 (GX6.3a): kenarlıklı 1:1 / 16:9 — İndir'in hazırlık alanında hazırlanır, kendi adıyla iner ("-viral-pro-kare.mp4") */
        dl_.push({ x: M.kareIndir, sinif: 'avp-diger-oran avp-diger-kare', fn: b => oranIndir(r, dis, 'kare', b), not: M.oranOnizYok });
        dl_.push({ x: M.yatayIndir, sinif: 'avp-diger-oran avp-diger-yatay', fn: b => oranIndir(r, dis, 'yatay', b), not: M.oranOnizYok });
      }
      if (!disIs.has(r) && sonIstem.trim() && mb && bicimSay > 1) dl_.push({ x: M.baskaBicim, sinif: 'avp-diger-bicim', fn: () => yeniVideo(r, { istem: sonIstem, pasif: mb }) });
      if (PJ && !projeIs.has(r)) dl_.push({ x: M.projeler, sinif: 'avp-diger-projeler', fn: () => PJ.goster() });
      if (typeof r.is_id === 'string' && r.is_id) dl_.push({ x: M.isKopyala, sinif: 'avp-diger-kopya', fn: b => isKopyala(r.is_id, b) });
      Object.assign(dis, { ind, pay, ipB });
      ey.appendChild(ind); ey.appendChild(pay); ey.appendChild(ipB); ey.appendChild(digerMenu(dl_)); sag.appendChild(ey);
      /* vpux216: kaydedilmemiş düzeltme önizlenirken not, İndir satırının hemen altında (İndir kayıtlı videoyu indirir) */
      const mdNot = el('div', 'avp-metin-not-yer');
      sag.appendChild(mdNot);
      if (ks) ks.bagla();
      ilr.max = 100; ilr.value = 0;
      ilr.setAttribute('aria-label', M.ilerlemeAd);
      yz.setAttribute('aria-hidden', 'true');   // çubuk zaten değerli (ekran okuyucu yüzdeyi oradan okur)
      bg.appendChild(bm); bant.appendChild(bg);   // AI Video B07 ile aynı cümle; rolsüz (başlangıçta bir kez duyurulur)
      sur.hidden = true;
      sur.appendChild(yz); sur.appendChild(ilr); sur.appendChild(bant);
      sag.appendChild(sur);
      durumP.setAttribute('role', 'status');
      sag.appendChild(durumP);
      sag.appendChild(kutK);
      /* vpux215 (GX1.1, §2-4): sıra puan → "Bu videoyla devam et" → "Değiştirmek ister misin?" → Ayrıntılar */
      if (r.is_id && !ara) { gb = geriBildirim(r); sag.appendChild(gb.kok); }   // vpux37: puan, revize ve Metni düzelt biten işte (sunucu yalnız onu kabul eder)
      const dv = DV ? DV.grup(r, { hazirla, L, proje: r.proje, ad }) : null;
      if (dv) { sag.appendChild(dv.kok); G.devam = dv; }
      if (gb) sag.appendChild(gb.revize);
      /* vpux216 (GX3.4): "Metni düzelt" bölümün ilk yolu (ucuzdan pahalıya). Sürücünün ucu yoksa (eski önbellek) çıkmaz */
      const mdDar = !!(w.matchMedia && w.matchMedia('(max-width: 860px)').matches);
      const md = gb && DV && typeof DV.duzelt === 'function' && typeof surucu.metin === 'function' ? DV.duzelt(r, {
        L, proje: r.proje, ozgun: r.metin_duzen && r.metin_duzen.ozgun, notYer: mdNot, dar: mdDar,
        kaydet: l => surucu.metin(r.is_id, l),
        /* geniş ekranda panel uzunsa önizleme görünür alanın üstünde kalır: "Önizlemede gör" sonrası önizleme göz önüne gelir (az hareket
           tercihinde kaydırma anlık); odak devam.js'de İndir'in altındaki notta. Yerleşim değişmez (sütun sabitlenmez) */
        onizle: (L2, t) => { const p = onizKur(L2 ? Object.assign({}, r, { sahneler: L2 }) : r, t); if (L2 && !mdDar) gorunurYap(ob, 'nearest'); return p; },
        yenile: (p2, L2, md2) => metinYenile(r, p2, L2, md2),
      }) : null;
      if (md) { gb.ilkYol(md.kok); G.md = md; }

      /* vpux29 (U5.1/U5.2): Ayrıntılar sağ sütunda yıldızların altında (≤860'ta aynı sıra, tek sütun); AI Video deseni details.st-acilir —
         sağda özet "Kalite 8,4 · 2 tur · 4 sahne" (verisi olan parçalar), kapalıyken ›, açıkken ⌄. Geniş ekranda (≥861) açık başlar: sağ
         sütun önizlemenin boyunda boş kalmaz, ayrıntı ve sahne kareleri göz hizasında; dar ekranda kapalı. GX1.6: İş no kısaltılmış +
         "Kopyala" (btn-metin, toast); yedek çizim satırı sayı. G17: "Sahne kareleri" açılınca bir kez, önizleme hostundan (ağ yok) */
      const ay = el('details', 'st-acilir avp-ayrinti'), asm = el('summary'), aoz = el('span', 'st-ozet');
      asm.appendChild(el('span', 'avp-ayrinti-ad', M.ayrinti));
      ayrintiOzet(ara ? null : r, L.length, M, EN).forEach((x, i) => {   // vpux37 inceleme 3: turlar sürerken puan/tur sayısı yok (tek sayım üst satırda)
        if (i) aoz.appendChild(el('span', 'avp-ayrac', ' · ')).setAttribute('aria-hidden', 'true');
        aoz.appendChild(el('span', null, x));
      });
      if (aoz.firstChild) asm.appendChild(aoz);
      ay.appendChild(asm);
      const aic = el('div', 'st-acilir-ic'), dl = el('dl', 'avp-ayrinti-liste');
      const satir = (k, v) => { if (v === '' || v == null) return; dl.appendChild(el('dt', null, k)); dl.appendChild(el('dd', null, String(v))); };
      const bc = r.proje && typeof r.proje.bicim === 'string' ? r.proje.bicim : '';
      const sayiVar = x => typeof x === 'number' && Number.isFinite(x);
      satir(M.aNeden, taslak ? neden : '');   // D01-3: taslak nedeni kutudan buraya
      satir(M.aPuan, ara || !sayiVar(r.puan) ? '' : sayiVar(r.esik) ? f(M.puanDeger, { p: sayiYaz(r.puan, EN), e: sayiYaz(r.esik, EN) }) : sayiYaz(r.puan, EN));
      satir(M.aTur, !ara && r.tur_max > 0 && r.tur > 0 ? f(M.turDeger, { n: Math.min(r.tur, r.tur_max), m: r.tur_max }) : '');
      satir(M.aGeriTur, !ara && Number(r.geri_tur) > 0 ? f(M.geriTurNot, { n: r.geri_tur }) : '');
      satir(M.aYedek, yedekSay || '');
      satir(M.aMetin, r.metin_duzen ? M.aMetinDuzen : '');
      const ya = bc === 'konu' && r.proje ? M['ya_' + yapiSuz(r.proje.yapi)] || '' : '';   // vpux42: "Konu odaklı · Gün akışı"
      satir(M.aBicim, bc ? (M['b_' + bc] || bc) + (ya ? ' · ' + ya : '') : '');
      const yo = yorumAl(r.proje);   // vpux33: atanan kanca (Ayrıntılar'da yalnız kanca; kitle ve açı plan kartında)
      satir(M.aKanca, yo && yo.kanca ? M['k_' + yo.kanca] || '' : '');
      satir(M.aSahne, L.length || '');
      satir(M.aSure, toplam > 0 ? f(M.ozetSure, { n: Math.round(toplam) }) : '');
      if (typeof r.is_id === 'string' && r.is_id) {
        const idd = el('dd', 'avp-ayrinti-is'), kp = dugme(M.kopyala, 'btn-metin btn-kucuk avp-is-kopyala', () => isKopyala(r.is_id, null));
        kp.setAttribute('aria-label', M.isKopyala);
        idd.appendChild(el('span', 'avp-is-kisa', kisaIs(r.is_id))); idd.appendChild(kp);
        dl.appendChild(el('dt', null, M.aIs)); dl.appendChild(idd);
      }
      /* vpux32d (D1): "Kaynaklar" — videodaki rakamların kaynakları; ad + dış bağlantı (yeni sekme, noopener noreferrer, yalnız https). URL
         metin olarak görünmez; rakamı Metni düzelt ile silinen kaynak süzülür (kaynaklar()). Tam genişlikte, İstem'den önce */
      const KL = kaynaklar(r.proje);
      if (KL.length) {
        const kd = el('dd', 'avp-ayrinti-kaynak'), ul = el('ul', 'avp-kaynak-liste');
        KL.forEach((x, i) => {
          const li = el('li', 'avp-kaynak'), a = el('a', 'avp-kaynak-bag', x.ad || f(M.kaynakAd, { n: i + 1 })), ok = el('span', 'avp-kaynak-ok', '↗');
          a.setAttribute('href', x.url); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener noreferrer');
          ok.setAttribute('aria-hidden', 'true'); a.appendChild(ok); a.appendChild(el('span', 'sr', M.kaynakYeni));
          li.appendChild(a);
          if (x.metin) li.appendChild(el('span', 'avp-kaynak-metin', x.metin));
          ul.appendChild(li);
        });
        kd.appendChild(ul);
        dl.appendChild(el('dt', 'avp-ayrinti-kaynak-ad', M.aKaynak)); dl.appendChild(kd);
      }
      /* inceleme 3: İstem listenin sonunda, tam genişlikte, en çok 3 satır (2000 karakterlik istem sağ sütunu önizlemenin iki katına
         uzatıyordu). Metin kesiliyorsa btn-metin "Tamamını göster" ↔ "Daha az göster" (aria-expanded); ölçüm açılınca ve boyut değişince */
      let istemOlc = () => {};
      const ist = disIs.has(r) ? '' : sonIstem;
      if (ist) {
        const idd = el('dd', 'avp-ayrinti-istem'), sp = el('span', 'avp-istem-metin', ist), tg = dugme(M.istemTam, 'btn-metin btn-kucuk avp-istem-tam');
        sp.id = kimlik('ai'); tg.setAttribute('aria-controls', sp.id); tg.setAttribute('aria-expanded', 'false'); tg.hidden = true;
        tg.addEventListener('click', () => {
          const ac_ = tg.getAttribute('aria-expanded') !== 'true';
          tg.setAttribute('aria-expanded', String(ac_)); tg.textContent = ac_ ? M.istemAz : M.istemTam;
          if (ac_) idd.setAttribute('data-acik', ''); else idd.removeAttribute('data-acik');
        });
        istemOlc = () => {
          if (!ay.open || tg.getAttribute('aria-expanded') === 'true') return;
          tg.hidden = !(Number(sp.scrollHeight) > Number(sp.clientHeight) + 1);
        };
        idd.appendChild(sp); idd.appendChild(tg);
        dl.appendChild(el('dt', 'avp-ayrinti-istem-ad', M.aIstem)); dl.appendChild(idd);
        if (typeof w.ResizeObserver === 'function') { try { new w.ResizeObserver(() => istemOlc()).observe(sp); } catch (e) { /* yok */ } }
      }
      aic.appendChild(dl);
      const kb = el('div', 'avp-kareler'), kbb = el('p', 'avp-kareler-baslik', M.kareler), kol = el('ol', 'avp-kare-liste');
      kbb.id = kimlik('kb'); kol.setAttribute('aria-labelledby', kbb.id);
      kb.appendChild(kbb); kb.appendChild(kol);
      if (L.length) aic.appendChild(kb);
      ay.appendChild(aic);
      let kareKur = false, kareTv = null;
      const kareler = async () => {
        if (kareKur || !L.length) return;
        kareKur = true;
        const O = oniz, tv = L.map((s, i) => {
          const li = el('li', 'avp-kare'), c = el('canvas', 'avp-kare-tuval');
          c.width = KARE.w; c.height = KARE.h; c.setAttribute('role', 'img'); c.setAttribute('aria-label', f(M.kareAd, { i: i + 1 }));
          li.appendChild(c); kol.appendChild(li); return c;
        });
        kareTv = tv;
        const hz = O && O.H ? await O.hazir : false;
        if (oniz !== O) return;   // sonuçtan çıkıldı
        if (!hz) { kol.textContent = ''; kb.appendChild(el('p', 'ck-yardim avp-kare-yok', M.kareYok)); return; }
        const zemin = (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d';
        for (let i = 0; i < tv.length && i < O.Z.z.length; i++) {
          if (oniz !== O) return;
          const z = O.Z.z[i], ctx = tv[i].getContext('2d');
          if (ctx) await kareCiz(O.H, O.Z, ctx, KARE.w, KARE.h, z.bas + Math.max(0.1, Number(z.s.sure) || 3) / 2, zemin);   // sahnenin ortası
        }
      };
      /* vpux32d: not açılıp kapanınca son sahnenin karesi yeniden çizilir (kareler kurulmadıysa açılınca zaten güncel çizilir) */
      G.kareSon = async () => {
        const O = oniz;
        if (!kareTv || !O || !O.H || !(await O.hazir) || oniz !== O) return;
        const i = Math.min(kareTv.length, O.Z.z.length) - 1, z = i >= 0 ? O.Z.z[i] : null, ctx = z ? kareTv[i].getContext('2d') : null;
        if (ctx) await kareCiz(O.H, O.Z, ctx, KARE.w, KARE.h, z.bas + Math.max(0.1, Number(z.s.sure) || 3) / 2, (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d');
      };
      ay.addEventListener('toggle', () => { if (ay.open) { kareler(); istemOlc(); } });
      ay.open = typeof o.ayAcik === 'boolean' ? o.ayAcik : !!(w.matchMedia && w.matchMedia('(min-width: 861px)').matches);
      G.ay = ay;
      sag.appendChild(ay);
      izg.appendChild(sag); kutu.appendChild(izg);
      /* vpux21 (U7.1): paylaşım kartı sağ sütunun ~245 px'ine sıkışmaz; önizleme + sağ sütun satırının altında, kartın tam
         genişliğinde. AI Video'nun kart görünümü (aivideo.css .av-yy-kart: çerçeve, 6rem kapak küçük resmi, 16 px
         alanlar); boşken görünmez (.av-yy-kart:empty). Amber yalnız İndir: kartın gönder düğmesi burada çizgili (aivideo-pro.css) */
      kutu.appendChild(yayin);
      govde.appendChild(kutu);
      if (w.ck && typeof w.ck.baslat === 'function') { try { w.ck.baslat(kutu); } catch (e) { /* kit */ } }   // Diğer menüsü (ck-acilir)

      oniz = onizleme(r, cv, durumP);
      sonCv = cv; sonHazir = false;
      /* inceleme 8: önizleme açılmadıysa Oynat gizlenir, kapak öğesi aria-disabled + gerekçe (yeniden denemek işe yaramaz) */
      const O_ = oniz;
      Promise.resolve(O_.hazir).then(h => {
        if (oniz === O_) sonHazir = !!h;
        if (h && oniz === O_ && PS && sesNe() === 'muzik') PS.hazirla(r, { S: w.SmcAvSes });   // vpux217: hatırlanan Müzik — ön hazırlık (AudioContext kurulmaz)
        if (h || oniz !== O_) return;
        oyU.hidden = true;
        if (sesS) sesS.kok.hidden = true;   // inceleme 5: önizleme yoksa ses seçimi de yok (seçilebilir görünüp işe yaramazdı)
        if (yzS) yzS.kok.hidden = true;   // vpux32d: not da önizleme hostundan çizilir
        /* vpux217: kenarlıklı oranlar da önizleme hostundan çizilir: kapakla aynı pasif + gerekçe */
        dl_.filter(a => /\bavp-diger-(kapak|oran)\b/.test(a.sinif)).forEach(ka => { if (ka.oge) { ka.oge.setAttribute('aria-disabled', 'true'); if (ka.notEl) ka.notEl.hidden = false; } });
      });
      /* vpux216: "Önizlemede gör" — önizleme düzeltilmiş veriyle (ya da kayıtlı hâliyle) yeniden kurulur, t anının karesi çizilir; oynatma
         sürüyorsa durur. Kart ve İndir değişmez (kaydedilene dek kayıtlı video) */
      function onizKur(rx, t) {
        const O0 = oniz;
        if (!O0 || sonR !== r) return Promise.resolve(false);
        O0.kapat(); oynatYaz(false);
        oniz = onizleme(rx, cv, durumP, t);
        return Promise.resolve(oniz.hazir).then(h => { if (h) oyU.hidden = false; return !!h; });
      }
      if (ay.open) { kareler(); istemOlc(); }
      if (o.yenile) { G.odak = sa; return; }   // vpux37: odak ve duyuru araKur'da (kart içindeki öğeye döner; dışarıdaysa dokunulmaz)
      /* vpux210 (GX3.5): sürüm değişiminde odak seçili segment öğesinde kalır, tek duyuru "Sürüm n gösteriliyor." */
      if (o.surum && sg) { G.odak = sg.secili; odakla(); duyur(f(M.surumGoster, { n: sg.no })); return; }
      if (o.metin) { G.odak = md ? md.tetik : sa; odakla(); return; }   // vpux216: kayıt/Geri al sonrası odak düzelt satırında; duyuruyu toast yapar
      G.odak = sa; odakla();   // h2 görünmüyor: odak kartın başlığında (taslak kutusunun başlığında değil)
      if (ara) { duyur(M.araAcildi); return; }   // vpux37: "Pro videon izlenebilir. Kalite turları sürüyor; …"
      const ozet = taslak ? M.taslakKutu : neden;
      const nokta = x => (/[.!?…]$/.test(x) ? x : x + '.');   // meta satırı noktasız; duyuru cümle olarak biter
      duyur(nokta(bas.textContent) + (ozet ? ' ' + nokta(ozet) : ''));   // taslak kutusu dolu eklendi (canlı bölge duyurmaz): durum buradan bir kez okunur
    }
    /* vpux29 (GX1.2): sonuç "Diğer ▾" — kit ck-acilir + data-ck-acilir-liste (salt eylem listesi: klavyeyle açılınca odak ilk görünür öğede,
       oklar gezer, Esc kapatır ve odağı tetikleyiciye verir). l = [{ x, sinif, li, fn(tetikleyici) }]; öğe kit menü öğesi (SMC .btn değil) */
    function digerMenu(l) {
      const k = el('div', 'ck-acilir avp-sonuc-diger'), b = dugme(M.diger, 'btn-cizgi avp-sonuc-diger-ac');
      const p = el('div', 'ck-acilir__panel'), ul = el('ul', 'ck-acilir__liste');
      p.id = kimlik('sd'); p.hidden = true;
      b.setAttribute('data-ck-acilir', ''); b.setAttribute('data-ck-acilir-liste', ''); b.setAttribute('aria-controls', p.id);
      b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-label', M.digerAd);
      l.forEach(a => {
        const li = el('li', a.li || null), o = el('button', 'ck-acilir__oge ' + a.sinif);
        o.type = 'button'; o.addEventListener('click', () => a.fn(b));
        o.appendChild(el('span', 'avp-diger-ad', a.x));
        /* a.not: pasifken görünen gerekçe (ikinci satır; ad aria-label'da kalır, gerekçe açıklama). Kit aria-disabled öğenin tıkını durdurur */
        if (a.not) {
          const n = el('span', 'avp-diger-not', a.not);
          n.id = kimlik('dn'); n.hidden = true; o.setAttribute('aria-label', a.x); o.setAttribute('aria-describedby', n.id); o.appendChild(n);
          a.notEl = n;
        }
        a.oge = o;
        li.appendChild(o); ul.appendChild(li);
      });
      p.appendChild(ul); k.appendChild(b); k.appendChild(p);
      /* inceleme 2: panel aşağıda yer yoksa ve yukarıda daha çok yer varsa yukarı açılır (data-yon="yukari"). Alt pay: satır yapışıksa
         (≤860) onun bottom ofseti (alt menü + çerez bandı + toast); üst pay: sabit üst çubuk. Kit dosyası değişmez; açılınca bir kez ölçülür */
      const yonYaz = () => {
        if (b.getAttribute('aria-expanded') !== 'true') { k.removeAttribute('data-yon'); return; }
        if (typeof b.getBoundingClientRect !== 'function') return;
        const rc = b.getBoundingClientRect(), ey = k.parentNode, cs = ey && w.getComputedStyle ? w.getComputedStyle(ey) : null;
        const ust = d.querySelector ? d.querySelector('.st-ust') : null;
        const y = menuYonu({ ust: rc.top, alt: rc.bottom, ph: p.offsetHeight || 0, vh: w.innerHeight || 0,
          altPay: cs && cs.position === 'sticky' ? parseFloat(cs.bottom) || 0 : 0,
          ustPay: ust && typeof ust.getBoundingClientRect === 'function' ? Math.max(0, ust.getBoundingClientRect().bottom) : 0 });
        if (y) k.setAttribute('data-yon', y); else k.removeAttribute('data-yon');
      };
      if (typeof w.MutationObserver === 'function') { try { new w.MutationObserver(yonYaz).observe(b, { attributes: true, attributeFilter: ['aria-expanded'] }); } catch (e) { /* yok */ } }
      return k;
    }
    /* vpux29: menü öğesi ekranı değiştirmiyorsa odak tetikleyiciye döner (kit paneli kapatır; gizlenen öğede odak kalmaz). Sonuç durum
       satırında (role=status, İndir'in bildirdiği yer) ya da kit toast'unda bildirilir */
    function bildir(x, tur, sure) {
      const ck = w.ck, o = { metin: x, tur };
      if (typeof sure === 'number') o.sure = sure;
      if (ck && typeof ck.toast === 'function') ck.toast(o); else duyur(x);
    }
    function isKopyala(id, b) {
      if (b && typeof b.focus === 'function') b.focus();
      /* inceleme 5: kopyalanamazsa tam numara kalıcı toast'ta (sure 0; kullanıcı kapatır), 6 sn'de kaybolmaz */
      const cb = w.navigator && w.navigator.clipboard, olmadi = () => bildir(f(M.kopyalanmadi, { id }), 'bilgi', 0);
      if (!cb || typeof cb.writeText !== 'function') { olmadi(); return Promise.resolve(false); }
      return Promise.resolve().then(() => cb.writeText(id)).then(() => { bildir(M.kopyalandi, 'basari'); return true; }, () => { olmadi(); return false; });
    }
    /* vpux217 (GX6.1a): görünür sonucun ses seçimi ('yok' | 'muzik'; segment yoksa 'yok'). sesJest(r) YALNIZ kullanıcı jestinin
       eşzamanlı bölümünde çağrılır: Müzik seçiliyse AudioContext'i kurar/sürdürür (SmcAvSes.baglam) ve sentezi başlatır. */
    function sesNe() { return G && G.ses ? G.ses.deger() : 'yok'; }
    function sesJest(r) {
      if (!PS || sesNe() !== 'muzik') return null;
      const c = PS.baglam(w.SmcAvSes);
      return c ? { baglam: c, soz: PS.hazirla(r, { S: w.SmcAvSes }) } : null;
    }
    /* ses değişince: çalan önizleme anında yeni sesle sürer; hazır videolar (9:16, kenarlıklı) ve paylaşım kartı eski sesi taşıdığı için
       bırakılır, sonraki İndir/Paylaş yeni sesle hazırlar (tek duyuru, yalnız hazır video varsa). Müzik seçilince sentez önden başlar.
       inceleme 2: kart açıksa cümle bunu söyler ve karta yazılan açıklama saklanır (sonraki kart onunla açılır); kart gönderiyorsa
       (aria-busy) ses değişmez, seçim geri alınır ve toast söyler (gönderimin sonucu kaybolmaz) */
    function sesDegisti(r, dis, v) {
      const yk = dis.kart && typeof dis.yayin.querySelector === 'function' ? dis.yayin : null;
      if (yk && yk.querySelector('[aria-busy="true"]')) {
        const eski = v === 'muzik' ? 'yok' : 'muzik';
        if (G && G.ses) G.ses.sec(eski);
        if (PS) PS.tercihYaz(depoY, eski);
        bildir(M.sesPaylasimSurer, 'bilgi');
        return;
      }
      if (oniz && typeof oniz.caliyor === 'function' && oniz.caliyor()) oniz.ses(v === 'muzik' ? sesJest(r) : null);
      else if (v === 'muzik' && PS) PS.hazirla(r, { S: w.SmcAvSes });
      if (v === 'muzik') aacOgren();
      const b = hazirBirak(dis, yk);
      if (b.vardi) durumYaz(dis.durumP, b.kartVardi ? M.sesDegistiKart : M.sesDegisti);
    }
    /* ses ya da not değişince hazır videolar (9:16, kenarlıklı) ve paylaşım kartı bırakılır; karta yazılan açıklama saklanır */
    function hazirBirak(dis, yk) {
      const ta = yk ? yk.querySelector('textarea') : null;
      if (ta && typeof ta.value === 'string' && ta.value !== dis.kartAciklama) dis.aciklama = ta.value;
      const vardi = !!(dis.sonuc || dis.kart || Object.keys(dis.ek).length), kartVardi = !!dis.kart;
      if (indirUrl) { try { URL.revokeObjectURL(indirUrl); } catch (e) { /* yok */ } indirUrl = null; }
      ekBirak(); dis.ek = {}; dis.sonuc = null; dis.kart = null; dis.yayin.textContent = '';
      return { vardi, kartVardi };
    }
    /* vpux32d (YOL §6 D1): "Yapay zekâ verisidir" notu. yzAcik(r): bu işin kaydı; yoksa sürüm zincirindeki kaynağın seçimi (revize / ücretsiz
       tekrar; açıksa yeni işe yazılır), o da yoksa kapalı. Not videonun dilinde (kabuk.dil), arayüzün değil. yzSu(): önizlemenin şu an çizdiği
       not (İndir/Paylaş/Kütüphane'nin hazır video eşleşmesi; hazırlık sürerken onay kutusu kilitli olduğu için değişmez) */
    function yzAcik(r) {
      const id = r && r.is_id;
      if (typeof id !== 'string' || !id) return false;
      const v = yzOku(depoY, id);
      if (v !== null) return v;
      for (let a = oncul.get(r), i = 0; a && i < 99; a = oncul.get(a), i++) {
        const x = yzOku(depoY, a.is_id);
        if (x !== null) { if (x) yzYaz(depoY, id, true); return x; }
      }
      return false;
    }
    const yzMetin = r => (yzAcik(r) ? METIN[r && r.kabuk && r.kabuk.dil === 'en' ? 'en' : 'tr'].yzNot : '');
    const yzSu = () => !!(oniz && oniz.Z && oniz.Z.not);
    /* kit ck-onay + altında tek satır yardım (aria-describedby). Video hazırlanırken kilitli (ses seçimi gibi) */
    function yzKur(r, dis) {
      if (typeof r.is_id !== 'string' || !r.is_id) return null;
      const k = el('div', 'avp-yz'), lb = el('label', 'ck-onay avp-yz-onay'), cb = el('input'), y = el('p', 'ck-yardim avp-yz-not', M.yzYardim);
      cb.type = 'checkbox'; cb.checked = yzAcik(r); y.id = kimlik('yz'); cb.setAttribute('aria-describedby', y.id);
      lb.appendChild(cb); lb.appendChild(el('span', null, M.yzEtiket));
      k.appendChild(lb); k.appendChild(y);
      cb.addEventListener('change', () => yzDegisti(r, dis, cb));
      return { kok: k, cb, kilit: x => { cb.disabled = !!x; } };
    }
    /* değişince: seçim kaydedilir, önizleme notla/notsuz yeniden çizilir (açılınca notun göründüğü kapanış sahnesine gider; çalıyorsa sonraki
       kare zaten yeni hâliyle), açıksa sahne karelerinin sonuncusu da; hazır video ve paylaşım kartı bırakılır (ses değişimiyle aynı kural).
       Paylaşım gönderilirken değişmez: seçim geri alınır, toast söyler */
    function yzDegisti(r, dis, cb) {
      const acik = !!cb.checked, yk = dis.kart && typeof dis.yayin.querySelector === 'function' ? dis.yayin : null;
      if ((yk && yk.querySelector('[aria-busy="true"]')) || dis.surer || dis.surerEk) {
        cb.checked = !acik; bildir(dis.surer || dis.surerEk ? M.disaSurer : M.yzPaylasimSurer, 'bilgi');
        return;
      }
      yzYaz(depoY, r.is_id, acik);
      const O = oniz;
      /* inceleme 2: çalarken ciz() bir şey yapmaz (not son sahneye gelince görünür); durum o an gösterilmeyen sahneyi "gösteriyor" demez */
      const gosterir = !!(O && O.Z && typeof O.ciz === 'function' && !(typeof O.caliyor === 'function' && O.caliyor()));
      if (O && O.Z) {
        O.Z.not = acik ? yzMetin(r) : '';
        if (typeof O.ciz === 'function') {
          const zs = O.Z.z[O.Z.z.length - 1];
          O.ciz(acik && zs ? Math.min(O.Z.toplam - 0.05, zs.bas + Math.max(0.1, Number(zs.s.sure) || 3) * 0.7) : null);
        }
      }
      if (G && typeof G.kareSon === 'function') G.kareSon();
      const b = hazirBirak(dis, yk);
      durumYaz(dis.durumP, b.vardi ? (b.kartVardi ? M.yzDegistiKart : M.yzDegisti) : acik ? (gosterir ? M.yzAcildi : M.yzAcildiSonra) : M.yzKapandi);
    }
    /* Müzik istendi ama videoda ses izi yok: tek cümle, indirme cümlesinden ÖNCE (inceleme 8: önemli bilgi başta okunur) */
    const sesNotu = s => (s && s.ses === 'muzik' && !s.sesVar ? M.sesEklenemedi : '');
    const notluYaz = (s, x) => { const n = sesNotu(s); return n ? n + ' ' + x : x; };
    function ekIndir(e) { const a = el('a', null); a.href = e.url; a.download = e.sonuc.ad; a.click(); }
    /* vpux217 (GX6.3a): Diğer › Kare (1:1) / Yatay (16:9) indir · kenarlıklı. Odak Diğer'e döner (menü kapanır); hazırlık İndir'in süreç
       alanında (İndir "Hazırlanıyor…", İptal, %n), bitince kendi adıyla iner. Aynı oran + ses ikinci kez kodlanmaz */
    function oranIndir(r, dis, oran, b) {
      if (b && typeof b.focus === 'function') b.focus();
      return disaAktar(r, dis.ind, dis, { oran });
    }
    /* vpux29 (GX1.4 Diğer): kapak görseli — paylaşım kartının kapağıyla aynı kare (kapakYap: 1080×1920 JPEG, ağ yok), "-viral-pro-kapak.jpg".
       Sonuç toast'ta (inceleme 6: Kopyala ile aynı yer; 390'da durum satırı yapışık satırın altında görünmüyordu). Önizleme açılmadıysa
       "önizleme açılmadığı için" (öğe zaten pasif), KAPAK.zaman içinde çıkmazsa "biraz sonra yeniden dene". inceleme 9: önizlemenin
       hazır olmasını beklemek de aynı süre yarışında (host yanıt vermezse düğme ölü kalmaz). Basılıyken ikinci basış yeni iş başlatmaz */
    async function kapakIndir(r, dis, b) {
      if (b && typeof b.focus === 'function') b.focus();
      if (dis.kapakSurer) return;
      dis.kapakSurer = true;
      const O = oniz, kz = { bitti: false }, zemin = (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d';
      try {
        let onizYok = !(O && O.H);
        const is = onizYok ? Promise.resolve(null) : Promise.resolve(O.hazir).then(hz => {
          if (!hz) { onizYok = true; return null; }
          if (oniz !== O || kz.bitti) return null;
          return kapakYap(O, zemin, kz);
        }).catch(() => null);
        const bl = await Promise.race([is, new Promise(res => setTimeout(() => res(null), KAPAK.zaman))]);
        kz.bitti = true;
        if (oniz !== O) return;   // sonuçtan çıkıldı: indirme başlamaz
        if (!bl) { bildir(onizYok ? M.kapakOnizYok : M.kapakYok, 'bilgi'); return; }
        const u = URL.createObjectURL(bl), a = el('a', null);
        a.href = u; a.download = dosyaAdi(r.proje && typeof r.proje.baslik === 'string' ? r.proje.baslik : '', 'jpg', 'kapak');
        a.click();
        setTimeout(() => { try { URL.revokeObjectURL(u); } catch (e) { /* yok */ } }, 4000);
        bildir(M.kapakIndi, 'basari');
      } finally { dis.kapakSurer = false; }
    }

    /* AX1 D01-4 → vpux214 (GX1.3): "Yeni Pro video" hiç sormaz (indirilmiş olsun olmasın; tehlike diyaloğu kalktı): sonuç sunucuda kalır
       ve Projeler'den yeniden açılır. Form açılır, CK.toast "Önceki video Projeler'e kaydedildi · Geri al"; saklı iş kaydı (sürücü kayıt
       listesindeki o iş) toast kapanana dek ertelenir, Geri al son(önceki sonuç) çağırır. Toast kapanınca (Kapat, Esc, yeni koşu, sayfadan
       çıkış) yalnız o işin kaydı düşer (öteki sekmenin işi kalır). */
    let geriAl = null;
    function eskiyiBirak() {
      const g = geriAl;
      if (!g) return;
      geriAl = null;
      if (g.mo) g.mo.disconnect();
      try { g.t.kapat(); } catch (e) { /* kapalı */ }
      try { surucu.temizle(g.is_id); } catch (e) { /* yok */ }   // yalnız o işin kaydı; bu arada başlayan işin kaydına dokunulmaz
    }
    if (typeof w.addEventListener === 'function') w.addEventListener('pagehide', () => { if (G && G.tut && G.ta && G.ta.isConnected !== false) G.tut(); geriBosalt(); eskiyiBirak(); });   // vpux210 inceleme 7: önce bekleyen geri bildirim kaydı
    /* vpux219: Marka sesi sayfasından Geri ile dönülünce (bfcache) form satırı güncel profili yeniden okur; form yerinde olduğundan
       sekme deposundaki form taslağı silinir (inceleme 1) */
    if (typeof w.addEventListener === 'function') w.addEventListener('pageshow', e => { if (e && e.persisted) { taslakSil(); if (G && typeof G.markaYenile === 'function') G.markaYenile(); } });
    /* vpux29 (N4.2): o = { istem, pasif } → "Aynı istemle başka biçim": istem ve süre korunur, ilk seçilebilir somut biçim seçili; önceki
       biçimin ve Otomatik'in kartı seçilemez (form ops.pasifBicim), biçim satırı açık, üstünde rolsüz bilgi kutusu (biçim grubunun
       açıklaması), odak seçili kartta. Maliyet satırı formda aynı. */
    function yeniForm(o) {
      sonIstem = o && o.istem ? o.istem : ''; sonBicim = null; if (!o) { sonSure = null; sonMarka = null; } yenidenB = null; kosuOto = false; bas.textContent = M.baslik;
      if (o && o.pasif) form({ tur: 'bilgi', baslik: M.baskaBicimForm }, { odakBicim: true, pasifBicim: o.pasif });
      else form();
      odakla();
    }
    function yeniVideo(r, o) {
      const ck = w.ck;
      if (!ck || typeof ck.toast !== 'function' || !r.is_id) { surucu.temizle(r.is_id || undefined); yeniForm(o); return; }
      const ist = sonIstem;
      yeniForm(o);
      const g = { is_id: r.is_id, mo: null, t: null };
      g.t = ck.toast({ metin: M.kapatildi, eylem: M.geriAl, odakGeri: G.odak || bas, eylemFn: () => {
        if (geriAl !== g) return;
        geriAl = null;
        if (g.mo) g.mo.disconnect();
        if (aktif) return;
        if (kart.hidden && sekme && !sekme.hidden && typeof sekme.click === 'function') sekme.click();   // AI Video sekmesindeyken: önce Viral Pro'ya geçer, sonuç görünür
        sonIstem = ist; son(r, projeIs.has(r) ? { proje: true } : null);
        if (araMi(r)) araSurdur(r);   // vpux37: izlenebilir işin turları kaldığı yerden sürer (bekleme ekranı yok)
      } });
      geriAl = g;
      const te = g.t && g.t.el, MO = w.MutationObserver;
      if (te && typeof MO === 'function') {   // kit toast'u kapanırken data-cikis koyar ve öğeyi kaldırır: o an kayıt silinir
        g.mo = new MO(() => { if (geriAl === g && (!te.isConnected || te.hasAttribute('data-cikis'))) eskiyiBirak(); });
        g.mo.observe(te, { attributes: true, attributeFilter: ['data-cikis'] });
        if (te.parentNode) g.mo.observe(te.parentNode, { childList: true });
      }
    }

    function alanHata(h) {
      const fl = h && h.ek && h.ek.field;
      if (h && h.kod === 'bad_input' && fl === 'not') return M.notGecersiz;
      if (h && h.kod === 'bad_input' && fl === 'puan') return M.puanGecersiz;
      if (h && h.kod === 'email_unverified') return M.hbEposta + '. ' + S.hataMetni(h.kod, EN);   // inceleme 5: başlıksız alanda "önce doğrula" bilgisi kaybolmaz
      return S.hataMetni(h && h.kod ? h.kod : 'genel', EN);
    }
    function maliyetMetni() {
      const h = Number(B.hak) > 0 ? f(M.maliyetHak, { n: B.hak }) : M.maliyetHakYok;
      return B.sinirsiz === true ? h + ' ' + M.maliyetSinirsiz : Number(B.gunluk) > 0 ? h + ' ' + f(M.maliyetGunluk, { n: B.gunluk }) : h;
    }
    /* vpux210 (GX3.1/U6.1/U6.2): geri bildirim ile revize iki ayrı bölüm.
       (a) "Bu video nasıl?" — yıldızlar; yıldız seçilince hızlı not çipleri (kit seçim çipi, aria-pressed) + "Notun (isteğe bağlı)". Ücretsiz,
       düğmesiz: GX3.2 + Y8 otomatik kayıt (/pro/geri). Yıldız/çip değişince KAYIT.secim ms, not yazarken KAYIT.yazi ms duraklamada ya da alan
       odaktan çıkınca; her istekte puan ve not birlikte (sunucu upsert'i ikisini birlikte yazar: puan değişince not silinmesin); puan yok ve not
       boşsa istek atılmaz (400 ve notu ezme yok). Tek role=status "Kaydedildi."; hata kit ck-durum--hata + kod + "Yeniden dene" (odak çalınmaz).
       (b) "Değiştirmek ister misin?" (ayrı h3) — kapalı st-acilir "Notunla yeni sürüm iste ›": kendi not alanı + mevcut maliyet satırı + onay
       (metinler aynen); (a)'nın notu btn-metin "Notumu kullan" ile kopyalanır. Taslaktaki "Notunla geliştir" (b)'yi açık getirir.
       Durum iş başına bellekte (geriDurum): sürüm değişince ya da Geri al ile kart yeniden kurulunca yazılanlar, seçimler ve süren kayıt kaybolmaz. */
    const KAYIT = Object.freeze({ secim: 700, yazi: 1500 });
    const geriDurum = new Map();
    const zamSil = z => { if (!z) return; if (typeof w.clearTimeout === 'function') w.clearTimeout(z); else clearTimeout(z); };
    /* inceleme 7: sekme gizlenince ya da sayfadan çıkarken bekleyen otomatik kayıtlar hemen gider (keepalive: sayfa kapansa da istek tamamlanır) */
    function geriBosalt() { geriDurum.forEach(st => { if (st.zam && typeof st.kaydet === 'function') st.kaydet({ keepalive: true }); }); }
    if (d && typeof d.addEventListener === 'function') d.addEventListener('visibilitychange', () => { if (d.visibilityState === 'hidden') geriBosalt(); });
    function geriBildirim(r) {
      const id = r.is_id;
      let st = geriDurum.get(id);
      if (!st) { st = { puan: 0, cip: [], not: '', rnot: '', rAcik: false, kayitli: '', kayitliNot: '', zam: null, gidiyor: false, tekrar: false, ui: null, kaydet: null }; geriDurum.set(id, st); }
      const b = el('section', 'avp-geri'), hb = el('h3', 'avp-geri-baslik', M.gbBaslik);
      hb.id = kimlik('gb'); hb.tabIndex = -1; b.setAttribute('aria-labelledby', hb.id); b.appendChild(hb);   // tabIndex: hata kutusu kalkınca odak buraya (inceleme 2)
      const ys = el('div', 'avp-yildizlar'), yb = [];
      const ek = el('div', 'avp-geri-ek');
      ek.id = kimlik('ge'); ek.hidden = !(st.puan || st.not || st.cip.length);   // yıldız seçilene kadar kapalı (yazılmış not varsa açık)
      /* radiogroup + roving tabindex + oklar/Home/End (F13 aivideo-puan.js ile aynı); seçili yıldıza tekrar basmak = 0.
         AX9 D03-2: AI Video puan kartının görünümü: başlık "Bu video nasıl?", grup adı "Video puanı"; yıldız çerçevesiz, 44 px,
         yuvarlak (.btn değil, aivideo-pro.css); dolu yıldızın rengi F13'teki gibi --accent-strong */
      ys.setAttribute('role', 'radiogroup'); ys.setAttribute('aria-label', M.gbYildiz);
      const yildizYaz = () => yb.forEach((x, i) => {
        x.setAttribute('aria-checked', i + 1 === st.puan ? 'true' : 'false');
        x.tabIndex = (st.puan ? i + 1 === st.puan : i === 0) ? 0 : -1;
        x.className = 'avp-yildiz' + (i < st.puan ? ' avp-yildiz-dolu' : '');
        x.textContent = i < st.puan ? '\u2605' : '\u2606';   // AX14 (A 9.1, AV ile eş): dolu ★ / boş ☆, fark renkten bağımsız
      });
      const yildizSec = (n, odak) => {
        st.puan = n; yildizYaz(); degisti(KAYIT.secim);
        if (n) ek.hidden = false;   // açılan ek alan, yıldız kaldırılınca kapanmaz (yazılan not kaybolmasın)
        if (odak) yb[Math.max(n, 1) - 1].focus();
      };
      for (let i = 1; i <= 5; i++) {
        const y = dugme('\u2606', 'avp-yildiz', () => yildizSec(st.puan === i ? 0 : i, false));
        y.setAttribute('role', 'radio');
        y.setAttribute('aria-label', f(M.yildiz, { n: i }));
        y.addEventListener('keydown', e => {
          const k = e.key, h = k === 'ArrowRight' || k === 'ArrowUp' ? (i >= 5 ? 1 : i + 1)
            : k === 'ArrowLeft' || k === 'ArrowDown' ? (i <= 1 ? 5 : i - 1) : k === 'Home' ? 1 : k === 'End' ? 5 : 0;
          if (!h) return;
          e.preventDefault();
          yildizSec(h, true);
        });
        yb.push(y); ys.appendChild(y);
      }
      yildizYaz();
      b.appendChild(ys);

      /* hızlı notlar: seçim çipi (aria-pressed; AI Video puan çipleri gibi btn-cizgi btn-kucuk), metne yazılmaz; seçilenler kaydedilen notun
         başına cümle olarak eklenir (notMetni; sunucu alanı aynı: not) */
      const cs = el('div', 'avp-cipler'), cb = [];
      cs.setAttribute('role', 'group'); cs.setAttribute('aria-label', M.gbCip);
      CIPLER.forEach(k => {
        const c = dugme(M[k], 'btn-cizgi btn-kucuk avp-cip', () => {
          const on = c.getAttribute('aria-pressed') !== 'true';
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
          st.cip = cb.filter(x => x.c.getAttribute('aria-pressed') === 'true').map(x => x.k);
          say(); uzunUyar(); degisti(KAYIT.secim);
        });
        c.setAttribute('aria-pressed', st.cip.indexOf(k) >= 0 ? 'true' : 'false');
        cb.push({ k, c }); cs.appendChild(c);
      });
      ek.appendChild(cs);

      const alan = el('div', 'alan-k avp-geri-not'), lb = el('label', null, M.gbNot), ta = el('textarea', 'st-girdi');
      ta.id = kimlik('gn'); lb.htmlFor = ta.id; ta.rows = 2; ta.maxLength = NOT_MAX * 2; ta.placeholder = M.gbNotYer;   // maxLength UTF-16 sayar; sınır harf() ile (kod noktası, sunucu ile aynı)
      ta.setAttribute('autocomplete', 'off'); ta.value = st.not;
      const sy = el('p', 'avp-sayac'), ah = el('p', 'alan-hata');
      sy.id = kimlik('sy'); ah.id = kimlik('gh'); ah.hidden = true;
      ta.setAttribute('aria-describedby', sy.id);
      /* sayaç ve uyarı kaydedilecek birleşik notu (notMetni) sayar */
      const secili = () => st.cip.length > 0;
      const notMetni = () => {
        const v = String(st.not || '').trim(), sec = st.cip.map(k => M[k]);
        return sec.length ? sec.join('. ') + (v ? '. ' + v : '') : v;
      };
      const say = () => { sy.textContent = f(M.sayac, { n: secili() ? harf(notMetni()) : harf(st.not), m: NOT_MAX }); };
      const uzunYazi = () => (secili() ? M.notUzunCip : M.notUzun);
      const uzunUyar = () => notUyar(harf(notMetni()) > NOT_MAX ? uzunYazi() : '');
      function notUyar(yazi) {
        ah.textContent = yazi; ah.hidden = !yazi;
        if (yazi) { ta.setAttribute('aria-invalid', 'true'); ta.setAttribute('aria-describedby', sy.id + ' ' + ah.id); }
        else { ta.removeAttribute('aria-invalid'); ta.setAttribute('aria-describedby', sy.id); }
      }
      ta.addEventListener('input', () => { st.not = ta.value; say(); uzunUyar(); degisti(KAYIT.yazi); });
      ta.addEventListener('blur', () => {
        const v = notMetni();
        if (v && harf(v) < NOT_MIN) notUyar(M.notKisaKayit);   // 1–2 karakter: not gönderilmez (puan yine yazılır, kaydet), nedeni söylenir
        if (st.zam) kaydet();   // duraklama beklenmez
      });
      alan.appendChild(lb); alan.appendChild(ta); alan.appendChild(ah); ek.appendChild(alan);
      say();
      /* tek durum satırı (role=status): yalnız "Kaydedildi." (ara "Kaydediliyor" yok), sayaçla aynı satırda (390'da bir satır kazanır);
         hata kutusu ayrı (role=alert), Yeniden dene ile */
      const ga = el('div', 'avp-geri-alt'), dp = el('p', 'av-yazi avp-geri-durum'), hk = el('div', 'avp-geri-hata-kap');
      dp.setAttribute('role', 'status');
      ga.appendChild(dp); ga.appendChild(sy); ek.appendChild(ga);
      b.appendChild(ek); b.appendChild(hk);
      const dpYaz = (x, tamam) => { dp.className = 'av-yazi avp-geri-durum' + (tamam ? ' avp-geri-tamam' : ''); dp.textContent = x; };
      /* inceleme 2: kutu istek bitene dek kalır (Yeniden dene aria-disabled + aria-busy); odak kutudaysa yeni kutunun düğmesine ya da (kutu
         kalkınca) bölüm başlığına geçer, body'ye düşmez */
      let yd = null;
      function mesgul(on) {
        if (!yd) return;
        if (on) { yd.setAttribute('aria-disabled', 'true'); yd.setAttribute('aria-busy', 'true'); }
        else { yd.removeAttribute('aria-disabled'); yd.removeAttribute('aria-busy'); }
      }
      function hataYaz(h) {
        const ae = d && d.activeElement, odakta = !!ae && typeof hk.contains === 'function' && hk.contains(ae);
        hk.textContent = ''; yd = null;
        if (!h) { if (odakta) hb.focus(); return; }
        const k = el('div', 'ck-durum ck-durum--hata avp-geri-hata'), ic = el('div', 'avp-geri-hata-ic');
        ic.setAttribute('role', 'alert');
        ic.appendChild(el('p', 'ck-durum__baslik', M.gbHata));
        ic.appendChild(el('p', 'ck-durum__metin', alanHata(h)));
        k.appendChild(ic);
        const ey = el('div', 'ck-durum__eylem');
        const yb_ = dugme(M.gbYeniden, 'btn-cizgi btn-kucuk avp-geri-yeniden', () => { if (yb_.getAttribute('aria-disabled') === 'true') return; st.kayitli = ''; kaydet(); });
        ey.appendChild(yb_); yd = yb_;
        k.appendChild(ey);
        k.appendChild(el('p', 'ck-durum__kod', f(M.kod, { k: kodGor(h.kod || 'genel', h.http) })));
        hk.appendChild(k);
        if (odakta) yb_.focus();
      }
      st.ui = { dpYaz, hataYaz, notUyar, mesgul };

      /* (b) Değiştirmek ister misin? */
      const rb = el('section', 'avp-revize-bolum'), rh = el('h3', 'avp-geri-baslik', M.rvBaslik);
      rh.id = kimlik('rh'); rb.setAttribute('aria-labelledby', rh.id); rb.appendChild(rh);
      const ry = el('div', 'avp-metin-yuva'); rb.appendChild(ry);   // vpux216: "Metni düzelt" yeri (bölümün ilk yolu; boşken yer tutmaz)
      const ra = el('details', 'st-acilir avp-revize-ac'), rs = el('summary'), ric = el('div', 'st-acilir-ic avp-geri-revize');
      rs.appendChild(el('span', 'avp-revize-ad', M.rvAc));
      ra.appendChild(rs);
      ra.open = !!st.rAcik;
      ra.addEventListener('toggle', () => { st.rAcik = ra.open; });
      const ral = el('div', 'alan-k avp-revize-not'), rlb = el('label', null, M.rvNot), rta = el('textarea', 'st-girdi');
      rta.id = kimlik('rn'); rlb.htmlFor = rta.id; rta.rows = 3; rta.maxLength = NOT_MAX * 2; rta.placeholder = M.rvNotYer;
      rta.setAttribute('autocomplete', 'off'); rta.value = st.rnot;
      const ralt = el('div', 'avp-revize-alt'), rsy = el('p', 'avp-sayac'), rah = el('p', 'alan-hata');
      rsy.id = kimlik('rs'); rah.id = kimlik('rr'); rah.hidden = true;
      rta.setAttribute('aria-describedby', rsy.id);
      const rsay = () => { rsy.textContent = f(M.sayac, { n: harf(rta.value), m: NOT_MAX }); };
      function rUyar(yazi) {
        rah.textContent = yazi; rah.hidden = !yazi;
        if (yazi) { rta.setAttribute('aria-invalid', 'true'); rta.setAttribute('aria-describedby', rsy.id + ' ' + rah.id); }
        else { rta.removeAttribute('aria-invalid'); rta.setAttribute('aria-describedby', rsy.id); }
      }
      rta.addEventListener('input', () => { st.rnot = rta.value; rsay(); rUyar(harf(rta.value.trim()) > NOT_MAX ? M.notUzun : ''); });
      /* inceleme 3: revize alanı boşsa (a)'nın notu kopyalanır; doluysa yazılan silinmez, not sonuna eklenir (zaten içindeyse eklenmez) */
      const nk = dugme(M.notumuKullan, 'btn-metin btn-kucuk avp-notumu-kullan', () => {
        const eski = rta.value.trim(), yeni = notMetni();
        rta.value = !eski ? yeni : eski.indexOf(yeni) >= 0 ? eski : eski + (/[.!?…]$/.test(eski) ? ' ' : '. ') + yeni;
        st.rnot = rta.value; rsay(); rUyar(harf(rta.value) > NOT_MAX ? M.notUzun : '');
        rta.focus();
        const n = rta.value.length; if (typeof rta.setSelectionRange === 'function') { try { rta.setSelectionRange(n, n); } catch (e) { /* yok */ } }
      });
      nk.setAttribute('aria-controls', rta.id);
      const nkYaz = () => { nk.hidden = !notMetni(); };   // (a)'da not ya da çip yoksa görünmez
      ral.appendChild(rlb); ral.appendChild(rta);
      ralt.appendChild(nk); ralt.appendChild(rsy);
      ral.appendChild(ralt); ral.appendChild(rah);
      ric.appendChild(ral);
      const ml = el('p', 'avp-maliyet', maliyetMetni());
      ml.id = kimlik('ml');
      const rv = dugme(M.revize, 'btn-cizgi avp-revize', revizeEt);   // ücretli eylem: amber değil (tek amber İndir); ↻ işareti CSS'te
      rv.setAttribute('aria-describedby', ml.id);
      ric.appendChild(ml); ric.appendChild(rv);
      ra.appendChild(ric); rb.appendChild(ra);
      rsay(); nkYaz();

      function degisti(ms) {
        dpYaz('', false); nkYaz();
        zamSil(st.zam);
        st.zam = w.setTimeout(kaydet, ms);
      }
      /* tek kayıt yolu; süren istek varken gelen değişiklik bittiğinde bir kez daha yazılır (son durum kazanır). inceleme 5: not geçersizken
         (1–2 karakter ya da 500'ü aşan) puan yine yazılır, yanında son kaydedilen geçerli not gider (sunucudaki not ezilmez); durum satırı
         notun neden kaydedilmediğini söyler. inceleme 6: puan ve not ikisi de boşa çekilince istek yok (sunucu 400), önceki kaydın durduğu
         söylenir. s = { keepalive } yalnız sayfadan çıkarken (geriBosalt) */
      function kaydet(s) {
        zamSil(st.zam); st.zam = null;
        const v = notMetni(), n = harf(v);
        const gecerli = !v || (n >= NOT_MIN && n <= NOT_MAX), giden = gecerli ? v : st.kayitliNot;
        if (!st.puan && !giden) { if (st.kayitli && gecerli && st.ui) st.ui.dpYaz(M.gbKalir, false); return; }
        const imza = st.puan + '|' + giden;
        if (imza === st.kayitli) return;
        if (st.gidiyor) { st.tekrar = true; return; }
        st.gidiyor = true;
        if (st.ui) st.ui.mesgul(true);
        const tamam = gecerli ? M.gbTamam : n < NOT_MIN ? M.gbPuanKisa : M.gbPuanUzun;
        let p;
        try { p = s && s.keepalive ? surucu.geri(id, st.puan || null, giden, { keepalive: true }) : surucu.geri(id, st.puan || null, giden); } catch (e) { p = Promise.reject(e); }
        Promise.resolve(p).then(() => {
          st.kayitli = imza; st.kayitliNot = giden;
          if (!st.ui) return;
          st.ui.hataYaz(null);
          if (!st.tekrar) st.ui.dpYaz(tamam, gecerli);
        }, h => {
          if (!st.ui) return;
          const fl = h && h.ek && h.ek.field;
          if (h && h.kod === 'bad_input' && fl === 'not') { st.ui.hataYaz(null); st.ui.notUyar(M.notGecersiz); }
          else st.ui.hataYaz(h || { kod: 'genel' });
        }).then(() => {
          st.gidiyor = false;
          if (st.ui) st.ui.mesgul(false);
          if (st.tekrar) { st.tekrar = false; kaydet(); }
        });
      }
      st.kaydet = kaydet;
      function revizeEt() {
        const v = rta.value.trim(), n = harf(v);
        const uyari = n < NOT_MIN ? M.notKisa : n > NOT_MAX ? M.notUzun : '';
        rUyar(uyari);
        if (uyari) { rta.focus(); return; }
        const yap = () => {
          kaydet();   // GX3.3: bekleyen (gönderilmemiş) puan/not bir kez yazılır; değişiklik yoksa istek yok
          /* GX3.5: başlatıcı kaynak sonucu taşır (kaynakli): bekleme ekranı özgün kareyi soluk gösterir, sonuç gelince sürümler arasında seçilir */
          kosuOto = false; calis(kaynakli(() => surucu.revize(r.is_id, v), r, true), M.revizeBaslik, true);
        };
        const O = w.ckOdak, ck = w.ck;
        if (!O || typeof O.onayDialog !== 'function' || !ck || typeof ck.onayla !== 'function') {   // kit yoksa ücretli iş yine sorulur (tarayıcı onayı)
          if (typeof w.confirm !== 'function' || w.confirm(M.revizeSoru + '\n\n' + maliyetMetni())) yap();
          return;
        }
        O.onayDialog({ baslik: M.revizeSoru, metin: maliyetMetni(), tamam: M.revizeTamam, iptal: M.revizeVazgec, tehlike: false, donus: [rv, bas] })
          .then(ok => { if (ok) yap(); }, () => {});
      }
      /* taslak kutusundaki "Notunla geliştir": (b) açılır, odak revize notunda */
      function ac() { ra.open = true; st.rAcik = true; rta.focus(); }
      /* vpux216: "Metni düzelt" bölümün ilk yolu (Notunla yeni sürüm iste'nin üstünde) */
      const ilkYol = n => { ry.textContent = ''; ry.appendChild(n); };
      return { kok: b, revize: rb, ac, ilkYol };
    }
    /* vpux216: kaydedilen metin sonuç nesnesine yazılır (nesne aynı: sürüm zinciri, Projeler ve geri bildirim durumu bağlı kalır) ve kart
       ekrandaysa yeniden kurulur (hazır video temizle()'de bırakılır). Dönüş: yeni "Metni düzelt" tetikleyicisi (toast odak dönüşü) */
    function metinYenile(r, p2, L2, md2) {
      r.proje = p2; r.sahneler = L2;
      if (md2) r.metin_duzen = md2; else delete r.metin_duzen;
      if (sonR !== r) return null;
      son(r, { metin: true });
      return G && G.md ? G.md.tetik : null;
    }
    function zamanla(L) {
      let t = 0;
      const z = L.map(s => { const o = { s, bas: t }; t += Math.max(0.1, Number(s.sure) || 3); return o; });
      return { z, toplam: t };
    }
    function hostAc() {
      const HS = w.SmcAvSahne;
      if (!HS || typeof HS.olustur !== 'function') return null;
      return HS.olustur({ kaynak: P.KAYNAK, motor: () => null, sahneMax: P.PRO_SAHNE_MAX || 24 });
    }
    /* t anını tuvale çizer: sahnenin yerel zamanı host.kare'ye; yedek/gelmeyen kare zemin rengine boyanır. vpux217: ic = { x, y, w, h }
       verilirse (kenarlıklı oran) tuvalin tamamı zemin rengine boyanır, 9:16 kare yalnız iç dikdörtgene çizilir */
    async function kareCiz(H, Z, ctx, w0, h0, t, zemin, ic) {
      let i = Z.z.length - 1;
      while (i > 0 && Z.z[i].bas > t) i--;
      const s = Z.z[i].s, k = ic || { x: 0, y: 0, w: w0, h: h0 };
      let bmp = null;
      if (ic) { ctx.fillStyle = zemin; ctx.fillRect(0, 0, w0, h0); }
      try { bmp = await H.kare(s.id, Math.max(0, t - Z.z[i].bas), k.w, k.h); } catch (e) { bmp = null; }
      if (bmp) ctx.drawImage(bmp, k.x, k.y, k.w, k.h);
      else { ctx.fillStyle = zemin; ctx.fillRect(k.x, k.y, k.w, k.h); }
      if (Z.not && i === Z.z.length - 1) notCiz(ctx, k, Z.not, zemin);   // vpux32d (D1): "Yapay zekâ verisidir" yalnız kapanış (son) sahnesinde
      return !!bmp;
    }
    function onizleme(r, cv, durumP, t0) {
      const H = hostAc(), ctx = cv.getContext('2d'), Z = zamanla(r.sahneler || []);
      const zemin = (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d';
      Z.not = yzMetin(r);   // vpux32d: kareCiz son sahneye çizer (önizleme, kareler, kapak, dışa aktarım aynı Z)
      let hazir = null, kapali = false, oynuyor = false, calan = null, sesNo = 0, basT = 0, anT = 0, bosHata = false;
      ctx.fillStyle = zemin; ctx.fillRect(0, 0, cv.width, cv.height);
      if (!H || !Z.z.length) { durumP.textContent = M.onizlemeHata; return { kapat() {}, oynat() {}, ses() {}, caliyor: () => false, H: null, Z, hazir: Promise.resolve(false) }; }
      /* vpux217: önizleme müziği. sx = { baglam, soz } jestte kuruldu (sesJest); müzik oynatmanın o anından başlar (bas = geçen süre),
         null susturur. Eski istek (sesNo) geç çözülürse çalmaz; durunca, bitince ve kapanınca kaynak durur */
      const sesDur = () => { sesNo++; if (calan) { try { calan.durdur(); } catch (e) { /* durdu */ } calan = null; } };
      const sesBas = sx => {
        sesDur();
        const SA = w.SmcAvSes, n = sesNo;
        if (!sx || !sx.baglam || !SA || typeof SA.oynat !== 'function') return;
        Promise.resolve(sx.soz).then(v => {
          if (n !== sesNo || !oynuyor || kapali || !v) return;
          const t = ((w.performance || Date).now() - basT) / 1000;
          if (t < Z.toplam - 0.05) { try { calan = SA.oynat(v.K, { baglam: sx.baglam, ornekHizi: v.sr, bas: t }) || null; } catch (e) { calan = null; } }
        }, () => {});
      };
      hazir = (async () => {
        await H.ac({ proje: r.kabuk });
        const liste = Z.z.map(x => ({ id: x.s.id, sure: x.s.sure, veri: x.s.veri, kod: x.s.kod }));
        await H.yukle(liste);
        const t = typeof t0 === 'number' && t0 > 0 ? Math.min(t0, Math.max(0, Z.toplam - 0.05)) : Math.min(1, Z.toplam / 2);   // vpux216: düzeltilen sahnenin anı
        anT = t;
        /* video3f9: ilk kare gelmezse (null) önizleme sessizce boş kalmaz: kare bir kez daha istenir, yine gelmezse sahneler bir kez
           yeniden yüklenir; o da olmazsa hata yazılır. Oynat açık kalır (öteki sahneler çalışabilir) */
        let ilk = false;
        for (let n = 0; n < 3 && !ilk && !kapali; n++) {
          if (n === 2) { await H.yukle(liste); if (kapali) break; }
          ilk = await kareCiz(H, Z, ctx, cv.width, cv.height, t, zemin);
        }
        if (!ilk && !kapali) { durumP.textContent = M.onizlemeHata; bosHata = true; }
        return true;
      })().catch(() => { if (!kapali) durumP.textContent = M.onizlemeHata; return false; });
      return {
        H, Z, hazir,
        /* yaz(oynuyor): düğmenin adını ve şeklini yazar (vpux29: önizlemedeki yuvarlak düğme, aria-label Oynat/Durdur) */
        async oynat(yaz, sx) {
          if (oynuyor) { oynuyor = false; return; }
          if (!(await hazir)) return;
          oynuyor = true; yaz(true);
          const t0 = (w.performance || Date).now();
          basT = t0; sesBas(sx);
          while (oynuyor && !kapali) {
            const t = ((w.performance || Date).now() - t0) / 1000;
            if (t >= Z.toplam) break;
            anT = t;
            if (await kareCiz(H, Z, ctx, cv.width, cv.height, t, zemin) && bosHata) { bosHata = false; if (durumP.textContent === M.onizlemeHata) durumP.textContent = ''; }
            await new Promise(res => (w.requestAnimationFrame || setTimeout)(res));
          }
          oynuyor = false; sesDur();
          if (!kapali) yaz(false);
        },
        ses(sx) { if (oynuyor) sesBas(sx); },
        /* vpux32d: durağan önizlemede t anını (null: o anki kareyi) yeniden çizer; çalarken bir şey yapmaz (sonraki kare zaten güncel) */
        async ciz(t) {
          if (oynuyor || kapali || !(await hazir) || oynuyor || kapali) return false;
          if (typeof t === 'number' && t >= 0) anT = Math.min(t, Math.max(0, Z.toplam - 0.05));
          await kareCiz(H, Z, ctx, cv.width, cv.height, anT, zemin);
          return true;
        },
        caliyor: () => oynuyor,
        kapat() { kapali = true; oynuyor = false; sesDur(); try { H.kapat(); } catch (e) { /* yok */ } },
      };
    }

    /* İndir (D01): ayrı "Videoyu hazırla" adımı yok. İlk basışta düğme "Hazırlanıyor…" (aria-busy, sabit ad), altında değerli
       ck-ilerleme (%); video hazır olunca indirme kendiliğinden başlar. Sonraki basışlar hazır videoyu yeniden indirir.
       AX9 (D06-1): hazırlanırken basılan düğme dolgusunu korur (aivideo-pro.css yalnız gerçek pasifi soldurur), çubuğun üstünde yalnız
       görsel "%n", öteki düğmenin yerinde ikincil "İptal" (bayrak her karede okunur; WebCodecs ve MediaRecorder döngüsü durur, Blob ve
       indirme bağlantısı oluşmaz, düğme + çubuk ilk hâline döner), altında AI Video B07'deki "Bu sekmeyi açık tut" bilgi kutusu.
       Süreç alanı basınca görünür alana kayar (390'da yapışkan satırın altında kalıyordu; hareket azaltılmışsa anlık).
       D01-5: "Paylaş veya planla" aynı hazırlığı yapar ama indirmez: SmcYayin kartı açılır ve odak kartın başlığına gider; hazır
       videoda doğrudan karta gider. Yalnız gerçekten indirilen sonuç "indirildi" sayılır. */
    const IPTAL = { iptal: true };   // iptal edilen hazırlığın ret değeri
    /* bayrak + bekleyen söz: önizleme hostu beklenirken basılan İptal de hemen döner (inceleme) */
    function iptalBayragi() { const ip = { v: false, coz: null }; ip.bekle = new Promise(res => { ip.coz = res; }); return ip; }
    function iptalEt(ip) { ip.v = true; if (ip.coz) ip.coz(true); }
    function durumYaz(p, x) { p.textContent = ''; setTimeout(() => { p.textContent = x; }, 30); }   // aynı metin de yeniden duyurulur (duyur kalıbı)
    function indirBaslat(sonuc) {
      const a = el('a', null);
      a.href = indirUrl; a.download = sonuc.ad || dosyaAdi('', sonuc.uzanti);
      a.click();
    }
    function hareketAz() { try { return !!(w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
    function gorunurYap(x, blok) { if (x && typeof x.scrollIntoView === 'function') x.scrollIntoView({ block: blok, behavior: hareketAz() ? 'auto' : 'smooth' }); }
    function kartaGit(dis) {
      const k = dis.kart, h = k && typeof k.querySelector === 'function' ? k.querySelector('h3') : null, x = h || k;
      if (!x) return;
      try { x.focus({ preventScroll: true }); } catch (e) { /* odak verilemedi */ }
      gorunurYap(x, 'start');
    }
    /* vpux215 (GX5.2/GX5.3): mod = false (İndir) | true (Paylaş veya planla) | 'hazirla' ("Bu videoyla devam et" ve Kütüphane'ye kaydet).
       'hazirla' aynı videoyu aynı ilerleme alanında (İndir düğmesi "Hazırlanıyor…", İptal, %n) hazırlar ama indirmez ve paylaşım kartını
       kurmaz; söz hazır videoyla (ya da iptal/hata/olmayan önizlemede null) çözülür. Hazır video yeniden kodlanmaz; süren hazırlık varsa
       (İndir ya da Paylaş basılmış) aynı söz döner. İptal ve hata cümlesini çağıran kendi durum satırında yazar (iki kez duyurulmaz). */
    /* vpux217: mod = { oran: 'kare' | 'yatay' } — kenarlıklı video (Diğer); hazırlık aynı alanda, sonuç dis.ek[oran]'da (9:16 video,
       paylaşım kartı, Editör ve Kütüphane onu kullanmaz). Hazır video yalnız o anki ses seçimiyle (sonuc.ses) eşleşiyorsa yeniden kullanılır. */
    async function disaAktar(r, b, dis, mod) {
      const hazirla = mod === 'hazirla', oran = mod && typeof mod === 'object' && (mod.oran === 'kare' || mod.oran === 'yatay') ? mod.oran : null;
      const ses = sesNe(), yz = yzSu(), tam = x => !!(x && x.ses === ses && !!x.yz === yz);   // vpux32d: not da eşleşmeli
      if (hazirla && tam(dis.sonuc) && indirUrl) return dis.sonuc;
      if (hazirla && dis.surer) return dis.surer;
      if (hazirla && dis.surerEk) await dis.surerEk.catch(() => null);   // kenarlıklı hazırlık bitsin (İndir o sürede meşgul)
      if (oran && dis.ek[oran] && tam(dis.ek[oran].sonuc)) { ekIndir(dis.ek[oran]); durumYaz(dis.durumP, notluYaz(dis.ek[oran].sonuc, M.oranBasladi)); return dis.ek[oran].sonuc; }
      if (oran && (dis.surer || dis.surerEk)) { bildir(M.disaSurer, 'bilgi'); return null; }
      if (b.getAttribute('aria-disabled') === 'true' || !oniz || !oniz.H) return null;
      if (!oran && tam(dis.sonuc) && indirUrl) {   // hazır video: yeniden kodlanmaz (vpux215: önce 'hazirla' ile hazırlandıysa kart ilk İndir/Paylaş'ta kurulur)
        if (!dis.kart) kartKur(r, dis, dis.sonuc);
        if (mod === true) { kartaGit(dis); return dis.sonuc; }
        indirBaslat(dis.sonuc); indirilen.add(r); durumYaz(dis.durumP, notluYaz(dis.sonuc, M.indirBasladi)); return dis.sonuc;
      }
      const p = disaKos(r, b, dis, mod === true, hazirla, oran, ses);
      if (oran) dis.surerEk = p; else dis.surer = p;
      try { return await p; } finally { if (dis.surer === p) dis.surer = null; if (dis.surerEk === p) dis.surerEk = null; }
    }
    async function disaKos(r, b, dis, paylas, hazirla, oran, ses) {
      const { ind, pay, ipB, sur, yz, bm, ilr, durumP, yayin } = dis, diger = b === ind ? pay : ind;
      const ip = iptalBayragi();
      dis.ip = ip; suren = ip;
      b.setAttribute('aria-disabled', 'true'); b.setAttribute('aria-busy', 'true');
      let onceki = -1;
      const il = p => {
        const n = Math.max(0, Math.min(100, Math.round(p * 100)));
        if (n === onceki) return;
        onceki = n; ilr.value = n; yz.textContent = f(M.yuzde, { n });   // odaklı düğmenin adı her adımda değişmez
      };
      /* vpux215 inceleme 9: 'hazirla'da işi başlatan öğe (Editör’de düzenle / Diğer) İptal sonrası odağı geri alır */
      const geri = (hazirla || oran) && d.activeElement && d.activeElement !== d.body ? d.activeElement : null;   // vpux217 inceleme 6: kenarlıklıda Diğer
      dis.neden = '';
      /* vpux217: Müzik + WebCodecs AAC yolu kesin değilse (kodlayıcı yok, AAC yok ya da henüz bilinmiyor; inceleme 1) ses gerçek zamanlı kayda
         AudioContext'le girer: bağlam bu eşzamanlı (jest) bölümde. Hazırlık sürerken ses seçimi kilitli (aynı videoyu iki sesle yarışa sokmaz) */
      const SA = w.SmcAvSes, sg = G && G.ses ? G.ses : null;
      const wc = typeof w.VideoEncoder === 'function' && typeof w.AudioEncoder === 'function' && typeof w.AudioData === 'function';
      const acJ = PS && ses === 'muzik' && !(wc && aacK === true) ? PS.baglam(SA) : null;
      if (sg) sg.kilit(true);
      const yzG = G && G.yz ? G.yz : null, yzV = yzSu();
      if (yzG) yzG.kilit(true);
      durumP.textContent = ''; b.textContent = M.hazirlaniyor; bm.textContent = M.sekmeAcik; diger.hidden = true; ipB.hidden = false; sur.hidden = false; il(0);
      /* bilgi kutusu rolsüz: başlangıçta bir kez okunur ("Hazırlanıyor…" odaklı düğmenin adından okunur, tekrar edilmez). vpux215 inceleme 10:
         'hazirla'da duyurulmaz; çağıranın durum satırı (Kütüphane / Editör) aynı anda okunur, iki canlı bölge çakışmaz */
      if (!hazirla) duyur(M.sekmeAcik);
      gorunurYap(sur, 'nearest');
      let sonuc = null;
      try {
        const hz = await Promise.race([oniz.hazir, ip.bekle]);
        if (ip.v) throw IPTAL;
        if (!hz) throw new Error('host');
        const zemin = (r.kabuk && r.kabuk.palet && r.kabuk.palet.bg) || '#16181d';
        let sv = null;
        if (PS && ses === 'muzik') { sv = await Promise.race([PS.hazirla(r, { S: SA }), ip.bekle.then(() => null)]); if (ip.v) throw IPTAL; }
        const olc = { oran: oran || 'dikey', ses: sv, ac: sv ? acJ || PS.mevcutBaglam(SA) : null };
        sonuc = await webcodecs(oniz, zemin, il, ip, olc).catch(() => null);
        if (ip.v) throw IPTAL;
        if (!sonuc) {   // gerçek zamanlı kayıt: AI Video B07 gibi süre söylenir
          bm.textContent = f(M.sekmeKayit, { s: f(M.ozetSure, { n: Math.round(oniz.Z.toplam) }) }); duyur(bm.textContent);
          sonuc = await kaydedici(oniz, zemin, il, ip, olc);
        }
        if (ip.v) throw IPTAL;
        if (!sonuc) {   // vpux215 inceleme 7: neden çağırana da verilir (Kütüphane "kaydedilmedi" ile üstüne yazmaz); durumYaz bekleyen yazıdan sonra gelir
          dis.neden = M.disaYok; durumYaz(durumP, M.disaYok); return null;
        }
        /* vpux215: Editör klipleri için videonun gerçek süresi (kare sayısı / fps; aivideo-editore.js editorJson sureSn) */
        sonuc.fps = sonuc.fps || DISA_720.fps;
        sonuc.sure = Math.max(1, Math.round(oniz.Z.toplam * sonuc.fps)) / sonuc.fps;
        sonuc.ad = dosyaAdi(r.proje && typeof r.proje.baslik === 'string' ? r.proje.baslik : '', sonuc.uzanti, oran || '');
        sonuc.ses = ses; sonuc.sesVar = !!sonuc.sesVar; sonuc.yz = yzV;   // vpux217: istenen ses (hazır video eşleşmesi) ve videoda gerçekten ses izi var mı
        /* GX1.4: ağ yok. Kare KAPAK.zaman ms içinde gelmezse (host takıldı) ya da İptal'de kart kapaksız açılır; geç kalan çizim toBlob'a geçmez.
           vpux217: kenarlıklı videonun kartı yok, kapak da hazırlanmaz */
        if (!oran) {
          const kz = { bitti: false };
          sonuc.kapak = await Promise.race([kapakYap(oniz, zemin, kz).catch(() => null), ip.bekle.then(() => null),
            new Promise(res => setTimeout(() => res(null), KAPAK.zaman))]);
          kz.bitti = true;
        }
        if (ip.v) throw IPTAL;
      } catch (e) {
        if (!hazirla) { if (e === IPTAL) durumYaz(durumP, M.disaIptalNot); else durumP.textContent = paylas ? M.disaHataPay : oran ? M.disaHataOran : M.disaHata; }
        return null;
      } finally {
        if (sg) sg.kilit(false);
        if (yzG) yzG.kilit(false);
        const od = d.activeElement === ipB;
        dis.ip = null; if (suren === ip) suren = null;
        b.removeAttribute('aria-disabled'); b.removeAttribute('aria-busy'); b.textContent = b === ind ? M.indir : M.paylas;
        diger.hidden = false; ipB.hidden = true; sur.hidden = true; ilr.value = 0; yz.textContent = '';
        if (od) (geri && geri.isConnected !== false && geri !== ipB ? geri : b).focus();   // gizlenen İptal'deki odak basılan düğmeye döner (gövdeye düşmez)
      }
      /* vpux217: Müzik istendi ama ses izi eklenemedi (AAC kodlayıcı ve ses bağlamı yok, sentez düştü): video sessiz iner, tek cümleyle söylenir */
      const sesNot = sesNotu(sonuc);
      if (oran) {
        const e0 = dis.ek[oran];
        if (e0) { try { URL.revokeObjectURL(e0.url); } catch (e) { /* yok */ } ekUrl.delete(e0.url); }
        const u = URL.createObjectURL(sonuc.blob);
        ekUrl.add(u); dis.ek[oran] = { sonuc, url: u };
        ekIndir(dis.ek[oran]); durumYaz(durumP, notluYaz(sonuc, M.oranBasladi));
        return sonuc;
      }
      yayin.textContent = '';
      if (indirUrl) { try { URL.revokeObjectURL(indirUrl); } catch (e) { /* yok */ } }
      indirUrl = URL.createObjectURL(sonuc.blob);
      dis.sonuc = sonuc; dis.kart = null;
      /* vpux215: indirme ve paylaşım kartı yok (Editör / Kütüphane kendi durumunu yazar). vpux217 inceleme 4: müzik eklenemediyse aynı
         cümle toast'ta (durum satırı çağıranın; iki canlı bölge çakışmaz) — video Editör'e ya da Kütüphane'ye sessiz gittiği söylenir */
      if (hazirla) { if (sesNot) bildir(sesNot, 'bilgi'); return sonuc; }
      if (!paylas) { indirilen.add(r); indirBaslat(sonuc); durumYaz(durumP, notluYaz(sonuc, M.indirBasladi)); }
      kartKur(r, dis, sonuc);
      if (paylas) { kartaGit(dis); if (sesNot) durumYaz(durumP, sesNot); }
      return sonuc;
    }
    /* paylaşım kartı (SmcYayin) sonuç kartının altındaki tam genişlik satırda; yoksa uyarı satırı */
    function kartKur(r, dis, sonuc) {
      const { yayin } = dis, Y = w.SmcYayin;
      yayin.textContent = '';
      if (!Y || typeof Y.ac !== 'function') {
        const u = el('p', 'not not-uyari', M.yayinYok);
        u.tabIndex = -1; yayin.appendChild(u); dis.kart = u;
        return;
      }
      const ilk = (r.proje && typeof r.proje.baslik === 'string' && r.proje.baslik) || istemYedek(r);
      const yg = yayinGirdi(r, ilk, w.SmcAvDisa, w.SmcAvPlatform, EN);
      /* vpux217 inceleme 2: ses değişince kapanan kartta yazılan açıklama yeni karta taşınır (dis.aciklama); kartAciklama ilk metin */
      const cap = typeof dis.aciklama === 'string' ? dis.aciklama : yg.caption;
      dis.kartAciklama = cap;
      const k = Y.ac({ blob: sonuc.blob, mime: 'video/' + sonuc.uzanti, sureSn: Math.round(oniz.Z.toplam), caption: cap, baslik: yg.baslik,
        kapak: sonuc.kapak || null, kaynak: 'aivideo', aiEtiketi: true, aiUretim: yg.aiUretim, kok: yayin });
      dis.kart = k && k.kok ? k.kok : null;
    }
    /* vpux21 (GX1.4): paylaşım kartının kapağı: önizleme hostundan 0.6. saniyenin karesi 1080×1920 JPEG (kısa videoda ortası);
       toBlob yoksa ya da kare çizilemezse kapaksız (kart kapak satırını göstermez) */
    async function kapakYap(O, zemin, kz) {
      const cv = el('canvas');
      if (typeof cv.toBlob !== 'function' || !O || !O.H || !O.Z.z.length) return null;
      cv.width = KAPAK.w; cv.height = KAPAK.h;
      const ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
      if (!ctx) return null;
      await kareCiz(O.H, O.Z, ctx, KAPAK.w, KAPAK.h, Math.min(KAPAK.t, O.Z.toplam / 2), zemin);
      if (kz && kz.bitti) { cv.width = 0; cv.height = 0; return null; }   // süre doldu ya da İptal: kodlama yapılmaz
      const bl = await new Promise(res => { try { cv.toBlob(x => res(x || null), 'image/jpeg', KAPAK.kalite); } catch (e) { res(null); } });
      cv.width = 0; cv.height = 0;   // 8 MB'lık tuval hemen bırakılır
      return bl && bl.size ? bl : null;
    }
    /* o = { oran, ses: {K, sr, sure} | null, ac } (vpux217). Ses: WebCodecs AAC (aivideo-pro-ses.js kodla; AI Video video-kodla.js ile aynı
       ayar) önce ses izine yazılır, sonra kareler. AAC yoksa ve ses bağlamı varsa null döner (gerçek zamanlı kayıt sesi taşır); bağlam da
       yoksa ya da AAC kodlaması düşerse video sessiz yazılır (sesVar false: arayüz tek cümleyle söyler) */
    async function webcodecs(O, zemin, il, ip, o) {
      const VE = w.VideoEncoder, VF = w.VideoFrame, MX = w.AivideoMux;
      if (typeof VE !== 'function' || typeof VF !== 'function' || !MX || typeof MX.olustur !== 'function') return null;
      /* vpux21: masaüstünde 1080×1920; iOS/düşük bellek kuralında 720. Kodlayıcı 1080'i desteklemiyorsa 720 denenir (yedek kayda düşmez).
         vpux217: kenarlıklı oranda ölçü dikey tabandan (oranOlcu) */
      const ilk = disaOlcu(w.SmcAvDisa, w.navigator, O.Z.toplam), oran = o && o.oran;
      let codec = null, DISA = null;
      for (const t of ilk === DISA_720 ? [DISA_720] : [ilk, DISA_720]) {
        const x = oranOlcu(oran, t);
        for (const c of AVC) {
          try {
            const s = await VE.isConfigSupported({ codec: c, width: x.w, height: x.h, bitrate: x.bit, framerate: x.fps, avc: { format: 'avc' } });
            if (s && s.supported) { codec = c; break; }
          } catch (e) { /* sonraki */ }
        }
        if (codec) { DISA = x; break; }
      }
      if (!codec) return null;
      const kareUs = 1e6 / DISA.fps, toplam = Math.max(1, Math.round(O.Z.toplam * DISA.fps));
      const sv = o && o.ses && PS ? o.ses : null;
      const aac = !!sv && typeof w.AudioData === 'function' && await PS.aacVar(w.AudioEncoder, sv.sr);
      if (sv && !aac && o.ac) return null;
      const muxKur = x => MX.olustur({ video: { codec: 'avc', genislik: DISA.w, yukseklik: DISA.h, fps: DISA.fps }, ses: x ? PS.muxSes(sv) : null });
      let mux = muxKur(aac), sesVar = aac;
      if (aac) {
        try { await PS.kodla(mux, sv, { AE: w.AudioEncoder, AD: w.AudioData, kareSn: toplam / DISA.fps, iptal: () => ip.v, iptalHata: IPTAL }); }
        catch (e) { if (e === IPTAL || ip.v) throw IPTAL; mux = muxKur(false); sesVar = false; }   // ses kodlaması düştü: sessiz video
      }
      let hata = null;
      const ve = new VE({
        output: (c, meta) => {
          try {
            const by = new Uint8Array(c.byteLength); c.copyTo(by);
            const avcC = meta && meta.decoderConfig && meta.decoderConfig.description;
            mux.videoEkle(by, c.timestamp, c.duration || kareUs, c.type === 'key', avcC || undefined);
          } catch (kx) { hata = hata || kx; }
        },
        error: x => { hata = hata || x; },
      });
      ve.configure({ codec, width: DISA.w, height: DISA.h, bitrate: DISA.bit, framerate: DISA.fps, avc: { format: 'avc' } });
      const cv = el('canvas'); cv.width = DISA.w; cv.height = DISA.h;
      const ctx = cv.getContext('2d', { alpha: false }) || cv.getContext('2d');
      try {
        for (let k = 0; k < toplam; k++) {
          if (ip.v) throw IPTAL;
          if (hata) throw hata;
          await kareCiz(O.H, O.Z, ctx, DISA.w, DISA.h, k / DISA.fps, zemin, DISA.ic);
          const vf = new VF(cv, { timestamp: Math.round(k * kareUs), duration: Math.round(kareUs) });
          try { ve.encode(vf, { keyFrame: k % (DISA.fps * 2) === 0 }); } finally { vf.close(); }
          while (ve.encodeQueueSize > 6) await new Promise(res => setTimeout(res, 4));
          if (k % 6 === 0) il(k / toplam);
        }
        await ve.flush();
        if (hata) throw hata;
      } finally { try { ve.close(); } catch (e) { /* kapalı */ } }
      return { blob: new Blob([mux.bitir()], { type: 'video/mp4' }), uzanti: 'mp4', genislik: DISA.w, yukseklik: DISA.h, fps: DISA.fps, sesVar };
    }
    /* vpux217: müzik varsa (o.ses + o.ac) AudioBuffer → MediaStreamDestination izi kayda eklenir (WebM Opus), kayıtla aynı anda başlar */
    async function kaydedici(O, zemin, il, ip, o) {
      const MR = w.MediaRecorder, DISA = oranOlcu(o && o.oran, DISA_720);   // gerçek zamanlı kayıt: kare kaçırmasın diye 720p kalır (WebCodecs'siz tarayıcılar)
      const cv = el('canvas'); cv.width = DISA.w; cv.height = DISA.h;
      if (typeof MR !== 'function' || typeof cv.captureStream !== 'function') return null;
      const ctx = cv.getContext('2d'), st = cv.captureStream(0), iz = st.getVideoTracks()[0], par = [];
      const sv = o && o.ses, ac = sv && o.ac;
      let kaynak = null;
      if (ac && typeof ac.createMediaStreamDestination === 'function' && typeof st.addTrack === 'function') {
        try {
          const hedef = ac.createMediaStreamDestination(), buf = ac.createBuffer(sv.K.length, sv.K[0].length, sv.sr);
          sv.K.forEach((k, i) => buf.getChannelData(i).set(k));
          kaynak = ac.createBufferSource(); kaynak.buffer = buf; kaynak.connect(hedef);
          hedef.stream.getAudioTracks().forEach(t => st.addTrack(t));
          if (ac.state !== 'running' && typeof ac.resume === 'function') { const p = ac.resume(); if (p && typeof p.catch === 'function') p.catch(() => {}); }
        } catch (e) { kaynak = null; }
      }
      const mime = (kaynak ? ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'] : ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'])
        .find(m => !MR.isTypeSupported || MR.isTypeSupported(m));
      if (!mime) return null;
      const kay = new MR(st, kaynak ? { mimeType: mime, videoBitsPerSecond: DISA.bit, audioBitsPerSecond: PS.SES_BIT } : { mimeType: mime, videoBitsPerSecond: DISA.bit });
      const bitti = new Promise((res, rej) => { kay.onstop = res; kay.onerror = rej; });
      kay.ondataavailable = e => { if (e.data && e.data.size) par.push(e.data); };
      kay.start(1000);
      if (kaynak) { try { kaynak.start(); } catch (e) { /* başlamadı: sessiz */ } }
      const toplam = Math.max(1, Math.round(O.Z.toplam * DISA.fps)), t0 = (w.performance || Date).now();
      for (let k = 0; k < toplam && !ip.v; k++) {
        await kareCiz(O.H, O.Z, ctx, DISA.w, DISA.h, k / DISA.fps, zemin, DISA.ic);
        if (iz && typeof iz.requestFrame === 'function') iz.requestFrame();
        const bek = t0 + ((k + 1) * 1000) / DISA.fps - (w.performance || Date).now();   // kayıt gerçek zamanlı
        if (bek > 0) await new Promise(res => setTimeout(res, bek));
        if (k % 6 === 0) il(k / toplam);
      }
      kay.stop();
      await bitti;
      if (kaynak) { try { kaynak.stop(); kaynak.disconnect(); } catch (e) { /* durdu */ } }
      if (iz && typeof iz.stop === 'function') iz.stop();   // tuval akışı serbest
      if (kaynak && typeof st.getAudioTracks === 'function') st.getAudioTracks().forEach(t => { try { t.stop(); } catch (e) { /* durdu */ } });
      if (ip.v) return null;   // iptal: parçalar atılır, Blob oluşmaz
      return { blob: new Blob(par, { type: 'video/webm' }), uzanti: 'webm', genislik: DISA.w, yukseklik: DISA.h, fps: DISA.fps, sesVar: !!kaynak };
    }

    /* açılış: yarım kalmış iş varsa (sekme kapandı/yenilendi) D1'deki son turundan sürer (#44 A). vpux214 (Y9/Y2): kayıt listesi acilis()
       ile okunur: süren iş sürer; hepsi bitmişse en yeni sonuç bekleme ekranı kurulmadan "Son videon" olarak açılır; silinmiş (404)
       kayıt sessizce düşer, kayıt kalmazsa form. Okuma sürerken tek satır durum (aria-busy). Eski sürücüde (acilis yok) eski yol. */
    const kayitVar = (() => { try { return typeof surucu.bekleyenler === 'function' ? surucu.bekleyenler().length > 0 : !!surucu.bekleyen(); } catch (e) { return false; } })();
    /* vpux219 inceleme 1: kişi formdan Marka sesi sayfasına gidip döndüyse (sayfa yeniden yüklendi) form istemi ve seçimleriyle açılır;
       kayıtlı işler yerinde kalır (Projeler'den açılır, sonraki açılış onları okur) */
    if (taslakOku() || !kayitVar) form();
    else if (typeof surucu.acilis !== 'function') devamEt();
    else {
      temizle();
      const yk = el('p', 'ck-yardim avp-acilis', M.acilisYukleniyor);
      yk.setAttribute('role', 'status'); govde.appendChild(yk); govde.setAttribute('aria-busy', 'true');
      const no = kosu, hazir = () => { govde.removeAttribute('aria-busy'); return no === kosu && !aktif && yk.isConnected !== false; };
      Promise.resolve().then(() => surucu.acilis()).then(a => {
        if (!hazir()) return;   // bu arada başka ekrana geçildi
        if (a && a.tur === 'son' && a.sonuc) son(a.sonuc, { acilis: true });
        else if (a && a.tur === 'devam') devamEt(a.is_id);
        else form();
      }, () => { if (hazir()) form(); });
    }
    w.SmcAvProArayuz = { surucu };
  }

  return Object.freeze({ METIN, BICIM_SIRA, KOD, kodGor, betaMi, dosyaAdi, ayrintiOzet, kisaIs, sayiYaz, menuYonu, disaOlcu, yayinGirdi, DISA_720, DISA_1080, KAPAK, ORAN, oranOlcu, DENETIM_KOD,
    denetimMetinleri, denetimMi, OTO, baslangicBicim, izinliSure, enYakin, sureNedeni, planOzeti, PLAN_SATIR, avIstem, AV_ISTEM_MAX, NIYET_MS,
    yalnizRakamMi, yalnizMetinMi, yalnizYapiMi, YAPI_KOD, kaynaklar, httpsAdres, YZ_DEPO, YZ_MAX, yzOku, yzYaz, notCiz, ORNEK_SIRA, cipListe, ornekBicim, KALITE_KOD, YAPI, kur });
});
