/* aivideo-klip-arayuz.js — SmcAvKlipArayuz: AI Video F14-5 "Gerçek video" (Pexels klip) arayüzü.
   Motor/çizim SmcAvKlip'te (aivideo-klip.js); bu dosya yalnız bağlar: Yaratıcı kipte "Gerçek video" anahtarı (plan gövdesine klip:true),
   plan yanıtındaki klip kayıtlarını düzenleyiciye taşır (kur), sahne sırası değişince kayıtları sahne nesnesiyle yeniden eşler (esitle),
   film kartının altındaki atıf satırı ("Video: Ad / Pexels"), sahne kartında "Klibi değiştir" (POST /gen/aivideo mod "klip_degistir").
   Bayrak: /gen/quota → aivideo_kredi.klip_acik (yalnız yönetim + PEXELS_API_KEY + llm_ayar aivideo_klip = "1") → SmcAvOzel K().klip.
   Bayrak yoksa anahtar hiç görünmez ve gövdeye klip eklenmez; sunucu kapısı (klipAcik) her istekte ayrıca denetler.
   Güvenlik: DOM yalnız createElement/textContent/setAttribute (innerHTML yok); dış bağlantı yalnız https, rel="noopener nofollow" target="_blank".
   Klasik <script defer>; tek genel ad window.SmcAvKlipArayuz; Node'da module.exports (testler sahte DOM ile kurar). */
