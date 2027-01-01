---
title: "Excel'den CRM'e Geçiş: Veri Taşıma Adım Adım"
description: "Excel'deki müşteri ve fırsat listenizi CRM'e taşırken sütunları nasıl eşleştirmeli, veriyi nasıl temizleyip test etmelisiniz? Adım adım anlatıyoruz."
date: "2027-01-01"
category: "Satış Otomasyonu"
image: "https://images.pexels.com/photos/6779567/pexels-photo-6779567.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Excel'den CRM'e Geçiş: Veri Taşıma Adım Adım"
alt: "excel-to-crm-data-migration"
---

Excel'den CRM'e geçiş, bir dosyayı yeni bir sisteme yüklemekten ibaret değildir. Başarılı bir veri taşıma işi **dağınık tabloları envanterlemek, veriyi temizleyip tekilleştirmek, CRM'in veri modeline göre alan eşlemesi yapmak, küçük bir test aktarımıyla doğrulamak ve ardından doğru sırayla tam aktarım yapmak** demektir. Bu sıranın kısaltılması, geçişin en sık başarısız olma sebebidir. Kirli veriyi CRM'e taşırsanız, eskisinden daha pahalı bir karmaşaya sahip olursunuz.

Bu rehberde, dört-beş kişilik bir satış ekibinin yıllardır kullandığı Excel dosyalarını bir CRM'e taşırken izleyebileceği adımları anlatıyoruz. Alan eşleme tablosu örneğine, Türkçe Excel'e özgü tuzaklara, test aktarımının nasıl yapılacağına ve geçiş sonrası ekibin Excel'e geri dönmemesi için alınacak önlemlere de değiniyoruz. Henüz hangi CRM'i seçeceğinize karar vermediyseniz önce [B2B satış için CRM seçimi rehberimize](/blog/b2b-satis-crm-secimi-kobi-rehberi) göz atmanızı öneririz. Çünkü veri modeli büyük ölçüde seçtiğiniz araca göre şekillenir.

## Excel neden bir noktadan sonra yetmez?

Excel, satış takibine başlamak için kötü bir araç değildir. Esnektir, herkes kullanmayı bilir ve ek maliyet getirmez. Ancak ekip büyüdükçe ve müşteri sayısı arttıkça aynı sorunlar tekrar tekrar ortaya çıkar:

- **Tek doğru kaynak yoktur.** "Müşteriler_2023_son.xlsx", "Müşteriler_GÜNCEL_Ahmet.xlsx" ve "Teklifler_v3.xlsx" gibi dosyalar aynı anda yaşar. Hangisinin doğru olduğunu kimse bilmez.
- **İlişkiler kurulamaz.** Bir şirketteki üç farklı kişiyi, o şirkete verilen iki teklifi ve son altı aydaki görüşmeleri tek bir yerde birbirine bağlı görmek neredeyse imkânsızdır.
- **Geçmiş kaybolur.** Hücrenin üzerine yazılan "Görüşüldü, Mart'ta dönülecek" notu, Nisan'da yeni bir notla silinir.
- **Otomasyon kurulamaz.** Hatırlatıcılar, e-posta dizileri ve aşama bazlı tetikleyiciler sağlam bir veri yapısı ister.
- **Raporlama manuel kalır.** Her ay sonu birisi pivot tablo hazırlamak için yarım gününü harcar.

Geçiş kararının asıl nedeni genellikle sonuncusu değil, ilk ikisidir. Yönetici "Bu müşteriyle en son kim konuştu?" sorusuna cevap alamadığı gün CRM gündeme gelir.

## Geçişe başlamadan önce neye karar vermelisiniz?

Teknik adımlara geçmeden önce üç konuda netleşmeniz gerekir. Bunları atlamak, aktarım sırasında defalarca geri dönmenize neden olur.

**1. Kapsam: Neyi taşıyacaksınız?** Her şeyi taşımak zorunda değilsiniz. Son iki yılda hiç temas kurulmamış, e-posta adresi olmayan, şirketi kapanmış kayıtlar CRM'i kirletir. Örneğin "son 24 ay içinde etkileşim olan veya aktif teklifi bulunan kayıtlar taşınacak, gerisi arşiv dosyasında kalacak" gibi net bir kural koyun.

