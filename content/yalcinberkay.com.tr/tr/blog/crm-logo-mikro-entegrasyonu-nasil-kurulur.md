---
title: "CRM ile Logo ve Mikro Entegrasyonu: Nasıl Kurulur?"
description: "CRM ile Logo veya Mikro arasında veri akışını nasıl kuracağınızı, hangi alanları eşleyeceğinizi ve sık yapılan hataları adım adım anlatıyoruz."
date: "2026-12-20"
category: "CRM"
image: "https://images.pexels.com/photos/7108946/pexels-photo-7108946.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "CRM ile Logo ve Mikro Entegrasyonu: Nasıl Kurulur?"
---

CRM ile Logo veya Mikro entegrasyonu, **müşteri (cari) kartlarının, ürün ve fiyat listelerinin, siparişlerin, faturaların ve cari bakiyenin iki sistem arasında otomatik ve kurallı şekilde aktarılmasıdır**. Kurulum dört adımda özetlenebilir: Hangi verinin hangi sistemde "ana kayıt" olacağını belirlemek, alanları eşleştirmek, bir bağlantı yöntemi seçmek (hazır konektör, ara katman ya da API ile özel geliştirme) ve küçük bir veri setiyle test edip kademeli olarak canlıya almak. Doğru kurulduğunda satış ekibi teklifini CRM'de hazırlar, sipariş ERP'ye düşer, fatura ve tahsilat bilgisi CRM'e geri döner. Kimse aynı veriyi iki kez girmez.

Bu yazıda Türkiye'de B2B satış yapan şirketlerin büyük kısmının muhasebe ve ERP tarafında kullandığı Logo ve Mikro ürünlerini CRM'e bağlarken izlenecek yolu anlatıyorum. Teknik ekibe verebileceğiniz bir yol haritası, alan eşleştirme örneği, sık yapılan hatalar ve maliyet kalemlerini bulacaksınız. Amacım entegrasyonu bir yazılım projesi olarak değil, satış operasyonunun omurgası olarak ele almanıza yardımcı olmak.

## Neden CRM'i Logo veya Mikro'ya bağlamalısınız?

Entegrasyonu olmayan bir şirkette tipik akış şöyledir: Satış temsilcisi müşteriyle görüşür ve teklifi Excel'de hazırlar. Müşteri onay verince siparişi e-posta ile muhasebeye iletir. Muhasebe cari kartı Logo'da açar, siparişi elle girer, faturayı keser. Üç hafta sonra temsilci aynı müşteriyi tekrar aradığında müşterinin 45 gündür ödenmemiş bir faturası olduğundan haberi yoktur.

Bu akıştaki sorunlar somuttur:

- **Çift veri girişi:** Aynı firma adı, vergi numarası ve adres iki farklı sisteme iki farklı kişi tarafından yazılır. "ABC Makina San. Tic. A.Ş." bir yerde "ABC Makine" olarak geçer.
- **Kör satış:** Satışçı müşterinin açık bakiyesini, son sipariş tarihini ve ödeme alışkanlığını göremez. Riskli müşteriye yeni teklif verir.
- **Gerçek dışı raporlar:** CRM'de "kazanıldı" görünen fırsatın ne kadarının faturaya dönüştüğü bilinmez. Yönetim, pipeline ile ciro arasındaki farkı açıklayamaz.
- **Zaman kaybı:** 8 kişilik bir satış ekibinde her temsilcinin günde 20-30 dakikasını muhasebeye bakiye sormaya ve sipariş durumunu takip etmeye harcadığını düşünün. Bu, haftada yaklaşık 15-20 saatlik bir kayıp demektir.

Entegrasyon bu boşluğu kapatır. Daha önemlisi, CRM'i satış ekibinin "doldurmak zorunda olduğu form" olmaktan çıkarır ve işine yarayan bir araca dönüştürür.

## Hangi veriler hangi yönde akmalı?

Entegrasyon projelerinin çoğu teknik nedenlerle değil, **ana kayıt (master data) kararı verilmediği için** çöker. Her veri türü için tek bir sorunun cevabı net olmalıdır: Bu kaydın doğrusu hangi sistemde?

