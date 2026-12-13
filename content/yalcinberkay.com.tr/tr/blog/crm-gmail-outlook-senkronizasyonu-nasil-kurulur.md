---
title: "CRM ile Gmail ve Outlook Senkronizasyonu Nasıl Kurulur?"
description: "Gmail ve Outlook'u CRM'e bağlarken izlenecek adımları, sık yapılan hataları ve KVKK'ya uygun ayarları, satış ekipleri için pratik örneklerle anlatıyoruz."
date: "2026-12-13"
category: "CRM"
image: "https://images.pexels.com/photos/1181370/pexels-photo-1181370.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "CRM ile Gmail ve Outlook Senkronizasyonu Nasıl Kurulur?"
---

**CRM ile Gmail ve Outlook senkronizasyonu, CRM'in yerleşik e-posta entegrasyonunun OAuth yetkilendirmesiyle her kullanıcının posta kutusuna ve takvimine bağlanmasıyla kurulur.** Doğru kurulumda e-postalar, toplantılar ve kişiler ilgili müşteri kaydına otomatik düşer. Teknik bağlantı genellikle kullanıcı başına 10-15 dakika sürer. Asıl iş ise öncesinde verilen kararlardır: hangi e-postaların CRM'e gireceği, hangilerinin dışarıda kalacağı, kişi kayıtlarının nasıl oluşacağı ve yönetici onayının kimde olacağı.

Satış ekipleri kurarken en sık gördüğüm tablo şu: CRM alınıyor, lisanslar dağıtılıyor, "Gmail'i bağlayın" diye bir duyuru yapılıyor ve üç ay sonra CRM'de yarım yamalak bir aktivite geçmişi, yüzlerce gereksiz kişi kaydı ve özel e-postaların yanlışlıkla şirket sistemine düştüğü birkaç tatsız olay kalıyor. Bu yazıda senkronizasyonu baştan doğru kurmanın adımlarını, Gmail ve Outlook için ayrı ayrı yapılacakları ve kurulum sonrası kontrol listesini paylaşıyorum.

## E-posta senkronizasyonu tam olarak neyi kapsar?

"Senkronizasyon" kelimesi CRM satıcılarının sitelerinde çok geniş kullanılıyor. Pratikte birbirinden bağımsız üç ayrı akış var ve her birini ayrı ayrı açıp kapatabilmeniz gerekiyor.

- **E-posta senkronizasyonu:** Gelen ve giden e-postaların, eşleşen kişi, şirket ve fırsat kaydına bağlanması. Çoğu CRM'de bu, e-postanın tamamını veya yalnızca meta verisini (gönderen, alıcı, konu, tarih) kaydedecek şekilde ayarlanabilir.
- **Takvim senkronizasyonu:** Toplantıların CRM'de aktivite olarak görünmesi ve CRM'den oluşturulan toplantıların Google Calendar veya Outlook takvimine düşmesi.
- **Kişi senkronizasyonu:** Posta kutusundaki rehberle CRM'deki kişi kayıtlarının karşılıklı eşitlenmesi.

Bunların yanında iki bağlantı yöntemi bulunuyor:

1. **API tabanlı bağlantı (önerilen):** Gmail API veya Microsoft Graph üzerinden OAuth ile yetkilendirme. Şifre paylaşılmaz, token iptal edilebilir ve çift yönlü çalışır.
2. **BCC ile kayıt:** CRM size özel bir e-posta adresi verir. Bu adresi gizli alıcı olarak eklediğinizde e-posta CRM'e düşer. Tek yönlüdür, gelen yanıtları yakalamaz ve unutulmaya çok açıktır. Yalnızca geçici bir çözüm ya da API erişimi olmayan istisnai hesaplar için kullanılmalı.

Bir de eklenti katmanı var: Gmail için Chrome eklentisi, Outlook için Microsoft 365 eklentisi. Bunlar senkronizasyonun yerine geçmez. Temsilcinin posta kutusundan çıkmadan CRM kaydını görmesini, e-posta açılma takibi yapmasını ve şablon kullanmasını sağlar. İdeal kurulumda arka planda API senkronizasyonu çalışır, ön planda eklenti kullanılır.

## Kuruluma başlamadan önce hangi kararları vermelisiniz?

