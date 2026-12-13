---
title: "B2B Sözleşmede KVKK Veri İşleme Maddesi: KOBİ Rehberi"
description: "B2B sözleşmelerde veri sorumlusu ile veri işleyen ayrımı, KVKK veri işleme maddesi ve CRM sağlayıcı eklerinin nasıl yazılacağını KOBİ'ler için anlatıyoruz."
date: "2026-12-13"
category: "Rehber"
image: "https://images.pexels.com/photos/8111876/pexels-photo-8111876.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "B2B Sözleşmede KVKK Veri İşleme Maddesi: KOBİ Rehberi"
alt: "kvkk-data-processing-clause-b2b-contracts"
---

Bir B2B sözleşmedeki KVKK veri işleme maddesi, taraflardan birinin diğeri adına kişisel veri işlediği durumlarda **kimin veri sorumlusu, kimin veri işleyen olduğunu, verinin hangi amaçla ve hangi güvenlik önlemleriyle işleneceğini, ihlal halinde kimin ne yapacağını ve sözleşme bitince verinin akıbetini** yazılı olarak belirleyen bölümdür. 6698 sayılı Kişisel Verilerin Korunması Kanunu'na göre veri sorumlusu, veri işleyenle birlikte veri güvenliğinden **müteselsilen sorumludur**. Bu nedenle CRM sağlayıcınızla, outbound ajansınızla ya da otomasyon partnerinizle yaptığınız sözleşmede bu madde eksikse, tedarikçinizin hatası doğrudan sizin hukuki riskiniz haline gelir.

KOBİ'lerde bu konu genellikle "avukat bakar" diye ertelenir. Oysa veri işleme maddesi satış, pazarlama ve operasyon ekiplerinin günlük kararlarını etkiler: hangi CRM'i seçtiğiniz, lead listelerini nereden aldığınız, n8n akışlarınızın hangi sunucuda çalıştığı. Bu rehberde, hukuki terimleri sadeleştirerek bir KOBİ'nin veri işleme maddesini nasıl kurgulayacağını, hangi unsurları içermesi gerektiğini ve en sık yapılan hataları adım adım anlatıyoruz.

> **Not:** Bu yazı genel bilgilendirme amaçlıdır, hukuki danışmanlık yerine geçmez. Sözleşmelerinizin son halini mutlaka bir KVKK uzmanı avukata kontrol ettirin.

## Veri işleme maddesi tam olarak ne işe yarar?

KVKK'nın 12. maddesi, veri sorumlusuna kişisel verilerin hukuka aykırı işlenmesini ve erişilmesini önlemek, verilerin muhafazasını sağlamak için **teknik ve idari tedbirleri alma** yükümlülüğü yükler. Aynı madde, verinin başka bir gerçek veya tüzel kişi tarafından sizin adınıza işlenmesi halinde bu tedbirlerin alınmasından o kişiyle birlikte müteselsilen sorumlu olduğunuzu söyler.

Pratikte bu şu anlama gelir: Müşteri listenizi bir e-posta pazarlama aracına yüklediniz, araç sağlayıcısı veri sızıntısı yaşadı. Kişisel Verileri Koruma Kurulu'nun gözünde "biz yazılımı satın aldık, sorun onlarda" savunması yeterli değildir. Siz o tedarikçiyi seçtiniz, ona veri aktardınız ve güvenlik önlemlerini denetlemekle yükümlüydünüz.

Veri işleme maddesi bu riski üç şekilde yönetir:

- **Sorumlulukları netleştirir:** Kim neyi, hangi talimatla işleyecek?
- **Denetim hakkı tanır:** Tedarikçinin önlemlerini kontrol edebileceğinizi yazılı hale getirir.
- **Rücu imkânı yaratır:** Tedarikçinin ihlali sizi idari para cezası veya tazminatla karşı karşıya bırakırsa, zararınızı ondan talep edebilmeniz için sözleşmesel dayanak sağlar.

## Veri sorumlusu musunuz, veri işleyen mi?

Maddeyi yazmadan önce rolünüzü doğru tespit etmeniz gerekir. Çünkü aynı şirket bir sözleşmede veri sorumlusu, başka bir sözleşmede veri işleyen olabilir.

