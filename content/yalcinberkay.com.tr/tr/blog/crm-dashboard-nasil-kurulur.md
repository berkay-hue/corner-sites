---
title: "CRM Dashboard Nasıl Kurulur? Yönetici İçin Rehber"
description: "Satış yöneticisinin haftalık kararlarını destekleyecek CRM dashboard'unu nasıl kuracağınızı; metrik seçimi, filtreler ve yetkilerle adım adım anlatıyoruz."
date: "2026-12-03"
category: "CRM"
image: "https://images.pexels.com/photos/36950633/pexels-photo-36950633.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "CRM Dashboard Nasıl Kurulur? Yönetici İçin Rehber"
---

Bir CRM dashboard'u kurmak için önce yöneticinin her hafta cevaplaması gereken 5-7 soruyu belirlersiniz, sonra her soruyu tek bir metriğe, her metriği de CRM'deki temiz bir veri alanına bağlarsınız. İyi bir yönetici dashboard'u en fazla 8-10 grafikten oluşur ve üç şeyi gösterir: hedefe göre neredeyiz, pipeline bu hedefi taşıyabilir mi, ekip bugün doğru aktiviteleri yapıyor mu. Gerisi süs.

Bu yazıda, satış ekibi yöneten biri olarak sıfırdan nasıl bir dashboard kurulacağını adım adım anlatacağım. Hangi metriklerin gerçekten işe yaradığını, hangilerinin yalnızca ekranı doldurduğunu, örnek rakamlarla nasıl hedef hesabı yapılacağını ve dashboard'u haftalık yönetim ritmine nasıl bağlayacağınızı göreceksiniz. Kullandığınız araç Pipedrive, HubSpot, Salesforce ya da yerli bir CRM olabilir. Mantık hepsinde aynı.

## Yönetici dashboard'ları neden çoğu zaman işe yaramaz?

Pek çok şirkette CRM kurulduktan birkaç hafta sonra biri "bir dashboard yapalım" der. Ardından CRM'in sunduğu hazır raporların hepsi tek bir ekrana eklenir. Ortaya 25 grafik, 6 farklı renk ve kimsenin bakmadığı bir sayfa çıkar.

Bu dashboard'ların başarısız olmasının genelde üç nedeni vardır:

- **Soru yerine veriyle başlanır.** "Elimizde ne var, onu gösterelim" denir. Oysa doğru başlangıç "ne bilmem gerekiyor?" sorusudur.
- **Veri güvenilir değildir.** Temsilciler fırsat tutarını, kapanış tarihini ya da aşamayı güncellemiyorsa dashboard yanlış hikâye anlatır. Yönetici de bir süre sonra ona güvenmeyi bırakır.
- **Bir ritüele bağlanmaz.** Haftalık satış toplantısında ya da 1:1 görüşmelerde açılmayan dashboard ölü bir dashboard'dur.

Bu yüzden iş, grafik eklemekten önce tasarımla başlar.

## Dashboard kurmadan önce hangi soruları cevaplamalısınız?

Bir kâğıt alın ve yönetici olarak her pazartesi sabahı aklınıza gelen soruları yazın. Çoğu B2B satış ekibinde liste aşağı yukarı şöyledir:

1. Bu ay ya da çeyrek hedefimizin yüzde kaçındayız?
2. Kalan sürede hedefi tamamlayacak kadar pipeline'ımız var mı?
3. Pipeline nerede tıkanıyor, hangi aşamada fırsatlar bekliyor?
4. Yeni fırsat üretimi yeterli mi? Gelecek ayın pipeline'ı bugünden oluşuyor mu?
5. Hangi temsilci desteğe ihtiyaç duyuyor?
6. Kazanma oranımız ve satış döngümüz iyiye mi gidiyor, kötüye mi?
7. Bu hafta kapanması beklenen fırsatlar hangileri ve gerçekten kapanacaklar mı?

Her soru dashboard'da bir bölüme karşılık gelecek. Listeyi 7 sorunun üzerine çıkarmamaya çalışın. Daha fazlası çoğu zaman yönetici dashboard'una değil, ayrı bir analiz raporuna aittir.

