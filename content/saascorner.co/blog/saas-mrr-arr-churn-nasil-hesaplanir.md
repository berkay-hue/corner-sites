---
title: "SaaS'ta MRR, ARR ve Churn Nasıl Hesaplanır? Formül Rehberi"
description: "B2B SaaS şirketleri için MRR, ARR ve churn oranının nasıl hesaplanacağını formüller, Türkçe örnekler ve sık yapılan hatalarla adım adım anlatıyoruz."
date: "2026-12-14"
category: "SaaS Büyüme"
image: "https://images.pexels.com/photos/7108759/pexels-photo-7108759.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "SaaS'ta MRR, ARR ve Churn Nasıl Hesaplanır? Formül Rehberi"
alt: "saas-mrr-arr-churn-calculation"
---

Bir SaaS şirketinde **MRR (Aylık Tekrarlayan Gelir)**, aktif tüm aboneliklerin aylık bazda normalize edilmiş tekrarlayan gelirlerinin toplamıdır. **ARR (Yıllık Tekrarlayan Gelir)** genellikle MRR × 12 ile bulunur. **Churn oranı** ise bir dönemde kaybedilen müşteri sayısının (veya MRR'ın) dönem başındaki müşteri sayısına (veya MRR'a) bölünüp 100 ile çarpılmasıyla hesaplanır. Formüller basit görünse de yıllık sözleşmeler, indirimler, dönem ortası yükseltmeler ve tek seferlik ücretler işin içine girdiğinde rakamlar kolayca yanıltıcı hâle gelir.

Bu rehberde üç metriğin formüllerini, bileşenlerini ve sık yapılan hataları ele alıyoruz. Sayısal bir örnek üzerinden bir aylık metrik raporunu baştan sona birlikte hazırlayacağız. Amaç, yatırımcıya sunulan sunumdan satış ekibinin kota planına kadar her yerde aynı ve güvenilir rakamı kullanmanızı sağlamak.

## MRR nedir ve nasıl hesaplanır?

MRR, şirketin "bu ay, her şey olduğu gibi devam ederse" elde edeceği öngörülebilir abonelik gelirini gösterir. Muhasebedeki tahakkuk eden gelirle ya da bankaya giren nakitle aynı şey değildir. MRR operasyonel bir metriktir ve büyümenin yönünü gösterir.

### Temel MRR formülü

En sade hâliyle formül şöyledir:

**MRR = Aktif müşteri sayısı × Müşteri başına ortalama aylık gelir (ARPA)**

Daha doğru bir yöntem ise her aboneliğin aylık değerini tek tek toplamaktır:

**MRR = Σ (Her aktif aboneliğin aylık normalize edilmiş tutarı)**

Örneğin aylık 3.000 TL ödeyen 40 müşteriniz ve aylık 8.000 TL ödeyen 15 müşteriniz varsa:

- 40 × 3.000 = 120.000 TL
- 15 × 8.000 = 120.000 TL
- **Toplam MRR = 240.000 TL**

### Yıllık ve çok aylık sözleşmeler nasıl normalize edilir?

B2B SaaS'ta müşterilerin önemli bir kısmı yıllık peşin öder. Bu tutarı ödendiği ayın MRR'ına eklemek, en yaygın ve en tehlikeli hatadır. Doğrusu, sözleşme tutarını sözleşmenin ay sayısına bölmektir:

- Yıllık 60.000 TL peşin ödeme → **5.000 TL MRR**
- 6 aylık 27.000 TL sözleşme → **4.500 TL MRR**
- 2 yıllık 96.000 TL sözleşme → **4.000 TL MRR**

İndirimler de MRR'a net olarak yansıtılmalıdır. Liste fiyatı aylık 10.000 TL olan bir pakete %20 indirim verdiyseniz MRR'a 8.000 TL yazılır. İlk üç ay için verilen geçici indirimlerde iki yaklaşım vardır. Muhafazakâr yaklaşım, indirimli tutarı yazmak ve indirim bittiğinde artışı "expansion" olarak kaydetmektir. Hangi yöntemi seçerseniz seçin, tutarlı olmanız önemlidir.

### MRR'a neler dahil edilmez?

Tekrarlamayan her kalem MRR'ın dışında kalmalıdır:

- **Kurulum, onboarding ve eğitim ücretleri:** Tek seferliktir.
- **Danışmanlık ve özel geliştirme projeleri:** Proje bazlıdır.
- **Deneme (trial) kullanıcıları:** Ödeme başlamadan müşteri sayılmaz.
- **KDV ve vergiler:** MRR her zaman vergiler hariç hesaplanır.
- **Tahsil edilemeyen, askıya alınmış hesaplar:** Belirli bir süreden (ör. 30-60 gün) uzun ödeme yapmayan hesapları churn olarak işaretlemek için bir kural belirleyin.

Kullanıma dayalı (usage-based) fiyatlamada durum biraz daha karmaşıktır. Sabit taban ücret MRR'a dahil edilir. Değişken kısım için ise genellikle son üç ayın ortalaması kullanılır ya da bu kısım ayrı bir metrik olarak raporlanır.

Türkiye'de dolar veya euro bazlı fiyatlama yapan şirketler için ayrıca bir not: Kur dalgalanması, hiçbir müşteri değişmediği hâlde TL cinsinden MRR'ı şişirebilir ya da daraltabilir. Raporlamada **sabit kur** (ör. yıl başı kuru) kullanmak ya da MRR'ı fiyatlama yapılan para biriminde takip etmek, gerçek büyümeyi kur etkisinden ayırmanızı sağlar.

## MRR hangi bileşenlerden oluşur?

Tek bir MRR rakamı size "ne kadar" olduğunu söyler ama "neden" değiştiğini söylemez. Bu yüzden MRR hareketini beş bileşene ayırmak gerekir:

1. **New MRR (Yeni MRR):** Bu ay ilk kez ödeme yapmaya başlayan müşterilerden gelen MRR.
2. **Expansion MRR (Genişleme MRR):** Mevcut müşterilerin paket yükseltmesi, ek kullanıcı veya ek modül alımıyla gelen artış.
3. **Contraction MRR (Daralma MRR):** Mevcut müşterilerin paket düşürmesi ya da kullanıcı azaltmasıyla kaybedilen MRR.
4. **Churned MRR (Kayıp MRR):** Aboneliğini tamamen sonlandıran müşterilerden kaybedilen MRR.
5. **Reactivation MRR (Yeniden Aktivasyon MRR):** Daha önce ayrılmış olup geri dönen müşterilerden gelen MRR.

Bu bileşenlerden şu formül çıkar:

**Net New MRR = New + Expansion + Reactivation − Contraction − Churned**

**Dönem sonu MRR = Dönem başı MRR + Net New MRR**

Bu ayrım stratejik açıdan çok değerlidir. İki şirket aynı ay 50.000 TL net büyüme gösterebilir. Birinde bu büyüme sağlıklı bir expansion'dan gelirken, diğeri yüksek churn'ü agresif yeni satışla örtüyor olabilir. İkinci şirket, satış motoru yavaşladığı anda küçülmeye başlar.

Expansion MRR'ı büyütmenin en etkili yollarından biri, mevcut müşterilere ek ürün ve modül sunmaktır. Bu konuyu [çoklu ürünlerle büyüme ve SaaS portföy satışı](/blog/saas-portfoy-satisi-coklu-urunlerle-buyume-stratejileri) yazımızda ayrıntılı olarak ele aldık.

## ARR nasıl hesaplanır ve MRR'dan farkı ne?

ARR, tekrarlayan gelirin yıllık karşılığıdır. Standart formül:

**ARR = MRR × 12**

Alternatif olarak, ağırlıklı olarak yıllık sözleşmelerle çalışan şirketler ARR'ı doğrudan hesaplayabilir:

**ARR = Σ (Her aktif sözleşmenin yıllık normalize edilmiş değeri)**

Aylık MRR'ı 550.000 TL olan bir şirketin ARR'ı 6.600.000 TL'dir.

### Hangi şirket hangi metriği öne çıkarmalı?

- **Aylık abonelik ağırlıklı, KOBİ odaklı ürünler:** MRR daha anlamlıdır, çünkü değişim hızlıdır ve aylık takip gerekir.
- **Yıllık ve çok yıllık sözleşmelerle kurumsal satış yapan şirketler:** ARR daha anlamlıdır. Yatırımcılar ve üst yönetim büyüklüğü genellikle ARR ile konuşur.

