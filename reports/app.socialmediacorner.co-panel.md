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
