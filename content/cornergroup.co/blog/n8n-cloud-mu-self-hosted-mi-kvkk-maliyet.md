---
title: "n8n Cloud mu Self-Hosted mi? KVKK ve Maliyet Rehberi"
description: "KOBİ'ler n8n'i bulutta mı yoksa kendi sunucusunda mı çalıştırmalı? Veri yerelliği, KVKK riski, aylık maliyet ve kurulum adımlarını karşılaştırıyoruz."
date: "2026-12-12"
category: "Otomasyon"
image: "https://images.pexels.com/photos/8171217/pexels-photo-8171217.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "n8n Cloud mu Self-Hosted mi? KVKK ve Maliyet Rehberi"
alt: "n8n-cloud-vs-self-hosted-kvkk-cost"
---

Kişisel veriyi Türkiye'de tutmanız gerekiyorsa ve teknik ekibiniz varsa **self-hosted n8n** daha fazla kontrol sağlar. Altyapıyla uğraşmadan hızlı başlamak istiyorsanız **n8n Cloud** genellikle daha düşük toplam maliyetle çalışır. Hangisinin daha uygun olduğunu sunucunun nerede olduğu değil, iş akışlarınızın kişisel veriyi nereye taşıdığı, kimin eriştiği ve ne kadar süre sakladığı belirler. KVKK açısından self-hosted otomatik olarak "güvenli", Cloud da otomatik olarak "riskli" değildir. Her iki seçenekte de veri akışını haritalamadan verilen karar eksik kalır.

Bu rehberde iki seçeneği KVKK uyumu, gerçek maliyet (gizli kalemler dahil), teknik gereksinim ve ölçeklenme açısından karşılaştırıyoruz. Amaç, satış, pazarlama ve CRM süreçlerini n8n ile otomatikleştiren bir B2B şirketinin üç ay sonra pişman olmayacağı bir karar vermesi. Not: Bu yazı genel bilgilendirme amaçlıdır ve hukuki görüş yerine geçmez. Kritik veri işleme kararlarında KVKK konusunda uzman bir hukukçuya danışın.

## n8n Cloud ile self-hosted arasındaki temel fark nedir?

İki seçenekte de aynı iş akışı motorunu kullanırsınız. Node'lar, tetikleyiciler, ifadeler ve arayüz büyük ölçüde aynıdır. Fark, motorun **kimin altyapısında, kimin sorumluluğunda** çalıştığıdır.

**n8n Cloud**, n8n'in kendi yönettiği barındırılan hizmettir. Sunucu, güncelleme, yedekleme, SSL ve ölçekleme n8n'in sorumluluğundadır. Siz yalnızca iş akışlarınızı kurarsınız. Fiyatlandırma, aylık iş akışı çalıştırma (execution) sayısına ve aktif iş akışı limitlerine göre paketlenir. n8n, bir iş akışının kaç adımdan oluştuğuna değil, kaç kez çalıştığına bakar. 30 node'luk bir akış da tek çalıştırma sayılır.

