/* aivideo-taslak-liste.js?v=f2 — AI Video "Taslaklar" ekranının görünümü (UX bölüm 7; YOL O2, O3, O13, O15). aivideo.js'ten ÖNCE yüklenir.
   Davranış (açma, silme + Geri al, 10/10 sınırı) aivideo.js ve aivideo-taslak-yaz.js'te kalır; bu dosya yalnız DOM kurar:
   - ust(): saklama cümlesi (O15, tek cümle) + "n / 10 taslak" sayacı (ck-rozet; 10/10'da --uyari ve "bir taslak sil" uyarısı).
     Sınırda davranış değişmez: yeni taslak engellenir; "en eski düşer" gibi bir metin YOK.
   - yukleniyor(ul, kap) / bitti(ul, kap): nihai boyutta 3 satırlık ck-iskelet, ul aria-busy, durum yalnız ekran okuyucuda (O2; bölge boş eklenir,
     metin 100 ms sonra); bitti listeyi boşaltır. Kutu boşalırken odak içindeyse bölüm h2'sine geçer (Tekrar dene odağı kaybolmaz).
   - bos(kap, fn): ck-durum boş durumu: başlık + neden + tek eylem "Yeni video başlat" (başlangıç formuna döner; eski ad
     "Video oluştur" video üretmiyordu, G8-1/2). Tek eylem sayfanın birincili (data-birincil; amber yalnız onda).
   - hata(kap, fn): ck-durum--hata + "Tekrar dene" (teknik ayrıntı yok).
   - satir(o): proje satırı (O13): palet küçük resmi (Geçmiş › AI Video projeleri ile aynı üç bant: zemin, vurgu, metin) + başlık +
     etiket + "n sahne · süre · oran · tarih"; "Aç" görsel olarak öne çıkan ama amber olmayan düğme (çok satırda birden fazla amber
     olmasın), satırın tamamı Aç'ın tıklama alanı (CSS ::after), "Sil" hayalet. Olay bağlamak çağırana kalır.
   DOM yalnız createElement/textContent/setAttribute; renk yalnız --avp-r özel özelliğiyle (setProperty). Ağ yok. */
