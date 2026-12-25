---
title: "Outbound İçin SPF, DKIM ve DMARC Kurulumu: Adım Adım"
description: "Outbound e-postalarınızın spam klasörüne düşmemesi için SPF, DKIM ve DMARC kayıtlarını DNS'te nasıl kuracağınızı, örnek kayıtlarla anlatıyoruz."
date: "2026-12-25"
category: "Outbound"
image: "https://images.pexels.com/photos/8485854/pexels-photo-8485854.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Outbound İçin SPF, DKIM ve DMARC Kurulumu: Adım Adım"
alt: "spf-dkim-dmarc-setup-for-outbound"
---

Outbound e-postalarının gelen kutusuna ulaşması için gönderim yaptığınız her domainde üç DNS kaydı yayınlamanız gerekir: **SPF** hangi sunucuların sizin adınıza e-posta gönderebileceğini tanımlar, **DKIM** e-postayı dijital olarak imzalar, **DMARC** ise bu iki kontrolden geçemeyen e-postalara ne yapılacağını söyler ve size rapor gönderir. Doğru sıralama şudur: önce SPF kaydını oluşturun, ardından e-posta sağlayıcınızda DKIM'i etkinleştirin, en son `p=none` politikasıyla DMARC yayınlayıp raporları izleyerek politikayı kademeli olarak sıkılaştırın. Kurulumun kendisi bir saatten kısa sürer; asıl iş, kayıtların doğru yazıldığını test etmek ve ilk haftalarda raporları takip etmektir.

Bu rehberde Google Workspace ve Microsoft 365 için gerçek kayıt örnekleriyle her adımı anlatıyoruz. Ayrıca outbound ekiplerinin en sık düştüğü tuzaklara, birden fazla gönderim domaini yönetmeye ve kurulumun ardından nasıl test yapılacağına da değiniyoruz. Metin teknik bir altyapı rehberi olsa da hedefimiz, DNS panelini ilk kez açan bir satış operasyonu sorumlusunun bile bu kayıtları hatasız kurabilmesi.

## SPF, DKIM ve DMARC tam olarak ne işe yarar?

Bu üç protokolü bir binanın giriş kontrolüne benzetebilirsiniz. Alıcı sunucu (Gmail, Outlook vb.) kapıdaki güvenlik görevlisidir ve gelen her e-postaya üç soru sorar.

- **SPF (Sender Policy Framework):** "Bu e-postayı gönderen sunucu, bu domain adına gönderim yapmaya yetkili mi?" Domaininizin DNS'ine eklediğiniz bir TXT kaydında yetkili sunucuları listelersiniz. Alıcı sunucu, e-postanın geldiği IP adresini bu listeyle karşılaştırır.
- **DKIM (DomainKeys Identified Mail):** "Bu e-posta yolda değiştirildi mi ve gerçekten bu domainden mi geliyor?" Gönderen sunucu her e-postayı gizli bir anahtarla imzalar; alıcı sunucu DNS'te yayınladığınız açık anahtarla bu imzayı doğrular.
- **DMARC (Domain-based Message Authentication, Reporting and Conformance):** "SPF veya DKIM kontrolü başarısız olursa ne yapayım ve sonucu kime bildireyim?" Ayrıca DMARC, "From" satırında görünen domainin SPF veya DKIM ile doğrulanan domainle **hizalı (aligned)** olmasını şart koşar. Kimlik avcılarının sizin domaininizi taklit etmesini engelleyen asıl katman budur.

Üçünün birlikte çalışması önemlidir. SPF tek başına, e-posta yönlendirildiğinde kırılabilir. DKIM tek başına, başarısız e-postalarla ne yapılacağını söylemez. DMARC ise ilk ikisi olmadan anlamsızdır.

## Outbound için neden bu kadar kritik?

Pazarlama e-postaları genellikle Mailchimp, HubSpot gibi platformlar üzerinden, bu platformların itibarlı altyapısıyla gönderilir. Outbound ise farklıdır: soğuk e-postalar çoğunlukla bir satış temsilcisinin Google Workspace veya Microsoft 365 posta kutusundan, bir sekans aracı aracılığıyla, kişiselleştirilmiş tekil mesajlar olarak gider. Alıcı sizi tanımaz, daha önce sizinle yazışmamıştır. Bu durumda alıcı sunucunun güvenebileceği tek sinyal, teknik kimlik doğrulamanızdır.

