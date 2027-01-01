---
title: "B2B Lead Kaynağı Takibi: UTM ve CRM Kurulumu"
description: "Lead'lerin hangi kanaldan geldiğini ve hangisinin satışa dönüştüğünü ölçmek için UTM kurulumunu ve CRM kaynak alanlarını adım adım anlatıyoruz."
date: "2027-01-02"
category: "Lead Generation"
image: "https://images.pexels.com/photos/31738798/pexels-photo-31738798.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "B2B Lead Kaynağı Takibi: UTM ve CRM Kurulumu"
alt: "b2b-lead-source-tracking-utm-crm-setup"
---

B2B lead kaynağı takibi, her lead'in hangi kanal, kampanya ve içerikten geldiğini **UTM parametreleriyle yakalayıp form aracılığıyla CRM'deki sabit alanlara yazmak** demektir. Doğru kurulumun üç parçası vardır: tutarlı bir UTM adlandırma standardı, UTM değerlerini gizli form alanlarıyla CRM'e taşıyan teknik altyapı ve UTM'in ulaşamadığı kanallar (outbound, fuar, referans, telefon) için manuel ama kurallı bir kaynak alanı. Bu üçü birlikte çalıştığında "Bu ay hangi kanal bize gerçekten satış getirdi?" sorusu tahminle değil, CRM raporuyla cevaplanır.

Birçok B2B şirkette pazarlama ekibi Google Analytics'teki dönüşümlere, satış ekibi ise CRM'deki kapanan fırsatlara bakar ve iki tablo birbirini tutmaz. Kaynak alanının yarısı boştur, kalan yarısında "Web", "İnternet", "web sitesi" ve "Website" aynı anlama gelen dört ayrı değer olarak durur. Bu yazıda, lead kaynağını ilk temastan kapanan anlaşmaya kadar izlenebilir hale getiren kurulumu adım adım anlatıyoruz. Adlandırma kurallarını, CRM alan yapısını, form entegrasyonunu, dijital olmayan kanalları ve raporlamayı ele alıyoruz.

## Lead kaynağı takibi neden bu kadar sık bozuluyor?

Sorun genellikle teknik değil, süreçseldir. Aşağıdaki durumlardan en az ikisi çoğu şirkette aynı anda yaşanır:

- **Herkes UTM'i kendi bildiği gibi yazıyor.** Bir kampanyada `utm_source=LinkedIn`, diğerinde `linkedin.com`, üçüncüsünde `li` kullanılıyor. Analitik araçları bunları üç ayrı kaynak olarak sayıyor.
- **UTM değerleri web sitesinde kalıyor, CRM'e hiç ulaşmıyor.** Ziyaretçi UTM'li bir linkle geliyor, birkaç sayfa geziyor, formu dolduruyor. Form ise yalnızca ad, e-posta ve şirket bilgisini gönderiyor. Kampanya bilgisi yolda kayboluyor.
- **Kaynak alanı serbest metin.** Satış temsilcisi lead'i elle girerken aklına ne gelirse yazıyor. Altı ay sonra bu alandan rapor almak imkânsız hale geliyor.
- **İlk ve son dokunuş karıştırılıyor.** Bir lead önce bir blog yazısından gelip bülten aboneliği yapıyor, üç ay sonra bir Google Ads reklamına tıklayıp demo talep ediyor. Kaynak alanının üzerine yazıldığı için ilk kanal tamamen görünmez oluyor.
- **Dijital olmayan kanallar hiç kaydedilmiyor.** Fuardan, referanstan veya soğuk aramadan gelen lead'ler ya "Diğer" olarak işaretleniyor ya da hiç işaretlenmiyor.

Bu sorunların sonucu somut bir iş kaybıdır. Bütçe, performansı ölçülemeyen kanallara gitmeye devam eder. Gerçekten satış getiren kanal ise "lead sayısı düşük" diye kesilebilir. Kanal bazlı maliyeti doğru hesaplamak için önce kaynağın doğru kaydedilmesi gerekir. Bu konuyu [kanal bazlı B2B lead maliyeti hesaplama rehberimizde](/blog/b2b-lead-maliyeti-nasil-hesaplanir) ayrıntılı ele aldık.