Benim önerdiğim varsayılan dağılım şöyle:

| Veri | Ana kayıt | Akış yönü | Not |
|---|---|---|---|
| Aday (lead) ve fırsat | CRM | Yalnızca CRM | ERP'ye gitmez |
| Cari kart (müşteri) | ERP | ERP → CRM, sınırlı CRM → ERP | Yeni müşteri CRM'de açılabilir ama onay ERP'de |
| İletişim kişileri | CRM | Yalnızca CRM ya da CRM → ERP | Muhasebe sadece fatura kişisini görür |
| Ürün / stok kartı | ERP | ERP → CRM | CRM'de ürün açılmamalı |
| Fiyat listesi | ERP | ERP → CRM | Döviz ve iskonto kuralları dahil |
| Teklif | CRM | CRM → ERP (isteğe bağlı) | Bazı şirketler teklifi ERP'de tutar |
| Sipariş | ERP (CRM'de başlar) | CRM → ERP, durum ERP → CRM | En kritik akış |
| Fatura | ERP | ERP → CRM | Yalnızca okuma |
| Cari bakiye / vade | ERP | ERP → CRM | Günlük ya da saatlik |
| Tahsilat | ERP | ERP → CRM | Özet seviyede yeterli |

Bu tabloyu satış müdürü, finans müdürü ve IT sorumlusu birlikte imzalamadan tek satır kod yazdırmayın. "Müşteri adresini satışçı mı değiştirir, muhasebe mi?" sorusu canlıya geçtikten sonra sorulursa iki sistem birbirinin üzerine yazmaya başlar.

## Entegrasyon yöntemleri nelerdir?

Logo ve Mikro'yu CRM'e bağlamanın beş temel yolu var. Hangisinin uygun olduğu CRM'inize, ERP sürümünüze ve iç teknik kapasitenize göre değişir.

### 1. Hazır konektör

Bazı yerli CRM ürünleri ve entegratör firmalar Logo ve Mikro için hazır entegrasyon modülleri sunar. Avantajı hızdır; temel cari, stok ve sipariş akışı genellikle birkaç gün içinde çalışır. Dezavantajı esnekliğin sınırlı olmasıdır. Özel alanlarınız, farklı depo yapınız ya da şirkete özgü onay akışınız varsa konektörün desteklemediği bir noktaya takılabilirsiniz. Seçim yaparken mutlaka kendi senaryonuzla demo isteyin, yalnızca broşüre güvenmeyin.

### 2. Ara katman (middleware / iPaaS)

CRM ile ERP arasına bir entegrasyon platformu ya da şirketin kendi sunucusunda çalışan bir servis konur. Bu katman iki tarafın API'lerini konuşur, veriyi dönüştürür, hataları kaydeder ve yeniden dener. Orta ve büyük ölçekli kurulumlar için en sağlıklı yöntem budur, çünkü ileride üçüncü bir sistem (e-ticaret, depo yönetimi) eklendiğinde mimari bozulmaz.

### 3. API üzerinden özel geliştirme

Logo ürünlerinde nesne katmanı ve REST tabanlı servis seçenekleri bulunur. Mikro'da da sürüme bağlı olarak API ve web servis imkânları vardır. Kullanılabilecek yöntem, sahip olduğunuz ürün ailesine (ör. Logo Tiger, Logo Go, Mikro'nun farklı sürümleri) ve lisans modüllerinize göre değişir. Bu yüzden ilk iş, iş ortağınızdan veya üreticiden **sizin sürümünüzde hangi entegrasyon arayüzünün açık olduğunu** yazılı olarak teyit etmektir.

### 4. Doğrudan veritabanı bağlantısı

