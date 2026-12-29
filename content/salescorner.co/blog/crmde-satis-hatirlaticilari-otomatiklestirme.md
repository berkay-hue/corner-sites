---
title: "CRM'de Satış Hatırlatıcıları Nasıl Otomatikleştirilir?"
description: "Satış takip görevlerinin kaçmaması için CRM'de hatırlatıcı ve görev otomasyonunu nasıl kuracağınızı; tetikleyiciler, kurallar ve örneklerle anlatıyoruz."
date: "2026-12-30"
category: "Satış Otomasyonu"
image: "https://images.pexels.com/photos/7709146/pexels-photo-7709146.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "CRM'de Satış Hatırlatıcıları Nasıl Otomatikleştirilir?"
alt: "automate-sales-reminders-crm"
---

**CRM'de satış hatırlatıcılarını otomatikleştirmek için önce hangi durumda hatırlatma gerektiğini kural olarak tanımlarsınız, ardından bu kuralları CRM'in iş akışı (workflow) motoruna ya da bir entegrasyon aracına tetikleyici, koşul ve eylem olarak girersiniz.** Örneğin "teklif aşamasındaki bir fırsatta 3 iş günü boyunca aktivite yoksa, fırsat sahibine görev oluştur ve Slack'ten bildir" gibi bir kural, temsilcinin hafızasına bırakılmış takibi sisteme devreder. Sağlıklı bir kurulumun özü üç parçadır: temiz pipeline verisi, net tanımlanmış aşamalar ve az sayıda ama yüksek değerli hatırlatma kuralı.

B2B satışta kaybedilen fırsatların önemli bir kısmı müşterinin "hayır" demesinden değil, takibin unutulmasından kaynaklanır. Toplantıdan sonra gönderilmeyen özet e-postası, teklif sonrası aranmayan karar verici, yenileme tarihi geçtikten sonra fark edilen sözleşme bunlara örnektir. Bu yazıda hangi hatırlatıcıların otomatikleştirilmesi gerektiğini, adım adım nasıl kurulacağını, örnek kural setlerini ve ekibi bildirim yağmuruna boğmadan sistemi nasıl ayakta tutacağınızı anlatıyoruz.

## Satış hatırlatıcısı otomasyonu tam olarak ne demek?

Manuel hatırlatıcıda temsilci bir görüşmeden sonra takvimine "Ahmet Bey'i perşembe ara" notu düşer. Bu yöntem temsilcinin disiplinine bağlıdır. Yoğun bir haftada, izin döneminde ya da temsilci değiştiğinde zincir kopar.

Otomatik hatırlatıcıda ise hatırlatma bir **kurala** bağlanır. Kural üç bileşenden oluşur:

- **Tetikleyici (trigger):** Kuralı başlatan olay. Fırsatın aşama değiştirmesi, bir alanın güncellenmesi, belirli bir tarihin yaklaşması ya da belirli süre boyunca hiçbir şey olmaması.
- **Koşul (condition):** Kuralın hangi kayıtlarda çalışacağını sınırlayan filtre. Örneğin "fırsat tutarı 50.000 TL üzerindeyse" veya "müşteri segmenti Kurumsal ise".
- **Eylem (action):** Sistemin yaptığı iş. Görev oluşturmak, e-posta veya anlık bildirim göndermek, yöneticiye eskalasyon yapmak, bir alanı güncellemek.

Bu ayrım önemlidir, çünkü çoğu ekip "hatırlatıcı" denince yalnızca görev oluşturmayı düşünür. Oysa iyi kurgulanmış bir sistem, hatırlatmanın kime, hangi kanaldan ve ne kadar süre sonra eskale edileceğini de belirler.

## Hangi hatırlatıcılar otomatikleştirilmeli?

Her şeyi otomatikleştirmeye çalışmak, aşağıda değineceğimiz "hatırlatıcı yorgunluğuna" yol açar. Başlangıç için gelir üzerinde doğrudan etkisi olan, tekrarlayan ve unutulması kolay durumlara odaklanın. B2B ekiplerde en çok değer üreten hatırlatıcı türleri şunlardır:

### Gelen lead'e ilk yanıt hatırlatıcısı

