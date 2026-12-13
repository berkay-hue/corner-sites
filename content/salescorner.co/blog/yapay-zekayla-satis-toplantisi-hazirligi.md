---
title: "Yapay Zekayla Satış Toplantısı Hazırlığı: Adım Adım"
description: "Satış toplantısı öncesi müşteri şirketini ve karar vericileri yapay zekayla nasıl hızlı araştıracağınızı ve brifing notu çıkaracağınızı gösteriyoruz."
date: "2026-12-13"
category: "Yapay Zeka"
image: "https://images.pexels.com/photos/669619/pexels-photo-669619.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Yapay Zekayla Satış Toplantısı Hazırlığı: Adım Adım"
alt: "ai-sales-meeting-preparation"
---

Yapay zekayla satış toplantısı hazırlığı, toplantıdan önce müşteri şirketini, katılımcıları, CRM geçmişini ve olası itirazları bir dil modeline sistematik olarak analiz ettirip tek sayfalık bir brifing hâline getirmektir. Doğru kurulduğunda, saatlerce süren manuel araştırmayı 10-15 dakikalık bir kontrol işine indirir. Temsilci de toplantıya daha iyi sorular, net bir hipotez ve önceden düşünülmüş itiraz yanıtlarıyla girer.

Bu yazıda süreci sekiz adıma bölüyoruz. Her adım için hangi veriyi toplamanız gerektiğini, yapay zekaya nasıl talimat vereceğinizi ve çıktıyı nasıl kontrol edeceğinizi anlatıyoruz. Yazının sonunda süreci takvim tetikleyicisiyle otomatik çalışan bir iş akışına nasıl çevireceğinizi ve hangi hatalardan kaçınmanız gerektiğini de bulacaksınız. Hedefimiz "ChatGPT'ye şirketi sor" seviyesinin ötesine geçip tekrarlanabilir, ekip genelinde standart bir hazırlık sistemi kurmak.

## Yapay zekayla toplantı hazırlığı neden fark yaratır?

B2B satışta toplantı en pahalı kaynaktır. Bir toplantıyı almak için haftalarca outbound yapılır, onlarca e-posta gönderilir, aramalar edilir. Buna rağmen birçok temsilci toplantıya şirketin web sitesine beş dakika göz atıp girer. Sonuç tanıdıktır: ilk 15 dakika müşterinin zaten herkese anlattığı temel bilgileri sormakla geçer, karar verici sıkılır, ikinci toplantı gelmez.

Manuel hazırlık yapan temsilcinin işi de kolay değildir. Tipik bir hazırlık şunları içerir:

- Şirketin web sitesini, ürünlerini ve hedef pazarını incelemek
- Son haberleri, yatırım ya da büyüme sinyallerini taramak
- Katılımcıların LinkedIn profillerine, rollerine ve geçmişlerine bakmak
- CRM'deki önceki e-postaları, notları ve görüşmeleri okumak
- Rakip ürün kullanıp kullanmadıklarını anlamaya çalışmak
- Soru listesi ve gündem hazırlamak

Bunları düzgün yapmak toplantı başına 45-90 dakika sürebilir. Haftada 10-15 toplantı yapan bir temsilci için bu, haftanın neredeyse bir gününe denk gelir. Yapay zeka bu sürenin büyük kısmını üstlenir. Bilgiyi toplamak, özetlemek ve yapılandırmak modelin işidir. Temsilci ise yalnızca doğrulama ve strateji kısmına odaklanır.

Asıl kazanç zamandan da büyüktür: **standartlaşma**. Her temsilcinin kendi tarzında hazırlandığı bir ekipte kalite dalgalanır. Yapay zeka destekli bir şablon kullandığınızda en deneyimsiz temsilci bile en iyi temsilcinin hazırlık seviyesine yaklaşır.

## Başlamadan önce: hangi veri ve araçlar gerekir?

Yapay zeka, ona verdiğiniz bağlam kadar iyi sonuç üretir. Hazırlık sistemini kurmadan önce dört veri kaynağını netleştirin:

