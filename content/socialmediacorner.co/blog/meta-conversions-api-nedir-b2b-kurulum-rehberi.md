---
title: "Meta Conversions API Nedir? B2B Kurulum Rehberi"
description: "Meta Conversions API kurulumunu adım adım anlatıyoruz; tarayıcı kısıtlamalarında kaybolan B2B dönüşümlerini nasıl geri kazanacağınızı gösterir."
date: "2026-12-04"
category: "Ölçümleme"
image: "https://images.pexels.com/photos/8069509/pexels-photo-8069509.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Meta Conversions API Nedir? B2B Kurulum Rehberi"
alt: "meta-conversions-api-b2b-setup-guide"
---

Meta Conversions API (CAPI), web sitenizde, CRM'inizde veya satış sisteminizde gerçekleşen dönüşümleri tarayıcı yerine **doğrudan sunucunuzdan Meta'ya gönderen** bir ölçümleme altyapısıdır. Meta Pixel'i tamamlar ve reklam engelleyiciler, çerez kısıtlamaları ya da tarayıcı gizlilik ayarları yüzünden kaybolan dönüşüm verisinin önemli bir kısmını geri kazanmanızı sağlar. B2B şirketler için asıl değeri ise form doldurmanın ötesine geçmesidir: satış ekibinizin CRM'de "nitelikli lead", "toplantı yapıldı" ya da "teklif verildi" olarak işaretlediği aşamaları Meta'ya geri besleyerek algoritmanın **gerçekten satışa dönüşen kişileri** bulmasını sağlar.

Satış döngüsü haftalar, hatta aylar süren ve tek bir müşterinin değeri yüksek olan B2B şirketlerde Meta reklamlarının en büyük sorunu genellikle bütçe değildir. Asıl sorun, algoritmanın yanlış sinyalle beslenmesidir. Kampanya ucuz form dolduranları bulmayı öğrenir, satış ekibi ise "gelen lead'lerin yarısı öğrenci ya da rakip" diye şikâyet eder. Bu rehberde Conversions API'nin ne olduğunu, B2B şirketlerin hangi olayları göndermesi gerektiğini, kurulum seçeneklerini, adım adım kurulumu ve sonrasında başarının nasıl ölçüleceğini anlatıyoruz.

## Meta Conversions API tam olarak ne yapar?

Klasik ölçümlemede Meta Pixel, ziyaretçinin tarayıcısında çalışan bir JavaScript kodudur. Kullanıcı formu gönderdiğinde Pixel bu bilgiyi tarayıcıdan Meta'ya iletir. Conversions API ise aynı bilgiyi **sizin sunucunuzdan** Meta'nın sunucusuna gönderir. Aradaki fark teknik gibi görünse de sonuçları ciddidir:

- **Tarayıcıya bağımlılık azalır.** Reklam engelleyici, Safari'nin akıllı takip önleme özelliği ya da kısıtlanmış çerezler sunucudan giden veriyi engelleyemez.
- **Web sitesi dışındaki olaylar da gönderilebilir.** Telefonla gelen bir talep, CRM'de değişen bir lead durumu ya da imzalanan bir sözleşme Pixel'in hiçbir zaman göremeyeceği olaylardır. CAPI bunları iletebilir.
- **Daha zengin eşleştirme verisi gönderilebilir.** E-posta, telefon, şirketinizin kendi müşteri kimliği (external_id) gibi bilgiler SHA-256 ile şifrelenerek (hash) gönderilir ve Meta bunları kullanıcı hesaplarıyla eşleştirir.
- **Veri üzerinde kontrol sizde kalır.** Hangi olayın, hangi parametreyle, ne zaman gönderileceğine siz karar verirsiniz.

Meta, CAPI'yi Pixel'in yerine geçen bir araç olarak değil, onunla **birlikte** çalışan bir araç olarak konumlandırır. Önerilen yapı, aynı olayların hem Pixel hem de CAPI üzerinden gönderilmesi ve Meta'nın bunları tekilleştirmesidir. Bu yapıya "yedekli kurulum" (redundant setup) denir.

## Pixel zaten kuruluysa neden Conversions API'ye ihtiyaç var?

B2B tarafında bu soruyu sık duyuyoruz. Cevap, B2B kitlenin ve satış sürecinin yapısında yatıyor.