Web formu, demo talebi veya etkinlik listesinden gelen bir lead'e ne kadar hızlı dönülürse görüşmeye dönüşme ihtimali o kadar artar. Örnek kural: "Yeni lead atandıktan 30 dakika sonra 'İlk temas' aktivitesi yoksa temsilciye bildirim gönder, 2 saat sonra hâlâ yoksa satış müdürüne eskale et." Bu konuda ilk adımı tamamen otomatik hale getirmek isterseniz [web formu lead'lerine otomatik yanıt kurulumu](/blog/web-formu-lead-otomatik-yanit-kurulumu) rehberimiz tamamlayıcı olacaktır.

### Toplantı sonrası takip hatırlatıcısı

Keşif görüşmesi veya demo tamamlandığında temsilcinin aynı gün özet e-postası göndermesi ve bir sonraki adımı netleştirmesi gerekir. Örnek kural: "Takvimdeki toplantı bittikten 2 saat sonra fırsatta 'Sonraki adım' alanı boşsa görev oluştur."

### Teklif sonrası sessizlik hatırlatıcısı

Teklif gönderilen fırsatlar pipeline'ın en kırılgan noktasıdır. Örnek kural: "Fırsat 'Teklif gönderildi' aşamasına geçtikten 3 iş günü sonra müşteriden yanıt kaydı yoksa takip araması görevi oluştur. 7 iş günü sonra hâlâ hareket yoksa fırsatı 'risk altında' olarak etiketle."

### Hareketsiz fırsat (stale deal) hatırlatıcısı

Belirli bir süre boyunca hiçbir aktivite görmeyen fırsatlar hem tahminleri bozar hem de gizli kayıpları büyütür. Eşik, satış döngünüzün uzunluğuna göre belirlenmelidir. Ortalama 30 günde kapanan bir işte 10 günlük hareketsizlik alarm sebebidir. 6 aylık kurumsal bir satışta bu eşik 21 gün olabilir.

### Sonraki adım tarihi yaklaşan veya geçen kayıtlar

Temsilcinin kendi girdiği "Sonraki adım tarihi" alanı en değerli verilerden biridir. Örnek kural: "Sonraki adım tarihi bugünse sabah 09.00'da günlük özet e-postasına ekle. Tarih geçmiş ve güncellenmemişse temsilciye ayrı bildirim gönder."

### Sözleşme yenileme ve upsell hatırlatıcıları

Abonelik veya yıllık sözleşme ile çalışan şirketlerde yenileme tarihinden 90, 60 ve 30 gün önce kademeli hatırlatıcılar kurmak, son dakika pazarlıklarının önüne geçer. 90. günde müşteri başarı ekibine sağlık kontrolü görevi, 60. günde satış temsilcisine yenileme görüşmesi, 30. günde yöneticiye durum raporu gibi bir zincir kurulabilir.

### Kapanış tarihi geçmiş fırsatlar

Beklenen kapanış tarihi geçmiş ama hâlâ açık olan fırsatlar, pipeline'ın şişmesinin en yaygın nedenidir. Haftalık bir kuralla bu kayıtları sahiplerine listeleyip "tarihi güncelle ya da fırsatı kapat" görevi atamak tahmin doğruluğunu ciddi ölçüde iyileştirir.

## Kurulumdan önce neleri hazırlamalısınız?

Otomasyon, kötü veriyi hızlandırır ama düzeltmez. Hatırlatıcı kuralları CRM'deki alanlara ve aşamalara dayandığı için önce zemini sağlamlaştırmak gerekir.

**1. Pipeline aşamalarını netleştirin.** "Teklif gönderildi" aşamasının ne anlama geldiği herkes için aynı değilse, bu aşamaya bağlı hatırlatıcı da tutarsız çalışır. Her aşamaya giriş ve çıkış kriterleri tanımlayın. Bu konuda [satış pipeline aşamalarının nasıl tanımlanacağını](/blog/satis-pipeline-asamalari-nasil-tanimlanir) örneklerle anlattığımız yazı iyi bir başlangıç noktasıdır.

