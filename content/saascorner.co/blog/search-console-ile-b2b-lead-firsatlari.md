---
title: "Search Console ile B2B Lead Fırsatlarını Bulma Rehberi"
description: "Google Search Console ile B2B SaaS sitenizde lead getiren arama sorgularını, sayfaları ve fırsat boşluklarını nasıl bulacağınızı adım adım öğrenin."
date: "2026-12-08"
category: "Pazarlama"
image: "https://images.pexels.com/photos/15096572/pexels-photo-15096572.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Search Console ile B2B Lead Fırsatlarını Bulma Rehberi"
alt: "search-console-b2b-lead-opportunities"
---

Google Search Console, B2B lead fırsatlarını bulmak için kullanılabilecek en ucuz ve en çok ihmal edilen veri kaynaklarından biridir. Sitenizin hangi arama sorgularında göründüğünü, bu sorgularda kaçıncı sırada çıktığınızı ve ne kadar tıklama aldığınızı gösterir. Bu sayede satın alma niyeti taşıyan ama henüz yeterince trafik getirmeyen sorguları tespit edebilir, onları lead üreten sayfalara dönüştürebilirsiniz. Kısacası Search Console, potansiyel müşterilerinizin sizi hangi kelimelerle aradığını ve bu aramaların neresinde kaybettiğinizi gösteren ücretsiz bir talep haritasıdır.

Çoğu B2B SaaS ekibi Search Console'u yalnızca teknik SEO hatalarını kontrol etmek için açar. Oysa "Performans" raporunda, satış ekibinin her gün peşinden koştuğu sorunun cevabı saklıdır: Hangi şirketler, hangi problemle, hangi aşamada bizi arıyor? Bu rehberde Search Console verisini adım adım nasıl analiz edeceğinizi, satın alma niyetine göre sorguları nasıl sınıflandıracağınızı, hangi fırsatlara öncelik vereceğinizi ve bu içgörüleri outbound satışla nasıl birleştireceğinizi somut örneklerle anlatıyoruz.

## Search Console B2B lead bulmada gerçekte ne işe yarar?

Önce beklentiyi doğru kuralım. Search Console size **kimin** aradığını söylemez; şirket adı, kişi bilgisi ya da IP verisi sunmaz. Size **neyin** arandığını, hangi sayfanızın bu aramalarda göründüğünü ve sonuçta ne olduğunu söyler. B2B lead generation açısından bu bilgi üç şekilde değer üretir:

- **Talep keşfi:** Hedef kitlenizin kullandığı gerçek dili öğrenirsiniz. Ürün ekibinin "iş akışı otomasyonu" dediği şeye müşteriler "onay süreci yazılımı" diyor olabilir.
- **Kayıp fırsat tespiti:** Yüksek gösterim alan ama tıklanmayan, ya da 2. sayfada kalan niyetli sorgular, en hızlı kazanılabilecek lead kaynaklarıdır.
- **Segment sinyali:** "Lojistik firmaları için", "inşaat şirketleri için" gibi sektör içeren sorgular, hangi dikeylerde organik talep olduğunu gösterir ve outbound hedeflemenize yön verir.

Search Console'un sınırlarını da bilmek gerekir. Gizlilik nedeniyle çok düşük hacimli sorguların bir kısmı raporda gösterilmez; bu yüzden sorgu tablosunun toplamı, genel tıklama sayısını tutmayabilir. Arayüzde dışa aktarma 1.000 satırla sınırlıdır. Veri geriye dönük 16 aya kadar saklanır. Daha büyük analizler için Looker Studio bağlantısı, API ya da BigQuery'ye toplu veri aktarımı kullanılabilir.

## Başlamadan önce neyi hazırlamalısınız?

Analize geçmeden önce birkaç temel adımı tamamlamak, sonradan yanlış karar vermenizi engeller.