### ARR ile karıştırılan kavramlar

- **Run-rate gelir:** Son ayın toplam gelirini (tek seferlik ücretler dahil) 12 ile çarpmaktır. ARR değildir.
- **Bookings (Rezervasyon):** İmzalanan sözleşmelerin toplam değeridir. 3 yıllık 300.000 TL'lik bir sözleşme 300.000 TL booking yaratır ama ARR'a yalnızca 100.000 TL ekler.
- **Contracted ARR (CARR):** İmzalanmış ama henüz başlamamış sözleşmeleri de içerir. Raporlarken mutlaka ayrı belirtilmelidir.

Bu kavramları aynı sunumda karıştırmak, özellikle yatırım görüşmelerinde ciddi güven kaybına yol açar.

## Churn nasıl hesaplanır?

Churn, müşteri veya gelir kaybının hızını gösterir. B2B SaaS'ta iki temel churn türü vardır ve ikisi çoğu zaman çok farklı hikâyeler anlatır.

### Müşteri churn'ü (logo churn) nasıl hesaplanır?

**Müşteri churn oranı = (Dönemde kaybedilen müşteri sayısı ÷ Dönem başındaki müşteri sayısı) × 100**

Ay başında 200 müşteriniz varsa ve ay içinde 6 müşteri aboneliğini iptal ettiyse:

6 ÷ 200 × 100 = **%3 aylık müşteri churn'ü**

Dikkat edilmesi gereken nokta: Ay içinde kazanılan yeni müşteriler paydaya eklenmez. Bu müşterilerin churn olma ihtimali o ay için çok düşüktür, paydayı şişirerek churn'ü olduğundan iyi gösterirler.

### Gelir churn'ü (revenue churn) nasıl hesaplanır?

Logo churn her müşteriye eşit ağırlık verir. Oysa aylık 1.500 TL ödeyen bir müşteriyi kaybetmekle 40.000 TL ödeyen bir müşteriyi kaybetmek aynı şey değildir. Bu yüzden gelir churn'ü de ölçülmelidir.

**Brüt gelir churn'ü (Gross Revenue Churn) = ((Churned MRR + Contraction MRR) ÷ Dönem başı MRR) × 100**

**Net gelir churn'ü (Net Revenue Churn) = ((Churned MRR + Contraction MRR − Expansion MRR) ÷ Dönem başı MRR) × 100**

Net gelir churn'ü negatif çıkabilir. Bu, mevcut müşterilerinizden gelen genişlemenin kayıpları aştığı anlamına gelir ve SaaS'ta ulaşılabilecek en güçlü büyüme durumlarından biridir. Yeni müşteri kazanmasanız bile geliriniz büyür.

### NRR ve GRR nedir?

Churn'ün tersinden bakan iki tutundurma metriği, yatırımcıların en sık sorduğu metrikler arasındadır:

- **NRR (Net Revenue Retention) = ((Dönem başı MRR + Expansion − Contraction − Churned) ÷ Dönem başı MRR) × 100**
- **GRR (Gross Revenue Retention) = ((Dönem başı MRR − Contraction − Churned) ÷ Dönem başı MRR) × 100**

GRR hiçbir zaman %100'ü aşamaz, çünkü genişlemeyi hesaba katmaz. NRR ise %100'ün üzerine çıkabilir. NRR genellikle yıllık olarak ve kohort bazında hesaplanır: Bir yıl önceki müşteri grubunun bugün ne kadar MRR ürettiğine bakılır. Reactivation MRR ve yeni müşteriler bu hesaba dahil edilmez.

### Aylık churn yıllık churn'e nasıl çevrilir?

Aylık %3 churn'ü 12 ile çarpıp "%36 yıllık churn" demek yanlıştır. Churn bileşik etki gösterir, çünkü her ay kalan daha küçük bir tabandan kayıp yaşanır. Doğru formül:

**Yıllık churn = 1 − (1 − aylık churn)^12**

Aylık %3 churn için: 1 − (0,97)^12 = 1 − 0,694 = **yaklaşık %30,6**

Aylık %1 churn için ise yıllık churn yaklaşık %11,4 olur. Bu fark küçük görünür ama müşteri yaşam boyu değeri hesaplarında ciddi sapmalara yol açar.

