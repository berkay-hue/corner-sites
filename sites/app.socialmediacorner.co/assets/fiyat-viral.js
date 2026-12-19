/* F18-8 Planlar sayfası: Viral paket fiyat notu ([data-viral-paket], HTML'de hidden).
   Not yalnız girişli kullanıcının /gen/quota yanıtında aivideo_kredi.viral varsa açılır (sunucu AIVIDEO_F18 'viral' bayrağı;
   varsayılan yalnız yönetim). Oturum yoksa, istek başarısızsa ya da alan yoksa not gizli kalır. Ağ: yalnız POST /gen/quota. */
(function () {
  var d = document, w = window;
  var not = d.querySelectorAll('[data-viral-paket]');
  if (!not.length || typeof fetch !== 'function') return;
  function jeton() {
    var r = null;
    [function () { return w.sessionStorage; }, function () { return w.localStorage; }].some(function (f) {
      try {
        var v = f().getItem('smc-oturum'), t = v;
        if (v && v.charAt(0) === '{') { try { t = JSON.parse(v).token; } catch (e) { t = null; } }
        if (typeof t === 'string' && /^[A-Za-z0-9_-]{43}$/.test(t)) { r = t; return true; }
      } catch (e) {}
      return false;
    });
    return r;
  }
  var tok = jeton(), anon = '';
  try { anon = w.localStorage.getItem('smc-anon') || ''; } catch (e) { anon = ''; }
  if (!/^[0-9a-f-]{36}$/.test(anon)) {
    try { anon = w.crypto && typeof w.crypto.randomUUID === 'function' ? w.crypto.randomUUID() : ''; } catch (e) { anon = ''; }
    if (anon) { try { w.localStorage.setItem('smc-anon', anon); } catch (e) {} }
  }
  var mb = d.querySelector('meta[name="api-base"]');
  var API = ((mb && mb.content) || '').trim().replace(/\/+$/, '');
  if (!tok || !anon || !API) return;
  var ac = typeof AbortController === 'function' ? new AbortController() : null;
  var sure = setTimeout(function () { if (ac) ac.abort(); }, 8000);
  var opt = { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
    body: JSON.stringify({ anon: anon }), credentials: 'omit', cache: 'no-store' };
  if (ac) opt.signal = ac.signal;
  fetch(API + '/gen/quota', opt)
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (q) {
      clearTimeout(sure);
      var v = q && q.aivideo_kredi && q.aivideo_kredi.viral;
      if (!v || typeof v !== 'object') return;
      [].forEach.call(not, function (p) { p.hidden = false; });
    })
    .catch(function () { clearTimeout(sure); });
})();
