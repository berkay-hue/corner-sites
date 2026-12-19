/* aivideo-altyazi.js — SmcAvAltyazi (F18-1): seslendirmenin kelime zamanlarıyla kelime kelime yakılan altyazı. Ağ yok, DOM yok.
   - Kelime zamanları sunucudan gelir (/gen/tts zaman:true → x-ses-kelime; SmcAvSeslendir.kelimeCoz → [{k, b, s}] sn, klibe göre).
   - cizelge(klipler, filmSure) → {gruplar, araliklar}: her klip sahnesinin başına (bas) yerleşir; klip sahnesine sığmıyorsa ses
     SmcAvSes.seslendirmeYerlestir'deki gibi en çok ×1,15 hızlanır (hizUyar aynısı) → kelime zamanı bas + t / oran; sonraki klibin
     başında (ya da film sonunda) kesilir. Kelimesiz klip (eski önbellek, bayrak kapalı, alignment yok) aralık üretmez → o sahnede
     eski sahne altyazısı (aivideo-disa altyaziCiz) aynen çizilir.
   - Gruplar ≤ 3 kelime / ≤ 18 harf; cümle sonu (. ! ? … :) ya da 0,5 sn'den uzun duraksama yeni grup açar.
   - Konum (§2F güvenli alan): kutunun alt kenarı platformun alt arayüz bölgesinin hemen üstünde. SmcAvPlatform (F18-6) yüklüyse
     altyaziY/guvenliAlan, yoksa 9:16'da IG/TikTok/Shorts birleşik en kötü durum (alt 480, sağ 140, sol 60 / 1080×1920), öteki
     oranlarda alt %10, yanlar %5 (LinkedIn). Alttaki logo kutuyu yukarı iter (taban). Kutu hiçbir zaman alt arayüz bölgesine girmez.
   - ciz(ctx, cz, t, w, h, {taban, platform}) → true: t kelimeli bir klibin aralığında (sahne altyazısı çizilmez); false: geri dönüş.
   Klasik <script defer> ile aivideo-seslendir.js'ten sonra, aivideo-disa.js'ten önce yüklenir; tek genel ad window.SmcAvAltyazi.
   Node testinde module.exports. */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const api = kur(kok);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvAltyazi) kok.SmcAvAltyazi = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';

  const GRUP_KELIME = 3, GRUP_HARF = 18, DURAKSAMA = 0.5, TUT = 0.6, SON_TUT = 0.35, HIZ_TAVAN = 1.15;
  const VURGU = '#ffb71b', YAZI = '#ffffff', ZEMIN = 'rgba(0,0,0,0.66)', VURGU_YAZI = '#14110a';
  /* §2F 1080×1920 referansı: IG Reels alt 420 / TikTok 480 / Shorts 400 → birleşik 480; sağ 140 (TikTok), sol 60 */
  const DIKEY = Object.freeze({ w: 1080, h: 1920, alt: 480, sag: 140, sol: 60 });
  const YATAY_ALT = 0.1, YATAY_YAN = 0.05;
  const CUMLE = /[.!?…:]["'”’»)]*$/;

  /* hizUyar — SmcAvSes.hizUyar ile birebir (ses dışa aktarmada bu oranla hızlanır); SmcAvSes yüklüyse onu kullanır */
  function hizUyarYerel(kaynakSn, yerSn) {
    if (!(kaynakSn > 0)) return 1;
    const r = Math.min(HIZ_TAVAN, kaynakSn / Math.max(0.5, yerSn - 0.4));
    return r > 1.02 ? r : 1;
  }
  const hizUyar = (a, b) => {
    const S = kok && kok.SmcAvSes;
    return S && typeof S.hizUyar === 'function' ? S.hizUyar(a, b) : hizUyarYerel(a, b);
  };
  const sureAl = b => (b && typeof b.duration === 'number' && isFinite(b.duration) ? b.duration
    : b && b.length > 0 && b.sampleRate > 0 ? b.length / b.sampleRate : 0);

  /* cizelge(klipler[{bas, bit, buffer, kelimeler:[{k,b,s}]|null}], filmSure) → {gruplar:[{b, s, son, k:[{k,b,s}]}], araliklar:[[b, s]]} | null */
  function cizelge(klipler, filmSure) {
    const L = (Array.isArray(klipler) ? klipler : []).filter(x => x && Number.isFinite(x.bas)).slice().sort((a, b) => a.bas - b.bas);
    const F = Number.isFinite(filmSure) && filmSure > 0 ? filmSure : Infinity;
    const gruplar = [], araliklar = [];
    for (let q = 0; q < L.length; q++) {
      const kl = L[q], K = Array.isArray(kl.kelimeler) ? kl.kelimeler : null;
      if (!K || !K.length) continue;
      const bas = Math.max(0, kl.bas);
      if (bas >= F) continue;
      const sinir = Math.min(F, q + 1 < L.length ? Math.max(bas, L[q + 1].bas) : F);
      const oran = Number.isFinite(kl.bit) && kl.bit > kl.bas ? hizUyar(sureAl(kl.buffer), kl.bit - kl.bas) : 1;
      const W = [];
      for (const e of K) {
        if (!e || typeof e.k !== 'string' || !e.k) continue;
        const b = bas + e.b / oran;
        if (!(b < sinir)) break;
        W.push({ k: e.k, b, s: Math.min(sinir, Math.max(b, bas + e.s / oran)) });
      }
      if (!W.length) continue;
      /* aralık: sahne (bit) ya da son kelime + tutma, hangisi geçse; sonraki klipte biter */
      const aBit = Math.min(sinir, Math.max(Number.isFinite(kl.bit) ? kl.bit : 0, W[W.length - 1].s + SON_TUT));
      araliklar.push([bas, aBit]);
      const ilk = gruplar.length;
      let g = null;
      const yeni = () => { g = { b: 0, s: 0, son: 0, k: [] }; gruplar.push(g); };
      for (let i = 0; i < W.length; i++) {
        const x = W[i], onc = i ? W[i - 1] : null;
        const harf = g ? g.k.reduce((n, y) => n + y.k.length + 1, 0) + x.k.length : 0;
        if (!g || g.k.length >= GRUP_KELIME || (g.k.length && harf > GRUP_HARF) || (onc && (CUMLE.test(onc.k) || x.b - onc.s > DURAKSAMA))) yeni();
        if (!g.k.length) g.b = x.b;
        g.k.push(x); g.s = Math.max(g.s, x.s);
      }
      /* görünme sonu: sonraki grup yakınsa ona kadar (titreme yok), değilse son kelimeden SON_TUT sonra; aralık dışına taşmaz */
      for (let i = ilk; i < gruplar.length; i++) {
        const G = gruplar[i], N = i + 1 < gruplar.length ? gruplar[i + 1] : null;
        G.son = Math.min(aBit, N && N.b - G.s <= TUT ? N.b : G.s + SON_TUT);
        if (G.son < G.s) G.son = Math.min(aBit, G.s);
      }
    }
    return araliklar.length ? { gruplar, araliklar } : null;
  }

  /* kapsar(cz, t) → t kelimeli bir klibin aralığında mı */
  function kapsar(cz, t) {
    if (!cz || !Array.isArray(cz.araliklar)) return false;
    for (const a of cz.araliklar) if (t >= a[0] && t < a[1]) return true;
    return false;
  }
  /* grupBul(cz, t) → {g, etkin} | null — etkin: başlamış son kelimenin sırası */
  function grupBul(cz, t) {
    if (!cz || !Array.isArray(cz.gruplar)) return null;
    for (const g of cz.gruplar) {
      if (t < g.b) return null;
      if (t < g.son) {
        let e = 0;
        for (let i = 0; i < g.k.length; i++) if (g.k[i].b <= t) e = i;
        return { g, etkin: e };
      }
    }
    return null;
  }

  /* guvenliAlt(w, h, platform?) → {alt, sol, sag} px — alt: kutunun alt kenarının en aşağı gidebileceği y */
  function guvenliAlt(w, h, platform) {
    const P = kok && kok.SmcAvPlatform;
    if (platform && P && typeof P.altyaziY === 'function' && typeof P.guvenliAlan === 'function') {
      const y = P.altyaziY(platform, w, h), g = P.guvenliAlan(platform, w, h);
      if (typeof y === 'number' && isFinite(y) && g) return { alt: Math.min(y, h - g.alt), sol: g.sol, sag: g.sag };
    }
    if (h / w > 1.6) {
      return { alt: Math.round(h - DIKEY.alt * h / DIKEY.h), sol: Math.round(DIKEY.sol * w / DIKEY.w), sag: Math.round(DIKEY.sag * w / DIKEY.w) };
    }
    const yan = Math.round(w * YATAY_YAN);
    return { alt: Math.round(h * (1 - YATAY_ALT)), sol: yan, sag: yan };
  }

  function yuvarlak(ctx, x, y, w, h, r) {
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(x, y, w, h, r);
    else {
      ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    }
    ctx.fill();
  }
  const fontYaz = fs => '800 ' + fs + 'px "Manrope", system-ui, -apple-system, "Segoe UI", Arial, sans-serif';

  /* yerlesim(ctx, kelimeler, maxW, fs0) → {fs, satirlar:[[{k, w}]], bosluk} — sığmazsa önce küçülür (≥ %72), sonra iki satıra
     kırılır; kırılımdan sonra en geniş satır (ör. tek uzun kelime) yine maxW'yi aşarsa yazı orantılı küçültülür (taşma yok) */
  function yerlesim(ctx, K, maxW, fs0) {
    const olc = f => {
      ctx.font = fontYaz(f);
      return { bos: Math.max(ctx.measureText(' ').width, f * 0.4), W: K.map(k => ({ k, w: ctx.measureText(k).width })) };
    };
    const gen = (s, bos) => s.reduce((n, x) => n + x.w, 0) + bos * (s.length - 1);
    let fs = fs0;
    for (let d = 0; d < 8; d++) {
      const { bos, W } = olc(fs);
      if (gen(W, bos) <= maxW) return { fs, satirlar: [W], bosluk: bos };
      if (fs <= Math.round(fs0 * 0.72) || d === 7) {
        /* iki satır: dengeli kırılım (kırılım yeri i; tek kelimede kırılım yok) */
        let en = null;
        for (let i = 1; i < W.length; i++) {
          const m = Math.max(gen(W.slice(0, i), bos), gen(W.slice(i), bos));
          if (!en || m < en.m) en = { m, i };
        }
        const bol = (W2) => en ? [W2.slice(0, en.i), W2.slice(en.i)] : [W2];
        let L = { fs, satirlar: bol(W), bosluk: bos };
        for (let k = 0; k < 4; k++) {
          const m = Math.max.apply(null, L.satirlar.map(s => gen(s, L.bosluk)));
          if (!(m > maxW) || L.fs <= 1) break;
          const f2 = Math.max(1, Math.min(L.fs - 1, Math.floor(L.fs * maxW / m)));
          const o = olc(f2);
          L = { fs: f2, satirlar: bol(o.W), bosluk: o.bos };
        }
        ctx.font = fontYaz(L.fs);
        return L;
      }
      fs = Math.max(Math.round(fs0 * 0.72), Math.round(fs * 0.92));
    }
    return { fs, satirlar: [K.map(k => ({ k, w: 0 }))], bosluk: 0 };
  }

  /* kutu(ctx, bul, w, h, o) → {x, y, gen, yuk, alt, …} — çizimsiz yerleşim (test + ciz); bul = grupBul çıktısı */
  function kutu(ctx, bul, w, h, o) {
    const g = guvenliAlt(w, h, o && o.platform);
    let alt = g.alt;
    const taban = o && typeof o.taban === 'number' && isFinite(o.taban) ? o.taban : null;
    if (taban !== null && taban < alt) alt = Math.max(Math.round(h * 0.3), taban);
    const yari = Math.max(10, Math.min(w / 2 - g.sol, w - g.sag - w / 2)), fs0 = Math.round(Math.min(w, h) * 0.058);
    const pad = Math.round(fs0 * 0.45), maxW = yari * 2 - pad * 2;
    const L = yerlesim(ctx, bul.g.k.map(x => x.k), maxW, fs0);
    const lh = Math.round(L.fs * 1.25);
    const genis = Math.min(yari * 2, Math.max.apply(null, L.satirlar.map(s => s.reduce((n, x) => n + x.w, 0) + L.bosluk * (s.length - 1))) + pad * 2);
    const yuk = L.satirlar.length * lh + pad;
    return { x: w / 2 - genis / 2, y: alt - yuk, gen: genis, yuk, alt, L, lh, pad, sol: g.sol, sag: g.sag };
  }

  /* ciz(ctx, cz, t, w, h, {taban, platform}) → boolean (true: bu an kelime altyazısının; sahne altyazısı çizilmez) */
  function ciz(ctx, cz, t, w, h, o) {
    if (!kapsar(cz, t)) return false;
    const bul = grupBul(cz, t);
    if (!bul) return true;
    ctx.save();
    const K = kutu(ctx, bul, w, h, o || {});
    ctx.font = fontYaz(K.L.fs);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ZEMIN;
    yuvarlak(ctx, K.x, K.y, K.gen, K.yuk, Math.round(K.L.fs * 0.3));
    let sira = 0;
    K.L.satirlar.forEach((s, i) => {
      const sg = s.reduce((n, x) => n + x.w, 0) + K.L.bosluk * (s.length - 1);
      let x = w / 2 - sg / 2;
      const y = K.y + K.pad / 2 + K.lh * i + K.lh / 2;
      for (const p of s) {
        if (sira === bul.etkin) {
          const px = Math.round(K.L.fs * 0.14);
          ctx.fillStyle = VURGU;
          yuvarlak(ctx, x - px, y - K.lh / 2 + px / 2, p.w + px * 2, K.lh - px, Math.round(K.L.fs * 0.2));
          ctx.fillStyle = VURGU_YAZI;
        } else ctx.fillStyle = YAZI;
        ctx.fillText(p.k, x, y);
        x += p.w + K.L.bosluk; sira++;
      }
    });
    ctx.restore();
    return true;
  }

  return Object.freeze({
    GRUP_KELIME, GRUP_HARF, DURAKSAMA, DIKEY, VURGU,
    hizUyarYerel, cizelge, kapsar, grupBul, guvenliAlt, kutu, ciz,
  });
});
