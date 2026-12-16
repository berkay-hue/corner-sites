#!/usr/bin/env node
/* k3 ikon verisi üretici (F12-2).
   Kullanım: node apps/smc-sahne/araclar/ikon-uret.mjs <tabler-paket-klasoru> [--kontrol]
     <tabler-paket-klasoru>: @tabler/icons paketinin açıldığı klasör (içinde tabler-nodes-outline.json). Paket repoya
     kopyalanmaz; npm pack ile boş bir klasöre --ignore-scripts açılır, buradan yalnız veri olarak okunur.
     --kontrol: dosya yazmaz, çıktılar güncel değilse 1 ile çıkar.
   Tek kaynak: ikon-adlari.json (kanonik ad, tabler adı ya da yerel path listesi, eşanlamlar, kategori).
   İki deterministik çıktı:
     1) apps/smc-sahne/public/k3.html içinde /*IKON-VERI-BASLA*\/ … /*IKON-VERI-BIT*\/ bloğu
     2) form-worker/src/aivideo-ikon-adlari.js (yalnız ad + eşanlam + kategori; F12-3 sahne istemi ve nesne eşleme kullanır)
   Veri biçimi (ikon başına): 'maske|uzunluklar|altyol1|altyol2|…'
     maske alt yol başına bir harf: k kapalı, i dolu bölgenin içinde kalan açık yol, a dışarıdaki açık yol
     uzunluklar: alt yol başına yol uzunluğu (24'lük kutu birimi, 1 ondalık; ilerleme çizimi için)
     altyol: mutlak M ile başlar, sonrası 2 ondalık göreli komutlar (tamsayı yüzdelik ızgarada; sapma birikmez). */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const BURASI = dirname(fileURLToPath(import.meta.url));
const KOK = resolve(BURASI, '..', '..', '..');
const JSON_YOL = join(BURASI, 'ikon-adlari.json');
const K3_YOL = join(BURASI, '..', 'public', 'k3.html');
const WORKER_YOL = join(KOK, 'form-worker', 'src', 'aivideo-ikon-adlari.js');
const BAS = '/*IKON-VERI-BASLA*/', BIT = '/*IKON-VERI-BIT*/';

function dur(m) { console.error('ikon-uret: ' + m); process.exit(1); }

