---
title: "Satış Görüşme Kaydını Yapay Zekayla Analiz Etme Rehberi"
description: "Satış görüşme kayıtlarını yapay zekayla nasıl analiz edeceğinizi, KVKK onayını nasıl alacağınızı ve hangi metrikleri takip edeceğinizi anlatıyoruz."
date: "2026-12-23"
category: "Yapay Zeka"
image: "https://images.pexels.com/photos/8867628/pexels-photo-8867628.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Satış Görüşme Kaydını Yapay Zekayla Analiz Etme Rehberi"
alt: "analyze-sales-call-recordings-with-ai"
---

Satış görüşme kaydını yapay zekayla analiz etmek; kaydı konuşmacı ayrımlı bir transkripte dönüştürmek, bu metni önceden tanımlanmış bir çerçeveye (keşif soruları, itirazlar, karar süreci, sonraki adım gibi) göre bir dil modeline değerlendirtmek ve çıkan bulguları CRM'e ve koçluk sürecine aktarmak demektir. Doğru kurulduğunda yöneticinin saatlerce kayıt dinlemesine gerek kalmaz. Her görüşme birkaç dakika içinde puanlanmış, özetlenmiş ve aksiyona dönüştürülmüş olur. İşin kritik kısmı araç seçimi değildir. Asıl belirleyici olan, yapay zekaya **neyi, hangi ölçütle aramasını** söylediğinizdir.

Bu rehberde kayıt izninden transkripsiyona, analiz prompt'larından skorlama kartlarına, maliyet hesabından sık yapılan hatalara kadar süreci uçtan uca ele alıyoruz. Amaç, 3 kişilik bir satış ekibinin de 30 kişilik bir ekibin de bu sistemi kendi ölçeğinde kurabilmesi.

## Satış görüşme kaydı analizi neden bu kadar önemli?

Çoğu B2B satış ekibinde görüşmelerden geriye üç satırlık bir CRM notu kalır: "Müşteri ilgili, teklif bekliyor." Bu not, görüşmede gerçekte ne olduğunu neredeyse hiç anlatmaz. Müşteri bütçeden bahsetti mi? Karar vericiyi tanımladı mı? Rakip ismi geçti mi? Temsilci hangi itirazda takıldı? Bu soruların cevabı kayıtta vardır ama kimse dinlemeye vakit bulamaz.

Yöneticinin haftada tüm kayıtları dinlemesi pratikte imkânsızdır. 8 kişilik bir ekip haftada kişi başı 12 görüşme yapıyorsa ve ortalama görüşme 35 dakikaysa, haftalık toplam kayıt süresi yaklaşık 56 saattir. Hiçbir satış müdürü bunun onda birini bile dinleyemez. Sonuçta koçluk, rastgele seçilen birkaç kayda ya da temsilcinin kendi anlatımına dayanır.

Yapay zeka analizi bu tabloyu üç noktada değiştirir:

- **Kapsam:** Görüşmelerin küçük bir örneklemi değil tamamı incelenir.
- **Tutarlılık:** Her görüşme aynı kriterlerle değerlendirilir. Yöneticinin o günkü ruh hali sonucu etkilemez.
- **Hız:** Görüşme bittikten birkaç dakika sonra özet, risk sinyalleri ve önerilen sonraki adım hazır olur.

Kayıt analizini not alma otomasyonundan ayırmak gerekir. Not almanın amacı görüşmeyi belgelemektir. Analizin amacı ise görüşmenin **kalitesini ve fırsatın sağlığını** değerlendirmektir. İlk adımı henüz kurmadıysanız önce [satış görüşme notlarını yapay zekayla otomatikleştirme](/blog/satis-gorusme-notlari-yapay-zeka) sürecine göz atmanızı öneririz. Analiz katmanı, o temelin üzerine oturur.

## Bir görüşme kaydından hangi bilgileri çıkarabilirsiniz?

Analize başlamadan önce kayıtlardan ne öğrenmek istediğinizi netleştirin. Pratikte çıkarılabilecek bilgileri dört grupta toplayabiliriz.

### Fırsat bilgileri

