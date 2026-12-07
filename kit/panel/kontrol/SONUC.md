# Denetim sonuçları — kit 1.1.0

Son çalıştırma: 06.12.2026 (Tur 1 düzeltmelerinden sonra), Node v26.5.0, Chrome/158.0.8127.108 (headless).
Komutlar `kit/panel` içinden çalıştırıldı; sayılar araç çıktısından değiştirilmeden aktarıldı.

| Kontrol | Komut | Sonuç |
|---|---|---|
| Sözdizimi | `node --check` (tüm `.js` / `.mjs`) | 20 dosya, 0 hata |
| Kod denetimi (kit) | `node kontrol/lint.mjs` | 14 dosya, 18 atlandı (kontrol/, arastirma/), **0 hata, 0 uyarı**, 2 izin |
| Lint kendi testi | `node kontrol/lint-test.mjs` | 6 örnek, 0 başarısız |
| Kontrast (token) | `node kontrol/kontrast.mjs` | 4 marka × 2 tema, 952 çift, **0 AA ihlali** |
| Yüksek kontrast tercihi | `node kontrol/test/kontrast-tercih.mjs` | 0 hata (açık + koyu + sistem koyu) |
| Font özellikleri | `node kontrol/font-ozellik.mjs` | cv11, ss01, tnum istendi; Inter latin dosyalarında eksik 0 |
| Alias farkı (Sales) | `node kontrol/alias-fark.mjs` | 35 aynı · 45 işaretli FARK · 0 işaretsiz · 0 eksik → **0 kapı hatası** |
| Token JSON eşliği | `node kontrol/token-json.mjs [marka/marka-*.css]` | 4 çıktı `json/kit-tokens.*.json` ile bayt bayt aynı (`cmp`) |
| Sayfa denetimi | `sayfa-denetim.mjs --kati` (5 genişlik × 2 tema) | **0 hata, 0 uyarı** |
| Performans | `sayfa-denetim.mjs --performans --tekrar 5` | LCP medyan **1864 ms** (eşik 2000), INP medyan **40 ms** (eşik 100), 0 hata, 3 uyarı |

İzinler (`lint-izin`): 2 adet, ikisi de gerekçeli; biri `bilesenler.css:175` `odak-yok` (`main` yalnız atlama
bağlantısının hedefi, `tabindex=-1`, halka gereksiz).

## 1. Sayfa denetimi (`--kati`, `ornek/index.html`, yerleşik sunucu + CSP başlığı)

Süre denetimi: 1920 px / açık, `prefers-reduced-motion: no-preference`, 0 ihlal.

| Genişlik | Tema | İşaretçi | Taşma belge/metin | Hedef sayı/<24/<44 | Odak durak/halkasız/örtülü | Halka min oran | Metin sayı/<eşik/min oran | Tipografi ihlali | Klavye aç-kapat | Gezici grup | Konsol | CLS | Hata | Uyarı |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 320 | açık | kaba | 0 / 0 | 60 / 0 / 0 | 45 / 0 / 0 | 5.77 | 132 / 0 / 5.72 | 0 | 5/5 | 5/5 | 0 | 0 | 0 | 0 |
| 320 | koyu | kaba | 0 / 0 | 60 / 0 / 0 | 45 / 0 / 0 | 7.03 | 132 / 0 / 5.96 | 0 | 5/5 | 5/5 | 0 | 0 | 0 | 0 |
| 390 | açık | kaba | 0 / 0 | 60 / 0 / 0 | 45 / 0 / 0 | 5.77 | 132 / 0 / 5.72 | 0 | 5/5 | 5/5 | 0 | 0 | 0 | 0 |
| 390 | koyu | kaba | 0 / 0 | 60 / 0 / 0 | 45 / 0 / 0 | 7.03 | 132 / 0 / 5.96 | 0 | 5/5 | 5/5 | 0 | 0 | 0 | 0 |
| 860 | açık | ince | 0 / 0 | 62 / 0 / 0 | 47 / 0 / 0 | 5.61 | 145 / 0 / 5.72 | 0 | 3/3 | 5/5 | 0 | 0 | 0 | 0 |
| 860 | koyu | ince | 0 / 0 | 62 / 0 / 0 | 47 / 0 / 0 | 6.22 | 145 / 0 / 5.96 | 0 | 3/3 | 5/5 | 0 | 0 | 0 | 0 |
| 1280 | açık | ince | 0 / 0 | 62 / 0 / 0 | 47 / 0 / 0 | 5.61 | 145 / 0 / 5.72 | 0 | 3/3 | 5/5 | 0 | 0 | 0 | 0 |
| 1280 | koyu | ince | 0 / 0 | 62 / 0 / 0 | 47 / 0 / 0 | 6.22 | 145 / 0 / 5.96 | 0 | 3/3 | 5/5 | 0 | 0 | 0 | 0 |
| 1920 | açık | ince | 0 / 0 | 62 / 0 / 0 | 47 / 0 / 0 | 5.61 | 145 / 0 / 5.72 | 0 | 3/3 | 5/5 | 0 | 0 | 0 | 0 |
| 1920 | koyu | ince | 0 / 0 | 62 / 0 / 0 | 47 / 0 / 0 | 6.22 | 145 / 0 / 5.96 | 0 | 3/3 | 5/5 | 0 | 0 | 0 | 0 |

