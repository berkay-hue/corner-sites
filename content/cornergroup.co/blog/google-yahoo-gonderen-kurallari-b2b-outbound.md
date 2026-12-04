---
title: "Google ve Yahoo Gönderen Kuralları: B2B Outbound Rehberi"
description: "Google ve Yahoo'nun 2024 toplu gönderen kuralları SPF, DKIM, DMARC ve tek tık abonelikten çıkma şartlarını getirdi. Outbound ekipleri ne yapmalı?"
date: "2026-12-05"
category: "Trendler"
image: "https://images.pexels.com/photos/7710156/pexels-photo-7710156.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Google ve Yahoo Gönderen Kuralları: B2B Outbound Rehberi"
alt: "google-yahoo-sender-rules-b2b-outbound"
---

Google ve Yahoo, Şubat 2024'ten itibaren e-posta gönderen herkes için kimlik doğrulama, spam şikayet oranı ve abonelikten çıkma konusunda bağlayıcı kurallar uyguluyor. Günde 5.000'den fazla e-postayı kişisel Gmail adreslerine gönderen "toplu göndericiler" için SPF, DKIM ve DMARC kayıtları ile tek tıkla abonelikten çıkma zorunlu. Tüm göndericilerin spam şikayet oranını ise %0,3'ün altında tutması gerekiyor. Bu kurallara uymayan B2B outbound kampanyaları spam klasörüne düşüyor, geçici olarak sınırlanıyor ya da tamamen reddediliyor.

Bu değişiklik soğuk e-postanın bittiği anlamına gelmiyor. Ama "liste al, şablonu yükle, binlerce kişiye gönder" döneminin kapandığını gösteriyor. Bu rehberde kuralların tam olarak ne istediğini anlatıyoruz. Ardından B2B outbound altyapınızı nasıl uyumlu hale getireceğinizi adım adım, teknik kayıt örnekleri ve somut hacim hesaplarıyla ele alıyoruz. Amaç yalnızca engellenmemek değil, gelen kutusuna düzenli olarak ulaşan ve satış görüşmesi üreten bir sistem kurmak.

## Google ve Yahoo kuralları tam olarak neyi değiştirdi?

Yıllardır "iyi uygulama" olarak tavsiye edilen pek çok teknik ayar artık zorunlu. Önceden SPF kaydı eksik bir alan adı da e-posta gönderebiliyordu. Gelen kutusuna düşme ihtimali düşüktü ama mesaj teslim ediliyordu. Yeni düzende Gmail ve Yahoo, kimliği doğrulanamayan veya şikayet oranı yüksek göndericilerin mesajlarını giderek daha sert biçimde filtreliyor.

Google uygulamayı kademeli başlattı. Önce uyumsuz trafiğin bir kısmına geçici hata kodları döndürüldü, ardından reddedilen mesaj oranı artırıldı. Tek tıkla abonelikten çıkma şartı için toplu göndericilere 2024 yazına kadar geçiş süresi tanındı. Yahoo da benzer şartları aynı dönemde devreye aldı. İki sağlayıcının ortak tavrı, kuralları bir standart haline getirdi. Microsoft da Outlook tarafında yüksek hacimli göndericiler için benzer kimlik doğrulama beklentilerini duyurdu. Yani bu artık "Gmail'e özel" bir konu değil, sektör standardı.

B2B açısından kritik nokta şu: alıcılarınızın önemli bir kısmı Google Workspace ya da Microsoft 365 kullanan kurumsal adreslerdir. 5.000 eşiği kişisel Gmail hesaplarına göre tanımlansa da Google'ın spam filtreleme mantığı Workspace hesaplarında da benzer sinyallerle çalışır. Uyumsuz bir altyapı, kurumsal alıcılarda da teslim edilebilirlik sorunu yaratır.

## Kimler "toplu gönderici" sayılıyor?

Google'ın tanımına göre, 24 saat içinde kişisel Gmail adreslerine 5.000 veya daha fazla mesaj gönderen gönderici "toplu gönderici" kabul edilir. Bu konuda üç ayrıntı sıklıkla atlanır:

- **Sayım ana alan adı bazında yapılır.** Örneğin `satis.ornek.com` ve `pazarlama.ornek.com` alt alan adlarından giden mesajlar, `ornek.com` altında toplanabilir. Pazarlama bülteniniz ile outbound ekibiniz aynı ana alan adını kullanıyorsa, hacimler birleşir.
- **Statü kalıcıdır.** Eşiği bir kez aştığınızda, sonraki günlerde hacminiz düşse bile toplu gönderici olarak değerlendirilmeye devam edebilirsiniz.
- **Tüm kaynaklar sayılır.** CRM'den giden otomatik e-postalar, e-bülten aracı, outbound platformu ve işlem e-postaları aynı alan adından çıkıyorsa toplam hacme dahildir.

