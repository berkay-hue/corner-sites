# 04 — Kitin entegre edileceği sistemler (teknik envanter)

Tarih: 2026-12-06 · Kapsam: `serit-sales` deposu (seyrek checkout, diğer siteler `git show main:…` ile okundu) ve ev dizinindeki panel/uygulama arayüzü olan tüm sistemler.
Yöntem: Yalnız okuma. Hiçbir `config.js`, `.env`, secret ya da `~/n8n-export` okunmadı. Önizleme sunucusuna dokunulmadı.

> Bu belgedeki sayılar ya dosyadan ölçüldü (satır/bayt, `grep -c`) ya da kaynak gösterilen bir standarda dayanıyor. Tahmin yok.

---

## 0. Kısa sonuç

- **9 arayüz** bulundu: 6 web paneli (Sales, SMC Stüdyo, CRM, app.saascorner.co, Brand Corner, SaaS Copilot), 3 mobil (WishCEO Flutter, SDR Flutter, Hayat Kolay Expo/RN). Bir de e-posta şablonları (form-worker) var.
- Her sistemde **tema anahtarı, değerleri ve token adları farklı.** Kit, tek sözleşme (`data-theme` + tek localStorage anahtarı) ve **eski adlara takma ad (alias) katmanı** ile gelmeli. Yoksa entegrasyon her sistemde yeniden yazım olur.
- **En sıkı CSP SMC Stüdyo'da** (`style-src 'self'`, `unsafe-inline` yok). Kit buna uyarsa her yere uyar. Kural: satır içi `style=` yok, satır içi `<script>` yok, dış font yok.
- **Aynı vurgu rengi #ffb71b** üç sistemde var: Sales paneli, CRM (app.cornergroup.co), app.saascorner.co (`--gold`). Bu üçü "amber ailesi" olarak ilk dalgaya en uygun olanlar.
- "Hayat Kolay" telefon uygulaması **Flutter değil**, Expo/React Native. Flutter olanlar: WishCEO ve SDR `flutter_app`.

---

## 1. Sistem envanteri (karşılaştırma tablosu)

| # | Sistem | Yol | Teknoloji | Font | Vurgu | Tema anahtarı / değerleri | CSP sertliği |
|---|---|---|---|---|---|---|---|
| 1 | Sales Corner paneli (referans) | `sites/salescorner.co/app/` | Vanilla, ES modül | Inter + Inter Tight (self-host) | `#ffb71b` | `sc_tema` = `acik/koyu/sistem` | Orta (`style-src 'unsafe-inline'` + Google Fonts izni duruyor) |
| 2 | Social Media Corner Stüdyo | `sites/app.socialmediacorner.co/` | Vanilla, klasik `defer` script | Manrope değişken (self-host) | `#5b3df5` mor | `smc-tema` = `dark/light` (+ `?tema=`) | **En sıkı** (`style-src 'self'`) |
| 3 | CRM — app.cornergroup.co | `~/serit-crm/web` (repo saascorner-crm) | Vanilla, tek dev `panel.js` | Sora, Manrope, JetBrains Mono (Google Fonts) | `#ffb71b` | `crm.tema` = `light/dark` | Orta (meta CSP, `script-src 'self'`, stil `unsafe-inline`) |
| 4 | app.saascorner.co (SDR paneli) | `~/saascorner-sdr/site/panel/` | Vanilla, çok dosyalı | sistem/yerel | `--accent #2c3531`, `--gold #ffb71b` | `data-theme` = `light/dark` (core.js) | Zayıf (zorunlu yalnız `frame-ancestors`) |
| 5 | Brand Corner paneli | `sites/brandcorner.co/panel.html` (main) | Tek dosya, satır içi CSS+JS | Inter, Poppins (Google Fonts) | `#4f46e5` çivit | `bc-theme` = `system/light/dark` | **En zayıf** (yalnız `frame-ancestors 'self'`) |
| 6 | SaaS Copilot | `~/saascorner-copilot/panel/index.html` | Tek dosya | — | — | — | incelenmedi (ayrıntı yok) |
| 7 | WishCEO | `apps/wishceo.com` (main) | Flutter, Material 3 | Roboto (pakette) | kırmızı `#C0341D`, ink `#15130F` | yok (yalnız açık tema) | — |
| 8 | SDR Flutter | `~/saascorner-sdr/flutter_app` | Flutter | — | `Brand.gold #FFB71B` | `darkTheme` var | — |
| 9 | Hayat Kolay | `~/serit-app/mobile` | Expo SDK 58 / RN 0.88 / expo-router | Bricolage Grotesque + Figtree (pakette) | `#E5346B` pembe | yok (yalnız sistem) | — |
| — | E-posta şablonları | `form-worker` `index.js`, `smtp.js` | satır içi tablo HTML | — | — | — | e-posta istemcisi CSS değişkeni desteklemez |

