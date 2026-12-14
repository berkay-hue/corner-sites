---
title: "Pipeline Aşama Dönüşüm Oranı Nasıl Hesaplanır? Örnekli"
description: "Pipeline'da her aşamanın dönüşüm oranını formülüyle nasıl hesaplayacağınızı ve darboğazları gerçek bir örnekle nasıl bulacağınızı adım adım anlatıyoruz."
date: "2026-12-14"
category: "Pipeline"
image: "https://images.pexels.com/photos/8171183/pexels-photo-8171183.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Pipeline Aşama Dönüşüm Oranı Nasıl Hesaplanır? Örnekli"
alt: "pipeline-stage-conversion-rate"
---

Pipeline aşama dönüşüm oranı, bir aşamaya giren fırsatların yüzde kaçının bir sonraki aşamaya geçtiğini gösterir. Formül şudur: **Aşama dönüşüm oranı = (Bir sonraki aşamaya geçen fırsat sayısı ÷ İlgili aşamaya giren fırsat sayısı) × 100.** Örneğin keşif görüşmesi aşamasına 160 fırsat girdiyse ve bunların 96'sı demo aşamasına geçtiyse, bu aşamanın dönüşüm oranı %60'tır.

Bu basit oran, satış ekibinin nerede fırsat kaybettiğini, hedefe ulaşmak için kaç lead gerektiğini ve hangi aşamaya odaklanmanın en fazla gelir getireceğini gösterir. Bu yazıda formülü, doğru veri setini nasıl seçeceğinizi, gerçekçi bir B2B örneğini, Excel'de nasıl hesaplayacağınızı ve en sık yapılan hesaplama hatalarını adım adım ele alıyoruz.

## Pipeline aşama dönüşüm oranı neyi ölçer?

Çoğu satış ekibi tek bir metriğe bakar: kazanma oranı. "Fırsatlarımızın yüzde kaçını kapatıyoruz?" sorusu önemlidir ama tek başına yeterli değildir. Kazanma oranı size sonucu söyler, sorunun nerede olduğunu söylemez.

Aşama dönüşüm oranı ise pipeline'ı parçalara ayırır. Fırsatların nerede elendiğini gösterir:

- **Nitelikli lead'den keşif görüşmesine:** Prospecting ve ilk temas kalitesi
- **Keşif görüşmesinden demoya:** İhtiyaç analizinin derinliği ve doğru müşteri seçimi
- **Demodan teklife:** Çözümün müşterinin problemine ne kadar oturduğu
- **Tekliften müzakereye:** Fiyatlandırma, değer anlatımı ve karar verici erişimi
- **Müzakereden kazanmaya:** Kapanış becerisi, itiraz yönetimi ve rekabet

Kazanma oranınız %4,5 olabilir. Ama bu oranın düşük olmasının nedeni demoların kötü gitmesi mi, yoksa tekliflerin fiyatta takılması mı? Bunu yalnızca aşama bazlı oranlar gösterir. Genel kazanma oranının farklı hesaplama yöntemlerini merak ediyorsanız [satışta kazanma oranı (win rate) hesaplama rehberimiz](/blog/satista-kazanma-orani-win-rate-nasil-hesaplanir) bu yazıyı iyi tamamlar.

## Aşama dönüşüm oranı formülü nedir?

Temel formül:

**Aşama dönüşüm oranı (%) = (N+1. aşamaya ulaşan fırsat sayısı ÷ N. aşamaya ulaşan fırsat sayısı) × 100**

Burada kritik kelime "ulaşan"dır. Bir aşamada şu an duran fırsatları değil, o aşamaya **en az bir kez ulaşmış** fırsatları sayarsınız. Bu ayrım, hesaplamanın doğru çıkmasının temelidir; aşağıda neden önemli olduğunu göreceğiz.

### Aşamadan aşamaya oran ile kümülatif oran arasındaki fark

İki farklı oran hesaplanır ve ikisi de işe yarar:

