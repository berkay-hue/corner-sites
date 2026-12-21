---
title: "CRM'de Mükerrer Kayıtlar: n8n ile Tespit ve Birleştirme"
description: "CRM'inizde aynı müşteri birden fazla kez mi kayıtlı? n8n ile mükerrer kayıtları tespit edip güvenle birleştirmenin adımlarını KOBİ için anlatıyoruz."
date: "2026-12-21"
category: "Otomasyon"
image: "https://images.pexels.com/photos/39205100/pexels-photo-39205100.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "CRM'de Mükerrer Kayıtlar: n8n ile Tespit ve Birleştirme"
alt: "crm-duplicate-records-n8n"
---

CRM'deki mükerrer kayıtlar, n8n ile üç adımda çözülebilir: kayıtları düzenli aralıklarla çekip e-posta, telefon ve şirket alan adı gibi alanları normalize etmek, ardından bu alanlar üzerinden bir benzerlik skoru hesaplayıp yüksek skorlu çiftleri CRM API'si aracılığıyla otomatik birleştirmek. Orta skorlu eşleşmeler ise insan onayına gönderilir. Bu yapı hem geçmişte birikmiş kopyaları temizler hem de yeni kopyaların oluşmasını kayıt anında engeller.

Bu rehberde mükerrer kayıtların neden oluştuğunu, satış ekibine maliyetini ve HubSpot, Pipedrive ya da Zoho kullanan bir B2B ekibinin n8n ile nasıl sürdürülebilir bir tespit ve birleştirme sistemi kurabileceğini adım adım anlatıyoruz. Örnekler gerçek iş akışlarından uyarlanmıştır. Kod parçaları doğrudan bir n8n Code düğümüne yapıştırılabilecek sadelikte tutulmuştur.

## CRM'de mükerrer kayıtlar neden oluşur?

Kopyalar çoğu zaman tek bir hatadan değil, birbirine bağlı birçok veri girişinden doğar. Tipik bir B2B şirketinde aynı kişi CRM'e en az dört farklı kapıdan girebilir:

- **Web formları:** Aynı kişi önce e-bülten formunu, iki ay sonra demo talep formunu doldurur. Formlardan biri e-postayı büyük harfle kaydeder, diğeri küçük harfle.
- **Toplu içe aktarmalar:** Fuar listeleri, satın alınan veya prospecting araçlarından çekilen lead listeleri CSV olarak yüklenir. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi bir araçtan dışa aktarılan liste, CRM'de zaten bulunan kişileri de içerebilir.
- **Entegrasyonlar:** E-posta, takvim, reklam formu ve chatbot entegrasyonları kişileri otomatik oluşturur. Her biri farklı eşleştirme mantığı kullanır.
- **Manuel giriş:** Satış temsilcisi bir toplantıdan sonra kişiyi elle ekler, önce arama yapmaz. "Ahmet Yılmaz" yerine "A. Yılmaz" yazar.

Türkiye'ye özgü bazı durumlar da sorunu büyütür. Türkçe karakterler bir sistemde "Şükrü Öztürk", başka bir sistemde "Sukru Ozturk" olarak kaydedilir. Telefonlar "0532 123 45 67", "+90 532 1234567" ve "5321234567" biçimlerinde girilir. Şirket adları ise "ABC Teknoloji A.Ş.", "ABC Teknoloji Anonim Şirketi" ve "Abc Tekno." şeklinde dağılır. CRM'in yerleşik kontrolleri bunların çoğunu aynı kayıt olarak tanımaz.

