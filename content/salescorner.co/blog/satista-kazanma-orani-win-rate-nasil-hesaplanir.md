---
title: "Satışta Kazanma Oranı (Win Rate) Nasıl Hesaplanır?"
description: "Satışta kazanma oranı (win rate) formülünü, adet ve tutar bazında örneklerle hesaplayın; pipeline'da oranı yükseltmenin pratik yollarını öğrenin."
date: "2026-11-29"
category: "Pipeline"
image: "https://images.pexels.com/photos/7414026/pexels-photo-7414026.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Satışta Kazanma Oranı (Win Rate) Nasıl Hesaplanır?"
alt: "how-to-calculate-sales-win-rate"
---

Satışta kazanma oranı (win rate), belirli bir dönemde **kapanan fırsatların yüzde kaçının kazanıldığını** gösterir. Formül şudur: **Kazanma Oranı = Kazanılan Fırsat Sayısı ÷ (Kazanılan + Kaybedilen Fırsat Sayısı) × 100.** Örneğin bir çeyrekte 40 fırsat kazandıysanız ve 60 fırsat kaybettiyseniz, kazanma oranınız 40 ÷ 100 = **%40** olur. Hâlâ açık olan fırsatlar bu hesaba dahil edilmez.

Formül basit, ama doğru uygulamak sanıldığı kadar kolay değil. Paydaya hangi fırsatların gireceği, adet mi yoksa tutar mı baz alınacağı ve hangi aşamadan itibaren sayım yapılacağı, sonucu birkaç puandan çok daha fazla değiştirebilir. Bu yazıda win rate'i adım adım nasıl hesaplayacağınızı, hangi tuzaklardan kaçınmanız gerektiğini, metriği segmentlere nasıl böleceğinizi ve elde ettiğiniz rakamı pipeline yönetiminde nasıl kullanacağınızı somut örneklerle anlatıyoruz.

## Kazanma oranı nedir ve neden bu kadar önemlidir?

Kazanma oranı, satış ekibinizin **nitelikli bir fırsatı müşteriye dönüştürme becerisini** ölçer. Lead'den müşteriye dönüşüm oranından farklıdır: Lead dönüşümü hunideki en geniş noktadan başlar. Win rate ise yalnızca gerçek bir satış fırsatı olarak açılmış ve sonuçlanmış kayıtlara bakar.

Bu metrik üç kritik soruya cevap verir:

- **Satış sürecimiz ne kadar etkili?** Fırsatları kaybediyorsanız sorun keşif, teklif ya da müzakere aşamasında olabilir.
- **Pipeline'ımız gerçekçi mi?** Win rate bilinmeden kaç fırsata ihtiyacınız olduğunu hesaplayamazsınız.
- **Hangi segmentlerde güçlüyüz?** Sektör, şirket büyüklüğü ve lead kaynağına göre kırıldığında, nereye odaklanmanız gerektiğini gösterir.

Kazanma oranı tek başına bir başarı göstergesi değildir. Çok yüksek bir oran, ekibin yalnızca "kolay" fırsatları pipeline'a aldığını ya da kaybedilen fırsatların sisteme hiç girilmediğini de gösterebilir. Bu yüzden rakamı her zaman bağlamıyla birlikte okumak gerekir.

## Win rate formülü nedir?

Kazanma oranını hesaplamanın iki temel yolu vardır. İkisi farklı sorulara cevap verir. Sağlıklı bir analiz için ikisini de takip etmenizi öneririz.

### Adet bazlı kazanma oranı

En yaygın kullanılan yöntemdir:

**Adet Bazlı Win Rate = Kazanılan Fırsat Sayısı ÷ (Kazanılan + Kaybedilen Fırsat Sayısı) × 100**

Bu yöntem her fırsatı eşit sayar. 50.000 TL'lik bir anlaşma ile 2.000.000 TL'lik bir anlaşma aynı ağırlıktadır. Satış sürecinin genel etkinliğini ölçmek için idealdir.

### Değer (tutar) bazlı kazanma oranı