**2. Zorunlu alanları belirleyin.** Hatırlatıcıların çoğu şu alanlara ihtiyaç duyar: fırsat sahibi, aşama, aşamaya giriş tarihi, son aktivite tarihi, sonraki adım ve sonraki adım tarihi, beklenen kapanış tarihi, tutar ve segment. Bu alanlardan biri boşsa kural ya hiç çalışmaz ya da yanlış kişiye gider.

**3. Mevcut veriyi temizleyin.** Sahibi olmayan fırsatlar, iki yıl önce kapanması gereken açık kayıtlar ve mükerrer şirketler, otomasyon devreye girdiği anda yüzlerce gereksiz bildirim üretir. İlk kuralı açmadan önce [pipeline verisini temizlemek için hazırladığımız kontrol listesinden](/blog/pipeline-verisi-nasil-temizlenir-kontrol-listesi) geçmenizi öneririz.

**4. Aktivite kaydını otomatikleştirin.** "Son aktivite tarihi" alanı ancak e-postalar, aramalar ve toplantılar CRM'e düzenli kaydediliyorsa anlamlıdır. E-posta ve takvim senkronizasyonunu açmadan hareketsizlik kuralı kurarsanız, aslında müşteriyle yazışan temsilci de "hareketsiz" görünür ve sisteme olan güven hızla kaybolur.

## CRM'de satış hatırlatıcıları adım adım nasıl kurulur?

Aşağıdaki adımlar HubSpot, Pipedrive, Zoho CRM, Salesforce ve benzeri çoğu CRM'de mantık olarak aynıdır. Menü isimleri farklı olsa da yapı değişmez.

1. **Senaryoyu yazıya dökün.** Kurala dönüştürmeden önce düz cümleyle yazın: "Teklif gönderildikten 3 iş günü sonra müşteriden yanıt gelmemişse, fırsat sahibine 'Teklif takibi' araması görevi oluşturulsun." Bu cümle tetikleyiciyi, koşulu ve eylemi zaten içerir.

2. **Tetikleyici türünü seçin.** Üç ana tür vardır:
   - **Olay bazlı:** Aşama değişikliği, yeni kayıt oluşturulması, alan güncellenmesi.
   - **Zaman bazlı:** Bir tarih alanından önce veya sonra belirli bir süre (örneğin yenileme tarihinden 60 gün önce).
   - **Hareketsizlik bazlı:** Belirli süre boyunca beklenen bir olayın gerçekleşmemesi. Bazı CRM'ler bunu doğrudan desteklemez. Bu durumda günlük çalışan zamanlanmış bir iş akışı, "son aktivite tarihi X günden eski" filtresiyle kayıtları tarar.

3. **Koşulları daraltın.** Kuralı tüm pipeline'a uygulamak yerine segment, tutar veya ürün grubuyla sınırlayın. Örneğin 10.000 TL altındaki fırsatlar için 3 iş günü yerine 5 iş günü bekleyebilir, eskalasyonu kaldırabilirsiniz.

4. **Eylemi ve kanalı belirleyin.** Görev mi oluşacak, e-posta mı gidecek, Slack veya Microsoft Teams bildirimi mi tetiklenecek? Genel kural şudur: **Acil olmayanlar görev ve günlük özet, acil olanlar anlık bildirim.**

5. **Görev içeriğini zenginleştirin.** "Takip et" yazan bir görev işe yaramaz. Görev başlığında müşteri adı ve fırsat tutarı, açıklamasında teklifin gönderilme tarihi, son görüşme notu ve önerilen bir sonraki adım bulunsun. Temsilci görevi açtığında başka bir ekrana gitmeden harekete geçebilmelidir.

6. **Eskalasyon kademesi ekleyin.** İlk hatırlatma temsilciye gider. Belirli süre içinde görev tamamlanmazsa ikinci kademe yöneticiye gider. Örneğin teklif takip görevi 2 iş günü içinde kapanmazsa satış müdürünün haftalık "riskli fırsatlar" listesine düşsün.

7. **Küçük bir grupla test edin.** Kuralı önce bir veya iki temsilcinin kayıtlarında, ya da yalnızca bir segmentte bir hafta çalıştırın. Kaç bildirim üretildiğini, kaçının gerçekten işe yaradığını ve yanlış tetiklenen olup olmadığını kontrol edin.