**2. Sorumluluk: Kim karar verecek?** Bir veri sahibi belirleyin. Bu kişi genellikle satış operasyonundan sorumlu biri ya da satış müdürüdür. "Bu alanı taşıyalım mı?", "Bu iki kayıt aynı şirket mi?" gibi sorulara son sözü o söyler.

**3. Bitiş tarihi: Excel ne zaman kapanacak?** Geçişin en tehlikeli dönemi, Excel ile CRM'in paralel kullanıldığı haftalardır. Bu süreyi önceden belirleyin ve kısa tutun.

Bu kararların neden kritik olduğunu merak ediyorsanız, [satış otomasyonu projelerinin neden başarısız olduğunu](/blog/satis-otomasyonu-projesi-neden-basarisiz-olur) anlattığımız yazıda benzer örüntüleri bulabilirsiniz. Sorunların büyük kısmı teknik değil, organizasyoneldir.

## Adım 1: Veri envanterini çıkarın

İlk iş, satış verisinin nerelerde yaşadığını listelemektir. Sadece "ana müşteri dosyası" ile yetinmeyin. Genellikle şu kaynaklar ortaya çıkar:

- Ana müşteri/firma listesi
- Temsilcilerin kişisel takip dosyaları
- Teklif ve fiyat takip tabloları
- Fuar ve etkinliklerden toplanan kartvizit listeleri
- E-posta istemcisindeki kişi listeleri
- Muhasebe veya ERP'den alınan cari hesap listesi

Her dosya için basit bir envanter tablosu hazırlayın:

| Dosya | Sahibi | Satır sayısı | Son güncelleme | İçerik türü | Taşınacak mı? |
|---|---|---|---|---|---|
| Musteriler_ana.xlsx | Satış müdürü | 3.200 | Geçen hafta | Firma + kişi | Evet |
| Takip_Ahmet.xlsx | Ahmet | 850 | Dün | Fırsat + not | Evet |
| Fuar_listesi.xlsx | Pazarlama | 1.400 | 8 ay önce | Kişi | Kısmen |
| Teklifler_v3.xlsx | Satış müdürü | 620 | Geçen ay | Teklif | Evet |

**Örnek senaryo:** Endüstriyel ekipman satan, beş temsilcili bir şirket düşünelim. Envanter çalışması sonunda altı farklı dosyada toplam yaklaşık 8.400 satır olduğu ortaya çıkıyor. İlk bakışta 8.400 kayıt taşınacakmış gibi görünse de aşağıdaki temizlik adımlarından sonra bu sayı çok daha düşük çıkacaktır.

## Adım 2: CRM'in veri modelini anlayın ve tasarlayın

Excel'de her şey tek bir satırdadır: şirket adı, kişi adı, telefon, teklif tutarı, son not. CRM ise veriyi birbirine bağlı **nesnelere** böler. Çoğu B2B CRM'de temel yapı şöyledir:

- **Şirket (Account/Company):** Firma adı, alan adı (domain), sektör, şehir, çalışan sayısı
- **Kişi (Contact):** Ad, soyad, unvan, e-posta, telefon. Bir şirkete bağlıdır.
- **Fırsat (Deal/Opportunity):** Teklif tutarı, aşama, tahmini kapanış tarihi, sorumlu temsilci. Bir şirkete ve bir veya daha fazla kişiye bağlıdır.
- **Aktivite (Activity):** Arama, e-posta, toplantı, not. Kişiye, şirkete veya fırsata bağlıdır.

Bu ayrımı kavramadan aktarıma geçerseniz klasik bir hatayla karşılaşırsınız: Aynı şirketten dört kişi olduğu için CRM'de dört ayrı "ABC Makina" şirket kaydı oluşur.

Tasarım aşamasında şu soruları yanıtlayın:

1. Bir kişi aynı anda birden fazla şirkete bağlı olabilir mi? (Genellikle hayır; tek birincil şirket yeterlidir.)
2. Fırsatlar hangi aşamalardan geçecek?
3. Hangi alanlar zorunlu olacak? (Örneğin fırsatta tutar ve kapanış tarihi zorunlu.)
4. Hangi alanlar açılır liste (seçmeli) olacak? Sektör, kaynak ve kayıp nedeni gibi alanlar serbest metin değil, açılır liste olmalıdır.

