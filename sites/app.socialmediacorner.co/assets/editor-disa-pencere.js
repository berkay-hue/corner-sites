/* editor-disa-pencere.js?v=f13 — SMC Editör E4 (+E6c-ek, E4-ek, puan turu 2, puan turu 3: iptal edilemeyen Esc): MP4 dışa aktarma penceresi + kalan boş durumlar + mobil (<600 px) alt çubuk
   (window.smcEditorDisaPencere). Hat (editor-disa.js) DEĞİŞMEZ: pencere yalnız editor.js'in disaBaslat / iptal yolunu çağırır
   ve ilerleme/bitiş bildirimlerini (DP.ilerle, DP.bitti) gösterir.
   Durum makinesi (saf, Node testli): kapali → ayar → aktariliyor → bitti | hata | iptal; aktarılırken kapatma isteği → onay
   (pencere içi "aktarma iptal edilsin mi?", confirm() yok) → vazgeç (aktariliyor; Esc de) | iptalOnay (iptal).
   Hazır sonuç (editor.js SON: Blob + yayın kartı, U.disa içinde) yaşıyorsa pencere yeniden açılınca bitti'de açılır (acSonuc);
   ayar'dan "Hazır videoya dön" ile bitti'ye dönülür (sonuc). Pasif düğmeye (Başlat, mobil çubuk) tıklama kit'ten önce
   pencere yakalama aşamasında açıklanır (kit aria-disabled tıklamasını document yakalamada keser).
   Pencere: #dlg-ed-disa (editor.html iskeleti). Açılışta odak ilk denetime (seçili oran), kapanışta tetiğe (smc-hesap dlgAc dönüşü).
   Esc/arka plan/kapat aktarılırken onaya gider. Oran bu dışa aktarmaya özel (proje oranı değişmez); kalite = kısa kenar
   (1080/720/480; hattın o.kisa'sı; 1080 kodlanamazsa hat 720'ye düşer ve uyarır). Ön denetim sinirDenetle + klipUyari ile
   (E6c-ek: aynı klibin sinir_klip_sure / _kirp / _webm satırı klipUyari satırını tekrarlamaz; WebM süresi okunamayan klip
   engellemeyen 'uyari' satırıdır).
   E4-ek: bitti'de kartın "Yayınla / Paylaş" düğmesi altlığın sağına taşınır (ikincil solda, birincil sağda; tek öğe, aynı
   işleyici) ve odak ona gider; mobilde altlık tam genişlik sütun, DOM sırası = görsel sıra (birincil en altta). Yayın kartı
   açılınca (aria-expanded="true") altlıktaki düğme ikincile döner; odağı editor.js karta verir.
   puan turu 2 (#4): hata durumunda mesajın altına destek için "Kod: …" satırı (DP.bitti üçüncü argümanı; yalnız tur hata).
   f7 (puan turu 3 inceleme): bitti/hata/iptal/ayar'da iptal edilemeyen Esc pencereyi close olayı olmadan kapatırsa durum
   olaydan sonra 'kapali'ya çekilir, odak tetiğe döner; yeniden açılış onay düzeninde ve odak doğrudan "Aktarmaya devam et"te
   (autofocus; başlıktan geçmez); onayda arka plan tıklaması odağı "Aktarmaya devam et"te tutar.
   f8 (UX adım 2 / E2): hata ve iptal tek eylem sözlüğü ve tek sıra (Kapat · Ayarları değiştir · birincil "yeniden dene"); kodlama
   hatasında alt kalite varsa tek tık "720p ile yeniden dene" (kalite segmenti düşer); gövde başlığı tekrarlamaz ve editörün durum
   görünümünde (o.durumYaz; kod ck-durum__kod'da).
   f9 (UX adım 2 inceleme): alt kalite yalnız başlatma kesinleşince segmente yazılır (başlamazsa düğme "720p ile yeniden dene" kalır);
   'kayit' kodunda kalite önerilmez; kalite düşürüldüyse gövde "ayarların korundu" yerine düşürülen kaliteyi söyler.
   f10 (UX adım 3 / E3, I50–I52, O4): kalite seçiminin yanında tahmini dosya boyutu (boyutTahmin: kodlayıcının gerçek ayarı,
   video-kodla bitHizi(süre) + SES_BIT; değişken bit hızında üst sınır, 25 MB'ı geçmez: "≈ 11 MB'a kadar"); yüzde, çubuk (kit progress.ck-ilerleme) ve aşama metni
   tek kaynaktan (ilerlemeGoster(y, asama): aşama koduyla; değer bilinmiyorsa % yok, çubuk 0'da, aria-busy); kalan süre yalnız ölçülen
   aşamada; ekran okuyucuya yalnız aşama değişimi ve %25/50/75. Başlıktaki X kalktı: her durumda tek kapatma yolu altlıkta (Kapat;
   aktarılırken "Aktarmayı iptal et") + Esc, editörün öbür pencereleriyle aynı. Altlık düğme sıraları (Berkay kararı) değişmedi.
   f11 (E3 inceleme): boyut tahmini min(hedef · süre / 8, 25 MB) (yeniden kodlama dalı yok; sayı süreyle artar), metin "≈ 11 MB'a kadar" /
   "≈ 11 MB at most"; denetimde çubuk value 0 (belirsiz progress yok); Kapat ile kapanınca da odak tetiğe (Esc ile aynı).
   f12 (Klibi değiştir inceleme): Kütüphane penceresi değiştirme kipindeyken "bu türde dosya yok" bloğunun eylemi seçili klibi değiştirir
     (#ed-degistir-pc), açıklaması kipe göre; boş projede alt çubuğun "Ekle"si önizleme alanındaki "Kütüphaneden seç"i açar (odak dönüşü).
   f13: içerik f12 ile aynı; ?v yayın öncesi bir kez daha artırıldı (f12 yerel ölçümde çağrıldı).
   Klasik <script defer>: editor-disa.js SONRA, editor.js ÖNCE yüklenir. Node testlerinde module.exports. */
