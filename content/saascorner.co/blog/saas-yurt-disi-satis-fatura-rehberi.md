---
title: "SaaS Yurt Dışı Satış: Hizmet İhracı ve Fatura Rehberi"
description: "Türkiye'den yurt dışındaki müşterilere SaaS satarken hizmet ihracı istisnası, fatura türü, KDV ve döviz tahsilatı adımlarını sade bir dille anlatıyoruz."
date: "2027-01-01"
category: "SaaS Büyüme"
image: "https://images.pexels.com/photos/7245797/pexels-photo-7245797.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "SaaS Yurt Dışı Satış: Hizmet İhracı ve Fatura Rehberi"
alt: "saas-international-sales-service-export-invoicing"
---

**Türkiye'deki bir SaaS şirketinin yurt dışındaki müşteriye yazılım aboneliği satması, şartları sağlandığında "hizmet ihracı" sayılır. Bu durumda fatura KDV'siz düzenlenir (KDV Kanunu 11/1-a kapsamında istisna) ve döviz cinsinden kesilebilir.** Temel şart iki tanedir: Müşteri yurt dışında yerleşik olmalı ve hizmetten yurt dışında yararlanmalıdır. Doğru kurgulandığında hizmet ihracı yalnızca KDV avantajı sağlamaz, kurumlar vergisinde de önemli bir indirim imkânı açar.

Pratikte ise işin karmaşıklaştığı noktalar çoktur. Stripe kullanamamak, müşterinin ülkesinde kesilen stopaj, AB müşterilerinin istediği "reverse charge" ibaresi, kur farkları ve muhasebeciyle yaşanan "bu ihracat mı değil mi" tartışmaları bunların başında gelir. Bu rehberde bir B2B SaaS şirketinin ilk yurt dışı faturasından ölçeklenebilir bir uluslararası satış operasyonuna kadar ihtiyaç duyduğu çerçeveyi adım adım anlatıyoruz. Vergi mevzuatı sık değiştiği için buradaki bilgileri genel bir yol haritası olarak kullanmanızı ve somut kararları mutlaka mali müşavirinizle teyit etmenizi öneririz.

## SaaS'ta hizmet ihracı nedir ve hangi satışlar kapsama girer?

Hizmet ihracı, Türkiye'de yerleşik bir şirketin yurt dışında yerleşik bir müşteriye hizmet sunmasıdır. SaaS ürünleri fiziksel bir mal olmadığı için gümrükten geçmez, beyanname ile ihraç edilmez. Vergi mevzuatı açısından "hizmet" kategorisinde değerlendirilir.

Bir B2B SaaS şirketi için kapsama giren tipik gelir kalemleri şunlardır:

- **Aylık veya yıllık abonelik bedelleri** (kullanıcı başı, kullanım bazlı ya da sabit paket)
- **Kurulum ve onboarding ücretleri** (uzaktan veriliyorsa)
- **Özel geliştirme ve entegrasyon hizmetleri**
- **Danışmanlık ve eğitim paketleri** (uzaktan sunuluyorsa)
- **Yurt dışındaki bir aracı platforma (ör. Merchant of Record) kesilen faturalar**

Dikkat edilmesi gereken kritik nokta şudur: Müşterinizin yabancı olması tek başına yeterli değildir. Örneğin Almanya merkezli bir şirketin İstanbul'daki ofisi ürününüzü kullanıyorsa ve fatura Türkiye'deki şirkete kesiliyorsa, bu işlem hizmet ihracı değildir, normal bir yurt içi satıştır. Tersine, Türk vatandaşı bir girişimcinin Hollanda'da kurduğu ve orada faaliyet gösteren şirkete yapılan satış hizmet ihracı olabilir.

## Hizmet ihracı sayılmanın şartları nelerdir?

KDV Genel Uygulama Tebliği'ne göre bir işlemin hizmet ihracı sayılması için iki temel şartın birlikte sağlanması gerekir:

1. **Hizmet yurt dışındaki bir müşteri için yapılmalı.** Müşterinin ikametgâhı, işyeri, kanuni merkezi ya da iş merkezi yurt dışında olmalıdır. Fatura da bu yurt dışı müşteri adına düzenlenmelidir.
2. **Hizmetten yurt dışında yararlanılmalı.** SaaS açısından bu, ürünün müşterinin yurt dışındaki faaliyetleri için kullanılması anlamına gelir.

Bu iki şartı belgeleyebilmek için şu kayıtları düzenli tutmanızı öneririz:

- Müşterinin yurt dışındaki ticari unvanı, adresi ve varsa vergi numarası (AB için VAT ID)
- İmzalı sözleşme, sipariş formu veya kabul edilmiş kullanım şartları (ToS) kaydı
- Ödemenin yurt dışındaki bir hesaptan veya kart ile geldiğini gösteren banka ya da ödeme sağlayıcı kayıtları
- Mümkünse ürün içi kullanım verisi (giriş yapılan ülkeler, kullanıcı lokasyonları)

Bu belgeler bir vergi incelemesinde "hizmetten yurt dışında yararlanıldığını" ispatlamanın en güçlü yoludur. Özellikle CRM'inizde her yurt dışı hesabın ülke, vergi numarası ve sözleşme bilgisini zorunlu alan yapmak, ileride saatlerce belge aramanızı önler.

## Yurt dışı müşteriye fatura nasıl kesilir?

Türkiye'de e-Fatura veya e-Arşiv mükellefiyseniz, yurt dışı müşterilerinize de elektronik fatura düzenlemeniz gerekir. Süreç aşağıdaki adımlarla ilerler.

1. **Fatura tipini seçin.** Hizmet ihracı faturalarında genellikle e-Arşiv fatura kullanılır ve fatura tipi "İstisna" olarak seçilir. Mal ihracatındaki "İhracat" senaryosu, SaaS gibi hizmet satışlarında kullanılmaz.
2. **İstisna kodunu girin.** Hizmet ihracı için KDV Kanunu 11/1-a maddesine karşılık gelen istisna kodu seçilir. Entegratörünüzün (fatura yazılımınızın) listesinde bu kod genellikle "Hizmet İhracatı" olarak yer alır.
3. **Alıcı bilgilerini doldurun.** Yabancı müşterilerde Türk vergi kimlik numarası bulunmadığı için e-Arşiv sistemlerinde yabancılara özel tanımlanmış genel numara kullanılır. Müşterinin ülkesi, tam adresi ve kendi ülkesindeki vergi numarası açıklama alanına eklenmelidir.
4. **Para birimini belirleyin.** Fatura USD, EUR veya GBP gibi döviz cinsinden düzenlenebilir. Sistem, döviz kurunu ve TL karşılığını da faturada göstermenizi ister.
5. **Açıklama alanını eksiksiz doldurun.** "KDV Kanunu 11/1-a maddesi uyarınca hizmet ihracı kapsamında KDV'den istisnadır" ibaresi ile hizmet dönemi (ör. "1–31 Mart dönemi abonelik bedeli") yazılmalıdır.
6. **Faturayı müşteriye PDF olarak iletin.** e-Arşiv faturalar yabancı müşteriye e-posta ile gönderilir. Müşteri Türkçe faturayı anlamakta zorlanabileceği için İngilizce bir "commercial invoice" veya "invoice copy" eklemek yaygın bir uygulamadır. Yasal belge yine Türk e-Arşiv faturanızdır.

### Fatura üzerinde neler olmalı?

Yurt dışı müşteriler, özellikle muhasebe departmanı olan orta ve büyük ölçekli şirketler, faturada belirli bilgileri görmek ister. Eksik bilgi ödeme gecikmelerine yol açar. Bulunması gerekenler şunlardır:

- Sizin ticari unvanınız, adresiniz ve vergi numaranız
- Müşterinin ticari unvanı, adresi ve VAT/Tax ID'si
- Fatura numarası ve tarihi, vade tarihi
- Hizmet tanımı (ör. "SaaS subscription – Pro Plan – 25 seats")
- Hizmet dönemi
- Döviz cinsinden tutar ve banka bilgileri (IBAN, SWIFT/BIC, muhabir banka gerekiyorsa)
- AB müşterileri için "Reverse charge" ibaresi (aşağıda ayrıntılı anlatılmıştır)

### Somut bir örnek

Diyelim ki İstanbul merkezli bir proje yönetimi SaaS'ı, Hollanda'daki bir ajansa 25 kullanıcılık yıllık plan satıyor. Kullanıcı başı aylık fiyat 20 USD.

- Yıllık bedel: 25 × 20 × 12 = **6.000 USD**
- Fatura tipi: e-Arşiv, İstisna, hizmet ihracı kodu
- KDV: **0** (yurt içi satış olsaydı %20 KDV, yani 1.200 USD ek yük doğacaktı)
- Açıklama: "Annual SaaS subscription, 01.04–31.03, 25 seats. VAT exempt under Turkish VAT Law art. 11/1-a. Reverse charge – customer to account for VAT."
- Fatura tarihindeki kur örneğin 1 USD = 38,00 TL ise TL karşılığı: **228.000 TL**

Bu tutar, kurumlar vergisi açısından hizmet ihracı kazancınızın bir parçası olarak dikkate alınır.

## Dövizli faturada kur nasıl belirlenir?

Döviz cinsinden düzenlenen faturalarda TL karşılığı, genel uygulamada **fatura tarihindeki TCMB döviz alış kuru** esas alınarak hesaplanır. Tahsilat fatura tarihinden farklı bir günde gerçekleştiğinde kur farkı oluşur:

- Tahsilat günü kur yükseldiyse **kur farkı geliri** doğar.
- Kur düştüyse **kur farkı gideri** doğar.

Yukarıdaki örnekte 6.000 USD'lik fatura 38,00 TL kurdan 228.000 TL olarak kaydedildi. Müşteri 30 gün sonra ödediğinde kur 38,80 TL ise tahsilatın TL karşılığı 232.800 TL olur. Aradaki 4.800 TL kur farkı geliri olarak muhasebeleştirilir. Hizmet ihracı istisnası kapsamındaki işlemlerde kur farklarının KDV açısından nasıl ele alınacağı ayrıca değerlendirilmelidir. Bu konuyu mali müşavirinizle netleştirin.

Fiyatlandırmayı en baştan dövizle mi yoksa TL ile mi kurgulamanız gerektiği de ayrı bir stratejik karardır. [SaaS fiyatlandırmasında TL ve dolar tercihini anlattığımız rehberde](/blog/saas-fiyati-tl-mi-dolar-mi-turkiye-rehberi) bu kararın satış ve finans boyutlarını ayrıntılı olarak ele aldık.

## Hizmet ihracının vergi avantajları nelerdir?

Hizmet ihracı, doğru belgelendiğinde Türkiye'deki SaaS şirketleri için üç önemli avantaj sağlar.

### 1. KDV istisnası

Yurt dışı müşteriye KDV'siz fatura kesersiniz. Bu, fiyat rekabetinde doğrudan avantajdır, çünkü müşteri kendi ülkesindeki vergiyi zaten kendi beyan eder.

### 2. Yüklenilen KDV'nin iadesi

Hizmet ihracı "tam istisna" kapsamındadır. Bu ürünü üretmek için ödediğiniz KDV'yi (sunucu, yazılım lisansları, ofis kirası, danışmanlık gibi giderler) gelirinizden indiremiyorsanız iade talep edebilirsiniz. Yurt dışı gelirin toplam ciro içindeki payı arttıkça, devreden KDV birikir ve iade süreci önem kazanır. İade için belirli tutar sınırları, teminat veya YMM raporu gibi şartlar söz konusu olabilir.

