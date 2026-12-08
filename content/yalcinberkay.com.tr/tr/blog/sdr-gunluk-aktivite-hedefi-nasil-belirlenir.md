---
title: "SDR Günlük Aktivite Hedefi Nasıl Belirlenir?"
description: "Outbound ekiplerde SDR'lar için günlük arama, e-posta ve bağlantı isteği hedefini randevu oranından geriye doğru hesaplayıp örneklerle gösteriyoruz."
date: "2026-12-08"
category: "Outbound"
image: "https://images.pexels.com/photos/7580647/pexels-photo-7580647.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "SDR Günlük Aktivite Hedefi Nasıl Belirlenir?"
---

SDR günlük aktivite hedefi, **gelir hedefinden geriye doğru hesaplanarak** belirlenir. Önce bir SDR'ın ayda kaç nitelikli toplantı üretmesi gerektiği netleştirilir. Sonra kendi huninizdeki dönüşüm oranlarıyla bu toplantılar için kaç kişiye, hangi kanaldan, kaç kez dokunulacağı çıkarılır ve sonuç iş günü sayısına bölünür. Bu sayı tek başına yeterli değildir: aktivite hedefi kanala, segmente ve SDR'ın kıdemine göre ayarlanmalı, yanında mutlaka kalite ve sonuç metrikleri de takip edilmelidir.

Bu yazıda "günde 80 arama, 50 e-posta" gibi ezbere rakamların neden işe yaramadığını anlatacağım. Ardından kendi ekibiniz için savunulabilir bir günlük hedefi adım adım nasıl kuracağınızı göstereceğim. Hesap örneklerindeki oranlar varsayımdır. Amaç size hazır bir rakam vermek değil, kendi verinizle doldurabileceğiniz bir model sunmak.

## Neden "günde 100 arama" yaklaşımı yanıltıcı?

Pek çok şirket SDR hedefini başka bir şirketten duyduğu ya da bir blog yazısında okuduğu rakamla belirler: günde 100 arama, 60 e-posta, 20 LinkedIn mesajı. Bu yaklaşımın üç temel sorunu var.

**Birincisi, huniniz size özeldir.** Aynı aktivite sayısı, KOBİ'lere düşük fiyatlı bir yazılım satan ekipte ayda 25 toplantı üretebilir. Kurumsal holdinglere altı haneli proje satan bir ekipte ise 3 toplantıya bile ulaşmayabilir. Bağlanma oranı, karar vericiye ulaşma oranı ve görüşmeden toplantıya dönüşüm sektörden sektöre çok farklıdır.

**İkincisi, sabit sayılar yanlış davranışı ödüllendirir.** "Günde 100 arama" hedefi olan bir SDR, araştırma yapmadan listeyi tarar, sesli mesaja düşen aramaları da sayar ve kısa görüşmeleri hızlıca kapatır. Hedefi tutturur ama pipeline'a katkısı azalır.

**Üçüncüsü, kanal karması değişti.** Bugün iyi bir outbound akışı arama, e-posta ve LinkedIn'i birlikte kullanır. Tek bir kanala sayı koymak, sekansın bütününü görmeyi engeller. Bu konuyu [outbound satış sekansının adım adım kurulumu](/blog/outbound-satis-sekansi-nasil-kurulur) yazısında detaylı ele almıştım. Aktivite hedefi, sekans tasarımınızın doğal bir sonucu olmalıdır.

## Hesaplamaya nereden başlamalı?

Doğru başlangıç noktası aktivite değil, **sonuçtur.** Sorulacak ilk soru "SDR günde kaç arama yapsın?" değil, "Bu SDR'ın ayda kaç nitelikli toplantı üretmesi gerekiyor?" olmalıdır.

Bu sayıya ulaşmak için şu zinciri kurarsınız:

1. **Gelir hedefi:** Satış ekibinin çeyreklik ya da yıllık yeni iş hedefi.
2. **Ortalama anlaşma büyüklüğü:** Geçmiş kazanılmış fırsatlardan hesaplanır.
3. **Gereken kazanılmış anlaşma sayısı:** Gelir hedefi bölü ortalama anlaşma büyüklüğü.
4. **Fırsattan kazanıma dönüşüm oranı:** AE'lerin nitelikli fırsatları ne oranda kapattığı.
5. **Toplantıdan fırsata dönüşüm oranı:** SDR'ın ayarladığı toplantıların ne kadarının gerçek fırsata dönüştüğü.
6. **Gereken toplantı sayısı:** Bunların hepsinden geriye doğru çıkan rakam.