- Müşterinin dile getirdiği somut problemler ve bu problemlerin iş etkisi
- Bütçe sinyalleri (rakam, bütçe dönemi, onay süreci)
- Karar vericiler, etkileyiciler ve satın alma komitesi
- Zaman çizelgesi ("Q3'te devreye almamız lazım" gibi)
- Rakip isimleri ve mevcut çözümler

### Temsilci performansı

- Konuşma oranı (temsilci ile müşterinin konuşma süresi dengesi)
- Sorulan açık uçlu soru sayısı
- En uzun kesintisiz monolog süresi
- İtirazlara verilen yanıtların kalitesi
- Görüşmenin net bir sonraki adımla bitip bitmediği

### Müşteri sinyalleri

- Tekrar eden endişeler (fiyat, entegrasyon, güvenlik, zamanlama)
- Satın alma niyeti gösteren ifadeler ("Bunu ekibe nasıl anlatırım?" gibi)
- Kararsızlık ya da erteleme sinyalleri

### Pazar ve ürün içgörüleri

- En sık istenen özellikler
- Rakiplerin hangi argümanlarla öne çıktığı
- Fiyatlandırmaya dair geri bildirimler

Bu dördüncü grup çoğu zaman göz ardı edilir. Oysa 200 görüşmenin toplu analizi, ürün ve pazarlama ekiplerine anket çalışmalarından daha ham ve daha dürüst bir veri sunar.

## Başlamadan önce: Kayıt izni ve KVKK

Kayıt analizi kişisel veri işlemektir. Ses kaydı, müşterinin adı, şirket bilgisi ve görüşmede paylaşılan her detay bu kapsama girer. Teknik kurulumdan önce şu soruları cevaplayın:

1. **Aydınlatma ve izin:** Görüşmenin kaydedildiği ve analiz edileceği karşı tarafa açıkça söyleniyor mu? Toplantı davetinde ve görüşmenin başında kısa bir bilgilendirme yapmak iyi bir pratiktir.
2. **Veri konumu:** Kayıt ve transkript hangi sunucuda tutuluyor? Yurt dışındaki bir yapay zeka servisine gönderiliyorsa bu bir veri aktarımıdır.
3. **Saklama süresi:** Ham ses kaydını ne kadar tutacaksınız? Birçok ekip, transkript ve analiz çıkarıldıktan sonra ses dosyasını belirli bir süre sonunda silmeyi tercih eder.
4. **Erişim yetkisi:** Analiz sonuçlarını kim görebilir? Temsilci performans skorları hassas bir veridir.

Bu konuların detayını [satışta yapay zeka kullanırken KVKK riskleri](/blog/satista-yapay-zeka-kvkk-riskleri) yazımızda ayrıntılı olarak ele aldık. Hukuki değerlendirme için mutlaka kendi hukuk danışmanınızla çalışın. Bu rehber hukuki görüş yerine geçmez.

## Satış görüşme kaydı yapay zekayla adım adım nasıl analiz edilir?

Aşağıdaki akış, hazır bir "conversation intelligence" aracı kullansanız da kendi sisteminizi kursanız da geçerlidir. Farkı yalnızca hangi adımların sizin kontrolünüzde olduğudur.

### 1. Kaydı doğru formatta alın

Analiz kalitesi kayıt kalitesiyle başlar. Dikkat edilmesi gerekenler:

- Zoom, Google Meet veya Microsoft Teams'in yerleşik kayıt özelliğini kullanın. Mümkünse konuşmacıları ayrı ses kanallarında kaydedin.
- Telefon görüşmelerinde santral (VoIP) sisteminizin kayıt özelliğini açın. Cep telefonundan hoparlöre alıp kaydetmek, transkripsiyon doğruluğunu ciddi biçimde düşürür.
- Temsilcilerin kulaklıklı mikrofon kullanması, yankı ve arka plan gürültüsünü azaltır.

### 2. Transkripsiyon ve konuşmacı ayrımı

Ses kaydı metne dönüştürülür. Burada iki kritik nokta var:

- **Türkçe doğruluğu:** Kullandığınız modelin Türkçe performansını mutlaka kendi kayıtlarınızla test edin. Sektörel terimler, ürün adları ve İngilizce-Türkçe karışık konuşmalar ("demo'yu Q3'e alalım" gibi) en çok hata yapılan alanlardır.
- **Konuşmacı ayrımı (diarization):** Hangi cümleyi kimin söylediği bilinmeden konuşma oranı ya da itiraz analizi yapılamaz. Transkriptte "Temsilci:" ve "Müşteri:" etiketlerinin doğru oturduğundan emin olun.

Pratik bir test: 5 farklı kaydın transkriptini rastgele seçip ilk 5 dakikasını manuel kontrol edin. Ürün adlarında ya da konuşmacı etiketlerinde sistematik bir hata görüyorsanız, analiz katmanına geçmeden önce bunu çözün. Bazı araçlar özel kelime listesi (custom vocabulary) tanımlamanıza izin verir. Ürün ve rakip adlarınızı buraya eklemek ciddi fark yaratır.

### 3. Transkripti temizleyin ve zenginleştirin

Ham transkripti doğrudan modele vermek yerine küçük bir ön işleme adımı ekleyin:

- Görüşmenin bağlamını ekleyin: şirket adı, sektör, fırsatın aşaması, daha önceki görüşmelerin özeti.
- Gereksiz kısımları (bağlantı sorunları, "sesim geliyor mu?" diyalogları) temizleyin.
- Hassas verileri maskeleyin: telefon numarası, kimlik numarası, kart bilgisi gibi alanlar modele gitmemeli.

Bağlam eklemek, analizin kalitesini doğrudan artırır. "Müşteri fiyat konusunda tereddüt etti" cümlesi, ilk keşif görüşmesinde başka, kapanış görüşmesinde başka bir anlam taşır.

### 4. Analiz çerçevenizi belirleyin

Bu adım en çok atlanan ama en önemli adımdır. Yapay zekaya "bu görüşmeyi analiz et" demek, genel ve işe yaramaz bir özet üretir. Bunun yerine ekibinizin zaten kullandığı bir satış metodolojisini çerçeve olarak verin.

Örneğin MEDDIC kullanıyorsanız model her görüşmede şu alanları arar: Metrics (ölçülebilir kazanım), Economic Buyer (bütçe sahibi), Decision Criteria (karar kriterleri), Decision Process (karar süreci), Identify Pain (problem) ve Champion (içeride destekçi). BANT kullanıyorsanız bütçe, yetki, ihtiyaç ve zamanlamaya odaklanır. Hangisinin ekibinize uyduğundan emin değilseniz [BANT ve MEDDIC kalifikasyon çerçevelerinin karşılaştırması](/blog/bant-mi-meddic-mi-b2b-kalifikasyon-rehberi) iyi bir başlangıç noktası olur.

### 5. Analiz prompt'unu yazın

Çerçeveyi belirledikten sonra modelden yapılandırılmış bir çıktı isteyin. Aşağıda Türkçe kullanılabilecek bir örnek var:

> Aşağıda bir B2B satış keşif görüşmesinin konuşmacı etiketli transkripti var. Bağlam: [Şirket adı], [sektör], fırsat aşaması: [aşama].
>
> Görevin, görüşmeyi MEDDIC çerçevesine göre analiz etmek. Her başlık için:
> - Görüşmede bu bilgi geçti mi? (Evet / Kısmen / Hayır)
> - Geçtiyse müşterinin kendi cümlesinden kısa bir alıntı
> - Eksikse bir sonraki görüşmede sorulabilecek bir soru önerisi
>
> Ayrıca:
> - Müşterinin dile getirdiği tüm itirazları listele ve temsilcinin her birine verdiği yanıtı 1-5 arası puanla, gerekçesiyle.
> - Görüşme net bir sonraki adım (tarih + katılımcı + konu) ile bitti mi?
> - Geçen rakip isimlerini listele.
>
> Kurallar: Transkriptte olmayan hiçbir bilgiyi çıkarım olarak sunma. Emin olmadığın yerde "belirsiz" yaz. Çıktıyı JSON formatında ver.

Burada üç ayrıntı kritik:

- **Alıntı zorunluluğu:** Modelden her tespit için müşterinin kendi cümlesini istemek, uydurma (halüsinasyon) riskini belirgin şekilde azaltır ve yöneticinin bulguyu hızla doğrulamasını sağlar.
- **"Belirsiz" seçeneği:** Modele bilmediğini söyleme izni verin. Aksi halde boşlukları tahminle doldurur.
- **JSON çıktı:** Sonuçları CRM'e veya bir tabloya otomatik aktarmak için yapılandırılmış format şarttır.

### 6. Skorlama kartı oluşturun

Analiz çıktılarını tek bir görüşme skoruna dönüştürmek, trendleri izlemeyi kolaylaştırır. Basit bir 100 puanlık kart örneği:

| Kriter | Ağırlık |
|---|---|
| Problem ve iş etkisinin netleştirilmesi | 25 |
| Karar verici ve karar sürecinin tanımlanması | 20 |
| Bütçe veya zamanlama sinyalinin alınması | 15 |
| İtiraz yönetimi kalitesi | 15 |
| Net sonraki adım | 15 |
| Dinleme dengesi (konuşma oranı, soru sayısı) | 10 |

Ağırlıkları kendi satış sürecinize göre ayarlayın. Kısa döngülü, düşük tutarlı satışlarda "net sonraki adım" ağırlığını artırmak, kurumsal satışlarda ise "karar süreci" ağırlığını yükseltmek mantıklıdır.

### 7. Sonuçları CRM'e ve iş akışına bağlayın

Analiz bir panelde kalırsa kimse bakmaz. Çıktıların otomatik olarak gitmesi gereken yerler:

- **CRM fırsat kaydı:** MEDDIC alanları, rakip bilgisi, sonraki adım ve görüşme skoru ilgili alanlara yazılır.
- **Temsilciye özet:** Görüşmeden birkaç dakika sonra Slack veya e-posta ile "eksik kalan 2 bilgi ve önerilen takip soruları" mesajı gelir.
- **Yöneticiye uyarı:** Skoru belirli bir eşiğin altında kalan veya büyük bir fırsatta "karar verici belirsiz" sinyali taşıyan görüşmeler işaretlenir.

Bu akışı kod yazmadan kurmak mümkün. Kayıt geldiğinde transkripsiyonu tetikleyen, modeli çağıran ve sonucu CRM'e yazan bir iş akışı için [n8n ile B2B satış otomasyonu](/blog/n8n-ile-b2b-satis-otomasyonu-rehberi) rehberimizdeki yapıyı uyarlayabilirsiniz.

### 8. Koçluk döngüsünü kurun

Analizin asıl değeri koçlukta ortaya çıkar. Haftalık 30 dakikalık birebir görüşmelerde yönetici şu üç şeye odaklanabilir:

1. Temsilcinin haftalık ortalama skorundaki değişim
2. En sık düşük puan aldığı kriter (örneğin "karar süreci sorulmuyor")
3. O kriterle ilgili kayıttan 2 dakikalık somut bir kesit

Tespit edilen zayıf noktalar doğrudan pratiğe dönüştürülebilir. Örneğin fiyat itirazlarında sürekli zorlanan bir temsilci için gerçek itiraz cümleleri kullanılarak senaryolar hazırlanabilir. Bu konuda [yapay zekayla satış rol oynama eğitimi](/blog/yapay-zekayla-satis-rol-oynama-egitimi) yazımız, analizden çıkan bulguların eğitime nasıl dönüştürüleceğini anlatıyor.

## Hangi metrikleri takip etmelisiniz?

Her şeyi ölçmeye çalışmak yerine az sayıda ama anlamlı metrikle başlayın. Başlangıç için önerdiğimiz liste:

- **Konuşma oranı:** Keşif görüşmelerinde temsilcinin toplam konuşma süresinin yarısından az olması genellikle iyi bir işarettir. Demo görüşmelerinde bu oran doğal olarak yükselir. Görüşme türüne göre ayrı hedef koyun.
- **Açık uçlu soru sayısı:** "Nasıl", "neden", "ne gibi" ile başlayan sorular. Sayı tek başına anlamlı değildir ama kişinin kendi geçmiş ortalamasına göre düşüş, dikkat edilmesi gereken bir sinyaldir.
- **En uzun monolog:** Temsilcinin araya girilmeden konuştuğu en uzun süre. Birkaç dakikayı aşan monologlar müşterinin ilgisini kaybetme riskini artırır.
- **Sonraki adım netliği:** Görüşme, tarihi ve katılımcıları belli bir aksiyonla mı bitti? Bu, en basit ve en öngörücü metriklerden biridir.
- **Kalifikasyon tamamlanma oranı:** MEDDIC ya da BANT alanlarından kaçı dolduruldu?

Bu metrikleri haftalık olarak takım ve kişi bazında izleyin. Bir metriğin tek bir görüşmedeki değeri gürültüdür. Anlamlı olan, birkaç haftalık trendidir.

## Örnek senaryo: 35 dakikalık bir keşif görüşmesinin analizi

Somutlaştırmak için kurgusal bir örnek düşünelim. Lojistik yazılımı satan bir şirketin temsilcisi, orta ölçekli bir üretim firmasının operasyon müdürüyle ilk keşif görüşmesini yapıyor.

Yapay zeka analizinin çıktısı özetle şöyle olabilir:

- **Problem (Evet):** Müşteri, sevkiyat planlamasının Excel'de yapıldığını ve haftada birkaç kez teslimat gecikmesi yaşadıklarını söylüyor. Alıntı: "Her cuma öğleden sonra planlamayı yeniden yapmak zorunda kalıyoruz."
- **Metrik (Kısmen):** Gecikmelerin maliyeti konuşulmamış. Önerilen soru: "Bir teslimat geciktiğinde bu size ceza, ek nakliye ya da müşteri kaybı olarak ne kadara mal oluyor?"
- **Ekonomik alıcı (Hayır):** Bütçe onayının kimde olduğu sorulmamış.
- **Karar süreci (Belirsiz):** Müşteri "IT ile de konuşmamız lazım" demiş ama süreç netleştirilmemiş.
- **İtirazlar:** "Mevcut ERP ile entegre olur mu?" itirazına temsilci genel bir cevap vermiş. Puan: 2/5. Gerekçe: Somut entegrasyon örneği ya da teknik görüşme teklifi yok.
- **Rakip:** Bir yerel yazılım firmasının adı geçmiş.
- **Sonraki adım (Kısmen):** "Haftaya bir demo yapalım" denmiş ama tarih ve katılımcı belirlenmemiş.
- **Görüşme skoru:** 58/100

Temsilci bu özeti görüşmeden birkaç dakika sonra alıyor. Takip e-postasında demo için iki somut tarih öneriyor, IT sorumlusunun da katılmasını rica ediyor ve entegrasyon konusunda kısa bir teknik doküman ekliyor. Yönetici ise haftalık birebirde "ekonomik alıcıyı erken sorma" konusunu gündeme alıyor. Tek bir kayıt, hem fırsatı hem temsilciyi ileri taşıyan üç somut aksiyona dönüşmüş oluyor.

## Hazır araç mı, kendi sisteminiz mi?

İki ana yol var ve ikisinin de yeri var.

**Hazır conversation intelligence araçları** kayıt, transkripsiyon, analiz ve panel işini tek pakette sunar. Kurulum hızlıdır, CRM entegrasyonları genellikle hazırdır. Dezavantajları: kullanıcı başı ücretlendirme ekip büyüdükçe pahalılaşabilir, Türkçe doğruluk araçtan araca değişir ve analiz çerçevesini özelleştirme esnekliği sınırlı olabilir.

**Kendi kurduğunuz sistem** ise bir transkripsiyon servisi, bir dil modeli API'si ve bir otomasyon aracının (n8n, Make veya Zapier) birleşiminden oluşur. Avantajları: analiz çerçevesi tamamen size özeldir, veri akışını kontrol edersiniz, hacim arttıkça maliyet daha öngörülebilir olur. Dezavantajı ise kurulum ve bakım için teknik zaman gerektirmesidir.

