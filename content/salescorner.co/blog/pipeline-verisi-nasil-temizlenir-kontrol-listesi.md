---
title: "Pipeline Verisi Nasıl Temizlenir? Kontrol Listesi"
description: "Eski fırsatlar, eksik alanlar ve çürük kayıtlarla dolu pipeline'ı haftalık bir rutinle nasıl temizleyeceğinizi, kontrol listesiyle anlatıyoruz."
date: "2026-12-29"
category: "Pipeline"
image: "https://images.pexels.com/photos/8555673/pexels-photo-8555673.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Pipeline Verisi Nasıl Temizlenir? Kontrol Listesi"
alt: "how-to-clean-pipeline-data-checklist"
---

Pipeline verisini temizlemek, CRM'deki açık fırsatları belirli kurallara göre tek tek denetlemek demektir: **kapanış tarihi geçmiş, uzun süredir hareketsiz, aşaması gerçeği yansıtmayan, tutarı tahmini olan veya mükerrer kaydedilmiş fırsatlar ayıklanır, düzeltilir ya da kapatılır.** İyi bir temizlik genellikle beş adımdan oluşur: anlık görüntü almak, kuralları belirlemek, sorunlu kayıtları filtrelemek, sahipleriyle doğrulamak ve tekrar kirlenmeyi önleyecek otomasyonları kurmak. Bu işlem çeyrek başında kapsamlı, haftalık olarak ise hafif bir kontrol şeklinde yapılmalıdır.

Temizlenmemiş bir pipeline yalnızca görüntü kirliliği yaratmaz. Tahmin rakamlarını şişirir, yöneticinin dikkatini yanlış fırsatlara yönlendirir, coverage oranını olduğundan sağlıklı gösterir ve satış ekibine "zaten yeterince fırsatımız var" yanılgısı verir. Bu yazıda, B2B satış ekiplerinin doğrudan uygulayabileceği bir kontrol listesi, örnek bir temizlik senaryosu ve temizliği kalıcı hale getirecek kuralları adım adım ele alıyoruz.

## Pipeline verisi neden bu kadar hızlı kirlenir?

Pipeline kirliliğinin nedeni çoğu zaman tembellik değildir, sistemin kendisidir. Satış temsilcisinin önceliği müşteriyle konuşmaktır. CRM'i güncellemek ikinci planda kalır. Bunun üzerine birkaç yapısal sorun eklenir:

- **Fırsat açmak kolay, kapatmak zor:** Bir toplantının ardından fırsat açmak birkaç saniye sürer. Kaybedildiğini kabul edip "Kayıp" olarak işaretlemek ise psikolojik olarak zordur. Temsilciler umut ettikleri fırsatları açık tutmaya meyillidir.
- **Aşama tanımları belirsizdir:** "Teklif aşaması" bir temsilci için teklifin gönderilmesi, diğeri için teklif hazırlanacağının konuşulması anlamına gelebilir.
- **Kapanış tarihi tahmin değil, dilek olarak girilir:** Çoğu kayıtta tarih "ay sonu" ya da "çeyrek sonu" olarak varsayılan bir değerle girilir ve sonra unutulur.
- **Birden fazla kaynaktan veri akar:** Web formları, outbound listeleri, etkinlik katılımcıları ve muhasebe entegrasyonları aynı şirketi farklı yazımlarla CRM'e taşır.
- **Temsilci değişimleri kayıt bırakır:** Ayrılan bir çalışanın fırsatları sahipsiz kalır ya da toplu olarak birine atanır ve kimse gerçekten takip etmez.

Bu nedenlerin her biri, aşağıdaki kontrol listesinde ayrı bir maddeye karşılık geliyor.

## Temizliğe başlamadan önce ne hazırlanmalı?

Doğrudan kayıtları silmeye ya da kapatmaya başlamak en sık yapılan hatadır. Önce şu üç hazırlığı tamamlayın.

### 1. Anlık görüntü alın

Temizlik öncesi tüm açık fırsatları bir tabloya aktarın. Fırsat adı, şirket, sahibi, aşama, tutar, olasılık, kapanış tarihi, son aktivite tarihi ve oluşturulma tarihi sütunları yeterlidir. Bu dosya hem geri dönüş noktası olur hem de temizlik sonrası "önce ve sonra" karşılaştırmasını yapmanızı sağlar. Toplam pipeline tutarı, fırsat sayısı ve ağırlıklı değer gibi üç temel rakamı not edin.

