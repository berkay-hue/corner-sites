---
title: "Ağırlıklı Pipeline Değeri Nasıl Hesaplanır? Excel Örneği"
description: "Ağırlıklı pipeline değeri, her fırsatın tutarını kapanma olasılığıyla çarparak bulunur. Formülü ve Excel'de adım adım örneğini bu yazıda bulabilirsiniz."
date: "2026-12-05"
category: "Pipeline"
image: "https://images.pexels.com/photos/7869320/pexels-photo-7869320.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Ağırlıklı Pipeline Değeri Nasıl Hesaplanır? Excel Örneği"
alt: "weighted-pipeline-value-excel"
---

Ağırlıklı pipeline değeri, açık fırsatların her birinin **tutarı ile kapanma olasılığının çarpılıp toplanmasıyla** hesaplanır: **Ağırlıklı Pipeline = Σ (Fırsat Tutarı × Kazanma Olasılığı)**. Örneğin 200.000 TL'lik bir fırsat %40 olasılıklı demo aşamasındaysa pipeline'a 80.000 TL katkı yapar. Bu yöntem, "masada ne kadar iş var?" sorusuna şişirilmiş değil, gerçekçi bir cevap verir.

Bu yazıda formülü, aşama olasılıklarının nasıl belirleneceğini ve 10 fırsatlık bir Excel örneğini adım adım ele alıyoruz. Örnekte doğrudan kopyalayabileceğiniz Türkçe Excel formülleri, aşama bazlı özet tablo, çeyrek filtresi ve takılan fırsatlar için bir düzeltme katsayısı bulacaksınız. Amaç, pazartesi sabahı yöneticinize "pipeline'ımız 1,2 milyon" demek yerine "bu çeyrek için gerçekçi beklentimiz 420 bin civarında" diyebilmeniz.

## Ağırlıklı pipeline değeri nedir?

Ağırlıklı pipeline değeri (weighted pipeline), satış hunisindeki fırsatları kapanma ihtimallerine göre indirgeyen bir metriktir. Ham pipeline'da tüm fırsatlar sanki kesin kazanılacakmış gibi toplanır. Ağırlıklı pipeline ise her fırsata, bulunduğu aşamanın veya temsilcinin değerlendirmesinin işaret ettiği bir olasılık atar.

Bir benzetmeyle: Ham pipeline, bir futbol takımının sezon başında "bütün maçları kazanırsak 114 puan alırız" demesine benzer. Ağırlıklı pipeline ise "geçmiş performansımıza göre her maçtan ortalama ne kadar puan bekleriz?" sorusunu sorar.

Bu metrik özellikle üç iş için kullanılır:

- **Gelir tahmini:** Önümüzdeki dönemde ne kadar ciro beklenebileceğine dair ilk ve en basit referans noktası.
- **Kaynak planlaması:** Pipeline yetersizse yeni outbound kampanyalarına, yeterliyse kapanışa odaklanma kararı.
- **Temsilci ve ekip karşılaştırması:** Aynı ham pipeline'a sahip iki temsilciden hangisinin daha olgun fırsatlar taşıdığını görmek.

## Ham pipeline toplamı neden yanıltıcıdır?

Ham pipeline, erken aşamadaki büyük fırsatlar yüzünden kolayca şişer. Bir temsilcinin ilk görüşmesini yeni yaptığı 300.000 TL'lik bir fırsat, ham toplama müzakere aşamasındaki 300.000 TL'lik bir fırsatla aynı ağırlıkta girer. Oysa bu iki fırsatın kapanma ihtimali arasında genellikle kat kat fark vardır.

Ham pipeline'a güvenmenin tipik sonuçları şunlardır:

1. **Çeyrek sonu sürprizleri:** Pipeline "dolu" görünür ama dönem kapandığında hedefin gerisinde kalınır.
2. **Yanlış yatırım kararları:** Pipeline yeterli sanıldığı için yeni lead üretimi ertelenir, bir sonraki çeyrekte boşluk oluşur.
3. **Temsilci davranışının bozulması:** Ölçülen şey ham toplam olduğunda, nitelendirilmemiş fırsatlar CRM'e "pipeline büyük görünsün" diye girilir.

