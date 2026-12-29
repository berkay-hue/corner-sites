/* varlik-sayfa.js?v=f57 — SMC Kütüphane sayfası (K2): /kutuphane ve /en/library.
   f58 (kt2ux8 inceleme): listenin son dosyası 404 ise kart bekletilmez ("Kütüphanen boş" ile birlikte durmaz).
   f57 (kt2ux8): önizlemede dosya yoksa (404) kartı pencere kapanana dek yerini görünmez tutar; arkadaki liste kaymaz.
   f56 (kt2ux7 inceleme + son ?v artışı): kapanan önizlemenin beklediği sayfa yanıtı yeniden açılanı ilerletmez; eski hata notu yeni denemede
   kalkar; silinmiş dosyanın nedeni önizlemenin içinde. Yeni dize: Bu dosya artık kütüphanende yok, listeden çıkardık. / This file is no
   longer in your library, so we removed it from the list.
   f55 (kt2ux7): önizlemede sıra ("3 / 70"), medya üstünde kaydırarak geçiş, sayfanın sonunda Sonraki sıradaki sayfayı getirir; görsel
   açılmaz ya da inmezse neden sorulur, silinmiş dosya (404) listeden düşer.
   f54 (kt2ux6 + inceleme): küçük resimler tek karede yazılır; gelmeyen küçük resim 5 ve 30 sn sonra, internet dönünce hemen yeniden istenir;
   araç satırından sonra "Dosya listesinin sonuna geç" bağlantısı (yalnız odakta görünür).
   f52 (kt2ux5 inceleme): boyut her genişlikte en×boydan önce (tek sıra).
   f51 (kt2ux5): kart metası Tür · süre · boyut · en×boy; PDF/video karesinde uzantı (.vk-uzanti); arama, süzgeç ve sıralama
   beklemesi kartları soldurur, "Daha fazla" ve sessiz tazeleme soldurmaz (.vk-izgara--sessiz). Yeni dize yok (uzantı çevrilmez).
   f50 (kt2ux4): #marka-kit gelişinde kit satırı bir kez kaydırılır, odak özet satırında, ızgara itilmez. Partide tek logo varsa ve
   kitte logo yoksa bitiş toast'ında ya da hatalı partinin özetinde "Marka kitine ekle". Boş kütüphanede yuvada "Logo yükle" önce.
   Yeni dizeler: Marka kitine ekle / Add to brand kit, Logo marka kitine eklendi. / Logo added to your brand kit., Marka kitinde zaten
   bir logo var; değiştirilmedi. / Your brand kit already has a logo, so nothing changed.
   f48 (kt2ux3 inceleme + son ?v artışı): hatalı parti bitince kullanıcı aşağıdaysa sayfa yukarı çekilmez; özet sessiz yazılır, tek duyuru
   "Göster" eylemli toast. Yeniden denemeden sonra hatalı satır duruyorsa özet de durur. Liste tazelenirken "Liste yenileniyor…".
   Yeni dize: Liste yenileniyor… / Refreshing the list…, Göster / Show.
   f47 (kt2ux3): yükleme kuyruğu panelde bırakma alanının üstünde ve seçilince görünür; kuyruk doluyken bırakma alanı küçülür, "Dosya seç"
   çizgi düğme. Hatalı parti toast yerine kuyruğun başında satır içi özet (panel kapalıyken baş satırında); hatasız parti toast. Logo
   seçeneği "Dosya seç"ten önce. Liste tazelenirken eklenen dosya aynı partiye girer. Yeni dize yok.
   f46 (kt2ux2): silme ve Geri al tıklama anında ekranda (islem), istek sırayla arkada; olmazsa kart yerine döner. Liste, kit ve çöp
   durumu birlikte istenir; yenileme hatasında liste ekranda kalır (toast + Yeniden dene); 5 sn'de "Bağlantı yavaş".
   f44 (ktux11b inceleme + son ?v artışı): Seç çubuğu hidden özniteliğiyle değil vk-secbar--acik sınıfıyla açılır ve çubuk metinleri yalnız
   değişince yazılır — kabuk CSS'indeki :has(…[hidden] / :empty …) kuralları her geçişte kökü yeniden eşletip belgedeki bütün p/label'ı
   (kartta 3 × 120) hesaplatıyordu (B2). Çubuk her liste değişiminden sonra boşta ve Seç'e yaklaşınca (üzerine gelme, basma, odak)
   görünmeden yerleştirilir; ilk çizimle sınırlı barIsindi kalktı (B1). Yeni dize yok.
   f43 (ktux11b, Seç geçişi < 100 ms): onay kutusu kartla kurulur, Seç kipi tek kök sınıfla (izgara.vk-izgara--sec) açılıp kapanır;
   ⋯ satırı DOM'da kalır (li.vkAlt yok), görünürlükleri C'de visibility ile değişir — kart boyu aynı, ızgara yeniden yerleşmez.
   kartSec yalnız değişen öznitelikleri yazar (onay durumu, seçili sınıfı, küçük resim sekme dışı, etiket listesi aria-hidden);
   kucukErisim(b,gizle) aynı. yayinKaldir yalnız belgeyi tarar. Odak dönüşü kip dışında gizli onay kutusuna gitmez. Liste ilk
   çizilince Seç çubuğu boşta bir kez görünmeden yerleştirilir (barIsit; ilk Seç'teki yerleşim gecikmesi). Yeni dize yok.
   f42 (ktux11 inceleme + son ?v artışı): Düzenle "Ada göre"/aramada yeniden istek sessiz, odak gelen kartın ⋯ düğmesi ve kart görünür
   alana gelir (#1, #6); Seç kipindeyken kapanan yayın kapısı saklı ⋯ satırlarındaki Yayınla öğelerini de kaldırır (#2); yerinde güncellemeden sonra
   durum satırındaki eski sayı boşalır (#4); Seç kipinde etiket listesi ekran okuyucudan gizli (#5); tek dosya geri alınınca odak onun
   kartına (#7); yüklenen son kart silinip sonraki sayfa varken kartlar önce kalkar, odak başlığa (#8); çöp görünümünde ogeEkle yer
   hesaplamaz (#9). Yeni dize yok.
   f41 (ktux11, çok öğe; HI-2/HI-8/VE-10 tek iş, Ç5): ızgara yerinde güncellenir, S.ogeler tek kaynak (önizleme gezinmesi aynı listeden).
   (a) Çöpe taşınan dosya S.ogeler'den çıkar, yalnız kendi kartı kalkar (ogeCikar); odak aynı sıradaki karta, yoksa öncekine. Geri al
   dönen varlığı sunucu sırasındaki yerine ekler (ogeEkle; yeni/eski id, boyut + id); "Ada göre" ya da aramada liste yeniden istenir.
   Kota için ilk sayfa arkada istenir, yalnız kota alınır (kotaTazele). Kuyruk bitince "En yeni" ve süzgeçsizken yeni dosyalar başa
   eklenir (yukSonuTazele), değilse ilk sayfa yeniden + ktux6 notu. Düzenle tek kartı replaceWith ile değiştirir ("Ada göre"/aramada
   liste yeniden). Daha fazla yalnız yeni kartları sona ekler. Küçük resimler ızgara değişiminde bırakılmaz; yalnız 200 sınırında en
   eskiler (kucukKoru; ziyaretler arası önbellek yok, K9). (b) Seç kipi ciz() çağırmaz: kartta onay kutusu eklenir/kalkar, ⋯ satırı
   saklanır (kartSec). Geç smc:kutuphane yalnız Yayınla öğelerini ekler (yayinGuncelle). Daha fazla sayfa varken duyuru "50 / 70 dosya
   gösteriliyor." (kota.adet), aramada/süzgeçte "İlk 50 sonuç gösteriliyor.", çöpte "Çöp kutusunda 50 / 70 dosya." (cop_kota.adet).
   Yeni liste isteği öncekini keser (AbortController; varlik-cop.js f9 liste signal) — yavaş yazımda en çok bir açık istek.
   f40 (ktux12 inceleme + son ?v artışı; ktux13 f39 üstüne rebase, aşağıdaki f38 etiketli ktux12 notu da bu sürümde; f38 ktux12 hiç yayınlanmadı):
   kısmi taşımada taşınamayanlar seçili kalınca odak (ve bildirim kapanınca dönüş) Seç çubuğundaki çöp düğmesine;
   budama varken bildirim bilgi tonunda; birden çok yarım dosya "n dosya kaldırıldı." (tekil "“ad” kaldırıldı." ile aynı fiil); seçenek
   kalmayınca ⋯ paneli kitin kendi kapatmasıyla kapanır (elle hidden kitin açık panel kaydını eski bırakıyordu). ?v bir kez daha yükseldi.
   f39 (ktux13 + inceleme + son ?v artışı): çöp görünümü — tek başlık (sayfa h1'i "Çöp kutusu", giriş cümlesi gizli, belge başlığı "Çöp kutusu · …"), üstünde
   "← Kütüphane" bağlantısı (h2 "Kütüphane › Çöp kutusu" ve "← Kütüphaneye dön" düğmesi kalktı); açıklama tek satır + kota ince ek (metin
   aynen); satır başında 48 px küçük resim (V.blobUrl önbelleği, ana liste çizimi çöp küçük resimlerini bırakmaz: kucukKoru); kalan ≤3
   gün ck-rozet--uyari, son gün "24 saatten az kaldı" (ölü "Bugün silinecek" kalktı); "dün silindi" / "n gün önce silindi" İstanbul
   takvim günüyle (istGun, Intl); çöpte Sırala "En son silinen"; boşaltma ağ hatasıyla yarıda kalırsa "40 dosya silindi, sonra
   bağlantı koptu…"; kalıcı silmede ağ hatası "silindi" sayılmaz. İnceleme: yarıda kalan boşaltmadan sonraki tazeleme hatası özeti
   ezmez (copSonra/copYukle ozetKoru) ve çöpteyken arka plan ana liste hatası "Dosyalar yüklenemedi" kartı açmaz; geri bağlantısında ok
   aria-hidden (ad "Kütüphane"); geçen gün en çok 29 ("30 gün önce silindi · 24 saatten az kaldı" çelişkisi yok).
   f38 (ktux12, Seç kipi ve toplu işlem): seçili kartta 24 px rozet (✓; seçili değilken boş halka; gerçek onay kutusu görünmez, ad + klavye
   için kalır); Seç çubuğu "n seçildi" · çöp ikonu + sayı (ad "Çöp kutusuna taşı (n)") · ⋯ (Tümünü seç / Seçimi temizle) · × Vazgeç, ≤560'ta
   tek satır; birden çok dosya tek POST /app/varlik/cop-tasi (50'lik parçalar, varlik-cop.js f5; uç 404 → sıralı /sil), meşgulken
   "Taşınıyor…"; daha fazla sayfa varken "Görünen n dosyayı seç"; tek toast: kısmi sonuç, yarım yükleme "“ad” kaldırıldı." (Geri al yok),
   çöp budaması ikinci cümle; geri alma kota dolunca "n dosya geri alındı. m dosya kota dolu olduğu için çöp kutusunda kaldı."
   f37 (ktux10 inceleme + son ?v artışı): onizYukle çağrı sayacı (A → B → A'da eski yanıt yeni gövdeye yazılmaz, aria-busy erken kalkmaz);
   tek canlı bölge #vk-oniz-duyuru (hata metni orada, gövde satırları role taşımaz); geçiş duyurusunda pasif yayın nedeni.
   f36 (ktux10, UX-2/UX-7): önizleme başlığında ad + kart meta satırı (metaYaz) + pasif yayın nedeni; İndir (diyalog birincili),
   Düzenle (önizleme kapanınca o dosyanın Düzenle'si açılır), ←/→ ve iki ikon düğmesiyle görünen listede önceki/sonraki önizlenebilen
   dosya (döngü yok, uçta aria-disabled; gizli canlı satır ad + meta okur; gezinildiyse kapanışta odak o dosyanın kartına); önizleme
   yüklenemezse mesaj + Yeniden dene (imzalı video yolu ve yenileme mantığı aynı).
   f35 (ktux9 inceleme + son ?v artışı): kirli kit birincili yalnız kit <details> açıkken (kitOnde; kartKur a.acik, toggle'da
   kitK.birincil + kota/panel sırası yeniden); kapalıyken Yükle / kota birincili döner, çıkış uyarısı sürer.
   f34 (ktux9): marka kiti satırının özeti (span.vk-kit-ac__ipucu) varlik-kit.js f2'ye verilir (a.ozet; kit yüklenene dek sabit ipucu).
   kartKur {kok, tazele, idler} döndürür. Kit kirliyken (a.kirliDegisti) Kaydet birincil: kota kutusundaki "Büyük dosyaları göster" ve
   paneldeki "Dosya seç" data-birincil almaz; beforeunload uyarısı ktux6'daki tek işleyiciyle (cikisKoru: kuyruk ya da kirli kit).
   Kayıtlı kit logosu olan kartta küçük resmin köşesinde nötr "Marka kiti" rozeti (kitRozet; kit değişince yerinde). Çöpe taşınan dosya
   kit logosuysa toast'a "Marka kitinden de kalktı; geri alırsan döner." eklenir. Çöpe taşı, geri al, çöpte geri yükle / kalıcı sil /
   boşalt sonrası kitK.tazele(ids). Seçiciye a.korunan (yüklü dosya id'leri; ızgara küçük resimleri bırakılmaz) ve a.yukleAc (seçicideki
   "Kütüphaneye dosya yükle" sayfayı yenilemez: Yükle paneli açılır, odak "Dosya seç"te). Yuvadan "Logo yükle" sonrası liste sessiz tazelenir.
   f33 (ktux8 inceleme + son ?v artışı): ⋯ menüsünden Seç kipi açılınca odak "Tümünü seç"e (kapanınca ⋯ düğmesine); ekran 561 üstüne
   genişleyince açık ⋯ paneli kapanır, odak içindeyse satırdaki Seç / Çöp kutusu düğmesine geçer; daralınca gizlenen düğmedeki odak
   ⋯ düğmesine (digerKapat).
   f32 (ktux8): arama kutusunda büyüteç + yer tutucu "Ad ya da etiket ara" (her cihazda; "Kısayol: /" yer tutucusu kalktı), görünür
   etiket ck-gizli (label aynen), "/" ipucu kutunun sağında ck-kbd (yalnız fiziksel klavyede, CSS). ≤560'ta araç satırı iki satır: arama +
   Sırala ikon düğmesi (erişilebilir ad "Sırala: En yeni") + ⋯ "Diğer" (Seç, Çöp kutusu (n); kit data-ck-acilir-liste, sığmazsa sağa
   hizalı) ve altında tür süzgeci (DOM sırası görünenle aynı, aracDuzen); ≥561'de düzen aynı. Seç/Çöp'e dönen odak ≤560'ta ⋯'e gider.
   Kota kutusu görünürken (kota dolu / 409) Yükle btn-cizgi (pasif değil; panelin başında aynı kota metni), birincil "Büyük dosyaları
   göster"; kota metni tek kaynaktan (KOTA_DOLU_M), metinler bayt bayt aynı.
   f31 (ktux7 inceleme + son ?v artışı): etiket düğmesi tabindex -1 (Tab durağı değil; klavye eşdeğeri arama kutusu); kısa etiket
   özetinde görünen parçalar aria-hidden, ekran okuyucu "Etiketler: a, b, c" tam listesini duyar (ck-gizli).
   f30 (ktux7): kart — meta tek satır "Video · 0:15 · 1080×1920 · 34 MB" (veri yoksa parça atlanır, süre yalnız videoda), ≥561'de
   göreli tarih <time datetime title> ("3 gün önce"; Genel bakış goreTarih hesabı), ad title'da tam; önizlenebilen kartta küçük resim
   button ("Önizle: {ad}"; ≤560'ta ayrı Önizle/İndir düğmesi gizli ve küçük resim sekme sırasında, ≥561'de Önizle düğmesi kalır, küçük
   resim tabindex -1 + aria-hidden), PDF ve yarım kartta küçük resim düğme değil (tıklama indirmez; PDF'te İndir ⋯ menüde de var); pasif Yayınla nedeni karttan ⋯ menüdeki
   öğenin altına (metin aynı, aria-describedby aynı); etiketler ≥561'de nötr button.ck-rozet (tıklayınca arama kutusuna yazılır, tek
   q= isteği, odak aramada), ≤560'ta ve dokunmatikte yalnız ilk etiket + "+n" düz metin (etiket ikonuyla); Seç kipinde etiket düğme değil.
   f29 (ktux6 son ?v artışı): f28 + liste sonu işleyicisi partiSonu (davranış aynı; ölçümde ara sürüm çağrılmış olabilir).
   f28 (ktux6 inceleme): bu sekmede yüklemesi düşüp yarım satırı silinemeyen kart "Yükleniyor…" değil "Yarım kaldı" + Çöpe taşı;
   liste beklerken yeni parti (Yeniden dene) başladıysa eski özet toast'u açılmaz; liste tazelemesi hata verse de özet gelir; süzgeç
   notu yalnız tür/arama/sıra varsayılan değilken; süren kart vk-kart--suren sınıfı.
   f27 (ktux6): kuyruk bitince tek kit toast'u ("3 dosya yüklendi." / "2 dosya yüklendi, 1 dosya yüklenemedi."; liste tazelemesi durum
   satırına ayrıca yazmaz), yeni kartlar 2 sn --sel-mark çerçeve; yüklenen dosya süzgeç/arama/sıra yüzünden görünmüyorsa not + "Süzgeci
   temizle" (tür Tümü, arama boş, sıra En yeni). Biten satırda çubuk yok, başta ✓/! ikonu; çalışırken çubuk + yüzde. Ağ, 5xx ve zaman
   aşımı satırında "Yeniden dene" (aynı File, aynı seçimler; yeni POST — günlük sayaçtan bugünkü gibi bir hak düşer, K4); 413/415/429'da
   düğme yok. "Bitenleri temizle". Kuyruk sürerken beforeunload uyarısı (bitince kalkar). Hazır olmayan satır 15 dk'dan yeniyse
   "Yükleniyor…" (menü ve seçim yok: kendi süren yüklemesi çöpe atılmaz), eskiyse "Yarım kaldı" + "24 saat içinde kendiliğinden silinir".
   f26 (ktux5 inceleme): "Görselleri logo olarak ekle" ilk kullanım kartında "Dosya seç"in altında (panel kapalıyken; tür POST anında
   gider, seçenek dosyadan önce görünür), ilk kipte panel açıkken kart eylem satırı gizli (iki "Dosya seç" yok); kart gizlenirken ve
   çöp bağlantısı kaybolurken odak görünen karşılığa geçer (BODY'ye düşmez); kit kararı beklenirken "Marka kitini kur" yerini tutar;
   biçim notunda SVG'nin logo olarak saklandığı yazılı (sınırlar aynen); kullanılmayan vk-ana--bos sınıfı kalktı.
   f25 (ktux5): boş kütüphane (0 dosya, süzgeç/arama yok) tek ck-durum kartı: "Kütüphanen boş" + K12 cümlesi, birincil "Dosya seç"
   (gizli girdiyi doğrudan açar; data-birincil → tek amber kartta, başlıktaki Yükle nötr) + ikincil "Marka kitini kur" (#marka-kit
   details'i açar); araç satırı (tür, arama, Sırala, Seç) gizli, çöpte dosya varsa yalnız "Çöp kutusu (n)" kalır; kart bırakma hedefi
   (vk-birak--uzerinde; kuyruğa alma sayfa geneli bırakmada). Arama/süzgeç boşları da ck-durum (metin aynı; "Aramayı temizle",
   süzgeçte "Süzgeci temizle" ikincil). Yükle paneli açıkken paneldeki "Dosya seç" birincil (data-birincil açılış/kapanışta taşınır,
   kabuk işareti aynı karede smcBirincil ile), Yükle nötr. Biçim notu iki satır (sınırlar aynen); "Görselleri logo olarak ekle" kit
   ck-onay onay kutusu + açıklama (K12: tür sonradan değişmez). Kart ya da başka yerden seçilen dosyalarda kuyruk görünsün diye panel açılır.
   f24 (ktux4 inceleme): önbellekteki eski kilit ('k') sonra hak açık gelince S.kilit baslat'ta sıfırlanır (yükleme sonrası liste
   tazelenir); ?v son artış (ölçümde ara sürüm çağrılmış olabilir).
   f23 (ktux4): hak bilinmezken iskelet + "Kütüphane hazırlanıyor…" (Yükle gizli, araç satırı/kit inert; liste isteği yine karar sonrası);
   kapalı (404), kilit ve liste hatası kartları kit ck-durum iskeletinde (kapalıda ikincil "Genel bakış"; hatada kod ayrı ck-durum__kod
   satırında, metinde "(Kod: n)" yok); kuyrukta 403 plan_required → kilit kartı, kalan satırlar "Durduruldu", liste yeniden istenmez.
   f22: içerik f21 ile aynı (ölçümde ara sürüm çağrılmış olabilir; ?v bir kez daha yükseltildi).
   f21 (ktux1 inceleme): Sırala paneli açılınca yere göre hizalanır (600–960 px'te sağdan taşmaz); çöpte 0 sonuç duyurusu
   çöpün boş metni; yükleme kutuları yalnız en az bir başarılı yüklemede ve kullanıcı o sırada değiştirmediyse boşalır.
   f20 (ktux1): Sırala paneli sola açılır (≤560'ta ekran dışına taşmaz); Düzenle kaydından sonra odak aynı kartın ⋯ düğmesinde
   (kararlı id vk-mb-<id>); son "Daha fazla göster"den sonra odak ilk yeni kartta, durum satırı "50 dosya daha yüklendi, toplam 100.";
   etiket ve çöp sayacı nötr rozet (çöp boşken sayı yok); yükleme seçimleri kuyruk satırında görünür ve kuyruk bitince sıfırlanır;
   süzgeç "PDF", EN "Showing 1 file." ve "colors".
   f19 (kısayol inceleme notu 2): arama kutusu görünmüyorken (kilitli kip) "/" her yerde kabuk varsayılanına (komut paleti) gider —
   gövdedeki davranışla aynı; menü içindeyse önce menü kapanır ve odak tetikleyiciye döner, palet kapanınca odak oraya geri gelir.
   f18 (inceleme #4): odak açık menünün/açılır panelin içindeyken (⋯ ve Sırala öğeleri, Yükle paneli, kabuk hesap menüsü) "/"
   kabuk komut paletini açıyordu; artık menü kapanır ve arama odaklanır (kutu görünmüyorsa yalnız menü kapanır, palet açılmaz).
   f17 (takip inceleme): fareyle açılmış menü (Sırala, satır ⋯, Yükle; odak düğmede) "/" ile önce kapanır, sonra arama odaklanır
   (menü arama alanının altında açık kalıyordu). "Kısayol: /" yer tutucusu yalnız fiziksel klavyeli cihazlarda ((hover:hover) and
   (pointer:fine)); dokunmatikte yer tutucu yok. Not: kabuk "/"yu komut paletine bağlar (palet.js/ust-hesap.js); Kütüphane bilinçli
   istisna — burada "/" sayfa aramasıdır, palet Ctrl/⌘K ile açılır.
   f16: "/" kısayolu arama kutusuna odaklar (metin alanı, contenteditable, açık menü/diyalog ve Ctrl/Meta/Alt dışında; ana liste ve
   çöp görünümü); kutuda aria-keyshortcuts="/" + yer tutucu "Kısayol: /" (EN "Shortcut: /"). Dinleyici capture evresinde: kabuk
   paletinin "/"su Kütüphanede atlanır (palet Ctrl/⌘K ile açılır).
   Kilit kartındaki "Planını yükselt" bağı data-birincil-yedek: kilitli sayfada tek görünür eylem kabuk birincil işaretini
   ([data-ck-birincil]) alır (sayfa-denetim --uygulama "E1 ölçülemedi" hatası); bağ görünümü değişmez (panel.css bağ istisnası).
   f15 (puan turu 3 inceleme): marka kiti satırı baştan yerinde (yalnız modül yok / kit kapalı-hatalıysa gizlenir; CLS); ilk
   yüklemede 401/403 iskeleti ve "yükleniyor" metnini bırakmaz; kilit kartı canlı bölge değil (durum satırı tek duyuru), odak
   gizlenen alandaysa kilit başlığına; Düzenle hata satırı role=alert değil, odak alır; ölü 422 dalı kalktı (sunucu 400 bad_input).
   f14 (puan turu 3): Temizle kopyası kalktı; durum satırı kilit/404'te dolu; satırdaki Kalıcı sil çizgili ikincil tehlike.
   f13 (puan turu 2 inceleme): "Geri al" toast'ları süresiz (kit varsayılanı: eylemli toast kapatılana kadar kalır; WCAG 2.2.1,
   8 sn süre sabiti kalktı — AI Video taslak çöpü emsali); Düzenle diyaloğu açılınca odak Ad kutusunda (Vazgeç değil); kapalı
   (404) durumda eski durum satırı temizlenir; çöp kotası satırı adet_max yoksa sayıyı tek başına yazar.
   f12 (puan turu 2): "Geri al" toast'larında #971'in noktasiz() yaması kalktı — çift nokta kit 1.3.1'de kökten düzeldi
   (canlı bölge metin noktalamayla bitiyorsa ek nokta koymaz); ⋯ ve Sırala menüleri data-ck-acilir-liste (klavyeyle açılınca odak ilk
   öğeye, açıkken ↓/↑ öğelere); kalan resmî iki metin "sen" diline (Virgülle ayır, Tekrar boşalt).
   f9 (K-sira): "Ada göre" Türk alfabesiyle (ç/ğ/ı/ö/ş/ü kendi yerinde; büyük/küçük harf duyarsız, I → ı, İ → i). İstemci yedek
   sıralaması TR ve EN'de sunucuyla aynı anahtarı (adAnahtar, form-worker/src/varlik.js ikizi) ve id kararlılığını kullanır.
   f10 (K-sira inceleme): â/î/û temel harfe iner; EN sayfa sirala=ad ile dil=en gönderir (I → i: "IMG_1"/"Index" i bloğunda), TR'de
   I → ı kalır. Reddedilen imleçte (eski sürüm/başka dil) yeniden deneme tek yardımcıda (listeIste; ana liste + çöp).
   Sunucu imleci reddederse (400 bad_param field once: eski sürüm imleç) liste baştan istenir (kayıp/tekrar yok).
   f8 (K2 gözden geçirme): Sırala ve "Büyük dosyaları göster" sunucu desteği kesinleşince (arama()===true) görünür; kota dolu
   yönlendirmesi çöpe değil boyuta göre sıralı listeye gider (çöp kotaya sayılmaz). Çöpte arama varken Boşalt gizli, onayda toplam
   sayı; yeniden yüklemede eski imleç atılır ("Daha fazla" gizli), ilk yüklemede "Yükleniyor…", yüklenirken satır eylemleri kilitli;
   çöp görünümündeyken ana liste arama devam sayfalarını çekmez.
   f7 (Dalga 3 / K2): çöp kutusu diyalog değil sayfa içi görünüm (/kutuphane?cop=1, /en/library?trash=1): kalan gün, çöpe atılış,
   Geri yükle, Kalıcı sil (kit onay), Çöp kutusunu boşalt (onaylı; sunucu kalan:true dedikçe en çok 10 tur, ilerleme metni).
   Arama sunucuya gider (q; 300 ms bekleme, temizle düğmesi) ve Sırala ck-acilir (yeni|eski|ad|boyut). URL durumu (cop/trash, q,
   sirala/sort) paylaşılabilir; geri/ileri tutarlı (popstate). Sunucu q/sirala'yı yankılamazsa (eski worker) arama yüklenen
   sayfalarda istemcide süzülür, Sırala gizlenir. Kota dolu (409 kota ya da çubuk dolu) → kullanılmayanları silerek yer aç.
   f6 (Dalga 2 / K1, sadeleşme): kart başına en çok 1 görünür düğme (Önizle; PDF'te İndir) + "⋯" menü (ck-acilir: Düzenle · İndir ·
   Yayınla · Çöp kutusuna taşı; ⋯ aria-label "{ad} için işlemler"). Yükleme tek "Yükle" açılır panelinde (bırakma alanı + seçenekler +
   kuyruk). Tür süzgeci ck-seg (Tümü | Görsel | Video | Logo | Belge), arama ad ya da etiket (istemci tarafında, yüklenen sayfalarda).
   Toplu seçim ayrı "Seç" kipinde (yapışkan alt çubuk). Marka kiti katlanır <details> içinde (#marka-kit'le açık gelir).
   Sil → çöp kutusuna taşı (varlik-cop.js) + 8 sn "Geri al" bildirimi; "Çöp kutusu (n)" basit diyaloğu: Geri yükle, Kalıcı sil, Çöpü boşalt.
   Eski worker (çöp yok: 503 not_ready ya da cop'suz silme yanıtı) → silme onaylı ve kalıcı kalır (#dlg-vk-sil).
   f5 (S fazı): Kütüphane yalnız Pro/Enterprise'ta kullanılır. smcHak.kutuphane {acik,kilit} (hak-cip.js) ya da oturum deposu
   'smc-kutuphane' ('1' açık, 'k' kilitli) kilit derse liste İSTENMEZ: "Pro’da var" + Planını yükselt kartı (#vk-kilit) çizilir.
   Durum bilinmiyorsa 'smc:kutuphane' olayı beklenir (15 sn yedek; sonra sunucu karar verir). Liste ya da başka bir uç 403
   plan_required dönerse de aynı kart gösterilir.
   K6 (f3): kütüphane açıkken (smcVarlikYayin.kutDurum()===true) yayınlanabilir kartta "Yayınla": POST /app/varlik/:id/yayin
   (varlik-yayin.js; çift tıklamada tek istek) -> {url,type,size} sessionStorage 'smc-kut-yayin'e, sonra yayın kuyruğu
   ?kutuphane=<id> ile açılır (kuyruk formu media_url'i doldurur; yayın hattı aynı). WebP/MOV ve 25 MB üstü pasif + neden; PDF'te düğme yok.
   f4: /yayin 404'ünde liste bir kez doğrulanır (V.liste); o da 404 ise bayrak oturum sırasında kapanmıştır: nötr "Kütüphane şu an
   kullanılamıyor" metni, kapı kapatılır (VY.kapali) ve ızgaradaki tüm Yayınla düğmeleri + nedenleri kalkar ("başka hesaba ait" denmez).
   K4 (f2): liste ilk kez açılınca "Marka kiti" kartı (window.smcKit.kartKur, varlik-kit.js); kit 404/503 ise kart gizli kalır.
   smc-hesap.js'ten ÖNCE (defer) yüklenir; smc-hesap window.smcKutuphaneBasla(a) çağırır:
   a = {istek, bildir, genelHata, mesgul, bosMu, dlgAc, ORNEK, dil, kullanici}. API işi window.smcVarlik'te (varlik.js).
   Bayrak kapalıyken liste 404 döner: sayfa "henüz açık değil" kartı gösterir. ÖRNEK kipte örnek dosyalar, değişiklik kaydedilmez.
   Bellek (f41): küçük resimler en çok 200 (V LRU sınırı; ızgara + çöp korunur, V.kucukBirakHaric yalnız sınırda); tam boy görsel önizleme kapanınca ve
   indirmeden 60 sn sonra bırakılır (V.tamBirak). Video/PDF indirmesi imzalı URL'ye bağlantıdır (sunucu attachment), belleğe alınmaz.
   Önizlemedeki video imzası (15 dk) dolup Range 403 verirse 'error'da imza yenilenir, konum korunur.
   Veri yalnız textContent/createElement ile yazılır. Satır içi stil yok (CSP style-src 'self'). */