## Kuruluma başlamadan önce bilmeniz gereken kavramlar

### UTM parametreleri nedir?

UTM, bir linkin sonuna eklenen ve ziyaretçinin nereden geldiğini tanımlayan beş standart parametredir:

- **utm_source:** Trafiğin geldiği platform veya yer (ör. `google`, `linkedin`, `newsletter`)
- **utm_medium:** Kanal türü (ör. `cpc`, `paid-social`, `email`, `organic-social`)
- **utm_campaign:** Kampanyanın adı (ör. `2025-q2-erp-cfo-webinar`)
- **utm_content:** Aynı kampanya içindeki varyasyon (ör. `video-a`, `carousel-b`)
- **utm_term:** Genellikle arama reklamlarında anahtar kelime

Örnek bir link şöyle görünür:

`https://siteniz.com/demo?utm_source=linkedin&utm_medium=paid-social&utm_campaign=2025-q2-erp-cfo-webinar&utm_content=video-a`

### İlk dokunuş, son dokunuş ve orijinal kaynak

B2B satış döngüleri haftalar, hatta aylar sürebilir. Bu yüzden tek bir "kaynak" alanı yeterli olmaz. En az iki ayrı bilgiyi saklamanız gerekir:

- **İlk dokunuş (first touch):** Kişinin sizinle ilk tanıştığı kanal. Bu alan bir kez yazılır ve bir daha değişmez. Farkındalık yaratan kanalları ölçmek için kullanılır.
- **Son dokunuş (last touch / conversion source):** Kişiyi son dönüşüm aksiyonuna (demo talebi, teklif isteği) götüren kanal. Her yeni dönüşümde güncellenir.

Bir örnekle açalım. Bir lojistik firmasının operasyon müdürü Mart ayında LinkedIn'deki organik bir gönderiden blogunuza geliyor ve bir e-kitap indiriyor. Mayıs'ta "rota optimizasyon yazılımı" aramasıyla Google Ads reklamınıza tıklayıp demo talep ediyor. Doğru kurulmuş bir CRM'de bu kişinin ilk dokunuşu `linkedin / organic-social`, son dokunuşu `google / cpc` olarak görünür. Yanlış kurulmuş bir CRM'de ise yalnızca Google Ads görünür ve LinkedIn'deki içerik çalışmasının katkısı sıfırlanır.

## Adım 1: UTM adlandırma standardını yazılı hale getirin

UTM kurulumunun en önemli adımı bir araç değil, tek sayfalık bir kural dokümanıdır. Bu doküman yoksa en iyi teknik altyapı bile birkaç ay içinde dağınık veriye dönüşür.

### Temel kurallar

1. **Her şey küçük harf.** `LinkedIn` ve `linkedin` çoğu araçta iki ayrı değer olarak sayılır. Tek kural koyun: sadece küçük harf.
2. **Boşluk yok, ayraç olarak tire.** `erp webinar` yerine `erp-webinar`. Alt çizgi ve tireyi karıştırmayın, birini seçin.
3. **Türkçe karakter yok.** `ihracat-ozel` evet, `ihracat-özel` hayır. URL kodlaması yüzünden `%C3%B6` gibi okunmaz değerler oluşur.
4. **Medium değerleri kapalı bir listeden seçilir.** Serbest yazıma izin vermeyin.
5. **Kampanya adı bir kalıba uyar.** Örneğin `yıl-çeyrek-ürün/segment-kampanya türü`.

### Örnek kapalı değer listesi

**utm_medium için izin verilen değerler:**

- `cpc`: Arama reklamları (Google Ads, Bing)
- `paid-social`: Ücretli sosyal medya (LinkedIn Ads, Meta Ads)
- `organic-social`: Şirket ve çalışan hesaplarından organik paylaşımlar
- `email`: Bülten ve pazarlama e-postaları
- `outbound-email`: Soğuk e-posta dizileri
- `partner`: İş ortağı ve bayi yönlendirmeleri
- `referral`: Müşteri referans programı
- `event`: Fuar, webinar ve etkinlik
- `display`: Görüntülü reklam ağı

