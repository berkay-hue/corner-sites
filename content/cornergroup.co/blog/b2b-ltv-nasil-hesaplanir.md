---
title: "B2B LTV Nasıl Hesaplanır? KOBİ İçin Formül ve Örnek"
description: "B2B'de müşteri yaşam boyu değeri (LTV) nasıl hesaplanır? KOBİ'ler için formül, somut örnek hesap ve LTV/CAC oranının yorumu adım adım anlatılıyor."
date: "2026-12-28"
category: "Strateji"
image: "https://images.pexels.com/photos/8069509/pexels-photo-8069509.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "B2B LTV Nasıl Hesaplanır? KOBİ İçin Formül ve Örnek"
alt: "how-to-calculate-b2b-ltv"
---

B2B'de LTV (müşteri yaşam boyu değeri), bir müşterinin sizinle çalıştığı süre boyunca bıraktığı **brüt kârın** toplamıdır. En pratik formül şudur: **LTV = Müşteri başına ortalama aylık gelir × Brüt kâr marjı × Ortalama müşteri ömrü (ay)**. Müşteri ömrünü bilmiyorsanız **1 ÷ aylık müşteri kayıp oranı (churn)** ile tahmin edebilirsiniz. Örneğin aylık 4.000 TL ödeyen, %80 brüt marjla çalıştığınız ve aylık %2,5 churn yaşadığınız bir müşteri grubunun LTV'si yaklaşık 128.000 TL'dir.

Bu rakam KOBİ'ler için soyut bir finans metriği değildir. Bir müşteriyi kazanmak için ne kadar harcayabileceğinizi, hangi segmente odaklanmanız gerektiğini ve satış ekibine ne kadar komisyon ödeyebileceğinizi doğrudan belirler. Bu yazıda LTV'yi abonelik modeli için de, tekrarlı sipariş ve proje bazlı çalışan B2B işletmeler için de adım adım, gerçekçi rakamlarla hesaplayacağız.

## B2B LTV nedir ve KOBİ için neden bu kadar önemli?

LTV (Lifetime Value), bazı kaynaklarda CLV veya CLTV olarak da geçer. Basitçe şu soruyu cevaplar: **"Ortalama bir müşteri, ilişkimiz bittiğinde bize toplamda ne kadar kazandırmış olacak?"**

B2C'de tek bir müşterinin değeri genellikle düşüktür ve büyük sayılarla çalışılır. B2B'de durum farklıdır:

- Müşteri sayısı azdır, her müşterinin değeri yüksektir.
- Satış döngüleri uzundur, müşteri kazanma maliyeti (CAC) ciddi bir rakama ulaşır.
- Müşteriler genellikle yıllarca kalır ve zamanla daha fazla ürün veya hizmet satın alır.
- Tek bir büyük müşterinin kaybı aylık geliri belirgin şekilde sarsabilir.

KOBİ'ler için LTV'nin kritik olmasının asıl nedeni **sınırlı kaynaktır**. Büyük şirketler hatalı bir müşteri edinme kanalını aylarca finanse edebilir. KOBİ'de ise yanlış segmente yapılan altı aylık yatırım nakit akışını ciddi şekilde zorlayabilir. LTV'yi bilen bir KOBİ şu kararları veriye dayanarak verir:

- Bir müşteriyi kazanmak için en fazla ne kadar harcanabilir?
- Hangi müşteri segmenti gerçekten kârlı?
- Satış temsilcisine verilecek komisyon sürdürülebilir mi?
- Müşteriyi elde tutmaya yatırım yapmak mı, yeni müşteri bulmak mı daha mantıklı?

## LTV hesaplamak için hangi verilere ihtiyacınız var?

Hesaplamaya başlamadan önce dört temel veriyi toplamanız gerekir. Bunların çoğu muhasebe yazılımınızda ve CRM'inizde zaten vardır; mesele onları bir araya getirmektir.