(function (kok, kur) {
  'use strict';
  var api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvKlipArayuz) kok.SmcAvKlipArayuz = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var SURE = 20000, URL_MAX = 500, AD_MAX = 120;
  /* F16: sunucu artık her sahneye kayıt döndürür (en çok 100 sahne, farklı video ≤3); eski üst sınır 8 idi */
  var KLIP_KAYIT = 100;

  /* httpsMi(u) → yalnız https:// ile başlayan, boşluksuz, ≤500 karakter adres */
  function httpsMi(u) {
    return typeof u === 'string' && u.length <= URL_MAX && /^https:\/\/[^\s"'<>\\]+$/.test(u);
  }
  function ad(x) {
    return typeof x === 'string' ? x.replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, AD_MAX) : '';
  }

  /* atifTekil(liste) → [{yazar, yazar_url, pexels_url}]: yazar başına tek satır (anahtar yazar_url, yoksa ad, yoksa video adresi); sıra korunur */
  function atifTekil(liste) {
    var gor = {}, out = [];
    (Array.isArray(liste) ? liste : []).forEach(function (a) {
      if (!a || typeof a !== 'object') return;
      var y = ad(a.yazar), yu = httpsMi(a.yazar_url) ? a.yazar_url : '', pu = httpsMi(a.pexels_url) ? a.pexels_url : '';
      var k = yu ? 'u:' + yu : y ? 'a:' + y.toLowerCase() : pu ? 'p:' + pu : 'bos';
      if (gor[k]) return;
      gor[k] = true;
      out.push({ yazar: y, yazar_url: yu, pexels_url: pu });
    });
    return out;
  }

  /* F14-5 inceleme (F1): yazar adı üçüncü tarafın serbest metnidir ve yayın açıklamasına DÜZ metin olarak girer. Platformda etkin öğeye
     dönüşebilecek parçalar atılır: @kullanıcı, #etiket, bağlantı/alan adı (http(s)://, www., ad.uzantı). Geriye ad kalmazsa yalnız "Pexels".
     Sayfadaki atıf satırı (atifSatiri) adı textContent ile gösterir; orada temizlik gerekmez. */
  function aciklamaAdi(x) {
    return ad(x).replace(/\S*(?:https?:\/\/|www\.)\S*/gi, ' ').replace(/\S+\.[a-z]{2,}(?:\/\S*)?/gi, ' ')
      .replace(/[@#＠＃]\S*/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
  }
  /* atifMetni(liste) → "Video: Ad / Pexels" satırları (\n ile); klip yoksa "" (Yayınla/Paylaş açıklaması düz metin) */
  function atifMetni(liste) {
    var gor = {};
    return atifTekil(liste).map(function (a) { var y = aciklamaAdi(a.yazar); return 'Video: ' + (y ? y + ' / ' : '') + 'Pexels'; })
      .filter(function (m) { if (gor[m]) return false; gor[m] = true; return true; }).join('\n');
  }

  /* atifSatiri(d, liste, kap?) → kap (ya da yeni <p>) içine "Video: <a>Ad</a> / <a>Pexels</a>" satırları; klip yoksa kap boş ve gizli */
  function atifSatiri(d, liste, kap) {
    var p = kap || d.createElement('p');
    if (!kap) p.className = 'ipucu av-klip-atif';
    while (p.firstChild) p.removeChild(p.firstChild);
    var L = atifTekil(liste);
    function bag(yazi, u) {
      if (!u) return d.createTextNode(yazi);
      var a = d.createElement('a');
      a.textContent = yazi;
      a.setAttribute('href', u);
      a.setAttribute('rel', 'noopener nofollow');
      a.setAttribute('target', '_blank');
      return a;
    }
    L.forEach(function (a, i) {
      if (i) p.appendChild(d.createTextNode(' · '));
      p.appendChild(d.createTextNode('Video: '));
      if (a.yazar) { p.appendChild(bag(a.yazar, a.yazar_url)); p.appendChild(d.createTextNode(' / ')); }
      p.appendChild(bag('Pexels', a.pexels_url));
    });
    p.hidden = !L.length;
    return p;
  }

  function kurArayuz(c) {
    var w = c.w, d = c.d || (w && w.document), EN = !!c.EN, OZ = c.OZ;
    var KL = c.KL || (w && w.SmcAvKlip) || null;
    function T(tr, en) { return EN ? en : tr; }
    function el(adi, sinif, yazi) { var e = d.createElement(adi); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; }
    function duyur(m) { if (typeof c.duyur === 'function') try { c.duyur(m); } catch (_) { /* yok */ } }

    /* bayrak: SmcAvOzel kredi bilgisinde klip (aivideo_kredi.klip_acik === true) */
    function acik() { var K = OZ && typeof OZ.K === 'function' ? OZ.K() : null; return !!(KL && K && K.klip === true); }

    /* ---------- plan formu: "Gerçek video" anahtarı (Yaratıcı kipte, bayrak açıkken; varsayılan kapalı) ---------- */
    var an = null;
    function anahtar() {
      var kap = el('div', 'av-klip-anahtar'), l = el('label', 'onay'), i = el('input');
      i.type = 'checkbox'; i.checked = false;
      l.appendChild(i); l.appendChild(el('span', null, T('Gerçek video (Pexels)', 'Real video (Pexels)')));
      kap.appendChild(l);
      kap.appendChild(el('p', 'ipucu', T('Bazı ara sahnelerin arkasına Pexels\'ten gerçek stok video konur; yazılar okunur kalır.', 'Adds real Pexels stock footage behind some middle scenes; text stays readable.')));
      kap.hidden = true;
      an = { kok: kap, i: i };
      return kap;
    }
    function goster(yar) { if (an) an.kok.hidden = !(yar && acik()); }
    /* govde(g, yar) → g; yalnız Yaratıcı + bayrak + anahtar işaretliyse g.klip = true (aksi hâlde gövde aynen) */
    function govde(g, yar) {
      if (g && yar && an && !an.kok.hidden && an.i.checked && acik()) g.klip = true;
      return g;
    }

    /* ---------- plan yanıtı → düzenleyici ---------- */
    var bekleyen = null, P = null, kokS = null, izin = null, esler = [], imza = '', atifEl = null, kirli = null, nesil = 0, okuyor = false, yerler = [];
    /* F14-6: dışa aktarma sürerken KL.kur ertelenir; o arada KL.atiflar()/KL.atif() eski kayıttır. ertelendi doğruyken atıf satırı
       çizilmez, yeni kart düğmeleri gizli yer tutucu olur (ertYer); kur uygulanınca uygulandi() ikisini yeni kayıtla tazeler. */
    var ertelendi = false, ertYer = [];
    function klipKur(L) {
      var n = nesil;
      var ert = typeof KL.disaMi === 'function' && KL.disaMi();
      KL.kur(L, { kirli: kirli, uygulandi: function () { if (n === nesil) uygulandi(); } });
      if (ert) ertelendi = true;
    }
    function uygulandi() {
      ertelendi = false;
      atifCiz();
      var y = ertYer; ertYer = [];
      y.forEach(function (x) { if (x.kap.isConnected === false) return; x.kap.textContent = ''; x.kap.hidden = !dugmeKur(x.kap, x.i); });
    }
    /* yanit(y, pid) → temizlik/kompozitörden ÖNCE çağrılır: her kaydın sunucu filmindeki sahne sorgusu (klip) not edilir; ac() yalnız
       aynı dizinde aynı sorgu duran sahneyi eşler (temizlik sahne düşürür/kaydırırsa yanlış sahneye video binmez) */
    function yanit(y, pid) {
      var S = y && y.film && Array.isArray(y.film.sahneler) ? y.film.sahneler : null;
      var L = S && Array.isArray(y.klip) ? y.klip.slice(0, KLIP_KAYIT).filter(function (r) { return r && Number.isInteger(r.sahne_i) && S[r.sahne_i] && typeof S[r.sahne_i].klip === 'string' && S[r.sahne_i].klip; }) : [];
      bekleyen = L.length ? { pid: pid, liste: L, sorgu: L.map(function (r) { return S[r.sahne_i].klip; }) } : null;
    }
    /* eşleşme: {s: sahne nesnesi, r: sunucu kaydı (r.sahne_i sunucu dizini, isteklerde o gider), q: sorgu, j: son dizin, n: son sahne sayısı} */
    function eslesKur(liste) {
      esler = [];
      var n = P && P.film ? P.film.sahneler.length : 0;
      (Array.isArray(liste) ? liste : []).forEach(function (r) {
        var s = r && Number.isInteger(r.sahne_i) && kokS && izin && izin[r.sahne_i] ? kokS[r.sahne_i] : null;
        if (s && typeof s === 'object') esler.push({ s: s, r: r, q: s.klip, j: r.sahne_i, n: n });
      });
    }
    /* Klibi değiştir yanıtı: aynı sunucu dizinli eşleşmenin kaydı yenilenir (sahne nesnesi ve yeri değişmez) */
    function kayitYenile(liste) {
      (Array.isArray(liste) ? liste : []).forEach(function (r) {
        if (!r || !Number.isInteger(r.sahne_i)) return;
        esler.forEach(function (e) { if (e.r.sahne_i === r.sahne_i) e.r = r; });
      });
    }
    /* düzenleme sahneyi yeni nesneye taşır (sahneTemizle + AK.tasi), yanıt revizesi tüm filmi (AK.filmTasi): sahne sayısı aynıysa
       kaybolan eşleşme son dizinindeki sahneye geçer — o sahne başka eşleşmenin değilse ve sorgusu aynıysa. Silmede (sayı azalır) geçmez */
    function bagla() {
      var S = P && P.film && Array.isArray(P.film.sahneler) ? P.film.sahneler : [], tut = [];
      esler.forEach(function (e) { var j = S.indexOf(e.s); if (j >= 0) { e.j = j; tut.push(e.s); } });
      esler.forEach(function (e) {
        if (S.indexOf(e.s) >= 0 || e.n !== S.length) return;
        var a = S[e.j];
        if (a && typeof a === 'object' && tut.indexOf(a) < 0 && a.klip === e.q) { e.s = a; tut.push(a); }
      });
      esler.forEach(function (e) { e.n = S.length; });
    }
    /* şimdiki film sırasına göre kayıt listesi: sahne nesnesi filmde (≥0. dizin; F16: kapak da klip alabilir) ve klip sorgusu duruyorsa, sahne_i = şimdiki dizin */
    function guncelListe() {
      if (!P || !P.film || !Array.isArray(P.film.sahneler)) return [];
      bagla();
      var S = P.film.sahneler, out = [];
      esler.forEach(function (e) {
        var j = S.indexOf(e.s);
        if (j >= 0 && typeof e.s.klip === 'string' && e.s.klip) out.push(Object.assign({}, e.r, { sahne_i: j }));
      });
      return out.sort(function (a, b) { return a.sahne_i - b.sahne_i; });
    }
    function atifCiz() { if (atifEl && d && !ertelendi) atifSatiri(d, KL ? KL.atiflar() : [], atifEl); }
    /* esitle() → kayıtlar değiştiyse SmcAvKlip.kur ile yeniden kurar (sahne silme/taşıma/kopya sonrası); değişmediyse videolara dokunmaz */
    function esitle() {
      if (!KL || !P) return false;
      var L = guncelListe();
      var im = L.map(function (x) { return x.sahne_i + ':' + x.id + ':' + x.url; }).join('|');
      if (im === imza) return false;
      imza = im;
      klipKur(L);
      atifCiz();
      return true;
    }
    /* ac(P, kirli) → atıf satırı öğesi; bekleyen yanıt bu projeye aitse kayıtlar kurulur, değilse temizlenir */
    function ac(p, k) {
      nesil++;
      P = p; kirli = typeof k === 'function' ? k : null; imza = ''; esler = []; kokS = null; izin = null; okuyor = false; yerler = []; ertelendi = false; ertYer = [];
      atifEl = d ? el('p', 'ipucu av-klip-atif') : null;
      if (atifEl) atifEl.hidden = true;
      if (KL && p && p.film && Array.isArray(p.film.sahneler) && bekleyen && bekleyen.pid === p.id) {
        kokS = p.film.sahneler.slice(); izin = {};
        bekleyen.liste.forEach(function (r, k) { var s = kokS[r.sahne_i]; if (r.sahne_i >= 0 && s && s.klip === bekleyen.sorgu[k]) izin[r.sahne_i] = true; });
        eslesKur(bekleyen.liste);
      }
      var yukle = !bekleyen || bekleyen.pid !== (p && p.id);
      bekleyen = null;
      if (KL) { var L = guncelListe(); imza = L.map(function (x) { return x.sahne_i + ':' + x.id + ':' + x.url; }).join('|'); klipKur(L); }
      atifCiz();
      if (yukle) oku(p);
      return atifEl;
    }
    /* F14-5 inceleme (F3): taslak/geçmişten yeniden açılış, sayfa yenileme ve Geliştir çocuğu plan yanıtı taşımaz → kayıtlı klipler
       klip_oku ile okunur (kota/kredi yok; kapı sunucuda, değilse 404 → sessiz). Yalnız sahnelerinde klip sorgusu duran filmde istek atılır.
       Eşleme ac() ile aynı kural: sunucu dizinindeki sahnenin sorgusu kayıtlı sorguya eşitse (sorgu yoksa — Geliştir çocuğu — sorgunun
       varlığı yeter). Bu arada başka film açıldıysa ya da düzenleme başladıysa (eşleşme kurulduysa) yanıt atılır. */
    function oku(p) {
      if (!KL || !OZ || typeof OZ.istek !== 'function' || !p || typeof p.id !== 'string' || !p.film || !Array.isArray(p.film.sahneler)) return;
      var S = p.film.sahneler.slice();
      if (!S.some(function (s, j) { return j >= 0 && s && typeof s.klip === 'string' && s.klip; })) return;
      var n = nesil;
      okuyor = true;
      /* kartlar istek sürerken çizilir (sahneListe ac'tan sonra): dugme() boş yer tutucu döndürür, yanıt gelince doldurulur */
      function bitir() {
        if (n !== nesil) return;
        okuyor = false;
        var y = yerler; yerler = [];
        if (ertelendi) { ertYer = ertYer.concat(y); return; }
        y.forEach(function (x) { if (dugmeKur(x.kap, x.i)) x.kap.hidden = false; });
      }
      OZ.istek({ mod: 'klip_oku', klip: true, proje_id: p.id }, SURE).then(function (z) {
        if (n !== nesil || P !== p || esler.length || !z || z.ok !== true || !Array.isArray(z.klip)) { bitir(); return; }
        var q = z.sorgu && typeof z.sorgu === 'object' ? z.sorgu : {};
        var L = z.klip.slice(0, KLIP_KAYIT).filter(function (r) { return r && Number.isInteger(r.sahne_i) && r.sahne_i >= 0; });
        kokS = S; izin = {};
        L.forEach(function (r) {
          var s = kokS[r.sahne_i], k = q[r.sahne_i];
          if (s && typeof s.klip === 'string' && s.klip && (typeof k !== 'string' || k === s.klip)) izin[r.sahne_i] = true;
        });
        eslesKur(L); imza = '';
        esitle();
        bitir();
      }, function () { bitir(); /* sessiz: klipsiz açılış */ });
    }
    function kapat() {
      nesil++;
      P = null; kokS = null; izin = null; esler = []; imza = ''; atifEl = null; kirli = null; okuyor = false; yerler = []; ertelendi = false; ertYer = [];
      if (KL) KL.kur([], { kirli: null });
    }
    function birak() { if (KL) KL.birak(); }
    function metin() { return KL ? atifMetni(KL.atiflar()) : ''; }

    /* ---------- sahne kartı: "Klibi değiştir" (aynı sorgunun sonraki sonucu; kota sunucuda) ---------- */
    function sunucuDizin(i) {
      if (!P || !P.film) return null;
      bagla();
      var s = P.film.sahneler[i];
      for (var k = 0; k < esler.length; k++) if (esler[k].s === s) return esler[k].r.sahne_i;
      return null;
    }
    function hataMetni(e) {
      var kod = e && e.kod;
      if (kod === 'daily_limit') return T('Bugünkü gerçek video hakkın bitti; yarın yenilenir.', 'Today\'s real video allowance is used up; it renews tomorrow.');
      if (kod === 'busy' || kod === 'zaman' || kod === 'ag') return T('Video kaynağına şu an ulaşılamadı; biraz sonra yeniden dene.', 'The video source is unavailable right now; try again shortly.');
      if (kod === 'kredi_yetersiz') return T('Krediniz yetmiyor; her sahnede ilk 2 klip değişimi ücretsiz, sonrası kredi ister.', 'Not enough credits; the first 2 clip changes per scene are free, then they use credits.');
      if (kod === 'isleniyor') return T('Bu sahne için başka bir değişim sürüyor; biraz sonra yeniden dene.', 'Another change is running for this scene; try again shortly.');
      if (kod === 'not_found') return T('Bu filmin klip kaydı bulunamadı; videoyu yeniden oluşturman gerekebilir.', 'No clip record was found for this video; you may need to create it again.');
      if (typeof c.hataYazi === 'function') try { return c.hataYazi(e); } catch (_) { /* yok */ }
      return T('Klip değiştirilemedi.', 'The clip could not be changed.');
    }
    /* F14-5 inceleme (F4): kişili klipte sahne yazısında rakam/iddia varsa uyarı (sunucu IDDIA_RE ile aynı sözcükler; sunucu sahne kodunda
       ayrıca denetler — klip:rakam). Yazı: satırlar, kart, düğüm; veri (grafik) sahnesi her zaman rakamdır. */
    var IDDIA = /[0-9%]|garanti|kesin|en iyi|en ucuz|en hızlı|1 numara|lider|kanıtlanmış|guarantee|proven|best|cheapest|fastest|number one|leader|#1/i;
    function iddiaMi(s) {
      if (!s || typeof s !== 'object') return false;
      if (s.grafik) return true;
      var y = [].concat(Array.isArray(s.satirlar) ? s.satirlar : [],
        (Array.isArray(s.kartlar) ? s.kartlar : []).map(function (k) { return k ? [k.b, k.a].join(' ') : ''; }),
        (Array.isArray(s.dugumler) ? s.dugumler : []).map(function (k) { return k ? k.e : ''; }));
      return IDDIA.test(y.filter(function (x) { return typeof x === 'string'; }).join(' '));
    }
    function kisiUyari(i) {
      var s = P && P.film ? P.film.sahneler[i] : null, kisi = false;
      bagla();
      esler.forEach(function (e) { if (s && e.s === s && e.r && e.r.kisi === true) kisi = true; });
      return kisi && iddiaMi(s) ? T('Bu klipte insan var; üstüne rakam ya da iddia yazma.', 'This clip shows people; avoid numbers or claims over it.') : '';
    }
    /* dugme(i) → kart öğesi ya da null; klip_oku sürerken gizli yer tutucu (yanıtta dugmeKur ile dolar, klip yoksa gizli kalır) */
    function dugme(i) {
      if (!KL || !OZ || typeof OZ.istek !== 'function') return null;
      var kap = el('div', 'av-klip-deg');
      if (ertelendi) { kap.hidden = true; ertYer.push({ i: i, kap: kap }); return kap; }
      if (dugmeKur(kap, i)) return kap;
      if (!okuyor) return null;
      kap.hidden = true; yerler.push({ i: i, kap: kap });
      return kap;
    }
    function dugmeKur(kap, i) {
      if (!KL || !OZ || typeof OZ.istek !== 'function' || sunucuDizin(i) == null || !KL.atif(i)) return false;
      var b = el('button', 'btn btn-cizgi btn-kucuk', T('Klibi değiştir', 'Change clip')), not = el('p', 'ipucu');
      var uy = el('p', 'ipucu av-klip-uyari');
      b.type = 'button';
      not.setAttribute('role', 'status');
      function uyar() { uy.textContent = kisiUyari(i); uy.hidden = !uy.textContent; }
      uyar();
      kap.appendChild(b); kap.appendChild(not); kap.appendChild(uy);
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-busy') === 'true' || !P) return;
        var pp = P, n = nesil, si = sunucuDizin(i);
        if (si == null) return;
        b.setAttribute('aria-busy', 'true'); b.disabled = true; not.textContent = T('Yeni klip aranıyor…', 'Finding a new clip…');
        function son(m) { b.removeAttribute('aria-busy'); b.disabled = false; not.textContent = m; if (m) duyur(m); }
        OZ.istek({ mod: 'klip_degistir', klip: true, proje_id: pp.id, sahne_i: si }, SURE).then(function (z) {
          if (n !== nesil || P !== pp) return;
          if (z && z.ok === true && Array.isArray(z.klip)) {
            kayitYenile(z.klip); imza = ''; esitle();
            if (z.kredi && typeof OZ.yanit === 'function') try { OZ.yanit(z); } catch (_) { /* yok */ }
            if (kirli) try { kirli(i); } catch (_) { /* yok */ }
            uyar();
            var uk = Number.isInteger(z.ucretsiz_kalan) ? z.ucretsiz_kalan : null;
            son(T('Klip değiştirildi.', 'Clip changed.') + (z.charged === true ? T(' Kredi kullanıldı.', ' Credits used.')
              : uk === 0 ? T(' Bu sahnede sonraki değişimler kredi ister.', ' Further changes in this scene use credits.') : ''));
          } else if (z && z.durum === 'sinir') son(T('Bu sahne için klip değiştirme sınırına ulaşıldı.', 'This scene has reached its clip change limit.'));
          else son(T('Bu sahne için başka uygun klip bulunamadı.', 'No other suitable clip was found for this scene.'));
        }, function (e) {
          if (n !== nesil || P !== pp) return;
          son(hataMetni(e));
        });
      });
      return true;
    }

    return { acik: acik, anahtar: anahtar, goster: goster, govde: govde, yanit: yanit, ac: ac, esitle: esitle, kapat: kapat, birak: birak, metin: metin, dugme: dugme };
  }

  return Object.freeze({ httpsMi: httpsMi, atifTekil: atifTekil, atifMetni: atifMetni, atifSatiri: atifSatiri, kur: kurArayuz });
});