1. **Aşamadan aşamaya (stage-to-stage) oran:** Bir aşamadan hemen sonrakine geçiş. Örneğin demo → teklif: %50.
2. **Kümülatif (stage-to-close) oran:** Bir aşamadan kazanılmış satışa kadar olan toplam dönüşüm. Örneğin demo aşamasındaki bir fırsatın kazanılma olasılığı: %18,75.

Kümülatif oran, aşamadan aşamaya oranların çarpılmasıyla bulunur. Bu ikinci oran, tahminleme ve ağırlıklı pipeline hesabında doğrudan kullanılır.

## Adım adım nasıl hesaplanır?

### 1. Aşama tanımlarını netleştirin

Hesaplamaya başlamadan önce her aşamanın giriş ve çıkış kriterleri yazılı olmalıdır. "Demo yapıldı" bir satış temsilcisi için ürünün ekran paylaşımıyla gösterilmesi, bir başkası için 10 dakikalık tanıtım videosu göndermesi anlamına geliyorsa, oranlarınız anlamsız olur. Bu konuda [satış pipeline aşamalarının nasıl tanımlanacağını anlatan rehberimizdeki](/blog/satis-pipeline-asamalari-nasil-tanimlanir) örnek çıkış kriterlerinden yararlanabilirsiniz.

### 2. Bir kohort seçin

Kohort, aynı zaman diliminde pipeline'a giren fırsat grubudur. Örneğin "1 Ocak – 31 Mart arasında oluşturulan tüm fırsatlar". Kohort yöntemi, her fırsatı başından sonuna kadar izlemenizi sağlar ve en güvenilir sonuçları verir.

### 3. Kohortun olgunlaşmasını bekleyin

Satış döngünüz ortalama 75 gün sürüyorsa, mart sonunda oluşturulan fırsatların büyük kısmı nisan başında hâlâ açıktır. Kohortu çok erken ölçerseniz, son aşamaların dönüşüm oranı yapay olarak düşük çıkar. Pratik kural: **Kohortun son fırsatı oluşturulduktan sonra en az bir ortalama satış döngüsü kadar bekleyin** ya da açık fırsatları hesaplamadan ayrıca not edin.

### 4. Her fırsat için "ulaşılan en yüksek aşama" bilgisini çıkarın

CRM'den her fırsatın ulaştığı en ileri aşamayı alın. Kaybedilen bir fırsat teklif aşamasında kaybedildiyse, ulaşılan en yüksek aşaması "Teklif"tir. Bu fırsat nitelikli lead, keşif ve demo aşamalarından geçmiş sayılır.

### 5. Her aşamaya ulaşan fırsatları sayın ve oranlayın

Her aşama için "bu aşamaya veya daha ilerisine ulaşan" fırsatları sayın. Sonra her aşamanın sayısını bir öncekine bölün.

### 6. Kümülatif oranları hesaplayın

Son aşamadan geriye doğru oranları çarparak her aşamanın kazanmaya dönüşme olasılığını bulun.

## Örnek: 5 aşamalı bir B2B pipeline'da hesaplama

Bir B2B yazılım şirketinin ilk çeyrekte oluşturduğu fırsatları ele alalım. Kohort olgunlaştıktan sonra veriler şöyle:

| Aşama | Bu aşamaya ulaşan fırsat | Bir sonraki aşamaya dönüşüm |
|---|---|---|
| 1. Nitelikli lead (SQL) | 400 | 160 ÷ 400 = **%40** |
| 2. Keşif görüşmesi | 160 | 96 ÷ 160 = **%60** |
| 3. Demo / çözüm sunumu | 96 | 48 ÷ 96 = **%50** |
| 4. Teklif | 48 | 30 ÷ 48 = **%62,5** |
| 5. Müzakere | 30 | 18 ÷ 30 = **%60** |
| Kazanıldı | 18 | – |

**Uçtan uca dönüşüm:** 18 ÷ 400 = **%4,5**

