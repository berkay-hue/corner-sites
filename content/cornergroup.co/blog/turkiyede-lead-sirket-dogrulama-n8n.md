---
title: "Türkiye'de Lead Şirket Doğrulama: n8n ile Otomasyon Rehberi"
description: "Formdan gelen lead'in gerçek bir Türk şirketi olup olmadığını vergi no, unvan ve alan adı kontrolüyle n8n'de otomatik doğrulamayı adım adım anlatıyoruz."
date: "2026-12-04"
category: "Otomasyon"
image: "https://images.pexels.com/photos/7109288/pexels-photo-7109288.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Türkiye'de Lead Şirket Doğrulama: n8n ile Otomasyon Rehberi"
alt: "lead-company-verification-turkey-n8n"
---

Türkiye'de lead şirket doğrulama, satış ekibine gelen her potansiyel müşterinin bağlı olduğu şirketin gerçekten var olup olmadığını, aktif faaliyet gösterip göstermediğini ve ideal müşteri profilinize uyup uymadığını kontrol etme sürecidir. Bu işi n8n ile otomatikleştirdiğinizde vergi numarası, alan adı, e-posta domaini, unvan ve iletişim bilgileri dakikalar içinde kontrol edilir. Doğrulanan kayıtlar CRM'e, şüpheli kayıtlar manuel inceleme kuyruğuna, geçersiz kayıtlar ise arşive yönlendirilir. Böylece satış temsilcileri zamanlarını kapanmış şirketlere, sahte form doldurmalarına ya da kişisel Gmail adresiyle bırakılmış belirsiz taleplere harcamaz.

Türkiye pazarının kendine özgü zorlukları var. Unvanlar "A.Ş.", "Anonim Şirketi", "Ltd. Şti." gibi farklı yazımlarla gelir. Türkçe karakterler (İ, ı, ş, ğ) eşleştirmeyi bozar. Pek çok KOBİ hâlâ kurumsal alan adı yerine ücretsiz e-posta servisleri kullanır. Resmî kayıt kaynaklarının çoğu da otomasyona açık bir API sunmaz. Bu rehberde bu zorlukları hesaba katan, adım adım kurulabilecek bir n8n doğrulama akışını; karar kurallarını, örnek puanlama modelini ve dikkat edilmesi gereken yasal noktaları ele alıyoruz.

## Lead şirket doğrulama neden ayrı bir süreç olmalı?

Birçok ekip doğrulamayı lead zenginleştirmeyle karıştırır. Aralarında önemli bir fark var:

- **Zenginleştirme**, bir kayda yeni bilgi ekler: çalışan sayısı, sektör, LinkedIn sayfası, teknoloji yığını gibi.
- **Doğrulama** ise mevcut bilginin doğru ve güvenilir olup olmadığını sınar: Bu şirket gerçekten var mı, bu vergi numarası geçerli formatta mı, bu web sitesi çalışıyor mu, bu e-posta bu şirkete mi ait?

Doğrulanmamış veriyi zenginleştirmek, hatalı veriyi daha pahalı hâle getirmektir. Bu yüzden akışın sırası genellikle **önce doğrulama, sonra zenginleştirme** şeklinde kurulmalıdır. Zenginleştirme tarafını detaylı görmek isterseniz [n8n ile B2B lead zenginleştirme otomasyonu rehberimizde](/blog/n8n-ile-b2b-lead-zenginlestirme-otomasyonu-rehberi-verimliligi-artirin) adım adım kurulumu anlattık.

Doğrulamanın satış tarafındaki etkisi somuttur:

- Temsilciler kapanmış ya da tasfiye hâlindeki şirketleri aramaz.
- Aynı şirketin farklı yazımlarla CRM'de üç ayrı kayıt olarak durması engellenir.
- Rakiplerin, öğrencilerin ya da bot trafiğinin doldurduğu formlar pipeline'a girmez.
- Lead maliyeti ve dönüşüm raporları gerçek verilere dayanır.

## Türkiye'de bir şirketi doğrulamak için hangi veriler kullanılır?

Türkiye'de bir şirketin kimliğini doğrulamak için kullanabileceğiniz sinyaller genel olarak beş grupta toplanır.

### 1. Vergi kimlik numarası (VKN)

