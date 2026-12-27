---
title: "Yapay Zekayla Fırsat Skoru (Deal Scoring) Nasıl Kurulur?"
description: "Açık fırsatların kazanma olasılığını yapay zekayla puanlamak için veri kaynakları, model adımları, örnek skor tablosu ve sık yapılan hatalar."
date: "2026-12-27"
category: "Yapay Zeka"
image: "https://images.pexels.com/photos/5833796/pexels-photo-5833796.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Yapay Zekayla Fırsat Skoru (Deal Scoring) Nasıl Kurulur?"
alt: "ai-deal-scoring"
---

Yapay zekayla fırsat skoru kurmak, açık fırsatlarınızın kapanma olasılığını 0–100 arası bir puanla tahmin eden bir sistem oluşturmak demektir. Bu sistem geçmişte kazandığınız ve kaybettiğiniz fırsatların verisini, CRM'deki etkileşim sinyallerini ve görüşme içeriklerini birlikte kullanır. Kurulum özetle şu adımlardan oluşur: net bir hedef tanımı, temiz geçmiş veri, doğru sinyallerin seçimi, kural tabanlı skorla yapay zekâ analizini birleştiren hibrit bir model, geriye dönük test ve skorun satış ekibinin günlük iş akışına bağlanması.

Çoğu B2B satış ekibinde pipeline'ın büyük bölümü "iyimser tahmin" ile yönetilir. Satış temsilcisi bir fırsatı "Teklif" aşamasına taşır ve forecast'te o fırsat yüzde 60 olasılıkla görünür. Oysa karar verici üç haftadır e-postalara dönmüyordur. Fırsat skoru tam bu boşluğu kapatır: aşama bilgisine değil, fırsatın gerçek davranışına bakar. Bu rehberde deal scoring modelini sıfırdan nasıl kuracağınızı, hangi verileri kullanacağınızı, örnek bir skor kartını ve sık yapılan hataları adım adım anlatıyoruz.

## Fırsat skoru nedir, lead skorundan farkı ne?

İki kavram sıkça karıştırılır. Ancak pipeline'ın farklı noktalarında çalışırlar:

- **Lead scoring**, henüz satış fırsatına dönüşmemiş bir kişinin ya da şirketin ne kadar uygun ve ilgili olduğunu ölçer. Soru şudur: "Bu lead'le satış ekibi konuşmalı mı?"
- **Deal scoring** ise açılmış bir fırsatın kapanma olasılığını ölçer. Soru şudur: "Bu fırsat bu çeyrekte kazanılacak mı ve ne yapmamız gerekiyor?"

Lead scoring çoğunlukla firmografik uyum (sektör, çalışan sayısı, unvan) ve pazarlama etkileşimine (web ziyareti, içerik indirme) dayanır. Deal scoring ise satış sürecinin içinden gelen sinyallere odaklanır: paydaş sayısı, karar vericiye erişim, aşamalar arası geçiş hızı, son temas tarihi, görüşmelerde konuşulan bütçe ve zamanlama gibi. Lead tarafını henüz kurmadıysanız önce [B2B lead scoring modelini adım adım kurmak](/blog/b2b-lead-scoring-nasil-yapilir) iyi bir başlangıç olur. İki skor birbirini besler.

## Neden kural tabanlı skor yetmiyor, yapay zekâ ne katıyor?

Klasik yöntem bir puan tablosudur: "Karar verici toplantıya katıldıysa +15, bütçe onaylandıysa +20, 14 gündür temas yoksa –10." Bu yaklaşım şeffaftır ve kolay kurulur. Ancak üç önemli zayıflığı vardır:

1. **Ağırlıklar tahmine dayanır.** Bütçe onayının 20 puan mı, 35 puan mı etmesi gerektiğini çoğu zaman satış yöneticisinin sezgisi belirler.
2. **Yapılandırılmamış veriyi okuyamaz.** Görüşme notlarında geçen "Yönetim kurulu bu yıl yatırımları dondurdu" cümlesi CRM alanlarına yansımaz ve skor bu bilgiyi görmez.
3. **Kendini güncellemez.** Pazar, ürün ya da müşteri profili değiştiğinde tablo eski kalır.

Yapay zekâ burada iki farklı katman ekler:

- **Makine öğrenmesi modeli** (lojistik regresyon, gradient boosting gibi), geçmiş kazanılan ve kaybedilen fırsatlara bakarak hangi sinyalin sonuca gerçekten ne kadar etki ettiğini hesaplar. Ağırlıkları sezgi yerine veri belirler.
- **Büyük dil modeli (LLM)** ise görüşme notlarını, e-posta yazışmalarını ve toplantı transkriptlerini okur. Bunları "bütçe netliği", "aciliyet", "rakip varlığı" ve "itiraz türü" gibi yapılandırılmış alanlara çevirir.

Pratikte en iyi sonucu veren yaklaşım **hibrit** olandır. Bu yaklaşımda temel skoru kural ya da istatistiksel model üretir. LLM ise metin içeriğinden ek sinyal çıkarır ve skorun neden o seviyede olduğunu düz bir dille açıklar.

## Kurulumdan önce hangi verilere ihtiyacınız var?

Model, beslendiği verinin kalitesini aşamaz. Başlamadan önce şu dört veri grubunu kontrol edin:

**1. Kapanmış fırsat geçmişi**
Kazanılan ve kaybedilen fırsatlar, kapanış tarihleri, tutarları ve kayıp nedenleri. İstatistiksel bir model için kabaca birkaç yüz kapanmış fırsat sağlıklı bir başlangıç sayılır. Daha azına sahipseniz kural tabanlı skor ve LLM analiziyle başlayıp veri biriktikçe modele geçmek daha gerçekçidir.

**2. Aşama geçmişi**
Her fırsatın hangi aşamada kaç gün kaldığı. Birçok CRM bunu otomatik tutar. Tutmuyorsa aşama değişikliklerini loglayan basit bir otomasyon kurun. Bu veriyi analiz etmek için [pipeline aşama dönüşüm oranlarını hesaplama](/blog/pipeline-asama-donusum-orani-hesaplama) yöntemine bakabilirsiniz. Dönüşüm oranları skorun temel referans noktalarını verir.

**3. Etkileşim verisi**
E-posta gönderim ve yanıt kayıtları, toplantılar, aramalar ve bu etkileşimlere katılan kişilerin unvanları.

**4. Metin verisi**
Görüşme notları, toplantı transkriptleri ve e-posta içerikleri. Bu veri yapay zekânın en çok değer kattığı alandır, ama en dağınık olanı da budur.

Veriyi hazırlarken en kritik iş **kayıp nedenlerini standartlaştırmaktır**. "Fiyat", "pahalı", "bütçe yok" ve "fiyat yüksek" dört ayrı kategori olarak duruyorsa model bunları birbirinden bağımsız sinyaller sanar. Bu temizlik için [kayıp fırsat analizi rehberindeki](/blog/kayip-firsat-analizi-nasil-yapilir) kategori yapısını kullanabilirsiniz.

## Yapay zekayla fırsat skoru adım adım nasıl kurulur?

### 1. Skorun neyi tahmin edeceğini netleştirin

"Kapanma olasılığı" tek başına belirsiz bir ifadedir. Hedefi zamanla sınırlayın. Örneğin: **"Bu fırsatın önümüzdeki 90 gün içinde kazanılma olasılığı."** Zaman sınırı olmayan bir skor, altı aydır sürünen bir fırsatla iki hafta içinde kapanacak bir fırsatı aynı puanda gösterebilir.

Ayrıca skorun kim tarafından, hangi karar için kullanılacağını da yazın. Satış temsilcisi önceliklendirme için, satış müdürü koçluk için, yönetim forecast için kullanabilir. Her kullanım farklı bir eşik ve farklı bir görünüm gerektirir.

### 2. Sinyalleri beş kategoride toplayın

Sinyal seçerken her biri için "Bu sinyal satışçı fırsat açtığı anda ölçülebilir mi?" sorusunu sorun. Kapanıştan sonra oluşan bilgileri (örneğin "sözleşme imzalandı") modele koymak sahte bir başarı yaratır. Buna veri sızıntısı denir.

Önerilen kategoriler:

