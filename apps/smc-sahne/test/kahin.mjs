/* kahin.mjs — F12-8 T1 bağımsız piksel kahini (cakisma.mjs --kahin kullanır).
   k5'in olcum / kesisimPx sayaçlarına ve denetim kipine (denetimCiz) güvenmez. Yalnız testte servis edilen k5k.html / k3k.html
   çeşitlerine dize enjeksiyonuyla küçük bir çizici eklenir: aynı kayıt (islemler + metinler) aynı karede üç kez oynatılır:
   (a) normal son kare (ana tuval, bitmap'ten önce okunur), (b) şeffaf zeminde yalnız metin op'ları (blok başına), (c) metin hariç
   her şey (tümü + öğe kümesi başına). (b)/(c)'de maske (op.mk) ve kap/atla mantığı kapalıdır; k5'in yerleşimi (ofset oP, metin tx)
   kalır, çünkü taşıma meşrudur. Ölçütler (M1–M4) piksellerden hesaplanır; ayrıntı DURUM.md "T1 — bağımsız piksel kahini". */

/* ---------- kabuğa enjekte edilen yardımcılar (saf ES5; Node testleri de doğrudan çağırır, kahin.test.mjs) ---------- */
/* M4 daraltma (18.12, Berkay onayı yalnız "silik (α<%25) halka"): muafiyet adayı yalnız halka op'udur: kabuğun 'halka' grubundaki
   stroke ya da gruplanmamış, yolu yalnız arc/ellipse yaylarından oluşan stroke (her yay ya alt yolun ilk komutu ya da tam yay
   başlangıcına moveTo ile açılır; bağlantı çizgisi yok). Dolgu (fill/fillRect), panel/kutu (rect/roundRect/strokeRect), çizgi
   (lineTo/eğri/arcTo/closePath), Path2D ve başka gruptaki (ikon, daire …) yaylar halka değildir. gt: grup türü 'tur:ad' (GT). */
function kahinHalka(o, gt) {
  if (!o || o.ad !== 'stroke' || o.tam) return false;
  if (o.g) return typeof gt === 'string' && gt.slice(0, 6) === 'halka:';
  var y = o.yol, n = o.n | 0, i, k, yay = 0, mv = null, mvGecersiz = false;
  if (!y || n <= 0) return false;
  for (i = 0; i < n && i < y.length; i++) {
    k = y[i];
    if (!k) return false;
    if (k[0] === '=T' || k[0] === '=M') { if (mv) mvGecersiz = true; continue; }
    if (k[0] === 'moveTo') { mv = k; mvGecersiz = false; continue; }
    if (k[0] !== 'arc' && k[0] !== 'ellipse') return false;
    var a = k[1];
    if (!a) return false;
    if (mv) {
      /* moveTo yayın başlangıcında değilse (ya da araya dönüşüm girdiyse) moveTo→yay bağlantı çizgisi çizilir: halka değil */
      if (mvGecersiz || mv[2] !== k[2]) return false;
      var a0, x0, y0;
      if (k[0] === 'arc') { a0 = +a[3]; x0 = +a[0] + (+a[2]) * Math.cos(a0); y0 = +a[1] + (+a[2]) * Math.sin(a0); }
      else {
        a0 = +a[5]; var rx = +a[2], ry = +a[3], ro = +a[4] || 0;
        x0 = +a[0] + rx * Math.cos(a0) * Math.cos(ro) - ry * Math.sin(a0) * Math.sin(ro);
        y0 = +a[1] + rx * Math.cos(a0) * Math.sin(ro) + ry * Math.sin(a0) * Math.cos(ro);
      }
      var mx = +mv[1][0] - x0, my = +mv[1][1] - y0;
      if (!(mx * mx + my * my <= 0.25)) return false;
    } else if (yay) return false;   /* moveTo'suz ikinci yay: önceki yayın sonundan bağlantı çizgisi */
    yay++; mv = null; mvGecersiz = false;
  }
  return yay > 0;
}

/* silik op seçimi: etkin alfa (globalAlpha × boya rengi alfası) < 0,25 VE halka (kahinHalka). Boya dizgesi tuvalin normalleştirdiği
   biçimdedir (#rrggbb ya da rgba(…, a)); gradyan/desen alfa 1 sayılır. disi: silik olup halka olmayan (muaf tutulmayan) op sayısı. */
function kahinSilik(hepsi, GT, dvf) {
  var renkA = function (v) {
    if (typeof v !== 'string') return 1;
    var m = /^rgba?\(([^)]*)\)$/.exec(v);
    if (m) { var pr = m[1].split(/[\s,\/]+/).filter(Boolean); return pr.length >= 4 ? Math.max(0, Math.min(1, parseFloat(pr[3]))) : 1; }
    return 1;
  };
  var r = { op: new Uint8Array(hepsi.length), n: 0, disi: 0 }, i, op;
  for (i = 0; i < hepsi.length; i++) {
    op = hepsi[i];
    if (op.ad === 'fillText' || op.ad === 'strokeText' || op.ad === 'clearRect' || op.ad === 'drawImage') continue;
    var gA = dvf(op.d, 'globalAlpha'), st = op.ad === 'stroke' || op.ad === 'strokeRect' ? dvf(op.d, 'strokeStyle') : dvf(op.d, 'fillStyle');
    var eA = (typeof gA === 'number' ? gA : 1) * renkA(st);
    if (!(eA < 0.25)) continue;
    if (kahinHalka(op, op.g ? GT[op.g] : null)) { r.op[i] = 1; r.n++; } else r.disi++;
  }
  return r;
}

