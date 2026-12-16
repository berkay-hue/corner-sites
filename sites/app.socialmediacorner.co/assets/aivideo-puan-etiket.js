/* aivideo-puan-etiket.js — SmcAvPuanEtiket: AI Video F13 puanlama etiketlerinin istemci kopyası.
   {kod, hedef, yon, ad_tr, ad_en}. Kaynak: form-worker/src/aivideo-puan-etiket.js (kod/hedef/yön sırası birebir; eşlik testi
   aivideo-puan.test.mjs › "worker ve istemci etiket listeleri eşit"). Sunucu bilinmeyen ya da hedefe uymayan kodu 400 ile reddeder.
   Klasik <script defer>; tek genel ad window.SmcAvPuanEtiket; Node'da module.exports. */
(function (kok, kur) {
  'use strict';
  const api = kur();
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvPuanEtiket) kok.SmcAvPuanEtiket = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const HEDEF = Object.freeze(['istem', 'film', 'sahne']);
  const FS = ['film', 'sahne'];
  const e = (kod, hedef, yon, ad_tr, ad_en) => Object.freeze({ kod, hedef: Object.freeze(hedef.slice()), yon, ad_tr, ad_en });

  const ETIKETLER = Object.freeze([
    e('renk_guzel', FS, 'arti', 'Renkler güzel', 'Great colors'),
    e('hareket_iyi', FS, 'arti', 'Hareket iyi', 'Good motion'),
    e('metin_net', FS, 'arti', 'Metin net', 'Clear text'),
    e('sekil_guzel', FS, 'arti', 'Şekiller güzel', 'Nice shapes'),
    e('fikir_yaratici', FS, 'arti', 'Fikir yaratıcı', 'Creative idea'),
    e('mesaj_guclu', FS, 'arti', 'Mesaj güçlü', 'Strong message'),
    e('metin_binmis', FS, 'eksi', 'Metinler üst üste', 'Overlapping text'),
    e('metin_kucuk', FS, 'eksi', 'Metin çok küçük', 'Text too small'),
    e('sekil_kaba', FS, 'eksi', 'Şekiller kaba', 'Crude shapes'),
    e('bos_kare', FS, 'eksi', 'Boş kare', 'Empty frame'),
    e('renk_kotu', FS, 'eksi', 'Renkler kötü', 'Bad colors'),
    e('hareket_kotu', FS, 'eksi', 'Hareket kötü', 'Bad motion'),
    e('mesaj_eksik', FS, 'eksi', 'Mesaj eksik', 'Message missing'),
    e('konu_disi', FS, 'eksi', 'Konu dışı', 'Off topic'),
    e('tekrar_eden', FS, 'eksi', 'Tekrar ediyor', 'Repetitive'),
    e('sure_uyumsuz', ['film'], 'eksi', 'Süre uyumsuz', 'Wrong pacing'),
    e('brif_iyi', ['istem'], 'arti', 'Brif iyi', 'Good brief'),
    e('kitle_dogru', ['istem'], 'arti', 'Kitle doğru', 'Right audience'),
    e('kitle_yanlis', ['istem'], 'eksi', 'Kitle yanlış', 'Wrong audience'),
    e('eksik_bilgi', ['istem'], 'eksi', 'Bilgi eksik', 'Missing info'),
    e('gereksiz_ekleme', ['istem'], 'eksi', 'Gereksiz ekleme', 'Unneeded additions'),
    e('ton_yanlis', ['istem'], 'eksi', 'Ton yanlış', 'Wrong tone'),
  ]);
  const KOD = Object.freeze(ETIKETLER.map(x => x.kod));
  const IDX = new Map(ETIKETLER.map(x => [x.kod, x]));
  /* bul(kod) → etiket | null */
  const bul = kod => (typeof kod === 'string' && IDX.get(kod)) || null;
  /* hedefIcin(hedef) → o hedefte seçilebilen etiketler (olumlular önce, katalog sırası) */
  const hedefIcin = hedef => ETIKETLER.filter(x => x.hedef.includes(hedef)).sort((a, b) => (a.yon === b.yon ? 0 : a.yon === 'arti' ? -1 : 1));
  /* ad(kod, dil) → görünen ad; bilinmeyen kod kendisi */
  const ad = (kod, dil) => { const x = bul(kod); return x ? (dil === 'en' ? x.ad_en : x.ad_tr) : String(kod); };

  return Object.freeze({ HEDEF, ETIKETLER, KOD, bul, hedefIcin, ad, ETIKET_MAX: 6, NOT_MAX: 280 });
});