- **Uyum sinyalleri:** Sektör, şirket büyüklüğü, ideal müşteri profiline (ICP) uyum, mevcut teknoloji altyapısı.
- **Paydaş sinyalleri:** Görüşmelere katılan farklı kişi sayısı, karar vericinin ya da bütçe sahibinin dahil olup olmadığı, şampiyon (içeride sizi savunan kişi) varlığı.
- **Hız sinyalleri:** Mevcut aşamada geçen gün sayısının, o aşamanın kazanılan fırsatlardaki ortalamasına oranı.
- **Etkileşim sinyalleri:** Son karşılıklı temastan bu yana geçen gün, müşteriden gelen e-posta oranı, bir sonraki adımın takvimde olup olmadığı.
- **İçerik sinyalleri (LLM ile):** Bütçe netliği, karar süreci netliği, aciliyet, rakip anılması, itiraz türü ve şiddeti.

### 3. LLM ile görüşme içeriğini yapılandırılmış veriye çevirin

Bu adım deal scoring'i "yapay zekâ destekli" yapan kısımdır. Her toplantı transkripti ya da not girişi sonrası bir LLM'e sabit bir şemayla analiz yaptırırsınız. Örnek bir talimat:

> "Aşağıdaki satış görüşmesi notunu oku. Şu alanları JSON olarak doldur: bütçe_durumu (onaylı / tartışılıyor / belirsiz / yok), karar_verici_katildi (evet/hayır), hedef_tarih (varsa), rakip_anildi (isim veya hayır), ana_itiraz (fiyat / entegrasyon / zamanlama / güven / diğer / yok), aciliyet (1-5). Notta açıkça geçmeyen bilgiyi tahmin etme, 'belirsiz' yaz."

Son cümle kritiktir. LLM'ler boşlukları doldurmaya meyillidir. "Tahmin etme" talimatı ve sabit seçenekli alanlar hatalı sinyal üretimini ciddi ölçüde azaltır. Transkriptlerin nasıl toplanıp işleneceğini [satış görüşme kayıtlarını yapay zekayla analiz etme](/blog/satis-gorusme-kayitlari-yapay-zeka-analizi) yazısında ayrıntılı anlattık.

### 4. İlk skor kartını kurun

Yeterli geçmiş veriniz yoksa ya da şeffaf bir başlangıç istiyorsanız, ağırlıklı bir skor kartıyla başlayın. Örnek bir yapı:

| Sinyal | Koşul | Puan |
|---|---|---|
| ICP uyumu | Tam uyum / kısmi / uyumsuz | +15 / +7 / 0 |
| Karar verici dahil | Evet | +15 |
| Paydaş sayısı | 3 ve üzeri | +10 |
| Bütçe durumu (LLM) | Onaylı / tartışılıyor | +15 / +7 |
| Sonraki adım takvimde | Evet | +10 |
| Aşama hızı | Ortalamadan hızlı / normal / 2 katından yavaş | +10 / +5 / –10 |
| Son karşılıklı temas | 7 günden az / 8–21 gün / 21 günden fazla | +10 / 0 / –15 |
| Aciliyet (LLM) | 4–5 | +10 |
| Rakip anıldı | Evet | –5 |
| Ana itiraz çözülmemiş | Evet | –10 |

Ham puanı 0–100 aralığına normalize edin. Ardından üç bant tanımlayın: **0–39 risk altında, 40–69 izlenmeli, 70–100 güçlü.**

### 5. Geçmiş veriyle geriye dönük test yapın

Skor kartını son 6–12 ayın kapanmış fırsatlarına uygulayın. Her fırsatın kapanıştan 30 gün önceki durumunu esas alın. Ardından bantlara göre gerçek kazanma oranlarına bakın. Sağlıklı bir modelde şu tabloyu görmeyi beklersiniz:

- 70+ bandındaki fırsatların kazanma oranı belirgin şekilde yüksek,
- 40–69 bandı ortada,
- 0–39 bandı belirgin şekilde düşük.

Bantlar arasında anlamlı fark yoksa ağırlıklar yanlıştır ya da sinyaller sonuçla ilişkili değildir. Bu noktada yeterli veriniz varsa bir makine öğrenmesi modeli (en basit hâliyle lojistik regresyon) aynı sinyallerle eğitilebilir. Model size hangi sinyalin gerçekten ne kadar etkili olduğunu söyler. Sık karşılaşılan bir sürpriz şudur: ekiplerin çok önemsediği "demo yapıldı" sinyali zayıf çıkar, "ikinci bir departmandan kişi toplantıya katıldı" sinyali ise beklenenden güçlü olur.

