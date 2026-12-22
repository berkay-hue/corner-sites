---
title: "Satış Tahmininde Sapma: KOBİ Vaka Çalışması"
description: "Satış tahmini neden gerçeklerden sapıyor? Bir B2B KOBİ'nin forecast doğruluğunu nasıl ölçtüğünü ve nasıl iyileştirdiğini adım adım anlatıyoruz."
date: "2026-12-23"
category: "Vaka Çalışması"
image: "https://images.pexels.com/photos/7691724/pexels-photo-7691724.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Satış Tahmininde Sapma: KOBİ Vaka Çalışması"
alt: "sales-forecast-variance-sme-case-study"
---

Satış tahminindeki sapma çoğu KOBİ'de kötü bir formülden değil, **kirli pipeline verisinden, belirsiz aşama tanımlarından ve satışçının doğal iyimserliğinden** kaynaklanır. Sapmayı kalıcı olarak azaltmanın yolu üç adımdan geçer. Önce her pipeline aşamasına ölçülebilir çıkış kriterleri tanımlanır. Ardından tahmin, satışçının hissi yerine tarihsel dönüşüm oranlarına dayandırılır. Son olarak haftalık bir tahmin ritmi kurulur ve bu ritim otomasyonla beslenir. Bu vaka çalışmasında, çeyrek sonu tahminleri gerçekleşen satıştan sürekli büyük oranda sapan bir B2B KOBİ'nin bu sorunu nasıl teşhis ettiğini ve adım adım nasıl çözdüğünü anlatıyoruz.

Müşteri gizliliği gereği şirketin adını ve sektörünün ayrıntılarını paylaşmıyoruz. Metindeki rakamlar, süreci somutlaştırmak için kullanılan **temsili örneklerdir**; kendi şirketinizde benzer hesapları kendi verinizle yapmanız gerekir. Anlattığımız yöntemler ise sahada defalarca uyguladığımız, tekrarlanabilir adımlardır.

## Satış tahmininde sapma nedir ve neden bu kadar önemlidir?

Satış tahmini sapması, belirli bir dönem için öngörülen satış tutarı ile gerçekleşen tutar arasındaki farktır. Basit bir formülle ifade edilir:

**Sapma (%) = (Gerçekleşen − Tahmin) / Tahmin × 100**

Örneğin çeyrek başında 4 milyon TL satış tahmin edip çeyreği 2,8 milyon TL ile kapatırsanız sapmanız −%30 olur. Tek bir çeyrekte bu kadar sapma talihsizlik olabilir. Her çeyrek aynı yönde sapıyorsanız sorun sistematiktir. Buna **tahmin yanlılığı (bias)** denir.

KOBİ'ler için bu sapma büyük kurumlara göre çok daha pahalıdır. Bunun birkaç nedeni var:

- **Nakit akışı planlaması** doğrudan satış tahminine bağlıdır. İyimser tahminle yapılan stok alımı veya işe alım, gerçekleşmeyen gelir karşısında ciddi bir likidite baskısı yaratır.
- **Üretim ve tedarik planlaması** yanlış tahminle bozulur. Ya fazla stok birikir ya da talep geldiğinde teslim edilemez.
- **Yatırımcı ve banka ilişkilerinde** güven sarsılır. Sürekli tutturulamayan hedefler kredi görüşmelerinde ve yatırım turlarında elinizi zayıflatır.
- **Satış ekibinin motivasyonu** düşer. Gerçekçi olmayan hedefler ya umursamazlık ya da bir sonraki çeyrekte daha da şişirilmiş tahminler üretir.

## Vaka: Başlangıç durumu neydi?

Vakanın kahramanı, kurumsal müşterilere proje bazlı teknik çözüm ve yıllık bakım sözleşmesi satan bir B2B KOBİ'ydi. Şirkette 7 satış temsilcisi, 1 satış müdürü ve 1 genel müdür vardı. Satış döngüsü fırsatın büyüklüğüne göre 6 ile 16 hafta arasında değişiyordu.

Şirket CRM'e iki yıl önce geçmişti. Ancak CRM'in kullanımı tutarsızdı ve tahmin süreci şöyle işliyordu:

1. Çeyrek başında satış müdürü her temsilciden "bu çeyrek ne kapatırsın?" sorusuna bir rakam istiyordu.
2. Temsilciler kendi Excel notlarına ve hafızalarına göre bir rakam veriyordu.
3. Müdür bu rakamları toplayıp "biraz pay bırakarak" genel müdüre iletiyordu.
4. CRM'deki pipeline tutarı ise bu rakamdan bağımsız, çoğu zaman 3-4 katı büyüklükte duruyordu.

Temsili rakamlarla tablo şöyleydi: Son dört çeyrekte tahminler gerçekleşenin sürekli üzerindeydi ve sapma −%25 ile −%40 arasında gidip geliyordu. Yani şirket her çeyrek kendine söylediği rakamın ortalama üçte biri kadarını kaçırıyordu. Genel müdürün ifadesiyle: "Pipeline'a bakınca zengin görünüyoruz, kasaya bakınca değiliz."

Bu tablo, [satış ekibinin CRM'i gerçek anlamda kullanmadığı KOBİ'lerde](/blog/satis-ekibi-crm-kullanmiyor-kobi-vaka) çok sık karşılaştığımız bir örüntü. Veri CRM'de duruyor ama karar CRM dışında veriliyor.

## Sapmanın kökeninde ne vardı?

İlk iki haftayı teşhise ayırdık. Son 12 ayda kapanan ve kaybedilen tüm fırsatları CRM'den dışa aktardık. Her fırsatın aşama geçmişini, kapanış tarihi değişikliklerini ve aktivite kayıtlarını inceledik. Dört temel sorun ortaya çıktı.

### Aşama tanımları kişiden kişiye değişiyordu

Pipeline'da "İlk Görüşme", "İhtiyaç Analizi", "Teklif", "Pazarlık" ve "Kapanış" aşamaları vardı. Ancak bir fırsatın hangi koşulda bir aşamadan diğerine geçeceği yazılı değildi. Bir temsilci ilk telefonda fiyat sorulduğunda fırsatı "Teklif" aşamasına alıyordu. Bir başkası ise resmi teklif gönderilmeden bu aşamaya geçmiyordu. Sonuçta aynı aşamadaki iki fırsatın gerçek olgunluğu birbirinden çok farklıydı.

### Kapanış tarihleri sürekli ileri itiliyordu

Kaybedilen fırsatların büyük bölümünde beklenen kapanış tarihi en az üç kez ertelenmişti. Bir fırsat "bu ay kapanacak" diye tahmine giriyor, ay sonunda bir sonraki aya kaydırılıyordu. Bu da her ay tahmine aynı fırsatların yeniden eklenmesine neden oluyordu. Bu durumu **"zombi fırsat"** olarak adlandırdık. Ölü ama pipeline'da yaşıyormuş gibi görünen fırsatlardı bunlar.

### Olasılık ağırlıkları gerçeklikten kopuktu

CRM'in varsayılan ağırlıkları kullanılıyordu: Teklif aşamasında %60, Pazarlık aşamasında %80 gibi. Oysa şirketin kendi tarihsel verisine baktığımızda "Teklif" aşamasına ulaşan fırsatların ancak yaklaşık her dört-beş tanesinden biri kazanılıyordu. Varsayılan ağırlık, gerçek dönüşüm oranının neredeyse üç katıydı. Ağırlıklı pipeline bu yüzden sistematik olarak şişkindi.

### Aktivite verisi eksikti

Fırsatların önemli bir kısmında son 30 günde hiçbir aktivite (arama, e-posta, toplantı) kaydı yoktu. Temsilciler müşteriyle konuşuyordu ama bunu CRM'e girmiyordu. Hangi fırsatın gerçekten canlı olduğunu anlamanın yolu kalmamıştı. Bu noktada [satış aramalarının CRM'e otomatik kaydı](/blog/satis-aramalari-crm-kaydi-kobi-vaka) gibi çözümlerin neden kritik olduğu bir kez daha ortaya çıktı.

## Tahmin sapması nasıl ölçülür ve izlenir?

Çözüme geçmeden önce neyi ölçeceğimizi netleştirdik. KOBİ'ler için üç metrik yeterli:

- **Dönemsel sapma (%)**: Yukarıdaki formül. Her ay ve çeyrek sonunda hesaplanır.
- **Yanlılık (bias)**: Sapmaların yönü. Son 4-6 dönemde sapmalar hep aynı yöndeyse (örneğin hep negatif) sistematik bir iyimserlik vardır.
- **Ortalama mutlak sapma yüzdesi (MAPE)**: Yönü dikkate almadan sapmaların ortalama büyüklüğü. Tahminin genel isabetini gösterir.

Bir de temsilci bazında **"commit isabeti"** ölçtük. Her temsilcinin "kesin kapanır" dediği fırsatların gerçekte yüzde kaçının kapandığına baktık. Bu metrik kimseyi suçlamak için değil, koçluk ihtiyacını görmek için kullanıldı. Bazı temsilciler sürekli iyimserdi, bir temsilci ise tam tersine aşırı temkinliydi ve fırsatlarını hep düşük gösteriyordu. İkisi de tahmini bozuyordu.

## Çözüm: Sapmayı azaltan 7 adımlı yol haritası

Teşhisin ardından 12 haftalık bir dönüşüm planı uyguladık. Adımları, kendi şirketinizde uygulayabileceğiniz şekilde sıralıyoruz.

### 1. Aşama çıkış kriterlerini yazılı hale getirin

Her pipeline aşaması için "bu aşamadan bir sonrakine geçmek için şunlar doğrulanmış olmalı" listesi hazırladık. Örnek:

- **İhtiyaç Analizi → Teklif**: Karar verici belirlendi ve en az bir kez görüşüldü. Bütçe aralığı konuşuldu. Müşterinin çözmek istediği sorun yazılı olarak CRM'e girildi.
- **Teklif → Pazarlık**: Resmi teklif gönderildi. Müşteri teklife yazılı ya da toplantıda geri bildirim verdi. Satın alma süreci (onay adımları, satın alma birimi) öğrenildi.
- **Pazarlık → Kapanış**: Ticari şartlar üzerinde prensipte uzlaşıldı. Sözleşme taslağı müşteride. İmza tarihi müşteri tarafından teyit edildi.

Bu kriterleri CRM'de zorunlu alanlara dönüştürdük. Örneğin "Karar verici" alanı boşsa fırsat "Teklif" aşamasına taşınamıyordu. HubSpot ve Pipedrive'da bu tür aşama bazlı zorunlu alanlar birkaç saatlik yapılandırmayla kurulabiliyor.

### 2. Ağırlıkları kendi tarihsel verinizden hesaplayın

Varsayılan yüzdeleri tamamen kaldırdık. Son 12 ayın verisiyle her aşamadan nihai kazanıma olan gerçek dönüşüm oranını hesapladık. Hesaplama mantığı basit:

**Aşama ağırlığı = O aşamaya ulaşıp kazanılan fırsat sayısı / O aşamaya ulaşan toplam fırsat sayısı**

Temsili sonuç şöyle oldu: İlk Görüşme %8, İhtiyaç Analizi %15, Teklif %22, Pazarlık %55. Bu oranlar varsayılanların çok altındaydı. Ağırlıklı pipeline tutarı da ilk gün neredeyse yarı yarıya küçüldü. Bu yönetim için can sıkıcı bir andı. Ama artık gerçek bir rakama bakıyorlardı.

Önemli not: Bu ağırlıkları her çeyrek yeniden hesaplamak gerekiyor. Satış süreci, ürün ve pazar değiştikçe dönüşüm oranları da değişir.

### 3. Tahmin kategorilerini ayırın: Commit, Best Case, Pipeline

Sadece ağırlıklı pipeline'a güvenmek yerine, temsilcilerin fırsatlarını üç kategoriye ayırmasını istedik:

- **Commit (Kesin)**: Temsilcinin dönem içinde kapanacağına kişisel olarak söz verdiği fırsatlar. Pazarlık aşamasında olmalı ve imza tarihi müşteri tarafından teyit edilmiş olmalı.
- **Best Case (İyi Senaryo)**: Her şey yolunda giderse dönem içinde kapanabilecek fırsatlar.
- **Pipeline**: Dönem içinde kapanması düşük ihtimalli ama canlı fırsatlar.

