/* aivideo-gorsel-dil.js — SmcAvGorselDil: AI Video F11b görsel dil (yön kartı) kataloğunun istemci kopyası.
   Yalnız {kod, ad_tr, ad_en, hareket, palet_varyant, tarz_uyum}; istem metni istemciye gitmez. Kaynak: sunucudaki görsel dil kataloğu
   (eşlik testi: aivideo-gorsel-dil.test.mjs › "worker ve istemci kart listeleri eşit"). Kartı sunucu seçer (plan yanıtı gorsel_dil);
   kompozitör ve motor kartı standart filmde uygular (paket, eğri ailesi, palet varyantı, arka plan dokusu).
   Klasik <script defer>; tek genel ad window.SmcAvGorselDil; Node'da module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvGorselDil) kok.SmcAvGorselDil = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const k = (kod, ad_tr, ad_en, hareket, palet_varyant, tarz_uyum) =>
    Object.freeze({ kod, ad_tr, ad_en, hareket, palet_varyant: Object.freeze(palet_varyant), tarz_uyum: Object.freeze(tarz_uyum) });

  const KARTLAR = Object.freeze([
    k('hy', 'Hareketli Yazı', 'Kinetic Type', 'keskin', { kontrast: 10 }, ['kinetik', 'brutal', 'neon']),
    k('im', 'İzometrik', 'Isometric', 'keskin', { bg_L: 6, kontrast: -5 }, ['kurumsal', 'veri', 'minimal']),
    k('kk', 'Kâğıt Kesik', 'Paper Cut', 'yayli', { bg_L: 8, vurgu_S: -10 }, ['organik', 'pop', 'editoryal']),
    k('ic', 'İnce Çizgi', 'Line Art', 'akiskan', { bg_L: 10, vurgu_S: -5 }, ['minimal', 'editoryal', 'kurumsal']),
    k('vr', 'Veri Grafiği', 'Data Graphic', 'akiskan', { vurgu_S: 10 }, ['veri', 'kurumsal', 'editoryal']),
    k('kl', 'Kolaj', 'Collage', 'keskin', { bg_hue: 5, vurgu_S: 5 }, ['pop', 'retro', 'editoryal']),
    k('ec', 'El Çizimi', 'Hand Drawn', 'akiskan', { vurgu_S: 15, bg_L: 4 }, ['organik', 'pop', 'minimal']),
    k('ub', 'Sahte-3B', 'Faux 3D', 'yayli', { kontrast: 5, vurgu_S: 5 }, ['pop', 'kurumsal', 'sinematik']),
    k('gb', 'Geometrik / Bauhaus', 'Geometric / Bauhaus', 'keskin', { kontrast: 15, vurgu_S: 10 }, ['kurumsal', 'brutal', 'minimal']),
    k('rg', 'Retro / Grain', 'Retro / Grain', 'yayli', { bg_hue: 8, kontrast: -10 }, ['retro', 'pop', 'organik']),
    k('fm', 'Fotoğraf-Maskeli Şekiller', 'Masked Shapes', 'akiskan', { bg_L: -10, vurgu_S: 5 }, ['editoryal', 'sinematik', 'minimal']),
    k('ng', 'Neon / Gece', 'Neon / Night', 'akiskan', { bg_L: -40, vurgu_S: 15 }, ['neon', 'sinematik', 'kinetik']),
  ]);
  const KOD = Object.freeze(KARTLAR.map(x => x.kod));
  const IDX = new Map(KARTLAR.map(x => [x.kod, x]));
  /* bul(kod) → kart | null */
  const bul = kod => (typeof kod === 'string' && IDX.get(kod)) || null;

  /* Arka plan doku türü (plan §1.5): grain, izgara, cizgi, vinyet ya da duz; kartsız null. */
  const DOKU = Object.freeze({ rg: 'grain', kl: 'grain', im: 'izgara', ic: 'cizgi', ec: 'cizgi', ng: 'vinyet', gb: 'duz', hy: 'duz' });
  const doku = kod => (bul(kod) ? DOKU[kod] || 'duz' : null);

  return Object.freeze({ KARTLAR, KOD, bul, doku });
});
