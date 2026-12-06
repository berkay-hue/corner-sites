# 03 — Sales Corner paneli: 10 puana kalan boşluklar

Tarih: 06.12.2026 · Dal: `sales-panel-11` (çalışma kopyası, kaydedilmemiş değişikliklerle) · Kapsam: `sites/salescorner.co/app/`

Ölçülen anlık görüntü (dosyalar düzenleniyor; satır numaraları bu ana aittir):

| Dosya | Satır | Bayt |
|---|---|---|
| app.js | 3938 | 306.143 |
| app.css | 1424 | 104.082 |
| boot.js | 42 | 4.293 |
| index.html | 26 | 1.688 |

Kaynaklar: kod (`grep`/`sed`, salt okuma), 2. tur puanları (`scratchpad/panel11/onceki-puan.json`, ortalama 7,5), bu turun durum notu (`panel11/DURUM.md`), açık listeler (`panel10/PLAN.md`) ve bu turun ekran görüntüleri (`scratchpad/panel11/shots/` altında `p2-osacik-ellekoyu`, `p3-dar-koyu`, `p4-tasma`). Önizleme sunucusu açılmadı; tüm görsel bulgular var olan görüntülerden.

Ölçüt dışı sabitler (kit bunlara uyar): CSP `script-src 'self'`, satır içi `style=` yok, dış CDN/font yok, derleme aracı yok, `confirm/alert/prompt` yok, ham hata gösterilmez, Türkçe karakter, Açık/Koyu/Sistem + elle seçim, vurgu `#ffb71b` ve dolgu üstünde koyu metin (`--acc-ink:#1f1600`).

Çaba ölçeği: **S** ≤ 2 saat · **M** yarım–1 gün · **L** 2 gün ve üstü. Tahmin, değişecek yer sayısına göre (tek fonksiyon / birkaç ekran / dosya yapısı).

---

## Özet tablo

| # | Ölçüt | 2. tur | Şimdi (tahmin) | 10 için ana engel |
|---|---|---|---|---|
| 1 | Bilgi mimarisi ve menü adları | 7 | 7,5 | Araç başına iki ad (sunucu `ad` / menü `menu`), plan değişince değişen "Klasörüm / Ekip klasörü", tek öğeli "Yönetici" grubu |
| 2 | Ekran verimliliği / yoğunluk | 7 | 7,5 | Sonuç ekranlarında sağ sütun altı boş, tek başına satır kaplayan "Yeni çalışma" ve "Kişi skoru", hesap sayfası ~2130 px |
| 3 | Üst bar – sol menü uyumu | 8 | 8,5 | Genel bakışta çift başlık; plan bilgisinin üç yerde tekrarı (çip, kenar kutusu, KPI) |
| 4 | Boş / yükleniyor / hata durumları | 7,5 | 8 | Hata sonrası form boş, alan vurgusu yok; iskelet yalnız "Son çalışmalar"da; takip rozet çakışması |
| 5 | Görevi tamamlama kolaylığı | 7,5 | 7,5 | Geçmiş sonuç formu doldurmuyor; kilitli form doldurulabiliyor; plan değişimi self-servis değil; hak maliyeti gösterilmiyor |
| 6 | Görsel hiyerarşi | 7,5 | 7,5 | Geçmiş sonuç açıkken birincil düğme hâlâ "Analizi başlat"; bulgular y≈660'tan başlıyor |
| 7 | Tipografi | 7 | 8,5 | Briefing'de iki istatistik ölçeği (20 px / ~14 px) |
| 8 | Renk ve tema kalitesi | 8 | 8,5 | İki amber tonu yan yana; koyu temada "Planı yükselt" sönük; çekmece etkin öğesi odak halkasına benziyor |
| 9 | Tutarlılık | 7 | 7,5 | `errorPage()` menüyü kopyalıyor ve "Klasörüm" sabit; "Mevcut plan" + "Mevcut planınız" çifti |
| 10 | Güncel / premium his | 7 | 7,5 | Giriş ekranında ürün görseli yok; ⌘K yok; örnek çıktı önizlemesi yok |
| 11 | Mobil 390 px | 8 | 8 | Alt sekme çubuğu yok; düğmeler 3 satıra kırılıyor; yönetim tabloları kart görünümüne geçmiyor |
| 12 | Kontrast / odak / klavye | 8,5 | 9 | Giriş altbilgi bağlantıları 24 px hedefin altında; ekran okuyucu ve yüksek kontrast testi yok |
| 13 | Taşma ve kırılmalar | 8 | 8 | Hesap sayfasında 6+ kesilme; yönetimde kesik yer tutucu ve sekme; alt menü sekmelerinde kaydırma ipucu yok |
| 14 | Bakım kolaylığı | 7,5 | 7,5 | 306 KB tek dosya, 22 `innerHTML`, kopya menü, iki ad sözlüğü, 6 `!important` |
| 15 | Performans izlenimi | 7,5 | 7,5 | Kod bölme ve küçültme yok; RUM / Lighthouse ölçümü yok |
| | **Ortalama** | **7,5** | **≈ 7,9** | |