/* M4 piksel sayımı: [x0,x1)×[y0,y1) içinde metnin değmediği (TA alfa 0) pikseller dt; (a) A ile (c) C ayrışıyorsa (alfa farkı > 40 ya da
   ΔE > 15) fark silik halkalar çıkarılmış (c') C2'de kayboluyorsa ds (silik muaf), değilse dl (delik). dE(q3, r, g, b): A'nın q3/3.
   pikseli ile renk arası ΔE. C2 === C: silik halka yok, her fark dl. */
function kahinDelik(A, C, C2, TA, w, x0, y0, x1, y1, dE) {
  var dt = 0, dl = 0, ds = 0, xx, yy, p;
  for (yy = y0; yy < y1; yy++) for (xx = x0; xx < x1; xx++) {
    p = (yy * w + xx) * 4;
    if (TA[p + 3]) continue;
    dt++;
    if (A[p + 3] < 16 && C[p + 3] < 16) continue;
    if (Math.abs(A[p + 3] - C[p + 3]) > 40 || dE((yy * w + xx) * 3, C[p], C[p + 1], C[p + 2]) > 15) {
      if (C2 !== C && !(A[p + 3] < 16 && C2[p + 3] < 16) && Math.abs(A[p + 3] - C2[p + 3]) <= 40 && dE((yy * w + xx) * 3, C2[p], C2[p + 1], C2[p + 2]) <= 15) ds++;
      else if (C2 !== C && A[p + 3] < 16 && C2[p + 3] < 16) ds++;
      else dl++;
    }
  }
  return { dt: dt, dl: dl, ds: ds };
}