**Değer Bazlı Win Rate = Kazanılan Fırsatların Toplam Tutarı ÷ (Kazanılan + Kaybedilen Fırsatların Toplam Tutarı) × 100**

Bu yöntem, pipeline'daki paranın yüzde kaçını gelire çevirdiğinizi gösterir. Satış tahmini ve pipeline coverage hesaplarında genellikle daha kullanışlıdır.

İki oran arasındaki fark size çok şey anlatır. Adet bazlı oran yüksek ama değer bazlı oran düşükse, küçük anlaşmaları kazanıyor, büyükleri kaybediyorsunuz demektir. Tersi durumda ise ekibiniz büyük anlaşmalarda güçlü, ama küçük fırsatlara yeterince zaman ayırmıyor olabilir.

## Adım adım kazanma oranı nasıl hesaplanır?

Gelin bir B2B yazılım şirketinin üçüncü çeyrek verileri üzerinden hesabı birlikte yapalım.

### 1. Dönemi ve kapsamı belirleyin

İlk adım, hangi zaman aralığına bakacağınıza karar vermektir. Burada önemli bir seçim var: **Fırsatın açıldığı tarihe mi, yoksa kapandığı tarihe mi göre** filtreleyeceksiniz?

- **Kapanış tarihine göre (closed date):** Dönem içinde sonuçlanan tüm fırsatlara bakarsınız. Raporlaması kolaydır ve en yaygın yöntemdir.
- **Açılış tarihine göre (kohort yöntemi):** Belirli bir dönemde açılan fırsatların sonunda ne kadarının kazanıldığına bakarsınız. Daha doğru bir tablo verir. Ancak satış döngünüz uzunsa sonuç için aylarca beklemeniz gerekir.

Örneğimizde kapanış tarihini baz alıyoruz.

### 2. Fırsatları durumlarına göre ayırın

Şirketin üçüncü çeyrekte pipeline'ında 120 fırsat var:

- **Kazanılan:** 40 fırsat
- **Kaybedilen:** 50 fırsat
- **Hâlâ açık:** 30 fırsat

### 3. Açık fırsatları hesaptan çıkarın

Açık fırsatlar henüz sonuçlanmadığı için paydaya girmez. Doğru hesap şöyledir:

**40 ÷ (40 + 50) × 100 = %44,4**

Sık yapılan hata, açık fırsatları da paydaya eklemektir: 40 ÷ 120 = %33,3. Bu yöntem kazanma oranınızı olduğundan yaklaşık 11 puan düşük gösterir. Üstelik bu fark, pipeline'ınızdaki açık fırsat sayısına göre her dönem değişir.

### 4. Değer bazlı oranı hesaplayın

Aynı fırsatların tutarlarına bakalım:

| Durum | Fırsat sayısı | Toplam tutar |
|---|---|---|
| Kazanılan | 40 | 2.400.000 TL |
| Kaybedilen | 50 | 4.800.000 TL |
| Toplam kapanan | 90 | 7.200.000 TL |

**Değer bazlı win rate = 2.400.000 ÷ 7.200.000 × 100 = %33,3**

Adet bazlı oran %44,4, değer bazlı oran ise %33,3. Ortalama kazanılan anlaşma 60.000 TL, ortalama kaybedilen anlaşma ise 96.000 TL. Yani bu ekip **büyük anlaşmalarda belirgin şekilde zorlanıyor.** Tek bir rakama baksaydınız bu içgörüyü kaçırırdınız.

### 5. Sonucu önceki dönemlerle karşılaştırın

Tek bir çeyreğin kazanma oranı az şey söyler. En az dört-altı dönemlik bir trend oluşturun. Önceki çeyreklerde oran %50 civarındaysa ve şimdi %44'e düştüyse, nedenini araştırmanın zamanı gelmiştir.

## Hangi fırsatlar paydaya girmeli, hangileri girmemeli?

Win rate hesabındaki tartışmaların çoğu payda üzerinedir. Ekip içinde net bir tanım yapmazsanız, her temsilci ve her yönetici farklı bir rakam üretir.

### Erken aşamada elenen fırsatlar