Teknik bağlantıyı yapmadan önce bir sayfalık bir "senkronizasyon politikası" yazmanızı öneririm. Sekiz kişilik bir satış ekibinde bu belge yarım günlük bir çalışmayla çıkar ama sonradan aylarca sürecek temizlik işinden kurtarır.

### Kimin posta kutusu bağlanacak?

Genelde satış temsilcileri, SDR'lar, hesap yöneticileri ve satış müdürleri bağlanır. Finans, insan kaynakları ve hukuk ekiplerinin posta kutuları ise bağlanmamalıdır. Müşteri başarısı ekibi bağlanacaksa onların yazışmalarının fırsat kaydına değil, hesap kaydına düşmesi daha mantıklıdır.

### Hangi e-postalar CRM'e girmeyecek?

Bu en kritik karar. Önerdiğim varsayılan kurallar şunlar:

- **Şirket içi e-postalar kaydedilmez.** Kendi alan adınızdan gelen ve giden yazışmalar CRM'e düşmemeli.
- **Kişisel alan adları dışlanır.** gmail.com, hotmail.com, outlook.com, yandex.com gibi alan adlarından gelen e-postalar otomatik kişi oluşturmamalı. B2B satışta bu adreslerden gelen yazışmaların büyük kısmı ya kişisel ya da gürültüdür. Gerçek bir müşteri bu adresle yazıyorsa manuel eklenebilir.
- **Engelleme listesi oluşturulur.** Muhasebeciniz, avukatınız, banka temsilciniz, aileniz gibi adres ve alan adları kalıcı olarak dışlanır.
- **Toplu ve otomatik e-postalar alınmaz.** noreply, bülten, bildirim adresleri ve SaaS araçlarının sistem mailleri filtrelenir.

### KVKK tarafı nasıl yönetilecek?

E-posta senkronizasyonu, CRM'e kişisel veri taşımanın en hızlı yoludur. İmzalardaki telefon numaraları, ekler ve yazışma içerikleri sisteme girer. Bu yüzden saklama süresini, erişim yetkilerini ve aydınlatma metnini kurulumdan önce netleştirin. Bu konuyu [CRM'de KVKK uyumu ve kişisel veri yönetimi](/blog/crmde-kvkk-uyumu-kisisel-veri-yonetimi) yazısında ayrıntılı ele aldım. Buradaki pratik öneri şu: Ekleri senkronize etmek zorunda değilseniz kapatın. Teklif dosyaları zaten fırsat kaydına manuel yükleniyorsa yüzlerce gereksiz eki CRM'e taşımanın anlamı yok.

### E-posta içeriğini kim görecek?

Çoğu CRM'de e-postalar varsayılan olarak tüm ekibe açık olur. Bu, hesap devirlerinde çok işe yarar. Ama hassas fiyat müzakereleri ya da kişisel nitelikteki yazışmalar için **"yalnızca meta veri paylaş"** veya **"özel olarak işaretle"** seçeneklerinin açık olduğundan emin olun. Yönetici olarak benim tercihim: Varsayılan paylaşım açık, temsilci tek tek e-postaları özel işaretleyebilir.

## Gmail (Google Workspace) senkronizasyonu nasıl kurulur?

Aşağıdaki adımlar HubSpot, Pipedrive, Salesforce, Zoho ve benzeri yaygın CRM'lerin büyük kısmında benzer şekilde ilerler. Menü isimleri değişse de mantık aynıdır.

### 1. Yönetici tarafında uygulama erişimini açın

Google Workspace yönetici konsolunda, üçüncü taraf uygulamaların hesap verilerine erişimi kısıtlanmış olabilir. Güvenlik ayarlarındaki API kontrolleri bölümünden CRM uygulamasını **güvenilir uygulama** olarak tanımlayın. Bunu yapmazsanız kullanıcılar bağlanmaya çalıştığında "Bu uygulama yöneticiniz tarafından engellendi" uyarısı alır ve kurulum günü bir destek talebi yağmuruna döner.

### 2. Önce bir pilot hesap bağlayın

Tüm ekibi bir anda bağlamayın. Satış müdürünün ya da en düzenli çalışan temsilcinin hesabıyla başlayın. CRM'in ayarlar menüsünde "E-posta entegrasyonu" veya "Bağlı hesaplar" bölümünden Google'ı seçin, OAuth ekranında istenen izinleri okuyun ve onaylayın.