Son madde çok önemlidir. Excel'de "Sektör" sütununda "Otomotiv", "otomotiv", "Otomotiv Yan Sanayi", "OTOMOTİV" ve "oto" aynı anda bulunabilir. CRM'de bunlar tek bir değerde birleşmezse sektör bazlı rapor alamazsınız.

## Adım 3: Veriyi temizleyin ve tekilleştirin

Geçişin en çok zaman alan ama en çok değer üreten adımı budur. Kural basit: **Temizliği Excel'de yapın, CRM'de değil.** CRM'e girdikten sonra toplu düzeltme yapmak hem zordur hem de ilişkili kayıtları bozma riski taşır.

### Standartlaştırma

- **Boşluklar:** Hücre başındaki ve sonundaki gereksiz boşlukları `=KIRP(A2)` ile temizleyin. Görünmez boşluklar tekilleştirmeyi bozan en sinsi sorundur.
- **Büyük-küçük harf:** E-posta adreslerini `=KÜÇÜKHARF(C2)` ile küçük harfe çevirin. Ad-soyad için `=YAZIM.DÜZENİ(B2)` kullanılabilir. Ancak "İ/i" ve "I/ı" dönüşümlerini mutlaka gözle kontrol edin.
- **Telefon numaraları:** "0532 123 45 67", "5321234567", "+90 (532) 123-4567" gibi farklı yazımları tek bir formata, tercihen uluslararası biçime (+905321234567) çevirin. Excel'in baştaki sıfırı veya artı işaretini silmemesi için sütunu **Metin** biçimine alın.
- **Şirket adları:** "ABC Makina San. ve Tic. A.Ş.", "ABC Makina AŞ" ve "ABC MAKİNA" aynı firmadır. Tekilleştirme için ayrı bir "temiz ad" sütunu oluşturup unvan eklerini (A.Ş., Ltd. Şti., San. Tic.) bu sütundan çıkarın.
- **Sektör, şehir, kaynak:** Benzersiz değerleri listeleyin, her birini CRM'deki açılır liste değeriyle eşleyin.

### Alan adını anahtar olarak kullanın

B2B veride şirketleri tekilleştirmenin en güvenilir yolu, şirket adı yerine **web sitesi alan adını** kullanmaktır. E-posta adresinden alan adını çıkarmak için:

`=PARÇAAL(C2;BUL("@";C2)+1;100)`

Bu formül, "mehmet@abcmakina.com.tr" adresinden "abcmakina.com.tr" değerini üretir. Ardından gmail.com, hotmail.com ve yandex.com gibi kişisel e-posta alan adlarını filtreleyip bu kayıtların şirket bağlantısını manuel olarak kontrol edin.

### Mükerrer kayıtları bulun

- Kişiler için e-posta adresine göre `=EĞERSAY(C:C;C2)>1` formülüyle mükerrerleri işaretleyin.
- Şirketler için alan adına, alan adı yoksa temiz şirket adına göre aynı işlemi yapın.
- **Doğrudan "Yinelenenleri Kaldır" düğmesine basmayın.** Önce mükerrer satırları yan yana getirin, hangisinin daha güncel ve eksiksiz olduğuna karar verin, notları birleştirin, sonra silin.

### Eksik veriyi tamamlayın

Temizlik sırasında birçok kayıtta unvan, şirket web sitesi veya sektör bilgisinin eksik olduğunu göreceksiniz. Az sayıda kayıtta bu bilgileri elle tamamlamak mümkündür. Ancak yüzlerce kayıt söz konusuysa veri zenginleştirme araçları işinizi ciddi ölçüde hızlandırır. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi B2B veri platformları, alan adı veya e-posta üzerinden şirket ve kişi bilgilerini tamamlamaya yardımcı olur. Zenginleştirilmiş veriyi yine de örneklem bazında kontrol edin, çünkü hiçbir veri kaynağı yüzde yüz güncel değildir.

