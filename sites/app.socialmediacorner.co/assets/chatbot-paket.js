/* SMC sohbet — e-ticaret hazır sistem paketi (AI'sız hazır cevaplar).
 * Sözleşme: scratchpad/eticaret/SOZLESME.md. Saf veri + fonksiyon; DOM'a dokunmaz. Düz <script defer> ile yüklenir,
 * window.SMC_CB_PAKET = { eticaret, doldur(dil, deger, sektorler), alanlar(dil), sektorler(dil), platformlar(dil), YER_TUTUCU_RE }.
 * YER_TUTUCU_RE (C15): panelin "Doldur" işareti ve "Doldurulacak" süzgeci aynı düzenli ifadeyi kullanır (tek kaynak; g bayrağı yok).
 * alanlar[].temel: 1 = formda hep görünen temel alan (C10 A-06/1); öteki alanlar "Diğer mağaza bilgileri" içinde. Yalnız arayüz işareti.
 * Eşleştirme form-worker/src/chatbot-kural.js botEslestir ile yapılır: tek sözcüklü anahtar önek eşleşir ("takip" ↔ "takipte"),
 * çok sözcüklü anahtar tam ifade arar. Ortak sözcükler (kargo, sipariş, ödeme) birden çok niyette tek sözcük anahtar değildir.
 * Cevaplarda süre/ücret gibi olgular yalnız {alan} yer tutucularından gelir. Test: form-worker/src/chatbot-paket.test.mjs.
 */
