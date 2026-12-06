# 02 — Erişilebilirlik ve performans: ölçülebilir eşikler

Tarih: 2026-12-06 · Kapsam: panel kiti (Sales Corner paneliyle başlıyor, sonra öteki Corner sistemlerine taşınacak).
Amaç: "10 puan"ı sezgiyle değil, **eşik + otomatik ölçüm + kaynak** üçlüsüyle tanımlamak. Her madde için: eşik → nasıl otomatik ölçülür → kaynak.

Okuma kuralı:
- **Zorunlu (AA)**: WCAG 2.2 AA. Kitin geçmesi şart.
- **Kit hedefi**: AA'nın üstü (AAA ya da platform kılavuzu). "10'a en yakın" sonuç için kitin seçtiği çizgi; gerekçesi yanında.
- **Bilgi**: APCA gibi, şimdilik bağlayıcı olmayan ölçüler.

Bu belgedeki kontrast ve font sayıları elle tahmin değil, aşağıdaki betiklerle hesaplandı (hepsi yerel, dış istek yok):
- `/Users/berkayyalcin/serit-sales/kit/panel/arastirma/araclar/kontrast.mjs`: WCAG 2.x oranı + APCA 0.0.98G-4g Lc.
- `/Users/berkayyalcin/serit-sales/kit/panel/arastirma/araclar/metrik.mjs`: WOFF2/TTF'den head/hhea/OS2/hmtx/cmap okur.
- `/Users/berkayyalcin/serit-sales/kit/panel/arastirma/araclar/agirlik.mjs`: panelin kendi Türkçe arayüz metninden harf sıklığı çıkarıp yedek font `size-adjust` değerlerini hesaplar.

---

## 0. Özet tablo

| # | Konu | Eşik (zorunlu) | Kit hedefi | Otomatik ölçüm | Kaynak |
|---|---|---|---|---|---|
| 1 | Metin kontrastı (1.4.3) | 4.5:1 normal, 3:1 büyük (≥24px ya da ≥18.66px kalın) | Gövde 7:1'e yakın (AAA 1.4.6); hiçbir okunacak metin <4.5:1 değil | axe `color-contrast` + token çifti betiği | https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html |
| 2 | Metin dışı kontrast (1.4.11) | 3:1 (arayüz bileşeni sınırı, durum göstergesi, anlamlı grafik) | Seçili durum göstergesi dahil her durum 3:1 | Token çifti betiği + ekran görüntüsü piksel farkı | https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html |
| 3 | Odak görünür (2.4.7) | Klavye odağı görünür | 2.4.13 (AAA) ölçüsünü de geç | CDP Tab döngüsü + odaklı/odaksız ekran farkı | https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html |
| 4 | Odak gizlenmez (2.4.11) | Odaklı öğe yapışkan başlık/alt çubuk altında **tamamen** gizli kalmaz | 2.4.12 (AAA): hiçbir kısmı gizlenmez | Odak sonrası bbox ile fixed/sticky öğe kesişimi | https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html |
| 5 | Odak görünümü (2.4.13, AAA) | ≥2 CSS px kalın çevre alanı kadar alan, odaklı/odaksız aynı pikseller arasında ≥3:1 | Kit hedefi olarak zorunlu say | Ekran farkı piksel sayımı | https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html |
| 6 | Hedef boyutu (2.5.8) | ≥24×24 CSS px ya da 24 px çaplı daire boşluk istisnası | `pointer:coarse` altında ≥44×44 (WCAG 2.5.5 AAA, Apple HIG 44 pt); Material 48 dp | Tüm etkileşimli öğelerin bbox'ı + daire çakışma hesabı | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html |
| 7 | Yeniden akış (1.4.10) | 320 CSS px genişlikte yatay kaydırma yok (2B içerik hariç) | 320 px'te metin kırpılmaz, işlev kaybı yok | CDP 320 px görünüm + `scrollWidth` + kırpılma taraması | https://www.w3.org/WAI/WCAG22/Understanding/reflow.html |
| 8 | Metin aralığı (1.4.12) | line-height 1.5, paragraf sonrası 2em, harf 0.12em, kelime 0.16em uygulanınca içerik/işlev kaybı yok | Aynı | CDP ile stil enjekte + taşma/kırpılma farkı | https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html |
| 9 | Etkileşim hareketi (2.3.3, AAA) | Etkileşimle tetiklenen hareket kapatılabilir | `prefers-reduced-motion: reduce` altında transform/kayma yok | CDP medya emülasyonu + `document.getAnimations()` | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html |
| 10 | Üzerine gelince/odakta içerik (1.4.13) | Kapatılabilir (Esc), üzerine gelinebilir, kalıcı | `title=` ipucu yerine kit tooltip'i | Statik tarama (`title=`) + CDP Esc testi | https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html |
| 11 | APCA (bilgi) | Bağlayıcı değil | Gövde Lc ≥75, ikincil metin Lc ≥60, ipucu/devre dışı Lc ≥30 | Aynı betik | https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html |
| 12 | APG klavye sözleşmeleri | WCAG 2.1.1 / 4.1.2 | Bölüm 3'teki tuş tabloları birebir | CDP `Input.dispatchKeyEvent` senaryoları + ARIA durum okuması | https://www.w3.org/WAI/ARIA/apg/patterns/ |
| 13 | LCP | ≤2.5 s (p75) | ≤2.0 s laboratuvarda yavaş 4G + 4× CPU | PerformanceObserver + web-vitals (kendi sunucusundan) | https://web.dev/articles/lcp |
| 14 | INP | ≤200 ms (p75) | Laboratuvarda her senaryo etkileşimi ≤100 ms | CDP gerçek girdi + Event Timing | https://web.dev/articles/inp |
| 15 | CLS | ≤0.1 (p75) | 0.02 altı; font değişiminde kayma ≈0 | `layout-shift` girdileri | https://web.dev/articles/cls |
| 16 | JS/CSS bütçesi | Standart yok; referans: JS-ağırlıklı sitede 3 s için 365 KiB JS (sıkıştırılmış) | Kit çekirdeği JS ≤20 KiB gz, CSS ≤16 KiB gz (öneri, gerekçe 4.2) | `Network.loadingFinished.encodedDataLength` toplamı | https://infrequently.org/2024/01/performance-inequality-gap-2024/ |
| 17 | Font yükleme | swap + kendi sunucusu | Türkçe metinde yedek fonta düşen glif yok; font değişiminde CLS ≈0 | `CSS.getPlatformFontsForNode` + ağ kaydı | https://web.dev/articles/font-best-practices |
| 18 | Tema | `color-scheme` + `theme-color` doğru | Boyamadan önce tema; yanlış temalı kare yok | Tracing ekran kareleri + piksel örnekleme | https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme |
| 19 | forced-colors / prefers-contrast | WCAG doğrudan istemez; 1.4.11 ve 2.4.7 bu modlarda da geçmeli | Seçili durum ve odak forced-colors'ta görünür | CDP `forced-colors: active` + ekran görüntüsü | https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors |

---

## 1. WCAG 2.2 AA eşikleri ve otomatik ölçüm

Ana metin: https://www.w3.org/TR/WCAG22/

### 1.1 Metin kontrastı — 1.4.3 (AA), 1.4.6 (AAA)
- **Eşik**: normal metin 4.5:1; büyük metin 3:1. "Büyük" = en az 18 pt (≈24 CSS px) ya da 14 pt kalın (≈18.66 CSS px, 700). Panelin en büyük metni 24 px (K3 ölçeği) olduğundan pratikte **neredeyse her metin 4.5:1'e tabi**.
- AAA (1.4.6): 7:1 / 4.5:1. Kit hedefi: gövde ve birincil metin AAA; ikincil (meta) metin en az AA ve APCA Lc ≥60.
- İstisna: devre dışı bileşen metni, salt dekor, logo. `aria-hidden` dekoratif ayırıcı (ör. kırıntıdaki `/`) bu istisnaya girer.
- **Otomatik ölçüm**:
  1. Token düzeyi (derleme yok, hızlı): `node araclar/kontrast.mjs` — tüm ön/arka token çiftleri tablosu. Kitte her tema token'ı değişince CI benzeri yerel kapı olarak koşar.
  2. Sayfa düzeyi: axe-core `color-contrast` kuralı (yerel dosyadan enjekte; CSP `script-src 'self'` sayfaya betik eklemeyi engellerse CDP `Page.setBypassCSP({enabled:true})` yalnız test oturumunda açılır). axe yarı saydam/degrade arka planı "incomplete" döndürür; bunlar için ekran görüntüsünden piksel örnekleme yapılır.
  3. Her sayfa **açık, koyu, Sistem(açık), Sistem(koyu)** ve `forced-colors` altında ayrı koşulur (CDP `Emulation.setEmulatedMedia`, `localStorage sc_tema` önceden `Page.addScriptToEvaluateOnNewDocument` ile yazılır).
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html · https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced.html · axe kuralları: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md

