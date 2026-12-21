---
title: "Kur Dalgalanmasında B2B Teklif Fiyatlama: KOBİ Vakası"
description: "Dolar ve euro kuru değişince teklif fiyatlarını nasıl güncelleyeceğinizi, kur farkı maddesini ve CRM'de döviz takibini KOBİ vakasıyla anlatıyoruz."
date: "2026-12-22"
category: "Vaka Çalışması"
image: "https://images.pexels.com/photos/7735769/pexels-photo-7735769.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Kur Dalgalanmasında B2B Teklif Fiyatlama: KOBİ Vakası"
alt: "b2b-quote-pricing-currency-volatility-sme-case"
---

Kur dalgalanmasında B2B teklif fiyatlamanın en sağlıklı yolu, teklifi **döviz bazlı maliyet payına göre ayrıştırmak**, **geçerlilik süresini kısaltmak** ve **iki yönlü çalışan, eşiği net bir kur farkı maddesi** eklemektir. Teklif tek bir sabit TL rakamı olarak verilmez. Fiyatın hangi kısmının kura bağlı olduğu, hangi kur kaynağının ve hangi tarihin esas alınacağı baştan yazılır. Bu yaklaşım CRM'deki kur alanları ve günlük otomatik kur takibiyle desteklendiğinde, satış ekibi marj kaybını teklif aşamasında fark eder ve müşteriyle "sürpriz revizyon" tartışması yaşamaz.

Bu yazıda, ithal bileşenle çalışan ve Türk müşterilerine TL bazlı teklif veren bir KOBİ'nin teklif sürecini nasıl yeniden kurduğunu adım adım anlatıyoruz. Vaka, sahada sıkça karşılaştığımız durumların anonimleştirilmiş bir birleşimidir. Rakamlar mekanizmayı göstermek için kullanılan örnek hesaplardır. Amacımız size bir şablon sunmak: maliyet ayrıştırmadan teklif şablonuna, CRM alanlarından n8n ile kur takibine kadar uygulanabilir bir yol haritası.

## Vakanın arka planı: ithal girdiyle çalışan bir B2B KOBİ

Vakadaki işletme, endüstriyel otomasyon ekipmanı satan ve kurulum hizmeti veren orta ölçekli bir şirket. Ürünlerinin önemli bir kısmını Avrupa'dan euro bazlı satın alıyor. Montaj, işçilik ve yerel lojistik maliyetleri ise TL. Müşterileri çoğunlukla üretim tesisleri. Satın alma süreçleri genellikle birkaç hafta, bazen birkaç ay sürüyor.

Satış ekibi beş kişiden oluşuyordu: üç saha satış temsilcisi, bir iç satış sorumlusu ve bir satış müdürü. Teklifler Excel şablonlarıyla hazırlanıyor, PDF olarak e-postayla gönderiliyordu. Teklif geçerlilik süresi standart olarak 30 gündü. Kur ise teklifi hazırlayan kişinin o gün baktığı kaynaktan elle giriliyordu.

Kurun görece sakin olduğu dönemlerde bu düzen idare ediyordu. Kurun haftalar içinde belirgin şekilde hareket ettiği dönemlerde ise tablo hızla değişti.

## Sorun neydi? Teklif ile fatura arasındaki kur makası

Sorunun özü basitti: teklif bugünün kuruyla veriliyor, sipariş birkaç hafta sonra geliyor, tedarikçiye ödeme ise daha da sonra yapılıyordu. Aradaki her gün, döviz bazlı maliyet açısından açık bir pozisyondu.

Bunu örnek bir hesapla somutlaştıralım:

- Teklif tutarı: **2.000.000 TL**
- Hedef brüt marj: **%22** (yani 440.000 TL)
- Maliyet: **1.560.000 TL**
- Maliyetin **%70'i** euro bazlı ithal ekipman: **1.092.000 TL**

