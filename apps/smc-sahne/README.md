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

İkon verisi `araclar/` altında üretilir (elle düzeltme yapma):

- `araclar/ikon-adlari.json`: hangi Tabler/yerel ikon, kategori, eşanlamlar.
- `node apps/smc-sahne/araclar/ikon-uret.mjs <@tabler/icons paket klasörü>`: `k3.html` içindeki `IKON-VERI` bloğunu ve
  `form-worker/src/aivideo-ikon-adlari.js` dosyasını yazar. `--kontrol` ile yalnız güncel mi diye bakar (çıkış 1 = eski).
  Paketi boş bir klasöre `npm pack @tabler/icons --ignore-scripts` + `tar` ile açın; paket betiği çalıştırılmaz.

Testler:

- `node --test apps/smc-sahne/test/kabuk.test.mjs` — Node `vm` içinde kabuk mantığı, statik denetim, `_headers`, `test/kotu/*` reddi
  (dizin argümanı `node --test` ile çalışmaz; dosya yolu verin).
- `node apps/smc-sahne/test/guvenlik.mjs [--ayrinti] [--yalniz k2|k3] [--sure] [--kotu <ad>.js]` — tek headless Chrome; ebeveyn `http://localhost:P1` (gerçek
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
  - Aynı üç çeşit k3 için de koşar (`k3.html`, `k3-denetimsiz.html`, `k3-ciplak.html`).
  - İlk bölüm 1080x1920 kare süresi: ağır (k2 uyumlu) sahnede k3 medyanı k2'nin en çok 1,3 katı; ikon ve doku ağır k3
    sahnelerinin medyanı yazılır (hedef < 16 ms, aşarsa bulgu). Zamanlama oynarsa `--sure` ile tek başına yeniden koşun.
  Çıkış kodu 0 = tüm beklentiler tuttu. Profil klasörü bitince `trash` ile Çöp'e taşınır.
