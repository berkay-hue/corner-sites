# smc-sahne

AI Video özel sahne kabuğu (F11). Yalnız statik dosya; `sandbox="allow-scripts"` iframe içinde açılır.

Yayın (elle):

    npx wrangler pages deploy apps/smc-sahne/public --project-name smc-sahne --branch main

Kabuk değişirse yeni dosya adı ver (`k3.html`), eskisini bir sürüm boyunca tut; dosyalar `immutable` önbelleklenir.
Yayındaki kabuk `k2.html` (F11d: yaratıcı sahne verisi `gorsel`/`satirlar`); `k1.html` eski istemciler için bir sürüm daha durur
(F11d yayınından sonraki sürümde silinebilir). Sıra: önce bu Pages projesi (k2), sonra site.

`k3.html` (F12-2, henüz yayında değil, istemci k2 ister): k2'nin tam üst kümesi. Ek yardımcılar `y.ikon` (Tabler MIT +
yerel ikonlar; `cizgi`/`dolu` (kapalı yolu olmayan ya da 2'den çok kapalı parçalı ikonda `ton`a düşer)/`ton`/`rozet`, `ilerleme`, Türkçe ad/eşanlam çözümü, bilinmeyen adda tohumlu leke),
`y.sekil`, `y.egri`, `y.gradyan` (yalnız palet anahtarları), `y.golge`, `y.hacim`, `y.doku`; `daire`/`kutu`/`cizgi`'ye
`titre`. `titre` verilmezse çıktı k2 ile aynıdır. Yayın sırası yine: önce bu Pages projesi (k3), sonra site.

`kp1.html` (F19-4, Viral Pro "Yönetmen", henüz yayında değil; yalnız yönetim hesabının `aivideo-pro.js` istemcisi ister):
k5'in kopyası + `y.pro` (elle çizilmiş vektör kütüphane: 16 karakter × 8 ifade, balon, ≤16 hücreli kafes, kapak, telefon
sohbeti, sayaç/skor, 6 geçiş; F19-11 beta: `burc`/`burcIzgara` 12 elle çizilmiş burç işareti, `ilkGor` iç içe 10 motif, `mum`; tohumdan belirlenimci, dondurulmuş, sahne kodu değiştiremez) + `y.veri.pro` (sahneler arası
durum, düz JSON süzgeci, ≤`VERI_MAX` 16384). Sahne kodu tavanı 12288 bayt, toplam 36864; istemci 24 sahne, 3 etkin iframe.
k5 dosyası değişmez (test: kp1 eksi eklemeler = k5). API metni `form-worker/src/aivideo-pro-kutuphane-doc.js` (test kabukla eşler).
Yayın sırası (F19-11): 1) bu Pages projesi (kp1, `?v=2`), 2) site (`aivideo-pro.js?v=p2`, `aivideo-vp-kapi.js?v=p3`,
arayüz/sürücü/css p3), 3) en son worker (`wrangler deploy`). Worker'ın sahne istemi (avps2) ve yönetmen istemi (avp2)
`y.pro.burc`/`burcIzgara`/`ilkGor`/`mum` çağırtır; bunlar yalnız `kp1?v=2`'de var — worker siteden önce çıkarsa eski
`kp1?v=1` açan yönetim işi yedek sahneye düşer. Pages, site birleştirilmeden (blog-deploy) ÖNCE yayınlanmalı.
Yayından önce `kp1?v=2` ve yeni p2/p3 adreslerini çağırmayın (immutable önbellek).
vpux43 (`kp1?v=3`, yalnız ekleme): anlatı primitifleri `y.pro.saat` (analog | dijital | hap; `onceki` + `akis` ile ibre döner),
`y.pro.zamanCizgisi` (2–8 durak, `etkin` = son varılan durak), `y.pro.ortam` (`y.pro.ortamlar`: masa, ofis, ev, kafe, sahne, sehir; tam kare,
paletten düşük kontrastlı mekân, `isik` 0..1 pencere ışığı; döner `ust`/`bos`/`yer`/`ekranlar`: `ust` güvenli alanın üst bandı
(zaman çizgisi + saat hapı) ve `bos` (yazı) düz zemin, pencere ve eşya onların altında). Saat `"1:00 PM"` gibi 12 saatlik biçimi okur;
saat olmayan hap kadransız etikettir; durak etiketleri tek boyda, sığmazsa yalnız etkin + ilk + son yazılır. v=2 işleri aynı dosyada aynen oynar.
Yayın sırası: 1) bu Pages projesi (kp1.html), 2) site (`aivideo-pro.js?v=p15` KAYNAK `kp1?v=3`, `aivideo-vp-kapi.js?v=p89`), 3) en son
worker (`wrangler deploy`; sahne istemi avps5 ve eleştirmen avpe6 yeni primitifleri çağırtır — eski kp1'de TypeError → yedek sahne).
Yayından önce `kp1?v=3` ve yeni p15/p89 adreslerini çağırmayın.
vpux45 (`kp1?v=4`, yalnız ekleme): `y.pro.zamanCizgisi` `o.saat` (+ `onceki`, `akis`, `saatBoy`, `saatEtiket`) verilirse saat hapını kendi
yuvasına (yatayda çizginin altında, dikeyde üstünde) çizer; dönüşte `alt` (etiketler dahil alt sınır) ve `saat` ({x, y, w, h}) var. `o.saat`
yoksa v3 çizimi piksel piksel aynı. Ölçüme üç sayaç eklendi (`kontrastDusuk`: kontrast düzeltmesinden sonra da küçük yazıda 4,5:1, büyük yazıda
3:1 altında kalan metin bloğu, saydamlık dahil; `ustCakisma`: saat ile zaman çizgisi kutuları kesişiyor; `ctaKucuk`: kapanışta CTA metni uyarı
notundan büyük değil). Yayın sırası: 1) bu Pages projesi, 2) site (`aivideo-pro.js?v=p20` KAYNAK `kp1?v=4`, `aivideo-vp-kapi.js?v=p94`),
3) en son worker. Yayından önce `kp1?v=4` ve yeni p20/p94 adreslerini çağırmayın.
video3 F2 (`kp1?v=5`, yalnız ekleme; "kp1 eksi ekler = k5" ve eski sahnelerin görüntüsü aynı): kök işlevler `y.karakter` (gövdeli; 10 duruş,
8 ifade, duruş geçişi, tutulan eşya), `y.balon`, `y.kareler`, `y.etki` (karede en çok 2), `y.kamera`; veri işlevleri `y.buyukSayi`, `y.yuzluk`,
`y.halka("kimlik", …)` (sayı argümanlı eski `y.halka` aynı), `y.yaris`, `y.olcek`, `y.seri`, `y.kaynak`. Kabuk üç alanı okur: `veri.pro.kart`
(12 görsel dil kodu; yoksa sade görünüm), `veri.pro.dil` (`tr`/`en`) ve `veri.pro.veriler` (en çok 24 kayıt: `id, kaynak, olgu, deger, birim,
etiket, donem` + isteğe bağlı `kaynakAd, yil`). Sahne kodu değer yazmaz, kimlik verir; yüzde olmayan, 0–100 dışı, birimi ya da dönemi karışık veri
yanlış grafik yerine büyük sayıya düşer. Veri çizilen karede `y.kaynak` çağrılmadıysa kaynak satırını kabuk yazar. `y.veri.pro` boyut/derinlik
sınırları aynı. Karakter görünüşü `proje.tohum` + addan gelir. Yayın sırası: 1) bu Pages projesi, 2) site (`KAYNAK` `kp1?v=5`), 3) en son worker
(belgeyi yalnız yeni sürümü bildiren istemci alır). Yayından önce `kp1?v=5` adresini çağırmayın; yayından sonra bulunan kabuk hatası `v=6` ile düzeltilir.
v5 yerleşim: v5 çizimleri çakışma çözücüsünde sabit gruptur (metin yüzünden kaydırılmaz); balon yerini kare sonunda sahne metinlerini ve
kişi gövdesini görerek seçer (`y.balon`un döndürdüğü kutu ön tahmindir), sığmazsa kısa süre eski yerinde söner; açık zeminde ince çizgi alır.
Veri işlevine uymayan kayıt tek büyük sayıya düşer. Testte sahte tuvale `c.globalAlpha = 1` verin, yoksa ilk balon çizilmez.
Geri alma: yalnız worker geri alınır, site v5'te kalır.
Ölçüm (`--sure`, bu Mac, Chrome 159): Pro ağır sahne 1080x1920 piksel okumalı medyan 9,1–18,5 ms, p90 16,4–30,3 ms (hedef ≤33 ms);
F19-11 beta sahnesi (burç ızgarası + ilkGor + burç + mum, 1080x1920) piksel okumalı medyan 8,9–15,6 ms, p90 14,7–19,5 ms.
k5 ağır sahnesi kp1'de k5'in 0,99–1,05 katı. Plan 3 cihazda ölçüm ister; diğer cihazlar açık.