Hem Logo hem Mikro genellikle Microsoft SQL Server üzerinde çalışır. Bu nedenle veritabanına doğrudan bağlanmak cazip görünür. **Okuma için** (bakiye, fatura listesi) kontrollü bir view üzerinden kullanılabilir. **Yazma için** kesinlikle önermiyorum. ERP'nin iş kurallarını, numaralandırma mantığını ve ilişkili tabloları atlayarak kayıt eklemek muhasebe tutarlılığını bozabilir, sürüm güncellemesinde entegrasyonun kırılmasına yol açabilir ve destek sorunları yaratabilir. Yazma işlemleri her zaman üreticinin sunduğu resmi arayüzden yapılmalıdır.

### 5. Dosya tabanlı aktarım

Excel veya XML ile periyodik içe/dışa aktarım. Geçici bir çözüm ya da çok küçük hacimler için kabul edilebilir. Kalıcı bir entegrasyon değildir; insan hatasına açıktır ve gerçek zamanlı bilgi vermez.

## Logo tarafında nelere dikkat etmelisiniz?

Logo'ya bağlanırken sahada en sık karşılaştığım konular şunlar:

- **Firma ve dönem yapısı:** Logo'da veriler firma ve dönem bazında ayrılır. Birden fazla firmanız varsa (ör. üretim şirketi ve ticaret şirketi) CRM'deki müşterinin hangi firmaya bağlanacağını kurgulamanız gerekir. Yeni mali döneme geçişte entegrasyonun doğru döneme yazdığını test edin.
- **Cari kodu standardı:** Logo'da cari kodlar çoğu zaman muhasebe tarafından belli bir mantıkla verilir (ör. 120.01.0001). CRM'den yeni müşteri açılacaksa kodu kimin üreteceği netleşmeli. Önerim, CRM'in geçici bir kayıt açması, kodu ERP'nin vermesi ve kodun CRM'e geri yazılmasıdır.
- **Özel kodlar ve yetki kodları:** Logo'daki özel kod alanları genellikle bölge, sektör ya da temsilci bilgisini taşır. Bunlar CRM'deki segment alanlarıyla eşleştirilirse raporlama çok güçlenir.
- **Kullanıcı ve lisans:** Entegrasyon servisinin Logo'ya bağlanması bir kullanıcı ya da lisans gerektirebilir. Bütçe yaparken bunu sorun.
- **İş ortağı (çözüm ortağı) desteği:** Logo projelerinin çoğu bir çözüm ortağı üzerinden yürür. Entegrasyonu başka bir ekip yapacaksa çözüm ortağınızı baştan sürece dahil edin; ERP'de yapılan özelleştirmeleri en iyi onlar bilir.

## Mikro tarafında nelere dikkat etmelisiniz?

Mikro'da da benzer prensipler geçerli, ancak birkaç noktayı ayrıca vurgulamak isterim:

- **Sürüm farkları:** Mikro'nun farklı ürün aileleri ve sürümleri arasında entegrasyon seçenekleri değişebilir. Eski bir sürüm kullanıyorsanız entegrasyon projesi, sürüm yükseltme kararını da beraberinde getirebilir. Bunu maliyet planına baştan ekleyin.
- **Sorumluluk merkezi ve proje kodları:** Mikro kullanıcıları genellikle satışları sorumluluk merkezi veya proje kodlarıyla izler. CRM'deki fırsat ya da temsilci bilgisi bu alanlara aktarılırsa satış bazlı kârlılık analizi mümkün hale gelir.
- **Sipariş ve irsaliye ayrımı:** Mikro'da sipariş, irsaliye ve fatura ayrı belgelerdir. CRM'e "sipariş sevk edildi" ve "faturalandı" durumlarını ayrı ayrı döndürmek, müşteri iletişimini netleştirir.
- **Döviz ve fiyat listeleri:** Dövizli satış yapıyorsanız kur kaynağını ve kurun hangi anda sabitleneceğini tanımlayın. Teklif günündeki kur ile sipariş günündeki kur farklıysa hangisinin geçerli olduğu iş kuralı olarak yazılmalı.

## Adım adım kurulum nasıl yapılır?

Aşağıdaki adımlar, hangi CRM'i ve hangi ERP'yi kullanırsanız kullanın geçerli olan bir proje akışıdır.