**Birincisi, B2B ziyaretçileri tarayıcı kısıtlamalarına daha açıktır.** Kurumsal ağlarda çalışan kullanıcılar çoğunlukla güvenlik duvarları, kurumsal tarayıcı politikaları ve reklam engelleyicilerle korunur. Karar vericilerin önemli bir kısmı iPhone ve Safari kullanır. Bu da Pixel'in kaçırdığı dönüşüm oranını B2C'ye göre artırabilir.

**İkincisi, hacim düşük olduğu için her dönüşüm değerlidir.** Bir e-ticaret sitesi günde yüzlerce satış alırken, bir B2B yazılım şirketi ayda 40-60 demo talebi alıyor olabilir. Bu 50 dönüşümden 10 tanesinin kaybolması, algoritmanın öğrenme sürecini doğrudan sekteye uğratır. Meta, bir reklam setinin öğrenme aşamasından çıkması için genel olarak haftada yaklaşık 50 optimizasyon olayı gerektiğini belirtir. Düşük hacimli B2B hesaplarda kaybolan her sinyal bu eşiği biraz daha uzaklaştırır.

**Üçüncüsü ve en önemlisi, form doldurmak satış demek değildir.** Pixel yalnızca "Lead" olayını görür. Hangi lead'in nitelikli olduğunu, hangisinin satış görüşmesine dönüştüğünü bilmez. CAPI ile CRM'inizdeki ileri aşamaları Meta'ya göndererek kampanyayı doğrudan "nitelikli lead" ya da "satış fırsatı" için optimize edebilirsiniz.

## B2B şirketler hangi olayları göndermeli?

Kurulumdan önce verilecek en kritik karar, hangi olayların ölçüleceğidir. Her şeyi göndermek yerine satış hunisini temsil eden net bir olay haritası çıkarın. Tipik bir B2B yapısı şöyle görünür:

1. **PageView ve ViewContent:** Fiyatlandırma sayfası, vaka çalışması veya çözüm sayfası görüntülemeleri. Yeniden hedefleme kitleleri için kullanışlıdır.
2. **Lead:** Demo talebi, iletişim formu, e-kitap indirme. Ancak e-kitap indirmeyle demo talebini aynı olay altında toplamayın; ya farklı olay adları kullanın ya da `content_name` parametresiyle ayırın.
3. **CompleteRegistration:** Ücretsiz deneme veya webinar kaydı.
4. **Schedule:** Takvim aracıyla planlanan toplantı.
5. **Özel CRM olayları:** "MQL", "SQL", "Fırsat açıldı", "Teklif gönderildi", "Kazanıldı" gibi aşamalar. Bunlar CRM'den sunucu tarafında gönderilir ve `action_source` değeri genellikle `system_generated` ya da `crm` olarak ayarlanır.

Pratik bir kural: Kampanyayı optimize edeceğiniz olayın **yeterli hacme** sahip olması gerekir. Ayda 5 "kazanıldı" olayınız varsa bu olay için optimizasyon yapmak gerçekçi değildir. Bunun yerine ayda birkaç düzine gerçekleşen "SQL" veya "toplantı yapıldı" aşaması çoğu zaman en dengeli seçimdir.

## Kurulum öncesi hazırlık listesi

Teknik kuruluma geçmeden önce şu altyapının hazır olduğundan emin olun:

- **Meta Business Manager hesabı ve doğru yetkiler.** Pixel'in (Meta artık "veri kümesi" yani dataset terimini de kullanıyor) işletme hesabınıza ait olması ve erişim belirteci oluşturabilecek yetkiye sahip olmanız gerekir. Bu yapı henüz düzgün kurulu değilse önce [Meta Business Manager kurulumunu adım adım](/blog/meta-business-manager-nasil-kurulur) tamamlayın.
- **Doğrulanmış alan adı.** Business Manager'da alan adı doğrulaması yapılmış olmalı.
- **Çalışan bir Meta Pixel.** CAPI, Pixel ile aynı veri kümesine bağlanır.
- **Olay haritası dokümanı.** Hangi olay, hangi sayfada veya sistemde, hangi parametrelerle tetiklenecek; bunu bir tabloya yazın.
- **Rıza yönetimi altyapısı.** Çerez onay aracınızın hangi durumda hangi olayların gönderilmesine izin verdiğini netleştirin.
- **Teknik sorumlu.** Yazılımcı, ajans veya iç ekipten bir kişi. CAPI kurulumu pazarlama ekibinin tek başına bitirebileceği bir iş değildir.