**utm_source için örnek değerler:** `google`, `linkedin`, `meta`, `newsletter`, `apollo`, `lemlist`, `partner-adi`, `fuar-adi-2025`

**utm_campaign için kalıp:** `2025-q2-lojistik-demo`, `2025-q3-cfo-webinar`, `2025-q4-fuar-takip`

### UTM üreticisi kullanın

Ekibe "kuralları okuyun ve uygulayın" demek yetmez. Paylaşılan bir Google Sheets dosyasında açılır listelerle çalışan basit bir UTM üreticisi hazırlayın. Kullanıcı source, medium ve campaign değerlerini listeden seçsin, link formülle otomatik oluşsun. Her üretilen link aynı tabloda tarih ve sorumlu kişiyle kayıt altına alınsın. Bu yöntemle üç ay sonra "bu kampanyayı kim, neden açtı?" sorusuna da cevap bulursunuz.

## Adım 2: CRM'de hangi alanlar olmalı?

UTM değerlerinin CRM'de karşılanacağı alanları önceden oluşturmalısınız. Pratikte işe yarayan minimum alan yapısı şöyledir:

### Kişi (contact/lead) düzeyinde alanlar

- **Lead Kaynağı (ana kategori):** Açılır liste. Örnek değerler: Ücretli Arama, Ücretli Sosyal, Organik Arama, Organik Sosyal, E-posta Pazarlama, Outbound, Etkinlik/Fuar, Referans, İş Ortağı, Doğrudan. **En fazla 10-12 değer** olmalı.
- **İlk Dokunuş Source / Medium / Campaign:** Üç ayrı metin alanı. Yalnızca boşsa yazılır, asla üzerine yazılmaz.
- **Son Dokunuş Source / Medium / Campaign:** Üç ayrı metin alanı. Her form gönderiminde güncellenir.
- **İlk Giriş Sayfası (landing page):** Kişinin siteye ilk girdiği URL.
- **Referrer:** UTM yoksa tarayıcının bildirdiği yönlendiren site.
- **İlk Dönüşüm Tarihi:** Kaynak analizini zaman içinde yapabilmek için gereklidir.
- **Kaynak Detayı:** Dijital olmayan kanallar için serbest ama kısa bir açıklama alanı (ör. fuar adı, referans veren müşterinin adı).

### Fırsat (deal/opportunity) düzeyinde alanlar

Kaynak bilgisini yalnızca kişi kaydında tutmak, gelir raporlamasını zorlaştırır. Fırsat oluşturulduğunda kişinin **Lead Kaynağı** ve **İlk Dokunuş Campaign** değerlerinin fırsata otomatik kopyalanmasını sağlayın. HubSpot, Pipedrive, Salesforce ve Zoho gibi araçların hepsinde bunu iş akışı (workflow) veya otomasyon kuralıyla yapabilirsiniz. Böylece "2025 Q2 CFO webinarından gelen lead'ler toplam ne kadar pipeline ve kapanan gelir yarattı?" sorusunu tek raporla cevaplarsınız.

Hâlâ Excel'de lead takibi yapıyorsanız bu alan yapısını geçiş sırasında kurmak, sonradan eklemekten çok daha kolaydır. Eski kayıtlarda kaynak bilgisi eksikse bunları "Bilinmiyor (geçiş öncesi)" gibi ayrı bir değerle işaretleyin. Böylece geçmiş veri, yeni kurulumun raporlarını kirletmez.

## Adım 3: UTM değerleri formdan CRM'e nasıl taşınır?

Bu adım teknik açıdan en kritik olanıdır. Mantık basittir: ziyaretçi UTM'li bir linkle geldiğinde değerleri tarayıcıda saklayın, form doldurulduğunda gizli alanlar aracılığıyla CRM'e gönderin.

### Gizli alan (hidden field) yöntemi