Teklif ile tedarikçi ödemesi arasında euro/TL kuru **%5** yükselirse, döviz bazlı maliyet 54.600 TL artar. Brüt kâr 385.400 TL'ye düşer, marj **%19,3** olur. Kur **%10** yükselirse maliyet artışı 109.200 TL'ye çıkar ve marj **%16,5**'e geriler. Yani teklif masaya konduğu anda kârın dörtte biri risk altındaydı ve bunu kimse sistematik olarak izlemiyordu.

Bu doğrudan kayba ek olarak üç sorun daha vardı:

1. **Geç fark edilen revizyonlar:** Satış temsilcileri kuru, ancak müşteri "onaylıyoruz" dediğinde kontrol ediyordu. Bu noktada fiyat revizyonu istemek, müşteri gözünde güven sarsan bir hamleydi.
2. **Tutarsız tampon uygulamaları:** Bazı temsilciler kendi inisiyatifleriyle fiyata %5-8 "kur payı" ekliyor, bazıları hiç eklemiyordu. Aynı ürün için farklı müşterilere açıklanamayan fiyat farkları çıkıyordu.
3. **Rekabet kaybı:** Fazla tampon ekleyen teklifler pahalı kalıp kaybediliyordu. Tampon eklenmeyenler ise kazanılıp zarar ettiriyordu.

Şirketin ihtiyacı yalnızca "daha yüksek fiyat vermek" değildi. Kur riskini **görünür, tutarlı ve müşteriye açıklanabilir** hale getirmesi gerekiyordu.

## Kur riskini teklife yansıtmanın yöntemleri nelerdir?

Uygulamaya geçmeden önce ekibe olası modelleri tek tek değerlendirdik. B2B teklif fiyatlamasında kur riski için en yaygın beş yaklaşım şunlardır:

### 1. Sabit TL fiyat + kur tamponu

Teklif TL olarak verilir, döviz bazlı maliyete belirli bir tampon eklenir. Müşteri açısından en sade modeldir. Ancak tampon küçük kalırsa risk sürer, büyük tutulursa rekabet gücü düşer. Kısa geçerlilik süreleriyle birlikte kullanıldığında makul sonuç verir.

### 2. Tamamen döviz bazlı teklif

Fiyat euro veya dolar olarak verilir, fatura tarihindeki kurla TL'ye çevrilir. Satıcıyı korur ama tüm kur riskini müşteriye yükler. Bütçesini TL ile yapan müşteriler için zorlayıcıdır. Bazı sektörlerde yerleşik bir pratiktir, bazılarında ise ciddi direnç görür.

### 3. Hibrit (ayrıştırılmış) teklif

Fiyat, döviz bazlı bileşen ve TL bileşen olarak ikiye ayrılır. Yalnızca döviz bazlı kısım kura endekslenir. İşçilik, montaj ve yerel hizmetler TL olarak sabit kalır. Müşteriye en adil görünen modeldir, çünkü riskin yalnızca gerçekten kura bağlı olan kısmı paylaşılır.

### 4. Kısa geçerlilik süresi

Teklif 30 gün yerine 5-10 iş günü geçerli tutulur. Tek başına yeterli değildir, ama diğer modellerle birlikte riski ciddi ölçüde daraltır.

### 5. Eşikli kur farkı maddesi

Teklife "kur, teklif tarihindeki değerden belirli bir oranın üzerinde saparsa fiyat güncellenir" maddesi eklenir. Küçük dalgalanmalar tolere edilir, büyük sıçramalarda net bir formül devreye girer.

## Vakada hangi fiyatlama modeli seçildi?

İşletme **hibrit teklif + kısa geçerlilik + iki yönlü eşikli kur maddesi** kombinasyonunu seçti. Gerekçeler şöyleydi:

- Müşterilerin çoğu TL bütçeyle çalışıyordu. Tamamen döviz bazlı teklif, satın alma departmanlarında uzun onay süreçlerine yol açıyordu.
- Maliyetin yaklaşık üçte biri TL bazlıydı. Bu kısmı kura endekslemek, müşteriye haksız görünecekti.
- Eşikli madde, küçük kur oynamalarında fiyatın sabit kalmasını sağlayarak müşteriye öngörülebilirlik sunuyordu.

Kullanılan temel fiyat formülü şuydu:

**Teklif fiyatı = (Döviz bazlı maliyet × Teklif kuru × (1 + kısa vadeli tampon)) + TL bazlı maliyet + Marj**

Kısa vadeli tampon, geçerlilik süresi içindeki küçük dalgalanmaları karşılamak için **%1,5** olarak belirlendi. Eski düzende temsilcilerin keyfi olarak eklediği %5-8'lik paylar tamamen kaldırıldı. Bunun yerine şu kur farkı maddesi standart hale geldi:

> "Bu teklifteki döviz bazlı bileşen (toplam tutarın %X'i), teklif tarihindeki TCMB euro döviz satış kuru esas alınarak hesaplanmıştır. Fatura tarihindeki kur, teklif kurundan **%3'ten fazla** saparsa yalnızca döviz bazlı bileşen, sapma oranında güncellenir. Kur düşüşlerinde de aynı kural müşteri lehine uygulanır."

Son cümle kritikti. **İki yönlü çalışan** bir madde, müşteriye "satıcı yalnızca kendini koruyor" mesajı vermez. Satın alma ekipleri bu maddeyi tek yönlü maddelere göre çok daha kolay kabul etti.

## Adım adım uygulama: teklif sürecini nasıl yeniden kurduk?

### 1. Maliyet yapısını döviz oranına göre ayrıştırmak

İlk iş, ürün ve hizmet kataloğundaki her kalemin maliyetinde döviz payını netleştirmekti. Bunun için şu sınıflandırma kullanıldı:

- **Tamamen döviz bazlı:** İthal ekipman, yedek parça, lisanslı yazılım modülleri
- **Kısmen döviz bazlı:** Yerel tedarikçiden alınan ama girdisi ithal olan malzemeler (örnek oran: %40-60)
- **TL bazlı:** Montaj, devreye alma, eğitim, yerel lojistik, servis işçiliği

Bu çalışma iki hafta sürdü ve satın alma birimiyle birlikte yapıldı. Sonunda her ürün kodunun yanında bir "döviz payı" oranı vardı. Bu oran, teklifteki kura endeksli bileşeni otomatik hesaplamanın temeli oldu.

### 2. Teklif şablonunu yeniden yazmak

Excel tabanlı eski şablon yerine, CRM içinden üretilen standart bir teklif şablonuna geçildi. Yeni şablonda şu alanlar zorunlu hale getirildi:

- Teklif tarihi ve **esas alınan kur** (kaynak ve saat bilgisiyle)
- Döviz bazlı bileşen tutarı ve toplam içindeki oranı
- TL bazlı bileşen tutarı
- **Geçerlilik süresi:** Varsayılan 7 iş günü
- Kur farkı maddesi (standart metin, temsilci tarafından değiştirilemez)
- Ödeme vadesi ve vadenin kur maddesine etkisi

Geçerlilik süresinin 30 günden 7 iş gününe inmesi ilk başta satış ekibinde endişe yarattı: "Müşteri bu kadar hızlı karar veremez." Pratikte gördük ki geçerlilik süresi dolan teklifler kaybedilmiyor, yalnızca **güncel kurla yeniden teyit ediliyordu**. Bu da temsilciye müşteriyle yeniden temas kurmak için doğal bir gerekçe veriyordu.

### 3. CRM'de kur alanları ve teklif aşamaları