1. **Müşteri başına ortalama gelir (ARPA):** Belirli bir dönemde, örneğin son 12 ayda, aktif müşterilerden elde edilen toplam gelirin müşteri sayısına bölünmesi. Abonelik modelinde aylık, sipariş modelinde yıllık bakmak daha anlamlıdır.
2. **Brüt kâr marjı:** Gelirden doğrudan maliyetler düşüldükten sonra kalan oran. Yazılım şirketinde sunucu, lisans ve müşteri destek maliyetleri; üretim veya dağıtım şirketinde ham madde, lojistik ve doğrudan işçilik bu kalemdedir.
3. **Müşteri kayıp oranı (churn):** Belirli bir dönemde kaybedilen müşterilerin, dönem başındaki müşteri sayısına oranı.
4. **Ortalama müşteri ömrü:** Bir müşterinin sizinle ortalama kaç ay veya yıl çalıştığı. Doğrudan ölçebiliyorsanız onu kullanın; ölçemiyorsanız churn'den türetin.

Bir de **genişleme geliri** var: Mevcut müşterilerin zamanla paket yükseltmesi, ek kullanıcı alması veya sipariş hacmini artırması. Bunu ilk hesaplamada dışarıda bırakıp ikinci aşamada eklemenizi öneririz.

### Churn nasıl hesaplanır?

Ay başında 200 aktif müşteriniz var ve ay içinde 5 müşteri sözleşmesini sonlandırdı diyelim:

**Aylık churn = 5 ÷ 200 = %2,5**

Burada sık yapılan bir hata var: Ay içinde kazanılan yeni müşterileri paydaya eklemek. Bu, churn'ü olduğundan düşük gösterir. Payda her zaman **dönem başındaki** müşteri sayısı olmalıdır.

Tek bir ayın verisi yanıltıcı olabilir. Daha sağlıklı bir yaklaşım, son 6 veya 12 ayın ortalamasını almaktır. Müşteri sayınız düşükse (örneğin 30-40 müşteri) yıllık churn'e bakmak daha istikrarlı bir sonuç verir.

## Temel LTV formülü nedir?

LTV'yi üç farklı olgunluk seviyesinde hesaplayabilirsiniz. KOBİ'lerin çoğu için ikinci formül yeterlidir.

### 1. Gelir bazlı (basit) LTV

**LTV = ARPA × Ortalama müşteri ömrü**

Hızlı bir fikir verir ama yanıltıcıdır, çünkü maliyetleri hesaba katmaz. %80 marjla çalışan bir yazılım şirketiyle %15 marjla çalışan bir distribütör aynı gelir bazlı LTV'ye sahip olabilir ama ikisinin müşteri başına bıraktığı değer çok farklıdır.

### 2. Brüt kâr bazlı LTV (önerilen)

**LTV = ARPA × Brüt kâr marjı × Ortalama müşteri ömrü**

veya müşteri ömrünü churn'den türetiyorsanız:

**LTV = (ARPA × Brüt kâr marjı) ÷ Churn oranı**

Bu formül, müşteri edinme maliyetiyle karşılaştırılabilecek gerçek değeri verir. Bu yazıdaki örneklerin tamamında bu formülü kullanacağız.

### 3. Genişleme gelirli LTV

**LTV ≈ (ARPA × Brüt kâr marjı) ÷ (Churn oranı − Aylık genişleme oranı)**

Mevcut müşterilerden düzenli ek gelir elde ediyorsanız bu formül daha gerçekçidir. Ancak dikkatli kullanılmalıdır; aşağıda nedenini açıklıyoruz.

## Adım adım örnek: Abonelik modelinde çalışan bir B2B yazılım KOBİ'si

Varsayımsal bir örnek üzerinden gidelim: KOBİ'lere stok yönetim yazılımı satan, 200 aktif müşterisi olan bir şirket.

### Adım 1: Aylık ortalama geliri bulun

Son ayda aboneliklerden elde edilen toplam gelir 800.000 TL ve aktif müşteri sayısı 200.

**ARPA = 800.000 ÷ 200 = 4.000 TL/ay**

### Adım 2: Brüt kâr marjını hesaplayın

Aynı ay içindeki doğrudan maliyetler:

- Sunucu ve altyapı: 60.000 TL
- Üçüncü parti lisanslar: 40.000 TL
- Müşteri destek ekibi maliyeti: 60.000 TL

Toplam doğrudan maliyet 160.000 TL.

**Brüt kâr marjı = (800.000 − 160.000) ÷ 800.000 = %80**

Müşteri destek maliyetini brüt marja dahil etmeyi unutmayın. Birçok KOBİ bunu genel gider olarak görür ve marjı olduğundan yüksek hesaplar.

### Adım 3: Churn'ü ve müşteri ömrünü hesaplayın

Son 12 ayda her ay ortalama 5 müşteri kaybedilmiş, ay başı ortalama müşteri sayısı 200.

**Aylık churn = %2,5**
**Ortalama müşteri ömrü = 1 ÷ 0,025 = 40 ay**

### Adım 4: LTV'yi hesaplayın

**LTV = 4.000 × 0,80 × 40 = 128.000 TL**

Yani bu şirket için ortalama bir müşteri, ilişki boyunca 128.000 TL brüt kâr bırakıyor. Gelir bazlı LTV ise 160.000 TL olurdu; aradaki 32.000 TL farkı görmezden gelmek, müşteri edinmeye gereğinden fazla para harcamanıza yol açabilir.

### Adım 5: Genişleme gelirini ekleyin (opsiyonel)

Diyelim ki mevcut müşteriler ek kullanıcı ve modül satın alarak toplam aylık geliri ortalama %0,5 artırıyor.

**LTV ≈ 3.200 ÷ (0,025 − 0,005) = 3.200 ÷ 0,02 = 160.000 TL**

Burada önemli bir uyarı var: Genişleme oranı churn'e yaklaştıkça formül sonsuza doğru gider ve anlamsız sonuçlar üretir. Bu yüzden genişleme gelirli LTV'yi kullanırken **müşteri ömrünü 5 yılla (60 ay) sınırlamak** pratik ve muhafazakâr bir yaklaşımdır. Yatırımcıya veya ortaklara sunum yapıyorsanız her iki rakamı da gösterin, ama bütçe kararlarını temkinli olan üzerinden verin.

## Abonelik dışı B2B işlerde LTV nasıl hesaplanır?

Her B2B KOBİ abonelik modeliyle çalışmaz. Üretici, toptancı, distribütör veya ajans gibi tekrarlı sipariş ya da proje bazlı çalışan işletmelerde mantık aynıdır ama veriler farklı şekilde toplanır.

### Örnek: Endüstriyel ambalaj tedarikçisi

Varsayımsal bir ambalaj tedarikçisi düşünelim. Müşterileri gıda ve kozmetik üreticileri.

- **Ortalama sipariş değeri:** 60.000 TL
- **Müşteri başına yıllık ortalama sipariş sayısı:** 5
- **Brüt kâr marjı:** %25 (ham madde, üretim ve lojistik düşüldükten sonra)
- **Yıllık müşteri elde tutma oranı:** %75 (yani yıllık churn %25)

Hesaplama:

1. **Yıllık müşteri başına gelir = 60.000 × 5 = 300.000 TL**
2. **Yıllık müşteri başına brüt kâr = 300.000 × 0,25 = 75.000 TL**
3. **Ortalama müşteri ömrü = 1 ÷ 0,25 = 4 yıl**
4. **LTV = 75.000 × 4 = 300.000 TL**

Gelir bazlı bakıldığında aynı müşteri 1,2 milyon TL değerinde görünür. Ama düşük marjlı bir işte gerçek değer bunun dörtte biridir. Satış ekibine "bu müşteri 1,2 milyonluk" diye hedef verirseniz, onu kazanmak için yapılacak indirimleri ve harcamaları da bu yanlış rakama göre ayarlarsınız.

### "Kayıp müşteri" ne zaman sayılır?

Sipariş modelinde müşteri sözleşme iptal etmez; sadece sipariş vermeyi bırakır. Bu yüzden net bir tanım koymanız gerekir. Örneğin:

- Normalde yılda 5 sipariş veren bir müşteri **6 aydır sipariş vermiyorsa** kayıp sayılır.
- Sezonluk çalışan müşteriler için bu süre **12 ay** olarak belirlenebilir.

Tanım ne olursa olsun, tutarlı olması önemlidir. Bu tanımı CRM'de bir alan veya otomatik bir statü olarak tutmak, churn hesaplamasını her ay elle yapmaktan kurtarır.

## Tek bir ortalama LTV neden yanıltıcı olabilir?

KOBİ'lerin en sık yaptığı hata, tüm müşterileri tek bir ortalamada toplamaktır. Müşteri tabanınızda farklı segmentler varsa, ortalama LTV gerçek tabloyu gizler.

Yazılım şirketi örneğine dönelim ve müşterileri iki segmente ayıralım:

**Küçük işletmeler (1-20 çalışan):**
- ARPA: 2.000 TL/ay
- Aylık churn: %4 → ortalama ömür 25 ay
- **LTV = 2.000 × 0,80 × 25 = 40.000 TL**

**Orta ölçekli işletmeler (50-250 çalışan):**
- ARPA: 9.000 TL/ay
- Aylık churn: %1,5 → ortalama ömür yaklaşık 67 ay
- **LTV = 9.000 × 0,80 × 66,7 ≈ 480.000 TL**

İki segment arasında 12 katın üzerinde fark var. Genel ortalamaya bakan bir yönetici "müşteri başına 128.000 TL" der ve iki segmente aynı pazarlama bütçesini ayırır. Segment bazlı bakan yönetici ise orta ölçekli şirketlere odaklanmanın çok daha kârlı olduğunu görür ve satış kaynaklarını buna göre yeniden dağıtır.

Segmentasyon için kullanabileceğiniz kriterler:

- Şirket büyüklüğü (çalışan sayısı veya ciro)
- Sektör
- Müşteri kazanma kanalı (outbound, referans, fuar, inbound)
- Satın alınan paket veya ürün grubu
- Coğrafya

Özellikle **kazanma kanalına göre LTV** çok öğreticidir. Referansla gelen müşterilerin daha uzun kaldığını görürseniz, referans programına yatırım yapmak için güçlü bir gerekçeniz olur. Bu konuda [B2B müşteri referansı alma sürecini anlattığımız rehber](/blog/b2b-musteri-referansi-nasil-alinir-kobi-rehberi) iyi bir başlangıç noktası olabilir.

## Kohort analizi ile daha gerçekçi LTV

Formül bazlı LTV bir tahmindir; geçmiş churn'ün gelecekte de aynı kalacağını varsayar. Yeterli geçmiş veriniz varsa, **kohort analizi** ile gerçekleşen değeri ölçebilirsiniz.

Kohort, aynı dönemde kazanılmış müşteri grubudur. Örneğin 2022'nin ilk çeyreğinde kazanılan 20 müşteriyi bir kohort olarak alın ve her yıl sonunda müşteri başına kümülatif brüt kârı hesaplayın:

- **1. yıl sonu:** Müşteri başına kümülatif brüt kâr 36.000 TL
- **2. yıl sonu:** 66.000 TL
- **3. yıl sonu:** 90.000 TL

Bu tablo size iki şey söyler. Birincisi, gerçekleşen LTV'nin formülle bulunan tahmine ne kadar yakın olduğunu. İkincisi, değerin zaman içinde nasıl biriktiğini; yani CAC'ın kaçıncı ayda geri döndüğünü.

Kohortları karşılaştırmak da çok değerlidir. 2023 kohortunun 1. yıl değeri 2022 kohortundan belirgin şekilde düşükse, ya müşteri profili değişmiştir ya da onboarding sürecinde bir sorun vardır.

## LTV:CAC oranı ne olmalı?

LTV tek başına anlamlı değildir; asıl değeri müşteri kazanma maliyetiyle (CAC) karşılaştırıldığında ortaya çıkar.

**LTV:CAC oranı = LTV ÷ CAC**

