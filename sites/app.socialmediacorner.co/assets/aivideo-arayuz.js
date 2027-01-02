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
    kalp: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    onceki: 'M17 6l-8 6 8 6zM7 6v12',
    sonraki: 'M7 6l8 6-8 6zM17 6v12',
    ses: 'M4 10v4h4l5 4V6l-5 4zM16 9.5a3.5 3.5 0 0 1 0 5M18.5 7a7 7 0 0 1 0 10',
    sessiz: 'M4 10v4h4l5 4V6l-5 4zM16.5 10l4 4M20.5 10l-4 4',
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
  /* UX bölüm 8 (B01-3): dugmeYaz(b, ad, yazi) → düğmenin ikonu ve adı birlikte. .av-ikon-dugme yalnız ikon: ad aria-label + title
     (fare ipucu); öteki düğmede ikon + görünür yazı (span.av-dugme-yazi; dar ekranda CSS görsel gizler, ad yazıdan kalır).
     ikonDugme({ikon, ad, sinif, fn}) → önizleme kontrolleri için btn-cizgi btn-kucuk ikon düğmesi */
  function dugmeYaz(b, ad, yazi) {
    if (!b) return;
    b.textContent = ''; b.appendChild(ikon(ad, 'av-ikon'));
    if ((' ' + b.className + ' ').indexOf(' av-ikon-dugme ') >= 0) { b.setAttribute('aria-label', yazi); b.setAttribute('title', yazi); }
    else b.appendChild(el('span', 'av-dugme-yazi', yazi));
  }
  function ikonDugme(o) {
    const b = el('button', 'btn btn-cizgi btn-kucuk av-ikon-dugme' + (o.sinif ? ' ' + o.sinif : '')); b.type = 'button';
    dugmeYaz(b, o.ikon, o.ad);
    if (o.fn) b.addEventListener('click', o.fn);
    return b;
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
  /* tasmaYaz(k): yatay kayan şeridin kenar solması, kit sekmeleriyle aynı sözleşme: data-tasma="sag|sol|iki" (yoksa öznitelik yok).
     AX15: ilerle ve örnek çipleri (ornekCip) ortak kullanır; yalnız değer değişince yazar. */
  function tasmaYaz(k) {
    const g = k.clientWidth, sol = k.scrollLeft > 1, sag = k.scrollLeft + g < k.scrollWidth - 1, v = !g ? '' : sol && sag ? 'iki' : sol ? 'sol' : sag ? 'sag' : '';
    if (v) { if (k.getAttribute('data-tasma') !== v) k.setAttribute('data-tasma', v); } else if (k.getAttribute('data-tasma') != null) k.removeAttribute('data-tasma');
  }
  /* ilerle({EN, git}) → { kok: ol.av-ilerle, kur(kareler, toplam, etiket), sec(n) → değişti mi }
     Her sahne bir düğme; genişlik --av-pay (kare/toplam). sec yalnız sahne değişince yazar (oynatma döngüsünde ucuz).
     AX13 (A 7.5): bölme en az 44 px (aivideo.css); sığmayınca şerit yatay kayar, kenar solması kit sekmeleriyle aynı sözleşme:
     data-tasma="sag|sol|iki" (kaydırma + boyut değişince). Seçilen sahne değişince görünür alanın ortasına kaydırılır (yalnız şerit kayar, sayfa değil).
     İnceleme 6: kullanıcı şeridi elle kaydırıyorsa (tekerlek, dokunma, işaretçi) son hareketten 1,5 sn sonrasına kadar ortalanmaz (oynatma ile çekişmez). */
  function ilerle(o) {
    const EN = !!o.EN, k = el('ol', 'av-ilerle');
    k.setAttribute('aria-label', EN ? 'Scene progress' : 'Sahne ilerlemesi');
    let D = [], aktif = -1;
    function odakla(i) { if (D[i]) D[i].focus(); }
    const tasma = () => tasmaYaz(k);
    let elle = -Infinity; const ELLE_MS = 1500, simdi = () => Date.now();
    function ortala(b) {
      if (!b || simdi() - elle < ELLE_MS || !(k.scrollWidth > k.clientWidth) || typeof k.getBoundingClientRect !== 'function') return;
      const kr = k.getBoundingClientRect(), r = b.parentNode.getBoundingClientRect();
      k.scrollLeft += (r.left + r.width / 2) - (kr.left + kr.width / 2); tasma();
    }
    k.addEventListener('scroll', tasma, { passive: true });
    ['wheel', 'touchstart', 'touchmove', 'pointerdown'].forEach(t => k.addEventListener(t, () => { elle = simdi(); }, { passive: true }));
    const RO = typeof ResizeObserver === 'function' ? new ResizeObserver(tasma) : null; if (RO) RO.observe(k);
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
      tasma();
    }
    function sec(n) {
      if (n === aktif) return false;
      const e = D[aktif];
      if (e) { e.removeAttribute('aria-current'); e.tabIndex = -1; } else D.forEach(b => { b.tabIndex = -1; }); /* kur sonrası: D[0]'ın sekme durağı da kalkar */
      aktif = n; const y = D[n];
      if (y) { y.setAttribute('aria-current', 'step'); y.tabIndex = 0; ortala(y); } else if (D[0]) D[0].tabIndex = 0;
      return true;
    }
    return { kok: k, kur, sec };
  }
  /* cubuk({EN, kd, hedef, dokun, git, iptal, ilerleme}) → { kok, oynat, indir({url, ad, paylas}), disa() } — .av-duzen'in SON çocuğu olarak eklenir (z-index'siz yapışkan).
     kd (kayıt durumu) ve dışa aktar düğmesi KOPYALANMAZ, buraya taşınır; boş kalan eski kapsayıcı gizlenir.
     UX bölüm 12 (B07-2): ilerleme (disaIlerleme().kok) da taşınır: kayıt durumunun yerinde, dışa aktar düğmesinin hemen solunda/üstünde. */
  function cubuk(o) {
    const EN = !!o.EN, k = el('div', 'av-cubuk');
    k.setAttribute('role', 'group'); k.setAttribute('aria-label', EN ? 'Quick actions' : 'Hızlı işlemler');
    if (o.kd) { o.kd.setAttribute('role', 'status'); o.kd.className = (o.kd.className ? o.kd.className + ' ' : '') + 'av-cubuk-durum'; k.appendChild(o.kd); }
    if (o.ilerleme) k.appendChild(o.ilerleme);
    const oy = el('button', 'btn btn-cizgi btn-kucuk av-cubuk-oynat'); oy.type = 'button'; dugmeYaz(oy, 'oynat', EN ? 'Play' : 'Oynat');   // UX bölüm 8: ikon + yazı, birincilden önce; ikisi sağa yaslı (aivideo.css)
    if (o.hedef) oy.setAttribute('aria-controls', o.hedef);
    oy.addEventListener('click', () => { if (o.dokun) o.dokun(); });
    k.appendChild(oy);
    let indir = () => {}, disa = () => {};
    if (o.git) {
      const eski = o.git.parentNode, E = el('div', 'av-cubuk-eylem');
      E.appendChild(o.git); if (o.iptal) E.appendChild(o.iptal); k.appendChild(E);
      if (eski && eski.children && !eski.children.length) eski.hidden = true;
      /* AX6 (A 8.2): geçerli dışa aktarım varken eylem "Paylaş" (ikincil, kartı açar) + "Videoyu indir" (birincil, aynı dosya);
         dışa aktar düğmesi gizlenir (taşınmaz, kopyalanmaz). disa(): düzenleme ya da yeni dışa aktarım → yeniden "Videoyu dışa aktar";
         odak indirme grubundaysa dışa aktar düğmesine geçer (gizlenen düğmeden gövdeye düşmez). */
      let I = null, a = null, pay = null, payFn = null;
      indir = (x) => {
        if (!x || !x.url) return;
        if (!I) {
          I = el('div', 'av-cubuk-eylem av-cubuk-indir'); I.hidden = true;
          pay = el('button', 'btn btn-cizgi av-cubuk-paylas', EN ? 'Share' : 'Paylaş'); pay.type = 'button';
          pay.addEventListener('click', () => { if (payFn) payFn(); });
          a = el('a', 'btn btn-ana av-cubuk-indir-a', EN ? 'Download video' : 'Videoyu indir'); a.setAttribute('data-birincil', '');
          I.appendChild(pay); I.appendChild(a); k.insertBefore(I, E);
        }
        a.href = x.url; a.download = x.ad || ''; payFn = typeof x.paylas === 'function' ? x.paylas : null; pay.hidden = !payFn;
        I.hidden = false; E.hidden = true;
      };
      disa = () => {
        if (!I || I.hidden) return;
        const d = kok.document, od = !!(d && d.activeElement && I.contains(d.activeElement));
        I.hidden = true; E.hidden = false; a.removeAttribute('href');
        if (od) try { o.git.focus(); } catch (_) { /* odak verilemezse gövdede kalır */ }
      };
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
    return { kok: k, oynat: oy, indir, disa };
  }

  /* ---------- UX bölüm 12 (B06-1, B07-2, B07-3; O4) ----------
     disaIlerleme({EN}) → { kok, yaz(oran, asama) → {y, duyuru}, bant(metin), goster(bool), sifirla() }. Dışa aktarma ilerlemesi
     çubukta, düğmenin yanında: metin + yüzde tek satırda ("Video hazırlanıyor… %40", .ck-ilerleme-metin tabular-nums);
     progress.ck-ilerleme yalnız değer biliniyorken görünür (ses ve dosya tamamlama aşamasında yeri korunur, data-belirsiz).
     Görsel satır her yüzdede yenilenir ama canlı bölge DEĞİL: ekran okuyucuya seyrek duyuru, duyuru yalnız aşama değişince
     ve %25 adımlarında dolu (çağıran duyur() ile okutur). "Sayfa açık kalsın" bandı bilgi tonunda (kit ck-uyari, SmcAvBrif.durum
     sözleşmesi; kırmızımsı not-uyari değil). İç terim ("kodlanıyor") yok. */
  const ILERLEME = {
    ses: ['Ses hazırlanıyor…', 'Preparing audio…'], kodlama: ['Video hazırlanıyor…', 'Preparing video…'], kayit: ['Video kaydediliyor…', 'Recording video…'],
    yeniden: ['Dosya 25 MB’ı aştı, küçültülüyor…', 'Over 25 MB, making it smaller…'], yaziliyor: ['Dosya tamamlanıyor…', 'Finishing the file…'],
  };
  const YUZDELI = ['kodlama', 'kayit', 'yeniden'];
  function disaIlerleme(o) {
    const EN = !!(o && o.EN), L = EN ? 1 : 0, k = el('div', 'av-disa-ilerleme'), m = el('p', 'ck-ilerleme-metin av-disa-ilerleme-metin');
    const pr = el('progress', 'ck-ilerleme av-ilerleme'), bt = el('div', 'ck-uyari av-disa-bant');
    let son = '';
    pr.max = 100; pr.value = 0; pr.setAttribute('aria-label', EN ? 'Export progress' : 'Dışa aktarma ilerlemesi');
    k.hidden = true; bt.hidden = true;
    k.appendChild(m); k.appendChild(pr); k.appendChild(bt);
    function yaz(oran, asama) {
      const y = Math.max(0, Math.min(100, Math.round((Number(oran) || 0) * 100))), yz = YUZDELI.indexOf(asama) >= 0;
      const t = (ILERLEME[asama] || ILERLEME.kodlama)[L] + (yz ? (EN ? ' ' + y + '%' : ' %' + y) : '');
      m.textContent = t; pr.value = y;
      if (yz) pr.removeAttribute('data-belirsiz'); else pr.setAttribute('data-belirsiz', '');
      const a = yz ? asama + ':' + Math.floor(y / 25) : asama;
      if (a === son) return { y, duyuru: '' };
      /* inceleme 4: "Dosya tamamlanıyor…" ve "%100" hemen ardından gelen "Video hazır" ile eziliyordu (ölçüm: 13-70 ms) → okunmaz;
         yüzdeli aşamanın 0 kovası yüzdesiz okunur ("%0" bilgi taşımaz). Görsel satır hepsinde aynen yazılır. */
      son = a; return { y, duyuru: asama === 'yaziliyor' || (yz && y >= 100) ? '' : yz && y < 25 ? ILERLEME[asama][L] : t };
    }
    /* bant(metin, tur='bilgi'): kit ck-uyari (SmcAvBrif.durum); hata/iptal sonucu da burada (inceleme 1) */
    function bant(t, tur) {
      bt.hidden = !t; if (!t) return;
      const B = kok.SmcAvBrif;
      if (B && typeof B.durum === 'function') { B.durum(bt, { EN, tur: tur || 'bilgi', metin: t }); bt.classList.add('av-disa-bant'); } else bt.textContent = t;
    }
    function goster(v) { k.hidden = !v; }
    /* sonuc(metin, tur): dışa aktarma hata verdi ya da iptal edildi → sonuç çubukta, düğmenin yanında görünür kalır (sol sütundaki not
       ekran dışında kalıyordu); ilerleme satırı gizli, kayıt durumu yeniden görünür (data-sonuc). Sonraki başlatmada sifirla() temizler. */
    function sonuc(t, tur) { son = ''; m.hidden = pr.hidden = true; k.setAttribute('data-sonuc', ''); bant(t, tur); k.hidden = !t; }
    function sifirla() { son = ''; m.textContent = ''; m.hidden = pr.hidden = false; k.removeAttribute('data-sonuc'); pr.value = 0; pr.setAttribute('data-belirsiz', ''); bant(''); }
    return { kok: k, yaz, bant, goster, sonuc, sifirla };
  }
  /* disaDosyalar({EN, kapak, srt, vtt}) → div.av-disa-dosyalar: ek dosyalar tek grupta. Kapak (JPEG) + "Altyazı: SRT VTT"
     (altyazı ikilisi tek grup, satır kırmaz: 390'da VTT tek başına alt satıra kaymaz). Düğmeler SMC btn sisteminde, amber yok. */
  function disaDosyalar(o) {
    const EN = !!o.EN, k = el('div', 'av-disa-dosyalar'), d = (y, f) => { const b = el('button', 'btn btn-cizgi btn-kucuk', y); b.type = 'button'; if (f) b.addEventListener('click', f); return b; };
    /* inceleme 6: grup adı indirmeyi söyler; SRT/VTT'de ayrı aria-label yok ("Altyazı, grup, SRT" — çift "Altyazı" okunmaz) */
    k.setAttribute('role', 'group'); k.setAttribute('aria-label', EN ? 'Download extra files' : 'Ek dosyaları indir');
    k.appendChild(d(EN ? 'Cover (JPEG)' : 'Kapak (JPEG)', o.kapak));
    const a = el('span', 'ck-btn-grup av-disa-altyazi'), e = el('span', 'av-disa-altyazi-et', EN ? 'Subtitles:' : 'Altyazı:');
    e.id = uid('alt'); a.setAttribute('role', 'group'); a.setAttribute('aria-labelledby', e.id); a.appendChild(e);
    a.appendChild(d('SRT', o.srt)); a.appendChild(d('VTT', o.vtt));
    k.appendChild(a);
    return k;
  }

  /* örnek konular (başlangıç ekranı "Bir örnekle dene"): [ikon, TR istem, EN istem, TR etiket, EN etiket, TR özet, EN özet].
     video3 F1: görünen yazı kısa etiket (işletmenin aradığı tür) + tek satır özet (hangi iş için); alana yazılan tam istem (≤ 300 karakter).
     Telefondaki çipte (ornekCip) yalnız etiket durur */
  const ORNEKLER = [
    ['diagram', 'Eski bir dükkânın ferah bir kafeye dönüşümünü önce ve sonra olarak anlat. Aradaki adımları da göster: plan, tadilat, açılış günü.',
      'Show a tired old shop becoming a bright cafe, before and after. Include the steps in between: the plan, the refit, opening day.', 'Önce ve sonra', 'Before and after',
      'Eski bir dükkândan ferah bir kafeye', 'From a tired shop to a bright cafe'],
    ['grid', 'Ofislere düzenli temizlik hizmeti veriyoruz. Kısaca anlat: sabaha hazır ofis, sabit ekip, kolay planlama. Sonda teklif alma çağrısı olsun.',
      'We clean offices on a regular schedule. Explain it briefly: an office ready each morning, a steady team, easy planning. End with a call to request a quote.', 'İşini kısaca anlat', 'Your business in brief',
      'Ofis temizliği: hazır ofis, sabit ekip', 'Office cleaning: steady team, easy planning'],
    ['data', 'Hazır mutfak mı, ölçüye özel mutfak mı? Karşılaştırma yap: fiyat, teslim süresi, kullanım. Hangisinin kime uygun olduğunu söyle.',
      'Ready-made vs custom kitchens: compare price, delivery time and daily use. Say who each one suits.', 'Karşılaştırma', 'Side by side',
      'Hazır mutfak mı, ölçüye özel mi?', 'Ready-made or custom kitchen?'],
  ];
  /* video3 F6: k7 açık hesapta altı tür. Çip yalnız istemi yazar; görsel dili ve stili seçmez */
  const ORNEKLER7 = [
    ['kinetic', 'Muhasebe ofisinde ay sonu: beklenti ve gerçek. Karikatür olsun. Beklentide evraklar zamanında ve düzenli gelir; gerçekte hepsi son gün, poşet içinde gelir.',
      'Month-end at an accounting office: expectation vs reality, as a cartoon. Expected: tidy files, on time. Reality: a bag full of receipts on the last day.', 'Beklenti ve gerçek', 'Expectation vs reality',
      'Muhasebe ofisinde ay sonu', 'Month-end at an accounting office'],
    ORNEKLER[0],
    ['oynat', 'Ofislere düzenli temizlik hizmeti veriyoruz. 30 saniyede anlat: sabaha hazır ofis, sabit ekip, kolay planlama. Sonda teklif alma çağrısı olsun.',
      'We clean offices on a regular schedule. Explain it in 30 seconds: an office ready each morning, a steady team, easy planning. End with a call to request a quote.', 'Ürün 30 saniyede', 'Product in 30 seconds',
      'Ofis temizliği: hazır ofis, sabit ekip', 'Office cleaning: steady team, easy planning'],
    ORNEKLER[2],
    ['kalp', 'Kafelere kahve çekirdeği satıyoruz. “Daha ucuzunu buluyoruz” diyen müşteriye dürüst bir cevap ver; taze kavrumun farkını göster, tadıma davet et.',
      'We sell coffee beans to cafes. Give an honest answer to customers who say “we can find it cheaper”; show what fresh roasting changes and invite them to a tasting.', 'İtiraza cevap', 'Answer an objection',
      '“Daha ucuzu var” diyen müşteriye', 'For “we can find it cheaper”'],
    ['grid', 'Bir kavanoz reçelin tarladan rafa yolculuğunu perde arkasıyla anlat: meyve seçimi, pişirme, kalite kontrol, paketleme. Sıcak ve iştah açıcı olsun.',
      'Go behind the scenes of a jar of jam, from field to shelf: picking fruit, cooking, quality check, packing. Make it warm and appetising.', 'Perde arkası', 'Behind the scenes',
      'Bir kavanoz reçel, tarladan rafa', 'A jar of jam, from field to shelf'],
  ];
  const ornekMi = m => ORNEKLER.concat(ORNEKLER7).some(x => x[1] === m || x[2] === m);
  /* yenileyici(k, sinif, ciz) → k.yenile(k7): örnek listesi kota yanıtı gelince 3'ten 6'ya döner; durum aynıysa dokunulmaz, kilit korunur */
  function yenileyici(k, sinif, ciz) {
    let son = false;
    k.yenile = (k7) => {
      if (!!k7 === son) return false;
      son = !!k7;
      const eski = k.querySelectorAll(sinif), kilitli = !!(eski[0] && eski[0].disabled);
      eski.forEach(b => b.remove());
      (son ? ORNEKLER7 : ORNEKLER).forEach(ciz);
      if (kilitli) k.querySelectorAll(sinif).forEach(b => { b.disabled = true; });
      return true;
    };
  }
  /* örnek film (telefon dışı önizleme): bir işletmenin paylaşacağı önce/sonra */
  const ORNEK_FILM = {
    tr: { konu: 'Eski dükkân, yeni kafe', once: 'Karanlık ve dağınık', sonra: 'Ferah ve davetkâr', cta: 'Sıra senin mekânında' },
    en: { konu: 'Old shop, new cafe', once: 'Dark and cluttered', sonra: 'Bright and welcoming', cta: 'Your place is next' },
  };
  /* ornekler({EN, sec}) → div: başlık + neden satırı (yalnız kilitliyken) + 3 button.av-ornek[data-konu]
     UX bölüm 4 (G5-3, O7): başlık cümle düzeninde; üretim/geliştirme sürerken ornekKilit düğmeleri gerçekten kapatır */
  function ornekler(o) {
    const EN = !!o.EN, k = el('div', 'av-ornekler'), hid = uid('orn');
    const h = el('p', 'av-ornek-baslik', EN ? 'Try an example' : 'Bir örnekle dene'); h.id = hid; k.appendChild(h);
    const n = el('p', 'ipucu av-ornek-neden', EN ? 'You can pick an example once this finishes.' : 'İş bitince bir örnek seçebilirsin.'); n.id = hid + '-n'; n.hidden = true; k.appendChild(n);
    k.setAttribute('role', 'group'); k.setAttribute('aria-labelledby', hid);
    const ciz = x => {
      const konu = EN ? x[2] : x[1], b = el('button', 'av-ornek'); b.type = 'button'; b.setAttribute('data-konu', konu);
      b.appendChild(ikon(x[0], 'av-ornek-ikon'));
      const y = el('span', 'av-ornek-yazi'); y.appendChild(el('span', 'av-ornek-ad', EN ? x[4] : x[3])); y.appendChild(el('span', 'av-ornek-ozet', EN ? x[6] : x[5])); b.appendChild(y);
      b.addEventListener('click', () => { if (k.dur && k.dur(konu)) return; if (o.sec) o.sec(konu); });
      k.appendChild(b);
    };
    ORNEKLER.forEach(ciz);
    yenileyici(k, '.av-ornek', ciz);
    return k;
  }
  /* ornekKilit(k, q) → UX bölüm 4 (G5-3): örnek döşemeleri yerel disabled (sekme sırasından çıkar, ekran okuyucu "soluk" der,
     tıklama gelmez) + grubun altında tek satır neden (aria-describedby). Önceden yalnız grup soluk + pointer-events:none idi:
     klavyeyle odaklanıp basılabiliyor, hiçbir şey olmuyordu (ölçüm A09-klavye) */
  function ornekKilit(k, q) {
    if (!k) return;
    const n = k.querySelector('.av-ornek-neden');
    k.querySelectorAll('.av-ornek').forEach((b) => { b.disabled = !!q; });
    if (n) n.hidden = !q;
    if (q && n) k.setAttribute('aria-describedby', n.id); else k.removeAttribute('aria-describedby');
  }
  /* ornek({M, S, EN, AZ, genis, oran, raf, caf, belge, kap}) → { kok: figure, kapat(), calisiyor(), bekle(on) }
     "once-sonra" şablonundan (ORNEK_FILM) film kurar, küçük tuvale M.ciz ile çizer. /video ornekKur gibi: AZ'de ya da dar ekranda
     (genis=false) duran kare; gizlenince / sekme arka plana geçince / DOM'dan çıkınca durur. raf/caf/belge testte enjekte edilir.
     AX12 (YOL av2ux A 4.3): bekle(true) üretim süresince filmi durdurur; çerçeve aynı boyda ck-iskelet tuvaline döner (tuval görünmez
     ama boyu korur, CLS yok; ekran okuyucudan gizli), "Örnek" rozeti ve alt satır (oynat düğmesiyle) gizlenir, figür aria-busy.
     Dönüş: çerçevenin içindeki yuva (aşama listesi SmcAvAsama oraya taşınır; boşken CSS ile gizli). Katman ilk beklemede kurulur.
     bekle(false): katman gizlenir, film kaldığı kareden döner (oynuyorduysa oynamaya devam eder; duraklatıldıysa duran kare). */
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
    cv.setAttribute('aria-label', T('Örnek AI video önizlemesi: eski bir dükkânın kafeye dönüşümü, önce ve sonra.', 'Sample AI video preview: an old shop turned into a cafe, before and after.'));
    const rz = el('span', 'av-rozet', T('Örnek', 'Sample')); cer.appendChild(cv); cer.appendChild(rz); sl.appendChild(cer); fig.appendChild(sl);
    const cap = el('figcaption', 'av-ornek-alt');
    cap.appendChild(el('span', null, T('Örnek önizleme · AI Video böyle oynar', 'Sample preview · AI Video plays like this')));
    const tg = el('button', 'btn btn-hafif btn-kucuk av-ornek-dugme'); tg.type = 'button'; cap.appendChild(tg); fig.appendChild(cap);
    let film = null, K = [], toplam = 1, t = 0, id = 0, bas = 0, t0 = 0, kapali = false;
    let calis = !o.AZ && o.genis !== false && !!raf, bekliyor = false, bk = null, yuva = null;
    try {
      const r = S && S.sablonUret ? S.sablonUret('once-sonra', EN ? ORNEK_FILM.en : ORNEK_FILM.tr, { dil: EN ? 'en' : 'tr', sure: 30 }) : null;
      if (r && r.ok) { film = r.film; K = S.sahneKareleri(film, 30); const s = K[K.length - 1]; toplam = s ? s.bas + s.kare : 1; }
    } catch (_) { film = null; }
    if (M && M.olcuSec) { const z = M.olcuSec(oran); cv.width = Math.round(z.w / 4); cv.height = Math.round(z.h / 4); cer.style.setProperty('--av-oran', z.w + ' / ' + z.h); }
    function ciz() { if (!film || !M) return; try { M.ciz(cv.getContext('2d'), film, t, { fps: 30 }); } catch (e) { cizHata(e); /* çizim hatası örneği bozmasın */ } }
    function gorunur() { return !kapali && !bekliyor && fig.isConnected !== false && !B.hidden && !(o.kap && o.kap.hidden); }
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
    if (!film) { fig.hidden = true; return { kok: fig, kapat() {}, calisiyor: () => false, bekle: () => null, oynat() {} }; }
    t = K[0] ? (K[0].kare / 30) * 0.7 : 0; ciz();
    if (M.fontlarHazir) M.fontlarHazir().then(() => { if (!id) ciz(); }, () => {});
    /* AX15: oynat(v) dışarıdan oynatır/durdurur (dar ekranda "Örneği oynat" açılırı); düğme etiketi aynı yerden yazılır */
    function oynat(v) { calis = !!v && !!raf; if (calis) basla(); else dur(); yaz(); }
    tg.addEventListener('click', () => oynat(!calis));
    if (B.addEventListener) B.addEventListener('visibilitychange', gizDegisti);
    let mo = null;
    if (o.kap && kok.MutationObserver) { mo = new kok.MutationObserver(gizDegisti); mo.observe(o.kap, { attributes: true, attributeFilter: ['hidden'] }); }
    function kapat() { kapali = true; dur(); if (B.removeEventListener) B.removeEventListener('visibilitychange', gizDegisti); if (mo) mo.disconnect(); }
    function bekle(on) {
      bekliyor = !!on;
      if (bekliyor && !bk) {
        bk = el('div', 'av-ornek-bekle'); const isk = el('div', 'ck-iskelet av-ornek-isk'); isk.setAttribute('aria-hidden', 'true');
        yuva = el('div', 'av-ornek-yuva'); bk.appendChild(isk); bk.appendChild(yuva); cer.appendChild(bk);
      }
      if (bk) bk.hidden = !bekliyor;
      rz.hidden = cap.hidden = bekliyor;
      if (bekliyor) { dur(); fig.setAttribute('data-av-bekle', ''); fig.setAttribute('aria-busy', 'true'); cv.setAttribute('aria-hidden', 'true'); return yuva; }
      fig.removeAttribute('data-av-bekle'); fig.removeAttribute('aria-busy'); cv.removeAttribute('aria-hidden');
      if (calis) basla();
      return null;
    }
    yaz(); if (calis) basla();
    acikOrnek = { kapat };
    return { kok: fig, kapat, calisiyor: () => !!id, gizDegisti, bekle, oynat };
  }
  /* AX15 (YOL av2ux A 2.2b): ornekKatla(orn, {EN, mq}) → details.st-acilir.av-ornek-ac > summary ("Örneği oynat") + örnek figürü.
     mq ((max-width:560px)) eşleşirken açılır kapalı başlar: 9:16 film ilk ekranı kaplamaz, tek satır kalır. Açılınca film oynar,
     kapanınca durur. Geniş ekranda açılır hep açık ve özet CSS ile gizli (data-av-genis): film eskisi gibi görünür (AX12 bekleme dahil).
     mq değişince durum yeniden kurulur. Ağ ve stil yok; yalnız open/öznitelik. */
  /* inceleme #3 (aivideo-asama "inceleme 4" ile aynı kural): genişlik dinleyicisi ve ResizeObserver yalnız son kurulan başlangıç ekranında
     bağlı; yeni ekran eskisini çözer, kopmuş öğe ilk olayda kendini çözer (eski açılır ve çipler bellekte kalmaz) */
  let katlaCoz = null, cipCoz = null;
  function ornekKatla(orn, o) {
    const EN = !!(o && o.EN), mq = o && o.mq ? o.mq : null;
    /* inceleme #6: özet açılırın işini söyler (kapalı "Örneği oynat", açık "Örneği gizle"); içerideki düğme oynat/duraklat kalır; EN düğmeyle eş */
    const det = el('details', 'st-acilir av-ornek-ac'), sm = el('summary'), ad = el('span', 'av-ornek-ac-ad');
    sm.appendChild(ad); sm.appendChild(el('span', 'st-ozet', EN ? 'A short AI Video sample' : 'AI Video’dan kısa bir örnek'));
    det.appendChild(sm); det.appendChild(orn.kok);
    if (orn.kok.hidden) det.hidden = true;
    const adYaz = () => { ad.textContent = det.open ? (EN ? 'Hide sample' : 'Örneği gizle') : (EN ? 'Play sample' : 'Örneği oynat'); };
    let dar = null;
    function kur() {
      const v = !!(mq && mq.matches);
      if (v === dar) return;
      dar = v; det.open = !v; adYaz();
      if (v) { det.removeAttribute('data-av-genis'); if (orn.oynat) orn.oynat(false); } else det.setAttribute('data-av-genis', '');
    }
    function coz() { if (!mq) return; if (typeof mq.removeEventListener === 'function') mq.removeEventListener('change', degis); else if (typeof mq.removeListener === 'function') mq.removeListener(degis); }
    function degis() { if (det.isConnected === false) { coz(); if (katlaCoz === coz) katlaCoz = null; return; } kur(); }
    det.addEventListener('toggle', () => { if (!dar) { if (!det.open) det.open = true; return; } adYaz(); if (orn.oynat) orn.oynat(det.open); });
    if (katlaCoz) katlaCoz();
    if (mq) { if (typeof mq.addEventListener === 'function') mq.addEventListener('change', degis); else if (typeof mq.addListener === 'function') mq.addListener(degis); }
    katlaCoz = coz;
    kur();
    return det;
  }
  /* AX15 (A 2.2a): ornekCip({EN, sec}) → div.av-ornek-cipler: alan boşken textarea'nın hemen altında tek satır, yatay kayan üç örnek
     (SMC btn-cizgi, 44 px; amber yok). Görünür kısa etiket "Dene:" (alanın "Örnek: …" ipucuyla karışmasın); grubun adı kart listesiyle
     aynı "Bir örnekle dene" (aria-label, kısa etiket ekran okuyucudan gizli). Çağıran alan dolunca kok.hidden yazar (ilk
     karakter); ≥1024'te CSS gizler, kart listesi (ornekler) orada kalır. Kenar solması tasmaYaz (kaydırma + boyut değişince). */
  function ornekCip(o) {
    const EN = !!o.EN, k = el('div', 'av-ornek-cipler'), b0 = el('span', 'av-ornek-cip-baslik', EN ? 'Try:' : 'Dene:');
    b0.setAttribute('aria-hidden', 'true'); k.appendChild(b0);
    k.setAttribute('role', 'group'); k.setAttribute('aria-label', EN ? 'Try an example' : 'Bir örnekle dene');
    /* video3 F1: çipte kısa etiket (erişilebilir ad = görünen ad), tık tam istemi yazar; inceleme #1'in üç nokta kuralı (CSS) yedek olarak durur */
    const ciz = x => {
      const konu = EN ? x[2] : x[1], b = el('button', 'btn btn-cizgi av-ornek-cip'); b.type = 'button'; b.setAttribute('data-konu', konu);
      b.appendChild(el('span', 'av-ornek-cip-yazi', EN ? x[4] : x[3]));
      b.addEventListener('click', () => { if (o.sec) o.sec(konu); });
      k.appendChild(b);
    };
    ORNEKLER.forEach(ciz);
    yenileyici(k, '.av-ornek-cip', ciz);
    const yenile0 = k.yenile;
    k.yenile = k7 => { const r = yenile0(k7); if (r) g(); return r; };
    let bagli = false, RO = null;
    const coz = () => { if (RO) RO.disconnect(); RO = null; if (cipCoz === coz) cipCoz = null; };
    const g = () => { if (k.isConnected === false) { if (bagli) coz(); return; } bagli = true; tasmaYaz(k); };
    k.addEventListener('scroll', g, { passive: true });
    if (cipCoz) cipCoz();
    if (typeof ResizeObserver === 'function') { RO = new ResizeObserver(g); RO.observe(k); cipCoz = coz; }
    return k;
  }
  /* AX15 (A-5): projeGit({EN, n, ac}) → { kok: button.btn.btn-metin.av-projeler-git, say(n) }: textarea'nın üstünde "Projeler (n)" (› CSS'te,
     ekran okuyucuya okunmaz). Yalnız cihazda kayıt varken görünür (n > 0); ac() Projeler ekranını açar ("Proje aç" ile aynı yer). */
  function projeGit(o) {
    const EN = !!o.EN, b = el('button', 'btn btn-metin av-projeler-git'); b.type = 'button';
    b.addEventListener('click', () => { if (o.ac) o.ac(); });
    function say(n) { const x = Number(n) > 0 ? Math.floor(Number(n)) : 0; b.textContent = (EN ? 'Projects' : 'Projeler') + ' (' + x + ')'; b.hidden = !x; }
    say(o.n);
    return { kok: b, say };
  }
  /* AX15 (A 3.2): ayrintiOzet(sm, n, EN): İstemi geliştir / gönderiden brif Ayrıntılar'ı kendiliğinden açmaz; ne yaptığı özetin
     alt satırında yazar: n > 0 → "AI doldurdu (n alan)" + data-av-ai; n = 0 (Geri al) → ilk metin geri gelir. */
  function ayrintiOzet(sm, n, EN) {
    const s = sm && sm.querySelector ? sm.querySelector('.st-ozet') : null;
    if (!s) return;
    if (s.avIlk == null) s.avIlk = s.textContent;
    const x = Number(n) > 0 ? Math.floor(Number(n)) : 0;
    s.textContent = !x ? s.avIlk : EN ? 'Filled by AI (' + x + (x === 1 ? ' field)' : ' fields)') : 'AI doldurdu (' + x + ' alan)';
    if (x) sm.setAttribute('data-av-ai', ''); else sm.removeAttribute('data-av-ai');
  }
  /* AX15 inceleme #4: aiAlanSay(once, sonra, {brif, pt, secim}) → AI'ın Ayrıntılar'da gerçekten değiştirdiği alan sayısı (ayrintiOzet ve şerit metni).
     once/sonra: baslangic anlik() (doldur öncesi ve sonrası). Kitle, amaç, ton, stil değeri değiştiyse sayılır (elle yazılmış kitle ezilmez,
     yaratıcıda stil yazılmaz: değişmez, sayılmaz). brif doğruysa (Brif ayrıntıları görünür) her liste ile şekil/foto ayrı alan; yalnız elle
     eklenmiş liste değişmediği için sayılmaz. pt (gönderiden brifte önceki dil/süre/oran) varsa secim ile karşılaştırılır. */
  function aiAlanSay(a, b, o) {
    const x = o || {}, A = a || {}, B = b || {}, ayni = (p, q) => JSON.stringify(p) === JSON.stringify(q);
    let n = ['kitle', 'amac', 'ton', 'tarz'].filter(k => !ayni(A[k], B[k])).length;
    if (x.brif && A.brif && B.brif) n += Object.keys(B.brif).filter(k => k !== 'elle' && !ayni(A.brif[k], B.brif[k])).length;
    if (x.pt && x.secim) n += ['dil', 'sure', 'oran'].filter(k => String(x.pt[k]) !== String(x.secim[k])).length;
    return n;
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

  /* ---------- F11b: türev akışı — ♥ Beğen, Beğendiklerim sekmesi, Geliştir / Benzerini yap panelleri ----------
     turev({EN, istek, duyur, fiyat, kap, hataYazi?}) → { bar, sekmeler, liste, dialog, hataMetni, hataYaz, gdAd, etiket }.
     istek(govde, ms) → Promise<yanıt> (SmcAvOzel.istek: begen/begeniler Turnstile'sız); bu dosyada ağ yok.
     fiyat() → aivideo_kredi ({gelistir, benzer}); kredi sayısı yalnız oradan gelir, sabit fiyat yazılmaz. */
  const PROJE = /^[A-Za-z0-9_-]{8,64}$/;
  function turev(o) {
    const EN = !!o.EN, T = (tr, en) => (EN ? en : tr), D = kok.document;
    const duyur = m => { if (typeof o.duyur === 'function') o.duyur(m); };
    const PLANLAR = EN ? '/en/pricing' : '/fiyatlar';
    function fiyat(a) {
      const K = typeof o.fiyat === 'function' ? o.fiyat() : null, n = K ? K[a] : null;
      return typeof n === 'number' && isFinite(n) && n >= 0 ? Math.floor(n) : null;
    }
    /* etiket('gelistir') → "Geliştir · 10 kredi"; fiyat bilinmiyorsa yalnız ad */
    function etiket(a) {
      const ad = a === 'gelistir' ? T('Geliştir', 'Improve') : T('Benzerini yap', 'Make one like this'), n = fiyat(a);
      return n === null ? ad : ad + ' · ' + n + (EN ? (n === 1 ? ' credit' : ' credits') : ' kredi');
    }
    function dugme(yazi, sinif, fn) { const b = el('button', 'btn ' + (sinif || 'btn-cizgi'), yazi); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
    /* görsel dil adı: A'nın istemci kataloğu (ad_tr/ad_en) varsa dile göre, yoksa sunucunun verdiği ad */
    function gdAd(g) {
      if (!g || typeof g !== 'object') return '';
      const G = kok.SmcAvGorselDil, k = G && typeof G.bul === 'function' ? G.bul(g.kod) : null;
      if (k) { const a = EN ? k.ad_en : k.ad_tr; if (typeof a === 'string' && a) return a.slice(0, 40); }
      return typeof g.ad === 'string' ? g.ad.slice(0, 40) : '';
    }
    const HATA = {
      begeni_yok: ['Önce beğen: Benzerini yap yalnız beğendiğin projede açılır.', 'Like it first: Make one like this only works on projects you liked.'],
      begeni_dolu: ['Beğeni sınırı doldu. Beğendiklerim listesinde en eskisinin beğenisini kaldırıp yeniden dene.', 'You have reached the like limit. Remove the like from your oldest item in My likes and try again.'],
      yalniz_metin_revize: ['Seçtiğin sahnelerde yalnız metin değişir; bunu ücretsiz Revize ile yap.', 'Only the text changes in the scenes you picked; do this with free Revise.'],
      isleniyor: ['Hâlâ hazırlanıyor; birazdan yeniden dene.', 'Still in progress; try again in a moment.'],
      ebeveyn_imzasiz: ['Bu projenin görsel dili kayıtlı değil; Benzerini yap bu projede açılmaz.', 'This project has no saved visual language, so Make one like this is not available for it.'],
      not_found: ['Proje sunucuda bulunamadı. Daha önce oluşturulmuş projelerde bu özellik açılmaz.', 'The project was not found on the server. This is not available for older projects.'],
      oturum: ['Oturumun kapanmış; yeniden giriş yap.', 'Your session has ended; sign in again.'],
      ag: ['Bağlantı kurulamadı; yeniden dene.', 'Could not connect; try again.'],
      zaman: ['Yanıt gecikti; yeniden dene.', 'The response took too long; try again.'],
      zaten: ['Bu geliştirme bugün zaten yapıldı; Projeler listesinden açabilirsin.', 'This improvement was already made today; open it from Projects.'],
    };
    function hataMetni(r) {
      const k = r && typeof r.kod === 'string' ? r.kod : '';
      if (k === 'kredi_yetersiz' || (r && r.durum === 402)) {
        const g = r && typeof r.gerek === 'number' ? r.gerek : null, kl = r && typeof r.kalanKredi === 'number' ? r.kalanKredi : null;
        return T('Kredin yetmiyor', 'You do not have enough credits') + (g !== null ? T(': bu işlem ' + g + ' kredi ister', ': this needs ' + g + ' credits') + (kl !== null ? T(', kalan ' + kl, ', you have ' + kl) : '') : '') + '.';
      }
      if (HATA[k]) return HATA[k][EN ? 1 : 0];
      if (typeof o.hataYazi === 'function') { const m = o.hataYazi(r); if (typeof m === 'string' && m) return m; }
      return T('Bir sorun oluştu; yeniden dene.', 'Something went wrong; try again.');
    }
    /* hataYaz(p, r, on?, kapat?) → p'ye metin; 402'de Planlar bağlantısı; o.hataEk(r, kapat) bir öğe dönerse metnin ardına eklenir
       (E3': 10/10 taslak reddinde "Bir taslak sil"; kapat = açık pencerenin kapatıcısı) */
    function hataYaz(p, r, on, kapat) {
      p.textContent = (on || '') + hataMetni(r);
      if ((r && r.kod === 'kredi_yetersiz') || (r && r.durum === 402)) {
        const a = el('a', 'bag', T('Planları gör', 'See plans')); a.setAttribute('href', PLANLAR); p.appendChild(D.createTextNode ? D.createTextNode(' ') : el('span', null, ' ')); p.appendChild(a);
      }
      const ek = typeof o.hataEk === 'function' ? o.hataEk(r, kapat) : null;
      if (ek) { p.appendChild(D.createTextNode ? D.createTextNode(' ') : el('span', null, ' ')); p.appendChild(ek); }
      return p;
    }
    function iste(g) { return Promise.resolve().then(() => o.istek(g, 15000)).then(y => (y && y.ok === true ? y : Promise.reject({ kod: y && typeof y.error === 'string' ? y.error : 'bicim', mod: g.mod }))); }

    /* bar(p) → önizleme altındaki türev bölümü. AX14 (A 7.4c, yalnız görsel): iki ayrı grup.
       1) Geri bildirim: ♥ Beğen kalp ikon düğmesi (aria-label sabit, durum yalnız aria-pressed; kit ck-ipucu), film puan kartının
          yıldız satırındaki .av-puan-yan yuvasına taşınır (aivideo-puan.js; çubuk eklendikten sonraki görevde, yuvala()). Yuva yoksa
          (puan modülü yüklenmedi) düğme başlığın üstünde kendi satırında kalır (yeni video eylemlerine karışmaz). Taşınınca boş kalan
          satır, türev düğmesi de yoksa bütün çubuk gizlenir. İpucu kite sonradan bağlanır (role=tooltip, Esc sıfırlama).
          Yıldız Beğen'i işaretlemez (ürün kararı §4-B2).
       2) "Bu projeden yeni video" başlıklı grup: Geliştir ve Benzerini yap (beğenilmeden kapalı; bağ aynı). Kredi sayısı aivideo_kredi'den.
       p = { id, baslik, imza?, begeni, degis(bool)?, gelistir?(), benzer?() } */
    function bar(p) {
      const k = el('div', 'av-turev-cubuk'); k.setAttribute('role', 'group');
      const b = el('button', 'btn btn-hafif av-begen'); b.type = 'button'; b.appendChild(ikon('kalp', 'av-ikon av-begen-ikon'));
      b.setAttribute('aria-label', T('Beğen', 'Like'));
      const bk = el('span', 'ck-ipucu-kap av-begen-kap'), bi = el('span', 'ck-ipucu av-begen-yazi', T('Beğen', 'Like')); bi.setAttribute('role', 'tooltip');
      bk.appendChild(b); bk.appendChild(bi); const bs = el('div', 'av-turev-begen'); bs.appendChild(bk);
      const gl = p.gelistir ? dugme(etiket('gelistir'), 'btn-cizgi btn-kucuk av-gelistir-ac', () => p.gelistir(gl)) : null;
      const bz = p.benzer ? dugme(etiket('benzer'), 'btn-cizgi btn-kucuk av-benzer-ac', () => { if (durum) p.benzer(bz); }) : null;
      const ipB = el('span', 'ipucu av-begen-ipucu', T('Önce beğen', 'Like it first')); ipB.id = uid('bip');
      const h = el('h3', 'av-alt-baslik av-turev-baslik', T('Bu projeden yeni video', 'New video from this project')); h.id = uid('tvb');
      const sira = el('div', 'av-turev-sira');
      k.appendChild(bs);
      if (gl || bz) { k.setAttribute('aria-labelledby', h.id); k.appendChild(h); } else { k.setAttribute('aria-label', T('Beğen', 'Like')); sira.hidden = true; }
      if (gl) sira.appendChild(gl); if (bz) { sira.appendChild(bz); sira.appendChild(ipB); }
      k.appendChild(sira);
      const not = el('p', 'not not-hata av-turev-not'); not.hidden = true; k.appendChild(not);
      /* yuvala(y?) → Beğen ve hata notu geri bildirim satırına; y verilmezse çubuğun üst öğesinde film puan kartının yuvası aranır */
      function yuvala(y) {
        const ust = k.parentNode;
        if (!y && ust && typeof ust.querySelector === 'function') y = ust.querySelector('.av-puan[data-hedef="film"] .av-puan-yan');
        if (!y || bk.parentNode === y) return false;
        y.appendChild(bk); y.appendChild(not);
        ipB.textContent = T('Önce yukarıdaki kalple beğen', 'Like it with the heart above first');
        k.setAttribute('data-yuva', ''); bs.hidden = true; if (!gl && !bz) k.hidden = true;
        return true;
      }
      Promise.resolve().then(() => { yuvala(); const c = kok.ck; if (c && typeof c.baslat === 'function' && bk.parentNode) { try { c.baslat(bk.parentNode); } catch (_) { /* kit yoksa role=tooltip yeterli */ } } });
      let durum = false, mesgul = false;
      function ayarla(v) {
        durum = !!v; b.setAttribute('aria-pressed', String(durum));
        if (bz) { bz.disabled = !durum; if (durum) bz.removeAttribute('aria-describedby'); else bz.setAttribute('aria-describedby', ipB.id); }
        ipB.hidden = durum || !bz;
      }
      ayarla(p.begeni);
      b.addEventListener('click', () => {
        if (mesgul) return;
        mesgul = true; const yeni = !durum; ayarla(yeni); b.setAttribute('aria-busy', 'true'); not.hidden = true;
        const g = { mod: 'begen', proje_id: p.id, begen: yeni };
        if (yeni) { g.baslik = String(p.baslik || '').slice(0, 80); if (typeof p.imza === 'string' && p.imza) g.imza = p.imza; }
        iste(g).then(() => {
          mesgul = false; b.removeAttribute('aria-busy');
          if (typeof p.degis === 'function') p.degis(yeni);
          duyur(yeni ? T('Beğenildi; Beğendiklerim listesine eklendi.', 'Liked; added to My likes.') : T('Beğeni kaldırıldı.', 'Like removed.'));
        }, r => {
          mesgul = false; b.removeAttribute('aria-busy'); ayarla(!yeni);
          const m = T('Beğeni kaydedilemedi', 'Could not save like');
          hataYaz(not, r, m + ': '); not.hidden = false; duyur(m + '. ' + hataMetni(r));
        });
      });
      return { kok: k, ayarla, begeni: () => durum, dugme: b, gelistir: gl, benzer: bz, yuvala };
    }

    /* sekmeler(tum, beg, secim?) → role=tablist; ←/→/Home/End otomatik etkinleştirir; seçili olmayan panel hidden */
    function sekmeler(tum, beg, secim) {
      const k = el('div', 'av-sekmeli'), tl = el('div', 'av-sekmeler'); tl.setAttribute('role', 'tablist'); tl.setAttribute('aria-label', T('Proje listesi', 'Project list'));
      const pan = [tum, beg], sek = [];
      [T('Tüm projeler', 'All projects'), T('Beğendiklerim', 'My likes')].forEach((ad, i) => {
        const t = el('button', 'av-sekme', ad); t.type = 'button'; t.id = uid('sek'); t.setAttribute('role', 'tab');
        if (!pan[i].id) pan[i].id = uid('spn');
        t.setAttribute('aria-controls', pan[i].id); pan[i].setAttribute('role', 'tabpanel'); pan[i].setAttribute('aria-labelledby', t.id); pan[i].setAttribute('tabindex', '0');
        t.addEventListener('click', () => sec(i, false)); sek.push(t); tl.appendChild(t);
      });
      let simdi = -1;
      function sec(i, odak) {
        sek.forEach((t, j) => { t.setAttribute('aria-selected', String(j === i)); t.setAttribute('tabindex', j === i ? '0' : '-1'); pan[j].hidden = j !== i; });
        if (odak) sek[i].focus();
        if (i !== simdi) { simdi = i; if (typeof secim === 'function') secim(i); }
      }
      tl.addEventListener('keydown', e => {
        const i = sek.indexOf(e.target); if (i < 0) return;
        const n = e.key === 'ArrowRight' ? (i + 1) % 2 : e.key === 'ArrowLeft' ? (i + 1) % 2 : e.key === 'Home' ? 0 : e.key === 'End' ? 1 : -1;
        if (n < 0) return; e.preventDefault(); sec(n, true);
      });
      k.appendChild(tl); k.appendChild(tum); k.appendChild(beg); sec(0, false);
      return { kok: k, sec, sekmeler: sek };
    }

    /* liste(p) → Beğendiklerim: sunucu listesi (50'lik sayfa, sonraki imleci). Yerelde karşılığı olmayan satır ne yapılacağını söyler
       ("Bu cihazda kayıtlı değil…": silinmiş ya da başka cihazda olabilir, kesin yer söylemez; buradan benzerini yap; UX bölüm 7 B12-1): yalnız Benzerini yap (Geliştir yerel film ister).
       Boş liste kit ck-durum'u (başlık + neden; eylem yok, Tüm projeler sekmesi hemen yanında).
       AX16 (A 11.1–11.2): satır Tüm projeler ile aynı bileşen (p.satir = SmcAvTaslakListe satir): küçük resim (yerel projenin paleti, yoksa boş çerçeve),
       başlık kısaltılmaz (CSS iki satır + title), birincil "Benzerini yap · N kredi" (yalnız düğme tıklanır; N aivideo_kredi.benzer), Geliştir ve
       "Beğeniyi kaldır" hayalet. p = { satir(o), yerel(id)→bool, film?(id)→film, gelistir?(x, düğme), benzer?(x, düğme), tarzAd?(t), kaldirildi?(id) } */
    function liste(p) {
      const k = el('div', 'av-begeni-kap'), dur = el('p', 'not av-begeni-durum'), ul = el('ul', 'av-taslaklar av-begeniler'), bosK = el('div', 'ck-durum av-begeni-bos');
      dur.setAttribute('role', 'status'); bosK.hidden = true;
      bosK.appendChild(el('h3', 'ck-durum__baslik', T('Henüz beğendiğin proje yok', 'No liked projects yet')));
      bosK.appendChild(el('p', 'ck-durum__metin', T('Düzenleyicide Beğen’e bastığın projeler burada toplanır; sonra buradan benzerini yaparsın.', 'Projects you like in the editor collect here; later you can make one like them from here.')));
      const daha = dugme(T('Daha fazla göster', 'Show more'), 'btn-cizgi btn-kucuk av-begeni-daha', () => yukle(true)); daha.hidden = true;
      k.appendChild(dur); k.appendChild(bosK); k.appendChild(ul); k.appendChild(daha);
      let imlec = null, yuk = false, n = 0;
      function bosYaz() { dur.hidden = true; dur.textContent = ''; bosK.hidden = !!n; }
      /* AX16 inceleme 5: kaldırılan satırdaki odak BODY'ye düşmez: sonraki (yoksa önceki) görünür satırın ilk düğmesi; liste boşsa kartın h2'si (Tüm projeler'deki silme ile aynı) */
      function odakSonra(li) {
        const yan = y => { let s = li[y]; while (s && s.hidden) s = s[y]; return s; }, s = yan('nextElementSibling') || yan('previousElementSibling');
        const b = s && s.querySelector('.btn:not([disabled])'), bl = !b && typeof k.closest === 'function' ? k.closest('section') : null, h = b || (bl && bl.querySelector('h2'));
        if (h && typeof h.focus === 'function') h.focus();
      }
      function satir(x) {
        if (!x || typeof x.proje_id !== 'string' || !PROJE.test(x.proje_id) || typeof p.satir !== 'function') return null;
        const yerel = !!(typeof p.yerel === 'function' && p.yerel(x.proje_id)), gl = yerel && typeof p.gelistir === 'function', bz = typeof p.benzer === 'function';
        const ad = typeof x.baslik === 'string' && x.baslik.trim() ? x.baslik.trim() : T('Adsız proje', 'Untitled project');
        const yf = typeof p.film === 'function' ? p.film(x.proje_id) : null, yo = !!(yf && typeof yf === 'object'), film = Object.assign({}, yo ? yf : {}, { baslik: ad });
        const tz = typeof x.tarz === 'string' && x.tarz ? (typeof p.tarzAd === 'function' && p.tarzAd(x.tarz)) || x.tarz.slice(0, 40) : '';
        const ek = (gl ? [{ metin: etiket('gelistir'), sinif: 'av-gelistir-ac' }] : []).concat([{ metin: T('Beğeniyi kaldır', 'Remove like'), sinif: 'av-begeni-kaldir' }]);
        const r = p.satir({ film, renk: yo, rozet: gdAd(x.gorsel_dil), ust: tz, tumSatir: false, ek,
          not: yerel ? '' : T('Bu cihazda kayıtlı değil. Başka cihazda açtıysan orada düzenleyebilirsin; buradan benzerini yapabilirsin.', 'Not saved on this device. If you made it on another device, edit it there; you can make one like it here.'),
          ac: bz ? { metin: etiket('benzer'), sinif: 'av-benzer-ac' } : false });
        const li = r.li, b = r.ac, kal = r.ek[r.ek.length - 1], g = gl ? r.ek[0] : null;
        li.className += ' av-begeni'; li.setAttribute('data-proje', x.proje_id);
        if (b) b.addEventListener('click', () => p.benzer(x, b));
        if (g) g.addEventListener('click', () => p.gelistir(x, g));
        kal.addEventListener('click', () => {
          if (kal.disabled) return; kal.disabled = true;
          iste({ mod: 'begen', proje_id: x.proje_id, begen: false }).then(() => {
            const ak = D.activeElement, od = !ak || ak === D.body || (typeof li.contains === 'function' && li.contains(ak));
            li.hidden = true; n = Math.max(0, n - 1); bosYaz(); if (od) odakSonra(li); duyur(T('Beğeni kaldırıldı: ', 'Like removed: ') + ad);
            if (typeof p.kaldirildi === 'function') p.kaldirildi(x.proje_id);
          }, r => { kal.disabled = false; duyur(T('Beğeni kaldırılamadı. ', 'Could not remove the like. ') + hataMetni(r)); });
        });
        return li;
      }
      function yukle(devam) {
        if (yuk) return Promise.resolve();
        yuk = true;
        if (!devam) { ul.textContent = ''; imlec = null; n = 0; }
        dur.hidden = false; dur.textContent = T('Yükleniyor…', 'Loading…'); daha.hidden = true; if (!devam) bosK.hidden = true;
        const g = { mod: 'begeniler', dil: EN ? 'en' : 'tr' }; if (devam && imlec !== null) g.once = imlec;
        return iste(g).then(y => {
          (Array.isArray(y.liste) ? y.liste : []).forEach(x => { const s = satir(x); if (s) { ul.appendChild(s); n++; } });
          imlec = typeof y.sonraki === 'string' || typeof y.sonraki === 'number' ? y.sonraki : null;
          daha.hidden = imlec === null; bosYaz();
        }, r => { dur.hidden = false; bosK.hidden = true; hataYaz(dur, r, T('Beğendiklerin yüklenemedi. ', 'Could not load your likes. ')); daha.hidden = imlec === null; })
          .then(() => { yuk = false; });
      }
      return { kok: k, yukle, liste: ul };
    }

    /* dialog(baslik, sinif) → yerel <dialog> (showModal; yoksa open özniteliği), Tab odak tuzağı, Esc kapatır, kapanınca odak tetikleyiciye döner */
    function dialog(baslik, sinif) {
      const dlg = el('dialog', 'av-turev-dlg' + (sinif ? ' ' + sinif : '')), ic = el('div', 'dlg'), bas = el('div', 'dlg-bas'), h = el('h2', null, baslik);
      h.id = uid('dh'); h.setAttribute('tabindex', '-1'); dlg.setAttribute('aria-labelledby', h.id);
      const kapatB = dugme(T('Kapat', 'Close'), 'btn-cizgi btn-kucuk av-dlg-kapat', () => kapat());
      bas.appendChild(h); bas.appendChild(kapatB); ic.appendChild(bas);
      const govde = el('div', 'av-turev-govde'), alt = el('div', 'dlg-alt');
      ic.appendChild(govde); ic.appendChild(alt); dlg.appendChild(ic);
      let donus = null, acik = false, sonra = null;
      function odaklar() {
        const L = typeof dlg.querySelectorAll === 'function' ? Array.prototype.slice.call(dlg.querySelectorAll('button,input,textarea,select,a[href]')) : [];
        return L.filter(x => !x.disabled && !x.hidden && (typeof x.getClientRects !== 'function' || x.getClientRects().length > 0));
      }
      dlg.addEventListener('keydown', e => {
        if (e.key === 'Escape') { e.preventDefault(); kapat(); return; }
        if (e.key !== 'Tab') return;
        const L = odaklar(); if (!L.length) return;
        const ilk = L[0], son = L[L.length - 1], a = D.activeElement;
        if (e.shiftKey && (a === ilk || a === h)) { e.preventDefault(); son.focus(); }
        else if (!e.shiftKey && a === son) { e.preventDefault(); ilk.focus(); }
      });
      dlg.addEventListener('cancel', e => { e.preventDefault(); kapat(); });
      function ac(tetik, kapaninca) {
        donus = tetik || D.activeElement || null; sonra = kapaninca || null;
        (o.kap || D.body).appendChild(dlg);
        if (typeof dlg.showModal === 'function') { try { dlg.showModal(); } catch (e) { dlg.setAttribute('open', ''); } } else dlg.setAttribute('open', '');
        acik = true; h.focus();
      }
      function kapat() {
        if (!acik) return;
        acik = false;
        if (typeof dlg.close === 'function' && dlg.open) dlg.close(); else dlg.removeAttribute('open');
        if (dlg.parentNode && typeof dlg.parentNode.removeChild === 'function') dlg.parentNode.removeChild(dlg);
        if (donus && typeof donus.focus === 'function') { try { donus.focus(); } catch (e) { donus = null; } }
        if (typeof sonra === 'function') sonra();
      }
      return { dlg, govde, alt, baslik: h, ac, kapat, acik: () => acik };
    }


    /* gelistirPanel(p, tetik) → Geliştir dialog'u (açılmış). p = { film, adaylar: [{i, yazi, ozel}], durum(secili[]) → {sinif, hepsiMetin},
       gonder(dizin, istek, ilerle(metin), sekil) → Promise, revize?(dizin, istek), max? }. sekil: 'ayni'|'yumusak'|'ikon'|'organik'|'keskin' (F12-6). En çok 3 sahne (yaratıcı filmde p.max, F11d);
       sınırın bir fazlası devre dışı ve açıklamalı.
       Hepsi "yalnız metin" ise onay düğmesi ücretsiz Revize'ye yönlendirir (sunucu 409 yalniz_metin_revize ile aynı karar). */
    function gelistirPanel(p, tetik) {
      const d = dialog(T('Geliştir', 'Improve'), 'av-turev-panel'), MAX = Number.isInteger(p.max) && p.max > 0 && p.max <= 40 ? p.max : 3;
      d.govde.appendChild(el('p', 'ipucu', T('En çok ' + MAX + ' sahne seç ve ne değişsin yaz. Yeni bir proje oluşur; bu proje olduğu gibi kalır.', 'Pick up to ' + MAX + ' scenes and say what should change. A new project is created; this one stays as it is.')));
      const fs = el('fieldset', 'av-turev-sahneler'), lg = el('legend', null, T('Sahneler', 'Scenes')), ul = el('ul', 'av-turev-liste');
      const ip = el('p', 'ipucu av-turev-sinir', T('En çok ' + MAX + ' sahne seçebilirsin. Başka bir sahne için önce birinin seçimini kaldır.', 'You can pick up to ' + MAX + ' scenes. To pick another, clear one first.'));
      ip.id = uid('tsn'); ip.hidden = true;
      fs.appendChild(lg); fs.appendChild(ul); fs.appendChild(ip); d.govde.appendChild(fs);
      const kutular = (Array.isArray(p.adaylar) ? p.adaylar : []).map(a => {
        const li = el('li', 'av-turev-oge'), lb = el('label', 'av-turev-sec'), cb = el('input');
        cb.type = 'checkbox'; cb.value = String(a.i); cb.id = uid('tsc'); lb.setAttribute('for', cb.id);
        const ad = el('span', 'av-turev-ad', T('Sahne ' + (a.i + 1), 'Scene ' + (a.i + 1)));
        const yz = el('span', 'av-turev-yazi', a.yazi || T('(metinsiz)', '(no text)'));
        const rz = el('span', 'av-turev-rozet', a.ozel ? T('özel', 'custom') : ''); rz.hidden = !a.ozel;
        const ym = el('span', 'av-turev-metin', T('yalnız metin', 'text only')); ym.hidden = true;
        lb.appendChild(cb); lb.appendChild(ad); lb.appendChild(rz); lb.appendChild(ym); lb.appendChild(yz);
        li.appendChild(lb); ul.appendChild(li);
        cb.addEventListener('change', guncelle);
        return { i: a.i, cb, ym };
      });
      const mid = uid('tmt'), ml = el('label', 'av-turev-etiket', T('Ne değişsin?', 'What should change?')), ta = el('textarea', 'av-turev-istek');
      ml.setAttribute('for', mid); ta.id = mid; ta.setAttribute('maxlength', '300'); ta.setAttribute('rows', '3');
      ta.setAttribute('placeholder', T('Örn. daha hızlı olsun, rakamı öne çıkar', 'e.g. make it faster, bring the number forward'));
      const sy = el('p', 'ipucu av-turev-sayac'); sy.id = uid('tsy'); sy.setAttribute('aria-live', 'polite'); ta.setAttribute('aria-describedby', sy.id);
      const sayYaz = () => { sy.textContent = T(ta.value.length + '/300 karakter', ta.value.length + '/300 characters'); };
      ta.addEventListener('input', sayYaz); sayYaz();
      /* F12-6: Şekil yönergesi (sunucu enum'u yumusak|ikon|organik|keskin; "ayni" gövdeye girmez). İnceleme: varsayılan "Otomatik" —
         seçim yokken model yazdığın isteğe göre şekli değiştirebilir ("Aynı kalsın" etiketi bunu saklıyordu). Seçim yalnız yeniden
         çizilen sahnelere uygulanır; Revize'ye (yalnız metin) yönlendirmede devre dışı. */
      const sk = segment({ baslik: T('Şekil', 'Shape'), sinif: 'av-turev-sekil', deger: 'ayni', EN,
        ipucu: T('Otomatik: yazdığın isteğe göre karar verilir. Seçtiğin şekil yalnız yeniden çizilen sahnelere uygulanır.', 'Auto: decided from what you write. The shape you pick applies only to scenes that are redrawn.'),
        liste: [['ayni', T('Otomatik', 'Auto')], ['yumusak', T('Daha yumuşak', 'Softer')], ['ikon', T('İkonlu', 'Icons')],
          ['organik', T('Organik', 'Organic')], ['keskin', T('Keskin', 'Sharp')]] });
      sk.addEventListener('change', guncelle);
      const not = el('p', 'not av-turev-onay'), ilk = el('p', 'not av-turev-ilerle'), hata = el('p', 'not not-hata av-turev-hata');
      ilk.setAttribute('role', 'status'); ilk.hidden = true; hata.hidden = true; hata.setAttribute('tabindex', '-1');
      [ml, ta, sy, sk, not, ilk, hata].forEach(x => d.govde.appendChild(x));
      let mesgul = false, zorla = false, hm = false;
      const vaz = dugme(T('Vazgeç', 'Cancel'), 'btn-cizgi', () => { if (!mesgul) d.kapat(); });
      const gb = dugme(etiket('gelistir'), 'btn-ana av-turev-gonder', gonder);
      d.alt.appendChild(vaz); d.alt.appendChild(gb);
      function secili() { return kutular.filter(k => k.cb.checked).map(k => k.i); }
      function guncelle() {
        const s = secili(), dl = typeof p.durum === 'function' ? p.durum : () => ({ sinif: {}, hepsiMetin: false }), D0 = dl(s), dolu = s.length >= MAX;
        kutular.forEach(k => {
          const c = k.cb.checked, sn = c ? D0.sinif[k.i] : dl(s.concat([k.i])).sinif[k.i];
          k.ym.hidden = sn !== 'metin';
          k.cb.disabled = mesgul || (!c && dolu);
          if (!c && dolu) k.cb.setAttribute('aria-describedby', ip.id); else k.cb.removeAttribute('aria-describedby');
        });
        ip.hidden = !dolu;
        hm = zorla || D0.hepsiMetin; sk.disabled = mesgul || hm;
        const n = fiyat('gelistir');
        gb.textContent = hm ? T('Bunu ücretsiz Revize ile yap', 'Do this with free Revise') : etiket('gelistir');
        not.textContent = hm ? T('Seçtiğin sahnelerde yalnız metin değişir; Revize kredi harcamaz.', 'Only the text changes in the scenes you picked; Revise uses no credits.')
          + (sk.value && sk.value !== 'ayni' ? T(' Şekil seçimi Revize’de kullanılmaz.', ' The shape choice is not used in Revise.') : '')
          : (n !== null ? T(n + ' kredi düşülecek. ', n + (n === 1 ? ' credit' : ' credits') + ' will be used. ') : '') + T('Seçmediğin sahneler aynen kalır.', 'Scenes you did not select stay the same.');
      }
      function hataGoster(r) { hataYaz(hata, r, '', () => d.kapat()); hata.hidden = false; duyur(hata.textContent); hata.focus(); }
      function gonder() {
        if (mesgul) return;
        const s = secili(), t = ta.value.trim();
        hata.hidden = true;
        if (!s.length) { hata.textContent = T('En az 1 sahne seç.', 'Pick at least 1 scene.'); hata.hidden = false; duyur(hata.textContent); if (kutular[0]) kutular[0].cb.focus(); return; }
        if (t.length < 3) { hata.textContent = T('Ne değişeceğini en az 3 karakterle yaz.', 'Describe the change in at least 3 characters.'); hata.hidden = false; duyur(hata.textContent); ta.focus(); return; }
        if (hm) { if (typeof p.revize === 'function') { d.kapat(); p.revize(s, t); } return; }
        mesgul = true; gb.setAttribute('aria-busy', 'true'); vaz.disabled = true; ta.readOnly = true; guncelle();
        ilk.hidden = false; ilk.textContent = T('Geliştiriliyor…', 'Improving…'); duyur(ilk.textContent);
        Promise.resolve().then(() => p.gonder(s, t, m => { ilk.textContent = m; duyur(m); }, sk.value)).then(() => {
          mesgul = false; d.kapat();
        }, r => {
          mesgul = false; gb.removeAttribute('aria-busy'); vaz.disabled = false; ta.readOnly = false; ilk.hidden = true;
          if (r && r.kod === 'yalniz_metin_revize') zorla = true;
          guncelle(); hataGoster(r);
        });
      }
      guncelle();
      d.ac(tetik);
      return { d, kutular, metin: ta, sekil: sk, gonder: gb, onay: not, hata, guncelle, secili };
    }

    /* benzerPanel(p, tetik) → Benzerini yap dialog'u (açılmış). p = { ad?, gd?: {kod, ad}, ayniKonu?(konu) → bool,
       gonder({konu, kitle}, ilerle(metin)) → Promise }. Görsel dil ve kurgu iskeleti ebeveynden; konu yeni.
       Konu öncekiyle aynıysa (yerel kontrol) gönderim önce onay ister: düğme onaya döner, ikinci basış gönderir (confirm() yok). */
    function benzerPanel(p, tetik) {
      const d = dialog(T('Benzerini yap', 'Make one like this'), 'av-turev-panel av-benzer-panel');
      d.govde.appendChild(el('p', 'ipucu', T('Görsel dil ve kurgu iskeleti korunur, içerik yeni olur. Yeni bir proje oluşur; bu proje olduğu gibi kalır.', 'Keeps the visual language and edit structure with new content. A new project is created; this one stays as it is.')));
      /* AX16 (A 11.1): kaynak adı kısaltılmaz; .av-taslak-ad CSS'te iki satırda keser, title tam ad */
      const bilgi = el('p', 'av-benzer-kaynak'), ad = typeof p.ad === 'string' && p.ad.trim() ? p.ad.trim() : '', gd = gdAd(p.gd);
      if (ad) { const ka = el('span', 'av-taslak-ad', ad); ka.setAttribute('title', ad); bilgi.appendChild(ka); }
      if (gd) bilgi.appendChild(el('span', 'av-gd-rozet', gd));
      bilgi.hidden = !ad && !gd; d.govde.appendChild(bilgi);
      const kid = uid('bkn'), kl = el('label', 'av-turev-etiket', T('Yeni konu', 'New topic')), ta = el('textarea', 'av-turev-istek av-benzer-konu');
      kl.setAttribute('for', kid); ta.id = kid; ta.setAttribute('maxlength', '300'); ta.setAttribute('rows', '3'); ta.required = true;
      ta.setAttribute('placeholder', T('Örn. yeni ürünümüzün 3 faydası', 'e.g. 3 benefits of our new product'));
      const sy = el('p', 'ipucu av-turev-sayac'); sy.id = uid('bsy'); sy.setAttribute('aria-live', 'polite'); ta.setAttribute('aria-describedby', sy.id);
      const sayYaz = () => { sy.textContent = T(ta.value.length + '/300 karakter', ta.value.length + '/300 characters'); };
      const tid = uid('bkt'), tl = el('label', 'av-turev-etiket', T('Hedef kitle (isteğe bağlı)', 'Audience (optional)')), ki = el('input', 'av-benzer-kitle');
      tl.setAttribute('for', tid); ki.id = tid; ki.type = 'text'; ki.setAttribute('maxlength', '120'); ki.setAttribute('autocomplete', 'off');
      const not = el('p', 'not av-turev-onay'), ilk = el('p', 'not av-turev-ilerle'), hata = el('p', 'not not-hata av-turev-hata');
      ilk.setAttribute('role', 'status'); ilk.hidden = true; hata.hidden = true; hata.setAttribute('tabindex', '-1');
      [kl, ta, sy, tl, ki, not, ilk, hata].forEach(x => d.govde.appendChild(x));
      let mesgul = false, onayli = false, soruldu = false;
      const vaz = dugme(T('Vazgeç', 'Cancel'), 'btn-cizgi', () => { if (!mesgul) d.kapat(); });
      const gb = dugme(etiket('benzer'), 'btn-ana av-turev-gonder', gonder);
      d.alt.appendChild(vaz); d.alt.appendChild(gb);
      const kredi = () => { const n = fiyat('benzer'); return n !== null ? T(n + ' kredi düşülecek.', n + (n === 1 ? ' credit' : ' credits') + ' will be used.') : ''; };
      function guncelle() {
        const n = fiyat('benzer');
        if (soruldu && !onayli) {
          gb.textContent = T('Yine de oluştur', 'Create anyway');
          not.textContent = n !== null ? T('Konu öncekiyle aynı; yine de ' + n + ' kredi düşülecek.', 'Same topic as before; ' + n + (n === 1 ? ' credit' : ' credits') + ' will still be used.')
            : T('Konu öncekiyle aynı; yine de kredi düşülecek.', 'Same topic as before; credits will still be used.');
        } else { gb.textContent = etiket('benzer'); not.textContent = kredi(); }
        not.hidden = !not.textContent;
      }
      /* konu değişince onay sıfırlanır: aynı konu yeniden sorulur */
      ta.addEventListener('input', () => { sayYaz(); if (soruldu || onayli) { soruldu = false; onayli = false; guncelle(); } });
      sayYaz();
      function hataGoster(r) { hataYaz(hata, r, '', () => d.kapat()); hata.hidden = false; duyur(hata.textContent); hata.focus(); }
      function gonder() {
        if (mesgul) return;
        const konu = ta.value.trim(), kitle = ki.value.trim();
        hata.hidden = true;
        if (konu.length < 3) { hata.textContent = T('Konuyu en az 3 karakterle yaz.', 'Write the topic in at least 3 characters.'); hata.hidden = false; duyur(hata.textContent); ta.focus(); return; }
        if (!onayli && typeof p.ayniKonu === 'function' && p.ayniKonu(konu)) {
          if (!soruldu) { soruldu = true; guncelle(); duyur(not.textContent); return; }
          onayli = true;
        }
        mesgul = true; gb.setAttribute('aria-busy', 'true'); vaz.disabled = true; ta.readOnly = true; ki.readOnly = true;
        ilk.hidden = false; ilk.textContent = T('Benzeri hazırlanıyor…', 'Preparing the new video…'); duyur(ilk.textContent);
        Promise.resolve().then(() => p.gonder({ konu, kitle }, m => { ilk.textContent = m; duyur(m); })).then(() => {
          mesgul = false; d.kapat();
        }, r => {
          mesgul = false; gb.removeAttribute('aria-busy'); vaz.disabled = false; ta.readOnly = false; ki.readOnly = false; ilk.hidden = true;
          guncelle(); hataGoster(r);
        });
      }
      guncelle();
      d.ac(tetik);
      return { d, konu: ta, kitle: ki, gonder: gb, onay: not, hata, guncelle };
    }

    return { bar, sekmeler, liste, dialog, gelistirPanel, benzerPanel, hataMetni, hataYaz, gdAd, etiket, fiyat, PLANLAR };
  }

  /* video3 ara: başlangıç formunun yazısı sayfa yenilenince geri gelsin. istemDepo({w}) → { yaz(brif), oku(), sil() }; brif = "Taslaklar'dan
     Geri" ile aynı nesne (aivideo.js brifAl). Yalnız bu sekme (sessionStorage), en çok 1 saat; "studyo-son-" öneki çıkışta hesap
     temizliğine girer (ust-hesap.js / smc-hesap.js YEREL_ON). Kayıt hesap etiketini taşır: etiket değiştiyse (çıkış, başka hesap) ne okunur
     ne yazılır, silinir. Form açıkken etiket bir kez öğrenilir; sonradan değişirse formdaki yazı yeni hesaba yazılmaz. Depo kapalı ya da
     doluysa sessizce kayıtsız devam. */
  const ISTEM_K = 'studyo-son-aivideo-istem', ISTEM_MS = 3600000;
  function istemDepo(o) {
    const w = o.w, dep = () => { try { return w.sessionStorage || null; } catch (_) { return null; } };
    const sahip = () => { try { return w.localStorage.getItem('smc-yerel-sahip') || ''; } catch (_) { return ''; } };
    let ilk = sahip();
    const sil = () => { try { const s = dep(); if (s) s.removeItem(ISTEM_K); } catch (_) { /* kapalı */ } };
    function yaz(b) {
      const sh = sahip(); if (!ilk) ilk = sh;
      if (sh !== ilk || !b || typeof b.konu !== 'string' || !b.konu.trim()) { sil(); return false; }
      try { const s = dep(); if (!s) return false; s.setItem(ISTEM_K, JSON.stringify({ t: Date.now(), sahip: sh, brif: b })); return true; } catch (_) { return false; }
    }
    function oku() {
      let k = null; try { const s = dep(); k = s ? JSON.parse(s.getItem(ISTEM_K) || 'null') : null; } catch (_) { k = null; }
      const b = k && typeof k === 'object' && k.brif, yas = b ? Date.now() - Number(k.t) : NaN;
      if (!b || typeof b !== 'object' || typeof b.konu !== 'string' || !b.konu.trim() || !(yas < ISTEM_MS) || k.sahip !== sahip()) { sil(); return null; }
      b.konu = b.konu.slice(0, 300).replace(/[\uD800-\uDBFF]$/, ''); return b;   // sınırda bölünen emojinin yarısı atılır
    }
    return { yaz, oku, sil };
  }

  return { ALT, segment, tarzSec, tarzKapat, kart, palet, grup, temaUygula, VARS, ikon, dugmeYaz, ikonDugme, acikIlk, acikKaydir, acikTakas, sahneUst, ilerle, cubuk, ILERLEME, disaIlerleme, disaDosyalar, ORNEKLER, ORNEKLER7, ornekMi, ORNEK_FILM, ornekler, ornekKilit, ornek, ornekKapat, basIzgara, turev, tasmaYaz, ornekKatla, ornekCip, projeGit, ayrintiOzet, aiAlanSay, istemDepo };
});
