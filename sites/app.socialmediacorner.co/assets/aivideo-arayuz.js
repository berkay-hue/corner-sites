/* SMC AI Video — arayüz yardımcıları (F8d). window.SmcAvArayuz; Node'da module.exports (testler).
   segment / kart / palet: yerel radio grubu (fieldset + legend). Döndürülen fieldset'in .value'su select gibi çalışır:
   okuma seçili radyonun değeri, yazma eşleşen radyoyu işaretler ve change TETİKLEMEZ (yenidenKur gibi). Radyoların change
   olayı fieldset'e kabarır: kok.addEventListener('change', …) select'teki gibi kalır. Ok tuşları yerel radio davranışıdır.
   temaUygula: seçili paletin vurgu/zemin rengini CSS değişkeni olarak yazar (--av-vurgu, --av-onizleme-zemin); anahtar
   değişmediyse dokunmaz. Renkler çalışma anında SmcAvPalet'ten gelir; bu dosyada renk sabiti yok.
   Güvenlik: DOM yalnız createElement/textContent/setAttribute; stil yalnız style.setProperty('--…'). */
(function (kok, kur) {
  'use strict';
  const api = kur(kok);
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (kok && !kok.SmcAvArayuz) kok.SmcAvArayuz = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok) {
  'use strict';

  let sayac = 0, cizUyar = 0;
  /* F10 U1: önizleme çizim hatası seçiciyi/örneği bozmaz ama sessiz de kalmaz — sayfa başına tek uyarı */
  const cizHata = e => { if (!cizUyar++ && kok.console && typeof kok.console.warn === 'function') kok.console.warn('[aivideo] stil önizlemesi çizilemedi', e); };
  const uid = o => 'avr-' + o + '-' + (++sayac);
  function el(ad, sinif, yazi) {
    const e = kok.document.createElement(ad);
    if (sinif) e.className = sinif;
    if (yazi != null) e.textContent = yazi;
    return e;
  }
  const RENK = /^#[0-9a-f]{6}$/i;

  /* seçenek alt satırları (TR/EN): süre ve stil segmentlerinde ikinci satır */
  const ALT = {
    sure: { 15: ['kısa kanca', 'short hook'], 30: ['çoğu konu', 'most topics'], 45: ['ayrıntılı', 'in depth'], 60: ['anlatım', 'explainer'] },
    tarz: {
      oto: ['Konuya göre AI seçer', 'AI picks for the topic'], kinetik: ['Büyük, hareketli yazı', 'Bold moving type'], veri: ['Grafik ve sayılar', 'Charts and numbers'],
      kurumsal: ['Sakin ve düzenli', 'Calm and tidy'], neon: ['Parlayan, hızlı', 'Glowing and fast'], editoryal: ['Dergi düzeni', 'Magazine layout'],
      brutal: ['Sert, kalın, büyük harf', 'Hard cuts, bold caps'], minimal: ['Tek mesaj, bol boşluk', 'One message, lots of space'],
      pop: ['Renkli ve sekmeli', 'Colorful and bouncy'], sinematik: ['Film havası', 'Film look'], retro: ['Daktilo, eski ekran', 'Typewriter, old screen'],
      organik: ['Yumuşak, doğal', 'Soft and natural'],
    },
  };

  /* değer özelliği: get seçili radyonun değeri (yoksa ''), set eşleşeni işaretler; eşleşme yoksa kurulumdaki gibi ilk
     seçeneğe düşer (eski taslakta kaldırılmış anahtar seçimsiz kalmasın); olay yok */
  function degerBagla(fs, radyolar) {
    Object.defineProperty(fs, 'value', {
      configurable: true,
      get() { for (const r of radyolar) if (r.checked) return r.value; return ''; },
      set(v) {
        const s = String(v), m = radyolar.find(r => r.value === s) || radyolar[0];
        radyolar.forEach(r => { r.checked = r === m; });
      },
    });
    fs.radyolar = radyolar;
  }

  /* ortak iskelet: fieldset.cipler + legend (+ipucu) ; her seçenek için kur(x, radyo) etiketi doldurur */
  function iskelet(o, sinif, siraSinif, kurEtiket) {
    const fs = el('fieldset', 'cipler av-secici ' + sinif + (o.sinif ? ' ' + o.sinif : ''));
    fs.appendChild(el('legend', o.ust ? 'av-grup-baslik' : null, o.baslik));
    const liste = Array.isArray(o.liste) ? o.liste : [];
    const sira = el('div', siraSinif);
    sira.setAttribute('data-n', String(liste.length));
    const ad = uid('g'), hedef = String(o.deger), radyolar = [];
    liste.forEach(x => {
      const deger = String(x[0]);
      const c = el('div', sinif === 'av-paletler' ? 'av-pcip' : 'cip');
      const r = el('input'), lb = el('label');
      r.type = 'radio'; r.name = ad; r.value = deger; r.id = uid('r'); r.checked = deger === hedef;
      /* radyoda Enter, tarayıcıda formu örtük gönderir (AI brif formu = ücretli plan isteği): seçim Space/oklarla */
      r.addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
      lb.setAttribute('for', r.id);
      kurEtiket(lb, x, deger, c);
      c.appendChild(r); c.appendChild(lb); sira.appendChild(c); radyolar.push(r);
    });
    /* select gibi: eşleşme yoksa ilk seçenek seçili */
    if (radyolar.length && !radyolar.some(r => r.checked)) radyolar[0].checked = true;
    fs.appendChild(sira);
    if (o.ipucu) {
      const p = el('p', 'ipucu', o.ipucu); p.id = uid('i');
      fs.setAttribute('aria-describedby', p.id); fs.appendChild(p);
    }
    degerBagla(fs, radyolar);
    return fs;
  }

  /* segment({baslik, liste:[[deger, etiket, alt?]], deger, ipucu?, sinif?, ust?, alt?:'sure'|'tarz', EN?}) */
  function segment(o) {
    const A = o.alt && ALT[o.alt];
    return iskelet(o, 'av-segment', 'cip-sira st-bolum', (lb, x, deger) => {
      lb.appendChild(el('span', null, x[1]));
      const alt = x[2] || (A && A[deger] ? A[deger][o.EN ? 1 : 0] : '');
      if (alt) lb.appendChild(el('small', null, alt));
    });
  }

  /* kart({baslik, liste:[['9:16','9:16 dikey'],…], deger, ipucu?, ust?}) — oran kartları; simge CSS'te data-oran'dan */
  function kart(o) {
    return iskelet(o, 'av-oran-kartlar', 'cip-sira st-bolum', (lb, x, deger, c) => {
      c.setAttribute('data-oran', deger);
      const et = String(x[1]);
      const bas = et.indexOf(deger + ' ') === 0;
      lb.appendChild(el('span', 'av-oran-ad', bas ? deger : et));
      if (bas) lb.appendChild(el('small', null, et.slice(deger.length + 1)));
    });
  }

  /* tarzSec({EN, baslik, liste:[[deger, ad]], deger, ust?, M, S, AZ, palet?:()=>({palet, renkler}), raf?, caf?, IO?})
     F9D3 hareket paketi kartları: segment ile aynı radio grubu ve .value/change sözleşmesi. Her kartta aria-hidden küçük
     16:9 tuval; kart görünür olunca (IntersectionObserver) motor tek duran kare çizer. Yalnız üstüne gelinen ya da odaklanan
     kart kısa döngüde oynar (aynı anda en çok bir; saniyede ≤30 çizim). AZ'de rAF hiç istenmez. 'oto' kartı oynarken
     paketler sırayla döner. fs.yenile(): çizilmiş kartları yeniden çizer (palet değişince); fs.kapat(): gözlemci + döngü.
     F9 düzeltme: dokunmatikte (hover:none, AZ değil) üstüne gelme olmadığından seçili kart görünürken kendiliğinden oynar;
     tarzKapat() açık tüm seçicileri kapatır (goster ekranı değiştirirken çağırır; ayrılmış seçici gözlemcide de kapanır). */
  const TARZ_DONGU = 6, OTO_ADIM = 1.6;
  let acikTarzlar = [];
  function tarzKapat() { const l = acikTarzlar; acikTarzlar = []; l.forEach(f => { try { f.kapat(); } catch (_) { /* yut */ } }); }
  function tarzSec(o) {
    const EN = !!o.EN, M = o.M, S = o.S, A = ALT.tarz;
    const raf = o.raf || (kok.requestAnimationFrame ? f => kok.requestAnimationFrame(f) : null);
    const caf = o.caf || (kok.cancelAnimationFrame ? id => kok.cancelAnimationFrame(id) : () => {});
    const kartlar = [], filmler = {}, PAKET = (S && S.TARZ) || [];
    const fs = iskelet(o, 'av-tarzlar', 'av-tarz-izgara', (lb, x, deger, c) => {
      c.setAttribute('data-tarz', deger);
      const cv = el('canvas', 'av-tarz-tuval'); cv.setAttribute('aria-hidden', 'true'); cv.width = 320; cv.height = 180;
      lb.appendChild(cv);
      if (deger === 'oto') { const ai = el('span', 'av-tarz-ai', 'AI'); ai.setAttribute('aria-hidden', 'true'); lb.appendChild(ai); }
      lb.appendChild(el('span', 'av-tarz-ad', x[1]));
      const alt = A[deger];
      if (alt) lb.appendChild(el('small', null, alt[EN ? 1 : 0]));
      kartlar.push({ c, cv, deger, cizildi: false });
    });
    /* örnek film: ilk şablon, 15 sn, kartın paketi; palet seçiliyse onunla (önbellek anahtarı tarz|palet|renkler) */
    function filmAl(tarz) {
      let p = null;
      try { p = typeof o.palet === 'function' ? o.palet() : null; } catch (_) { p = null; }
      const pk = p && p.palet ? String(p.palet) : '', rk = p && Array.isArray(p.renkler) ? p.renkler.join(',') : '';
      const a = tarz + '|' + pk + '|' + rk;
      if (filmler[a] !== undefined) return filmler[a];
      let r = null;
      try {
        const sb = S && S.SABLONLAR && S.SABLONLAR[0];
        const ayar = { dil: EN ? 'en' : 'tr', sure: 15, tarz };
        if (pk) { ayar.palet = pk; if (rk) ayar.renkler = p.renkler.slice(0, 3); }
        let u = sb ? S.sablonUret(sb.id, {}, ayar) : null;
        /* geçersiz palet (ör. tek marka rengi) önizlemeyi boşaltmasın: varsayılan paletle dene */
        if (sb && pk && !(u && u.ok)) u = S.sablonUret(sb.id, {}, { dil: ayar.dil, sure: 15, tarz });
        if (u && u.ok) {
          const f = u.film;
          const K = S.sahneKareleri(f, 30), s = K[K.length - 1];
          r = { film: f, ilk: K[0] ? K[0].kare / 30 : 1, sure: s ? (s.bas + s.kare) / 30 : 1 };
        }
      } catch (_) { r = null; }
      filmler[a] = r;
      return r;
    }
    function cizK(k, tarz, t) {
      if (kapali) return; /* kapandıktan sonra (yenile/fontlar) önbelleği yeniden doldurma */
      const f = filmAl(tarz);
      if (!f || !M || !M.ciz) return;
      try { M.ciz(k.cv.getContext('2d'), f.film, t == null ? f.ilk * 0.75 : t, { fps: 30, w: k.cv.width, h: k.cv.height }); } catch (e) { cizHata(e); /* önizleme hatası seçiciyi bozmasın */ }
    }
    const tarzOf = k => (k.deger === 'oto' ? (PAKET[0] || 'kinetik') : k.deger);
    function duran(k) { k.cizildi = true; cizK(k, tarzOf(k), null); }
    let aktif = null, id = 0, bas = 0, sonKare = -1, io = null, kapali = false;
    function dur() {
      if (id) caf(id); id = 0;
      const k = aktif; aktif = null; sonKare = -1;
      if (k) duran(k);
    }
    function adim(an) {
      id = 0;
      if (!aktif || kapali) return;
      if (fs.isConnected === false) { kapat(); return; }
      const t = Math.max(0, (an - bas) / 1000), q = Math.floor(t * 30);
      if (q !== sonKare) {
        sonKare = q;
        if (aktif.deger === 'oto' && PAKET.length) {
          const i = Math.floor(t / OTO_ADIM) % PAKET.length, f = filmAl(PAKET[i]);
          cizK(aktif, PAKET[i], f ? f.ilk * 0.35 + (t % OTO_ADIM) : 0);
        } else {
          const f = filmAl(aktif.deger), d = f ? Math.min(f.sure, TARZ_DONGU) : TARZ_DONGU;
          cizK(aktif, aktif.deger, t % d);
        }
      }
      id = raf(adim);
    }
    function basla(k) {
      if (o.AZ || !raf || kapali || aktif === k) return;
      dur(); aktif = k; sonKare = -1;
      bas = kok.performance ? kok.performance.now() : 0;
      id = raf(adim);
    }
    /* dokunmatik: hover yok → seçili kart görünürken oynar, odaktan çıkınca da durmaz */
    let dokun = false;
    try { dokun = !o.AZ && !!raf && typeof kok.matchMedia === 'function' && kok.matchMedia('(hover: none)').matches; } catch (_) { dokun = false; }
    const secili = () => kartlar.find(k => k.deger === fs.value) || null;
    kartlar.forEach(k => {
      const git = () => basla(k), birak = () => { if (aktif === k && !(dokun && secili() === k)) dur(); };
      k.c.addEventListener('mouseenter', git); k.c.addEventListener('mouseleave', birak);
      k.c.addEventListener('focusin', git); k.c.addEventListener('focusout', birak);
    });
    if (dokun) fs.addEventListener('change', () => { const k = secili(); if (k && k.gorunur !== false) basla(k); });
    /* tembel ilk çizim: görünür olunca duran kare; görünmez olunca oynayan kart durur */
    const IOc = o.IO || kok.IntersectionObserver;
    if (IOc) {
      io = new IOc(gl => {
        /* seçici DOM'dan ayrıldıysa (ekran değişti, kart oynamıyordu) gözlemci + önbellek bırakılır */
        if (fs.isConnected === false) { kapat(); return; }
        gl.forEach(g => {
          const k = kartlar.find(x => x.c === g.target);
          if (!k) return;
          k.gorunur = !!g.isIntersecting;
          if (g.isIntersecting) { if (!k.cizildi) duran(k); if (dokun && secili() === k) basla(k); } else if (aktif === k) dur();
        });
      }, { rootMargin: '120px' });
      kartlar.forEach(k => io.observe(k.c));
    } else kartlar.forEach(duran);
    if (M && M.fontlarHazir) M.fontlarHazir().then(() => { kartlar.forEach(k => { if (k.cizildi && k !== aktif) duran(k); }); }, () => {});
    function kapat() {
      kapali = true; if (id) caf(id); id = 0; aktif = null; if (io) io.disconnect(); io = null;
      acikTarzlar = acikTarzlar.filter(x => x !== fs);
      for (const a in filmler) delete filmler[a];
    }
    fs.yenile = function () { kartlar.forEach(k => { if (k.cizildi && k !== aktif) duran(k); }); };
    fs.kapat = kapat;
    fs.oynayan = () => (aktif && id ? aktif.deger : '');
    acikTarzlar.push(fs);
    return fs;
  }

  /* palet({baslik, liste:[[anahtar, ad]], deger, ust?, cozum:(anahtar)=>{zemin, metin, vurgu}}) — renk noktalı çipler.
     kok.yenile(): noktaları cozum'dan yeniden boyar (marka renkleri değişince). */
  function palet(o) {
    const noktalar = {};
    const fs = iskelet(o, 'av-paletler', 'av-palet-sira', (lb, x, deger, c) => {
      c.setAttribute('data-palet', deger);
      const n = el('span', 'av-noktalar');
      n.setAttribute('aria-hidden', 'true');
      noktalar[deger] = [el('span', 'av-nokta'), el('span', 'av-nokta'), el('span', 'av-nokta')];
      noktalar[deger].forEach(s => n.appendChild(s));
      lb.appendChild(n);
      lb.appendChild(el('span', 'av-palet-ad', x[1]));
    });
    function boya(k) {
      const p = typeof o.cozum === 'function' ? o.cozum(k) : null, s = noktalar[k];
      if (!p || !s) return;
      [p.zemin, p.metin, p.vurgu].forEach((r, i) => { if (RENK.test(String(r))) s[i].style.setProperty('--p-renk', r); });
    }
    fs.yenile = function (k) { if (k) boya(k); else Object.keys(noktalar).forEach(boya); };
    fs.yenile();
    return fs;
  }

  /* grup(baslik) → div[role=group] + h3 (Görünüm, Ses ve müzik bölümleri) */
  function grup(baslik) {
    const g = el('div', 'av-grup'), h = el('h3', 'av-grup-baslik', baslik);
    h.id = uid('gb'); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', h.id); g.appendChild(h);
    return g;
  }

  /* temaUygula(kok, palet) → değişti mi. Anahtar (vurgu|zemin) aynıysa setProperty çağrılmaz. */
  function temaUygula(k, p) {
    if (!k || !k.style || !p || !RENK.test(String(p.vurgu)) || !RENK.test(String(p.zemin))) return false;
    const a = p.vurgu + '|' + p.zemin;
    if (k._avTema === a) return false;
    k._avTema = a;
    k.style.setProperty('--av-vurgu', p.vurgu);
    k.style.setProperty('--av-onizleme-zemin', p.zemin);
    return true;
  }

  /* VARS(T, S): sahne türü değişince gereken yer tutucu alanlar (aivideo.js'ten taşındı) */
  function VARS(T, S) {
    const sat = (s, v) => (s.satirlar && s.satirlar.length ? s.satirlar : [v]);
    return {
      data: s => ({ grafik: { tip: 'bars', birim: '', noktalar: [{ e: 'A', d: 1 }, { e: 'B', d: 2 }, { e: 'C', d: 3 }], kaynakli: false }, satirlar: sat(s, T('Başlık', 'Title')) }),
      diagram: s => {
        const l = (s.satirlar || []).slice(0, 5); while (l.length < 3) l.push(T('Adım ', 'Step ') + (l.length + 1));
        return { dugumler: l.map(x => ({ e: S.metin(x, 24) })), baglar: l.slice(1).map((_, i) => [i, i + 1]), satirlar: sat(s, T('Süreç', 'Process')) };
      },
      grid: s => {
        const l = (s.satirlar || []).slice(0, 4); while (l.length < 2) l.push(T('Kart ', 'Card ') + (l.length + 1));
        return { kartlar: l.map(x => ({ b: S.metin(x, 24), a: '' })), satirlar: sat(s, T('Öne çıkanlar', 'Highlights')) };
      },
    };
  }


  /* ---------- F8d adım 6–8: ikon, sahne kartı başlığı, ilerleme şeridi, yapışkan çubuk, örnek önizleme ---------- */
  const SVGNS = 'http:' + '//www.w3.org/2000/svg';
  const IKON = {
    kinetic: 'M4 7h16M4 12h10M4 17h13',
    data: 'M5 20V11M12 20V5M19 20v-7M3 20h18',
    diagram: 'M3 9h6v6H3zM15 9h6v6h-6zM9 12h6',
    grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
    kapanis: 'M5 12l5 5L20 7',
    asagi: 'M6 9l6 6 6-6',
    oynat: 'M8 5v14l11-7z',
    dur: 'M8 5v14M16 5v14',
  };
  /* ikon(ad, sinif?) → aria-hidden SVG (createElementNS; çizgi currentColor) */
  function ikon(ad, sinif) {
    const D = kok.document, s = D.createElementNS(SVGNS, 'svg'), p = D.createElementNS(SVGNS, 'path');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.setAttribute('class', sinif || 'av-ikon');
    p.setAttribute('d', IKON[ad] || IKON.kinetic); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor');
    p.setAttribute('stroke-width', '2'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round');
    s.appendChild(p);
    return s;
  }
  /* acikIlk(n, aktif) → varsayılan açık sahneler: ≤4 sahnede hepsi; yoksa 1. sahne + önizlemedeki sahne */
  function acikIlk(n, aktif) {
    const A = new Set();
    if (n <= 4) { for (let i = 0; i < n; i++) A.add(i); return A; }
    A.add(0); if (aktif >= 0 && aktif < n) A.add(aktif);
    return A;
  }
  /* acikKaydir(A, i, d): sahne listesi değişince açık kümesini yeniden eşler. d=+1: i'ye sahne eklendi (≥i bir kayar);
     d=-1: i silindi (i çıkar, >i bir geri kayar). acikTakas(A, i, j): iki sahne yer değişti. A yerinde değişir. */
  function acikKaydir(A, i, d) {
    if (!A) return A;
    const y = [];
    A.forEach(x => {
      if (d > 0) y.push(x >= i ? x + 1 : x);
      else if (x !== i) y.push(x > i ? x - 1 : x);
    });
    A.clear(); y.forEach(x => A.add(x));
    return A;
  }
  function acikTakas(A, i, j) {
    if (!A) return A;
    const a = A.has(i), b = A.has(j);
    if (b) A.add(i); else A.delete(i);
    if (a) A.add(j); else A.delete(j);
    return A;
  }
  /* sahneUst({EN, no, h, tur, kart, govde, acik, hap, ozet, bolum, degis}) → { kok, ac(v), acik(), yaz({bolum,hap,ozet}) }
     h: hazır h3 (id'si aria-labelledby için). govde gizlenir/açılır; kapalıyken ilk ekran yazısı satırı özet olarak görünür. */
  function sahneUst(o) {
    const EN = !!o.EN, T = (tr, en) => (EN ? en : tr), k = el('div', 'av-sahne-ust');
    const no = el('span', 'av-no', String(o.no)); no.setAttribute('aria-hidden', 'true');
    k.appendChild(no); k.appendChild(ikon(o.tur, 'av-sahne-ikon')); k.appendChild(o.h);
    const hap = el('span', 'av-sahne-hap'); k.appendChild(hap);
    if (!o.govde.id) o.govde.id = uid('govde');
    const b = el('button', 'btn btn-hafif btn-kucuk av-sahne-katla'); b.type = 'button';
    b.setAttribute('aria-controls', o.govde.id); b.setAttribute('aria-label', T('Sahne ' + o.no + ' ayrıntıları', 'Scene ' + o.no + ' details'));
    b.appendChild(ikon('asagi', 'av-katla-ikon')); k.appendChild(b);
    const oz = el('p', 'av-sahne-ozet'); k.appendChild(oz);
    let acik = true;
    function ac(v) {
      acik = !!v; o.govde.hidden = !acik; b.setAttribute('aria-expanded', String(acik));
      oz.hidden = acik || !oz.textContent; if (o.kart) o.kart.setAttribute('data-acik', String(acik));
    }
    function yaz(r) {
      if (r.hap != null) hap.textContent = r.hap;
      if (r.ozet != null) { oz.textContent = r.ozet; oz.hidden = acik || !oz.textContent; }
      if (r.bolum && o.kart) o.kart.setAttribute('data-bolum', r.bolum);
    }
    b.addEventListener('click', () => { ac(!acik); if (o.degis) o.degis(acik); });
    yaz({ hap: o.hap || '', ozet: o.ozet || '', bolum: o.bolum });
    ac(o.acik !== false);
    return { kok: k, ac, acik: () => acik, yaz };
  }
  /* ilerle({EN, git}) → { kok: ol.av-ilerle, kur(kareler, toplam, etiket), sec(n) → değişti mi }
     Her sahne bir düğme; genişlik --av-pay (kare/toplam). sec yalnız sahne değişince yazar (oynatma döngüsünde ucuz). */
  function ilerle(o) {
    const EN = !!o.EN, k = el('ol', 'av-ilerle');
    k.setAttribute('aria-label', EN ? 'Scene progress' : 'Sahne ilerlemesi');
    let D = [], aktif = -1;
    function odakla(i) { if (D[i]) D[i].focus(); }
    function kur(kareler, toplam, etiket) {
      k.textContent = ''; D = []; aktif = -1;
      const t = toplam > 0 ? toplam : (kareler || []).reduce((a, x) => a + (x.kare || 0), 0) || 1;
      (kareler || []).forEach((x, i) => {
        const li = el('li', 'av-ilerle-oge'); li.style.setProperty('--av-pay', String(Math.max(0.02, x.kare / t)));
        const b = el('button', 'av-ilerle-dugme'); b.type = 'button'; b.tabIndex = i === 0 ? 0 : -1;
        b.setAttribute('aria-label', etiket ? etiket(i) : String(i + 1));
        b.addEventListener('click', () => { if (o.git) o.git(i); });
        b.addEventListener('keydown', e => {
          const n = D.length, y = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: n - 1 }[e.key];
          if (y == null) return; e.preventDefault(); odakla(Math.max(0, Math.min(n - 1, y)));
        });
        li.appendChild(b); k.appendChild(li); D.push(b);
      });
    }
    function sec(n) {
      if (n === aktif) return false;
      const e = D[aktif];
      if (e) { e.removeAttribute('aria-current'); e.tabIndex = -1; } else D.forEach(b => { b.tabIndex = -1; }); /* kur sonrası: D[0]'ın sekme durağı da kalkar */
      aktif = n; const y = D[n];
      if (y) { y.setAttribute('aria-current', 'step'); y.tabIndex = 0; } else if (D[0]) D[0].tabIndex = 0;
      return true;
    }
    return { kok: k, kur, sec };
  }
  /* cubuk({EN, kd, hedef, dokun, git, iptal}) → { kok, oynat } — .av-duzen'in SON çocuğu olarak eklenir (z-index'siz yapışkan).
     kd (kayıt durumu) ve dışa aktar düğmesi KOPYALANMAZ, buraya taşınır; boş kalan eski kapsayıcı gizlenir. */
  function cubuk(o) {
    const EN = !!o.EN, k = el('div', 'av-cubuk');
    k.setAttribute('role', 'group'); k.setAttribute('aria-label', EN ? 'Quick actions' : 'Hızlı işlemler');
    if (o.kd) { o.kd.setAttribute('role', 'status'); o.kd.className = (o.kd.className ? o.kd.className + ' ' : '') + 'av-cubuk-durum'; k.appendChild(o.kd); }
    const oy = el('button', 'btn btn-cizgi btn-kucuk av-cubuk-oynat', EN ? 'Play' : 'Oynat'); oy.type = 'button';
    if (o.hedef) oy.setAttribute('aria-controls', o.hedef);
    oy.addEventListener('click', () => { if (o.dokun) o.dokun(); });
    k.appendChild(oy);
    if (o.git) {
      const eski = o.git.parentNode, E = el('div', 'av-cubuk-eylem');
      E.appendChild(o.git); if (o.iptal) E.appendChild(o.iptal); k.appendChild(E);
      if (eski && eski.children && !eski.children.length) eski.hidden = true;
    } else if (o.hata) {
      /* dışa aktarma bileşeni yüklenemedi: devre dışı görünen düğme hata metnine götürür (eylem alanı boş kalmasın) */
      const E = el('div', 'av-cubuk-eylem'), b = el('button', 'btn btn-ana', EN ? 'Export video' : 'Videoyu dışa aktar');
      b.type = 'button'; b.setAttribute('aria-disabled', 'true');
      if (!o.hata.id) o.hata.id = uid('dh');
      b.setAttribute('aria-describedby', o.hata.id);
      b.addEventListener('click', () => {
        o.hata.tabIndex = -1;
        if (o.hata.scrollIntoView) o.hata.scrollIntoView({ block: 'center' });
        if (o.hata.focus) o.hata.focus();
      });
      E.appendChild(b); k.appendChild(E);
    }
    return { kok: k, oynat: oy };
  }

  /* örnek konular (başlangıç ekranı "Bir örnekle dene"): [ikon, TR, EN] */
  const ORNEKLER = [
    ['data', 'Yapay zekâ ile satış ekibinin verimliliğini artırmanın 3 yolu', '3 ways AI boosts sales team productivity'],
    ['grid', 'Yeni ürün lansmanı: öne çıkan 3 özellik', 'New product launch: 3 standout features'],
    ['diagram', 'Müşteri adayından sadık müşteriye 4 adım', 'From lead to loyal customer in 4 steps'],
  ];
  /* ornekler({EN, sec}) → div: başlık + 3 button.av-ornek[data-konu] */
  function ornekler(o) {
    const EN = !!o.EN, k = el('div', 'av-ornekler'), hid = uid('orn');
    const h = el('p', 'av-ornek-baslik', EN ? 'TRY AN EXAMPLE' : 'BİR ÖRNEKLE DENE'); h.id = hid; k.appendChild(h);
    k.setAttribute('role', 'group'); k.setAttribute('aria-labelledby', hid);
    ORNEKLER.forEach(x => {
      const konu = EN ? x[2] : x[1], b = el('button', 'av-ornek'); b.type = 'button'; b.setAttribute('data-konu', konu);
      b.appendChild(ikon(x[0], 'av-ornek-ikon')); b.appendChild(el('span', 'av-ornek-yazi', konu));
      b.addEventListener('click', () => { if (o.sec) o.sec(konu); });
      k.appendChild(b);
    });
    return k;
  }
  /* ornek({M, S, EN, AZ, genis, oran, raf, caf, belge, kap}) → { kok: figure, kapat(), calisiyor() }
     İlk şablondan (S.SABLONLAR[0]) film kurar, küçük tuvale M.ciz ile çizer. /video ornekKur gibi: AZ'de ya da dar ekranda
     (genis=false) duran kare; gizlenince / sekme arka plana geçince / DOM'dan çıkınca durur. raf/caf/belge testte enjekte edilir. */
  let acikOrnek = null;
  function ornekKapat() { const x = acikOrnek; acikOrnek = null; if (x) x.kapat(); }
  function ornek(o) {
    ornekKapat();
    const EN = !!o.EN, T = (tr, en) => (EN ? en : tr), M = o.M, S = o.S, B = o.belge || kok.document;
    const raf = o.raf || (kok.requestAnimationFrame ? f => kok.requestAnimationFrame(f) : null);
    const caf = o.caf || (kok.cancelAnimationFrame ? id => kok.cancelAnimationFrame(id) : () => {});
    const fig = el('figure', 'av-ornek-onizleme'), sl = el('div', 'av-sahnelik');
    const oran = o.oran || '9:16', cer = el('div', 'av-oynatici av-ornek-cerceve'); cer.setAttribute('data-oran', oran);
    const cv = el('canvas', 'av-tuval'); cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', T('Örnek AI video önizlemesi: kanca, üç madde ve kapanış.', 'Sample AI video preview: a hook, three points and a close.'));
    cer.appendChild(cv); cer.appendChild(el('span', 'av-rozet', T('Örnek', 'Sample'))); sl.appendChild(cer); fig.appendChild(sl);
    const cap = el('figcaption', 'av-ornek-alt');
    cap.appendChild(el('span', null, T('Örnek önizleme · AI Video böyle oynar', 'Sample preview · AI Video plays like this')));
    const tg = el('button', 'btn btn-hafif btn-kucuk av-ornek-dugme'); tg.type = 'button'; cap.appendChild(tg); fig.appendChild(cap);
    let film = null, K = [], toplam = 1, t = 0, id = 0, bas = 0, t0 = 0, kapali = false;
    let calis = !o.AZ && o.genis !== false && !!raf;
    try {
      const sb = S && S.SABLONLAR && S.SABLONLAR[0], r = sb ? S.sablonUret(sb.id, {}, { dil: EN ? 'en' : 'tr', sure: 30 }) : null;
      if (r && r.ok) { film = r.film; K = S.sahneKareleri(film, 30); const s = K[K.length - 1]; toplam = s ? s.bas + s.kare : 1; }
    } catch (_) { film = null; }
    if (M && M.olcuSec) { const z = M.olcuSec(oran); cv.width = Math.round(z.w / 4); cv.height = Math.round(z.h / 4); cer.style.setProperty('--av-oran', z.w + ' / ' + z.h); }
    function ciz() { if (!film || !M) return; try { M.ciz(cv.getContext('2d'), film, t, { fps: 30 }); } catch (e) { cizHata(e); /* çizim hatası örneği bozmasın */ } }
    function gorunur() { return !kapali && fig.isConnected !== false && !B.hidden && !(o.kap && o.kap.hidden); }
    function dur() { if (id) caf(id); id = 0; }
    function adim(an) {
      id = 0; if (fig.isConnected === false) { kapat(); return; } /* başlangıç ekranı kapandı (goster alanı boşalttı) */
      if (!calis || !gorunur()) return;
      t = t0 + (an - bas) / 1000; if (t * 30 >= toplam - 1) { t = 0; t0 = 0; bas = an; }
      ciz(); id = raf(adim);
    }
    function basla() { if (id || !raf || !film || kapali) return; /* görünürlüğü ilk karede adim denetler (henüz DOM'a eklenmemiş olabilir) */ bas = kok.performance ? kok.performance.now() : 0; t0 = t; id = raf(adim); }
    function yaz() {
      tg.textContent = ''; tg.appendChild(ikon(calis ? 'dur' : 'oynat', 'av-ikon'));
      tg.setAttribute('aria-label', calis ? T('Örneği duraklat', 'Pause sample') : T('Örneği oynat', 'Play sample'));
    }
    function gizDegisti() { if (fig.isConnected === false) { kapat(); return; } if (!gorunur()) dur(); else if (calis) basla(); }
    if (!film) { fig.hidden = true; return { kok: fig, kapat() {}, calisiyor: () => false }; }
    t = K[0] ? (K[0].kare / 30) * 0.7 : 0; ciz();
    if (M.fontlarHazir) M.fontlarHazir().then(() => { if (!id) ciz(); }, () => {});
    tg.addEventListener('click', () => { calis = !calis; if (calis) basla(); else dur(); yaz(); });
    if (B.addEventListener) B.addEventListener('visibilitychange', gizDegisti);
    let mo = null;
    if (o.kap && kok.MutationObserver) { mo = new kok.MutationObserver(gizDegisti); mo.observe(o.kap, { attributes: true, attributeFilter: ['hidden'] }); }
    function kapat() { kapali = true; dur(); if (B.removeEventListener) B.removeEventListener('visibilitychange', gizDegisti); if (mo) mo.disconnect(); }
    yaz(); if (calis) basla();
    acikOrnek = { kapat };
    return { kok: fig, kapat, calisiyor: () => !!id, gizDegisti };
  }
  /* basIzgara(s, sag) → başlangıç bölümünü iki sütuna böler: h2 kalır, geri kalanlar sola (.av-bas-sol), sag sağa */
  function basIzgara(s, sol, sag) {
    const iz = el('div', 'av-bas-izgara'), L = el('div', 'av-bas-sol');
    Array.prototype.slice.call(s.children, 1).forEach(c => L.appendChild(c));
    if (sol) L.appendChild(sol);
    iz.appendChild(L); if (sag) { const R = el('div', 'av-bas-sag'); R.appendChild(sag); iz.appendChild(R); }
    s.appendChild(iz);
    return iz;
  }

  return { ALT, segment, tarzSec, tarzKapat, kart, palet, grup, temaUygula, VARS, ikon, acikIlk, acikKaydir, acikTakas, sahneUst, ilerle, cubuk, ORNEKLER, ornekler, ornek, ornekKapat, basIzgara };
});