Tüzel kişilerin 10 haneli vergi kimlik numarası, en güçlü tekil tanımlayıcıdır. VKN'nin son hanesi, ilk dokuz haneden hesaplanan bir kontrol hanesidir. Bu sayede gerçek bir sorgu yapmadan bile numaranın **formatça geçerli** olup olmadığını n8n içinde anında kontrol edebilirsiniz. Bu kontrol, rastgele girilmiş ya da yanlış yazılmış numaraları büyük ölçüde eler.

Formatça geçerli bir VKN'nin gerçekten belirtilen şirkete ait olduğunu teyit etmek ise ayrı bir adımdır. Bunun için e-fatura entegratörlerinin mükellef sorgulama servisleri ya da lisanslı ticari veri sağlayıcıları kullanılabilir. Resmî portallar genellikle insan kullanımına yöneliktir. Bu portalları otomatik olarak taramak hem kullanım koşullarına aykırı olabilir hem de güvenilir çalışmaz.

### 2. Ticari unvan ve sicil bilgisi

Ticaret Sicili Gazetesi ilanları ve MERSİS kayıtları, şirketin kuruluş, unvan değişikliği, adres değişikliği ve tasfiye durumunu gösterir. Bu kaynaklar herkese açık bir otomasyon API'si sunmadığından, pratikte iki yol izlenir:

- Yüksek değerli lead'ler (ör. belirli bir şirket büyüklüğünün üzerindekiler) için manuel kontrol görevi oluşturmak
- Bu verileri yasal olarak derleyen ticari veri sağlayıcılarıyla API üzerinden çalışmak

### 3. Alan adı ve web sitesi

Kurumsal bir web sitesinin varlığı, şirketin aktifliğine dair güçlü bir sinyaldir. n8n ile şu kontroller yapılabilir:

- Alan adı HTTP isteğine 200 kodu ile mi dönüyor, yoksa park edilmiş bir sayfaya mı yönleniyor?
- Alan adının MX kaydı var mı? Yani bu domain e-posta alabiliyor mu?
- Sitenin başlığında ya da footer'ında şirket unvanına benzeyen bir ifade geçiyor mu?

### 4. E-posta domaini

Lead'in e-posta adresindeki domain ile şirket web sitesinin domaini eşleşiyor mu? Eşleşme, kişinin o şirkette çalıştığına dair makul bir işarettir. Gmail, Hotmail, Outlook, Yandex ve Yahoo gibi ücretsiz servisler ise doğrulama puanını düşürür ama kaydı tek başına geçersiz kılmamalıdır. Türkiye'de küçük işletmelerin önemli bir kısmı hâlâ bu servisleri kullanır. E-posta adresinin kendisinin teslim edilebilir olup olmadığını kontrol etmek ayrı bir konudur. Bunu [soğuk e-posta bounce oranını n8n ile liste doğrulayarak düşürme](/blog/soguk-eposta-bounce-orani-n8n-liste-dogrulama) yazımızda ele aldık.

### 5. Adres, telefon ve dijital ayak izi

- **Telefon:** +90 ile başlayan, 10 haneli (alan kodu dahil) geçerli bir formatta mı? Sabit hat mı, mobil mi?
- **Adres:** İl ve ilçe bilgisi tutarlı mı? Örneğin "Kadıköy, Ankara" gibi bir eşleşme hata sinyalidir.
- **LinkedIn şirket sayfası ve harita kaydı:** Şirketin işletme profili, çalışan sayısı ve konumu, beyan edilen bilgilerle örtüşüyor mu?

Outbound çalışan ekipler bu sinyallerin bir kısmını prospecting aşamasında zaten toplar. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi B2B iletişim verisi platformlarından gelen listeler domain, sektör ve çalışan sayısı bilgisini hazır getirir. Yine de Türkiye'deki KOBİ'ler için bu verilerin yerel kaynaklarla çapraz kontrol edilmesi faydalıdır.

## n8n ile doğrulama akışı nasıl kurulur?

Aşağıdaki akış, web formu, Google Sheets listesi ya da CRM'e yeni düşen bir kayıt gibi herhangi bir kaynaktan gelen lead'i alır ve üç sonuçtan birine yönlendirir: **Doğrulandı**, **İnceleme gerekli** veya **Geçersiz**.

### Adım 1: Tetikleyiciyi belirleyin

Lead'in nereden geldiğine göre tetikleyici seçin:

- **Webhook düğümü:** Web sitenizdeki form ya da reklam lead formları için
- **Google Sheets Trigger:** Toplu liste yüklemeleri için
- **HubSpot / Pipedrive Trigger:** CRM'de yeni kişi ya da şirket oluşturulduğunda

