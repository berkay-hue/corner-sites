---
title: "Zoho CRM ile n8n Entegrasyonu: Adım Adım Kurulum"
description: "Zoho CRM'i n8n ile bağlamak için OAuth kurulumu, kayıt tetikleyicileri ve sık karşılaşılan hataların çözümlerini KOBİ'ler için adım adım anlatıyoruz."
date: "2026-12-29"
category: "Otomasyon"
image: "https://images.pexels.com/photos/8101917/pexels-photo-8101917.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Zoho CRM ile n8n Entegrasyonu: Adım Adım Kurulum"
alt: "zoho-crm-n8n-integration"
---

Zoho CRM ile n8n entegrasyonu üç adımda kurulur. Önce Zoho API Console'da bir OAuth istemcisi oluşturursunuz. Ardından bu istemcinin bilgileriyle n8n'de Zoho kimlik bilgisini tanımlarsınız. Son olarak n8n'in hazır Zoho CRM node'u veya HTTP Request node'u ile lead, kişi, firma ve fırsat kayıtlarını otomatik olarak okuyup yazan iş akışları kurarsınız. n8n'de hazır bir "Zoho CRM Trigger" bulunmadığından, Zoho'daki olayları n8n'e taşımak için Zoho Workflow Rules içindeki webhook aksiyonunu n8n'in Webhook node'una bağlamanız gerekir.

Bu rehber, kurulumu sıfırdan yapacak bir KOBİ satış operasyonu ekibi veya bir RevOps sorumlusu için yazıldı. Her adımda hangi ekranda neye tıklayacağınızı, nerede hata yapılabileceğini ve ilk iş akışınızın nasıl görünmesi gerektiğini somut örneklerle anlatıyoruz. Amacımız, birkaç saat içinde çalışan ve canlıya alınabilecek bir Zoho–n8n bağlantısına ulaşmanız.

## Zoho CRM ile n8n entegrasyonu ne işe yarar?

Zoho CRM'in kendi içinde Workflow Rules, Blueprint ve Zoho Flow gibi otomasyon araçları var. Bunlar CRM'in içinde kalan işlerde oldukça yeterli. Sorun, satış sürecinin CRM'in dışına taştığı anda başlar. Web formları, e-posta kutuları, muhasebe yazılımı, Slack veya Teams kanalları, lead zenginleştirme servisleri ve yapay zeka modelleri devreye girdiğinde, bunların hepsini tek bir yerden yöneten bir orkestrasyon katmanına ihtiyaç duyarsınız. n8n bu katmanı sağlar.

Tipik kullanım alanları şunlardır:

- **Lead toplama:** Web sitesi formu, Typeform veya etkinlik kayıt sayfasından gelen başvuruları Zoho CRM'e Lead olarak yazmak.
- **Veri kalitesi:** Yeni kayıtları CRM'e yazmadan önce e-posta doğrulamak, şirket bilgisini kontrol etmek ve mükerrer kaydı engellemek.
- **Ekip bildirimi:** Yüksek skorlu bir lead geldiğinde ilgili satış temsilcisine anında Slack veya Teams mesajı göndermek.
- **Satış sonrası süreç:** Bir fırsat "Closed Won" aşamasına geçtiğinde muhasebe sistemine cari ve fatura taslağı açmak.
- **Yapay zeka katmanı:** Gelen talebin metnini bir LLM ile sınıflandırıp Zoho'daki "Lead Source" veya "Industry" alanlarını otomatik doldurmak.

Aracı henüz seçmediyseniz, [n8n, Make ve Zapier'in KOBİ'ler açısından karşılaştırması](/blog/n8n-mi-make-mi-zapier-mi-kobi-karsilastirma) karar vermenize yardımcı olur. n8n'in en büyük avantajı, iş akışı başına değil çalıştırma başına (self-hosted'da ise sunucu başına) maliyet çıkarmasıdır. Dallanmalı ve çok adımlı senaryolarda bu fark belirgin hale gelir.

