---
title: "B2B Sosyal Medyada Atıf (Attribution) Nasıl Ölçülür?"
description: "B2B şirketlerde hangi sosyal medya kanalının satış fırsatına katkı sağladığını nasıl ölçeceğinizi; UTM, CRM ve model seçimiyle adım adım anlatıyoruz."
date: "2026-11-29"
category: "Ölçümleme"
image: "https://images.pexels.com/photos/8068691/pexels-photo-8068691.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "B2B Sosyal Medyada Atıf (Attribution) Nasıl Ölçülür?"
alt: "b2b-social-media-attribution"
---

Sosyal medyanın B2B satışa katkısı tek bir metrikle değil, **çok dokunuşlu bir atıf (attribution) sistemiyle** ölçülür. Bu sistem dört parçadan oluşur: UTM ile etiketlenmiş trafik, GA4 ve platform pikselleriyle izlenen dönüşümler, her temas noktasını kaydeden bir CRM ve formlarda "Bizi nereden duydunuz?" gibi alıcının kendi beyanına dayanan veriler. Bu verileri ilk dokunuş, son dokunuş ya da W-şekilli gibi bir modelle birleştirdiğinizde, LinkedIn veya Instagram'ın satış hattına ne kadar katkı verdiğini savunulabilir bir şekilde gösterebilirsiniz.

Sorun şu ki B2B satın alma süreci aylar sürer ve birden fazla karar vericiyi kapsar. Bir CFO reklamınızı görür, bir operasyon müdürü LinkedIn'de belge gönderinizi kaydeder, satın alma uzmanı ise üç hafta sonra Google'da markanızı aratıp demo talep eder. Klasik analitik bu satışı "organik arama" hanesine yazar ve sosyal medyanın emeği görünmez kalır. Bu yazıda bu görünmezliği nasıl kıracağınızı adım adım, rakamlı örneklerle anlatıyoruz.

## Atıf (attribution) nedir ve B2B'de neden bu kadar zordur?

Atıf, bir dönüşümün (lead, demo talebi, kapanan satış) hangi pazarlama temas noktalarına ne oranda borçlu olduğunu belirleme yöntemidir. E-ticarette bu görece basittir: Kullanıcı Instagram reklamına tıklar, ürünü sepete ekler, aynı gün satın alır. B2B'de ise tablo çok daha karmaşıktır:

- **Uzun satış döngüsü:** Bir kurumsal yazılım ya da endüstriyel hizmet satışı 3 ile 12 ay arasında sürebilir. Çoğu reklam platformunun atıf penceresi ise günlerle ya da birkaç haftayla sınırlıdır.
- **Birden fazla karar verici:** Satın alma komitesinde genellikle farklı departmanlardan birkaç kişi yer alır. Her biri farklı kanaldan, farklı cihazdan temas eder.
- **Görünmeyen paylaşımlar (dark social):** LinkedIn gönderinizin ekran görüntüsü WhatsApp grubunda ya da Slack kanalında paylaşılır. Bu etkileşim hiçbir analitik aracında görünmez.
- **Çevrimdışı dokunuşlar:** Fuar görüşmesi, telefon, referans tavsiyesi gibi temaslar dijital izin dışında kalır.
- **Gizlilik kısıtlamaları:** Çerez onayları, iOS takip sınırlamaları ve reklam engelleyiciler, kullanıcı yolculuğunun bir kısmını kör nokta hâline getirir.

Bu nedenle B2B'de hedef "kusursuz atıf" değil, **karar almaya yetecek kadar doğru ve tutarlı bir atıf**tır.

## Hangi atıf modelleri var?

Atıf modeli, bir dönüşüme giden yolculuktaki temas noktalarına krediyi nasıl dağıttığınızı belirleyen kuraldır. B2B'de en sık kullanılan modeller şunlardır:

### Tek dokunuşlu modeller

- **İlk dokunuş (first touch):** Kredinin tamamı, kişinin markanızla ilk temas ettiği kanala gider. Farkındalık yaratan kanalları (çoğu zaman LinkedIn reklamları ve organik içerik) görünür kılar.
- **Son dokunuş (last touch):** Kredinin tamamı, dönüşümden hemen önceki kanala gider. Genellikle doğrudan trafiği, markalı aramayı ya da e-postayı ödüllendirir. Sosyal medyayı en çok haksızlığa uğratan model budur.

