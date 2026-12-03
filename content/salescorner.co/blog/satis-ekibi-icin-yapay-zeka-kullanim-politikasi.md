---
title: "Satış Ekibi İçin Yapay Zeka Kullanım Politikası Nasıl"
description: "Satış ekibinin yapay zeka araçlarını hangi veri ve sınırlarla kullanacağını belirleyen politikayı nasıl yazacağınızı, örnek maddelerle anlatıyoruz."
date: "2026-12-03"
category: "Yapay Zeka"
image: "https://images.pexels.com/photos/39204813/pexels-photo-39204813.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Satış Ekibi İçin Yapay Zeka Kullanım Politikası Nasıl Yazılır?"
alt: "sales-team-ai-usage-policy"
---

Satış ekibi için yapay zeka kullanım politikası; **hangi araçların onaylı olduğunu, bu araçlara hangi verilerin girilebileceğini, hangi çıktıların insan onayı olmadan müşteriye gidemeyeceğini ve kuralı ihlal edince ne olacağını** tanımlayan kısa, uygulanabilir bir belgedir. İyi bir politika iki-dört sayfayı geçmez, somut kullanım senaryolarını "serbest / onaylı / yasak" diye sınıflandırır ve her satış temsilcisinin beş dakikada okuyup anlayabileceği bir dille yazılır. Amaç yapay zekayı yasaklamak değil, ekibin onu hızlı ve güvenli kullanmasını sağlamaktır.

Bugün çoğu B2B satış ekibinde yapay zeka zaten kullanılıyor: SDR'lar soğuk e-postalarını bir sohbet aracında yeniden yazdırıyor, AE'ler görüşme kayıtlarını özetletiyor, satış operasyonu da lead listelerini otomasyonlarla zenginleştiriyor. Sorun, bunların büyük kısmının kişisel hesaplarla, kimsenin haberi olmadan ve ortak bir kural seti olmadan yapılması. Bu yazıda, sıfırdan bir satış ekibi yapay zeka politikasını nasıl yazacağınızı, hangi bölümleri içermesi gerektiğini ve 30 günde nasıl devreye alacağınızı örneklerle anlatıyoruz.

## Satış ekibinin neden ayrı bir yapay zeka politikasına ihtiyacı var?

Şirketinizde genel bir bilgi güvenliği politikası olabilir; ancak satış ekibinin yapay zeka kullanımı kendine özgü riskler taşır. Çünkü satış, şirketin dışa dönük yüzüdür ve en yoğun kişisel veri akışının yaşandığı birimdir.

Satışa özgü başlıca riskler şunlardır:

- **Kişisel veri sızıntısı:** Bir temsilci, 500 kişilik bir lead listesini ad, soyad, telefon ve e-posta bilgileriyle ücretsiz bir yapay zeka aracına yapıştırabilir. Bu, doğrudan KVKK kapsamında bir risk yaratır. Konunun hukuki boyutunu [satışta yapay zeka kullanırken KVKK riskleri](/blog/satista-yapay-zeka-kvkk-riskleri) yazımızda detaylı ele aldık.
- **Ticari sır ifşası:** Fiyat listeleri, indirim marjları, müşteri sözleşmeleri ve pipeline verisi, yanlış araca girildiğinde kontrol edilemeyen bir yere gider.
- **Hatalı vaat:** Yapay zekanın yazdığı bir teklif metni, ürünün sahip olmadığı bir özelliği "mevcut" diye sunabilir. Müşteri bunu yazılı vaat olarak kabul eder.
- **Marka itibarı:** Ölçeklenmiş, kişiselleştirme hatalı yüzlerce e-posta (yanlış şirket adı, yanlış unvan, uydurma bir "son haberiniz") marka algısını hızla zedeler.
- **Tutarsız müşteri deneyimi:** Her temsilci farklı bir araçla, farklı tonda içerik ürettiğinde müşteri aynı şirketten çok farklı mesajlar alır.

