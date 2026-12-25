---
title: "Kazanılan Fırsat Faturaya Nasıl Dönüşür? n8n Rehberi"
description: "B2B satışta kazanılan fırsatın CRM'den e-fatura taslağına aktarılması için n8n ile adım adım otomasyon kurulumu, veri eşleme ve hata kontrolü anlatılıyor."
date: "2026-12-25"
category: "Otomasyon"
image: "https://images.pexels.com/photos/6814352/pexels-photo-6814352.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Kazanılan Fırsat Faturaya Nasıl Dönüşür? n8n Rehberi"
alt: "won-deal-to-invoice-n8n-guide"
---

Kazanılan bir fırsatı faturaya dönüştürmenin en güvenilir yolu, CRM'deki "Kazanıldı" (Closed Won) durum değişikliğini tetikleyici olarak kullanan bir n8n iş akışı kurmaktır. Bu akış müşteri ve ürün verisini CRM'den çeker, eksik ya da hatalı alanları kontrol eder ve e-Fatura veya e-Arşiv ayrımını yapar. Ardından muhasebe ya da e-fatura yazılımınızda bir taslak oluşturur ve fatura numarasını CRM'e geri yazar. Doğru kurgulandığında satış temsilcisinin "anlaşma tamam" dediği an ile müşterinin faturayı aldığı an arasındaki süre günlerden dakikalara iner. Satış ekibi ile muhasebe arasındaki e-posta trafiği de büyük ölçüde ortadan kalkar.

Bu rehberde HubSpot, Pipedrive veya Zoho kullanan bir B2B KOBİ'nin bu akışı adım adım nasıl kuracağını anlatıyoruz. Gerekli CRM alanlarını, n8n node'larını, KDV hesaplamasını, onay adımını, hata yönetimini ve maliyet tarafını somut örneklerle ele alıyoruz. Amaç, faturalandırmayı satış sürecinin doğal bir devamı hâline getirmek.

## Manuel fatura süreci neden sessizce para kaybettirir?

Çoğu KOBİ'de kazanılan bir fırsatın faturaya dönüşmesi şöyle işler: Satış temsilcisi anlaşmayı CRM'de "Kazanıldı" olarak işaretler. Muhasebeye e-posta ya da WhatsApp mesajı atar. Muhasebe ekibi müşterinin vergi numarasını, adresini ve anlaşılan fiyatı sorar. Temsilci teklif dosyasını bulur ve iletir. Sonunda biri bu bilgileri muhasebe programına elle girer.

Bu zincirde sorun çıkabilecek pek çok nokta var:

- **Gecikme:** Temsilci bir sonraki görüşmeye koşarken bildirimi unutabilir. Fatura birkaç gün, bazen ay sonuna kadar kesilmez. Fatura geç kesilince vade de geç başlar ve tahsilat ötelenir.
- **Veri hatası:** Teklifte %15 indirim yapılmıştır ama muhasebeye giden bilgide yazmaz. Ya da vergi dairesi yanlış girilir ve fatura iptal edilip yeniden düzenlenir.
- **Çift kayıt:** Aynı anlaşma için hem temsilci hem satış müdürü muhasebeye haber verir ve iki fatura kesilir.
- **Görünürlük eksikliği:** Satış ekibi faturanın kesilip kesilmediğini bilmez. Müşteri "faturamız nerede?" diye sorduğunda kimse net cevap veremez.
- **Komisyon ve raporlama kaosu:** Satış primleri genellikle faturalanan ya da tahsil edilen tutar üzerinden hesaplanır. CRM ile muhasebe verisi uyuşmadığında [satış komisyon planı](/blog/b2b-satis-komisyon-plani-nasil-hazirlanir) her ay tartışma konusu olur.

Bu sorunların hiçbiri tek başına büyük görünmez. Ancak ayda onlarca anlaşma kapatan bir ekipte toplam etki nakit akışını doğrudan bozar.

## Otomasyon akışı uçtan uca nasıl görünür?

Kurulumun detaylarına geçmeden önce akışın genel resmine bakalım. Tipik bir "fırsattan faturaya" n8n iş akışı şu aşamalardan oluşur:

1. **Tetikleme:** CRM'de bir fırsatın aşaması "Kazanıldı" olarak değişir.
2. **Veri toplama:** Fırsat, bağlı şirket, ilgili kişi ve ürün kalemleri CRM API'sinden çekilir.
3. **Doğrulama:** Vergi numarası, adres, ürün kalemleri ve tutar gibi zorunlu alanlar kontrol edilir.
4. **Mükellef tipi kontrolü:** Müşteri e-Fatura mükellefiyse e-Fatura, değilse e-Arşiv fatura düzenlenecek şekilde yönlendirilir.
5. **Hesaplama:** Ürün kalemleri, indirimler, KDV ve varsa döviz dönüşümü hesaplanır.
6. **Taslak oluşturma:** Muhasebe ya da e-fatura yazılımında (entegratörünüzün API'si üzerinden) taslak fatura oluşturulur.
7. **Onay:** Belirli bir tutarın üzerindeki ya da ilk kez faturalanan müşteriler için finans sorumlusundan onay alınır.
8. **Kesinleştirme ve geri yazma:** Fatura resmîleştirilir. Fatura numarası, tarihi ve PDF bağlantısı CRM'deki fırsata yazılır.
9. **Bildirim ve takip:** Satış ekibine Slack/Teams bildirimi gider, müşteriye fatura iletilir ve vade tarihinde tahsilat kontrolü planlanır.

Bu akış, teklif sürecinin doğal devamıdır. Teklifleri zaten otomatikleştirdiyseniz ([B2B teklif sürecini n8n ile otomatikleştirme rehberimizde](/blog/b2b-teklif-sureci-n8n-otomasyon) anlattığımız gibi) teklifteki ürün kalemleri doğrudan faturaya taşınabilir ve veri hiç elle yeniden girilmez.

## Başlamadan önce CRM'de hangi veriler hazır olmalı?

Otomasyonun kalitesi, beslendiği verinin kalitesiyle sınırlıdır. Fatura kesebilmek için CRM'de en azından şu alanların bulunması ve doldurulması zorunlu olmalı.

**Şirket (Company/Organization) düzeyinde:**

- Resmî ticari unvan (marka adı değil, vergi levhasındaki unvan)
- Vergi kimlik numarası (VKN, 10 hane) veya şahıs şirketleri için TCKN (11 hane)
- Vergi dairesi
- Fatura adresi (il, ilçe, açık adres)
- Fatura e-posta adresi (genellikle muhasebe departmanı)
- e-Fatura mükellefiyet durumu (otomasyon tarafından doldurulabilir)

**Fırsat (Deal) düzeyinde:**

- Ürün/hizmet kalemleri (line items), birim fiyat ve miktar
- Kalem bazlı veya genel indirim oranı
- KDV oranı (kalem bazında farklı olabilir)
- Para birimi (TRY, USD, EUR)
- Ödeme vadesi (ör. 30 gün)
- Faturalama tipi: tek seferlik, aylık abonelik, taksitli
- Varsa satın alma sipariş numarası (müşterinin PO numarası)

Pratik bir öneri: Bu alanları "Kazanıldı" aşamasına geçiş için zorunlu hâle getirin. HubSpot'ta aşama bazlı zorunlu özellikler (required properties), Pipedrive'da zorunlu alanlar, Zoho'da da benzer doğrulama kuralları tanımlanabilir. Böylece temsilci, vergi numarası girilmemiş bir fırsatı kazanıldı olarak işaretleyemez. Eksik veri sorunu da otomasyona hiç ulaşmadan çözülür.

Mevcut CRM verileriniz dağınıksa, otomasyonu kurmadan önce bir temizlik turu yapmanızı öneririz. Şirket kayıtlarındaki unvan ve vergi numarası tutarlılığını sağlamak, ilerideki hata oranını ciddi biçimde düşürür.

## n8n'de iş akışı adım adım nasıl kurulur?

Aşağıdaki adımlar HubSpot üzerinden anlatılıyor. Pipedrive ve Zoho için mantık aynı, yalnızca node isimleri ve alan adları değişir.

### 1. Tetikleyici: Fırsat kazanıldığında akışı başlatın

n8n'de iki temel seçenek var:

- **CRM trigger node'u:** HubSpot Trigger, Pipedrive Trigger veya Zoho CRM için webhook tabanlı tetikleyiciler kullanılabilir. HubSpot'ta "deal property change" olayını dinleyip `dealstage` alanını izlersiniz.
- **Webhook node'u + CRM iş akışı:** CRM'in kendi otomasyon aracında "aşama Kazanıldı olduğunda şu URL'ye POST at" kuralı tanımlarsınız. n8n tarafında da bir Webhook node'u bu isteği karşılar. Bu yöntem genellikle daha kontrollüdür, çünkü filtrelemeyi CRM tarafında yaparsınız.

Tetikleyiciden hemen sonra bir **IF node'u** koyun ve aşamanın gerçekten "Kazanıldı" olduğunu kontrol edin. Bazı CRM'ler aşama geri alındığında ya da başka bir alan değiştiğinde de olay gönderir. Bu filtre gereksiz çalışmaları engeller.

### 2. Veri toplama: Fırsatı, şirketi ve ürün kalemlerini çekin

Tetikleyici genellikle yalnızca fırsat kimliğini (deal ID) ve birkaç temel alanı gönderir. Fatura için gereken tüm veriyi toplamak üzere ardışık HTTP Request ya da CRM node'ları kullanın:

- Fırsat detayları (tutar, para birimi, vade, faturalama tipi)
- Fırsatla ilişkili şirket kaydı (unvan, VKN, vergi dairesi, adres)
- Fırsatla ilişkili ürün kalemleri (line items)
- Faturanın gönderileceği kişi veya muhasebe e-postası

Bu aşamada bir **Merge node'u** ile tüm verileri tek bir JSON nesnesinde birleştirmek, sonraki adımları sadeleştirir.

### 3. Doğrulama: Eksik veya hatalı alanları yakalayın

CRM'de zorunlu alan tanımlamış olsanız bile ikinci bir kontrol katmanı şarttır. Bir **Code node'u** ile şu kontrolleri yapabilirsiniz:

- VKN 10 hane mi, TCKN 11 hane mi?
- Fatura adresi ve vergi dairesi dolu mu?
- En az bir ürün kalemi var mı ve toplam tutar sıfırdan büyük mü?
- Ürün kalemlerinin toplamı fırsat tutarıyla uyuşuyor mu?

Kontroller başarısız olursa akışı durdurun. İlgili satış temsilcisine Slack ya da e-posta ile "Şu fırsatta vergi numarası eksik, faturalama bekletiliyor" mesajı gönderin ve CRM'deki fırsata "Faturalama Durumu: Veri Eksik" etiketi yazın. Bu tür ekip içi bildirim akışlarını nasıl tasarlayacağınızı [n8n ile B2B satış ekibi iletişiminde otomasyon rehberimizde](/blog/n8n-ile-b2b-satis-ekibi-i-letisiminde-otomasyon-verimlilik-rehberi) detaylı ele aldık.

### 4. Mükellef tipi: e-Fatura mı, e-Arşiv mi?

Türkiye'de alıcı e-Fatura sistemine kayıtlıysa e-Fatura, değilse e-Arşiv fatura düzenlenir. Çoğu özel entegratör ve muhasebe yazılımı, bir VKN'nin e-Fatura mükellefi olup olmadığını sorgulamaya yarayan bir API sunar. Bazıları bu kontrolü fatura oluşturma sırasında otomatik olarak yapar.

n8n tarafında iki yaklaşım mümkün:

- Entegratörün mükellef sorgulama uç noktasını HTTP Request ile çağırıp sonucu bir **Switch node'u** ile iki kola ayırmak
- Sorgu sonucunu CRM'deki şirket kaydına yazmak ve sonraki faturalarda tekrar sorgulamamak (periyodik güncellemeyle)

Müşterinin hem e-Fatura etiketi (posta kutusu) hem de doğru senaryo bilgisi (temel/ticari) entegratörünüzün beklediği formatta gönderilmelidir. Bu ayrıntılar sağlayıcıdan sağlayıcıya değiştiği için kendi entegratörünüzün API dokümantasyonunu esas alın.

### 5. Hesaplama: Kalemler, indirim ve KDV

Somut bir örnek üzerinden gidelim. Bir B2B yazılım şirketi şu anlaşmayı kapatmış olsun:

- Yıllık lisans: 1 adet × 90.000 TL
- Kurulum ve entegrasyon hizmeti: 1 adet × 25.000 TL
- Eğitim: 2 gün × 7.500 TL
- Anlaşma genelinde %10 indirim

Hesaplama şöyle olur:

- Ara toplam: 90.000 + 25.000 + 15.000 = **130.000 TL**
- İndirim (%10): **13.000 TL**
- Matrah: **117.000 TL**
- KDV (%20): **23.400 TL**
- Genel toplam: **140.400 TL**

n8n'deki Code node'unda bu hesaplamayı kalem bazında yapmak önemlidir. Çünkü e-fatura formatında indirim ve KDV her satır için ayrı gösterilir. Basitleştirilmiş bir örnek:

```javascript
const items = $json.lineItems;
const discountRate = $json.dealDiscount || 0; // örn. 0.10

const lines = items.map(item => {
  const gross = item.quantity * item.unitPrice;
  const discount = +(gross * discountRate).toFixed(2);
  const net = gross - discount;
  const vatRate = item.vatRate ?? 0.20;
  const vat = +(net * vatRate).toFixed(2);
  return { ...item, gross, discount, net, vatRate, vat, total: net + vat };
});

const totals = lines.reduce((acc, l) => ({
  net: acc.net + l.net,
  vat: acc.vat + l.vat,
  total: acc.total + l.total
}), { net: 0, vat: 0, total: 0 });

return [{ json: { lines, totals } }];
```

**Önemli not:** Bazı hizmet türlerinde KDV tevkifatı, bazı işlemlerde istisna veya farklı oranlar söz konusu olabilir. Bu kuralları otomasyona eklemeden önce mali müşavirinizle hangi ürün/hizmet kodunun hangi vergi kuralına tabi olduğunu netleştirin ve CRM'deki ürün kataloğuna bu bilgiyi alan olarak ekleyin.

### 6. Taslak fatura oluşturma

Hesaplanan veriyi muhasebe yazılımınızın veya e-fatura entegratörünüzün API'sine HTTP Request node'u ile gönderin. Türkiye'de yaygın kullanılan bulut muhasebe ve ön muhasebe yazılımlarının önemli bir kısmı REST API sunar. Kurumsal ERP'ler ise genellikle web servis ya da ara katman üzerinden entegre edilir.

Bu adımda faturayı doğrudan kesinleştirmek yerine **taslak** olarak oluşturmanızı öneririz. Kesinleşmiş bir e-faturayı iptal etmek, taslağı düzeltmekten çok daha zahmetlidir. Özellikle otomasyonun ilk aylarında her faturanın bir insan gözünden geçmesi güven inşa eder.

Bir diğer kritik nokta **müşteri (cari) kaydıdır**. Muhasebe sisteminde müşteri yoksa önce cari kart oluşturulmalı, varsa mevcut kayıt kullanılmalıdır. VKN üzerinden arama yapıp sonuca göre "oluştur" ya da "kullan" kolunu seçen bir IF node'u, mükerrer cari kartları engeller.

### 7. Onay adımı: İnsanı döngüde tutun

Her faturayı onaya göndermek otomasyonun faydasını azaltır. Hiçbirini göndermemek ise risklidir. Dengeli bir kural seti şöyle olabilir:

- **Otomatik kesinleştir:** Mevcut müşteri, standart ürün, 50.000 TL altı tutar
- **Onaya gönder:** İlk kez faturalanan müşteri, %20 üzeri indirim, döviz cinsinden fatura veya belirli bir eşiğin üzerindeki tutar

Onay için n8n'in **Wait node'unu** "webhook ile devam et" modunda kullanabilirsiniz. Finans sorumlusuna Slack'te ya da e-postada fatura özetini ve "Onayla / Reddet" bağlantılarını gönderirsiniz. Tıklanan bağlantı akışı ilgili koldan devam ettirir. Reddedilirse taslak silinir ve satış temsilcisine gerekçe iletilir.

### 8. Kesinleştirme ve CRM'e geri yazma

Onaylanan fatura entegratör üzerinden resmîleştirildikten sonra şu bilgileri CRM'deki fırsata geri yazın:

- Fatura numarası
- Fatura tarihi
- Fatura tutarı (KDV dahil ve hariç)
- Vade tarihi
- Fatura PDF bağlantısı
- Faturalama durumu: "Faturalandı"

Bu geri yazma işlemi, satış ekibinin muhasebeye sormadan faturanın durumunu görebilmesini sağlar. Aynı zamanda CRM'deki gelir raporlarının muhasebe verisiyle tutarlı olmasının da temelidir. CRM ile diğer sistemler arasındaki çift yönlü veri akışını [n8n ile CRM veri senkronizasyonu ve raporlama otomasyonu rehberimizde](/blog/n8n-ile-crm-veri-senkronizasyonu-ve-raporlama-otomasyonu-rehberi) daha geniş bir çerçevede inceledik.

### 9. Bildirim ve tahsilat takibi

Son adımda:

- Satış temsilcisine ve hesap yöneticisine "Fatura kesildi" bildirimi gönderin.
- e-Arşiv faturalarda müşterinin fatura e-postasına PDF'i iletin. e-Fatura zaten alıcının sistemine düşer ama bilgilendirme e-postası iyi bir pratiktir.
- Vade tarihinde çalışacak ayrı bir zamanlanmış (Schedule) iş akışı kurun. Bu akış ödemenin gelip gelmediğini muhasebe sisteminden kontrol etsin ve gelmemişse hatırlatma sürecini başlatsın.

Tahsilat takibi aslında ayrı bir otomasyon konusudur, ancak fatura akışıyla aynı veri yapısını kullandığı için birlikte tasarlanması mantıklıdır.

## Döviz, abonelik ve taksitli faturalar nasıl ele alınır?

Tek seferlik TL faturalar en kolay senaryodur. Gerçek hayatta işler genellikle biraz daha karmaşıktır.

**Döviz cinsinden anlaşmalar:** Teklif USD veya EUR ile verilmişse faturada hangi kurun kullanılacağı sözleşmede belirtilmelidir. Bu genellikle fatura tarihindeki Merkez Bankası döviz satış kurudur. n8n'de bir HTTP Request ile kur verisini çekip faturaya hem döviz tutarını hem de TL karşılığını yazabilirsiniz. Kur kaynağını ve kur tipini bir kez netleştirin ve akışta sabit tutun.

**Abonelik (aylık/yıllık tekrarlayan) faturalar:** Burada "Kazanıldı" tetikleyicisi yalnızca ilk faturayı keser ve bir abonelik kaydı oluşturur. Sonraki faturalar, her ayın belirli gününde çalışan zamanlanmış bir akışla kesilir. Abonelik kayıtlarını bir veri tablosunda (n8n'in yerleşik veri tabloları, Google Sheets, Airtable veya bir veritabanı) tutmak ve her çalıştırmada "bu ay faturası kesilmesi gereken aktif abonelikler" sorgusunu yapmak en yönetilebilir yöntemdir.

**Taksitli veya kilometre taşı bazlı faturalar:** Örneğin bir projede %40 peşin, %30 teslimatta, %30 kabulde ödeme planlanmış olabilir. Bu durumda "Kazanıldı" anında yalnızca ilk taksit faturalanır. Diğer taksitler için CRM'de proje aşaması değiştiğinde tetiklenen ayrı kurallar ya da tarih bazlı zamanlayıcılar tanımlanır.

## Aynı faturayı iki kez kesmemek için ne yapmalı?

Fatura otomasyonunda en büyük risk, aynı anlaşma için birden fazla fatura kesilmesidir. Bu genellikle şu durumlarda olur:

- Temsilci fırsatı yanlışlıkla bir önceki aşamaya alıp tekrar "Kazanıldı" yapar.
- CRM aynı olayı ağ hatası nedeniyle iki kez gönderir.
- Akış yarıda hata verir ve biri manuel olarak yeniden çalıştırır.

Çözüm, **idempotency** yani aynı işlemin tekrar çalıştırılmasının sonucu değiştirmemesi ilkesidir. Pratikte:

1. Akışın en başında fırsatta "Fatura Numarası" alanının dolu olup olmadığını kontrol edin. Doluysa akışı durdurun.
2. Fatura oluşturmadan hemen önce fırsata "Faturalama Durumu: İşleniyor" yazın. Bu, eşzamanlı ikinci bir çalışmanın işi tekrar başlatmasını engeller.
3. Mümkünse entegratöre gönderdiğiniz istekte fırsat kimliğini benzersiz referans olarak kullanın. Bazı sistemler aynı referansla gelen ikinci isteği reddeder.
4. n8n'de bir **Error Trigger** iş akışı kurun. Herhangi bir adım hata verdiğinde fırsat kimliği, hata mesajı ve hatanın oluştuğu adım bilgisini finans ve operasyon ekibine iletin.

Hata yönetimini baştan tasarlamak, otomasyonun ilk ayında karşılaşacağınız sorunların büyük kısmını önler.

## KVKK ve güvenlik tarafında nelere dikkat edilmeli?

Fatura akışı vergi numarası, adres ve kişi bilgileri gibi hassas verileri taşır. Şahıs şirketlerinde TCKN doğrudan kişisel veridir. Bu nedenle:

- **API anahtarlarını** n8n'in credential yönetiminde saklayın, Code node'larının içine asla düz metin olarak yazmayın.
- **Yetki kapsamını daraltın:** CRM ve muhasebe entegrasyonları için yalnızca gerekli okuma/yazma izinlerine sahip ayrı entegrasyon kullanıcıları oluşturun.
- **Çalışma kayıtlarını (execution log) yönetin:** n8n varsayılan olarak çalıştırma verilerini saklayabilir. Bu kayıtlarda TCKN ve adres bilgisi bulunacağı için saklama süresini sınırlayın veya başarılı çalıştırmaların verisini saklamayın.
- **Barındırma tercihini bilinçli yapın:** Verinin nerede işlendiği KVKK açısından önemlidir. Bu kararı verirken [n8n Cloud mu self-hosted mi sorusunu KVKK ve maliyet açısından ele aldığımız rehbere](/blog/n8n-cloud-mu-self-hosted-mi-kvkk-maliyet) göz atabilirsiniz.

Sözleşmelerin dijital imzayla tamamlandığı süreçlerde imza tamamlanmasını da tetikleyici olarak kullanabilirsiniz. Böylece imzalanmamış bir anlaşma için fatura kesilmez. Bu entegrasyonun hukuki arka planı için [B2B sözleşmelerde elektronik imza rehberimiz](/blog/b2b-sozlesmede-elektronik-imza-kobi-rehberi) faydalı bir başlangıç noktasıdır.

## Maliyeti ne kadar?

Maliyet üç kalemden oluşur:

**1. n8n lisans/barındırma maliyeti:** n8n Cloud'da aylık çalıştırma sayısına göre değişen bir abonelik ödersiniz. Self-hosted kurulumda ise lisans maliyeti olmayabilir ancak sunucu ve bakım maliyeti oluşur. Ayda birkaç yüz faturalık bir hacim için giriş seviyesi planlar genellikle yeterlidir. Güncel fiyatları n8n'in kendi sitesinden kontrol etmenizi öneririz.

**2. Kurulum emeği:** Kapsama göre değişmekle birlikte kabaca şöyle düşünebilirsiniz:

- Tek seferlik TL faturalar, tek CRM, tek entegratör, temel doğrulama ve bildirim: **birkaç günlük** geliştirme ve test
- Onay adımı, döviz desteği, hata yönetimi ve tahsilat takibi eklenmiş akış: **1-2 haftalık** çalışma
- Abonelik, taksit, çoklu şirket/marka ve ERP entegrasyonu içeren kapsamlı yapı: **birkaç haftalık** proje

**3. Mevcut araçların API erişimi:** Bazı CRM ve muhasebe yazılımları API erişimini yalnızca belirli paketlerde sunar. Kurulum öncesinde mevcut planınızın API'yi destekleyip desteklemediğini kontrol edin.

Getiri tarafını hesaplamak için basit bir yöntem kullanabilirsiniz: Aylık kazanılan fırsat sayısını, her fatura için harcanan ortalama manuel süreyle çarpın. Veri toplama, yazışma, giriş ve kontrol dahil her fatura 20-30 dakika alıyorsa, ayda 60 fatura kesen bir ekip 20-30 saat kazanır. Bunun üzerine faturanın günler yerine dakikalar içinde kesilmesinin tahsilat süresine etkisini ekleyin.

## Başarıyı hangi metriklerle ölçmelisiniz?

Otomasyonu devreye aldıktan sonra şu göstergeleri aylık takip edin:

- **Kazanıldı → Fatura süresi:** Fırsatın kapandığı an ile faturanın kesildiği an arasındaki ortalama süre. Hedef, istisnalar dışında aynı gün.
- **Otomatik geçiş oranı:** İnsan müdahalesi olmadan kesinleşen faturaların toplam faturalara oranı. Zamanla artmalı.
- **Veri eksikliği nedeniyle duran fırsat oranı:** Yüksekse sorun otomasyonda değil, CRM veri disiplinindedir.
- **İptal/düzeltme faturası sayısı:** Hatalı faturaların göstergesi. Sıfıra yaklaşmalı.
- **CRM-muhasebe gelir uyumu:** Ay sonunda CRM'deki faturalanmış gelir ile muhasebedeki gelir arasındaki fark.

Bu metrikler, haftalık satış toplantılarında pipeline ile gerçekleşen gelir arasındaki köprüyü kurmanıza da yardımcı olur. Pipeline disiplini ve veri odaklı satış yönetimi tarafında destek arıyorsanız, [veri odaklı B2B satış süreçleri kuran Sales Corner](https://salescorner.co) ekibiyle de görüşebilirsiniz.

## Sık sorulan sorular

### n8n ile e-Fatura doğrudan GİB'e gönderilebilir mi?

Pratikte n8n doğrudan GİB'e bağlanmaz. Faturayı, kullandığınız özel entegratörün veya muhasebe yazılımının API'si aracılığıyla oluşturur. n8n burada orkestrasyon katmanıdır. Veriyi CRM'den alır, işler ve entegratöre iletir, resmîleştirme ise entegratör üzerinden gerçekleşir.

### Hangi CRM'ler bu akışla uyumludur?

HubSpot, Pipedrive ve Zoho CRM için n8n'de hazır node'lar bulunur. API sunan diğer CRM'ler de HTTP Request node'u ile entegre edilebilir. Belirleyici olan, CRM'in fırsat aşaması değişikliğini webhook ile bildirebilmesi ve ürün kalemlerine API üzerinden erişim vermesidir.

### Otomasyon hata yaparsa yanlış fatura kesilir mi?

Doğru kurgulanmış bir akışta bu risk çok düşüktür. Doğrulama adımları eksik veriyi yakalar, idempotency kontrolleri mükerrer faturayı engeller ve yüksek tutarlı ya da istisnai faturalar onaya düşer. İlk haftalarda tüm faturaları taslak olarak oluşturup manuel onayla kesinleştirmek, güven oluşana kadar en güvenli yöntemdir.

### Muhasebe ekibinin işi ortadan kalkar mı?

Hayır, muhasebe ekibinin rolü değişir. Veri girişi ve yazışma yükü azalır. Ekip zamanını istisna yönetimine, onay kararlarına, tahsilat takibine ve finansal analize ayırabilir. Vergi kuralları ve özel durumlar her zaman uzman gözü gerektirir.

## Sonuç

Kazanılan bir fırsatın faturaya dönüşmesi, satış sürecinin en çok ihmal edilen ama nakit akışına en doğrudan etki eden halkasıdır. n8n ile kurulan bir akış, CRM'deki "Kazanıldı" anını tetikleyici olarak kullanır. Veriyi doğrular, e-Fatura/e-Arşiv ayrımını yapar, KDV'yi hesaplar, gerektiğinde insan onayı alır ve sonucu CRM'e geri yazar. Böylece satış, finans ve yönetim aynı veriye bakar.

Başarının anahtarı teknolojiden çok hazırlıktadır. CRM'de zorunlu alanları tanımlayın, ürün kataloğunu vergi kurallarıyla eşleştirin, hata yönetimini baştan tasarlayın ve otomasyonu taslak-onay modeliyle kademeli olarak devreye alın.

CRM'inizi muhasebe ve e-fatura altyapınıza bağlayan, satıştan tahsilata kesintisiz bir n8n akışı kurmak istiyorsanız Corner Group ekibi olarak sürecinizi birlikte haritalandırabiliriz. İhtiyacınızı konuşmak için [iletişim sayfamızdan](/iletisim) bize ulaşın.
