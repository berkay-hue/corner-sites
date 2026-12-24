---
title: "Meta Conversions API Nedir? B2B Lead Kaybını Azaltma"
description: "Çerezler kısıtlanınca B2B lead kaybı artıyor. Meta Conversions API ile sunucu tarafı takibi nasıl kuracağınızı KOBİ'ler için adım adım anlatıyoruz."
date: "2026-12-24"
category: "Trendler"
image: "https://images.pexels.com/photos/9480282/pexels-photo-9480282.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Meta Conversions API Nedir? B2B Lead Kaybını Azaltma"
alt: "meta-conversions-api-b2b-lead-loss"
---

Meta Conversions API (CAPI), web sitenizdeki, CRM'inizdeki veya satış sisteminizdeki dönüşüm olaylarını tarayıcıya bağlı kalmadan, doğrudan sunucunuzdan Meta'ya gönderen bir veri bağlantısıdır. B2B şirketleri için asıl faydası şudur: reklam engelleyiciler, tarayıcı gizlilik kısıtlamaları ve yarıda kalan sayfa yüklemeleri yüzünden Pixel'in kaçırdığı lead'ler yeniden ölçülebilir hâle gelir. Ayrıca satış ekibinizin "gerçekten nitelikli" dediği lead'ler Meta algoritmasına geri bildirilebilir. Sonuçta hem raporlarda görünmeyen lead'ler azalır hem de reklam bütçesi düşük kaliteli form doldurmalara harcanmaz.

Bu yazıda CAPI'nin B2B tarafında neden önemli olduğunu, Pixel ile birlikte nasıl çalıştığını ve hangi olayları göndermeniz gerektiğini ele alıyoruz. n8n gibi bir otomasyon aracıyla adım adım nasıl kurulabileceğini ve KVKK açısından nelere dikkat edilmesi gerektiğini de somut örneklerle anlatıyoruz. Hedefimiz, "Meta reklamları bizde işe yaramıyor" cümlesinin arkasındaki ölçüm ve veri sorunlarını görünür kılmak.

## Meta Conversions API tam olarak ne yapar?

Klasik Meta Pixel, ziyaretçinin tarayıcısında çalışan bir JavaScript kodudur. Kullanıcı formu doldurup teşekkür sayfasına ulaştığında Pixel bir "Lead" olayı tetikler ve bu bilgi tarayıcıdan Meta'ya gider. Zincirin herhangi bir halkası koparsa olay kaybolur: tarayıcı kodu engelleyebilir, kullanıcı sayfayı erken kapatabilir ya da çerezler silinmiş olabilir.

Conversions API aynı bilgiyi farklı bir yoldan taşır. Form verisi sunucunuza, CRM'inize veya otomasyon aracınıza ulaştığında, bu sistem Meta'nın Graph API'sine doğrudan bir HTTP isteği gönderir. Bu istekte şunlar bulunur:

- **Olay adı:** Lead, CompleteRegistration, Schedule, Purchase veya özel olaylar
- **Olay zamanı:** Unix zaman damgası
- **Kullanıcı eşleştirme verileri:** SHA-256 ile hash'lenmiş e-posta, telefon, ad-soyad ve şehir; ayrıca fbc/fbp çerez değerleri, IP adresi ve tarayıcı bilgisi
- **Olay kaynağı:** web sitesi, CRM, sistem tarafından üretilmiş olay gibi
- **Tekilleştirme kimliği:** Pixel'den gelen aynı olayla çakışmayı önleyen `event_id`

Meta bu verileri reklam etkileşimleriyle eşleştirir. Hangi reklamın hangi lead'i getirdiğini daha doğru hesaplar ve kampanya optimizasyonunu bu sinyallere göre yapar.

## Pixel yetmiyor mu? B2B'de lead neden kayboluyor?

Pixel hâlâ değerlidir ama tek başına güvenilir bir ölçüm altyapısı sayılmaz. B2B tarafında kayıpların başlıca nedenleri şunlardır:

1. **Reklam engelleyiciler:** Teknik karar vericiler, yazılımcılar ve BT yöneticileri reklam engelleyici kullanmaya daha yatkındır. Bu eklentiler Pixel'i doğrudan bloke edebilir.
2. **Tarayıcı gizlilik kısıtlamaları:** Safari'nin çerez sınırlamaları ve iOS tarafındaki uygulama izleme izinleri, tarayıcı tabanlı ölçümün kapsamını daraltır. Konunun genel çerçevesini [çerezsiz dünyada B2B lead toplama stratejileri](/blog/cerezsiz-dunyada-b2b-lead-toplama) yazımızda ayrıca ele aldık.
3. **Teşekkür sayfasına ulaşmayan formlar:** Pek çok B2B sitede form AJAX ile gönderilir ve sayfa değişmez. Pixel olayı yanlış tetiklenir ya da hiç tetiklenmez.
4. **Kurumsal ağ ve güvenlik duvarları:** Bazı şirket ağları üçüncü taraf izleme alanlarını filtreler.
5. **Çapraz cihaz yolculuğu:** Karar verici reklamı telefonda görür, formu ertesi gün ofis bilgisayarından doldurur. Tarayıcı verisi bu iki noktayı birleştiremez. Hash'lenmiş e-posta ise birleştirebilir.

Basit bir örnek düşünelim: Bir yazılım firması ayda 120 demo talebi alıyor, Meta Reklam Yöneticisi ise yalnızca 85 lead raporluyor. Aradaki 35 lead aslında Meta reklamından gelmiş olabilir ama sistemde "organik" veya "bilinmeyen" görünür. Bu durumda lead başına maliyet olduğundan yüksek hesaplanır ve iyi çalışan kampanya kapatılabilir. Lead maliyetinin doğru hesaplanmasının önemini [B2B lead maliyeti (CPL) nasıl hesaplanır](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) rehberimizde detaylandırdık.

## Lead kaybı tek bir sorun değil: ölçüm kaybı ve kalite kaybı

B2B'de "lead kaybı" iki farklı problemi anlatır ve CAPI ikisine de dokunur.

### Ölçüm kaybı

Lead gerçekten gelmiştir ama Meta onu görmez. Sonuçları şöyle sıralanabilir:

- Kampanyalar gerçekte olduğundan kötü görünür.
- Algoritma, öğrenme aşaması için gereken dönüşüm sayısına ulaşamaz.
- Yeniden hedefleme ve benzer kitle (lookalike) havuzları küçük kalır.

### Kalite kaybı

Meta lead'i görür ama hangisinin iyi olduğunu bilmez. B2B'de belki her 10 form doldurandan yalnızca 2-3'ü gerçek bir satış fırsatına dönüşür. Algoritma yalnızca "form dolduruldu" sinyalini alırsa, form doldurmaya en yatkın kişileri bulmaya odaklanır. Bu kişiler öğrenciler, rakipler, iş arayanlar ya da tamamen alakasız profiller olabilir.

CAPI burada asıl farkı yaratır. CRM'inizde lead "Nitelikli" aşamasına geçtiğinde, toplantı ayarlandığında veya anlaşma kazanıldığında bu olayları Meta'ya geri gönderebilirsiniz. Algoritma artık "form dolduran" kişiyi değil, **satışa dönüşen** kişiyi aramaya başlar. Meta'nın lead reklamlarında bu yaklaşım "Conversion Leads" (dönüşüm lead'leri) optimizasyon hedefiyle doğrudan desteklenir.

## Pixel ve Conversions API birlikte nasıl çalışır?

Meta'nın önerdiği yapı, Pixel'i kaldırmak yerine CAPI'yi onun yanına eklemektir. Buna "yedekli kurulum" denir. Aynı Lead olayı hem tarayıcıdan hem sunucudan gönderilir. Meta da bu iki kaydı tekilleştirerek tek bir dönüşüm olarak sayar.