## Hangi kurulum yöntemini seçmelisiniz?

Meta Conversions API'yi kurmanın dört temel yolu vardır. Doğru seçim; teknik kaynağınıza, kullandığınız web altyapısına ve CRM entegrasyonu ihtiyacınıza bağlıdır.

### Partner entegrasyonu

WordPress, HubSpot, Shopify gibi platformların bir kısmı Meta ile hazır CAPI entegrasyonu sunar. Events Manager içinden birkaç tıklamayla bağlantı kurulur. **Avantajı** hızdır; çoğu zaman bir gün içinde çalışır hâle gelir. **Dezavantajı** esnekliğin sınırlı olmasıdır. Özel CRM aşamaları göndermek veya parametreleri detaylı kontrol etmek genellikle mümkün olmaz. Kurumsal web sitesi WordPress üzerinde olan ve yalnızca form dönüşümlerini sağlamlaştırmak isteyen küçük B2B ekipleri için iyi bir başlangıçtır.

### Conversions API Gateway

Meta'nın sunduğu, sizin bulut hesabınızda (örneğin AWS veya Google Cloud) çalışan hazır bir sunucu çözümüdür. Kod yazmadan, Pixel'in gönderdiği olayları sunucu üzerinden de iletir. **Avantajı** teknik bilgi gereksiniminin düşük olmasıdır. **Dezavantajı** yalnızca web olaylarını kapsaması ve CRM aşamaları için tek başına yeterli olmamasıdır.

### Sunucu taraflı Google Tag Manager (sGTM)

Zaten Google Tag Manager kullanıyorsanız ve GA4 ile Meta'yı aynı veri akışından beslemek istiyorsanız en mantıklı seçenek genellikle budur. Web GTM konteyneri olayları sunucu konteynerine gönderir, sunucu konteyneri de bunları Meta'ya, GA4'e ve diğer platformlara dağıtır. **Avantajı** tek bir merkezden tüm platformları yönetmektir. **Dezavantajı** kurulumunun ve bakımının teknik bilgi gerektirmesidir.

### Doğrudan API entegrasyonu

Yazılım ekibinizin, kendi sunucunuzdan Meta Graph API'ye doğrudan HTTP istekleri göndermesidir. **En esnek** yöntem budur. Özellikle CRM'deki aşama değişikliklerini göndermek, özel bir müşteri portalındaki olayları ölçmek veya birden fazla sistemi bağlamak için idealdir. Dezavantajı geliştirme süresidir.

**Önerimiz:** Çoğu B2B şirket için en iyi sonuç hibrit bir yapıdan gelir. Web olayları için sGTM veya Gateway, CRM aşamaları için ise doğrudan API entegrasyonu ya da CRM'in kendi Meta entegrasyonu.

## Meta Conversions API adım adım nasıl kurulur?

Aşağıdaki adımlar doğrudan entegrasyon ve sGTM senaryolarında ortak olan temel akışı anlatır.

1. **Events Manager'a girin.** Business Manager üzerinden Events Manager'ı açın ve CAPI'yi bağlayacağınız veri kümesini (Pixel) seçin.
2. **Erişim belirteci oluşturun.** Veri kümesinin "Ayarlar" sekmesinde Conversions API bölümünü bulun ve "Erişim belirteci oluştur" seçeneğini kullanın. Bu belirteci bir parola gibi saklayın; kod deposuna düz metin olarak yazmayın, ortam değişkeni veya gizli anahtar yöneticisi kullanın.
3. **Veri kümesi kimliğini not edin.** Pixel ID, isteklerin gönderileceği uç noktada kullanılır.
4. **Olay yapısını hazırlayın.** Her olay şu temel alanları içermelidir:
   - `event_name` (ör. Lead)
   - `event_time` (Unix zaman damgası, saniye cinsinden)
   - `event_id` (tekilleştirme için benzersiz kimlik)
   - `action_source` (web olayları için `website`)
   - `event_source_url` (olayın gerçekleştiği sayfa)
   - `user_data` (hash'lenmiş e-posta, telefon, ad, soyad, external_id ile hash'lenmeyen IP adresi, user agent, `fbc` ve `fbp` çerez değerleri)
   - `custom_data` (form türü, içerik adı, tahmini değer gibi ek bilgiler)
