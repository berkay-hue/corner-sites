---
title: "UTM Parametreleri ile Lead Kaynağı Takibi: KOBİ Rehberi"
description: "B2B KOBİ'ler için UTM parametrelerinin nasıl kurulacağını, lead'lerin hangi kanaldan geldiğini CRM'de nasıl izleyeceğinizi adım adım anlatıyoruz."
date: "2026-12-01"
category: "Rehber"
image: "https://images.pexels.com/photos/6476254/pexels-photo-6476254.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "UTM Parametreleri ile Lead Kaynağı Takibi: KOBİ Rehberi"
alt: "utm-parameters-lead-source-tracking-sme-guide"
---

UTM parametreleri ile lead kaynağı takibi, web sitenize gelen her ziyaretçinin hangi kanaldan, hangi kampanyadan ve hangi içerikten geldiğini URL'ye eklenen küçük etiketlerle kaydetmek ve bu bilgiyi form üzerinden CRM'e taşımaktır. Doğru kurulduğunda bir KOBİ, "Bu ay gelen 40 lead'in kaçı LinkedIn'den, kaçı outbound e-postadan, kaçı fuardan geldi ve hangisi satışa dönüştü?" sorusunu tahminle değil, veriyle cevaplar. Gerekli olan bütçe değil disiplindir: tutarlı bir adlandırma kuralı, gizli form alanları ve CRM'de birkaç özel alan yeterlidir.

Birçok KOBİ'de pazarlama bütçesi birden fazla kanala dağılır, ama ay sonunda satış ekibine "Bu müşteri bizi nereden buldu?" diye sorulduğunda cevap genellikle "Google'dan sanırım" olur. Bu rehberde UTM parametrelerinin ne olduğunu, KOBİ ölçeğinde nasıl bir adlandırma sistemi kurulacağını, verinin HubSpot, Pipedrive veya Zoho gibi CRM'lere nasıl aktarılacağını ve n8n ile süreci nasıl otomatikleştirebileceğinizi adım adım anlatıyoruz.

## UTM parametresi nedir ve neden KOBİ'ler için önemli?

UTM (Urchin Tracking Module), bir bağlantının sonuna eklenen ve analiz araçlarına "bu ziyaretçi şuradan geldi" bilgisini veren parametrelerdir. Örneğin:

`https://siteniz.com/demo?utm_source=linkedin&utm_medium=organic_social&utm_campaign=2025_q2_crm_webinar`

Bu bağlantıya tıklayan kişi sitenize geldiğinde Google Analytics 4 (GA4) gibi araçlar ziyareti "LinkedIn, organik sosyal, Q2 CRM webinarı kampanyası" olarak kaydeder.

KOBİ'ler için önemi şuradan gelir: Büyük şirketlerin attribution (kaynak atfetme) yazılımlarına ve veri ekiplerine bütçesi vardır. KOBİ'nin ise sınırlı bütçesini doğru kanala yönlendirmek zorunluluğu vardır. UTM, bu kararı ücretsiz biçimde verilere dayandırmanın en basit yoludur. Ölçmediğiniz bir kanalı ne büyütebilir ne de güvenle kapatabilirsiniz.

Somut bir senaryo düşünelim: Endüstriyel yazılım satan 15 kişilik bir firma, ayda LinkedIn reklamına, bir sektör bültenine sponsorluğa ve outbound e-posta kampanyasına bütçe ayırıyor. UTM olmadan her üç kanal da "trafik geldi" görünür. UTM ile birlikte, bülten sponsorluğunun çok sayıda ziyaret ama neredeyse hiç form doldurma getirmediğini, outbound e-postanın ise az trafikle daha fazla toplantıya dönüştüğünü görebilirsiniz. Bütçe kararı bu noktada netleşir.

## Beş UTM parametresi ne işe yarar?

Standart olarak beş parametre vardır. İlk üçü pratikte zorunlu, son ikisi isteğe bağlıdır.