İkon verisi `araclar/` altında üretilir (elle düzeltme yapma):

- `araclar/ikon-adlari.json`: hangi Tabler/yerel ikon, kategori, eşanlamlar.
- `node apps/smc-sahne/araclar/ikon-uret.mjs <@tabler/icons paket klasörü>`: `k3.html` içindeki `IKON-VERI` bloğunu ve
  `form-worker/src/aivideo-ikon-adlari.js` dosyasını yazar. `--kontrol` ile yalnız güncel mi diye bakar (çıkış 1 = eski).
  Paketi boş bir klasöre `npm pack @tabler/icons --ignore-scripts` + `tar` ile açın; paket betiği çalıştırılmaz.

Testler:

- `node --test apps/smc-sahne/test/kabuk.test.mjs` — Node `vm` içinde kabuk mantığı, statik denetim, `_headers`, `test/kotu/*` reddi
  (dizin argümanı `node --test` ile çalışmaz; dosya yolu verin).
- `node apps/smc-sahne/test/guvenlik.mjs [--ayrinti] [--yalniz k2|k3|k5|kp1] [--sure] [--kotu <ad>.js]` — tek headless Chrome; ebeveyn `http://localhost:P1` (gerçek
  `aivideo-sahne-host.js`), kabuk `http://127.0.0.1:P2` (`_headers` başlıklarıyla, ayrı site → ayrı süreç). `test/kotu/*.js`
  üç kabuk çeşidine verilir:
  - `k2.html` (yayındaki): hepsi statik denetimde `yasak`.
  - `denetimsiz.html` (statik satır çıkarılmış): gölge adlar + küreselden kaldırma tek başına yeter; hiçbir istek, STUN, depolama,
    üst erişim, açılır pencere yok; döngü/bellek sahnesinde ebeveyn akıcı (sayaç ≥ 40), çerçeve kaldırılır (`zaman`).
  - `ciplak.html` (yalnız CSP + sandbox): ebeveyn kökenine tek istek kendi kendine gezinmedir (`/sizinti/gezinme*`, sandbox
    engellemez) ve ebeveyn sahneyi `gezinme` ile yedeğe düşürür. Bilinen ve kabul edilen artıklar (yalnız bu çeşitte, bulgu
    olarak yazılır): kabuğun kendi kökenine `<link rel=prefetch>`/FontFace isteği ve WebRTC STUN paketi (Chrome 159'da CSP
    `webrtc 'block'` etkisiz). Yayındaki kabukta bunlar statik denetim + gölge + `KAPAT` ile kapalıdır.
  - Ek: aynı sahne iki yüklemede aynı bitmap; `contentWindow.document` erişimi hata verir; üçüncü sandbox çerçevenin sahte
    mesajları yok sayılır; Manrope `font-src 'self'` ile opak kökenden yüklenir.
  - Aynı üç çeşit k3, k5 ve kp1 için de koşar (`k3.html`, `k3-denetimsiz.html`, `k3-ciplak.html`, …). kp1'de ek: `y.pro`
    gerçek bağlamda (hazır, iki yüklemede aynı bitmap, istek yok) ve k5 kayıt/oynatma kancaları.
  - İlk bölüm 1080x1920 kare süresi: ağır (k2 uyumlu) sahnede k3 medyanı k2'nin en çok 1,3 katı; ikon ve doku ağır k3
    sahnelerinin medyanı yazılır (hedef < 16 ms, aşarsa bulgu). kp1: k5 ağır sahnesi en çok 1,3 kat; Pro ağır sahne
    medyanı bulgu olarak yazılır (hedef ≤33 ms). Zamanlama oynarsa `--sure` ile tek başına yeniden koşun.
  Çıkış kodu 0 = tüm beklentiler tuttu. Profil klasörü bitince `trash` ile Çöp'e taşınır.