### 2. Kuralları yazılı hale getirin

"Hareketsiz fırsat" kaç gün aktivitesiz kalmış fırsattır? 30 gün mü, 45 gün mü? Satış döngünüz ortalama 60 gün sürüyorsa 30 gün makul bir eşiktir. Döngünüz 6 ay sürüyorsa bu eşik 45-60 güne çıkabilir. Bu tür eşikleri temizlikten önce belirleyin, aksi halde her kayıt için ayrı tartışma yaşanır.

### 3. Aşama tanımlarını netleştirin

Aşamalar giriş ve çıkış kriterleriyle tanımlanmamışsa temizlik kalıcı olmaz. Bu konuda [satış pipeline aşamalarının nasıl tanımlanacağını anlatan rehberimiz](/blog/satis-pipeline-asamalari-nasil-tanimlanir) iyi bir başlangıç noktasıdır. Her aşama için "bu aşamaya geçmek için ne olmuş olmalı?" sorusunun tek cümlelik bir cevabı olmalı.

## Pipeline temizliği kontrol listesi

Aşağıdaki maddeleri sırayla uygulayın. Sıralama bilinçlidir: en çok kayıt etkileyen ve en kolay tespit edilen sorunlar başta yer alıyor.

### 1. Kapanış tarihi geçmiş fırsatları ayıklayın

CRM'de "kapanış tarihi bugünden önce olan ve hâlâ açık durumdaki fırsatlar" filtresini oluşturun. Bu liste genellikle en büyük kirlilik kaynağıdır.

Her kayıt için üç seçenek vardır:

- **Gerçekten devam ediyor:** Yeni ve gerekçeli bir kapanış tarihi girilir. Gerekçe bir not olarak eklenir (ör. "Bütçe onayı Mart ayındaki yönetim kurulunda").
- **Kazanıldı ama işlenmedi:** Fatura kesilmiş ya da sözleşme imzalanmış ama CRM'de güncellenmemiş. "Kazanıldı" olarak kapatılır.
- **Kaybedildi ya da askıya alındı:** "Kayıp" olarak kapatılır ve kayıp nedeni girilir.

