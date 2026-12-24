/* vpux217 (GX6.1a): Viral Pro sonucu › "Ses: Yok · Müzik" (window.SmcAvProSes). Uyarlayıcı: Pro işini AI Video'nun ses modülüne
   (SmcAvSes, aivideo-ses.js; içi değişmez) bağlar. Seslendirme seçeneği yok (YOL §4-K5 Berkay kararı).
   - filmYap(r): Pro sahneleri (saniye) → SmcAvSes film biçimi. Tarz ve tempo biçime göre sabit (TARZ tablosu; bilinmeyen biçim GENEL).
     Sahne sınırları vuruş ızgarasına birikimli yuvarlanır (her sınır gerçek zamanın en çok yarım vuruş yakınında; sapma birikmez).
     Geçiş sesi (whoosh) ve vurgu (hit) yok: Pro sahne kesmeleri vuruşa oturmadığı için kayık duyulurdu; ilk sahne "kurulum", son
     sahne "çözülme", aradakiler tam doku. Süre = sonuç ekranının zamanla() kuralıyla aynı (sahne süresi yoksa 3 sn, en az 0,1 sn).
   - hazirla(r, {S}): Promise<{K: Float32Array[], sr, sure} | null> — SmcAvSes.sentezKanallarDilimli (saf JS, tohumlu: aynı iş → bit bit
     aynı ses; ana iş parçacığını bloklamaz). AudioContext KURMAZ. Son sonuç bellekte (tek kayıt, ~23 MB/60 sn); iptal paylaşılmaz.
   - baglam(S): önizleme çalma ve gerçek zamanlı kayıt için SmcAvSes.baglam() — YALNIZ kullanıcı jestinin içinde, eşzamanlı çağrılır.
   - aacVar(AE, sr) / kodla(mux, ses, {AE, AD, kareSn, iptal}): WebCodecs AAC-LC (video-kodla.js ile aynı ayar: 48 kHz stereo,
     128 kbps, 1024 örneklik parça, mux öncüsü 1024). muxSes(ses) mux'un ses izi ayarı.
   - segment(o): kit ck-seg (radiogroup) "Ses" — Yok · Müzik; altında seçime göre tek satır yardım (grubun açıklaması). Seçim bu
     tarayıcıda hatırlanır (localStorage smc-vp-ses); varsayılan Yok (bugünkü sessiz video). Değişim degisti(deger) ile bildirilir;
     kit ck-secim olayı ya da tıklama (kit yoksa) — ikisi de kullanıcı jesti. Video hazırlanırken kilit(true): seçenekler aria-disabled.
   Satır içi stil/HTML yok; metinler textContent. Node'da module.exports (birim testleri: aivideo-pro-ses.test.mjs). */