## Adım adım: Bir aylık metrik raporu nasıl hazırlanır?

Teoriyi somutlaştırmak için hayalî bir B2B SaaS şirketinin bir aylık verisini birlikte işleyelim.

**Ay başı durumu:**
- Aktif müşteri: 200
- MRR: 500.000 TL

**Ay içindeki hareketler:**
- 12 yeni müşteri, her biri aylık 5.000 TL → New MRR: 60.000 TL
- Mevcut müşterilerden paket yükseltmeleri → Expansion MRR: 25.000 TL
- Paket düşürmeleri → Contraction MRR: 10.000 TL
- 6 müşteri iptal etti → Churned MRR: 30.000 TL
- 1 eski müşteri geri döndü → Reactivation MRR: 5.000 TL

### Adım 1: Net New MRR'ı hesaplayın

60.000 + 25.000 + 5.000 − 10.000 − 30.000 = **50.000 TL**

### Adım 2: Dönem sonu MRR ve ARR'ı bulun

- Dönem sonu MRR: 500.000 + 50.000 = **550.000 TL**
- ARR: 550.000 × 12 = **6.600.000 TL**
- Aylık MRR büyümesi: 50.000 ÷ 500.000 = **%10**

### Adım 3: Müşteri churn'ünü hesaplayın

- 6 ÷ 200 = **%3 aylık logo churn**
- Yıllık karşılığı: yaklaşık **%30,6**
- Dönem sonu müşteri sayısı: 200 − 6 + 12 + 1 = **207**

### Adım 4: Gelir churn'ünü ve tutundurmayı hesaplayın

- Brüt gelir churn'ü: (30.000 + 10.000) ÷ 500.000 = **%8**
- Net gelir churn'ü: (30.000 + 10.000 − 25.000) ÷ 500.000 = **%3**
- Aylık NRR: (500.000 + 25.000 − 10.000 − 30.000) ÷ 500.000 = **%97**
- Aylık GRR: (500.000 − 10.000 − 30.000) ÷ 500.000 = **%92**

### Adım 5: Sonuçları yorumlayın

İlk bakışta aylık %10 büyüme etkileyici görünür. Bileşenlere inince tablo değişir. Şirket, yeni satışla kazandığı 60.000 TL'nin 40.000 TL'sini mevcut tabandaki kayıplara kaptırmış. Brüt gelir churn'ünün logo churn'ünden çok daha yüksek olması (%8'e karşı %3), kaybedilen müşterilerin ortalamanın üzerinde ödeme yapan hesaplar olduğuna ya da ciddi paket düşürmeleri yaşandığına işaret ediyor. Bu durumda yapılması gerekenler şunlar:

- Churn olan 6 müşterinin segmentini, satış kaynağını ve kullanım verisini incelemek
- Paket düşüren müşterilerle görüşerek değer algısını anlamak
- Satış ekibinin doğru profildeki müşterileri hedefleyip hedeflemediğini sorgulamak

Son madde genellikle göz ardı edilir. Oysa churn'ün önemli bir kısmı satış aşamasında, yanlış müşteriyle anlaşma imzalandığı anda başlar. Bu konuyu [satış aşamasında churn'ü önleyen nitelikli müşteri bulma](/blog/b2b-saas-satista-churn-onleyici-nitelikli-musteri-bulmak) yazımızda ayrıntılı olarak inceledik.

## MRR ve churn verisi büyüme kararlarını nasıl etkiler?

Bu metrikler tek başına bir rapor kalemi değildir. Pazarlama bütçesinden işe alım planına kadar pek çok kararın girdisidir.

### Müşteri yaşam boyu değeri (LTV)

**LTV = (ARPA × Brüt kâr marjı) ÷ Aylık müşteri churn oranı**

Örneğimizde ARPA 2.500 TL (500.000 ÷ 200), brüt kâr marjı %80 ve aylık churn %3 ise:

(2.500 × 0,80) ÷ 0,03 = **yaklaşık 66.667 TL**

Churn %3'ten %2'ye indiğinde LTV 100.000 TL'ye çıkar. Churn'deki bir puanlık iyileşme, müşteri başına değeri yaklaşık %50 artırır. Bu yüzden churn'ü düşürmek, çoğu zaman yeni müşteri kazanmaktan daha kârlı bir yatırımdır.