1. **Süreç haritasını çıkarın.** Teklif, sipariş, fatura ve tahsilat akışını bugün nasıl yapıyorsanız kutu kutu çizin. Kim, hangi sistemde, neyi, ne zaman giriyor? Bu çalışma genellikle 2-3 toplantı sürer ve projenin en değerli çıktısıdır.

2. **Ana kayıt tablosunu onaylatın.** Yukarıdaki tabloya benzer bir dokümanı satış, finans ve IT ile birlikte doldurun.

3. **Mevcut veriyi temizleyin.** Entegrasyon kirli veriyi çoğaltır. CRM'de aynı firmanın üç kaydı varsa, ERP'deki tek cari kart hangisine bağlanacak? Bağlantıyı kurmadan önce [CRM'deki yinelenen kayıtları ayıklama](/blog/crm-veri-temizligi-yinelenen-kayitlar) çalışmasını tamamlayın. Eşleştirme anahtarı olarak **vergi numarası veya TC kimlik numarası** kullanın; firma adı asla tek başına anahtar olmamalı.

4. **Alan eşleştirme dokümanını hazırlayın.** Her alan için kaynak, hedef, veri tipi, zorunluluk ve dönüşüm kuralı yazılmalı. Bir sonraki bölümde örnek veriyorum.

5. **Yöntemi ve tetikleyiciyi seçin.** Hangi akış anlık (event bazlı), hangisi periyodik olacak? Örneğin sipariş aktarımı anlık olmalı, cari bakiye her saat veya gece bir kez güncellenebilir. Her şeyi anlık yapmaya çalışmak sistemleri gereksiz yere yorar.

6. **Test ortamı kurun.** ERP'nin test firması veya kopyası üzerinde çalışın. Canlı muhasebe verisine test kaydı yazmak, ay sonunda finans ekibinin en sevmediği sürprizdir.

7. **Senaryo bazlı test yapın.** En az şu senaryoları deneyin: yeni müşteriyle sipariş, mevcut müşteriyle sipariş, dövizli sipariş, iskontolu sipariş, iptal edilen sipariş, kısmi sevkiyat, adres değişikliği, aynı vergi numarasıyla ikinci kayıt denemesi. 20-30 senaryoluk bir test listesi orta ölçekli bir şirket için yeterlidir.

8. **Hata yönetimini tasarlayın.** Aktarım başarısız olursa ne olacak? Hata nereye yazılacak, kime bildirim gidecek, kayıt yeniden denenecek mi? Hata kaydı tutmayan bir entegrasyon, sessizce veri kaybeder.

9. **Kademeli canlıya geçiş yapın.** Önce ERP'den CRM'e okuma akışlarını (cari, ürün, bakiye) açın. Bir-iki hafta sorunsuz çalıştıktan sonra CRM'den ERP'ye yazma akışlarını (sipariş) açın. Mümkünse ilk hafta yalnızca 2-3 temsilciyle pilot yürütün.

10. **Ekibi eğitin ve kuralı yazın.** "Siparişi artık e-postayla değil, CRM'den gönderiyoruz" kuralı yazılı olmalı ve yönetici tarafından takip edilmeli. Aksi halde eski alışkanlık entegrasyonu by-pass eder.

## Örnek: Bir alan eşleştirme tablosu

Diyelim ki 8 kişilik bir satış ekibiniz, yaklaşık 1.200 aktif cari kartınız ve 600 kalemlik bir ürün listeniz var. Cari kart için basitleştirilmiş bir eşleştirme şöyle görünebilir:

- **CRM: Firma Adı → ERP: Cari Unvan.** Zorunlu. Karakter sınırını kontrol edin; ERP alanı CRM'den kısaysa kesme kuralı tanımlayın.
- **CRM: Vergi No → ERP: Vergi Numarası.** Zorunlu, tekil anahtar. 10 haneli vergi numarası veya 11 haneli TC kimlik numarası doğrulaması CRM'de form seviyesinde yapılmalı.
- **CRM: Vergi Dairesi → ERP: Vergi Dairesi.** Zorunlu. Serbest metin yerine seçim listesi kullanın.
- **CRM: Fatura Adresi → ERP: Adres alanları.** İl ve ilçe ayrı alanlar olarak tutulmalı.
- **CRM: Sorumlu Temsilci → ERP: Özel kod / temsilci kodu.** Temsilci kodları iki sistemde aynı listeden gelmeli.
- **CRM: Sektör → ERP: Özel kod 2.** Raporlama için.
- **ERP: Cari Kod → CRM: ERP Kodu.** Yalnızca okunur. CRM'de kimse elle değiştirememeli.
- **ERP: Bakiye, Vadesi Geçen Tutar, Son Ödeme Tarihi → CRM: Finansal özet alanları.** Yalnızca okunur, saatlik güncelleme.
- **ERP: Risk Limiti → CRM: Risk Limiti.** Yalnızca okunur. Teklif tutarı limiti aşarsa CRM'de uyarı tetiklenebilir.

Son madde, entegrasyonun satışa en hızlı değer kattığı yerdir. Temsilci, teklif aşamasında müşterinin risk limitinin dolduğunu görürse finansla konuşmadan söz vermez.

## Satış süreci entegrasyona nasıl bağlanır?

Entegrasyonun tetikleyicisi genellikle CRM'deki bir aşama değişikliğidir. Örneğin fırsat "Kazanıldı" aşamasına geçtiğinde sipariş taslağı ERP'ye gider. Bu yüzden aşamalarınızın net tanımlanmış olması şart. "Kazanıldı" bazı temsilciler için "müşteri sözlü onay verdi", bazıları için "imzalı sipariş geldi" anlamına geliyorsa ERP'ye yanlış zamanda sipariş düşer. Bu konuyu [CRM'de satış aşamalarının nasıl tanımlanacağını](/blog/crmde-satis-asamalari-nasil-tanimlanir) anlattığım yazıda ayrıntılı ele aldım. Entegrasyon projesine başlamadan önce aşama tanımlarınızı oradaki çerçeveyle gözden geçirmenizi öneririm.