5. **Kullanıcı verisini normalize edip hash'leyin.** E-posta adresleri küçük harfe çevrilmeli, baştaki ve sondaki boşluklar silinmeli; telefon numaraları ülke koduyla birlikte, yalnızca rakamlardan oluşacak şekilde düzenlenmelidir (ör. 905321234567). Ardından SHA-256 ile hash'lenmelidir. IP adresi ve user agent hash'lenmez.
6. **fbc ve fbp değerlerini yakalayın.** `_fbp` çerezi Pixel tarafından oluşturulur. `_fbc` ise reklam tıklamasındaki `fbclid` parametresinden türetilir. Form gönderiminde bu değerleri gizli alanlarla sunucuya taşıyın. Eşleşme kalitesi üzerinde ciddi etkileri vardır.
7. **Test olay kodu ile deneme yapın.** Events Manager'daki "Olayları Test Et" sekmesinden bir test kodu alın ve isteklerinize `test_event_code` olarak ekleyin. Olaylar birkaç saniye içinde ekranda görünmelidir.
8. **Tekilleştirmeyi doğrulayın.** Aynı olayın hem tarayıcıdan hem sunucudan geldiğini ve Meta'nın bunları tek olay olarak saydığını kontrol edin (bir sonraki bölümde detaylandırıyoruz).
9. **Canlıya alın ve 48-72 saat izleyin.** Test kodunu kaldırın, Events Manager'daki "Genel Bakış" ve "Tanılama" sekmelerini birkaç gün boyunca takip edin.
10. **Olay Eşleştirme Kalitesi'ni kontrol edin.** Her olay için Meta'nın verdiği 10 üzerinden puanı inceleyin ve iyileştirme önerilerini uygulayın.

### Örnek senaryo

Kurumsal eğitim hizmeti satan bir şirket düşünün. Web sitesinde "Teklif Al" formu var. Kullanıcı formu gönderdiğinde:

- Tarayıcıdaki Pixel `Lead` olayını `event_id: "lead_8f3k2"` ile gönderir.
- Form verisi sunucuya ulaştığında sunucu da aynı `event_id` ile, hash'lenmiş e-posta, telefon, şirket içi lead kimliği ve fbc/fbp değerleriyle birlikte `Lead` olayını CAPI üzerinden gönderir.
- Meta iki olayı eşleştirir, bir dönüşüm sayar ama sunucudan gelen zengin kullanıcı verisini eşleştirme için kullanır.
- İki hafta sonra satış temsilcisi bu lead'i CRM'de "SQL" olarak işaretler. CRM, aynı external_id ve e-posta hash'iyle `SQL` adlı özel olayı Meta'ya gönderir.

Bu yapı sayesinde kampanya bir süre sonra "form dolduran" kişileri değil, "SQL olan" kişilere benzeyen kullanıcıları bulmaya yönelir.

## Tekilleştirme (deduplication) neden bu kadar önemli?

Yedekli kurulumda aynı olay iki kez gönderildiği için tekilleştirme yapılmazsa dönüşümler şişer. 30 demo talebiniz raporlarda 55-60 olarak görünür; maliyet hesaplarınız ve optimizasyon tamamen bozulur.

Meta tekilleştirmeyi iki alan üzerinden yapar:

- **event_name:** Her iki kaynakta da birebir aynı olmalı. Tarayıcıda "Lead", sunucuda "lead" yazarsanız eşleşmez.
- **event_id:** Her iki kaynakta da aynı benzersiz değer olmalı. Bu değer genellikle tarayıcıda oluşturulur, Pixel çağrısına eklenir ve gizli bir form alanıyla sunucuya taşınır.

Meta, iki kaynaktan gelen aynı olayları belirli bir zaman penceresi içinde (genel olarak 48 saat) eşleştirir. Kontrol için Events Manager'da ilgili olayın detayına girin; "Tekilleştirme" bölümünde tarayıcı ve sunucu olaylarının ne kadarının eşleştiğini görebilirsiniz.

## Olay Eşleştirme Kalitesi nasıl artırılır?

Olay Eşleştirme Kalitesi (Event Match Quality, EMQ), gönderdiğiniz kullanıcı verisinin Meta hesaplarıyla ne kadar iyi eşleştiğini 0-10 arasında puanlar. Puan yükseldikçe atfedilen dönüşüm sayısı ve hedefleme verimliliği artar. Genel olarak 6 ve üzeri iyi, 8 ve üzeri çok iyi kabul edilir.