Bu zincir, kota tasarımıyla doğrudan bağlantılıdır. Eğer AE kotalarınız henüz net değilse, önce [satış ekibinde kotanın nasıl belirlendiğine](/blog/satis-ekibinde-kota-nasil-belirlenir) bakmanızı öneririm. SDR hedefi, AE kotasının üzerine kurulur. Temel sağlam değilse üstündeki her şey sallanır.

## Adım adım örnek hesap

Somut bir senaryo üzerinden gidelim. Rakamlar tamamen örnektir. Kendi CRM verinizle değiştirmeniz gerekir.

### 1. Toplantı hedefini çıkarın

- Bir AE'nin çeyreklik yeni iş hedefi: 1.200.000 TL
- Ortalama anlaşma büyüklüğü: 100.000 TL
- Gereken kazanılmış anlaşma: **12 / çeyrek**
- Fırsattan kazanıma dönüşüm: %25 → gereken nitelikli fırsat: **48 / çeyrek**
- Toplantıdan fırsata dönüşüm: %50 → gereken gerçekleşen toplantı: **96 / çeyrek**, yani **32 / ay**

Bu AE'yi iki SDR besliyorsa, SDR başına aylık hedef **16 gerçekleşen toplantı** olur. Bir SDR'ın kaç AE'yi besleyeceği ayrı bir planlama konusudur. Bunu [SDR ve AE oranı kadro planı rehberinde](/blog/sdr-ae-orani-nasil-belirlenir) anlatmıştım.

### 2. Gerçekleşmeyen toplantıları hesaba katın

Ayarlanan her toplantı gerçekleşmez. Bir kısmı iptal olur, bir kısmı ertelenir, bir kısmında karşı taraf gelmez. Gerçekleşme oranınız %80 ise:

- 16 / 0,80 = **20 ayarlanmış toplantı / ay**

### 3. Prospect başına toplantı oranını bulun

Burada kanal bazında tek tek oran hesaplamak yerine daha pratik bir yöntem öneririm: **sekansa giren her 100 kişiden kaç toplantı çıktığına** bakın. Bu oran arama, e-posta ve LinkedIn'in toplam etkisini tek rakamda toplar.

Sizin geçmiş verinize göre sekansı tamamlayan her 100 kişiden 4 toplantı çıkıyorsa:

- 20 / 0,04 = **500 yeni prospect / ay**
- 500 / 20 iş günü = **günde 25 yeni prospect sekansa eklenmeli**

Günlük aktivite hedefinin temel taşı bu sayıdır. Her şey bunun üzerine kurulur.

### 4. Sekans yapısından günlük aktiviteyi türetin

Diyelim ki sekansınız 15 iş gününe yayılan 9 adımdan oluşuyor:

- 4 e-posta (ilki kişiselleştirilmiş, diğerleri yarı otomatik)
- 3 telefon araması
- 2 LinkedIn adımı (bağlantı isteği + takip mesajı)

Sistem oturduğunda, yani SDR her gün 25 yeni kişi eklediğinde ve önceki haftalardan gelen kişiler sekansta ilerlediğinde, günlük iş yükü yaklaşık şöyle olur:

- **Arama:** 25 × 3 = **75 arama / gün**
- **E-posta:** 25 × 4 = 100 e-posta / gün. Bunun **25'i** elle kişiselleştirilmiş ilk temas, kalanı şablon üzerinden hızlı düzenleme.
- **LinkedIn:** 25 × 2 = **50 LinkedIn aksiyonu / gün**
- **Araştırma:** 25 yeni hesap için ön araştırma

Gördüğünüz gibi "75 arama" rakamı havadan gelmedi. Gelir hedefinden, dönüşüm oranlarından ve sekans tasarımından türedi. Bir yönetici "neden 75?" diye sorduğunda cevabınız hazır.

### 5. Gerçekçilik testi yapın

Hesap çıktı ama bu iş bir günde yapılabilir mi? Bunu mutlaka zaman bütçesiyle test edin.

| Aktivite | Adet | Birim süre | Toplam |
|---|---|---|---|
| Hesap araştırması | 25 | 4 dk | 100 dk |
| Kişisel ilk e-posta | 25 | 3 dk | 75 dk |
| Takip e-postaları | 75 | 0,5 dk | 38 dk |
| Arama (bağlanmayanlar dahil) | 75 | 1,5 dk ort. | 113 dk |
| LinkedIn aksiyonu | 50 | 1 dk | 50 dk |
| CRM güncelleme, not | — | — | 45 dk |
| **Toplam** | | | **~7 saat** |