/* ---------- yol ayrıştırıcı ---------- */
function okuyucu(d) {
  let i = 0;
  const bos = () => { while (i < d.length && /[\s,]/.test(d[i])) i++; };
  return {
    komut() { bos(); if (i < d.length && /[A-Za-z]/.test(d[i])) return d[i++]; return null; },
    sayiVar() { bos(); return i < d.length && /[0-9.+-]/.test(d[i]); },
    sayi() {
      bos();
      const m = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(d.slice(i));
      if (!m) throw new Error('sayı bekleniyordu: ' + d.slice(i, i + 12));
      i += m[0].length; return +m[0];
    },
    bayrak() { bos(); const ch = d[i]; if (ch !== '0' && ch !== '1') throw new Error('yay bayrağı bekleniyordu'); i++; return ch === '1' ? 1 : 0; },
    bitti() { bos(); return i >= d.length; }
  };
}
/* d → alt yollar [{bas:[x,y], seg:[…mutlak…], kapali}] (H/V → L, S → C, T → Q; A korunur) */
function ayristir(d) {
  if (!/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s+eE-]*$/.test(d)) throw new Error('beklenmeyen karakter');
  const r = okuyucu(d), yollar = [];
  let cx = 0, cy = 0, sx = 0, sy = 0, yol = null, onceki = null, kk = null, kq = null;
  const yeni = (x, y) => { if (yol && !yol.seg.length) yollar.pop(); yol = { bas: [x, y], seg: [], kapali: false }; yollar.push(yol); sx = x; sy = y; };
  const cizimBasla = () => { if (!yol || yol.kapali) yeni(cx, cy); };
  while (!r.bitti()) {
    let k = r.komut();
    if (k === null) {
      if (!onceki) throw new Error('komutsuz sayı');
      k = onceki === 'M' ? 'L' : onceki === 'm' ? 'l' : onceki;
    }
    const goreli = k === k.toLowerCase(), K = k.toUpperCase(), ox = goreli ? cx : 0, oy = goreli ? cy : 0;
    let yk = null, yq = null;
    if (K === 'Z') { if (yol) { yol.kapali = true; } cx = sx; cy = sy; onceki = k; kk = kq = null; continue; }
    if (K === 'M') { cx = ox + r.sayi(); cy = oy + r.sayi(); yeni(cx, cy); }
    else {
      cizimBasla();
      if (K === 'L') { cx = ox + r.sayi(); cy = oy + r.sayi(); yol.seg.push({ t: 'L', x: cx, y: cy }); }
      else if (K === 'H') { cx = (goreli ? cx : 0) + r.sayi(); yol.seg.push({ t: 'L', x: cx, y: cy }); }
      else if (K === 'V') { cy = (goreli ? cy : 0) + r.sayi(); yol.seg.push({ t: 'L', x: cx, y: cy }); }
      else if (K === 'C' || K === 'S') {
        let x1, y1;
        if (K === 'C') { x1 = ox + r.sayi(); y1 = oy + r.sayi(); } else if (kk) { x1 = 2 * cx - kk[0]; y1 = 2 * cy - kk[1]; } else { x1 = cx; y1 = cy; }
        const x2 = ox + r.sayi(), y2 = oy + r.sayi(), x = ox + r.sayi(), y = oy + r.sayi();
        yol.seg.push({ t: 'C', x1, y1, x2, y2, x, y }); cx = x; cy = y; yk = [x2, y2];
      } else if (K === 'Q' || K === 'T') {
        let x1, y1;
        if (K === 'Q') { x1 = ox + r.sayi(); y1 = oy + r.sayi(); } else if (kq) { x1 = 2 * cx - kq[0]; y1 = 2 * cy - kq[1]; } else { x1 = cx; y1 = cy; }
        const x = ox + r.sayi(), y = oy + r.sayi();
        yol.seg.push({ t: 'Q', x1, y1, x, y }); cx = x; cy = y; yq = [x1, y1];
      } else if (K === 'A') {
        const rx = r.sayi(), ry = r.sayi(), aci = r.sayi(), buyuk = r.bayrak(), yon = r.bayrak(), x = ox + r.sayi(), y = oy + r.sayi();
        yol.seg.push({ t: 'A', rx, ry, aci, buyuk, yon, x, y }); cx = x; cy = y;
      } else throw new Error('bilinmeyen komut ' + k);
    }
    kk = yk; kq = yq; onceki = k;
  }
  if (yol && !yol.seg.length) yollar.pop();
  return yollar;
}

/* ---------- düzleştirme (uzunluk + içerde mi) ---------- */
function yayNoktalari(x1, y1, s, N) {
  let { rx, ry } = s; const x2 = s.x, y2 = s.y;
  if (x1 === x2 && y1 === y2) return [];
  rx = Math.abs(rx); ry = Math.abs(ry);
  if (!rx || !ry) return [[x2, y2]];
  const f = s.aci * Math.PI / 180, cs = Math.cos(f), sn = Math.sin(f);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2, xp = cs * dx + sn * dy, yp = -sn * dx + cs * dy;
  const lam = xp * xp / (rx * rx) + yp * yp / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const pay = rx * rx * ry * ry - rx * rx * yp * yp - ry * ry * xp * xp, payda = rx * rx * yp * yp + ry * ry * xp * xp;
  let co = Math.sqrt(Math.max(0, pay / payda)); if (s.buyuk === s.yon) co = -co;
  const cxp = co * rx * yp / ry, cyp = -co * ry * xp / rx;
  const mx = cs * cxp - sn * cyp + (x1 + x2) / 2, my = sn * cxp + cs * cyp + (y1 + y2) / 2;
  const aci = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
  const t1 = aci(1, 0, (xp - cxp) / rx, (yp - cyp) / ry);
  let dt = aci((xp - cxp) / rx, (yp - cyp) / ry, (-xp - cxp) / rx, (-yp - cyp) / ry);
  if (!s.yon && dt > 0) dt -= 2 * Math.PI; else if (s.yon && dt < 0) dt += 2 * Math.PI;
  const n = [];
  for (let k = 1; k <= N; k++) { const t = t1 + dt * k / N; n.push([cs * rx * Math.cos(t) - sn * ry * Math.sin(t) + mx, sn * rx * Math.cos(t) + cs * ry * Math.sin(t) + my]); }
  return n;
}
function duzlestir(yol, N = 32) {
  const n = [yol.bas.slice()];
  let [cx, cy] = yol.bas;
  for (const s of yol.seg) {
    if (s.t === 'L') n.push([s.x, s.y]);
    else if (s.t === 'C') for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t; n.push([u * u * u * cx + 3 * u * u * t * s.x1 + 3 * u * t * t * s.x2 + t * t * t * s.x, u * u * u * cy + 3 * u * u * t * s.y1 + 3 * u * t * t * s.y2 + t * t * t * s.y]); }
    else if (s.t === 'Q') for (let k = 1; k <= N; k++) { const t = k / N, u = 1 - t; n.push([u * u * cx + 2 * u * t * s.x1 + t * t * s.x, u * u * cy + 2 * u * t * s.y1 + t * t * s.y]); }
    else if (s.t === 'A') n.push(...yayNoktalari(cx, cy, s, N));
    cx = s.x; cy = s.y;
  }
  if (yol.kapali) n.push(yol.bas.slice());
  return n;
}
function uzunluk(n) { let u = 0; for (let i = 1; i < n.length; i++) u += Math.hypot(n[i][0] - n[i - 1][0], n[i][1] - n[i - 1][1]); return u; }
function icerde(x, y, cokgenler) {
  let ic = false;
  for (const p of cokgenler) for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [xi, yi] = p[i], [xj, yj] = p[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ic = !ic;
  }
  return ic;
}