B2B'de EMQ'yu yükseltmek için:

- **E-posta adresini her olayda gönderin.** Form olaylarında zaten elinizde vardır; mutlaka hash'leyip ekleyin.
- **Telefonu doğru formatta gönderin.** Türkiye için başında 90 olacak şekilde, boşluksuz ve sembolsüz.
- **fbc değerini kaçırmayın.** Reklam tıklamasından gelen kullanıcılarda en güçlü eşleştirme sinyallerinden biridir. fbclid parametresini sayfa yüklendiğinde yakalayıp form gönderimine kadar taşıyın.
- **external_id kullanın.** CRM'deki lead veya kişi kimliğinizi hash'leyerek gönderin. Böylece sonraki CRM olaylarında da aynı kişiyi tanımlayabilirsiniz.
- **IP ve user agent'ı sunucu tarafında doğru alın.** Proxy veya CDN arkasındaysanız gerçek kullanıcı IP'si yerine sunucu IP'sini göndermediğinizden emin olun.

Bir not: B2B kullanıcılarının önemli bir kısmı formlara iş e-postasıyla kayıt olur, ancak Meta hesaplarını kişisel e-postalarıyla açmıştır. Bu durum e-posta eşleşmesini zayıflatır. Telefon, fbc ve fbp gibi ek sinyallerin B2B'de bu yüzden daha da önemli olduğunu unutmayın.

## CRM verisini Meta'ya geri beslemek: B2B'nin asıl kazancı

Conversions API'nin B2B şirketler için en değerli kullanımı, satış hunisinin alt aşamalarını reklam platformuna geri göndermektir. Meta'nın eski Offline Conversions API'si Conversions API çatısı altına taşındı; artık mağaza, telefon ve CRM olayları da aynı altyapıyla gönderiliyor.

İki temel senaryo vardır:

**1. Meta Lead Ads (anında formlar) kullanıyorsanız:** Meta'nın "Dönüşüm Lead'leri" (Conversion Leads) optimizasyonu, CRM'inizden lead aşaması güncellemelerini almanızı ve kampanyayı daha nitelikli lead'ler için optimize etmenizi sağlar. Burada kritik alan, Meta'nın her lead için oluşturduğu `lead_id` değeridir. Bu kimliği CRM'de saklayın ve aşama değiştiğinde olayla birlikte geri gönderin.

**2. Web sitesi formları kullanıyorsanız:** Form gönderiminde e-posta, telefon, fbc ve external_id'yi CRM'e kaydedin. Lead aşaması değiştiğinde bu verilerle özel bir olay gönderin. Ardından bu olay için özel dönüşüm oluşturup kampanyalarınızı buna göre optimize edin veya en azından raporlamada kullanın.

Uygulamada dikkat edilmesi gerekenler:

- **Zamanlama:** Web olayları için Meta, olayın en geç 7 gün içinde gönderilmesini bekler. CRM aşamaları daha uzun sürebileceği için hangi aşamanın bu pencereye sığdığını kontrol edin; Lead Ads tarafındaki CRM entegrasyonunun kendi kuralları vardır, kurulum sırasında Meta'nın güncel dokümantasyonunu esas alın.
- **Aşama tanımları:** "MQL" ve "SQL" kavramlarını pazarlama ve satış ekibiyle birlikte netleştirin. Belirsiz aşama tanımları algoritmaya tutarsız sinyal gönderir.
- **Satış ekibinin disiplini:** CRM'de lead durumları düzenli güncellenmiyorsa CAPI de çalışmaz. Entegrasyon kadar süreç tasarımı da önemlidir.