### 3. Kurumlar vergisi indirimi

Kurumlar Vergisi Kanunu'nun 10/1-ğ maddesi, yurt dışındaki müşterilere sunulan yazılım, tasarım, mühendislik, veri barındırma (data hosting) gibi hizmetlerden elde edilen kazancın belirli bir oranının kurumlar vergisi matrahından indirilmesine imkân tanır. Şahıs işletmeleri için Gelir Vergisi Kanunu'nda benzer bir düzenleme bulunur. Bu indirimin uygulanabilmesi için genel olarak:

- Hizmetin yurt dışındaki müşteriye sunulması ve orada yararlanılması,
- Hizmet ihracı kazancının ayrı izlenebilmesi,
- Kazancın beyanname verme süresine kadar Türkiye'ye getirilmesi

gibi şartlar aranır. İndirim oranı ve kapsamı yasal düzenlemelerle zaman zaman değiştiği için güncel oranı her yıl mali müşavirinizle kontrol edin. Bu indirim, kârlı bir SaaS şirketinin efektif vergi yükünü ciddi biçimde azaltabilir. Bu yüzden yurt dışı gelirlerinizi muhasebede ayrı hesaplarda izlemeniz gerekir.

## Müşterinin ülkesinde vergi çıkar mı?

Evet, çıkabilir. Türkiye tarafında her şey doğru yapılsa bile müşterinin ülkesindeki vergi kuralları sürpriz yaratabilir. İki ana başlık öne çıkar.

### Stopaj (withholding tax)

Bazı ülkeler, yurt dışına yapılan yazılım, lisans veya teknik hizmet ödemelerinden stopaj keser. Bu durumda 1.000 USD'lik faturanıza karşılık hesabınıza daha düşük bir tutar yatar. Örneğin ilgili ülkede %15 stopaj uygulanıyorsa 850 USD tahsil edersiniz.

Bu kaybı azaltmanın yolları şunlardır:

- **Çifte Vergilendirmeyi Önleme Anlaşmalarını (ÇVÖA) kontrol edin.** Türkiye'nin pek çok ülkeyle imzaladığı anlaşmalar, stopaj oranını düşürebilir veya tamamen ortadan kaldırabilir.
- **Mukimlik belgesi alın.** Vergi dairenizden alacağınız mukimlik belgesi, müşterinizin anlaşmadaki indirimli oranı uygulayabilmesi için genellikle şarttır. Bazı ülkeler kendi formatlarında form da ister.
- **Kesilen stopajın belgesini isteyin.** Yurt dışında ödenen vergi, belirli şartlarla Türkiye'deki kurumlar vergisinden mahsup edilebilir. Bunun için müşteriden ödeme makbuzu almanız gerekir.
- **Sözleşmeye hüküm ekleyin.** "Prices are exclusive of any withholding taxes" veya "gross-up" maddesiyle stopaj yükünün kime ait olduğunu baştan netleştirin.

Komisyon ve stopaj ilişkisi yurt içinde partner ödemelerinde de benzer sorular doğurur. Bu konuyu [partner komisyonunda stopaj ve fatura rehberimizde](/blog/partner-komisyonunda-stopaj-ve-fatura-turkiye-rehberi) ayrıca ele aldık.

### AB'de KDV (VAT) ve reverse charge

Avrupa Birliği'ndeki bir **şirkete** (B2B) dijital hizmet sattığınızda, AB'deki KDV'yi genellikle müşteri kendi ülkesinde "reverse charge" (sorumlu sıfatıyla beyan) mekanizmasıyla öder. Sizin AB'de KDV kaydı yaptırmanız gerekmez. Ancak:

- Müşterinin geçerli bir VAT ID'si olduğunu doğrulamalısınız (AB'nin VIES sistemi bunun için kullanılır).
- Faturada "Reverse charge" ibaresi yer almalıdır.