1. **Firmografik veri:** Şirketin sektörü, çalışan sayısı, merkezi, büyüme sinyalleri, kullandığı teknolojiler. Bu veriyi zenginleştirme araçlarından çekebilirsiniz. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) şirket ve kişi bazında firmografik ve iletişim verisi sunar.
2. **Kişi verisi:** Katılımcıların unvanı, departmanı, şirketteki kıdemi ve önceki rolleri.
3. **İç veri:** CRM'deki fırsat kaydı, e-posta yazışmaları, önceki toplantı notları ve kayıtlar.
4. **Kendi satış materyalleriniz:** İdeal müşteri profiliniz (ICP), değer önerileriniz, vaka çalışmalarınız, sık karşılaşılan itirazlar ve yanıtları.

Araç tarafında üç katman yeterlidir: bir büyük dil modeli (ChatGPT, Claude, Gemini veya kurumsal bir sürüm), bir veri kaynağı (CRM ve zenginleştirme aracı) ve isterseniz ikisini birbirine bağlayan bir otomasyon aracı. Hangi modeli seçeceğinize karar verirken veri güvenliği şartlarını mutlaka inceleyin. Müşteri verisini harici bir modele gönderiyorsanız [satışta yapay zeka kullanırken KVKK riskleri](/blog/satista-yapay-zeka-kvkk-riskleri) konusunu önceden ekibinizle konuşmanız gerekir.

## Adım 1: Toplantının amacını ve aşamasını netleştirin

Yapay zekaya "bu şirket hakkında bilgi ver" demek, genel ve işe yaramayan bir özet üretir. İlk adım, modele toplantının bağlamını vermektir:

- Toplantı hangi aşamada? (İlk keşif, demo, teklif sunumu, müzakere, yenileme)
- Toplantıdan beklenen somut sonuç nedir? (İkinci toplantı, teknik ekiple görüşme, pilot onayı)
- Toplantıyı kim talep etti ve nasıl ulaşıldı? (Outbound e-posta, fuar, referans, inbound form)

Bu üç bilgi, hazırlığın odağını tamamen değiştirir. İlk keşif toplantısında modelin şirketin acı noktalarına dair hipotezler üretmesi gerekir. Teklif toplantısında ise bütçe, karar süreci ve itirazlar ön plana çıkar.

**Örnek bağlam talimatı:**

> "Sen deneyimli bir B2B satış danışmanısın. Yarın saat 14:00'te 30 dakikalık ilk keşif toplantım var. Toplantı, soğuk e-posta dizimize verilen olumlu yanıtla alındı. Hedefim, müşterinin mevcut lead generation sürecini anlamak ve teknik ekiple ikinci bir toplantı planlamak. Aşağıdaki bilgileri kullanarak hazırlık yapmama yardım et."

Bu girişi bir şablon olarak kaydedin. Her toplantıda yalnızca değişken alanları doldurursunuz.

## Adım 2: Şirket araştırmasını yapay zekaya yaptırın

İkinci adım şirketi anlamaktır. Buradaki kritik nokta, modelin kendi bilgisine değil, sizin verdiğiniz kaynaklara dayanmasını sağlamaktır. Dil modelleri eski veya yanlış bilgi üretebilir. Bu yüzden şirketin web sitesindeki "hakkımızda", ürün ve kariyer sayfalarını, varsa son basın bültenlerini ve zenginleştirme aracından gelen firmografik veriyi modele metin olarak verin.

**Örnek talimat:**

> "Aşağıdaki metinlere dayanarak şirketi analiz et. Sadece verdiğim bilgileri kullan; emin olmadığın noktaları 'doğrulanmalı' diye işaretle. Şu başlıklarla yanıt ver:
> 1. Şirket ne yapıyor, kime satıyor? (2-3 cümle)
> 2. İş modeli ve muhtemel gelir kaynakları
> 3. Büyüme sinyalleri (yeni ofis, işe alımlar, yeni ürün, yatırım)
> 4. Bizim çözümümüzle ilgili olabilecek 3 olası sorun alanı
> 5. Toplantıda değinilebilecek güncel bir gelişme"