Lead'lerin satış sürecinde nasıl ele alındığı, CRM verisinin kalitesini doğrudan belirler. Satış hunisi ve lead nitelendirme süreçlerini veri odaklı kurmak isteyen ekipler için [Sales Corner'ın veri odaklı B2B satış ve lead generation yaklaşımı](https://salescorner.co) bu tarafı güçlendirmek açısından iyi bir tamamlayıcıdır.

## KVKK ve kullanıcı rızası nasıl yönetilir?

Conversions API'nin sunucu tarafında çalışması, kişisel veri mevzuatını atlatmanın bir yolu değildir. Türkiye'de KVKK, Avrupa'daki kullanıcılar için GDPR kapsamında şu noktalara dikkat edin:

- **Aydınlatma metni ve çerez politikanızı güncelleyin.** Meta'ya sunucu tarafında veri aktarıldığını açıkça belirtin.
- **Rıza yönetimini sunucu tarafına taşıyın.** Kullanıcı pazarlama çerezlerini reddettiyse, tarayıcıdaki Pixel'i durdurduğunuz gibi sunucudan giden olayları da durdurun veya kişisel veri içermeyecek şekilde sınırlayın.
- **Yurt dışına veri aktarımı hükümlerini değerlendirin.** Meta'ya aktarılan verinin hukuki dayanağını hukuk danışmanınızla netleştirin.
- **Hash'lemenin anonimleştirme olmadığını bilin.** SHA-256 ile hash'lenmiş e-posta hâlâ kişisel veri sayılabilir; bu nedenle aynı özenle ele alın.

## Meta Conversions API'nin maliyeti ne kadar?

Meta, Conversions API için **ücret almaz**. Maliyet, kurulum yöntemine göre altyapı ve iş gücünden doğar:

- **Partner entegrasyonu:** Genellikle ek altyapı maliyeti yoktur. Kurulum süresi birkaç saatten bir güne kadar değişir.
- **Conversions API Gateway:** Kendi bulut hesabınızda çalıştığı için aylık bir sunucu maliyeti oluşur. Trafik hacmine göre değişir; düşük ve orta trafikli B2B siteleri için genellikle yönetilebilir düzeydedir.
- **Sunucu taraflı GTM:** Google Cloud veya üçüncü taraf barındırma hizmetleri üzerinden aylık sunucu maliyeti vardır. Kurulum ve yapılandırma birkaç günlük teknik iş gerektirebilir.
- **Doğrudan entegrasyon:** Altyapı maliyeti çoğu zaman mevcut sunucularınızla karşılanır, ancak geliştirme süresi daha uzundur. CRM entegrasyonu dahil edildiğinde birkaç haftalık bir proje olabilir.

Bütçe planlarken yalnızca kurulumu değil, **bakımı** da hesaba katın. Web sitesindeki bir form değişikliği, CRM'deki bir alan güncellemesi veya Meta'nın API sürüm değişiklikleri entegrasyonu bozabilir. Üç ayda bir düzenli kontrol yapmak iyi bir alışkanlıktır.

## En sık yapılan hatalar nelerdir?

Sahada en çok karşılaştığımız hatalar şunlar:

1. **event_id'yi atlamak:** Dönüşümlerin iki katına çıkmasının bir numaralı nedeni.
2. **Hash'lemeden önce normalize etmemek:** "Ahmet@Firma.com " ile "ahmet@firma.com" farklı hash'ler üretir ve eşleşmez.
3. **Telefonu ülke kodu olmadan göndermek:** 05321234567 yerine 905321234567 kullanılmalı.
4. **Test kodunu canlıda unutmak:** Test olay kodu takılı kalırsa olaylar canlı veriye düzgün yansımayabilir.
5. **Her şeyi "Lead" olarak göndermek:** Bülten aboneliği ile demo talebini aynı olayla göndermek, algoritmaya en düşük değerli dönüşümü öğretir.
6. **Sunucu IP'sini kullanıcı IP'si sanmak:** CDN veya yük dengeleyici arkasındaki sitelerde yaygın bir sorundur ve eşleşme kalitesini düşürür.
7. **CRM olaylarını kurup kampanyayı değiştirmemek:** Veri akıyor ama kampanyalar hâlâ "Lead" için optimize ediliyor. Kazanımın gerçekleşmesi için optimizasyon hedefini de güncellemek gerekir.

## Kurulumun başarılı olduğunu nasıl anlarsınız?

Kurulumdan sonraki 2-4 hafta içinde şu göstergeleri takip edin:

- **Olay Eşleştirme Kalitesi:** Ana dönüşüm olaylarınızda 6'nın üzerine çıkmalı.
- **Tekilleştirme oranı:** Tarayıcı ve sunucu olaylarının büyük çoğunluğu eşleşmeli.
- **Ek dönüşüm görünürlüğü:** Events Manager, CAPI sayesinde ek olarak raporlanan dönüşümler hakkında tahmini bilgi sunar. Bu rakamı takip edin.
- **Lead kalitesi:** Kampanya CRM aşamasına göre optimize edildiyse, birkaç hafta içinde lead başına maliyet artabilir ama SQL başına maliyetin düşmesi beklenir. Asıl başarı ölçütü budur.
- **Platformlar arası tutarlılık:** Meta'nın raporladığı dönüşümleri CRM ve analitik aracınızla karşılaştırın. Bunun için [GA4'te sosyal medya dönüşümlerini izleme](/blog/ga4-sosyal-medya-donusumleri-nasil-izlenir) rehberimizdeki kurguyu kullanabilir, trafik kaynaklarını [UTM parametreleriyle sosyal medya trafiğini ölçme](/blog/utm-parametreleri-sosyal-medya-trafigi-olcumu) yaklaşımıyla netleştirebilirsiniz.

