# Corner Panel Kiti (sürüm 1.3.0)

Corner panellerinin (Sales, CRM, SMC, SDR, Brand Corner, mobil uygulamalar, e-posta) ortak tasarım ve kod kiti.
Hedef: 15 ölçütün her birinde 10/10 ve **en düşük ölçüt ≥ 9** ("10'a en yakın"). Derleme aracı yok:
vanilla HTML, CSS, JS (ES modül isteğe bağlı). CSP `script-src 'self'`, satır içi stil yok, dış kaynak yok.

## Hızlı başlangıç

1. Kiti deponuza `/kit/` olarak kopyalayın (CDN yok).
2. `<head>` sırası: `js/tema-boot.js` (eşzamanlı) → `fonts.css` → `tokens.css` → `marka/marka-<site>.css` →
   (geçişte) `alias/alias-<site>.css` → `bilesenler.css` → uygulama CSS'i → `js/bilesenler.js` (`defer`).
3. Ayrıntı ve sistem başına plan: [ENTEGRASYON.md](ENTEGRASYON.md).
4. Canlı örnek: `ornek/index.html` dosyasını tarayıcıda açın (sunucu gerekmez).

## Belgeler

| Dosya | İçerik |
|---|---|
| [STANDART.md](STANDART.md) | 10/10 Panel Standardı: §0 değişmez kısıtlar, §1 evrensel kurallar, §2 15 ölçüt (10 / 9 / 7 basamakları, kaynaklı rakamlar), §3 durum desenleri, §4 kabuk desenleri |
| [YARGIC.md](YARGIC.md) | Puanlama: basamaklar, kanıt paketi K1–K11, yargıç istemleri, rapor şablonu |
| [ENTEGRASYON.md](ENTEGRASYON.md) | Kopyalama, yükleme sırası, 9 sistemin planı, Sales adım listesi, sürümleme |
| [bilesenler.md](bilesenler.md) | Bileşen kataloğu: HTML kalıbı, ARIA, klavye, JS API |
| [CHANGELOG.md](CHANGELOG.md) | Sürüm geçmişi |
| [DEGISIKLIK.md](DEGISIKLIK.md) | Denetim turlarında her bulgunun kararı (uygulandı / kısmen / reddedildi) ve kanıtı |
| [kontrol/SONUC.md](kontrol/SONUC.md) | Son denetim çıktıları (kontrast, lint, sayfa denetimi) |
| `arastirma/01–04` | Kıyas panelleri, erişilebilirlik / performans kaynakları, Sales boşlukları, sistem envanteri |

## Dosya haritası

```
tokens.css                 nötr token'lar (--ck-*), açık / koyu / Sistem, yoğunluk, dokunmatik 44 px
fonts.css + fonts/         Inter 400/500/600 woff2 (6 dosya, kendi sunucusunda) + ölçü eşlenmiş yedek yüz
bilesenler.css             .ck-* bileşenleri (@layer kit)
marka/marka-sales.css      Sales amber #ffb71b (dolgu üstü koyu metin #1f1600)
marka/marka-smc.css        SMC mor #5b3df5
marka/marka-brandcorner.css Brand Corner çivit #4f46e5
alias/alias-sales.css      eski Sales değişken adları → kit token'ları (FARK işaretli)
alias/uyum-sales.js        eski window.__scTema / __scMenu API'si → tema-boot
js/tema-boot.js            ilk boyamadan önce tema + menü genişliği (flaş ve CLS yok)
js/bilesenler.js           window.ck: toast, onayla, modal, cekmece, formDogrula, hataMetni, tabloSirala …
js/bilesenler.mjs          aynı API, ES modül
json/kit-tokens.*.json     mobil ve e-posta için token'lar (acik / koyu / olcu)
kontrol/*.mjs              denetim araçları (bağımlılık yok, Node ≥ 18)
kontrol/test/              lint-test fikstürleri, kontrast-tercih testi
ornek/                     tüm bileşenlerin canlı örneği
```

## Komutlar (kit/panel içinden)

```sh
node kontrol/kontrast.mjs                         # tüm markalar, açık + koyu; hedef: 0 AA ihlali
node kontrol/kontrast.mjs marka/marka-sales.css --ayrinti
node kontrol/lint.mjs                             # kitin kendisi (kural listesi: lint.mjs başı); hedef: 0 hata, 0 uyarı
node kontrol/lint.mjs --uygulama ../../sites/salescorner.co/app   # uygulama kipi
node kontrol/lint.mjs --uygulama <klasör> --json  # makine okunur çıktı
node kontrol/lint.mjs --uygulama <klasör> --gecis # GEÇİŞ KİPİ: yalnız geçiş takibi, puan kanıtı DEĞİL
node kontrol/lint-test.mjs                        # lint'in kendi testi (ihlal fikstürü yakalanır, temiz geçer)
node kontrol/test/kontrast-tercih.mjs             # prefers-contrast: more açık + koyu temada da uygulanıyor mu
node kontrol/alias-fark.mjs                       # eski Sales token'ları (app/tokens.css) ↔ alias çözümü; hedef: 0 kapı hatası
     # kaynaklar: --tokens <css> --kurallar <css>; 0 token ayrıştırılırsa da kapı hatası (Tur 3 #29)
node kontrol/font-ozellik.mjs                     # woff2 içinde cv11 / ss01 / tnum var mı
node kontrol/sayfa-denetim.mjs --chrome "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
     --sayfa ornek/index.html --tema acik,koyu --kati --cikti <klasör> --ekran
     # varsayılan genişlikler 320,390,860,1280,1920; --kati = 10 için gereken eşikler (YARGIC "Araç kipleri")
     # ürün sayfasında ayrıca: --uygulama --metin-araligi --yakinlastirma 200 --sahte-yanit 500
node kontrol/sayfa-denetim.mjs --chrome "…" --sayfa ornek/index.html --performans --tekrar 5 --cikti <klasör>
     # LCP / INP / uzun görev / kullanılmayan JS-CSS; Lighthouse Slow 4G (uygulanan) + CPU 4×, 5 tekrarın medyanı
node kontrol/token-json.mjs marka/marka-sales.css --cikti json/kit-tokens.sales.json
```

`sayfa-denetim` tek headless Chrome açar ve sekmeyi yeniden kullanır; bitince `--profil` ve `--cikti`
klasörlerini çöpe taşıyın (`trash`).

## Kurallar özeti

- Renk yalnız token'dan (`var(--ck-…)`); sabit renk lint hatasıdır (uygulama kipinde uyarı).
- `lint-izin` yorumu kural başına en çok 2 kez; gerekçesiz izin geçersizdir. Kapalı kurallar (ör. satır içi betik) izinle susturulamaz.
- `confirm` / `alert` / `prompt` yok → `ck.onayla`, `ck.toast`.
- Kullanıcıya ham hata gösterilmez → `ck.hataMetni(e)`.
- Satır içi `<script>`, `on…=` olayı, `style=` yok.
- Tema: Açık / Koyu / Sistem + elle seçim; seçim kalıcı ve sekmeler arası eşit.
- Kit dosyası sistemde elle düzeltilmez: değişiklik `kit/panel/`'de yapılır, denetimden geçer, kopyalanır.
