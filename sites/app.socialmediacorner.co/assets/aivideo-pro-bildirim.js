/* vpux38 (vpux3/YOL.md §1(b) vpux38): Viral Pro kabuk bildirimi — kişi Genel bakış, Editör ya da başka bir hesap sayfasındayken arkada
   hazırlanan Pro videosu izlenebilir hâle gelince haber verir. Viral Pro sayfasında yüklenmez (orada aivideo-vp-kapi.js bildirir).
   Yükleyen: smc-hesap.js avpBildirim — yalnız bu tarayıcıda süren Pro işi kaydı (localStorage smc-avpro-is) varsa ve kayıt son "sakin"
   imzadan farklıysa. Dosya kendi başına hiçbir şey yapmaz: window.SmcAvProBildirim.kur(o) ile başlar.
     o: { istek(yol, yontem, govde) → Promise<{_s, ...}> (smc-hesap.js istek: belirteç, 12 sn kesme), dil, href (Viral Pro sekmesi),
          imza (kaydın en yeni zamanı), ilk? (Genel bakış kartının özet yanıtı: ikinci istek yok, kartta görünen iş toast'la yinelenmez),
          degisti?(ozet) (kart yerinde güncellensin) }
   Yoklama: POST /gen/aivideo/pro/liste { ozet: 1 } → { suruyor, hazir, hazir_son } (tek ifade, yalnız sayılar). /pro/is kullanılmaz: o uç
   sahibin açması sayılır (gorulmedi'yi siler, temas yazar) ve sahne kodlarını taşır. Sekme görünürken 20 sn, gizliyken 60 sn arayla;
   sekmeye dönünce süre dolmuşsa hemen. Süren iş kalmayınca (suruyor 0) durur ve kaydı "sakin" işaretler (smc-avpro-bil.i = imza): aynı
   kayıtla sonraki sayfalarda dosya yüklenmez, istek atılmaz. Pro kapalı (404, gbux8 sözleşmesi) ya da oturum yok (401/403): sessizce durur.
   Geçici hata (ağ, 5xx, migration_pending): sessiz, bir sonraki yoklamada yeniden; art arda üçüncü geçici hatada durur (inceleme B6: kalıcı
   arızada sayfa açık kaldıkça sonsuz yoklama olmasın; sakin işaretlenmez, sonraki sayfa yeniden dener). vpux38 öncesi worker (özet alanı olmayan
   200): durur.
   Bildirim: hazir_son, son duyurulan andan (smc-avpro-bil.s) yeniyse bir kez — sekme arka plandaysa başlığın başına "Hazır · " (EN "Ready · "),
   sekmeye dönünce eski başlık; her durumda kit eylemli toast "Viral Pro videon izlenmeye hazır. · Aç" (aivideo-vp-kapi.js ile aynı cümle;
   "kalite kontrolünden geçti" denmez, turlar sürüyor olabilir). Aç Viral Pro sekmesine gider. Web Notification API kullanılmaz. */