Kariyer sayfası çoğu zaman en değerli kaynaktır. Örneğin bir şirket aynı anda üç satış geliştirme temsilcisi (SDR) ilanı açtıysa outbound kapasitesini büyütmeye çalıştığı tahmin edilebilir. Bu, satış otomasyonu konuşmak için güçlü bir giriş noktasıdır. Yapay zeka bu tür sinyalleri sizin yerinize yakalar ve yorumlar.

Rakip tarafını derinlemesine incelemek istiyorsanız aynı yaklaşımı genişletebilirsiniz. [Yapay zekayla rakip analizi](/blog/yapay-zekayla-rakip-analizi-nasil-yapilir) rehberindeki çerçeve, müşterinin hangi alternatifleri değerlendirdiğini tahmin etmek için de kullanılabilir.

## Adım 3: Katılımcıların profilini çıkarın

Toplantıya kimin katılacağını bilmek, ne söyleyeceğinizi belirler. Bir satış direktörü pipeline büyümesi ve kota ile ilgilenir. Bir operasyon yöneticisi entegrasyon ve iş yükünü sorar. Bir CFO ise maliyet ve geri dönüş süresine odaklanır.

Her katılımcı için modele şu bilgileri verin: unvan, departman, şirketteki süresi, önceki şirketleri ve rolleri, varsa paylaştığı içeriklerin özeti. Ardından şunu isteyin:

> "Her katılımcı için şunları çıkar: muhtemel öncelikleri, ölçüldüğü metrikler, bizim çözümümüze dair muhtemel kaygısı ve bu kişiye sorulacak en iyi açılış sorusu."

**Somut bir örnek:** Katılımcılardan biri 8 ay önce şirkete katılmış bir satış operasyonları müdürü olsun. Model, yeni gelen yöneticilerin genellikle ilk yılında görünür iyileştirmeler yapmak istediğini, mevcut araç setini sorguladığını ve hızlı sonuç veren projelere öncelik verdiğini not edebilir. Bu durumda önerilen açılış sorusu şöyle olabilir: "Göreve başladığınızdan beri satış operasyonlarında en çok hangi darboğazla uğraşıyorsunuz?"

Kişinin LinkedIn'de ne paylaştığı da güçlü bir ipucudur. Sık içerik üreten bir yöneticinin hangi konulara değindiğini bilmek, toplantıda doğal bir ortak zemin yaratır. Kendi ekibinizin LinkedIn görünürlüğünü de bu sürecin parçası olarak düşünüyorsanız, [B2B LinkedIn yönetimi konusunda Social Media Corner](https://socialmediacorner.co) destek sağlayabilir. Çünkü müşteri de sizi toplantıdan önce aynı şekilde araştırır.

## Adım 4: CRM geçmişini ve önceki görüşmeleri özetleyin

İlk toplantı değilse en kritik bağlam sizin kendi verinizdir. Temsilcilerin en sık yaptığı hata, üç hafta önceki görüşmede müşterinin söylediği önemli bir detayı unutmaktır. Müşteri bunu fark eder ve güven zedelenir.

CRM'deki fırsat kaydını, e-posta yazışmalarını ve önceki toplantı notlarını modele verin. Ardından şu yapıyı isteyin:

- **Şimdiye kadar ne konuşuldu:** Kronolojik, madde madde özet
- **Müşterinin dile getirdiği sorunlar:** Mümkünse kendi cümleleriyle
- **Verilen sözler:** Bizim tarafımızdan gönderilecek dokümanlar, yapılacak demolar
- **Açık sorular:** Henüz yanıtlanmamış konular (bütçe, karar süreci, zaman çizelgesi)
- **Risk sinyalleri:** Yanıt süresinin uzaması, katılımcıların değişmesi, yeni rakip adı geçmesi