(function (g) {
  'use strict';

  function N(k, ad, ornekler, anahtarlar, cevap, butonlar) {
    return { k: k, ad: ad, ornekler: ornekler, anahtarlar: anahtarlar, cevap: cevap, butonlar: butonlar || [] };
  }
  var TR_INSAN = { etiket: 'Temsilciye bağlan', hedef: 'insan' };
  var TR_LEAD = { etiket: 'Bize ulaşın', hedef: 'lead' };
  var EN_INSAN = { etiket: 'Talk to an agent', hedef: 'insan' };
  var EN_LEAD = { etiket: 'Contact us', hedef: 'lead' };

  var TR = {
    karsilama: 'Merhaba, {magaza} müşteri hizmetlerine hoş geldiniz! Sipariş, kargo, iade ve ödeme sorularınızda yardımcı olabilirim. Aşağıdan bir konu seçebilir ya da sorunuzu yazabilirsiniz.',
    alanlar: [
      { a: 'magaza', etiket: 'Mağaza adı', yer: 'ör. Lina Butik', max: 60, tur: 'metin', temel: 1 },
      { a: 'takip_url', etiket: 'Sipariş takip sayfası', yer: 'https://…', max: 300, tur: 'url', temel: 1 },
      { a: 'kargo_firma', etiket: 'Kargo firması', yer: 'ör. Yurtiçi Kargo ve Aras Kargo', max: 80, tur: 'metin' },
      { a: 'kargo_gun', etiket: 'Kargo ve teslimat süresi', yer: 'ör. 1-3 iş günü içinde kargoya verilir', max: 120, tur: 'metin', temel: 1 },
      { a: 'kargo_ucret', etiket: 'Kargo ücreti', yer: 'ör. 49,90 TL', max: 60, tur: 'metin' },
      { a: 'ucretsiz_kargo', etiket: 'Ücretsiz kargo koşulu', yer: 'ör. 750 TL ve üzeri siparişlerde ücretsiz', max: 100, tur: 'metin' },
      { a: 'iade_gun', etiket: 'İade süresi', yer: 'ör. teslimattan itibaren 14 gün', max: 60, tur: 'metin' },
      { a: 'odeme', etiket: 'Ödeme yöntemleri', yer: 'ör. kredi kartı, banka kartı, havale/EFT, kapıda ödeme', max: 160, tur: 'metin' },
      { a: 'taksit', etiket: 'Taksit seçenekleri', yer: 'ör. anlaşmalı kartlara 9 taksite kadar', max: 120, tur: 'metin' },
      { a: 'iletisim', etiket: 'İletişim bilgileri', yer: 'ör. WhatsApp 0555 000 00 00, destek@magaza.com', max: 160, tur: 'metin', temel: 1 },
      { a: 'saat', etiket: 'Çalışma saatleri', yer: 'ör. hafta içi 09:00-18:00', max: 80, tur: 'metin' }
    ],
    niyetler: [
      N('takip', 'Sipariş takibi',
        ['Siparişim nerede?', 'Kargom nerede?', 'Siparişimi nasıl takip edebilirim?', 'Kargo takip numaram nedir?',
          'Siparişim ne durumda?', 'Siparişim hâlâ gelmedi', 'Kargom gelmedi', 'Siparişim kargoya verildi mi?',
          'Paketim nerede kaldı?', 'Sipariş durumumu nereden öğrenirim?'],
        ['takip', 'takibi', 'kargom nerde', 'siparisim nerde', 'paketim nerde', 'siparisim gelmedi', 'takip etmek', 'siparisimi takip'],
        'Siparişinizin durumunu sipariş takip sayfamızdan izleyebilirsiniz: {takip_url}. Gönderilerimizi {kargo_firma} ile yapıyoruz. Bir sorun görürseniz sipariş numaranızla bize yazın, hemen kontrol edelim.',
        [{ etiket: 'Siparişimi takip et', hedef: 'url:{takip_url}' }, TR_INSAN]),
      N('kargo_sure', 'Kargo ve teslimat süresi',
        ['Kargo ne zaman gelir?', 'Siparişim kaç günde gelir?', 'Teslimat süresi ne kadar?', 'Ne zaman kargoya verilir?',
          'Kaç günde kargoya veriyorsunuz?', 'Aynı gün kargo var mı?', 'Ürün ne zaman elime ulaşır?', 'Kargo kaç gün sürüyor?'],
        ['kac gunde', 'ne zaman gelir', 'teslimat suresi', 'kargo suresi', 'ne zaman kargoya', 'ayni gun kargo', 'teslim suresi', 'kac gun'],
        'Kargo ve teslimat süremiz: {kargo_gun}. Gönderilerimizi {kargo_firma} ile yapıyoruz. Siparişiniz kargoya verildikten sonra durumunu takip sayfamızdan izleyebilirsiniz.',
        [{ etiket: 'Sipariş takibi', hedef: 'n:takip' }]),
      N('kargo_ucret', 'Kargo ücreti',
        ['Kargo ücreti ne kadar?', 'Kargo ücretli mi?', 'Ücretsiz kargo var mı?', 'Kaç TL üzeri kargo bedava?',
          'Kargo parası ödeyecek miyim?', 'Kargo bedeli ne kadar?', 'Ücretsiz kargo limiti nedir?', 'Kargo fiyata dahil mi?'],
        ['ucretsiz kargo', 'kargo ucreti', 'kargo ucretli', 'bedava', 'kargo bedeli', 'kargo parasi', 'kargo dahil', 'kargo fiyati'],
        'Kargo ücretimiz: {kargo_ucret}. Ücretsiz kargo koşulumuz: {ucretsiz_kargo}. Siparişinizin güncel kargo tutarını sepet adımında da görebilirsiniz.'),
      N('kargo_firma', 'Kargo firması',
        ['Hangi kargo firmasıyla gönderiyorsunuz?', 'Kargo firmanız hangisi?', 'Hangi kargoyla çalışıyorsunuz?', 'Kargo şirketiniz hangisi?',
          'Yurtiçi Kargo ile mi gönderiyorsunuz?', 'Siparişimi hangi kargo getirecek?'],
        ['firma', 'kargo sirketi', 'hangi kargo', 'kargo sirketiniz', 'hangi kargoyla'],
        'Gönderilerimizi {kargo_firma} ile yapıyoruz. Siparişiniz kargoya verildikten sonra durumunu takip sayfamızdan izleyebilirsiniz.',
        [{ etiket: 'Sipariş takibi', hedef: 'n:takip' }]),
      N('iade', 'İade',
        ['İade nasıl yapılır?', 'Ürünü iade edeceğim', 'İade süresi kaç gün?', 'İade kargo ücretini kim ödüyor?',
          'Paramı ne zaman geri alırım?', 'İadem onaylandı mı?', 'Beğenmediğim ürünü geri gönderebilir miyim?',
          'Ücret iadesi ne zaman yapılır?', 'İade koşullarınız nedir?'],
        ['iade', 'param', 'geri gonder', 'parami geri', 'param ne zaman', 'cayma hakki', 'geri yolla'],
        'İade süremiz: {iade_gun}. İade talebiniz için sipariş numaranızla bize ulaşın: {iletisim}. Ürün bize ulaşıp kontrol edildikten sonra ücret iadesi, ödemeyi yaptığınız yönteme yapılır.',
        [{ etiket: 'Değişim', hedef: 'n:degisim' }, TR_INSAN]),
      N('degisim', 'Değişim',
        ['Ürünü değiştirebilir miyim?', 'Beden değişimi yapabilir miyim?', 'Değişim nasıl yapılır?', 'Farklı renkle değiştirebilir miyim?',
          'Değişim ücretli mi?', 'Küçük geldi, büyüğüyle değiştirir misiniz?', 'Değişim talebi nasıl oluşturulur?'],
        ['degisim', 'degistir', 'baska bedenle', 'baska renkle', 'buyuk beden ile', 'kucuk geldi', 'buyuk geldi'],
        'Değişim için sipariş numaranızı, değiştirmek istediğiniz ürünü ve yeni beden ya da renk tercihinizi bize iletin: {iletisim}. Talebinizi stok durumuna göre değerlendirip size dönüş yapacağız.',
        [{ etiket: 'İade koşulları', hedef: 'n:iade' }, TR_INSAN]),
      N('iptal', 'Sipariş iptali',
        ['Siparişimi iptal ettirmek için ne yapmalıyım?', 'Sipariş iptali nasıl yapılır?', 'Siparişimi iptal edebilir miyim?', 'Yanlış sipariş verdim, iptal edin',
          'Siparişten vazgeçtim', 'Kargoya verilen sipariş iptal edilir mi?', 'İptal ettiğim siparişin parası ne zaman yatar?'],
        ['iptal', 'vazgec', 'yanlis siparis', 'siparisi iptal'],
        'Siparişiniz henüz kargoya verilmediyse iptal için sipariş numaranızla hemen bize yazın: {iletisim}. Kargoya verilmiş siparişlerde ürünü teslim aldıktan sonra iade sürecini başlatabilirsiniz.',
        [{ etiket: 'İade koşulları', hedef: 'n:iade' }, TR_INSAN]),
      N('taksit', 'Taksit',
        ['Taksit yapıyor musunuz?', 'Kaç taksit var?', 'Taksitli alabilir miyim?', 'Kredi kartına taksit var mı?', 'Taksit seçenekleri neler?',
          'Vade farksız taksit var mı?', 'Hangi kartlara taksit yapılıyor?'],
        ['taksit', 'vade', 'taksitli odeme', 'pesin fiyatina'],
        'Taksit seçeneklerimiz: {taksit}. Kartınıza uygun taksit seçeneklerini ödeme adımında kart bilgilerinizi girdikten sonra görebilirsiniz.',
        [{ etiket: 'Ödeme yöntemleri', hedef: 'n:odeme' }]),
      N('kapida', 'Kapıda ödeme',
        ['Kapıda ödeme var mı?', 'Kapıda nakit ödeyebilir miyim?', 'Kapıda kartla ödeme yapılıyor mu?', 'Teslimatta ödeme seçeneği var mı?',
          'Kapıda ödeme ücreti ne kadar?', 'Ürünü teslim alırken ödesem olur mu?'],
        ['kapida', 'teslimatta odeme', 'nakit odeme', 'kapiya gelince', 'teslim alirken'],
        'Kullanabileceğiniz ödeme yöntemleri: {odeme}. Kapıda ödeme bu listede yer alıyorsa ödeme adımında seçebilirsiniz. Emin olamadığınız bir konu olursa bize yazın: {iletisim}.',
        [{ etiket: 'Ödeme yöntemleri', hedef: 'n:odeme' }]),
      N('odeme', 'Ödeme yöntemleri',
        ['Hangi ödeme yöntemleri var?', 'Nasıl ödeme yapabilirim?', 'Kredi kartı geçiyor mu?', 'Havale ile ödeme yapabilir miyim?',
          'EFT ile ödeyebilir miyim?', 'Ödeme seçenekleriniz neler?', 'Banka kartıyla ödeme olur mu?', 'Ödeme sırasında hata alıyorum'],
        ['odeme', 'kredi karti', 'banka karti', 'kart', 'havale ile', 'hangi hesaba', 'eft', 'odeyebilir'],
        'Kullanabileceğiniz ödeme yöntemleri: {odeme}. Ödeme sırasında hata alırsanız kart bilgilerinizi kontrol edip tekrar deneyin; sorun sürerse bize yazın: {iletisim}.',
        [{ etiket: 'Taksit seçenekleri', hedef: 'n:taksit' }, { etiket: 'Kapıda ödeme', hedef: 'n:kapida' }]),
      N('fatura', 'Fatura',
        ['Fatura kesiyor musunuz?', 'Faturamı nasıl alabilirim?', 'Kurumsal fatura alabilir miyim?', 'Faturam gelmedi',
          'Şirket adına fatura kesebilir misiniz?', 'E-fatura gönderiyor musunuz?', 'Fatura bilgilerimi nasıl değiştiririm?'],
        ['fatura', 'e arsiv', 'vergi numarasi', 'vergi dairesi', 'kurumsal fatura'],
        'Faturanızla ilgili talebiniz için sipariş numaranızı ve fatura bilgilerinizi (kurumsal fatura için şirket unvanı, vergi dairesi ve vergi numarası) bize iletin: {iletisim}. Ekibimiz kontrol edip size dönüş yapacak.'),
      N('stok', 'Stok durumu',
        ['Bu ürün stokta var mı?', 'Ürün tekrar gelecek mi?', 'Tükenen ürün ne zaman gelir?', 'Stoğa ne zaman girer?',
          'Bedenim kalmamış, gelir mi?', 'Ürün gelince haber verir misiniz?', 'Ürün stokta yok yazıyor'],
        ['stok', 'stog', 'tuken', 'tekrar gelecek', 'tekrar gelir', 'gelince haber', 'kalmamis'],
        'Tükenen ürünlerin tekrar gelip gelmeyeceği ürüne göre değişir. Ürün sayfasındaki stok bilgisine bakabilir ya da ürün adını ve beden/renk tercihinizi bize yazabilirsiniz: {iletisim}.',
        [TR_LEAD]),
      N('indirim', 'İndirim ve kampanyalar',
        ['İndirim kodu var mı?', 'Kupon kodum çalışmıyor', 'Güncel kampanyalarınız neler?', 'İndirim kodunu nereye yazacağım?',
          'İlk siparişe indirim var mı?', 'Kampanya ne zaman bitiyor?', 'Promosyon kodu nasıl kullanılır?', 'Öğrenci indirimi var mı?'],
        ['indirim', 'kupon', 'kampanya', 'promosyon', 'firsat'],
        'İndirim kodunuzu sepet ya da ödeme adımındaki kod alanına girerek kullanabilirsiniz. Kodunuz çalışmıyorsa geçerlilik tarihini ve kampanya koşullarını kontrol edin ya da kodu bize yazın, birlikte bakalım: {iletisim}.'),
      N('hasar', 'Hasarlı veya eksik ürün',
        ['Ürün hasarlı geldi', 'Paket ezik geldi', 'Siparişimde eksik ürün var', 'Yanlış ürün gönderilmiş', 'Ürün kırık çıktı',
          'Kutu açılmış geldi', 'Bir ürünüm eksik', 'Ürün bozuk geldi'],
        ['hasar', 'kirik', 'ezik', 'eksik', 'yanlis urun', 'bozuk', 'defolu', 'yirtik'],
        'Yaşadığınız sorun için çok üzgünüz. Lütfen sipariş numaranızı ve ürünün ve paketin fotoğraflarını bize iletin: {iletisim}. Ekibimiz en kısa sürede inceleyip size çözüm sunacak.',
        [TR_INSAN, TR_LEAD]),
      N('yurtdisi', 'Yurt dışı gönderim',
        ['Yurt dışına gönderim yapıyor musunuz?', 'Almanya\'ya kargo var mı?', 'Yurtdışı kargo ücreti ne kadar?', 'Başka ülkeye gönderiyor musunuz?',
          'KKTC\'ye gönderim var mı?', 'Avrupa\'ya kargo yapıyor musunuz?'],
        ['yurt disi', 'yurt disina', 'yurtdisi', 'ulkeye', 'uluslararasi', 'kktc', 'avrupa'],
        'Yurt dışı gönderim yapıp yapmadığımızı, ücretini ve süresini öğrenmek için gönderim yapılacak ülkeyi ve ürünleri bize yazın: {iletisim}. Size en kısa sürede bilgi verelim.',
        [TR_LEAD]),
      N('iletisim', 'İletişim ve çalışma saatleri',
        ['Size nasıl ulaşabilirim?', 'Telefon numaranız nedir?', 'Müşteri hizmetlerine nasıl bağlanırım?', 'Çalışma saatleriniz nedir?',
          'WhatsApp hattınız var mı?', 'E-posta adresiniz nedir?', 'Kaça kadar açıksınız?', 'Hafta sonu çalışıyor musunuz?', 'Canlı destek var mı?'],
        ['iletisim', 'telefon', 'ulasabilir', 'ulasir', 'whatsapp', 'musteri hizmetleri', 'calisma saatleri', 'mesai'],
        'Bize şu kanallardan ulaşabilirsiniz: {iletisim}. Çalışma saatlerimiz: {saat}. Mesajınızı bırakırsanız en kısa sürede dönüş yaparız.',
        [TR_INSAN, TR_LEAD]),
      N('uyelik', 'Üyelik ve şifre',
        ['Şifremi unuttum', 'Hesabıma giriş yapamıyorum', 'Nasıl üye olurum?', 'Üye olmadan sipariş verebilir miyim?', 'Şifremi nasıl değiştiririm?',
          'Hesabımı nasıl silerim?', 'Üyelik e-posta adresimi nasıl değiştiririm?', 'Giriş yaparken hata alıyorum'],
        ['sifre', 'uyelik', 'uye ol', 'uye olmak', 'hesabima giris', 'giris yap', 'parola', 'kayit ol'],
        'Şifrenizi giriş sayfasındaki “Şifremi unuttum” bağlantısıyla yenileyebilirsiniz. Hesabınıza yine de giriş yapamıyorsanız ya da hesap bilgilerinizi değiştirmek istiyorsanız kayıtlı e-posta adresinizle bize yazın: {iletisim}.',
        [TR_INSAN])
    ],
    menu: [
      { etiket: 'Sipariş takibi', hedef: 'n:takip' },
      { etiket: 'Kargo ve teslimat', hedef: 'n:kargo_sure' },
      { etiket: 'İade ve değişim', hedef: 'n:iade' },
      { etiket: 'Ödeme ve taksit', hedef: 'n:odeme' },
      { etiket: 'İndirimler', hedef: 'n:indirim' },
      { etiket: 'Hasarlı ürün', hedef: 'n:hasar' },
      { etiket: 'İletişim', hedef: 'n:iletisim' }
    ],
    sektorler: {
      giyim: { ad: 'Giyim', niyetler: [
        N('beden', 'Beden tablosu',
          ['Beden tablosu var mı?', 'Hangi bedeni almalıyım?', 'Kalıpları dar mı?', 'Ürün tam kalıp mı?', 'Boyum 170 kilom 65, hangi beden olur?',
            'M beden kaç cm?', 'Bir beden büyük mü almalıyım?', 'Ürünün ölçüleri nedir?'],
          ['beden', 'kalip', 'kalib', 'olcu', 'boyum', 'kilom', 'kac numara'],
          'Her ürünün beden tablosunu ve ölçülerini ürün sayfasında bulabilirsiniz. Boyunuzu, kilonuzu ve genelde giydiğiniz bedeni yazarsanız ekibimiz size uygun bedeni seçmenizde yardımcı olur.',
          [TR_INSAN, { etiket: 'Beden değişimi', hedef: 'n:degisim' }]),
        N('kumas', 'Kumaş ve bakım',
          ['Kumaşı nedir?', 'Ürün pamuklu mu?', 'Yıkayınca çeker mi?', 'Kaç derecede yıkanmalı?', 'Ütü yapılır mı?', 'Kumaş terletir mi?',
            'Kuru temizleme mi gerekiyor?', 'Tüylenme yapar mı?'],
          ['kumas', 'pamuk', 'yika', 'ceker', 'utu', 'kuru temizleme', 'polyester', 'tuylen'],
          'Ürünün kumaş içeriğini ve bakım talimatlarını ürün sayfasında ve ürün etiketinde bulabilirsiniz. Uzun ömürlü kullanım için etiketteki yıkama ve ütü önerilerine uymanızı tavsiye ederiz. Belirli bir ürünle ilgili sorunuzu ürün adıyla bize yazabilirsiniz.')
      ] },
      kozmetik: { ad: 'Kozmetik', niyetler: [
        N('orijinal', 'Orijinallik',
          ['Ürünler orijinal mi?', 'Ürünleriniz orijinal mi?', 'Sahte ürün mü?', 'Orijinal olduğunu nasıl anlarım?', 'Ürünleri nereden temin ediyorsunuz?',
            'Distribütör ürünü mü?', 'Bandrollü mü?'],
          ['orijinal', 'orjinal', 'sahte', 'replika', 'bandrol', 'distributor', 'taklit', 'nereden temin'],
          'Ürünlerimizin tedarik kaynağı ve orijinalliğiyle ilgili sorularınızı yanıtlamaktan memnuniyet duyarız. Merak ettiğiniz ürünün adını yazın, ekibimiz tedarik bilgisiyle size dönüş yapsın: {iletisim}.',
          [TR_INSAN]),
        N('kozmetik_skt', 'Son kullanma tarihi',
          ['Son kullanma tarihi ne zaman?', 'SKT ne kadar?', 'Ürünlerin tarihi yakın mı?', 'Miadı ne zaman doluyor?',
            'Açtıktan sonra kaç ay kullanılır?', 'Tarihi geçmiş ürün gönderir misiniz?'],
          ['son kullanma', 'skt', 'miad', 'tarihi yakin', 'tarihi gecmis', 'actiktan sonra'],
          'Ürünlerin son kullanma tarihi ürüne ve üretim partisine göre değişir. Merak ettiğiniz ürünün adını yazarsanız güncel stoktaki tarihi kontrol edip size bildirelim: {iletisim}.',
          [TR_INSAN]),
        N('cilt', 'Cilt tipine göre öneri',
          ['Cilt tipime uygun ürün önerir misiniz?', 'Yağlı cilt için hangisini önerirsiniz?', 'Kuru cildim var, ne kullanmalıyım?',
            'Hassas cilde uygun mu?', 'Akneye iyi gelir mi?', 'Hangi serumu kullanmalıyım?', 'Karma cilt için krem önerisi'],
          ['cilt', 'cild', 'akne', 'sivilce', 'hassas', 'serum', 'yagli', 'nemlendirici'],
          'Cildinize en uygun ürünü seçmeniz için ekibimiz size kişisel öneride bulunmaktan memnuniyet duyar. Cilt tipinizi ve hassasiyetlerinizi yazarak bir temsilciye bağlanabilirsiniz. Ciddi cilt sorunlarında bir dermatoloğa danışmanızı öneririz.',
          [TR_INSAN, TR_LEAD])
      ] },
      elektronik: { ad: 'Elektronik', niyetler: [
        N('garanti', 'Garanti',
          ['Ürünün garantisi var mı?', 'Garanti süresi ne kadar?', 'Garanti belgesi veriyor musunuz?', 'İthalatçı garantili mi?',
            'Türkiye garantili mi?', 'Garanti kapsamı nedir?'],
          ['garanti', 'ithalatci', 'resmi distributor'],
          'Ürünün garanti süresini ve garantiyi veren firmayı ürün sayfasında ya da garanti belgesinde görebilirsiniz. Garanti belgenize ya da faturanıza ulaşamıyorsanız sipariş numaranızla bize yazın: {iletisim}.',
          [{ etiket: 'Teknik servis', hedef: 'n:servis' }]),
        N('servis', 'Teknik servis ve arıza',
          ['Ürün bozuldu, ne yapmalıyım?', 'Teknik servis nerede?', 'Arıza var, servise nasıl gönderirim?', 'Cihaz çalışmıyor',
            'Tamir ediyor musunuz?', 'Şarj olmuyor', 'Ekran kırıldı, tamir olur mu?'],
          ['servis', 'ariza', 'bozuldu', 'tamir', 'calismiyor', 'acilmiyor', 'sarj olmuyor', 'onarim'],
          'Arızalı ürünlerde garanti belgesindeki yetkili servise başvurabilir ya da sipariş numaranız ve arızanın kısa açıklamasıyla bize yazabilirsiniz: {iletisim}. Ekibimiz servis sürecinde size yol gösterecek.',
          [TR_INSAN, { etiket: 'Garanti', hedef: 'n:garanti' }])
      ] },
      gida: { ad: 'Gıda', niyetler: [
        N('gida_skt', 'Son tüketim tarihi',
          ['Son tüketim tarihi ne zaman?', 'Ürünler taze mi?', 'STT ne kadar?', 'Raf ömrü ne kadar?', 'Ürün ne kadar dayanır?',
            'Tarihi yakın ürün gönderiyor musunuz?', 'Ürün kaç gün dayanıyor?', 'Açıldıktan sonra kaç gün dayanır?'],
          ['son tuketim', 'stt', 'raf omru', 'taze', 'dayanir', 'uretim tarihi'],
          'Ürünlerin son tüketim tarihi ürüne ve üretim partisine göre değişir; tarih ürün ambalajında yer alır. Merak ettiğiniz ürünün adını yazarsanız güncel stoktaki tarihi kontrol edip size bildirelim: {iletisim}.'),
        N('saklama', 'Saklama ve soğuk zincir',
          ['Ürün nasıl saklanmalı?', 'Buzdolabında mı saklanır?', 'Soğuk zincirle mi gönderiyorsunuz?', 'Kargoda bozulur mu?',
            'Yazın sıcakta gönderim güvenli mi?', 'Açıldıktan sonra nasıl saklanmalı?', 'Dondurucuya konur mu?'],
          ['sakla', 'soguk zincir', 'buzdolab', 'dondurucu', 'buzluk', 'sicakta', 'bozulur'],
          'Saklama koşulları ürünün ambalajında belirtilir; ürünü açtıktan sonra bu talimatlara uymanızı öneririz. Gönderim ve paketleme koşullarıyla ilgili sorunuzu ürün adıyla bize yazabilirsiniz: {iletisim}.')
      ] }
    }
  };

  var EN = {
    karsilama: 'Hi, welcome to {magaza} customer support! I can help with orders, shipping, returns and payments. Pick a topic below or type your question.',
    alanlar: [
      { a: 'magaza', etiket: 'Store name', yer: 'e.g. Lina Boutique', max: 60, tur: 'metin', temel: 1 },
      { a: 'takip_url', etiket: 'Order tracking page', yer: 'https://…', max: 300, tur: 'url', temel: 1 },
      { a: 'kargo_firma', etiket: 'Shipping carrier', yer: 'e.g. DHL and UPS', max: 80, tur: 'metin' },
      { a: 'kargo_gun', etiket: 'Shipping and delivery time', yer: 'e.g. dispatched within 1-3 business days', max: 120, tur: 'metin', temel: 1 },
      { a: 'kargo_ucret', etiket: 'Shipping cost', yer: 'e.g. $4.90', max: 60, tur: 'metin' },
      { a: 'ucretsiz_kargo', etiket: 'Free shipping threshold', yer: 'e.g. free on orders over $50', max: 100, tur: 'metin' },
      { a: 'iade_gun', etiket: 'Return window', yer: 'e.g. 14 days from delivery', max: 60, tur: 'metin' },
      { a: 'odeme', etiket: 'Payment methods', yer: 'e.g. credit card, debit card, bank transfer, cash on delivery', max: 160, tur: 'metin' },
      { a: 'taksit', etiket: 'Instalment options', yer: 'e.g. up to 9 instalments with partner cards', max: 120, tur: 'metin' },
      { a: 'iletisim', etiket: 'Contact details', yer: 'e.g. WhatsApp +90 555 000 00 00, support@store.com', max: 160, tur: 'metin', temel: 1 },
      { a: 'saat', etiket: 'Opening hours', yer: 'e.g. Mon-Fri 09:00-18:00', max: 80, tur: 'metin' }
    ],
    niyetler: [
      N('takip', 'Order tracking',
        ['Where is my order?', 'How can I track my order?', 'What is my tracking number?', 'My order hasn\'t arrived yet', 'Has my order shipped?',
          'Where is my package?', 'What\'s the status of my order?', 'I haven\'t received my order', 'Order status'],
        ['track', 'where is my order', 'where is my package', 'where is my parcel', 'order status', 'not received', 'hasn t arrived', 'shipped yet'],
        'You can follow your order on our tracking page: {takip_url}. We ship with {kargo_firma}. If something looks wrong, send us your order number and we\'ll check right away.',
        [{ etiket: 'Track my order', hedef: 'url:{takip_url}' }, EN_INSAN]),
      N('kargo_sure', 'Delivery time',
        ['How long does delivery take?', 'When will my order arrive?', 'How many days does shipping take?', 'When do you ship orders?',
          'Do you offer same-day dispatch?', 'How fast is delivery?', 'What is the delivery time?'],
        ['delivery time', 'shipping time', 'delivery take', 'shipping take', 'how many days', 'when will my order', 'dispatch', 'how fast'],
        'Our shipping and delivery time: {kargo_gun}. We ship with {kargo_firma}. Once your order has shipped, you can follow it on our tracking page.',
        [{ etiket: 'Track my order', hedef: 'n:takip' }]),
      N('kargo_ucret', 'Shipping cost',
        ['How much is shipping?', 'Is shipping free?', 'Do you offer free shipping?', 'What is the minimum for free shipping?',
          'How much does delivery cost?', 'Is there a shipping fee?', 'Is delivery included in the price?', 'What is the delivery fee?'],
        ['free shipping', 'shipping cost', 'shipping fee', 'delivery cost', 'delivery fee', 'shipping charge', 'much is shipping', 'postage'],
        'Our shipping cost: {kargo_ucret}. Free shipping: {ucretsiz_kargo}. You can also see the exact shipping amount in your cart.'),
      N('kargo_firma', 'Shipping carrier',
        ['Which courier do you use?', 'Which shipping company do you use?', 'What carrier do you ship with?', 'Do you ship with UPS?',
          'Who will deliver my order?', 'Which cargo company do you work with?'],
        ['courier', 'carrier', 'shipping company', 'cargo company', 'delivery company', 'ups', 'dhl'],
        'We ship with {kargo_firma}. Once your order has shipped, you can follow it on our tracking page.',
        [{ etiket: 'Track my order', hedef: 'n:takip' }]),
      N('iade', 'Returns and refunds',
        ['How do I return an item?', 'How do I return my order?', 'What is your return policy?', 'How long do I have to return something?',
          'When will I get my refund?', 'Can I get my money back?', 'Who pays for return shipping?', 'Has my refund been processed?', 'I haven\'t received my refund'],
        ['return', 'refund', 'money back', 'send back', 'send it back'],
        'Our return window: {iade_gun}. To start a return, contact us with your order number: {iletisim}. Once we receive and check the item, the refund goes back to your original payment method.',
        [{ etiket: 'Exchanges', hedef: 'n:degisim' }, EN_INSAN]),
      N('degisim', 'Exchanges',
        ['Can I exchange an item?', 'Can I exchange for a different size?', 'How do exchanges work?', 'Can I swap it for another colour?',
          'What is your exchange policy?', 'The size is wrong, can I change it?'],
        ['exchange', 'swap', 'different size', 'different color', 'different colour', 'change the size', 'another size'],
        'For an exchange, send us your order number, the item you want to change and your new size or colour: {iletisim}. We\'ll check stock and get back to you.',
        [{ etiket: 'Return policy', hedef: 'n:iade' }, EN_INSAN]),
      N('iptal', 'Order cancellation',
        ['Cancel my order', 'How do I cancel an order?', 'Can I cancel my order?', 'I placed an order by mistake', 'Please cancel my order',
          'Can I still cancel after it has shipped?'],
        ['cancel', 'by mistake', 'wrong order', 'changed my mind'],
        'If your order hasn\'t shipped yet, contact us right away with your order number to cancel it: {iletisim}. If it has already shipped, you can start a return once you receive it.',
        [{ etiket: 'Return policy', hedef: 'n:iade' }, EN_INSAN]),
      N('taksit', 'Instalments',
        ['Do you offer instalments?', 'Can I pay in installments?', 'How many instalments are available?', 'Is there a payment plan?',
          'Can I split the payment?', 'Do you have interest-free instalments?'],
        ['installment', 'instalment', 'payment plan', 'split the payment', 'split payment', 'interest free', 'monthly payments'],
        'Our instalment options: {taksit}. You can see the options available for your card at checkout after entering your card details.',
        [{ etiket: 'Payment methods', hedef: 'n:odeme' }]),
      N('kapida', 'Cash on delivery',
        ['Do you offer cash on delivery?', 'Can I pay on delivery?', 'Can I pay when the order arrives?', 'Can I pay at the door?',
          'Can I pay the courier by card?', 'Is there a cash on delivery fee?'],
        ['cash on delivery', 'pay on delivery', 'on delivery', 'cod', 'at the door', 'pay when', 'pay the courier'],
        'Accepted payment methods: {odeme}. If cash on delivery is on this list, you can choose it at checkout. If anything is unclear, contact us: {iletisim}.',
        [{ etiket: 'Payment methods', hedef: 'n:odeme' }]),
      N('odeme', 'Payment methods',
        ['What payment methods do you accept?', 'How can I pay?', 'Do you accept credit cards?', 'Can I pay by bank transfer?',
          'Do you take PayPal?', 'My payment failed', 'Can I pay with a debit card?'],
        ['payment', 'pay', 'credit card', 'debit card', 'bank transfer', 'paypal', 'card', 'checkout error'],
        'Accepted payment methods: {odeme}. If your payment fails, check your card details and try again; if the problem continues, contact us: {iletisim}.',
        [{ etiket: 'Instalments', hedef: 'n:taksit' }, { etiket: 'Cash on delivery', hedef: 'n:kapida' }]),
      N('fatura', 'Invoice',
        ['Can I get an invoice?', 'Where is my invoice?', 'Do you issue company invoices?', 'Can you send me a VAT invoice?', 'I didn\'t receive my invoice',
          'Can I change the billing details?', 'Do you issue receipts?'],
        ['invoice', 'receipt', 'vat', 'billing', 'tax number'],
        'For anything about your invoice, send us your order number and billing details (for a company invoice: company name, tax office and tax number): {iletisim}. Our team will check and get back to you.'),
      N('stok', 'Stock and restocks',
        ['Is this item in stock?', 'When will it be back in stock?', 'Will you restock this?', 'The item is sold out', 'Can you notify me when it\'s available?',
          'Is this size available?', 'Out of stock, will it come back?'],
        ['stock', 'restock', 'sold out', 'back in', 'notify me', 'come back'],
        'Whether a sold-out item comes back depends on the product. Check the stock info on the product page, or send us the product name and your size or colour: {iletisim}.',
        [EN_LEAD]),
      N('indirim', 'Discounts and promotions',
        ['Do you have a discount code?', 'My coupon code isn\'t working', 'Are there any current promotions?', 'Where do I enter my promo code?',
          'Is there a first-order discount?', 'When does the sale end?', 'Do you offer student discounts?'],
        ['discount', 'coupon', 'promo', 'voucher', 'sale', 'deal'],
        'You can use your discount code in the code field in your cart or at checkout. If it doesn\'t work, check its expiry and terms, or send us the code and we\'ll take a look: {iletisim}.'),
      N('hasar', 'Damaged or missing items',
        ['My item arrived damaged', 'The package was crushed', 'An item is missing from my order', 'I received the wrong item', 'The product is broken',
          'The box was opened', 'Something is missing', 'The product is defective'],
        ['damage', 'broken', 'missing', 'wrong item', 'defective', 'crushed', 'faulty', 'torn'],
        'We\'re very sorry about that. Please send us your order number and photos of the item and the package: {iletisim}. Our team will review it and get back to you with a solution as soon as possible.',
        [EN_INSAN, EN_LEAD]),
      N('yurtdisi', 'International shipping',
        ['Do you ship internationally?', 'Do you deliver to Germany?', 'How much is international shipping?', 'Do you ship abroad?',
          'Can you send to another country?', 'Do you ship to the UK?'],
        ['international', 'abroad', 'overseas', 'another country', 'worldwide', 'outside turkey', 'other countries'],
        'To find out whether we ship to your country, and the cost and delivery time, send us the destination country and the items: {iletisim}. We\'ll get back to you shortly.',
        [EN_LEAD]),
      N('iletisim', 'Contact and opening hours',
        ['How can I contact you?', 'What is your phone number?', 'How do I reach customer service?', 'What are your opening hours?',
          'Do you have WhatsApp?', 'What is your email address?', 'Are you open on weekends?', 'Can I talk to someone?'],
        ['contact', 'phone', 'customer service', 'reach you', 'opening hours', 'working hours', 'open on', 'live chat'],
        'You can reach us here: {iletisim}. Our opening hours: {saat}. Leave a message and we\'ll get back to you as soon as possible.',
        [EN_INSAN, EN_LEAD]),
      N('uyelik', 'Account and password',
        ['I forgot my password', 'I can\'t log in to my account', 'How do I create an account?', 'Can I order without an account?',
          'How do I reset my password?', 'How do I delete my account?', 'How do I change my account email?', 'I get an error when logging in'],
        ['password', 'log in', 'login', 'logging in', 'account', 'sign up', 'register', 'sign in'],
        'You can reset your password with the "Forgot password" link on the sign-in page. If you still can\'t sign in, or want to change your account details, contact us from your registered email address: {iletisim}.',
        [EN_INSAN])
    ],
    menu: [
      { etiket: 'Track my order', hedef: 'n:takip' },
      { etiket: 'Shipping & delivery', hedef: 'n:kargo_sure' },
      { etiket: 'Returns & exchanges', hedef: 'n:iade' },
      { etiket: 'Payment options', hedef: 'n:odeme' },
      { etiket: 'Discounts', hedef: 'n:indirim' },
      { etiket: 'Damaged item', hedef: 'n:hasar' },
      { etiket: 'Contact & hours', hedef: 'n:iletisim' }
    ],
    sektorler: {
      giyim: { ad: 'Clothing', niyetler: [
        N('beden', 'Size guide',
          ['Do you have a size chart?', 'What size should I get?', 'Does it run small?', 'Is it true to size?', 'I\'m 170 cm and 65 kg, which size?',
            'What are the measurements?', 'Should I size up?'],
          ['sizing', 'size chart', 'size guide', 'which size', 'what size', 'fit', 'runs small', 'true to size'],
          'You can find the size chart and measurements for each item on its product page. Tell us your height, weight and usual size, and our team will help you pick the right one.',
          [EN_INSAN, { etiket: 'Size exchange', hedef: 'n:degisim' }]),
        N('kumas', 'Fabric and care',
          ['What is the fabric?', 'Is it 100% cotton?', 'Does it shrink after washing?', 'How should I wash it?', 'Can I iron it?',
            'Is it machine washable?', 'Does it need dry cleaning?'],
          ['fabric', 'cotton', 'material', 'shrink', 'wash', 'iron', 'dry clean', 'polyester'],
          'You can find the fabric content and care instructions on the product page and the garment label. Follow the washing and ironing advice on the label to keep it looking good. For a specific item, send us the product name.')
      ] },
      kozmetik: { ad: 'Cosmetics', niyetler: [
        N('orijinal', 'Authenticity',
          ['Are your products original?', 'Are these authentic?', 'Is this product genuine?', 'Are they fake?', 'Where do you source your products?',
            'How do I know it\'s authentic?'],
          ['original', 'authentic', 'genuine', 'fake', 'counterfeit', 'source'],
          'We\'re happy to answer any question about where our products come from and their authenticity. Send us the product name and our team will get back to you with sourcing details: {iletisim}.',
          [EN_INSAN]),
        N('kozmetik_skt', 'Expiry date',
          ['What is the expiry date?', 'When does it expire?', 'How long is the shelf life?', 'Are the products close to expiry?',
            'How long can I use it after opening?', 'Do you send expired products?'],
          ['expiry', 'expiration', 'shelf life', 'after opening', 'use by'],
          'Expiry dates depend on the product and its batch. Send us the product name and we\'ll check the date on our current stock: {iletisim}.',
          [EN_INSAN]),
        N('cilt', 'Skin type advice',
          ['Which product is right for my skin type?', 'What do you recommend for oily skin?', 'I have dry skin, what should I use?',
            'Is it suitable for sensitive skin?', 'Is it good for acne?', 'Which serum should I use?', 'Can you recommend a moisturiser?'],
          ['skin', 'acne', 'oily', 'sensitive', 'serum', 'moisturi', 'pimple'],
          'Our team is happy to give you a personal recommendation for your skin. Tell us your skin type and any sensitivities and connect with an agent. For serious skin concerns, we recommend seeing a dermatologist.',
          [EN_INSAN, EN_LEAD])
      ] },
      elektronik: { ad: 'Electronics', niyetler: [
        N('garanti', 'Warranty',
          ['Does it come with a warranty?', 'How long is the warranty?', 'Is there a manufacturer warranty?', 'Do you provide a warranty certificate?',
            'What does the warranty cover?', 'Is it an official import?'],
          ['warranty', 'guarantee', 'official import', 'manufacturer warranty'],
          'You can find the warranty period and the company providing it on the product page or the warranty certificate. If you can\'t find your warranty certificate or invoice, contact us with your order number: {iletisim}.',
          [{ etiket: 'Repairs', hedef: 'n:servis' }]),
        N('servis', 'Repairs and technical service',
          ['My device stopped working', 'Where is the service centre?', 'How do I send it for repair?', 'It won\'t turn on', 'It doesn\'t charge',
            'Can you fix it?', 'The screen is broken, can it be repaired?'],
          ['repair', 'service centre', 'won t', 'not working', 'stopped working', 'turn on', 'fix', 'charging'],
          'For a faulty product, you can contact the authorised service listed on the warranty certificate, or send us your order number and a short description of the problem: {iletisim}. Our team will guide you through the service process.',
          [EN_INSAN, { etiket: 'Warranty', hedef: 'n:garanti' }])
      ] },
      gida: { ad: 'Food', niyetler: [
        N('gida_skt', 'Best-before date',
          ['What is the best-before date?', 'How fresh are the products?', 'How long does it keep?', 'What is the shelf life of this food?',
            'Do you send products close to their date?', 'When was it produced?'],
          ['best before', 'fresh', 'keep for', 'production date', 'produced', 'use by date'],
          'Best-before dates depend on the product and its batch; the date is printed on the packaging. Send us the product name and we\'ll check the date on our current stock: {iletisim}.'),
        N('saklama', 'Storage and cold chain',
          ['How should I store it?', 'Does it need to be refrigerated?', 'Do you ship with cold chain?', 'Will it spoil during shipping?',
            'Is it safe to ship in summer heat?', 'Can I freeze it?', 'How long does it last after opening?'],
          ['how to store', 'storage', 'fridge', 'refrigerate', 'cold chain', 'freeze', 'frozen', 'spoil'],
          'Storage instructions are printed on the packaging; please follow them once the product is opened. For questions about shipping and packaging conditions, send us the product name: {iletisim}.')
      ] }
    }
  };

  var P = { tr: TR, en: EN };
  var BOS = { tr: '[buraya yaz]', en: '[write here]' };
  var SEKTOR_SIRA = ['giyim', 'kozmetik', 'elektronik', 'gida'];
  var URL_RE = /^https:\/\/[^\s]+$/;
  var YER_RE = /\{([a-z_]+)\}/g;

  function dilSec(dil) { return dil === 'en' ? 'en' : 'tr'; }
  function sahip(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  function degerler(D, deger) {
    var d = {}, kaynak = deger && typeof deger === 'object' ? deger : {};
    D.alanlar.forEach(function (al) {
      var v = sahip(kaynak, al.a) && kaynak[al.a] != null ? String(kaynak[al.a]) : '';
      v = v.replace(/[\r\n]+/g, ' ').trim();
      d[al.a] = { ham: v, metin: v.length > al.max ? v.slice(0, al.max).trim() : v, tur: al.tur };
    });
    return d;
  }
  function yerlestir(s, d, bos) {
    return String(s).replace(YER_RE, function (m, a) {
      if (!sahip(d, a)) return m;
      return d[a].metin || bos;
    });
  }
  function urlGecerli(v) { return !!v && v.length <= 300 && URL_RE.test(v); }
  function butonKopya(b, d, bos) {
    var hedef = String(b.hedef);
    if (hedef.indexOf('url:') === 0) {
      var eksik = false;
      hedef = hedef.replace(YER_RE, function (m, a) {
        if (!sahip(d, a) || !urlGecerli(d[a].ham)) { eksik = true; return m; }
        return d[a].ham;
      });
      if (eksik || !urlGecerli(hedef.slice(4))) return null;
    }
    return { etiket: yerlestir(b.etiket, d, bos), hedef: hedef };
  }
  function niyetKopya(n, d, bos) {
    var bt = [];
    (n.butonlar || []).forEach(function (b) { var c = butonKopya(b, d, bos); if (c) bt.push(c); });
    return {
      k: n.k, ad: n.ad, ornekler: n.ornekler.slice(), anahtarlar: n.anahtarlar.slice(),
      cevap: yerlestir(n.cevap, d, bos), butonlar: bt, aktif: true
    };
  }

  function doldur(dil, deger, sektorler) {
    dil = dilSec(dil);
    var D = P[dil], bos = BOS[dil], d = degerler(D, deger);
    var niyetler = D.niyetler.map(function (n) { return niyetKopya(n, d, bos); });
    var secili = Array.isArray(sektorler) ? sektorler : [];
    var gor = {};
    niyetler.forEach(function (n) { gor[n.k] = 1; });
    SEKTOR_SIRA.forEach(function (s) {
      if (secili.indexOf(s) < 0 || !sahip(D.sektorler, s)) return;
      D.sektorler[s].niyetler.forEach(function (n) {
        if (gor[n.k]) return;
        gor[n.k] = 1;
        niyetler.push(niyetKopya(n, d, bos));
      });
    });
    var menu = [];
    D.menu.forEach(function (b) { var c = butonKopya(b, d, bos); if (c) menu.push(c); });
    return { karsilama: yerlestir(D.karsilama, d, bos), niyetler: niyetler, menu: menu };
  }

  /* Hızlı entegrasyon: mağaza altyapısına göre kurulum adımları.
     Kaynak: resmi yardım sayfaları (Aralık 2026, workflow doğrulaması). kod: 'satir' = paneldeki tek satır, 'gtm' = GTM Özel HTML kodu. */
  var PLATFORMLAR = {
    tr: [
      { ad: 'Shopify', kod: 'satir', adimlar: [
        'Shopify yöneticinde Online Mağaza › Temalar sayfasına git. Önce yayındaki temanın ⋯ menüsünden Duplicate ile yedek al.',
        'Yayındaki temanın ⋯ düğmesine tıkla ve Kodu düzenle\'yi seç.',
        'Soldaki listede layout klasöründen theme.liquid dosyasını aç. Ctrl+F (Mac\'te ⌘F) ile </body> etiketini bul.',
        'Kopyaladığın kodu </body> etiketinin hemen üstüne yapıştır.',
        'Kaydet\'e tıkla. Bot, bu temayı kullanan tüm mağaza sayfalarında görünür.'],
        not: 'Uygulama yerleştirmeleri (App embeds) yolunu değil, Kodu düzenle yolunu kullan. Ödeme (checkout) ve şifre sayfasında bot görünmez. Tema güncellemesi ya da tema değişikliğinden sonra kodu yeniden ekle.' },
      { ad: 'WordPress / WooCommerce', kod: 'satir', adimlar: [
        'Önerilen yol: "WordPress eklentisini indir" düğmesiyle zip\'i indir. Eklentiler › Eklenti ekle › Eklenti yükle\'de zip\'i (açmadan) seç, Şimdi kur ve Eklentiyi etkinleştir\'e tıkla. Bu kadar; 2–4. adımları atla.',
        'Bizim eklentimizi kurmak istemiyorsan 1. adım yerine bunu yap: Eklentiler › Eklenti ekle\'de "WPCode" ara, Şimdi kur ve Etkinleştir\'e tıkla.',
        'Sol menüde Kod Parçacıkları › Üst bilgi ve Alt bilgi sayfasını aç.',
        'Kopyaladığın kodu en alttaki Alt Bilgi alanına yapıştır ve Değişiklikleri Kaydet\'e tıkla. Önbellek eklentisi varsa önbelleği temizle.'],
        not: 'WooCommerce mağazaları da aynı adımları izler; bot sepet ve ödeme dahil tüm sayfalarda görünür. WordPress.com\'da eklenti kurmak ücretli plan ister. Eski sürümlerde menü adı "Yeni ekle" olabilir.' },
      { ad: 'ikas', kod: 'satir', adimlar: [
        'ikas panelinde Satış Kanalları › (kullandığın satış kanalı) › Eklentiler yolunu aç.',
        'Yüklü Uygulamalar (Installed Apps) bölümüne in, Scriptler\'e (Scripts) ve ardından Script Ekle\'ye (Add Script) tıkla.',
        'Başlık alanına bir ad yaz (ör. Sohbet botu). Kopyaladığın kodu Script İçeriği (Script content) kutusuna yapıştır. Öncelikli Script kutusunu işaretleme.',
        'Kaydet\'e bas ve scriptin yanındaki onay kutusunun açık olduğunu kontrol et. Bot birkaç dakika içinde tüm sayfalarda görünür.'],
        not: 'Paneldeki alt menü adları İngilizce görünebilir; parantez içindeki karşılıklara bak.' },
      { ad: 'Ticimax', kod: 'satir', adimlar: [
        'Ticimax yönetim paneline (siteadin.com/admin) gir ve Modüller › Script Yönetimi\'ni aç. Bulamazsan panel aramasına "Script" yaz.',
        'Listeden Tüm Sayfalar satırını seç ve sağdaki Düzenle\'ye tıkla. "Tüm Sayfalar - Header Alanı" satırını değil, düz "Tüm Sayfalar" satırını seç.',
        'Kod alanında başka kodlar varsa en alta in ve kopyaladığın kodu yeni satıra ekle. Mevcut kodları silme.',
        'Kaydet. Siteni gizli sekmede açıp sohbet balonunu kontrol et.'],
        not: 'Ticimax, Modüller menüsünü kategorilere ayırdı; Script Yönetimi bir alt grubun içinde olabilir.' },
      { ad: 'IdeaSoft', kod: 'satir', adimlar: [
        'IdeaSoft panelinde Ayarlar › Genel Ayarlar › Özel Script Kodları bölümünü aç.',
        'Kopyaladığın kodu Site İzleme & Remarketing Kodu alanına olduğu gibi yapıştır. Bu alan tüm sayfalarda çalışır.',
        'Sayfanın üst bölümündeki Kaydet\'e bas.',
        'Mağazanı yeni sekmede aç; ana sayfada ve bir ürün sayfasında sohbet balonunu kontrol et.'],
        not: 'Anasayfa Takip Kodu yalnız ana sayfada, Ürün Takip Kodu yalnız ürün sayfalarında çalışır; bu alanları kullanma. Eski panellerde aynı alan Ayarlar › Genel Ayarlar › SEO Ayarları altındadır.' },
      { ad: 'T-Soft', kod: 'satir', adimlar: [
        'T-Soft panelinde Ayarlar › İzleme Kodları sayfasını aç ve sağ üstteki turuncu artı (+) düğmesine tıkla.',
        'Ad alanına bir isim yaz. Tip alanında "HTML </body> öncesi"ni seç (varsayılan "</head> öncesi"dir, değiştir).',
        'Kopyaladığın kodu Kod alanına yapıştır.',
        'Aktif ayarını aç (varsayılan kapalı gelir) ve Kaydet\'e tıkla. Mağazanı yeni sekmede açıp balonu kontrol et.'],
        not: 'Çerez izni alanını boş bırakırsan bot her zaman yüklenir; Pazarlama/Analitik seçersen ziyaretçi izin verene kadar görünmez. Mobil uygulamada da çıkması için Webview\'i aç.' },
      { ad: 'Wix', kod: 'satir', adimlar: [
        'Kontrol panelinde Ayarlar\'a git, Geliştirme ve entegrasyonlar bölümünde Özel Kod\'a tıkla.',
        'Sağ üstteki + Özel Kod Ekleyin\'e tıkla. Kopyaladığın kodu kutuya yapıştır ve bir ad ver (ör. Sohbet botu).',
        'Sayfalara kod ekle altında Tüm sayfalar\'ı ve "yalnızca bir kez yükle"yi seç.',
        'Gövde - bitiş bölümünü seç ve Uygula\'ya tıkla. Balonu yayındaki sitede kontrol et (düzenleyicide çalışmaz).'],
        not: 'Özel Kod için sitenin yayında olması ve bağlı bir alan adı (Premium paket) gerekir; ücretsiz wixsite.com adresinde çalışmaz.' },
      { ad: 'Google Tag Manager', kod: 'gtm', adimlar: [
        'Çalışma alanında Etiketler › Yeni\'ye tıkla. Etiket Yapılandırması\'nda Özel HTML\'yi seç.',
        '"Kodu kopyala" düğmesiyle kopyaladığın GTM kodunu HTML alanına yapıştır. Alanın altındaki ek seçenek kutularını boş bırak.',
        'Tetikleyici bölümünde All Pages (Tüm Sayfalar) tetikleyicisini seç ve Kaydet\'e tıkla.',
        'Önizle ile siteni açıp balonu kontrol et. Sonra Gönder › Yayınlama ve Sürüm Oluşturma › Yayınla.'],
        not: 'GTM, Özel HTML içindeki <script> etiketinden data-bot özniteliğini siler; bu yüzden standart tek satır kod değil, GTM\'e özel bu kod kullanılır.' }
    ],
    en: [
      { ad: 'Shopify', kod: 'satir', adimlar: [
        'In Shopify admin, go to Online Store › Themes. First back up the live theme: open its ⋯ menu and click Duplicate.',
        'Click the ⋯ button next to the live theme and select Edit code.',
        'In the file list, open layout › theme.liquid. Press Ctrl+F (⌘F on Mac) to find the </body> tag.',
        'Paste the copied code directly above </body>.',
        'Click Save. The bot appears on every storefront page that uses this theme.'],
        not: 'Use Edit code, not App embeds. The bot won\'t show on checkout or the password page. Add the code again after a theme update or theme switch.' },
      { ad: 'WordPress / WooCommerce', kod: 'satir', adimlar: [
        'Recommended: download the zip with the "Download WordPress plugin" button. In Plugins › Add Plugin › Upload Plugin, choose the zip (don\'t unzip it), then Install Now and Activate Plugin. That\'s it; skip steps 2–4.',
        'If you\'d rather not use our plugin, do this instead of step 1: in Plugins › Add Plugin, search for "WPCode", then Install Now and Activate.',
        'In the sidebar, open Code Snippets › Header & Footer.',
        'Paste the copied code into the bottom Footer field and click Save Changes. Clear the cache if you use a caching plugin.'],
        not: 'WooCommerce stores follow the same steps; the bot shows on every page, including cart and checkout. On WordPress.com, plugins need a paid plan. Older versions call the menu "Add New".' },
      { ad: 'ikas', kod: 'satir', adimlar: [
        'In the ikas dashboard, go to Sales Channel › (your sales channel) › Extensions.',
        'Scroll to Installed Apps, click Scripts, then Add Script.',
        'Enter a Title (e.g. Chat bot). Paste the copied code into Script content. Leave Prioritized Script unticked.',
        'Click Save and make sure the checkbox next to the script is on. The bot appears on every page within a few minutes.'],
        not: '' },
      { ad: 'Ticimax', kod: 'satir', adimlar: [
        'Log in to the Ticimax admin (yoursite.com/admin) and open Modüller (Modules) › Script Yönetimi (Script Management). If you can\'t find it, search the panel for "Script".',
        'Select Tüm Sayfalar (All Pages) and click Düzenle (Edit) on the right. Use plain "Tüm Sayfalar", not "Tüm Sayfalar - Header Alanı".',
        'If the field already has code, go to the end and add the copied code on a new line. Don\'t delete existing code.',
        'Save, then open your store in a private window and check the chat bubble.'],
        not: 'Ticimax grouped the Modules menu into categories, so Script Management may sit inside a subgroup.' },
      { ad: 'IdeaSoft', kod: 'satir', adimlar: [
        'In the IdeaSoft admin, open Ayarlar (Settings) › Genel Ayarlar (General Settings) › Özel Script Kodları (Custom Script Codes).',
        'Paste the copied code as is into Site İzleme & Remarketing Kodu (Site Tracking & Remarketing Code). This field runs on every page.',
        'Click Kaydet (Save) at the top of the page.',
        'Open your store in a new tab and check the bubble on the home page and a product page.'],
        not: 'Anasayfa Takip Kodu runs only on the home page and Ürün Takip Kodu only on product pages, so don\'t use them. Older panels show the same field under Settings › General Settings › SEO Ayarları.' },
      { ad: 'T-Soft', kod: 'satir', adimlar: [
        'In the T-Soft admin, open Ayarlar (Settings) › İzleme Kodları (Tracking Codes) and click the orange plus (+) button at the top right.',
        'Enter a name in Ad (Name). In Tip (Type), choose "HTML </body> öncesi" (before </body>); the default is "before </head>", so change it.',
        'Paste the copied code into Kod (Code).',
        'Turn on Aktif (Active), which is off by default, and click Kaydet (Save). Open your store and check the bubble.'],
        not: 'Leave Çerez izni (Cookie consent) empty so the bot always loads; with Marketing/Analytics selected it stays hidden until the visitor consents. Turn on Webview to show it in the T-Soft mobile app too.' },
      { ad: 'Wix', kod: 'satir', adimlar: [
        'In your dashboard, go to Settings and click Custom Code under Development & integrations.',
        'Click + Add Custom Code at the top right. Paste the copied code and give it a name (e.g. Chat bot).',
        'Under Add Code to Pages, select All pages and load the code only once.',
        'Under Place Code in, choose Body - end and click Apply. Check the bubble on the published site (it doesn\'t run in the editor).'],
        not: 'Custom Code needs a published site with a connected domain (Premium plan); it doesn\'t run on a free wixsite.com address.' },
      { ad: 'Google Tag Manager', kod: 'gtm', adimlar: [
        'In your workspace, click Tags › New. Under Tag Configuration, choose Custom HTML.',
        'Paste the GTM code from the "Copy code" button into the HTML field. Leave the extra option boxes under the field unchecked.',
        'Under Triggering, choose All Pages and click Save.',
        'Use Preview to check the bubble on your site, then Submit › Publish and Create Version › Publish.'],
        not: 'GTM strips the data-bot attribute from <script> tags in Custom HTML, so this GTM-specific code is used instead of the standard one-line code.' }
    ]
  };
  function platformlar(dil) {
    var l = PLATFORMLAR[dil === 'en' ? 'en' : 'tr'];
    return l.map(function (p) { return { ad: p.ad, kod: p.kod, adimlar: p.adimlar.slice(), not: p.not }; });
  }

  /* Paket niyetlerini mevcut listeye katar (liste yerinde değişir). Aynı k varsa:
     cevabı hâlâ "[buraya yaz]" / "[write here]" içeriyorsa (doldurulmamış şablon) yerinde paketinkiyle değişir, yoksa atlanır.
     sinir: en çok niyet sayısı; dolunca kalanlar atlanır. */
  /* şablon/paket yer tutucusu: [buraya yaz], [telefon / e-posta / adres yaz], [write here], [write phone / email …] */
  var YER_TUTUCU_RE = /\[[^\]]*\b(yaz|write)(?=[\s,.\]])[^\]]*\]/i;
  /* Paketi mevcut listeye ekler (liste yerinde değişir). Aynı k varsa: cevabı hâlâ yer tutuculuysa paketinki geçer,
     sahibi düzenlemişse dokunulmaz. Eşleştirici eşit puanda öndekini seçtiği için sıra: sahibin doldurduğu niyetler,
     sonra paket (kendi sırasıyla; ör. kargo_sure iade'den önce), en sonda hâlâ yer tutuculu kalan şablon niyetleri. */
  function birlestir(liste, yeni, sinir) {
    var yer = {}, sil = {}, eklenen = [], degisen = [], sona = [], atlanan = 0, sayi = liste.length;
    liste.forEach(function (n, i) { if (n && n.k) yer[n.k] = i; });
    (yeni || []).forEach(function (n) {
      if (sahip(yer, n.k)) {
        var eski = liste[yer[n.k]];
        if (!sil[yer[n.k]] && YER_TUTUCU_RE.test(String(eski.cevap || ''))) { sil[yer[n.k]] = 1; degisen.push(n); sona.push(n); }
        else atlanan++;
        return;
      }
      if (sayi >= sinir) { atlanan++; return; }
      yer[n.k] = -1; sayi++; eklenen.push(n); sona.push(n);
    });
    var dolu = [], bos = [];
    liste.forEach(function (n, i) {
      if (!sil[i]) (YER_TUTUCU_RE.test(String((n && n.cevap) || '')) ? bos : dolu).push(n);
    });
    liste.length = 0;
    dolu.concat(sona, bos).forEach(function (n) { liste.push(n); });
    return { eklenen: eklenen, degisen: degisen, atlanan: atlanan };
  }


  g.SMC_CB_PAKET = {
    eticaret: P,
    doldur: doldur,
    birlestir: birlestir,
    platformlar: platformlar,
    YER_TUTUCU_RE: YER_TUTUCU_RE,
    alanlar: function (dil) {
      return P[dilSec(dil)].alanlar.map(function (al) {
        return { a: al.a, etiket: al.etiket, yer: al.yer, max: al.max, tur: al.tur, temel: !!al.temel };
      });
    },
    sektorler: function (dil) {
      var S = P[dilSec(dil)].sektorler;
      return SEKTOR_SIRA.map(function (s) { return { k: s, ad: S[s].ad }; });
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
