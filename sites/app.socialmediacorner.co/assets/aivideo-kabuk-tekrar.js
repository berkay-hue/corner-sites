/* SMC AI Video — F12-7f §2E kabuk geri bildirimli tek tekrar: saf karar modülü. window.SmcAvKabukTekrar; Node'da module.exports.
   Aynı dosya hem istemcide (aivideo-ozel.js önizleme) hem kabul koşum aracında (canli-uret-f12-7.mjs) kullanılır; ikisi ayrışamaz.
   DOM, ağ, zamanlayıcı yok: yalnız kare ölçümü (olcum) toplar ve karar verir.
   Kalıcı atlama: bir sahnenin örneklenen karelerinin en az %25'inde (ve en az 2 karede) net atlanan öğe ≥ 1 (plan §2E: pozitif/kare ≥0,25, net ≥2).
   Net değer: olcum.atlanan_oge − olcum.kural (k6 mantıksal öğe sayımı; ikon tavanı ikisini birlikte artırır, olc-f12-7 net tanımıyla aynı);
   atlanan_oge yoksa (k5) atlanan − kural. */
(function (kok, kur) {
  'use strict';
  var api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvKabukTekrar) kok.SmcAvKabukTekrar = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* KARE_ESIK: pozitif kare oranı; POZ_MIN: en az pozitif kare (plan "net ≥2"); KARE_YETER: karar için en az örnek kare
     (giriş animasyonunun ilk kareleri tek başına karar vermesin); AD_MAX/AD_UZUN: sunucuya giden ad listesi sınırı (sunucu yine süzer);
     ORNEK_SAYI: eski/yeni kod karşılaştırmasında sahne başı örnek kare */
  var KARE_ESIK = 0.25, POZ_MIN = 2, KARE_YETER = 12, AD_MAX = 8, AD_UZUN = 24, ORNEK_SAYI = 12;
  var HATA = 'kabuk:atlanan';
  /* k6 grup türleri (atKaydet tur alanı); işlem kayıtlarında tur bir canvas yöntemidir → "çizim" */
  var GRUP_TUR = { daire: 1, kutu: 1, cubuk: 1, halka: 1, ikon: 1, sekil: 1, hacim: 1 };

  function sayi(x) { return typeof x === 'number' && isFinite(x); }
  /* deger(olcum) → kare başı net atlanan öğe (≥0) ya da null (ölçüm yok) */
  function deger(ol) {
    if (!ol || typeof ol !== 'object') return null;
    var kural = sayi(ol.kural) && ol.kural > 0 ? ol.kural : 0;
    if (sayi(ol.atlanan_oge)) return Math.max(0, ol.atlanan_oge - kural);
    if (sayi(ol.atlanan)) return Math.max(0, ol.atlanan - kural);
    return null;
  }
  function yeni() { return { kare: 0, pozitif: 0, top: 0, netMax: 0 }; }
  /* ekle(d, olcum) → d (ölçümsüz kare sayılmaz) */
  function ekle(d, ol) {
    var v = deger(ol);
    if (v === null) return d;
    d.kare++;
    d.top += v;
    if (v > 0) d.pozitif++;
    if (v > d.netMax) d.netMax = v;
    return d;
  }
  function esik(kare) { return Math.max(POZ_MIN, Math.ceil(KARE_ESIK * kare)); }
  function kalici(d) { return !!d && d.kare > 0 && d.pozitif >= esik(d.kare); }
  /* kaliciDeger(d): karşılaştırma ölçüsü — kalıcı değilse 0, kalıcıysa pozitif kare oranı × (1 + ortalama net) */
  function kaliciDeger(d) {
    if (!kalici(d)) return 0;
    return (d.pozitif / d.kare) * (1 + d.top / d.kare);
  }
  /* karar(d): 'bekle' (yeterli kare yok) | 'tekrar' (kalıcı atlama) | 'yok' */
  function karar(d) {
    if (!d || d.kare < KARE_YETER) return 'bekle';
    return kalici(d) ? 'tekrar' : 'yok';
  }
  /* iyiMi(once, sonra): yeni kod YALNIZ kalıcı atlamayı azalttıysa tutulur (eşitlik eskide kalır) */
  function iyiMi(once, sonra) {
    if (!once || !sonra || sonra.kare <= 0) return false;
    return kaliciDeger(sonra) < kaliciDeger(once);
  }
  function adTemiz(s) {
    return String(s).replace(/[\u0000-\u001f\u007f-\u009f"'`<>\\]/g, '').replace(/\s+/g, ' ').trim();
  }
  /* adlar(atlamalar): k6 denetim dökümünden kısa öğe adları (tekil, ≤AD_MAX, her biri ≤AD_UZUN) */
  function adlar(at) {
    var o = [], gor = {};
    if (!Array.isArray(at)) return o;
    for (var i = 0; i < at.length && i < 256 && o.length < AD_MAX; i++) {
      var a = at[i];
      if (!a || typeof a !== 'object') continue;
      var tur = typeof a.tur === 'string' ? adTemiz(a.tur) : '', ad = typeof a.ad === 'string' ? adTemiz(a.ad) : '', s;
      if (GRUP_TUR[tur] === 1) s = ad && ad !== tur && ad !== '?' ? tur + ' ' + ad : tur;
      else s = 'çizim';
      s = Array.from(s).slice(0, AD_UZUN).join('').trim();
      if (!s || gor[s]) continue;
      gor[s] = 1;
      o.push(s);
    }
    return o;
  }
  /* zamanlar(sure, fps, n): sahne içi eşit aralıklı, fps'e yuvarlanmış örnek anları (saniye; son kare dahil değil) */
  function zamanlar(sure, fps, n) {
    var f = sayi(fps) && fps > 0 ? fps : 30, s = sayi(sure) && sure > 0 ? sure : 0, k = Number.isInteger(n) && n > 0 ? n : ORNEK_SAYI, o = [], gor = {};
    if (!s) return [0];
    for (var i = 0; i < k; i++) {
      var t = Math.round(((i + 0.5) * s / k) * f) / f;
      if (t >= s) t = Math.max(0, Math.floor(s * f - 1) / f);
      if (gor[t]) continue;
      gor[t] = 1;
      o.push(t);
    }
    return o;
  }
  /* oynat(seri): kare ölçümlerini sırayla ekle → karar (istemci izle() ile aynı adımlar; koşum aracı aynası bunu kullanır).
     Dönüş: { d, tetik } — tetik: karar ilk kez 'tekrar' olduğu kare sırası (0 tabanlı) ya da -1 */
  function oynat(seri) {
    var d = yeni(), tetik = -1;
    if (!Array.isArray(seri)) return { d: d, tetik: tetik };
    for (var i = 0; i < seri.length; i++) {
      ekle(d, seri[i]);
      if (tetik < 0 && karar(d) === 'tekrar') tetik = i;
    }
    return { d: d, tetik: tetik };
  }
  /* ozet(d): günlük/olay için düz kopya (top tam değer: koşum aracı iyiMi'yi olay kaydından birebir yeniden hesaplar) */
  function ozet(d) {
    return d ? { kare: d.kare, pozitif: d.pozitif, top: d.top, net: d.kare ? Math.round(100 * d.top / d.kare) / 100 : 0, netMax: d.netMax, deger: Math.round(1000 * kaliciDeger(d)) / 1000 } : null;
  }

  return { HATA: HATA, KARE_ESIK: KARE_ESIK, POZ_MIN: POZ_MIN, KARE_YETER: KARE_YETER, AD_MAX: AD_MAX, AD_UZUN: AD_UZUN, ORNEK_SAYI: ORNEK_SAYI,
    deger: deger, yeni: yeni, ekle: ekle, esik: esik, kalici: kalici, kaliciDeger: kaliciDeger, karar: karar, iyiMi: iyiMi, adlar: adlar,
    zamanlar: zamanlar, oynat: oynat, ozet: ozet };
});