---

## 2. Sistem sistem ayrıntı

### 2.1 Sales Corner paneli — referans sistem

- **Yol:** `/Users/berkayyalcin/serit-sales/sites/salescorner.co/app/` (başka bir iş akışı düzenliyor; yalnız okundu).
- **Dosyalar:** `index.html` (26 satır), `boot.js` (42), `app.css` (1421 satır, ~104 KB), `app.js` (3938 satır, ~306 KB, `import` ile `/_a/vendor/supabase-js-2.49.4.js`). Sürüm parametreleri yalnız `index.html`'de: `app.css?v=41`, `boot.js?v=6`, `app.js?v=53`.
- **Teknoloji:** Çerçevesiz vanilla JS, `type="module"`.
- **CSS mimarisi:** `:root` içinde boyut/tip token'ları: `--r-s/--r/--r-l`, `--bar` 52, `--side` 232, `--h-ctl` 40, `--h-row` 44; tip ölçeği `--fs-page` 24/32, h2 20/28, h3 16/24, gövde 14/20, meta 13/18, mikro 12/16; `--ff/--ff-h`, `--ease`, `--t-1..3`, z-index katmanları.
  - Açık: `--surface #fff`, `--surface-2 #f7f8fa`, `--fg #0f172a`, `--mute #586474`, `--line #e4e7ec`, `--acc #ffb71b`, `--acc-hover #f5a800`, `--acc-ink #1f1600`, `--acc-text #8a5700`, `--acc-mark #b07400`, `--acc-soft #fff4d6`, `--focus #8a5700`, ok/warn/bad setleri.
  - Koyu: `surface #0f1217`, `--acc-text #ffb71b`. **Koyu blok iki kez birebir yazılı** (`:root[data-theme=koyu]` ve `@media(prefers-color-scheme:dark) :root:not([data-theme=acik])`). iyzico kutusu `.odm` iki temada da açık kalıyor.
- **Tema:** `boot.js` `<head>`'de boya öncesi çalışır: `localStorage 'sc_tema'` = `acik|koyu|sistem`; yalnız `acik/koyu` için `html[data-theme]` yazar; `theme-color` meta'sını ve koyu logo `<source media>`'sını eşitler; `sc-tema` CustomEvent atar; `storage` olayıyla sekmeler arası eşitler; `window.__scTema {al,kaydet,uygula,koyuMu,logoMedia}` sunar. Menü: `sc_menu=dar` → `html[data-menu=dar]`, `window.__scMenu`. 12 sn yükleme hatası yedeği (`window.__appBootFail`).
- **Font:** `app/fonts/` Inter 400/500/600 + Inter Tight 700, latin + latin-ext woff2, `unicode-range` ayrık; 400 latin preload. Türkçe ğ/ı/İ/ş latin-ext dilimindedir.
- **CSP** (`_headers`, `/app/*`):
  `default-src 'self'; script-src 'self' https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; … object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'`
  `_worker.js` satır 14908'de aynı `APP_CSP` sabiti app.salescorner.co için tekrar ediliyor (kök `/app/` içeriğini sunar). `_routes.json` yalnız `"/","/robots.txt","/api/*","/webhook/*"`.