## Hangi metrikler gerçekten önemli?

Metrikleri iki gruba ayırmak işi çok kolaylaştırır:

- **Ardıl göstergeler (sonuç metrikleri):** Kapanan ciro, kazanılan fırsat sayısı, kazanma oranı. Geçmişi anlatırlar. Değiştirmek için genelde geç kalmışsınızdır.
- **Öncü göstergeler (girdi metrikleri):** Yapılan ilk toplantı sayısı, oluşturulan yeni fırsat, aşama geçiş hızı, pipeline kapsama oranı. Geleceği anlatırlar ve bugün müdahale edebilirsiniz.

İyi bir yönetici dashboard'u ikisini dengeler. Sadece ciroya bakan yönetici her zaman bir ay geriden gelir. Sadece aktiviteye bakan yönetici ise "çok arıyoruz ama satmıyoruz" sorununu göremez.

### Önerdiğim çekirdek metrik seti

Çoğu B2B ekibi için şu 9 metrik yeterlidir:

1. **Hedef gerçekleşme oranı:** Kapanan ciro / dönem hedefi.
2. **Pipeline kapsama oranı:** Açık pipeline tutarı / kalan hedef.
3. **Ağırlıklı pipeline:** Her fırsatın tutarı × aşama olasılığı.
4. **Yeni fırsat üretimi:** Haftalık ya da aylık oluşturulan fırsat sayısı ve tutarı.
5. **Aşama bazında dönüşüm oranları:** İlk toplantı → teklif → kazanılan.
6. **Kazanma oranı:** Kazanılan / (kazanılan + kaybedilen).
7. **Ortalama satış döngüsü:** Fırsatın açılmasından kapanmasına kadar geçen gün.
8. **Ortalama fırsat büyüklüğü.**
9. **Bekleyen fırsatlar:** Belirli bir aşamada X günden fazla kalmış fırsatlar.

Aktivite metriklerini (arama sayısı, gönderilen e-posta) yönetici dashboard'una değil, ekip lideri ya da temsilci dashboard'una koymanızı öneririm. Yönetici için anlamlı aktivite metriği genelde "gerçekleşen ilk toplantı" sayısıdır, çünkü ham aktiviteye kıyasla sonuca çok daha yakındır.

## Hedefi rakamlara nasıl çevirirsiniz? Örnek hesap

Dashboard'un en değerli yanı, hedefi geriye doğru açarak "bu hafta ne kadar iş üretmeliyiz?" sorusunu cevaplamasıdır. Varsayımsal bir örnekle gidelim:

- Aylık ciro hedefi: **1.500.000 TL**
- Ortalama fırsat büyüklüğü: **150.000 TL**
- Kazanma oranı (tekliften kazanca): **%25**
- İlk toplantıdan teklif aşamasına geçiş: **%50**
- Ekip: **5 satış temsilcisi**

Hesap şöyle ilerler:

1. 1.500.000 / 150.000 = ayda **10 kazanılan fırsat** gerekir.
2. Kazanma oranı %25 ise 10 / 0,25 = ayda **40 teklif** gerekir.
3. Toplantıdan teklife geçiş %50 ise 40 / 0,5 = ayda **80 ilk toplantı** gerekir.
4. 5 temsilciye bölündüğünde kişi başı ayda **16 toplantı**, yani haftada yaklaşık **4 ilk toplantı** eder.

Artık dashboard'unuzda "haftalık ilk toplantı: hedef 20, gerçekleşen 13" gibi bir gösterge kurabilirsiniz. Bu gösterge, ay sonundaki ciro açığını üç hafta önceden haber verir.

Pipeline kapsama tarafında da aynı mantık geçerlidir. Kazanma oranınız %25 ise kalan hedefin yaklaşık 4 katı açık pipeline'a ihtiyacınız vardır. Ayın ortasında 900.000 TL açığınız varsa ve açık pipeline'ınız 2.000.000 TL ise kapsama oranınız 2,2'dir. Bu, hedefin risk altında olduğu anlamına gelir. Bu hesapların forecast tarafını daha ayrıntılı merak ediyorsanız [satış tahmininin (forecast) nasıl yapıldığını anlattığım rehbere](/blog/satis-tahmini-forecast-nasil-yapilir) göz atabilirsiniz.

