/* aivideo-viral-puan.js — SmcAvViralPuan: AI Video F18-4 viral puanı (DENEYSEL). global SmcAvViralPuan; Node'da module.exports.
   Plan ~/smc-ai-video/F18-VIRAL-PLAN.md §1.2, A4, §3.2 F18-4.
   - K1–K12: belirlenimli sinyaller, yalnız plan/sahne verisinden burada hesaplanır (ağ yok). Ölçülemeyen sinyal
     { puan:null, durum:'olculemedi' } döner ve ağırlıklı ortalamadan düşer.
   - L1–L7: Sonnet hakemi, POST /gen/aivideo { mod:"viralpuan", ... } (sunucu form-worker/src/aivideo-viral-puan.js; hak
     harcamaz, günlük USD tavanına sayılır). Alınamazsa L "ölçülemedi", puan yalnız K'dan.
   - viral = 0,55×K + 0,45×L (ikisi de 0–100). Ağırlık/eşik/sürüm SABIT'te: sunucudaki form-worker/src/aivideo-viral-puan-sabit.js'in
     birebir kopyası (eşlik testi aivideo-f18-4-viralpuan.test.mjs › "sunucu ve istemci sabitleri eşit").
   - Arayüz: "deneysel" rozet + en düşük 3 sinyal ("Düzelt") + puan < 50 ise kartın içinde, rozetin altında kit uyarısı (engellemediği hemen alttaki açıklamada yazılı)
     (UX bölüm 11 B14-4: aynı bilgi Paylaş kartının üstünde ikinci kez yazılmaz). Ölçülemeyen sinyaller insan diliyle, kapalı bir
     "Ölçülemeyen sinyaller" açılır bölümünde listelenir; K/L kodları yalnız orada, ck-durum__kod satırında görünür (B14-1, O12).
     Düğmeler SMC btn sisteminde (btn btn-cizgi btn-kucuk; B14-3).
     Yalnız viral kipte (film.kip === 'viral') ve AIVIDEO_F18 'viral' bayrağı kullanıcıya açıkken (quota.aivideo_kredi.viral) görünür.
   - Puan bir tahmindir, garanti değildir; metinlerde viral olma vaadi yoktur. DOM yalnız createElement/textContent. */
