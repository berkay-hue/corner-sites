/* aivideo-kompozitor.js — SmcAvKompozitor (F10 U3): LLM'in yazdığı filme hareket dilini deterministik olarak giydirir.
   Girdi: temizlenmiş film + paketin yapi alanı (aivideo-paket/<tarz>.js) + kullanıcının yonetim alanları + 32 bit tohum.
   Çıktı: film.tohum, film.yonetim, film.imza ve sahne başına hareket {giris, cikis, egri, kamera_stil, ritim}; izinli olmayan
   geçiş paketin setinden yeniden seçilir, tempo (yonetim) paketin bpm aralığında eşlenir, doruk paketin aralığına taşınır.
   Saf: DOM yok, ağ yok; Math.random / Date.now yok (yalnız yeniTohum crypto kullanır). Aynı film + tohum + geçmiş = aynı sonuç.
   LLM'in yazdığı içerik (metin, rakam, tür, bölüm sırası) değişmez. Sonuç aivideoTemizle'den bir daha geçince aynı kalır.
   Benzerlik: imza = tür dizisi | geçiş dizisi | giriş ailesi dizisi | tempo kovası | açılış | kapanış. Son 5 imza (localStorage,
   Studyo.depo) ile örtüşme %80'i aşarsa tohum+1 denenir (en çok 5 deneme; hepsi aşarsa en az benzeyen).
   F11: tur 'ozel' (kabukta çizilen özel sahne) harfi 'o'; özel sahne varsa imzaya 7. alan eklenir: tekniklerin sahne
   sırasıyla tekilleşmiş listesi (en çok 3, virgülle; ör. "|pa,ty"). 6 alanlı eski imzalar aynen geçerli ve aynı benzerliği
   verir; 7 alanlıda 7. alan eşitlikle karşılaştırılır (yoksa '-'). Özel sahne doruk adayı olmaz ve hareket almaz (tohum
   akışı korunsun diye çekiliş yine yapılır).
   Yükleme: aivideo-sema.js, aivideo-paket/*, aivideo-motor.js'ten sonra (defer). Tek genel ad window.SmcAvKompozitor;
   Node'da module.exports (sema ve paket kaydı require ile). */