**Örnek senaryodaki sonuç:** 8.400 satırlık ham veri; kapsam dışı eski kayıtlar ayıklandıktan, kişiler e-postaya ve şirketler alan adına göre tekilleştirildikten sonra yaklaşık 1.900 şirket, 5.100 kişi ve 410 açık ya da son iki yılda kapanmış fırsata iniyor. Bu sayılar şirketten şirkete değişir. Ancak ham satır sayısının temizlik sonrasında belirgin şekilde düşmesi son derece olağandır.

## Adım 4: Alan eşleme tablosunu hazırlayın

Alan eşleme (field mapping), Excel'deki her sütunun CRM'de hangi nesnenin hangi alanına gideceğini gösteren tablodur. Bu tablo, geçişin teknik planıdır. Mutlaka yazılı olarak hazırlanmalıdır.

| Excel sütunu | CRM nesnesi | CRM alanı | Dönüşüm kuralı |
|---|---|---|---|
| Firma | Şirket | Şirket adı | Orijinal ad korunur |
| Web | Şirket | Alan adı | "https://" ve "www." çıkarılır |
| Sektör | Şirket | Sektör (liste) | Eşleme listesine göre |
| Yetkili | Kişi | Ad + Soyad | Boşluktan bölünür |
| Mail | Kişi | E-posta | Küçük harf, boşluksuz |
| Tel | Kişi | Telefon | +90 formatı |
| Teklif Tutarı | Fırsat | Tutar | "1.250.000,00 TL" → 1250000 |
| Durum | Fırsat | Aşama | Aşama eşleme tablosuna göre |
| Sorumlu | Fırsat / Şirket | Sahip | Kullanıcı e-postasıyla eşlenir |
| Notlar | Aktivite | Not | Tarihli not olarak eklenir |

Bu tabloda dikkat edilmesi gereken birkaç nokta vardır:

- **Ad-soyad bölme:** "Ayşe Nur Demir" gibi iki isimli kayıtlarda formül hatalı bölebilir. Son kelimeyi soyad, gerisini ad kabul eden bir kural daha güvenlidir ama yine de kontrol gerekir.
- **Para birimi:** TL, USD ve EUR teklifler aynı sütundaysa ayrı bir "Para Birimi" sütunu oluşturun.
- **Kayıt sahibi:** "Ahmet", "Ahmet B." ve "A. Bey" gibi değerler CRM kullanıcısıyla eşleşmez. Her temsilciyi CRM'deki kullanıcı e-postasına eşleyin.
- **Sahipsiz kayıtlar:** Ayrılmış temsilcilerin kayıtlarını kime atayacağınıza aktarımdan önce karar verin.

## Adım 5: Pipeline aşamalarını yeniden tanımlayın

Excel'deki "Durum" sütunu genellikle zamanla şişmiştir: "Görüşüldü", "Teklif verildi", "Teklif gönderildi", "Bekliyor", "Sıcak", "Düşünüyor", "Fiyat yüksek dedi"... Bunların bir kısmı aşama, bir kısmı sıcaklık derecesi, bir kısmı ise kayıp nedenidir.

CRM'e geçiş, pipeline'ı temizlemek için bulunmaz bir fırsattır. B2B satışta yaygın kullanılan sade bir yapı şöyledir:

1. Yeni fırsat
2. İhtiyaç analizi yapıldı
3. Teklif gönderildi
4. Müzakere
5. Kazanıldı / Kaybedildi

Ardından eski durumları yeni aşamalara eşleyin. "Teklif verildi" ve "Teklif gönderildi" → *Teklif gönderildi*; "Fiyat yüksek dedi" → *Kaybedildi* ve kayıp nedeni: *Fiyat* gibi. Her aşamaya bir olasılık yüzdesi tanımlarsanız, geçişten hemen sonra [ağırlıklı pipeline değerini hesaplamaya](/blog/agirlikli-pipeline-degeri-nasil-hesaplanir) başlayabilir ve tahminlerinizi Excel'deki tahmini rakamlarla karşılaştırabilirsiniz.

## Adım 6: Türkçe Excel'in tuzaklarına karşı dosyayı hazırlayın

Pek çok aktarım, teknik olarak doğru hazırlanmış bir dosyanın biçim sorunları yüzünden başarısız olur. Türkiye'de en sık karşılaşılan sorunlar şunlardır:

- **Karakter kodlaması:** Dosyayı mutlaka **"CSV UTF-8 (Virgülle ayrılmış)"** olarak kaydedin. Aksi halde "Şişli" "Å?iÅ?li" olarak görünebilir.
- **Ayraç:** Türkçe bölge ayarlarında Excel, CSV dosyalarında virgül yerine noktalı virgül kullanabilir. CRM'in içe aktarma ekranında doğru ayracı seçin ya da dosyayı bir metin düzenleyicide kontrol edin.
- **Tarih biçimi:** "05.03.2024" bazı sistemlerde 3 Mayıs olarak okunabilir. Tarihleri **YYYY-AA-GG** (2024-03-05) biçimine çevirmek en güvenli yoldur.
- **Sayı biçimi:** "1.250.000,00" gibi Türkçe sayı biçimi, CRM'de 1,25 olarak okunabilir. Tutar sütunlarını ayraçsız düz sayıya çevirin.
- **Birleştirilmiş hücreler ve formüller:** Aktarım dosyasında birleştirilmiş hücre, formül veya gizli satır bulunmamalıdır. Dosyayı "değerleri yapıştır" yöntemiyle temiz bir sayfaya kopyalayın.

## Adım 7: Küçük bir test aktarımı yapın

Tam aktarıma geçmeden önce 50-100 kayıtlık bir örneklemle test yapın. Örneklemi rastgele seçmeyin. Bilinçli olarak zor kayıtları dahil edin:

- Birden fazla kişisi olan şirketler
- Türkçe karakter yoğun adlar (Ğ, Ş, İ, Ç)
- Uzun notları olan kayıtlar
- Farklı para birimlerinde fırsatlar
- Ayrılmış temsilcilere ait kayıtlar

Test sonrasında şu kontrol listesini uygulayın:

1. Kayıt sayıları beklenenle tutuyor mu?
2. Kişiler doğru şirketlere bağlandı mı?
3. Fırsatlar doğru aşamada ve doğru tutarda mı?
4. Türkçe karakterler düzgün görünüyor mu?
5. Tarihler doğru gün ve ayda mı?
6. Kayıt sahipleri doğru atanmış mı?

Bir sorun bulursanız test kayıtlarını silin, eşleme tablosunu veya kaynak dosyayı düzeltin ve testi tekrarlayın. Bu döngüyü iki-üç kez yaşamak normaldir.

## Adım 8: Tam aktarımı doğru sırayla yapın

CRM'deki nesneler birbirine bağlı olduğu için aktarım sırası önemlidir. Doğru sıra şöyledir:

1. **Kullanıcılar:** Tüm temsilcilerin CRM hesapları açılmış olmalıdır.
2. **Şirketler:** Önce şirketleri yükleyin. Her şirkete Excel'den gelen benzersiz bir **harici kimlik** (örneğin ESKI-0001) atayın.
3. **Kişiler:** Kişileri yüklerken alan adı veya harici kimlik üzerinden şirketlerle eşleştirin.
4. **Fırsatlar:** Şirket ve ana kişiyle ilişkilendirerek yükleyin.
5. **Aktiviteler ve notlar:** En son, ilgili kayıtlara bağlanarak yüklenir.

Harici kimlik sütunu küçük bir detay gibi görünse de hayat kurtarır. Aktarım sonrasında bir hatayı düzeltmek için toplu güncelleme yapmanız gerektiğinde, kayıtları bu kimlik üzerinden güvenle eşleyebilirsiniz.

Aktarım öncesinde kaynak dosyaların tamamının tarihli bir yedeğini alın ve salt okunur bir klasöre koyun. Geri dönüş planı olmayan bir geçiş, gereksiz bir risktir.

## Adım 9: Aktarımı doğrulayın

Tam aktarımdan sonra doğrulama iki katmanda yapılır.

**Sayısal doğrulama:** Temizlenmiş Excel'deki şirket, kişi ve fırsat sayılarını CRM'deki sayılarla karşılaştırın. Açık fırsatların toplam tutarı her iki tarafta aynı olmalıdır. Aşama bazında fırsat sayıları da karşılaştırılmalıdır.