8. **Yayına alın ve belgeleyin.** Her kuralın adını, amacını, sahibini ve son güncellenme tarihini ortak bir dokümanda tutun. Altı ay sonra "bu bildirim neden geliyor?" sorusunun cevabı burada olmalı.

## Örnek bir hatırlatıcı kural seti

Orta ölçekli, ortalama satış döngüsü 45 gün olan bir B2B yazılım şirketi için başlangıç kural seti şöyle görünebilir:

- **Kural 1 – Yeni lead SLA:** Lead atandıktan 30 dakika sonra aktivite yoksa temsilciye Slack bildirimi. 2 saat sonra yöneticiye eskalasyon.
- **Kural 2 – Toplantı sonrası:** Toplantı bittikten 2 saat sonra "Sonraki adım" boşsa görev oluştur.
- **Kural 3 – Teklif takibi:** "Teklif gönderildi" aşamasında 3 iş günü yanıt yoksa arama görevi. 7 iş günü sonunda "risk altında" etiketi.
- **Kural 4 – Hareketsiz fırsat:** Herhangi bir açık aşamada 14 gün aktivite yoksa fırsat sahibine görev, haftalık yönetici raporuna ekleme.
- **Kural 5 – Kapanış tarihi geçmiş:** Her pazartesi 09.00'da, kapanış tarihi geçmiş açık fırsatları sahiplerine liste halinde e-postayla gönder.
- **Kural 6 – Yenileme:** Sözleşme bitişinden 90, 60 ve 30 gün önce kademeli görevler.

Bu altı kural, bir temsilciye haftada ortalama birkaç düzine görev üretir ve her biri doğrudan gelirle ilişkilidir. Kural sayısını bunun çok üzerine çıkarmadan önce mevcutların gerçekten kullanıldığından emin olun.

## CRM'in kendi araçları mı, harici entegrasyon aracı mı?

Çoğu modern CRM'de yerleşik iş akışı motoru bulunur ve yukarıdaki kuralların büyük kısmı burada kurulabilir. Yerleşik araçların avantajları açıktır: kurulum hızlı, bakım kolay ve veriler CRM'den çıkmaz. Ancak bazı durumlar harici bir entegrasyon aracını gerekli kılar:

- CRM paketiniz iş akışı özelliğini yalnızca üst lisanslarda sunuyorsa,
- Hatırlatıcının CRM dışındaki bir veriye bağlı olması gerekiyorsa (örneğin muhasebe yazılımında vadesi geçmiş fatura),
- Bildirimin WhatsApp, Teams veya özel bir iç araca gitmesi gerekiyorsa,
- Hareketsizlik gibi karmaşık zaman koşulları CRM'de desteklenmiyorsa.

Bu durumlarda Zapier, Make veya n8n gibi araçlar CRM'i diğer sistemlerle bağlar. Hangisinin ekibinize uygun olduğunu, maliyet ve esneklik açısından [Zapier, Make ve n8n karşılaştırmamızda](/blog/zapier-make-n8n-satis-otomasyonu-karsilastirma) ayrıntılı ele aldık.

Kanal seçerken bir uyarı: Hatırlatıcıyı temsilciye WhatsApp üzerinden göndermek iç iletişim için sorun yaratmaz. Ancak hatırlatıcının tetiklediği eylem **müşteriye** otomatik mesaj göndermekse, ticari elektronik ileti mevzuatına ve izin kayıtlarına uygunluk mutlaka kontrol edilmelidir.

## Yapay zeka satış hatırlatıcılarına ne katar?

Kural tabanlı hatırlatıcılar "ne zaman" sorusunu iyi cevaplar ama "ne yapmalı" sorusunda zayıf kalır. Yapay zeka bu boşluğu üç şekilde doldurur:

**Bağlamsal özet:** Görev oluşturulurken yapay zeka son e-posta yazışmalarını ve görüşme notlarını okuyarak "Müşteri fiyat konusunda tereddüt etti, finans direktörü toplantıya dahil olmadı" gibi iki satırlık bir özet ekleyebilir. Temsilci takip aramasına hazırlıklı girer.

**Taslak mesaj:** Teklif takip görevine, müşterinin son mesajına uygun bir takip e-postası taslağı eklenebilir. Temsilci düzenleyip gönderir. Burada önemli olan, mesajın otomatik gönderilmemesi, insan onayından geçmesidir.

