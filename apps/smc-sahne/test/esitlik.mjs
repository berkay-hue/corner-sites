#!/usr/bin/env node
/* esitlik.mjs — F12-8c-0: k5 (kayıt-oynat çekirdeği) ile k3'ün piksel eşitliği ve kare süresi, gerçek tarayıcıda (headless Chrome).
   guvenlik.mjs düzeni: ebeveyn http://localhost:P1 (aivideo-sahne-host.js), kabuk http://127.0.0.1:P2 (_headers başlıklarıyla, EBEVEYN
   ebeveyn kökenine çevrilmiş). Kalite koşularının (~/smc-ai-video/kalite/kosu-NN/kodlar/sahne-NN.js + plan-film.json) her sahnesi
   aynı (sahne, t, 1080, 1920) karelerinde k3 ve k5 ile çizilir; kanal başına ortalama ve en çok mutlak fark ölçülür.
   GEÇTİ: her kare, her kanal için ortalama ≤ 1/255 ve en çok ≤ 8/255.
   Ek çeşit k5s: k5 ile aynı, yalnız METIN_SON=false (metin sıralı çizilir) — farkın metin kuyruğundan gelip gelmediğini ayırmak için.
   Sağlama çeşidi k5b: oynatma çağrısı kapalı; hiçbir sahnede GEÇMEMELİ (geçerse kare k3 yedek yolundan çiziliyor demektir).
   F12-7f: --taban <ad> karşılaştırma tabanını değiştirir (varsayılan k3); --sifir her karede piksel farkı 0 ister (px1 = 0, kanal farkı 0).
   Ek çeşit <yeni>0: kabuktaki tüm K6_* bayrakları kapalı (2D-2 a/b/e + takma ad); kanıt: --taban k5 --kaynak k6 --yalniz k60,k6b --sifir.
   Kullanım: node apps/smc-sahne/test/esitlik.mjs [--kosu 24,21,23] [--t 8] [--yalniz k5|k5s|k5m|k5c|k5o|k3k] [--kaynak k4] [--taban k3] [--sifir] [--ayrinti]
   Tek Chrome, tek sekme; profil klasörü bitince trash ile Çöp'e taşınır. Çıkış kodu 0 = tüm kareler geçti. */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BURA = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.resolve(BURA, '..', '..', '..');
const PUBLIC = path.resolve(BURA, '..', 'public');
const VARLIK = path.join(KOK, 'sites', 'app.socialmediacorner.co', 'assets');
const KALITE = process.env.KALITE || path.join(os.homedir(), 'smc-ai-video', 'kalite');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (ad) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : null; };
const AYRINTI = process.argv.includes('--ayrinti');
const KOSULAR = (arg('--kosu') || '24,21,23').split(',').map((x) => x.trim()).filter(Boolean);
const T_SAY = Math.max(2, Number(arg('--t')) || 8);
const YENI = arg('--kaynak') || 'k5';                       // ölçülen yeni kabuk dosyası (public/<ad>.html)
const TABAN = arg('--taban') || 'k3';                     // karşılaştırma tabanı (F12-7f: k6 ↔ k5)
const SIFIR = process.argv.includes('--sifir');             // F12-7f: piksel farkı tam 0 olmalı
const CESITLER = arg('--yalniz') ? arg('--yalniz').split(',') : [YENI, YENI + 's', YENI + 'b'];
const ORT_MAX = 1, EN_MAX = 8;                              // 0–255 biriminde
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const require = createRequire(import.meta.url);
const HOST = require(path.join(VARLIK, 'aivideo-sahne-host.js'));

/* ---------- sahneler (Node'da: host.sahneVeri + projeYap; süre = vuruş·60/bpm) ---------- */
const isler = [];   // { kosu, proje, sahneler:[{id,sure,veri,kod}] }
for (const k of KOSULAR) {
  const d = path.join(KALITE, 'kosu-' + k);
  const film = JSON.parse(fs.readFileSync(path.join(d, 'plan-film.json'), 'utf8'));
  const proje = HOST.projeYap(film, { w: 1080, h: 1920, fps: 30 });
  const bpm = Number(film.bpm) || 120;
  const sahneler = [];
  for (const ad of fs.readdirSync(path.join(d, 'kodlar')).filter((x) => /^sahne-\d+\.js$/.test(x)).sort()) {
    const i = Number(ad.match(/\d+/)[0]);
    const s = film.sahneler[i];
    if (!s) continue;
    const vurus = Number(s.vurus) || 8;
    sahneler.push({ id: 'k' + k + '-s' + String(i).padStart(2, '0'), sure: Math.min(30, Math.max(1, vurus * 60 / bpm)),
      veri: HOST.sahneVeri(s, film, i), kod: fs.readFileSync(path.join(d, 'kodlar', ad), 'utf8') });
  }
  isler.push({ kosu: k, proje, sahneler });
}

