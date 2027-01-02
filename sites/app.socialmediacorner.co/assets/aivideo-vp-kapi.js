/* F19-9 Viral Pro kapısı (her ziyaretçide yüklenen küçük yükleyici; Pro varlıklarını İÇERMEZ).
   /gen/quota yanıtında aivideo_pro nesnesi varsa (sunucu kapısı proGorunur: bugün yalnız yönetim hesabı) Pro betiklerini
   ve stilini sırayla ekler. Alan yoksa hiçbir şey yüklemez, sayfaya dokunmaz: standart/Yaratıcı/Viral akışları aynen kalır.
   Yanıt kaynağı: studyo-kabuk.js'in çağırdığı smcHak.av(r) sarılır (ek istek yok). Sarma kurulmadan önce yanıt gelmişse
   (smcHak.aivideo.acik === true) ve oturum varsa tek bir /gen/quota isteği atılır. Dosya adları birleştirerek kurulur.
   E2 (p5) Viral Pro sekmesi: Pro arayüzü artık #aivideo-kok'un önüne kart koymaz, #avp-panel'e kurulur (yükleme #avp-panel ister).
   E1r (p6): şerit Editör'den ayrıldı, AI Video sayfasının kendi alt sekmesidir (nav.av-serit: AI Video | Viral Pro, data-av-sekme).
   Şeridin tamamı data-viralpro taşır (hak-cip vpLink): Pro yoksa şerit hiç görünmez. Bu dosya Pro yanıtına göre şeridi açar/gizler.
   Viral Pro sekmesi (data-av-sekme="viral-pro") ve ?sekme=viral-pro (EN ?tab=viral-pro):
   hak varsa sayfa içinde geçilir (#aivideo-kok gizlenir, #avp-panel görünür, aria-current taşınır, URL history.replaceState ile,
   yeniden yükleme yok); hak yoksa ya da yanıt Pro alanı taşımıyorsa parametre silinir ve AI Video sekmesine düşülür.
   Hak ipucu (sessionStorage smc-viralpro + smc-aivideo = '1') varsa yanıt beklenmeden geçilir; yanıt hayır derse geri düşülür.
   E1r inceleme: kullanıcı tıklaması geçmişe yazılır (pushState; Geri tuşu önceki sekmeye döner, popstate), sekme başlığı belge
   başlığına yansır, odak tıklanan sekmede kalır. Yükleme satırı (data-vp-yukle) yerinde kalırsa
   (quota isteği düştü, Pro betiği yüklenemedi ya da 15 sn geçti) hata bloğu gelir: Tekrar dene + AI Video'ya dön.
   E1r inceleme 2: şerit kit APG sekmesidir (.ck-sekmeler__liste role=tablist, a role=tab aria-controls, aria-selected + gezici
   tabindex; ← → Home End kit bilesenler.js). Kit seçimi ck-sekme olayıyla bildirir, bu dosya geçişi yapar (tıklama yedek yol).
   #aivideo-kok yalnız şerit görünürken role=tabpanel olur (Pro olmayan hesapta sekmesiz panel ve fazladan Tab durağı yok).
   Geri/İleri ve hak yokken AI Video'ya düşüş #durum'dan duyurulur. Sekme gizliyken süre dolar ya da betik düşerse
   (gecikti) Viral Pro yeniden açıldığında hata bloğu hemen gelir; her açılışta bekleme süresi yeniden kurulur.
   E1r-ek (p7): Pro arayüzünün ?v'si ayrı (VA p6: panel adı denetleyen sekmeden); stil + sürücü V p5'te kalır.
   Puan turu (p8): stil + sürücü V p6, arayüz VA p7 (tek birincil + lint temizliği); çekirdek VK p2 değişmedi.
   YOL §17 (p9): stil + sürücü V p7, arayüz VA p8 (aşama listesi, iptal onayı, hata/sınır durumu); yalnız ?v satırı değişti.
   YOL §18 D01–D03 (p12, inceleme düzeltmeleri dahil): stil + sürücü V p10, arayüz VA p11 (sabit sonuç kartı, tek adımlı İndir, kademeli geri bildirim, revize onayı); yalnız ?v satırı değişti.
   YOL §16 (p14, inceleme düzeltmeleri dahil): stil kendi ?v'siyle VC p12 (önceden sürücüyle ortak V), arayüz VA p13 (form: maliyet satırı,
   nötr biçim çipleri, istem sayacı, iptal sonrası odak); sürücü V p10 değişmedi.
   YOL §15 (C01, C02; O1, O2, O16): ?sekme=viral-pro ile gelip Viral Pro'su olmayan kişi AI Video'ya düşünce formun üstünde
   görünür, kapatılabilir tek bilgi satırı (SmcAvBrif.durum bilgi tonu; kilit deseni yok, ürün kararı); satır #durum'dan bir kez
   duyurulur (kutuya rol verilmez). Derin bağlantıda hak yanıtı gelene dek (oturum varsa) AI Video iskeleti yerine Viral Pro
   bekleme görünümü: tek metin ("Viral Pro yükleniyor…") + form biçiminde ck-iskelet, panel aria-busy; şerit yalnız hak gelince.
   O sırada üst çubuktaki hak çipi "Hak: belli değil" yerine iskelet (#hak aria-busy + ad). Hata bloğu pro-arayüz durum
   sözleşmesinin kopyası: ck-durum ck-durum--hata + h2 başlık + ck-durum__kod. Kodlar: vp_hak (hak yanıtı gelmedi; kabuk quota
   isteğini 10 sn'de kestiği için hak beklemesinde pratikte bu çıkar), vp_zaman (15 sn içinde Pro arayüzü kurulmadı; asıl Pro
   betikleri beklenirken), vp_betik (Pro betiği yüklenemedi). İnceleme: AI Video da kapalıysa bilgi satırı yalnız ilk cümle
   (altındaki "yakında" kartıyla çelişmez); şerit gizliyken #avp-panel de sekme paneli değildir (rol/tabindex yok, ad aria-label);
   bekleme metni #durum'dan duyurulur (meşgul panelin içindeki yeni role=status okunmaz); "AI Video'ya dön" odağı şerit
   gizliyse sayfa başlığına verir.
   AX1 (p17→p18): arayüz VA p14→p15 (Yeni Pro video onayı/Geri al, geçici hatada Yeniden başlat, forma dönüş bildirisi; inceleme
   düzeltmeleri), stil VC p13 (formdaki pasif başlat soluklaşmaz); sürücü V p10 aynı.
   AX3 (p18→p20): yalnız stil VC p13→p15 (tek ölçü sütunu, 390'da yapışkan birincil + maliyet satırı, Ayrıntılar dokunma hedefi, alan
   hatasında pembe zemin yok, inceleme düzeltmeleri); arayüz VA p15, sürücü V p10 aynı.
  AX5 (p20→p21): stil VC p15→p16, arayüz VA p15→p16 (tek görünür başlık yalnız beklemede, Pro rozeti gizli, tur etiketi büyük harfsiz ve
  yalnız tur > 0, sonuç kartında tam genişlik ad + tek meta satırı, tek cümlelik taslak kutusu); sürücü V p10 aynı.
  AX5 inceleme (p21→p22): VC p16→p17, VA p16→p17 (rozet öğesi kalktı, aşama değişince durum satırı hemen dolu, meta ayracı
  ekran okuyucuda virgül, sonuç duyurusu noktalı); sürücü V p10 aynı.
  AX7 (p22→p23): V p10→p11 (insan mesajı aşama değişince hemen; 90 sn yalnız aynı aşamada), VC p17→p18, VA p17→p18 (bekleme sonuç
  ızgarasında: 9:16 iskelet, geçen süre satırı, kapatma uyarısı ayrı ck-uyari). Sekme arka plandayken Pro video biterse (arayüzün
  'avp-hazir' olayı) başlığın başına "Hazır · " (EN "Ready · ") eklenir; sekmeye dönünce (visibilitychange) eski başlık geri gelir.
  Sekme geçişi (sec) başlığı yeniden yazdığı için işareti bırakır. Görünür metinlerde düz kesme yerine ’ (A 13.1).
  AX7 inceleme (p23→p24): V p11→p12 (içerik aynı, son ?v artışı), VC p18→p19 (iskelet genişliği önizlemeyle eş, parıltı üç geçiş,
  forced-colors çerçeve), VA p18→p19 (kaldığı yerden süren işte süre satırı gizli, 8 dk sonrası "bu sefer biraz uzun sürüyor").
  AX9 (p25→p26): VC p19→p20 (meşgul İndir solmaz, süreç alanı, çerçevesiz 44 px yıldız, basılı hızlı not çipi), VA p20→p21 (İptal,
  "%n", sekme bilgi kutusu, "Paylaş veya planla", "Bu video nasıl?", hızlı notlar seçim çipi); sürücü V p12 aynı.
  AX9 inceleme (p26→p27): VC p20→p21 (<360 ve meşgul Paylaş'ta satır 1 + 2 düzeni, ölü kural kalktı), VA p21→p22 (çipli notta sayaç
  ve uyarı birleşik notu sayar, Paylaş hatasında doğru düğme adı, host beklenirken İptal, gerçek zamanlı kayıtta süreli bilgi).
  AX11 (p27→p28): VC p21→p22 (örnek düğmesi satırı, uyarı ikonu hizası), VA p22→p23 (fayda cümlesi, biçime göre örnek + Örnekle doldur,
  hak 0 cümlesi, durum kutusu ikonları, kod satırı VP-xxx); sürücü V p12 aynı. Kapının hata bloğu da aynı sözleşmede: kit ikon dairesi
  (createElementNS varsa) ve görünen kod VP-ZMN / VP-BTK / VP-HAK (iç kod yalnız data-kod'da).
  AX11 inceleme (p28→p29): VC p22→p23 (dar ekranda taslak kutusu hizası, forced-colors'ta örnek yer tutucusu GrayText), VA p23→p24
  (biçim değişince güncellenen örnek duyurulur, forma dönüşte örnek varsayılan biçime uyar, değiştirme onayı tehlike tonunda, eşlemde
  olmayan kod HTTP durumuyla VP-4xx/5xx).
  AX17 (p31→p32): bekleme şeridin ardına etiketsiz şerit yeri koyar (aivideo.css .av-isk-serit; panel kaymaz); hak çipinin yükleme iskeleti
  artık hak-cip.js'te (her sayfada), cip() yalnız o yoksa çizer. Pro varlıklarının ?v'leri aynı.
  AX17 inceleme (p32→p33): şerit yeri iki sekme biçiminde iki ck-iskelet + alt çizgi (gerçek şeride benzer).
  vpux21 (p34→p35): Pro arayüz VA p26→p27 (paylaşım kartı doğru girdiyle: AI beyanı, açıklama + etiketler, kapak, 1080p, dosya adı,
  tam genişlik kart) ve Pro stili VC p23→p24 (kart görünümü, amber yalnız İndir).
  vpux21 inceleme (p35→p36): VA p27→p28 (düşük bellekte 720, kapak 3 sn zaman aşımı), VC p24→p25 (kart adım dairesi nötr; tek amber).
  vpux23 (p36→p37): V p12→p13 (denetim taslağı sahnesiz sonuçlanır, ihlal kodları), VA p28→p29 (denetim taslağı ekranı: video kartı yok,
  ilk 2 ihlal insan diliyle, Kod: VP-DNT, Ücretsiz yeniden dene / Biçimi değiştir; taslak kutusunda ücretsiz deneme), VC p25→p26.
  vpux23 inceleme (p37→p38): VA p29→p30 (genel cümle somut nedeni kapmaz, "Biçimi değiştir" bilgi kutusu biçim seçiminin üstünde, denetim
  kutusu rolsüz), VC p26→p27 (taslak kutusunda iki düğme dar ekranda eşit genişlik), V p13→p14 (son sürüm yeniden; içerik aynı).
  vpux24 (p38→p39): VA p30→p31 (hata/sınır: koda göre başlık, çare eylemleri — Süren videoya dön, Hesap sayfasına git, İstemi düzenle;
  llm_busy'de Yeniden başlat ikincil; günlük sınır kilidi formun başında + AI Video'ya geç; ekran değişince canlı bölge boşalır, sınır
  kutusu rolsüz), V p14→p15 (e-posta, meşgul, ret, geçersiz istem metinleri başlığı tekrar etmez).
  vpux24 inceleme (p39→p40): VA p31→p32 (meşgulde "Süren videoya dön" kalktı — kilidi tutan iş tarayıcı kaydında olamaz; revize notu
  reddinde birincil Sonuca dön; kilitli Başlat'ın açıklaması yalnız başlık + metin; istem dışı alan hatasına ayrı metin), V p15→p16 (son
  sürüm yeniden; içerik aynı).
  vpux25 (p40→p41): Pro çekirdeği VK p2→p3 (BICIMLER her biçime izinli süre listesi taşır: biçim–süre matrisi, sunucuyla birebir;
  görünür değişiklik yok, form vpux26'da kullanır). Yönetim sayfası (hesap/admin.html) aynı ?v.
  vpux25 inceleme (p41→p42): VK p3→p4 (ölçümde ara sürüm çağrılmış olabilir; içerik aynı, yorum güncellendi).
  vpux26 (p42→p43): VA p32→p33 (biçim ve süre açılır satırlarda: "Biçim · Otomatik ›" radyo kart listesi, Otomatik varsayılan, gruplar,
  biçime uymayan süre aria-disabled + gerekçe, son biçim/süre hatırlanır, bicim_izinsiz insan diliyle), VC p27→p28 (kart listesi, satırlar).
  vpux26 inceleme (p43→p44): VA p33→p34 ("Biçimi değiştir" bilgi kutusu Otomatik'le uyumlu, Otomatik yardımı "sonuçta Ayrıntılar'da",
  bicim_izinsiz cümlesi sadeleşti, pasif süre tık yorumu), VC p28→p29 (izinli süre kartta ad satırının sağında, tabular-nums kalktı).
  vpux28 (p44→p45): VA p34→p35 (bekleme: 9:16 iskeletin yerinde plan kartı — başlık, biçim · sahne · süre, ≤ 6 sahne satırı ✓ ile, "Planı
  değiştir"; tur etkin aşama satırının ekinde; kapatma uyarısı tek satır; Otomatik yardımı plan kartına göre), V p16→p17 ('is' olayı kaldığı
  yerden sürmede de, denetimden geçmeyen projede proje null; sahne mesajları biçime göre), VC p29→p30 (plan kartı sabit yükseklik, ≥861 dikey
  aşama listesi, bitmiş aşama ✓, süre satırı 14 px).
  vpux28 inceleme (p45→p46): VA p35→p36 (sığmayan sahne satırı gizlenir, '+n' onu sayar; meta iki satır; revizede Planı değiştir yok; çubuk
  data-bos), V p17→p18 (EN sahne mesajları doğal dil), VC p30→p31 (≤359 px / em tek sütun aşama listesi, ek tek parça, geniş ekranda durum
  satırına iki satır yer).
  vpux211 (p46→p47): V p18→p19 (yönetmen onarım turu: bekle satırındaki onarim: 1 → 'onarim' adımı, "Plan biçimin kurallarına göre
  düzeltiliyor"), VA p36→p37 (burç ızgarasının yeni denetim kodları insan diliyle).
  vpux211 inceleme (p47→p48): V p19→p20 (onarım bekleme cümleleri: "kurallarına tam uymadı", ikinci cümle söz vermez), VA p37→p38
  (cevap_yok / karakter_eksik cümleleri "bazı seçenekler" diliyle).
  vpux27 (p48→p49): VA p38→p39 (istem alanı: Otomatik'e göre açıklama/etiket, "Dene:" çipleri, yerel niyet süzgeci önerisi + "Sohbet’e geç",
  biçim dışı istekte "AI Video’da aç", sonuç meta satırında biçim, örnekler sunucu kuralına uygun), VC p31→p32 (çip satırı, niyet kutusu),
  VK p4→p5 (Pro çekirdeğinde niyetIpucu yerel süzgeç tablosu; yönetim sayfası aynı ?v).
  vpux27 inceleme (p49→p50): VA p39→p40 (deneme biçiminin Dene çipi o biçimi seçer, kısa çip etiketleri, "Önerimiz" satırı söz vermez,
  AI Video başka ekrandayken istem panoya), VC p32→p33 (geniş ekranda çip yüksekliği kit --ck-h-sm), VK p5→p6 (süzgeçte güçlü/zayıf işaret:
  zayıf işaret biçim dışını ezmez).
  vpux214 (p50→p51): V p20→p21 (kayıt listesi ≤3 iş / 24 sa, iki sekmede iki iş; acilis, liste, sil, sonuc), VA p40→p41 (Projeler girişi,
  açılışta biten iş "Son videon", Yeni Pro video onaysız + Geri al, silinmiş iş yumuşak bilgi), VC p33→p34 (Projeler satırları, durumlar),
  VJ p1 (yeni: Projeler ekranı, arayüzden önce yüklenir).
  vpux214 inceleme (p51→p52): V p21→p22 (tekrar/revize hatası kaynak_is taşır; yalnız not_found silinmiş), VA p41→p42 (silinmiş kaynak
  tekrar/Geliştir'de yumuşak bilgi), VC p34→p35 (Sürüm rozeti hizası, eski sürüm ekranında video adı başlık), VJ p1→p2 (Projeler'den
  çıkınca geç yanıt formu ezmez, hata tek duyuru + duruma göre metin, eski sürümde tek dönüş + "Pro video başlat", EN tekil).
  vpux29 (p52→p53): VA p42→p43 (sonuç düzeni: "Yeni Pro video" başlıkta, Diğer ▾ menüsü — kapak görseli, aynı istemle başka biçim, Projeler,
  iş numarası; ≤860'ta Oynat önizlemede; Ayrıntılar sağ sütunda st-acilir + özet, kısaltılmış iş no + Kopyala, sahne kareleri; görülmeyen
  sahne varsa "Kalite kontrolünden geçti" yazılmaz), VC p35→p36 (sonuç düzeni stilleri), VK p6→p7 (gorulmeyen: temas örneklemesi dışında
  kalan sahne sayısı; yönetim sayfası aynı ?v).
  vpux29 inceleme (p53→p54): VA p43→p44 (aynı istemle başka biçimde Otomatik de seçilemez, varsayılan ilk somut biçim; Diğer paneli yeri
  ölçülerek yukarı/aşağı; İstem 3 satır + Tamamını göster; oynarken Oynat köşede, tuvale tık; kopyalanamazsa kalıcı toast; kapak toast'ta,
  önizleme yoksa pasif + gerekçe, bekleme süre yarışında), VC p36→p37 (bu düzenin stilleri), VK p7→p8 (ölçümde ara sürüm çağrılmış olabilir).
  vpux210 (p54→p55): VA p44→p45 (geri bildirim düğmesiz otomatik kayıt, puan + not birlikte; ayrı "Değiştirmek ister misin?" bölümünde kapalı
  "Notunla yeni sürüm iste", "Notumu kullan"; revize beklemesinde önceki sürümün soluk karesi; sonuçta Sürüm 1 · Sürüm 2 seçici), VC p37→p38.
  vpux210 inceleme (p55→p56): VA p45→p46 (sürüm numarası Projeler rozetiyle aynı kural, ücretsiz tekrar da zincirde; Yeniden dene'de odak
  kaybolmaz; Notumu kullan yazılanı silmez; not geçersizken puan yine kaydedilir; sayfadan çıkarken bekleyen kayıt gider), VC p38→p39
  (dar ekranda sürüm seçici sarılır, üst üste binmez), V p22→p23 (geri kaydı keepalive alabilir), VJ p2→p3 (Aç sürüm numarasını taşır).
  vpux215 (p56→p57): VD p1 (yeni: Pro devam dosyası -devam.js — "Bu videoyla devam et" grubu, Editör'de düzenle, Kütüphane'ye kaydet; arayüzden
  önce yüklenir), VA p46→p47 (grubun yeri puanla revize arasında, Diğer › Kütüphane'ye kaydet, İndir'le ortak hazırlık), VC p39→p40.
  vpux215 inceleme (p57→p58): VD p1→p2 (Kütüphane hatası bağlam başlıklı, dosya sınırında Yeniden dene yok, ağ/genel hata samimi, kutu rolsüz
  + tek duyuru, birak()), VA p47→p48 (G.odak korunur, Kütüphane öğesi temizle()'de bırakılır, 'hazirla' nedeni ve İptal odağı, tek canlı bölge),
  VC p40→p41 (yeniden sürüm).
  vpux212 (p58→p59): V p23→p24 (yedek çizim biçime göre: burç ızgarası/burç, ilk ne gördün, mum; sabit "Sohbet"/"..." yok), VA p48→p49
  (yedek sahneler yarıdan çoksa sonuç meta satırında nötr not), VC p41→p42 (Ayrıntılar etiket sütunu en çok yarı genişlik: uzun yedek
  çizim etiketi değer sütununu ezmez).
  vpux212 inceleme (p59→p60): V p24→p25 (ad eşlemesi tam ad ya da bilinen ek: "Kocaman" Koç, "Yayıncı" Yay değil; aynı burç ikinci kez hücre
  almaz; iki karakter ayrık, balon başın üstünde; mum/ilk ne gördün çizilemezse düşüş; sira yoksa düzene bakılır), VA p49→p50 (not "Çoğu
  sahne yedek çizimle tamamlandı" / "Most scenes use a backup drawing"), VC p42→p43 (yeniden sürüm).
  vpux216 (p60→p61): V p25→p26 (surucu.metin: POST /pro/metin; /pro/is metin_duzen), VD p2→p3 ("Metni düzelt · Ücretsiz": satır içi
  panel / alttan sayfa, önizleme, kaydet + Geri al), VA p50→p51 (kancalar: önizleme anı, "Düzenlendi" meta, kart yeniden kurulur), VC p43→p44.
  vpux216 inceleme (p61→p62): VD p3→p4 (kayıt sürerken alanlar salt okunur, kart gönderilenle kurulur, eski Geri al toast'u kapanır, aynı yazı
  yardımı), VA p51→p52 (geniş ekranda önizleme göz önüne gelir), VC p44→p45 (rengsiz kipte hatalı alan), V p26→p27 (içerik aynı).
  vpux217 (p62→p63): VS p1 (yeni: Pro ses dosyası -ses.js — "Ses: Yok · Müzik" segmenti, biçime göre sabit tarz/tempo müzik uyarlayıcısı,
  AAC ses izi; arayüzden önce yüklenir), VA p52→p53 (önizlemenin altında ses segmenti, Oynat'ta müzik, müzikli MP4 / WebM, Diğer › Kare (1:1)
  ve Yatay (16:9) indir · kenarlıklı), VC p45→p46 (sol sütun, segment, oran öğeleri).
  vpux217 inceleme (p63→p64): VA p53→p54 (AAC önceden öğrenilir, kesin değilse İndir jesti ses bağlamını kurar; ses değişince kart açıklaması
  korunur, gönderim sürerken ses değişmez; önizleme yoksa ses satırı gizli; ses notu cümlenin başında), VC p46→p47 (.avp-ses[hidden]), VS p1→p2.
  vpux219 (p64→p65): V p27→p28 (surucu.markaSesi: GET /app/voice özeti; baslat marka_sesi), VA p54→p55 (formda "Ayrıntılar · Marka sesi
  açık ›" satırı, denetimde yasak kelime cümlesi), VC p47→p48 (satır yerleşimi).
  vpux219 inceleme (p65→p66): V p28→p29 (ara sürüm yenilemesi), VA p55→p56 (Düzenle öncesi istem taslağı sekme deposunda, yeniden çizimde
  odak korunur, yalnız yasak kelimede başlık marka sesi + Forma dön), VC p48→p49 (Düzenle bağlantısı alt satırda meta ile hizalı).
  vpux31a (p66→p67): yeni hazır biçim "Konu odaklı" (konu). VK p8→p9 (BICIMLER'e konu), V p29→p30 (MESAJ_BICIM.konu, yedekKod madde),
  VD p4→p5 (düzen adı Madde), VS p2→p3 (TARZ.konu), VA p56→p57 (konu hazırların başında, Otomatik örneği konu, denetim kodları).
  vpux31a inceleme (p67→p68): VA p57→p58 (6 çip 1280'de tek satıra sığar: Kargo / İlk bakış; dnt_oyun "açılış"); son commit'te V p31,
  VK p10, VD p6, VS p4 de bir kez daha arttı (ölçümde ara sürüm çağrılmış olabilir).
  vpux34 (p68→p69; vpux31a'nın üstüne): V p31→p32 (yönetmendeki iş beklenir, devam(is_id) işi ilk okuma sürdüğünü doğrularsa kaydeder —
  arızalı iş kayda yazılmaz —, projesiz zaman arızasında hak satırı yok, liste tur_max), VJ p3→p6 (süren işler: rozet, Aç → devam, Sil yalnız
  bitti/taslak/tur), VA p58→p59 (kapatma uyarısı Projeler'i söyler, Projeler devam kancası). Dalın ara sürümleri (p67/p68, V p30/p31, VJ p4/p5,
  VA p57/p58) yayınlanmadı.
  vpux35a (p69→p71): V p32→p34 (yönetmen kuyrukta: gövdede arka: 1; kuyrukta yanıtında /pro/is yoklaması 3 sn / gizliyken 15 sn; kuyrukta
  LLM hatası NDJSON yolundaki hata ekranıyla, durum().kuyruk), VA p59→p60 (kuyruktaki planın iptal onayı "Beklemeyi bırak"). Dalın ara
  sürümleri (p70, V p33) yayınlanmadı.
  vpux32d (p71→p72): VA p60→p61 (sonuç Ayrıntılar'ında "Kaynaklar", "Yapay zekâ verisidir" notu, kaynaksız rakam taslağı insan diliyle),
  VC p49→p50 (kaynak listesi ve not onayı); V aynı.
  vpux32d inceleme (p72→p74): VA p61→p63 (kaynak sayı okuma sunucuyla eş: yıl/saat/oran; çalarken not durumu "görünecek"; rakam metinleri),
  VC p50→p52 (son sürüm artışı); V aynı.
  vpux33 (p74→p75): VK p10→p11 (yerel süzgeç konuyu tanır, oyun işaretleri sunucu bekçisiyle birebir, biçim dışı dar; yönetim sayfası aynı
  ?v), V p34→p35 (yorum(proje): kanca + kitle + açı; yedek kodda konu × madde dalı), VA p63→p64 (iki B2B Dene çipi önce, öneri kuralları,
  plan kartında Kanca + Kitle · Açı, Ayrıntılar'da Kanca), VD p6→p7 (Metni düzelt'te "Madde n"), VC p52→p53 (kart yüksekliği, yorum satırı).
  vpux35b (p76→p78; ara sürüm p77 ölçümde çağrılmış olabilir): V p36→p38 (sahneler kuyrukta: /pro/is arka → yoklama + "Sahne n/m", 150 sn
  durgunlukta tarayıcı yolu, sunucu hâlâ yazıyorsa yoklamaya dönüş; arka_sahne: 1; 'arka' olayı), VA p65→p67 (kapatma uyarısı kuyruktayken
  "Sekmeyi kapatabilirsin…", sahneler kuyruktayken İptal onayı ve "Planı değiştir" metni).
  vpux36 (p78→p79): V p38→p39 (eleştiri kuyrukta: /pro/sayfa arka=1; kuyrukta yanıtında /pro/is { tur } yoklaması, sonuç elestiri.sonuc'tan;
  90 sn açık adımsız durgunlukta bugünkü yol). İnceleme (p79→p80; ara sürüm p79 ölçümde çağrılmış olabilir): V p39→p40 (yoklamada art arda
  2 geçici /pro/is hatası yutulur, 3.'sü gösterilir).
  vpux37 (p80→p81): dönüşte hazır. Arayüz 'avp-izlenebilir' olayını sahneler sunucuda bitip video izlenebilir olunca (sahne → tur anı,
  sunucunun gorulmedi'yi yazdığı an) bir kez gönderir: sekme arka plandaysa başlığa "Hazır · " (avp-hazir ile aynı işaret), Viral Pro
  paneli görünmüyorsa (kişi AI Video sekmesinde) kit eylemli toast "Viral Pro videon izlenmeye hazır. · Aç": Aç Viral Pro sekmesine
  geçer (geçmişe yazılır) ve odağı sonuç kartının başlığına verir; kişi sekmeye kendisi geçerse toast kapanır. "Kalite kontrolünden
  geçti" denmez (dürüstlük kuralı: turlar sürüyor). V p40→p41 (sürücü 'ara' olayı, durdur()), VA p67→p68 (izlenebilir sonuç kartı),
  VJ p6→p7 (Projeler rozeti "İzlenebilir · kalite turları n/m"), VC p54→p55 (üst satır). İnceleme (p81→p82; ara sürümler ölçümde
  çağrılmış olabilir): V p41→p42 (önizleme o ana kadarki en iyi tur), VA p68→p69 (sınıfsız öğede odak dönüşü, duran turda neden + kod,
  Ayrıntılar'da tek sayım, Projeler'den açılan kartta "‹ Projeler", son hâl notu), VJ p7→p8 (rozet "İzlenebilir · kalite turu 2/3 bekliyor"),
  VC p55→p56 (durma satırı, kesik halka).
  vpux39 (p82→p84): VA p69→p71 (sunucunun yeni kalite kodları denetim taslağında insan diliyle; yalnız metne takılan planda "Forma dön").
  vpux40 (p84→p86; Berkay 26.12 "sağ taraf bomboş"; inceleme sonrası bir kez daha artırıldı): VC p56→p58 (geniş ekranda gövde ana alanı doldurur: form iki sütun, sonuç üç bölge,
  bekleme ekranında geniş plan kartı). Sekme paneli odak halkası: panel (tabindex=0) yalnız Tab / Shift+Tab ile gelinince APG halkasını
  gösterir; panelin boş yerine tıklanınca ya da programla odak verilince data-odak-sessiz (aivideo.css) — ardından ok/boşluk tuşuyla
  kaydırınca Chrome'un açtığı büyük mavi çerçeve çıkmaz.
  vpux42 (p86→p87; sunucu vpux41 anlatı yapıları): VA p71→p72 (yeni denetim kodları insan diliyle, baslik_vaat metin kalitesi, plan kartı ve
  Ayrıntılar'da yapı adı, "07:30 · …" satırları, Konu odaklı yardımı yapıya göre, yapı önerisi), V p42→p43 (yedek kodda konu × an dalı, an
  yapılarında aşama cümlesi), VK p12→p13 (yapiIpucu, sunucu yapiIsaret paritesi; yönetim sayfası aynı ?v), VD p8→p9 (Metni düzelt'te
  "An n" ve "Saat ya da etiket").
  vpux42 inceleme (p87→p88): VA p72→p73 (an yapısında sohbet işareti Otomatik'te Konu odaklı önerir — sunucu otoYapiDaralt paritesi;
  yalnız yapı kodlarında "Forma dön" + anlatım ipucu; POV adı "Karakterin gözünden"), VK p13→p14 (otoYapiKonu; AN_YAPI → DARALT_YAPI),
  V p43→p44 (an yedek çiziminde alt yazı başlığın son satırının altından), VD p9→p10 (yeniden sürüm).
  vpux43 (p88→p89; kp1?v=3 anlatı primitifleri): VK p14→p15 (KAYNAK kp1?v=3), V p44→p45 (yedek sayaç sahnesi gerçek sayıyı sayar, sayı yoksa
  sayaç yok), VD p10→p11 (Metni düzelt'te saat/etiket en çok 24 karakter + hap cümlesi; önizleme saat, ışık, duraklar ve sayaç sayısı
  sunucuyla aynı).
  vpux43 inceleme (p89→p90; yayından önce son sürüm): V p45→p46 (yedek sayaç % işaretini bütün sahne metinlerinden okur), VD p11→p12
  (önizleme AM/PM saat, kısa durak, durak sırası, yıl sayılmaz; saat/etiket cümlesi iç terimsiz), VK p15→p16 (yeniden sürüm).
  vpux44 (p90→p91; sunucunun kalite kapısı, Opus'tan önce sahne yeniden yazımı): VK p16→p17 (temasSayfasi sahne başı kp1 ölçümü), V p46→p47 (kuralOlc sahne
  sayaçları, /pro/imza onar: 1 + yeniden_ciz ile aynı turun yeniden çizimi, 'onar' adımı), VA p73→p74 ('onar' = İnceleme aşaması).
  vpux44 inceleme (p91→p92): V p47→p48 (yeniden çizim 'yeniciz' adımı, imza onar: 2, kapı sürerken 409 suruyor → bekle + yeniden sor, kaynaktan
  bağımsız 'onar' cümlesi), VA p74→p75 ('yeniciz' = İnceleme aşaması; liste geri gitmez), VK p17→p18 (yeniden sürüm).
  vpux45 (p92→p93; kp1?v=4 zaman çizgisi saat yuvası + ölçüm ekleri): VK p18→p19 (KAYNAK kp1?v=4, temasSayfasi kd/uc/ck toplar), V p48→p49
  (kuralOlc kd/uc/ck geçirir; sunucu kapısı kontrast, saat/zaman çizgisi çakışması, kapanışta küçük CTA ile sahneyi yeniden yazdırır).
  vpux45 inceleme (p93→p94): VK p19→p20 (kd yalnız sahnenin orta bölümündeki karelerde: giriş/çıkış animasyonu ihlal sayılmaz), V p49→p50
  (kod aynı, yeniden sürüm). Arayüz değişmedi.
  terim1 (p94→p95): V p50→p51 (email_unverified metni "Ayarlar sayfasından" / "from Settings"), VA p75→p76 (çare bağlantısı "Ayarlar sayfasına git" /
  "Go to Settings"; hedef aynı /hesap/ayarlar).
  terim1 inceleme (p95→p96): V p51→p52, VA p76→p77 (kod aynı, yeniden sürüm).
  hata2 (p98→p99): VJ p8→p9 (Projeler: çıkıp dönünce Geri al ve silme hatası satırı yeni listeye getirir).
  hata2 inceleme (p99→p100): VJ p9→p10 (kod aynı, yeniden sürüm).
  hata4 (p100→p101): VJ p10→p11 (Projeler: silme hatasında satır yerine döner, yüklü sayfalar, kaydırma ve odak korunur).
  hata4 inceleme (p101→p102): VJ p11→p12 (kod aynı, yeniden sürüm).
  dalga1d (p102→p104): V p52→p54, VA p77→p79, VJ p12→p14, VD p12→p14 (yalnız metin: "Tekrar dene" → "Yeniden dene"; EN aynı).
  video3 F1 (p104→p105): VA p79→p80 (örnek çipleri müşteri işine göre, oyun biçimleri sonda ayrı grupta).
  video3 F2 (p106→p107): VK p20→p21 (sahne kabuğu kp1?v=5), V p54→p55 (sürücü kabuk sürümünü /pro/yonet'e bildirir).
  video3 F3 (p107→p108): VK p21→p22, V p55→p56, VA p81→p82 (beklenti/gerçek yapısı: işaret, çip, metinler, ilerleme cümlesi).
  video3 kp6 (p108→p109): VK p22→p23 (sahne kabuğu kp1?v=6).
  video3f9 (p109→p110): VA p82→p83 (önizlemenin ilk karesi gelmezse yeniden denenir, olmazsa hata yazılır). */