İşletme bu dönemde Excel'den CRM'e geçiş sürecindeydi. Kur yönetimi, geçişin en somut faydalarından biri oldu. Benzer bir geçişin nasıl planlandığını [KOBİ'de Excel'den CRM'e geçiş vakasında](/blog/kobi-excelden-crm-gecis-vaka-calismasi) ayrıntılı anlatmıştık.

CRM'de fırsat (deal) kaydına şu özel alanlar eklendi:

- **Teklif kuru** (sayısal)
- **Teklif tarihi** (tarih)
- **Döviz bazlı bileşen tutarı** (para birimi: EUR)
- **TL bazlı bileşen tutarı** (para birimi: TRY)
- **Güncel kur** (otomasyonla günlük güncellenir)
- **Kur sapması (%)** (hesaplanan alan)
- **Geçerlilik bitiş tarihi** (tarih)
- **Revizyon durumu** (açılır liste: Gerek yok / Uyarı / Revizyon gerekli / Revize edildi)

Pipeline aşamalarına da "Teklif verildi" ile "Müzakere" arasına **"Kur teyidi"** adında kısa bir aşama eklendi. Müşteri sözlü onay verdiğinde fırsat bu aşamaya taşınıyor, güncel kur kontrol ediliyor ve gerekiyorsa revize teklif gönderildikten sonra sipariş aşamasına geçiliyordu.

Bu tür değişikliklerin kâğıt üzerinde kalmaması için ekibin CRM'i gerçekten kullanması gerekir. Satış ekibinin sisteme direnç gösterdiği durumlarda neler yapılabileceğini [satış ekibi CRM'i kullanmıyorsa izlenecek yolu anlattığımız vakada](/blog/satis-ekibi-crm-kullanmiyor-kobi-vaka) ele almıştık.

### 4. n8n ile günlük kur takibi ve eşik uyarıları

Sistemin kalbi, her iş günü çalışan bir n8n otomasyonuydu. Akış şu şekilde kuruldu:

1. **Zamanlayıcı (Cron):** Her iş günü, TCMB gösterge niteliğindeki kurları ilan ettikten sonra tetiklenir.
2. **HTTP isteği:** TCMB'nin günlük kur verisi çekilir ve euro ile dolar döviz satış kurları ayrıştırılır.
3. **CRM sorgusu:** "Teklif verildi", "Müzakere" ve "Kur teyidi" aşamalarındaki tüm açık fırsatlar listelenir.
4. **Hesaplama:** Her fırsat için güncel kur ile teklif kuru arasındaki sapma yüzdesi bulunur. Döviz bazlı bileşene etkisi TL olarak hesaplanır.
5. **CRM güncellemesi:** "Güncel kur" ve "Kur sapması" alanları yazılır.
6. **Koşullu dallanma:**
   - Sapma **%2'nin altındaysa:** İşlem yok.
   - Sapma **%2 ile %3 arasındaysa:** Temsilciye "izleme" uyarısı gider, revizyon durumu "Uyarı" olur.
   - Sapma **%3'ün üzerindeyse:** Revizyon durumu "Revizyon gerekli" olur. Temsilciye ve satış müdürüne bildirim gider. Revize fiyat taslağı otomatik hesaplanır.
7. **Geçerlilik kontrolü:** Geçerlilik süresi 2 iş günü içinde dolacak teklifler için temsilciye hatırlatma gönderilir.
8. **Haftalık özet:** Her pazartesi satış müdürüne, kura bağlı riskteki toplam pipeline tutarını gösteren bir rapor iletilir.

Bu akışa küçük bir yapay zekâ adımı da eklendi. Revizyon gereken fırsatlarda, bir dil modeli müşteriye gönderilecek açıklama e-postasının **taslağını** hazırlıyor: teklif tarihi, güncel kur, sapma oranı ve maddeye atıf içeren kısa, sakin bir metin. Taslak, temsilci onaylamadan asla gönderilmiyor. Burada amaç iletişimi hızlandırmak. Müşteri ilişkisini otomasyona bırakmak değil.

