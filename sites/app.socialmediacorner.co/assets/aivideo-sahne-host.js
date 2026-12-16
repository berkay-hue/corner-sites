/* aivideo-sahne-host.js — SmcAvSahne (F11 Yaratıcı mod): özel sahne kodunu ayrı kökenli, kum havuzlu kabukta
   (https://smc-sahne.pages.dev/k1; Pages .html'yi 308 ile yönlendirir) çizdirir ve kareleri ImageBitmap olarak alır. Kod bu sayfada ASLA çalışmaz.
   iframe: sandbox="allow-scripts" (allow-same-origin YOK → köken "null"), allow="" (izin yok), referrerpolicy no-referrer.
   Mesaj kabulü: e.source === iframe.contentWindow, e.origin === "null", v === 1, beklenen tür; kare yanıtında n bekleyen
   bir isteğe eşit, id aynı, bmp gerçek ImageBitmap ve istenen w×h. Mesaj metni DOM'a hiç yazılmaz.
   Bekçi: ilk nabız 5 sn, hazir 5 sn, nabız 3 sn, kare 2 sn. Kare zaman aşımında o sahne yedeğe düşer, kabuk en çok 2 kez
   yeniden kurulur (öteki sahneler yeniden yüklenir); üçüncüde tüm sahneler yedek. Üst üste 3 çalışma hatası → yedek.
   Yedek = motor sahneyi ozel.yedek_tur şablonuyla çizer; video her durumda çıkar.
   Bitmap sahipliği bu modüldedir: önbellek (LRU 90, piksel bütçesi) çıkardığı bitmap'i kapatır; çağıran kapatmaz.
   Klasik <script defer>; tek genel ad window.SmcAvSahne; Node'da module.exports (olustur ile sahte pencereyle test). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports;
  const api = kur(kok, node ? (ad => { try { return require('./' + ad); } catch (e) { return null; } }) : null);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvSahne) kok.SmcAvSahne = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, gerek) {
  'use strict';

  const KAYNAK = 'https://smc-sahne.pages.dev/k1?v=1';
  const SURE = Object.freeze({ ac: 5000, hazir: 5000, nabiz: 3000, kare: 2000 });
  const YENIDEN_MAX = 2, CALISMA_MAX = 3, LRU_MAX = 90, PIKSEL_MAX = 48e6, BEKLEYEN_MAX = 8;
  const SAHNE_MAX = 3, KOD_MAX = 12288, TOPLAM_MAX = 36864, VERI_MAX = 16384;
  const ID_RE = /^[A-Za-z0-9_-]{1,40}$/, HEX_RE = /^#[0-9a-f]{6}$/i, FONT_RE = /^[A-Za-z0-9 ,"'-]+$/;
  const HATA = ['boyut', 'yasak', 'derleme', 'kayit_yok', 'calisma'];
  const PALET_ANAHTAR = ['bg', 'fg', 'vurgu', 'ikincil', 'vurguMetin', 'vurguUstu', 'soluk'];
  const FONT = '"Manrope","Manrope Yedek",system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif';

  const sayi = x => typeof x === 'number' && Number.isFinite(x);
  const duzNesne = x => !!x && typeof x === 'object' && !Array.isArray(x);
  function utf8(s) {
    let n = 0;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) { n += 4; i++; } else n += 3;
    }
    return n;
  }
  function ozet(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const lib = ad => (kok && kok[ad]) || null;
  const Sema = () => lib('SmcAvSema') || (gerek && gerek('aivideo-sema.js'));
  const Palet = () => lib('SmcAvPalet') || (gerek && gerek('aivideo-palet.js'));
  const Motor = () => lib('SmcAvMotor') || null;

  /* ---------- şema süzgeci ---------- */
  function projeTemizle(p) {
    if (!duzNesne(p)) return null;
    const w = p.w, h = p.h;
    if (!Number.isInteger(w) || !Number.isInteger(h) || w < 16 || h < 16 || w > 4096 || h > 4096) return null;
    const ham = duzNesne(p.palet) ? p.palet : {}, palet = {};
    for (const k of PALET_ANAHTAR) if (typeof ham[k] === 'string' && HEX_RE.test(ham[k])) palet[k] = ham[k].toLocaleLowerCase('en-US');
    const g = duzNesne(p.guvenli) ? p.guvenli : null;
    const gOk = g && sayi(g.x) && sayi(g.y) && sayi(g.w) && sayi(g.h) && g.w > 0 && g.h > 0;
    return {
      w, h, fps: sayi(p.fps) && p.fps >= 1 && p.fps <= 60 ? p.fps : 30,
      tohum: sayi(p.tohum) ? p.tohum >>> 0 : 1,
      palet,
      font: typeof p.font === 'string' && p.font.length <= 300 && FONT_RE.test(p.font) ? p.font : FONT,
      guvenli: gOk ? { x: g.x, y: g.y, w: g.w, h: g.h } : null,
      dil: p.dil === 'en' ? 'en' : 'tr',
    };
  }
  function veriTemizle(v) {
    if (!duzNesne(v)) return {};
    let j;
    try { j = JSON.stringify(v); } catch (e) { return {}; }
    if (typeof j !== 'string' || j.length > VERI_MAX) return {};
    const o = JSON.parse(j), out = {};
    if (typeof o.baslik === 'string') out.baslik = o.baslik.slice(0, 200);
    const liste = (a, n, f) => (Array.isArray(a) ? a.slice(0, n).filter(f) : []);
    out.metinler = liste(o.metinler, 6, x => typeof x === 'string').map(x => x.slice(0, 200));
    out.sayilar = liste(o.sayilar, 8, sayi);
    out.etiketler = liste(o.etiketler, 8, x => typeof x === 'string').map(x => x.slice(0, 200));
    return out;
  }
  /* sahnelerTemizle(liste) → { tamam:[{id,sure,veri,kod}], red:[{id,hata}] } — en çok 3 sahne, toplam kod ≤ 36 KB. */
  function sahnelerTemizle(liste) {
    const tamam = [], red = [], gor = new Set();
    let toplam = 0;
    for (const s of Array.isArray(liste) ? liste.slice(0, SAHNE_MAX) : []) {
      if (!duzNesne(s) || typeof s.id !== 'string' || !ID_RE.test(s.id) || gor.has(s.id)) continue;
      gor.add(s.id);
      const n = typeof s.kod === 'string' && s.kod.length ? utf8(s.kod) : -1;
      if (n < 0 || n > KOD_MAX || toplam + n > TOPLAM_MAX) { red.push({ id: s.id, hata: 'boyut' }); continue; }
      toplam += n;
      tamam.push({ id: s.id, sure: sayi(s.sure) && s.sure > 0 && s.sure <= 120 ? s.sure : 4, veri: veriTemizle(s.veri), kod: s.kod });
    }
    return { tamam, red };
  }

  /* ---------- film → proje / sahneler (istemci yardımcıları) ---------- */
  /* projeYap(film, {w, h, fps}) → kabuğun proje nesnesi (palet motorla aynı çözülür; güvenli alan motorun). */
  function projeYap(film, o) {
    o = o || {};
    const w = o.w || 1080, h = o.h || 1920, fps = o.fps || 30;
    const P = Palet(), M = Motor();
    let pal = {};
    try { pal = P && film ? P.paletCoz(film) : {}; } catch (e) { pal = {}; }
    const palet = { bg: pal.zemin, fg: pal.metin, vurgu: pal.vurgu, ikincil: pal.ikincil, vurguMetin: pal.vurguMetin, vurguUstu: pal.vurguUstu, soluk: pal.soluk };
    let guvenli = null;
    try { guvenli = M && typeof M.guvenliAlan === 'function' ? M.guvenliAlan(w, h) : null; } catch (e) { guvenli = null; }
    const t = film && Number.isInteger(film.tohum) && film.tohum >= 0 && film.tohum <= 0xffffffff ? film.tohum >>> 0 : ozet(film && film.baslik || 'smc');
    return projeTemizle({ w, h, fps, tohum: t, palet, font: FONT, guvenli: guvenli && { x: guvenli.x, y: guvenli.y, w: guvenli.w, h: guvenli.h }, dil: film && film.dil });
  }
  /* sahneVeri(s) → kabuğun y.veri'si: başlık + metinler + sayılar + etiketler (sahnenin yedek şablon içeriğinden). */
  function sahneVeri(s, film) {
    const metinler = [], sayilar = [], etiketler = [];
    for (const x of Array.isArray(s.satirlar) ? s.satirlar : []) if (typeof x === 'string' && x) metinler.push(x);
    for (const k of Array.isArray(s.kartlar) ? s.kartlar : []) { if (k && k.b) etiketler.push(k.b); if (k && k.a) metinler.push(k.a); }
    for (const d of Array.isArray(s.dugumler) ? s.dugumler : []) if (d && d.e) etiketler.push(d.e);
    const g = s.grafik;
    for (const p of g && Array.isArray(g.noktalar) ? g.noktalar : []) { if (p && sayi(p.d)) sayilar.push(p.d); if (p && p.e) etiketler.push(p.e); }
    return { baslik: (film && typeof film.baslik === 'string' ? film.baslik : '') || metinler[0] || '', metinler: metinler.slice(0, 6), sayilar: sayilar.slice(0, 8), etiketler: etiketler.slice(0, 8) };
  }
  /* sahnelerYap(film, {fps}) → [{id, sure, veri, kod, i}] — kodu olan tur:"ozel" sahneler (id = Sema.ozelId). */
  function sahnelerYap(film, o) {
    const S = Sema(), fps = o && o.fps || 30;
    if (!film || !Array.isArray(film.sahneler) || !S) return [];
    const K = S.sahneKareleri(film, fps), out = [];
    film.sahneler.forEach((s, i) => {
      if (!s || s.tur !== 'ozel' || !s.ozel || typeof s.ozel.kod !== 'string' || !s.ozel.kod) return;
      out.push({ id: S.ozelId(s, i), sure: K[i].kare / fps, veri: sahneVeri(s, film), kod: s.ozel.kod, i });
    });
    return out.slice(0, SAHNE_MAX);
  }

  /* ---------- örnek ---------- */
  /* olustur(ortam) → bağımsız host. ortam: { pencere, belge, zaman:{kur,sil}, ImageBitmap, kaynak, motor:() => SmcAvMotor }. */
  function olustur(ortam) {
    ortam = ortam || {};
    const W = ortam.pencere || kok, D = ortam.belge || (W && W.document);
    const zKur = ortam.zaman && ortam.zaman.kur || ((f, ms) => W.setTimeout(f, ms));
    const zSil = ortam.zaman && ortam.zaman.sil || (id => W.clearTimeout(id));
    const IB = () => ortam.ImageBitmap || (W && W.ImageBitmap) || null;
    const motorAl = ortam.motor || Motor;
    const kaynak = ortam.kaynak || KAYNAK;

    let proje = null, projeAnahtar = '';
    let ifr = null, cw = null, canli = false, yuklendi = false, dinliyor = false;
    let acSoz = null, acCoz = null, yukCoz = null;
    const Z = { ac: null, hazir: null, nabiz: null };
    let sahneler = new Map();               // id → { tanim, durum, neden, calisma }
    const bekleyen = new Map(), bekAnahtar = new Map();
    let sayac = 0, yeniden = 0, yenileniyor = false, arka = 0;
    const onbellek = new Map(), sonlar = new Map();
    let piksel = 0;
    const olaylar = { yedek: [], hazir: [], kare: [] };

    const zSifirla = k => { if (Z[k] !== null) { zSil(Z[k]); Z[k] = null; } };
    const yay = (olay, x) => { for (const f of olaylar[olay].slice()) { try { f(x); } catch (e) { /* dinleyici hatası */ } } };
    const IBmi = b => { const C = IB(); return !!C && b instanceof C; };
    const kapatBmp = b => { if (b && typeof b.close === 'function') { try { b.close(); } catch (e) { /* zaten kapalı */ } } };
    const sonMu = b => { for (const v of sonlar.values()) if (v === b) return true; return false; };
    const anahtar = (id, t, w, h) => id + '|' + t + '|' + w + '|' + h;

    function gonder(m) { if (cw) { try { cw.postMessage(m, '*'); } catch (e) { /* kabuk gitti */ } } }

    /* önbellek (LRU + piksel bütçesi) */
    function onbellekKoy(k, b) {
      if (onbellek.has(k)) { const e = onbellek.get(k); onbellek.delete(k); piksel -= e.width * e.height; if (e !== b && !sonMu(e)) kapatBmp(e); }
      onbellek.set(k, b); piksel += b.width * b.height;
      while (onbellek.size > LRU_MAX || (piksel > PIKSEL_MAX && onbellek.size > 1)) {
        const [k0, b0] = onbellek.entries().next().value;
        onbellek.delete(k0); piksel -= b0.width * b0.height;
        if (!sonMu(b0)) kapatBmp(b0);
      }
    }
    function onbellekAl(k) { const b = onbellek.get(k); if (b) { onbellek.delete(k); onbellek.set(k, b); } return b || null; }
    function onbellekIcinde(b) { for (const v of onbellek.values()) if (v === b) return true; return false; }
    function onbellekBosalt() {
      for (const b of onbellek.values()) if (!sonMu(b)) kapatBmp(b);
      onbellek.clear(); piksel = 0;
    }
    function sonKoy(id, b) {
      const e = sonlar.get(id);
      sonlar.set(id, b);
      if (e && e !== b && !onbellekIcinde(e)) kapatBmp(e);
    }
    function sonlarBosalt() { for (const b of sonlar.values()) if (!onbellekIcinde(b)) kapatBmp(b); sonlar.clear(); }

    /* sahne durumu */
    function sonuc() {
      const o = {};
      for (const [id, s] of sahneler) o[id] = s.durum === 'hazir' ? { ok: true } : { ok: false, hata: s.neden || 'kabuk' };
      return o;
    }
    function yedekYap(id, neden) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek') return;
      s.durum = 'yedek'; s.neden = neden;
      yay('yedek', { id, neden });
    }
    function tumYedek(neden) { for (const id of sahneler.keys()) yedekYap(id, neden); }

    /* bekleyen kare istekleri */
    function bitir(b, deger) {
      if (b.zm !== null) { zSil(b.zm); b.zm = null; }
      bekleyen.delete(b.n); bekAnahtar.delete(b.k);
      b.coz(deger);
    }
    function bekleyenBitir() { for (const b of [...bekleyen.values()]) bitir(b, null); }
    function kareGonder(b) {
      gonder({ v: 1, tur: 'kare', n: b.n, id: b.id, t: b.t, w: b.w, h: b.h });
      b.zm = zKur(() => { b.zm = null; kareZaman(b); }, SURE.kare);
    }

    /* kabuk yaşam döngüsü */
    function dinle() {
      if (dinliyor || !W || typeof W.addEventListener !== 'function') return;
      W.addEventListener('message', mesaj); dinliyor = true;
    }
    function kabukKaldir() {
      zSifirla('ac'); zSifirla('hazir'); zSifirla('nabiz');
      for (const b of bekleyen.values()) if (b.zm !== null) { zSil(b.zm); b.zm = null; }
      if (ifr) {
        gonder({ v: 1, tur: 'kapat' });
        try { if (ifr.parentNode) ifr.parentNode.removeChild(ifr); } catch (e) { /* yok */ }
      }
      ifr = null; cw = null; canli = false; yuklendi = false;
      if (acCoz) { const f = acCoz; acCoz = null; f(); }
      if (yukCoz) { const f = yukCoz; yukCoz = null; f(sonuc()); }
    }
    function kabukKur() {
      kabukKaldir();
      dinle();
      const el = D.createElement('iframe');
      el.setAttribute('sandbox', 'allow-scripts');
      el.setAttribute('allow', '');
      el.setAttribute('referrerpolicy', 'no-referrer');
      el.setAttribute('loading', 'eager');
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('tabindex', '-1');
      el.setAttribute('width', '1');
      el.setAttribute('height', '1');
      el.setAttribute('title', '');
      el.className = 'av-sahne-kabuk';
      el.setAttribute('src', kaynak);
      // kabuk belgesi bir kez yüklenir; ikinci "load" = çerçeve kendi kendine gezindi (location=, meta refresh). Sandbox bunu
      // engellemez; gezinilen belge de köken "null" ve aynı contentWindow ile konuşabilir → çerçeveyi kaldır, yeniden kurma.
      let yuklemeSay = 0;
      if (typeof el.addEventListener === 'function') {
        el.addEventListener('load', () => { if (ifr === el && ++yuklemeSay > 1) gezinme(); });
      }
      (D.body || D.documentElement).appendChild(el);
      ifr = el; cw = el.contentWindow || null;
      acSoz = new Promise(r => { acCoz = r; });
      Z.ac = zKur(() => { Z.ac = null; if (!canli) { kabukKaldir(); } }, SURE.ac);
      return acSoz;
    }
    function gezinme() { tumYedek('gezinme'); kabukKaldir(); bekleyenBitir(); }
    function nabizKur() {
      zSifirla('nabiz');
      Z.nabiz = zKur(() => { Z.nabiz = null; nabizZaman(); }, SURE.nabiz);
    }
    function nabizZaman() {
      if (!ifr) return;
      if (D && D.hidden) { nabizKur(); return; }            // gizli sekmede zamanlayıcılar kısılır; yanlış alarm verme
      const ucan = [...bekleyen.values()].find(b => b.zm !== null);
      if (ucan) { zSil(ucan.zm); ucan.zm = null; kareZaman(ucan); return; }
      tumYedek('nabiz'); kabukKaldir(); bekleyenBitir();
    }
    function kareZaman(b) {
      yedekYap(b.id, 'zaman');
      bitir(b, null);
      for (const x of [...bekleyen.values()]) { if (x.zm !== null) { zSil(x.zm); x.zm = null; } if (x.id === b.id) bitir(x, null); }
      yenidenKur();
    }
    function yenidenKur() {
      const kalan = [...sahneler.values()].filter(s => s.durum === 'hazir');
      if (yeniden >= YENIDEN_MAX) { if (kalan.length) tumYedek('sinir'); kabukKaldir(); bekleyenBitir(); return; }
      if (!kalan.length) { kabukKaldir(); bekleyenBitir(); return; }
      yeniden++;
      yenileniyor = true;
      for (const s of kalan) s.durum = 'bekliyor';
      kabukKur().then(() => yukleGonder(kalan.map(s => s.tanim))).then(() => {
        yenileniyor = false;
        for (const b of [...bekleyen.values()]) {
          const s = sahneler.get(b.id);
          if (s && s.durum === 'hazir' && cw) kareGonder(b); else bitir(b, null);
        }
      });
    }
    function yukleGonder(tanimlar) {
      if (!canli || !cw) { for (const t of tanimlar) yedekYap(t.id, 'kabuk'); return Promise.resolve(sonuc()); }
      if (!tanimlar.length) return Promise.resolve(sonuc());
      gonder({ v: 1, tur: 'yukle', proje, sahneler: tanimlar.map(t => ({ id: t.id, sure: t.sure, veri: t.veri, kod: t.kod })) });
      yuklendi = true;
      return new Promise(r => {
        yukCoz = r;
        Z.hazir = zKur(() => {
          Z.hazir = null;
          for (const t of tanimlar) { const s = sahneler.get(t.id); if (s && s.durum === 'bekliyor') yedekYap(t.id, 'hazir'); }
          kabukKaldir();
        }, SURE.hazir);
      });
    }
    function hazirAl(liste) {
      if (!yukCoz) return;
      zSifirla('hazir');
      for (const x of liste) {
        if (!duzNesne(x) || typeof x.id !== 'string') continue;
        const s = sahneler.get(x.id);
        if (!s || s.durum !== 'bekliyor') continue;
        if (x.ok === true) { s.durum = 'hazir'; s.neden = null; s.calisma = 0; yay('hazir', { id: x.id }); }
        else yedekYap(x.id, HATA.includes(x.hata) ? x.hata : 'derleme');
      }
      for (const [id, s] of sahneler) if (s.durum === 'bekliyor') yedekYap(id, 'kayit_yok');
      const f = yukCoz; yukCoz = null; f(sonuc());
    }
    function kareAl(b, d) {
      const s = sahneler.get(b.id);
      const bmp = d.bmp;
      if (bmp !== undefined) {
        if (IBmi(bmp) && bmp.width === b.w && bmp.height === b.h && s && s.durum === 'hazir') {
          s.calisma = 0;
          onbellekKoy(b.k, bmp); sonKoy(b.id, bmp);
          bitir(b, bmp);
          yay('kare', { id: b.id });
          return;
        }
        if (IBmi(bmp)) kapatBmp(bmp);
      }
      if (s && s.durum === 'hazir') {
        if (d.hata === 'kayit_yok') yedekYap(b.id, 'kayit_yok');
        else if (++s.calisma >= CALISMA_MAX) yedekYap(b.id, 'calisma');
      }
      const yedek = sonlar.get(b.id);
      bitir(b, s && s.durum === 'hazir' && yedek && yedek.width === b.w && yedek.height === b.h ? yedek : null);
    }
    function mesaj(e) {
      if (!ifr || !cw || !e || e.source !== cw || e.origin !== 'null') return;
      const d = e.data;
      if (!duzNesne(d) || d.v !== 1 || typeof d.tur !== 'string') { if (d && IBmi(d.bmp)) kapatBmp(d.bmp); return; }
      if (d.tur === 'nabiz') {
        if (!sayi(d.t)) return;
        nabizKur();
        if (!canli) { canli = true; zSifirla('ac'); if (acCoz) { const f = acCoz; acCoz = null; f(); } }
      } else if (d.tur === 'hazir') {
        if (Array.isArray(d.sahneler)) hazirAl(d.sahneler);
      } else if (d.tur === 'kare') {
        const b = Number.isInteger(d.n) ? bekleyen.get(d.n) : null;
        if (!b || b.zm === null || d.id !== b.id) { if (IBmi(d.bmp)) kapatBmp(d.bmp); return; }
        kareAl(b, d);
      } else if (IBmi(d.bmp)) kapatBmp(d.bmp);
    }

    /* ---------- genel API ---------- */
    function ac(opt) {
      const p = projeTemizle(opt && opt.proje);
      if (!p) return Promise.reject(new Error('proje'));
      const k = JSON.stringify(p);
      motoraBagla();
      if (ifr && k === projeAnahtar && acSoz) return acSoz;
      proje = p; projeAnahtar = k;
      return kabukKur();
    }
    async function yukle(liste) {
      if (!proje) throw new Error('ac');
      const { tamam, red } = sahnelerTemizle(liste);
      bekleyenBitir(); onbellekBosalt(); sonlarBosalt();
      sahneler = new Map(); yeniden = 0; yenileniyor = false;
      for (const t of tamam) sahneler.set(t.id, { tanim: t, durum: 'bekliyor', neden: null, calisma: 0 });
      for (const r of red) sahneler.set(r.id, { tanim: null, durum: 'yedek', neden: r.hata, calisma: 0 });
      const bu = sahneler;
      if (yuklendi || !ifr) await kabukKur(); else await acSoz;
      if (bu !== sahneler) return sonuc();               // bu sırada yeni yukle geldi
      return yukleGonder(tamam);
    }
    function kare(id, t, w, h) {
      const s = sahneler.get(id);
      if (!s || !(s.durum === 'hazir' || (yenileniyor && s.durum === 'bekliyor'))) return Promise.resolve(null);
      if (!sayi(t) || t < 0 || !Number.isInteger(w) || !Number.isInteger(h) || w < 16 || h < 16 || w > 4096 || h > 4096) return Promise.resolve(null);
      const k = anahtar(id, t, w, h);
      const c = onbellekAl(k);
      if (c) return Promise.resolve(c);
      const var0 = bekAnahtar.get(k);
      if (var0) return var0.soz;
      if (bekleyen.size >= BEKLEYEN_MAX) return Promise.resolve(null);
      const b = { n: ++sayac, id, t, w, h, k, zm: null, coz: null, soz: null };
      b.soz = new Promise(r => { b.coz = r; });
      bekleyen.set(b.n, b); bekAnahtar.set(k, b);
      if (!yenileniyor) kareGonder(b);
      return b.soz;
    }
    const son = id => sonlar.get(id) || null;
    function durum(id) { const s = sahneler.get(id); return s ? s.durum : 'yedek'; }
    function kapat() {
      kabukKaldir(); bekleyenBitir(); onbellekBosalt(); sonlarBosalt();
      for (const id of sahneler.keys()) { const s = sahneler.get(id); if (s.durum !== 'yedek') { s.durum = 'yedek'; s.neden = 'kapali'; } }
      if (dinliyor) { try { W.removeEventListener('message', mesaj); } catch (e) { /* yok */ } dinliyor = false; }
      proje = null; projeAnahtar = ''; acSoz = null;
      const M = motorAl();
      if (M && M.ozelKaynak === ozelKaynak) M.ozelKaynak = null;
    }
    function on(olay, fn) {
      if (!olaylar[olay] || typeof fn !== 'function') return () => {};
      olaylar[olay].push(fn);
      return () => { const i = olaylar[olay].indexOf(fn); if (i >= 0) olaylar[olay].splice(i, 1); };
    }
    /* ozelKaynak(id, t, w, h) → ImageBitmap|null (senkron; motorun önizleme yolu). Önbellekte yoksa son kareyi verir ve
       arka planda en çok 1 istek açar; kare gelince "kare" olayı yayılır (önizleme yeniden çizer). */
    function ozelKaynak(id, t, w, h) {
      const s = sahneler.get(id);
      if (!s || s.durum === 'yedek' || !proje) return null;
      w = Math.round(w); h = Math.round(h);
      const tq = Math.round((sayi(t) ? Math.max(0, t) : 0) * proje.fps) / proje.fps;
      const c = onbellekAl(anahtar(id, tq, w, h));
      if (c) return c;
      if (s.durum === 'hazir' && arka < 1) {
        arka++;
        kare(id, tq, w, h).then(() => { arka--; }, () => { arka--; });
      }
      return son(id);
    }
    function motoraBagla() {
      const M = motorAl();
      if (M && typeof M === 'object' && 'ozelKaynak' in M && !Object.isFrozen(M)) M.ozelKaynak = ozelKaynak;
    }
    const ic = () => ({ canli, yeniden, bekleyen: bekleyen.size, onbellek: onbellek.size, piksel, iframe: ifr, yenileniyor });
    return { ac, yukle, kare, son, durum, kapat, on, ozelKaynak, motoraBagla, _ic: ic };
  }

  const ortak = { olustur, projeYap, sahnelerYap, sahneVeri, projeTemizle, sahnelerTemizle, veriTemizle, utf8,
    SURE, YENIDEN_MAX, CALISMA_MAX, LRU_MAX, PIKSEL_MAX, BEKLEYEN_MAX, KAYNAK, FONT };
  /* Tarayıcıda varsayılan örnek (window.SmcAvSahne.ac/yukle/...) + yardımcılar; Node'da yalnız yardımcılar ve olustur. */
  const tarayici = !gerek && kok && kok.document && typeof kok.document.createElement === 'function';
  if (!tarayici) return ortak;
  const v = olustur({ pencere: kok, belge: kok.document });
  return Object.assign(v, ortak);
});