Yazılım şirketi örneğinde, bir müşteriyi kazanmak için ortalama 40.000 TL harcandığını varsayalım (pazarlama, satış maaşları, komisyonlar, araçlar dahil):

**LTV:CAC = 128.000 ÷ 40.000 = 3,2**

B2B dünyasında sıkça kullanılan bir kural, bu oranın **3:1 veya üzeri** olmasıdır. Genel yorum şöyle yapılabilir:

- **1:1 veya altı:** Her müşteri kazandığınızda para kaybediyorsunuz.
- **1:1 ile 3:1 arası:** İş dönüyor ama büyümeyi finanse etmek zor.
- **3:1 civarı:** Sağlıklı bir denge.
- **5:1 ve üzeri:** Kulağa iyi gelse de büyümeye yeterince yatırım yapmıyor olabilirsiniz.

CAC'ınızı doğru hesaplamak için önce lead başına maliyeti bilmeniz gerekir; [B2B lead maliyetini (CPL) hesaplama rehberimiz](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) bu konuda adım adım yol gösteriyor. Oran beklediğinizden düşük çıkarsa, [B2B'de CAC'ı düşürmeye odaklanan vaka çalışmamız](/blog/cac-nasil-dusurulur-b2b-kobi-vaka-calismasi) somut aksiyonlar sunuyor.

Müşteri kazanma tarafında sistematik bir outbound süreci kurmak, CAC'ı öngörülebilir hale getirmenin en etkili yollarından biridir. B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti sunan SAAS Corner](https://saascorner.co) bu süreci dışarıdan yöneterek sabit ekip maliyetini değişken ve ölçülebilir bir maliyete dönüştürebilir.

### CAC geri ödeme süresi

LTV:CAC oranı uzun vadeli kârlılığı gösterir, ama KOBİ için nakit akışı da en az o kadar önemlidir. Bunun için **CAC geri ödeme süresine** bakın:

**Geri ödeme süresi (ay) = CAC ÷ (ARPA × Brüt kâr marjı)**

Örneğimizde: **40.000 ÷ 3.200 = 12,5 ay**

Yani her yeni müşteri, kazanıldıktan yaklaşık bir yıl sonra kendini amorti ediyor. LTV:CAC oranınız 3:1 olsa bile geri ödeme süresi 24 ayı aşıyorsa, hızlı büyüme nakit sıkıntısı yaratabilir. KOBİ'ler için 12-18 ay genellikle yönetilebilir bir aralıktır.

## LTV hesaplarken en sık yapılan hatalar nelerdir?

Yıllardır farklı ölçekte B2B şirketlerle çalışırken gördüğümüz hatalar büyük ölçüde aynı:

1. **Ciroyu LTV sanmak.** Brüt marjı hesaba katmayan LTV, müşteri edinme bütçesini şişirir.
2. **Tek ortalama kullanmak.** Segmentler arası farkları gizler ve yanlış hedeflemeye yol açar.
3. **Kısa veri dönemi.** Üç aylık veriyle hesaplanan churn, mevsimselliği ve tesadüfi kayıpları yansıtmaz.
4. **Yeni müşterileri churn paydasına eklemek.** Kayıp oranını olduğundan düşük gösterir.
5. **Müşteri ömrünü sınırsız bırakmak.** Churn çok düşükse formül 10-15 yıllık ömür verebilir. B2B'de bu kadar uzun vadeli tahminler güvenilir değildir; 5 yıllık bir üst sınır makul bir başlangıçtır.
6. **İndirimleri ve özel koşulları atlamak.** Liste fiyatı yerine gerçekte faturalanan tutarı kullanın.
7. **Hizmet maliyetini yok saymak.** Bazı müşteriler çok fazla destek, özelleştirme veya yerinde ziyaret gerektirir. Bu müşterilerin gerçek marjı ortalamanın altındadır.

## LTV'yi CRM ve otomasyonla nasıl takip edebilirsiniz?

LTV'yi yılda bir kez Excel'de hesaplamak bir başlangıçtır ama yeterli değildir. Asıl değer, metriği **sürekli ve müşteri bazında** görebildiğinizde ortaya çıkar.