Şubat 2024'ten itibaren Google ve Yahoo, kişisel hesaplarına günde yaklaşık 5.000'in üzerinde e-posta gönderen "toplu göndericiler" için SPF, DKIM ve DMARC'ı zorunlu hale getirdi; Microsoft da Outlook.com tarafında benzer gereksinimleri duyurdu. Daha düşük hacimli gönderenler için de SPF veya DKIM'den en az biri temel şart. Pratikte, kimlik doğrulaması eksik bir domainden gönderilen soğuk e-postalar ya doğrudan spam klasörüne düşer ya da hiç teslim edilmez. Birçok ekip, düşük yanıt oranını metin kalitesine bağlarken asıl sorunun teslim edilebilirlikte olduğunu geç fark eder. Bu konuyu [outbound yanıt oranının neden düşük kaldığını anlatan yazımızda](/blog/outbound-yanit-orani-neden-dusuk) daha geniş bir çerçevede ele almıştık.

## Başlamadan önce neye ihtiyacınız var?

Kurulumu başlatmadan önce şu dört şeyi netleştirin:

1. **DNS yönetim paneline erişim.** Domaininizi nereden aldıysanız (Cloudflare, GoDaddy, Natro, Turhost vb.) ya da DNS'iniz nerede barınıyorsa oraya yönetici erişimi gerekir. Ajans veya BT ekibi yönetiyorsa erişimi önceden talep edin.
2. **E-posta sağlayıcınızda yönetici yetkisi.** DKIM anahtarı Google Admin Console veya Microsoft Defender portalından üretilir; bunun için süper yönetici veya ilgili rol gerekir.
3. **Gönderim domaini stratejisi.** Outbound için ana domaininizi (örneğin `ornekyazilim.com`) değil, ona benzeyen ikincil domainler (örneğin `ornekyazilim.co`, `tryornekyazilim.com`) kullanmanız önerilir. Böylece olası bir itibar sorunu ana domaininizdeki fatura, destek ve müşteri yazışmalarını etkilemez.
4. **Gönderim kaynaklarının listesi.** Bir sonraki adımda bunu ayrıntılı yapacağız.

## Adım 1: Domaininizden e-posta gönderen her kaynağı listeleyin

SPF kaydının doğru olması, onu yazan kişinin domaininizden kimlerin e-posta gönderdiğini bilmesine bağlıdır. Bir tablo açın ve şu soruları cevaplayın:

- Kullanıcı posta kutuları hangi sağlayıcıda? (Google Workspace, Microsoft 365, Yandex, Zoho…)
- Sekans aracınız e-postaları kendi sunucusundan mı gönderiyor, yoksa sizin posta kutunuza bağlanıp onun üzerinden mi? (Apollo, lemlist, Instantly gibi araçların çoğu Google veya Microsoft hesabınıza OAuth/SMTP ile bağlanıp e-postayı o sağlayıcı üzerinden yollar; bu durumda ek SPF girişine gerek yoktur.)
- CRM, destek aracı, faturalama sistemi ya da web sitesi formları bu domain adına e-posta gönderiyor mu?

Outbound için ayrı tuttuğunuz ikincil domainlerde liste genellikle kısadır: yalnızca e-posta sağlayıcısı. Ana domainde ise sıklıkla beş-altı kaynak çıkar ve sorunlar da burada başlar.

## Adım 2: SPF kaydını nasıl oluşturursunuz?

SPF, domaininizin kökünde (`@` ya da boş host) yayınlanan bir **TXT** kaydıdır. Temel sözdizimi şöyledir:

```
v=spf1 [yetkili kaynaklar] [varsayılan kural]
```

### Google Workspace için örnek

```
v=spf1 include:_spf.google.com ~all
```

### Microsoft 365 için örnek

```
v=spf1 include:spf.protection.outlook.com ~all
```

### Birden fazla kaynak varsa

Ana domaininizde Google Workspace ve bir destek aracı birlikte gönderim yapıyorsa, ilgili aracın dokümantasyonunda verdiği `include` değerini aynı kayda eklersiniz:

```
v=spf1 include:_spf.google.com include:[araç-tarafından-verilen-değer] ~all
```

### SPF yazarken dikkat edilecek kurallar

