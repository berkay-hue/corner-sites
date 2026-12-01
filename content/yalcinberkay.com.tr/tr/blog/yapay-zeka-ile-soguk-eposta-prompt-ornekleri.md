---
title: "Yapay Zeka ile Soğuk E-posta: Pratik Prompt Örnekleri"
description: "Soğuk e-postada yapay zekayı nasıl kullanmalı, hangi bilgileri prompt'a vermeli ve çıktıyı nasıl kontrol etmelisiniz? Türkçe örneklerle anlatıyoruz."
date: "2026-12-01"
category: "Outbound"
image: "https://images.pexels.com/photos/7362/startup-photos.jpg?auto=compress&cs=tinysrgb&h=650&w=940"
imageAlt: "Yapay Zeka ile Soğuk E-posta: Pratik Prompt Örnekleri"
---

Yapay zeka ile soğuk e-posta yazmanın en verimli yolu, modele "bana bir satış e-postası yaz" demek değildir. Doğru yol, modele **hedef kitleyi, alıcının somut sorununu, sizin kanıtınızı, tonu ve kısıtları** net bir çerçeveyle vermek ve çıktıyı bir insanın düzenleyip onaylamasıdır. İyi kurulmuş bir prompt, araştırma ve ilk taslak süresini ciddi biçimde kısaltır. Mesajın ilgili, doğru ve insani olup olmadığına ise hâlâ satış ekibi karar verir.

Bu yazıda outbound ekiplerde kullandığım prompt yapısını ve kopyalayıp kendi bağlamınıza uyarlayabileceğiniz somut örnekleri paylaşıyorum. Örnekler ICP tanımından ilk e-postaya, konu satırlarından takip mesajlarına ve itiraz yanıtlarına kadar uzanıyor. Amaç daha fazla e-posta göndermek değil. Amaç, aynı sürede daha isabetli e-postalar göndermek.

## Yapay zeka soğuk e-postada neyi iyi yapar, neyi yapamaz?

Önce beklentiyi doğru kurmak gerekiyor. Çoğu ekip yapay zekayı ya sihirli değnek sanıyor ya da "robot gibi yazıyor" diyerek tamamen bırakıyor. İkisi de yanlış.

**Yapay zekanın gerçekten iyi olduğu işler:**
- Uzun bir web sitesi metnini, faaliyet raporunu ya da iş ilanını 3-4 maddelik bir özete çevirmek
- Aynı mesajın farklı rollere (CFO, operasyon müdürü, satış direktörü) göre varyasyonlarını üretmek
- 10-15 konu satırı alternatifi çıkarmak
- Var olan bir e-postayı kısaltmak, sadeleştirmek, jargonu temizlemek
- Bir e-postayı alıcının gözünden eleştirmek

**Yapay zekanın zayıf olduğu işler:**
- Alıcı hakkında gerçekte bilmediği bir bilgiyi "biliyormuş gibi" yazmak. Bu durumda uydurur.
- Sizin ürününüzün hangi müşteride hangi sonucu ürettiğini bilmek. Bunu siz vermezseniz genel ve boş vaatler üretir.
- Pazarın ve sektörün nüansını, Türkiye'deki iş kültürünü kendiliğinden yakalamak
- Hangi hesabın aslında zamanınıza değmediğine karar vermek