### 1.2 Metin dışı kontrast — 1.4.11 (AA)
- **Eşik**: 3:1 komşu renge karşı — (a) bileşeni tanımlamak için gereken görsel sınır (giriş kutusu kenarı, dolgusuz düğmenin kenarı), (b) **durum göstergeleri** (seçili, işaretli, odak), (c) anlamı olan grafik (ikon tek başına anlam taşıyorsa, grafik çizgisi).
- Arka planı belirgin dolgulu düğmede kenar şart değil; dolgunun kendisi bileşeni tanımlar. Ama amber dolgu (#ffb71b) açık zeminde 1.74:1 → **dolgu bileşeni tanımlıyorsa** etiket metni yeterli sayılır (Understanding 1.4.11 "metin varsa sınır gerekmez" yorumu); dolgu tek başına "seçili" anlamı taşıyorsa ek gösterge gerekir.
- **Otomatik ölçüm**: token çiftleri (betik) + durum farkı testi: bileşenin seçili ve seçilmemiş hâllerinin ekran görüntüsü alınır; değişen piksellerin en az biri seçili/seçilmemiş arasında ≥3:1 olmalı (2.4.13'teki piksel farkı yöntemiyle aynı kod).
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html

### 1.3 Odak görünür — 2.4.7 (AA), Odak görünümü — 2.4.13 (AAA)
- **2.4.7 eşiği**: klavyeyle çalışan her arayüzde odak göstergesi görünür. Sayısal eşik yok.
- **2.4.13 eşiği (kit hedefi olarak zorunlu)**: odak göstergesinin alanı, odaksız bileşenin **2 CSS px kalın çevresi** kadar alana eşit ya da büyük; o pikseller odaklı ve odaksız hâl arasında **≥3:1** değişir. Gösterge yazar tarafından gizlenmemeli.
- Pratik kural: `outline: 2px solid var(--focus); outline-offset: 2px` ve `--focus` her iki temada her komşu yüzeye karşı ≥3:1. `box-shadow` ile yapılan halka **forced-colors'ta silinir**; ana gösterge `outline` olmalı (box-shadow yalnız ek süs).
- **Otomatik ölçüm (CDP)**:
  1. `Input.dispatchKeyEvent` ile Tab (gerçek klavye olayı; `:focus-visible` ancak böyle tetiklenir).
  2. `document.activeElement.getBoundingClientRect()` → bbox 8 px şişirilip `Page.captureScreenshot({clip})`.
  3. Shift+Tab ile geri, aynı klip ikinci kez. İki görüntü piksel piksel karşılaştırılır; WCAG oranı ≥3:1 olan değişen piksel sayısı ≥ `2 × çevre(px) × DPR²` ise geçer.
  4. Hızlı ön filtre: `getComputedStyle(el).outlineStyle !== 'none'` ya da `outlineWidth >= 2px`.
  5. Tab sırası tam turu: odak `body`'ye düşmeden ve görünmez öğeye gitmeden döngü tamamlanmalı (`inert` çekmece kapalıyken içindeki bağlantıya odak gitmemeli).
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html · https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html · CDP Input: https://chromedevtools.github.io/devtools-protocol/tot/Input/

### 1.4 Odak gizlenmez — 2.4.11 (AA), 2.4.12 (AAA)
- **Eşik (AA)**: odak alan öğe, yazarın oluşturduğu içerik (yapışkan üst çubuk, yapışkan alt eylem çubuğu, çerez bandı) tarafından **tamamen** örtülmez. AAA: hiçbir kısmı örtülmez.
- Kit hedefi: AAA. Çözüm kalıbı: `html { scroll-padding-block: <üst çubuk yüksekliği> <alt çubuk yüksekliği + boşluk> }` — tarayıcı odak kaydırmasında bu payı korur.
- **Otomatik ölçüm**: her Tab adımında odaklı öğe bbox'ı ile `position: fixed|sticky` olan ve görünür tüm öğelerin bbox'larının kesişimi; AA = kesişim alanı < bbox alanı; AAA = kesişim 0. Ayrıca bbox'ın 5 noktasında (`elementsFromPoint`) en üstteki öğe odaklı öğe ya da onun alt öğesi olmalı.
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html · https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-enhanced.html

### 1.5 Hedef boyutu — 2.5.8 (AA), 2.5.5 (AAA), platform kılavuzları
- **Eşik (AA)**: işaretçi hedefi ≥24×24 CSS px; değilse, hedefin merkezine konan 24 px çaplı daire başka hedefle ya da başka hedefin dairesiyle kesişmemeli. İstisnalar: cümle içi bağlantı, eşdeğer başka kontrol, tarayıcı varsayılan kontrolü, zorunlu sunum.
- **AAA 2.5.5**: 44×44 CSS px.
- **Platform**: Apple HIG en az 44×44 pt; Material 3 en az 48×48 dp dokunma hedefi.
- **Kit hedefi**: masaüstünde (ince işaretçi) ≥32 px kontrol yüksekliği (24 eşiğinin üstünde, yoğun panel için), `@media (pointer:coarse)` altında görünür kontrol ya da dokunma alanı ≥44×44; birincil mobil eylemler 48.
- **Otomatik ölçüm**: seçici `a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=radio],[role=checkbox],[role=switch],[role=menuitem],[role=option],[tabindex]:not([tabindex="-1"])`; görünür olanların bbox'ı. w,h ≥24 değilse daire çakışma testi (merkezler arası uzaklık < 24 ise kalır). Dokunma modu: `Emulation.setTouchEmulationEnabled({enabled:true})` + `Emulation.setDeviceMetricsOverride({mobile:true,...})`; koşmadan önce `matchMedia('(pointer:coarse)').matches === true` doğrulanır; sonra eşik 44. axe-core'da `target-size` kuralı (wcag22aa etiketi) da var.
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html · https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html · https://developer.apple.com/design/human-interface-guidelines/accessibility · https://m3.material.io/foundations/designing/structure

### 1.6 Yeniden akış — 1.4.10 (AA)
- **Eşik**: dikey kayan içerik 320 CSS px genişlikte (1280 px'te %400 yakınlaştırmaya eşdeğer), yatay kayan içerik 256 CSS px yükseklikte iki boyutlu kaydırma gerektirmez. İstisna: anlamı için 2B düzen gereken içerik (veri tablosu, harita, diyagram).
- **Otomatik ölçüm**: `Emulation.setDeviceMetricsOverride({width:320,height:640,deviceScaleFactor:1,mobile:false})` (mobile:false → yakınlaştırmayı taklit eder, mobil görünüm kurallarını değil). Kontroller:
  1. `document.scrollingElement.scrollWidth <= innerWidth + 1`.
  2. Sağ kenarı 320'yi aşan öğeler listesi; izinli kaydırma kapları (`.scroll-x`, `table` sarmalayıcısı, `[data-2b]`) dışındakiler hata.
  3. Kırpılma: `overflow:hidden` ve `scrollWidth > clientWidth` olan, `text-overflow: ellipsis` ile tam metni başka yoldan (title değil, görünür ya da açılabilir) sunmayan öğeler.
  4. Yatay kaydırma kabı varsa klavyeyle kaydırılabilir mi: axe `scrollable-region-focusable`.
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/reflow.html

### 1.7 Metin aralığı — 1.4.12 (AA)
- **Eşik**: kullanıcı şunları uyguladığında içerik/işlev kaybı yok: satır yüksekliği yazı boyutunun 1.5 katı, paragraf sonrası 2 kat, harf aralığı 0.12 kat, kelime aralığı 0.16 kat.
- **Otomatik ölçüm**: CDP `CSS.createStyleSheet` + `CSS.addRule` (ya da `Runtime.evaluate` ile `<style>` ekleme; yalnız test oturumunda, ürün kodunda satır içi stil kuralı ihlal edilmez):
  `* { line-height:1.5 !important; letter-spacing:.12em !important; word-spacing:.16em !important } p { margin-bottom:2em !important }`.
  Önce/sonra karşılaştırması: (a) yeni oluşan `scrollHeight > clientHeight` + `overflow != visible` öğeler, (b) yeni üç nokta kırpmaları, (c) metin kutularının kardeşleriyle çakışması. **Sabit yükseklik** (`height:35px` gibi) ve `white-space:nowrap` en sık hata kaynağı; kit kontrollerinde `height` yerine `min-height` kullanılır.
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html

### 1.8 Hareket — 2.3.3 (AAA), 2.2.2 (A)
- **Eşik 2.3.3**: etkileşimle tetiklenen hareket animasyonu, işlev için zorunlu değilse kapatılabilir. Endüstri karşılığı: `prefers-reduced-motion: reduce`.
- **2.2.2**: 5 saniyeden uzun, otomatik başlayan hareketli içerik durdurulabilir. Yükleme göstergesi (spinner) bir ön yükleme evresinin parçası sayılır.
- **Kit hedefi**: `reduce` altında transform/kayma/ölçek animasyonu yok, `scroll-behavior: smooth` yalnız `no-preference` altında; opaklık geçişi ≤150 ms kalabilir (vestibüler tetik değil); spinner kalır ama alternatif metinli (`role=status`).
- **Otomatik ölçüm**: `Emulation.setEmulatedMedia({features:[{name:'prefers-reduced-motion',value:'reduce'}]})`; senaryo etkileşimlerinden sonra `document.getAnimations()` listesi ve CDP `Animation.enable` + `Animation.animationStarted` olayları. Kural: `reduce` altında, spinner dışında, `transform`/`translate`/`scale`/`top`/`left` özelliği değişen ve süresi >0 olan animasyon 0 adet.
- Kaynak: https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html · https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html · https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion · CDP Animation: https://chromedevtools.github.io/devtools-protocol/tot/Animation/

### 1.9 Ek (kit için gerekli, görev listesinin dışında ama 10 puanı doğrudan etkiler)
- **1.4.13 Üzerine gelince/odakta içerik**: ipucu Esc ile kapanır, imleç ipucunun üstüne gelince kaybolmaz, kullanıcı kapatana dek kalır. `title=` özniteliği klavye ve dokunmatikte görünmez → anlam taşıyan `title` kit tooltip'ine taşınır (Bölüm 3.7). https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html
- **3.3.1 Hata tanımlama + 4.1.3 Durum mesajları**: hatalı alana `aria-invalid="true"` + `aria-describedby` ile hata metni; başarı/bilgi mesajları `role=status`. Ham hata kullanıcıya gösterilmez kuralıyla uyumlu: kullanıcıya Türkçe, eyleme dönük metin. https://www.w3.org/WAI/WCAG22/Understanding/error-identification.html · https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html

---

## 2. APCA Lc hedefleri (bilgi amaçlı)

APCA, WCAG 3 taslağı için önerilen algısal kontrast modeli; **WCAG 2.2 uyumluluğu için geçerli değil**, yalnız ek kalite sinyali. Lc işaretlidir (pozitif = açık zeminde koyu metin, negatif = koyu zeminde açık metin); eşikler mutlak değerle okunur.

| Lc | Kullanım (APCA belgesinden özet) |
|---|---|
| 90 | Tercih edilen; gövde metni sütunları |
| 75 | Gövde metni alt sınırı (ör. 18px/400, 16px/500, 14px/700) |
| 60 | Gövde dışı içerik metni alt sınırı (ör. 24px/400, 18px/600, 16px/700) |
| 45 | Büyük/kalın başlık (36px normal, 24px kalın), ince ayrıntılı ikon |
| 30 | Diğer metin için mutlak alt sınır: yer tutucu, devre dışı, telif notu |
| 15 | Metin dışı mutlak alt sınır (ayırıcı, kalın odak çizgisi) |

Notlar: APCA boyutları x-yüksekliği oranı 0.52 olan Helvetica/Arial referansıyla verilir. Inter'in x-yüksekliği 1118/2048 = **0.546** (betikle okundu) → referanstan biraz büyük, yani aynı px'te biraz daha okunaklı; düzeltme gerekmez.

**Kit hedefi (bilgi)**: 14 px gövde metni |Lc| ≥75; 13 px meta |Lc| ≥60; yer tutucu/devre dışı |Lc| ≥30; odak halkası |Lc| ≥45 (2 px ince çizgi olduğu için 15 yetmez).

Ölçüm: `node araclar/kontrast.mjs` (APCA 0.0.98G-4g sabitleri). Kaynak: https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html · WCAG 3 taslağı: https://www.w3.org/TR/wcag-3.0/

---

## 3. ARIA APG desenleri — klavye sözleşmeleri

Genel kural: **önce yerel HTML** (`<button>`, `<details>`, `<dialog>`, `<input type=radio>`), ARIA yalnız yerel eleman yetmezse. Her desen için otomatik test: CDP `Input.dispatchKeyEvent` ile tuş dizisi → `document.activeElement` ve ARIA durumları (`aria-checked/selected/expanded`) beklenen tabloyla karşılaştırılır. Türkçe metinle eşleştirme (combobox, harfle atlama) `toLocaleLowerCase('tr')` ve `Intl.Collator('tr', {sensitivity:'base'})` ile yapılır; aksi halde `I/ı/İ/i` eşleşmesi bozulur.

### 3.1 Radiogroup (tema seçici gibi)
- Roller: `role=radiogroup` (+ `aria-labelledby`), çocuklar `role=radio` + `aria-checked`.
- Tab: gruba bir kez girer; odak seçili radyoya (seçili yoksa ilkine). **Roving tabindex**: seçili 0, öteki -1.
- ↓/→: sonrakine geç **ve seç** (sonda başa sarar). ↑/←: öncekine geç ve seç. Space: odaktakini seç (seçili değilse).
- Test: Tab → aktif öğe `aria-checked=true` olan; → üç kez → seçim döngüsü; her adımda yalnız bir `aria-checked=true`.
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/radio/

### 3.2 Menu button (eylem menüsü)
- Gerçek `role=menu` kullanılırsa sözleşme ağırdır: düğmede `aria-haspopup="menu"` (ya da `true`) + `aria-expanded`; Enter/Space/↓ açar ve ilk öğeye odaklar, ↑ açar ve son öğeye; menüde ↑/↓ döner, Home/End, harfle atlama, Esc kapatır ve odağı düğmeye döndürür; Tab menüyü kapatır. Öğeler `role=menuitem` ve `tabindex=-1`.
- **Kit kararı (öneri)**: gezinme/bağlantı listeleri için menu değil **disclosure** (3.4) kullanılır; `role=menu` yalnız uygulama tarzı komut listeleri için ve tüm tuşlar uygulanırsa. Yarım uygulanmış `role=menu`, hiç olmamasından kötüdür (ekran okuyucu tuşları menüye yönlendirir).
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/menu-button/ · https://www.w3.org/WAI/ARIA/apg/patterns/menubar/

### 3.3 Tabs
- Roller: `role=tablist` (+ ad), `role=tab` (+ `aria-selected`, `aria-controls`), `role=tabpanel` (+ `aria-labelledby`; içinde odaklanabilir öğe yoksa `tabindex=0`).
- Tab: listeye girerken seçili sekmeye; listeden çıkarken panele. ←/→: önceki/sonraki (döner), Home/End: ilk/son. **Otomatik etkinleştirme** (ok tuşu seçer) panel anında hazırsa; panel ağsa/yavaşsa **elle etkinleştirme** (ok odaklar, Enter/Space seçer). Dikey listede `aria-orientation=vertical` + ↑/↓.
- Uyarı: tablist ile görsel "segmented filter" aynı şey değil; panel değişmiyorsa (sadece filtre) `radiogroup` ya da `aria-pressed` düğme grubu doğru semantiktir.
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/

### 3.4 Disclosure (göster/gizle)
- `<button aria-expanded aria-controls>` ya da yerel `<details><summary>` (Chrome/Safari/Firefox genişleme durumunu kendisi bildirir). Enter/Space aç/kapa. Esc ve dışarı tıklama ile kapanma desenin zorunlu parçası değil; açılır panel (popover) gibi davranıyorsa kit ekler ve odağı tetikleyiciye geri verir.
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/

### 3.5 Dialog (modal)
- Yerel `<dialog>` + `showModal()`: arka plan inert olur (odak hapsi doğal), Esc `cancel` olayıyla kapatır, `::backdrop` gelir. `role=dialog` + `aria-modal=true` + `aria-labelledby` elle kurulursa odak hapsi, Esc ve arka planın `inert` yapılması elle yazılmalı.
- Açılınca odak: ilk anlamlı öğe (yıkıcı eylemde "Vazgeç"), uzun içerikte başlık (`tabindex=-1`). Kapanınca odak **tetikleyiciye döner** (tarayıcı desteği değişken; kit açıkça geri verir). Tab/Shift+Tab diyalog içinde döner.
- `confirm/alert/prompt` yasağının karşılığı: kitin onay diyaloğu bu desen.
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ · https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element

### 3.6 Combobox (otomatik tamamlamalı seçim)
- `input role=combobox` + `aria-expanded` + `aria-controls` (listbox) + `aria-autocomplete="list"`; liste `role=listbox`, öğeler `role=option` + `aria-selected`. Odak input'ta kalır; aktif seçenek `aria-activedescendant` ile bildirilir.
- ↓: listeyi açar / sonraki seçenek; ↑: önceki; Enter: seçeneği kabul eder ve kapatır; Esc: açıksa kapatır, kapalıysa (isteğe bağlı) temizler; Alt+↓ açar; Home/End input içinde imleç. Yazdıkça filtre; sonuç sayısı `role=status` ile duyurulur ("5 sonuç").
- Türkçe: "istanbul" araması "İstanbul"u bulmalı → `Intl.Collator('tr',{sensitivity:'base'}).compare` ya da `toLocaleLowerCase('tr')` ile normalize. Test verisi: `İzmit, ılık, IŞIK, Şile, ÇAĞ`.
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/

### 3.7 Tooltip
- `role=tooltip`, tetikleyicide `aria-describedby`. Fare üzerine gelince **ve klavye odağında** görünür; Esc kapatır; ipucu üzerine imleç gelince kaybolmaz (1.4.13). İpucu yalnız ek bilgi; etkileşimli içerik içeremez (o zaman disclosure/popover).
- APG bu deseni "üzerinde çalışılan" olarak işaretler; bağlayıcı kısım 1.4.13'tür. Yalnız ikonlu düğmenin **adı** `aria-label` ile verilir, tooltip ad yerine geçmez.
- Kaynak: https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/

---

## 4. Performans eşikleri

### 4.1 Core Web Vitals
| Metrik | İyi | Zayıf | Ölçüm yüzdeliği |
|---|---|---|---|
| LCP | ≤2.5 s | >4.0 s | p75, mobil ve masaüstü ayrı |
| INP | ≤200 ms | >500 ms | p75 |
| CLS | ≤0.1 | >0.25 | p75 (en büyük oturum penceresi: 1 s ara, 5 s üst sınır) |

Kaynak: https://web.dev/articles/vitals · https://web.dev/articles/defining-core-web-vitals-thresholds · https://web.dev/articles/lcp · https://web.dev/articles/inp · https://web.dev/articles/cls

**Laboratuvar ölçümü (CDP, yerel)**:
- Kısıt profili: Lighthouse mobil varsayılanı — 150 ms RTT, ~1.6 Mbps, 4× CPU yavaşlatma (`Network.emulateNetworkConditions`, `Emulation.setCPUThrottlingRate({rate:4})`). Kaynak: https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md
- LCP/CLS: `Page.addScriptToEvaluateOnNewDocument` ile `PerformanceObserver({type:'largest-contentful-paint',buffered:true})` ve `layout-shift` (yalnız `hadRecentInput=false` girdileri toplanır). Panel oturum arkasında bir SPA olduğu için ölçüm noktaları: giriş ekranı, panel ana sayfası (oturumlu), en ağır modül sayfası.
- INP (laboratuvar vekili): **gerçek girdi** şart — `Input.dispatchMouseEvent`/`dispatchKeyEvent` (sentetik `el.click()` Event Timing'e girmez). `PerformanceObserver({type:'event',durationThreshold:16})`; `interactionId` başına en uzun süre; senaryo başına en kötü değer. Kit hedefi: her etkileşim ≤100 ms 4× CPU altında (200 ms alan eşiğinin yarısı; düşük donanımlı telefona pay bırakır — gerekçeli öneri).
- TBT (yardımcı): 50 ms üstü uzun görevlerin aşan kısmı toplamı; Lighthouse mobilde ≤200 ms "iyi". `PerformanceObserver({type:'longtask'})` ya da trace.
- **Alan ölçümü**: `web-vitals` kütüphanesi (Google'ın, ~2 KB brotli) **kendi sunucusundan** ES modül olarak; sonuçlar `navigator.sendBeacon` ile yalnız kendi Worker uç noktasına (dış servis yok, kullanıcı verisi yok: yalnız metrik, sayfa yolu, cihaz sınıfı). Kaynak: https://github.com/GoogleChrome/web-vitals

### 4.2 JS / CSS bütçeleri
- Evrensel standart yok. Gerekçeli referans: Alex Russell, "Performance Inequality Gap 2024" — p75 ağ (7.2 Mbps / 94 ms RTT) ve düşük-orta Android'de, **JS-ağırlıklı** site için 3 s hedefinde 365 KiB JS + 365 KiB işaretleme (sıkıştırılmış, ilk yükleme); 5 s hedefinde 650 + 650 KiB. İşaretleme-ağırlıklı sitede JS 75–100 KiB.
  Kaynak: https://infrequently.org/2024/01/performance-inequality-gap-2024/ · https://web.dev/articles/performance-budgets-101
- **Bugünkü Sales paneli (ölçüldü, gzip -9 değil varsayılan gzip)**: `app.js` 306 KB ham → 95.9 KB gz; `supabase-js` 29.5 KB gz; `boot.js` ~2 KB; toplam JS ≈127 KB gz → 365 KiB çizgisinin ~%35'i. `app.css` 104 KB ham → 21.7 KB gz. Bütçe içinde; asıl risk boyut değil **tek parça 306 KB'lık modülün ayrıştırma/derleme süresi** (INP/TBT). Rota bazlı `import()` ile bölmek kit için önerilir.
- **Kit bütçesi önerisi** (karar değil, gerekçe: kit 6+ sistemde paylaşılacak; ürün koduna 365 KiB çizgisinin ≥%85'ini bırakmak):
  - Kit çekirdek CSS (token + temel bileşenler) ≤16 KiB gz; bileşen başına ek CSS ≤3 KiB gz.
  - Kit çekirdek JS (tema, odak yönetimi, diyalog, toast, sekme/radyo klavyesi) ≤20 KiB gz; ağır bileşenler (combobox, tarih seçici) ayrı modül, gerekince `import()`.
  - İlk rota için kritik istek zinciri derinliği ≤3 (HTML → CSS/boot.js → app modülü).
- **Ölçüm**: CDP `Network.responseReceived` + `Network.loadingFinished.encodedDataLength` → tür başına (script/stylesheet/font/image) toplam; ya da `performance.getEntriesByType('resource')` `transferSize`. Bütçe JSON'u kitte durur, betik aşımda sıfır dışı çıkış kodu verir. Statik ek kontrol: `gzip -c dosya | wc -c` (CF Pages brotli sunar; brotli genelde gzip'ten küçüktür, gzip ile ölçmek temkinli taraftır).

### 4.3 Font yükleme
Kaynak: https://web.dev/articles/font-best-practices · https://web.dev/articles/css-size-adjust · https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust · https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/unicode-range

- **Kendi sunucusu, WOFF2**, `font-display: swap` (metin hiç görünmez kalmaz). Kısıt gereği dış CDN yok.
- **unicode-range bölmesi (latin / latin-ext)** ve Türkçe: `ı` (U+0131) latin dosyasında; **`ğ Ğ ş Ş İ` latin-ext dosyasında**. Panelin kendi arayüz metninde (app.js şablon metinleri, 2091 kelime) kelimelerin **%13.1'i** latin-ext glifi istiyor (betikle sayıldı). Yani Türkçe ekranda latin-ext dosyası **her zaman** iner; yalnız latin-400 önyüklenirse ilk karelerde "De**ğ**i**ş**iklik" gibi kelimelerde tek tek harfler yedek fontla çizilir, sonra yer değiştirir (karışık glif + küçük kayma).
  - Kit kuralı: Türkçe birincil arayüzde **gövde ağırlığının (400) latin-ext dosyası da önyüklenir**; ya da daha iyisi, Türkçe için tek bir "latin + TR" alt kümesi (U+0000-00FF, U+0130-0131, U+011E-011F, U+015E-015F, U+00C7/E7/D6/F6/DC/FC zaten latin'de) üretilir → istek sayısı yarıya iner.
  - Önyükleme sayısı: en fazla 2 font (gövde 400 + başlık ağırlığı). Önyüklenip 3 s içinde kullanılmayan font Chrome konsoluna uyarı düşer; test bunu yakalar.
- **Yedek font metrik eşleme (CLS için)**: yedek `@font-face { font-family:"Inter yedek"; src: local("Arial"); size-adjust; ascent-override; descent-override; line-gap-override }` ve `--ff: "Inter","Inter yedek",...`. Değerler panelin gerçek dosyalarından, panelin Türkçe harf sıklığıyla hesaplandı (`araclar/agirlik.mjs`; capsize/fontaine yönteminin Türkçe ağırlıklı uyarlaması):

| Font dosyası | size-adjust | ascent-override | descent-override | line-gap-override |
|---|---|---|---|---|
| Inter 400 | 105.65% | 91.69% | 22.83% | 0% |
| Inter 500 | 106.80% | 90.70% | 22.58% | 0% |
| Inter 600 | 107.94% | 89.75% | 22.35% | 0% |
| Inter Tight 700 | 101.63% | 95.32% | 23.73% | 0% |

  Not: OS/2 `xAvgCharWidth` ile hesap %145 gibi yanlış sonuç veriyor (alan tüm glifleri kapsıyor); bu yüzden hmtx+cmap üzerinden harf sıklığı ağırlıklı genişlik kullanıldı. `local("Arial")` Android'de yoktur; ikinci yedek olarak `local("Roboto")` için aynı betikle ayrı değer üretilmeli (Roboto dosyası makinede yok, ölçülmedi). Bir yedek yüzü tek ağırlık için ayarlanır; kit gövde (400) değerini kullanır.
  Kaynak: https://seek-oss.github.io/capsize/ · https://github.com/unjs/fontaine
- **Ölçüm**:
  1. `CSS.getPlatformFontsForNode` (CDP): Türkçe test düğümü ("İıĞğŞşÇçÖöÜü") için dönen aile yalnız Inter olmalı → yedek fonta düşen glif 0.
  2. Ağ kaydı: font istek sayısı, hepsi aynı köken, hepsi `woff2`; `<link rel=preload as=font crossorigin>` eşleşmesi (crossorigin eksikse font iki kez iner).
  3. Font değişiminden kaynaklanan CLS: önbellek temiz + yavaş 4G'de `layout-shift` toplamı; hedef ≈0 (≤0.01).

### 4.4 color-scheme, theme-color ve boyamadan önce tema (FOUC yok)
- **color-scheme**: kökte `color-scheme: light dark`; elle seçimde `:root[data-theme=acik]{color-scheme:light}` / `koyu`. Ek öneri: `<meta name="color-scheme" content="light dark">` — CSS gelmeden önce tarayıcının tuval rengini ve form kontrolleri/kaydırma çubuklarını doğru seçmesine yardım eder. Kaynak: https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme · https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta/name/color-scheme
- **theme-color**: iki `meta` (`media="(prefers-color-scheme: light|dark)"`) + elle seçimde betik ikisini de seçilen renge eşitler; değer = üst çubuk (chrome) yüzeyi. Kaynak: https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta/name/theme-color
- **Boyamadan önce tema**: CSP `script-src 'self'` → satır içi betik yok; tema betiği `<head>` içinde **senkron, harici, klasik** betik (`defer/async/module` değil), stil sayfasıyla birlikte render engelleyici. Önbellek: `?v=` sürümlü + uzun `Cache-Control: immutable` → ikinci ziyarette ağ maliyeti 0. Depolama okunamazsa (özel mod) Sistem'e düşer.
- **Ölçüm (yanlış temalı kare testi)**:
  1. `Emulation.setEmulatedMedia({features:[{name:'prefers-color-scheme',value:'light'}]})` + `Page.addScriptToEvaluateOnNewDocument("localStorage.setItem('sc_tema','koyu')")` (ters kombinasyon da).
  2. `Tracing.start` kategorisi `disabled-by-default-devtools.screenshot` ya da `Page.startScreencast` ile ilk kareler.
  3. Her karenin sol üst (gövde arka planı) pikseli koyu yüzey rengine eşit olmalı; tek bir açık kare = hata. Aynı test `sistem`+OS koyu, `acik`+OS koyu için.
  4. `meta[name=theme-color]` içerikleri ve `getComputedStyle(documentElement).colorScheme` her durumda beklenen değer.

### 4.5 prefers-reduced-motion / prefers-contrast / forced-colors
- **prefers-reduced-motion**: Bölüm 1.8.
- **prefers-contrast: more**: zorunlu değil; kit hedefi: `--mute → --fg-2`, `--line → --line-strong`, odak halkası 3 px. Ölçüm: `setEmulatedMedia` `prefers-contrast:more` + kontrast betiği yeniden. Kaynak: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast
- **forced-colors: active** (Windows Yüksek Kontrast): tarayıcı renkleri sistem paletine çevirir, `box-shadow` ve arka plan görselleri silinir. Kit kuralları: (a) odak göstergesi `outline` (box-shadow değil), (b) seçili durum yalnız arka plan rengiyle gösterilmez → `[aria-selected=true],[aria-checked=true],[aria-current],[aria-pressed=true]` için forced-colors bloğunda `outline`/`border-color: Highlight` ya da kalın alt çizgi kenarı (`border-bottom`, box-shadow değil), (c) dolgusuz düğmelerde `border: 1px solid transparent` (forced-colors'ta görünür kenara döner), (d) SVG ikon `fill/stroke: currentColor`, (e) gerekmedikçe `forced-color-adjust: none` yok. Ölçüm: `setEmulatedMedia({features:[{name:'forced-colors',value:'active'}]})` + ekran görüntüsü; emülasyonun palet uyguladığı `getComputedStyle(body).backgroundColor` sistem rengine döndü mü diye doğrulanır; sonra 1.3 (odak) ve 1.2 (durum farkı) testleri bu modda tekrar. Kaynak: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors · https://chromedevtools.github.io/devtools-protocol/tot/Emulation/#method-setEmulatedMedia

---

## 5. Bugünkü Sales paneli: ölçüm sonuçları (salt okuma, 2026-12-06 çalışma kopyası)

Kaynak dosyalar: `sites/salescorner.co/app/{index.html,boot.js,app.css,app.js}` (değiştirilmedi).

### 5.1 Token kontrastları (`araclar/kontrast.mjs` çıktısından seçme)
| Çift | WCAG | APCA Lc | Yorum |
|---|---|---|---|
| Açık fg / surface | 17.85 | 104.6 | AAA |
| Açık mute / surface-3 | 5.32 | 71.7 | AA geçer; 13 px meta için APCA 60 üstü |
| Açık **soft** / surface | **3.06** | 57.4 | Metin için AA **kalır**; yalnız dekor/ikon (3:1) için uygun |
| Açık acc-ink / acc (birincil düğme) | 10.27 | 71.0 | AAA |
| Açık acc-text / surface | 6.10 | 80.1 | AA (AAA'ya yakın) |
| Açık acc-mark / surface | 3.93 | 66.4 | Metin dışı 3:1 geçer |
| Açık line-strong / surface (giriş kenarı) | 3.72 | 64.8 | 1.4.11 geçer |
| Açık focus / surface | 6.10 | 80.1 | Odak halkası geçer |
| Açık focus / acc (dolgu üstü) | 3.50 | 46.5 | `outline-offset` negatifse dolgu üstünde yine 3:1 geçer |
| Açık bad / surface | 4.83 | 71.6 | AA sınırda |
| Koyu mute / surface | 7.46 | -52.0 | WCAG AAA ama APCA'ya göre 13 px meta için düşük (<60) |
| Koyu **soft** / surface | **4.03** | -28.8 | Metin için AA **kalır**; APCA 30 altı |
| Koyu line-strong / surface | 3.24 | -22.3 | 1.4.11 sınırda geçer |
| Koyu focus / surface | 10.76 | -70.7 | Geçer |
| Koyu **focus / acc** (dolgu üstü) | **1.00** | 0 | Halka amber dolgunun **içine** düşerse görünmez |

Bugün `--soft` yalnız `aria-hidden` kırıntı ayırıcısında ve bir ikonda kullanılıyor (ihlal yok); kit belgesinde `--soft` "yalnız dekor, metin yasak" olarak işaretlenmeli.

### 5.2 Gözlemler
1. **Seçili durum göstergesi 3:1 altında (1.4.11 riski)**: `.seg/.tabs` seçili düğme = `surface` arka plan + `line` kenar; komşu yüzeye oranlar açıkta 1.06–1.17, koyuda 1.05–1.27. Seçimi taşıyan tek güçlü işaret metin rengi farkı (fg/fg-2 = 1.72). Kit seçili durumu ≥3:1 bir göstergeyle (ör. `--acc-mark` 2 px alt kenar, açıkta 3.70:1) vermeli. Aynı yapı forced-colors'ta tamamen kaybolur (arka plan farkı silinir).
2. **forced-colors / prefers-contrast kuralı yok** (`app.css` içinde 0 eşleşme). `.adm-tabs` seçili sekmesi `box-shadow: inset` ile gösteriliyor → forced-colors'ta görünmez.
3. **2.4.11 riski**: yapışkan üst çubuk (52 px) ve yapışkan alt eylem çubuğu (`.oz-bar`, 56 px + 16 px) var; `scroll-padding-block` tanımı yok (yalnız bir yerde `scroll-padding-inline`). Tab ile aşağı inerken odaklı alan alt çubuğun altında kalabilir.
4. **41 adet `title=`** ipucu: klavye/dokunmatikte görünmez (1.4.13 ve ad sorunu). Anlamlı olanlar kit tooltip'ine ya da görünür metne taşınmalı.
5. **Diyalog deseni yok** (`<dialog>`, `aria-modal`: 0). Çekmece `inert` ile yapılmış (7 kullanım) — doğru yön. Kit onay diyaloğu yerel `<dialog>` üstüne kurulmalı.
6. **Menüler `<details>` ile** (disclosure semantiği, `role=menu` yok) — kit kararıyla uyumlu; Esc ile kapanma ve odak geri dönüşü test listesine girmeli (`Escape` app.js'te yalnız 1 yerde geçiyor).
7. **`aria-invalid` hiç yok**: form hataları alanla programatik bağlı değil (3.3.1/4.1.3).
8. **Hedef boyutu iyi**: `--h-ctl` 40, küçük kontrol 32, `@media (pointer:coarse)` bloğunda düğme/sekme/menü 44 px. 2.5.8 geçer, kit hedefine yakın. `.side .nav a{height:35px}` sabit yükseklik → 1.4.12 testinde kontrol edilmeli.
9. **Hareket**: `prefers-reduced-motion` altında genel kapatma var, spinner istisna — 2.3.3 hedefini karşılıyor.
10. **Tema**: boot.js `<head>` içinde senkron, harici; `theme-color` iki meta + elle eşitleme var — FOUC'suz yapı doğru. Eksik: `<meta name="color-scheme">`.
11. **Font**: yalnız `inter-400-latin` önyükleniyor; Türkçe glifler (ğ ş İ) latin-ext'te → bkz. 4.3; yedek font metrik eşlemesi (size-adjust) yok.
12. **Dil**: `<html lang="tr">` var; `text-transform: uppercase` Türkçe büyük harf kuralını (i→İ) bu sayede doğru uygular. İngilizce sayfalarda `lang="en"` şart.

---

## 6. Otomatik ölçüm iskeleti (kit için önerilen tek komut)

Tek bir yerel Node betiği, tek headless Chrome, tek sekme yeniden kullanılır (bellek kuralı); dış servis yok. Akış:

1. Chrome'u `--headless=new --remote-debugging-port` ile başlat; CDP'ye bağlan (bağımlılıksız: Node 22+ yerleşik `WebSocket`).
2. Matris: {açık, koyu, sistem-açık, sistem-koyu} × {1280×800 ince işaretçi, 390×844 dokunmatik, 320×640} × {normal, reduced-motion, forced-colors, prefers-contrast:more}. Her hücre için rota listesi.
3. Her hücrede sırayla: axe-core (yerel dosya, `Page.setBypassCSP` yalnız test) → kontrast/hedef boyutu/yeniden akış/metin aralığı betikleri → Tab turu (2.4.7/2.4.11/2.4.13) → APG tuş senaryoları → ekran görüntüsü.
4. Performans geçişi ayrı (önbellek temiz, yavaş 4G + 4× CPU): LCP, CLS, INP vekili, TBT, kaynak bütçesi, font glif kontrolü, yanlış temalı kare testi.
5. Çıktı: JSON + kısa Markdown özet; herhangi bir "zorunlu" eşik aşılırsa çıkış kodu 1. Ekran görüntüsü klasörü iş bitince Çöp'e (`trash`).

Kullanılan CDP alanları: Emulation (`setEmulatedMedia`, `setDeviceMetricsOverride`, `setTouchEmulationEnabled`, `setCPUThrottlingRate`), Network (`emulateNetworkConditions`, `loadingFinished`), Input (`dispatchKeyEvent`, `dispatchMouseEvent`), Page (`captureScreenshot`, `addScriptToEvaluateOnNewDocument`, `setBypassCSP`, `startScreencast`), CSS (`getPlatformFontsForNode`, `addRule`), Animation, Tracing. Başvuru: https://chromedevtools.github.io/devtools-protocol/

---

## 7. Kaynaklar (tek liste)
- WCAG 2.2: https://www.w3.org/TR/WCAG22/
- Understanding: contrast-minimum, contrast-enhanced, non-text-contrast, focus-visible, focus-not-obscured-minimum, focus-not-obscured-enhanced, focus-appearance, target-size-minimum, target-size-enhanced, reflow, text-spacing, animation-from-interactions, pause-stop-hide, content-on-hover-or-focus, error-identification, status-messages — hepsi `https://www.w3.org/WAI/WCAG22/Understanding/<ad>.html`
- APG: https://www.w3.org/WAI/ARIA/apg/patterns/ (radio, menu-button, menubar, tabs, disclosure, dialog-modal, combobox, tooltip)
- APCA: https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell.html · WCAG 3 taslağı: https://www.w3.org/TR/wcag-3.0/
- Apple HIG erişilebilirlik: https://developer.apple.com/design/human-interface-guidelines/accessibility
- Material 3 yapı/dokunma hedefi: https://m3.material.io/foundations/designing/structure
- web.dev: https://web.dev/articles/vitals · https://web.dev/articles/defining-core-web-vitals-thresholds · https://web.dev/articles/lcp · https://web.dev/articles/inp · https://web.dev/articles/cls · https://web.dev/articles/font-best-practices · https://web.dev/articles/css-size-adjust · https://web.dev/articles/performance-budgets-101
- Lighthouse kısıtlama: https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md
- web-vitals kütüphanesi: https://github.com/GoogleChrome/web-vitals
- Performans bütçesi referansı: https://infrequently.org/2024/01/performance-inequality-gap-2024/
- MDN: https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion · https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast · https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors · https://developer.mozilla.org/en-US/docs/Web/CSS/color-scheme · https://developer.mozilla.org/en-US/docs/Web/HTML/Element/meta/name/theme-color · https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/size-adjust · https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/unicode-range
- HTML dialog: https://html.spec.whatwg.org/multipage/interactive-elements.html#the-dialog-element
- axe-core kuralları: https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md
- CDP: https://chromedevtools.github.io/devtools-protocol/
- Capsize / fontaine: https://seek-oss.github.io/capsize/ · https://github.com/unjs/fontaine