Genel bir kural olarak: Ekibiniz küçükse ve hızlı başlamak istiyorsanız hazır bir araçla 4-6 haftalık pilot yapın. Analiz çerçeveniz netleştikçe ve özel ihtiyaçlarınız ortaya çıktıkça kendi akışınıza geçmeyi değerlendirin.

## Maliyeti ne kadar?

Maliyet seçtiğiniz yola ve hacme göre ciddi farklılık gösterir. Kendi kurduğunuz bir sistem için kabaca bir hesap yapalım. Rakamlar örnek amaçlıdır. Güncel fiyatları her zaman sağlayıcının sitesinden kontrol edin.

Varsayımlar:

- 10 temsilci
- Kişi başı haftada 15 görüşme
- Ortalama görüşme süresi 30 dakika

Hesap:

- Haftalık toplam kayıt: 10 × 15 × 30 = 4.500 dakika
- Aylık toplam: yaklaşık 18.000 dakika (300 saat)

**Transkripsiyon:** API tabanlı transkripsiyon servisleri genellikle dakika başına birkaç sentlik ya da daha düşük ücretler uygular. Dakika başına 0,01 dolar varsayımıyla aylık maliyet yaklaşık 180 dolar olur. Daha uygun fiyatlı modellerle bu rakam belirgin şekilde düşebilir.

**Analiz (dil modeli):** 30 dakikalık bir görüşmenin transkripti ortalama birkaç bin kelimedir. Görüşme başına analiz maliyeti, seçilen modele göre birkaç sentten birkaç on sente kadar değişir. Aylık yaklaşık 600 görüşme için bu kalem, model tercihine göre birkaç on dolardan birkaç yüz dolara uzanan bir aralıkta kalır.

**Otomasyon altyapısı:** Kendi sunucunuzda çalışan bir n8n kurulumu için düşük bir aylık sunucu maliyeti, bulut planları için ise kullanıma göre değişen bir abonelik ücreti söz konusudur.

**Gizli maliyet:** Kurulum ve bakım için harcanan insan zamanı. İlk kurulum birkaç günlük, sonrasındaki prompt iyileştirmeleri ise ayda birkaç saatlik bir emek gerektirir.

Hazır araçlarda ise maliyet genellikle kullanıcı başı aylık abonelik şeklindedir ve çoğu durumda yukarıdaki hesaptan daha yüksek çıkar. Ancak kurulum zamanını neredeyse sıfıra indirir. Hangi yolun daha mantıklı olduğunu görmek için kazanılan yönetici zamanını, kısalan onboarding süresini ve kapanış oranındaki değişimi birlikte değerlendirin.

## Sık yapılan hatalar

Birçok ekibin ilk denemede düştüğü tuzaklar şunlar:

1. **Çerçevesiz analiz:** "Bu görüşmeyi özetle" demek, hiçbir aksiyona dönüşmeyen genel metinler üretir. Analiz her zaman bir metodolojiye bağlanmalı.
2. **Transkript kalitesini kontrol etmemek:** Hatalı konuşmacı etiketleri, temsilcinin sözlerinin müşteriye atfedilmesine yol açar ve bütün analizi geçersiz kılar.
3. **Skoru cezalandırma aracına çevirmek:** Skorlar temsilcilere karşı bir denetim aracı gibi kullanılırsa ekip kayıttan kaçınmaya ya da "skora oynamaya" başlar. Sistemi bir gelişim aracı olarak konumlandırın ve bunu açıkça iletin.
4. **Model çıktısını doğrulamamak:** İlk haftalarda analizlerin bir kısmını yönetici gözüyle manuel kontrol edin. Modelin sistematik olarak yanıldığı noktaları prompt'a geri besleyin.
5. **Toplu içgörüleri kullanmamak:** Yalnızca tek tek görüşmelere bakmak, en değerli veriyi masada bırakmak demektir. Ayda bir kez tüm görüşmelerdeki itirazları ve rakip bahsedilmelerini kümeleyin, ürün ve pazarlama ekipleriyle paylaşın.
6. **Görüşme türlerini karıştırmak:** Keşif, demo ve kapanış görüşmelerini aynı skorlama kartıyla değerlendirmek yanıltıcı sonuçlar üretir. Her tür için ayrı kart kullanın.