Ağırlıklı değer bu sorunları tamamen ortadan kaldırmaz, ama dengesizliği görünür kılar. Ham pipeline ile ağırlıklı pipeline arasındaki oran bile tek başına sağlıklı bir göstergedir: Ağırlıklı değer hamın çok küçük bir kısmıysa, pipeline'ınız büyük olasılıkla erken aşamalara yığılmıştır.

## Ağırlıklı pipeline formülü nedir?

Temel formül şudur:

**Ağırlıklı Pipeline Değeri = Σ (Fırsat Tutarı × Aşama Olasılığı)**

Burada:

- **Fırsat tutarı**, kazanılması halinde beklenen gelirdir (yıllık sözleşme değeri, proje bedeli veya ilk sipariş tutarı; şirketinizde hangisi standartsa).
- **Aşama olasılığı**, o aşamadaki fırsatların geçmişte kazanılma oranıdır (yüzde olarak).
- **Σ**, tüm açık fırsatların toplamını ifade eder. Kazanılan ve kaybedilen fırsatlar hesaba dahil edilmez.

Basit bir örnek: Pipeline'ınızda üç fırsat olsun.

- 100.000 TL, keşif aşamasında (%10) → 10.000 TL
- 80.000 TL, teklif aşamasında (%60) → 48.000 TL
- 50.000 TL, müzakere aşamasında (%80) → 40.000 TL

Ham pipeline 230.000 TL, ağırlıklı pipeline **98.000 TL**'dir. Yöneticinin planlama yaparken dikkate alması gereken rakam ikincisidir.

## Aşama olasılıkları nasıl belirlenir?

Formülün en kritik ve en çok hata yapılan kısmı burasıdır. Olasılıklar "içimden %50 geliyor" mantığıyla değil, mümkün olduğunca geçmiş veriye dayanarak belirlenmelidir.

### Yöntem 1: Geçmiş dönüşüm verisinden hesaplama

En sağlıklı yöntem, her aşamaya ulaşmış fırsatların sonunda ne kadarının kazanıldığına bakmaktır. Örneğin son 12 ayda demo aşamasına ulaşan 200 fırsattan 64'ü kazanıldıysa, demo aşamasının olasılığı 64 / 200 = **%32** olur.

Bu hesap için CRM'inizin aşama geçmişini tutması gerekir. Bir fırsat demo aşamasından geçip teklif aşamasında kaybedildiyse, demo aşamasının paydasına dahil edilmelidir; aksi halde olasılıklar olduğundan yüksek çıkar. Genel kazanma oranının nasıl doğru hesaplandığını ve hangi fırsatların paydaya girmesi gerektiğini [satışta kazanma oranı (win rate) hesaplama rehberimizde](/blog/satista-kazanma-orani-win-rate-nasil-hesaplanir) ayrıntılı olarak anlattık.

### Yöntem 2: Başlangıç için varsayılan olasılıklar

Yeni kurulmuş bir satış ekibinde veya CRM'e yeni geçmiş bir şirkette yeterli geçmiş veri olmayabilir. Bu durumda makul bir başlangıç tablosu kullanıp 2-3 çeyrek sonra gerçek veriyle güncellemek pratik bir çözümdür. Bu yazıdaki örnekte aşağıdaki varsayımları kullanacağız:

| Aşama | Olasılık |
|---|---|
| Keşif | %10 |
| İhtiyaç Analizi | %20 |
| Demo | %40 |
| Teklif | %60 |
| Müzakere | %80 |

Bu oranlar sektöre, satış döngüsünün uzunluğuna ve ortalama sözleşme büyüklüğüne göre ciddi farklılık gösterir. Kendi rakamlarınızı birebir bu tablodan almayın; sadece başlangıç iskeleti olarak düşünün.

### Yöntem 3: Temsilci tahmini

Bazı ekipler aşama olasılığı yerine temsilcinin her fırsat için girdiği olasılığı kullanır. Bu yöntem bağlamı daha iyi yakalar (örneğin karar vericiyle doğrudan temas kurulmuş bir fırsat), ama iyimserlik eğilimine çok açıktır. Pratik bir ara yol, aşama olasılığını varsayılan kabul edip temsilcinin yalnızca gerekçesini yazarak belirli bir aralıkta (ör. ±20 puan) sapma yapmasına izin vermektir.