/* ---------- yazım (2 ondalık, tamsayı yüzdelik) ---------- */
const Y100 = v => Math.round(v * 100);
function sayiYaz(n) {
  const e = n < 0 ? '-' : '', a = Math.abs(n), t = Math.floor(a / 100), k = a % 100;
  if (!k) return e + t;
  const ks = String(k).padStart(2, '0').replace(/0$/, '');
  return e + (t ? t + '.' + ks : '.' + ks);
}
function dizi(ns) { let s = ''; ns.forEach((n, i) => { const y = sayiYaz(n); s += i && y[0] !== '-' ? ' ' + y : y; }); return s; }
function yolYaz(yol) {
  let px = Y100(yol.bas[0]), py = Y100(yol.bas[1]);
  let s = 'M' + dizi([px, py]);
  for (const g of yol.seg) {
    const x = Y100(g.x) - px, y = Y100(g.y) - py;
    if (g.t === 'L') { s += !y ? 'h' + dizi([x]) : !x ? 'v' + dizi([y]) : 'l' + dizi([x, y]); }
    else if (g.t === 'C') s += 'c' + dizi([Y100(g.x1) - px, Y100(g.y1) - py, Y100(g.x2) - px, Y100(g.y2) - py, x, y]);
    else if (g.t === 'Q') s += 'q' + dizi([Y100(g.x1) - px, Y100(g.y1) - py, x, y]);
    else if (g.t === 'A') s += 'a' + dizi([Y100(Math.abs(g.rx)), Y100(Math.abs(g.ry)), Y100(g.aci)]) + ' ' + g.buyuk + ' ' + g.yon + (sayiYaz(x)[0] === '-' ? '' : ' ') + dizi([x, y]);
    px += x; py += y;
  }
  if (yol.kapali) s += 'z';
  return s;
}