**Örneklem doğrulaması:** Her temsilciden, kendi bildiği 10-15 müşteriyi CRM'de açıp kontrol etmesini isteyin. "Bu şirketin iki yetkilisi vardı, biri eksik" veya "Bu fırsat aslında kazanıldı" gibi geri bildirimler, sayısal kontrolün yakalayamadığı hataları ortaya çıkarır. Bu adım aynı zamanda ekibin sisteme sahip çıkmasını sağlar.

## Geçiş ne kadar sürer?

Süre, veri hacmine ve verinin dağınıklığına göre değişir. Birkaç bin kayıtlık, beş-altı dosyaya dağılmış bir KOBİ verisi için gerçekçi bir takvim şöyledir:

- **1. hafta:** Kapsam kararı, veri envanteri, CRM veri modeli tasarımı
- **2. hafta:** Temizlik, standartlaştırma, tekilleştirme, zenginleştirme
- **3. hafta:** Alan eşleme, pipeline eşleme, test aktarımları
- **4. hafta:** Tam aktarım, doğrulama, ekip eğitimi, Excel'in salt okunur hale getirilmesi

Teknik aktarım genellikle birkaç saat sürer. Zamanın büyük kısmını temizlik ve karar süreçleri alır. Temizliği aceleye getirip "sonra CRM'de düzeltiriz" demek, genellikle hiç düzeltilmeyen bir veri borcu yaratır.

## KVKK açısından nelere dikkat edilmeli?

Excel'den CRM'e taşınan veriler çoğunlukla kişisel veri içerir: ad, soyad, telefon, e-posta. Geçiş sırasında şu konuları gözden geçirin:

- **Veri minimizasyonu:** Kullanmadığınız ve kullanmayacağınız kişisel verileri taşımayın. Kapsam kararı burada da işe yarar.
- **Veri işleyen ilişkisi:** CRM sağlayıcısı, sizin adınıza veri işleyen konumundadır. Sözleşme ve veri işleme şartlarını inceleyin.
- **Yurt dışına aktarım:** Sunucuları yurt dışında olan bir CRM kullanıyorsanız, kişisel verilerin yurt dışına aktarımına ilişkin güncel mevzuat şartlarını hukuk danışmanınızla birlikte değerlendirin.
- **Ticari ileti izni:** Excel'de "bülten gönderilebilir" gibi bir sütun varsa bu bilgiyi CRM'de ayrı bir izin alanı olarak taşıyın. İzinsiz kayıtlara otomatik ticari ileti gönderen bir akış kurmak ciddi risk doğurur.
- **Erişim yetkileri:** Excel dosyası e-postayla dolaşırken herkes her şeyi görüyordu. CRM'de rol bazlı yetkilendirme yaparak bu riski azaltabilirsiniz.

Bu bölüm genel bilgi niteliğindedir. Şirketinize özel durumlar için mutlaka bir hukuk uzmanına danışın.

## Geçişten sonra Excel'e geri dönülmemesi için ne yapılmalı?

Teknik olarak kusursuz bir aktarım bile ekip Excel'e geri dönerse anlamını yitirir. Bunu önlemek için:

- **Eski dosyaları salt okunur yapın.** Geçiş tarihinden sonra Excel'e yeni kayıt girilememeli.
- **Toplantıları CRM'den yönetin.** Haftalık satış toplantısında ekrana Excel değil, CRM pipeline görünümü yansıtılmalı. Yönetici CRM'e bakmazsa ekip de bakmaz.
- **Hızlı kazanımlar sunun.** Temsilcilerin CRM'i bir yük değil, kolaylık olarak görmesi için ilk haftalarda zaman kazandıran özellikleri devreye alın. Örneğin [CRM'de satış hatırlatıcılarını otomatikleştirmek](/blog/crmde-satis-hatirlaticilari-otomatiklestirme), "takip etmeyi unuttum" sorununu hemen çözer ve sistemin değerini somut biçimde gösterir.
- **Veri girişini kolaylaştırın.** Web formlarından, e-postalardan veya diğer araçlardan gelen lead'leri otomatik olarak CRM'e düşürün. Bu entegrasyonlar için [Zapier, Make ve n8n karşılaştırmamız](/blog/zapier-make-n8n-satis-otomasyonu-karsilastirma) hangi aracın size uygun olduğunu seçmenize yardımcı olur.