Bir fırsatın tarihi üçüncü kez erteleniyorsa bu ciddi bir uyarı işaretidir. Tarihlerin neden sürekli ileri itildiğini anlamak için [pipeline'da kapanış tarihinin neden sürekli kaydığını](/blog/pipeline-kapanis-tarihi-neden-kayar) inceleyen yazımıza göz atabilirsiniz.

### 2. Hareketsiz fırsatları tespit edin

Kapanış tarihi ileride olsa bile son aktivitesi belirlediğiniz eşiği aşmış fırsatları listeleyin. Burada "aktivite" ile kastedilen, müşteriyle gerçek bir temastır: toplantı, yanıt alınan e-posta veya telefon görüşmesi. Otomatik gönderilen ve yanıtsız kalan bir dizi e-postası aktivite sayılmamalıdır.

Hareketsiz fırsatlar için temsilciye tek bir soru sorun: **"Bu fırsatta önümüzdeki 14 gün içinde atılacak somut bir adım var mı?"** Cevap hayırsa fırsat ya bir önceki aşamaya düşürülür ya da kapatılır. Takılı kalan fırsatları sistematik olarak bulmak için [pipeline'da takılan fırsatların nasıl tespit edileceğini](/blog/pipelinede-takilan-firsatlar-tespit) ayrıntılı anlattığımız yazıdaki yöntemleri kullanabilirsiniz.

### 3. Aşama ile gerçek durumu karşılaştırın

Her aşamanın çıkış kriterini kayıtlarla karşılaştırın. Bazı tipik uyumsuzluklar:

- "Teklif gönderildi" aşamasında olup ekinde ya da notlarında teklif bulunmayan fırsatlar
- "Karar vericiyle görüşüldü" aşamasında olup kişi kayıtlarında karar verici rolü tanımlanmamış fırsatlar
- "Müzakere" aşamasında olup son 30 günde fiyat konuşması geçmeyen fırsatlar

Bu kontrol manuel yapıldığında zaman alır. Pratik bir yöntem, her aşama için bir zorunlu alan belirlemektir. Örneğin "Teklif" aşamasına geçişte teklif tutarı ve teklif tarihi alanları zorunlu olur. Bu alanları boş olan fırsatlar otomatik olarak listelenir.

### 4. Tutar ve olasılık alanlarını doğrulayın

Pipeline tutarındaki şişkinliğin önemli bir kısmı yuvarlak ve tahmini rakamlardan gelir. Şunlara bakın:

- **Varsayılan tutarlar:** Çok sayıda fırsatta aynı rakam (ör. 100.000 TL) görüyorsanız bu muhtemelen varsayılan değerdir ve gerçeği yansıtmaz.
- **Teklifle uyuşmayan tutarlar:** Teklif 180.000 TL iken fırsat tutarı 250.000 TL olarak duruyorsa güncellenmelidir.
- **Elle değiştirilmiş olasılıklar:** Olasılık aşamaya bağlı otomatik bir değer olmalıdır. Temsilcinin "içimden %90 geliyor" diyerek elle girdiği oranlar tahmini bozar.

Tutar ve olasılık temizlendikten sonra ağırlıklı değeri yeniden hesaplayın. Hesaplamanın mantığını [ağırlıklı pipeline değerinin Excel örneğiyle nasıl hesaplandığını](/blog/agirlikli-pipeline-degeri-nasil-hesaplanir) anlattığımız yazıda bulabilirsiniz.

### 5. Mükerrer kayıtları birleştirin

Aynı şirket için iki ayrı fırsat, aynı kişi için üç ayrı kayıt görmek nadir değildir. Mükerrer kayıtlar hem pipeline'ı şişirir hem de iki temsilcinin aynı müşteriyi aramasına yol açar.

Mükerrerleri bulmak için şu eşleştirme kriterlerini kullanın:

- Şirket web sitesi alan adı (en güvenilir eşleştirme kriteri)
- Vergi numarası (muhasebe entegrasyonu varsa)
- Kişi e-posta adresi
- Şirket adının normalleştirilmiş hali ("A.Ş.", "Ltd. Şti.", "San. ve Tic." gibi ekler çıkarılmış, Türkçe karakterler standartlaştırılmış)

Birleştirme yaparken hangi kaydın "ana kayıt" olacağına karar verin. Genellikle en çok aktivite geçmişi olan kayıt korunur, diğerinin notları ve aktiviteleri ona aktarılır.

### 6. Eksik zorunlu alanları tamamlayın

Her fırsatta bulunması gereken minimum alanları belirleyin. B2B satış için tipik bir minimum set şöyledir:

1. Fırsat sahibi
2. Şirket (bağlı hesap kaydı)
3. En az bir bağlı kişi
4. Aşama
5. Tutar
6. Kapanış tarihi
7. Lead kaynağı
8. Sonraki adım ve tarihi

Bu sekiz alandan herhangi biri boş olan fırsatları raporlayın. Özellikle "lead kaynağı" alanı genellikle ihmal edilir, ancak hangi kanalın gerçekten gelir ürettiğini anlamak için kritik öneme sahiptir.

### 7. Kişi ve şirket verisini güncelleyin

Fırsatın kendisi temiz olsa bile bağlı kişi kayıtları eskimiş olabilir. B2B iletişim verisi zamanla doğal olarak bozulur: insanlar şirket değiştirir, unvanları değişir, e-posta adresleri kapanır. Altı ay önce açılmış bir fırsattaki ana temas kişisi artık o şirkette çalışmıyor olabilir.

Bu adımda şunları kontrol edin:

- Geri dönen (bounce) e-posta adresleri
- Unvanı ve rolü boş olan kişiler
- Fırsatta yalnızca tek bir kişinin bağlı olması (B2B kararlarında genellikle birden fazla paydaş vardır)
- Şirket bilgilerinde eksik sektör, çalışan sayısı veya lokasyon

Eksik ve eskimiş alanları tamamlamak için veri zenginleştirme araçlarından yararlanabilirsiniz. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi bir platformla kişi unvanlarını, şirket büyüklüğünü ve güncel iletişim bilgilerini toplu olarak doğrulamak, bu adımı saatlerden dakikalara indirebilir. Zenginleştirme sırasında KVKK açısından hangi verilerin hangi amaçla işlendiğini kayıt altına almayı da unutmayın.

### 8. Sahiplik atamalarını düzeltin

Şirketten ayrılmış ya da rolü değişmiş kişilere atanmış fırsatları listeleyin. Bu fırsatlar ya aktif bir temsilciye devredilmeli ya da kapatılmalıdır. Toplu atama yapmak yerine her fırsatı yeni sahibine kısa bir notla devredin: müşteriyle son konuşulan konu, bekleyen adım ve karar verici bilgisi. Aksi halde devredilen fırsat yeni sahibinin listesinde de hareketsiz kalır.

### 9. Kayıp nedenlerini standartlaştırın

Temizlik sırasında çok sayıda fırsat "Kayıp" olarak kapanacak. Bu kayıtlara serbest metin yerine önceden tanımlı bir listeden kayıp nedeni seçilmesini zorunlu kılın: fiyat, rakip tercih edildi, bütçe yok, zamanlama, karar verici değişti, ihtiyaç yok, yanıt alınamadı gibi. Standart kayıp nedenleri, temizliği bir analiz fırsatına dönüştürür. Kapatılan fırsatlardan anlamlı dersler çıkarmak için [kayıp fırsat analizinin adım adım nasıl yapılacağını](/blog/kayip-firsat-analizi-nasil-yapilir) anlatan rehberimize başvurabilirsiniz.

## Örnek bir temizlik nasıl görünür?

Rakamları somutlaştırmak için varsayımsal bir senaryo düşünelim. Sekiz kişilik bir satış ekibinin CRM'inde temizlik öncesi şu tablo var:

- Açık fırsat sayısı: **420**
- Toplam pipeline tutarı: **18.600.000 TL**
- Çeyreklik satış hedefi: **4.000.000 TL**
- Görünen coverage oranı: yaklaşık **4,6 kat**

Kâğıt üzerinde ekip rahat görünüyor. Kontrol listesi uygulandığında şu tablo ortaya çıkıyor:

1. Kapanış tarihi geçmiş 112 fırsatın 61'i kayıp olarak kapatılıyor, 9'u kazanıldı olarak işleniyor, 42'sinin tarihi gerekçeli olarak güncelleniyor.
2. 45 günden uzun süredir hareketsiz 74 fırsatın 38'i kapatılıyor, 20'si bir önceki aşamaya düşürülüyor.
3. Mükerrer kontrolünde 23 fırsatın aynı şirketlere ait çift kayıt olduğu görülüyor ve birleştiriliyor.
4. Tutar kontrolünde 55 fırsatta varsayılan veya şişirilmiş tutarlar teklif rakamlarıyla güncelleniyor.

Temizlik sonrası:

- Açık fırsat sayısı: **289**
- Toplam pipeline tutarı: **10.900.000 TL**
- Coverage oranı: yaklaşık **2,7 kat**

Ekip artık "rahat" değil, ama gerçeği görüyor. 2,7 katlık coverage, ekibin kazanma oranına bağlı olarak yetersiz kalabilir ve bu da yeni fırsat üretimine odaklanılması gerektiği anlamına gelir. Temizlik öncesinde bu ihtiyaç görünmüyordu. Yeni pipeline üretimi için iç kapasite yetersizse, B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti sunan SAAS Corner](https://saascorner.co) gibi dış destek seçenekleri de değerlendirilebilir.

Bu örnekteki en önemli çıkarım şu: **temizlik pipeline'ı küçültür ama güvenilir kılar.** Temizlenmiş rakamlarla yapılan [pipeline'dan gerçekçi satış tahmini](/blog/satis-tahmini-nasil-yapilir), şişirilmiş rakamlarla yapılandan çok daha isabetli olur.

## Pipeline temizliği ne kadar sürer?

Süre, fırsat sayısına ve CRM'in mevcut durumuna bağlıdır. Genel bir çerçeve vermek gerekirse:

- **Hazırlık (anlık görüntü, kurallar, filtreler):** 2-4 saat, genellikle satış operasyonları veya satış yöneticisi tarafından
- **Otomatik tespit (filtreler ve raporlar):** CRM'iniz destekliyorsa birkaç saat
- **Temsilci doğrulaması:** Fırsat başına ortalama 2-3 dakika. 50 fırsatı olan bir temsilci için yaklaşık 2 saat
- **Mükerrer birleştirme ve veri zenginleştirme:** Kayıt sayısına göre yarım gün ile iki gün arası

Pratik öneri: Temsilci doğrulamasını tek bir "temizlik günü" yerine 60-90 dakikalık odaklı bir oturum olarak planlayın. Herkes aynı anda kendi listesini gözden geçirir, yönetici sorulara anında yanıt verir. Bu yöntem, işi bir haftaya yayıp unutulmaya bırakmaktan çok daha etkilidir.

## Pipeline temizliği hangi sıklıkla yapılmalı?

Tek seferlik büyük temizlik yeterli değildir. Üç katmanlı bir ritim öneriyoruz:

- **Haftalık hafif kontrol (15 dakika):** Her temsilci kendi listesinde kapanış tarihi geçmiş ve sonraki adımı boş olan fırsatları günceller. Bu kontrolü haftalık pipeline toplantısının ilk maddesi yapmak alışkanlık kazandırır. Toplantı düzenini kurmak için [pipeline toplantısının nasıl yönetileceğini gündem örneğiyle anlattığımız yazıya](/blog/pipeline-toplantisi-nasil-yonetilir-gundem-ornegi) bakabilirsiniz.
- **Aylık orta kontrol (1-2 saat):** Hareketsiz fırsatlar, mükerrer kayıtlar ve eksik zorunlu alanlar raporlanır.
- **Çeyreklik kapsamlı temizlik (yarım gün):** Bu yazıdaki kontrol listesinin tamamı uygulanır, aşama tanımları ve eşikler gözden geçirilir.

## Yapay zeka ve otomasyon pipeline temizliğini nasıl kolaylaştırır?

Kontrol listesindeki maddelerin büyük kısmı kurala dayalıdır ve bu yüzden otomasyona uygundur. Manuel yapılan her tekrarlı kontrol, bir iş akışına dönüştürülebilir.

### Otomatik uyarılar

- Kapanış tarihi geçen fırsat için sahibine ertesi sabah bildirim
- 30 gün aktivitesiz kalan fırsat için sahibine ve yöneticisine özet e-posta
- Aşama değişikliğinde zorunlu alan boşsa geçişin engellenmesi

### Yapay zeka destekli kontroller

Yapay zeka, kurala dökülmesi zor kontrollerde fark yaratır:

- **Görüşme notlarını okuyup aşama tutarlılığını değerlendirmek:** Notlarda "bütçe gelecek yıla kaldı" yazan bir fırsatın hâlâ "Müzakere" aşamasında durduğunu işaretlemek.
- **E-posta yazışmalarından sonraki adımı çıkarmak:** Müşterinin "önümüzdeki hafta tekrar konuşalım" yazdığı bir e-postadan otomatik görev oluşturmak.
- **Mükerrer tespitini akıllandırmak:** "Örnek Lojistik A.Ş." ile "Ornek Lojistik" kayıtlarının aynı şirket olduğunu anlamak.
- **Risk skoru üretmek:** Aktivite sıklığı, paydaş sayısı ve aşamada geçen süre gibi sinyallerle her fırsatın sağlığını puanlamak. Bu konuyu [yapay zekayla fırsat skoru kurulumu](/blog/yapay-zekayla-firsat-skoru-deal-scoring) yazımızda ayrıntılı ele alıyoruz.

Otomasyonun amacı temsilcinin yargısını devre dışı bırakmak değil, onun dikkatini gerçekten müdahale gerektiren kayıtlara yönlendirmektir. 289 fırsatın hepsini gözden geçirmek yerine, sistemin işaretlediği 30 fırsata odaklanmak çok daha sürdürülebilirdir.

## Temizliği kalıcı hale getirmek için hangi kurallar konmalı?

Temizlikten iki ay sonra pipeline yeniden eski haline dönüyorsa sorun disiplinde değil, süreçtedir. Kalıcılık için şu kuralları öneriyoruz:

1. **"Sonraki adım" alanı zorunlu olsun.** Sonraki adımı ve tarihi olmayan bir fırsat, aslında fırsat değil umuttur.
2. **Aşama geçişleri kanıta bağlansın.** Her aşamanın en az bir zorunlu alanı veya ek belgesi olsun.
3. **Olasılık elle değiştirilemesin.** Aşamaya bağlı sabit oranlar kullanılsın, istisnalar yönetici onayıyla girilsin.
4. **Kayıp nedenleri listeden seçilsin.** Serbest metin analiz edilemez.
5. **Fırsat yaşı görünür olsun.** Her fırsatın aşamada kaç gündür beklediği listede bir sütun olarak gösterilsin.
6. **Temizlik, performans görüşmelerine dahil edilsin.** Burada amaç cezalandırmak değil, veri kalitesinin satış işinin bir parçası olduğunu netleştirmektir. Yöneticinin bu konuyu koçluk görüşmelerinde nasıl ele alabileceğine dair fikirleri satış koçluğu odaklı içeriklerimizde bulabilirsiniz.
7. **Veri girişini kolaylaştırın.** Temsilciden ne kadar az manuel giriş beklerseniz veri o kadar temiz kalır. E-posta ve takvim entegrasyonları, aktivitelerin otomatik kaydedilmesini sağlar.

## Sık sorulan sorular

### Pipeline temizliğinde fırsatları silmek mi, kapatmak mı daha doğru?

Fırsatları silmek yerine "Kayıp" olarak kapatmak hemen her zaman daha doğrudur. Silinen kayıtlar kazanma oranı, kayıp nedeni ve satış döngüsü analizlerinden tamamen çıkar ve bu analizleri çarpıtır. Yalnızca test kayıtları veya kesin mükerrerler silinmeli, ya da tercihen birleştirilmelidir.

### Bir fırsat kaç gün hareketsiz kalırsa kapatılmalı?

Tek bir doğru sayı yoktur. Eşik, ortalama satış döngünüzün yaklaşık yarısı olarak belirlenebilir. 60 günlük döngüde 30 gün, 6 aylık döngüde 45-60 gün makul bir başlangıçtır. Eşiği aşan fırsat otomatik kapatılmamalı, sahibine somut bir sonraki adım olup olmadığı sorulmalıdır.

### Temizlik sonrası pipeline çok küçülürse ne yapmalıyım?

Küçülme kötü haber değildir, gerçeğin görünür hale gelmesidir. Temizlenmiş tutarla coverage oranınızı yeniden hesaplayın ve hedefe ulaşmak için ne kadar yeni fırsat üretmeniz gerektiğini belirleyin. Ardından outbound kampanyalar, referans programları ve inbound kanallar arasında yeni pipeline üretim planı yapın.

### Pipeline temizliğinden kim sorumlu olmalı?

Her fırsatın doğruluğundan o fırsatın sahibi olan temsilci sorumludur. Kuralların belirlenmesi, raporların hazırlanması ve sürecin takibi ise satış yöneticisinin veya satış operasyonları ekibinin sorumluluğundadır. Bu iki rol net ayrılmadığında temizlik ya hiç yapılmaz ya da yüzeysel kalır.

## Sonuç

Pipeline verisini temizlemek, satış ekibinin kendine dürüst olma pratiğidir. Kapanış tarihi geçmiş, hareketsiz, yanlış aşamada duran veya mükerrer kaydedilmiş fırsatları ayıklamak pipeline'ı kâğıt üzerinde küçültür. Buna karşılık tahminleri güvenilir kılar, yöneticinin dikkatini doğru fırsatlara yönlendirir ve yeni fırsat üretim ihtiyacını zamanında görünür hale getirir. Bu yazıdaki kontrol listesini çeyreklik kapsamlı temizlikte eksiksiz uygulayın, haftalık ve aylık hafif kontrollerle destekleyin, tekrarlayan kontrolleri de otomasyona devredin.

Pipeline temizliğini manuel bir angarya olmaktan çıkarıp yapay zeka destekli otomatik iş akışlarına dönüştürmek istiyorsanız, [Sales Corner otomasyonlarını](/) inceleyebilir ya da ekibinizin ihtiyaçlarını konuşmak için bizimle [görüşme planlayabilirsiniz](/iletisim).