Olasılıkların anlamlı olabilmesi için aşamaların da net çıkış kriterlerine sahip olması gerekir. "Demo" aşaması bir temsilci için "demo planlandı", diğeri için "demo yapıldı ve teknik ekip onayladı" anlamına geliyorsa, aynı olasılığı iki farklı duruma uygulamış olursunuz. Bunun için önce [satış pipeline aşamalarını net kriterlerle tanımlamak](/blog/satis-pipeline-asamalari-nasil-tanimlanir) gerekir.

## Excel'de ağırlıklı pipeline adım adım nasıl hesaplanır?

Şimdi 10 fırsatlık bir örnek üzerinden ilerleyelim. Formüller **Türkçe Excel** sürümüne göre yazılmıştır ve argüman ayıracı olarak noktalı virgül (;) kullanılır. İngilizce Excel kullanıyorsanız karşılıklarını parantez içinde belirttik.

### Adım 1: Olasılık tablosunu ayrı bir sayfaya koyun

Çalışma kitabında "Olasılıklar" adında bir sayfa açın. A sütununa aşama adlarını, B sütununa olasılıkları yazın:

- A2: Keşif — B2: %10
- A3: İhtiyaç Analizi — B3: %20
- A4: Demo — B4: %40
- A5: Teklif — B5: %60
- A6: Müzakere — B6: %80

Olasılıkları formüllerin içine sabit olarak yazmak yerine ayrı bir tabloda tutmanın avantajı şudur: Bir çeyrek sonra demo olasılığını %40'tan %32'ye güncellediğinizde tüm dosya otomatik olarak yeniden hesaplanır.

### Adım 2: Fırsat listesini oluşturun

"Pipeline" adında ikinci bir sayfa açın ve şu sütunları oluşturun:

- **A:** Fırsat ID
- **B:** Firma
- **C:** Aşama
- **D:** Tutar (TL)
- **E:** Olasılık
- **F:** Ağırlıklı Değer
- **G:** Tahmini Kapanış
- **H:** Aşamadaki Gün Sayısı

Örnek veriler (firma adları temsilidir):

| ID | Firma | Aşama | Tutar | Olasılık | Ağırlıklı | Kapanış | Gün |
|---|---|---|---|---|---|---|---|
| F-01 | Firma A | Keşif | 120.000 | %10 | 12.000 | 15.10 | 8 |
| F-02 | Firma B | İhtiyaç Analizi | 85.000 | %20 | 17.000 | 20.08 | 12 |
| F-03 | Firma C | Demo | 200.000 | %40 | 80.000 | 25.07 | 10 |
| F-04 | Firma D | Teklif | 60.000 | %60 | 36.000 | 18.07 | 9 |
| F-05 | Firma E | Müzakere | 150.000 | %80 | 120.000 | 30.07 | 75 |
| F-06 | Firma F | Keşif | 45.000 | %10 | 4.500 | 28.10 | 5 |
| F-07 | Firma G | İhtiyaç Analizi | 300.000 | %20 | 60.000 | 22.09 | 14 |
| F-08 | Firma H | Demo | 95.000 | %40 | 38.000 | 14.08 | 11 |
| F-09 | Firma I | Teklif | 70.000 | %60 | 42.000 | 27.08 | 16 |
| F-10 | Firma J | Müzakere | 110.000 | %80 | 88.000 | 12.07 | 18 |

Tarihleri Excel'de gerçek tarih formatında (gün.ay.yıl) girin; aksi halde aşağıdaki çeyrek filtresi çalışmaz.

### Adım 3: Olasılığı otomatik çekin

E2 hücresine şu formülü yazıp aşağı doğru kopyalayın:

**=DÜŞEYARA(C2;Olasılıklar!$A$2:$B$6;2;0)**

(İngilizce: =VLOOKUP(C2;Olasılıklar!$A$2:$B$6;2;FALSE))

Microsoft 365 kullanıyorsanız daha esnek olan şu alternatifi tercih edebilirsiniz:

**=ÇAPRAZARA(C2;Olasılıklar!$A$2:$A$6;Olasılıklar!$B$2:$B$6;0)**

Sondaki 0, eşleşme bulunamazsa olasılığı sıfır yapar. Bu sayede "Kazanıldı" veya yanlış yazılmış bir aşama adı toplamı bozmaz. Aşama sütununda yazım hatalarını önlemek için C sütununa **Veri > Veri Doğrulama > Liste** ile açılır menü eklemenizi öneririz.

### Adım 4: Ağırlıklı değeri hesaplayın

F2 hücresine:

**=D2*E2**

Formülü F11'e kadar kopyalayın. Firma C için sonuç 200.000 × 0,40 = 80.000 TL olur.

### Adım 5: Toplamları alın

Ham pipeline için:

**=TOPLA(D2:D11)** → **1.235.000 TL**

Ağırlıklı pipeline için iki yol var. Ya F sütununu toplarsınız:

**=TOPLA(F2:F11)**

Ya da yardımcı sütun kullanmadan tek formülle:

**=TOPLA.ÇARPIM(D2:D11;E2:E11)** (İngilizce: SUMPRODUCT)

Her iki formül de **497.500 TL** verir. Yani ham pipeline'ın yaklaşık %40'ı ağırlıklı olarak "gerçek" beklentiye dönüşüyor.

### Adım 6: Aşama bazlı özet tablo hazırlayın

Pipeline sayfasının yanına küçük bir özet tablo ekleyin. Her aşama için ham ve ağırlıklı değeri şu formüllerle hesaplayabilirsiniz:

- Ham: **=ETOPLA($C$2:$C$11;"Demo";$D$2:$D$11)**
- Ağırlıklı: **=ETOPLA($C$2:$C$11;"Demo";$F$2:$F$11)**

(İngilizce: SUMIF)

Örnek verilerimizle özet tablo şöyle görünür:

| Aşama | Ham Değer | Ağırlıklı Değer |
|---|---|---|
| Keşif | 165.000 | 16.500 |
| İhtiyaç Analizi | 385.000 | 77.000 |
| Demo | 295.000 | 118.000 |
| Teklif | 130.000 | 78.000 |
| Müzakere | 260.000 | 208.000 |
| **Toplam** | **1.235.000** | **497.500** |

Bu tablo önemli bir şeyi gösteriyor: Ham değerin en büyük kalemi İhtiyaç Analizi aşamasında (385.000 TL), ama ağırlıklı değerin yarısına yakını Müzakere aşamasından geliyor (208.000 TL). Yani bu çeyreğin sonucu büyük ölçüde iki müzakere fırsatına bağlı. Bu, yöneticinin dikkatini nereye vermesi gerektiğini netleştirir.

### Adım 7: Dönem filtresi ekleyin

Ağırlıklı pipeline tek başına "ne zaman" sorusuna cevap vermez. Çeyrek tahmini yapıyorsanız yalnızca o çeyrekte kapanması beklenen fırsatları toplamanız gerekir.

J1 hücresine çeyrek başlangıcını (ör. 01.07), J2 hücresine çeyrek sonunu (ör. 30.09) yazın ve şu formülü kullanın:

**=ÇOKETOPLA(F2:F11;G2:G11;">="&J1;G2:G11;"<="&J2)**

(İngilizce: SUMIFS)

Örneğimizde Firma A ve Firma F'nin kapanışı Ekim ayında olduğu için 3. çeyreğe dahil edilmez. Sonuç:

- 3. çeyrek ham pipeline: **1.070.000 TL**
- 3. çeyrek ağırlıklı pipeline: 497.500 − 12.000 − 4.500 = **481.000 TL**

### Adım 8: Takılan fırsatlar için düzeltme katsayısı uygulayın

Standart ağırlıklı pipeline, bir fırsatın aşamada ne kadar süredir beklediğini dikkate almaz. Oysa müzakere aşamasında 75 gündür hareketsiz duran bir fırsatın, 10 gün önce bu aşamaya girmiş bir fırsatla aynı olasılığı taşıması gerçekçi değildir.