(function (w, d) {
  'use strict';
  var V = 'p56', VC = 'p59', VA = 'p83', VK = 'p23', VJ = 'p14', VD = 'p14', VS = 'p4', yuklendi = false, soruldu = false, gordu = false, hak = null;   // VK: Pro çekirdeği (yönetim sayfasıyla aynı ?v; vpux27 inceleme p6); gordu: quota yanıtı sarmadan geçti
  var ON = '/assets/aivideo-' + 'pro';
  function meta(n) { var m = d.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') || '' : ''; }
  function jeton() {
    var ds = [];
    try { ds.push(w.sessionStorage); } catch (e) { /* yok */ }
    try { ds.push(w.localStorage); } catch (e) { /* yok */ }
    for (var i = 0; i < ds.length; i++) {
      var v = null;
      try { v = ds[i] && ds[i].getItem('smc-oturum'); } catch (e) { v = null; }
      if (!v) continue;
      var t = v;
      if (v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (e) { t = null; } }
      if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) return t;
    }
    return null;
  }
  function gecerli(p) { return !!p && typeof p === 'object' && Array.isArray(p.bicim) && p.bicim.length > 0; }
  function yukle(p) {
    if (yuklendi || !gecerli(p) || !d.getElementById('avp-panel')) return;
    yuklendi = true;
    try { w.SmcAvProBilgi = Object.freeze(JSON.parse(JSON.stringify(p))); } catch (e) { return; }
    var l = d.createElement('link');
    l.rel = 'stylesheet'; l.href = ON + '.css?v=' + VC;   // VC: stil kendi ?v'siyle (YOL §16 p11), sürücü V ile
    d.head.appendChild(l);
    [ON + '.js?v=' + VK, ON + '-surucu.js?v=' + V, ON + '-projeler.js?v=' + VJ, ON + '-devam.js?v=' + VD, ON + '-ses.js?v=' + VS, ON + '-arayuz.js?v=' + VA].forEach(function (s) {   // VJ: Projeler (vpux214); VD: devam grubu (vpux215); VS: ses (vpux217)
      var e = d.createElement('script');   // lint-izin: yalnız yerel /assets src, CSP script-src 'self' içinde
      e.src = s; e.async = false; e.onerror = function () { hata('vp_betik'); };
      d.body.appendChild(e);
    });
  }
  /* ---- E2 sekme geçişi (ai-video sayfası; vm testinde DOM/konum yoksa sessizce atlanır) ---- */
  var SEKME = 'viral-pro', EN = false;
  try { EN = (d.documentElement.getAttribute('lang') || '').slice(0, 2) === 'en'; } catch (e) { EN = false; }
  function konum() { try { return w.location || null; } catch (e) { return null; } }
  function istendi() { var l = konum(); return !!l && /[?&](sekme|tab)=viral-pro(&|$)/.test(l.search || ''); }
  function sekmeler() { return typeof d.querySelectorAll === 'function' ? [].slice.call(d.querySelectorAll('.av-serit [role="tab"][data-av-sekme]')) : []; }
  function seritEl() { return typeof d.querySelector === 'function' ? d.querySelector('.av-serit') : null; }
  function kokRol() {   // iki içerik de yalnız şerit görünürken sekme paneli (kit ilk bağlamada tabindex=0 koyar; şerit gizliyse geri alınır)
    var n = seritEl();
    if (!n) return;
    var gor = n.hidden === false && !(typeof n.hasAttribute === 'function' && n.hasAttribute('data-vp-on'));   // AX19: iskelet şerit (inert) sekme sayılmaz
    [['aivideo-kok', 'avs-ai-video'], ['avp-panel', 'avs-viral-pro']].forEach(function (x) {
      var e = d.getElementById(x[0]), vp = x[0] === 'avp-panel';
      if (!e || typeof e.setAttribute !== 'function') return;
      if (gor) { e.setAttribute('role', 'tabpanel'); e.setAttribute('aria-labelledby', x[1]); e.setAttribute('tabindex', '0'); if (vp) e.removeAttribute('aria-label'); }
      else { e.removeAttribute('role'); e.removeAttribute('aria-labelledby'); e.removeAttribute('tabindex'); if (vp) e.setAttribute('aria-label', 'Viral Pro'); }   // sahipsiz panel ve fazladan Tab durağı yok
    });
  }
  function serit(acik) { var n = seritEl(); if (n) n.hidden = !acik; kokRol(); }
  /* vpux40: iki sekme paneli (#aivideo-kok, #avp-panel) tabindex=0 taşır; boş yerine fareyle/dokunarak tıklanınca odak panele geçer ve
     ardından bir tuş (ok, boşluk) Chrome'da :focus-visible açıp bütün paneli büyük halkayla çeviriyordu. Odak panele Tab'la gelmediyse
     panel data-odak-sessiz alır (halka aivideo.css'te gizli); Tab / Shift+Tab ile gelince öznitelik yok, halka görünür (APG tabpanel). */
  var tabSon = false;
  function panelMi(t) { return !!t && typeof t.setAttribute === 'function' && (t.id === 'avp-panel' || t.id === 'aivideo-kok'); }
  function odakGeldi(e) {
    var t = e && e.target;
    if (!panelMi(t)) return;
    if (tabSon) t.removeAttribute('data-odak-sessiz'); else t.setAttribute('data-odak-sessiz', '');
  }
  function odakGitti(e) { var t = e && e.target; if (panelMi(t)) t.removeAttribute('data-odak-sessiz'); }
  function duyur(t) { var du = d.getElementById('durum'); if (du) du.textContent = t; }
  function adres(vp, it) {   // it: kullanıcı tıklaması geçmişe yeni kayıt yazar (Geri önceki sekmeye döner); diğerleri yerinde düzeltir
    var l = konum();
    if (!l || !w.history || typeof w.history.replaceState !== 'function') return;
    var q = String(l.search || '').replace(/^\?/, '').split('&').filter(function (x) { return x && !/^(sekme|tab)(=|$)/.test(x); });
    if (vp) q.push((EN ? 'tab=' : 'sekme=') + SEKME);
    var u = l.pathname + (q.length ? '?' + q.join('&') : '') + (l.hash || '');
    try {
      if (it && typeof w.history.pushState === 'function') w.history.pushState({ avSekme: vp ? SEKME : 'ai-video' }, '', u);
      else w.history.replaceState(w.history.state, '', u);
    } catch (e) { /* sessiz */ }
  }
  var BASLIK = typeof d.title === 'string' ? d.title : '';
  /* AX7 C05-3: arka planda biten Pro video sekme başlığında "Hazır · "; hazirOnce = işaretten önceki başlık (işaret yoksa null) */
  var HAZIR = EN ? 'Ready · ' : 'Hazır · ', hazirOnce = null;
  function hazirKaldir() {
    if (hazirOnce === null) return;
    if (d.title === HAZIR + hazirOnce) d.title = hazirOnce;
    hazirOnce = null;
  }
  function hazirIsaret() {
    if (hazirOnce !== null || d.visibilityState !== 'hidden' || typeof d.title !== 'string') return;
    hazirOnce = d.title;
    d.title = HAZIR + hazirOnce;
  }
  /* vpux37: video izlenebilir (sahneler sunucuda bitti). Toast yalnız Viral Pro görünmüyorken; eylemli kit toast'u kendiliğinden kapanmaz.
     Aç: sekmeye geçiş + odak sonuç başlığında (kit toast kapanırken odağı odakGeri'ye verir: eylemde güncellenir) */
  var izToast = null;
  var IZ = EN ? { metin: 'Your Viral Pro video is ready to watch.', eylem: 'Open' } : { metin: 'Viral Pro videon izlenmeye hazır.', eylem: 'Aç' };
  function izKapat() { var t = izToast; izToast = null; if (t && typeof t.kapat === 'function') { try { t.kapat(); } catch (e) { /* kapalı */ } } }
  function izlenebilir() {
    hazirIsaret();
    if (vpEtkin() || hak === false) return;
    var ck = w.ck;
    if (!ck || typeof ck.toast !== 'function') return;
    izKapat();
    var o = { metin: IZ.metin, eylem: IZ.eylem };
    o.eylemFn = function () {
      izToast = null;
      if (!vpEtkin()) sec(SEKME, 'it');
      var h = typeof d.querySelector === 'function' ? d.querySelector('#avp-panel .avp-sonuc-ad') : null;
      if (h) { o.odakGeri = h; try { h.focus(); } catch (e) { /* yok */ } }
    };
    izToast = ck.toast(o);
  }
  function yukleniyor(p) { var f = p && p.firstChild; return !!f && !f.nextSibling && typeof f.getAttribute === 'function' && f.getAttribute('data-vp-yukle') !== null; }
  var zaman = 0, gecikti = false, simdi = 'ai-video', ipucu = false;   // zaman: bekleme süresi; gecikti: sekme gizliyken süre doldu/betik düştü
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  /* §15 C02-3 (O16): hak yanıtı gelmeden Viral Pro beklenirken üst çipte "Hak: belli değil" yerine iskelet; yazı gizli, ad aria-label'da */
  function cip(on) {
    var b = d.getElementById('hak'), y = d.getElementById('hak-yazi');
    if (!b || !y || typeof b.setAttribute !== 'function') return;
    if (on && b.getAttribute('aria-busy') === 'true' && !(typeof b.querySelector === 'function' && b.querySelector('.avp-cip-isk'))) return;   // AX17: hak-cip.js yükleme iskeleti zaten çizili (ikinci çubuk yok)
    var s = typeof b.querySelector === 'function' ? b.querySelector('.avp-cip-isk') : null;
    if (on) {
      if (!s) { s = el('span', 'ck-iskelet avp-cip-isk'); s.setAttribute('aria-hidden', 'true'); b.appendChild(s); }
      y.hidden = true; b.setAttribute('aria-busy', 'true'); b.setAttribute('aria-label', EN ? 'Loading your credits' : 'Hak bilgin yükleniyor');
    } else if (s) {
      if (s.parentNode) s.parentNode.removeChild(s);
      y.hidden = false; b.removeAttribute('aria-busy'); b.removeAttribute('aria-label');
    }
  }
  var HATA = { vp_zaman: ['Yükleme beklenenden uzun sürdü. Bağlantını kontrol edip yeniden dene.', 'Loading took longer than expected. Check your connection and try again.'],
    vp_betik: ['Bağlantını kontrol edip yeniden dene.', 'Check your connection and try again.'],
    vp_hak: ['Hesap bilgin alınamadı. Bağlantını kontrol edip yeniden dene.', 'We couldn’t load your account details. Check your connection and try again.'] };
  var KOD = { vp_zaman: 'VP-ZMN', vp_betik: 'VP-BTK', vp_hak: 'VP-HAK' };   // AX11 O16: görünen kod (pro-arayüz KOD eşleminin kapı kısmı)
  function ikonKutu() {   // kit i-uyari simgesi ikon dairesinde (pro-arayüz durum('hata') ile aynı); süs, aria-hidden
    if (typeof d.createElementNS !== 'function') return null;
    var NS = 'http://www.w3.org/2000/svg', k = el('span', 'ck-durum__ikon'), s = d.createElementNS(NS, 'svg');
    k.setAttribute('aria-hidden', 'true');
    s.setAttribute('class', 'ck-ikon avp-ikon'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    ['M12 4l9 16H3z', 'M12 10v4M12 17v.5'].forEach(function (x) { var p = d.createElementNS(NS, 'path'); p.setAttribute('d', x); s.appendChild(p); });
    k.appendChild(s);
    return k;
  }
  function donus() {   // hata bloğundan AI Video'ya: odak görünür sekmeye, şerit gizliyse (derin bağlantı, hak bilinmiyor) sayfa başlığına
    sec('ai-video', 'it');
    var n = seritEl(), h = d.getElementById('h-aivideo');
    if (n && n.hidden === false) sekmeler().forEach(function (a) { if (a.getAttribute('data-av-sekme') === 'ai-video' && typeof a.focus === 'function') a.focus(); });
    else if (h && typeof h.focus === 'function') h.focus();
  }
  /* Pro betikleri ya da hak yanıtı gelmedi: bekleme yerine hata bloğu (yalnız Viral Pro sekmesi açık ve hâlâ yükleniyorsa).
     Pro arayüzünün durum('hata') kopyası: rol yalnız başlık + metin sarmalında, kod satırı ve düğmeler duyuruya girmez */
  function hata(kod) {
    var panel = d.getElementById('avp-panel');
    kod = HATA[kod] ? kod : 'vp_betik';
    if (!panel || !yukleniyor(panel) || typeof d.createElement !== 'function') return;
    if (panel.hidden !== false) { gecikti = kod; return; }   // sekme gizli: Viral Pro yeniden açılınca gösterilir
    gecikti = false;
    cip(false);
    panel.textContent = '';
    panel.removeAttribute('aria-busy');
    var k = el('div', 'ck-durum ck-durum--hata avp-durum-kutu'), ic = el('div', 'avp-durum-ic'), ey = el('div', 'ck-durum__eylem');
    k.setAttribute('data-kod', kod); ic.setAttribute('role', 'alert');
    ic.appendChild(el('h2', 'ck-durum__baslik', EN ? 'Viral Pro couldn’t load' : 'Viral Pro açılamadı'));
    ic.appendChild(el('p', 'ck-durum__metin', HATA[kod][EN ? 1 : 0]));
    [[EN ? 'Try again' : 'Yeniden dene', 'btn btn-ana', function () { try { w.location.reload(); } catch (e) { /* sessiz */ } }],
      [EN ? 'Back to AI Video' : 'AI Video’ya dön', 'btn btn-cizgi', donus]].forEach(function (x, i) {
      var b = el('button', x[1], x[0]);
      b.type = 'button';
      if (!i) b.setAttribute('data-birincil', '');
      if (typeof b.addEventListener === 'function') b.addEventListener('click', x[2]);
      ey.appendChild(b);
    });
    var ik = ikonKutu();
    if (ik) k.appendChild(ik);
    k.appendChild(ic); k.appendChild(ey); k.appendChild(el('p', 'ck-durum__kod', (EN ? 'Code: ' : 'Kod: ') + KOD[kod])); panel.appendChild(k);
  }
  /* §15 C02-1/2 (O2): tek metin + Pro formunun biçiminde iskelet (aivideo.css .av-iskelet ölçüleri); kur() paneli temizler.
     Metin #durum'dan bir kez duyurulur: aria-busy panelin içinde yeni kurulan role=status çoğu ekran okuyucuda okunmaz.
     AX17 (C02-1): şeridin hemen ardına (panelin dışına: panel kaymaz) şerit yüksekliğinde etiketsiz şerit yeri: iki ck-iskelet sekme + alt
     çizgi (aivideo.css .av-isk-serit / .av-isk-sekme); yalnız şerit gizliyken ve bu bekleme görünürken görünür (:has), dus()/kur() beklemeyi kaldırınca kendiliğinden
     gizlenir: Pro'su olmayan hesapta kalıcı boşluk yok. AI Video iskeleti aynı satırı kurmuşsa ikincisi eklenmez */
  function bekleme(panel) {
    var m = EN ? 'Loading Viral Pro…' : 'Viral Pro yükleniyor…', k = el('div', 'avp-yukle av-iskelet'), p = el('p', 'ipucu avp-yukle-metin', m), sk = el('div', 'av-bas-sol'), sr = seritEl();
    k.setAttribute('data-vp-yukle', ''); sk.setAttribute('aria-hidden', 'true');
    if (sr && sr.parentNode && typeof sr.parentNode.insertBefore === 'function' && !d.querySelector('.av-isk-serit')) {
      var yer = el('div', 'av-isk-serit'); yer.setAttribute('aria-hidden', 'true'); [0, 1].forEach(function () { yer.appendChild(el('span', 'ck-iskelet av-isk-sekme')); }); sr.parentNode.insertBefore(yer, sr.nextSibling || null);
    }
    ['metin ck-iskelet--w60', 'metin av-isk-alan', 'satir ck-iskelet--w80', 'satir ck-iskelet--w40', 'satir av-isk-dugme'].forEach(function (x) { sk.appendChild(el('div', 'ck-iskelet ck-iskelet--' + x)); });
    k.appendChild(p); k.appendChild(sk); panel.appendChild(k);
    panel.setAttribute('aria-busy', 'true');
    duyur(m);
  }
  /* §15 C01: Viral Pro istenip hak yoksa AI Video formunun üstünde görünür bilgi (bilgi tonu, Kapat ile kalkar; fiyat/plan yok).
     AI Video da kapalıysa (yanıtta aivideo !== true) yalnız ilk cümle: altındaki "yakında" kartıyla çelişen yönlendirme yazılmaz */
  var BILGI = ['Viral Pro bu hesapta açık değil, bu yüzden AI Video’yu açtık. Konunu yazıp buradan video oluşturabilirsin.',
    'Viral Pro isn’t available on this account, so we opened AI Video instead. Write your topic and create your video here.'],
    BILGI_KISA = ['Viral Pro bu hesapta açık değil.', 'Viral Pro isn’t available on this account.'];
  function bilgiKaldir() { var b = d.getElementById('avp-bilgi'); if (b && b.parentNode && typeof b.parentNode.removeChild === 'function') b.parentNode.removeChild(b); }
  function bilgi(avAcik) {
    var kok = d.getElementById('aivideo-kok'), ana = kok && kok.parentNode, m = (avAcik ? BILGI : BILGI_KISA)[EN ? 1 : 0], BR = w.SmcAvBrif;
    if (d.getElementById('avp-bilgi')) return;
    duyur(m);   // görünür satır ekran okuyucuya da bir kez (kutuya rol yok: çift okuma olmaz)
    if (!ana || typeof ana.insertBefore !== 'function') return;
    var k = el('div'), kapat = function () { bilgiKaldir(); var h = d.getElementById('h-aivideo'); if (h && typeof h.focus === 'function') h.focus(); };
    if (BR && typeof BR.durum === 'function') BR.durum(k, { EN: EN, tur: 'bilgi', metin: m, eylem: { yazi: EN ? 'Dismiss' : 'Kapat', fn: kapat } });
    else {   // brif yüklenmediyse aynı yapı
      var g = el('div', 'ck-uyari__govde'), ey = el('div', 'ck-uyari__eylem'), b = el('button', 'btn btn-cizgi btn-kucuk', EN ? 'Dismiss' : 'Kapat');
      k.className = 'ck-uyari av-durum'; b.type = 'button';
      if (typeof b.addEventListener === 'function') b.addEventListener('click', kapat);
      g.appendChild(el('p', 'ck-uyari__metin', m)); ey.appendChild(b); g.appendChild(ey); k.appendChild(g);
    }
    k.id = 'avp-bilgi'; k.className += ' avp-bilgi';
    ana.insertBefore(k, kok);
  }
  function bekle() {
    if (zaman) return;
    zaman = setTimeout(function () { zaman = 0; hata('vp_zaman'); }, 15000);
    if (zaman && typeof zaman.unref === 'function') zaman.unref();
  }
  function sec(ad, url, duyuru) {
    var kok = d.getElementById('aivideo-kok'), panel = d.getElementById('avp-panel'), vp = ad === SEKME;
    if (!kok || !panel) return;
    simdi = vp ? SEKME : 'ai-video';
    hazirOnce = null;   // başlık yeniden yazılıyor: eski "Hazır" işareti geri alınmaz
    if (vp) izKapat();   // vpux37: Viral Pro açıldı, "izlenmeye hazır" toast'u işini gördü
    if (BASLIK) d.title = vp ? 'Viral Pro · ' + BASLIK : BASLIK;
    kok.hidden = vp;
    panel.hidden = !vp;
    var ana = d.getElementById('icerik');
    if (ana && typeof ana.setAttribute === 'function') { if (vp) ana.setAttribute('data-av-sekme', SEKME); else ana.removeAttribute('data-av-sekme'); }
    sekmeler().forEach(function (a) {
      var bu = a.getAttribute('data-av-sekme') === simdi;
      a.setAttribute('aria-selected', bu ? 'true' : 'false');
      a.tabIndex = bu ? 0 : -1;
    });
    if (vp && (hak !== null || ipucu)) serit(true);   // derin bağlantı beklemesinde (hak bilinmiyor, ipucu yok) şerit açılmaz
    if (vp) bilgiKaldir();
    if (vp && !panel.firstChild && typeof d.createElement === 'function') bekleme(panel);   // Pro betikleri gelene dek (kur() temizler)
    if (vp && yukleniyor(panel)) { if (gecikti) hata(gecikti); else bekle(); }   // her açılışta: süre yeniden kurulur ya da hata hemen gelir
    cip(vp && yukleniyor(panel) && !gordu);
    if (url) adres(vp, url === 'it');
    if (duyuru) duyur(duyuru);
    if (w.SmcAvSekme && typeof w.SmcAvSekme.yenile === 'function') w.SmcAvSekme.yenile();
  }
  function vpEtkin() { var a = d.getElementById('avp-panel'); return !!a && a.hidden === false; }
  function dus(avAcik) {   // hak yok: şerit gizli (tek sekmelik şerit yok), parametre silinir, AI Video sekmesine düşülür + görünür bilgi
    hak = false;
    var panel = d.getElementById('avp-panel');
    if (zaman) { if (typeof clearTimeout === 'function') clearTimeout(zaman); zaman = 0; }
    if (panel && yukleniyor(panel)) { panel.textContent = ''; panel.removeAttribute('aria-busy'); }   // Pro hiç gelmeyecek: bekleme kalmaz
    if (istendi() || vpEtkin()) { sec('ai-video', true); bilgi(avAcik); }
    serit(false);
  }
  function yanit(r) {
    cip(false);
    if (!r || typeof r !== 'object') { if (hak === null && vpEtkin()) hata('vp_hak'); return; }   // quota düştü: Viral Pro beklemesi asılı kalmaz
    gordu = true;
    if (r.aivideo_pro && gecerli(r.aivideo_pro)) {
      hak = true;
      yukle(r.aivideo_pro);
      serit(true);
      if (istendi() && !vpEtkin()) sec(SEKME, false);
    } else dus(r.aivideo === true);
  }
  if (typeof d.addEventListener === 'function') {
    d.addEventListener('click', function (e) {
      var a = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('.av-serit [role="tab"][data-av-sekme]') : null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var ad = a.getAttribute('data-av-sekme');
      if (ad !== SEKME && ad !== 'ai-video') return;
      if (!d.getElementById('aivideo-kok') || !d.getElementById('avp-panel') || (ad === SEKME && hak === false)) return;
      e.preventDefault();
      if (ad !== simdi) sec(ad, 'it');   // kit bağlıysa ck-sekme olayı geçişi zaten yaptı (simdi güncel)
    });
    d.addEventListener('ck-sekme', function (e) {   // kit seçimi (tıklama, ← → Home End): geçiş + adres + başlık
      var t = e && e.detail && e.detail.sekme;
      if (!t || typeof t.closest !== 'function' || !t.closest('.av-serit')) return;
      var ad = t.getAttribute('data-av-sekme');
      if (ad !== SEKME && ad !== 'ai-video') return;
      if (ad === SEKME && hak === false) { sec('ai-video', false); return; }
      if (ad !== simdi) sec(ad, 'it');
    });
    /* vpux40: odak panele Tab'la mı geldi. İnceleme 6: değiştirici tuş (Cmd+Tab ile uygulama değiştirip dönme, Shift basılı tutma) bayrağı
       düşürmez: Tab'la gelen klavye kullanıcısı dönüşte halkayı kaybetmez */
    d.addEventListener('keydown', function (e) { var k = e && e.key; if (!/^(Meta|Control|Alt|Shift|AltGraph|CapsLock|OS)$/.test(String(k))) tabSon = k === 'Tab'; }, true);
    d.addEventListener('pointerdown', function () { tabSon = false; }, true);
    d.addEventListener('mousedown', function () { tabSon = false; }, true);
    d.addEventListener('focusin', odakGeldi);
    d.addEventListener('focusout', odakGitti);
    d.addEventListener('DOMContentLoaded', kokRol);   // kit bağlamasından sonra (kit dinleyicisi önce kuruldu)
    d.addEventListener('smc:viralpro', kokRol);   // AX19: hak-cip iskeleti kaldırınca (hata yanıtı dahil) kök rolü şeride uyar
    d.addEventListener('avp-hazir', hazirIsaret);
    d.addEventListener('avp-izlenebilir', izlenebilir);   // vpux37
    d.addEventListener('visibilitychange', function () { if (d.visibilityState !== 'hidden') hazirKaldir(); });
  }
  if (typeof w.addEventListener === 'function') {   // Geri/İleri: adres hangi sekmeyi söylüyorsa o (hak yoksa AI Video); yeni kayıt yazılmaz
    w.addEventListener('popstate', function () {
      var vp = istendi() && hak !== false;
      if (vp !== (simdi === SEKME)) sec(vp ? SEKME : 'ai-video', false, (vp ? 'Viral Pro' : 'AI Video') + (EN ? ' tab open' : ' sekmesi açık'));
    });
  }
  function sor() {
    if (soruldu || yuklendi || gordu) return;
    var api = meta('api-base').replace(/\/+$/, ''), t = jeton();
    if (!api || !t || typeof fetch !== 'function') return;   // oturum yoksa Pro olamaz: istek yok
    var a = '';
    try { a = w.localStorage.getItem('smc-anon') || ''; } catch (e) { a = ''; }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a)) return;   // anon henüz yok: sonraki olayda yeniden sorulur
    soruldu = true;   // yalnız istek gerçekten gönderilirken
    function taze() {
      var j = jeton();
      if (!j) return null;
      return fetch(api + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + j },
        body: JSON.stringify({ anon: a }), credentials: 'omit', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; });
    }
    /* kaux8c: açılış yanıtı giris-kapisi.js'ten paylaşılır (hakIstek.ilk); yoksa, düştüyse ya da arada hesap değiştiyse kendi isteği */
    var f = w.smcHakIstek, ort = f && typeof f.ilk === 'function' ? f.ilk(t) : null;
    (ort ? ort.then(function (r) { return jeton() === t ? r : taze(); }, taze) : taze())
      .then(function (r) { if (r && typeof r === 'object') yanit(r); else hata('vp_hak'); }, function () { hata('vp_hak'); });   // yanıt yok: Pro görünmez; sekme açıksa hata bloğu
  }
  var H = w.smcHak;
  if (H && typeof H.av === 'function' && !H.av.__vp) {
    var eski = H.av;
    var sarili = function (r) { var s = eski.apply(this, arguments); try { yanit(r); } catch (e) { /* Pro hatası sayfayı bozmaz */ } return s; };
    sarili.__vp = true;
    H.av = sarili;
  }
  /* ilk durum: ipucu varsa yanıt beklenmeden Viral Pro sekmesi; ipucu yoksa yanıt (yanit) karar verir */
  try { if (istendi() && w.sessionStorage.getItem('smc-viralpro') === '1' && w.sessionStorage.getItem('smc-aivideo') === '1') { ipucu = true; sec(SEKME, false); } } catch (e) { /* sessiz */ }
  if (H && H.son) yanit(H.son);
  if (!gordu && H && H.aivideo && H.aivideo.acik === true) sor();
  /* §15: derin bağlantı + oturum, yanıt henüz yok (ya da kendi sorumuz yolda): AI Video iskeleti yerine Viral Pro beklemesi (şeritsiz) */
  if (istendi() && !gordu && !vpEtkin() && jeton() && H && H.av && H.av.__vp && (!H.aivideo || soruldu)) sec(SEKME, false);
  d.addEventListener('smc:aivideo', function (e) {
    if (yuklendi || gordu) return;
    var x = e && e.detail;
    /* sarma av(r) içinde olaydan sonra yanit(r)'yi çağırır; olay yalnız sarma dışı yoldan geldiyse kendi sorumuzu açar */
    if (x && x.acik === true) setTimeout(sor, 0);
  });
})(window, document);