Genel bir IT politikası bu senaryoların çoğunu öngörmez. Satış ekibi için yazılan politika ise "Bir prospect'in LinkedIn profilini yapay zekaya özetletebilir miyim?" gibi günlük sorulara doğrudan cevap verir.

## Yazmaya başlamadan önce mevcut durumu nasıl tespit edersiniz?

Politikayı masa başında, ekibin gerçekte ne yaptığını bilmeden yazarsanız ya kimsenin uymadığı bir belge ortaya çıkar ya da gerçek riskleri ıskalarsınız. İlk adım, kısa bir envanter çalışmasıdır.

### 1. Anonim bir kullanım anketi yapın

Ekibe 5-7 soruluk anonim bir anket gönderin. Anonimlik önemlidir; aksi halde kimse kişisel hesabıyla müşteri verisi işlediğini itiraf etmez. Örnek sorular:

- Hangi yapay zeka araçlarını iş için kullanıyorsunuz? (Kişisel ve kurumsal hesaplar dahil)
- Bu araçlara hangi tür bilgileri giriyorsunuz? (E-posta taslağı, müşteri adı, görüşme kaydı, fiyat bilgisi vb.)
- Haftada yaklaşık kaç saatinizi yapay zeka destekli işlere ayırıyorsunuz?
- Yapay zekanın en çok zaman kazandırdığı üç iş nedir?
- Bir yapay zeka çıktısının hatalı olduğunu fark ettiğiniz bir durum yaşadınız mı?

### 2. Otomasyonları ve entegrasyonları listeleyin

Satış operasyonu ekibiyle birlikte, CRM'e veya e-posta altyapısına bağlı tüm yapay zeka bileşenlerini çıkarın: Zapier, Make ya da n8n üzerinde çalışan iş akışları, CRM içindeki yapay zeka özellikleri, görüşme kayıt araçları, veri zenginleştirme servisleri. Her biri için "hangi veri giriyor, nereye gidiyor, kim sahibi" sorularını yanıtlayın.

### 3. Risk haritası çıkarın

Toplanan bilgiyi basit bir tabloya dökün: kullanım senaryosu, kullanılan araç, işlenen veri türü, risk seviyesi (düşük / orta / yüksek). On kişilik bir satış ekibinde genellikle 15-25 farklı kullanım senaryosu çıkar. Politikanızın iskeleti bu listeden oluşacak.

## Politikanın temel bölümleri nelerdir?

İyi bir satış yapay zeka politikası şu yedi bölümden oluşur. Her bölümü kısa tutun; ayrıntıları eklere ya da iç wiki sayfalarına taşıyabilirsiniz.

1. **Amaç ve kapsam:** Politikanın kimleri kapsadığı (SDR, AE, satış müdürleri, satış operasyonu, dış kaynaklı ekipler) ve hangi araç türlerine uygulandığı.
2. **Onaylı araçlar listesi:** Kullanımına izin verilen araçlar, hangi lisans türüyle kullanılacakları ve sorumlu kişi.
3. **Veri sınıflandırması:** Hangi verinin hangi araca girilebileceği.
4. **Kullanım senaryoları:** Serbest, onaya tabi ve yasak kullanımlar.
5. **İnsan onayı ve kalite kontrol:** Hangi çıktıların müşteriye gönderilmeden önce kontrol edilmesi gerektiği.
6. **Otomasyonlar ve yapay zeka ajanları:** Otonom çalışan sistemler için ek kurallar.
7. **Eğitim, denetim ve ihlal süreci:** Politikanın nasıl öğretileceği, nasıl kontrol edileceği ve ihlalde ne olacağı.

Şimdi bu bölümlerin en kritik olanlarını tek tek açalım.

## Hangi yapay zeka araçları onaylı olmalı?

Onaylı araç listesi, politikanın en çok başvurulan kısmıdır. Listeyi yaparken araçları üç gruba ayırmak işinizi kolaylaştırır:

- **Kurumsal lisanslı genel amaçlı asistanlar:** Kurumsal planlarda girilen verinin model eğitiminde kullanılmadığı sözleşmeyle garanti altına alınmış olmalıdır. Ücretsiz veya kişisel planlar bu güvenceyi genellikle vermez.
- **Satışa özel araçlar:** Görüşme kayıt ve özetleme araçları, e-posta dizisi platformları, veri zenginleştirme servisleri, CRM içi yapay zeka özellikleri.
- **Otomasyon platformları:** Yapay zeka modellerini iş akışlarına bağlayan araçlar.

Her araç için listede şu bilgiler yer almalı: aracın adı, lisans türü, izin verilen veri seviyesi, aracın "sahibi" olan kişi ve son gözden geçirme tarihi. Yeni bir araç eklemek isteyen temsilcinin izleyeceği talep sürecini de tanımlayın; örneğin bir form doldurup satış operasyonu ve IT'nin 5 iş günü içinde değerlendirmesi gibi.

Araçları değerlendirirken hangi kriterlere bakacağınızı netleştirmek için [satış için yapay zeka aracı seçerken dikkat edilecek 6 kriter](/blog/satis-icin-yapay-zeka-araci-secimi) yazımızdaki çerçeveyi politikaya ek olarak kullanabilirsiniz.

## Hangi veriler yapay zekaya girilebilir?

Politikanın kalbi veri sınıflandırmasıdır. Temsilcinin her seferinde "bunu yapıştırabilir miyim?" diye düşünmek yerine net bir kurala bakabilmesi gerekir. Dört seviyeli bir yapı satış ekipleri için iyi çalışır:

- **Seviye 1 – Kamuya açık bilgi:** Şirket web sitesindeki bilgiler, basın bültenleri, kamuya açık sektör raporları, genel ürün tanıtımları. **Tüm onaylı araçlara girilebilir.**
- **Seviye 2 – Dahili, kişisel veri içermeyen bilgi:** Satış senaryoları, itiraz karşılama dokümanları, anonimleştirilmiş görüşme notları, genel ICP tanımları. **Kurumsal lisanslı araçlara girilebilir.**
- **Seviye 3 – Kişisel ve müşteriye özel veri:** Prospect ve müşteri adları, iletişim bilgileri, görüşme kayıtları, CRM notları. **Yalnızca veri işleme sözleşmesi bulunan, açıkça onaylanmış araçlara girilebilir.**
- **Seviye 4 – Hassas ticari veri:** Özel fiyatlandırma ve indirim marjları, imzalı sözleşmeler, finansal tablolar, birleşme-satın alma bilgisi, şifreler ve API anahtarları. **Hiçbir genel amaçlı yapay zeka aracına girilemez.**

Somut bir örnek: Bir AE, rakip analizine hazırlanırken rakibin web sitesindeki fiyat sayfasını yapay zekaya özetletebilir (Seviye 1). Kendi şirketinin o müşteriye verdiği özel indirimli teklifi ise genel bir asistanla analiz edemez (Seviye 4). Kamuya açık veriyle yapılabilecek çalışmalar için [yapay zekayla B2B rakip analizi](/blog/yapay-zekayla-rakip-analizi-nasil-yapilir) yazımız iyi bir başlangıç noktasıdır.

Bir de **anonimleştirme kuralı** ekleyin: Seviye 3 veriyi Seviye 2'ye indirmenin yolu, kişi ve şirket adlarını "Müşteri A", "Karar verici 1" gibi etiketlerle değiştirmektir. Böylece temsilci, örneğin zor bir müzakere stratejisini yine yapay zekayla çalışabilir.

## Kullanım senaryoları nasıl sınıflandırılır?

Soyut kurallar yerine gerçek senaryolar üzerinden konuşmak, politikanın benimsenmesini ciddi şekilde artırır. "Trafik ışığı" modeli bunun için pratik bir yöntemdir.

### Yeşil: serbest kullanım

Onaylı araçlarla, ek izin gerekmeden yapılabilecek işler:

- Genel e-posta şablonlarının ve konu satırlarının taslağını oluşturmak
- Kamuya açık şirket bilgilerinden hesap araştırması yapmak
- Soğuk arama senaryosu ve itiraz yanıtı hazırlamak, rol yapma (role-play) pratiği yapmak
- Anonimleştirilmiş görüşme notlarından aksiyon listesi çıkarmak
- Dahili sunumlar ve raporlar için metin düzenlemek

### Sarı: onaya veya kontrole tabi kullanım

Yapılabilir, ancak belirli bir kontrol adımı gerektirir:

- Kişiselleştirilmiş soğuk e-postaların toplu üretimi: İlk 20 e-posta bir satış yöneticisi tarafından örneklem kontrolünden geçirilmeli. Bu sürecin nasıl kurulacağını [yapay zekayla soğuk e-posta yazma](/blog/yapay-zekayla-soguk-eposta-nasil-yazilir) rehberimizde adım adım anlattık.
- Teklif ve teknik doküman taslakları: Ürün, fiyat ve hukuki maddeler insan tarafından doğrulanmadan gönderilemez.
- Görüşme kayıtlarının otomatik özetlenmesi: Görüşme başında karşı tarafın kayıt konusunda bilgilendirilmesi zorunlu.
- LinkedIn mesajlarının ve içeriklerinin yapay zekayla üretilmesi: Kişisel profilden çıkan içerik, temsilcinin kendi sesini yansıtacak şekilde düzenlenmeli.

### Kırmızı: yasak kullanım

- Seviye 4 verinin herhangi bir genel asistana girilmesi
- Kişisel hesaplarla müşteri verisi işlenmesi
- Yapay zekanın ürettiği referans, vaka çalışması veya müşteri adının doğrulanmadan kullanılması
- Gerçek bir kişinin sesinin veya görüntüsünün izinsiz taklit edilmesi
- İnsan kontrolü olmadan sözleşme, fiyat ya da indirim taahhüdü içeren mesaj gönderilmesi
- Ticari ileti onayı olmayan kişilere otomatik mesaj gönderilmesi

Bu üç listeyi politikanın ilk sayfasına koyun. Ekibin yüzde doksanı politikanın geri kalanını okumasa bile bu sayfaya bakacaktır.

## İnsan onayı nerede zorunlu olmalı?

"Her şeyi bir insan kontrol etsin" demek kulağa güvenli gelir ama uygulanamaz; yapay zekanın kazandırdığı zamanı tamamen yok eder. Doğru yaklaşım, kontrolü riskle orantılı tutmaktır. Pratik bir çerçeve şöyle:

- **Tek tek kontrol:** Teklifler, sözleşme ekleri, fiyat içeren e-postalar, üst düzey yöneticilere (C-level) giden ilk mesajlar. Her çıktı gönderilmeden önce gözden geçirilir.
- **Örneklem kontrolü:** Toplu outbound e-postalar ve otomatik takip mesajları. Her yeni dizi için ilk 20 mesaj, ardından haftalık rastgele 10 mesaj kontrol edilir.
- **Sonradan denetim:** Dahili notlar, CRM alanlarının otomatik doldurulması, görüşme özetleri. Aylık rastgele kontrollerle kalite izlenir.

Teklif süreci, insan onayının en kritik olduğu alanlardan biridir. Yapay zekanın teklif hazırlığında hangi adımları hızlandırıp hangilerinde insan dokunuşunun şart olduğunu [yapay zekayla satış teklifi hazırlama](/blog/yapay-zekayla-satis-teklifi-nasil-hazirlanir) yazımızda örnekledik.

Politikaya ayrıca bir **doğrulama kontrol listesi** ekleyin. Müşteriye giden her yapay zeka destekli içerik için temsilci şu dört soruyu sormalı:

1. İçerikteki tüm olgular (şirket bilgisi, rakamlar, unvanlar) doğru mu?
2. Ürünümüzün yapamadığı bir şeyi vaat ediyor mu?
3. Ton, markamızın ve benim sesimin yansıması mı?
4. Alıcı bu iletişimi almaya yasal olarak uygun mu?

