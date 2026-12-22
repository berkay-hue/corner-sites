# Değişiklik günlüğü

Biçim: anlamsal sürüm (ENTEGRASYON.md §4). En yeni üstte.

## 1.3.1 — 22.12.2026

Yama (yalnız `js/bilesenler.js`; token, sınıf ve CSS değişmez, geriye uyumlu). SMC Kütüphane puan turunda bulundu.

- **Toast canlı bölgesi:** eylemli toast'ta metin noktalamayla (`. ! ? … :`) bitiyorsa araya ikinci nokta girmez
  ("Taşındı.. Geri al düğmesi bildirimde." → "Taşındı. Geri al düğmesi bildirimde."). Görünen metin aynı.
- **Açılır panel klavyesi:** panel açıkken tetikleyicide ↓ kapalıyken gittiği yere (paneldeki ilk odaklanabilir;
  `-liste`'de ilk öğe), ↑ son `.ck-acilir__oge`'ye odaklanır (önceden açıkken hiçbir şey yapmıyordu; Enter ile açan
  kullanıcı öğelere oklarla geçemiyordu). Panelde odak bir öğedeyken Home/End ilk/son öğe. Kapalı paneldeki ↓ hedefi
  1.3.0 ile aynı: özniteliksiz panelde öğelerden önceki kontrol (hesap menüsündeki tema seçici) atlanmaz.
- **İsteğe bağlı `data-ck-acilir-liste`:** salt eylem listesi olan panellerde (⋯ menüsü, Sırala) tetikleyiciye
  `data-ck-acilir` ile birlikte yazılır; klavyeyle (Enter/Space) açılınca odak ilk öğeye geçer. Özniteliksiz panel
  eskisi gibi disclosure (odak tetikleyicide). Ayrı öznitelik zorunlu: `data-ck-acilir`'e değer verilirse kit onu
  bağlanmış sayar (bağlama işareti `dataset.ckAcilir` ile aynı ad) ve panel hiç bağlanmaz; `data-ck-acilir` değersiz kalmalı.
- `ck.surum` `'1.3.1'`.

## 1.3.0 — 07.12.2026

Denetim aracı düzeltmesi (yalnız `kontrol/sayfa-denetim.mjs`; token, sınıf ve öznitelik değişmez, geriye uyumlu).
Gerçek bir tek sayfa uygulamada (açılış ekranı + `#/` yönlendirme) ölçümler uygulama çizilmeden alınıyordu.

- `--hazir <seçici>` (+ `--hazir-ms`, varsayılan 10000): her sayfa açılışı ve yenilemeden sonra seçici görünür
  olana dek beklenir; süre dolarsa sayfa geneline **hata** yazılır ("ölçüm uygulama çizilmeden yapıldı").
  Verilmezse davranış eskisiyle aynı.
- `#/` adresleri: aynı belge içi gezinmede `loadEventFired` gelmediği için araç takılıyor ya da önceki sayfayı
  ölçüyordu; artık `Page.navigate` yükleyici döndürmezse sayfa yeniden yüklenir.
- `--tema-sayfa <url>`: tema 3 adım testi, tema seçicisi yalnız bir alt sayfadaysa (ör. `#/hesap`) orada yapılır.
- Tema testi: `[data-ck-tema]` içinde `data-deger` seçeneği eksikse araç TypeError ile çökmek yerine hata yazar.
- Klavye testi: tetikleyici Enter/Esc sonrası yeniden çizilip DOM'dan düşerse araç çökmek yerine o satıra hata
  yazar ("odak korunamaz").
- `--ad-tablosu`: yan menüdeki `.ck-ust__marka` logo bağlantısı menü öğesi sayılmaz (metinsiz logo yanlış uyarı veriyordu).

## 1.2.0 — 06.12.2026

Tur 2 denetimi: 28 bulgu, ayrıntı ve gerekçeler DEGISIKLIK.md'de. Sınıf, olay ve token adları korunur (geriye
uyumlu); yeni token ve öznitelikler eklendi. Görsel fark: açık tema nötrleri biraz ısındı, Sales açık temada
bağlantı mürekkep rengi + amber alt çizgi, theme-color üst bar rengine çekildi.

