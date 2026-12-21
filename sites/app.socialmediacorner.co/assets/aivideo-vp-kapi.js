/* F19-9 Viral Pro kapısı (her ziyaretçide yüklenen küçük yükleyici; Pro varlıklarını İÇERMEZ).
   /gen/quota yanıtında aivideo_pro nesnesi varsa (sunucu kapısı proGorunur: bugün yalnız yönetim hesabı) Pro betiklerini
   ve stilini sırayla ekler. Alan yoksa hiçbir şey yüklemez, sayfaya dokunmaz: standart/Yaratıcı/Viral akışları aynen kalır.
   Yanıt kaynağı: studyo-kabuk.js'in çağırdığı smcHak.av(r) sarılır (ek istek yok). Sarma kurulmadan önce yanıt gelmişse
   (smcHak.aivideo.acik === true) ve oturum varsa tek bir /gen/quota isteği atılır. Dosya adları birleştirerek kurulur.
   E2 (p5) Viral Pro sekmesi: Pro arayüzü artık #aivideo-kok'un önüne kart koymaz, #avp-panel'e kurulur (yükleme #avp-panel ister).
   E1r (p6): şerit Editör'den ayrıldı, AI Video sayfasının kendi alt sekmesidir (nav.av-serit: AI Video | Viral Pro, data-av-sekme).
   Şeridin tamamı data-viralpro taşır (hak-cip vpLink): Pro yoksa şerit hiç görünmez. Bu dosya Pro yanıtına göre şeridi açar/gizler.
   Viral Pro sekmesi (data-av-sekme="viral-pro") ve ?sekme=viral-pro (EN ?tab=viral-pro):
   hak varsa sayfa içinde geçilir (#aivideo-kok gizlenir, #avp-panel görünür, aria-current taşınır, URL history.replaceState ile,
   yeniden yükleme yok); hak yoksa ya da yanıt Pro alanı taşımıyorsa parametre silinir ve AI Video sekmesine düşülür.
   Hak ipucu (sessionStorage smc-viralpro + smc-aivideo = '1') varsa yanıt beklenmeden geçilir; yanıt hayır derse geri düşülür. */