Günde 200 soğuk e-posta gönderen bir ekip "biz toplu gönderici değiliz" diye düşünebilir. Ancak aynı alan adından haftalık bülten de gidiyorsa ve listede binlerce Gmail adresi varsa eşik bir günde aşılabilir. Bu yüzden en güvenli yaklaşım, hacminiz ne olursa olsun toplu gönderici şartlarını baştan karşılamaktır.

## Tüm göndericiler için zorunlu temel şartlar

Hacimden bağımsız olarak her gönderici şu şartları karşılamalıdır:

1. **SPF veya DKIM ile kimlik doğrulama:** Alan adınızın en az bir yöntemle doğrulanmış olması gerekir. Pratikte ikisini de kurmalısınız.
2. **Geçerli ileri ve geri DNS kayıtları (PTR):** Gönderim yapan IP adresinin bir alan adına çözümlenmesi ve bu alan adının tekrar aynı IP'ye işaret etmesi gerekir. Google Workspace veya Microsoft 365 gibi büyük sağlayıcılar bunu sizin yerinize halleder. Kendi sunucunuzdan gönderiyorsanız kontrol etmeniz gerekir.
3. **TLS bağlantısı:** E-postanın şifreli bağlantı üzerinden iletilmesi beklenir.
4. **Spam şikayet oranının %0,3'ün altında olması:** Google ideal hedef olarak %0,1'in altını önerir.
5. **Mesaj formatının standartlara uygun olması:** Başlık alanları (From, Date, Message-ID vb.) teknik standartlara uygun olmalıdır.
6. **Gmail adresini taklit etmemek:** "From" alanında gmail.com adresi kullanıp başka bir sunucudan göndermek, DMARC politikası nedeniyle reddedilir.

## Toplu göndericiler için ek şartlar

Toplu gönderici statüsündeyseniz yukarıdakilere ek olarak:

- **SPF ve DKIM birlikte kurulmalı.** Birini kurmak yetmez.
- **DMARC kaydı yayınlanmalı.** En az `p=none` politikası yeterlidir, yani başlangıçta mesajları reddetmenizi değil, raporlamanızı ister.
- **DMARC hizalaması (alignment) sağlanmalı.** "From" alanındaki alan adı, SPF veya DKIM ile doğrulanan alan adıyla eşleşmelidir. Örneğin From alanında `ornek.com` yazıyorsa ama DKIM imzası `gonderimaraci.com` adına atılıyorsa hizalama bozulur.
- **Tek tıkla abonelikten çıkma desteklenmeli.** Pazarlama ve promosyon niteliğindeki mesajlarda `List-Unsubscribe` ve `List-Unsubscribe-Post` başlıkları bulunmalı, mesaj gövdesinde de görünür bir çıkış bağlantısı olmalıdır.
- **Abonelikten çıkma talepleri 2 gün içinde işlenmelidir.**

## SPF, DKIM ve DMARC nasıl kurulur?

Teknik ekibiniz yoksa bile bu kayıtları alan adı yönetim panelinizden (DNS) birkaç adımda ekleyebilirsiniz. Aşağıdaki örnekler Google Workspace kullanan `ornek.com` alan adı için hazırlanmıştır.

### 1. SPF kaydı

SPF, alan adınız adına hangi sunucuların e-posta gönderebileceğini belirtir. DNS'e TXT kaydı olarak eklenir:

`v=spf1 include:_spf.google.com ~all`

Birden fazla araç kullanıyorsanız (örneğin Google Workspace ve bir e-bülten aracı), hepsini **tek bir SPF kaydında** birleştirmelisiniz. İki ayrı SPF kaydı yayınlamak doğrulamayı bozar. Ayrıca SPF'in **10 DNS sorgusu sınırı** vardır. Çok fazla `include` eklerseniz kayıt geçersiz sayılır. Kullanmadığınız eski araçları kayıttan temizleyin.

### 2. DKIM kaydı

DKIM, gönderdiğiniz her e-postaya dijital imza ekler. Google Workspace yönetici panelinde Gmail ayarlarından DKIM anahtarı oluşturursunuz. Panel size `google._domainkey` adlı bir TXT kaydı verir, bunu DNS'e ekleyip doğrulamayı başlatırsınız. Mümkünse **2048 bit** anahtar tercih edin.