Eğer bireysel kullanıcılara (B2C) satış yapıyorsanız tablo tamamen değişir. AB'deki tüketicilere dijital hizmet satan AB dışı şirketlerin, tüketicinin ülkesindeki KDV'yi tahsil edip beyan etmesi gerekir. B2B odaklı bir SaaS bile self-servis kayıtla bireysel müşteri alıyorsa bu yükümlülükle karşılaşabilir. Merchant of Record çözümleri burada devreye girer.

## Tahsilat altyapısı nasıl kurulmalı?

Türkiye'deki şirketlerin yurt dışı tahsilatta en sık yaşadığı sorun ödeme altyapısıdır. Stripe, Türkiye'de kurulu şirketlere doğrudan hesap açmadığı için farklı yollar kullanılır.

### Seçenek 1: Banka havalesi (SWIFT)

Kurumsal ve yıllık sözleşmelerde en yaygın yöntemdir. Döviz hesabınızın IBAN ve SWIFT bilgilerini faturaya eklersiniz.

- **Artısı:** Basit, düşük komisyonlu, büyük faturalar için uygun.
- **Eksisi:** Aylık küçük abonelikler için pratik değil, muhabir banka kesintileri olabilir, tahsilat takibi manuel yapılır.

### Seçenek 2: Merchant of Record (MoR) platformları

Paddle gibi platformlar müşteriye karşı satıcı (Merchant of Record) olarak konumlanır. Müşteri ödemeyi platforma yapar. Platform, müşterinin ülkesindeki KDV/satış vergisini hesaplar, tahsil eder ve beyan eder. Ardından komisyonunu düşüp kalanı size öder.

Bu modelde sizin faturanız **son müşteriye değil, MoR platformuna** kesilir. Platform yurt dışında yerleşik olduğu için bu fatura da hizmet ihracı kapsamında değerlendirilebilir. Muhasebe açısından bu yaklaşım ciddi sadelik sağlar: Yüzlerce küçük müşteri yerine ayda tek bir yurt dışı faturası kesersiniz.

- **Artısı:** Küresel vergi uyumu, kartla otomatik abonelik tahsilatı, tek fatura.
- **Eksisi:** Komisyon oranı klasik ödeme altyapılarından yüksektir, müşteri ilişkisinde araya bir taraf girer.

### Seçenek 3: Türk ödeme kuruluşları

Bazı Türk ödeme kuruluşları yurt dışı kartlardan döviz tahsilatına izin verir. Self-servis planlar için pratik olabilir. Ancak AB tüketici KDV'si gibi yükümlülükleri sizin yönetmeniz gerekir.

**Pratik öneri:** Self-servis, düşük biletli planlarda MoR; yıllık 5.000 USD üzeri kurumsal sözleşmelerde doğrudan fatura ve havale kullanan hibrit bir model, birçok B2B SaaS için iyi bir başlangıç noktasıdır.

## Türkiye'de mi kalmalı, yurt dışında şirket mi kurmalı?

Yurt dışında satış yapan pek çok kurucu "Delaware'de ya da İngiltere'de şirket kurmalı mıyım?" sorusunu sorar. Bu sorunun tek doğru cevabı yoktur, ancak karar kriterleri nettir:

- **Yatırım planı:** ABD merkezli fonlardan yatırım almayı hedefliyorsanız Delaware yapısı sıklıkla beklenir.
- **Müşteri algısı:** Bazı kurumsal alıcılar, tedarikçi kaydında yerel bir şirket veya yerel banka hesabı tercih eder.
- **Vergi avantajı:** Türkiye'deki hizmet ihracı teşvikleri, yurt dışı yapının avantajlarını bazen dengeler, hatta aşar.
- **Operasyonel maliyet:** Yurt dışı şirket, ayrı muhasebe, yıllık raporlama, transfer fiyatlandırması ve iki ülkede uyum maliyeti demektir.

