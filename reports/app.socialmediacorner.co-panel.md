# SMC Stüdyo paneli: 10/10 puan kaydı

Bu dosya app.socialmediacorner.co panelinin kit/panel YARGIC 1.3.0 ile aldığı puanları faz faz kaydeder. Ölçüm kaynağı: `kit/panel/kontrol/` araçları ve 3 bağımsız yargıç. Uzlaştırma kuralı: her ölçütte üç yargıcın medyanı alınır.

## Faz 0: taban (07.12.2026)

Kit henüz uygulanmadı. Dal `smc-panel-faz0`, taban commit 5101329f.

### Puan

| Alan | Ortalama |
|---|---|
| **Genel** | **4,5** (67/15) |
| UX (#1–5) | 4,2 |
| **Görsel/tasarım (#6–10)** | **4,2** |
| Teknik (#11–15) | 5,0 |

Yargıç toplamları: 4,20 / 4,60 / 4,47. Her ölçütte en az iki yargıç aynı puanı verdi.

| # | Ölçüt | Y1 | Y2 | Y3 | Medyan | Ana eksik |
|---|---|---|---|---|---|---|
| 1 | Bilgi mimarisi, menü adları | 3 | 5 | 3 | 3 | Ad tablosu (`.ck-yan`) yok; video ve görsel sayfalarında menü adını taşıyan h1 yok; alt çubuk adları farklı |
| 2 | Ekran verimliliği | 3 | 5 | 3 | 3 | `[data-ck-birincil]` yok; plan ve hak bilgisi 3 yerde; 390'da çerez bandı birincil düğmeyi örtüyor |
| 3 | Üst bar, sol menü uyumu | 7 | 5 | 7 | 7 | Bar 48 px tutuyor; menü 224 px (kit 256); ray kipi kanıtsız; bar sağında 5 öğe |
| 4 | Boş, yükleniyor, hata | 3 | 5 | 3 | 3 | Durum matrisi (ağ kesik, 422, 500) yok; ham-hata 15; html-enjeksiyon 5 |
| 5 | Görev kolaylığı | 5 | 5 | 5 | 5 | Kuyruk görevi 4 ekran (sınır 3); Geri al toast'u yok; kısayol yok |
| 6 | Görsel hiyerarşi | 3 | 5 | 3 | 3 | h1-tek 23 bulgu; aynı ekranda birden çok dolgulu birincil |
| 7 | Tipografi | 7 | 3 | 7 | 7 | 11 px etiketler `--ck-fs-*` dışında; girdi ≥16 px karşılanıyor |
| 8 | Renk ve tema | 5 | 5 | 5 | 5 | Çizilen metin kontrastı en düşük 1,53:1; odak halkası 1:1; 3'lü tema seçici yok |
| 9 | Tutarlılık | 3 | 3 | 3 | 3 | Ad sözlüğü yok; sabit renk 78, sabit z 46, !important 20 |
| 10 | Güncel, premium his | 1 | 3 | 3 | 3 | 12 maddenin 2'si kanıtlı |
| 11 | Mobil 390 | 5 | 5 | 5 | 5 | E1 tavanı; 44 px altı 9 hedef; çerez bandı ve alt çubuk odağı örtüyor |
| 12 | Kontrast, odak, klavye | 3 | 5 | 5 | 5 | 630 durakta halka yok; örtülü odak 216; daralt düğmesi Enter ile açılmıyor |
| 13 | Taşma | 7 | 7 | 7 | 7 | Belge taşması 0; kuyrukta 320'de 4 metin taşması |
| 14 | Bakım | 3 | 3 | 3 | 3 | `:root` 3 dosyada; lint 1992 hata |
| 15 | Performans | 5 | 5 | 5 | 5 | LCP 3960 ms, INP 864 ms; LCP öğesi çerez bandı |

En düşük ölçüt 3. Bu puanda 7 ölçüt var. Hedef en düşük ölçütün en az 9 olması.

### Engelleyiciler

- **E1 var.** `[data-ck-birincil]` hiçbir sayfada yok. Bu yüzden #11 en çok 5 alır.
- **E2 yok.** Üç ana görev yalnız klavyeyle bitiyor.
- **§0 bozuk.** #11–15 en çok 7 alır. Bozan bulgular:

  | Bulgu | Sayı |
  |---|---|
  | dinamik-betik | 5 |
  | el.style | 14 |
  | dış kaynak / adres / istek | 177 / 49 / 3 |
  | yerel diyalog | 2 (`studyo-kabuk.js:693`, `chatbot.js:155`) |
  | ham-hata | 15 |
  | dil-uyusmaz | 22 |
  | tr-ascii | 4 |
  | tema seçici | yok |
  | çizilen metin kontrastı | ihlal var |

### K7 görev denemesi

| Görev | Fare tık | Ekran | Klavye |
|---|---|---|---|
| LinkedIn gönderisi | 3 | 2 | 37 Tab, bitti |
| Video taslağı | 3 | 2 | Taslak için 32 Tab, kopyalamak için yaklaşık 89 Tab |
| Yayın kuyruğu | 5 (kuyruğa) / 7 (planlandı) | 4 | 64 Tab, bitti |

`/` ve ⌘K kısayolları yok. Enter video sayfasında üretimi başlatıyor, LinkedIn sayfasında başlatmıyor.

### Ölçümler

| Ölçüm | Değer |
|---|---|
| lint `--uygulama` | TR 1845 hata ve 52 uyarı (70 dosya); EN 126 hata |
| kontrast.mjs (marka-smc) | 0/300 ihlal |
| Belge taşması (320, 390, 860, 1280, 1920) | 0 |
| Metin taşması | 4, kuyrukta 320'de |
| Video sayfası, `--performans --tekrar 5` | LCP medyan 3960 ms; INP medyan 864 ms, en kötü 1944 ms; CLS 0 |
| Kullanılmayan CSS | studyo-kurgu %83,5; studyo.css %75,3 |

### Sıradaki

Faz 1'den Faz 9'a kadar sırayla ilerlenir; her fazın sonuçları bu dosyaya eklenir. Plan: `panel-devir/PANEL-FAZLAR.md`.