Outbound platformu veya CRM üzerinden gönderim yapıyorsanız, o aracın da kendi DKIM kaydını alan adınız adına kurması gerekir. Aksi halde hizalama sorunu yaşarsınız.

### 3. DMARC kaydı

DMARC, SPF ve DKIM sonuçlarına göre ne yapılacağını belirleyen politikadır. `_dmarc.ornek.com` adına TXT kaydı olarak eklenir:

`v=DMARC1; p=none; rua=mailto:dmarc-rapor@ornek.com`

Başlangıçta `p=none` ile raporları izleyin. Birkaç hafta boyunca tüm meşru gönderim kaynaklarınızın doğrulamayı geçtiğinden emin olduğunuzda `p=quarantine`, ardından `p=reject` seviyesine geçebilirsiniz. Bu kademeli geçiş, alan adınızın taklit edilmesini de engeller.

### 4. Doğrulama testi

Kayıtları ekledikten sonra kendi Gmail hesabınıza bir test e-postası gönderin, mesajı açıp "Orijinali göster" seçeneğine tıklayın. SPF, DKIM ve DMARC satırlarında **PASS** görmelisiniz. Herhangi biri FAIL veya NONE gösteriyorsa kampanya başlatmadan önce düzeltin.

## Spam şikayet oranı %0,3'ün altında nasıl tutulur?

Bu, B2B outbound için en zorlayıcı şarttır. Çünkü teknik ayarlar bir kez yapılır, şikayet oranı ise her gün yeniden kazanılır.

Hesap basittir: 1.000 e-posta gönderdiğinizde 3 kişi "spam olarak bildir" butonuna basarsa oranınız %0,3 olur ve sınırdasınız demektir. Google'ın önerdiği %0,1 hedefi için 1.000 gönderimde en fazla 1 şikayet kabul edilebilir. Soğuk e-postada bu çıta yüksektir ve ancak doğru hedeflemeyle tutturulabilir.

Şikayet oranını düşürmenin somut yolları:

- **Hedef kitleyi daraltın.** "Türkiye'deki tüm KOBİ'ler" yerine "50–200 çalışanlı, son 12 ayda satış ekibini büyüten B2B yazılım şirketlerinin satış direktörleri" gibi net bir ideal müşteri profiliyle çalışın. Alakasız alıcı, şikayet eden alıcıdır.
- **Çıkış yolunu görünür kılın.** Soğuk e-postanın sonuna "Bu konu sizin için uygun değilse yanıtlamanız yeterli, tekrar yazmayacağım" gibi bir cümle ekleyin. Kolay çıkış yolu bulan kişi spam butonuna basmaz.
- **Takip sayısını sınırlayın.** 6–7 adımlık agresif dizi yerine 3–4 adımlık, aralıklı ve her adımda yeni değer sunan bir akış kurun.
- **Yanıt vermeyenleri dinlendirin.** Dizi tamamlandıktan sonra aynı kişiye en az birkaç ay yeniden yazmayın.
- **Olumsuz yanıtları anında işleyin.** "İlgilenmiyorum" diyen kişiyi CRM'de işaretleyin ve tüm dizilerden çıkarın.

Yasal çerçeve de aynı yönü işaret eder. Türkiye'de soğuk e-postanın hangi koşullarda yapılabileceğini [KVKK'ya uygun soğuk outbound ve yasal sınırlar rehberimizde](/blog/kvkk-uyumlu-soguk-outbound-rehberi) ayrıntılı olarak ele aldık. Teslim edilebilirlik ve hukuki uyum aynı disiplinin iki yüzüdür.

## Tek tıkla abonelikten çıkma soğuk outbound için de gerekli mi?

Google, tek tıkla abonelikten çıkma şartını açıkça pazarlama ve abonelik tabanlı mesajlar için tanımlar. Bire bir, kişiselleştirilmiş ve düşük hacimli soğuk e-postalar teknik olarak bu tanımın dışında kalabilir. Ancak pratikte üç nedenle bu yaklaşımı benimsemenizi öneririz:

1. Hacminiz arttıkça mesajlarınızın "toplu" olarak sınıflandırılma ihtimali yükselir.
2. Abonelikten çıkma imkânı olmayan mesajda alıcının tek seçeneği spam butonudur. Bu da doğrudan şikayet oranınızı artırır.
3. Birçok outbound platformu artık `List-Unsubscribe` başlığını otomatik ekleme seçeneği sunuyor. Kurulum maliyeti neredeyse sıfır.