### Çok dokunuşlu modeller

- **Doğrusal (linear):** Tüm temas noktalarına eşit kredi verilir. Basit ve adildir ama hangi dokunuşun gerçekten belirleyici olduğunu söylemez.
- **Zaman azalmalı (time decay):** Dönüşüme yaklaştıkça temas noktalarının ağırlığı artar. Kısa döngülü satışlar için uygundur.
- **U-şekilli (position-based):** İlk dokunuşa %40, lead'in oluştuğu dokunuşa %40, aradaki temaslara toplam %20 verilir.
- **W-şekilli:** İlk dokunuş, lead oluşumu ve fırsat (opportunity) oluşumu %30'ar kredi alır; kalan %10 aradaki temaslara dağıtılır. B2B için en dengeli kural tabanlı modellerden biridir.
- **Veri odaklı (data-driven):** Algoritma, dönüşen ve dönüşmeyen yolculukları karşılaştırarak kredi dağıtır. Güvenilir sonuç için yeterli dönüşüm hacmi gerekir.

### B2B'de hangi model seçilmeli?

Tek bir "doğru model" yoktur. Pratikte işe yarayan yaklaşım, **iki modeli yan yana raporlamaktır:**

1. Sosyal medyanın talep yaratma gücünü görmek için **ilk dokunuş**,
2. Satış hattının tamamındaki katkıyı görmek için **W-şekilli** ya da **U-şekilli** model.

Önemli bir not: GA4, 2023'te ilk dokunuş, doğrusal, zaman azalmalı ve konum bazlı modelleri raporlama seçeneklerinden kaldırdı. Bugün GA4'te temel olarak veri odaklı model ve son tıklama modeli kullanılabiliyor. Bu yüzden kural tabanlı çok dokunuşlu modelleri genellikle **CRM'inizde ya da bir veri görselleştirme aracında** kurmanız gerekir.

## Atıf için hangi altyapı gerekir?

Atıf modeli ne kadar akıllı olursa olsun, beslendiği veri kadar doğrudur. Sağlam bir B2B sosyal medya atıf altyapısının beş katmanı vardır.

### 1. Tutarlı UTM etiketleme

Sosyal medyadan sitenize gelen her bağlantı (reklam, organik gönderi, profil bağlantısı, çalışan paylaşımı) UTM parametreleriyle etiketlenmeli. Burada en sık görülen sorun tutarsızlıktır: Bir ekip üyesi `utm_source=linkedin`, diğeri `LinkedIn`, bir başkası `li` yazar ve veriler üç ayrı satıra bölünür. Kuralları yazılı hâle getirmek şart; detaylar için [UTM parametreleriyle sosyal medya trafiğini ölçme rehberimize](/blog/utm-parametreleri-sosyal-medya-trafigi-olcumu) göz atabilirsiniz.

Örnek bir isimlendirme standardı:

- `utm_source`: linkedin, instagram
- `utm_medium`: paid-social, organic-social, employee-advocacy
- `utm_campaign`: 2025-q2-finans-webinar
- `utm_content`: belge-gonderisi-v2, video-30sn

### 2. Analitik ve dönüşüm takibi

GA4'te form gönderimi, demo talebi, içerik indirme ve fiyat sayfası ziyareti gibi olaylar **anahtar etkinlik (key event)** olarak tanımlanmalı. Hangi olayların izleneceği ve sosyal kaynaklı dönüşümlerin nasıl ayrıştırılacağı için [GA4'te sosyal medya dönüşümlerini izleme rehberimize](/blog/ga4-sosyal-medya-donusumleri-nasil-izlenir) bakabilirsiniz.

### 3. Platform pikselleri

- **LinkedIn Insight Tag:** Reklam tıklamalarını ve görüntülemelerini site dönüşümleriyle eşleştirir, ayrıca ziyaretçi şirket demografisi sunar. Kurulum için [LinkedIn Insight Tag kurulum adımlarını](/blog/linkedin-insight-tag-kurulumu) takip edebilirsiniz.
- **Meta Pixel ve Conversions API:** Instagram reklamlarının dönüşümlerini ölçer. Tarayıcı kısıtlamalarına karşı sunucu taraflı Conversions API'yi de kurmak veri kaybını azaltır.

