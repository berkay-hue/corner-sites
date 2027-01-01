---
title: "Google Ads Dönüşüm İzleme: B2B Form Takibi Rehberi"
description: "Google Ads'te B2B form gönderimleri ve telefon aramaları nasıl doğru ölçülür? Dönüşüm etiketi kurulumu, sahte dönüşümler ve CRM eşleştirme adımları."
date: "2027-01-01"
category: "Rehber"
image: "https://images.pexels.com/photos/7691772/pexels-photo-7691772.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Google Ads Dönüşüm İzleme: B2B Form Takibi Rehberi"
alt: "google-ads-conversion-tracking-b2b-forms"
---

Google Ads dönüşüm izleme, bir kullanıcının reklama tıkladıktan sonra web sitenizde gerçekleştirdiği değerli eylemleri (form gönderimi, demo talebi, telefon araması) ölçüp Google Ads hesabınıza geri raporlama sürecidir. B2B şirketlerde bu süreç form gönderimini saymakla bitmez. Formu dolduran kişinin nitelikli bir lead olup olmadığı, satış fırsatına ve kazanılmış anlaşmaya dönüşüp dönüşmediği de CRM'den Google Ads'e geri taşınmalıdır. Bu yapı doğru kurulduğunda Google'ın teklif algoritması "en çok form doldurtan" kitleye değil, "en çok satış getiren" kitleye bütçe harcamaya başlar.

Pek çok KOBİ'nin Google Ads hesabında dönüşüm sütunu dolu görünür ama satış ekibi lead kalitesinden şikâyet eder. Sorun çoğunlukla reklam metninde ya da anahtar kelimelerde değil, ölçüm altyapısındadır. Teşekkür sayfasını iki kez yükleyen kullanıcılar, spam bot gönderimleri, "bülten kaydı" ile "demo talebi"nin aynı dönüşüm olarak sayılması gibi hatalar algoritmayı yanlış yöne iter. Bu rehberde B2B form takibini sıfırdan, adım adım ve CRM entegrasyonuna kadar ele alıyoruz.

## Google Ads dönüşüm izleme B2B'de neden farklıdır?

E-ticarette dönüşüm ile gelir aynı anda oluşur. Kullanıcı ödeme yapar, değer bellidir ve Google Ads bunu anında görür. B2B'de durum farklıdır:

- **Satış döngüsü uzundur.** Bir form gönderimi ile imzalanan sözleşme arasında haftalar, hatta aylar geçebilir.
- **Lead kalitesi çok değişkendir.** Aynı formu bir öğrenci, bir rakip, bir iş arayan ve gerçek bir satın alma yetkilisi doldurabilir.
- **Karar birden fazla kişiye dağılır.** İlk formu dolduran kişi ile satın alma kararını veren kişi çoğu zaman aynı kişi değildir.
- **Hacim düşüktür.** Ayda 2.000 sipariş alan bir e-ticaret sitesine karşın bir B2B yazılım firması ayda 40–80 demo talebi alabilir. Bu da her dönüşümün algoritma için daha "ağır" bir sinyal olması anlamına gelir.

Bu nedenle B2B dönüşüm izleme üç katmanda düşünülmelidir: **sitede gerçekleşen eylem** (form gönderimi), **nitelik** (pazarlama nitelikli lead, satış nitelikli lead) ve **gelir** (kazanılan fırsat). İlk katman Google etiketiyle, diğer ikisi CRM'den çevrimdışı dönüşüm aktarımıyla ölçülür.

## Hangi form dönüşümlerini izlemelisiniz?

Kurulumdan önce bir dönüşüm envanteri çıkarın. Sitenizdeki her formu listeleyin ve iş değerine göre sınıflandırın. Tipik bir B2B sitesi için örnek tablo şöyledir:

1. **Demo / teklif talebi formu:** En yüksek niyetli eylem. Birincil dönüşüm.
2. **İletişim formu:** Niyet karışıktır, destek talepleri de buradan gelir. Birincil ya da ikincil, içeriğe göre.
3. **İçerik indirme (e-kitap, rapor):** Orta niyet. Genellikle ikincil.
4. **Bülten kaydı:** Düşük niyet. İkincil, yalnızca gözlem amaçlı.
5. **Webinar kaydı:** Orta niyet. İkincil.
6. **Telefon tıklaması / WhatsApp tıklaması:** Ayrı bir dönüşüm olarak izlenmeli. Değerlendirmesi kanala göre değişir.