## Yapay zeka ajanları ve otomasyonlar için hangi ek kurallar gerekir?

Bir temsilcinin sohbet aracında taslak yazdırması ile CRM'e bağlı, yanıtları kendisi sınıflandırıp takip e-postası gönderen bir sistem arasında büyük fark vardır. İkincisinde hata, bir kişinin dikkatsizliğiyle sınırlı kalmaz; yüzlerce kişiye aynı anda yayılır. Bu nedenle otomasyonlar ve [satış yapay zeka ajanları](/blog/satis-yapay-zeka-ajani-nedir) için ayrı bir bölüm yazın.

Bu bölümde yer alması gereken kurallar:

- **Sahiplik:** Her otomasyonun adı belirli bir sorumlusu olmalı. "Satış operasyonu" değil, "Ayşe K." gibi bir kişi.
- **Yetki sınırları:** Ajanın neleri yapabileceği yazılı olmalı. Örneğin "Yanıtları sınıflandırabilir, CRM'de aşama güncelleyebilir; fiyat bilgisi içeren e-posta gönderemez."
- **Hacim limitleri:** Günlük gönderim sınırı belirleyin. Yeni bir dizi için ilk hafta günde 50 e-posta gibi kademeli bir artış hem itibar hem kalite kontrolü için güvenli bir başlangıçtır.
- **Acil durdurma:** Her otomasyonun tek tıkla durdurulabileceği bir mekanizma ve bunu kimin yapabileceği tanımlı olmalı.
- **Kayıt tutma:** Ajanın aldığı kararların ve gönderdiği mesajların loglanması zorunlu.
- **Test ortamı:** Yeni bir akış, gerçek müşterilere açılmadan önce iç ekip adresleriyle test edilmeli.

