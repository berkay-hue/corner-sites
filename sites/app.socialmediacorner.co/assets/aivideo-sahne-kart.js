/* aivideo-sahne-kart.js?v=f2 — AI Video düzenleyicide sahne kartının eylem satırı, "Sahne ayarları" katlaması, ritim dili, sahne silmede
   "Geri al" bildirimi ve AI ile düzelt talimat sayacı (UX bölüm 10; YOL B02, B03, B05; ortak dil O6, O9, O10, O12). aivideo.js'ten ÖNCE yüklenir.
   Yalnız DOM kurar ve metin üretir; sahne verisi, sıra değiştirme/kopyalama/silme kuralları, AI düzelt isteği ve kredisi aivideo.js'te kalır.
   - eylem(o): görünür ↑ / ↓ (ikon düğmesi, aria-label + title) + "✦ Yeniden yaz"; Kopyala ve Sil "Diğer" açılır menüsünde (kit ck-acilir +
     data-ck-acilir-liste: klavyeyle açılınca odak ilk öğede, ↑/↓/Home/End öğeler arasında, Esc kapatır ve odağı "Diğer"e döndürür).
     Kit bağlaması çağıranda (ck.baslat(liste)). data-k anahtarları (yukari, asagi, revize, diger, kopya, sil) odak geri yükleme içindir.
     Pasif menü öğesinin altında kısa neden (aria-describedby); "Diğer"deyken Alt+↑/↓ menüyü açmaz, sahneyi taşır (altOk; kitten önce, capture).
   - ayar(o): Tür / Bölüm / Geçiş / Efekt / Süre alanları details.st-acilir "Sahne ayarları" içinde; select'ler kit ck-secim (O9; sar(),
     veri sahnesinin Grafik seçicisi de);
     özet satırı kapalıyken geçiş ve efekti söyler; Süre yardımı insan dilinde ("Yaklaşık 2,1 sn · ritim: dakikada 117 vuruş"; O12).
   - ritim(vurus, bpm): { sn, hap, yardim } — kartın başlığındaki hap ("≈ 2,1 sn") ve Süre yardımı. Hesap (vuruş × 60 / BPM) yalnız burada.
   - geriAl(o): sahne silindikten sonra kit eylemli bilgi toast'u "“İlk satır” sahnesi silindi." + "Geri al" (kendiliğinden kapanmaz, WCAG 2.2.1);
     tek geri alma: yeni silmede önceki bildirim kapanır; geriKapat() proje değişince çağrılır. Kit yoksa null.
   - sayac(o): talimat alanının altında "n / 300" (tabular); sınıra 20 karakter kala ve sınırda birer kez duyurur (her tuşta değil).
   DOM yalnız createElement/textContent/setAttribute; satır içi stil ve HTML dizesi yok. Ağ yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = m; else if (kok) kok.SmcAvSahneKart = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
  'use strict';
  var YAKIN = 20, KISA = 40, say = 0, sonGeri = null;
  /* tek geri alma: açık "Geri al" bildirimi (kur'dan bağımsız; proje değişince de kapanır) */
  function geriKapat() { var t = sonGeri; sonGeri = null; if (t && typeof t.kapat === 'function') t.kapat(); }
  var M = {
    tr: { yukari: 'Yukarı taşı', asagi: 'Aşağı taşı', yukariE: 'Sahne {n} yukarı taşı', asagiE: 'Sahne {n} aşağı taşı',
      yeniden: 'Yeniden yaz', yenidenE: 'Sahne {n} yeniden yaz', diger: 'Diğer', digerE: 'Diğer işlemler, sahne {n}',
      kopya: 'Sahneyi kopyala', sil: 'Sahneyi sil', ayar: 'Sahne ayarları', gecis: 'Geçiş', efekt: 'Efekt',
      hap: '≈ {s} sn', yardim: 'Yaklaşık {s} sn · ritim: dakikada {b} vuruş', silindi: 'Sahne {n} silindi.', silindiA: '“{a}” sahnesi silindi.', geriAl: 'Geri al',
      sinir: 'Sınıra {n} karakter kaldı.', tam: 'Sınıra ulaştın.', silYok: 'Tek sahne kaldı; silinemez.', kopyaYok: 'En çok {n} sahne olabilir.' },
    en: { yukari: 'Move up', asagi: 'Move down', yukariE: 'Move scene {n} up', asagiE: 'Move scene {n} down',
      yeniden: 'Rewrite', yenidenE: 'Rewrite scene {n}', diger: 'More', digerE: 'More actions, scene {n}',
      kopya: 'Duplicate scene', sil: 'Delete scene', ayar: 'Scene settings', gecis: 'Transition', efekt: 'Effect',
      hap: '≈ {s} s', yardim: 'About {s} s · tempo: {b} beats per minute', silindi: 'Scene {n} deleted.', silindiA: 'Scene “{a}” deleted.', geriAl: 'Undo',
      sinir: '{n} characters left.', tam: 'You’ve reached the limit.', silYok: 'Only one scene left; it can’t be deleted.', kopyaYok: 'Up to {n} scenes.' }
  };
  function f(s, o) { return String(s).replace(/\{(\w+)\}/g, function (_, k) { return o[k] != null ? String(o[k]) : ''; }); }

  function kur(o) {
    o = o || {};
    var d = o.d || (w && w.document), EN = !!o.EN, Y = M[EN ? 'en' : 'tr'];
    function el(ad, sinif, yazi) { var e = d.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; }
    function dugme(yazi, sinif, k, fn) { var b = el('button', sinif, yazi); b.type = 'button'; b.setAttribute('data-k', k); if (fn) b.addEventListener('click', fn); return b; }
    function sayiYaz(x) { var s = String(Math.round(x * 10) / 10); return EN ? s : s.replace('.', ','); }
    function pasif(b, v) { if (v) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); }

    /* ritim: sahne süresi saniye (1 ondalık); bpm geçersizse 120 varsayılır (motorla aynı aralıkta değil, yalnız metin) */
    function ritim(vurus, bpm) {
      var v = Number(vurus), b = Number(bpm); if (!(b > 0)) b = 120; if (!(v > 0)) v = 1;
      var sn = v * 60 / b, s = sayiYaz(sn);
      return { sn: sn, hap: f(Y.hap, { s: s }), yardim: f(Y.yardim, { s: s, b: Math.round(b) }) };
    }

    /* eylem({no, ilk, son, ai, neden, kopyaOk, silOk, sinir, yukari, asagi, yeniden, kopya, sil, altOk(yon)}) → { kok, yuk, asa, yen, diger, kop, sil } */
    function eylem(x) {
      var no = x.no, ey = el('div', 'av-eylem av-sahne-eylem');
      var yuk = dugme('↑', 'btn btn-cizgi btn-kucuk av-sahne-tasi', 'yukari', x.yukari), asa = dugme('↓', 'btn btn-cizgi btn-kucuk av-sahne-tasi', 'asagi', x.asagi);
      yuk.setAttribute('aria-label', f(Y.yukariE, { n: no })); yuk.setAttribute('title', Y.yukari);
      asa.setAttribute('aria-label', f(Y.asagiE, { n: no })); asa.setAttribute('title', Y.asagi);
      pasif(yuk, x.ilk); pasif(asa, x.son);
      var yen = dugme('✦ ' + Y.yeniden, 'btn btn-cizgi btn-kucuk av-ai', 'revize', x.yeniden);
      yen.setAttribute('aria-label', f(Y.yenidenE, { n: no })); pasif(yen, !x.ai); if (!x.ai && x.neden) yen.setAttribute('aria-describedby', x.neden);
      var ac = el('div', 'ck-acilir av-sahne-diger'), pid = 'av-sd-' + (++say);
      var dg = dugme(Y.diger, 'btn btn-cizgi btn-kucuk av-sahne-diger-ac', 'diger', null);
      dg.setAttribute('data-ck-acilir', ''); dg.setAttribute('data-ck-acilir-liste', ''); dg.setAttribute('aria-controls', pid); dg.setAttribute('aria-expanded', 'false');
      dg.setAttribute('aria-label', f(Y.digerE, { n: no }));
      if (typeof o.ikon === 'function') dg.appendChild(o.ikon('asagi', 'av-ikon av-sahne-diger-ok'));
      var p = el('div', 'ck-acilir__panel'), ul = el('ul', 'ck-acilir__liste'); p.id = pid; p.hidden = true;
      var kop = dugme(Y.kopya, 'ck-acilir__oge', 'kopya', x.kopya), sil = dugme(Y.sil, 'ck-acilir__oge ck-acilir__oge--tehlike av-sil', 'sil', x.sil);
      pasif(kop, x.kopyaOk === false); pasif(sil, x.silOk === false);
      [[kop, x.kopyaOk === false && f(Y.kopyaYok, { n: x.sinir || 8 })], [sil, x.silOk === false && Y.silYok]].forEach(function (a) {
        var li = el('li'); li.appendChild(a[0]);
        if (a[1]) { var ne = el('p', 'av-sahne-diger-neden', a[1]); ne.id = pid + '-' + a[0].getAttribute('data-k'); a[0].setAttribute('aria-describedby', ne.id); li.appendChild(ne); }
        ul.appendChild(li);
      });
      p.appendChild(ul); ac.appendChild(dg); ac.appendChild(p);
      /* "Diğer"deyken Alt+↑/↓: kitin tetikleyici dinleyicisi menüyü açmadan önce yakalanır, sahne taşınır */
      ac.addEventListener('keydown', function (e) {
        if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') || e.target !== dg) return;
        e.preventDefault(); e.stopPropagation(); if (typeof x.altOk === 'function') x.altOk(e.key === 'ArrowUp' ? -1 : 1);
      }, true);
      [yuk, asa, yen, ac].forEach(function (e) { ey.appendChild(e); });
      return { kok: ey, yuk: yuk, asa: asa, yen: yen, diger: dg, kop: kop, sil: sil };
    }

    /* sar(select) → kit ck-secim (select.ck-girdi + span.ck-secim, yerinde; label for=id aynen); ikinci kez sarmaz */
    function sar(s) {
      if (!s || !s.parentNode || /(^| )ck-secim( |$)/.test(s.parentNode.className || '')) return s;
      s.classList.add('ck-girdi'); var sp = el('span', 'ck-secim'); s.parentNode.insertBefore(sp, s); sp.appendChild(s); return s;
    }

    /* ayar({alanlar, vu, vuAlan, bpm(), acik, degis(v)}) → { kok, yaz() } — alanlar: alanK kapları (null atlanır) */
    function ayar(x) {
      var det = el('details', 'st-acilir av-sahne-ayar'), sm = el('summary', null), ad = el('span', 'av-sahne-ayar-ad', Y.ayar), oz = el('span', 'st-ozet');
      oz.setAttribute('aria-hidden', 'true');
      sm.appendChild(ad); sm.appendChild(oz); det.appendChild(sm);
      var ic = el('div', 'st-acilir-ic'), iz = el('div', 'av-izgara av-sahne-ayar-izgara');
      (x.alanlar || []).forEach(function (k) {
        if (!k) return;
        sar(k.querySelector && k.querySelector('select'));
        iz.appendChild(k);
      });
      ic.appendChild(iz); det.appendChild(ic);
      if (x.acik) det.open = true;
      var ip = x.vuAlan && x.vuAlan.querySelector ? x.vuAlan.querySelector('p.ipucu') : null;
      function secili(k) { var s = k && k.querySelector && k.querySelector('select'); var op = s && s.options && s.options[s.selectedIndex]; return op ? op.textContent : ''; }
      function yaz() {
        var al = x.alanlar || [], g = secili(al[2]), e = secili(al[3]);
        oz.textContent = [g && Y.gecis + ': ' + g, e && Y.efekt + ': ' + e].filter(Boolean).join(' · ');
        var v = Math.round(Number(x.vu && x.vu.value));
        if (ip && v >= 1 && v <= 32) ip.textContent = ritim(v, typeof x.bpm === 'function' ? x.bpm() : x.bpm).yardim;
      }
      yaz();
      det.addEventListener('change', yaz);
      det.addEventListener('toggle', function () { if (typeof x.degis === 'function') x.degis(det.open); });
      return { kok: det, yaz: yaz };
    }

    /* silMetin(no, ilkSatir): "“Rapor mu, karar mı?” sahnesi silindi." (uzun satır 40 karakterde …); satır yoksa "Sahne 3 silindi." */
    function silMetin(no, a) {
      a = String(a || '').replace(/\s+/g, ' ').trim(); var c = Array.from(a);
      if (c.length > KISA) a = c.slice(0, KISA - 1).join('').trim() + '…';
      return a ? f(Y.silindiA, { a: a }) : f(Y.silindi, { n: no });
    }
    /* geriAl({no, ad, geriFn, odakGeri}) → toast | null. Tek geri alma: önceki açık bildirim kapanır. Kit yoksa null (çağıran yalnız duyurur) */
    function geriAl(x) {
      var CK = o.ck || (w && w.ck);
      if (!CK || typeof CK.toast !== 'function') return null;
      geriKapat();
      var t = CK.toast({ metin: silMetin(x.no, x.ad), tur: 'bilgi', eylem: Y.geriAl, eylemFn: function () { sonGeri = null; x.geriFn(); }, odakGeri: x.odakGeri }) || null;
      sonGeri = t; return t;
    }

    /* sayac({alan, sinir, duyur}) → p.ipucu.av-sayac; alanın aria-describedby'ına eklenir (sayaç okunur, her tuşta duyurulmaz) */
    function sayac(x) {
      var a = x.alan, n0 = x.sinir || 300, p = el('p', 'ipucu av-sayac'), yakin = false, tam = false;
      p.id = (a.id || 'av-tal') + '-s';
      var db = (a.getAttribute('aria-describedby') || '').split(' ').filter(Boolean); db.push(p.id); a.setAttribute('aria-describedby', db.join(' '));
      function yaz(duy) {
        var n = Array.from(a.value || '').length, k = n0 - n;
        p.textContent = n + ' / ' + n0;
        /* iki ayrı bayrak: harf harf 280 → 300 yazınca önce "20 kaldı", sınırda "ulaştın" (ikisi de birer kez; geri çekilince sıfırlanır) */
        var y = k <= YAKIN, t = k <= 0, msj = duy && t && !tam ? Y.tam : duy && y && !yakin ? f(Y.sinir, { n: k }) : '';
        if (msj && typeof x.duyur === 'function') x.duyur(msj);
        yakin = y; tam = t;
      }
      yaz(false);
      a.addEventListener('input', function () { yaz(true); });
      return { kok: p, yaz: yaz };
    }

    return { ritim: ritim, eylem: eylem, ayar: ayar, sar: sar, geriAl: geriAl, geriKapat: geriKapat, silMetin: silMetin, sayac: sayac };
  }

  return { M: M, kur: kur };
});
