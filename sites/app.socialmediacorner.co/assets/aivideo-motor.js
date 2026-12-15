/* aivideo-motor.js — SmcAvMotor: SMC-AV v1 filmini <canvas> 2D bağlamına kare kare çizer (bağımlılık yok; Remotion/ffmpeg yok).
   ciz(ctx, film, t, olcu) saf çizimdir: aynı (film, t, olcu) → aynı kare (mulberry32 tohumu filmden). DOM'a dokunmaz.
   Sahne dilleri: kinetic, data, diagram, grid, kapanis. Geçişler: cut, flash, flip, flood, iris, whip, push.
   Kameralar: sabit, yaklas, kay, sars. Tarzlar: kinetik, veri, kurumsal (motorun kendi dalları) + paketler. Efektler: sarkac, spot, uc_adim, kapanis_hapi,
   parcacik, maske, sayac, halka. Yerleşim kısa kenarın yüzdesiyle (9:16, 4:5, 1:1, 16:9); yazı güvenli alanın içinde.
   Kaynaklı olmayan grafikte "Temsili veri" rozeti her karede çizilir. Kare 0 kapaktır (kanca sahnesi oturmuş hâliyle).
   Zamanlama ve hareket fikirleri AI-Video-Factory (MIT) ve claude-animated-shorts (MIT) projelerinden uyarlanıp yeniden
   yazıldı; bkz. assets/aivideo/LISANSLAR.txt. Yükleme sırası: aivideo-palet.js, aivideo-sema.js, aivideo-paket/kayit.js,
   aivideo-paket/<ad>.js (×N), aivideo-motor.js (defer). Tek genel ad window.SmcAvMotor; Node'da module.exports.
   Paketler (F9D2, sözleşme PAKETLER.md): window.AVPaket kaydındaki tarz paketi çizim anında aranır; kanca yoksa bugünkü davranış.
   kinetik/veri/kurumsal hiçbir zaman pakete gitmez (çıktıları birebir aynı kalır). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const kayitNode = () => { try { return require('./aivideo-paket/kayit.js'); } catch (e) { return null; } };
  const api = node ? kur(require('./aivideo-sema.js'), require('./aivideo-palet.js'), kayitNode)
    : kur(kok.SmcAvSema, kok.SmcAvPalet, () => kok.AVPaket || null);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvMotor) kok.SmcAvMotor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Sema, Palet, paketKaydi) {
  'use strict';

  const FPS = 30;
  const GIRIS = 0.34;
  /* Referans ölçüler ve güvenli alan (piksel, referans ölçüde): ust/alt = y aralığı, yan = sol/sağ boşluk. */
  const ORANLAR = Object.freeze({
    '9:16': Object.freeze({ w: 1080, h: 1920, ust: 180, alt: 1670, yan: 72 }),
    '4:5': Object.freeze({ w: 1080, h: 1350, ust: 90, alt: 1260, yan: 72 }),
    '1:1': Object.freeze({ w: 1080, h: 1080, ust: 72, alt: 1008, yan: 72 }),
    '16:9': Object.freeze({ w: 1920, h: 1080, ust: 60, alt: 1020, yan: 120 }),
  });
  const GECIS_KARE = Object.freeze({ cut: 0, flash: 7, flip: 6, flood: 11, iris: 10, whip: 8, push: 9 });
  const FONT = '"Manrope","Manrope Yedek",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';
  const ROZET = { tr: 'Temsili veri', en: 'Illustrative data' };
  /* Motorun kendi tarzları: paket kaydına hiç bakılmaz (F9D2: çıktı birebir korunur). */
  const ESKI_TARZ = Object.freeze({ kinetik: 1, veri: 1, kurumsal: 1 });
  const HIZA = Object.freeze({ sol: 'left', orta: 'center', sag: 'right' });

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const expoOut = p => (p >= 1 ? 1 : 1 - Math.pow(2, -10 * p));
  const icDis = p => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

  /* mulberry32(tohum) → () => [0,1) */
  function mulberry32(a) {
    a = a >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function ozet(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return h;
  }

  /* oranBul(w, h) → en yakın oran anahtarı */
  function oranBul(w, h) {
    const r = w / h;
    let en = '9:16', fark = Infinity;
    for (const k of Object.keys(ORANLAR)) { const o = ORANLAR[k], f = Math.abs(Math.log(r / (o.w / o.h))); if (f < fark) { fark = f; en = k; } }
    return en;
  }
  /* guvenliAlan(w, h) → { x, y, w, h, oran } — oranın referans güvenli alanı ölçeklenmiş */
  function guvenliAlan(w, h) {
    const k = oranBul(w, h), o = ORANLAR[k], sx = w / o.w, sy = h / o.h;
    return { x: o.yan * sx, y: o.ust * sy, w: w - 2 * o.yan * sx, h: (o.alt - o.ust) * sy, oran: k };
  }

  /* fontlarHazir() → Promise<boolean>; çizimden önce beklenir (Manrope latin + latin-ext; Türkçe harflerle). */
  let fontSoz = null;
  function fontlarHazir() {
    if (fontSoz) return fontSoz;
    if (typeof document === 'undefined' || !document.fonts || typeof document.fonts.load !== 'function') return Promise.resolve(false);
    const ornek = 'AaÇçĞğİıÖöŞşÜü0123456789%';
    const yukle = Promise.all([800, 700, 600, 500].map(w => document.fonts.load(w + ' 64px "Manrope"', ornek)))
      .then(() => true, () => false);
    fontSoz = Promise.race([yukle, new Promise(r => setTimeout(() => r(false), 4000))]).then(x => { OLCU.clear(); return x; });
    return fontSoz;
  }

  /* ---------- yardımcılar ---------- */
  const OLCU = new Map();
  /* genislik(ctx, metin, wt, aile?, iz?) → 1 px yazı boyunda genişlik. aile/iz (harf aralığı, em) yalnız paketlerden gelir;
     yoksa anahtar ve ölçüm eskisiyle aynı. iz yalnız ctx.letterSpacing destekleniyorsa eklenir (çizimle tutarlı). */
  function genislik(ctx, metin, wt, aile, iz) {
    const k = aile || iz ? wt + '|' + (aile || '') + '|' + (iz || 0) + '|' + metin : wt + '|' + metin;
    let v = OLCU.get(k);
    if (v === undefined) {
      if (OLCU.size > 2000) OLCU.clear();
      ctx.font = font(wt, 100, aile);
      const ara = 'letterSpacing' in ctx;
      const ls = ara ? ctx.letterSpacing : '';
      if (ara && ls && ls !== '0px') ctx.letterSpacing = '0px';
      v = ctx.measureText(metin).width / 100;
      if (ara && ls && ls !== '0px') ctx.letterSpacing = ls;
      if (iz && ara) v += iz * Array.from(metin).length;
      OLCU.set(k, v);
    }
    return v;
  }
  /* font(wt, px, aile?) — aile (serif vb.) paket tipografisidir; yığın her zaman Manrope ile biter. */
  const font = (wt, px, aile) => wt + ' ' + Math.max(1, px).toFixed(1) + 'px ' + (aile ? aile + ',' : '') + FONT;
  /* sigdir → maxPx'i aşmadan maxW'a sığan yazı boyu */
  const sigdir = (ctx, metin, wt, maxPx, maxW, aile, iz) => { const g = genislik(ctx, metin, wt, aile, iz); return g > 0 ? Math.min(maxPx, maxW / g) : maxPx; };
  const RGBA = new Map();
  function rgba(hex, a) {
    const k = hex + a.toFixed(3);
    let v = RGBA.get(k);
    if (!v) {
      if (RGBA.size > 500) RGBA.clear();
      v = 'rgba(' + parseInt(hex.slice(1, 3), 16) + ',' + parseInt(hex.slice(3, 5), 16) + ',' + parseInt(hex.slice(5, 7), 16) + ',' + a.toFixed(3) + ')';
      RGBA.set(k, v);
    }
    return v;
  }
  function yuvarlak(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  const SAYI_BIC = new Map();
  function sayiYaz(n, dil, kesir) {
    const k = dil + kesir;
    let f = SAYI_BIC.get(k);
    if (!f) { f = new Intl.NumberFormat(dil === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: kesir, minimumFractionDigits: 0 }); SAYI_BIC.set(k, f); }
    return f.format(n);
  }
  function degerYaz(n, birim, dil, kesir) {
    const s = sayiYaz(n, dil, kesir);
    if (!birim) return s;
    if (birim === '%') return dil === 'tr' ? '%' + s : s + '%';
    return s + ' ' + birim;
  }
  const ondalik = noktalar => (noktalar.some(p => Math.round(p.d) !== p.d) ? 1 : 0);
  const buyuk = (s, dil) => s.toLocaleUpperCase(dil === 'tr' ? 'tr-TR' : 'en-US');

  /* ---------- film durumu (önbellek; film değişirse imza değişir) ---------- */
  const DURUM = new WeakMap();
  function durum(film, fps) {
    const imza = film.bpm + '|' + fps + '|' + film.palet + '|' + (film.renkler || []).join(',') + '|'
      + film.sahneler.map(s => s.vurus).join(',') + '|' + (film.baslik || '');
    let d = DURUM.get(film);
    if (!d || d.imza !== imza) {
      d = { imza, P: Palet.paletCoz(film), K: Sema.sahneKareleri(film, fps), tohum: ozet(film.baslik || 'smc') };
      DURUM.set(film, d);
    }
    return d;
  }

  /* giris(c, k, n) → k. öğenin giriş ilerlemesi 0..1; n öğe sahnenin %70'ine kadar girer (E12). */
  /* c.gs (giriş süresi), c.gecikme (satır arası çarpanı), c.yumusat paketten gelir; eski tarzlarda GIRIS, 1, expoOut. */
  function girisBas(c, k, n, hiz) {
    const son = Math.max(0, 0.7 * c.sure - c.gs);
    const adim = n > 1 ? Math.min(c.vurus * (hiz || 1) * c.gecikme, son / (n - 1)) : 0;
    return k * adim;
  }
  /* girisHam → doğrusal ilerleme 0..1 (kapakta 1); paket metinGiris'ine bu verilir, yumuşatmayı paket uygular. */
  function girisHam(c, k, n, hiz) {
    if (c.kapak) return 1;
    return clamp((c.yt - girisBas(c, k, n, hiz)) / c.gs, 0, 1);
  }
  function giris(c, k, n, hiz) {
    if (c.kapak) return 1;
    const x = clamp((c.yt - girisBas(c, k, n, hiz)) / c.gs, 0, 1);
    return c.yumusat ? clamp(c.yumusat(x), 0, 1) : expoOut(x);
  }

  /* ---------- arka plan + tarz ---------- */
  function arkaPlan(c) {
    const { ctx, P, w, h, G, u } = c;
    ctx.globalAlpha = 1;
    ctx.fillStyle = P.zemin;
    ctx.fillRect(0, 0, w, h);
    if (c.paket && c.paket.arka) { ctx.save(); c.paket.arka(ctx, c.d); ctx.restore(); return; }
    if (c.tarz === 'veri') {
      ctx.strokeStyle = rgba(P.ikincil, 0.55);
      ctx.lineWidth = Math.max(1, u * 0.12);
      ctx.beginPath();
      const ad = u * 10;
      for (let x = ad; x < w; x += ad) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      for (let y = ad; y < h; y += ad) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
    } else if (c.tarz === 'kurumsal') {
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(G.x, G.y, u * 12, u * 0.7);
      ctx.fillStyle = rgba(P.metin, 0.14);
      ctx.fillRect(G.x, G.y + G.h - u * 0.2, G.w, Math.max(1, u * 0.2));
    } else {
      const r = mulberry32(c.tohum + c.i * 7919);
      ctx.fillStyle = rgba(P.vurgu, 0.08);
      ctx.beginPath();
      ctx.arc(w * (0.15 + 0.7 * r()), h * (0.15 + 0.7 * r()), u * (35 + 20 * r()), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /* ---------- kamera ---------- */
  function kamera(c) {
    const { ctx, w, h, u } = c, cx = w / 2, cy = h / 2;
    if (c.kapak) return;
    if (c.paket && c.paket.kamera && c.paket.kamera(ctx, c.d)) return;
    const k = c.s.kamera, p = clamp(c.yt / c.sure, 0, 1);
    if (k === 'yaklas') {
      const s = 1 + 0.07 * p;
      ctx.translate(cx, cy); ctx.scale(s, s); ctx.translate(-cx, -cy);
    } else if (k === 'kay') {
      ctx.translate((0.5 - p) * u * 4, 0);
    } else if (k === 'sars') {
      const d = 1 - expoOut(clamp(c.yt / 0.25, 0, 1));
      const s = 1 + 0.06 * d;
      const r = mulberry32(c.tohum + c.kare * 31);
      ctx.translate(cx + (r() - 0.5) * u * 1.6 * d, cy + (r() - 0.5) * u * 1.6 * d);
      ctx.scale(s, s);
      ctx.translate(-cx, -cy);
    }
  }

  /* ---------- efektler ---------- */
  function efektArka(c) {
    const { ctx, P, w, h, G, u } = c, e = c.s.efekt;
    if (c.paket && c.paket.efekt && c.paket.efekt(ctx, c.d, 'arka')) return;
    if (e === 'spot') {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.6);
      g.addColorStop(0, rgba(P.vurgu, 0.22));
      g.addColorStop(1, rgba(P.vurgu, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (e === 'parcacik') {
      const r = mulberry32(c.tohum + 101 + c.i);
      ctx.fillStyle = rgba(P.vurgu, 0.45);
      ctx.beginPath();
      for (let i = 0; i < 28; i++) {
        const x = r() * w, hiz = 0.04 + r() * 0.08, boy = u * (0.3 + r() * 0.7);
        const y = (((r() - c.yt * hiz) % 1) + 1) % 1 * h;
        ctx.moveTo(x + boy, y);
        ctx.arc(x, y, boy, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (e === 'halka') {
      const faz = c.kapak ? 0.5 : (c.yt / c.vurus) % 1;
      ctx.strokeStyle = rgba(P.vurgu, 0.5 * (1 - faz));
      ctx.lineWidth = u * 0.6;
      ctx.beginPath();
      ctx.arc(w / 2, G.y + G.h / 2, u * (8 + 40 * faz), 0, Math.PI * 2);
      ctx.stroke();
    } else if (e === 'sarkac') {
      const a = c.kapak ? 0 : 0.5 * Math.sin(Math.PI * c.yt / c.vurus) * Math.exp(-0.15 * c.yt);
      const px = w / 2, py = G.y + u * 2, L = u * 14;
      const x = px + Math.sin(a) * L, y = py + Math.cos(a) * L;
      ctx.strokeStyle = rgba(P.metin, 0.4);
      ctx.lineWidth = u * 0.3;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = P.vurgu;
      ctx.beginPath(); ctx.arc(x, y, u * 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  function efektOn(c) {
    const { ctx, P, G, u } = c;
    if (c.paket && c.paket.efekt && c.paket.efekt(ctx, c.d, 'on')) return;
    if (c.s.efekt === 'uc_adim') {
      const aktif = c.kapak ? 3 : 1 + Math.min(2, Math.floor(3 * c.yt / c.sure));
      const bw = u * 8, ar = u * 1.5, y = G.y + u * 2;
      const x0 = G.x + G.w / 2 - (3 * bw + 2 * ar) / 2;
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i < aktif ? P.vurgu : rgba(P.metin, 0.2);
        yuvarlak(ctx, x0 + i * (bw + ar), y, bw, u * 0.9, u * 0.45 * c.kose);
        ctx.fill();
      }
    }
  }

  /* ---------- metin ---------- */
  /* Büyük harf: paket tipo.buyuk (true | false | 'slam'); eski tarzlarda yalnız kinetik + slam/chapter ('slam' kuralı). */
  function satirMetni(c, s) {
    const B = c.tipo ? c.tipo.buyuk : c.tarz === 'kinetik' ? 'slam' : false;
    const buyukHarf = B === true || (B === 'slam' && (c.s.mod === 'slam' || c.s.mod === 'chapter'));
    return buyukHarf ? buyuk(s, c.dil) : s;
  }
  function sayacli(c, s, p) {
    if (c.s.efekt !== 'sayac' || p >= 1) return s;
    return s.replace(/\d+(?:[.,]\d+)?/g, m => {
      const sep = m.includes(',') ? ',' : m.includes('.') ? '.' : '';
      const n = Number(m.replace(',', '.'));
      if (!Number.isFinite(n)) return m;
      const k = sep ? m.split(sep)[1].length : 0;
      const v = (n * p).toFixed(k);
      return sep ? v.replace('.', sep) : v;
    });
  }

  /* Satırlar bloğu: hizalı, ortalanmış; mod = slam | rise | words | chapter; son satır kapanış hapı olabilir. */
  function satirBlok(c, satirlar, kutu, opt) {
    const { ctx, P, u } = c;
    opt = opt || {};
    const n = satirlar.length;
    if (!n) return;
    /* Paket (c.tipo) varsa ağırlık/boy/hiza/aile/iz ondan ve yerleşim varyantından (opt.yer) gelir; yoksa eski kurallar. */
    const T = c.tipo, yer = opt.yer || null, aile = c.aile, iz = T ? T.iz || 0 : 0;
    const mod = c.s.mod;
    const hz = opt.orta ? 'center' : T ? HIZA[(yer && yer.hiza) || T.hiza] || 'left' : c.tarz !== 'kinetik' ? 'left' : 'center';
    const sol = hz === 'left', sag = hz === 'right';
    const wt = T ? T.agirlik : c.tarz === 'kinetik' ? 800 : 700;
    const ilkWt = T ? T.ilkAgirlik || 600 : 600;
    const temel = T ? (opt.boy || u * 10) * (T.olcek || 1) * ((yer && yer.olcek) || 1)
      : opt.boy || (c.tarz === 'kinetik' ? u * 11 : c.tarz === 'veri' ? u * 9 : u * 8.4);
    const hap = opt.hap && n >= 1;
    const metinler = satirlar.map(s => satirMetni(c, s));
    const boylar = metinler.map((m, i) => {
      const ilk = mod === 'chapter' && n > 1 && i === 0;
      const b = ilk ? temel * 0.42 : temel;
      const pad = hap && i === n - 1 ? u * 8 : 0;
      return hap && i === n - 1 && T ? sigdir(ctx, m, 700, b, kutu.w * 0.94 - pad, aile, iz)
        : sigdir(ctx, m, ilk ? ilkWt : wt, b, kutu.w * 0.94 - pad, aile, iz);
    });
    const satirAra = boylar.map(b => b * 1.18);
    let top = satirAra.reduce((a, b) => a + b, 0) + (hap ? u * 4 : 0);
    let olcek = 1;
    if (top > kutu.h) { olcek = kutu.h / top; top = kutu.h; }
    let y = kutu.y + (kutu.h - top) / 2;
    const xs = sol ? kutu.x : sag ? kutu.x + kutu.w : kutu.x + kutu.w / 2;
    ctx.textAlign = hz;
    ctx.textBaseline = 'alphabetic';
    let kelimeNo = 0;
    const toplamKelime = mod === 'words' ? metinler.reduce((a, m) => a + (m.match(/\S+/g) || []).length, 0) : n;
    for (let i = 0; i < n; i++) {
      const px = boylar[i] * olcek, ara = satirAra[i] * olcek;
      const ilk = mod === 'chapter' && n > 1 && i === 0;
      const satWt = ilk ? ilkWt : wt;
      const tabanY = y + ara * 0.82;
      const p = mod === 'words' ? 1 : giris(c, i, n);
      const m = sayacli(c, metinler[i], c.kapak ? 1 : clamp(c.yt / 0.9, 0, 1));
      ctx.save();
      if (iz && 'letterSpacing' in ctx) ctx.letterSpacing = (iz * px).toFixed(2) + 'px';
      const renk = ilk ? P.vurguMetin : (i === 0 && c.s.bolum === 'peak' && n > 1 ? P.vurguMetin : P.metin);
      if (c.s.efekt === 'maske' && !c.kapak) {
        const gw = genislik(ctx, m, satWt, aile, iz) * px, pay = px * 0.15;
        const x0 = sol ? xs - pay : sag ? xs - gw - pay : xs - gw / 2 - pay;
        ctx.beginPath();
        ctx.rect(x0, tabanY - px * 1.05 - pay, (gw + 2 * pay) * expoOut(clamp((c.yt - i * 0.12) / 0.6, 0, 1)), px * 1.35 + 2 * pay);
        ctx.clip();
      }
      if (hap && i === n - 1) {
        const gw = genislik(ctx, m, 700, aile, iz) * px * 0.8, hy = u * 2.6, hw = gw + u * 7, hh = px * 0.8 + hy * 2;
        const hx = sol ? xs : sag ? xs - hw : xs - hw / 2, hyTop = tabanY - px * 0.8 - hy + u * 2;
        ctx.globalAlpha *= p;
        ctx.translate(0, (1 - p) * u * 5);
        ctx.fillStyle = P.vurgu;
        yuvarlak(ctx, hx, hyTop, hw, hh, hh / 2 * c.kose);
        ctx.fill();
        ctx.fillStyle = P.vurguUstu;
        ctx.font = font(700, px * 0.8, aile);
        ctx.textAlign = 'center';
        ctx.fillText(m, hx + hw / 2, hyTop + hy + px * 0.8 * 0.8);
        ctx.restore();
        y += ara + u * 4;
        continue;
      }
      ctx.fillStyle = renk;
      ctx.font = font(satWt, px, aile);
      /* Paket metin girişi: p doğrusal ilerleme (kapakta 1), rnd satıra özgü sabit tohumlu; true dönerse varsayılan çizim atlanır. */
      if (c.paket && c.paket.metinGiris) {
        const satir = { metin: m, i, n, px, x: xs, tabanY, renk, agirlik: satWt, aile, iz, hiza: hz, ilk, mod, maxW: kutu.w * 0.94 };
        if (c.paket.metinGiris(ctx, satir, girisHam(c, i, n), kutu, mulberry32(c.tohum + c.i * 7919 + i * 131), c.d)) {
          ctx.restore();
          y += ara;
          continue;
        }
      }
      if (mod === 'words') {
        const kel = m.match(/\S+/g) || [];
        const bos = genislik(ctx, ' ', satWt, aile, iz) * px;
        const gw = kel.map(k => genislik(ctx, k, satWt, aile, iz) * px);
        const tw = gw.reduce((a, b) => a + b, 0) + bos * Math.max(0, kel.length - 1);
        let x = sol ? xs : sag ? xs - tw : xs - tw / 2;
        /* genislik() önbellekte yoksa ctx.font'u 100 px ölçüm yazısına çevirir; kelimeler o boyla çizilmesin (ilk kare kayması) */
        ctx.font = font(satWt, px, aile);
        ctx.textAlign = 'left';
        for (let j = 0; j < kel.length; j++) {
          const q = giris(c, kelimeNo++, toplamKelime, 0.5);
          ctx.globalAlpha = q;
          ctx.fillText(kel[j], x, tabanY + (1 - q) * u * 3);
          x += gw[j] + bos;
        }
      } else if (mod === 'slam' && !ilk) {
        const s = 1 + 0.6 * (1 - p);
        let dx = 0;
        const inis = girisBas(c, i, n) + c.gs * 0.6;
        if (!c.kapak && c.yt >= inis && c.yt < inis + 3 / c.fps) dx = (mulberry32(c.tohum + c.kare)() - 0.5) * u * 1.2;
        ctx.globalAlpha *= Math.min(1, p * 3);
        ctx.translate(xs + dx, tabanY - px * 0.35);
        ctx.scale(s, s);
        ctx.fillText(m, 0, px * 0.35);
      } else {
        ctx.globalAlpha *= p;
        ctx.fillText(m, xs, tabanY + (1 - p) * u * 6);
        if (ilk) {
          ctx.fillStyle = P.vurgu;
          const bw = u * 10 * p;
          ctx.fillRect(sol ? xs : sag ? xs - bw : xs - bw / 2, tabanY + u * 1.4, bw, u * 0.6);
        }
      }
      ctx.restore();
      y += ara;
    }
  }

  /* ---------- sahne dilleri ---------- */
  function baslikAl(c) {
    const s = c.s, G = c.G, u = c.u;
    if (!s.satirlar.length) return G;
    const h = Math.min(G.h * 0.24, u * 22), ust = u * 7;
    satirBlok(c, s.satirlar.slice(0, 2), { x: G.x, y: G.y + ust, w: G.w, h }, { boy: u * 6.4 });
    return { x: G.x, y: G.y + ust + h + u * 3, w: G.w, h: G.h - h - ust - u * 3 };
  }

  /* yerKutu(c) → paketin yerleşim varyantının kutusu (G'nin kesirleri); varyant yoksa G. */
  function yerKutu(c) {
    const y = c.yer && c.yer.kutu, G = c.G;
    if (!y) return G;
    return { x: G.x + G.w * y.x, y: G.y + G.h * y.y, w: G.w * y.w, h: G.h * y.h };
  }
  function kinetic(c) {
    const hap = c.s.efekt === 'kapanis_hapi';
    satirBlok(c, c.s.satirlar, yerKutu(c), { hap, yer: c.yer });
  }
  function kapanis(c) {
    const n = c.s.satirlar.length;
    satirBlok(c, c.s.satirlar, c.G, { hap: n > 1 || c.s.efekt === 'kapanis_hapi', orta: true, boy: c.u * 9 });
  }

  function data(c) {
    const { ctx, P, u, dil } = c, g = c.s.grafik;
    const A = baslikAl(c);
    const nk = g.noktalar, kes = ondalik(nk);
    const sayP = c.kapak ? 1 : expoOut(clamp((c.yt - c.gs) / 0.9, 0, 1));
    ctx.textBaseline = 'alphabetic';
    if (g.tip === 'count' || g.tip === 'ring') {
      const son = nk[nk.length - 1];
      const deger = son.d * sayP;
      const cx = A.x + A.w / 2, cy = A.y + A.h / 2;
      if (g.tip === 'ring') {
        const R = Math.min(A.w, A.h) * 0.36, lw = u * 3.2;
        const tavan = g.birim === '%' ? 100 : Math.max(...nk.map(p => Math.abs(p.d)), 1);
        const oran = clamp(Math.abs(son.d) / tavan, 0, 1) * sayP;
        ctx.lineWidth = lw;
        ctx.strokeStyle = P.ikincil;
        ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = P.vurgu;
        ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * oran); ctx.stroke();
      }
      const yaz = degerYaz(deger, g.birim, dil, kes);
      const tam = degerYaz(son.d, g.birim, dil, kes);
      const px = sigdir(ctx, tam, 800, g.tip === 'ring' ? u * 13 : u * 24, A.w * (g.tip === 'ring' ? 0.5 : 0.92), c.aile);
      ctx.textAlign = 'center';
      ctx.fillStyle = P.vurguMetin;
      ctx.font = font(800, px, c.aile);
      ctx.fillText(yaz, cx, cy + px * 0.35);
      const lp = sigdir(ctx, son.e, 600, u * 5, A.w * 0.9, c.aile);
      ctx.fillStyle = P.soluk;
      ctx.font = font(600, lp, c.aile);
      ctx.globalAlpha = giris(c, 1, 2);
      ctx.fillText(son.e, cx, cy + px * 0.35 + lp * 1.8 + (g.tip === 'ring' ? Math.min(A.w, A.h) * 0.2 : 0));
      ctx.globalAlpha = 1;
      return;
    }
    const n = nk.length;
    const ust = u * 7, alt = u * 7;
    const gx = A.x + u * 2, gw = A.w - u * 4, gy = A.y + ust, gh = Math.max(u * 10, A.h - ust - alt);
    const maks = Math.max(...nk.map(p => Math.abs(p.d)), 1e-9);
    const aralik = gw / n;
    const etPx = Math.min(u * 3.6, Math.min(...nk.map(p => sigdir(ctx, p.e, 600, u * 3.6, aralik * 0.92, c.aile))));
    const dPx = Math.min(u * 4.4, Math.min(...nk.map(p => sigdir(ctx, degerYaz(p.d, g.birim, dil, kes), 700, u * 4.4, aralik * 0.92, c.aile))));
    ctx.strokeStyle = rgba(P.metin, 0.25);
    ctx.lineWidth = Math.max(1, u * 0.2);
    ctx.beginPath(); ctx.moveTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
    ctx.textAlign = 'center';
    if (g.tip === 'line') {
      const pts = nk.map((p, i) => [gx + aralik * (i + 0.5), gy + gh - gh * Math.abs(p.d) / maks]);
      const ilerle = c.kapak ? 1 : clamp((c.yt - 0.1) / Math.max(0.3, 0.7 * c.sure - 0.1), 0, 1);
      const son = ilerle * (n - 1);
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = u * 0.9;
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n && i - 1 < son; i++) {
        const f = clamp(son - (i - 1), 0, 1);
        ctx.lineTo(pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f);
      }
      ctx.stroke();
      for (let i = 0; i < n; i++) {
        const q = clamp(son - i + 1, 0, 1);
        ctx.globalAlpha = q;
        ctx.fillStyle = P.vurgu;
        ctx.beginPath(); ctx.arc(pts[i][0], pts[i][1], u * 1.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = P.vurguMetin;
        ctx.font = font(700, dPx, c.aile);
        ctx.fillText(degerYaz(nk[i].d * q, g.birim, dil, kes), pts[i][0], pts[i][1] - u * 2.4);
        ctx.fillStyle = P.soluk;
        ctx.font = font(600, etPx, c.aile);
        ctx.fillText(nk[i].e, pts[i][0], gy + gh + etPx * 1.6);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const bw = aralik * 0.62;
    for (let i = 0; i < n; i++) {
      const p = giris(c, i, n);
      const bh = gh * Math.abs(nk[i].d) / maks * p;
      const x = gx + aralik * i + (aralik - bw) / 2;
      ctx.fillStyle = i === n - 1 ? P.vurgu : rgba(P.vurgu, 0.55);
      yuvarlak(ctx, x, gy + gh - bh, bw, Math.max(bh, 0.01), Math.min(u * 1.2, bw / 4) * c.kose);
      ctx.fill();
      ctx.globalAlpha = p;
      ctx.fillStyle = P.vurguMetin;
      ctx.font = font(700, dPx, c.aile);
      ctx.fillText(degerYaz(nk[i].d * p, g.birim, dil, kes), x + bw / 2, gy + gh - bh - u * 1.6);
      ctx.fillStyle = P.soluk;
      ctx.font = font(600, etPx, c.aile);
      ctx.fillText(nk[i].e, x + bw / 2, gy + gh + etPx * 1.6);
      ctx.globalAlpha = 1;
    }
  }

  function diagram(c) {
    const { ctx, P, u } = c, s = c.s;
    const A = baslikAl(c);
    const n = s.dugumler.length, dikey = A.h > A.w * 1.2;
    const kw = dikey ? Math.min(A.w * 0.72, u * 70) : Math.min(A.w / n * 0.8, u * 36);
    const kh = dikey ? Math.min(A.h / n * 0.62, u * 14) : Math.min(A.h * 0.36, u * 16);
    const merkez = s.dugumler.map((_, i) => dikey
      ? [A.x + A.w / 2, A.y + A.h * (i + 0.5) / n]
      : [A.x + A.w * (i + 0.5) / n, A.y + A.h / 2]);
    const pd = s.dugumler.map((_, i) => giris(c, i, n + 1));
    ctx.strokeStyle = rgba(P.vurgu, 0.9);
    ctx.lineWidth = u * 0.5;
    for (const [a, b] of s.baglar) {
      const q = Math.min(pd[a], pd[b]);
      if (q <= 0) continue;
      const [x1, y1] = merkez[a], [x2, y2] = merkez[b];
      ctx.globalAlpha = q;
      ctx.beginPath();
      if (Math.abs(a - b) === 1) {
        ctx.moveTo(x1, y1);
        ctx.lineTo(x1 + (x2 - x1) * q, y1 + (y2 - y1) * q);
      } else {
        const kx = dikey ? A.x + A.w / 2 + kw * 0.75 : (x1 + x2) / 2, ky = dikey ? (y1 + y2) / 2 : A.y + A.h / 2 + kh * 1.4;
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(kx, ky, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) {
      const p = pd[i];
      if (p <= 0) continue;
      const [x, y] = merkez[i];
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(x, y + (1 - p) * u * 4);
      ctx.fillStyle = P.ikincil;
      yuvarlak(ctx, -kw / 2, -kh / 2, kw, kh, u * 2 * c.kose);
      ctx.fill();
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = u * 0.4;
      ctx.stroke();
      const e = s.dugumler[i].e, px = sigdir(ctx, e, 700, Math.min(u * 6, kh * 0.42), kw * 0.7, c.aile);
      ctx.fillStyle = P.metin;
      ctx.font = font(700, px, c.aile);
      ctx.fillText(e, 0, px * 0.35);
      ctx.restore();
    }
  }

  function grid(c) {
    const { ctx, P, u } = c, k = c.s.kartlar;
    const A = baslikAl(c);
    const n = k.length;
    let sut;
    if (c.G.oran === '16:9') sut = n;
    else if (c.G.oran === '9:16') sut = n === 4 ? 2 : 1;
    else sut = n <= 2 ? n : 2;
    const sat = Math.ceil(n / sut), ara = u * 2.4;
    const kw = (A.w - ara * (sut - 1)) / sut, kh = Math.min((A.h - ara * (sat - 1)) / sat, u * 40);
    const y0 = A.y + (A.h - (kh * sat + ara * (sat - 1))) / 2;
    ctx.textBaseline = 'alphabetic';
    for (let i = 0; i < n; i++) {
      const p = giris(c, i, n);
      const x = A.x + (i % sut) * (kw + ara), y = y0 + Math.floor(i / sut) * (kh + ara);
      ctx.save();
      ctx.globalAlpha = p;
      ctx.translate(0, (1 - p) * u * 6);
      ctx.fillStyle = P.ikincil;
      yuvarlak(ctx, x, y, kw, kh, u * 2.2 * c.kose);
      ctx.fill();
      ctx.fillStyle = P.vurgu;
      ctx.fillRect(x + u * 3, y + u * 3, u * 5, u * 0.7);
      const ic = kw - u * 6, bpx = sigdir(ctx, k[i].b, 800, Math.min(u * 6.4, kh * 0.3), ic, c.aile);
      ctx.textAlign = 'left';
      ctx.fillStyle = P.metin;
      ctx.font = font(800, bpx, c.aile);
      const by = k[i].a ? y + u * 5 + bpx * 1.1 : y + kh / 2 + bpx * 0.35;
      ctx.fillText(k[i].b, x + u * 3, by);
      if (k[i].a) {
        const apx = sigdir(ctx, k[i].a, 500, Math.min(u * 3.8, kh * 0.18), ic, c.aile);
        ctx.fillStyle = P.soluk;
        ctx.font = font(500, apx, c.aile);
        ctx.fillText(k[i].a, x + u * 3, by + apx * 1.8);
      }
      ctx.restore();
    }
  }

  const DILLER = { kinetic, data, diagram, grid, kapanis };

  /* sahneCiz(c, i, yerel, sure, kapak) — sahneyi zemininden itibaren çizer (kamera + efekt + dil). */
  function sahneCiz(c, i, yt, sure, kapak) {
    const s = c.film.sahneler[i];
    c.i = i; c.s = s; c.yt = yt; c.sure = sure; c.kapak = !!kapak;
    if (c.paket) paketGorunum(c);
    arkaPlan(c);
    const ctx = c.ctx;
    ctx.save();
    kamera(c);
    efektArka(c);
    ctx.globalAlpha = 1;
    (DILLER[s.tur] || kinetic)(c);
    ctx.globalAlpha = 1;
    efektOn(c);
    ctx.restore();
  }

  /* ---------- paketler ---------- */
  /* desen(ctx, anahtar, boyut, cizici) → küçük döşeme deseni (gren, tarama çizgisi). Döşeme bir kez üretilir (OffscreenCanvas
     ya da gizli canvas), desen ctx başına önbelleklenir; kare başına piksel işlemi yok. Ortam desteklemiyorsa null (paket yedeğe düşer). */
  const DOSEME = new Map();
  const DESEN = typeof WeakMap === 'function' ? new WeakMap() : null;
  function doseme(anahtar, boyut, cizici) {
    let cv = DOSEME.get(anahtar);
    if (cv !== undefined) return cv;
    cv = null;
    try {
      if (typeof OffscreenCanvas === 'function') cv = new OffscreenCanvas(boyut, boyut);
      else if (typeof document !== 'undefined' && document.createElement) { cv = document.createElement('canvas'); cv.width = boyut; cv.height = boyut; }
      const x = cv && cv.getContext ? cv.getContext('2d') : null;
      if (x) cizici(x, boyut); else cv = null;
    } catch (e) { cv = null; }
    if (DOSEME.size > 32) DOSEME.clear();
    DOSEME.set(anahtar, cv);
    return cv;
  }
  function desen(ctx, anahtar, boyut, cizici) {
    if (!ctx || typeof ctx.createPattern !== 'function' || !DESEN) return null;
    let m = DESEN.get(ctx);
    if (!m) { m = new Map(); DESEN.set(ctx, m); }
    let d = m.get(anahtar);
    if (d !== undefined) return d;
    const cv = doseme(anahtar, boyut, cizici);
    try { d = cv ? ctx.createPattern(cv, 'repeat') : null; } catch (e) { d = null; }
    if (m.size > 32) m.clear();
    m.set(anahtar, d);
    return d;
  }
  /* Paket kancalarına verilen salt-okunur yardımcılar (d'nin prototipi). */
  const YARDIM = Object.freeze({ rgba, mulberry32, font, genislik, sigdir, buyuk, clamp, yuvarlak, expoOut, icDis, desen, parlaklik: Palet.parlaklik });
  /* paketGorunum(c) → c.yer (sahnenin yerleşim varyantı, film tohumu + sahne no'dan) ve c.d (kanca görünümü). */
  function paketGorunum(c) {
    const pk = c.paket;
    c.yer = typeof pk.yerlesim === 'function' ? pk.yerlesim((c.tohum + c.i * 7919) >>> 0) || null : null;
    const d = Object.create(YARDIM);
    d.w = c.w; d.h = c.h; d.u = c.u; d.G = c.G; d.P = c.P; d.fps = c.fps; d.kare = c.kare; d.tohum = c.tohum;
    d.dil = c.dil; d.tarz = c.tarz; d.vurus = c.vurus; d.i = c.i; d.s = c.s; d.yt = c.yt; d.sure = c.sure;
    d.kapak = c.kapak; d.p = c.kapak ? 1 : clamp(c.yt / c.sure, 0, 1); d.yer = c.yer; d.n = c.film.sahneler.length;
    d.kutu = yerKutu(c);
    c.d = d;
  }
  /* paketBul(tarz) → kayıttaki paket ya da null. Eski üç tarz hiç aranmaz. */
  function paketBul(tarz) {
    if (ESKI_TARZ[tarz] || typeof paketKaydi !== 'function') return null;
    const K = paketKaydi();
    const p = K && typeof K.al === 'function' ? K.al(tarz) : null;
    return p && typeof p === 'object' ? p : null;
  }

  /* ---------- geçişler ---------- */
  function gecisCiz(c, b, gk, N) {
    const { ctx, P, w, h, u } = c, K = c.K;
    const g = c.film.sahneler[b.i].gecis;
    const p = clamp((gk + 1) / (N + 1), 0, 1), e = icDis(p);
    const onceki = () => sahneCiz(c, b.i - 1, K[b.i - 1].kare / c.fps, K[b.i - 1].kare / c.fps, false);
    const simdi = () => sahneCiz(c, b.i, b.yerel, b.sure, false);
    ctx.save();
    if (g === 'flash') {
      simdi();
      ctx.globalAlpha = Math.pow(1 - p, 2) * 0.9;
      ctx.fillStyle = P.metin;
      ctx.fillRect(0, 0, w, h);
    } else if (g === 'flood') {
      if (p < 0.5) {
        onceki();
        ctx.fillStyle = P.vurgu;
        const hh = h * icDis(p * 2);
        ctx.fillRect(0, h - hh, w, hh);
      } else {
        simdi();
        ctx.fillStyle = P.vurgu;
        ctx.fillRect(0, 0, w, h * (1 - icDis((p - 0.5) * 2)));
      }
    } else if (g === 'flip') {
      ctx.fillStyle = P.zemin;
      ctx.fillRect(0, 0, w, h);
      const sx = Math.max(0.001, Math.abs(Math.cos(Math.PI * p)));
      ctx.translate(w / 2, 0); ctx.scale(sx, 1); ctx.translate(-w / 2, 0);
      if (p < 0.5) onceki(); else simdi();
    } else if (g === 'iris') {
      onceki();
      const R = e * Math.hypot(w, h) / 2;
      ctx.save();
      ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(0.5, R), 0, Math.PI * 2); ctx.clip();
      simdi();
      ctx.restore();
      ctx.strokeStyle = P.vurgu;
      ctx.lineWidth = u * 0.8;
      ctx.beginPath(); ctx.arc(w / 2, h / 2, Math.max(0.5, R), 0, Math.PI * 2); ctx.stroke();
    } else if (g === 'whip') {
      ctx.save(); ctx.translate(-e * w, 0); onceki(); ctx.restore();
      ctx.save(); ctx.translate((1 - e) * w, 0); simdi(); ctx.restore();
      const r = mulberry32(c.tohum + c.kare);
      ctx.fillStyle = rgba(P.metin, 0.12 * Math.sin(Math.PI * p));
      for (let i = 0; i < 6; i++) ctx.fillRect(0, r() * h, w, u * (0.2 + r() * 0.6));
    } else {
      ctx.save(); ctx.translate(0, -e * h); onceki(); ctx.restore();
      ctx.save(); ctx.translate(0, (1 - e) * h); simdi(); ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- üst katman: rozet, kulp, güvenli alan çerçevesi ---------- */
  function rozet(c, yazi) {
    const { ctx, P, G, u } = c;
    const px = u * 2.6, wt = 600;
    const gw = genislik(ctx, yazi, wt) * px, pw = gw + u * 3.2, ph = px * 1.9;
    const x = G.x + G.w - pw, y = G.y;
    ctx.fillStyle = rgba(P.zemin, 0.82);
    yuvarlak(ctx, x, y, pw, ph, ph / 2);
    ctx.fill();
    ctx.strokeStyle = rgba(P.metin, 0.35);
    ctx.lineWidth = Math.max(1, u * 0.15);
    ctx.stroke();
    ctx.fillStyle = P.metin;
    ctx.font = font(wt, px);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(yazi, x + pw / 2, y + ph / 2 + px * 0.35);
  }
  function kulp(c, yazi) {
    const { ctx, P, G, u } = c;
    const px = sigdir(ctx, yazi, 600, u * 3, G.w * 0.5);
    ctx.fillStyle = P.soluk;
    ctx.font = font(600, px);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(yazi, G.x, G.y + px);
  }
  function cerceve(c) {
    const { ctx, P, G, u } = c;
    ctx.strokeStyle = rgba(P.metin, 0.35);
    ctx.lineWidth = Math.max(1, u * 0.18);
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([u * 1.4, u * 1.4]);
    ctx.strokeRect(G.x, G.y, G.w, G.h);
    if (typeof ctx.setLineDash === 'function') ctx.setLineDash([]);
  }

  /* ciz(ctx, film, t, olcu?) → { sahne, kare, toplamKare, temsili }
     olcu: { w, h (yoksa ctx.canvas), fps=30, onizleme (güvenli alan çerçevesi), kulp ("@hesap" yazısı) }.
     film: aivideoTemizle çıktısı (SMC-AV v1). t saniye; filmin dışındaysa ilk/son kareye kıstırılır. */
  function ciz(ctx, film, t, olcu) {
    olcu = olcu || {};
    const cv = ctx.canvas || {};
    const w = olcu.w || cv.width || 1080, h = olcu.h || cv.height || 1920, fps = olcu.fps || FPS;
    const D = durum(film, fps);
    const b = Sema.sahneBul(film, t, fps, D.K);
    const G = guvenliAlan(w, h);
    const c = {
      ctx, film, P: D.P, K: D.K, w, h, G, u: Math.min(w, h) / 100, fps, kare: b.kare, tohum: D.tohum,
      dil: film.dil === 'en' ? 'en' : 'tr', tarz: film.tarz || 'kinetik', vurus: 60 / film.bpm,
      i: 0, s: null, yt: 0, sure: 1, kapak: false,
    };
    /* Paket alanları; paket yoksa eski değerler (GIRIS, 1, expoOut) — eski tarzların çıktısı birebir aynı. */
    const pk = paketBul(c.tarz);
    c.paket = pk;
    c.tipo = pk && pk.tipo || null;
    c.aile = c.tipo && c.tipo.aile || null;
    c.gs = pk && pk.girisSure > 0 ? pk.girisSure : GIRIS;
    c.gecikme = pk && pk.gecikme > 0 ? pk.gecikme : 1;
    c.yumusat = pk && typeof pk.yumusat === 'function' ? pk.yumusat : null;
    c.kose = pk && typeof pk.kose === 'number' ? pk.kose : 1;
    c.yer = null; c.d = null;
    ctx.save();
    if (typeof ctx.setTransform === 'function') ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    if (b.kare === 0) sahneCiz(c, 0, b.sure, b.sure, true);
    else {
      const N = GECIS_KARE[film.sahneler[b.i].gecis] || 0, gk = b.kare - D.K[b.i].bas;
      if (b.i > 0 && gk < N) gecisCiz(c, b, gk, N);
      else sahneCiz(c, b.i, b.yerel, b.sure, false);
    }
    ctx.globalAlpha = 1;
    if (c.paket && c.paket.ust && c.d) {
      ctx.save();
      c.paket.ust(ctx, c.d);
      ctx.restore();
      ctx.globalAlpha = 1;
    }
    const sg = film.sahneler[b.i].grafik, temsili = !!(sg && !sg.kaynakli);
    if (temsili) rozet(c, ROZET[c.dil]);
    if (typeof olcu.kulp === 'string' && olcu.kulp) kulp(c, olcu.kulp);
    if (olcu.onizleme) cerceve(c);
    ctx.restore();
    return { sahne: b.i, kare: b.kare, toplamKare: b.toplamKare, temsili };
  }

  /* olcuSec(oran) → { w, h } referans çıktı ölçüsü */
  const olcuSec = oran => { const o = ORANLAR[oran] || ORANLAR['9:16']; return { w: o.w, h: o.h }; };
  const kareSayisi = (film, fps) => { const K = Sema.sahneKareleri(film, fps || FPS), s = K[K.length - 1]; return s.bas + s.kare; };

  return {
    FPS, ORANLAR, GECIS_KARE, DILLER: Object.keys(DILLER), ciz, guvenliAlan, oranBul, olcuSec, kareSayisi, mulberry32, fontlarHazir,
  };
});