Tekilleştirmenin çalışması için iki koşul gerekir:

- **Aynı `event_name`:** Her iki tarafta da "Lead" yazmalıdır. Biri "Lead", diğeri "lead_form" olursa eşleşme olmaz.
- **Aynı `event_id`:** Form gönderildiğinde benzersiz bir kimlik üretilir (ör. `lead_8f3a2c91`). Bu kimlik hem Pixel koduna hem sunucuya iletilen veriye eklenir.

Pratik akış şöyledir:

1. Ziyaretçi formu doldurur.
2. Sayfadaki JavaScript benzersiz bir `event_id` üretir.
3. Pixel, `fbq('track', 'Lead', {}, {eventID: 'lead_8f3a2c91'})` ile olayı gönderir.
4. Aynı `event_id`, form verisiyle birlikte gizli alan üzerinden sunucuya veya webhook'a gider.
5. Sunucu, CAPI'ye aynı kimlikle olayı iletir.
6. Meta iki olayı birleştirir. Pixel engellenmişse sunucu olayı tek başına sayılır.

Bu yapı sayesinde ne çift sayım olur ne de kayıp.

## B2B'de hangi olayları göndermelisiniz?

Pek çok şirket CAPI'yi yalnızca "Lead" olayı için kurar ve orada durur. Oysa B2B'de asıl değer, satış hunisinin alt aşamalarından gelir. Örnek bir olay haritası:

| Huni aşaması | Olay adı (öneri) | Kaynak | Ne zaman tetiklenir? |
|---|---|---|---|
| Form gönderimi | Lead | Web + sunucu | Form başarıyla gönderildiğinde |
| İçerik indirme | CompleteRegistration | Web + sunucu | E-kitap / rapor indirmesinde |
| Nitelikli lead | QualifiedLead (özel) | CRM | SDR lead'i "nitelikli" işaretlediğinde |
| Toplantı ayarlandı | Schedule | CRM / takvim | Demo görüşmesi takvime düştüğünde |
| Teklif gönderildi | ProposalSent (özel) | CRM | Anlaşma teklif aşamasına geçtiğinde |
| Müşteri kazanıldı | Purchase | CRM | Anlaşma "kazanıldı" olduğunda, değerle birlikte |

Tablodaki "Purchase" olayına sözleşme değerini (`value` ve `currency: TRY`) eklerseniz, değer bazlı optimizasyon ve gerçek reklam getirisi (ROAS) hesaplaması mümkün olur.

Önemli bir not: Alt huni olayları daha az sıklıkta gerçekleşir. Ayda 3 müşteri kazanan bir firma, yalnızca "Purchase" olayına optimizasyon yaparsa algoritma yeterli veriyle öğrenemez. Bu nedenle genellikle ara aşamalardan biri seçilir. "Nitelikli lead" veya "Toplantı ayarlandı" gibi hem anlamlı hem de yeterli hacme sahip bir olay optimizasyon hedefi yapılır. Diğerleri raporlama için gönderilmeye devam eder.

## Meta lead formları kullanıyorsanız CAPI'ye yine ihtiyacınız var mı?

Evet, hatta belki daha fazla. Meta'nın kendi Instant Form'larında lead verisi zaten Meta'nın içinde oluşur. Bu yüzden "ölçüm kaybı" sorunu daha azdır. Ancak "kalite kaybı" sorunu daha belirgindir. Instant Form'lar önceden doldurulmuş alanlar sayesinde çok kolay gönderilir ve bu da düşük niyetli başvuruları artırabilir.

Burada CAPI'nin rolü, lead'in CRM'deki akıbetini Meta'ya geri bildirmektir. Bunun için iki şey gerekir:

1. Lead formundaki verinin, Meta'nın atadığı **lead_id** ile birlikte CRM'e aktarılması
2. CRM'de aşama değiştiğinde bu lead_id ile birlikte CAPI'ye olay gönderilmesi