"Şimdi" sütunu, bu turun düzeltmeleri görüntülerde doğrulandığı için verilen tahmindir; ölçülmüş bir puan değildir. 2. tur puanları `onceki-puan.json`'dan aynen alındı.

---

## UX

### 1. Bilgi mimarisi ve menü adları — 7 → 7,5 (hedef 10)

**Şu an:** Menü grupları Keşfet / Hazırlan / Takip et / Hesap / Yönetici. Araç adları `mad(k)` sözlüğünden geliyor; `AD_EK={ozel:"Özel Çözümler"}` ve `planAdi()` "ozel" planını menüdeki adla gösteriyor. Kırıntı "Panel / grup" biçiminde, her sayfada aynı yerde (app.js:850-854).

**10'u engelleyen kusurlar:**
- **Araç başına iki ad.** app.js:77-91 `MODS` dizisinde her aracın sunucu adı (`ad`) ve menü adı (`menu`) ayrı: sekans "Sekans Yazarı" / "Mesaj Sekansı", briefing "Toplantı Briefingi" / "Toplantı Hazırlığı", fireflies "Toplantı Analizi" / "Görüşme Analizi", takip "Rakip Takip" / "Rakip Radarı". Arayüz `mad()` ile tutarlı, ama sunucudan gelen metinler (e-posta, geçmiş başlığı, hata metni) eski adı taşıyabilir. `panel10/PLAN.md` bu maddeyi "backend eski ad" diye açık tutuyor.
- **Plan değişince değişen menü adı.** app.js:1623 `klasorAd = () => (klasorEkip() ? "Ekip klasörü" : "Klasörüm")`; aynı kalıp app.js:1624, 1701, 1807, 1812'de. Kullanıcı plan yükseltince menü öğesinin adı değişiyor; konum aynı kalsa da aranan ad kayboluyor.
- **Hata sayfasında sabit ad.** app.js:937 `nav("klasor", "Klasörüm", "folder")` ve app.js:952 civarında bar başlığı; ekip planında asıl menü "Ekip klasörü" derken hata ekranı "Klasörüm" diyor (`hata-ben__1440`).
- **Tek öğeli grup.** "Yönetici" grubunda yalnız "Yönetim" var (app.js:855-924 kabuk). Tek öğe için grup başlığı gereksiz bir okuma satırı.
- **Plan bilgisi üç yerde.** Üst bar plan çipi ("Deneme · N gün"), kenar plan kutusu ("Deneme (14 gün) / Denemede 9 gün kaldı") ve Genel bakış KPI satırı aynı bilgiyi veriyor (`pro-admin__panel__1440`, `deneme__rakip__1440`).

**Bu turda düzelen:** "Özel AI" adı kalktı (kodda geçmiyor). Kırıntı her sayfada aynı konumda, "Panel" kökü bağlantı oldu. Kilitli araçlarda menüde kilit simgesi var (app.js:839-846 `rozet()`).

**Kalan:** Tek ad sözlüğünü sunucuya da taşımak (veya sunucu metnini istemcide `mad()` ile yeniden adlandırmak); klasör için plandan bağımsız tek ad ("Klasör", ekip planında alt başlıkla "ekip"); Yönetim'i Hesap grubuna almak veya grubu başlıksız bırakmak; plan bilgisini tek kaynağa indirmek.

**Çaba:** M (istemci tarafı S; sunucu adları ayrı iş, form-worker yayını gerektirir).

### 2. Ekran verimliliği / yoğunluk — 7 → 7,5 (hedef 10)

**Şu an:** Tutarlı kontrol yükseklikleri (40 / 32), 24/20/16/14/13/12 ölçeği, 1280 üstünde 64 px dar ray. Genel bakış koyu temada dengeli.