Otomasyon mimarisini kurarken strateji tarafında destek arıyorsanız, grubumuzun çatı şirketi [Corner Group'un strateji ve otomasyon danışmanlığı](https://cornergroup.co) bu tür yönetişim kurgularında da yardımcı olabilir.

## Müşteriye yapay zeka kullanımı açıklanmalı mı?

Bu, politikada mutlaka cevaplanması gereken bir sorudur. Genel kabul gören pratik şu yöndedir:

- **Açıklama gerekmez:** Temsilcinin yapay zekayı yazı yardımcısı olarak kullandığı, ancak içeriği kendisinin kontrol edip sahiplendiği e-postalar ve dokümanlar.
- **Açıklama gerekir:** Görüşmelerin yapay zekayla kaydedilip analiz edilmesi, müşterinin bir botla konuştuğu ama insanla konuştuğunu sanabileceği durumlar (sohbet botları, otomatik sesli aramalar).

Basit bir kural koyun: **Karşı taraf bir insanla konuştuğunu varsayıyorsa ve aslında bir yapay zekayla konuşuyorsa, bu açıkça belirtilmelidir.** Kayıt tutan görüşme asistanları için de görüşmenin başında kısa bir bilgilendirme cümlesi standart hale getirilmeli. Bu konuyu [satış görüşme notlarını yapay zekayla otomatikleştirme](/blog/satis-gorusme-notlari-yapay-zeka) üzerine yazdığımız rehberde de ele aldık.

## Politikayı 30 günde adım adım nasıl yazar ve devreye alırsınız?

Aşağıdaki plan, 5-30 kişilik bir B2B satış ekibi için gerçekçi bir takvimdir.

### 1. Hafta: Envanter ve paydaşlar

- Anonim anketi gönderin, 3-4 gün içinde yanıtları toplayın.
- Otomasyon ve entegrasyon listesini satış operasyonuyla çıkarın.
- Politikanın sahibini belirleyin (genellikle satış operasyonu veya RevOps yöneticisi).
- Hukuk/KVKK sorumlusu ve IT'den birer kişiyi gözden geçirme ekibine dahil edin.

### 2. Hafta: İlk taslak

- Yukarıdaki yedi bölümü içeren, 2-4 sayfalık bir taslak yazın.
- Trafik ışığı listesini anketteki gerçek senaryolardan oluşturun.
- Onaylı araç listesini ve veri seviyelerini netleştirin.

### 3. Hafta: Geri bildirim ve test

- Taslağı 2-3 temsilciyle (bir SDR, bir AE, bir satış müdürü) paylaşın. "Bu kurallarla işinizi yapabilir misiniz?" diye sorun.
- Uygulanamaz bulunan maddeleri revize edin. Kullanılamayan bir politika, hiç politika olmamasından daha kötüdür; çünkü gizli kullanımı teşvik eder.
- Hukuk ve IT onayını alın.

### 4. Hafta: Yayın ve eğitim

- 45 dakikalık bir ekip oturumu düzenleyin: 15 dakika kurallar, 20 dakika gerçek senaryolar üzerinden alıştırma, 10 dakika soru-cevap.
- Politikayı tek bir erişilebilir yerde yayınlayın (iç wiki, ortak sürücü).
- Her temsilciden okuduğunu ve anladığını onaylamasını isteyin.
- Politikayı yeni temsilci onboarding sürecine ekleyin; [90 günlük satış temsilcisi onboarding planı](/blog/yeni-satis-temsilcisi-onboarding-plani-90-gun) kuruyorsanız ilk haftaya yerleştirmek idealdir.

## Örnek politika maddeleri

Taslağınıza doğrudan uyarlayabileceğiniz örnek maddeler:

- "Satış ekibi, yalnızca Ek-1'deki onaylı araç listesinde yer alan yapay zeka araçlarını iş amacıyla kullanır. Kişisel hesaplar iş verisi işlemek için kullanılamaz."
- "Seviye 3 (kişisel ve müşteriye özel) veriler, yalnızca veri işleme sözleşmesi bulunan araçlara girilebilir. Diğer araçlarda bu veriler anonimleştirilerek kullanılır."
- "Fiyat, indirim, teslim süresi veya sözleşme şartı içeren hiçbir yapay zeka çıktısı, sorumlu temsilci tarafından doğrulanmadan müşteriye gönderilemez."
- "Yeni bir otomatik e-posta dizisi, ilk 20 mesajı satış yöneticisi tarafından onaylanmadan tam hacimde çalıştırılamaz."
- "Görüşme kayıt ve analiz araçları kullanıldığında, karşı taraf görüşmenin başında bilgilendirilir."
- "Yapay zeka çıktısında hata veya uygunsuz içerik fark eden çalışan, durumu 24 saat içinde politika sahibine bildirir. Bildirim yapan çalışana yaptırım uygulanmaz."
- "Bu politika her 6 ayda bir veya yeni bir araç eklendiğinde gözden geçirilir."

Son iki madde özellikle önemlidir. Hata bildirimini cezasız kılmak, sorunların saklanmak yerine erkenden yüzeye çıkmasını sağlar. Altı aylık gözden geçirme ise politikanın, hızla değişen araç ekosisteminin gerisinde kalmasını önler.

## Politikanın işe yarayıp yaramadığını nasıl ölçersiniz?

Politika bir kez yazılıp unutulursa işlevini kaybeder. Takip edilebilecek basit göstergeler:

- **Onay oranı:** Politikayı okuyup onaylayan çalışan yüzdesi. Hedef: yüzde 100.
- **Gölge kullanım:** Altı ayda bir tekrarlanan anonim ankette onaysız araç kullandığını belirten kişi sayısı. Bu sayının düşmesi beklenir.
- **Kalite kontrol bulguları:** Örneklem kontrollerinde tespit edilen hatalı e-posta veya doküman oranı.
- **Olay sayısı:** Bildirilen yapay zeka kaynaklı hata ve ihlallerin sayısı ile çözüm süresi.
- **Verimlilik etkisi:** Politikanın yapay zeka kullanımını öldürmediğinden emin olmak için temsilci başına aktivite, yanıt oranı ve toplantı sayısı gibi metrikler. Bu metrikleri nasıl kurgulayacağınız için [satış ekibi verimliliği KPI rehberimize](/blog/satis-ekibi-verimlilik-kpi-rehberi) göz atabilirsiniz.

Son gösterge kritik: Politikadan sonra verimlilik düşüyorsa, kurallar fazla katı demektir ve ekip ya yavaşlar ya da politikayı yok saymaya başlar.

## En sık yapılan hatalar nelerdir?

- **Hukuk dilinde yazmak:** Temsilcinin anlamadığı bir metin uygulanmaz. Cümleleri kısa, örnekleri somut tutun.
- **Her şeyi yasaklamak:** Toptan yasak, ekibi kişisel hesaplara iter ve riski görünmez hale getirir.
- **Araç listesini güncellememek:** Yeni araçlar her ay çıkıyor. Talep süreci yoksa ekip kendi kararını verir.
- **Otomasyonları kapsam dışı bırakmak:** En büyük hasarı tek bir temsilci değil, kontrolsüz çalışan bir iş akışı yaratır.
- **Eğitimi atlamak:** Politikayı sadece e-postayla göndermek yeterli değildir; senaryo bazlı bir oturum, anlaşılmayı belirgin şekilde artırır.
- **Sahipsiz bırakmak:** Politikanın adı belirli bir sahibi yoksa, ilk soru geldiğinde kimse cevap vermez.

## Sık sorulan sorular

### Satış ekibi yapay zeka politikası ne kadar uzun olmalı?

İdeal uzunluk 2-4 sayfadır. Onaylı araç listesi, veri seviyeleri ve trafik ışığı senaryoları ana metinde yer almalı; teknik ayrıntılar ve uzun örnekler eklere taşınmalıdır. Temsilcinin politikayı 10 dakikada okuyabilmesi hedeflenmelidir.

### Politikayı kim yazmalı?

Politikanın sahibi genellikle satış operasyonu veya RevOps yöneticisidir. Ancak taslak, hukuk veya KVKK sorumlusu, IT ve sahadan en az iki temsilcinin görüşüyle şekillenmelidir. Sahadan geri bildirim alınmadan yazılan politikalar genellikle uygulanamaz kalır.

### Ücretsiz yapay zeka araçları tamamen yasaklanmalı mı?

Tamamen yasaklamak yerine kullanım alanını sınırlamak daha gerçekçidir. Ücretsiz araçlar yalnızca kamuya açık (Seviye 1) bilgilerle kullanılabilir; müşteri verisi, iç dokümanlar ve ticari bilgiler için kurumsal lisanslı araçlar zorunlu tutulmalıdır.

### Politika ne sıklıkla güncellenmeli?

En az altı ayda bir düzenli gözden geçirme yapılmalıdır. Bunun yanında yeni bir araç onaylandığında, önemli bir otomasyon devreye alındığında veya bir ihlal yaşandığında politika ara güncellemeyle revize edilmelidir.

## Sonuç

Satış ekibi için yapay zeka kullanım politikası, ekibi frenlemek için değil, hızlandırmak için yazılır. Hangi aracın onaylı olduğu, hangi verinin nereye girebileceği, hangi çıktının insan kontrolünden geçmesi gerektiği ve otomasyonların hangi sınırlar içinde çalışacağı netleştiğinde, temsilciler tereddüt etmeden yapay zekadan faydalanır ve şirket de görünmez risklerden korunur. Envanterle başlayın, kısa ve senaryo odaklı bir taslak yazın, sahadan geri bildirim alın ve politikayı düzenli olarak güncelleyin.

Yapay zeka destekli satış otomasyonlarınızı güvenli ve ölçeklenebilir bir şekilde kurmak, mevcut iş akışlarınızı politikayla uyumlu hale getirmek istiyorsanız Sales Corner ekibi olarak yardımcı olmaktan memnuniyet duyarız. İhtiyaçlarınızı konuşmak için [bizimle bir görüşme planlayın](/iletisim).