**Veri sorumlusu**, kişisel verilerin işleme amaçlarını ve vasıtalarını belirleyen, veri kayıt sisteminin kurulmasından ve yönetilmesinden sorumlu olan kişidir. Yani "bu veriyi neden ve nasıl işliyoruz?" sorusuna cevap veren taraftır.

**Veri işleyen** ise veri sorumlusunun verdiği yetkiye dayanarak onun adına kişisel veri işleyen kişidir. Kendi amacı için değil, müşterisinin talimatıyla çalışır.

### Somut örneklerle rol tespiti

1. **CRM yazılımı kullanıyorsunuz:** Müşteri ve lead verilerinizi HubSpot, Pipedrive veya Zoho'ya giriyorsunuz. Siz veri sorumlususunuz, yazılım sağlayıcısı veri işleyendir. CRM seçerken bu sağlayıcıların veri işleme ekleri de karşılaştırma kriterleri arasında olmalı; [HubSpot ile Pipedrive arasında karar verirken dikkate alınacak kriterler](/blog/hubspot-mi-pipedrive-mi-kobi-karar-rehberi) yazımızda bu boyuta da değiniyoruz.
2. **Outbound satış ajansıyla çalışıyorsunuz:** Ajans sizin hedef kitle tanımınıza göre karar vericilere ulaşıyor ve sonuçları size raporluyor. Kural olarak siz veri sorumlusu, ajans veri işleyendir. Ancak ajans aynı veritabanını başka müşterileri için de kendi amacıyla kullanıyorsa, o veri bakımından ajans da ayrı bir veri sorumlusu konumuna geçebilir. Bu ayrım sözleşmede açıkça yazılmalıdır.
3. **Siz bir SaaS şirketisiniz:** Müşterileriniz sizin platformunuza kendi çalışan veya müşteri verilerini yüklüyor. Bu durumda **siz veri işleyensiniz** ve müşterilerinizin size imzalatmak isteyeceği veri işleme ekine hazırlıklı olmalısınız.
4. **Muhasebe veya bordro firması:** Çalışan verilerinizi işleyen dış muhasebe firması tipik bir veri işleyendir.
5. **Influencer veya ajans iş birlikleri:** Bir kampanya kapsamında katılımcı verilerini toplayan ajans, toplama amacını kimin belirlediğine göre rol üstlenir. Influencer iş birliklerinin hukuki boyutunu merak ediyorsanız [B2B influencer iş birliklerinde reklam etiketi yükümlülükleri](/blog/b2b-influencer-reklam-etiketi-yasal-rehber) yazımız tamamlayıcı olacaktır.

Basit bir test: **"Bu veriyi işleme kararını kim verdi ve sözleşme bitse karşı taraf bu veriyi kendi işi için kullanabilir mi?"** Cevap "biz verdik, kullanamaz" ise karşı taraf büyük olasılıkla veri işleyendir.

## Hangi B2B sözleşmelerde bu madde mutlaka olmalı?

Kişisel veri, kimliği belirli veya belirlenebilir gerçek kişiye ilişkin her türlü bilgidir. B2B bağlamında "şirketlerle çalışıyoruz, kişisel veri yok" düşüncesi yaygın ama yanlıştır. Bir satın alma müdürünün adı, kurumsal e-posta adresi, cep telefonu ve LinkedIn profili kişisel veridir.

Veri işleme maddesinin şart olduğu tipik sözleşmeler:

- CRM, e-posta pazarlama, satış otomasyonu ve analitik yazılım abonelikleri
- Outbound satış, lead generation ve telefonla satış hizmeti alımları
- Dijital pazarlama ve sosyal medya ajansı sözleşmeleri (form verileri, reklam kitleleri)
- Bulut barındırma, sunucu ve yedekleme hizmetleri
- Otomasyon ve entegrasyon geliştirme işleri (n8n, Zapier, Make akışları)
- Muhasebe, bordro, insan kaynakları ve işe alım danışmanlığı
- Çağrı merkezi ve müşteri destek dış kaynak hizmetleri
- Etkinlik organizasyonu (katılımcı kayıtları)

Otomasyon tarafı özellikle gözden kaçar. Bir n8n akışı CRM'den aldığı kişi verisini Google Sheets'e, oradan bir e-posta aracına taşıyorsa, zincirdeki her halka bir veri işleme ilişkisidir. Barındırma tercihinin KVKK'ya etkisini [n8n Cloud ile self-hosted kurulumun KVKK ve maliyet açısından karşılaştırması](/blog/n8n-cloud-mu-self-hosted-mi-kvkk-maliyet) yazımızda ayrıntılı ele aldık.