- **utm_source (kaynak):** Trafiğin geldiği platform veya site. Örnek: `linkedin`, `google`, `newsletter_sektorbulteni`, `apollo`, `fuar_qr`.
- **utm_medium (ortam):** Kanalın türü. Örnek: `paid_social`, `organic_social`, `email`, `cpc`, `qr`, `referral`.
- **utm_campaign (kampanya):** Belirli kampanyanın adı. Örnek: `2025_q2_crm_webinar`, `2025_04_ihracat_outbound`.
- **utm_content (içerik):** Aynı kampanya içindeki farklı varyasyonları ayırır. Örnek: `video_reklam_a`, `carousel_b`, `imza_linki`.
- **utm_term (terim):** Genellikle ücretli arama anahtar kelimeleri için kullanılır; B2B'de hedef kitle segmentini işaretlemek için de kullanılabilir. Örnek: `crm_yazilimi`, `segment_uretim`.

GA4 ayrıca `utm_id` ve `utm_source_platform` gibi ek parametreleri de destekler, ancak bir KOBİ için başlangıçta ilk beşi fazlasıyla yeterlidir.

**Önemli bir not:** `utm_medium` değerleri GA4'ün varsayılan kanal gruplamasını doğrudan etkiler. Örneğin e-posta trafiğini `utm_medium=email` yerine `utm_medium=mail` olarak etiketlerseniz, GA4 bu trafiği "Email" kanalına koymayabilir ve "Unassigned" olarak gösterebilir. Bu yüzden medium değerlerinde standart ifadeleri tercih edin.

## Adlandırma kuralı nasıl kurulur?

UTM projelerinin büyük kısmı teknik nedenlerle değil, tutarsız adlandırma yüzünden çöker. Bir ekip üyesi `LinkedIn`, diğeri `linkedin`, üçüncüsü `li` yazdığında raporda üç ayrı kaynak oluşur. UTM değerleri büyük-küçük harfe duyarlıdır.

KOBİ'ler için önerdiğimiz kurallar:

1. **Her şey küçük harf.** `LinkedIn` değil, `linkedin`.
2. **Boşluk yerine alt çizgi.** `crm webinar` değil, `crm_webinar`. Boşluklar URL'de `%20` olarak görünür ve karışıklık yaratır.
3. **Türkçe karakter yok.** `ihracat_kampanyasi`, `ihracat_kampanyası` değil. Bazı sistemler Türkçe karakterleri bozar.
4. **Kampanya adında tarih ve tema.** Format: `yıl_çeyrek veya ay_tema`. Örnek: `2025_q3_fiyat_teklifi_outbound`.
5. **Sabit bir medium listesi.** Ekip yeni medium uyduramaz; listede olmayan bir değer gerekiyorsa önce liste güncellenir.

Örnek bir sabit medium listesi:

- `cpc` – ücretli arama
- `paid_social` – ücretli sosyal medya reklamları
- `organic_social` – organik paylaşımlar
- `email` – bülten ve outbound e-postalar
- `qr` – basılı materyal, fuar standı, katalog
- `referral` – iş ortağı, bayi, influencer bağlantıları
- `messaging` – WhatsApp, LinkedIn DM gibi birebir mesajlar

Bu listeyi ortak bir Google Sheets dosyasında tutun. Dosyada her satır bir bağlantı olsun: tarih, oluşturan kişi, hedef URL, beş parametre ve otomatik birleştirilmiş tam URL. Basit bir formülle (`=A2&"?utm_source="&B2&"&utm_medium="&C2...`) ekip hatasız bağlantı üretir. Bu dosya aynı zamanda "hangi kampanya ne zaman başladı" sorusunun arşivi olur.

## Adım adım UTM takip sistemi kurulumu

Aşağıdaki yedi adım, 5 ile 50 kişilik bir B2B şirketin bir ila iki hafta içinde uygulayabileceği bir kurulumdur.

### 1. Kanal envanteri çıkarın

Son 6 ayda lead getiren veya getirdiğini düşündüğünüz tüm kanalları listeleyin. Tipik bir B2B KOBİ listesi şöyledir: web sitesi organik arama, Google Ads, LinkedIn organik ve reklam, Instagram, outbound e-posta, fuarlar, bayiler veya iş ortakları, bülten sponsorlukları, WhatsApp, e-posta imzaları. Her kanalın yanına source ve medium değerini yazın.