**Önceliklendirme:** Aynı gün 15 hatırlatıcı alan bir temsilci için hangisinin önce yapılması gerektiğini, fırsat tutarı, aşama ve etkileşim sinyallerine göre sıralamak değerlidir. Bu, fırsat skorlama ile doğrudan bağlantılıdır.

Yapay zekayı hatırlatıcı sistemine eklerken müşteri verisinin hangi araçlara aktarıldığını ve ekibin bu araçları nasıl kullanacağını önceden belirlemek gerekir. Özellikle kişisel veri içeren yazışmaların harici modellere gönderilmesi KVKK açısından değerlendirilmelidir.

## Hatırlatıcı yorgunluğu nasıl önlenir?

Otomasyonun en sık başarısızlık nedeni, teknik bir hata değil, ekibin bildirimleri görmezden gelmeye başlamasıdır. Günde 40 bildirim alan bir temsilci bir süre sonra hiçbirini okumaz. Bunu önlemek için:

- **Toplu özet kullanın.** Acil olmayan hatırlatıcıları tek tek göndermek yerine sabah 09.00'da tek bir "bugünkü işlerin" e-postasında toplayın.
- **Mükerrer tetiklemeyi engelleyin.** Aynı fırsat için açık bir takip görevi varken yenisini oluşturmayın. Çoğu CRM'de "açık görev yoksa" koşulu eklenebilir.
- **Eşikleri gerçekçi tutun.** 45 günlük satış döngüsünde 3 günlük hareketsizlik alarmı gürültüden ibarettir.
- **Kuralları temsilcilerle birlikte tasarlayın.** Sahada çalışan kişinin "bu hatırlatma bana gerçekten yardımcı olur" dediği kurallar benimsenir.
- **Üç ayda bir kural denetimi yapın.** Hiç tamamlanmayan ya da sürekli ertelenen görevleri üreten kurallar ya yanlış tasarlanmıştır ya da gereksizdir.

Bu sorunların çoğu aslında daha genel bir sorunun yansımasıdır. Teknoloji kurulur ama süreç ve sahiplik tanımlanmaz. [Satış otomasyonu projelerinin neden başarısız olduğunu](/blog/satis-otomasyonu-projesi-neden-basarisiz-olur) incelediğimiz yazıda bu örüntüleri ayrıntılı anlattık.

## Sistemin işe yarayıp yaramadığını nasıl ölçersiniz?

Hatırlatıcı otomasyonunun başarısı, gönderilen bildirim sayısıyla değil, davranış değişikliğiyle ölçülür. Kurulumdan önce mevcut durumu kaydedin ve 60-90 gün sonra karşılaştırın:

- **İlk yanıt süresi:** Yeni lead'e ilk temas ne kadar sürede yapılıyor?
- **Sonraki adımı tanımlı fırsat oranı:** Açık fırsatların yüzde kaçında geçerli bir "sonraki adım tarihi" var?
- **Hareketsiz fırsat sayısı:** 14 günden uzun süredir aktivite görmeyen fırsat sayısı azaldı mı?
- **Kapanış tarihi geçmiş fırsat oranı:** Pipeline daha gerçekçi hale geldi mi?
- **Görev tamamlanma oranı:** Otomatik oluşturulan görevlerin yüzde kaçı zamanında kapatılıyor? Bu oran düşükse sorun genellikle kural tasarımındadır.
- **Aşamalar arası dönüşüm:** Özellikle "teklif gönderildi" aşamasından "kazanıldı" aşamasına geçiş oranında değişim var mı?

Görev tamamlanma oranı yüksek ama dönüşüm değişmiyorsa, hatırlatıcılar doğru zamanda geliyor ama içerik yetersiz kalıyor olabilir. Bu durumda görev açıklamalarını zenginleştirmek ya da yapay zeka destekli özet eklemek iyi bir sonraki adımdır.

## Sık yapılan hatalar nelerdir?