Google Ads'te her dönüşüm işlemi **birincil (primary)** ya da **ikincil (secondary)** olarak işaretlenir. Birincil dönüşümler "Dönüşümler" sütununa yazılır ve akıllı teklif stratejileri yalnızca bunları optimize eder. İkincil dönüşümler "Tüm dönüşümler" sütununda görünür ama teklifi etkilemez.

**Altın kural:** Algoritmaya yalnızca gerçekten para kazandıran eylemleri birincil olarak verin. Bülten kaydını birincil yaparsanız Google size bol miktarda ucuz bülten abonesi getirir, demo talebi getirmez.

## Form takibi için hangi yöntemi seçmeli?

Form gönderimini yakalamanın birkaç yolu vardır. Hangisinin doğru olduğu formunuzun teknik yapısına bağlıdır.

### Teşekkür sayfası (URL tabanlı) takibi

Form gönderildikten sonra kullanıcı `/tesekkurler-demo` gibi ayrı bir sayfaya yönlendiriliyorsa en basit yöntem budur. Google Ads'te "sayfa görüntüleme" tabanlı bir dönüşüm oluşturur ve URL'yi tanımlarsınız.

- **Avantajı:** Kurulumu kolaydır, kod bilgisi gerektirmez.
- **Dezavantajı:** Sayfa yenilendiğinde, yer imine eklendiğinde ya da arama motorunda dizine girdiğinde sahte dönüşümler oluşur. Teşekkür sayfasına mutlaka `noindex` etiketi ekleyin ve dönüşüm sayımını "Bir" olarak ayarlayın.

### Google Tag Manager form gönderim tetikleyicisi

Sayfa yenilenmeden çalışan (AJAX) formlarda URL değişmez. Bu durumda Google Tag Manager'ın (GTM) "Form Gönderimi" tetikleyicisi kullanılabilir. Ancak bu tetikleyici modern JavaScript formlarında her zaman güvenilir çalışmaz. Doğrulama hatası olsa bile gönderim olarak algılayabilir.

### Öğe görünürlüğü tetikleyicisi

Form gönderildikten sonra ekranda "Teşekkürler, talebiniz alındı" gibi bir mesaj beliriyorsa GTM'in "Öğe Görünürlüğü" tetikleyicisiyle bu mesajın görünmesi dönüşüm olarak sayılabilir. Pratik bir ara çözümdür ama tasarım değiştiğinde kırılabilir.

### dataLayer olayı (önerilen yöntem)

En sağlam yöntem, form başarıyla gönderildiğinde geliştiricinizin sayfaya şu tür bir kod eklemesidir:

```javascript
window.dataLayer = window.dataLayer || [];
window.dataLayer.push({
  event: 'form_submit_success',
  form_name: 'demo_talebi',
  lead_email: 'kullanici@firma.com'
});
```

Bu olay yalnızca sunucu formu başarıyla kabul ettiğinde tetiklendiği için hatalı gönderimler sayılmaz. Ayrıca form adı gibi parametreler sayesinde tek bir GTM etiketiyle birden fazla formu ayrıştırabilirsiniz.

### Gömülü CRM formları (HubSpot, Zoho, Pipedrive)

HubSpot, Zoho veya Pipedrive formlarını sitenize gömdüyseniz form çoğunlukla ayrı bir betik ya da iframe içinde çalışır. GTM'in standart tetikleyicileri bu gönderimleri göremeyebilir. Bu araçların çoğu, form gönderildiğinde dinlenebilecek bir JavaScript olayı ya da callback sunar. Bu olayı dinleyip yukarıdaki gibi bir dataLayer push'una çevirmek en temiz çözümdür. HubSpot kullanıyorsanız, aracın yerel Google Ads entegrasyonu dönüşüm aktarımını da kolaylaştırır. Bu konuyu aşağıda ele alıyoruz.

