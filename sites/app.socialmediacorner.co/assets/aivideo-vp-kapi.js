/* F19-9 Viral Pro kapısı (her ziyaretçide yüklenen küçük yükleyici; Pro varlıklarını İÇERMEZ).
   /gen/quota yanıtında aivideo_pro nesnesi varsa (sunucu kapısı proGorunur: bugün yalnız yönetim hesabı) Pro betiklerini
   ve stilini sırayla ekler. Alan yoksa hiçbir şey yüklemez, sayfaya dokunmaz: standart/Yaratıcı/Viral akışları aynen kalır.
   Yanıt kaynağı: studyo-kabuk.js'in çağırdığı smcHak.av(r) sarılır (ek istek yok). Sarma kurulmadan önce yanıt gelmişse
   (smcHak.aivideo.acik === true) ve oturum varsa tek bir /gen/quota isteği atılır. Dosya adları birleştirerek kurulur. */
(function (w, d) {
  'use strict';
  var V = 'p2', VK = 'p1', yuklendi = false, soruldu = false, gordu = false;   // VK: kp1 Pro çekirdeği (yönetim sayfasıyla ortak, değişmedi); gordu: quota yanıtı sarmadan geçti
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
    if (yuklendi || !gecerli(p) || !d.getElementById('aivideo-kok')) return;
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
  function yanit(r) { if (!r || typeof r !== 'object') return; gordu = true; if (r.aivideo_pro) yukle(r.aivideo_pro); }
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
  if (H && H.son) yanit(H.son);
  if (!gordu && H && H.aivideo && H.aivideo.acik === true) sor();
  d.addEventListener('smc:aivideo', function (e) {
    if (yuklendi || gordu) return;
    var x = e && e.detail;
    /* sarma av(r) içinde olaydan sonra yanit(r)'yi çağırır; olay yalnız sarma dışı yoldan geldiyse kendi sorumuzu açar */
    if (x && x.acik === true) setTimeout(sor, 0);
  });
})(window, document);