1. Web formunuza görünmeyen alanlar ekleyin: `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`, `landing_page`, `referrer`.
2. Ziyaretçi siteye geldiğinde URL'deki UTM parametrelerini okuyan küçük bir JavaScript kodu çalıştırın.
3. Bu değerleri çerez veya `localStorage` ile saklayın. Böylece ziyaretçi beş sayfa gezdikten sonra formu doldursa bile değerler kaybolmaz.
4. Form yüklendiğinde saklanan değerleri gizli alanlara yazın.
5. Form gönderildiğinde bu alanları CRM'deki ilgili özel alanlarla eşleştirin.

Basitleştirilmiş bir örnek mantık:

```javascript
const params = new URLSearchParams(window.location.search);
const keys = ['utm_source','utm_medium','utm_campaign','utm_content','utm_term'];

keys.forEach(k => {
  const v = params.get(k);
  // İlk dokunuş: yalnızca daha önce kayıt yoksa yaz
  if (v && !localStorage.getItem('ft_' + k)) localStorage.setItem('ft_' + k, v);
  // Son dokunuş: her UTM'li ziyarette güncelle
  if (v) localStorage.setItem('lt_' + k, v);
});

if (!localStorage.getItem('ft_landing')) {
  localStorage.setItem('ft_landing', window.location.pathname);
  localStorage.setItem('ft_referrer', document.referrer || 'direct');
}
```

Bu kod, ilk ve son dokunuşu ayrı ayrı sakladığı için Adım 2'deki alan yapısıyla doğrudan uyumludur. Kullandığınız form aracına göre (HubSpot formları, Typeform, Gravity Forms, Webflow formları vb.) gizli alanların doldurulma yöntemi farklılık gösterebilir. Kurulum sonrası mutlaka test edin.

### Çerez onayı ve KVKK

Türkiye'de KVKK, Avrupa'dan gelen trafik için ise GDPR kapsamında analitik amaçlı çerez ve yerel depolama kullanımı için çerez politikanızın ve onay mekanizmanızın bu kullanımı kapsaması gerekir. Ziyaretçi analitik çerezleri reddettiyse değerleri saklamayın. Bu durumda lead, kaynağı "Bilinmiyor" olarak CRM'e düşer. Kesin uygulama için hukuk danışmanınızla çalışın. Teknik olarak doğru kurulum, onay durumunu kontrol eden bir koşul içermelidir.

### Platform içi formlar için ayrı eşleştirme

Google Ads ve LinkedIn'in kendi lead formları web sitenizden geçmez. Bu yüzden UTM bu formlarda çalışmaz. Kaynak bilgisini entegrasyon katmanında sabit değer olarak eklemeniz gerekir. Örneğin LinkedIn Lead Gen formundan CRM'e gelen her kayda otomatik olarak `linkedin / paid-social / kampanya adı` yazılmalıdır. Kampanya adı, platformdan gelen veride genellikle mevcuttur. Bu eşleştirmenin nasıl yapılacağını [Google Ads lead formu ile B2B lead toplama](/blog/google-ads-lead-formu-b2b-lead-toplama-rehberi) ve [LinkedIn Lead Gen formu kurulum rehberi](/blog/linkedin-lead-gen-formu-b2b-kurulum-rehberi) yazılarımızda platform bazında anlattık.

### Test protokolü

Kurulumu canlıya almadan önce en az şu beş senaryoyu test edin:

1. UTM'li linkle gel, doğrudan formu doldur. Tüm değerler CRM'e düştü mü?
2. UTM'li linkle gel, 4-5 sayfa gez, sonra formu doldur. Değerler korundu mu?
3. UTM'li linkle gel, tarayıcıyı kapat, ertesi gün doğrudan gelip formu doldur. İlk dokunuş korundu mu?
4. Farklı bir UTM ile tekrar gel ve ikinci bir form doldur. Son dokunuş güncellendi mi, ilk dokunuş sabit kaldı mı?
5. Çerezleri reddet ve formu doldur. Kayıt "Bilinmiyor" olarak mı düştü?

## Adım 4: UTM'in ulaşamadığı kanalları nasıl takip edersiniz?

B2B'de pipeline'ın önemli bir kısmı web formundan gelmez. Outbound, fuar, referans ve telefon kanalları için farklı ama aynı derecede disiplinli bir yöntem gerekir.

### Outbound e-posta ve LinkedIn mesajları