### 6. Skoru açıklanabilir hâle getirin

Satış temsilcisi "Bu fırsat neden 42?" sorusunun cevabını göremezse skora güvenmez ve kullanmaz. Her skorun yanına LLM'e kısa bir gerekçe yazdırın:

> "Skor 42 – izlenmeli. Olumlu: ICP'ye tam uyum, bütçe tartışılıyor. Olumsuz: Karar verici henüz görüşmelere katılmadı, son karşılıklı temas 18 gün önce, entegrasyon itirazı yanıtlanmamış. Önerilen adım: IT yöneticisiyle teknik doğrulama toplantısı planlayın."

Bu gerekçe skoru bir sayıdan bir **aksiyon listesine** dönüştürür.

### 7. Skoru iş akışına bağlayın

Skor CRM'de bir alan olarak durup kimse bakmıyorsa kurulum boşa gider. Somut tetikleyiciler tanımlayın:

- Skor bir haftada 15 puandan fazla düşerse fırsat sahibine ve yöneticisine bildirim gitsin.
- 70+ bandındaki fırsatlar haftalık forecast toplantısında ayrı listelensin.
- 40'ın altındaki ve 30 günden uzun süredir açık olan fırsatlar için "kapat ya da yeniden canlandır" görevi oluşsun.
- Her yeni toplantı notu kaydedildiğinde LLM analizi ve skor otomatik yeniden hesaplansın.

## Örnek: Bir fırsat nasıl skorlanır?

Bir yazılım şirketinin, 250 çalışanlı bir lojistik firmasıyla yürüttüğü bir fırsatı düşünelim.

- ICP'ye tam uyum: **+15**
- Operasyon direktörü ve bir finans uzmanı toplantıya katılmış, ama genel müdür yok. Karar verici dahil değil: **0**
- Paydaş sayısı 2: **0**
- LLM son görüşme notundan bütçe durumunu "tartışılıyor" olarak çıkarmış: **+7**
- Sonraki toplantı takvimde: **+10**
- Teklif aşamasında 24 gün geçmiş, kazanılan fırsatlarda bu aşamanın ortalaması 12 gün. Yani iki katı süre: **–10**
- Son karşılıklı temas 9 gün önce: **0**
- Aciliyet LLM'e göre 3: **0**
- Rakip anılmış: **–5**
- Fiyat itirazı çözülmemiş: **–10**

Ham puan: 15 + 7 + 10 – 10 – 5 – 10 = **7**. Skor kartının teorik minimum ve maksimumuna göre normalize edildiğinde fırsat yaklaşık **35** puanla "risk altında" bandına düşer. Satış temsilcisi bu fırsatı forecast'te yüzde 60 olasılıkla gösteriyordu. Skor ise iki somut eksiğe işaret ediyor: karar verici eksik ve fiyat itirazı açık. Bu noktada fiyat itirazına yönelik değer odaklı bir revizyon ve genel müdürle kısa bir yönetici görüşmesi talep etmek mantıklı adımlardır.

## Hangi araçlarla kurulur?

Üç temel yaklaşım vardır:

**1. CRM'in yerleşik yapay zekâ özellikleri**
Bazı büyük CRM platformları, belirli paket seviyelerinde fırsat skorlaması sunar. Avantajı kurulumun hızlı olmasıdır. Dezavantajı ise modelin kara kutu olması ve Türkçe görüşme notlarını analiz etme kapasitesinin değişkenlik göstermesidir.

**2. No-code otomasyon + LLM**
Make, n8n ya da Zapier gibi bir otomasyon aracıyla CRM'den veri çekilir, LLM API'sine gönderilir ve skor CRM'e geri yazılır. KOBİ'ler ve orta ölçekli ekipler için en esnek ve maliyet etkin yoldur. Skor kartını tamamen kendi satış sürecinize göre tasarlayabilirsiniz.

**3. Özel geliştirilmiş model**
Binlerce kapanmış fırsatı olan ekipler için veri ambarı üzerinde eğitilen bir makine öğrenmesi modeli ve LLM katmanı kurulabilir. En isabetli sonuçları verir ama veri mühendisliği kaynağı gerektirir.

