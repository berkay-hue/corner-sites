---
title: "Sahte Lead Ayıklama: B2B Formlarda Spam ve Bot Temizliği"
description: "B2B lead formlarına gelen sahte, bot ve kişisel e-posta kayıtlarını nasıl ayıklayacağınızı; CRM ve form kurallarıyla pratik adımları anlatıyoruz."
date: "2026-11-29"
category: "Lead Generation"
image: "https://images.pexels.com/photos/8441821/pexels-photo-8441821.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Sahte Lead Ayıklama: B2B Formlarda Spam ve Bot Temizliği"
alt: "fake-lead-filtering-b2b-forms"
---

Sahte lead ayıklama, B2B formlarınıza gelen bot, spam ve geçersiz başvuruları satış ekibine ulaşmadan tespit edip ayırma işidir. Bunun en etkili yolu katmanlı bir savunmadır: form üzerinde görünmez engeller (honeypot, gönderim süresi kontrolü, görünmez CAPTCHA), sunucu tarafında e-posta, alan adı ve IP doğrulaması, ardından CRM'de karantina ve skorlama. Tek bir araç bu işi çözmez. Her katman, bir öncekinin kaçırdığını yakalar.

B2B'de sorun yalnızca "kirli veri" değildir. Her sahte lead bir SDR'ın zamanını harcar, reklam algoritmasını yanlış sinyalle besler ve pazarlama ile satış arasındaki güveni aşındırır. Bu yazıda sahte lead türlerini, onları ele veren sinyalleri, adım adım kurulabilecek bir temizlik akışını ve bu akışı ölçmek için kullanacağınız metrikleri ele alıyoruz.

## Sahte lead nedir ve neden B2B'de daha pahalıya patlar?

Sahte lead, formu dolduran tarafın gerçek bir satın alma niyeti taşımadığı ya da bırakılan iletişim bilgisinin kullanılamaz olduğu kayıttır. Bu tanım yalnızca botları kapsamaz. Rastgele harflerden oluşan isimler, var olmayan e-posta adresleri, ürününüzü satmaya çalışan başka bir şirketin temsilcisi ve "test" yazıp gönderen bir öğrenci de bu kapsama girer.

B2C'de günde binlerce form gelir ve bir miktar çöp kabul edilebilir bir kayıptır. B2B SaaS'ta tablo farklıdır:

- **Lead hacmi düşük, lead başına değer yüksektir.** Ayda 150 demo talebi alan bir şirkette 40 sahte kayıt, istatistiksel bir gürültü sayılmaz. Bu, satış kapasitesinin ciddi bir bölümüdür.
- **Her lead'e insan dokunur.** Bir SDR sahte bir kaydı araştırıp arayıp e-posta atarak 10–15 dakika harcayabilir. Haftada 20 sahte kayıt, bir SDR'ın neredeyse yarım iş gününü yer.
- **Reklam platformları dönüşüm sinyaliyle öğrenir.** Google Ads veya LinkedIn'e "form dolduruldu" bilgisini gönderiyorsanız ve bu formların önemli bir kısmı çöpse, algoritma size daha çok çöp getirmeyi öğrenir.
- **Metrikler yalan söyler.** Lead başına maliyet düşük görünür ama gerçekte nitelikli lead başına maliyet çok daha yüksektir. Bunu doğru hesaplamak için [B2B'de lead maliyetinin (CPL) nasıl hesaplandığını](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) anlatan yazımıza göz atabilirsiniz.

## Formlarınıza hangi tür sahte lead'ler geliyor?

Temizlik stratejisi, karşınızdaki tehdidin türüne göre değişir. B2B formlarda en sık rastlanan beş tür şunlardır.

### Otomatik botlar

İnternette dolaşan, buldukları her formu dolduran basit scriptlerdir. Genellikle tüm alanları doldururlar, gizli alanlar dahil. Formu insan için imkânsız bir hızla, 1–2 saniyede gönderirler. Mesaj alanında çoğunlukla link, kripto, SEO hizmeti veya yabancı dilde metin bulunur. Bunları yakalamak görece kolaydır.

### Gelişmiş botlar ve tarayıcı otomasyonu

Gerçek bir tarayıcıyı taklit eden, JavaScript çalıştıran ve fare hareketini simüle edebilen botlardır. Honeypot'a takılmayabilirler. Bunlar için davranışsal analiz yapan görünmez CAPTCHA çözümleri ve sunucu tarafı kontroller gerekir.

### İnsan eliyle yapılan spam

Ucuz iş gücüyle formları elle dolduran ağlardır. Amaçları genellikle hizmet satmak (web tasarım, yazılım geliştirme, SEO) veya reklam bütçesini tüketmektir. CAPTCHA'yı çözerler, formu makul sürede doldururlar. Ele veren sinyaller içeriktedir: genel mesajlar, alakasız sektörler, sürekli aynı IP bloklarından gelen başvurular.

### Gerçek ama niteliksiz kişiler

Bot değildirler ama lead de değildirler: öğrenciler, iş arayanlar, rakipler, size hizmet satmak isteyen tedarikçiler, ücretsiz bir içerik için sahte bilgi bırakanlar. Bunlar teknik filtrelerden geçer. Ayıklamak için kalifikasyon ve skorlama gerekir.

### Reklam ağı kaynaklı düşük kaliteli trafik

Özellikle display ağı, uygulama içi yerleşimler ve otomatik kampanya türleri, formlara anlamsız başvurular taşıyabilir. Bazen yanlışlıkla doldurulmuş formlardır, bazen de sahte tıklama ağlarının ürünüdür. Kaynak bazında baktığınızda belirli kampanyalarda sahte oranın belirgin şekilde yükseldiğini görürsünüz.

## Sahte bir lead'i nasıl tanırsınız?

Herhangi bir aracı kurmadan önce son 2–3 ayın form verisini dışa aktarıp elle incelemenizi öneririz. Aşağıdaki sinyalleri bir tabloda işaretleyin. Hangilerinin sizin formlarınızda baskın olduğunu görmek, hangi katmana öncelik vereceğinizi belirler.

**Teknik sinyaller:**

- Form sayfası yüklendikten sonra 3 saniyeden kısa sürede gönderim
- Aynı IP adresinden kısa sürede birden fazla gönderim
- Hedef pazarınız dışındaki ülkelerden gelen, ama Türkçe formu dolduran başvurular
- Bilinen veri merkezi veya VPN IP aralıkları
- Eksik ya da tutarsız tarayıcı (user agent) bilgisi

**İçerik sinyalleri:**

- Ad ve soyad alanlarında aynı değer ya da rastgele harf dizileri ("asdfgh", "xkqzpl")
- Şirket adı alanında "test", "yok", "-", "abc" gibi değerler
- Mesaj alanında URL, HTML etiketi veya alakasız anahtar kelimeler
- Telefon numarası formatının ülkeyle uyuşmaması ya da "1111111111" gibi tekrarlar
- Tek kullanımlık e-posta servislerine ait alan adları

**Bağlamsal sinyaller:**

- E-postadaki alan adı ile belirtilen şirket adının hiç ilgisinin olmaması
- İş unvanı alanında "öğrenci", "stajyer" veya "freelancer" gibi ifadeler (hedef kitlenize göre)
- Şirket web sitesinin bulunmaması ya da domainin yalnızca birkaç günlük olması

Tek bir sinyal tek başına karar vermek için yeterli değildir. Bir CTO kişisel Gmail adresiyle form doldurabilir. Ama üç veya dört sinyal bir aradaysa, kayıt büyük olasılıkla sahtedir.

## Adım adım katmanlı temizlik akışı

Aşağıdaki akış, küçük bir SaaS ekibinin birkaç hafta içinde kurabileceği şekilde tasarlandı. Katmanları sırayla devreye almanız, hangi önlemin ne kadar etki ettiğini ölçmenizi de kolaylaştırır.

### 1. Form katmanı: görünmez engeller

İlk savunma hattı formun kendisidir. Amaç, gerçek kullanıcıyı hiç rahatsız etmeden kaba botları elemektir.

1. **Honeypot alanı ekleyin.** CSS ile gizlenmiş, insanın görmediği bir alan oluşturun (örneğin "website_url"). Bu alan doluysa gönderimi reddedin ya da sessizce karantinaya alın. Alanı `display:none` yerine ekran dışına konumlandırmak, bazı botların gizli alanı atlamasını zorlaştırır. Ekran okuyucu kullanan ziyaretçiler için `aria-hidden` ve `tabindex="-1"` eklemeyi unutmayın.
2. **Gönderim süresini ölçün.** Sayfa yüklendiğinde bir zaman damgası kaydedin, gönderimde farkı hesaplayın. Beş alanlı bir B2B formunu bir insanın 3 saniyenin altında doldurması pratikte mümkün değildir. Eşiği başlangıçta 3–4 saniye tutup verinize göre ayarlayın. Tarayıcı otomatik doldurmayı kullanan gerçek kullanıcıları elememek için eşiği aşırı yüksek tutmayın.
3. **Görünmez CAPTCHA kullanın.** reCAPTCHA v3, Cloudflare Turnstile veya hCaptcha gibi çözümler kullanıcıya bulmaca çözdürmeden bir risk skoru üretir. B2B formlarda görsel bulmacalı CAPTCHA'dan kaçının. Karar vericiyi trafik ışığı seçmeye zorlamak dönüşümü düşürür.
4. **Alan sayısını gözden geçirin.** Gereksiz alanlar gerçek kullanıcıyı caydırır ama botları durdurmaz. Hangi alanların gerçekten gerekli olduğunu [B2B formlarda kaç alan olması gerektiğini](/blog/b2b-form-kac-alan-olmali) anlatan rehberimizde ayrıntılı ele aldık. Kısaca: daha az ama daha anlamlı alan, hem dönüşümü hem doğrulamayı kolaylaştırır.

### 2. Alan doğrulama: girilen veriyi sorgulayın

Form gönderildiğinde, veri CRM'e yazılmadan önce kontrol edilmelidir. Bu kontrolün mutlaka sunucu tarafında da yapılması gerekir. Yalnızca tarayıcıdaki JavaScript doğrulaması botlar tarafından kolayca atlanır.

- **E-posta sözdizimi ve MX kaydı:** Adresin formatı doğru mu ve alan adının e-posta alabilecek bir MX kaydı var mı? MX kaydı olmayan bir domain, o adrese hiç ulaşamayacağınız anlamına gelir.
- **Tek kullanımlık e-posta listeleri:** Geçici e-posta servislerinin alan adlarını içeren, düzenli güncellenen açık kaynak listeler mevcuttur. Bu domainlerden gelen başvuruları doğrudan reddedebilir ya da karantinaya alabilirsiniz.
- **Rol bazlı adresler:** "info@", "admin@", "test@" gibi adresler gerçek olabilir ama bir kişiye işaret etmez. Bunları reddetmek yerine düşük skorla işaretlemek daha güvenlidir.
- **Telefon formatı:** Ülke koduyla uyumlu, makul uzunlukta ve tekrarlayan rakamlardan oluşmayan bir numara mı? Türkiye için cep telefonlarının "5" ile başlayan 10 haneli yapısını kontrol etmek basit ama etkili bir filtredir.
- **Metin alanı kontrolü:** Mesaj alanında URL, HTML veya belirli bir eşiğin üzerinde Latin dışı karakter varsa işaretleyin.

### 3. Sunucu ve ağ katmanı

- **Hız sınırlaması (rate limiting):** Aynı IP adresinden, örneğin 10 dakika içinde 3'ten fazla gönderimi engelleyin. Kurumsal ağlarda birden fazla çalışanın aynı IP'yi paylaşabileceğini düşünerek eşiği çok düşük tutmayın.
- **IP itibarı:** Bilinen veri merkezi aralıklarından ve kötü itibarlı IP'lerden gelen gönderimleri karantinaya alın. Birçok CDN ve WAF hizmeti bunu hazır olarak sunar.
- **Coğrafi kontrol:** Yalnızca Türkiye ve belirli bölgelerde satış yapıyorsanız, hedef dışı ülkelerden gelen başvuruları tamamen engellemek yerine ayrı bir kuyruğa yönlendirin. Yurt dışında çalışan Türk yöneticiler de potansiyel müşteriniz olabilir.

### 4. Zenginleştirme ve şirket doğrulaması

Teknik filtrelerden geçen kayıt, artık muhtemelen bir insana aittir. Şimdi sorulması gereken soru, bu kişinin hedef kitlenizde olup olmadığıdır.

- E-posta alan adını şirket web sitesiyle eşleştirin. "ahmet@ornekyazilim.com" adresiyle gelen biri "Örnek Yazılım" yazmışsa güçlü bir sinyaldir.
- Şirketin sektörünü, çalışan sayısını ve konumunu zenginleştirme araçlarıyla otomatik doldurun. Bu sayede formda bu soruları sormanıza gerek kalmaz ve kullanıcının beyanını bağımsız bir kaynakla karşılaştırabilirsiniz.
- Kişinin unvanını ve şirketteki varlığını doğrulayın. Bu adımda B2B iletişim verisi sağlayan [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi platformlar, e-posta geçerliliğini ve kişi-şirket eşleşmesini hızlıca kontrol etmek için kullanılabilir.

Zenginleştirme sonucunda hiçbir şirket bilgisiyle eşleşmeyen, kişisel e-posta kullanan ve mesaj alanı boş olan bir kayıt, satış ekibine gitmeden önce mutlaka ikinci bir filtreden geçmelidir.

### 5. CRM'de karantina ve skorlama

Hiçbir otomatik sistem kusursuz değildir. Bu yüzden şüpheli kayıtları silmek yerine CRM'de ayrı bir durumda tutun:

- **Doğrulandı:** Tüm kontrollerden geçti, doğrudan satış kuyruğuna gider.
- **Şüpheli:** Bir veya iki sinyal var. İnsan kontrolü bekler.
- **Spam:** Honeypot doldurulmuş, tek kullanımlık e-posta, bilinen bot imzası. Satışa hiç gitmez ama raporlama için saklanır.

Bu durumlara bir puan sistemi bağlamak işi kolaylaştırır. Örneğin kurumsal e-posta +20, şirket eşleşmesi +15, hedef ülke +10, kişisel e-posta −10, boş mesaj −5, rol bazlı adres −10 gibi. Bu yapıyı firmografik ve davranışsal kriterlerle birleştirmek için [B2B lead scoring modelinin nasıl kurulduğunu](/blog/b2b-lead-scoring-nasil-kurulur) adım adım anlatan yazımızı kullanabilirsiniz.

### 6. İnsan kontrolü ve geri bildirim döngüsü

"Şüpheli" kuyruğu bir SDR veya pazarlama operasyon sorumlusu tarafından günde bir kez, 10–15 dakikada gözden geçirilmelidir. Burada kritik olan, verilen her kararın sisteme geri yazılmasıdır. SDR bir kaydı "spam" olarak işaretlediğinde bu bilgi kural setinin güncellenmesine girdi olmalı. Bir "şüpheli" kayıt gerçek bir fırsata dönüştüğünde ise hangi kuralın yanlış alarm verdiği incelenmelidir.

Bu kontrolün kimde olduğu ve ne kadar sürede yapılacağı belirsiz kalırsa, şüpheli kuyruk bir mezarlığa dönüşür. Sorumlulukları ve süreleri netleştirmek için [pazarlama ile satış arasındaki lead devir SLA'sının nasıl yazıldığını](/blog/pazarlama-satis-uyumu-lead-devir-sla) anlattığımız rehbere bakabilirsiniz.

## Gmail ve kişisel e-posta adreslerini engellemeli miyim?

Bu, B2B pazarlamacıların en sık sorduğu sorulardan biri. Kısa cevap: **çoğu durumda tamamen engellememelisiniz.**

Kişisel e-postayı yasaklamak sahte lead oranını düşürür ama gerçek lead'leri de kaçırırsınız. Türkiye'de özellikle KOBİ segmentinde, şirket sahiplerinin ve yöneticilerin kişisel adresleriyle iş yürütmesi yaygındır. Kurumsal hedefleyen bir SaaS için ise durum farklı olabilir.

Daha dengeli bir yaklaşım:

- Demo talep formunda kişisel e-posta girildiğinde, alanın altında "Şirket e-postanızla daha hızlı dönüş yapabiliriz" gibi yumuşak bir uyarı gösterin, ama gönderimi engellemeyin.
- Kişisel e-postayla gelen kayıtları "şüpheli" kuyruğuna alın ve şirket adı alanını zorunlu tutun.
- İçerik indirme formlarında (e-kitap, rapor) kişisel e-postaya izin verin. Demo ve teklif formlarında daha sıkı olun.

## Reklamlardan gelen spam'le ne yapmalı?

Ücretli kampanyalardan gelen sahte lead'ler iki kat zarar verir: bütçe harcanır ve platform yanlış sinyalle eğitilir. Burada atılabilecek somut adımlar şunlardır:

1. **Kampanya ve yerleşim bazında sahte oranını raporlayın.** UTM parametrelerini CRM'e taşıyın ve her kaynak için "spam" ve "şüpheli" kayıt oranını izleyin. Belirli bir kampanyada sahte oran diğerlerinin birkaç katıysa, sorun oradadır.
2. **Riskli yerleşimleri kapatın.** Display ağı, uygulama içi yerleşimler ve geniş otomatik hedefleme kampanyaları sahte trafiğe daha açıktır. Bu yerleşimleri test edip performansı düşük olanları hariç tutun.
3. **Ham form gönderimi yerine nitelikli lead'i dönüşüm olarak gönderin.** En etkili önlem budur. Form gönderimini birincil dönüşüm olarak kullanmak yerine, CRM'de "doğrulandı" veya "SQL" aşamasına geçen kayıtları çevrimdışı dönüşüm olarak reklam platformuna geri yükleyin. Böylece algoritma sahte form dolduranlara değil, gerçek fırsatlara benzeyen kitleleri aramayı öğrenir. Bu kurulumun teknik detayları için [Google Ads dönüşüm izlemeyle B2B lead'leri doğru ölçmeyi](/blog/google-ads-donusum-izleme-b2b) anlatan yazımızı inceleyebilirsiniz.

## Filtreleri aşırı sıkarsanız ne olur?

Sahte lead temizliğinin en az konuşulan riski, gerçek lead'leri kaybetmektir (false positive). Agresif bir kural seti "temiz" bir CRM üretir ama sessizce müşteri kaybettirir. Üstelik bunu hiçbir raporda görmezsiniz, çünkü engellenen lead kayıt altına girmez.

Bu riski yönetmek için:

- **Engellenen gönderimleri silmeyin, loglayın.** Ayda bir, reddedilen kayıtlardan rastgele 30–50 tanesini elle inceleyin. İçlerinde gerçek bir şirket varsa kuralı gevşetin.
- **Kuralları tek tek devreye alın.** Beş yeni kuralı aynı gün açarsanız hangisinin gerçek lead kaybına yol açtığını anlayamazsınız.
- **Sert engelleme yerine karantinayı tercih edin.** Kesin bot imzaları (dolu honeypot, 1 saniyelik gönderim) dışındaki her şeyi engellemek yerine işaretleyin.
- **Engellenen kullanıcıya bir çıkış yolu bırakın.** Görünmez CAPTCHA'ya takılan bir kullanıcıya "Gönderiminizi tamamlayamadık, bize şu e-posta adresinden ulaşabilirsiniz" mesajı göstermek, kaybı ciddi ölçüde azaltır.

## Hangi metriklerle takip etmelisiniz?

Temizlik sistemini kurmak işin yarısıdır. Diğer yarısı, sistemin çalıştığını kanıtlamaktır. Aylık olarak şu metrikleri izleyin:

- **Spam oranı:** Spam olarak işaretlenen kayıtların toplam gönderime oranı. Kaynak bazında kırılımı da raporlayın.
- **Şüpheli kuyruk dönüşüm oranı:** Şüpheli kuyruğundan kurtarılıp gerçek fırsata dönüşen kayıtların oranı. Bu oran yüksekse kurallarınız fazla sıkıdır.
- **Satış tarafından reddedilen lead oranı:** Doğrulanmış olarak satışa giden ama SDR tarafından "geçersiz" işaretlenen kayıtlar. Bu oran yüksekse filtreleriniz yetersizdir.
- **Nitelikli lead başına maliyet:** Toplam harcamayı yalnızca doğrulanmış lead'lere bölün. Ham CPL ile arasındaki fark, sahte lead'in size gerçek maliyetini gösterir.
- **İlk temas süresi:** Sahte lead'ler azaldıkça SDR'ların gerçek lead'lere dönüş süresi kısalmalıdır. Kısalmıyorsa sorun başka bir yerdedir.

## Örnek senaryo: ayda 400 form alan bir SaaS şirketi

Somutlaştırmak için varsayımsal bir örnek düşünelim. İK yazılımı satan bir SaaS şirketi, web sitesindeki demo ve içerik formlarından ayda yaklaşık 400 gönderim alıyor. İki SDR, gelen her kaydı arıyor.

**Mevcut durum:** Elle yapılan bir incelemede kayıtların kabaca dörtte birinin açık spam ya da bot olduğu, bir kısmının da öğrenci ve tedarikçi gibi niteliksiz başvurular olduğu görülüyor. SDR'lar ayda onlarca saati kullanılamaz kayıtlarla harcıyor. Google Ads'e ise tüm form gönderimleri dönüşüm olarak gidiyor.

**Uygulanan adımlar:**

1. İlk hafta honeypot ve 3 saniyelik zaman kontrolü ekleniyor. Kaba bot trafiğinin büyük kısmı daha forma ulaşmadan elenmeye başlıyor.
2. İkinci hafta görünmez CAPTCHA, sunucu tarafı e-posta ve MX kontrolü ile tek kullanımlık e-posta listesi devreye alınıyor.
3. Üçüncü hafta CRM'de "doğrulandı / şüpheli / spam" durumları ve basit bir puanlama tanımlanıyor. Şüpheli kuyruğu her sabah bir SDR tarafından 15 dakikada gözden geçiriliyor.
4. Dördüncü hafta Google Ads'e form gönderimi yerine "doğrulandı" durumuna geçen kayıtlar çevrimdışı dönüşüm olarak gönderilmeye başlanıyor.

**Beklenen sonuç:** Toplam lead sayısı raporda düşük görünür. Ama satışa giden her kayıt gerçek bir şirkete ve gerçek bir kişiye aittir. SDR'lar zamanlarını nitelikli lead'lere ayırır, reklam algoritması da birkaç hafta içinde daha doğru kitlelere yönelmeye başlar. Bu noktada yönetim ekibine "neden lead sayısı düştü?" sorusunun cevabını, nitelikli lead başına maliyet ve fırsat sayısıyla vermek gerekir.

## Maliyeti ne kadar?

Sahte lead temizliği, çoğu şirketin düşündüğünden çok daha ucuza kurulabilir:

- **Honeypot ve zaman kontrolü:** Ücretsizdir. Bir geliştiricinin birkaç saatlik işi ya da çoğu form aracında hazır bir ayardır.
- **Görünmez CAPTCHA:** Yaygın çözümlerin çoğu, B2B formların tipik hacmi için ücretsiz katman sunar.
- **E-posta doğrulama:** Sözdizimi ve MX kontrolü ücretsiz yapılabilir. Daha derin doğrulama yapan servisler genellikle doğrulama başına küçük ücretlerle çalışır.
- **Zenginleştirme:** En maliyetli kalem budur. Kullandığınız veri platformunun lisans modeline göre değişir. Çoğu zaman zaten prospecting için kullandığınız bir aracın kredileriyle karşılanabilir.
- **İnsan zamanı:** Günde 10–15 dakikalık şüpheli kuyruk kontrolü.

Bunu, bir SDR'ın sahte kayıtlarla harcadığı aylık saatlerle karşılaştırdığınızda yatırımın kendini çok hızlı amorti ettiği görülür. Asıl maliyet araçlardan değil, kuralların düzenli bakımından ve raporlamadan gelir. Bu süreçleri veri odaklı biçimde kurmak isteyen ekipler, [veri odaklı B2B satış ve lead generation konusunda uzmanlaşan Sales Corner](https://salescorner.co) ile satış operasyonu tarafını da birlikte ele alabilir.

## Sık sorulan sorular

### Honeypot tek başına yeterli mi?

Hayır. Honeypot basit botları yakalamakta çok etkilidir ama gerçek tarayıcıyı taklit eden gelişmiş botları ve elle form dolduran spam ağlarını durdurmaz. Görünmez CAPTCHA, sunucu tarafı doğrulama ve CRM'de skorlama ile birlikte kullanıldığında anlamlı bir koruma sağlar.

### Sahte lead'leri CRM'den silmeli miyim?

Doğrudan silmek yerine "spam" durumuyla işaretleyip satış görünümlerinden gizlemek daha doğrudur. Bu kayıtlar hangi kaynakların sorunlu olduğunu raporlamak ve yanlış engellenen gerçek lead'leri tespit etmek için değerli veri sağlar. Belirli bir saklama süresinden sonra, KVKK yükümlülüklerinize uygun şekilde toplu olarak temizleyebilirsiniz.

### Görünmez CAPTCHA dönüşüm oranımı düşürür mü?

Doğru yapılandırıldığında gerçek kullanıcıların büyük çoğunluğu hiçbir şey fark etmez, bu yüzden dönüşüm üzerindeki etkisi genellikle ihmal edilebilir düzeydedir. Asıl risk, risk skoru eşiğinin çok sıkı ayarlanmasıdır. Düşük skorlu gönderimleri engellemek yerine karantinaya almak bu riski ortadan kaldırır.

### Sahte lead oranım ne kadar olursa alarm vermeliyim?

Evrensel bir eşik yoktur. Sektöre, kanala ve form türüne göre büyük farklar görülür. Önemli olan kendi başlangıç değerinizi ölçmek ve kaynak bazında izlemektir. Bir kampanyadaki sahte oran diğer kanallarınızın belirgin biçimde üzerine çıkıyorsa veya ani bir sıçrama görüyorsanız, o kaynağı hemen incelemelisiniz.

## Sonuç

Sahte lead ayıklama tek seferlik bir teknik ayar değil, sürekli bakım isteyen bir operasyondur. Formda görünmez engellerle başlayın, veriyi sunucu tarafında doğrulayın, kayıtları zenginleştirip CRM'de karantina ve skorlama ile ayırın, ardından yalnızca gerçekten nitelikli lead'leri reklam platformlarına sinyal olarak geri gönderin. Bunu yaparken filtrelerin gerçek müşterileri sessizce elemediğinden emin olmak için engellenen kayıtları düzenli olarak gözden geçirin.

Sonuçta hedef daha az lead değil, daha çok gerçek fırsattır. Satış ekibiniz zamanını gerçek şirketlerle konuşarak geçirdiğinde hem dönüşüm oranları hem de pazarlama ile satış arasındaki güven yükselir. Formlarınızdaki spam sorununu çözmek, lead kalitenizi ölçülebilir biçimde artırmak ve uçtan uca bir lead generation süreci kurmak istiyorsanız [SAAS Corner ekibiyle iletişime geçin](/iletisim). Size özel bir yol haritası çıkaralım.
