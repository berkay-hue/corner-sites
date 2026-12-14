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

29 ray sayfasında (TR+EN) kabuk işaretleri `.ck-ust` / `.ck-yan`, `ol/li` kırıntı (kök "Stüdyo" / "Studio", son öğe `aria-current`) ve tek ad: menü etiketi = h1 = kırıntı son öğe = `document.title` başı. Analiz sayfası menüde Marka sesi altına alındı. Plan adı tek yerde (hesap menüsü), aylık hak/kota tek yerde (üst bardaki hak çipi); `lim===0` iken "0 / 0" yerine "Planınıza dahil değil". Kullanıcı menüsü disclosure (role=menu değil): avatar harfi, ad, e-posta, `.ck-seg` tema anahtarı (Açık / Koyu / Sistem), hesap bağlantıları ve yasal satır. Kesim noktaları ≤860 çekmece, 861–1279 ikon rayı (tam ad aria-label'da), ≥1280 tam menü. Sürüm dizesi `?v=f3`.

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
- ~~Ayarlar'da plan bilgisi iki kez; "Plan bilgisi alınıyor…" askısı~~ — "Faz 3 açık sorunlar" bölümünde kapandı.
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

## Faz 3 açık sorunlar (2026-12-08)

Faz 3'ün açık risklerinden altısı kapatıldı. Her biri önce yerelde ölçüldü, sonra düzeltildi, sonra yeniden ölçüldü. Sürüm dizesi `?v=f3a` (46 sayfa, `theme.js` içindeki `panel.js` ve `panel.js` içindeki `panel.css`; `hak-cip.js` `bt1` → `f3a`).

### Önce / sonra

| Sorun | Önce | Sonra | Dosyalar |
|---|---|---|---|
| 1. Ayarlar'da plan iki kez | TR 2, EN 2 | TR 1, EN 1 (yalnız hesap menüsündeki `.st-menu-kim`) | `smc-hesap.js` |
| 2. Odaklanan öğe örtülü (çerez bandı, `#hak-balon`, gönder çubuğu) — video / ayarlar / chatbot / en/video | 16 / 11 / 12 / 16 | 0 / 0 / 0 / 0 | `studyo.css`, `studyo-video.css`, `hak-cip.js`, `studyo-kabuk.js` |
| 3. 700 px'ten kısa ekranda ray ipucu kırpılması (1280×600, 1024×600, 1024×520) | 14/14 kırpık | 0/14 | `panel.js`, `studyo.css` |
| 4. "Plan bilgisi alınıyor…" asılı kalması | Hata, askı, çevrimdışı ve misafirde ~12 sn kalıyor, sonra yanıltıcı "Görsel arama şu an kullanılamıyor" yazıyordu; tekrar düğmesi yok | Hata: 1,5 sn içinde "Plan bilgisi alınamadı. [Tekrar dene]"; askı: 10 sn zaman aşımında aynı mesaj; çevrimdışı: "Bağlantı yok; …"; bağlantı gelince kendiliğinden yeniden sorar; misafir: kilit metni hemen; başarılı yol değişmedi | `studyo-kabuk.js`, `studyo-kurgu.js`, `studyo.css` |
| 5. chatbot "AI" sekmesi 320 px açık tema | 17×44 px (hedef < 24: 2) | ≥ 24 px genişlik (hedef < 24: 0) | `chatbot.css` |
| 6. Platform fontu (system-ui) — video / ayarlar / chatbot / en/video | platform fontu 12 / 12 / 12 / 0; system-ui öğe 30 / 34 / 34 / 30 | 0 / 0 / 0 / 0; 0 / 0 / 0 / 0 | `tokens.css` (`--govde:var(--ck-font)`, yeni token yok) |

Ara ölçümde bulunan ve aynı PR'da düzeltilen yan hata: `gonderGozle()` `--gonder-h` değerini `#form` üstüne yazıyordu; formdaki `name="style"` alanı `form.style`'ı gölgelediği için video sayfasında yeni bir `TypeError` çıkıyordu. Değer artık kök öğeye yazılıyor (konsol 31 → 30, taban ile aynı).

### Kapı

| Ölçüm | Faz 3 | Faz 3 açık sorunlar |
|---|---|---|
| lint `--uygulama` TR | 6 hata (Turnstile) | 6 hata (aynı Turnstile), 6 izin |
| lint `--uygulama` EN | 0 | 0 |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| sayfa-denetim HATA video / ayarlar / chatbot / en/video (bu dalın tabanı) | 202 / 99 / 124 / 195 | 174 / 76 / 90 / 176 |
| form-worker testleri | 934/935 | 934/935 (cms.test.mjs oynak, tek başına da düşüyor) |

Testlerde yalnız sürüm beklentileri güncellendi: `chatbot-on.test.mjs` ve `smc-admin-sil-ban.test.mjs` düzenli ifadeleri `f\d+[a-z]?` kabul ediyor, `studyo-deneme-kilit.test.mjs` beklenen sürüm `f3a`.

### Onay listesi

- Kalkan görünür öğe: Ayarlar'daki "Plan" satırı (plan adı + "Teklif al"). Plan adı artık yalnız hesap menüsünde; aylık hak (kota) yalnız üst bardaki hak çipinde.
- Yeni metin TR: "Plan bilgisi alınamadı.", "Bağlantı yok; plan bilgisi alınamadı.", "Tekrar dene" düğmesi.
- Yeni metin EN: "We couldn’t check your plan.", "You’re offline; we couldn’t check your plan.", "Try again".
- Davranış: oturumsuz (misafir) kullanıcı plan sorgusunu beklemeden kilit metnini ("Planları gör") hemen görüyor.
- Davranış: hak balonu odak dışarı çıkınca kapanıyor; ≤520 px'te balon üst barın altına açılıyor.
- Görünüm: gövde metni sistem fontu yerine Manrope (başlıkla aynı marka fontu); bütün panel sayfalarında yazı biraz genişler.
- Turnstile `dinamik-betik` kararı (Faz 2'den açık).

### Doğrulayıcı düzeltmeleri (2026-12-08)

Doğrulayıcının beş bulgusu önce yerelde (CDP, sahte `quota` yanıtı, `:8798`) yeniden üretildi. Dördü gerçekti ve düzeltildi, biri rapor ifadesi hatasıydı. Sürüm dizesi `?v=f3b` (48 dosya; `studyo-deneme-kilit.test.mjs` beklentisi `f3b`).

| Bulgu | Yeniden üretim (önce) | Sonra | Dosyalar |
|---|---|---|---|
| K1. "Tekrar dene" sonrası ekran okuyucuya geri bildirim yok (not canlı bölge değil) | Tıklayınca `#durum` boş, not metni aynı | Tıklayınca `#durum`: "Plan bilgisi alınıyor…"; hata: "Plan bilgisi alınamadı." (çevrimdışı varyantı); başarı: yeni not metni (LinkedIn'de yeniden adlandırılmış hâli). Not canlı yapılmadı, radyo değişiminde çift okuma yok | `studyo-kabuk.js` |
| K2. Düğme `aria-describedby` hedefi `#gorsel-not` içinde | Radyoların açıklaması "Plan bilgisi alınamadı. Tekrar dene" | Düğme notun hemen altındaki ayrı `.st-gorsel-eylem` satırında (28 px); açıklama yalnız "Plan bilgisi alınamadı."; başarıda satır gizli. video, blog, en/video, index | `studyo-kabuk.js`, `studyo-kurgu.js`, `studyo.css`, `studyo-linkedin.css` |
| K3. Hak balonunun metnine tıklayınca balon kapanıyor | `#hak-balon` tıklaması → `acik:false` | `acik:true`; Tab ile dışarı çıkınca ve dışarı tıklayınca yine kapanıyor (1366 ve 375 px) | `hak-cip.js`, `studyo-kabuk.js` |
| K4. Plan iki yerde | Arayüzde tekrar yok: hesap menüsü plan adını ("Demo · 10 gün kaldı"), hak balonu aylık hakkı gösteriyor; Ayarlar'da yalnız Ad, E-posta | Kod değişmedi; çelişki raporun ifadesindeydi. Faz 3 ve Onay listesi satırları "plan adı hesap menüsünde, aylık hak hak çipinde" diye düzeltildi | rapor |
| K5. API yok / araç açık değil (`not_ready`) iken not 12 sn "Plan bilgisi alınıyor…" | "Çok yakında" duvarının yanında not askıda | 2,5 sn içinde `data-durum="yok"` ve mevcut metin "Görsel arama şu an kullanılamıyor; taslak görselsiz hazırlanır."; tekrar düğmesi yok. video, blog, index; API yok ve `not_ready` | `studyo-kabuk.js`, `studyo-kurgu.js` |

#### Kapı

| Ölçüm | Faz 3 açık sorunlar | Doğrulayıcı düzeltmeleri |
|---|---|---|
| lint `--uygulama` TR | 6 hata (Turnstile), 6 izin | 6 hata (aynı Turnstile), 0 uyarı, 6 izin (70 dosya) |
| lint `--uygulama` EN | 0 | 0 (22 dosya) |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| sayfa-denetim HATA video / ayarlar / chatbot / en/video | 174 / 76 / 90 / 176 | 174 / 76 / 90 / 176 (uyarı 20 / 0 / 0 / 20) |
| form-worker testleri | 934/935 | 933/935: `cms.test.mjs` "önden hazırlama" (bilinen oynak) ve `seo.test.mjs` "10 ms CPU" (paralel yükte süre); `seo.test.mjs` tek başına 16/16 |

`#hak-balon` 120 ms geçiş hatası önceki koşularda da var (Faz 6).

Bu dal amber marka rengi (#773) ve Genel bakış (#771) ile birleştirildi. `hak-cip.js` hem K3 odak kuralını hem Genel bakış kota paylaşımını (`window.smcKota`) taşıyor. Bütün `f*` sürüm dizeleri ve `hak-cip.js` (`bt2`) `?v=f6` oldu; `studyo-deneme-kilit.test.mjs` beklentisi `f6`.

#### Onay listesi (doğrulayıcı düzeltmeleri)

- Görünüm: "Tekrar dene" / "Try again" düğmesi artık not metninin içinde değil, notun altında kendi satırında.
- Ekran okuyucu duyuruları (mevcut metinler): "Plan bilgisi alınıyor…" / "Checking your plan…"; "Plan bilgisi alınamadı." / "We couldn’t check your plan."; "Bağlantı yok; plan bilgisi alınamadı." / "You’re offline; we couldn’t check your plan."; başarıda yeni not metni.
- Davranış: araç açık değilken veya API yokken not hemen "Görsel arama şu an kullanılamıyor; taslak görselsiz hazırlanır." / "Image search isn’t available right now; the draft is made without images." gösteriyor ("Plan bilgisi alınıyor…" askısı yok).
- Davranış: hak balonunun metnine tıklamak balonu kapatmıyor.
- Rapor ifadesi: plan adı hesap menüsünde, aylık hak hak çipinde (arayüz değişmedi).

### Açık riskler

- Denetimin aile kümesi kitte sabit (`inter`, `ui-monospace`); Manrope de "yazı ailesi kit dışı" sayılıyor (video 60 öğe). Bu bir marka/denetim ayarı; `kit/panel/kontrol/` bu PR'da değişmedi.
- `span.kr-rozet` 700 ağırlık (Faz 7 tipografi).
- Manrope gövdede daha geniş; satır uzunluğu uyarıları 1–3 ch arttı (ör. 91 → 93 ch), taşma yok.
- Hata ve askı yolları sahte sunucuyla ölçüldü; canlı `quota` ucu ile denenmedi.
- Ertelenenler: 120 ms geçiş (Faz 6), 11 px rozetler (Faz 7), kırıntı kökü, INP.

### Sıradaki

Genel bakış sayfası (ayrı PR), sonra Faz 4.

## Faz 4 — Durumlar (2026-12-08)

Kapsam: Stüdyo listeleri (video, kuyruk, LinkedIn, blog, görsel/medya, araçlar), `cms.js` (otomatik blog), hesap/ayarlar ve hesap sayfaları (`smc-hesap.js`), yönetim (`smc-admin.js`). Yalnız istemci; sunucu kodu değişmedi. Yedi durum: boş-ilk, boş-filtre, yükleniyor, hata, kısmi, izin yok, kilitli.

### Önce / sonra

| Ölçüm (statik, `assets/*.js`) | Önce | Sonra |
|---|---|---|
| `confirm(` / `alert(` / `prompt(` | 0 | 0 |
| Ekrana çıkan ham hata (`m.error`, `j.detail`, çıplak `(not_ready)`) | 8 | 0 (sayaçta kalan 1, `studyo-kabuk.js` içindeki bir yorum) |
| Meşgulken etiketi değişen düğme yardımcısı | 1 | 0 |
| Onay / geri al zamanlayıcısı (`setTimeout` ile geri dönüş) | 2 | 0 |
| Kilit bloklarında fiyatsız yükseltme bağlantısı ("Planları gör" / "Pro’ya yükselt") | 13 | 6 (cms kota ve plan bildirimleri; kilit bloğu değil, açık madde) |
| Plan adı ve fiyat taşıyan tek yükseltme çağrısı | 0 | 7 |
| 422'yi ayrıca ele alan modül | 0 | 2 (`smc-hesap.js`, `studyo-kuyruk.js`; `studyo-kabuk.js` zaten ele alıyordu) |
| Genel hatada "Kod:" ve "Tekrar dene" | 0 | 6 |
| cms yükleniyor iskeleti (300 ms gecikmeli, son boyutta) | 0 | 2 |
| Zamanlayıcısız geri al | 0 | 2 |
| İzin yok durumu (403 `forbidden`) | 0 | 2 |

| sayfa-denetim HATA (`#ornek`, `--ag-kes --sahte-yanit 422,500`) | Önce | Sonra |
|---|---|---|
| video | 156 | 117 (kilitli görsel seçeneklerinin kontrast hataları 40 → 0) |
| hesap/ayarlar | 68 | 68 |
| genel-bakis | 64 | 64 |
| yayin-kuyrugu | 149 | 139 (aynı kodla iki koşu 154 ve 139; liste çizim zamanlaması oynak) |
| en/video | 159 | 119 |

### Matris özeti (rota × durum)

| Rota | Değişen durumlar |
|---|---|
| video / görsel (`studyo-kabuk`, `studyo-kurgu`) | Kilitli: fiyatsız "Planları gör" yerine tek çağrı "Pro’ya geç · 3.299 TL/ay, KDV dahil" (`/fiyatlar#pl-pro`). Kilitli seçenek etiketi artık soluk değil (0,55 opaklık metni 4,5:1 altına düşürüyordu). Kilitli ve kapalı durumda stok görseli radyosu gerçekten `disabled`; Tab ve ok tuşları onu atlar. Hak verisi beklenirken yalnız `aria-disabled` kalır. 422 `refused` / `bad_input` sonrası "Düzenle", konu alanını `aria-invalid` yapar ve hata metnini alanın altına yazar. |
| yayın kuyruğu (`studyo-kuyruk`) | Sayfa hatası ve form hatası "(Kod: …)" taşıyor. Alan dışı hatada form kutusuna "Tekrar dene" eklenir ve odak oraya gider. 422 ve 403 `forbidden` için ayrı metinler var. |
| otomatik blog (`cms`) | Yükleniyor: 300 ms altında hiçbir şey çizilmez, sonra son boyutta iskelet gelir. Görünmez "Yükleniyor…" `aria-busy` kutunun dışındaki ayrı bir durum bölgesinde, bu yüzden duyuruluyor. Hata: "(Kod: …)" ve "Yeniden dene"; yeniden denemede odak içerik kutusuna geçer (düğme silinince odak kaybolmuyor). İzin yok: 403 `forbidden` ayrı kutu, yeniden dene düğmesi yok. Kilitli: içerik çizilmez, tek fiyatlı çağrı. |
| hesap sayfaları (`smc-hesap`) | Meşgul düğme etiketini korur, `aria-busy` ve `aria-disabled` alır, çift tık engellenir; durum görünmez canlı bölgeden duyurulur. Genel hata: ağ, 403 `forbidden`, 429, 422 ve varsayılan durumlar ayrı; her biri "Kod:" taşır. Ağ, 422 ve varsayılan durumlarda "Tekrar dene" de var. Bu düğme yalnız az önce biten işi yeniden çalıştırır ve diyalog içindeki düğmeler için hiç sunulmaz (kapanmış diyalogdaki hesap silme ya da e-posta değişikliği yeniden gönderilmez). 422 kodu `email` / `password` / `missing` / `name` ise o alan "Bu alanı kontrol et." ile işaretlenir ve odak oraya gider. Alan hataları önceden olduğu gibi alanın altında (`aria-invalid`, `aria-describedby`). |
| hesap/geçmiş (`smc-hesap`) | Taslak silme diyaloğu kaldırıldı. Yerine zamanlayıcısız "Taslak silindi." bildirimi geldi; bildirimde "Geri al" ve "Kapat" var. Silme Kapat'a basınca, yenileyince, "Daha fazla"ya basınca, başka bir silmede ve sayfa kapanınca (`pagehide`, keepalive) gönderilir. Önceki silme başarısız olup taslak listeye dönerken bekleyen başka bir silme varsa, onun "Geri al" düğmesi yeniden kurulur ve odak ona gider. |
| yönetim (`smc-admin`) | Hata kodları `kod()` süzgecinden geçer (`[a-z0-9_]`, en çok 40 karakter); ham `error` ya da HTTP durumu doğrudan basılmaz. 5 sn'lik "Emin misin?" geri dönüş zamanlayıcıları kaldırıldı. `not_ready` ve `mail_failed` artık "Kod:" ile gösteriliyor. Yönetim ekranı iç araç olduğu için e-posta günlüğünde başarısız satırın ayrıntısı geri geldi: " · Kod: mail_failed · Ayrıntı: …" (en çok 200 karakter, `textContent` ile). |
| LinkedIn, blog, medya, araçlar | Değişmedi (durumlar uygundu ya da kapsam dışı; ayrıntı `faz4-matris.md`). |

Fiyat kuralı: `form-worker/src/studyo-fiyat-uyum.test.mjs` (yeni). Bu test `PRO_CAGRI` metnindeki tutarın `/fiyatlar` ve `/en/pricing` Pro aylık tutarıyla (3.299 TL / $79) ve "KDV dahil / VAT included" ifadesiyle aynı olduğunu denetler. Fiyat değişirse test kırılır.

Sürüm: bütün `?v=f6` dizeleri `?v=f7` oldu (`theme.js` satır 6, `panel.js` satır 31 dahil). `smc-admin.js` `a21` → `a22` oldu: testler `a\d+` biçimini bekliyor. `ap9` değişmedi. `studyo-deneme-kilit.test.mjs` artık `f7` bekliyor.

### Kapılar

| Kapı | Önce | Sonra |
|---|---|---|
| `node --check` (değişen js) | — | hepsi geçti |
| `confirm(` / `alert(` / `prompt(`, `style=`, satır içi `<script>`, yeni dış adres | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 |
| lint `--uygulama` TR | 6 hata (Turnstile), 6 izin | 6 hata (aynı Turnstile), 0 uyarı, 6 izin (71 dosya) |
| lint `--uygulama` EN | 0 | 0 (23 dosya) |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| alias-fark | 16 | 16 |
| form-worker testleri | 934/935 | 939/940 (+5 yeni fiyat testi; düşen tek test, bilinen oynak `cms` "önden hazırlama") |

### Düzeltme turu (doğrulayıcının 13 kusuru)

Değişen dosyalar: `smc-hesap.js`, `cms.js`, `studyo-kabuk.js`, `ust-hesap.js`, `smc-admin.js`. Sürüm dizeleri `f7` / `a22` olarak kaldı (dal henüz canlıda değil).

| Kusur | Sonuç |
|---|---|
| K1, K7, K12: bayat "Tekrar dene" | Gerçek, düzeltildi. `sonDugme` yalnız az önce biten iş için tutuluyor ve bir sonraki adımda siliniyor. Diyalog içindeki düğmeler hiç tutulmuyor. Dinamik deneme: hesap silme 500 dönünce "Tekrar dene" yok ve tek silme isteği gitti. "Daha fazla"dan sonra silme ağ hatası verince yine "Tekrar dene" yok ve fazladan liste isteği gitmedi. Meşru yolda ("Daha fazla" 500) düğme var ve aynı işi yeniden çalıştırıyor. |
| K2: etiketi değişen meşgul düğmeler | Gerçek, düzeltildi. Kurulum kaydı, bağlantı düğmesi, teklif formu, bekleme listesi ve çıkış etiketlerini koruyor. Durum `aria-busy` ile ve görünmez canlı bölgeden duyuruluyor. |
| K3: "kısmi" durum | Gerçek, rapor düzeltildi. Kısmi durum hiçbir bölgede ayrıca ele alınmıyor (sayfanın bir parçası yüklenip öteki düşünce yalnız düşen parça hata gösteriyor). Açık maddelere eklendi. |
| K4: sayfa-denetim hata yollarını sınamıyor | Gerçek, raporda dürüstçe yazıldı. `#ornek` modu ağ isteği yapmıyor; `--ag-kes` ve `--sahte-yanit` koşularında "Ağ isteği: 0" görüldü. Hata yolları bu turda ayrı bir CDP denemesiyle (sahte `fetch`) sınandı; sonuçlar bu tablodaki satırlarda. |
| K5: yönetimde süzülmemiş kod | Gerçek, düzeltildi. 6 yerde `kod(j)` kullanılıyor; ham `j.error \|\| j._s` sayısı 0. |
| K6, K9: 422 alana bağlanmıyor | Gerçek, düzeltildi. Hesap sayfalarında `email` / `password` / `missing` / `name` kodları ilgili alanı işaretliyor (dinamik deneme: girişte 422 `email` → `aria-invalid="true"`, "Bu alanı kontrol et.", odak e-posta alanında, "Tekrar dene" yok). Video: `refused` / `bad_input` sonrası "Düzenle" konu alanını işaretliyor. Not: sunucu `/app/*` ve `/auth/*` uçlarında bugün 422 döndürmüyor; bu kod savunma amaçlı. |
| K8: art arda silmede "Geri al" kayboluyor | Gerçek, düzeltildi. Dinamik deneme: 1 silindi, sonra 2 silindi, 1'in isteği 1 sn sonra 500 döndü. 1 listeye geri geldi, 2 için "Geri al" yeniden kuruldu ve odak oraya gitti; "Geri al" 2'yi geri getirdi. |
| K10: kilitli görsel seçeneği odak alıyor | Gerçek, düzeltildi. Kilitli ya da kapalı durumda radyo gerçekten `disabled`; odak üzerindeyse "Görselsiz"e taşınıyor. Yalnız hak verisi beklenirken `aria-disabled` kalıyor (geçici durum). |
| K11: cms yeniden denemede duyuru ve odak | Gerçek, düzeltildi. "Yükleniyor…" `aria-busy` kutunun dışında (`#cms-durum`). Dinamik deneme: yükleme sürerken bölgede "Yükleniyor…" yazıyor; bitince boşalıyor; odak `#cms-govde` üzerinde. |
| K13: yönetimde e-posta hata ayrıntısı kayboldu | Gerçek, düzeltildi. Yönetim ekranı iç araç olduğu için başarısız satırın ayrıntısı geri geldi (en çok 200 karakter, `textContent`). |
| Ek bulgu | `ck-gizli` sınıfı bu sayfalarda yüklenmiyordu, bu yüzden görünmez olması gereken "Yükleniyor…" ve meşgul duyurusu ekranda görünebilirdi. Sitenin kendi `.sr` sınıfına geçildi. |

sayfa-denetim (kendi sunucu 127.0.0.1:8798, `#ornek`, `--uygulama --metin-araligi`):

| Sayfa | normal | `--ag-kes` | `--sahte-yanit 422,500` | Not |
|---|---|---|---|---|
| video | 116 | 117 | 117 | Faz 4 ölçümüyle aynı (117) |
| hesap/ayarlar | 68 | 68 | 68 | aynı |
| yayin-kuyrugu | 157 | 166 | 157 | Taban (2d004d10, aynı bayraklar): normal 165, `--ag-kes` 155. Fark liste çizim zamanlamasından (320/390 px metin kırpma satırları yer değiştiriyor), değişen dosyalarla ilgili değil. |

Her `--ag-kes` koşusunda "Ağ isteği: 0" ve "ham hata metni: yok" yazıyor.

| Kapı (düzeltme turu) | Sonuç |
|---|---|
| `node --check` (5 dosya) | hepsi geçti |
| eklenen satırlarda `confirm(` / `alert(` / `prompt(` / `style=` / yeni dış adres | 0 |
| lint `--uygulama` TR | 6 hata (aynı Turnstile), 0 uyarı, 6 izin (71 dosya) |
| lint `--uygulama` EN | 0 hata, 0 uyarı (23 dosya) |
| kontrast.mjs (marka-smc) | 0/300 |
| alias-fark | değişmedi: 3 aynı, 7 işaretli fark, 6 işaretsiz fark (CSS'e dokunulmadı) |
| form-worker testleri | 939/940 (düşen tek test, bilinen oynak `cms` "önden hazırlama"; ilk koşuda `classify` süre testi de bir kez düştü, tek başına 32/32 geçti) |
| CDP dinamik deneme (K7, K8, K9, K11, K12, meşru tekrar) | 7/7 beklenen sonuç |

### Açık maddeler

- `smc-yayin.js` hiçbir sayfada yüklenmiyor; `/yayin-kuyrugu` `studyo-kuyruk.js` kullanıyor. Ölü kod, değiştirilmedi. Silinip silinmeyeceğine karar verilmeli.
- cms'teki 5 kota ve plan bildirimi (blog yazısı hakkı yok, kota doldu, plan düştü) "Planları gör" bağlantısını fiyatsız tutuyor. Bunlar kilit bloğu değil; fiyat eklemek ayrı bir karar.
- Araçlar (SEO analizi) kilidi "Planları gör" ile kaldı.
- ~~Kilitli görsel seçeneği klavye odağı alabiliyor~~ — düzeltme turunda kapandı (K10).
- Kısmi durum (sayfanın bir parçası yüklenip öteki düşünce) hiçbir bölgede ayrıca ele alınmıyor. Faz 4'ün "yedi durum" kapsamında bu durum karşılanmadı; ayrı bir karar ve tasarım ister.
- sayfa-denetim `#ornek` modunda ağ isteği yapmadığı için `--ag-kes` ve `--sahte-yanit` hata yollarını sınamıyor ("Ağ isteği: 0"). Hata, izin yok, 422 ve geri al yolları sahte `fetch` ile CDP denemesinde sınandı; canlı uçlarla denenmedi.
- Geri alınan taslak, silindiği andaki sıra numarasına dönüyor. Arada başka silme ya da geri gelme olduysa liste sırası tarihe göre olmayabilir (yenileyince düzelir).
- LinkedIn, blog ve medya modüllerinde 403 `forbidden` hâlâ genel hata metniyle gösteriliyor (sunucu bu uçlarda `forbidden` döndürmüyor).

### ONAY LİSTESİ (Berkay)

Yeni / değişen metinler (TR / EN):

- Kilitli blok çağrısı (video, görsel, otomatik blog): "Pro’ya geç · 3.299 TL/ay, KDV dahil" / "Upgrade to Pro · $79/mo, VAT included".
- Otomatik blog, izin yok: "Bu bölümü görme yetkin yok. Hesap sahibine ya da yöneticine danış. (Kod: forbidden)" / "You don’t have access to this section. Ask the account owner or your admin. (Code: forbidden)".
- Otomatik blog, yükleme hatası: mevcut metnin sonuna "(Kod: …)" / "(Code: …)".
- Otomatik blog, yükleniyor (görünmez, ekran okuyucu): "Yükleniyor…" / "Loading…". Metin aynı; artık 300 ms sonra iskeletle birlikte geliyor.
- Yayın kuyruğu: "İstek işlenemedi. Girdiklerini kontrol edip yeniden dene." / "The request couldn’t be processed. Check what you entered and try again."
- Yayın kuyruğu: "Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış." / "You don’t have permission for this. Ask the account owner or your admin."
- Yayın kuyruğu: hata metinlerinin sonuna "(Kod: …)" / "(Code: …)".
- Yayın kuyruğu: yeni düğme "Tekrar dene" / "Try again".
- Hesap sayfaları:
  - "Sunucuya ulaşılamadı. Bağlantını kontrol edip yeniden dene. (Kod: network)" / "We couldn’t reach the server. Check your connection and try again. (Code: network)".
  - "Çok fazla deneme. Biraz bekleyip yeniden dene. (Kod: 429)" / "Too many attempts. Wait a little and try again. (Code: 429)".
  - "İstek işlenemedi. Girdiklerini kontrol edip yeniden dene. (Kod: …)" / "We couldn’t process the request. Check what you entered and try again. (Code: …)".
  - "Bu işlem için yetkin yok. Hesap sahibine ya da yöneticine danış. (Kod: forbidden)" / "You don’t have permission for this. Ask the account owner or your admin. (Code: forbidden)".
  - Düğme "Tekrar dene" / "Try again".
  - (Düzeltme turu, yeni) 422 alan hatası: "Bu alanı kontrol et." / "Check this field.".
- Video (düzeltme turu): 422 `refused` / `bad_input` sonrası "Düzenle" denince, konu alanının altında aynı hata metni çıkıyor (yeni metin yok; mevcut `HATA` metinleri artık alanın altında da görünüyor).
- Hesap/geçmiş, geri al:
  - Düğmeler: "Geri al" / "Undo" ve "Kapat" / "Dismiss". Kapat'ın ekran okuyucu adı: "Bildirimi kapat ve silmeyi onayla" / "Dismiss and confirm the deletion".
  - Bildirimler: "Taslak silindi." / "Draft deleted." (mevcut metin), "Taslak geri alındı." / "Draft restored.", "Taslak silinemedi, listeye geri eklendi. (Kod: …)" / "The draft couldn’t be deleted and is back in the list. (Code: …)".
- Yönetim (yalnız TR):
  - "E-posta gönderilemedi. (Kod: mail_failed)" (önceden ham ayrıntı vardı).
  - E-posta satırının sonuna " · Kod: mail_failed".
  - (Düzeltme turu, yeni) başarısız e-posta satırına " · Ayrıntı: {sunucunun hata metni, en çok 200 karakter}".
  - "(not_ready)." yerine "(Kod: not_ready)." (4 yerde).

Kaldırılan metinler:

- Hesap/geçmiş diyaloğu: "Bu taslak silinsin mi?" / "Delete this draft?", "Silinen taslak geri gelmez." / "A deleted draft can’t be restored.", "Taslağı sil" / "Delete draft", "Vazgeç".
- Kilit bloklarında "Planları gör" / "See plans" (video, görsel, otomatik blog) ve otomatik blog kilidinde "Pro’ya yükselt" / "Upgrade to Pro" düğmesi.
- Yönetim: "E-posta gönderilemedi: {ayrıntı}" (ham ayrıntı; günlük satırında " · Ayrıntı: …" olarak geri geldi).
- (Düzeltme turu) Görünür meşgul etiketleri: "Kaydediliyor…" (kurulum), "Gönderiliyor…" / "Sending…" (teklif), "Ekleniyor…" / "Adding…" (bekleme listesi), "Çıkış yapılıyor…" / "Logging out…" (çıkış). Bağlantı düğmesi artık "Bağla" olarak kalıyor. Bu metinler ve "Yönlendiriliyor…" artık yalnız ekran okuyucuya duyuruluyor.

Görünüm ve davranış:

- Meşgul düğmeler artık etiketini değiştirmiyor; imleç bekleme imlecine dönüyor. Düzeltme turunda kurulum, bağlantı, teklif, bekleme listesi ve çıkış düğmeleri de bu kurala uyduruldu.
- Görünmez olması gereken "Yükleniyor…" (otomatik blog) ve meşgul duyuruları, yüklenmeyen `ck-gizli` sınıfı yüzünden ekranda görünebiliyordu; artık görünmüyor.
- Stüdyoda kilitli görsel seçeneğine Tab ya da ok tuşuyla gidilemiyor.
- Hesap sayfalarında "Tekrar dene" diyalogdaki işler için (hesap silme, e-posta değiştirme) artık çıkmıyor.
- Kilitli görsel seçeneğinin etiketi artık soluk görünmüyor (kilit simgesi ve alttaki not kaldı).
- Görsel notu en fazla 64 karakter genişliğinde.
- Taslak silme artık sormadan siliyor ve geri al sunuyor.
- Yönetimde ikinci basışla onay, 5 sn sonra kendiliğinden geri dönmüyor.

## Fazlalık temizliği (f8) (2026-12-08)

Kapsam: aynı işi iki ya da daha fazla yerde yapan panel parçalarını tek yere indirmek. Yalnız istemci (`sites/app.socialmediacorner.co`); sunucu kodu, `kit/panel/bilesenler.css`, `w/sohbet.js`, `tools/`, `blog-worker/`, `.github/` değişmedi. Dal `smc-panel-fazlalik` (taban `origin/main` 65cf7b45), 8 commit, 74 dosya, +1052 / −3056 satır. Meta App Review sürdüğü için IG/TikTok Yayınla ve hesap bağla düğmeleri, `IG_ONIZLEME` önizleme davranışı ve kuyruktaki `gecmisSec` taslak seçici olduğu gibi kaldı. Turnstile, Manrope, yasal / iletişim / fiyat metinleri değişmedi.

### Sistem → tek yer

| Sistem | Önce | Şimdi (tek yer) |
|---|---|---|
| Plan / kota | Çubuk hapı + genel bakış `#gb-kota` + SEO `#sa-hak` + cms özet kotası + hesap sayfalarında ayrı plan rozeti (`smc-hesap.js` PLAN_AD/planRozet) + `smc-kota` olayı | Tek `#hak` çipi, tek modül `hak-cip.js` (`window.smcHak`); ayrıntı Ayarlar > Plan ve kullanım (`#ay-kota`, aynı veriden). Plan rozeti yalnız `ust-hesap.js` `planBas` |
| Ses hakkı | Ayrı gösterim yok | Çip balonunda satır + Ayarlar > Plan ve kullanım (yalnız `/gen/quota` seslendirme alanı gelirse) |
| Tema | Üst çubukta `button#tema` (12 sayfa) + menü segmenti + `smc-hesap.js` temaKur | Kullanıcı menüsünde `.ck-seg[data-ck-tema]`, Ayarlar > Görünüm; menüsüz açık sayfalarda altbilgide tek segment |
| Dil | Çubukta `a.st-dil` / `a.duz.dil` | Kabukta kullanıcı menüsü; açık sayfalarda (giriş, fiyat, yasal, 404) altbilgi |
| Bağlı hesaplar | `studyo-kuyruk.js` 5, `chatbot.js` 2 elle kurulmuş bağlantı + menü + Bağlantılar'da Otomatik blog kartı | `/hesap/baglantilar`; bağlantılar tek yardımcıdan (`bagLink`, `bagDugme`), görünen metin aynı (B1) |
| Marka sesi | `dialog#ses` kopyaları + Tarayıcı profili + Ayarlar'da "Marka sesini düzenle" | Yalnız Ayarlar'daki tekrar bağlantısı kalktı (M17). Tek düzenleyici (T1) yapılmadı, aşağıya bkz. |
| Yayın kuyruğu | `smc-yayin.js` (ölü) + `studyo-kuyruk.js`; h1 "Pro" rozeti + kilit notu + misafir paneli | Yalnız `studyo-kuyruk.js`; `#kq-yakinda` duruyor; 401 giriş sayfasına `?r=` ile gider |
| Geçmiş | Ray "Hesap" grubu; `hesap/gecmis`'te ve Ayarlar'da JSON indir | Ray "Çalışma alanı" grubu; dışa aktarma yalnız Ayarlar > Veriler |
| Yönetim | Rayda statik + `smc-hesap.js` ve `ust-hesap.js` ikisi de ekliyor | Yalnız kullanıcı menüsü, yalnız `ust-hesap.js` ekler (admin:true); `admin.html` statik bağlantısı menüde, ikinci kez eklenmez |
| Teklif al | Çubuk + ray kartı + plan rozeti altı + `#d-hata` cümlesi + gizli calendly | Kullanıcı menüsü (`data-teklif=top`, Planlar'ın ardı); `dialog#teklif` ve sınır duvarı duruyor |
| Yasal | 404'te EN yasal kopyalar | 404'te tek "English" bağlantısı; menüdeki yasal satır ve yasal bant aynı |
| Yeni oluşturma | Ray + genel bakış "Hızlı oluştur" + mobil sekme çubuğunda 4 araç | Ray "Oluştur" grubu (7 öğe, SEO analizi dahil); mobilde tek "Menü" çekmecesi |
| Durum (kapalı ekran) | Sayfaya göre farklı `h2#h-kapali` metinleri | Tek cümle: "Şu an ulaşılamıyor. Biraz sonra yeniden dene." (M24) |
| Ayarlar | Tek uzun sayfa, ikinci çıkış düğmesi, rayda ayrı bağlantı | 4 kit sekmesi (Profil, Plan ve kullanım, Görünüm, Veriler; `?sekme=`), menüde "Ayarlar" |
| Oturum kapısı | Bazı kabuk sayfalarında yok | `giris-kapisi.js` bütün kabuk sayfalarında (T12; kimlik sayfaları ve admin hariç, `#ornek` istisnası duruyor) |
| Logo | `/` ya da `/en/` | Kabuk, yasal ve 404'te `/genel-bakis` / `/en/overview` (giriş sayfalarındaki `au-logo` değişmedi) |
| Ray grupları | genel / olustur / otomasyon / marka / Hesap | calisma 2, olustur 7, otomasyon 3, marka 2 |
| Kırıntı | Her ray sayfasında `nav.ck-iz` | Yok (başlık yeterli) |
| Misafir öğeleri | Kapılı sayfalarda `#uy-kart`, `.st-misafir`, menü misafir bağlantıları | Yok (kapı zaten girişe yönlendiriyor) |

### Commitler

| Commit | Maddeler |
|---|---|
| 4ee5c499 | D1, D2, D4 ölü dosyalar Çöp'e (`smc-yayin.js`, `smc-yayin.css`, `ornek.js`); D12 eski yorumlar |
| 89b34552 | S18 (altbilgi), T11 (yasal + 404 logo), eksik-05 (yasal sayfa dil bağlantısı) |
| 21097223 | S15/M21, M19, M20, S16, T3, T4 (giriş ve fiyat sayfaları) |
| 340d6072 | Kabuk: S5 (ray), S7, S8, S9, S10, T4, T5, T6, T7, T8, T13 |
| effd8743 | Hesap: S4, T6, S12/M18, S13, S17, T9, T10, M17, M24, S14, S3/M12 |
| 035c4b11 | T0 tek hak modülü, S1, D10, D5/S6, D6, S5 |
| 76de7c33 | S3, M10, M24 (blog), S11, B1, S2, D9, T12; `?v=f7` → `f8` |
| 590d1d52 | Doğrulayıcı onarımı: 320 px taşma (görsel), `hak-cip.js` fiyat sayfalarından kalktı, kabuk logoları, giriş altbilgisindeki Planlar tekrarı, ölü CSS |
| 1a577d56 | Son kapı düzeltmesi: azaltılmış harekette `.st-balon` geçişsiz (Ayarlar sekmesini örten balon); rapor |
| 13df6878 | Test beklentileri yeni yapıya uyarlandı (ray grupları, Yönetim tek yerde, dil menüde, kırıntı yok) |

Sürüm: `?v=f7` kalan 0. Dosyaya göre şu an `f8`–`f11` (ör. `studyo.css`, `panel.css`, `panel.js`, `theme.js`, `studyo-gorsel.css` `f9`; `smc-hesap.js` `f11`; `seo-analiz` `f10`). Sonraki tur her dosyada bir üst sürüm. `studyo-deneme-kilit.test.mjs` sürüm haritası güncel.

### Atlananlar ve nedenleri

| Madde | Neden |
|---|---|
| T1 marka sesi tek düzenleyici | Sunucu bağımlı: `/app/voice` isim, kitle, hitap ve emoji alanlarını yazmıyor. `dialog#ses` kopyaları ve "Tarayıcı profili" yolu silinirse bu alanlar kaybolur. Sunucu ucu genişlemeden yapılamaz. |
| D13 | Önce kullanılmayan kodun kapsam (coverage) ölçümü gerekiyor; ölçülmeden silinmedi. |
| D3 `smc-app.js` silme | `form-worker/src/yerel-temizlik.test.mjs` dosyayı okuyor. Ölü dosya (calendly, hakYaz, DUVAR.anon hâlâ içinde); ayrı ölü dosya turunda. |
| S18 404 `data-dil="en"` → `"tr"` | `tema-boot` için `data-dil` sayfa dili değil, saklanan tema değerinin biçimi; 48 sayfanın hepsi `en`. Değiştirmek tema tercihini bozar. |
| B2 YEREL listesi tek kaynak | `yerel-temizlik.test.mjs` listeyi iki dosyada ayrı şart koşuyor; kimlik sayfaları `ust-hesap.js` yüklemiyor; dönüş kuralları farklı. |
| T2 ses hakkı yalnız balonda | Balona ve Ayarlar > Plan ve kullanım'a eklendi; ORNEK verisinde seslendirme alanı yok, yerelde görünmüyor. |
| M11 | Faz 4'te zaten tek çağrıya inmişti. |
| `admin.html` statik Yönetim bağlantısı | Bilerek kaldı: JS gelmezse de menüde ve `aria-current=page` ile görünsün. |
| `smc-hesap.js` Bağlantılar kartlarındaki "Pro" rozeti | Plan maddelerinde yoktu. |
| `smc-en.js` "Formu gönderirsin…" sözlük girdisi | Ölü ama zararsız; sözlüğe dokunulmadı. |
| Ölü CSS (`.st-dil`, `.st-teklif-ust`, `.gb-hizli`, `.st-tema`, `uy-kart`) | Sayfada kullanılmıyor; sürüm artışı gerektirmesin diye ayrı temizlik turuna bırakıldı (`.st-teklif-kart` ve `.ck-iz` onarımda silindi). |
| Diğer "Planları gör" / "Hesap sayfasına git" kopyaları (cms, SEO, chatbot) | Kota/plan bağlamındaki yükseltme bağlantıları; kapsam dışı. |

### Kapılar

| Kapı | Taban (main) | Dal |
|---|---|---|
| lint `--uygulama` TR | 6 hata (Turnstile) | 6 hata (aynı Turnstile), 0 uyarı, 6 izin (68 dosya) |
| lint `--uygulama` EN | 0 | 0 hata, 0 uyarı (23 dosya) |
| kontrast.mjs (marka-smc) | 0/300 | 0/300 |
| alias-fark | 16 | 16 |
| `node --check assets/*.js` | — | 24/24 |
| `confirm(` / `alert(` / `prompt(`, `style=`, satır içi `<script>`, yeni dış adres (eklenen satırlar) | 0 | 0 / 0 / 0 / 0 (eklenen 7 dış adresin hepsi main'de zaten var) |
| `?v=f7` kalan | — | 0 |
| form-worker testleri | 939/940 | 939/940 (yalnız bilinen oynak cms testi) |
| sayfa-denetim (8 sayfa, `#ornek`, `--hazir main --tema acik,koyu --kati --uygulama`) | 745 hata, 70 uyarı | 671 hata, 69 uyarı (her sayfada ≤ main) |

Tek düşen test bilinen oynak `cms.test.mjs` "önden hazırlama: yuvadan 3 saat önce" (main'de de düşüyor). Bu dalın bilerek değiştirdiği yapıya bağlı 4 test beklentisi aynı dalda güncellendi:

- `smc-admin-sil-ban.test.mjs`: ray 31 sayfada `calisma` [/genel-bakis, /hesap/gecmis], `olustur` 7 öğe (`/seo-analizi` ile biter), `otomasyon` 3, `marka` [/hesap/kurulum, /hesap/baglantilar]; `.st-teklif-kart` 0.
- `smc-admin.test.mjs`: Yönetim ekleyen kalıp yalnız `ust-hesap.js`'te.
- `studyo-araclar.test.mjs`: dil bağlantısı kullanıcı menüsünde (`data-sabit`); kırıntı yok, `aria-current` 1.

#### Sayfa denetimi: dal ve main

| Sayfa | main (hata / uyarı) | dal (hata / uyarı) |
|---|---|---|
| genel-bakis | 60 / 0 | 56 / 0 |
| video | 114 / 20 | 110 / 20 |
| yayin-kuyrugu | 153 / 0 | 128 / 0 |
| fiyatlar | 97 / 10 | 97 / 10 |
| hesap/ayarlar | 65 / 0 | 56 / 0 (düzeltmeden sonra; ilk koşu 61) |
| hesap/giris | 107 / 19 | 85 / 18 |
| en/overview | 58 / 0 | 54 / 0 (temiz profil; ilk koşu 55) |
| 404 | 91 / 21 | 85 / 21 |

Kalan hataların hepsi main'de de var (taban): kit dışı Manrope ailesi, 11 px grup/“Menü” yazısı, `[data-ck-birincil]` işareti yok, 120 ms süre token'ı, çerez bandının odak örtmesi, uzun satır (`ch`). Dalda yeni çıkan iki bulgu:

- hesap/ayarlar 320/390 px: odaklanan "Profil" sekmesini `#hak-balon` örtüyordu. Neden: azaltılmış harekette süre 0 olsa da `visibility` 120 ms gecikmeyle kapanıyordu; yeni Ayarlar sekmeleri tam balonun altında. Düzeltme: `studyo.css` azaltılmış hareket bloğuna `.st-balon{transition:none}` (bu rapor commit'inde). Yeniden koşuda örtülü odak 0.
- en/overview 320 px: "açık ve koyu temada body zemini aynı". Aynı profille art arda koşudan kalan durum; temiz profille yeniden koşuda yok (54 hata, main 58).

### Açık maddeler

- T1 marka sesi tek düzenleyici: `/app/voice` alanları genişlerse yapılabilir.
- D13 kapsam ölçümü, D3 `smc-app.js` ve ölü CSS: ayrı ölü kod turu.
- SEO günlük hakkı (`seo_quota`) artık ayrı gösterilmiyor; çip gen kotasını gösteriyor. Kullanıcı SEO sınırına yalnız hata mesajıyla takılır.
- Oturumsuz ziyaretçi `hesap/*` kabuk sayfalarından (T12) giriş yerine kayıt sayfasına `?r=` ile gidiyor (plan böyle kabul ediyor, döngü yok).
- Boş kuyrukta ana düğme boş ekrandaki "Geçmişten seç"; üst çubuktaki "Gönderi ekle" ikincil (yorum kararı; `gecmisSec` akışı aynı).
- Logo artık oturum gerektiren `/genel-bakis`'e gidiyor; oturumu olmayanı kapı yönlendiriyor.

### ONAY LİSTESİ (Berkay)

Yeni / değişen metinler (TR / EN):

- 10 giriş sayfası sol panel (M19): "Taslağı onayla, planla — yayın kuyruğu yakında" → "Taslağı onayla, planla" / "Approve a draft and plan it — publishing queue coming soon" → "Approve a draft and plan it".
- giris, sifre-unuttum, sifre-yenile, eposta-dogrula ve EN eşleri (M20): "Pexels’ten ücretsiz görsellerle zenginleştir (Pro)" → "… (denemede 1 görsel; Pro’da sınırsız)" / "Enrich them with free images from Pexels (Pro)" → "… (1 trial image; unlimited on Pro)" (kayıt sayfasıyla aynı).
- Giriş, fiyat ve yasal sayfalar altbilgisi: "English" / "Türkçe" bağlantısı (üst çubuktaki "EN" / "TR" yerine); tema radyo grubu "Açık / Koyu / Sistem" / "Light / Dark / System" (üst çubuktaki tema düğmesi yerine).
- 404 altbilgi (yalnız TR sayfa): "KVKK privacy notice" ve "Terms of Service" yerine tek "English" (/en/overview).
- Ray grup başlığı: yeni "Çalışma alanı" / "Workspace" (Genel bakış + İçerik geçmişi).
- Kullanıcı menüsü: "Hesap ayarları" → "Ayarlar" / "Account settings" → "Settings"; menüde "Teklif al" / "Get a quote" (çubuktan taşındı), "English" / "Türkçe" (çubuktan taşındı), yalnız admin için "Yönetim" / "Admin" (raydan taşındı).
- fiyatlar / en/pricing menüsü: Hesap, Bağlı hesaplar, İçerik geçmişi, Stüdyo kalktı; Ayarlar, Teklif al ve yasal satır (Koşullar, Gizlilik, Teslimat ve İade, Mesafeli Satış / Terms, Privacy, Delivery & Refunds, Distance Sales; video sayfasındakiyle birebir) eklendi.
- E-posta doğrulama notu: "Hesap sayfasına git" → "Ayarlar sayfasına git" / "Go to your Account page" → "Go to Settings".
- Ayarlar sekmeleri (T9): "Profil · Plan ve kullanım · Görünüm · Veriler" / "Profile · Plan and usage · Appearance · Data" (liste aria-label "Ayarlar" / "Settings"); Plan sekmesi: "Plan ve haklar" (h2), "Yükleniyor…" (gizli), "Planları gör" / "Plan and allowance", "Loading…", "See plans"; Görünüm sekmesi: "Tema" (h2) "Açık · Koyu · Sistem" / "Theme" "Light · Dark · System".
- Ayarlar ses hakkı satırı (yalnız sunucu verirse): "Seslendirme hakkı · {k}/{l} kaldı · +{e} ek hak · Planınıza dahil değil" / "Voiceover credits · {k}/{l} left · +{e} extra · Not included in your plan".
- Hesap sayfalarında menü plan metni (S4): "Pro" → "Pro plan", "Demo · N gün kaldı" → "Demo plan · N gün deneme kaldı", "Deneme bitti — plan için iletişime geç" → "Deneme süresi bitti" / "Pro" → "… plan", "Demo · N days left" → "N trial days left", "Trial ended — contact us for a plan" → "Trial ended".
- Kapalı ekran `h2#h-kapali` (M24; chatbot, genel bakış, ayarlar, geçmiş, kurulum, bağlantılar, otomatik blog, TR'de ayrıca admin): "Şu an ulaşılamıyor. Biraz sonra yeniden dene." / "Unavailable right now. Please try again shortly." (otomatik blogda önce "Hesaplar henüz açılmadı" / "Accounts are not open yet").
- Bağlantılar açıklaması (M12): "Otomatik paylaşım Pro planda;" çıkarıldı → "…otomatik paylaşılır. Bağlantıyı istediğin an kaldırırsın." / "Auto-sharing is on the Pro plan;" çıkarıldı → "…shared automatically. You can remove a connection at any time."
- Genel bakış girişi: "Son taslakların, planındaki hakların ve bağlı hesapların tek yerde." → "Son taslakların ve bağlı hesapların tek yerde." / "Your latest drafts, plan allowance and connected accounts in one place." → "Your latest drafts and connected accounts in one place."
- Hak çipi balonu (yeni satırlar): "LinkedIn+Blog: K/N kaldı" / "Video+Görsel: K/N kaldı" / "Bu ay: K/N seslendirme hakkı" — "LinkedIn+Blog: K/N left" / "Video+Visual: K/N left" / "This month: K/N voice-over credits". Bilinmeyen durumda (plan anon değilse) aylık metin: "Her üretim 1 hak kullanır; hak ayın ilk günü yenilenir." ve sözlükteki EN karşılığı.
- Otomatik blog giriş paragrafı (M10): "Pro ve Enterprise planlarda;" parçası kalktı → "… ya da yayınlanır. Anahtarın şifreli saklanır." / "… or published. Your key is stored encrypted."

Kaldırılan metinler (TR / EN):

- Giriş sayfaları alt geçiş: "Planları gör" / "See plans"; giriş sayfaları altbilgisinde ikinci "Planlar" / "Plans" (üst çubuktaki kalıyor).
- Kayıt sayfası: "14 günlük ücretsiz denemede neler var" ve üç maddesi ("4 LinkedIn ve blog taslağı", "1 video ve görsel taslağı", "1 marka sesi; taslakların 3 gün hesabındaki geçmişte saklanır") + "Planları karşılaştır" / "What the 14-day free trial includes", üç madde, "Compare plans".
- Ray teklif kartı: "Ekiple çalışmak ister misin?… Teklif al" / "Working with a team?… Get a quote".
- Kırıntı (ör. "Stüdyo / Kısa video" / "Studio / Short video").
- Genel bakış "Hızlı oluştur" / "Quick create" bölümü; "Plan ve haklar" + "Planları gör" (#gb-kota) / "Plan and allowance" + "See plans".
- Kapılı sayfalarda misafir "Giriş yap" / "Kayıt ol" (çubuk ve menü) / "Log in" / "Sign up"; `#uy-kart` "14 gün ücretsiz dene" / "14-day free trial" kartı; kuyruk `#kq-misafir` paneli; yerel örnek durum "Giriş gerekli (401)" / "Sign-in needed (401)".
- Mobil sekme çubuğu: LinkedIn, Video, Görsel, Blog / LinkedIn, Video, Images, Blog (yalnız "Menü" / "Menu" kaldı).
- Ray: "Hesap" / "Account" grup başlığı, "Ayarlar" / "Settings" bağlantısı, "Yönetim" / "Admin" (menüye taşındı).
- Ayarlar: "Marka sesini düzenle" / "Edit brand voice"; ikinci "Çıkış yap" / "Log out".
- Geçmiş: "JSON olarak indir" / "Download as JSON" (Ayarlar > Veriler'de duruyor).
- Bağlantılar: "Otomatik blog / Pro ve Enterprise planlarda: web siteni bağla; seçtiğin sıklıkta blog yazısı hazırlanıp sitene gönderilsin. / Otomatik bloga git" / "Blog autopilot / On the Pro and Enterprise plans: connect your website and blog posts are prepared and sent to it at the frequency you choose. / Go to blog autopilot".
- Hesap sayfaları plan rozeti altındaki ek "Teklif al" / "Get a quote" (menüdeki kalıyor).
- SEO analizi `#sa-hak`: "Bugün N analizden K hakkın kaldı." / "Bugünkü N analiz hakkının hepsini kullandın; yarın yenilenir." / "Analiz için giriş yap." / "Oturumun kapanmış; yeniden giriş yap." / "Deneme süren bitti." / "Hesap sayfası" — "You have K of N analyses left today." / "You’ve used all N analyses for today; they renew tomorrow." / "Sign in to run an analysis." / "Your session has ended; sign in again." / "Your trial has ended." / "Account page".
- Otomatik blog özeti: "Bu ay kullanılan blog hakkı" + "X / Y" çubuğu / "Planında blog yazısı yok. Planları gör" — "Blog credits used this month" + "X / Y" / "Your plan has no blog posts. See plans".
- 12 stüdyo sayfası: `#d-hata` "Beklemek istemezsen ekipten teklif alabilirsin." / "If you’d rather not wait, you can get a quote from the team."; teklif diyaloğu "Formu gönderirsin; konu metnin forma eklenmez." / "You send the form; your topic text is not attached."; gizli calendly "Yazmak yerine konuşmak istersen: görüşme saati seç (yeni sekme)" / "Prefer to talk instead of writing? pick a time (new tab)".
- Sınır duvarı: anonim / IP duvar metinleri (anon/ip kapsamı gelirse "user" duvarı çıkar).
- Yayın kuyruğu: h1 yanındaki "Pro" / "Pro" rozeti; "Pro ve Enterprise planlarında var. Planları karşılaştır" / "Available on Pro and Enterprise plans. Compare plans".
- Chatbot kota kartı: "Planlar" / "Plans" düğmesi (uyarı metni kalıyor).

Görünüm ve davranış:

- Logo (kabuk 17 TR + 16 EN sayfa, yasal sayfalar, 404) ve 404 "Stüdyo’ya dön" / "Back to the Studio": metin aynı, hedef `/genel-bakis` / `/en/overview` (önce `/`, `/en/`).
- "SEO analizi" / "SEO analysis" Marka grubundan Oluştur grubuna taşındı.
- Yayın kuyruğu boşken: üst çubuktaki "Geçmişten seç" / "Pick from history" çizilmiyor (boş ekrandaki aynı düğme ve `gecmisSec` kalıyor); "Gönderi ekle" / "Add post" ikincil görünümde.
- SEO analizi sonuç gelince "SEO analizini başlat" / "Start SEO analysis" ikincil görünüme geçiyor; "Blog yazısına dönüştür" tek ana düğme.
- Ayarlar sekmeli: `?sekme=profil|plan|gorunum|veriler`, `#sil` Veriler'i açar.
- Kuyruk 401'de giriş sayfasına `?r=` ile yönlenir; kabuk sayfalarında oturumsuz ziyaretçi kayda yönlenir (T12).
- Görsel sayfası (≤400 px): arkadaki iki örnek kart biraz daha az eğik, 320 px'te yatay kaydırma yok.
- Hak balonu (azaltılmış hareket tercihi açıkken): odak ya da fare ayrılınca hemen kapanıyor (önce 120 ms gecikmeyle). Metin aynı.

## Faz 5 — Birincil eylem, yoğunluk, komut paleti (2026-12-08, #778)

### Önce / sonra
| Ölçüm | main 1f424503 | #778 |
|---|---|---|
| Tek birincil eylemli rota (390/860/1280) | 0/33 | 25/33 |
| Birincil 1280x800 ve 1440x900 ilk ekranda | — | 25/25 |
| Kuyruk satırı (Sık) | 44 px, 8 satır | 32 px, 10 satır |
| Geçmiş kartı (Sık) | 139–205 px | 111–159 px |
| Komut paleti | yok | Ctrl+K / ⌘K / "/", 3 grup 21 öğe, TR+EN |
| sayfa-denetim video / kuyruk / fiyatlar | 107 / 135 / 97 | 100 / 123 / 87 |

Rahat (varsayılan) modda kutu farkı 0 (genel-bakis, yayin-kuyrugu, gecmis). Dokunmatikte satır 44 px kalır.

### Kapılar
node --check temiz · style=/satır içi script/yeni dış URL/confirm 0 · lint TR 31 (main ile aynı, +2 izinli palet yorumu), EN 0 · kontrast 0/300 · taşma 320/390 0 · konsol yalnız yerel /gen/quota CORS (iki tarafta aynı) · form-worker 940/940 (?v sabit testi güncellendi).

### Açık maddeler
- Birincilsiz 8 rota: genel-bakis/overview, baglantilar/connections (tek eylem Meta "bağla", App Review sürerken işaretlenmedi), gecmis/history, ayarlar/settings (doğal birincil yok).
- chatbot 1280x800 ilk ziyarette "Gönder"in alt yarısını kit çerez sekmesi örtüyor (kit salt okunur; onaydan sonra kalkar).
- admin tablosu örnek satır olmadığı için yoğunlukta ölçülemedi.
- blog-otomatik "Şimdi paylaş" (yakın yazı satırı) btn-ana → btn-cizgi; onaydaki "Evet, şimdi paylaş" birincil kaldı (WordPress akışı).

### ONAY LİSTESİ (Berkay)
1. C-2 gerekçeleri: "Önce taslağa metin yaz; karusel ve video bu metinden oluşturulur." · "Yalnız son mesajın düğmeleri çalışır." · "Önce “{alan}” seçimini yap." · "Zaten en üstte/en altta." · "Son öğe silinemez; en az bir tane kalmalı." · "Zaten ilk/son sıradasın." (EN karşılıklarıyla)
2. "Önceki istek sürüyor." · "Listede en çok {n} öğe olabilir; yenisini eklemek için birini silin."
3. Yoğunluk / Rahat / Sık (Density / Comfortable / Compact) · "Tamamını göster"
4. Hak: "Bu ay hakkınız bitti." · "Planları gör"
5. blog-otomatik: "Şimdi bir yazı yaz" · "Evet, şimdi paylaş" · "Zamanı kaydet" · "Kaydet" · "Kaydediliyor…" · "Planında haftada en çok {n} yazı var." · "Günde 1 yazı yalnız Enterprise planda."
6. Chatbot: "Planında en çok {n} bot" · "Deneme süren bitti; bot şu an kapalı." · "Botu geri aç"
7. Komut paleti: "Komut paleti" · "Sayfa ya da eylem ara…" · "↑↓ seç · Enter aç · Esc kapat" · Buradasınız / Sayfalar / Eylemler · "Birincil eyleme git" · Tema · Yoğunluk · Dil · "Eşleşen sonuç yok."
8. Öneri: genel-bakis'e "Yeni içerik oluştur" birincil eylemi eklensin mi?

Canlı ?v (Faz 5 sonrası): studyo.css/panel.css/theme.js/ust-hesap/kabuk/hak-cip/araclar/linkedin f10 · kurgu/blog/studyo-hesap.css/kuyruk.css/smc-admin.css f9 · smc-hesap.js f12 · palet.js yeni.

## Faz 6 — Erişilebilirlik, odak ve klavye (2026-12-08)

### Yapılanlar
- 27 sayfada "İçeriğe geç / Skip to content" ilk Tab durağı; Enter içeriğe götürür (404 dahil, admin hariç).
- Odak halkası tek token: açık #1d4ed8 (6.0–6.7:1), koyu `--sahne-odak` #8ab4f8 (8.5–9.3:1). Video/görsel/giriş sayfalarındaki amber halkalar kaldırıldı.
- Kenar çubuğu düğmesi (#pn-menu) Enter ile açılır, aria-expanded senkron.
- Esc zinciri: açık katman kapanır, odak tetikleyiciye döner; yazma alanındayken grup kapanmaz.
- Sekme listeleri ok tuşlu (chatbot 5, Ayarlar 4, kuyruk Liste/Takvim); seçili durum senkron.
- smc-admin onay diyaloğu: ilk odak güvenli seçenekte (Vazgeç).
- Yeniden çizimde odak body'ye düşmez (yenileOdak); textarea'dan odak çalınmaz.
- Sabit gönder çubuğu / çerez bandı altında kalan odak: scroll-padding (`--gonder-h`, `--cerez-h`); 374 px altında kuyruk üst satırı sarılır.

### Ölçüm (27 sayfa, main → dal)
| Ölçüt | main | dal |
|---|---|---|
| İlk Tab = skip link | 0/27 | 27/27 |
| 60 Tab: body'de / halkasız adım | var | 0 / 0 |
| Tamamen gizli odak (index/blog/görsel) | 2/1/2 | 0 |
| Taşma 320/390, konsol | 0 | 0 |
| sayfa-denetim hata: genel-bakis/video/kuyruk/ayarlar/giris/overview/404 | 56/100/132/57/85/55/85 | 52/86/126/53/69/51/59 |

Rahat modda piksel farkı yok (16 sayfa, 1280/390; gecmis'te 1 px gürültü).

### Kapılar
node --check temiz · style=/satır içi script/yeni dış URL/confirm 0 · ham hex 0 · lint TR main ile aynı, EN 0 · kontrast 0/300 · pozitif tabindex 0 · form-worker 940/940 (?v sabit testi güncellendi) · Meta App Review akışları (IG/TikTok yayınla, bağla, IG_ONIZLEME, gecmisSec) değişmedi.

### Açık maddeler
- `ck-ana` eklenmedi (kit salt okunur; `.ck-ana` grid-area dayatıyor).
- hesap/giris "Planlar" odak kontrastı 1.92:1 denetçi yanlış ölçümü (main 1.59:1).
- Admin sayfası yalnız TR; skip link yok (yerelde ölçülemiyor).
- Hak balonu Esc ile kapanmıyor (Faz 10 Esc maddesiyle birlikte).

### ONAY LİSTESİ (Berkay)
1. 404: "İçeriğe geç" / "Skip to content"
2. smc-admin onay diyalogları (sayfa TR; EN öneri): "Form kaydı silinsin mi?" (Delete this form entry?) · "Bu işlem geri alınamaz." (This cannot be undone.) · "Şifre yenileme e-postası gönderilsin mi?" (Send a password reset email?) · Gönder · "Hesap açılsın mı?" / Hesabı aç · "Hesap kapatılsın mı?" "…Açık oturumları sonlanır ve giriş yapamaz; veriler durur." / Hesabı kapat · "IP yasaklansın mı?" "…son IP adresinden giriş, kayıt ve üretim engellenir." / IP yasakla · "Hesap silinsin mi?" / Sil · "IP yasağı kaldırılsın mı?" / Kaldır · Vazgeç

Canlı ?v (Faz 6 sonrası): studyo.css/panel.css/theme.js/ust-hesap/kabuk/hak-cip/linkedin/kuyruk.js/palet/panel.js/cms f11 · smc-hesap.js f13 · seo-analiz f12 · chatbot/auth/gorsel/kuyruk.css/kurgu/smc-hesap.css/smc-admin.css f10 · tokens/video.css f9 · smc-admin.js a24 · smc-app.css f1.

## Faz 7 — Mobil 390, taşma, metin aralığı, dokunma hedefleri (2026-12-08)

### Yapılanlar
- tokens: `--hedef` (fare 24 / dokunmatik 44), `--hedef-pay`, `--dokunma-satir` (48, sık 44); 44 px kuralı yalnız `@media (pointer:coarse)`.
- Kabuk: skip link, logo, hak hapı (sarılır, kırpılmaz), sekme maskesi, çerez bandı 56 px, alt çubuk öğeleri 55 px.
- Katmansız `dialog{width:min(...)}` kitin `.ck-modal` alt sayfasını eziyordu; `dialog:not(.ck-modal)` ile düzeltildi; onay diyaloğu ≤560'ta alttan açılır.
- Kullanıcı menüsü ve açılırlar kenarlardan 12 px; palet ≤560'ta tam genişlik alt sayfa.
- ≤560 tablolar kart: fiyat `pl-tablo`, seo `sa-tablo`, admin tablosu, kvkk/privacy 3 tablo (`data-etiket` = mevcut başlık metni).
- Kesilen metne title (`ckKesik`); geçmiş `metin.kisa` clamp kaldırıldı; kuyruk kq-kanal/kq-ozet, chatbot sayaç/cb-kota-ad sarılır.
- Gönderim çubuğu IntersectionObserver ile sabit; hesap düğmeleri 36 → 44 (dokunmatik).

### Ölçüm (30 sayfa, 5 genişlik × 2 tema, main → dal)
| Ölçüt | main | dal |
|---|---|---|
| Dokunmatik <44 (blok) | 641 | 0 |
| İnce imleç <24 | 2 | 0 |
| Metin aralığı kırpılma / örtüşme | 23 / 3 | 0 / 0 |
| ≤560 tablo kart değil | 15 | 0 |
| Onay diyaloğu alttan değil | 9 | 0 |
| Menü/palet kenar | 120 | 0 |
| Taşma, %200 yakınlaştırma, stres taşması, konsol | 0 | 0 |
| sayfa-denetim Faz 7 kategorileri (dar ekran/tablo satırı/kaba/metin aralığı/taşma) | 24/8/72/44/10 | 0 |

1280 rahat modda fark: fiyatlar/yasal/giriş %0; çoğu sayfa ≤%0,16 (hak rozeti); chatbot %1,9 (kota özeti 4 px; görsel bozulma yok).

### Kapılar
node --check temiz · style=/satır içi script/yeni dış URL/confirm 0 · ham hex 0 · lint TR main ile aynı hata (32), +1 izin (`.st-gonder[data-ck-sabit]` !important) · EN 0 · kontrast 0/300 · form-worker 940/940 (?v sabit testi güncellendi) · Meta App Review akışları (IG/TikTok yayınla, bağla, IG_ONIZLEME, gecmisSec) yalnız boyut/yerleşim değişti, davranış aynı.

### Açık maddeler
- Satır içi bağlantılar <44: 118 (WCAG 2.5.8 satır içi istisnası).
- Stres testinde 4 title'sız kesik (plan etiketi rozetine uzun metin yazılması; yanlış pozitif).
- Kit tipografisi (Manrope 800, ölçek dışı boylar), 120 ms süre tokenı, `data-ck-birincil` → Faz 8/9.

### ONAY LİSTESİ (Berkay)
(boş — yeni görünür metin yok)

Canlı ?v (Faz 7 sonrası): studyo.css/panel.css/theme.js/ust-hesap/kabuk/kuyruk.js f12 · hak-cip/linkedin.js/palet/cms.js/chatbot/auth/gorsel/kuyruk.css/smc-hesap.css/smc-admin.css/cms.css/seo-analiz.css f11 · smc-hesap.js/seo-analiz.js f13 · tokens/video.css/studyo-hesap.css/fiyat-plan.css/studyo-blog.css f10 · araclar.css/linkedin.css f9 · smc-admin.js a25 · smc-app.css f2.

## Faz 8 — Görsel hiyerarşi ve tutarlılık (2026-12-08)

### Yapılanlar
- Tek yazı ölçeği (`--ck-fs-*`) ve 4 px ızgarasında satır yüksekliği; ölçek dışı boylar kaldırıldı.
- Her sayfada tek h1 (admin `h2#h-yok` → h1) ve tek birincil düğme; panel.js birincil seçimi `.btn-ink`'i saymaz, "Planları gör" / "Stüdyo’da aç" `data-birincil`.
- Ortak 20 px rozet kalıbı (`rozet rozet-ok|notr|bilgi|sayi`); chatbot kaynak rozetleri ve okunmamış sayacı bu kalıba geçti, listeler `div.rows role=list`.
- Uyarı/hata tonları amberden ayrıştı: warn açık #a3250a / koyu #ff6f57, danger açık #b0163c / koyu #ff8aa3 (amber farkı 30,5° / 32,5°).
- Kolon alt hizası eşitlendi; daralan menüde marka/ikon kayması yok (`--ikon-s`).
- Onar: kuyruk satır ızgarası (çift kenarlık), chatbot eşit kolonlu segment, video `#oran-secim small` sarılır, smc-hesap gc-yer/gc-yazi her genişlikte büyür.

### Ölçüm (30 sayfa, 5 genişlik × 2 tema, main → dal)
| Ölçüt | main | dal |
|---|---|---|
| Ölçek dışı yazı boyu | 161 | 0 |
| 4 px dışı satır yüksekliği | 162 | 0 |
| h1 ≠ 1 | 24 | 0 |
| Birincil ≠ 1 | 69 | 0 |
| Rozet boyu sapması | 54 | 0 |
| Kolon alt farkı | 15 | 0 |
| warn–amber < 30° | 162 | 0 |
| Marka x kayması | 21 | 0 |
| Taşma, dokunma hedefi, konsol | 0 | 0 |

sayfa-denetim: her sayfada dal main'den iyi (ör. yayin-kuyrugu 54 → 33).

### Kapılar
node --check temiz · style=/satır içi script/yeni dış URL/confirm 0 · ham hex 0 · lint TR 32/1 (main ile aynı) · EN 0/0 · kontrast 0/300 · form-worker 940/940 (seo.test CPU süre testi bir kez takıldı, tek başına 16/16; dosya değişmedi; ?v sabit testi güncellendi) · Meta App Review akışları (IG/TikTok yayınla, bağla, IG_ONIZLEME, gecmisSec) davranış aynı.

### Açık maddeler
- gecmis km-* önizlemesi bilinçli kesik ("Tamamını göster" var); km-8 yüksekliği 156 → 176 (`--olcu` 70ch).
- chatbot Kaydet değişiklik yokken etkin; basınca istek atmaz, yalnız "kaydedildi" yazar.
- 80ch uyarıları ch birimi ölçüm yanılgısı; 404 `p.yasal-sirket` 178 karakter (eski).
- 120 ms süre tokenı → Faz 9. Bilinen sapmalar: giriş btn-cizgi uygulanmadı; geçmişte "Yeni içerik" bağlantısı yok; fiyatlar ilk tablo satırı ilk ekranın altında.

### ONAY LİSTESİ (Berkay)
(boş — yeni görünür metin yok)

Canlı ?v (Faz 8 sonrası): panel.css/studyo.css/theme.js/ust-hesap/kuyruk.js f13 · seo-analiz.js/smc-hesap.js f14 · chatbot/cms/seo-analiz.css/smc-hesap.css/auth/gorsel/kabuk.js/kuyruk.css f12 · tokens/fiyat-plan.css/blog.css/hesap.css/linkedin.js/video.css/hak-cip f11 · araclar.css+js/kurgu.js/linkedin.css f10 · smc-app.css f3.

## Faz 9 — Performans (2026-12-08)

### Yapılanlar
- Çerez bandı ilk karede: bant kuralları panel.css'ten yeni `boot.css` (f1) dosyasına taşındı; panel.js statik ve erken yükleniyor (preload). Bant artık FCP'den 0,5–1,5 sn sonra değil, ilk boyamada çiziliyor.
- Kurgu CSS bloğu (~48,6 K) studyo.css'ten `studyo-kurgu.css` (f1) dosyasına alındı; yalnız video/gorsel/en-video/en-visual yüklüyor. studyo.css 137 → 91 KB.
- Kesin ölü CSS silindi (~190 kural; studyo, smc-app, auth, hesap, linkedin, araclar, kuyruk, panel). Silinen seçiciler TR+EN HTML/JS'de arandı, kullanılan yok.
- JS ≤2000 satır: studyo-kurgu.js 2884 → 1977 (+ `studyo-kurgu-ses.js`, `studyo-kurgu-ek.js`), studyo-kuyruk.js 2081 → 1854 (+ `studyo-kuyruk-ornek.js`).
- JS ile çizilen bölgelere mevcut "Yükleniyor…" yer tutucuları; `--ff-acilis` yedek yazı tipi; `data-ck-perf` işaretleri; `performance.mark('panel-hazir')` + `pn-hazir` sınıfı.
- chatbot.js / studyo-kabuk.js beforeunload örnek modunda atlanıyor; örnek mod bandı HTML okunur okunmaz açılıyor (admin CLS 0.1149 → 0).

### Ölçüm (390 px, Slow 4G, CPU 4×, 5 tekrar; main → dal, sıkıştırmasız yerel sunucu)
| Sayfa | LCP medyan | INP medyan | INP maks | CLS |
|---|---|---|---|---|
| video | 5456 → 3684 | 72 → 56 | 96 → 112 | 0 |
| index | 5380 → 3648 | 72 → 32 | 80 → 40 | 0 |
| seo-analizi | 3948 → 3388 | 40 → 40 | 48 → 40 | 0 |
| gorsel | 5448 → 3880 | 56 → 40 | 112 → 72 | 0 |
| en/video | 5484 → 3828 | 88 → 56 | 200 → 112 | 0 |
| yayin-kuyrugu | 4944 → 3860 | 80 → 56 | 112 → 64 | 0 |
| hesap/admin | 5008 → 4448 | 72 → 40 | 88 → 64 | 0 |
| instagram | 5016 → 3716 | 72 → 72 | 104 → 120 | 0 |

gzip'li sunucuda dal LCP ~2,7–3,2 sn (canlı Cloudflare sıkıştırır). Uzun görev sayıları düştü (en/video 5 → 0, yayin-kuyrugu 5 → 0).

### Kapılar
node --check temiz · en büyük JS 1977 satır · style=/satır içi script/dış URL/confirm/ham hex 0 · lint TR 32/1, EN 34/1 (main ile aynı) · lint-test 9/0 · kontrast 0/300 · font 0 · alias-fark 121 → 117 · form-worker 940/940 · sayfa-denetim 15 sayfa taşma/<44 px/ölçek dışı/CLS 0, h1 = 1 · 268 ekran görüntüsünde kırık yok · Meta/TikTok düğmeleri (Yayınla, bağla, gecmisSec, IG_ONIZLEME) 104 karşılaştırmada aynı.

### Açık maddeler
- LCP ≤2000 tutmadı: LCP öğesi çerez bandı metni; ilk boyamayı render'ı bloklayan CSS zinciri belirliyor. Kalan yollar (satır içi kritik CSS → CSP gevşetme; kit/bilesenler.css'i taşıma → kit salt okunur) kurala takılıyor. Berkay kararı.
- alias-fark kalan 117 hata salt okunur `kit/panel/alias/alias-smc.css` gerektiriyor.
- hesap/giris CLS 0.2131 tabanda da var (Faz 10'da açılış ekranıyla birlikte bakılacak).
- `.kr-ikon-d.btn-kucuk` ikon 14 → 16 px (kural sırası; düğme boyu aynı).

### ONAY LİSTESİ (Berkay)
(boş — yeni görünür metin yok)

Canlı ?v (Faz 9 sonrası): seo-analiz.js/smc-hesap.js f15 · panel.css/panel.js/studyo.css/theme.js/kuyruk.js f14 · chatbot.js/auth.css/kabuk.js/kuyruk.css/ust-hesap f13 · chatbot.css/cms/seo-analiz.css/smc-admin.css/smc-hesap.css/blog.css/gorsel.css/hesap.css/linkedin.js/video.css/tokens/hak-cip f12 · fiyat-plan.css/palet/araclar.css+js/kurgu.js/linkedin.css f11 · blog.js f10 · smc-app.css f4 · smc-admin.js a27 · yeni boot.css/studyo-kurgu.css/kurgu-ses/kurgu-ek/kuyruk-ornek f1.

## Faz 10 — Odak, sekme INP, hata kodu, 320 px, açılış ekranı (2026-12-08)

Sales tur 28 (#767) karşılığı + Berkay'ın istediği açılış ekranı.

### Yapılanlar
- **Açılış ekranı:** kabuklu 31 sayfada tam ekran "Social Media Corner" + dönen halka + "Panel açılıyor" (EN "Opening panel…"). `boot.css`'te sabit, opak katman; içerik altında gizlenmez, LCP panel.js'e bağlanmaz. `panel.js` hazır olunca `html.pn-hazir` + `aria-busy=false`, 150 ms sonra `hidden`; JS gelmezse CSS `--acilis-guvenlik` 3,5 sn sonra kaldırır. prefers-reduced-motion'da dönmez, forced-colors destekli, tema renkleriyle; style=/satır içi script/ham hex yok. Başlık 32 px (400 px altında 24 px).
- **Odak:** `ckOdak.geriVer(tetik, adaylar)` — diyalog/balon kapanınca odak BODY'de kalmıyor; Hak balonu Esc ile kapanır.
- **Sekmeler:** seçim anında yazılır, içerik rAF + setTimeout ile çizilir, son tıklanan kazanır, DOM önbelleği (chatbot, smc-admin). Esc INP düşürüldü.
- **Hata:** `ckHata` 500 vb. → "(Kod: NNN)" + "Tekrar dene"; 400/401/403/404/422 tekrar düğmesi almaz (Sales tur 30 kararı). "Yeniden dene" metinleri "Tekrar dene"ye birleşti.
- **320 px taşma 0**, `--ck-r-*` yarıçap jetonlarına kısmi geçiş (--r- 233 → 161), karanlık tema `--focus #8ab4f8`, `--ok-soft #163a24`, kayıt/kurulum/chatbot kontrast.

### Ölçüm (390 px, Slow 4G, 4× CPU; LCP dal / main, ms)
| Sayfa | Dal | Main |
|---|---|---|
| genel-bakis | 4464 | 4480 |
| video | 3924 | 3972 |
| hesap/ayarlar | 4520 | 4472 |
| yayin-kuyrugu | 3820 | 3844 |
| hesap/admin | 4600 | 4524 |
| en/overview | 4488 | 4448 |
| hesap/giris | 3876 | 3848 |

Fark ±80 ms (gürültü): açılış ekranı LCP'yi kötüleştirmedi. INP medyan 24–80 ms, tek ölçüm >200 ms yok.

### Kapılar
node --check temiz · form-worker 940/940 · lint 32/1 (main ile aynı) · style=/confirm/alert/prompt/satır içi script 0 · kontrast 0 · 320 taşma 0 · CLS 0 · ?v yalnız değişen dosyalarda (pin testi güncel) · Meta/TikTok düğmeleri davranışı aynı.

### Açık maddeler
- LCP ≤2000: kritik CSS ayrımı CSP/kit kararı bekliyor (Berkay).
- 1280 sıcak önbellekte stüdyo CLS 0–0,099 (önceden var).
- alias-fark 103 (kit salt okunur).

### ONAY LİSTESİ (Berkay)
1. "Panel açılıyor" / "Opening panel…" (açılış ekranı)
2. "Social Media Corner" (marka, çevrilmez)
3. "Tekrar dene" / "Try again" (ust-hesap, cms; studyo-kuyruk ve seo-analiz'deki "Yeniden dene" yerine)
4. "(Kod: NNN)" / "(Code: NNN)"
5. "Test şu an çalışmadı." / "Test failed."
6. smc-hesap.js EN: "Something went wrong. Try again in a little while." · "We couldn’t process the request. Check what you entered and try again." · "The draft couldn’t be deleted and is back in the list."
7. studyo-linkedin.js: "Dosya hazırlanamadı. Tekrar dene; olmazsa medyayı kaldırıp yeniden ekle." / "The file couldn’t be prepared. Try again; if it still fails, remove the media and attach it again."
8. studyo-linkedin.js: "Dosya eklenemedi. Tekrar dene." / "The file couldn’t be added. Try again."

## Faz 11 — Kod bölme, gerçek diyaloglar, yönetim filtre gecikmesi, küçük engeller (2026-12-09)

Kaynak: Sales tur 29 (#772).

### Yapılanlar
- **Kod bölme:** 6 yeni tembel modül eklendi: `hesap-ayar.js`, `hesap-giris.js`, `hesap-kurulum.js`, `kurgu-degis.js`, `kurgu-ses-ui.js`, `palet-veri.js`. Her biri gerektiğinde tek istekle yüklenir. Yükleme başarısız olursa "Bu bölüm yüklenemedi. (Kod: module_load)" ve "Tekrar dene" çıkar; tekrar denemesi önbelleği atlar (`&r=n`).
- **Ortak yardımcılar (`panel.js`):** `ckDiyalog`, `ckKilit`, `ckErtele`, `ckModulHata`, `--toast-h` ölçümü.
- **Gerçek diyaloglar (`<dialog>`):** Yönetim "Plan ata" ve "Ek hak", cms "Şimdi paylaş" ve "Yazı atla" onayları, LinkedIn dosya silme. Hepsinde odak tuzağı, inert arka plan, Esc, Vazgeç ve odak dönüşü var. 390 px'te alt sayfa, 1280 px'te ortada açılır.
- **Yönetim filtre/sekme gecikmesi:** 10 hızlı tıklamada çizim sayısı 3'ten 1'e indi, `aria-busy` işaretleniyor, fazladan istek kalktı. Sekme geçişinde INP yaklaşık 184 ms'den 48 ms'ye düştü.
- **Küçük engeller:**
  - `--disabled-alan` (açık #ebebef, koyu #0c0c0e, kesikli kenar)
  - toast ile çerez bandı artık çakışmıyor (48 px → 0 px)
  - 768–1023 px arasında container query ile 2 sütun
  - tooltip taşması 0

### Ölçüm (390 px, 5 tekrar medyanı, iki sıra)
- LCP farkı (dal − main):
  - genel: −56 / +108
  - video: −24 / −16
  - kuyruk: −20 / −12
  - ayarlar: +52 / +52
- Hepsi +150 ms kuralının içinde.
- CLS 0 / 0.
- Kullanılmayan JS (main → dal):

  | Sayfa | Main | Dal |
  |---|---|---|
  | genel-bakis | %48,6 (255 KB) | %47,1 (225 KB) |
  | video | %59,3 (559 KB) | %56,4 (505 KB) |
  | ayarlar | %48,7 (255 KB) | %46,6 (233 KB) |
  | kuyruk | %59,8 (394 KB) | %60,2 (382 KB) |

  Kuyrukta oran 0,4 puan arttı, ama kullanılmayan miktar 5 KB azaldı.
- ≤%35 hedefine ulaşılamıyor: kit salt okunur ve Meta incelemesi nedeniyle kilitli kod var.

### Kapılar
- lint 32/1/13 (main ile aynı)
- testler 940/940
- sayfa denetimi 11 sayfada main ile aynı
- `confirm(` / `style=` / ham hex / yeni dış adres yok
- CSP ve kit değişmedi

### Kapsam dışı / açık
- 7 smc-tema yazıcısı ckTema'ya taşınmadı.
- video@320'de `st-yuzey` taşması (main'de de var).
- Denetçinin cms "birincil" sonucu headless sekme gizlenmesinden kaynaklanıyor; düzeltme kitte, `bringToFront` ile yapılmalı.
- Komut paleti hatası her basışta ayrı toast açıyor; birleştirilebilir.
- Meta App Review akışları (IG/TikTok yayınla/bağlan, IG_ONIZLEME, gecmisSec, TikTok) değişmedi.

### ONAY LİSTESİ (TR / EN)
1. "Bu bölüm yüklenemedi." / "This section couldn't load." (+ " (Kod: module_load)") — panel.js, smc-hesap.js, palet.js
2. "Bu özellik planına dahil değil." / "This feature isn't included in your plan." — panel.js (ckKilit). "Planını yükselt" hedefi (Planlar sayfası mı, iletişim formu mu) Berkay'ın kararı.
3. "Komut paleti yüklenemedi." / "Command palette couldn't load." — ust-hesap.js
4. "Hesabına kaydedilemedi; bu tarayıcıda kaydedildi." / "Couldn't save to your account; saved in this browser." — smc-ses.js
5. "Dosya silinsin mi?" / "Delete the file?" — studyo-linkedin.js
6. "Şimdi paylaşılsın mı?" / "Post it now?" + "Evet, şimdi paylaş" / "Yes, publish now" — cms.js
7. "Yazı atlansın mı?" / "Skip this post?" + "Evet, atla" / "Yes, skip" — cms.js
8. "Vazgeç" / "Cancel" (diyalog iptal) — cms.js

## Faz 12 — Hata metinleri, yönetimde parçalı çizim, silme durumları, Esc ve palet (2026-12-09)

Kaynak: Sales tur 30 (#777).

### Yapılanlar
- **Yönetim tablosu parçalı çiziliyor.** Kullanıcı ve mesaj listeleri parça parça ekrana basılıyor. Satır sayısı ekran okuyucuya bildiriliyor ("{n} kullanıcı gösteriliyor.").
- **Hata metinleri (`ckHata`).** 401, 422 ve 429 için ayrı metin var. 429'da ve düz 401'de "Tekrar dene" düğmesi çıkmıyor. Ağ hatasında "Bağlantını kontrol edip yeniden dene." çıkıyor.
- **Meşgul durumları.** Silme, iptal ve reddetme düğmeleri işlem sürerken "Siliniyor…", "İptal ediliyor…" (yalnız ekran okuyucu) ve "Reddediliyor…" gösteriyor. Çift tıklama engelli.
- **Esc kaydırma sıçraması giderildi.** Diyalog veya menü kapanınca sayfa yerinde kalıyor.
- **Palet önyüklemesi.** 404 gelirse `link` kaldırılıyor, konsolda tekrar eden hata kalmıyor.
- **`?v` güncellemeleri.** 19 varlık bir sonraki sürüme geçti; pin testi güncellendi.

### Kapılar
- lint: 32/1/13, main ile aynı.
- testler: 940/940 geçti. Workflow koşusunda zamanlamaya bağlı 2 test kırıldı; tek başına çalıştırınca geçtiler.
- LCP: en kötü sonuç +8 ms, +150 ms kuralının içinde.
- CLS: 0.
- sayfa denetimi: hesap-giris 17 → 7, öteki sayfalar main ile aynı.
- yasak kalıp: `confirm(` / `style=` / ham hex / yeni dış adres yok.
- CSP ve kit değişmedi.

### Kapsam dışı / açık
- Yönetimde N=500 satır ölçümü yapılmadı.
- Video sayfasında 10 koşunun 2'sinde INP 192 ve 240 ms çıktı; sonraki 20 koşuda tekrarlanmadı. Şüpheliler `panel.js:496` ve `ust-hesap.js:211/540`.
- `kullaniciTablo` satırları yerinde güncellerken bekleyen sekme bildirimi kaybolabilir.
- `seo-analiz.js:33` ve `kurgu-degis.js:141` istekleri iptal edilemiyor.
- alias-fark sayısı 120'den 121'e çıktı (`--basili-kay` eklendi). Kit salt okunur olduğu için kitte düzeltilemedi.
- Meta App Review akışları (IG/TikTok yayınla/bağlan, IG_ONIZLEME, gecmisSec, TikTok) değişmedi.

### ONAY LİSTESİ (TR / EN)
1. "Oturumun sona erdi. Yeniden giriş yap." / "Your session has ended. Log in again."
2. "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene." / "Too many attempts. Try again in a few minutes."
3. "Sunucu bu isteği geçersiz buldu. Girdiklerini kontrol edip yeniden dene." / "The server rejected this request. Check what you entered and try again."
4. "Siliniyor…" / "Deleting…"
5. "İptal ediliyor…" / "Cancelling…" (yalnız ekran okuyucu)
6. "Reddediliyor…" / "Rejecting…"
7. "Bağlantını kontrol edip yeniden dene." / "Check your connection and try again."
8. "{n} kullanıcı gösteriliyor." / "Showing {n} users."
9. "{n} mesaj gösteriliyor." / "Showing {n} messages."
- Not: Düz 401'de artık "Tekrar dene" düğmesi çıkmıyor.

## Faz 13 — Rakip Radarı (2026-12-09)

Kaynak: Sales Corner radar yapısı. Serper, arama API'si, ücretli servis ve cron'da LLM yok.

### Yapılanlar
- **Yeni sayfa.** `/rakip-radari` ve `/en/competitor-radar`. Menüde Otomasyon › Rakip Radarı (TR 16, EN 15 sayfa).
- **Plan sınırı sunucuda.** Basic (ve demo) 1 firma, Pro 5 firma. Enterprise için 5, `plan_limits.rakip_radar` ile değişebilir. Sınırda 403 dönüyor.
- **Blog/RSS otomatik taranıyor.** RSS, site haritası ve blog sayfası haftada bir taranıyor. Saatlik cron, syncDue'dan kalan bütçeyle çalışıyor: saatte en çok 3 firma, en çok 22 alt istek ve en çok 27 D1 sorgusu.
- **Instagram ve LinkedIn elle ekleniyor.** Gönderi bağlantı + metinle giriliyor. Kazıma yok.
- **"Benzerini oluştur".** Beğenilen kayıt görsel, blog, LinkedIn veya IG açıklama üreticisini doldurarak açıyor. Normal kota kullanılıyor (`smc-benzer`, 10 dk, beyaz liste, uzunluk kesme).
- **Genel bakışta radar kartı.** `#gb-radar` kartı son 7 günü gösteriyor.
- **Hesap silme.** Radar tablolarındaki kullanıcı satırları da siliniyor.
- **Göç `0029_radar.sql`.** Dört tablo: radar_firma, radar_durum, radar_blog, radar_kayit.
  - Tablo yoksa uçlar 503 `not_ready` döndürüyor ve radarTick sessiz kalıyor.
  - Göç uygulanmadı.

### Ölçüm
- **CPU (paketli worker).** En kötü durum ≈3,5 ms (sınır: ücretsiz planda 10 ms). Sınırlar: tarama başına 600 KB, tur başına 800 KB, 10 sn zaman aşımı.
- **LCP.** Gerileme ≤150 ms (genel-bakis +96 ms, gorsel +84 ms). INP 32–56 ms.

### Kapılar
- **Testler.** 981/981 geçti. Radar testleri 23/23, backend e2e 27/27, önyüz e2e 33/33.
- **Güvenlik.**
  - SSRF engelleri e2e ile denendi: IP, port, userinfo, yerel TLD, kendi alan adı ve yönlendirmeler.
  - XSS: yalnız textContent kullanılıyor.
  - Plan sınırı ve IDOR sunucuda uygulanıyor.
- **lint.** TR 57 = main, EN 0 = main (`--dil tr` ve `--dil en` ayrı koşuldu).
- **Görsel kontroller.** Taşma 0. Kontrast, font ve alias main ile aynı.
- **Yasak kalıp.** `confirm(`, `style=`, ham hex, satır içi betik ve yeni dış adres yok.
- **Değişmeyenler.** CSP, kit ve _headers.
- **Meta App Review akışları** (IG/TikTok, IG_ONIZLEME, gecmisSec) değişmedi.

### Kapsam dışı / açık
- Mutlak LCP 2000 ms'nin üstünde. Bu açık Faz 9'dan beri var (CSP/kit kararı).
- Worker'ın kendi workers.dev adresi SSRF engel listesinde yok. Riski düşük: istekler yalnız GET ve kimlik bilgisi taşımıyor.
- Örnek kipteki gönderi metninden uydurma istatistik çıkarıldı.
- **Berkay onayında.**
  - `0029` göçü uzak ortamda uygulanacak, ardından form-worker elle yayınlanacak.
  - ~~Fiyat kartına bir radar satırı eklenmesi öneriliyor.~~ Kapandı: Berkay, gerek yok (09.12).

### ONAY LİSTESİ (TR / EN)
Tam liste PR açıklamasında. Öne çıkanlar:
1. "Rakip Radarı" / "Competitor Radar" (menü, başlık, H1)
2. "Rakiplerinin blog yazılarını haftada bir tarar; Instagram ve LinkedIn gönderilerini elle eklersin." / "Scans your competitors' blogs once a week; you add Instagram and LinkedIn posts yourself."
3. "Rakip ekle" / "Add competitor"
4. "Gönderi ekle" / "Add post"
5. "Planındaki rakip sınırı doldu." / "Your plan's competitor limit is reached."
6. "Rakip Radarı hazırlanıyor; biraz sonra yeniden dene." / "Competitor Radar is being set up; try again shortly."
7. "Rakip Radarı · son 7 gün" / "Competitor Radar · last 7 days"
8. "Radara git" / "Open radar"
9. Tarama hata metinleri. Örnek: "Site 10 saniyede yanıt vermedi." / "The site didn't respond within 10 seconds."

## Faz sonu puanı (Faz 0–13, 2026-12-09)

Canlı main d466de66 (Faz 13 #791 sonrası). YARGIC 1.3.0, üç bağımsız yargıç: Y1 UX, Y2 görsel ve tipografi, Y3 genel.

### Puan

| Alan | Ortalama | Faz 0 | Faz 1 |
|---|---|---|---|
| **Genel** | **7,1** (106/15) | 4,5 | 5,3 |
| UX (#1–5) | 7,8 | 4,2 | 4,6 |
| **Görsel/tasarım (#6–10)** | **7,6** | 4,2 | 5,4 |
| Teknik (#11–15) | 5,8 | 5,0 | 5,8 |

Yargıç toplamları: 6,7 (101/15) / 7,3 (110/15) / 6,9 (104/15).

Medyan kuralı: her ölçütte üç yargıcın ortanca puanı alınır. Alan ortalamaları bu medyanlardan hesaplanır.

| # | Ölçüt | Y1 | Y2 | Y3 | Medyan | Faz 1 | Ana eksik |
|---|---|---|---|---|---|---|---|
| 1 | Bilgi mimarisi, menü adları | 9 | 9 | 8 | 9 | 3 | Hak çipi üç ayrı metinle çıkıyor; ad sözlüğü dosyası yok; "Rakip Radarı" büyük harfle yazılıyor |
| 2 | Ekran verimliliği | 8 | 8 | 7 | 8 | 3 | Radar listesi kartın yaklaşık %55'inde bitiyor (`rakip-radar.css:33` `--olcu`); 390'da çerez bandı birincili örtüyor; kota iki yerde |
| 3 | Üst bar, sol menü uyumu | 9 | 9 | 9 | 9 | 7 | ÖRNEK bandının yeri sayfaya göre değişiyor; kuyruk "Örnek durumlar" şeridi kesik; dar menünün yeniden yüklemede korunduğu ölçülmedi |
| 4 | Boş, yükleniyor, hata | 5 | 8 | 8 | 8 | 5 | 7 durumlu ekran matrisi yok; 422 sonrası değer koruma ve odak ölçülmedi; radar `#ornek` kipinde hiç istek atmıyor |
| 5 | Görev kolaylığı | 5 | 5 | 5 | 5 | 5 | **E2**: video "Açıklamayı kopyala" kapalı `details.st-acilir` içinde; radar "Benzerini" menüsünde odak ilk seçeneğe geçmiyor |
| 6 | Görsel hiyerarşi | 8 | 8 | 8 | 8 | 5 | index'te bazı birleşimlerde dolgulu birincil 0; radarda kart içinde kart; amber vurgu izinli rollerin dışında |
| 7 | Tipografi | 8 | 8 | 7 | 8 | 7 | Manrope kit dışı (her sayfada HATA); latin-ext preload'suz ve tnum'suz; `--sayi` monospace ikinci aile |
| 8 | Renk ve tema | 8 | 8 | 9 | 8 | 5 | Gradyan üstü metin ve halka uyarısı (index, video); alias-fark 121; koyu yüzey kitten sapıyor; Planlandı rozeti amber |
| 9 | Tutarlılık | 7 | 8 | 7 | 7 | 7 | "Gönderi ekle" iki ayrı eylemin adı; tarih üç biçimde; JS'te 26 tırnaklı renk; birincil boyu 28/32/40/44 px; izin-cok |
| 10 | Güncel, premium his | 5 | 8 | 7 | 7 | 3 | Süre token'ı 120 ms (`tokens.css:125`); tarih biçimi karışık; Manrope; hover ve boş durum kanıtsız |
| 11 | Mobil 390 | 7 | 7 | 7 | 7 | 5 | §0 tavanı; çerez bandı 390'da birincili, 860'ta odağı örtüyor |
| 12 | Kontrast, odak, klavye | 5 | 5 | 5 | 5 | 5 | **E2**; halkasız duraklar (`#pal-q`, `h2#sonuc-baslik`, `kr-tuval`, `kr-kaydir`, kuyruk tarih/saat); palet Esc sonrası odak açana dönmüyor |
| 13 | Taşma | 7 | 7 | 7 | 7 | 7 | Ölçüm temiz; yalnız §0 tavanı |
| 14 | Bakım | 3 | 5 | 3 | 3 | 7 | Uygulama CSS'inde `:root` blokları (panel.css, smc-hesap.css, studyo.css); alias-fark 121; lint'te 3 gerçek hata |
| 15 | Performans | 7 | 7 | 7 | 7 | 5 | gz LCP 2836–3204 ms, LCP öğesi geç enjekte edilen çerez bandı; §0 tavanı |

En düşük ölçüt: #14 (3). Sonra #5 ve #12 (5). #14 Faz 1'de 7'ydi; bu turda alias-fark 0'dan 121'e çıktı ve `:root` blokları ★ olarak sayıldı.

### Engelleyiciler

- **E2 var** (#5 ve #12 en çok 5): video sonucunda "Açıklamayı kopyala" kapalı `details.st-acilir` içinde. Yalnız klavyeyle 120 Tab'da ulaşılamıyor.
- **§0 bozuk** (#11–15 en çok 7): `w/sohbet.js:155` stil-yazimi ve `w/sohbet.js:7` dis-adres (workers.dev varsayılanı). Y3 Turnstile hatalarını da (`hesap-giris.js:50`, `smc-app.js:667`, `studyo-kabuk.js:131`) §0'a yazdı. Bu 6 hata kabul edilmiş açık, karar Berkay'da.
- **E1 yok.** 390'da birincil her sayfada ≥44 px ve ilk ekranda; çerez bandı kapatılınca erişiliyor.
- Bilinen açık: ham LCP >2000 ms (CSP ve kritik CSS kararı Berkay'da).

### K7 görev denemesi

| Görev | Fare | Klavye | Faz 1 fare |
|---|---|---|---|
| LinkedIn taslağı | 3 tık, 623 ms | 34 Tab, 2012 ms | 3 tık, 715 ms |
| Video taslağı ve kopyala | 4 tık, 1878 ms | kopyala ulaşılamıyor (E2) | 3 tık, 1692 ms |
| Yayın kuyruğu | 5 / 7 tık, 1919 / 2935 ms | 60 Tab, 4941 ms | 5 / 7 tık, 1626 / 2653 ms |
| Radar → Benzerini (yeni) | 2 tık, 1676 ms | 63 Tab, 5448 ms | — |

### Ölçümler

| Ölçüm | Değer |
|---|---|
| lint `--uygulama` | TR 33 hata, 1 uyarı (24 dil-uyusmaz araç eseri, 6 Turnstile, 3 gerçek); EN 35 hata |
| kontrast.mjs | 0/300 ihlal, en düşük 4,53; halka en düşük 5,64 |
| alias-fark | 121 kapı hatası (58 FARK, 33 eksik alias) |
| Belge taşması | 0 (320/390/860/1280/1920 × iki tema); metin aralığı ve %200 yakınlaştırma 0 |
| Ad tablosu | TR 15/15, EN 15/15 |
| LCP medyan (gz / ham) | 2836–3204 / 3800–4644 ms |
| INP medyan / en kötü | 32–56 / 80 ms; CLS 0 |
| Kullanılmayan JS / CSS | %46–56 / %67–75 |
| form-worker testleri | 981/981 |

### Kanıt

Klasör: `/private/tmp/claude-501/-Users-berkayyalcin-serit-smc/bb5daf38-b11d-4cdc-8304-4c4fa1552214/scratchpad/son-puan/`

| Kod | Dosya |
|---|---|
| K1 | `sd-<sayfa>/ekran/` (7 sayfa × 10 png), `ray-ekran/` (16 png), `dogrula-320-*` |
| K2 | `k2-{genel-bakis,rakip-radari,yayin-kuyrugu}-{agkes,sahte}/`, `k5-ozet.md` K2 bölümü. 7 durumlu ekran matrisi ve 422 odak ölçümü: kanıt yok |
| K3 | `k3-lint-tr.txt`, `k3-lint-en.txt`, `k4-lint-test.txt` |
| K4 | `k4-kontrast.txt`, `k4-kontrast-kit.txt`, `k4-kontrast-tercih.txt`, `k4-alias-fark.txt` |
| K5 | `sd-<sayfa>/sayfa-denetim.md` ve `.json`, `k5-ozet.md`, `durum.txt` |
| K6 | `k6-ad-tablosu.md`, `k6-tr/`, `k6-en/` |
| K7 | `k7.md`, `k7-sonuc.json`, `k7-prob-sonuc.json`, `k7-ekran/` |
| K8 | K5'teki tipografi ve kontrast satırları, `k4-font-ozellik.txt` |
| K9 | `k11-ozet.md` "Font / preload / dış istek" bölümü |
| K10 | `k10-kod.txt`, `statik.md` |
| K11 | `k11-ozet.md`, `k11-gz-*/`, `k11-ham-*/` (4 sayfa × 5 koşu) |
| Ek | `form-worker-test.txt` |

### Sıradaki 3 düzeltme (en çok puan kazandıran)

1. **§0'ı sağlamla**: `w/sohbet.js:155` `<style>` yedeğini kaldır, `:7` workers.dev varsayılanını `data-api` zorunluluğuyla değiştir. Turnstile kararını kayda geçir. Beş ölçütün (#11–15) 7 tavanı kalkar.
2. **E2'yi kaldır**: video sonuçta "Açıklamayı kopyala"yı `details.st-acilir` dışına taşı. Ayrıca `#pal-q`'ya halka ver, palet kapanınca odağı açana döndür, radar "Benzerini" menüsünde odağı ilk seçeneğe ver. #5 ve #12 5'ten 7–8'e çıkar.
3. **#14 token kaynağı**: panel.css, smc-hesap.css ve studyo.css'teki `:root` bloklarını alias/tokens dosyasına taşı. alias-fark'taki 33 eksik alias'ı ekle, 58 FARK'ı işaretle. `studyo-kuyruk.css:18` ham değerini token'a bağla. #14 3'ten 5'e, lint 0 olunca 8'e çıkar.

### Hedef için kalan açık (en düşük ölçüt ≥9)

Yalnız #1 ve #3 hedefte. 13 ölçüt altta; toplam açık 29 basamak.

- #14 (+6): `:root` blokları, alias-fark 121, lint 3 gerçek hata.
- #5 ve #12 (+4 her biri): E2, halkasız duraklar, palet ve menü odağı, 860'ta örtülü odak.
- #9, #10, #11, #13, #15 (+2 her biri): §0 tavanı. Ek olarak:
  - "Gönderi ekle" iki eylemin adı ve tarih biçimi tek değil.
  - Süre token'ı 120 ms.
  - Çerez bandı statik HTML'e alınmalı. Bu, LCP ≤2,0 s için gerekli; karar Berkay'da.
- #2, #4, #6, #7, #8 (+1 her biri):
  - Radar listesi tam genişlik olmalı.
  - K2 7 durum matrisi ve 422 testi eksik.
  - Birincil her birleşimde dolgulu olmalı.
  - Manrope ya kit-izinli'ye yazılmalı ya Inter'e çevrilmeli (marka kararı Berkay'da).
  - Gradyan üstü metin düzeltilmeli.

## Faz 14 — Rakip Radarı v2 (2026-12-09)

Berkay: "salesdaki yapı daha güzel kullanışlı, ona göre güncelle" ve "fiyata gerek yok rakip radarında". Sales Corner'daki "firma → rakipler" yapısı SMC'ye uyarlandı. Metinlerde SMC'nin "sen" hitabı kullanıldı; Sales dosyaları yalnız referans olarak okundu. Fiyat kartına satır ve "Fiyat alarmı" bölümü eklenmedi.

### Ne değişti
- **Yapı: firma takibi → 1–6 rakip.** Kullanıcı kendi firması ya da müşterisi için bir takip açıyor, altına en çok 6 rakip ekliyor. Plan sınırı artık takip sayısını sayıyor: demo/basic 1 firma, pro 5 firma, enterprise `plan_limits.rakip_radar`.
- **Sayfa (`/rakip-radari`, `/en/competitor-radar`).**
  - Başlık, açıklama ve "N / M firma takipte" sayacı.
  - Sayfa içi "Yeni firma takibi" kartı. Eski `dlg-rr-firma` diyaloğu kaldırıldı.
  - Kart alanları: firma adı ve "Rakipler" alan grubu. Her rakipte ad, site/blog, RSS, Instagram ve LinkedIn alanları ile × kaldır düğmesi.
  - Kartın altında "+ Rakip ekle", "Takibe al" ve "Vazgeç".
  - Esc formu kapatır, odak açan düğmeye döner.
- **Firma satırı.**
  - Satırda firma adı, "N rakip: a, b, c" ve "Haftalık · Son tarama … · Sonraki tarama …" bilgisi.
  - Durum çipi: Tarandı, Taranıyor…, Kısmen okundu, Tamamlanamadı ya da İlk tarama bekliyor. Son 7 günde yeni içerik varsa "Yeni: N" çipi de çıkıyor.
  - "Şimdi tara" ile istemci rakipleri sırayla mevcut `radar/:id/run` ile tarıyor (CPU sınırı nedeniyle tek istekte değil). Satırda düzenle ve sil ikonları var.
  - Açılır "Son taramayı göster/gizle" bölümü rakip rakip şunları gösteriyor: blog içerikleri ("Yeni" rozetiyle), elle eklenen IG/LinkedIn gönderileri, "Gönderi ekle", beğen, sil ve "Benzerini oluştur".
- **Silme.** Sayfa içinde onay soruluyor ("Bu firmanın takibi silinsin mi?" / "Evet, sil"); `confirm()` yok.
- **Arama, boş durum ve plan.**
  - 2 ya da daha çok firma varken arama kutusu çıkıyor. Arama sonucu canlı bölgede "N firma gösteriliyor." diye bildiriliyor.
  - Boş durumda "Henüz takip edilen firma yok" ve "Firma ekle" görünüyor.
  - Plan sınırına ulaşınca "Firma ekle" yerine yükseltme bilgisi çıkıyor.
  - Plan düşerse kapsam dışı kalan takip "Plan dışı" diye işaretleniyor ve taranmıyor.
- **Liste tam genişlik.** Eski `max-inline-size` kaldırıldı. Satır çizgisi tam genişlikte, metin ölçüsü `--olcu` (70ch); sağ boşluk dolgu olarak veriliyor.
- **Genel bakış `#gb-radar` kartı.** Boş durum metni "Henüz takip edilen firma yok." ve düğme "Firma ekle" oldu. İkisi de smc-hesap.js EN haritasına eklendi.
- **Sürümler.** `rakip-radar.css` ve `rakip-radar.js` `?v=f1→f2`. `smc-hesap.js` `?v=f19→f20`, değişiklik 27 HTML'de. Pin testleri (`smc-radar-on.test.mjs` HTML kısmı, `studyo-deneme-kilit.test.mjs`) güncellendi.
- **Worker (API ajanı).**
  - Yeni uçlar: `GET /app/radar` takip listesi dönüyor (`takipler[].rakipler[]`); `POST /app/radartakip/add`, `/app/radartakip/:id/edit` (rakiplerde ekle/güncelle/sil farkı) ve `/app/radartakip/:id/delete`. Elle gönderi: `/app/radarkayit/add` (`{firma_id, kanal, link, metin, tarih}`), `/:id/delete`, `/:id/like`; tarama `POST /app/radar/:rakipId/run`. İstemcinin çağırdığı ad ve alanlar worker cevaplarıyla birebir karşılaştırıldı, uyumsuzluk yok.
  - `tara` ve `radarTick` plan sırasını takibe göre hesaplıyor.
  - Eski uçlar uyum için korundu.
  - purgeUser artık `radar_takip`'i de siliyor.

### Göç `0030_radar_takip.sql` (uygulanmadı)
- **Yalnız ekleme yapıyor.**
  - Yeni tablo `radar_takip` ve `radar_firma.takip_id` sütunu ekleniyor, iki dizin oluşturuluyor.
  - Her mevcut `radar_firma` satırı aynı id ile tek rakipli bir takibe taşınıyor (firma = rakip adı).
  - `sqlite_sequence`'e elle yazılmıyor.
- **Yayın sırası (inceleme sonrası değişti; pencereyi kısa tut).**
  1. PR merge. Site main'den yayına çıkar; yeni site eski worker'da kalsa da silme yanlış "başarılı" sayılmaz (bulgu 6).
  2. Hemen `main`'den `wrangler deploy` (form-worker, corner-forms elle yayın notu; önce canlı commit main'in atası mı bak).
  3. Hemen `npx wrangler d1 migrations apply corner-forms --remote` (form-worker/ klasöründen; 0030).
  4. Denetim sorguları (ikisi de 0 satır beklenir):
     - `SELECT id, user_id FROM radar_firma WHERE takip_id IS NULL;` (yetim; ilk GET radar ya da saatlik cron kendiliğinden onarır)
     - `SELECT t.id, t.user_id FROM radar_takip t WHERE NOT EXISTS (SELECT 1 FROM radar_firma f WHERE f.takip_id = t.id);` (boş takip; elle silinebilir)
- **Neden önce deploy.** Deploy ile göç arasında yeni kodun radar uçları 503 `not_ready` döner (Rakip Radarı "hazırlanıyor"), radarTick sessiz atlar; veri bozulmaz. Ters sırada eski kod göçlü tabloda çalışır: eklediği rakip `takip_id` NULL kalır (yetim; artık onarılıyor) ve sildiği son rakip boş takip bırakır (plan sayımına girer). Göçün başlığı da buna göre düzeltildi.

### Kapılar
- **Testler.** `node --test 'form-worker/src/*.test.mjs'` 992/992 geçti (inceleme öncesi 988, önceki faz 981). `radar.test.mjs` + `smc-radar-on.test.mjs` 43/43.
- **lint (`--uygulama --izinli kit-izinli.json`).**
  - Değişen dosyalar (inceleme düzeltmelerinden sonra yeniden): TR 17 dosya 0 hata, 0 uyarı, 3 izin; EN 13 dosya 0 hata.
  - Tüm ağaç (son koşu: TR 90 dosya 9 hata, 1 uyarı, 14 izin; ek 2 hata değişmeyen `w/sohbet.js`, dosya kümesine girdiği için). İlk koşu: TR 83 dosya 7 hata, 1 uyarı, 10 izin. Hatalar 6 Turnstile/dinamik betik (hesap-giris.js:50, smc-app.js:667, studyo-kabuk.js:131) ve studyo-kuyruk.css:18 ham değer; main ile birebir aynı, bu fazdan gelen yok. EN 24 dosya 0 hata.
  - Düzeltilen: rakip-radar.css'teki ham `transition:transform .15s ease` → `var(--ck-t-3) var(--egri)`.
- **Görsel denetimler.**
  - kontrast (marka-smc): 0 AA ihlali (300 çift; son koşu 1200 çift, yine 0).
  - font-ozellik: 0 eksik.
  - alias-fark: 121 kapı hatası; main ile aynı, artış yok (inceleme sonrası yeniden: 121; kontrast yeniden 0/300).
- **sayfa-denetim.** 320, 390 ve 1280 genişlikte; açık ve koyu temada; `--kati --uygulama --metin-araligi --yakinlastirma 200` ve `#ornek` ile koşuldu (CSS düzeltmesinden sonra yeniden).

  | Sayfa | Dal | main |
  |---|---|---|
  | rakip-radari | 22 | 22 |
  | en/competitor-radar | 23 | 23 |
  | genel-bakis | 23 | 23 |

  - İnceleme düzeltmelerinden sonra aynı komutla yeniden koşuldu: 22 / 23 / 23 (değişmedi; Chrome profili çöpe).
  - Dalın ilk koşusunda radar sayfalarında 40/41 hata vardı. Esc ile form kapatma ve `li` satır uzunluğu (106ch > 80ch) düzeltilince main düzeyine indi.
  - Kalan hataların hepsi kabuk genelinde ve main ile aynı: Manrope ailesi kit dışında (320/390'da 79, 1280'de 100 öğe), 120 ms geçiş token dışında (st-link, #hak, #hesap-dugme, #hak-balon; 36 süre ihlali), EN 320 px tema sınaması kararsız.
  - Her genişlikte CSP ihlali 0, belge taşması 0, %200 yakınlaştırmada taşma 0.
- **Sahte API ile görsel koşu.** Yerel node sunucusu gerçek worker `platform()` kodunu node:sqlite D1 (schema + göçler, 0030 dahil) ve sahte RSS ile çalıştırdı; aynı köken, CSP `_headers`'tan birebir. Tek headless Chrome.
  - 20 çekim: TR 1440 ve 390 × açık/koyu × boş/dolu/form/arama (16) + EN 4 (1440 açık dolu, 390 koyu form, 390 açık arama, 1440 koyu boş). Klasör: `$P/f14/api/` (20 PNG + `sonuc.json`).
  - Tüm çekimlerde taşma 0, tek h1, CSP ihlali 0, kırpılan ya da ekran dışı öğe 0. Tek konsol mesajı sahte sunucunun `/gen/quota` 404'ü (sayfa hatası değil).
  - Sayaç 0/5, 1/5, 3/5 doğru; arama "1 firma gösteriliyor." / "1 company shown."; form açılınca odak 3. rakip adına (`rr-s3-ad`) gitti.
  - Bulunan ve düzeltilen: boş durum kartı `ck-kart rr-bos` olunca main'deki `.bos` dolgusu kayboldu, metin kart kenarına yapışıktı. `.rr-bos` grid + `--g2` dolgu + `--s3` boşluk + h2 `--t-20-k` aldı; yeniden çekimde düzgün. (`?v=f2` aynı teslimde main f1'den zaten bir arttı.)
- **Kurallar.** `style=`, satır içi betik, yeni dış URL, `confirm/alert/prompt`, ham hex ve mor yok. CSP, kit/ ve `_headers` değişmedi. Amber yalnız token üzerinden dolgu olarak kullanılıyor. Chrome profilleri çöpe taşındı.

### ONAY LİSTESİ (yeni görünür metinler, TR | EN)
| TR | EN |
|---|---|
| Kendi firman ya da müşterin için rakipleri ekle. Blog yazıları haftada bir otomatik taranır; Instagram ve LinkedIn gönderilerini elle eklersin. | Add competitors for your own company or a client. Blogs are scanned automatically once a week; you add Instagram and LinkedIn posts yourself. |
| N / M firma takipte | N / M companies tracked |
| Firma ekle | Add company |
| Yeni firma takibi | New company tracking |
| Takibi düzenle | Edit tracking |
| Firma adı (kendi firman ya da müşterin) | Company name (your own or your client’s) |
| Rakipler | Competitors |
| 1–6 rakip; her rakip için site, RSS, Instagram ya da LinkedIn adreslerinden en az birini gir. Blog yazıları haftada bir otomatik taranır; Instagram ve LinkedIn gönderilerini sonra elle eklersin. | Up to 6 competitors; for each, enter at least one of site, RSS, Instagram or LinkedIn. Blogs are scanned automatically once a week; you add Instagram and LinkedIn posts yourself later. |
| Rakip N / Rakip N adı | Competitor N / Competitor N name |
| Site / blog (rakip.com) | Site / blog (competitor.com) |
| RSS adresi (isteğe bağlı) | RSS address (optional) |
| Instagram profili | Instagram profile |
| LinkedIn şirket sayfası | LinkedIn company page |
| Takibe al | Start tracking |
| Takibe alındı. | Tracking started. |
| Firma adını gir. | Enter the company name. |
| En az bir rakip ekle. | Add at least one competitor. |
| En çok 6 rakip ekleyebilirsin. | You can add up to 6 competitors. |
| Site, RSS, Instagram ya da LinkedIn adreslerinden en az birini gir. | Enter at least one of site, RSS, Instagram or LinkedIn. |
| Geçerli bir adres gir (ör. rakip.com). | Enter a valid address (e.g. competitor.com). |
| @kullaniciadi ya da instagram.com/… biçiminde gir. | Enter @username or an instagram.com/… address. |
| linkedin.com/company/… biçiminde bir adres gir. | Enter an address like linkedin.com/company/… |
| Formda düzeltilmesi gereken N alan var. | There are N fields to fix in the form. |
| Firma ya da rakip ara | Search companies or competitors |
| N firma gösteriliyor. | N company/companies shown. |
| Aramana uyan firma yok. | No company matches your search. |
| N rakip: a, b | N competitor(s): a, b |
| Haftalık · Son tarama … · Sonraki tarama … | Weekly · Last scan … · Next scan … |
| Henüz taranmadı | Not scanned yet |
| Tarandı / Taranıyor… / Kısmen okundu / Tamamlanamadı / İlk tarama bekliyor | Scanned / Scanning… / Partly read / Couldn't complete / Waiting for first scan |
| Yeni: N | New: N |
| Plan dışı | Outside plan |
| Plan dışı; bu firma taranmaz. / Planının kapsamı dışında; taranmaz. / Taranmaz (plan dışı). | Outside your plan; this company is not scanned. / Outside your plan; not scanned. / Not scanned (outside plan). |
| Son taramayı göster / Son taramayı gizle | Show latest scan / Hide latest scan |
| Kaynak: … / Kaynak bulunamadı: … | Source: … / Source not found: … |
| Elle takip | Manual tracking |
| Yalnız elle takip; otomatik tarama yok. | Manual tracking only; no automatic scan. |
| Otomatik kaynak yok; gönderileri elle ekle. | No automatic source; add posts yourself. |
| Bu rakip için taranacak site ya da RSS yok. | This competitor has no site or RSS to scan. |
| Henüz içerik yok. | No content yet. |
| Instagram'a git / LinkedIn'e git | Open Instagram / Open LinkedIn |
| Tarama bitti: N rakip tarandı, M yeni içerik. | Scan finished: N competitor(s) scanned, M new item(s). |
| Bu firmanın takibi silinsin mi? | Delete tracking for this company? |
| Rakipleri ve eklediğin gönderiler de silinir. | Its competitors and the posts you added are deleted too. |
| Evet, sil | Yes, delete |
| Henüz takip edilen firma yok | No companies tracked yet |
| Planındaki firma sınırına ulaştın. | You've reached your plan's company limit. |
| Planındaki firma sınırı doldu. | Your plan's company limit is reached. |
| Planınla N firmayı takip edebilirsin. | Your plan lets you track N companies. |
| Pro ile 5 firmaya kadar. | Up to 5 companies on Pro. |
| Takip listesi alınamadı. | Couldn't load the tracking list. |
| Her firma haftada bir otomatik taranır. İstersen “Şimdi tara” ile elle de başlatabilirsin (rakip başına 20 saatte bir). | Each company is scanned automatically once a week. You can also start a scan with “Scan now” (once every 20 hours per competitor). |
| Genel bakış kartı: Henüz takip edilen firma yok. | No companies tracked yet. |
| Genel bakış kartı: Firma ekle | Add company |
| Örnek kip: Mavi Kahve, Yeşil Ofis, "Ofis kiralamada 5 gizli maliyet" | Blue Bean Coffee, Green Office, "5 hidden costs of renting an office" |

| Tarama yarıda kaldı: N rakip tarandı, M rakip taranmadı. ‹hata metni› | Scan stopped early: N competitor(s) scanned, M competitor(s) not scanned. ‹error text› |
| Kaydedildi; N yeni rakip eklenemedi (en çok 6). Listeyi kontrol et. | Saved; N new competitor(s) couldn't be added (6 at most). Check the list. |

Faz 13'ten kalan metinler değişmedi: "Şimdi tara", "Gönderi ekle", "Gönderiyi aç", "Beğenildi", "Benzerini oluştur", "Sil", "Kaydet", "Vazgeç", "+ Rakip ekle" ve tarama hata metinleri.

### İnceleme bulguları (7) ve kararlar
1. **`takipYarat` atomik değildi** (takip ekle → rakipleri ekle iki ayrı yazım; arada hata yarım takip bırakıyordu). **Gerçek, düzeltildi:** tek `DB.batch` (tek işlem). Takip geçici `\u0001yeni:<uuid>` adıyla ve plan sınırı koşuluyla ekleniyor, rakipler aynı batch'te ona bağlanıyor, sonda gerçek ad `RETURNING id` ile yazılıyor. Telafi (catch'te silme) kaldırıldı. Test: batch'e bozuk ifade sokulunca 503, takip/rakip/durum 0 satır, geçici ad sızmıyor.
2. **Deploy penceresinde eski kodun yazdığı `takip_id` NULL rakip** yeni kodda kendi id'siyle "takip" sayılıyordu. **Gerçek, düzeltildi:** yetim satır gösterilmiyor ve hiçbir takibe bağlanmıyor; plan sayımında 1 takip sayılıyor; `onarStm` onu kendi adıyla YENİ bir takibe bağlıyor (açık id yok). Onarım GET radar (liste ve özet), takip ekleme batch'i ve saatlik radarTick'te (`onar=N` günlüğü) çalışıyor.
3. **Düzenlemede 6 sınırı yarışta yeni rakibi sessizce düşürüyordu.** **Gerçek ama dar (yalnız eşzamanlı ekleme), düzeltildi:** yanıt `eksik: N` taşıyor; istemci "Kaydedildi; N yeni rakip eklenemedi (en çok 6)…" uyarısı gösteriyor. Test: araya rakip sokulunca `eksik: 1`, toplam 6.
4. **radarTick kapasitesi** (saatte ~3 rakip, haftada ~504 tarama). **Gerçek, kapasite sınırı; kod değişmedi.** Ölçüm olmadan bütçeyi büyütmek CPU sınırını (ücretsiz plan 10 ms) zorlar. Bunun yerine `gecikme` ölçüsü eklendi: seçilen en eski işin beklemesi; günlükte `gecikme_dk=N`. Haftalık rakip sayısı ~500'ü geçer ya da `gecikme_dk` sürekli > 60 olursa tick bütçesi ya da ikinci cron ele alınacak.
5. **Yetim id çakışması** (yetim rakip id'si gerçek bir takip id'siyle çakışınca yanlış takibe düşüyordu). **Gerçek, 2 ile birlikte düzeltildi:** sahte takip yok; sıra (`sira`) yetimi en sona koyuyor. Test: basic 403 (used 2), pro eklemede onarım, liste sira 3, özet [3,3].
6. **Yeni site eski worker'da: bilinmeyen uç 404'ü "zaten silinmiş" sayılıyordu** (öğe ekrandan kalkıyor, sunucuda duruyordu). **Gerçek, düzeltildi:** radar 404 gövdeleri `yok: "takip" | "rakip" | "kayit"` taşıyor (düzenlemede yabancı rakip id'si de `rakip`). İstemci yalnız `yok` varsa siliniş sayıyor; yok'suz 404 = "Rakip Radarı hazırlanıyor" ve öğe geri ekleniyor.
7. **"Şimdi tara" bazı rakipler tarandıktan sonra gelen hatayı yutuyordu.** **Gerçek, düzeltildi:** `ok > 0` iken hata olursa uyarı: "Tarama yarıda kaldı: N rakip tarandı, M rakip taranmadı. ‹hata›".

Sürüm: `rakip-radar.js` bu dalda zaten `?v=f1→f2` (canlıda f1), ek artış gerekmedi. Görsel değişiklik yalnız mevcut bildirim bileşeninde yeni metin; ekran görüntüsü alınmadı, sayfa-denetim yeniden koşuldu.

### Açık konular
- **Haftalık e-posta özeti:** sonra yapılacak (bu fazın kapsamı dışında).
- **Fiyat kartına radar satırı:** kapandı. Berkay: gerek yok (09.12). "Fiyat alarmı" bölümü de yok.
- **Berkay onayında:** merge → hemen form-worker elle yayın → hemen `0030` uzak ortamda (`0029` 09.12'de uygulandı) → denetim sorguları (yukarıdaki yayın sırası).
- **radarTick kapasitesi:** `gecikme_dk` günlüğü izlenecek (bulgu 4).
- **Önceki fazlardan devam eden açıklar:** mutlak LCP 2000 ms'nin üstünde (CSP/kit kararı). Manrope, kit-izinli'ye yazılmalı ya da Inter'e çevrilmeli. 120 ms süre token'ı.

## Onay kararları (09.12)

Berkay'ın onay listesi (madde 1–11) bu dalda (`smc-panel-onay-oneriler`) uygulandı. Commit yok. `?v` artışları Kapı aşamasında yapıldı (aşağıda "Kapı (09.12)"). CSP değişmedi.

### Madde madde
1. **kit-izinli istisnaları.** Karar: uygulandı. `kit-izinli.json` dosyasına Turnstile için `istisnalar` eklendi (`dinamik-betik`, `dis-istek`; hesap-giris.js, smc-app.js, studyo-kabuk.js) ve Manrope eklendi. `alanlar` listesine `challenges.cloudflare.com` yazıldı. Lint 0 hata.
2. **LCP: çerez bandı statik HTML.** Karar: uygulandı (ayrıntı aşağıda). Mutlak hedef olan ≤2000 ms hâlâ açık.
3. **Manrope latin-ext ön yükleme.** Karar: uygulandı (25 TR sayfası). Font yerel, yeni dış URL yok.
4. **"Planını yükselt" bağlantısı.** Karar: doğrulandı, kod değişmedi. Bütün "Planını yükselt | Upgrade your plan" bağlantıları main'de zaten TR'de `/fiyatlar`, EN'de `/en/pricing` sayfasına gidiyordu (panel.js, rakip-radar.js, cms.js, seo-analiz.js). İletişim formuna giden bağlantı yok.
5. **w/sohbet.js.** Karar: kod değişmedi, yalnız yorum eklendi.
   - workers.dev varsayılanı kalıyor, çünkü eski gömmeler buna bağlı.
   - `<style>` yedeği kalıyor, çünkü Safari <16.4'te `adoptedStyleSheets` yok.
6. **6a–6c.** Karar: uygulandı. 6d zaten doğruydu, değişmedi.
7. **Site alias kopyası.** Karar: uygulandı. Site içi `sites/app.socialmediacorner.co/kit/alias/alias-smc.css` dosyasına +42 satır eklendi. Görsel fark yok.
   - **`--sure-hizli` yeni değil.** Token zaten tanımlıydı: `assets/tokens.css` içinde 120 ms, site alias kopyasında `var(--ck-t-2)` (110 ms, `FARK` notuyla). `assets/tokens.css` alias'tan sonra yüklendiği için etkin değer 120 ms. Bu dalda yalnız kalan ham `120ms`/`.12s` yedekleri (seo-analiz.css, studyo-gorsel.css) kaldırılıp token'a bağlandı.
   - **smc-hesap.css.** Taşınacak `:root` token bloğu yok. Oradaki `:root[data-yogunluk]` önekleri seçici, token tanımı değil; yerinde kaldı.
8. **Genel bakışa birincil buton.** Karar: uygulandı. Buton metni "Yeni içerik oluştur | Create new content".
   - **Tek dolgulu birincil (inceleme düzeltmesi).** Taslak yokken Son taslaklar kartındaki "İlk içeriğini oluştur | Create your first post" de amber `.btn-ana` idi; aynı hedefe giden iki dolgulu düğme oluyordu. Başlıkta `.gb-yeni` varsa artık `.btn-cizgi` (ikincil) çiziliyor (smc-hesap.js `genelCiz`). Metin ve hedef aynı. "Tümünü gör" `data-birincil` almıyor.
9. **Renk kararları.** Karar: doğrulandı, kod değişmedi.
   - **Uyarı rengi.** Etkin `--warn` açık temada `#a3250a`, koyu temada `#ff6f57`. İkisi de `assets/tokens.css` içinde katmansız tanımlı ve kit alias'ındaki `#b93d0b` değerini eziyor.
     - Faz 8 bu rengi zaten aynı yönde inceltmişti.
     - `#a3250a` ile amber arasındaki ton farkı 30,5°, `#b93d0b` için bu fark 23,8°. Yani mevcut renk amberden daha iyi ayrışıyor.
     - Berkay ısrar ederse değişiklik tek satır.
   - **Kalan renkler.**
     - Chatbot `#4f46e5` kalıyor.
     - lavanta/marka paletleri, `--renk-gc-*` ve `--renk-cg-saas #5b5bd6` kalıyor.
     - Amber yalnız dolgu olarak kullanılıyor, mor yok.
   - **`--accent-isaret`: BEKLER.** Tanım kit alias'ında; kit yalnız okunur olduğu için Ana karar verecek.
10. **Metinler ve açılış ekranı.**
    - Canlıdaki metinler onaylı sayıldı.
    - Açılış ekranı planlandığı gibi kalıyor.
    - **Meta App Review maddeleri: BEKLER.** IG/TikTok akışları, `IG_ONIZLEME` ve `gecmisSec` değişmedi; inceleme sürüyor.
11. **Rapor.** Bu bölüm.

### LCP: çerez bandı statik (madde 2)
- **Ne değişti.**
  - **HTML.** 50 sayfanın (TR+EN) `</body>` öncesine bant statik olarak eklendi. Metin kelimesi kelimesine aynı; işaret `data-ckb-statik`.
  - **Gizleme.** Bant `hidden` özniteliği olmadan geliyor, CSS ile gizli. Sebep: kitteki `:where([hidden]){display:none !important}` kuralı `[hidden]` bir bandın CSS ile açılmasına izin vermiyor.
  - **Gösterme.** `theme.js` başta eşzamanlı çalışıyor ve tercih yoksa (`smc-cerez` ≠ ess/all) `html.ckb-ilk` sınıfını koyuyor. `boot.css` bandı yalnız bu sınıf varken gösteriyor.
  - **Bağlama.** `panel.js` statik bandı bulup bağlıyor (`ckb-hazir`). Bant yoksa eski `barYap` yedek olarak çalışıyor.
  - Satır içi betik yok, CSP aynı.
- **Davranış testi.** Hepsi geçti.
  - Tercih yokken bant görünüyor.
  - "Anladım" bandı kapatıyor ve `ess` yazıyor. Yeniden yüklemede bant gizli kalıyor.
  - Yeniden açma butonu çalışıyor, Esc ile kapanıyor.
  - 50/50 sayfa OK. Tercih varken 0 hata.
- **Ölçüm yöntemi.**
  - Tek headless Chrome, kit `sayfa-denetim.mjs`, yerel sunucu.
  - Koşullar: Slow 4G (562,5 ms gecikme, 180 KB/s), 4× CPU, 390 px genişlik.
  - Sayfa başına 5 koşu, medyan alındı. LCP öğesi her koşuda `p.ckb-metin`.
  - "gz" sıkıştırılmış sunucu, "ham" sıkıştırmasız sunucu.

| Sayfa | gz önce | gz sonra | ham önce | ham sonra |
|---|---|---|---|---|
| genel-bakis | 3100 | 2580 (−520) | 4576 | 3816 (−760) |
| index | 2816 | 2564 (−252) | 3860 | 3724 (−136) |
| hesap/giris | 2844 | 2624 (−220) | 3940 | 3752 (−188) |
| en/overview | 3068 | 2532 (−536) | 4512 | 4064 (−448) |

- **Kalan neden.** LCP artık FCP'ye eşit (gz genel-bakis: 2552). Bundan sonrasını render engelleyen yükler belirliyor: 3 eşzamanlı betik, 10 CSS dosyası ve font ön yüklemeleri. CSS zinciri ~2,7 sn'de bitiyor. 2000 ms'nin altına inmek için CSS birleştirme ya da kritik CSS gerekiyor; bu kit/CSP kararı.
- **Bilinen sınırlar.**
  - panel.js yüklenemezse bant görünür ama butonu çalışmaz.
  - panel.js yüklenmeden önceki tıklama boşa gider.

### alias-fark (madde 7)

| Ölçü | Önce | Sonra |
|---|---|---|
| kapı | 121 | 88 |
| eksik | 33 | 0 |
| FARK | 58 | 78 |

### Yeni görünür metinler (TR | EN)

| TR | EN |
|---|---|
| Yeni içerik oluştur | Create new content |

Çerez bandı metni değişmedi.

### Ana'ya notlar
- **Kit kural-istisna mekanizması.** `kit-izinli.json` `istisnalar` alanı (Turnstile) kit tarafında resmîleşmeli.
- **Alias eşitlemesi.** Site kopyası (`alias-smc.css`) ile kit alias'ı eşitlenmeli. FARK 78 değeri bilinçli site farklarını da içeriyor.
- **Kit `[hidden]` kuralı.** Kitteki `:where([hidden]){display:none !important}` statik ama koşullu açılan öğeleri engelliyor; kitte not edilmeli.
- **sayfa-denetim'de sabit Manrope.** sayfa-denetim aracında Manrope sabit yazılı.
- **`--accent-isaret`: BEKLER** (kit alias).
- **`?v` artışları: YAPILDI** (Kapı, 09.12). Tablo aşağıda.

### Kapı (09.12)

`?v` artışları (değişen her css/js dosyası için +1; tüm HTML'ler ve gömülü sürümler eşit):

| Dosya | Eski | Yeni | Not |
|---|---|---|---|
| boot.css | f2 | f3 | panel.js içinde de |
| palet.js | f14 | f15 | ust-hesap.js içinde |
| panel.css | f17 | f18 | panel.js içinde de |
| panel.js | f17 | f18 | theme.js içinde de |
| seo-analiz.css | f15 | f16 | |
| smc-hesap.css | f14 | f15 | |
| smc-hesap.js | f20 | f21 | |
| hesap-giris.js | f1 | f2 | smc-hesap.js MV haritası |
| studyo-gorsel.css | f12 | f13 | |
| studyo-kabuk.js | f17 | f18 | |
| studyo-kurgu.js | f12 | f13 | |
| studyo-kuyruk.css | f15 | f16 | |
| studyo-video.css | f13 | f14 | |
| studyo.css | f17 | f18 | |
| theme.js | f17 | f18 | |
| ust-hesap.js | f17 | f18 | gömülü palet sürümü değişti |
| kit/alias/alias-smc.css | 1.3.2 | 1.3.3 | |

Artırılmayanlar:
- **smc-app.js:** ölü dosya, hiçbir sayfa yüklemiyor.
- **w/sohbet.js:** yalnız yorum değişti. `?v=1` müşteri snippet'inde (chatbot.js) duruyor; `/w/*` için max-age=300.

Pin testleri güncellendi: `studyo-deneme-kilit.test.mjs` (`beklenen`), `smc-radar-on.test.mjs` (smc-hesap f21, ust-hesap f18, studyo.css f18, panel.css f18, panel.js f18, boot.css f3, theme.js f18).

Kapı sonuçları:

| Kapı | Sonuç |
|---|---|
| node --test form-worker | 992/992 geçti, 0 hata |
| lint TR | 83 dosya, 0 hata, 2 uyarı (izin-cok: dinamik-betik 5, important 3), 12 izin |
| lint EN | 24 dosya, 0 hata, 0 uyarı |
| lint-test | 9 örnek, 0 başarısız |
| node --check (değişen JS) | hepsi geçti |
| kontrast marka-smc | 300 çiftte 0 AA ihlali |
| alias-fark | 88 kapı hatası (main 121): eksik alias 33→0, FARK 58→78 |
| font-ozellik | 0 eksik |
| tools/dist.mjs | rc 0 |
| test-ld | rc 0, 1 eski uyarı ("kendi Organization düğümü yok") |
| lint-titles | rc 0, çıktı boş |
| Eklenen satır taraması | style= 0, satır içi script 0, confirm/alert/prompt 0; hex yalnız alias-smc.css token tanımlarında; yeni dış URL yok |

sayfa-denetim (`--genislik 320,390,1280 --tema acik,koyu --kati --uygulama --metin-araligi --yakinlastirma 200 --csp _headers --hazir html.pn-hazir`, #ornek). Her sayfada dal = main:

| Sayfa | Dal | main |
|---|---|---|
| genel-bakis | 22 | 22 |
| en/overview | 23 | 23 |
| rakip-radari | 23 | 23 |
| en/competitor-radar | 23 | 23 |
| video | 41 hata / 12 uyarı | 41 / 12 |
| yayin-kuyrugu | 41 / 0 | 41 / 0 |
| index | 41 / 6 | 41 / 6 |
| hesap/giris | 31 / 10 | 31 / 10 |

Tek kategori farkı genel-bakis ve en/overview'da Manrope öğe sayısı (44→45, 65→66): yeni düğme. Hata sayısı değişmedi. Kalan hatalar main ile aynı: kabuk genelinde Manrope, 120 ms geçiş (st-link, #hak, #hesap-dugme, #hak-balon) ve yerel CORS konsol satırları.

Görsel kontrol (tek headless Chrome; 1280 ve 390 px, açık ve koyu; 20 ekran görüntüsü; sayfa ve konsol hatası 0, taşma yok):
- **genel-bakis "Yeni içerik oluştur":** dolgu amber rgb(255,183,27), yazı rgb(31,22,0). Masaüstünde başlık sağında 157×32, 390 px'te alt başlığın altında 157×44.
- **Palet:** Cmd+K ile odak input#pal-q'ya geçiyor (:focus-visible). Halka 2px, ofset −2px: açıkta rgb(29,78,216), koyuda rgb(138,180,248). Esc odağı .gb-yeni'ye döndürüyor.
- **Radar "Benzerini oluştur" menüsü:** Enter ile odak ilk seçenek "Görsel"e geçiyor (halka ofset 2px). Esc menüyü kapatıyor, odak button.btn.btn-cizgi.btn-kucuk'a dönüyor (bunun `data-rr="benzer"` tetikleyicisi olduğu ayrıca doğrulanmadı).
- **Video "Açıklamayı kopyala":** details dışında, yapışkan araç çubuğunda. Masaüstünde 164×32, mobilde 164×44.
- **Çerez bandı:** [data-ckb-statik] html.ckb-ilk ile görünüyor. Masaüstünde alt kenarda 53 px, 390 px'te 141 px.
- Düzeltme gerekmedi.
- **Genel bakış boş durum (inceleme sonrası, 09.12):** taslak 0, bağlantı 0 (API taklit). TR/EN × 1280/390 px: görünür `.btn-ana` yalnız "Yeni içerik oluştur | Create new content"; "İlk içeriğini oluştur | Create your first post" `btn btn-cizgi` (dolgusuz), href `/` ve `/en/`; "Tümünü gör" `data-birincil` yok; sayfa hatası 0.
- İnceleme sonrası yeniden koşu: form-worker 992/992, lint TR 0 hata (83 dosya, 2 uyarı, 12 izin), lint EN 0 hata (24 dosya), lint-test 9/0, kontrast 0/300, alias-fark 88 (eksik 0, FARK 78), font-ozellik 0 eksik, dist/test-ld/lint-titles rc 0, sayfa-denetim genel-bakis 22 ve en/overview 23 (önceki koşuyla aynı). smc-hesap.js `?v` bu dalda zaten f21; yeniden artırılmadı.

## Radar: yeni yoksa son 3 gönderi (09.12)

İstek: "radarda yeni yoksa en son atılmış son 3 tane post çekilsin."

- Rakibin son 7 günde yeni içeriği varsa yalnız yeniler açık gösterilir. Yoksa en son 3 içerik (blog + elle eklenen Instagram/LinkedIn, tarihe göre) açık gösterilir.
- Kalan içerikler "Daha eski içerikler (N)" açılır bölümünde durur. Açık/kapalı durumu yeniden çizimde korunur.
- Takip kartında "Son taramayı göster" artık içerik varsa varsayılan açık. Önceden yalnız yeni içerik ya da hata varsa açıktı; yeni içerik yoksa kart kapalı geliyor ve hiçbir şey görünmüyordu.
- Sunucu değişmedi: rakip başına 50 içerik zaten saklanıyor ve tarihe göre dönüyor. Worker deploy ve göç yok.
- `rakip-radar.css` ve `rakip-radar.js` `?v=f2` → `f3` (TR + EN sayfa, iki pin testi).

### Yeni görünür metinler (TR | EN)

| TR | EN |
|---|---|
| Son 7 günde yeni içerik yok. En son gönderi: | No new content in the last 7 days. Latest post: |
| Son 7 günde yeni içerik yok. En son N gönderi: | No new content in the last 7 days. Latest N posts: |
| Daha eski içerikler (N) | 1 older item / N older items |

### Kapı (09.12)

| Kapı | Sonuç |
|---|---|
| form-worker | 992/992 |
| lint TR / EN | 0 hata / 0 hata |
| kontrast | 0 AA ihlali / 300 çift |
| dist / test-ld / lint-titles | rc 0 (test-ld 1 eski uyarı) |
| sayfa-denetim rakip-radari#ornek (390, 1280; açık+koyu) | 20 hata, hepsi kabukta: Manrope (onaylı istisna) ve 120 ms geçiş (st-link, #hak, #hesap-dugme, #hak-balon). `rr-` sınıflarında hata yok. |

Görsel kontrol (1280 px, örnek veri): Örnek Ajans'ta 3 yeni içerik + "Daha eski içerikler (2)". Kuzey Dijital'de yeni yok, "Son 7 günde yeni içerik yok. En son gönderi:" ve LinkedIn kaydı görünüyor. Yeşil Ofis kartı (önceden kapalı geliyordu) açık geliyor ve Deniz Yazılım'ın son blog yazısını gösteriyor.


## Instagram biçimleri: Gönderi, Reels, Hikâye, Karusel (09.12)

İstek: "videoyu da aynı şekilde Instagram'da story veya reels olarak paylaşmayı da entegre et. canlıya al."

- Instagram işinde biçim seçimi var: Gönderi (görsel), Reels (video), Hikâye (görsel ya da video, metinsiz) ve Karusel (2–10 görsel/video).
- Worker: `platform_opts` (`{"ig":{"format":…,"items":[…]}}`) oluşturma, düzenleme ve onayda yeniden denetlenir. Hikâye `media_type=STORIES` ile, Karusel alt kapsayıcılar + `CAROUSEL` ana kapsayıcı ile yayınlanır. Karusel ilerlemesi `container_id` içinde `k:` ön ekiyle saklanır; yarıda kalan iş sonraki turda devam eder.
- Maliyet: Karusel işi 6 + öğe sayısı istek sayılır (`jobCost`). Ötekiler eskisi gibi.
- Eski görsel ve Reels işlerinin bodyHash'i değişmez (test var). Göç yok.
- Yayın sırası: önce worker, sonra panel. Eski worker `platform_opts`'u yok sayar.
- `studyo-kuyruk.css`/`.js` `?v=f17`, `studyo-kuyruk-ornek.js` `?v=f2` (TR + EN sayfa, pin testi).

### Yeni görünür metinler (TR | EN)

| TR | EN |
|---|---|
| Biçim | Format |
| Gönderi | Post |
| Reels | Reels |
| Hikâye | Story |
| Karusel | Carousel |
| Karusel · N öğe | Carousel · N item(s) |
| Akışta tek görsel; metin açıklama olur. | A single image in the feed; the text becomes the caption. |
| Tek video Reels olarak yayınlanır ve akışta da görünür; metin açıklama olur. | A single video is published as a Reel and also shows in the feed; the text becomes the caption. |
| 24 saat görünen tek görsel ya da video; metin paylaşılmaz. | A single image or video that stays up for 24 hours; the text is not posted. |
| 2–10 görsel ya da video, kaydırılan tek gönderide; metin açıklama olur. | 2–10 images or videos in one swipeable post; the text becomes the caption. |
| Hikâyede metin görünmez; not olarak saklanır. | Story text isn't shown; it's kept as a note. |
| Gönderi metni (isteğe bağlı) | Post text (optional) |
| Karusel bağlantıları (gerekli, her satıra bir tane) | Carousel links (required, one per line) |
| 2 ile 10 arası, herkese açık ve https ile başlayan bağlantı. Sıra karuseldeki sıradır. .mp4/.mov/.m4v ile biten satır video, ötekiler görsel sayılır. Görsel: JPEG, en çok 8 MB; video: MP4 ya da MOV, en çok 60 saniye. | 2 to 10 public links that start with https. The order is the carousel order. A line ending in .mp4/.mov/.m4v counts as a video, anything else as an image. Image: JPEG, at most 8 MB; video: MP4 or MOV, at most 60 seconds. |
| Görsel bağlantısı (gerekli) | Image link (required) |
| Video bağlantısı (gerekli) | Video link (required) |
| Görsel veya video bağlantısı (gerekli) | Image or video link (required) |
| Hikâye videosu: MP4 ya da MOV, H.264, önerilen oran 9:16, 3 ile 60 saniye arası, en çok 100 MB. | Story video: MP4 or MOV, H.264, 9:16 recommended, 3 to 60 seconds, at most 100 MB. |
| Hikâye görseli: JPEG, önerilen oran 9:16, en çok 8 MB. | Story image: JPEG, 9:16 recommended, at most 8 MB. |
| N. bağlantı geçersiz; her satıra https:// ile başlayan bir bağlantı yaz. | Link N is invalid; put one link that starts with https:// on each line. |
| Karusel için 2 ile 10 arası bağlantı gerekli; şu an N tane var. | A carousel needs 2 to 10 links; there are N now. |
| Bu bağlantı bir video. Gönderi görselle yayınlanır; görsel bağlantısı gir ya da Reels'i seç. | This link is a video. A post uses an image; enter an image link or choose Reels. |
| Bu bağlantı bir görsel. Reels videoyla yayınlanır; video bağlantısı gir ya da Gönderi'yi seç. | This link is an image. Reels uses a video; enter a video link or choose Post. |
| Instagram biçimi geçersiz. Gönderi, Reels, Hikâye ya da Karusel seç. | The Instagram format is invalid. Choose Post, Reels, Story or Carousel. |
| Karusel için 2–10 bağlantı gerekli; her satıra https ile başlayan bir görsel ya da video bağlantısı yaz. | A carousel needs 2–10 links; put one image or video link that starts with https on each line. |
| Karusel öğeleri geçersiz; 2–10 arası https bağlantısı olmalı. Düzenleyip yeniden onayla. | The carousel items are invalid; there must be 2–10 https links. Edit them and approve again. |
| Instagram medya hazırlığı tamamlanamadı; baştan yeniden denenir. | Instagram media preparation could not be completed; it will be retried from the start. |
| Biçim: X | Format: X |
| Hikâyede metin paylaşılmaz; yalnız görsel ya da video görünür. | Story text is not posted; only the image or video is shown. |
| Karusel öğeleri | Carousel items |
| Hikâye (metinsiz) | Story (no text) |
| Video (Hikâye ve Karusel işlerinde tür adı) | Video |

### Kapı (09.12)

| Kapı | Sonuç |
|---|---|
| form-worker | 1000/1000 |
| lint TR / EN | 0 hata (2 eski uyarı) / 0 hata |
| kontrast | 0 AA ihlali / 300 çift |
| sayfa-denetim yayin-kuyrugu#ornek (390, 1280) | 25 hata, hepsi kabukta: CSP quota (yerel köken), Manrope (onaylı istisna), 120 ms geçiş. Biçim/Karusel öğelerinde hata yok. |

## Video: Yayınla / Paylaş kartı (09.12)

Yalnız /video ve /en/video. Taslak varken önizleme + eylem satırının hemen altına `section.kr-yayin` kurulur (taslak yokken kart yok). Yeni dosya `assets/studyo-kurgu-yayin.js?v=f1` (studyo-kurgu.js köprüsü `Studyo.kurguKopru` üzerinden). Akış: M.exportVideo → POST /publish/media (ham video, `video/mp4|webm`) → her kanal için POST /publish/jobs → /submit → /approve {run_at}. Medya yükleme kapalıysa (`media_upload:false` ya da 503 `not_ready`) video indirilir, medyasız taslak eklenir (onay yok). WebM çıkarsa Instagram çipleri kapanır.

| TR | EN |
|---|---|
| Yayınla / Paylaş | Publish / Share |
| Videoyu üret, yükle ve seçtiğin kanallarda seçtiğin saatte paylaşılmak üzere yayın kuyruğuna al. | Render the video, upload it and queue it to be posted on the channels you pick, at the time you pick. |
| Paylaşım kanalları okunuyor… | Reading the publishing channels… |
| Kanallar | Channels |
| Instagram Reels / Instagram Hikâye / TikTok | Instagram Reels / Instagram Story / TikTok |
| Bu hesapta video paylaşılabilecek açık kanal yok. | There is no open channel for video posting on this account. |
| Tarayıcın MP4 üretemedi; Instagram için Chrome/Safari güncel sürüm | Your browser could not produce MP4; for Instagram use an up-to-date Chrome or Safari |
| Ne zaman? · Hemen · Planla | When? · Now · Schedule |
| Gün ve saat | Day and time |
| Saat bu cihazın saat diliminde. En erken 5 dakika sonrası, en geç 6 gün içinde (yüklenen video 7 gün saklanır). | Time is in this device’s time zone. At least 5 minutes from now, at most 6 days ahead (uploaded videos are kept for 7 days). |
| (medyasız taslak yolu) Saat bu cihazın saat diliminde. En erken 5 dakika sonrası, en geç 180 gün içinde. | (draft-only path) Time is in this device’s time zone. At least 5 minutes from now, at most 180 days ahead. |
| Hemen: yaklaşık 2 dakika içinde paylaşılır. | Now: posted in about 2 minutes. |
| Açıklama · N / 2200 | Caption · N / 2200 |
| Hikâyede açıklama görünmez | The caption is not shown in a Story |
| TikTok ayarları | TikTok settings |
| TikTok onayı bekleniyor: şimdilik yalnız "Sadece ben" paylaşılabilir; TikTok hesabı gizli olmalı. | Waiting for TikTok approval: for now only "Only me" can be posted, and the TikTok account must be private. |
| Paylaşılacak TikTok hesabı: X (@y) | Posting to TikTok account: X (@y) |
| Bu videoyu kimler görebilir? · Seç… | Who can view this video? · Choose… |
| TikTok kuralı gereği varsayılan yok; her gönderi için sen seçersin. | TikTok requires you to choose this for every post; there is no default. |
| TikTok hesabın gizli: video yalnız "Sadece ben" görünürlüğüyle paylaşılabilir. | Your TikTok account is private: the video can only be posted as "Only me". |
| Kullanıcılar ne yapabilir? · Yorumlara / Duet'e / Stitch'e izin ver | Allow users to · Allow comments / Duet / Stitch |
| TikTok hesap ayarlarında kapalı olan izinler burada açılamaz. | Interactions turned off in the TikTok account settings cannot be turned on here. |
| İçerik açıklaması · Bu video bir markayı, ürünü ya da hizmeti tanıtıyor | Disclose video content · This video promotes a brand, product or service |
| Kendi markam: video "Tanıtım içeriği" etiketiyle yayınlanır | Your brand: the video is labeled "Promotional content" |
| Markalı içerik: video "Ücretli ortaklık" etiketiyle yayınlanır | Branded content: the video is labeled "Paid partnership" |
| Yapay zekâyla üretildi (TikTok "Yapay zekâ ile üretildi" etiketi ekler) | Made with AI (TikTok adds an "AI-generated" label) |
| Bu hesap en çok N dakikalık / saniyelik video paylaşabilir. | This account can post videos up to N minutes / seconds long. |
| Gönderiyi onaylayarak TikTok'un [Markalı İçerik Politikası ve] Müzik Kullanım Onayı koşullarını kabul edersin. | By approving the post, you agree to TikTok's [Branded Content Policy and] Music Usage Confirmation. |
| Onaylanınca video seçtiğin saatte TikTok'a yüklenir; … birkaç dakika sürebilir. | Once approved, the video is uploaded to TikTok at the time you picked; … a few minutes … |
| Yayınla / Planla / Kuyruğa taslak ekle | Publish / Schedule / Add draft to queue |
| En az bir kanal seç. | Choose at least one channel. |
| Açıklama boş olamaz (Reels ve TikTok için gerekli). | The caption cannot be empty (required for Reels and TikTok). |
| Açıklama en çok 2200 karakter olabilir. | The caption can be at most 2200 characters. |
| TikTok için "Bu videoyu kimler görebilir?" seçimini yap. | For TikTok, choose "Who can view this video?". |
| Video yükleniyor… | Uploading the video… |
| Planlandı: <tarih saat> (<kanallar>) · Yayın kuyruğunda gör | Scheduled: <date time> (<channels>) · See it in the publish queue |
| Doğrudan video yükleme yakında açılıyor. Şimdilik video indirildi ve taslak kuyruğa eklendi; videoyu herkese açık bir bağlantıya koyup kuyrukta ekleyerek onayla. | Direct video upload is opening soon. For now the video was downloaded and the draft was added to the queue; put the video at a public link, add it in the queue and approve. |
| Video indirildi; taslak eklenemedi. | The video was downloaded; the draft could not be added. |
| Taslak kuyrukta kaldı. · Kuyrukta aç | The draft stayed in the queue. · Open the queue |
| Onay bekliyor olarak kuyrukta kaldı. (onay adımı düşerse) | It stayed in the queue awaiting approval. (if the approve step fails) |
| Gün ve saat geçmiş ya da 6 günden uzak (yüklenen video 7 gün saklanır). Yeni bir gün ve saat seç. | The day and time is in the past or more than 6 days away (uploaded videos are kept for 7 days). Pick a new day and time. |
| Video 25 MB’tan büyük. … | The video is larger than 25 MB. … |
| Video boyutu okunamadı. … | The video size could not be read. … |
| Bugünkü 20 video yükleme hakkın doldu. … | You have used today’s 20 video uploads. … |
| Bu video türü bu kanalda desteklenmiyor. MP4 ya da WebM gerekli. | This video type is not supported on this channel. MP4 or WebM is required. |
| Pro’ya geç · Hesap bağla · Hesap sayfası · Giriş yap · Tekrar dene | Upgrade to Pro · Connect account · Account page · Sign in · Try again |

Hata eşlemesi: `plan_required` → /fiyatlar#pl-pro (EN /en/pricing#pl-pro); `not_connected`/`not_found`/`reconnect_required` → /hesap/baglantilar (EN /en/hesap/connections); `email_unverified` → DOGRULA + hesap sayfası; `auth` → giriş; öteki kodlar yayın kuyruğunun HATA metinleri.

### Kapı (09.12)

| Kapı | Sonuç |
|---|---|
| form-worker | 1011/1011 |
| lint (uygulama) | 25 hata / 2 uyarı / 17 izin (taban ile aynı, yeni bulgu yok) |
| kontrast | 0 AA ihlali / 1200 çift |
| headless (127.0.0.1:8813, sahte API) | /video + /en/video: kart eylem satırının altında, 3 çip, açıklama eşitlendi, TikTok bölümü + rıza, Planla, Hikâye notu, boş gönderim hatası; 2100 px'te ızgara satır 3; konsol hatası yok |

### Görünürlük + düğme düzeni (09.12, 2. tur)

Kullanıcı kartı bulamadı (oynatıcının altında, koyu sütunun dibindeydi). Kart artık açık düzenleme panelinin sonunda (akordeonların altında, `#kr-yayin`), üst kenarı amber şerit, başında amber rozetli başlık. Alt çubuk oynatıcının üstünde yüzen hap değil, tam genişlik yapışkan araç şeridi: kopyala düğmeleri ikincil (çizgi), sağda ana eylem "Yayınla / Paylaş" (`#sb-yayin`, kart yokken gizli). Düğme karta kaydırır, başlığa odaklanır, kartı 1,4 sn amber halkayla vurgular (azaltılmış harekette yok). Dar ekranda çubuk akışta; ana eylem tam genişlik üstte, kopyala düğmeleri yan yana. Varlıklar: `studyo-kurgu-yayin.js?v=f2`, `studyo-video.css?v=f16`.

| TR | EN |
|---|---|
| Yayınla / Paylaş (alt çubuk düğmesi, karta götürür) | Publish / Share (bar button, jumps to the card) |

### Alt araç çubuğu kaldırıldı (09.12, 3. tur)

Kullanıcı sonuç altındaki çubuğu gereksiz buldu. Çubuk ve "Yayınla / Paylaş" kısa yolu (`#sb-yayin`) kalktı; işlevler şablona dağıldı: "Sahne metinlerini kopyala" Sahneler grubunda "Sahne ekle"nin yanında, "Açıklamayı kopyala" Gönderi açıklaması grubunda. "Son taslağın · Temizle" ve "Geçmiş'e kaydedildi… Geçmişi aç · Planla" notları koyu başlık şeridinde, "Video taslağın" başlığının yanında küçük metin (boşsa şerit gizli). Görsel stüdyosunda ikinci taslakta araç kaybolma hatası da giderildi (araç eski paneli silmeden önce geri alınır). İnceleme düzeltmeleri: hata yollarında araç geri alınır (önizleme "Tekrar dene" + son taslak), kopyalama hatası toast'ta da görünür, başlıkta sekme sırası görsel sırayla aynı (başlık → not → Yeni taslak), koyu şeritte odak halkası kontrastı, baskıda not rengi, "neden" ipucu kendi satırında. Varlıklar: `studyo-kurgu.js?v=f16`, `studyo-video.css?v=f19`, `studyo-kurgu-yayin.js?v=f3`, `studyo-medya.js?v=ap10`.

| TR | EN |
|---|---|
| Sahne metinlerini kopyala (Sahneler grubunda) | Copy scene texts (in the Scenes group) |
| Açıklamayı kopyala (Gönderi açıklaması grubunda) | Copy caption (in the Post caption group) |

### Hızlı paylaş: YouTube Shorts + LinkedIn (09.12, 4. tur)

Kart iki kanal satırına ayrıldı: **Otomatik paylaş** (sunucu kuyruğu: Instagram Reels/Hikâye, TikTok) ve **Hızlı paylaş** (API'siz: YouTube Shorts, LinkedIn; otomatik kanalı açık olmayan Instagram/TikTok için de). Hızlı paylaşta video tarayıcıda üretilip bir kez iner, kart içinde kalıcı bir kutu açılır: "Açıklamayı kopyala", "Videoyu yeniden indir" ve kanal başına yükleme sayfası bağlantısı (yeni sekme; tıklamada açıklama da kopyalanır). Kanal listesi alınamasa da (oturum yok, `not_ready`, ağ, Pro gerekli) kart gizlenmez; otomatik kanallar kapalı/gizli, hızlı paylaş çalışır. Yalnız hızlı kanal seçiliyse "Ne zaman?" gizlenir ve düğme "Videoyu indir ve paylaş" olur. Açıklama sayacı seçili kanalların en düşük sınırını gösterir (YouTube 5000, LinkedIn 3000, IG/TikTok 2200). Sunucu (form-worker) değişmedi: YouTube yayın sağlayıcısı yok, LinkedIn videoyu reddeder.

| TR | EN |
|---|---|
| Otomatik paylaş | Auto-post |
| Hızlı paylaş | Quick share |
| YouTube Shorts · LinkedIn · Instagram · TikTok | YouTube Shorts · LinkedIn · Instagram · TikTok |
| Videoyu indir ve paylaş | Download and share video |
| Açıklamayı kopyala · Kopyalandı | Copy caption · Copied |
| Videoyu yeniden indir | Download the video again |
| YouTube Studio’yu aç · LinkedIn’de paylaş · Instagram’ı aç · TikTok’u aç | Open YouTube Studio · Share on LinkedIn · Open Instagram · Open TikTok |
| (yeni sekmede açılır) | (opens in a new tab) |
| Otomatik paylaşım şu an kullanılamıyor; hızlı paylaşı kullanabilirsin. | Automatic posting is not available right now; you can use quick share. |
| Bu hesapta otomatik video paylaşımı için açık kanal yok; hızlı paylaşı kullanabilirsin. | There is no open channel for automatic video posting on this account; you can use quick share. |
| YouTube Shorts için video en çok 3 dakika, dikey ya da kare olmalı. | For YouTube Shorts the video must be at most 3 minutes, vertical or square. |
| Açıklama {kanal} için en çok {n} karakter olabilir. | The caption can be at most {n} characters for {channel}. |
| Video indirildi. Açıklamayı kopyalayıp paylaşım sayfasında yükle. | The video was downloaded. Copy the caption and upload it on the share page. |
| Açıklama kopyalandı. · Kopyalanamadı; açıklamayı kutudan seçip kopyala. | Caption copied. · Could not copy; select the caption in the box and copy it. |

Çekişmeli inceleme (2 bulucu + 5 doğrulayıcı) 4 gerçek bulgu verdi, hepsi düzeltildi:
- Hızlı paylaştan sonra kanal listesi hatasının "Tekrar dene"/"Giriş yap" ve Pro uyarısının "Pro’ya geç" bağlantısı siliniyordu; artık geri yazılıyor.
- Otomatik kanal yoksa ilk açık hızlı paylaş kanalı seçili gelir. Bu yüzden "Ne zaman?" gizlenir ve düğme "Videoyu indir ve paylaş" olur.
- Odak, kullanıcı başka bir alanda yazıyorsa kutuya taşınmaz.
- Mobilde bağlantı düğmeleri tam genişlikte. Kutuya `role=group` eklendi.

Kapılar: testler 1011/0, lint yalnız izinli 2 hata, kontrast 0.

### LinkedIn gönderisi + Blog yazısı: Yayınla / Paylaş kartı (09.12, #804)

Video stüdyosundaki kart LinkedIn gönderisi ve Blog yazısı sayfalarına (TR/EN) taşındı. **LinkedIn**: hızlı paylaş — tıklama anında metin kopyalanır ve LinkedIn paylaşım sayfası açılır (otomatik LinkedIn yayını kapalı; `PUBLISH_PLATFORMS` onay işi). **Blog**: LinkedIn hızlı paylaşın yanında **Web sitesi** kanalı — bağlı CMS sitesine (WordPress/Ghost/Webflow…) hemen ya da planlı, taslak ya da yayın olarak gönderir; Pexels kapağı "Fotoğraf: X / Pexels" künyesiyle gider. Worker: `POST /app/cms/:id/push` (rid ile tekrarsız, günde 10, `manual:` yuvası); elle gönderim `send_now=1`, duraklatılmış/hata sitede de saatinde gider ve yeniden başlatma onu takvime taşımaz. Aynı yazı aynı siteye ikinci kez gönderilmez. Blog otomatikte planlı elle gönderim planlı saatiyle görünür. Worker 5c6f9488. Varlıklar: `studyo-linkedin-yayin.js?v=f1`, `studyo-blog-yayin.js?v=f1`, `cms.js?v=f15`.

Öneri (onayda): Reels kancası ve Instagram açıklaması silinmez; OLUŞTUR menüsünden katlanır "Diğer araçlar" grubuna iner, URL/SEO kalır; işlevleri kartlara gömülür ("Açıklama yaz", "Kanca öner"); kullanım verisine göre sonra karar.

### Oluştur › Diğer araçlar (09.12, #806)

Öneri onaylandı, SEO analizi de eklendi. Instagram açıklaması, Reels kancası ve SEO analizi OLUŞTUR grubunun sonundaki katlanır **"Diğer araçlar"** (EN **"More tools"**) grubunda; 33 menülü sayfada (TR/EN/hesap). Sayfa silinmedi, URL/SEO aynı. Grup yalnız kendi araç sayfasında açık gelir. Tam menüde oklu `<details>`, dar rayda simgeler ortalı (ok gizli), çekmecede 2 sütunlu ızgara. Varlık: `studyo.css?v=f19`. Sıradaki (öneri): kart içi yardımcılar — Yayınla kartında "Açıklama yaz", Kısa videoda "Kanca öner".

## AI Video F4 + F5: motor, stüdyo ve menü (14.12)

Yeni sayfa `/ai-video` (EN `/en/ai-video`); `video.html` kabuğundan, `<body data-studyo="aivideo">`, boş `#aivideo-kok`. Arayüz `aivideo.js?v=f2` + `aivideo.css?v=f2` (tam stüdyo: AI brif, şablondan başla, düzenleyici + canvas önizleme, sahne listesi, AI düzeltme (revize), IndexedDB taslakları). F4 dosyaları: `aivideo-palet.js`, `aivideo-sema.js`, `aivideo-motor.js` (hepsi `?v=f1`), telif başlıkları `assets/aivideo/LISANSLAR.txt`'te (AI-Video-Factory ve claude-animated-shorts, MIT). Durumlar: bekle / açık (kalan hak çipi) / kapalı: oturum varsa "AI Video çok yakında" + Kısa video bağlantısı, oturum yoksa "AI Video için giriş yap" (`/hesap/giris?r=%2Fai-video`, EN `/en/hesap/login?r=%2Fen%2Fai-video`) / hata: tekrar dene.

Menü: 37 menülü sayfada (TR/EN/hesap) OLUŞTUR › Kısa video'nun hemen ardından **gizli** "AI Video" bağlantısı (`hidden data-aivideo`); kendi sayfasında görünür + `aria-current` ve bayrak kapalı yanıtta da gizlenmez (menüdeki yer kaybolmasın). `/gen/quota` yanıtında `aivideo:true` gelirse `hak-cip.js av()` bağlantıyı açar, `sessionStorage smc-aivideo` ile sayfa geçişinde beklemeden görünür, kapalı yanıtta gizler; `smc:aivideo` olayı + `smcHak.aivideo={acik,kalan}`. `.st-link[hidden]{display:none}` (flex'e yenilmesin). Palet yedek satırı ve eş anlamlılar bayrağa bağlı.

Bayrak `AIVIDEO_ENABLED`: `""` yalnız yönetici, `"6"` önizleme listesi (virgüllü id), `"1"` tek başına herkes (yalnız kullanıcı 1 için `"1,0"`). wrangler `"6"`.

Turnstile: `aivideo.js` kendi betiğini yüklemez; `studyo-kabuk.js` tek yükleyicisini `Studyo.ts={al,sifirla}` ile paylaşır, AI Video kutusu kabuğun `#turnstile` kimliğini kullanır. `kit-izinli.json` Turnstile istisnası main ile aynı (yalnız hesap-giris, smc-app, studyo-kabuk; onay 09.12); `aivideo.js`'te dış adres ve lint-izin yorumu yok.

İnceleme düzeltmeleri (14.12): revize yanıtı yalnız istek sırasında değişmeyen sahnelere yazılır (taşınan/silinen/düzenlenen sahne atlanır, sayısı söylenir); istemcide gövde sınırı plan 4096, her istek 16384 bayt (revize için ayrı "sahneler çok uzun" metni); "Hakkın düşmedi" notu yalnız AI hatalarında (llm_*, invalid_output, refused), günlük sınırda plan/kullanıcı kapsam metinleri; çıkışta IndexedDB `smc-aivideo-taslak` silinir (smc-hesap + ust-hesap `yerelTemizle`, açık bağlantı `onversionchange` ile kapanır); taslak açılırken sahneler yalnız sahne bazında temizlenir (kullanıcının bölüm/geçiş/efekt/vuruş seçimi korunur); brifte 4:5 seçimine "AI planı dikey (9:16) düzene göre hazırlar" ipucu (servis ORAN 9:16/1:1/16:9); Alt+↑/↓ form alanlarında tarayıcıya bırakılır; Oynat/Duraklat yalnız etiket değiştirir (`aria-pressed` yok).

Yönlendirme: smc-hesap `YOL.aivideo`, `R_RE`; studyo-kabuk `DONUS_RE`, `JETON_YOL`, `AY_TUR` (`/gen/aivideo` → video_gorsel); `YEREL_TAM` `smc-aivideo`. ?v: studyo.css f21, studyo-kabuk f19, hak-cip f13, ust-hesap f19, smc-hesap f24, palet.js f16, palet-veri f3, aivideo.js/css f2, aivideo-palet/sema/motor f1. Test: `smc-aivideo-on.test.mjs`, `aivideo-motor.test.mjs`, `aivideo.test.mjs` (worker).

Kapı (kit lint, uygulama kipi): 125 hata (main 124). Fark yalnız `en/ai-video.html:1 [dil-uyusmaz]`: kural `<html lang="tr">` ister, öteki 25 EN sayfa da aynı hatayı verir (yapısal; EN sayfa eklemek sayıyı bir artırır). AI Video dosyaları (aivideo.js/css, palet/sema/motor) 0 hata; `dis-adres` sayısı değişmedi.