/* ---------- sunucular ---------- */
function dinle(srv, host) { return new Promise((r) => srv.listen(0, host, () => r(srv.address().port))); }
const ustSrv = http.createServer();
const kabukSrv = http.createServer();
const P1 = await dinle(ustSrv, '127.0.0.1');
const P2 = await dinle(kabukSrv, '127.0.0.1');
const UST = 'http://localhost:' + P1;
const KABUK = 'http://127.0.0.1:' + P2;
const istekler = [];

function basliklarOku() {
  const satirlar = fs.readFileSync(path.join(PUBLIC, '_headers'), 'utf8').split('\n');
  const bloklar = {}; let yol = null;
  for (const s of satirlar) {
    if (!s.trim() || s.trim().startsWith('#')) continue;
    if (!/^\s/.test(s)) { yol = s.trim(); bloklar[yol] = {}; continue; }
    const i = s.indexOf(':');
    bloklar[yol][s.slice(0, i).trim()] = s.slice(i + 1).trim();
  }
  return bloklar;
}
const BASLIK = basliklarOku();
const genel = { ...BASLIK['/*'] };
genel['Content-Security-Policy'] = genel['Content-Security-Policy'].replace(/frame-ancestors [^;]+/, 'frame-ancestors ' + UST);
genel['Cache-Control'] = 'no-store';