Örneğimizde Firma E, müzakere aşamasında 75 gündür bekliyor. Diyelim ki ekibinizde müzakere aşaması genellikle 20-30 gün sürüyor ve 45 günü aşan fırsatlar için olasılığı yarıya indirmeye karar verdiniz. Bunun için I sütununa "Düzeltilmiş Ağırlıklı Değer" ekleyin:

**=D2*E2*EĞER(H2>45;0,5;1)**

(İngilizce: =D2*E2*IF(H2>45;0.5;1))

Firma E'nin katkısı 120.000 TL'den 60.000 TL'ye düşer. Böylece:

- Düzeltilmiş toplam ağırlıklı pipeline: 497.500 − 60.000 = **437.500 TL**
- Düzeltilmiş 3. çeyrek ağırlıklı pipeline: 481.000 − 60.000 = **421.000 TL**

Daha gelişmiş bir versiyonda eşiği her aşama için ayrı belirleyebilir (keşif için 30 gün, teklif için 21 gün gibi) ve olasılık tablosuna "maksimum gün" sütunu ekleyebilirsiniz. Hangi sinyallerin bir fırsatın takıldığını gösterdiğini [pipeline'da takılan fırsatların nasıl tespit edileceğini anlattığımız yazıda](/blog/pipelinede-takilan-firsatlar-tespit) ayrıntılı ele aldık.

## Sonuç rakamını nasıl yorumlamalısınız?

Elimizde artık üç farklı rakam var: 1.070.000 TL ham çeyrek pipeline'ı, 481.000 TL standart ağırlıklı değer ve 421.000 TL düzeltilmiş ağırlıklı değer. Bu çeyreğin satış hedefinin 400.000 TL olduğunu varsayalım.

- **Ham pipeline / hedef:** 1.070.000 / 400.000 = **2,7x**. Birçok ekibin hedeflediği 3x seviyesinin biraz altında.
- **Düzeltilmiş ağırlıklı pipeline / hedef:** 421.000 / 400.000 = **1,05x**. Kâğıt üzerinde hedef karşılanıyor, ama marj çok dar.
- **Yoğunlaşma riski:** Düzeltilmiş değerin 148.000 TL'si (Firma E 60.000 + Firma J 88.000) iki müzakere fırsatından geliyor. Bunlardan biri kaybedilirse hedefin altına düşülür.

Bu tablodan çıkan aksiyonlar nettir: Firma E'deki tıkanıklığın sebebini bu hafta bulmak, Firma G'deki 300.000 TL'lik fırsatı hızlandırmanın mümkün olup olmadığını değerlendirmek ve bir sonraki çeyrek için pipeline üretimini artırmak. Ham ve ağırlıklı pipeline'ı hedefle nasıl karşılaştıracağınızı [pipeline coverage oranı hesaplama rehberimizde](/blog/pipeline-coverage-orani-nasil-hesaplanir) daha geniş biçimde anlattık.

## Ağırlıklı pipeline ile satış tahmini aynı şey mi?

Hayır. Ağırlıklı pipeline, tahminin **girdilerinden biridir**, tahminin kendisi değildir. Aradaki fark özellikle küçük ve orta ölçekli B2B ekiplerinde önemlidir.

Ağırlıklı pipeline istatistiksel bir beklenen değerdir. Çok sayıda fırsatınız varsa (ör. çeyrekte yüzlerce), olasılıklar birbirini dengeler ve toplam gerçeğe yakın çıkar. Ama çeyrekte 10-15 fırsat yöneten bir ekipte durum farklıdır: %80 olasılıklı 150.000 TL'lik bir fırsat ya 150.000 TL getirir ya da hiçbir şey getirmez; hiçbir zaman "120.000 TL" getirmez. Fırsat sayısı azaldıkça ağırlıklı toplamın sapması artar.

Bu yüzden olgun satış organizasyonları ağırlıklı pipeline'ı genellikle fırsat bazlı kategorilerle birlikte kullanır:

- **Commit (kesin):** Temsilcinin kapanacağından emin olduğu fırsatlar.
- **Best case (en iyi senaryo):** İşler iyi giderse bu dönemde kapanabilecek fırsatlar.
- **Pipeline:** Bu dönem kapanması beklenmeyen ama açık olan fırsatlar.

Ağırlıklı değer, bu kategorilere dayalı tahminin makul olup olmadığını kontrol etmek için bir "sağlama" işlevi görür. Commit toplamı ağırlıklı pipeline'ın çok üzerindeyse, ekip muhtemelen fazla iyimserdir. Bu yöntemleri birlikte kullanarak [pipeline'dan gerçekçi satış tahmini yapmayı](/blog/satis-tahmini-nasil-yapilir) ayrı bir yazıda adım adım anlattık.

