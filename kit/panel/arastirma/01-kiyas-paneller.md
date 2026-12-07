# 01: 10/10 sayılan B2B SaaS panellerinin kıyası

Tarih: 06.12.2026. Kapsam: Sales Corner paneli (önceki tur ortalaması **7,5/10**, `scratchpad/panel11/onceki-puan.json`) ve bu kitin entegre edileceği öteki Corner panelleri.

Amaç: Linear, Vercel (Geist), Stripe, Attio, Raycast, GitHub Primer, Shopify Polaris, Atlassian ve IBM Carbon'un ortak kurallarını çıkarmak. Her kural somut bir değerle yazıldı ve kaynağa bağlandı.

---

## 0. Yöntem ve kaynak güveni

| Etiket | Anlamı | Nasıl kullanılır |
|---|---|---|
| **[R]** | Resmî tasarım sistemi dokümanı veya kaynak koddaki token dosyası | Değer doğrudan alınabilir |
| **[B]** | Ürün ekibinin resmî blog yazısı (nitel, sayı az) | Yön gösterir; sayı yoksa sayı uydurulmaz |
| **[Ü]** | Üçüncü taraf gözlem (resmî değil) | Yalnız ipucu sayılır, karar verdirmez |
| **[G]** | Bu belgenin gerekçeli önerisi | Sayı yoksa gerekçe yazılıdır; sayı varsa hesap gösterilir |

Notlar:

- **Attio** ve **Raycast** için kamuya açık bir token belgesi yok. Attio'dan yalnız SDK tipografi bileşenini (6 varyant, [R], https://docs.attio.com/sdk/components/typography) ve üçüncü taraf gözlemleri ([Ü]) kullandım. Raycast'ten eklenti geliştirici kılavuzunu (eylem paneli ve mağaza kuralları, [R]) kullandım.
- **Stripe Dashboard**'un iç token'ları yayımlanmıyor. Stripe Apps stil kılavuzu ve Stripe'ın erişilebilir renk yazısı kullanıldı.
- **Linear** için yalnız iki resmî tasarım yazısı ([B]) kullanıldı.
- Polaris değerleri `Shopify/polaris` deposundaki token dosyalarından okundu, çünkü dokümantasyon sitesi shopify.dev'e yönleniyor.
- Alıntılar 15 kelimeyi geçmez. Geri kalanın tamamı kendi cümlelerimle özet.

---

## 1. 15 kriter: önceki puan, açık engeller, bu belgedeki karşılığı

| # | Kriter | Önceki | Paneldeki açık engel (önceki tur) | Bu belgede bakılacak yer |
|---|---|---|---|---|
| 1 | Bilgi mimarisi ve menü adları | 7 | Aynı kavramın iki adı var ("Özel Çözümler" / "Özel AI"). "Planı yükselt" ile "Plan değişikliği iste" farklı adlar. | §2.11, §3.1 |
| 2 | Ekran verimliliği / yoğunluk | 7 | Satırlar ve kartlar seyrek | §2.2, §2.3, §2.13 |
| 3 | Üst bar ile sol menü uyumu | 8 | 390 px'te breadcrumb kayboluyor | §2.9, §2.10, §2.11 |
| 4 | Boş / yükleniyor / hata | 7,5 | Hata sayfası bütün kabuğu düşürüyor. Yükleniyor durumu yalnız spinner ve metinden ibaret. | §2.14, §2.15 |
| 5 | Görevi tamamlama kolaylığı | 7,5 | "Yeni çalışma" ilgisiz sayfalarda çıkıyor, sonuç ekranında iki kez görünüyor | §2.12, §2.17, §3.5 |
| 6 | Görsel hiyerarşi | 7,5 | Breadcrumb'daki grup etiketleri tıklanmayan ölü metin | §2.19, §3.6 |
| 7 | Tipografi | 7 | — | §2.1 |
| 8 | Renk ve koyu tema | 8 | Önceki turda `color-scheme:light` sabitti. Şu anki app.css:12'de `light dark`. | §2.18, §2.19, §2.20 |
| 9 | Tutarlılık (bileşenler) | 7 | `MOD.ad` sızıntısı (iç ad ekranda görünüyor) | §2.4, §2.6, §3.9 |
| 10 | Güncel / premium his | 7 | — | §2.7, §2.8, §6 |
| 11 | Mobil (390 px) | 8 | Breadcrumb kayboluyor | §2.4, §3.11 |
| 12 | Kontrast, odak, klavye | 8,5 | — | §2.19, §3.12 |
| 13 | Taşma ve kırılmalar | 8 | Hesap sayfasında metin kesiliyor | §3.13 |
| 14 | Bakım kolaylığı | 7,5 | — | §3.14, §4 |
| 15 | Performans izlenimi | 7,5 | — | §2.15, §3.15 |

---

## 2. Konu tabloları

### 2.1 Tip ölçeği ve satır yükseklikleri

| Sistem | Gövde (varsayılan) | Küçük / etiket | Başlıklar | Kaynak |
|---|---|---|---|---|
| Carbon [R] | body-01 14/20, body-compact-01 14/18 | label-01 12/16 (+0,32 px aralık) | heading-03 20/28, -04 28/36, -05 32/40 | https://carbondesignsystem.com/elements/typography/type-sets/ |
| Primer [R] | body medium 14 / 1,5 | body small 12 / 1,625; caption 12 / 1,25; code 13 / 1,5 | title small 16/1,5 600; medium 20/1,625 600; large 32/1,5 600 | https://primer.style/product/primitives/typography/ |
| Atlassian [R] | body 14/20 | body.small 12/16 | M 20/24, L 24/28, XL 28/32, XXL 32/36 (bold) | https://atlassian.design/foundations/typography |
| Polaris [R] | body-md 13/20; body-lg 14/20 | body-sm 12/16; body-xs 11/12 | heading-lg 20/24, -xl 24/32, -2xl 30/40 | https://github.com/Shopify/polaris/blob/main/polaris-tokens/src/themes/base/text.ts |
| Geist [R] | copy-14 (çok satırlı) | label-13 (tablo rakamı varyantı var) | — | https://vercel.com/geist/typography |
| Linear [B] | Inter | — | Başlıklar Inter Display | https://linear.app/now/how-we-redesigned-the-linear-ui |
| Attio [R] SDK | 6 varyant (extraLarge … extraSmall) | — | — | https://docs.attio.com/sdk/components/typography |

Ortak kurallar:

1. **Gövde 14 px, satır yüksekliği 20 px.** Carbon, Atlassian ve Polaris'te aynı (body-lg). Primer 14/21 kullanıyor.
2. **Etiket ve küçük metin 12/16.** Carbon, Atlassian ve Polaris'te ortak.
3. **Satır yükseklikleri 4 px ızgarasında** (16, 20, 24, 28, 32, 40). Primer bunu ilke olarak yazıyor (https://primer.style/product/getting-started/foundations/typography/).
4. **Tek satırlık etiket metni ile çok satırlı okuma metni ayrı roller.** Geist'te "Label" ve "Copy" ayrımı var; Carbon'da "compact" (18) ve normal (20) ayrımı var.
5. **Büyük başlıklarda negatif harf aralığı, küçük etiketlerde pozitif aralık.** Polaris -0,54 / -0,3 / -0,2 px kullanıyor (font.ts). Carbon label-01'de +0,32 px var.
6. **Kalınlık en fazla 3 kademe.** Polaris 450/550/650 (değişken Inter). Primer ve Carbon 400/600.
7. **Sayfada tek h1, seviye atlanmaz** (Atlassian typography).

### 2.2 Boşluk ızgarası (4/8 px)

| Sistem | Ölçek (px) | Kaynak |
|---|---|---|
| Carbon [R] | 2, 4, 8, 12, 16, 24, 32, 40, 48, 64, 80, 96, 160 | https://carbondesignsystem.com/elements/spacing/overview/ |
| Atlassian [R] | 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80 (taban 8) | https://atlassian.design/foundations/spacing |
| Primer [R] | 2, 4, 6, 8, 12, 16, 20, 24, 28, 32, 36, 40, 44, 48, 64, 80, 96, 112, 128 | https://primer.style/product/primitives/size/ |
| Stripe Apps [R] | 0, 2, 4, 8, 16, 24, 32, 48 (xxsmall … xxlarge) | https://docs.stripe.com/stripe-apps/style |
| Polaris [R] | 4 px çarpanlı size ölçeği (100 = 4 px) | https://github.com/Shopify/polaris/blob/main/polaris-tokens/src/size.ts |

Ortak kesişim: **2, 4, 8, 12, 16, 24, 32, 48** dört sistemin hepsinde var. Stripe'ta 12 yok. 40 ve 64 de üç sistemde ortak.

Kural:

- Bileşen içi boşluk 2–12 px.
- Bileşenler arası 16–24 px.
- Bölümler arası 32–48 px.

Atlassian sayfası her kademenin kullanım aralığını bu yönde veriyor.

### 2.3 Yoğunluk modları

| Sistem | Modlar | Değer | Kaynak |
|---|---|---|---|
| Primer [R] | condensed / normal / spacious | Yatay iç boşluk 8 / 12 / 16 px | https://primer.style/product/primitives/size/ |
| Carbon [R] | Tablo satırı xs / sm / md / lg / xl | 24 / 32 / 40 / 48 / 64 px | https://carbondesignsystem.com/components/data-table/style/ |
| Carbon [R] | body-compact ile body | 14/18 ile 14/20 | type-sets (yukarıda) |
| Attio [Ü] | Tek yoğunluk, satır yaklaşık 36 px | Resmî değil | https://nadesign.pages.dev/references/attio-layout-patterns/ |

Kurallar:

- Yoğunluk boşluk ve satır yüksekliğini değiştirir; **yazı boyutunu değiştirmez**. Primer'de modlar yalnız iç boşluğu, Carbon'da yalnız satır yüksekliğini değiştiriyor.
- [G] Sales için 2 mod yeter: **Rahat** (tablo satırı 40) ve **Sıkı** (32). Kullanıcı seçer; seçim `localStorage`'da saklanır ve `<html data-density>` özniteliğiyle uygulanır.
  - 2 mod önerilmesinin gerekçesi: 5 kademeyi bakımı az olan bir vanilla kitte test etmek pahalı. 32 ve 40, Carbon'da ve Primer'in kontrol ölçeğinde ortak noktalar.

### 2.4 Kontrol yükseklikleri ve dokunma hedefi

| Sistem | Kademeler (px) | Varsayılan | Kaynak |
|---|---|---|---|
| Primer [R] | 24 / 28 / 32 / 40 / 48 | md 32 | https://primer.style/product/primitives/size/ |
| Carbon [R] | 24 / 32 / 40 / 48 / 64 / 80 | Form ve sayfa için 40–48 | https://carbondesignsystem.com/components/button/style/ |
| WCAG 2.5.8 (AA) | En az 24×24, ya da yeterli aralık istisnası | — | https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html |
| Apple HIG | En az 44×44 pt | — | https://developer.apple.com/design/human-interface-guidelines/accessibility |
| Material | 48×48 dp | — | https://m3.material.io/foundations/designing/structure |
| Carbon ikon [R] | Dokunma hedefi en az 44 px | — | https://carbondesignsystem.com/elements/icons/usage/ |

Kurallar:

- Masaüstünde varsayılan kontrol **32 px** (Primer md). Birincil form alanları **40 px** (Primer lg, Carbon md).
- [G] `@media (pointer:coarse)` altında tıklanabilir öğeler **en az 44 px** olur (Apple HIG ve Carbon ikon kuralı). WCAG 2.5.8'deki 24 px yalnız alt sınırdır, hedef değildir.
- Aynı satırdaki buton, alan ve select aynı yüksekliği paylaşır. Bu, Primer'deki size token'larının amacıdır.

### 2.5 İkon boyutları

| Sistem | Değer | Kaynak |
|---|---|---|
| Carbon [R] | Varsayılan 16 px (20/24/32 da var). 16 ve 20'lik ikonlar 14 ve 16 px metinle eşleşir. Metinle dikey ortalanır. | https://carbondesignsystem.com/elements/icons/usage/ |
| Carbon buton [R] | Butonda ikon 16 px | https://carbondesignsystem.com/components/button/style/ |
| Linear [B] | Yenilemede ikonlar küçültüldü; takım ikonlarının renkli arka planı kaldırıldı | https://linear.app/now/behind-the-latest-design-refresh |
| Raycast [R] | Bir listede ikonlu ve ikonsuz eylemler karıştırılmaz | https://developers.raycast.com/basics/prepare-an-extension-for-store |

Kural: 14 px metnin yanında **16 px ikon**, başlıkların yanında 20 px ikon. Çizgi kalınlığı tek olur. Bir listede ya hepsi ikonlu olur ya hiçbiri.

### 2.6 Köşe yarıçapı

| Sistem | Küçük | Kontrol | Kart / menü | Modal | Tam | Kaynak |
|---|---|---|---|---|---|---|
| Primer [R] | 3 | 6 | — | 12 (large) | 9999 | https://primer.style/product/primitives/size/ |
| Atlassian [R] | 2 (rozet, onay kutusu), 4 (etiket, ipucu) | 6 (buton, alan, menü öğesi) | 8 (kart, açılır menü) | 12 (modal, tablo), 16 | 999 | https://atlassian.design/foundations/radius |
| Geist [R] | 6 (base, small, tooltip) | — | 12 (menü) | 12, tam ekran 16 | — | https://vercel.com/geist/materials |
| Polaris [R] | 2, 4 | 6, 8 | 12 | 16, 20 | 9999 | https://github.com/Shopify/polaris/blob/main/polaris-tokens/src/themes/base/border.ts |

Ortak kurallar:

- **Kontrol 6 px**: Primer, Atlassian ve Geist'te aynı.
- **Kart ve menü 8–12 px.**
- **Modal 12 px.**
- **Rozet ve etiket 2–4 px**, ya da hap biçiminde tam yarıçap.

[G] İç içe öğelerde iç yarıçap = dış yarıçap − aradaki boşluk. Bu geometrik bir kural; uyulmazsa köşeler eşmerkezli görünmez.

### 2.7 Gölge ve yükseklik (elevation)

| Sistem | Kural | Kaynak |
|---|---|---|
| Atlassian [R] | Dört katman var: sunken, default, raised (gölgeli), overlay (gölgeli). Koyu temada yükseldikçe yüzey açılır. | https://atlassian.design/foundations/elevation |
| Polaris [R] | shadow-100 `0 1px 0 rgba(26,26,26,.07)` … shadow-600 `0 20px 20px -8px rgba(26,26,26,.28)`. Butonlarda iç bevel gölgesi. | https://github.com/Shopify/polaris/blob/main/polaris-tokens/src/themes/base/shadow.ts |
| Carbon [R] | Katmanlar gölgeyle değil renkle ayrılır; her katman bir adım açıktır. | https://carbondesignsystem.com/elements/color/overview/ |
| Material (koyu) [R] | Koyu temada yükseklik, beyaz örtü opaklığıyla gösterilir: 1dp %5, 2dp %7, 3dp %8, 4dp %9, 6dp %11, 8dp %12, 12dp %14, 16dp %15, 24dp %16. Formül: `(4,5·ln(dp+1)+2)%` | https://m2.material.io/design/color/dark-theme |
| Linear [B] | Yükseklik LCH açıklık farkıyla üretilir | https://linear.app/now/how-we-redesigned-the-linear-ui |

Kurallar:

1. **Açık temada** yükseklik gölgeyle gösterilir. En fazla 3 kademe: kart, açılır menü, modal.
2. **Koyu temada** yükseklik daha açık yüzey rengi ve 1 px kenarlıkla gösterilir. Gölge koyu zeminde neredeyse görünmez, bu yüzden tek başına yetmez. Atlassian ve Material bu konuda aynı kuralı veriyor.
3. Kart için kenarlık genelde yeterli; gölge açılan katmanlara (menü, popover, modal) ayrılır. Polaris'te en küçük gölge 1 px'lik çizgiden ibaret.

### 2.8 Hareket: süreler ve eğriler

| Sistem | Süreler | Eğriler | Kaynak |
|---|---|---|---|
| Carbon [R] | fast-01 70 ms (buton, anahtar); fast-02 110 ms (solma); moderate-01 150; moderate-02 240 (toast, genişleme); slow-01 400; slow-02 700 (arka plan karartma) | productive standard `cubic-bezier(0.2,0,0.38,0.9)`, entrance `(0,0,0.38,0.9)`, exit `(0.2,0,1,0.9)` | https://carbondesignsystem.com/elements/motion/overview/ |
| Atlassian [R] | Etkileşim 50–150 ms; geçiş 150–400 ms (açılır menü 150, modal 250); sık kullanılan etkileşim 150 ms'nin altında | ease-out bold `(0,0.4,0,1)`, ease-in-out bold `(0.4,0,0,1)` | https://atlassian.design/foundations/motion |
| Polaris [R] | 0, 50, 100, 150 … 500 ms (50 ms adımla) | ease-out `(0.19,0.91,0.38,1)`; giriş animasyonları 4 px kayarak gelir | https://github.com/Shopify/polaris/blob/main/polaris-tokens/src/themes/base/motion.ts |
| NN/g | 0,1 s anlık hissedilir, 1 s akışı bozmaz, 10 s dikkat sınırı | — | https://www.nngroup.com/articles/response-times-3-important-limits/ |
| WCAG 2.3.3 | Etkileşimle tetiklenen hareket kapatılabilmeli | — | https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html |

Ortak kurallar:

1. **Mikro etkileşim 70–150 ms.** Hover, basma ve anahtar; Carbon ile Atlassian örtüşüyor.
2. **Açılan katman 150–250 ms.** Menü 150, modal ve toast 240–250.
3. Süre, değişimin büyüklüğüyle artar (Carbon). 400 ms üstü yalnız büyük sahne değişimlerinde kullanılır.
4. **Giriş eğrisi yavaşlayarak durur, çıkış eğrisi hızlanarak gider.** Carbon'un entrance ve exit eğrileri böyle.
5. Kayma mesafesi küçük tutulur; Polaris 4 px kullanıyor.
6. `prefers-reduced-motion: reduce` açıkken Atlassian'a göre hareket kapanır ve değişim anında olur.

### 2.9 Sol menü (sidebar)

| Sistem | Kural | Kaynak |
|---|---|---|
| Carbon [R] | Sol panel 256 px geniş, menü öğesi 32 px yüksek | https://carbondesignsystem.com/components/UI-shell-left-panel/style/ |
| Atlassian [R] | Yan menü genişliği kullanıcı tarafından ayarlanır ve hatırlanır; klavyeyle de ayarlanabilir (oklar, Home/End). Ana alan en az 320 px. 1023 px ve altında menü üst katmana (overlay) dönüşür. | https://atlassian.design/components/navigation-system/layout/usage |
| Linear [B] | Menü, içerik öne çıksın diye "birkaç kademe" soluklaştırıldı. Etiket ve ikon hizası düzeltildi. | https://linear.app/now/behind-the-latest-design-refresh |
| Primer [R] | Kırılma noktaları 320/544/768/1012/1280/1400. Dar (<768) tek sütun, normal (≥768) iki sütun. | https://primer.style/product/getting-started/foundations/layout/ |

Kurallar:

- Genişlik **256 px**, öğe yüksekliği **32 px**.
- Menünün zemini içerikten **daha sakin**: daha düşük kontrast, vurgu rengi yok.
- **1024 px altında** menü overlay olur.
- [G] Daraltılmış ikon şeridi 48 px. Gerekçe: üst bardaki 48×48 eylem karolarıyla aynı ölçü.
- Seçili öğe bir arka plan tonuyla **ve** ek bir işaretle gösterilir (sol çizgi veya kalın yazı). Atlassian Flag'deki "yalnız renge güvenme" kuralı burada da geçerli.

### 2.10 Üst bar

| Sistem | Kural | Kaynak |
|---|---|---|
| Carbon [R] | Yükseklik 48 px. Menü tetikleyici ve eylemler 48×48. | https://carbondesignsystem.com/components/UI-shell-header/style/ |
| Linear [B] | "Ters L" kabuk: sol menü ve üst bar tek çerçeve oluşturur. Başlıktaki eylemler her sayfada aynı yerde durur. | https://linear.app/now/how-we-redesigned-the-linear-ui, https://linear.app/now/behind-the-latest-design-refresh |
| WCAG 2.4.11 (AA) | Odaklanan öğe yapışkan bir bar tarafından tamamen örtülmemeli | https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum.html |

Kural: Yükseklik **48 px**. Başlık eylemleri (birincil iş, arama ve komut, hesap) **her sayfada aynı sırada** durur. Üst bar yapışkansa `scroll-padding-top` bar yüksekliğine eşitlenir. Böylece klavyeyle gezilirken odaklanan öğe barın altında kalmaz (2.4.11).

### 2.11 Breadcrumb

| Kaynak | Kural |
|---|---|
| APG Breadcrumb [R] https://www.w3.org/WAI/ARIA/apg/patterns/breadcrumb/ | `<nav aria-label>` içinde sıralı liste kullanılır. Son öğe `aria-current="page"` taşır. Öteki öğeler bağlantıdır. |
| Primer degraded [R] https://primer.style/product/ui-patterns/degraded-experiences/ | Global gezinme hiçbir durumda gizlenmez |
| [G] | Bağlantısı olmayan bir grup adı breadcrumb'a girmez. Ya o grubun bir dizin sayfası olur ve bağlantı verilir, ya da grup adı breadcrumb'dan çıkarılır. Gerekçe: tıklanabilir görünen ama tıklanmayan metin bilgi kokusunu (information scent) bozar. Önceki turdaki "ölü grup etiketi" engeli tam olarak budur. |
| [G] | 390 px'te breadcrumb gizlenmez; yalnız bir üst düzey bağlantısına daralır ("‹ Üst sayfa adı"). Gerekçe: mobilde de "neredeyim / nasıl geri dönerim" sorusunun cevabı ekranda kalır. |

### 2.12 Komut paleti (⌘K / Ctrl+K)

| Kaynak | Kural |
|---|---|
| GitHub [R] https://docs.github.com/en/get-started/accessibility/github-command-palette | Ctrl/⌘+K ile açılır. Kapsam önekleri `>` (komut), `#`, `!`, `@`, `/` var. Tab kapsamı daraltır. Ctrl+Enter yeni sekmede açar. Esc veya aynı kısayol kapatır. |
| Raycast [R] https://developers.raycast.com/api-reference/user-interface/action-panel | Birinci eylem Enter, ikinci eylem ⌘Enter. Eylemler bölümlere ayrılır (örneğin "Tehlikeli bölge"). Alt menü, paneli kendi eylemleriyle değiştirir. |
| Raycast [R] https://developers.raycast.com/basics/prepare-an-extension-for-store | Arama alanında her zaman placeholder olur. Alt menü açan eylemin adı "…" ile biter. |
| APG Combobox [R] https://www.w3.org/WAI/ARIA/apg/patterns/combobox/ | Odak girişte kalır; seçili sonuç `aria-activedescendant` ile bildirilir. Oklar, Enter, Esc ve Home/End çalışır. |

Kurallar:

- Palet; sayfalara gitme, birincil işleri başlatma ("Yeni çalışma") ve ayarları tek yerden sunar.
- Kısayol, ilgili menü öğesinin yanında `<kbd>` olarak da görünür.
- [G] Türkçe arama `toLocaleLowerCase('tr-TR')` ile normalize edilir, böylece "İ/i" ve "I/ı" doğru eşleşir. Ayrıca aksansız eşleşme yapılır: "musteri" yazınca "müşteri" bulunur. Gerekçe: Türkçe klavyesi olmayan kullanıcılar da var.

### 2.13 Tablo örüntüleri

| Sistem | Kural | Kaynak |
|---|---|---|
| Carbon [R] | Satır 24/32/40/48/64; başlık satırı gövde satırıyla aynı boyda. Hücre iç boşluğu 16 px; sütunlar arası en az 16 px. Başlık 14/600, gövde 14/400, tablo başlığı 20 px. Zebra, hover, seçili ve seçili-hover için ayrı token'lar var. | https://carbondesignsystem.com/components/data-table/style/ |
| Geist [R] | label-13'ün tablo rakamlı (tabular) varyantı var | https://vercel.com/geist/typography |
| Atlassian [R] | Tablo yarıçapı 12 px (xlarge) | https://atlassian.design/foundations/radius |
| Attio [Ü] | Hücreler 14 px Inter, sayılar sağa hizalı | https://www.saasframe.io/examples/attio-companies-table |

Kurallar:

1. Rakamlar `font-variant-numeric: tabular-nums` ile yazılır ve **sağa hizalanır**. Sağa hizalamanın gerekçesi: basamaklar alt alta gelince kıyas kolaylaşır.
2. Başlık satırı yapışkandır ve gövde satırıyla aynı yüksekliktedir.
3. Hücre yatay iç boşluğu 16 px. Sıkı modda bu 12 px'e iner; Primer'in normal yoğunluk değeri 12.
4. Satır seçimi, hover ve odak birbirinden ayırt edilir; her biri ayrı token'dır.
5. [G] Türkçe sıralama `Intl.Collator('tr')` ile yapılır. Sayı ve tarih biçimi `Intl.NumberFormat('tr-TR')` / `Intl.DateTimeFormat('tr-TR')` ile verilir (ondalık ayırıcı virgül).
6. 390 px'te tablo yatay kaydırılır. İlk sütun yapışkan kalır, ya da tablo kart listesine dönüşür. Sayfanın kendisi yatay kaymaz (WCAG 1.4.10, https://www.w3.org/WAI/WCAG22/Understanding/reflow.html).

### 2.14 Boş / yükleniyor / hata

| Kaynak | Kural |
|---|---|
| Primer Loading [R] https://primer.style/product/ui-patterns/loading/ | 1 sn altında hiçbir şey gösterilmez. 1–3 sn spinner, 3–10 sn belirli ilerleme göstergesi, 10 sn üstü arka plan işi olur. Büyük alanlarda skeleton kullanılır; öğeler yüklendikçe gösterilir. `role=status` öğesi DOM'da her zaman durur; `aria-busy` kullanılır; tek duyuru yapılır. |
| NN/g https://www.nngroup.com/articles/skeleton-screens/ | 1 sn altında hiçbir şey gösterilmez. 10 sn'ye kadar tam sayfada skeleton, tek modülde spinner kullanılır. 10 sn üstünde ilerleme çubuğu gösterilir. Yalnız çerçeveyi gösteren skeleton kötüdür. |
| Primer Empty [R] https://primer.style/product/ui-patterns/empty-states/ | Blankslate yapısı: başlık + isteğe bağlı açıklama + **tek birincil eylem** + isteğe bağlı bağlantı. Hata durumunda teknik dil ve oyunbaz görsel kullanılmaz. |
| Primer Degraded [R] https://primer.style/product/ui-patterns/degraded-experiences/ | **Global gezinme asla gizlenmez.** Erişilemeyen içeriğin yerine satır içi hata ya da Blankslate gösterilir. Veri kaybı ima edilmez. Veri gelmiyorsa sayaçlar gizlenir. |
| Raycast [R] https://developers.raycast.com/basics/prepare-an-extension-for-store | Veri gelmeden boş liste çizilmez; aksi halde "sonuç yok" metni bir an yanıp söner. Boş görünüm özelleştirilir. |

Kurallar:

1. Hata, **kabuğun içinde** gösterilir. Üst bar ve sol menü yerinde kalır, yalnız içerik alanı hata kartına döner. Bu kural, önceki turdaki "hata sayfası bütün kabuğu düşürüyor" engelinin doğrudan çözümü.
2. Hata kartında üç öğe olur: ne olduğunu söyleyen sade bir cümle, "Tekrar dene" eylemi ve destek için kısa bir hata kodu. Ham hata metni hiç gösterilmez (kit kuralı).
3. Boş durumun tek birincil eylemi o sayfaya özgüdür. Aynı eylem aynı ekranda ikinci kez yer almaz.
4. "Yükleniyor" ile "boş" asla karışmaz. Veri gelene kadar "sonuç yok" metni çizilmez.

### 2.15 Skeleton

| Kaynak | Kural |
|---|---|
| Carbon [R] https://carbondesignsystem.com/patterns/loading-pattern/ | Skeleton yalnız kap ve veri bileşenleri içindir (karo, liste, tablo, kart). Buton, alan, toast, menü ve modalda skeleton olmaz. Birkaç saniyeden uzun sürerse ilerleme göstergesine geçilir. |
| web.dev CLS https://web.dev/articles/cls | İyi eşik 0,1 ve altı. Skeleton, nihai yerleşimle aynı boyutta olmalı; yoksa içerik gelince sayfa kayar. |
| NN/g | Yalnız çerçeve gösteren skeleton işe yaramaz; skeleton gerçek içeriğin biçimini taklit etmeli |

Kurallar:

- Skeleton satırları gerçek satır yüksekliğini (32 veya 40) ve sütun genişliklerini kullanır.
- Parıltı animasyonu `prefers-reduced-motion` açıkken durur.
- `aria-hidden="true"` verilir; ekran okuyucuya durum ayrıca `role=status` ile bildirilir.

### 2.16 Toast

| Sistem | Kural | Kaynak |
|---|---|---|
| Primer [R] | Toast **önerilmiyor**: WCAG 2.2.1, 1.3.2, 2.1.1 ve 4.1.3 ile sorun çıkarıyor. Basit başarılı işlemde geri bildirim sonucun kendisidir; gerekirse banner veya satır içi mesaj kullanılır. | https://primer.style/accessibility/toasts/ |
| Carbon [R] | Sağ üstte, aralarında 8 px. Varsayılan olarak kalıcı; 5 sn sonra kendiliğinden kapanabilir. Eylem içeren toast kendiliğinden kapanmaz. Tek eylem, en fazla 2 satır. Bildirim merkezi önerilir. | https://carbondesignsystem.com/components/notification/usage/ |
| Atlassian Flag [R] | Sol altta. Başarı mesajı kendiliğinden kapanır; hata ve uyarı asla kapanmaz. En fazla 2 bağlantı. Yalnız renge güvenilmez. | https://atlassian.design/components/flag/usage |
| Polaris / App Bridge [R] | Süre ms ile verilir (örnek 5000). "Geri al" eylemi var. Hızlı onay, geri alma ve yeniden deneme için kullanılır. | https://shopify.dev/docs/api/app-home/apis/toast |
| WCAG 2.2.1 | Kendiliğinden kapanan mesaj bir zaman sınırıdır. Kapatma, süreyi 10 kat uzatma ya da uzatma seçeneği gerekir. | https://www.w3.org/WAI/WCAG22/Understanding/timing-adjustable.html |

Ortak kural (sistemlerin uzlaştığı alan):

1. **Hata ve uyarı mesajı kendiliğinden kapanmaz.** Toast yerine satır içi mesaj kullanılır.
2. Toast yalnız kritik olmayan başarı mesajı ve "Geri al" için kullanılır. En fazla 2 satır, tek eylem.
3. Canlı bölge (`role=status`) sayfa yüklenirken DOM'a konur; mesaj sonradan içine yazılır. Primer'deki "her zaman çizili" kuralı bu.
4. [G] Geri al toast'u, üzerine gelinince veya odaklanınca süresini durdurur. Aynı geri alma "Son işlemler" ya da çöp kutusundan bir süre daha yapılabilir. Böylece toast'un süresi tek yol olmaktan çıkar ve 2.2.1'in amacı karşılanır.

### 2.17 Onay penceresi yerine geri al

| Kaynak | Kural |
|---|---|
| NN/g https://www.nngroup.com/articles/confirmation-dialog/ | Rutin onay pencereleri okunmadan tıklanır; geri al daha güçlü bir güvencedir. Onay penceresi geri alınamaz işlemler için kalır. |
| Polaris toast | "Geri al" eylemli toast resmî bir örüntü |
| Kit kuralı | `confirm`, `alert` ve `prompt` yasak |

Kurallar:

- Silme, arşivleme ve durum değişikliği **hemen uygulanır** (iyimser arayüz) ve bir **geri al** seçeneği sunar. Arka uçta yumuşak silme kullanılır.
- Gerçekten geri alınamayan işlemler (hesap kapatma, kalıcı silme) sayfa içi `<dialog>` ile yapılır. Bu pencere sonucu açıkça yazar; düğme fiili tekrarlar ("Hesabı kapat"), "Tamam" yazmaz.

### 2.18 Koyu tema: renk inşası

| Kaynak | Kural |
|---|---|
| Material codelab [R] https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html | Taban #121212 (saf siyah değil). Beyaz metin %87 / %60 / %38 opaklıkta (yüksek / orta / pasif). Saf beyaz metin koyu zeminde yayılır; doygun renkler titreşir. |
| Carbon [R] https://carbondesignsystem.com/elements/color/overview/ | Gray 100 teması: zemin #161616, katmanlar #262626 → #393939 → #525252. Her katman bir adım açık. Hover yarım adım, seçili bir adım, aktif iki adım. Odak beyaz kenarlık. |
| Atlassian [R] elevation | Koyu temada yükseldikçe yüzey açılır |
| Linear [B] | Tema 3 değişkenden üretilir (taban, vurgu, kontrast); renkler LCH'de hesaplanır. Yenilemede gri daha sıcak ve daha az doygun yapıldı; ayırıcılar azaltıldı ve yumuşatıldı. |
| Geist [R] https://vercel.com/geist/colors | 10 kademeli ölçek. 100–300 bileşen zemini (varsayılan / hover / aktif), 400–600 kenarlık, 700–800 güçlü zemin, 900 ikincil metin, 1000 birincil metin. |
| Stripe [R] https://stripe.com/blog/accessible-color-systems | Renk ölçeği CIELAB'de kurulur. Küçük metinde 4,5:1 için "en az beş kademe" fark gerekir; ikon ve büyük metin için 4 kademe. Rozetlerde zemin ve metin birer kademe kaydırılır. |

Kurallar:

1. Zemin **saf siyah değil**, #121212–#161616 aralığında.
2. Yüzeyler 3–4 katmandır ve her katman bir adım açıktır. Material örtü değerleri #121212 üzerine hesaplandığında: 1dp ≈ #1e1e1e, 4dp ≈ #272727, 8dp ≈ #2e2e2e, 24dp ≈ #383838.
3. Metin saf beyaz değil. %87 opak beyaz, #121212 zemin üzerinde yaklaşık #e0e0e0 eder.
4. Vurgu renkleri koyu temada doygunluğu azaltılmış veya açıklaştırılmış tonlarla kullanılır (Material).
5. Ayırıcılar az ve yumuşak olur. Linear'ın yenilemesinde ayırıcı sayısı azaltıldı.
6. Tema renkleri tek kaynaktan, rol adlarıyla üretilir. Linear'da 3 girdi değişkeni, Geist'te kademe-rol eşlemesi var.

### 2.19 Vurgu rengi oranı ve Sales amber (#ffb71b) kontrastı

Hiçbir sistem vurgu rengi için **yüzde oranı yayımlamıyor**. Aşağıdaki kural **[G]**, yani gerekçeli bir öneri. Dayanakları:

- Geist'te vurgu kademeleri belirli rollere bağlı.
- Linear "chrome mavisini" azalttı.
- Material, doygun renklerin koyu zeminde titreştiği konusunda uyarıyor.

Kural (oran değil, rol sınırı): Amber yalnız şu 5 rolde kullanılır.

1. Ekrandaki **tek** birincil buton (dolgu)
2. Seçili menü öğesinin işareti
3. Koyu temada odak halkası
4. Ana metrik veya ilerleme vurgusu
5. Marka logosu

Bağlantılar, ikincil butonlar, rozetler ve grafik serileri amber kullanmaz.

Kontrast hesabı: WCAG göreli parlaklık formülüyle yapıldı. Eşikler: 1.4.3 metin için 4,5:1 (https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), 1.4.11 arayüz bileşeni için 3:1 (https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html).

| Çift | Oran | Sonuç |
|---|---|---|
| #ffb71b (L ≈ 0,552) zemin, #1a1a1a metin | ≈ 10,0:1 | Geçer: dolgu üstünde koyu metin doğru |
| #ffb71b metin veya kenarlık, beyaz zemin | ≈ 1,74:1 | **Kalır.** Açık temada amber; metin, bağlantı, odak halkası ya da tek başına kenarlık olarak kullanılamaz. |
| #ffb71b, #161616 zemin | ≈ 10,4:1 | Geçer: koyu temada amber odak halkası ve metin olarak uygundur |
| #b07800, beyaz zemin | ≈ 3,8:1 | 3:1'i geçer: açık temada odak halkası ve kenarlık için |
| #8a5a00, beyaz zemin | ≈ 5,9:1 | 4,5:1'i geçer: açık temada amber tonlu metin gerekiyorsa |

Sonuç: Açık temada amber butonun çevresiyle sınırı 1,74:1'de kalır. Bu yüzden butonun beyaz zeminden ayrılması dolguya bağlı olamaz; metin etiketi ve konumu taşımalıdır. Daha güvenli seçenek, butona #b07800 tonunda 1 px kenarlık vermek.

### 2.20 Tema seçimi: Açık / Koyu / Sistem

| Kaynak | Kural |
|---|---|
| Android [R] https://developer.android.com/develop/ui/views/theming/darktheme | Üç seçenek var: Açık, Koyu, Sistem varsayılanı. Varsayılan olarak Sistem önerilir. |
| Media Queries 5 https://www.w3.org/TR/mediaqueries-5/#prefers-color-scheme | `prefers-color-scheme` tercihi |
| CSS Color Adjust https://www.w3.org/TR/css-color-adjust-1/ | `color-scheme`, yerel kontrollerin ve kaydırma çubuklarının temaya uymasını sağlar |

Kurallar:

- Varsayılan **Sistem**. Elle seçim `localStorage`'da saklanır ve `<html data-theme>` ile uygulanır.
- `color-scheme` seçili temaya eşitlenir.
- Tema, sayfa çizilmeden uygulanmalı; yoksa açılışta yanlış tema bir an görünür. CSP inline script'e izin vermediği için bu küçük bir harici dosyayla `<head>` içinde, `defer` olmadan yüklenir.

---

## 3. 15 kriter için ortak kurallar (özet tablolar)

### 3.1 Bilgi mimarisi ve menü adları (7)

| Kural | Değer / ölçüt | Kaynak |
|---|---|---|
| Bir kavramın tek adı olur | Ad sözlüğü tek dosyada tutulur; arayüzde başka ad geçmez | NN/g sezgisel 4 https://www.nngroup.com/articles/ten-usability-heuristics/ |
| Breadcrumb'da ölü grup olmaz | Her ata öğe bağlantıdır | APG Breadcrumb |
| Eylem adı fiille başlar ve tutarlıdır | "Planı yükselt" ile "Plan değişikliği iste" ikilisi tek ada iner | NN/g sezgisel 4 |
| İç ad sızmaz | `MOD.ad` gibi kod adları ekrana çıkmaz | [G] |
| Başlık hiyerarşisi | Tek h1, seviye atlanmaz | Atlassian typography |

### 3.2 Ekran verimliliği / yoğunluk (7)

| Kural | Değer | Kaynak |
|---|---|---|
| Gövde metni | 14/20 | Carbon, Atlassian, Polaris |
| Tablo satırı | 40 rahat / 32 sıkı | Carbon data table |
| Kontrol | 32 masaüstü, 40 form | Primer size |
| Sayfa azami genişliği | 1280 px, kenar boşluğu 16 → 24 | Primer layout |
| Yoğunluk modu yazı boyutunu değiştirmez | Yalnız boşluk ve satır | Primer, Carbon |

### 3.3 Üst bar ile sol menü uyumu (8)

| Kural | Değer | Kaynak |
|---|---|---|
| Üst bar | 48 px, eylem karoları 48×48 | Carbon header |
| Sol menü | 256 px, öğe 32 px | Carbon left panel |
| Overlay'e geçiş | 1024 px altı | Atlassian layout |
| Ters L kabuk, menü içerikten sakin | Nitel | Linear [B] |
| Odak barın altında kalmaz | `scroll-padding-top` = bar yüksekliği | WCAG 2.4.11 |

### 3.4 Boş / yükleniyor / hata (7,5)

| Kural | Değer | Kaynak |
|---|---|---|
| Gecikme eşikleri | <1 sn hiçbir şey, 1–3 sn spinner, 3–10 sn ilerleme, >10 sn arka plan | Primer loading |
| Hata kabuğun içinde | Gezinme asla gizlenmez | Primer degraded |
| Boş durum | Başlık + açıklama + tek birincil eylem | Primer empty |
| Ham hata gösterilmez | Sade cümle + tekrar dene + kısa kod | Kit kuralı, Primer (teknik dil yok) |
| Canlı bölge | `role=status` baştan DOM'da; `aria-busy` | Primer loading |

### 3.5 Görevi tamamlama kolaylığı (7,5)

| Kural | Değer | Kaynak |
|---|---|---|
| Ekranda tek birincil eylem | Birincil buton yalnız ilgili sayfada ve bir kez | Primer Blankslate (tek birincil eylem) |
| Onay yerine geri al | Yumuşak silme + geri al | NN/g confirmation |
| Komut paleti | ⌘/Ctrl+K, Enter birinci eylem, ⌘Enter ikinci eylem | GitHub, Raycast |
| Etkileşim gecikmesi | INP ≤ 200 ms (p75) | https://web.dev/articles/inp |

### 3.6 Görsel hiyerarşi (7,5)

| Kural | Değer | Kaynak |
|---|---|---|
| İçerik, kabuktan parlak | Menü zemini ve ikonları bir kademe sönük | Linear [B] |
| Vurgu rolle sınırlı | 5 rol (§2.19) | [G] |
| Başlık ölçeği | Sayfa başlığı 20/28 veya 24/32; bölüm başlığı 16/24 600 | Carbon, Polaris, Primer |
| Ayırıcı yerine boşluk | Ayırıcılar az ve yumuşak | Linear [B] |

### 3.7 Tipografi (7)

| Kural | Değer | Kaynak |
|---|---|---|
| Ölçek | 12/16, 13/20, 14/20, 16/24, 20/28, 24/32, 32/40 | Carbon, Polaris, Atlassian |
| Rakamlar | `tabular-nums` (tablo ve metrik) | Geist label-13 |
| Başlıkta harf aralığı | 20 px üstü negatif (-0,2 … -0,54 px) | Polaris font.ts |
| Görüntü fontu ayrımı | Başlık için ayrı kesim; panelde Inter Tight 700 zaten var | Linear (Inter Display) [B] |
| Türkçe | `lang="tr"`, latin-ext alt kümesi; `text-transform` dile duyarlı | CSS Text 3 https://www.w3.org/TR/css-text-3/#text-transform-property |

### 3.8 Renk ve koyu tema (8)

| Kural | Değer | Kaynak |
|---|---|---|
| Zemin saf siyah değil | #121212–#161616 | Material, Carbon |
| Katmanlar | Her biri bir adım açık; hover yarım adım, seçili bir adım | Carbon color |
| Metin | %87 / %60 / %38 beyaz | Material codelab |
| Kademe-rol eşlemesi | 100–300 zemin, 400–600 kenarlık, 900–1000 metin | Geist colors |
| Metin kontrastı | Ölçekte en az 5 kademe fark | Stripe |

### 3.9 Tutarlılık (7)

| Kural | Değer | Kaynak |
|---|---|---|
| Yarıçap | 4 rozet / 6 kontrol / 8 kart / 12 modal | Atlassian, Primer, Geist |
| Kontrol boyu | Aynı satırda aynı boy (32/40) | Primer size |
| İkon | 16 px, ya hepsi ikonlu ya hiçbiri | Carbon, Raycast |
| Token tek kaynak | 98 değişken 3 girdiye indirildi (Linear) | Linear [B] |

### 3.10 Güncel / premium his (7)

| Kural | Değer | Kaynak |
|---|---|---|
| Hareket | 70–150 ms mikro, 150–250 ms katman; giriş ve çıkış eğrileri ayrı | Carbon, Atlassian |
| Gölge | En fazla 3 kademe, katmanlara ayrılır | Polaris, Atlassian |
| Sıcak ve az doygun gri | Nitel | Linear [B] |
| Basmada geri bildirim | 70 ms içinde görsel değişim | Carbon fast-01; NN/g 0,1 sn |

### 3.11 Mobil 390 px (8)

| Kural | Değer | Kaynak |
|---|---|---|
| Yeniden akış | 320 CSS px'te yatay kaydırma olmaz (tablolar hariç) | WCAG 1.4.10 |
| Dokunma hedefi | En az 44 px (`pointer:coarse`) | Apple HIG, Carbon |
| Breadcrumb | Gizlenmez; "‹ Üst sayfa" bağlantısına daralır | [G], APG |
| Güvenli alan | `env(safe-area-inset-*)` | CSS Env https://www.w3.org/TR/css-env-1/ |
| Menü | Overlay; odak kapanı + Esc | Atlassian layout, APG Dialog https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/ |

### 3.12 Kontrast, odak halkası, klavye (8,5)

| Kural | Değer | Kaynak |
|---|---|---|
| Metin | 4,5:1 (büyük metin 3:1) | WCAG 1.4.3 |
| Arayüz ve odak | 3:1 | WCAG 1.4.11 |
| Odak görünümü | 2 px çevre, 3:1 değişim (AAA) | WCAG 2.4.13 https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html |
| Odak çizgisi | 2 px outline, -2 px offset (Primer); açık temada #b07800, koyu temada #ffb71b | Primer size, §2.19 hesabı |
| Örtülmeme | Yapışkan bar odağı örtmez | WCAG 2.4.11 |
| Palet | Combobox ve activedescendant deseni | APG |

### 3.13 Taşma ve kırılmalar (8)

| Kural | Değer | Kaynak |
|---|---|---|
| Metin aralığı testi | Satır 1,5; paragraf 2×; harf 0,12 em; kelime 0,16 em uygulanınca içerik kesilmez | WCAG 1.4.12 https://www.w3.org/WAI/WCAG22/Understanding/text-spacing.html |
| Esnek kutu çocukları | `min-width:0`; uzun e-posta ve URL için `overflow-wrap:anywhere` | [G]: hesap sayfasındaki kesilme engeli |
| Kesilen metin | Tam metin `title` ya da ipucuyla erişilebilir kalır | [G] |
| Türkçe uzun kelime | `lang="tr"` + `hyphens:auto` (tarayıcı desteği değişken; test edilir) | CSS Text 3 |

### 3.14 Bakım kolaylığı (7,5)

| Kural | Değer | Kaynak |
|---|---|---|
| Tek token dosyası | Ham değerler → rol token'ları → bileşen | Geist kademe-rol, Linear 3 girdi |
| Tema | `[data-theme]` + `prefers-color-scheme` yedeği | Media Queries 5 |
| Yoğunluk | `[data-density]` yalnız boşluk ve satır token'larını değiştirir | Primer |
| Ad sözlüğü | Arayüz metinleri tek sözlükten gelir | NN/g sezgisel 4 |

### 3.15 Performans izlenimi (7,5)

| Kural | Değer | Kaynak |
|---|---|---|
| INP | ≤ 200 ms iyi, > 500 ms kötü (p75) | https://web.dev/articles/inp |
| LCP | ≤ 2,5 sn | https://web.dev/articles/lcp |
| CLS | ≤ 0,1; skeleton nihai boyutta | https://web.dev/articles/cls |
| Font | Kendi sunucuda, `font-display:swap`; kritik kesim preload edilir | https://web.dev/articles/font-best-practices |
| Gecikme eşiği | 1 sn altında gösterge yok (yanıp sönme olmaz) | Primer, NN/g |
| İyimser arayüz | İşlem anında yansır; hata olursa geri alınır ve satır içi bildirilir | [G], NN/g 0,1 sn sınırı |

---

## 4. Sales için önerilen token seti (kit kısıtlarına uygun)

Kısıtlar:

- Harici CDN yok; fontlar panelde zaten kendi sunucuda (Inter 400/500/600 ve Inter Tight 700, latin + latin-ext).
- Inline stil yok.
- Build aracı yok.

```css
:root{
  /* boşluk: §2.2 kesişimi */
  --s-0-5:2px; --s-1:4px; --s-2:8px; --s-3:12px; --s-4:16px; --s-6:24px; --s-8:32px; --s-12:48px;
  /* tip: §2.1 */
  --t-xs:12px/16px; --t-sm:13px/20px; --t-md:14px/20px; --t-lg:16px/24px;
  --t-h3:20px/28px; --t-h2:24px/32px; --t-h1:32px/40px;
  /* yarıçap: §2.6 */
  --r-sm:4px; --r-md:6px; --r-lg:8px; --r-xl:12px; --r-full:9999px;
  /* kontrol ve kabuk: §2.4, §2.9, §2.10 */
  --h-ctl:32px; --h-ctl-lg:40px; --h-top:48px; --w-side:256px; --w-rail:48px;
  /* hareket: §2.8 (Carbon productive) */
  --d-1:70ms; --d-2:110ms; --d-3:150ms; --d-4:240ms;
  --e-std:cubic-bezier(.2,0,.38,.9); --e-in:cubic-bezier(0,0,.38,.9); --e-out:cubic-bezier(.2,0,1,.9);
  /* vurgu: §2.19 */
  --accent:#ffb71b; --on-accent:#1a1a1a;
}
[data-theme="light"]{ --accent-line:#b07800; --accent-text:#8a5a00; }
[data-theme="dark"] { --bg:#161616; --l1:#1e1e1e; --l2:#272727; --l3:#2e2e2e; --fg:#e0e0e0; --accent-line:#ffb71b; }
[data-density="sik"]{ --h-row:32px; --pad-x:12px; }   /* varsayılan: --h-row:40px; --pad-x:16px */
@media (pointer:coarse){ :root{ --h-ctl:44px; } }
@media (prefers-reduced-motion:reduce){ :root{ --d-1:0ms; --d-2:0ms; --d-3:0ms; --d-4:0ms; } }
```

Koyu katman değerlerinin kaynağı: Material örtü yüzdeleri, #121212 yerine #161616 tabana uygulandı (Carbon Gray 100 tabanı). Bu yüzden değerler yaklaşık. Nihai ton, Linear'ın sıcak gri yönünde biraz ısıtılabilir; ısıtma yapılırsa §2.19'daki kontrast oranları yeniden hesaplanmalı.

---

## 5. Önceki turdaki engellerin kaynaklı çözümü

| Engel | Çözüm | Dayanak |
|---|---|---|
| "Özel Çözümler" / "Özel AI" | Tek ad seçilir; sözlükte kilitlenir | NN/g sezgisel 4 |
| Breadcrumb grup etiketi ölü metin | Ata öğe ya bağlantı olur ya breadcrumb'dan çıkarılır | APG Breadcrumb |
| "Yeni çalışma" ilgisiz sayfalarda ve sonuç ekranında iki kez | Sayfa başına tek birincil eylem; genel erişim komut paletinden | Primer Blankslate, GitHub palet |
| Hata sayfası kabuğu düşürüyor | Hata içerik alanında; gezinme yerinde kalır | Primer degraded |
| "Planı yükselt" / "Plan değişikliği iste" | Tek eylem adı | NN/g sezgisel 4 |
| Hesap sayfasında kesilme | `min-width:0` + `overflow-wrap:anywhere` + 1.4.12 testi | WCAG 1.4.12 |
| 390 px'te breadcrumb yok | "‹ Üst" bağlantısına daralma | [G] + Primer (gezinme gizlenmez) |
| Yükleniyor durumu yalnız spinner | Kap bileşenlerde skeleton; 1 sn eşiği | Carbon loading, Primer, NN/g |
| `MOD.ad` sızıntısı | İç adlar sözlük dışında ekrana çıkmaz | [G] |

---

## 6. 10 puanı ayıran 25 ayrıntı

1. **Gövde 14/20, etiket 12/16.** Carbon, Atlassian ve Polaris'te aynı; satır yükseklikleri 4 px ızgarasında.
2. **Rakamlar `tabular-nums` ile ve sağa hizalı.** Tabloda basamaklar alt alta gelir (Geist label-13 tabular).
3. **20 px üstü başlıkta negatif harf aralığı** (-0,2 … -0,54 px, Polaris). 12 px etikette hafif pozitif aralık (+0,32 px, Carbon).
4. **Boşlukta yalnız 2/4/8/12/16/24/32/48.** Ara değer yok; dört sistemin kesişimi bu.
5. **Aynı satırdaki buton, alan ve select aynı boyda** (32 veya 40, Primer).
6. **Yarıçap rolle eşleşir: 4 / 6 / 8 / 12.** İç içe öğede iç yarıçap = dış yarıçap − boşluk.
7. **14 px metnin yanında 16 px ikon**, metinle dikey ortalı (Carbon). Bir listede ya hepsi ikonlu ya hiçbiri (Raycast).
8. **Mikro etkileşim 70–150 ms, katman 150–250 ms.** Giriş yavaşlayarak durur, çıkış hızlanarak gider (Carbon eğrileri).
9. **`prefers-reduced-motion` açıkken hareket anında olur.** Skeleton parıltısı da durur (Atlassian, WCAG 2.3.3).
10. **Koyu zemin #121212–#161616.** Saf siyah değil; metin %87 beyaz (Material).
11. **Koyu temada yükseklik = daha açık yüzey + 1 px kenarlık.** Gölgeye güvenilmez (Atlassian, Carbon).
12. **Hover yarım adım, seçili bir adım, aktif iki adım** açıklık farkıyla gösterilir (Carbon).
13. **Amber yalnız 5 rolde.** Açık temada amber metin veya odak halkası yok (1,74:1). Açık temada odak #b07800 (3,8:1). Dolgu üstünde metin #1a1a1a (10:1).
14. **Tema: Açık / Koyu / Sistem; varsayılan Sistem.** Tema ilk çizimden önce uygulanır, yanlış tema yanıp sönmez. `color-scheme` temayla eşleşir.
15. **Üst bar 48 px, sol menü 256 px, menü öğesi 32 px** (Carbon). 1024 px altında menü overlay olur (Atlassian).
16. **Menü içerikten sakin.** Vurgu yalnız seçili öğenin işaretinde (Linear).
17. **Breadcrumb'ın her ata öğesi bağlantı.** Mobilde breadcrumb gizlenmez, "‹ Üst" bağlantısına daralır.
18. **⌘/Ctrl+K komut paleti.** Combobox deseni; Enter birinci eylem, ⌘Enter ikinci eylem; Türkçe ve aksansız eşleşme.
19. **Ekranda tek birincil eylem.** Aynı eylem aynı ekranda iki kez yer almaz (Primer Blankslate).
20. **Hata kabuğun içinde.** Gezinme asla kaybolmaz; sade cümle + "Tekrar dene" + kısa kod; ham hata yok (Primer degraded).
21. **1 sn altında gösterge yok, 1–3 sn spinner, sonrasında ilerleme.** "Sonuç yok" metni veri gelmeden çizilmez (Primer, NN/g, Raycast).
22. **Skeleton yalnız kap bileşenlerde ve nihai boyutta.** CLS ≤ 0,1 (Carbon, web.dev).
23. **Hata ve uyarı kendiliğinden kapanmaz.** Toast yalnız başarı ve geri al için; canlı bölge baştan DOM'da (Primer, Atlassian, Carbon, WCAG 2.2.1).
24. **Onay penceresi yerine geri al.** Gerçekten geri alınamayan işlemde sayfa içi `<dialog>` ve fiil tekrarlayan düğme (NN/g).
25. **Türkçe doğruluk.** `lang="tr"`, `toLocaleUpperCase('tr-TR')`, `Intl.Collator('tr')`, `Intl.NumberFormat('tr-TR')`, latin-ext font alt kümesi. "İ/ı" büyük-küçük dönüşümde bozulmaz.

---

## 7. Kaynak listesi

- IBM Carbon:
  - Hareket: https://carbondesignsystem.com/elements/motion/overview/
  - Boşluk: https://carbondesignsystem.com/elements/spacing/overview/
  - Renk: https://carbondesignsystem.com/elements/color/overview/
  - Tipografi: https://carbondesignsystem.com/elements/typography/type-sets/
  - İkon: https://carbondesignsystem.com/elements/icons/usage/
  - Buton: https://carbondesignsystem.com/components/button/style/
  - Veri tablosu: https://carbondesignsystem.com/components/data-table/style/
  - Kabuk: https://carbondesignsystem.com/components/UI-shell-header/style/, https://carbondesignsystem.com/components/UI-shell-left-panel/style/
  - Bildirim: https://carbondesignsystem.com/components/notification/usage/
  - Yükleme: https://carbondesignsystem.com/patterns/loading-pattern/
- GitHub Primer:
  - https://primer.style/product/primitives/size/
  - https://primer.style/product/primitives/typography/
  - https://primer.style/product/getting-started/foundations/typography/
  - https://primer.style/product/getting-started/foundations/layout/
  - https://primer.style/product/ui-patterns/loading/
  - https://primer.style/product/ui-patterns/empty-states/
  - https://primer.style/product/ui-patterns/degraded-experiences/
  - https://primer.style/product/ui-patterns/notification-messaging/
  - https://primer.style/accessibility/toasts/
- Shopify Polaris (token dosyaları): https://github.com/Shopify/polaris/tree/main/polaris-tokens/src; App Bridge toast: https://shopify.dev/docs/api/app-home/apis/toast
- Atlassian:
  - https://atlassian.design/foundations/spacing
  - https://atlassian.design/foundations/typography
  - https://atlassian.design/foundations/radius
  - https://atlassian.design/foundations/elevation
  - https://atlassian.design/foundations/motion
  - https://atlassian.design/components/navigation-system/layout/usage
  - https://atlassian.design/components/flag/usage
- Linear: https://linear.app/now/how-we-redesigned-the-linear-ui, https://linear.app/now/behind-the-latest-design-refresh
- Vercel Geist: https://vercel.com/geist/colors, https://vercel.com/geist/materials, https://vercel.com/geist/typography
- Stripe: https://stripe.com/blog/accessible-color-systems, https://docs.stripe.com/stripe-apps/style
- Raycast: https://developers.raycast.com/api-reference/user-interface/action-panel, https://developers.raycast.com/basics/prepare-an-extension-for-store
- Attio:
  - Resmî (SDK): https://docs.attio.com/sdk/components/typography
  - Üçüncü taraf [Ü]: https://nadesign.pages.dev/references/attio-layout-patterns/, https://www.saasframe.io/examples/attio-companies-table
- Material:
  - Koyu tema codelab: https://codelabs.developers.google.com/codelabs/design-material-darktheme/index.html
  - Koyu tema: https://m2.material.io/design/color/dark-theme
  - Android: https://developer.android.com/develop/ui/views/theming/darktheme
- NN/g:
  - https://www.nngroup.com/articles/confirmation-dialog/
  - https://www.nngroup.com/articles/response-times-3-important-limits/
  - https://www.nngroup.com/articles/skeleton-screens/
  - https://www.nngroup.com/articles/ten-usability-heuristics/
- W3C:
  - WCAG 2.2 Understanding sayfaları: 1.4.3, 1.4.10, 1.4.11, 1.4.12, 2.2.1, 2.3.3, 2.4.11, 2.4.13, 2.5.8
  - APG desenleri: Combobox, Breadcrumb, Dialog
  - CSS Text 3, Media Queries 5, CSS Color Adjust 1, CSS Env 1
- web.dev: https://web.dev/articles/inp, https://web.dev/articles/lcp, https://web.dev/articles/cls, https://web.dev/articles/font-best-practices