(function (kok, kur) {
  'use strict';
  const node = typeof module === 'object' && module && module.exports && typeof require === 'function';
  const api = kur(kok, node);
  if (node) module.exports = api;
  else if (kok && !kok.SmcAvKompozitor) kok.SmcAvKompozitor = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (kok, node) {
  'use strict';
  const semaAl = () => (kok && kok.SmcAvSema) || (node ? require('./aivideo-sema.js') : null);
  const kayitAl = () => (kok && kok.AVPaket) || (node ? require('./aivideo-paket/kayit.js') : null);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ESIK = 0.8, DENEME = 5, GECMIS = 5, ANAHTAR = 'smc-av-imza';
  const TUR_K = { kinetic: 'k', data: 'd', diagram: 'r', grid: 'g', kapanis: 'c', ozel: 'o' };
  const GECIS_K = { cut: 'c', flash: 'f', flip: 'p', flood: 'o', iris: 'i', whip: 'w', push: 'u' };
  const AILE = {
    yukselme: 'k', dusme: 'k', soldan: 'k', sagdan: 'k',
    buyume: 'o', kuculme: 'o', donme: 'o',
    maske_silme: 'm', harf_harf: 'm',
    solma: 's', bulanik_netles: 's',
  };
  /* açılış/kapanış arketipinin ilk/son sahnedeki hareketi (paket ağırlığının önüne geçer) */
  const ARKETIP = {
    sert: { giris: ['kuculme', 'maske_silme'], egri: ['basamak', 'expoOut'], kamera_stil: ['sars'] },
    soru: { giris: ['harf_harf'], egri: ['icDis'], kamera_stil: ['nefes'] },
    rakam: { giris: ['buyume', 'donme'], egri: ['geri', 'elastik'], kamera_stil: ['yaklas'] },
    cta: { giris: ['yukselme', 'buyume'], egri: ['geri'], kamera_stil: ['yaklas'] },
    hap: { giris: ['solma', 'maske_silme'], egri: ['icDis'], kamera_stil: ['nefes'] },
    sessiz: { giris: ['solma'], cikis: ['bulaniklas'], egri: ['dogrusal'], kamera_stil: ['uzaklas'] },
  };
  /* ton: paketin kendi setindeki uyumlu adların ağırlığı ×2 (set dışına çıkılmaz) */
  const TON = {
    ciddi: ['solma', 'maske_silme', 'maske_kapan', 'icDis', 'dogrusal', 'nefes', 'yatay_kay'],
    samimi: ['yukselme', 'yukari_cik', 'geri', 'sekme', 'nefes', 'dikey_kay'],
    enerjik: ['buyume', 'kuculme', 'soldan', 'sagdan', 'dagilma', 'expoOut', 'elastik', 'basamak', 'sars', 'yaklas'],
    ilham: ['bulanik_netles', 'yukselme', 'bulaniklas', 'icDis', 'uzaklas', 'yaklas'],
  };
  const GUCLU = ['sars', 'yaklas', 'egim'];

  /* yapiAl(paket) → doğrulanmış yapi kopyası | null (bilinmeyen adlar düşer; eksik alan = kompozitör o alanı atlar) */
  function yapiAl(p) {
    const Y = p && p.yapi, S = semaAl();
    if (!Y || typeof Y !== 'object' || !S) return null;
    const agirlik = (o, list) => {
      const r = [];
      if (o && typeof o === 'object') for (const k of Object.keys(o)) if (list.includes(k) && o[k] > 0) r.push([k, +o[k]]);
      return r;
    };
    const aralik = (a, lo, hi) => (Array.isArray(a) && a[0] >= lo && a[1] <= hi && a[0] <= a[1] ? [a[0], a[1]] : null);
    const bs = S.BPM_SINIR;
    return {
      acilis: (Array.isArray(Y.acilis) ? Y.acilis : []).filter(x => ['soru', 'rakam', 'sert'].includes(x)),
      kapanis: (Array.isArray(Y.kapanis) ? Y.kapanis : []).filter(x => ['cta', 'hap', 'sessiz'].includes(x)),
      doruk: aralik(Y.doruk, 0.3, 0.6),
      bpm: aralik(Y.bpm, bs[0], bs[1]),
      ritim: aralik(Y.ritim, 0.45, 0.85) || [0.6, 0.8],
      giris: agirlik(Y.giris, S.H_GIRIS),
      cikis: agirlik(Y.cikis, S.H_CIKIS),
      egri: agirlik(Y.egri, S.H_EGRI),
      kamera_stil: agirlik(Y.kamera, S.H_KAMERA),
    };
  }

  /* ağırlıklı seçim; once (önceki sahnedeki değer) mümkünse tekrar edilmez */
  function cek(r, list, once, ton) {
    let L = list.filter(([k]) => k !== once);
    if (!L.length) L = list;
    if (!L.length) return null;
    const w = L.map(([k, a]) => a * (ton && ton.includes(k) ? 2 : 1));
    let x = r() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < L.length; i++) { x -= w[i]; if (x < 0) return L[i][0]; }
    return L[L.length - 1][0];
  }
  const birini = (r, a) => (a && a.length ? a[Math.floor(r() * a.length) % a.length] : null);
  const metinler = s => (s.satirlar || []).join(' ') + ' ' + (s.kartlar || []).map(k => k.b + ' ' + (k.a || '')).join(' ');

  function kova(bpm, b) {
    if (!b || b[1] <= b[0]) return 'orta';
    const q = (bpm - b[0]) / (b[1] - b[0]);
    return q < 1 / 3 ? 'sakin' : q < 2 / 3 ? 'orta' : 'hizli';
  }

  function imzaYap(film, Y, acilis, kapanis) {
    const S = film.sahneler;
    return S.map(s => TUR_K[s.tur] || 'k').join('') + '|' + S.map(s => GECIS_K[s.gecis] || 'c').join('') + '|'
      + S.map(s => (s.hareket && AILE[s.hareket.giris]) || '-').join('') + '|' + kova(film.bpm, Y.bpm) + '|' + acilis + '|' + kapanis
      + teknikAlani(S);
  }

  /* teknikAlani(sahneler) → '' (özel sahne yok) | '|pa,ty' — sahne sırasıyla tekil teknikler, en çok 3 */
  function teknikAlani(S) {
    const t = [];
    for (const s of S) {
      const k = s && s.tur === 'ozel' && s.ozel && typeof s.ozel.teknik === 'string' ? s.ozel.teknik : '';
      if (/^[a-z]{2,3}$/.test(k) && !t.includes(k) && t.length < 3) t.push(k);
    }
    return t.length ? '|' + t.join(',') : '';
  }

  /* benzerlik(a, b) → 0..1: (aynı konumda aynı değer oranı, üç dizi ortalaması + küme Jaccard'ı ve kova/açılış/kapanış eşitliği) / 2.
     İki imza da 6 alanlıysa F10 formülü aynen; biri 7 alanlıysa 7. alan (teknikler; yoksa '-') da eşitlikle sayılır, kume/7. */
  function benzerlik(a, b) {
    const A = String(a || '').split('|'), B = String(b || '').split('|');
    const gec = x => x.length === 6 || x.length === 7;
    if (!gec(A) || !gec(B)) return 0;
    const yedi = A.length === 7 || B.length === 7;
    let dizi = 0, kume = 0;
    for (let k = 0; k < 3; k++) {
      const x = A[k], y = B[k], n = Math.max(x.length, y.length);
      let es = 0;
      for (let i = 0; i < n; i++) if (x[i] === y[i]) es++;
      dizi += n ? es / n : 1;
      const X = new Set(x), Yk = new Set(y), bir = new Set([...X, ...Yk]);
      kume += bir.size ? [...X].filter(c => Yk.has(c)).length / bir.size : 1;
    }
    for (let k = 3; k < 6; k++) kume += A[k] === B[k] ? 1 : 0;
    if (!yedi) return (dizi / 3 + kume / 6) / 2;
    kume += (A[6] || '-') === (B[6] || '-') ? 1 : 0;
    return (dizi / 3 + kume / 7) / 2;
  }

  function hedefAl(film) {
    const h = { dil: film.dil, palet: film.palet, tarz: film.tarz, kaynakli: true };
    if (Array.isArray(film.renkler)) h.renkler = film.renkler;
    return h;
  }

  /* sigdir(sahneler, bpm, sn) → vuruşlar: sn saniyeyi bpm'de tam vuruşla tutar. Oran korunur; yuvarlama ve 32 sınırından artan
     vuruş, ideal payına en uzak sahneye ±1 dağıtılır. Alt sınır okuma süresi (enAzVurus). */
  function sigdir(ss, bpm, sn) {
    const S = semaAl(), eski = ss.reduce((a, s) => a + s.vurus, 0), hedef = Math.round(sn * bpm / 60);
    const ideal = ss.map(s => s.vurus * hedef / eski), min = ss.map(s => S.enAzVurus(s, bpm));
    const v = ideal.map((x, i) => clamp(Math.round(x), min[i], 32));
    for (let fark = hedef - v.reduce((a, x) => a + x, 0); fark !== 0;) {
      const yon = fark > 0 ? 1 : -1;
      let en = -1;
      for (let i = 0; i < v.length; i++) {
        if (yon > 0 ? v[i] >= 32 : v[i] <= min[i]) continue;
        if (en < 0 || (ideal[i] - v[i]) * yon > (ideal[en] - v[en]) * yon + 1e-9) en = i;
      }
      if (en < 0) break;
      v[en] += yon; fark -= yon;
    }
    return v;
  }
  /* tempoYaz(film, bpm, [alt, üst], sure): süre korunur. Hedef süre (15/30/45/60) verilmişse ve seçilen bpm'de ±%10'a
     sığmıyorsa (okuma süresi, 32 vuruş sınırı) aynı tempo aralığındaki en yakın bpm denenir. */
  function tempoYaz(f, bpm, sinir, sure) {
    const T = semaAl().SURE.includes(sure) ? sure : null, ss = f.sahneler;
    const eski = ss.reduce((a, s) => a + s.vurus, 0) * 60 / f.bpm;
    const sn = T ? clamp(eski, 0.95 * T, 1.05 * T) : eski, pay = T ? 0.1 * T : 0.05 * eski;
    let en = null;
    for (let d = 0; d <= sinir[1] - sinir[0]; d++) {
      for (const b of d ? [bpm - d, bpm + d] : [bpm]) {
        if (d && (b < sinir[0] || b > sinir[1])) continue;
        const v = sigdir(ss, b, sn), sap = Math.abs(v.reduce((a, x) => a + x, 0) * 60 / b - (T || sn));
        if (!en || sap < en.sap - 1e-9) en = { b, v, sap };
        if (sap <= pay + 1e-9) { d = Infinity; en = { b, v, sap }; break; }
      }
    }
    f.bpm = en.b;
    ss.forEach((s, i) => { s.vurus = en.v[i]; });
  }

  /* kur1(film, paket, Y, tohum, yonetim, sure, iskelet, koru) → { film, imza } | null — tek deneme.
     koru: tempo/vuruş, bölüm (doruk yeri) ve geçiş filmdeki gibi kalır (tempo ve doruk çekimi yine yapılır); yalnız hareket + imza kurulur */
  function kur1(film0, pk, Y, tohum, yn, sure, isk, koru) {
    const S = semaAl(), r = mulberry32((tohum ^ 0x9e3779b9) >>> 0);
    const f0 = JSON.parse(JSON.stringify(film0));
    delete f0.imza; delete f0.yonetim;
    for (const s of f0.sahneler) delete s.hareket;
    /* 1) arketip: yonetim kesin kural; 'oto' ise içerik ipucu (soru işareti, rakam) paketin setindeyse ağırlıklı */
    const ilk = metinler(f0.sahneler[0] || {});
    const ipucu = /\?/.test(ilk) ? 'soru' : /\d/.test(ilk) ? 'rakam' : null;
    const acSet = Y.acilis.length ? Y.acilis : ['sert'];
    let acilis = yn && yn.acilis && yn.acilis !== 'oto' ? yn.acilis
      : cek(r, acSet.map(x => [x, x === ipucu ? 3 : 1]));
    let kapanis = yn && yn.kapanis && yn.kapanis !== 'oto' ? yn.kapanis : birini(r, Y.kapanis.length ? Y.kapanis : ['cta']);
    /* U7: sunucunun istemde kullandığı iskelet (yanıttaki yapi) seçimi bağlar; çekim yine yapılır, tohum akışı kaymaz */
    if (isk && !(yn && yn.acilis && yn.acilis !== 'oto') && ['soru', 'rakam', 'sert'].includes(isk.acilis)) acilis = isk.acilis;
    if (isk && !(yn && yn.kapanis && yn.kapanis !== 'oto') && ['cta', 'hap', 'sessiz'].includes(isk.kapanis)) kapanis = isk.kapanis;
    /* 2) tempo: yonetim varsa paket aralığının o üçte biri, yoksa modelin bpm'i aralığa kıstırılır (küçük tohumlu oynama) */
    const b = Y.bpm || S.bpmSinir(f0.tarz), eski = f0.bpm;
    let bpm, alan = [Math.round(b[0]), Math.round(b[1])];
    if (yn && yn.tempo) {
      const k = ['sakin', 'orta', 'hizli'].indexOf(yn.tempo), u = (b[1] - b[0]) / 3;
      const lo = Math.ceil(b[0] + k * u), hi = Math.floor(b[0] + (k + 1) * u - (k < 2 ? 1e-9 : 0));
      if (hi >= lo) alan = [lo, hi];
      bpm = hi >= lo ? lo + Math.floor(r() * (hi - lo + 1)) : Math.round(b[0] + (k + 0.5) * u);
    } else bpm = clamp(Math.round(eski + (r() - 0.5) * 8), b[0], b[1]);
    if (!koru && (bpm !== eski || sure)) tempoYaz(f0, bpm, alan, sure);
    f0.tohum = tohum;
    const r1 = S.aivideoTemizle(f0, hedefAl(f0));
    if (!r1.ok) return null;
    const f = r1.film, ss = f.sahneler, n = ss.length;
    /* 3) doruk: paket aralığındaki adaylardan tohumla (bugünkü doruk ağırlık 2); aday yoksa dokunulmaz */
    if (Y.doruk) {
      const T = ss.reduce((a, s) => a + s.vurus, 0);
      let bas = 0;
      const m = ss.map(s => { const c = (bas + s.vurus / 2) / T; bas += s.vurus; return c; });
      const p = ss.findIndex(s => s.bolum === 'peak');
      const aday = ss.map((s, i) => i).filter(i => i > 0 && ss[i].tur !== 'kapanis' && ss[i].tur !== 'ozel' && m[i] >= Y.doruk[0] - 1e-9 && m[i] <= Y.doruk[1] + 1e-9);
      if (aday.length) {
        const q = cek(r, aday.map(i => [String(i), i === p ? 2 : 1]));
        const yeni = +q;
        if (!koru && yeni !== p) {
          if (p >= 0) ss[p].bolum = p < yeni ? 'build' : 'resolve';
          ss[yeni].bolum = 'peak';
        }
      }
    }
    /* 4) geçiş: paketin izinli seti (cut + tercih.gecis); dışındaki yeniden seçilir (önceki tekrar edilmez, flash sınırı) */
    const izin = ['cut'].concat(pk && pk.tercih && Array.isArray(pk.tercih.gecis) ? pk.tercih.gecis : []);
    let flash = ss.filter((s, i) => i > 0 && s.gecis === 'flash' && izin.includes('flash')).length;
    for (let i = 1; i < n && !koru; i++) {
      const s = ss[i];
      if (izin.includes(s.gecis)) continue;
      const L = izin.filter(g => g !== ss[i - 1].gecis && (g !== 'flash' || flash < S.AV.FLASH)).map((g, k) => [g, izin.length - k]);
      s.gecis = cek(r, L.length ? L : [['cut', 1]]);
      if (s.gecis === 'flash') flash++;
    }
    /* 5) sahne başına hareket */
    const ton = yn && yn.ton ? TON[yn.ton] : null;
    const pi = ss.findIndex(s => s.bolum === 'peak');
    let once = {};
    for (let i = 0; i < n; i++) {
      const s = ss[i], h = {};
      for (const k of ['giris', 'cikis', 'egri', 'kamera_stil']) {
        const v = cek(r, Y[k], once[k], ton);
        if (v) h[k] = v;
      }
      const ar = i === 0 ? ARKETIP[acilis] : i === n - 1 ? ARKETIP[kapanis] : null;
      if (ar) for (const k of Object.keys(ar)) h[k] = birini(r, ar[k]);
      const rr = Y.ritim;
      h.ritim = Math.round((rr[0] + r() * (rr[1] - rr[0])) * 100) / 100;
      if (i === pi) {
        const g = Y.kamera_stil.filter(([k]) => GUCLU.includes(k));
        if (g.length) h.kamera_stil = cek(r, g);
        h.ritim = rr[0];
      }
      s.hareket = S.hareketTemizle(h);
      if (!s.hareket || s.tur === 'ozel') delete s.hareket;
      once = h;
    }
    if (yn) f.yonetim = yn;
    f.imza = imzaYap(f, Y, acilis, kapanis);
    /* sabit nokta: bir kez daha temizlenir (kayıttan açılışta aynı film) */
    const r2 = S.aivideoTemizle(f, hedefAl(f));
    return r2.ok ? { film: r2.film, imza: r2.film.imza || f.imza } : null;
  }

  /* uret(film, o) → { film, tohum, imza, benzerlik, deneme } — o: { tohum?, yonetim?, sure? (hedef sn), gecmis?: [imza], paket?,
     iskelet?: { acilis, kapanis } (plan yanıtının yapi'si: sunucunun istemde istediği açılış/kapanış; yoksa tohumdan),
     koru?: true (stil değişikliği: zamanlama, doruk yeri ve geçiş aynı kalır; yalnız hareket ve imza yeni paketten) }.
     Paketin yapi'si yoksa yalnız tohum/yonetim yazılır (hareket yok: bugünkü çizim). */
  function uret(film, o) {
    o = o || {};
    const S = semaAl();
    if (!S || !film || !Array.isArray(film.sahneler) || !film.sahneler.length) return { film, tohum: null, imza: null, benzerlik: 0, deneme: 0 };
    const t0 = Number.isInteger(o.tohum) && o.tohum >= 0 && o.tohum <= 0xffffffff ? o.tohum : yeniTohum();
    const yn = S.yonetimTemizle(has(o, 'yonetim') ? o.yonetim : film.yonetim);
    const K = kayitAl(), pk = o.paket || (K && K.al(film.tarz)), Y = yapiAl(pk);
    const gecmis = (Array.isArray(o.gecmis) ? o.gecmis : []).filter(x => typeof x === 'string' && S.IMZA_RE.test(x)).slice(0, GECMIS);
    if (!Y) {
      const f = JSON.parse(JSON.stringify(film));
      f.tohum = t0;
      if (yn) f.yonetim = yn; else delete f.yonetim;
      const r = S.aivideoTemizle(f, hedefAl(f));
      return { film: r.ok ? r.film : film, tohum: t0, imza: null, benzerlik: 0, deneme: 1 };
    }
    let en = null;
    for (let d = 0; d < DENEME; d++) {
      const t = (t0 + d) >>> 0, k = kur1(film, pk, Y, t, yn, o.sure, o.iskelet && typeof o.iskelet === 'object' ? o.iskelet : null, o.koru === true);
      if (!k) continue;
      const b = gecmis.reduce((a, g) => Math.max(a, benzerlik(k.imza, g)), 0);
      const sonuc = { film: k.film, tohum: t, imza: k.imza, benzerlik: b, deneme: d + 1 };
      if (!en || b < en.benzerlik) en = sonuc;
      if (b <= ESIK) return sonuc;
    }
    return en || { film, tohum: null, imza: null, benzerlik: 0, deneme: DENEME };
  }

  /* yeniTohum() → 32 bit; crypto yoksa (çok eski tarayıcı) sabit değil, performans sayacından türetilir */
  function yeniTohum() {
    const c = kok && kok.crypto;
    if (c && typeof c.getRandomValues === 'function') return c.getRandomValues(new Uint32Array(1))[0] >>> 0;
    const p = kok && kok.performance && typeof kok.performance.now === 'function' ? kok.performance.now() : 0;
    return (Math.imul(Math.floor(p * 1000) | 0, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  }

  /* geçmiş: Studyo.depo(anahtar, değer?) varsa o, yoksa localStorage; hata sessiz */
  function depo(w, v) {
    try {
      const St = w && w.Studyo;
      if (St && typeof St.depo === 'function') return St.depo(ANAHTAR, v);
      const L = w && w.localStorage;
      if (!L) return null;
      if (v === undefined) return L.getItem(ANAHTAR);
      L.setItem(ANAHTAR, v);
    } catch (e) { /* özel gezinme / kota */ }
    return null;
  }
  function gecmisOku(w) {
    const S = semaAl();
    let a;
    try { a = JSON.parse(depo(w) || '[]'); } catch (e) { a = []; }
    return Array.isArray(a) ? a.filter(x => typeof x === 'string' && S && S.IMZA_RE.test(x)).slice(0, GECMIS) : [];
  }
  function gecmisYaz(w, imza) {
    const S = semaAl();
    if (typeof imza !== 'string' || !S || !S.IMZA_RE.test(imza)) return;
    depo(w, JSON.stringify([imza].concat(gecmisOku(w).filter(x => x !== imza)).slice(0, GECMIS)));
  }

  /* yeniFilm(film, w, o?) → film: yeni tohum + son imzalar; imza geçmişe yazılır. Hata olursa film olduğu gibi döner. */
  function yeniFilm(film, w, o) {
    try {
      const s = uret(film, Object.assign({ gecmis: gecmisOku(w) }, o || {}));
      if (s.imza) gecmisYaz(w, s.imza);
      return s.film || film;
    } catch (e) { return film; }
  }

  return Object.freeze({ ESIK, DENEME, GECMIS, ANAHTAR, mulberry32, yapiAl, benzerlik, imzaYap, kova, uret, yeniTohum, gecmisOku, gecmisYaz, yeniFilm });
});
