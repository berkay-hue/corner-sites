/* aivideo-ayar-sekme.js?v=f2 — AI Video düzenleyici sol sütunu: Ayarlar kartında Görünüm · Ses · Dışa aktar sekmeleri ve kısa
   "Seslendirme · Yakında" satırı (UX bölüm 9; YOL B01-1, B01-5; ortak dil O5, O6). aivideo.js'ten ÖNCE yüklenir (aivideo.js 889 satır bütçesinde).
   Yalnız yerleşim: ayar değerleri, dinleyiciler, render/motor, kredi, Viral bayrağı ve kilitliMi değişmez; gruplar olduğu gibi panellere taşınır.
   - kur(o) → {kok, ac(el), sec(ad), secili()} ya da null. o = {EN, kap (Ayarlar section'ı), gruplar: [gorunum, ses, disa]}.
     Kit APG sekmesi (bilesenler.md §7): .ck-sekmeler > .ck-sekmeler__liste[role=tablist] > button.ck-sekme[role=tab] + div.ck-sekme-panel
     [role=tabpanel]. ← → Home End, gezici tabindex, panel gizleme ve taşma maskesi kitte (ck.baslat). Kit yoksa null: çağıran eski tek
     sütunu korur (sekmesiz, her şey görünür).
     Seçili sekme oturum içinde hatırlanır (sessionStorage 'smc-av-ayar-sekme'; yalnız kullanıcı seçimi, ck-sekme olayı): başka taslak
     açılınca ya da sayfa yenilenince aynı sekme açılır. Sekme adıyla aynı grup başlığı yalnız ekran okuyucuda kalır (O5; CSS), taşınan
     "Kapak ve dışa aktar" bölümünün h2'si Ayarlar'ın altında 3. düzey okunur (aria-level).
     ac(el): el gizli bir paneldeyse o paneli odak çalmadan açar (dışa aktarma başlayınca sonuç ve "Videoyu indir" görünür kalsın; ses
     dosyası eksikse alanı göstermek için). sec(ad): 'gorunum' | 'ses' | 'disa'.
   - svKisa(o) → {kok, esitle} ya da null. o = {EN, kok (seslendirme section'ı)}. Seslendirme kullanılamıyorsa ("yakında") tam boy pasif kart
     yerine tek satır: "Seslendirme" + nötr ck-rozet "Yakında" (B01-5); "Şimdilik müzikli video oluşturabilirsin." yalnız ekran okuyucuda (CSS). Sesler yüklenirken
     ya da seslendirme açıkken kart olduğu gibi kalır. Durum seslendirme bileşeninin DOM'undan okunur (kutu pasif + "yakında" notu görünür,
     yükleniyor metni değil); aivideo-seslendir.js değişmez (Editör de yükler). METIN.yukleniyor seslendirme bileşenindeki dizeyle birebir
     aynı olmalı (smc-aivideo-ux9 testi sabitler).
   DOM yalnız createElement/textContent/setAttribute; satır içi stil ve HTML dizesi yok. Ağ yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = m; else if (kok) kok.SmcAvAyarSekme = m;
})(typeof window !== 'undefined' ? window : globalThis, function (w) {
  'use strict';
  var ANAHTAR = 'smc-av-ayar-sekme', ADLAR = ['gorunum', 'ses', 'disa'], say = 0;
  var METIN = {
    tr: { liste: 'Ayar grupları', gorunum: 'Görünüm', ses: 'Ses', disa: 'Dışa aktar', sv: 'Seslendirme', yakinda: 'Yakında',
      svNot: 'Şimdilik müzikli video oluşturabilirsin.', yukleniyor: 'Sesler yükleniyor…' },
    en: { liste: 'Setting groups', gorunum: 'Appearance', ses: 'Sound', disa: 'Export', sv: 'Voiceover', yakinda: 'Soon',
      svNot: 'For now you can make videos with music.', yukleniyor: 'Loading voices…' }
  };
  function el(doc, ad, sinif, yazi) {
    var e = doc.createElement(ad);
    if (sinif) e.className = sinif;
    if (yazi != null) e.textContent = yazi;
    return e;
  }
  function oku() { try { var v = w.sessionStorage && w.sessionStorage.getItem(ANAHTAR); return ADLAR.indexOf(v) >= 0 ? v : null; } catch (_) { return null; } }
  function yaz(v) { try { if (w.sessionStorage) w.sessionStorage.setItem(ANAHTAR, v); } catch (_) {} }

  function kur(o) {
    var x = o || {}, kap = x.kap, G = x.gruplar || [];
    var ck = w.ck;
    if (!kap || !kap.ownerDocument || G.length !== 3 || !G.every(Boolean) || !ck || typeof ck.baslat !== 'function') return null;
    var doc = kap.ownerDocument, M = METIN[x.EN ? 'en' : 'tr'], n = ++say, ilk = oku() || 'gorunum';
    var sar = el(doc, 'div', 'ck-sekmeler av-ayar-sekmeler'), liste = el(doc, 'div', 'ck-sekmeler__liste');
    liste.setAttribute('role', 'tablist'); liste.setAttribute('aria-label', M.liste); sar.appendChild(liste);
    /* kit yalnız sekme şeridine bağlanır (ck.baslat alt öğeleri tarar; paneldeki seçicilere ikinci kez bağlanmasın diye ayrı kap) */
    var kok = el(doc, 'div', 'av-ayar-sekme'), ust = el(doc, 'div', 'av-ayar-sekme-ust'), sekmeler = [], paneller = [];
    ust.appendChild(sar); kok.appendChild(ust);
    ADLAR.forEach(function (ad, i) {
      var t = el(doc, 'button', 'ck-sekme', M[ad]), p = el(doc, 'div', 'ck-sekme-panel av-ayar-panel');
      t.type = 'button'; t.id = 'av-ayar-s' + n + '-' + ad; p.id = 'av-ayar-p' + n + '-' + ad;
      t.setAttribute('role', 'tab'); t.setAttribute('aria-controls', p.id); t.setAttribute('aria-selected', ad === ilk ? 'true' : 'false');
      t.setAttribute('data-ad', ad); t.tabIndex = ad === ilk ? 0 : -1;
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', t.id); p.setAttribute('data-ad', ad); p.tabIndex = 0;
      p.hidden = ad !== ilk;
      /* grup olduğu gibi taşınır (değer ve dinleyici yerinde); taşınan bölümün h2'si Ayarlar'ın altında 3. düzey */
      var g = G[i], h = g.querySelector && g.querySelector('h2');
      if (h && g.tagName === 'SECTION') h.setAttribute('aria-level', '3');
      /* inceleme 6: grubun (h3) içindeki kartların h2'si (Seslendirme) 4. düzey: Ayarlar › Ses ve müzik › Seslendirme */
      else Array.prototype.forEach.call(g.children || [], function (c) { var hc = c.tagName === 'SECTION' && c.querySelector('h2'); if (hc) hc.setAttribute('aria-level', '4'); });
      p.appendChild(g);
      liste.appendChild(t); kok.appendChild(p); sekmeler.push(t); paneller.push(p);
    });
    kap.appendChild(kok);
    ck.baslat(ust);
    sar.addEventListener('ck-sekme', function (e) { var t = e && e.detail && e.detail.sekme; var a = t && t.getAttribute('data-ad'); if (a) yaz(a); });
    /* programla seçim: kitin etkin() ile aynı öznitelikler, odak ve kaydırma yok */
    function sec(ad) {
      var i = ADLAR.indexOf(ad);
      if (i < 0) return false;
      sekmeler.forEach(function (t, j) { t.setAttribute('aria-selected', j === i ? 'true' : 'false'); t.tabIndex = j === i ? 0 : -1; paneller[j].hidden = j !== i; });
      return true;
    }
    function ac(e) {
      for (var j = 0; j < paneller.length; j++) if (e && paneller[j].contains(e)) return paneller[j].hidden ? sec(ADLAR[j]) : false;
      return false;
    }
    function secili() { for (var j = 0; j < sekmeler.length; j++) if (sekmeler[j].getAttribute('aria-selected') === 'true') return ADLAR[j]; return null; }
    return { kok: kok, ac: ac, sec: sec, secili: secili };
  }

  function svKisa(o) {
    var x = o || {}, k = x.kok;
    if (!k || !k.ownerDocument || typeof k.querySelector !== 'function') return null;
    var doc = k.ownerDocument, M = METIN[x.EN ? 'en' : 'tr'];
    var yk = k.querySelector('.av-sv-yakinda'), kut = k.querySelector('.av-sv-kutu input');
    if (!yk || !kut) return null;
    var not = el(doc, 'p', 'av-sv-kisa'), ad = el(doc, 'span', 'av-sv-kisa-ad', M.sv), rz = el(doc, 'span', 'ck-rozet av-sv-kisa-rozet', M.yakinda);
    ad.setAttribute('aria-hidden', 'true');   // başlık (h2) ekran okuyucuda kalır; görünen ad ikinci kez okunmaz
    not.appendChild(ad); not.appendChild(rz); not.appendChild(el(doc, 'span', 'av-sv-kisa-metin', '. ' + M.svNot));   // inceleme 7: rozet ile cümle bitişik okunmasın
    not.hidden = true;
    k.insertBefore(not, k.firstChild && k.firstChild.nextSibling);
    function esitle() {
      var m = (yk.textContent || '').trim();
      var kisa = !!kut.disabled && !yk.hidden && !!m && m !== METIN.tr.yukleniyor && m !== METIN.en.yukleniyor;
      if (kisa) k.setAttribute('data-av-kisa', ''); else k.removeAttribute('data-av-kisa');
      not.hidden = !kisa;
      return kisa;
    }
    esitle();
    if (w.MutationObserver) {
      var mo = new w.MutationObserver(esitle);
      mo.observe(yk, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true });
      mo.observe(kut, { attributes: true, attributeFilter: ['disabled'] });
    }
    return { kok: not, esitle: esitle };
  }

  return { METIN: METIN, ANAHTAR: ANAHTAR, ADLAR: ADLAR, kur: kur, svKisa: svKisa };
});