Toplantılar, iç görüşmeler, koçluk ve molalar da eklendiğinde bu yük sınırda kalır. Böyle bir durumda üç seçeneğiniz vardır:

- Araştırma süresini kısaltmak için **veri kalitesini artırmak.** Hazır ve doğru iletişim bilgisi araştırma süresini ciddi biçimde düşürür.
- Takip e-postalarını **otomasyona** devretmek.
- Hedefi tutturmak yerine **dönüşüm oranını yükseltmeye** odaklanmak. 100 kişiden 4 değil 5 toplantı çıkarsa, günlük yeni prospect ihtiyacı 25'ten 20'ye düşer.

Bu son madde çoğu zaman gözden kaçar. Aktivite hedefini düşürmenin en sağlıklı yolu, daha çok çalışmak değil, daha iyi hedeflemektir.

## Kanal bazında hedef koyarken nelere dikkat etmeli?

Toplam modeli kurduktan sonra her kanalın kendine özgü dinamiğini hesaba katın.

### Telefon araması

Arama sayısı en kolay şişirilen metriktir. Bu yüzden yalnızca "yapılan arama" değil, **bağlantı (karşı tarafla konuşma)** sayısını da takip edin. Bağlantı başına toplantı oranı, SDR'ın konuşma becerisini gösterir. Arama başına toplantı oranı ise hem liste kalitesini hem de doğru saatte arama disiplinini yansıtır.

Pratik öneri: Aramaları gün içine dağıtmak yerine 60-90 dakikalık **odaklı arama blokları** halinde planlayın. Karar vericilere ulaşmanın daha kolay olduğu saatleri kendi verinizden bulun ve blokları oraya yerleştirin. Konuşma kalitesini artırmak için [soğuk arama senaryosu yazımı](/blog/soguk-arama-senaryosu-nasil-yazilir) üzerine çalışmak, arama sayısını artırmaktan genellikle daha fazla toplantı getirir.

### E-posta

E-postada hacim sınırsız gibi görünür ama değildir. Hem teslim edilebilirlik riski hem de KVKK yükümlülükleri hacme doğal bir tavan koyar. Bu yüzden e-posta hedefini "gönderilen e-posta" olarak değil, **"kişiselleştirilmiş ilk temas"** olarak koymanızı öneririm. Takip e-postaları sekans otomasyonuyla zaten çıkar. SDR'ın asıl emeği ilk mesajdadır.

### LinkedIn