## En sık yapılan hatalar nelerdir?

Ağırlıklı pipeline basit bir formül olduğu için hatalar genellikle formülde değil, verinin kendisinde ortaya çıkar.

1. **Kazanılan fırsatları dahil etmek:** "Kazanıldı" aşamasındaki fırsatlar %100 ile toplama girerse, gerçekleşmiş gelir ile beklenen gelir karışır. Ağırlıklı pipeline yalnızca açık fırsatları kapsamalıdır.
2. **Olasılıkları hiç güncellememek:** İki yıl önce belirlenen oranlar, ürün, fiyat veya hedef kitle değiştikten sonra anlamını yitirir. Olasılık tablosunu en az çeyrekte bir gözden geçirin.
3. **Kapanış tarihlerini ötelemek:** Temsilciler kaçırılan kapanış tarihlerini sessizce bir sonraki aya kaydırırsa, dönem filtresi anlamsızlaşır. Kapanış tarihi kaç kez değişti, bunu takip eden bir sütun eklemek faydalıdır.
4. **Tutarları şişirmek:** Erken aşamadaki fırsatlara "maksimum potansiyel" tutar girilir, sonra teklif aşamasında gerçek rakam ortaya çıkar. Erken aşama tutarları için ortalama sözleşme değerini kullanmak daha tutarlı sonuç verir.
5. **Tek bir olasılık tablosunu her ürüne uygulamak:** Yeni müşteri satışı ile mevcut müşteriye ek satışın dönüşüm oranları genellikle çok farklıdır. Fırsat tiplerine göre ayrı olasılık tabloları kullanmayı düşünün.
6. **Rakamı tek başına yorumlamak:** Ağırlıklı değer yükselirken fırsat sayısı düşüyorsa, pipeline büyümüyor, yoğunlaşıyordur. Yoğunlaşma her zaman ek risk demektir.

## Ağırlıklı pipeline'ı Excel'den çıkarıp otomatikleştirmek mümkün mü?

Excel öğrenmek ve hızlıca başlamak için mükemmeldir, ancak üç noktada zorlanır: verinin güncelliği, aşama geçmişinin takibi ve tekrarlanan raporlama. Fırsat sayısı arttıkça, her hafta CRM'den veri çekip formülleri yenilemek zaman alır ve hata riskini artırır.

Pratik bir otomasyon akışı genellikle şöyle kurulur:

- **Veri kaynağı:** Fırsatlar, aşamalar, tutarlar ve tarihler CRM'de tutulur. Çoğu modern CRM, olasılığı aşamaya bağlayıp ağırlıklı değeri yerleşik olarak hesaplayabilir.
- **Günlük senkronizasyon:** Aşamadaki gün sayısı ve kapanış tarihi değişiklikleri otomatik olarak güncellenir.
- **Uyarılar:** Eşiği aşan fırsatlar veya kapanış tarihi geçmiş fırsatlar ilgili temsilciye ve yöneticiye bildirim olarak gider.
- **Haftalık özet:** Ham, ağırlıklı ve düzeltilmiş pipeline; aşama dağılımı ve önceki haftaya göre değişim tek bir raporda paylaşılır.
- **Yapay zeka katmanı:** Görüşme notları, e-posta yazışmaları ve aktivite sıklığı analiz edilerek, aşama olasılığına ek olarak fırsat bazlı bir risk sinyali üretilebilir. Örneğin son üç haftadır karar vericiden yanıt alınamayan bir fırsat, aşaması ne olursa olsun işaretlenir.