İlk keşif görüşmesinde "bütçesi yok, ihtiyacı yok" diye elenen bir kayıt gerçekten kaybedilmiş bir fırsat mıdır? Çoğu ekip için cevap hayırdır. Bu kayıtlar **diskalifiye** olarak işaretlenmeli ve win rate hesabından çıkarılmalıdır. Aksi halde nitelendirme süreciniz ne kadar iyi çalışırsa kazanma oranınız o kadar düşük görünür. Bu da yanlış bir teşvik yaratır.

Bunun için fırsatın hangi aşamadan itibaren "gerçek" sayılacağını belirlemeniz gerekir. Aşama tanımlarınız net değilse önce [satış pipeline aşamalarını nasıl tanımlayacağınızı](/blog/satis-pipeline-asamalari-nasil-tanimlanir) netleştirmeniz faydalı olur. Yaygın bir yaklaşım, keşif toplantısı yapılmış ve temel kriterleri karşılamış fırsatları sayıma dahil etmektir.

### "Karar verilmedi" (no decision) fırsatları

Müşteri rakibi seçmedi ama sizi de seçmedi. Proje rafa kalktı. Bu fırsatlar **kesinlikle paydaya dahil edilmelidir.** B2B satışta en büyük rakip çoğu zaman başka bir firma değil, "hiçbir şey yapmamak"tır. Bu kayıtları hesaptan çıkarmak kazanma oranınızı yapay olarak şişirir.

Yine de bunları ayrı bir kayıp nedeni olarak etiketlemek önemlidir. "Rakibe kaybedildi" ile "karar verilmedi" çok farklı sorunlara işaret eder.

### Yenileme ve upsell fırsatları

Mevcut müşterilere yapılan yenileme ve ek satış fırsatlarının kazanma oranı, yeni müşteri fırsatlarından genellikle çok daha yüksektir. İkisini aynı havuzda hesaplarsanız yeni iş kazanma performansınızı olduğundan iyi görürsünüz. **Yeni iş (new business) ve mevcut müşteri (expansion) kazanma oranlarını mutlaka ayrı raporlayın.**

### Uzun süredir açık kalan fırsatlar