Bu ayrım, SDR rolünün geleceğiyle ilgili tartışmanın da özü. Konuyu daha geniş ele aldığım [yapay zekanın SDR'ların yerini alıp alamayacağına dair yazıda](/blog/yapay-zeka-sdrlarin-yerini-alabilir-mi) da aynı sonuca varıyorum: Yapay zeka SDR'ın elini hızlandırır, yargısının yerini almaz.

## İyi bir soğuk e-posta prompt'unun 5 bileşeni

Aşağıdaki örneklerin hepsi aynı iskelete dayanıyor. Bu iskeleti bir kez oturtursanız, her yeni kampanyada sıfırdan düşünmenize gerek kalmaz.

1. **Rol ve bağlam:** Modele kim olduğunu ve kime yazdığını söyleyin. Örneğin: "B2B SaaS firmasında çalışan, üretim sektöründeki operasyon direktörlerine yazan bir satış temsilcisisin."
2. **Alıcı bilgisi (girdi):** Şirket adı, sektör, çalışan sayısı, rol, son haberler, iş ilanları. Model yalnızca buraya yazdığınız bilgiyi kullanmalı.
3. **Değer önerisi ve kanıt:** Ürününüzün hangi sorunu çözdüğünü ve elinizdeki gerçek kanıtı yazın. Bu bir müşteri tipi, bir süreç değişikliği ya da ölçülebilir bir sonuç olabilir. Kanıt yoksa modelden kanıt uydurmamasını açıkça isteyin.
4. **Kısıtlar:** Kelime sınırı (ilk e-posta için 50-90 kelime iyi bir aralık), tek bir çağrı, link yok, emoji yok, "umarım bu e-posta sizi iyi bulur" gibi kalıplar yok.
5. **Çıktı formatı:** Kaç varyasyon istediğiniz, hangi başlıklarla döneceği, konu satırının ayrı yazılıp yazılmayacağı.

Bir de altıncı, gizli bileşen var: **"Bilmiyorsan yazma" kuralı.** Prompt'un sonuna şu cümleyi eklemek, uydurma kişiselleştirmeyi büyük ölçüde engeller:

> "Girdide olmayan hiçbir bilgiyi alıcı hakkında iddia etme. Emin olmadığın bir yer varsa [DOĞRULA] etiketiyle işaretle."

## Pratik prompt örnekleri

Aşağıdaki prompt'ları ChatGPT, Claude, Gemini ya da kullandığınız satış aracındaki yapay zeka asistanında çalıştırabilirsiniz. Köşeli parantez içindeki alanları kendi bilgilerinizle doldurun.

### 1. ICP ve ağrı noktası haritası çıkarma

Kampanya yazmaya başlamadan önce kime, hangi sorunla gittiğinizi netleştirmeniz gerekir. Bu prompt, ekip içi beyin fırtınasını hızlandırır.

```
Sen deneyimli bir B2B satış stratejistisin.

Ürünümüz: [ürünün 2 cümlelik tanımı]
Mevcut en iyi müşterilerimizin ortak özellikleri: [sektör, çalışan aralığı, kullandıkları araçlar, satın alan rol]

Görev:
1. Bu ürün için 3 farklı ICP segmenti öner.
2. Her segment için karar verici ve etkileyici rolleri listele.
3. Her rol için, bu rolün günlük işinde yaşadığı 3 somut sorunu yaz. Sorunlar ürün özelliği değil, iş sonucu diliyle yazılsın.
4. Her sorun için, dışarıdan gözlemlenebilecek bir sinyal öner (ör. iş ilanı, yeni şube, yazılım değişikliği).

Tablo formatında dön. Genel ifadelerden kaçın.
```

Bu prompt'un çıktısı doğrudan e-posta olmaz. Size bir mesajlaşma haritası verir. En değerli kısım 4. maddedir, çünkü "sinyal" kavramı listeyi ve kişiselleştirmeyi bağlar. Bu sinyallere göre liste kurmak için [B2B potansiyel müşteri listesi oluşturma rehberine](/blog/b2b-potansiyel-musteri-listesi-nasil-olusturulur) göz atabilirsiniz.

### 2. Hesap araştırmasından kişiselleştirme cümlesi üretme

Kişiselleştirmenin en çok zaman alan kısmı, şirket hakkında okunacak metinden tek bir anlamlı cümle çıkarmaktır. Burada yapay zeka gerçekten zaman kazandırır.

```
Aşağıda bir şirketin web sitesi "Hakkımızda" metni ve son 2 iş ilanı var.

[metni yapıştır]

Alıcı: [isim], [rol]
Ürünümüzün çözdüğü sorun: [tek cümle]

Görev:
- Bu metinden, ürünümüzün çözdüğü sorunla bağlantılı olabilecek en fazla 2 gözlem çıkar.
- Her gözlem için, e-postanın açılışında kullanılabilecek 1 cümle yaz (en fazla 20 kelime).
- Cümle iltifat içermesin ("harika işler yapıyorsunuz" gibi). Gözleme dayansın.
- Metinde dayanak yoksa "Uygun gözlem yok" yaz.
```

Örnek çıktı şöyle olabilir:

> "Son iki ayda üç ayrı bölge için saha satış temsilcisi ilanı açtığınızı gördüm. Ekip büyürken bölge dağılımını nasıl yönettiğinizi merak ettim."

"Uygun gözlem yok" seçeneği önemli. Modeli zorlarsanız bir şey bulur, ama bulduğu şey genellikle zayıf ya da yanlış olur. Bu durumda segment düzeyinde bir açılış kullanmak daha dürüsttür.

### 3. İlk e-posta taslağı

Asıl iş burada. Aşağıdaki prompt, yıllardır işe yaradığını gördüğüm yapıyı kullanıyor: **gözlem, sorun, kanıt, düşük eşikli soru.**

```
Sen Türkiye'de B2B satış yapan, sade ve doğrudan yazan bir satış temsilcisisin.

Alıcı bilgisi:
- İsim: [isim]
- Rol: [rol]
- Şirket: [şirket], [sektör], yaklaşık [çalışan sayısı] çalışan
- Gözlem: [2. prompt'tan gelen cümle]

Bizim bilgimiz:
- Çözdüğümüz sorun: [sorun]
- Kanıt: [gerçek müşteri tipi ve sonucu, ya da "kanıt yok"]
- İstediğimiz aksiyon: 15 dakikalık bir görüşme değil, ilgi olup olmadığını anlamak

Kurallar:
- 60-90 kelime
- "Siz" hitabı, samimi ama resmi ton
- Tek paragraf ya da en fazla 3 kısa paragraf
- Link, ek, emoji, büyük harfle vurgu yok
- "Umarım iyisinizdir", "kendimi tanıtayım", "lider çözüm" gibi kalıplar yok
- Son cümle evet/hayır ile cevaplanabilecek tek bir soru olsun
- Kanıt yoksa sonuç rakamı uydurma

3 varyasyon yaz: biri sorun odaklı, biri gözlem odaklı, biri soru ile açılan.
```

Bu prompt'tan çıkan iyi bir taslak şuna benzer:

> Merhaba Ayşe Hanım,
>
> Son dönemde üç bölge için saha satış ilanı açtığınızı gördüm. Ekip hızla büyürken temsilcilerin hangi hesaplarla ilgileneceği genelde Excel'de ve kişisel ilişkilerle belirleniyor. Bir süre sonra bölgeler arasında çakışma ve sahipsiz hesaplar oluşuyor.
>
> Benzer büyüklükteki dağıtım firmalarında hesap dağılımını kural bazlı hale getirip yöneticinin haftalık takibini sadeleştiriyoruz.
>
> Bu konu şu an gündeminizde mi, yoksa yanlış kişiye mi yazdım?

Dikkat edin: Bu taslakta ne yüzdelik bir sonuç ne de bir müşteri adı var. Elinizde gerçek ve paylaşılabilir bir sonuç varsa ekleyin. Yoksa modelin bunu uydurmasına izin vermeyin. Alıcılar şişirilmiş rakamları çok çabuk fark ediyor.

### 4. Konu satırı varyasyonları

Konu satırı, en kolay test edilen ama en çok ihmal edilen alan. Yapay zekadan bir kerede çok sayıda seçenek almak ve içinden ekip olarak 2-3 tanesini seçmek iyi bir pratik.

```
Aşağıdaki soğuk e-posta için 12 konu satırı öner.

[e-postayı yapıştır]

Kurallar:
- 2-5 kelime
- Küçük harfle başlayabilir, iç yazışma gibi görünsün
- Soru işareti en fazla 3 seçenekte olsun
- "Fırsat", "ücretsiz", "teklif", "acil" gibi spam tetikleyici kelimeler yok
- Clickbait yok. E-postanın içeriğiyle doğrudan ilgili olsun.

Her birinin yanına hangi psikolojik mekanizmaya dayandığını tek kelimeyle yaz (merak, alaka, isim, sorun vb.).
```

Örnek çıktılar: "bölge dağılımı", "yeni saha ekibi", "ayşe hanım, kısa soru", "hesap çakışmaları". Bu tür kısa ve iç yazışma havasındaki satırlar, pazarlama bülteni gibi görünen başlıklardan genellikle daha doğal durur. Konu satırının ötesinde yanıt oranını etkileyen diğer faktörleri [soğuk e-postada yanıt oranını artırma yazısında](/blog/soguk-eposta-yanit-orani-nasil-artirilir) detaylandırdım.

### 5. Takip e-postaları

Takip e-postalarının en büyük hatası, "önceki e-postamı gördünüz mü?" diye yazmaktır. Her takip yeni bir açı getirmeli. Yapay zeka bu açıları çeşitlendirmekte iyidir.

```
Aşağıdaki ilk e-postaya cevap gelmedi.

[ilk e-posta]

Bir sekans için 3 takip e-postası yaz:
- Takip 1 (3 iş günü sonra): Farklı bir sorun açısı. En fazla 50 kelime.
- Takip 2 (7 iş günü sonra): Bu rolün sektöründe sık görülen bir hatayı anlatan kısa bir gözlem. Satış yok. En fazla 60 kelime.
- Takip 3 (14 iş günü sonra): Kibar bir kapanış ("doğru zaman değilse sorun değil"). En fazla 40 kelime.

Kurallar:
- "Sadece hatırlatmak istedim", "önceki e-postamı gördünüz mü" yok
- Her biri tek başına okunduğunda anlaşılır olsun
- Aynı çağrıyı tekrar etme, her birinde farklı ve düşük eşikli bir soru olsun
```

Takip zamanlamasını ve kanal karışımını (e-posta, LinkedIn, telefon) nasıl kurguladığımı [outbound satış sekansı kurma rehberinde](/blog/outbound-satis-sekansi-nasil-kurulur) adım adım anlattım. Yapay zeka metni üretir. Sekansın mimarisine ise siz karar vermelisiniz.

### 6. Gelen yanıtlara ve itirazlara cevap taslağı

Yanıt geldiğinde hız önemlidir. Ama aceleyle yazılmış savunmacı bir cevap, sıcak bir lead'i soğutabilir. Bu prompt ilk taslağı hızlandırır.

```
Soğuk e-postamıza şu cevap geldi:

"[gelen cevap, ör. 'Şu an bütçemiz yok, belki yılın ikinci yarısında']"

Bağlam: [ürün, alıcının rolü, ilk e-postanın konusu]

Görev:
- Bu cevabın gerçek anlamını tek cümleyle yorumla (gerçek itiraz mı, nazik ret mi, zamanlama mı?).
- 2 yanıt taslağı yaz: biri kapıyı açık tutan, biri küçük bir sonraki adım öneren.
- Baskıcı, ısrarcı veya "ama size şunu kaçırıyorsunuz" tonunda olmasın.
- En fazla 60 kelime.
```

Bu prompt'taki ilk adım, yani cevabın yorumlanması, özellikle yeni SDR'lar için öğretici. Modelin yorumuna körü körüne güvenmeyin. Ama bu yorum, ekip içinde "bu cevabı nasıl okuduk?" tartışmasını başlatmak için iyi bir araç.

### 7. Kendi e-postanızı eleştirtme

En az kullanılan ama bence en değerli prompt bu. Modeli yazar olarak değil, sert bir alıcı olarak kullanın.

```
Sen [sektör] sektöründe [rol] pozisyonundasın. Günde onlarca satış e-postası alıyorsun ve çoğunu 3 saniyede siliyorsun.

Aşağıdaki e-postayı oku:

[e-posta]

1. İlk 3 saniyede ne düşündün?
2. Hangi cümle sana "bu toplu gönderim" hissi verdi?
3. Neye inanmadın?
4. Cevap vermen için ne değişmeliydi?
5. 1-10 arası, cevap verme olasılığını puanla ve gerekçesini yaz.

Nazik olma, dürüst ol.
```

Bu prompt'u ekip toplantılarında kullanmak, "bence güzel olmuş" düzeyindeki yorumları somut eleştiriye çevirir. Yine de modelin verdiği puan gerçek yanıt oranının tahmini değildir. Bu bir tartışma aracıdır.

## Bu prompt'ları ekipte nasıl ölçeklendirirsiniz?

Tek tek prompt çalıştırmak bir SDR için işe yarar. Ama 3-5 kişilik bir ekipte herkes kendi prompt'unu yazarsa, marka sesi dağılır ve hangi mesajın neden çalıştığını ölçemezsiniz. Önerdiğim iş akışı şu:

1. **Prompt kütüphanesi oluşturun.** Yukarıdaki 7 prompt'u ortak bir dokümanda tutun. Her prompt'un sahibi ve son güncelleme tarihi olsun.
2. **Girdi verisini standartlaştırın.** Prompt'a giren bilgi (rol, sektör, çalışan sayısı, sinyal) CRM'deki alanlardan gelsin. Alan boşsa prompt çalıştırılmasın. Doğru, güncel iletişim ve firmografik veri için [Apollo.io](https://get.apollo.io/679irkzm35ya) gibi bir veri platformu iyi bir başlangıç noktasıdır. Türkiye pazarında hangi aracın ne kadar isabetli olduğunu [B2B veri zenginleştirme araçları karşılaştırmasında](/blog/b2b-veri-zenginlestirme-araclari-turkiye) ele aldım.
3. **Katmanlı kişiselleştirme yapın.** Her hesaba aynı emeği harcamayın. Örneğin:
   - **A seviyesi (en değerli 20-30 hesap):** Tam araştırma, 2. ve 3. prompt, insan tarafından baştan sona düzenleme
   - **B seviyesi (sonraki 100-200 hesap):** Segment düzeyinde mesaj ve yapay zekayla üretilen tek kişiselleştirme cümlesi
   - **C seviyesi:** Segment şablonu, kişiselleştirme yok ya da minimum
4. **İnsan onayını zorunlu tutun.** Yapay zekanın ürettiği hiçbir e-posta, bir insan okumadan sekansa girmesin. Bir SDR'ın taslak başına 30-60 saniye kontrol süresi ayırması, yanlış bilgi içeren bir e-postanın vereceği zarardan çok daha ucuzdur.
5. **Haftalık prompt revizyonu yapın.** Hangi varyasyonun yanıt aldığını, hangi kişiselleştirme cümlesinin "yanlış bilgi" nedeniyle düzeltildiğini not edin ve prompt'u buna göre güncelleyin.

Bu süreci sıfırdan kurmak için iç kaynağınız yoksa, B2B SaaS şirketleri için outbound ve lead generation sürecini uçtan uca yöneten [SAAS Corner'ın outbound hizmeti](https://saascorner.co) gibi bir yapıyla çalışmak da bir seçenek.

## En sık yapılan hatalar neler?

Yapay zekayla soğuk e-posta yazan ekiplerde aynı hataları tekrar tekrar görüyorum:

- **Uydurma kişiselleştirme:** "LinkedIn'deki son paylaşımınızı çok beğendim" gibi, modelin hiç görmediği bir içerikten bahsetmesi. Alıcı bunu bir kez fark ederse, şirketinizin adı onun için kalıcı olarak "spam" kategorisine girer.
- **Aşırı uzun e-postalar:** Modeller varsayılan olarak uzun yazar. Kelime sınırını prompt'a yazmazsanız 200 kelimelik, üç paragraf faydayı sıralayan e-postalar alırsınız.
- **Çeviri kokan Türkçe:** "Bu e-postanın sizi iyi bulduğunu umuyorum", "değer katmak için uzanıyorum" gibi İngilizceden çevrilmiş kalıplar. Prompt'a "Türkiye'de iş yazışmasında doğal kullanılan dille yaz" ifadesini eklemek ve yasaklı kalıp listesi vermek işe yarar.
- **Hacmi artırıp kaliteyi düşürmek:** Yapay zeka taslak maliyetini düşürünce ekipler gönderim sayısını katlamak ister. Ama domain itibarı sınırsız değildir. Gönderim altyapısını hazırlamadan hacmi artırmak, en iyi e-postanın bile spam klasörüne düşmesine yol açar. Bu konuyu [domain ısındırma rehberinde](/blog/soguk-eposta-domain-isindirma) ayrıntılı anlattım.
- **Veri ve hukuk boyutunu atlamak:** Kişisel veriyi (isim, e-posta, LinkedIn profili) bir yapay zeka aracına yapıştırmak, verinin nerede işlendiği sorusunu doğurur. Kurumsal hesap kullanın, eğitim için veri paylaşımını kapatın ve mümkün olduğunda sadece gerekli alanları paylaşın. Outbound'un yasal çerçevesi için [soğuk e-posta ve KVKK yazısına](/blog/soguk-eposta-kvkk-outbound-ekipler) mutlaka bakın.

## Sonuçları nasıl ölçmelisiniz?

Yapay zekanın işe yarayıp yaramadığını "taslaklar güzel görünüyor" diyerek anlayamazsınız. Ölçmeniz gereken birkaç basit şey var:

- **Olumlu yanıt oranı:** Toplam yanıt değil, ilgi gösteren yanıtlar. "Listeden çıkarın" yanıtları da yanıttır, ama başarı değildir.
- **Taslak başına düzeltme süresi:** SDR'ların yapay zeka taslağını düzeltmek için harcadığı süre artıyorsa, prompt kötüleşiyor demektir.
- **Hata oranı:** Kontrol sırasında yanlış bilgi içerdiği için düzeltilen kişiselleştirme cümlelerinin oranı.
- **Görüşmeye dönüşüm:** Olumlu yanıtların ne kadarı gerçek bir toplantıya dönüştü?

A/B testlerinde sık yapılan bir hata, çok küçük örneklemle karar vermektir. Her varyasyonu en az birkaç yüz alıcıya göndermeden "bu daha iyi" demeyin. Aynı anda tek bir değişkeni test edin: ya konu satırı ya açılış cümlesi ya da çağrı. Üçünü birden değiştirirseniz hangisinin işe yaradığını bilemezsiniz.

Pratik bir başlangıç planı şöyle olabilir:

1. **1. hafta:** Tek bir segment seçin ve 3. prompt ile 3 varyasyon üretin. Ekip olarak en iyi ikisini seçin.
2. **2-3. hafta:** İki varyasyonu eşit sayıda, benzer profildeki alıcılara gönderin.
3. **4. hafta:** Olumlu yanıt oranını karşılaştırın. Kazanan varyasyonu temel alın ve 4. prompt ile konu satırı testine geçin.
4. **5. haftadan itibaren:** Kişiselleştirme katmanını (2. prompt) A seviyesi hesaplara ekleyin ve farkı ölçün.

## Sık sorulan sorular

### Yapay zekayla yazılmış soğuk e-postalar fark edilir mi?

Kontrolsüz kullanıldığında evet. Uzun, kalıp dolu, iltifatla açılan ve genel vaatlerle biten e-postalar artık alıcılar tarafından kolayca tanınıyor. Kısa, gözleme dayalı ve bir insanın son dokunuşunu almış e-postalar ise doğal okunur.

### Hangi yapay zeka aracı soğuk e-posta için en iyisi?

Genel amaçlı büyük dil modellerinin hepsi, iyi bir prompt'la kullanılabilir taslaklar üretir. Asıl farkı araç değil, modele verdiğiniz girdi ve kısıtlar yaratır. Seçim yaparken veri gizliliği ayarlarına ve mevcut CRM ya da sekans aracınızla entegrasyona bakın.

### Kişiselleştirmeyi tamamen yapay zekaya bırakabilir miyim?

Hesap araştırmasının özetlenmesini ve ilk cümle taslağını bırakabilirsiniz. Ama gözlemin doğruluğunu ve mesajın o kişiye gerçekten uygun olup olmadığını bir insanın kontrol etmesi gerekir. Özellikle yüksek değerli hesaplarda bu kontrol pazarlık konusu olmamalı.

### Yapay zeka kullanınca gönderim hacmini artırmalı mıyım?

Taslak maliyeti düştü diye gönderim hacmini otomatik olarak artırmayın. Önce aynı hacimde yanıt oranının yükselip yükselmediğine bakın. Hacmi ancak domain altyapınız, veri kaliteniz ve ekibinizin yanıtları karşılama kapasitesi buna hazırsa kademeli olarak artırın.

## Sonuç

Yapay zeka, soğuk e-postada en çok zaman alan iki işi, yani araştırmayı özetlemeyi ve ilk taslağı yazmayı hızlandırır. Ama işe yarayan bir outbound mesajı hâlâ üç şeye dayanır: **doğru kişi, gerçek bir sorun ve dürüst bir kanıt.** Bu yazıdaki 7 prompt, bu üç unsuru modele net biçimde vermeniz için bir çerçeve sunuyor. ICP haritasıyla başlayın, kişiselleştirmeyi katmanlara ayırın, her taslağı bir insanın gözünden geçirin ve sonuçları küçük, kontrollü testlerle ölçün.

Ekibiniz için yapay zeka destekli bir outbound süreci kurmak, prompt kütüphanenizi oluşturmak ya da mevcut kampanyalarınızı birlikte değerlendirmek isterseniz [Berkay Yalçın'ın sayfası](/tr) üzerinden benimle iletişime geçebilirsiniz.