Outbound dizilerinde iki katmanlı takip yapın:

- **Liste kaynağı:** Lead'i CRM'e aktarırken hangi araçtan veya listeden geldiğini işaretleyin. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) üzerinden oluşturulan bir listeyi içe aktarırken `Lead Kaynağı = Outbound`, `İlk Dokunuş Source = apollo`, `İlk Dokunuş Campaign = 2025-q2-lojistik-cfo` değerlerini toplu olarak atayın.
- **E-posta içindeki linkler:** Dizideki e-postalarda web sitenize link veriyorsanız `utm_medium=outbound-email` ile etiketleyin. Böylece outbound e-postadan siteye gelip form dolduran kişiler "Organik" veya "Doğrudan" olarak yanlış sınıflandırılmaz.

Bir noktaya dikkat edin: Soğuk e-postalarda fazla sayıda takip linki ve uzun UTM'li URL kullanmak teslim edilebilirliği olumsuz etkileyebilir. İlk e-postalarda link kullanımını minimumda tutun.

Outbound'u dış bir ekiple yürütüyorsanız kaynak etiketleme kurallarını sözleşmenin ve raporlamanın bir parçası yapın. Özellikle B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti veren SAAS Corner](https://saascorner.co) gibi ekiplerle çalışırken, CRM'e aktarılan her kaydın hangi dizi ve segmentten geldiğinin baştan tanımlanması, kanal performansını şeffaf biçimde ölçmenin ön koşuludur.

### Fuar ve etkinlikler

Fuar lead'leri genellikle kartvizit fotoğrafları, Excel dosyaları veya rozet tarama uygulamaları üzerinden gelir. Bu kayıtları içe aktarırken:

- `Lead Kaynağı = Etkinlik/Fuar`
- `İlk Dokunuş Source = fuar-adi-2025` (ör. `win-eurasia-2025`)
- `Kaynak Detayı = stant ziyareti / demo / toplantı`

gibi sabit değerleri toplu olarak atayın. Fuar sonrası takip e-postalarındaki linkleri de `utm_medium=event` ile etiketleyin. Fuar öncesinde hedef listenin nasıl hazırlanacağını [fuar katılımcı listesinden lead bulma rehberimizde](/blog/fuar-katilimci-listesinden-lead-bulma) anlattık.

### Referans ve iş ortakları

Referans programı kuruyorsanız her müşteriye veya iş ortağına özel bir UTM'li link ya da benzersiz bir form verin. Örneğin `utm_source=partner-abc&utm_medium=partner`. Telefonla veya e-postayla gelen referanslarda ise satış temsilcisinin `Kaynak Detayı` alanına referansı veren kişiyi yazması zorunlu olmalıdır. Bu kurgunun detayları için [B2B referans programı kurulum rehberimize](/blog/b2b-referans-programi-nasil-kurulur) göz atabilirsiniz.

### Telefon ve doğrudan gelen talepler

Gelen aramalar için en pratik yöntem, satış temsilcisinin ilk görüşmede "Bizi nereden duydunuz?" sorusunu sorması ve cevabı kapalı bir listeden seçmesidir. Bu "kendi beyanı" (self-reported attribution) verisi, UTM verisiyle çelişebilir ve bu normaldir. Örneğin UTM `google / cpc` derken kişi "Bir podcast'te duydum, sonra Google'da aradım" diyebilir. Her iki bilgiyi ayrı alanlarda saklayın. Kendi beyanı, özellikle podcast, topluluk ve ağızdan ağıza yayılma gibi ölçülmesi zor kanallar için değerli bir sinyaldir.

### Kaynak alanını zorunlu hale getirin

Manuel oluşturulan her lead ve fırsat kaydında **Lead Kaynağı** alanını zorunlu yapın. CRM'iniz izin veriyorsa, kaynak seçilmeden fırsatın "Nitelikli" aşamasına geçmesini engelleyin. Bu tek kural, boş kaynak alanı sorununun büyük kısmını çözer.

## Adım 5: Kaynak verisini anlamlı raporlara dönüştürün

