# Yargıç rehberi: bir paneli 15 ölçütle puanlama

Sürüm 1.3.0 · 06.12.2026 (Tur 1 #12: kanıt kuralı tekleştirildi, bantlar ve iki yargıç protokolü eklendi · Tur 2 #1/#2/#9/#10: bantlar 5/3/1, ikili engelleyiciler E1/E2, İnceleme soruları STANDART'ta, §0 eşleme tablosu, K6 → `--ad-tablosu` · Tur 3 #3/#4/#5/#6/#11: işaretsiz birincil = E1, CSP sınanmadı = kanıt yok, K3 `--uygulama` (= `--dil tr`), #6 kanıtı sayfa-denetim, #10 bantları tam tablo)

Bu belge, bir panelin (Sales, SMC, CRM, SDR, Brand Corner, Copilot ya da kitin kendi örneği) [STANDART.md](STANDART.md)'ye göre nasıl puanlanacağını anlatır. Puanlayan kişi de olabilir, ajan da olabilir.

Amaç, aynı ekranı iki farklı yargıcın ±1 puan içinde puanlamasıdır. Bunun için tek bir kanıt kuralı vardır: **kanıtı olmayan koşul eksik koşuldur** ("kanıt yok = eksik"). Puan, eksik koşul sayısından §1 basamaklarıyla çıkar; ayrı bir "kanıtsız tavan" yoktur.

---

## 1. Puan basamakları

| Puan | Koşul |
|---|---|
| **10** | Ölçütün bütün koşulları karşılanmış. Her koşulun kanıtı rapora eklenmiş. |
| **9** | Kritik olmayan (★ taşımayan) tek bir koşul eksik. Kanıt var. |
| **8** | İki ya da üç koşul eksik, ya da ★ koşullardan biri eksik. |
| **7** | Dört ya da daha çok koşul eksik. §0 kısıtı bozuksa bütün teknik ölçütlerin tavanı da 7'dir. |
| **5** | ★ koşulların yarısından fazlası eksik, ya da ikili engelleyicilerden biri (E1, E2) var. |
| **3** | ★ koşulların hepsi eksik (kanıtsız olanlar dahil). |
| **1** | Ölçüt için hiçbir kanıt yok. |

Bantlar üstten aşağı uygulanır; birden çok satır tutuyorsa en düşük puan geçerlidir. Puan her zaman tablodaki sayılardan biridir (10, 9, 8, 7, 5, 3, 1); 6, 4 ve 2 verilmez. Tur 2 #1 gerekçesi: "amacı karşılanmıyor" gibi yoruma açık satır kaldırıldı; yerine ikili, araçla ya da tek soruyla denetlenen engelleyiciler kondu.

Örnekler:
- 3 ★'lı bir ölçütte iki ★ kanıtsız → "yarısından fazlası eksik" → **5**.
- 3 ★'lı bir ölçütte bir ★ ve iki düz koşul eksik → ★ biri eksik (8) ve üç koşul eksik (8) → **8**.
- Bütün koşullar karşılanmış ama 390 px'te birincil eylem kapalı bir menünün içinde (E1) → **5**.

**İkili engelleyiciler** (ölçütün öbür koşullarından bağımsız; biri bile varsa ilgili ölçüt en çok 5):

| Kod | Cümle | Ölçüt | Kanıt |
|---|---|---|---|
| E1 | 390 px'te birincil eylem (`[data-ck-birincil]`) erişilemez: gizli, boyutu 0 ya da kapalı bir menünün içinde. **İşaretsiz birincil de E1'dir** (Tur 3 #3): sayfada `[data-ck-birincil]` yoksa E1 ölçülmemiştir ve ölçülmeyen engelleyici "var" sayılır | #11 (ayrıca #2'nin ★ "birincil eylem ilk ekranda" satırı eksik sayılır) | sayfa-denetim `--uygulama` ile `kabuk` (< 600 px'te gizliyse HATA; işaret yoksa her genişlikte HATA). `--uygulama` olmadan alınan "işaret yok" uyarısı kanıt sayılmaz |
| E2 | Ana görev yalnız Tab/Shift+Tab/Enter/Space/Esc/oklarla, fare dokunmadan baştan sona bitirilemez | #5 ve #12 | Elle Tab turu: tuş sırası + son ekran görüntüsü (sayfa-denetim `klavye` yardımcı kanıttır, yerine geçmez) |

Ek kurallar:

- **Kanıt yok = eksik.** "Bence iyi" kanıt değildir. Kanıt şunlardan biridir: ekran görüntüsü, araç çıktısı, ölçüm tablosu ya da kodun dosya:satır alıntısı. Kanıtı olmayan koşul eksik sayılır ve puan §1 basamaklarından çıkar.
- **Araç kipleri.** `lint.mjs --gecis` çıktısı ("GEÇİŞ KİPİ" başlıklı) kanıt sayılmaz; #9 ve #14 için `--uygulama` çıktısı gerekir (`--uygulama` `--dil tr`'yi açar; Türkçe olmayan bir panel `--dil <kod>` verir, §0 Türkçe satırı o zaman "uygulanmaz" yazılır). sayfa-denetim'de `--tema-testi-yok` ile alınan çıktıda tema 3 adım kanıt değildir; "CSP sınanmadı" uyarısı (sayfa `file://` ya da CSP başlığı yok) §0 CSP satırı için kanıt yok demektir (Tur 3 #4): CSP başlığıyla sunulan adreste yeniden koşulur. #11'de 10 için `sayfa-denetim --kati` çıktısı zorunludur (kaba işaretçide 44 px altı hedef hata). #15 için `--performans --tekrar 5` çıktısı gerekir.
- **İzinler.** Uygulamadaki her `lint-izin` lint raporunda listelenir. Bir kuralda 2'den fazla izin varsa (`izin-cok` uyarısı) ilgili ölçüt (#9 ya da #14) 10 alamaz. `ham-hata` izni yalnız gerekçe yorumuyla geçerlidir; gerekçesiz izin §0'ı bozar.
- **§0 tavanı.** [STANDART §0](STANDART.md#0-değişmez-kısıtlar-her-sistem-her-ekran) kısıtlarından biri bozuksa (satır içi betik ya da stil, dış font, `confirm()`, ham hata, tema seçeneği eksik) teknik ölçütlerin (#11–15) hepsi en çok 7 alır. UX ve görsel ölçütler bundan etkilenmez.
- **Premium ölçütü (#10)** koşul tablosuyla değil, 12 maddelik kontrol listesiyle puanlanır (Tur 3 #11; STANDART "Puanlama" ile aynı tablo):

  | Karşılanan madde | 12 | 10–11 | 8–9 | 6–7 | 4–5 | 2–3 | 0–1 |
  |---|---|---|---|---|---|---|---|
  | Puan | 10 | 9 | 8 | 7 | 5 | 3 | 1 |

  Kanıtı olmayan madde karşılanmamış sayılır.
- **Yuvarlama yok.** Puanlar tam sayıdır. "9,5" yazılmaz. Arada kalınca alttaki puan verilir ve eksik koşul yazılır.
- **Toplam puan** 15 ölçütün aritmetik ortalamasıdır (bir ondalık). Ayrıca alan ortalamaları verilir: UX (#1–5), Görsel (#6–10), Teknik (#11–15). "10'a en yakın" hedefi, **en düşük ölçütün** en az 9 olmasıdır. Ortalama 9,6 olsa da tek bir 7 varsa panel hazır sayılmaz.

---

## 2. Kanıt paketi (puanlamadan önce toplanır)

Yargıç önce kanıtları toplar, sonra puanlar. Paketteki eksik kanıt, ona bağlı koşulları "kanıt yok = eksik" yapar.

| # | Kanıt | Nasıl alınır | Hangi ölçütler kullanır |
|---|---|---|---|
| K1 | Ekran görüntüleri: 320, 390, 860, 1280, 1920 px × açık, koyu (10 adet) + 1280 menü ray kipinde | `node kit/panel/kontrol/sayfa-denetim.mjs --chrome <yol> --sayfa <url> --genislik 320,390,860,1280,1920 --tema acik,koyu --cikti <klasör> --ekran` (görüntüler `<klasör>/ekran/` altına) | #2, #3, #6–11, #13 |
| K2 | Durum ekranları, her veri bölgesi için 7 durum: boş-ilk, boş-filtre, yükleniyor (iskelet), hata, kısmi, izin yok, kilitli; ayrıca sunucu 422 sonrası form | `sayfa-denetim --ag-kes` (ağ kapalı; görünür metinde TypeError / Failed to fetch / NetworkError aranır) ve `--sahte-yanit 422,500` (her XHR/fetch verilen kod + işaretli gövdeyle yanıtlanır; işaret ekranda görünürse HATA). Boş/kısmi/izin yok/kilitli durumları için sahte yanıt ya da test hesabı; her biri bir ekran görüntüsü | #4, #5, #10 |
| K3 | lint çıktısı (izin listesi dahil; `--gecis` olmadan; `--uygulama` = `ham-deger`, `dis-adres`, `tema-secici` HATA + `--dil tr`) | `node kit/panel/kontrol/lint.mjs <uygulama klasörü> --uygulama [--izinli <json>]` | §0, #9, #12, #14 |
| K4 | kontrast çıktısı | `node kit/panel/kontrol/kontrast.mjs marka/marka-<ad>.css --ayrinti` | #8, #12 |
| K5 | sayfa-denetim tablosu (tasma, odak, hedef, satir, klavye, grup, kontrast, tipografi, h1, izgara, sure, tema, konsol, cls, kabuk, hiyerarşi, ff, sayı, td, platform, birincil sayısı, dar ekran, CSP, tema 3 adım; seçenekle metin aralığı, yakınlaştırma, geri bildirim) | K1 komutuna `--kati --uygulama --metin-araligi --yakinlastirma 200 --sahte-yanit 500` eklenir; `<klasör>/sayfa-denetim.md` ve `.json` çıktısı; `--hareket` ayrıca; `--tema-testi-yok` verilmişse tema 3 adım "kanıt yok" | #2, #3, #6–9, #11–13, #15 |
| K6 | Ad tablosu: her menü öğesi için menü metni, h1, breadcrumb son öğesi, `document.title` ilk parçası | `node kit/panel/kontrol/sayfa-denetim.mjs --chrome <yol> --sayfa <url> --ad-tablosu --cikti <klasör>` (her `.ck-yan` bağlantısını açar, dört metni tr-TR küçük harfle karşılaştırır, tabloyu yazar; uyuşmayan satır HATA) | #1, #9 |
| K7 | Görev denemesi: panelin 3 ana görevi için tıklama sayısı ve süre | Elle; adım listesi + tıklama sayısı | #5 |
| K8 | Tip ve renk envanteri: kullanılan `fontSize`, `fontWeight`, aile; çizilen metin kontrastı | K5'teki `tipografi` ve `kontrast` satırları (konsol taraması yerine) | #7, #8, #9 |
| K9 | Ağ kaydı: font dosyaları, `preload`, dış istek sayısı | DevTools Network ya da CDP | #7, #10, #15, §0 |
| K10 | Kod alıntıları: token dışı renk, `!important`, tekrar eden bileşen, uygulama CSS'inde `:root` token bloğu | `grep` + dosya:satır | #9, #14 |
| K11 | Performans: LCP ve INP medyanı (5 koşu), uzun görev, JS/CSS kapsamı | `node kit/panel/kontrol/sayfa-denetim.mjs --chrome <yol> --sayfa <url> --performans --tekrar 5 --cikti <klasör>` (protokol STANDART #15) | #14, #15 |

Kanıt dosyaları raporun yanına konur. Rapordaki her puan satırı bir ya da daha çok K numarasına bağlanır.

---

## 3. Ölçüt tablosu (puan kâğıdı)

Ölçütlerin koşulları ve eşikleri STANDART.md'dedir. Burada yalnız her ölçütün ★ koşulları ve hangi kanıtla bakılacağı özetlenir.

| # | Ölçüt | STANDART | ★ koşullar (özet) | Kanıt |
|---|---|---|---|---|
| 1 | Bilgi mimarisi ve menü adları | [§2 #1](STANDART.md#1-bilgi-mimarisi-ve-menü-adları) | Menü = h1 = breadcrumb = title tek ad (`--ad-tablosu` %100) | K6 |
| 2 | Ekran verimliliği ve yoğunluk | [§2 #2](STANDART.md#2-ekran-verimliliği-ve-yoğunluk) | 1280×800'de birincil eylem ve ilk veri satırı ilk ekranda; satırın yarısını doldurmayan tek kart yok | K1 |
| 3 | Üst bar ile sol menü uyumu | [§2 #3](STANDART.md#3-üst-bar-ile-sol-menü-uyumu) | Bar 48 px; logo alanı genişliği = menü genişliği (256 ya da 56, iki kipte) | K1 |
| 4 | Boş, yükleniyor ve hata durumları | [§2 #4](STANDART.md#4-boş-yükleniyor-ve-hata-durumları) | 7 durumlu matris; ham hata 0; hata sonrası form değerleri korunur ve odak ilk hatalı alana gider | K2, K3 |
| 5 | Görevi tamamlama kolaylığı | [§2 #5](STANDART.md#5-görevi-tamamlama-kolaylığı) | Engelleyici E2 yok; ana görev ≤ 3 ekran ya da modal; geri alınabilir işte onay yerine "Geri al" toast'u (eylemli toast kendiliğinden kapanmaz); kilitli özellik `inert` + tek tık yükseltme | K7, K2, K5 |
| 6 | Görsel hiyerarşi | [§2 #6](STANDART.md#6-görsel-hiyerarşi) | Sayfada tek h1; görünür alanda ≤ 1 `.ck-btn--birincil` | K1, K5 (`h1` + `birincil sayısı`; Tur 3 #6: lint DOM'u görmez, K3 bu koşulun kanıtı değildir) |
| 7 | Tipografi | [§2 #7](STANDART.md#7-tipografi) | Boylar ⊆ {12, 13, 14, 16, 20, 24, 32}; form girdisi ≥ 16 px | K8, K9 |
| 8 | Renk ve tema kalitesi | [§2 #8](STANDART.md#8-renk-ve-tema-kalitesi) | Metin ≥ 4.5:1, arayüz ≥ 3:1 (iki temada); yanlış temalı ilk kare 0 | K4, K1 |
| 9 | Tutarlılık | [§2 #9](STANDART.md#9-tutarlılık) | Aynı eylem tek ad (ad sözlüğü); uygulama CSS'inde sabit renk ve sabit z-index 0 | K3, K8, K10 |
| 10 | Güncel / premium his | [§2 #10](STANDART.md#10-güncel--premium-his) | 12 maddelik liste | K1, K2, K9 |
| 11 | Mobil 390 px | [§2 #11](STANDART.md#11-mobil-390-px) | Engelleyici E1 yok (birincil eylem 390'da erişilebilir); 320 ve 390'da belge taşması 0; kaba işaretçide hedef ≥ 44×44 (`--kati` 0 hata); sabit çubuk odağı örtmez | K1, K5 |
| 12 | Kontrast, odak ve klavye | [§2 #12](STANDART.md#12-kontrast-odak-ve-klavye) | Engelleyici E2 yok; 0 AA ihlali; odak halkası her durakta ≥ 2 px ve ≥ 3:1; örtülü odak 0 | K4, K5 |
| 13 | Taşma ve kırılmalar | [§2 #13](STANDART.md#13-taşma-ve-kırılmalar) | 320, 390, 860, 1280, 1920 × iki tema belge taşması 0; kutudan taşan öğe 0 | K1, K5 |
| 14 | Bakım kolaylığı | [§2 #14](STANDART.md#14-bakım-kolaylığı) | Tek token kaynağı (uygulama CSS'inde token bloğu yok); lint `--uygulama` 0 hata | K3, K10 |
| 15 | Performans izlenimi | [§2 #15](STANDART.md#15-performans-izlenimi) | LCP ≤ 2,0 s (lab, Slow 4G); INP: koşu başına en kötü etkileşimin 5 koşu medyanı ≤ 100 ms ve hiçbir koşuda > 200 ms yok; CLS < 0,02 (kit hedefi; "iyi" sınırı 0,1) | K5, K9, K11 |

---

## 4. Yargıç istemleri

Üç alan ayrı yargıçlara verilir. Böylece bir alandaki izlenim öbürünü etkilemez ("hale etkisi"). Her yargıç yalnız kendi ölçütlerini puanlar ve yalnız kanıt paketini görür.

### 4.1 UX yargıcı (#1–5)

```
Rolün: kurumsal panel UX denetçisi. Yalnız ölçüt 1–5'i puanlarsın.
Kaynaklar: kit/panel/STANDART.md §2 "UX" bölümü, §3 durum desenleri, §4 kabuk desenleri.
Kanıtlar: K1 (ekranlar), K2 (7 durum + 422 formu; --ag-kes / --sahte-yanit çıktısı), K6 (--ad-tablosu çıktısı), K7 (görev denemesi + E2 Tab turu).

Her ölçüt için:
1. STANDART'taki koşul tablosunu satır satır geç. Her satıra "karşılandı / eksik / kanıt yok" yaz.
2. "Kanıt yok" olan koşul eksik sayılır. "İnceleme:" satırlarında STANDART'taki soruyu aynen sor; cevap evet/hayır + kanıt.
3. Engelleyici E2'yi (#5) ayrıca işaretle: varsa ölçüt en çok 5.
4. Puanı YARGIC.md §1 basamaklarına göre ver (★ eksikse en çok 8); puan yalnız 10/9/8/7/5/3/1 olabilir.
5. Eksik her koşul için tek cümlelik düzeltme öner ve ilgili dosyayı ya da ekranı adlandır.

Yasak: kanıtta görünmeyen bir şeyi varsaymak; "genel olarak iyi" gibi gerekçe; 9,5 gibi ara puan.
Çıktı: YARGIC.md §5 tablosu biçiminde, yalnız 1–5. satırlar.
```

### 4.2 Görsel yargıç (#6–10)

```
Rolün: ürün tasarımı denetçisi. Yalnız ölçüt 6–10'u puanlarsın.
Kaynaklar: kit/panel/STANDART.md §1 (tip ölçeği, boşluk, köşe, gölge, hareket, renk rolleri), §2 "Görsel".
Kanıtlar: K1 (10 ekran + ray kipi), K2, K4 (kontrast), K8 (tip/renk envanteri), K9 (ağ kaydı).

Her ölçüt için:
1. Koşul tablosunu satır satır geç; ölçülebilir olanları (boy kümesi, ağırlık, kontrast) envanterden doğrula.
2. Açık ve koyu temayı AYRI değerlendir. Koyu tema "renkleri ters çevrilmiş açık tema" ise #8 en çok 8.
3. #10 için 12 maddelik listeyi tek tek işaretle; işaretli madde sayısını yaz.
4. Puanı YARGIC.md §1'e göre ver.

Yasak: zevk yargısı ("modern görünmüyor") tek başına gerekçe olamaz; her eleştiri bir koşula ya da maddeye bağlanır.
Çıktı: YARGIC.md §5 tablosu biçiminde, yalnız 6–10. satırlar + #10 için 12 maddelik liste.
```

### 4.3 Teknik yargıç (#11–15)

```
Rolün: ön yüz erişilebilirlik ve performans denetçisi. Yalnız ölçüt 11–15'i puanlarsın.
Kaynaklar: kit/panel/STANDART.md §0 (değişmez kısıtlar), §1.3, §1.10, §2 "Teknik".
Kanıtlar: K3 (lint), K4 (kontrast), K5 (sayfa-denetim tablosu), K9 (ağ kaydı), K10 (kod alıntıları), K11 (performans izi).

Önce §0'ı aşağıdaki eşleme tablosuyla denetle (YARGIC §4.3 tablosu). Bir satırda hata varsa §0 bozuktur
→ 11–15'in hepsine tavan 7. "GEÇİŞ KİPİ" başlıklı lint çıktısı kanıt değildir; --uygulama çıktısını iste.

Her ölçüt için:
1. Koşul tablosunu satır satır geç; sayısal eşikleri K5 tablosundaki sayılarla karşılaştır.
2. sayfa-denetim "Hata" sütunu 0 değilse ilgili ölçüt en çok 8. #11'de --kati koşusu yoksa hedef koşulu "kanıt yok".
   #15'te --performans koşusu yoksa LCP/INP "kanıt yok"; Lighthouse ya da DevTools izi protokol uyuşursa kabul edilir.
3. Puanı YARGIC.md §1'e göre ver.

Yasak: aracın ölçmediği bir eşiği "geçti" saymak; ölçüm yoksa "kanıt yok" yaz.
Çıktı: YARGIC.md §5 tablosu biçiminde, yalnız 11–15. satırlar + §0 durumu (bozuk / sağlam) + bozuksa satır adı.
```

**§0 eşleme tablosu** (Tur 2 #9: STANDART §0'ın her satırı tek bir denetime bağlanır; satır sırası STANDART §0 ile aynı):

| STANDART §0 satırı | Bozuk sayılır, eğer… | Kanıt |
|---|---|---|
| CSP `script-src 'self'` | lint `satir-ici-betik`, `satir-ici-olay` ya da `dinamik-betik` hata; sayfa-denetim CSP satırında `securitypolicyviolation` HATA. "CSP sınanmadı" = kanıt yok (Tur 3 #4) | K3, K5 |
| `style=` / `<style>` / `el.style` yok | lint `satir-ici-stil`, `style-etiketi` ya da `stil-yazimi` hata | K3 |
| Dış CDN ve dış font yok | lint `dis-kaynak`, `dis-istek` ya da `dis-adres` (izin listesi dışı adres) hata; ya da K9 ağ kaydında başka kökene istek | K3, K9 |
| Derleme aracı zorunlu değil | Uygulama yalnız derlenmiş çıktıyla çalışıyor (kaynak HTML/CSS/JS tarayıcıda doğrudan açılmıyor) | K10 (dosya listesi) |
| `confirm` / `alert` / `prompt` yok | lint `yerel-diyalog` hata | K3 |
| Ham hata gösterilmez | lint `ham-hata`, `ham-govde` ya da `html-enjeksiyon` hata; gerekçesiz `lint-izin: … ham-hata`; sayfa-denetim `--ag-kes` / `--sahte-yanit 500` HATA | K3, K2 |
| Türkçe karakter | lint `html-lang`, `dil-uyusmaz` (`--uygulama` = `--dil tr`) ya da `tr-ascii` hata | K3 |
| Açık / Koyu / Sistem tema | lint `tema-sistem`, `tema-esit`, `tema-yok` ya da `tema-secici` hata (`--uygulama`); sayfa-denetim tema 3 adım HATA | K3, K5 |
| Marka vurgusu, dolgu üstünde koyu metin | `kontrast.mjs` ihlal > 0 | K4 |

`eval` ve `html-enjeksiyon` lint'te izin kabul etmeyen (KAPALI) kurallardır ama STANDART §0 satırı değildir: hata verirlerse #14'ün "lint `--uygulama` 0 hata" ★ koşulu eksik olur, §0 tavanı uygulanmaz.

---

## 5. Rapor şablonu

```markdown
# <Panel adı> — 15 ölçüt puanı

Tarih: GG.AA.YYYY · Sürüm/commit: <kısa sha> · Kit sürümü: <ck.surum>
Ekranlar: 320/390/860/1280/1920 × açık/koyu · Tarayıcı: <sürüm> · sayfa-denetim: --kati [evet/hayır] · lint izinleri: <sayı, kural başına en çok>
§0 durumu: sağlam | bozuk (<kural>)

| # | Ölçüt | Puan | Eksik koşul(lar) | Kanıt | Düzeltme |
|---|---|---|---|---|---|
| 1 | Bilgi mimarisi ve menü adları |  |  | K6 |  |
| 2 | Ekran verimliliği ve yoğunluk |  |  | K1 |  |
| 3 | Üst bar ile sol menü uyumu |  |  | K1 |  |
| 4 | Boş, yükleniyor ve hata durumları |  |  | K2, K3 |  |
| 5 | Görevi tamamlama kolaylığı |  |  | K7 |  |
| 6 | Görsel hiyerarşi |  |  | K1 |  |
| 7 | Tipografi |  |  | K8, K9 |  |
| 8 | Renk ve tema kalitesi |  |  | K4, K1 |  |
| 9 | Tutarlılık |  |  | K8, K10 |  |
| 10 | Güncel / premium his (__/12) |  |  | K1, K2, K9 |  |
| 11 | Mobil 390 px |  |  | K1, K5 |  |
| 12 | Kontrast, odak ve klavye |  |  | K4, K5 |  |
| 13 | Taşma ve kırılmalar |  |  | K1, K5 |  |
| 14 | Bakım kolaylığı |  |  | K3, K10 |  |
| 15 | Performans izlenimi |  |  | K5, K9, K11 |  |

UX ortalaması: _ · Görsel ortalaması: _ · Teknik ortalaması: _ · Genel: _ · En düşük: _ (#_)

## Sıradaki 3 düzeltme (en çok puan kazandıran)
1. …
```

Düzeltme sırası şöyle seçilir: önce §0 tavanını kaldıran iş gelir (o tek iş beş ölçütü birden açar). Sonra ★ eksikleri, en son tekil eksikler.

---

## 6. Sık yapılan yargıç hataları

- **Yalnız masaüstüne bakmak.** 320, 390 ve 860 ekranları K1'in parçasıdır. Mobilde bakılmamış bir ölçüt "kanıt yok" sayılır.
- **Yalnız açık temaya bakmak.** Koyu tema ayrı bir tasarımdır. #8 ve #12 iki temada ayrı ölçülür.
- **Araç geçti diye 10 vermek.** lint ve kontrast §0'ı ve #12/#14'ün bir kısmını ölçer. Hiyerarşi, ad tutarlılığı ve görev akışı elle bakılır.
- **Kitin örneğini paneli puanlamak için kullanmak.** `ornek/index.html` kitin kanıtıdır, uygulamanın değil. Her panel kendi ekranlarıyla puanlanır.
- **Aynı yargıca üç alanı birden vermek.** Görsel izlenim UX puanını yukarı çeker. Üç yargıç ayrı tutulur.
- **Ölçülmeyeni geçti saymak.** sayfa-denetim WCAG 2.5.8 boşluk istisnasını ölçmez (daha katı davranır); bulanıklık testi ve #10 maddelerinin bir kısmı ikili cümleyle elle bakılır.

---

## 7. İki yargıç protokolü (±1 hedefi)

Her alan (UX, Görsel, Teknik) iki bağımsız yargıca verilir. Yargıçlar birbirinin puanını görmez, aynı kanıt paketini kullanır.

1. Her yargıç koşul tablosunu satır satır "karşılandı / eksik / kanıt yok" diye doldurur.
2. İki puan aynıysa ya da 1 farklıysa düşük olan yazılır.
3. Fark 2 ya da daha fazlaysa iki koşul tablosu yan yana konur. Ayrışan her koşul için kanıt yeniden açılır: kanıt koşulu açıkça karşılıyorsa "karşılandı", değilse "eksik". Puan bu ortak tabloyla §1'den yeniden hesaplanır.
4. Elle bakılan (İnceleme) koşulların sorusu ve eşiği STANDART'taki Test sütunundadır ("İnceleme: …?"); bu bölüm yalnız yöntemi verir (Tur 2 #2: döngü kırıldı). Yargıç soruya evet/hayır der ve eşiği gösteren kanıtı (ekran görüntüsü, tuş sırası, ölçü) yanına koyar. İki yargıç ayrışırsa kanıt yan yana konur: eşiği kanıtta gösterebilen cevap geçer; ikisi de gösteremiyorsa koşul "kanıt yok = eksik" sayılır. (Eski "ayrışırsa eksik" kuralı kaldırıldı: tek bir yargıcın kanıtsız "hayır"ı kanıtlı "evet"i ezmesin.)
5. Raporda her ölçüt için iki yargıcın ham puanı ve son puan ayrı sütunda durur. Bir turda ±1 dışına çıkan ölçüt sayısı yazılır; 0 değilse ilgili STANDART satırı belirsizdir ve bir sonraki sürümde ölçülebilir hâle getirilir.