const EBEVEYN_SATIR = /var EBEVEYN = "[^"]*"/;
const cesit = {};
for (const ad of [...new Set(['k3', TABAN, YENI])]) {
  const K = fs.readFileSync(path.join(PUBLIC, ad + '.html'), 'utf8');
  if (!EBEVEYN_SATIR.test(K)) throw new Error(ad + '.html: EBEVEYN satırı yok');
  cesit[ad + '.html'] = K.replace(EBEVEYN_SATIR, 'var EBEVEYN = "' + UST + '"');
}
{
  const K = cesit[YENI + '.html'];
  const S = K.replace('METIN_SON = true', 'METIN_SON = false');
  if (S === K) console.log('NOT: ' + YENI + '.html içinde "METIN_SON = true" yok; ' + YENI + 's çeşidi ' + YENI + ' ile aynı');
  cesit[YENI + 's.html'] = S;
  /* sağlama çeşidi <yeni>b: oynatma çağrısı kapalı → kayıt yolu gerçekten kullanılıyorsa kareler k3'ten FARKLI (boş) çıkmalı */
  const B = K.replace('try { oynat(c); }', 'try { /* oynatma kapalı */ }');
  if (B === K) throw new Error(YENI + '.html: "try { oynat(c); }" bulunamadı');
  cesit[YENI + 'b.html'] = B;
  /* U4 tanı çeşitleri: <yeni>m = metin maskesi kapalı (E9 kırpma/atlama, E12 yerleşim açık); <yeni>c = çözüm tümüyle kapalı
     (U3 davranışı: yalnız 8b kuralları). Fark kaynağı: k3↔c = 8b, c↔m = E9/E12, m↔yeni = metin maskesi. */
  const MK = K.replace('MASKE_AC = true', 'MASKE_AC = false'), CK = K.replace('COZ_AC = true', 'COZ_AC = false');
  if (MK !== K) cesit[YENI + 'm.html'] = MK;
  if (CK !== K) cesit[YENI + 'c.html'] = CK;
  /* U5 çeşidi <yeni>o: çözücü (12 örnekli ofset) kapalı; kare başı E9/E12/maske açık → çözücünün süre/piksel etkisi */
  const OK = K.replace('OFS_AC = true', 'OFS_AC = false');
  if (OK !== K) cesit[YENI + 'o.html'] = OK;
  /* F12-7f çeşidi <yeni>0: K6_* bayraklarının hepsi kapalı (k6 ↔ k5 davranış eşitliği kanıtı) */
  const SK = K.replace(/\b(K6_[A-Z_]+) = true\b/g, '$1 = false');
  if (SK !== K) cesit[YENI + '0.html'] = SK;
  /* F12-7f taban gürültüsü: tabanın ikinci kopyası <taban>x (kendi kendine belirlenimlilik; --sifir ile ölçülür) */
  cesit[TABAN + 'x.html'] = cesit[TABAN + '.html'];
  /* denetim çeşidi k3k: k3'ün ikinci kopyası → k3'ün kendi kendine belirlenimliliğini ölçer (taban gürültüsü) */
  cesit['k3k.html'] = cesit['k3.html'];
  /* tanı çeşidi k3m: k3, ama her dönüşüm çağrısından sonra setTransform(getTransform()) — dönüşümü çift duyarlıklı matristen
     yeniden kurmanın (k5 oynatmasının yaptığı) tek başına piksel farkı doğurup doğurmadığını ayırır */
  const M = cesit['k3.html'].replace('try { fn(c, t, y); }', 'try { if (!c.__m) { c.__m = 1; var __P = _protoAl(c); ' +
    '["translate","rotate","scale","transform"].forEach(function (ad) { var f = __P[ad]; c[ad] = function () { _uygula(f, c, arguments); ' +
    '_uygula(__P.setTransform, c, [_uygula(__P.getTransform, c, [])]); }; }); } fn(c, t, y); }');
  if (M === cesit['k3.html']) throw new Error('k3.html: fn çağrısı bulunamadı');
  cesit['k3m.html'] = M;
}
kabukSrv.on('request', (req, res) => {
  const u = new URL(req.url, KABUK);
  const ad = u.pathname.slice(1);
  if (cesit[ad]) { res.writeHead(200, { ...genel, 'Content-Type': 'text/html; charset=utf-8' }); res.end(cesit[ad]); return; }
  if (/^fonts\/[a-z0-9-]+\.woff2$/.test(ad) && fs.existsSync(path.join(PUBLIC, ad))) {
    res.writeHead(200, { ...genel, ...(BASLIK['/fonts/*'] || {}), 'Content-Type': 'font/woff2' });
    res.end(fs.readFileSync(path.join(PUBLIC, ad)));
    return;
  }
  istekler.push('kabuk ' + req.method + ' ' + req.url);
  res.writeHead(404); res.end();
});
const UST_SAYFA = '<!doctype html><meta charset="utf-8"><title>ebeveyn</title><body><script src="/assets/aivideo-sahne-host.js"></script></body>';
ustSrv.on('request', (req, res) => {
  const u = new URL(req.url, UST);
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(UST_SAYFA); return; }
  if (u.pathname === '/assets/aivideo-sahne-host.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(path.join(VARLIK, 'aivideo-sahne-host.js')));
    return;
  }
  if (u.pathname !== '/favicon.ico') istekler.push('ust ' + req.method + ' ' + req.url);
  res.writeHead(404); res.end();
});