/* ---------- ikon → veri dizgesi ---------- */
function ikonVeri(ad, dler, yerel) {
  let yollar = [];
  for (const d of dler) {
    let p;
    try { p = ayristir(d); } catch (e) { dur(ad + ': yol ayrıştırılamadı (' + e.message + ')'); }
    yollar.push(...p);
  }
  if (!yollar.length) dur(ad + ': boş ikon');
  for (const y of yollar) for (const g of y.seg) for (const v of Object.values(g)) if (typeof v === 'number' && !(Math.abs(v) < 100)) dur(ad + ': koordinat aralık dışı');
  for (const y of yollar) {
    const n = duzlestir(y), son = n[n.length - 1];
    if (y.kapali) {
      const sonSeg = n[n.length - 2], acik = Math.hypot(sonSeg[0] - y.bas[0], sonSeg[1] - y.bas[1]);
      /* yerel ikonda z öncesi uç başlangıca yakın olmalı (z görünür bir sıçrama çizmesin); kasıtlı düz kapanış dışında */
      if (yerel && acik > 0.3 && y.seg[y.seg.length - 1].t !== 'L') dur(ad + ': kapalı alt yolun sonu başlangıca uzak (' + acik.toFixed(2) + ')');
    } else if (Math.hypot(son[0] - y.bas[0], son[1] - y.bas[1]) < 0.05 && y.seg.length > 1) y.kapali = true;
  }
  const kapalilar = yollar.filter(y => y.kapali).map(y => duzlestir(y, 16));
  const maske = yollar.map(y => {
    if (y.kapali) return 'k';
    const n = duzlestir(y, 8);
    let ic = 0, top = 0;
    for (let i = 0; i < n.length; i++) {
      const a = n[i], b = n[i + 1] || n[i];
      for (const [x, yy] of [[a[0], a[1]], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]]) { top++; if (icerde(x, yy, kapalilar)) ic++; }
    }
    return ic * 2 > top ? 'i' : 'a';
  }).join('');
  const uz = yollar.map(y => sayiYaz(Math.max(1, Math.ceil(uzunluk(duzlestir(y, 48)) * 10)) * 10));
  return maske + '|' + uz.join(',') + '|' + yollar.map(yolYaz).join('|');
}

/* ---------- ad denetimi ---------- */
function yasakRe(k3) {
  const m = /var YASAK_SOZ = \[([\s\S]*?)\];/.exec(k3);
  if (!m) dur('k3.html içinde YASAK_SOZ bulunamadı');
  const sozler = [...m[1].replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/'([^']+)'/g)].map(x => x[1]);
  return new RegExp('\\b(' + sozler.join('|') + ')\\b');
}
function adlariDenetle(ikonlar, re) {
  const gorulen = new Map();
  const kontrol = (s, kim) => {
    if (typeof s !== 'string' || !/^[a-z][a-z0-9_]{0,39}$/.test(s)) dur(kim + ': ad biçimi [a-z][a-z0-9_]* değil: ' + s);
    if (re.test(s)) dur(kim + ': ad yasak sözcüğe takılıyor: ' + s);
    if (/\d{4}/.test(s)) dur(kim + ': adda 4 haneli rakam: ' + s);
    if (gorulen.has(s)) dur(kim + ': ad iki kez kullanılmış: ' + s + ' (' + gorulen.get(s) + ')');
    gorulen.set(s, kim);
  };
  for (const k of ikonlar) {
    kontrol(k.ad, k.ad);
    if (!/^[a-z]+$/.test(k.kategori || '')) dur(k.ad + ': kategori yok');
    if (!Array.isArray(k.esanlam) || k.esanlam.length < 1 || k.esanlam.length > 4) dur(k.ad + ': eşanlam sayısı 1-4 olmalı');
    if (!!k.tabler === !!k.yerel) dur(k.ad + ': tabler ya da yerel (yalnız biri)');
  }
  for (const k of ikonlar) for (const e of k.esanlam) kontrol(e, k.ad);
}

/* ---------- ana ---------- */
const arg = process.argv.slice(2), kontrolKipi = arg.includes('--kontrol'), paket = arg.find(a => !a.startsWith('--'));
if (!paket) dur('kullanım: node ikon-uret.mjs <tabler-paket-klasoru> [--kontrol]');
const kaynak = JSON.parse(readFileSync(JSON_YOL, 'utf8'));
let k3 = readFileSync(K3_YOL, 'utf8');
adlariDenetle(kaynak.ikonlar, yasakRe(k3));
let dugumler;
try { dugumler = JSON.parse(readFileSync(join(paket, 'tabler-nodes-outline.json'), 'utf8')); } catch (e) { dur('tabler-nodes-outline.json okunamadı: ' + e.message); }