### 3. Geçmiş e-postaların ne kadarını içeri alacağınızı belirleyin

Çoğu CRM geçmişe dönük bir aralık sorar: 30 gün, 90 gün, 6 ay ya da tümü. **Benim önerim 90 gündür.** Daha uzun aralık, yıllar öncesinden kalmış kişi kayıtlarını ve kapanmış ilişkileri CRM'e taşır. Daha kısa aralık ise aktif fırsatların geçmişini kesebilir. Ortalama satış döngünüz 6 ayın üzerindeyse 180 güne çıkabilirsiniz.

### 4. Filtreleri pilot hesapta test edin

Politika belgesindeki dışlama kurallarını girin ve bir hafta bekleyin. Hafta sonunda şunlara bakın:

- Kaç yeni kişi kaydı oluştu ve bunların kaçı gerçekten potansiyel müşteri?
- Şirket içi yazışma sızıntısı var mı?
- Gelen yanıtlar doğru fırsata bağlanmış mı?

### 5. Ekibe yayın ve Gmail eklentisi

Pilot sorunsuzsa tüm satış ekibini bağlayın. Aynı gün Chrome eklentisini yükletin ve 30 dakikalık kısa bir eğitimle şu üç şeyi gösterin: e-postayı manuel olarak bir fırsata bağlamak, bir e-postayı özel işaretlemek ve şablon kullanmak.

## Outlook (Microsoft 365) senkronizasyonu nasıl kurulur?

Outlook tarafında süreç biraz daha fazla yönetici müdahalesi gerektirir, çünkü Microsoft 365 ortamları genellikle daha sıkı güvenlik politikalarıyla yönetilir.

### 1. Yönetici onayı (admin consent) verin

Microsoft Entra ID (eski adıyla Azure AD) üzerinde kullanıcıların üçüncü taraf uygulamalara kendi başlarına izin vermesi çoğu kurumda kapalıdır. BT yöneticisinin CRM uygulamasına **kuruluş genelinde onay** vermesi gerekir. Bu adımı kurulum gününden en az bir hafta önce BT ekibiyle planlayın. Büyük kurumlarda bu onay bir güvenlik değerlendirmesine tabi olabilir ve günler sürebilir.

### 2. Bağlantı türünü kontrol edin

Exchange Online kullanıyorsanız CRM'in Microsoft Graph tabanlı modern bağlantısını seçin. Bazı eski entegrasyonlar EWS veya IMAP ile çalışır. Microsoft bu eski yöntemleri ve temel kimlik doğrulamayı kademeli olarak kullanımdan kaldırdığı için yeni kurulumda bunlara güvenmeyin. Şirket içinde (on-premise) Exchange sunucusu çalıştırıyorsanız, CRM'inizin bunu desteklediğini satın almadan önce mutlaka yazılı olarak teyit edin. Bu, sonradan en çok sürpriz çıkaran noktalardan biridir.

### 3. Outlook eklentisini merkezi olarak dağıtın

Gmail'de eklentiyi kullanıcılar tek tek kurarken, Microsoft 365'te yönetici eklentiyi merkezi dağıtımla tüm satış ekibine tek seferde gönderebilir. Bu, eklentinin herkeste aynı sürümde olmasını sağlar. Masaüstü Outlook, web Outlook ve mobil uygulamada eklentinin görünürlüğünü ayrı ayrı test edin.

### 4. Paylaşılan posta kutularına dikkat

satis@, info@, teklif@ gibi paylaşılan kutular Outlook ortamlarında çok yaygındır. Bunların bireysel kullanıcı senkronizasyonu üzerinden bağlanması kayıtların sahipliğini karıştırır. Paylaşılan kutuları CRM'in **ekip gelen kutusu** veya **paylaşılan inbox** özelliğiyle ayrıca bağlayın. Gelen e-postaların hangi temsilciye atanacağını da bir kurala bağlayın. Bu noktada [satış ekibinde bölge ve hesap dağılımı](/blog/satis-ekibinde-bolge-ve-hesap-dagilimi-nasil-yapilir) kurallarınız netse atama otomasyonu da kolay kurulur.

## Ekipte hem Gmail hem Outlook kullanılıyorsa ne yapmalı?