- **Puanlama (YARGIC.md):** tek sayılı bantlar (10/9/8/7/5/3/1; 6, 4, 2 verilmez); engelleyiciler E1 (390 px'te
  birincil eylem erişilemez → ≤ 5) ve E2 (ana iş Tab ile bitmez → ≤ 5); §0 eşleme tablosu STANDART §0 sırasıyla;
  §7.4 "ayrışırsa eksik" yerine "eşiği kanıtta gösteren yanıt kazanır, yoksa kanıt yok = eksik".
- **Ölçülebilirlik (STANDART.md):** her İnceleme satırına evet/hayır sorusu ve eşik; tek INP cümlesi (koşu başına en
  kötü etkileşimin 5 koşu medyanı ≤ 100 ms, hiçbir koşuda > 200 ms yok); Lighthouse adı "Slow 4G"; dokunmatik satır
  48 / sık 44; KPI sayısı Inter 600 (`--ck-fw-kpi`); marka ile durum renkleri aynı dolgu ailesini paylaşmaz; koyu
  temada hover yüzeyinden en az bir basamak açık.
- **Denetim araçları**
  - `sayfa-denetim.mjs`: `kabuk` (üst bar 48, marka ↔ yan menü hizası, `[data-ck-birincil]` ilk ekranda / 390 px'te
    görünür, ≥ 10 satır), `hiyerarsi` (≥ 32 px en çok 1), `ff`, sayı biçimi (ISO tarih, "1234.5") ve satır uzunluğu
    ≤ 80ch, `td` (dokunmatik satır ≥ 44), `platform` (ğıİş Inter dışı yüzle çizilirse hata), tema 3 adım, `--ag-kes`,
    `--sahte-yanit 422,500`, `--ad-tablosu`, `--etkilesim tur=<seçici>` + `data-ck-perf` / `data-ck-perf-disla`,
    INP'de koşu başına > 200 ms hata.
  - `lint.mjs`: `tr-locale` (argümansız büyük/küçük harf, karşılaştırıcısız `sort()`, yerel ayarsız
    `localeCompare` / `Intl`), `ham-govde` (HTTP gövdesi ekrana), `--dil tr` (`dil-uyusmaz`).
  - `kontrast.mjs`: `--ck-hover-raised`, `--ck-seg-thumb`, `--ck-ust-bg` yüzeyleri; segment alt çizgisi ve marka
    rozeti noktası ≥ 3:1 (952 → 1184 çift).
- **Token'lar** (`tokens.css` 1.2.0): `--ck-hover-raised`, `--ck-seg-thumb`, `--ck-seg-ic`, `--ck-ust-bg`,
  `--ck-link-cizgi`, `--ck-onay-renk`, `--ck-tr-bolum`, `--ck-hit-dokunmatik` (44), `--ck-hit-dokunmatik-android`
  (48); açık nötrler fg #111418, fg-2 #3b424c, mute #5b6370, line #e4e6ea, bg #f7f7f8; dokunmatikte satır 48.
  JSON `olcu` bloğunda `hit-dokunmatik` / `hit-dokunmatik-android`.
- **Bileşenler:** `.ck-bolum` / `.ck-bolum-baslik`; `.ck-izgara--sutun/--2/--3` ızgara kipleri (flex varsayılan
  kalır); segment seçili "başparmak" + alt çizgi, zorunlu renklerde Highlight; marka rozeti nötr zemin + marka
  noktası; yükseltilmiş yüzeylerde hover-raised; ana dışı KPI 24 px; `font` kısaltması `font-feature-settings`'i
  sıfırladığı için `--ck-ff` body ve `.ck-*` üzerinde yeniden yazılır.