## Veri işleme maddesinde hangi unsurlar bulunmalı?

KVKK, veri işleme sözleşmesi için madde madde bir şablon öngörmez; ancak Kurul kararları, Kurul'un yayımladığı rehberler ve yerleşik uygulama, iyi hazırlanmış bir maddenin şu 12 unsuru kapsamasını gerekli kılar.

### 1. Tarafların rolleri

Hangi tarafın veri sorumlusu, hangisinin veri işleyen olduğu açıkça yazılmalı. Ortak veri sorumluluğu varsa bu da belirtilmeli.

### 2. İşlemenin konusu, amacı ve süresi

"Hizmetin ifası kapsamında" gibi genel ifadeler yerine somut amaç yazın: "Veri sorumlusunun belirlediği hedef sektörlerdeki karar vericilere satış toplantısı organize edilmesi amacıyla."

### 3. Veri kategorileri ve ilgili kişi grupları

- **Veri kategorileri:** Kimlik (ad-soyad), iletişim (kurumsal e-posta, telefon), mesleki bilgi (unvan, şirket), işlem güvenliği (IP, log kayıtları)
- **İlgili kişi grupları:** Potansiyel müşteri çalışanları, mevcut müşteri yetkilileri, tedarikçi çalışanları

Özel nitelikli kişisel veri (sağlık, biyometrik, sendika üyeliği vb.) işleniyorsa bu ayrıca belirtilmeli ve ek önlemler tanımlanmalıdır. Tipik bir B2B satış sözleşmesinde özel nitelikli veriye ihtiyaç olmamalı; olmadığını yazmak da koruyucudur.

### 4. Talimatla işleme yükümlülüğü

Veri işleyenin veriyi yalnızca veri sorumlusunun yazılı talimatlarıyla ve sözleşmedeki amaçla sınırlı işleyeceği taahhüdü. Bu, maddenin omurgasıdır.

### 5. Gizlilik yükümlülüğü

Veri işleyenin veriye erişen personelinin gizlilik taahhüdü altında olduğu ve erişimin "bilmesi gereken" ilkesine göre sınırlandığı.

### 6. Teknik ve idari tedbirler

Somut liste isteyin. Örneğin:

- Yetkilendirme matrisi ve rol bazlı erişim kontrolü
- Çok faktörlü kimlik doğrulama
- Aktarım ve depolama sırasında şifreleme
- Erişim loglarının tutulması ve belirli süre saklanması
- Düzenli yedekleme ve sızma testleri
- Personel eğitimi

### 7. Alt veri işleyenler

Veri işleyen, işin bir kısmını başka bir firmaya (alt işleyen) devrediyorsa ne olacak? İyi bir madde, alt işleyen kullanımını **önceden yazılı onaya** veya en azından bildirim ve itiraz hakkına bağlar. Alt işleyenlerin güncel listesinin paylaşılmasını isteyin.

### 8. Yurt dışına aktarım

Verinin hangi ülkelerde barındırıldığı ve aktarımın hangi hukuki mekanizmaya dayandığı. Bu konu 2024 değişikliğinden sonra özel önem kazandı; aşağıda ayrıca ele alıyoruz.

### 9. Veri ihlali bildirimi

Kurul'un ilke kararına göre veri sorumlusu, ihlali öğrendiği andan itibaren **72 saat** içinde Kurul'a bildirimde bulunmalıdır. Bu sürenin sizin için işleyebilmesi için veri işleyenin ihlali size **çok daha kısa sürede** bildirmesi gerekir. Uygulamada 24 saat sık kullanılan bir sınırdır. Bildirimin içeriği de tanımlanmalı: ihlalin zamanı, etkilenen veri kategorileri, tahmini kişi sayısı, alınan önlemler.

### 10. İlgili kişi başvurularına destek

KVKK'nın 11. maddesi kapsamında bir kişi size "hakkımda hangi verileri işliyorsunuz?" veya "verilerimi silin" diye başvurduğunda en geç **30 gün** içinde cevap vermeniz gerekir. Verinin bir kısmı tedarikçide ise, tedarikçinin size makul sürede (örneğin 5-7 iş günü) destek olma yükümlülüğü yazılmalıdır.