Soğuk e-postada büyük, pazarlama tarzı bir "abonelikten çık" butonu yerine sade bir metin satırı ve başlık düzeyinde teknik destek genellikle en dengeli çözümdür.

## B2B outbound altyapısı nasıl kurgulanmalı?

Yeni kurallar altında sağlıklı bir outbound altyapısının dört temel bileşeni vardır.

### Ayrı gönderim alan adları

Ana alan adınızı (`ornek.com`) soğuk outbound için kullanmak risklidir. Bir kampanya ters giderse kurumsal e-postalarınız, faturalarınız ve müşteri yazışmalarınız da etkilenebilir. Yaygın yaklaşım, ana markaya benzeyen ikincil alan adları kullanmaktır: `ornekgroup.com`, `getornek.com`, `ornekhq.com` gibi. Bu alan adlarının her biri ana web sitenize yönlendirilmeli ve SPF, DKIM, DMARC kayıtları ayrı ayrı kurulmalıdır.

### Mailbox başına makul hacim

Sektörde yaygın kabul gören pratik, ısınmış bir mailbox'tan günde yaklaşık **30–50 soğuk e-posta** göndermektir. Hesaplamayı tersten yapın:

- Hedef: haftada 1.000 yeni kişiye ulaşmak (5 iş günü, günde 200).
- Mailbox başına günlük 40 e-posta → 5 mailbox gerekir.
- Mailbox başına 2–3 adet olacak şekilde dağıtırsanız → 2 ikincil alan adı yeterli olur.

Bu yapı, tek bir alan adına aşırı yük bindirmez ve bir mailbox'ta sorun çıktığında tüm operasyon durmaz.

### Isınma (warmup) süreci

Yeni bir alan adından ilk gün 200 e-posta göndermek, spam filtrelerinin en net alarm sinyalidir. Yeni mailbox'lar için 2–4 haftalık kademeli bir ısınma planı uygulayın. İlk hafta günde 5–10 e-posta ile başlayın, her hafta kademeli artırın. Bu dönemde gerçek yazışmalar ve yanıt alan mesajlar, alan adının itibarını oluşturur.

### Doğru araç seti

Gönderim platformu, CRM ve veri kaynağı birbirine entegre çalışmalıdır. Abonelikten çıkan veya olumsuz yanıt veren kişinin bilgisi CRM'e anında yansımalı, tüm dizilerden otomatik çıkarılmalıdır. CRM seçimi aşamasındaysanız [HubSpot ve Pipedrive karşılaştırmamız](/blog/hubspot-mi-pipedrive-mi-kobi-karar-rehberi) outbound süreçlerine uygunluk açısından da fikir verecektir.

## Liste kalitesi neden teslim edilebilirliğin görünmeyen temelidir?

Kimlik doğrulamanız kusursuz olabilir. Yine de listenizdeki adreslerin önemli bir kısmı geçersizse geri dönen e-postalar (hard bounce) alan adı itibarınızı hızla aşındırır. Geri dönüş oranının %2'nin altında tutulması genel kabul gören bir hedeftir. Bunun üstü, sağlayıcılara "bu gönderici listesini kontrol etmiyor" mesajı verir.

Liste kalitesi için uygulanabilir adımlar:

1. **Veriyi güncel ve doğrulanmış kaynaktan alın.** [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi B2B iletişim verisi platformları, e-posta adreslerinin doğrulanma durumunu gösterir. "Doğrulanmış" etiketli kayıtlarla çalışmak geri dönüş riskini ciddi ölçüde azaltır.
2. **Gönderimden önce ikinci bir doğrulama yapın.** Özellikle birkaç aydır bekleyen listeler, ayrılan çalışanlar nedeniyle hızla eskir.
3. **"Catch-all" adreslerde dikkatli olun.** Her adresi kabul eden alan adlarında e-postanın gerçekten ulaşıp ulaşmadığı belirsizdir. Bu kayıtları küçük partilerle test edin.
4. **Şirket düzeyinde doğrulama yapın.** Şirketin hâlâ faaliyette olduğunu ve hedef profilinize uyduğunu kontrol etmek, alakasız gönderimleri azaltır. Bu süreci nasıl otomatikleştirebileceğinizi [n8n ile Türkiye'de lead şirket doğrulama rehberimizde](/blog/turkiyede-lead-sirket-dogrulama-n8n) adım adım anlattık.

Temiz liste aynı zamanda ekonomik bir karardır. Geçersiz adreslere giden her e-posta, alan adı itibarınızdan ve ekip zamanınızdan harcanmış bir kaynaktır.

## İçerik ve kişiselleştirme filtreleri nasıl etkiler?

Spam filtreleri yalnızca teknik kayıtlara değil, alıcı davranışına da bakar. Mesajlarınızın açılması, yanıtlanması ve "spam değil" olarak işaretlenmesi itibarınızı güçlendirir. Görmezden gelinmesi ve silinmesi ise zayıflatır. Bu yüzden içerik kalitesi doğrudan teslim edilebilirlik meselesidir.

Uygulanabilir içerik kuralları:

- **Kısa tutun.** 80–120 kelimelik, tek bir net soruyla biten mesajlar soğuk outbound'da genellikle daha iyi performans gösterir.
- **İlk e-postada bağlantı ve görsel kullanmayın.** Takip sayan pikseller ve çok sayıda link, spam puanını yükseltebilir. Açılma takibini kapatmayı değerlendirin, yanıt oranını ana metrik olarak alın.
- **Gerçek kişiselleştirme yapın.** Yalnızca `{Ad}` ve `{Şirket}` değişkenleri yeterli değildir. Alıcının sektörüne, son gelişmesine veya rolüne özgü bir gözlem ekleyin.
- **Şablon tekrarından kaçının.** Yüzlerce alıcıya birebir aynı metni göndermek, filtrelerin kolayca tanıdığı bir kalıptır. Yapay zekâ ile açılış cümlelerini çeşitlendirmek bu riski azaltır.

Yapay zekâ destekli kişiselleştirmenin outbound verimliliğine etkisini [B2B SaaS'ta AI ile outbound satış verimliliği vaka çalışmamızda](/blog/b2b-saas-ta-ai-ile-outbound-satis-verimliligi-basarili-bir-vaka-calismasi) somut süreçlerle inceledik. E-postayı tek kanal olarak görmemek de önemli. LinkedIn ile birlikte kurgulanan çok kanallı akışlar, e-posta hacmini düşürürken temas kalitesini artırır. LinkedIn tarafında profesyonel destek arıyorsanız [B2B LinkedIn yönetimi yapan Social Media Corner](https://socialmediacorner.co) bu kurgunun sosyal ayağını üstlenebilir.

## Gönderici itibarınızı nasıl izlersiniz?

Ölçmediğiniz şeyi yönetemezsiniz. Uyum bir kerelik kurulum değil, sürekli izleme gerektirir.

- **Google Postmaster Tools:** Alan adınızı doğruladıktan sonra Gmail'e giden trafiğiniz için spam oranını, kimlik doğrulama başarısını ve alan adı itibarını görebilirsiniz. Google, bu panelde toplu gönderici şartlarına uyum durumunu gösteren bir bölüm de sunuyor. Dikkat: veriler ancak belirli bir hacmin üzerinde görünür. Çok düşük hacimli göndericiler boş panel görebilir.
- **Yahoo Sender Hub:** Yahoo'nun göndericilere yönelik kaynak ve geri bildirim merkezi. Şikayet geri bildirim döngüsüne (feedback loop) kayıt olarak hangi alıcıların şikayet ettiğini görebilirsiniz.
- **DMARC raporları:** `rua` adresine gelen XML raporlar, alan adınız adına kimlerin e-posta gönderdiğini gösterir. Bu raporları okunabilir hale getiren araçlar kullanmak işinizi kolaylaştırır.
- **Kendi metrikleriniz:** Geri dönüş oranı, yanıt oranı ve olumsuz yanıt oranını kampanya ve mailbox bazında haftalık takip edin.

Bu metrikleri CRM'deki satış verisiyle birleştirdiğinizde teslim edilebilirlik ile gelir arasındaki bağı görürsünüz. Örneğin gelen kutusuna düşme oranındaki bir düşüş, birkaç hafta sonra toplantı sayısında ve dolayısıyla [lead başına maliyette](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) kendini gösterir.

## 30 günlük uyum planı

Mevcut outbound operasyonunuzu yeni kurallara uyumlu hale getirmek için uygulanabilir bir takvim:

**1. hafta: Denetim**
1. E-posta gönderen tüm araçları listeleyin (Workspace, CRM, bülten aracı, outbound platformu, fatura sistemi).
2. Her alan adı için SPF, DKIM ve DMARC durumunu kontrol edin.
3. Son 30 günün gönderim hacmini ana alan adı bazında hesaplayın.

**2. hafta: Teknik düzeltmeler**
1. SPF kayıtlarını tek kayıtta birleştirin, kullanılmayan araçları çıkarın.
2. Tüm gönderim araçları için DKIM'i alan adınız adına kurun.
3. `p=none` DMARC kaydı yayınlayın ve rapor adresini tanımlayın.
4. Google Postmaster Tools'a alan adlarınızı ekleyin.

**3. hafta: Altyapı ayrıştırma**
1. Outbound için ikincil alan adları satın alın ve yapılandırın.
2. Yeni mailbox'ları oluşturun ve ısınma sürecini başlatın.
3. Pazarlama bülteni ile soğuk outbound trafiğini farklı alan adlarına ayırın.

**4. hafta: Süreç ve içerik**
1. Mevcut listelerinizi yeniden doğrulayın, geçersiz ve riskli kayıtları ayıklayın.
2. Dizileri 3–4 adıma indirin, her mesaja net bir çıkış cümlesi ekleyin.
3. Olumsuz yanıt ve abonelikten çıkma taleplerinin CRM'e otomatik işlenmesini sağlayın.
4. Haftalık teslim edilebilirlik raporu için sorumlu belirleyin.

Bu planı kendi ekibinizle yürütmek için zaman veya teknik kapasite yoksa, outbound altyapısını uçtan uca yöneten bir ekiple çalışmak daha hızlı sonuç verebilir. [B2B SaaS şirketlerine outbound satış ve lead generation hizmeti sunan SAAS Corner](https://saascorner.co), alan adı kurulumundan liste hazırlığına ve dizi yönetimine kadar bu süreci yürütür.

## Sık sorulan sorular

### Günde 5.000'den az e-posta gönderiyorsam bu kurallar beni etkiler mi?

Evet, kısmen. SPF veya DKIM ile kimlik doğrulama, geçerli DNS kayıtları ve %0,3'ün altında spam şikayet oranı tüm göndericiler için geçerlidir. DMARC ve tek tıkla abonelikten çıkma ise toplu göndericiler için zorunludur. Yine de bunları baştan kurmak hem güvenli hem de düşük maliyetlidir.

### Soğuk e-posta Google ve Yahoo kurallarıyla yasaklandı mı?

Hayır, kurallar soğuk e-postayı yasaklamıyor. Kimliği doğrulanmış, hedefli ve alıcıların şikayet etmediği gönderimleri teşvik ediyor. Düşük kaliteli listelerle yapılan yüksek hacimli kampanyalar ise artık sistematik olarak filtreleniyor.

### Spam şikayet oranım %0,3'ü aşarsa ne olur?

Gmail, mesajlarınızı spam klasörüne yönlendirmeye veya geçici olarak reddetmeye başlayabilir. Oran yüksek kaldıkça kısıtlamalar ağırlaşır. Böyle bir durumda gönderimi hemen yavaşlatın, hedeflemeyi daraltın ve oran %0,1 civarına inene kadar hacmi kademeli artırın.

### Outbound için neden ayrı alan adı kullanmalıyım?

Soğuk outbound, doğası gereği kurumsal yazışmalardan daha yüksek risk taşır. Ayrı alan adı kullanmak, olası bir itibar kaybının ana alan adınızdaki müşteri iletişimini, faturaları ve iş e-postalarını etkilemesini önler. İkincil alan adlarının da tam kimlik doğrulama kayıtlarıyla yapılandırılması gerekir.

## Sonuç

Google ve Yahoo'nun gönderici kuralları, B2B outbound'u daha zor değil, daha disiplinli hale getirdi. SPF, DKIM ve DMARC kayıtlarını doğru kuran, spam şikayet oranını yakından izleyen, temiz listelerle çalışan ve alıcıya kolay çıkış yolu sunan ekipler gelen kutusuna ulaşmaya devam ediyor. Rakipleri filtrelere takıldıkça bu ekipler görünürlük de kazanıyor. Kısacası teknik uyum yalnızca başlangıç noktası. Asıl fark, doğru kişiye doğru mesajı makul hacimde gönderen bir sistem kurmaktan geliyor.

Outbound altyapınızın yeni kurallara uygun olup olmadığını değerlendirmek ya da teslim edilebilirliği yüksek bir lead generation süreci kurmak istiyorsanız [Corner Group ekibiyle iletişime geçin](/iletisim). Mevcut durumunuzu birlikte inceleyip size özel bir yol haritası çıkaralım.