- **JS:** Esc sırası ipucu → dialog → panel → çekmece (ipucu modal `cancel`'ını tetiklemez); modal açılmadan panel
  ve çekmece kapanır; `aria-haspopup` yalnız menu/true/dialog paneli açık tutar; `tema-boot.js` theme-color'ı
  hesaplanan `--ck-ust-bg`'ye eşitler.
- **Markalar:** Sales açık temada bağlantı `--ck-fg` + amber alt çizgi, onay kutusu mürekkep, uyarı dolgusu
  #ffede5; SMC yazı yüzü Manrope (`--ck-font`, `--ck-font-baslik`).
- **Belgeler:** ENTEGRASYON theme-color sütunu, CRM kararı (marka-sales, ayrı marka dosyası yok), SMC `theme.js`
  "nereye taşındı" tablosu, mobil dokunma 44/48, Sales font yolu + CSP adımı, §5 kapısına dokunmatik ve ad/durum
  satırları; bilesenler.md Esc sırası, `ck-bolum`, denetim öznitelikleri.
- **Bilinen sapma:** kit CSS 17.3 KiB gzip, bütçe 16 KiB (yorumlar ≈ %41; yorumsuz 10.2 KiB). 1.2.1'de yorumları
  çıkaran yayın kopyası ya da yorum kısaltması planlandı.

## 1.1.0 — 06.12.2026

Tur 1 denetimi: 53 bulgu, ayrıntı ve gerekçeler DEGISIKLIK.md'de. Geriye uyumlu (sınıf, olay ve token adları
korunur); `--uygulama` lint kipi artık daha katı (aşağıda), eski davranış `--gecis` ile.

- **Denetim araçları**
  - `lint.mjs`: `ham-hata` hata düzeyinde; `kontrol/` ve `arastirma/` atlaması yalnız kit taramasında;
    `--uygulama` kipinde `renk-sabit` / `z-sabit` hata (`--gecis` eski uyarı davranışı); JS'te
    `globalThis.confirm`, `window['alert']`, `style.setProperty` yolları; JS'te `lint-izin` çalışır, kural başına
    en çok 2 izin (`izin-cok`), KAPALI kurallar izinle susturulamaz; tırnaksız HTML öznitelikleri ve `srcset`;
    tema seçicisi / koyu tema eksikliği; `--json` çıktısı.
  - `lint-test.mjs` + `kontrol/test/` fikstürleri (ihlal / temiz örnekler; araç regresyon testi).
  - `kontrast.mjs`: durum metni × seçili / çizgili satır gibi eksik çiftler eklendi (744 → 952 çift).
  - `kontrol/test/kontrast-tercih.mjs`: `prefers-contrast: more` iki temada da uygulanıyor mu.
  - `alias-fark.mjs`: app.css token blokları ↔ kit alias çözümü; işaretsiz fark ve eksik alias kapısı.
  - `font-ozellik.mjs`: istenen OpenType özellikleri (cv11, ss01, tnum) font dosyalarında var mı.
  - `sayfa-denetim.mjs`: varsayılan 5 genişlik (320/390/860/1280/1920); `--kati` (kaba işaretçide < 44 px
    hata); odak halkası renk oranı; ebeveynden taşan metin; aynı satır aynı boy; hareket süreleri token kümesi;
    sayfa içi metin kontrastı; tipografi kümesi (boy / aile / ağırlık); h1; ızgara; tema farkı; gezici grup;
    `--performans --tekrar N` (Lighthouse Yavaş 4G uygulanan değerleri, CPU 4×, LCP / INP medyanı,
    kullanılmayan JS); yerleşik CSP'li sunucu; eski `DevToolsActivePort` ve asılı kalma düzeltmesi.
- **Token'lar** (`tokens.css` 1.1.0): `prefers-contrast: more` koyu temada da geçerli; dokunmatikte sık kipte
  satır 44 px; Sales vurgusu ile uyarı rengi ayrıştı (uyarı turuncu-kırmızıya kaydı); odak halkası her markada
  nötr mavi, seçili göstergeden ayrı; koyu yüzey basamakları ve gölgeler belirginleşti; harf aralığı ve
  `font-feature-settings` token'ları.
- **Fontlar:** `fonts.css` + `fonts/` (Inter, Inter Tight kendi sunucusunda; ölçü eşlenmiş yedek yüzler).
- **Bileşenler** (`bilesenler.css` 1.1.0): ray ipucu ve `.ck-ipucu` üzerine gelinebilir / Esc ile kapanır
  (WCAG 1.4.13); forced-colors eksikleri; kaba işaretçide menü öğeleri 44 px; kenar şeridi kalıbı kaldırıldı;
  kenarlıklar hafifledi; yapışkan tablo başlığı çalışır; seçimde kalınlık kayması yok; modal / açılır menü giriş
  ve çıkış hareketi, `:active` basma; eşmerkezli köşe yarıçapları; yan menü ikonları 16 px / 8 px aralık (dar rayda 20 px).