Veri toplandıktan sonra asıl değer raporlamada ortaya çıkar. Lead sayısına bakmak yetmez. Her kanalı huninin tamamında değerlendirmelisiniz.

### Kurmanız gereken temel raporlar

1. **Kaynak bazlı huni raporu:** Her Lead Kaynağı için lead sayısı, nitelikli lead (MQL/SQL) sayısı, oluşan fırsat sayısı, kazanılan fırsat sayısı ve dönüşüm oranları.
2. **Kaynak bazlı pipeline ve gelir:** Her kanalın ürettiği toplam pipeline değeri ve kapanan gelir.
3. **Kampanya bazlı performans:** İlk Dokunuş Campaign değerine göre hangi kampanyaların fırsata dönüştüğü.
4. **Kaynak bazlı satış döngüsü süresi:** Hangi kanaldan gelen lead'ler daha hızlı kapanıyor?
5. **İlk ve son dokunuş karşılaştırması:** Farkındalık yaratan kanallar ile dönüşümü tetikleyen kanallar arasındaki ilişki.

### Örnek bir yorum

Varsayımsal bir senaryo düşünelim. Bir çeyrekte Google Ads 120 lead, outbound 45 lead, referans programı ise 12 lead getirmiş olsun. Yalnızca lead sayısına bakan bir yönetici referans programını önemsiz bulabilir. Kaynak bazlı huni raporu ise farklı bir tablo çizebilir: Google Ads lead'lerinin küçük bir kısmı fırsata dönüşmüşken, referans lead'lerinin yarısından fazlası fırsat aşamasına ulaşmış ve daha kısa sürede kapanmış olabilir. Bu tür bir içgörü, ancak kaynak bilgisinin fırsat ve gelir verisine bağlanmasıyla mümkün olur.

Kaynak verisi lead scoring modelinize de girdi olarak eklenebilir. Tarihsel olarak yüksek dönüşüm oranı gösteren kaynaklardan gelen lead'lere ek puan vermek, satış ekibinin önceliklendirmesini iyileştirir.

## Kurulum ne kadar sürer ve maliyeti ne kadar?

Kurulumun süresi ve maliyeti, mevcut altyapınıza ve kanal sayınıza göre değişir. Genel bir çerçeve çizmek gerekirse:

- **UTM standardı ve üretici tablo:** Birkaç saatlik çalışma. Maliyet neredeyse sıfır, ancak ekip içinde uzlaşma gerektirir.
- **CRM alan yapısı ve otomasyonlar:** Alanların oluşturulması ve fırsata kopyalama kurallarının yazılması çoğu CRM'de bir iş günü içinde tamamlanabilir. Ek lisans gerekip gerekmediği, kullandığınız CRM planının özel alan ve iş akışı desteğine bağlıdır.
- **Form entegrasyonu (gizli alanlar ve script):** Web sitenizin altyapısına göre birkaç saatten birkaç güne kadar sürebilir. Teknik ekip veya ajans desteği gerekebilir.
- **Platform formları ve outbound araç entegrasyonları:** Zapier, Make veya yerel entegrasyonlarla yapılır. Kanal başına ayrı eşleştirme gerekir.
- **Raporlama panoları:** İlk versiyon birkaç gün içinde hazırlanabilir. Gerçek değer, 2-3 aylık veri biriktikten sonra ortaya çıkar.

Özetle, küçük ve orta ölçekli bir B2B şirket için kurulum genellikle **1-3 hafta** arasında tamamlanır. En büyük maliyet kalemi araç değil, **disiplinin sürdürülmesidir**.

## En sık yapılan hatalar ve nasıl önlenir?