Unutmayın: Meta'nın raporladığı rakamlar Meta'nın kendi atıf modeline göre hesaplanır ve CRM'inizle birebir eşleşmez. Kanallar arası katkıyı doğru yorumlamak için [B2B sosyal medyada atıf ölçümü](/blog/b2b-sosyal-medya-atif-attribution-nasil-olculur) konusundaki çerçeveyi uygulamak önemlidir. B2B şirketlerin çoğu Meta'yı LinkedIn ile birlikte kullandığı için ölçümleme altyapısını iki platformda tutarlı kurmak da kritik. LinkedIn tarafında benzer bir temel için [LinkedIn Insight Tag kurulumu](/blog/linkedin-insight-tag-kurulumu) rehberimize göz atabilirsiniz.

## Sık sorulan sorular

### Conversions API kurduktan sonra Meta Pixel'i kaldırabilir miyim?

Meta, Pixel ve Conversions API'nin birlikte kullanılmasını önerir. Pixel tarayıcı tarafındaki davranış sinyallerini ve çerez bilgilerini yakalarken, CAPI veri kaybını telafi eder ve web dışı olayları iletir. İkisini aynı `event_id` ile tekilleştirerek çalıştırmak en sağlam yapıdır.

### Conversions API yalnızca e-ticaret siteleri için mi?

Hayır. E-ticaret siteleri satın alma olayları için yaygın olarak kullanır, ancak B2B şirketler için asıl değeri CRM'deki lead aşamalarını Meta'ya geri beslemektir. Böylece kampanyalar form dolduranları değil, satış sürecinde ilerleyen nitelikli kişileri bulmaya odaklanır.

### Kurulum için yazılımcıya ihtiyacım var mı?

Partner entegrasyonu veya Conversions API Gateway gibi seçeneklerle temel web olayları kod yazmadan gönderilebilir. Ancak tekilleştirmenin doğru kurulması, eşleştirme verisinin zenginleştirilmesi ve CRM aşamalarının gönderilmesi için genellikle teknik destek gerekir. B2B'de en büyük faydayı sağlayan kısım da bu teknik kısımdır.

### Sonuçları ne kadar sürede görürüm?

Veri akışı ve Olay Eşleştirme Kalitesi kurulumdan sonraki 24-72 saat içinde Events Manager'da görünür. Kampanya performansındaki değişiklikleri değerlendirmek için ise algoritmanın yeni sinyallerle öğrenmesine izin verecek şekilde en az 2-4 hafta beklemek gerekir. Düşük dönüşüm hacimli B2B hesaplarda bu süre daha uzun olabilir.

## Sonuç

Meta Conversions API, B2B şirketler için yalnızca kaybolan dönüşümleri geri kazanmanın teknik bir yolu değildir; reklam algoritmasına **gerçek satış değerini** öğretmenin en etkili aracıdır. Doğru olay haritası, düzgün kurulmuş tekilleştirme, yüksek eşleştirme kalitesi ve CRM'den beslenen lead aşamaları bir araya geldiğinde Meta reklamları ucuz form toplayan bir kanal olmaktan çıkar, nitelikli satış fırsatı üreten bir kanala dönüşür.

Kurulumun teknik detayları göz korkutucu görünebilir, ancak önce olay haritanızı netleştirip ardından ihtiyacınıza uygun yöntemi seçtiğinizde süreç oldukça yönetilebilir hâle gelir. Meta ve LinkedIn ölçümleme altyapınızı uçtan uca kurmak, CRM verinizi reklam optimizasyonuna bağlamak ve sosyal medya yatırımınızın gerçek getirisini görmek istiyorsanız [Social Media Corner ekibiyle iletişime geçin](/iletisim); mevcut kurulumunuzu birlikte değerlendirelim.