Seçim yaparken entegrasyon kolaylığı, veri güvenliği ve Türkçe performansı gibi kriterleri birlikte değerlendirmek gerekir. Satış süreci, CRM yapısı ve otomasyonların bütüncül tasarımı için grubumuzun çatı şirketi [Corner Group'un strateji ve otomasyon yaklaşımına](https://cornergroup.co) da göz atabilirsiniz.

## Maliyeti ne kadar?

Maliyet seçtiğiniz yaklaşıma göre değişir ve üç kalemden oluşur:

- **Araç lisansları:** Yerleşik yapay zekâ özellikleri genellikle CRM'in üst paketlerinde yer alır. Bu da kullanıcı başına lisans maliyetini artırır. No-code yaklaşımında otomasyon aracının aylık aboneliği eklenir.
- **LLM kullanım ücreti:** Fırsat başına analiz maliyeti genellikle düşüktür, çünkü bir görüşme notunun analizi birkaç bin token tutar. Örneğin ayda 200 aktif fırsat için fırsat başına ortalama dört analiz yapıyorsanız ayda yaklaşık 800 çağrı edersiniz. Güncel model fiyatlarıyla bu kalem çoğu ekip için toplam maliyetin küçük bir kısmıdır. Yine de seçtiğiniz modelin güncel fiyat listesiyle hesaplayın.
- **Kurulum ve bakım emeği:** Gerçek maliyet buradadır. Veri temizliği, skor kartı tasarımı, test ve ekip eğitimi ilk kurulumda birkaç haftalık iş yükü demektir. Sonrasında çeyrekte bir kalibrasyon gerekir.

Yatırımın geri dönüşünü değerlendirirken kazanılan zamanı, daha isabetli forecast'i ve erken müdahaleyle kurtarılan fırsatları hesaba katın. Bunun için [satış otomasyonu ROI hesaplama](/blog/satis-otomasyonu-roi-nasil-hesaplanir) yöntemini uygulayabilirsiniz.

## En sık yapılan hatalar nelerdir?

- **Aşamayı skorun ana bileşeni yapmak.** "Teklif aşamasında = yüksek skor" mantığı, temsilcinin fırsatı ileri taşımasıyla skorun şişmesine yol açar. Aşama bir sinyal olabilir, ama baskın sinyal olmamalıdır.
- **Veri sızıntısı.** Kapanış anında ya da sonrasında doldurulan alanları modele eklemek, geriye dönük testte mükemmel sonuç verir ama gerçek hayatta çalışmaz.
- **LLM'in boşlukları doldurmasına izin vermek.** Sabit seçenekli alanlar ve "belirsiz" seçeneği kullanılmazsa model notlarda olmayan bütçe ya da tarih bilgisi uydurabilir.
- **Skoru temsilciyi cezalandırmak için kullanmak.** Skor bir performans değerlendirme aracına dönüşürse temsilciler CRM'e eksik veya iyimser veri girmeye başlar ve model bozulur.
- **Kalibrasyonu ihmal etmek.** Yeni ürün, fiyat değişikliği ya da yeni bir hedef segment, sinyallerin ağırlığını değiştirir. Çeyrekte bir geriye dönük test yapın.
- **Açıklama olmadan sayı göstermek.** Gerekçesiz skor, ekip tarafından hızla görmezden gelinir.

## Fırsat skoru satış yönetiminde nasıl kullanılır?

Skorun değeri, satış yönetiminin ritmine nasıl yerleştiğiyle ortaya çıkar:

- **Haftalık pipeline toplantısı:** Tüm fırsatları tek tek konuşmak yerine skoru en çok düşen fırsatlarla ve 40–69 bandındaki büyük tutarlı fırsatlarla başlayın.
- **Forecast:** Temsilcinin tahmini ile model skorunu yan yana koyun. İkisi arasında 30 puandan büyük fark olan fırsatlar konuşulması gereken fırsatlardır.
- **Koçluk:** Bir temsilcinin fırsatlarında sürekli aynı sinyal eksikse, örneğin karar vericiye hiç ulaşılamıyorsa, bu doğrudan bir koçluk konusudur.
- **Pipeline üretimi:** Skor geçmişi, hangi kaynaklardan gelen fırsatların daha yüksek skorla başladığını da gösterir. Outbound kanalınızdan gelen fırsatların kalitesini artırmak istiyorsanız, B2B SaaS şirketleri için [outbound satış ve lead generation hizmeti sunan SAAS Corner](https://saascorner.co) ile pipeline'ın üst kısmını güçlendirebilirsiniz.

## KVKK açısından nelere dikkat edilmeli?

Görüşme transkriptleri ve e-postalar, müşteri tarafındaki kişilere ait kişisel veriler içerir. LLM'e veri gönderirken:

- Kullandığınız yapay zekâ sağlayıcısının veriyi model eğitimi için kullanıp kullanmadığını ve verinin hangi ülkede işlendiğini kontrol edin.
- Analiz için gerekmeyen kişisel verileri (telefon numarası, kişisel e-posta gibi) göndermeden önce maskeleyin.
- Görüşme kaydı alıyorsanız katılımcıları bilgilendirin ve aydınlatma metninizi güncelleyin.
- Skorun kişiler hakkında değil fırsatlar hakkında olduğunu, otomatik kararla kimsenin hak kaybına uğramadığını süreç dokümanınızda netleştirin.

Bu başlıkların ayrıntısını [satışta yapay zekâ kullanırken KVKK riskleri](/blog/satista-yapay-zeka-kvkk-riskleri) yazısında ele aldık.

## Sık sorulan sorular

### Fırsat skoru kurmak için kaç kapanmış fırsat gerekir?

Kural tabanlı bir skor kartı ve LLM analizi için minimum bir veri eşiği yoktur, bugün başlayabilirsiniz. İstatistiksel bir makine öğrenmesi modelinin anlamlı ağırlıklar üretebilmesi için ise kabaca birkaç yüz kazanılmış ve kaybedilmiş fırsat gerekir. Veri azsa skor kartıyla başlayıp veri biriktikçe modele geçmek en sağlıklı yoldur.

### Yapay zekâ fırsat skoru satış temsilcisinin tahmininden daha mı doğrudur?

Doğru kurulmuş bir model, iyimserlik yanlılığından etkilenmediği için genellikle daha tutarlı sonuç verir. Ancak temsilcinin müşteriyle kurduğu ilişkiden gelen bağlamı göremeyebilir. En iyi uygulama, iki tahmini yan yana gösterip aralarındaki büyük farkları konuşmaktır.

### Fırsat skoru ne sıklıkla güncellenmeli?

Skor, her yeni etkileşimde (toplantı notu, e-posta yanıtı, aşama değişikliği) otomatik olarak yeniden hesaplanmalıdır. Hiç etkileşim olmasa bile günde bir kez güncellemek gerekir, çünkü "son temastan bu yana geçen gün" gibi sinyaller zamanla değişir. Skor kartının ağırlıkları ise çeyrekte bir geriye dönük testle kalibre edilmelidir.

### Türkçe görüşme notlarında LLM'ler yeterince başarılı mı?

Güncel büyük dil modelleri Türkçe metinden bütçe, zamanlama ve itiraz gibi bilgileri çıkarmada genel olarak iyi sonuç verir. Başarıyı artırmanın yolu sabit seçenekli bir şema kullanmak, "belirsiz" seçeneği sunmak ve ilk haftalarda çıktıları örnekleme yoluyla manuel kontrol etmektir.

## Sonuç

Yapay zekayla fırsat skoru kurmak karmaşık bir veri bilimi projesi olmak zorunda değildir. Net bir hedefle (90 gün içinde kazanılma olasılığı), temizlenmiş geçmiş veriyle, beş kategoride seçilmiş sinyallerle ve görüşme içeriğini okuyan bir LLM katmanıyla birkaç hafta içinde çalışan bir sistem kurabilirsiniz. Asıl fark yaratan şey skorun kendisi değildir. Skorun açıklanabilir olması ve satış ekibinin haftalık ritmine bağlanmasıdır: düşen skorlar için bildirimler, forecast'te model ve temsilci karşılaştırması, koçluk için tekrarlayan eksik sinyaller.

Pipeline'ınızı sezgi yerine veriyle yönetmek ve fırsat skorlamayı CRM'inize entegre etmek istiyorsanız, mevcut sürecinizi birlikte değerlendirebiliriz. [Sales Corner ekibiyle bir görüşme planlayın](/iletisim) ve size uygun deal scoring kurgusunu birlikte tasarlayalım.