### 11. Denetim hakkı

Veri sorumlusunun, veri işleyenin önlemlerini denetleme veya bağımsız denetim raporu (ISO 27001 sertifikası, SOC 2 raporu gibi) talep etme hakkı. Büyük SaaS sağlayıcıları yerinde denetime izin vermez ama rapor paylaşır; bu, KOBİ için makul bir orta yoldur.

### 12. Sözleşme sonunda verinin iadesi veya imhası

Sözleşme bittiğinde veri işleyen veriyi iade mi edecek, silecek mi, yok mu edecek? Süre ne olacak (örneğin 30 gün)? İmha tutanağı verilecek mi? Bu sorular yazılı olarak cevaplanmalıdır.

## Yurt dışına veri aktarımında 2024'ten sonra ne değişti?

KOBİ'lerin en çok zorlandığı konu budur, çünkü kullandığımız CRM, e-posta ve otomasyon araçlarının büyük kısmı verileri yurt dışındaki sunucularda tutar.

7499 sayılı Kanun ile KVKK'nın 9. maddesi değişti ve yeni düzenleme **1 Haziran 2024** itibarıyla yürürlüğe girdi. Yeni sistem kademeli bir yapı kurar:

1. **Yeterlilik kararı:** Kurul'un ilgili ülke, sektör veya uluslararası kuruluş için yeterlilik kararı vermesi.
2. **Uygun güvenceler:** Yeterlilik kararı yoksa; Kurul'un ilan ettiği **standart sözleşmeler**, bağlayıcı şirket kuralları veya Kurul izniyle taahhütname gibi mekanizmalar.
3. **Arızi aktarım:** Yukarıdakilerin hiçbiri yoksa, yalnızca arızi (düzenli ve süreklilik arz etmeyen) durumlarda kanunda sayılan istisnalar.

KOBİ için kritik nokta şudur: Yurt dışındaki bir CRM veya pazarlama aracına düzenli olarak veri aktarıyorsanız, bu aktarım "arızi" sayılmaz. Bu durumda en pratik yol genellikle **Kurul'un yayımladığı standart sözleşmenin** kullanılmasıdır. Standart sözleşme imzalandıktan sonra **5 iş günü içinde Kurum'a bildirilmesi** gerekir; bildirimin yapılmaması ayrı bir idari para cezası yaptırımına bağlanmıştır.

Dikkat edilmesi gereken iki pratik husus:

- **Standart sözleşme değiştirilemez.** Kurul'un metnini olduğu gibi kullanmanız gerekir; ticari şartları ana sözleşmede ayrıca düzenleyebilirsiniz.
- **Global sağlayıcıların AB GDPR uyumlu veri işleme ekleri tek başına yeterli değildir.** Avrupa Birliği'nin standart sözleşme maddeleri (SCC) KVKK kapsamındaki standart sözleşmenin yerini kendiliğinden tutmaz. Sağlayıcının Türkiye'ye özgü bir ek sunup sunmadığını mutlaka sorun.

## Veri işleme maddesi adım adım nasıl hazırlanır?

Aşağıdaki yedi adımlık süreç, 20-50 kişilik bir KOBİ'nin tek bir uzmanla birkaç hafta içinde uygulayabileceği şekilde tasarlandı.

1. **Tedarikçi envanteri çıkarın.** Kişisel veriye dokunan tüm tedarikçileri tek bir tabloya listeleyin: yazılımlar, ajanslar, danışmanlar, barındırma sağlayıcıları. Her biri için "hangi veri, hangi amaç, hangi ülke" sütunlarını doldurun. Ortalama bir KOBİ bu listeyi çıkardığında genellikle beklediğinden çok daha fazla araç bulur; ücretsiz denenip unutulan araçlar da dahil.
2. **Rolleri tespit edin.** Her tedarikçi için veri sorumlusu–veri işleyen ilişkisini yukarıdaki testle belirleyin.
3. **Risk önceliği belirleyin.** En çok veri işleyen, yurt dışında barındıran ve özel nitelikli veri tutan tedarikçilerden başlayın. Tipik sıralama: CRM, e-posta pazarlama aracı, outbound ajansı, bordro/İK yazılımı.
4. **Mevcut sözleşmeleri tarayın.** Büyük SaaS sağlayıcılarının çoğunun hazır veri işleme eki (DPA) vardır; bunu indirip yukarıdaki 12 unsurla karşılaştırın. Eksikleri not edin.
5. **Şablon madde hazırlayın.** Yerel tedarikçiler ve ajanslar için kendi standart veri işleme ekinizi bir kez avukatınıza hazırlatın. Böylece her yeni sözleşmede sıfırdan başlamazsınız.
6. **Yurt dışı aktarımlar için mekanizma seçin.** Gereken yerlerde standart sözleşmeyi imzalayın ve 5 iş günü içinde bildirim yapın. Takvime hatırlatıcı koymak basit ama hayat kurtaran bir adımdır.
7. **Yıllık gözden geçirme takvimi oluşturun.** Tedarikçi listesi, alt işleyenler ve mevzuat değişir. Yılda bir kez envanteri güncelleyin; yeni tedarikçi alımını "veri işleme eki imzalanmadan veri aktarılmaz" kuralına bağlayın.

