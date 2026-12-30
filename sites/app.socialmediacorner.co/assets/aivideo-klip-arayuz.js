/* aivideo-klip-arayuz.js — SmcAvKlipArayuz: AI Video F14-5 "Gerçek video" (Pexels klip) arayüzü.
   Motor/çizim SmcAvKlip'te (aivideo-klip.js); bu dosya yalnız bağlar: Yaratıcı kipte "Gerçek video" anahtarı (plan gövdesine klip:true),
   plan yanıtındaki klip kayıtlarını düzenleyiciye taşır (kur), sahne sırası değişince kayıtları sahne nesnesiyle yeniden eşler (esitle),
   film kartının altındaki atıf satırı ("Video: Ad / Pexels"), sahne kartında "Klibi değiştir" (POST /gen/aivideo mod "klip_degistir").
   Bayrak: /gen/quota → aivideo_kredi.klip_acik (yalnız yönetim + PEXELS_API_KEY + llm_ayar aivideo_klip = "1") → SmcAvOzel K().klip.
   Bayrak yoksa anahtar hiç görünmez ve gövdeye klip eklenmez; sunucu kapısı (klipAcik) her istekte ayrıca denetler.
   Güvenlik: DOM yalnız createElement/textContent/setAttribute (innerHTML yok); dış bağlantı yalnız https, rel="noopener nofollow" target="_blank".
   Klasik <script defer>; tek genel ad window.SmcAvKlipArayuz; Node'da module.exports (testler sahte DOM ile kurar).
   ?v=f28: VCSS varlik.css f29'a eş + kutuphane-secici.js f2 (ktux9: marka kiti özeti, seçici küçük resim bırakma).
   ?v=f29: VCSS varlik.css f30'a eş + kutuphane-secici.js f3 (ktux9 inceleme + son ?v artışı).
   ?v=f30: VCSS varlik.css f31'e eş (ktux10: Kütüphane önizleme/Düzenle diyalogları; AI Video'da kurallar etkisiz, sayfa kapsamlı).
   ?v=f31: VCSS varlik.css f32'ye eş (ktux10 inceleme + son ?v artışı).
   ?v=f33: VCSS varlik.css f34'e eş (ktux13: çöp görünümü + inceleme, son ?v artışı).
   ?v=f34: VCSS varlik.css f35'e eş (ktux12 Seç kipi + inceleme, ktux13 üstüne; AI Video seçicisinde .vk-sec kullanılmaz).
   ?v=f35: VCSS varlik.css f36'ya eş (ktux11b: Seç kipi kök sınıfla, visibility; AI Video seçicisi .vk-kart/.vk-sec kullanmaz, etkisiz).
   ?v=f36: VCSS varlik.css f37'ye eş (ktux11b inceleme: Seç çubuğu sınıfla, div küçük resim tıklanmaz; AI Video seçicisi bunları kullanmaz, etkisiz).
   ?v=f37: VCSS varlik.css f38'e eş (kt2ux3: Yükle panelinde kuyruk başı ve satır içi özet; AI Video seçicisi bunları kullanmaz, etkisiz).
   ?v=f38: VCSS varlik.css f39'a eş (kt2ux3 inceleme + son ?v artışı; AI Video'da etkisiz).
   ?v=f39: VCSS varlik.css f40'a eş (kt2ux4: marka kiti gelişi ve yuva zemini; AI Video'da etkisiz).
   ?v=f41: VCSS varlik.css f42'ye eş (kt2ux5: Kütüphane kart ızgarası; AI Video'da etkisiz).
   ?v=f42: VCSS varlik.css f43'e eş (kt2ux5 inceleme + son ?v artışı; AI Video'da etkisiz).
   ?v=f43: VCSS varlik.css f44'e eş (kt2ux6: Kütüphane kart düzeni ve listeyi atlama bağlantısı; AI Video'da etkisiz).
   ?v=f44: VCSS varlik.css f45'e eş (kt2ux6 inceleme + son ?v artışı; AI Video'da etkisiz).
   ?v=f45: VCSS varlik.css f46'ya eş (kt2ux7: Kütüphane önizleme penceresi; AI Video'da etkisiz).
   ?v=f46: VCSS varlik.css f47'ye eş (kt2ux7 inceleme + son ?v artışı; AI Video'da etkisiz).
   ?v=f27: VCSS varlik.css f28'e eş (ktux8 inceleme + son ?v artışı).
   ?v=f26: VCSS varlik.css f27'ye eş (ktux8: araç satırı, arama kutusu, kota dolu görünümü).
   ?v=f25: VCSS varlik.css f26'ya eş (ktux7 inceleme + son ?v artışı).
   ?v=f24: VCSS varlik.css f25'e eş (ktux7: telefon ızgarası ve kompakt kart).
   ?v=f23: VCSS varlik.css f24'e eş (ktux6 son ?v artışı; içerik f22 ile aynı).
   ?v=f22: VCSS varlik.css f23'e eş (ktux6 inceleme: süren kart imleci, kuyruk satırı odak halkası).
   ?v=f21: VCSS varlik.css f22'ye eş (ktux6: Kütüphane kuyruk satırı ve yeni kart çerçevesi).
   ?v=f20: VCSS varlik.css f21'e eş (ktux5 inceleme).
   ?v=f19: VCSS varlik.css f20'ye eş (ktux5: Kütüphane boş durum kartı ve Yükle paneli).
   ?v=f16: VCSS varlik.css f17'ye eş (ktux1 son ?v artışı).
   ?v=f15: VCSS varlik.css f16'ya eş (ktux1 inceleme).
   ?v=f14: VCSS varlik.css f15'e eş (ktux1).
   ?v=f9: VCSS varlik.css f14'e eş (#981).
   ?v=f8: içerik f7 ile aynı, VCSS varlik.css f12'ye eş (ölçümde ara sürüm çağrılmış olabilir; ?v bir kez daha yükseltildi).
   ?v=f7 (AI Video inceleme #8): tembel yüklenen seçici CSS'i (VCSS) Kütüphane sayfalarındaki varlik.css ?v'siyle aynı (f2 → f11;
   eski ?v immutable önbellekte eski kuralları tutuyordu). varlik.css değişince bu sabit de değişir (pin: smc-kutuphane-k5-istemci).
   K5 Kütüphane (yalnız window.smcHak.kutuphane.acik === true iken; kapalıyken form, gövde, istek ve DOM aynen eskisi):
   - Yaratıcı kipte "Kütüphanemden görsel/video kullan" kutusu, kütüphanede hazır görsel/logo/video varsa "Gerçek video"nun hemen
     altına eklenir; işaretliyse plan gövdesine kutuphane:true (sunucu kutuphanePlan sahneye {kaynak:"varlik",id,tur} yazar).
   - Plan yanıtı ve klip_oku (bayrak açıkken kutuphane:true) varlik kayıtlarını özel sahneye bağlar; adres varlik.js imza() ile
     (imzalı /v/<id>?s=…, blob DEĞİL); süresi dolunca SmcAvKlip ayarla({imza}) → imzaYenile. İmzası 404 olan (silinmiş) varlık
     sessizce düşer (Pexels/zemin) + kısa not. Varlık sahnesinde Pexels kaydı gizlenir, Pexels "Klibi değiştir" görünmez.
   - Sahne kartında "Kütüphaneden değiştir": kutuphane-secici.js (f1) ile seçilen varlık elle kilitle tutulur (localStorage
     smc-av-kv, proje başına sahne dizini → {id, tur, e:1}); revizyonda sahne nesnesiyle taşınır, yeniden açılışta sunucu kaydının
     önüne geçer, Geliştir çocuğuna (tv.ebeveyn_id) kopyalanır. Sunucu klip kaydı değişmez (klip_degistir varlıkta 400).
   - Zeminsiz kuralı: sunucu sahneyi yalnız kendi klip_<i> kaydı (Pexels ya da varlık) varken zeminsiz çizer; kaydı olmayan özel
     sahne opaktır (arkası görünmez). Bu yüzden "Kütüphaneden değiştir" yalnız sunucu kaydı bilinen sahnede çıkar (klip_oku sürerken
     gizli yer tutucu); elle kilit de yalnız böyle sahnede çizilir (sz). Sahne sayısı değişen revizyonda varlık eşleşmesi kod_id ile taşınır.
   - klip_oku yalnız sorgusuz özel sahne için, depoda kayıt yok + kütüphane boş (taze bilgi) ise atılmaz; yanıt gelmeden depo silinmez. */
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
      var k = yu ? 'u:' + yu : y ? 'a:' + y.toLocaleLowerCase('tr') : pu ? 'p:' + pu : 'bos';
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
      /* AX15 (A 6.2): kit ck-onay doğrudan (önceden yerel label.onay, kitlestir sonradan çeviriyordu) */
      var kap = el('div', 'av-klip-anahtar'), l = el('label', 'ck-onay'), i = el('input');
      i.type = 'checkbox'; i.checked = false;
      l.appendChild(i); l.appendChild(el('span', null, T('Gerçek video (Pexels)', 'Real video (Pexels)')));
      kap.appendChild(l);
      kap.appendChild(el('p', 'ipucu', T('Bazı ara sahnelerin arkasına Pexels’ten gerçek stok video konur; yazılar okunur kalır.', 'Adds real Pexels stock footage behind some middle scenes; text stays readable.')));
      kap.hidden = true;
      an = { kok: kap, i: i };
      return kap;
    }
    function goster(yar) { if (an) an.kok.hidden = !(yar && acik()); sonYar = !!yar; kutGoster(); }
    /* govde(g, yar) → g; yalnız Yaratıcı + bayrak + anahtar işaretliyse g.klip = true (aksi hâlde gövde aynen);
       K5: kütüphane kutusu görünür + işaretliyse g.kutuphane = true */
    function govde(g, yar) {
      if (g && yar && an && !an.kok.hidden && an.i.checked && acik()) g.klip = true;
      if (g && yar && kb && !kb.kok.hidden && kb.i.checked && kutAcik()) g.kutuphane = true;
      return g;
    }

    /* ---------- K5 Kütüphane: bayrak, modüller, plan kutusu ---------- */
    var VT = ['gorsel', 'logo', 'video'], KV = 'smc-av-kv', KV_AZ = 40, SECICI_V = 'f5', VARLIK_V = 'f3', VCSS = '/assets/varlik.css?v=f51';
    var kb = null, sonYar = false, hazir = 0, hazirT = 0, dinliyor = false, imzaBagli = false, secici = null, notEl = null;
    /* kutDurum() → true | false | null (henüz bilinmiyor: smc:kutuphane olayı beklenir) */
    function kutDurum() { var H = w && w.smcHak, k = H && H.kutuphane; return k && typeof k.acik === 'boolean' ? k.acik : null; }
    function kutAcik() { return kutDurum() === true; }
    function modulYukle(a, v) {
      if (typeof c.yukle === 'function') return Promise.resolve().then(function () { return c.yukle(a, v); });
      var Y = w && typeof w.ckModulAl === 'function' ? w.ckModulAl : function (x, y) { return import('/assets/' + x + '?v=' + y); };
      return Promise.resolve().then(function () { return Y(a, v); });
    }
    function varlikAl() {
      var V = c.V || (w && w.smcVarlik);
      if (V && typeof V.imza === 'function') return Promise.resolve(V);
      return modulYukle('varlik.js', VARLIK_V).then(function () { var X = w && w.smcVarlik; if (!X || typeof X.imza !== 'function') throw new Error('module_load'); return X; });
    }
    function vKayit(r) { return !!(r && r.kaynak === 'varlik' && Number.isSafeInteger(r.id) && r.id > 0 && VT.indexOf(r.tur) >= 0); }
    function ozelMi(s) { return !!(s && typeof s === 'object' && s.tur === 'ozel'); }
    /* zeminsiz(s): sunucuda bu sahnenin klip_<i> kaydı bilinir (Pexels/varlık eşleşmesi ya da onu gören elle kilit sz) → arka plan görünür */
    function zeminsiz(s) { return esler.some(function (e) { return e.s === s && (!e.elle || e.sz); }); }
    function kodId(s) { var k = ozelMi(s) && s.ozel && typeof s.ozel === 'object' ? s.ozel.kod_id : null; return (Number.isSafeInteger(k) && k > 0) || (typeof k === 'string' && k) ? k : null; }
    function hazirVar(j) { return !!(j && Array.isArray(j.varliklar) && j.varliklar.some(function (x) { return x && x.durum === 'hazir' && VT.indexOf(x.tur) >= 0; })); }
    /* hazirMi() → Promise<bool>: kütüphanede hazır görsel/logo/video var mı (ilk sayfa; yoksa ve devamı varsa türe göre) */
    function hazirMi() {
      return varlikAl().then(function (V) {
        return V.liste({}).then(function (j) {
          if (hazirVar(j)) return true;
          if (!j || j.ok === false || !j.sonraki) return false;
          return VT.reduce(function (p, t) { return p.then(function (v) { return v || V.liste({ tur: t }).then(hazirVar); }); }, Promise.resolve(false));
        });
      });
    }
    function kutKutu() {
      if (kb) return;
      var kap = el('div', 'av-kut-anahtar'), l = el('label', 'onay'), i = el('input');
      i.type = 'checkbox'; i.checked = false;
      l.appendChild(i); l.appendChild(el('span', null, T('Kütüphanemden görsel/video kullan', 'Use my library')));
      kap.appendChild(l);
      kap.appendChild(el('p', 'ipucu', T('Uygun sahnelerin arkasına kütüphanendeki görsel ve videolar konur; yazılar okunur kalır.', 'Puts images and videos from your library behind suitable scenes; text stays readable.')));
      kap.hidden = true;
      kb = { kok: kap, i: i };
    }
    /* kutGoster: bayrak açık + Yaratıcı + hazır varlık varsa kutu görünür (yoksa hiç eklenmez); bayrak bilinmiyorsa olay bir kez beklenir */
    function kutGoster() {
      if (!an || !d) return;
      var H = kutDurum();
      if (H === null) {
        if (!dinliyor && typeof d.addEventListener === 'function') { dinliyor = true; var bir = function (e) { d.removeEventListener('smc:kutuphane', bir); dinliyor = false; if (e && e.detail && e.detail.acik === true) kutGoster(); }; d.addEventListener('smc:kutuphane', bir); }
        return;
      }
      if (H !== true || !sonYar) { if (kb) kb.kok.hidden = true; return; }
      if (hazir === 2) {
        kutKutu();
        if (!kb.kok.parentNode && an.kok.parentNode) an.kok.parentNode.insertBefore(kb.kok, an.kok.nextSibling);
        kb.kok.hidden = false;
        return;
      }
      if (hazir === 1 || (hazir === 3 && Date.now() - hazirT < 60000)) return;
      hazir = 1;
      hazirMi().then(function (v) { hazir = v ? 2 : 3; hazirT = Date.now(); if (v) kutGoster(); }, function () { hazir = 0; });
    }

    /* ---------- plan yanıtı → düzenleyici ---------- */
    var bekleyen = null, P = null, kokS = null, izin = null, esler = [], imza = '', atifEl = null, kirli = null, nesil = 0, okuyor = false, yerler = [], kutYer = [];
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
      var ka = kutAcik();
      var L = S && Array.isArray(y.klip) ? y.klip.slice(0, KLIP_KAYIT).filter(function (r) { return r && Number.isInteger(r.sahne_i) && S[r.sahne_i] && ((typeof S[r.sahne_i].klip === 'string' && S[r.sahne_i].klip) || (ka && vKayit(r))); }) : [];
      bekleyen = L.length ? { pid: pid, liste: L, sorgu: L.map(function (r) { return vKayit(r) ? null : S[r.sahne_i].klip; }) } : null;
    }
    /* eşleşme: {s: sahne nesnesi, r: sunucu kaydı (r.sahne_i sunucu dizini, isteklerde o gider), q: sorgu, j: son dizin, n: son sahne sayısı} */
    /* K5: varlık eşleşmesi v:true (q null; adres r.url imzadan gelir), elle seçim elle:true (eslesKur onu korur; sunucunun varlığı geçmez) */
    function eslesKur(liste) {
      esler = esler.filter(function (e) { return e.elle; });
      esler.forEach(function (e) { e.sz = false; }); /* liste sunucunun tam kaydıdır: zeminsiz bilgisi baştan kurulur */
      var n = P && P.film ? P.film.sahneler.length : 0;
      (Array.isArray(liste) ? liste : []).forEach(function (r) {
        var s = r && Number.isInteger(r.sahne_i) && kokS && izin && izin[r.sahne_i] ? kokS[r.sahne_i] : null;
        if (!s || typeof s !== 'object') return;
        var el1 = esler.filter(function (e) { return e.elle && e.s === s; });
        if (vKayit(r) && !ozelMi(s)) return;
        el1.forEach(function (e) { e.sz = true; }); /* sunucu kaydı var: bu sahne zeminsiz çizilir */
        if (!vKayit(r)) { esler.push({ s: s, r: r, q: s.klip, j: r.sahne_i, n: n }); return; }
        if (!el1.length) esler.push({ s: s, r: { sahne_i: r.sahne_i, kaynak: 'varlik', id: r.id, tur: r.tur }, q: null, j: r.sahne_i, n: n, v: true });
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
       kaybolan eşleşme son dizinindeki sahneye geçer — o sahne başka eşleşmenin değilse ve sorgusu aynıysa. Silmede (sayı azalır) geçmez.
       K5: sayı değişen revizyonda (otomatikDuzelt/temizlik sahne düşürür ya da ekler) varlık eşleşmesi aynı kod_id'li özel sahneye geçer
       (sunucunun zeminsiz kodu kod_id'ye bağlıdır); Pexels eşleşmesi eskisi gibi düşer. */
    function bagla() {
      var S = P && P.film && Array.isArray(P.film.sahneler) ? P.film.sahneler : [], tut = [], tutV = [];
      esler.forEach(function (e) { var j = S.indexOf(e.s); if (j >= 0) { e.j = j; (e.v ? tutV : tut).push(e.s); } });
      esler.forEach(function (e) {
        if (S.indexOf(e.s) >= 0) return;
        var a, t = e.v ? tutV : tut;
        if (e.n === S.length) {
          a = S[e.j];
          if (a && typeof a === 'object' && t.indexOf(a) < 0 && (e.v ? ozelMi(a) : a.klip === e.q)) { e.s = a; t.push(a); }
          return;
        }
        var kid = e.v ? kodId(e.s) : null;
        if (kid == null) return;
        for (var j = 0; j < S.length; j++) if (t.indexOf(S[j]) < 0 && kodId(S[j]) === kid) { e.s = S[j]; e.j = j; t.push(S[j]); return; }
      });
      esler.forEach(function (e) { e.n = S.length; });
    }
    /* şimdiki film sırasına göre kayıt listesi: sahne nesnesi filmde (≥0. dizin; F16: kapak da klip alabilir) ve klip sorgusu duruyorsa, sahne_i = şimdiki dizin */
    function guncelListe() {
      if (!P || !P.film || !Array.isArray(P.film.sahneler)) return [];
      bagla();
      var S = P.film.sahneler, out = [], vj = {};
      /* K5: adresi çözülmüş varlık (elle önce) sahnesinin Pexels kaydını gizler */
      esler.forEach(function (e) {
        var j = e.v ? S.indexOf(e.s) : -1;
        if (j >= 0 && ozelMi(e.s) && e.r.url && (!e.elle || zeminsiz(e.s)) && (!vj[j] || (e.elle && !vj[j].elle))) vj[j] = e;
      });
      esler.forEach(function (e) {
        var j = S.indexOf(e.s);
        if (j < 0) return;
        if (e.v) { if (vj[j] === e) out.push(Object.assign({}, e.r, { sahne_i: j })); }
        else if (!vj[j] && typeof e.s.klip === 'string' && e.s.klip) out.push(Object.assign({}, e.r, { sahne_i: j }));
      });
      return out.sort(function (a, b) { return a.sahne_i - b.sahne_i; });
    }
    function atifCiz() { if (atifEl && d && !ertelendi) atifSatiri(d, KL ? KL.atiflar() : [], atifEl); }
    /* esitle() → kayıtlar değiştiyse SmcAvKlip.kur ile yeniden kurar (sahne silme/taşıma/kopya sonrası); değişmediyse videolara dokunmaz */
    function imzaAl(L) { return L.map(function (x) { return x.sahne_i + ':' + x.id + ':' + x.url; }).join('|'); }
    function esitle() {
      if (!KL || !P) return false;
      var L = guncelListe();
      var im = imzaAl(L);
      if (im === imza) return false;
      imza = im;
      klipKur(L);
      atifCiz();
      kvKaydet();
      return true;
    }

    /* ---------- K5: elle kilit deposu (localStorage smc-av-kv: {pid: {dizin: {id, tur, e}}}; e 1 = elle, 0 = sunucudan hatırlanan) ---------- */
    function kvOku() {
      try { var x = JSON.parse(w.localStorage.getItem(KV) || '{}'); return x && typeof x === 'object' && !Array.isArray(x) ? x : {}; } catch (_) { return {}; }
    }
    function kvPid(pid) { var m = kvOku()[pid]; return m && typeof m === 'object' && !Array.isArray(m) ? m : null; }
    function kvYaz(pid, m) {
      try {
        var x = kvOku(), bos = !m || !Object.keys(m).length;
        if (bos && !(pid in x)) return;
        delete x[pid]; if (!bos) x[pid] = m;
        var k = Object.keys(x); while (k.length > KV_AZ) delete x[k.shift()];
        w.localStorage.setItem(KV, JSON.stringify(x));
      } catch (_) { /* depo yok: kilit yalnız bu oturumda */ }
    }
    /* kvKaydet: açık projenin varlık eşleşmeleri şimdiki dizinleriyle yazılır (revizyon/taşıma sonrası) */
    function kvKaydet() {
      if (!P || typeof P.id !== 'string' || !P.film || !kutAcik()) return;
      var S = P.film.sahneler, m = {};
      esler.forEach(function (e) {
        var j = e.v ? S.indexOf(e.s) : -1;
        if (j >= 0 && (!m[j] || e.elle)) { m[j] = { id: e.r.id, tur: e.r.tur, e: e.elle ? 1 : 0 }; if (e.elle && e.sz) m[j].z = 1; }
      });
      /* klip_oku yanıtı gelmeden sunucudan hatırlananlar (e:0) silinmez (istek düşerse sonraki açılışta yeniden denenir) */
      if (okuyor) { var x = kvPid(P.id) || {}; Object.keys(x).forEach(function (j) { if (!(j in m) && kvGecerli(x[j]) && x[j].e === 0) m[j] = x[j]; }); }
      kvYaz(P.id, m);
    }
    function kvGecerli(x) { return !!(x && Number.isSafeInteger(x.id) && x.id > 0 && VT.indexOf(x.tur) >= 0); }
    /* elleKoy(s, id, tur): sahnenin varlığı elle seçilir (sunucunun ya da önceki elle seçimin yerine) */
    function elleKoy(s, id, tur, z) {
      var S = P.film.sahneler, j = S.indexOf(s), sz = z === true || zeminsiz(s);
      esler = esler.filter(function (e) { return !(e.v && e.s === s); });
      esler.push({ s: s, r: { sahne_i: j, kaynak: 'varlik', id: id, tur: tur }, q: null, j: j, n: S.length, v: true, elle: true, sz: sz });
    }
    /* kvUygula(p): depodaki elle seçimler özel sahnelere konur; Geliştir çocuğunda kendi kaydı yoksa ebeveyninki alınır.
       Dönen {dizin: id}: sunucudan hatırlanan varlıklar (klip_oku'da gelmezse silinmiş sayılır) */
    function kvUygula(p) {
      var m = kvPid(p.id), hat = {};
      if (!m && p.tv && p.tv.tur === 'gelistir' && typeof p.tv.ebeveyn_id === 'string') {
        var eb = kvPid(p.tv.ebeveyn_id);
        if (eb) { m = {}; Object.keys(eb).forEach(function (j) { if (eb[j] && eb[j].e === 1) m[j] = eb[j]; }); }
      }
      if (!m) return hat;
      Object.keys(m).forEach(function (j) {
        var x = m[j], s = /^\d{1,3}$/.test(j) ? p.film.sahneler[+j] : null;
        if (!kvGecerli(x) || !ozelMi(s)) return;
        /* z:1 → seçim anında sahnenin sunucu kaydı biliniyordu (klip_oku/plan yanıtı gelince yeniden kurulur) */
        if (x.e === 1) elleKoy(s, x.id, x.tur, x.z === 1); else hat[j] = x.id;
      });
      return hat;
    }
    function notYaz() {
      var m = T('Kütüphanedeki bir dosya bulunamadı; sahne varsayılan arka planla gösteriliyor.', 'A library file wasn\'t found; the scene uses the default background.');
      duyur(m);
      if (!atifEl || !d) return;
      if (!notEl) notEl = el('p', 'ipucu av-kut-not');
      notEl.setAttribute('role', 'status');
      notEl.textContent = m; notEl.hidden = false;
      if (!notEl.parentNode && atifEl.parentNode) atifEl.parentNode.insertBefore(notEl, atifEl.nextSibling);
    }
    function imzaBagla(V) {
      if (imzaBagli || !KL || typeof KL.ayarla !== 'function') return;
      imzaBagli = true;
      /* süresi dolan imza: SmcAvKlip kendi kaydını yeniler; eşleşmenin adresi de tazelenir (sonraki kur eski adresi geri koymasın) */
      KL.ayarla({ imza: function (no) {
        return V.imzaYenile(no).then(function (x) {
          var u = x && typeof x.url === 'string' ? x.url : '';
          if (u) { var t = Date.now(); esler.forEach(function (e) { if (e.v && e.r.id === no) e.r = Object.assign({}, e.r, { url: u, alindi: t }); }); if (P) imza = imzaAl(guncelListe()); }
          return u;
        });
      } });
    }
    /* cozumle(): adresi olmayan varlık eşleşmelerine imzalı adres; 404 (silinmiş) düşer + not; ağ hatası eşleşmeyi tutar (sonra yeniden) */
    function cozumle() {
      var n = nesil, bek = esler.filter(function (e) { return e.v && !e.r.url && !e.cz; });
      if (!bek.length) return Promise.resolve();
      bek.forEach(function (e) { e.cz = true; });
      return varlikAl().then(function (V) {
        imzaBagla(V);
        return Promise.all(bek.map(function (e) {
          return V.imza(e.r.id).then(function (x) {
            if (x && typeof x.url === 'string' && x.url) {
              var a = Number(x.alindi); // varlik.js imza(): alindi sn (önbellekten gelen adres daha eskidir)
              e.r = Object.assign({}, e.r, { url: x.url, alindi: Number.isFinite(a) && a > 0 ? Math.round(a * 1000) : 0 });
            } else e.yok = true;
          }, function (j) { if (j && j._s === 404) e.yok = true; });
        }));
      }, function () { /* modül yok: eşleşmeler adressiz kalır */ }).then(function () {
        bek.forEach(function (e) { e.cz = false; });
        if (n !== nesil) return;
        var dus = bek.filter(function (e) { return e.yok && esler.indexOf(e) >= 0; });
        if (dus.length) esler = esler.filter(function (e) { return dus.indexOf(e) < 0; });
        imza = '';
        if (esitle() && kirli) try { kirli(); } catch (_) { /* yok */ }
        if (dus.length) { kvKaydet(); notYaz(); }
      });
    }
    /* ac(P, kirli) → atıf satırı öğesi; bekleyen yanıt bu projeye aitse kayıtlar kurulur, değilse temizlenir */
    function ac(p, k) {
      nesil++;
      P = p; kirli = typeof k === 'function' ? k : null; imza = ''; esler = []; kokS = null; izin = null; okuyor = false; yerler = []; kutYer = []; ertelendi = false; ertYer = []; notEl = null;
      atifEl = d ? el('p', 'ipucu av-klip-atif') : null;
      if (atifEl) atifEl.hidden = true;
      var ka = KL && kutAcik() && p && typeof p.id === 'string' && p.film && Array.isArray(p.film.sahneler), hat = ka ? kvUygula(p) : {};
      if (KL && p && p.film && Array.isArray(p.film.sahneler) && bekleyen && bekleyen.pid === p.id) {
        kokS = p.film.sahneler.slice(); izin = {};
        bekleyen.liste.forEach(function (r, k) { var s = kokS[r.sahne_i]; if (r.sahne_i >= 0 && s && (vKayit(r) ? ozelMi(s) : s.klip === bekleyen.sorgu[k])) izin[r.sahne_i] = true; });
        eslesKur(bekleyen.liste);
      }
      var yukle = !bekleyen || bekleyen.pid !== (p && p.id);
      bekleyen = null;
      if (KL) { var L = guncelListe(); imza = imzaAl(L); klipKur(L); }
      atifCiz();
      /* oku önce: istek sürerken (okuyor) kvKaydet sunucudan hatırlanan kayıtları silmez */
      if (yukle) oku(p, hat);
      if (ka) { kvKaydet(); cozumle(); }
      return atifEl;
    }
    /* F14-5 inceleme (F3): taslak/geçmişten yeniden açılış, sayfa yenileme ve Geliştir çocuğu plan yanıtı taşımaz → kayıtlı klipler
       klip_oku ile okunur (kota/kredi yok; kapı sunucuda, değilse 404 → sessiz). Yalnız sahnelerinde klip sorgusu duran filmde istek atılır.
       Eşleme ac() ile aynı kural: sunucu dizinindeki sahnenin sorgusu kayıtlı sorguya eşitse (sorgu yoksa — Geliştir çocuğu — sorgunun
       varlığı yeter). Bu arada başka film açıldıysa ya da düzenleme başladıysa (eşleşme kurulduysa) yanıt atılır. */
    function oku(p, hat) {
      if (!KL || !OZ || typeof OZ.istek !== 'function' || !p || typeof p.id !== 'string' || !p.film || !Array.isArray(p.film.sahneler)) return;
      var S = p.film.sahneler.slice(), ka = kutAcik();
      /* K5: sorgusuz özel sahne için istek yalnız depoda kayıt/elle kilit varsa ya da kütüphanenin boş olduğu taze bilinmiyorsa */
      var kq = S.some(function (s) { return s && typeof s.klip === 'string' && s.klip; });
      var kv = ka && S.some(ozelMi) && (Object.keys(hat || {}).length > 0 || esler.some(function (e) { return e.elle; }) || !(hazir === 3 && Date.now() - hazirT < 60000));
      if (!kq && !kv) return;
      var n = nesil;
      okuyor = true;
      /* kartlar istek sürerken çizilir (sahneListe ac'tan sonra): dugme() boş yer tutucu döndürür, yanıt gelince doldurulur */
      function bitir() {
        if (n !== nesil) return;
        okuyor = false;
        var y = yerler, ky = kutYer; yerler = []; kutYer = [];
        ky.forEach(function (x) { if (x.kap.isConnected !== false && kutKur(x.kap, x.i, x.pk)) x.kap.hidden = false; });
        if (ertelendi) { ertYer = ertYer.concat(y); return; }
        y.forEach(function (x) { if (dugmeKur(x.kap, x.i)) x.kap.hidden = false; });
      }
      var g = { mod: 'klip_oku', klip: true, proje_id: p.id };
      if (ka) g.kutuphane = true;
      OZ.istek(g, SURE).then(function (z) {
        if (n !== nesil || P !== p || esler.some(function (e) { return !e.elle; }) || !z || z.ok !== true || !Array.isArray(z.klip)) { bitir(); return; }
        var q = z.sorgu && typeof z.sorgu === 'object' ? z.sorgu : {};
        var L = z.klip.slice(0, KLIP_KAYIT).filter(function (r) { return r && Number.isInteger(r.sahne_i) && r.sahne_i >= 0 && (!vKayit(r) || ka); });
        kokS = S; izin = {};
        L.forEach(function (r) {
          var s = kokS[r.sahne_i], k = q[r.sahne_i];
          if (vKayit(r) ? ozelMi(s) : (s && typeof s.klip === 'string' && s.klip && (typeof k !== 'string' || k === s.klip))) izin[r.sahne_i] = true;
        });
        /* K5: depoda hatırlanan sunucu varlığı yanıtta yoksa silinmiştir (sunucu varlikKlipDogrula düşürür) → not */
        var sil = ka && hat ? Object.keys(hat).some(function (j) { return !L.some(function (r) { return vKayit(r) && r.sahne_i === +j && r.id === hat[j]; }); }) : false;
        okuyor = false; /* yanıt geldi: kvKaydet artık sunucunun düşürdüğü kayıtları siler */
        eslesKur(L); imza = '';
        esitle();
        if (ka) { kvKaydet(); cozumle(); if (sil) notYaz(); }
        bitir();
      }, function () { bitir(); /* sessiz: klipsiz açılış */ });
    }
    function kapat() {
      nesil++;
      P = null; kokS = null; izin = null; esler = []; imza = ''; atifEl = null; kirli = null; okuyor = false; yerler = []; kutYer = []; ertelendi = false; ertYer = []; notEl = null;
      if (secici && typeof secici.kapat === 'function') try { secici.kapat(); } catch (_) { /* yok */ }
      if (KL) KL.kur([], { kirli: null });
    }
    function birak() { if (KL) KL.birak(); }
    function metin() { return KL ? atifMetni(KL.atiflar()) : ''; }

    /* ---------- sahne kartı: "Klibi değiştir" (aynı sorgunun sonraki sonucu; kota sunucuda) ---------- */
    function sunucuDizin(i) {
      if (!P || !P.film) return null;
      bagla();
      var s = P.film.sahneler[i];
      /* K5: varlık gösterilen sahnede Pexels değişimi yok (sunucu varlık sahnesinde 400 döner) */
      for (var v = 0; v < esler.length; v++) if (esler[v].v && esler[v].s === s && esler[v].r.url) return null;
      for (var k = 0; k < esler.length; k++) if (esler[k].s === s && !esler[k].v) return esler[k].r.sahne_i;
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
    /* dugme(i): Pexels kartı (eski davranış) + K5 bayrak açık ve özel sahnede "Kütüphaneden değiştir"; ikisi varsa ortak kapta */
    function dugme(i) {
      var k = pexDugme(i), v = kutDugme(i, k);
      if (!v) return k;
      if (!k) return v;
      var sar = el('div', 'av-klip-dugmeler');
      sar.appendChild(k); sar.appendChild(v);
      return sar;
    }
    function pexDugme(i) {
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

    /* ---------- K5: sahne kartı "Kütüphaneden değiştir" (kutuphane-secici.js; seçim elle kilit) ---------- */
    var NS = 'http://www.w3.org/2000/svg';
    var IK = { kapat: 'M6 6l12 12M18 6 6 18', arama: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.2-4.2', tekrar: 'M4 12a8 8 0 1 0 2.3-5.6M4 4v4h4',
      marka: 'M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9zM7.5 7.5h.01', resim: 'M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9.5h.01' };
    function ikon(a) {
      var sv = d.createElementNS(NS, 'svg'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('aria-hidden', 'true'); sv.setAttribute('focusable', 'false'); sv.setAttribute('class', 'ikon');
      var pa = d.createElementNS(NS, 'path'); pa.setAttribute('d', IK[a] || ''); sv.appendChild(pa); return sv;
    }
    function seciciCtx() {
      return { T: T, el: el, d: d, EN: EN, ikon: ikon, varlikAl: varlikAl, dugme: function (cls, ik, txt, aria) {
        var x = el('button', 'btn ' + cls); x.type = 'button'; if (ik) x.appendChild(ikon(ik)); if (txt) x.appendChild(el('span', null, txt)); if (aria) x.setAttribute('aria-label', aria); return x;
      } };
    }
    function cssYukle() {
      if (!d || !d.head || (d.querySelector && d.querySelector('link[href="' + VCSS + '"]'))) return;
      var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = VCSS; d.head.appendChild(l);
    }
    function seciciAl() {
      if (secici) return Promise.resolve(secici);
      var M0 = w && w.ckModul && w.ckModul['kutuphane-secici'];
      return (M0 ? Promise.resolve() : varlikAl().then(function () { return modulYukle('kutuphane-secici.js', SECICI_V); })).then(function () {
        var M = w && w.ckModul && w.ckModul['kutuphane-secici'];
        if (!M || typeof M.kur !== 'function') throw new Error('module_load');
        if (!secici) secici = M.kur(seciciCtx());
        return secici;
      });
    }
    function idSayi(x) { return typeof x === 'number' ? x : typeof x === 'string' && /^[1-9]\d{0,15}$/.test(x) ? Number(x) : 0; }
    /* kutDugme(i, pk): yalnız sunucu kaydı bilinen (zeminsiz çizilen) özel sahnede; klip_oku sürerken gizli yer tutucu (kutYer) */
    function kutDugme(i, pk) {
      if (!KL || !d || !kutAcik() || !P || !P.film || typeof P.id !== 'string') return null;
      if (!ozelMi(P.film.sahneler[i])) return null;
      var kap = el('div', 'av-klip-deg av-kut-deg');
      if (kutKur(kap, i, pk)) return kap;
      if (!okuyor) return null;
      kap.hidden = true; kutYer.push({ i: i, kap: kap, pk: pk });
      return kap;
    }
    function kutKur(kap, i, pk) {
      if (!P || !P.film || !Array.isArray(P.film.sahneler)) return false;
      bagla();
      var s = P.film.sahneler[i];
      if (!ozelMi(s) || !zeminsiz(s)) return false;
      var b = el('button', 'btn btn-cizgi btn-kucuk', T('Kütüphaneden değiştir', 'Replace from library')), not = el('p', 'ipucu');
      b.type = 'button';
      not.setAttribute('role', 'status');
      kap.appendChild(b); kap.appendChild(not);
      b.addEventListener('click', function () {
        if (b.getAttribute('aria-busy') === 'true' || !P) return;
        var pp = P, n = nesil;
        function son(m) { b.removeAttribute('aria-busy'); b.disabled = false; not.textContent = m || ''; if (m) duyur(m); }
        b.setAttribute('aria-busy', 'true'); b.disabled = true; not.textContent = '';
        cssYukle();
        seciciAl().then(function (sc) {
          son('');
          if (n !== nesil || P !== pp) return;
          sc.ac({ tur: 'gorsel', acan: b }, function (r) {
            var id = idSayi(r && r.id), tur = r && r.tur;
            if (n !== nesil || P !== pp || !(Number.isSafeInteger(id) && id > 0) || VT.indexOf(tur) < 0 || pp.film.sahneler.indexOf(s) < 0) return;
            elleKoy(s, id, tur);
            kvKaydet();
            cozumle().then(function () {
              if (n !== nesil || P !== pp) return;
              var ok = esler.some(function (e) { return e.elle && e.s === s && e.sz && e.r.url; });
              /* Pexels kartı yalnız varlık gerçekten çizildiyse gizlenir */
              if (ok && pk) pk.hidden = true;
              son(ok ? T('Sahne arka planı kütüphaneden değiştirildi.', 'Scene background replaced from your library.')
                : T('Seçilen dosya şu an açılamadı; sahne varsayılan arka planla kaldı.', 'The selected file couldn\'t be opened right now; the scene keeps its default background.'));
            });
          });
        }, function () { son(T('Kütüphane açılamadı; biraz sonra yeniden dene.', 'Your library couldn\'t be opened; try again shortly.')); });
      });
      return true;
    }

    return { acik: acik, anahtar: anahtar, goster: goster, govde: govde, yanit: yanit, ac: ac, esitle: esitle, kapat: kapat, birak: birak, metin: metin, dugme: dugme };
  }

  return Object.freeze({ httpsMi: httpsMi, atifTekil: atifTekil, atifMetni: atifMetni, atifSatiri: atifSatiri, kur: kurArayuz });
});