### 4. CRM: Tek doğru kaynak

Atıfın kalbi CRM'dir. Her lead kaydında en azından şu alanlar bulunmalı:

- İlk dokunuş kaynağı, ortamı ve kampanyası
- Lead'e dönüştüğü andaki kaynak, ortam ve kampanya
- Fırsata dönüştüğü andaki son pazarlama temasının kaynağı
- Kendi beyanına dayalı kaynak ("Bizi nereden duydunuz?")
- Bağlı olduğu şirket (hesap) kaydı

UTM değerlerini gizli form alanlarıyla CRM'e aktarmak bu yapının temelidir. LinkedIn Lead Gen Forms kullanıyorsanız bu entegrasyon ayrıca kurulmalıdır; adımlar için [LinkedIn lead formunu CRM'e bağlama](/blog/linkedin-lead-formu-crm-baglantisi) yazımızı inceleyebilirsiniz.

### 5. Kendi beyanına dayalı atıf (self-reported attribution)

Demo ya da iletişim formuna zorunlu, açık uçlu bir "Bizi nereden duydunuz?" alanı eklemek, B2B'de en değerli atıf verilerinden birini üretir. Yazılım tabanlı atıfın göremediği dark social etkisini ancak bu alan yakalar. Açık uçlu soru, açılır menüden daha dürüst cevaplar verir. "LinkedIn'de CEO'nuzun paylaşımını gördüm" ya da "bir meslektaşım podcast'inizi önerdi" gibi cevaplar hiçbir pikselin yakalayamayacağı bilgilerdir.

## B2B sosyal medya atıf sistemi adım adım nasıl kurulur?

Altyapıyı tanıdıktan sonra sistemi kurmanın pratik sırası şöyledir:

1. **İş hedefini ve dönüşüm tanımlarını netleştirin.** "Lead" sizin için ne demek? İçerik indiren herkes mi, yoksa yalnızca demo talep edenler mi? Pazarlama nitelikli lead (MQL), satış nitelikli lead (SQL) ve fırsat tanımlarını satış ekibiyle birlikte yazılı hâle getirin.
2. **Temas noktalarını haritalayın.** LinkedIn reklamları, organik şirket sayfası, yönetici ve çalışan profilleri, Instagram gönderileri, webinarlar, bülten, satış ekibinin LinkedIn mesajları... Her birinin nasıl izleneceğini (UTM, piksel, CRM aktivitesi, manuel kayıt) tabloya dökün.
3. **UTM standardını yayınlayın ve bir URL oluşturucu şablon paylaşın.** Ajansınız, iç ekibiniz ve satış temsilcileriniz aynı şablonu kullanmalı.
4. **Pikselleri ve GA4 anahtar etkinliklerini kurun, test edin.** Her dönüşüm olayını test ortamında tetikleyip doğru kaydedildiğini doğrulayın.
5. **CRM alanlarını oluşturun ve form entegrasyonunu yapın.** Gizli alanlar UTM değerlerini yakalamalı. İlk dokunuş bilgisini çerezde saklayıp kişi sonraki ziyaretinde form doldurduğunda CRM'e aktarmak, ilk dokunuş verisinin kaybolmasını engeller.
6. **"Bizi nereden duydunuz?" alanını ekleyin.** Satış ekibine ilk görüşmede bu soruyu tekrar sormasını ve cevabı CRM'e not etmesini söyleyin.
7. **Atıf modelini seçin ve CRM'de raporu kurun.** Başlangıç için ilk dokunuş ve W-şekilli modeli yan yana koyun.
8. **Atıf penceresini satış döngünüze göre ayarlayın.** Ortalama satış döngünüz 120 gün ise 7 günlük bir pencereyle sosyal medyanın katkısını göremezsiniz. CRM tarafında yolculuğu fırsat kapanana kadar takip edin.
9. **Aylık değil, çeyreklik değerlendirin.** Uzun döngülerde aylık atıf raporları yanıltıcı dalgalanmalar gösterir. Trendleri çeyrek bazında okuyun.
10. **Satış ekibiyle düzenli kalibrasyon toplantısı yapın.** Kapanan fırsatları birlikte inceleyip "bu satışta sosyal medyanın gerçek rolü neydi?" sorusunu sorun. Veri ile saha bilgisi arasındaki fark, sistemdeki boşlukları gösterir.