### 5. Satış ekibine "kur dili" kazandırmak

Teknik altyapı kadar önemli olan, temsilcilerin kur konusunu müşteriyle nasıl konuşacağıydı. Ekiple birlikte kısa bir konuşma rehberi hazırlandı:

- **Teklif sunumunda:** "Fiyatımızın yaklaşık %65'i ithal ekipmana bağlı. Bu kısmı şeffaf şekilde ayırdık. İşçilik ve hizmet bedelimiz kurdan bağımsız, sabit."
- **Kur maddesi sorulduğunda:** "Madde iki yönlü çalışıyor. Kur düşerse fark sizin lehinize yansıyor. Küçük oynamalarda ise fiyat hiç değişmiyor."
- **Revizyon gerektiğinde:** Revizyonu e-postadan önce telefonla bildirmek, sapma oranını ve maddeyi hatırlatmak, ardından yazılı teyit göndermek.

Bu rehber, değer odaklı satış yaklaşımıyla birlikte kullanıldı. Müşterinin satın alma kararını yalnızca fiyata değil, kurulum süresi, servis güvencesi ve toplam sahip olma maliyetine dayandırması teşvik edildi. Pipeline disiplini ve satış metodolojisi tarafında destek arayan ekipler için [veri odaklı B2B satış ve pipeline yönetimi sunan Sales Corner](https://salescorner.co) bu tür süreçlerin kurgulanmasında yardımcı olabilir.

### 6. ERP ile entegrasyon: teklif kurundan fatura kuruna

Son adım, CRM'deki teklif verisinin muhasebe tarafına doğru aktarılmasıydı. İşletme faturalamayı bir yerli ERP üzerinden yapıyordu. Sipariş kesinleştiğinde fırsat kaydındaki teklif kuru, döviz bileşeni ve kur maddesi bilgisi ERP'ye aktarılıyor. Fatura aşamasında madde kapsamında fark hesaplanması gerekiyorsa bu otomatik olarak işaretleniyordu.

Bu entegrasyonun teknik detayları, CRM ile Logo ve Mikro gibi yerli ERP'ler arasında veri akışının nasıl kurulduğunu anlattığımız [Logo ve Mikro ile CRM entegrasyonu vakasıyla](/blog/logo-mikro-crm-entegrasyonu-kobi-vaka) büyük ölçüde örtüşüyor.

## Müşteriler kur farkı maddesine nasıl tepki verdi?

Ekibin en büyük endişesi, müşterilerin yeni maddeyi reddetmesiydi. Gerçekte tepkiler üç gruba ayrıldı:

- **Doğrudan kabul edenler:** Kendisi de ithalat yapan veya kur riskini yakından tanıyan müşteriler. Ayrıştırılmış yapıyı şeffaflık işareti olarak gördüler.
- **Müzakere edenler:** Eşik oranını yükseltmek (örneğin %3 yerine %5) veya tavan koymak isteyenler. Bu talepler, büyük hacimli ve uzun vadeli müşteriler için satış müdürü onayıyla kabul edildi.
- **Sabit fiyat ısrarı olanlar:** Kamu ihalesi benzeri, bütçesi kesin sabitlenmiş alıcılar. Bu müşterilere ayrı bir fiyat seçeneği sunuldu: daha yüksek tamponlu, kur maddesiz, sabit TL fiyat. Müşteri iki seçenek arasında bilinçli tercih yapabiliyordu.

Bu üçüncü yaklaşım önemli bir ders verdi. Kur riskini fiyatlamak, müşteriye **seçenek sunmakla** birlikte düşünülmeli. "Kur maddeli, daha düşük fiyat" ile "sabit, daha yüksek fiyat" arasında tercih hakkı veren teklifler, satın alma ekiplerinin iç onay süreçlerini de kolaylaştırdı.

## Sonuçlar: ne değişti?

Bu vakada uydurma yüzdeler vermek yerine, işletmenin yönetim toplantılarında gözlemlediği değişimleri aktarıyoruz:

- **Marj öngörülebilirliği arttı.** Teklifte hedeflenen marj ile fatura sonrası gerçekleşen marj arasındaki fark belirgin şekilde daraldı. Kur sıçramaları artık marjı sessizce eritmiyor, maddenin devreye girdiği görünür olaylara dönüşüyor.
- **Keyfi tamponlar ortadan kalktı.** Aynı ürün için farklı temsilcilerin verdiği fiyatlar tutarlı hale geldi. Fiyat itirazlarında "neden geçen ay başka fiyat verdiniz" sorusu azaldı.
- **Revizyonlar sürpriz olmaktan çıktı.** Otomasyon uyarıları sayesinde temsilciler, kur sapmasını müşteri onay vermeden önce fark etti ve süreci proaktif yönetti.
- **Rekabet gücü korundu.** Yüksek tampon yerine düşük tampon artı madde kullanıldığı için teklifler fiyat karşılaştırmalarında daha rekabetçi kaldı.
- **Satış döngüsü netleşti.** Kısa geçerlilik süresi, müşterilerin karar süreçlerini hızlandırmaya teşvik etti. Döngüyü kısaltmanın farklı yollarını [B2B satış döngüsünü kısaltma vakamızda](/blog/b2b-satis-dongusunu-kisaltma-vaka-calismasi) ayrıca incelemiştik.
- **Yönetim görünürlüğü kazandı.** Haftalık rapor, kura bağlı riskteki pipeline tutarını ilk kez tek bakışta gösterdi. Satın alma birimi bu veriyi tedarikçi ödemelerini ve döviz alım zamanlamasını planlamak için de kullanmaya başladı.

## Maliyeti ne kadar?

Böyle bir dönüşümün maliyeti üç kalemden oluşur:

1. **Yazılım:** CRM lisansları (HubSpot, Pipedrive veya Zoho gibi araçların özel alan ve teklif modülü içeren planları) ve n8n. n8n kendi sunucunuzda açık kaynak olarak çalıştırılabilir veya bulut planıyla kullanılabilir. Halihazırda bir CRM kullanan işletmeler için ek yazılım maliyeti genellikle sınırlı kalır.
2. **Kurulum emeği:** Maliyet ayrıştırma, şablon tasarımı, CRM alanları, n8n akışı ve ERP entegrasyonu. Bu ölçekte bir işletme için gerçekçi süre birkaç haftadır. En çok zamanı alan kısım genellikle teknik kurulum değil, maliyet verisinin temizlenmesi ve kur maddesi metninin hukuk ya da mali müşavirle netleştirilmesidir.
3. **Değişim yönetimi:** Satış ekibinin eğitimi, konuşma rehberi ve ilk haftalardaki yakın takip.

Değerlendirmeyi şöyle yapmak gerekir: Örnek hesabımızda tek bir 2 milyon TL'lik teklifte %5'lik kur hareketi 54.600 TL'lik marj kaybı demekti. Aylık birden fazla bu büyüklükte teklif veren bir işletme için kurulum maliyeti, birkaç kur dalgasında kendini çıkarabilir.

## Hangi hatalardan kaçınılmalı?

- **Tek yönlü kur maddesi yazmak:** Yalnızca satıcıyı koruyan maddeler, satın alma ekiplerinde güven sorunu yaratır ve müzakereyi uzatır.
- **Kur kaynağını belirsiz bırakmak:** "Güncel kur" ifadesi yetmez. Hangi kurumun hangi kuru, hangi tarih ve saat esas alınacak açıkça yazılmalı.
- **Tüm fiyatı kura endekslemek:** TL bazlı işçilik ve hizmet bedelini de kura bağlamak, müşteriye haksız görünür.
- **Otomasyona müşteri iletişimini devretmek:** Yapay zekâ taslak hazırlayabilir. Ama revizyon bildirimini temsilcinin bizzat yapması ilişkiyi korur.
- **Vade etkisini unutmak:** Uzun ödeme vadeli satışlarda risk teklif-fatura arasında bitmez. Fatura-tahsilat arasındaki kur etkisi ayrıca ele alınmalı.
- **Hukuki kontrolü atlamak:** Kur maddesinin sözleşme ve fatura uygulamalarıyla uyumu, mutlaka mali müşavir veya hukuk danışmanıyla teyit edilmeli.

## Sık sorulan sorular

### B2B teklifte kur farkı maddesi nasıl yazılmalı?

Madde, döviz bazlı bileşenin toplam içindeki oranını, esas alınan kur kaynağını (örneğin TCMB döviz satış kuru) ve tarihini, revizyonu tetikleyecek sapma eşiğini açıkça belirtmelidir. Maddenin kur düşüşlerinde müşteri lehine de çalışması, kabul edilme ihtimalini belirgin şekilde artırır. Son metni mali müşavir veya hukuk danışmanıyla kontrol etmek gerekir.

### Teklif geçerlilik süresi kur dalgalanmasında kaç gün olmalı?

Kurun hızlı hareket ettiği dönemlerde 5-10 iş günü, birçok B2B KOBİ için makul bir aralıktır. Daha uzun karar süreçleri olan müşteriler için geçerlilik süresi uzatılabilir, ancak bu durumda eşikli kur maddesi mutlaka teklife eklenmelidir. Süresi dolan teklif kaybedilmiş sayılmaz. Güncel kurla yeniden teyit edilmesi yeterlidir.

### Kur takibini otomatikleştirmek için hangi araçlar kullanılabilir?

n8n gibi bir otomasyon aracı, TCMB'nin günlük kur verisini çekip HubSpot, Pipedrive veya Zoho gibi CRM'lerdeki açık teklifleri güncelleyebilir. Eşik aşıldığında satış temsilcisine e-posta, Slack veya Teams üzerinden uyarı gönderebilir. Bu kurgu, ek bir yazılım satın almadan mevcut CRM üzerine kurulabilir.

### Müşteri kur maddesini kabul etmezse ne yapılmalı?

Müşteriye iki seçenek sunmak en etkili yöntemdir: kur maddeli ve daha rekabetçi bir fiyat ya da kur maddesiz ama daha yüksek tamponlu sabit TL fiyat. Böylece müşteri riski kendisinin mi yoksa satıcının mı üstleneceğine bilinçli olarak karar verir. Büyük hacimli müşteriler için eşik oranı veya tavan konusunda esneklik de değerlendirilebilir.

## Sonuç

Kur dalgalanması, ithal girdiyle çalışan B2B KOBİ'ler için kontrol edilemeyen bir dış faktördür. Ama teklif fiyatlamasındaki etkisi büyük ölçüde yönetilebilir. Bu vakada fark yaratan şey tek bir araç değildi. Maliyetin döviz payına göre ayrıştırılması, kısa geçerlilik süresi, iki yönlü eşikli kur maddesi, CRM'de görünür kur alanları ve n8n ile kurulan günlük takip birlikte çalıştı. Sonuçta marj sessizce erimek yerine öngörülebilir hale geldi, satış ekibi tutarlı fiyat vermeye başladı ve müşteriyle kur konuşması bir çatışma değil, şeffaf bir pazarlık maddesi oldu.

Teklif sürecinizi kur riskine karşı yeniden kurgulamak, CRM'inize kur alanları ve otomatik uyarılar eklemek ya da n8n ile ERP-CRM veri akışınızı bağlamak istiyorsanız, [Corner Group ekibiyle iletişime geçin](/iletisim). İşletmenizin maliyet yapısına uygun bir yol haritasını birlikte çıkaralım.