Ağırlıklı pipeline'ı düzenli olarak hesaplamak, size çoğu zaman şu rahatsız edici gerçeği de gösterir: Sorun kapanışta değil, pipeline'ın girişindedir. Düzeltilmiş ağırlıklı değeriniz sürekli hedefin altında kalıyorsa, öncelik huniye daha fazla nitelikli fırsat sokmaktır. B2B SaaS şirketleri için bu tarafı [SAAS Corner'ın outbound satış ve lead generation hizmeti](https://saascorner.co) ile dışarıdan güçlendirmek de bir seçenektir.

## Sık sorulan sorular

### Ağırlıklı pipeline değeri hangi sıklıkla hesaplanmalı?

Çoğu B2B satış ekibi için haftalık hesaplama yeterlidir ve haftalık pipeline toplantısının temel girdisi olarak kullanılır. Satış döngüsü çok kısa (birkaç gün) olan ekipler günlük takip yapabilir. Önemli olan, rakamın her seferinde aynı yöntemle ve aynı veri kesim saatiyle hesaplanmasıdır.

### Aşama olasılıklarını belirlemek için ne kadar geçmiş veri gerekir?

Genel bir kural olarak, her aşama için en az birkaç düzine sonuçlanmış (kazanılmış veya kaybedilmiş) fırsat olması, oranların anlamlı olmaya başlaması için makul bir eşiktir. Bu sayıya ulaşmadıysanız varsayılan olasılıklarla başlayın ve her çeyrek sonunda gerçek dönüşüm oranlarıyla karşılaştırarak güncelleyin. Ürün, fiyat veya hedef segment ciddi biçimde değiştiğinde eski veriyi hesaptan çıkarmayı düşünün.

### Ağırlıklı pipeline değeri neden gerçekleşen satışla tutmuyor?

Ağırlıklı değer bir beklenen değerdir ve fırsat sayısı az olduğunda doğal olarak sapar; tek bir büyük fırsatın kazanılması veya kaybedilmesi sonucu ciddi biçimde değiştirir. Bunun dışında güncel olmayan olasılıklar, ötelenen kapanış tarihleri ve şişirilmiş tutarlar en yaygın sapma nedenleridir. Sapmayı birkaç çeyrek boyunca takip ederseniz, sistematik bir iyimserlik olup olmadığını görebilirsiniz.

### Excel yerine Google E-Tablolar'da aynı hesaplama yapılabilir mi?

Evet, bu yazıdaki tüm formüllerin Google E-Tablolar'da karşılığı vardır: DÜŞEYARA, TOPLA.ÇARPIM, ETOPLA ve ÇOKETOPLA aynı mantıkla çalışır. Dil ayarı Türkçe ise formül adları ve noktalı virgül ayıracı da büyük ölçüde aynıdır. Ekip olarak aynı dosya üzerinde eşzamanlı çalışmanız gerekiyorsa E-Tablolar pratik bir alternatiftir.

## Sonuç

Ağırlıklı pipeline değeri, her fırsatın tutarını kapanma olasılığıyla çarpıp toplayarak hesaplanır ve satış ekibine "masada gerçekten ne var?" sorusunun dürüst cevabını verir. Örneğimizde 1.235.000 TL'lik ham pipeline, aşama olasılıklarıyla 497.500 TL'ye; çeyrek filtresi ve takılan fırsat düzeltmesiyle 421.000 TL'ye indi. Bu daha küçük rakam, büyük rakamdan çok daha faydalıdır, çünkü üzerine karar verilebilir.

Başlamak için karmaşık bir sisteme ihtiyacınız yok: Bir olasılık tablosu, on satırlık bir fırsat listesi ve birkaç formül yeterli. Asıl fark, olasılıkları gerçek veriyle düzenli güncellemek, kapanış tarihlerine disiplinle bakmak ve takılan fırsatları erkenden işaretlemekten gelir.

Pipeline verinizi Excel'den çıkarıp otomatik güncellenen, uyarı üreten ve yapay zeka destekli risk sinyalleriyle zenginleşen bir yapıya taşımak istiyorsanız, ekibimizle [bir görüşme planlayarak](/iletisim) mevcut sürecinizi birlikte değerlendirebiliriz.