### CAC geri ödeme süresi

**CAC Payback (ay) = CAC ÷ (Yeni müşteri ARPA'sı × Brüt kâr marjı)**

Bir müşteriyi kazanmanın toplam maliyeti (CAC) 20.000 TL ve yeni müşteriler aylık 5.000 TL ödüyorsa:

20.000 ÷ (5.000 × 0,80) = **5 ay**

Bu hesaplamanın sağlıklı olması için CAC'ın doğru ölçülmesi gerekir. CAC'ın en önemli girdilerinden biri de lead maliyetidir. Bu hesabı [B2B'de lead maliyeti (CPL) hesaplama rehberimizde](/blog/b2b-lead-maliyeti-cpl-nasil-hesaplanir) adım adım anlattık.

### Kanal bazında MRR takibi

MRR'ı yalnızca toplam olarak değil, müşterinin geldiği kanala göre de izlemek gerekir: inbound, outbound, partner ve referans. Bazı kanallar daha fazla yeni MRR getirirken daha yüksek churn üretebilir. Bazıları ise daha yavaş ama daha sadık müşteri getirir. Partner kanalından gelen müşterilerin MRR, expansion ve churn performansını ayrıca izlemek isteyenler için [partnerlere özel veri analitiği](/blog/partnerlere-ozel-veri-analitigi-b2b-saas-ta-buyume-rehberi) yazımız iyi bir başlangıç noktası olacaktır.

Outbound kanalın New MRR'a katkısını artırmak isteyen ekipler, pipeline'ı doğru profildeki şirketlerle beslemek için [veri odaklı B2B satış ve lead generation hizmeti sunan Sales Corner](https://salescorner.co) gibi uzman ekiplerden destek alabilir. Burada asıl hedef, yalnızca daha fazla müşteri değil, daha düşük churn ile kalan müşteri kazanmaktır.

## Bu metrikleri hangi araçlarla takip etmelisiniz?

Doğru formülü bilmek, verinin doğru yerde tutulmasıyla birleşmezse işe yaramaz. Sağlıklı bir metrik altyapısı genellikle üç katmandan oluşur:

1. **Faturalandırma (billing) sistemi:** Abonelik tutarı, başlangıç ve bitiş tarihleri, indirimler ve iptaller burada tutulur. MRR'ın tek doğru kaynağı burası olmalıdır.
2. **CRM:** Müşterinin hangi kanaldan geldiği, hangi satış temsilcisinin kapattığı, segmenti ve sektörü burada yer alır. Billing verisini CRM ile eşleştirmek, kanal ve segment bazlı churn analizini mümkün kılar.
3. **Raporlama katmanı:** Abonelik analitiği araçları, BI panoları ya da başlangıç aşamasında iyi kurgulanmış bir tablo. Önemli olan, MRR hareketlerinin beş bileşene otomatik olarak ayrılmasıdır.

Erken aşamadaki şirketler için iyi tasarlanmış bir tablo yeterlidir. Her satır bir abonelik, her sütun bir ay olur ve hücrelerde normalize edilmiş aylık tutar yer alır. Bu yapıdan New, Expansion, Contraction ve Churn kolayca türetilir. Müşteri sayısı yüzlerle ifade edilmeye başladığında manuel takip hata üretmeye başlar ve otomasyona geçmek gerekir.

## Sık yapılan hesaplama hataları nelerdir?

Pek çok SaaS şirketinin raporunda tekrar eden hatalar şunlardır:

- **Yıllık peşin ödemeyi tek ayın MRR'ına yazmak:** Ödemenin yapıldığı ay büyük bir sıçrama, sonraki aylar düşüş görünür.
- **Tek seferlik ücretleri MRR'a dahil etmek:** Kurulum ve eğitim gelirleri büyümeyi olduğundan iyi gösterir.
- **Churn paydasına ay içinde gelen yeni müşterileri eklemek:** Churn olduğundan düşük görünür.
- **Aylık churn'ü 12 ile çarpmak:** Yıllık churn'ü olduğundan yüksek gösterir ve LTV hesabını bozar.
- **İptal tarihi ile sözleşme bitiş tarihini karıştırmak:** Müşteri mart ayında iptal bildirse de sözleşmesi haziranda bitiyorsa churn haziranda kaydedilir. Bu sırada riskli MRR olarak ayrıca izlenir.
- **Yalnızca logo churn'e bakmak:** Büyük hesapların kaybı küçük bir yüzdenin arkasında gizlenir.
- **Kur etkisini büyüme sanmak:** Döviz bazlı fiyatlamada TL'deki artış operasyonel büyüme değildir.
- **Tanımların ekipten ekibe değişmesi:** Finans, satış ve müşteri başarısı ekipleri farklı churn tanımları kullanıyorsa toplantılar rakam tartışmasıyla geçer. Tek bir metrik sözlüğü yazıp herkesle paylaşın.

## Sık sorulan sorular

### MRR ile gelir (revenue) aynı şey midir?

Hayır. MRR yalnızca tekrarlayan abonelik gelirini aylık normalize edilmiş olarak gösteren operasyonel bir metriktir. Muhasebe gelirine tek seferlik ücretler, danışmanlık ve proje gelirleri de dahildir. Tahsilat ise nakit girişini ifade eder. Yıllık peşin ödeme yapan bir müşteri, ödeme ayında yüksek tahsilat yaratır ama MRR'a yalnızca yıllık tutarın 12'de biri kadar katkı sağlar.

### B2B SaaS için iyi bir churn oranı nedir?

Tek bir doğru rakam yoktur. Kabul edilebilir churn oranı müşteri segmentine, sözleşme yapısına ve fiyat seviyesine göre değişir. KOBİ odaklı, aylık abonelikli ürünlerde churn doğal olarak daha yüksek seyreder. Kurumsal müşterilerle yıllık sözleşme yapan şirketlerde ise çok daha düşük olması beklenir. En sağlıklı yaklaşım, kendi churn oranınızı kohort bazında izleyip zaman içindeki eğilimi iyileştirmeye odaklanmaktır.

### Yıllık sözleşmelerde churn aylık mı yoksa yıllık mı ölçülmeli?

Ağırlıklı olarak yıllık sözleşmelerle çalışıyorsanız churn'ü yenileme dönemine göre ölçmek daha anlamlıdır. Aylık churn bu durumda yanıltıcı olur, çünkü müşteriler ancak yenileme tarihinde ayrılabilir. Bu modelde yenileme oranı ve kohort bazlı NRR, aylık churn yüzdesinden daha güvenilir bir göstergedir.

### Net gelir churn'ünün negatif olması ne anlama gelir?

Mevcut müşterilerinizden gelen genişleme (paket yükseltme, ek kullanıcı, ek modül) toplam kayıp ve daralmadan büyük demektir. Bu durumda NRR %100'ün üzerindedir ve hiç yeni müşteri kazanmasanız bile MRR'ınız büyür. Bu, ürünün müşteri içinde yayıldığını ve fiyatlamanın değerle birlikte ölçeklendiğini gösteren güçlü bir sinyaldir.

## Sonuç

MRR, ARR ve churn, bir SaaS şirketinin nabzını ölçen üç temel göstergedir. Formüllerin kendisi basittir. Asıl fark, bu formülleri tutarlı tanımlarla, doğru normalizasyonla ve bileşenlerine ayrılmış şekilde uygulamaktan doğar. Toplam MRR'a bakan bir yönetici yalnızca büyüklüğü görür. New, Expansion, Contraction ve Churn'ü ayrı ayrı izleyen bir yönetici ise büyümenin nereden geldiğini, nereden sızdığını ve hangi kanalın gerçekten değer ürettiğini görür.

Bu rehberdeki adımlarla kendi aylık metrik raporunuzu oluşturabilir, churn'ü logo ve gelir bazında ayrıştırabilir, LTV ve CAC geri ödeme süresi hesaplarınızı sağlam bir temele oturtabilirsiniz. Metrik altyapınızı kurmak, CRM ve billing verinizi birleştirmek ya da düşük churn'lü müşteri kazanımına odaklanan bir büyüme planı oluşturmak istiyorsanız [SAAS Corner ekibiyle iletişime geçin](/iletisim). Rakamlarınızı birlikte okuyup bir sonraki büyüme adımınızı planlayalım.