**Self-hosted n8n** ise yazılımı kendi sunucunuzda (yerel veri merkezi, Türkiye'deki bir bulut sağlayıcı ya da yurt dışındaki bir VPS) çalıştırmanızdır. Topluluk sürümü (Community Edition) lisans ücreti gerektirmez. Kurumsal özellikler (SSO, gelişmiş yetkilendirme, ortam yönetimi, Git tabanlı sürüm kontrolü gibi) ise ücretli self-hosted lisanslarla gelir. Burada sunucu, veritabanı, yedek, güvenlik yaması ve kesinti yönetimi tamamen sizdedir.

Kısaca:

- **Cloud:** Daha az kontrol, daha az iş yükü, öngörülebilir abonelik.
- **Self-hosted:** Tam kontrol, verinin yerini seçme özgürlüğü, ama operasyonel sorumluluk ve gizli maliyetler.

## KVKK açısından hangisi daha uygun?

Bu sorunun cevabı, çoğu şirketin sandığından daha nüanslıdır. Önce KVKK'nın bu karar için önemli üç başlığına bakalım.

### Yurt dışına veri aktarımı

n8n Cloud, Avrupa Birliği'ndeki veri merkezlerinde barındırılır. Bu, iş akışlarınızın işlediği kişisel verinin Türkiye dışına çıktığı anlamına gelir ve KVKK kapsamında **yurt dışına aktarım** sayılır.

2024 yılında yürürlüğe giren değişikliklerle KVKK'nın 9. maddesi yeniden düzenlendi. Artık yurt dışına aktarım için temel olarak şu yollar öngörülüyor:

1. **Yeterlilik kararı:** Kurul'un ilgili ülke için verdiği karar. Güncel durumu Kurum'un duyurularından kontrol etmeniz gerekir.
2. **Uygun güvenceler:** En pratik olanı, Kurul'un yayımladığı **standart sözleşmelerdir**. Standart sözleşmenin imzalanmasının ardından belirli bir süre içinde (düzenlemede 5 iş günü olarak belirlenmiştir) Kurum'a bildirilmesi gerekir.
3. **Arızi aktarım halleri:** Açık rıza gibi istisnai durumlar. Bunlar düzenli ve tekrar eden iş süreçleri için uygun bir dayanak değildir.

Pratikte bunun anlamı şu: n8n Cloud'da müşteri adayı adı, e-posta adresi, telefon numarası gibi kişisel veriler işleniyorsa, bu aktarımın hukuki dayanağını kurmanız, sözleşme sürecini tamamlamanız ve kayıt altına almanız gerekir. Bu, Cloud'u kullanılamaz yapmaz. Ama "üye ol, hemen başla" kadar basit de değildir.

### Veri işleyen ilişkisi

Her iki modelde de siz **veri sorumlususunuz**. Cloud'da n8n, sizin adınıza veri işleyen konumundadır. Bu yüzden veri işleme sözleşmesinin (DPA) varlığı, güvenlik taahhütleri ve alt işleyenlerin listesi incelenmelidir.

Self-hosted'da ise altyapıyı sağlayan bulut ya da hosting firması veri işleyen olabilir. Türkiye'deki bir sağlayıcıyı seçmek yurt dışı aktarım sorununu bu katmanda çözer. Yine de sözleşme ve güvenlik yükümlülükleri ortadan kalkmaz.

### "Self-hosted kurdum, KVKK sorunum kalmadı" yanılgısı

Sahada en sık karşılaştığımız hata bu. n8n'i İstanbul'daki bir sunucuya kurmak, **iş akışlarınızın çağırdığı servislerin** nerede olduğunu değiştirmez. Tipik bir B2B iş akışını düşünün:

1. Web formundan gelen lead, n8n'e webhook ile düşüyor (Türkiye'deki sunucu).
2. n8n, lead'i zenginleştirmek için yurt dışındaki bir veri sağlayıcısının API'sine gönderiyor.
3. Bir LLM API'siyle lead'e özel ilk mesaj taslağı üretiliyor.
4. Kayıt HubSpot ya da Pipedrive'a yazılıyor.
5. Satış ekibine Slack bildirimi gidiyor.

Bu akışta n8n Türkiye'de olsa bile kişisel veri en az dört farklı yurt dışı servise gidiyor. KVKK açısından asıl soru "n8n nerede?" değil, **"veri hangi duraklardan geçiyor?"** sorusudur. Özellikle LLM entegrasyonlarında bu konu kritik hale geliyor. Detaylarını [yapay zeka araçlarına müşteri verisi girmenin KVKK riskleri](/blog/yapay-zeka-araclarina-musteri-verisi-kvkk-riski) yazımızda ayrıca ele aldık.

Doğru yaklaşım, kararı vermeden önce bir **veri akış haritası** çıkarmaktır. Her iş akışı için şu soruların cevabını bir tabloya yazın:

- Hangi kişisel veri kategorileri işleniyor? (ad, e-posta, telefon, unvan, IP vb.)
- Veri hangi servislere gönderiliyor ve bu servisler hangi ülkede?
- Her aktarımın hukuki dayanağı ne?
- Veri n8n içinde ne kadar süre tutuluyor?
- Kimler bu veriye erişebiliyor?