Toplu listeler için Sheets'ten çalışan bir akış kuruyorsanız [n8n ile Sheets lead listesini HubSpot'a aktarma](/blog/n8n-ile-sheets-lead-listesini-hubspota-aktarma) rehberindeki yapıyı temel alıp, aktarma adımından önce doğrulama düğümlerini ekleyebilirsiniz.

### Adım 2: Veriyi normalize edin

Doğrulamanın en çok atlanan ama en çok fark yaratan adımı budur. Bir **Code** düğümünde şunları yapın:

1. **Unvanı sadeleştirin:** "ABC Yazılım Anonim Şirketi", "ABC YAZILIM A.Ş." ve "Abc Yazilim AS" aynı şirkettir. Şirket türü eklerini (A.Ş., AŞ, Anonim Şirketi, Ltd. Şti., Limited Şirketi, Tic., San. ve Tic.) ayrı bir alana taşıyın, kalan kısmı küçük harfe çevirin.
2. **Türkçe karakterleri dikkatli dönüştürün:** JavaScript'in standart `toLowerCase()` fonksiyonu "I" harfini "i" yapar, oysa Türkçede "ı" olmalıdır. `toLocaleLowerCase('tr-TR')` kullanın. Eşleştirme anahtarı için ayrıca Türkçe karakterleri ASCII karşılıklarına (ş→s, ğ→g, ı→i, ö→o, ü→u, ç→c) çeviren bir alan oluşturun.
3. **Domaini çıkarın:** Web sitesi alanından "https://", "www." ve yol kısmını temizleyin. E-posta adresinden "@" sonrasını alın.
4. **Telefonu standartlaştırın:** Boşluk, parantez ve tireyi kaldırın. Başındaki 0'ı veya 90'ı tek bir formata (ör. +90XXXXXXXXXX) çevirin.

### Adım 3: VKN format kontrolü

Yine bir Code düğümünde VKN'nin kontrol hanesini hesaplayın. Yaygın olarak kullanılan algoritma şu şekilde çalışır:

1. İlk 9 hanenin her biri için (soldan i = 0'dan başlayarak): `t = (hane + 9 - i) % 10`
2. `v = (t * 2^(9 - i)) % 9`; eğer `t` sıfırdan farklı ve `v` sıfırsa `v = 9` kabul edilir.
3. Tüm `v` değerleri toplanır. Kontrol hanesi `(10 - (toplam % 10)) % 10` olur.
4. Bu değer 10. haneye eşitse VKN formatça geçerlidir.

Bu kontrol yalnızca formatı doğrular, numaranın hangi şirkete ait olduğunu söylemez. Ama yanlış yazılmış numaraları CRM'e girmeden yakalamak için ucuz ve hızlı bir filtredir. Lead VKN vermemişse bu adımı "veri yok" olarak işaretleyip devam edin. VKN'yi zorunlu kılmak, özellikle ilk temas formlarında dönüşümü düşürebilir.

### Adım 4: Domain ve web sitesi kontrolü

İki **HTTP Request** düğümü kullanın:

- **Web sitesi kontrolü:** Domaine GET isteği gönderin. Yönlendirmeleri takip edin, zaman aşımını 8-10 saniye ile sınırlayın. Durum kodunu ve sayfa başlığını (`<title>`) saklayın. Başlıkta "domain satılık", "coming soon" ya da hosting firmasının varsayılan sayfa ifadeleri geçiyorsa siteyi pasif sayın.
- **MX kaydı kontrolü:** DNS-over-HTTPS hizmeti sunan bir çözümleyiciye MX sorgusu gönderin. Yanıtta MX kaydı yoksa domain e-posta almıyor demektir.

Bu iki düğümde "Continue On Fail" seçeneğini açmayı unutmayın. Aksi hâlde yanıt vermeyen tek bir site tüm akışı durdurur.

### Adım 5: E-posta domaini eşleştirme

Bir **IF** ya da **Switch** düğümüyle üç durumu ayırın:

- E-posta domaini = web sitesi domaini → **güçlü eşleşme**
- E-posta domaini ücretsiz servis listesinde → **zayıf sinyal**
- E-posta domaini farklı bir kurumsal domain → **tutarsızlık** (ajans, grup şirketi ya da yanlış veri olabilir)

Ücretsiz servis listesini bir Set düğümünde dizi olarak tutun ve zaman içinde güncelleyin.

### Adım 6: İsteğe bağlı harici doğrulama

Yüksek değerli segmentler için bu noktada ticari bir veri sağlayıcısına ya da e-fatura entegratörünüzün mükellef sorgu servisine HTTP isteği ekleyebilirsiniz. Maliyeti kontrol etmek için bu adımı yalnızca belirli bir eşik puanı aşan veya ICP'nize uyan kayıtlar için çalıştırın. Hangi kayıtların bu ek maliyete değdiğine karar verirken [ideal müşteri profili (ICP) ve MQL tanımlama rehberimizdeki](/blog/b2b-lead-generation-i-deal-musteri-profili-icp-ve-mql-tanimlama-rehberi) kriterleri kullanabilirsiniz.

### Adım 7: Mükerrer kayıt kontrolü

CRM'de normalize edilmiş domain ve ASCII unvan anahtarıyla arama yapın. Eşleşme varsa yeni bir şirket oluşturmak yerine mevcut kayda kişi ekleyin ya da aktivite notu düşün. Bu adım, aynı şirketin "ABC Yazılım" ve "ABC Yazilim A.S." olarak iki ayrı kayıtta durmasını önler.

### Adım 8: Puanlama ve yönlendirme

Son Code düğümünde tüm sinyalleri bir doğrulama puanına çevirin ve bir Switch düğümüyle yönlendirin. Puanlama modelini bir sonraki bölümde detaylandırıyoruz.

## Doğrulama puanı nasıl hesaplanmalı?

Tek bir sinyale bakarak karar vermek yerine ağırlıklı bir puan kullanmak daha sağlıklıdır. Aşağıdaki model bir başlangıç noktasıdır; ağırlıkları kendi verinize göre ayarlamalısınız:

| Sinyal | Puan |
|---|---|
| VKN formatça geçerli | +20 |
| Web sitesi 200 döndü ve park sayfası değil | +20 |
| Domainin MX kaydı var | +10 |
| E-posta domaini = web sitesi domaini | +25 |
| Telefon geçerli Türkiye formatında | +10 |
| İl/ilçe bilgisi tutarlı | +5 |
| Harici kaynakta unvan eşleşmesi | +10 |
| E-posta ücretsiz servisten | −10 |
| Web sitesi yanıt vermiyor | −15 |
| VKN verildi ama format geçersiz | −25 |

Ardından eşikleri belirleyin:

- **70 ve üzeri → Doğrulandı:** Kayıt CRM'e "doğrulanmış" etiketiyle yazılır ve atama akışına girer.
- **40-69 → İnceleme gerekli:** Slack ya da Teams kanalına özet mesaj düşer. Bir operasyon ekip üyesi kaydı onaylar veya reddeder.
- **40'ın altı → Geçersiz:** Kayıt ayrı bir Sheets sekmesine ya da CRM'de "doğrulanamadı" durumuna alınır, satışa gönderilmez.

Örnek üzerinden düşünelim. "Yıldız Endüstriyel Ltd. Şti." adına, kurumsal domainli bir e-postayla form doldurulmuş olsun. Web sitesi açılıyor, MX kaydı var, telefon geçerli ama VKN girilmemiş. Puan: 20 + 10 + 25 + 10 + 5 = **70**. Bu kayıt doğrudan satışa gider.

Aynı formu kişisel bir Gmail adresiyle, web sitesi olmadan dolduran bir kayıt ise yalnızca telefon ve il bilgisiyle 15 puan alır. Ücretsiz e-posta cezası ve site eksikliğiyle puan sıfırın altına düşebilir. Bu kayıt satış yerine nurture akışına yönlendirilebilir.

Doğrulama puanı, lead'in satın alma potansiyelini ölçen lead skorundan farklıdır. İkisini birlikte kullanmak en iyi sonucu verir: önce "bu şirket gerçek mi?", sonra "bu şirket bizim için değerli mi?" sorusu sorulur. İkinci soru için [AI ile B2B lead skorlama rehberimize](/blog/ai-ile-b2b-lead-skorlama-potansiyel-musteri-degerini-artirma-rehberi) göz atabilirsiniz.

## Yapay zeka bu akışa nerede katkı sağlar?

n8n'in AI düğümleri, kural tabanlı kontrollerin zorlandığı belirsiz durumlarda işe yarar:

- **Unvan eşleştirme:** "Özdemir Grup İnşaat" ile "Özdemir İnşaat Taahhüt San. Tic. A.Ş." aynı şirket mi? Bir dil modeline iki unvanı ve web sitesi başlığını verip "aynı / muhtemelen aynı / farklı" şeklinde yapılandırılmış bir yanıt isteyebilirsiniz.
- **Web sitesi içerik sınıflandırması:** Sitenin ana sayfa metninden şirketin sektörünü ve B2B mi B2C mi çalıştığını çıkarmak
- **Form içeriği analizi:** "Mesajınız" alanına yazılan metnin gerçek bir satın alma talebi mi, iş başvurusu mu, tedarikçi teklifi mi yoksa spam mı olduğunu sınıflandırmak

AI çıktısını tek başına karar verici yapmayın. Puanlamaya yalnızca bir sinyal olarak ekleyin ve modelden mutlaka JSON formatında, sabit seçenekli yanıt isteyin. Böylece akış öngörülebilir kalır.

## Maliyeti ne kadar?

Maliyet üç kalemden oluşur:

1. **n8n:** Kendi sunucunuzda barındırılan topluluk sürümü lisans ücreti gerektirmez; yalnızca sunucu maliyeti vardır. n8n Cloud ise aylık çalıştırma sayısına göre fiyatlandırılan paketler sunar. Lead başına tek bir akış çalıştırması yaptığınız için hacminizi kolayca tahmin edebilirsiniz.
2. **Harici API'ler:** DNS ve HTTP kontrolleri pratikte ücretsizdir. Ticari veri sağlayıcıları ve AI modelleri ise sorgu başına ücretlendirir. Bu yüzden pahalı adımları yalnızca ön elemeden geçen kayıtlara uygulamak önemlidir.
3. **Kurulum ve bakım emeği:** İlk kurulum, basit bir akış için birkaç günlük iştir. Asıl emek, ilk haftalarda eşikleri ve ücretsiz e-posta listesini gerçek verilere göre ayarlamaktır.

Karşı tarafı hesaplamak için basit bir örnek verelim. Ayda 1.000 lead alan ve her birini manuel olarak 3 dakikada kontrol eden bir ekip, bu işe ayda yaklaşık 50 saat ayırır. Otomasyon bu sürenin büyük kısmını yalnızca "İnceleme gerekli" kuyruğuna düşen kayıtlara indirir. Kendi rakamlarınızla bu hesabı yapıp lead başına maliyete yansıtmak, yatırımın geri dönüşünü netleştirir.

## Hangi hatalardan kaçınmalısınız?

- **Normalize etmeden eşleştirme yapmak:** Türkçe karakter ve şirket türü ekleri temizlenmezse mükerrer kontrolü işe yaramaz.
- **Ücretsiz e-postayı otomatik ret sebebi saymak:** Türkiye'de birçok gerçek KOBİ sahibi Gmail kullanır. Puan düşürün ama elemeyin.
- **Resmî portalları izinsiz otomatik taramak:** Kullanım koşulları ihlali ve kararsız sonuçlar riski taşır. Lisanslı veri kaynaklarını ya da manuel kontrolü tercih edin.
- **Hata yönetimini atlamak:** Zaman aşımına uğrayan bir HTTP isteği tüm akışı durdurmamalı. Her harici çağrıda "Continue On Fail" kullanın ve hataları ayrı bir log'a yazın.
- **Doğrulama sonucunu CRM'e yazmamak:** Puan ve hangi kontrollerin geçtiği, CRM'de özel alanlar olarak saklanmalı. Bu sayede satış ekibi kayda neden güvenebileceğini görür ve raporlama mümkün olur.
- **Eşikleri hiç güncellememek:** İlk ay "İnceleme gerekli" kuyruğundan onaylanan ve reddedilen kayıtları analiz edin. Puan ağırlıklarını buna göre ayarlayın.

## KVKK açısından nelere dikkat edilmeli?

Şirket doğrulama ağırlıklı olarak tüzel kişi verileriyle çalışır. Ancak süreç, kişisel veri içeren alanlara da dokunur: lead'in adı, e-posta adresi, telefonu. Ayrıca şahıs şirketlerinde vergi numarası yerine T.C. kimlik numarası kullanıldığını unutmayın. Bu nedenle:

- Doğrulama için gerekmeyen kişisel verileri harici API'lere göndermeyin. Örneğin web sitesi kontrolü için yalnızca domain yeterlidir.
- T.C. kimlik numarası toplamaktan kaçının. Zorunluysa bu veriyi yalnızca gerekli adımda işleyin ve log'lara yazmayın.
- Kendi sunucunuzda barındırdığınız n8n'de çalıştırma geçmişinin ne kadar süre tutulacağını belirleyin ve gereksiz verileri düzenli olarak silin.
- Kullandığınız AI ve veri sağlayıcılarının verileri nerede işlediğini ve yurt dışına aktarım koşullarını hukuk danışmanınızla değerlendirin.

## Doğrulanmış lead'ler sonrasında nereye gitmeli?

Doğrulama tek başına bir son değil, satış sürecinin ön kapısıdır. "Doğrulandı" etiketiyle CRM'e giren kayıtlar için tipik devam akışı şöyledir:

1. Zenginleştirme (sektör, çalışan sayısı, LinkedIn verisi)
2. Lead skorlama ve ICP uyumu değerlendirmesi
3. Bölge, sektör veya şirket büyüklüğüne göre temsilciye atama
4. Hızlı ilk temas için otomatik bildirim veya karşılama e-postası

Outbound tarafta liste kalitesi kampanya başarısını doğrudan belirler. Eğer şirket doğrulamasını, listelerin oluşturulması ve outbound kampanya yönetimiyle birlikte uçtan uca bir hizmet olarak almak istiyorsanız, [B2B SaaS şirketlerine outbound satış ve lead generation hizmeti veren SAAS Corner](https://saascorner.co) bu süreci sizin için kurgulayabilir.

## Sık sorulan sorular

### Türkiye'de vergi numarasını n8n ile otomatik doğrulamak mümkün mü?

VKN'nin kontrol hanesi algoritmasıyla formatça geçerli olup olmadığını n8n'in Code düğümünde anında kontrol edebilirsiniz. Numaranın belirli bir şirkete ait olduğunu teyit etmek için ise e-fatura entegratörlerinin mükellef sorgu servisleri veya lisanslı ticari veri sağlayıcıları gerekir. Resmî portalları izinsiz otomatik taramak önerilmez.

### Gmail veya Hotmail adresiyle gelen lead'ler elenmeli mi?

Hayır, doğrudan elenmemeli. Türkiye'de birçok KOBİ hâlâ ücretsiz e-posta servisleri kullanır. Bu adresler doğrulama puanını düşürmeli ve kaydı gerektiğinde manuel incelemeye yönlendirmelidir. Nihai karar web sitesi, telefon ve unvan gibi diğer sinyallerle birlikte verilmelidir.

### Şirket doğrulama ile lead zenginleştirme arasındaki fark nedir?

Doğrulama, mevcut bilginin doğru ve şirketin gerçek olup olmadığını kontrol eder. Zenginleştirme ise kayda sektör, çalışan sayısı ve sosyal profil gibi yeni bilgiler ekler. Doğru sıralama önce doğrulama, sonra zenginleştirmedir. Böylece hatalı kayıtlar için gereksiz veri maliyeti oluşmaz.

### Bu akışı kurmak için yazılımcı gerekir mi?

Temel akış büyük ölçüde n8n'in görsel düğümleriyle kurulabilir. Unvan normalizasyonu ve VKN kontrolü için kısa JavaScript kodları gerekir; bunlar birkaç satırlık, tekrar kullanılabilir parçalardır. Teknik ekibi olmayan şirketler, ilk kurulumu bir otomasyon partneriyle yapıp bakımı kendi operasyon ekibine devredebilir.

## Sonuç

Türkiye'de lead şirket doğrulama, satış ekibinin zamanını gerçek ve aktif şirketlere ayırmasını sağlayan, düşük maliyetli ama yüksek etkili bir otomasyondur. n8n ile kurulan bir akış; veriyi normalize eder, VKN formatını kontrol eder, web sitesi ve e-posta domainini sınar, mükerrer kayıtları yakalar ve her lead'i şeffaf bir puanla doğru kuyruğa yönlendirir. Başarının anahtarı, Türkçe karakter ve unvan farklılıklarını baştan ele almak, ücretsiz e-postaları otomatik olarak elememek ve eşikleri gerçek verilerle düzenli olarak güncellemektir.

Lead doğrulama, zenginleştirme ve CRM akışlarınızı n8n ile uçtan uca kurmak istiyorsanız Corner Group ekibi olarak size yardımcı olabiliriz. Mevcut lead sürecinizi birlikte değerlendirmek için [iletişim](/iletisim) sayfamızdan bize ulaşın.