- **JS** (`js/bilesenler.js` 1.1.0): eylemli toast kendiliğinden kapanmaz; modal arka planı yalnız basış arka
  planda başladıysa kapatır (`data-ck-disari-kapat="hayir"`); `aria-busy` / `aria-disabled` tıklama ve gönderim
  koruması; Türkçe sayı biçimiyle tablo sıralama; Esc önce ipucunu gizler; radio / checkbox grubuna tek hata;
  RTL sekmeler.
- **Tema** (`js/tema-boot.js` 1.1.0): `data-eski` ile eski anahtar bir kez taşınır; SMC'nin
  `smc-tema` yazan 7 dosyası ENTEGRASYON'da listelendi (yazıcılar `ckTema.kaydet` olmadan taşıma açılmaz);
  `localStorage.clear()` (`ev.key === null`) olayı; dar menü eşiği sözleşmesi netleşti (kit CSS ≥ 860 px, uygulama
  kendi eşiğini kendi kuralında verir, Sales 1280 px).
- **Geçiş:** `alias/alias-sales.css` 1.1.0 (10 eksik alias, tüm farklar FARK işaretli, amber hover korunur);
  `alias/uyum-sales.js` null depolama olayı. `marka/*.css` 1.1.0.
- **Belgeler:** STANDART.md, YARGIC.md (tek kanıt kuralı), ENTEGRASYON.md (theme-color, eşik, alias-fark adımı),
  bilesenler.md, README.md 1.1.0; DEGISIKLIK.md yeni. `json/kit-tokens.*.json` yeniden üretildi.
- **Örnek:** `ornek/ornek.css` çift boşluk kaldırıldı; `ornek/index.html` fontlar + theme-color.

## 1.0.0 — 06.12.2026

İlk sürüm.

- **Standart:** STANDART.md. §0 değişmez kısıtlar, §1 evrensel kurallar (tip ölçeği, boşluk, kontrol
  yükseklikleri, yoğunluk, köşe/gölge, hareket, z-index, ikon, renk rolleri, kırılımlar 560/860/1280, TR/EN
  mikro metin), §2 15 ölçüt (UX 5, Görsel 5, Teknik 5), §3 durum desenleri, §4 kabuk desenleri.
- **Puanlama:** YARGIC.md (basamaklar, K1–K11 kanıt paketi, 3 yargıç istemi, rapor şablonu).
- **Token'lar:** `tokens.css` (`@layer kit, marka, alias, uygulama`), açık / koyu / Sistem, sık / rahat
  yoğunluk, kaba işaretçide 44 px hedef.
- **Markalar:** Sales (#ffb71b, dolgu üstü #1f1600, metin #8a5a00), SMC (#5b3df5), Brand Corner (#4f46e5).
- **Bileşenler:** `bilesenler.css` + `js/bilesenler.js` / `.mjs` (`ck.surum = '1.0.0'`): toast, onayla
  (confirm yerine), modal, çekmece, açılır menü, sekmeler, segment, ipucu, tablo sıralama, form doğrulama,
  hata metni, menü daraltma. Olaylar `ck-tema`, `ck-secim`, `ck-sekme`.
- **Tema:** `js/tema-boot.js` (eski anahtar taşıma, `data-dil="en"`, theme-color eşitleme, sekmeler arası eşitlik).
- **Geçiş:** `alias/alias-sales.css` (FARK işaretli değerler), `alias/uyum-sales.js` (eski Sales tema API'si).
- **Denetim:** `kontrol/kontrast.mjs`, `lint.mjs`, `sayfa-denetim.mjs`, `token-json.mjs`, `tokenlar.mjs`.
  Sonuçlar: kontrol/SONUC.md.
- **Dışa aktarım:** `json/kit-tokens.{notr,sales,smc,brandcorner}.json`.
- **Örnek:** `ornek/` (tüm bileşenler, 3 marka).
