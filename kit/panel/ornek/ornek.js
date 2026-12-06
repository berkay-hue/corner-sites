/*
 * Örnek sayfa davranışları. Yalnız ck.* API'sini ve sınıf / ARIA / data-* değişimini kullanır:
 * innerHTML yok, style yazımı yok, confirm/alert/prompt yok. Kit bileşenleri bilesenler.js'te kendiliğinden bağlanır.
 */
(function (w, d) {
  'use strict';
  var ck = w.ck;
  if (!ck) return;
  var $ = function (s, k) { return (k || d).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || d).querySelectorAll(s)); };

  /* ---- Marka seçimi: marka CSS dosyalarını aç/kapat (Nötr = hiçbiri) ---- */
  var MARKA = {
    sales: { harf: 'S', ad: 'Sales Corner' },
    smc: { harf: 'M', ad: 'Social Media Corner' },
    brand: { harf: 'B', ad: 'Brand Corner' },
    notr: { harf: 'C', ad: 'Corner Panel' }
  };
  var markaSec = $('#marka-sec');
  if (markaSec) {
    markaSec.addEventListener('ck-secim', function (e) {
      var m = e.detail.deger;
      $$('link[data-marka]').forEach(function (l) { l.disabled = l.getAttribute('data-marka') !== m; });
      var bilgi = MARKA[m] || MARKA.notr;
      var harf = $('.ck-logo-isaret'), ad = $('.ck-ust__logo-metin');
      if (harf) harf.textContent = bilgi.harf;
      if (ad) ad.textContent = bilgi.ad;
    });
  }

  /* ---- Yoğunluk: html[data-density="sik"] ---- */
  var yog = $('#yogunluk-sec');
  if (yog) {
    yog.addEventListener('ck-secim', function (e) {
      if (e.detail.deger === 'sik') d.documentElement.setAttribute('data-density', 'sik');
      else d.documentElement.removeAttribute('data-density');
    });
  }

  /* ---- Tablo: aşama filtresi + boş durum ---- */
  var tablo = $('#firsat-tablo');
  var durum = $('.ck-tablo-durum');
  var bos = $('#filtre-bos');
  var filtre = $('#asama-filtre');
  var etkinFiltre = 'hepsi';
  function filtrele() {
    var gorunen = 0;
    $$('tbody tr', tablo).forEach(function (tr) {
      var uygun = etkinFiltre === 'hepsi' || tr.getAttribute('data-asama') === etkinFiltre;
      tr.hidden = !uygun;
      if (uygun) gorunen++;
    });
    tablo.hidden = gorunen === 0;
    bos.hidden = gorunen !== 0;
    if (durum) durum.textContent = gorunen + ' fırsat gösteriliyor';
  }
  if (filtre && tablo) {
    filtre.addEventListener('ck-secim', function (e) { etkinFiltre = e.detail.deger; filtrele(); });
  }
  var temizle = $('#filtre-temizle');
  if (temizle) {
    temizle.addEventListener('click', function () {
      if (filtre.ckSec) filtre.ckSec('hepsi');
      etkinFiltre = 'hepsi';
      filtrele();
      var ilk = $('[role="radio"][aria-checked="true"]', filtre);
      if (ilk) ilk.focus();
    });
  }

  /* ---- Sil → onay sorusu yok, "Geri al" bildirimi (geri alınabilir işlem) ---- */
  if (tablo) {
    tablo.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sil]');
      if (!b) return;
      var tr = b.closest('tr');
      var sonraki = tr.nextElementSibling;
      var govde = tr.parentElement;
      var ad = (tr.cells[0].firstChild && tr.cells[0].firstChild.nodeValue || '').trim();
      // Odak kaybolmasın: sonraki (yoksa önceki) satırın sil düğmesine, o da yoksa başlığa.
      var hedef = (sonraki && $('[data-sil]', sonraki)) || (tr.previousElementSibling && $('[data-sil]', tr.previousElementSibling)) || $('#liste-b');
      tr.remove();
      filtrele();
      if (hedef) {
        if (hedef.id === 'liste-b') hedef.setAttribute('tabindex', '-1');
        hedef.focus();
      }
      ck.toast({
        metin: '"' + ad + '" silindi.',
        eylem: 'Geri al',
        odakGeri: hedef,
        eylemFn: function () {
          if (sonraki && sonraki.parentElement === govde) govde.insertBefore(tr, sonraki);
          else govde.appendChild(tr);
          filtrele();
          var sb = $('[data-sil]', tr);
          if (sb) sb.focus();
          ck.toast({ metin: '"' + ad + '" geri alındı.' });
        }
      });
    });
  }

  /* ---- Yeni fırsat formu: kendi doğrulama mesajları, ilk hatalı alana odak ---- */
  var form = $('#yeni-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!ck.formDogrula(form)) return;
      var ad = form.elements.ad.value.trim();
      var dlg = form.closest('dialog');
      ck.modal.kapat(dlg, 'kaydet');
      form.reset();
      ck.toast({ metin: '"' + ad + '" fırsatı kaydedildi.' });
    });
    var dlgYeni = form.closest('dialog');
    if (dlgYeni) {
      dlgYeni.addEventListener('close', function () {
        $$('[aria-invalid="true"]', form).forEach(function (g) { ck.alanHata(g); });
      });
    }
  }

  /* ---- Arama: Türkçe katlamalı eşleşme ("isik" → "Işık") ---- */
  var KAYIT = [
    'Işık Gıda yıllık lisans', 'Güneş Ağı saha ekibi', 'İstanbul Çağrı Merkezi genişletme paketi',
    'Çınar Lojistik pilot', 'Ayşe Işık', 'Şükrü Öğüt', 'İpek Ağaoğlu', 'İzmir Şube'
  ];
  var araGirdi = $('#ara-girdi'), araListe = $('#ara-liste'), araSonuc = $('#ara-sonuc');
  if (araGirdi) {
    araGirdi.addEventListener('input', function () {
      var q = araGirdi.value.trim();
      araListe.replaceChildren();
      if (!q) { araSonuc.textContent = 'Türkçe karakter fark etmez: "isik" yazınca "Işık" bulunur.'; return; }
      var bulunan = KAYIT.filter(function (k) { return ck.tr.icerir(k, q); });
      bulunan.forEach(function (k) { araListe.appendChild(ck.el('li', null, k)); });
      araSonuc.textContent = bulunan.length ? bulunan.length + ' sonuç' : '"' + q + '" için sonuç yok. Yazımı kontrol edin ya da daha kısa yazın.';
    });
  }
  // "/" kısayolu: yazı alanında değilken aramayı açar.
  d.addEventListener('keydown', function (e) {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t.closest && t.closest('input, textarea, select, [contenteditable="true"], dialog[open]')) return;
    var dlg = $('#ara-modal');
    if (!dlg || dlg.open) return;
    e.preventDefault();
    ck.modal.ac(dlg, $('#ara-ac'));
  });

  /* ---- Toplu, geri alınamaz işlem → onay penceresi ---- */
  var arsivle = $('#arsivle');
  if (arsivle) {
    arsivle.addEventListener('click', function () {
      ck.onayla({
        baslik: '24 fırsat arşivlensin mi?',
        metin: 'Arşivlenen fırsatlar listelerden ve raporlardan çıkar. Bu işlem geri alınamaz.',
        tamam: '24 fırsatı arşivle',
        iptal: 'Vazgeç',
        tehlike: true
      }).then(function (evet) {
        if (evet) ck.toast({ metin: '24 fırsat arşivlendi.' });
      });
    });
  }

  /* ---- Meşgul düğme (aria-busy) + bildirim ---- */
  function mesgul(btn, ms, sonra) {
    if (btn.getAttribute('aria-busy') === 'true') return;
    btn.setAttribute('aria-busy', 'true');
    btn.setAttribute('aria-disabled', 'true');
    setTimeout(function () {
      btn.removeAttribute('aria-busy');
      btn.removeAttribute('aria-disabled');
      sonra();
    }, ms);
  }
  var disa = $('#disa-aktar');
  if (disa) disa.addEventListener('click', function () { mesgul(disa, 1200, function () { ck.toast({ metin: 'CSV dosyası hazırlandı (örnek: indirme yapılmaz).' }); }); });
  var yukle = $('#yukle-dugme');
  if (yukle) yukle.addEventListener('click', function () { mesgul(yukle, 1500, function () { ck.toast({ metin: 'Kaydedildi ve gönderildi.' }); }); });

  /* ---- Hata eşleme: ham hata kullanıcıya gösterilmez, ck.hataMetni dostça metne çevirir ---- */
  var tekrar = $('#tekrar-dene');
  if (tekrar) {
    tekrar.addEventListener('click', function () {
      mesgul(tekrar, 900, function () {
        var h = ck.hataMetni(new TypeError('Failed to fetch'));
        ck.toast({ metin: h.baslik + ' ' + h.metin, tur: 'hata', odakGeri: tekrar });
      });
    });
  }
  var tb = $('#toast-dugme');
  if (tb) tb.addEventListener('click', function () { ck.toast({ metin: 'Değişiklikler kaydedildi.', odakGeri: tb }); });
  var th = $('#toast-hata');
  if (th) {
    th.addEventListener('click', function () {
      var h = ck.hataMetni({ status: 429 });
      ck.toast({ metin: h.baslik + ' ' + h.metin, tur: 'hata', odakGeri: th });
    });
  }
  var cikis = $('#cikis');
  if (cikis) cikis.addEventListener('click', function () { ck.toast({ metin: 'Örnek sayfada çıkış devre dışı.' }); });
})(window, document);
