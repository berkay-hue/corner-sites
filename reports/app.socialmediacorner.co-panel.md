# SMC Stüdyo paneli: 10/10 puan kaydı

Bu dosya app.socialmediacorner.co panelinin kit/panel YARGIC 1.3.0 ile aldığı puanları faz faz kaydeder. Ölçüm kaynağı: `kit/panel/kontrol/` araçları ve 3 bağımsız yargıç. Uzlaştırma kuralı: her ölçütte üç yargıcın medyanı alınır.

## Faz 0: taban (07.12.2026)

Kit henüz uygulanmadı. Dal `smc-panel-faz0`, taban commit 5101329f.

### Puan

| Alan | Ortalama |
|---|---|
| **Genel** | **4,5** (67/15) |
| UX (#1–5) | 4,2 |
| **Görsel/tasarım (#6–10)** | **4,2** |
| Teknik (#11–15) | 5,0 |

Yargıç toplamları: 4,20 / 4,60 / 4,47. Her ölçütte en az iki yargıç aynı puanı verdi.

| # | Ölçüt | Y1 | Y2 | Y3 | Medyan | Ana eksik |
|---|---|---|---|---|---|---|
| 1 | Bilgi mimarisi, menü adları | 3 | 5 | 3 | 3 | Ad tablosu (`.ck-yan`) yok; video ve görsel sayfalarında menü adını taşıyan h1 yok; alt çubuk adları farklı |
| 2 | Ekran verimliliği | 3 | 5 | 3 | 3 | `[data-ck-birincil]` yok; plan ve hak bilgisi 3 yerde; 390'da çerez bandı birincil düğmeyi örtüyor |
| 3 | Üst bar, sol menü uyumu | 7 | 5 | 7 | 7 | Bar 48 px tutuyor; menü 224 px (kit 256); ray kipi kanıtsız; bar sağında 5 öğe |
| 4 | Boş, yükleniyor, hata | 3 | 5 | 3 | 3 | Durum matrisi (ağ kesik, 422, 500) yok; ham-hata 15; html-enjeksiyon 5 |
| 5 | Görev kolaylığı | 5 | 5 | 5 | 5 | Kuyruk görevi 4 ekran (sınır 3); Geri al toast'u yok; kısayol yok |
| 6 | Görsel hiyerarşi | 3 | 5 | 3 | 3 | h1-tek 23 bulgu; aynı ekranda birden çok dolgulu birincil |
| 7 | Tipografi | 7 | 3 | 7 | 7 | 11 px etiketler `--ck-fs-*` dışında; girdi ≥16 px karşılanıyor |
| 8 | Renk ve tema | 5 | 5 | 5 | 5 | Çizilen metin kontrastı en düşük 1,53:1; odak halkası 1:1; 3'lü tema seçici yok |
| 9 | Tutarlılık | 3 | 3 | 3 | 3 | Ad sözlüğü yok; sabit renk 78, sabit z 46, !important 20 |
| 10 | Güncel, premium his | 1 | 3 | 3 | 3 | 12 maddenin 2'si kanıtlı |
| 11 | Mobil 390 | 5 | 5 | 5 | 5 | E1 tavanı; 44 px altı 9 hedef; çerez bandı ve alt çubuk odağı örtüyor |
| 12 | Kontrast, odak, klavye | 3 | 5 | 5 | 5 | 630 durakta halka yok; örtülü odak 216; daralt düğmesi Enter ile açılmıyor |
| 13 | Taşma | 7 | 7 | 7 | 7 | Belge taşması 0; kuyrukta 320'de 4 metin taşması |
| 14 | Bakım | 3 | 3 | 3 | 3 | `:root` 3 dosyada; lint 1992 hata |
| 15 | Performans | 5 | 5 | 5 | 5 | LCP 3960 ms, INP 864 ms; LCP öğesi çerez bandı |

En düşük ölçüt 3. Bu puanda 7 ölçüt var. Hedef en düşük ölçütün en az 9 olması.

### Engelleyiciler

- **E1 var.** `[data-ck-birincil]` hiçbir sayfada yok. Bu yüzden #11 en çok 5 alır.
- **E2 yok.** Üç ana görev yalnız klavyeyle bitiyor.
- **§0 bozuk.** #11–15 en çok 7 alır. Bozan bulgular:

  | Bulgu | Sayı |
  |---|---|
  | dinamik-betik | 5 |
  | el.style | 14 |
  | dış kaynak / adres / istek | 177 / 49 / 3 |
  | yerel diyalog | 2 (`studyo-kabuk.js:693`, `chatbot.js:155`) |
  | ham-hata | 15 |
  | dil-uyusmaz | 22 |
  | tr-ascii | 4 |
  | tema seçici | yok |
  | çizilen metin kontrastı | ihlal var |

### K7 görev denemesi

| Görev | Fare tık | Ekran | Klavye |
|---|---|---|---|
| LinkedIn gönderisi | 3 | 2 | 37 Tab, bitti |
| Video taslağı | 3 | 2 | Taslak için 32 Tab, kopyalamak için yaklaşık 89 Tab |
| Yayın kuyruğu | 5 (kuyruğa) / 7 (planlandı) | 4 | 64 Tab, bitti |

`/` ve ⌘K kısayolları yok. Enter video sayfasında üretimi başlatıyor, LinkedIn sayfasında başlatmıyor.

### Ölçümler

| Ölçüm | Değer |
|---|---|
| lint `--uygulama` | TR 1845 hata ve 52 uyarı (70 dosya); EN 126 hata |
| kontrast.mjs (marka-smc) | 0/300 ihlal |
| Belge taşması (320, 390, 860, 1280, 1920) | 0 |
| Metin taşması | 4, kuyrukta 320'de |
| Video sayfası, `--performans --tekrar 5` | LCP medyan 3960 ms; INP medyan 864 ms, en kötü 1944 ms; CLS 0 |
| Kullanılmayan CSS | studyo-kurgu %83,5; studyo.css %75,3 |

### Sıradaki

Faz 1'den Faz 9'a kadar sırayla ilerlenir; her fazın sonuçları bu dosyaya eklenir. Plan: `panel-devir/PANEL-FAZLAR.md`.

## Faz 1: kit ve token temeli (07.12.2026)

Dal `smc-panel-faz1`. Değişen: 46 sayfaya kit başlığı (`?v=f1`), token kodmodu, `alias-smc.css`, `kit-izinli.json`, `ck.onayla` ve `ck.hataMetni`, `:root` → `html[lang]`.

### Puan

| Alan | Ortalama | Faz 0 |
|---|---|---|
| **Genel** | **5,3** (79/15) | 4,5 |
| UX (#1–5) | 4,6 | 4,2 |
| **Görsel/tasarım (#6–10)** | **5,4** | 4,2 |
| Teknik (#11–15) | 5,8 | 5,0 |

Yargıç toplamları: 5,4 / 4,9 / 5,1.

| # | Ölçüt | Y1 | Y2 | Y3 | Medyan | Ana eksik |
|---|---|---|---|---|---|---|
| 1 | Bilgi mimarisi, menü adları | 3 | 3 | 3 | 3 | Ad tablosu (`--ad-tablosu`) kanıtı yok; "Teklif al" iki kez; "Hak: belli değil" |
| 2 | Ekran verimliliği | 3 | 5 | 3 | 3 | `[data-ck-birincil]` yok; 390'da çerez bandı birincil düğmeyi örtüyor |
| 3 | Üst bar, sol menü uyumu | 7 | 5 | 7 | 7 | `.ck-ust` yok; daralt düğmesi Enter ile çalışmıyor; alt çubuk öğesi 55 px |
| 4 | Boş, yükleniyor, hata | 5 | 5 | 5 | 5 | 7 durumlu matris ve 422 testi yok; "Plan bilgisi alınıyor…" ekranda kalıyor |
| 5 | Görev kolaylığı | 5 | 5 | 5 | 5 | Kuyruk görevi 4 ekran; Geri al toast'u yok; kısayol yok |
| 6 | Görsel hiyerarşi | 5 | 5 | 5 | 5 | Birincil işaret yok; aynı ekranda birden çok dolgulu düğme |
| 7 | Tipografi | 7 | 5 | 7 | 7 | 11 px etiketler; kit dışı yazı ailesi; 80ch üstü satırlar |
| 8 | Renk ve tema | 5 | 5 | 5 | 5 | Çizilen metin kontrastı 2,35 / 2,97 / 1,53; tema seçici yok |
| 9 | Tutarlılık | 7 | 5 | 7 | 7 | Ad sözlüğü yok; token dışı geçişler |
| 10 | Güncel, premium his | 5 | 3 | 3 | 3 | Birincil işaret, tema seçici, Geri al ve kısayol yok |
| 11 | Mobil 390 | 5 | 5 | 5 | 5 | E1 tavanı; küçük dokunma hedefleri; örtülü odak |
| 12 | Kontrast, odak, klavye | 5 | 5 | 5 | 5 | Örtülü odak; kuyrukta halka 3:1 altı; metin kontrastı |
| 13 | Taşma | 7 | 7 | 7 | 7 | Kuyrukta 320'de metin taşması; yapışkan alt çubuk içeriği kesiyor |
| 14 | Bakım | 7 | 7 | 5 | 7 | Lint 7 hata; Turnstile CSP istisnası yok; tema seçici yok |
| 15 | Performans | 5 | 3 | 5 | 5 | LCP 2 s üstü (çerez bandı); video INP 100 ms üstü |

En düşük ölçüt 3 (#1, #2, #10). Faz 0'a göre #4, #6, #9, #14 iki basamak yükseldi.

### Engelleyiciler

- **E1 var.** `[data-ck-birincil]` yok (Faz 3–4'te gelir).
- **E2 yok.** K7 ölçüldü; üç görev klavyeyle bitiyor, odak örtülmüyor.
- **§0 bozuk.** Kalan bulgular: Turnstile dinamik betik ve dış istek (`smc-app.js:674`, `smc-hesap.js:358`, `studyo-kabuk.js:138`), TR ve EN'de tema seçici yok, `gen/quota` CSP ihlali (`studyo-kabuk.js:115`).

### K7 görev denemesi

| Görev | Fare | Klavye | Faz 0 fare |
|---|---|---|---|
| LinkedIn gönderisi | 3 tık, 715 ms | bitti, 2175 ms | 3 tık, 671 ms |
| Video taslağı | 3 tık, sonuç 1242 ms (kopya dahil 1692 ms) | bitti, 6371 ms | 3 tık, 1213 ms |
| Yayın kuyruğu | 5 / 7 tık, 1626 / 2653 ms | bitti, 4033 / 5085 ms | 5 / 7 tık, 1644 / 2668 ms |

### Ölçümler

| Ölçüm | Değer |
|---|---|
| lint `--uygulama` | TR 1845 → 7 hata (6 Turnstile, 1 tema seçici); EN 126 → 1 (tema seçici) |
| kontrast.mjs (marka-smc) | 0/300 ihlal |
| kontrast-tercih, font-ozellik, lint-test | 0 |
| alias-fark | 0 (koyu adları Faz 2'de kite uyar; ölçüm koyu kopya ile) |
| sayfa-denetim HATA | video 654 → 305, kuyruk 675 → 303, hesap 629 → 175 |
| Belge taşması | 0; JS hatası 0 |
| INP medyan | video 104 ms, yayın 40 ms, hesap 24 ms |
| LCP medyan | video 4844, yayın 4284, hesap 3728 ms (Faz 9) |
| Kullanılmayan JS | studyo-kabuk.js %53,8 |
| form-worker testleri | 934/935 (cms.test.mjs:936 zamana bağlı, Faz 0'da da oynak) |

### Onay listesi

- Turnstile için `dinamik-betik` kuralı KAPALI kalıyor; CSP istisnası mı, kural istisnası mı: Berkay seçer.
- `kvkk.html` ve `en/privacy.html` içinde `smc-tema` anahtar adı yazıyor; Faz 2'de `ck_tema` olunca metin değişmeli (kullanıcıya görünen metin).

### Sıradaki

Faz 2: tema (`tema-boot.js`, `ck_tema`, Açık/Koyu/Sistem seçici, `theme-color`).

## Faz 2 — tema (2026-12-07)

Kit `tema-boot.js` 1.3.0 bütün 46 sayfada ilk betik. Tema anahtarı `ck_tema` (eski `smc-tema` bir kez taşınır), `data-theme` açık/koyu, `theme-color` `--ck-ust-bg` (= `--surface`) değerinden okunur. `theme.js` inceldi; tema ve menü çağrıları `window.ckTema` / `window.ckMenu` üzerinden. Hesap menüsü olan 31 sayfada Açık / Koyu / Sistem radyo grubu (EN Light / Dark / System). Sistem koyusu `@media (prefers-color-scheme:dark)` ile `:root:not([data-theme="light"])`; `prefers-contrast:more` bloğu eklendi; koyu `--ok-soft` #163a24. Sürüm dizesi `?v=f2`.

Berkay'ın 07.12 kararıyla ara fazlarda yargıç puanı alınmıyor; tam puanlama Faz 10 canlıya çıkınca bir kez yapılacak. Bu fazın kanıtı kapılar.

### Kapı

| Ölçüm | Faz 1 | Faz 2 |
|---|---|---|
| lint `--uygulama` TR | 7 hata (6 Turnstile, 1 tema seçici) | 6 (yalnız Turnstile, 6 izinli) |
| lint `--uygulama` EN | 1 (tema seçici) | 0 |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| alias-fark | 0 | 0 (344 aynı, 64 işaretli fark, 0 eksik) |
| sayfa-denetim HATA video / kuyruk / hesap | 305 / 303 / 175 | 307 / 300 / 175 |
| Tema üç adım (seç, yenile, ilk kare) | — | 3 sayfada geçti |
| Belge taşması, JS hatası | 0, 0 | 0, 0 (24 ekran görüntüsü) |
| INP medyan video / kuyruk / hesap | 104 / 40 / 24 ms | 176 / 48 / 24 ms |
| form-worker testleri | 934/935 | 934/935 (cms.test.mjs:936 oynak) |

Video INP yükselişi filtre/seçim etkileşimlerinden; Faz 9'da yeniden ölçülecek. Tema düğmesindeki 120 ms geçiş süresi token dışı (Faz 6 hareket token'ları).

### Onay listesi

- Hesap menüsündeki yeni "Tema / Açık / Koyu / Sistem" ve "Theme / Light / Dark / System" etiketleri (kullanıcıya görünen metin).
- `kvkk.html` ve `en/privacy.html` artık `ck_tema` anahtar adını yazıyor (eski `smc-tema`).
- Turnstile `dinamik-betik` kuralı: CSP istisnası mı, kural istisnası mı — Berkay seçer.

### Sıradaki

Faz 3.

## Faz 3 — kabuk ve bilgi mimarisi (2026-12-08)

29 ray sayfasında (TR+EN) kabuk işaretleri `.ck-ust` / `.ck-yan`, `ol/li` kırıntı (kök "Stüdyo" / "Studio", son öğe `aria-current`) ve tek ad: menü etiketi = h1 = kırıntı son öğe = `document.title` başı. Analiz sayfası menüde Marka sesi altına alındı. Plan ve kota bilgisi tek yerde (üst bardaki hak çipi); `lim===0` iken "0 / 0" yerine "Planınıza dahil değil". Kullanıcı menüsü disclosure (role=menu değil): avatar harfi, ad, e-posta, `.ck-seg` tema anahtarı (Açık / Koyu / Sistem), hesap bağlantıları ve yasal satır. Kesim noktaları ≤860 çekmece, 861–1279 ikon rayı (tam ad aria-label'da), ≥1280 tam menü. Sürüm dizesi `?v=f3`.

Ray sayfalarından alt bilgi (footer) kaldırıldı (Sales deseni). Yalnız ona ait CSS/JS de çıktı: `.st-alt-bilgi`, `.hs-alt`, `.alt-hesap`, `.alt-sil` kuralları, baskı kurallarındaki parçalar. Yasal bağlantılar kullanıcı menüsünün altında tek satırda: "Koşullar · Gizlilik · Çerez bildirimi". Herkese açık sayfalar (fiyatlar/pricing, koşullar/terms, kvkk/privacy, giriş/kayıt sayfaları, 404) alt bilgiyi koruyor; iyzico ve Meta incelemesi bu sayfalara bakıyor.

Genel bakış sayfası bu fazda yok; ayrı PR olarak sıradaki iş.

### Kapı

| Ölçüm | Faz 2 | Faz 3 |
|---|---|---|
| lint `--uygulama` TR | 6 hata (Turnstile), 0 uyarı | 6 hata (aynı Turnstile), 1 uyarı (`izin-cok`: kit/ klasörü taramaya girdi, important izni 3) |
| lint `--uygulama` EN | 0 | 0 |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| kontrast-tercih, font-ozellik, lint-test | 0 / 0 / 9 geçti | 0 / 0 / 9 geçti |
| alias-fark | 0 | 0 (344 aynı, 64 işaretli fark, 0 eksik) |
| Ad tablosu (`--ad-tablosu`) | — | TR 14/14 (video, ayarlar, index, chatbot), EN 14/14 tamam |
| sayfa-denetim HATA video / hesap/ayarlar | 307 / 175 | 212 / 91 |
| sayfa-denetim HATA index / en/video / chatbot | — | 176 / 207 / 102 |
| hedef < 24 px (video / ayarlar / index) | 60 / 0 / — | 0 / 0 / 0 |
| odaklanan öğe örtülü (video / ayarlar) | 40 / 74 | 16 / 11 |
| Diff taraması: confirm/alert/prompt, `style="`, satır içi betik | 0 / 0 / 0 | 0 / 0 / 0 |
| form-worker testleri | 934/935 | 934/935 (cms.test.mjs:936 oynak) |

Hata düşüşünün çoğu alt bilginin kalkmasından: küçük bağlantı hedefleri, çerez bandının örttüğü odak ve 1,53/1,55 kontrastlı alt bilgi metni gitti. Index'te kalan "Planları karşılaştır" hedefi (17 px) bu fazda 24 px'e çıkarıldı.

INP bu ölçümde gürültülü: makine yükü 20–27 arasıydı ve form-worker testleri aynı anda koştu (medyan video 824, ayarlar 360, index 456 ms; Faz 2.de video 176, ayarlar 24 ms). Kod yolu değişmedi (ölçülen etkileşim hak çipi + Esc); Faz 9'da boş makinede yeniden ölçülecek. LCP öğesi artık alt bilgi değil çerez bandı metni.

### Onay listesi

- Görünen yeni metinler: "Planınıza dahil değil" / "Not included in your plan"; "Hesap menüsü" / "Account menu" (düğme adı, üyede "Hesap menüsü: Ad"); kırıntı kökü "Stüdyo" / "Studio".
- Kırıntı ≤480 px'te gizli (yer darlığı).
- Analiz menüde ayrı öğe değil, Marka sesi altında.
- Tema seçici (Açık / Koyu / Sistem) üst bardan kullanıcı menüsüne taşındı.
- Kullanıcı menüsünde e-posta adresi gösteriliyor.
- 29 ray sayfasında alt bilgi yok. Bununla birlikte ray sayfalarından şunlar da kalktı: iyzico yasal bandı (şirket bilgisi, ödeme logoları, Teslimat/İade, Mesafeli Satış bağlantıları), Corner Group listesi, alt bilgideki ikinci "Verilerimi indir" / "Hesabı sil" bağlantıları (Ayarlar'da duruyor). Herkese açık sayfalarda hepsi yerinde.
- Menüde yeni satır: "Koşullar · Gizlilik · Çerez bildirimi" / "Terms · Privacy · Cookie notice".
- `#ornek` (yalnız sahte veri sunucusunda) ray bağlantılarına taşınıyor; canlıda etkisi yok.
- Genel bakış sayfası Faz 3'te yok; ayrı PR.
- Turnstile `dinamik-betik` kararı (Faz 2'den açık).

### Açık riskler

- Ayarlar'da `planRozet` hâlâ ayrı bir Plan satırı ekliyor (plan bilgisi orada iki kez).
- index kırıntı kökü kendine bağlanıyor (Genel bakış gelince düzelecek).
- 700 px'ten kısa ekranda araç ipuçları kırpılıyor.
- `lim===0` yolu canlı veriyle denenmedi (yalnız sahte veri).
- "Plan bilgisi alınıyor…" ekranda kalabiliyor (Faz 0'dan beri).
- Token dışı 120 ms geçiş (`--sure-hizli`), Faz 6 hareket token'ları.
- Çerez bandı ve `span#hak-balon` hâlâ bazı odakları örtüyor (video 16, ayarlar 11).
- 11 px rozetler (Faz 7 tipografi).
- chatbot "AI" sekmesi 320 px açık temada bir ölçümde 17 px genişlikte (koyuda yok; zamanlama olabilir), Faz 4 bileşen geçişinde bakılacak.
- index ve chatbot `--performans` olmadan ölçüldü (chatbot `--performans` ile takıldı).
- form-worker oynak testler: cms.test.mjs:936; yük altında classify:144 ve publish:681.

### Sıradaki

Genel bakış sayfası (ayrı PR), sonra Faz 4.

## Genel bakış sayfası (2026-12-08)

Yeni sayfa `/genel-bakis` ve `/en/overview` (Faz 3 kabuğu, alt bilgi yok). Menüde ilk öğe. 31 ray sayfasında kırıntı kökü ("Stüdyo" / "Studio") artık bu sayfaya bağlanıyor. Böylece index kırıntı kökünün kendine bağlanma sorunu kapandı. Giriş, kayıt doğrulama ve şifre yenileme sonrası varsayılan hedef Genel bakış (`hedefYol`). `?r=` önceliği korunuyor ve `R_RE` listesine `genel-bakis|overview` eklendi. Kurulum sonrası yönlendirme değişmedi.

Dört kart var (kit `ck-kart` + `ck-izgara--2`):
- **Son taslaklar:** son 5 taslak. Boşsa "İlk içeriğini oluştur" görünüyor.
- **Plan ve haklar:** hak çipinin yanıtını `window.smcKota` / `smc-kota` olayıyla paylaşıyor; tek kaynak, ikinci istek yok. `limit===0` iken "Planınıza dahil değil" görünüyor.
- **Bağlı hesaplar:** eksik ya da yenilenmesi gereken hesapta "Bağla" bağlantısı var.
- **Hızlı oluştur:** 6 araç kısayolu.

Yükleme sırasında iskelet satırlar ve `aria-busy` var. Hata durumunda mevcut hata ekranı Kod ve "Yeniden dene" ile çıkıyor. Misafir giriş sayfasına `?r=` ile gidiyor. `#ornek` sahte veriyle çalışıyor. Yeni uç ya da form-worker kaynak değişikliği yok. Sürüm dizeleri: `studyo.css` ve `smc-hesap.js` `?v=f4`, `hak-cip.js` `?v=bt2`.

### Kapı

| Ölçüm | Faz 3 | Genel bakış |
|---|---|---|
| lint `--uygulama` TR | 6 hata (Turnstile), 1 uyarı | 6 hata (aynı Turnstile), 0 uyarı |
| lint `--uygulama` EN | 0 | 0 |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| alias-fark | 0 | 0 |
| Ad tablosu TR (genel-bakis, video) / EN (overview) | 14/14 | 15/15 / 15/15 |
| sayfa-denetim HATA video | 212 | 206 |
| sayfa-denetim HATA genel-bakis / en/overview | — | 87 / 83 |
| Tema 3 adım, metin aralığı taşması | geçti / 0 | geçti / 0 |
| form-worker testleri | 934/935 | 934/935 (cms.test.mjs:936 oynak) |

Genel bakış hatalarının hepsi kabuk genelinden geliyor ve video ile ayarlar sayfalarında da var:
- kit dışı yazı ailesi ve `system-ui` platform fontu (Faz 7)
- `--ck-fs` dışı yazı boyu
- hak balonunun örttüğü odak
- `pn-menu`'nün Enter ile açılmaması
- kaba işaretçide 44 px altı hedefler
- 55 px alt çubuk
- token dışı süre
- yavaş 4G'de LCP (4,3 s)

Yeni `gb-*` bileşenlerinden gelen tek hata, sahte taslak başlıklarındaki platform fontu (aynı kök neden).

Yerel ölçüm Faz 3'teki gibi temiz URL sunucusuyla yapıldı (`/video` → `video.html`); düz `http.server` menü hedeflerinde 404 verir. INP gürültülü: genel-bakis 64 ms, en/overview 120 ms (bir koşu 1752 ms), video 616 ms. Ölçülen etkileşim hak çipiydi ve kod yolu değişmedi. Faz 9'da boş makinede yeniden ölçülecek.

### Onay listesi

- Yeni sayfa adı "Genel bakış" / "Overview". Adres `/genel-bakis`, `/en/overview`.
- Giriş sonrası ilk sayfa artık Genel bakış (önce LinkedIn gönderisi aracıydı). `?r=` ile gelen hedef korunuyor; kurulum sonrası yönlendirme aynı.
- Görünen yeni metinler (TR / EN):
  - Kart başlıkları ve bağlantıları: "Son taslaklar" / "Tümünü gör", "Plan ve haklar" / "Planları gör", "Bağlı hesaplar" / "Yönet", "Hızlı oluştur".
  - Sayfa alt başlığı: "Son taslakların, planındaki hakların ve bağlı hesapların tek yerde."
  - Boş durum: "Henüz taslak yok." + "İlk içeriğini oluştur".
  - Kartlardaki durum metinleri: "Başlıksız taslak", "Bağlantı durumu alınamadı.", "Hak bilgisi şu an alınamadı.", "Deneme bitti", "Bu ay" / "Deneme hakkı", "{k}/{l} kaldı", "{platform} bağla" (ekran okuyucu adı).
  - EN karşılıkları sözlükte (11 giriş).
- Hızlı oluştur etiketleri, menü adlarıyla aynı olmak üzere: LinkedIn gönderisi, Instagram açıklaması, Reels kancası, Kısa video, Görsel ve karusel, Blog yazısı.
- Kota kartı yalnız hak çipinin gösterdiği iki kalemi (LinkedIn+Blog, Video+Görsel) gösteriyor. Ses hakkı burada yok.

### Açık riskler

- `#ornek` kipi yalnız `/hesap/` bağlantılarına taşınıyor. Hızlı oluştur, kart başlığı ve menü bağlantıları sahte veri kipinden çıkıyor (canlıda etkisi yok).
- Kota kartı hak çipine bağlı. Sayfada `#hak-k` olmazsa kart iskelette kalır; iki sayfada da var.
- Genel bakış `studyo-kabuk.js` yüklemiyor (gecmis gibi). `DONUS_RE` bu sayfayı dışarıda bırakıyor; giris-kapisi.js'de yol kuralı yok.
- Ayarlar'da plan bilgisi hâlâ iki kez görünüyor; "Plan bilgisi alınıyor…" takılabilir (Faz 0'dan beri).
- Yeni sayfalar `lim===0` ve gerçek misafir yönlendirmesiyle canlıda denenmedi (yalnız sahte veri ve kod yolu).

### Sıradaki

Faz 4.

## Marka rengi amber (08.12)

Stüdyo paneli (app.socialmediacorner.co) marka rengi mor #5b3df5 ailesinden amber **#ffb71b**'ye geçti. socialmediacorner.co ve diğer siteler kapsam dışı.

### Önce / sonra (assets/tokens.css; açık · koyu)

| Token | Önce | Sonra | Kullanım |
|---|---|---|---|
| --accent | #5b3df5 · #9d8cff | #ffb71b · #ffb71b | yalnız dolgu (beyazda 1.74:1, metin olarak kullanılmaz) |
| --on-accent | #ffffff · #0c0c0e | #1f1600 · #1f1600 | amber dolgu üstü metin |
| --accent-strong | #4527d6 · #b9adff | #8a5a00 · #ffc547 | accent'in metin olarak kullanıldığı yerler |
| --accent-soft | #eeebff · #1f1b3d | #fff4d6 · #2e2410 | yumuşak zemin, info-soft |
| --accent-hover | var(--accent-strong) | #f5a800 · #ffc547 | dolgu üstüne gelme |
| --accent-isaret (yeni) | — | #a86f00 · #ffb71b | seçili kenar, sekme çizgisi, adım noktası |
| --warn | #7a4a00 · #f2c26b | #b93d0b · #ff8a4c | uyarı amberden ayrışsın diye turuncu-kırmızı |
| --warn-soft | #fff2d1 · #2e2208 | #ffede5 · #2f1608 | uyarı zemini |
| --focus | --ck-focus (nötr mavi) | değişmedi | odak halkası |

Zorla renk (forced-colors): accent Highlight, accent-isaret Highlight, on-accent HighlightText.
Kit: marka-smc.css (1.3.0→1.3.1), alias-smc.css (1.3.1→1.3.2; `--accent-isaret` eklendi, eşitlenen değerlerden FARK işareti kaldırıldı), kit-tokens.smc.json yeniden üretildi.
18 assets/*.css: metin kullanımı → accent-strong, kenar/işaret → accent-isaret, dolgu hover → accent-hover; her `background:var(--accent)` kuralında `color:var(--on-accent)`.
?v: değişen css/js f5 (panel.js → panel.css, theme.js → panel.js zinciri dahil, 48 HTML); studyo-blog.css f3, f3a dokunulmadı.

### Kontrast

| Çift | Oran |
|---|---|
| #1f1600 / amber #ffb71b · hover #f5a800 · koyu hover #ffc547 | 10.27 · 8.94 · 11.36 |
| accent-strong #8a5a00 / beyaz · / accent-soft | 5.93 · 5.41 |
| accent-isaret #a86f00 / beyaz (grafik, ≥3:1) | 4.25 |
| warn #b93d0b / beyaz · / warn-soft | 5.62 · 4.95 |
| koyu accent-strong #ffc547 / #0c0c0e · / #2e2410 | 12.40 · 9.69 |
| koyu warn #ff8a4c / #0c0c0e · / #2f1608 | 8.37 · 7.26 |

kontrast.mjs (marka-smc): 300 çiftte 0 AA ihlali. Bilgi: dolgu üstünde odak rengi 5/6 durumda <3:1 (ör. açık btn-bg 2.64, koyu marka 1.21) → halka ofsetli (≥2px, yüzey rengi ara halka) çizildiği için sorun değil.

### Kapılar

| Kapı | Sonuç |
|---|---|
| lint TR (71 dosya, izinli) | 6 hata (Turnstile/dinamik script, taban 6) |
| lint EN | 0 |
| kontrast marka-smc | 0 AA ihlali / 300 |
| alias-fark (studyo, bilesenler, panel) | 0 kapı hatası |
| form-worker test | 934/935 (taban; tek düşen bilinen kararsız cms "önden hazırlama") |
| sayfa-denetim açık+koyu, 390+1280 — video / genel-bakis / hesap/ayarlar | 78 / 80 / 80 hata; main ile aynı ayarda birebir aynı küme (fark yalnız port) → yeni hata 0. Hepsi oturumsuz duvar + kabuk kaynaklı (CORS /auth/me, süre, platform, yazı) |
| Görsel (açık+koyu) | amber üstü #1f1600 okunur; odak halkası nötr mavi; warn turuncu-kırmızı, amberden ayrışıyor |

### Değişmeyen görseller

- Logolar zaten amber #F5B21B: logo.svg, logo-dark.svg, mark.svg, favicon.svg.
- Raster: assets/apple-touch-icon.png, assets/favicon-32.png, favicon.ico (dokunulmadı).
- theme-color nötr, değişmedi.

### ONAY LİSTESİ (Berkay)

1. Chatbot widget varsayılan rengi `#4f46e5` (chatbot.js ×9, w/sohbet.js:156, tokens.css `--renk-cb-varsayilan`) — müşteri widget'ının varsayılanı; amber mi olsun?
2. Video paletleri: studyo-motor.js:105–106 'marka' ("Marka moru" #140f2c/#f7f4ff/#8a63f2) ve 'lavanta' #774be5; studyo-kurgu.js:1070, 1081 yedek #8a63f2 — kullanıcı içeriği rengi; amber 'marka' paleti eklensin mi?
3. `--renk-gc-*` (tokens.css) mor tonları — içerik rengi, dokunulmadı.
4. Uyarı rengi değişti (kahverengi-amber → turuncu-kırmızı #b93d0b) — marka amberiyle karışmasın diye; onay.
5. Yeni `--accent-isaret` tokenı (kit alias'a da eklendi) — kit standardına alınsın mı?
6. `--renk-cg-saas:#5b5bd6` SaaS Corner rengi, bilerek bırakıldı.