### 2. Adlandırma kuralını ve şablonu yayınlayın

Yukarıdaki kuralları tek sayfalık bir dokümana dökün, UTM üretici tabloyla birlikte ekiple paylaşın. Kuralın sahibi bir kişi olsun; pazarlama sorumlusu veya satış operasyonları sorumlusu.

### 3. Formlara gizli alanlar ekleyin

UTM'nin GA4'te görünmesi işin yarısıdır. Asıl değer, bu bilginin **lead kaydıyla birlikte CRM'e** gitmesidir. Bunun için iletişim, demo talebi ve teklif formlarınıza beş gizli alan ekleyin: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`. Kullanıcı bunları görmez; sayfa yüklendiğinde URL'deki değerler bu alanlara otomatik yazılır.

### 4. UTM değerlerini oturum boyunca saklayın

Gerçek hayatta ziyaretçi LinkedIn reklamından blog yazısına gelir, sonra hizmet sayfasına geçer ve formu orada doldurur. İkinci sayfada URL'de UTM kalmaz. Çözüm, ilk sayfada UTM değerlerini tarayıcının localStorage veya birinci taraf çerezine kaydeden kısa bir JavaScript kodudur. Form gönderilirken değerler oradan okunur. WordPress kullanıyorsanız bu işi yapan eklentiler mevcuttur; özel sitelerde geliştiricinizin bir saatlik işidir.

Burada iki değeri ayrı ayrı saklamanızı öneririz:

- **İlk temas (first touch):** Ziyaretçinin sizi ilk kez bulduğu kaynak. Hiçbir zaman üzerine yazılmaz.
- **Son temas (last touch):** Form doldurmadan hemen önceki kaynak.

Bir lead önce bir LinkedIn gönderisiyle tanışıp üç hafta sonra bir outbound e-postaya cevap vererek form doldurduysa, her iki kanal da hikâyenin bir parçasıdır. Sadece birini kaydederseniz diğerinin katkısını kaybedersiniz.

### 5. CRM'de karşılık gelen alanları oluşturun

CRM'inizde kişi veya lead nesnesine şu özel alanları ekleyin: İlk Temas Kaynağı, İlk Temas Ortamı, İlk Temas Kampanyası, Son Temas Kaynağı, Son Temas Ortamı, Son Temas Kampanyası. İçerik ve terim alanları da isteğe bağlı eklenebilir. Bu alanlar yalnızca otomatik doldurulmalı, satış temsilcisi tarafından elle değiştirilmemelidir.

### 6. Çevrim dışı kanalları da etiketleyin

Fuar standındaki QR kod, katalogdaki bağlantı, kartvizit ve hatta radyo spotu için kısa bir yönlendirme bağlantısı oluşturun (`siteniz.com/fuar2025` gibi) ve bu bağlantıyı UTM'li tam URL'ye yönlendirin. Böylece çevrim dışı temaslar da ölçülebilir hâle gelir. Fuar sonrası lead'lerin sistematik takibi için [fuar sonrası lead takibine yönelik 30 günlük planımızı](/blog/fuar-sonrasi-lead-takibi-kobi-30-gun) da inceleyebilirsiniz.

### 7. Aylık rapor ritmi kurun

Her ayın ilk haftası kaynak bazında şu tabloyu çıkarın: lead sayısı, nitelikli lead sayısı, açılan fırsat sayısı, kazanılan fırsat sayısı ve kazanılan gelir. İlk iki ay veri az ve dağınık olacaktır; üçüncü aydan itibaren desenler belirginleşir.

## UTM verisi CRM'e nasıl aktarılır?

CRM tercihinize göre yöntem değişir. Hangi CRM'in size uygun olduğuna henüz karar vermediyseniz [HubSpot ve Pipedrive karşılaştırmamız](/blog/hubspot-mi-pipedrive-mi-kobi-karar-rehberi) bu kararı kolaylaştırır.