Birleşmeler, farklı ülke ofisleri ya da bazı temsilcilerin müşteri tarafının sistemini kullanması gibi nedenlerle karma ortamlar sık görülür. Modern CRM'lerin çoğu her kullanıcının kendi sağlayıcısını bağlamasına izin verir, yani teknik olarak sorun yoktur. Dikkat etmeniz gereken üç nokta var:

1. **Dışlama kurallarını iki tarafta aynı tutun.** Bazı CRM'lerde filtreler kullanıcı bazında, bazılarında hesap bazında tanımlanır. Kullanıcı bazındaysa tüm kullanıcılarda aynı listeyi uyguladığınızı kontrol edin.
2. **Takvim davetlerindeki saat dilimini kontrol edin.** Google ve Microsoft takvimleri arasında giden davetlerde saat dilimi kayması, özellikle yaz saati uygulaması olan ülkelerdeki müşterilerle çalışırken sorun çıkarabilir.
3. **Tek bir alan adı listesi kullanın.** Şirketinizin birden fazla alan adı varsa (ör. eski marka ve yeni marka) hepsini "şirket içi" olarak tanımlayın. Aksi halde iki ofis arasındaki yazışmalar müşteri yazışması gibi görünür.

## Takvim senkronizasyonu neden ayrı bir dikkat ister?

Takvim senkronizasyonu, satış yöneticisi için e-postadan bile daha değerli bir veridir. Çünkü toplantı sayısı, pipeline'ın en güvenilir öncü göstergelerinden biridir. Ama yanlış kurulursa raporlarınızı kirletir.

Önerdiğim kurallar:

- **Yalnızca dış katılımcılı toplantılar kaydedilsin.** Haftalık ekip toplantısı, birebir görüşmeler ve öğle yemeği blokları CRM'e girmemeli.
- **Toplantı sonucu alanı zorunlu olsun.** Gerçekleşti, ertelendi, katılım olmadı gibi bir alan, toplantı verisini gerçekten kullanılabilir yapar.
- **Toplantı tipi ayrımı yapılsın.** Keşif görüşmesi, demo, teklif sunumu gibi tipler, ileride [CRM'de satış aşamaları](/blog/crmde-satis-asamalari-nasil-tanimlanir) ile eşleştirildiğinde huni analizini çok daha anlamlı kılar.

Somut bir örnek: Beş kişilik bir SDR ekibinde her SDR'ın haftada 8 keşif toplantısı hedefi olduğunu düşünelim. Takvim senkronizasyonu doğru kurulmamışsa yönetici bu sayıyı ancak temsilcilerin beyanından öğrenir. Doğru kurulduğunda haftalık 40 toplantı hedefinin ne kadarının gerçekleştiğini, ne kadarının katılımsız kaldığını panodan anlık görür.

## Kişi senkronizasyonunu açmalı mısınız?

Kısa cevap: **Çoğu ekip için hayır, en azından başlangıçta.**

Posta kutusu rehberi ile CRM arasında çift yönlü kişi eşitlemesi, kâğıt üzerinde cazip görünür ama pratikte üç soruna yol açar:

- Rehberdeki eski, yarım ve yanlış kayıtlar CRM'e akar.
- Aynı kişi farklı temsilcilerin rehberinden farklı yazımlarla gelir ve yinelenen kayıt üretir.
- CRM'de yapılan bir silme işlemi, temsilcinin telefonundaki rehberden de kişiyi silebilir.

Bunun yerine şu modeli öneriyorum: CRM'de kişi, yalnızca bir e-posta yazışması gerçekleştiğinde ve kişisel alan adı dışında bir adresten geldiğinde otomatik oluşsun. Rehber eşitlemesi kapalı kalsın. Zaten yinelenen kayıt sorunu yaşıyorsanız, senkronizasyonu açmadan önce [CRM veri temizliği ve yinelenen kayıtların ayıklanması](/blog/crm-veri-temizligi-yinelenen-kayitlar) adımlarını tamamlayın. Kirli bir veritabanına otomatik veri akıtmak sorunu katlar.

## Outbound ekiplerde senkronizasyon nasıl kurgulanmalı?

Outbound çalışan ekiplerde e-posta trafiği iki kaynaktan gelir: temsilcinin kendi posta kutusundan yazdığı bireysel e-postalar ve sekans araçlarından giden otomatik dizi e-postaları. Bu ikisinin CRM'de çakışmaması gerekir.

Pratik kurallar:

1. **Sekans aracının CRM entegrasyonu tek kaynak olsun.** Sekans e-postaları posta kutusu üzerinden gönderiliyorsa hem posta kutusu senkronizasyonu hem sekans aracının kendi entegrasyonu aynı e-postayı iki kez kaydedebilir. Hangisinin kayıt yapacağına karar verin, diğerinde ilgili filtreyi açın.
2. **Gönderim alan adını ayırın.** Soğuk e-postalar için ana alan adınızdan farklı bir gönderim alan adı kullanıyorsanız, bu alan adını da CRM'e "şirket içi" olarak tanımlayın ve o posta kutularını da bağlayın. Aksi halde gelen yanıtlar CRM'e hiç düşmez.
3. **Yanıt tespiti otomatik aşama değiştirsin.** Bir prospect yanıt verdiğinde sekans durmalı ve kayıt CRM'de bir sonraki aşamaya geçmeli. Bu akışın tasarımını [outbound satış sekansı kurulumu](/blog/outbound-satis-sekansi-nasil-kurulur) yazısında anlattım.

Prospect verisini ve sekansları aynı yerde yöneten araçlar, örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya), hem Gmail hem Outlook ile bağlanıp yaygın CRM'lerle eşitlenebiliyor. Burada da kural aynı: Kaydın tek bir sistem üzerinden CRM'e yazıldığından emin olun.