- **Sunum:** Cloudflare Pages statik + Pages `_worker.js`.
- **Uyum ölçümü:** `app.js` içinde 1 adet `style=` dizgesi, 1 adet `.style.` kullanımı, 0 `confirm/alert/prompt`.
- **Kit tüketimi:** Kaynak sistem. Kit token'ları buradan çıkarılmalı, sonra panel kitin kopyalanmış CSS katmanını ve ES modül tema denetleyicisini kullanmalı (`boot.js`'in genelleştirilmiş hali).
- **Riskler:**
  - CSP'de `style-src 'unsafe-inline'` ve Google Fonts izinleri gereksiz kalmış: fontlar zaten self-host. Kit geçişinden sonra `style-src 'self'`, `font-src 'self'` daraltılabilir. **Bu daraltma iki yerde yapılmalı** (`_headers` ve `_worker.js` `APP_CSP`), yoksa app.salescorner.co eski politikada kalır.
  - `app.css` bir `DESIGN.md`'ye atıf yapıyor ama dosya yok. Kit kendi belgesini getirmeli.
  - Koyu blok iki kez yazılı: biri değişince öteki unutulabilir. Kit tek kaynaktan üretmeli (aşağıda §4.1).
  - Hydrate edilen sayfalarda yalnız öznitelik değiştir, yapı değil (proje notu).

### 2.2 Social Media Corner Stüdyo

- **Yol:** `/Users/berkayyalcin/serit-sales/sites/app.socialmediacorner.co/`. Sayfalar: `index` (LinkedIn), `video`, `gorsel`, `blog`, `blog-otomatik` (CMS), `chatbot`, `yayin-kuyrugu`, `seo-analizi`, `fiyatlar`, `hesap/*` (`admin.html` = yönetim, `ayarlar`, `baglantilar`, `giris`, `kayit` …) ve `en/` kopyaları.
- **Teknoloji:** Vanilla HTML/CSS, klasik `defer` scriptler (modül değil).
- **CSS mimarisi (katmanlı, en olgun):** `assets/tokens.css` (13,9 KB) → `studyo.css` (115 KB) → `bilesenler.css` ("yalnız tokens.css değişkenleri" kuralı) → `panel.css` → sayfa CSS'leri (`smc-admin.css`, `cms.css`, `chatbot.css` …).
  Token adları önek siz ve Türkçe karışık: `--bg #f4f4f6`, `--surface`, `--sunken`, `--ink #111114`, `--ink2`, `--ink3`, `--line`, `--edge`, `--accent #5b3df5`, `--accent-strong #4527d6`, `--on-accent #fff`, `--ok/--warn/--danger`, `--ters-*`, `--focus`, `--eylem #18181b` (birincil düğme vurgu değil mürekkep rengi), `--sahne-*`. Tip ölçeği `clamp()` + rem (taban 16px). `forced-colors` desteği var.
- **Font:** Manrope değişken (200–800, latin + latin-ext) self-host, metrik eşli "Manrope Yedek" Arial yedeği; gövde sistem yığını, sayılar `ui-monospace`.
- **Tema:** `theme.js` → `localStorage 'smc-tema'` = `dark|light`, `?tema=koyu|acik` URL parametresi, `smc-ray=dar` sınıfı; `panel.js`'i enjekte eder. CSS: `prefers-color-scheme` + `:root:not([data-theme="light"])` ve `:root[data-theme="dark"]`. **Açık "Sistem" seçeneği yok** (yalnız anahtar yoksa sistem).
- **CSP** (`_headers`, `/*`):
  `default-src 'self'; script-src 'self' https://static.cloudflareinsights.com https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self'; img-src 'self' data: blob: https://images.pexels.com; media-src 'self' blob: https:; font-src 'self'; connect-src 'self' https://corner-forms.berkay-999.workers.dev https://api.socialmediacorner.co https://cloudflareinsights.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self' https://api.socialmediacorner.co; object-src 'none'`
- **Sunum:** Cloudflare Pages statik; API `api.socialmediacorner.co` (form-worker).
- **Uyum ölçümü:** `confirm/alert/prompt`: `chatbot.js` 1, `studyo-kabuk.js` 1.
- **Kit tüketimi:** Kopyalanmış CSS katmanı + **takma ad köprüsü**: `tokens.css`'in sonuna kit token'larını eski adlara bağlayan bir dosya (`--accent: var(--k-acc)` gibi) ya da tersi. Scriptler modül olmadığı için tema denetleyicisinin **klasik script (IIFE) sürümü** de gerekir.
- **Riskler:**
  - `style-src 'self'`: JS içinden `el.style.x = …` CSSOM ataması CSP'ye takılmaz, ama `setAttribute('style', …)` ve HTML dizgesindeki `style="…"` takılır. Kit bileşenleri yalnız sınıf/`data-*` ile durum değiştirmeli.
  - `w/sohbet.js` müşteri sitelerinde çalışan gömülü widget (`attachShadow`). Kit CSS'i ona **sızmamalı**; widget kendi gölge-DOM stilini korumalı.
  - Mor vurgu + `--eylem` (birincil düğme = mürekkep) deseni Sales'ten farklı. Kitte "birincil düğme = vurgu dolgu" varsayılmamalı, marka başına `--k-btn-primary` gibi ayrı token olmalı.
  - `en/` kopyaları: her değişiklik iki dil dosyasına.