## Adım adım kurulum: GTM ile form dönüşümü

Aşağıdaki adımlar, dataLayer yöntemini kullanan bir demo talep formu için hazırlanmıştır.

1. **Google Ads'te dönüşüm işlemi oluşturun.** Hedefler → Dönüşümler → Yeni dönüşüm işlemi → Web sitesi. Kategori olarak "Potansiyel müşteri formu gönderme"yi seçin. Adını anlaşılır koyun, örneğin "Demo Talebi – Form".
2. **Ayarları yapılandırın.** Değer, sayım ve dönüşüm penceresi ayarlarını bir sonraki bölümdeki önerilere göre girin.
3. **Dönüşüm kimliği ve etiketini kopyalayın.** "Google Etiket Yöneticisi'ni kullan" seçeneğinde size bir Dönüşüm Kimliği (ör. AW-123456789) ve Dönüşüm Etiketi verilir.
4. **GTM'de Conversion Linker etiketini kurun.** Tüm sayfalarda tetiklenmesi gerekir. Bu etiket, reklam tıklama bilgisini (GCLID) birinci taraf çerezde saklar. Atlanırsa dönüşümlerin önemli bir kısmı kaybolabilir.
5. **Özel olay tetikleyicisi oluşturun.** Tetikleyici türü: Özel Etkinlik, etkinlik adı: `form_submit_success`. Koşul olarak `form_name` değişkeni "demo_talebi" olduğunda tetiklenmesini sağlayın.
6. **Google Ads Dönüşüm İzleme etiketini ekleyin.** Kimlik ve etiketi girin, 5. adımdaki tetikleyiciye bağlayın.
7. **Önizleme modunda test edin.** Tag Assistant ile formu doldurun ve etiketin tam bir kez tetiklendiğini doğrulayın.
8. **Yayınlayın ve 24–48 saat bekleyin.** Google Ads'teki dönüşüm durumunun "Doğrulanmadı"dan "Dönüşümler kaydediliyor"a geçtiğini kontrol edin.

## Dönüşüm ayarları B2B için nasıl yapılandırılmalı?

Etiketin çalışması yetmez. Ayarlar yanlışsa veri yine yanıltıcı olur.

### Sayım: "Her biri" mi, "Bir" mi?

B2B lead formlarında **her zaman "Bir"** seçin. Aynı kişi bir reklam tıklamasından sonra hem demo formunu hem iletişim formunu doldurursa bu tek bir potansiyel müşteridir. "Her biri" ayarı e-ticaret satın almaları içindir.

### Dönüşüm penceresi

Varsayılan değer 30 gündür, en fazla 90 güne çıkarılabilir. B2B'de araştırma süreci uzun olduğundan form dönüşümleri için 30–60 gün, CRM'den aktarılan "kazanılan fırsat" dönüşümleri için 90 gün mantıklı bir başlangıçtır.

### Dönüşüm değeri

"Değer kullanma" seçeneği yerine her dönüşüme yaklaşık bir değer atayın. Örnek bir hesaplama:

- Ortalama ilk yıl sözleşme değeri: 120.000 TL
- Demo talebinden kazanılan anlaşmaya dönüşüm oranı: %10
- Demo talebinin beklenen değeri: 120.000 × 0,10 = **12.000 TL**

Aynı mantıkla, e-kitap indirmelerinin yalnızca %1'i satışa dönüşüyorsa bu dönüşümün değeri 1.200 TL olur. Bu değerler, ileride "Dönüşüm değerini en üst düzeye çıkar" veya hedef ROAS stratejilerine geçmenizi sağlar. Hesaplamada kullanacağınız oranları netleştirmek için [B2B satış hunisi dönüşüm oranları](/blog/b2b-satis-hunisi-donusum-oranlari) rehberimizdeki aşama aşama ölçüm yöntemini kullanabilirsiniz.

### İlişkilendirme modeli

Google Ads'te varsayılan model **veriye dayalı ilişkilendirme**dir. Yeterli veri yoksa Google bunu otomatik olarak yönetir. B2B için çoğu durumda varsayılanı korumak doğrudur. Kullanıcı genellikle önce genel bir aramayla gelip birkaç gün sonra marka aramasıyla dönüşür. Son tıklama modeli bu ilk temas noktasını görmez.