Bu adımın verimi, notlarınızın kalitesine bağlıdır. Görüşme notlarını düzenli ve yapılandırılmış biçimde tutmuyorsanız hazırlık sistemi zayıf kalır. [Satış görüşme notlarını yapay zekayla otomatikleştirme](/blog/satis-gorusme-notlari-yapay-zeka) rehberinde anlattığımız kayıt ve özet düzeni, bu adımı neredeyse kendiliğinden işler hâle getirir.

## Adım 5: Hipotez ve keşif soruları üretin

İyi bir satış toplantısı soru listesiyle değil, hipotezle başlar. Hipotez, "Bu şirketin şu sorunu yaşadığını düşünüyorum, çünkü şu sinyalleri gördüm" demektir. Toplantının amacı da bu hipotezi doğrulamak ya da çürütmektir.

Önceki adımlardaki çıktıları birleştirip modelden şunu isteyin:

> "Yukarıdaki şirket, katılımcı ve geçmiş bilgilerine dayanarak 3 iş hipotezi yaz. Her hipotez için: dayandığı sinyal, doğrulamak için sorulacak 2 açık uçlu soru ve hipotez doğruysa öne çıkarılacak değer önerimiz."

**Örnek çıktı:**

- **Hipotez:** Şirket yeni SDR'lar işe alıyor ama lead listesi hazırlama süreci manuel. Yeni temsilcilerin verimliliği bu yüzden düşük kalacak.
- **Sinyal:** Kariyer sayfasında 3 SDR ilanı, ilanlarda "lead araştırması" sorumluluk olarak yazılmış.
- **Sorular:** "Yeni temsilcileriniz günlerinin ne kadarını prospect araştırmasına ayırıyor?" ve "Şu an bir temsilcinin ilk toplantısını alması ortalama ne kadar sürüyor?"
- **Değer önerisi:** Liste oluşturma ve zenginleştirmenin otomatikleştirilmesiyle temsilcinin zamanını konuşmaya ayırması.

Burada yapay zekadan **açık uçlu** soru istemeye dikkat edin. "Lead generation'da sorun yaşıyor musunuz?" gibi evet-hayır soruları toplantıyı öldürür. Model genellikle iyi açık uçlu sorular üretir ama ilk taslağı mutlaka elden geçirin ve şirkete özgü hâle getirin.

Satış metodolojisi kullanıyorsanız (MEDDIC, BANT, SPIN gibi) bunu talimata ekleyin. "Soruları MEDDIC çerçevesindeki eksik alanları dolduracak şekilde üret" dediğinizde model, CRM'de boş kalan karar kriteri ya da ekonomik alıcı gibi alanlara odaklanır.

## Adım 6: İtirazları ve rakip senaryolarını önceden çalışın

Toplantıda sizi en çok zorlayacak şey beklenmedik itirazlardır. Yapay zeka, şirketin profilinden yola çıkarak muhtemel itirazları önceden listeleyebilir:

> "Bu şirketin ve katılımcıların profiline göre toplantıda gelebilecek en olası 5 itirazı yaz. Her biri için kısa, savunmaya geçmeyen bir yanıt ve yanıttan sonra sorulacak bir soru öner."

Tipik itiraz örnekleri:

- "Şu an benzer bir araç kullanıyoruz."
- "Bu çeyrek bütçemiz yok."
- "Ekibimiz yeni bir aracı öğrenmeye zaman ayıramaz."
- "Verilerimizin dışarı çıkmasından endişe ediyoruz."
- "Daha önce otomasyon denedik, işe yaramadı."

Bir adım daha ileri gitmek isterseniz itirazları yapay zekayla canlı olarak prova edebilirsiniz. Modele müşterinin satış direktörü rolünü verin, toplantıyı 10 dakikalık bir simülasyon olarak oynayın. Özellikle yeni temsilciler için bu prova, gerçek toplantıdaki gerginliği ciddi ölçüde azaltır. Bu yöntemi sistematik bir eğitime dönüştürmek için [yapay zekayla satış rol oynama eğitimi](/blog/yapay-zekayla-satis-rol-oynama-egitimi) rehberimize göz atabilirsiniz.

