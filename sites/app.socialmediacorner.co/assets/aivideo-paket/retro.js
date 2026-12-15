/* aivideo-paket/retro.js — retro hareket paketi (PAKETLER.md §retro): doğrusal zaman, daktilo (harf harf; words'te kelime kelime)
   + vuruşa bağlı yanıp sönen blok imleç (fillRect, glif değil), giriş sırasında hafif RGB kayması, monospace büyük harf,
   chapter etiketinde '> ' istemi. Arka: fosfor ışıması; üst: önceden üretilmiş tarama çizgisi deseni, yavaşça inen parlak bant
   (kapakta durgun), CRT vinyeti ve yuvarlatılmış ekran köşeleri (evenodd). Yerleşimler: terminal, ekran, fis, etiket-bandi. */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const paket = kur();
  if (node) module.exports = paket;
  else if (kok && kok.AVPaket) kok.AVPaket.kaydet(paket);
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  /* F10 U3: yapi derin dondurulur (kompozitör yalnız okur) */
  const dondur = o => { for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') dondur(o[k]); return Object.freeze(o); };
  const MONO = 'ui-monospace,"SF Mono",Menlo,Consolas,monospace';
  const yumusat = p => (p >= 1 ? 1 : p <= 0 ? 0 : p);
  const VARYANT = [
    Object.freeze({ ad: 'terminal', hiza: 'sol', olcek: 1, kutu: Object.freeze({ x: 0.02, y: 0.28, w: 0.96, h: 0.46 }) }),
    Object.freeze({ ad: 'ekran', hiza: 'orta', olcek: 0.92, kutu: Object.freeze({ x: 0.08, y: 0.32, w: 0.84, h: 0.36 }) }),
    Object.freeze({ ad: 'fis', hiza: 'sol', olcek: 0.85, kutu: Object.freeze({ x: 0.1, y: 0.24, w: 0.8, h: 0.52 }) }),
    Object.freeze({ ad: 'etiket-bandi', hiza: 'sol', olcek: 0.95, kutu: Object.freeze({ x: 0.04, y: 0.52, w: 0.92, h: 0.34 }) }),
  ];
  const sec = seed => VARYANT[(Math.imul((seed ^ (seed >>> 16)) >>> 0, 0x45d9f3b) >>> 0) % VARYANT.length];

  function arka(ctx, d) {
    const { w, h, u, P, kutu } = d, yer = d.yer || {};
    const koyu = d.parlaklik(P.zemin) < 0.2;
    const g = ctx.createRadialGradient(w / 2, h * 0.45, 0, w / 2, h * 0.45, Math.max(w, h) * 0.6);
    g.addColorStop(0, d.rgba(P.vurgu, koyu ? 0.08 : 0.05));
    g.addColorStop(1, d.rgba(P.vurgu, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    if (d.s.tur !== 'kinetic') return;
    const q = d.kapak ? 1 : d.clamp(d.yt / 0.5, 0, 1), pay = u * 3;
    ctx.globalAlpha = q;
    if (yer.ad === 'ekran') {
      /* çerçeveli ekran: kalın yuvarlak kenar */
      ctx.strokeStyle = d.rgba(P.metin, 0.22);
      ctx.lineWidth = Math.max(1, u * 0.6);
      d.yuvarlak(ctx, kutu.x - pay, kutu.y - pay, kutu.w + pay * 2, kutu.h + pay * 2, u * 4);
      ctx.stroke();
    } else if (yer.ad === 'fis') {
      /* fiş şeridi: hafif açık kâğıt + üst/alt kesik çizgi */
      ctx.fillStyle = d.rgba(P.metin, 0.05);
      ctx.fillRect(kutu.x - pay, kutu.y - pay, kutu.w + pay * 2, kutu.h + pay * 2);
      ctx.strokeStyle = d.rgba(P.metin, 0.3);
      ctx.lineWidth = Math.max(1, u * 0.2);
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([u * 1, u * 1]);
      ctx.beginPath();
      ctx.moveTo(kutu.x - pay, kutu.y - pay); ctx.lineTo(kutu.x + kutu.w + pay, kutu.y - pay);
      ctx.moveTo(kutu.x - pay, kutu.y + kutu.h + pay); ctx.lineTo(kutu.x + kutu.w + pay, kutu.y + kutu.h + pay);
      ctx.stroke();
      if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
    } else if (yer.ad === 'etiket-bandi') {
      /* tam genişlik bant + ölçek çentikleri */
      ctx.fillStyle = d.rgba(P.vurgu, 0.1);
      ctx.fillRect(0, kutu.y - pay, w * q, kutu.h + pay * 2);
      ctx.fillStyle = d.rgba(P.vurgu, 0.5);
      for (let x = kutu.x, k = 0; x < kutu.x + kutu.w; x += u * 4, k++) ctx.fillRect(x, kutu.y - pay, Math.max(1, u * 0.2), k % 4 ? u * 0.9 : u * 1.8);
    } else {
      /* terminal: solda istem sütunu çizgisi */
      ctx.fillStyle = d.rgba(P.vurgu, 0.55);
      ctx.fillRect(kutu.x, kutu.y - pay, u * 6 * q, Math.max(1, u * 0.5));
    }
    ctx.globalAlpha = 1;
  }

  function ust(ctx, d) {
    const { w, h, P } = d;
    const koyu = d.parlaklik(P.zemin) < 0.2, a = koyu ? 0.22 : 0.07, s = 4;
    const desen = d.desen(ctx, 'retro-tara-' + s + '-' + a, s, (x, b) => {
      x.fillStyle = 'rgba(0,0,0,' + a + ')';
      x.fillRect(0, 0, b, 2);
    });
    if (desen) { ctx.fillStyle = desen; ctx.fillRect(0, 0, w, h); }
    /* yavaşça aşağı inen parlak bant (8 sn'de bir tur); kapakta sabit */
    const bh = h * 0.09, by = d.kapak ? h * 0.3 : (((d.yt / 8) % 1) * 1.2 - 0.1) * h;
    const g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, d.rgba(P.metin, 0));
    g.addColorStop(0.5, d.rgba(P.metin, koyu ? 0.035 : 0.025));
    g.addColorStop(1, d.rgba(P.metin, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, by, w, bh);
    /* CRT vinyeti */
    const R = Math.hypot(w, h) / 2;
    const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, R);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,' + (koyu ? 0.55 : 0.2) + ')');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, w, h);
    /* yuvarlatılmış ekran köşeleri: tam dikdörtgen + iç yuvarlak dikdörtgen, evenodd dolgu (yuvarlak() beginPath çağırdığı için elle) */
    const r = Math.min(w, h) * 0.05;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.moveTo(r, 0);
    ctx.lineTo(w - r, 0); ctx.arcTo(w, 0, w, r, r);
    ctx.lineTo(w, h - r); ctx.arcTo(w, h, w - r, h, r);
    ctx.lineTo(r, h); ctx.arcTo(0, h, 0, h - r, r);
    ctx.lineTo(0, r); ctx.arcTo(0, 0, r, 0, r);
    ctx.closePath();
    ctx.fillStyle = '#000';
    ctx.fill('evenodd');
  }

  /* Daktilo: görünen önek (harf ya da kelime sayısı p ile doğrusal) + imleç. Son satırın imleci giriş bitince vuruşla yanıp söner. */
  function metinGiris(ctx, s, p, kutu, rnd, d) {
    const P = d.P, u = d.u;
    let yazi = s.metin, px = s.px;
    if (s.ilk) {
      yazi = '> ' + s.metin;
      px = d.sigdir(ctx, yazi, s.agirlik, s.px, s.maxW, s.aile, s.iz);
      ctx.fillStyle = P.vurguMetin;
    }
    const gw = d.genislik(ctx, yazi, s.agirlik, s.aile, s.iz) * px;
    let k = yazi.length;
    if (p < 1) {
      if (s.mod === 'words') {
        const son = [], re = /\S+/g;
        let m;
        while ((m = re.exec(yazi))) son.push(m.index + m[0].length);
        k = son.length ? son[Math.min(son.length - 1, Math.max(0, Math.ceil(p * son.length) - 1))] : 0;
        if (p <= 0) k = 0;
      } else k = Math.ceil(p * yazi.length);
    }
    const gorunen = yazi.slice(0, k);
    const gg = k >= yazi.length ? gw : d.genislik(ctx, gorunen, s.agirlik, s.aile, s.iz) * px;
    ctx.font = d.font(s.agirlik, px, s.aile);
    const x0 = s.hiza === 'left' ? s.x : s.hiza === 'right' ? s.x - gw : s.x - gw / 2;
    ctx.textAlign = 'left';
    if (gorunen) {
      if (p < 1 && !d.kapak) {
        /* RGB kayması yalnız yazarken */
        const dx = u * 0.3, a0 = ctx.globalAlpha, renk = ctx.fillStyle;
        ctx.globalAlpha = a0 * 0.5;
        ctx.fillStyle = 'rgba(255,40,90,0.9)';
        ctx.fillText(gorunen, x0 - dx, s.tabanY);
        ctx.fillStyle = 'rgba(40,220,255,0.9)';
        ctx.fillText(gorunen, x0 + dx, s.tabanY);
        ctx.globalAlpha = a0;
        ctx.fillStyle = renk;
      }
      ctx.fillText(gorunen, x0, s.tabanY);
    }
    /* imleç: yazarken her satırda yanar; bitince yalnız son görünür satırda (sarılmış satırda son parça), yarım vuruş aralıkla yanıp söner */
    const yaziyor = p > 0 && p < 1;
    const yanar = yaziyor || (s.v === s.N - 1 && p >= 1 && (d.kapak || Math.floor(d.yt / Math.max(0.2, d.vurus / 2)) % 2 === 0));
    if (yanar) {
      const cw = Math.min(px * 0.55, Math.max(1, kutu.x + kutu.w - (x0 + gg) - u * 0.5));
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(x0 + gg + px * 0.08, s.tabanY - px * 0.78, cw, px * 0.9);
    }
    return true;
  }

  return {
    ad: 'retro', surum: 1,
    yumusat,
    girisSure: 1,
    gecikme: 1.25,
    kose: 0.25,
    tipo: Object.freeze({ agirlik: 700, ilkAgirlik: 600, buyuk: true, hiza: 'sol', iz: 0.02, aile: MONO, olcek: 1 }),
    arka, ust, metinGiris,
    yerlesim: sec,
    kart: Object.freeze({ dolgu: 'kontur', isaret: 'imlec', kose: 0.25, cizgi: 0.3 }),
    grafik: Object.freeze({ dolgu: 'tarama', etiket: 'ust', eksen: 'izgara', kose: 0 }),
    adim: 'kare',
    gecis: 'vhs',
    /* F10 U3 yapi: sahne sayısı, tür ağırlığı, açılış/kapanış arketipi, doruk konumu, bpm aralığı, ritim (giriş bitiş oranı), ağırlıklı
       giriş/çıkış/eğri/kamera stili (kompozitör tohumla seçer) ve U2 geçiş görünümü eşlemi
       (hareketli sahnede sema gecis → görünüm adı; motor GECIS_GORUNUM) */
    yapi: dondur({
      sahne: { min: 6, max: 10 }, tur: { kinetic: 4, grid: 2, data: 1, kapanis: 1 }, acilis: ['rakam', 'sert'], kapanis: ['cta', 'hap'],
      doruk: [0.35, 0.55], bpm: [100, 124], ritim: [0.5, 0.7],
      giris: { harf_harf: 3, sagdan: 2, soldan: 1, dusme: 1 }, cikis: { dagilma: 2, saga_kay: 2, maske_kapan: 1 },
      egri: { basamak: 3, sekme: 2, dogrusal: 1 }, kamera: { sars: 2, yatay_kay: 2, egim: 1 },
      gecis: { flash: 'vhs', flip: 'flip', flood: 'perde', iris: 'iris', whip: 'whip', push: 'kaydir' },
    }),
    tercih: Object.freeze({ gecis: ['cut', 'flip', 'whip'], kamera: ['sabit', 'sars'], efekt: ['sayac', 'uc_adim'], mod: ['words', 'chapter'] }),
  };
});
