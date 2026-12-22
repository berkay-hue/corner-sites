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
   Hak ipucu (sessionStorage smc-viralpro + smc-aivideo = '1') varsa yanıt beklenmeden geçilir; yanıt hayır derse geri düşülür.
   E1r inceleme: kullanıcı tıklaması geçmişe yazılır (pushState; Geri tuşu önceki sekmeye döner, popstate), sekme başlığı belge
   başlığına yansır, odak tıklanan sekmede kalır. Yükleme satırı (data-vp-yukle) yerinde kalırsa
   (quota isteği düştü, Pro betiği yüklenemedi ya da 15 sn geçti) hata bloğu gelir: Tekrar dene + AI Video'ya dön.
   E1r inceleme 2: şerit kit APG sekmesidir (.ck-sekmeler__liste role=tablist, a role=tab aria-controls, aria-selected + gezici
   tabindex; ← → Home End kit bilesenler.js). Kit seçimi ck-sekme olayıyla bildirir, bu dosya geçişi yapar (tıklama yedek yol).
   #aivideo-kok yalnız şerit görünürken role=tabpanel olur (Pro olmayan hesapta sekmesiz panel ve fazladan Tab durağı yok).
   Geri/İleri ve hak yokken AI Video'ya düşüş #durum'dan duyurulur. Sekme gizliyken süre dolar ya da betik düşerse
   (gecikti) Viral Pro yeniden açıldığında hata bloğu hemen gelir; her açılışta bekleme süresi yeniden kurulur.
   E1r-ek (p7): Pro arayüzünün ?v'si ayrı (VA p6: panel adı denetleyen sekmeden); stil + sürücü V p5'te kalır.
   Puan turu (p8): stil + sürücü V p6, arayüz VA p7 (tek birincil + lint temizliği); çekirdek VK p2 değişmedi.
   YOL §17 (p9): stil + sürücü V p7, arayüz VA p8 (aşama listesi, iptal onayı, hata/sınır durumu); yalnız ?v satırı değişti.
   YOL §18 D01–D03 (p12, inceleme düzeltmeleri dahil): stil + sürücü V p10, arayüz VA p11 (sabit sonuç kartı, tek adımlı İndir, kademeli geri bildirim, revize onayı); yalnız ?v satırı değişti.
   YOL §16 (p14, inceleme düzeltmeleri dahil): stil kendi ?v'siyle VC p12 (önceden sürücüyle ortak V), arayüz VA p13 (form: maliyet satırı,
   nötr biçim çipleri, istem sayacı, iptal sonrası odak); sürücü V p10 değişmedi. */