## Başlamadan önce neye ihtiyacınız var?

Kuruluma başlamadan önce şu listeyi tamamlayın. Bunlardan biri eksik kaldığında kurulum genellikle yarıda kalır.

1. **Zoho CRM hesabı ve yönetici yetkisi:** API istemcisi oluşturmak için hesabınızın en azından API erişimi olan bir rolde olması gerekir. Free sürümde API ve webhook özellikleri kısıtlıdır. Hangi planın bu ihtiyaçları karşıladığını [Zoho CRM fiyatları ve KOBİ'ler için plan seçimi](/blog/zoho-crm-fiyatlari-kobi-hangi-plan) yazısında ayrıntılı anlattık.
2. **Çalışan bir n8n örneği:** n8n Cloud veya kendi sunucunuzda (Docker ile) çalışan bir kurulum olabilir. Kişisel veri işleyeceğiniz için bu tercih KVKK açısından da önemlidir. [n8n Cloud ile self-hosted kurulumun KVKK ve maliyet açısından farkları](/blog/n8n-cloud-mu-self-hosted-mi-kvkk-maliyet) yazısı bu kararı netleştirir.
3. **Genel erişime açık bir n8n URL'si:** Zoho'nun OAuth geri dönüşü ve webhook'ları için n8n'in internetten erişilebilir, HTTPS'li bir adresi olmalıdır (ör. `https://n8n.sirketiniz.com`). Self-hosted kurulumda `WEBHOOK_URL` ortam değişkenini bu adrese ayarlamayı unutmayın.
4. **Zoho veri merkezinizi bilin:** Zoho hesapları farklı bölgelerde barındırılır: `.com` (ABD), `.eu` (Avrupa), `.in`, `.com.au` gibi. Türkiye'deki hesapların önemli bir kısmı `.eu` veya `.com` üzerindedir. CRM'e giriş yaptığınız adres çubuğuna bakarak hangisi olduğunu anlayabilirsiniz (ör. `crm.zoho.eu`). Bu bilgi kurulumda kritik rol oynar.
5. **Alan haritası:** Hangi kaynaktan gelen hangi verinin Zoho'daki hangi alana yazılacağını içeren basit bir tablo hazırlayın. Özel alanların (custom field) API adlarını da bu tabloya ekleyin.

## Adım 1: Zoho API Console'da OAuth istemcisi nasıl oluşturulur?

Zoho, üçüncü taraf uygulamalara OAuth 2.0 ile erişim verir. İlk iş, n8n'i bir "istemci" olarak tanıtmaktır.

1. Veri merkezinize uygun API Console adresine gidin (ör. `api-console.zoho.eu` veya `api-console.zoho.com`).
2. **"Add Client"** butonuna tıklayın ve istemci türü olarak **"Server-based Applications"** seçin.
3. Alanları şöyle doldurun:
   - **Client Name:** "n8n Entegrasyonu" gibi anlaşılır bir ad.
   - **Homepage URL:** n8n adresiniz, ör. `https://n8n.sirketiniz.com`.
   - **Authorized Redirect URIs:** n8n'in OAuth geri dönüş adresi. Bu adresi bir sonraki adımda n8n'deki kimlik bilgisi ekranından kopyalayacaksınız. Genellikle `https://n8n.sirketiniz.com/rest/oauth2-credential/callback` biçimindedir.
4. **"Create"** dedikten sonra ekranda **Client ID** ve **Client Secret** değerleri görünür. Bunları güvenli bir yere not edin.

**Önemli ipucu:** Redirect URI'yi n8n'deki değerle karakteri karakterine aynı yazın. Sondaki bir eğik çizgi, `http` ile `https` farkı veya yanlış alt alan adı, "invalid redirect uri" hatasının en sık sebebidir.

## Adım 2: n8n'de Zoho kimlik bilgisi nasıl tanımlanır?

1. n8n'de sol menüden **Credentials** bölümüne gidin ve **"Add Credential"** deyin.
2. Arama kutusuna "Zoho" yazın ve **"Zoho OAuth2 API"** seçeneğini seçin.
3. Ekranın üst kısmındaki **OAuth Redirect URL** değerini kopyalayın ve Adım 1'deki "Authorized Redirect URIs" alanına yapıştırın.
4. **Authorization URL** ve **Access Token URL** alanlarında veri merkezinizi seçin. Avrupa hesabı için adresler `https://accounts.zoho.eu/oauth/v2/auth` ve `https://accounts.zoho.eu/oauth/v2/token` olur. Bölge uyuşmazlığı, kimlik doğrulamanın görünüşte başarılı olup API çağrılarının hata vermesine yol açar.
5. Client ID ve Client Secret değerlerini yapıştırın.
6. **"Connect my account"** butonuna tıklayın. Açılan Zoho penceresinde izinleri onaylayın.

Bağlantı başarılı olduğunda n8n, erişim token'ını süresi dolmadan önce refresh token ile kendisi yeniler. Sizin ayrıca bir şey yapmanız gerekmez.

**Kimin hesabıyla bağlanmalı?** Bağlantıyı kişisel bir satış temsilcisinin hesabıyla değil, bu iş için açılmış bir **entegrasyon kullanıcısı** ile yapın. Kişi şirketten ayrıldığında ya da şifresini değiştirdiğinde tüm otomasyonlar durmaz. Ayrıca CRM'deki "Created By" ve "Modified By" alanlarında otomasyonun yaptığı işlemler ayrıca izlenebilir hale gelir. Bu kullanıcı bir lisans harcar, ancak operasyonel güvenlik açısından bu maliyete değer.

## Adım 3: İlk iş akışı olarak web formundan Zoho'ya lead nasıl aktarılır?

Bağlantıyı test etmenin en iyi yolu, gerçek bir ihtiyacı çözen küçük bir akış kurmaktır. Örnek senaryomuz şöyle: web sitenizdeki demo talep formu doldurulduğunda kişi Zoho CRM'e Lead olarak eklensin ve satış kanalına bildirim düşsün.

### Akışın yapısı

1. **Webhook node'u (tetikleyici):** HTTP metodunu `POST` olarak ayarlayın. n8n size bir "Test URL" ve bir "Production URL" verir. Form aracınızın webhook ayarına önce test URL'sini girin.
2. **Set (Edit Fields) node'u:** Formdan gelen alanları Zoho'nun beklediği biçime dönüştürün. Örneğin formdaki `ad_soyad` alanını `First_Name` ve `Last_Name` olarak ikiye bölün, `sirket` alanını `Company` alanına eşleyin. Zoho'da Lead modülü için `Last_Name` zorunludur. Soyadı boş gelirse kayıt reddedilir, bu nedenle bir varsayılan değer belirleyin (ör. "-").
3. **Zoho CRM node'u:** Resource olarak **Lead**, Operation olarak **Create** seçin. Kimlik bilgisi olarak Adım 2'de oluşturduğunuzu seçin. Company ve Last Name alanlarını ifadelerle doldurun, örneğin `{{ $json.Company }}`. E-posta, telefon ve lead kaynağı gibi alanları "Additional Fields" bölümünden ekleyin.
4. **Slack veya Microsoft Teams node'u:** Zoho'nun döndürdüğü kayıt ID'si ile bir mesaj oluşturun: "Yeni demo talebi: {{Company}}, kayıt: https://crm.zoho.eu/crm/org.../tab/Leads/{{id}}". Temsilci bağlantıya tıklayarak doğrudan kayda ulaşır.

### Test etme

- n8n'de **"Listen for test event"** butonuna basın ve formu bir test verisiyle doldurun.
- Zoho'da kaydın oluştuğunu ve alanların doğru yerlere düştüğünü kontrol edin.
- Her şey doğruysa form aracındaki URL'yi **Production URL** ile değiştirin ve iş akışını **Active** konumuna alın. Test URL'si yalnızca dinleme modundayken çalışır. Canlıya alırken bu değişiklik sıkça unutulur.

### Mükerrer kayıt nasıl önlenir?

Basit "Create" işlemi, aynı kişi formu iki kez doldurduğunda iki ayrı lead oluşturur. Bunu önlemek için iki yol vardır:

- Zoho CRM node'undan önce bir **"Search" / "Get Many"** adımıyla e-posta adresine göre arama yapın, ardından bir **IF** node'u ile kayıt varsa güncelleyin, yoksa oluşturun.
- Daha temiz yöntem olarak Zoho API'nin **upsert** uç noktasını HTTP Request node'u ile çağırın ve `duplicate_check_fields` parametresine `Email` verin. Böylece tek çağrıda hem kontrol hem yazma işlemi yapılır.

Mevcut kirli veriyi temizlemek ayrı bir projedir. Bu konuda [CRM'deki mükerrer kayıtları n8n ile tespit edip birleştirme](/blog/crm-mukerrer-kayit-n8n-rehberi) rehberini izleyebilirsiniz.

## Adım 4: Zoho'daki bir değişiklik n8n'i nasıl tetikler?

Buraya kadar veri n8n'den Zoho'ya akıyordu. Ters yönde, yani "Zoho'da bir şey olunca n8n çalışsın" senaryosunda Zoho'nun kendi otomasyon motorunu kullanırsınız.

### Webhook ile anlık tetikleme

1. n8n'de yeni bir iş akışı açın ve bir **Webhook** node'u ekleyin (POST). Production URL'yi kopyalayın.
2. Zoho CRM'de **Setup → Automation → Actions → Webhooks** yolunu izleyerek yeni bir webhook oluşturun.
   - **URL:** n8n'in Production URL'si.
   - **Method:** POST.
   - **Module:** Örneğin Deals.
   - **Body / Parameters:** Göndermek istediğiniz alanları seçin: Deal ID, Deal Name, Amount, Stage, Account Name, Owner e-postası. Kayıt ID'sini mutlaka gönderin. n8n tarafında gerekirse kaydın tamamını ID ile tekrar çekersiniz.
3. **Setup → Automation → Workflow Rules** altında yeni bir kural oluşturun:
   - Modül: Deals.
   - Tetikleyici: "On a record action → Edit", alan koşulu: Stage "Closed Won" olduğunda.
   - Instant Action: Az önce oluşturduğunuz webhook.
4. Zoho'da bir test fırsatını "Closed Won" aşamasına taşıyın ve n8n'deki çalıştırma geçmişinde (Executions) verinin geldiğini doğrulayın.

Bu yapı, satış sonrası süreçleri otomatikleştirmenin temelidir. Örneğin kazanılan fırsat üzerinden muhasebe yazılımında cari ve fatura taslağı açmak için [kazanılan fırsatın faturaya dönüştürülmesini anlatan n8n rehberindeki](/blog/kazanilan-firsat-faturaya-n8n-otomasyon) akışı doğrudan bu webhook'a bağlayabilirsiniz.

### Webhook güvenliği

n8n webhook URL'si tahmin edilmesi zor olsa da gizli değildir. Zoho webhook'una özel bir parametre (ör. `token=uzun-rastgele-deger`) ekleyin ve n8n'de ilk adımda bir **IF** node'u ile bu değeri kontrol edin. Değer eşleşmezse akışı durdurun. n8n'in Webhook node'undaki "Header Auth" seçeneği de aynı amaçla kullanılabilir.

### Zamanlanmış sorgulama (polling)

Anlık olması gerekmeyen işler için webhook yerine **Schedule Trigger** kullanabilirsiniz. Örneğin her sabah 08.30'da "son 24 saatte güncellenmiş ve 14 gündür aktivite görmemiş fırsatları" çekip temsilcilere özet gönderebilirsiniz. Bu yöntem Zoho tarafında kural kurmayı gerektirmez, ancak API kotasını daha hızlı tüketir. Bu yüzden sorgu sıklığını gerçekten gerektiği kadar tutun.

## Hazır Zoho node'u yetmezse ne yapmalı?

n8n'in Zoho CRM node'u Lead, Contact, Account, Deal, Product, Quote, Invoice, Sales Order, Purchase Order ve Vendor gibi standart modüllerde temel işlemleri (oluşturma, güncelleme, silme, getirme, listeleme, upsert) destekler. Bazı ihtiyaçlar ise bu kapsamın dışında kalır:

- Özel (custom) modüllere yazma.
- **COQL** ile SQL benzeri karmaşık sorgular. Örneğin "Stage = 'Teklif' ve Amount > 100000 ve Closing_Date bu ay" gibi.
- Notes, Tasks, Calls gibi ilişkili kayıtlarla çalışma veya kayıtlar arası ilişki kurma.
- Dosya ekleme ve toplu (bulk) API işlemleri.

Bu durumlarda **HTTP Request** node'unu kullanın. Authentication alanında **"Predefined Credential Type"** seçip mevcut Zoho OAuth2 kimlik bilgisini işaretlerseniz token yönetimiyle uğraşmazsınız. İstek adresi veri merkezinize göre değişir. Örneğin Avrupa hesabında COQL sorguları için `https://www.zohoapis.eu/crm/v{sürüm}/coql` adresine, gövdesinde `select_query` bulunan bir POST isteği gönderilir. Hangi API sürümünün güncel olduğunu Zoho'nun geliştirici dokümantasyonundan kontrol edin ve tüm akışlarda aynı sürümü kullanın.

**Alan API adlarına dikkat edin:** Zoho arayüzünde "Sektör" olarak gördüğünüz alanın API adı `Industry`, sizin eklediğiniz "Müşteri Segmenti" alanınınki ise örneğin `Musteri_Segmenti` olabilir. API adlarını **Setup → Developer Hub → APIs and SDKs → API Names** ekranından alın. Yanlış alan adı gönderildiğinde Zoho çoğu zaman hata vermez, alanı sessizce boş bırakır. Bu da en zor fark edilen hatalardan biridir.

## Hata yönetimi ve izleme nasıl kurulur?

Çalışan bir akış ile güvenilir bir akış arasındaki fark, hata yönetimindedir.

1. **Error Workflow tanımlayın:** n8n'de ayrı bir iş akışı oluşturun ve **Error Trigger** ile başlatın. Hata aldığında iş akışı adını, hata mesajını ve çalıştırma bağlantısını bir Slack kanalına veya e-postaya göndersin. Ardından her Zoho akışının **Settings → Error Workflow** alanında bu akışı seçin.
2. **Retry ayarı:** Zoho CRM ve HTTP Request node'larında "Retry On Fail" seçeneğini açın. Örneğin 3 deneme ve 5 saniye bekleme süresi tanımlayın. Geçici ağ hataları ve anlık kota aşımları çoğunlukla bu şekilde kendiliğinden çözülür.
3. **API kotalarını izleyin:** Zoho CRM, API kullanımını kredi sistemiyle sınırlar. Günlük kredi miktarı plana ve lisans sayısına göre değişir. Güncel kullanımı **Setup → Developer Hub → APIs and SDKs → Dashboard** ekranından görebilirsiniz. Döngü içinde kayıt kayıt güncelleme yapmak yerine toplu güncelleme uç noktasını kullanmak (tek çağrıda 100 kayda kadar) krediyi ciddi biçimde korur.
4. **Kimlik bilgisini koruyun:** Zoho'nun bir kullanıcı ve istemci için verebildiği refresh token sayısı sınırlıdır. Kimlik bilgisini tekrar tekrar silip baştan bağlamak yerine mevcut olanı güncelleyin.
5. **Loglayın:** Kritik akışlarda, örneğin fatura üreten akışlarda, her çalıştırmayı bir Google Sheets tablosuna veya veritabanına satır olarak yazın. Bir müşteri "faturam gelmedi" dediğinde dakikalar içinde iz sürebilirsiniz.

## Hangi senaryolarla başlamalısınız?

Her şeyi aynı anda otomatikleştirmeye çalışmak, entegrasyon projelerinin yarıda kalmasının en yaygın nedenidir. Önerdiğimiz sıralama şöyle:

1. **Lead girişi (1. hafta):** Formlar ve etkinlik kayıtları Zoho'ya düşsün, bildirim gitsin. Etkisi hemen görülür, riski düşüktür.
2. **E-posta yakalama (2. hafta):** Satış kutusuna gelen yanıtların ilgili kişi kaydına not olarak eklenmesi. Bu akış için [gelen e-postaları n8n ile CRM'e otomatik kaydetme](/blog/n8n-ile-gelen-eposta-crm-otomatik-kayit) rehberindeki yapıyı Zoho node'u ile uyarlayabilirsiniz.
3. **Veri zenginleştirme ve doğrulama (3. hafta):** Yeni lead'lerin şirket bilgisinin ve e-posta geçerliliğinin kontrol edilmesi.
4. **Satış sonrası (4. hafta):** Closed Won olan fırsatlarda muhasebe ve onboarding süreçlerinin tetiklenmesi.
5. **Raporlama ve hatırlatmalar:** Haftalık pipeline özeti, aktivitesiz fırsat uyarıları, sözleşme yenileme hatırlatmaları.

Outbound tarafında çalışan ekipler, prospecting araçlarından çekilen lead listelerini de bu yapıya bağlar. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) üzerinden filtrelenen kişileri CSV veya API ile n8n'e alıp e-posta doğrulamasından geçirebilir, ardından Zoho'ya "Lead Source: Outbound" etiketiyle yazabilirsiniz. Böylece hangi kanalın gerçekten fırsat ürettiği raporlarda net görünür. Hedef listeleri oluşturma ve outbound süreci kurma kısmında desteğe ihtiyacınız varsa, [B2B SaaS şirketlerine outbound satış ve lead generation hizmeti veren SAAS Corner](https://saascorner.co) bu işin uçtan uca yürütülmesini üstlenebilir.

## Maliyeti ne kadar?

Toplam maliyet üç kalemden oluşur:

- **Zoho CRM lisansı:** API ve webhook gibi otomasyon özelliklerini rahat kullanmak için genellikle ücretli planlardan biri gerekir. Entegrasyon kullanıcısı için ek bir lisans da hesaba katılmalıdır.
- **n8n:** Self-hosted Community Edition lisans ücreti gerektirmez. Maliyetiniz sunucu (orta ölçekli bir KOBİ için genellikle küçük bir VPS yeterlidir), yedekleme ve bakım emeğidir. n8n Cloud ise aylık çalıştırma sayısına göre fiyatlanan, bakım yükü olmayan bir seçenektir.
- **Kurulum emeği:** Yukarıdaki ilk iki senaryo, deneyimli bir kişi için birkaç saatlik iştir. Muhasebe entegrasyonu, yapay zeka sınıflandırması ve hata yönetimi içeren kapsamlı bir yapı ise birkaç haftalık bir proje olarak planlanmalıdır.

Karşılaştırma yaparken asıl ölçüt, otomasyonun ekibe kazandırdığı zamandır. Örneğin her gün 20 lead'i elle CRM'e giren ve her biri için 3 dakika harcayan bir ekip, ayda yaklaşık 20 saatlik bir manuel işten kurtulur. Buna gözden kaçan lead'lerin ve geciken dönüşlerin maliyeti dahil değildir.

## Sık yapılan hatalar nelerdir?

- **Yanlış veri merkezi:** `.com` adresleriyle `.eu` hesabına bağlanmaya çalışmak. Belirtisi genellikle "invalid_client" veya "INVALID_TOKEN" hatalarıdır.
- **Test URL'siyle canlıya çıkmak:** Webhook yalnızca n8n editörü açıkken çalışır, gece gelen kayıtlar kaybolur.
- **Zorunlu alanları unutmak:** Lead için `Last_Name`, Deal için `Deal_Name` ve `Stage` gibi alanlar boş gönderildiğinde kayıt oluşmaz.
- **Sonsuz döngü:** n8n bir Deal'i güncellediğinde Zoho'daki "on edit" kuralı yeniden tetiklenir, o da n8n'i tekrar çalıştırır. Kural koşullarını dar tutun veya n8n'in yazdığı bir "Otomasyon_Isledi" alanını kontrol edin.
- **Picklist değer uyuşmazlığı:** Zoho'daki açılır listede "Web Sitesi" yazıyorsa API'ye "website" göndermek, değerin reddedilmesine veya listeye yanlış seçenek eklenmesine yol açar.
- **Kişisel hesapla bağlantı:** Temsilci ayrıldığında tüm entegrasyon durur.

## Sık sorulan sorular

### n8n'de Zoho CRM için hazır bir tetikleyici var mı?

Hayır, n8n'de Zoho CRM'e özel hazır bir trigger node'u yoktur. Zoho'daki olaylara anlık tepki vermek için Zoho Workflow Rules içinde bir webhook aksiyonu tanımlayıp bunu n8n'in Webhook node'una yönlendirirsiniz. Anlık olması gerekmeyen işler için Schedule Trigger ile belirli aralıklarla Zoho'yu sorgulayabilirsiniz.

### Zoho CRM'in ücretsiz planıyla n8n entegrasyonu yapılabilir mi?

Ücretsiz planda API ve otomasyon özellikleri kısıtlı olduğundan, kalıcı ve güvenilir bir entegrasyon için genellikle ücretli bir plan gerekir. Özellikle Workflow Rules içindeki webhook aksiyonu ve yüksek API kredisi ihtiyacı plan seçimini doğrudan etkiler. Kurulumdan önce kullanacağınız özelliklerin planınızda bulunduğunu doğrulayın.

### Özel alanlara ve özel modüllere n8n ile veri yazabilir miyim?

Evet. Standart modüllerdeki özel alanlar, Zoho CRM node'unda alanın API adı kullanılarak doldurulabilir. Özel modüller veya node'un desteklemediği işlemler içinse HTTP Request node'unu, mevcut Zoho OAuth2 kimlik bilgisiyle birlikte kullanarak Zoho REST API'sini doğrudan çağırırsınız.

### Entegrasyon KVKK açısından nelere dikkat etmeli?

Kişisel veriler n8n üzerinden geçtiği için n8n'in nerede barındırıldığı, çalıştırma kayıtlarının ne kadar süre saklandığı ve kimlerin erişebildiği belgelenmelidir. Self-hosted kurulum verinin konumu üzerinde daha fazla kontrol sağlar. Her iki durumda da çalıştırma geçmişinin saklama süresini kısaltmak ve gereksiz alanları akışa hiç almamak iyi bir uygulamadır.

## Sonuç

Zoho CRM ile n8n entegrasyonu, doğru sırayla yapıldığında karmaşık bir yazılım projesi değildir. Doğru veri merkezinde bir OAuth istemcisi oluşturur, n8n'de kimlik bilgisini bir entegrasyon kullanıcısıyla bağlar, n8n'den Zoho'ya akışlar için Zoho CRM node'unu, Zoho'dan n8n'e akışlar için ise Workflow Rules ve webhook ikilisini kullanırsınız. Hazır node'un yetmediği yerde HTTP Request devreye girer. Hata yönetimi ve API kotası takibi de yapıyı uzun vadede ayakta tutar.

En iyi başlangıç noktası, ekibin her gün elle yaptığı tek bir işi seçip onu uçtan uca otomatikleştirmektir. Zoho CRM'inizi n8n ile satış, muhasebe ve pazarlama süreçlerinize bağlamak, hangi akışların size en hızlı geri dönüşü sağlayacağını birlikte belirlemek isterseniz [Corner Group iletişim sayfasından](/iletisim) bize ulaşın. Mevcut yapınızı inceleyip size özel bir otomasyon yol haritası çıkaralım.