Yönetime iki rakam raporlandı. Biri commit toplamı, diğeri tarihsel ağırlıklarla hesaplanan ağırlıklı pipeline. İki rakam arasındaki fark büyükse bu bir uyarı işaretiydi ve haftalık toplantıda konuşuluyordu.

### 4. Kapanış tarihi disiplini getirin

Zombi fırsatlarla mücadele için üç kural koyduk:

1. Bir fırsatın kapanış tarihi **en fazla iki kez** ertelenebilir. Üçüncü ertelemede satış müdürüyle fırsat gözden geçirilir ve ya yeniden kalifiye edilir ya da kaybedildi olarak kapatılır.
2. Kapanış tarihi, temsilcinin tahminine göre değil, **müşterinin satın alma sürecine** göre belirlenir. "Satın alma komitesi ayın 20'sinde toplanıyor" gibi somut bir dayanağı olmalıdır.
3. Kapanış tarihi geçmiş fırsatlar her pazartesi otomatik olarak listelenir ve temsilciye bildirilir.

### 5. Veri hijyenini otomasyona bırakın

İnsan disiplini önemli ama tek başına sürdürülebilir değil. Bu yüzden n8n ile birkaç basit otomasyon kurduk:

- **Durgun fırsat uyarısı**: 14 gün boyunca aktivite kaydı olmayan her fırsat için temsilciye ve müdüre Slack/e-posta bildirimi.
- **Geçmiş kapanış tarihi raporu**: Her pazartesi sabahı, kapanış tarihi geçmiş ama hâlâ açık olan fırsatların listesi.
- **Erteleme sayacı**: Kapanış tarihi her değiştiğinde özel bir alana +1 yazan ve üçüncü değişiklikte müdüre bildirim gönderen akış.
- **ERP senkronizasyonu**: Kazanıldı olarak işaretlenen fırsatlarla muhasebe sistemindeki faturaların eşleştirilmesi. Böylece "kazanıldı ama faturalanmadı" durumları görünür oldu.

Son madde özellikle önemliydi, çünkü CRM'de kazanılan tutar ile gerçekte faturalanan tutar arasında kayda değer fark vardı. Şirket ERP olarak Logo kullanıyordu. [Logo ve Mikro ile CRM entegrasyonu](/blog/logo-mikro-crm-entegrasyonu-kobi-vaka) konusunda daha önce paylaştığımız yaklaşımın bir benzerini burada da uyguladık.

### 6. Haftalık tahmin ritmi kurun

Her pazartesi 45 dakikalık bir tahmin toplantısı başlattık. Toplantı akışı sabitti:

1. **İlk 10 dakika**: Commit listesindeki fırsatların durumu. "Bu hafta ne değişti?" sorusu sorulur.
2. **Sonraki 15 dakika**: Riskli fırsatlar. Durgun, ertelenmiş veya aşama kriterlerini karşılamayan fırsatlar konuşulur.
3. **Sonraki 15 dakika**: Best case'ten commit'e taşınabilecek fırsatlar ve bunun için gereken aksiyonlar belirlenir.
4. **Son 5 dakika**: Güncellenmiş tahmin rakamı kayda geçirilir.

Kural basitti: Toplantıda CRM ekranı açık olacak ve CRM'de olmayan bir bilgi tahmine giremeyecek. Bu tek kural, temsilcilerin CRM'i güncel tutma motivasyonunu belirgin biçimde artırdı.

### 7. Yapay zeka ile risk sinyallerini yakalayın

Son adımda, temel disiplin oturduktan sonra yapay zekayı devreye aldık. Sırası önemliydi. Kirli veriye yapay zeka eklemek, kirli tahmini daha hızlı üretmekten başka bir işe yaramaz.

Kurduğumuz yapı şöyleydi: n8n akışı her hafta açık fırsatların aktivite geçmişini, e-posta yanıt sürelerini, aşamada geçirilen gün sayısını ve kapanış tarihi değişikliklerini topluyordu. Bu veriyi bir dil modeline gönderip her fırsat için kısa bir risk değerlendirmesi üretiyordu. Örneğin: "Bu fırsat Teklif aşamasında ortalamanın iki katı süredir bekliyor. Son iki e-postaya müşteriden yanıt gelmemiş. Karar verici görüşmesi kaydı yok. Risk yüksek."