Pratik bir kural: **ERP'ye yazma işlemini tetikleyen aşamaya, zorunlu alanlar ve bir onay adımı koyun.** Örneğin "Sipariş Onayı" aşamasına geçmek için vergi numarası, teslim adresi, ödeme vadesi ve imzalı sipariş formu eki zorunlu olsun.

## Entegrasyon verisiyle hangi raporlar mümkün olur?

Bağlantı kurulduktan sonra satış yönetimi ilk kez pipeline ile gerçekleşen ciroyu aynı ekranda görebilir. Benim en çok değer gördüğüm raporlar şunlar:

- **Kazanılan fırsat ile kesilen fatura arasındaki fark:** Temsilci bazında hangi oranda "kazanıldı" kaydının faturaya dönüştüğü.
- **Teklif-fatura süresi:** Teklif tarihinden ilk faturaya kadar geçen ortalama gün.
- **Vadesi geçen alacağı olan müşterilerde açık fırsatlar:** Finans riskini satış pipeline'ıyla birlikte görmek.
- **Müşteri bazlı tekrar satın alma:** Son 90 günde sipariş vermeyen aktif müşteriler, temsilci için otomatik görev listesine dönüşebilir.

Bu raporları yönetim ekranına taşımak için [yönetici odaklı CRM dashboard kurulumu](/blog/crm-dashboard-nasil-kurulur) yazısındaki yapıyı kullanabilirsiniz. ERP verisi geldiğinde o dashboard'un "gerçekleşen" tarafı da dolar.

## KVKK ve yetkilendirme açısından nelere dikkat edilmeli?

Entegrasyon, kişisel verinin bir sistemden diğerine aktarılması demektir. Fatura kişisinin adı, telefon numarası, e-posta adresi ve bazı durumlarda şahıs şirketlerinde TC kimlik numarası bu akışın içindedir. Dikkat edilmesi gerekenler:

- **Minimum veri ilkesi:** Satışçının TC kimlik numarasını görmesine gerçekten ihtiyaç var mı? Yoksa CRM'e aktarmayın ya da maskeleyin.
- **Rol bazlı erişim:** Bakiye ve risk bilgisi tüm kullanıcılara değil, yalnızca ilgili temsilci ve yöneticiye açık olmalı.
- **Erişim kaydı:** Entegrasyon kullanıcısının hangi veriye eriştiği loglanmalı.
- **Sunucu konumu:** Bulut CRM kullanıyorsanız verinin yurt dışına aktarılıp aktarılmadığını ve bunun hukuki dayanağını hukuk ekibinizle değerlendirin.

Bu başlıkları [CRM'de KVKK uyumu ve kişisel veri yönetimi](/blog/crmde-kvkk-uyumu-kisisel-veri-yonetimi) yazısında daha detaylı anlattım. Entegrasyonun veri envanterine eklenmesini unutmayın.

## Maliyeti ne kadar?

Maliyet çok değişken olduğu için tek bir rakam vermek yanıltıcı olur. Bunun yerine kalemleri ve kabaca efor aralıklarını paylaşayım. Bunlar sahadaki deneyime dayanan yaklaşık değerlerdir, teklif yerine geçmez:

- **Hazır konektör:** Genellikle aylık veya yıllık lisans ücreti artı kurulum bedeli. Kurulum birkaç gün ile birkaç hafta arasında sürer.
- **Tek yönlü basit akış (cari ve bakiye okuma):** Özel geliştirmede kabaca 40-80 saatlik iş.
- **Çift yönlü tam akış (cari, ürün, fiyat, sipariş, fatura, bakiye):** Kapsama ve özelleştirme düzeyine göre 150-400 saat aralığında olabilir.
- **Gizli kalemler:** ERP tarafında ek kullanıcı veya modül lisansı, sürüm yükseltme, test ortamı, çözüm ortağının danışmanlık saatleri, entegrasyon sunucusu ve yıllık bakım (çoğu şirket ilk yatırımın belli bir oranını yıllık bakıma ayırır).

Entegrasyon maliyetini CRM'in toplam sahip olma maliyetinden ayrı düşünmeyin. [CRM lisans maliyetinin gerçek toplam fiyatını hesaplama](/blog/crm-lisans-maliyeti-gercek-toplam-fiyat) yazısındaki tabloya entegrasyonu ayrı bir satır olarak eklemenizi öneririm. Çoğu şirket CRM seçerken lisansı karşılaştırır, ama üç yıllık toplamda entegrasyon ve bakım lisansı geçebilir.

## Ne kadar sürer?

Gerçekçi bir takvim, orta ölçekli bir şirket için şöyledir:

- Süreç analizi ve ana kayıt kararları: 1-2 hafta
- Veri temizliği: 1-3 hafta (veri durumuna göre en çok sapan kalem budur)
- Geliştirme veya konektör yapılandırması: 2-6 hafta
- Test: 1-2 hafta
- Pilot ve kademeli canlıya geçiş: 2-4 hafta

Toplamda **2 ile 4 ay** arası makul bir beklentidir. "İki haftada biter" diyen bir teklif ya yalnızca okuma akışını kapsıyordur ya da test ve veri temizliğini hesaba katmamıştır.

## En sık yapılan hatalar nelerdir?

- **İki yönlü senkronu her alan için açmak.** Adres alanı iki tarafta da düzenlenebilir olursa son yazan kazanır ve kimse hangi adresin doğru olduğunu bilmez.
- **Firma adıyla eşleştirme yapmak.** Vergi numarası olmadan yapılan eşleştirme, mükerrer kayıt fabrikasıdır.
- **Hata kaydı tutmamak.** Aktarılamayan siparişler kimsenin haberi olmadan kaybolur.
- **Finans ekibini sona bırakmak.** Muhasebenin iş kurallarını bilmeden kurulan entegrasyon ilk ay sonu kapanışında geri alınır.
- **Doğrudan veritabanına yazmak.** Kısa vadede hızlı görünür, sürüm güncellemesinde ağır bedel ödetir.
- **Eğitimi atlamak.** Satış ekibi eski yöntemle sipariş göndermeye devam ederse sistem yarım kalır.

## Canlıya geçtikten sonra neyi izlemelisiniz?

İlk 30 gün boyunca haftalık kısa bir kontrol toplantısı yapın ve şu göstergelere bakın:

- Başarısız aktarım sayısı ve nedenleri
- CRM'de ERP koduyla eşleşmemiş aktif müşteri sayısı
- CRM dışından (e-posta, telefon) gelen sipariş oranı
- Bakiye verisinin son güncellenme zamanı
- Satış ekibinin muhasebeye gönderdiği "bakiye sorma" talepleri (sıfıra yaklaşmalı)

Entegrasyon bir kez kurulup unutulan bir iş değildir. ERP'de yeni bir özel kod, CRM'de yeni bir alan ya da yeni bir ürün grubu eklendiğinde eşleştirme dokümanı güncellenmeli. Daha geniş otomasyon ve sistemler arası süreç tasarımı ihtiyacınız varsa [Corner Group'un strateji ve otomasyon tarafındaki çalışmaları](https://cornergroup.co) bu tür projeleri bütünsel bir çerçevede ele alır.

## Sık sorulan sorular

### Logo veya Mikro'yu her CRM'e bağlamak mümkün mü?

Teknik olarak API sunan hemen her CRM, Logo ve Mikro'ya bir ara katman veya özel geliştirme ile bağlanabilir. Belirleyici olan, ERP sürümünüzde hangi entegrasyon arayüzünün açık olduğu ve CRM'inizin API kapasitesidir. Seçim yapmadan önce kendi sürümünüzle çalışan referans bir kurulum görmek en güvenli yoldur.

### Entegrasyon için ERP'yi değiştirmek gerekir mi?

Genellikle gerekmez. Ancak çok eski bir sürüm kullanıyorsanız gerekli servisler bulunmayabilir ve sürüm yükseltme gündeme gelebilir. Bu durumda yükseltme maliyetini entegrasyon bütçesine baştan eklemek gerekir.

### Satış ekibi ERP'deki fiyatları CRM'de değiştirebilmeli mi?

Liste fiyatı ERP'de yönetilmeli ve CRM'de yalnızca okunur olmalıdır. Temsilciye tanımlı bir iskonto aralığı verilebilir; bu aralığın üzerindeki indirimler CRM'de onay akışına düşmelidir. Böylece fiyat disiplini korunur ve ERP'ye giden siparişler finansal olarak tutarlı olur.

### Entegrasyon olmadan geçici olarak nasıl idare edilir?

Kısa vadede ERP'den günlük bakiye ve fatura listesini dışa aktarıp CRM'e içe aktarmak işe yarayabilir. Bu yöntem insan hatasına açıktır ve gerçek zamanlı değildir, bu yüzden en fazla birkaç aylık bir köprü çözüm olarak düşünülmelidir. Bu sürede veri temizliği ve süreç tasarımını tamamlarsanız kalıcı entegrasyon çok daha hızlı kurulur.

## Sonuç

CRM ile Logo veya Mikro entegrasyonu, satış ve finansın aynı gerçeğe bakmasını sağlayan yatırımlardan biridir. Başarının anahtarı kodda değil; hangi verinin hangi sistemde ana kayıt olduğunu netleştirmekte, vergi numarası gibi sağlam bir eşleştirme anahtarı kullanmakta, veriyi önceden temizlemekte ve kademeli canlıya geçmektedir. Okuma akışlarıyla başlayın, sipariş akışını pilotla açın, hata kaydını ilk günden kurun ve ekibin yeni kuralı uyguladığını takip edin. Bu sırayla ilerleyen projeler birkaç ay içinde satış ekibinin muhasebeye bakiye sorduğu günleri geride bırakır.

Kendi satış operasyonunuzda CRM-ERP entegrasyonunu nasıl kurgulayacağınızı konuşmak isterseniz, [Berkay Yalçın](/tr) sayfası üzerinden benimle iletişime geçebilirsiniz. Mevcut sürecinizi birlikte değerlendirip size uygun bir yol haritası çıkaralım.
