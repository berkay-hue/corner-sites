---
title: "Gelen E-postaları n8n ile CRM'e Otomatik Kaydetme"
description: "Gelen e-postaları n8n ile CRM kaydına otomatik bağlayın; adım adım kurulum, alan eşleme, tekrar kayıt önleme ve KVKK notlarıyla birlikte anlatıyoruz."
date: "2026-12-09"
category: "Otomasyon"
image: "https://images.pexels.com/photos/7691721/pexels-photo-7691721.jpeg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Gelen E-postaları n8n ile CRM'e Otomatik Kaydetme"
alt: "n8n-incoming-email-to-crm"
---

Gelen e-postaları n8n ile CRM'e otomatik kaydetmek için, posta kutunuzu bir **e-posta tetikleyicisine** (IMAP, Gmail veya Outlook) bağlarsınız. Ardından gereksiz mesajları filtreler, gönderen kişiyi ve şirketini ayrıştırırsınız. Son adımda CRM'de (HubSpot, Pipedrive veya Zoho) kişiyi bulur ya da oluşturur, e-postayı da o kaydın altına aktivite olarak eklersiniz. Doğru kurulduğunda satış ekibinin hiçbir e-postayı elle kopyalaması gerekmez. Her müşteri yazışması birkaç saniye içinde doğru kişi, şirket ve fırsat kaydında görünür.

Bu yazıda, B2B ekiplerinin en çok zaman kaybettiği işlerden birini, yani "bu e-postayı CRM'e kim girecek?" sorusunu ortadan kaldıran bir n8n akışını adım adım kuruyoruz. Filtreleme mantığından yapay zekâ ile sınıflandırmaya, tekrar eden kayıtları önlemekten KVKK hassasiyetlerine kadar sahada işe yarayan detayları da ele alıyoruz.

## Gelen e-postaları neden CRM'e otomatik kaydetmelisiniz?

Çoğu B2B şirketinde CRM ile gelen kutusu arasında sessiz bir kopukluk vardır. Satış temsilcisi bir müşteriyle e-postada fiyat konuşur, teklif revizyonu ister, toplantı tarihi belirler. Bu bilgilerin büyük kısmı ise yalnızca o kişinin gelen kutusunda kalır. Temsilci izne çıktığında, işten ayrıldığında ya da hesap başka birine devredildiğinde bu bilgi fiilen kaybolur.

Elle kayıt da sürdürülebilir bir çözüm değildir. Basit bir hesap yapalım: Bir temsilci günde 30 iş e-postası alıyor ve her birini CRM'e not olarak eklemek ortalama 2 dakika sürüyor. Bu, kişi başı günde 60 dakika, ayda yaklaşık 20 saat eder. Beş kişilik bir ekipte ayda 100 saat, yani neredeyse bir kişinin yarım zamanlı mesaisi, veri girişine gider. Üstelik bu iş yoğun haftalarda ilk ihmal edilen iştir.

Otomasyonun getirdiği somut faydalar şunlar:

- **Tam müşteri geçmişi:** Hesaba bakan herkes son yazışmaları tek ekranda görür.
- **Kaçan lead kalmaz:** Web sitesindeki iletişim adresine yazan yeni bir aday CRM'de anında kayıt olarak oluşur.
- **Daha hızlı yanıt:** Yeni bir talep geldiğinde doğru kişiye bildirim gider. Hız, B2B satışta kazanma olasılığını doğrudan etkiler; bu konuyu [speed-to-lead kavramı ve n8n ile gelen lead'e otomatik yanıt](/blog/speed-to-lead-nedir-n8n-otomatik-yanit) yazımızda ayrıntılı anlattık.
- **Ölçülebilir pipeline:** Hangi kanaldan kaç talep geldiğini, kaçına kaç saatte dönüldüğünü raporlayabilirsiniz.

## Bu otomasyon tam olarak ne yapar?

Kurulumdan önce akışın genel mantığını netleştirmek, sonradan yaşanacak karmaşayı önler. Önereceğimiz yapı sekiz aşamadan oluşur:

1. **Tetikleme:** Yeni bir e-posta geldiğinde akış başlar.
2. **Filtreleme:** Bülten, otomatik yanıt, fatura bildirimi ve şirket içi yazışmalar elenir.
3. **Ayrıştırma:** Gönderenin adı, e-posta adresi ve alan adı (domain) çıkarılır.
4. **Sınıflandırma:** Yapay zekâ e-postanın niyetini belirler (yeni talep, mevcut müşteri sorusu, destek, iş başvurusu vb.).
5. **Kişi eşleme:** CRM'de bu e-posta adresine sahip kişi aranır; yoksa oluşturulur.
6. **Şirket eşleme:** Alan adı üzerinden şirket kaydı bulunur ya da açılır.
7. **Kayıt:** E-postanın konusu, özeti ve gövdesi kişinin zaman akışına aktivite veya not olarak eklenir.
8. **Aksiyon:** Gerekirse sorumlu kişiye görev atanır ve Slack veya Teams üzerinden bildirim gönderilir.

Bu yapı modülerdir. İlk hafta yalnızca 1, 2, 3, 5 ve 7. adımlarla başlayıp yapay zekâ sınıflandırmasını ve bildirimleri sonradan eklemek tamamen mümkündür.

## Hangi araçlara ihtiyacınız var?

Minimum kurulum için gerekenler:

- **n8n:** Kendi sunucunuzda (self-hosted) veya n8n Cloud üzerinde çalışan bir instance. Araç seçimi konusunda kararsızsanız [n8n, Make ve Zapier'i KOBİ'ler açısından karşılaştırdığımız yazı](/blog/n8n-mi-make-mi-zapier-mi-kobi-karsilastirma) işinizi kolaylaştırır.
- **Posta kutusu erişimi:** Gmail / Google Workspace için Gmail Trigger, Microsoft 365 için Outlook Trigger, diğer tüm sağlayıcılar için IMAP Email Trigger.
- **CRM API erişimi:** HubSpot için Private App token, Pipedrive için API token, Zoho CRM için OAuth bağlantısı.
- **Opsiyonel:** Sınıflandırma ve özet için bir LLM sağlayıcısı (OpenAI, Anthropic, Google Gemini vb.), bildirimler için Slack veya Microsoft Teams.

Genellikle önerdiğimiz yaklaşım, otomasyonu kişisel kutular yerine önce **ortak kutularda** (satis@, info@, iletisim@) çalıştırmaktır. Bu kutular hem en çok yeni lead'i taşır hem de mahremiyet açısından daha az hassastır.

## Adım adım kurulum nasıl yapılır?

### 1. Tetikleyiciyi kurun

n8n'de yeni bir workflow oluşturup posta altyapınıza uygun tetikleyiciyi ekleyin:

- **Gmail Trigger:** Google hesabınızla OAuth bağlantısı kurun ve kontrol sıklığını belirleyin. Çoğu ekip için 1–5 dakika yeterlidir. "Simplify" seçeneğini kapatırsanız başlık bilgileri (headers) dahil tüm veri gelir; filtrelemede bu bilgilere ihtiyacınız olacak.
- **Outlook Trigger:** Microsoft 365 hesabıyla bağlanır, belirli bir klasörü izleyebilir.
- **Email Trigger (IMAP):** Sunucu adresi, port (genellikle 993), kullanıcı adı ve uygulama şifresi girilir. "Mark as read" seçeneğine dikkat edin: Ortak kutuda ekip okunmamış mesajları takip ediyorsa bu seçeneği kapalı tutun.

Pratik bir ipucu: Tüm gelen kutusunu izlemek yerine, e-posta istemcinizde bir kural tanımlayın ve iş e-postalarını "CRM" adlı bir etikete ya da klasöre yönlendirin. n8n yalnızca o klasörü izlesin. Böylece kontrolü bir ölçüde insanda bırakmış olursunuz.

### 2. Gereksiz e-postaları filtreleyin

Bu adım atlanırsa CRM birkaç hafta içinde bülten gönderen adreslerle, "noreply" hesaplarıyla ve otomatik yanıtlarla dolar. Bir **IF** veya **Filter** düğümüyle şu koşulları eleyin:

- Gönderen adresinde `noreply`, `no-reply`, `mailer-daemon`, `notifications` geçenler
- Başlıklarda `List-Unsubscribe` bulunanlar (büyük olasılıkla bülten)
- `Auto-Submitted: auto-replied` başlığı olanlar veya konusunda "Out of Office", "Otomatik yanıt", "İzindeyim" geçenler
- Gönderen alan adı kendi şirketinizin alan adı olanlar (iç yazışmalar)
- Fatura, kargo, banka bildirimi gibi işlem e-postaları (bilinen gönderen listesiyle)

Bu kara listeyi Google Sheets'te tutup n8n'den okumak, her yeni istisnada workflow'u düzenlemekten çok daha pratiktir. Sahada gördüğümüz tabloda, ortak bir info@ kutusundaki mesajların ciddi bir kısmı bu filtreyle elenir. Geriye kalan mesajlar ise gerçekten CRM'e girmesi gereken yazışmalardır.

### 3. Gönderen bilgisini ayrıştırın

Bir **Code** düğümüyle gönderenin adını, e-posta adresini ve alan adını çıkarın. Ücretsiz e-posta sağlayıcılarını da işaretleyin, çünkü gmail.com adresli birini "Gmail" adlı bir şirkete bağlamak istemezsiniz:

```javascript
const freeDomains = ['gmail.com','hotmail.com','outlook.com','yahoo.com','icloud.com','yandex.com','windowslive.com'];

return $input.all().map(item => {
  const from = item.json.from?.value?.[0] || {};
  const email = (from.address || '').toLowerCase().trim();
  const domain = email.split('@')[1] || '';
  const nameParts = (from.name || '').trim().split(' ');
  return {
    json: {
      ...item.json,
      senderEmail: email,
      senderDomain: domain,
      firstName: nameParts.slice(0, -1).join(' ') || nameParts[0] || '',
      lastName: nameParts.length > 1 ? nameParts[nameParts.length - 1] : '',
      isFreeDomain: freeDomains.includes(domain)
    }
  };
});
```

Tetikleyiciye göre `from` alanının yapısı biraz farklı olabilir. İlk çalıştırmada gelen veriyi inceleyip alan adlarını ona göre uyarlayın.

### 4. Yapay zekâ ile sınıflandırın ve özetleyin

Burası otomasyonu "kayıt tutan" bir araçtan "satışa yardım eden" bir araca dönüştüren adımdır. Bir LLM düğümüne (OpenAI, Anthropic veya n8n'in AI Agent düğümü) e-postanın konusunu ve gövdesinin ilk 2.000–3.000 karakterini gönderin. Modelden yapılandırılmış JSON çıktısı isteyin:

```
Aşağıdaki B2B e-postasını analiz et ve yalnızca JSON döndür:
{
  "kategori": "yeni_talep | mevcut_musteri | destek | tedarikci | is_basvurusu | spam | diger",
  "ozet": "en fazla 2 cümle Türkçe özet",
  "aciliyet": "yuksek | orta | dusuk",
  "unvan": "imzada geçiyorsa kişinin unvanı, yoksa boş",
  "telefon": "imzada geçiyorsa telefon, yoksa boş",
  "sirket_adi": "imzada geçiyorsa şirket adı, yoksa boş"
}
```

İmzadan unvan, telefon ve şirket adını çıkarmak, CRM kayıtlarının kalitesini ciddi biçimde artırır. Ardından bir **Switch** düğümüyle kategoriye göre akışı dallandırın:

- `yeni_talep` → lead olarak oluştur, satış ekibine bildir
- `mevcut_musteri` → mevcut kişiye aktivite ekle, hesap sahibine haber ver
- `destek` → destek sistemine veya ilgili kanala yönlendir
- `is_basvurusu`, `tedarikci`, `spam` → CRM'e yazma, gerekirse başka bir yere kaydet

Model çıktısını her zaman bir **Code** düğümüyle doğrulayın. JSON bozuk gelirse veya kategori boş kalırsa e-postayı "diger" olarak işaretleyip manuel incelemeye düşürün. Yapay zekâya körü körüne güvenmek, otomasyonun en sık rastlanan kırılma noktasıdır.

### 5. CRM'de kişiyi bulun veya oluşturun

Tekrarlayan kayıtları önlemenin temel kuralı şudur: **Önce ara, sonra oluştur.**

- **HubSpot:** HubSpot düğümündeki Contact kaynağının "Create or Update" işlemi, e-posta adresini anahtar olarak kullanır. Kişi varsa günceller, yoksa oluşturur. Tek düğümle upsert yapmanın en temiz yoludur.
- **Pipedrive:** Önce Person → Search ile e-posta adresini arayın. Sonuç boşsa Person → Create ile kişiyi oluşturun. İki dalı bir **Merge** düğümüyle birleştirerek sonraki adımlara tek bir `person_id` taşıyın.
- **Zoho CRM:** Lead veya Contact modülünde upsert işlemini kullanabilirsiniz. Bu noktada kuruma özgü bir karar vermeniz gerekir: Yeni gelen kişi "Lead" olarak mı açılacak, yoksa doğrudan "Contact" olarak mı?

Kişi oluşturulurken kaynak alanına (lead source) mutlaka "Inbound E-posta" gibi bir değer yazın. Birkaç ay sonra "e-postadan gelen talepler ne kadar pipeline üretti?" sorusunun cevabı bu tek alana bağlıdır.

### 6. Şirket kaydını eşleyin

`isFreeDomain` değeri `false` ise alan adı üzerinden şirket araması yapın. HubSpot alan adına göre otomatik şirket ilişkilendirmesi yapabilir; Pipedrive ve Zoho'da ise Organization / Account araması yapıp sonucu kişiye bağlamanız gerekir.

Şirket bilgisini zenginleştirmek isterseniz bu noktaya bir **HTTP Request** düğümü ekleyebilirsiniz. Örneğin [Apollo.io](https://get.apollo.io/679irkzm35ya) API'si üzerinden sektör, çalışan sayısı ve LinkedIn profili gibi alanları çekip CRM'e yazabilirsiniz. Türkiye'deki şirketlerin gerçekten var olup olmadığını ve doğru unvanla kaydedildiğini kontrol etmek için ayrıca [Türkiye'de lead şirket doğrulama otomasyonu](/blog/turkiyede-lead-sirket-dogrulama-n8n) rehberimize göz atabilirsiniz.

### 7. E-postayı aktivite olarak kaydedin

Şimdi asıl işi yapıyoruz: E-postayı kişinin zaman akışına eklemek.

- **HubSpot:** Engagement kaynağıyla bir "Email" veya "Note" kaydı oluşturup kişi ve şirket ID'leriyle ilişkilendirin.
- **Pipedrive:** Note → Create ile `person_id`, `org_id` ve varsa `deal_id` alanlarına bağlı bir not ekleyin.
- **Zoho CRM:** İlgili kayda Note ekleyin veya Activities modülünü kullanın.

Not içeriği için şu şablon iyi sonuç verir:

```
📩 Gelen e-posta — {{tarih}}
Konu: {{konu}}
Kategori: {{kategori}} | Aciliyet: {{aciliyet}}
Özet: {{ai_ozet}}
---
{{e-posta gövdesinin ilk 1500 karakteri}}
```

Tüm gövdeyi değil, kısaltılmış halini yazmak hem CRM'i okunabilir tutar hem de gereksiz kişisel veri saklamayı azaltır. Uzun yazışma zincirlerinde alıntılanan eski mesajları (">" ile başlayan satırlar veya "... tarihinde ... yazdı:" ifadesinden sonrası) kesmek de iyi bir pratiktir.

### 8. Bildirim ve görev atayın

Kategori `yeni_talep` ve aciliyet `yuksek` ise:

- Slack veya Teams'te satış kanalına kişi adı, şirket, özet ve CRM kayıt linkini içeren bir mesaj gönderin.
- CRM'de sorumlu temsilciye "2 saat içinde dön" vadeli bir görev oluşturun.

Gelen talepleri temsilciler arasında adil biçimde dağıtmak istiyorsanız bu adıma [n8n ile round-robin lead atama](/blog/n8n-ile-lead-atama-otomasyonu) mantığını entegre edebilirsiniz. Mevcut müşteriden gelen e-postalarda ise bildirimi doğrudan hesap sahibine (owner) yönlendirmek yeterlidir.

## HubSpot, Pipedrive ve Zoho'da farklar neler?

Üç CRM'de de bu akış kurulabilir, ancak bazı pratik farklar vardır:

- **HubSpot:** Upsert desteği ve alan adına göre şirket ilişkilendirmesi sayesinde en az düğümle kurulan seçenektir. Ancak HubSpot'un kendi e-posta entegrasyonu da (Gmail/Outlook eklentisi) e-posta kaydedebilir. Çift kayıt oluşmaması için hangi kutunun hangi yöntemle loglandığını netleştirin.
- **Pipedrive:** Pipedrive'ın yerleşik e-posta senkronizasyonu da vardır, fakat kullanıcı bazlıdır ve ortak kutularda her zaman istenen esnekliği sağlamaz. n8n ile arama, oluşturma ve not ekleme adımlarını kendiniz kurgularsınız; buna karşılık deal bağlama mantığı üzerinde tam kontrolünüz olur.
- **Zoho CRM:** Lead / Contact ayrımı ve modül yapısı daha katıdır. Yeni bir e-posta gönderenin önce Lead olarak açılıp nitelendikten sonra dönüştürülmesi gibi bir süreç tasarlamanız gerekebilir. OAuth kurulumunda doğru veri merkezini (EU, COM vb.) seçmeye dikkat edin.

Hangi CRM'i kullanırsanız kullanın, otomasyon kurulmadan önce mevcut verinin temiz olması işinizi kolaylaştırır. Eski kayıtlarda tekrarlar varsa e-posta ile arama yanlış kişiyi bulabilir. Bu nedenle kuruluma başlamadan önce [yapay zekâ ile CRM verilerini temizleme ve zenginleştirme](/blog/yapay-zeka-ile-crm-verilerini-otomatik-temizleme-ve-zenginlestirme-rehberi) sürecinden geçmenizi öneririz.

## KVKK ve veri güvenliği açısından nelere dikkat etmeli?

E-postalar kişisel veri içerir ve bunları CRM'e otomatik aktarmak bir veri işleme faaliyetidir. Hukuki değerlendirmeyi mutlaka kendi danışmanınızla yapın. Teknik tarafta ise şu önlemleri öneriyoruz:

- **Kapsamı sınırlayın:** Kişisel kutular yerine ortak satış kutularıyla başlayın; kişisel kutu eklenecekse çalışan bilgilendirmesini yapın.
- **Veriyi minimize edin:** Gövdenin tamamı yerine özet ve kısaltılmış metin saklayın. Ekleri (CV, kimlik fotokopisi vb.) otomatik olarak CRM'e yüklemeyin.
- **Hassas kategorileri dışlayın:** İş başvurularını CRM'e yazmayın, İK sürecine yönlendirin.
- **LLM sağlayıcısını bilinçli seçin:** Hangi verinin yurt dışındaki bir API'ye gittiğini bilin. Gerekirse e-posta adreslerini ve telefon numaralarını modele göndermeden önce maskeleyin.
- **Self-hosted n8n kullanıyorsanız:** Kimlik bilgilerini (credentials) şifreli saklayın, execution loglarının ne kadar süre tutulacağını belirleyin ve sunucu erişimini kısıtlayın.

## En sık yapılan hatalar nelerdir?

Bu tür kurulumlarda en sık karşılaştığımız sorunlar şunlar:

1. **Filtre olmadan canlıya almak:** İlk gün CRM yüzlerce bülten göndereni kaydıyla dolar ve ekibin otomasyona güveni sarsılır.
2. **Önce ara, sonra oluştur kuralını atlamak:** Aynı kişi için onlarca kopya kayıt oluşur.
3. **Ücretsiz alan adlarını şirket sanmak:** "gmail.com" adlı bir şirkete yüzlerce kişi bağlanır.
4. **Kendi gönderdiğiniz yanıtları da işlemek:** Gönderilen kutusu izleniyorsa döngüler ve çift kayıtlar oluşur. Gönderilen e-postaları ayrı bir akışla ve bilinçli olarak loglayın.
5. **Hata yönetimi kurmamak:** CRM API'si bir dakikalığına yanıt vermediğinde e-posta sessizce kaybolur. n8n'de bir **Error Workflow** tanımlayın ve başarısız çalıştırmaları Slack'e ya da bir tabloya düşürün.
6. **Rate limit'leri göz ardı etmek:** İlk kurulumda geçmiş e-postaları toplu aktarıyorsanız **Loop Over Items** ve **Wait** düğümleriyle istekleri yavaşlatın.

## Maliyeti ne kadar?

Maliyet üç kalemden oluşur:

- **n8n:** Self-hosted Community sürümü lisans ücreti gerektirmez; yalnızca sunucu maliyeti vardır (küçük bir VPS çoğu KOBİ için yeterlidir). n8n Cloud ise çalıştırma sayısına göre fiyatlandırılan aylık paketler sunar. Güncel fiyatlar için n8n'in sitesini kontrol edin.
- **LLM kullanımı:** Sınıflandırma ve özet için küçük, hızlı modeller yeterlidir. E-posta başına birkaç bin token işlendiğinde, ayda birkaç bin e-posta için bile maliyet genellikle düşük kalır. Kesin rakam seçtiğiniz modele ve e-posta uzunluğuna bağlıdır.
- **Kurulum ve bakım emeği:** Temel akış deneyimli biri tarafından bir iki günde kurulabilir. Filtrelerin oturması, kategori mantığının ince ayarı ve ekip alışkanlıklarının değişmesi ise genellikle birkaç hafta sürer.

Karşılaştırma için baştaki hesaba dönelim: Beş kişilik bir ekip ayda yaklaşık 100 saatini elle veri girişine harcıyorsa, otomasyonun kendini amorti etmesi için çok kısa bir süre yeterli olur.

## Başarıyı nasıl ölçersiniz?

Otomasyonu canlıya aldıktan sonra şu metrikleri takip edin:

- **Kayıt kapsamı:** Ortak kutuya gelen iş e-postalarının yüzde kaçı CRM'de görünüyor?
- **Hatalı sınıflandırma oranı:** Haftada bir, rastgele 20 kaydı elle kontrol edin ve yanlış kategorideki kayıtları sayın.
- **Tekrar kayıt sayısı:** CRM'in duplicate raporunda yeni kopya oluşuyor mu?
- **İlk yanıt süresi:** Yeni talep geldikten sonra temsilcinin ilk dönüşüne kadar geçen süre.
- **Inbound e-posta kaynaklı pipeline:** "Inbound E-posta" kaynağıyla açılan fırsatların toplam değeri ve kazanma oranı.

Inbound akış oturduktan sonra birçok ekip aynı altyapıyı outbound tarafına da genişletmek ister. Soğuk e-posta kampanyalarına gelen yanıtları da bu akışla CRM'e işlemek mümkündür. Outbound süreçlerini uçtan uca dış kaynakla yürütmek isteyen B2B SaaS şirketleri için [SAAS Corner'ın outbound satış ve lead generation hizmeti](https://saascorner.co), gelen yanıtların CRM'e düzenli akmasını da sürecin parçası olarak ele alır.

## Sık sorulan sorular

### n8n ile gelen e-postaları CRM'e kaydetmek için kod bilmek gerekir mi?

Temel akış büyük ölçüde sürükle-bırak düğümlerle kurulabilir. Gönderen adını ayrıştırmak veya yapay zekâ çıktısını doğrulamak için kısa JavaScript parçaları işinizi kolaylaştırır, ancak bunlar birkaç satırdan ibarettir. Bu yazıdaki örnekler çoğu senaryo için doğrudan uyarlanabilir.

### CRM'in kendi e-posta entegrasyonu varken neden n8n kullanmalıyım?

Yerleşik entegrasyonlar genellikle kullanıcı bazlıdır ve filtreleme, sınıflandırma, görev atama gibi iş kurallarını sınırlı ölçüde destekler. n8n ile ortak kutuları işleyebilir, yapay zekâ ile niyet tespiti yapabilir ve e-postayı CRM dışındaki sistemlere (Slack, destek aracı, Google Sheets) aynı anda yönlendirebilirsiniz. Çift kayıt oluşmaması için iki yöntemi aynı kutuda birlikte çalıştırmamaya dikkat edin.

### Ekli dosyalar da CRM'e aktarılabilir mi?

Evet. Tetikleyicide ekleri binary veri olarak indirip HubSpot, Pipedrive veya Zoho'nun dosya yükleme uç noktalarına gönderebilirsiniz. Yine de KVKK ve depolama maliyeti nedeniyle ekleri yalnızca belirli kategorilerde (ör. teklif talebi, sipariş formu) ve belirli dosya türlerinde aktarmanızı öneririz.

### Geçmişteki e-postaları da toplu olarak aktarabilir miyim?

Evet. Gmail veya IMAP düğümüyle belirli bir tarih aralığındaki e-postaları çekip aynı akıştan geçirebilirsiniz. Bu işlemi CRM API limitlerini aşmamak için küçük partiler ve bekleme süreleriyle yapın. Önce birkaç yüz e-postalık bir test ile filtrelerin doğru çalıştığından emin olun.

## Sonuç

Gelen e-postaları n8n ile CRM'e otomatik kaydetmek, ilk bakışta küçük bir verimlilik iyileştirmesi gibi görünür. Pratikte ise satış ekibinin hafızasını kişilerin gelen kutusundan çıkarıp kurumsal bir varlığa dönüştürür. Doğru filtreler, "önce ara, sonra oluştur" disiplini, yapay zekâ destekli sınıflandırma ve sağlam hata yönetimiyle kurulan bir akış, hem kaçan lead'leri hem de veri girişine harcanan saatleri büyük ölçüde azaltır.

Önerimiz basit: Tek bir ortak kutuyla başlayın, iki hafta boyunca sonuçları elle kontrol edin, ardından kapsamı genişletin. Kendi CRM'inize ve süreçlerinize uygun bir e-posta otomasyonunu birlikte tasarlamak isterseniz [Corner Group ekibiyle iletişime geçin](/iletisim); mevcut yapınızı inceleyip size en uygun akışı birlikte kuralım.