- **Domain başına yalnızca bir SPF kaydı olabilir.** İki ayrı `v=spf1` kaydı yayınlarsanız SPF tamamen geçersiz sayılır (permerror). Yeni bir kaynak eklerken yeni kayıt açmayın, mevcut kaydı düzenleyin.
- **10 DNS sorgu sınırı vardır.** Her `include`, `a`, `mx`, `exists` ve `redirect` bir sorgu sayılır; iç içe include'lar da toplama dahildir. Sınır aşılırsa SPF başarısız olur. Ana domainde çok fazla araç biriktiyse bazılarını alt domainlere taşımak en temiz çözümdür.
- **`~all` mı, `-all` mı?** `~all` (softfail) "listede olmayan kaynaklar şüphelidir", `-all` (hardfail) "listede olmayanları reddet" anlamına gelir. DMARC'ı kullandığınızda nihai kararı DMARC politikası verdiği için çoğu outbound kurulumunda `~all` yeterlidir. Envanterinizden eminseniz `-all` da kullanılabilir.
- **Asla `+all` kullanmayın.** Bu, dünyadaki her sunucuya sizin adınıza gönderim izni vermek demektir.

DNS panelinde kaydı eklerken host alanına çoğu sağlayıcıda `@` yazılır; bazı panellerde bu alan boş bırakılır. TTL değerini kurulum sırasında 3600 saniye (1 saat) gibi kısa tutmak, olası düzeltmelerin hızlı yayılmasını sağlar.

## Adım 3: DKIM'i nasıl etkinleştirirsiniz?

DKIM, SPF'ten farklı olarak elle yazılmaz; anahtarı e-posta sağlayıcınız üretir, siz yalnızca DNS'e yapıştırırsınız.

### Google Workspace'te DKIM

1. Google Admin Console'a girin.
2. **Uygulamalar → Google Workspace → Gmail → E-postanın kimliğini doğrulama** yolunu izleyin.
3. Domaini seçin, **Yeni kayıt oluştur** deyin. Anahtar uzunluğunu **2048 bit** seçin (DNS sağlayıcınız desteklemiyorsa 1024), seçici (selector) önekini varsayılan `google` olarak bırakın.
4. Google size bir host adı (`google._domainkey`) ve uzun bir TXT değeri (`v=DKIM1; k=rsa; p=MIIBIjANBgkq...`) verir.
5. Bu değeri DNS panelinize TXT kaydı olarak ekleyin.
6. Kayıt yayıldıktan sonra (genellikle birkaç dakika ila birkaç saat) Admin Console'a dönüp **Kimlik doğrulamayı başlat** butonuna basın. Bu adım unutulursa DKIM kaydı DNS'te dursa bile e-postalar imzalanmaz.

### Microsoft 365'te DKIM

1. Microsoft Defender portalında **E-posta ve işbirliği → İlkeler ve kurallar → Tehdit ilkeleri → E-posta kimlik doğrulama ayarları → DKIM** bölümüne gidin.
2. Domaini seçtiğinizde Microsoft size iki **CNAME** kaydı gösterir: `selector1._domainkey` ve `selector2._domainkey`. Bunların hedef değerleri kiracınıza özeldir; portalda gördüğünüz değeri birebir kopyalayın.
3. İki CNAME'i DNS'e ekleyin, yayılmasını bekleyin.
4. Portala dönüp DKIM imzalamayı **etkinleştirin**.

Microsoft'un iki seçici kullanmasının nedeni anahtar rotasyonudur: biri aktifken diğeri yenilenir, siz DNS'e tekrar dokunmazsınız.

### DKIM'de sık rastlanan sorun

2048 bitlik anahtar 255 karakterden uzundur. Bazı eski DNS panelleri bu uzunluktaki değeri kabul etmez ya da sessizce keser. Panel uzun değeri kabul etmiyorsa, değeri tırnak içinde birden fazla parçaya bölmeniz gerekebilir (`"v=DKIM1; k=rsa; p=MIIB..." "...devamı"`). Kaydı ekledikten sonra mutlaka bir doğrulama aracıyla kontrol edin.

## Adım 4: DMARC kaydı nasıl yazılır?

DMARC, `_dmarc` alt alanında yayınlanan bir TXT kaydıdır. Domaininiz `ornekyazilim.co` ise host `_dmarc` olur (tam adı `_dmarc.ornekyazilim.co`).

### İlk kurulum için önerilen kayıt

```
v=DMARC1; p=none; rua=mailto:dmarc@ornekyazilim.com; adkim=r; aspf=r; pct=100
```

Etiketlerin anlamı:

- **`v=DMARC1`**: Sürüm, zorunludur ve ilk sırada yer almalıdır.
- **`p=`**: Politika. `none` yalnızca izler, `quarantine` başarısız e-postaları spam klasörüne yönlendirir, `reject` tamamen reddeder.
- **`rua=`**: Toplu (aggregate) raporların gönderileceği adres. Alıcı sunucular size günlük XML raporları yollar; kimlerin domaininiz adına gönderim yaptığını buradan görürsünüz.
- **`adkim` / `aspf`**: Hizalama modu. `r` (relaxed) alt domainlerin eşleşmesine izin verir, `s` (strict) birebir eşleşme ister. Outbound için `r` güvenli başlangıçtır.
- **`pct`**: Politikanın uygulanacağı e-posta yüzdesi. Kademeli geçişte işe yarar.
- **`sp=`** (isteğe bağlı): Alt domainler için ayrı politika.

### Raporları nereye göndermelisiniz?

Birden fazla gönderim domaini yönetiyorsanız tüm raporları tek bir kutuda toplamak pratik olur; örneğin her ikincil domainin DMARC kaydında `rua=mailto:dmarc@ornekyazilim.com` kullanmak. Raporlar farklı bir domaindeki adrese gidiyorsa, alıcı domainin bu raporları kabul ettiğini belirten bir yetkilendirme kaydı yayınlaması gerekir; bunu unutursanız bazı sağlayıcılar rapor göndermez. Ham XML raporları okumak zahmetli olduğundan, raporları özetleyen ücretsiz ya da ücretli bir DMARC analiz aracı kullanmanızı öneririz.

## Adım 5: Kurulumu nasıl test edersiniz?

DNS'e kayıt eklemek, kaydın çalıştığı anlamına gelmez. Şu üç kontrolü mutlaka yapın:

1. **Komut satırıyla sorgulayın.** Terminalde `dig TXT ornekyazilim.co`, `dig TXT _dmarc.ornekyazilim.co` ve `dig TXT google._domainkey.ornekyazilim.co` komutlarını çalıştırın (Windows'ta `nslookup -type=txt ...`). Kaydın döndüğünü ve tek bir SPF kaydı olduğunu görün.
2. **Gerçek bir test e-postası gönderin.** Gönderim domaininizden kişisel bir Gmail adresine e-posta atın. Gmail'de e-postayı açıp üç noktaya tıklayın ve **Orijinali göster** deyin. Üstteki özet tabloda **SPF: PASS, DKIM: PASS, DMARC: PASS** görmelisiniz. Outlook için de aynı testi yapıp başlıklardaki `Authentication-Results` satırını kontrol edin.
3. **Bir teslim edilebilirlik test aracı kullanın.** MXToolbox gibi araçlar kayıtlarınızın sözdizimini ve SPF sorgu sayısını kontrol eder; mail-tester gibi araçlar ise gönderdiğiniz örnek e-postayı puanlar.

Sekans aracınız üzerinden de bir test gönderimi yapın. Araç e-postayı kendi altyapısından gönderiyorsa SPF hizalaması bozulabilir; bu durumda aracın sunduğu özel DKIM veya SPF ayarlarını tamamlamanız gerekir.

## Adım 6: DMARC politikasını ne zaman sıkılaştırmalısınız?

`p=none` başlangıç için doğru tercihtir ama kalıcı durak olmamalıdır. Önerdiğimiz takvim şöyle:

- **1-2. hafta:** `p=none`. Raporları inceleyin. Tanımadığınız bir gönderim kaynağı görüyorsanız ya meşru bir araçtır (SPF/DKIM'e ekleyin) ya da taklit girişimidir.
- **3-4. hafta:** Meşru tüm kaynaklar PASS veriyorsa `p=quarantine; pct=25` ile başlayın, sorun yoksa yüzdeyi 50 ve 100'e çıkarın.
- **5. hafta ve sonrası:** `p=reject`. Bu noktada domaininiz başkaları tarafından taklit edilemez hale gelir.

Yalnızca outbound için kullandığınız ve tek gönderim kaynağı olan ikincil domainlerde bu süreç çok daha kısa olabilir; kaynak listesi zaten belli olduğu için birkaç günlük temiz raporun ardından `quarantine` seviyesine geçmek makuldür. Ana domainde ise acele etmeyin: unutulmuş bir faturalama sistemi `reject` politikası yüzünden müşterilere fatura gönderemez hale gelebilir.

## Birden fazla gönderim domaini nasıl yönetilir?

Ölçekli outbound yapan ekipler, hacmi birden fazla domain ve posta kutusuna yayar. Basit bir örnek: Haftada 2.000 yeni kişiye ulaşmak isteyen bir ekip, posta kutusu başına günlük 30-40 soğuk e-posta gibi temkinli bir sınır benimserse, takip e-postalarıyla birlikte toplam hacmi taşımak için örneğin 4 domain ve her domainde 3 posta kutusu kullanabilir. Bu hesabın detaylarına [outbound hedef liste büyüklüğünü nasıl hesaplayacağınızı anlattığımız yazıda](/blog/outbound-hedef-liste-buyuklugu-hesaplama) değinmiştik.

Bu yapıda kuralı basit tutun: **her gönderim domaini kendi SPF, DKIM ve DMARC kaydına sahip olmalıdır.** Kayıtlar domainler arasında miras kalmaz. Pratik bir kontrol listesi:

- Her domain için SPF, DKIM, DMARC ve MX kayıtlarının durumunu tek bir tabloda izleyin.
- İkincil domainleri ana web sitenize 301 yönlendirmesiyle bağlayın; alıcı domaini ziyaret ettiğinde boş bir sayfa görmesin.
- Her domainde MX kaydının olduğundan emin olun; yanıt alamayan bir domain hem güven sinyali kaybeder hem de gelen cevapları kaçırırsınız.
- Yeni domaini kurduktan sonra hemen tam hacimle göndermeyin. Kimlik doğrulaması yalnızca ilk adımdır; domaine itibar kazandırmak için [e-posta domain ısınma (warm-up) sürecini](/blog/outbound-e-posta-domain-isinma-warm-up-rehberi) mutlaka uygulayın.

Bu altyapıyı içeride kurmak yerine anahtar teslim bir outbound operasyonu tercih eden B2B SaaS şirketleri için grubumuzdaki [SAAS Corner'ın outbound satış ve lead generation hizmeti](https://saascorner.co) domain kurulumundan sekans yönetimine kadar süreci uçtan uca üstleniyor.

## Özel takip domaini kurmak gerekli mi?

Sekans araçları açılma ve tıklama takibi için e-postanıza takip pikseli ekler ve bağlantıları kendi domainleri üzerinden yönlendirir. Varsayılan ayarda bu takip domaini, aracı kullanan binlerce şirketle paylaşılır; aralarından biri spam yaparsa sizin e-postalarınız da etkilenebilir. Çözüm, `link.ornekyazilim.co` gibi bir alt alan oluşturup aracın verdiği hedefe **CNAME** ile yönlendirmektir. Böylece bağlantılarınız kendi domaininizin itibarını taşır.

Bir adım daha ileri giderek, ilk e-postada açılma takibini tamamen kapatmayı ve bağlantı kullanmamayı da değerlendirebilirsiniz. Düz metin, bağlantısız bir ilk temas e-postası filtrelere daha az takılır. Dizinin sonraki adımlarında bağlantı eklemek daha güvenlidir; dizi kurgusunu [outbound e-posta dizisinin kaç adım olması gerektiğini ele aldığımız rehberde](/blog/outbound-eposta-dizisi-kac-adim-olmali) bulabilirsiniz.

## En sık yapılan hatalar nelerdir?

Sahada en çok karşılaştığımız hatalar şunlar:

1. **İki ayrı SPF kaydı.** Yeni bir araç eklenirken eskisinin yanına ikinci kayıt açılır ve SPF tamamen geçersizleşir.
2. **DKIM'i DNS'e ekleyip sağlayıcıda etkinleştirmemek.** Özellikle Google Workspace'te "Kimlik doğrulamayı başlat" adımı sık atlanır.
3. **SPF'te 10 sorgu sınırını aşmak.** Ana domaine yıllar içinde eklenen araçlar sınırı farkında olmadan aşar.
4. **DMARC'ı doğrudan `p=reject` ile başlatmak.** Envanterde unutulan bir kaynak varsa meşru e-postalar kaybolur.
5. **DMARC'ı yayınlayıp raporlara hiç bakmamak.** `p=none` sonsuza kadar kalır ve koruma sağlamaz.
6. **Hizalamayı göz ardı etmek.** Sekans aracı kendi domainiyle imzalıyorsa DKIM "pass" görünür ama DMARC hizalaması başarısız olur. "Orijinali göster" ekranında DMARC satırını mutlaka kontrol edin.
7. **Yanlış host alanı.** DMARC kaydını `_dmarc` yerine kök domaine eklemek ya da panelin otomatik eklediği domain adını tekrar yazmak (`_dmarc.ornekyazilim.co.ornekyazilim.co`).

Kimlik doğrulama tamamlandığında bile teslim edilebilirlik; liste kalitesi, hacim ve içerikle birlikte değerlendirilmelidir. Örneğin geçersiz adreslere giden e-postalar geri döner ve domain itibarını hızla düşürür. Bu yüzden e-posta adreslerini doğrulanmış bir veri kaynağından almak, altyapının ayrılmaz parçasıdır; [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi B2B veri platformları adres doğrulama durumunu da gösterdiği için riskli kayıtları gönderim öncesinde ayıklamanıza yardımcı olur.

## Kurulum ne kadar sürer ve maliyeti ne kadar?

SPF, DKIM ve DMARC protokollerinin kendisi ücretsizdir; herhangi bir lisans gerektirmez. Maliyet kalemleri şunlardır:

- **Domain:** İkincil domain başına yıllık kayıt ücreti.
- **Posta kutuları:** Google Workspace veya Microsoft 365'te kullanıcı başına aylık lisans.
- **DMARC rapor analizi:** Düşük hacimde ücretsiz planlar genellikle yeterlidir; çok sayıda domain için ücretli araçlar tercih edilebilir.
- **Zaman:** Tek bir domain için kayıtların eklenmesi deneyimli biri için 20-30 dakika sürer. DNS yayılımı birkaç dakikadan birkaç saate kadar değişebilir. DMARC politikasının `reject` seviyesine çıkarılması ise raporları izlemeye bağlı olarak birkaç hafta alır.

## Sık sorulan sorular

### SPF, DKIM ve DMARC'tan sadece birini kurmak yeterli olur mu?

Hayır. Günümüzde Gmail ve Outlook gibi büyük sağlayıcılar, özellikle yüksek hacimli göndericilerden üçünü birlikte bekliyor. Yalnızca SPF ya da yalnızca DKIM olan bir domainden gönderilen soğuk e-postalar spam klasörüne düşme riski taşır; üçünü birlikte kurmak standart kabul edilmelidir.

### Outbound için ana domainimi mi kullanmalıyım, yoksa yeni domain mi almalıyım?

Ana domaini outbound için kullanmanızı önermiyoruz. Soğuk e-postalar spam şikâyeti riski taşır ve ana domainin itibarı zarar görürse müşteri, fatura ve destek yazışmalarınız da etkilenir. Ana markanıza benzeyen ikincil domainler alıp her birinde SPF, DKIM ve DMARC'ı ayrı ayrı kurmak daha güvenli bir yaklaşımdır.

### DNS kayıtlarını ekledikten sonra ne kadar beklemeliyim?

Çoğu DNS sağlayıcısında kayıtlar birkaç dakika ile birkaç saat içinde yayılır; nadiren 24-48 saate kadar uzayabilir. Kayıtların yayıldığını doğruladıktan sonra test e-postası gönderin, ardından yeni domainlerde gönderime başlamadan önce ısınma sürecine geçin.

### DMARC'ı p=none olarak bırakırsam sorun olur mu?

`p=none`, büyük sağlayıcıların asgari gereksinimini karşılar ve raporlama sağlar; ancak domaininizi taklit girişimlerine karşı korumaz. Raporlarda tüm meşru kaynakların doğrulandığını gördükten sonra önce `quarantine`, ardından `reject` politikasına geçmeniz önerilir.

## Sonuç

SPF, DKIM ve DMARC, outbound başarısının görünmeyen temelidir. En iyi yazılmış soğuk e-posta bile kimlik doğrulaması eksik bir domainden gönderildiğinde alıcının gelen kutusuna ulaşmaz. Özetle izlenecek yol şu: gönderim kaynaklarınızı listeleyin, tek ve sade bir SPF kaydı yazın, DKIM'i sağlayıcınızda üretip etkinleştirin, DMARC'ı `p=none` ile başlatıp raporlara göre sıkılaştırın, her adımı gerçek test e-postalarıyla doğrulayın. Birden fazla gönderim domaini kullanıyorsanız bu süreci her domain için tekrarlayın ve kimlik doğrulamanın ardından ısınma sürecini atlamayın.

Altyapıyı doğru kurduktan sonra asıl fark yaratan, üzerine inşa ettiğiniz otomasyonlar, veri kalitesi ve dizi kurgusudur. Gönderim domainlerinizin kurulumunu, teslim edilebilirlik kontrollerini ve yapay zeka destekli outbound iş akışlarınızı birlikte planlamak isterseniz [bizimle bir görüşme planlayın](/iletisim); ekibinizin mevcut altyapısını birlikte inceleyelim.