/* ---------- kabuğa enjekte edilen çizici (kabuk kapsamındaki adları kullanır; yalnız test çeşidinde var) ---------- */
function kahinCiz(w, h, ac) {
  if (!_OC || !_ocBag || !KO || !KO.n.getImageData) return { hata: 'oc' };
  var n = KO.n, i, j, z, p, q, op, xx, yy;
  if (!kahinT || kahinT.w !== w || kahinT.h !== h) {
    var el = new _OC(w, h);
    kahinT = { w: w, h: h, c: _uygula(_ocBag, el, ['2d', { willReadFrequently: true }]), lab: new Float32Array(w * h * 3), lin: new Float32Array(256) };
    for (i = 0; i < 256; i++) { var v = i / 255; kahinT.lin[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
  }
  var c = kahinT.c, LIN = kahinT.lin, LA = kahinT.lab;
  if (!c || _protoAl(c) !== _protoAl(KO.c)) return { hata: 'proto' };
  var A = _uygula(n.getImageData, ac, [0, 0, w, h]).data;
  var fl = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 0.1379310; };
  var labYaz = function (o, d, r, g, b) {
    r = LIN[r]; g = LIN[g]; b = LIN[b];
    var fx = fl((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), fy = fl(0.2126 * r + 0.7152 * g + 0.0722 * b), fz = fl((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
    o[d] = 116 * fy - 16; o[d + 1] = 500 * (fx - fy); o[d + 2] = 200 * (fy - fz);
  };
  for (p = 0, q = 0; p < A.length; p += 4, q += 3) labYaz(LA, q, A[p], A[p + 1], A[p + 2]);
  var T3 = new Float32Array(3), sonAn = -1;
  /* ΔE76: (a)'nın q. pikseli (Lab dizini) ile verilen renk */
  var dE = function (q3, r, g, b) {
    var an = (r << 16) | (g << 8) | b;
    if (an !== sonAn) { sonAn = an; labYaz(T3, 0, r, g, b); }
    var x = LA[q3] - T3[0], y = LA[q3 + 1] - T3[1], zz = LA[q3 + 2] - T3[2];
    return Math.sqrt(x * x + y * y + zz * zz);
  };
  var parlak = function (p4) { return 0.2126 * LIN[A[p4]] + 0.7152 * LIN[A[p4 + 1]] + 0.0722 * LIN[A[p4 + 2]]; };
  var hepsi = metinler.length ? ekleHepsi(ekleHepsi([], islemler), metinler) : islemler;
  var mt = function (o) { return o.ad === 'fillText' || o.ad === 'strokeText'; };
  var at0 = new Uint8Array(hepsi.length);
  for (i = 0; i < hepsi.length; i++) { op = hepsi[i]; op.mk = null; at0[i] = op.at ? 1 : 0; op.khI = i; }
  /* onay-t6 (Berkay 18.12) + M4 daraltma (18.12): silik muafiyet adayı yalnız silik (etkin α < 0,25) halka op'u (kahinSilik) */
  var GT = {};
  for (i = 0; i < cozGruplar.length; i++) GT[cozGruplar[i].id] = cozGruplar[i].tur + ':' + cozGruplar[i].ad;
  var SL = kahinSilik(hepsi, GT, dv), silikOp = SL.op, nSilik = SL.n;
  var atKur = function (kendi) { for (var a = 0; a < hepsi.length; a++) hepsi[a].at = kendi ? at0[a] : 0; };
  var ciz = function (f, x0, y0, gw, gh) { temizle(c, w, h); oynat(c, f); return _uygula(n.getImageData, c, [x0, y0, gw, gh]).data; };
  /* öğe kümeleri: grup (g>0, anahtar g+id: kayıt k3d ile k5'te aynı) ya da gruplar/metinler arasındaki ardışık ham op koşusu (h+sıra);
     zemin (zm) ve tam kare op'lar küme değildir. Metin blokları op.bl ile. */
  var sirali = hepsi.slice().sort(function (a, b) { return a.s - b.s; });
  var birim = [], BK = {}, bloklar = [], BL = {}, kosu = -1, hamda = false, uIdx = new Int32Array(hepsi.length);
  for (i = 0; i < uIdx.length; i++) uIdx[i] = -1;
  for (i = 0; i < sirali.length; i++) {
    op = sirali[i];
    if (mt(op)) {
      hamda = false;
      var bk = String(op.bl), bb = BL[bk];
      if (!bb) { bb = BL[bk] = { key: bk, s: op.s, piMax: op.khI, g: op.g || 0, yazi: String(op.a[0]).slice(0, 32), at: 1 }; bloklar.push(bb); }
      if (op.khI > bb.piMax) bb.piMax = op.khI;
      if (!at0[op.khI]) bb.at = 0;
      continue;
    }
    var an;
    if (op.g) { an = 'g' + op.g; hamda = false; } else { if (!hamda) { kosu++; hamda = true; } an = 'h' + kosu; }
    if (op.zm || op.tam) continue;
    var u = BK[an];
    if (!u) {
      if (birim.length >= 48) continue;
      u = BK[an] = { key: an, tur: op.g ? (GT[op.g] || 'grup') : 'ham', g: op.g || 0, s: op.s, b: null, tumu: 0, i: birim.length };
      birim.push(u);
    }
    uIdx[op.khI] = u.i; u.nop = (u.nop || 0) + 1; if (at0[op.khI]) u.nat = (u.nat || 0) + 1;
    if (op.b) u.b = u.b ? [Math.min(u.b[0], op.b[0]), Math.min(u.b[1], op.b[1]), Math.max(u.b[2], op.b[2]), Math.max(u.b[3], op.b[3])] : [op.b[0], op.b[1], op.b[2], op.b[3]];
    else u.tumu = 1;
  }
  var bSuz = function (ix) { return function (o) { return uIdx[o.khI] === ix; }; };
  var mSuz = function (k) { return function (o) { return mt(o) && String(o.bl) === k; }; };
  var medyan = function (a) { a.sort(function (x, y) { return x - y; }); return a[a.length >> 1]; };
  var sonuc = { bloklar: [], birimler: [], silikHalka: nSilik, silikDisi: SL.disi };
  oynatta = true;
  try {
    atKur(false);
    var TA = ciz(function (o) { return mt(o); }, 0, 0, w, h);
    atKur(true);
    var C = ciz(function (o) { return !mt(o); }, 0, 0, w, h);
    /* onay-t6: (c') metin ve silik op'lar hariç her şey; M4 silik muafiyeti için */
    var C2 = nSilik ? ciz(function (o) { return !mt(o) && !silikOp[o.khI]; }, 0, 0, w, h) : C;
    atKur(false);
    /* (c) öğe başına: kutu + 24 px pay; M2 görünürlük = (a)'da öğenin kendi rengini (ΔE ≤ 15) taşıyan opak pikseller / opak pikseller */
    for (i = 0; i < birim.length; i++) {
      u = birim[i];
      var X0 = 0, Y0 = 0, X1 = w, Y1 = h;
      if (!u.tumu && u.b) {
        X0 = Math.max(0, Math.floor(u.b[0]) - 24); Y0 = Math.max(0, Math.floor(u.b[1]) - 24);
        X1 = Math.min(w, Math.ceil(u.b[2]) + 24); Y1 = Math.min(h, Math.ceil(u.b[3]) + 24);
      }
      if (X1 <= X0 || Y1 <= Y0) { u.d = null; sonuc.birimler.push({ key: u.key, tur: u.tur, opak: 0, gor: 0 }); continue; }
      u.x = X0; u.y = Y0; u.w = X1 - X0; u.h = Y1 - Y0;
      u.d = ciz(bSuz(u.i), X0, Y0, u.w, u.h);
      var opak = 0, gor = 0, d = u.d, amax = 0;
      for (yy = 0; yy < u.h; yy++) for (xx = 0; xx < u.w; xx++) {
        p = (yy * u.w + xx) * 4;
        if (d[p + 3] > amax) amax = d[p + 3];
        if (d[p + 3] < 230) continue;
        opak++;
        if (dE(((yy + Y0) * w + xx + X0) * 3, d[p], d[p + 1], d[p + 2]) <= 15) gor++;
      }
      u.opak = opak;
      /* onay-t6: yalnız rapor — öğenin kendi çizimindeki en yüksek alfa (amax) ve içerdiği silik op sayısı; muafiyet op düzeyinde */
      u.silik = amax < 64 ? 1 : 0;
      u.nSilik = 0;
      for (z = 0; z < hepsi.length; z++) if (silikOp[z] && uIdx[z] === u.i) u.nSilik++;
      sonuc.birimler.push({ key: u.key, tur: u.tur, opak: opak, gor: gor, b: [X0, Y0, X1, Y1], at: (u.nat || 0) + '/' + (u.nop || 0), amax: amax, silik: u.silik, nSilik: u.nSilik });
    }
    /* (b) metin bloğu başına */
    for (j = 0; j < bloklar.length; j++) {
      var bl = bloklar[j];
      var B = ciz(mSuz(bl.key), 0, 0, w, h);
      var gx0 = w, gy0 = h, gx1 = -1, gy1 = -1, ng = 0;
      for (yy = 0; yy < h; yy++) for (xx = 0; xx < w; xx++) {
        if (B[(yy * w + xx) * 4 + 3] >= 230) { ng++; if (xx < gx0) gx0 = xx; if (xx > gx1) gx1 = xx; if (yy < gy0) gy0 = yy; if (yy > gy1) gy1 = yy; }
      }
      var R = { key: bl.key, yazi: bl.yazi, s: bl.s, ng: ng, atK5: bl.at };
      sonuc.bloklar.push(R);
      if (ng < 30) { R.atla = 'az'; continue; }
      R.kutu = [gx0, gy0, gx1 + 1, gy1 + 1];
      var galan = (gx1 - gx0 + 1) * (gy1 - gy0 + 1);
      /* metinden SONRA oynatılan ve kutunun ≥ %50'sini örten (çizilen) op → metin örtülü (geçiş/perde): ölçülmez */
      for (z = bl.piMax + 1; z < hepsi.length && !R.atla; z++) {
        op = hepsi[z];
        if (mt(op) || at0[z]) continue;
        if (op.tam) { R.atla = 'ortulu'; break; }
        if (op.b) {
          var ix = Math.max(0, Math.min(op.b[2], gx1 + 1) - Math.max(op.b[0], gx0)), iy = Math.max(0, Math.min(op.b[3], gy1 + 1) - Math.max(op.b[1], gy0));
          if (ix * iy >= 0.5 * galan) R.atla = 'ortulu';
        }
      }
      if (R.atla) continue;
      var bx0 = Math.max(0, gx0 - 3), by0 = Math.max(0, gy0 - 3), bx1 = Math.min(w, gx1 + 4), by1 = Math.min(h, gy1 + 4), bw = bx1 - bx0, bh = by1 - by0;
      var gm = new Uint8Array(bw * bh), tmp = new Uint8Array(bw * bh), dil = new Uint8Array(bw * bh);
      for (yy = 0; yy < bh; yy++) for (xx = 0; xx < bw; xx++) if (B[((yy + by0) * w + xx + bx0) * 4 + 3] >= 64) gm[yy * bw + xx] = 1;
      for (yy = 0; yy < bh; yy++) for (xx = 0; xx < bw; xx++) {
        if (!gm[yy * bw + xx]) continue;
        for (z = Math.max(0, xx - 3); z <= Math.min(bw - 1, xx + 3); z++) tmp[yy * bw + z] = 1;
      }
      for (yy = 0; yy < bh; yy++) for (xx = 0; xx < bw; xx++) {
        if (!tmp[yy * bw + xx]) continue;
        for (z = Math.max(0, yy - 3); z <= Math.min(bh - 1, yy + 3); z++) dil[z * bw + xx] = 1;
      }
      /* halka: glifin 3 px dışı, hiçbir metnin (gölge dahil) değmediği pikseller */
      var halka = new Uint8Array(bw * bh), hn = 0;
      for (z = 0; z < bw * bh; z++) {
        xx = z % bw; yy = (z / bw) | 0;
        if (dil[z] && !gm[z] && !TA[((yy + by0) * w + xx + bx0) * 4 + 3]) { halka[z] = 1; hn++; }
      }
      /* M1: 16 px karolarda glif medyan parlaklığı ↔ halka medyan parlaklığı (WCAG), glif sayısıyla ağırlıklı medyan; glif eşleşmesi ΔE ≤ 15 */
      var KR = 16, ktx = Math.ceil(bw / KR), kty = Math.ceil(bh / KR), kg = [], kh = [], es = 0, gsay = 0;
      for (z = 0; z < ktx * kty; z++) { kg.push([]); kh.push([]); }
      for (yy = 0; yy < bh; yy++) for (xx = 0; xx < bw; xx++) {
        var zi = yy * bw + xx, p4 = ((yy + by0) * w + xx + bx0) * 4, ti = ((yy / KR) | 0) * ktx + ((xx / KR) | 0);
        if (B[p4 + 3] >= 230) {
          gsay++;
          kg[ti].push(parlak(p4));
          if (dE(p4 / 4 * 3, B[p4], B[p4 + 1], B[p4 + 2]) <= 15) es++;
        } else if (halka[zi]) kh[ti].push(parlak(p4));
      }
      var kar = [];
      for (z = 0; z < kg.length; z++) {
        if (kg[z].length < 6 || kh[z].length < 6) continue;
        var lg = medyan(kg[z]), lr = medyan(kh[z]);
        kar.push([(Math.max(lg, lr) + 0.05) / (Math.min(lg, lr) + 0.05), kg[z].length]);
      }
      if (kar.length) {
        kar.sort(function (a, b) { return a[0] - b[0]; });
        var top = 0, yarim = 0;
        for (z = 0; z < kar.length; z++) top += kar[z][1];
        for (z = 0; z < kar.length; z++) { yarim += kar[z][1]; if (yarim * 2 >= top) { R.kontrast = +kar[z][0].toFixed(2); break; } }
      } else R.kontrast = null;
      R.eslesme = gsay ? +(es / gsay).toFixed(3) : null;
      /* M4: glif kutusu + 2 px içinde, hiçbir metnin değmediği ve (a)'nın (c)'den (ΔE > 15 / alfa farkı > 40) ayrıştığı pikseller.
         onay-t6 (Berkay 18.12, kosu-23 k23-s00): (a) silik halka op'ları (kahinSilik) hariç çizilen (c')'ye eşitse fark yalnız silik
         öğedeki deliktir: M4'e sayılmaz, ayrı sayılır (delikSilik, raporda "silik muaf"). Silik olmayan öğede eksik varsa sayılır. */
      var dx0 = Math.max(0, gx0 - 2), dy0 = Math.max(0, gy0 - 2), dx1 = Math.min(w, gx1 + 3), dy1 = Math.min(h, gy1 + 3);
      var siT = [], DK = kahinDelik(A, C, C2, TA, w, dx0, dy0, dx1, dy1, dE), dt = DK.dt, dl = DK.dl, ds = DK.ds;
      if (ds) for (i = 0; i < birim.length && siT.length < 4; i++) if (birim[i].nSilik) siT.push(birim[i].key + ' ' + birim[i].tur + ' ×' + birim[i].nSilik);
      R.delik = dt ? +(dl / dt).toFixed(4) : 0;
      R.delikSilik = dt ? +(ds / dt).toFixed(4) : 0;
      R.silikOge = siT;
      /* M3: altlık olmayan öğenin, halkada (a)'da kendi rengiyle göründüğü pikseller (glif dibine kadar giren öğe); altlık = metinden
         önce çağrılan ve glif kutusunun ≥ %90'ında opak olan öğe. Aynı gruptaki öğe (metnin kendi plakası) sayılmaz. geo = glif ∩ öğe opak. */
      var isaret = new Uint8Array(bw * bh), cak = 0, geo = 0;
      R.altlik = []; R.cakisan = [];
      for (i = 0; i < birim.length; i++) {
        u = birim[i];
        if (!u.d || (bl.g && u.g === bl.g)) continue;
        if (u.x >= bx1 || u.y >= by1 || u.x + u.w <= bx0 || u.y + u.h <= by0) continue;
        var ud = u.d, ka = 0;
        if (u.s < bl.s) {
          for (yy = gy0; yy <= gy1; yy++) for (xx = gx0; xx <= gx1; xx++) {
            if (xx < u.x || yy < u.y || xx >= u.x + u.w || yy >= u.y + u.h) continue;
            if (ud[((yy - u.y) * u.w + xx - u.x) * 4 + 3] >= 230) ka++;
          }
          if (ka >= 0.9 * galan) { R.altlik.push(u.key + ' ' + u.tur); continue; }
        }
        var bu = 0;
        for (yy = Math.max(by0, u.y); yy < Math.min(by1, u.y + u.h); yy++) for (xx = Math.max(bx0, u.x); xx < Math.min(bx1, u.x + u.w); xx++) {
          var up = ((yy - u.y) * u.w + xx - u.x) * 4;
          if (ud[up + 3] < 230) continue;
          zi = (yy - by0) * bw + xx - bx0;
          if (B[(yy * w + xx) * 4 + 3] >= 230) { geo++; continue; }
          if (!halka[zi]) continue;
          if (dE((yy * w + xx) * 3, ud[up], ud[up + 1], ud[up + 2]) <= 12) { bu++; if (!isaret[zi]) { isaret[zi] = 1; cak++; } }
        }
        if (bu) R.cakisan.push(u.key + ' ' + u.tur + '=' + bu);
      }
      R.cakis = cak; R.halka = hn; R.geo = geo;
    }
  } finally { oynatta = false; atKur(true); }
  sonuc.tavan8b = [];
  if (kahin8b) for (var t8 in kahin8b) sonuc.tavan8b.push('g' + t8);
  return sonuc;
}

export const KAHIN_KABUK = '  var kahinT = null, kahin8b = null;\n  ' + String(kahinHalka) + '\n  ' + String(kahinSilik) + '\n  ' +
  String(kahinDelik) + '\n  ' + String(kahinCiz) + '\n';
export { kahinHalka, kahinSilik, kahinDelik };

/* k5 (ya da k3d) metnine kahini enjekte eder; degis(K, a, b, ad) a'nın tam bir kez bulunmasını ister */
export function kahinCesit(K, degis, ad) {
  /* T4: kayıt düzeyinde bilerek çizilmeyen öğeler (8b tavanı: kare başına en çok 6 ikon) kare başına işaretlenir; M2 bunları ayrı
     sütunda (ikonSinir) gösterir, video silme bütçesine (M2_VIDEO) ve en büyük öğe sayacına SAYMAZ (18.12 madde 9; önce D1 sayıyordu;
     k3d'de tavan 1e9, işaret hiç düşmez). D1: yumuşak şekil tavanı
     kaldırıldı (metne değmeyen blob silinmez; değen çözücüye kalır). */
  for (const t of ['++kSay.ikon > 6)', '++kSay.ikon > 1e9)']) {
    const a = t + ' { olcum.atlanan++; olcum.kural++; return; }', b = t + ' { olcum.atlanan++; olcum.kural++; if (gAkt && kahin8b) kahin8b[gAkt.id] = 1; return; }';
    K = K.split(a).join(b);
  }
  /* F12-7f k6: tavan satırı atKaydet('tavan', …) da çağırır; işaret aynı yere, atKaydet'ten önce konur */
  K = K.replace(/(\+\+kSay\.ikon > (?:6|1e9)\) \{ olcum\.atlanan\+\+; olcum\.kural\+\+; )(atKaydet\('tavan')/g, '$1if (gAkt && kahin8b) kahin8b[gAkt.id] = 1; $2');
  if (K.split('kahin8b[gAkt.id]').length !== 2) throw new Error(ad + ': 8b tavan işareti 1 yerde beklenirdi');
  /* onay-t6 (İ1 KRİTİK kapanışı): kayıt düzeyinde yumuşak şekil tavanı geri gelirse kahin bunu işaretsiz bırakmasın: çeşit kurulmaz.
     (Yumuşak şekil silmeleri M2'de 8b muafiyeti almaz, x.sil'e düşer; T8 raporu bunları 'yum' sütununda kare kare sayar.) */
  if (/kSay\.yum\s*>/.test(K)) throw new Error(ad + ': yumuşak şekil tavanı (kSay.yum >) var; kahin T8 işareti eklenmeden ölçülmez');
  K = degis(K, 'kSay = _nullYap(); kSay.ikon = 0; kSay.yum = 0;', 'kSay = _nullYap(); kSay.ikon = 0; kSay.yum = 0; kahin8b = _nullYap();', ad);
  K = degis(K, '  function gecer(op, f) {\n', '  function gecer(op, f) {\n    if (typeof f === \'function\') return f(op);\n', ad);
  K = degis(K, '  function denetimCiz(w, h) {', KAHIN_KABUK + '  function denetimCiz(w, h) {', ad);
  K = degis(K, 'if (basarili && denetimMi) { try { den = denetimCiz(w, h); } catch (_) { den = null; } }',
    'if (basarili && denetimMi) { try { den = denetimCiz(w, h); } catch (_) { den = null; } }\n' +
    '      var kh = null; if (basarili && d.kahin === 1) { try { kh = kahinCiz(w, h, c); } catch (e) { kh = { hata: String(e && e.message || e).slice(0, 200) }; } }', ad);
  K = degis(K, 'if (den) m.denetim = den; return m;', 'if (den) m.denetim = den; if (kh) m.kahin = kh; return m;', ad);
  return K;
}

/* ---------- ebeveyn sayfasında koşan mini host (DEN gibi; sahne başına iframe, kare {kahin:1}) ---------- */
export const KAH = String(async function kah(o) {
  const sonuc = [];
  const png = [];
  for (const s of o.sahneler) {
    const el = document.createElement('iframe');
    el.setAttribute('sandbox', 'allow-scripts'); el.setAttribute('width', '1'); el.setAttribute('height', '1');
    let bekle = null, canli = false;
    const al = (ms) => new Promise((r) => { bekle = r; setTimeout(() => { if (bekle === r) { bekle = null; r({ zaman: 1 }); } }, ms); });
    const dinleyici = (e) => {
      if (e.source !== el.contentWindow || e.origin !== 'null') return;
      const d = e.data;
      if (!d || d.v !== 1) return;
      if (d.tur === 'nabiz' && !canli) {
        canli = true;
        el.contentWindow.postMessage({ v: 1, tur: 'yukle', proje: o.proje, sahneler: [{ id: s.id, sure: s.sure, veri: s.veri, kod: s.kod }] }, '*');
      } else if ((d.tur === 'hazir' || d.tur === 'kare') && bekle) { const b = bekle; bekle = null; b(d); }
      else if (d.bmp && d.bmp.close) d.bmp.close();
    };
    window.addEventListener('message', dinleyici);
    const hz = al(20000);
    el.setAttribute('src', o.kaynak);
    document.body.appendChild(el);
    const h = await hz;
    const ok = h.tur === 'hazir' && h.sahneler && h.sahneler[0] && h.sahneler[0].ok;
    const kayit = { id: s.id, hazir: ok ? 'ok' : JSON.stringify(h).slice(0, 200), kareler: [] };
    if (ok) {
      for (let j = 0; j < o.tSay; j++) {
        const t = +(s.sure * (j / (o.tSay - 1)) * 0.98).toFixed(4);
        const p = al(60000);
        el.contentWindow.postMessage({ v: 1, tur: 'kare', n: j + 1, id: s.id, t, w: o.W, h: o.H, kahin: 1 }, '*');
        const d = await p;
        const k = { t, j };
        if (d.zaman || d.hata || !d.bmp) { k.hata = d.zaman ? 'zaman' : (d.hata || 'bmp yok'); kayit.kareler.push(k); continue; }
        if (!d.kahin) k.hata = 'kahin yok';
        else if (d.kahin.hata) k.hata = 'kahin: ' + d.kahin.hata;
        else k.kahin = d.kahin;
        let isaret = null;
        if (o.png && png.length < 40 && k.kahin) {
          const E = o.esik;
          for (const b of k.kahin.bloklar) {
            if (b.atla) continue;
            const v = [];
            if ((b.kontrast != null && b.kontrast < E.M1_KONTRAST) || (b.eslesme != null && b.eslesme < E.M1_ESLESME)) v.push('M1');
            if (b.cakis > Math.max(E.M3_PX, E.M3_HALKA * (b.halka || 0))) v.push('M3');
            if (b.delik > E.M4_DELIK) v.push('M4');   /* b.delik silik muafiyeti düşülmüş değer (onay-t6) */
            if (v.length) (isaret ||= {})[b.key] = v.join('+');
          }
        }
        if (!isaret && o.hepsiPng && o.png && png.length < 40 && k.kahin) isaret = {};
        if (isaret) {
          const cv = document.createElement('canvas'); cv.width = o.W; cv.height = o.H;
          const c = cv.getContext('2d'); c.drawImage(d.bmp, 0, 0);
          c.lineWidth = 6;
          for (const b of (k.kahin && k.kahin.bloklar) || []) {
            if (!b.kutu || !isaret[b.key]) continue;
            c.strokeStyle = '#ff0033'; c.strokeRect(b.kutu[0] - 6, b.kutu[1] - 6, b.kutu[2] - b.kutu[0] + 12, b.kutu[3] - b.kutu[1] + 12);
            c.fillStyle = '#ff0033'; c.font = 'bold 28px sans-serif'; c.fillText(isaret[b.key], b.kutu[0], Math.max(30, b.kutu[1] - 12));
          }
          png.push({ ad: s.id + '-t' + t, url: cv.toDataURL('image/png') });
        }
        if (d.bmp.close) d.bmp.close();
        kayit.kareler.push(k);
      }
    }
    try { el.contentWindow.postMessage({ v: 1, tur: 'kapat' }, '*'); } catch (e) { /* yok */ }
    window.removeEventListener('message', dinleyici);
    el.remove();
    sonuc.push(kayit);
  }
  return { sonuc, png };
});

/* ---------- ölçütler ---------- */
export const ESIK = {
  M1_KONTRAST: 3, M1_ESLESME: 0.9,
  M2_ORAN: 0.5, M2_K3_OPAK: 300, M2_K3_GOR: 0.2, M2_VIDEO: 2,
  M3_PX: 40, M3_HALKA: 0.02,
  M4_DELIK: 0.05
};

/* blok ölçümü → ihlal listesi (M1/M3/M4) */
export function blokIhlal(b) {
  const v = [];
  if (b.atla) return v;
  if ((b.kontrast != null && b.kontrast < ESIK.M1_KONTRAST) || (b.eslesme != null && b.eslesme < ESIK.M1_ESLESME)) v.push('M1');
  if (b.cakis > Math.max(ESIK.M3_PX, ESIK.M3_HALKA * (b.halka || 0))) v.push('M3');
  if (b.delik > ESIK.M4_DELIK) v.push('M4');
  return v;
}

/* hedef (k5k ya da k3k) + referans (k3k) sahne sonuçları → video raporu */
export function videoDegerlendir(hedef, ref) {
  /* 18.12 madde 9 (Berkay): ikon>6 kuralıyla (8b tavanı) bilerek çizilmeyen ikonlar M2'ye sayılmaz; ikonSinir ayrı bilgi sayacıdır,
     hiçbir şeyi düşürmez. ikonSinirBuyuk: karenin en büyük öğesi 8b tavanıyla çizilmediyse m2Buyuk yerine burada sayılır. */
  const R = { sahne: [], m1: 0, m3: 0, m4: 0, m2: 0, silinen: [], tavan8b: [], ikonSinir: 0, ikonSinirBuyuk: 0, hata: 0, kaldi: false,
    m4Muaf: 0, m2Buyuk: 0, t8: { sil: 0, sert: 0, yum: 0, gecis: 0, tek: 0 } };
  const refS = new Map((ref || []).map((s) => [s.id, s]));
  for (const s of hedef) {
    const S = { id: s.id, hazir: s.hazir, n: s.kareler.length, m1: 0, m3: 0, m4: 0, hata: 0, olcBlok: 0, ornek: [], silinen: [], tavan8b: [],
      m4Muaf: 0, muafOrnek: [], m2Buyuk: 0, buyukOrnek: [], ikonSinirBuyuk: 0, t8: { sil: 0, sert: 0, yum: 0, gecis: 0, tek: 0 }, t8Ornek: [] };
    if (s.hazir !== 'ok') { S.hata++; R.hata++; }
    for (const k of s.kareler) {
      if (k.hata) { S.hata++; R.hata++; continue; }
      for (const b of k.kahin.bloklar) {
        if (b.atla) continue;
        S.olcBlok++;
        const v = blokIhlal(b);
        /* onay-t6: silik öğe muafiyeti ayrı sayılır (gizlenmez): muafiyet olmasa M4 olacak blok-kare */
        if (!v.includes('M4') && b.delikSilik && b.delik + b.delikSilik > ESIK.M4_DELIK) {
          S.m4Muaf++;
          if (S.muafOrnek.length < 4) S.muafOrnek.push('t=' + k.t + ' "' + b.yazi + '" delik=%' + (b.delik * 100).toFixed(1) + ' silik=%' + (b.delikSilik * 100).toFixed(1) +
            (b.silikOge && b.silikOge.length ? ' [' + b.silikOge.join(', ') + ']' : ''));
        }
        if (!v.length) continue;
        for (const m of v) S[m.toLowerCase()]++;
        if (S.ornek.length < 4) S.ornek.push('t=' + k.t + ' "' + b.yazi + '" ' + v.join('+') + ' kontrast=' + b.kontrast + ' eşleşme=' + b.eslesme +
          ' delik=%' + (b.delik * 100).toFixed(1) + ' çakış=' + b.cakis + '/' + b.halka + (b.cakisan.length ? ' [' + b.cakisan.slice(0, 3).join(', ') + ']' : '') +
          (b.altlik.length ? ' altlık[' + b.altlik.slice(0, 2).join(', ') + ']' : ''));
      }
    }
    /* M2: k3'te görünen öğe (opak ≥ 300 px, görünür oran ≥ 0,2) hedefte oranın yarısından azına düştüyse o karede silindi;
       öğe, k3'te göründüğü karelerin ≥ %25'inde (en az 2 kare) silindiyse video sayacına eklenir */
    const r = refS.get(s.id);
    if (r) {
      const sayac = new Map(), durum = new Map();   /* durum: anahtar → kare dizini → 1 silindi / 0 göründü (yalnız k3'te görünen karelerde) */
      for (let j = 0; j < s.kareler.length; j++) {
        const k5 = s.kareler[j], k3 = r.kareler[j];
        if (!k5 || !k3 || !k5.kahin || !k3.kahin) continue;
        const M5 = new Map(k5.kahin.birimler.map((u) => [u.key, u])), T8 = new Set(k5.kahin.tavan8b || []);
        let buyuk = null;
        for (const u3 of k3.kahin.birimler) {
          if (u3.opak < ESIK.M2_K3_OPAK || u3.gor / u3.opak < ESIK.M2_K3_GOR) continue;
          const u5 = M5.get(u3.key);
          const o3 = u3.gor / u3.opak, o5 = u5 && u5.opak ? u5.gor / u5.opak : 0;
          const x = sayac.get(u3.key) || { tur: u3.tur, gor: 0, sil: 0, en: 1, t8: 0 };
          x.gor++;
          const sil = o5 < ESIK.M2_ORAN * o3, t8 = sil && T8.has(u3.key) && !(u5 && u5.opak);
          if (sil) { if (t8) x.t8++; else { x.sil++; x.en = Math.min(x.en, o5 / o3); } }
          sayac.set(u3.key, x);
          /* onay-t6 T8: kare düzeyinde her silme sayılır (video eşiğinin altındakiler, 8b tavanı ve yumuşak şekiller dahil) */
          if (sil) {
            S.t8.sil++;
            if (/:(blob|damla|bulut)$/.test(u3.tur)) S.t8.yum++; else S.t8.sert++;
          }
          if (!durum.has(u3.key)) durum.set(u3.key, { tur: u3.tur, d: [] });
          durum.get(u3.key).d[j] = sil ? 1 : 0;
          /* onay-t6 M2: karenin en büyük alanlı öğesi (k3'te görünen, opak piksel en çok) silinemez */
          if (!buyuk || u3.opak > buyuk.u3.opak) buyuk = { u3, o3, o5, sil, t8 };
        }
        if (buyuk && buyuk.t8) S.ikonSinirBuyuk++;   /* 8b tavanı: kural gereği çizilmedi, m2Buyuk değil (madde 9) */
        else if (buyuk && buyuk.sil) {
          S.m2Buyuk++;
          if (S.buyukOrnek.length < 4) S.buyukOrnek.push('t=' + k5.t + ' ' + buyuk.u3.key + ' ' + buyuk.u3.tur + ' opak ' + buyuk.u3.opak + ' oran ×' + (buyuk.o5 / buyuk.o3).toFixed(2));
        }
      }
      /* onay-t6 T8: kareler arası görün/yok geçişi (öğe iki ardışık karede de k3'te görünür, k5'te durumu değişir) ve tek karelik
         titreşim (0→1→0 ya da 1→0→1) */
      for (const [key, x] of durum) {
        for (let j = 1; j < x.d.length; j++) {
          const a = x.d[j - 1], b = x.d[j];
          if (a === undefined || b === undefined || a === b) continue;
          S.t8.gecis++;
          const c = x.d[j + 1];
          if (c !== undefined && c === a) { S.t8.tek++; if (S.t8Ornek.length < 4) S.t8Ornek.push(key + ' ' + x.tur + ' tek kare ' + (b ? 'yok' : 'görün') + ' t=' + s.kareler[j].t); }
        }
      }
      for (const [key, x] of sayac) {
        if (x.t8 >= Math.max(2, Math.ceil(0.25 * x.gor))) { S.tavan8b.push(key + ' ' + x.tur + ' ' + x.t8 + '/' + x.gor + ' kare'); R.tavan8b.push(s.id + ':' + key); }
        if (x.sil >= Math.max(2, Math.ceil(0.25 * x.gor))) { S.silinen.push(key + ' ' + x.tur + ' ' + x.sil + '/' + x.gor + ' kare (en düşük oran ×' + x.en.toFixed(2) + ')'); R.silinen.push(s.id + ':' + key); }
      }
    }
    R.m1 += S.m1; R.m3 += S.m3; R.m4 += S.m4; R.m2 += S.silinen.length; R.ikonSinir += S.tavan8b.length;
    R.m4Muaf += S.m4Muaf; R.m2Buyuk += S.m2Buyuk; R.ikonSinirBuyuk += S.ikonSinirBuyuk;
    for (const k of ['sil', 'sert', 'yum', 'gecis', 'tek']) R.t8[k] += S.t8[k];
    S.kaldi = !!(S.hata || S.m1 || S.m3 || S.m4 || S.m2Buyuk || S.n < 11);
    R.sahne.push(S);
  }
  R.kaldi = R.sahne.some((S) => S.kaldi) || R.m2 > ESIK.M2_VIDEO;
  return R;
}