(function (w, d) {
  'use strict';
  var V = 'p10', VC = 'p12', VA = 'p13', VK = 'p2', yuklendi = false, soruldu = false, gordu = false, hak = null;   // VK: Pro çekirdeği (yönetim sayfasıyla aynı ?v; F19-11 p2); gordu: quota yanıtı sarmadan geçti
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
    l.rel = 'stylesheet'; l.href = ON + '.css?v=' + VC;   // VC: stil kendi ?v'siyle (YOL §16 p11), sürücü V ile
    d.head.appendChild(l);
    [ON + '.js?v=' + VK, ON + '-surucu.js?v=' + V, ON + '-arayuz.js?v=' + VA].forEach(function (s) {
      var e = d.createElement('script');   // lint-izin: yalnız yerel /assets src, CSP script-src 'self' içinde
      e.src = s; e.async = false; e.onerror = hata;
      d.body.appendChild(e);
    });
  }
  /* ---- E2 sekme geçişi (ai-video sayfası; vm testinde DOM/konum yoksa sessizce atlanır) ---- */
  var SEKME = 'viral-pro', EN = false;
  try { EN = (d.documentElement.getAttribute('lang') || '').slice(0, 2) === 'en'; } catch (e) { EN = false; }
  function konum() { try { return w.location || null; } catch (e) { return null; } }
  function istendi() { var l = konum(); return !!l && /[?&](sekme|tab)=viral-pro(&|$)/.test(l.search || ''); }
  function sekmeler() { return typeof d.querySelectorAll === 'function' ? [].slice.call(d.querySelectorAll('.av-serit [role="tab"][data-av-sekme]')) : []; }
  function seritEl() { return typeof d.querySelector === 'function' ? d.querySelector('.av-serit') : null; }
  function kokRol() {   // AI Video içeriği yalnız şerit görünürken sekme paneli (kit ilk bağlamada tabindex=0 koyar; şerit gizliyse geri alınır)
    var kok = d.getElementById('aivideo-kok'), n = seritEl();
    if (!kok || !n || typeof kok.setAttribute !== 'function') return;
    if (n.hidden === false) { kok.setAttribute('role', 'tabpanel'); kok.setAttribute('aria-labelledby', 'avs-ai-video'); kok.setAttribute('tabindex', '0'); }
    else { kok.removeAttribute('role'); kok.removeAttribute('aria-labelledby'); kok.removeAttribute('tabindex'); }
  }
  function serit(acik) { var n = seritEl(); if (n) n.hidden = !acik; kokRol(); }
  function duyur(t) { var du = d.getElementById('durum'); if (du) du.textContent = t; }
  function adres(vp, it) {   // it: kullanıcı tıklaması geçmişe yeni kayıt yazar (Geri önceki sekmeye döner); diğerleri yerinde düzeltir
    var l = konum();
    if (!l || !w.history || typeof w.history.replaceState !== 'function') return;
    var q = String(l.search || '').replace(/^\?/, '').split('&').filter(function (x) { return x && !/^(sekme|tab)(=|$)/.test(x); });
    if (vp) q.push((EN ? 'tab=' : 'sekme=') + SEKME);
    var u = l.pathname + (q.length ? '?' + q.join('&') : '') + (l.hash || '');
    try {
      if (it && typeof w.history.pushState === 'function') w.history.pushState({ avSekme: vp ? SEKME : 'ai-video' }, '', u);
      else w.history.replaceState(w.history.state, '', u);
    } catch (e) { /* sessiz */ }
  }
  var BASLIK = typeof d.title === 'string' ? d.title : '';
  function yukleniyor(p) { var f = p && p.firstChild; return !!f && !f.nextSibling && typeof f.getAttribute === 'function' && f.getAttribute('data-vp-yukle') !== null; }
  var zaman = 0, gecikti = false, simdi = 'ai-video';   // zaman: bekleme süresi; gecikti: sekme gizliyken süre doldu/betik düştü
  function hata() {   // Pro betikleri gelmedi: bekleme satırı yerine açıklama + iki yol (yalnız Viral Pro sekmesi açık ve hâlâ yükleniyorsa)
    var panel = d.getElementById('avp-panel');
    if (!panel || !yukleniyor(panel) || typeof d.createElement !== 'function') return;
    if (panel.hidden !== false) { gecikti = true; return; }   // sekme gizli: Viral Pro yeniden açılınca gösterilir
    gecikti = false;
    panel.textContent = '';
    var k = d.createElement('div'), p = d.createElement('p'), ey = d.createElement('div');
    k.className = 'avp-hata'; k.setAttribute('role', 'alert');
    p.textContent = EN ? 'Viral Pro couldn\'t load. Check your connection and try again.' : 'Viral Pro açılamadı. Bağlantını kontrol edip tekrar dene.';
    ey.className = 'av-eylem';
    [[EN ? 'Try again' : 'Tekrar dene', 'btn btn-ana', function () { try { w.location.reload(); } catch (e) { /* sessiz */ } }],
      [EN ? 'Back to AI Video' : 'AI Video\'ya dön', 'btn btn-cizgi', function () { sec('ai-video', 'it'); sekmeler().forEach(function (a) { if (a.getAttribute('data-av-sekme') === 'ai-video' && typeof a.focus === 'function') a.focus(); }); }]].forEach(function (x) {
      var b = d.createElement('button');
      b.type = 'button'; b.className = x[1]; b.textContent = x[0];
      if (typeof b.addEventListener === 'function') b.addEventListener('click', x[2]);
      ey.appendChild(b);
    });
    k.appendChild(p); k.appendChild(ey); panel.appendChild(k);
  }
  function bekle() {
    if (zaman) return;
    zaman = setTimeout(function () { zaman = 0; hata(); }, 15000);
    if (zaman && typeof zaman.unref === 'function') zaman.unref();
  }
  function sec(ad, url, duyuru) {
    var kok = d.getElementById('aivideo-kok'), panel = d.getElementById('avp-panel'), vp = ad === SEKME;
    if (!kok || !panel) return;
    simdi = vp ? SEKME : 'ai-video';
    if (BASLIK) d.title = vp ? 'Viral Pro · ' + BASLIK : BASLIK;
    kok.hidden = vp;
    panel.hidden = !vp;
    var ana = d.getElementById('icerik');
    if (ana && typeof ana.setAttribute === 'function') { if (vp) ana.setAttribute('data-av-sekme', SEKME); else ana.removeAttribute('data-av-sekme'); }
    sekmeler().forEach(function (a) {
      var bu = a.getAttribute('data-av-sekme') === simdi;
      a.setAttribute('aria-selected', bu ? 'true' : 'false');
      a.tabIndex = bu ? 0 : -1;
    });
    if (vp) serit(true);
    if (vp && !panel.firstChild && typeof d.createElement === 'function') {   // Pro betikleri gelene dek kısa bekleme satırı (kur() temizler)
      var b = d.createElement('p');
      b.className = 'avp-bekle';
      b.setAttribute('role', 'status');
      b.setAttribute('data-vp-yukle', '');
      b.textContent = EN ? 'Loading Viral Pro…' : 'Viral Pro yükleniyor…';
      panel.appendChild(b);
    }
    if (vp && yukleniyor(panel)) { if (gecikti) hata(); else bekle(); }   // her açılışta: süre yeniden kurulur ya da hata hemen gelir
    if (url) adres(vp, url === 'it');
    if (duyuru) duyur(duyuru);
    if (w.SmcAvSekme && typeof w.SmcAvSekme.yenile === 'function') w.SmcAvSekme.yenile();
  }
  function vpEtkin() { var a = d.getElementById('avp-panel'); return !!a && a.hidden === false; }
  function dus() {   // hak yok: şerit gizli (tek sekmelik şerit yok), parametre silinir, AI Video sekmesine düşülür
    hak = false;
    if (istendi() || vpEtkin()) sec('ai-video', true, EN ? 'Viral Pro isn\'t available on this account; AI Video is open.' : 'Viral Pro bu hesapta açık değil; AI Video açıldı.');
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
      var a = e && e.target && typeof e.target.closest === 'function' ? e.target.closest('.av-serit [role="tab"][data-av-sekme]') : null;
      if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var ad = a.getAttribute('data-av-sekme');
      if (ad !== SEKME && ad !== 'ai-video') return;
      if (!d.getElementById('aivideo-kok') || !d.getElementById('avp-panel') || (ad === SEKME && hak === false)) return;
      e.preventDefault();
      if (ad !== simdi) sec(ad, 'it');   // kit bağlıysa ck-sekme olayı geçişi zaten yaptı (simdi güncel)
    });
    d.addEventListener('ck-sekme', function (e) {   // kit seçimi (tıklama, ← → Home End): geçiş + adres + başlık
      var t = e && e.detail && e.detail.sekme;
      if (!t || typeof t.closest !== 'function' || !t.closest('.av-serit')) return;
      var ad = t.getAttribute('data-av-sekme');
      if (ad !== SEKME && ad !== 'ai-video') return;
      if (ad === SEKME && hak === false) { sec('ai-video', false); return; }
      if (ad !== simdi) sec(ad, 'it');
    });
    d.addEventListener('DOMContentLoaded', kokRol);   // kit bağlamasından sonra (kit dinleyicisi önce kuruldu)
  }
  if (typeof w.addEventListener === 'function') {   // Geri/İleri: adres hangi sekmeyi söylüyorsa o (hak yoksa AI Video); yeni kayıt yazılmaz
    w.addEventListener('popstate', function () {
      var vp = istendi() && hak !== false;
      if (vp !== (simdi === SEKME)) sec(vp ? SEKME : 'ai-video', false, (vp ? 'Viral Pro' : 'AI Video') + (EN ? ' tab open' : ' sekmesi açık'));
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
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (r) { if (r && typeof r === 'object') yanit(r); else hata(); }, hata);   // yanıt yok: Pro görünmez; sekme açıksa hata bloğu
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