Outbound altyapısını içeride kurmak yerine dışarıdan destek almayı düşünüyorsanız, B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti veren SAAS Corner](https://saascorner.co) bu kurulumların operasyon tarafını da üstlenebiliyor.

## Kurulumdan sonraki ilk 30 günde neleri kontrol etmelisiniz?

Senkronizasyon "kur ve unut" bir iş değildir. İlk ay boyunca haftalık 20-30 dakikalık bir kontrol rutini öneriyorum.

**1. hafta: Bağlantı sağlığı**
- Tüm kullanıcıların bağlantısı aktif mi? Şifre değişikliği veya çok faktörlü doğrulama güncellemesi sonrası token'lar düşebilir.
- Her kullanıcı için en az bir giden ve bir gelen e-posta CRM'de görünüyor mu?

**2. hafta: Veri kalitesi**
- Bu hafta oluşan yeni kişi kayıtlarından rastgele 20 tanesini açın. Kaçı gerçek bir prospect veya müşteri?
- Şirket içi yazışma sızıntısı var mı?

**3. hafta: Eşleştirme doğruluğu**
- Aynı şirketle birden fazla açık fırsat varsa e-postalar doğru fırsata mı bağlanıyor? Bu, en sık rastlanan eşleştirme sorunudur. Gerekirse temsilcilerin manuel bağlama yapmasını kural haline getirin.

**4. hafta: Raporlama**
- Aktivite raporları temsilcilerin gerçek çalışmasını yansıtıyor mu? Bir temsilcinin günlük 60 e-posta gönderdiğini bildiğiniz halde CRM'de 15 görünüyorsa, bir yerde kopukluk vardır.

Bu dört haftanın sonunda aktivite verisini güvenle panolara taşıyabilirsiniz. Hangi metriklerin yönetici panosunda yer alması gerektiğini [CRM dashboard kurulumu rehberinde](/blog/crm-dashboard-nasil-kurulur) ayrıntılı anlattım.

## En sık yapılan hatalar nelerdir?

Yıllar içinde farklı ekiplerde gördüğüm hataları sıklık sırasına göre şöyle özetleyebilirim:

1. **Filtre koymadan tüm geçmişi içeri almak.** Sonuç: binlerce gereksiz kişi kaydı ve haftalarca temizlik.
2. **BT ekibini son ana bırakmak.** Özellikle Microsoft 365 ortamlarında yönetici onayı gelmeden kurulum yapılamaz.
3. **Senkronizasyonu aktivite girişinin yerine koymak.** E-posta otomatik düşer, ama telefon görüşmesinin notu, toplantıda konuşulan bütçe ya da karar vericinin adı otomatik düşmez. Temsilciler "artık CRM'e bir şey girmeme gerek yok" algısına kapılmamalı.
4. **Ayrılan çalışanların bağlantısını kapatmamak.** Bir temsilci şirketten ayrıldığında posta kutusu bağlantısı kesilmeli ama geçmiş kayıtlar silinmemeli, hesapları devralan kişiye aktarılmalı. Bu adımı işten çıkış kontrol listenize ekleyin.
5. **Mobil kullanımı test etmemek.** Sahada çalışan temsilciler e-postalarının önemli kısmını telefondan atar. Mobil uygulamadan gönderilen e-postaların CRM'e düştüğünü ayrıca doğrulayın.

## Maliyeti ne kadar?

E-posta ve takvim senkronizasyonu, piyasadaki yaygın CRM'lerin büyük kısmında temel paketlere dahildir. Ancak bazı özellikler genellikle üst paketlerde kalır:

- Paylaşılan ekip gelen kutusu
- E-posta açılma ve tıklama takibi
- Gelişmiş otomatik eşleştirme kuralları
- Yönetici düzeyinde merkezi senkronizasyon yönetimi

Doğrudan lisans maliyetinin yanında kurulum süresini de hesaba katın. Sekiz kişilik bir ekip için kabaca planlama: politika belgesi için yarım gün, BT onayı ve pilot için bir hafta, ekibe yayın ve eğitim için yarım gün, ilk ay kontrolleri için toplam 2-3 saat. Bu iç maliyetlerin toplam sahiplik maliyetine nasıl yansıdığını [CRM lisans maliyeti ve gerçek toplam fiyat hesaplama](/blog/crm-lisans-maliyeti-gercek-toplam-fiyat) yazısında ele aldım.

## Sık sorulan sorular

### Gmail ve Outlook senkronizasyonu için hangisi daha kolay?

Gmail tarafı genellikle daha hızlı kurulur, çünkü kullanıcılar çoğu durumda kendi hesaplarını yönetici müdahalesi olmadan bağlayabilir. Microsoft 365 tarafında ise kurumsal yönetici onayı çoğunlukla zorunludur. Bu nedenle Outlook kurulumlarını BT ekibiyle birlikte ve en az bir hafta önceden planlamak gerekir.

### Senkronizasyon açıldığında özel e-postalarım da CRM'e düşer mi?

Filtre ayarlanmazsa evet, eşleşen adreslerle yapılan tüm yazışmalar düşebilir. Kişisel alan adlarını, şirket içi yazışmaları ve belirli adresleri dışlama listesine eklemek bu riski büyük ölçüde ortadan kaldırır. Ayrıca çoğu CRM tek tek e-postaları özel olarak işaretleme imkânı sunar.

### Geçmiş e-postaların ne kadarını CRM'e aktarmalıyım?

Çoğu B2B satış ekibi için 90 günlük geçmiş dengeli bir başlangıçtır. Satış döngünüz altı ayı aşıyorsa 180 güne çıkabilirsiniz. Tüm geçmişi aktarmak ise genellikle eski ve kullanılmayan kişi kayıtlarıyla veritabanını şişirir.

### Senkronizasyon telefon görüşmelerini de kaydeder mi?

Hayır, e-posta ve takvim senkronizasyonu yalnızca e-postaları ve takvim etkinliklerini kapsar. Telefon görüşmeleri için CRM'in arama entegrasyonu veya ayrı bir VoIP aracı gerekir. Görüşme notlarının ve kararların CRM'e manuel girilmesi her durumda ayrı bir alışkanlık olarak sürdürülmelidir.

## Sonuç

CRM ile Gmail ve Outlook senkronizasyonu teknik olarak birkaç tıklamalık bir iş gibi görünse de başarısı tamamen öncesindeki kararlara bağlıdır. Hangi posta kutularının bağlanacağını, hangi e-postaların dışarıda kalacağını, kişi kayıtlarının nasıl oluşacağını ve KVKK tarafının nasıl yönetileceğini önceden netleştirirseniz, kurulum hem hızlı hem de temiz olur. Pilot hesapla başlamak, ilk ay haftalık kontrol yapmak ve senkronizasyonu manuel kayıt disiplininin yerine değil yanına koymak, CRM'inizin gerçekten güvenilir bir satış hafızasına dönüşmesini sağlar.

Satış ekibiniz için CRM kurulumunu, e-posta senkronizasyonunu ya da satış operasyonlarının bütününü birlikte ele almak isterseniz [Berkay Yalçın](/tr) sayfası üzerinden benimle iletişime geçebilirsiniz.