## Gelişmiş dönüşümler (Enhanced Conversions) nedir ve neden önemlidir?

Çerez kısıtlamaları, tarayıcı gizlilik özellikleri ve reklam engelleyiciler nedeniyle standart etiketler her dönüşümü yakalayamaz. **Potansiyel müşteriler için gelişmiş dönüşümler**, formda girilen e-posta adresini (ve isteğe bağlı olarak telefon numarasını) tarayıcıda SHA-256 ile karma hâline getirip Google'a gönderir. Google bu karma veriyi oturum açmış kullanıcı hesaplarıyla eşleştirerek ölçümü güçlendirir.

B2B'de bunun iki büyük faydası vardır:

1. **Ölçüm boşluklarını kapatır.** Özellikle cihaz değiştiren ya da çerezleri silen kullanıcılarda kayıp dönüşümler geri kazanılır.
2. **Çevrimdışı aktarımı kolaylaştırır.** CRM'den dönüşüm yüklerken GCLID yerine e-posta adresini eşleştirme anahtarı olarak kullanabilirsiniz. GCLID'nin kaybolduğu durumlarda bile satış verisi Google Ads'e geri bağlanır.

Kurulum için Google Ads'teki dönüşüm ayarlarında "Potansiyel müşteriler için gelişmiş dönüşümler"i açın, ardından GTM'de "Kullanıcı tarafından sağlanan veriler" değişkenine dataLayer'daki e-posta alanını bağlayın. Ham e-postayı Google'a açık metin olarak göndermediğinizden emin olun. Google etiketi karma işlemini kendisi yapar.

## CRM'den çevrimdışı dönüşümleri nasıl geri beslersiniz?

B2B dönüşüm izlemenin asıl değeri bu aşamada ortaya çıkar. Form gönderimi yalnızca başlangıçtır. Algoritmaya "bu lead nitelikliydi" ve "bu lead satışa dönüştü" bilgisini vermediğiniz sürece Google, formu dolduran herkesi aynı değerde görür.

### Adım 1: GCLID'yi yakalayın ve saklayın

Google Ads hesabınızda **otomatik etiketlemenin açık** olduğundan emin olun. Reklam tıklamasında URL'ye `gclid` parametresi eklenir. Bu parametreyi:

1. Sayfa yüklendiğinde URL'den okuyun,
2. 90 gün geçerli birinci taraf bir çerezde saklayın (kullanıcı başka sayfalara geçse de kaybolmasın),
3. Form gönderildiğinde gizli bir alanla (hidden field) CRM'e aktarın.

iOS trafiğinde `gbraid` ve `wbraid` parametreleri de görülebilir. Bunları da aynı mantıkla saklamak faydalıdır. Aynı formda UTM parametrelerini de yakalıyorsanız kurgu çok benzerdir. Detaylar için [UTM parametreleriyle lead kaynağı takibi](/blog/utm-parametreleri-lead-kaynagi-takibi-kobi-rehberi) rehberimize göz atabilirsiniz.

### Adım 2: CRM'de dönüşüm aşamalarını tanımlayın

Google Ads'te CRM aşamalarına karşılık gelen ayrı dönüşüm işlemleri oluşturun. Örnek:

- **Form Gönderimi** (web etiketiyle, ikincil)
- **MQL – Nitelikli Lead** (CRM'den, birincil, değer: 6.000 TL)
- **SQL – Satış Görüşmesi Yapıldı** (CRM'den, birincil, değer: 15.000 TL)
- **Kazanılan Fırsat** (CRM'den, birincil, gerçek sözleşme değeriyle)

Hacminiz düşükse tüm aşamaları birincil yapmak yerine algoritmaya yeterli sinyal sağlayacak en derin aşamayı birincil seçin. Ayda yalnızca 3–4 anlaşma kapatıyorsanız "Kazanılan Fırsat" tek başına teklif optimizasyonu için çok seyrek kalır. Bu durumda MQL veya SQL daha sağlıklı bir hedeftir.

### Adım 3: Aktarım yöntemini seçin

- **HubSpot:** Yerel Google Ads entegrasyonu, yaşam döngüsü aşaması değiştiğinde dönüşümü otomatik gönderebilir. Pipeline yapınız düzgün kurulu değilse önce [HubSpot'ta satış pipeline kurulumu](/blog/hubspot-satis-pipeline-kurulumu-adim-adim-rehber) adımlarını tamamlamanızı öneririz. Aşamalar karışıksa Google'a giden veri de karışık olur.
- **Zoho CRM:** Google Ads ile yerel bir entegrasyonu bulunur. GCLID alanını eşleştirip aşama bazlı aktarım yapılabilir.
- **Pipedrive ve diğerleri:** Yerel destek sınırlıysa n8n gibi bir otomasyon aracı idealdir. Örnek akış: Pipedrive'da fırsat "Kazanıldı" aşamasına geçer → n8n webhook ile tetiklenir → kişinin GCLID'si ve e-postası okunur → Google Ads API üzerinden dönüşüm, değer ve zaman damgasıyla yüklenir → işlem sonucu Slack kanalına bildirilir.
- **Manuel CSV yükleme:** Başlangıç için haftalık CSV yüklemesi de işe yarar ama sürdürülebilir değildir. Gecikmeli veri, algoritmanın öğrenme hızını düşürür.

**Önemli:** GCLID ile yüklenen dönüşümler, tıklamadan itibaren 90 gün içinde içe aktarılmalıdır. Satış döngünüz bundan uzunsa ara aşamaları (MQL, SQL) dönüşüm olarak kullanmak zorunlu hâle gelir.

## Onay modu ve KVKK açısından nelere dikkat etmelisiniz?

Form takibi kişisel veriyle doğrudan temas eder. Çerez kullanımı için ziyaretçiden açık rıza almanız, gelişmiş dönüşümlerde kullanılan e-posta gibi verilerin işlenmesini de aydınlatma metninizde açıkça belirtmeniz gerekir.

- **Çerez onay yönetimi:** Reklam çerezleri kullanıcı onay vermeden yüklenmemelidir. Avrupa Ekonomik Alanı'ndan trafik alıyorsanız Google'ın **Onay Modu v2** (Consent Mode v2) gereksinimleri de devreye girer. Onay modu, onay verilmediğinde çerezsiz sinyaller göndererek modellenmiş dönüşümlerin hesaplanmasına imkân tanır.
- **Aydınlatma metni:** Formun altında, verilerin reklam ölçümü amacıyla işlenebileceğini ve yurt dışındaki hizmet sağlayıcılara aktarılabileceğini açıklayın.
- **Veri işleyen sözleşmeleri:** Ajans veya otomasyon sağlayıcısıyla çalışıyorsanız sözleşmelerinizde veri işleme maddelerini netleştirin. Bu konudaki çerçeveyi [B2B sözleşmede KVKK veri işleme maddesi](/blog/b2b-sozlesmede-kvkk-veri-isleme-maddesi) yazımızda ayrıntılı ele aldık.

Bu rehber hukuki danışmanlık yerine geçmez. Kurulum öncesinde metinlerinizi bir hukukçuyla gözden geçirmeniz önerilir.

## Kurulumu nasıl test edersiniz?

Yayına almadan önce şu kontrol listesini uygulayın:

1. **Tag Assistant önizleme:** Formu gerçek veriyle doldurun. Dönüşüm etiketinin tam bir kez tetiklendiğini ve gelişmiş dönüşüm verisinin "user_data" alanında göründüğünü kontrol edin.
2. **Hatalı gönderim testi:** Zorunlu alanı boş bırakıp gönderin. Etiket tetiklenmemelidir.
3. **Çift tetikleme testi:** Teşekkür sayfasını yenileyin. Sayım "Bir" olsa bile etiketin tekrar ateşlenmesi, kurgunuzda bir sorun olduğunu gösterir.
4. **GCLID testi:** Siteye `?gclid=test123` parametresiyle girin, birkaç sayfa gezin, sonra formu gönderin. CRM kaydında GCLID alanının dolu olduğunu doğrulayın.
5. **Google Ads tanılama:** Dönüşüm işleminin "Tanılama" sekmesinde etiket kapsamı ve gelişmiş dönüşüm eşleşme durumu raporlanır. İlk hafta bu sekmeyi düzenli kontrol edin.
6. **CRM ile karşılaştırma:** İki hafta sonunda Google Ads'teki form dönüşüm sayısını CRM'e "Google Ads" kaynağıyla düşen lead sayısıyla karşılaştırın. Aradaki fark büyükse (ör. Google 60, CRM 35 diyorsa) çift sayım veya spam sorunu vardır.

## B2B form takibinde en sık yapılan hatalar nelerdir?

- **Tüm formları tek dönüşümde toplamak:** Bülten kaydı ve demo talebi aynı sayılırsa algoritma ucuz olanı seçer.
- **Spam gönderimlerini filtrelememek:** Bot formları dönüşüm sayısını şişirir. reCAPTCHA veya honeypot alanı kullanın, dönüşüm etiketini yalnızca sunucu doğrulamasından sonra tetikleyin.
- **Conversion Linker etiketini unutmak:** GCLID saklanmazsa hem web dönüşümleri hem çevrimdışı aktarım zarar görür.
- **Google Ads ve GA4 dönüşümlerini birlikte birincil yapmak:** Aynı form hem Google Ads etiketiyle hem GA4'ten içe aktarılan bir olayla birincil olarak sayılırsa dönüşümler ikiye katlanır. Birini birincil, diğerini ikincil yapın.
- **Kötü trafiği dönüşüm verisiyle maskelemek:** Ölçüm düzgün olsa bile alakasız aramalardan gelen formlar lead kalitesini düşürür. Ölçüm altyapısını kurarken arama terimleri raporunu da düzenli temizleyin. Bunun için [Google Ads negatif anahtar kelime](/blog/google-ads-negatif-anahtar-kelime-b2b-rehberi) rehberimizdeki listeler iyi bir başlangıç noktasıdır.
- **Teklif stratejisini çok erken değiştirmek:** Yeni bir dönüşüm işlemine geçtikten sonra akıllı teklif stratejileri bir öğrenme dönemine girer. Birkaç gün içinde sonuç bekleyip ayarları tekrar değiştirmek öğrenmeyi sıfırlar.

## Örnek senaryo: Ölçüm düzeltildiğinde rakamlar nasıl değişir?

Aşağıdaki örnek, kurgusal bir B2B yazılım firmasının tipik bir durumunu göstermektedir.

**Önce:** Firma aylık 60.000 TL harcıyor. Google Ads 150 dönüşüm raporluyor, yani dönüşüm başı maliyet 400 TL görünüyor. Ancak bu 150 dönüşümün 90'ı bülten kaydı ve e-kitap indirmesi, 20'si spam, yalnızca 40'ı demo talebi. Bu 40 talepten satış ekibinin nitelikli bulduğu 12 tanesi.

**Gerçek tablo:** Nitelikli lead başı maliyet 60.000 / 12 = **5.000 TL**. Raporlanan 400 TL ile arada 12 kat fark var.

**Sonra:** Firma bülten ve e-kitap dönüşümlerini ikincile çekiyor, spam filtresi ekliyor, GCLID'yi CRM'e taşıyıp "MQL" aşamasını birincil dönüşüm olarak Google Ads'e aktarıyor. Teklif stratejisini MQL bazlı hedef CPA'ya geçiriyor. Google Ads'teki dönüşüm sayısı ilk ay belirgin şekilde düşüyor. Bu, korkulacak bir şey değil, gerçeğin görünür hâle gelmesidir. Birkaç ay içinde algoritma, nitelikli lead getiren arama terimlerine ve kitlelere bütçe kaydırmaya başlar.

Bu tür bir dönüşümü değerlendirirken tek metrik olarak dönüşüm sayısına değil, nitelikli lead maliyetine bakın. Hesaplama yöntemini [B2B lead maliyeti (CPL) nasıl hesaplanır](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) rehberimizde adım adım anlattık.

## Ücretli reklam tek başına yeterli mi?

Google Ads, aktif olarak çözüm arayan talebi yakalamakta güçlüdür. Ancak niş B2B pazarlarda arama hacmi sınırlıdır ve hedef firmaların önemli bir kısmı henüz arama yapmıyordur. Doğru ölçülen bir Google Ads kampanyası, hangi sektör ve unvanlardan nitelikli talep geldiğini gösterir. Bu veri, outbound satış stratejinizi besleyen değerli bir girdidir. Arama talebinin ötesine geçip hedef hesaplara doğrudan ulaşmak isteyen ekipler için [SAAS Corner'ın B2B SaaS odaklı outbound satış ve lead generation hizmeti](https://saascorner.co) inbound ve outbound verisini aynı pipeline'da birleştirmeye yardımcı olur.

## Sık sorulan sorular

### Google Ads dönüşüm izlemesi için GA4 yeterli mi?

GA4'teki olayları Google Ads'e dönüşüm olarak içe aktarabilirsiniz, ancak B2B lead formları için yerel Google Ads dönüşüm etiketi genellikle daha doğru ve daha hızlı veri sağlar. En yaygın yaklaşım, Google Ads etiketini birincil, GA4 olayını ise analiz amacıyla ikincil tutmaktır. Aynı form iki kaynaktan birincil olarak sayılırsa dönüşümler mükerrer raporlanır.

### HubSpot gömülü formlarında dönüşüm nasıl izlenir?

HubSpot formları sayfa yenilenmeden gönderildiği için standart GTM form tetikleyicisi bu gönderimleri her zaman yakalayamaz. Formun gönderim olayını dinleyen kısa bir betikle dataLayer'a özel bir olay iletmek ve Google Ads etiketini bu olaya bağlamak en güvenilir yöntemdir. Ayrıca HubSpot'un Google Ads entegrasyonuyla yaşam döngüsü aşamalarını çevrimdışı dönüşüm olarak gönderebilirsiniz.

### Çevrimdışı dönüşüm aktarımı için ne kadar veri gerekir?

Kesin bir eşik yoktur, ancak akıllı teklif stratejileri düzenli ve yeterli hacimde dönüşüm verisiyle daha istikrarlı çalışır. Aylık kazanılan anlaşma sayınız çok düşükse MQL veya SQL gibi daha sık gerçekleşen bir aşamayı birincil dönüşüm olarak seçmek daha sağlıklıdır. Kazanılan anlaşmaları yine de aktarın ki raporlama ve değer analizi eksiksiz olsun.

### Gelişmiş dönüşümler KVKK'ya aykırı mı?

Gelişmiş dönüşümler, e-posta gibi verileri karma hâline getirerek gönderir. Ancak bu, verinin kişisel veri olmaktan çıktığı anlamına gelmez. Kullanıcıyı aydınlatma metninde bilgilendirmeniz, çerez onayını doğru yönetmeniz ve yurt dışına veri aktarımına ilişkin yükümlülükleri değerlendirmeniz gerekir. Uygulama öncesinde hukuki görüş almak en doğru yaklaşımdır.

## Sonuç

B2B'de Google Ads dönüşüm izleme, "kaç form geldi?" sorusundan "hangi reklam bize satış getirdi?" sorusuna geçiş demektir. Bunun için formları değerine göre ayırmak, sayımı "Bir" olarak ayarlamak, gelişmiş dönüşümleri açmak, GCLID'yi CRM'e taşımak ve nitelikli lead ile kazanılan fırsat bilgisini Google Ads'e geri beslemek gerekir. Bu altyapı bir kez doğru kurulduğunda hem reklam bütçeniz daha verimli harcanır hem de satış ve pazarlama ekipleri aynı rakamlara bakmaya başlar.

Google Ads, CRM ve n8n otomasyonlarını tek bir ölçüm sisteminde birleştirmek, lead kalitesini gerçek satış verisiyle izlemek istiyorsanız Corner Group ekibiyle [iletişime geçin](/iletisim). Mevcut kurulumunuzu birlikte inceleyip size uygun yol haritasını çıkaralım.