### 2.3 form-worker (corner-forms / api.socialmediacorner.co)

- **Yol:** `form-worker/` (main). Yalnız API; HTML paneli yok. Yönetim ve CMS arayüzü SMC Stüdyo içinde (`hesap/admin.html` + `smc-admin.js/css`, `blog-otomatik.html` + `cms.js/css`).
- **CSP:** `SEC_HDR` → `default-src 'none'; frame-ancestors 'none'`.
- **E-posta:** `index.js` satır ~283 ve `smtp.js` satır içi `style=""` tablo HTML üretir.
- **Kit tüketimi:** CSS değişkeni **kullanılamaz** (e-posta istemcileri desteklemez). Kitten **statik değer dışa aktarımı** (JSON → sabit hex) gerekir; koyu mod e-postada güvenilir değildir, açık değerler esas alınmalı.
- **Risk:** CI yok, elle `wrangler deploy` (proje notu). Şablon değişikliği canlı e-postaları etkiler; düşük öncelik.

### 2.4 CRM — app.cornergroup.co

- **Yol:** `~/serit-crm/web` (repo `berkay-hue/saascorner-crm`, CF Pages projesi `saascorner-crm`, çıktı klasörü `web/`, main'e merge = canlı). `config.js` okunmadı.
- **Dosyalar:** `index.html` 341 KB (satır içi CSS), `panel.js` 1,38 MB, `tema.js`, `portal.html` + `portal*.css/js`, `portal-yonetim.*`, `t.html/f.html`; müşteri yönetim panelleri (fallansana, farmtastic, cezve; hayatkolay `saascorner-crm-hk`).
- **CSS mimarisi:** Koyu varsayılan. SaaS Corner markası: `#0a0f0d` siyah-yeşil taban, **`--accent #ffb71b`**, krem `#f5f4eb`; açık temada `--accent-ink #8d5b00`. Token'lar: `--void/--deep/--panel/--ink/--ok/--warn #f08c2e/--crit`, `--r 14px`.
- **Font:** Sora, Manrope, JetBrains Mono — **Google Fonts** (kit kuralına aykırı).
- **Tema:** `tema.js` → `localStorage "crm.tema"` = `light|dark` → `dataset.theme`. Sistem seçeneği yok.
- **CSP** (meta etiketi, `index.html`):
  `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://rukbvclojlanwctqsjmw.supabase.co wss://…; object-src 'none'; base-uri 'none'; form-action 'self'`
  `portal.html` aynısı, `unsafe-inline` olmadan. `_headers`: `frame-ancestors 'none'`, `X-Frame-Options DENY`.
- **Dikkat:** `font-src` yalnız `https://fonts.gstatic.com`: **`'self'` yok.** Self-host fonta geçerken CSP'ye `'self'` eklenmezse fontlar engellenir.
- **Uyum ölçümü:** `panel.js` içinde 1 `confirm/alert`.
- **Kit tüketimi:** Kopyalanmış CSS katmanı + ES modül tema denetleyicisi (`script-src 'self'` uyumlu). Vurgu Sales ile aynı, nötrler yeşil tabanlı → kitin **marka teması** dosyası (`marka-saascorner.css`) olarak nötr setini değiştir.
- **Plan uyumu:** `~/crm-devir/toplanti-PLAN.md` toplantı kaydı fazları 1–7 (aşama şeridi, onay listeleri, itirazlar, CC listesi, şirket kartı 22 karttan 6 sekmeye). **Faz 6 kit benimsemesi için doğal yer**; UI testleri `test/duzenek` ile.
- **Riskler:** 1,38 MB tek dosya JS ve 341 KB satır içi CSS → token değişimi geniş ama mekanik (bul/değiştir) olur; görsel regresyon testi şart. Koyu varsayılan → kitte varsayılan tema marka başına ayarlanabilmeli.

### 2.5 app.saascorner.co (SDR paneli)

- **Yol:** `~/saascorner-sdr/site` (repo `berkay-hue/saascorner-sdr`; CLAUDE.md: main'e doğrudan push yok, PR squash merge). `panel/` altında `boot.js`, `core.js`, `shell.js`, `panel.css`, `i18n.js`, `views/`.
- **CSS mimarisi:** `panel.css` başında marka yorumu: krem `#f5f4eb` · altın `#ffb71b` · koyu `#0a0f0d`, "nötr-gri ya da maviye çalan ton kullanma". Token'lar: `--ink-base`, `--accent #2c3531` (açıkta), `#e8e6dc` (koyuda), `--gold #ffb71b`, `--gold-ink #8a6200` (koyu `#ffcf6b`), `--bg/--card/--surface-2/--border/--line/--text/--muted`, anlamsal `--green/--red/--amber/--sky/--violet` + `*-soft`/`*-ink`, `--radius 12px`. Koyu blok **SMC ile aynı desen**: `@media(prefers-color-scheme:dark) :root:not([data-theme="light"])` + `:root[data-theme="dark"]` (iki kez yazılı). Kenar çubuğu sabit koyu.
- **Tema:** `data-theme` `light/dark`, `core.js` yönetir.
- **CSP:** Zorunlu yalnız `frame-ancestors 'none'`. Report-Only politika `script-src 'unsafe-inline'` + `cdn.jsdelivr.net`, `cdnjs`, Turnstile ve `font-src 'self' data:` içeriyor. `index.html`'de 8 `<script>` etiketi (bir kısmı satır içi olabilir; `extlink.js`, `cerez.js` harici).
- **Kit tüketimi:** CSS katmanı + takma ad köprüsü (`--gold` → kit vurgusu; `--accent` burada "nötr koyu", kitte "marka vurgusu" anlamında → **ad çakışması**). Tema denetleyicisi modül olarak eklenebilir.
- **Riskler:** `--accent` anlam çakışması (yanlış eşlemede tüm düğmeler amber olur). CSP önce Report-Only'den zorunluya taşınmalı; CDN bağımlılıkları kaldırılmadan kitin "dış CDN yok" kuralı sağlanmaz.

### 2.6 Brand Corner paneli

- **Yol:** `sites/brandcorner.co/panel.html` (main; incelenen kopya scratchpad'de). 415 KB tek dosya: satır içi `<style>` (~68 KB) + satır içi `<script>`; `bc-app.js` (8,7 KB API/auth istemcisi).
- **Font:** Inter 400–700 + Poppins 500–700 — **Google Fonts**.
- **CSS mimarisi:** `--bg #f6f7fb`, `--text #131726`, `--accent #4f46e5`, `--accent-2 #7c3aed`, `--grad`, grafik renkleri `--c1/--c2/--o1..o3`. Koyu: `prefers-color-scheme` + `:root:not([data-theme="light"])` + `[data-theme="dark"]`.
- **Tema:** `localStorage 'bc-theme'`, varsayılan `"system"` (üç seçenekli tek sistem Sales dışında bu).
- **CSP:** `_headers` yalnız `frame-ancestors 'self'`; açık yorum: *"script-src'li CSP eklemeyin (satır içi script'ler + forms-client kırılır)"*.
- **Sunum:** CF Pages (2026-10-15'ten beri); **Email Obfuscation canlı HTML'i değiştirir** (proje notu) — satır içi script'e dokunan bir geçişte e-posta adresleri ve script bütünlüğü test edilmeli.
- **Uyum ölçümü:** 3 `confirm()`.
- **Kit tüketimi:** Önce satır içi CSS/JS dosyalara ayrılmalı (`panel.css`, `panel.js`), sonra kit katmanı. Ancak bundan sonra `script-src 'self'` eklenebilir.
- **Riskler:** **En yüksek.** Monolit + CSP yok + Email Obfuscation + Google Fonts + `confirm()`. Kit entegrasyonu aslında bir refaktör projesi.

### 2.7 SaaS Copilot ve eski kopyalar

- `~/saascorner-copilot/panel/index.html`: tek dosya panel; ayrıntılı incelenmedi. Kit hedefi olarak düşük öncelik.
- `~/saascorner-crm/web`: CRM'in **eski kopyası**. Entegrasyon hedefi değil; `~/serit-crm/web` esas alınmalı (karışıklık riski).
- `sites/saascorner.co`: Framer aynası pazarlama sitesi, panel yok (CSP `unsafe-inline` + GTM/Ads). Kit hedefi değil.
- `cornergroup.co`: pazarlama sitesi, panel yok. Web pano 22.11'de kaldırıldı; tmux pano terminal (kit dışı).

### 2.8 WishCEO (Flutter)

- **Yol:** `apps/wishceo.com` (main). `lib/theme.dart`: `class C` (paper `#F2EEE5`, ink `#15130F`, red `#C0341D`, amber `#94600F` …), `kTap = 52`. `buildTheme()`: Material 3, `ColorScheme.fromSeed(seed: red, primary: ink)`, Roboto pakette (`assets/fonts`), filled/outlined düğme temaları, köşe 10 px.
- **Tema:** Yalnız açık; `darkTheme`/`ThemeMode` yok. Paketler `shared_preferences`, `share_plus` (tema seçimi saklamak için hazır). CI yok; mağaza yüklemesi Berkay'da.
- **Kit tüketimi:** Kit JSON token'larından üretilmiş `kit_tokens.dart` → `ThemeData` + `ColorScheme` + `ThemeExtension<KitRenkler>`; `darkTheme` eklenir, `ThemeMode.system/light/dark` `shared_preferences` ile saklanır.
- **Risk:** Mağaza sürümü gerektirir; görsel değişiklik inceleme süresine takılır.

### 2.9 SDR Flutter

- **Yol:** `~/saascorner-sdr/flutter_app/lib/theme.dart`. `class Brand` panel.css ile **birebir eşlenmiş** sabitler (yorum: "site/panel/panel.css:1 ile birebir aynı"), koyu karşılıklar, `kStageColors` (huni aşamaları), `SdrColors.of(context)` yardımcı sınıfı (ThemeExtension yerine `brightness` okur). `main.dart:36` `darkTheme: buildTheme(Brightness.dark)` var.
- **Kit tüketimi:** Elle senkron tutulan `Brand` sınıfı yerine JSON'dan üretilmiş sabitler. Mevcut desen kitin "CSS ↔ Dart eşlemesi" fikrini zaten kanıtlıyor.
- **Risk:** Elle senkron → sapma. Kit JSON'u tek kaynak olmalı.

### 2.10 Hayat Kolay (Expo / React Native)

- **Yol:** `~/serit-app/mobile`. Expo SDK 58, RN 0.88, expo-router. `src/theme.ts` (57 satır): light/dark nesneleri, `bg #E6ECF5`, `accent #E5346B` (koyu `#FF5C8D`), `accentInk`, `coin #FFC83A`; `Space {xs 4 … xxl 28}`, `Radius {10,14,20,999}`. Fontlar `@expo-google-fonts` ile **pakete gömülü** (çalışma anında dış istek değil). `useColors()` yalnız `useColorScheme()` izler; `app.json` `userInterfaceStyle: "automatic"`. `prototype/sipsak.html` de var.
- **Kit tüketimi:** Kit JSON → `kitTokens.ts` nesnesi; `useColors()`'a elle seçim (AsyncStorage) eklenmeli ki "Açık/Koyu/Sistem" kuralı sağlansın.
- **Risk:** Elle tema seçimi yok → kit kuralı karşılanmıyor. Pembe vurgu kendi markası; kit yalnız yapı/nötr/durum token'larını vermeli.

---

## 3. Sistemler arası tutarsızlıklar (kitin çözmesi gerekenler)

| Konu | Durum | Kitin cevabı |
|---|---|---|
| Tema anahtarı | `sc_tema`, `smc-tema`, `bc-theme`, `crm.tema`, SDR `core.js` | Tek sözleşme: `html[data-theme="light"|"dark"]` (yoksa sistem) + yapılandırılabilir anahtar adı; **eski anahtarı okuyup yeniye taşıyan göç fonksiyonu** |
| Tema değerleri | `acik/koyu/sistem` vs `dark/light` vs `system/light/dark` | Denetleyici her iki dili de kabul etmeli (`koyu`→`dark`); CSS seçicileri tek dilde |
| Sistem seçeneği | Yalnız Sales ve Brand'da açık seçenek | Kit üç seçenekli kontrolü standart bileşen olarak verir |
| Token adları | `--acc/--fg/--mute` · `--accent/--ink/--ink2` · `--accent/--text` · `--gold/--accent` (SDR'de anlamı farklı) | Önekli kit adları (`--k-*`) + sistem başına **alias dosyası**; önek çakışmayı önler |
| Koyu blok tekrarı | Sales, SMC, SDR, Brand: koyu değerler iki seçicide birebir | Tek kaynak: koyu değerleri `:root[data-theme="dark"]`'ta tanımla; sistem durumu için `@media` içinde aynı bloğu üretici (ya da `light-dark()` — tarayıcı desteği kontrol edilerek) |
| Font | Inter (self) · Manrope (self) · Google Fonts (CRM, Brand) · Roboto · Bricolage/Figtree | Kit yalnız self-host woff2 + latin-ext `unicode-range` dosyaları ve `font-display` önerir; marka fontu değişken (`--k-ff`) |
| Birincil düğme | Sales: vurgu dolgu + koyu metin · SMC: mürekkep (`--eylem`) | `--k-btn-bg/--k-btn-fg` ayrı token |
| CSP | SMC `style-src 'self'` ↔ Brand/SDR yok | Kit `style-src 'self'` altında test edilir; satır içi stil/script yok |
| `confirm/alert/prompt` | Brand 3, SMC 2, CRM 1, Sales 0 | Kit erişilebilir onay diyaloğu (`<dialog>`) bileşeni verir |

---

## 4. Tüketim yöntemleri

### 4.1 Kopyalanmış CSS katmanı (tüm web panelleri)

- Dosyalar: `kit-tokens.css` (temel + açık + koyu), `kit-bilesenler.css`, `marka-<ad>.css` (vurgu + nötr ayarı), `alias-<sistem>.css` (eski adlar → kit adları).
- Neden kopya: hiçbir sistemde derleme aracı yok, siteler ayrı depolarda/ayrı Pages projelerinde. Ortak CDN kuralı ihlal eder (dış CDN yok).
- Sürüm takibi: dosya başında `/* kit sürüm X.Y */` yorumu + `?v=` parametresi (Sales deseni).
- `@layer` kullanılırsa sıralama: `@layer kit, marka, alias, uygulama;`. Mevcut sayfa CSS'i katmansız kaldığı sürece katmanlı kurallardan üstün gelir (CSS Cascade 5 davranışı), bu da kademeli geçişi güvenli kılar.

### 4.2 Tema denetleyicisi — iki biçim

- **ES modül** (`kit-tema.js`, Sales, CRM, SDR için) ve **klasik IIFE** (`kit-tema.klasik.js`, SMC ve modül kullanmayan sayfalar için). İkisi de harici dosya, `<head>`'de boya öncesi (`script-src 'self'` ile uyumlu, satır içi değil).
- API önerisi Sales'ten genelleştirilmiş: `al()`, `kaydet(deger)`, `uygula()`, `koyuMu()`, `kit-tema` olayı, `storage` ile sekme eşitleme, `theme-color` meta eşitleme, eski anahtar göçü.

### 4.3 JSON token → mobil

- Tek kaynak `kit-tokens.json` (renk, boşluk, köşe, tip ölçeği, açık/koyu). Derleme aracı yok kuralı web içindir; mobil tarafta küçük bir üretici betik (Node/Dart) ya da elle kopya kabul edilebilir.
- **Flutter (WishCEO, SDR):** `ColorScheme(brightness, primary, onPrimary, surface, onSurface, error …)` + `ThemeExtension<KitRenkler>` (ok/warn/bad/soft/ink gibi Material'da karşılığı olmayanlar). Dokunma hedefi `kTap 52` zaten Material'in 48dp önerisinin üstünde.
- **React Native (Hayat Kolay):** `kitTokens.ts` → mevcut `light/dark` nesnelerinin anahtarlarına eşleme; `Space`/`Radius` korunur.

### 4.4 E-posta statik dışa aktarım

- `kit-tokens.json`'dan yalnız açık tema hex değerleri; şablonlarda sabit `style=""` (e-postada bu kaçınılmaz ve CSP ile ilgisiz, çünkü e-posta istemcisinde çalışır).

---

## 5. Kaynaklı eşikler (kitin her sistemde koruması gereken)

- Metin kontrastı en az 4.5:1, büyük metin 3:1 — WCAG 2.2 SC 1.4.3: https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
- Arayüz bileşeni/odak göstergesi kontrastı en az 3:1 — WCAG 2.2 SC 1.4.11: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html
- Hedef boyutu en az 24×24 CSS px — WCAG 2.2 SC 2.5.8: https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html
- Mobil dokunma hedefi: Apple HIG 44×44 pt (https://developer.apple.com/design/human-interface-guidelines/accessibility), Material 48×48 dp (https://m3.material.io/foundations/designing/structure).
- Amber `#ffb71b` dolgu üstünde beyaz metin bu eşiği karşılamaz; bu yüzden Sales'te `--acc-ink #1f1600` (koyu metin) kullanılıyor. Kit bu kuralı tüm amber ailesine (CRM, SDR) taşımalı. Açık zeminde amber **metin** için Sales `--acc-text #8a5700`, CRM `--accent-ink #8d5b00`, SDR `--gold-ink #8a6200` kullanıyor: üç farklı değer, aynı amaç → kitte tek token'a indirilmeli (kontrast doğrulaması kit aşamasında araçla yapılmalı).

---

## 6. Önerilen entegrasyon sırası

1. **Sales Corner paneli** — referans. Kit buradan çıkarılır; panel kitin dosyalarını tüketecek şekilde geri bağlanır. Sonra CSP daraltma (`_headers` + `_worker.js` APP_CSP birlikte). Risk düşük, kazanç: kitin canlı doğrulaması.
2. **CRM (app.cornergroup.co)** — aynı vurgu `#ffb71b`, `script-src 'self'` zaten var. Google Fonts → self-host (CSP `font-src`'a `'self'` ekle), `crm.tema` → kit denetleyici göçü, **toplantı planı Faz 6** ile birlikte. Koyu varsayılan marka ayarı.
3. **SMC Stüdyo** — en sıkı CSP, en olgun token katmanı. Alias köprüsü + klasik IIFE denetleyici; `smc-tema` göçü; `confirm` 2 adet → kit diyaloğu. `w/sohbet.js` hariç tutulur.
4. **app.saascorner.co (SDR)** — önce CSP Report-Only → zorunlu, CDN bağımlılıklarını kaldır; `--accent` anlam çakışmasını alias'ta çöz. Ayrı depo, PR + squash kuralı.
5. **Brand Corner** — önce satır içi CSS/JS'i dosyalara ayıran refaktör, Email Obfuscation testi, Google Fonts → self-host, `confirm` 3 → diyalog; ancak sonra kit + `script-src 'self'`.
6. **Mobil** — JSON token: SDR Flutter (zaten eşleme deseni var) → WishCEO (`darkTheme` + `ThemeMode` ekle; mağaza sürümü) → Hayat Kolay (`theme.ts` + elle tema seçimi).
7. **E-posta şablonları** (form-worker) — statik değerler; elle deploy kuralına göre en son.

Kapsam dışı: `sites/saascorner.co`, `cornergroup.co` pazarlama siteleri, `~/saascorner-crm/web` eski kopya, tmux pano.

---

## 7. Kritik bulgular (özet liste)

1. Tema anahtarları ve değerleri 5 farklı biçimde; kit göç fonksiyonu olmadan kullanıcı tercihleri ilk yüklemede sıfırlanır.
2. SMC'nin `style-src 'self'` politikası kitin asgari çıtası: satır içi `style=` ve `setAttribute('style')` yasak.
3. CRM CSP'sinde `font-src` yalnız Google; self-host font geçişinde `'self'` eklenmezse fontlar engellenir.
4. Sales CSP iki yerde tanımlı (`_headers` + `_worker.js` satır 14908); daraltma ikisine birden yapılmalı.
5. SDR'de `--accent` "nötr koyu" anlamında; kitte "vurgu" ile eşleştirilirse tüm birincil öğeler renk değiştirir.
6. Brand Corner CSP'siz monolit; yorumda açıkça "script-src'li CSP eklemeyin" uyarısı var; Email Obfuscation canlı HTML'i değiştiriyor.
7. Hayat Kolay Flutter değil Expo/RN ve elle tema seçimi yok; WishCEO'da koyu tema hiç yok.
8. `confirm()` kalıntıları: Brand 3, SMC 2, CRM 1.
9. Koyu tema blokları 4 sistemde iki seçicide birebir tekrarlanıyor; kit tek kaynak üretmeli.
10. `w/sohbet.js` (SMC gömülü widget) müşteri sitelerinde çalışıyor; kit stilleri ona sızmamalı.