### HubSpot

HubSpot, kendi takip kodu sitenizde yüklüyse ve HubSpot formları kullanıyorsanız kaynak bilgisini büyük ölçüde otomatik yakalar; "Original Source" ve ilgili detay alanları kendiliğinden dolar. Yine de kendi UTM alanlarınızı oluşturmanız faydalıdır, çünkü HubSpot'un otomatik kategorileri sizin özel kampanya adlandırmanızla her zaman birebir örtüşmez. Harici bir form aracı kullanıyorsanız gizli alanları HubSpot özelliklerine eşleştirmeniz gerekir.

### Pipedrive

Pipedrive'ın yerleşik web formları ve Leadbooster araçları belirli ölçüde kaynak bilgisi tutabilir, ancak detaylı UTM takibi için genellikle sitenizin kendi formundan veya Jotform, Typeform gibi bir form aracından gelen veriyi bir entegrasyon üzerinden Pipedrive'a göndermek daha esnektir. Lead veya kişi kaydında özel alanlar oluşturup gizli form alanlarını bunlara eşlersiniz.

### Zoho CRM

Zoho Forms ile Zoho CRM arasındaki yerel entegrasyon UTM alanlarını taşıyabilir. Zoho CRM'de lead modülüne özel alanları ekleyip form alanlarıyla eşleştirmek yeterlidir.

Hangi CRM'i kullanırsanız kullanın, kritik kural aynıdır: **lead kaydı fırsata (deal) dönüştüğünde kaynak bilgisi de fırsata taşınmalıdır.** Aksi hâlde "hangi kanal gelir getirdi" sorusunu cevaplayamazsınız, yalnızca "hangi kanal form getirdi" sorusunu cevaplarsınız.

## Kanal bazında somut UTM örnekleri

Aşağıdaki örnekler doğrudan kopyalanıp kendi şirketinize uyarlanabilir.

### LinkedIn organik ve reklam

- Şirket sayfası gönderisi: `utm_source=linkedin&utm_medium=organic_social&utm_campaign=2025_q2_vaka_calismasi&utm_content=sirket_sayfasi`
- Kurucunun kişisel gönderisi: aynı kampanya, `utm_content=kurucu_profili`
- Reklam: `utm_source=linkedin&utm_medium=paid_social&utm_campaign=2025_q2_vaka_calismasi&utm_content=tek_gorsel_a`

Bu ayrım sayesinde, kurucunun kişisel profilinden gelen trafiğin şirket sayfasına kıyasla ne kadar nitelikli lead getirdiğini görebilirsiniz. B2B'de bu fark çoğu zaman şaşırtıcıdır. LinkedIn içerik ve etkileşim stratejinizi profesyonel olarak yönetmek isterseniz [B2B LinkedIn ve Instagram yönetimi yapan Social Media Corner](https://socialmediacorner.co) bu konuda destek verebilir.

### Outbound e-posta

Outbound e-postalarda UTM kullanırken dikkatli olun: Soğuk e-postada çok sayıda takip parametresi içeren uzun bağlantılar spam filtrelerini tetikleyebilir ve alıcıda güvensizlik yaratabilir. Pratik çözüm, kısa ve markalı bir alan adı altında yönlendirme kullanmaktır.

- `utm_source=apollo&utm_medium=email&utm_campaign=2025_05_uretim_sektoru&utm_content=adim_2`

