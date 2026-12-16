---
title: "Outbound Hedef Liste Büyüklüğü Nasıl Hesaplanır?"
description: "Satış kotanıza ulaşmak için kaç hesaba ve kişiye outbound yapmanız gerektiğini formülle hesaplayın; Türkiye B2B ekipleri için adım adım örnek sunuyoruz."
date: "2026-12-17"
category: "Outbound"
image: "https://images.pexels.com/photos/6592684/pexels-photo-6592684.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Outbound Hedef Liste Büyüklüğü Nasıl Hesaplanır?"
alt: "outbound-target-list-size-calculation"
---

Outbound hedef liste büyüklüğü, **gelir hedefinizden geriye doğru** hesaplanır. Önce hedef gelirinizi ortalama anlaşma değerine bölerek kaç anlaşma kazanmanız gerektiğini bulursunuz. Sonra bu sayıyı sırasıyla kazanma oranına, randevudan fırsata dönüşüm oranına ve kişi başına randevu oranına bölersiniz. Çıkan sayıyı veri kaybı payıyla büyütür ve hesap başına ulaşacağınız kişi sayısına bölersiniz. Böylece hem **kaç kişiye** hem de **kaç şirkete** ulaşmanız gerektiği ortaya çıkar.

Bu basit görünen hesap, outbound planlamasının en sık atlanan adımıdır. Çoğu ekip "elimizde 5.000 kişilik bir liste var, gönderelim" diye başlar. Oysa doğru soru "hedefimize ulaşmak için kaç kişilik bir listeye ihtiyacımız var ve pazarımız buna yetiyor mu?" olmalıdır. Bu yazıda formülü adım adım kuracak, gerçekçi bir örnekle hesaplayacak, ardından gönderim kapasitesi, pazar büyüklüğü ve zamanlama gibi hesabı bozan faktörleri ele alacağız.

## Outbound hedef liste büyüklüğü neden hesaplanmalı?

Liste büyüklüğünü sezgiyle belirlemenin iki tipik sonucu vardır.

**Liste çok küçük kalırsa** çeyrek sonunda pipeline yetersiz çıkar. Ekip yetersizliği son haftalarda fark eder ve panikle düşük kaliteli kişilere gönderim yapar. Bu da hem yanıt oranını hem de domain itibarını zedeler.

**Liste gereğinden büyük olursa** başka sorunlar doğar. İdeal müşteri profiline (ICP) tam uymayan şirketler listeye girer, kişiselleştirme sulanır ve gönderim hacmi altyapının kaldırabileceğinin üzerine çıkar. En önemlisi, pazarın en değerli hesapları vasat mesajlarla "yakılır". Bu hesaplara aylarca yeniden yaklaşamazsınız.

Doğru hesaplanmış bir hedef liste ise üç soruyu birlikte cevaplar:

- Gelir hedefine ulaşmak için **kaç kişiye** ulaşmalıyız?
- Bu kişiler **kaç hesaba (şirkete)** karşılık geliyor ve pazarımızda bu kadar uygun hesap var mı?
- Bu hacmi **hangi sürede ve hangi altyapıyla** işleyebiliriz?

## Formül nedir?

Temel formül, satış hunisini tersten okur:

1. **Gereken anlaşma sayısı** = Hedef gelir ÷ Ortalama anlaşma değeri
2. **Gereken fırsat sayısı** = Gereken anlaşma ÷ Kazanma oranı
3. **Gereken randevu sayısı** = Gereken fırsat ÷ Randevudan fırsata dönüşüm oranı
4. **Ulaşılması gereken geçerli kişi sayısı** = Gereken randevu ÷ Kişi başına randevu oranı
5. **Ham liste büyüklüğü (kişi)** = Geçerli kişi ÷ (1 − Veri kaybı oranı)
6. **Hedef hesap sayısı** = Ham kişi sayısı ÷ Hesap başına kişi sayısı

Tek satırda yazarsak:

**Ham kişi sayısı = Hedef gelir ÷ (Ortalama anlaşma değeri × Kazanma oranı × Randevu→fırsat oranı × Kişi başına randevu oranı × (1 − Veri kaybı oranı))**

Formüldeki her oran, ayrı bir ölçümün sonucudur. Bu yüzden hesabın kalitesi, girdi olarak kullandığınız oranların kalitesine bağlıdır.

## Adım adım örnek hesaplama

Varsayımsal bir B2B yazılım şirketi düşünelim. Aşağıdaki rakamlar yalnızca örnek amaçlıdır. Kendi hesabınızda kendi verinizi kullanmalısınız.

- Outbound'dan beklenen çeyreklik yeni gelir: **3.000.000 TL**
- Ortalama anlaşma değeri: **150.000 TL**
- Kazanma oranı (nitelikli fırsattan kazanılan anlaşmaya): **%25**
- Randevudan nitelikli fırsata dönüşüm: **%50**
- Kişi başına randevu oranı (ulaşılan geçerli kişi başına alınan randevu): **%1,5**
- Veri kaybı (bounce, yanlış kişi, ICP dışı kayıt): **%20**
- Hesap başına hedeflenen kişi: **3**

### 1. Kaç anlaşma gerekiyor?

3.000.000 TL ÷ 150.000 TL = **20 anlaşma**

### 2. Kaç fırsat gerekiyor?

20 ÷ 0,25 = **80 nitelikli fırsat**

Kazanma oranınızı nasıl ölçeceğinizden emin değilseniz, [satışta kazanma oranının (win rate) nasıl hesaplandığını](/blog/satista-kazanma-orani-win-rate-nasil-hesaplanir) anlatan rehberimize göz atabilirsiniz. Burada kritik nokta şudur: Bu oranı tüm kanalların ortalamasından değil, **yalnızca outbound kaynaklı fırsatlardan** hesaplayın. Outbound fırsatları çoğu zaman inbound fırsatlara göre farklı bir oranda kapanır.

### 3. Kaç randevu gerekiyor?

80 ÷ 0,50 = **160 randevu**

Her randevu nitelikli fırsata dönüşmez. Bazıları bütçesizdir, bazıları zamanlaması uymayan şirketlerdir, bazıları da yalnızca merak ettiği için görüşmeye gelmiştir. Bu yüzden randevu ile fırsat arasındaki kaybı ayrıca hesaba katmak gerekir.

### 4. Kaç geçerli kişiye ulaşılmalı?

160 ÷ 0,015 = **10.667 geçerli kişi**

Kişi başına randevu oranı, formülün en hassas girdisidir. Küçük bir değişiklik bile liste büyüklüğünü ciddi biçimde etkiler. Bu oranı doğru ölçmek için [outbound randevu oranının nasıl hesaplandığını](/blog/outbound-randevu-orani-nasil-hesaplanir) anlattığımız yazıdaki formülü kullanabilirsiniz.

### 5. Ham liste kaç kişi olmalı?

10.667 ÷ (1 − 0,20) = 10.667 ÷ 0,80 = **13.334 kişi**

Bu adım genellikle unutulur. Oysa topladığınız her listede geçersiz e-postalar, şirketten ayrılmış kişiler ve ICP'ye uymayan kayıtlar bulunur. Bu kayıplar baştan hesaba katılmazsa, hedeflediğiniz "ulaşılan kişi" sayısına asla varamazsınız.

### 6. Kaç hesap hedeflenmeli?

13.334 ÷ 3 = **yaklaşık 4.445 hesap**

Sonuç olarak bu şirketin çeyreklik hedefine ulaşmak için yaklaşık **13.300 kişilik**, **4.450 hesaplık** bir ham listeye ihtiyacı var.

## Oranlarım yoksa hangi değerleri kullanmalıyım?

Yeni başlayan ekiplerin en büyük sorunu, formüle koyacak geçmiş verilerinin olmamasıdır. Bu durumda üç yaklaşım işe yarar:

- **Pilot kampanya yapın.** Tam ölçekli listeyi kurmadan önce 300–500 kişilik, ICP'ye sıkı uyan bir test grubuyla 3–4 haftalık bir dizi çalıştırın. Çıkan yanıt ve randevu oranlarını ilk girdiniz olarak kullanın.
- **Muhafazakâr varsayımla başlayın.** Tahmin etmek zorundaysanız oranları iyimser değil, temkinli seçin. Listenin fazla çıkması, eksik çıkmasından daha kolay yönetilir. Fazla kişileri bir sonraki döneme bırakabilirsiniz, ama eksik pipeline'ı çeyrek ortasında telafi etmek zordur.
- **Her ay güncelleyin.** İlk hesap bir tahmindir. Gerçek veri geldikçe oranları yenileyin ve liste büyüklüğünü yeniden hesaplayın.

Oranların liste büyüklüğüne etkisini görmek için basit bir duyarlılık analizi yapın. Örneğimizde kişi başına randevu oranı %1,5 yerine %1 olsaydı, geçerli kişi sayısı 16.000'e, ham liste 20.000'e çıkardı. Oran %2'ye yükselseydi ham liste 10.000'e inerdi. Bu tablo, **mesaj kalitesini iyileştirmenin liste büyütmekten genellikle daha verimli** olduğunu açıkça gösterir.

## Kişi mi saymalıyım, hesap mı?

B2B satışta satın alma kararını nadiren tek bir kişi verir. Bu yüzden liste büyüklüğünü hem kişi hem hesap düzeyinde düşünmek gerekir.

**Hesap başına kişi sayısı** üç faktöre göre belirlenir:

- **Satın alma komitesinin büyüklüğü:** Kurumsal satışlarda karar sürecine birden fazla departman dahil olur. KOBİ satışında ise çoğu zaman kurucu veya genel müdür yeterlidir.
- **Anlaşma değeri:** Yüksek değerli anlaşmalarda hesap başına daha fazla kişiye ulaşmak mantıklıdır. Her hesabın potansiyel getirisi bu ek çabayı karşılar.
- **Pazar büyüklüğü:** Uygun hesap sayınız sınırlıysa, her hesapta daha derine inmek zorunda kalırsınız.

Hesap başına kişi sayısını artırmak, hedef hesap sayısını düşürür. Örneğimizde 3 yerine 5 kişi hedeflenseydi, 13.334 kişilik liste yaklaşık 2.667 hesaba karşılık gelirdi. Ancak dikkat: Aynı şirkette 5 kişiye aynı gün aynı mesajı göndermek, iç yazışmalarda "spam" algısı yaratabilir. Bu yüzden kişileri farklı rollere göre ayrı mesajlarla ve zamana yayarak hedefleyin.

