---
title: "CRM'de Kullanıcı Rolleri ve Yetki Matrisi Nasıl Kurulur?"
description: "Satış ekibinde kimin neyi görebileceğini, düzenleyebileceğini ve dışa aktarabileceğini CRM'de nasıl belirleyeceğinizi adım adım anlatıyoruz."
date: "2026-12-31"
category: "CRM"
image: "https://images.pexels.com/photos/8485854/pexels-photo-8485854.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "CRM'de Kullanıcı Rolleri ve Yetki Matrisi Nasıl Kurulur?"
---

Bir CRM'de kullanıcı rolleri ve yetki matrisi, **kimin hangi kaydı görebileceğini, düzenleyebileceğini, silebileceğini ve dışa aktarabileceğini** tek bir tabloda tanımlayarak kurulur. Doğru kurulum şu sırayı izler: önce satış ekibindeki gerçek görevleri listelersiniz, sonra CRM'deki nesneleri (firma, kişi, fırsat, teklif, aktivite) ve bu nesneler üzerindeki işlemleri çıkarırsınız. Ardından her rol için "kendi kaydı / takımının kayıtları / tüm kayıtlar" kapsamını belirlersiniz. Kural basittir: **herkes işini yapmaya yetecek kadar yetkiye sahip olmalı, fazlasına değil.**

Bu yazıda, B2B satış ekiplerinde CRM kurulumu yaparken yetki matrisini nasıl tasarladığımı adım adım anlatıyorum. Örnek bir rol listesi, örnek bir matris, alan bazında kısıtlanması gereken veriler, kayıt sahipliği kuralları ve en sık yapılan hatalar da yazının içinde. Kullandığınız CRM HubSpot, Salesforce, Pipedrive, Zoho ya da yerli bir çözüm olsun, mantık aynıdır. Yalnızca menülerin adı değişir.

## Rol, profil ve yetki matrisi arasındaki fark nedir?

CRM'lerde bu kavramlar sık sık birbirine karıştırılır. Kurulumdan önce terimleri netleştirmek, ileride yaşanacak karmaşanın yarısını önler.

- **Rol (role):** Kullanıcının organizasyondaki yerini tanımlar. "Satış Müdürü – İstanbul Ekibi" bir roldür. Çoğu CRM'de rol, **hangi kayıtları görebileceğinizi** belirler. Bir yönetici, hiyerarşide altındaki kişilerin kayıtlarını görür.
- **Profil / izin seti (profile / permission set):** Kullanıcının **ne yapabileceğini** belirler: kayıt oluşturma, düzenleme, silme, dışa aktarma, toplu güncelleme, rapor oluşturma gibi.
- **Takım / bölge (team / territory):** Kayıtların hangi gruba ait olduğunu belirler. Örneğin "Ege Bölgesi" ya da "Kurumsal Hesaplar".
- **Yetki matrisi:** Bunların hepsini bir arada gösteren, genelde Excel ya da Google Sheets'te tutulan karar dokümanıdır. Satırlarda roller, sütunlarda nesneler ve işlemler yer alır.

Kısacası rol **"neyi görürüm"**, profil **"ne yaparım"** sorusunu cevaplar. Yetki matrisi ise bu iki sorunun cevabını tüm ekip için tek sayfada toplar.

## Yetki matrisi olmadan ne olur?

Birçok şirket CRM'e geçerken herkese "yönetici" ya da "standart kullanıcı" yetkisi verip işe başlar. İlk birkaç ay sorun görünmez. Sonra şu tablolardan biriyle karşılaşılır:

- Ayrılan bir satış temsilcisi, son haftasında tüm müşteri listesini Excel'e aktarıp rakibe götürür.
- Bir SDR yanlışlıkla toplu güncelleme yapar ve 3.000 firmanın sahibi tek kişiye geçer.
- Stajyer, "kullanılmıyor" diye düşündüğü bir özel alanı siler. O alana bağlı rapor ve otomasyonlar çöker.
- Satış temsilcileri birbirinin indirim oranlarını ve prim hesaplarını görür. Ekip içinde gereksiz gerilim başlar.
- Finans ekibi teklif tutarlarını değiştirebildiği için fırsat tutarı ile fatura tutarı arasında kimsenin açıklayamadığı farklar oluşur.