İlk yurt dışı müşterilerinizi Türkiye şirketiniz üzerinden hizmet ihracı olarak faturalamak, çoğu erken aşama SaaS için yeterli ve verimli bir başlangıçtır. Yurt dışı gelir anlamlı bir büyüklüğe ulaştığında ya da yatırım süreci başladığında yapı yeniden değerlendirilebilir.

## Yurt dışı satış operasyonu adım adım nasıl kurulur?

Fatura ve vergi tarafı doğru kurulduktan sonra asıl iş başlar: Yurt dışı pazarda tekrarlanabilir bir satış motoru oluşturmak. Önerdiğimiz sıralama şöyledir.

1. **Hedef pazarı daraltın.** "Global" yerine iki-üç ülke ve tek bir sektörle başlayın. Örneğin "Hollanda ve Almanya'daki 20–200 çalışanlı dijital ajanslar" gibi net bir ICP tanımı yapın.
2. **Fiyat sayfasını yerelleştirin.** USD veya EUR fiyat, KDV hariç ibaresi ve yıllık ödeme indirimi gösterin.
3. **Sözleşme şablonunu hazırlayın.** İngilizce MSA veya ToS, veri işleme sözleşmesi (AB müşterileri için GDPR kapsamında DPA), stopaj ve gross-up maddesi, uygulanacak hukuk ve fatura koşulları yer almalıdır.
4. **CRM'i uluslararası satışa göre yapılandırın.** Ülke, para birimi, VAT ID, vergi durumu (yurt içi / hizmet ihracı / MoR) ve sözleşme tarihi alanlarını zorunlu yapın. Raporlarınızı para birimine göre filtreleyebilmelisiniz.
5. **Outbound ve inbound kanalları birlikte kurun.** Yurt dışında tanınırlığınız düşük olduğu için ilk aylarda outbound kritik rol oynar. Karar vericilerin iletişim bilgilerini bulmak ve kişiselleştirilmiş e-posta dizileri kurmak için [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi veri platformları sık kullanılır. Bu süreci uçtan uca dışarıdan yürütmek isteyen ekipler [veri odaklı B2B satış ve lead generation hizmeti sunan Sales Corner](https://salescorner.co) ile çalışabilir. Inbound tarafta ise yabancı alıcılar satın almadan önce bağımsız yorumlara bakar. [G2 ve Capterra'da listeleme rehberimiz](/blog/g2-capterra-listeleme-b2b-saas-rehberi) bu adımın nasıl atılacağını anlatıyor.
6. **Faturalama takvimini otomatikleştirin.** Yıllık sözleşmelerde yenileme tarihinden 60 gün önce hatırlatma, 30 gün önce fatura taslağı, vade günü tahsilat kontrolü gibi bir akış kurun.
7. **Metrikleri para birimi bazında izleyin.** Yurt dışı MRR'ı TL'ye çevirip yurt içiyle karıştırmak, kur dalgalanmalarını büyüme sanmanıza yol açabilir. Sabit kurla ya da doğrudan USD bazında raporlama yapın. [MRR, ARR ve churn hesaplama rehberimizdeki](/blog/saas-mrr-arr-churn-nasil-hesaplanir) formülleri, para birimi ayrımıyla birlikte uygulamanızı öneririz.

## En sık yapılan hatalar nelerdir?

Türkiye'den yurt dışına satış yapan SaaS şirketlerinde sıkça gördüğümüz hatalar şunlardır:

- **Yabancı şirketin Türkiye şubesine hizmet ihracı faturası kesmek.** Müşteri ve yararlanma yeri Türkiye'deyse KDV'li yurt içi fatura gerekir.
- **Faturada istisna kodunu veya açıklamasını unutmak.** Bu durum, incelemede istisnanın reddedilmesi riskini doğurur.
- **Kurumlar vergisi indirimini kaçırmak.** Yurt dışı kazanç ayrı izlenmezse indirimden yararlanmak zorlaşır.
- **Stopajı sözleşmede düzenlememek.** Faturanın %10–20'si gibi bir kısmının beklenmedik şekilde kesilmesi, küçük marjlı planlarda kârlılığı ciddi biçimde etkiler.
- **AB'deki bireysel kullanıcılardan KDV toplamamak.** Self-servis kayıt açık olan B2B ürünlerde bu risk göz ardı edilir.
- **Muhasebeciyi sürece geç dahil etmek.** İlk yurt dışı sözleşmeyi imzalamadan önce mali müşavirinizle fatura senaryosunu netleştirmek, sonradan düzeltme yapmaktan çok daha ucuzdur.
- **Mukimlik belgesini son dakikaya bırakmak.** Bazı ülkelerin formları ve onay süreçleri haftalar sürebilir.

## Sık sorulan sorular

### Yurt dışındaki müşteriye kesilen SaaS faturasında KDV olur mu?

Müşteri yurt dışında yerleşikse ve hizmetten yurt dışında yararlanıyorsa, fatura KDV Kanunu 11/1-a kapsamında hizmet ihracı olarak KDV'siz düzenlenir. Faturada istisna kodu ve ilgili kanun maddesine atıf yapılmalıdır. Müşteri Türkiye'deyse, yabancı sermayeli olsa bile normal KDV'li fatura gerekir.

### SaaS hizmet ihracı faturası hangi para biriminde kesilmeli?

Fatura USD, EUR veya GBP gibi döviz cinsinden düzenlenebilir. TL karşılığı genel uygulamada fatura tarihindeki TCMB döviz alış kuru ile hesaplanır. Tahsilat günü kur değiştiyse aradaki fark kur farkı geliri veya gideri olarak kaydedilir.

### Stripe olmadan yurt dışından abonelik ödemesi nasıl alınır?

Türkiye'deki şirketler Paddle gibi Merchant of Record platformlarını, yurt dışı kart kabul eden yerli ödeme kuruluşlarını veya kurumsal müşteriler için SWIFT havalesini kullanabilir. MoR modelinde son müşteriye değil platforma fatura kesilir ve müşteri ülkesindeki vergi yükümlülükleri platform tarafından yönetilir. Düşük biletli planlarda MoR, büyük kurumsal sözleşmelerde doğrudan havale yaygın bir kombinasyondur.

### Hizmet ihracından kurumlar vergisi avantajı nasıl alınır?

Kurumlar Vergisi Kanunu 10/1-ğ maddesi, yurt dışına sunulan yazılım ve benzeri hizmetlerden elde edilen kazancın belirli bir oranının matrahtan indirilmesine imkân tanır. Bunun için yurt dışı kazancın ayrı izlenmesi ve genellikle beyanname süresine kadar Türkiye'ye getirilmesi gerekir. Oranlar ve şartlar değişebildiği için güncel durumu mali müşavirinizle teyit edin.

## Sonuç

Yurt dışına SaaS satmak, Türkiye'deki bir şirket için hem büyüme hem de vergi açısından en verimli hamlelerden biridir. Doğru kurgulanmış bir hizmet ihracı faturası KDV yükünü ortadan kaldırır, yüklenilen KDV'nin iadesine imkân tanır ve kurumlar vergisinde ciddi bir indirim sağlar. Bunun için müşteri ve yararlanma yerini belgelemek, faturayı doğru istisna koduyla düzenlemek, karşı ülkedeki stopaj ve VAT kurallarını önceden öğrenmek ve tahsilat altyapısını satış modelinize göre seçmek gerekir.

Ancak fatura işin yalnızca yarısıdır. Diğer yarısı, yabancı pazarda doğru müşteriyi bulup tekrarlanabilir bir satış süreci kurmaktır. Yurt dışı pazara açılırken hedef pazar seçimi, outbound kurgusu, CRM yapılandırması ve partner stratejisi konusunda destek almak isterseniz, [SAAS Corner ekibiyle iletişime geçin](/iletisim). Uluslararası büyüme planınızı birlikte somut adımlara dönüştürelim.