(function(){
'use strict';
var d=document;
var EN=d.documentElement.getAttribute('lang')==='en';
function L(tr,en){return EN?en:tr}
function $(s,k){return (k||d).querySelector(s)}
function $$(s,k){return [].slice.call((k||d).querySelectorAll(s))}
function el(tag,cls,txt,ozn){var e=d.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;if(ozn)Object.keys(ozn).forEach(function(k){e.setAttribute(k,ozn[k])});return e}
function ekle(ust){for(var i=1;i<arguments.length;i++){var c=arguments[i];if(c)ust.appendChild(c)}return ust}
function str(x){return x==null?'':String(x)}
var DIL=EN?'en':'tr';
var SVG='http://www.w3.org/2000/svg';
var IKON={
  logo:['M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z'],
  gorsel:['M3 5h18v14H3z','M8.5 10a1.5 1.5 0 1 0 0-.01','M21 15l-5-5L5 19'],
  video:['M3 6h13v12H3z','M16 10l5-3v10l-5-3'],
  pdf:['M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z','M14 3v6h6','M8 14h8M8 17h5'],
  yukari:['M12 16V4','M7 9l5-5 5 5','M4 20h16'],
  daha:['M5 12a1 1 0 1 0 0-.01','M12 12a1 1 0 1 0 0-.01','M19 12a1 1 0 1 0 0-.01'],
  saat:['M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0z','M12 7v5l3 2'],
  kilit:['M5 11h14v10H5z','M8 11V7a4 4 0 0 1 8 0v4'],
  uyari:['M12 9v4M12 17h.01','M10.3 3.9L2 18a2 2 0 0 0 1.7 3h16.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z'],
  ara:['M18 11a7 7 0 1 1-14 0a7 7 0 0 1 14 0z','M20 20l-4-4'],
  sirala:['M7 4v16','M3 8l4-4 4 4','M17 20V4','M13 16l4 4 4-4'],
  tamam:['M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0z','M8 12.5l2.5 2.5 5.5-6'],
  unlem:['M21 12a9 9 0 1 1-18 0a9 9 0 0 1 18 0z','M12 7.5v5.5','M12 16.5h.01'],
  etiket:['M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z','M7.5 7.5h.01'],
  /* ktux12: seçim rozeti ✓, Seç çubuğunda çöp ve × */
  tik:['M5.5 12.5l4 4 9-9'],
  cop:['M4 7h16','M9 7V4h6v3','M6 7l1 13h10l1-13','M10 11v6M14 11v6'],
  kapat:['M6 6l12 12','M18 6L6 18']
};
function ikon(ad){var s=d.createElementNS(SVG,'svg');s.setAttribute('class','ikon');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('focusable','false');
  (IKON[ad]||[]).forEach(function(p){var x=d.createElementNS(SVG,'path');x.setAttribute('d',p);s.appendChild(x)});return s}
var TUR_AD={logo:L('Logo','Logo'),gorsel:L('Görsel','Image'),video:L('Video','Video'),pdf:L('PDF','PDF')};
/* K1: plan sırası Tümü | Görsel | Video | Logo | PDF (ktux1: süzgeç adı kartla aynı, TUR_AD.pdf) */
var SUZ=[['tumu',L('Tümü','All')],['gorsel',TUR_AD.gorsel],['video',TUR_AD.video],['logo',TUR_AD.logo],['pdf',TUR_AD.pdf]];
var KABUL='image/png,image/jpeg,image/webp,image/svg+xml,video/mp4,video/quicktime,video/webm,application/pdf,.svg,.mov';

var KUYRUK=EN?'/en/publish-queue':'/yayin-kuyrugu';
function ornekVeri(){
  var t=Date.now();
  return {ok:true,sonraki:null,kota:{adet:4,adet_max:250,bayt:38400000,bayt_max:500000000,gun:3,gun_max:60},varliklar:[
    {id:'o1',tur:'logo',mime:'image/png',boyut:48200,ad:'logo-yatay.png',etiket:'marka,ana',durum:'hazir',kucuk:false,created_at:t},
    {id:'o2',tur:'gorsel',mime:'image/jpeg',boyut:2350000,ad:L('ofis-ekip.jpg','office-team.jpg'),etiket:L('ekip','team'),durum:'hazir',kucuk:false,created_at:t},
    {id:'o3',tur:'video',mime:'video/mp4',boyut:34100000,ad:L('urun-tanitim.mp4','product-demo.mp4'),etiket:L('ürün,tanıtım','product,demo'),durum:'hazir',kucuk:false,created_at:t},
    {id:'o4',tur:'pdf',mime:'application/pdf',boyut:1900000,ad:L('marka-kitabi.pdf','brand-book.pdf'),etiket:'marka',durum:'hazir',kucuk:false,created_at:t}
  ]};
}
/* K2: çöp kutusu örnek satırları (ÖRNEK kip; değişiklik kaydedilmez) */
function ornekCop(){
  var t=Date.now(),g=86400000;
  return [
    {id:'c1',tur:'gorsel',mime:'image/jpeg',boyut:1200000,ad:L('eski-kapak.jpg','old-cover.jpg'),etiket:'',durum:'hazir',silindi_at:t-2*g,kalan_gun:28},
    {id:'c2',tur:'video',mime:'video/mp4',boyut:18000000,ad:L('deneme-cekim.mp4','test-shot.mp4'),etiket:'',durum:'hazir',silindi_at:t-29*g,kalan_gun:1}
  ];
}
/* K2: Sırala seçenekleri [sunucu değeri, etiket, EN URL adı] */
var SIRA=[['yeni',L('En yeni','Newest'),'newest'],['eski',L('En eski','Oldest'),'oldest'],['ad',L('Ada göre (A-Z)','Name (A-Z)'),'name'],['boyut',L('Boyuta göre','Size'),'size']];
/* ktux6 (VE-8): sunucu zamanı (SQLite UTC "YYYY-MM-DD HH:MM:SS", ISO ya da ms sayı) → ms; okunamazsa NaN. Hazır olmayan satır
   SUREN_MS'den yeniyse yükleme sürüyor sayılır ("Yükleniyor…"); tarih okunamazsa yarım (eski davranış) */
var SUREN_MS=15*60000;
function zamanMs(x){if(typeof x==='number')return x;var s=str(x);return Date.parse(s.replace(' ','T')+(/Z|[+-]\d\d:?\d\d$/.test(s)?'':'Z'))}
function surenMi(v,simdi){if(!v||v.durum==='hazir')return false;var t=zamanMs(v.created_at);return isFinite(t)&&(simdi==null?Date.now():simdi)-t<SUREN_MS}
/* ktux13 (VE-12): çöp günleri. Kalan gün sunucunun kalan_gun'u (W KALAN_GUN: 30 − geçen tam gün; 1 = son 24 saat); yoksa silindi_at'ten aynı
   hesap. Geçen gün Europe/Istanbul takvim günüyle (Intl timeZone; sabit +3 yok): dün 23:00'te silinen bugün 10:00'da "dün silindi" */
var COP_GUN=30,IST_GUN=null;
function istGun(ms){
  try{IST_GUN=IST_GUN||new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul',year:'numeric',month:'2-digit',day:'2-digit'});
    var p={};IST_GUN.formatToParts(new Date(ms)).forEach(function(x){p[x.type]=x.value});return Date.UTC(+p.year,+p.month-1,+p.day)/864e5}
  catch(e){var t=new Date(ms);return Date.UTC(t.getFullYear(),t.getMonth(),t.getDate())/864e5}
}
function copKalanGun(v,simdi){
  if(v&&typeof v.kalan_gun==='number'&&isFinite(v.kalan_gun))return Math.max(0,Math.floor(v.kalan_gun));
  var t=zamanMs(v&&v.silindi_at);if(!isFinite(t))return null;
  return Math.max(0,COP_GUN-Math.floor(((simdi==null?Date.now():simdi)-t)/864e5));
}
/* inceleme 3: en çok 29 — son 24 saatteki satır "30 gün önce silindi · 24 saatten az kaldı" diye çelişmez (takvim günü 30'u bulabilir) */
function copGecenGun(v,simdi){
  var t=zamanMs(v&&v.silindi_at);
  if(isFinite(t))return Math.min(COP_GUN-1,Math.max(0,Math.round(istGun(simdi==null?Date.now():simdi)-istGun(t))));
  return v&&typeof v.kalan_gun==='number'&&isFinite(v.kalan_gun)?Math.min(COP_GUN-1,Math.max(0,COP_GUN-Math.floor(v.kalan_gun))):null;
}
function siraBul(x){x=str(x).toLowerCase();for(var i=0;i<SIRA.length;i++){if(SIRA[i][0]===x||SIRA[i][2]===x)return SIRA[i]}return null} /* lint-izin: ASCII anahtar (yeni/eski/ad/boyut, newest/oldest/name/size); tr kipinde I→ı bozardı */

window.smcKutuphaneBasla=function(a){
  var V=window.smcVarlik,kok=$('#vk-kok');if(!kok)return;
  if(!V){a.genelHata({_s:0,error:'network'});return}
  var VC=window.smcVarlikCop||null;
  var S={tur:'',ara:'',araHam:'',sirala:'yeni',gorunum:'ana',ogeler:[],sonraki:null,kota:null,secili:new Set(),secKip:false,kuyruk:[],calisiyor:false};
  kok.textContent='';

  /* ---- Baş satırı: kota + tek "Yükle" açılır paneli ---- */
  var kotaSatir=el('div','vk-kota');
  var kotaMetin=el('p','vk-kota__metin',null,{id:'vk-kota-metin'});
  var kotaCubuk=el('progress','ck-ilerleme vk-kota__cubuk',null,{max:'100',value:'0','aria-labelledby':'vk-kota-metin'});
  ekle(kotaSatir,kotaMetin,kotaCubuk);
  var yukDurum=el('p','vk-yuk-durum ince',null,{id:'vk-yuk-durum'});yukDurum.hidden=true;
  /* kt2ux3: panel kapalıyken biten hatalı parti burada, "Yükleniyor…" satırının yerinde görünür ve duyurulur (toast yok) */
  var basOzet=el('p','vk-yuk-ozet ince',null,{role:'status',id:'vk-yuk-ozet'});
  var basSuz=el('button','btn btn-cizgi btn-kucuk vk-ozet-suz',L('Süzgeci temizle','Clear filter'),{type:'button',id:'vk-yuk-ozet-suz'});basSuz.hidden=true;
  /* kt2ux4: partide tek hazır logo, kitte logo yok → özetteki tek eylem (ekleme: kitLogoKoy) */
  var basKit=el('button','btn btn-cizgi btn-kucuk vk-ozet-suz',L('Marka kitine ekle','Add to brand kit'),{type:'button',id:'vk-yuk-ozet-kit'});basKit.hidden=true;
  var basSol=ekle(el('div','vk-bas__sol'),kotaSatir,yukDurum,basOzet,basSuz,basKit);
  var h2=el('h2','vk-h2',L('Dosya yükle','Upload files'),{id:'vk-h-yukle'});
  var girdi=el('input','ck-gizli',null,{type:'file',multiple:'',accept:KABUL,tabindex:'-1','aria-label':L('Yüklenecek dosyalar','Files to upload'),id:'vk-dosya'});
  var sec=el('button','btn btn-ana',L('Dosya seç','Choose files'),{type:'button',id:'vk-sec'});
  sec.insertBefore(ikon('yukari'),sec.firstChild);
  var birak=el('div','vk-birak',null,{id:'vk-birak'});
  /* ktux5 (OZ-7/OZ-2c): bırakma metni dokunmatikte gizli (CSS hover:none); biçim notu iki satır — sınır sayıları ve birimleri aynen */
  ekle(birak,el('p','vk-birak__metin',L('Dosyaları buraya sürükleyip bırak ya da seç.','Drag and drop files here, or choose them.')),sec,
    ekle(el('div','vk-birak__not'),
      el('p','ince',L('Görsel ve logo: PNG, JPEG, WebP, SVG · en çok 10 MB. SVG, logo olarak PNG biçiminde saklanır.','Images and logos: PNG, JPEG, WebP, SVG · up to 10 MB. SVGs are saved as logos in PNG format.')),
      el('p','ince',L('Video: MP4, MOV, WebM · 50 MB · PDF: 20 MB','Video: MP4, MOV, WebM · 50 MB · PDF: 20 MB'))),girdi);
  var secenek=el('div','vk-secenek');
  /* ktux5 (OZ-2c, K12): görünen gerçek onay kutusu (kit ck-onay) + açıklama; tür yükleme anında gider (V POST), sonradan değişmez */
  var logoI=el('input',null,null,{type:'checkbox',id:'vk-logo','aria-describedby':'vk-logo-ipucu'});
  var logoK=ekle(el('div','vk-logo-sec'),ekle(el('label','ck-onay vk-logo-onay'),logoI,el('span',null,L('Görselleri logo olarak ekle','Add images as logos'))),
    el('p','ck-yardim',L('Logo olarak eklenen görseller marka kitinde ve logo seçicilerde çıkar. Tür sonradan değişmez.',
      'Images added as logos appear in your brand kit and logo pickers. The type can’t be changed later.'),{id:'vk-logo-ipucu'}));
  var etK=el('div','alan-k vk-yeni-etiket');
  var etI=el('input','kutu',null,{type:'text',id:'vk-yeni-et',maxlength:'200',autocomplete:'off',spellcheck:'false','aria-describedby':'vk-yeni-et-ipucu'});
  ekle(etK,el('label','etiket',L('Yeni dosyaların etiketleri (isteğe bağlı)','Tags for new files (optional)'),{'for':'vk-yeni-et'}),etI,
    el('p','ince',L('Virgülle ayır: kampanya, ürün','Separate with commas: campaign, product'),{id:'vk-yeni-et-ipucu'}));
  ekle(secenek,etK);
  var kuyrukL=el('ul','vk-kuyruk',null,{'aria-label':L('Yüklemeler','Uploads'),id:'vk-kuyruk'});kuyrukL.hidden=true;
  /* ktux8 (UX-12) [hak/ödeme]: kota dolu metni tek kaynaktan (kota kutusu ve Yükle paneli bayt bayt aynı); panelde yalnız kota doluyken */
  var KOTA_DOLU_M=L('Kota dolu: kullanmadığın dosyaları silerek yer aç. Silinen dosyalar kotaya sayılmaz.',
    'Storage is full: delete files you no longer use to make room. Deleted files do not count toward storage.');
  var yukKota=el('p','vk-yukle-kota',KOTA_DOLU_M,{id:'vk-yukle-kota'});yukKota.hidden=true;
  var yukA=el('div','ck-acilir vk-yukle');
  var yukB=el('button','btn btn-ana',L('Yükle','Upload'),{type:'button',id:'vk-yukle-ac','data-ck-acilir':'','aria-controls':'vk-yukle-panel','aria-expanded':'false'});
  yukB.insertBefore(ikon('yukari'),yukB.firstChild);
  var yukP=el('div','ck-acilir__panel vk-yukle-panel',null,{id:'vk-yukle-panel',role:'group','aria-labelledby':'vk-h-yukle'});yukP.hidden=true;
  /* ktux6 (OZ-3b): biten satırlar (başarılı ya da hatalı) tek dokunuşla kalkar; yalnız biten satır varken görünür */
  var kuyrukTem=el('button','btn btn-cizgi btn-kucuk vk-kuyruk-temizle',L('Bitenleri temizle','Clear finished'),{type:'button',id:'vk-kuyruk-temizle'});kuyrukTem.hidden=true;
  /* kt2ux3 (UX-7, Ç1): kuyruğun başı — sürerken "Yükleniyor… (n dosya)", hatalı parti bitince özet (tek canlı bölge) + "Bitenleri temizle".
     Kuyrukla birlikte açılır ve yüksekliği sabittir: özet yazılınca satırlar kaymaz. Kuyruk ve başı bırakma alanının üstünde */
  var kuyrukD=el('p','vk-kuyruk-bas__durum ince');
  var kuyrukO=el('p','vk-kuyruk-bas__ozet',null,{role:'status',id:'vk-kuyruk-ozet'});
  var kuyrukSuz=el('button','btn btn-cizgi btn-kucuk vk-ozet-suz',L('Süzgeci temizle','Clear filter'),{type:'button',id:'vk-kuyruk-ozet-suz'});kuyrukSuz.hidden=true;
  var kuyrukKit=el('button','btn btn-cizgi btn-kucuk vk-ozet-suz',L('Marka kitine ekle','Add to brand kit'),{type:'button',id:'vk-kuyruk-ozet-kit'});kuyrukKit.hidden=true;
  var kuyrukBas=ekle(el('div','vk-kuyruk-bas',null,{id:'vk-kuyruk-bas'}),ekle(el('div','vk-kuyruk-bas__metin'),kuyrukD,kuyrukO),kuyrukTem,kuyrukSuz,kuyrukKit);kuyrukBas.hidden=true;
  var yukBolum=ekle(el('div','ck-acilir__bolum'),h2,yukKota,kuyrukBas,kuyrukL,logoK,birak,secenek);
  yukP.appendChild(yukBolum);
  ekle(yukA,yukB,yukP);
  var bas=ekle(el('div','vk-bas'),basSol,yukA);

  /* ---- Katlanır Marka kiti (varlik-kit.js kartı içine eklenir; #marka-kit bağlantısıyla açık gelir) ---- */
  var kitAc=el('details','vk-kit-ac',null,{id:'vk-kit-ac'});
  /* özet: başlık + ipucu + açılır işareti (CSS ::after); tarayıcı üçgeni gizli */
  /* ktux9: ipucu kit yüklenince varlik-kit.js durum özetine döner (aynı kap, sabit satır yüksekliği) */
  var kitOzet=el('span','vk-kit-ac__ipucu',L('logo, renk, yazı tipi','logo, colors, fonts'));
  kitAc.appendChild(ekle(el('summary','vk-kit-ac__ozet'),el('span','vk-kit-ac__baslik',L('Marka kiti','Brand kit')),kitOzet));
  /* kt2ux4 (Ç2): #marka-kit gelişi. Kart kurulana kadar satırın altı kendi yerini tutar ve ızgara görünmez (sonradan aşağı itilmez,
     CLS); kart kurulunca bir kez kaydırılır, odak görünür özet satırına gider. Sayfa yalnız kullanıcı GERÇEKTEN kaydırdıysa ya da
     içerikte başka bir denetime geçtiyse geri çekilmez (Tab, dokunma, "Yeniden dene" gelişi iptal etmez). Kit 2,5 sn'de gelmezse
     satır kapanır ve ızgara görünür; kit sonra gelince satır kapalı kalır (ızgara itilmez), yalnız kaydırma ve odak yapılır */
  var kitGelis=false,kitElde=false,kitBekleT=null,kitTaban=0,kitIlk=null;
  function kitBekleBitir(){clearTimeout(kitBekleT);kitAc.classList.remove('vk-kit-ac--bekle')}
  function kitBekleAc(){
    if(kitAc.hidden)return;clearTimeout(kitBekleT);
    kitGelis=true;kitElde=false;kitTaban=window.scrollY||0;kitIlk=d.activeElement;
    kitAc.open=true;kitAc.classList.add('vk-kit-ac--bekle');
    kitBekleT=setTimeout(function(){kitBekleBitir();kitAc.open=false},2500);
  }
  function kitGit(){
    if(kitAc.hidden)return;var oz=$('.vk-kit-ac__ozet',kitAc);
    try{kitAc.scrollIntoView({block:'start'})}catch(e){}
    if(oz)oz.focus({preventScroll:true});
  }
  function kitMesgulMu(){var ae=d.activeElement;return !!ae&&ae!==kitIlk&&kok.contains(ae)&&!kitAc.contains(ae)&&/^(INPUT|SELECT|TEXTAREA|BUTTON|A)$/.test(ae.tagName)}
  function kitGeldi(){kitBekleBitir();if(!kitGelis)return;kitGelis=false;if(!kitElde&&!kitMesgulMu())kitGit()}
  window.addEventListener('scroll',function(){if(kitGelis&&Math.abs((window.scrollY||0)-kitTaban)>8)kitElde=true},{passive:true});
  if(location.hash==='#marka-kit')kitBekleAc();
  window.addEventListener('hashchange',function(){
    if(location.hash!=='#marka-kit'||kitAc.hidden)return;
    if(kitK&&kitK.kok&&!kitK.kok.hidden){kitAc.open=true;kitGit()}else kitBekleAc();
  });
  /* puan 3 inceleme (CLS): satır baştan yerinde durur (yüklenince açılıp listeyi itmez); yalnız modül yoksa ya da kit kapalı/hatalıysa gizlenir */
  if(!(window.smcKit&&typeof window.smcKit.kartKur==='function')){kitAc.hidden=true;kitBekleBitir()}

  /* ---- Araç satırı: tür (ck-seg) + arama + Sırala + Seç + Çöp kutusu. ktux8 (UX-9, Ç3): ≤560'ta satır 1 arama + Sırala ikon düğmesi +
     ⋯ "Diğer" (Seç, Çöp kutusu), satır 2 tür; ≥561'de bugünkü düzen (⋯ gizli, Seç/Çöp satırda) ---- */
  var arac=el('div','vk-arac');
  var turG=el('div','ck-seg vk-tur',null,{role:'radiogroup','aria-label':L('Türe göre süz','Filter by type')});
  SUZ.forEach(function(s){turG.appendChild(el('button',null,s[1],{type:'button',role:'radio','data-deger':s[0],'aria-checked':s[0]==='tumu'?'true':'false',tabindex:s[0]==='tumu'?'0':'-1'}))});
  /* K2: arama sunucuya gider (q, ≤80). Puan 3 (g): sayfa içi "Temizle" kopyası kalktı; temizleme girdinin kendi × düğmesi (type=search), Esc ve boş sonuçtaki "Aramayı temizle" ile */
  var araK=el('div','alan-k vk-ara');
  /* ktux8 (UX-9): büyüteç + yer tutucu her cihazda ("Ad ya da etiket ara"); etiket görsel olarak gizli (ck-gizli, label korunur);
     "/" ipucu kutunun sağ ucunda ck-kbd — yalnız fiziksel klavyede ((hover:hover) and (pointer:fine), CSS), kutu boşken ve odak dışındayken */
  var araI=el('input','kutu',null,{type:'search',id:'vk-ara',maxlength:'80',autocomplete:'off',spellcheck:'false',enterkeyhint:'search','aria-keyshortcuts':'/',placeholder:L('Ad ya da etiket ara','Search name or tag')});
  var araIkon=ikon('ara');araIkon.setAttribute('class','ikon vk-ara__ikon');
  ekle(araK,el('label','ck-gizli',L('Ara: ad veya etiket','Search: name or tag'),{'for':'vk-ara'}),ekle(el('div','vk-ara__satir'),araIkon,araI,el('kbd','ck-kbd vk-ara__kbd','/',{'aria-hidden':'true'})));
  /* K2: Sırala (ck-acilir; seçili öğe aria-pressed) — sunucu yankılamazsa (eski worker) gizlenir */
  var siraA=el('div','ck-acilir vk-sirala');
  var siraB=el('button','btn btn-cizgi btn-kucuk',null,{type:'button',id:'vk-sirala-ac','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'vk-sirala-panel','aria-expanded':'false'});
  /* ktux8: ≤560'ta yalnız ikon (44 × 44); erişilebilir ad görünen metinle aynı "Sırala: En yeni" (siraGuncelle) */
  var siraMetin=el('span','vk-sirala__metin');ekle(siraB,ikon('sirala'),siraMetin);
  var siraP=el('div','ck-acilir__panel ck-acilir__panel--sol vk-sirala__panel',null,{id:'vk-sirala-panel'});siraP.hidden=true;
  var siraL=el('ul','ck-acilir__liste',null,{'aria-label':L('Sırala','Sort')});
  SIRA.forEach(function(s){siraL.appendChild(ekle(el('li'),el('button','ck-acilir__oge',s[1],{type:'button','data-sirala':s[0],'aria-pressed':s[0]==='yeni'?'true':'false'})))});
  ekle(siraA,siraB,ekle(siraP,siraL));
  /* ktux1 inceleme: sabit hizalama 600–960 px'te taşıyordu (düğme sağ kenara yakın). Panel açılınca (kit tıklamasından sonra, kabarcıkta)
     sola açılmaya yer varsa --sol kalır; yoksa ve sağa hizalamaya yer varsa kit varsayılanı (sağ kenar hizası) kullanılır */
  function siraYerlestir(){
    if(siraP.hidden||typeof siraA.getBoundingClientRect!=='function')return;
    var r=siraA.getBoundingClientRect(),w=siraP.offsetWidth,vw=d.documentElement.clientWidth||window.innerWidth,m=8;
    siraP.classList.toggle('ck-acilir__panel--sol',r.left+w<=vw-m||r.right-w<m&&vw-r.left>=r.right);
  }
  siraA.addEventListener('click',siraYerlestir);
  window.addEventListener('resize',siraYerlestir);
  var secKipB=el('button','btn btn-cizgi btn-kucuk',L('Seç','Select'),{type:'button',id:'vk-sec-kip','aria-pressed':'false'});secKipB.hidden=true;
  /* K2: çöp kutusu görünümüne geçiş (adet rozeti; erişilebilir ad "Çöp kutusu (n)") */
  var copB=el('button','btn btn-cizgi btn-kucuk vk-cop-ac',null,{type:'button',id:'vk-cop-ac'});copB.hidden=true;
  var copRozet=el('span','ck-rozet vk-cop-ac__rozet',null,{'aria-hidden':'true'});
  ekle(copB,el('span',null,L('Çöp kutusu','Trash')),copRozet);
  var aracSag=ekle(el('div','vk-arac__sag'),secKipB,copB);
  /* ktux8 (Ç3): ≤560'ta Seç ve Çöp kutusu araç satırındaki ⋯ "Diğer" menüsünde (kit data-ck-acilir-liste: ↓/↑ öğeler, Esc odağı geri
     verir). Öğeler asıl düğmelerin görünürlüğünü, basılı hâlini ve çöp sayısını aynalar (digerEsle); ≥561'de menü gizli (CSS) */
  var digerA=el('div','ck-acilir vk-diger');digerA.hidden=true;
  var digerB=el('button','btn btn-cizgi btn-kucuk',null,{type:'button',id:'vk-diger-ac','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'vk-diger-panel','aria-expanded':'false','aria-label':L('Diğer','More')});
  digerB.appendChild(ikon('daha'));
  var digerP=el('div','ck-acilir__panel ck-acilir__panel--sol vk-diger__panel',null,{id:'vk-diger-panel'});digerP.hidden=true;
  var digerSec=el('button','ck-acilir__oge',L('Seç','Select'),{type:'button','data-diger':'sec','aria-pressed':'false'});
  var digerCop=el('button','ck-acilir__oge',null,{type:'button','data-diger':'cop'});
  var digerCopRozet=el('span','ck-rozet vk-cop-ac__rozet',null,{'aria-hidden':'true'});
  ekle(digerCop,el('span',null,L('Çöp kutusu','Trash')),digerCopRozet);
  var digerSecLi=ekle(el('li'),digerSec),digerCopLi=ekle(el('li'),digerCop);
  ekle(digerA,digerB,ekle(digerP,ekle(el('ul','ck-acilir__liste',null,{'aria-label':L('Diğer','More')}),digerSecLi,digerCopLi)));
  /* Sırala ile aynı yerleşim: sola açılmaya yer yoksa (≤560'ta düğme sağ kenarda) kit varsayılanı sağ kenar hizası */
  function digerYerlestir(){
    if(digerP.hidden||typeof digerA.getBoundingClientRect!=='function')return;
    var r=digerA.getBoundingClientRect(),w=digerP.offsetWidth,vw=d.documentElement.clientWidth||window.innerWidth,m=8;
    digerP.classList.toggle('ck-acilir__panel--sol',r.left+w<=vw-m||r.right-w<m&&vw-r.left>=r.right);
  }
  digerA.addEventListener('click',digerYerlestir);
  window.addEventListener('resize',digerYerlestir);
  ekle(arac,turG,araK,siraA,digerA,aracSag);
  /* K2: kota dolu yönlendirmesi (kota çubuğu dolu ya da 409 kota). Kota yalnız çöp dışı dosyaları sayar: silmek yer açar,
     çöpü boşaltmak açmaz. Bu yüzden eylem çöpe değil, boyuta göre sıralı ana listeye götürür (Sırala ile aynı destek koşulu). */
  var kotaYon=el('div','vk-kota-yon',null,{id:'vk-kota-yon'});kotaYon.hidden=true;
  var kotaYonB=el('button','btn btn-cizgi btn-kucuk',L('Büyük dosyaları göster','Show largest files'),{type:'button',id:'vk-kota-buyuk'});
  ekle(kotaYon,el('p',null,KOTA_DOLU_M),kotaYonB);

  /* ---- Seç kipi alt çubuğu (yapışkan) ----
     ktux12 (UX-11): ≤560'ta tek satır ≤64 px — "2 seçildi" · çöp ikonu + sayı (tehlike; ad "Çöp kutusuna taşı (2)") · ⋯ (Tümünü seç /
     Seçimi temizle; kit data-ck-acilir-liste, panel yukarı açılır) · × (ad "Vazgeç"). ≥561'de metinli düğmeler (⋯ gizli, C). */
  /* ktux11b inceleme (B1/B2): çubuk hidden özniteliğiyle değil sınıfla açılır (C: .vk-secbar:not(.vk-secbar--acik) display:none). Kabuk
     CSS'indeki :has(…[hidden]) kuralları yüzünden her hidden değişimi kökü (html, body) yeniden eşletir, belgedeki bütün p/label
     (kartta 3 × 120) yeniden hesaplanırdı; sınıf adı hiçbir :has içinde geçmez */
  var secBar=el('div','vk-secbar',null,{id:'vk-secbar',role:'group','aria-label':L('Seçilen dosyalar','Selected files')});
  var secSayi=el('p','vk-secbar__sayi',null,{id:'vk-sec-sayi','aria-live':'polite'});
  var tumB=el('button','btn btn-cizgi btn-kucuk vk-secbar__tum',L('Tümünü seç','Select all'),{type:'button',id:'vk-tum'});
  var topluSil=el('button','btn btn-tehlike btn-kucuk vk-toplu-sil',null,{type:'button',id:'vk-toplu-sil',disabled:''});
  var topluUzun=el('span','vk-toplu-sil__uzun'),topluKisa=el('span','vk-toplu-sil__kisa');
  ekle(topluSil,ikon('cop'),topluUzun,topluKisa);
  var secVaz=el('button','btn btn-cizgi btn-kucuk vk-secbar__vaz',null,{type:'button',id:'vk-sec-vaz','aria-label':L('Vazgeç','Cancel')});
  ekle(secVaz,ikon('kapat'),el('span','vk-secbar__vaz-metin',L('Vazgeç','Cancel')));
  var secDigerA=el('div','ck-acilir vk-secbar__diger');
  var secDigerB=el('button','btn btn-cizgi btn-kucuk',null,{type:'button',id:'vk-sec-diger','data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'vk-sec-diger-panel','aria-expanded':'false','aria-label':L('Diğer','More')});
  secDigerB.appendChild(ikon('daha'));
  var secDigerP=el('div','ck-acilir__panel vk-secbar__panel',null,{id:'vk-sec-diger-panel'});secDigerP.hidden=true;
  var secTumOge=el('button','ck-acilir__oge',L('Tümünü seç','Select all'),{type:'button','data-sec':'tum'});
  var secTemizOge=el('button','ck-acilir__oge',L('Seçimi temizle','Clear selection'),{type:'button','data-sec':'temizle'});
  var secTumLi=ekle(el('li'),secTumOge),secTemizLi=ekle(el('li'),secTemizOge);
  ekle(secDigerA,secDigerB,ekle(secDigerP,ekle(el('ul','ck-acilir__liste',null,{'aria-label':L('Diğer','More')}),secTumLi,secTemizLi)));
  ekle(secBar,secSayi,ekle(el('div','vk-secbar__eylem'),tumB,topluSil,secDigerA,secVaz));

  var durum=el('p','sr',null,{role:'status','aria-live':'polite',id:'vk-durum'});
  var izgara=el('ul','vk-izgara',null,{'aria-label':L('Dosyalar','Files'),id:'vk-izgara'});
  /* ktux5 (Ç1: OZ-1, UX-14, UX-9): boş durum tek kit ck-durum kartı (BL §14). İlk kullanım: ikon · "Kütüphanen boş" · K12 cümlesi ·
     birincil "Dosya seç" (data-birincil: kabuk tek amberi buraya verir; başlıktaki Yükle nötr) + ikincil "Marka kitini kur".
     Arama/süzgeç boşu: aynı kart, metin aynı (başlık satırında), ikincil "Aramayı temizle" / "Süzgeci temizle". */
  var bos=el('div','sheet ck-durum vk-bos',null,{id:'vk-bos'});bos.hidden=true;
  var bosIkon=el('span','ck-durum__ikon',null,{'aria-hidden':'true'});
  var bosBas=el('h2','ck-durum__baslik',null,{id:'vk-bos-b'});
  var bosMetin=el('p','ck-durum__metin',L('Logonu ve ürün görsellerini bir kez yükle; araçlarda buradan seçersin.','Upload your logo and product images once; pick them from here in the tools.'));
  var bosSec=el('button','btn btn-ana',L('Dosya seç','Choose files'),{type:'button',id:'vk-bos-sec','data-birincil':''});
  bosSec.insertBefore(ikon('yukari'),bosSec.firstChild);
  var bosKit=el('button','btn btn-cizgi',L('Marka kitini kur','Set up your brand kit'),{type:'button',id:'vk-bos-kit'});
  var bosT=el('button','btn btn-cizgi btn-kucuk vk-bos-temizle',L('Aramayı temizle','Clear search'),{type:'button'});bosT.hidden=true;
  var bosSuzT=el('button','btn btn-cizgi btn-kucuk vk-bos-temizle',L('Süzgeci temizle','Clear filter'),{type:'button',id:'vk-bos-suz'});bosSuzT.hidden=true;
  var bosEylem=ekle(el('div','ck-durum__eylem'),bosSec,bosKit,bosT,bosSuzT);
  ekle(bos,bosIkon,bosBas,bosMetin,bosEylem);
  /* ktux5: boş kütüphanede çöp bağlantısı kartın altına taşınır — çöp sayısı geç gelince (VC.durumAl) üstte satır açılıp kartı itmez (CLS) */
  var bosCop=el('div','vk-bos-cop');bosCop.hidden=true;
  var bosDuyuru='',bosKip='',kitBekle=false;
  var dahaB=el('button','btn btn-cizgi',L('Daha fazla göster','Show more'),{type:'button',id:'vk-daha'});dahaB.hidden=true;
  /* ktux4 (UX-5, OZ-KP): üç durum kartı kit iskeletinde (BL §14 ck-durum: ikon · başlık · metin · eylem). Kapalı (404) kart artık
     çıkmaz değil: ikincil "Genel bakış" (ray adı). Kilit metni, "Pro’da var" rozeti ve "Planını yükselt" bağı aynen. */
  function durumIkon(ad){return ekle(el('span','ck-durum__ikon',null,{'aria-hidden':'true'}),ikon(ad))}
  var kapaliK=el('div','sheet ck-durum vk-durum',null,{id:'vk-kapali'});kapaliK.hidden=true;
  ekle(kapaliK,durumIkon('saat'),el('h2','ck-durum__baslik',L('Kütüphane henüz açık değil','The library is not open yet')),
    el('p','ck-durum__metin',L('Bu özellik hesabında kademeli olarak açılıyor. Açıldığında logolarını, görsellerini, videolarını ve PDF’lerini burada saklayabileceksin.',
      'This feature is rolling out gradually. Once it is on, you can keep your logos, images, videos and PDFs here.')),
    ekle(el('div','ck-durum__eylem'),el('a','btn btn-cizgi',L('Genel bakış','Overview'),{href:EN?'/en/overview':'/genel-bakis',id:'vk-kapali-don'})));
  /* puan 3 inceleme: kilit kartı canlı bölge değil (metni durum satırı bir kez duyurur); odak gizlenen alandaysa başlığa taşınır */
  var kilitK=el('div','sheet ck-kilit-kart ck-durum ck-durum--kilit vk-durum',null,{id:'vk-kilit'});kilitK.hidden=true;
  var kilitBas=el('h2','ck-durum__baslik',L('Kütüphane Pro ve Enterprise planlarında','The library is on the Pro and Enterprise plans'),{id:'vk-kilit-b',tabindex:'-1'});
  ekle(kilitK,durumIkon('kilit'),kilitBas,
    ekle(el('p'),el('span','ck-rozet ck-rozet--bilgi',L('Pro’da var','Available on Pro'))),
    el('p','ck-durum__metin',L('Logolarını, firma görsellerini, videolarını ve PDF’lerini tek yerde saklamak ve içeriklerinde kullanmak için planını yükselt.',
      'Upgrade your plan to keep your logos, company images, videos and PDFs in one place and use them in your content.')),
    ekle(el('p','ck-yukselt ck-durum__eylem'),el('a','ck-yukselt__bag',L('Planını yükselt','Upgrade your plan'),{href:EN?'/en/pricing':'/fiyatlar','data-ck-yukselt':'','data-birincil-yedek':''})));
  /* Puan turu (f11): liste yüklenemezse hesap hata ekranı yerine sayfa içi kart + Yeniden dene (ana liste ve çöp aynı kart).
     ktux4: ck-durum--hata; metin V.hataMesaj, kod ayrı ck-durum__kod satırında (metne "(Kod: n)" eklenmez) */
  var hataK=el('div','sheet ck-durum ck-durum--hata vk-durum',null,{id:'vk-hata'});hataK.hidden=true;
  var hataBas=el('h2','ck-durum__baslik',L('Dosyalar yüklenemedi','Couldn’t load your files'),{tabindex:'-1',id:'vk-hata-b'});
  var hataM=el('p','ck-durum__metin',null,{id:'vk-hata-m'});
  var hataT=el('button','btn btn-ana',L('Yeniden dene','Try again'),{type:'button',id:'vk-hata-tekrar','aria-describedby':'vk-hata-m'});
  var hataKod=el('p','ck-durum__kod',null,{id:'vk-hata-kod'});hataKod.hidden=true;
  ekle(hataK,durumIkon('uyari'),hataBas,hataM,ekle(el('div','ck-durum__eylem'),hataT),hataKod);
  var hataNe='ana';
  var ana=el('div','vk-ana'),kitK=null;
  /* kt2ux6 (HI-9): klavyeyle 50 kartı tek tek geçmeden listenin sonuna — araç satırının son durağı, yalnız odakta görünür (kit ck-atla).
     Hedef "Daha fazla göster"; o yoksa listenin altındaki sonuç satırı (yalnız odaktayken görünür). Görünen kart yokken bağlantı yok */
  var atlaA=el('a','ck-atla vk-atla',L('Dosya listesinin sonuna geç','Skip to end of file list'),{href:'#vk-daha'});atlaA.hidden=true;
  arac.appendChild(atlaA);
  var sonP=el('p','sr vk-son',null,{id:'vk-son',tabindex:'-1'});
  atlaA.addEventListener('click',function(e){e.preventDefault();
    if(!dahaB.hidden){dahaB.focus();return}
    sonP.textContent=L('Listenin sonu. ','End of list. ')+sonucMetni(gorunen().length);sonP.focus()});
  /* pencere değişince odak sonP'de kalır: metin silinmez (dönünce boş öğede kalınmasın) */
  sonP.addEventListener('blur',function(){if(d.activeElement!==sonP)sonP.textContent=''});
  /* odaktaki bağlantı gizlenirken odak body'ye düşmez: arama kutusuna, o kullanılamıyorsa başlığa */
  function atlaGizle(g){
    if(atlaA.hidden===g)return;
    if(g&&d.activeElement===atlaA){if(gorunurMu(araI)&&!araI.disabled)araI.focus();else odakYedek()}
    atlaA.hidden=g;
  }
  ekle(ana,bas,kotaYon,kitAc,arac,izgara,bos,bosCop,dahaB,sonP,secBar);

  /* ---- K2: Çöp kutusu görünümü (sayfa içi; /kutuphane?cop=1, /en/library?trash=1) ----
     ktux13 (UX-13): tek başlık — çöpte sayfanın h1'i "Çöp kutusu" olur (giriş cümlesi gizli, belge başlığının ilk parçası aynı ad),
     üstünde küçük "← Kütüphane" geri bağlantısı (gerçek href; düz tıklama sayfa içinde ana görünüme döner). Açıklama tek satır:
     30 gün cümlesi + çöp kotası aynı satırda ince ek (metin aynen) [hak/ödeme]. h1 yoksa (beklenmez) görünüm kendi başlığını taşır. */
  var sayfaH1=$('#h-kutuphane'),sayfaGiris=sayfaH1&&sayfaH1.parentNode?$('.giris-p',sayfaH1.parentNode):null;
  var h1Metin=sayfaH1?sayfaH1.textContent:'',belgeAd=d.title;
  var copBas=sayfaH1||el('h2','vk-h2',L('Çöp kutusu','Trash'),{id:'vk-cop-b',tabindex:'-1'});
  var copK=el('section','vk-copk',null,{id:'vk-copk','aria-labelledby':copBas.id});copK.hidden=true;
  /* inceleme 4: ok süs (aria-hidden) — ekran okuyucu "sol ok" demez, bağlantı adı yalnız "Kütüphane"; görünen metin "← Kütüphane" */
  var copDon=ekle(el('a',null,null,{href:EN?'/en/library':'/kutuphane',id:'vk-cop-don'}),el('span','vk-cop-geri__ok','←',{'aria-hidden':'true'}),el('span',null,L('Kütüphane','Library')));
  var copGeri=ekle(el('p','vk-cop-geri'),copDon);copGeri.hidden=true;
  if(sayfaH1)sayfaH1.parentNode.insertBefore(copGeri,sayfaH1);
  var copKotaM=el('span','vk-copk__kota',null,{id:'vk-cop-kota'});copKotaM.hidden=true;
  var copArac=el('div','vk-arac vk-copk__arac');
  var copMesaj=el('p','vk-cop-mesaj',null,{role:'status'});copMesaj.hidden=true;
  var copListe=el('ul','vk-cop-liste',null,{id:'vk-cop-liste','aria-label':L('Çöp kutusundaki dosyalar','Files in the trash')});
  var copBos=el('p','vk-bos giris-p',null,{id:'vk-cop-bos'});copBos.hidden=true;
  var copBosT=el('button','btn btn-cizgi btn-kucuk vk-bos-temizle',L('Aramayı temizle','Clear search'),{type:'button'});copBosT.hidden=true;
  var copDaha=el('button','btn btn-cizgi vk-cop-daha',L('Daha fazla göster','Show more'),{type:'button',id:'vk-cop-daha'});copDaha.hidden=true;
  var copBosalt=el('button','btn btn-tehlike',L('Çöp kutusunu boşalt','Empty trash'),{type:'button',id:'vk-cop-bosalt'});copBosalt.hidden=true;
  ekle(copK,sayfaH1?null:ekle(el('div','vk-copk__bas'),copBas,copGeri),
    ekle(el('p','ince vk-copk__not'),el('span',null,L('Çöp kutusundaki dosyalar 30 gün sonra kalıcı olarak silinir.','Files in the trash are deleted permanently after 30 days.')),copKotaM),
    copArac,copMesaj,copListe,copBos,copBosT,copDaha,ekle(el('div','vk-copk__alt'),copBosalt));
  /* ktux13: başlık, giriş cümlesi, belge başlığı ve geri bağlantısı yalnız çöp görünümü ekrandayken (kilit/kapalı kartında Kütüphane) */
  function baslikAyarla(){
    var cop=S.gorunum==='cop'&&kilitK.hidden&&kapaliK.hidden;
    if(sayfaH1)sayfaH1.textContent=cop?L('Çöp kutusu','Trash'):h1Metin;
    copGeri.hidden=!cop;
    /* kt2ux2 (UX-1): giriş cümlesi yalnız dosya varken — boş kart, kilit, kapalı ve hata kartı kendi cümlesini söyler */
    if(sayfaGiris)sayfaGiris.hidden=cop||bosKip==='ilk'||!kilitK.hidden||!kapaliK.hidden||!hataK.hidden;
    if(belgeAd)d.title=cop?L('Çöp kutusu','Trash')+' · '+belgeAd:belgeAd;
  }
  ekle(kok,kapaliK,kilitK,hataK,durum,ana,copK);
  var CK=window.ck;
  if(CK&&typeof CK.baslat==='function')CK.baslat(ana);
  else yukB.addEventListener('click',function(){var ac=yukP.hidden;yukP.hidden=!ac;yukB.setAttribute('aria-expanded',ac?'true':'false')});

  /* ---- Yardımcılar ---- */
  function ornekMi(){if(!a.ORNEK)return false;a.bildir(L('Örnek kipte değişiklik kaydedilmez.','Changes are not saved in sample mode.'),'bilgi');return true}
  /* S fazı: plan kilidi kararı — 'acik' | 'kilit' | 'kapali' (bayrak kapalı; liste 404 döner) | 'bilinmiyor' (hak-cip henüz yanıt almadı) */
  function kuKarar(){
    var H=window.smcHak&&window.smcHak.kutuphane;
    if(H&&typeof H==='object'){if(H.acik===true)return 'acik';if(H.kilit===true)return 'kilit';if(H.acik===false)return 'kapali'}
    var s='';try{s=sessionStorage.getItem('smc-kutuphane')||''}catch(e){}
    return s==='1'?'acik':s==='k'?'kilit':'bilinmiyor';
  }
  function proMu(j){return !!j&&j._s===403&&j.error==='plan_required'}
  function kilitGoster(){/* puan 3 (h): durum satırı her durumda güncel */durum.textContent=L('Kütüphane Pro ve Enterprise planlarında.','The library is on the Pro and Enterprise plans.');S.kilit=true;bekleKip(false);var ae=d.activeElement,odak=!!ae&&(ana.contains(ae)||copK.contains(ae)||hataK.contains(ae)||copGeri.contains(ae));kilitK.hidden=false;kapaliK.hidden=true;hataK.hidden=true;ana.hidden=true;copK.hidden=true;baslikAyarla();if(odak)kilitBas.focus()}
  /* Hata kartı: odak listede/sayfa başındaysa (gizlenen alandan BODY'ye düşmesin) kart başlığına taşınır */
  function kodluMesaj(j){j=j||{};var m=V.hataMesaj(j,DIL),H=window.ckHata;return H&&typeof H.metin==='function'&&j._s?H.metin(j._s,m,DIL):m}
  function listeHata(j,ne){
    var ae=d.activeElement,odak=!ae||ae===d.body||ana.contains(ae)||copK.contains(ae)||hataK.contains(ae);
    hataNe=ne;hataM.textContent=V.hataMesaj(j||{},DIL);
    var H=window.ckHata,k=H&&typeof H.kod==='function'&&j?H.kod(j._s):0;hataKod.textContent=k?L('Kod: ','Code: ')+k:'';hataKod.hidden=!k;
    kapaliK.hidden=true;kilitK.hidden=true;ana.hidden=true;copK.hidden=true;hataK.hidden=false;baslikAyarla();
    durum.textContent=L('Dosyalar yüklenemedi.','Couldn’t load your files.');
    if(odak)hataBas.focus();
  }
  hataT.addEventListener('click',function(){
    if(a.bosMu(hataT))return;var bit=a.mesgul(hataT,L('Yükleniyor…','Loading…'));
    if(kitGelis&&hataNe!=='cop'&&location.hash==='#marka-kit')kitBekleAc();/* kt2ux4: geliş yeniden denemede sürer */
    (hataNe==='cop'?copYukle(false):yukleListe(false)).then(function(){bit();
      if(hataK.hidden){var h=hataNe==='cop'?copBas:$('#h-kutuphane');if(h&&!kitAc.contains(d.activeElement))h.focus({focusVisible:false})
      }
    },bit);
  });
  function hataYaz(j){
    if(!j)j={};
    if(proMu(j)){kilitGoster();return}
    if(j._s===401||j._s===403){a.genelHata(j);return}
    if(j._s===409&&j.error==='kota'){kotaYonZorla=true;kotaYon.hidden=false;kotaDoluKip()}
    a.bildir(V.hataMesaj(j,DIL),'hata');
  }
  /* kt2ux2: taşıma hatası toast ile — sayfanın başındaki satır kartları itiyor, aşağı kaydırılmışken de görünmüyordu */
  function tasiHataYaz(j){
    if(j&&(proMu(j)||j._s===401||j._s===403)||!CK||typeof CK.toast!=='function'){if(j)hataYaz(j);else a.bildir(V.metin('genel',DIL),'hata');return}
    CK.toast({metin:j?V.hataMesaj(j,DIL):V.metin('genel',DIL),tur:'hata'});
  }
  function kotaCiz(){
    var k=S.kota;if(!k){kotaMetin.textContent='';return}
    kotaMetin.textContent=V.kotaYaz(k,DIL);
    var oran=k.bayt_max?Math.min(100,Math.round(k.bayt/k.bayt_max*100)):0;
    kotaCubuk.setAttribute('value',String(oran));
    var dolu=oran>=90||!!(k.adet_max&&k.adet>=k.adet_max);
    kotaSatir.classList.toggle('vk-kota--dolu',dolu);
    kotaYon.hidden=!(oran>=100||(k.adet_max&&k.adet>=k.adet_max))&&!kotaYonZorla;
    kotaDoluKip();
  }
  /* ktux8 (UX-12) [hak/ödeme]: kota kutusu görünürken (kota dolu ya da 409 kota) Yükle birincil değil (btn-cizgi; pasif değil, açınca
     panelin başında aynı kota metni), birincil "Büyük dosyaları göster" (data-birincil; kabuk tek amberi verir). Metinler aynen. */
  var kotaDoluSon=false;
  function kotaDolu(){return !kotaYon.hidden}
  function kotaDoluKip(){
    var dolu=kotaDolu();if(dolu===kotaDoluSon)return;kotaDoluSon=dolu;
    yukB.classList.toggle('btn-ana',!dolu);yukB.classList.toggle('btn-cizgi',dolu);
    kotaYonB.classList.toggle('btn-ana',dolu);kotaYonB.classList.toggle('btn-cizgi',!dolu);
    /* ktux9: kaydedilmemiş kit varken birincil kitteki Kaydet düğmesi (YOL §2 sıra: kit kirli > Yükle paneli > boş > kota) */
    if(dolu&&!kitOnde())kotaYonB.setAttribute('data-birincil','');else kotaYonB.removeAttribute('data-birincil');
    yukKota.hidden=!dolu;
    if(dolu)sec.setAttribute('aria-describedby','vk-yukle-kota');else sec.removeAttribute('aria-describedby');
    /* panel açıksa paneldeki "Dosya seç"in birincilliği de kota durumuna uyar (panelBirincil ile aynı kural) */
    var ac=!dolu&&!kitOnde()&&kuyrukL.hidden&&yukB.getAttribute('aria-expanded')==='true';
    if(ac)sec.setAttribute('data-birincil','');else sec.removeAttribute('data-birincil');
    if(typeof window.smcBirincil==='function')window.smcBirincil();
  }
  /* ---- ktux9: marka kiti bağı (varlik-kit.js f2 kartı) ---- */
  var KIT_COP_M=L('Marka kitinden de kalktı; geri alırsan döner.','It was also removed from your brand kit; undo to bring it back.');
  /* kirli kit: birincil sırası yeniden (kota/panel işaretleri kalkar ya da döner) + çıkış uyarısı (ktux6 işleyicisi) */
  function kitKirliDegisti(v){S.kitKirli=!!v;kotaDoluSon=null;kotaDoluKip();panelBirincil();cikisKoru()}
  /* inceleme (5): kirli kit birincili yalnız kit alanı açıkken öne geçer; kapanınca Yükle / kota sırası döner (çıkış uyarısı yine S.kitKirli) */
  function kitOnde(){return !!S.kitKirli&&kitAc.open}
  kitAc.addEventListener('toggle',function(){if(kitK&&typeof kitK.birincil==='function')kitK.birincil();kotaDoluSon=null;kotaDoluKip();panelBirincil()});
  function kitTazele(ids){if(kitK&&typeof kitK.tazele==='function')kitK.tazele(ids)}
  /* kayıtlı kit logosu olan kartta küçük resmin köşesinde nötr rozet (ızgarayı itmez; kart içinde mutlak) */
  function kitRozet(li,var_){
    var r=$('.vk-kit-rozet',li);if(!!r===var_)return;
    if(r){r.remove();return}
    var kk=$('.vk-kucuk',li);li.insertBefore(el('span','ck-rozet vk-kit-rozet',L('Marka kiti','Brand kit')),kk?kk.nextSibling:li.firstChild);
  }
  /* kt2ux4: kitte artık logo varsa özetteki "Marka kitine ekle" kalkar */
  function kitRozetGuncelle(){if(!kitLogoYok())ozetKitGizle();S.kitIds=kitK&&typeof kitK.idler==='function'?kitK.idler():[];var k=new Set(S.kitIds);$$('.vk-kart',izgara).forEach(function(li){if(!li.classList.contains('vk-kart--iskelet'))kitRozet(li,k.has(li.getAttribute('data-id')))})}
  /* seçicideki "Kütüphaneye dosya yükle": sayfa yenilenmez (kaydedilmemiş kit kalır); Yükle paneli açılır, odak "Dosya seç"te */
  function kitYukleAc(){
    if(S.gorunum!=='ana')return;
    if(yukB.getAttribute('aria-expanded')!=='true')yukB.click();
    if(!yukP.hidden&&!sec.hidden)sec.focus();
  }
  /* Çöp kutusu var mı: bilinmiyorsa (null) da "çöpe taşı" denir; ilk silmede eski worker çıkarsa onaylı kalıcı silmeye dönülür */
  function copVar(){return !!VC&&VC.destek()!==false}
  var kotaYonZorla=false;
  function copSayac(){
    var od=d.activeElement===copB,var_=!!VC&&(VC.destek()===true||!!a.ORNEK);copB.hidden=!var_;
    if(var_){
      /* ktux1: sayı nötr rozette; çöp boşken rozet yok, erişilebilir ad yalnız "Çöp kutusu" */
      var n=a.ORNEK?ornekCopSay:VC.adet();copRozet.textContent=n?String(n):'';copRozet.hidden=!n;
      copB.setAttribute('aria-label',n?L('Çöp kutusu ('+n+')','Trash ('+n+')'):L('Çöp kutusu','Trash'));
      /* ktux5: boş kütüphanede yalnız çöpte dosya varken görünür (silinen dosyaya giden yol kaybolmaz) */
      if(bosKip==='ilk'&&!n)copB.hidden=true;
    }
    aracBos();digerEsle();
    if(od&&copB.hidden)odakYedek();
  }
  /* ktux5: boş kütüphanede araç satırı (tür, arama, Sırala, Seç) hiç yer tutmaz; çöp bağlantısı kartın altındaki satırda */
  function aracBos(){arac.hidden=bosKip==='ilk';bosCop.hidden=bosKip!=='ilk'||copB.hidden}
  /* ktux8: ⋯ "Diğer" öğeleri asıl Seç / Çöp kutusu düğmelerini aynalar (görünürlük, basılı hâl, sayı ve erişilebilir ad); ikisi de
     yoksa ⋯ gizlenir (açık panel kapanır, odak içindeyse yedeğe) */
  function digerEsle(){
    digerSecLi.hidden=secKipB.hidden;digerSec.setAttribute('aria-pressed',secKipB.getAttribute('aria-pressed')==='true'?'true':'false');
    digerCopLi.hidden=copB.hidden||bosKip==='ilk';
    if(digerCopRozet.textContent!==copRozet.textContent)digerCopRozet.textContent=copRozet.textContent;digerCopRozet.hidden=copRozet.hidden;
    var al=copB.getAttribute('aria-label');if(al)digerCop.setAttribute('aria-label',al);else digerCop.removeAttribute('aria-label');
    var yok=digerSecLi.hidden&&digerCopLi.hidden,od=yok&&!digerA.hidden&&digerA.contains(d.activeElement);
    if(yok&&!digerP.hidden){digerP.hidden=true;digerB.setAttribute('aria-expanded','false')}
    digerA.hidden=yok;
    if(od)odakYedek();
  }
  /* ktux8: görünür (CSS ile gizlenmemiş) düğme; ≤560'ta Seç/Çöp satırda değil, odak ⋯ düğmesine döner */
  function gorunurMu(x){return !!x&&!x.hidden&&(typeof x.getClientRects!=='function'||x.getClientRects().length>0)}
  function secDonus(){return gorunurMu(secKipB)?secKipB:gorunurMu(digerB)?digerB:null}
  /* ktux12: Seç kipi açılınca odak çubuğun ilk görünen seçim denetimine — ≥561 "Tümünü seç", ≤560 ⋯ (Tümünü seç / Seçimi temizle) */
  function secIlk(){return gorunurMu(tumB)?tumB:gorunurMu(secDigerB)?secDigerB:secVaz}
  function copOdak(){var h=gorunurMu(copB)?copB:gorunurMu(digerB)?digerB:null;if(h)h.focus();else odakYedek()}
  /* ktux8: ≤560'ta tür süzgeci araç satırının sonunda (satır 2; DOM sırası görünen sırayla aynı, odak sırası da), ≥561'de başında */
  function aracDuzen(){
    var od=turG.contains(d.activeElement)?d.activeElement:null;
    if(dar()){if(arac.lastChild!==turG)arac.appendChild(turG)}else if(arac.firstChild!==turG)arac.insertBefore(turG,arac.firstChild);
    if(od&&d.activeElement!==od)od.focus();
  }
  /* K2: sunucu q/sirala'yı yankıladıysa (arama()===true) liste zaten süzülmüş ve sıralıdır; değilse yüklenenler istemcide süzülür */
  function sunucuAra(){return !!VC&&!a.ORNEK&&VC.arama()!==false}
  function sunucuSuzdu(){return !!VC&&!a.ORNEK&&VC.arama()===true}
  function eslesir(v){var q=S.ara;return !q||(str(v.ad)+' '+str(v.etiket)).toLocaleLowerCase('tr').indexOf(q)>=0}
  /* K-sira: sunucunun Türk alfabesi sıra anahtarının birebir ikizi (form-worker/src/varlik.js AD_SIRA + adAnahtar; testle eşlenir).
     Türkçe harf = alfabede önceki ASCII harf + DEL (ç → c\x7f), â/î/û temel harf, ayrışık (NFD) yazım da aynı; sonra yalnız ASCII
     küçültme. TR: I/Î → ı; EN: I/Î → i (sunucu dil=en). Türk alfabesi dışı aksanlı harfler (é, É …) eşlenmez (bilinen sınır). */
  var AD_SIRA_TR=[['I\u0307','i'],['i\u0307','i'],['I\u0302','h\x7f'],['i\u0302','i'],['A\u0302','a'],['a\u0302','a'],['U\u0302','u'],['u\u0302','u'],['C\u0327','c\x7f'],['c\u0327','c\x7f'],['G\u0306','g\x7f'],['g\u0306','g\x7f'],['O\u0308','o\x7f'],['o\u0308','o\x7f'],['S\u0327','s\x7f'],['s\u0327','s\x7f'],['U\u0308','u\x7f'],['u\u0308','u\x7f'],['\u0130','i'],['\u00ce','h\x7f'],['I','h\x7f'],['\u0131','h\x7f'],['\u00ee','i'],['\u00c2','a'],['\u00e2','a'],['\u00db','u'],['\u00fb','u'],['\u00c7','c\x7f'],['\u00e7','c\x7f'],['\u011e','g\x7f'],['\u011f','g\x7f'],['\u00d6','o\x7f'],['\u00f6','o\x7f'],['\u015e','s\x7f'],['\u015f','s\x7f'],['\u00dc','u\x7f'],['\u00fc','u\x7f']];
  var AD_SIRA=DIL==='en'?AD_SIRA_TR.map(function(r){return r[1]==='h\x7f'&&r[0]!=='\u0131'?[r[0],'i']:r}):AD_SIRA_TR;
  /* adAnahtar: tablo + yalnız ASCII A-Z küçültme (SQLite lower() ikizi); I zaten tabloda ı (TR) ya da i (EN) oldu */
  function adAnahtar(s){var a=str(s);for(var i=0;i<AD_SIRA.length;i++)a=a.split(AD_SIRA[i][0]).join(AD_SIRA[i][1]);return a.replace(/[A-Z]/g,function(h){return String.fromCharCode(h.charCodeAt(0)+32)})}
  /* D1 TEXT karşılaştırması UTF-8 bayt (= kod noktası) sırası: UTF-16 birimleri vekil çiftler kod noktası sırasına göre düzeltilir; eşitse id */
  function kn(c){return c>=0xe000?c-0x800:c>=0xd800?c+0x2000:c}
  function adKarsilastir(x,y){var a=adAnahtar(x.ad),b=adAnahtar(y.ad),n=Math.min(a.length,b.length);for(var i=0;i<n;i++){var p=kn(a.charCodeAt(i)),q=kn(b.charCodeAt(i));if(p!==q)return p-q}return a.length-b.length||(Number(x.id)||0)-(Number(y.id)||0)}
  function yereldeSirala(dz){
    var k=S.sirala;if(k==='yeni')return dz;
    dz=dz.slice();
    if(k==='eski')dz.reverse();
    else if(k==='ad')dz.sort(adKarsilastir);
    else if(k==='boyut')dz.sort(function(x,y){return (Number(y.boyut)||0)-(Number(x.boyut)||0)});
    return dz;
  }
  function suz(dz){return sunucuSuzdu()?dz:yereldeSirala(dz.filter(eslesir))}
  /* kt2ux2 (HI-1, HI-9): iyimser silme / Geri al. islem: id → {tur:'git'|'gel', v, no}. no, işlem sürerken Infinity, bitince o anki
     istekNo: ondan önce istenmiş (bayat) liste yanıtı silineni geri getirmez, geri alınanı düşürmez (listeUzlas). Silinen dosya yanıt
     gelene kadar S.ogeler'de kalır, yalnız görünmez — hata dönerse aynı yerde yeniden görünür ("Ada göre" ve aramada da) */
  var islem=new Map();
  function gizliMi(id){var e=islem.get(id);return !!e&&e.tur==='git'}
  function kalir(v){return !gizliMi(str(v.id))}
  function gorunen(){return suz(S.ogeler).filter(kalir)}
  /* ktux6 inceleme (#1): bu sekmede yüklemesi düşen ve yarım satırı silinemeyen id'ler süren sayılmaz ("Yarım kaldı" + Çöpe taşı) */
  var dusen=new Set();
  function surenK(v){return surenMi(v)&&!dusen.has(str(v.id))}
  function secilir(v){return !surenK(v)}
  /* ktux12 (VE-5): daha fazla sayfa varken (S.sonraki) "Tümünü seç" yalnız görünenleri seçer ve bunu söyler */
  function tumMetin(gor){return S.sonraki?L('Görünen '+gor.length+' dosyayı seç','Select the '+gor.length+' shown'):L('Tümünü seç','Select all')}
  var topluMesgul=false;
  /* ktux11b inceleme (B2): metinler yalnız değişince yazılır — textContent her yazımda düğüm ekleyip çıkarır; kabuk CSS'indeki
     :has(…:empty / :nth-of-type) kuralları yüzünden bu, kökü (html, body) yeniden eşletip belgedeki bütün p/label'ı hesaplatıyordu */
  function seciliGuncelle(){
    var n=S.secili.size,gor=gorunen().filter(secilir),m=L(n+' seçildi',n+' selected');
    if(secSayi.textContent!==m)secSayi.textContent=m;
    var hepsi=gor.length>0&&gor.every(function(v){return S.secili.has(str(v.id))});
    m=hepsi?L('Seçimi temizle','Clear selection'):tumMetin(gor);if(tumB.textContent!==m)tumB.textContent=m;
    /* ⋯ öğeleri: hepsi seçiliyken "Tümünü seç" yok, seçim yokken "Seçimi temizle" yok; ikisi de yoksa ⋯ gizli */
    m=tumMetin(gor);if(secTumOge.textContent!==m)secTumOge.textContent=m;secTumLi.hidden=hepsi||!gor.length;secTemizLi.hidden=!n;
    var secYok=secTumLi.hidden&&secTemizLi.hidden;
    /* ktux12 inceleme (#7): panel kitin kendi kapatmasıyla kapanır (elle hidden kitin açık panel kaydını eski bırakır, ⋯ yeniden görününce ilk tık boşa gider) */
    if(secYok&&!secDigerP.hidden){if(secDigerA.contains(d.activeElement))secVaz.focus();if(!secDigerP.hidden){secDigerB.click();if(!secDigerP.hidden){secDigerP.hidden=true;secDigerB.setAttribute('aria-expanded','false')}}}
    secDigerA.hidden=secYok;
    if(!topluMesgul){
      var tm=(copVar()?L('Çöp kutusuna taşı','Move to trash'):L('Sil','Delete'))+' ('+n+')';
      if(topluUzun.textContent!==tm)topluUzun.textContent=tm;if(topluKisa.textContent!==String(n))topluKisa.textContent=String(n);topluSil.setAttribute('aria-label',tm);
    }
    if(n)topluSil.removeAttribute('disabled');else topluSil.setAttribute('disabled','');
    secBar.classList.toggle('vk-secbar--acik',S.secKip);
    secKipB.hidden=!S.ogeler.some(kalir)&&!S.secKip;
    digerEsle();
  }

  /* Küçük resimler görünür olunca yüklenir */
  var gozcu=typeof IntersectionObserver==='function'?new IntersectionObserver(function(ks){
    ks.forEach(function(k){if(k.isIntersecting){gozcu.unobserve(k.target);resimYukle(k.target)}});
  },{rootMargin:'200px'}):null;
  /* ktux11 (HI-6a): küçük resimler ızgara değişiminde bırakılmaz (tür süzgeci Video → Tümü onları yeniden istemez). Bu sayfanın
     kullandığı küçük resimler en son kullanılana göre izlenir (kucukIz); KUCUK_SINIR (V'nin LRU sınırı, 200) aşılınca kucukKoru yalnız
     en eski fazlasını bırakır. Ziyaretler arası önbellek yok (K9; pagehide'da V.hepsiniBirak) */
  var KUCUK_SINIR=200,kucukIz=new Map();
  function resimYukle(img){
    var id=img.getAttribute('data-id');if(!id)return;
    kucukIz.delete(id);kucukIz.set(id,1);if(kucukIz.size>KUCUK_SINIR)kucukKoru();
    var k=kucukEksik.get(img);if(k){clearTimeout(k.z);k.z=0;k.yolda=true}
    V.blobUrl(id,true).then(function(u){kucukEksik.delete(img);kucukSira(img,u)},function(e){kucukHata(img,e)});
  }
  function kucukGozle(img){if(gozcu)gozcu.observe(img);else resimYukle(img)}
  /* kt2ux6 (HI-4a): gelen küçük resimler kuyruğa konur, hepsi tek karede yazılır (her resim ayrı yerleşim açmaz). Gizli sekmede kare
     çalışmaz: doğrudan yazılır; kare beklerken sekme gizlenirse kuyruk o an boşalır. O arada sayfadan düşen kartın resmi yazılmaz
     (adresi kucukKoru bırakmış olabilir; yeni kart kendi resmini ister) */
  var kucukKuy=[],kucukKare=0;
  function kucukYaz(){
    if(kucukKare){cancelAnimationFrame(kucukKare);kucukKare=0}
    var l=kucukKuy;kucukKuy=[];
    l.forEach(function(k){if(!k.img.isConnected)return;k.img.src=k.u;k.img.parentNode.classList.add('vk-kucuk--resim')});
  }
  function kucukSira(img,u){
    if(!img.isConnected)return;
    kucukKuy.push({img:img,u:u});
    if(d.hidden||typeof requestAnimationFrame!=='function')kucukYaz();
    else if(!kucukKare)kucukKare=requestAnimationFrame(function(){kucukKare=0;kucukYaz()});
  }
  /* kt2ux6 (HI-6): gelmeyen küçük resim 5 sn ve 30 sn sonra yeniden gözleme alınır (en çok iki kez; ekranda değilse görünür olunca istenir).
     V durum kodunu vermez, bu yüzden 404 ve 401 de aynı sınıra takılır: kart başına en çok 3 istek. 'online' olayında ağ hatasıyla boş
     kalanlar baştan, sunucu hatasında bekleyenler kalan haklarıyla hemen istenir; hakkı bitmiş olan olay başına tek kez istenir (zamanlayıcı kurulmaz). Sayfadan düşen
     kartların zamanlayıcısı her ızgara/çöp çiziminde (kucukEle) ve pagehide'da silinir */
  var KUCUK_ARA=[5000,30000],kucukEksik=new Map();
  function kucukHata(img,e){
    if(!img.isConnected){kucukEksik.delete(img);return}
    var k=kucukEksik.get(img)||{n:0,z:0};kucukEksik.set(img,k);
    k.yolda=false;k.ag=e instanceof TypeError;
    if(k.n<KUCUK_ARA.length)k.z=setTimeout(function(){k.z=0;if(img.isConnected)kucukGozle(img);else kucukEksik.delete(img)},KUCUK_ARA[k.n++]);
  }
  function kucukEle(hepsi){kucukEksik.forEach(function(k,img){if(hepsi===true||!img.isConnected){clearTimeout(k.z);kucukEksik.delete(img)}})}
  window.addEventListener('online',function(){kucukEle();kucukEksik.forEach(function(k,img){
    if(k.ag)k.n=0;
    if(k.yolda)return;
    clearTimeout(k.z);k.z=0;kucukGozle(img)})});
  d.addEventListener('visibilitychange',function(){if(d.hidden&&kucukKuy.length)kucukYaz()});

  /* Menü öğesi: düz düğme (aria-haspopup YOK: kit tıklamada paneli kapatır; odak elle ⋯ düğmesine döner) */
  /* Kart içi kimlikler çizim başına sayaçla benzersiz (id'den türetince "a.b" ile "ab" çakışabilir) */
  var gidNo=0;
  function oge(metin,vk,id,ek){return ekle(el('li'),el('button','ck-acilir__oge'+(ek?' '+ek:''),metin,{type:'button','data-vk':vk,'data-id':id}))}
  /* ktux7 (UX-1): ≤560 iki sütunlu kompakt kart (C ile aynı eşik). Dar ekranda küçük resim önizleme düğmesidir (ayrı Önizle gizli);
     genişte Önizle düğmesi görünür, küçük resim yalnız fare hedefi (tabindex -1 + aria-hidden: aynı eylem iki kez okunmaz/sekmez) */
  var darMq=typeof window.matchMedia==='function'?window.matchMedia('(max-width:560px)'):null;
  function dar(){return !!(darMq&&darMq.matches)}
  /* kartın görünen birincil hedefi (odak dönüşleri): dar ekranda önizleme küçük resmi ya da ⋯ (PDF), genişte Önizle/İndir düğmesi */
  /* ktux11: Seç kipinde kartın hedefi onay kutusu (küçük resim düğmesi o kipte sekme dışı, ⋯ satırı saklı) */
  function birincil(k){if(S.secKip)return $('[data-vk="sec"]',k);return dar()?$('button.vk-kucuk',k)||$('.vk-menu',k):$('.vk-birincil',k)}
  /* ktux11b: gizle (Seç kipi) ya da geniş ekran → sekme dışı + aria-hidden; yalnız değişen öznitelik yazılır (geçişte gereksiz stil işi yok) */
  function kucukErisim(b,gizle){
    if(gizle||!dar()){if(b.getAttribute('tabindex')!=='-1')b.setAttribute('tabindex','-1');if(b.getAttribute('aria-hidden')!=='true')b.setAttribute('aria-hidden','true')}
    else{if(b.hasAttribute('tabindex'))b.removeAttribute('tabindex');if(b.hasAttribute('aria-hidden'))b.removeAttribute('aria-hidden')}
  }
  /* ktux7 (UX-10): video süresi m:ss (saatlikse s:dd:ss); geçersiz/boş süre (WebM'de NULL olabilir) → '' */
  function sureYaz(x){var s=Number(x);if(x==null||x===''||!isFinite(s)||s<=0)return '';s=Math.max(1,Math.round(s));
    var h=Math.floor(s/3600),m=Math.floor(s%3600/60),n=s%60;return (h?h+':'+(m<10?'0':''):'')+m+':'+(n<10?'0':'')+n}
  /* meta tek satır: Tür · süre (video) · boyut · en×boy — veri yoksa parça atlanır.
     kt2ux5 (UX-5): boyut en×boydan önce; satır sığmazsa kesilen parça en×boy olur, boyut okunur kalır */
  function metaYaz(v){var p=[TUR_AD[v.tur]||str(v.tur)],w=Number(v.en),h=Number(v.boy);
    if(v.tur==='video'){var su=sureYaz(v.sure);if(su)p.push(su)}
    p.push(V.boyutYaz(v.boyut,DIL));
    if(v.en!=null&&v.boy!=null&&w>0&&h>0&&isFinite(w)&&isFinite(h))p.push(Math.round(w)+'×'+Math.round(h));
    return p.join(' · ')}
  /* ktux7 (UX-10): göreli tarih — smc-hesap.js goreTarih ile aynı hesap (takvim günü farkı; bugün "Bugün 14:20", dün "Dün", 2–6 gün
     "3 gün önce", 7+ kısa tarih "21 Ara", başka yılsa yıl; gelecek = bugün). Sunucu zamanı zamanMs ile (SQLite UTC). {metin, tam, iso} */
  function goreTarih(x,simdi){try{var t=zamanMs(x);if(!isFinite(t))return null;var dt=new Date(t),b=simdi==null?new Date():new Date(simdi),Lc=EN?'en-GB':'tr-TR',
    n=Math.round((new Date(b.getFullYear(),b.getMonth(),b.getDate())-new Date(dt.getFullYear(),dt.getMonth(),dt.getDate()))/864e5),
    R=typeof Intl.RelativeTimeFormat==='function'?new Intl.RelativeTimeFormat(Lc,{numeric:'auto'}):null,bh=function(y){return y.charAt(0).toLocaleUpperCase(Lc)+y.slice(1)},
    saat=new Intl.DateTimeFormat(Lc,{hour:'2-digit',minute:'2-digit'}).format(dt),m;
    if(R&&n<=0)m=bh(R.format(0,'day'))+' '+saat;else if(R&&n<7)m=n===1?bh(R.format(-1,'day')):new Intl.RelativeTimeFormat(Lc,{numeric:'always'}).format(-n,'day');
    else m=new Intl.DateTimeFormat(Lc,b.getFullYear()===dt.getFullYear()?{day:'numeric',month:'short'}:{day:'numeric',month:'short',year:'numeric'}).format(dt);
    return {metin:m,tam:new Intl.DateTimeFormat(Lc,{day:'numeric',month:'long',year:'numeric'}).format(dt)+' '+saat,iso:dt.toISOString()}}catch(e){return null}}
  function kart(v){
    var hazir=v.durum==='hazir',suren=surenK(v),id=str(v.id),ad=str(v.ad)||L('Adsız dosya','Untitled file');
    var gid=String(++gidNo);
    var li=el('li','vk-kart'+(S.secKip&&S.secili.has(id)?' vk-kart--secili':'')+(suren?' vk-kart--suren':''),null,{'data-id':id});
    /* ktux7: önizlenebilen kartta küçük resim button ("Önizle: {ad}"); PDF ve yarım/süren kartta düğme değil (tıklama indirmez).
       ktux11: kart Seç kipinden bağımsız kurulur; kipte kartSec düğmeyi sekme dışı + aria-hidden yapar (tıklama seçimdir) */
    var onz=hazir&&v.tur!=='pdf';
    var kk=onz?el('button','vk-kucuk vk-kucuk--'+str(v.tur),null,{type:'button','data-vk':'oniz','data-id':id,'aria-label':L('Önizle: ','Preview: ')+ad}):el('div','vk-kucuk vk-kucuk--'+str(v.tur));
    if(onz)kucukErisim(kk);
    kk.appendChild(ikon(IKON[v.tur]?v.tur:'pdf'));
    /* kt2ux5 (UX-2): PDF ve küçük resimsiz videoda simgenin altında uzantı (mime'dan, çevrilmez; tür zaten meta satırında okunur) */
    var uz=v.tur==='pdf'||v.tur==='video'?{'application/pdf':'PDF','video/mp4':'MP4','video/quicktime':'MOV','video/webm':'WEBM'}[str(v.mime)]:'';
    if(uz)kk.appendChild(el('span','vk-uzanti',uz,{'aria-hidden':'true',translate:'no'}));
    if(hazir&&v.kucuk&&!a.ORNEK){
      var img=el('img','vk-kucuk__img',null,{alt:'','data-id':id,decoding:'async',width:'320',height:'320'});
      kk.appendChild(img);kucukGozle(img);
    }
    /* ktux6 (VE-8): süren yükleme nötr "Yükleniyor…"; 15 dakikadan eski hazır olmayan satır "Yarım kaldı" + saatlik temizlik notu (W 24 sa) */
    if(!hazir)kk.appendChild(el('span','ck-rozet vk-yarim'+(suren?'':' ck-rozet--uyari'),suren?L('Yükleniyor…','Uploading…'):L('Yarım kaldı','Incomplete')));
    var g=el('div','vk-govde');
    /* ktux7 (UX-1/UX-10): ad en çok 2 satır (C), tam ad title'da ve metinde; meta tek satır (taşarsa …, tam metin title'da);
       ikinci ince satır göreli tarih (C: yalnız ≥561) */
    var meta=metaYaz(v),gt=goreTarih(v.created_at),tp=null;
    if(gt){tp=el('p','vk-meta vk-tarih');tp.appendChild(el('time',null,gt.metin,{datetime:gt.iso,title:gt.tam}))}
    ekle(g,el('p','vk-ad',ad,{title:ad}),el('p','vk-meta vk-meta--ozet',meta,{title:meta}),tp,
      !hazir&&!suren?el('p','vk-meta',L('24 saat içinde kendiliğinden silinir','Removed automatically within 24 hours')):null);
    var etl=V.etiketAyir(v.etiket).liste;
    /* ktux7 (UX-6, Ç4): ≥561 etiket nötr button.ck-rozet (tıklayınca aramaya yazılır); ≤560 ve dokunmatikte yalnız ilk etiket + "+n" düz metin (C);
       Seç kipinde etiket düğme değil (kart tıklaması seçimdir).
       ktux7 inceleme (#1): etiket düğmesi Tab durağı değil (tabindex -1; fare kısayolu, klavye eşdeğeri "Ara: ad veya etiket" kutusu) —
       kartın Önizle/⋯ eylemleri etiket sayısı kadar geri itilmez. (#3): kısa özetin görünen parçaları aria-hidden; ekran okuyucu
       yerine "Etiketler: a, b, c" tam listesini duyar (kit ck-gizli; var olan "Etiketler" + veri, yeni dize yok). Dar ekranda liste
       display:none kalır (görünmez 1 px düğmeler dokunma hedefi sayılmaz). ktux11: Seç kipinde de aynı düğme (Tab durağı değil;
       kart tıklaması seçimdir, izgara dinleyicisi kipte etikete bakmaz) — kip geçişinde kart yeniden kurulmaz */
    if(etl.length){var ul=el('ul','vk-etiketler',null,{'aria-label':L('Etiketler','Tags')});
      etl.forEach(function(t){ul.appendChild(ekle(el('li'),el('button','ck-rozet vk-etiket',t,{type:'button',tabindex:'-1','data-vk':'etiket','data-etiket':t})))});
      g.appendChild(ul);
      g.appendChild(ekle(el('p','vk-etiket-kisa'),ikon('etiket'),el('span','vk-etiket-ilk',etl[0],{'aria-hidden':'true'}),etl.length>1?el('span','vk-etiket-arti','+'+(etl.length-1),{'aria-hidden':'true'}):null,
        el('span','ck-gizli',L('Etiketler','Tags')+': '+etl.join(', '))))}
    /* ktux9 (VE-3b): kayıtlı kit logosu olan kartta küçük resmin köşesinde nötr rozet (mutlak; ızgara ritmi aynı) */
    var kr=hazir&&(S.kitIds||[]).indexOf(id)>=0?el('span','ck-rozet vk-kit-rozet',L('Marka kiti','Brand kit')):null;
    /* ktux6 (VE-8): süren yüklemenin kartında seçim ve ⋯ menüsü yok (Çöpe taşı kendi yüklemesini düşürürdü) */
    if(suren){ekle(li,kk,g);return li}
    var alt=el('div','vk-kart-alt');
    var ac=el('div','ck-acilir vk-menu-k');
    var mb=el('button','btn btn-cizgi btn-kucuk vk-menu',null,{type:'button',id:'vk-mb-'+id,'data-ck-acilir':'','data-ck-acilir-liste':'','aria-controls':'vk-m-'+gid,'aria-expanded':'false','aria-label':L(ad+' için işlemler','Actions for '+ad)});
    mb.appendChild(ikon('daha'));
    var mp=el('div','ck-acilir__panel',null,{id:'vk-m-'+gid});mp.hidden=true;
    var ml=el('ul','ck-acilir__liste');
    if(hazir){
      if(v.tur==='pdf')alt.appendChild(el('button','btn btn-cizgi btn-kucuk vk-birincil',L('İndir','Download'),{type:'button','data-vk':'indir','data-id':id,'aria-label':L('İndir: ','Download: ')+ad}));
      else alt.appendChild(el('button','btn btn-cizgi btn-kucuk vk-birincil',L('Önizle','Preview'),{type:'button','data-vk':'oniz','data-id':id,'aria-label':L('Önizle: ','Preview: ')+ad}));
      ml.appendChild(oge(L('Düzenle','Edit'),'duz',id));
      /* ktux7: PDF'te de menüde İndir (telefonda kartın İndir düğmesi gizli; ızgara ritmi bozulmaz) */
      ml.appendChild(oge(L('İndir','Download'),'indir',id));
      /* ktux7 (UX-10): pasif Yayınla nedeni kartta değil, menüdeki öğenin hemen altında (metin ve aria-describedby aynı) */
      var yd=yayinDugme(v,id,ad);if(yd){yd.b.className='ck-acilir__oge';if(yd.p)yd.p.className='vk-menu-not';ml.appendChild(ekle(el('li'),yd.b,yd.p))}
      ml.appendChild(el('li','ck-acilir__ayrac',null,{role:'separator'}));
    }
    ml.appendChild(oge(copVar()?L('Çöp kutusuna taşı','Move to trash'):L('Sil','Delete'),'sil',id,'ck-acilir__oge--tehlike'));
    mp.appendChild(ml);ekle(ac,mb,mp);alt.appendChild(ac);
    /* ktux12 (UX-11): gerçek onay kutusu erişilebilir ad ve klavye için kalır (görünmez, 32/44 px alanın tamamı); görünen 24 px rozet
       (seçiliyken mürekkep zemin + ✓, değilken boş halka; forced kipte Highlight), C: input:checked + .vk-sec__rozet.
       ktux11b: onay kutusu kartla birlikte kurulur; Seç kipi dışında C ile visibility:hidden (görünmez, sekmez, okunmaz, tıklanmaz) */
    var cs=el('span','vk-sec');
    var cb=el('input',null,null,{type:'checkbox',id:'vk-s-'+gid,'data-vk':'sec','data-id':id,'aria-label':L('Seç: ','Select: ')+ad});
    cb.checked=S.secKip&&S.secili.has(id);ekle(cs,cb,ekle(el('span','vk-sec__rozet',null,{'aria-hidden':'true'}),ikon('tik')));
    ekle(li,kk,kr,cs,g,alt);
    if(S.secKip)kartSec(li,true);
    return li;
  }
  /* ktux11 (HI-8): Seç kipi kartı yerinde, ciz() yok. ktux11b: kip tek kök sınıfla (izgara.vk-izgara--sec) açılıp kapanır — onay kutusu
     kartla kurulu, ⋯ satırı DOM'da kalır; ikisinin görünürlüğü C'de visibility ile değişir (kart boyu aynı, ızgara yeniden yerleşmez).
     Kart başına yalnız değişen öznitelik yazılır: onay durumu, önizleme küçük resmi kipte sekme dışı + aria-hidden (dar ekranda; genişte
     zaten öyle), etiket düğmeleri kipte aria-hidden (kipte tıklama seçimdir; etiketler kısa özetin ck-gizli "Etiketler: …" metninden
     okunur, C). Süren yüklemenin kartında seçim yok (ktux6). */
  function kartSec(li,ac){
    if(li.classList.contains('vk-kart--iskelet')||li.classList.contains('vk-kart--suren'))return;
    var id=str(li.getAttribute('data-id')),cb=$('[data-vk="sec"]',li),kk=$('button.vk-kucuk',li),et=$('.vk-etiketler',li),s=!!ac&&S.secili.has(id);
    if(cb&&cb.checked!==s)cb.checked=s;
    if(li.classList.contains('vk-kart--secili')!==s)li.classList.toggle('vk-kart--secili',s);
    if(kk)kucukErisim(kk,ac);
    if(et){if(ac){if(et.getAttribute('aria-hidden')!=='true')et.setAttribute('aria-hidden','true')}else if(et.hasAttribute('aria-hidden'))et.removeAttribute('aria-hidden')}
  }
  /* Puan turu (f11): ilk yüklemede boş alan yerine 8 kartlık iskelet (ekran okuyucuya kapalı; durum satırı söyler) */
  function iskeletCiz(){
    izgara.textContent='';bos.hidden=true;atlaGizle(true);
    for(var i=0;i<8;i++)izgara.appendChild(ekle(el('li','vk-kart vk-kart--iskelet',null,{'aria-hidden':'true'}),
      el('span','ck-iskelet vk-iskelet-kucuk'),el('span','ck-iskelet ck-iskelet--metin ck-iskelet--w80'),el('span','ck-iskelet ck-iskelet--metin ck-iskelet--w40')));
    durum.textContent=L('Dosyalar yükleniyor…','Loading files…');
  }
  /* Tam çizim: süzgeç, arama, sıra ya da ilk liste değişince (yerinde güncellemeler aşağıda) */
  function ciz(){
    izgara.textContent='';
    izgara.classList.toggle('vk-izgara--sec',S.secKip);
    gorunen().forEach(function(v){izgara.appendChild(kart(v))});
    if(CK&&typeof CK.baslat==='function')CK.baslat(izgara);
    izgaraSonra();
  }
  /* ktux11: ciz ile yerinde güncellemelerin ortak sonu — seçim budaması, küçük resim sınırı, boş kart, Daha fazla, Seç çubuğu, kota */
  function izgaraSonra(){
    var var_=new Set(S.ogeler.map(function(v){return str(v.id)}));
    S.secili.forEach(function(id){if(!var_.has(id))S.secili.delete(id)});
    var gor=gorunen(),filtre=!!(S.tur||S.ara);
    kucukKoru();kucukEle();
    atlaGizle(!gor.length);
    /* kt2ux2: silme yanıtı gelmeden boş kart açılmaz (silinemezse kart geri gelir; sonraki sayfa varsa liste arkasından gelir) */
    var kalan=S.ogeler.filter(kalir).length;
    bosCiz(gor.length||kalan<S.ogeler.length?'':!kalan&&!filtre?'ilk':'suz');
    dahaB.hidden=!S.sonraki;
    seciliGuncelle();kotaCiz();
    barIsitPlanla();
  }
  /* ktux11b: ızgara değiştikten sonraki ilk Seç'te çubuğun yerleşimi ızgarayı yeniden ölçtürüyordu (4x CPU'da +40–70 ms). Çubuk görünmeden
     yerleştirilir, aynı görevde geri kapanır (boyanmaz, sayfa kaymaz, duyurulmaz). İnceleme (B1): yalnız ilk çizimde değil her liste
     değişiminden sonra boşta (barIsitPlanla) ve Seç düğmesine yaklaşınca (üzerine gelme, basma, odak; Seç'ten hemen önce) */
  var barIsinBekle=false;
  function barIsit(){
    if(S.secKip||secBar.classList.contains('vk-secbar--acik'))return;
    secBar.classList.add('vk-secbar--acik','vk-secbar--isin');
    void secBar.offsetHeight;
    secBar.classList.remove('vk-secbar--acik','vk-secbar--isin');
  }
  function barIsitPlanla(){
    if(barIsinBekle||S.secKip||!S.ogeler.length)return;
    barIsinBekle=true;(window.requestIdleCallback||function(f){return setTimeout(f,200)})(function(){barIsinBekle=false;barIsit()});
  }
  /* ---- ktux11 (HI-2, HI-8, VE-10; Ç5): ızgara yerinde güncellenir. S.ogeler tek kaynak; DOM sırası görünen listeyle (gorunen) aynı
     kalır (önizlemedeki önceki/sonraki gezinme bu listeden). Sunucu süzmüyorsa (eski worker, ÖRNEK kip: istemci süzer/sıralar) tam çizim. */
  function yerinde(){return sunucuSuzdu()&&listeYuklendi}
  function kartBul(id){for(var c=izgara.firstElementChild;c;c=c.nextElementSibling)if(c.getAttribute('data-id')===id)return c;return null}
  function gorunurKartlar(){return $$('.vk-kart:not([hidden])',izgara)}
  /* S.ogeler'de i ve sonrasındaki ilk kurulu kart (silinmekte olanın kartı kurulmamış olabilir) */
  function sonrakiKart(i){for(;i<S.ogeler.length;i++){var li=kartBul(str(S.ogeler[i].id));if(li)return li}return null}
  function kartTak(li,once){izgara.insertBefore(li,once||null);if(CK&&typeof CK.baslat==='function')CK.baslat(li)}
  /* çöpe taşınan / kaldırılan dosyalar listeden ve yalnız kendi kartları DOM'dan çıkar; yüklenen sayfalar ve kaydırma yerinde kalır.
     Liste boşaldı ama sonraki sayfa varsa ilk sayfa yeniden istenir ("Kütüphanen boş" yanlış görünmesin) */
  function ogeCikar(ids){
    var k=new Set(ids.map(String));if(!k.size)return;
    S.ogeler=S.ogeler.filter(function(v){return !k.has(str(v.id))});
    k.forEach(function(id){S.secili.delete(id);kucukIz.delete(id)});
    if(ozetLogo&&k.has(str(ozetLogo)))ozetKitGizle();/* kt2ux4: çöpe giden logo kite eklenmek üzere durmasın */
    /* ktux11 inceleme (#8): yüklenen son kart da gittiyse önce kartlar kalkar — odak hedefi silinen karta değil başlığa düşer */
    if(!S.ogeler.length&&S.sonraki){k.forEach(function(id){var li=kartBul(id);if(li)li.remove()});yukleListe(false);return}
    if(!yerinde()){ciz();return}
    k.forEach(function(id){var li=kartBul(id);if(li)li.remove()});
    izgaraSonra();durumSessiz();
  }
  /* kt2ux7 (VE-3): sunucuda artık olmayan dosya (404) listeden düşer. Önizlemedeki önceki/sonraki ve kapanış odağı için komşuları saklanır;
     odak karttaydıysa yandaki karta, kart kalmadıysa başlığa geçer. sessiz: önizleme açık, neden pencerede yazılı (toast arkada kalırdı) */
  function dosyaYok(id,sessiz){
    var v=bul(id);if(!v)return;
    function yan(k){var c=li&&li[k];while(c&&!c.getAttribute('data-id'))c=c[k];return c}
    var li=kartBul(id),od=!!li&&li.contains(d.activeElement),y=yan('nextElementSibling')||yan('previousElementSibling'),yid=y?str(y.getAttribute('data-id')):'';
    S.onizYok={id:id,o:onizKomsu(id,-1),s:onizKomsu(id,1),kart:yid};
    /* kt2ux8: pencere açıkken kart yerini görünmez tutar (id'siz: liste, seçim ve gezinme onu görmez), kapanışta kalkar; arkadaki
       liste kaymaz. Tek dosyaysa bekletilmez: boş durum gelir */
    if(sessiz&&li&&S.ogeler.length>1){li.classList.add('vk-kart--yok');li.removeAttribute('data-id');li.inert=true}
    ogeCikar([id]);kotaTazele();
    if(sessiz)return;
    var m=L('“'+(str(v.ad)||'Adsız dosya')+'” artık kütüphanende yok, listeden çıkardık.','“'+(str(v.ad)||'Untitled file')+'” is no longer in your library, so we removed it from the list.');
    if(CK&&typeof CK.toast==='function')CK.toast({metin:m,tur:'hata'});else a.bildir(m,'hata');
    if(od){var h=kartHedef(yid);if(h)h.focus();else odakYedek()}
  }
  /* ktux11 inceleme (#4): yerinde güncellemeden sonra durum satırındaki eski sayı ("… toplam 100.") kalmaz; duyuruyu toast yapar,
     satır yeniden okutulmaz (boşaltma duyurulmaz) */
  function durumSessiz(){if(S.gorunum==='ana')durum.textContent=''}
  /* sunucu sırasının ikizi (W SIRA_SQL: yeni id DESC, eski id ASC, boyut boyut DESC + id DESC). "Ada göre" Türk alfabesi ve dil
     katlaması sunucuda → null (yer hesaplanmaz, liste yeniden istenir) */
  function siraKarsilastir(){
    var n=function(v){return Number(v.id)||0};
    if(S.sirala==='yeni')return function(x,y){return n(y)-n(x)};
    if(S.sirala==='eski')return function(x,y){return n(x)-n(y)};
    if(S.sirala==='boyut')return function(x,y){return (Number(y.boyut)||0)-(Number(x.boyut)||0)||n(y)-n(x)};
    return null;
  }
  /* v'nin önüne gireceği öğenin sırası; sona düşüyor ve sonraki sayfa varsa -1 (o sayfayla gelir, şimdi eklenmez) */
  function yerBul(v,dz,kars,sonraki){for(var i=0;i<dz.length;i++)if(kars(v,dz[i])<0)return i;return sonraki?-1:dz.length}
  /* Geri al: dönen varlık sıradaki yerine eklenir (tür süzgecine uymayan eklenmez). Yer hesaplanamıyorsa ("Ada göre", arama ya da
     istemci süzgeci) false döner: çağıran listeyi yeniden ister */
  function ogeEkle(vs){
    var kars=siraKarsilastir();
    /* ktux11 inceleme (#9): çöp görünümünde (eski bildirimdeki Geri al) yer hesaplanmaz; ana görünüme dönüşte liste zaten yeniden istenir */
    if(S.gorunum!=='ana'||!yerinde()||!kars||S.ara||S.araHam||imlecEski())return false;
    vs.forEach(function(v){
      var id=str(v.id);if(bul(id)||S.tur&&v.tur!==S.tur)return;
      var i=yerBul(v,S.ogeler,kars,S.sonraki);if(i<0)return;
      var once=sonrakiKart(i);
      S.ogeler.splice(i,0,v);kartTak(kart(v),once);
    });
    izgaraSonra();durumSessiz();
    return true;
  }
  /* kt2ux2: kartlar tıklama anında gizlenir (kaldırılmaz) */
  function ogeGizle(ids){
    ids.forEach(function(id){var li=kartBul(id);if(li)li.hidden=true});
    izgaraSonra();durumSessiz();
  }
  /* kt2ux2: silinemeyen dosyalar aynı yerde yeniden görünür. Arada liste değiştiyse yalnız hâlâ listede olanlar gösterilir; kayit =
     bu silmenin kendi kayıtları (arada başlayan başka işlemin kaydına dokunulmaz) */
  function geriGoster(ids,kayit){
    var var_=false;
    ids.forEach(function(id){
      if(!kayit.has(id)||islem.get(id)!==kayit.get(id))return;
      islem.delete(id);var_=true;
      if(!yerinde())return;
      var li=kartBul(id),i=S.ogeler.indexOf(bul(id));
      if(li)li.hidden=false;
      else if(i>=0)kartTak(kart(S.ogeler[i]),sonrakiKart(i+1));
    });
    if(!var_)return;
    if(yerinde())izgaraSonra();else ciz();
  }
  /* kt2ux2: sunucudan gelen liste süren ve yeni biten işlemlerle uzlaşır. no = bu listenin istek numarası */
  function listeUzlas(no,gelen){
    islem.forEach(function(e,id){if(e.no<no)islem.delete(id)});
    return gelen.filter(function(v){var e=islem.get(str(v.id));return !(e&&e.tur==='git'&&e.no!==Infinity)});
  }
  /* kt2ux2 inceleme 1: ekrandaki listenin (ve S.sonraki imlecinin) sorgusu. Yenileme hata verip eski liste yerinde kalınca imleç yeni
     arama/sıra ile kullanılamaz; "Daha fazla göster" listeyi baştan ister. q ve sirala yalnız sunucu süzerken karşılaştırılır (eski
     worker'da imleç onlardan bağımsız) */
  var imlec=null;
  function imlecEski(){return !!imlec&&(imlec.tur!==S.tur||sunucuSuzdu()&&(imlec.q!==(S.gorunum==='ana'?S.araHam:'')||imlec.sirala!==S.sirala))}
  /* kt2ux2 inceleme 2: geri/ileri belleğinden dönünce Daha fazla ile yüklenenler ekranda kalır. gelen = yeni ilk sayfa; son dosyası eski
     listedeyse ondan sonrakiler korunur (eski imleçle), değilse null (liste baştan) */
  function kuyrukKoru(j){
    if(!j.sonraki||!j.varliklar.length||imlecEski())return null;
    var y=j.varliklar.map(function(v){return str(v.id)}),i=S.ogeler.map(function(v){return str(v.id)}).indexOf(y[y.length-1]);
    if(i<0)return null;
    var k=S.ogeler.slice(i+1).filter(function(v){return y.indexOf(str(v.id))<0});
    return k.length?{ogeler:k,sonraki:S.sonraki,imlec:imlec}:null;
  }
  function donenleriKat(){
    var kars=siraKarsilastir();if(S.gorunum!=='ana'||!yerinde()||!kars||S.ara||S.araHam)return;
    islem.forEach(function(e,id){
      if(e.tur!=='gel'||!e.v||bul(id)||S.tur&&e.v.tur!==S.tur)return;
      var i=yerBul(e.v,S.ogeler,kars,S.sonraki);if(i>=0)S.ogeler.splice(i,0,e.v);
    });
  }
  /* Düzenle: tek kart replaceWith ile değişir (aynı yer, aynı ⋯ kimliği vk-mb-<id>) */
  function ogeDegistir(v){
    var id=str(v.id),i=S.ogeler.indexOf(bul(id));if(i<0)return;
    S.ogeler[i]=v;
    if(!yerinde()){ciz();return}
    var li=kartBul(id);if(!li)return;
    var y=kart(v);li.replaceWith(y);if(CK&&typeof CK.baslat==='function')CK.baslat(y);
    barIsitPlanla();
  }
  /* Kota ve sayaç: ilk sayfa arkada istenir, yalnız kota alınır (öğeler birleştirilmez; yüklenen sayfalar yerinde) */
  var kotaNo=0;
  function kotaTazele(){
    if(a.ORNEK)return Promise.resolve();
    var no=++kotaNo,p=VC?VC.liste({cop:false,dil:DIL}):V.liste({});
    return p.then(function(j){if(no!==kotaNo||!j||j.ok===false||!j.kota)return;S.kota=j.kota;kotaCiz()},function(){});
  }
  /* kt2ux2: silme/geri alma yanıtı güncel kotayı taşıyorsa (yeni worker) o yazılır, ikinci istek gitmez; yoldaki eski kota yanıtı atılır.
     Yoksa false: çağıran kotaTazele'ye düşer */
  function kotaYeni(k){if(!k)return false;kotaNo++;S.kota=k;kotaCiz();return true}
  /* ktux5: boş kart. kip '' (dosya var) | 'ilk' (0 dosya, süzgeç/arama yok) | 'suz' (arama/süzgeç boşu). Duyuru metni bosDuyuru'da
     (sonucMetni; düğme adları karışmaz). İlk kullanımda kartın ikonu yükleme, süzgeçte arama ikonu. */
  function bosCiz(kip){
    var once=bosKip;bosKip=kip;bos.hidden=!kip;bos.classList.toggle('vk-bos--ilk',kip==='ilk');
    if(kip!==once){bosIkon.textContent='';if(kip)bosIkon.appendChild(ikon(kip==='ilk'?'yukari':'ara'))}
    if((kip==='ilk')!==(once==='ilk')){var od=d.activeElement===copB;if(kip==='ilk')bosCop.appendChild(copB);else aracSag.appendChild(copB);if(od)copB.focus()}
    var ilk=kip==='ilk';
    bosMetin.hidden=!ilk;bosSec.hidden=!ilk;bosT.hidden=!kip||ilk||!S.ara;bosSuzT.hidden=!kip||ilk||!!S.ara||!S.tur;bosKitGuncelle();
    bosBas.textContent=!kip?'':ilk?L('Kütüphanen boş','Your library is empty')
      :S.ara&&S.sonraki&&!sunucuSuzdu()?L('Yüklenen dosyalar arasında eşleşme yok. Devamında aramak için Daha fazla göster.','No match among the loaded files. Use Show more to search further.')
      :S.ara?L('Aramaya uyan dosya yok.','No files match your search.'):L('Bu süzgece uyan dosya yok.','No files match this filter.');
    bosDuyuru=!kip?'':ilk?bosBas.textContent+'. '+bosMetin.textContent:bosBas.textContent;
    logoYer();copSayac();if(kip!==once)baslikAyarla();
  }
  /* "Marka kitini kur" yalnız kit satırı varken (modül yok ya da kit kapalı/hatalıysa gizli) */
  /* ktux5 inceleme: kit kararı (smcKit.yukle) gelene kadar düğme yerini tutar ama görünmez (visibility; odaklanamaz) — kit açıkken
     sonradan belirip "Dosya seç"i kaydırmaz */
  function bosKitGuncelle(){if(kitK&&typeof kitK.bosGuncelle==='function')kitK.bosGuncelle();bosKit.hidden=bosKip!=='ilk'||kitAc.hidden;bosKit.classList.toggle('vk-bos-kit--bekle',kitBekle)}
  /* ktux5 inceleme (UX-3): logo seçeneği ilk kullanım kartında (panel kapalıyken) "Dosya seç"in hemen üstünde (kt2ux3) — tür POST anında
     gider, sonradan değişmez; seçenek dosyadan önce görünmeli. Panel açıkken ya da dosya varken paneldeki yerinde. Tek düğüm, tek
     id, tek girdi. İlk kipte panel açıkken kartın eylem satırı gizli (iki "Dosya seç" görünmez, dışarı tıklama paneli kapatmaz).
     Odak gizlenen yerdeyse görünen karşılığına geçer (BODY'ye düşmez): logo kutusu taşındıysa kendisi, değilse panel açıkken
     paneldeki "Dosya seç", kapalıyken Yükle. */
  function logoYer(){
    var acik=yukB.getAttribute('aria-expanded')==='true',ilk=bosKip==='ilk',kart=ilk&&!acik;
    var ae=d.activeElement,lo=!!ae&&logoK.contains(ae),ko=!!ae&&!lo&&bos.contains(ae);
    bosEylem.hidden=ilk&&acik;
    if(kart&&logoK.parentNode!==bos)bos.insertBefore(logoK,bosEylem);
    else if(!kart&&logoK.parentNode!==yukBolum)yukBolum.insertBefore(logoK,birak);
    if(lo&&(kart||acik)){if(d.activeElement!==ae)ae.focus();return}
    if((lo||ko)&&(!ilk||acik))(acik?sec:yukB).focus();
  }
  /* çöp bağlantısı gizlenirken ya da gizliyken odak: ilk kipte karttaki "Dosya seç", değilse sayfa başlığı */
  function odakYedek(){
    if(bosKip==='ilk'&&!bos.hidden&&!bosEylem.hidden&&!bosSec.hidden){bosSec.focus();return}
    var h=$('#h-kutuphane');if(h)h.focus({focusVisible:false});
  }
  /* K6: Yayınla düğmesi. Yalnız kapı açıkken; uygun değilse pasif (data-pasif) + görünür neden satırı (aria-describedby). */
  function yayinDugme(v,id,ad){
    var VY=window.smcVarlikYayin;if(!VY||VY.kutDurum()!==true)return null;
    var st=VY.durum(v);if(!st)return null;
    var oz={type:'button','data-vk':'yayin','data-id':id,'aria-label':L('Yayınla: ','Publish: ')+ad};
    if(st==='uygun')return {b:el('button','btn btn-cizgi btn-kucuk',L('Yayınla','Publish'),oz)};
    var nid='vk-yn-'+(++gidNo);
    oz['aria-disabled']='true';oz['data-pasif']='1';oz['aria-describedby']=nid;
    return {b:el('button','btn btn-cizgi btn-kucuk',L('Yayınla','Publish'),oz),p:el('p','vk-meta',VY.neden(st,v,DIL),{id:nid})};
  }
  /* b: menüdeki Yayınla öğesi (pasif bilgisi onda); m: meşgul gösterilen görünür düğme (menü kapanınca ⋯) */
  function yayinla(id,b,m){
    var v=bul(id),VY=window.smcVarlikYayin;if(!v||!VY)return;
    if(b.getAttribute('data-pasif')==='1'){a.bildir(VY.neden(VY.durum(v),v,DIL),'bilgi');return}
    m=m||b;if(ornekMi())return;if(a.bosMu(m))return;
    var bit=a.mesgul(m,L('Yayına hazırlanıyor…','Preparing to publish…'));
    VY.yayinla(id,function(yol){return a.istek(yol,'POST',{})},function(){return V.liste({})}).then(function(r){
      if(!r.ok){
        bit();var res=r.res||{};
        if(res.status===401){a.genelHata({_s:401,error:'auth'});return}
        if(VY.kapaliMu&&VY.kapaliMu(res))yayinKaldir();
        a.bildir(VY.hataMesaj(res,DIL,v.tur),VY.proMu(res)?'uyari':'hata');
        if(VY.proMu(res)){var np=$('#not p');if(np){np.appendChild(d.createTextNode(' '));np.appendChild(el('a','bag',VY.metin('pro',DIL),{href:VY.PRO_YOL[DIL]}))}}
        return;
      }
      try{window.sessionStorage.setItem('smc-kut-yayin',JSON.stringify({id:id,url:r.url,type:r.type,size:r.size,ad:str(v.ad),tur:str(v.tur),mime:str(v.mime),t:Date.now()}))}catch(e){}
      window.location.assign(KUYRUK+'?kutuphane='+encodeURIComponent(id));
    });
  }
  /* ktux11 (HI-8): geç gelen yayın kapısı — açıksa Yayınla öğesi olmayan hazır kartların ⋯ menüsüne (ayraçtan önce; Seç kipinde
     saklı satıra da) eklenir, kapalıysa kalkar. Kart yeniden kurulmaz */
  function yayinGuncelle(){
    var VY=window.smcVarlikYayin;
    if(!VY||VY.kutDurum()!==true){yayinKaldir();return}
    for(var li=izgara.firstElementChild;li;li=li.nextElementSibling){
      var id=str(li.getAttribute('data-id')),v=bul(id),alt=$('.vk-kart-alt',li);
      if(!v||v.durum!=='hazir'||!alt||$('[data-vk="yayin"]',alt))continue;
      var ayr=$('.ck-acilir__ayrac',alt),yd=ayr&&yayinDugme(v,id,str(v.ad)||L('Adsız dosya','Untitled file'));if(!yd)continue;
      yd.b.className='ck-acilir__oge';if(yd.p)yd.p.className='vk-menu-not';
      ayr.parentNode.insertBefore(ekle(el('li'),yd.b,yd.p),ayr);
    }
  }
  /* bayrak kapandı: Yayınla düğmeleri ve neden satırları kalkar (yeniden çizimde kutDurum artık true değil, düğme gelmez) */
  /* ktux11b: Seç kipinde de ⋯ satırı DOM'da (C'de gizli) — belge taraması yeter, kip kapanınca menüde Yayınla kalmaz (ktux11 inceleme #2) */
  function yayinKaldir(){
    [].forEach.call(d.querySelectorAll('[data-vk="yayin"]'),function(b){
      var nid=b.getAttribute('aria-describedby'),p=nid&&d.getElementById(nid);
      if(p&&p.parentNode)p.parentNode.removeChild(p);
      var kap=b.parentNode&&b.parentNode.tagName==='LI'&&b.parentNode.parentNode&&b.parentNode.parentNode.classList.contains('ck-acilir__liste')?b.parentNode:b;
      if(kap.parentNode)kap.parentNode.removeChild(kap);
    });
  }
  function bul(id){for(var i=0;i<S.ogeler.length;i++)if(str(S.ogeler[i].id)===id)return S.ogeler[i];return null}

  /* ---- Liste ---- */
  var istekNo=0,copSorgu=false,listeYuklendi=false;   /* listeYuklendi: iskelet yalnız ilk başarılı listeye kadar (boş durum filtre/arama/sıralamada titremez) */
  /* Arama yalnız yüklenen sayfalarda süzer: arama açıkken devam sayfaları sırayla (en çok ARA_MAX) kendiliğinden yüklenir */
  var ARA_MAX=10,araSayfa=0;
  /* K2/K-sira: VC.liste + en çok bir yeniden deneme (ana liste ve çöp aynı). 400 bad_param: eski worker (arama()===false) ya da
     reddedilen imleç (eski sürüm/başka dil; field once) → aynı istek imleçsiz. bastan=true: yanıt yüklenenlerin yerine geçer (devam=false). */
  function listeIste(f){
    return VC.liste(f).then(function(j){
      if(!(j&&j._s===400&&j.error==='bad_param'&&(VC.arama()===false||(f.once&&j.field==='once'))))return {j:j,bastan:false};
      var g={};Object.keys(f).forEach(function(k){g[k]=k==='once'?'':f[k]});
      return VC.liste(g).then(function(j2){return {j:j2,bastan:true}});
    });
  }
  function araDevam(){if(sunucuSuzdu()||S.gorunum!=='ana')return;if(S.ara&&S.sonraki&&araSayfa<ARA_MAX&&!a.ORNEK){araSayfa++;yukleListe(true)}}
  /* ktux11 (HI-12): yeni liste isteği (arama, süzgeç, sıra, Daha fazla) başlayınca öncekisi kesilir — yavaş yazımda en çok bir açık
     istek. Yanıtı zaten istekNo ile atılıyordu; kesilen istek VC'den {iptal:true} döner ve yine atılır */
  var listeAc=null;
  function yeniAc(onceki){if(onceki)onceki.abort();return typeof AbortController==='function'?new AbortController():null}
  /* kt2ux2 (HI-7): liste ekrandayken yenileme (arama, süzgeç, sıra, geri dönüş) hatası — liste ve araçlar yerinde kalır, tek bildirim */
  var listeToast=null;
  function listeToastKapat(){if(listeToast){var t=listeToast;listeToast=null;t.kapat()}}
  function tazeleHata(j,sessiz,koru){
    durum.textContent='';listeToastKapat();
    if(CK&&typeof CK.toast==='function')listeToast=CK.toast({metin:V.hataMesaj(j||{},DIL),tur:'hata',eylem:L('Yeniden dene','Try again'),eylemFn:function(){listeToast=null;yukleListe(false,sessiz,koru)}});
    else a.bildir(V.hataMesaj(j||{},DIL),'hata');
  }
  /* kt2ux2 (HI-8): 5 sn'yi aşan liste isteğinde durum satırı bir kez "Bağlantı yavaş" der; yanıt gelince ya da yeni istekte kalkar */
  var yavasZ=0,yavasAcik=false;
  function yavasBitir(){clearTimeout(yavasZ);yavasZ=0;if(yavasAcik){yavasAcik=false;durum.textContent=''}}
  function yavasKur(no){
    yavasBitir();
    yavasZ=setTimeout(function(){yavasZ=0;if(no!==istekNo||S.gorunum!=='ana')return;yavasAcik=true;durum.textContent=L('Bağlantı yavaş, bekleniyor…','Slow connection, still loading…')},5000);
  }
  /* kt2ux2 (HI-2): açılışta liste, kit ve çöp durumu birlikte istenir (baslat); copOn = önden giden çöp durumu isteği */
  var copOn=null;
  function yukleListe(devam,sessiz,koru){
    if(devam&&imlecEski())devam=false;
    var no=++istekNo,kotaBas=kotaNo;if(!a.ORNEK){if(sessiz)yavasBitir();else yavasKur(no)}dahaB.setAttribute('aria-busy','true');
    /* kt2ux5: yalnız arama/süzgeç/sıralama beklemesi soldurur. kt2ux6 (HI-4): "Daha fazla"da ızgaraya hiç yazılmaz (meşgul olan düğme;
       ızgaranın öznitelik/sınıf değişimi her basışta bütün kartların stilini iki kez yeniden hesaplatıyordu) */
    if(!devam){izgara.classList.toggle('vk-izgara--sessiz',!!sessiz);izgara.setAttribute('aria-busy','true')}
    if(!devam&&!S.ogeler.length&&!a.ORNEK&&!listeYuklendi)iskeletCiz();
    listeAc=yeniAc(listeAc);
    /* K2: varlik-cop.js varsa liste onunla (q + sirala); eski worker 400 bad_param derse bir kez K2'siz yeniden istenir */
    var k2={cop:false,tur:S.tur,q:S.gorunum==='ana'?S.araHam:'',sirala:S.sirala,dil:DIL,once:devam?S.sonraki:'',signal:listeAc?listeAc.signal:null};
    var p=a.ORNEK?Promise.resolve(ornekVeri()).then(function(j){
      j.varliklar=j.varliklar.filter(function(v){return !S.tur||v.tur===S.tur});return j})
      :VC?listeIste(k2).then(function(r){if(r.bastan)devam=false;return r.j})
      :V.liste({tur:S.tur,once:devam?S.sonraki:''});
    /* Dönüş: yerine yeni istek geçtiyse false, liste çizildiyse true (çağıran odak kodu yalnız true'da çalışır) */
    return p.then(function(j){
      if(no!==istekNo)return false;
      listeAc=null;yavasBitir();
      siraGuncelle();
      izgara.removeAttribute('aria-busy');dahaB.removeAttribute('aria-busy');
      if(j&&j._s===404){durum.textContent=L('Kütüphane henüz açık değil.','The library is not open yet.');kapaliK.hidden=false;kilitK.hidden=true;hataK.hidden=true;ana.hidden=true;copK.hidden=true;baslikAyarla();return}
      if(proMu(j)){kilitGoster();return}
      if(!j||j.ok===false||!Array.isArray(j.varliklar)){
        j=j||{};
        /* puan 3 inceleme (#4): ilk yüklemede iskelet ve "yükleniyor" metni sonsuza dek kalmaz */
        if(j._s===401||j._s===403){if(!listeYuklendi){izgara.textContent='';durum.textContent=L('Dosyalar yüklenemedi.','Couldn’t load your files.')}a.genelHata(j);return}
        /* Daha fazla göster hatası yüklenenleri silmez: bildirim; ilk/yeniden yükleme hatası: sayfa içi kart */
        /* kt2ux7: istek önizlemeden geldiyse sayfa bildirimi pencerenin arkasında kalır; metni önizleme kendi içinde gösterir */
        if(devam){if(S.onizBekler)S.onizHata=V.hataMesaj(j,DIL);else a.bildir(kodluMesaj(j),'hata');return}
        /* ktux13 inceleme 1: çöp görünümündeyken arka plan tazelemesinin hatası çöpü gizleyip "Dosyalar yüklenemedi" kartı açmaz
           (boşaltma özeti ekranda kalır); ana görünüme dönüşte liste yeniden istenir (gorunumGec / popstate) ve hata orada görünür */
        if(S.gorunum==='cop')return;
        if(listeYuklendi&&!ana.hidden){tazeleHata(j,sessiz,koru);return}
        listeHata(j,'ana');return;
      }
      listeToastKapat();
      hataK.hidden=true;kapaliK.hidden=true;kilitK.hidden=true;ana.hidden=S.gorunum==='cop';copK.hidden=S.gorunum!=='cop';baslikAyarla();
      if(!kitK&&window.smcKit&&typeof window.smcKit.kartKur==='function'){kitK=window.smcKit.kartKur({ORNEK:a.ORNEK,bildir:a.bildir,genelHata:a.genelHata,ornekMi:ornekMi,
        ozet:kitOzet,acik:function(){return kitAc.open},kirliDegisti:kitKirliDegisti,kitDegisti:kitRozetGuncelle,korunan:function(){return S.ogeler.map(function(v){return str(v.id)}).concat(Array.from(kucukIz.keys()))},
        gelis:kitGeldi,kutBos:function(){return bosKip==='ilk'},yukleAc:kitYukleAc,listeTazele:function(){yukleListe(false,true)}});if(kitK&&kitK.kok){kitAc.appendChild(kitK.kok);if(!a.ORNEK&&typeof window.smcKit.yukle==='function'){kitBekle=true;window.smcKit.yukle(false).then(function(r){kitBekle=false;if(!r||r.durum!=='acik')kitAc.hidden=true;kitBekleBitir();bosKitGuncelle()},function(){kitBekle=false;kitBekleBitir();bosKitGuncelle()})}}else{kitAc.hidden=true;kitBekleBitir()}}
      var kuyruk=koru&&!devam?kuyrukKoru(j):null;
      if(!devam){S.ogeler=[];araSayfa=0}
      var var_=new Set(S.ogeler.map(function(v){return str(v.id)})),yeni=[];
      listeUzlas(no,j.varliklar).forEach(function(v){if(!var_.has(str(v.id))){S.ogeler.push(v);yeni.push(v)}});
      if(kuyruk)kuyruk.ogeler.forEach(function(v){S.ogeler.push(v)});
      S.sonraki=kuyruk?kuyruk.sonraki:j.sonraki||null;imlec=kuyruk?kuyruk.imlec:{tur:k2.tur,q:k2.q,sirala:k2.sirala};
      if(koru)durumSessiz();
      if(j.kota&&(kotaBas===kotaNo||!S.kota))S.kota=j.kota;listeYuklendi=true;
      if(!devam)donenleriKat();
      /* ktux11 (HI-8): Daha fazla yalnız yeni kartları sona ekler; var olan kartlar yeniden kurulmaz (odak, kaydırma, küçük resim yerinde) */
      if(devam&&yerinde()){yeni.filter(kalir).forEach(function(v){kartTak(kart(v))});izgaraSonra()}
      else ciz();
      /* ktux6: kuyruk sonu tazelemesinde duyuruyu toast yapar (kit canlı bölgesi; çift duyuru yok) */
      if(S.gorunum==='ana'&&!sessiz)durum.textContent=sonucMetni(gorunen().length);
      /* K1: çöp kutusu desteği ilk başarılı listeden sonra bir kez sorulur (eski worker → sil düğmeleri "Sil" olur) */
      if(!copSorgu&&!a.ORNEK&&VC&&VC.destek()===null){copSorgu=true;(copOn||VC.durumAl()).then(function(){copSayac();if(VC.destek()===false)ciz()},function(){})}
      else copSayac();
      araDevam();
      return true;
    });
  }

  /* ---- Yükleme kuyruğu ---- */
  /* ktux5: panel açıkken ilerleme paneldeki kuyrukta; baş satırındaki özet yalnız panel kapalıyken (açılıp kapanan satır boş karttan
     ızgaraya geçişte kartı itiyordu — CLS) */
  function yukDurumYaz(){
    var n=S.kuyruk.length+(S.calisiyor?1:0),acik=yukB.getAttribute('aria-expanded')==='true';
    /* kt2ux3: aynı satır panelde kuyruğun başında da yazar. Dosyalar bitip liste tazelenirken "Liste yenileniyor…"; özet yerine geçer */
    var bk=!n&&!!S.yukBekle;
    yukDurum.hidden=!n&&!bk||acik;
    yukDurum.textContent=kuyrukD.textContent=n?L('Yükleniyor… ('+n+' dosya)','Uploading… ('+n+(n===1?' file)':' files)')):bk?L('Liste yenileniyor…','Refreshing the list…'):'';
  }
  function kuyrugaEkle(dosyalar){
    if(!dosyalar||!dosyalar.length)return;
    if(ornekMi())return;
    var logo=logoI.checked,et=etI.value;
    if(et){var e=V.etiketAyir(et);if(e.hata){a.bildir(V.metin('bad_etiket',DIL),'hata');etI.focus();return}}
    /* ktux1 (VE-9): seçimler bu dosyalarla gider ve satırda görünür ("Logo olarak · etiket: kampanya"; logo yalnız görsele uygulanır);
       kuyruk bitince kutular boşalır, sonraki yükleme eski seçimi taşımaz */
    var etM=et?L('etiket: ','tags: ')+V.etiketAyir(et).liste.join(', '):'';
    S.yukSecim={logo:logo,et:et};
    var ilkLi=null;kuyrukL.hidden=false;
    [].slice.call(dosyalar).forEach(function(f){
      var li=el('li','vk-is'),no=++gidNo;
      var ad=el('p','vk-is__ad',str(f.name),{id:'vk-is-a-'+no});
      var cub=el('progress','ck-ilerleme',null,{max:'100',value:'0','aria-label':L('Yükleme ilerlemesi: ','Upload progress: ')+str(f.name)});
      var dm=el('p','vk-is__durum ince',L('Sırada','Queued'),{id:'vk-is-d-'+no});
      var t=logo&&V.turBul(f.type,f.name,true),meta=[t&&t.tur==='logo'?L('Logo olarak','As a logo'):'',etM].filter(Boolean).join(' · ');
      ekle(li,ad,cub,dm);if(meta)li.insertBefore(el('p','vk-is__meta ince',meta),dm);kuyrukL.appendChild(li);ilkLi=ilkLi||li;
      S.kuyruk.push({f:f,li:li,cub:cub,dm:dm,logo:logo,etiket:et,adId:'vk-is-a-'+no,dmId:'vk-is-d-'+no});
    });
    sirayiIsle();yukDurumYaz();kuyrukKip();gorunurYap(ilkLi);
  }
  /* kt2ux3 (UX-7): kuyruk doluyken bırakma alanı küçülür ve "Dosya seç" çizgi düğme olur (birincillik kabuk kuralıyla Yükle'ye döner) */
  function kuyrukKip(){
    var dolu=!kuyrukL.hidden;kuyrukBas.hidden=!dolu;
    birak.classList.toggle('vk-birak--dar',dolu);sec.classList.toggle('btn-ana',!dolu);sec.classList.toggle('btn-cizgi',dolu);
    panelBirincil();
  }
  /* yalnız görünür alanın dışındaysa kayar; hareket azaltılmışsa anında */
  function gorunurYap(e){
    if(!e||typeof e.scrollIntoView!=='function')return;
    var az=typeof window.matchMedia==='function'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    e.scrollIntoView({block:'nearest',behavior:az?'auto':'smooth'});
  }
  /* ktux1 inceleme: kutular yalnız en az bir dosya yüklendiyse ve kullanıcı yükleme sürerken onları değiştirmediyse boşalır
     (yazılmakta olan etiket silinmez; hepsi hata verirse seçim yeniden deneme için kalır) */
  function secimSifirla(){
    var y=S.yukSecim,ok=S.yukOk;S.yukSecim=null;S.yukOk=false;
    if(!ok||!y)return;
    if(logoI.checked===y.logo&&d.activeElement!==logoI)logoI.checked=false;
    if(etI.value===y.et&&d.activeElement!==etI)etI.value='';
  }
  /* ktux6: kuyruk partisi (S.yukParti) boşta başlayan ilk dosyadan kuyruk boşalana kadar sürer: {ok:[id], hata:n, durdu}. Bitince tek
     toast (bitisBildir); plan düşmesi ya da oturum hatasında (durdu) toast yok, kilit kartı/genel hata konuşur. */
  /* ktux6 inceleme (#3): liste tazelemesi hata dönse de (undefined ya da red) özet gelir, çerçevesiz; kilit kartı açıldıysa toast yok */
  function partiSonu(p,ok){if(S.yukBekle===p){S.yukBekle=null;yukDurumYaz()}if(p&&!S.kilit)bitisBildir(p,ok===true)}
  /* ktux11 (HI-2): kuyruk sonu. "En yeni" ve süzgeçsizken yeni dosyalar başa eklenir: ilk sayfa arkada istenir, yalnız listede olmayan ve
     en üstteki dosyadan yeni olanlar + kota alınır (listede "Yükleniyor…" duran satır güncel hâliyle değişir); yüklenen sayfalar ve
     kaydırma yerinde. Değilse (sıra/süzgeç/arama, yüklenen ilk sayfada yok, araya başka liste isteği girdi) ilk sayfa yeniden istenir;
     yüklenen süzgeç yüzünden görünmüyorsa ktux6 notu çıkar. Dönüş yukleListe gibi: çizildiyse true */
  function yukSonuTazele(p){
    var basa=!!p&&p.ok.length>0&&!!VC&&yerinde()&&S.gorunum==='ana'&&S.sirala==='yeni'&&!S.tur&&!S.ara&&!S.araHam&&!imlecEski();
    if(!basa)return yukleListe(false,!!p);
    var no=istekNo,kotaBas=kotaNo;
    return listeIste({cop:false,tur:'',q:'',sirala:'yeni',dil:DIL,once:''}).then(function(r){
      var j=r.j;if(no!==istekNo)return false;
      var gelen=j&&j.ok!==false&&Array.isArray(j.varliklar)?j.varliklar:null;
      if(!gelen||!p.ok.every(function(id){return gelen.some(function(v){return str(v.id)===id})}))return yukleListe(false,true);
      if(j.kota&&(kotaBas===kotaNo||!S.kota))S.kota=j.kota;
      gelen=listeUzlas(no,gelen);
      if(!S.ogeler.length){S.ogeler=gelen.slice();S.sonraki=j.sonraki||null;imlec={tur:'',q:'',sirala:'yeni'};ciz();return true}
      var ust=Number(S.ogeler[0].id)||0,basaL=[];
      gelen.forEach(function(v){var id=str(v.id);if(bul(id)){if(p.ok.indexOf(id)>=0)ogeDegistir(v)}else if((Number(v.id)||0)>ust)basaL.push(v)});
      var once=sonrakiKart(0);
      S.ogeler=basaL.concat(S.ogeler);
      basaL.filter(kalir).forEach(function(v){kartTak(kart(v),once)});
      izgaraSonra();durumSessiz();
      return true;
    });
  }
  function sirayiIsle(){
    if(S.calisiyor)return;var is=S.kuyruk.shift();
    if(!is){S.calisiyor=false;var p=S.yukParti;S.yukParti=null;S.yukBekle=p&&!p.durdu&&!S.kilit?p:null;yukDurumYaz();secimSifirla();cikisKoru();
      if(!S.kilit)yukSonuTazele(p).then(function(ok){partiSonu(p,ok)},function(){partiSonu(p)});return}
    /* yeni parti başlarken önceki özet toast’u kapanır (Yeniden dene sonrası eski "yüklenemedi" ekranda kalmaz) */
    if(!S.yukParti&&bitisT){bitisT.kapat();bitisT=null}
    /* kt2ux3: liste tazelenirken eklenen dosya (ya da Yeniden dene) özeti henüz çıkmamış partiyi sürdürür; önceki sonuçlar kaybolmaz */
    if(!S.yukParti){var bk=S.yukBekle;S.yukBekle=null;ozetSil();S.yukParti={no:++partiNo,ok:bk?bk.ok.slice():[],logo:bk&&bk.logo?bk.logo.slice():[],hata:bk?bk.hata:0,hatali:bk?bk.hatali.slice():[],durdu:false}}
    var P=S.yukParti;
    S.calisiyor=true;yukDurumYaz();cikisKoru();
    var ASAMA={hazirlik:L('Hazırlanıyor…','Preparing…'),dosya:L('Yükleniyor…','Uploading…'),kucuk:L('Önizleme kaydediliyor…','Saving preview…'),bitti:L('Tamam','Done')};
    V.yukle(is.f,{logo:is.logo,etiket:is.etiket},function(asama,oran){
      /* ktux6 (UX-17): dosya gönderilirken çubuk + yüzde (TR "%45", EN "45%") */
      is.dm.textContent=(ASAMA[asama]||'')+(asama==='dosya'?' '+yuzde(Math.round(oran*100)):'');
      var y=asama==='dosya'?Math.round(5+oran*90):asama==='hazirlik'?2:asama==='kucuk'?97:100;
      is.cub.setAttribute('value',String(y));
    }).then(function(r){
      if(r.ok){S.yukOk=true;P.ok.push(str(r.id));if(logoMu(is))P.logo.push(str(r.id));is.li.classList.add('vk-is--ok');is.cub.setAttribute('value','100');is.dm.textContent=L('Yüklendi','Uploaded');satirBitti(is,'ok');return true}
      var j=r.hata||{};P.hata++;P.hatali.push(is);if(r.id&&!r.kaldirildi)dusen.add(str(r.id));is.li.classList.add('vk-is--hata');is.dm.textContent=V.hataMesaj(j,DIL)+(r.kaldirildi?' '+V.metin('yarim',DIL):'');satirBitti(is,'hata',tekrarMi(j));
      /* ktux4 (VE-13): kuyrukta plan düşerse genel hata değil kilit kartı; kalan satırlar "Durduruldu" */
      if(proMu(j)){P.durdu=true;S.kuyruk.forEach(function(k){k.dm.textContent=L('Durduruldu','Stopped');satirBitti(k,'')});S.kuyruk=[];kilitGoster();return false}
      if(j._s===401||j._s===403){P.durdu=true;a.genelHata(j);S.kuyruk.forEach(function(k){k.dm.textContent=L('Durduruldu','Stopped');satirBitti(k,'')});S.kuyruk=[];return false}
      if(j._s===413&&(j.error==='kota_adet'||j.error==='kota_boyut')||j._s===429){
        S.kuyruk.forEach(function(k){P.hata++;k.li.classList.add('vk-is--hata');k.dm.textContent=V.hataMesaj(j,DIL);satirBitti(k,'hata')});S.kuyruk=[];
      }
      return false;
    },function(){P.hata++;P.hatali.push(is);is.li.classList.add('vk-is--hata');is.dm.textContent=V.metin('genel',DIL);satirBitti(is,'hata');return false})
    .then(function(){S.calisiyor=false;sirayiIsle()});
  }
  function yuzde(n){return EN?n+'%':'%'+n}
  /* ktux6 (HI-9a): yeniden deneme yalnız geçici hatada — ağ/zaman aşımı (_s 0) ve 5xx. 413/415/429 ve 4xx’te düğme yok */
  function tekrarMi(j){var k=j&&typeof j._s==='number'?j._s:-1;return k===0||k>=500&&k<600}
  /* ktux6 (UX-17): biten satırda çubuk gizli (CSS), başta durum ikonu (tur ok: ✓ --ok, hata: ! --danger, boş: Durduruldu, ikon yok);
     metin aynı. Geçici hatada "Yeniden dene" (ad + hata metni aria-describedby ile okunur) */
  function satirBitti(is,tur,tekrar){
    is.li.classList.add('vk-is--bitti');
    if(tur){var ik=el('span','vk-is__ikon vk-is__ikon--'+tur,null,{'aria-hidden':'true'});ik.appendChild(ikon(tur==='ok'?'tamam':'unlem'));is.li.insertBefore(ik,is.li.firstChild);is.ik=ik}
    if(tekrar){var tb=el('button','btn btn-cizgi btn-kucuk vk-is__tekrar',L('Yeniden dene','Try again'),{type:'button','aria-describedby':is.adId+' '+is.dmId});
      tb.addEventListener('click',function(){yenidenDene(is)});is.li.appendChild(tb);is.tb=tb}
    temizleGuncelle();
  }
  /* [hak/ödeme] Yeniden dene aynı File ve aynı seçimlerle kuyruğa döner; yeni bir POST’tur, günlük sayaçtan bugünkü gibi bir hak düşer (K4).
     Düğme kalkarken odak satırın kendisine geçer (BODY’ye düşmez). Düğme önce gizlenir, tıklama olayı bitince DOM’dan çıkar: kitin
     dışarı tıklama denetimi (panel.contains) kopmuş hedefi panel dışı sayıp Yükle panelini kapatıyordu */
  function yenidenDene(is){
    if(S.kilit||!is.tb)return;
    var tb=is.tb,od=d.activeElement===tb;is.tb=null;tb.hidden=true;
    setTimeout(function(){if(tb.parentNode)tb.parentNode.removeChild(tb)},0);
    if(is.ik&&is.ik.parentNode)is.ik.parentNode.removeChild(is.ik);is.ik=null;
    is.li.classList.remove('vk-is--hata','vk-is--bitti');is.cub.setAttribute('value','0');is.dm.textContent=L('Sırada','Queued');
    /* kt2ux3: aynı parti sürerken yeniden denenen satır hata sayısından düşer (özet satırlarla çelişmez) */
    var pt=S.yukParti||S.yukBekle,hi=pt?pt.hatali.indexOf(is):-1;if(hi>=0){pt.hatali.splice(hi,1);pt.hata--}
    S.kuyruk.push(is);
    if(od){is.li.setAttribute('tabindex','-1');is.li.focus()}
    temizleGuncelle();sirayiIsle();yukDurumYaz();
  }
  function temizleGuncelle(){kuyrukTem.hidden=!$('.vk-is--bitti',kuyrukL)}
  /* "Bitenleri temizle": süren ve sıradaki satırlar kalır; liste boşalırsa kuyruk gizlenir; odak paneldeki "Dosya seç"e */
  kuyrukTem.addEventListener('click',function(){
    $$('.vk-is--bitti',kuyrukL).forEach(function(li){if(li.parentNode)li.parentNode.removeChild(li)});
    kuyrukL.hidden=!kuyrukL.firstChild;kuyrukTem.hidden=true;ozetSil();kuyrukKip();sec.focus();
  });
  /* ktux6 (YENİ-2): yükleme sürerken (çalışan ya da sıradaki dosya) sayfadan çıkışta tarayıcı uyarısı; kuyruk bitince dinleyici kalkar
     (bfcache engeli kalmaz). Yarım satır ve sayaç bugünkü gibi (değişiklik yok), yalnız kullanıcı uyarılır */
  var cikisDinle=false;
  function cikisUyari(e){e.preventDefault();e.returnValue=''}
  function cikisKoru(){var k=!!(S.calisiyor||S.kuyruk.length||S.kitKirli);if(k===cikisDinle)return;cikisDinle=k;if(k)window.addEventListener('beforeunload',cikisUyari);else window.removeEventListener('beforeunload',cikisUyari)}
  /* ktux6 (OZ-3b, UX-3, VE-15): hatasız kuyruk sonu tek toast ('basari'; kit canlı bölgesi bir kez duyurur). kt2ux3 (Ç1): hata varsa toast
     yok, özet kuyruğun başında (ozetYaz). Yeni kartlar 2 sn çerçeve; yüklenen dosya listede yoksa (süzgeç, arama ya da sıra) not + "Süzgeci temizle" */
  function bitisMetni(n,h){
    var ok=L(n+' dosya yüklendi',n===1?'1 file uploaded':n+' files uploaded'),hy=L(h+' dosya yüklenemedi',h===1?'1 file couldn’t be uploaded':h+' files couldn’t be uploaded');
    return (n&&h?ok+', '+hy:n?ok:hy)+'.';
  }
  var yeniZ=0,bitisT=null,partiNo=0;
  function yeniIsaretle(ids){
    var k=new Set(ids),say=0;clearTimeout(yeniZ);
    $$('.vk-kart',izgara).forEach(function(li){if(k.has(li.getAttribute('data-id'))){li.classList.add('vk-kart--yeni');say++}});
    if(say)yeniZ=setTimeout(function(){$$('.vk-kart--yeni',izgara).forEach(function(li){li.classList.remove('vk-kart--yeni')})},2000);
    return say;
  }
  function bitisBildir(p,cizildi){
    /* ktux6 inceleme (#2): liste beklerken yeni parti başladıysa (Yeniden dene) eski özet açılmaz; yeninin özeti konuşur */
    var n=p.ok.length,h=p.hata;if(p.durdu||!n&&!h||p.no!==partiNo)return;
    /* kt2ux3 inceleme: kuyrukta hatalı satır duruyorsa (biri yeniden denenip yüklendi) özet onu da sayar, kaybolmaz */
    h=Math.max(h,$$('.vk-is--hata',kuyrukL).length);
    /* ktux6 inceleme (#5): not yalnız tür, arama ya da sıra varsayılan değilken (50'den fazla dosyada ilk sayfa dışı süzgeç sayılmaz) */
    var gizli=false,suzgec=!!(S.tur||S.araHam||S.ara||S.sirala!=='yeni');
    if(cizildi&&n&&S.gorunum==='ana'){var gor=new Set(gorunen().map(function(v){return str(v.id)}));gizli=suzgec&&p.ok.some(function(id){return !gor.has(id)});yeniIsaretle(p.ok)}
    var metin=bitisMetni(n,h)+(gizli?' '+L('Süzgeç yüzünden bazıları görünmüyor.','Some are hidden by your filter.'):'');
    /* kt2ux4: partide tam bir logo, kitte logo yoksa tek eylem "Marka kitine ekle"; "Süzgeci temizle" varken çıkmaz */
    var logo=!gizli&&p.logo&&p.logo.length===1&&kitLogoYok()?p.logo[0]:null;
    if(h){ozetYaz(metin,gizli?p.ok:null,logo);return}
    var o={metin:metin,tur:'basari'};
    if(gizli){o.eylem=L('Süzgeci temizle','Clear filter');o.eylemFn=function(){suzgecTemizle(p.ok)}}
    else if(logo){o.eylem=L('Marka kitine ekle','Add to brand kit');o.eylemFn=function(){kitLogoKoy(logo)}}
    if(CK&&typeof CK.toast==='function')bitisT=CK.toast(o);else a.bildir(o.metin,'ok');
  }
  /* kt2ux3 (Ç1): hatalı partinin özeti. Odak taşınmaz, bir kez duyurulur: panel açıksa kuyruğun başındaki, kapalıysa baş satırındaki canlı
     bölge görünür (öteki gizli panelde sessizce yazılır, panel açılınca hazır). Etiket yazılırken sayfa kaydırılmaz */
  var ozetIds=null,ozetUzak=false,ozetLogo=null;
  /* kt2ux3 inceleme: kullanıcı aşağıda, ızgaradaysa sayfa yukarı çekilmez. Özet satır içinde sessiz yazılır (aria-live off),
     tek duyuru "Göster" eylemli toast'tadır. e'nin yarısı ya da görünür alanın dörtte biri kadarı sabit çubukların arasında mı */
  function gorusteMi(e){
    var r=e.getBoundingClientRect(),vh=window.innerHeight,pay=64;
    return Math.min(r.bottom,vh-pay)-Math.max(r.top,pay)>=Math.min(r.height/2,vh/4);
  }
  function uzakBitir(){
    if(!ozetUzak)return;ozetUzak=false;
    kuyrukO.removeAttribute('aria-live');basOzet.removeAttribute('aria-live');
    if(bitisT){bitisT.kapat();bitisT=null}
  }
  /* "Göster": panel kapalıysa açılır, hatalı satır ve özet görünür alana gelir, odak "Yeniden dene"de (yoksa "Dosya seç").
     Bir tur sonra: aynı tıklama kitte paneli kapatır, toast kapanırken odağı geri verir */
  function ozetGoster(){
    setTimeout(function(){
      if(yukB.getAttribute('aria-expanded')!=='true')yukB.click();
      var li=$('.vk-is--hata',kuyrukL),h=li&&$('.vk-is__tekrar',li)||sec;
      h.focus({preventScroll:true});gorunurYap(li);gorunurYap(kuyrukBas);
    },0);
  }
  function ozetKoy(e,m){e.textContent='';var ik=el('span','vk-is__ikon vk-is__ikon--hata',null,{'aria-hidden':'true'});ik.appendChild(ikon('unlem'));ekle(e,ik,el('span',null,m))}
  function ozetYaz(m,ids,logo){
    var acik=yukB.getAttribute('aria-expanded')==='true';ozetIds=ids;ozetLogo=logo||null;
    var uzak=!gorusteMi(acik?yukP:bas)&&!!CK&&typeof CK.toast==='function';
    if(uzak){ozetUzak=true;kuyrukO.setAttribute('aria-live','off');basOzet.setAttribute('aria-live','off')}
    ozetKoy(kuyrukO,m);kuyrukSuz.hidden=!ids;kuyrukKit.hidden=!ozetLogo;
    if(uzak){
      if(!acik){ozetKoy(basOzet,m);basSuz.hidden=!ids;basKit.hidden=!ozetLogo}
      bitisT=CK.toast({metin:m,tur:'hata',eylem:L('Göster','Show'),eylemFn:ozetGoster});return;
    }
    if(!acik){ozetKoy(basOzet,m);basSuz.hidden=!ids;basKit.hidden=!ozetLogo;return}
    var ae=d.activeElement;if(ae===etI)return;
    gorunurYap($('.vk-is--hata',kuyrukL));gorunurYap(kuyrukBas);
  }
  function basOzetSil(){basOzet.textContent='';basSuz.hidden=true;basKit.hidden=true}
  function ozetSil(){uzakBitir();kuyrukO.textContent='';kuyrukSuz.hidden=true;kuyrukKit.hidden=true;ozetIds=null;ozetLogo=null;basOzetSil()}
  /* özetteki "Süzgeci temizle": panel kapanır (yeni kartlar altında kalmasın), hata sayısı kuyruğun başında durur */
  function ozetSuz(){
    var ids=ozetIds;if(!ids)return;ozetIds=null;uzakBitir();
    if(yukB.getAttribute('aria-expanded')==='true')yukB.click();
    yukB.focus();basOzetSil();kuyrukSuz.hidden=true;
    var m=kuyrukO.lastChild,no=L(' Süzgeç yüzünden bazıları görünmüyor.',' Some are hidden by your filter.');if(m)m.textContent=m.textContent.replace(no,'');
    suzgecTemizle(ids);
  }
  /* kt2ux4 (OZ-5): yüklenen tek logo → marka kiti. Yazım yalnız bu düğmeyle; güncel kit okunur, yalnız ana logo eklenir (varlik-kit.js) */
  function logoMu(is){var t=V.turBul(is.f&&is.f.type,is.f&&is.f.name,!!is.logo);return !!t&&t.tur==='logo'}
  function kitLogoYok(){return !!kitK&&!kitAc.hidden&&typeof kitK.logoYok==='function'&&kitK.logoYok()}
  function ozetKitGizle(){
    ozetLogo=null;var ae=d.activeElement,k=ae===kuyrukKit?sec:ae===basKit?yukB:null;
    kuyrukKit.hidden=true;basKit.hidden=true;if(k)k.focus({preventScroll:true});
  }
  var kitKoyan=false;
  function kitKoyMesgul(v){
    kitKoyan=v;
    [kuyrukKit,basKit].forEach(function(b){
      b.textContent=v?L('Ekleniyor…','Adding…'):L('Marka kitine ekle','Add to brand kit');
      if(v){b.setAttribute('aria-busy','true');b.setAttribute('aria-disabled','true')}else{b.removeAttribute('aria-busy');b.removeAttribute('aria-disabled')}
    });
  }
  function kitLogoKoy(id){
    if(kitKoyan||!id||!kitK||typeof kitK.logoKoy!=='function')return Promise.resolve();
    kitKoyMesgul(true);
    return kitK.logoKoy(id).then(function(r){
      kitKoyMesgul(false);
      var t=CK&&typeof CK.toast==='function'?CK.toast:function(o){a.bildir(o.metin,o.tur==='hata'?'hata':'ok')};
      if(r.ok){ozetKitGizle();t({metin:L('Logo marka kitine eklendi.','Logo added to your brand kit.'),tur:'basari'});return}
      if(r.dolu){ozetKitGizle();t({metin:L('Marka kitinde zaten bir logo var; değiştirilmedi.','Your brand kit already has a logo, so nothing changed.')});return}
      if(!r.m)return;
      /* özet görünürse düğmesi yerinde durur; bitiş toast'ı kapandıysa yeniden deneme hata toast'ındadır */
      t(ozetLogo?{metin:r.m,tur:'hata'}:{metin:r.m,tur:'hata',eylem:L('Yeniden dene','Try again'),eylemFn:function(){kitLogoKoy(id)}});
    }).then(null,function(){kitKoyMesgul(false)});
  }
  [kuyrukKit,basKit].forEach(function(b){b.addEventListener('click',function(){kitLogoKoy(ozetLogo)})});
  kuyrukSuz.addEventListener('click',ozetSuz);basSuz.addEventListener('click',ozetSuz);
  /* toast’taki "Süzgeci temizle": tür Tümü, arama boş, sıra En yeni (çöpteyse ana listeye döner); liste gelince yeni kartlar çerçeveli,
     odak ilk yeni kartın düğmesinde */
  function suzgecTemizle(ids){
    clearTimeout(araZ);araI.value='';S.ara='';S.araHam='';araSayfa=0;S.tur='';
    $$('[role="radio"]',turG).forEach(function(x){var t=x.getAttribute('data-deger')==='tumu';x.setAttribute('aria-checked',t?'true':'false');x.tabIndex=t?0:-1});
    if(S.sirala!=='yeni'){S.sirala='yeni';siraGuncelle()}
    if(S.gorunum!=='ana'){S.gorunum='ana';urlYaz(true);gorunumAyarla(false)}else urlYaz(false);
    return yukleListe(false).then(function(ok){if(ok!==true)return;yeniIsaretle(ids);var k=$('.vk-kart--yeni',izgara),h=k&&(birincil(k)||$('.vk-menu',k));if(h)h.focus()});
  }
  sec.addEventListener('click',function(){girdi.click()});
  /* ktux5: boş karttaki "Dosya seç" aynı gizli girdiyi tek dokunuşta açar. Kart ya da panel dışından seçilen dosyalarda kuyruk
     (paneldeki ilerleme) görünsün diye panel açılır — sayfa geneli bırakmayla aynı */
  bosSec.addEventListener('click',function(){girdi.click()});
  girdi.addEventListener('change',function(){var f=girdi.files;if(f&&f.length&&!a.ORNEK&&yukB.getAttribute('aria-expanded')!=='true')yukB.click();kuyrugaEkle(f);girdi.value=''});
  /* ktux5 (OZ-7): panel açıkken paneldeki "Dosya seç" birincil, Yükle nötr; kapanınca geri döner. data-birincil taşınır (PJ aday
     kuralı aynen) ve kabuk işareti aynı karede yeniden hesaplanır (smcBirincil; yoksa panel.js gözlemcisi boşta yapar) */
  function panelBirincil(){
    var ac=yukB.getAttribute('aria-expanded')==='true';yukDurumYaz();logoYer();if(ac)basOzetSil();
    /* ktux8: kota doluyken paneldeki "Dosya seç" birincil olmaz (birincil kota kutusundaki "Büyük dosyaları göster") */
    /* kt2ux3: kuyruk doluyken de değil (çizgi düğme) */
    if(kotaDolu()||kitOnde()||!kuyrukL.hidden)ac=false;
    if(ac===sec.hasAttribute('data-birincil'))return;
    if(ac)sec.setAttribute('data-birincil','');else sec.removeAttribute('data-birincil');
    if(typeof window.smcBirincil==='function')window.smcBirincil();
  }
  if(typeof MutationObserver==='function')new MutationObserver(panelBirincil).observe(yukB,{attributes:true,attributeFilter:['aria-expanded']});
  /* "Marka kitini kur": kit satırını açar, odak özetine (ekrana kayar) */
  bosKit.addEventListener('click',function(){if(kitAc.hidden)return;kitAc.open=true;var oz=$('.vk-kit-ac__ozet',kitAc);if(oz)oz.focus()});
  /* süzgeç boşu: "Tümü"ye döner (kit ck-seg tıklaması ck-secim olayını yollar; kit yoksa düz tıklama yedeği) */
  bosSuzT.addEventListener('click',function(){var t=$('[data-deger="tumu"]',turG);if(t){t.click();t.focus()}});
  /* boş kart bırakma hedefi: yalnız görünüm; kuyruğa alma aşağıdaki sayfa geneli bırakmada (panel açılır) */
  ['dragenter','dragover'].forEach(function(t){bos.addEventListener(t,function(e){if(bosKip==='ilk'&&dosyaSurukleme(e)){e.preventDefault();bos.classList.add('vk-birak--uzerinde')}})});
  ['dragleave','drop'].forEach(function(t){bos.addEventListener(t,function(e){if(t==='dragleave'&&bos.contains(e.relatedTarget))return;bos.classList.remove('vk-birak--uzerinde')})});
  ['dragenter','dragover'].forEach(function(t){birak.addEventListener(t,function(e){e.preventDefault();birak.classList.add('vk-birak--uzerinde')})});
  ['dragleave','drop'].forEach(function(t){birak.addEventListener(t,function(e){e.preventDefault();if(t==='dragleave'&&birak.contains(e.relatedTarget))return;birak.classList.remove('vk-birak--uzerinde')})});
  birak.addEventListener('drop',function(e){kuyrugaEkle(e.dataTransfer&&e.dataTransfer.files)});
  /* Sayfanın başka yerine bırakılan dosya tarayıcıda açılmasın; kütüphane görünürken ve diyalog kapalıyken yüklemeye alınır (panel açılır) */
  function dosyaSurukleme(e){return !!e.dataTransfer&&[].indexOf.call(e.dataTransfer.types||[],'Files')>=0}
  d.addEventListener('dragover',function(e){if(dosyaSurukleme(e))e.preventDefault()});
  d.addEventListener('drop',function(e){
    if(birak.contains(e.target)||!e.dataTransfer||!e.dataTransfer.files||!e.dataTransfer.files.length)return;
    e.preventDefault();
    if(ana.hidden||!ana.isConnected||$('dialog[open]'))return;
    if(yukB.getAttribute('aria-expanded')!=='true')yukB.click();
    kuyrugaEkle(e.dataTransfer.files);
  });

  /* ---- Süzgeç olayları ---- */
  turG.addEventListener('ck-secim',function(e){
    var dg=e.detail&&e.detail.deger,yeni=dg==='tumu'?'':str(dg);if(yeni===S.tur)return;
    S.tur=yeni;yukleListe(false);
  });
  /* kit yoksa (bilesenler.js yüklenemedi) düz tıklama yedeği */
  if(!CK)turG.addEventListener('click',function(e){var b=e.target.closest('[role="radio"]');if(!b)return;
    $$('[role="radio"]',turG).forEach(function(x){x.setAttribute('aria-checked',x===b?'true':'false')});
    var yeni=b.getAttribute('data-deger')==='tumu'?'':b.getAttribute('data-deger');if(yeni!==S.tur){S.tur=yeni;yukleListe(false)}});
  var araZ=0;
  /* K2: arama metni URL'ye (replaceState) yazılır; sunucu destekliyse liste q ile yeniden istenir, yoksa yüklenenler süzülür */
  function araUygula(){
    var ham=araI.value.trim().slice(0,80),q=ham.toLocaleLowerCase('tr');
    if(q===S.ara&&ham===S.araHam)return;S.araHam=ham;S.ara=q;araSayfa=0;urlYaz(false);
    if(S.gorunum==='cop'){copYukle(false);return}
    if(sunucuAra()){yukleListe(false);return}
    ciz();durum.textContent=sonucMetni(gorunen().length);
    araDevam();
  }
  function araTemizle(){clearTimeout(araZ);araI.value='';araUygula();araI.focus()}
  /* ktux7 (UX-6): etiket tıklaması arama kutusuna değer olarak yazar ve hemen süzer (sunucu ad + etiket arar: tek q= isteği);
     kart yeniden çizileceği için odak arama kutusuna geçer (Esc ile temizlenir) */
  function etiketAra(t){t=str(t).slice(0,80);if(!t)return;clearTimeout(araZ);araI.value=t;araUygula();araI.focus()}
  /* ktux7: genişlik eşiği değişince çizili küçük resim düğmelerinin sekme/okuma durumu güncellenir */
  aracDuzen();
  /* ktux8 inceleme (#3): ekran 561 üstüne genişleyince açık ⋯ paneli kapanır (düğme gizli kalır, geri daralınca menü kendiliğinden açık
     görünmez); odak ⋯ ya da panelindeyse satırdaki asıl Seç / Çöp kutusu düğmesine geçer. Daralınca tersi: odak gizlenen Seç / Çöp
     kutusu düğmesindeyse ⋯ düğmesine */
  function digerKapat(){
    /* ktux12: Seç çubuğu — genişleyince açık ⋯ paneli kapanır (odak içindeyse "Tümünü seç"e); daralınca gizlenen "Tümünü seç"teki odak ⋯'e */
    if(dar()){if(d.activeElement===tumB&&gorunurMu(secDigerB))secDigerB.focus()}
    else{var so=secDigerA.contains(d.activeElement);if(!secDigerP.hidden){secDigerB.click();if(!secDigerP.hidden){secDigerP.hidden=true;secDigerB.setAttribute('aria-expanded','false')}}if(so&&gorunurMu(tumB))tumB.focus()}
    if(dar()){if((d.activeElement===secKipB||d.activeElement===copB)&&gorunurMu(digerB))digerB.focus();return}
    var od=digerA.contains(d.activeElement)?d.activeElement:null;
    if(!digerP.hidden){digerB.click();if(!digerP.hidden){digerP.hidden=true;digerB.setAttribute('aria-expanded','false')}}
    if(!od)return;
    var h=od===digerCop&&gorunurMu(copB)?copB:gorunurMu(secKipB)?secKipB:gorunurMu(copB)?copB:null;
    if(h)h.focus();else odakYedek();
  }
  if(darMq){var darDegis=function(){digerKapat();if(!S.secKip)$$('button.vk-kucuk',izgara).forEach(function(b){kucukErisim(b)});aracDuzen()};if(typeof darMq.addEventListener==='function')darMq.addEventListener('change',darDegis);else if(typeof darMq.addListener==='function')darMq.addListener(darDegis)}
  araI.addEventListener('input',function(){clearTimeout(araZ);araZ=setTimeout(araUygula,300)});
  araI.addEventListener('search',function(){clearTimeout(araZ);araUygula()});
  araI.addEventListener('keydown',function(e){if(e.key==='Escape'&&araI.value){e.preventDefault();araTemizle()}});
  /* f16: "/" arama kutusuna odak — metin alanı/contenteditable/açık menü içinde, açık diyalogda (dialog[open], mobil menü aria-modal)
     ya da Ctrl/Meta/Alt basılıyken çalışmaz; kutu görünmüyorsa (kilit, kapalı, Seç kipi dışı durumlar) dokunmaz. Çöp görünümünde
     aynı kutu copArac'a taşındığı için tek dinleyici iki görünümü de kapsar. Yakalama evresinde (capture) kurulur: kabuktaki
     komut paleti (ust-hesap.js, kabarcık evresi) "/"yu da dinler ve defaultPrevented ise atlar; Kütüphanede "/" sayfa aramasına
     gider, palet Ctrl/⌘K ile açılır (palet düğmesinin aria-keyshortcuts'ı zaten yalnız Ctrl/⌘K). */
  /* f18: menü/açılır panel İÇİNDEYKEN de (odak ⋯/Sırala öğesinde, Yükle panelinde ya da kabuk hesap menüsünde) "/" buraya
     gelir: önceden [role=menu]/.ck-acilir__panel içinde dönülüyordu, kabuk dinleyicisi (kabarcık) hedef metin alanı olmadığı için
     paleti açıyordu. Şimdi açık menü kapanır, odak aramaya geçer. f19: arama kutusu görünmüyorsa (kilit/kapalı) sayfa araması yok;
     menü kapanır, odak tetikleyiciye döner ve olay geçirilir (preventDefault yok) — kabuk paleti gövdedeki gibi açılır, kapanınca
     odağı tetikleyiciye geri verir (önce: menüde palet yok, gövdede palet var — tutarsızdı). Metin alanı/contenteditable (Yükle panelindeki etiket kutusu dahil) içinde "/"
     yazı olarak kalır; açık diyalogda hiçbir şey yapılmaz. TR klavyede "/" Shift+7: e.key '/' karşılaştırılır, Shift serbest. */
  var VK_POP='.ck-acilir__panel,[role="menu"],.st-menu';
  function vkPopKapat(){
    var ilk=null;
    [].forEach.call(d.querySelectorAll('[aria-controls][aria-expanded="true"]'),function(b){
      var p=d.getElementById(b.getAttribute('aria-controls'));
      if(p&&!p.hidden&&p.matches(VK_POP)){if(!ilk)ilk=b;b.click()}
    });
    return ilk;
  }
  d.addEventListener('keydown',function(e){
    if(e.key!=='/'||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.isComposing||e.keyCode===229||e.repeat)return;
    var t=e.target;
    if(t&&t.nodeType===1&&(t.isContentEditable||t.closest('input,textarea,select,[contenteditable]:not([contenteditable="false"])')))return;
    if(d.querySelector('dialog[open],[aria-modal="true"]'))return;
    var icinde=!!(t&&t.nodeType===1&&t.closest(VK_POP)),hazir=!araI.disabled&&araI.getClientRects().length>0&&!araI.closest('[inert]');
    if(!hazir){if(icinde){var tt=vkPopKapat();if(tt)tt.focus()}return}
    e.preventDefault();
    /* f17: fareyle açılmış menü (odak tetikleyicide) açık kalmasın — kit dışarı odakta kapatmaz; tetikleyici click() ile kapanır.
       f18: aynı kapatma odak menünün içindeyken de; kabuk hesap menüsü (.st-menu, #hesap-dugme aria-controls) dahil */
    vkPopKapat();
    araI.focus();araI.select();
  },true);
  bosT.addEventListener('click',araTemizle);
  copBosT.addEventListener('click',araTemizle);
  /* ktux1: EN tekil ("Showing 1 file."); hiç dosya yokken duyuru ekranda görünen boş metnin aynısı (çöpte çöp boş metni; inceleme) */
  /* ktux11 (VE-5): daha fazla sayfa varken sayı yüklenen sayfayı değil gerçeği söyler — süzgeçsiz "50 / 70 dosya gösteriliyor." (kota.adet:
     çöp dışı tüm dosyalar); aramada ya da tür süzgecinde toplam bilinmez: "İlk 50 sonuç gösteriliyor." (çöpte arama da). Eski worker
     (istemci süzgeci) ve son sayfada bugünkü metin */
  function sonucMetni(n){var b=S.gorunum==='cop'?copBos.textContent:bosDuyuru;if(!n&&b)return b;
    var cop=S.gorunum==='cop',devami=cop?copSonraki:S.sonraki,t=S.kota&&Number(S.kota.adet);
    if(devami&&sunucuSuzdu()){
      if(cop?S.ara:S.ara||S.tur)return L('İlk '+n+' sonuç gösteriliyor.','Showing the first '+n+' results.');
      if(!cop&&t>n)return L(n+' / '+t+' dosya gösteriliyor.','Showing '+n+' of '+t+' files.');
    }
    return S.ara?L('Aramaya uyan '+n+' dosya.',n===1?'1 file matches your search.':n+' files match your search.'):L(n+' dosya gösteriliyor.',n===1?'Showing 1 file.':'Showing '+n+' files.')}
  /* kt2ux7 (UX-8): önizleme başlığındaki sıra ("3 / 70"). Bütün sayfalar yüklüyse toplam listedeki sayı; değilse süzgeçsizde
     kota.adet, arama ya da türde toplam bilinmez: "3 / 50+" */
  function onizSira(id){
    var l=gorunen(),n=l.length,i=0,t=S.kota&&Number(S.kota.adet);while(i<n&&str(l[i].id)!==id)i++;
    if(i>=n)return '';
    return (i+1)+' / '+(!S.sonraki?n:!S.ara&&!S.tur&&t>n?t:n+'+');
  }
  /* K2: Sırala */
  /* ktux13 (VE-11): çöpte "En yeni" silinme zamanına göredir (W COP_SIRA_SQL) → etiketi "En son silinen" (sunucu değeri yeni aynı) */
  function siraAd(s){return s[0]==='yeni'&&S.gorunum==='cop'?L('En son silinen','Recently deleted'):s[1]}
  function siraGuncelle(){
    var s=siraBul(S.sirala)||SIRA[0];
    var t=L('Sırala: ','Sort: ')+siraAd(s);siraMetin.textContent=t;siraB.setAttribute('aria-label',t);
    $$('[data-sirala]',siraL).forEach(function(b){var k=b.getAttribute('data-sirala'),o=siraBul(k);b.setAttribute('aria-pressed',k===s[0]?'true':'false');if(o)b.textContent=siraAd(o)});
    /* destek kesinleşmeden (arama() null) gizli; eski worker ise (VC.arama()===false) gizli kalır ve sıra 'yeni'ye döner */
    var gizli=!!VC&&!a.ORNEK&&VC.arama()!==true,yok=gizli&&VC.arama()===false;
    if(yok&&S.sirala!=='yeni'){S.sirala='yeni';urlYaz(false);siraGuncelle();return}
    if(gizli&&(siraA.contains(d.activeElement)||d.activeElement===kotaYonB))araI.focus();
    siraA.hidden=gizli;kotaYonB.hidden=gizli;
  }
  siraL.addEventListener('click',function(e){
    var b=e.target.closest('[data-sirala]');if(!b)return;
    var k=b.getAttribute('data-sirala');if(!CK){siraP.hidden=true;siraB.setAttribute('aria-expanded','false')}
    siraB.focus();if(k===S.sirala)return;
    S.sirala=k;siraGuncelle();urlYaz(true);
    if(S.gorunum==='cop')copYukle(false);else yukleListe(false);
  });
  if(!CK)siraB.addEventListener('click',function(){var ac=siraP.hidden;siraP.hidden=!ac;siraB.setAttribute('aria-expanded',ac?'true':'false')});
  dahaB.addEventListener('click',function(){if(a.bosMu(dahaB))return;var n0=gorunurKartlar().length,bit=a.mesgul(dahaB,L('Yükleniyor…','Loading…'));
    if(imlecEski())n0=-1;   /* liste baştan gelir: "daha gösteriliyor" değil sonuç metni, odak ilk karta */
    yukleListe(true).then(function(ok){bit();if(ok===true)dahaSonra(n0)},bit)});
  /* ktux1 (HI-4): son sayfada düğme gizlenince odak BODY'ye düşmesin — ilk yeni kartın birincil düğmesine (Seç kipinde kutusuna) geçer;
     durum satırı kaç dosyanın eklendiğini söyler. Yeni kart yoksa (istemci araması eşleşmedi) düğme görünürse odak onda kalır. */
  function dahaSonra(n0){
    var kartlar=gorunurKartlar(),n=kartlar.length,ek=n-n0;
    if(n0<0){n0=0;ek=n}
    else if(ek>0)durum.textContent=L(ek+' dosya daha gösteriliyor, toplam '+n+'.','Loaded '+ek+(ek===1?' more file, ':' more files, ')+n+' in total.');
    /* ktux11b: Seç kipinde birincil onay kutusudur; kip dışında kurulu (gizli) onay kutusuna odak verilmez */
    var k=ek>0?kartlar[n0]:null,h=k&&(birincil(k)||(!S.secKip&&$('.vk-menu',k)));
    if(!h&&dahaB.hidden&&n)h=birincil(kartlar[n-1])||(!S.secKip&&$('.vk-menu',kartlar[n-1]));
    if(h)h.focus();
  }

  /* ---- Seç kipi ---- */
  function secKipAyarla(ac){
    S.secKip=!!ac;secKipB.setAttribute('aria-pressed',S.secKip?'true':'false');
    if(!S.secKip)S.secili.clear();
    /* ktux11 (HI-8): ciz() yok. ktux11b: kök sınıf onay kutularını gösterir, ⋯ satırlarını saklar (C, visibility: kart boyu aynı,
       ızgara yeniden yerleşmez); kartSec yalnız değişen öznitelikleri yazar. Kartlar sınıftan önce: dar ekranda küçük resmin tabindex
       yazımı tarayıcıya stili hemen hesaplatır — sınıf henüz değişmemişken bu hesap boştur, asıl hesap karede bir kez yapılır */
    for(var c=izgara.firstElementChild;c;c=c.nextElementSibling)kartSec(c,S.secKip);
    izgara.classList.toggle('vk-izgara--sec',S.secKip);
    seciliGuncelle();
  }
  secKipB.addEventListener('click',function(){secKipAyarla(!S.secKip)});
  /* ktux11b inceleme (B1): Seç'e basılmadan hemen önce çubuk ısıtılır (görünmez, aynı görevde) */
  ['pointerenter','pointerdown','focus'].forEach(function(t){secKipB.addEventListener(t,barIsit);digerSec.addEventListener(t,barIsit)});
  secVaz.addEventListener('click',function(){secKipAyarla(false);var h=secDonus();if(h)h.focus()});
  /* kip: 'tum' görünenlerin hepsini seçer, 'temizle' tüm seçimi kaldırır, yoksa (≥561 düğmesi) ikisi arasında geçer */
  function tumSec(kip){
    var gor=gorunen().filter(secilir),hepsi=gor.length>0&&gor.every(function(v){return S.secili.has(str(v.id))});
    if(kip==='temizle')S.secili.clear();
    else gor.forEach(function(v){if(hepsi&&kip!=='tum')S.secili.delete(str(v.id));else S.secili.add(str(v.id))});
    $$('[data-vk="sec"]',izgara).forEach(function(c){c.checked=S.secili.has(c.getAttribute('data-id'));c.closest('.vk-kart').classList.toggle('vk-kart--secili',c.checked)});
    seciliGuncelle();
  }
  tumB.addEventListener('click',function(){tumSec('')});
  /* ktux12: ⋯ öğeleri (kit paneli tıklamada kapatır); odak ⋯ düğmesine döner (öğe gizlenebilir) */
  secTumOge.addEventListener('click',function(){tumSec('tum');secDigerB.focus()});
  secTemizOge.addEventListener('click',function(){tumSec('temizle');secDigerB.focus()});
  izgara.addEventListener('change',function(e){var c=e.target.closest('[data-vk="sec"]');if(!c)return;
    var id=c.getAttribute('data-id');if(c.checked)S.secili.add(id);else S.secili.delete(id);
    c.closest('.vk-kart').classList.toggle('vk-kart--secili',c.checked);seciliGuncelle()});

  /* ---- Diyaloglar ---- */
  var dSil=$('#dlg-vk-sil'),silMetin=$('#vk-sil-metin'),silEvet=$('#vk-sil-evet'),silIds=[];
  var dDuz=$('#dlg-vk-duz'),duzForm=$('#vk-duz-form'),duzAd=$('#vk-duz-ad'),duzEt=$('#vk-duz-et'),duzId='';
  var dOn=$('#dlg-vk-oniz'),onBas=$('#vk-oniz-b'),onGovde=$('#vk-oniz-govde'),onMeta=$('#vk-oniz-meta'),onYayin=$('#vk-oniz-yayin'),onDuyuru=$('#vk-oniz-duyuru'),
    onIndir=$('#vk-oniz-indir'),onDuz=$('#vk-oniz-duz'),onGezK=$('#vk-oniz-gez'),onOnceki=$('#vk-oniz-onceki'),onSonraki=$('#vk-oniz-sonraki'),onSahne=$('#vk-oniz-sahne'),onSira=$('#vk-oniz-sira'),onNot=$('#vk-oniz-not');
  /* Eski worker (çöp kutusu yok): onaylı, kalıcı silme */
  function silSor(ids,tetik){
    if(!ids.length||!dSil)return;silIds=ids.slice();
    var tek=ids.length===1?bul(ids[0]):null;
    /* çöp desteği bilinmiyor (sunucuya ulaşılamadı): worker çöpe de taşıyabilir, kalıcı da silebilir; kesin söz verilmez */
    if(VC&&VC.destek()===null){
      var kim=tek?'“'+str(tek.ad)+'”':'';
      silMetin.textContent=tek?L(kim+' silinecek. Çöp kutusuna ulaşılamadı; dosya kalıcı olarak silinebilir.',kim+' will be deleted. The trash could not be reached; the file may be deleted permanently.')
        :L(ids.length+' dosya silinecek. Çöp kutusuna ulaşılamadı; dosyalar kalıcı olarak silinebilir.',ids.length+' files will be deleted. The trash could not be reached; the files may be deleted permanently.');
      a.dlgAc(dSil,tetik);return;
    }
    silMetin.textContent=tek?L('“'+str(tek.ad)+'” kalıcı olarak silinecek. Bu işlem geri alınamaz.','“'+str(tek.ad)+'” will be permanently deleted. This cannot be undone.')
      :L(ids.length+' dosya kalıcı olarak silinecek. Bu işlem geri alınamaz.',ids.length+' files will be permanently deleted. This cannot be undone.');
    a.dlgAc(dSil,tetik);
  }
  if(silEvet)silEvet.addEventListener('click',function(){
    if(a.bosMu(silEvet))return;if(ornekMi()){dSil.close();return}
    var ids=silIds.slice(),bit=a.mesgul(silEvet,L('Siliniyor…','Deleting…')),hata=null,silinen=0,copa=[],kitte=new Set(S.kitIds||[]);
    /* VC varsa yanıt cop:true mu diye bakılır (destek bilinmezken sunucu çöpe taşımış olabilir) */
    var silFn=VC?VC.copeTasi:V.sil;
    ids.reduce(function(p,id){return p.then(function(){return silFn(id).then(function(j){
      if(j&&j.ok!==false&&j.silindi){silinen++;S.secili.delete(id);if(VC&&j.kalici===false&&j.yarim!==true)copa.push(id)}else if(j&&j._s===404){silinen++;S.secili.delete(id)}else if(!hata)hata=j||{};
    })})},Promise.resolve()).then(function(){
      bit();dSil.close();
      var h=$('#h-kutuphane');
      if(hata)hataYaz(hata);
      else if(copa.length){
        var cm=copa.length===1?L('Dosya çöp kutusuna taşındı.','File moved to trash.'):L(copa.length+' dosya çöp kutusuna taşındı.',copa.length+' files moved to trash.');
        if(copa.some(function(id){return kitte.has(id)}))cm+=' '+KIT_COP_M;
        if(CK&&typeof CK.toast==='function')CK.toast({metin:cm,tur:'basari',eylem:L('Geri al','Undo'),eylemFn:function(){geriAlCalis(copa)},odakGeri:h});
        else a.bildir(cm,'ok');
      }
      else a.bildir(silinen===1?L('Dosya silindi.','File deleted.'):L(silinen+' dosya silindi.',silinen+' files deleted.'),'ok');
      copSayac();kitTazele(ids);
      if(h)h.focus({focusVisible:false});
      if(S.secKip&&!S.secili.size)secKipAyarla(false);
      yukleListe(false);
    });
  });

  /* ---- K1: Sil → çöp kutusuna taşı + 8 sn "Geri al" ---- */
  function silBasla(ids,tetik){
    if(!ids.length)return;if(ornekMi())return;
    if(!VC||VC.destek()===false){silSor(ids,tetik);return}
    if(VC.destek()===true){copeTasiCalis(ids,tetik);return}
    VC.durumAl().then(function(r){if(r&&r.destek===true)copeTasiCalis(ids,tetik);else{ciz();silSor(ids,d.body.contains(tetik)?tetik:null)}},function(){silSor(ids,tetik)});
  }
  /* kt2ux2: silme ve geri alma istekleri tek sırada gider (ekran hemen değişir; art arda silme düşmez, aynı dosyanın geri alma ve yeniden
     silmesi yer değiştirmez) */
  var copSira=Promise.resolve();
  function siraya(f){var p=copSira.then(f);copSira=p.then(function(){},function(){});return p}
  /* ktux12: toplu taşıma sonucu tek toast metni (VE-6 kısmi, VE-2 budama, VE-1 yarım). r = {geri[], yarim[], basarisiz, budanan}; geri =
     çöpte duran ve geri alınabilen dosyalar (tasinan − kalici). Adlar textContent ile yazılır (toast metni). */
  function copOzet(r,adlar,kitte){
    var c=[],g=r.geri.length,f=r.basarisiz;
    if(g&&f)c.push(L(g+' dosya çöp kutusuna taşındı, '+f+' dosya taşınamadı.',(g===1?'1 file':g+' files')+' moved to trash, '+f+(f===1?' file':' files')+' could not be moved.'));
    else if(g)c.push(g===1?L('“'+adlar[r.geri[0]]+'” çöp kutusuna taşındı.','“'+adlar[r.geri[0]]+'” moved to trash.'):L(g+' dosya çöp kutusuna taşındı.',g+' files moved to trash.'));
    if(g&&r.geri.some(function(id){return kitte.has(id)}))c.push(KIT_COP_M);
    var y=r.yarim.length;
    /* ktux12 inceleme (#3): birden çok yarım dosya da aynı fiille ("kaldırıldı"; plan: toplu yarim[] aynı biçimde) */
    if(y)c.push(y===1?L('“'+adlar[r.yarim[0]]+'” kaldırıldı.','“'+adlar[r.yarim[0]]+'” removed.'):L(y+' dosya kaldırıldı.',y+' files removed.'));
    var b=r.budanan;
    if(b)c.push(L('Çöp kutusu dolu olduğu için '+b+' dosya kalıcı olarak silindi.',b===1?'The trash was full, so 1 file was permanently deleted.':'The trash was full, so '+b+' files were permanently deleted.'));
    return c.join(' ');
  }
  /* ktux12 (HI-7): birden çok dosya ve uç varken tek istek (VC.copeTasiToplu, 50'lik parçalar); uç 404 ise bugünkü sıralı /sil yolu */
  function copeTasiCalis(ids,tetik){
    if(tetik&&a.bosMu(tetik))return;
    ids=ids.filter(function(id){return !gizliMi(id)});if(!ids.length)return;
    var toplu=tetik===topluSil;
    if(toplu){topluMesgul=true;topluSil.classList.add('vk-toplu-sil--mesgul');topluUzun.textContent=L('Taşınıyor…','Moving…');topluSil.setAttribute('aria-label',L('Taşınıyor…','Moving…'))}
    var bit0=tetik?a.mesgul(tetik,toplu?L('Taşınıyor…','Moving…'):L('Çöp kutusuna taşınıyor…','Moving to trash…')):function(){};
    var bit=function(){bit0();if(toplu){topluMesgul=false;topluSil.classList.remove('vk-toplu-sil--mesgul');seciliGuncelle()}};
    var adlar={};ids.forEach(function(id){var v=bul(id);adlar[id]=v?str(v.ad):''});
    /* ktux9 (VE-3c): taşımadan önceki kayıtlı kit logoları (toast metninin ikinci cümlesi) */
    var kitte=new Set(S.kitIds||[]);
    /* tek kart menüden silinince odak aynı sıradaki karta (yoksa öncekine) gider; başlığa düşmez. ktux11: kart yerinde kalktığı için sıra
       artık yüklenen tüm sayfalarda doğru (önce liste ilk 50'ye dönüyor, odak ilgisiz karta gidiyordu) */
    var sira=ids.length===1&&!S.secKip?gorunen().map(function(v){return str(v.id)}).indexOf(ids[0]):-1;
    var tasinan=[],kaliciB=[],yarim=[],budanan=0,basarisiz=0,kalici=0,kalan=[],hata=null,i=0,basarisizIds=[],sonKota=null;
    /* kt2ux2 (HI-1): kart yanıtı beklemeden gizlenir; tek kartta odak hemen aynı sıradaki karta geçer (toplu silmede çöp düğmesinde kalır) */
    var h=$('#h-kutuphane'),kayit=new Map(),odakH=null;
    ids.forEach(function(id){var e={tur:'git',v:bul(id)||null,no:Infinity};islem.set(id,e);kayit.set(id,e)});
    ogeGizle(ids);
    function siradaki(){var ks=gorunurKartlar(),k=sira>=0?ks[Math.min(sira,ks.length-1)]:null;return k?birincil(k)||$('.vk-menu',k):null}
    if(sira>=0){odakH=siradaki()||h;if(odakH)odakH.focus({focusVisible:odakH!==h})}
    /* silinemeyen tek kart geri geldi: odak boşta ya da başlıktaysa ona döner; kullanıcı ya da komşu karttaki odak yerinde */
    function odakDon(){var ae=d.activeElement,k=sira>=0&&(!ae||ae===d.body||ae===h)?siradaki():null;if(k)k.focus()}
    function bitti(l){l.forEach(function(id){var e=kayit.get(id);if(e)e.no=istekNo})}
    function adim(){
      if(i>=ids.length)return Promise.resolve();
      var id=ids[i++];
      return VC.copeTasi(id).then(function(j){
        if(j&&j.kota)sonKota=j.kota;
        if(j&&j.ok!==false&&j.silindi){S.secili.delete(id);if(j.kalici){kalici++;kalan=ids.slice(i);return}
          if(j.yarim===true)yarim.push(id);else{tasinan.push(id);budanan+=typeof j.budanan==='number'&&j.budanan>0?j.budanan:0}}
        else if(j&&j._s===404)S.secili.delete(id);
        else{basarisiz++;basarisizIds.push(id);if(!hata)hata=j||{}}
        return adim();
      });
    }
    function sirali(){return adim()}
    function topluYol(){
      return VC.copeTasiToplu(ids).then(function(r){
        if(!r||!r.uc)return sirali();
        tasinan=r.tasinan;yarim=r.yarim;kaliciB=r.kalici;budanan=r.budanan;basarisiz=r.basarisiz.length;basarisizIds=r.basarisiz.slice();hata=r.hata;
        /* taşınan, kaldırılan ve hiçbir listede olmayan (çöpte / yok: sıralı yoldaki 404 gibi) seçimden düşer; taşınamayanlar seçili kalır */
        ids.forEach(function(id){if(r.basarisiz.indexOf(id)<0)S.secili.delete(id)});
        if(typeof V.blobBirak==='function')tasinan.concat(yarim).forEach(function(id){V.blobBirak(id,'hepsi')});
      });
    }
    siraya(function(){return ids.length>1&&typeof VC.copeTasiToplu==='function'&&VC.toplu()!==false?topluYol():sirali()}).then(function(){
      bit();
      if(kalici){
        /* eski worker: silme kalıcı oldu; kalanlar onaylı kalıcı silmeye gider */
        a.bildir(kalici===1?L('Dosya kalıcı olarak silindi (çöp kutusu bu sunucuda yok).','File permanently deleted (this server has no trash).')
          :L(kalici+' dosya kalıcı olarak silindi (çöp kutusu bu sunucuda yok).',kalici+' files permanently deleted (this server has no trash).'),'bilgi');
        bitti(ids);geriGoster(kalan,kayit);
        copSayac();yukleListe(false);kitTazele(ids);
        if(kalan.length)silSor(kalan,secDonus());else if(h)h.focus({focusVisible:false});
        return;
      }
      /* geri alınabilir = tasinan − kalici (aynı istekte budananlar çöpte değil: Geri al yok, sayaçta düştü) */
      var geri=tasinan.filter(function(id){return kaliciB.indexOf(id)<0});
      /* ktux11 (HI-2): listede kalmayan dosyalar (taşınan, kaldırılan, zaten yok: 404) yerinde çıkar; taşınamayanlar kartıyla kalır.
         Kota için ilk sayfa arkada istenir (kotaTazele), yüklenen sayfalar ve kaydırma yerinde */
      var giden=ids.filter(function(id){return basarisizIds.indexOf(id)<0});
      bitti(giden);geriGoster(basarisizIds,kayit);
      if(hata&&!geri.length&&!yarim.length&&!budanan){tasiHataYaz(hata);ogeCikar(giden);if(S.secKip&&!S.secili.size)secKipAyarla(false);copSayac();if(!kotaYeni(sonKota))kotaTazele();odakDon();return}
      if(hata&&!geri.length)tasiHataYaz(hata);
      ogeCikar(giden);
      var hedef=geri.length||yarim.length?siradaki():null;
      /* ktux12 inceleme (#1): taşınamayanlar seçili kalınca (yeniden dene) odak başlığa değil Seç çubuğundaki çöp düğmesine döner */
      var donus=S.secKip&&S.secili.size&&gorunurMu(topluSil)?topluSil:hedef||h;
      var metin=copOzet({geri:geri,yarim:yarim,basarisiz:geri.length?basarisiz:0,budanan:budanan},adlar,kitte);
      if(metin){
        /* ktux12 inceleme (#2): kısmi sonuçta ya da budama (kalıcı silme) varken bilgi tonu; yalnız temiz taşıma başarı */
        var o={metin:metin,tur:(basarisiz&&geri.length)||budanan?'bilgi':'basari',odakGeri:donus};
        if(geri.length){o.eylem=L('Geri al','Undo');o.eylemFn=function(){geriAlCalis(geri,geri.map(function(id){return kayit.get(id).v}))}}
        if(CK&&typeof CK.toast==='function')CK.toast(o);
        else a.bildir(metin,'ok');
      }
      /* kt2ux2: odak tıklamada taşındı; kullanıcı bu arada başka yere geçtiyse geri çekilmez */
      var ae=d.activeElement;
      if(!ae||ae===d.body||ae===h||ae===odakH||ae===tetik){if(donus===h){if(h)h.focus({focusVisible:false})}else if(donus!==ae)donus.focus()}
      if(S.secKip&&!S.secili.size)secKipAyarla(false);
      copSayac();kitTazele(tasinan);if(!kotaYeni(sonKota))kotaTazele();
    },function(){bit();geriGoster(ids,kayit);tasiHataYaz(null);odakDon()});
  }
  function geriHata(j){
    if(proMu(j)){kilitGoster();return}
    if(j&&j._s===409&&j.error==='kota'){a.bildir(L('Kota dolu: geri yüklemek için önce kütüphaneden dosya silerek yer aç.','Storage is full: delete files from the library first to make room.'),'hata');return}
    if(j&&j._s===404){a.bildir(L('Dosya artık çöp kutusunda değil.','The file is no longer in the trash.'),'hata');return}
    hataYaz(j);
  }
  /* ktux11 inceleme (#7): tek dosya geri döndüyse odak onun kartına (toast odağı sonraki karta bırakmıştı); kullanıcı odağı başka
     yere taşıdıysa (ızgara/başlık dışı) dokunulmaz */
  function donusOdak(vs){
    if(vs.length!==1)return;
    var ae=d.activeElement,h=$('#h-kutuphane');
    if(ae&&ae!==d.body&&ae!==h&&!izgara.contains(ae))return;
    var li=kartBul(str(vs[0].id)),b=li&&(birincil(li)||$('.vk-menu',li));
    if(b&&gorunurMu(b))b.focus();
  }
  /* kt2ux2 (HI-9): vs (silmeden önceki dosya bilgileri) varsa kart tıklama anında yerine konur; yer hesaplanamıyorsa ("Ada göre", arama)
     eskisi gibi yanıt beklenir. Hata ya da kota dolu dönerse geri alınamayan kart yine kalkar. Liste yeniden istendiyse true (kota onunla gelir) */
  function erkenBitir(ids,donenV,kayit){
    var dv={},eksik=[],cikan=[];donenV.forEach(function(v){dv[str(v.id)]=v});
    ids.forEach(function(id){
      var e=kayit.get(id),v=dv[id];if(islem.get(id)!==e)return;   /* arada yeniden silindi: son işlem geçerli */
      if(!v){islem.delete(id);cikan.push(id);return}
      e.no=istekNo;e.v=v;
      var o=bul(id);if(!o){eksik.push(v);return}
      if(['ad','tur','durum','boyut','kucuk','etiket'].some(function(k){return str(o[k])!==str(v[k])})){
        var li=kartBul(id),od=!!li&&li.contains(d.activeElement);ogeDegistir(v);if(od)donusOdak([v]);
      }else S.ogeler[S.ogeler.indexOf(o)]=v;
    });
    ogeCikar(cikan);
    if(eksik.length&&S.gorunum==='ana'&&!ogeEkle(eksik)){yukleListe(false,true);return true}
    return false;
  }
  function geriAlCalis(ids,vs){
    if(!VC)return Promise.resolve(0);
    var donen=0,hata=null,i=0,donenV=[],sonKota=null,kayit=new Map(),erken=false;
    if(vs&&vs.length===ids.length&&vs.every(Boolean)){
      var eski=ids.map(function(id){return islem.get(id)});
      ids.forEach(function(id,n){var e={tur:'gel',v:vs[n],no:Infinity};islem.set(id,e);kayit.set(id,e)});
      erken=ogeEkle(vs);
      /* bildirim kapanıp odağı bıraktıktan sonra */
      if(erken)setTimeout(function(){donusOdak(vs)},0);
      else{ids.forEach(function(id,n){if(eski[n])islem.set(id,eski[n]);else islem.delete(id)});kayit.clear()}
    }
    function adim(){
      if(i>=ids.length)return Promise.resolve();
      var id=ids[i++];
      return VC.geriAl(id).then(function(j){if(j&&j.kota)sonKota=j.kota;if(j&&j.ok!==false&&j.varlik){donen++;donenV.push(j.varlik)}else if(!hata)hata=j||{};if(hata&&(proMu(hata)||hata._s===409))return;return adim()});
    }
    return siraya(adim).then(function(){
      /* ktux12 (VE-6) [hak/ödeme]: kota dolunca kalanlar çöpte kalır — tek cümle; kota ifadesi var olan kota metninden, sayı (sınır) yazılmaz */
      var kalan=ids.length-donen;
      if(hata&&donen&&hata._s===409&&hata.error==='kota')a.bildir(L(donen+' dosya geri alındı. '+kalan+' dosya kota dolu olduğu için çöp kutusunda kaldı.',
        (donen===1?'1 file':donen+' files')+' restored. '+(kalan===1?'1 file stayed':kalan+' files stayed')+' in the trash because storage is full.'),'hata');
      else if(hata)geriHata(hata);
      else a.bildir(donen===1?L('Dosya geri alındı.','File restored.'):L(donen+' dosya geri alındı.',donen+' files restored.'),'ok');
      /* ktux11 (HI-2): dönen dosyalar sıradaki yerine (sayfa yerinde) + kota arkada; yer hesaplanamıyorsa ("Ada göre", arama) liste yeniden */
      copSayac();
      var istendi=false;
      if(erken)istendi=erkenBitir(ids,donenV,kayit);
      else if(donenV.length){donenV.forEach(function(v){islem.delete(str(v.id))});if(ogeEkle(donenV))donusOdak(donenV);else{istendi=true;yukleListe(false)}}
      if(!istendi&&donenV.length&&!kotaYeni(sonKota))kotaTazele();
      kitTazele();
      return donen;
    });
  }

  /* ---- K2: Çöp kutusu görünümü (sayfa içi; diyalog değil) ---- */
  var copSonraki=null,copNo=0,copOgeler=[],ornekCopSay=ornekCop().length;
  function copMesajYaz(m){copMesaj.textContent=m||'';copMesaj.hidden=!m}
  /* kit onay penceresi yoksa (bilesenler.js yüklenemedi) geri alınamaz işlem onaysız ÇALIŞMAZ: tarayıcının düz onay kutusu yerine görünür uyarı */
  function onaySiz(){copMesajYaz(L('Onay penceresi açılamadı. Sayfayı yenileyip yeniden dene.','The confirmation dialog could not open. Reload the page and try again.'));return Promise.resolve(false)}
  /* ktux13 (VE-12a): ≤3 gün uyarı rozeti; son gün (kalan_gun ≤ 1) "24 saatten az kaldı"; diğerleri nötr metin. {metin, acil} ya da null */
  function kalanYaz(v,simdi){var g=copKalanGun(v,simdi);if(g==null)return null;
    return {metin:g<=1?L('24 saatten az kaldı','Less than a day left'):L(g+' gün kaldı',g+' days left'),acil:g<=3}}
  /* ktux13 (VE-12b): "bugün silindi" / "dün silindi" / "n gün önce silindi" (İstanbul takvim günü) */
  function oncesiYaz(v,simdi){var g=copGecenGun(v,simdi);if(g==null)return '';
    return g===0?L('bugün silindi','Deleted today'):g===1?L('dün silindi','Deleted yesterday'):L(g+' gün önce silindi','Deleted '+g+' days ago')}
  /* ktux13 (H-8): satırın küçük resmi — var olan blobUrl/V önbelleği (resimYukle; görünür olunca), satır başına en çok bir /kucuk isteği.
     Ana listenin çizimi çöpteki küçük resimleri bırakmasın diye ikisi birlikte korunur (kucukKoru) */
  function copIdler(){return S.gorunum==='cop'?(copOgeler||[]).map(function(v){return str(v.id)}):[]}
  /* ktux11 (HI-6a): bırakma yalnız sınırda — izlenen küçük resim KUCUK_SINIR'ı aşınca ızgara + çöp + en son kullanılanlar (toplam en az
     200) korunur, en eski fazlası bırakılır (V.kucukBirakHaric korunan kümeyi V'nin LRU'suna da verir). Sınırın altında hiçbir şey bırakılmaz */
  function kucukKoru(){
    if(a.ORNEK||kucukIz.size<=KUCUK_SINIR)return;
    var kor=new Set(S.ogeler.map(function(v){return str(v.id)}).concat(copIdler())),l=Array.from(kucukIz.keys());
    for(var i=l.length-1;i>=0&&kor.size<KUCUK_SINIR;i--)kor.add(l[i]);
    l.forEach(function(id){if(!kor.has(id))kucukIz.delete(id)});
    V.kucukBirakHaric(Array.from(kor));
  }
  function copCiz(){
    copListe.textContent='';kucukEle();
    var gor=suz(copOgeler),simdi=Date.now();
    gor.forEach(function(v){
      var id=str(v.id),ad=str(v.ad);
      var li=el('li','vk-cop-oge',null,{'data-id':id});
      var meta=[(TUR_AD[v.tur]||str(v.tur)),V.boyutYaz(v.boyut,DIL),oncesiYaz(v,simdi)].filter(Boolean).join(' · ');
      var kalan=kalanYaz(v,simdi),kalanP=null;
      if(kalan)kalanP=kalan.acil?ekle(el('p','vk-cop-oge__kalan'),el('span','ck-rozet ck-rozet--uyari',kalan.metin)):el('p','vk-cop-oge__kalan',kalan.metin);
      /* küçük resim süs (ad metinde): tür ikonu, küçük resmi olan satırda görsel üstüne gelir */
      var kk=el('div','vk-kucuk vk-kucuk--'+str(v.tur)+' vk-cop-oge__kucuk',null,{'aria-hidden':'true'});
      kk.appendChild(ikon(IKON[v.tur]?v.tur:'pdf'));
      if(v.kucuk&&!a.ORNEK){var img=el('img','vk-kucuk__img',null,{alt:'','data-id':id,decoding:'async',width:'48',height:'48'});kk.appendChild(img);kucukGozle(img)}
      ekle(li,kk,ekle(el('div','vk-cop-oge__govde'),el('p','vk-ad',ad),el('p','vk-meta',meta),kalanP),
        ekle(el('div','vk-cop-oge__eylem'),
          el('button','btn btn-cizgi btn-kucuk',L('Geri yükle','Restore'),{type:'button','data-cop':'geri','data-id':id,'aria-label':L('Geri yükle: '+ad,'Restore: '+ad)}),
          el('button','btn btn-cizgi btn-kucuk vk-kalici',L('Kalıcı sil','Delete permanently'),{type:'button','data-cop':'kalici','data-id':id,'aria-label':L('Kalıcı sil: '+ad,'Delete permanently: '+ad)})));
      copListe.appendChild(li);
    });
    var bosMu_=gor.length===0;
    copListe.hidden=bosMu_;copBos.hidden=!bosMu_;copBosT.hidden=!bosMu_||!S.ara;
    copBos.textContent=S.ara?L('Aramaya uyan dosya yok.','No files match your search.'):L('Çöp kutusu boş.','Trash is empty.');
    /* Boşalt aramadan bağımsız TÜM çöpü siler: arama varken gizli (süzülmüş listenin önünde yanıltmasın) */
    copBosalt.hidden=copOgeler.length===0||!!S.ara;
    copDaha.hidden=!copSonraki;
    kucukKoru();
    var ck=VC&&VC.copKota();
    copKotaM.hidden=!ck;
    var ckA=ck&&(ck.adet_max?ck.adet+' / '+ck.adet_max:String(ck.adet)),ckB=ck&&(ck.bayt_max?V.boyutYaz(ck.bayt,DIL)+' / '+V.boyutYaz(ck.bayt_max,DIL):V.boyutYaz(ck.bayt,DIL));
    if(ck)copKotaM.textContent=L('Çöp kutusu: '+ckA+' dosya, '+ckB+'. Dolunca en eski dosyalar kalıcı olarak silinir.',
      'Trash: '+ckA+' files, '+ckB+'. When it is full, the oldest files are deleted permanently.');
    /* ktux11 (VE-5): sonraki sayfa varken "Çöp kutusunda 50 / 70 dosya." (cop_kota.adet) */
    var ct=ck&&Number(ck.adet),cn=gor.length;
    if(S.gorunum==='cop')durum.textContent=S.ara?sonucMetni(cn):copSonraki&&ct>cn?L('Çöp kutusunda '+cn+' / '+ct+' dosya.',cn+' of '+ct+' files in the trash.')
      :L('Çöp kutusunda '+cn+' dosya.',cn===1?'1 file in the trash.':cn+' files in the trash.');
  }
  /* ozetKoru (ktux13 inceleme 1): boşaltma yarıda kaldıktan sonraki tazeleme hatası özet cümleyi ezmez, hata kartı açmaz */
  var copAc=null;
  function copYukle(devam,ozetKoru){
    var no=++copNo;copListe.setAttribute('aria-busy','true');
    /* ktux11 (HI-12): çöpte de yeni arama/sıra önceki liste isteğini keser */
    copAc=yeniAc(copAc);
    /* yeniden yükleme (arama/Sırala/eylem): eski imleç yeni sıralamaya gönderilmez; ilk yüklemede görünür "Yükleniyor…" */
    if(!devam){copSonraki=null;copDaha.hidden=true;if(!copOgeler.length){copListe.hidden=true;copBosT.hidden=true;copBos.textContent=L('Yükleniyor…','Loading…');copBos.hidden=false}}
    var p=a.ORNEK?Promise.resolve({ok:true,_s:200,varliklar:ornekCop().slice(0,ornekCopSay),sonraki:null})
      :listeIste({q:S.araHam,sirala:S.sirala,dil:DIL,once:devam?copSonraki:'',signal:copAc?copAc.signal:null}).then(function(r){if(r.bastan)devam=false;return r.j});
    return p.then(function(j){
      if(no!==copNo)return;
      copAc=null;
      copListe.removeAttribute('aria-busy');copBos.hidden=true;siraGuncelle();
      if(!a.ORNEK&&VC.destek()===false){
        copOgeler=[];copSonraki=null;copCiz();copBos.hidden=true;copBosalt.hidden=true;
        copMesajYaz(L('Çöp kutusu bu sunucuda henüz yok. Silinen dosyalar kalıcı olarak silinir.','The trash is not available on this server yet. Deleted files are removed permanently.'));
        copSayac();ciz();return;
      }
      if(proMu(j)){kilitGoster();return}
      if(j&&(j._s===401||j._s===403)){a.genelHata(j);return}
      if(!j||j.ok===false||!Array.isArray(j.varliklar)){if(ozetKoru)return;if(devam||copOgeler.length)copMesajYaz(kodluMesaj(j));else listeHata(j,'cop');return}
      if(!hataK.hidden&&S.gorunum==='cop'){hataK.hidden=true;copK.hidden=false;baslikAyarla()}
      if(!devam)copOgeler=[];
      var var_=new Set(copOgeler.map(function(v){return str(v.id)}));
      j.varliklar.forEach(function(v){if(!var_.has(str(v.id)))copOgeler.push(v)});
      copSonraki=j.sonraki||null;
      copCiz();copSayac();
    });
  }
  /* Bir eylemden sonra: çöp listesi ve ana liste (kota) tazelenir; odak liste başlığına döner */
  function copSonra(ozetKoru){copYukle(false,ozetKoru).then(function(){if(S.gorunum==='cop'&&!copListe.contains(d.activeElement))copBas.focus()});copSayac();yukleListe(false);kitTazele()}
  copDaha.addEventListener('click',function(){if(a.bosMu(copDaha))return;var bit=a.mesgul(copDaha,L('Yükleniyor…','Loading…'));copYukle(true).then(bit,bit)});
  copListe.addEventListener('click',function(e){
    var b=e.target.closest('[data-cop]');if(!b||a.bosMu(b)||copListe.getAttribute('aria-busy')==='true')return;
    var id=b.getAttribute('data-id'),li=b.closest('li'),adP=li&&$('.vk-ad',li),ad=adP?adP.textContent:'';
    if(a.ORNEK){ornekMi();return}
    if(b.getAttribute('data-cop')==='geri'){
      var bit=a.mesgul(b,L('Geri yükleniyor…','Restoring…'));
      VC.geriAl(id).then(function(j){bit();
        if(j&&j.ok!==false&&j.varlik){copMesajYaz(L('“'+ad+'” geri yüklendi.','“'+ad+'” restored.'));copSonra();return}
        if(proMu(j)){kilitGoster();return}
        if(j&&j._s===409&&j.error==='kota'){copMesajYaz(L('Kota dolu: geri yüklemek için önce kütüphaneden dosya silerek yer aç.','Storage is full: delete files from the library first to make room.'));return}
        if(j&&j._s===404){copMesajYaz(L('Dosya artık çöp kutusunda değil.','The file is no longer in the trash.'));copSonra();return}
        copMesajYaz(V.hataMesaj(j||{},DIL));
      });
      return;
    }
    var onay=CK&&typeof CK.onayla==='function'?CK.onayla({baslik:L('Kalıcı olarak silinsin mi?','Delete permanently?'),
        metin:L('“'+ad+'” kalıcı olarak silinecek. Bu işlem geri alınamaz.','“'+ad+'” will be permanently deleted. This can’t be undone.'),
        tamam:L('Kalıcı sil','Delete permanently'),iptal:L('Vazgeç','Cancel'),tehlike:true}):onaySiz();
    onay.then(function(evet){
      if(!evet||S.gorunum!=='cop'){if(b.isConnected)b.focus();return}
      var bit=a.mesgul(b,L('Siliniyor…','Deleting…'));
      VC.kaliciSil(id).then(function(j){bit();
        /* ktux13: ağ hatası ({error:'network',_s:0}) "silindi" sayılmaz (VC.kaliciSil sayacıyla aynı koşul: silindi) */
        if(j&&j.ok!==false&&j.silindi){copMesajYaz(L('“'+ad+'” kalıcı olarak silindi.','“'+ad+'” permanently deleted.'));copSonra();return}
        if(j&&j._s===404){copSonra();return}
        copMesajYaz(V.hataMesaj(j||{},DIL));
      });
    });
  });
  /* Boşalt: sunucu çağrı başına en çok 200 siler; kalan:true dedikçe en çok 10 tur (varlik-cop.js), her turda ilerleme metni */
  copBosalt.addEventListener('click',function(){
    if(a.bosMu(copBosalt))return;
    if(a.ORNEK){ornekMi();return}
    var n=Math.max(VC.adet()||0,copOgeler.length);
    var onay=CK&&typeof CK.onayla==='function'?CK.onayla({baslik:L('Çöp kutusu boşaltılsın mı?','Empty the trash?'),
        metin:L('Çöp kutusundaki '+n+' dosyanın tümü kalıcı olarak silinecek. Bu işlem geri alınamaz.',(n===1?'The 1 file':'All '+n+' files')+' in the trash will be permanently deleted. This can’t be undone.'),
        tamam:L('Çöp kutusunu boşalt','Empty trash'),iptal:L('Vazgeç','Cancel'),tehlike:true}):onaySiz();
    onay.then(function(evet){
      if(!evet||S.gorunum!=='cop'){if(copBosalt.isConnected)copBosalt.focus();return}
      var bit=a.mesgul(copBosalt,L('Boşaltılıyor…','Emptying…'));
      VC.bosalt(function(p){
        /* kt2ux2: henüz silinen yoksa sayı yazılmaz */
        if(!p.silinen){copMesajYaz(L('Boşaltılıyor…','Emptying…'));return}
        copMesajYaz(L('Boşaltılıyor… '+p.silinen+' dosya silindi'+(p.kalan?', devam ediyor.':'.'),'Emptying… '+p.silinen+(p.silinen===1?' file':' files')+' deleted'+(p.kalan?', continuing.':'.')));
      }).then(function(r){bit();
        var n=r&&r.silinen||0;
        if(r&&r.ok&&!r.kalan)copMesajYaz(L(n+' dosya kalıcı olarak silindi.',n===1?'1 file permanently deleted.':n+' files permanently deleted.'));
        else if(r&&r.ok&&!n)copMesajYaz(L('Çöp kutusunda hâlâ dosya var. Tekrar boşalt.','The trash still has files. Empty it again.'));
        else if(r&&r.ok)copMesajYaz(L(n+' dosya silindi; çöp kutusunda hâlâ dosya var. Tekrar boşalt.',n+(n===1?' file':' files')+' deleted; the trash still has files. Empty it again.'));
        /* ktux13 (VE-6): tur arasında hata — silinenler kaybolmaz: bağlantı koptuysa özet cümle, başka hatada sayı + hata metni */
        else if(n&&r&&r.j&&r.j._s===0)copMesajYaz(L(n+' dosya silindi, sonra bağlantı koptu. Kalanlar için yeniden boşalt.',(n===1?'1 file':n+' files')+' deleted, then the connection dropped. Empty the trash again for the rest.'));
        else if(n)copMesajYaz(L(n+' dosya kalıcı olarak silindi.',n===1?'1 file permanently deleted.':n+' files permanently deleted.')+' '+V.hataMesaj(r&&r.j||{},DIL));
        else copMesajYaz(V.hataMesaj(r&&r.j||{},DIL));
        copSonra(!(r&&r.ok));
      });
    });
  });

  /* ---- K2: görünüm + URL durumu (TR ?cop=1&q=&sirala=, EN ?trash=1&q=&sort=; iki yazım da okunur) ---- */
  function urlOku(){
    var u;try{u=new URL(location.href)}catch(e){return}
    var sp=u.searchParams;
    S.gorunum=(sp.get('cop')==='1'||sp.get('trash')==='1')?'cop':'ana';
    S.araHam=str(sp.get('q')).trim().slice(0,80);S.ara=S.araHam.toLocaleLowerCase('tr');
    var s=siraBul(sp.get(EN?'sort':'sirala')||sp.get(EN?'sirala':'sort'));S.sirala=s?s[0]:'yeni';
    araI.value=S.araHam;
  }
  function urlYaz(it){
    var u;try{u=new URL(location.href)}catch(e){return}
    var sp=u.searchParams,once=sp.toString();
    ['cop','trash','q','sirala','sort'].forEach(function(k){sp.delete(k)});
    if(S.gorunum==='cop')sp.set(EN?'trash':'cop','1');
    if(S.araHam)sp.set('q',S.araHam);
    if(S.sirala!=='yeni'){var s=siraBul(S.sirala);if(s)sp.set(EN?'sort':'sirala',EN?s[2]:s[0])}
    if(sp.toString()===once)return;
    try{history[it?'pushState':'replaceState']({vk:1},'',u.pathname+u.search+u.hash)}catch(e){}
  }
  /* Arama + Sırala iki görünümde ortak: öğeler görünüm değişince taşınır (kit bağları öğeye bağlı, taşımada kalır) */
  function gorunumAyarla(odak){
    var cop=S.gorunum==='cop';
    if(cop){ekle(copArac,araK,siraA);if(S.secKip)secKipAyarla(false)}
    else{arac.insertBefore(araK,digerA);arac.insertBefore(siraA,digerA)}
    ana.hidden=cop;copK.hidden=!cop;hataK.hidden=true;
    baslikAyarla();siraGuncelle();
    if(cop){copMesajYaz('');copOgeler=[];copSonraki=null;copListe.textContent='';copBos.hidden=true;copYukle(false);if(odak)copBas.focus()}
    else if(odak)copOdak();
  }
  function gorunumGec(gor){
    if(gor===S.gorunum)return;
    S.gorunum=gor;S.araHam='';S.ara='';araI.value='';
    urlYaz(true);gorunumAyarla(true);
    if(gor==='ana')yukleListe(false);
  }
  copB.addEventListener('click',function(){gorunumGec('cop')});
  /* ktux8: ⋯ öğeleri asıl düğmelerin işini yapar (kit paneli tıklamada kapatır, odak BODY'ye düşmez). Seç'te kip açılınca odak alt
     çubuktaki "Tümünü seç"e geçer (inceleme #2: ekran okuyucu kipin açıldığını oradan duyar); kapanınca ⋯ düğmesine döner.
     Çöp kutusunda görünüm başlığına geçer (gorunumGec) */
  digerSec.addEventListener('click',function(){secKipAyarla(!S.secKip);(S.secKip?secIlk():digerB).focus()});
  digerCop.addEventListener('click',function(){gorunumGec('cop')});
  /* Kota dolu: arama temizlenir, ana liste boyuta göre (büyükten küçüğe) sıralanır; odak listede kalan düğmede */
  kotaYonB.addEventListener('click',function(){
    if(kotaYonB.hidden||S.gorunum!=='ana')return;
    clearTimeout(araZ);S.araHam='';S.ara='';araI.value='';S.sirala='boyut';
    siraGuncelle();urlYaz(true);yukleListe(false);
  });
  /* ktux13: "← Kütüphane" gerçek bağlantı (yeni sekmede açma, adres kopyalama çalışır); düz tıklama sayfa içinde ana görünüme döner
     (odak "Çöp kutusu" düğmesine, copOdak). Ctrl/⌘/Shift/Alt ya da orta tuş tarayıcıya bırakılır */
  copDon.addEventListener('click',function(e){if(e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;e.preventDefault();gorunumGec('ana')});
  window.addEventListener('popstate',function(){
    if(!basladi||!kilitK.hidden||!kapaliK.hidden)return;
    var once=S.gorunum;urlOku();gorunumAyarla(once!==S.gorunum);
    if(S.gorunum==='ana')yukleListe(false);
  });

  function alanHata(inp,m){var p=$('#'+inp.id+'-hata');if(p)p.textContent=m||'';if(m)inp.setAttribute('aria-invalid','true');else inp.removeAttribute('aria-invalid')}
  /* Puan turu (f11): kayıt hatası diyaloğu kapatmaz; girilenler korunur, form başında görünür hata satırı */
  var duzHata=duzForm?el('p','ck-hata',null,{id:'vk-duz-hata',tabindex:'-1'}):null;
  if(duzHata){duzHata.hidden=true;duzForm.insertBefore(duzHata,duzForm.firstChild)}
  function duzHataYaz(m){if(!duzHata)return;duzHata.textContent=m||'';duzHata.hidden=!m}
  /* ktux1 (HI-3): kayıttan sonra yeniden çizilen kartın ⋯ düğmesi odak alır (kararlı id vk-mb-<id>; sayfa kaymaz). Diyaloğun close
     olayı kuyrukta gelir; odak o an bağlı bir öğede olduğu için kabuk yedeği (smc-hesap dlgKur) ona dokunmaz, id'yle de aynı düğmeyi bulur. */
  /* ktux11 inceleme (#1): liste yeniden istendiyse (kart yeri değişmiş olabilir) kart görünür alana getirilir (kaydir) */
  function menuOdak(id,kaydir){var m=d.getElementById('vk-mb-'+id);if(m&&!m.closest('[hidden]')){m.focus({preventScroll:true});if(kaydir)(m.closest('.vk-kart')||m).scrollIntoView({block:'nearest'});return true}return false}
  function duzAc(id,tetik){var v=bul(id);if(!v||!dDuz)return;duzId=id;duzAd.value=str(v.ad);duzEt.value=V.etiketAyir(v.etiket).liste.join(', ');alanHata(duzAd,'');alanHata(duzEt,'');duzHataYaz('');a.dlgAc(dDuz,tetik);if(dDuz.open)duzAd.focus()}
  if(duzForm)duzForm.addEventListener('submit',function(e){
    e.preventDefault();var b=$('button[type="submit"]',duzForm);if(a.bosMu(b))return;
    var ad=V.adTemiz(duzAd.value),et=V.etiketAyir(duzEt.value);alanHata(duzAd,'');alanHata(duzEt,'');duzHataYaz('');
    if(!ad){alanHata(duzAd,L('Bir ad gir.','Enter a name.'));duzAd.focus();return}
    if(et.hata){alanHata(duzEt,V.metin('bad_etiket',DIL));duzEt.focus();return}
    if(ornekMi()){dDuz.close();return}
    var bit=a.mesgul(b,L('Kaydediliyor…','Saving…'));
    V.guncelle(duzId,{ad:ad,etiket:et.metin}).then(function(j){bit();
      /* ktux11 (HI-8, VE-10): öbür sıralarda tek kart replaceWith ile değişir (liste isteği yok); "Ada göre"de sıra, aramada eşleşme
         değişebilir → liste yeniden istenir, odak gelince aynı kartın ⋯ düğmesine (ilk sayfada yoksa sayfa başlığına).
         İnceleme (#6): yeniden istek sessiz — duyuruyu "Değişiklikler kaydedildi." yapar (art arda iki polite duyuru yok) */
      if(j&&j.ok!==false&&j.varlik){var id=duzId;dDuz.close();
        if(S.sirala==='ad'||S.ara||S.araHam){var i=S.ogeler.indexOf(bul(id));if(i>=0)S.ogeler[i]=j.varlik;
          yukleListe(false,true).then(function(ok){if(ok!==true)return;durumSessiz();if(!menuOdak(id,true)){var h=$('#h-kutuphane');if(h)h.focus({focusVisible:false})}})}
        else{ogeDegistir(j.varlik);menuOdak(id)}
        a.bildir(L('Değişiklikler kaydedildi.','Changes saved.'),'ok');return}
      if(j&&j._s===400&&j.error==='bad_input'){var hedef=j.field==='etiket'?duzEt:duzAd;alanHata(hedef,V.hataMesaj(j,DIL));hedef.focus();return}
      j=j||{};
      if(proMu(j)||j._s===401||j._s===403){dDuz.close();hataYaz(j);return}
      /* puan 3 inceleme: doğrulama hatası yukarıda (400 bad_input + field → alan; sunucu 422 dönmez). Hata satırı role=alert değil,
         odak alır: tek duyuru, Kaydet'e odak verilmez */
      duzHataYaz(kodluMesaj(j));if(duzHata)duzHata.focus();else b.focus();
    });
  });
  var onId=null;
  /* İmza süresi dolunca (Range 403) video 'error' verir: imzayı yenile, konumu ve oynatma durumunu koru.
     Yenilenen adres de hata verirse sonsuz döngü olmasın: oynatılabilir olana (canplay) kadar en çok 2 deneme. */
  function videoKoru(vd,id){
    var deneme=0;
    vd.addEventListener('canplay',function(){deneme=0});
    vd.addEventListener('error',function(){
      if(!dOn.open||onId!==id||!vd.isConnected||deneme>=2)return;deneme++;
      var t=vd.currentTime||0,durdu=vd.paused;
      V.imzaYenile(id).then(function(r){
        if(!dOn.open||onId!==id||!vd.isConnected)return;
        vd.addEventListener('loadedmetadata',function(){
          try{if(t>0)vd.currentTime=t}catch(e){}
          if(!durdu){var pp=vd.play();if(pp&&pp.catch)pp.catch(function(){})}
        },{once:true});
        vd.src=r.url;
      },function(){});
    });
  }
  /* ktux10 (UX-2): önizlenebilen dosya = hazır ve PDF değil (PDF'in önizlemesi yok; kartta İndir, ktux7'deki gibi). Önceki/sonraki
     görünen listede (süzgeç, arama, sıra aynen) yalnız önizlenebilenler arasında gezer; döngü yok, uçta düğme aria-disabled (odak düşmez). */
  function onizlenir(v){return !!v&&v.durum==='hazir'&&v.tur!=='pdf'}
  function onizKomsu(id,yon){var l=gorunen().filter(onizlenir);for(var i=0;i<l.length;i++)if(str(l[i].id)===id){var x=l[i+yon];return x?str(x.id):null}
    /* kt2ux7: listeden düşen dosyada (404) saklanan komşu; sonrakisi yoksa yeni gelen sayfanın ilk dosyası */
    var y=S.onizYok;if(!y||y.id!==id)return null;
    if(yon<0)return y.o;
    return y.s||(y.o?onizKomsu(y.o,1):l[0]?str(l[0].id):null)}
  /* listede daha sayfa var mı (imleç süzgeçten eskiyse istek listeyi baştan getirir: sayılmaz) */
  function onizDaha(){return !!S.sonraki&&!imlecEski()}
  function onizNot(m){if(onNot){onNot.textContent=m;onNot.hidden=!m}}
  function gecAyarla(b,var_){if(!b)return;if(var_)b.removeAttribute('aria-disabled');else b.setAttribute('aria-disabled','true')}
  /* başlık satırı: ad (h2) + kartla aynı meta (metaYaz, ktux7) + pasif yayın nedeni (yayinDugme ile aynı kural; Yayınla ⋯ menüde kalır) */
  function onizBas(v){
    var id=str(v.id),ad=str(v.ad)||L('Adsız dosya','Untitled file'),VY=window.smcVarlikYayin,st=VY&&VY.kutDurum()===true?VY.durum(v):null,nd=st&&st!=='uygun'?VY.neden(st,v,DIL):'';
    onBas.textContent=ad;
    if(onMeta)onMeta.textContent=metaYaz(v);
    if(onYayin){onYayin.textContent=nd;onYayin.hidden=!nd}
    if(onSira)onSira.textContent=onizSira(id);
    var o=onizKomsu(id,-1),s=onizKomsu(id,1)||onizDaha();
    gecAyarla(onOnceki,!!o);gecAyarla(onSonraki,!!s);
    /* düğmeler gizlenirken odak BODY'ye düşmez */
    if(onGezK){if(!o&&!s&&onGezK.contains(d.activeElement))onBas.focus();onGezK.hidden=!o&&!s}
  }
  function medyaBirak(){var m=$('video',onGovde);if(m){try{m.pause()}catch(e){}m.removeAttribute('src');try{m.load()}catch(e){}}onGovde.textContent=''}
  /* kt2ux7: hatada medya öğesi gizli kalıp yerini tutar; pencere küçülüp oklar parmağın altından kaymaz */
  function medyaGizle(){
    var m=$('.vk-oniz__medya',onGovde);medyaBirak();if(!m)return;
    m.removeAttribute('src');if(m.tagName==='IMG')m.setAttribute('alt','');
    m.classList.add('vk-oniz__medya--bekle');onGovde.appendChild(m);
  }
  /* kt2ux7 (VE-3): görsel isteği nedeni taşımaz → bir kez imza sorulur (404 yok, 401 oturum, 0 ağ). İmza sorunsuzsa ya da sunucu
     hatasıysa (500) null: genel metin. imzaYenile: önbellekteki imza silinmiş dosyayı var gösterirdi */
  function gorselNeden(id){return V.imzaYenile(id).then(function(){return null},function(j){return j&&j._s!=null&&j._s!==500?j:null})}
  /* dosya artık yok: neden kalır, Yeniden dene çıkmaz, İndir ve Düzenle kapanır; önceki/sonraki ve × çalışır */
  function onizYok(id){
    var mt=L('Bu dosya artık kütüphanende yok, listeden çıkardık.','This file is no longer in your library, so we removed it from the list.');
    if(onSira)onSira.textContent='';
    [onIndir,onDuz].forEach(function(b){if(!b)return;if(b===d.activeElement)onBas.focus();b.disabled=true});
    medyaGizle();onGovde.appendChild(ekle(el('div','vk-oniz-hata'),el('p','giris-p',mt,{id:'vk-oniz-hata-m'})));
    if(onDuyuru)onDuyuru.textContent=mt;
    dosyaYok(id,true);
  }
  /* yükleme (imzalı video yolu ve görsel blob'u değişmedi); hata olursa mesaj + "Yeniden dene". Yeniden dene düğmesi giderken odak
     başlığa (h2, tabindex -1) geçer (BODY'ye düşmez); yine hata verirse yeni Yeniden dene odak alır.
     Her çağrının sırası (no): A → B → A hızlı geçişte A'nın eski yanıtı yeni A'nın gövdesine yazılmaz (iki dalda da). Canlı bölge tek:
     kalıcı #vk-oniz-duyuru (hata metni oraya da yazılır; gövdedeki satırlar role taşımaz, iki ses üst üste binmez) */
  var onYukNo=0;
  function onizYukle(v){
    var id=str(v.id),no=++onYukNo,od=onGovde.contains(d.activeElement);
    if(od)onBas.focus();onizNot('');
    onGovde.textContent='';onGovde.setAttribute('aria-busy','true');if(onDuyuru)onDuyuru.textContent='';
    /* medya öğesi baştan, en × boy biliniyorsa öznitelikle yer tutar (C: height auto + object-fit contain); yüklenene kadar görünmez,
       "hazırlanıyor" satırı aynı hücrede. Video: imza → videoKoru → src sırası aynı */
    var w=Math.round(Number(v.en)),h=Math.round(Number(v.boy)),oz=w>0&&h>0&&isFinite(w)&&isFinite(h)?{width:String(w),height:String(h)}:{};
    var vd=v.tur==='video'?el('video','vk-oniz__medya vk-oniz__medya--bekle',null,Object.assign({controls:'',preload:'metadata',playsinline:''},oz))
      :el('img','vk-oniz__medya vk-oniz__medya--bekle',null,Object.assign({alt:''},oz));
    var bek=el('p','giris-p',L('Önizleme hazırlanıyor…','Preparing preview…'));
    ekle(onGovde,vd,bek);
    /* başka dosyaya geçildiyse (öğe sökülmüş) kopuk öğeye adres verilmez: kopuk video metadata indirmez */
    var p=v.tur==='video'?V.imza(id).then(function(r){if(!vd.isConnected)return vd;videoKoru(vd,id);vd.src=r.url;return vd})
      :V.blobUrl(id,false).then(function(u){if(!vd.isConnected)return vd;vd.setAttribute('alt',str(v.ad));vd.src=u;return vd},
        function(){return gorselNeden(id).then(function(j){throw j})});
    function eski(){return !dOn.open||onId!==id||no!==onYukNo||!vd.isConnected}
    p.then(function(){if(eski())return;bek.remove();vd.classList.remove('vk-oniz__medya--bekle');onGovde.removeAttribute('aria-busy')},function(j){if(eski())return;
      medyaGizle();onGovde.removeAttribute('aria-busy');
      if(j&&j._s===404){onizYok(id);return}
      if(j&&j._s===401)a.genelHata(j);
      var mt=j&&j._s!=null?V.hataMesaj(j,DIL):V.metin('kucuk',DIL),hm=el('p','giris-p',mt,{id:'vk-oniz-hata-m'});if(onDuyuru)onDuyuru.textContent=mt;
      var tb=el('button','btn btn-cizgi',L('Yeniden dene','Try again'),{type:'button','aria-describedby':'vk-oniz-hata-m'});
      tb.addEventListener('click',function(){var g=bul(id);if(g&&onId===id&&dOn.open)onizYukle(g)});
      onGovde.appendChild(ekle(el('div','vk-oniz-hata'),hm,tb));
      if(od)tb.focus();
    });
  }
  /* gez: diyalog içinde başka dosyaya geçildi (kapanınca odak o dosyanın kartına); duzBekle: önizlemeden Düzenle (kapanış olayında açılır) */
  var onGez=false,onDuzBekle=null;
  function onizAc(id,tetik){
    var v=bul(id);if(!v||!dOn)return;var acik=dOn.open;if(onId&&onId!==id)V.tamBirak(onId);medyaBirak();onId=id;onizNot('');
    if(onIndir)onIndir.disabled=false;if(onDuz)onDuz.disabled=false;onizBas(v);
    if(a.ORNEK){onGovde.appendChild(el('p','giris-p',L('Örnek kipte önizleme yok.','No preview in sample mode.')));if(!acik)a.dlgAc(dOn,tetik);return}
    if(!acik)a.dlgAc(dOn,tetik);
    onizYukle(v);
  }
  /* ←/→ ve iki ikon düğmesi. Ekran okuyucu yeni dosyayı gizli canlı satırdan duyar (ad + meta + varsa pasif yayın nedeni; yeni dize yok). Odak düğmede ya da
     diyalogda kalır. Video oynatıcısında ve metin kutusunda oklar oynatıcının/kutunun işidir. */
  function onizGec(yon){
    if(!dOn||!dOn.open||!onId)return false;var n=onizKomsu(onId,yon);if(!n)return yon>0&&onizDaha()?onizDevam():false;
    onGez=true;onizAc(n);var v=bul(n);if(onDuyuru&&v)onDuyuru.textContent=onBas.textContent+'. '+(onSira&&onSira.textContent?onSira.textContent+'. ':'')+metaYaz(v)+(onYayin&&!onYayin.hidden&&onYayin.textContent?'. '+onYayin.textContent:'');return true;
  }
  /* kt2ux7 (VE-8): sayfanın son dosyasında Sonraki, listenin sıradaki sayfasını getirir ve ilk yeni dosyaya geçer. Tek istek (S.onizBekler);
     gelen sayfada önizlenecek dosya yoksa (hep PDF) sıradaki istenir. Bu arada başka dosyaya geçildi ya da kapandıysa ilerlemez.
     onBekNo: kapanış beklemeyi düşürür (yeniden açılan önizleme aynı dosyada olsa da eski yanıtla ilerlemez, Sonraki yeniden basılabilir) */
  var onBekNo=0;
  function devamBirak(){onBekNo++;S.onizBekler=false;S.onizHata='';if(onSonraki)onSonraki.removeAttribute('aria-busy')}
  function onizDevam(){
    if(S.onizBekler)return true;
    var id=onId,no=++onBekNo;S.onizBekler=true;S.onizHata='';onizNot('');
    if(onSonraki)onSonraki.setAttribute('aria-busy','true');
    if(onDuyuru)onDuyuru.textContent=L('Sıradaki dosyalar yükleniyor…','Loading more files…');
    function ayni(){return no===onBekNo&&dOn.open&&onId===id}
    function sayfa(){return yukleListe(true).then(function(ok){return ok===true&&ayni()&&!onizKomsu(id,1)&&onizDaha()?sayfa():ok})}
    function bitti(ok,att){
      if(no!==onBekNo){
        /* liste hatasını sayfa zaten bildirdi; yalnız beklenmeyen hata burada. Yeniden açıldıysa sıra ve oklar tazelenir */
        if(!dOn.open){if(att&&!ana.hidden)a.bildir(V.metin('genel',DIL),'hata')}
        else if(!S.onizBekler){if(ana.hidden)dOn.close();else{var y=bul(onId);if(y)onizBas(y)}}
        return;
      }
      var h=S.onizHata||(ok===undefined?V.metin('genel',DIL):''),bu=ayni();devamBirak();
      if(ana.hidden){dOn.close();return}
      if(!bu){var g=bul(onId);if(g)onizBas(g);return}
      if(onDuyuru)onDuyuru.textContent='';
      if(ok===true&&onizKomsu(id,1)){onizGec(1);return}
      if(ok===true){var v=bul(id);if(v)onizBas(v);else gecAyarla(onSonraki,false);h=L('Önizlenecek başka dosya yok.','No more files to preview.')}
      if(h){onizNot(h);if(onDuyuru)onDuyuru.textContent=h}
    }
    sayfa().then(bitti,function(){bitti(undefined,true)});
    return true;
  }
  /* kt2ux8: önizleme açıkken yerini tutan (404) kartlar */
  function yokKartlar(){$$('.vk-kart--yok',izgara).forEach(function(li){izgara.removeChild(li)})}
  function kartHedef(id){var k=$$('.vk-kart',izgara).filter(function(li){return li.getAttribute('data-id')===id})[0],b=k&&birincil(k);return b&&!b.closest('[hidden]')?b:null}
  if(onOnceki)onOnceki.addEventListener('click',function(){onizGec(-1)});
  if(onSonraki)onSonraki.addEventListener('click',function(){onizGec(1)});
  if(dOn)dOn.addEventListener('keydown',function(e){
    if((e.key!=='ArrowLeft'&&e.key!=='ArrowRight')||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return;
    var t=e.target;if(t&&t.closest&&t.closest('video,audio,input,textarea,select,[contenteditable]'))return;
    /* uçta da varsayılan engellenir: Chrome'da engellenmemiş ok tuşundan sonra Esc diyaloğu kapatıp close olayını atlıyordu
       (ölçüm: kabuğun ve bu dosyanın kapanış işleri çalışmıyor, video duraklamıyordu) */
    e.preventDefault();onizGec(e.key==='ArrowLeft'?-1:1);
  });
  /* kt2ux7 (UX-8): medya üstünde yatay kaydırma (≥48 px, yatayı dikeyin 1,5 katı) = ←/→. Tek parmak; yakınlaştırılmış sayfada ve videonun
     alt denetim şeridinde (süre çubuğu), düğmelerin üstünde ve tam ekranda çalışmaz. Dinleyiciler pasif: dikey kaydırma ve iki parmak tarayıcınındır (C: touch-action) */
  var kay=null;
  function kayBas(e){
    kay=null;var t=e.touches[0],g=window.visualViewport;
    if(e.touches.length!==1||g&&g.scale>1.01||d.fullscreenElement)return;
    if(e.target.closest&&e.target.closest('button'))return;
    var m=e.target.closest&&e.target.closest('video');
    if(m){var r=m.getBoundingClientRect();if(t.clientY>r.bottom-Math.min(96,r.height/2))return}
    kay={x:t.clientX,y:t.clientY};
  }
  function kayBit(e){
    var b=kay,t=e.changedTouches[0];kay=null;if(!b||!t||e.touches.length)return;
    var x=t.clientX-b.x,y=t.clientY-b.y;if(Math.abs(x)<48||Math.abs(x)<Math.abs(y)*1.5)return;
    onizGec(x<0?1:-1);
  }
  if(onSahne){
    onSahne.addEventListener('touchstart',kayBas,{passive:true});
    onSahne.addEventListener('touchend',kayBit,{passive:true});
    onSahne.addEventListener('touchcancel',function(){kay=null},{passive:true});
  }
  if(onIndir)onIndir.addEventListener('click',function(){if(onId)indir(onId,onIndir)});
  if(onDuz)onDuz.addEventListener('click',function(){if(!onId)return;onDuzBekle=onId;dOn.close()});
  /* kapanış: kabuğun odak dönüşü (smc-hesap dlgKur) önce çalışır; gezinildiyse odak son gösterilen dosyanın kartına, Düzenle istendiyse
     Düzenle o kartın birincil hedefini tetik alarak açılır (Vazgeç/Esc oraya döner, kayıt ⋯ düğmesine) */
  if(dOn)dOn.addEventListener('close',function(){devamBirak();medyaBirak();onizNot('');yokKartlar();if(onDuyuru)onDuyuru.textContent='';
    var yok=S.onizYok&&S.onizYok.id===onId?S.onizYok:null;S.onizYok=null;
    var son=onId,gez=onGez,duz=onDuzBekle;onGez=false;onDuzBekle=null;
    if(onId){V.tamBirak(onId);onId=null}
    if(duz){duzAc(duz,kartHedef(duz));return}
    /* 404'te kart listeden düştü: odak yandaki karta, o da yoksa kabuğun başlığa dönüşü kalır */
    if(yok){var y=kartHedef(yok.kart);if(y)y.focus();return}
    if(gez&&son){var b=kartHedef(son);if(b)b.focus()}
  });
  function indir(id,b){
    var v=bul(id);if(!v)return;if(ornekMi())return;if(a.bosMu(b))return;
    if(dOn&&dOn.open&&onId===id)onizNot('');
    var bit=a.mesgul(b,L('İndiriliyor…','Downloading…'));
    function tikla(href,ad){var x=el('a','sr',null,ad?{href:href,download:ad}:{href:href});d.body.appendChild(x);x.click();x.remove()}
    /* Video/PDF (50/20 MB'a kadar) belleğe blob olarak alınmaz: imzalı URL'ye bağlantı; sunucu content-disposition attachment
       + filename* gönderir, tarayıcı sayfadan çıkmadan akışla indirir (çapraz köken: download özniteliği yok sayılır). */
    if(v.tur==='video'||v.tur==='pdf'){
      V.imza(id).then(function(r){bit();tikla(r.url,'')},function(j){bit();indirHata(id,j)});
      return;
    }
    /* Görsel (≤10 MB): oturumlu blob; indirme başladıktan 60 sn sonra tam boy bırakılır (önizleme açıksa kapanınca). */
    V.blobUrl(id,false).then(function(u){bit();
      tikla(u,str(v.ad)||'dosya');
      setTimeout(function(){if(onId!==id)V.tamBirak(id)},60000);
    },function(){return gorselNeden(id).then(function(j){bit();indirHata(id,j)})});
  }
  /* kt2ux7 (VE-3): indirme hatasının nedeni. 404'te dosya listeden düşer; önizleme açıkken metin pencerenin içinde (sayfa bildirimi arkada kalır) */
  function indirHata(id,j){
    var ic=!!dOn&&dOn.open&&onId===id;
    if(j&&j._s===404){if(ic)onizYok(id);else dosyaYok(id);return}
    if(j&&j._s===401){a.genelHata(j);return}
    var m=j&&j._s!=null?V.hataMesaj(j,DIL):V.metin('genel',DIL);
    if(!ic){a.bildir(m,'hata');return}
    onizNot(m);if(onDuyuru)onDuyuru.textContent=m;
  }

  /* Kart olayları: küçük resme tıklama birincil düğmeyi (Önizle/İndir) çalıştırır; Seç kipinde kart seçimi değiştirir.
     Menü öğesinde kit paneli kapatır; odak/mesgul ⋯ düğmesine (tetik) verilir, diyalog kapanınca oraya döner. */
  izgara.addEventListener('click',function(e){
    var li=e.target.closest('.vk-kart');if(!li)return;
    if(S.secKip){
      if(e.target.closest('input'))return;
      var c=$('[data-vk="sec"]',li);if(c){c.checked=!c.checked;c.dispatchEvent(new Event('change',{bubbles:true}))}
      return;
    }
    /* ktux7: küçük resim kendisi önizleme düğmesidir (data-vk="oniz"); PDF/yarım küçük resmi düğme değil, tıklama bir şey yapmaz */
    var b=e.target.closest('[data-vk]');if(!b||!li.contains(b))return;
    var t=b.getAttribute('data-vk'),id=b.getAttribute('data-id');
    if(t==='etiket'){etiketAra(b.getAttribute('data-etiket'));return}
    var tetik=b.classList.contains('ck-acilir__oge')?$('.vk-menu',li)||b:b;
    /* genişte küçük resim sekme dışı: diyalog kapanınca odak görünen Önizle düğmesine döner */
    if(b.classList.contains('vk-kucuk')){var bb=$('.vk-birincil',li);if(bb&&bb.offsetParent!==null&&!dar())tetik=bb}
    if(t==='sil')silBasla([id],tetik);
    else if(t==='duz')duzAc(id,tetik);
    else if(t==='oniz')onizAc(id,tetik);
    else if(t==='indir'){if(tetik!==b)tetik.focus();indir(id,tetik)}
    else if(t==='yayin'){if(tetik!==b)tetik.focus();yayinla(id,b,tetik)}
  });
  /* kit yoksa ⋯ menüleri düz aç/kapa yedeği */
  if(!CK)izgara.addEventListener('click',function(e){var m=e.target.closest('.vk-menu');if(!m)return;var p=d.getElementById(m.getAttribute('aria-controls'));if(!p)return;
    p.hidden=!p.hidden;m.setAttribute('aria-expanded',p.hidden?'false':'true')});
  topluSil.addEventListener('click',function(){silBasla(Array.from(S.secili),topluSil)});
  /* ktux12: kit yoksa Seç çubuğu ⋯ düz aç/kapa yedeği (öğe tıklanınca kapanır) */
  if(!CK){secDigerB.addEventListener('click',function(){var ac=secDigerP.hidden;secDigerP.hidden=!ac;secDigerB.setAttribute('aria-expanded',ac?'true':'false')});
    secDigerP.addEventListener('click',function(e){if(e.target.closest('.ck-acilir__oge')){secDigerP.hidden=true;secDigerB.setAttribute('aria-expanded','false')}})}
  window.addEventListener('pagehide',function(){kucukKuy=[];kucukEle(true);V.hepsiniBirak()});
  /* kt2ux2 (HI-10): tarayıcının geri/ileri belleğinden dönünce (küçük resimler bırakılmıştı) liste bir kez, sessizce tazelenir; yüklenen sayfalar kalır */
  window.addEventListener('pageshow',function(e){
    if(!e.persisted||a.ORNEK||!basladi||S.kilit||!kapaliK.hidden)return;
    if(S.gorunum==='cop')copYukle(false);else yukleListe(false,true,true);
  });

  /* ktux4 inceleme #1: önbellekteki eski 'k' kilidi kurup sonra hak açık gelirse (aynı sekmede plan yükseltildi) S.kilit baslat'ta
     sıfırlanır; yoksa kuyruk bitince liste tazelenmez, yüklenen dosya sayfa yenilenene kadar görünmezdi */
  /* S fazı: liste yalnız kütüphane kullanılabilirken (ya da durum bilinmeyip 15 sn geçince) istenir; kilitliyken hiç istek yok */
  var basladi=false,bekZ=0;
  function baslat(acik){if(basladi)return;basladi=true;clearTimeout(bekZ);bekleKip(false);S.kilit=false;kilitK.hidden=true;urlOku();if(!VC&&!a.ORNEK)S.gorunum='ana';gorunumAyarla(false);if(acik===true&&!a.ORNEK&&S.gorunum==='ana')ondenIste();yukleListe(false)}
  /* kt2ux2 (HI-2): kütüphane kesin açıkken kit ve çöp durumu listeyi beklemez (yanıtlar aynı kare civarında; düğmeler sonradan belirmez).
     Kilitli, kapalı ya da bilinmeyende ek istek yok */
  function ondenIste(){
    if(window.smcKit&&typeof window.smcKit.yukle==='function')window.smcKit.yukle(false).catch(function(){});
    if(VC&&VC.destek()===null){copOn=VC.durumAl();copOn.catch(function(){})}
  }
  /* ktux4 (UX-4): hak bilinmezken (yeni sekme, /gen/quota yolda) boş alan yerine iskelet + "Kütüphane hazırlanıyor…". Yükle gizli
     (yerini tutar, CLS yok), araç satırı ve marka kiti inert: karar gelmeden liste isteği gitmez (K1'e kadar). Hak-cip isteği ≈10 sn'de
     keser ve olay yollar (baslat); 15 sn yedek yalnız hak-cip hiç yüklenmezse. Sırala, destek kesinleşene kadar (siraGuncelle) gizli. Kilit önbellekteyse ('k') bekleme yok, doğrudan kilit kartı. */
  function bekleKip(on){
    ana.classList.toggle('vk-ana--bekle',on);
    [yukA,arac,kitAc].forEach(function(x){if(on)x.setAttribute('inert','');else x.removeAttribute('inert')});
    if(on){siraA.hidden=true;iskeletCiz();izgara.setAttribute('aria-busy','true');durum.textContent=L('Kütüphane hazırlanıyor…','Preparing your library…')}
  }
  var k0=a.ORNEK?'acik':kuKarar();
  if(k0==='acik'||k0==='kapali')baslat(k0==='acik');
  else if(k0==='kilit'){ana.hidden=true;kilitGoster()}
  else{bekleKip(true);bekZ=setTimeout(function(){baslat()},15000)}

  /* K6: kütüphane bayrağı geç gelirse (hak-cip) Yayınla öğeleri eklenir; S fazı: geç gelen karar uygulanır.
     ktux11 (HI-8): kartlar yeniden kurulmaz — yalnız Yayınla öğeleri eklenir ya da kalkar (yayinGuncelle) */
  d.addEventListener('smc:kutuphane',function(ev){
    var r=ev&&ev.detail;r=r&&typeof r==='object'?r:{};
    if(a.ORNEK){if(S.ogeler.length)yayinGuncelle();return}
    if(r.acik===true){if(!basladi)baslat(true);else if(S.ogeler.length)yayinGuncelle();return}
    if(r.kilit===true){clearTimeout(bekZ);kilitGoster();return}
    if(!basladi&&(r.acik===false||k0==='bilinmiyor'))baslat();
    else if(S.ogeler.length)yayinGuncelle();
  });

  seciliGuncelle();
};
})();