Gelen e-postalardan veya Google Sheets'ten CRM'e otomatik kayıt açan akışlar kullanıyorsanız risk daha da artar. [Gelen e-postaları n8n ile CRM'e otomatik kaydetme](/blog/n8n-ile-gelen-eposta-crm-otomatik-kayit) rehberimizde anlattığımız "önce ara, sonra oluştur" prensibi, kopya önlemenin temelidir.

## Mükerrer kayıtların satış ekibine maliyeti nedir?

Kopyalar ilk bakışta yalnızca kozmetik bir sorun gibi görünür. Pratikte ise doğrudan gelir kaybına ve itibar riskine yol açar:

1. **Çakışan iletişim:** Aynı kişi iki farklı temsilciye atanır. İkisi de aynı hafta soğuk e-posta gönderir. Alıcı, şirketinizin kendi içinde koordine olmadığını düşünür.
2. **Bölünmüş geçmiş:** Kişinin demo notları bir kayıtta, teklif e-postaları diğerinde durur. Temsilci görüşmeye eksik bağlamla girer.
3. **Bozuk raporlama:** Lead sayısı şişer, dönüşüm oranı olduğundan düşük görünür. Pazarlama kanal performansı yanlış değerlendirilir.
4. **Lisans ve kontak limiti maliyeti:** HubSpot gibi platformlarda pazarlama kontağı sayısı fiyatlandırmayı etkiler. Kopyalar için fiilen para ödersiniz.
5. **Otomasyon hataları:** Lead atama, skorlama ve takip akışları aynı kişiyi iki kez işler. Örneğin bir round-robin akışı aynı şirketi iki farklı temsilciye dağıtabilir.
6. **KVKK riski:** Bir kişi açık rıza iznini geri çektiğinde yalnızca bir kayıt güncellenirse, diğer kayıt üzerinden iletişim sürer. Bu durum ciddi bir uyum sorunudur.

Somut bir senaryo düşünelim: 15.000 kişilik bir CRM'de kayıtların yalnızca yüzde 8'i kopya olsa bile, bu 1.200 gereksiz kayıt demektir. Bu kayıtların her biri potansiyel bir çift e-posta, yanlış atama ya da eksik bağlam riskidir.

## CRM'lerin yerleşik birleştirme özellikleri neden yetmez?

Üç popüler CRM'in de kendi kopya yönetim araçları vardır. Ancak her birinin belirgin sınırları bulunur.

### HubSpot

HubSpot, kişileri e-posta adresiyle, şirketleri alan adıyla otomatik olarak tekilleştirir. Ayrıca belirli planlarda olası kopyaları öneren bir araç sunar. Sorun şu: e-postası farklı olan aynı kişiyi (ör. kişisel Gmail ve kurumsal adres) tanımaz. Önerilerin onaylanması da tek tek elle yapılır. Binlerce kayıtta bu pratik değildir.

### Pipedrive

Pipedrive'da kişi ve organizasyon birleştirme manuel olarak yapılabilir. Uygulama içinde olası kopyaları listeleyen bir özellik de vardır. Ancak eşleştirme kurallarını özelleştirme imkânı sınırlıdır. Telefon formatı veya Türkçe karakter farkları çoğu zaman yakalanmaz.

### Zoho CRM

Zoho, kayıt girişinde benzersizlik kontrolü ve kopya bulma araçları sunar. Kural tanımlama esnekliği görece yüksektir. Yine de kurallar alan bazında birebir eşleşmeye dayanır. "Benzerlik skoru" mantığıyla çalışmaz.

Kısacası yerleşik araçlar **birebir eşleşmede** iyidir, **bulanık eşleşmede** zayıftır. n8n burada eksik olan katmanı tamamlar. Kendi normalizasyon ve skorlama kurallarınızı yazarsınız, sonucu CRM API'si üzerinden uygularsınız.

## Hangi alanlar iki kaydın "aynı" olduğunu gösterir?

İyi bir tekilleştirme sistemi tek bir alana güvenmez. Her alana bir ağırlık verir ve toplam skoru hesaplar. B2B kişi kayıtları için kullandığımız örnek ağırlıklandırma şöyledir:

| Sinyal | Ağırlık | Açıklama |
|---|---|---|
| Normalize e-posta birebir aynı | 100 | Tek başına yeterli kanıt |
| Normalize telefon birebir aynı | 60 | Santral numaraları yanıltabilir |
| Ad + soyad benzerliği ≥ 0,90 | 30 | Jaro-Winkler veya Levenshtein ile |
| Aynı şirket alan adı | 25 | E-postadan veya web sitesinden çıkarılır |
| LinkedIn profil URL'si aynı | 80 | Normalize edilmiş slug üzerinden |
| Unvan benzerliği | 5 | Yalnızca destekleyici sinyal |

Skor 100 üzerinden sınırlandırılır. Eşik değerleri ise şöyle belirlenir:

- **90 ve üzeri:** Otomatik birleştirme
- **65–89:** İnsan onayına gönderilir
- **65 altı:** Farklı kayıt kabul edilir

Bu eşikler başlangıç noktasıdır. İlk iki hafta otomatik birleştirmeyi kapalı tutup tüm eşleşmeleri incelemeye almanız, kendi verinize uygun eşiği bulmanın en güvenli yoludur.

### Normalizasyon kuralları

Skorlamadan önce veriyi tek bir standarda getirmek gerekir. Aksi hâlde en iyi algoritma bile "Şirket" ile "Sirket" kelimelerini farklı görür.

- **E-posta:** Küçük harfe çevirin, baştaki ve sondaki boşlukları silin. Gmail adreslerinde noktaları ve "+" sonrasını kaldırın (ahmet.yilmaz+fuar@gmail.com → ahmetyilmaz@gmail.com).
- **Telefon:** Tüm karakterleri temizleyin. Başındaki 0 veya 90'ı atıp E.164 formatına getirin (+905321234567).
- **İsim:** Türkçe karakterleri ASCII karşılıklarına çevirin (ş→s, ğ→g, ı→i, ö→o, ü→u, ç→c). Küçük harf yapın, unvan eklerini (Dr., Av., Müh.) kaldırın.
- **Şirket adı:** "a.ş.", "anonim şirketi", "ltd. şti.", "limited şirketi", "san. ve tic." gibi ekleri silin.
- **Alan adı:** "https://", "www." ve sondaki "/" karakterini atın. gmail.com, hotmail.com, outlook.com, yandex.com gibi ücretsiz sağlayıcıları şirket eşleştirmesinden hariç tutun.

Şirket tarafında daha güvenilir bir eşleşme istiyorsanız, vergi numarası veya MERSİS gibi resmi tanımlayıcılarla doğrulama yapmak işinizi kolaylaştırır. Bu konuyu [Türkiye'de lead şirket doğrulamayı n8n ile otomatikleştirme](/blog/turkiyede-lead-sirket-dogrulama-n8n) yazımızda ayrıntılı ele aldık.

## n8n ile mükerrer kayıt tespiti nasıl kurulur?

Aşağıdaki akış, geçmişte birikmiş kopyaları temizlemek için tasarlanmış toplu bir iş akışıdır. Örnek HubSpot üzerinden anlatılıyor, ancak mantık Pipedrive ve Zoho için de aynıdır.

### 1. Tetikleyici: Schedule Trigger

Akışı haftada bir kez, örneğin pazar gecesi 02:00'de çalışacak şekilde ayarlayın. İlk kurulumda manuel tetikleyiciyle başlayıp sonuçları gözlemleyin.

### 2. Kayıtları çekme

HubSpot düğümünde "Contact → Get Many" işlemini seçin ve "Return All" seçeneğini açın. Yalnızca ihtiyaç duyduğunuz alanları çekin: email, firstname, lastname, phone, company, website, hs_linkedin_url, createdate, lastmodifieddate, hubspot_owner_id. 20.000 kayıtlık bir veritabanında tüm alanları çekmek gereksiz bellek tüketir. Self-hosted kurulumlarda bellek hatasına yol açabilir.

Çok büyük veritabanlarında (50.000+ kayıt) "Loop Over Items" düğümüyle sayfalama yapın. Her sayfadaki normalize edilmiş veriyi bir Postgres tablosuna yazın. Karşılaştırmayı da veritabanı tarafında yapmak hem daha hızlı hem de daha güvenilir olur.

### 3. Normalizasyon: Code düğümü

Aşağıdaki kod, her kayda normalize edilmiş alanlar ekler:

```javascript
const trMap = { 'ş':'s','ğ':'g','ı':'i','ö':'o','ü':'u','ç':'c','İ':'i','Ş':'s','Ğ':'g','Ö':'o','Ü':'u','Ç':'c' };
const ascii = s => (s || '').replace(/[şğıöüçİŞĞÖÜÇ]/g, c => trMap[c]).toLowerCase().trim();
const freeDomains = ['gmail.com','hotmail.com','outlook.com','yahoo.com','yandex.com','icloud.com'];

return $input.all().map(item => {
  const p = item.json.properties || item.json;
  let email = (p.email || '').toLowerCase().trim();
  let [local, domain] = email.split('@');
  if (domain === 'gmail.com' && local) {
    local = local.split('+')[0].replace(/\./g, '');
    email = `${local}@${domain}`;
  }
  let phone = (p.phone || '').replace(/\D/g, '');
  if (phone.startsWith('90')) phone = phone.slice(2);
  if (phone.startsWith('0')) phone = phone.slice(1);
  phone = phone.length === 10 ? '+90' + phone : '';

  const name = ascii(`${p.firstname || ''} ${p.lastname || ''}`).replace(/\b(dr|av|muh)\.?\s/g, '');
  const companyDomain = domain && !freeDomains.includes(domain) ? domain : '';

  return { json: { ...item.json, n_email: email, n_phone: phone, n_name: name, n_domain: companyDomain } };
});
```

### 4. Aday çiftleri oluşturma (blocking)

20.000 kaydı birbiriyle tek tek karşılaştırmak yaklaşık 200 milyon karşılaştırma demektir. Bu, n8n için gereksiz bir yüktür. Bunun yerine "blocking" tekniği kullanılır: yalnızca ortak bir anahtarı paylaşan kayıtlar karşılaştırılır. Anahtar olarak şunları kullanabilirsiniz:

- Aynı normalize e-posta
- Aynı normalize telefon
- Aynı şirket alan adı + soyadın ilk üç harfi

Bu yöntem karşılaştırma sayısını genellikle birkaç bine indirir. Akış dakikalar içinde tamamlanır.

### 5. Skorlama

İkinci bir Code düğümünde her aday çift için yukarıdaki ağırlık tablosunu uygulayın. İsim benzerliği için basit bir Jaro-Winkler fonksiyonu yazabilirsiniz. Self-hosted kurulumda dış kütüphanelere izin verdiyseniz hazır bir string benzerlik paketi de kullanabilirsiniz. Her çift için şu çıktıyı üretin: kayıt A kimliği, kayıt B kimliği, skor ve eşleşme gerekçesi (ör. "telefon + isim").

### 6. Yönlendirme: Switch düğümü

Skora göre üç kol açın:

- **Otomatik birleştirme kolu (≥90):** Doğrudan birleştirme adımına gider.
- **İnceleme kolu (65–89):** Slack veya Microsoft Teams'e iki kaydın özetini ve "Birleştir / Ayrı Tut" butonlarını içeren bir mesaj gönderir. Butonlar bir n8n Webhook'unu tetikler.
- **Görmezden gelme kolu (<65):** Akış sonlanır.

İnceleme mesajlarını tek tek göndermek yerine günlük bir özet hâlinde, örneğin en fazla 20 çift olacak şekilde gruplamak, satış operasyon ekibini bildirim yorgunluğundan korur.

### 7. Birleştirme: CRM API çağrısı

n8n'in hazır düğümleri her birleştirme işlemini kapsamayabilir. Bu durumda HTTP Request düğümü kullanılır:

- **HubSpot:** `POST /crm/v3/objects/contacts/merge` uç noktasına `primaryObjectId` ve `objectIdToMerge` parametreleri gönderilir.
- **Pipedrive:** `PUT /v1/persons/{id}/merge` uç noktasına `merge_with_id` parametresi gönderilir. Organizasyonlar için benzer bir uç nokta bulunur.
- **Zoho CRM:** Birleştirme desteği API sürümüne göre değişir. Kullandığınız sürümün dokümantasyonunu kontrol edin. Desteklenmiyorsa, ikincil kaydın ilişkili verilerini ana kayda taşıyıp ikincil kaydı etiketleyerek arşivleme yöntemi uygulanabilir.

Birleştirme geri alınamaz bir işlemdir. Bu yüzden HTTP Request düğümünden hemen önce iki kaydın tam JSON'unu bir yedek tablosuna (Postgres, Google Sheets veya Airtable) yazın.

### 8. Kayıt ve raporlama

Her çalıştırmanın sonunda şu özet bilgileri bir kanala gönderin: kaç kayıt tarandı, kaç aday çift bulundu, kaç tanesi otomatik birleştirildi, kaç tanesi incelemeye gönderildi ve kaç işlem hata verdi. Bu rapor birkaç hafta içinde veri kalitenizin gidişatını net biçimde gösterir.

## Birleştirmede hangi kayıt "ana kayıt" olmalı?

Teknik terimiyle "survivorship" kuralları, birleşme sonrası hangi değerin hayatta kalacağını belirler. Belirsiz bırakılırsa CRM varsayılan davranışını uygular. Bu da bazen güncel bir telefon numarasının eski bir numarayla ezilmesine yol açar. Önerdiğimiz kurallar:

1. **Ana kayıt:** Üzerinde açık fırsat (deal) bulunan kayıttır. İkisinde de varsa, daha fazla aktivite içeren kayıt seçilir.
2. **Sahiplik:** Ana kaydın sahibi korunur. Diğer temsilciye otomatik bilgilendirme gönderilir.
3. **İletişim alanları:** En son güncellenen dolu değer kazanır.
4. **Oluşturulma tarihi ve kaynak:** En eski kayıt bilgisi korunur. Böylece ilk temas kanalı raporlarda kaybolmaz.
5. **Pazarlama izinleri:** En kısıtlayıcı değer kazanır. Kayıtlardan birinde abonelikten çıkış varsa, birleşik kayıtta da çıkış geçerli olur. Bu kural KVKK ve ticari elektronik ileti mevzuatı açısından vazgeçilmezdir.

Bu kuralları birleştirme öncesinde bir Code düğümünde uygulayın. Ana kaydı API ile güncelleyin ve birleştirme çağrısını bundan sonra yapın.

## Yeni kopyaların oluşmasını nasıl engellersiniz?

Toplu temizlik geçmişi düzeltir. Kalıcı çözüm ise kopyanın hiç oluşmamasıdır. Bunun için tüm giriş noktalarını tek bir n8n "giriş kapısı" akışından geçirin:

1. Form, reklam, chatbot ve içe aktarma kaynakları kaydı doğrudan CRM'e değil, bir n8n Webhook'una gönderir.
2. Akış, gelen veriyi aynı normalizasyon kodundan geçirir.
3. CRM'de normalize e-posta, telefon ve alan adıyla arama yapılır.
4. Eşleşme varsa mevcut kayıt güncellenir ve yeni aktivite notu eklenir. Yoksa yeni kayıt oluşturulur.
5. Kararsız eşleşmelerde kayıt oluşturulur ama "olası kopya" etiketi eklenir. Haftalık akış bu kayıtlara öncelik verir.

Google Sheets veya CSV üzerinden toplu yükleme yapıyorsanız, aynı mantığı satır bazında uygulamak gerekir. [n8n ile Sheets lead listesini HubSpot'a aktarma](/blog/n8n-ile-sheets-lead-listesini-hubspota-aktarma) rehberimizdeki upsert yaklaşımı bu giriş kapısının doğal bir parçası olabilir. Veri girişinin genel doğruluğunu yapay zekâ ile artırmak istiyorsanız [AI ile B2B CRM kayıt yönetimi otomasyonu](/blog/ai-ile-b2b-crm-kayit-yonetimi-otomasyonu-veri-girisini-ve-dogrulugu-artirma) yazımız da tamamlayıcı bir bakış sunar.

Outbound kampanyalarında kopya sorunu özellikle can sıkıcıdır. Aynı karar vericiye iki farklı sekanstan e-posta gitmesi, alan adı itibarınıza da zarar verir. Dış kaynaklı lead listeleriyle büyük hacimde çalışan ekipler için [SAAS Corner'ın B2B SaaS odaklı outbound satış ve lead generation hizmeti](https://saascorner.co), liste temizliğini ve tekilleştirmeyi sürecin başında ele alır.

## Yapay zekâ bu süreçte nerede işe yarar?

Kural tabanlı skorlama vakaların büyük kısmını çözer. Ancak bazı gri alanlar vardır. Örneğin "Mehmet Kaya, Satış Direktörü, XYZ Lojistik" ile "M. Kaya, Ticari Operasyonlar Lideri, XYZ Grup" aynı kişi midir? Bu tür vakalarda inceleme koluna giden çiftleri bir LLM düğümüne göndermek işe yarar. İki kaydın özetini verip "aynı kişi olma olasılığını gerekçesiyle değerlendir" diye sorabilirsiniz.

Burada iki kurala dikkat edin. Birincisi, LLM çıktısını asla doğrudan birleştirme kararı olarak kullanmayın. Yalnızca insan inceleyicinin önüne gerekçeli bir öneri olarak koyun. İkincisi, kişisel verileri dış bir yapay zekâ servisine göndermeden önce KVKK açısından veri işleme sözleşmelerinizi ve yurt dışı aktarım şartlarını kontrol edin. Bu noktada n8n'i kendi sunucunuzda barındırmak ve mümkünse yerel bir model kullanmak avantaj sağlar. [n8n Cloud ile self-hosted arasındaki KVKK ve maliyet farklarını](/blog/n8n-cloud-mu-self-hosted-mi-kvkk-maliyet) ayrı bir yazıda karşılaştırdık.

## Kurulum ne kadar sürer, maliyeti ne kadar?

Maliyet büyük ölçüde veri hacmine ve CRM sayısına bağlıdır. Genel bir çerçeve şöyle çizilebilir:

- **Altyapı:** Self-hosted n8n, küçük-orta ölçekli bir VPS üzerinde rahatlıkla çalışır. Haftalık toplu akış ve gerçek zamanlı giriş kapısı için ek lisans gerekmez. n8n Cloud tercih edilirse, çalıştırma (execution) sayısına göre plan seçilir. Toplu akış haftada tek bir çalıştırma sayılır, giriş kapısı ise her yeni kayıtta bir çalıştırma tüketir.
- **Kurulum süresi:** Tek CRM ve 20.000 kayıt altında bir veritabanı için normalizasyon, skorlama, inceleme kolu ve yedekleme dahil kurulum genellikle birkaç iş günü sürer. Birden fazla CRM'in ya da özel nesnelerin olduğu yapılarda süre uzar.
- **Kalibrasyon:** İlk 2–4 hafta eşik değerlerin ayarlanmasına ayrılmalıdır. Bu dönemde otomatik birleştirme kapalı veya çok yüksek eşikte tutulur.
- **İnsan zamanı:** İnceleme kolu düzgün kurulduğunda satış operasyonundan bir kişinin haftada kısa bir süre ayırması yeterli olur.

## En sık yapılan hatalar

- **Yedeksiz birleştirme:** Birleştirme geri alınamaz. Her işlemden önce iki kaydın tam kopyasını saklayın.
- **Tek alana güvenmek:** Yalnızca isim üzerinden birleştirme yapmak, farklı şirketlerdeki aynı isimli kişileri birbirine katar. Türkiye'de yaygın isim-soyisim kombinasyonları düşünüldüğünde bu risk küçümsenmemelidir.
- **Santral numaralarını kişisel numara saymak:** Aynı şirketten 10 kişinin ortak santral numarası, telefon sinyalini yanıltır. Aynı numarayı paylaşan kayıt sayısı 3'ü geçiyorsa telefon ağırlığını sıfırlayın.
- **Şirket ve kişi tekilleştirmesini karıştırmak:** Önce şirketleri, sonra kişileri birleştirin. Aksi hâlde kişiler yanlış şirkete bağlı kalabilir.
- **Rate limit'i hesaba katmamak:** HubSpot ve Pipedrive API'lerinin istek sınırları vardır. Toplu birleştirmede her istek arasına Wait düğümüyle kısa bir bekleme ekleyin ve hata durumunda yeniden deneme mantığını açın.
- **Sahipleri bilgilendirmemek:** Temsilci, üzerinde çalıştığı kaydın aniden "kaybolduğunu" görürse sisteme güvenini kaybeder. Her birleştirmede etkilenen sahiplere kısa bir bildirim gönderin.

## Sık sorulan sorular

### n8n ile CRM'deki kopyaları otomatik birleştirmek güvenli mi?

Doğru kurgulandığında güvenlidir. Kritik olan, yalnızca yüksek güven skorlu eşleşmeleri otomatik birleştirmek, orta skorluları insan onayına göndermek ve her birleştirmeden önce iki kaydın tam yedeğini almaktır. İlk haftalarda otomatik birleştirmeyi kapalı tutup sonuçları gözlemlemek riski daha da azaltır.

### HubSpot'un kendi kopya yönetimi varken n8n'e neden ihtiyaç duyulur?

HubSpot e-posta ve alan adı bazında birebir eşleşmeleri iyi yakalar. Ancak farklı e-postalı aynı kişiyi, Türkçe karakter farklarını veya farklı telefon formatlarını genellikle tanımaz. n8n, kendi normalizasyon ve skorlama kurallarınızı uygulayıp birleştirmeyi toplu ve denetlenebilir biçimde yapmanızı sağlar.

### Pipedrive ve Zoho için de aynı akış kullanılabilir mi?

Evet. Normalizasyon, blocking ve skorlama adımları CRM'den bağımsızdır. Yalnızca kayıt çekme ve birleştirme adımlarındaki API çağrıları değişir. Pipedrive'da kişi ve organizasyon birleştirme uç noktaları bulunur. Zoho'da ise kullandığınız API sürümünün birleştirme desteği kontrol edilmelidir.

### Tekilleştirme akışı ne sıklıkla çalışmalı?

Gerçek zamanlı giriş kapısı kurulmuşsa, haftada bir çalışan toplu akış genellikle yeterlidir. Giriş kapısı yoksa ve yoğun içe aktarma yapılıyorsa, her büyük içe aktarmadan sonra akışı manuel tetiklemek ve haftalık çalışmayı sürdürmek önerilir.

## Sonuç

Mükerrer kayıtlar, büyüyen her B2B şirketinde kaçınılmaz olarak birikir. Ancak kalıcı bir sorun olmak zorunda değildir. n8n ile kurulan iki katmanlı bir yapı hem birikmiş kopyaları temizler hem de yenilerinin oluşmasını engeller. Bu yapının bir katmanı haftalık toplu tespit ve birleştirme, diğeri de tüm kayıt girişlerini denetleyen gerçek zamanlı bir giriş kapısıdır. Doğru normalizasyon kuralları, ağırlıklı skorlama, net survivorship kuralları ve her birleştirme öncesi yedekleme bu sistemin dört temel taşıdır. Sonuç olarak satış ekibiniz tek ve güvenilir bir müşteri görünümüyle çalışır, raporlarınız gerçeği yansıtır ve aynı alıcıya iki kez ulaşma riski ortadan kalkar.

CRM'inizdeki veri kalitesini ölçmek ve size özel bir n8n tekilleştirme akışı kurmak istiyorsanız, [Corner Group ekibiyle iletişime geçin](/iletisim). Mevcut yapınızı birlikte inceleyelim.