1. **Alan adı mülkü (Domain property) kurun.** URL öneki yerine DNS doğrulamalı alan adı mülkü, www, www olmayan, http ve https sürümlerinin tamamını tek yerde toplar. Blog alt alan adınız varsa (blog.siteniz.com gibi) o da dahil olur.
2. **Sayfa tiplerinizi belirleyin.** Ürün sayfaları, özellik sayfaları, sektör çözüm sayfaları, karşılaştırma sayfaları, fiyat sayfası ve blog yazıları gibi. URL yapınız buna uygunsa (/cozumler/, /blog/, /karsilastirma/) filtreleme çok kolaylaşır.
3. **Dönüşüm verisini hazır tutun.** Search Console tıklamayı gösterir, lead'i göstermez. GA4'te form gönderimi, demo talebi ve deneme hesabı açılışı gibi olayların doğru tanımlandığından emin olun.
4. **Marka adınızın tüm yazılış biçimlerini listeleyin.** Türkçe karakterli ve karaktersiz hâlleri, yaygın yazım hataları ve ürün adlarınız. Marka sorgularını ayırmadan yapılan analiz yanıltıcı olur.

Eğer sitenizde SEO temeli henüz oturmamışsa, önce [Türkiye'de B2B SaaS SEO'ya adım adım başlangıç rehberimize](/blog/b2b-saas-seo-rehberi-turkiye-adim-adim) göz atmanızı öneririz; bu yazı, temel kurulumun üzerine inşa edilen bir analiz yöntemi anlatıyor.

## Hangi arama sorguları gerçekten lead fırsatı taşır?

Her sorgu eşit değildir. "CRM nedir" diye arayan bir üniversite öğrencisi ile "50 kişilik satış ekibi için CRM fiyatları" diye arayan bir satış müdürü aynı gösterim sayısına katkı yapar ama aynı değeri taşımaz. Sorguları satın alma niyetine göre katmanlara ayırmak, analizin temelidir.

### Niyet katmanları

- **Problem farkındalığı:** "satış ekibi performansı nasıl ölçülür", "teklif süreci neden uzar". Erken aşamadır; doğrudan demo talebi beklenmez ama lead magnet ile e-posta toplanabilir.
- **Çözüm araştırması:** "satış takip yazılımı", "saha ekibi yönetim programı". Kategori aranıyor demektir; değerli bir orta aşamadır.
- **Karşılaştırma ve alternatif:** "X alternatifi", "X vs Y", "en iyi ... yazılımları". Satın alma kararına çok yakındır.
- **Fiyat ve ticari detay:** "fiyat", "ücret", "lisans", "deneme sürümü", "demo". En yüksek niyetli katmandır.
- **Entegrasyon ve uyumluluk:** "Logo entegrasyonu", "e-fatura uyumlu", "KVKK uyumlu". Genelde ciddi değerlendirme aşamasındaki teknik karar vericileri gösterir.
- **Marka:** Şirket ya da ürün adınızı içeren sorgular. Mevcut talebi gösterir ama "yeni fırsat" değildir; ayrı izlenmelidir.

### Regex ile sorguları hızlıca ayırmak

Performans raporunda "Sorgu" filtresinde "Özel (normal ifade)" seçeneği vardır. Birkaç örnek kalıp:

- Fiyat niyeti: `fiyat|ücret|ucret|maliyet|lisans|paket`
- Karşılaştırma niyeti: `alternatif|vs|karşılaştırma|karsilastirma|en iyi|rakip`
- Sektör sinyali: `için|icin` (örneğin "üretim firmaları için ERP")
- Entegrasyon niyeti: `entegrasyon|api|uyumlu|bağlantı`
- Marka hariç tutma: "Eşleşmeyen normal ifade" seçeneğiyle marka adınızın varyasyonları

Bu filtreleri tek tek uygulayıp her katmanın gösterim, tıklama, TO (tıklama oranı) ve ortalama konum değerlerini bir tabloya yazdığınızda, organik talebinizin röntgenini çekmiş olursunuz.

## Search Console'da lead fırsatı adım adım nasıl bulunur?

Aşağıdaki süreç, ayda bir yapılacak kapsamlı bir analiz için tasarlandı. İlk seferde birkaç saat sürebilir; ikinci seferden itibaren bir saatin altına iner.

### 1. Doğru tarih aralığını seçin

Son 3 ayı seçin ve bir önceki dönemle karşılaştırın. B2B'de haftalık dalgalanma yüksektir; tatil dönemleri ve çeyrek sonları veriyi bozar. 28 günlük veri hızlı kontrol için uygundur ama karar vermek için kısadır.

