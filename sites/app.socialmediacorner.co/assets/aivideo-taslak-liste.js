/* aivideo-taslak-liste.js?v=f10 — AI Video "Projeler" ekranının görünümü (UX bölüm 7; YOL O2, O3, O13, O15; AX16 A 11.1–11.4). aivideo.js'ten ÖNCE yüklenir.
   Davranış (açma, silme + Geri al, 10/10 sınırı) aivideo.js ve aivideo-taslak-yaz.js'te kalır; bu dosya yalnız DOM kurar:
   - AX16 (A 11.3, ortak dil §2.9): nesnenin adı "proje" ("Projeler", "1 / 10 proje"); "taslak" yalnız kayıt durumunda (aivideo-taslak-db).
   - ust(): saklama cümlesi (O15; igux1: dürüst metin — projeler yalnız bu tarayıcıda, çıkışta ve oturum bitince silinir; Geçmiş ile birebir) + "n / 10 proje" sayacı (ck-rozet; 10/10'da --uyari ve "bir proje sil" uyarısı).
     Sınırda davranış değişmez: yeni proje engellenir; "en eski düşer" gibi bir metin YOK. AX16 (A 11.2): ust Tüm projeler panelinin
     içinde durur; Beğendiklerim sekmesinde sayaç görünmez (oradaki liste sunucuda, 10 sınırı yok).
   - geriGit(fn): kartın üstünde "‹ Yeni video" (AX16 A 11.4, kit §4.2 "‹ Üst" deseni; ‹ CSS'te, ekran okuyucu okumaz); alttaki Geri kalktı.
   - yukleniyor(ul, kap) / bitti(ul, kap): nihai boyutta 3 satırlık ck-iskelet, ul aria-busy, durum yalnız ekran okuyucuda (O2; bölge boş eklenir,
     metin 100 ms sonra); bitti listeyi boşaltır. Kutu boşalırken odak içindeyse bölüm h2'sine geçer (Tekrar dene odağı kaybolmaz).
   - bos(kap, fn): ck-durum boş durumu: başlık + neden + tek eylem "Yeni video başlat" (başlangıç formuna döner; eski ad
     "Video oluştur" video üretmiyordu, G8-1/2). Tek eylem sayfanın birincili (data-birincil; amber yalnız onda).
   - hata(kap, fn): ck-durum--hata + "Tekrar dene" (teknik ayrıntı yok).
   - satir(o): proje satırı (O13), iki sekmede aynı bileşen: palet küçük resmi (Geçmiş › AI Video projeleri ile aynı üç bant: zemin, vurgu,
     metin; renk yoksa boş kesik çerçeve) + başlık (AX16 A 11.1: tam metin, CSS iki satırda keser, title tam ad) + görsel dil rozeti + etiket + üst satır
     ("n sahne · süre · oran · tarih") + isteğe bağlı not. Birincil düğme görsel olarak öne çıkan ama amber olmayan düğme (çok satırda
     birden fazla amber olmasın). Tüm projeler: "Aç" + satırın tamamı Aç'ın tıklama alanı (CSS ::after), "Sil" hayalet.
     Beğendiklerim (o.ac = {metin, sinif}, o.tumSatir === false): birincil "Benzerini yap · N kredi" (yalnız düğme tıklanır), o.ek ikincil
     düğmeler hayalet ("Beğeniyi kaldır"). Hayalet düğmeler (ek + Sil) .av-proje-ikincil grubunda. Görsel dil rozeti kendi boyunda (sütunu
     doldurmaz). Olay bağlamak çağırana kalır.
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
    tr: { sakla: 'AI Video projelerin yalnız bu tarayıcıda durur (en çok 10). Çıkış yaptığında ya da oturumun sona erdiğinde (en geç 30 gün) silinir. Kalıcı kopya için Editör’e aktar ya da videoyu indir.',
      sayac: ' proje', yukleniyor: 'Projeler yükleniyor…',
      bosB: 'Henüz proje yok', bosM: 'Oluşturduğun her video burada proje olarak durur; istediğin zaman açıp düzenlemeye devam edersin.',
      bosE: 'Yeni video başlat',
      hataB: 'Projeler açılamadı', hataM: 'Gizli pencerede ya da tarayıcı depolaması kapalıyken projeler okunamaz. Normal pencerede yeniden dene.',
      tekrar: 'Yeniden dene', ac: 'Aç', acE: 'Aç: ', sil: 'Sil', silE: 'Sil: ', geri: 'Yeni video', geriE: 'Yeni video formuna dön' },
    en: { sakla: 'Your AI Video projects live only in this browser (up to 10). They’re deleted when you log out or your session ends (30 days at most). For a permanent copy, send it to Editor or download the video.',
      sayac: ' projects', yukleniyor: 'Loading projects…',
      bosB: 'No projects yet', bosM: 'Every video you create is kept here as a project, so you can open it and keep editing any time.',
      bosE: 'Start a new video',
      hataB: 'Could not open projects', hataM: 'Projects cannot be read in a private window or when browser storage is off. Try again in a normal window.',
      tekrar: 'Try again', ac: 'Open', acE: 'Open: ', sil: 'Delete', silE: 'Delete: ', geri: 'New video', geriE: 'New video: back to the form' }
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
        /* sayac(n, doluMetin): n kayıtlı proje; n ≥ 10 → uyarı rozeti + doluMetin (aivideo-taslak-yaz 'dolu': "… Yeni proje için birini sil.") */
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
      /* geriGit(fn) → kartın üstündeki "‹ Yeni video" (btn-metin; ‹ CSS ::before, okunmaz); erişilebilir ad görünür metni içerir (WCAG 2.5.3) */
      geriGit: function (fn) {
        var b = dugme(Y.geri, 'btn-metin av-geri-git'); b.setAttribute('aria-label', Y.geriE);
        if (typeof fn === 'function') b.addEventListener('click', fn); return b;
      },
      /* satir({film, renk?, ust?, etiket?, rozet?, not?, sil?, ac?: {metin, sinif?, etiket?} | false, tumSatir?, ek?: [{metin, sinif?, etiket?}]})
         → {li, ac|null, sil|null, ek: [düğme]} (ac:false → birincil düğme yok; renk:false → küçük resim boş, varsayılan palet uydurulmaz). Başlık kısaltılmaz: CSS iki satırda üç noktayla keser, title tam adı taşır (A 11.1) */
      satir: function (s) {
        var f = s && s.film || {}, ad = typeof f.baslik === 'string' && f.baslik.trim() ? f.baslik.trim() : 'AI video', tum = s.tumSatir !== false;
        var li = el('li', 'av-taslak av-proje' + (tum ? '' : ' av-proje--tiksiz')), kk = el('span', 'av-proje-kucuk'), bi = el('div', 'av-taslak-bilgi'), ey = el('div', 'av-eylem'), ba = el('span', 'av-taslak-ad', ad);
        kk.setAttribute('aria-hidden', 'true'); ba.setAttribute('title', ad);
        (s.renk === false ? [] : renkler(f)).forEach(function (h) { var r = el('span', 'av-proje-renk'); r.style.setProperty('--avp-r', h); kk.appendChild(r); });
        li.appendChild(kk); bi.appendChild(ba);
        if (s.rozet) bi.appendChild(el('span', 'av-gd-rozet', s.rozet));
        if (s.etiket) bi.appendChild(el('span', 'av-cocuk-etiket', s.etiket));
        if (s.ust) bi.appendChild(el('span', 'ipucu', s.ust));
        if (s.not) bi.appendChild(el('span', 'ipucu av-yok', s.not));
        li.appendChild(bi);
        var A = s.ac && typeof s.ac.metin === 'string' ? s.ac : null, ac = null;
        if (s.ac !== false) { ac = dugme(A ? A.metin : Y.ac, 'btn-cizgi btn-kucuk av-proje-ac' + (A && A.sinif ? ' ' + A.sinif : '')); ac.setAttribute('aria-label', (A ? (A.etiket || A.metin) + ': ' : Y.acE) + ad); ey.appendChild(ac); }
        /* hayalet ikinciller tek grupta (inceleme 4): Beğendiklerim'de birincilin altında kendi satırları, ilk yazı birincilin sol kenarıyla hizalı */
        var ik = el('div', 'av-proje-ikincil');
        var ek = (Array.isArray(s.ek) ? s.ek : []).filter(function (x) { return x && typeof x.metin === 'string'; }).map(function (x) {
          var b = dugme(x.metin, 'btn-hafif btn-kucuk av-proje-ek' + (x.sinif ? ' ' + x.sinif : '')); b.setAttribute('aria-label', (x.etiket || x.metin) + ': ' + ad); ik.appendChild(b); return b;
        });
        var sil = null; if (s.sil) { sil = dugme(Y.sil, 'btn-hafif btn-kucuk av-proje-sil'); sil.setAttribute('aria-label', Y.silE + ad); ik.appendChild(sil); }
        if (ik.children.length) ey.appendChild(ik);
        li.appendChild(ey);
        return { li: li, ac: ac, sil: sil, ek: ek };
      }
    };
  }
  return { kur: kur, M: M, SINIR: SINIR };
});