Sağlamasını yapalım: 0,40 × 0,60 × 0,50 × 0,625 × 0,60 = 0,045. Aşama oranlarının çarpımı, uçtan uca dönüşüme eşit çıkıyor. Bu eşitlik tutmuyorsa veri setinizde bir tutarsızlık (örneğin farklı kohortlar ya da eksik aşama kayıtları) vardır.

### Kümülatif oranları çıkaralım

Her aşamadaki bir fırsatın kazanılma olasılığı:

- **Müzakere → Kazanıldı:** %60
- **Teklif → Kazanıldı:** 0,625 × 0,60 = **%37,5**
- **Demo → Kazanıldı:** 0,50 × 0,375 = **%18,75**
- **Keşif → Kazanıldı:** 0,60 × 0,1875 = **%11,25**
- **SQL → Kazanıldı:** 0,40 × 0,1125 = **%4,5**

Bu rakamlar artık tahmin yapmanın temelidir. Pipeline'ınızda teklif aşamasında 500.000 TL'lik bir fırsat varsa, bu fırsatın beklenen değeri 500.000 × 0,375 = 187.500 TL'dir. Bu mantığı tüm pipeline'a uyguladığınızda ağırlıklı pipeline değerini elde edersiniz.

## Bu oranlarla hedefe kaç fırsat gerektiğini nasıl bulursunuz?

Aşama dönüşüm oranlarının en güçlü kullanım alanı **tersine huni hesabıdır**. Gelir hedefinden geriye doğru giderek her aşamada kaç fırsata ihtiyaç duyduğunuzu bulursunuz.

Aynı şirketin bir sonraki çeyrek için hedefi 2.400.000 TL yeni satış olsun. Ortalama anlaşma büyüklüğü 120.000 TL.

1. **Gereken kazanılmış anlaşma:** 2.400.000 ÷ 120.000 = **20 anlaşma**
2. **Gereken müzakere fırsatı:** 20 ÷ 0,60 = 33,3 → **34 fırsat**
3. **Gereken teklif:** 20 ÷ 0,375 = 53,3 → **54 teklif**
4. **Gereken demo:** 20 ÷ 0,1875 = 106,7 → **107 demo**
5. **Gereken keşif görüşmesi:** 20 ÷ 0,1125 = 177,8 → **178 görüşme**
6. **Gereken SQL:** 20 ÷ 0,045 = 444,4 → **445 nitelikli lead**

Bu tablo, satış yöneticisinin "Hedefi tutturmak için ne kadar aktiviteye ihtiyacımız var?" sorusunu rakamla cevaplar. Çeyrek başında yalnızca 300 SQL üretebileceğinizi biliyorsanız, ya lead üretimini artırmanız ya da dönüşüm oranlarını iyileştirmeniz gerektiğini en baştan görürsünüz. Bu hesap, [pipeline coverage oranının nasıl hesaplandığını anlattığımız yazıdaki](/blog/pipeline-coverage-orani-nasil-hesaplanir) kapsama hedefini belirlemekle de doğrudan bağlantılıdır.