### 2. Sorgu ve sayfa verisini dışa aktarın

Performans raporunda "Sorgular" ve "Sayfalar" sekmelerini ayrı ayrı dışa aktarın. Daha detaylı analiz için sorgu-sayfa eşleşmesine ihtiyacınız olacak; bunu arayüzde bir sayfaya filtre uygulayıp o sayfanın sorgularını görerek ya da Looker Studio'da iki boyutu birlikte çekerek elde edebilirsiniz.

### 3. Her sorguyu bir niyet katmanına atayın

Elektronik tabloya "Niyet" sütunu ekleyin. Regex kalıplarıyla otomatik etiketleyin, kalanları elle gözden geçirin. 1.000 satırlık bir listenin genellikle küçük bir kısmı yüksek niyetlidir; asıl iş bu kısmı ayıklamaktır.

### 4. "Vurulabilir mesafe" sorgularını bulun

Ortalama konumu **8 ile 20 arasında** olan ve niyeti "çözüm", "karşılaştırma" ya da "fiyat" olan sorguları filtreleyin. Bu sorgularda Google sizi zaten alakalı görüyor ama ilk sayfanın üst sıralarına taşımıyor. Mevcut sayfayı güçlendirmek, sıfırdan yeni bir kelimede sıralama almaktan çok daha hızlıdır.

### 5. Yüksek gösterim, düşük TO sorgularını işaretleyin

İlk 5 sırada olduğunuz hâlde tıklama oranı beklentinin belirgin şekilde altında kalan sorgular, başlık ve açıklama sorunu yaşıyordur. Arama sonucunda göründüğünüz ama seçilmediğiniz yer burasıdır.

### 6. Sayfa-sorgu uyumsuzluğunu kontrol edin

Fiyat niyetli bir sorguda blog yazınız sıralanıyorsa, ziyaretçi aradığını bulamaz ve form doldurmaz. Benzer şekilde, bir sorguda iki farklı sayfanız sırayla görünüyorsa (kanibalizasyon), ikisi de zayıf kalır.

### 7. Fırsatları puanlayın

Basit bir puanlama modeli işinizi görür:

- Niyet puanı: Fiyat/karşılaştırma 3, çözüm 2, problem 1
- Konum puanı: 8–12 arası 3, 13–20 arası 2, 4–7 arası 1
- Gösterim puanı: Kendi verinizdeki dağılıma göre üst çeyrek 3, orta 2, alt 1

Üç puanın toplamı 7 ve üzeri olan sorgular ilk sprintinize girer.

### Örnek senaryo

Saha ekibi yönetimi yazılımı satan bir SaaS şirketi düşünelim. Analizde "saha personeli takip programı" sorgusunun 3 ayda aylık ortalama 2.400 gösterim aldığını, ortalama konumun 11,4 ve TO'nun yüzde 0,6 olduğunu görüyorlar. Bu, ayda yaklaşık 14 tıklama demek. Sorguda sıralanan sayfa ise genel bir blog yazısı.

Ekip, bu sorgu için özel bir çözüm sayfası hazırlıyor, blog yazısından bu sayfaya bağlantı veriyor ve başlığı netleştiriyor. Sayfa ilk 5'e yükselir ve TO yüzde 4 civarına çıkarsa, aylık tıklama 96 seviyesine ulaşır. Sayfanın form dönüşüm oranı yüzde 2 ise bu, ayda yaklaşık 2 nitelikli demo talebi anlamına gelir. Rakamlar küçük görünebilir; ancak ortalama sözleşme değeri yüksek bir B2B SaaS için tek bir sorgudan gelen ayda 2 demo, yılda ciddi bir pipeline katkısıdır. Bu analizi 15–20 sorguya uyguladığınızda tablo tamamen değişir.

## Düşük tıklama oranı nasıl düzeltilir?

İyi sırada olup tıklanmamak, B2B sitelerde en sık görülen sorunlardan biridir. Çoğu zaman sorun sıralamada değil, arama sonucundaki vitrindedir.