## Adım 7: Tek sayfalık toplantı brifingini oluşturun

Bütün çıktılar tek bir dokümanda birleşmelidir. Temsilcinin toplantıdan 10 dakika önce okuyabileceği, bir ekrana sığan bir brifing hedefleyin. Uzun raporlar okunmaz.

**Önerilen brifing şablonu:**

1. **Toplantı özeti:** Tarih, süre, aşama, hedef sonuç (1 satır)
2. **Şirket bir bakışta:** Ne yapıyor, büyüklük, kritik bir güncel gelişme (3 madde)
3. **Katılımcılar:** İsim, rol, muhtemel öncelik, açılış sorusu (kişi başına 1-2 satır)
4. **Şimdiye kadar:** Önceki görüşmelerden en önemli 3 nokta ve verilen sözler
5. **Hipotezler:** En güçlü 2 hipotez ve doğrulama soruları
6. **Olası itirazlar:** İlk 3 itiraz ve kısa yanıtlar
7. **Önerilen gündem:** 30 dakikalık toplantı için dakika dakika akış
8. **Sonraki adım önerisi:** Toplantı sonunda istenecek somut taahhüt

**Örnek gündem akışı (30 dakika):**

- 0-3 dk: Tanışma ve gündem onayı
- 3-15 dk: Keşif soruları ve hipotez doğrulama
- 15-23 dk: İlgili kullanım senaryosu ve kısa değer anlatımı
- 23-27 dk: Sorular ve itirazlar
- 27-30 dk: Sonraki adım ve takvimleme

Modelden brifingi bu şablona birebir uygun üretmesini isteyin ve şablonu her seferinde aynı tutun. Temsilciler aynı formatı her toplantıda gördüğünde bilgiye çok daha hızlı ulaşır.

## Adım 8: Toplantı sonrası döngüyü kapatın

Hazırlık sistemi, toplantı bittiğinde tamamlanmış olmaz. Toplantıdan sonra üç şey yapılmalıdır:

1. **Hipotezleri güncelleyin:** Hangi hipotez doğrulandı, hangisi çürüdü? Bu bilgi bir sonraki toplantının hazırlığına girdi olur.
2. **CRM'i güncelleyin:** Görüşme özeti, yeni katılımcılar, karar süreci bilgisi ve bir sonraki adım CRM'e işlenmelidir. Yapay zeka transkriptten bu alanları otomatik doldurabilir.
3. **Takip e-postasını hazırlayın:** Müşterinin kendi kelimeleriyle ifade ettiği sorunlara atıf yapan bir takip e-postası, standart bir "görüşme için teşekkürler" e-postasından çok daha etkilidir.

Toplantı teklif aşamasına ilerlediyse aynı bağlamı kullanmaya devam edin. Keşif toplantısında topladığınız sorunlar, hedefler ve katılımcı öncelikleri teklifin omurgasını oluşturur. Bu geçişi nasıl yapacağınızı [yapay zekayla satış teklifi hazırlama](/blog/yapay-zekayla-satis-teklifi-nasil-hazirlanir) rehberinde adım adım anlattık.

## Süreci nasıl otomatikleştirirsiniz?

Yukarıdaki sekiz adımı manuel olarak, kopyala-yapıştırla yapmak bile ciddi zaman kazandırır. Asıl verim ise süreci otomatik bir iş akışına çevirdiğinizde gelir. Tipik bir kurulum şöyle çalışır:

1. **Tetikleyici:** Takviminize harici katılımcılı bir toplantı eklendiğinde ya da toplantıdan 24 saat önce iş akışı başlar.
2. **Veri toplama:** Katılımcıların e-posta alan adından şirket belirlenir. CRM'den fırsat kaydı ve geçmiş notlar, zenginleştirme aracından firmografik ve kişi verisi çekilir.
3. **Web verisi:** Şirketin web sitesinden ilgili sayfalar alınır.
4. **Yapay zeka işlemi:** Tüm veri, standart talimat şablonuyla dil modeline gönderilir ve brifing üretilir.
5. **Teslimat:** Brifing temsilciye Slack, Teams veya e-posta ile iletilir, ayrıca CRM'deki fırsat kaydına not olarak eklenir.

Bu tür bir akış genellikle n8n, Make veya Zapier gibi otomasyon araçlarıyla, birkaç gün içinde kurulabilir. Kurulumun en uzun süren kısmı teknik değildir. Talimat şablonunu ekibinizin satış yaklaşımına göre ince ayarlamak birkaç hafta sürebilir. İlk iki-üç hafta boyunca temsilcilerden brifinglerle ilgili geri bildirim toplayın ve talimatı buna göre güncelleyin.

Bu noktada toplantı hazırlığı, daha geniş bir yapay zeka ajanı mimarisinin parçası hâline gelebilir. Aynı ajan, toplantı öncesi brifingi, toplantı sonrası CRM güncellemesini ve takip e-postası taslağını uçtan uca yönetebilir.

## Hangi hatalardan kaçınmalı?

Yapay zekayla toplantı hazırlığında en sık karşılaşılan hatalar şunlardır:

- **Modelin kendi bilgisine güvenmek:** Dil modelleri şirketler hakkında eski veya tamamen uydurma bilgi üretebilir. Her zaman kaynak metni siz verin ve "sadece verdiğim bilgileri kullan" talimatını ekleyin.
- **Doğrulamadan toplantıya girmek:** Brifingdeki bir rakamın ya da haberin yanlış çıkması, toplantıda ciddi güven kaybına yol açar. Kritik bilgileri birkaç dakikada kontrol edin.
- **Aşırı uzun brifingler:** Beş sayfalık bir rapor toplantıdan önce okunmaz. Tek sayfa kuralına sadık kalın.
- **Hazırlığı senaryoya çevirmek:** Brifing bir rehberdir, okunacak bir metin değil. Müşteri beklenmedik bir yöne giderse hipotezlerinizi bırakıp dinlemeye geçin.
- **Kişisel veriyi kontrolsüz paylaşmak:** Müşteri e-postalarını ve görüşme kayıtlarını, veri işleme şartlarını incelemediğiniz bir araca yüklemeyin. Ekip genelinde net bir kullanım politikası belirleyin.
- **Aşırı kişiselleştirme:** Katılımcının özel hayatına dair bilgileri toplantıda kullanmak rahatsız edicidir. İş rolü, şirket ve profesyonel paylaşımlarla sınırlı kalın.

## Ne kadar zaman kazandırır ve maliyeti nedir?

Kesin rakamlar ekipten ekibe değişir ama basit bir hesap yapmak mümkündür. Toplantı başına manuel hazırlığın 60 dakika, yapay zeka destekli hazırlığın 15 dakika sürdüğünü varsayalım. Haftada 12 toplantı yapan bir temsilci için bu, haftada yaklaşık 9 saat demektir. Beş kişilik bir ekipte haftada 45 saate, yani kabaca bir tam zamanlı çalışanın haftalık mesaisine denk gelir.

Maliyet tarafında üç kalem vardır:

- **Dil modeli aboneliği veya API kullanımı:** Kullanıcı başı aylık abonelikler ya da kullanım bazlı API ücretleri. Brifing üretimi metin yoğun olsa da toplantı başına maliyet genellikle düşüktür.
- **Veri ve zenginleştirme aracı:** Çoğu ekip zaten bir prospecting aracı kullanıyordur. Mevcut aracın kredileri çoğu zaman yeterlidir.
- **Otomasyon kurulumu:** Kendiniz kuruyorsanız iç zaman, dışarıdan destek alıyorsanız tek seferlik bir kurulum bedeli.