(function (kok, fab) {
  const api = fab(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvProSes) kok.SmcAvProSes = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const SECENEK = Object.freeze(['yok', 'muzik']);
  const VARSAYILAN = 'yok', DEPO = 'smc-vp-ses';
  const ORNEK_HIZI = 48000, KANAL = 2, SES_BIT = 128000, PARCA = 1024, ONCU = 1024, KUYRUK = 32;
  const AAC = Object.freeze({ codec: 'mp4a.40.2', sampleRate: ORNEK_HIZI, numberOfChannels: KANAL });
  /* biçime göre sabit tarz/tempo (aivideo-ses.js DESEN: kinetik / veri / kurumsal; ruh minör/majör seçer) */
  const TARZ = Object.freeze({
    ikili_sec: Object.freeze({ tarz: 'kinetik', bpm: 120, ruh: 'neseli' }),
    sohbet: Object.freeze({ tarz: 'kurumsal', bpm: 104, ruh: 'neseli' }),
    burc_izgara: Object.freeze({ tarz: 'kinetik', bpm: 124, ruh: 'enerjik' }),
    ilk_ne_gordun: Object.freeze({ tarz: 'veri', bpm: 96, ruh: 'sakin' }),
    test: Object.freeze({ tarz: 'veri', bpm: 92, ruh: 'gerilim' }),
    konu: Object.freeze({ tarz: 'kurumsal', bpm: 112, ruh: 'neseli' }),   // vpux31a: konu odaklı B2B anlatım; iyimser majör, sohbetten hızlı
  });
  const GENEL = Object.freeze({ tarz: 'kurumsal', bpm: 110, ruh: 'sakin' });
  const METIN = Object.freeze({
    tr: Object.freeze({
      ad: 'Ses', yok: 'Yok', muzik: 'Müzik',
      notYok: 'Video sessiz hazırlanır; müziği paylaşırken de ekleyebilirsin.',
      notMuzik: 'Biçime uygun müzik, indirdiğin ve paylaştığın videoya eklenir.',
    }),
    en: Object.freeze({
      ad: 'Sound', yok: 'None', muzik: 'Music',
      notYok: 'The video is silent; you can also add music when you post.',
      notMuzik: 'Music that fits the format is added to the video you download and share.',
    }),
  });

  const sureSn = s => Math.max(0.1, Number(s && s.sure) || 3);
  const gecerli = v => SECENEK.indexOf(v) >= 0;

  function filmYap(r) {
    const L = r && Array.isArray(r.sahneler) ? r.sahneler.filter(Boolean) : [];
    const p = r && r.proje && typeof r.proje === 'object' ? r.proje : {};
    const b = typeof p.bicim === 'string' ? p.bicim : '';
    const t = Object.prototype.hasOwnProperty.call(TARZ, b) ? TARZ[b] : GENEL, vs = 60 / t.bpm;
    let son = 0, vurus = 0;
    const sahneler = L.map((s, i) => {
      son += sureSn(s);
      const v = Math.max(1, Math.round(son / vs) - vurus);
      vurus += v;
      return { vurus: v, bolum: i === 0 && L.length > 1 ? 'build' : i === L.length - 1 && L.length > 1 ? 'resolve' : 'ana', gecis: 'cut', efekt: 'yok' };
    });
    return { baslik: typeof p.baslik === 'string' ? p.baslik : '', bicim: b, tarz: t.tarz, bpm: t.bpm, muzik: { ruh: t.ruh }, sahneler, sure: son };
  }
  const imza = f => JSON.stringify([f.baslik, f.tarz, f.bpm, f.muzik.ruh, f.sure, f.sahneler.map(s => s.vurus + s.bolum)]);

  let onbellek = null;   // { k, p } — son sentez (aynı iş yeniden çalınır/aktarılırsa yeniden üretilmez)
  function hazirla(r, o) {
    const S = o && o.S;
    if (!S || typeof S.sentezKanallarDilimli !== 'function') return Promise.resolve(null);
    const f = filmYap(r);
    if (!f.sahneler.length || !(f.sure > 0)) return Promise.resolve(null);
    const k = imza(f), sr = (o && o.ornekHizi) || ORNEK_HIZI;
    if (onbellek && onbellek.k === k + sr) return onbellek.p;
    let p;
    try {
      p = Promise.resolve(S.sentezKanallarDilimli(f, { sure: f.sure, ornekHizi: sr, kanal: KANAL })).then(K => (Array.isArray(K) && K.length && K[0] && K[0].length ? { K, sr, sure: f.sure } : null));
    } catch (e) { p = Promise.resolve(null); }
    p = p.catch(() => null);
    onbellek = { k: k + sr, p };
    p.then(v => { if (!v && onbellek && onbellek.p === p) onbellek = null; });
    return p;
  }
  function birak() { onbellek = null; }

  /* yalnız jestte: SmcAvSes.baglam() AudioContext'i kurar/sürdürür */
  function baglam(S) { try { return S && typeof S.baglam === 'function' ? S.baglam() || null : null; } catch (e) { return null; } }
  function mevcutBaglam(S) { try { return S && typeof S.mevcutBaglam === 'function' ? S.mevcutBaglam() || null : null; } catch (e) { return null; } }

  async function aacVar(AE, sr) {
    if (typeof AE !== 'function' || typeof AE.isConfigSupported !== 'function') return false;
    try { const r = await AE.isConfigSupported({ codec: AAC.codec, sampleRate: sr || ORNEK_HIZI, numberOfChannels: KANAL, bitrate: SES_BIT }); return !!(r && r.supported); } catch (e) { return false; }
  }
  const muxSes = ses => ({ codec: 'aac', ornekHizi: ses.sr, kanal: ses.K.length, oncu: ONCU });
  /* ses izini videonun süresine (kareSn) kırpar; iptal() true dönerse o.iptalHata atılır */
  async function kodla(mux, ses, o) {
    const AE = o.AE, AD = o.AD, sr = ses.sr, K = ses.K.slice(0, KANAL), ch = K.length;
    const n = Math.max(1, Math.min(K[0].length, Math.round((Number(o.kareSn) || ses.sure) * sr)));
    let hata = null;
    const ae = new AE({
      output: (ck, meta) => {
        try {
          const b = new Uint8Array(ck.byteLength); ck.copyTo(b);
          const asc = meta && meta.decoderConfig && meta.decoderConfig.description;
          mux.sesEkle(b, ck.timestamp, ck.duration || PARCA * 1e6 / sr, asc || undefined);
        } catch (x) { hata = hata || x; }
      },
      error: x => { hata = hata || x; },
    });
    try {
      ae.configure({ codec: AAC.codec, sampleRate: sr, numberOfChannels: ch, bitrate: SES_BIT, aac: { format: 'aac' } });
      const tam = new Float32Array(PARCA * ch);   // tek ara tampon (AudioData veriyi kopyalar)
      for (let i = 0; i < n; i += PARCA) {
        if (o.iptal && o.iptal()) throw o.iptalHata || new Error('iptal');
        if (hata) throw hata;
        const m = Math.min(PARCA, n - i), dd = m === PARCA ? tam : tam.subarray(0, m * ch);
        for (let c = 0; c < ch; c++) dd.set(K[c].subarray(i, i + m), c * m);
        const ad = new AD({ format: 'f32-planar', sampleRate: sr, numberOfFrames: m, numberOfChannels: ch, timestamp: Math.round(i * 1e6 / sr), data: dd });
        try { ae.encode(ad); } finally { if (ad && typeof ad.close === 'function') ad.close(); }
        while (ae.encodeQueueSize > KUYRUK) await new Promise(res => setTimeout(res, 4));
      }
      await ae.flush();
      if (hata) throw hata;
    } finally { try { if (ae.state !== 'closed') ae.close(); } catch (e) { /* kapalı */ } }
    return n;
  }

  function tercih(depo) {
    try { const v = depo && depo.getItem(DEPO); return gecerli(v) ? v : VARSAYILAN; } catch (e) { return VARSAYILAN; }
  }
  function tercihYaz(depo, v) { try { if (depo && gecerli(v)) depo.setItem(DEPO, v); } catch (e) { /* depo yok */ } }

  /* o = { d, el, kimlik, en, depo, degisti(v) } → { kok, deger(), sec(v) } */
  function segment(o) {
    const M = METIN[o.en ? 'en' : 'tr'], el = o.el;
    let v = tercih(o.depo);
    const k = el('div', 'avp-ses'), ad = el('span', 'ck-meta avp-ses-ad', M.ad), g = el('div', 'ck-seg avp-ses-seg'), not = el('p', 'ck-yardim avp-ses-not');
    ad.id = o.kimlik('ses'); not.id = o.kimlik('sesn');
    g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-labelledby', ad.id); g.setAttribute('aria-describedby', not.id);
    const ogeler = SECENEK.map(x => {
      const b = el('button', 'avp-ses-oge', M[x]);
      b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('data-deger', x);
      b.addEventListener('click', () => { if (b.getAttribute('aria-disabled') !== 'true') sec(x, true); });   // kit yoksa da seçilir (kit varsa ck-secim aynı değeri getirir: ikinci çağrı boş geçer)
      g.appendChild(b);
      return b;
    });
    const yaz = () => {
      ogeler.forEach(b => { const s = b.getAttribute('data-deger') === v; b.setAttribute('aria-checked', s ? 'true' : 'false'); b.tabIndex = s ? 0 : -1; });
      not.textContent = v === 'muzik' ? M.notMuzik : M.notYok;
    };
    function sec(x, kullanici) {
      if (!gecerli(x) || x === v) return;
      v = x; yaz();
      if (kullanici) { tercihYaz(o.depo, v); if (typeof o.degisti === 'function') o.degisti(v); }
    }
    g.addEventListener('ck-secim', e => sec(e && e.detail && e.detail.deger, true));
    yaz();
    k.appendChild(ad); k.appendChild(g); k.appendChild(not);
    /* kilit(true): video hazırlanırken seçenekler aria-disabled (kit seçimi de durur; seçili değer görünür kalır) */
    const kilit = x => ogeler.forEach(b => { if (x) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); });
    return { kok: k, grup: g, deger: () => v, sec: x => sec(x, false), kilit };
  }

  return Object.freeze({ SECENEK, VARSAYILAN, DEPO, TARZ, GENEL, METIN, AAC, ORNEK_HIZI, PARCA, ONCU, SES_BIT, sureSn, filmYap, hazirla, birak,
    baglam, mevcutBaglam, aacVar, muxSes, kodla, tercih, tercihYaz, segment });
});