### CRM'de tutulması gereken alanlar

Her müşteri kaydında şu alanların bulunması LTV analizini büyük ölçüde kolaylaştırır:

- Müşteri olma tarihi
- Kazanma kanalı
- Segment (büyüklük, sektör)
- Aylık veya yıllık tekrarlayan gelir
- Toplam faturalanan tutar (kümülatif)
- Son sipariş veya yenileme tarihi
- Müşteri statüsü (aktif, risk altında, kayıp)

HubSpot, Pipedrive ve Zoho gibi CRM'lerin hepsinde bu alanları özel alan olarak tanımlayabilirsiniz. Hangi CRM'in raporlama ihtiyaçlarınıza daha uygun olduğuna karar veremediyseniz, [HubSpot ile Pipedrive'ı KOBİ perspektifinden karşılaştırdığımız karar rehberi](/blog/hubspot-mi-pipedrive-mi-kobi-karar-rehberi) işinizi kolaylaştırabilir.

### n8n ile otomatik LTV güncellemesi

Fatura verisi genellikle muhasebe yazılımında, müşteri verisi ise CRM'dedir. Bu ikisini elle eşleştirmek zaman alır ve hataya açıktır. n8n gibi bir otomasyon aracıyla şu akışı kurabilirsiniz:

1. **Tetikleyici:** Her ayın ilk günü çalışan zamanlanmış bir iş akışı.
2. **Veri çekme:** Muhasebe yazılımının API'sinden son ayın faturalarını müşteri bazında çekme.
3. **Hesaplama:** Her müşteri için kümülatif geliri, brüt kârı (segment bazlı marj oranıyla) ve aktif kalma süresini hesaplama.
4. **CRM güncelleme:** Hesaplanan değerleri ilgili müşteri kaydındaki alanlara yazma.
5. **Churn işaretleme:** Belirlenen süre boyunca sipariş vermeyen müşterilerin statüsünü "risk altında" olarak güncelleme ve hesap yöneticisine görev atama.
6. **Raporlama:** Segment bazlı ortalama LTV'yi ve aylık churn'ü yönetime e-posta veya mesajlaşma uygulaması üzerinden özet olarak gönderme.

Bu akış bir kez kurulduğunda, LTV'yi raporlamak için ayrıca zaman harcamazsınız. Daha da önemlisi, churn riski taşıyan müşterileri kaybetmeden önce fark edersiniz.

## LTV nasıl artırılır?

LTV formülünün üç bileşeni var ve her biri ayrı bir kaldıraçtır.

### Müşteri başına geliri artırmak

- **Paket yapısını gözden geçirin.** Kullanıcı sayısı, modül veya hacme dayalı katmanlı fiyatlandırma, müşteri büyüdükçe gelirin de büyümesini sağlar.
- **Çapraz satış fırsatlarını sistematikleştirin.** Hangi müşterinin hangi ürünü kullanmadığını CRM'de görün ve hesap yöneticilerine düzenli görev olarak atayın.
- **Fiyatları düzenli güncelleyin.** Enflasyonist ortamda yıllarca sabit kalan fiyatlar, LTV'yi reel olarak eritir. Bunu müşteri ilişkisine zarar vermeden yapmak için [B2B müşterilere fiyat artışını duyurma rehberimizden](/blog/b2b-fiyat-artisi-duyurma-rehberi) yararlanabilirsiniz.

### Brüt marjı korumak

- Yüksek destek talebi olan müşterileri belirleyin ve bu talebin kaynağını analiz edin. Genellikle sorun yetersiz onboarding'dir.
- Özelleştirme taleplerini ücretli hizmete dönüştürün.
- Satış ekibinin indirim yetkisini net kurallara bağlayın.

### Müşteri ömrünü uzatmak

- **İlk 90 güne odaklanın.** B2B'de churn'ün önemli bir kısmı, müşterinin ürünü ya da hizmeti tam olarak benimseyemediği ilk aylarda tohumlanır.
- **Düzenli değer görüşmeleri yapın.** Çeyreklik iş değerlendirme toplantıları, müşteriye ne kazandığını hatırlatır ve sorunları erken ortaya çıkarır.
- **Çok noktalı ilişki kurun.** Tek bir kişiyle ilişki yürüten şirketler, o kişi ayrıldığında müşteriyi kaybetme riskiyle karşılaşır.
- **Görünürlüğü koruyun.** Müşterilerinizin karar vericileri LinkedIn'de aktifse, düzenli ve değerli içerik paylaşmak markanızı akılda tutar. Bu konuda [B2B LinkedIn yönetiminde uzmanlaşan Social Media Corner](https://socialmediacorner.co) destek olabilir.

Churn'ü aylık %2,5'ten %2'ye indirmek küçük bir iyileşme gibi görünür. Oysa örneğimizde müşteri ömrü 40 aydan 50 aya çıkar ve LTV 128.000 TL'den 160.000 TL'ye yükselir. Müşteri edinme maliyetinde hiçbir değişiklik yapmadan elde edilen %25'lik bir artıştır bu.

## Sık sorulan sorular

### LTV hesaplamak için ne kadar geçmiş veriye ihtiyacım var?

İdeal olarak en az 12 aylık müşteri ve fatura verisi gerekir; bu süre mevsimsel dalgalanmaları dengelemeye yeter. Daha yeni bir şirketseniz, eldeki 6 aylık veriyle bir tahmin yapıp her çeyrek güncelleyebilirsiniz. Önemli olan, rakamın bir tahmin olduğunu bilerek kararlarınızda temkinli bir pay bırakmaktır.

### LTV'yi gelir üzerinden mi, brüt kâr üzerinden mi hesaplamalıyım?

Bütçe ve müşteri edinme kararları için her zaman brüt kâr üzerinden hesaplayın. Gelir bazlı LTV, özellikle düşük marjlı sektörlerde müşterinin değerini birkaç kat yüksek gösterebilir. Gelir bazlı rakamı yalnızca karşılaştırma veya ciro projeksiyonu için kullanın.

### İyi bir LTV:CAC oranı kaçtır?

B2B'de yaygın kabul gören hedef 3:1 ve üzeridir. 1:1'in altındaki bir oran her yeni müşteride zarar ettiğinizi gösterir. Oranla birlikte CAC geri ödeme süresine de bakın; KOBİ'ler için 12-18 ay yönetilebilir bir nakit akışı dengesi sunar.

### Abonelik modelim yoksa LTV hesaplayabilir miyim?

Evet. Yıllık müşteri başına geliri sipariş değeri ve sipariş sıklığından hesaplar, brüt marjla çarpar ve ortalama müşteri ömrüyle çarparsınız. Kritik nokta, bir müşterinin ne zaman "kayıp" sayılacağını net bir kurala bağlamaktır; örneğin 6 ay boyunca sipariş vermeyen müşteriyi kayıp kabul etmek gibi.

## Sonuç

LTV, KOBİ'lerin büyüme kararlarını tahmine değil veriye dayandırmasını sağlayan en temel metriklerden biridir. Hesaplaması karmaşık değildir: müşteri başına ortalama geliri, brüt kâr marjını ve müşteri ömrünü bildiğinizde, bir müşterinin size gerçekte ne kadar kazandırdığını ortaya koyabilirsiniz. Asıl fark yaratan, bu rakamı segment bazında incelemek, CAC ile karşılaştırmak ve CRM ile otomasyon araçları üzerinden sürekli güncel tutmaktır.

Basit bir tabloyla başlayın, ilk hesaplamanızı yapın ve en kârlı müşteri segmentinizi belirleyin. Ardından satış, pazarlama ve müşteri ilişkileri bütçenizi bu segmente göre yeniden düşünün.

LTV ve CAC takibini CRM'inize entegre etmek, n8n ile otomatik raporlama kurmak veya en değerli müşteri segmentinize yönelik bir outbound satış süreci oluşturmak istiyorsanız, [Corner Group ekibiyle iletişime geçin](/iletisim); işletmenize özel bir yol haritasını birlikte çıkaralım.