- **Aşama tanımı olmadan kural kurmak:** Her temsilci aşamaları farklı yorumluyorsa kurallar tutarsız çalışır.
- **Aktivite senkronizasyonunu atlamak:** E-posta ve takvim CRM'e bağlı değilse hareketsizlik kuralları yanlış alarm üretir.
- **Tek kademe ile yetinmek:** Eskalasyon olmayan hatırlatıcı, görmezden gelindiğinde hiçbir sonuç doğurmaz.
- **Her şeyi anlık bildirim yapmak:** Bu yaklaşım kısa sürede bildirim körlüğü yaratır.
- **Kuralları belgelememek:** Kuralı kuran kişi şirketten ayrıldığında kimse neyin neden çalıştığını bilmez.
- **Outbound takibi CRM dışında bırakmak:** Soğuk e-posta dizileri ayrı bir araçta yürüyorsa, yanıt veren prospect'lerin CRM'e otomatik aktarılması ve ilgili temsilciye hatırlatıcı düşmesi gerekir. Aksi halde en sıcak yanıtlar iki sistem arasında kaybolur. Outbound sürecinin tamamını dışarıdan yönetmek isteyen B2B SaaS şirketleri için [SAAS Corner'ın outbound satış ve lead generation hizmeti](https://saascorner.co) bu entegrasyonu da kapsayan bir alternatif sunar.

## Sık sorulan sorular

### CRM'de satış hatırlatıcısı kurmak için yazılım bilgisi gerekir mi?

Çoğu modern CRM'de hatırlatıcılar görsel iş akışı editörleriyle, kod yazmadan kurulabilir. Tetikleyici, koşul ve eylemi menülerden seçmek yeterlidir. Harici sistemlerle entegrasyon veya karmaşık zaman koşulları gerektiğinde Zapier, Make veya n8n gibi araçlarla temel düzeyde teknik bilgi işinizi kolaylaştırır.

### Kaç tane hatırlatıcı kuralıyla başlamak doğru olur?

Başlangıç için 4-6 kural çoğu B2B ekip için yeterlidir. Yeni lead yanıtı, toplantı sonrası takip, teklif takibi ve hareketsiz fırsat kuralları en yüksek etkiyi üretir. Bu kurallar düzenli kullanıldığını kanıtladıktan sonra yenileme ve upsell gibi ek senaryolar eklenmelidir.

### Hareketsiz fırsat için kaç günlük eşik belirlenmeli?

Eşik, ortalama satış döngünüzün uzunluğuna göre belirlenmelidir. Pratik bir başlangıç noktası, ortalama döngünün yaklaşık beşte biri ile üçte biri arasındaki bir süredir. Örneğin 45 günlük döngü için 10-14 gün makul bir aralıktır. Eşiği ilk ay ekibin geri bildirimine göre ayarlamak en sağlıklı yoldur.

### Hatırlatıcılar müşteriye otomatik e-posta da gönderebilir mi?

Teknik olarak evet, ancak B2B ilişkilerde kritik takiplerin insan onayından geçmesi önerilir. Yapay zekanın hazırladığı taslağı temsilcinin kontrol edip göndermesi, hem kişiselleştirmeyi korur hem de hatalı mesaj riskini azaltır. Otomatik müşteri iletişimi kurulacaksa ticari ileti izinlerinin ve KVKK yükümlülüklerinin ayrıca kontrol edilmesi gerekir.

## Sonuç

CRM'de satış hatırlatıcılarını otomatikleştirmek, takibi temsilcinin hafızasından alıp ölçülebilir bir sürece dönüştürmek demektir. Başarılı bir kurulum, net tanımlanmış pipeline aşamaları ve temiz veriyle başlar, az sayıda yüksek değerli kuralla devam eder, eskalasyon kademeleri ve düzenli denetimle olgunlaşır. Yapay zeka bu yapının üzerine bağlamsal özetler, mesaj taslakları ve önceliklendirme ekleyerek hatırlatıcıyı basit bir "unutma" notundan gerçek bir satış asistanına dönüştürür.

Ekibiniz için hangi hatırlatıcı kurallarının en hızlı geri dönüşü sağlayacağını birlikte belirlemek, mevcut CRM'inize uygun iş akışlarını tasarlamak ve yapay zeka destekli takip sistemini devreye almak isterseniz, Sales Corner ekibiyle [bir görüşme planlayabilirsiniz](/iletisim).