## Rakamlarla örnek: Bir satışın kredisi nasıl dağıtılır?

Aşağıdaki örnek tamamen kurgusaldır ve modellerin farkını göstermek için hazırlanmıştır.

Bir endüstriyel otomasyon firması, 600.000 TL'lik yıllık bir sözleşme kapatıyor. CRM'deki yolculuk şöyle:

1. **LinkedIn sponsorlu belge gönderisi:** Fabrika müdürü reklama tıklıyor, rehberi okuyor (ilk dokunuş).
2. **Organik LinkedIn gönderisi:** İki hafta sonra şirket sayfasındaki vaka analizine tıklıyor.
3. **Instagram reklamı:** Fabrika kurulumunu gösteren kısa video ile yeniden hedefleniyor, siteyi ziyaret ediyor.
4. **Webinar kaydı:** LinkedIn'deki etkinlik duyurusundan kayıt oluyor; bu noktada lead oluşuyor.
5. **E-posta bülteni:** Webinar sonrası takip e-postasındaki fiyatlandırma sayfasına tıklıyor.
6. **Markalı Google araması:** Demo talep ediyor; satış ekibi fırsat oluşturuyor.

Modellere göre sosyal medyanın (1, 2, 3 ve 4 numaralı temaslar) aldığı kredi:

- **Son dokunuş:** Kredinin tamamı markalı aramaya gider. Sosyal medya: **0 TL**.
- **İlk dokunuş:** Kredinin tamamı LinkedIn reklamına gider. Sosyal medya: **600.000 TL**.
- **Doğrusal:** Altı temasa eşit pay, her biri 100.000 TL. Sosyal medya: dört temas × 100.000 = **400.000 TL**.
- **W-şekilli:** İlk dokunuş (LinkedIn reklamı) %30, lead oluşumu (webinar) %30, fırsat oluşumu (markalı arama) %30, aradaki üç temas toplam %10 (her biri yaklaşık %3,33). Sosyal medya: %30 + %30 + %3,33 + %3,33 = yaklaşık %66,7, yani **yaklaşık 400.000 TL**.

