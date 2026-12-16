# smc-sahne

AI Video özel sahne kabuğu (F11). Yalnız statik dosya; `sandbox="allow-scripts"` iframe içinde açılır.

Yayın (elle):

    npx wrangler pages deploy apps/smc-sahne/public --project-name smc-sahne --branch main

Kabuk değişirse yeni dosya adı ver (`k3.html`), eskisini bir sürüm boyunca tut; dosyalar `immutable` önbelleklenir.
Yayındaki kabuk `k2.html` (F11d: yaratıcı sahne verisi `gorsel`/`satirlar`); `k1.html` eski istemciler için bir sürüm daha durur
(F11d yayınından sonraki sürümde silinebilir). Sıra: önce bu Pages projesi (k2), sonra site.

Testler:

- `node --test apps/smc-sahne/test/kabuk.test.mjs` — Node `vm` içinde kabuk mantığı, statik denetim, `_headers`, `test/kotu/*` reddi
  (dizin argümanı `node --test` ile çalışmaz; dosya yolu verin).
- `node apps/smc-sahne/test/guvenlik.mjs [--ayrinti]` — tek headless Chrome; ebeveyn `http://localhost:P1` (gerçek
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
  Çıkış kodu 0 = tüm beklentiler tuttu. Profil klasörü bitince `trash` ile Çöp'e taşınır.
