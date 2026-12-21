/* editor-disa-pencere.js?v=f1 — SMC Editör E4: MP4 dışa aktarma penceresi + kalan boş durumlar + mobil (<600 px) alt çubuk
   (window.smcEditorDisaPencere). Hat (editor-disa.js) DEĞİŞMEZ: pencere yalnız editor.js'in disaBaslat / iptal yolunu çağırır
   ve ilerleme/bitiş bildirimlerini (DP.ilerle, DP.bitti) gösterir.
   Durum makinesi (saf, Node testli): kapali → ayar → aktariliyor → bitti | hata | iptal; aktarılırken kapatma isteği → onay
   (pencere içi "aktarma iptal edilsin mi?", confirm() yok) → vazgeç (aktariliyor) | iptalOnay (iptal).
   Pencere: #dlg-ed-disa (editor.html iskeleti). Açılışta odak ilk denetime (seçili oran), kapanışta tetiğe (smc-hesap dlgAc dönüşü).
   Esc/arka plan/kapat aktarılırken onaya gider. Oran bu dışa aktarmaya özel (proje oranı değişmez); kalite = kısa kenar
   (1080/720/480; hattın o.kisa'sı; 1080 kodlanamazsa hat 720'ye düşer ve uyarır). Ön denetim sinirDenetle + klipUyari ile.
   Klasik <script defer>: editor-disa.js SONRA, editor.js ÖNCE yüklenir. Node testlerinde module.exports. */