**10'u engelleyen kusurlar:**
- `rakip-sonuc__1440`: sağ sütunun altında geniş boş alan; sol form uzun, sağ sonuç kısa.
- `seo-sonuc__1440`: "Yeni çalışma" düğmesi kendi satırında tek başına (app.js:1352 `btn-g btn-s`); bulgular y≈660'tan başlıyor, ekranın üst yarısı form ve başlık.
- `fireflies-sonuc__1440`: "Yeni çalışma" sağda yalnız.
- `briefing-sonuc__1440`: "Kişi skoru" tek kartla bir satırı kaplıyor.
- `sekans-hata__1440`: hata kartı sağ üstte, sağ sütunun geri kalanı boş.
- `pro-admin__hesap__1440__elle-koyu`: sayfa yüksekliği ~2130 px; "Şirket" ve "Firma adı" iki ayrı alan.
- `giris__giris__1440`: sağda geniş boş alan.
- `pro-admin__panel__390` (koyu): araç kartları ~480 px dikey yer tutuyor.

**Bu turda düzelen:** Dar ray modu (1280 üstü "[" ile), Fireflies istatistikleri 20 px kalın.

**Kalan:** Sonuç düzeninde (app.js:1419 yorumunda tarif edilen) "Yeni çalışma"yı sonuç başlığının eylem satırına almak; sonuç varken formu daraltılabilir özet satırına indirmek (form sticky, sonuç tam yükseklik); Kişi skorunu üst istatistik şeridine katmak; hesap sayfasını sekmeli alt bölümlere bölmek ve şirket alanını tekilleştirmek.

**Çaba:** M.

### 3. Üst bar – sol menü uyumu — 8 → 8,5 (hedef 10)

**Şu an:** Rota değişince odak `bar-t`ye gidiyor; dar ray + ipucu (`menu-dar-ipucu__1440`) çalışıyor; ≤860'ta çekmece. Üst barda kırıntı, sayfa adı, işler, plan çipi, "Yeni" menüsü (app.js:859), kullanıcı menüsü (tema seçimi app.js:863).

**10'u engelleyen kusurlar:**
- **Çift başlık:** Genel bakışta bar "Genel bakış", içerikte h2 "Merhaba, Deniz" (`ph()` yalnız panelde h2 basıyor; `pro-admin__panel__1440`).
- **"Yeni" menüsü her sayfada.** Araç sayfasının içinde zaten form varken üst bardaki "Yeni çalışma" ikinci bir giriş noktası; kilitli öğeler `#/fiyatlar`a gidiyor.
- **Plan çipi + kenar plan kutusu** aynı ekranda iki kez (bkz. 1).
- **Çekmecede etkin öğe:** `menu-acik__390` (koyu) "Genel bakış" amber çerçeveli; odak halkasıyla karışıyor. WCAG 2.4.7 odak göstergesinin ayırt edilebilir olmasını ister: https://www.w3.org/WAI/WCAG22/Understanding/focus-visible

**Bu turda düzelen:** Daraltılmış menü üç kırılımda (≥1280 ray, 861–1279 ray + ipucu, ≤860 çekmece); ray modunda plan çipi üst bara çıkıyor.

**Kalan:** Panelde bar başlığını "Merhaba, Deniz" yapıp h2'yi kaldırmak (veya h2'yi görsel olarak gizli tutmak); "Yeni" menüsünü yalnız Genel bakış ve klasörde göstermek; etkin öğe için dolgu (`--surface-3`) + sol amber çizgi, çerçeve yok.

**Çaba:** S.

### 4. Boş / yükleniyor / hata durumları — 7,5 → 8 (hedef 10)

**Şu an:** Hata sayfası kabuğu koruyor, hata kodu (`hataRef()` → `SC-YYAAGG-SSDD`) ve Destek bağlantısı veriyor (`hata-ben__1440`). Hesap geçmişi yüklenemezse yerel son çalışmalar + "tekrar" (app.js:453). "Son çalışmalar" boşken "Yeni çalışma" düğmesi (app.js:457). Ham hata gösterilmiyor (`trErr()`, app.js:1344).