(function (kok) {
  'use strict';

  /* ---------- saf durum makinesi ---------- */
  var DURUMLAR = ['kapali', 'ayar', 'aktariliyor', 'onay', 'bitti', 'hata', 'iptal'];
  var GECIS = {
    kapali: { ac: 'ayar', acSonuc: 'bitti' },
    ayar: { baslat: 'aktariliyor', kapat: 'kapali', sonuc: 'bitti' },
    aktariliyor: { kapat: 'onay', iptal: 'iptal', bitti: 'bitti', hata: 'hata' },
    onay: { vazgec: 'aktariliyor', iptalOnay: 'iptal', iptal: 'iptal', bitti: 'bitti', hata: 'hata' },
    bitti: { kapat: 'kapali', ayarla: 'ayar' },
    hata: { kapat: 'kapali', baslat: 'aktariliyor', ayarla: 'ayar' },
    iptal: { kapat: 'kapali', baslat: 'aktariliyor', ayarla: 'ayar' }
  };
  /* gecis(durum, olay) → yeni durum; geçersiz olayda durum aynı kalır */
  function gecis(d, olay) {
    var t = Object.prototype.hasOwnProperty.call(GECIS, d) ? GECIS[d] : null;
    return t && Object.prototype.hasOwnProperty.call(t, olay) ? t[olay] : d;
  }
  /* calisiyor(d) → kapatma onaya mı gider */
  function calisiyor(d) { return d === 'aktariliyor' || d === 'onay'; }
  /* bitisOlay(tur) → disaBitir türü (ok | hata | bilgi=iptal) → olay */
  function bitisOlay(tur) { return tur === 'ok' ? 'bitti' : (tur === 'bilgi' ? 'iptal' : 'hata'); }

  /* kalanSn(t0, r0, t, r) → kalan saniye (yuvarlanmış) | null. 2 sn ve %2 ilerlemeden önce tahmin yok. */
  function kalanSn(t0, r0, t, r) {
    var dt = t - t0, dr = r - r0;
    if (!(dt >= 2000) || !(dr >= 0.02) || !(r < 1)) return null;
    var s = Math.max(1, Math.round((1 - r) * dt / dr / 1000));
    return s < 60 ? Math.ceil(s / 5) * 5 : Math.round(s / 10) * 10;
  }
  /* esik(onceki, yeni) → geçilen dönüm noktası (25/50/75) | 0: canlı bölge seyrek konuşur */
  function esik(onceki, yeni) {
    var e = [75, 50, 25];
    for (var i = 0; i < e.length; i++) if (onceki < e[i] && yeni >= e[i]) return e[i];
    return 0;
  }
  function yuzdeMetin(y, dil) { return dil === 'en' ? y + '%' : '%' + y; }
  /* asamaYalin(m) → "Kodlanıyor… %37" / "Encoding… 37%" → yüzde ayrı gösterildiği için sondaki yüzde atılır */
  function asamaYalin(m) { return String(m || '').replace(/\s*(%\d+|\d+%)\s*$/, ''); }

  /* ---------- UX adım 3 (E3, I50): tahmini dosya boyutu ----------
     Kodlayıcının GERÇEK ayarından: video bit hızı K.bitHizi(süre) (video-kodla: min(8 Mbps, 25 MB·8/süre·0,9)), ses K.SES_BIT (128 kbps,
     ses izi varsa). Bit hızı kaliteye (kısa kenar) bağlı değil: 1080p / 720p / 480p aynı hedefle kodlanır, bu yüzden tahmin kaliteden bağımsızdır.
     K (SmcVideoKodla) yoksa ya da süre 0 ise 0 döner (gösterilmez; uydurma sayı yok).
     Bit hızı kodlayıcının ortalama HEDEFİdir (değişken bit hızı): sade görüntü bunun altında kalır (ölçüm: 8 sn test deseni 1080p'de tahmin
     ≈ 8,1 MB, gerçek 0,33 MB). Bu yüzden metin "≈ … MB'a kadar" der. E3 inceleme (#1): tahmin = min(hedef · süre / 8, K.SINIR). Hattın 25 MB
     üstü yeniden kodlaması tahmine KATILMAZ: ilk geçiş 25 MB altında kalırsa dosya olduğu gibi döner, "kadar" sınırı yanlış olurdu
     (157 sn'de 21 MB < 150 sn'de 25 MB gibi süreyle ters giden sayı da çıkardı). Böylece sayı süreyle artar ve 25 MB'ı geçmez. */
  function boyutTahmin(sure, sesVar, K) {
    var s = Number(sure);
    if (!(s > 0) || !K || typeof K.bitHizi !== 'function') return 0;
    var v = Number(K.bitHizi(s)) || 0, a = sesVar ? Number(K.SES_BIT) || 0 : 0, sinir = Number(K.SINIR) || Infinity;
    return Math.round(Math.min((v + a) * s / 8, sinir));
  }
  /* sesVarMi(json) → çıktıda ses izi olur mu (hattın sesGerek'i: video klip ya da müzik/seslendirme) */
  function sesVarMi(js) {
    var kl = js && Array.isArray(js.klipler) ? js.klipler : [];
    return kl.some(function (k) { return !!k && k.tur !== 'gorsel'; }) || !!(js && ((js.muzik && typeof js.muzik === 'object') || (js.seslendirme && typeof js.seslendirme === 'object')));
  }
  /* boyutMetin(bayt, dil) → "≈ 18 MB" / "≈ 2,5 MB" (TR virgül) / "≈ 2.5 MB"; 10 MB altı tek ondalık, üstü tam sayı; 0 → '' */
  function boyutMetin(b, dil) {
    var mb = Number(b) / 1e6;
    if (!(mb > 0)) return '';
    var t = mb < 10 ? (Math.max(0.1, Math.round(mb * 10) / 10)).toFixed(1) : String(Math.round(mb));
    if (/\.0$/.test(t)) t = t.slice(0, -2);
    return '≈ ' + (dil === 'en' ? t : t.replace('.', ',')) + ' MB';
  }

  /* ---------- UX adım 3 (E3, I51, O4): ilerleme tek kaynaktan ----------
     ilerlemeGoster(y, asama, dil, D) → {deger: 0..100 | null (bilinmiyor), metin, kalan: bool}. Yüzde, çubuk ve aşama metni AYNI
     (y, asama) çiftinden üretilir; aşama metni hattın aşama kodundan gelir (gelen serbest metinden değil), böylece "%37 · Klipler
     denetleniyor…" gibi çelişki olmaz. denetim (ya da henüz kod yok) → değer bilinmiyor; ses/kodlama/kayit/yeniden → değer + kalan süre;
     yaziliyor → %100, kalan süre yok. Bilinmeyen kod → genel "Dışa aktarılıyor…" (denetim metni sanılmaz). */
  var OLCULEN = { ses: 1, kodlama: 1, kayit: 1, yeniden: 1 };
  function ilerlemeGoster(y, asama, dil, D) {
    var a = String(asama || ''), v = Math.max(0, Math.min(100, Math.round(Number(y) || 0)));
    var dm = function (k) { return D && typeof D.metin === 'function' ? asamaYalin(D.metin(dil, k, { p: v })) : ''; };
    if (!a || a === 'denetim') return { deger: null, metin: dm('denetim') || metin(dil, 'suruyor'), kalan: false };
    var m = OLCULEN[a] || a === 'yaziliyor' ? dm(a) : '';
    if (!m || m === a) m = metin(dil, 'suruyor');
    return { deger: a === 'yaziliyor' ? 100 : v, metin: m, kalan: !!OLCULEN[a] };
  }

  var M = {tr:{
    oran_not:'Yalnız bu dışa aktarma için; projenin oranı değişmez.',
    tamam:'{n} klip, {sure}. Çıktı {w}×{h} piksel.',
    klip_n:'{n}. klip: {m}',
    baslat:'Dışa aktarmayı başlat',
    kapat:'Kapat',
    x:'Pencereyi kapat',
    iptal_et:'Aktarmayı iptal et',
    onay_b:'Aktarma iptal edilsin mi?',
    onay_d:'Şimdiye kadarki ilerleme kaybolur; dosya oluşmaz.',
    devam:'Aktarmaya devam et',
    kalan:'Yaklaşık {t} kaldı',
    kalan_hesap:'Kalan süre hesaplanıyor…',
    bitti_b:'Dışa aktarma tamamlandı',
    hata_b:'Dışa aktarma tamamlanamadı',
    iptal_b:'Dışa aktarma iptal edildi',
    yeniden:'Yeniden dene',
    yeniden_k:'{k}p ile yeniden dene',
    kod:'Kod: {k}',
    hata_dusuk:'Video bu cihazda kodlanırken durdu. {k}p gibi daha düşük bir kalite çoğu zaman sorunsuz biter.',
    hata_d:'Ayarların korundu; yeniden deneyebilir ya da ayarları değiştirebilirsin.',
    hata_d_k:'Kalite {k}p\'ye düşürülmüştü; yeniden deneyebilir ya da ayarları değiştirebilirsin.',
    iptal_d:'Dosya oluşturulmadı; ayarların olduğu gibi duruyor.',
    ayarla:'Ayarları değiştir',
    ornek:'Örnek kipte dışa aktarma yapılmaz. Giriş yapınca bu pencereden MP4 alırsın.',
    baslamadi:'Dışa aktarma başlamadı. Sayfayı yenileyip yeniden dene.',
    engel_not:'Önce bu sorunu düzelt; dışa aktarma ondan sonra açılır.',
    engel_tik:'Dışa aktarma henüz başlatılamaz: {m}',
    sonuca:'Hazır videoya dön',
    mb_bos:'Önce çizelgeye klip ekle; bu düğme ondan sonra açılır.',
    mb_kapali:'{m} şu an kullanılamıyor.',
    yuzde:'%{p} tamamlandı',
    asama_degisti:'{m}',
    suruyor:'Dışa aktarılıyor…',
    boyut:'Dosya boyutu: {b}\'a kadar',
    mb_ad:'Editör kısayolları',
    oynat:'Oynat',
    durdur:'Durdur',
    bol:'Böl',
    ekle:'Ekle',
    denetci:'Denetçi',
    disa:'Dışa aktar',
    bos_liste_b:'İlk projeni oluştur',
    bos_liste_eylem:'Yeni proje oluştur',
    bos_sec_b:'Kütüphanende bu türde dosya yok',
    bos_sec_d:'Bilgisayarındaki dosyayı doğrudan çizelgeye ekleyebilirsin.',
    bos_sec_d_deg:'Bilgisayarındaki dosyayı doğrudan seçili klibin yerine koyabilirsin.',
    bos_sec_eylem:'Bilgisayarından yükle',
    onek_hata:'Engel: ',
    onek_uyari:'Uyarı: '
  },en:{
    oran_not:'For this export only; the project ratio stays the same.',
    tamam:'{n} clips, {sure}. Output {w}×{h} pixels.',
    klip_n:'Clip {n}: {m}',
    baslat:'Start export',
    kapat:'Close',
    x:'Close window',
    iptal_et:'Cancel export',
    onay_b:'Cancel the export?',
    onay_d:'Progress so far is lost; no file is created.',
    devam:'Keep exporting',
    kalan:'About {t} left',
    kalan_hesap:'Estimating time left…',
    bitti_b:'Export finished',
    hata_b:'Export could not finish',
    iptal_b:'Export cancelled',
    yeniden:'Try again',
    yeniden_k:'Try again at {k}p',
    kod:'Code: {k}',
    hata_dusuk:'Encoding stopped on this device. A lower quality such as {k}p usually finishes without trouble.',
    hata_d:'Your settings are kept; you can try again or change the settings.',
    hata_d_k:'Quality had been lowered to {k}p; you can try again or change the settings.',
    iptal_d:'No file was created; your settings are unchanged.',
    ayarla:'Change settings',
    ornek:'Export is off in sample mode. Sign in to get an MP4 from this window.',
    baslamadi:'Export did not start. Reload the page and try again.',
    engel_not:'Fix this first; export unlocks after that.',
    engel_tik:'Export cannot start yet: {m}',
    sonuca:'Back to finished video',
    mb_bos:'Add a clip to the timeline first; this button unlocks after that.',
    mb_kapali:'{m} is not available right now.',
    yuzde:'{p}% done',
    asama_degisti:'{m}',
    suruyor:'Exporting…',
    boyut:'File size: {b} at most',
    mb_ad:'Editor shortcuts',
    oynat:'Play',
    durdur:'Pause',
    bol:'Split',
    ekle:'Add',
    denetci:'Inspector',
    disa:'Export',
    bos_liste_b:'Create your first project',
    bos_liste_eylem:'Create new project',
    bos_sec_b:'No files of this type in your Library',
    bos_sec_d:'You can add a file from your computer straight to the timeline.',
    bos_sec_d_deg:'You can put a file from your computer straight in place of the selected clip.',
    bos_sec_eylem:'Upload from computer',
    onek_hata:'Blocking: ',
    onek_uyari:'Warning: '
  }};
  function metin(dil, k, p) {
    var s = M[dil === 'en' ? 'en' : 'tr'], t = Object.prototype.hasOwnProperty.call(s, k) ? s[k] : k;
    return t.replace(/\{(\w+)\}/g, function (x, a) { return p && p[a] != null ? String(p[a]) : x; });
  }
  var BITMEZ = /\s*(Dışa aktarma başlamadı\.|Export did not start\.)\s*$/;

  var KLIP_SINIR = { sinir_klip_sure: 1, sinir_klip_kirp: 1, sinir_klip_webm: 1 };
  /* onDenetim(json, C, D, kisa, dil) → {engel:bool, satirlar:[{tur:'hata'|'uyari'|'tamam', metin}]} (saf; ağ yok) */
  function onDenetim(json, C, D, kisa, dil) {
    var kl = json && Array.isArray(json.klipler) ? json.klipler : [], satir = [], uzun = {};
    if (D && typeof D.klipUyari === 'function') kl.forEach(function (k, i) {
      var u = D.klipUyari(k, C);
      if (!u) return;
      var uy = !!(u.p && u.p.bilinmiyor);   // E6c-ek: süre okunamadı → engellemez
      if (!uy) uzun[i + 1] = true;
      satir.push({ tur: uy ? 'uyari' : 'hata', metin: metin(dil, 'klip_n', { n: i + 1, m: D.metin(dil, u.kod, u.p) }) });
    });
    var s = D && typeof D.sinirDenetle === 'function' ? D.sinirDenetle(json, C, kisa) : null;
    if (s && !(KLIP_SINIR[s.kod] && s.p && uzun[s.p.n])) satir.push({ tur: 'hata', metin: D.uyariMetin(s.kod, s.p, dil).replace(BITMEZ, '') });
    var engel = !!s || satir.some(function (x) { return x.tur === 'hata'; });
    if (!engel) {
      var o = C.oranBoyut(json.oran, kisa || 1080);
      satir.push({ tur: 'tamam', metin: metin(dil, 'tamam', { n: kl.length, sure: D.sureYaz(C.toplamSure(kl), dil), w: Math.round(o.w), h: Math.round(o.h) }) });
    }
    return { engel: engel, satirlar: satir };
  }

  /* kalite = çıktının kısa kenarı (hattın o.kisa'sı); editor.html #ed-dp-kalite data-deger değerleri */
  var KALITE = ['1080', '720', '480'];
  var ORAN = ['9:16', '4:5', '1:1', '16:9'];

  /* ---------- UX adım 2 (E2, I53/I54): sonuç dili ----------
     Hata ve iptal aynı eylem sözlüğünü kullanır: birincil her zaman "yeniden dene" ailesi, sıra Kapat · Ayarları değiştir · birincil.
     Kodlama kaynaklı hatada (DUSUK_KOD) bir basamak düşük kalite varsa birincil "720p ile yeniden dene" olur: tek tık kalite segmentini
     düşürüp aynı oranla yeniden başlatır.
     inceleme: 'kayit' listede yok — kayıt yolunda (MediaRecorder) bu kod ses bağlamının açılamaması ya da kaydın reddi demek;
     çözünürlük düşürmek çözmez. 'export_error' (kodsuz istisna: bellek, kare çizimi, paketleme) kalır: alt kalite yükü azaltır. */
  var DUSUK_KOD = ['kodlama', 'denetim', 'export_error'];
  /* dusukKalite(kalite, kod) → bir alt kalite ('720' | '480') | '' (alt yok ya da hata kalite kaynaklı değil) */
  function dusukKalite(k, kod) {
    if (DUSUK_KOD.indexOf(kod) < 0) return '';
    var i = KALITE.indexOf(String(k));
    return i >= 0 && i + 1 < KALITE.length ? KALITE[i + 1] : '';
  }
  /* eylemsiz(m): sonundaki "Yeniden dene." / "Please try again." cümlesi düşer (düğme zaten söylüyor) */
  function eylemsiz(m) {
    m = String(m == null ? '' : m);
    return m.replace(/(^|[.!?…])\s*(Yeniden dene|Try again|Please try again)\.$/, '$1').trim();
  }
  /* sonucGovde(tur, m, dil, genel, alt, dusen) → başlığın altındaki gövde metni (başlığı tekrarlamaz). tur ok → m; bilgi (iptal) → ne
     olduğunu ve ayarların korunduğunu söyler; hata → hattın özel nedeni (eylemsiz) ya da genel metinse alt kaliteli/genel açıklama.
     genel = hattın genel hata metni (D.metin(dil,'genel')). dusen = kalite "{k}p ile yeniden dene" ile düşürüldüyse o kalite ('720'|'480'):
     inceleme — o durumda "Ayarların korundu" doğru değil, metin kalitenin düşürüldüğünü söyler. */
  function sonucGovde(tur, m, dil, genel, alt, dusen) {
    if (tur === 'ok') return String(m == null ? '' : m);
    if (tur !== 'hata') return metin(dil, 'iptal_d');
    var g = eylemsiz(m), gg = eylemsiz(genel);
    if (!g || g === gg) return alt ? metin(dil, 'hata_dusuk', { k: alt }) : (dusen ? metin(dil, 'hata_d_k', { k: dusen }) : metin(dil, 'hata_d'));
    return g;
  }

  /* ---------- tarayıcı arayüzü ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  var IKON = {
    oynat: ['M8 5v14l11-7z'], durdur: ['M7 5h4v14H7z', 'M13 5h4v14h-4z'],
    bol: ['M6 3v18', 'M18 3v18', 'M12 7l-3 5 3 5', 'M12 7l3 5-3 5'],
    ekle: ['M12 5v14', 'M5 12h14'], denetci: ['M4 6h10', 'M18 6h2', 'M4 12h4', 'M12 12h8', 'M4 18h12', 'M20 18h0', 'M16 4v4', 'M10 10v4', 'M16 16v4'],
    disa: ['M12 4v11', 'M7 10l5 5 5-5', 'M5 20h14'], x: ['M6 6l12 12', 'M18 6L6 18'],
    proje: ['M3 6h7l2 2h9v11H3z', 'M12 11v5', 'M9.5 13.5h5'], dosya: ['M6 3h8l4 4v14H6z', 'M14 3v4h4', 'M12 11v6', 'M9 14l3-3 3 3']
  };
  function ikon(d, ad, sinif) {
    var s = d.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('class', 'ed-ikon' + (sinif ? ' ' + sinif : ''));
    (IKON[ad] || IKON.ekle).forEach(function (p) { var y = d.createElementNS(NS, 'path'); y.setAttribute('d', p); s.appendChild(y); });
    return s;
  }

  function kur(o) {
    var d = o.belge, g = o.kok || kok, dil = o.dil === 'en' ? 'en' : 'tr', C = o.C, D = g.smcEditorDisa;
    var T = function (k, p) { return metin(dil, k, p); };
    var $ = function (id) { return d.getElementById(id); };
    var dlg = $('dlg-ed-disa');
    var inst = { durum: function () { return durum; }, gec: gec, ac: ac, ilerle: ilerle, bitti: bitti, bosListe: bosListe, bosSec: bosSec };
    var durum = 'kapali', oran = null, kalite = '1080', secilen = '1080', son = { y: 0, asama: '', t0: 0, r0: 0 }, denetim = null, sonKod = '';
    /* UX adım 2 (E2): editörün durum görünümü (editor.js durumKur; yoksa düz metin) */
    var durumYaz = typeof o.durumYaz === 'function' ? o.durumYaz : null;
    function altKalite() { return durum === 'hata' ? dusukKalite(kalite, sonKod) : ''; }
    function el(tag, sinif, metinS, oz) {
      var x = d.createElement(tag); if (sinif) x.className = sinif; if (metinS != null) x.textContent = metinS;
      if (oz) Object.keys(oz).forEach(function (k) { x.setAttribute(k, oz[k]); });
      return x;
    }
    function btn(sinif, m, oz) { var b = el('button', sinif, m, oz); b.type = 'button'; return b; }
    /* tek canlı bölge; önceki bekleyen yazım iptal edilir (art arda iki duyuru yarışmaz). role=status öğelere (#ed-dp-not,
       #ed-dp-mesaj) yazılan metin ayrıca buraya yazılmaz (çift duyuru yok). */
    var canliZ = 0;
    function canli(m) {
      var c = $('ed-dp-canli'); if (!c) return;
      if (canliZ) g.clearTimeout(canliZ);
      c.textContent = ''; canliZ = g.setTimeout(function () { canliZ = 0; c.textContent = m; }, 60);
    }

    /* --- pencere --- */
    var U = {};
    if (dlg) {
      ['ed-dp-b', 'ed-dp-ayar', 'ed-dp-oran', 'ed-dp-kalite', 'ed-dp-boyut', 'ed-dp-liste', 'ed-dp-ilerleme', 'ed-dp-yuzde', 'ed-dp-cubuk',
        'ed-dp-asama', 'ed-dp-kalan', 'ed-dp-sonuc', 'ed-dp-sonuc-b', 'ed-dp-mesaj', 'ed-dp-kap', 'ed-dp-onay', 'ed-dp-devam',
        'ed-dp-iptal-onay', 'ed-dp-not', 'ed-dp-alt', 'ed-dp-kapat', 'ed-dp-sonuca', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat'].forEach(function (id) {
        U[id.slice(6).replace(/-(\w)/g, function (x, a) { return a.toUpperCase(); })] = $(id); // lint-izin: ASCII id anahtarı (ed-dp-foo-bar → fooBar)
      });
      if (U.oran) segKur(U.oran, function (v) { oran = v; denetle(); });
      if (U.kalite) segKur(U.kalite, function (v) { kalite = v; secilen = v; denetle(); });
      if (g.ck && typeof g.ck.baslat === 'function') { try { g.ck.baslat(dlg); } catch (_) { /* kit yoksa yerel tıklama */ } }
      /* Esc: aktarılırken onaya; onaydayken "Aktarmaya devam et" (onay kutusu kapanır, aktarma sürer).
         Puan 3: Chrome, araya kullanıcı etkinleşmesi girmeyen ikinci Esc'nin cancel olayını iptal edilemez yapar
         (preventDefault yok sayılır, pencere kapanır; close olayı da gelmeyebilir). O Esc durumu değiştirmez; pencere
         kapandıktan sonra (olay dışında) onayda yeniden açılır, odak "Aktarmaya devam et"e. */
      dlg.addEventListener('cancel', function (e) {
        if (e.cancelable === false) { if (calisiyor(durum)) yenidenAc(); else kapandiysaToparla(); return; }
        if (!calisiyor(durum)) return;
        e.preventDefault(); gec(durum === 'onay' ? 'vazgec' : 'kapat');
      });
      /* arka plan: aktarılırken onaya; onaydayken durum aynı kalır, odak (fare basışı pencereye aldı) "Aktarmaya devam et"e döner */
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg && calisiyor(durum)) {
          e.stopImmediatePropagation(); e.preventDefault(); gec('kapat');
          if (durum === 'onay' && U.devam && d.activeElement !== U.devam) U.devam.focus();
        }
      }, true);
      dlg.addEventListener('close', function () {
        if (calisiyor(durum)) { yenidenAc(); return; }
        durum = 'kapali'; ciz();
      });
      if (U.kapat) U.kapat.addEventListener('click', function () { gec('kapat'); });
      if (U.ayarla) U.ayarla.addEventListener('click', function () { gec('ayarla'); });
      if (U.sonuca) U.sonuca.addEventListener('click', function () { gec('sonuc'); });
      if (U.iptal) U.iptal.addEventListener('click', function () { gec('kapat'); });
      if (U.devam) U.devam.addEventListener('click', function () { gec('vazgec'); });
      if (U.iptalOnay) U.iptalOnay.addEventListener('click', function () { gec('iptalOnay'); });
      if (U.baslat) U.baslat.addEventListener('click', baslatTik);
    }
    /* aktarma sürerken kapanan pencereyi olaydan sonra (zamanlayıcıda) onay durumunda yeniden açar; açıksa dokunmaz.
       Onay düzeni açılıştan önce çizilir; "Aktarmaya devam et" autofocus'lu açılır (odak başlıktan geçmez). dlgAc (smc-hesap)
       tetiğe dönüş kaydını yeniden yazar. */
    var yenidenZ = 0;
    function yenidenAc() {
      if (yenidenZ) return;
      yenidenZ = g.setTimeout(function () {
        yenidenZ = 0;
        if (!calisiyor(durum) || dlg.open) return;
        var once = durum; durum = 'onay'; ciz();
        if (U.devam) U.devam.autofocus = true;
        try { if (o.dlgAc) o.dlgAc(dlg, o.tetik); else dlg.showModal(); } catch (_) { durum = once; ciz(); return; }
        finally { if (U.devam) U.devam.autofocus = false; }
        odakla(null);
      }, 0);
    }
    /* iş bitmişken (ayar/bitti/hata/iptal) iptal edilemeyen Esc pencereyi kapatır; close olayı gelmeyebilir. Olaydan sonra hâlâ
       kapalıysa durum 'kapali'ya çekilir (bayat durum kalmaz) ve odak sayfada kaybolduysa tetiğe (ckOdak.geriVer) döner.
       close olayı geldiyse durum zaten 'kapali': dokunulmaz. */
    var toparlaZ = 0;
    function kapandiysaToparla() {
      if (toparlaZ) return;
      toparlaZ = g.setTimeout(function () {
        toparlaZ = 0;
        if (dlg.open || durum === 'kapali') return;
        durum = 'kapali'; ciz();
        var a = d.activeElement, t = o.tetik, O = g.ckOdak;
        if (a && a !== d.body && a.isConnected && !dlg.contains(a)) return;
        if (O && typeof O.geriVer === 'function') O.geriVer(t, ['h1']);
        else if (t && typeof t.focus === 'function') t.focus();
      }, 0);
    }
    /* E3 inceleme (#3): altlıktaki tek kapatma yolu (Kapat / iptal onayı) Esc ile aynı sonuca varır: odak tetiğe (Dışa aktar) döner.
       Tarayıcı close()'ta odağı showModal'dan önceki öğeye (fare tıklaması odak vermediyse başka bir düğmeye) geri verebilir; close
       olayından sonra (zamanlayıcıda) pencere hâlâ kapalıysa tetik odaklanır. Tetik gittiyse ckOdak görünür h1'e düşer. */
    var donZ = 0;
    function tetigeDon() {
      if (donZ || !dlg) return;
      donZ = g.setTimeout(function () {
        donZ = 0;
        if (dlg.open || durum !== 'kapali') return;
        var t = o.tetik, O = g.ckOdak;
        if (t && d.activeElement === t) return;
        if (O && typeof O.geriVer === 'function') O.geriVer(t, ['h1']);
        else if (t && t.isConnected !== false && typeof t.focus === 'function') t.focus();
      }, 0);
    }
    function segKur(gr, degis) {
      gr.addEventListener('ck-secim', function (ev) { var v = ev && ev.detail && ev.detail.deger; if (v) degis(v); });
      if (!(g.ck && typeof g.ck.baslat === 'function')) gr.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[role="radio"]') : null; if (!b) return;
        segSec(gr, b.getAttribute('data-deger')); degis(b.getAttribute('data-deger'));
      });
    }
    function segSec(gr, v) {
      Array.prototype.forEach.call(gr.querySelectorAll('[role="radio"]'), function (x) {
        var on = x.getAttribute('data-deger') === v; x.setAttribute('aria-checked', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1;
      });
    }
    function projeJson() { var p = o.proje && o.proje(); return p && p.json ? p.json : null; }
    function denetle() {
      if (!U.liste) return;
      var js = projeJson(); while (U.liste.firstChild) U.liste.removeChild(U.liste.firstChild);
      if (!js || !D || !C) { denetim = { engel: true, satirlar: [] }; boyutYaz(null); birincil(); return; }
      denetim = onDenetim(Object.assign({}, js, { oran: oran || js.oran }), C, D, Number(kalite), dil);
      denetim.satirlar.forEach(function (s, i) {
        var li = el('li', 'ed-dp-s ed-dp-s-' + s.tur, null, i === 0 && s.tur === 'hata' ? { id: 'ed-dp-engel' } : null);
        /* E6c-ek-2: uyarı satırı engelden ayrı simge ('i') ve renk alır; ekran okuyucu için görünmez önek (Engel:/Uyarı:) */
        li.appendChild(el('span', 'ed-dp-s-i', s.tur === 'tamam' ? '✓' : s.tur === 'uyari' ? 'i' : '!', { 'aria-hidden': 'true' }));
        if (s.tur === 'hata' || s.tur === 'uyari') li.appendChild(el('span', 'sr', T('onek_' + s.tur)));
        li.appendChild(el('span', null, s.metin)); U.liste.appendChild(li);
      });
      if (denetim.engel) U.liste.appendChild(el('li', 'ed-dp-s ed-dp-s-not', T('engel_not')));
      boyutYaz(js);
      birincil();
    }
    /* UX adım 3 (E3, I50): kalite grubunun altında tahmini dosya boyutu (boyutTahmin; kodlayıcı g.SmcVideoKodla). Süre 0, engel ya da
       kodlayıcı yoksa satır gizli (uydurma sayı yok). Kalite değişince de yeniden yazılır (bugün aynı sonucu verir; bkz. boyutTahmin). */
    function boyutYaz(js) {
      if (!U.boyut) return;
      var b = js && C && denetim && !denetim.engel ? boyutTahmin(C.toplamSure(Array.isArray(js.klipler) ? js.klipler : []), sesVarMi(js), g.SmcVideoKodla) : 0;
      var t = boyutMetin(b, dil);
      U.boyut.textContent = t ? T('boyut', { b: t }) : '';
      U.boyut.hidden = !t;
    }
    function birincil() {
      if (!U.baslat) return;
      var engel = durum === 'ayar' && denetim && denetim.engel;
      if (engel) { U.baslat.setAttribute('aria-disabled', 'true'); U.baslat.setAttribute('aria-describedby', 'ed-dp-liste'); }
      else { U.baslat.removeAttribute('aria-disabled'); U.baslat.removeAttribute('aria-describedby'); }
    }
    /* #ed-dp-not (role=status) ayar/hata/iptal'de görünür; yalnız gerçek durum değişiminde ve açılışta temizlenir */
    function notYaz(m) { if (!U.not) return; U.not.textContent = m || ''; U.not.hidden = !m; }
    function engelli() { return durum === 'ayar' && !!denetim && denetim.engel; }
    /* pasif Başlat'a tıklama: kit (bilesenler.js) tıklamayı keser; açıklama görünür nota yazılır, liste görünür alana kaydırılır */
    function engelAcikla() {
      var ilk = denetim && denetim.satirlar.filter(function (x) { return x.tur === 'hata'; })[0];
      notYaz(T('engel_tik', { m: ilk ? ilk.metin : T('engel_not') }));
      if (U.liste && typeof U.liste.scrollIntoView === 'function') U.liste.scrollIntoView({ block: 'nearest', behavior: azHareket() ? 'auto' : 'smooth' });
    }
    /* o.baslat → true (başladı) | metin (editörün başlamama nedeni) | yanlış değer */
    function baslatTik() {
      if (engelli()) { engelAcikla(); return; } // kit yoksa (aria-disabled tıklaması kesilmez) yedek yol
      if (o.ornek) { notYaz(T('ornek')); return; }
      /* UX adım 2 (E2, I53): "720p ile yeniden dene" bir basamak düşük kaliteyle aynı yoldan başlatır. inceleme: kalite segmenti yalnız
         başlatma kesinleşince (r === true) düşer; başlamazsa kalite ve düğme etiketi olduğu gibi kalır (sonraki tık 720'yi atlamaz). */
      var alt = altKalite(), k = alt || kalite;
      notYaz('');
      var js = projeJson();
      var r = o.baslat ? o.baslat({ oran: js && oran && oran !== js.oran ? oran : null, kisa: Number(k) }) : false;
      if (r === true) {
        if (alt) { kalite = alt; if (U.kalite) segSec(U.kalite, kalite); denetle(); }
        gec('baslat');
      } else notYaz(typeof r === 'string' && r ? r : T('baslamadi'));
    }
    function sonucVar() { return !!(U.kap && U.kap.querySelector('.ed-sonuc')); }
    function panelAl() {
      var p = o.panel && o.panel(); if (!U.kap || !p) return;
      Array.prototype.slice.call(U.kap.children).forEach(function (x) { if (x !== p && x.parentNode === U.kap) U.kap.removeChild(x); });
      if (p.parentNode !== U.kap) U.kap.appendChild(p);
    }
    function ac() {
      if (!dlg) { if (o.baslat) o.baslat(null); return; }
      if (dlg.open) return;
      var js = projeJson();
      oran = js && ORAN.indexOf(js.oran) >= 0 ? js.oran : '9:16';
      if (U.oran) segSec(U.oran, oran); if (U.kalite) segSec(U.kalite, kalite);
      panelAl(); notYaz('');
      /* hazır sonuç yaşıyorsa (pencere kapatılıp yeniden açıldı) indirme/yayın kartı kaybolmasın: bitti'de aç */
      durum = gecis('kapali', sonucVar() ? 'acSonuc' : 'ac');
      if (o.dlgAc) o.dlgAc(dlg, o.tetik); else dlg.showModal();
      ciz(); denetle();
      if (durum === 'bitti') { odakla('kapali'); return; }
      var ilk = U.oran && U.oran.querySelector('[aria-checked="true"]');
      if (ilk) ilk.focus(); else if (U.b) U.b.focus();
    }
    function gec(olay) {
      var once = durum, yeni = gecis(durum, olay);
      if (yeni === once) return durum;
      durum = yeni;
      if (once !== 'onay' && yeni !== 'onay') notYaz('');
      if (olay === 'iptalOnay' && o.iptal) o.iptal();
      if (yeni === 'aktariliyor' && once !== 'onay') { son = { y: 0, asama: '', t0: 0, r0: 0 }; ilerlemeYaz(0, ''); }
      if (yeni === 'kapali') { if (dlg && dlg.open) dlg.close(); ciz(); tetigeDon(); return durum; }
      ciz();
      if (olay === 'iptalOnay') { durum = gecis(durum, 'kapat'); if (dlg && dlg.open) dlg.close(); ciz(); tetigeDon(); return durum; }
      odakla(once);
      return durum;
    }
    function odakla(once) {
      var h = null;
      if (durum === 'ayar') h = U.oran && U.oran.querySelector('[aria-checked="true"]');
      else if (durum === 'aktariliyor') h = U.iptal;
      else if (durum === 'onay') h = U.devam;
      else if (durum === 'hata') h = U.baslat;
      else if (durum === 'iptal') h = U.baslat;
      else if (durum === 'bitti') h = (tasinan && tasinan.b) || (U.kap && U.kap.querySelector('.ed-sonuc button')) || U.kapat;
      if (!h || typeof h.focus !== 'function' || once === durum) return;
      h.focus();
      /* gizli kapta (ör. sonuç kutusu görünmezken) odak düşerse pencerenin Kapat'ına */
      if (d.activeElement !== h && U.kapat && h !== U.kapat) U.kapat.focus();
    }
    function goster(x, v) { if (x) x.hidden = !v; }
    /* E4-ek: bitti'de sonuç kartının birincili (editor.js sonucKur "Yayınla / Paylaş", .ed-sonuc-yayinla) altlığın sağına
       taşınır: tek öğe, aynı işleyici (çift düğme yok); altlıkta btn-kucuk düşer (44 px dokunma). bitti dışında (ayar, kapali…)
       kartta eski yerine döner. Kart bırakıldıysa (editor.js birak / yeni sonuç) taşınan düğme altlıktan çıkarılır.
       Yayın kartı açıkken (aria-expanded="true") düğme yalnız karta odak taşır: altlıkta ikincile döner (dolgu yanlış eylemde
       kalmaz); editor.js işleyicisinden SONRA çalışan dinleyici yeniden yerleştirir. */
    var tasinan = null, dinli = null;
    function yayinYerlestir(s) {
      var kart = U.kap && U.kap.querySelector('.ed-sonuc');
      if (tasinan && tasinan.kart !== kart) {
        if (tasinan.b.parentNode === U.alt) U.alt.removeChild(tasinan.b);
        tasinan.b.removeAttribute('data-ck-birincil'); tasinan = null;
      }
      if (s === 'bitti' && kart && U.alt) {
        if (!tasinan) {
          var b = kart.querySelector('.ed-sonuc-yayinla');
          if (!b || !b.parentNode) return;
          tasinan = { b: b, kart: kart, ev: b.parentNode, sonraki: b.nextElementSibling, kucuk: b.classList.contains('btn-kucuk'),
            ana: b.classList.contains('btn-ana'), cizgi: b.classList.contains('btn-cizgi') };
          b.classList.remove('btn-kucuk');
          if (dinli !== b) {
            dinli = b;
            b.addEventListener('click', function () { if (tasinan && tasinan.b === b && durum === 'bitti') yayinYerlestir('bitti'); });
          }
        }
        if (U.alt.lastElementChild !== tasinan.b) U.alt.appendChild(tasinan.b);
        birincilYap(tasinan.b, tasinan.b.getAttribute('aria-expanded') !== 'true');
      } else if (tasinan) {
        var t = tasinan; tasinan = null;
        if (t.sonraki && t.sonraki.parentNode === t.ev) t.ev.insertBefore(t.b, t.sonraki); else t.ev.appendChild(t.b);
        if (t.kucuk) t.b.classList.add('btn-kucuk');
        t.b.classList.toggle('btn-ana', t.ana); t.b.classList.toggle('btn-cizgi', t.cizgi);
        t.b.removeAttribute('data-ck-birincil');
      }
    }
    function birincilYap(b, on) {
      b.classList.toggle('btn-ana', on); b.classList.toggle('btn-cizgi', !on);
      if (on) b.setAttribute('data-ck-birincil', ''); else b.removeAttribute('data-ck-birincil');
    }
    function ciz() {
      if (!dlg) return;
      dlg.setAttribute('data-durum', durum);
      var s = durum;
      goster(U.ayar, s === 'ayar');
      goster(U.sonuca, s === 'ayar' && sonucVar());
      goster(U.ilerleme, s === 'aktariliyor' || s === 'onay');
      goster(U.sonuc, s === 'bitti' || s === 'hata' || s === 'iptal');
      goster(U.onay, s === 'onay');
      goster(U.kap, s === 'bitti' || s === 'hata' || s === 'aktariliyor' || s === 'onay');
      goster(U.kapat, s === 'ayar' || s === 'bitti' || s === 'hata' || s === 'iptal');
      goster(U.ayarla, s === 'bitti' || s === 'hata' || s === 'iptal');
      goster(U.iptal, s === 'aktariliyor');
      goster(U.baslat, s === 'ayar' || s === 'hata' || s === 'iptal');
      if (U.alt) U.alt.hidden = s === 'onay';
      if (s === 'onay' && U.not) U.not.hidden = true; else if (U.not) U.not.hidden = !U.not.textContent;
      /* UX adım 2 (E2, I53/I54): hata ve iptal tek eylem sözlüğü ve tek sıra: Kapat · Ayarları değiştir · birincil "yeniden dene"
         (kodlama hatasında alt kalite varsa "720p ile yeniden dene"). DOM sırası = görsel sıra (editor.html; column-reverse yok). */
      var tekrarK = s === 'hata' || s === 'iptal', alt = altKalite();
      yayinYerlestir(s);
      if (U.baslat) {
        U.baslat.textContent = tekrarK ? (alt ? T('yeniden_k', { k: alt }) : T('yeniden')) : T('baslat');
        birincilYap(U.baslat, s === 'ayar' || tekrarK);
      }
      if (U.ayarla) {
        birincilYap(U.ayarla, false);
        if (U.alt && U.ayarla.parentNode === U.alt && U.iptal && U.ayarla.nextElementSibling !== U.iptal) U.alt.insertBefore(U.ayarla, U.iptal);
      }
      if (U.sonucB) U.sonucB.textContent = s === 'bitti' ? T('bitti_b') : (s === 'hata' ? T('hata_b') : (s === 'iptal' ? T('iptal_b') : ''));
      if (U.sonuc) U.sonuc.setAttribute('data-tur', s);
      birincil();
    }
    /* UX adım 3 (E3, I51, O4): yüzde, çubuk (kit progress.ck-ilerleme) ve aşama metni tek kaynaktan: ilerlemeGoster(y, asama).
       Değer bilinmiyorsa (denetim) çubuk 0'da kalır, kap aria-busy olur, yüzde görünmez ama yerini korur (CLS yok); aşamayı metin söyler.
       E3 inceleme (#2): value kaldırılmaz: kitin .ck-ilerleme kuralı belirsiz progress'e stil vermez (Firefox stilsiz belirsiz çubuğu dolu
       çizer, sonra %5'e düşer: I51'in kaldırdığı türden bir çelişki).
       Kalan süre satırı yalnız ölçülen aşamada (ses/kodlama/kayit/yeniden); %100'de "hesaplanıyor" denmez. */
    function ilerlemeYaz(y, asama) {
      var s = ilerlemeGoster(y, asama, dil, D), bil = s.deger != null;
      if (U.cubuk) {
        U.cubuk.setAttribute('value', String(bil ? s.deger : 0));
        U.cubuk.setAttribute('aria-valuetext', bil ? s.metin + ', ' + T('yuzde', { p: s.deger }) : s.metin);
      }
      if (U.ilerleme) { if (bil) U.ilerleme.removeAttribute('aria-busy'); else U.ilerleme.setAttribute('aria-busy', 'true'); }
      if (U.yuzde) U.yuzde.textContent = yuzdeMetin(bil ? s.deger : 0, dil);
      if (U.asama) U.asama.textContent = s.metin;
      if (U.kalan) U.kalan.textContent = s.kalan ? T('kalan_hesap') : '';
      return s;
    }
    /* editor.js ilerleme geri çağrısından: y (0..100 tam), asama (hat aşama kodu). Üçüncü argüman (editor.js'in yüzdeli metni) artık
       okunmaz: metin aşama kodundan üretilir. Canlı bölge seyrek: yalnız aşama değişimi ve %25/50/75 eşikleri (değer biliniyorsa). */
    function ilerle(y, asama) {
      if (!calisiyor(durum)) return;
      var simdi = Date.now(), r = y / 100, s = ilerlemeYaz(y, asama);
      /* 'yeniden' (25 MB üstü çıktı, düşük bit hızıyla baştan) kalan süre ölçümünü yeniden başlatır */
      if (asama === 'yeniden' && son.asama !== 'yeniden') son.t0 = 0;
      if ((asama === 'kodlama' || asama === 'kayit' || asama === 'yeniden') && !son.t0) { son.t0 = simdi; son.r0 = r; }
      if (son.t0 && s.kalan && U.kalan) {
        var k = kalanSn(son.t0, son.r0, simdi, r);
        U.kalan.textContent = k == null ? T('kalan_hesap') : T('kalan', { t: D ? D.sureYaz(k, dil) : k + ' s' });
      }
      var e = s.deger != null ? esik(son.y, s.deger) : 0;
      if (asama !== son.asama) { son.asama = asama; canli(s.metin); }
      else if (e) canli(T('yuzde', { p: e }));
      if (s.deger != null) son.y = s.deger;
    }
    /* editor.js disaBitir'den: tur ok | hata | bilgi(iptal), m kullanıcı metni, kod (yalnız hata) destek kodu */
    /* UX adım 2 (E2, I53/I54): hata ve iptal gövdesi editörün durum görünümünde (satır içi ck-uyari: hata --hata, iptal bilgi tonu);
       kod yalnız .ck-durum__kod'da; gövde başlığı tekrarlamaz (sonucGovde). #ed-dp-mesaj zaten role=status: kutu ayrıca rol almaz. */
    function bitti(tur, m, kod) {
      if (!calisiyor(durum)) return;
      sonKod = tur === 'hata' && typeof kod === 'string' ? kod : '';
      if (U.mesaj) {
        U.mesaj.textContent = ''; while (U.mesaj.firstChild) U.mesaj.removeChild(U.mesaj.firstChild);
        var alt = tur === 'hata' ? dusukKalite(kalite, sonKod) : '';
        var sonM = sonucGovde(tur, m, dil, D ? D.metin(dil, 'genel') : '', alt, kalite !== secilen ? kalite : '');
        if (tur !== 'ok' && durumYaz) U.mesaj.appendChild(durumYaz(null, tur === 'hata' ? 'hata' : 'bilgi', sonM, tur === 'hata' ? sonKod : '', null, { satir: true, rolsuz: true }));
        else {
          U.mesaj.textContent = sonM;
          if (tur === 'hata' && sonKod) { U.mesaj.appendChild(d.createElement('br')); U.mesaj.appendChild(el('span', 'ince ck-durum__kod', T('kod', { k: sonKod }))); }
        }
      }
      if (tur === 'ok') ilerlemeYaz(100, 'yaziliyor');
      gec(bitisOlay(tur));
    }

    /* --- boş durumlar --- */
    function bosBlok(kimlik, baslik, eylemM, ikonAd, eylem, aciklama) {
      var k = el('div', 'ed-dp-bos', null, { id: kimlik });
      k.appendChild(ikon(d, ikonAd, 'ed-dp-bos-i'));
      k.appendChild(el('h3', 'ed-dp-bos-b', baslik, { id: kimlik + '-b' }));
      if (aciklama) k.appendChild(el('p', 'ed-dp-bos-d', aciklama));
      /* bloğun tek eylemi ekrandaki birincil (studyo.css: dolgu yalnız [data-ck-birincil]) */
      var b = btn('btn btn-ana ed-dp-bos-eylem', eylemM, { 'data-ck-birincil': '' }); b.addEventListener('click', eylem);
      k.appendChild(b);
      return { k: k, b: b };
    }
    /* proje listesi boşken: tek birincil eylem (Yeni proje oluştur), mevcut durum metni bloğun içine alınır */
    function bosListe(durumEl, yeniB, bos) {
      if (!durumEl || !durumEl.parentNode) return;
      var var_ = $('ed-bos-liste');
      if (bos) {
        if (!var_) {
          var x = bosBlok('ed-bos-liste', T('bos_liste_b'), T('bos_liste_eylem'), 'proje', function () { if (yeniB) yeniB.click(); });
          durumEl.parentNode.insertBefore(x.k, durumEl); x.k.insertBefore(durumEl, x.b); var_ = x.k;
        }
        if (yeniB) yeniB.hidden = true;
      } else if (var_) {
        var_.parentNode.insertBefore(durumEl, var_); var_.parentNode.removeChild(var_);
        if (yeniB) yeniB.hidden = false;
      } else if (yeniB) yeniB.hidden = false;
    }
    /* kütüphane seçicisi boşken: tek birincil eylem (Bilgisayarından yükle → seçiciyi kapatıp yükleme düğmesi). Seçicinin
       "Bu türde hazır dosya yok." durumu (role=status) bloğa alınır ama görsel olarak gizlenir (başlıkla aynı bilgi); ekran
       okuyucu duyurusu sürer, görünen metin bir sonraki adımı söyler (bos_sec_d). */
    /* f12 (Klibi değiştir inceleme): pencere değiştirme kipindeyse (editor.js #dlg-ed-sec[data-ed-degistir]) eylem yeni klip eklemez,
       seçili klibi değiştirir (#ed-degistir-pc: aynı yükleme akışı); kip pencere kapanmadan okunur, açıklama her çizimde kipe göre. */
    function bosSec(durumEl, bos) {
      var var_ = $('ed-bos-sec'), sd0 = $('dlg-ed-sec'), deg0 = !!(sd0 && sd0.hasAttribute('data-ed-degistir'));
      if (bos && durumEl && durumEl.parentNode) {
        if (!var_) {
          var x = bosBlok('ed-bos-sec', T('bos_sec_b'), T('bos_sec_eylem'), 'dosya', function () {
            var sd = $('dlg-ed-sec'), pc = $(sd && sd.hasAttribute('data-ed-degistir') ? 'ed-degistir-pc' : 'ed-bilgisayar');
            if (sd && sd.open) sd.close();
            if (pc) g.setTimeout(function () { pc.click(); }, 0);
          }, T('bos_sec_d'));
          durumEl.parentNode.insertBefore(x.k, durumEl); x.k.insertBefore(durumEl, x.b); var_ = x.k;
        }
        var ac = var_.querySelector('.ed-dp-bos-d'), am = T(deg0 ? 'bos_sec_d_deg' : 'bos_sec_d');
        if (ac && ac.textContent !== am) ac.textContent = am;
      } else if (var_ && var_.parentNode) {
        var st = var_.querySelector('#ed-sec-durum');
        if (st) var_.parentNode.insertBefore(st, var_);
        var_.parentNode.removeChild(var_);
      }
    }

    /* --- mobil alt çubuk (<600 px) --- */
    var edKok = o.edKok || $('ed-kok'), mb = null, mbB = {}, plan = 0;
    function hedef(ad) {
      if (ad === 'oynat') return edKok && edKok.querySelector('.ed-oynat');
      if (ad === 'bol') return edKok && edKok.querySelector('[data-ed6="bol"]');
      if (ad === 'ekle') {
        /* f12 (inceleme): boş projede alttaki ekle grubu gizli; Kütüphane önizleme alanındaki düğmeden açılır ki kapanınca odak görünür
           bir düğmeye dönsün (gizli #ed-kutuphane'den sayfa başlığına düşmezdi) */
        var kb = $('ed-kutuphane'), bk = $('ed6-bos-kut');
        return kb && kb.closest && kb.closest('[hidden]') && bk && !bk.closest('[hidden]') ? bk : kb;
      }
      if (ad === 'disa') return $('ed-disa');
      return edKok && edKok.querySelector('.ed8-denetci');
    }
    function mbKur() {
      mb = el('nav', 'ed-mb', null, { 'aria-label': T('mb_ad'), id: 'ed-mb' });
      ['oynat', 'bol', 'ekle', 'denetci', 'disa'].forEach(function (ad) {
        var b = btn('ed-mb-b', null, { 'data-ed-mb': ad });
        b.appendChild(ikon(d, ad, 'ed-mb-i')); b.appendChild(el('span', 'ed-mb-m', T(ad)));
        b.addEventListener('click', function () { if (b.getAttribute('aria-disabled') !== 'true') mbTik(ad); });
        mb.appendChild(b); mbB[ad] = b;
      });
    }
    function mbTik(ad) {
      var h = hedef(ad); if (!h) return;
      if (ad === 'denetci') {
        if (typeof h.scrollIntoView === 'function') h.scrollIntoView({ block: 'start', behavior: azHareket() ? 'auto' : 'smooth' });
        var f = Array.prototype.filter.call(h.querySelectorAll('[role="tab"][tabindex="0"],.ed8-akordeon'), function (x) { return !x.hidden && x.getClientRects().length; })[0];
        if (f) f.focus({ preventScroll: true });
        return;
      }
      h.click();
    }
    function bildir(m) {
      if (typeof o.bildir === 'function') o.bildir(m, 'bilgi');
      else if (typeof g.ckDuyur === 'function') g.ckDuyur(m);
    }
    /* pasif çubuk düğmesi: neden açıklanır. Çizelge boşsa "önce klip ekle"; hedef yalnız aria-disabled ise (ör. Böl) hedefin
       kendisi tıklanır, editörün pencere yakalama dinleyicisi kendi satır içi notunu gösterir (kit sonra tıklamayı keser) ve not
       görünür alana kaydırılır; doğal disabled hedefte genel açıklama. */
    function mbPasif(ad) {
      var h = hedef(ad), js = projeJson(), bos = !js || !Array.isArray(js.klipler) || !js.klipler.length;
      if (bos && ad !== 'ekle') { bildir(T('mb_bos')); return; }
      if (h && !h.disabled && h.getAttribute('aria-disabled') === 'true') {
        h.click();
        var n = ad === 'bol' ? $('ed6-bol-not') : null;
        if (n && !n.hidden && typeof n.scrollIntoView === 'function') n.scrollIntoView({ block: 'nearest', behavior: azHareket() ? 'auto' : 'smooth' });
        return;
      }
      bildir(T('mb_kapali', { m: T(ad) }));
    }
    function azHareket() { return !!(g.matchMedia && g.matchMedia('(prefers-reduced-motion: reduce)').matches); }
    function mbYansit() {
      plan = 0;
      var proje = edKok && edKok.querySelector('.ed-proje');
      if (!proje) { if (mb && mb.parentNode) mb.parentNode.removeChild(mb); if (d.body) d.body.classList.remove('ed-mb-acik'); return; }
      if (!mb) mbKur();
      if (mb.parentNode !== proje) proje.appendChild(mb);
      if (d.body) d.body.classList.add('ed-mb-acik');
      ['oynat', 'bol', 'ekle', 'denetci', 'disa'].forEach(function (ad) {
        var h = hedef(ad), b = mbB[ad], kapali = !h || h.disabled || h.getAttribute('aria-disabled') === 'true';
        if (kapali) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled');
        if (ad === 'oynat') {
          /* oynarken etiket "Durdur" (editörün oynat düğmesi gibi); aria-pressed yok: etiket değişir */
          var yeni = !!h && h.getAttribute('aria-pressed') === 'true' ? 'durdur' : 'oynat';
          if (b.getAttribute('data-ikon') !== yeni) {
            b.setAttribute('data-ikon', yeni); b.replaceChild(ikon(d, yeni, 'ed-mb-i'), b.firstChild); b.lastChild.textContent = T(yeni);
          }
        }
      });
    }
    function mbPlanla(liste) {
      if (plan) return;
      if (liste && mb && liste.every(function (m) { return mb.contains(m.target); })) return;
      plan = (g.requestAnimationFrame || function (f) { return g.setTimeout(f, 16); })(mbYansit);
    }
    if (edKok && typeof g.MutationObserver === 'function') {
      new g.MutationObserver(mbPlanla).observe(edKok, { childList: true, subtree: true, attributes: true, attributeFilter: ['aria-disabled', 'aria-pressed', 'disabled'] });
      mbYansit();
    }
    /* pasif düğme tıklaması: kit document yakalamada keser; pencere yakalama ondan önce çalışır (editor.js bolPasifDinle gibi) */
    if (typeof g.addEventListener === 'function') g.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('#ed-dp-baslat,.ed-mb-b') : null;
      if (!t || t.getAttribute('aria-disabled') !== 'true') return;
      if (t === U.baslat) { if (engelli()) engelAcikla(); return; }
      if (mb && mb.contains(t)) mbPasif(t.getAttribute('data-ed-mb'));
    }, true);
    var disaT = $('ed-disa');
    if (disaT && typeof g.MutationObserver === 'function') new g.MutationObserver(function () { mbPlanla(); }).observe(disaT, { attributes: true, attributeFilter: ['disabled'] });

    api.son = inst;
    return inst;
  }

  var api = { GECIS: GECIS, DURUMLAR: DURUMLAR, M: M, KALITE: KALITE, ORAN: ORAN, gecis: gecis, calisiyor: calisiyor,
    bitisOlay: bitisOlay, kalanSn: kalanSn, esik: esik, yuzdeMetin: yuzdeMetin, asamaYalin: asamaYalin, metin: metin, onDenetim: onDenetim, kur: kur, son: null,
    boyutTahmin: boyutTahmin, boyutMetin: boyutMetin, sesVarMi: sesVarMi, ilerlemeGoster: ilerlemeGoster, OLCULEN: OLCULEN,
    DUSUK_KOD: DUSUK_KOD, dusukKalite: dusukKalite, sonucGovde: sonucGovde };
  if (kok) kok.smcEditorDisaPencere = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