İlk adımın kurulumunu [Meta lead formu verisini CRM'e aktarma](/blog/meta-lead-formu-crm-aktarimi) yazımızda adım adım anlattık. Lead_id'yi saklamazsanız CRM olaylarını doğru reklam etkileşimine bağlamak zorlaşır. Kurulumun en sık atlanan detayı budur.

## Kurulum seçenekleri: hangisi size uygun?

CAPI'yi kurmanın tek bir yolu yoktur. Şirketin teknik kapasitesine ve kullandığı araçlara göre dört ana seçenek öne çıkar.

### 1. Hazır partner entegrasyonları

HubSpot gibi bazı CRM'ler ve WordPress, Shopify gibi site altyapıları, Meta ile hazır CAPI entegrasyonu sunar. Kurulum birkaç tıklamayla tamamlanabilir. Dezavantajı, özelleştirme alanının sınırlı olmasıdır. Hangi CRM aşamasının hangi olaya karşılık geleceğini her zaman istediğiniz gibi ayarlayamayabilirsiniz.

### 2. Conversions API Gateway

Meta'nın, kendi bulut hesabınızda (ör. AWS) çalışan hazır sunucu çözümüdür. Pixel olaylarını otomatik olarak sunucu tarafına kopyalar. Kod yazmadan web olaylarını güçlendirmek için uygundur. Ancak CRM tabanlı alt huni olaylarını kendiliğinden göndermez ve bulut altyapı maliyeti doğurur.

### 3. Sunucu taraflı etiket yönetimi

Google Tag Manager'ın sunucu taraflı sürümü gibi yapılar, tüm izleme olaylarını tek bir sunucu konteynerinden yönetmeye imkân verir. Birden fazla reklam platformu kullanan ve teknik ekibi olan şirketler için esnek bir seçenektir.

### 4. Doğrudan API entegrasyonu veya otomasyon araçları

Geliştirici ekibiniz doğrudan Graph API'ye istek atan bir servis yazabilir. Kod yazmadan benzer esnekliği istiyorsanız n8n gibi otomasyon araçları iyi bir orta yoldur. CRM'deki aşama değişikliklerini dinleyip CAPI'ye olay gönderen bir iş akışı birkaç saatte kurulabilir.

KOBİ ölçeğindeki B2B şirketlerinde en dengeli yapı genellikle şudur: **web olayları için Pixel + partner entegrasyonu veya Gateway, CRM olayları için n8n ile özel akış.**

## n8n ile adım adım CRM olaylarını Meta'ya gönderme

Aşağıdaki akış, örneğin Pipedrive veya HubSpot'ta bir anlaşma "Toplantı ayarlandı" aşamasına geçtiğinde Meta'ya "Schedule" olayı gönderir.

1. **Meta tarafında hazırlık:** Events Manager'da veri kaynağınızı (Pixel/dataset) seçin. Ayarlar sekmesinden Conversions API için bir **erişim anahtarı (access token)** oluşturun. Dataset ID'yi not edin.
2. **CRM tetikleyicisi:** n8n'de CRM'inizin trigger düğümünü ekleyin ("deal updated" gibi). Bunun yerine CRM'den gelen bir webhook da kullanabilirsiniz.
3. **Filtre:** Bir IF düğümüyle yalnızca hedef aşamaya geçen kayıtları geçirin. Aynı anlaşmanın iki kez gönderilmemesi için CRM'de "capi_gonderildi" gibi bir alan tutun ve kontrol edin.
4. **Veri hazırlama:** Kişiye ait e-posta ve telefonu alın. E-postayı küçük harfe çevirip boşlukları temizleyin. Telefonu ülke koduyla, yalnızca rakamlardan oluşacak şekilde biçimlendirin (ör. `905321234567`). Ardından Crypto düğümüyle SHA-256 hash'ini üretin.
5. **İstek gövdesi:** Olay adı (`Schedule`), zaman damgası, `action_source` (CRM olayları için `system_generated`) ve hash'lenmiş kullanıcı verilerini ekleyin. Lead formundan geldiyse `lead_id` değerini de dahil edin.
6. **HTTP Request düğümü:** `https://graph.facebook.com/{sürüm}/{dataset_id}/events` adresine POST isteği atın. Erişim anahtarını parametre olarak iletin.
7. **Test:** Events Manager'daki "Test Events" sekmesinden bir test kodu alın. Bu kodu `test_event_code` alanıyla isteğe ekleyin ve olayın anlık olarak göründüğünü doğrulayın. Test bitince bu alanı kaldırın.
8. **Hata yönetimi:** API'den dönen hataları bir Slack kanalına veya e-postaya yönlendirin. Başarılı gönderimlerde CRM'deki işaret alanını güncelleyin.

Aynı mantığı lead'in ilk geldiği ana da uygulayabilirsiniz. Webhook'la gelen lead hem CRM'e yazılır hem CAPI'ye "Lead" olarak gönderilir hem de satış temsilcisine anında bildirim düşer. Lead'e ilk dakikalarda dönüş yapmanın etkisini [speed-to-lead ve n8n ile otomatik yanıt](/blog/speed-to-lead-nedir-n8n-otomatik-yanit) yazımızda inceledik. Ölçüm ve hızlı yanıt aynı akışta birleştiğinde kayıplar iki taraftan birden azalır.

## Event Match Quality nedir, nasıl yükseltilir?

Events Manager'da her sunucu olayı için 10 üzerinden bir **Etkinlik Eşleştirme Kalitesi (Event Match Quality, EMQ)** puanı görürsünüz. Bu puan, gönderdiğiniz verinin Meta kullanıcılarıyla ne kadar iyi eşleştiğini gösterir. Düşük puan, olayın gelmesine rağmen hangi reklama ait olduğunun bulunamadığı anlamına gelir.

Puanı yükseltmek için:

- **E-postayı mutlaka gönderin.** B2B'de iş e-postası kişisel Meta hesabıyla eşleşmeyebilir. Formda isteğe bağlı bir telefon alanı bulunması eşleşme şansını artırır.
- **fbc ve fbp değerlerini yakalayın.** Kullanıcı reklama tıkladığında URL'ye eklenen `fbclid` parametresinden türetilen `_fbc` çerezini ve `_fbp` çerezini, gizli form alanlarıyla CRM'e taşıyın. Bu iki değer eşleşmede en güçlü sinyaller arasındadır.
- **IP adresi ve user agent ekleyin.** Web kaynaklı olaylarda bu iki alan eşleşmeyi belirgin biçimde güçlendirir.
- **Biçim standartlarına uyun.** Büyük harf, boşluk veya `+90` gibi karakterlerle hash'lenmiş veri eşleşmez. Hash öncesi normalizasyon şarttır.
- **external_id kullanın.** CRM'deki kişi kimliğini hash'leyip gönderirseniz, aynı kişinin farklı olayları birbirine bağlanır.

Kaynak takibini tamamlamak için reklam URL'lerinize UTM parametreleri eklemeyi de unutmayın. CAPI Meta'nın tarafını güçlendirir, UTM ise kendi CRM raporlarınızı. Bu konuda [UTM parametreleri ile lead kaynağı takibi](/blog/utm-parametreleri-lead-kaynagi-takibi-kobi-rehberi) rehberimiz pratik bir başlangıç noktası sunar.

## Maliyeti ne kadar?

Conversions API'nin kendisi ücretsizdir; Meta bu bağlantı için bir lisans bedeli almaz. Maliyet kurulum ve işletme tarafında oluşur:

- **Hazır partner entegrasyonu:** Kullandığınız CRM veya site altyapısı destekliyorsa ek maliyet genellikle sıfıra yakındır, yalnızca yapılandırma zamanı gerekir.
- **Conversions API Gateway:** Bulut sağlayıcınıza trafik hacmine bağlı aylık bir altyapı ücreti ödersiniz.
- **n8n ile özel akış:** n8n'i kendi sunucunuzda barındırıyorsanız maliyet çoğunlukla küçük bir sunucu bedelidir. Bulut sürümünde iş akışı çalıştırma sayısına göre plan seçersiniz. Kurulum için deneyimli bir kişinin birkaç saatlik ile birkaç günlük emeği gerekir.
- **Geliştirici ile özel entegrasyon:** En esnek ama en yüksek iç kaynak gerektiren seçenektir. Bakım yükü de sizdedir.

Asıl maliyet hesabını ters yönden yapmak daha anlamlıdır. Aylık 50.000 TL Meta bütçesi harcayan bir şirketi düşünelim. Lead'lerinin önemli bir kısmı raporlarda görünmüyor ve algoritma niteliksiz lead'lere optimize oluyor. Bu şirket için birkaç günlük kurulum emeği, bütçenin yanlış kampanyalara akmasıyla kıyaslandığında küçük kalır. Meta tarafındaki güncel maliyet dinamiklerini [Türkiye'de B2B Meta reklam maliyetleri](/blog/meta-reklam-maliyeti-2025-turkiye-b2b) yazımızda bulabilirsiniz.

## KVKK açısından nelere dikkat etmeli?

CAPI kişisel veriyi yurt dışındaki bir platforma aktarır. Hash'leme bu veriyi kişisel veri olmaktan çıkarmaz, yalnızca ek bir koruma katmanıdır. Bu nedenle:

- **Aydınlatma metninizi güncelleyin.** Form sahiplerine, iletişim verilerinin reklam ölçümü ve optimizasyonu amacıyla reklam platformlarıyla paylaşılabileceğini açıkça belirtin.
- **Açık rıza süreçlerini hukuk danışmanınızla değerlendirin.** Yurt dışına veri aktarımı ve pazarlama amaçlı işleme konusunda güncel mevzuat şartlarına uygun bir rıza mekanizması kurun.
- **Çerez onayına saygı gösterin.** Ziyaretçi pazarlama çerezlerini reddettiyse, sunucu tarafında bu tercihi atlatacak şekilde veri göndermeyin. Onay durumunu form verisiyle birlikte taşıyıp akışta kontrol edin.
- **Veri minimizasyonu uygulayın.** Eşleşme için gerekmeyen alanları (ör. şirket içi notlar, bütçe bilgisi) CAPI isteğine eklemeyin.
- **Erişim anahtarını koruyun.** Token'ı kodun içine düz metin olarak yazmayın. Otomasyon aracınızın kimlik bilgisi kasasında saklayın.

Hukuki değerlendirme her şirketin veri envanterine göre değişir. Bu yüzden kurulumu canlıya almadan önce uyum tarafını mutlaka netleştirin.

## B2B şirketlerinin en sık yaptığı CAPI hataları

- **event_id'yi atlamak:** Pixel ve sunucu olayları tekilleştirilmez, lead sayıları iki katına çıkar ve CPL yapay biçimde düşük görünür.
- **Yalnızca "Lead" olayını göndermek:** Ölçüm düzelir ama kalite sorunu çözülmez. Algoritma yine form doldurmaya optimize olur.
- **Çok seyrek bir olaya optimize etmek:** Ayda birkaç kez gerçekleşen "Purchase" olayı, kampanyayı öğrenme aşamasında bırakır.
- **CRM aşamalarını tutarsız kullanmak:** Satış ekibi aşamaları düzenli güncellemiyorsa Meta'ya giden sinyal de anlamsızdır. CAPI kurulumu çoğu zaman CRM disiplinini de sorgulatır.
- **Spam lead'leri ayıklamadan göndermek:** Bot kaynaklı form gönderimlerini "Lead" olarak bildirmek, algoritmayı yanlış kitleye yönlendirir. Gönderimden önce basit doğrulama kuralları ekleyin.
- **Gecikmeli gönderim:** Meta, web olaylarının kısa süre içinde gönderilmesini bekler. CRM olaylarını haftalık toplu yükleme yerine gerçekleştiği anda göndermek daha sağlıklıdır.

Meta reklamlarının yanında LinkedIn ve outbound kanallarından da lead topluyorsanız, ölçüm disiplinini tüm kanallarda aynı standarda çekmek gerekir. Kanal bazlı lead generation süreçlerini uçtan uca kurgulamak isteyen B2B SaaS şirketleri için [SAAS Corner'ın outbound satış ve lead generation hizmeti](https://saascorner.co) bu bütünleşik yaklaşımı sunar. LinkedIn ve Instagram tarafındaki içerik ve reklam yönetimi için ise [Social Media Corner'ın B2B sosyal medya yönetimi](https://socialmediacorner.co) tamamlayıcı bir rol üstlenir.

## Sık sorulan sorular

### Conversions API, Meta Pixel'in yerini alır mı?

Hayır. Meta'nın önerdiği yapı, Pixel ile CAPI'nin birlikte çalıştığı yedekli kurulumdur. Pixel tarayıcıdaki davranış sinyallerini yakalamaya devam eder, CAPI ise kaybolan olayları ve CRM'deki alt huni aşamalarını tamamlar. İkisi aynı `event_id` ile gönderildiğinde Meta çift sayımı otomatik olarak önler.

### Küçük bir B2B şirketi için CAPI kurmak gerekli mi?

Meta reklamlarına düzenli bütçe ayırıyorsanız evet. Lead hacmi düşük şirketlerde her kaybolan dönüşüm algoritmanın öğrenmesini daha fazla etkiler. Hazır partner entegrasyonları veya n8n gibi araçlarla kurulum, büyük bir yazılım projesi gerektirmeden yapılabilir.

### CAPI kurduktan sonra sonuçları ne zaman görürüm?

Ölçüm iyileşmesi, olaylar Events Manager'a düşmeye başladığı andan itibaren raporlara yansır. Optimizasyon etkisi ise kampanyanın yeni sinyallerle öğrenme aşamasını tamamlamasını gerektirir ve bu süre bütçe ile olay hacmine göre değişir. Değerlendirme yaparken en az birkaç haftalık veriyi karşılaştırmak daha sağlıklıdır.

### CRM olaylarını göndermek için Meta lead formu kullanmak şart mı?

Hayır. Web sitenizdeki formlardan gelen lead'ler için de CRM olayları gönderebilirsiniz. Bu durumda eşleşme için hash'lenmiş e-posta, telefon ve form anında yakalanan fbc/fbp değerleri kullanılır. Meta Instant Form kullanıyorsanız, lead_id'yi CRM'de saklamak eşleşmeyi en güçlü hâle getirir.

## Sonuç

Meta Conversions API, B2B şirketleri için bir "teknik iyileştirme" olmanın ötesinde, reklam bütçesinin hangi kalitede lead'e harcandığını belirleyen bir altyapı kararıdır. Pixel'in kaçırdığı lead'leri geri kazanmak ölçüm kaybını kapatır. CRM'deki nitelikli lead, toplantı ve kazanılan anlaşma olaylarını Meta'ya geri bildirmek ise kalite kaybını azaltır. Doğru `event_id` kurgusu, yüksek eşleştirme kalitesi, anlamlı bir optimizasyon olayı ve KVKK'ya uygun veri akışı bir araya geldiğinde Meta reklamları "çok form, az satış" döngüsünden çıkabilir.

Meta reklamlarınızı CRM'inizle konuşturmak, lead kaybını ölçülebilir biçimde azaltmak ve n8n ile sürdürülebilir bir veri akışı kurmak istiyorsanız, [Corner Group ekibiyle iletişime geçin](/iletisim). Mevcut kurulumunuzu birlikte inceleyelim.