(function (kok, kur) {
  'use strict';
  var api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvViralPuan) kok.SmcAvViralPuan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';
  var dond = function (o) { return Object.freeze(o); };
  var kok0 = kok; /* bagla içindeki kart değişkeni 'kok' genel nesneyi gölgeler; SmcAvBrif çağrı anında buradan okunur */
  /* ---- sunucu sabitlerinin kopyası (aivideo-viral-puan-sabit.js) ---- */
  var SABIT = dond({
    VIRAL_SURUM: 'vp1',
    K_ORAN: 0.55, L_ORAN: 0.45,
    AGIRLIK_K: dond({ K1: 2, K2: 1, K3: 1, K4: 1, K5: 1, K6: 1, K7: 1, K8: 1, K9: 1, K10: 1, K11: 1, K12: 1 }),
    AGIRLIK_L: dond({ L1: 2, L2: 1, L3: 2, L4: 1, L5: 1, L6: 1, L7: 1 }),
    ESIK: dond({ kanca_sn: 3, kesme_min: 1.5, kesme_max: 3, kesme_tek: 4, jaccard: 0.6, kelime_sn: 3, logo_sn: 1, kanca_benzer: 0.7, gecmis: 10, gecmis_min: 3, uyari: 50, en_dusuk: 3 }),
    SURE_BANDI: dond({ instagram: dond([15, 30]), tiktok: dond([15, 30]), youtube: dond([15, 35]), linkedin: dond([20, 45]) }),
  });
  var ESIK = SABIT.ESIK;
  var K_KOD = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9', 'K10', 'K11', 'K12'];
  var L_KOD = ['L1', 'L2', 'L3', 'L4', 'L5', 'L6', 'L7'];
  /* aivideo-ses.js ile aynı: whoosh geçişleri (WHOOSH anahtarları) ve vurgu (hit) efektleri */
  var WHOOSH = ['flash', 'flip', 'flood', 'iris', 'whip', 'push'];
  var VURGU = ['sarkac', 'spot', 'uc_adim', 'kapanis_hapi', 'parcacik', 'maske', 'sayac', 'halka'];

  var METIN = {
    tr: {
      rozet: function (n) { return 'Viral potansiyeli (deneysel): ' + n + '/100 — tahmindir, garanti değildir'; },
      baslik: 'Viral potansiyeli (deneysel)',
      aciklama: 'Plan ve sahne verisinden hesaplanan bir tahmindir; gerçek erişimi garanti etmez. Yayınlamayı engellemez.',
      yok: 'Henüz hesaplanmadı.',
      enDusuk: 'En zayıf 3 sinyal',
      olcmeyen: function (n) { return 'Ölçülemeyen sinyaller (' + n + ')'; },
      olcmeyenNot: 'Bu sinyaller için yeterli veri yok (ör. seslendirme kapalı, ilk sahnede klip yok ya da henüz yeterince video yapmadın). Puana katılmaz, puanı düşürmez.',
      lGrup: function (n) { return 'Yapay zekâ değerlendirmesi (' + n + ' sinyal)'; },
      kodlar: 'Sinyal kodları: ',
      duzelt: 'Düzelt',
      lYukleniyor: 'Yapay zekâ değerlendirmesi alınıyor…',
      lYok: 'Yapay zekâ değerlendirmesi şu an alınamadı; puan yalnız plan ve sahne verisinden hesaplandı.',
      lKapali: 'Puan yalnız plan ve sahne verisinden hesaplandı; yapay zekâ değerlendirmesi kullanılmadı.',
      lYenile: 'Değerlendirmeyi yenile',
      lNot: 'Yapay zekâ puanları son değerlendirmeye göre; hak harcamaz.',
      uyari: function () { return 'Tahmini puan düşük. En zayıf sinyallerden başlayabilirsin.'; },
      talimatYazildi: 'Öneri "AI ile düzelt" talimatına yazıldı. Göndermek için düğmeye bas (hak harcar).',
      kisaltildi: 'Sahne kısaltıldı.',
      kisaltilamadi: 'Sahne daha fazla kısaltılamıyor; ekran yazısını kısalt.',
      kancaDegisti: 'B kancası açılışa alındı.',
      kancaGeri: 'A kancası geri alındı.',
      ad: {
        K1: 'Kanca ilk 3 sn’de', K2: 'Her sahnede hareket', K3: 'Kesme temposu', K4: 'Seslendirme ve ses efekti',
        K5: 'Ekran yazısı seslendirmeden farklı', K6: 'Okuma hızı (≤3 kelime/sn)', K7: 'Platform süre aralığı', K8: 'Kısa kapanış',
        K9: 'İlk sahnede insan', K10: 'Kanca özgünlüğü', K11: 'Hashtag ve etkileşim yemi', K12: 'Karusel (videoda yok)',
        L1: 'Kanca netliği', L2: 'Vaat = karşılık', L3: 'Gönderilebilirlik', L4: 'Kaydedilebilirlik', L5: 'Tek fikir',
        L6: 'Niş netliği', L7: 'Yorum potansiyeli' },
      talimat: {
        K1: 'Açılış sahnesine izleyiciyi durduracak kısa bir kanca yaz.',
        K5: 'Ekran yazılarını seslendirmeyi tekrar etmeyen kısa anahtar sözcüklere indir.',
        K7u: 'Videoyu kısalt: sahne sayısını azalt ya da metinleri sadeleştir.',
        K7k: 'Videoyu biraz uzat: ana fikri destekleyen bir sahne ekle.',
        K10: 'Açılış kancasını önceki videolarından farklı bir açıyla yeniden yaz.',
      },
    },
    en: {
      rozet: function (n) { return 'Viral potential (experimental): ' + n + '/100 — an estimate, not a guarantee'; },
      baslik: 'Viral potential (experimental)',
      aciklama: 'An estimate computed from the plan and scene data; it does not guarantee real reach. It never blocks publishing.',
      yok: 'Not calculated yet.',
      enDusuk: 'Weakest 3 signals',
      olcmeyen: function (n) { return 'Signals not measured (' + n + ')'; },
      olcmeyenNot: 'There isn’t enough data for these signals (e.g. voiceover is off, no clip in the first scene, or not enough earlier videos yet). They’re left out of the score and don’t lower it.',
      lGrup: function (n) { return 'AI review (' + n + ' signals)'; },
      kodlar: 'Signal codes: ',
      duzelt: 'Fix',
      lYukleniyor: 'Getting the AI review…',
      lYok: 'The AI review isn’t available right now; the score uses only the plan and scene data.',
      lKapali: 'The score uses only the plan and scene data; no AI review was used.',
      lYenile: 'Refresh review',
      lNot: 'AI scores reflect the latest review; no credit is used.',
      uyari: function () { return 'The estimated score is low. Start with the weakest signals.'; },
      talimatYazildi: 'The suggestion was written into the "Revise with AI" instruction. Press the button to send it (uses a credit).',
      kisaltildi: 'Scene shortened.',
      kisaltilamadi: 'This scene can’t get shorter; shorten its on-screen text.',
      kancaDegisti: 'Hook B moved to the opening.',
      kancaGeri: 'Hook A restored.',
      ad: {
        K1: 'Hook in the first 3 s', K2: 'Motion in every scene', K3: 'Cut pace', K4: 'Voiceover and sound effects',
        K5: 'On-screen text differs from voiceover', K6: 'Reading pace (≤3 words/s)', K7: 'Platform length range', K8: 'Short ending',
        K9: 'Person in the first scene', K10: 'Hook originality', K11: 'Hashtags and engagement bait', K12: 'Carousel (n/a for video)',
        L1: 'Hook clarity', L2: 'Promise = payoff', L3: 'Shareability', L4: 'Saveability', L5: 'Single idea',
        L6: 'Niche clarity', L7: 'Comment potential' },
      talimat: {
        K1: 'Write a short hook in the opening scene that makes viewers stop scrolling.',
        K5: 'Cut the on-screen text to short keywords that do not repeat the voiceover.',
        K7u: 'Make the video shorter: fewer scenes or simpler text.',
        K7k: 'Make the video a little longer: add a scene that supports the main idea.',
        K10: 'Rewrite the opening hook from an angle different from your previous videos.',
      },
    },
  };

  /* ---- saf yardımcılar ---- */
  function sayi(x, y) { return typeof x === 'number' && isFinite(x) ? x : y; }
  function sahneSn(s, bpm) { return Math.max(1, Math.round(sayi(s && s.vurus, 4))) * 60 / Math.max(1, sayi(bpm, 120)); }
  function sahneMetni(s) {
    if (!s || typeof s !== 'object') return '';
    var L = Array.isArray(s.satirlar) ? s.satirlar : [];
    return L.map(function (x) { return String(x == null ? '' : x); }).join(' ').replace(/\s+/g, ' ').trim();
  }
  function kelimeler(t) {
    var m = String(t || '').toLocaleLowerCase('tr').match(/[\p{L}\p{N}]+/gu);
    return m || [];
  }
  /* jaccard(a, b) → kelime kümeleri benzerliği 0–1 (ikisi de boşsa 0) */
  function jaccard(a, b) {
    var A = new Set(kelimeler(a)), B = new Set(kelimeler(b));
    if (!A.size && !B.size) return 0;
    var k = 0; A.forEach(function (x) { if (B.has(x)) k++; });
    return k / (A.size + B.size - k);
  }
  /* logoSon(sonSahneSn, viral) → kapanış logosunun süresi (aivideo-disa.js logoSonAralik ile aynı formül) */
  function logoSon(ss, viral) {
    var ust = viral ? 1.0 : 1.5;
    return ss >= 1.6 ? Math.min(ust, ss - 1.0) : Math.min(ust, Math.max(0.6, ss * 0.4));
  }
  function oran(n, top) { return top ? Math.round(n / top * 100) : null; }
  function olcu(kod, puan, eylem) { return { kod: kod, puan: puan, eylem: eylem || null }; }
  function olcmez(kod) { return { kod: kod, puan: null, durum: 'olculemedi', eylem: null }; }
  function hashtagSay(film) {
    var set = new Set();
    (Array.isArray(film.etiketler) ? film.etiketler : []).forEach(function (e) {
      var t = String(e == null ? '' : e).replace(/^#/, '').trim().toLocaleLowerCase('tr'); if (t) set.add(t);
    });
    var m = String(film.aciklama || '').match(/#[\p{L}\p{N}_]+/gu) || [];
    m.forEach(function (x) { set.add(x.slice(1).toLocaleLowerCase('tr')); });
    return set.size;
  }

  /* kHesapla(film, ctx) → [{kod, puan 0–100 | null, durum?:'olculemedi', eylem}] (K1–K12 sırasıyla)
     ctx: { platform ('instagram' varsayılan), tts: bool|null (null: seslendirme modülü yok), konusma: [string|null] (sahne başına
     seslendirme metni; null → sahne yazısı okunur), kisi0: bool|null (ilk sahne klibinde insan; klip yoksa null), gecmis: [kanca metni]
     (önceki videoların açılışları, en çok 10), logo: bool, PL: SmcAvPlatform (hashtag tavanı + yemBul), enAzVurus: fn(s,bpm) } */
  function kHesapla(film, ctx) {
    ctx = ctx || {};
    var ss = film && Array.isArray(film.sahneler) ? film.sahneler.filter(function (s) { return s && typeof s === 'object'; }) : [];
    if (!ss.length) return K_KOD.map(olcmez);
    var bpm = sayi(film.bpm, 120), sn = ss.map(function (s) { return sahneSn(s, bpm); });
    var top = sn.reduce(function (a, b) { return a + b; }, 0), n = ss.length, r = [];
    var platform = SABIT.SURE_BANDI[ctx.platform] ? ctx.platform : 'instagram';
    var kanca = sahneMetni(ss[0]);
    /* K1: ilk sahnede metin var ve ≤3 sn görünür */
    r.push(olcu('K1', !kanca ? 0 : sn[0] <= ESIK.kanca_sn ? 100 : 50,
      !kanca ? { tur: 'talimat', metin: 'K1' } : sn[0] > ESIK.kanca_sn ? { tur: 'kisalt', sahne: 0, sn: ESIK.kanca_sn } : null));
    /* K2: hareket paketi (hareket), kamera hareketi, özel sahne ya da klip → hareketli */
    var durgun = -1, hk = 0;
    ss.forEach(function (s, i) {
      var h = (typeof s.hareket === 'string' && s.hareket) || (s.kamera && s.kamera !== 'sabit') || s.tur === 'ozel' || (typeof s.klip === 'string' && s.klip);
      if (h) hk++; else if (durgun < 0) durgun = i;
    });
    r.push(olcu('K2', oran(hk, n), durgun >= 0 ? { tur: 'sahne', sahne: durgun } : null));
    /* K3: ortalama kesme 1,5–3 sn (+50), hiçbir sahne > 4 sn değil (+50) */
    var ort = top / n, uzun = -1, enUzun = 0;
    sn.forEach(function (x, i) { if (x > ESIK.kesme_tek && x > enUzun) { enUzun = x; uzun = i; } });
    r.push(olcu('K3', (ort >= ESIK.kesme_min && ort <= ESIK.kesme_max ? 50 : 0) + (uzun < 0 ? 50 : 0),
      uzun >= 0 ? { tur: 'kisalt', sahne: uzun, sn: ESIK.kesme_max } : null));
    /* K4: seslendirme (+50) + ses efekti (+50: whoosh geçişi, vurgu efekti ya da tepe bölümü); müzik yok (karar 32) */
    var sfx = ss.some(function (s, i) {
      return (i > 0 && WHOOSH.indexOf(s.gecis) >= 0) || VURGU.indexOf(s.efekt) >= 0 || s.bolum === 'peak';
    });
    if (ctx.tts === true || ctx.tts === false) {
      r.push(olcu('K4', (ctx.tts ? 50 : 0) + (sfx ? 50 : 0), !ctx.tts ? { tur: 'bolum', id: 'av-film-b' } : !sfx ? { tur: 'sahne', sahne: n > 1 ? 1 : 0 } : null));
    } else r.push(olcmez('K4'));
    /* K5: seslendirme varsa ekran yazısı ile konuşma Jaccard < 0,6 olan sahnelerin payı (konuşma yoksa sahne yazısı okunur) */
    if (ctx.tts === true) {
      var kon = Array.isArray(ctx.konusma) ? ctx.konusma : [], fark = 0;
      ss.forEach(function (s, i) {
        var e = sahneMetni(s), k = typeof kon[i] === 'string' && kon[i].trim() ? kon[i] : e;
        if (jaccard(e, k) < ESIK.jaccard) fark++;
      });
      r.push(olcu('K5', oran(fark, n), fark < n ? { tur: 'talimat', metin: 'K5' } : null));
    } else r.push(olcmez('K5'));
    /* K6: ekran yazısı ≤ 3 kelime/sn olan sahnelerin payı */
    var hizli = -1, hizliOran = 0, yavas = 0;
    ss.forEach(function (s, i) {
      var h = kelimeler(sahneMetni(s)).length / sn[i];
      if (h <= ESIK.kelime_sn) yavas++; else if (h > hizliOran) { hizliOran = h; hizli = i; }
    });
    r.push(olcu('K6', oran(yavas, n), hizli >= 0 ? { tur: 'sahne', sahne: hizli } : null));
    /* K7: platform süre bandı; dışında her saniye −10 */
    var bant = SABIT.SURE_BANDI[platform], sapma = top < bant[0] ? bant[0] - top : top > bant[1] ? top - bant[1] : 0;
    r.push(olcu('K7', Math.max(0, Math.round(100 - 10 * sapma)), sapma ? { tur: 'talimat', metin: top > bant[1] ? 'K7u' : 'K7k' } : null));
    /* K8: kapanış logosu ≤ 1 sn (+50) ve son sahne kısa (≤ 3 sn, +50) */
    var son = sn[n - 1], lg = ctx.logo === false ? 0 : logoSon(son, film.kip === 'viral');
    r.push(olcu('K8', (lg <= ESIK.logo_sn + 1e-9 ? 50 : 0) + (son <= ESIK.kesme_max ? 50 : 0),
      son > ESIK.kesme_max ? { tur: 'kisalt', sahne: n - 1, sn: ESIK.kesme_max } : null));
    /* K9: ilk sahne klibinde insan (Pexels etiketi); klip yoksa ölçülemedi */
    if (ctx.kisi0 === true || ctx.kisi0 === false) r.push(olcu('K9', ctx.kisi0 ? 100 : 0, ctx.kisi0 ? null : { tur: 'sahne', sahne: 0 }));
    else r.push(olcmez('K9'));
    /* K10: kancanın son 10 videoya benzerliği < 0,7; geçmiş < 3 → ölçülemedi */
    var g = (Array.isArray(ctx.gecmis) ? ctx.gecmis : []).filter(function (x) { return typeof x === 'string' && x.trim(); }).slice(0, ESIK.gecmis);
    if (g.length >= ESIK.gecmis_min && kanca) {
      var enB = 0; g.forEach(function (x) { enB = Math.max(enB, jaccard(kanca, x)); });
      r.push(olcu('K10', enB < ESIK.kanca_benzer ? 100 : 0, enB < ESIK.kanca_benzer ? null : { tur: 'kanca', metin: 'K10' }));
    } else r.push(olcmez('K10'));
    /* K11: hashtag tavanı + etkileşim yemi yok; açıklama/etiket yoksa ölçülemedi */
    var PL = ctx.PL || (kok && kok.SmcAvPlatform) || null;
    var ac = typeof film.aciklama === 'string' ? film.aciklama : '';
    if (PL && PL.TABLO && (ac.trim() || (Array.isArray(film.etiketler) && film.etiketler.length))) {
      var tavan = PL.TABLO[platform].hashtag_max, ht = hashtagSay(film), yem = typeof PL.yemBul === 'function' ? PL.yemBul(ac).length : 0;
      r.push(olcu('K11', yem ? 0 : ht > tavan ? 25 : 100, yem || ht > tavan ? { tur: 'bolum', id: 'av-paylas' } : null));
    } else r.push(olcmez('K11'));
    /* K12: yalnız karusel; video için uygulanmaz */
    r.push(olcmez('K12'));
    return r;
  }

  /* lListe(olcutler) → [{kod, puan 0–100 | null, ham 1–5, gerekce, oneri, durum?}] (L1–L7) */
  function lListe(olcutler) {
    return L_KOD.map(function (k) {
      var x = olcutler && olcutler[k], p = x && Number(x.puan);
      if (!x || !isFinite(p)) return olcmez(k);
      p = Math.min(5, Math.max(1, Math.round(p)));
      return { kod: k, ham: p, puan: Math.round((p - 1) / 4 * 100), gerekce: String(x.gerekce || ''), oneri: String(x.oneri || ''),
        eylem: x.oneri ? { tur: k === 'L1' ? 'kanca' : 'talimat', oneri: String(x.oneri) } : (k === 'L1' ? { tur: 'kanca' } : null) };
    });
  }
  function agirlikli(liste, W) {
    var pay = 0, payda = 0;
    liste.forEach(function (x) { if (x && typeof x.puan === 'number' && W[x.kod]) { pay += W[x.kod] * x.puan; payda += W[x.kod]; } });
    return payda ? Math.round(pay / payda) : null;
  }
  function kPuan(K) { return agirlikli(K, SABIT.AGIRLIK_K); }
  function lPuan(L) { return agirlikli(L, SABIT.AGIRLIK_L); }
  /* birlestir(k, l) → 0,55×K + 0,45×L; biri yoksa öteki; ikisi de yoksa null */
  function birlestir(k, l) {
    if (k == null && l == null) return null;
    if (l == null) return k;
    if (k == null) return l;
    return Math.round(SABIT.K_ORAN * k + SABIT.L_ORAN * l);
  }
  /* enDusuk(K, L) → ölçülen sinyallerden en düşük 3'ü (eşitlikte ağırlığı büyük olan önce) */
  function enDusuk(K, L) {
    var W = function (x) { return SABIT.AGIRLIK_K[x.kod] || SABIT.AGIRLIK_L[x.kod] || 0; };
    return K.concat(L || []).filter(function (x) { return typeof x.puan === 'number' && x.puan < 100; })
      .sort(function (a, b) { return a.puan - b.puan || W(b) - W(a); }).slice(0, ESIK.en_dusuk);
  }
  /* hesapla(film, ctx, olcutler) → { k, l, puan, K, L, dusuk, uyari } */
  function hesapla(film, ctx, olcutler) {
    var K = kHesapla(film, ctx), L = olcutler ? lListe(olcutler) : L_KOD.map(olcmez), k = kPuan(K), l = lPuan(L), p = birlestir(k, l);
    return { k: k, l: l, puan: p, K: K, L: L, dusuk: enDusuk(K, L), uyari: p != null && p < ESIK.uyari };
  }
  /* olcmeyenler(r, en, lDis) → { say, satirlar: [insan dilinde ad], kodlar: [K/L kodu] } (UX bölüm 11 B14-1). Yalnız gösterim: puan hesabı
     aynı kalır. K12 (karusel) videoda hiç uygulanmadığı için listelenmez; L1–L7'nin hepsi ölçülemediyse tek satırda toplanır.
     lDis: yapay zekâ değerlendirmesi alınıyor / alınamadı / kullanılmadı → L listeye girmez (nedeni durum satırı söyler; "yeterli
     veri yok" açıklaması L için yanlış olurdu, sayı da sonuç gelince zıplamaz). Kodlar yalnız ck-durum__kod satırına gider. */
  var UYGULANMAZ = ['K12'];
  function olcmeyenler(r, en, lDis) {
    var M = METIN[en ? 'en' : 'tr'], x = r || {}, f = function (y) { return y && y.durum === 'olculemedi' && UYGULANMAZ.indexOf(y.kod) < 0; };
    var K = (x.K || []).filter(f), L = lDis ? [] : (x.L || []).filter(f), satir = K.map(function (y) { return M.ad[y.kod]; });
    if (L.length && L.length === L_KOD.length) satir.push(M.lGrup(L.length));
    else L.forEach(function (y) { satir.push(M.ad[y.kod]); });
    return { say: K.length + L.length, satirlar: satir, kodlar: K.concat(L).map(function (y) { return y.kod; }) };
  }
  /* gorunur(film, quota, VRM) → viral filmde ve viral bayrağı açıkken (kipGoster) true */
  function gorunur(film, q, VRM) {
    return !!(film && film.kip === 'viral' && VRM && typeof VRM.kipGoster === 'function' && VRM.kipGoster(q));
  }
  /* istekGovde(film, ctx, en) → POST /gen/aivideo gövdesi (mod viralpuan) */
  function istekGovde(film, ctx, en) {
    var kon = ctx && Array.isArray(ctx.konusma) ? ctx.konusma : [];
    var ss = (film.sahneler || []).slice(0, 12).map(function (s, i) {
      var o = { metin: sahneMetni(s).slice(0, 200) };
      if (ctx && ctx.tts === true && typeof kon[i] === 'string' && kon[i].trim()) o.konusma = kon[i].slice(0, 300);
      return o;
    });
    var b = { mod: 'viralpuan', dil: film.dil === 'en' ? 'en' : 'tr', aciklama_dili: en ? 'en' : 'tr',
      platform: SABIT.SURE_BANDI[ctx && ctx.platform] ? ctx.platform : 'instagram', konu: String(film.baslik || '').slice(0, 200), sahneler: ss };
    if (typeof film.aciklama === 'string' && film.aciklama.trim()) b.aciklama = film.aciklama.slice(0, 1000);
    return b;
  }

  /* bagla(o) → { kok, tazele(), kapat() } — düzenleyici paneli. o: { w, d, EN, film: fn, ctx: fn → ctx (Promise de olabilir),
     VRM, api, jeton: fn, aiAcik: fn, S (sema; enAzVurus), yenile: fn (sahne listesi + degisti), sahne: fn(i), bolum: fn(id),
     talimat: fn → <textarea>, duyur: fn }. B14-4: düşük puan uyarısı yalnız bu kartta (Paylaş kartına dokunulmaz). Uyarı kutusu
     SmcAvBrif.durum sözleşmesiyle kurulur (yüklü değilse aynı kit yapısı burada): kutuya rol verilmez, gizliden görünüre geçince
     metin bir kez duyur() ile okunur. */
  function bagla(o) {
    var d = o.d, w = o.w, M = METIN[o.EN ? 'en' : 'tr'];
    var el = function (ad, sinif, yazi) { var e = d.createElement(ad); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; };
    var kok = el('section', 'ck-kart av-kart av-viral-puan'); kok.id = 'av-vp-b'; kok.hidden = true;
    var h = el('h2', 'av-baslik', M.baslik); h.id = 'h-av-vp'; kok.setAttribute('aria-labelledby', h.id); kok.appendChild(h);
    var rozet = el('span', 'rozet rozet-uyari', M.yok); rozet.setAttribute('aria-live', 'polite');
    var rp = el('p', 'av-yazi'); rp.appendChild(rozet); kok.appendChild(rp);
    var uyari = el('div', 'ck-uyari ck-uyari--uyari av-durum av-vp-uyari'); uyari.id = 'av-vp-uyari'; uyari.hidden = true; kok.appendChild(uyari);
    kok.appendChild(el('p', 'ipucu', M.aciklama));
    var dh = el('h3', 'av-alt-baslik', M.enDusuk); kok.appendChild(dh);
    var liste = el('ul', 'av-kalite-liste'); kok.appendChild(liste);
    var lDurum = el('p', 'ince'); kok.appendChild(lDurum);
    var oy = el('details', 'st-acilir av-vp-olcmeyen'), oyB = el('summary', null), oyL = el('ul', 'av-vp-olcmeyen-liste'), oyK = el('p', 'ck-durum__kod');
    oy.hidden = true; oy.appendChild(oyB); oy.appendChild(el('p', 'ipucu', M.olcmeyenNot)); oy.appendChild(oyL); oy.appendChild(oyK); kok.appendChild(oy);
    var e = el('div', 'av-eylem'), yen = el('button', 'btn btn-cizgi btn-kucuk', M.lYenile); yen.type = 'button'; e.appendChild(yen); kok.appendChild(e);
    var uMetin = '', acik = false, kapali = false, olc = null, lHali = 'yok', z = null, ac = null, son = null, sorgu = 0;

    /* B14-4: düşük puan uyarısı yalnız bu kartta, rozetin altında; metin değişmedikçe yeniden yazılmaz. Rol yok (SmcAvBrif.durum
       sözleşmesi): gizliden görünüre geçince bir kez duyur() ile okunur, görünür kaldıkça yeniden okunmaz */
    function uyariYaz(r) {
      var goster = !!(r && r.uyari && acik && !kapali), gorunurdu = !uyari.hidden;
      uyari.hidden = !goster; if (!goster) return;
      var m = M.uyari(r.puan), BR = kok0 && kok0.SmcAvBrif; if (!gorunurdu) bildir(m); if (m === uMetin) return; uMetin = m;
      if (BR && typeof BR.durum === 'function') { BR.durum(uyari, { EN: !!o.EN, tur: 'uyari', metin: m }); uyari.className += ' av-vp-uyari'; return; }
      uyari.textContent = ''; var g = el('div', 'ck-uyari__govde'); g.appendChild(el('p', 'ck-uyari__metin', m)); uyari.appendChild(g);
    }
    /* B14-1: ölçülemeyen sinyaller insan diliyle; kodlar yalnız açılır bölümdeki ck-durum__kod satırında */
    function olcmeyenYaz(r) {
      var x = olcmeyenler(r, o.EN, lHali !== 'tamam'); oy.hidden = !x.say; if (!x.say) return;
      oyB.textContent = M.olcmeyen(x.say); oyL.textContent = '';
      x.satirlar.forEach(function (t) { oyL.appendChild(el('li', null, t)); });
      oyK.textContent = M.kodlar + x.kodlar.join(', ');
    }
    function ctxAl() { return Promise.resolve(typeof o.ctx === 'function' ? o.ctx() : {}).then(function (c) { return c || {}; }, function () { return {}; }); }
    function ciz(r) {
      son = r;
      rozet.textContent = r.puan == null ? M.yok : M.rozet(r.puan);
      liste.textContent = '';
      r.dusuk.forEach(function (x) {
        var li = el('li', 'av-kalite-oge av-kalite-on');
        li.appendChild(el('span', 'av-kalite-yazi', M.ad[x.kod] + ': ' + x.puan + '/100' + (x.gerekce ? ' — ' + x.gerekce : '')));
        if (x.eylem) { var b = el('button', 'btn btn-cizgi btn-kucuk', M.duzelt); b.type = 'button'; b.setAttribute('aria-label', M.duzelt + ': ' + M.ad[x.kod]); b.addEventListener('click', function () { duzelt(x); }); li.appendChild(b); }
        liste.appendChild(li);
      });
      /* yapay zekâ hiç açık değilse (örnek kip) "şu an alınamadı" denmez: yenileme yolu yok, metin de yeniden denenebilir izlenimi vermez */
      var ai = !!(o.aiAcik && o.aiAcik());
      lDurum.textContent = lHali === 'bekle' ? M.lYukleniyor : lHali === 'hata' ? (ai ? M.lYok : M.lKapali) : lHali === 'tamam' ? M.lNot : '';
      lDurum.hidden = !lDurum.textContent;
      olcmeyenYaz(r);
      yen.hidden = !ai;
      uyariYaz(r);
    }
    function hesap() {
      if (kapali || !acik) return Promise.resolve(null);
      var f = o.film(); if (!f || f.kip !== 'viral') { kok.hidden = true; uyariYaz(null); return Promise.resolve(null); }
      kok.hidden = false;
      return ctxAl().then(function (c) { if (kapali) return null; var r = hesapla(o.film(), c, olc); ciz(r); return r; });
    }
    function lAl() {
      if (kapali || !acik || !(o.aiAcik && o.aiAcik()) || !o.api || !w.fetch) { lHali = 'hata'; return hesap(); }
      var tok = o.jeton && o.jeton(); if (!tok) { lHali = 'hata'; return hesap(); }
      if (ac) try { ac.abort(); } catch (_) {}
      ac = typeof w.AbortController === 'function' ? new w.AbortController() : null;
      var no = ++sorgu, zm = ac ? setTimeout(function () { try { ac.abort(); } catch (_) {} }, 25000) : null;
      lHali = 'bekle'; hesap();
      return ctxAl().then(function (c) {
        return w.fetch(o.api + '/gen/aivideo', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok },
          body: JSON.stringify(istekGovde(o.film(), c, o.EN)), credentials: 'omit', cache: 'no-store', signal: ac ? ac.signal : undefined });
      }).then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (j) {
          if (no !== sorgu || kapali) return null;
          if (j && j.ok && j.olcutler) { olc = j.olcutler; lHali = 'tamam'; } else lHali = 'hata';
          return hesap();
        }, function () { if (no !== sorgu || kapali) return null; lHali = 'hata'; return hesap(); })
        .then(function (r) { if (zm) clearTimeout(zm); return r; });
    }
    function bildir(t) { if (typeof o.duyur === 'function') o.duyur(t); }
    function talimatYaz(t) {
      var ta = o.talimat && o.talimat(); if (!ta) return;
      ta.value = String(t || '').slice(0, 300); try { ta.focus(); } catch (_) {}
      bildir(M.talimatYazildi);
    }
    function duzelt(x) {
      var ey = x.eylem, f = o.film(); if (!ey || !f) return;
      if (ey.tur === 'kanca') {
        /* inceleme: kancaDegistir A ↔ B arasında gidip gelir; yalnız A açılıştayken ve B varken B'ye geçilir. Zaten B'deyse
           (ya da B yoksa) değiştirmek eski kancayı geri getirirdi → öneri talimata yazılır */
        var k = f.kanca_sec !== 'b' && f.kanca_b && o.VRM && typeof o.VRM.kancaDegistir === 'function' ? o.VRM.kancaDegistir(f) : null;
        if (k) { if (o.yenile) o.yenile(); bildir(k === 'b' ? M.kancaDegisti : M.kancaGeri); return; }
        talimatYaz(ey.oneri || M.talimat[ey.metin || 'K10'] || M.talimat.K10); return;
      }
      if (ey.tur === 'talimat') { talimatYaz(ey.oneri || M.talimat[ey.metin] || ''); return; }
      if (ey.tur === 'bolum') { if (o.bolum) o.bolum(ey.id); return; }
      if (ey.tur === 'sahne') { if (o.sahne) o.sahne(ey.sahne); return; }
      if (ey.tur === 'kisalt') {
        var s = f.sahneler && f.sahneler[ey.sahne]; if (!s) return;
        var bpm = sayi(f.bpm, 120), hedef = Math.max(1, Math.floor(ey.sn * bpm / 60));
        var alt = o.S && typeof o.S.enAzVurus === 'function' ? o.S.enAzVurus(s, bpm) : 1, v = Math.min(32, Math.max(alt, hedef));
        if (v >= s.vurus) { bildir(M.kisaltilamadi); if (o.sahne) o.sahne(ey.sahne); return; }
        s.vurus = v; if (o.yenile) o.yenile(); bildir(M.kisaltildi);
      }
    }
    yen.addEventListener('click', function () { lAl(); });
    Promise.resolve(o.film() && o.film().kip === 'viral' && o.VRM && typeof o.VRM.quotaAl === 'function' ? o.VRM.quotaAl(w) : null)
      .then(function (q) {
        if (kapali || !gorunur(o.film(), q, o.VRM)) return;
        acik = true;
        if (o.aiAcik && o.aiAcik()) lAl(); else { lHali = 'hata'; hesap(); }
      }, function () {});
    return {
      kok: kok,
      tazele: function () { if (!acik || kapali) return; clearTimeout(z); z = setTimeout(hesap, 400); },
      sonuc: function () { return son; },
      kapat: function () { kapali = true; clearTimeout(z); if (ac) try { ac.abort(); } catch (_) {} uyari.hidden = true; },
    };
  }

  return { SABIT: SABIT, METIN: METIN, K_KOD: K_KOD, L_KOD: L_KOD, WHOOSH: WHOOSH, VURGU: VURGU, jaccard: jaccard, logoSon: logoSon,
    sahneMetni: sahneMetni, kHesapla: kHesapla, lListe: lListe, kPuan: kPuan, lPuan: lPuan, birlestir: birlestir, enDusuk: enDusuk,
    hesapla: hesapla, olcmeyenler: olcmeyenler, gorunur: gorunur, istekGovde: istekGovde, bagla: bagla };
});