**10'u engelleyen kusurlar:**
- `sekans-hata__1440`: hata sonrası form boş geliyor, alan düzeyinde vurgu yok; kullanıcı girdisini yeniden yazmak zorunda. WCAG 3.3.1 hatanın metinle tanımlanmasını, 3.3.3 düzeltme önerisini ister: https://www.w3.org/WAI/WCAG22/Understanding/error-suggestion
- `takip-hata__1440`: ikinci firmada "Tamamlanamadı" rozeti "Haftalık" rozetinin yerine geçiyor; iki bilgi tek yuvada.
- `yukle-panel__1440__elle-koyu`: iskelet yalnız "Son çalışmalar"da, KPI'lar hazır çiziliyor (veri sonradan değişirse sıçrama riski; CLS ≤ 0,1 hedefi: https://web.dev/articles/vitals).
- `deneme__rakip__1440`: kilitli araçta sağ boş durum hâlâ "Rakip analiziniz burada görünecek" diyor; kilit notu formun altında.
- `bitti__rakip__1440__koyu__menu-dar`: süre dolmuşken form doldurulabiliyor; gönderim sonunda reddediliyor.
- `hata-ben__1440`: kırıntı yalnız "Panel /"; nav "Klasörüm" sabit ve Yönetim bağlantısı yok (app.js:918-960).

**Bu turda düzelen:** Hata sayfası artık kabuk içinde, kodlu ve destek bağlantılı; takip hata bandı iyi.

**Kalan:** Gönderilen değerleri saklayıp hata sonrası formu geri doldurmak, sunucu hangi alanı reddettiyse `aria-invalid` + alan altı mesaj; rozet yuvalarını ayırmak (durum rozeti ve sıklık rozeti ayrı); KPI iskeleti; kilitli/süresi dolmuş araçta formu `inert` yapıp boş durumu "Bu araç planınızda yok · Planları gör" ile değiştirmek.

**Çaba:** M.

### 5. Görevi tamamlama kolaylığı — 7,5 → 7,5 (hedef 10)

**Şu an:** Araç → form → sonuç akışı net; CSV / HTML indirme (app.js:2665), klasöre kaydet, paylaş.

**10'u engelleyen kusurlar:**
- **Geçmiş sonuç formu doldurmuyor.** `seo-sonuc__1440`: geçmişteki URL ile rapordaki URL farklı görünüyor; `briefing-sonuc__1440` form boş. Kullanıcı "aynısını tekrar çalıştır" diyemiyor.
- **Kilitli form doldurulabiliyor** (bkz. 4); emek boşa gidiyor.
- **Plan değişimi self-servis değil.** app.js:2907 "Plan değiştirmek için bize yazın"; `fiyatlar__1440` "Plan değişikliği iste".
- **Hak maliyeti görünmüyor.** `panel10/PLAN.md`: "1 hak" bilgisi gönder düğmesinin yanında yok.
- **Örnek çıktı önizlemesi yok** (aynı listede açık). İlk kez gelen kullanıcı ne alacağını görmüyor.
- **Form taslağı yok:** sayfa değişince yazılan kaybolur.

**Bu turda düzelen:** Kilitli araçta menü kilit simgesi; süre doldu bandı + "Plan seç".

**Kalan:** Geçmiş kaydından formu doldur + "Bu girdilerle yeniden çalıştır"; gönder düğmesine "1 hak · kalan N" alt metni; sessionStorage form taslağı; araç boş durumunda statik örnek çıktı; iyzico abonelik canlı olunca plan değişimini doğrudan ödeme akışına bağlamak.

**Çaba:** M (plan değişimi L; ödeme tarafına bağlı).

---

## Görsel

### 6. Görsel hiyerarşi — 7,5 → 7,5 (hedef 10)

**Şu an:** Kartlar, başlık ölçeği, amber birincil düğme düzeni oturmuş. Briefing profil bandı iyi.

**10'u engelleyen kusurlar:**
- `rakip-sonuc__1440`: geçmiş sonuç gösterilirken birincil düğme hâlâ "Analizi başlat" (app.js:1390 `btn-p btn-w`); ekranın asıl içeriği sonuç, ama göz formun düğmesine gidiyor.
- `seo-sonuc__1440`: bulgular y≈660'tan başlıyor; 1440×900 ekranda ilk görünür alanın yarısı.
- `pro-admin__panel__1440`: çift başlık (bkz. 3) ve plan kutusu KPI ile yarışıyor.
- `fireflies-sonuc__1440`: devre dışı "Seçili toplantıyı analiz et" düz gri blok; tıklanabilir düğme gibi duruyor ama neden kapalı olduğu yazmıyor.
- `pro-admin__hesap__1440__elle-koyu`: "Planları gör" havada; koyu temada "Planı yükselt" öne çıkmıyor.

**Kalan:** Sonuç varken form düğmesini `btn-g`ye düşürmek, sonuç başlığında birincil eylemi (Kaydet / İndir) amber yapmak; devre dışı düğmeye neden metni (`aria-describedby`); sonuç ekranında form özetini tek satıra indirmek.