Bunların hiçbiri teknik bir arıza değildir. Hepsi **yetki tasarımı yapılmamasının** doğal sonucudur. Ayrıca kişisel veri işleyen her sistemde erişimin "bilmesi gereken" prensibine göre sınırlandırılması yasal bir gerekliliktir. Bu konunun detaylarını [CRM'de KVKK uyumu ve kişisel veri yönetimi](/blog/crmde-kvkk-uyumu-kisisel-veri-yonetimi) yazısında ayrıca ele aldım.

## Hangi rolleri tanımlamalısınız?

Rol sayısını organizasyon şemasına bakarak değil, **işlevlere bakarak** belirleyin. 25 kişilik tipik bir B2B satış organizasyonunu örnek alalım:

- 1 sistem yöneticisi (genelde satış operasyonundan biri)
- 1 satış operasyon uzmanı
- 1 satış direktörü
- 3 takım lideri / satış müdürü
- 12 Account Executive (AE)
- 6 SDR
- 2 finans / muhasebe kullanıcısı

Bu yapı için önerdiğim temel roller şunlar:

### 1. Sistem yöneticisi (Admin)
Tüm nesnelere tam erişimi vardır. Alan oluşturur, otomasyon kurar, kullanıcı ekler ve çıkarır. **Bu rol en fazla 1-2 kişide olmalıdır.** Genel müdüre "her şeyi görsün" diye admin yetkisi vermek yaygın bir hatadır. Her şeyi görmesi için ayrı bir salt okunur yönetici rolü daha doğru bir çözümdür.

### 2. Satış operasyon (Sales Ops)
Tüm kayıtları görür ve düzenler, toplu güncelleme ve veri içe aktarma yapar, rapor ve dashboard oluşturur. Ancak sistem ayarlarına, kullanıcı yönetimine ve entegrasyon anahtarlarına erişimi yoktur.

### 3. Satış direktörü
Tüm satış kayıtlarını görür, fırsatları düzenleyebilir, raporlara tam erişimi vardır. Silme ve toplu dışa aktarma yetkisi genellikle kapalıdır. İhtiyaç olduğunda bu işi satış operasyondan ister.

### 4. Takım lideri / satış müdürü
Kendi ekibinin kayıtlarını görür ve düzenler. Ekip içinde kayıt sahipliğini değiştirebilir (örneğin izne çıkan temsilcinin fırsatını başka birine devretmek). Diğer ekiplerin kayıtlarını görebilir ama düzenleyemez. Bu son kural şirket kültürüne göre değişebilir.

### 5. Account Executive (AE)
Kendi firma, kişi ve fırsatlarını oluşturur ve düzenler. Başkasının kayıtlarını, çakışmayı önlemek için yalnızca **görür**. Silme yetkisi yoktur, dışa aktarma yetkisi yoktur. Teklif oluşturabilir ama belirli bir indirim eşiğinin üzerine onaysız çıkamaz.

### 6. SDR
Lead ve kişi kaydı oluşturur, aktivite (arama, e-posta, not) girer. Fırsat oluşturabilir ama yalnızca ilk aşamada. Fırsat tutarını ve kapanış tarihini düzenleyemez. Toplu e-posta ve sekans araçlarına erişimi vardır. Sekans kurgusunun detayları için [outbound satış sekansı kurulumu](/blog/outbound-satis-sekansi-nasil-kurulur) yazısına bakabilirsiniz.

### 7. Finans / muhasebe
Kazanılmış fırsatları, teklifleri ve firma fatura bilgilerini görür. Fatura ve tahsilat alanlarını düzenler. Satış aşamalarını, aktiviteleri ve notları düzenleyemez. Çoğu durumda bunları görmesine de gerek yoktur.

### 8. Salt okunur yönetici (genel müdür, yönetim kurulu)
Dashboard ve raporları görür, kayıtları görüntüler ama hiçbir şeyi değiştiremez. Lisans modeli uygunsa ücretsiz ya da düşük maliyetli "görüntüleyici" lisansla tanımlanabilir.

### 9. Entegrasyon kullanıcısı
İnsan değil, sistemdir. ERP, e-posta, WhatsApp ya da form entegrasyonlarının bağlandığı teknik hesaptır. Bunu ayrıca ele alacağım.

Bu listeyi şirketinize göre daraltabilir ya da genişletebilirsiniz. Ancak **10-12 rolün üzerine çıkıyorsanız** büyük ihtimalle rolleri kişilere göre tasarlıyorsunuz demektir. Bu da bakımı zorlaştırır.

## Yetki matrisi adım adım nasıl kurulur?

### Adım 1: Nesneleri listeleyin
CRM'inizde hangi veri türleri var? Tipik bir B2B kurulumunda şunlar bulunur:

- Lead
- Firma (Account / Company)
- Kişi (Contact)
- Fırsat (Deal / Opportunity)
- Teklif ve ürün kalemleri
- Aktivite (arama, toplantı, e-posta, görev)
- Sözleşme
- Destek talebi (varsa)
- Rapor ve dashboard

### Adım 2: İşlemleri tanımlayın
Her nesne için klasik dört işlem vardır: **Oluştur, Görüntüle, Düzenle, Sil.** Bunlara B2B satışta kritik olan dört işlemi daha ekleyin:

- **Dışa aktar (export)**
- **Toplu güncelle / toplu sil**
- **İçe aktar (import)**
- **Sahipliği değiştir**

Veri sızıntısı ve veri kaybı vakalarının çoğu klasik dört işlemden değil, bu son dört işlemden kaynaklanır.

### Adım 3: Kapsamı belirleyin
Her işlem için üç kapsam seviyesi tanımlayın:

- **K (Kendi):** Yalnızca sahibi olduğu kayıtlar
- **T (Takım):** Ekibinin ya da bölgesinin kayıtları
- **H (Hepsi):** Tüm kayıtlar
- **– (Yok):** Erişim yok

### Adım 4: Matrisi doldurun
Fırsat nesnesi için örnek bir matris şöyle görünür:

| Rol | Oluştur | Görüntüle | Düzenle | Sil | Dışa aktar | Toplu güncelle | Sahiplik değiştir |
|---|---|---|---|---|---|---|---|
| Admin | H | H | H | H | H | H | H |
| Sales Ops | H | H | H | H | H | H | H |
| Satış Direktörü | H | H | H | – | – | – | H |
| Takım Lideri | T | H | T | – | – | – | T |
| AE | K | H | K | – | – | – | – |
| SDR | K (ilk aşama) | T | K (sınırlı alan) | – | – | – | – |
| Finans | – | H (kazanılan) | – | – | – | – | – |
| Salt Okunur Yönetici | – | H | – | – | – | – | – |

Aynı tabloyu firma, kişi, teklif ve aktivite için ayrı ayrı hazırlayın. Google Sheets'te her nesne için ayrı bir sekme açmak işinizi kolaylaştırır.

### Adım 5: Alan bazında istisnaları ekleyin
Matris nesne seviyesinde çalışır. Ancak bazı alanlar, kayda erişimi olan herkese açık olmamalıdır. Bunu bir sonraki bölümde detaylandırıyorum.

### Adım 6: Test kullanıcılarıyla deneyin
Her rol için bir test kullanıcısı oluşturun ve en az şu 10 senaryoyu deneyin:

1. AE başka bir AE'nin fırsatını düzenlemeye çalışsın.
2. SDR fırsat tutarını değiştirmeye çalışsın.
3. AE bir firma listesini dışa aktarmaya çalışsın.
4. Takım lideri başka bir ekibin fırsatını kendine atamaya çalışsın.
5. Finans kullanıcısı açık bir fırsatı görmeye çalışsın.
6. Herhangi bir kullanıcı bir kişiyi silmeye çalışsın.
7. AE yüzde 15'in üzerinde indirimli bir teklif oluşturmaya çalışsın.
8. Salt okunur kullanıcı bir dashboard filtresini kalıcı olarak değiştirmeye çalışsın.
9. SDR başka bir SDR'ın aktivite notlarını görmeye çalışsın (bu genelde açık olmalıdır).
10. Takım lideri bir raporu tüm şirketle paylaşmaya çalışsın.

Her senaryonun beklenen sonucunu önceden yazın. Gerçekleşen sonuç farklıysa matrisi ya da ayarı düzeltin.

### Adım 7: Dokümante edin ve sahiplendirin
Matrisin bir **sahibi** olmalıdır. Genelde bu kişi satış operasyon yöneticisidir. Yetki değişikliği talepleri tek bir kanaldan (form, ticket ya da belirli bir Slack/Teams kanalı) gelmeli ve her değişiklik tarihiyle birlikte kayıt altına alınmalıdır.

## Alan bazında hangi veriler kısıtlanmalı?

Nesne seviyesinde yetki vermek tek başına yeterli değildir. Bir AE firma kaydını görebilir ama o firmayla ilgili her alanı görmesi gerekmeyebilir. Alan bazlı güvenlikte (field-level security) en sık kısıtladığım alanlar şunlardır:

- **Maliyet ve marj bilgisi:** Ürün maliyeti, brüt kâr marjı. AE'nin fiyat verebilmesi için genelde liste fiyatı ve izin verilen indirim aralığını bilmesi yeterlidir.
- **Özel indirim oranları ve çerçeve anlaşma koşulları:** Özellikle kurumsal müşterilerle yapılan özel anlaşmalarda. Bu tür yapılar için [kurumsal satışta çerçeve anlaşma](/blog/kurumsal-satista-cerceve-anlasma-nasil-yapilir) yazısında daha fazla detay bulabilirsiniz.
- **Prim ve komisyon alanları:** Temsilci kendi primini görebilir, başkasınınkini görmemelidir.
- **Kişisel veriler:** T.C. kimlik numarası (gerekiyorsa), kişisel cep telefonu, ev adresi. Bunlar B2B'de nadiren gereklidir. Gerekiyorsa erişim dar tutulmalıdır.
- **Kredi limiti, risk skoru, tahsilat durumu:** Finans tarafından girilir. Satış ekibi görebilir ama düzenleyemez.
- **Lead puanı ve puanlama alanları:** Herkes görebilir, ama yalnızca sistem ya da satış operasyon düzenleyebilir. Aksi halde temsilciler puanı elle yükseltip lead önceliğini manipüle edebilir. Puanlama modelinin kurgusunu [lead puanlama modeli](/blog/lead-puanlama-nasil-kurulur) yazısında anlattım.

Pratik bir kural: **Bir alanı rol bazında üç kategoriye ayırın:** "Görür ve düzenler", "Görür ama düzenleyemez", "Görmez". Her hassas alan için bu kararı matrise ek bir sekme olarak yazın.

## Kayıt sahipliği ve paylaşım kuralları nasıl belirlenir?

Yetki matrisinin en çok tartışma yaratan kısmı sahipliktir. "Bu müşteri kimin?" sorusu satış ekiplerinde gerçek bir çatışma kaynağıdır. CRM'deki sahiplik kuralları bu sorunun sistem tarafındaki cevabıdır.

### Görünürlük için üç temel model

- **Açık model:** Herkes her kaydı görür, yalnızca sahibi düzenler. Küçük ekiplerde (10 kişinin altı) en pratik modeldir. Çakışmaları önler, çünkü temsilci bir firmayı aramadan önce başkasının üzerinde olup olmadığını görür.
- **Hiyerarşik model:** Herkes kendi kaydını görür, yöneticiler ekiplerinin kayıtlarını görür. Bölgesel yapılanmalarda ve rekabetçi prim sistemlerinde tercih edilir.
- **Bölge (territory) modeli:** Kayıtlar coğrafyaya, sektöre ya da firma büyüklüğüne göre bölgelere atanır. Bölgeye atanan herkes o kayıtları görür.

Benim çoğu B2B ekibine önerim, **görüntülemede açık, düzenlemede kısıtlı** bir hibrit modeldir. Görüntülemenin açık olması mükerrer temasları ve "aynı müşteriyi iki kişi aradı" sorunlarını ciddi ölçüde azaltır.

### SDR'dan AE'ye devir kuralı

Outbound ekiplerinde en kritik sahiplik anı, SDR'ın nitelikli toplantıyı AE'ye devrettiği andır. Bu devri net tanımlayın:

1. SDR, lead'i nitelikli hale getirip fırsatı "Toplantı Ayarlandı" aşamasında oluşturur.
2. Fırsatın sahibi otomatik olarak AE'ye geçer. SDR ise ayrı bir "Kaynak SDR" alanında kayıtlı kalır.
3. SDR, devirden sonra fırsatı görmeye devam eder (kendi performansını takip edebilmesi için) ama düzenleyemez.
4. Fırsat 30 gün içinde ilerlemezse takım liderine otomatik uyarı gider.

Bu kural, hem SDR'ın primini hem de AE'nin sorumluluğunu netleştirir. Kaç SDR'ın kaç AE'yi beslemesi gerektiğini hesaplıyorsanız [SDR ve AE oranı](/blog/sdr-ae-orani-nasil-belirlenir) yazısı yardımcı olacaktır.

### Sahipsiz kayıtlar

Ayrılan çalışanların kayıtları bir **"havuz" kullanıcısına** atanmalı ve takım lideri tarafından en geç 5 iş günü içinde yeniden dağıtılmalıdır. Pasif kullanıcı üzerinde bekleyen kayıtlar, raporlarda hayalet pipeline yaratır.

## Dışa aktarma ve silme yetkisini kime vermeli?

Kısa cevap: **mümkün olduğunca az kişiye.**

**Dışa aktarma**, CRM'deki en riskli yetkidir. Satış temsilcisinin günlük işini yapmak için bin satırlık bir müşteri listesini Excel'e indirmesine neredeyse hiç gerek yoktur. Bu ihtiyaç genelde raporlama eksikliğinden doğar. Temsilci, CRM'de istediği görünümü bulamadığı için dışarı çıkarmak ister. Çözüm, dışa aktarma yetkisi vermek değil, doğru raporu kurmaktır. Yöneticiler için rapor ve görünüm tasarımına dair detayları [CRM dashboard kurulumu](/blog/crm-dashboard-nasil-kurulur) yazısında bulabilirsiniz.

Önerim:

- Dışa aktarma yalnızca admin ve satış operasyonda açık olsun.
- Diğer roller bir ihtiyaç doğduğunda talep açsın. Talep nedeni ve kapsamı kayıt altına alınsın.
- CRM'iniz destekliyorsa dışa aktarma işlemleri için denetim kaydı (audit log) aktif olsun.

**Silme yetkisi** için de benzer bir yaklaşım geçerlidir. Satış temsilcileri kayıt silmek yerine kaydı "Pasif" ya da "Kaybedildi" durumuna almalıdır. Gerçek silme işlemi, mükerrer kayıt birleştirme gibi belirli süreçler kapsamında yalnızca satış operasyon tarafından yapılmalıdır. Mükerrer kayıt yönetimi ayrı bir disiplindir, [CRM veri temizliği](/blog/crm-veri-temizligi-yinelenen-kayitlar) yazısında süreci detaylı anlattım.

## Entegrasyon kullanıcıları için yetki nasıl ayarlanır?

CRM'e bağlanan her sistem (ERP, e-posta senkronizasyonu, web formu, WhatsApp, telefon santrali) bir kullanıcı hesabı üzerinden çalışır. En sık yapılan hata, bu entegrasyonları **adminin kişisel hesabıyla** bağlamaktır. Admin şirketten ayrıldığında ya da şifresini değiştirdiğinde bütün entegrasyonlar durur.

Doğru yaklaşım:

1. Her entegrasyon için ayrı bir teknik kullanıcı oluşturun: "entegrasyon-erp", "entegrasyon-form" gibi.
2. Bu kullanıcılara yalnızca ihtiyaç duydukları nesnelerde yetki verin. Örneğin ERP entegrasyonu firma ve fatura alanlarını günceller, aktivitelere dokunmaz.
3. API anahtarlarını bu kullanıcılar üzerinden üretin ve güvenli bir yerde saklayın.
4. Entegrasyon kullanıcılarının yaptığı değişiklikleri raporlarda ayrıca filtreleyebilin.

Özellikle muhasebe sistemiyle çift yönlü veri akışı kuruyorsanız hangi alanın hangi sistemde "ana kaynak" olduğunu yetki matrisinde de belirtin. Bu konuyu [CRM ile Logo ve Mikro entegrasyonu](/blog/crm-logo-mikro-entegrasyonu-nasil-kurulur) yazısında örneklerle ele aldım. Entegrasyon ve otomasyon tarafında daha kapsamlı bir yapı kurmanız gerekiyorsa, grup şirketimiz [Corner Group'un strateji ve otomasyon ekibi](https://cornergroup.co) bu tür kurulumlarda destek veriyor.

## Yetki matrisi lisans maliyetini nasıl etkiler?

Birçok CRM'de gelişmiş yetki özellikleri (alan bazlı güvenlik, özel roller, bölge yönetimi, denetim kaydı) yalnızca üst paketlerde bulunur. Bu yüzden yetki matrisini **CRM seçmeden ya da paket yükseltmeden önce** taslak olarak hazırlamanızı öneririm.

Pratikte şu üç durumla karşılaşırsınız:

- **Temel paket yetiyor:** 10 kişinin altındaki ekiplerde açık görünürlük modeli ve basit "admin / kullanıcı" ayrımı çoğu zaman yeterlidir.
- **Bir üst paket gerekiyor:** Hiyerarşik görünürlük, özel roller ve dışa aktarma kısıtı gerekiyorsa genelde orta seviye paketlere çıkmanız gerekir.
- **Kurumsal paket gerekiyor:** Alan bazlı güvenlik, denetim kaydı ve bölge yönetimi birlikte gerekiyorsa çoğu CRM'de en üst pakete ihtiyaç duyarsınız.

Ayrıca salt okunur kullanıcılar için ücretsiz ya da indirimli "görüntüleyici" lisansı sunan CRM'ler ciddi tasarruf sağlayabilir. Finans ekibini ve üst yönetimi tam lisansla tanımlamak, 25 kişilik bir ekipte gereksiz yere 4-5 ek lisans demektir. Toplam maliyet hesabını [CRM lisans maliyetinin gerçek toplam fiyatı](/blog/crm-lisans-maliyeti-gercek-toplam-fiyat) yazısındaki yöntemle yapmanızı öneririm.

## En sık yapılan hatalar nelerdir?

Farklı ekiplerde CRM kurulumu yaparken en sık karşılaştığım hatalar şunlar:

1. **Herkese admin yetkisi vermek.** "Şimdilik böyle başlayalım, sonra düzeltiriz" denir, ama o "sonra" hiç gelmez.
2. **Rolleri kişilere göre tasarlamak.** "Ahmet Bey'in rolü" diye bir rol olmamalıdır. Ahmet Bey ayrıldığında rol anlamsızlaşır.
3. **Görüntülemeyi gereğinden fazla kısıtlamak.** Temsilciler hangi firmanın kimde olduğunu göremeyince aynı müşteriyi iki kişi arar. Bu durum müşteri gözünde amatörlük olarak algılanır.
4. **Satış aşamalarına göre yetki tanımlamamak.** Örneğin "Sözleşme Gönderildi" aşamasına yalnızca onaylı bir tekliften sonra geçilebilmeli. Aşama yapısının kendisi sağlam değilse, aşamalara bağlı yetkiler de çalışmaz.
5. **İşten çıkış sürecini CRM'e bağlamamak.** İK'nın çıkış listesinde "CRM erişimini kapat ve kayıtları devret" maddesi yoksa, eski çalışanlar aylarca aktif kullanıcı olarak kalabilir.
6. **Yetki değişikliklerini kayıt altına almamak.** Altı ay sonra "bu kişiye neden dışa aktarma yetkisi verilmiş?" sorusunun cevabı kimsede olmaz.
7. **Mobil uygulamayı unutmak.** Bazı CRM'lerde mobil uygulamanın yetkileri ayrı yönetilir. Masaüstünde kapalı olan dışa aktarma, mobilde açık kalabilir.

## Yetki matrisinin bakımı nasıl yapılır?

Yetki matrisi bir kerelik bir doküman değildir. Ekip büyüdükçe, yeni roller eklendikçe ve süreçler değiştikçe güncellenmesi gerekir. Önerdiğim bakım ritmi şöyle:

- **İşe giriş:** Yeni kullanıcı, matristeki rolüne göre tanımlanır. Ek yetki ancak yazılı talep ve yönetici onayıyla verilir.
- **Rol değişikliği:** SDR'dan AE'ye terfi eden bir kişinin eski yetkileri kaldırılır, yenileri eklenir. Yalnızca "ekleme" yapılırsa yetkiler zamanla birikir.
- **İşten çıkış:** Son iş gününde erişim kapatılır, kayıtlar havuz kullanıcısına aktarılır, açık fırsatlar 5 iş günü içinde yeniden dağıtılır.
- **Çeyreklik denetim:** Her üç ayda bir aktif kullanıcı listesi, rolleri ve son giriş tarihleri kontrol edilir. 60 günden uzun süredir giriş yapmamış kullanıcılar sorgulanır.
- **Yıllık gözden geçirme:** Matris, organizasyon yapısıyla karşılaştırılır. Kullanılmayan roller birleştirilir.

Çeyreklik denetim yaklaşık 1-2 saat sürer ve çoğu zaman en az bir "unutulmuş" yetkiyi ortaya çıkarır.

## Sık sorulan sorular

### Küçük bir satış ekibinde yetki matrisine gerçekten ihtiyaç var mı?
Evet, ama basit bir versiyonu yeterlidir. 5-10 kişilik bir ekipte üç rol (admin, satış yöneticisi, satış temsilcisi) ve dışa aktarma ile silme yetkisinin kısıtlanması çoğu riski ortadan kaldırır. Matrisi baştan kurmak, ekip büyüdüğünde yeniden yapılandırmaktan çok daha kolaydır.

### Satış temsilcileri birbirlerinin müşterilerini görebilmeli mi?
Çoğu B2B ekibinde görüntüleme açık, düzenleme kapalı olmalıdır. Böylece temsilciler bir firmayla temas kurmadan önce başka birinin üzerinde olup olmadığını görür ve mükerrer temas önlenir. Bölgesel rekabetin çok yoğun olduğu ya da prim sisteminin bireysel olduğu ekiplerde ise hiyerarşik görünürlük tercih edilebilir.

### Yetki matrisini kim hazırlamalı?
Taslağı satış operasyon sorumlusu hazırlamalı, satış direktörü onaylamalıdır. Kişisel veri içeren alanlar için hukuk ya da KVKK sorumlusunun görüşü alınmalı, finans alanları için finans yöneticisi sürece dahil edilmelidir. Matrisin tek bir sahibi olması, değişikliklerin kontrolsüz yapılmasını engeller.

### Ayrılan bir çalışanın CRM kayıtlarına ne yapılmalı?
Kullanıcı son iş gününde pasif hale getirilmeli, kayıtları geçici bir havuz kullanıcısına aktarılmalıdır. Açık fırsatlar takım lideri tarafından en geç bir hafta içinde aktif temsilcilere dağıtılmalı, müşterilere yeni muhatapları bildirilmelidir. Kullanıcıyı silmek yerine pasif yapmak, geçmiş aktivite ve raporların korunmasını sağlar.

## Sonuç

CRM'de kullanıcı rolleri ve yetki matrisi, satış ekibinin hem verimli hem de güvenli çalışmasının altyapısıdır. Doğru kurulduğunda temsilciler ihtiyaç duydukları her şeyi görür, yöneticiler ekiplerini takip edebilir, finans doğru veriyle çalışır. Şirketin en değerli varlıklarından biri olan müşteri verisi de tek bir dışa aktarma tuşuyla kapıdan çıkıp gitmez.

Özetle: rolleri kişilere değil işlevlere göre tanımlayın, nesne ve işlemleri listeleyin, kapsamı "kendi / takım / hepsi" olarak belirleyin, hassas alanları ayrıca kısıtlayın, dışa aktarma ve silmeyi dar tutun, entegrasyonlar için teknik kullanıcılar açın ve matrisi her çeyrek gözden geçirin.

Satış ekibiniz için CRM kurulumu, yetki yapısı ya da satış operasyonlarının yeniden tasarlanması üzerinde çalışıyorsanız, deneyimlerimi paylaşmaktan memnuniyet duyarım. [Berkay Yalçın](/tr) sayfası üzerinden benimle iletişime geçebilirsiniz.