## CRM dashboard'u adım adım nasıl kurulur?

### 1. Satış aşamalarını ve tanımlarını netleştirin

Dashboard, aşamalar üzerine kurulur. "Teklif gönderildi" aşamasının bir temsilci için "fiyat konuşuldu", diğeri için "resmi PDF gönderildi" anlamına geldiği bir ekipte dönüşüm oranları anlamsız olur. Her aşama için bir **giriş kriteri** yazın. Örneğin "Teklif aşaması: karar vericiyle ihtiyaç doğrulandı ve yazılı teklif iletildi." Bu konuyu [CRM'de satış aşamalarının nasıl tanımlanacağını anlattığım yazıda](/blog/crmde-satis-asamalari-nasil-tanimlanir) ayrıntılı ele aldım.

### 2. Zorunlu alanları belirleyin

Dashboard'daki her metrik bir alana dayanır. Aşağıdaki alanlar boşsa grafikler yanlış çıkar:

- Fırsat tutarı
- Beklenen kapanış tarihi
- Aşama
- Fırsat sahibi
- Kaynak (outbound, inbound, referans, etkinlik vb.)
- Kayıp nedeni (kaybedilen fırsatlarda)

Bu alanları CRM'de zorunlu hâle getirin. Örneğin teklif aşamasına geçerken tutar girilmeden fırsat ilerlemesin, kaybedildi olarak işaretlenirken kayıp nedeni seçilmeden kayıt kapanmasın.

### 3. Aşama olasılıklarını kendi verinizle ayarlayın

CRM'lerin çoğu varsayılan olasılıklar sunar (ör. teklif %60). Bunları körü körüne kullanmayın. Son 6-12 ayın verisine bakın: teklif aşamasına gelen fırsatların gerçekte yüzde kaçı kazanılmış? Veri azsa sektör sezginizle başlayın, her çeyrek güncelleyin. Ağırlıklı pipeline ancak olasılıklar gerçekçiyse işe yarar.

### 4. Dashboard'u üç katmanda tasarlayın

Tek ekranda yukarıdan aşağıya şu sıralamayı öneriyorum:

- **Üst satır, "Neredeyiz?":** Hedef gerçekleşme oranı, kapanan ciro, kalan hedef, kalan iş günü. 3-4 büyük sayı kartı yeterli.
- **Orta satır, "Yetişir mi?":** Pipeline kapsama oranı, ağırlıklı pipeline, bu ay kapanması beklenen fırsatlar listesi, aşama bazında huni grafiği.
- **Alt satır, "Gelecek nasıl görünüyor?":** Haftalık yeni fırsat üretimi (trend çizgisi), ilk toplantı sayısı hedefe karşı, temsilci bazında kırılım, bekleyen fırsatlar listesi.

Bu düzen, yöneticinin ekranı 60 saniyede okuyup nereye odaklanacağına karar vermesini sağlar.

### 5. Doğru grafik türünü seçin

- Tek bir sayı ve hedefe göre durum için **sayı kartı** ya da **gösterge (gauge)**.
- Zaman içindeki değişim için **çizgi grafik** (haftalık yeni fırsat, kazanma oranı trendi).
- Kırılım için **yatay çubuk grafik** (temsilci bazında pipeline).
- Aşama dönüşümü için **huni grafiği**.
- Aksiyon gerektiren kayıtlar için **tablo** (14 günden uzun süredir hareket görmemiş fırsatlar gibi).

Pasta grafiklerden olabildiğince kaçının. 5'ten fazla dilimi olan bir pastadan anlamlı sonuç çıkarmak zordur.

### 6. Filtreleri ve zaman aralıklarını standartlaştırın

Her grafikte aynı zaman dilimini (bu ay, bu çeyrek) ve aynı tanımı kullanın. "Bu ay kapanan" bir grafikte kapanış tarihine, diğerinde oluşturulma tarihine göre hesaplanırsa rakamlar birbirini tutmaz ve toplantıda 20 dakika rakam tartışılır. Dashboard'un en üstüne kısa bir not ekleyin: "Tüm ciro rakamları KDV hariç, kapanış tarihine göredir."

### 7. Bir hafta test edin, sonra sadeleştirin

İlk versiyonu kurduktan sonra bir hafta boyunca her gün açın. Hiç bakmadığınız grafikleri silin. Sürekli başka bir rapora geçmenize neden olan eksikleri ekleyin. İyi bir dashboard genelde üçüncü revizyonda oturur.

## Farklı roller için ayrı dashboard'lar gerekir mi?

Evet. Tek bir dashboard'u herkese göstermeye çalışmak, kimsenin işine yaramayan bir ekran üretir. Pratikte üç seviye yeterli:

- **Yönetici / satış direktörü dashboard'u:** Yukarıda anlattığım hedef, pipeline ve trend odaklı ekran.
- **Ekip lideri dashboard'u:** Temsilci bazında aktivite, aşama dönüşümleri, bekleyen fırsatlar ve haftalık hedef takibi.
- **Temsilci dashboard'u:** Kişisel hedef, kendi pipeline'ı, bugün yapılacak görevler, takip bekleyen fırsatlar.

Outbound ekibiniz varsa SDR'lar için ayrı bir ekran da mantıklıdır: haftalık ulaşılan hesap sayısı, sekans yanıt oranı, ayarlanan ve gerçekleşen toplantı sayısı. SDR tarafında hangi lead'lerin önceliklendirileceğini netleştirmek istiyorsanız [lead puanlama modelinin nasıl kurulacağını](/blog/lead-puanlama-nasil-kurulur) anlattığım yazı bu dashboard'un mantığıyla doğrudan bağlantılı.

## Veri kalitesi bozuksa dashboard'a güvenilebilir mi?

Kısa cevap: hayır. Dashboard'unuz en fazla CRM'inizdeki veri kadar doğrudur. En sık gördüğüm veri sorunları şunlar:

- **Geçmiş kapanış tarihleri:** Kapanış tarihi üç ay önce geçmiş ama hâlâ açık duran fırsatlar. Pipeline'ı şişirir.
- **Yinelenen şirket ve kişi kayıtları:** Aynı müşteri iki farklı fırsatla görünür, raporlar ikiye bölünür.
- **Boş tutar alanları:** Fırsat sayısı doğru, pipeline tutarı eksik görünür.
- **"Zombi" fırsatlar:** 60 gündür hiçbir aktivite girilmemiş ama kapatılmamış kayıtlar.

Bunun için dashboard'a bir **"veri sağlığı"** bölümü eklemenizi öneririm. Bu bölümde kapanış tarihi geçmiş fırsat sayısını, 30 günden uzun süredir aktivite olmayan fırsat sayısını ve tutarı boş olan fırsat sayısını gösterin. Hedef bu sayıların sıfıra yakın olması. Bu tablo bir süre sonra ekipte kendiliğinden bir disiplin oluşturur. Yinelenen kayıtlar konusunda [CRM veri temizliği ve yinelenen kayıtların ayıklanması](/blog/crm-veri-temizligi-yinelenen-kayitlar) üzerine yazdığım rehber pratik adımlar içeriyor.

## Dashboard'u yönetim ritmine nasıl bağlarsınız?

Dashboard'un değerini belirleyen şey, hangi toplantıda ve hangi kararda kullanıldığıdır. Benim önerdiğim ritim şöyle:

- **Pazartesi, 30 dakikalık ekip toplantısı:** Üst ve orta satır açılır. Hedef durumu, kapsama oranı ve bu hafta kapanması beklenen fırsatlar konuşulur. Her temsilci 2 dakikada en kritik fırsatını anlatır.
- **Haftalık 1:1 görüşmeler:** Temsilcinin kendi dashboard'u açılır. Aşama dönüşümleri ve bekleyen fırsatlar üzerinden koçluk yapılır. Bu görüşmelerin yapısını [satış ekibinde 1:1 toplantılarının nasıl yapılacağını](/blog/satis-ekibinde-1-1-toplantisi-nasil-yapilir) anlattığım yazıda bulabilirsiniz.
- **Ay sonu değerlendirmesi:** Trend grafikleri, kazanma oranı, ortalama satış döngüsü ve kayıp nedenleri incelenir. Süreç değişikliği kararları burada alınır.
- **Çeyrek değerlendirmesi:** Aşama olasılıkları ve hedef hesabındaki varsayımlar güncellenir.

Bir ipucu: dashboard'daki her grafik için "bu sayı kötüyse ne yaparım?" sorusunun cevabını önceden yazın. Örneğin "Haftalık ilk toplantı hedefin %70'inin altındaysa, ertesi hafta iki gün sabah blokları sadece prospecting'e ayrılır." Böylece dashboard bir izleme aracından karar aracına dönüşür.

## Kurulum ne kadar sürer, maliyeti ne olur?

Çoğu modern CRM'de dashboard özelliği orta ve üst paketlerde gelir, bu yüzden ek bir lisans maliyeti olmayabilir. Gelişmiş raporlama, özel hesaplanan alanlar ya da çoklu pipeline raporları ise bazı araçlarda daha üst pakete geçmeyi gerektirir. Lisans kararını vermeden önce raporlama ihtiyacınızı netleştirmeniz faydalı olur.

Zaman açısından gerçekçi bir plan şöyle:

- **1. hafta:** Soruların ve metriklerin belirlenmesi, aşama tanımlarının netleştirilmesi.
- **2. hafta:** Zorunlu alanların ayarlanması, mevcut verinin temizlenmesi.
- **3. hafta:** İlk dashboard versiyonunun kurulması ve test edilmesi.
- **4. hafta:** Toplantı ritmine dahil edilmesi ve ilk revizyon.

5-10 kişilik bir ekip için toplam efor genelde yönetici ve bir operasyon sorumlusu açısından 15-25 saat civarındadır. En çok zamanı grafiklerin kendisi değil, veri temizliği ve tanımlar alır.

Dashboard'u birden fazla veri kaynağıyla (muhasebe yazılımı, pazarlama otomasyonu, çağrı sistemi) birleştirmek istiyorsanız iş biraz daha teknik bir hâl alır. Bu noktada otomasyon ve entegrasyon tarafında destek almak mantıklı olabilir. Grubumuzun çatı şirketi [Corner Group, satış operasyonları için strateji ve otomasyon](https://cornergroup.co) tarafında bu tür kurulumlarda destek veriyor.

## En sık yapılan hatalar nelerdir?

- **Vanity metriklerle dolu ekran:** Toplam kayıt sayısı, toplam gönderilen e-posta gibi büyüyen ama karar aldırmayan rakamlar.
- **Hedefsiz grafikler:** "Bu hafta 14 yeni fırsat" iyi mi kötü mü? Hedef çizgisi yoksa bilemezsiniz. Her ana metriğin yanına hedefini koyun.
- **Temsilcileri utandırmak için kullanmak:** Temsilci sıralamasını ekip toplantısında ekrana yansıtıp kimin geride kaldığını işaret etmek, kısa vadede baskı, uzun vadede veri manipülasyonu üretir. İnsanlar fırsatları geç girmeye ya da tutarları şişirmeye başlar.
- **Her ay tasarımı değiştirmek:** Trendin anlamlı olması için metriklerin tanımı sabit kalmalı. Değişiklikleri çeyrek dönemlerinde toplu yapın.
- **Kayıp analizini atlamak:** Kazanılan fırsatlara bakıp kaybedilenleri görmezden gelmek. Kayıp nedenleri grafiği, ürün ve fiyatlama kararları için en değerli bölümlerden biridir.
- **Kaynak kırılımını unutmak:** Outbound, inbound ve referans kaynaklı fırsatların kazanma oranları genelde birbirinden çok farklıdır. Hepsini tek ortalamada eritmek yanlış yatırım kararlarına yol açar.

## Kaynak bazında bakmak neden bu kadar önemli?

Dashboard'a fırsat kaynağı kırılımı eklediğinizde çoğu zaman şaşırtıcı tablolar ortaya çıkar. Referans kaynaklı fırsatların daha kısa sürede ve daha yüksek oranda kapandığını, outbound fırsatların ise daha uzun bir döngüye sahip olduğunu ama hacim sağladığını görebilirsiniz. Bu bilgi, bir sonraki dönemde nereye yatırım yapacağınızı doğrudan belirler.

Örnek bir okuma şöyle olabilir: Outbound fırsatların kazanma oranı %15, ortalama döngü 75 gün. Referans fırsatlarda bu rakamlar %35 ve 40 gün. Eğer hedefiniz için ayda 40 teklif gerekiyorsa ve referans kanalı ayda ancak 8 teklif üretiyorsa, outbound'u büyütmekten başka seçeneğiniz yoktur. Ama bu durumda pipeline kapsama hedefini outbound için daha yüksek tutmanız gerekir. Dış kaynaklı lead generation desteği almayı düşünüyorsanız, [veri odaklı B2B satış ve lead generation yapan Sales Corner](https://salescorner.co) gibi bir yapının ürettiği fırsatları da ayrı bir kaynak etiketiyle takip edin. Böylece kanalın gerçek katkısını ölçebilirsiniz.

## Sık sorulan sorular

### Bir yönetici dashboard'unda kaç grafik olmalı?

Genel kural olarak 8-10 grafiği geçmemelidir. Yönetici ekranı 1 dakikada okuyabilmeli ve nereye odaklanacağını anlayabilmelidir. Daha fazla ayrıntı gerekiyorsa bunu ayrı bir analiz raporuna ya da ekip lideri dashboard'una taşıyın.

### Pipeline kapsama oranı kaç olmalı?

Bu oran kendi kazanma oranınıza bağlıdır. Kabaca 1'i kazanma oranına bölerek hedef kapsamayı bulabilirsiniz: kazanma oranı %25 ise yaklaşık 4 kat, %33 ise yaklaşık 3 kat pipeline gerekir. Sabit bir "3x kuralı" yerine kendi geçmiş verinizi kullanmak çok daha sağlıklı sonuç verir.

### Dashboard'u hazır şablondan mı kurmalıyım, sıfırdan mı?

CRM'lerin hazır şablonları iyi bir başlangıç noktasıdır, ama doğrudan kullanmayın. Önce cevaplamak istediğiniz soruları yazın, sonra şablondan yalnızca bu sorulara hizmet eden grafikleri tutun. Geri kalanını silin ve eksik olanları kendiniz ekleyin.

### Temsilciler CRM'i güncellemiyorsa ne yapmalıyım?

Önce nedenine bakın: alanlar çok mu fazla, süreç gereksiz mi karmaşık? Zorunlu alanları minimumda tutun, dashboard'a bir veri sağlığı bölümü ekleyin ve haftalık toplantılarda yalnızca CRM'de görünen fırsatları konuşun. "CRM'de yoksa yoktur" kuralı tutarlı uygulandığında güncelleme alışkanlığı birkaç hafta içinde oturur.

## Sonuç

İyi bir CRM dashboard'u karmaşık bir teknoloji projesi değildir, bir yönetim disiplinidir. Doğru sorularla başlarsanız, her soruyu tek bir metriğe ve her metriği temiz bir veri alanına bağlarsanız, dashboard'u da haftalık toplantılarınızın merkezine koyarsanız, birkaç hafta içinde ay sonunu beklemeden müdahale edebilen bir ekip yönetmeye başlarsınız. Hedefi geriye doğru açın, öncü göstergeleri izleyin, veri sağlığını görünür kılın ve tasarımı sade tutun.

Kendi ekibiniz için bir CRM dashboard'u kurmak, mevcut raporlarınızı sadeleştirmek ya da satış operasyonlarınızı daha ölçülebilir hâle getirmek istiyorsanız benimle iletişime geçebilirsiniz. Benzer süreçleri nasıl kurduğumu görmek için [deneyim sayfama](/tr/experience) göz atabilir, oradan bana ulaşabilirsiniz.