const satirlar = [], esler = [];
let tablerSayi = 0, yerelSayi = 0, esSayi = 0;
for (const k of kaynak.ikonlar) {
  let dler;
  if (k.tabler) {
    const n = Object.prototype.hasOwnProperty.call(dugumler, k.tabler) ? dugumler[k.tabler] : null;
    if (!Array.isArray(n)) dur(k.ad + ': Tabler ikonu yok: ' + k.tabler);
    dler = n.map(x => {
      if (!Array.isArray(x) || x[0] !== 'path' || !x[1] || typeof x[1].d !== 'string' || x[1].d.length > 2000) dur(k.ad + ': beklenmeyen Tabler düğümü');
      return x[1].d;
    }).filter(d => d.replace(/\s/g, '') !== 'M00h24v24H0z');
    tablerSayi++;
  } else { dler = k.yerel; yerelSayi++; }
  satirlar.push('    ' + k.ad + ": '" + ikonVeri(k.ad, dler, !!k.yerel) + "'");
  for (const e of k.esanlam) { esler.push(e + ":'" + k.ad + "'"); esSayi++; }
}
const blok = BAS + '\n' +
  '  /* ÜRETİLDİ: apps/smc-sahne/araclar/ikon-uret.mjs (kaynak ikon-adlari.json); elle düzenleme. ' + tablerSayi + ' Tabler + ' + yerelSayi + ' yerel ikon, ' + esSayi + ' eşanlam.\n' +
  "     Biçim: 'maske|uzunluklar|altyol…' (maske k kapalı, i içteki açık, a dıştaki açık; 24'lük kutu). */\n" +
  '  var IKON_VERI = {\n' + satirlar.join(',\n') + '\n  };\n' +
  '  var IKON_ES = {\n' + esler.reduce((a, e) => { const s = a[a.length - 1]; if (s && s.length + e.length < 140) a[a.length - 1] = s + ', ' + e; else a.push(e); return a; }, []).map(s => '    ' + s).join(',\n') + '\n  };\n' +
  '  ' + BIT;
const bi = k3.indexOf(BAS), bt = k3.indexOf(BIT);
if (bi < 0 || bt < bi || k3.indexOf(BAS, bi + 1) >= 0) dur('k3.html içinde tek bir IKON-VERI bloğu bulunamadı');
const yeniK3 = k3.slice(0, bi) + blok + k3.slice(bt + BIT.length);

const kategoriler = [...new Set(kaynak.ikonlar.map(k => k.kategori))];
const tirnak = s => "'" + s + "'";
const worker = '/* ÜRETİLDİ: apps/smc-sahne/araclar/ikon-uret.mjs (kaynak apps/smc-sahne/araclar/ikon-adlari.json); elle düzenleme.\n' +
  '   smc-sahne k3 kabuğundaki y.ikon adları (F12-2): kanonik ad, eşanlamlar, kategori. Çizim verisi yalnız k3.html içindedir.\n' +
  '   F12-3: aivideo-ikon-esle.js (ad çözme + nesne eşleme) ve aivideo-sahne-istem.js (k3 istem ikon listesi) kullanır. */\n' +
  'export const IKON_KATEGORILER = Object.freeze([' + kategoriler.map(tirnak).join(', ') + ']);\n' +
  'export const IKON_ADLARI = Object.freeze([\n' +
  kaynak.ikonlar.map(k => '  { ad: ' + tirnak(k.ad) + ', kategori: ' + tirnak(k.kategori) + ', esanlam: [' + k.esanlam.map(tirnak).join(', ') + '] }').join(',\n') +
  '\n].map(function (k) { Object.freeze(k.esanlam); return Object.freeze(k); }));\n';

let eskiWorker = null;
try { eskiWorker = readFileSync(WORKER_YOL, 'utf8'); } catch (_) { /* yok */ }
if (kontrolKipi) {
  const fark = [yeniK3 !== k3 && 'k3.html', worker !== eskiWorker && 'aivideo-ikon-adlari.js'].filter(Boolean);
  if (fark.length) { console.error('ikon-uret: güncel değil: ' + fark.join(', ')); process.exit(1); }
  console.log('ikon-uret: güncel');
} else {
  if (yeniK3 !== k3) writeFileSync(K3_YOL, yeniK3);
  if (worker !== eskiWorker) writeFileSync(WORKER_YOL, worker);
  console.log('ikon-uret: ' + tablerSayi + ' Tabler + ' + yerelSayi + ' yerel ikon, ' + esSayi + ' eşanlam; blok ' + Buffer.byteLength(blok) + ' bayt');
}