(function (w, d) {
  'use strict';
  var ISARET = 'smc-avpro-bil', YOL = '/gen/aivideo/pro/liste', GORUNUR = 20000, GIZLI = 60000, HATA_SINIR = 3, kurulu = false;
  function depo() { try { return w.localStorage; } catch (e) { return null; } }
  function isaretOku() {
    var s = depo(), v = null;
    try { v = JSON.parse((s && s.getItem(ISARET)) || 'null'); } catch (e) { v = null; }
    return v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  }
  function isaretYaz(ek) {
    var v = isaretOku(), s = depo();
    for (var k in ek) if (Object.prototype.hasOwnProperty.call(ek, k)) v[k] = ek[k];
    try { if (s) s.setItem(ISARET, JSON.stringify({ i: typeof v.i === 'string' ? v.i : '', s: Number(v.s) || 0 })); } catch (e) { /* özel kip */ }
  }
  function ozet(j) { return j && j._s === 200 && typeof j.suruyor === 'number' && typeof j.hazir === 'number' ? j : null; }
  function gizli() { return d.visibilityState === 'hidden'; }

  function kur(o) {
    if (kurulu || !o || typeof o.istek !== 'function') return false;
    kurulu = true;
    var EN = o.dil === 'en', HAZIR = EN ? 'Ready · ' : 'Hazır · ';
    var zz = null, bitti = false, sonYok = 0, sonDeger = null, toast = null, hazirOnce = null, hataN = 0;
    function dur(sakin) { bitti = true; if (zz) { clearTimeout(zz); zz = null; } if (sakin) isaretYaz({ i: String(o.imza || '') }); }
    function planla() { if (zz) clearTimeout(zz); zz = null; if (!bitti) zz = setTimeout(yokla, gizli() ? GIZLI : GORUNUR); }
    function gecici() { hataN += 1; if (hataN >= HATA_SINIR) dur(false); else planla(); }
    function yokla() {
      zz = null;
      if (bitti) return;
      sonYok = Date.now();
      var p;
      try { p = o.istek(YOL, 'POST', { ozet: 1 }); } catch (e) { p = null; }
      if (!p || typeof p.then !== 'function') { gecici(); return; }
      p.then(function (j) { isle(j, false); }, gecici);
    }
    /* başlık işareti yalnız sekme arka plandayken; dönünce kalkar (aivideo-vp-kapi.js hazirIsaret ile aynı kural) */
    function hazirIsaret() {
      if (hazirOnce !== null || !gizli() || typeof d.title !== 'string') return;
      hazirOnce = d.title;
      d.title = HAZIR + hazirOnce;
    }
    function hazirKaldir() {
      if (hazirOnce === null) return;
      if (d.title === HAZIR + hazirOnce) d.title = hazirOnce;
      hazirOnce = null;
    }
    function duyur(n) {
      hazirIsaret();
      var ck = w.ck;
      if (!ck || typeof ck.toast !== 'function') return;
      if (toast && typeof toast.kapat === 'function') { try { toast.kapat(); } catch (e) { /* kapalı */ } }
      var metin = n > 1 ? (EN ? n + ' Viral Pro videos are ready to watch.' : n + ' Viral Pro videon izlenmeye hazır.')
        : (EN ? 'Your Viral Pro video is ready to watch.' : 'Viral Pro videon izlenmeye hazır.');
      toast = ck.toast({ metin: metin, eylem: EN ? 'Open' : 'Aç', eylemFn: function () { toast = null; try { w.location.assign(o.href); } catch (e) { /* yok */ } } });
    }
    function isle(j, sessiz) {
      if (bitti) return;
      var s = j && j._s;
      if (s === 404 || (s === 503 && j.error === 'not_ready')) { dur(true); return; }   // Pro kapalı: sessiz, aynı kayıtla bir daha sorulmaz
      if (s === 401 || s === 403) { dur(false); return; }                                // oturum yok/kapalı: sayfanın kendi akışı ilgilenir
      var p = ozet(j);
      if (!p) { if (s === 200) dur(true); else gecici(); return; }                       // özetsiz 200: eski worker; öteki: geçici
      hataN = 0;
      var hs = Number(p.hazir_son) || 0;
      if (p.hazir > 0 && hs > (Number(isaretOku().s) || 0)) { isaretYaz({ s: hs }); if (!sessiz) duyur(p.hazir); }
      var dg = p.suruyor + '/' + p.hazir;
      if (!sessiz && sonDeger !== null && dg !== sonDeger && typeof o.degisti === 'function') { try { o.degisti(p); } catch (e) { /* kart yok */ } }
      sonDeger = dg;
      if (p.suruyor > 0) planla(); else dur(true);
    }
    if (typeof d.addEventListener === 'function') d.addEventListener('visibilitychange', function () {
      if (gizli()) { if (zz && !bitti) planla(); return; }
      hazirKaldir();
      if (!bitti && Date.now() - sonYok >= GORUNUR) { if (zz) clearTimeout(zz); yokla(); }
    });
    if (o.ilk && typeof o.ilk === 'object') { sonYok = Date.now(); isle(o.ilk, true); } else yokla();
    return true;
  }
  w.SmcAvProBildirim = Object.freeze({ kur: kur, ISARET: ISARET, YOL: YOL, GORUNUR: GORUNUR, GIZLI: GIZLI, HATA_SINIR: HATA_SINIR });
})(window, document);
