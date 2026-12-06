# Corner Panel Kiti — Entegrasyon Kılavuzu (sürüm 1.3.0)

Bu belge, kiti 9 sisteme sırayla ve geri alınabilir biçimde taşımanın adımlarını verir. Kural kaynağı
[STANDART.md](STANDART.md), puanlama [YARGIC.md](YARGIC.md), sistem envanteri
[arastirma/04-entegre-sistemler.md](arastirma/04-entegre-sistemler.md).

Altın kural: **kit önce yüklenir, uygulamanın kendi CSS'i sonra.** Kit `@layer kit, marka, alias, uygulama`
katmanlarındadır. Katmansız uygulama CSS'i her zaman kazanır. Bu yüzden kit sayfaya eklendiği gün hiçbir şey
bozulmaz; görünüm, uygulamanın eski token blokları silindikçe adım adım kite geçer. Geri almak için o adımın
commit'ini geri çevirmek yeterlidir.

---

## 1. Kopyalama yöntemi

### 1.1 Dosyalar

Kiti her depoya **kopyalayın** (`/kit/` altına). CDN, npm ya da paylaşılan uzak dosya kullanmayın. Nedeni:
CSP `default-src 'self'` ve "dış kaynak yok" kısıtı (STANDART §0).

| Dosya | Web paneli | Not |
|---|---|---|
| `tokens.css` | zorunlu | Nötr token'lar, açık/koyu/Sistem |
| `fonts.css` + `fonts/` | zorunlu (kendi fontu olmayan sistem) | Inter 400/500/600 (başlık da Inter 600, Tur 3 #26), latin + latin-ext, ölçü eşlenmiş yedek yüz (§1.4) |
| `marka/marka-<site>.css` | zorunlu | Yalnız vurgu ailesi (`--ck-brand*`, `--ck-btn*`, `--ck-link`, `--ck-link-cizgi`, `--ck-onay-renk`; çakışma gerekçeliyse durum token'ı; kendi yazı yüzü olan sistemde `--ck-font*`, ör. SMC Manrope). `--ck-focus` ezilmez (Tur 1 #36) |
| `alias/alias-<site>.css` | geçişte | Eski CSS değişken adlarını kit token'larına bağlar |
| `bilesenler.css` | önerilir | `.ck-*` bileşenleri; eski bileşenler kalabilir |
| `js/tema-boot.js` | zorunlu | `<head>`, eşzamanlı, CSS'ten önce |
| `js/bilesenler.js` / `.mjs` | önerilir | Klasik betik ya da ES modül; `confirm()` yerine `ck.onayla` |
| `alias/uyum-<site>.js` | geçişte | Eski tema API'sini (`__scTema` gibi) kite bağlar |
| `kontrol/*.mjs` | depoda kalır | Yayına gitmez; CI ya da elle çalıştırılır |
| `json/kit-tokens.<site>.json` | mobil / e-posta | `node kontrol/token-json.mjs marka/marka-<site>.css --cikti …` ile üretilir |

`ornek/`, `arastirma/`, `*.md` yayına gitmez.

### 1.2 Yükleme sırası (her web paneli)

```html
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#f6f7f9" media="(prefers-color-scheme: light)">  <!-- --ck-ust-bg açık -->
  <meta name="theme-color" content="#1a1d22" media="(prefers-color-scheme: dark)">   <!-- --ck-ust-bg koyu -->
  <script src="/kit/js/tema-boot.js?v=1.3.0" data-anahtar="…" data-menu-anahtar="…"></script>
  <link rel="preload" href="/kit/fonts/inter-400-latin.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="/kit/fonts.css?v=1.3.0">
  <link rel="stylesheet" href="/kit/tokens.css?v=1.3.0">
  <link rel="stylesheet" href="/kit/marka/marka-<site>.css?v=1.3.0">
  <link rel="stylesheet" href="/kit/alias/alias-<site>.css?v=1.3.0">
  <link rel="stylesheet" href="/kit/bilesenler.css?v=1.3.0">
  <link rel="stylesheet" href="/app/app.css?v=…">          <!-- uygulama en sonda -->
  <script src="/kit/js/bilesenler.js?v=1.3.0" defer></script>
  <script src="/app/app.js?v=…" defer></script>
</head>
```

- theme-color = üst bar zemini `--ck-ust-bg` (= `--ck-surface-2`; açık #f6f7f9, koyu #1a1d22), sayfa zemini `--ck-bg`
  değil (Tur 2 #24): mobil tarayıcı çubuğu `.ck-ust` ile tek parça görünür. Marka `--ck-surface-2`'yi ya da
  `--ck-ust-bg`'yi ezerse meta da o değere çekilir (§2 tablosundaki theme-color sütunu). `tema-boot.js` elle seçimde
  iki meta'yı hesaplanan `--ck-ust-bg` değerine eşitler; CSS yüklenmeden önce HTML'deki içerik kullanılır, o yüzden
  HTML'deki iki değer de `--ck-ust-bg` ile aynı yazılır.
- Preload yalnız ilk ekranda kesin kullanılan dosya için (gövde 400 latin); fazlası bant genişliği yarışına girer
  (web.dev, https://web.dev/articles/preload-critical-assets). `crossorigin` font preload'unda zorunludur.
- `tema-boot.js` **defer/async almaz**. Yoksa koyu temada beyaz flaş ve menü zıplaması (CLS) olur.
- `?v=` kit sürümüyle aynı tutulur. Çalışma anında sürüm `window.ck.surum` ile okunur.
- ES modül tercih eden sistem: `import ck, { onayla, toast } from '/kit/js/bilesenler.mjs'`.

### 1.3 tema-boot.js öznitelikleri

| Öznitelik | Varsayılan | Ne yapar |
|---|---|---|
| `data-anahtar` | `ck_tema` | localStorage anahtarı |
| `data-varsayilan` | `sistem` | Kayıt yokken seçim (`sistem` / `acik` / `koyu`) |
| `data-eski` | — | Virgüllü eski anahtarlar; yeni anahtar boşsa bir kez taşınır, sonra eskisi silinir |
| `data-dil="en"` | — | Kayda ve `data-theme`'e `light` / `dark` / `system` yazar |
| `data-menu-anahtar` | `ck_menu` | Dar menü anahtarı (`dar`) |

Okurken hepsi tanınır: `acik / açık / light`, `koyu / dark`, `sistem / system / auto`. CSS her iki yazımı da
eşler (`html[data-theme="koyu"], html[data-theme="dark"]`). API: `window.ckTema { al, kaydet, uygula, koyuMu, anahtar }`,
`window.ckMenu { darMi, kaydet, anahtar }` (`anahtar` = kullanılan localStorage adı; köprü betikleri adı buradan
okur, kopyalamaz). Olay: `document` üzerinde `ck-tema` (`{secim, koyu}`). Sekme eşitleme: başka sekme anahtarı
değiştirirse ya da `localStorage.clear()` çağırırsa (`storage` olayında `key === null`, HTML Standard
https://html.spec.whatwg.org/multipage/webstorage.html#the-storage-event) tema ve menü yeniden okunur.

Dar menü eşiği tema-boot.js'te değil, CSS'tedir: kit `bilesenler.css` dar rayı ≥ 860 px'te uygular; bir uygulama
kendi kabuğunda farklı eşik kullanıyorsa (Sales: 1280 px) o eşik uygulamanın kendi kuralında kalır.
`data-menu="dar"` yalnız tercihtir; eşiğin altında menü çekmeceye döner, tercih korunur.

### 1.4 Font

Kit fontu kendi taşır: `fonts.css` + `fonts/` (6 woff2: Inter 400/500/600, latin + latin-ext). Inter Tight 700
(2 dosya, 63 232 bayt) Tur 3 #26'da kaldırıldı: yalnız logo ve h1 için taşınıyordu; başlık artık Inter 600 + sıkı
harf aralığıdır (`--ck-tr-baslik`).

1. `fonts/` ve `fonts.css` birlikte kopyalanır (göreli `url("fonts/…")`). Latin dosyasının `unicode-range`'i
   U+0131'i (ı) içerir; Ğ ğ Ş ş İ latin-ext dosyasındadır (U+0100–024F). İkisi de gerekir, yoksa Türkçe harfler
   yedek fontla çizilir.
2. `"Inter Fallback"` tanımlı: yerel Arial, `size-adjust` + `ascent-override` +
   `descent-override` ile Inter ölçülerine uydurulur (https://web.dev/articles/css-size-adjust). Ağ isteği yoktur;
   `swap` anındaki satır kayması `sayfa-denetim.mjs` CLS ölçümüyle doğrulanır.
3. OpenType özellikleri (cv11, ss01, tnum) alt kümede durmalı: `node kontrol/font-ozellik.mjs` kanıtlar.
4. Sistem kendi fontunu kullanıyorsa (SMC Manrope) `fonts.css` bağlanmaz; `--ck-font` ve `--ck-font-baslik`
   marka dosyasında ezilir, Türkçe alt küme kontrolü o fontta yapılır.
5. CSP'de `font-src 'self'` olmalı; Google Fonts alanları kaldırılır. Sales app.css'in kendi `@font-face`
   blokları adım 7'de (§3) kit `fonts.css` ile değiştirilir; dosyalar aynı olduğu için görünüm değişmez.

### 1.5 Bileşen eşlemeleri (her sistemde aynı)

| Eski | Kit |
|---|---|
| `confirm('Silinsin mi?')` | `if (await ck.onayla({ baslik:'…', metin:'…', tamam:'Sil', tehlike:true })) …` |
| `alert(msg)` | `ck.toast({ metin, tur:'bilgi' })` (hata: `tur:'hata'`, kendiliğinden kapanmaz) |
| `catch (e) { göster(e.message) }` | `const h = ck.hataMetni(e); ck.toast({ metin: h.metin, tur:'hata' })` |
| Sunucu 422 alan hataları | `ck.alanHata(input, metin)` / `ck.formDogrula(form)` |
| Elle tema butonları | `<div class="ck-seg" role="radiogroup" data-ck-tema>` (bilesenler.md §13) |
| `z-index: 50` gibi sabit | `z-index: var(--ck-z-acilir)`; katman sırası yalnız `--ck-z-*` ile (yapışkan 10, bar 30, örtü 39, menü 40, açılır 50, toast 70, ipucu 80, atla 90). `calc(var(--ck-z-bar) + 1)` gibi aritmetik de `z-sabit` HATA'sıdır (Tur 3 #8); ara katman gerekiyorsa uygulama token'ı tanımlanır |

### 1.6 Lint kuralları ve izin listesi (Tur 3)

`--uygulama` kipinde şu kurallar HATA'dır: `ham-deger` (font-size, line-height, letter-spacing, padding/margin/gap,
radius, süre için ham px/ms/em; 0, ±1px ve `line-height: 1` serbest), `dis-adres` (kodda izin listesi dışı
`https://` adresi), `tema-secici` (Açık/Koyu/Sistem seçicisi yok), `tema-yok`; ayrıca her kipte `tr-ascii`
("Kayit", "Sifre" gibi ASCII'leştirilmiş arayüz sözcüğü), `html-enjeksiyon`, `renk-sabit` (öznitelik ve
`data:` URI içindeki renk dahil), `z-sabit` (calc dahil). `--uygulama` `--dil tr`'yi açar.

Dış adres izin listesi: `kontrol/izinli-kaynak.json` (`{"alanlar": []}`) ya da `--izinli <json>`. Sistem kendi
API'si dışındaki bir adrese (ör. ödeme sağlayıcısı) gerçekten gidiyorsa alan adı bu dosyaya gerekçeyle eklenir;
müşteri girdisinden gelen adres (ör. rakip site adresi) izin listesine değil, kendi API ucunuzdan geçen isteğe
taşınır.

### 1.7 Kiti bağlayınca bilerek değişenler (Tur 3 #33)

Kit tabanı (`tokens.css` + `bilesenler.css` `@layer kit`) bağlandığı gün, uygulama kuralları kazansa bile şu
dört temel davranış değişebilir; bunlar hata değil, kitin kararıdır:

| Değişen | Neden | Kabul ölçütü |
|---|---|---|
| Inter `font-feature-settings: "cv11", "ss01"` (tek katlı a, açık rakamlar) | Okunurluk; `font-ozellik.mjs` alt kümede doğrular | `font-ozellik.mjs` 0 eksik; ekran görüntüsünde "a" ve "1" glifleri değişmiş, satır yüksekliği aynı |
| `:where(a)` altı çizili (`--ck-link-cizgi`) | WCAG 1.4.1: bağlantı rengiyle tek başına ayrışmaz | Gövde metnindeki her bağlantı çizgili; menü/düğme bağlantıları kendi sınıfıyla çizgisiz |
| `html` zemini `--ck-bg` | Aşırı kaydırmada ve kısa sayfada beyaz/siyah boşluk kalmasın | 320 px'te aşırı kaydırmada zemin tema rengi |
| `scroll-padding-top` = üst bar yüksekliği | Çapa ve odakta yapışkan bar içeriği örtmesin (WCAG 2.4.11) | `#bolum` bağlantısında başlık bar altında kalmaz |

Kabul: §3 adım 2'deki ekran görüntüsü karşılaştırmasında yalnız bu dört satırın etkisi görünür; başka fark
varsa kit bir seçiciyle uygulamayı eziyor demektir ve düzeltilir.

---

## 2. Sistem sırası ve sistem başına plan

Sıra: riski düşükten yükseğe, öğrenilen her şey bir sonrakine taşınacak biçimde.

| # | Sistem | Konum | Marka | theme-color açık / koyu | Ön koşul |
|---|---|---|---|---|---|
| 1 | Sales Corner paneli | `sites/salescorner.co/app` | `marka-sales` | #f6f7f9 / #1a1d22 (bugün #f7f8fa / #14181f → §3 adım 4) | Panel 11 iş akışı bitmiş olmalı |
| 2 | CRM | `~/serit-crm/web` | `marka-sales` (karar §2.2) | #f6f7f9 / #1a1d22 | Toplantı yeniden tasarım Faz 6 ile birlikte |
| 3 | Social Media Corner | `sites/app.socialmediacorner.co` | `marka-smc` | #f6f7f9 / #1a1d22 | `alias-smc.css` yazılmalı |
| 4 | SDR paneli | `~/saascorner-sdr/site/panel` | `marka-sales` | #f6f7f9 / #1a1d22 | Ayrı depo: PR + squash |
| 5 | Brand Corner | `sites/brandcorner.co/panel.html` | `marka-brandcorner` | #f6f7f9 / #1a1d22 | Önce monolit parçalanmalı |
| 6 | SaaS Copilot | `~/saascorner-copilot/panel` | karar bekliyor | marka seçilince | İncelenmedi |
| 7 | Mobil: SDR Flutter → WishCEO → Hayat Kolay | — | JSON | yok (yerel çubuk rengi JSON `surface-2`) | Token üreteci |
| 8 | E-posta şablonları | form-worker | JSON `acik` | yok | En son, elle yayın |

theme-color sütunu kitin `--ck-ust-bg` değeridir; bugünkü üç marka dosyası (`sales`, `smc`, `brandcorner`)
`--ck-surface-2` ya da `--ck-ust-bg` ezmediği için hepsinde aynıdır. Yeni marka dosyası bu iki token'dan birini
ezerse sütun güncellenir ve sistemin HTML meta'ları o değere çekilir.

### 2.1 Sales Corner — ayrıntı §3

```html
<script src="/kit/js/tema-boot.js?v=1.3.0" data-anahtar="sc_tema" data-menu-anahtar="sc_menu"></script>
<script src="/kit/alias/uyum-sales.js?v=1.3.0"></script>
```

Anahtarlar aynı kaldığı için kullanıcıların seçimi korunur; `data-eski` gerekmez.

### 2.2 CRM

```html
<script src="/kit/js/tema-boot.js?v=1.3.0" data-anahtar="crm.tema" data-varsayilan="koyu" data-dil="en"></script>
```

- CRM bugün koyu açılıyor; `data-varsayilan="koyu"` bu davranışı korur. Değerler `light` / `dark` kaldığı için
  CRM JS'i değişmeden okur. Yeni anahtara geçilecekse: `data-anahtar="ck_tema" data-eski="crm.tema"`.
- **Yazıcı denetimi (anahtar değişirse zorunlu):** `data-eski` yalnız açılışta bir kez taşır ve eskisini siler.
  Uygulamada eski anahtara hâlâ yazan bir kod kalırsa her tıklamada eski anahtar yeniden doğar, yeni anahtar
  güncellenmez; sonraki açılışta seçim "geri döner". Geçişten önce
  `grep -rn "crm.tema" ~/serit-crm/web` ile her `localStorage.setItem` / `getItem` bulunur ve
  `ckTema.kaydet(v)` / `ckTema.al()` ile değiştirilir. Anahtar aynı kalıyorsa (`data-anahtar="crm.tema"`) bu adım
  gerekmez.
- Marka: `marka-sales.css` (amber #ffb71b). Amber metin bugün #8d5b00; kit #8a5a00 (tek değer).
- **Karar (Tur 2 #26): CRM ayrı `marka-crm.css` almaz; `marka-sales.css` kullanır.** CRM bugün Sora (başlık) +
  Manrope (gövde) ve yeşil tonlu nötrlerle çiziliyor. Kite geçişte bunlar bırakılır: yazı yüzü kit Inter
  (400/500/600), nötrler kit `tokens.css`. Gerekçe: CRM, Sales ile aynı ekip ve aynı amber markayla kullanılıyor;
  ikinci bir nötr ailesi ve iki ek yazı yüzü (Sora + Manrope, ≈ 4 woff2) "tek ad / tek görünüm" ilkesini (#9) bozar
  ve bakım yükünü (#14) artırır. Bu karar değişirse yalnız marka katmanında `--ck-font`, `--ck-font-baslik` ve
  nötr token'ları ezen `marka-crm.css` yazılır (`marka-smc.css` font örneği); iki koyu blok kuralı ve
  `kontrast.mjs marka/marka-crm.css` 0 ihlal kapısı geçerlidir.
- Google Fonts → kendi sunucusu (§1.4). CSP'ye `font-src 'self'` eklenir.
- 1 `confirm()` → `ck.onayla`.
- `alias-crm.css` henüz yok: CRM değişkenleri `alias-sales.css` örneğiyle bağlanır.

### 2.3 Social Media Corner

```html
<script src="/kit/js/tema-boot.js?v=1.3.0" data-anahtar="ck_tema" data-eski="smc-tema" data-dil="en"></script>
```

- **Yazıcılar (06.12.2026 taraması, `grep -rln smc-tema sites/app.socialmediacorner.co`, 7 dosya):**

  | Dosya | Ne yapıyor | Geçişte |
  |---|---|---|
  | `assets/theme.js:1` | açılışta okur, `data-theme` yazar | inceltilir (aşağıdaki ikinci tablo); tema kısmı `tema-boot.js`'e geçer |
  | `assets/smc-app.js:547` | `setItem('smc-tema', t)` | `ckTema.kaydet(t)` |
  | `assets/smc-yayin.js:34` | `setItem('smc-tema', t)` | `ckTema.kaydet(t)` |
  | `assets/studyo-kabuk.js:159` | düğmeyle `data-theme` + kayıt | `ckTema.kaydet(ckTema.koyuMu() ? 'acik' : 'koyu')` |
  | `assets/smc-hesap.js:285` | düğmeyle `data-theme` + kayıt | aynı |
  | `assets/smc-hesap.js:591` | izinli anahtar listesi (`IZINLI_TAM`) | listeye `ckTema.anahtar` eklenir |
  | `kvkk.html:226`, `en/privacy.html:226` | çerez/depolama tablosunda anahtar adı (metin) | ad `ck_tema` olarak güncellenir; bu iki sayfa kiti yüklemez, kod değişikliği yok |

- **`assets/theme.js` içindeki işler ve nereye taşındığı (Tur 2 #22).** Dosya 46 HTML sayfasından yüklenir; bir
  satırı sessizce silinirse o işi yapan kod kalmaz. Her iş tek tek taşınır:

  | theme.js'teki iş | Nereye taşındı | Doğrulama |
  |---|---|---|
  | `html.js` sınıfı ekler | `theme.js`'te kalır (kit `js` sınıfı yazmaz; SMC CSS'i `.js` seçicisine bağlı olabilir) | `grep -rn "\.js " sites/app.socialmediacorner.co/assets/*.css` |
  | `smc-tema` okuyup `data-theme` yazar (yalnız `dark` / `light`) | `tema-boot.js` (`data-anahtar="ck_tema" data-eski="smc-tema" data-dil="en"`); Sistem seçeneği burada ilk kez gelir | Tema seçici üç değer; yenilemede seçim korunur |
  | `smc-ray` = `dar` ise `html.ray-dar` (masaüstü dar ray) | Kısa vadede `theme.js`'te kalır. Kalıcı: `tema-boot.js` `data-menu-anahtar="smc-ray"` + SMC CSS'inde `.ray-dar` seçicileri `[data-menu="dar"]`'a çevrilir (`assets/panel.css`, `studyo.css`, `panel.js`) | `grep -rn "ray-dar" sites/app.socialmediacorner.co/assets` sonucu 0 olunca `theme.js`'ten satır silinir |
  | `?tema=` / `#tema=` (koyu, acik, dark, light) ilk boyamadan önce uygular | Kit bu parametreyi okumaz → `theme.js`'te kalır ama `data-theme` yazmak yerine `ckTema.uygula(deger)` çağırır (kayıt etmeden; `ckTema.kaydet` yalnız kullanıcı seçiminde) | `?tema=koyu` ile açılış, sonra parametresiz yenileme: kayıtlı seçim döner |
  | `/assets/panel.js` betiğini bir kez ekler | `theme.js`'te kalır (ya da 46 sayfaya `<script src="/assets/panel.js?v=…" defer>` doğrudan yazılır) | Sayfada `panel.js` bir kez yüklenir (Network) |

  Sonuç: `theme.js` silinmez, inceltilir; sırası `tema-boot.js` → `theme.js` olur (ikisi de `<head>`'de, eşzamanlı).
  Inceltmeden önce ve sonra `grep -rn "smc-tema\|smc-ray\|ray-dar\|data-theme" sites/app.socialmediacorner.co --include=*.js --include=*.html`
  çalıştırılır; ikinci çıktıda `smc-tema` yalnız `data-eski` ve iki yasal metin sayfasında kalmalıdır.

  Bu yazıcılar düzeltilmeden `data-eski="smc-tema"` açılırsa yukarıdaki CRM maddesindeki "seçim geri döner"
  hatası olur. Dosyalara dokunmak istenmezse alternatif: `alias/uyum-smc.js` köprüsü (`uyum-sales.js` örneği) ve
  `data-anahtar="smc-tema"` ile eski anahtar korunur.
- `data-eski-yaz` (eski anahtara geriye dönük yazma) kitte bilerek YOK: iki kayıt yeri çakışma kaynağıdır; köprü
  ya da yazıcı düzeltmesi yeterli.
- `?tema=` sorgu parametresi bugün de çalışıyor: uygulama içinde okunup `ckTema.kaydet(deger)` çağrılır.
- CSP `style-src 'self'` zaten dar; kit buna uyar (satır içi stil yok).
- Klasik `defer` betikler: `bilesenler.js` (modül değil) kullanılır.
- Marka: `marka-smc.css` (#5b3df5 mor, birincil buton #18181b). Font Manrope kendi sunucusunda kalabilir:
  `--ck-font` ve `--ck-font-baslik` `marka-smc.css` içinde ezilir.
- 2 `confirm()` → `ck.onayla`.
- `w/sohbet.js` (müşteri sitelerine gömülen sohbet balonu) kapsam dışı: başka sitelerde çalışır, kit yüklenmez.
- `alias-smc.css` henüz yok.

### 2.4 SDR paneli

- Önce CSP'yi `Content-Security-Policy-Report-Only` ile darlatın: CDN'ler ve satır içi kod raporlansın, kırılmasın.
  Rapor temizlenince zorunlu CSP'ye geçin.
- **Çakışma:** SDR'de `--accent` #2c3531 = nötr koyu (marka değil), `--gold` #ffb71b = marka. Alias:
  `--accent: var(--ck-btn-bg)` (nötr birincil), `--gold: var(--ck-brand)`. `--accent`'i `--ck-brand`'e bağlamayın.
- Amber metin bugün #8a6200; kit #8a5a00.
- Tema `data-theme` ile `core.js` içinde: `tema-boot.js` eklenip `core.js`'teki tema bloğu çıkarılır.

### 2.5 Brand Corner

- `panel.html` monolit; önce CSS ve JS ayrı dosyalara bölünür. Sayfadaki yorum "script-src'li CSP eklemeyin"
  diyor: CSP ancak bölme bittikten ve satır içi betik kalmadıktan sonra eklenir.
- `data-anahtar="ck_tema" data-eski="bc-theme" data-dil="en"`.
- Inter/Poppins Google Fonts → kendi sunucusu.
- 3 `confirm()` → `ck.onayla`.
- Cloudflare Email Obfuscation canlı HTML'i değiştirir: e-posta adresi içeren her ekran canlıda denetlenir.

### 2.6 SaaS Copilot

İncelenmedi. Önce arastirma/04 biçiminde envanter (font, renk, tema anahtarı, CSP, `confirm` sayısı) çıkarılır.

### 2.7 Mobil uygulamalar (Flutter, React Native)

Kaynak: `json/kit-tokens.<site>.json` (`acik`, `koyu`, `olcu`). Renk her zaman JSON'dan gelir, elle kopyalanmaz.

**Flutter (SDR Flutter, WishCEO):**

| ColorScheme alanı | JSON anahtarı |
|---|---|
| `primary` / `onPrimary` | `brand` / `brand-ink` |
| `surface` / `onSurface` | `surface` / `fg` |
| `surfaceContainer` | `surface-2` |
| `error` / `onError` | `bad` / `danger-fg` |
| `outline` / `outlineVariant` | `line-strong` / `line` |

Kalanlar `ThemeExtension<KitRenkler>` içinde: `ok`, `warn`, `info`, `*-soft`, `*-on-soft`, `brand-text`, `mute`.
`darkTheme` `koyu` bloğundan üretilir; `ThemeMode.system` varsayılan, elle seçim kaydedilir.
Dokunma hedefi `olcu.hit-dokunmatik` (44, iOS) ve `olcu.hit-dokunmatik-android` (48, Android/Material) altına inmez;
`olcu.hit` (24) web'in fare/kalem alt sınırıdır, mobilde kullanılmaz (Tur 2 #23). SDR Flutter `kTap = 52` daha büyük, kalabilir.
WishCEO bugün yalnız açık tema ve vurgu #C0341D: ayrı marka dosyası (`marka-wishceo.css`) yazılıp JSON'u üretilir.

**React Native (Hayat Kolay, Expo):** `src/theme.ts` yerine üretilmiş `kitTokens.ts` (`acik`, `koyu`, `olcu`).
`useColorScheme()` + elle seçim (AsyncStorage) eklenir; uygulamada bugün elle tema yok. Vurgu #E5346B için
`marka-hayatkolay.css` yazılıp kontrast denetiminden geçirilir.

JSON → Dart / TS üreteci henüz yazılmadı (açık konu).

### 2.8 E-posta şablonları

E-posta istemcileri CSS değişkeni ve koyu medya sorgusunu güvenilir desteklemez: şablonlarda `acik` bloğunun
sabit hex değerleri satır içi stil olarak kullanılır (e-postada satır içi stil kısıtı geçerli değildir; kısıt web
panelleri içindir). form-worker CI'sızdır: elle yayın, en son.

---

## 3. Sales Corner geçiş listesi (ilk sistem)

Ön koşul: `sites/salescorner.co/app/` üzerindeki Panel 11 iş akışı birleşmiş olmalı. Her adım ayrı commit;
her adımdan sonra `lint`, `sayfa-denetim`, ekran görüntüsü.

1. **Kiti kopyala:** `kit/panel/` → `sites/salescorner.co/kit/` (yalnız §1.1 tablosundaki yayın dosyaları).
2. **Bağla, hiçbir şeyi silme:** `app/index.html`'de `app/tokens.css` ve `app.css`'ten önce kit `tokens.css`,
   `marka-sales.css`, `alias-sales.css`, `bilesenler.css`. Beklenen: görünüm değişmez (katmansız `app/tokens.css`
   ve `app.css` kazanır). Ekran görüntüsü farkı yalnız §1.7'deki dört temel davranış olmalı; başkası varsa kit bir
   seçiciyle uygulamayı eziyor demektir, düzeltilir.
3. **Tema betiği:** `boot.js` içinde 3 blok var: yükleme yedeği, tema (`sc_tema`), menü (`sc_menu`). Tema ve menü
   blokları silinir, yükleme yedeği kalır. `<head>` sırası:
   `tema-boot.js` (`data-anahtar="sc_tema" data-menu-anahtar="sc_menu"`) → `uyum-sales.js` → `boot.js`.
   `uyum-sales.js` `window.__scTema` (`logoMedia` dahil), `window.__scMenu` ve `sc-tema` / `sc-menu` olaylarını
   sağlar; `app.js` değişmez. Kontrol: tema seçici, başka sekmede değişim, Sistem + OS değişimi, koyu logo,
   dar menü (Sales'in kendi eşiği ≥ 1280 px, app.css'te kalır; kit varsayılanı 860 px, §1.3).
   **Sistem + OS koyu kabul testi:** seçici "Sistem"deyken işletim sistemi koyuya alınır (ya da DevTools
   Rendering → `prefers-color-scheme: dark`): `<html>`'de `data-sistem="koyu"` belirir (tema-boot yazar), sayfa
   yenilenmeden koyuya döner; yenilemede ilk kare koyudur (sayfa-denetim tema 3 adım). `app/tokens.css` koyu bloğu
   `:root[data-sistem=koyu]:not([data-theme=acik])` seçicisine bağlı olduğundan bu öznitelik olmadan Sistem koyu
   çalışmaz.
4. **Önce alias farkını ölç (kapı):** bloklar silinmeden
   `node kit/panel/kontrol/alias-fark.mjs --cikti <karalama>/alias-fark.md` çalıştırılır. Varsayılan kaynaklar
   `--tokens sites/salescorner.co/app/tokens.css --kurallar sites/salescorner.co/app/app.css` (Tur 3 #29: token'lar
   P12'de app.css'ten `app/tokens.css`'e taşındı; araç eski app.css'i okursa 0 token bulur ve bunu artık "boş
   ayrıştırma" kapı hatası sayar). Çıkış kodu 0 olmalı (işaretsiz fark 0, eksik alias 0, boş ayrıştırma yok).
   06.12.2026 ölçümü: "104 açık, 52 elle koyu, 52 sistem koyu; 1312 blok, 107 var() adı; 53 aynı · 51 işaretli
   FARK · 0 işaretsiz · 0 eksik → 0 kapı hatası" (alias 1.3.0 öncesi aynı ölçüm 24 kapı hatası veriyordu).
   Bloklar başka bir commit'te silinmişse eski sürüm git'ten çıkarılır:
   `git show <ref>:sites/salescorner.co/app/tokens.css > <karalama>/eski-tokens.css` ve `--tokens <karalama>/eski-tokens.css`.
   Aynı commit'te `index.html`'deki theme-color meta'ları (bugün #f7f8fa / #14181f) kit `--ck-ust-bg` değerlerine
   çekilir: açık #f6f7f9, koyu #1a1d22 (§1.2). Aksi hâlde tarayıcı çubuğu üst bardan ayrışır.
   **Token bloklarını sil (görsel geçiş burada olur; alias-sales.css başlığındaki "3)" bu adımdır).** Satır
   numarasıyla değil seçiciyle bulunur (`app/tokens.css`, 06.12.2026):

   | Seçici | Ne yapılır |
   |---|---|
   | `@font-face` (8 blok, Inter + Inter Tight) | silinir; kit `fonts.css` bağlanır (adım 7) |
   | `:root{…}` (ölçü, tip, süre, z, ağırlık) | silinir; karşılıkları `alias-sales.css` |
   | `:root,.odm{…}` (açık renkler) | **ikiye ayrılır:** `:root` seçicisi çıkar; aynı değerler `.odm{…}` bloğu olarak kalır (iyzico kutusu her temada açık yüzey) |
   | `.odm{color-scheme:light;…}` | kalır |
   | `:root[data-theme=acik]{color-scheme:light}` | silinir (kit `tokens.css` aynı işi yapar) |
   | `:root[data-theme=koyu],:root[data-sistem=koyu]:not([data-theme=acik]){…}` | silinir; koyu değerler kit + alias koyu bloklarından gelir |

   Kurallar (`app.css`) kalır, yalnız değişken tanımları gider. `app.css`'te medya sorgusu içindeki `:root` ezmeleri
   (ör. `--px`) kalır.
5. **FARK'ları gözden geçir ve görsel kabul (Tur 3 #34):** liste elle tutulmaz (dosyalar değiştikçe kayar). Güncel
   eski ↔ kit tablosu adım 4'te üretilen `alias-fark.md`'dir; her satırın gerekçesi `alias-sales.css`'teki
   `/* FARK: … */` yorumundadır. 06.12.2026'da görünür etkisi en büyük FARK'lar:

   | Değişken | Eski → kit (açık; koyu ayrıysa /) | Görünür etki |
   |---|---|---|
   | `--bar` | 52 → 48 px | Üst bar 4 px kısalır |
   | `--side` | 232 → 256 px | Menü 24 px genişler, içerik daralır |
   | `--r` | 10 → 8 px | Köşeler sertleşir |
   | `--h-row` | 44 → 40 px | Masaüstü tablo satırı kısalır (kaba işaretçide kit 48/44 uygular) |
   | `--line` | #d8dde5 → #e5e5e3 / #2e3644 → #2c2c2a | Ayraçlar soluklaşır, soğuk mavi ton gider |
   | `--bg`, `--fg`, `--surface` | soğuk lacivert nötrler → kit sıcak gri nötrler | Bütün yüzeylerin tonu değişir |
   | `--acc-text` | #9a5f00 → #8a5a00 | Amber metin koyulaşır |
   | `--acc-mark` | #be7b00 → #a86f00 | Sekme çizgisi ve ölçer koyulaşır |
   | `--warn` | koyu #ff8a5c → #ff8a4c | Koyu uyarı rengi az değişir |
   | `--z-toast`, `--z-skip` | 60 → 70, 70 → 90 | Görünmez; "İçeriğe atla" (90) toast'un (70) üstünde kalır |

   Her FARK için iki yoldan biri kayda geçer: (a) **kabul** — 1280 ve 390 px × açık/koyu ekran görüntüsü öncesi/
   sonrası `<karalama>/fark-kabul/` altına konur ve DEGISIKLIK kaydında "kabul + görüntü" yazılır; (b) **ret** —
   değer `@layer marka` içinde (ya da alias satırında sabit değerle) eski değere ezilir, FARK yorumu silinir,
   alias-fark yeniden 0 kapı verir. Kit `tokens.css` değiştirilmez. İkisi de yapılmamış FARK, YARGIC'ta #9
   "tutarlılık" için kanıt yok sayılır.
6. **CSP'yi iki yerde birlikte darlat:** `_headers` 13. satır ve `_worker.js` içindeki `APP_CSP` sabiti (14908,
   14912'de uygulanır). `style-src`'den `'unsafe-inline'` ve `https://fonts.googleapis.com`, `font-src`'den
   `https://fonts.gstatic.com` çıkar. Önce `lint.mjs --uygulama` satır içi stil bulmamalı (`satir-ici-stil`,
   `stil-yazimi` kuralları); `app.js` `el.style.x = …` yazıyorsa CSSOM ataması CSP'den etkilenmez, ama
   `style="…"` içeren HTML dizgisi etkilenir.
7. **Fontlar (Tur 2 #28):**
   1. `app/tokens.css`'teki 8 `@font-face` bloğu silinir, `/kit/fonts.css` bağlanır. Inter'in 6 dosyası bayt bayt
      aynıdır (Tur 2'de `cmp` ile 8/8 aynıydı; kit 1.3.0 Inter Tight'ın 2 dosyasını taşımaz). Inter Tight 700 ile
      çizilen başlıklar (`--ff-h`) Inter 600 + `--ck-tr-baslik` olur: alias'ta `--ff-h`, `--fw-700`, `--tr-baslik`
      FARK olarak işaretlidir; adım 5'teki gibi ekran görüntüsüyle kabul ya da `@layer marka` ile ret kaydı ister. Kazanç: `"Inter Fallback"` tanımlı hâle gelir (§1.4 madde 2) ve 63 232 bayt
      daha az font.
   2. `app/index.html` 15–17. satırlardaki üç preload yolu `/app/fonts/…` → `/kit/fonts/…` olur; `as="font"`,
      `type="font/woff2"` ve **`crossorigin` kalır** (font preload'u CORS kipindedir; öznitelik düşerse preload
      boşa gider ve dosya iki kez iner).
   3. `grep -rnE "app/fonts|fonts/inter" sites/salescorner.co --include=*.html --include=*.css --include=*.js`
      çıktısı yalnız `/kit/fonts/` yollarını göstermeli (06.12.2026'da eşleşen dosyalar: `app/index.html`, `app/tokens.css`).
   4. Çıktı temizse `app/fonts/` klasörü Çöp'e taşınır: `trash sites/salescorner.co/app/fonts` (rm değil).
   5. CSP: `font-src` iki yerde de `'self'` içermeli; `_headers` 13. satır ve `_worker.js` `APP_CSP` (14908)
      bugün `font-src 'self' data: https://fonts.gstatic.com`. Kit fontları aynı kökten geldiği için ek izin
      gerekmez; `https://fonts.gstatic.com` adım 6'da çıkar. `data:` kit için gerekmez; başka bir kullanıcısı
      yoksa (`grep -rn "url(data:" sites/salescorner.co/app`) o da çıkarılır.
   6. `sayfa-denetim.mjs` CLS değeri ve `platform` satırı (ğıİş Inter ile mi çizildi) önceki ölçümle kıyaslanır;
      tarayıcı konsolunda CSP font ihlali 0 olmalı.
8. **Lint borcunu kapat:** `lint.mjs --uygulama` 0 hata vermeli. 06.12.2026 11:00 anlık görüntüsü (Panel 12 iş akışı
   sürerken, lint 1.3 kurallarıyla): **552 hata, 1 uyarı, 3 izin** — `ham-deger` 499 (app.css'te ham px/ms; çözüm
   `--ck-s*`, `--ck-fs-*`, `--ck-lh-*`, `--ck-r*`, `--ck-t-*`), `html-enjeksiyon` 36 (çözüm `ck.el` + `textContent`),
   `z-sabit` 12 (çözüm `--ck-z-*`, §1.5), `dis-adres` 4 (ör. `m/takip.js:91`; çözüm kendi API ucu ya da
   `--izinli`), `tema-secici` 1 (seçici HTML'de `data-ck-tema` + üç `data-deger` ya da JS'te `ckTema.kaydet`);
   uyarı `main-yok` (index.html'de `<main>` yer imi). Tur 2'nin 22 hatası lint 1.2 kurallarıyla ölçülmüştü; artış
   kod bozulmasından değil yeni kurallardan (`ham-deger`, `dis-adres`, `tema-secici`) gelir.
   `--gecis` bu kuralları uyarıya indirir; geçiş sırasında ara ölçüm için kullanılır, 10 puan kanıtı değildir.
9. **Ölç ve puanla:** `kontrast.mjs`, `lint.mjs --uygulama <app klasörü>`,
   `sayfa-denetim.mjs --kati --genislik 320,390,860,1280,1920 --tema acik,koyu --cikti <klasör> --ekran`, sonra
   YARGIC.md §2 kanıt paketi ve §4 yargıç istemleri.

Geri alma: adım 4, 6 ve 7 dışındakiler görünümü değiştirmez (adım 2'de yalnız §1.7'deki dört temel davranış). Adım 4'ün commit'i geri çevrilince eski görünüm döner.

---

## 4. Sürümleme

- Anlamsal sürüm: `ana.ara.yama`. Sürüm şu yerlerde aynıdır: `tokens.css` başlığı ("sürüm X.Y.Z"), `bilesenler.js`
  `surum`, JSON `surum`, CHANGELOG; ayrıca her kit dosyasının başlık yorumu ve bu belgedeki `?v=` örnekleri.
- **Yama:** renk ince ayarı (kontrast denetiminden geçmiş), hata düzeltme.
- **Ara:** yeni token ya da bileşen; mevcut adlar değişmez.
- **Ana:** token / sınıf adı silme ya da yeniden adlandırma; her sistemde alias güncellemesi gerekir.
- Bir sistemdeki kopya kitin hangi sürümü olduğunu `?v=` ve `ck.surum` gösterir. Kit değişikliği önce
  `kit/panel/`'de yapılır, denetimlerden geçer, sonra sistemlere kopyalanır; sistemde kit dosyası elle düzeltilmez.

## 5. Her entegrasyondan sonra kapı

| Denetim | Komut | Eşik |
|---|---|---|
| Kontrast | `node kontrol/kontrast.mjs` | 0 AA ihlali |
| Kod | `node kontrol/lint.mjs --uygulama <klasör>` | 0 hata (`--gecis` çıktısı ara ölçümdür, 10 puan kanıtı sayılmaz) |
| Lint kuralları | `node kontrol/lint-test.mjs` | tüm örnekler beklenen sonucu verir |
| Kontrast isteği | `node kontrol/test/kontrast-tercih.mjs` | 0 hata |
| Alias | `node kontrol/alias-fark.mjs [--tokens …] [--kurallar …]` (yalnız alias dosyası olan sistem) | çıkış 0 (boş ayrıştırma da kapı hatasıdır) |
| Font | `node kontrol/font-ozellik.mjs` (kit fontu kullanan sistem) | Inter latin dosyalarında cv11/ss01/tnum eksik 0 |
| Sözdizimi | `node --check` her `.js` / `.mjs` | geçer |
| Sayfa | `node kontrol/sayfa-denetim.mjs --kati --uygulama --metin-araligi --yakinlastirma 200 --chrome … --sayfa …` | 0 hata (taşma, hedef, odak, klavye, kontrast, konsol, CLS, kabuk, td, birincil sayısı, dar ekran, CSP); `--kati` ya da `--uygulama` olmadan alınan sonuç 10 için kanıt değildir |
| Dokunmatik ölçü | sayfa-denetim `td` + `hedef` (kaba işaretçi) | satır ≥ 48 px, sık kipte ≥ 44 px; hedef ≥ 44×44. Mobil uygulamada JSON `olcu.hit-dokunmatik` = 44 ve `olcu.hit-dokunmatik-android` = 48 |
| Ad / durum | sayfa-denetim `--ad-tablosu`, `--ag-kes`, `--sahte-yanit 422,500` (500 koşusu geri bildirim ≤ 100 ms'yi de ölçer) | 0 hata |
| Puan | YARGIC.md | en düşük ölçüt ≥ 9 |
