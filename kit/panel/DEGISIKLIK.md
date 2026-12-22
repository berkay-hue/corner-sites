# Değişiklik kaydı (bulgu turları)

Her tur, bağımsız denetimin bulgularını tek tek ele alır: **Uygulandı**, **Kısmen** (gerekçeli) ya da
**Reddedildi** (kanıtlı). Sürüm notları `CHANGELOG.md`'de, ölçüm çıktıları `kontrol/SONUC.md`'dedir.

## Tur 1 — 06.12.2026 (kit 1.0.0 → 1.1.0)

Girdi: 53 bulgu (yüksek 8, orta 32, düşük 13). Sonuç: **52 Uygulandı (ikisi önerilenden farklı değerle: #13, #33), 1 Kısmen (#17), 0 Reddedildi.**

### Kontroller (düzeltmelerden sonra)

| Kontrol | Sonuç |
|---|---|
| `node --check` | 20 dosya, 0 hata |
| `node kontrol/lint.mjs` | 14 dosya, **0 hata, 0 uyarı**, 2 gerekçeli izin |
| `node kontrol/lint-test.mjs` | 6 örnek, 0 başarısız |
| `node kontrol/kontrast.mjs` | 4 marka × 2 tema, 952 çift (önce 744), **0 AA ihlali** |
| `node kontrol/test/kontrast-tercih.mjs` | 0 hata |
| `node kontrol/font-ozellik.mjs` | cv11/ss01/tnum eksik 0 |
| `node kontrol/alias-fark.mjs` | 0 kapı hatası (0 işaretsiz fark, 0 eksik alias) |
| `token-json.mjs` × 4 | `json/` ile bayt bayt aynı |
| `sayfa-denetim.mjs --kati` (320/390/860/1280/1920 × açık/koyu) | **0 hata, 0 uyarı** |
| `sayfa-denetim.mjs --performans --tekrar 5` | LCP medyan 1864 ms (≤ 2000), INP medyan 40 ms (≤ 100), 3 uyarı (kullanılmayan JS) |

### Gerekçeli sapmalar

- **#17 Kısmen.** Önerilen ölçülebilir karşılıklar eklendi: #1 ad sözlüğü cümlesi yeniden yazıldı, #2 ızgara
  son satır kuralı 860/1280/1920'de `sayfa-denetim` `izgara` ölçümüyle denetleniyor, birçok "İnceleme" satırı
  araç ölçümüne bağlandı. "Bulanıklık / görsel düzen" için güvenilir sayısal vekil yok (sayfa piksel yoğunluğu,
  bileşen sayısı gibi vekiller iyi ve kötü düzeni ayırmıyor); bu koşul YARGIC'te iki bağımsız yargıcın ikili
  (evet/hayır) cümlesine bağlandı, anlaşmazlıkta düşük puan geçer. Kalan öznellik `kontrol/SONUC.md` §4'te
  "ölçülmeyen" olarak yazılı.
- **#13 Uygulandı, değerler farklı.** Bulgu 150 ms RTT / 1,6 Mbps / 750 kbps önerdi; bunlar Lighthouse'un
  *simüle* (Lantern) değerleri. CDP `Network.emulateNetworkConditions` gerçek kısıtlama uyguladığı için
  Lighthouse'un DevTools *uygulanan* Slow 4G değerleri kullanıldı: RTT 562,5 ms (150 × 3,75), indirme
  1474,56 kbps (1,6 Mbps × 0,9), yükleme 675 kbps (750 × 0,9), CPU 4×. Kaynak:
  https://github.com/GoogleChrome/lighthouse/blob/main/core/config/constants.js
  ve https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md
- **#33 Uygulandı, değer farklı.** Önerilen ton aralığı (15–20°) korundu, ama önerilen `#c2410c` seçili satır
  zemini `--ck-sel` üstünde 4.33:1 veriyor (< 4.5, WCAG 1.4.3). Bir basamak koyusu `#b93d0b` (ton ≈ 17°):
  sel 4.70, surface-3 4.84, warn-soft 5.08 (kontrast.mjs 0 ihlal; gerekçe marka-sales.css satır 22).

### Bulgu tablosu

| # | Önem | Karar | Yapılan | Dosyalar |
|---|---|---|---|---|
| 1 | yüksek | Uygulandı | `ham-hata` HATA düzeyine çekildi; iki satıra bölünen `const m = e.message; el.textContent = m` akışı da yakalanıyor; STANDART §0 tablosunda düzey yazılı | kontrol/lint.mjs, STANDART.md, YARGIC.md |
| 2 | yüksek | Uygulandı | Muafiyet yol parçasına göre değil, kitin mutlak `KIT/kontrol` ve `KIT/arastirma` yoluna göre; uygulamadaki `kontrol/` taranır; atlanan dosya sayısı özet satırında | kontrol/lint.mjs |
| 3 | yüksek | Uygulandı | `--uygulama` kipinde renk/z/tipografi HATA kalır; ayrı `--gecis` kipi eklendi (çıktıda "GEÇİŞ KİPİ", 10 puan kanıtı sayılmaz) | kontrol/lint.mjs, STANDART.md, YARGIC.md |
| 4 | yüksek | Uygulandı | `globalThis/self/window` + köşeli parantez diyalog çağrıları, `style.setProperty` (özel özellik hariç), `Object.assign(x.style)`, `.style[`, dış `import`, `sendBeacon/EventSource/WebSocket` yakalanıyor; lint-test örnekleri eklendi | kontrol/lint.mjs, kontrol/test/* |
| 5 | yüksek | Uygulandı | `odakOlc` halka rengini alfa bileştirip ofset bölgesindeki zeminle karşılaştırıyor (≥ 3:1); sonuç tabloda "Halka min oran" | kontrol/sayfa-denetim.mjs, STANDART.md |
| 6 | orta | Uygulandı | Genişlikler tek kaynak STANDART §1.10: 320/390/860/1280/1920; denetim varsayılanı ve YARGIC şablonu eşitlendi; SONUC.md tarihli | kontrol/sayfa-denetim.mjs, STANDART.md, YARGIC.md, kontrol/SONUC.md |
| 7 | orta | Uygulandı | `--kati`: kaba işaretçide < 44 px hedef HATA; YARGIC 10 şartı "`--kati` 0 hata"; 2.5.8 boşluk istisnası ölçülmediği yazılı (daha katı) | kontrol/sayfa-denetim.mjs, YARGIC.md, STANDART.md |
| 8 | orta | Uygulandı | `tasma` ebeveyninden/kutusundan taşan metni ayrıca ölçüyor ("metin" sütunu) | kontrol/sayfa-denetim.mjs, STANDART.md |
| 9 | orta | Uygulandı | Yeni ölçümler: aynı satır denetimleri ±1 px, geçiş süreleri ⊆ `--ck-t-1..4`, diyalog/çekmecede 20 Tab odak tutma, tablist/radiogroup gezici tabindex + ok tuşu | kontrol/sayfa-denetim.mjs, STANDART.md, bilesenler.css |
| 10 | orta | Uygulandı | İki katman: kontrast.mjs token kapısı; sayfa-denetim çizilen her metni alfa bileştirilmiş zemine karşı ölçüyor (4.5 / büyük 3:1) | kontrol/sayfa-denetim.mjs, STANDART.md |
| 11 | orta | Uygulandı | `--uygulama` kipinde koyu tema yoksa `tema-yok` HATA, Açık/Koyu/Sistem seçici yoksa `tema-secici` uyarı; sayfa-denetim `tema` ölçümü (açık ≠ koyu zemin) | kontrol/lint.mjs, kontrol/sayfa-denetim.mjs |
| 12 | orta | Uygulandı | Tek kanıt kuralı ("kanıt yok = eksik"), ≤ 6 için sayısal alt bantlar, iki yargıç protokolü | YARGIC.md |
| 13 | orta | Uygulandı (farklı değer) | `--performans --tekrar N`: LCP/INP, uzun görev, kullanılmayan kod; profil yukarıda | kontrol/sayfa-denetim.mjs, STANDART.md |
| 14 | orta | Uygulandı | İzin özgün (yorumlu) metinden okunuyor, JS'te de çalışıyor; §0 kuralları izne kapalı; gerekçe ≥ 4 harf; özet + `--json`'da listeleniyor; kural başına > 2 izin uyarı | kontrol/lint.mjs |
| 15 | orta | Uygulandı | Tırnaksız `style=`/`on*=`; `srcset/imagesrcset/data/formaction` dış kaynak; h1 statik (lint) + çalışma zamanı (sayfa-denetim) | kontrol/lint.mjs, kontrol/sayfa-denetim.mjs |
| 16 | düşük | Uygulandı | Madde 10 ölçülebilir: halka `--ck-focus` rengi, `--ck-focus-w` kalınlık, ofset kümesi; "marka renginde" çelişkisi kaldırıldı | STANDART.md, tokens.css, kontrol/sayfa-denetim.mjs |
| 17 | düşük | Kısmen | yukarıda | STANDART.md, YARGIC.md, kontrol/sayfa-denetim.mjs, bilesenler.css |
| 18 | düşük | Uygulandı | `tipografi` ölçümü: boy ∈ `--ck-fs-*`, aile ∈ kit aileleri, ağırlık ∈ {400,500,600}, 700 yalnız Inter Tight h1/logo | kontrol/sayfa-denetim.mjs, STANDART.md, bilesenler.css |
| 19 | yüksek | Uygulandı | `prefers-contrast: more` koyu tema (elle + sistem) seçicilerini de kapsıyor; `kontrol/test/kontrast-tercih.mjs` testi | tokens.css, kontrol/test/kontrast-tercih.mjs |
| 20 | orta | Uygulandı | Ray ipucu boşluksuz `::after`, Esc ile `data-gizle` (WCAG 1.4.13) | bilesenler.css, js/bilesenler.js, bilesenler.md |
| 21 | orta | Uygulandı | `.ck-ipucu::before` saydam köprü 6 px boşluğu kapatıyor | bilesenler.css |
| 22 | orta | Uygulandı | forced-colors: alt menü seçili kenarı, hatalı girdi, seçili segment/sekme `Highlight`/`Mark` | bilesenler.css |
| 23 | orta | Uygulandı | Eylemli toast kendiliğinden kapanmaz; bölge `baslat()`'ta önceden kurulur; STANDART metni güncellendi | js/bilesenler.js, bilesenler.md, STANDART.md |
| 24 | orta | Uygulandı | Modal zemin kapatma yalnız pointerdown + click ikisi de zeminde ise; `data-ck-disari-kapat="hayir"` | js/bilesenler.js, bilesenler.md |
| 25 | orta | Uygulandı | `aria-disabled="true"` tıklamaları yakalama aşamasında durduruluyor; yükleniyor durumunda metin görünür kalıyor | js/bilesenler.js, bilesenler.css, bilesenler.md, STANDART.md |
| 26 | orta | Uygulandı | TR sayı ayrıştırıcı (₺, %, binlik nokta, ondalık virgül, NaN sona); diğer sütunlar `Intl.Collator('tr')` | js/bilesenler.js, bilesenler.md |
| 27 | orta | Uygulandı | Eksik çiftler eklendi (durum renkleri × hover/sel/surface-3, link/sel, mute/*-soft, focus/brand, dolgular); warn/sel ve ok/surface-3 düzeltildi; 744 → 952 çift | kontrol/kontrast.mjs, tokens.css, marka/*.css |
| 28 | düşük | Uygulandı | Görünür ipucu varken Esc yalnız onu gizler | js/bilesenler.js, bilesenler.md |
| 29 | düşük | Uygulandı | Radio/checkbox `name` başına tek hata, fieldset'e bağlı, odak ilk öğeye | js/bilesenler.js, bilesenler.md |
| 30 | düşük | Uygulandı | Ortak RTL yardımcısı; sekmelerde ok yönü çevriliyor | js/bilesenler.js, bilesenler.md |
| 31 | düşük | Uygulandı | Menü öğeleri `min-height: max(36px, var(--ck-hit))` | bilesenler.css |
| 32 | düşük | Uygulandı | Kaba işaretçide sık kip satırı 44 px'e çıkar (satır hedef olabilir; normal satır 48 — Tur 2 #6 düzeltmesi) | tokens.css, bilesenler.md |
| 33 | yüksek | Uygulandı (farklı değer) | Sales uyarısı amberden ayrıldı (#b93d0b); yukarıda | marka/marka-sales.css (+ smc/brandcorner başlık notu) |
| 34 | orta | Uygulandı | `> * + *` margin kuralları silindi; ritim yalnız `gap` | ornek/ornek.css |
| 35 | orta | Uygulandı | Seçili öğe dolgu + metin; şerit yuvarlak köşeye değmeyen `::before` çubuk | bilesenler.css |
| 36 | orta | Uygulandı | Odak her markada nötr mavi (`--ck-focus`); seçili/amber durumla karışmaz | marka/marka-*.css, alias/alias-sales.css, STANDART.md |
| 37 | orta | Uygulandı | Hafif `--ck-line-ctrl` (düğme/segment), `line-strong` yalnız girdi kutularında | tokens.css, marka/marka-sales.css, bilesenler.css |
| 38 | orta | Uygulandı | `--ck-tr-sik/-baslik/-etiket` harf aralığı; `font-feature-settings: "cv11","ss01"` | tokens.css, bilesenler.css, kontrol/font-ozellik.mjs |
| 39 | orta | Uygulandı | `fonts.css` + `fonts/` (Inter 400/500/600, Inter Tight 700; latin + latin-ext, `unicode-range`, `font-display: swap`, ölçü eşlenmiş yedek) | fonts.css, fonts/*.woff2, ENTEGRASYON.md |
| 40 | orta | Uygulandı | Koyu yüzeyler açıldı (bg #0f1114, surface #16191d, surface-2 #1a1d22, raised #1f2329), koyu gölgelere iç üst ışık | tokens.css |
| 41 | orta | Uygulandı | Yapışkan th: kapsayıcı `max-height` + `overflow: auto` (kısa tabloda etkisiz) | bilesenler.css |
| 42 | orta | Uygulandı | Seçimde ağırlık sabit; yalnız renk + gösterge | bilesenler.css |
| 43 | orta | Uygulandı | Modal giriş/çıkış (`@starting-style`, `allow-discrete`), `:active` basma, süreler §1.6 ölçeğinde | bilesenler.css |
| 44 | düşük | Uygulandı | Eşmerkezli köşeler: panel 8, öğe 8 − 4 = 4 | bilesenler.css |
| 45 | düşük | Uygulandı | Yan menü ikonu 16 px / 8 px aralık (dar rayda 20 px); KPI grup aralığı ızgarayla aynı | bilesenler.css |
| 46 | yüksek | Uygulandı | 10 eksik değişken alias'a eklendi; `alias-fark.mjs` eksik alias'ı kapı hatası sayıyor | alias/alias-sales.css, kontrol/alias-fark.mjs, ENTEGRASYON.md |
| 47 | orta | Uygulandı | Her değişen satırda `FARK` gerekçesi; tablo elle değil `alias-fark.mjs` ile üretiliyor; işaretsiz fark kapı hatası | alias/alias-sales.css, kontrol/alias-fark.mjs, ENTEGRASYON.md |
| 48 | orta | Uygulandı | `--ck-brand-soft-hover`, `--ck-bad-soft-hover` token'ları; alias bunlara bağlı | tokens.css, marka/marka-sales.css, alias/alias-sales.css |
| 49 | orta | Uygulandı | `data-eski` ile tek seferlik taşıma; SMC'de `smc-tema` yazan 7 dosya satır numarasıyla listelendi, yazıcılar düzeltilmeden taşıma açılmaması kuralı | js/tema-boot.js, ENTEGRASYON.md |
| 50 | orta | Uygulandı | Yüksek kontrast bloğu koyu blokları da yeniyor (#19 ile aynı test) | tokens.css |
| 51 | düşük | Uygulandı | `storage` olayında `ev.key === null` (clear) işleniyor; uyum-sales anahtarı `ckMenu.anahtar`'dan okuyor | js/tema-boot.js, alias/uyum-sales.js |
| 52 | düşük | Uygulandı | theme-color = `--ck-bg` (açık #f6f7f9, koyu #0f1114); ENTEGRASYON adımı + örnek sayfa; elle seçimde meta güncellenir | ENTEGRASYON.md, ornek/index.html, js/tema-boot.js |
| 53 | düşük | Uygulandı | Eşik sözleşmesi: kit CSS ≥ 860 px, uygulama kendi eşiğini kendi kuralında verir (Sales 1280); tema-boot yorumu düzeltildi | STANDART.md, js/tema-boot.js, ENTEGRASYON.md |

### Açık kalanlar (sonraki tur)

- LCP payı ince (medyan 1864 ms, en kötü 1988 ms, eşik 2000).
- Kullanılmayan JS uyarıları (`bilesenler.js` %52.5): bileşen başına bölme ya da tembel yükleme düşünülebilir.
- Sales uygulaması `--uygulama` lint borcu 224 hata (kite geçişten önceki durum; ayrıntı `kontrol/SONUC.md` §3).

## Tur 2 — 06.12.2026 (kit 1.1.0 → 1.2.0)

Girdi: 28 bulgu (7 yüksek, 21 orta, 0 düşük). Sonuç: 24 Uygulandı (#26 karar, #28 yalnız belge olarak), 4 Kısmen (#9, #10, #21, #22), 0 Reddedildi. Kısmen olanlarda yapılmayan bölüm ve gerekçesi satırında yazıyor.

### Kontroller (düzeltmelerden sonra)

| Kontrol | Sonuç |
|---|---|
| `node --check` (20 JS/MJS dosyası) | 0 hata |
| `kontrol/lint.mjs` (kit) | 14 dosya, 0 hata, 0 uyarı, 4 gerekçeli izin (bilesenler.css:40 important, bilesenler.css:182 odak-yok, js/bilesenler.js:24 ve js/tema-boot.js:31 tr-locale) |
| `kontrol/lint-test.mjs` | 6 durum, 0 başarısız |
| `kontrol/kontrast.mjs` | 0 AA ihlali / 1184 çift (Tur 1: 952 çift; yeni token'lar eklendi) |
| kontrast tercih (yüksek kontrast / forced-colors) | 0 hata |
| font özellik denetimi | 0 eksik (Inter Tight'ta cv11/ss01 yok, yalnız bilgi) |
| `kontrol/alias-fark.mjs` | 0 kapı hatası |
| Gzip boyut — JS | 15.3 KiB (bilesenler 12.4 + tema-boot 2.9) ≤ 20 KiB bütçe |
| Gzip boyut — CSS | 17.3 KiB (tokens 4.7 + bilesenler 11.3 + fonts 1.2) > 16 KiB bütçe → bilinen sapma, CHANGELOG 1.2.0 |
| `sayfa-denetim.mjs` duman testi (ornek/) | 0 hata; `--ag-kes`, `--sahte-yanit`, `--ad-tablosu` örnek sayfada test edecek iş bulamadı |

### Bulgu tablosu

| # | önem | Sonuç | Ne yapıldı | Dosyalar |
|---|---|---|---|---|
| 1 | yüksek | Uygulandı | Puan bantları tek değere sabitlendi: 10/9/8/7/5/3/1 (6, 4, 2 verilmez). "Amaç karşılanmıyor" yerine ikili bloklayıcı tablosu: E1 (#11: 390 px'te birincil eylem görünmüyor → ≤ 5), E2 (#12, #5: ana görev Tab ile bitmiyor → ≤ 5); her bant için örnek | YARGIC.md, STANDART.md |
| 2 | yüksek | Uygulandı | Her İnceleme satırının Test sütunu evet/hayır + eşikli soru oldu; §7.4 yeniden yazıldı. Ölçülebilenler betiğe taşındı: `ff` (computed fontVariantNumeric), satır uzunluğu ≤ 80ch, görünür metinde ISO tarih / "1234.5" deseni | YARGIC.md, STANDART.md, kontrol/sayfa-denetim.mjs |
| 3 | yüksek | Uygulandı | `--ag-kes` (çevrimdışı durum), `--sahte-yanit 422,500` (hata durumları), platform yazı tipi denetimi, "Slow 4G" ifadesi netleştirildi; lint'e `ham-govde` (ham hata gövdesi kullanıcıya) kuralı | kontrol/sayfa-denetim.mjs, kontrol/lint.mjs, YARGIC.md |
| 4 | orta | Uygulandı | `--etkilesim tur=` kipi, `data-ck-perf` / `data-ck-perf-disla` öznitelikleri, dışlama kuralları; çıktı adım \| öğe \| kaynak tablosu | kontrol/sayfa-denetim.mjs, STANDART.md, ENTEGRASYON.md |
| 5 | orta | Uygulandı | INP tek cümleyle üç belgede aynı: herhangi bir koşu > 200 ms = HATA (medyan değil) | STANDART.md, YARGIC.md, kontrol/sayfa-denetim.mjs |
| 6 | orta | Uygulandı | Dokunmatik satır 48 px, sık kipte 44 px; Tur 1 #32 satırı düzeltildi; `td` yüksekliği denetimi | STANDART.md, tokens.css, bilesenler.md, DEGISIKLIK.md, kontrol/sayfa-denetim.mjs |
| 7 | orta | Uygulandı | KPI rakamı Inter 600 (`--ck-fw-kpi`); başlık yazı yüzü KPI'da kullanılmıyor | tokens.css, bilesenler.css, STANDART.md |
| 8 | orta | Uygulandı | Ana olmayan KPI fs-24; `hiyerarsi` denetimi (ana KPI tek ve en büyük) | bilesenler.css, kontrol/sayfa-denetim.mjs, STANDART.md |
| 9 | orta | Kısmen | Yapıldı: lint `tr-locale` kuralı (argümansız toUpperCase/toLowerCase, karşılaştırıcısız sort, locale'siz localeCompare), `--dil tr` ile `lang="tr"` denetimi (`dil-uyusmaz`), YARGIC §0 tavan listesi STANDART §0 tablosuyla 1:1 eşlendi. Yapılmadı: ASCII'ye özgü iki kullanım (bilesenler.js:24, tema-boot.js:31 — sabit ASCII anahtar/tema adı karşılaştırması) hata yerine gerekçeli `izin` yorumuyla bırakıldı; Türkçe metin değil, `tr` locale vermek davranışı değiştirmez | kontrol/lint.mjs, kontrol/lint-test.mjs, YARGIC.md, STANDART.md |
| 10 | orta | Kısmen | Yapıldı: `kabuk` satırı (üst çubuk 48 px, marka genişliği = yan menü genişliği iki menü kipinde, birincil eylem ve ilk satırın `bottom ≤ innerHeight`), `--ad-tablosu` (menü metni = h1 = breadcrumb son öğesi = document.title). Kısmen: "görünür ≥ 10 satır" UYARI; HATA yalnız `--kati` ile — boş/az kayıtlı tablolarda yanlış hata vermemesi için | kontrol/sayfa-denetim.mjs, YARGIC.md |
| 11 | orta | Uygulandı | Tema seçici 3 adım denetimi (Açık/Koyu/Sistem, her adımda `data-theme` + kalıcılık) | kontrol/sayfa-denetim.mjs, STANDART.md |
| 12 | yüksek | Uygulandı | Segment kontrol seçili işareti (thumb) ve marka işareti alt çizgisi ≥ 3:1; forced-colors'da `Highlight` | tokens.css, bilesenler.css, marka/*.css, kontrol/kontrast.mjs |
| 13 | orta | Uygulandı | Esc: açık diyalog varsa erken dönüş; `modalAc` önce panel/çekmeceyi kapatır; `aria-haspopup` yalnız menu/true/dialog | js/bilesenler.js, js/bilesenler.mjs, bilesenler.md |
| 14 | orta | Uygulandı | İpucu Esc'te `preventDefault` (modalı kapatmaz); test: ornek modal içindeki ipucu | js/bilesenler.js, js/bilesenler.mjs, ornek/index.html |
| 15 | yüksek | Uygulandı | `--ck-seg-thumb`, `--ck-seg-ic` token'ları (`--ck-seg-ic` değeri `0 0 0 0 transparent`: `none` box-shadow listesinde geçersiz) | tokens.css, bilesenler.css, json/kit-tokens.*.json |
| 16 | orta | Uygulandı | `--ck-hover-raised` (yükseltilmiş yüzey üstü hover) + STANDART kuralı | tokens.css, bilesenler.css, STANDART.md |
| 17 | orta | Kısmen (Tur 3 #21 ile geri alındı) | Nötrler sıcak tona çekildi (iki koyu blok birebir); Tur 3'te akromatik rampaya döndü | tokens.css, json/kit-tokens.*.json |
| 18 | orta | Uygulandı | Sales: açıkta bağlantı = mürekkep + amber alt çizgi (`--ck-link-cizgi`), onay kutusu = mürekkep (`--ck-onay-renk`; amber + beyaz tik 1.7:1) | marka/marka-sales.css, tokens.css, bilesenler.css |
| 19 | orta | Uygulandı | Marka rozeti nötr + nokta; Sales warn-soft #ffede5 (hover #ffe3d6) amber dolgudan ayrıştı; kural STANDART'ta | marka/marka-sales.css, bilesenler.css, STANDART.md |
| 20 | orta | Uygulandı | `.ck-bolum` bileşeni; ornek'teki `ornek-bolum` kaldırıldı; `--ck-tr-bolum` -0.017em | bilesenler.css, tokens.css, ornek/ornek.css, ornek/index.html |
| 21 | orta | Kısmen | Yapıldı: `.ck-izgara--2/--3` grid değiştiricileri, sütun genişliği `max()` ile sınırlı (son satır kartı yayılmaz). Yapılmadı: `@container` — `minmax(max(min(100%, 300px), (100% − boşluk)/N), 1fr)` zaten kapsayıcı genişliğine göre çalışıyor, sarmalayıcıya `container-type` eklemek gerekmiyor (layout containment fixed konumlu menü/ipucunun kapsayıcısını da değiştirir). Varsayılan `.ck-izgara` flex kalır: mevcut sayfalar ona dayanıyor; sabit sütun isteyen değiştirici kullanır | bilesenler.css, bilesenler.md |
| 22 | yüksek | Kısmen | Yapıldı: ENTEGRASYON'a "nereye taşındı" tablosu + grep adımları. Yapılmadı: `uyum-smc.js` — SMC dosyaları kit dışında ve bu görevde yalnız `kit/panel/` yazılabilir; SMC entegrasyonunda yazılacak | ENTEGRASYON.md |
| 23 | yüksek | Uygulandı | JSON'da `hit-dokunmatik` 44 / `hit-dokunmatik-android` 48; ENTEGRASYON §2.7 düzeltildi; §5 kapısı güncellendi | json/kit-tokens.*.json, tokens.css, ENTEGRASYON.md |
| 24 | orta | Uygulandı | `--ck-ust-bg` (= surface-2: #f6f7f9 / #1a1d22); tema-boot theme-color eşlemesi; ENTEGRASYON §1.2, §3 adım 4, §2 sütunu | tokens.css, js/tema-boot.js, ENTEGRASYON.md |
| 25 | orta | Uygulandı | SMC: `--ck-font` / `--ck-font-baslik` Manrope, `--ck-ff: normal` (@font-face SMC'de kalır, CSP font-src 'self') | marka/marka-smc.css, json/kit-tokens.smc.json |
| 26 | orta | Uygulandı (karar) | `marka-crm.css` yazılmadı: CRM Sales markasını kullanıyor (aynı amber, aynı ekip); ayrı dosya iki kopyanın ayrışma riskini getirir. ENTEGRASYON'da CRM = `marka-sales.css` yazıyor | ENTEGRASYON.md, marka/marka-sales.css |
| 27 | orta | Uygulandı | `font-variant-numeric` / feature ayarı `body` ve `.ck-*` üzerinde (`--ck-ff`); sayfa-denetim `ff` denetimi | tokens.css, bilesenler.css, kontrol/sayfa-denetim.mjs |
| 28 | orta | Uygulandı (yalnız belge) | ENTEGRASYON §3 adım 7 altı alt adıma bölündü. Sales uygulama dosyalarına dokunulmadı (görev kısıtı: `sites/salescorner.co/app/` yalnız okunur) | ENTEGRASYON.md |

### Duman testinde bulunan ek düzeltmeler

- `font` kısaltması `tabular-nums`'ı sıfırlıyordu → `font-variant-numeric` kısaltmadan sonra yazıldı.
- ▲▼ işaretleri Inter alt kümesinde yok, Arial'e düşüyordu (sayfa-denetim `platform` HATA) → eğilim okları fontun içindeki ↑ (U+2191) / ↓ (U+2193) ile yazılıyor; kural STANDART'ta.
- Breadcrumb son öğesi ↔ h1 metni uyuşmazlığı ornek'te düzeltildi.
- İlk kare tema izleyicisi (rAF) çalışmıyordu → `body` MutationObserver ile değiştirildi; yenilemede ilk boyamadaki `data-theme` okunuyor.
- Dar ekranda ekmek kırıntısı bağlantısı (`.ck-iz a`) en az `--ck-hit` yükseklikte hedef.

### Reddedilenler

Yok. Kısmen uygulanan dört bulgunun (#9, #10, #21, #22) yapılmayan bölümleri ve gerekçeleri tabloda.

### Açık kalanlar (sonraki tur)

- CSS gzip 17.3 KiB > 16 KiB bütçe (yorumlar ≈ %41; yorumsuz 10.2 KiB) → 1.2.1'de yorumları ayrı belgeye taşıma / küçültülmüş dağıtım.
- `--ag-kes`, `--sahte-yanit`, `--ad-tablosu` gerçek bir uygulama sayfasında (Sales panel) çalıştırılmalı; örnek sayfada test edecek iş yok.
- E2 bloklayıcısı (ana görev Tab ile bitiyor mu) elle denetleniyor; otomatik değil.
- `marka-crm.css` yazılmadı (karar, #26).
- `uyum-smc.js` ve SMC `theme.js` sadeleştirmesi SMC entegrasyonunda.
- JSON → Dart/TS token üreticisi yazılmadı.
- Tur 1'den kalanlar sürüyor: LCP payı ince, `bilesenler.js` kullanılmayan JS payı, Sales `--uygulama` lint borcu.

## Tur 3 — 07.12.2026 (kit 1.2.0 → 1.3.0, yalnız denetim aracı)

Girdi: Sales Corner paneline (app.salescorner.co/app) uygulanan `sayfa-denetim.mjs` koşularında aracın kendi
kusurları. Uygulama tarafı bulgusu değil; token, sınıf ve öznitelikler değişmedi.

| # | Belirti | Kök neden | Karar |
|---|---|---|---|
| 1 | 860 px / açık temada "kabuk yok", "ilk ekranda tablo yok" | Sabit bekleme açılış ekranını ölçüyordu | Uygulandı: `--hazir <seçici>` (+ `--hazir-ms`); süre dolarsa sayfa geneli hata |
| 2 | `#/hesap` gibi adreslerde takılma / önceki sayfayı ölçme | Aynı belge içi gezinmede `loadEventFired` yok | Uygulandı: yükleyici yoksa `Page.reload` |
| 3 | Tema 3 adım "seçici yok" uyarısı | Seçici yalnız Hesap alt sayfasında | Uygulandı: `--tema-sayfa <url>` |
| 4 | Tema testinde TypeError | Eksik `data-deger` seçeneğine tıklama | Uygulandı: hata satırı |
| 5 | Klavye testinde TypeError (`acikDurum`) | Tetikleyici yeniden çizilince işaret DOM'dan düşüyor | Uygulandı: "yeniden çizildi" hatası |
| 6 | Ad tablosunda `""` uyarısı | Yan menüdeki metinsiz logo bağlantısı | Uygulandı: `.ck-ust__marka` hariç |

### Kontroller

| Kontrol | Sonuç |
|---|---|
| `node --check kontrol/sayfa-denetim.mjs` | 0 hata |
| Kit örneği, eski araç (1.2.0) | 0 hata, 0 uyarı |
| Kit örneği, yeni araç (1.3.0) | 0 hata, 0 uyarı (geriye uyumlu: bayraksız davranış aynı) |
| Panel, `--uygulama --ad-tablosu --hazir '.ck-ust' --tema-sayfa '…#/hesap'` (5 genişlik × 2 tema) | 0 hata, 1 uyarı (#6, düzeltildi) |
| Panel, aynı + #6 düzeltmesi (1280 / açık) | 0 hata, 0 uyarı; ad tablosu 12/12 tamam; tema 3 adım 4/4 geçti |

## Tur 4 — 22.12.2026 (kit 1.3.0 → 1.3.1, yalnız `js/bilesenler.js`)

Girdi: SMC Kütüphane sayfa puanlaması (puan turu 2). Kit bileşeninden kaynaklanan iki bulgu ve bir inceleme düzeltmesi; token, sınıf ve CSS değişmedi.

| # | Belirti | Kök neden | Karar |
|---|---|---|---|
| 1 | Ekran okuyucu "Çöp kutusuna taşındı.. Geri al düğmesi bildirimde." okuyor | Canlı bölge metne koşulsuz `'. ' + eylem` ekliyordu | Uygulandı: metin `. ! ? … :` ile bitiyorsa yalnız boşluk; uygulamadaki nokta silme yamaları kaldırılabilir |
| 2 | ⋯ menüsünde ok tuşları çalışmıyor, açılınca odak menüye geçmiyor | Enter/Space ile açılınca odak tetikleyicide kalıyor, açık paneldeyken tetikleyicide ↓ yok sayılıyordu | Uygulandı: açıkken ↓/↑ ilk/son öğe, panelde Home/End; isteğe bağlı `data-ck-acilir-liste` klavyeyle açılışta odağı ilk öğeye taşır (ayrı öznitelik: `data-ck-acilir`'e verilen değer kitin bağlama işaretiyle çakışıyor, panel bağlanmıyordu; tarayıcıda yakalandı). Varsayılan disclosure davranışı (odak tetikleyicide) değişmedi: içinde tema seçici gibi kontroller olan panellerde (hesap menüsü) odak taşımak yanlış olurdu |
| 3 | (inceleme) Kapalı panelde ↓ ilk `.ck-acilir__oge`'ye gidiyordu: hesap menüsünde öğelerden önceki tema seçici atlanıyordu | İlk taslakta kapalı ↓ dalı da öğe süzgecinden geçiyordu | Düzeltildi: özniteliksiz panelde kapalı/açık ↓ 1.3.0 hedefi (ilk odaklanabilir); öğe süzgeci yalnız `-liste` ve ↑ için |

### Kontroller

| Kontrol | Sonuç |
|---|---|
| `node --check js/bilesenler.js` | 0 hata |
| `node kontrol/lint-test.mjs` | 9 örnek, 0 başarısız |
| `node kontrol/lint.mjs` | 15 dosya, 0 hata, 0 uyarı, 4 gerekçeli izin |
| `node kontrol/kontrast.mjs` | 0 AA ihlali / 1200 çift |