(function (kok) {
  'use strict';

  /* ---------- saf durum makinesi ---------- */
  var DURUMLAR = ['kapali', 'ayar', 'aktariliyor', 'onay', 'bitti', 'hata', 'iptal'];
  var GECIS = {
    kapali: { ac: 'ayar' },
    ayar: { baslat: 'aktariliyor', kapat: 'kapali' },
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
    yeniden_baslat:'Yeniden başlat',
    ayarla:'Ayarları değiştir',
    ornek:'Örnek kipte dışa aktarma yapılmaz. Giriş yapınca bu pencereden MP4 alırsın.',
    baslamadi:'Dışa aktarma başlamadı. Bildirimdeki adımı izleyip yeniden dene.',
    engel_not:'Önce bu sorunu düzelt; dışa aktarma ondan sonra açılır.',
    yuzde:'%{p} tamamlandı',
    asama_degisti:'{m}',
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
    bos_sec_eylem:'Bilgisayarından yükle'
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
    yeniden_baslat:'Start again',
    ayarla:'Change settings',
    ornek:'Export is off in sample mode. Sign in to get an MP4 from this window.',
    baslamadi:'Export did not start. Follow the step in the notice and try again.',
    engel_not:'Fix this first; export unlocks after that.',
    yuzde:'{p}% done',
    asama_degisti:'{m}',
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
    bos_sec_eylem:'Upload from computer'
  }};
  function metin(dil, k, p) {
    var s = M[dil === 'en' ? 'en' : 'tr'], t = Object.prototype.hasOwnProperty.call(s, k) ? s[k] : k;
    return t.replace(/\{(\w+)\}/g, function (x, a) { return p && p[a] != null ? String(p[a]) : x; });
  }
  var BITMEZ = /\s*(Dışa aktarma başlamadı\.|Export did not start\.)\s*$/;

  /* onDenetim(json, C, D, kisa, dil) → {engel:bool, satirlar:[{tur:'hata'|'uyari'|'tamam', metin}]} (saf; ağ yok) */
  function onDenetim(json, C, D, kisa, dil) {
    var kl = json && Array.isArray(json.klipler) ? json.klipler : [], satir = [], uzun = {};
    if (D && typeof D.klipUyari === 'function') kl.forEach(function (k, i) {
      var u = D.klipUyari(k, C);
      if (u) { uzun[i + 1] = true; satir.push({ tur: 'hata', metin: metin(dil, 'klip_n', { n: i + 1, m: D.metin(dil, u.kod, u.p) }) }); }
    });
    var s = D && typeof D.sinirDenetle === 'function' ? D.sinirDenetle(json, C, kisa) : null;
    if (s && !(s.kod === 'sinir_klip_sure' && s.p && uzun[s.p.n])) satir.push({ tur: 'hata', metin: D.uyariMetin(s.kod, s.p, dil).replace(BITMEZ, '') });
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
    var durum = 'kapali', oran = null, kalite = '1080', son = { y: 0, asama: '', t0: 0, r0: 0 }, denetim = null;
    function el(tag, sinif, metinS, oz) {
      var x = d.createElement(tag); if (sinif) x.className = sinif; if (metinS != null) x.textContent = metinS;
      if (oz) Object.keys(oz).forEach(function (k) { x.setAttribute(k, oz[k]); });
      return x;
    }
    function btn(sinif, m, oz) { var b = el('button', sinif, m, oz); b.type = 'button'; return b; }
    function canli(m) { var c = $('ed-dp-canli'); if (!c) return; c.textContent = ''; g.setTimeout(function () { c.textContent = m; }, 60); }

    /* --- pencere --- */
    var U = {};
    if (dlg) {
      ['ed-dp-b', 'ed-dp-x', 'ed-dp-ayar', 'ed-dp-oran', 'ed-dp-kalite', 'ed-dp-liste', 'ed-dp-ilerleme', 'ed-dp-yuzde', 'ed-dp-cubuk',
        'ed-dp-dolu', 'ed-dp-asama', 'ed-dp-kalan', 'ed-dp-sonuc', 'ed-dp-sonuc-b', 'ed-dp-mesaj', 'ed-dp-kap', 'ed-dp-onay', 'ed-dp-devam',
        'ed-dp-iptal-onay', 'ed-dp-not', 'ed-dp-alt', 'ed-dp-kapat', 'ed-dp-ayarla', 'ed-dp-iptal', 'ed-dp-baslat'].forEach(function (id) {
        U[id.slice(6).replace(/-(\w)/g, function (x, a) { return a.toUpperCase(); })] = $(id); // lint-izin: ASCII id anahtarı (ed-dp-foo-bar → fooBar)
      });
      if (U.oran) segKur(U.oran, function (v) { oran = v; denetle(); });
      if (U.kalite) segKur(U.kalite, function (v) { kalite = v; denetle(); });
      if (g.ck && typeof g.ck.baslat === 'function') { try { g.ck.baslat(dlg); } catch (_) { /* kit yoksa yerel tıklama */ } }
      dlg.addEventListener('cancel', function (e) { if (calisiyor(durum)) { e.preventDefault(); gec('kapat'); } });
      dlg.addEventListener('click', function (e) {
        if (e.target === dlg && calisiyor(durum)) { e.stopImmediatePropagation(); e.preventDefault(); gec('kapat'); }
      }, true);
      dlg.addEventListener('close', function () {
        if (calisiyor(durum)) { try { dlg.showModal(); } catch (_) { /* açılamadı */ } durum = 'onay'; ciz(); return; }
        durum = 'kapali'; ciz();
      });
      if (U.x) U.x.addEventListener('click', function () { gec('kapat'); });
      if (U.kapat) U.kapat.addEventListener('click', function () { gec('kapat'); });
      if (U.ayarla) U.ayarla.addEventListener('click', function () { gec('ayarla'); });
      if (U.iptal) U.iptal.addEventListener('click', function () { gec('kapat'); });
      if (U.devam) U.devam.addEventListener('click', function () { gec('vazgec'); });
      if (U.iptalOnay) U.iptalOnay.addEventListener('click', function () { gec('iptalOnay'); });
      if (U.baslat) U.baslat.addEventListener('click', baslatTik);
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
      if (!js || !D || !C) { denetim = { engel: true, satirlar: [] }; birincil(); return; }
      denetim = onDenetim(Object.assign({}, js, { oran: oran || js.oran }), C, D, Number(kalite), dil);
      denetim.satirlar.forEach(function (s, i) {
        var li = el('li', 'ed-dp-s ed-dp-s-' + s.tur, null, i === 0 && s.tur === 'hata' ? { id: 'ed-dp-engel' } : null);
        li.appendChild(el('span', 'ed-dp-s-i', s.tur === 'tamam' ? '✓' : '!', { 'aria-hidden': 'true' }));
        li.appendChild(el('span', null, s.metin)); U.liste.appendChild(li);
      });
      if (denetim.engel) U.liste.appendChild(el('li', 'ed-dp-s ed-dp-s-not', T('engel_not')));
      birincil();
    }
    function birincil() {
      if (!U.baslat) return;
      var engel = durum === 'ayar' && denetim && denetim.engel;
      if (engel) { U.baslat.setAttribute('aria-disabled', 'true'); U.baslat.setAttribute('aria-describedby', 'ed-dp-liste'); }
      else { U.baslat.removeAttribute('aria-disabled'); U.baslat.removeAttribute('aria-describedby'); }
    }
    function notYaz(m) { if (!U.not) return; U.not.textContent = m || ''; U.not.hidden = !m; }
    function baslatTik() {
      if (durum === 'ayar' && denetim && denetim.engel) { canli(denetim.satirlar[0] ? denetim.satirlar[0].metin : T('engel_not')); return; }
      if (o.ornek) { notYaz(T('ornek')); canli(T('ornek')); return; }
      notYaz('');
      var js = projeJson();
      var r = o.baslat ? o.baslat({ oran: js && oran && oran !== js.oran ? oran : null, kisa: Number(kalite) }) : false;
      if (r) gec('baslat'); else { notYaz(T('baslamadi')); canli(T('baslamadi')); }
    }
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
      durum = gecis('kapali', 'ac');
      if (o.dlgAc) o.dlgAc(dlg, o.tetik); else dlg.showModal();
      ciz(); denetle();
      var ilk = U.oran && U.oran.querySelector('[aria-checked="true"]');
      if (ilk) ilk.focus(); else if (U.b) U.b.focus();
    }
    function gec(olay) {
      var once = durum, yeni = gecis(durum, olay);
      if (yeni === once) return durum;
      durum = yeni;
      if (olay === 'iptalOnay' && o.iptal) o.iptal();
      if (yeni === 'aktariliyor' && once !== 'onay') { son = { y: 0, asama: '', t0: 0, r0: 0 }; ilerlemeYaz(0, '', ''); }
      if (yeni === 'kapali') { if (dlg && dlg.open) dlg.close(); ciz(); return durum; }
      ciz();
      if (olay === 'iptalOnay') { durum = gecis(durum, 'kapat'); if (dlg && dlg.open) dlg.close(); ciz(); return durum; }
      odakla(once);
      return durum;
    }
    function odakla(once) {
      var h = null;
      if (durum === 'ayar') h = U.oran && U.oran.querySelector('[aria-checked="true"]');
      else if (durum === 'aktariliyor') h = U.iptal;
      else if (durum === 'onay') h = U.devam;
      else if (durum === 'hata' || durum === 'iptal') h = U.baslat;
      else if (durum === 'bitti') h = (U.kap && U.kap.querySelector('.ed-sonuc button')) || U.kapat;
      if (!h || typeof h.focus !== 'function' || once === durum) return;
      h.focus();
      /* gizli kapta (ör. sonuç kutusu görünmezken) odak düşerse pencerenin Kapat'ına */
      if (d.activeElement !== h && U.kapat && h !== U.kapat) U.kapat.focus();
    }
    function goster(x, v) { if (x) x.hidden = !v; }
    function ciz() {
      if (!dlg) return;
      dlg.setAttribute('data-durum', durum);
      var s = durum;
      goster(U.ayar, s === 'ayar');
      goster(U.ilerleme, s === 'aktariliyor' || s === 'onay');
      goster(U.sonuc, s === 'bitti' || s === 'hata' || s === 'iptal');
      goster(U.onay, s === 'onay');
      goster(U.kap, s === 'bitti' || s === 'hata' || s === 'aktariliyor' || s === 'onay');
      goster(U.kapat, s === 'ayar' || s === 'bitti' || s === 'hata' || s === 'iptal');
      goster(U.ayarla, s === 'bitti' || s === 'hata' || s === 'iptal');
      goster(U.iptal, s === 'aktariliyor');
      goster(U.baslat, s === 'ayar' || s === 'hata' || s === 'iptal');
      goster(U.x, s !== 'onay');
      if (U.alt) U.alt.hidden = s === 'onay';
      if (s !== 'ayar') notYaz('');
      if (U.baslat) {
        U.baslat.textContent = s === 'hata' ? T('yeniden') : (s === 'iptal' ? T('yeniden_baslat') : T('baslat'));
        if (s === 'ayar' || s === 'hata' || s === 'iptal') U.baslat.setAttribute('data-ck-birincil', ''); else U.baslat.removeAttribute('data-ck-birincil');
      }
      if (U.sonucB) U.sonucB.textContent = s === 'bitti' ? T('bitti_b') : (s === 'hata' ? T('hata_b') : (s === 'iptal' ? T('iptal_b') : ''));
      if (U.sonuc) U.sonuc.setAttribute('data-tur', s);
      var yy = U.kap && U.kap.querySelector('.ed-sonuc .btn-ana');
      if (yy) { if (s === 'bitti') yy.setAttribute('data-ck-birincil', ''); else yy.removeAttribute('data-ck-birincil'); }
      birincil();
    }
    function ilerlemeYaz(y, asama, m) {
      if (U.cubuk) {
        U.cubuk.setAttribute('aria-valuenow', String(y));
        U.cubuk.setAttribute('aria-valuetext', (m ? asamaYalin(m) + ', ' : '') + T('yuzde', { p: y }));
      }
      if (U.dolu) U.dolu.style.setProperty('--ed-dp-y', y + '%');
      if (U.yuzde) U.yuzde.textContent = yuzdeMetin(y, dil);
      if (U.asama) U.asama.textContent = m ? asamaYalin(m) : (D ? D.metin(dil, 'denetim') : '');
      if (U.kalan) U.kalan.textContent = asama ? T('kalan_hesap') : '';
    }
    /* editor.js ilerleme geri çağrısından: y (0..100 tam), asama (hat aşama kodu), m (aşama metni, yüzdeli) */
    function ilerle(y, asama, m) {
      if (!calisiyor(durum)) return;
      var simdi = Date.now(), r = y / 100;
      ilerlemeYaz(y, asama, m);
      if ((asama === 'kodlama' || asama === 'kayit') && !son.t0) { son.t0 = simdi; son.r0 = r; }
      if (son.t0 && U.kalan) {
        var k = kalanSn(son.t0, son.r0, simdi, r);
        U.kalan.textContent = k == null ? T('kalan_hesap') : T('kalan', { t: D ? D.sureYaz(k, dil) : k + ' s' });
      }
      var e = esik(son.y, y);
      if (asama !== son.asama) { son.asama = asama; canli(asamaYalin(m)); }
      else if (e) canli(T('yuzde', { p: e }));
      son.y = y;
    }
    /* editor.js disaBitir'den: tur ok | hata | bilgi(iptal), m kullanıcı metni */
    function bitti(tur, m) {
      if (!calisiyor(durum)) return;
      if (U.mesaj) U.mesaj.textContent = m || '';
      if (tur === 'ok') ilerlemeYaz(100, '', '');
      gec(bitisOlay(tur));
    }

    /* --- boş durumlar --- */
    function bosBlok(kimlik, baslik, eylemM, ikonAd, eylem) {
      var k = el('div', 'ed-dp-bos', null, { id: kimlik });
      k.appendChild(ikon(d, ikonAd, 'ed-dp-bos-i'));
      k.appendChild(el('h3', 'ed-dp-bos-b', baslik, { id: kimlik + '-b' }));
      var b = btn('btn btn-ana ed-dp-bos-eylem', eylemM); b.addEventListener('click', eylem);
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
    /* kütüphane seçicisi boşken: tek birincil eylem (Bilgisayarından yükle → seçiciyi kapatıp yükleme düğmesi) */
    function bosSec(durumEl, bos) {
      var var_ = $('ed-bos-sec');
      if (bos && durumEl && durumEl.parentNode) {
        if (!var_) {
          var x = bosBlok('ed-bos-sec', T('bos_sec_b'), T('bos_sec_eylem'), 'dosya', function () {
            var sd = $('dlg-ed-sec'), pc = $('ed-bilgisayar');
            if (sd && sd.open) sd.close();
            if (pc) g.setTimeout(function () { pc.click(); }, 0);
          });
          durumEl.parentNode.insertBefore(x.k, durumEl); x.k.insertBefore(durumEl, x.b);
        }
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
      if (ad === 'ekle') return $('ed-kutuphane');
      if (ad === 'disa') return $('ed-disa');
      return edKok && edKok.querySelector('.ed8-denetci');
    }
    function mbKur() {
      mb = el('nav', 'ed-mb', null, { 'aria-label': T('mb_ad'), id: 'ed-mb' });
      ['oynat', 'bol', 'ekle', 'denetci', 'disa'].forEach(function (ad) {
        var b = btn('ed-mb-b', null, { 'data-ed-mb': ad });
        b.appendChild(ikon(d, ad, 'ed-mb-i')); b.appendChild(el('span', 'ed-mb-m', T(ad)));
        b.addEventListener('click', function () { mbTik(ad); });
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
      /* devre dışı hedef de tıklanır: editörün kendi açıklaması (ör. Böl için "oynatma çizgisini klibin içine al") duyurulur */
      h.click();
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
    var disaT = $('ed-disa');
    if (disaT && typeof g.MutationObserver === 'function') new g.MutationObserver(function () { mbPlanla(); }).observe(disaT, { attributes: true, attributeFilter: ['disabled'] });

    api.son = inst;
    return inst;
  }

  var api = { GECIS: GECIS, DURUMLAR: DURUMLAR, M: M, KALITE: KALITE, ORAN: ORAN, gecis: gecis, calisiyor: calisiyor,
    bitisOlay: bitisOlay, kalanSn: kalanSn, esik: esik, yuzdeMetin: yuzdeMetin, asamaYalin: asamaYalin, metin: metin, onDenetim: onDenetim, kur: kur, son: null };
  if (kok) kok.smcEditorDisaPencere = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : null);