## Outbound ekipleri için özel bir not

Soğuk arama ya da ilk temas görüşmeleri yapan SDR ekiplerinde analiz önceliği farklıdır. Burada en kritik sorular şunlardır: İlk 30 saniyede dikkat çekilebildi mi? Hangi açılış cümleleri görüşmeyi uzattı? Toplantı talebi hangi ifadelerle kabul edildi? Bu tür kısa görüşmelerin toplu analizi, hangi mesajın hangi segmentte işe yaradığını hızla ortaya koyar ve e-posta dizilerinize de doğrudan geri beslenebilir. Bu sürecin tamamını kendi bünyenizde kurmak yerine dış kaynakla yürütmek isteyen SaaS şirketleri için [SAAS Corner'ın B2B SaaS odaklı outbound satış ve lead generation hizmeti](https://saascorner.co) alternatif bir yol sunar.

## Sık sorulan sorular

### Satış görüşmesi kaydını yapay zekaya analiz ettirmek yasal mı?

Doğru yapıldığında evet, ancak karşı tarafın kayıt ve analiz konusunda önceden bilgilendirilmesi ve verinin KVKK'ya uygun şekilde işlenmesi gerekir. Özellikle verinin yurt dışındaki bir yapay zeka servisine gönderilmesi ayrıca değerlendirilmesi gereken bir konudur. Kurulumdan önce hukuk danışmanınızdan görüş almanız önerilir.

### Türkçe görüşmelerde yapay zeka analizi yeterince doğru çalışıyor mu?

Güncel transkripsiyon ve dil modelleri Türkçede genel olarak kullanılabilir düzeyde sonuç veriyor. Ancak sektörel terimler, ürün adları ve Türkçe-İngilizce karışık ifadelerde hata yapabiliyorlar. Kendi kayıtlarınızla birkaç örnek üzerinde test yapmak ve özel kelime listesi tanımlamak doğruluğu belirgin şekilde artırır.

### Görüşme analizi için hangi satış metodolojisini kullanmalıyım?

Ekibinizin zaten kullandığı ve CRM'inize işlenmiş metodolojiyi kullanmak en doğrusudur. Kısa döngülü, transaksiyonel satışlarda BANT çoğu zaman yeterlidir. Çok paydaşlı ve uzun döngülü kurumsal satışlarda MEDDIC gibi daha detaylı bir çerçeve daha anlamlı içgörü sağlar.

### Yapay zeka analizi satış yöneticisinin koçluğunun yerini alır mı?

Hayır. Yapay zeka, yöneticinin hangi görüşmeye ve hangi beceriye odaklanması gerektiğini gösterir ve dinleme yükünü büyük ölçüde azaltır. Ancak bağlamı yorumlamak, temsilciyi motive etmek ve gelişim planı kurmak hâlâ yöneticinin işidir. En iyi sonuç, ikisinin birlikte çalıştığı modelde alınır.

## Sonuç

Satış görüşme kayıtları, çoğu şirketin elinde olup kullanmadığı en zengin veri kaynaklarından biridir. Yapay zeka bu veriyi ölçeklenebilir hale getirir. Her görüşme aynı çerçeveyle değerlendirilir, eksik kalifikasyon bilgileri anında görünür, temsilciler somut geri bildirim alır ve yöneticiler zamanlarını gerçekten müdahale gerektiren fırsatlara ayırır. Başarının anahtarı araçtan çok süreçtir: temiz kayıt, doğru transkript, net bir analiz çerçevesi, yapılandırılmış çıktı ve bulguları koçluğa bağlayan düzenli bir döngü.

Küçük başlayın. Tek bir görüşme türü, tek bir skorlama kartı ve 4-6 haftalık bir pilot, sistemin ekibinize nasıl değer kattığını görmek için yeterlidir. Görüşme kayıtlarınızı CRM'inize ve koçluk sürecinize bağlayan bir analiz akışı kurmak istiyorsanız, [Sales Corner ekibiyle bir görüşme planlayın](/iletisim). İhtiyacınıza uygun kurulumu birlikte tasarlayalım.