(function (kok, fab) {
  var m = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = m; else if (kok) kok.SmcAvTaslakListe = m;
})(typeof window !== 'undefined' ? window : this, function (w) {
  'use strict';
  var SINIR = 10, HEX = /^#[0-9a-f]{6}$/i, NS = 'http://www.w3.org/2000/svg';
  var IKON = { film: ['M4 5h16v14H4z', 'M8 5v14', 'M16 5v14', 'M4 9.5h4', 'M4 14.5h4', 'M16 9.5h4', 'M16 14.5h4'],
    uyari: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 8v5', 'M12 16h.01'] };
  var M = {
    tr: { sakla: 'AI Video projeleri yalnız bu cihazda tutulur (en çok 10); kendiliğinden silinmez.',
      sayac: ' taslak', yukleniyor: 'Taslaklar yükleniyor…',
      bosB: 'Henüz taslak yok', bosM: 'Oluşturduğun her video burada taslak olarak durur; istediğin zaman açıp düzenlemeye devam edersin.',
      bosE: 'Yeni video başlat',
      hataB: 'Taslaklar açılamadı', hataM: 'Gizli pencerede ya da tarayıcı depolaması kapalıyken taslaklar okunamaz. Normal pencerede yeniden dene.',
      tekrar: 'Tekrar dene', ac: 'Aç', acE: 'Aç: ', sil: 'Sil', silE: 'Sil: ' },
    en: { sakla: 'AI Video projects are kept only on this device (up to 10); they are never deleted automatically.',
      sayac: ' drafts', yukleniyor: 'Loading drafts…',
      bosB: 'No drafts yet', bosM: 'Every video you create is kept here as a draft, so you can open it and keep editing any time.',
      bosE: 'Start a new video',
      hataB: 'Could not open drafts', hataM: 'Drafts cannot be read in a private window or when browser storage is off. Try again in a normal window.',
      tekrar: 'Try again', ac: 'Open', acE: 'Open: ', sil: 'Delete', silE: 'Delete: ' }
  };

  function kur(o) {
    o = o || {};
    var d = o.d || (w && w.document), Y = M[o.EN ? 'en' : 'tr'], PL = o.PL || (w && w.SmcAvPalet) || null;
    function el(ad, sinif, yazi) { var e = d.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; }
    function dugme(yazi, sinif) { var b = el('button', 'btn ' + sinif, yazi); b.type = 'button'; return b; }
    function ikon(ad) {
      var k = el('span', 'ck-durum__ikon'); k.setAttribute('aria-hidden', 'true');
      if (typeof d.createElementNS !== 'function') return k;
      var s = d.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('focusable', 'false'); s.setAttribute('class', 'av-ikon');
      IKON[ad].forEach(function (x) { var p = d.createElementNS(NS, 'path'); p.setAttribute('d', x); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '1.75'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.appendChild(p); });
      k.appendChild(s); return k;
    }
    /* odak kutunun içindeyse (ör. "Tekrar dene") kutu boşalmadan bölüm başlığına geçer; yoksa BODY'ye düşerdi (inceleme 1) */
    function odakKoru(kap) {
      var ak = d.activeElement; if (!ak || typeof kap.contains !== 'function' || !kap.contains(ak)) return;
      var b = typeof kap.closest === 'function' ? kap.closest('section') : null, h = b && b.querySelector('h2');
      if (h && typeof h.focus === 'function') h.focus();
    }
    function temizle(kap) { odakKoru(kap); kap.textContent = ''; kap.className = 'av-taslak-durum'; kap.removeAttribute('role'); kap.hidden = true; }
    function durum(kap, hata, baslik, metin, eylem) {
      temizle(kap); kap.className = 'ck-durum av-taslak-durum' + (hata ? ' ck-durum--hata' : ''); kap.hidden = false;
      if (hata) kap.setAttribute('role', 'alert');
      kap.appendChild(ikon(hata ? 'uyari' : 'film')); kap.appendChild(el('h3', 'ck-durum__baslik', baslik)); kap.appendChild(el('p', 'ck-durum__metin', metin));
      var e = el('div', 'ck-durum__eylem'); e.appendChild(eylem); kap.appendChild(e); return eylem;
    }
    /* palet küçük resmi: zemin, vurgu, metin (Geçmiş ile aynı sıra); renk yalnız doğrulanmış #rrggbb */
    function renkler(f) {
      var p = null; try { p = PL && typeof PL.paletCoz === 'function' ? PL.paletCoz(f) : null; } catch (_) { p = null; }
      return p ? [p.zemin, p.vurgu, p.metin].filter(function (h) { return typeof h === 'string' && HEX.test(h); }) : [];
    }
    return {
      SINIR: SINIR,
      metin: function (ad) { return Object.prototype.hasOwnProperty.call(Y, ad) ? Y[ad] : ''; },
      ust: function () {
        var k = el('div', 'av-taslak-ust'), sat = el('div', 'av-taslak-ust-satir'), r = el('span', 'ck-rozet av-taslak-sayac'), u = el('div', 'ck-uyari ck-uyari--uyari av-taslak-sinir'), g = el('div', 'ck-uyari__govde'), um = el('p', 'ck-uyari__metin');
        sat.appendChild(el('p', 'av-yazi av-taslak-sakla', Y.sakla)); r.hidden = true; sat.appendChild(r); k.appendChild(sat);
        u.setAttribute('role', 'status'); u.hidden = true; g.appendChild(um); u.appendChild(g); k.appendChild(u);
        /* sayac(n, doluMetin): n kayıtlı taslak; n ≥ 10 → uyarı rozeti + doluMetin (aivideo-taslak-yaz 'dolu': "… Yeni taslak için birini sil.") */
        return { kok: k, rozet: r, uyari: u, sayac: function (n, doluMetin) {
          var x = typeof n === 'number' && isFinite(n) && n > 0 ? Math.floor(n) : 0, dolu = x >= SINIR;
          r.textContent = x + ' / ' + SINIR + Y.sayac; r.className = 'ck-rozet av-taslak-sayac' + (dolu ? ' ck-rozet--uyari' : ''); r.hidden = !x;
          um.textContent = dolu && doluMetin ? doluMetin : ''; u.hidden = !(dolu && doluMetin);
        } };
      },
      yukleniyor: function (ul, kap) {
        /* canlı bölge önce boş eklenir, metin 100 ms sonra yazılır: dolu eklenen bölgeyi ekran okuyucular çoğu zaman duyurmaz (inceleme 4) */
        temizle(kap); kap.hidden = false; var st = el('p', 'ck-gizli'); st.setAttribute('role', 'status'); kap.appendChild(st);
        setTimeout(function () { if (st.parentNode === kap) st.textContent = Y.yukleniyor; }, 100);
        ul.textContent = ''; ul.setAttribute('aria-busy', 'true');
        for (var i = 0; i < 3; i++) {
          var li = el('li', 'av-taslak av-proje av-proje-isk'), b = el('div', 'av-taslak-bilgi');
          li.setAttribute('aria-hidden', 'true'); li.appendChild(el('span', 'ck-iskelet av-proje-kucuk'));
          b.appendChild(el('span', 'ck-iskelet ck-iskelet--metin ck-iskelet--w60')); b.appendChild(el('span', 'ck-iskelet ck-iskelet--metin ck-iskelet--w80'));
          li.appendChild(b); li.appendChild(el('span', 'ck-iskelet av-proje-isk-dugme')); ul.appendChild(li);
        }
      },
      /* bitti: iskelet (ya da eski satırlar) kalkar; hata yolunda boş liste + hata kutusu kalır, iskelet altta asılı kalmaz */
      bitti: function (ul, kap) { ul.removeAttribute('aria-busy'); ul.textContent = ''; temizle(kap); },
      bos: function (kap, fn) { var b = dugme(Y.bosE, 'btn-ana'); b.setAttribute('data-birincil', ''); if (typeof fn === 'function') b.addEventListener('click', fn); return durum(kap, false, Y.bosB, Y.bosM, b); },
      hata: function (kap, fn) { var b = dugme(Y.tekrar, 'btn-cizgi'); if (typeof fn === 'function') b.addEventListener('click', fn); return durum(kap, true, Y.hataB, Y.hataM, b); },
      /* satir({film, ust, etiket?, sil?}) → {li, ac, sil|null} */
      satir: function (s) {
        var f = s && s.film || {}, ad = typeof f.baslik === 'string' && f.baslik ? f.baslik : 'AI video';
        var li = el('li', 'av-taslak av-proje'), kk = el('span', 'av-proje-kucuk'), bi = el('div', 'av-taslak-bilgi'), ey = el('div', 'av-eylem');
        kk.setAttribute('aria-hidden', 'true');
        renkler(f).forEach(function (h) { var r = el('span', 'av-proje-renk'); r.style.setProperty('--avp-r', h); kk.appendChild(r); });
        li.appendChild(kk); bi.appendChild(el('span', 'av-taslak-ad', ad));
        if (s.etiket) bi.appendChild(el('span', 'av-cocuk-etiket', s.etiket));
        if (s.ust) bi.appendChild(el('span', 'ipucu', s.ust));
        li.appendChild(bi);
        var ac = dugme(Y.ac, 'btn-cizgi btn-kucuk av-proje-ac'); ac.setAttribute('aria-label', Y.acE + ad); ey.appendChild(ac);
        var sil = null; if (s.sil) { sil = dugme(Y.sil, 'btn-hafif btn-kucuk av-proje-sil'); sil.setAttribute('aria-label', Y.silE + ad); ey.appendChild(sil); }
        li.appendChild(ey);
        return { li: li, ac: ac, sil: sil };
      }
    };
  }
  return { kur: kur, M: M, SINIR: SINIR };
});