Bu değerlendirme otomatik bir karar değil, haftalık toplantıya giren bir **tartışma girdisiydi**. Benzer bir yaklaşımı [yapay zeka destekli CRM ile pipeline optimizasyonu](/blog/yapay-zeka-destekli-crm-ile-satis-pipeline-optimizasyonu-basarili-bir-vaka-calismasi) vakamızda daha ayrıntılı anlatmıştık.

## İki çeyrek sonra ne değişti?

Dönüşüm planının ardından iki çeyrek boyunca sonuçları izledik. Temsili rakamlarla özetlersek:

- **Tahmin sapması** −%25 ile −%40 aralığından ±%10 bandına geriledi. İkinci çeyrekte sapma ilk kez pozitif yöne geçti, yani şirket tahmininin hafif üzerinde kapattı.
- **Yanlılık** ortadan kalktı. Sapmalar artık hep aynı yönde değildi, bu da sistematik iyimserliğin kırıldığını gösteriyordu.
- **Pipeline'daki zombi fırsatlar** temizlendi. İlk temizlikte açık fırsatların yaklaşık üçte biri "kaybedildi" olarak kapatıldı. Pipeline küçüldü ama güvenilir hale geldi.
- **Ortalama satış döngüsü** kısaldı. Bunun nedeni kapanış tarihi disiplini ve durgun fırsatlara erken müdahaleydi. Bu konuyu [B2B satış döngüsünü kısaltma](/blog/b2b-satis-dongusunu-kisaltma-vaka-calismasi) üzerine yazdığımız vakada ayrıca ele almıştık.
- **Nakit akışı planlaması** satış tahminine yeniden bağlandı. Finans ekibi ilk kez satış tahminini doğrudan bütçe modeline girdi olarak kullanmaya başladı.

En önemli kazanım rakamlardan çok kültürdeydi. Genel müdür artık "bu çeyrek ne kapatacağız?" sorusunun cevabını her pazartesi CRM ekranından görebiliyordu. Satış müdürü ise "pay bırakma" alışkanlığını tamamen bıraktı.

## Bu dönüşüm ne kadar sürer ve maliyeti nedir?

Benzer büyüklükte bir KOBİ için tipik zaman çizelgesi şöyle:

- **Hafta 1-2**: Veri dışa aktarımı, teşhis ve tarihsel dönüşüm oranlarının hesaplanması.
- **Hafta 3-4**: Aşama çıkış kriterlerinin yazılması, CRM yapılandırması ve zorunlu alanlar.
- **Hafta 5-6**: Pipeline temizliği, zombi fırsatların kapatılması ve temsilci eğitimi.
- **Hafta 7-8**: n8n otomasyonlarının kurulması ve ERP entegrasyonu.
- **Hafta 9-12**: Haftalık tahmin ritminin oturması ve yapay zeka risk değerlendirmesinin devreye alınması.

Maliyet üç kalemden oluşur. Birincisi CRM lisansıdır. Çoğu şirket zaten bir CRM kullanıyor, ancak aşama bazlı zorunlu alanlar ve tahmin raporları için bir üst pakete geçmek gerekebilir. İkincisi otomasyon altyapısıdır. n8n kendi sunucunuzda barındırıldığında düşük maliyetlidir. Üçüncüsü danışmanlık ve kurulum emeğidir. En büyük maliyet ise aslında görünmeyen kalemdir: satış ekibinin ilk birkaç haftada alışkanlık değiştirmek için harcadığı zaman ve gösterdiği direnç.

Karşılaştırma için şunu düşünün: Sürekli %30 sapan bir tahminle yapılan tek bir yanlış stok alımı ya da erken bir işe alım, bu dönüşümün toplam maliyetini kolayca aşabilir.

## Hangi hatalardan kaçınmak gerekir?

Bu ve benzeri projelerde en sık gördüğümüz hatalar:

- **Önce araç, sonra süreç**: Yeni bir tahmin yazılımı ya da yapay zeka aracı almak, aşama tanımları belirsizse hiçbir şeyi çözmez.
- **Varsayılan ağırlıklara güvenmek**: CRM'in hazır olasılık yüzdeleri sizin satış sürecinizi yansıtmaz.
- **Temizlikten kaçınmak**: Zombi fırsatları kapatmak pipeline'ı küçültür ve yönetimi tedirgin eder. Ama bu adım atlanırsa tahmin asla düzelmez.
- **Tahmini cezalandırma aracına çevirmek**: Gerçekçi tahmin veren temsilci, hedefin altında kaldığı için cezalandırılırsa ekip yeniden rakam şişirmeye ya da tersine aşırı temkinli davranmaya başlar.
- **Pipeline'ın girişini ihmal etmek**: Tahmin, pipeline'a giren fırsatların kalitesi kadar iyidir. Kalifiye olmayan lead'lerle dolu bir pipeline, en iyi tahmin disiplinini bile zorlar. Bu noktada veri odaklı lead generation ve pipeline yönetimi için [Sales Corner'ın B2B satış yaklaşımı](https://salescorner.co) iyi bir başlangıç noktası olabilir.

## Sık sorulan sorular

### Satış tahmininde kabul edilebilir sapma oranı nedir?

Tek bir oran yok. Satış döngüsünün uzunluğuna, fırsat büyüklüğüne ve pazarın öngörülebilirliğine göre değişir. Pratikte birçok B2B KOBİ için çeyreklik bazda ±%10 bandı iyi bir hedeftir. Ancak sapmanın büyüklüğünden çok, sürekli aynı yönde olup olmadığına bakmak gerekir.

### Satış tahmini için ayrı bir yazılım gerekir mi?

KOBİ ölçeğinde çoğu zaman gerekmez. HubSpot, Pipedrive veya Zoho gibi CRM'ler aşama bazlı ağırlıklar, tahmin kategorileri ve raporlama sunar. Asıl ihtiyaç yazılım değil, tutarlı aşama tanımları ve güncel veridir.

### Yapay zeka satış tahminini tek başına düzeltebilir mi?

Hayır. Yapay zeka, temiz ve tutarlı veri üzerinde risk sinyallerini yakalamakta çok yararlıdır. Ancak aşama tanımları belirsizse ve aktivite kayıtları eksikse yapay zeka da hatalı sonuç üretir. Önce süreç ve veri disiplini, sonra yapay zeka gelmelidir.

### Tahmin ağırlıkları ne sıklıkla güncellenmelidir?

Çeyrekte bir güncellemek iyi bir başlangıçtır. Yeni bir ürün, fiyat değişikliği ya da yeni bir müşteri segmenti gibi önemli bir değişiklik olduğunda daha erken gözden geçirmek gerekir. Güncellemede en az son 6-12 ayın kapanan fırsat verisi kullanılmalıdır.

## Sonuç

Satış tahminindeki sapma çoğu zaman bir matematik sorunu değil, bir **süreç ve veri sorunudur**. Bu vakada şirketin sürekli iyimser tahminlerinin arkasında belirsiz aşama tanımları, sürekli ertelenen kapanış tarihleri, gerçeklikten kopuk olasılık ağırlıkları ve eksik aktivite kayıtları vardı. Çözüm de karmaşık bir model değildi. Yazılı aşama kriterleri, tarihsel veriye dayalı ağırlıklar, commit ve best case ayrımı, kapanış tarihi disiplini, n8n ile otomatik veri hijyeni ve haftalık tahmin ritmi bir araya geldi. Yapay zeka ise ancak bu temel oturduktan sonra gerçek değer üretti.

Kendi şirketinizde de çeyrek sonu rakamları her seferinde tahminden uzak kalıyorsa, işe son 12 ayın pipeline verisini incelemekle başlayabilirsiniz. Pipeline'ınızı birlikte teşhis etmek ve size özel bir tahmin disiplini kurmak isterseniz [Corner Group ekibiyle iletişime geçin](/iletisim). İlk görüşmede mevcut verinizden hangi sapma kaynaklarının öne çıktığını birlikte konuşalım.