Zaman kazancının ötesinde, daha iyi hazırlanmış toplantıların ikinci toplantıya dönüşme oranının yükselmesi asıl getiriyi oluşturur. Bu oranı kurulumdan önce ve sonra ölçün. Böylece yatırımın karşılığını somut olarak görebilirsiniz.

Toplantı hazırlığını iyileştirmek, ancak takviminizde yeterli toplantı varsa anlam taşır. Pipeline'ın üst kısmı zayıfsa önce oraya odaklanmak gerekebilir. B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti sunan SAAS Corner](https://saascorner.co), toplantı akışını düzenli hâle getirmek isteyen ekiplerle çalışır.

## Sık sorulan sorular

### Satış toplantısı hazırlığı için hangi yapay zeka aracı en iyisidir?

Tek bir "en iyi" araç yoktur. ChatGPT, Claude veya Gemini gibi güçlü dil modellerinin hepsi bu iş için yeterlidir. Belirleyici olan, modele hangi veriyi verdiğiniz, talimat şablonunuzun ne kadar net olduğu ve aracın veri güvenliği şartlarının şirketinizin politikalarına uyup uymadığıdır.

### Yapay zekanın ürettiği şirket bilgilerine güvenebilir miyim?

Modelin kendi hafızasına dayanan bilgilere doğrudan güvenmemelisiniz. Çünkü bu bilgiler eski ya da hatalı olabilir. En güvenli yöntem, web sitesi, CRM kaydı ve zenginleştirme verisi gibi kaynakları modele kendiniz vermek, "sadece bu bilgileri kullan" talimatı eklemek ve kritik rakamları toplantıdan önce kontrol etmektir.

### Toplantı hazırlığını tamamen otomatik hâle getirmek mümkün mü?

Veri toplama, özetleme ve brifing oluşturma kısmı takvim tetikleyicili bir iş akışıyla tamamen otomatikleştirilebilir. Ancak hipotezlerin değerlendirilmesi, bilgilerin doğrulanması ve toplantı stratejisinin belirlenmesi temsilcinin işi olarak kalmalıdır. İdeal hedef sıfır insan müdahalesi değil, temsilcinin hazırlığa 10-15 dakika ayırmasıdır.

### Müşteri verilerini yapay zekaya vermek KVKK açısından sorun yaratır mı?

Kişisel veri içeren e-postaları, notları veya kayıtları harici bir modele göndermek KVKK kapsamında değerlendirilmesi gereken bir veri aktarımıdır. Verinin nerede işlendiğini, saklanıp saklanmadığını ve model eğitiminde kullanılıp kullanılmadığını kontrol edin. Gerekirse kurumsal sürümleri tercih edin ve hukuk ekibinizle birlikte net bir kullanım politikası oluşturun.

## Sonuç

Yapay zekayla satış toplantısı hazırlığı, temsilcinin araştırmaya harcadığı zamanı stratejiye ve dinlemeye ayırmasını sağlar. Toplantının amacını netleştirmek, şirketi ve katılımcıları analiz etmek, CRM geçmişini özetlemek, hipotez kurmak, itirazları önceden çalışmak ve her şeyi tek sayfalık bir brifinge dökmek, ekibin her toplantıya aynı kalitede girmesini sağlar. Bu süreci bir takvim tetikleyicisine bağladığınızda hazırlık, kimsenin hatırlamasına gerek kalmadan kendiliğinden işleyen bir sisteme dönüşür.

Başlamak için büyük bir yatırım gerekmez. Bu yazıdaki şablonla bir hafta boyunca manuel deneme yapın, temsilcilerinizin geri bildirimini toplayın, ardından otomasyona geçin. Toplantı hazırlığı, CRM entegrasyonu ve yapay zeka destekli satış iş akışlarını ekibinize özel kurmak isterseniz, [Sales Corner ile bir görüşme planlayın](/iletisim) ve sürecinizi birlikte tasarlayalım.