Bu koşudan sonra `sayfa-denetim.mjs`'te yalnız çalıştırıcı değişti (eski `DevToolsActivePort` dosyasını yok sayma,
hata sonrası `Browser.close` zaman sınırı); ölçüm kodu değişmedi. Performans koşusu yeni sürümle yapıldı.

## 2. Performans (STANDART #14/#15 laboratuvar protokolü)

390 px, açık tema, dokunmatik, önbellek kapalı. Kısıtlama Lighthouse "Slow 4G" DevTools uygulanan değerleri:
RTT 562,5 ms, indirme 1474,56 kbps, yükleme 675 kbps, CPU 4×. 5 koşu, medyan alınır.

| Koşu | LCP ms | LCP öğesi | INP ms | Uzun görev |
|---|---|---|---|---|
| 1 | 1924 | p.ck-sayfa-bas__alt | 40 | 0 |
| 2 | 1864 | p.ck-sayfa-bas__alt | 32 | 0 |
| 3 | 1852 | p.ck-sayfa-bas__alt | 32 | 0 |
| 4 | 1860 | p.ck-sayfa-bas__alt | 40 | 0 |
| 5 | 1988 | p.ck-sayfa-bas__alt | 40 | 0 |

Medyan LCP 1864 ms, INP 40 ms. LCP payı ince (en kötü koşu 1988 ms): sayfa ağırlığı artarsa eşik aşılabilir.

Kullanılmayan kod (aynı etkileşim listesi sonunda):

| Dosya | Tür | Boy (JS bayt, CSS karakter) | Kullanılmayan % |
|---|---|---|---|
| js/tema-boot.js | JS | 6520 | 20.5 (uyarı) |
| js/bilesenler.js | JS | 39022 | 52.5 (uyarı) |
| ornek/ornek.js | JS | 8143 | 52.9 (uyarı) |
| tokens.css | CSS | 12850 | 50.4 |
| bilesenler.css | CSS | 46609 | 41.3 |
| fonts.css | CSS | 4448 | 100 (yalnız `@font-face`; kural kapsamı bunları "kullanılmış" saymaz) |
| marka/marka-sales.css | CSS | 2625 | 100 (Sales varsayılan marka; neden ayrıştırılmadı, etkileşim listesi marka segmentini değiştirmiş olabilir) |
| marka/marka-smc.css | CSS | 2144 | 77.8 |
| ornek/ornek.css | CSS | 1207 | 58.9 |

JS uyarıları beklenen: `bilesenler.js` tüm bileşenleri tek dosyada taşır, örnek sayfa her bileşeni etkileşimle
açmaz. CSS kapsamı yalnız bilgi amaçlıdır (eşik yok).

## 3. Sales uygulaması, mevcut durum (`lint.mjs --uygulama ../../sites/salescorner.co/app`)

Not: başka iş akışı bu klasörü düzenlerken alınmış anlık görüntü; kite geçişten ÖNCEKİ borçtur. Tur 1'de
`--uygulama` kipi sıkılaştırıldı (renk/z/tipografi HATA), bu yüzden sayı 1.0.0 raporundan yüksek.

`lint: 11 dosya, 0 atlandı, 224 hata, 2 uyarı`

| Kural | Sayı | Not |
|---|---|---|
| `tip-sabit` | 126 | sabit px yazı boyları; `--fs-*` alias'ına geçince düşer |
| `renk-sabit` | 42 | token blokları silinince (ENTEGRASYON §3 adım 4) büyük kısmı düşer |
| `html-enjeksiyon` | 35 | §0, izinle susturulamaz |
| `ham-hata` | 11 | `e.message` kullanıcıya gösteriliyor |
| `important` | 6 | app.css |
| `z-sabit` | 4 | app.css |
| uyarı `main-yok`, `tema-secici` | 1 + 1 | |

`--gecis` ile: 52 hata, 174 uyarı (geçiş kipi, 10 puan kanıtı sayılmaz).

## 4. Ölçülmeyenler

- Bulanıklık / görsel düzen yargısı: sayısal vekil yok; YARGIC iki yargıç protokolüyle ikili cümle olarak verilir.
- WCAG 2.5.8 boşluk istisnası (24 px daire çakışmaması): ölçülmez; 24 px altı her hedef hata sayılır (daha katı).