`utm_content` ile sekansın kaçıncı adımındaki e-postanın tıklama getirdiğini görürsünüz. Lead listesini ve sekansları [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi bir prospecting aracında yönetiyorsanız, araç içindeki yanıt verilerini sitenizdeki UTM verisiyle birleştirerek hem cevap hem de site içi davranışı tek tabloda okuyabilirsiniz.

### Fuar ve basılı materyal

- Stand QR kodu: `utm_source=fuar_adi_2025&utm_medium=qr&utm_campaign=2025_fuar&utm_content=stand_afisi`
- Broşür QR kodu: aynı kampanya, `utm_content=brosur`

Stand afişindeki QR ile broşürdeki QR'ı ayırmak, bir sonraki fuarda baskı bütçesini nereye ayıracağınızı söyler.

### WhatsApp ve birebir mesajlar

Satış temsilcilerinin WhatsApp veya LinkedIn DM ile paylaştığı bağlantılar da etiketlenebilir: `utm_source=whatsapp&utm_medium=messaging&utm_campaign=temsilci_paylasim&utm_content=ahmet` gibi. Temsilci bazında `utm_content` kullanmak, hangi temsilcinin paylaştığı içeriklerin geri dönüş getirdiğini gösterir.

### Influencer ve iş ortakları

Her influencer veya iş ortağına özel bağlantı vermek, işbirliğinin gerçek katkısını ölçmenin tek güvenilir yoludur: `utm_source=ortak_adi&utm_medium=referral&utm_campaign=2025_q3_ortaklik`. B2B influencer işbirliklerini planlıyorsanız [influencer pazarlama platformu Brand Corner](https://www.brandcorner.co) üzerinden kampanyaları kurgulayıp her içerik üreticisinin bağlantısını ayrı ayrı takip edebilirsiniz.

### E-posta imzası

Çoğu zaman unutulur ama ekibinizin günde gönderdiği yüzlerce e-postanın imzasındaki bağlantı sürekli bir trafik kaynağıdır: `utm_source=eposta_imzasi&utm_medium=email&utm_campaign=evergreen`.

## n8n ile UTM verisini nasıl otomatikleştirebilirsiniz?

Form aracınız ile CRM'iniz arasında yerel bir entegrasyon yoksa veya veriyi işlemeniz gerekiyorsa, n8n gibi açık kaynaklı bir otomasyon aracı işi kolaylaştırır. Tipik bir akış şöyle kurulur:

1. **Webhook tetikleyici:** Form gönderildiğinde tüm alanlar (UTM dahil) n8n'e gelir.
2. **Temizleme adımı:** Değerler küçük harfe çevrilir, boşluklar alt çizgiye dönüştürülür. Böylece biri kuralı bozsa bile CRM'e temiz veri gider.
3. **Boş değer kontrolü:** UTM yoksa, referrer bilgisine bakılarak kaynak `direct` veya `organic_search` olarak atanır.
4. **Eşleştirme tablosu:** Google Sheets'teki UTM tablonuzdan kampanya adına karşılık gelen bütçe sahibi, kanal grubu gibi ek bilgiler çekilir.
5. **CRM'e yazma:** Kişi zaten varsa ilk temas alanlarına dokunulmaz, yalnızca son temas alanları güncellenir; yeni kişiyse her ikisi de doldurulur.
6. **Bildirim:** Belirli kampanyalardan gelen lead'ler (örneğin demo talebi) satış ekibinin Slack veya e-posta kanalına anında düşer.

Bu akışa lead zenginleştirme ve skorlama adımları da eklenebilir. Örneğin outbound kampanyasından gelen ve hedef sektördeki bir şirkete ait lead daha yüksek öncelik alabilir.

## Lead kaynağını gelire nasıl bağlarsınız?

UTM'nin asıl getirisi, kaynak verisini maliyet ve dönüşüm verisiyle birleştirdiğinizde ortaya çıkar. Basit bir örnek üzerinden gidelim (rakamlar tamamen örnek amaçlıdır):

| Kaynak | Aylık harcama | Lead | Nitelikli lead | Kazanılan fırsat |
|---|---|---|---|---|
| LinkedIn reklam | 30.000 TL | 20 | 6 | 1 |
| Outbound e-posta | 15.000 TL | 10 | 7 | 2 |
| Bülten sponsorluğu | 12.000 TL | 8 | 1 | 0 |

Bu tabloda LinkedIn reklamının lead başı maliyeti 1.500 TL, outbound e-postanın 1.500 TL, bültenin 1.500 TL'dir. Yalnızca lead başı maliyete bakan biri üç kanalı eşit görür. Oysa nitelikli lead başı maliyete bakıldığında tablo tamamen değişir: LinkedIn 5.000 TL, outbound yaklaşık 2.140 TL, bülten 12.000 TL. Kazanılan fırsat düzeyinde fark daha da açılır. Bu hesaplamayı doğru yapmak için [B2B lead maliyetinin (CPL) nasıl hesaplandığını anlattığımız rehbere](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) göz atabilirsiniz.

Aynı mantıkla huni aşamaları arasındaki geçiş oranlarını kaynak bazında izlemek, hangi kanalın "hacim", hangisinin "kalite" getirdiğini gösterir. Bu analiz için [B2B satış hunisi dönüşüm oranları rehberimiz](/blog/b2b-satis-hunisi-donusum-oranlari) iyi bir başlangıç noktasıdır.

**Pratik ipucu:** B2B satış döngüleri genellikle uzundur. Bir kanalın gelir katkısını değerlendirmek için en az bir satış döngüsü kadar beklemeden kanal kapatma kararı vermeyin. Satış döngünüz 90 günse, ilk ayın verisine bakıp bir kanalı "işe yaramıyor" diye kesmek erken olur.

## En sık yapılan UTM hataları nelerdir?

- **Site içi bağlantılara UTM eklemek.** Kendi sitenizin bir sayfasından diğerine verdiğiniz bağlantıya UTM koymak, GA4'te oturumu böler ve asıl kaynağı siler. UTM yalnızca dış kaynaklardan gelen bağlantılarda kullanılır.
- **Yönlendirmelerde parametre kaybı.** Bazı yönlendirme kuralları veya `http`'den `https`'e geçiş, URL'deki parametreleri düşürebilir. Her yeni kampanya bağlantısını yayına almadan önce tarayıcıda açıp adres çubuğunda UTM'nin korunduğunu kontrol edin.
- **Google Ads'te otomatik etiketlemeyle çakışma.** Google Ads otomatik etiketleme (gclid) açıksa GA4 kaynak bilgisini zaten alır. Manuel UTM eklemek istiyorsanız iki yöntemin birlikte nasıl davrandığını test edin.
- **Tutarsız adlandırma.** Yukarıda anlattığımız gibi, `Linkedin`, `linkedin` ve `linkedIn` raporda üç ayrı satır demektir.
- **Kaynak verisinin fırsata taşınmaması.** Lead'de kalan UTM verisi, gelir raporunda görünmez.
- **Satış ekibinin elle değiştirmesi.** "Bu müşteri aslında beni fuarda tanıdı" diyerek temsilcinin kaynak alanını değiştirmesi veriyi bozar. Bunun yerine ayrı bir "Satışçının beyan ettiği kaynak" alanı açın; otomatik veriyle beyan edilen veriyi karşılaştırmak da ayrıca öğreticidir.
- **Formda "Bizi nereden duydunuz?" sorusunu tamamen kaldırmak.** UTM ile kişinin beyanı birbirinin alternatifi değil, tamamlayıcısıdır. Podcast, kulaktan kulağa tavsiye veya bir yapay zekâ asistanının önerisi gibi kaynaklar UTM'ye yansımaz; açık uçlu bir soru bunları yakalar.

## Çerez kısıtlamaları ve KVKK UTM takibini nasıl etkiler?

UTM parametrelerinin kendisi kişisel veri içermez; yalnızca kampanya bilgisidir. Bu nedenle URL'ye asla e-posta adresi, telefon numarası veya isim gibi kişisel bilgiler koymayın. Bu hem KVKK açısından risklidir hem de bu verilerin analiz araçlarına sızmasına yol açar.

Öte yandan, UTM değerlerini sayfalar arasında taşımak için kullandığınız çerez veya localStorage, sitenizin çerez politikası ve onay mekanizmasıyla uyumlu olmalıdır. Ziyaretçi analitik çerezleri reddederse GA4'teki verileriniz eksik kalabilir. Bu yüzden form gönderimi anında yakalanan UTM verisini CRM'de saklamak, yalnızca analiz aracına güvenmekten daha sağlam bir yaklaşımdır. Konunun daha geniş çerçevesi için [çerezsiz dünyada B2B lead toplama rehberimizi](/blog/cerezsiz-dunyada-b2b-lead-toplama) okuyabilirsiniz. Hukuki detaylar için kendi hukuk danışmanınızın görüşünü almanızı öneririz.

## Maliyeti ne kadar?

UTM takibinin yazılım maliyeti çoğu KOBİ için sıfıra yakındır:

- **GA4:** Ücretsiz.
- **UTM üretici tablo:** Google Sheets ile ücretsiz.
- **Gizli form alanları:** Çoğu form aracının ücretsiz veya giriş seviyesi planında bulunur.
- **CRM özel alanları:** HubSpot, Pipedrive ve Zoho'nun temel planlarında özel alan oluşturulabilir; plan sınırlarını kendi aboneliğinizde kontrol edin.
- **n8n:** Kendi sunucunuzda barındırılan sürüm ücretsizdir; bulut sürümü ise kullanıma göre ücretlendirilir.

Asıl maliyet zamandır. Kurulum, sitenizin yapısına bağlı olarak bir geliştirici için birkaç saat ile birkaç gün arasında sürer. Adlandırma kuralının oturması ve ekibin alışması ise genellikle bir ila iki ay alır. Bu yatırımın karşılığı, her ay bütçenizi hangi kanala yönlendireceğinize dair veriye dayalı bir karar verebilmektir.

## Sık sorulan sorular

### UTM parametreleri SEO'ya zarar verir mi?

Doğru kullanıldığında hayır. UTM'li bağlantılar dış kanallarda paylaşıldığı sürece arama motoru sıralamasını olumsuz etkilemez. Sayfalarınızda canonical etiketinin UTM'siz ana URL'yi göstermesi, olası yinelenen içerik sorunlarını önler.

### Her bağlantıya beş parametrenin hepsini eklemek zorunda mıyım?

Hayır. `utm_source`, `utm_medium` ve `utm_campaign` pratikte zorunludur; `utm_content` ve `utm_term` yalnızca varyasyonları veya segmentleri ayırmanız gerektiğinde kullanılır. Gereksiz parametre eklemek bağlantıyı uzatır ve hata riskini artırır.

### UTM verisi CRM'e gelmiyorsa ilk neyi kontrol etmeliyim?

Önce formun gizli alanlarının gerçekten dolup dolmadığını tarayıcının geliştirici araçlarıyla kontrol edin. Ardından ziyaretçinin formu UTM'nin geldiği sayfadan farklı bir sayfada doldurup doldurmadığına ve değerlerin oturum boyunca saklanıp saklanmadığına bakın. Son olarak form aracı ile CRM arasındaki alan eşleştirmesini doğrulayın.

### İlk temas mı son temas mı daha önemli?

İkisi farklı soruları cevaplar. İlk temas, şirketinizi kimlerin keşfettirdiğini; son temas ise kararı neyin tetiklediğini gösterir. B2B'de satış döngüsü uzun olduğu için her ikisini ayrı alanlarda saklayıp birlikte değerlendirmek en sağlıklı yaklaşımdır.

## Sonuç

UTM parametreleri ile lead kaynağı takibi, KOBİ'lerin pazarlama bütçesini tahminden veriye taşımasının en düşük maliyetli yoludur. Başarının anahtarı teknolojiden çok disiplindir: küçük harfli ve Türkçe karaktersiz tutarlı bir adlandırma kuralı, formlarda gizli alanlar, ilk ve son temasın ayrı saklanması ve kaynak bilgisinin lead'den fırsata kadar taşınması. Bu temeller oturduğunda, aylık raporunuz "kaç lead geldi" sorusundan "hangi kanal gelir getirdi" sorusuna geçer ve bütçe kararlarınız netleşir.

Lead kaynağı takibini CRM'inize entegre etmek, n8n ile otomatikleştirmek veya kanal bazlı büyüme stratejinizi birlikte kurgulamak isterseniz [Corner Group ekibiyle iletişime geçin](/iletisim); şirketinizin yapısına uygun bir takip sistemini birlikte tasarlayalım.
