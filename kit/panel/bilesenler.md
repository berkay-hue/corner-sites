# Corner Panel Kiti — Bileşen başvurusu 1.1

Her bileşen için dört şey var: ne zaman kullanılır, en kısa doğru HTML, ARIA listesi ve klavye tablosu. Bütün örnekler `ornek/index.html` içinde çalışır hâldedir. Oradaki biçim bu belgeden önce gelir: ikisi çelişirse örnek sayfa doğrudur, bu belge düzeltilir.

Kurallar her bileşende aynıdır (STANDART §0):

- `style=` ve `<style>` yazılmaz. Durum değişince sınıf, ARIA ya da `data-*` değişir.
- Olay öznitelikleri (`onclick=`) yazılmaz. Davranış `js/bilesenler.js` içindeki otomatik bağlamadan ya da uygulamanın kendi `defer` dosyasından gelir.
- Metin DOM'a `textContent` ile girer. `ck.el()` bunu kendiliğinden yapar, `innerHTML` gerekmez.
- İkon her zaman `aria-hidden="true"`. Yalnız ikondan oluşan düğmede ad `aria-label` ile verilir.

İçindekiler:

1. [Yükleme sırası ve `<html>` öznitelikleri](#1-yükleme-sırası-ve-html-öznitelikleri)
2. [Kabuk: üst bar, sol menü, çekmece, alt menü](#2-kabuk)
3. [Sayfa başı ve breadcrumb](#3-sayfa-başı-ve-breadcrumb)
4. [Düğmeler](#4-düğmeler)
5. [Form ve doğrulama](#5-form-ve-doğrulama)
6. [Segment (radiogroup) ve tema seçici](#6-segment-radiogroup-ve-tema-seçici)
7. [Sekmeler](#7-sekmeler)
8. [Kullanıcı menüsü (açılır panel)](#8-kullanıcı-menüsü-açılır-panel)
9. [Modal ve `ck.onayla`](#9-modal-ve-ckonayla)
10. [Toast](#10-toast)
11. [İpucu (tooltip)](#11-ipucu-tooltip)
12. [Tablo: sıralama, kart kipi, durum satırı](#12-tablo)
13. [KPI, rozet, uyarı, ilerleme](#13-kpi-rozet-uyarı-ilerleme)
14. [Durumlar: boş, yükleniyor, hata, kısmi, yetki yok, kilitli](#14-durumlar)
15. [İkon](#15-ikon)
    - [15a. Katman sırası (z-index)](#15a-katman-sırası-z-index)
16. [JS API özeti](#16-js-api-özeti)

---

## 1. Yükleme sırası ve `<html>` öznitelikleri

```html
<html lang="tr">
<head>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<!-- 1) Tema: CSS'ten ÖNCE, eşzamanlı (defer YOK). İlk boyamada yanlış tema parlaması olmaz. -->
<script src="/kit/js/tema-boot.js" data-anahtar="sc_tema" data-menu-anahtar="sc_menu"></script>
<!-- 2) Token → marka → (geçiş dönemindeyse) alias → bileşenler → uygulama -->
<link rel="stylesheet" href="/kit/tokens.css">
<link rel="stylesheet" href="/kit/marka/marka-sales.css">
<link rel="stylesheet" href="/kit/alias/alias-sales.css">
<link rel="stylesheet" href="/kit/bilesenler.css">
<link rel="stylesheet" href="/app.css">
<!-- 3) Davranış: defer -->
<script src="/kit/js/bilesenler.js" defer></script>
<script src="/app.js" defer></script>
</head>
```

Katman sırası `tokens.css` başında bildirilir: `@layer kit, marka, alias, uygulama;`. Uygulamanın katmansız CSS'i her katmanı ezer. Bu yüzden eski uygulamada token tanımları silinmeden kit renkleri görünmez (bkz. ENTEGRASYON.md §3).

ES modül kullanan uygulama `bilesenler.js` yerine sarmalayıcıyı içe aktarabilir:

```js
import ck, { toast, onayla, hataMetni } from '/kit/js/bilesenler.mjs';
```

`tema-boot.js` öznitelikleri:

| Öznitelik | Varsayılan | Anlamı |
|---|---|---|
| `data-anahtar` | `ck_tema` | Tema seçiminin `localStorage` anahtarı |
| `data-varsayilan` | `sistem` | Kayıt yoksa: `sistem`, `acik` ya da `koyu` |
| `data-eski` | — | Virgülle eski anahtarlar (ör. `smc-tema,bc-theme`). İlk açılışta okunur, yeni anahtara taşınır |
| `data-dil` | `tr` | `en` verilirse olay ve metinler İngilizce |
| `data-menu-anahtar` | `ck_menu` | Menü daraltma kaydı |

Değer takma adları: `acik` = `light`, `koyu` = `dark`, `sistem` = `system` = `auto` = boş. Bu sayede `smc-tema=dark` gibi eski kayıtlar olduğu gibi okunur.

`<html>` üzerindeki öznitelikler (hepsini kit yazar; uygulama yalnız okur):

| Öznitelik | Değer | Etkisi |
|---|---|---|
| `data-theme` | `acik` · `koyu` (ya da `light` · `dark`) | Elle seçilmiş tema. **Yoksa sistem teması** (`prefers-color-scheme`) geçerlidir |
| `data-menu` | `dar` | Masaüstünde sol menü ray kipine (56 px) iner |
| `data-density` | `sik` | Tablo satırı 40 → 32 px (STANDART §1.4) |
| `data-cekmece` | `acik` | Mobil çekmece açık; `.ck-ana`, `.ck-ust`, `.ck-alt` `inert` olur |

Medya sorguları da token değiştirir; uygulama bunlar için kod yazmaz:

| Sorgu | Değişen token |
|---|---|
| `(pointer: coarse)` | `--ck-h-sm`, `--ck-h-md`, `--ck-hit` → 44 px; `--ck-h-lg` → 48; `--ck-row` → 48 (sık kipte 44) |
| `(prefers-contrast: more)` | `--ck-mute` → `--ck-fg-2` değeri; `--ck-line` → `--ck-line-strong`; `--ck-focus-w` → 3 px |
| `(prefers-reduced-motion: reduce)` | Hareket süreleri 1 ms; iskelet parıltısı durur |

JS API: `ckTema.al()`, `ckTema.kaydet('koyu')`, `ckTema.uygula()`, `ckTema.koyuMu()`, `ckMenu.darMi()`, `ckMenu.kaydet(true)`; kullanılan localStorage adları `ckTema.anahtar` ve `ckMenu.anahtar` (başka sekme `localStorage.clear()` çağırırsa da eşitlenir). Tema değişince `document` üzerinde `ck-tema` olayı (`detail: {secim, koyu}`) yayılır; grafik renklerini yenilemek için bunu dinleyin.

---

## 2. Kabuk

Kırılımlar (STANDART §1.10): ≤ 560 px tek sütun ve alt menü; 561–859 px çekmece; ≥ 860 px kalıcı sol menü; ≥ 1280 px geniş içerik.

```html
<a class="ck-atla" href="#ana">Ana içeriğe geç</a>
<div class="ck-kabuk">
  <header class="ck-ust">
    <div class="ck-ust__marka">
      <button type="button" class="ck-btn ck-btn--hayalet ck-btn--ikon ck-ust__menu" data-ck-cekmece aria-label="Menüyü aç">…</button>
      <a class="ck-ust__logo" href="/"><span class="ck-logo-isaret" aria-hidden="true">S</span><span class="ck-ust__logo-metin">Sales Corner</span></a>
    </div>
    <div class="ck-ust__orta">
      <button type="button" class="ck-ara" data-ck-modal-ac="ara-modal" aria-keyshortcuts="/" aria-label="Ara (kısayol /)">
        <svg class="ck-ikon ck-ikon--k" aria-hidden="true"><use href="#i-ara"/></svg>
        <span class="ck-ara__metin">Fırsat, kişi veya şirket ara</span>
        <kbd class="ck-kbd">/</kbd>
      </button>
    </div>
    <div class="ck-ust__sag"><!-- bildirim düğmesi, kullanıcı menüsü (§8) --></div>
  </header>

  <nav class="ck-yan" aria-label="Ana menü">
    <div class="ck-yan__kapat"><button type="button" class="ck-btn ck-btn--hayalet ck-btn--ikon" data-ck-cekmece aria-label="Menüyü kapat">…</button></div>
    <div class="ck-yan__grup">
      <h2 class="ck-yan__baslik" id="m-genel">Genel</h2>
      <ul class="ck-yan__liste" aria-labelledby="m-genel">
        <li><a class="ck-yan__oge" href="/firsatlar" aria-current="page" data-ipucu="Fırsatlar">
          <svg class="ck-ikon" aria-hidden="true"><use href="#i-firsat"/></svg>
          <span class="ck-yan__metin">Fırsatlar</span><span class="ck-rozet ck-yan__sayac">24</span></a></li>
      </ul>
    </div>
    <div class="ck-yan__grup ck-yan__alt">
      <ul class="ck-yan__liste">
        <li><button type="button" class="ck-yan__oge ck-yan__daralt" data-ck-daralt data-ipucu="Menüyü daralt">…<span class="ck-yan__metin">Menüyü daralt</span></button></li>
      </ul>
    </div>
  </nav>
  <div class="ck-scrim" aria-hidden="true"></div>

  <main class="ck-ana" id="ana" tabindex="-1"><div class="ck-ana__ic">…</div></main>

  <nav class="ck-alt" aria-label="Hızlı menü">
    <a class="ck-alt__oge" href="/" aria-current="page">…<span>Özet</span></a>
    <button type="button" class="ck-alt__oge" data-ck-cekmece aria-label="Menüyü aç">…<span>Menü</span></button>
  </nav>
</div>
```

Kurallar:

- Menü adları isimdir, tek kelime ya da iki kelimedir ve sözlükte tektir (STANDART ölçüt 1). Üst bardaki sayfa başlığı ile menü öğesi aynı kelimeyi kullanır.
- Gruplar en çok 7 öğe taşır; grup başlığı `h2` ve listenin `aria-labelledby`'ı ile bağlıdır.
- Geçerli sayfa yalnız `aria-current="page"` ile işaretlenir. Görsel vurgu buradan gelir, ayrı sınıf yazılmaz.
- Ray kipinde (`data-menu="dar"`) metin gizlenir, `data-ipucu` değeri ipucu olarak görünür. Bu yüzden her `.ck-yan__oge` bir `data-ipucu` taşır.
- Alt menü (`.ck-alt`) en çok 5 öğedir ve son öğe çekmeceyi açar.

ARIA:

| Öğe | Öznitelik |
|---|---|
| Hamburger, alt menü "Menü" | `data-ck-cekmece`, `aria-label`; kit `aria-expanded` ve `aria-controls` yazar |
| Daralt düğmesi | `data-ck-daralt`; kit `aria-pressed` yazar ve `ckMenu.kaydet` çağırır. Ad her durumda "Menüyü daralt" kalır, durum yalnız `aria-pressed`'dedir (APG geçiş düğmesi: ad durumla değişmez; https://www.w3.org/WAI/ARIA/apg/patterns/button/ ; Tur 3 #19). Kit `aria-label`, `.ck-yan__metin`, `data-ipucu` ve kardeş `.ck-ipucu` metnini aynı ada eşitler; uygulama "Menüyü genişlet" yazmaz |
| `nav` | `aria-label="Ana menü"` (sayfada birden çok `nav` var) |
| Çekmece açıkken | `.ck-ana`, `.ck-ust`, `.ck-alt` → `inert`; odak çekmecenin ilk öğesine |
| Atlama bağlantısı | İlk odaklanan öğe; `main` `tabindex="-1"` taşır ki odak oraya geçsin |

Klavye:

| Tuş | Etki |
|---|---|
| Tab (sayfa başında) | "Ana içeriğe geç" görünür |
| Enter / Space (hamburger) | Çekmece açılır, odak çekmeceye geçer |
| Esc | Çekmece kapanır, odak hamburgere döner |
| Scrim tıklaması ya da menü bağlantısı | Çekmece kapanır |
| Pencere ≥ 860 px olunca | Açık çekmece kendiliğinden kapanır (`inert` asılı kalmaz) |

---

## 3. Sayfa başı ve breadcrumb

```html
<div class="ck-sayfa-bas">
  <div class="ck-sayfa-bas__metin">
    <nav class="ck-iz" aria-label="Konum">
      <ol><li><a href="/">Özet</a></li><li><span aria-current="page">Fırsatlar</span></li></ol>
    </nav>
    <h1 class="ck-sayfa-bas__baslik">Fırsatlar</h1>
    <p class="ck-sayfa-bas__alt">24 açık fırsat · son güncelleme 5 dk önce</p>
  </div>
  <div class="ck-sayfa-bas__eylem">
    <button type="button" class="ck-btn ck-btn--ikincil ck-btn--b">Dışa aktar</button>
    <button type="button" class="ck-btn ck-btn--birincil ck-btn--b" data-ck-modal-ac="yeni-modal" data-ck-birincil>Yeni fırsat</button>
  </div>
</div>
```

- Sayfada tek `h1` olur, menüdeki adla aynıdır.
- Sayfanın asıl eylemi `data-ck-birincil` taşır (sayfada bir tane). `sayfa-denetim` `kabuk` denetimi bu öğeyi
  arar: ≥ 860 px'te ilk ekranda mı, < 600 px'te görünür mü (gizliyse HATA, YARGIC engelleyici E1). İşaret yoksa
  denetim uyarı yazar ve ilk ekran ölçütü kanıtsız kalır.
- Breadcrumb yalnız iki ve daha derin seviyede gösterilir. Son öğe bağlantı değildir, `aria-current="page"` taşır. Ayırıcı CSS ile çizilir, ekran okuyucu onu okumaz.
- Sayfa başında **en çok bir** birincil düğme bulunur. Mobilde eylemler başlığın altına iner.

Sayfa içi başlıklı grup (`h2` düzeyi) için `ck-bolum`; birden çok tablo / kart kümesini ayırır:

```html
<section class="ck-bolum" aria-labelledby="b-acik">
  <h2 class="ck-bolum-baslik" id="b-acik">Açık fırsatlar</h2>
  <div class="ck-tablo-kap">…</div>
</section>
```

- Başlık sırası atlanmaz: `h1` → `h2.ck-bolum-baslik`. Bölüm başlığı 20 px / 600; kart başlığından büyük, `h1`'den küçük.

---

## 4. Düğmeler

| Sınıf | Ne zaman |
|---|---|
| `ck-btn--birincil` | Ekranın ana eylemi. Ekran başına bir tane |
| `ck-btn--ikincil` | Diğer eylemler (kenarlıklı) |
| `ck-btn--hayalet` | Araç çubuğu, ikon düğmeleri, düşük öncelik |
| `ck-btn--tehlike` | Geri alınamayan işlemin onay düğmesi |
| `ck-btn--tehlike-metin` | Listede "Sil" gibi metin bağlantısı görünümlü tehlikeli eylem |
| `ck-btn--ikon` | Yalnız ikon (kare). `aria-label` zorunlu |
| `ck-btn--b` / `ck-btn--xl` | Büyük (40) / çok büyük (48) yükseklik; varsayılan 32 |
| `ck-btn--tam` | Tam genişlik (mobil form ayağı) |
| `ck-btn-grup` | Bitişik düğme grubu |

```html
<button type="button" class="ck-btn ck-btn--birincil ck-btn--b">Kaydet</button>
<button type="button" class="ck-btn ck-btn--hayalet ck-btn--ikon" aria-label="Sil: Işık Gıda yıllık lisans">
  <svg class="ck-ikon ck-ikon--k" aria-hidden="true"><use href="#i-sil"/></svg>
</button>
<!-- İşlem sürerken: -->
<button type="submit" class="ck-btn ck-btn--birincil ck-btn--b" aria-busy="true" aria-disabled="true">Kaydediliyor…</button>
```

- İş sürerken `aria-busy="true"` verilir; kit metnin önüne dönen göstergeyi CSS ile çizer, metin görünür kalır. İlk ikon varsa gösterge onun yerine geçer, genişlik değişmez. Metin "Kaydediliyor…" gibi sürmekte olan fiile döner.
- `aria-busy="true"` ya da `aria-disabled="true"` taşıyan düğmede kit tıklamayı ve form gönderimini yakalama aşamasında durdurur (`stopImmediatePropagation`). Çift gönderim uygulama kodu yazmadan önlenir (Tur 1 #25).
- `disabled` yerine mümkünse `aria-disabled="true"` kullanın. Böylece düğme odakta kalır ve ipucu neden pasif olduğunu söyleyebilir.
- İkon düğmesinin adı nesneyi de söyler: "Sil" değil "Sil: Işık Gıda yıllık lisans". Listede on tane "Sil" ekran okuyucuda ayırt edilemez.
- Hedef boyu: masaüstünde görünür 32 px, dokunmatikte 44 px. Bunu `(pointer: coarse)` token'ı sağlar.

Klavye: Enter ve Space düğmeyi çalıştırır (yerel `button`). `div` ya da `a href="#"` düğme yerine kullanılmaz.

---

## 5. Form ve doğrulama

```html
<form class="ck-modal__ic" method="dialog" novalidate data-ck-dogrula>
  <div class="ck-alan">
    <label class="ck-etiket" for="f-ad">Fırsat adı</label>
    <input class="ck-girdi" id="f-ad" name="ad" required minlength="3" autocomplete="off"
           data-ck-mesaj="Fırsat adı en az 3 karakter olmalı.">
  </div>
  <div class="ck-form__satir">
    <div class="ck-alan">
      <label class="ck-etiket" for="f-asama">Aşama</label>
      <span class="ck-secim"><select class="ck-girdi" id="f-asama">…</select></span>
    </div>
    <div class="ck-alan">
      <label class="ck-etiket" for="f-tutar">Tutar <span class="ck-etiket__ek">(isteğe bağlı)</span></label>
      <input class="ck-girdi" id="f-tutar" inputmode="decimal" aria-describedby="f-tutar-yardim">
      <p class="ck-yardim" id="f-tutar-yardim">TL, KDV dahil.</p>
    </div>
  </div>
  <label class="ck-onay"><input type="checkbox"> Sorumluya e-posta gönder</label>
</form>
```

```js
form.addEventListener('submit', (e) => {
  if (!ck.formDogrula(form)) { e.preventDefault(); return; }   // ilk hatalı alana odaklanır
});
// Sunucu 422 döndüyse alan bazında:
ck.alanHata(document.getElementById('f-ad'), 'Bu adla bir fırsat zaten var.');
ck.alanHata(document.getElementById('f-ad'));                     // temizler
```

- Etiket her zaman görünür ve alanın **üstündedir**. Yer tutucu etiket yerine kullanılmaz.
- Zorunlu alan işaretlenmez; isteğe bağlı olan `(isteğe bağlı)` ekini taşır (az olan işaretlenir).
- `novalidate` + `data-ck-dogrula`: tarayıcı balonu yerine kit hata metni. Hata `p.ck-hata#<id>-hata` olarak alanın altına eklenir, `aria-invalid="true"` ve `aria-describedby` kit tarafından bağlanır (mevcut yardım metni korunur).
- Hata metni sebebi ve çözümü söyler ("en az 3 karakter olmalı"), suçlamaz. Alan düzelince hata yazarken kalkar.
- Mesaj öncelik sırası: `data-ck-mesaj` → `data-ck-desen-mesaj` (`pattern` hatası) → kitin varsayılan metni.
- Radyo / onay kutusu grubunda (aynı `name`) hata tek kez yazılır: mesaj grubun `fieldset`'ine `aria-describedby` ile bağlanır, `aria-invalid` yalnız ilk seçenekte durur. Ekran okuyucu aynı hatayı her seçenekte yeniden okumaz (Tur 1 #29).
- Gönderimde iş sürerken birincil düğme `aria-busy="true"` olur; sunucu hatası `ck.hataMetni()` ile çevrilip formun üstünde `.ck-uyari--hata` ya da toast olarak gösterilir.

ARIA: `label[for]`, `aria-describedby` (yardım + hata), `aria-invalid`, `autocomplete`, `inputmode`.

Klavye: Tab alan sırası görsel sırayla aynıdır. Enter formu gönderir; `textarea` içinde yeni satırdır.

---

## 6. Segment (radiogroup) ve tema seçici

Kısa (2–5) ve birbirini dışlayan seçenekler: filtre, görünüm, tema. 6 ve üstü seçenek için `select`.

```html
<div class="ck-seg" role="radiogroup" aria-label="Aşamaya göre süz" id="asama-filtre">
  <button type="button" role="radio" aria-checked="true" data-deger="hepsi">Hepsi</button>
  <button type="button" role="radio" aria-checked="false" data-deger="teklif">Teklif</button>
  <button type="button" role="radio" aria-checked="false" data-deger="kazanildi">Kazanıldı</button>
</div>
```

```js
document.getElementById('asama-filtre').addEventListener('ck-secim', (e) => suz(e.detail.deger));
document.getElementById('asama-filtre').ckSec('teklif');   // koddan seçim
```

Tema seçici aynı bileşendir; `data-ck-tema` eklenince kit seçimi `ckTema.kaydet()` ile kaydeder ve açılışta kayıtlı değeri işaretler:

```html
<span class="ck-meta" id="tema-etiket">Tema</span>
<div class="ck-seg ck-seg--tam" role="radiogroup" aria-labelledby="tema-etiket" data-ck-tema>
  <button type="button" role="radio" aria-checked="false" data-deger="acik">Açık</button>
  <button type="button" role="radio" aria-checked="false" data-deger="koyu">Koyu</button>
  <button type="button" role="radio" aria-checked="true" data-deger="sistem">Sistem</button>
</div>
```

ARIA: grup `role="radiogroup"` + `aria-label`/`aria-labelledby`; öğe `role="radio"` + `aria-checked`. Kit dolaşan `tabindex` uygular (seçili 0, diğerleri -1).

Klavye (APG Radio Group):

| Tuş | Etki |
|---|---|
| Tab | Gruba girer (seçili öğeye), sonra gruptan çıkar |
| → ↓ / ← ↑ | Sonraki / önceki seçenek; uçta başa sarar; RTL'de yatay yön ters (sekmelerde de; yatay sekme listesi yalnız Sol/Sağ okuyla gezer, APG Tabs; Tur 1 #30) |
| Home / End | İlk / son seçenek |
| Space / Enter | Odaktaki seçeneği seçer |

---

## 7. Sekmeler

Aynı nesnenin farklı yüzleri (Özet / Etkinlik / Dosyalar) için. Farklı sayfalar arası gezinme için sekme değil menü kullanılır.

```html
<div class="ck-sekmeler">
  <div class="ck-sekmeler__liste" role="tablist" aria-label="Fırsat ayrıntısı">
    <button type="button" class="ck-sekme" role="tab" id="s-ozet" aria-controls="p-ozet" aria-selected="true">Özet</button>
    <button type="button" class="ck-sekme" role="tab" id="s-etk" aria-controls="p-etk" aria-selected="false">Etkinlik</button>
  </div>
</div>
<div class="ck-sekme-panel" role="tabpanel" id="p-ozet" aria-labelledby="s-ozet">…</div>
<div class="ck-sekme-panel" role="tabpanel" id="p-etk" aria-labelledby="s-etk" hidden>…</div>
```

- Dar ekranda liste yatay kayar; taşma varsa kit `data-tasma="sag|sol|iki"` yazar ve kenarda solma maskesi görünür.
- Panel `hidden` ile gizlenir (kit değiştirir). Panel `tabindex="0"` alır ki içinde odaklanabilir öğe yoksa da Tab ile ulaşılsın.

Klavye (APG Tabs, otomatik etkinleştirme):

| Tuş | Etki |
|---|---|
| Tab | Seçili sekmeye girer, sonra panele geçer |
| ← / → | Önceki / sonraki sekme (seçer ve paneli gösterir) |
| Home / End | İlk / son sekme |

---

## 8. Kullanıcı menüsü (açılır panel)

Açılır panel bir **disclosure**'dır (`role="menu"` değil): içinde bağlantı, düğme ve tema seçici gibi karışık öğeler var. STANDART §4.3.

```html
<div class="ck-acilir">
  <button type="button" class="ck-kullanici" data-ck-acilir aria-label="Hesap menüsü: Ayşe Işık">
    <span class="ck-avatar" aria-hidden="true">AI</span>
    <span class="ck-kullanici__ad" aria-hidden="true">Ayşe Işık</span>
    <svg class="ck-ikon ck-ikon--k" aria-hidden="true"><use href="#i-asagi"/></svg>
  </button>
  <div class="ck-acilir__panel" id="hesap-paneli">
    <div class="ck-acilir__bas"><strong>Ayşe Işık</strong><span class="ck-meta">ayse@isikgida.com.tr · Yönetici</span></div>
    <hr class="ck-acilir__ayrac">
    <div class="ck-acilir__bolum"><!-- tema seçici (§6) --></div>
    <hr class="ck-acilir__ayrac">
    <ul class="ck-acilir__liste">
      <li><a class="ck-acilir__oge" href="/profil">…Profil</a></li>
      <li><button type="button" class="ck-acilir__oge" data-ck-modal-ac="kisayol-modal">…Klavye kısayolları</button></li>
    </ul>
    <hr class="ck-acilir__ayrac">
    <ul class="ck-acilir__liste"><li><button type="button" class="ck-acilir__oge ck-acilir__oge--tehlike">Çıkış yap</button></li></ul>
  </div>
</div>
```

- Panel tetikleyiciden hemen sonraki `.ck-acilir__panel` öğesidir. Sola açılması gerekirse `ck-acilir__panel--sol`.
- Sıra: kimlik (ad + e-posta + rol) → tema → hesap bağlantıları → çıkış (en altta, tehlike rengi).
- Mobilde ad gizlenir, avatar kalır; düğmenin adı `aria-label` olduğu için değişmez.

ARIA: tetikleyici `data-ck-acilir`; kit `aria-expanded` ve `aria-controls` yazar.

Salt eylem listesi olan panellerde (⋯ menüsü, Sırala) tetikleyiciye `data-ck-acilir` ile birlikte `data-ck-acilir-liste`
yazın: Enter/Space ile açılınca odak ilk `.ck-acilir__oge`'ye geçer (1.3.1). Özniteliksiz panel disclosure kalır, odak
tetikleyicide durur (hesap menüsü gibi içinde başka kontroller olan paneller için). `data-ck-acilir` her zaman değersiz
yazılır: değer verilirse kit tetikleyiciyi bağlanmış sayar ve panel hiç bağlanmaz.

Klavye:

| Tuş | Etki |
|---|---|
| Enter / Space | Paneli açar / kapatır |
| ↓ (tetikleyicide) | Açar ve paneldeki ilk odaklanabilir öğeye odaklanır (`data-ck-acilir-liste` ile ilk `.ck-acilir__oge`); panel açıksa aynı hedefe geçer (1.3.1) |
| ↑ (tetikleyicide, panel açıkken) | Son öğeye geçer (1.3.1) |
| ↓ / ↑ (panelde) | Öğeler arasında döner |
| Home / End (panelde, odak öğedeyken) | İlk / son öğe (1.3.1) |
| Esc | Kapatır, odak tetikleyiciye döner |
| Tab ile dışarı çıkma, dışarı tıklama | Kapatır |

---

## 9. Modal ve `ck.onayla`

```html
<button type="button" class="ck-btn ck-btn--birincil ck-btn--b" data-ck-modal-ac="yeni-modal">Yeni fırsat</button>

<dialog class="ck-modal" id="yeni-modal" aria-labelledby="yeni-baslik">
  <form class="ck-modal__ic" method="dialog" novalidate data-ck-dogrula>
    <div class="ck-modal__bas">
      <h2 class="ck-modal__baslik" id="yeni-baslik">Yeni fırsat</h2>
      <button type="button" class="ck-btn ck-btn--hayalet ck-btn--ikon" data-ck-modal-kapat aria-label="Kapat">…</button>
    </div>
    <div class="ck-modal__govde"><!-- alanlar (§5) --></div>
    <div class="ck-modal__ayak">
      <button type="button" class="ck-btn ck-btn--ikincil ck-btn--b" data-ck-modal-kapat>Vazgeç</button>
      <button type="submit" class="ck-btn ck-btn--birincil ck-btn--b" value="kaydet">Fırsatı kaydet</button>
    </div>
  </form>
</dialog>
```

- Yerel `<dialog>` + `showModal()`: odak tuzağı, `inert` arka plan ve Esc tarayıcıdan gelir.
- Zemin tıklaması yalnız basma da zeminde başladıysa kapatır: girdide metin seçip fareyi dışarıda bırakmak veriyi kaybettirmez (Tur 1 #24). `data-ck-disari-kapat="hayir"` zemin kapatmayı kapatır.
- Açılınca odak: `[autofocus]` → gövdedeki ilk alan → ikincil düğme. Kapanınca odak tetikleyiciye döner.
- Arka plana tıklama kapatır; veri kaybı riski olan formda `data-ck-disari-kapat="hayir"` verin.
- Onay düğmesinin metni fiildir ("Fırsatı kaydet", "Sil"), "Tamam" değil.
- Mobilde modal alttan açılan tam genişlik sayfaya dönüşür (CSS).

Onay (yerel `confirm()` yasak):

```js
const evet = await ck.onayla({
  baslik: 'Fırsat silinsin mi?',
  metin: 'Işık Gıda yıllık lisans ve 4 etkinlik kaydı silinecek.',
  tamam: 'Sil', iptal: 'Vazgeç', tehlike: true
});
if (evet) sil();
```

Odak varsayılan olarak "Vazgeç"tedir (yanlışlıkla Enter silmez). Geri alınabilen işlemde onay yerine **geri al toast'u** tercih edilir (§10).

Klavye: Tab / Shift+Tab modal içinde döner; Esc kapatır; Enter formu gönderir.

---

## 10. Toast

```js
// Başarı + geri al (onay penceresi yerine):
const t = ck.toast({ metin: 'Fırsat silindi.', eylem: 'Geri al', eylemFn: geriAl, odakGeri: tabloBasligi });
// Hata (kendiliğinden kapanmaz, role=alert):
ck.toast({ metin: ck.hataMetni(err).baslik, tur: 'hata' });
t.kapat();
```

| Tür | Süre | Canlı bölge |
|---|---|---|
| `basari` / `bilgi` | 6 sn | `.ck-toast-canli` (`role="status"`, polite) |
| Eylemli (Geri al) | Kapanmaz (kullanıcı kapatır) | aynı |
| `hata` | Kapanmaz (`sure: 0`) | `.ck-toast-acil` (`role="alert"`) |

Kalıcı toast sınırları (WCAG 2.2 SC 2.4.11 odak örtülmez; Tur 3 #20):

- Aynı anda en çok 3 kalıcı (hata ya da eylemli) toast; dördüncüsü gelince en eskisi kapanır.
- Toast varken kit `<html>`'e `--ck-toast-pay` (bölge yüksekliği, px) yazar; `bilesenler.css` bunu
  `scroll-padding-bottom`'a ekler, Tab ile ilerleyen odak toast'un altında kalmaz. Yazım CSSOM `setProperty` ile
  yapılır, CSP `style-src 'self'` bozulmaz.
- Esc zincirinin son adımı en yeni kalıcı toast'u kapatır (§11 Esc sırası, satır 5).
- Durum ikonu: hata "!" ve başarı "✓" rozeti ters zeminli toast için ayrılmış `--ck-toast-bad` / `--ck-toast-ok`
  dolgusunu, glif toast zemin rengini kullanır (Tur 3 #17: önceki `--ck-danger-bg` koyu temada toast zemininde
  ~2,1:1'di). `kontrast.mjs` çiftleri: rozet / `--ck-toast-bg` ≥ 3:1 (SC 1.4.11), glif / rozet ≥ 4,5:1.

- Fare ya da odak toast üstündeyken süre durur (WCAG 2.2.1).
- Eylemli toast kendiliğinden kapanmaz: ekran okuyucu kullanıcısı "Geri al"a ulaşmadan kaybolmasın (WCAG 2.2.1; Tur 1 #23). `sure` verilirse o geçerlidir.
- Odak toast içindeyken toast kapanırsa odak `odakGeri`'ye, yoksa açılıştaki odağa, o da yoksa `.ck-ana`'ya döner.
- Canlı bölgeler `ck.baslat()` ile sayfa açılışında DOM'a eklenir; yeni eklenen bölgeye yazılan ilk duyuru bazı ekran okuyucularda kaçırılır.
- Bölge yoksa kit `.ck-toast-bolge[role=region][aria-label="Bildirimler"]` oluşturur. Sayfada hazır durması önerilir (ilk duyuru kaçmaz).
- Silinen satırın odağı kaybolmasın: `odakGeri` ile odak mantıklı bir yere taşınır.
- Toast tek cümledir, nokta ile biter; ikinci eylem yoktur.

Klavye: Tab ile toast'taki "Geri al" ve "Bildirimi kapat" düğmelerine erişilir.

---

## 11. İpucu (tooltip)

Yalnız ikon düğmelerinde ve ray kipindeki menüde. Önemli bilgi ipucuna saklanmaz.

```html
<span class="ck-ipucu-kap">
  <button type="button" class="ck-btn ck-btn--hayalet ck-btn--ikon" aria-label="Bildirimler, 3 okunmamış">…</button>
  <span class="ck-ipucu ck-ipucu--alt ck-ipucu--son">Bildirimler (3 okunmamış)</span>
</span>
```

- Konum: varsayılan üst; `--alt` alt; `--bas` / `--son` başa / sona hizalı (kenara yakın düğmede taşmayı önler).
- Hover ve odakta görünür (WCAG 1.4.13: üstüne gelinebilir, Esc ile kapanır, kendiliğinden kaybolmaz).
- Zamanlama (Tur 3 #27): fareyle `--ck-ipucu-gecikme` (500 ms; Material tooltip giriş gecikmesi,
  https://m3.material.io/components/tooltips/guidelines) sonra açılır, böylece üst çubuktaki ikonların üzerinden
  geçen imleç ipucu patlatmaz. Klavye odağında (`:has(:focus-visible)`) gecikme yoktur; fare tıklaması ipucu
  açmaz. Kapanış anındadır. Azaltılmış harekette yalnız opaklık değişir.
- Düğmenin adı `aria-label`'dır; ipucu metni aynı bilgiyi görsel olarak verir, ikinci kez okunmaz.

Klavye: Esc ipucunu gizler (`data-gizle`); fare çıkınca ya da odak ayrılınca sıfırlanır. Görünür bir ipucu varken Esc YALNIZ onu gizler; aynı basışta çekmece, panel ya da modal kapanmaz (WCAG 1.4.13; Tur 1 #28).

Esc sırası (tek basış, tek iş; Tur 2 #13, #14):

| Sıra | Durum | Esc ne yapar |
|---|---|---|
| 1 | Görünür ipucu var (modal içinde de) | Yalnız ipucunu gizler; `preventDefault` ile dialog'un `cancel`'ı da tetiklenmez |
| 2 | Açık `<dialog>` içindeyiz | Dialog kapanır (yerel `cancel`); arka plandaki panel / çekmece açık kalır. Panel dialog'un içindeyse önce panel kapanır |
| 3 | Açık açılır panel | Panel kapanır, odak tetikleyiciye döner |
| 4 | Açık çekmece | Çekmece kapanır, odak hamburgere döner |
| 5 | Kalıcı toast var (hata ya da eylemli) | En yeni kalıcı toast kapanır; odak toast'taysa `odakGeri`'ye taşınır (Tur 3 #20) |

---

## 12. Tablo

```html
<div class="ck-tablo-kap">
  <table class="ck-tablo ck-tablo--kart" id="firsat-tablo">
    <caption class="ck-gizli">Açık fırsatlar</caption>
    <thead>
      <tr data-etiket="Sırala:">
        <th scope="col" aria-sort="none"><button type="button">Fırsat</button></th>
        <th scope="col">Aşama</th>
        <th scope="col" class="ck-sayi" aria-sort="none"><button type="button">Tutar</button></th>
        <th scope="col"><span class="ck-gizli">Eylemler</span></th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td class="ck-tablo__ana" data-etiket="Fırsat">Işık Gıda yıllık lisans<span class="ck-tablo__ikincil">Ayşe Işık · 2 gün önce</span></td>
        <td data-etiket="Aşama"><span class="ck-rozet ck-rozet--bilgi">Teklif</span></td>
        <td class="ck-sayi" data-etiket="Tutar" data-deger="184000">₺184.000</td>
        <td class="ck-tablo__eylem"><button type="button" class="ck-btn ck-btn--hayalet ck-btn--ikon" aria-label="Sil: Işık Gıda yıllık lisans">…</button></td>
      </tr>
    </tbody>
  </table>
  <p class="ck-gizli ck-tablo-durum" role="status"></p>
</div>
```

- **Sıralama**: sıralanabilir başlık `aria-sort` + içinde `button`. Kit tıklamada artan/azalan çevirir, diğer başlıkları `none` yapar ve `.ck-tablo-durum`'a "Tutar, azalan" yazar. `.ck-sayi` sütunu sayısal sıralanır: önce `data-deger`, yoksa hücre metni TR biçimiyle okunur (`1.250,50 ₺` → 1250.5, `%12,5` → 12.5, `−3` → −3). Okunamayan değer her iki yönde de sona gider (Tur 1 #26). Diğer sütunlar `Intl.Collator('tr')` ile sıralanır (Ç, Ğ, İ, Ö, Ş, Ü doğru yerde).
- **Kart kipi** (`ck-tablo--kart`): ≤ 560 px'te her satır karta döner, `data-etiket` değerleri hücre etiketi olur, `.ck-tablo__ana` kart başlığıdır, eylem sağ üste geçer. Yatay kaydırma olmaz (STANDART §4.1). `sayfa-denetim` ≤ 560 px'te `display: table` kalan görünür tabloyu HATA sayar (Tur 3 #13). Kart kipine gerçekten uymayan (ör. 2 sütunlu, dar) tablo `data-ck-tablo-izin` taşır; bulgu uyarıya iner ve gerekçe yanına HTML yorumu olarak yazılır.
- **Sayılar**: `.ck-sayi` sağa hizalı ve `tabular-nums`. Para birimli, `tr-TR` biçimli (`ck.tr.para`).
- **Durum satırı**: süzme ve sıralama sonucu (`12 fırsat gösteriliyor`) `.ck-tablo-durum`'a yazılır.
- **Boş sonuç**: süzme sonucu boşsa tablonun altında `.ck-durum` gösterilir, tablo başlığı kalmaz.
- **Yoğunluk**: satır 40 px; `data-density="sik"` 32 px; dokunmatikte 48 px, dokunmatik + sık 44 px (satır tıklanabilir hedef olabilir; WCAG 2.5.5 / Apple HIG 44; Tur 1 #32).

ARIA: `caption` (gizli olabilir), `th[scope=col]`, `aria-sort`, durum satırı `role="status"`.

Klavye: Tab sıralama düğmelerine ve satır eylemlerine gider; Enter/Space sıralar. Satırın tamamı tıklanabilir yapılacaksa ana hücredeki bağlantı genişletilir (`::after`), satıra `tabindex` verilmez.

---

## 13. KPI, rozet, uyarı, ilerleme

KPI grubu bir tanım listesidir:

```html
<dl class="ck-kpi-grup">
  <div class="ck-kpi ck-kpi--ana">
    <dt class="ck-kpi__etiket">Açık fırsat değeri</dt>
    <dd class="ck-kpi__deger">₺2,4 mn</dd>
    <dd class="ck-kpi__degisim"><span class="ck-kpi__yon ck-kpi__yon--artis">↑ %12,4</span> geçen aya göre</dd>
  </div>
</dl>
```

- Grup tek yüzeydir (Tur 3 #25): KPI'lar ayrı kart değil, 1 px `--ck-line` bölücüyle ayrılmış tek blok
  (dış kenar ve `--ck-r-lg` yalnız grupta). Grup dışında tek başına `.ck-kpi` kart görünümünü korur. Zorlanmış renk
  kipinde bölücüler `CanvasText` ile görünür kalır.
- Satırda en çok 4 KPI; biri `--ana` olabilir. Değer `--ck-fw-kpi` (Inter 600; 32 px'te 700 kaba, Tur 1 #38), `tabular-nums`.
- Değişim yönü yalnız renkle verilmez: ok + işaret + metin (WCAG 1.4.1).

Rozet: `ck-rozet` + `--ok` · `--uyari` · `--hata` · `--bilgi` · `--marka`; noktalı biçim için içine `span.ck-rozet__nokta`. Rozet metni durumu tek kelimeyle söyler.

Aşama ≠ durum (Tur 3 #24; STANDART §1.9): süreç aşaması (Keşif, Görüşme, Teklif …) renkli dolgu almaz. Nötr rozet
+ 6 px nokta kullanılır; nokta aşamanın erken/ileri olduğunu gösterir, metin anlamı taşır (WCAG 1.4.1):

```html
<span class="ck-rozet"><span class="ck-rozet__nokta ck-rozet__nokta--erken"></span>Görüşme</span>
<span class="ck-rozet"><span class="ck-rozet__nokta ck-rozet__nokta--ileri"></span>Teklif</span>
<span class="ck-rozet ck-rozet--ok">Kazanıldı</span>
```

| Nokta | Renk | Ne zaman |
|---|---|---|
| `--erken` | `--ck-line-strong` | Erken aşama (ilk temas, görüşme) |
| `--ileri` | `--ck-brand-mark` | Kapanışa yakın aşama (teklif, pazarlık) |

Renkli dolgu yalnız sonuçtadır (`--ok` kazanıldı, `--hata` kaybedildi). `--bilgi` (mavi) aşama için kullanılmaz;
yalnız bilgi uyarısı ve bilgi rozetinde kalır.

Uyarı (sayfa içi, kalıcı):

```html
<div class="ck-uyari ck-uyari--uyari" role="status">
  <div class="ck-uyari__govde">
    <p class="ck-uyari__baslik">LinkedIn verisi 3 saattir güncellenmedi</p>
    <p class="ck-uyari__metin">Diğer kaynaklar güncel. Bağlantıyı yenileyince eksik veri tamamlanır.</p>
  </div>
  <div class="ck-uyari__eylem"><button type="button" class="ck-btn ck-btn--ikincil">Bağlantıyı yenile</button></div>
</div>
```

Türler: varsayılan (bilgi, nötr), `--ok`, `--uyari`, `--hata`. Hata uyarısı `role="alert"` taşır, diğerleri `role="status"`.

İlerleme: `<progress class="ck-ilerleme" value="64" max="100" aria-label="İçe aktarma ilerlemesi">%64</progress>`. Süresi bilinmeyen işte iskelet ya da `aria-busy` kullanılır, dönen gösterge 1 sn'den kısa işlerde gösterilmez.

---

## 14. Durumlar

STANDART §3 her veri bölgesinin altı durumunu tanımlar. Hepsi aynı `.ck-durum` iskeletini kullanır: ikon, başlık, metin, tek eylem.

| Durum | Sınıf | Rol | Metin kuralı |
|---|---|---|---|
| Boş (ilk kullanım) | `ck-durum` | — | Ne olacağını söyle + tek birincil eylem |
| Boş (süzme sonucu) | `ck-durum` | — | "Bu süzgeçle fırsat yok" + "Süzgeci temizle" |
| Yükleniyor | `ck-iskelet--*` | `aria-busy="true"` + gizli `role="status"` | Nihai boyutta iskelet; CLS 0 |
| Hata | `ck-durum ck-durum--hata` | `role="alert"` | `ck.hataMetni()` başlığı + "Tekrar dene"; isteğe bağlı `ck-durum__kod` |
| Kısmi | `ck-uyari ck-uyari--uyari` | `role="status"` | Neyin eksik olduğunu ve verinin geri kalanının güvenilir olduğunu söyle |
| Yetki yok | `ck-durum ck-durum--izin` | — | Kimden izin isteneceğini söyle |
| Kilitli (plan) | `ck-kilitli` > `[inert]` içerik + `ck-kilit-kart ck-durum ck-durum--kilit` | — | Kazancı söyle + "Planı yükselt" |

```html
<!-- Yükleniyor -->
<div class="ck-kart__govde" aria-busy="true" aria-describedby="d2-durum">
  <p class="ck-gizli" id="d2-durum" role="status">Fırsatlar yükleniyor</p>
  <div class="ck-iskelet ck-iskelet--baslik ck-iskelet--w60"></div>
  <div class="ck-iskelet ck-iskelet--satir"></div>
  <div class="ck-iskelet ck-iskelet--satir ck-iskelet--w80"></div>
</div>

<!-- Hata -->
<div class="ck-durum ck-durum--hata" role="alert">
  <svg class="ck-ikon ck-durum__ikon" aria-hidden="true"><use href="#i-uyari"/></svg>
  <h3 class="ck-durum__baslik">Bağlantı kurulamadı</h3>
  <p class="ck-durum__metin">İnternet bağlantınızı kontrol edip tekrar deneyin.</p>
  <div class="ck-durum__eylem"><button type="button" class="ck-btn ck-btn--ikincil">Tekrar dene</button></div>
  <p class="ck-durum__kod">Hata kodu: AG-503</p>
</div>

<!-- Kilitli -->
<div class="ck-kilitli">
  <div class="ck-kart__govde" inert><!-- örnek iskelet ya da bulanık önizleme --></div>
  <div class="ck-kilit-kart ck-durum ck-durum--kilit">
    <h3 class="ck-durum__baslik">Rakip takibi Pro planda</h3>
    <p class="ck-durum__metin">Rakiplerinizin fiyat ve ilan değişikliklerini her sabah özet olarak alın.</p>
    <div class="ck-durum__eylem"><a class="ck-btn ck-btn--birincil ck-btn--b" href="/plan">Planı yükselt</a></div>
  </div>
</div>
```

Hata akışı:

```js
try { veri = await getir('/api/firsatlar'); }
catch (err) {
  const h = ck.hataMetni(err);            // ham err.message ASLA gösterilmez
  if (h.giris) return girisSayfasinaGit();
  durumuGoster({ baslik: h.baslik, metin: h.metin, tekrar: h.tekrar, kod: h.kod });
}
```

`ck.hataMetni(err)` çevirdiği durumlar: çevrim dışı / `TypeError` (ağ), `AbortError` (zaman aşımı), 401 (`giris: true`), 403, 404, 409, 400/422, 429 ve varsayılan (`kod` = HTTP durum kodu). Türkçe ve İngilizce metin `<html lang>`'a göre seçilir.

---

## 15. İkon

- Tek aile, 24×24 `viewBox`, 1,75 px çizgi; görünür boyut 20 (`ck-ikon`) ya da 16 (`ck-ikon--k`).
- Önerilen yol: sayfa başında SVG sprite (`<symbol id="i-…">`) + `<svg class="ck-ikon" aria-hidden="true"><use href="#i-…"/></svg>`. Ağ isteği yok, CSP uyumlu.
- JS'ten: `ck.ikon('M6 6l12 12M18 6L6 18', true)` (ikinci argüman küçük boy).
- Emoji ikon olarak kullanılmaz.

---

## 15a. Katman sırası (z-index)

Yalnız `--ck-z-*` (Tur 3 #8, #34; sabit sayı ve `calc()` aritmetiği `z-sabit` HATA'sıdır):

| Token | Değer | Ne |
|---|---|---|
| `--ck-z-yapiskan` | 10 | Yapışkan tablo başlığı |
| `--ck-z-bar` | 30 | Üst bar, alt sekme çubuğu |
| `--ck-z-scrim` | 39 | Çekmece örtüsü |
| `--ck-z-side` | 40 | Mobil çekmece |
| `--ck-z-acilir` | 50 | Açılır panel, menü |
| `--ck-z-toast` | 70 | Toast bölgesi |
| `--ck-z-ipucu` | 80 | İpucu |
| `--ck-z-skip` | 90 | "Ana içeriğe geç": odaklanınca toast ve ipucunun da üstünde (WCAG 2.4.1) |

`<dialog>` üst katmanda (top layer) açılır, z-index gerekmez.

---

## 16. JS API özeti

| API | İmza | Not |
|---|---|---|
| `ck.surum` | `'1.3.0'` | Uygulama uyumluluk denetimi için |
| `ck.baslat(kok?)` | `(Element?) → void` | Sonradan eklenen DOM'u bağlar (otomatik bağlama yalnız ilk yüklemede çalışır). Aynı öğeyi iki kez bağlamaz |
| `ck.el(etiket, oz, ...cocuk)` | `→ Element` | `class`, `text`, `dataset`, `on<olay>` destekli; metin `textContent` ile girer |
| `ck.ikon(yol, kucuk?)` | `→ SVGElement` | `aria-hidden`, `focusable=false` |
| `ck.toast(o)` | `{metin, tur, eylem, eylemFn, sure, odakGeri} → {kapat, el}` | §10 |
| `ck.onayla(o)` | `{baslik, metin, tamam, iptal, tehlike} → Promise<boolean>` | §9 |
| `ck.modal.ac(dlg, tetik?)` / `ck.modal.kapat(dlg, deger?)` | | §9 |
| `ck.cekmece.ac(tetik?)` / `ck.cekmece.kapat(odakGeri?)` | | §2 |
| `ck.alanHata(girdi, mesaj?)` | | Mesajsız çağrı temizler |
| `ck.formDogrula(form)` | `→ boolean` | İlk hatalı alana odaklanır |
| `ck.hataMetni(err)` | `→ {baslik, metin, tekrar, giris?, kod?}` | §14 |
| `ck.tabloSirala(th)` | | Koddan sıralama |
| `ck.tr.kucuk(s)` / `ck.tr.buyuk(s)` | | `tr-TR`: "istanbul" → "İSTANBUL", "IŞIK" → "ışık" |
| `ck.tr.katla(s)` / `ck.tr.icerir(metin, aranan)` | | Aramada İ/ı/ş/ğ/ü/ö/ç farkını yok sayar ("sirket" ⇄ "Şirket") |
| `ck.tr.karsilastir(a, b)` | | `Intl.Collator('tr', {numeric: true})` |
| `ck.tr.sayi(n, ondalik?)` | | `184.000` |
| `ck.tr.para(n, birim?)` | | `₺184.000,00`; EN sayfada `$` |
| `ck.tr.yuzde(oran, ondalik?)` | | `0.124` → `%12,4` |
| `ck.tr.tarih(t, secenek?)` | | `6 Ara 2026` |
| `ck.tr.goreli(t)` | | `2 gün önce`, `az önce` |

Denetim öznitelikleri (kit JS'i okumaz; yalnız `kontrol/sayfa-denetim.mjs` kullanır):

| Öznitelik | Nereye | Ne için |
|---|---|---|
| `data-ck-birincil` | Sayfanın asıl eylemi (bir tane) | `kabuk`: ilk ekranda / dar ekranda görünür mü (§3) |
| `data-ck-perf="menu\|sekme\|filtre\|form"` | INP ölçümünde tıklanacak öğe | `--performans`: sabit etkileşim listesi; yoksa ilk eşleşme seçilir ve uyarı yazılır |
| `data-ck-perf-disla` | Ölçülmemesi gereken öğe (ör. çıkış) | `--performans` bu öğeye hiç tıklamaz |

Olaylar: `ck-tema` (`document`, `{secim, koyu}`), `ck-secim` (segment grubu, `{deger, oge}`), `ck-sekme` (`.ck-sekmeler`, `{sekme}`).

Dil: `ck.*` metinleri `<html lang>` `en` ile başlıyorsa İngilizcedir. Sayfa içinde dil değişirse `lang` değiştirmek yeterlidir.