Aynı satış için sosyal medyanın katkısı 0 TL ile 600.000 TL arasında değişiyor. Bu yüzden raporlarınızda **hangi modeli kullandığınızı mutlaka belirtmeli** ve yöneticilere tek bir modelin sonucunu "kesin gerçek" diye sunmamalısınız. Bu kredi rakamlarını yatırım getirisine çevirmek için [B2B sosyal medya ROI'si hesaplama rehberimiz](/blog/b2b-sosyal-medya-roi-nasil-olculur) iyi bir sonraki adım olacaktır.

## Dark social etkisini nasıl ölçersiniz?

Yazılım tabanlı atıf, tıklamalar üzerinden çalışır. Oysa B2B alıcılar içeriğinizi çoğu zaman tıklamadan tüketir: LinkedIn akışında belge gönderisini kaydırır, yorumları okur, birkaç hafta sonra doğrudan sitenize gelir. Bu etkiyi görünür kılmanın yolları:

- **Kendi beyanı ile yazılım verisini karşılaştırın.** Yazılım "doğrudan trafik" derken formda "LinkedIn" yazan lead oranı ne? Bu fark, sosyal medyanın görünmeyen etkisinin kaba bir göstergesidir.
- **Doğrudan trafik ve markalı arama korelasyonunu izleyin.** Yoğun bir LinkedIn kampanyası döneminde doğrudan trafik ve markalı arama hacmi artıyor mu? Kampanya öncesi ve sonrası dönemleri kıyaslayın.
- **Bölgesel ya da dönemsel test yapın.** Örneğin bir sektörde ya da bölgede LinkedIn reklamlarını 4-6 hafta durdurup diğerinde sürdürün; ardından iki gruptaki lead ve fırsat hacmini karşılaştırın. Bu "artımlılık (incrementality)" yaklaşımı, korelasyondan daha güçlü kanıt sunar.
- **Satış görüşmelerinden nitel veri toplayın.** Görüşme notlarında "LinkedIn'de takip ediyordum", "CEO'nuzun yazısını gördüm" gibi ifadeleri etiketleyin.

## Hesap bazlı atıf neden önemlidir?

B2B'de satın alan kişi değil, şirkettir. Kişi bazlı atıf, satın alma komitesinin geri kalanının temaslarını görmezden gelir. Örneğin reklamınıza tıklayan finans direktörü form doldurmaz ama aynı şirketten IT müdürü üç hafta sonra demo talep eder. Kişi bazlı bakarsanız finans direktörünün teması kaybolur.

Hesap bazlı atıf için:

- CRM'de tüm kişi kayıtlarını şirket (hesap) kaydına bağlayın.
- Temas noktalarını hesap seviyesinde toplayın: "Bu şirketten son 90 günde kaç kişi, hangi kanallardan temas etti?"
- LinkedIn Campaign Manager'daki şirket bazlı etkileşim raporlarını hedef hesap listenizle eşleştirin.
- Hedef hesaplarda sosyal medya etkileşimi olanlar ile olmayanlar arasındaki fırsat oluşma oranını karşılaştırın.

Bu son karşılaştırma, yöneticilere sunabileceğiniz en ikna edici analizlerden biridir: "LinkedIn içeriğimizle etkileşime giren hedef hesaplarda fırsat oluşma oranı, etkileşime girmeyenlere göre şu kadar daha yüksek." Hesap bazlı yaklaşımı outbound satışla birleştirmek istiyorsanız [veri odaklı B2B satış ve lead generation çalışmaları yürüten Sales Corner](https://salescorner.co), sosyal medyada ısınan hesapların satış hattına taşınması konusunda tamamlayıcı bir rol oynayabilir.

## Platform raporları ile CRM verisi neden uyuşmaz?

Atıf çalışmasına başlayan hemen her ekip aynı şaşkınlığı yaşar: LinkedIn Campaign Manager 45 dönüşüm, Meta Reklam Yöneticisi 30 dönüşüm, GA4 50 dönüşüm, CRM ise toplam 60 yeni lead gösterir. Platform rakamlarını toplarsanız CRM'den fazlası çıkar. Bunun başlıca nedenleri şunlardır:

- **Farklı atıf pencereleri:** LinkedIn'de varsayılan pencere genellikle 30 günlük tıklama ve 7 günlük görüntülemedir; Meta'da ise varsayılan 7 günlük tıklama ve 1 günlük görüntülemedir. Bunlar kampanya ayarlarından değiştirilebilir.
- **Görüntüleme bazlı dönüşümler:** Platformlar, reklamı görüp tıklamayan ama sonra dönüşen kullanıcıları da sayar. GA4 bunu görmez.
- **Çift sayım:** Aynı kişi hem LinkedIn hem Instagram reklamı gördüyse iki platform da dönüşümü kendine yazar.
- **Modellenmiş dönüşümler:** Platformlar gizlilik kısıtlamaları nedeniyle eksik veriyi istatistiksel olarak tahmin eder.

Çözüm, **platform raporlarını optimizasyon için, CRM'i ise iş sonucu raporlaması için kullanmaktır.** Kampanya içi kreatif ya da hedefleme kararlarında platform verisine bakın; yönetime "sosyal medya bize ne kazandırdı?" sorusunun cevabını ise CRM'den verin.

## En sık yapılan atıf hataları nelerdir?

- **Yalnızca son dokunuşa bakmak:** Sosyal medya bütçesinin ilk kesilen kalem olmasının en yaygın nedeni budur.
- **Platformların kendi raporlarını toplamak:** Çift sayım nedeniyle gerçekte olmayan bir başarı tablosu çıkar.
- **UTM disiplinini yalnızca reklamlarda uygulamak:** Organik gönderiler ve çalışan paylaşımları etiketlenmezse "doğrudan trafik" kovası şişer.
- **Lead sayısında durmak:** Atıfı fırsat ve kapanan satış aşamasına kadar taşımazsanız, düşük kaliteli lead üreten kampanyalar ödüllendirilir.
- **Modeli sık değiştirmek:** Her çeyrek farklı model kullanırsanız trendleri karşılaştıramazsınız.
- **Satış ekibini sürece dahil etmemek:** CRM'e fırsat kaynağı girilmezse ya da yanlış girilirse en iyi kurgu bile çöker.

Atıf verilerini yönetime sunarken hangi metriklerin öne çıkacağını belirlemek için [B2B sosyal medya raporu hazırlama](/blog/b2b-sosyal-medya-raporu-nasil-hazirlanir) yazımızdaki rapor yapısını kullanabilirsiniz.

## Atıf sistemi kurmak ne kadar sürer?

Gerçekçi bir takvim şöyle görünür:

- **1-2. hafta:** Dönüşüm tanımları, temas noktası haritası, UTM standardı.
- **3-4. hafta:** Piksel, GA4 ve CRM entegrasyonu, form alanları ve testler.
- **2-3. ay:** Veri birikimi. Bu dönemde rapor üretin ama sonuç çıkarmakta acele etmeyin.
- **4. aydan itibaren:** İlk anlamlı atıf analizleri ve bütçe kararları.

Satış döngünüz uzunsa, kapanan satışlar üzerinden güvenilir atıf yapmanız 6-12 ayı bulabilir. Bu süreçte fırsat oluşumu gibi öncü göstergeler üzerinden ilerlemek mantıklıdır. Pazarlama ve satış verilerini otomatik olarak birleştiren akışlar kurmak istiyorsanız, [strateji ve otomasyon odaklı çatı şirketimiz Corner Group](https://cornergroup.co) bu entegrasyonlarda destek sunuyor.

## Sık sorulan sorular

### B2B sosyal medyada en doğru atıf modeli hangisidir?

Her şirket için geçerli tek bir doğru model yoktur. Çoğu B2B şirket için en sağlıklı yaklaşım, talep yaratmayı görmek için ilk dokunuş modelini ve tüm satış hattındaki katkıyı görmek için W-şekilli modeli yan yana raporlamaktır. Hangi modeli seçerseniz seçin, en az birkaç çeyrek boyunca tutarlı şekilde kullanmalısınız.

### GA4 tek başına B2B atıf için yeterli mi?

Hayır. GA4 site içi davranışı ve dönüşümleri izlemede güçlüdür ama lead'in satışa dönüşüp dönüşmediğini, satın alma komitesindeki diğer kişileri ve çevrimdışı temasları göremez. GA4'ü UTM disiplini, platform pikselleri ve CRM ile birlikte kullanmak gerekir.

### Dark social etkisi hiç ölçülebilir mi?

Kesin olarak ölçülemez ama tahmin edilebilir. Formlara açık uçlu "Bizi nereden duydunuz?" alanı eklemek, doğrudan trafik ve markalı arama trendlerini kampanya dönemleriyle karşılaştırmak ve satış görüşmelerinden nitel veri toplamak bu etkiyi görünür kılmanın en pratik yollarıdır.

### LinkedIn ve CRM'deki dönüşüm sayıları neden farklı?

LinkedIn farklı atıf pencereleri kullanır, görüntüleme bazlı dönüşümleri de sayar ve diğer kanallarla çakışan dönüşümleri kendine yazar. CRM ise her lead'i bir kez kaydeder. Platform verisini kampanya optimizasyonu için, CRM verisini ise iş sonuçlarının raporlanması için kullanmak bu karmaşayı çözer.

## Sonuç

B2B sosyal medyada atıf, tek bir araçla çözülecek bir teknik sorun değildir; veri disiplini, doğru model seçimi ve satış ekibiyle iş birliğini gerektiren bir ölçümleme sistemidir. UTM standardını oturtup pikselleri doğru kurduğunuzda, CRM'i tek doğru kaynak hâline getirip yazılım verisini alıcının kendi beyanıyla tamamladığınızda, LinkedIn ve Instagram'ın satış hattınıza gerçek katkısını savunabilir hâle gelirsiniz. Sosyal medya bütçenizi tahminlerle değil, kanıtlarla yönetmeye başlarsınız.

Sosyal medya atıf altyapınızı kurmak, mevcut ölçümleme sisteminizdeki boşlukları tespit etmek ya da LinkedIn ve Instagram'ın satışa katkısını yönetiminize net şekilde göstermek istiyorsanız, [Social Media Corner ekibiyle iletişime geçin](/iletisim). Size özel bir ölçümleme yol haritası hazırlayalım.