/* ---------- Chrome ---------- */
const profil = arg('--profil') || fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'smc-sahne-esit-'));
const PORT = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + profil, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
let ws = null;
function bitir(kod) {
  try { ws && ws.close(); } catch (e) { /* yok */ }
  try { chrome.kill(); } catch (e) { /* yok */ }
  ustSrv.close(); kabukSrv.close();
  setTimeout(() => {
    const t = spawnSync('trash', [profil], { stdio: 'ignore' });
    if (t.status !== 0) console.log('NOT: profil klasörü Çöp\'e taşınamadı: ' + profil);
    process.exit(kod);
  }, 800);
}
let id = 0; const bek = new Map();
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; bek.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
async function ev(ifade) {
  const r = await cmd('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true });
  if (r.result && r.result.exceptionDetails) throw new Error('eval: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text).slice(0, 600));
  return r.result && r.result.result ? r.result.result.value : undefined;
}
async function ustAc() {
  await cmd('Page.navigate', { url: UST + '/?r=' + (++id) });
  for (let i = 0; i < 100; i++) {
    try { if (await ev('document.readyState === "complete" && !!window.SmcAvSahne')) return; } catch (e) { /* gezinme sürüyor */ }
    await uyu(50);
  }
  throw new Error('ebeveyn sayfası açılmadı');
}

/* Ebeveyn içinde: her çeşide ayrı host, aynı sahneler; her (sahne, t) için önce k3 sonra çeşitler (sıra her karede döner),
   süre = gidiş-dönüş + tek piksel okuma (bitmap rasterlemesi dahil); fark = kanal başına ortalama ve en çok |Δ|. */
const KOS = String(async function kos(o) {
  const H = {}, hz = {}, yedek = {};
  for (const ad of o.adlar) {
    H[ad] = window.SmcAvSahne.olustur({ kaynak: o.kaynak[ad] });
    yedek[ad] = []; H[ad].on('yedek', (x) => yedek[ad].push(x));
    await H[ad].ac({ proje: o.proje });
    hz[ad] = await H[ad].yukle(o.sahneler);
  }
  const W = 1080, Hh = 1920;
  const mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; return cv.getContext('2d', { willReadFrequently: true }); };
  const tuv = {}; for (const ad of o.adlar) tuv[ad] = mk();
  const sure = {}; for (const ad of o.adlar) sure[ad] = [];
  const kareler = [];
  let sira = 0;
  for (const s of o.sahneler) {
    for (let j = 0; j < o.tSay; j++) {
      const t = +(s.sure * (j === 0 ? 0 : j / (o.tSay - 1) * 0.98)).toFixed(4);
      const ad2 = o.adlar.slice(); for (let r = 0; r < (sira % ad2.length); r++) ad2.push(ad2.shift()); sira++;
      const veri = {};
      for (const ad of ad2) {
        const z = performance.now();
        let b = null, hata = null;
        try { b = await H[ad].kare(s.id, t, W, Hh); } catch (e) { hata = String(e && e.message || e); }
        if (b) { tuv[ad].clearRect(0, 0, W, Hh); tuv[ad].drawImage(b, 0, 0); tuv[ad].getImageData(540, 960, 1, 1); }
        sure[ad].push(b ? performance.now() - z : null);
        veri[ad] = b ? tuv[ad].getImageData(0, 0, W, Hh).data : null;
        if (!b) veri[ad + ':hata'] = hata || 'bitmap yok';
      }
      const a = veri[o.taban];
      const kayit = { id: s.id, t, fark: {}, dolu: null };
      if (a) { let f = 0, n = 0; for (let i = 0; i < a.length; i += 4 * 101) { n++; if (Math.abs(a[i] - a[0]) + Math.abs(a[i + 1] - a[1]) + Math.abs(a[i + 2] - a[2]) > 24) f++; } kayit.dolu = f / n; }
      for (const ad of o.adlar) {
        if (ad === o.taban) continue;
        const b = veri[ad];
        if (!a || !b) { kayit.fark[ad] = { hata: (veri[o.taban + ':hata'] || '') + ' / ' + (veri[ad + ':hata'] || '') }; continue; }
        const top = [0, 0, 0, 0], en = [0, 0, 0, 0]; let px8 = 0, px1 = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
        for (let i = 0; i < a.length; i += 4) {
          let m = 0;
          for (let k = 0; k < 4; k++) { const d = a[i + k] > b[i + k] ? a[i + k] - b[i + k] : b[i + k] - a[i + k]; top[k] += d; if (d > en[k]) en[k] = d; if (d > m) m = d; }
          if (m > 0) px1++;
          if (m > 8) { px8++; const p = i >> 2, x = p % W, y = (p / W) | 0; if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
        }
        const n = a.length / 4;
        kayit.fark[ad] = { ort: top.map((x) => +(x / n).toFixed(4)), en, px1, px8, kutu: px8 ? [x0, y0, x1, y1] : null };
      }
      kareler.push(kayit);
    }
  }
  const durum = {};
  for (const ad of o.adlar) { durum[ad] = {}; for (const s of o.sahneler) durum[ad][s.id] = H[ad].durum(s.id); }
  for (const ad of o.adlar) H[ad].kapat();
  return { hz, yedek, kareler, sure, durum };
});

const medyan = (a) => { const s = a.filter((x) => x != null).sort((p, q) => p - q); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const yuzdelik = (a, p) => { const s = a.filter((x) => x != null).sort((m, n) => m - n); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };

let cikis = 0;
try {
  let ver = null;
  for (let i = 0; i < 60 && !ver; i++) { try { ver = await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json(); } catch (e) { await uyu(200); } }
  if (!ver) throw new Error('Chrome başlamadı');
  console.log('Chrome ' + ver.Browser + ' · kosular ' + KOSULAR.join(',') + ' · çeşitler ' + TABAN + ' vs ' + CESITLER.join(',') + ' · sahne başına ' + T_SAY + ' kare');
  const t = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); } });
  await cmd('Page.enable'); await cmd('Runtime.enable');
  for (const x of await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json()) {
    if (x.type === 'page' && x.id !== t.id) await fetch('http://127.0.0.1:' + PORT + '/json/close/' + x.id);
  }
  // ısınma: ilk host/iframe/yazı tipi maliyeti ölçüme girmesin
  const adlar = [TABAN, ...CESITLER.filter((x) => x !== TABAN)];
  const tumSure = {}; for (const ad of adlar) tumSure[ad] = [];
  const kodOzet = [];   // { id, ad, n, ortMax[4], enMax[4], gecti }
  for (const is of isler) {
    await ustAc();
    const kaynak = {}; for (const ad of adlar) kaynak[ad] = KABUK + '/' + ad + '.html?r=' + id;
    const o = { adlar, kaynak, taban: TABAN, proje: is.proje, sahneler: is.sahneler, tSay: T_SAY };
    const r = await ev('(' + KOS + ')(' + JSON.stringify(o) + ')');
    console.log('\n[kosu-' + is.kosu + '] ' + is.sahneler.length + ' sahne');
    for (const ad of adlar) {
      const red = is.sahneler.filter((s) => !(r.hz[ad] && r.hz[ad][s.id] && r.hz[ad][s.id].ok));
      if (red.length) console.log('  ' + ad + ' hazır olmayan: ' + red.map((s) => s.id + '=' + JSON.stringify(r.hz[ad] && r.hz[ad][s.id])).join(' '));
      if (r.yedek[ad].length) console.log('  ' + ad + ' yedek: ' + JSON.stringify(r.yedek[ad]).slice(0, 400));
      tumSure[ad].push(...r.sure[ad]);
    }
    for (const s of is.sahneler) {
      const k = r.kareler.filter((x) => x.id === s.id);
      /* --sifir: kare farkı 0 olmalı; tek istisna taban gürültüsü — aynı karede tabanın kendi kopyası (<taban>x) da fark veriyorsa
         ve fark kanal başına ≤ 1 ise (rasterleyici belirlenimsizliği) kare geçer */
      const sifirMi = (x, ad) => { const f = x.fark[ad], g = x.fark[TABAN + 'x'];
        return !!f && !f.hata && (f.px1 === 0 || (ad !== TABAN + 'x' && !!g && !g.hata && g.px1 > 0 && Math.max(...f.en) <= 1)); };
      for (const ad of CESITLER) {
        const ks = k.map((x) => x.fark[ad]);
        const hatali = ks.filter((x) => x.hata);
        const ok = ks.filter((x) => !x.hata);
        const ortMax = [0, 1, 2, 3].map((c) => Math.max(0, ...ok.map((x) => x.ort[c])));
        const enMax = [0, 1, 2, 3].map((c) => Math.max(0, ...ok.map((x) => x.en[c])));
        const dolu = Math.max(0, ...k.map((x) => x.dolu || 0));
        const durum = r.durum[ad] && r.durum[ad][s.id], durum3 = r.durum[TABAN] && r.durum[TABAN][s.id];
        const gecti = durum === 'hazir' && durum3 === 'hazir' && dolu > 0.01 && !hatali.length && ortMax.every((x) => x <= ORT_MAX) && enMax.every((x) => x <= EN_MAX) &&
          (!SIFIR || k.every((x) => sifirMi(x, ad)));
        kodOzet.push({ id: s.id, ad, n: ok.length, hatali: hatali.length, ortMax, enMax, gecti, px8: Math.max(0, ...ok.map((x) => x.px8)) });
        const kotu = k.filter((x) => x.fark[ad].hata || x.fark[ad].px8 || AYRINTI);
        const satir = '  ' + (gecti ? 'GEÇTİ' : 'KALDI') + ' ' + s.id + ' ' + ad.padEnd(4) + ' n=' + ok.length + (hatali.length ? ' hata=' + hatali.length : '') +
          ' ort(RGBA)≤' + ortMax.map((x) => x.toFixed(3)).join('/') + ' en(RGBA)≤' + enMax.join('/') + ' px>8≤' + Math.max(0, ...ok.map((x) => x.px8)) + ' px>0≤' + Math.max(0, ...ok.map((x) => x.px1)) +
          ' dolu≤%' + Math.round(dolu * 100) + (durum !== 'hazir' || durum3 !== 'hazir' ? ' durum ' + TABAN + '=' + durum3 + ' ' + ad + '=' + durum : '');
        console.log(satir);
        if (!gecti || AYRINTI) for (const x of kotu) console.log('      t=' + x.t + ' ' + JSON.stringify(x.fark[ad]));
      }
    }
  }
  console.log('\n[özet]');
  for (const ad of CESITLER) {
    const L = kodOzet.filter((x) => x.ad === ad);
    const g = L.filter((x) => x.gecti).length;
    console.log('  ' + ad + ': ' + g + '/' + L.length + ' sahne geçti, ' + L.reduce((a, x) => a + x.n, 0) + ' kare; en kötü ortalama ' +
      Math.max(...L.map((x) => Math.max(...x.ortMax))).toFixed(3) + ' / en kötü en çok ' + Math.max(...L.map((x) => Math.max(...x.enMax))));
    if (g !== L.length && (ad === YENI || ad === YENI + '0')) cikis = 1;
    if (ad === YENI + 'b' && g) { console.log('  SAĞLAMA KALDI: oynatma kapalıyken ' + g + ' sahne yine ' + TABAN + ' ile aynı — kayıt yolu kullanılmıyor olabilir'); cikis = 1; }
  }
  const m3 = medyan(tumSure[TABAN]), p3 = yuzdelik(tumSure[TABAN], 0.95);
  console.log('  süre (gidiş-dönüş + rasterleme, ms): ' + TABAN + ' medyan ' + m3.toFixed(1) + ' p95 ' + p3.toFixed(1) + ' (n=' + tumSure[TABAN].length + ')');
  for (const ad of CESITLER) {
    const m = medyan(tumSure[ad]), p = yuzdelik(tumSure[ad], 0.95);
    console.log('  ' + ad + ' medyan ' + m.toFixed(1) + ' p95 ' + p.toFixed(1) + ' · oran ' + ad + '/' + TABAN + ' medyan ' + (m / m3).toFixed(3) + ' p95 ' + (p / p3).toFixed(3));
  }
  /* toplam ve sahnenin ilk karesi (U5 çözücüsü (sahne, w, h) başına ilk istekte hesaplar; maliyet burada görünür) */
  const top = (a) => a.reduce((x, y) => x + (y || 0), 0), ilk = (a) => a.filter((_, i) => i % T_SAY === 0);
  const T3 = top(tumSure[TABAN]), I3 = medyan(ilk(tumSure[TABAN]));
  console.log('  toplam ms: ' + TABAN + ' ' + T3.toFixed(0) + ' · ilk kare medyan ' + TABAN + ' ' + I3.toFixed(1));
  for (const ad of CESITLER) {
    const T = top(tumSure[ad]), I = ilk(tumSure[ad]);
    console.log('  ' + ad + ' toplam ' + T.toFixed(0) + ' (oran ' + (T / T3).toFixed(3) + ') · ilk kare medyan ' + medyan(I).toFixed(1) +
      ' en çok ' + Math.max(...I.filter((x) => x != null)).toFixed(1));
  }
  if (istekler.length) console.log('  beklenmeyen istekler: ' + istekler.slice(0, 10).join(' | '));
  fs.writeFileSync(path.join(process.env.TMPDIR || os.tmpdir(), 'smc-esitlik-son.json'), JSON.stringify({ kodOzet, sure: tumSure }, null, 1));
} catch (e) {
  console.log('HATA: ' + (e && e.stack || e));
  cikis = 2;
}
bitir(cikis);