**Çaba:** S–M.

### 7. Tipografi — 7 → 8,5 (hedef 10)

**Şu an:** Inter 400/500/600 + Inter Tight 700, woff2, latin + latin-ext (Türkçe karakter tamam), yerel dosya; `inter-400-latin.woff2` önyükleniyor (index.html:15). Gövde `tabular-nums` (app.css:83), sayısal sütunlar sağa hizalı (app.css:1182). Ölçek 24/20/16/14/13/12.

**10'u engelleyen kusurlar:**
- `briefing-sonuc__1440`: üstte 20 px istatistik, alt şeritte ~14 px istatistik; aynı tür veri için iki ölçek.
- `admin-kul__390`: "21 · R 2 · S 9 · SEO 3 · B 6 · F 1" kısaltmaları tipografik değil içerik sorunu ama okunurluğu düşürüyor.
- Yalnız 400 önyükleniyor; 600 ve Inter Tight 700 ilk boyamada yedek fonttan geçebilir (görüntülerde fark yok, ölçülmedi).

**Bu turda düzelen:** Font ailesi ve ağırlıkları, tek ölçek, sayısal hizalama, Fireflies 20 px kalın değerler.

**Kalan:** Tek istatistik bileşeni (`.stat` 20/600, etiket 12) ve briefing alt şeridini ona bağlamak; başlık fontunu (Inter Tight 700) da önyüklemek; yönetim kısaltmalarını ikon + tam ad ipucu ile değiştirmek.

**Çaba:** S.

### 8. Renk ve tema kalitesi — 8 → 8,5 (hedef 10)

**Şu an:** Mor → amber geçişi tamam. Belirteçler (app.css:30-31, 51, 68): açıkta `--acc:#ffb71b`, `--acc-text:#8a5700`, `--acc-mark:#b07400`; koyuda üçü de `#ffb71b`. Dolgu üstü metin `--acc-ink:#1f1600`. 47 renk çifti ölçüldü, AA ihlali 0 (bu tur). Açık / Koyu / Sistem + elle seçim (`sc_tema`, boot.js) çalışıyor (`pro-admin__hesap__1440__elle-koyu`).