- **Başlığa niyeti yansıtın.** "Ürünümüz | Şirket Adı" yerine "Saha Ekibi Takip Programı: Fiyatlar ve Özellikler" gibi sorgunun dilini kullanan başlıklar seçin.
- **Açıklamada somut fayda verin.** "Lider çözüm" gibi genel ifadeler yerine "Rota planlama, ziyaret raporu ve mobil uygulama tek panelde. 14 gün ücretsiz deneyin." gibi net bilgiler yazın. Google açıklamayı her zaman kullanmasa da iyi yazılmış bir açıklama şansınızı artırır.
- **Yıl ve güncellik sinyali ekleyin.** Karşılaştırma ve "en iyi" listelerinde güncel olduğunuzu göstermek tıklamayı etkiler; ancak içerik gerçekten güncellenmeliyse ekleyin.
- **Fiyat sorgularında kaçamak yapmayın.** Fiyatınızı paylaşmıyorsanız bile "fiyatlandırma modeli", "kullanıcı başı mı, paket mi" gibi soruları yanıtlayan bir sayfa, fiyat arayan karar vericiyi kaybetmemenizi sağlar.

Başlık değişikliklerinin etkisini 3–4 hafta sonra Search Console'da aynı sorgu için önceki dönemle karşılaştırarak ölçün. Aynı anda çok sayıda değişken değiştirmemek, neyin işe yaradığını anlamanızı kolaylaştırır.

## Karşılaştırma ve alternatif sorgularıyla ne yapmalı?

"Rakip X alternatifi" ya da "X vs Y" sorgularında görünüyorsanız, bu çok değerli bir sinyaldir: Pazarda aktif olarak çözüm değiştirmeyi ya da seçmeyi düşünen şirketler var. Bu sorgularda genellikle blog yazıları veya hiç alakasız sayfalar sıralanır, çünkü çoğu SaaS şirketi bunlar için özel sayfa hazırlamaz.