LinkedIn'de platformun kendi limitleri var ve agresif hacim hesabın kısıtlanmasına yol açabilir. Burada hedef haftalık düşünülmeli. Günlük bağlantı isteği sayısı makul tutulmalı, kabul edilen bağlantılara yapılan anlamlı takip mesajları da ayrı ölçülmelidir. SDR'ların kişisel profilleri de bu kanalın verimini doğrudan etkiler. Profil ve içerik tarafında destek arıyorsanız [Social Media Corner'ın B2B LinkedIn yönetimi](https://socialmediacorner.co) bu açığı kapatmak için iyi bir seçenek.

## Segmente göre hedef nasıl değişir?

Aynı ekipte farklı segmentlere çalışan SDR'lara aynı hedefi vermek en yaygın hatalardan biridir.

**KOBİ / hacim segmenti:**
- Hesap başına araştırma süresi kısa (1-3 dakika)
- Günlük yeni prospect sayısı yüksek
- Arama hacmi yüksek, karar verici genellikle tek kişi
- Aktivite hedefi daha belirleyici

**Orta ölçekli şirketler:**
- Hesap başına 2-3 kişiye ulaşılır
- Araştırma süresi orta (5-10 dakika)
- Kişiselleştirme belirgin şekilde daha önemli

**Kurumsal segment:**
- Hesap başına 5-10 kişilik bir karar ağı hedeflenir
- Bir hesabı hazırlamak 30 dakikayı bulabilir
- Günlük yeni hesap sayısı düşük (örneğin 5-8), ama hesap başına temas sayısı yüksek
- Burada "günde 75 arama" gibi bir hedef anlamsızdır. Hedef **hesap bazlı** kurulmalıdır: haftada kaç hesap tam haritalandı, kaç farklı kişiye ulaşıldı, kaç hesapta çok kişili temas sağlandı?

Kurumsal tarafta SDR'ın çalışacağı hesap havuzunu kimin, nasıl dağıttığı da hedefi doğrudan etkiler. Hesap dağılımı adil değilse aktivite hedefi de adil olmaz.

## Liste kalitesi aktivite hedefini nasıl etkiler?

Modelin en hassas değişkeni, sekansa giren 100 kişiden kaç toplantı çıktığıdır. Bu oranı en çok etkileyen şey de liste kalitesidir. Yanlış unvan, geçersiz telefon, yanlış sektör ya da ICP dışı şirketler oranı düşürür ve günlük aktivite ihtiyacını katlar.

Bir örnek: Toplantı oranınız %4 yerine %2 ise, aynı 20 toplantı için ayda 500 değil 1.000 prospect gerekir. Bu da günlük 25 değil 50 yeni kişi demektir. Hiçbir SDR bu yükü kaliteyi bozmadan taşıyamaz.

Bu yüzden aktivite hedefi koymadan önce veri tarafını sağlamlaştırın. ICP tanımınızı netleştirin, unvan ve şirket büyüklüğü filtrelerini kesinleştirin, iletişim verilerini doğrulayın. Ben veri ve sekans tarafında [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi araçların araştırma süresini ciddi biçimde kısalttığını gözlemliyorum. Yine de hangi araç olursa olsun, liste ICP disiplininden geçmeden SDR'a teslim edilmemeli. Liste oluşturma ve SDR yönetimini tamamen dışarıdan almak isteyen B2B SaaS şirketleri için [SAAS Corner'ın outbound ve lead generation hizmeti](https://saascorner.co) de değerlendirilebilecek bir alternatif.

## Yeni bir SDR'a ilk günden tam hedef verilmeli mi?

Hayır. Yeni başlayan bir SDR'a ilk haftadan tam hedef vermek hem motivasyonu kırar hem de kalitesiz aktiviteye zorlar. Kademeli bir rampa planı kullanın:

- **1-2. hafta:** Ürün, ICP ve araç eğitimi. Aktivite hedefi yok, gözlem ve rol çalışması var.
- **3-4. hafta:** Tam hedefin %40-50'si. Odak doğru prospect seçimi ve mesaj kalitesi.
- **5-8. hafta:** Tam hedefin %70-80'i. Toplantı hedefi devreye girer ama düşük tutulur.
- **9. haftadan itibaren:** Tam aktivite ve toplantı hedefi.

Rampa süresi ürün karmaşıklığına göre uzayabilir. Teknik bir ürün satıyorsanız 3 ay normaldir. Rampa döneminde aktiviteden çok **öğrenme göstergelerine** bakın: Görüşme kayıtlarında ICP'ye uygun sorular soruluyor mu, itirazlara verilen cevaplar gelişiyor mu?

## Aktivite hedefi tek başına yeterli mi?

Değil. Yalnızca aktiviteye bakan bir yönetici, yoğun çalışan ama sonuç üretmeyen bir SDR ile verimli çalışan bir SDR'ı ayırt edemez. Dengeli bir skor kartı üç katmandan oluşmalıdır:

**1. Aktivite metrikleri (girdi):**
- Günlük yeni prospect sayısı
- Arama, kişisel e-posta ve LinkedIn aksiyonları

**2. Dönüşüm metrikleri (süreç):**
- Bağlantı başına olumlu görüşme oranı
- E-posta yanıt oranı ve olumlu yanıt oranı
- 100 prospect başına toplantı

**3. Sonuç metrikleri (çıktı):**
- Ayarlanan ve gerçekleşen toplantı
- AE tarafından nitelikli kabul edilen toplantı
- SDR kaynaklı pipeline değeri

Bu üç katmanı birlikte okuduğunuzda koçluk konuşmaları netleşir. Aktivite yüksek, dönüşüm düşükse sorun mesajda ya da listededir. Aktivite düşük, dönüşüm yüksekse SDR iyi ama zaman yönetiminde destek gerekiyordur. İkisi de iyi ama toplantılar fırsata dönmüyorsa nitelendirme kriterlerini AE'lerle birlikte gözden geçirmek gerekir.

Bu metriklerin bireysel düzeyde nasıl izleneceğini [satış temsilcisi kişisel KPI takibi](/blog/satis-temsilcisi-kisisel-kpi-takibi) yazısında anlattım. Ekip düzeyinde görünürlük için de bu metrikleri tek ekranda toplayan bir [yönetici odaklı CRM dashboard'u](/blog/crm-dashboard-nasil-kurulur) kurmanızı öneririm.

## Hedef ne sıklıkla revize edilmeli?

Aktivite hedefi bir kez belirlenip unutulacak bir rakam değildir. Önerdiğim ritim şöyle:

- **Haftalık:** Aktivite ve toplantı gerçekleşmesine bakın, ama hedefi değiştirmeyin. Bir haftalık veri gürültülüdür.
- **Aylık:** Dönüşüm oranlarını güncelleyin. 100 prospect başına toplantı oranı belirgin şekilde değiştiyse modeli yeniden çalıştırın.
- **Çeyreklik:** Gelir hedefi, ortalama anlaşma büyüklüğü ve SDR-AE oranı değiştiyse hedefi baştan kurun.

Bir de şu kuralı benimseyin: **Hedef değişikliği her zaman veriyle gerekçelendirilmelidir.** "Bu ay rakamlar kötü, aktiviteyi %20 artıralım" yaklaşımı genellikle kalitesiz hacim üretir. Önce hangi dönüşüm adımının bozulduğunu bulun, sonra müdahale edin.

## En sık yapılan hatalar

Sahada en çok karşılaştığım hataları kısaca toparlayayım:

- **Başka şirketin rakamını kopyalamak:** Huniniz farklıysa rakam da farklı olmalı.
- **Sadece arama sayısını ölçmek:** Bağlantı ve görüşme kalitesi görünmez hale gelir.
- **Kurumsal ve KOBİ SDR'larına aynı hedefi vermek:** İki iş birbirinden tamamen farklıdır.
- **CRM'e girilmeyen aktiviteyi yok saymamak ya da girilen her şeyi kabul etmek:** Aktivite tanımlarını netleştirin. Örneğin "5 saniyeden kısa aramalar sayılmaz" gibi kurallar koyun.
- **Rampa dönemini atlamak:** Yeni SDR'ı ilk ayda yakmak, ekip içi devir hızını artırır.
- **Hedefi tutturan ama toplantı getirmeyen SDR'ı ödüllendirmek:** Prim ve tanınma sonuçla bağlantılı olmalıdır.

## Sık sorulan sorular

### Bir SDR günde kaç arama yapmalı?

Herkes için geçerli tek bir sayı yoktur. Günlük arama hedefi, aylık toplantı hedefinizden, prospect başına toplantı oranınızdan ve sekansınızdaki arama adımı sayısından türetilmelidir. Örneğin günde 25 yeni prospect ekleyen ve sekansında 3 arama adımı olan bir SDR için yaklaşık 75 arama mantıklı bir hedeftir.

### Aktivite hedefi mi, toplantı hedefi mi daha önemli?

Toplantı hedefi asıl hedeftir, aktivite hedefi ise ona ulaşmanın planıdır. Aktivite hedefi özellikle yeni SDR'lar ve dönüşüm verisinin henüz oturmadığı dönemler için yön gösterir. Olgun bir ekipte prim ve değerlendirme ağırlıklı olarak toplantı ve pipeline sonuçlarına bağlanmalıdır.

### Kurumsal satışta günlük aktivite hedefi nasıl belirlenir?

Kurumsal satışta günlük arama ya da e-posta sayısı yerine hesap bazlı hedefler daha anlamlıdır. Haftada kaç hesabın tam haritalandığı, hesap başına kaç farklı karar vericiye ulaşıldığı ve kaç hesapta çok kişili temas kurulduğu takip edilmelidir. Günlük yeni hesap sayısı düşük, hesap başına derinlik yüksek tutulur.

### SDR hedefi ne zaman güncellenmeli?

Dönüşüm oranları aylık olarak gözden geçirilmeli ve belirgin bir değişim varsa model yeniden hesaplanmalıdır. Gelir hedefi, ortalama anlaşma büyüklüğü ya da ekip yapısı değiştiğinde ise hedef çeyreklik olarak baştan kurulmalıdır. Haftalık dalgalanmalara göre hedef değiştirmek genellikle yanlış sonuçlar doğurur.

## Sonuç

SDR günlük aktivite hedefi tahminle değil, hesapla belirlenir. Gelir hedefinden toplantı ihtiyacına, oradan prospect sayısına ve sekans tasarımına doğru ilerlediğinizde, her rakamın arkasında bir gerekçe olur. Bu modeli zaman bütçesiyle test edin, segmente ve kıdeme göre ayarlayın, yanına mutlaka dönüşüm ve sonuç metriklerini ekleyin. En önemlisi de şunu unutmayın: Aktivite hedefini düşürmenin en sağlıklı yolu daha iyi liste, daha iyi mesaj ve daha iyi hedeflemedir.

Kendi ekibiniz için SDR hedef modelini kurmak, mevcut huninizi analiz etmek ya da outbound operasyonunuzu baştan tasarlamak istiyorsanız [Berkay Yalçın](/tr) sayfası üzerinden benimle iletişime geçebilirsiniz. Verilerinizle birlikte oturup size özel bir model çıkaralım.