Üst huni hacmi sorunsa, yani yeterli nitelikli lead üretemiyorsanız, bu iş çoğu zaman dışarıdan destekle daha hızlı çözülür. B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti sunan SAAS Corner](https://saascorner.co) bu tür hacim açıklarını kapatmaya odaklanır.

## Hangi aşamayı iyileştirmek daha çok gelir getirir?

Aşama oranlarını bildiğinizde, iyileştirme senaryolarını rakamla karşılaştırabilirsiniz. Aynı 400 SQL ile iki farklı senaryoya bakalım:

**Senaryo A – Keşif → Demo oranı %60'tan %70'e çıkıyor:**
0,40 × 0,70 × 0,50 × 0,625 × 0,60 = %5,25 → 400 × 0,0525 = **21 anlaşma**

**Senaryo B – SQL sayısı %10 artıyor (440 SQL), oranlar aynı:**
440 × 0,045 = 19,8 → **yaklaşık 20 anlaşma**

Tek bir aşamadaki 10 puanlık iyileşme, lead hacmini %10 artırmaktan daha fazla anlaşma getiriyor. Üstelik dönüşüm iyileştirmesi genellikle daha az maliyetlidir: daha iyi bir keşif görüşmesi çerçevesi, daha net bir nitelendirme kriteri ya da daha iyi hazırlanmış bir demo senaryosu çoğu zaman ek reklam bütçesi veya ek SDR maaşı gerektirmez.

Senaryo A'daki 3 ek anlaşma, 120.000 TL ortalama değerle **360.000 TL** ek gelir demektir. Bu tür hesaplar, yönetim kuruluna veya kurucuya "neden bu aşamaya yatırım yapmalıyız?" sorusunu cevaplamak için güçlü bir argümandır.

## Hangi aşamada sorun olduğunu nasıl anlarsınız?

Tek başına bir oran iyi ya da kötü değildir. Anlamlı olması için karşılaştırma gerekir. Dört tür karşılaştırma yapın:

1. **Zaman içinde karşılaştırma:** Bu çeyreğin demo → teklif oranı geçen çeyreğe göre %55'ten %42'ye düştüyse, bir şey değişmiştir. Yeni bir rakip mi çıktı, fiyat mı güncellendi, demo yapan kişi mi değişti?
2. **Temsilci bazlı karşılaştırma:** Ekip ortalaması keşif → demo için %60 iken bir temsilcide %35 ise, bu kişi ya keşif görüşmelerini yüzeysel yapıyor ya da niteliksiz lead'leri pipeline'a alıyordur. Tersine, bir temsilcide %90 görünüyorsa, aşamaları gerçekten yaşanmadan ilerletiyor olabilir.
3. **Kaynak bazlı karşılaştırma:** İnbound lead'lerle outbound lead'lerin dönüşüm oranları genellikle farklıdır. İkisini aynı havuzda ölçerseniz, kanal karışımı değiştiğinde oranlar sebepsiz yere dalgalanır gibi görünür.
4. **Segment bazlı karşılaştırma:** KOBİ ve kurumsal müşterilerde, farklı sektörlerde ya da farklı ürün paketlerinde dönüşüm davranışı ayrışır. Kurumsal fırsatlarda teklif → müzakere oranı yüksek ama müzakere süresi uzun olabilir.

Dönüşüm oranının düşmesi kadar, fırsatların bir aşamada uzun süre beklemesi de sinyal verir. Oran normal görünse bile fırsatlar aylarca aynı aşamada kalıyorsa, gerçek sorun gizlenmiş olabilir. Bu durumu yakalamak için [pipeline'da takılan fırsatların nasıl tespit edileceğini anlattığımız rehbere](/blog/pipelinede-takilan-firsatlar-tespit) göz atabilirsiniz.

## Excel'de nasıl hesaplanır?

CRM'inizin raporlama modülü yetersizse veya veriyi bağımsız kontrol etmek istiyorsanız, Excel veya Google Sheets yeterlidir.

**Veri yapısı:** CRM'den şu sütunlarla bir dışa aktarım alın:

- A sütunu: Fırsat adı
- B sütunu: Oluşturulma tarihi
- C sütunu: Ulaşılan en yüksek aşama numarası (1 = SQL, 2 = Keşif, 3 = Demo, 4 = Teklif, 5 = Müzakere, 6 = Kazanıldı)
- D sütunu: Durum (Açık / Kazanıldı / Kaybedildi)
- E sütunu: Kaynak (Inbound / Outbound / Referans vb.)

**Her aşamaya ulaşan fırsat sayısı:** Türkçe Excel'de şu formülü kullanın:

- Keşif aşamasına ulaşanlar: `=EĞERSAY(C:C;">=2")`
- Demo aşamasına ulaşanlar: `=EĞERSAY(C:C;">=3")`

**Aşama dönüşüm oranı (Keşif → Demo):**

`=EĞERSAY(C:C;">=3")/EĞERSAY(C:C;">=2")`

Hücreyi yüzde biçimine çevirdiğinizde oran görünür.

**Kaynak bazlı kırılım:** Yalnızca outbound fırsatlar için:

`=ÇOKEĞERSAY(C:C;">=3";E:E;"Outbound")/ÇOKEĞERSAY(C:C;">=2";E:E;"Outbound")`

**Açık fırsatları dışarıda bırakmak:** Kohort henüz olgunlaşmadıysa, son aşamalarda yalnızca kapanmış fırsatlara bakmak daha sağlıklı olabilir. Bunun için D sütununa "Açık" olmayan koşulunu ekleyin:

`=ÇOKEĞERSAY(C:C;">=6";D:D;"<>Açık")/ÇOKEĞERSAY(C:C;">=5";D:D;"<>Açık")`

"Ulaşılan en yüksek aşama" sütununu her fırsat için tek bir sayı olarak tutmanın avantajı, formüllerin basit kalması ve aşama atlama gibi durumların otomatik olarak doğru sayılmasıdır.

## Hesaplamada en sık yapılan hatalar nelerdir?

### Anlık görüntü (snapshot) verisiyle hesaplamak

"Şu an demo aşamasında 40 fırsat, teklif aşamasında 20 fırsat var, o hâlde dönüşüm %50" demek yanlıştır. Bu iki sayı farklı zamanlarda pipeline'a girmiş, farklı hızlarda ilerleyen fırsatları gösterir. Teklif aşamasındaki 20 fırsatın çoğu, şu an demoda olan 40 fırsattan gelmemiştir. Anlık görüntü, pipeline'ın şeklini anlamak için faydalıdır ama dönüşüm oranı için değil.

### Aşama atlayan fırsatları yanlış saymak

Bazı fırsatlar keşiften doğrudan teklife geçer; müşteri demoya ihtiyaç duymadan fiyat ister. Bu fırsatı demo aşamasında saymazsanız, demo → teklif oranınız yapay olarak yükselir; çünkü teklif sayısı demo sayısından bağımsız şişer. "Ulaşılan en yüksek aşama" yöntemi bu sorunu çözer: Teklife ulaşan fırsat, demodan da geçmiş kabul edilir.

### Geri dönen fırsatları iki kez saymak

Bir fırsat teklif aşamasından demo aşamasına geri alınabilir (örneğin yeni bir karar verici devreye girdiğinde). Aşama geçmişini olay bazlı sayarsanız, bu fırsat demo aşamasına iki kez girmiş görünür. Her fırsatı aşama başına yalnızca bir kez sayın.

### Açık fırsatları kayıp gibi değerlendirmek

Kohort olgunlaşmadan yapılan hesapta, henüz müzakerede olan fırsatlar "kazanılmadı" olarak görünür ve son aşamanın oranı olduğundan düşük çıkar. Ya kohortun olgunlaşmasını bekleyin ya da son aşamaları yalnızca kapanmış fırsatlarla hesaplayın.

### Çok küçük örneklemle karar vermek

Müzakere aşamasına 5 fırsat ulaştıysa ve 3'ü kazanıldıysa oran %60'tır; ama bir fırsat farklı sonuçlansaydı oran %40 ya da %80 olurdu. Küçük sayılarla çalışırken oranları birkaç çeyreği birleştirerek hesaplayın ve tek bir ayın dalgalanmasına göre strateji değiştirmeyin.

### Aşama tanımlarının kişiden kişiye değişmesi

Ekipte herkes "Teklif" aşamasını farklı yorumluyorsa, hesap ne kadar doğru yapılsa da sonuç yanıltıcıdır. Aşama çıkış kriterlerini CRM'de zorunlu alanlarla destekleyin: Örneğin teklif aşamasına geçmek için "teklif dokümanı eklendi" alanının dolu olması şartı koyun.

## İyi bir aşama dönüşüm oranı kaç olmalı?

Herkese uyan bir sayı yoktur. Dönüşüm oranları; satış modeli, ortalama anlaşma büyüklüğü, hedef segment, lead kaynağı ve aşama tanımlarının ne kadar sıkı olduğuna göre büyük farklılık gösterir. Başka bir şirketin oranlarını kendi pipeline'ınızla kıyaslamak, çoğu zaman aynı adı taşıyan ama farklı içerikteki aşamaları karşılaştırmak anlamına gelir.

Daha işe yarar yaklaşım şudur:

- **Kendi geçmişinizi referans alın.** Son 3-4 çeyreğin ortalaması sizin gerçekçi kıyas noktanızdır.
- **Huninin şekline bakın.** Bir aşamadaki oran, diğerlerinden belirgin biçimde düşükse, büyük ihtimalle darboğaz oradadır.
- **Çok yüksek oranlara da şüpheyle yaklaşın.** Bir aşamada neredeyse tüm fırsatlar ilerliyorsa, o aşama gerçek bir eleme yapmıyor olabilir. Bu durumda aşama ya gereksizdir ya da giriş kriteri gevşektir.
- **Erken aşamalarda düşük oran normaldir.** Nitelendirmenin amacı zaten uygun olmayan fırsatları elemektir. Sorun, eleme geç aşamalarda olduğunda başlar; çünkü o noktaya kadar çok fazla satış zamanı harcanmıştır.

## Dönüşüm oranları tahminlemede nasıl kullanılır?

Aşama bazlı kümülatif oranlar, satış tahmininin en yaygın yöntemlerinden birinin temelini oluşturur. Pipeline'daki her fırsatın değeri, bulunduğu aşamanın kazanılma olasılığıyla çarpılır ve toplanır.

Örnek pipeline:

- Müzakere aşamasında toplam 600.000 TL × %60 = 360.000 TL
- Teklif aşamasında toplam 900.000 TL × %37,5 = 337.500 TL
- Demo aşamasında toplam 1.200.000 TL × %18,75 = 225.000 TL
- Keşif aşamasında toplam 1.600.000 TL × %11,25 = 180.000 TL

**Toplam beklenen değer:** 1.102.500 TL

Buradaki olasılıkların CRM'in varsayılan değerlerinden (örneğin her aşamaya otomatik %10, %25, %50, %75) değil, kendi geçmiş verinizden gelmesi tahminin gerçekçiliğini ciddi biçimde artırır. Bu yöntemi kapanış tarihleri, temsilci yargısı ve dönemsellik gibi faktörlerle birleştirmek için [pipeline'dan gerçekçi satış tahmini yapma rehberimizi](/blog/satis-tahmini-nasil-yapilir) inceleyebilirsiniz.

Dikkat edilmesi gereken bir nokta: Kümülatif oranlar ortalamadır. Tek bir büyük fırsatın sonucu, beklenen değerden çok farklı olabilir. Pipeline'ınızda az sayıda büyük anlaşma varsa, ağırlıklı toplamı fırsat bazlı değerlendirmeyle birlikte kullanın.

## Yapay zeka ve otomasyon bu süreçte ne kazandırır?

Aşama dönüşüm oranını bir kez hesaplamak kolaydır. Zor olan, bunu her ay, her temsilci, her kaynak ve her segment için tutarlı biçimde tekrarlamaktır. Manuel takipte üç sorun ortaya çıkar: Veri eksik girilir, aşama değişiklikleri geç kaydedilir ve raporlar hazırlanana kadar fırsat geçmiş olur.

Otomasyon bu noktada somut fayda sağlar:

- **Aşama geçişlerinin otomatik kaydı:** Toplantı takviminden, e-posta etkileşiminden veya doküman gönderiminden yola çıkarak aşama değişikliği önerileri üretilebilir. Böylece "demo yapıldı ama CRM'de hâlâ keşifte görünüyor" türü gecikmeler azalır.
- **Zorunlu alan kontrolleri:** Fırsat bir aşamaya taşındığında çıkış kriterlerinin karşılanıp karşılanmadığı otomatik kontrol edilir.
- **Haftalık dönüşüm raporları:** Kohort bazlı oranlar, temsilci ve kaynak kırılımlarıyla her hafta otomatik hazırlanıp satış yöneticisine iletilebilir.
- **Anormallik uyarıları:** Bir temsilcinin ya da kanalın dönüşüm oranı geçmiş ortalamasından belirgin şekilde saptığında uyarı üretilir.
- **Kayıp nedenlerinin sınıflandırılması:** Görüşme notları ve e-posta yazışmaları yapay zekayla analiz edilerek fırsatların hangi aşamada ve hangi gerekçeyle kaybedildiği daha tutarlı biçimde etiketlenir.

Bu sayede satış yöneticisi rapor hazırlamaya değil, rakamların söylediği soruna odaklanır.

## Sık sorulan sorular

### Aşama dönüşüm oranı ile kazanma oranı aynı şey mi?

Hayır. Kazanma oranı, pipeline'a giren ya da kapanan fırsatların yüzde kaçının kazanıldığını gösteren tek bir sayıdır. Aşama dönüşüm oranı ise her aşama geçişini ayrı ayrı ölçer; tüm aşama oranlarının çarpımı uçtan uca kazanma oranını verir.

### Aşama dönüşüm oranı ne sıklıkla hesaplanmalı?

Çoğu B2B ekip için aylık takip ve çeyreklik derinlemesine analiz yeterlidir. Satış döngünüz uzunsa, kohortların olgunlaşmasını beklemek için çeyreklik veya altı aylık veri setleriyle çalışmak daha güvenilir sonuç verir.

### Aşama atlayan fırsatlar nasıl sayılmalı?

En sağlıklı yöntem, her fırsatın ulaştığı en yüksek aşamayı esas almaktır. Keşiften doğrudan teklife geçen bir fırsat, demo aşamasından da geçmiş kabul edilir; böylece sonraki aşamaların oranı yapay olarak şişmez.

### Dönüşüm oranı düşük olan aşamayı nasıl iyileştiririm?

Önce o aşamada kaybedilen fırsatların kayıp nedenlerini, temsilci ve kaynak kırılımlarını inceleyin. Sorun genellikle önceki aşamadaki zayıf nitelendirmeden, belirsiz aşama tanımından ya da o aşamadaki görüşmenin yapısından kaynaklanır; iyileştirmeyi bu teşhise göre planlayın.

## Sonuç

Pipeline aşama dönüşüm oranı, satış ekibinizin nerede güçlü, nerede zayıf olduğunu gösteren en pratik teşhis aracıdır. Formül basittir: bir sonraki aşamaya ulaşan fırsat sayısını, ilgili aşamaya ulaşan fırsat sayısına bölersiniz. Asıl fark, hesaplamanın doğru veri setiyle yapılmasında ortaya çıkar: kohort bazlı veri, ulaşılan en yüksek aşama mantığı, net aşama tanımları ve olgunlaşmış fırsatlar.

Bu oranlar bir kez doğru çıkarıldığında; hedefe kaç lead gerektiğini hesaplamak, hangi aşamaya yatırım yapmanın daha çok gelir getireceğini görmek ve pipeline'dan gerçekçi tahmin üretmek mümkün hale gelir. Örneğimizde tek bir aşamadaki 10 puanlık iyileşmenin, lead hacmini %10 artırmaktan daha fazla anlaşma getirdiğini gördük.

Aşama dönüşüm oranlarınızı her ay manuel hesaplamak yerine CRM'inizden otomatik olarak çıkarmak, temsilci ve kaynak bazlı kırılımları düzenli raporlamak ve darboğazları zamanında yakalamak istiyorsanız, Sales Corner olarak pipeline otomasyonu kurulumunda size destek olabiliriz. [Bizimle bir görüşme planlayın](/iletisim), satış sürecinize uygun yapıyı birlikte tasarlayalım.
