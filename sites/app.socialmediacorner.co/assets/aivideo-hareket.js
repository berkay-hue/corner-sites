/* aivideo-hareket.js — SmcAvHareket (F10 U2): AI Video motorunun hareket kütüphanesi. Saf fonksiyonlar; DOM'a dokunmaz,
   Math.random / Date.now yok (rastgelelik yalnız motorun verdiği tohumlu r'den). Motor sahne.hareket = { giris, cikis, egri,
   kamera_stil, ritim } alanını coz() ile çözer; alan yoksa (ya da hiçbir değeri bilinmiyorsa) coz null döner ve motor bugünkü
   gibi çizer. Yükleme sırası: aivideo-paket/<ad>.js'lerden sonra, aivideo-motor.js'ten önce (defer). Tek genel ad
   window.SmcAvHareket; Node'da module.exports.
   - EGRI (7): p 0..1 → ilerleme (geri/elastik 1'i aşabilir; konum aşar, saydamlık kıstırılır).
   - GIRIS (11) / CIKIS (10): (ctx, e, k, u, r, j, n) — açık bir save içinde dönüşüm/saydamlık/kırpma/filtre kurar.
     k = {x, y, w, h} öğe kutusu, u = kısa kenarın %1'i, r = tohumlu rastgele (mulberry32), j/n = parça no/sayısı (dagilma).
   - KAMERA_STIL (7): (ctx, o) o = {p (sahne ilerlemesi), yt, w, h, u, r}. Film JSON'undaki KAMERA enumu değişmez.
   - GECIS (2): zoom, kaydir — (c, p, onceki, simdi) paket geçiş stilleriyle aynı imza. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvHareket) kok.SmcAvHareket = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const expoOut = p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const icDis = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  function sekme(p) {
    const n = 7.5625, d = 2.75;
    if (p < 1 / d) return n * p * p;
    if (p < 2 / d) { p -= 1.5 / d; return n * p * p + 0.75; }
    if (p < 2.5 / d) { p -= 2.25 / d; return n * p * p + 0.9375; }
    p -= 2.625 / d; return n * p * p + 0.984375;
  }
  const EGRI = Object.freeze({
    dogrusal: p => clamp(p, 0, 1),
    expoOut,
    icDis,
    geri: p => (p >= 1 ? 1 : 1 + 2.70158 * Math.pow(p - 1, 3) + 1.70158 * Math.pow(p - 1, 2)),
    elastik: p => (p <= 0 ? 0 : p >= 1 ? 1 : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
    sekme: p => (p >= 1 ? 1 : p <= 0 ? 0 : sekme(p)),
    basamak: p => (p <= 0 ? 0 : Math.min(1, Math.ceil(p * 4) / 4)),
  });

  /* yardımcılar: saydamlık çarpanı (0..1), kutu merkezinde ölçek/dönüş, kutu kırpması (f: görünen oran, sag: sağdan kalan) */
  const sa = (x, a) => { x.globalAlpha *= clamp(a, 0, 1); };
  function merkez(x, k, f) { const cx = k.x + k.w / 2, cy = k.y + k.h / 2; x.translate(cx, cy); f(); x.translate(-cx, -cy); }
  const olcek = (x, k, s) => merkez(x, k, () => { s = Math.max(0.01, s); x.scale(s, s); });
  function kirp(x, k, u, f, sag) {
    if (f >= 1) return; // giriş bitti / çıkış başlamadı: kutudan taşan gölge ve etiket kırpılmaz
    const pay = u * 0.6, W = k.w + 2 * pay, g = W * clamp(f, 0, 1);
    x.beginPath();
    x.rect(sag ? k.x - pay + W - g : k.x - pay, k.y - pay, g, k.h + 2 * pay);
    x.clip();
  }
  /* Süzgeçli her çizim, kırpma yoksa tuvalin tamamını ara katmana alır (1080x1920'de kare başına 200 ms'yi bulur). Öğe kutusuna,
     bulanıklığın yayıldığı 3b + kutu dışı etiket payıyla kırpılınca yalnız o bölge işlenir. */
  function bulanik(x, b, k, u) {
    if (!(b > 0.05 && 'filter' in x)) return;
    const pay = 3 * b + u * 9;
    x.beginPath(); x.rect(k.x - pay, k.y - pay, k.w + 2 * pay, k.h + 2 * pay); x.clip();
    x.filter = 'blur(' + b.toFixed(2) + 'px)';
  }

  const GIRIS = Object.freeze({
    solma(x, e) { sa(x, e); },
    yukselme(x, e, k, u) { sa(x, e); x.translate(0, (1 - e) * u * 6); },
    dusme(x, e, k, u) { sa(x, e); x.translate(0, -(1 - e) * u * 6); },
    soldan(x, e, k, u) { sa(x, e); x.translate(-(1 - e) * u * 12, 0); },
    sagdan(x, e, k, u) { sa(x, e); x.translate((1 - e) * u * 12, 0); },
    buyume(x, e, k) { sa(x, e * 1.5); olcek(x, k, 0.55 + 0.45 * e); },
    kuculme(x, e, k) { sa(x, e); olcek(x, k, 1.6 - 0.6 * e); },
    maske_silme(x, e, k, u) { kirp(x, k, u, e, false); },
    /* harf_harf: motor yazıda harf harf çizer; kutuda (kart/düğüm/çubuk) 6 adımlı soldan açılma */
    harf_harf(x, e, k, u) { kirp(x, k, u, Math.ceil(clamp(e, 0, 1) * 6) / 6, false); },
    donme(x, e, k, u, r) {
      const yon = r() < 0.5 ? -1 : 1;
      sa(x, e);
      merkez(x, k, () => { x.rotate(yon * (1 - e) * 0.45); const s = Math.max(0.01, 0.8 + 0.2 * e); x.scale(s, s); });
    },
    bulanik_netles(x, e, k, u) { sa(x, e); bulanik(x, (1 - clamp(e, 0, 1)) * u * 1.5, k, u); },
  });
  /* çıkışta içerik katmanının bulanıklığı (px): motor katmanı küçük tuvale çizip tek süzgeçle büyütür */
  const CIKIS_BULANIK = { bulaniklas: (q, u) => q * u * 1.5 };
  /* kutuya kırpan girişler: motor, kutunun dışındaki yazıyı (çubuk değeri, kategori) kırpmadan ayrı çizer */
  const GIRIS_KIRPAN = ['maske_silme', 'harf_harf'];
  const CIKIS = Object.freeze({
    solma(x, q) { sa(x, 1 - q); },
    yukari_cik(x, q, k, u) { sa(x, 1 - q); x.translate(0, -q * u * 10); },
    asagi_cik(x, q, k, u) { sa(x, 1 - q); x.translate(0, q * u * 10); },
    sola_kay(x, q, k, u) { sa(x, 1 - q); x.translate(-q * u * 16, 0); },
    saga_kay(x, q, k, u) { sa(x, 1 - q); x.translate(q * u * 16, 0); },
    buyuyerek(x, q, k) { sa(x, 1 - q); olcek(x, k, 1 + 0.35 * q); },
    kuculerek(x, q, k) { sa(x, 1 - q); olcek(x, k, 1 - 0.6 * q); },
    maske_kapan(x, q, k, u) { kirp(x, k, u, 1 - q, true); },
    /* dagilma: içerik n yatay şeride bölünür, her şerit tohumlu yönde kayarak söner */
    dagilma(x, q, k, u, r, j, n) {
      const dx = (r() - 0.5) * u * 24 * q, dy = (r() - 0.5) * u * 10 * q, sh = k.h / (n || 1);
      sa(x, 1 - q);
      x.translate(dx, dy);
      x.beginPath(); x.rect(k.x, k.y + sh * (j || 0), k.w, sh + 0.5); x.clip();
    },
    bulaniklas(x, q) { sa(x, 1 - q); }, // bulanıklık katmana bir kez uygulanır: CIKIS_BULANIK, motor bulanikKatman
  });
  const CIKIS_PARCA = Object.freeze({ dagilma: 5 });

  const KAMERA_STIL = Object.freeze({
    yaklas(x, o) { olcek(x, o, 1 + 0.08 * o.p); },
    uzaklas(x, o) { olcek(x, o, 1.08 - 0.08 * o.p); },
    yatay_kay(x, o) { x.translate((0.5 - o.p) * o.u * 5, 0); },
    dikey_kay(x, o) { x.translate(0, (0.5 - o.p) * o.u * 5); },
    nefes(x, o) { olcek(x, o, 1 + 0.025 * Math.sin(o.p * Math.PI * 2)); },
    egim(x, o) { merkez(x, o, () => { x.rotate((o.p - 0.5) * 0.035); x.scale(1.03, 1.03); }); },
    sars(x, o) {
      const d = 1 - expoOut(clamp(o.yt / 0.25, 0, 1)), s = 1 + 0.06 * d;
      x.translate((o.r() - 0.5) * o.u * 1.6 * d, (o.r() - 0.5) * o.u * 1.6 * d);
      olcek(x, o, s);
    },
  });

  const ortu = (x, renk, a, w, h) => { if (a <= 0) return; x.save(); x.globalAlpha = Math.min(1, a); x.fillStyle = renk; x.fillRect(0, 0, w, h); x.restore(); };
  const GECIS = Object.freeze({
    /* zoom: eski sahne büyüyerek zemine söner, yeni sahne %85'ten oturur */
    zoom(c, p, o, s) {
      const x = c.ctx, k = { x: 0, y: 0, w: c.w, h: c.h };
      if (p < 0.5) { const e = icDis(p * 2); x.save(); olcek(x, k, 1 + 0.4 * e); o(); x.restore(); ortu(x, c.P.zemin, e, c.w, c.h); }
      else { const e = icDis((p - 0.5) * 2); x.save(); olcek(x, k, 0.85 + 0.15 * e); s(); x.restore(); ortu(x, c.P.zemin, 1 - e, c.w, c.h); }
    },
    /* kaydir: yeni sahne sağdan eskinin üstüne kayar; eski sahne yavaş geri çekilir ve kararır */
    kaydir(c, p, o, s) {
      const x = c.ctx, e = icDis(p), w = c.w, h = c.h, kx = (1 - e) * w;
      x.save(); x.translate(-e * w * 0.3, 0); o(); x.restore();
      ortu(x, '#000000', 0.35 * e, w, h);
      x.save(); x.translate(kx, 0); s(); x.restore();
      if (kx > 0.5) { x.save(); x.globalAlpha = 0.25 * (1 - e); x.fillStyle = '#000000'; x.fillRect(kx - c.u * 2, 0, c.u * 2, h); x.restore(); }
    },
  });

  /* coz(hareket) → { girisAd, giris, kirpan, cikisAd, cikis, cikisParca, cikisBulanik, egriAd, egri, kameraAd, kamera, ritim } | null.
     Bilinmeyen değer yok sayılır; ritim 0.45–0.85'e kıstırılır. Geçerli alan yoksa null (motor bugünkü gibi çizer). */
  const al = (T, v) => (typeof v === 'string' && has(T, v) ? v : null);
  function coz(x) {
    if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
    const g = al(GIRIS, x.giris), ck = al(CIKIS, x.cikis), eg = al(EGRI, x.egri), ka = al(KAMERA_STIL, x.kamera_stil);
    const rt = typeof x.ritim === 'number' && isFinite(x.ritim) ? clamp(x.ritim, 0.45, 0.85) : null;
    if (!g && !ck && !eg && !ka && rt === null) return null;
    return {
      girisAd: g, giris: g ? GIRIS[g] : null, kirpan: GIRIS_KIRPAN.includes(g), cikisAd: ck, cikis: ck ? CIKIS[ck] : null, cikisParca: (ck && CIKIS_PARCA[ck]) || 1, cikisBulanik: (ck && CIKIS_BULANIK[ck]) || null,
      egriAd: eg, egri: eg ? EGRI[eg] : null, kameraAd: ka, kamera: ka ? KAMERA_STIL[ka] : null, ritim: rt,
    };
  }

  return Object.freeze({
    EGRI, GIRIS, CIKIS, KAMERA_STIL, GECIS, coz,
    EGRILER: Object.keys(EGRI), GIRISLER: Object.keys(GIRIS), CIKISLAR: Object.keys(CIKIS),
    KAMERA_STILLERI: Object.keys(KAMERA_STIL), GECISLER: Object.keys(GECIS),
  });
});