### Saklama süresi: gözden kaçan risk

n8n, varsayılan olarak çalıştırma geçmişini (execution data) saklar. Bu geçmişte her node'un giriş ve çıkış verisi bulunur. Yani bir lead'in e-postası, telefonu, hatta LLM'e gönderilen notlar n8n veritabanında aylarca kalabilir.

- **Self-hosted'da** bunu ortam değişkenleriyle yönetebilirsiniz. `EXECUTIONS_DATA_PRUNE` ile otomatik temizliği açabilir, `EXECUTIONS_DATA_MAX_AGE` ile saklama süresini saat cinsinden belirleyebilirsiniz. Ayrıca başarılı çalıştırmaların verisini hiç kaydetmemeyi seçebilirsiniz.
- **Cloud'da** saklama süresi paketinize göre sınırlıdır. İş akışı ayarlarından hangi çalıştırmaların kaydedileceğini yine de kontrol edebilirsiniz.

KVKK'nın "ilgili mevzuatta öngörülen veya işlendikleri amaç için gerekli olan süre kadar muhafaza etme" ilkesi düşünüldüğünde, hata ayıklama için 7-14 günlük bir saklama süresi çoğu B2B iş akışı için makul bir başlangıçtır. Bu süreyi kişisel veri saklama ve imha politikanıza yazmayı unutmayın.

## Maliyeti ne kadar?

Fiyat karşılaştırmalarının çoğu yanıltıcıdır, çünkü yalnızca abonelik ücretini ya da sunucu faturasını karşılaştırır. Doğru karşılaştırma **toplam sahip olma maliyeti** üzerinden yapılmalıdır. n8n'in Cloud fiyatları ve paket limitleri zaman zaman güncellendiği için kesin rakamları resmi fiyatlandırma sayfasından kontrol edin. Aşağıda maliyet kalemlerinin mantığını ve örnek bir hesaplama yöntemini veriyoruz.

### n8n Cloud maliyet kalemleri

- **Aylık/yıllık abonelik:** Çalıştırma sayısı ve özellik setine göre kademeli paketler. Yıllık ödemede genellikle indirim uygulanır.
- **Paket yükseltme maliyeti:** Çalıştırma limitini aştığınızda bir üst pakete geçmeniz gerekir. Asıl maliyet sıçraması burada yaşanır.
- **Hukuki uyum maliyeti:** Yurt dışı aktarım için standart sözleşme süreci, bildirim ve aydınlatma metni güncellemeleri. Tek seferlik iş yükü olsa da göz ardı edilmemeli.

### Self-hosted maliyet kalemleri

- **Sunucu:** Küçük-orta ölçekli bir kurulum için 2-4 vCPU ve 4-8 GB RAM'li bir sunucu çoğu zaman yeterlidir. Aylık maliyet sağlayıcıya göre değişir ve genellikle düşük bir kalemdir.
- **Veritabanı:** Üretim ortamında SQLite yerine PostgreSQL önerilir. Yönetilen veritabanı hizmeti kullanırsanız ayrı bir kalem oluşur.
- **Yedekleme ve depolama:** Veritabanı yedekleri ve şifreli anahtar dosyasının güvenli saklanması.
- **İnsan kaynağı:** Asıl maliyet budur. Güncellemeler, güvenlik yamaları, izleme, kesinti müdahalesi ve kapasite planlaması için düzenli zaman ayrılması gerekir.
- **Kurumsal lisans (opsiyonel):** SSO, rol tabanlı erişim, ortamlar arası taşıma gibi ihtiyaçlarınız varsa ücretli self-hosted lisans.

### Örnek hesaplama: 15 kişilik bir B2B satış ekibi

Varsayımlar: Ayda yaklaşık 20.000 çalıştırma, 25 aktif iş akışı (lead yönlendirme, CRM senkronizasyonu, teklif takibi, haftalık raporlar).

**Self-hosted senaryosu:**