Yüksek değerli, sınırlı sayıda hesapla çalışıyorsanız [hesap bazlı outbound'un adım adım nasıl yapıldığını](/blog/hesap-bazli-outbound-nasil-yapilir) anlattığımız rehber, liste mantığınızı hesap derinliği üzerine kurmanıza yardımcı olur.

## Pazarım bu listeye yetiyor mu?

Hesaplamanın en öğretici kısmı, çıkan sayıyı **toplam adreslenebilir pazarınızla (TAM)** karşılaştırdığınız andır.

Örneğimizde 4.445 hesaba ihtiyaç var. Peki ICP filtreleriniz (sektör, çalışan sayısı, bölge, teknoloji kullanımı) uygulandığında Türkiye'de yalnızca 3.000 uygun şirket çıkıyorsa ne olur?

Bu durumda beş seçeneğiniz vardır:

1. **Hesap başına kişi sayısını artırın.** 3.000 hesap × 4,5 kişi ile yaklaşık 13.500 kişiye ulaşabilirsiniz.
2. **ICP'yi kontrollü biçimde genişletin.** Bitişik sektörler, bir alt çalışan sayısı bandı veya yeni bir coğrafya ekleyin. Ancak her genişlemenin dönüşüm oranlarını düşürebileceğini hesaba katın.
3. **Dönüşüm oranlarını iyileştirin.** Daha iyi hedefleme, güçlü bir değer önerisi ve çok kanallı temas ile kişi başına randevu oranını yükseltin.
4. **Ortalama anlaşma değerini artırın.** Paketleme veya çapraz satışla daha az anlaşmayla aynı geliri hedefleyin.
5. **Hedefi kanallar arasında yeniden dağıtın.** Outbound'un tek başına karşılayamadığı kısmı inbound, iş ortaklığı veya etkinlik kanallarına aktarın.

Tersi durum da önemlidir. Pazarınız ihtiyacınızdan çok büyükse, tüm pazarı listeye eklemek yerine **en yüksek uyumlu dilimden** başlayın. En değerli hesapları ilk dalgada en iyi mesajlarla hedefleyin.

## Veri kaybı payını nasıl belirlerim?

Örnekte %20 kullandık, ancak bu oran veri kaynağınıza, sektöre ve listenin ne kadar güncel olduğuna göre değişir. Veri kaybını oluşturan başlıca kalemler şunlardır:

- **Geçersiz veya doğrulanamayan e-postalar:** Doğrulama aracından geçmeyen adresler listeden çıkarılır.
- **Rol değiştirmiş veya şirketten ayrılmış kişiler:** B2B verisi zamanla eskir. Birkaç ay önce çekilen bir liste bile ciddi oranda güncelliğini yitirmiş olabilir.
- **ICP dışı kayıtlar:** Filtreler mükemmel çalışmaz. Manuel veya yapay zeka destekli bir kontrol, uygun olmayan şirketleri eler.
- **Mevcut müşteriler ve açık fırsatlar:** CRM ile karşılaştırma yapıldığında listeden düşülmesi gereken kayıtlar.
- **Tekrar eden kayıtlar ve yakın dönemde temas edilmiş kişiler.**

Veri kaybını düşürmenin en etkili yolu, liste oluştururken doğrulama ve zenginleştirmeyi tek akışta yapmaktır. Kişi ve şirket verisini filtreleyip doğrulanmış e-postalarla dışa aktarmak için [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi bir prospecting platformu kullanılabilir. Ardından CRM ile tekilleştirme yapılır. Gönderim sonrası geri dönen e-postaları azaltmak için [B2B e-posta bounce oranının nasıl düşürüleceğini](/blog/eposta-bounce-orani-nasil-dusurulur) anlattığımız rehberdeki doğrulama adımlarını da listenize uygulayabilirsiniz.

## Gönderim kapasitem bu listeyi kaldırır mı?

Doğru hesaplanmış bir liste, onu işleyecek altyapı yoksa kâğıt üzerinde kalır. Kapasite hesabı için örneğimize dönelim:

- Ham listeden veri kaybı düşüldükten sonra ulaşılacak kişi: **10.667**
- E-posta dizisi uzunluğu: **4 adım**
- Toplam e-posta: 10.667 × 4 = **yaklaşık 42.700 e-posta**
- Bir çeyrekte yaklaşık **65 iş günü** var.
- Günlük ortalama gönderim: 42.700 ÷ 65 = **yaklaşık 657 e-posta**

Birçok ekip domain itibarını korumak için posta kutusu başına günlük gönderimi temkinli bir seviyede tutar. Diyelim ki posta kutusu başına günde 40 e-posta sınırı belirlediniz. Bu durumda 657 ÷ 40 = **yaklaşık 17 posta kutusuna** ihtiyacınız olur. Bu kutuları birden fazla ikincil domaine dağıtmanız ve her birini önceden ısıtmanız gerekir.

Gerçekte yanıt veren veya diziden çıkan kişiler sonraki adımları almaz. Bu yüzden toplam gönderim biraz daha düşük gerçekleşir. Yine de planlamayı tam hacim üzerinden yapmak güvenlidir.

Kapasite hesabı ekip tarafını da kapsamalıdır. Örnekte çeyrekte 160 randevu hedefleniyor, yani haftada yaklaşık 12 randevu. Bu randevuları kim yürütecek? Yanıtları kim sınıflandıracak? İnsan kapasitesi, gönderim kapasitesi kadar önemlidir.

## Zamanlamayı nasıl hesaba katmalıyım?

Formül, listenin aynı dönem içinde gelire dönüşeceğini varsayar. B2B satışta ise durum genellikle böyle değildir. Satış döngünüz 60–90 gün sürüyorsa, bu çeyrekte ulaştığınız kişiler büyük olasılıkla **bir sonraki çeyreğin** gelirini oluşturur.

Bu yüzden şu düzeltmeleri yapın:

- **Liste hacmini önden yükleyin.** Çeyreğin gelir hedefi için gereken listeyi, en az bir satış döngüsü kadar önce işlemeye başlayın.
- **Haftalık akışa bölün.** 13.334 kişilik listeyi tek seferde değil, haftalık partiler hâlinde (örneğimizde haftada yaklaşık 1.000 kişi) diziye alın. Böylece randevu akışı düzenli olur ve her partiden öğrendiklerinizi bir sonrakine yansıtabilirsiniz.
- **Pipeline kapsamasını kontrol edin.** Hesapladığınız fırsat sayısının hedefi gerçekten karşılayıp karşılamadığını görmek için [pipeline coverage oranının nasıl hesaplandığını](/blog/pipeline-coverage-orani-nasil-hesaplanir) anlattığımız yazıdaki yöntemle düzenli kontrol yapın.

## Segment bazında ayrı hesap yapmalı mıyım?

Evet. Tek bir ortalama hesap, farklı segmentlerin davranışını gizler. Örneğin:

- **Kurumsal segment:** Anlaşma değeri yüksek, kazanma oranı düşük, satış döngüsü uzun, hesap başına kişi sayısı fazla.
- **Orta ölçekli segment:** Dengeli oranlar, orta uzunlukta döngü.
- **KOBİ segmenti:** Anlaşma değeri düşük, randevu oranı görece yüksek, döngü kısa, hesap başına 1–2 kişi yeterli.

Her segment için formülü ayrı çalıştırın ve toplam hedefi segmentlere bölüştürün. Bazı segmentlerde çok büyük bir liste gerektiğini görebilirsiniz. Bu, o segmentin outbound için ekonomik olmadığının bir işareti olabilir. Bazı segmentlerde ise küçük bir listeyle hedefe ulaşılabildiğini fark edersiniz. Kaynakları bu segmentlere kaydırmak mantıklı olabilir.

## Hesabı Excel veya Google Sheets'te nasıl kurarım?

Basit bir tablo, her ay güncellenebilen canlı bir planlama aracına dönüşür. Önerilen yapı:

1. **B1:** Hedef gelir
2. **B2:** Ortalama anlaşma değeri
3. **B3:** Kazanma oranı
4. **B4:** Randevu→fırsat oranı
5. **B5:** Kişi başına randevu oranı
6. **B6:** Veri kaybı oranı
7. **B7:** Hesap başına kişi
8. **B8 (Anlaşma):** =B1/B2
9. **B9 (Fırsat):** =B8/B3
10. **B10 (Randevu):** =B9/B4
11. **B11 (Geçerli kişi):** =B10/B5
12. **B12 (Ham kişi):** =B11/(1-B6)
13. **B13 (Hesap):** =B12/B7

Buna kapasite satırları ekleyin: dizi adım sayısı, iş günü sayısı, posta kutusu başına günlük limit ve bunlardan türetilen gereken posta kutusu sayısı. Segment bazlı çalışıyorsanız her segmenti ayrı bir sütuna koyun. Böylece toplamları ve farkları tek bakışta görürsünüz.

## En sık yapılan hatalar

- **Genel kazanma oranını kullanmak:** Outbound fırsatların kendine özgü oranı yerine şirket ortalamasını kullanmak listeyi olduğundan küçük gösterir.
- **Yanıt oranını randevu oranı sanmak:** Olumsuz yanıtlar ve "şimdi değil" cevapları da yanıttır. Formülde yalnızca randevuya dönüşen kısım kullanılmalıdır.
- **Veri kaybını atlamak:** Ham liste ile ulaşılan kişi arasındaki farkı görmezden gelmek, hedeften sistematik olarak sapmanıza yol açar.
- **Zamanlamayı yok saymak:** Satış döngüsünü hesaba katmadan çeyreğin başında liste kurmak, o çeyreğin gelirini kurtarmaz.
- **Pazarı tüketmek:** Tüm uygun hesapları ilk dönemde zayıf mesajlarla hedeflemek, sonraki dönemlerde temiz liste bulmayı zorlaştırır. Temas ettiğiniz hesaplara yeniden yaklaşmadan önce makul bir bekleme süresi tanıyın.
- **Bir kez hesaplayıp bırakmak:** Oranlar değiştikçe liste ihtiyacı da değişir. Hesabı aylık olarak güncelleyin.

Liste kurulumu, doğrulama ve kampanya yürütmeyi tek bir ekip üzerinden yönetmek isteyen B2B yazılım şirketleri için kardeş şirketimiz [SAAS Corner'ın B2B SaaS odaklı outbound satış ve lead generation hizmeti](https://saascorner.co) de bu hesaplama mantığıyla çalışır.

## Sık sorulan sorular

### Outbound hedef liste büyüklüğünü hesaplamak için hangi veriler gerekir?

Hedef gelir, ortalama anlaşma değeri, kazanma oranı, randevudan fırsata dönüşüm oranı ve kişi başına randevu oranı temel girdilerdir. Bunlara veri kaybı oranı ve hesap başına hedeflenen kişi sayısı eklenir. Geçmiş veriniz yoksa küçük bir pilot kampanyayla bu oranları ölçebilirsiniz.

### Liste büyüklüğü pazarımdan büyük çıkarsa ne yapmalıyım?

Önce hesap başına ulaşılan kişi sayısını artırmayı ve dönüşüm oranlarını iyileştirmeyi değerlendirin. Bunlar yetmezse ICP'yi bitişik segmentlere kontrollü biçimde genişletin veya hedefin bir kısmını başka kanallara aktarın. Pazarı zayıf mesajlarla tüketmek uzun vadede en pahalı seçenektir.

### Hedef listeyi ne sıklıkla yeniden hesaplamalıyım?

En az ayda bir, gerçekleşen oranlarla güncelleme yapmak iyi bir pratiktir. Yeni bir segmente girdiğinizde, mesajınızı köklü biçimde değiştirdiğinizde veya gelir hedefi revize edildiğinde hesabı hemen yenileyin.

### Hesap başına kaç kişiye ulaşmalıyım?

Bu sayı satın alma komitesinin büyüklüğüne, anlaşma değerine ve pazarınızın genişliğine bağlıdır. KOBİ satışında 1–2 kişi çoğu zaman yeterlidir. Kurumsal satışta farklı rollerden birkaç kişiye ayrı mesajlarla ulaşmak daha etkili olur.

## Sonuç

Outbound hedef liste büyüklüğü bir tahmin değil, gelir hedefinden geriye doğru kurulan bir hesaptır. Anlaşma, fırsat, randevu ve kişi sayılarını sırasıyla çıkarın. Veri kaybını ve hesap başına kişi sayısını ekleyin. Sonra çıkan rakamı pazar büyüklüğünüz, gönderim kapasiteniz ve satış döngünüzle sınayın. Bu disiplin, hem çeyrek sonu sürprizlerini önler hem de en değerli hesaplarınızı doğru mesajla, doğru zamanda hedeflemenizi sağlar.

Hedef listenizi hesaplamak, doğrulanmış veriyle oluşturmak ve yapay zeka destekli outbound akışlarıyla işletmek istiyorsanız, Sales Corner ekibiyle [bir görüşme planlayarak](/iletisim) ihtiyacınıza uygun yapıyı birlikte kurabiliriz.