(function (w, d) {
  'use strict';
  var V = 'p5', VK = 'p2', yuklendi = false, soruldu = false, gordu = false, hak = null;   // VK: Pro çekirdeği (yönetim sayfasıyla aynı ?v; F19-11 p2); gordu: quota yanıtı sarmadan geçti
  var ON = '/assets/aivideo-' + 'pro';
  function meta(n) { var m = d.querySelector('meta[name="' + n + '"]'); return m ? m.getAttribute('content') || '' : ''; }
  function jeton() {
    var ds = [];
    try { ds.push(w.sessionStorage); } catch (e) { /* yok */ }
    try { ds.push(w.localStorage); } catch (e) { /* yok */ }
    for (var i = 0; i < ds.length; i++) {
      var v = null;
      try { v = ds[i] && ds[i].getItem('smc-oturum'); } catch (e) { v = null; }
      if (!v) continue;
      var t = v;
      if (v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (e) { t = null; } }
      if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) return t;
    }
    return null;
  }
  function gecerli(p) { return !!p && typeof p === 'object' && Array.isArray(p.bicim) && p.bicim.length > 0; }
  function yukle(p) {
    if (yuklendi || !gecerli(p) || !d.getElementById('avp-panel')) return;
    yuklendi = true;
    try { w.SmcAvProBilgi = Object.freeze(JSON.parse(JSON.stringify(p))); } catch (e) { return; }
    var l = d.createElement('link');
    l.rel = 'stylesheet'; l.href = ON + '.css?v=' + V;
    d.head.appendChild(l);
    [ON + '.js?v=' + VK, ON + '-surucu.js?v=' + V, ON + '-arayuz.js?v=' + V].forEach(function (s) {
      var e = d.createElement('script');
      e.src = s; e.async = false;
      d.body.appendChild(e);
    });
  }
  /* ---- E2 sekme geçişi (ai-video sayfası; vm testinde DOM/konum yoksa sessizce atlanır) ---- */
  var SEKME = 'viral-pro', EN = false;
  try { EN = (d.documentElement.getAttribute('lang') || '').slice(0, 2) === 'en'; } catch (e) { EN = false; }
  function konum() { try { return w.location || null; } catch (e) { return null; } }
  function istendi() { var l = konum(); return !!l && /[?&](sekme|tab)=viral-pro(&|$)/.test(l.search || ''); }
  function sekmeler() { return typeof d.querySelectorAll === 'function' ? [].slice.call(d.querySelectorAll('nav.av-serit a[data-av-sekme]')) : []; }
  function serit(acik) { var n = typeof d.querySelector === 'function' ? d.querySelector('nav.av-serit') : null; if (n) n.hidden = !acik; }
  function adres(vp) {
    var l = konum();
    if (!l || !w.history || typeof w.history.replaceState !== 'function') return;
    var q = String(l.search || '').replace(/^\?/, '').split('&').filter(function (x) { return x && !/^(sekme|tab)(=|$)/.test(x); });
    if (vp) q.push((EN ? 'tab=' : 'sekme=') + SEKME);
    try { w.history.replaceState(w.history.state, '', l.pathname + (q.length ? '?' + q.join('&') : '') + (l.hash || '')); } catch (e) { /* sessiz */ }
  }
  function sec(ad, url) {
    var kok = d.getElementById('aivideo-kok'), panel = d.getElementById('avp-panel'), vp = ad === SEKME;
    if (!kok || !panel) return;
    kok.hidden = vp;
    panel.hidden = !vp;
    var ana = d.getElementById('icerik');
    if (ana && typeof ana.setAttribute === 'function') { if (vp) ana.setAttribute('data-av-sekme', SEKME); else ana.removeAttribute('data-av-sekme'); }
    sekmeler().forEach(function (a) {
      if (a.getAttribute('data-av-sekme') === ad) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    if (vp) serit(true);
    if (vp && !panel.firstChild && typeof d.createElement === 'function') {   // Pro betikleri gelene dek kısa bekleme satırı (kur() temizler)
      var b = d.createElement('p');
      b.className = 'avp-bekle';
      b.setAttribute('role', 'status');
      b.textContent = EN ? 'Loading Viral Pro…' : 'Viral Pro yükleniyor…';
      panel.appendChild(b);
    }
    if (url) adres(vp);
    if (w.SmcAvSekme && typeof w.SmcAvSekme.yenile === 'function') w.SmcAvSekme.yenile();
  }
  function vpEtkin() { var a = d.getElementById('avp-panel'); return !!a && a.hidden === false; }
  function dus() {   // hak yok: şerit gizli (tek sekmelik şerit yok), parametre silinir, AI Video sekmesine düşülür
    hak = false;
    if (istendi() || vpEtkin()) sec('ai-video', true);
    serit(false);
  }
  function yanit(r) {
    if (!r || typeof r !== 'object') return;
    gordu = true;
    if (r.aivideo_pro && gecerli(r.aivideo_pro)) {
      hak = true;
      yukle(r.aivideo_pro);
      serit(true);
      if (istendi() && !vpEtkin()) sec(SEKME, false);
    } else dus();
  }
  if (typeof d.addEventListener === 'function') {
    d.addEventListener('click', function (e) {
      var a = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('nav.av-serit a[data-av-sekme]') : null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var ad = a.getAttribute('data-av-sekme');
      if (ad !== SEKME && ad !== 'ai-video') return;
      if (!d.getElementById('aivideo-kok') || !d.getElementById('avp-panel') || (ad === SEKME && hak === false)) return;
      e.preventDefault();
      if (a.getAttribute('aria-current') !== 'page') sec(ad, true);
    });
  }
  function sor() {
    if (soruldu || yuklendi || gordu) return;
    var api = meta('api-base').replace(/\/+$/, ''), t = jeton();
    if (!api || !t || typeof fetch !== 'function') return;   // oturum yoksa Pro olamaz: istek yok
    var a = '';
    try { a = w.localStorage.getItem('smc-anon') || ''; } catch (e) { a = ''; }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a)) return;   // anon henüz yok: sonraki olayda yeniden sorulur
    soruldu = true;   // yalnız istek gerçekten gönderilirken
    fetch(api + '/gen/quota', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + t },
      body: JSON.stringify({ anon: a }), credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(yanit, function () { /* sessiz: Pro görünmez */ });
  }
  var H = w.smcHak;
  if (H && typeof H.av === 'function' && !H.av.__vp) {
    var eski = H.av;
    var sarili = function (r) { var s = eski.apply(this, arguments); try { yanit(r); } catch (e) { /* Pro hatası sayfayı bozmaz */ } return s; };
    sarili.__vp = true;
    H.av = sarili;
  }
  /* ilk durum: ipucu varsa yanıt beklenmeden Viral Pro sekmesi; ipucu yoksa yanıt (yanit) karar verir */
  try { if (istendi() && w.sessionStorage.getItem('smc-viralpro') === '1' && w.sessionStorage.getItem('smc-aivideo') === '1') sec(SEKME, false); } catch (e) { /* sessiz */ }
  if (H && H.son) yanit(H.son);
  if (!gordu && H && H.aivideo && H.aivideo.acik === true) sor();
  d.addEventListener('smc:aivideo', function (e) {
    if (yuklendi || gordu) return;
    var x = e && e.detail;
    /* sarma av(r) içinde olaydan sonra yanit(r)'yi çağırır; olay yalnız sarma dışı yoldan geldiyse kendi sorumuzu açar */
    if (x && x.acik === true) setTimeout(sor, 0);
  });
})(window, document);
