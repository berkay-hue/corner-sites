# Corner Panel Standardı 1.3: 10/10 tanımı

Sürüm 1.3.0 · 06.12.2026 (Tur 1, Tur 2 ve Tur 3 düzeltmeleri, bkz. DEGISIKLIK.md) · Kapsam: Corner şirketlerinin bütün web panelleri (Sales, SMC, CRM, SDR, Brand Corner, SaaS Copilot). Mobil uygulamalar ve e-posta şablonları da aynı token'ları kullanır (bkz. ENTEGRASYON.md).

Bu belge "10 puan"ın ne olduğunu ölçülebilir hâle getirir. Her rakamın yanında kaynağı ya da gerekçesi var. Kaynaksız rakam **[G]** (gerekçeli kit kararı) olarak işaretlidir.

Kitin kendisi bu standardı uygular. `ornek/index.html` her ölçüt için çalışan bir örnektir. `kontrol/` altındaki araçlar eşiklerin çoğunu otomatik ölçer. Betiğin ölçmediği koşulların ikili (evet/hayır) sorusu ve eşiği **bu belgenin Test sütunundadır** ("İnceleme: …?"). YARGIC.md §7 yalnız yöntemi verir (iki yargıç, kanıt biçimi, ayrışma kuralı); soruyu yeniden yazmaz. Böylece iki belge birbirine döngüyle başvurmaz (Tur 2 #2).

| Araç | Ne ölçer | Komut |
|---|---|---|
| `kontrol/kontrast.mjs` | Token çiftlerinin WCAG oranı, iki tema, bütün markalar | `node kit/panel/kontrol/kontrast.mjs` |
| `kontrol/lint.mjs` | CSP, ARIA, token disiplini (`renk-sabit`, `z-sabit`, `tip-sabit`; `--uygulama`'da ayrıca `ham-deger`: font-size, line-height, letter-spacing, padding/margin/gap, radius, süre), tema içeriği (`tema-bos`, `tema-secici`), Türkçe (`html-lang`, `tr-ascii`), dış adres (`dis-adres`, `--izinli`); her `lint-izin` listelenir, kural başına > 2 izin uyarı. Kural adları `--json` çıktısında | `node kit/panel/kontrol/lint.mjs [klasör] [--uygulama] [--dil tr] [--izinli <json>] [--gecis] [--json]` (`--uygulama`'da `--dil tr` varsayılan) |
| `kontrol/sayfa-denetim.mjs` | Gerçek tarayıcıda `tasma`, `odak` (kalınlık + renk ≥ 3:1), `hedef`, `satir`, `klavye`, `grup`, `kontrast` (çizilen metin), `tipografi`, `h1`, `izgara`, `sure`, `tema`, `konsol`, `cls`, `kabuk` (bar 48, logo sağ kenarı = menü sağ kenarı, birincil eylem 390'da erişilebilir), `hiyerarşi`, `ff`, `sayı` (tabular-nums, ham tarih/sayı, ≤ 80ch), `td` (dokunmatik satır), `platform` (ğıİş hangi yüzle çizildi), tema 3 adım (Koyu → yenile → ilk kare → Sistem), birincil sayısı (ilk ekranda `.ck-btn--birincil` ≤ 1), dar ekran (≤ 560 px: tablo, alt çubuk, dialog), CSP ihlali (her koşuda); `--ag-kes`, `--sahte-yanit 422,500` (+ geri bildirim ≤ 100 ms), `--ad-tablosu`, `--uygulama` (E1 işareti zorunlu), `--metin-araligi` (WCAG 1.4.12), `--yakinlastirma 200`; `--performans` ile LCP/INP/uzun görev/kapsam | `node kit/panel/kontrol/sayfa-denetim.mjs --chrome <yol> --sayfa <url> [--uygulama] [--kati] [--ag-kes] [--sahte-yanit 422,500] [--ad-tablosu] [--metin-araligi] [--yakinlastirma 200] [--performans --tekrar 5 [--etkilesim tur=<seçici>]]` |
| `kontrol/lint-test.mjs` | lint'in kendi testleri (atlatma, izin, kip örnekleri) | `node kit/panel/kontrol/lint-test.mjs` |
| `kontrol/test/kontrast-tercih.mjs` | `prefers-contrast: more` bloklarının iki temada oranları | `node kit/panel/kontrol/test/kontrast-tercih.mjs` |
| `kontrol/alias-fark.mjs` | Eski app token'ları ↔ kit alias çözümü; işaretsiz fark, eksik alias ve boş ayrıştırma (0 açık / 0 koyu / 0 elle koyu token) = kapı | `node kit/panel/kontrol/alias-fark.mjs [--tokens <css>…] [--kurallar <css>…] [--alias <css>] [--cikti <md>]` |
| `kontrol/font-ozellik.mjs` | Kendi sunucumuzdaki font dosyalarının glif kapsamı ve `font-feature` desteği | `node kit/panel/kontrol/font-ozellik.mjs` |
| `kontrol/token-json.mjs` | Token'ları marka başına JSON'a döker (mobil, e-posta) | `node kit/panel/kontrol/token-json.mjs [marka.css] --cikti <dosya>` |

Puanlama kuralları (ayrıntı YARGIC.md'de):

- Bir ölçütün **bütün** koşulları karşılanırsa ve kanıt varsa: 10.
- Kritik olmayan tek bir koşul eksikse: 9.
- İki ya da üç koşul eksikse, ya da kritik (★) koşullardan biri eksikse: 8.
- Dört ya da daha çok koşul eksikse: 7. ★ koşulların yarısından fazlası eksikse: 5. Bütün ★ koşullar eksikse: 3. Ölçütte hiç kanıt yoksa: 1.
- İkili engelleyiciler (ölçütün başka koşullarından bağımsız; biri bile varsa ilgili ölçüt ≤ 5): **E1** "390 px'te birincil eylem erişilemez" (sayfa-denetim `kabuk`) ve **E2** "ana görev yalnız Tab/Enter/Esc/oklarla baştan sona bitirilemez" (elle Tab turu).
- Kanıtı olmayan koşul **eksik koşul** sayılır ("kanıt yok = eksik"). Ayrıntı ve örnek: YARGIC.md §1–§2.
- Kontrol listesiyle puanlanan ölçüt (#10, 12 madde) aynı tek sayılı bantları kullanır (Tur 3 #11): 12 = 10 · 10–11 = 9 · 8–9 = 8 · 6–7 = 7 · 4–5 = 5 · 2–3 = 3 · 0–1 = 1. "En çok" gibi üst sınır yoktur; YARGIC.md §1'deki tabloyla aynıdır.
- Token disiplini sayıyla ölçülür (Tur 3 #7): `lint.mjs <uygulama> --uygulama` çıktısında `renk-sabit` + `z-sabit` + `tip-sabit` + `ham-deger` = **0 = 10 koşulu**. Serbest olanlar: 0, %, `var(--…)`, anahtar sözcükler, `line-height: 1` ve ±1px (ince çizgi cihaz birimidir, ölçek adımı değildir; görünmez metin kalıbı `margin: -1px`). Gerekçeli `lint-izin` sayılır ama kural başına > 2 izin uyarıdır.

---

## 0. Değişmez kısıtlar (her sistem, her ekran)

Bunlar puan ölçütü değildir, ön koşuldur. Biri bozuksa o ekranın teknik puanı 7'yi geçmez.

| Kısıt | Nasıl denetlenir |
|---|---|
| CSP `script-src 'self'`: satır içi `<script>` yok, `onclick=` gibi olay öznitelikleri yok | lint `satir-ici-betik`, `satir-ici-olay`, `dinamik-betik`; sayfa-denetim CSP (gerçek yüklemede `securitypolicyviolation` = HATA; "CSP sınanmadı" uyarısı kanıt sayılmaz) |
| `style=` yok, `<style>` yok, JS'ten `el.style.x = …` yok (sınıf, ARIA ya da `data-*` değişir) | lint `satir-ici-stil`, `style-etiketi`, `stil-yazimi` |
| Dış CDN yok, dış font yok; fontlar kendi sunucusunda | lint `dis-kaynak`, `dis-istek` (izinle açılmaz); `--uygulama`'da izin listesi dışındaki her `https://` adresi `dis-adres` HATA (`--izinli <json>`) |
| Derleme aracı zorunlu değil: düz HTML/CSS/JS, isteyen ES modül kullanır | `js/bilesenler.mjs` sarmalayıcısı |
| `confirm` / `alert` / `prompt` yok | lint `yerel-diyalog` |
| Ham hata (`err.message`, HTTP gövdesi, yığın izi) kullanıcıya gösterilmez | lint `ham-hata` (düzey hata; izin yalnız gerekçeli, listelenir); `ck.hataMetni()` |
| Türkçe karakter: `lang="tr"`, `toLocaleUpperCase('tr-TR')`, `Intl.Collator('tr')`; ASCII'leştirilmiş sözcük yok ("Kayit", "Sifre", "Iptal") | lint `html-lang` + `--dil tr` (`--uygulama`'da varsayılan; başka dil `dil-uyusmaz` HATA) + `tr-ascii` (sık arayüz sözcüklerinin ASCII biçimi); `ck.tr.*` |
| Açık / Koyu / Sistem tema ve elle seçim; varsayılan Sistem | lint `tema-sistem`, `tema-esit`, `tema-yok` (`--uygulama`'da hata); sayfa-denetim `tema`; `js/tema-boot.js` |
| Marka başına vurgu rengi; dolgu üstünde koyu metin (Sales `#ffb71b` üstünde `#1f1600`, ≈ 10:1) | `kontrast.mjs` |

---

## 1. Evrensel kurallar

### 1.1 Tip ölçeği

Yalnız yedi boy ve üç gövde ağırlığı kullanılır. Gövde metni 14/20'dir. Carbon, Atlassian ve Polaris'te gövde aynı boydadır; satır yükseklikleri 4 px ızgarasına oturur ([Carbon type sets](https://carbondesignsystem.com/elements/typography/type-sets/), [Atlassian typography](https://atlassian.design/foundations/typography)).

| Token | Boy / satır | Kullanım |
|---|---|---|
| `--ck-fs-12` | 12 / 16 | Rozet, mikro etiket, kısayol (`kbd`) |
| `--ck-fs-13` | 13 / 20 | Meta, tablo ikincil satırı, yardım metni |
| `--ck-fs-14` | 14 / 20 | Gövde, menü öğesi, düğme, tablo hücresi |
| `--ck-fs-16` | 16 / 24 | h3, kart başlığı, **bütün form girdileri** |
| `--ck-fs-20` | 20 / 28 | h2, bölüm başlığı |
| `--ck-fs-24` | 24 / 32 | h1, sayfa başlığı (sayfada bir tane) |
| `--ck-fs-32` | 32 / 40 | Ana KPI sayısı |

Ağırlık ve aile kuralları:

- Gövde ailesi Inter'dir. Ağırlıkları 400 (normal), 500 (orta: düğme, menü, etiket) ve 600 (kalın: kart başlığı, tablo başlığı).
- Başlık da Inter'dir (Tur 3 #26: Inter Tight kaldırıldı). Logo ve h1 `--ck-fw-baslik` = 600 ve sıkı harf aralığıyla (`--ck-tr-baslik` −0.019em) ayrışır; KPI sayısı Inter 600'dür (`--ck-fw-kpi`; 32 px'te 700 kaba durur, Tur 1 #38). Böylece 3 ağırlık, 6 dosya (latin + latin-ext) yeter; 700 hiçbir yerde yoktur (sayfa-denetim `tipografi`).
- Form girdileri 16 px'tir. iOS Safari, 16 px'ten küçük girdiye odaklanınca sayfayı yakınlaştırır. Bunu `maximum-scale` ile kapatmak WCAG 1.4.4'ü bozar; lint `zoom-kapali` bunu yakalar.
- Rakamlar `font-variant-numeric: tabular-nums` ile yazılır ve tabloda sağa hizalanır. Kit bunu `.ck-sayi`, `td` ve `.ck-kpi__deger` için kendiliğinden yapar.
- Okuma metni satır başına en çok 80 karakterdir. Bu sınır [WCAG 1.4.8 (AAA)](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html) kaynaklıdır. İçerik alanı `--ck-icerik: 1200px` ile sınırlıdır.
- Font yükleme: `font-display: swap` kullanılır. `latin` ve `latin-ext` alt kümeleri ayrı dosyalardır ve `unicode-range` ile seçilir. ı (U+0131) `latin` alt kümesine eklenir. Ğ ve ş `latin-ext` alt kümesindedir. Ayrıntı: [web.dev font best practices](https://web.dev/articles/font-best-practices).

### 1.2 Boşluk

Izgara 4 px tabanlıdır. 2 px yalnız ince ayar içindir. Değerler: `--ck-s2/4/8/12/16/24/32/40/48/64`. Ara değer yoktur (8 değil 10, 16 değil 18 gibi). Dört büyük sistemin kesişimi budur ([Carbon spacing](https://carbondesignsystem.com/elements/spacing/overview/), [Atlassian spacing](https://atlassian.design/foundations/spacing), [Primer size](https://primer.style/product/primitives/size/)).

| Yer | Değer |
|---|---|
| Kartlar ve bölümler arası | 24 |
| Kart içi dolgu | 16 masaüstü / 16 mobil |
| Ana içerik dolgusu | 24 × 32 masaüstü, 16 mobil |
| Etiket ile girdi arası | 4 |
| Alanlar arası (form) | 16 |
| İkon ile metin arası | 8 |
| Aynı gruptaki düğmeler arası | 8 |

### 1.3 Kontrol yükseklikleri ve dokunma hedefi

| Token | İnce işaretçi (fare) | Kaba işaretçi (dokunma) | Kullanım |
|---|---|---|---|
| `--ck-h-sm` | 32 | 44 | Araç çubuğu düğmesi, ikon düğme, seçici |
| `--ck-h-md` | 40 | 44 | Form girdisi ve form düğmesi |
| `--ck-h-lg` | 48 | 48 | Mobil birincil eylem, alt çubuk |
| `--ck-hit` | 24 | 44 | En küçük hedef |
| `--ck-row` | 40 (sık: 32) | 48 (sık: 44) | Tablo satırı |

Kaynaklar:

- 24 px, [WCAG 2.5.8 (AA)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) içindir.
- 44 px, [WCAG 2.5.5 (AAA)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html) ve [Apple HIG 44 pt](https://developer.apple.com/design/human-interface-guidelines/accessibility) içindir.
- 48, [Material 48 dp](https://m3.material.io/foundations/designing/structure) içindir.
- Geçiş `@media (pointer: coarse)` ile token düzeyinde yapılır. Bileşen kodu değişmez.

Ek kural: aynı satırdaki düğme, girdi ve seçici aynı yüksekliktedir ([Primer layout](https://primer.style/product/getting-started/foundations/layout/)).

### 1.4 Yoğunluk

- İki kip vardır. **Rahat** varsayılandır: satır 40. **Sık** kipte satır 32'dir ve `html[data-density="sik"]` ile açılır.
- Sık kip yalnız satır yüksekliğini değiştirir. Yazı boyu ve hedef boyu değişmez.
- Dokunmatikte satır 48, sık kipte 44'tür (`@media (pointer: coarse)` içinde `html[data-density="sik"] { --ck-row: 44px }`). Satır bir dokunma hedefi olduğu için (satıra tıklayınca ayrıntı açılır) 44 altına inmez ([WCAG 2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html)). sayfa-denetim `td` dokunmatikte < 44 satırı uyarır (`--kati`: hata) (Tur 2 #6).
- Bu düzen Carbon'un satır boylarından (compact 32 / short 32 / default 48) ve Atlassian'ın "compact" kipinden gelir ([Carbon data table](https://carbondesignsystem.com/components/data-table/style/)).

### 1.5 Köşe, gölge, kenarlık

| Token | Değer | Rol |
|---|---|---|
| `--ck-r-sm` | 4 | Rozet, `kbd`, onay kutusu |
| `--ck-r` | 6 | Düğme, girdi |
| `--ck-r-md` | 8 | Kart, açılır panel |
| `--ck-r-lg` | 12 | Modal, alt sayfa |
| `--ck-r-full` | 9999 | Avatar, hap rozet |

Kurallar:

- İç içe iki öğede iç yarıçap, dış yarıçapla dolgunun farkıdır.
- Gölge üç kademedir: `--ck-sh-1` kart, `--ck-sh-2` açılır panel, `--ck-sh-3` çekmece.
- Koyu temada yükseklik, açık bir yüzey ve 1 px kenarlıkla gösterilir; gölgeye güvenilmez ([Atlassian elevation](https://atlassian.design/foundations/elevation), [Material dark theme](https://m2.material.io/design/color/dark-theme)).

### 1.6 Hareket

| Token | Süre | Rol |
|---|---|---|
| `--ck-t-1` | 70 ms | Renk değişimi, hover |
| `--ck-t-2` | 110 ms | Düğme basma, seçim işareti |
| `--ck-t-3` | 150 ms | Açılır panel, ipucu |
| `--ck-t-4` | 240 ms | Çekmece, modal, toast |

Kurallar:

- Mikro etkileşim 70–150 ms, katman hareketi 150–250 ms sürer ([Carbon motion](https://carbondesignsystem.com/elements/motion/overview/)).
- Giriş yavaşlayarak durur (`--ck-ease-gir`), çıkış hızlanarak gider (`--ck-ease-cik`).
- `prefers-reduced-motion: reduce` açıkken bütün süreler 1 ms olur. Konum ve ölçek animasyonu yapılmaz ve iskelet parıltısı durur ([WCAG 2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)).
- 5 saniyeden uzun süren ya da sonsuz hareket yasaktır ([WCAG 2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)). İstisna: yükleme göstergesi, ve o da reduce kipinde durur.

### 1.7 z-index

Sabit sayı yazılmaz; lint `z-sabit` bunu yakalar. Sıra şöyledir:

| Token | Değer | Ne |
|---|---|---|
| `--ck-z-yapiskan` | 10 | Yapışkan tablo başlığı, yapışkan form ayağı |
| `--ck-z-bar` | 30 | Üst bar, alt sekme çubuğu |
| `--ck-z-scrim` | 39 | Çekmece arkası karartma |
| `--ck-z-side` | 40 | Mobil çekmece menü |
| `--ck-z-acilir` | 50 | Açılır menü, kullanıcı menüsü |
| `--ck-z-toast` | 70 | Bildirim bölgesi |
| `--ck-z-ipucu` | 80 | İpucu |

`<dialog>` top layer'da açılır; z-index istemez, her şeyin üstündedir.

### 1.8 İkonlar

- Varsayılan boy 20 px'tir (`.ck-ikon`). 14 px metnin yanında 16 px kullanılır (`.ck-ikon--k`). Çizgi kalınlığı tektir: 1.75, yuvarlak uç ([Carbon icons](https://carbondesignsystem.com/elements/icons/usage/)).
- İkonlar satır içi SVG'dir, `stroke: currentColor` ile çizilir ve `aria-hidden="true"` taşır. Font ikon kullanılmaz.
- İkon tek başına anlam taşımaz. İkon düğmesinde `aria-label` ve görünür ipucu (`.ck-ipucu`) bulunur; lint `ikon-dugme-ad`.
- Bir listede ya bütün öğeler ikonludur ya hiçbiri ([Raycast store kuralları](https://developers.raycast.com/basics/prepare-an-extension-for-store)).

### 1.9 Renk rolleri

- Vurgu (marka) rengi yalnız dört rolde kullanılır **[G]**:
  1. Ekrandaki tek birincil düğmenin dolgusu.
  2. Seçili menü öğesinin işareti.
  3. Ana metrik ya da ilerleme vurgusu.
  4. Logo.

  Odak halkası her markada ve her temada nötr `--ck-focus`'tur (açık #1d4ed8, koyu #8ab4f8). Gerekçe: amber odak seçili durumla (amber çubuk, amber dolgu) karışır ve klavye kullanıcısı "neredeyim" ile "ne seçili"yi ayıramaz (Tur 1 #16, #36; [WCAG 2.4.7](https://www.w3.org/WAI/WCAG22/Understanding/focus-visible.html)).

  Bağlantı, ikincil düğme, rozet ve grafik serisi vurgu rengini kullanmaz. Gerekçe: [Linear yeniden tasarımı](https://linear.app/now/how-we-redesigned-the-linear-ui) ve [Geist renk rolleri](https://vercel.com/geist/colors).
- Durum renkleri vurgudan ayrıdır: `--ck-ok` yeşil, `--ck-warn` turuncu-kahve, `--ck-bad` kırmızı, `--ck-info` mavi. Her birinin `-soft` (zemin) ve `-on-soft` (zemin üstü metin) çifti vardır. Amber bir markada "uyarı" ile "birincil" karışmaz.
- **Marka ↔ durum dolgu ailesi kuralı (Tur 2 #19):** marka rengi hiçbir durum rengiyle aynı dolgu ailesini (aynı ton bölgesi: dolgu, `-soft` zemin ve `-soft-hover`) paylaşmaz. Çakışan markada durum token'ı marka dosyasında gerekçeli yorumla kaydırılır. Sales: amber marka (#ffb71b, ton ≈ 41°) ↔ `--ck-warn` #b93d0b ve `--ck-warn-soft` #ffede5 (ton ≈ 17°, kırmızı-turuncu); kit varsayılanı #fff8eb amber zemindi ve kaldırıldı (`marka/marka-sales.css`).
- **Koyu temada üzerine gelme (Tur 2 #16):** hover zemini, üstünde durduğu yüzeyden en az bir L adımı yukarıdadır; aynı ya da daha koyu hover yasaktır. Yüzey başına token: surface #16191d → `--ck-hover` #252a31; raised #1f2329 (menü, modal, ipucu) → `--ck-hover-raised` #2b313a. Açık temada raised beyaz olduğu için `--ck-hover-raised` #eef0f3 yeterlidir.
- Eğilim okları fontun içindeki ↑ (U+2191) / ↓ (U+2193) ile yazılır; ▲/▼ Inter alt kümesinde yoktur ve Arial'e düşer (sayfa-denetim `platform`).
- Renk tek başına bilgi taşımaz: rozette nokta ve metin, hata alanında ikon ve metin birlikte bulunur ([WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html)).
- **Süreç aşaması ≠ durum (Tur 3 #24):** süreç aşaması (Görüşme, Teklif, Müzakere) nötr rozet + nokta ile yazılır: erken aşama `.ck-rozet__nokta--erken` (`--ck-line-strong`), ileri aşama `.ck-rozet__nokta--ileri` (`--ck-brand-mark`, rol 3 "ilerleme vurgusu"; rozetin zemini ve metni nötr kalır). Durum renkleri (`--ck-ok/warn/bad`) yalnız sonuç içindir (Kazanıldı, Gecikti, Kaybedildi). `--ck-info` yalnız bilgi uyarısında (`.ck-uyari--bilgi`) kullanılır; aşama rozetinde kullanılmaz, çünkü mavi rozet "bilgi mesajı" ile karışır.
- `--ck-faint` yalnız süs içindir (ayraç noktası, pasif ikon). Okunacak metinde kullanılmaz.
- Açık temada amber metin, kenarlık ya da odak halkası olmaz, çünkü beyaz üstünde 1.74:1'dir. Amber tonlu metin gerekiyorsa `--ck-brand-text` (#8a5a00, ≈ 5.9:1) kullanılır.

### 1.10 Kırılım noktaları

| Genişlik | Düzen |
|---|---|
| ≤ 560 | Tek sütun. Tablo karta döner. Alt sekme çubuğu çıkar (4 öğe + "Menü"). Breadcrumb "‹ Üst" bağlantısına daralır. Modal alt sayfa olur. |
| 561–859 | Sol menü çekmecedir: hamburger, scrim, Esc ve odak tuzağı. İçerik tam genişliktir. |
| ≥ 860 | Sol menü kalıcıdır, 256 px ya da 56 px ray seçilebilir. |
| ≥ 1280 | Geniş düzen. İçerik 1200 px'te ortalanır. |

Denetim genişlikleri 320 (WCAG 1.4.10 yeniden akış), 390 (güncel iPhone), 860 (kalıcı menü eşiği), 1280 (geniş düzen) ve 1920'dir (masaüstü üst sınır). sayfa-denetim varsayılanı bu beş genişliktir; tek kaynak bu tablodur.

### 1.11 Mikro metin (TR / EN)

| Kural | Doğru | Yanlış |
|---|---|---|
| Düğme fiille başlar ve sonucu söyler | "Fırsatı kaydet", "24 fırsatı arşivle" | "Tamam", "Gönder", "Evet" |
| Menü öğesi isimdir, 1–3 kelimedir | "Fırsatlar", "Raporlar" | "Fırsatları yönet" |
| Hata: ne oldu + ne yapmalı, suçlamadan | "Bağlantı kurulamadı. İnternetinizi kontrol edip tekrar deneyin." | "Hata 500", "Geçersiz istek" |
| Boş durum: neden boş + ilk eylem | "Henüz fırsat yok. İlk fırsatı ekleyerek başlayın." | "Veri bulunamadı" |
| Sayı ve tarih yerel biçimde | 1.234.567,89 TL · 6 Ara 2026 · 3 dk önce | 1,234,567.89 · 2026-12-06 |
| Hitap tek tip ("siz"), büyük harf yalnız cümle başında | "Hesap ayarları" | "Hesap Ayarları" |
| İngilizcede sentence case, Türkçe ile aynı anlam | "Save deal" | "Save Deal" |
| Kısaltma ve jargon yok, ya da ilk kullanımda açıklanır | "Aylık yinelenen gelir (MRR)" | "MRR" |
| Kısayol görünür | "Ara /" (`kbd`) | Gizli kısayol |

Türkçe büyük harf `İ/ı` hatası yapılmaz: `"istanbul".toUpperCase()` yerine `ck.tr.buyuk()`. Arama aksan ve büyük-küçük harften bağımsızdır: `ck.tr.icerir("Işık", "isik")` doğru döner.

---

## 2. Ölçütler

Her ölçüt dört parçadan oluşur: tek cümlelik **10 puan** tanımı, ölçülebilir koşullar (★ kritik), test yöntemi, ve puanı 8–9'a düşüren tipik hatalar. "Bunlar Sales 2. turda puan kaybettirdi" notu `arastirma/03-sales-bosluklar.md` kaynaklıdır.

### UX

#### 1. Bilgi mimarisi ve menü adları

**10 puan =** Kullanıcı her aracın adını tek bir kez öğrenir. Bu ad menüde, sayfa başlığında, breadcrumb'da, sekme başlığında ve bildirimde aynıdır. Her ekran en çok iki tıklamayla bulunur.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Tek ad: menü metni = h1 = breadcrumb son öğesi = `document.title` ilk parçası | %100 eşleşme | sayfa-denetim `--ad-tablosu` (her `.ck-yan` bağlantısını açar, dört metni tr-TR küçük harfle karşılaştırır, tablo yazar) |
| ★ Aynı dilde plan ya da rol değişince araç adı değişmez; dil değişince ad sözlükteki karşılığıyla birebir eşleşir | 0 değişen ad, 0 sözlük dışı ad | sayfa-denetim `--ad-tablosu` her plan/rol/dil oturumunda ayrı koşulur (Tur 3 #16); tabloların "menü" sütunları `diff` ile karşılaştırılır: aynı dilde 0 satır fark, dil değişince her satır ad sözlüğündeki karşılık |
| Tek öğeli grup yok | 0 | Menü grupları sayımı |
| Grup başına öğe sayısı **[G]** | 2–8 | 40 px satırla 8 öğe 320 px tutar; 768 px ekranda 3 grup kaydırmadan görünür |
| Menü metni uzunluğu **[G]** | ≤ 22 karakter | 256 px menüde 16 px ikon, 12 px dolgu ve sayaçtan sonra 14 px Inter'le kalan alan |
| Derinlik | Her ekran ≤ 2 tıklama, ≤ 2 menü düzeyi | Konsol: `document.querySelectorAll('.ck-yan ul ul ul').length === 0` (üçüncü düzey yok) + `--ad-tablosu` tablosunda olmayan ama sitede olan ekran sayısı 0 (her ekran menüden ya da tek alt sekmeden açılır) |
| Grup başlığı içeriği tanımlar | "Satış", "Ayarlar"; "Diğer" ya da "Araçlar" değil | İnceleme: "Grup başlıklarından 'Diğer', 'Araçlar', 'Genel', 'Ekstra' olan sayısı 0 mı?" |
| Ad sözlüğü dosyası var ve uygulama ondan okur | 1 kaynak; menü HTML'i ve JS'inde sözlük dışı menü dizgesi 0 | Arama kalıbı: sözlükteki her ad için `grep -rn --include='*.js' --include='*.html' -F '<ad>' <uygulama>`; eşleşme yalnız sözlük dosyasında olmalı (menü `.ck-yan` öğesinin metni sözlükten yazılır) |

Puanı 8–9'a düşüren tipik hatalar:

- Araç başına iki ad: sunucuda `ad`, menüde `menu`. Sales 2. turda bundan puan kaybetti.
- Plana göre değişen "Klasörüm / Ekip klasörü" adı.
- Tek öğeli "Yönetici" grubu.
- "Hesap" ile "Ayarlar" içeriklerinin örtüşmesi.
- Menüde İngilizce, sayfada Türkçe ad.

#### 2. Ekran verimliliği ve yoğunluk

**10 puan =** 1280×800 ekranda kullanıcı kaydırmadan sayfanın amacını, en önemli sayıları ve birincil işi görür. Boş kalan sütun ve tek başına satır kaplayan küçük kart yoktur.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Birincil eylem ve ilk veri satırı ilk ekranda | `getBoundingClientRect().top` < 800 (1280×800'de) | sayfa-denetim `kabuk` (`[data-ck-birincil]` ve ilk `tbody tr`, ≥ 860 px) |
| Tabloda ilk ekranda görünen satır | ≥ 10 (rahat kip) | sayfa-denetim `kabuk` (< 10 uyarı, `--kati` hata). Gerekçe: 800 − 48 bar − başlık alanı ≈ 600 px; 40 px satırla 15 satır sığar, 10 alt sınırdır |
| ★ Satırın yarısından azını dolduran tek kart yok (860, 1280, 1920'de) | 0 | sayfa-denetim `izgara` (son satır doluluğu < 0,5 ise hata) |
| Aynı bilgi tek yerde | Plan/kota gibi bir bilgi ≤ 1 yerde (+ ayarlar sayfası) | Metin araması |
| Ayar ve hesap sayfası boyu **[G]** | ≤ 2 ekran (1280×800'de ≤ 1600 px) ya da sekmelere bölünmüş | `document.documentElement.scrollHeight` |
| İçerik genişliği | ≤ 1200 px, ortalı | Token `--ck-icerik` |
| Sık kip | Tablolu ekranda `data-density="sik"` seçeneği | Ayarda yoğunluk seçici |

Puanı 8–9'a düşüren tipik hatalar:

- Sonuç ekranında sağ sütunun altının boş kalması.
- "Yeni çalışma" ya da "Kişi skoru" gibi tek kartın bütün satırı kaplaması.
- Hesap sayfasının yaklaşık 2130 px uzaması (Sales 2. tur).
- Plan bilgisinin çipte, kenar kutusunda ve KPI'da tekrarı.

#### 3. Üst bar ile sol menü uyumu

**10 puan =** Bar ve menü tek bir kabuk gibi görünür. Logo alanı menüyle aynı genişliktedir, çizgiler hizalıdır. Sayfa başlığı yalnız içerikte yer alır. Bar sağında yalnız genel araçlar bulunur.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Bar yüksekliği | 48 px ([Carbon UI shell](https://carbondesignsystem.com/components/UI-shell-header/style/)) | `.ck-ust` yüksekliği |
| ★ Logo alanı = menü sütunu | `.ck-ust__marka` sağ kenarı = `.ck-yan` sağ kenarı, ± 1 px (256 ve 56 kipinde) | sayfa-denetim `kabuk`. Genişlik değil sağ kenar karşılaştırılır: `.ck-ust` sol dolgusu `--ck-s8` olduğu için marka genişliği menü − 8 px'tir |
| Logo ikonu ile menü ikonlarının sol kenarı aynı x'te | ± 1 px | Bounding box |
| Sayfa başlığı bir yerde | Bar'da sayfa başlığı yok; h1 içerikte | sayfa-denetim `h1` + İnceleme: "`.ck-ust` içinde h1 metnini tekrar eden öğe sayısı 0 mı?" |
| Bar sağ alanı | ≤ 4 öğe: arama, yardım veya bildirim, kullanıcı menüsü | Sayım |
| Menü daraltma kalıcı | Yenilemeden sonra aynı kip, ilk boyamadan önce | tema-boot `ckMenu` + sayfa yenileme |
| Seçili menü öğesi | `aria-current="page"`, işaret ≥ 3:1 | lint + kontrast |

Puanı 8–9'a düşüren tipik hatalar:

- Genel bakışta çift başlık: bar'da ve içerikte "Genel bakış".
- Bar 52, menü başlık satırı 48 olduğu için çizgilerin kayması.
- Ray kipinde logo kayması.
- Plan çipinin bar'da, menü altında ve sayfada tekrarı.

#### 4. Boş, yükleniyor ve hata durumları

**10 puan =** Her veri bölgesinin yedi durumu tasarlanmıştır (bkz. §3). Hata kabuğun içinde gösterilir ve gezinme kaybolmaz. Kullanıcı hiçbir zaman ham hata görmez, girdiği veriyi kaybetmez ya da sonsuz dönen bir işarete bakmaz.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Durum matrisi | Her veri bölgesi × 7 durum tasarlı (boş-ilk, boş-filtre, yükleniyor, hata, kısmi, izin yok, kilitli) | §3 tablosunun ekran ekran doldurulması |
| ★ Ham hata | 0 | lint `ham-hata` + `ham-govde`; sayfa-denetim `--ag-kes` (ağ kapalı) ve `--sahte-yanit 500` (sunucu gövdesi ekrana basılmaz) |
| ★ Hata sonrası form | Değerler korunur; hatalı alan `aria-invalid` + mesaj; odak ilk hatalı alana | sayfa-denetim `--sahte-yanit 422` + İnceleme: "422 sonrası girilen değerlerin hepsi duruyor ve odak ilk `aria-invalid` alanda mı?" |
| İskelet | Nihai boyutta; CLS < 0.02 | sayfa-denetim `cls` |
| "Sonuç yok" metni | Veri gelmeden çizilmez | Slow 4G kısıtlamasıyla ([#15 sonundaki laboratuvar protokolü](#laboratuvar-protokolü); Tur 3 #12) ekran kareleri: veri yanıtından önceki hiçbir karede "Sonuç yok" yok |
| Bekleme göstergesi | > 1 s sürebilen eylemde düğmede `aria-busy` + metnin yanında dönen işaret (metin kaybolmaz); kit `aria-disabled` iken tıklama ve Enter/Space'i yakalama aşamasında durdurur (çift gönderim yok); > 10 s'de ilerleme ya da arka plana alma ([NN/g yanıt süreleri](https://www.nngroup.com/articles/response-times-3-important-limits/)) | Yavaş ağ |
| Hata bildirimi | Kendiliğinden kapanmaz; "Tekrar dene" var; kısa kod (ör. `Kod: 503`) var ([Primer degraded](https://primer.style/product/ui-patterns/degraded-experiences/)) | `ck.toast({tur:'hata'})` kodu incelemesi |
| Durum duyurusu | `role="status"` / `aria-busy` doğru | Ekran okuyucu ya da erişilebilirlik ağacı |

Puanı 8–9'a düşüren tipik hatalar:

- Hatadan sonra formun boşalması.
- İskeletin yalnız bir listede olması, diğer bölgelerin boş beyaz görünmesi.
- Hata bildiriminin 5 saniyede kapanması.
- "Bir hata oluştu" deyip hangi eylemin yapılacağını söylememek.
- Takip rozeti ile durum rozetinin üst üste binmesi.

#### 5. Görevi tamamlama kolaylığı

**10 puan =** Ana görevler en kısa yoldan, klavyeyle de, veri kaybetmeden biter. Geri alınabilir işlem soru sormaz. Geri alınamaz işlem sonucu açıkça yazar. Kilitli bir özellik kullanıcıya iş yaptırıp sonra durdurmaz.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Ana görev başına adım **[G]** | ≤ 3 ekran ya da modal; her biri listelenmiş | Görev tablosu: görev, adım, tıklama, klavye ile süre |
| ★ Geri alınabilir işlem (sil, arşivle, durum) | Onay yok; hemen uygulanır + "Geri al" toast (eylemli toast kendiliğinden kapanmaz, [WCAG 2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html); kapanınca odak tetikleyiciye döner) ([NN/g confirmation](https://www.nngroup.com/articles/confirmation-dialog/)) | Kod incelemesi + deneme |
| Geri alınamaz işlem | `ck.onayla` (dialog), fiili tekrarlayan düğme, odak "Vazgeç"te | Deneme |
| ★ Kilitli özellik | Form doldurulamaz (`inert`); tek tıkla yükseltme yolu; maliyet eylemden önce yazılı | Kilitli planla deneme |
| Tek birincil eylem | Görünür alanda ≤ 1 `.ck-btn--birincil` | sayfa-denetim `birincil sayısı` (her genişlikte ilk ekranda dolgulu birincil > 1 = HATA; Tur 3 #6) |
| Geçmiş sonuçtan devam | "Tekrar çalıştır" ya da "Düzenle" formu önceki değerlerle doldurur | Deneme |
| ★ Klavye (engelleyici E2) | Bütün ana görevler fare olmadan biter | sayfa-denetim `klavye` (aç/kapat, tuzak, gezici grup) + İnceleme: "Ana görev yalnız Tab/Shift+Tab/Enter/Space/Esc/oklarla, fare dokunmadan baştan sona bitti mi?" (kanıt: tuş sırası + son ekran görüntüsü). Hayırsa ölçüt ≤ 5 (YARGIC §1) |
| Kısayol | Arama `/` (ya da Ctrl/⌘+K), `kbd` ile görünür | İnceleme: "`/` ya da Ctrl/⌘+K aramaya odaklanıyor ve kısayol ekranda bir `kbd` içinde yazılı mı?" |

Puanı 8–9'a düşüren tipik hatalar:

- Geçmiş sonucun formu doldurmaması.
- Kilitli formun doldurulup gönderimde reddedilmesi.
- Plan değişiminin self-servis olmaması.
- Hak maliyetinin gösterilmemesi.
- Rutin silmede onay penceresi açılması.

### Görsel

#### 6. Görsel hiyerarşi

**10 puan =** Ekran gözü kısarak bakıldığında da okunur. Sırayla başlık, en önemli sayı ve birincil iş öne çıkar. Diğer her şey bir adım geridedir.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Sayfada tek h1 | 1 | lint `h1-tek` (kaynak) + sayfa-denetim `h1` (çalışma zamanında görünür h1) |
| ★ Görünür alanda tek birincil düğme | ≤ 1 `.ck-btn--birincil` (tek seçici; `[data-ck-birincil]` yalnız E1 işaretidir) | sayfa-denetim `birincil sayısı` (Tur 3 #6) |
| Başlık sırası atlamaz | h1 → h2 → h3 | lint `baslik-sira` |
| Ana KPI | En çok 1 tane 32/40 (`.ck-kpi--ana`); diğerleri 24 ya da 20 | `document.querySelectorAll('.ck-kpi--ana').length ≤ 1` |
| İkincil bilgi | `--ck-mute`; ikinci satır 13 px | sayfa-denetim `tipografi` + İnceleme: "Hücre/kart ikinci satırlarının hepsi 13 px ve `--ck-mute` renginde mi?" |
| Bulanıklık testi | İkili ölçüt: "Sayfadaki öğeler alan × zemin kontrastına göre sıralanınca h1, ana KPI ve birincil düğme ilk üçte mi?" | `--ekran` görüntüsü üzerinde iki yargıç evet/hayır (YARGIC §7); ayrışırsa YARGIC §7.4 |
| Vurgu rengi | Yalnız §1.9'daki dört rol; odak halkası nötr | `--ck-brand` kullanan seçici listesi (`grep`) + görüntü |

Puanı 8–9'a düşüren tipik hatalar:

- Aynı ekranda iki ya da üç amber düğme.
- Bütün kart başlıklarının h1 ile aynı ağırlıkta olması.
- KPI'ların hepsinin aynı büyüklükte olması.
- Rozetlerin başlıktan daha dikkat çekici olması.

#### 7. Tipografi

**10 puan =** Bütün metin yedi boy ve dört ağırlıktan oluşur, ve Türkçe glifler tek fontla çizilir. Rakamlar hizalıdır, okuma satırı kısadır.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Kullanılan boylar | ⊆ {12, 13, 14, 16, 20, 24, 32} | sayfa-denetim `tipografi` (görünür metin, iki tema, beş genişlik) |
| Ağırlıklar | Inter 400/500/600; 700 ve ikinci aile yok | sayfa-denetim `tipografi` (aile ∈ {Inter, ui-monospace}, ağırlık ∈ {400, 500, 600}) |
| ★ Form girdisi | ≥ 16 px | Aynı yöntem, `input, select, textarea` |
| Türkçe glif | Yedek fonta düşen ğ/ı/İ/ş yok | CDP `CSS.getPlatformFontsForNode` |
| Rakamlar | Tablo ve KPI'da `tabular-nums`, sağa hizalı; görünür metinde ISO tarih ya da "1234.5" yok | sayfa-denetim `sayı` |
| Satır uzunluğu | ≤ 80 karakter ([WCAG 1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html)) | sayfa-denetim `sayı` (okuma metni `p` genişliği ≤ 80ch) |
| Satır yüksekliği | 4 px ızgarasında (16/20/24/28/32/40) | Token |
| Font yükleme | swap + kendi sunucusu + `unicode-range` alt kümeleri | Ağ kaydı |

Puanı 8–9'a düşüren tipik hatalar:

- 11, 15 ya da 18 px gibi ara boylar.
- 700 ağırlığın gövde metninde kullanılması.
- 14 px girdi yüzünden iOS'un yakınlaştırması.
- Orantılı rakamlar yüzünden sütunların titremesi.
- Google Fonts kullanılması (CSP ve gizlilik açısından).

#### 8. Renk ve tema kalitesi

**10 puan =** İki temada da her metin ve her arayüz sınırı AA'yı geçer. Tema açılışta yanlış renk göstermez. Koyu tema, açık temanın ters çevrilmişi değil, ayrıca tasarlanmış bir temadır.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Metin kontrastı | Her çift ≥ 4.5:1 ([WCAG 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)) | İki katman: `kontrast.mjs` (token çiftleri) → 0 ihlal **ve** sayfa-denetim `kontrast` (çizilen metin, alfa bileştirilmiş zemin) → 0 |
| ★ Arayüz sınırı / durum göstergesi | ≥ 3:1 ([WCAG 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)) | `kontrast.mjs` + `kontrol/test/kontrast-tercih.mjs` (`prefers-contrast: more`, iki tema) |
| ★ Tema ilk boyamadan önce | Yanlış temalı kare 0 | sayfa-denetim tema 3 adım (Koyu seç → yenile → `<body>` doğduğu ilk karede `data-theme=koyu` → Sistem işletim sistemini izler); `tema-boot.js` `<head>`'de senkron |
| `color-scheme` temayla eşleşir | Kaydırma çubuğu ve yerel kontroller temalı | İnceleme: "Koyu temada `getComputedStyle(document.documentElement).colorScheme` `dark` ve yerel `select`/kaydırma çubuğu koyu mu?" |
| Koyu zemin | Saf siyah değil (#0f1114); yükseklik açıklıkla artar: surface #16191d → surface-2 #1a1d22 → raised #1f2329; metin #e6e9ee | Token |
| Koyuda yükseklik | Açık yüzey + 1 px kenarlık; hover yüzeyinden ≥ 1 L adımı yukarı (§1.9) | Token + İnceleme: "Koyu temada menü/modal/ipucu zemini `--ck-raised`, kenarlığı 1 px ve üstündeki hover `--ck-hover-raised` mi?" |
| Durum renkleri vurgudan ayrı | 4 durum token'ı + soft/on-soft | Token |
| `forced-colors: active` | Seçili durum ve odak görünür | CDP medya emülasyonu + görüntü |
| `prefers-contrast: more` | mute → fg-2, kenarlık güçlü, odak 3 px; açık ve koyu temada ayrı blok | `kontrol/test/kontrast-tercih.mjs` → 0 hata |
| Sabit renk | Uygulama CSS'inde hex/rgb 0 (token dosyaları hariç) | lint `renk-sabit --uygulama` (`--gecis` çıktısı kanıt sayılmaz) |

Puanı 8–9'a düşüren tipik hatalar:

- Açık temada amber metin ya da bağlantı (1.74:1).
- Yarı saydam odak halkası (3:1'in altına düşer).
- Koyu temada gölgeyle yükseklik.
- Açılışta bir an beyaz ekran.
- Uyarının ve birincil düğmenin aynı amber olması.

#### 9. Tutarlılık

**10 puan =** Aynı şey her yerde aynı ad, aynı ikon, aynı yer ve aynı boyla görünür. Bütün değerler token'dan gelir. İki ekran yan yana konunca aynı ürünün parçası oldukları anlaşılır.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Ad sözlüğü | Aynı eylem tek ad ("Kaydet" ile "Güncelle" karışmaz) | Sözlük + `grep` |
| ★ Token disiplini | Uygulama CSS'inde sabit renk 0, sabit z-index 0 | lint `--uygulama` |
| Aynı satır, aynı boy | Düğme, girdi ve seçici aynı satırda aynı yükseklikte (fark ≤ 1 px) | sayfa-denetim `satir` |
| Modal ayağı | Hepsinde aynı düzen: ikincil solda, birincil sağda, mobilde tam genişlik | İnceleme: "Bütün modal ayaklarında birincil düğme en sağda ve 390 px'te düğmeler tam genişlik mi?" (sapma sayısı 0) |
| İkon seti | Tek aile, tek çizgi kalınlığı | İnceleme: "Sayfadaki bütün SVG ikonların `stroke-width` değeri tek ve ikon kaynağı tek aile mi?" |
| Köşe | Yalnız 4/6/8/12/tam | `getComputedStyle().borderRadius` kümesi |
| Bileşen | Tablo, kart, rozet ve durum kalıpları kitten; tek seferlik varyant yok | Sınıf taraması |

Puanı 8–9'a düşüren tipik hatalar:

- 10 px ve 8 px köşelerin karışık kullanılması.
- Aynı listede "Sil" için iki farklı ikon.
- Bir modalda birincil düğmenin solda olması.
- Sayfa başına ayrı yazılmış boş durum metni ve görünümü.

#### 10. Güncel / premium his

**10 puan =** Ayrıntılar özenlidir: hover, basma ve seçim kademelidir. Hareket kısa ve amaçlıdır, sayılar doğru biçimdedir, metin insan gibi konuşur. Hiçbir şey "şablon" gibi durmaz.

Bu ölçüt kontrol listesiyle puanlanır (Tur 3 #11; YARGIC.md §1 ile aynı tablo): 12 madde = 10 · 10–11 = 9 · 8–9 = 8 · 6–7 = 7 · 4–5 = 5 · 2–3 = 3 · 0–1 = 1. Kanıtı olmayan madde karşılanmamış sayılır.

| # | Madde | Test |
|---|---|---|
| 1 | Hover, seçili ve basılı durumlar kademeli (yarım adım, bir adım, iki adım) | İnceleme: "Menü öğesi ve tablo satırında zemin sırası yüzey < hover < seçili (koyuda L artıyor) mu?" |
| 2 | Hareket §1.6 sürelerinde; reduce kipinde yok | sayfa-denetim `sure` + `--hareket` |
| 3 | 1 px kenarlık + ince gölge; koyuda kenarlık | İnceleme: "Kart, menü ve modalın kenarlığı 1 px ve gölgesi `--ck-shadow-*` token'ından mı?" |
| 4 | İkonlar tek aile, 16/20, metinle ortalı | İnceleme: "İkon boyları ⊆ {16, 20} ve ikon merkezi metin satırı merkeziyle ± 1 px mi?" |
| 5 | Sayılar `tr-TR` biçiminde, birimli (`ck.tr.para`, `ck.tr.goreli`) | sayfa-denetim `sayı` (ham ISO tarih / "1234.5" = hata) + lint `tr-locale` |
| 6 | İskelet nihai boyutta, parıltı reduce'da durur | sayfa-denetim `cls` (< 0.02) + `sure` (`--hareket`: reduce'da animasyon yok) |
| 7 | Arama ya da komut paleti kısayolu (`/` veya Ctrl/⌘+K) görünür | İnceleme: ölçüt 5 "Kısayol" satırının sorusu |
| 8 | Boş durumda illüstrasyon yerine net metin + tek eylem | İnceleme: "Her boş durumda bir cümle ne olduğunu söylüyor ve en çok 1 düğme var mı?" |
| 9 | Geri al toast'u (onay penceresi yerine) | Deneme |
| 10 | Odak halkası nötr `--ck-focus` renginde, `--ck-focus-w` kalınlığında, ofset 2 px (dar kapta içe), köşe uyumlu | sayfa-denetim `odak` (kit sayfasında renk/kalınlık/ofset ölçülür) |
| 11 | Tek aile Inter (başlık 600 + sıkı aralık); latin-ext alt kümesi; Türkçe glif yedeğe düşmez | sayfa-denetim `tipografi` + `platform` |
| 12 | Kullanıcı menüsünde avatar + ad + e-posta + tema seçici; ray kipinde ipucu | İnceleme: "Kullanıcı menüsünde dört öğenin dördü de var ve daraltılmış menüde her ikon odakla ipucu gösteriyor mu?" |

Puanı 8–9'a düşüren tipik hatalar:

- Her şeyin aynı griyle çizilmesi.
- 300 ms'yi aşan ve "yavaş" hissettiren geçişler.
- Emoji ikon.
- "Veri bulunamadı" gibi makine dili.
- Tarihin ISO biçiminde gösterilmesi.

### Teknik

#### 11. Mobil 390 px

**10 puan =** Telefonda her işlev çalışır, hiçbir şey yatay kaymaz. Bütün hedefler parmakla rahat basılır. Tablolar okunur kartlara döner, sabit çubuklar odağı ve içeriği örtmez.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Belge taşması | 320 ve 390'da 0 px ([WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html)) | sayfa-denetim `--genislik 320,390` |
| ★ Dokunma hedefi | Kaba işaretçide ≥ 44 × 44 (WCAG 2.5.5, Apple HIG); < 24 olan 0 | sayfa-denetim `hedef --kati` (44 altı hata). WCAG 2.5.8 boşluk istisnası ölçülmez: 24 altı her hedef hatadır (daha katı) |
| Tablo | ≤ 560'da kart (`.ck-tablo--kart`); sıralama başlıkta erişilebilir | sayfa-denetim `dar ekran` (Tur 3 #13): "390 px'te `display: table` olan görünür tablo sayısı 0 mı?" (bilerek tablo kalan `data-ck-tablo-izin` uyarı) |
| Alt sekme çubuğu | ≤ 5 öğe (4 + "Menü"); yükseklik ≥ 56 px ([Material bottom navigation](https://m2.material.io/components/bottom-navigation#specs) 56 dp; `--ck-alt-bar`); `safe-area-inset-bottom` payı | sayfa-denetim `dar ekran`: alt çubuk < 56 px HATA, kuralında `env(safe-area-inset-bottom)` yoksa HATA; öğe sayısı > 5 İnceleme |
| Girdi | 16 px; `inputmode` / `autocomplete` doğru | sayfa-denetim `tipografi` (16 px) + İnceleme: "E-posta, telefon, sayı ve ad alanlarının her birinde uygun `inputmode`/`autocomplete` var mı?" |
| ★ Sabit çubuk odağı örtmez | Örtülen odak durağı 0 ([WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)) | sayfa-denetim `odak`; `scroll-padding` |
| Çekmece | Odak tuzağı, Esc, scrim tıklaması, odak tetikleyiciye döner; arka plan `inert` | sayfa-denetim `klavye` (20 Tab tuzak, scrim tıklaması ve odak dönüşü ölçülür) |
| Modal | Alt sayfa; ayak düğmeleri tam genişlik ve 48 px | sayfa-denetim `dar ekran`: "açılan dialog genişliği = görünüm genişliği (± 1 px) mi?" + `hedef` (ayak düğmesi yüksekliği) |
| ★ Birincil eylem erişilebilir (engelleyici E1) | 390 px'te `[data-ck-birincil]` gizlenmemiş (display/visibility/boyut 0 değil; kapalı bir menünün içinde değil) | sayfa-denetim `kabuk` (< 600 px'te gizliyse HATA). Varsa ölçüt ≤ 5 (YARGIC §1) |

Puanı 8–9'a düşüren tipik hatalar:

- Uzun e-posta ya da URL yüzünden 8–20 px yatay kayma.
- 32 px ikon düğmeler.
- Alt çubuğun son form alanını örtmesi.
- Tablonun yatay kaydırmalı kalması.
- Breadcrumb'ın tamamen gizlenmesi ("‹ Üst" yerine).

#### 12. Kontrast, odak ve klavye

**10 puan =** Ekranın her yeri yalnız klavyeyle kullanılır. Odak her zaman görünür ve hiçbir şeyin altında kalmaz. Bütün bileşenler ARIA APG sözleşmesine uyar. Kontrast denetimi sıfır ihlal verir.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Kontrast | 0 AA ihlali (metin 4.5, arayüz 3) | `kontrast.mjs` + sayfa-denetim `kontrast` |
| ★ Odak halkası | Her durakta görünür, ≥ 2 px, çevreye ≥ 3:1 ([WCAG 2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html) kit hedefi) | sayfa-denetim `odak` (halkasız = 0; halka/zemin ≥ 3:1 ölçülür) |
| ★ Odak örtülmez | 0 ([WCAG 2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html)) | sayfa-denetim `odak` (örtülü = 0) |
| Klavye sözleşmeleri | Tablist, radiogroup, disclosure, dialog, menü düğmesi APG'ye birebir ([APG](https://www.w3.org/WAI/ARIA/apg/patterns/)) | sayfa-denetim `klavye` + `grup` (tablist/radiogroup, RTL'de ok yönü ters) + bilesenler.md tabloları |
| Atlama bağlantısı | İlk Tab durağı "Ana içeriğe geç" | Tab |
| Pozitif tabindex | 0 | lint `tabindex-pozitif` |
| Ad | Bütün düğme, bağlantı ve girdilerin erişilebilir adı var | lint `ikon-dugme-ad`, `girdi-etiket`, `img-alt`, `a-href` |
| Üzerine gelince içerik | Esc ile kapanır, üzerine gelinebilir; `title=` ipucu yok ([WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)) | lint `title-ipucu` + Esc testi |
| `role="menu"` yalnız gerçek menüde | Gezinme listesinde menü rolü yok | lint `role-menu` |

Puanı 8–9'a düşüren tipik hatalar:

- `outline: none` bırakılıp yerine bir şey konmaması (lint `odak-yok`).
- Açılır menünün Esc ile kapanmaması.
- Kapanınca odağın `body`'ye düşmesi.
- Sekmelerde ok tuşlarının çalışmaması.
- Gezinmede `role="menu"` kullanılması.

#### 13. Taşma ve kırılmalar

**10 puan =** 320 px'ten 1920 px'e, %200 yakınlaştırmada ve WCAG metin aralığı uygulandığında hiçbir metin kırpılmaz, hiçbir öğe kutusundan taşmaz. Uzun Türkçe sözcük ve büyük sayılar sığar.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Belge taşması | 320, 390, 860, 1280 ve 1920'de 0 px | sayfa-denetim |
| ★ Kutudan taşan öğe | 0 (görünür alan dışı, ebeveyninden ya da kendi kutusundan taşan metin) | sayfa-denetim `tasma` |
| Metin aralığı | line-height 1.5, harf 0.12em, kelime 0.16em, paragraf 2em enjekte edilince kırpılma yok ([WCAG 1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html)) | sayfa-denetim `--metin-araligi` (Tur 3 #14; her genişlikte belge taşması + metin taşması + kırpılan metin = 0) |
| Stres metni | "Değerlendirilemeyenlerden", 254 karakterlik e-posta, 1.234.567.890,00 TL, 40 karakterlik şirket adı | Örnek veriyle görüntü |
| Kırma | Başlık, hücre, rozet ve toast'ta `overflow-wrap: anywhere`; esnek çocukta `min-width: 0` | Stres metniyle sayfa-denetim `tasma` + `--metin-araligi` (taşan metin 0); kural varlığı: `grep -c 'overflow-wrap' <uygulama css>` |
| Kırpma | Bilerek kırpılan metin (`.ck-kirp-2`) tam hâliyle erişilebilir (ipucu ya da ayrıntı sayfası) | İnceleme: "Her `.ck-kirp-2` öğesinin tam metni `title`, ipucu ya da bağlantılı ayrıntı sayfasında var mı?" |
| %200 yakınlaştırma | 1280 genişlikte işlev kaybı yok ([WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html)) | sayfa-denetim `--yakinlastirma 200` (1280 × 800 → 640 × 400 CSS px, deviceScaleFactor 2; taşma 0 ve `[data-ck-birincil]` görünür) |

Puanı 8–9'a düşüren tipik hatalar:

- Sekme listesinin 390'da taşıp son sekmenin görünmemesi. Kit bunu `data-tasma` maskesiyle gösterir.
- KPI sayısının kartı aşması.
- Rozetin hücreyi iki satıra itip satır yüksekliğini bozması.
- Modal başlığının kesilmesi.

#### 14. Bakım kolaylığı

**10 puan =** Bir rengi, bir ölçüyü ya da bir bileşeni değiştirmek tek dosyada tek satırdır. Yeni geliştirici sınıf adlarından ne olduğunu anlar. Lint her değişiklikte koşar.

| Koşul | Eşik | Test |
|---|---|---|
| ★ Tek token kaynağı | `tokens.css` + `marka-*.css`; uygulama CSS'inde token bloğu yok | `grep ':root'` |
| ★ lint | 0 hata (uygulama kipinde, `--gecis` olmadan); bütün `lint-izin`ler listelenmiş, kural başına ≤ 2 | `lint.mjs <uygulama> --uygulama` |
| ★ Ham değer (Tur 3 #7) | `renk-sabit` + `z-sabit` + `tip-sabit` + `ham-deger` = 0 (±1px ve 0 serbest) | aynı komut; sayı özet satırında |
| Satır içi stil ve betik | 0 | lint |
| Katman düzeni | `@layer kit, marka, alias, uygulama`; uygulama kuralları `@layer uygulama` içinde ya da katmansız | lint `katman` (kit) + İnceleme: "Uygulamanın ilk CSS satırı `@layer kit, marka, alias, uygulama;` mı?" |
| Kit sürümü | Uygulama hangi kit sürümünde olduğunu yazar (`ck.surum`, `<meta name="ck-surum">`) | İnceleme: "`<meta name='ck-surum'>` değeri = `ck.surum` = kit `?v=` sorgusu mu?" |
| Dosya boyu **[G]** | Tek JS dosyası ≤ 2000 satır ya da bölünme planı yazılı | `wc -l` |
| Bileşen belgeli | Kullanılan her `ck-*` sınıfı bilesenler.md'de | `grep` |
| Ölü kod | Uygulama JS'inde senaryoda kullanılmayan bayt ≤ %10 (kit kütüphane dosyaları bilgi); CSS kapsamı yalnız bilgi (öteki tema/genişlik/durum kuralları senaryoda eşleşmez) | sayfa-denetim `--performans` kapsam ölçümü |

Puanı 8–9'a düşüren tipik hatalar:

- 306 KB'lık tek `app.js` (Sales).
- Aynı rengin 40 yerde hex olarak yazılması.
- Koyu temanın iki ayrı blokta elle senkron tutulması. Kit lint'i `tema-esit` bunu denetler.
- Sınıf adlarının (`.x2`, `.box-new`) anlamsız olması.

#### 15. Performans izlenimi

**10 puan =** Panel yavaş telefonda da hızlı hisseder. İlk anlamlı ekran 2 saniyenin altında gelir, her tıklama 100 ms içinde görünür bir tepki verir, sayfa açılırken hiçbir şey zıplamaz.

| Koşul | Eşik | Test |
|---|---|---|
| ★ LCP | Laboratuvarda ≤ 2.0 s (yavaş 4G + 4× CPU); alanda p75 ≤ 2.5 s ([web.dev LCP](https://web.dev/articles/lcp)) | sayfa-denetim `--performans --tekrar 5` (medyan) |
| ★ INP | Laboratuvarda koşu başına en kötü etkileşimin 5 koşu medyanı ≤ 100 ms ve hiçbir koşuda > 200 ms yok; alanda p75 ≤ 200 ms ([web.dev INP](https://web.dev/articles/inp)) | sayfa-denetim `--performans --tekrar 5` (Event Timing, sabit etkileşim listesi; hedefler `data-ck-perf`) |
| ★ CLS | < 0.02 (iyi eşik ≤ 0.1, [web.dev CLS](https://web.dev/articles/cls)) | sayfa-denetim `cls` |
| Tıklama geri bildirimi | ≤ 100 ms'de görünür değişiklik (basılı durum, `aria-busy`) ([NN/g 0.1 s](https://www.nngroup.com/articles/response-times-3-important-limits/); [RAIL](https://web.dev/articles/rail)) | sayfa-denetim `--sahte-yanit 500` geri bildirim denetimi (Tur 3 #15): her XHR/fetch 2 s bekletilir; istek doğuran etkileşimden sonra 100 ms içinde hedefte `aria-busy` / `disabled` / sınıf / metin / canlı bölge değişmezse HATA. INP sonraki boyamayı ölçer, bu denetim görünür durumu |
| Kit bütçesi **[G]** | Kit JS ≤ 20 KiB gzip, kit CSS ≤ 16 KiB gzip | `gzip -9c dosya \| wc -c` (1.3.0: JS 16.5 KiB = bilesenler 13.4 + tema-boot 3.1 → geçer; CSS 18.6 KiB = tokens 5.2 + bilesenler 12.2 + fonts 1.2 → **bütçe aşıldı**, yorumlar çıkarılınca 10.3 KiB; açık bulgu, DEGISIKLIK Tur 3) |
| Font | İlk ekrandaki 2 dosya `preload`; swap; yedek font metriği ayarlı | Ağ kaydı |
| İyimser arayüz | Geri alınabilir işlemler sunucu yanıtını beklemeden görünür | Aynı 2 s gecikmeli koşuda İnceleme: "Sil/arşivle/durum değiştir tıklanınca satır yanıt gelmeden listeden kalktı ya da yeni durumu gösterdi mi; 503 gelince satır geri geldi ve hata toast'u çıktı mı?" (iki evet = karşılandı) |
| Uzun görev | Etkileşim sırasında > 50 ms ana iş parçacığı görevi yok | sayfa-denetim `--performans` (uyarı) |

Puanı 8–9'a düşüren tipik hatalar:

- Veri gelene kadar boş beyaz ekran.
- Font değişiminde metnin zıplaması.
- 300 KB'ı aşan JS'in hepsinin ilk ekranda çözümlenmesi.
- Silme butonunun sunucu yanıtına kadar tepkisiz kalması.

##### Laboratuvar protokolü

(Tur 1 #13) 390 px, açık tema, dokunmatik, önbellek kapalı, metin gzip ile sunulur. Kısıtlama Lighthouse "Slow 4G" DevTools uygulanan değerleri: RTT 562,5 ms, indirme 1474,56 kbps, yükleme 675 kbps, CPU 4× ([Lighthouse throttling](https://github.com/GoogleChrome/lighthouse/blob/main/docs/throttling.md)). 150 ms / 1,6 Mbps / 750 kbps simülasyon (Lantern) değerleridir; gerçek tarayıcıda uygulanınca RTT × 3,75 ve bant × 0,9 karşılığı kullanılır. Beş koşunun medyanı alınır. Sabit etkileşim listesi: menü aç → Esc → sekme değiştir → filtre/seçim → form gönder; sayfada olmayan adım "yok" yazılır ve INP'ye girmez.

---

## 3. Durum desenleri

Her veri bölgesi (tablo, kart, liste, grafik) aşağıdaki yedi durumu destekler. Sınıflar bilesenler.css'tedir, örnekler bilesenler.md §9'da.

| Durum | Ne zaman | Görünüm | ARIA | Metin kalıbı |
|---|---|---|---|---|
| **Boş: ilk** | Kullanıcı henüz hiç kayıt oluşturmamış | `.ck-durum`: ikon, başlık, 1 cümle, tek birincil eylem | Statik içerik | "Henüz fırsat yok" + "İlk fırsatınızı ekleyin, satış hunisi burada oluşur." + [Fırsat ekle] |
| **Boş: filtre** | Kayıt var ama filtre sonucu boş | `.ck-durum` (ikincil eylem) | `.ck-tablo-durum[role=status]` sayıyı duyurur | "Bu filtreyle eşleşen fırsat yok" + [Filtreyi temizle] |
| **Yükleniyor** | İlk yükleme (> 300 ms beklenen) | `.ck-iskelet` nihai boyutta; bölgede `aria-busy="true"` | `role="status"` içinde gizli "Yükleniyor" | Görünür metin yok |
| **Hata** | İstek başarısız | `.ck-durum--hata`: ne oldu, ne yapmalı, [Tekrar dene], `__kod` | `role="alert"` yalnız kullanıcı eyleminden sonra | `ck.hataMetni(err)` → baslik/metin/tekrar |
| **Kısmi** | Bazı kaynaklar geldi, biri gelmedi | Gelen veri gösterilir + `.ck-uyari--uyari` şerit | `role="status"` | "LinkedIn verisi şu an alınamadı; diğer sonuçlar güncel." + [Tekrar dene] |
| **İzin yok** | Rol bu ekranı görmüyor | `.ck-durum--izin`: kimden izin isteneceği | Statik | "Bu raporu görme izniniz yok. Yöneticinizden 'Raporlar' iznini isteyin." |
| **Kilitli** | Plan bu özelliği kapsamıyor | `.ck-kilitli`: içerik `inert` + bulanık önizleme, üstte `.ck-kilit-kart` | `inert` içerik odak almaz | "Toplu dışa aktarma Pro planında." + maliyet + [Planları gör] |

Zamanlama kuralları ([NN/g yanıt süreleri](https://www.nngroup.com/articles/response-times-3-important-limits/), [Primer loading](https://primer.style/product/ui-patterns/loading/)):

- 300 ms'den kısa beklenen yüklemede gösterge çizilmez **[G]**. Gerekçe: yanıp sönen iskelet, beklemeden daha rahatsız edicidir.
- 1 saniyeden uzun sürebilecek eylemde düğme `aria-busy="true"` + `aria-disabled="true"` olur ve metnin yanında dönen işaret gösterir. Kit (`bilesenler.js`) `aria-disabled="true"` öğede tıklamayı ve Enter/Space'i yakalama aşamasında durdurur; böylece uygulama işleyicisi ikinci kez çalışmaz (çift gönderim yok) ve düğme odakta kalır (`disabled` odağı atardı).
- 10 saniyeden uzun işlerde ilerleme (`progress.ck-ilerleme`) ya da "Bitince bildiririz" seçeneği sunulur.

Hata metni kuralları:

- Ham metin yoktur. `ck.hataMetni()` ağ, zaman aşımı, 401, 403, 404, 409, 400/422, 429 ve diğer hataları dostça metne çevirir. Dil `html[lang]`'den seçilir.
- 401'de "Yeniden giriş yap", 429'da bekleme önerisi vardır.
- Kısa kod (`Kod: 503`) destekle konuşmak için gösterilir. Yığın izi ve sunucu iletisi gösterilmez.
- Form hatası alanın altındadır (`.ck-hata`, `aria-describedby`). Odak ilk hatalı alana gider. Formun üstünde ayrıca bir özet gösterilir (3 ve daha çok hata varsa **[G]**).

---

## 4. Kabuk desenleri

### 4.1 Tablo → kart (≤ 560 px)

- `table.ck-tablo.ck-tablo--kart` yazılır. Her `td` için `data-etiket="Sütun adı"` verilir.
- 560 px altında satır karta döner. Etiket solda (en az 88 px, en çok %38), değer sağda durur.
- İlk hücre (`.ck-tablo__ana`) kart başlığı olur. Eylem hücresi (`.ck-tablo__eylem`) kartın altına iner ve düğmeleri 44 px olur.
- `thead` görsel olarak gizlenir ama sıralama düğmeleri erişilebilir kalır. `tr[data-etiket="Sırala:"]` ile sıralama düğmeleri kart listesinin üstünde yatay bir şerit olarak görünür.
- Tablo semantiği korunur (`display` değişse de ARIA rolü kaybolmasın diye kit rolleri bozmaz). Satır sayısı `p.ck-tablo-durum[role=status]` ile duyurulur.
- Sayısal sütun masaüstünde sağa hizalıdır, kartta değer sütunundadır.

### 4.2 Breadcrumb

- `nav.ck-iz[aria-label="Konum"] > ol > li` yapısı kullanılır. Her ata öğe bağlantıdır. Son öğe `span[aria-current="page"]`'dir ve h1 ile aynı metni taşır ([APG Breadcrumb](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/)).
- Ayraç CSS ile çizilir (`::before`). Ekran okuyucu okumaz.
- ≤ 560 px'te yalnız bir üst öğe "‹ Üst ad" bağlantısı olarak kalır. Breadcrumb tamamen gizlenmez.
- Tek düzeyli sayfada (ör. Genel bakış) breadcrumb yazılmaz.

### 4.3 Kullanıcı menüsü

- Tetikleyici `button.ck-kullanici[data-ck-acilir][aria-expanded][aria-controls]` biçimindedir. İçinde avatar (baş harfler) ve ad bulunur, ad ≤ 560'da gizlenir. Erişilebilir adı "Hesap menüsü: Ad Soyad"dır.
- Panel `.ck-acilir__panel` bir **disclosure**'dır, `role="menu"` değildir. Sebebi içinde tema seçici gibi menü öğesi olmayan kontrollerin bulunmasıdır ([APG Disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/)).
- Sıra:
  1. Ad ve e-posta (`__bas`).
  2. Hesap ve plan bağlantıları.
  3. Tema seçici.
  4. Ayraç.
  5. "Çıkış yap" (`__oge--tehlike`).
- Klavye: Enter, Space ya da ↓ açar. ↑/↓ öğeler arasında gezer. Esc kapatır ve odak tetikleyiciye döner. Dışarı tıklama kapatır.

### 4.4 Tema seçici

- `.ck-seg.ck-seg--tam[role=radiogroup][data-ck-tema][aria-label="Tema"]` içinde üç `button[role=radio][data-deger]` bulunur: `acik` (Açık), `koyu` (Koyu), `sistem` (Sistem).
- Varsayılan Sistem'dir. Seçim `localStorage`'a (anahtar sistem başına, ör. `sc_tema`) yazılır, `html[data-theme]` uygulanır, `color-scheme` eşitlenir ve `ck-tema` olayı yayılır.
- `tema-boot.js`, `<head>`'de CSS'ten önce senkron yüklenir. Yanlış temalı kare oluşmaz.
- Başka sekmede yapılan seçim `storage` olayıyla izlenir.
- Klavye radiogroup'tur: ok tuşları ve Home/End, gezici tabindex.
- Yeri kullanıcı menüsü ve ayarlar sayfasıdır. Bar'da ayrıca tema düğmesi gerekmez.

### 4.5 Menü daraltma

- Eşik sözleşmesi (Tur 1 #53): kit CSS'inde daraltma düğmesi ≥ 860 px'te görünür; bir uygulama kendi eşiğini (Sales: 1280 px) kendi CSS'inde yükseltebilir. `tema-boot.js` yalnız `html[data-menu]` özniteliğini yönetir, genişliğe bakmaz; eşiği CSS belirler.
- ≥ 860 px'te `button.ck-yan__daralt[data-ck-daralt][aria-pressed]` menü altında durur. 256 px ile 56 px ray arasında geçiş yapar.
- Seçim `localStorage`'a yazılır ve ilk boyamadan önce uygulanır (`html[data-menu="dar"]`, `ckMenu`).
- Ray kipinde:
  - Metinler görsel olarak gizlenir ama erişilebilir adda kalır.
  - Hover ve odakta `data-ipucu` ile ad ipucu çıkar.
  - Gruplar 1 px çizgiyle ayrılır.
  - Logo alanı 56 px olur ve bar ile menü hizası korunur.
- < 860 px'te daraltma düğmesi gizlenir; menü çekmece olur (`data-ck-cekmece`, `html[data-cekmece="acik"]`):
  - Açılınca odak çekmecedeki ilk öğeye gider.
  - Tab çekmece içinde döner.
  - Esc ya da scrim tıklaması kapatır ve odak hamburger düğmesine döner.
  - Arka plan kaymaz.

---

## 5. Kaynaklar

- **W3C WCAG 2.2 Understanding:**
  - [1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html), [1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text.html), [1.4.8](https://www.w3.org/WAI/WCAG22/Understanding/visual-presentation.html), [1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html), [1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html), [1.4.12](https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html), [1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
  - [2.2.1](https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html), [2.2.2](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html), [2.3.3](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html)
  - [2.4.11](https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html), [2.4.13](https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html), [2.5.5](https://www.w3.org/WAI/WCAG22/Understanding/target-size-enhanced.html), [2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
- **ARIA APG:**
  - [desenler](https://www.w3.org/WAI/ARIA/apg/patterns/)
  - [disclosure](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/), [breadcrumb](https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/), [tabs](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/), [radio group](https://www.w3.org/WAI/ARIA/apg/patterns/radio/), [dialog](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)
- **web.dev:** [LCP](https://web.dev/articles/lcp), [INP](https://web.dev/articles/inp), [CLS](https://web.dev/articles/cls), [font best practices](https://web.dev/articles/font-best-practices)
- **Platform kılavuzları:** [Apple HIG accessibility](https://developer.apple.com/design/human-interface-guidelines/accessibility), [Material 3 structure](https://m3.material.io/foundations/designing/structure), [Material dark theme](https://m2.material.io/design/color/dark-theme)
- **Tasarım sistemleri:**
  - Carbon: [motion](https://carbondesignsystem.com/elements/motion/overview/), [spacing](https://carbondesignsystem.com/elements/spacing/overview/), [type](https://carbondesignsystem.com/elements/typography/type-sets/), [icons](https://carbondesignsystem.com/elements/icons/usage/), [data table](https://carbondesignsystem.com/components/data-table/style/), [UI shell](https://carbondesignsystem.com/components/UI-shell-header/style/)
  - Primer: [size](https://primer.style/product/primitives/size/), [layout](https://primer.style/product/getting-started/foundations/layout/), [loading](https://primer.style/product/ui-patterns/loading/), [degraded](https://primer.style/product/ui-patterns/degraded-experiences/), [toasts](https://primer.style/accessibility/toasts/)
  - Atlassian: [spacing](https://atlassian.design/foundations/spacing), [typography](https://atlassian.design/foundations/typography), [elevation](https://atlassian.design/foundations/elevation)
  - Diğer: [Geist colors](https://vercel.com/geist/colors), [Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui), [Raycast store](https://developers.raycast.com/basics/prepare-an-extension-for-store)
- **NN/g:** [response times](https://www.nngroup.com/articles/response-times-3-important-limits/), [confirmation dialog](https://www.nngroup.com/articles/confirmation-dialog/), [skeleton screens](https://www.nngroup.com/articles/skeleton-screens/)
- **Ayrıntılı kıyas ve ölçümler:** `arastirma/01-kiyas-paneller.md`, `02-erisilebilirlik-performans.md`, `03-sales-bosluklar.md`, `04-entegre-sistemler.md`