Çok markalı yapılarda bu süreç daha karmaşıktır; çünkü aynı müşteri verisi farklı markaların CRM'lerine akabilir ve her marka ayrı tüzel kişilik olabilir. Bu durumda markalar arası veri paylaşımının da sözleşmeyle düzenlenmesi gerekir. [Çok markalı holdinglerde merkezi CRM ve veri bütünlüğü stratejileri](/blog/cok-markali-holdinglerde-merkezi-crm-stratejileri-veri-butunlugu-rehberi) yazımız bu yapıyı kurarken yol gösterici olabilir.

## Örnek bir veri işleme maddesi nasıl görünür?

Aşağıdaki metin, bir outbound satış hizmeti sözleşmesi için **başlangıç taslağı** niteliğindedir. Doğrudan kullanmadan önce kendi durumunuza göre avukatınıza uyarlatın.

> **Madde X – Kişisel Verilerin Korunması**
>
> **X.1.** Taraflar, işbu Sözleşme kapsamında işlenecek kişisel veriler bakımından Müşteri'nin veri sorumlusu, Hizmet Sağlayıcı'nın veri işleyen sıfatını haiz olduğunu kabul eder.
>
> **X.2.** Hizmet Sağlayıcı, kişisel verileri yalnızca Ek-1'de belirtilen amaçlarla ve Müşteri'nin yazılı talimatları doğrultusunda işleyecek; verileri kendi veya üçüncü kişilerin amaçları için kullanmayacaktır.
>
> **X.3.** İşlenecek veri kategorileri kimlik, iletişim ve mesleki bilgilerden ibaret olup, özel nitelikli kişisel veri işlenmeyecektir.
>
> **X.4.** Hizmet Sağlayıcı, 6698 sayılı Kanun'un 12. maddesi kapsamında Ek-2'de sayılan teknik ve idari tedbirleri almayı taahhüt eder.
>
> **X.5.** Hizmet Sağlayıcı, Müşteri'nin önceden yazılı onayı olmaksızın alt veri işleyen kullanmayacaktır. Onaylanan alt veri işleyenlere de bu maddedeki yükümlülükler aynen yüklenecektir.
>
> **X.6.** Hizmet Sağlayıcı, kişisel verilerin hukuka aykırı olarak elde edildiğini veya üçüncü kişilerin erişimine açıldığını öğrenmesi halinde en geç 24 saat içinde Müşteri'yi yazılı olarak bilgilendirecektir.
>
> **X.7.** Hizmet Sağlayıcı, ilgili kişilerin Kanun'un 11. maddesi kapsamındaki başvurularının yanıtlanması için Müşteri'ye talepten itibaren 5 iş günü içinde gerekli desteği sağlayacaktır.
>
> **X.8.** Sözleşmenin herhangi bir sebeple sona ermesi halinde Hizmet Sağlayıcı, kişisel verileri 30 gün içinde Müşteri'ye iade edecek ve kendi sistemlerinden silerek bu durumu yazılı olarak teyit edecektir.
>
> **X.9.** Hizmet Sağlayıcı'nın bu maddeye aykırılığı nedeniyle Müşteri'nin maruz kalacağı idari para cezaları ve tazminatlar Hizmet Sağlayıcı'ya rücu edilebilecektir.