Burada yapılacak iş, her ciddi rakip için dürüst ve detaylı bir karşılaştırma sayfası oluşturmaktır. Bu sayfaların yapısını ve dikkat edilmesi gereken noktaları [B2B SaaS'ta karşılaştırma sayfaları ile SEO rehberimizde](/blog/b2b-saas-karsilastirma-sayfalari-seo-rehberi) detaylı anlattık. Search Console verisi, hangi rakip için önce sayfa yazmanız gerektiğini söyler: En çok gösterim alan rakip adı, ilk önceliğinizdir.

## Search Console verisini outbound satışla nasıl birleştirirsiniz?

Search Console'un en az kullanılan yönü, satış ekibine sağladığı içgörüdür. Organik arama verisi, outbound kampanyalarınızın hem hedeflemesini hem de mesajını keskinleştirebilir.

### Sektör sorgularından hedef segment çıkarmak

"İlaç depoları için stok takip", "özel hastaneler için randevu sistemi" gibi sorgular, hangi sektörlerin sizin kategorinizde aktif arama yaptığını gösterir. Bu sektörler aynı zamanda outbound için öncelikli segmentlerdir. Organik talep zaten varsa, soğuk e-postanız "bu sorunu yaşıyor olabilirsiniz" yerine "bu sorunu çözmek için piyasayı araştıran şirketlerle çalışıyoruz" gibi daha somut bir zeminde konuşabilir.

Segmenti belirledikten sonra o sektördeki şirketleri ve karar vericileri listelemek için [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi B2B veri araçlarından sektör, çalışan sayısı ve unvan filtreleriyle hedef liste oluşturabilirsiniz. Türkiye'de bu listeyi NACE kodları, yerel kaynaklar ve ihale verileriyle zenginleştirmek isabeti artırır.

### Sorgu dilini mesaja taşımak

Search Console, müşterinin kendi kelimelerini verir. Ürün pazarlama ekibinin "operasyonel görünürlük platformu" dediği ürüne müşteriler "personel nerede programı" diyorsa, outbound e-postanın konu satırında ikincisini kullanmak yanıt oranını olumlu etkileyebilir. En yüksek gösterimli 20 problem sorgusunu satış ekibiyle paylaşmak, cold call senaryolarını da gerçek dile yaklaştırır.

### ABM listelerini organik sinyallerle beslemek

Rakip alternatifi sorgularında hacim artıyorsa, o rakibin müşterilerini hedefleyen bir hesap bazlı kampanya için doğru zaman olabilir. Search Console size hangi şirketlerin aradığını söylemez, ama hangi rakip etrafında hareketlilik olduğunu söyler. Bu sinyali hedef hesap listesiyle birleştirme mantığını [B2B SaaS'ta hesap bazlı pazarlama (ABM) rehberimizde](/blog/abm-nedir-b2b-saas-hesap-bazli-pazarlama) bulabilirsiniz.

Organik talep sinyallerini sistemli bir outbound sürecine dönüştürmek için iç kapasiteniz yoksa, grubumuzdaki [veri odaklı B2B satış ve lead generation ekibi Sales Corner](https://salescorner.co) bu tür segment bazlı kampanyaları uçtan uca yürütebilir.

## Organik trafiğin lead'e dönüştüğünü nasıl ölçersiniz?

Search Console'un tıklama verisi, lead sayısı değildir. Gerçek etkiyi görmek için üç veri kaynağını birbirine bağlamanız gerekir:

1. **Search Console:** Sorgu ve sayfa bazında gösterim, tıklama, konum.
2. **GA4:** Organik trafikle gelen kullanıcıların açılış sayfası bazında form gönderimi, demo talebi gibi dönüşümleri.
3. **CRM:** Bu lead'lerin nitelikli fırsata ve satışa dönüşüp dönüşmediği.

Pratik bir yöntem şudur: GA4'te "Organik arama" kanalını açılış sayfasına göre kırın ve her sayfanın dönüşüm sayısını çıkarın. Search Console'dan aynı sayfanın sorgu listesini alın. Böylece "bu sayfa ayda 6 demo getiriyor ve trafiğinin büyük kısmı şu 4 sorgudan geliyor" diyebilirsiniz. CRM'de lead kaynağı alanına açılış sayfası bilgisini de yazdırırsanız, hangi sorgu kümesinin gerçek satış ürettiğini görebilirsiniz.

Ücretli kanallarla birlikte çalışıyorsanız, dönüşümlerin iki kanal arasında doğru ayrıştırılması önemlidir. Bu konuda [Google Ads dönüşüm izlemeyle B2B lead'leri doğru ölçme rehberimiz](/blog/google-ads-donusum-izleme-b2b) yol gösterici olacaktır. Bir ipucu: Search Console'da yüksek niyetli olup organikte sıralama alamadığınız sorgular, geçici olarak ücretli aramayla desteklenebilir; organik sıralama geldikçe bütçe kısılabilir.

## Bu analizi kim, ne sıklıkla yapmalı?

Search Console analizi, tek seferlik bir proje olarak değil, ritmi olan bir rutin olarak işe yarar. Önerdiğimiz düzen şöyle:

- **Haftalık (15 dakika):** Yüksek niyetli sorguların tıklama ve konum değişimini kontrol edin. Ani düşüşleri fark edin.
- **Aylık (1–2 saat):** Yukarıdaki 7 adımlık analizi yapın, fırsat listesini güncelleyin, içerik ve sayfa iyileştirme görevlerini atayın.
- **Çeyreklik:** Satış ekibiyle birlikte sektör ve problem sorgularını gözden geçirin, outbound segmentlerini ve mesajlarını güncelleyin.

Sorumluluk genellikle pazarlama tarafında, SEO veya büyüme rolündeki kişidedir; ancak çeyreklik toplantıya mutlaka satış liderinin katılması gerekir. Organik veriden çıkan segmentlerin satışa nasıl devredileceği, pazarlama ile satış arasındaki anlaşmanın bir parçası olmalıdır.

## En sık yapılan hatalar nelerdir?

- **Marka sorgularını ayırmamak:** Marka trafiği büyüdüğünde "SEO çalışıyor" sanılır; oysa yeni talep yaratılmamış olabilir.
- **Yalnızca tıklamaya bakmak:** Yüksek tıklama alan bilgi amaçlı yazılar genelde az lead getirir. Niyet katmanı olmadan yapılan analiz yanlış önceliklere götürür.
- **Ortalama konuma körü körüne güvenmek:** Ortalama konum, farklı ülke, cihaz ve sorgu varyasyonlarının ortalamasıdır. Türkiye pazarına odaklanıyorsanız ülke filtresini uygulayın.
- **Her fırsat için yeni sayfa açmak:** Birbirine çok yakın sorgular için ayrı sayfalar açmak kanibalizasyon yaratır. Önce mevcut sayfayı güçlendirin.
- **Değişikliklerin etkisini ölçmemek:** Hangi sayfada ne zaman ne değiştiğini bir değişiklik günlüğüne yazmazsanız, 2 ay sonra neyin işe yaradığını bilemezsiniz.
- **Sayfayı trafiğe hazırlamadan trafik çekmek:** Fırsat sorgusunda sıralama aldınız ama sayfada net bir çağrı, kısa bir form ya da indirilebilir bir kaynak yoksa, ziyaretçi lead'e dönüşmez. Erken aşama sorgular için uygun teklif seçeneklerini [B2B lead magnet örnekleri ve seçim rehberimizde](/blog/b2b-lead-magnet-nedir) bulabilirsiniz.

## Sık sorulan sorular

### Search Console hangi şirketlerin sitemi ziyaret ettiğini gösterir mi?

Hayır. Search Console yalnızca arama sorgularını, sayfaları ve toplu performans metriklerini gösterir; ziyaretçinin kim olduğu ya da hangi şirketten geldiği bilgisi yer almaz. Şirket bazlı tespit için ayrı ziyaretçi tanımlama araçları gerekir ve bunları kullanırken KVKK yükümlülüklerini dikkate almanız gerekir.

### Search Console verisi lead analizi için ne kadar sürede anlamlı hâle gelir?

Yeni bir sitede anlamlı sorgu verisi oluşması birkaç hafta ile birkaç ay arasında sürebilir. Karar vermek için en az 3 aylık veriyle çalışmak daha sağlıklıdır; B2B'de hacimler düşük olduğu için kısa dönemlik veri yanıltıcı dalgalanmalar gösterebilir.

### Hangi sorgulara öncelik vermeliyim?

Önceliği fiyat, karşılaştırma ve çözüm niyetli sorgulardan ortalama konumu 8 ile 20 arasında olanlara verin. Bu sorgularda Google sizi zaten alakalı görür ve sayfa iyileştirmesiyle ilk sayfanın üst sıralarına çıkmak, yeni kelimelerde sıfırdan sıralama almaktan genellikle daha hızlıdır.

### Search Console analizi için ücretli bir araç gerekli mi?

Hayır, Search Console tamamen ücretsizdir ve temel analiz için elektronik tablo yeterlidir. Veri hacminiz arayüzdeki 1.000 satırlık dışa aktarma sınırını aşarsa, ücretsiz Looker Studio bağlantısı ya da API ile daha geniş veri çekebilirsiniz.

## Sonuç

Search Console, B2B SaaS şirketlerinin elinde duran ama çoğu zaman yalnızca teknik kontrol için açılan bir talep haritasıdır. Sorguları niyete göre katmanlara ayırdığınızda, vurulabilir mesafedeki fırsatları puanladığınızda ve düşük tıklama oranlı sorguların vitrinini düzelttiğinizde, ek reklam bütçesi harcamadan nitelikli lead akışını artırabilirsiniz. Daha da önemlisi, bu veri yalnızca pazarlamaya değil satışa da yön verir: Hangi sektörlerin sizi aradığını, hangi rakiplerin etrafında hareketlilik olduğunu ve müşterilerin hangi dili kullandığını gösterir.

İlk adım olarak bu hafta son 3 ayın sorgu verisini dışa aktarın, marka sorgularını ayırın ve yüksek niyetli ilk 20 sorguyu listeleyin. Bu listeyi içerik planınıza ve outbound segmentlerinize nasıl dönüştüreceğinizi birlikte kurgulamak isterseniz, [SAAS Corner ekibiyle iletişime geçin](/iletisim); organik talep sinyallerinizi ölçülebilir bir lead üretim sürecine dönüştürelim.