- Sunucu + yönetilen PostgreSQL + yedek depolama: aylık sabit bir altyapı bedeli (çoğu durumda düşük)
- Bakım: Ayda ortalama **4-8 saat** DevOps/teknik ekip zamanı
- İlk kurulum: **15-25 saat** (sunucu sıkılaştırma, reverse proxy, SSL, veritabanı, yedekleme, izleme)

Burada kritik soru şu: Teknik ekibinizin bir saatinin şirkete maliyeti nedir? Diyelim ki saatlik maliyet 1.000 TL. Bu durumda yalnızca aylık bakım **4.000-8.000 TL**, ilk kurulum ise **15.000-25.000 TL** eder. Altyapı faturası küçük olsa da insan maliyeti eklenince self-hosted'ın "ücretsiz" olmadığı netleşir.

**Cloud senaryosu:**

- 20.000 çalıştırmayı karşılayan paketin aylık bedeli
- Bakım: Pratikte **sıfır saat**
- İlk kurulum: Hesap açmak dakikalar sürer. Hukuki süreç ise birkaç gün sürebilir.

**Kırılma noktası:** Çalıştırma hacminiz arttıkça Cloud'un maliyeti kademeli olarak yükselir. Self-hosted'ın maliyeti ise büyük ölçüde sabit kalır, çünkü aynı sunucu çok daha fazla çalıştırmayı kaldırabilir. Genel bir kural olarak, ayda yüz binler seviyesinde çalıştırmaya ulaşan ve zaten bir teknik ekibi olan şirketlerde self-hosted daha ekonomik hale gelir. Teknik ekibi olmayan şirketler için ise dış kaynaklı bakım maliyeti bu avantajı büyük ölçüde siler.

### Gizli maliyet: kesintinin bedeli

Bir lead yönlendirme iş akışı cuma akşamı çöktü ve pazartesiye kadar fark edilmedi diyelim. Hafta sonu gelen 40 demo talebi CRM'e hiç düşmedi. Bu lead'lerin bir kısmının rakibe gittiğini varsayarsak, tek bir kesintinin maliyeti aylarca ödenecek sunucu faturasını aşabilir. Self-hosted seçiyorsanız **izleme ve uyarı** sistemini kurulumun ayrılmaz parçası olarak planlayın.

## Self-hosted kurulum için neler gerekir?

Self-hosted'a karar verdiyseniz, "Docker ile çalıştırdım, oldu" seviyesinde kalmayın. Üretim ortamı için minimum kontrol listesi:

1. **PostgreSQL kullanın.** SQLite test için uygundur. Eşzamanlı yük ve yedekleme açısından üretimde risklidir.
2. **Şifreleme anahtarını güvenceye alın.** n8n, kayıtlı kimlik bilgilerini (API anahtarları, OAuth token'ları) `N8N_ENCRYPTION_KEY` ile şifreler. Bu anahtarı kaybederseniz tüm kimlik bilgilerini yeniden girmeniz gerekir. Sızarsa da tüm entegrasyonlarınız risk altına girer. Anahtarı bir parola yöneticisinde ya da gizli bilgi kasasında saklayın.
3. **Reverse proxy ve SSL kurun.** n8n'i doğrudan internete açmayın. Nginx, Caddy ya da Traefik arkasında, geçerli bir sertifikayla çalıştırın.
4. **Erişimi kısıtlayın.** Editör arayüzünü mümkünse VPN ya da IP kısıtlaması arkasına alın. Webhook uç noktalarını ise ayrı tutun.
5. **Otomatik yedekleme yapın.** Günlük veritabanı yedeği alın, yedekleri farklı bir lokasyonda tutun ve **en az ayda bir geri yükleme testi** yapın. Test edilmemiş yedek, yedek değildir.
6. **Çalıştırma verisini budayın.** Yukarıda bahsettiğimiz saklama süresi ayarlarını kurulumun ilk gününde yapın.
7. **İzleme kurun.** Sunucu kaynakları, n8n servis durumu ve başarısız çalıştırmalar için uyarı mekanizması oluşturun. n8n'in "Error Workflow" özelliğiyle hata veren her akış için ekibe otomatik bildirim gönderebilirsiniz.
8. **Güncelleme rutini belirleyin.** n8n sık sürüm yayınlar. Her sürümü anında üretime almak yerine, ayda bir ya da iki kez test ortamında doğrulayıp güncellemek dengeli bir yaklaşımdır. Güvenlik yamalarını ise bekletmeyin.
9. **Ölçek için queue mode'u planlayın.** Hacim arttığında n8n'i Redis destekli kuyruk modunda, ayrı worker süreçleriyle çalıştırarak yükü dağıtabilirsiniz. Başlangıçta gerekmeyebilir, ama mimariyi buna uygun kurun.

## Hangi senaryoda hangisini seçmelisiniz?

Somut senaryolar üzerinden ilerleyelim.

### n8n Cloud mantıklıysa

- **Teknik ekibiniz yok ya da çok küçük.** Satış ve pazarlama ekibi otomasyonları kendisi kuracaksa altyapı yükü projeyi boğabilir.
- **Hızlı pilot yapmak istiyorsunuz.** Birkaç iş akışıyla değeri kanıtlamak, sonra karar vermek için Cloud ideal bir test alanıdır.
- **İşlenen kişisel veri sınırlı.** Örneğin akışlarınız çoğunlukla şirket bazlı veriyle (firma adı, sektör, web sitesi) çalışıyorsa risk profili daha düşüktür. [Türkiye'de lead şirket doğrulama otomasyonu](/blog/turkiyede-lead-sirket-dogrulama-n8n) gibi kurumsal veri ağırlıklı akışlar bu gruba iyi bir örnektir.
- **Zaten AB merkezli SaaS araçları kullanıyorsunuz.** CRM'iniz, e-posta altyapınız ve iletişim araçlarınız zaten yurt dışındaysa, yurt dışı aktarım süreçlerini zaten yönetiyorsunuz demektir. n8n Cloud bu yapıya yeni bir kalem olarak eklenir.

### Self-hosted mantıklıysa

- **Sektörünüz hassas.** Sağlık, finans, sigorta gibi alanlarda ya da özel nitelikli kişisel veri işleniyorsa verinin yerini kontrol etmek ciddi bir avantajdır.
- **Müşteri sözleşmeleriniz yerel barındırma şartı içeriyor.** Kurumsal müşterilerle yapılan sözleşmelerde verinin Türkiye'de tutulması şartı giderek daha sık karşımıza çıkıyor.
- **Hacminiz yüksek.** Çok sayıda marka ve ekibe hizmet veren, ayda yüz binlerce çalıştırmaya ulaşan yapılarda maliyet avantajı belirginleşir.
- **İç sistemlere erişim gerekiyor.** Şirket içi ERP, yerel veritabanları ya da internete açık olmayan servislerle entegrasyon gerekiyorsa n8n'i aynı ağda çalıştırmak işleri çok kolaylaştırır.

### Hibrit yaklaşım

Birçok şirket için en mantıklı cevap ikisinin birlikte kullanılmasıdır. Örneğin:

- **Cloud:** Sosyal medya içerik planlama, haftalık raporlar, kişisel veri içermeyen pazarlama akışları
- **Self-hosted:** CRM senkronizasyonu, lead yönlendirme, müşteri iletişim verisi işleyen akışlar

Bu yaklaşım özellikle birden fazla markayı tek çatı altında yöneten yapılarda işe yarar. Her markanın risk profili ve hacmi farklı olabilir. Bu tür yapıların otomasyon mimarisini [çoklu markalı holdinglerde n8n ile pazarlama otomasyonu](/blog/coklu-markali-holdinglerde-n8n-ile-pazarlama-otomasyonu-rehberi) yazımızda detaylandırdık.

## Karar vermek için 6 adımlık süreç

Kararı tek bir toplantıda, sezgiyle vermek yerine şu adımları izleyin:

1. **İş akışı envanteri çıkarın.** Kurmayı planladığınız ilk 10-20 iş akışını listeleyin. Her biri için tetikleyiciyi, kullanılan servisleri ve tahmini aylık çalıştırma sayısını yazın.
2. **Veri sınıflandırması yapın.** Her akışı üç gruba ayırın: kişisel veri yok, standart kişisel veri (iş e-postası, ad-soyad, unvan), hassas veri.
3. **Veri akış haritası çizin.** Kişisel veri içeren her akışta verinin uğradığı tüm servisleri ve lokasyonlarını not edin. Bu adımda çoğu şirket, n8n'in konumunun toplam riskin küçük bir parçası olduğunu fark eder.
4. **Teknik kapasiteyi dürüstçe değerlendirin.** "Gece 2'de sunucu çökerse kim müdahale edecek?" sorusuna net bir isim veremiyorsanız self-hosted için hazır değilsiniz demektir. Ya da dış destek bütçesi ayırmanız gerekir.
5. **12 aylık maliyet projeksiyonu yapın.** Bugünkü hacmi değil, 12 ay sonraki tahmini hacmi baz alın. Cloud'da hangi pakete çıkacağınızı, self-hosted'da kaç saat bakım gerekeceğini hesaplayın.
6. **Pilot ile doğrulayın.** Seçtiğiniz modelde 3-5 kritik iş akışını 30 gün çalıştırın. Kesinti, performans ve ekip memnuniyetini ölçün, sonra ölçeklendirin.

## Geçiş yaparken nelere dikkat etmeli?

İlk tercih nihai tercih olmak zorunda değil. Pek çok şirket Cloud ile başlayıp hacim ya da uyum gereksinimleri arttıkça self-hosted'a geçer. Bu geçişi kolaylaştırmak için baştan şunlara dikkat edin:

- **İş akışlarını JSON olarak düzenli dışa aktarın.** n8n iş akışları JSON formatında taşınabilir. Bunları bir Git deposunda versiyonlamak hem yedek hem de geçiş kolaylığı sağlar.
- **Kimlik bilgileri taşınmaz, yeniden girilir.** API anahtarları ve OAuth bağlantıları ortamlar arasında otomatik taşınmaz. Geçiş planında her entegrasyon için yeniden yetkilendirme süresi ayırın.
- **Webhook URL'leri değişir.** Formlar, CRM'ler ve üçüncü taraf servisler eski webhook adresine veri göndermeye devam eder. Bu adresleri bir envanterde tutun ve geçiş günü tek tek güncelleyin.
- **Paralel çalıştırma dönemi planlayın.** Kritik akışları birkaç gün iki ortamda birlikte izleyin, sonra eskisini kapatın.

CRM senkronizasyonu gibi verinin iki sistem arasında sürekli aktığı akışlarda geçiş daha dikkat ister. Çift kayıt ve veri kaybı riskini azaltmak için [n8n ile CRM veri senkronizasyonu ve raporlama otomasyonu](/blog/n8n-ile-crm-veri-senkronizasyonu-ve-raporlama-otomasyonu-rehberi) yazımızdaki tekilleştirme ve hata yönetimi önerilerinden yararlanabilirsiniz.

## Hangi modelde olursanız olun: KVKK uyum kontrol listesi

Barındırma tercihinden bağımsız olarak, kişisel veri işleyen her n8n kurulumunda şu adımlar atılmalıdır:

- **Veri minimizasyonu:** Akışa yalnızca gerçekten gereken alanları alın. Bir lead skorlama akışının telefon numarasına ihtiyacı yoksa o alanı akışın başında ayıklayın.
- **Maskeleme ve takma ad kullanımı:** LLM'e gönderilen metinlerde ad, e-posta ve telefon gibi tanımlayıcıları mümkün olduğunca çıkarın ya da maskeleyin.
- **Erişim kontrolü:** n8n arayüzüne erişen herkes, kayıtlı çalıştırma verisini görebilir. Kullanıcı rollerini ve erişim listesini düzenli gözden geçirin.
- **Aydınlatma metni:** Otomasyon araçları ve yurt dışı aktarımlar aydınlatma metninize yansımalı.
- **VERBİS kaydı:** Kayıt yükümlülüğünüz varsa, yeni işleme faaliyetlerini ve aktarım bilgilerini güncel tutun.
- **Olay müdahale planı:** Bir API anahtarı sızarsa ya da yetkisiz erişim tespit edilirse ilk 72 saatte ne yapılacağı yazılı olmalı.

Outbound ve lead generation süreçlerinde bu kontroller daha da önem kazanır, çünkü işlenen verinin önemli bir kısmı henüz müşteriniz olmayan kişilere aittir. Bu süreçleri KVKK ile uyumlu biçimde kurgulamak için [SAAS Corner'ın B2B SaaS şirketlerine yönelik outbound satış ve lead generation hizmeti](https://saascorner.co), veri akışını baştan tasarlayan bir yaklaşımla çalışır.

## Sık sorulan sorular

### n8n Cloud KVKK'ya uygun mu?

n8n Cloud'u KVKK'ya uygun şekilde kullanmak mümkündür, ancak bu otomatik olarak sağlanmaz. Veri AB'deki sunucularda işlendiği için yurt dışı aktarım sayılır. Kurul'un standart sözleşmesi gibi bir aktarım mekanizması kurulmalı, Kurum'a bildirim yapılmalı ve aydınlatma metni güncellenmelidir. Süreci kendi durumunuza göre bir hukukçuyla doğrulamanız önerilir.

### Self-hosted n8n gerçekten ücretsiz mi?

Topluluk sürümünün lisans ücreti yoktur. Ancak sunucu, veritabanı, yedekleme ve en önemlisi bakım için harcanan teknik ekip zamanı gerçek maliyetlerdir. Aylık birkaç saatlik bakım bile hesaba katıldığında, düşük hacimli kullanımda self-hosted Cloud'dan daha pahalıya gelebilir.

### n8n'i Türkiye'deki bir sunucuya kurmak yurt dışı aktarım sorununu çözer mi?

Yalnızca n8n katmanındaki aktarımı çözer. İş akışlarınız yurt dışındaki CRM, LLM, e-posta ya da veri zenginleştirme servislerine kişisel veri gönderiyorsa, o aktarımlar için ayrıca hukuki dayanak kurmanız gerekir. Bu nedenle karar vermeden önce her iş akışı için veri akış haritası çıkarmak şarttır.

### Cloud'dan self-hosted'a sonradan geçmek zor mu?

İş akışları JSON olarak dışa aktarılıp yeni ortama alınabildiği için geçiş teknik olarak yönetilebilir bir süreçtir. Zaman alan kısımlar, kimlik bilgilerinin yeniden girilmesi ve webhook adreslerinin tüm kaynak sistemlerde güncellenmesidir. İş akışlarınızı baştan Git'te versiyonlar ve bir entegrasyon envanteri tutarsanız geçiş çok daha hızlı olur.

## Sonuç

n8n Cloud ile self-hosted arasındaki seçim, bir altyapı tercihinden çok bir **risk ve kapasite** kararıdır. Teknik ekibi sınırlı, hızlı sonuç almak isteyen ve kişisel veri yükü yönetilebilir düzeyde olan şirketler için Cloud çoğu zaman en verimli başlangıçtır. Hassas veri işleyen, yerel barındırma yükümlülüğü olan, yüksek hacimle çalışan ve altyapıyı sahiplenebilecek ekibe sahip şirketler için ise self-hosted uzun vadede daha fazla kontrol ve maliyet avantajı sunar. Pek çok B2B yapı için en sağlıklı cevap, iş akışlarını risk profiline göre ayıran hibrit bir modeldir.

Hangi yolu seçerseniz seçin, kararı sunucunun konumuna göre değil, verinin geçtiği tüm duraklara göre verin. Saklama sürelerini baştan ayarlayın ve maliyeti yalnızca faturaya değil, insan zamanına göre hesaplayın.

Satış, CRM ve pazarlama süreçleriniz için n8n mimarisini KVKK uyumunu gözeterek kurgulamak istiyorsanız, mevcut iş akışlarınızı birlikte değerlendirebiliriz. [Corner Group ekibiyle iletişime geçin](/iletisim), size en uygun barındırma modelini ve yol haritasını birlikte çıkaralım.