Dikkat ederseniz amaç, teknik önlemler ve alt işleyenler gibi detaylar eklere bırakıldı. Bu yapı, ana sözleşmeyi değiştirmeden ekleri güncellemenizi kolaylaştırır.

## Outbound ve lead generation çalışmalarında nelere dikkat etmeli?

Satış ve pazarlama ekiplerinin en sık karşılaştığı senaryo, dış kaynaklı lead verisidir. Burada iki ayrı ilişki vardır:

- **Veri sağlayıcı ile ilişki:** B2B iletişim verisi sunan platformlardan liste aldığınızda, verinin hangi hukuki dayanakla toplandığını ve ilgili kişilerin nasıl aydınlatıldığını sorgulayın. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi bir prospecting platformu kullanıyorsanız, kullanım koşullarını ve veri işleme ekini inceleyip verinin hangi ülkede tutulduğunu ve yurt dışı aktarım mekanizmasını netleştirin.
- **Hizmet sağlayıcı ile ilişki:** Outbound çalışmayı bir ajansa yaptırıyorsanız, ajansın kendi veri tabanını mı kullandığını yoksa sizin adınıza mı veri topladığını sözleşmede ayırın. Örneğin [B2B SaaS şirketlerine outbound satış ve lead generation hizmeti veren SAAS Corner](https://saascorner.co) gibi bir ekiple çalışırken de rollerin, veri akışının ve sözleşme sonunda verinin akıbetinin baştan konuşulması iki tarafı da korur.

Ayrıca kurumsal e-posta adreslerine ticari elektronik ileti gönderimi, KVKK'nın yanında 6563 sayılı Elektronik Ticaretin Düzenlenmesi Hakkında Kanun ve İYS (İleti Yönetim Sistemi) düzenlemeleriyle de ilgilidir. Esnaf ve tacirlere gönderilen iletiler için onay rejiminde farklılıklar vardır; bu ayrımı da hukuk danışmanınızla netleştirin.

## KOBİ'lerin en sık yaptığı hatalar nelerdir?

1. **"Biz B2B'yiz, kişisel veri işlemiyoruz" varsayımı.** Kurumsal iletişim bilgisi de kişisel veridir.
2. **Global sağlayıcının DPA'sını yeterli saymak.** GDPR uyumu, KVKK kapsamındaki yurt dışı aktarım yükümlülüğünü otomatik olarak karşılamaz.
3. **Standart sözleşmeyi imzalayıp bildirimi unutmak.** 5 iş günlük süre kaçırıldığında ayrı bir yaptırım riski doğar.
4. **İhlal bildirim süresini belirsiz bırakmak.** "Makul sürede" ifadesi, 72 saatlik Kurul bildirim süresini tehlikeye atar.
5. **Alt işleyenleri sorgulamamak.** Ajansınızın kullandığı e-posta aracı, CRM'i veya freelancer'ları da zincirin parçasıdır.
6. **Sözleşme sonunu düzenlememek.** İş birliği bittiğinde eski ajansın elinde yıllarca müşteri listeniz kalabilir.
7. **Otomasyon akışlarını unutmak.** Bir n8n akışının veriyi hangi servislere taşıdığı belgelenmezse envanter eksik kalır. [n8n ile CRM veri senkronizasyonu ve raporlama otomasyonu](/blog/n8n-ile-crm-veri-senkronizasyonu-ve-raporlama-otomasyonu-rehberi) kurarken her düğümün hangi veriyi nereye gönderdiğini dokümante etmek, hem KVKK uyumunu hem de bakım kolaylığını artırır.
8. **Tek seferlik iş olarak görmek.** Tedarikçiler, araçlar ve mevzuat değişir; yıllık gözden geçirme yapılmazsa doküman hızla eskir.

## Maliyeti ne kadar? Ne kadar efor gerektirir?

Veri işleme maddesi hazırlamanın maliyeti, şirketin büyüklüğüne, tedarikçi sayısına ve yurt dışı aktarım yoğunluğuna göre değişir. Rakam vermek yerine eforun nerelerde yoğunlaştığını göstermek daha doğru olur:

- **Envanter çıkarma:** İç ekip tarafından yapılabilir. 10-20 tedarikçisi olan bir KOBİ için birkaç iş günü ayırmak genellikle yeterlidir.
- **Şablon madde ve ekler:** Bir kez avukat desteğiyle hazırlanır, sonra tekrar tekrar kullanılır. En verimli yatırım budur.
- **Yurt dışı aktarım:** Standart sözleşme metni Kurul tarafından hazırlandığı için metin yazmak gerekmez; ancak her tedarikçiyle imza sürecini yönetmek ve bildirimleri yapmak takip gerektirir.
- **Yıllık bakım:** Envanter güncel tutulursa yılda birkaç saatlik gözden geçirme yeterlidir.

Bu maliyeti, yaptırım riskiyle kıyaslamak gerekir. KVKK kapsamında veri güvenliği yükümlülüklerine aykırılık için öngörülen idari para cezaları her yıl yeniden değerleme oranında artırılır ve bir KOBİ için ciddi tutarlara ulaşabilir. Buna itibar kaybı ve kurumsal müşterilerin tedarikçi denetimlerinde elenme riski eklendiğinde, düzenli bir veri işleme altyapısı kurmak açıkça daha ekonomiktir. Üstelik büyük kurumsal müşterilere satış yapan KOBİ'ler için sağlam bir veri işleme eki, satın alma sürecini hızlandıran bir **güven sinyali** işlevi de görür.

## Sık sorulan sorular

### Veri işleme maddesi ana sözleşmenin içinde mi olmalı, ayrı bir ek mi?

Her iki yöntem de geçerlidir. Uygulamada ana sözleşmeye kısa bir atıf maddesi konup ayrıntılar ayrı bir "Veri İşleme Eki"nde düzenlenir. Bu yapı, teknik önlemler veya alt işleyen listesi değiştiğinde ana sözleşmeyi yeniden imzalamadan eki güncellemeyi kolaylaştırır.

### Yurt dışında sunucusu olan bir CRM kullanmak KVKK'ya aykırı mı?

Hayır, tek başına aykırı değildir; ancak aktarımın KVKK'nın 9. maddesindeki mekanizmalardan birine dayanması gerekir. Yeterlilik kararı yoksa en pratik yol genellikle Kurul'un standart sözleşmesini imzalamak ve 5 iş günü içinde Kurum'a bildirmektir. Sağlayıcının Türkiye'ye özgü bir çözüm sunup sunmadığını satın almadan önce sormak işinizi kolaylaştırır.

### Karşı taraf veri işleme ekimizi imzalamayı reddederse ne yapmalıyız?

Büyük global sağlayıcılar genellikle kendi standart eklerini dayatır ve müzakereye kapalıdır. Bu durumda onların ekini 12 temel unsurla karşılaştırın, eksik kalan riskleri kayıt altına alın ve gerekirse alternatif sağlayıcı değerlendirin. Yerel ajans ve danışmanlarda ise veri işleme ekini imzalamayı kabul etmeyen bir tedarikçiye kişisel veri aktarmamak en güvenli yaklaşımdır.

### Veri işleyen olarak biz de bir şey yapmalı mıyız?

Evet. Müşterilerinizin verisini işleyen bir SaaS veya hizmet şirketiyseniz, kendi standart veri işleme ekinizi, alt işleyen listenizi ve teknik önlemler dokümanınızı hazır bulundurun. Bu belgeler kurumsal müşterilerin tedarikçi değerlendirme süreçlerinde talep edilir ve hazır olmaları satış döngüsünü belirgin şekilde kısaltır.

## Sonuç

B2B sözleşmelerdeki KVKK veri işleme maddesi, yalnızca hukuk departmanının değil satış, pazarlama ve operasyon ekiplerinin de sahiplenmesi gereken bir konudur. Rolleri doğru tespit etmek, 12 temel unsuru içeren bir şablon oluşturmak, yurt dışı aktarımları 2024 sonrası kurallara göre düzenlemek ve tedarikçi envanterini yılda bir güncellemek, KOBİ'lerin bu riski yönetilebilir hale getirmesi için yeterli bir başlangıçtır.

CRM altyapınızı kurarken, outbound süreçlerinizi tasarlarken veya n8n otomasyonlarınızı devreye alırken veri akışını baştan doğru kurgulamak, ileride yaşanacak sorunların çoğunu önler. Satış ve pazarlama operasyonlarınızı hem büyüme hem de veri uyumu açısından birlikte ele almak isterseniz [Corner Group ekibiyle iletişime geçin](/iletisim); ihtiyacınıza uygun yol haritasını birlikte çıkaralım.