**10'u engelleyen kusurlar:**
- `fireflies-sonuc__1440`: konuşma oranı çubukları koyu `--acc-mark` (#b07400), araç ölçerleri `--acc` (#ffb71b); aynı ekranda iki amber, biri "kirli" görünüyor.
- Koyu temada "Planı yükselt" öne çıkmıyor (`pro-admin__hesap__1440__elle-koyu`).
- `menu-acik__390` (koyu): etkin öğe çerçevesi odakla karışıyor (bkz. 3).
- `bitti__rakip…koyu`: kırmızı süre bandı + amber "Plan seç" + kırmızı "Süre doldu" çipi; üç vurgu aynı alanda.
- Yüksek kontrast / `forced-colors` modu test edilmedi (`panel10/PLAN.md`).

**Kalan:** Grafik çubuklarında açık temada da `--acc` dolgu + 1 px `--acc-mark` kenar (WCAG 1.4.11 grafik öğelerde 3:1 ister, kenar bunu sağlar: https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast); koyu temada yükselt düğmesini dolu amber yapmak; `@media (forced-colors:active)` için odak ve düğme kenarları.

**Çaba:** S.

### 9. Tutarlılık — 7 → 7,5 (hedef 10)

**10'u engelleyen kusurlar:**
- `errorPage()` (app.js:926-960) kabuk menüsünü kopyalıyor; ana kabuktaki `klasorAd()` (app.js:880) yerine sabit "Klasörüm" (app.js:937). İki kopya ayrışmaya başladı.
- `fiyatlar__1440`: "Mevcut plan" rozeti (app.js:2895) + "Mevcut planınız" düğmesi (app.js:2891-2892) aynı kartta.
- `fiyatlar__1440`: SSS ~800 px genişlikte, ızgara ekseni dışında.
- Sonuç ekranlarında "Yeni çalışma" bazen sağda, bazen kendi satırında (SEO, Fireflies).
- İki istatistik ölçeği (Briefing), iki amber tonu (Fireflies).
- Hata metinlerinde "tamamlanamadı" (app.js:1344) ile takipteki "Tamamlanamadı" rozeti farklı bileşenler.

**Bu turda düzelen:** Tek ad sözlüğü `mad()` arayüzde; tema, font, vurgu tek kaynaktan.

**Kalan:** Menüyü tek `navHtml(ctx)` fonksiyonundan üretmek (kabuk + hata sayfası); fiyat kartında tek "Mevcut plan" göstergesi; SSS'yi ana ızgaraya hizalamak; sonuç başlığı eylem satırı bileşeni.

**Çaba:** M.

### 10. Güncel / premium his — 7 → 7,5 (hedef 10)

**10'u engelleyen kusurlar:**
- `giris__giris__1440`: düz 6 kartlı ızgara, ürün görseli yok; sağ taraf boş.
- Komut paleti (⌘K) yok (`panel10/PLAN.md`); 10+ araçlı bir panelde hızlı geçiş beklenen bir kalıp.
- Örnek çıktı yok; ilk izlenim boş form.
- Disabled düğmeler düz gri blok (Fireflies).
- Hesap sayfasında kesik metinler (bkz. 13) bitmemiş his veriyor.

**Bu turda düzelen:** Inter, amber, koyu tema kalitesi, dar ray + ipucu, hata sayfası.

**Kalan:** Giriş ekranına gerçek ürün ekran görüntüsü (yerel dosya, `<img>`; CSP'ye uygun); ⌘K paleti (APG combobox kalıbı: https://www.w3.org/WAI/ARIA/apg/patterns/combobox/); araç boş durumuna örnek sonuç kartı.

**Çaba:** M (⌘K tek başına M).

---

## Teknik

### 11. Mobil 390 px — 8 → 8 (hedef 10)

**Şu an:** ≤860 çekmece; "+" ve avatar düzgün; 560 px altında 8 ayrı kural (app.css `@media (max-width:560px)` × 8); `pointer:coarse` için büyütme (× 2).

**10'u engelleyen kusurlar:**
- Alt sekme çubuğu yok (`panel10/PLAN.md`); en sık 4 hedef (Genel bakış, araçlar, Klasör, Hesap) her seferinde çekmece açmayı gerektiriyor.
- `sekans-sonuc__390`, `rakip-sonuc__390`: eylem düğmeleri 3 satıra kırılıyor; klasör ve paylaş kutusu uzun.
- `admin-kul__390`: tablolar kart görünümüne geçmiyor; kısaltmalar ve kesik yer tutucu.
- `pro-admin__panel__390`: araç kartları ~480 px.
- iOS Safari test edilmedi.

**Kalan:** 390'da alt sekme çubuğu (4 öğe + "Daha fazla"; dokunma hedefi Material 48 dp https://m3.material.io/foundations/designing/structure, Apple HIG 44 pt https://developer.apple.com/design/human-interface-guidelines/accessibility); sonuç eylemlerini birincil + "Diğer" menüsüne indirmek; yönetim tablolarını `<dl>` kartlarına çevirmek; araç kartlarını 2 sütunlu kompakt listeye almak.

**Çaba:** M (yönetim kartları ayrıca M).

### 12. Kontrast / odak / klavye — 8,5 → 9 (hedef 10)

**Şu an:** 47 çiftte AA ihlali 0; odak halkası açıkta `--focus:#8a5700`, koyuda `#ffb71b`; dar ray ipuçları klavyeyle açılıyor (`menu-dar-ipucu__1440`); rota değişiminde odak `bar-t`ye; "[" kısayolu; `prefers-reduced-motion` 4 blok.

**10'u engelleyen kusurlar:**
- `giris__giris__1440`: KVKK / Gizlilik / Çerez bağlantıları küçük metin; WCAG 2.5.8 en az 24×24 CSS px hedef ister (satır içi metin istisnası var, ama altbilgi bağlantı listesi satır içi sayılmaz): https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum
- Ekran okuyucu (VoiceOver/NVDA), Firefox, yüksek kontrast testi yok (`panel10/PLAN.md`).
- Hesap alt menü sekmeleri yatay kayıyor; APG sekme kalıbında ok tuşu gezinmesi beklenir, uygulanıp uygulanmadığı bu turda doğrulanmadı: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
- Çekmece etkin öğesi odak halkasına benziyor (bkz. 3).
- Yapışkan üst bar altında odaklanan öğenin gizlenmediği (WCAG 2.4.11) doğrulanmadı: https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum

**Kalan:** Altbilgi bağlantılarına `min-block-size:24px` + boşluk; `scroll-padding-top` = bar yüksekliği; VoiceOver turu (giriş → araç → sonuç → klasör); `forced-colors` blokları.

**Çaba:** S (test turu M).

### 13. Taşma ve kırılmalar — 8 → 8 (hedef 10)

**Şu an:** P4 taşma görüntüleri alındı, konsol hatası 0.

**10'u engelleyen kusurlar:**
- `pro-admin__hesap__1440__elle-koyu`: "Katıldı: 15 Kasım 2…" (app.js:1868), "14 gün geç…", paylaşılan çıktı başlıkları "Kuzeyç…", "Melte…", "Rakip An…", web alanı "https://www.kuzeycam.exa". 1440 genişlikte kesilme, yer olduğu hâlde.
- `admin-kul__390`: yer tutucu "Ara: e-posta, ad, s" (app.js:3574 "Ara: e-posta, ad, şirket, durum"); sekme şeridi "E-p" kesik.
- `hesap__390`: alt menü sekmeleri yatay kayıyor, "Plan ve kullanım" kesik, kaydırma ipucu (soluklaşma) yok.
- `sekans-sonuc__390`: düğmeler 3 satır.
- WCAG 1.4.10 320 CSS px'te iki yönlü kaydırma olmadan içerik ister; 320 testi yok: https://www.w3.org/WAI/WCAG22/Understanding/reflow

**Kalan:** Satır ögelerinde `min-width:0` + iki satıra izin (`-webkit-line-clamp:2`) ve tam metin `title`; tarih biçimini kısaltmak (`15.11.2026`); yer tutucuyu "Ara" + ayrı yardım metni; sekme şeridinde kenar soluklaşma maskesi (CSS `mask-image`, satır içi stil gerektirmez); 320 px görüntü turu.

**Çaba:** S–M.

### 14. Bakım kolaylığı — 7,5 → 7,5 (hedef 10)

**Şu an:** Derleme aracı yok, tek `app.js` (3938 satır, 306 KB), tek `app.css` (1424 satır, 104 KB). Belirteçler app.css başında; `!important` 8 → 6.

**10'u engelleyen kusurlar:**
- Tek dosya: her değişiklik 306 KB'lık dosyada çakışma riski; şeritler aynı anda düzenliyor (bu raporun konusu olan dosya şu an da düzenleniyor).
- 22 `innerHTML` ataması; her biri `esc()` disiplinine bağlı. CSP `script-src 'self'` satır içi betiği engeller ama HTML enjeksiyonunu engellemez.
- `errorPage()` menü kopyası (app.js:926-960).
- İki ad sistemi (`ad` / `menu`) + `AD_EK` + `planAdi()`.
- 6 `!important`.
- 15+ farklı `@media` koşulu (560, 860, 861–1279, 1023/1024, 1279/1280, yükseklik 760/860); kırılım belirteçleri tek yerde değil.

**Kalan:** ES modüllerine bölmek (derleme aracı gerekmez; `<script type="module">` + `import`): `core/` (durum, api, esc), `shell.js`, `araclar/<arac>.js`, `admin.js`, `fiyat.js`; menüyü tek fonksiyondan üretmek; `innerHTML`'i `html\`\`` etiketli şablon + otomatik `esc` yardımcısına toplamak; kırılımları 3 değere indirmek (560 / 860 / 1280).

**Çaba:** L.

### 15. Performans izlenimi — 7,5 → 7,5 (hedef 10)

**Şu an:** `performance.mark("panel-hazir")` (app.js:589); supabase-js `modulepreload` (index.html:13); Inter 400 önyükleme (index.html:15); yükleme iskeleti "Son çalışmalar"da.

**10'u engelleyen kusurlar:**
- 306 KB JS + 104 KB CSS ilk yüklemede tamamı; yönetim (app.js:3574 civarı) ve fiyat ekranları her kullanıcıya iniyor.
- Küçültme yok (derleme aracı yok kuralı; ancak elle küçültülmüş kopya da yok).
- `panel-hazir` işareti var ama toplanmıyor: RUM yok, Lighthouse çalıştırılmadı (`panel10/PLAN.md`). web.dev eşikleri LCP ≤ 2,5 sn, INP ≤ 200 ms, CLS ≤ 0,1: https://web.dev/articles/vitals
- KPI iskeleti yok (CLS riski, bkz. 4).

**Kalan:** Yönetim, fiyat ve her aracı dinamik `import()` ile ayırmak (derleme aracı gerekmez); `panel-hazir` + `PerformanceObserver` (LCP/INP/CLS) değerlerini kendi uç noktasına göndermek (dış servis yok); CF yayınında Brotli sıkıştırma zaten var mı diye yanıt başlığını kontrol etmek; Inter Tight 700 önyükleme.

**Çaba:** M (modül bölme 14 ile birlikte yapılırsa ek maliyet küçük).

---

## Bu turda düzelenler (toplu)

1. Mor vurgu → `#ffb71b` amber, dolgu üstünde koyu metin; 47 çiftte AA ihlali 0.
2. Inter + Inter Tight, yerel woff2, latin-ext (Türkçe).
3. Elle tema seçimi (Açık / Koyu / Sistem), OS açıkken elle koyu doğrulandı.
4. Daraltılmış menü: 64 px ray, ipucu, "[" kısayolu, çekmece.
5. Hata sayfası kabuğu koruyor; `SC-YYAAGG-SSDD` kodu + Destek.
6. Fireflies istatistikleri 20 px kalın.
7. "Özel AI" adı kalktı; `mad()` tek sözlük arayüzde.
8. Kilitli araçta menüde kilit simgesi; menü rozeti öğe başına en çok bir.
9. Taşma görüntü turu, konsol hatası 0; `!important` 8 → 6.

---

## Öncelik sırası (puan / çaba oranına göre)

Sıralama ölçütü: kaç ölçütü birden yükselttiği, kullanıcının her gün gördüğü ekranda olup olmadığı ve çabası.

| Sıra | İş | Etkilediği ölçütler | Çaba |
|---|---|---|---|
| 1 | Genel bakışta çift başlığı kaldır; plan bilgisini tek yere indir (kenar kutusu veya çip) | 1, 3, 6 | S |
| 2 | Hata sayfası menüsünü ana kabukla tek fonksiyondan üret; klasör adını plandan bağımsız yap | 1, 4, 9, 14 | S–M |
| 3 | Sonuç ekranı düzeni: "Yeni çalışma"yı sonuç başlığı eylem satırına al, sonuç varken form düğmesini ikincile düşür, formu özet satırına indir, Kişi skorunu üst şeride kat | 2, 6, 9 | M |
| 4 | Geçmiş kaydından formu doldur + "Bu girdilerle yeniden çalıştır"; hata sonrası girdileri geri yükle + alan vurgusu | 4, 5 | M |
| 5 | Kilitli / süresi dolmuş araçta formu `inert` yap, boş durumu "planınızda yok" kartıyla değiştir | 4, 5, 6 | S |
| 6 | Hesap sayfası kesilmeleri, yönetim yer tutucu / sekme, sekme şeridi soluklaşma ipucu | 13, 10, 2 | S–M |
| 7 | İki amber tonunu birleştir, tek istatistik bileşeni, koyu temada yükselt düğmesi, çekmece etkin öğesi | 7, 8, 9 | S |
| 8 | 390 px alt sekme çubuğu + sonuç eylemlerini "Diğer" menüsüne topla | 11, 13 | M |
| 9 | Gönder düğmesinde "1 hak · kalan N"; araç boş durumunda örnek çıktı | 5, 10 | S–M |
| 10 | Giriş altbilgi hedefleri 24 px, `scroll-padding-top`, `forced-colors`; VoiceOver + Firefox + 320 px turu | 12, 13 | S + M test |
| 11 | Fiyat sayfası: tek "Mevcut plan" göstergesi, SSS ızgaraya; iyzico canlı olunca self-servis plan değişimi | 5, 9 | S (+ L ödeme) |
| 12 | Giriş ekranına ürün görseli; ⌘K paleti | 10 | M |
| 13 | ES modüllerine bölme + dinamik `import()`; `html\`\`` yardımcısı; kırılımları 3 değere indir | 14, 15 | L |
| 14 | `panel-hazir` + Web Vitals değerlerini kendi uç noktasına topla; Lighthouse çalıştır | 15 | M |
| 15 | Sunucu tarafı araç adlarını menü adlarıyla eşitle (form-worker yayını) | 1, 9 | M |

**Beklenen etki:** 1–7 (çoğu S, toplam 3–4 gün) UX ve görsel ölçütleri 8,5–9 bandına taşır. 8–12 mobil, erişilebilirlik ve premium his ölçütlerini 9'a getirir. 13–14 olmadan bakım ve performans 8'in üstüne çıkmaz; 10'a en yakın sonuç için modül bölme ve gerçek ölçüm (RUM + Lighthouse) şart. Ölçülmeden verilen her performans puanı tahmin olarak kalır.

**Test edilmemiş alanlar (puanı sınırlayan bilinmeyenler):** iOS Safari, Firefox, VoiceOver/NVDA, Windows yüksek kontrast, 320 px yeniden akış, gerçek kullanıcı Web Vitals.