Aylardır hiçbir hareket görmeyen ama "açık" görünen fırsatlar, hesabı farklı bir şekilde bozar. Bunlar paydaya girmez, ama aslında çoktan kaybedilmiştir. Bu yüzden win rate olduğundan yüksek görünür. Bu kayıtları düzenli olarak temizlemek gerekir. [Pipeline'da takılan fırsatları nasıl tespit edeceğinizi](/blog/pipelinede-takilan-firsatlar-tespit) anlattığımız yazıda bunun için pratik kurallar bulabilirsiniz.

## Aşama bazlı kazanma oranı nasıl hesaplanır?

Genel win rate size "ne kadar kazanıyoruz" sorusunun cevabını verir. Aşama bazlı win rate ise **"fırsatları nerede kaybediyoruz"** sorusunu yanıtlar.

Formül şudur:

**Aşama Bazlı Win Rate = O aşamaya ulaşıp kazanılan fırsatlar ÷ O aşamaya ulaşıp kapanan tüm fırsatlar × 100**

Örneğimize dönelim. Kapanan 90 fırsatın aşama geçmişi şöyle olsun:

- **Keşif toplantısı aşamasına ulaşan:** 90 fırsat (hepsi)
- **Çözüm sunumu / demo aşamasına ulaşan:** 70 fırsat
- **Teklif aşamasına ulaşan:** 55 fırsat
- **Müzakere aşamasına ulaşan:** 46 fırsat
- **Kazanılan:** 40 fırsat

Buna göre:

- Keşif aşamasından kazanma oranı: 40 ÷ 90 = **%44,4**
- Demo aşamasından kazanma oranı: 40 ÷ 70 = **%57,1**
- Teklif aşamasından kazanma oranı: 40 ÷ 55 = **%72,7**
- Müzakere aşamasından kazanma oranı: 40 ÷ 46 = **%87,0**

Bu tablo iki işe yarar. Birincisi, satış tahmininde her aşamaya gerçekçi bir olasılık atamanızı sağlar. Teklif aşamasındaki bir fırsatın kazanılma ihtimalini tahmini %50 olarak değil, kendi verinizden gelen %72,7 olarak kullanırsınız. İkincisi, en büyük kaybın nerede olduğunu gösterir. Bu örnekte keşiften demoya geçişte 20 fırsat, demodan teklife geçişte 15 fırsat kaybediliyor. Demo aşaması ve öncesindeki nitelendirme, iyileştirme için ilk bakılacak yerdir.

Aşama bazlı oranları [satış tahminini pipeline'dan gerçekçi rakamlarla yapmak](/blog/satis-tahmini-nasil-yapilir) için doğrudan kullanabilirsiniz. Ağırlıklı pipeline hesabında tahmine dayalı yüzdeler yerine bu tarihsel oranları koymak, tahmin doğruluğunu belirgin şekilde artırır.

## Win rate'i hangi kırılımlarla analiz etmelisiniz?

Toplam kazanma oranı bir ortalamadır ve ortalamalar çoğu zaman gerçeği gizler. Aşağıdaki kırılımlar, rakamın arkasındaki hikâyeyi ortaya çıkarır.

### Lead kaynağına göre

Inbound form dolduran, etkinlikte tanışılan, outbound e-posta ile ulaşılan ve referansla gelen fırsatların kazanma oranları genellikle birbirinden çok farklıdır. Örneğin referans fırsatlarında %60, outbound fırsatlarında %30 kazanma oranı görebilirsiniz. Bu, outbound'un kötü olduğu anlamına gelmez. Outbound çok daha fazla fırsat üretebilir ve ölçeklenebilir. Ama her kanal için hedef fırsat sayısını hesaplarken bu farkı bilmeniz gerekir.

Outbound fırsatlarında kazanma oranı düşükse sorun çoğu zaman satış ekibinde değil, hedefleme ve liste kalitesindedir. Yanlış şirket profiline ulaşılıyorsa en iyi temsilci bile bu fırsatları kapatamaz. Outbound altyapısını sıfırdan kurmak yerine dışarıdan destek almak isteyen SaaS şirketleri için [SAAS Corner'ın B2B SaaS'a özel outbound ve lead generation hizmeti](https://saascorner.co) iyi bir başlangıç noktası olabilir.

### Satış temsilcisine göre

Temsilciler arasındaki farklar koçluk fırsatlarını gösterir. Ancak burada dikkatli olun: Bir temsilcinin oranı düşük olabilir çünkü ona daha zor segmentler ya da daha büyük hesaplar atanmıştır. Temsilci kıyaslamasını mutlaka segment ve anlaşma büyüklüğüyle birlikte yapın.

### Anlaşma büyüklüğüne göre

Fırsatları tutar aralıklarına bölün. Örneğin 50.000 TL altı, 50.000–250.000 TL arası ve 250.000 TL üstü. Örneğimizdeki gibi değer bazlı oranın adet bazlı orandan düşük olduğu durumlarda, sorunun hangi aralıkta yoğunlaştığını bu kırılım gösterir.

### Sektör ve şirket büyüklüğüne göre

İdeal müşteri profilinizi (ICP) doğrulamanın en somut yolu budur. Bir sektörde %55, diğerinde %20 kazanma oranınız varsa, kaynak dağılımınızı gözden geçirme zamanı gelmiştir.

### Rakibe göre

Belirli bir rakiple karşılaştığınız fırsatlardaki kazanma oranı, konumlandırmanızın nerede güçlü, nerede zayıf olduğunu gösterir. Bu verinin anlamlı olması için CRM'de "karşılaşılan rakip" alanının düzenli doldurulması gerekir.

## İyi bir kazanma oranı kaç olmalı?

Bu sorunun herkes için geçerli tek bir cevabı yok. Kazanma oranı; sektöre, anlaşma büyüklüğüne, satış döngüsünün uzunluğuna, fırsatın hangi aşamadan itibaren sayıldığına ve diskalifiye kayıtların nasıl ele alındığına göre büyük ölçüde değişir. İnternette dolaşan "ortalama B2B win rate" rakamları, her şirketin farklı tanımlar kullanması nedeniyle karşılaştırma için güvenilir değildir.

Daha sağlıklı yaklaşım şudur:

- **Kendi geçmişinizle kıyaslayın.** En önemli referans noktası, aynı tanımlarla hesaplanmış önceki dönemlerdeki oranınızdır.
- **Segment içi kıyaslayın.** Kurumsal ve KOBİ fırsatlarını aynı ölçütle değerlendirmeyin.
- **Diğer metriklerle birlikte okuyun.** Kazanma oranı yükselirken fırsat sayısı ciddi şekilde düşüyorsa, ekip riskli fırsatlardan kaçıyor olabilir.

Bazı uyarı işaretlerine de dikkat edin. Çok düşük bir oran (örneğin %10–15'in altı) genellikle nitelendirmenin zayıf olduğunu ya da pipeline'a erken aşamadaki her şeyin eklendiğini gösterir. Çok yüksek bir oran (örneğin %70'in üstü) ise kaybedilen fırsatların sisteme girilmediğine ya da yalnızca neredeyse kesinleşmiş anlaşmaların kaydedildiğine işaret edebilir.

## Kazanma oranını yanıltan 6 yaygın hata

1. **Açık fırsatları paydaya eklemek.** Oranınızı yapay olarak düşürür ve dönemden döneme tutarsız hale getirir.
2. **Kaybedilen fırsatları kapatmamak.** Temsilciler kayıpları "açık" bırakmayı tercih edebilir. Bu, oranı yapay olarak yükseltir. Belirli bir süre hareketsiz kalan fırsatlar için otomatik kapatma kuralı koyun.
3. **Yeni iş ve yenilemeyi karıştırmak.** Yenilemelerin yüksek oranı, yeni müşteri kazanımındaki zayıflığı gizler.
4. **Tanımı dönem ortasında değiştirmek.** Diskalifiye kuralını ya da başlangıç aşamasını değiştirdiyseniz, eski dönemleri de yeni tanımla yeniden hesaplayın. Aksi halde trend anlamsızlaşır.
5. **Küçük örneklemden sonuç çıkarmak.** Bir temsilcinin bir ayda 3 fırsattan 2'sini kazanması %67 eder, ama istatistiksel olarak pek bir şey söylemez. Az sayıda fırsatla çalışıyorsanız çeyreklik ya da hareketli 6 aylık pencereler kullanın.
6. **Yalnızca adet bazlı orana bakmak.** Yukarıdaki örnekte gördüğümüz gibi, değer bazlı oran tamamen farklı bir tablo çizebilir.

## Win rate diğer pipeline metrikleriyle nasıl bağlantılı?

Kazanma oranı tek başına değil, diğer pipeline metriklerinin girdisi olarak asıl değerini gösterir.

### Pipeline coverage ile ilişkisi

Hedefinize ulaşmak için ne kadar pipeline'a ihtiyacınız olduğu, doğrudan değer bazlı kazanma oranınıza bağlıdır. Basit bir yaklaşımla:

**Gerekli Coverage Oranı ≈ 1 ÷ Değer Bazlı Win Rate**

Değer bazlı oranınız %33 ise hedefin yaklaşık 3 katı pipeline'a ihtiyacınız var. Çeyreklik hedefiniz 3.000.000 TL ise, dönem başında yaklaşık 9.000.000 TL'lik nitelikli pipeline gerekir. Win rate'iniz %25'e düşerse bu ihtiyaç 12.000.000 TL'ye çıkar. Detaylı hesaplama için [pipeline coverage oranının nasıl hesaplandığını](/blog/pipeline-coverage-orani-nasil-hesaplanir) anlattığımız rehbere göz atabilirsiniz.

### Pipeline hızı ile ilişkisi

Pipeline hızı formülü şöyledir: **(Fırsat Sayısı × Ortalama Anlaşma Tutarı × Win Rate) ÷ Satış Döngüsü Süresi (gün).**

Örneğin 90 nitelikli fırsatınız, 80.000 TL ortalama anlaşma tutarınız, %44 kazanma oranınız ve 60 günlük satış döngünüz varsa:

90 × 80.000 × 0,44 ÷ 60 = **günlük yaklaşık 52.800 TL**

Kazanma oranını 5 puan artırıp %49'a çıkarmak, başka hiçbir şeyi değiştirmeden günlük hızı yaklaşık 58.800 TL'ye yükseltir. Win rate, pipeline hızını artıran dört kaldıraçtan biridir. Çoğu zaman da fırsat sayısını artırmaktan daha az maliyetlidir.

## Kazanma oranı nasıl artırılır?

Ölçümün amacı iyileştirmektir. İşte kazanma oranını yükseltmek için uygulanabilir adımlar:

### 1. Nitelendirmeyi sıkılaştırın

Kazanma şansı düşük fırsatları erken elemek, hem oranı hem de ekibin verimliliğini artırır. BANT, MEDDIC gibi bir çerçeve seçin ve teklif aşamasına geçmeden önce karşılanması gereken asgari kriterleri yazılı hale getirin. Örneğin "Karar verici belirlendi mi?", "Bütçe aralığı konuşuldu mu?", "Somut bir karar tarihi var mı?" gibi.

### 2. Kayıpları sistematik olarak analiz edin

Kayıp nedenlerini standart bir listeden seçtirin. Serbest metin yerine "fiyat", "rakip ürün özelliği", "karar verilmedi", "zamanlama", "yanlış muhatap" gibi kategoriler kullanın. Ardından üç ayda bir bu verileri inceleyin. Örneğin kayıpların önemli bir kısmı "fiyat" olarak işaretleniyorsa, sorun gerçekten fiyat mı, yoksa değerin yeterince anlatılamaması mı, bunu sorgulayın. Bu süreci yapılandırmak için [kayıp fırsat analizini adım adım nasıl yapacağınızı](/blog/kayip-firsat-analizi-nasil-yapilir) anlattığımız rehberden yararlanabilirsiniz.

### 3. Birden fazla paydaşla ilişki kurun

B2B kararlarında genellikle birden fazla kişi rol oynar. Tek bir kontak kişiye bağımlı kalan fırsatlar, o kişi şirketten ayrıldığında ya da iç ikna sürecinde başarısız olduğunda kaybedilir. Her fırsatta en az iki-üç paydaşla temas kurmayı süreç kuralı haline getirin.

### 4. Büyük anlaşmalar için ayrı bir oyun planı oluşturun

Değer bazlı oranınız adet bazlı oranınızdan belirgin şekilde düşükse, büyük fırsatlar için farklı bir süreç tasarlayın. Bu süreçte kıdemli yönetici katılımı, pilot proje teklifi, yatırım getirisi hesabı ve daha detaylı bir karşılıklı aksiyon planı yer alabilir.

### 5. Aşama geçiş kriterlerini netleştirin

Fırsatlar, alıcının gerçekten attığı adımlara göre ilerlemeli, temsilcinin iyimserliğine göre değil. "Demo yapıldı" yerine "Demo yapıldı ve müşteri teknik değerlendirme için ekibini dahil etti" gibi alıcı odaklı geçiş kriterleri, aşama bazlı oranlarınızı daha güvenilir hale getirir.

### 6. Takibi otomatikleştirin

Fırsatların önemli bir kısmı kötü bir sunum yüzünden değil, takibin aksaması yüzünden kaybedilir. Toplantı sonrası özet e-postaları, teklif sonrası hatırlatmalar ve hareketsiz fırsat uyarıları otomatikleştirildiğinde, temsilcinin unutkanlığı kazanma oranını etkilemez.

## Yapay zeka ve otomasyon win rate analizini nasıl kolaylaştırır?

Kazanma oranını elle hesaplamak birkaç dönem için mümkündür. Ancak kaynak, temsilci, sektör, anlaşma büyüklüğü ve aşama kırılımlarını düzenli olarak takip etmek ciddi bir zaman yükü yaratır. Otomasyon burada üç noktada fark yaratır:

- **Veri hijyeni:** Hareketsiz fırsatları otomatik işaretlemek, eksik kayıp nedeni olan kayıtlar için temsilciye hatırlatma göndermek ve aşama geçiş tarihlerini kaydetmek, hesabın temelini sağlamlaştırır.
- **Otomatik raporlama:** Haftalık ya da aylık olarak tüm kırılımlarda win rate'i hesaplayan ve önceki dönemle karşılaştıran bir akış, analizi rutin hale getirir.
- **Örüntü tespiti:** Yapay zeka destekli araçlar, kazanılan ve kaybedilen fırsatların görüşme notlarını, e-posta yazışmalarını ve aşama sürelerini inceleyerek ortak sinyalleri öne çıkarabilir. Örneğin teklif aşamasında belirli bir süreden fazla kalan fırsatların kazanma ihtimalinin düştüğünü gösterebilir.

Önemli olan, otomasyonun tanımları sizin yerinize koymamasıdır. Hangi fırsatın sayılacağı, diskalifiyenin nasıl işaretleneceği ve dönemlerin nasıl belirleneceği gibi kararları ekip olarak netleştirip yazılı hale getirdikten sonra otomasyon kurmak gerekir.

## Sık sorulan sorular

### Kazanma oranı hesaplanırken açık fırsatlar dahil edilir mi?

Hayır. Kazanma oranı yalnızca kapanmış fırsatlar üzerinden hesaplanır, yani kazanılan ve kaybedilen fırsatlar. Açık fırsatları paydaya eklemek oranı yapay olarak düşürür ve dönemden döneme tutarsız sonuçlar üretir.

### Adet bazlı mı yoksa değer bazlı win rate mi kullanılmalı?

İkisi de kullanılmalıdır, çünkü farklı sorulara cevap verirler. Adet bazlı oran satış sürecinin genel etkinliğini, değer bazlı oran ise pipeline'daki tutarın ne kadarının gelire dönüştüğünü gösterir. Satış tahmini ve pipeline coverage hesaplarında değer bazlı oran daha kullanışlıdır.

### Kazanma oranı ne sıklıkla ölçülmelidir?

Çoğu B2B ekip için aylık takip ve çeyreklik değerlendirme iyi bir dengedir. Fırsat sayınız azsa, küçük örneklemden yanıltıcı sonuç çıkmaması için hareketli 3 veya 6 aylık pencereler kullanmak daha sağlıklıdır.

### Diskalifiye edilen fırsatlar kaybedilmiş sayılır mı?

Erken aşamada nitelendirme kriterlerini karşılamadığı için elenen kayıtlar genellikle kayıp sayılmaz ve hesaptan çıkarılır. Ancak nitelikli fırsat olarak ilerleyip sonra "karar verilmedi" ile sonuçlanan fırsatlar mutlaka kayıp olarak sayılmalıdır. Hangi aşamadan itibaren sayım yapılacağını ekip içinde yazılı olarak tanımlamak gerekir.

## Sonuç

Kazanma oranının formülü tek satırdır. Asıl değer ise tanımları netleştirdiğinizde ve rakamı doğru kırılımlarla okuduğunuzda ortaya çıkar. Açık fırsatları hesaptan çıkarın, diskalifiye ile kaybı birbirinden ayırın, yeni iş ve yenilemeyi ayrı raporlayın ve adet bazlı oranı mutlaka değer bazlı oranla birlikte takip edin. Aşama bazlı kazanma oranları tahminlerinizi gerçekçi hale getirir. Kaynak, sektör ve anlaşma büyüklüğü kırılımları ise kaynaklarınızı nereye yönlendirmeniz gerektiğini gösterir.

Win rate'i düzenli, tutarlı ve otomatik olarak takip etmek; pipeline coverage, pipeline hızı ve satış tahmini gibi diğer metriklerin de güvenilir olmasını sağlar. Pipeline raporlamanızı otomatikleştirmek, veri hijyenini sağlamak ve kazanma oranınızı artıracak satış akışlarını kurmak istiyorsanız, [Sales Corner ekibiyle bir görüşme planlayarak](/iletisim) ihtiyaçlarınızı birlikte değerlendirebiliriz.