CRM'e temiz veri girdikten sonra bir sonraki adım, bu altyapıyı yeni lead akışıyla beslemektir. Özellikle B2B SaaS şirketleri için düzenli bir outbound akışı kurmak istiyorsanız, [SAAS Corner'ın B2B SaaS'a özel outbound ve lead generation hizmeti](https://saascorner.co) bu ihtiyaca odaklanır.

## En sık yapılan hatalar

Geçiş projelerinde tekrar tekrar karşılaşılan hatalar şunlardır:

1. **Temizlemeden taşımak:** "Önce taşıyalım, sonra düzeltiriz" yaklaşımı, CRM'i ilk günden güvenilmez hale getirir.
2. **Her şeyi taşımak:** Beş yıl önceki fuar listesi pipeline'ı kalabalıklaştırır, raporları anlamsız kılar.
3. **Şirket-kişi ilişkisini kurmamak:** Tüm kişileri şirketsiz yüklemek, B2B satışın temelini oluşturan hesap bazlı görünümü yok eder.
4. **Serbest metin alanlarını korumak:** Sektör, kaynak ve kayıp nedeni gibi alanlar açılır liste olmazsa raporlanamaz.
5. **Test aktarımını atlamak:** Tarih ve karakter sorunları 5.000 kayıt yüklendikten sonra fark edildiğinde düzeltme maliyeti katlanır.
6. **Paralel kullanımı uzatmak:** Excel ve CRM'in aynı anda aylarca kullanılması, iki gerçeklik yaratır.
7. **Ekibi sürece dahil etmemek:** Verinin sahibi olan temsilciler doğrulamaya katılmazsa sisteme güvenmezler.

## Sık sorulan sorular

### Excel'den CRM'e geçiş ne kadar sürer?

Birkaç bin kayıtlık ve birkaç dosyaya dağılmış bir KOBİ verisi için süreç genellikle üç-dört hafta sürer. Teknik aktarım birkaç saatte tamamlanabilir. Asıl zamanı veri temizliği, tekilleştirme ve alan eşleme kararları alır.

### Tüm eski verileri CRM'e taşımak gerekir mi?

Hayır, taşımak çoğu zaman hatadır. Son 24 ay içinde etkileşim olan veya aktif fırsatı bulunan kayıtları taşımak, gerisini salt okunur bir arşivde tutmak daha sağlıklıdır. Bu yaklaşım hem CRM'i temiz tutar hem de gereksiz kişisel veri işlenmesini azaltır.

### Mükerrer kayıtlar nasıl önlenir?

Kişileri e-posta adresine, şirketleri ise web sitesi alan adına göre tekilleştirmek en güvenilir yöntemdir. Tekilleştirme CRM'e yüklemeden önce Excel'de yapılmalı, mükerrer satırlar silinmeden önce notları ve güncel bilgileri birleştirilmelidir.

### CSV dosyasında Türkçe karakterler bozuk çıkarsa ne yapmalıyım?

Dosyayı Excel'de "CSV UTF-8 (Virgülle ayrılmış)" formatında yeniden kaydedin ve CRM'in içe aktarma ekranında kodlamayı UTF-8 olarak seçin. Ayraç olarak virgül mü noktalı virgül mü kullanıldığını da kontrol edin, çünkü Türkçe bölge ayarları bu konuda farklılık yaratabilir.

## Sonuç

Excel'den CRM'e geçiş, aslında bir yazılım projesi değil, bir veri disiplini projesidir. Envanteri çıkarmak, veriyi temizlemek, doğru veri modelini tasarlamak, alanları ve aşamaları eşlemek, test etmek, doğru sırayla aktarmak ve doğrulamak... Bu adımların her biri, CRM'in ilk günden güvenilir bir kaynak olmasını sağlar. Temiz bir veri altyapısı kurulduğunda hatırlatıcılar, e-posta dizileri, pipeline raporları ve yapay zeka destekli otomasyonlar gerçekten işe yarar hale gelir.

Geçişi planlarken veri temizliği, alan eşleme veya geçiş sonrası otomasyonlar konusunda destek almak isterseniz Sales Corner ekibiyle konuşabilirsiniz. Mevcut Excel yapınızı birlikte inceleyip size özel bir geçiş ve otomasyon planı çıkarmak için [görüşme planlayın](/iletisim).