- **İç linklere UTM eklemek:** Kendi sitenizdeki sayfalar arası linklere UTM koymak, oturumu yeniden başlatır ve orijinal kaynağı siler. UTM yalnızca dış kaynaklardan sitenize gelen linklerde kullanılmalıdır.
- **İlk dokunuş alanının üzerine yazmak:** CRM otomasyonlarında "yalnızca boşsa güncelle" koşulunu unutmak, en değerli bilgiyi yok eder.
- **Çok fazla Lead Kaynağı değeri:** 30 seçenekli bir açılır liste, satış ekibinin rastgele seçim yapmasına yol açar. Ana kategorileri sade tutun, detayı alt alanlara bırakın.
- **Kısa link servislerinin UTM'i kırması:** Bazı link kısaltıcılar veya yönlendirmeler parametreleri düşürebilir. Her kısa linki canlıya almadan önce test edin.
- **Periyodik kontrol yapmamak:** Ayda bir kez "Bilinmiyor" ve "Doğrudan" kaynaklı kayıtların oranını kontrol edin. Bu oran aniden artıyorsa bir form veya entegrasyon bozulmuş olabilir.
- **Organik sosyal paylaşımları etiketlememek:** Şirket ve çalışan LinkedIn paylaşımlarındaki linkler UTM'siz kalırsa bu trafik "Referral" veya "Doğrudan" olarak görünür. Organik LinkedIn içeriğini düzenli üretiyorsanız, örneğin [B2B LinkedIn yönetimi yapan Social Media Corner](https://socialmediacorner.co) gibi bir ekiple çalışıyorsanız, paylaşımlardaki linkler için de `utm_medium=organic-social` standardını ortak kural haline getirin.

## Sık sorulan sorular

### UTM parametreleri Google Analytics'te görünüyorsa neden CRM'e de aktarmam gerekiyor?

Google Analytics oturum ve dönüşüm düzeyinde çalışır ve hangi ziyaretin satışa dönüştüğünü bilmez. CRM ise kişiyi, fırsatı ve kapanan geliri tutar. UTM değerlerini CRM'e taşımadığınız sürece bir kampanyanın ne kadar gelir yarattığını kişi bazında ölçemezsiniz.

### İlk dokunuş mu, son dokunuş mu kullanmalıyım?

İkisini birden saklamalısınız, çünkü farklı soruları cevaplarlar. İlk dokunuş hangi kanalın yeni kişileri size tanıttığını, son dokunuş hangi kanalın dönüşümü tetiklediğini gösterir. Bütçe kararlarında iki raporu birlikte değerlendirmek, tek modelin yaratacağı yanıltıcı sonuçları önler.

### Outbound lead'lerde UTM kullanmak teslim edilebilirliği bozar mı?

Tek başına UTM bir sorun yaratmaz. Ancak soğuk e-postalarda çok sayıda link, uzun takip URL'leri ve yönlendirme zincirleri spam filtrelerinin dikkatini çekebilir. İlk temas e-postalarında link kullanımını minimumda tutun, kaynak bilgisini ise listeyi CRM'e aktarırken toplu olarak atayın.

### Geçmiş lead'lerin kaynağını sonradan düzeltebilir miyim?

Kısmen düzeltebilirsiniz. Reklam platformlarından indirilen lead listeleri, fuar dosyaları ve e-posta aracı kayıtları eşleştirilerek bazı geçmiş kayıtların kaynağı geriye dönük doldurulabilir. Eşleştirilemeyen kayıtları "Bilinmiyor (geçiş öncesi)" olarak işaretleyip yeni raporlardan ayrı tutmak en güvenli yöntemdir.

## Sonuç

B2B lead kaynağı takibi, bir analitik ayarından çok bir operasyon disiplinidir. Yazılı bir UTM standardı, ilk ve son dokunuşu ayrı tutan bir CRM alan yapısı, UTM değerlerini gizli alanlarla CRM'e taşıyan bir form entegrasyonu ve dijital olmayan kanallar için zorunlu kaynak alanları bir araya geldiğinde, hangi kanalın gerçekten pipeline ve gelir ürettiğini net biçimde görürsünüz. Bu görünürlük, bütçeyi doğru kanala yönlendirmenin ve satış ekibinin zamanını en verimli lead'lere ayırmanın temelidir.

Kaynak takibini CRM'inizde uçtan uca kurmak, form ve platform entegrasyonlarını otomatikleştirmek ya da kanal bazlı raporlamayı hayata geçirmek istiyorsanız Sales Corner ekibi olarak yardımcı olabiliriz. Mevcut yapınızı birlikte değerlendirmek için [görüşme planlayın](/iletisim).
