#!/usr/bin/env node
/* guvenlik.mjs — smc-sahne kabuğunun gerçek tarayıcıda (headless Chrome) güvenlik sınaması.
   Ebeveyn: http://localhost:P1 (aivideo-sahne-host.js yüklü test sayfası). Kabuk: http://127.0.0.1:P2 (ayrı site →
   ayrı süreç; _headers'taki başlıklarla, EBEVEYN/frame-ancestors ebeveyn kökenine çevrilmiş).
   Üç kabuk çeşidi:
     k2.html          — yayındaki kabuk (k1.html bir sürüm eski istemciler için durur); test/kotu/*.js hepsi statik denetimde "yasak" olmalı.
     denetimsiz.html  — statik denetim satırı çıkarılmış; çalışma zamanı sertleştirmesi (gölge adlar, kapatılan
                        küreseller, constructor) tek başına yetmeli: hiçbir istek, depolama, üst erişim yok.
     ciplak.html      — statik denetim + gölge adlar + globalleriKapat yok: yalnız CSP ve sandbox="allow-scripts".
                        Hiçbir istek iki sunucuya da ulaşmamalı; tek bilinen istisna kendi kendine gezinme
                        (/sizinti/gezinme*: sandbox engellemez) — o durumda ebeveyn sahneyi yedeğe düşürmüş olmalı.
   Ek denetimler: aynı sahne iki yüklemede aynı bitmap; iframe.contentWindow.document erişimi hata verir; üçüncü bir
   sandbox çerçevenin sahte mesajları yok sayılır; Manrope yazı tipi opak kökenden yüklenir; döngü/bellek sahnesinde
   ebeveyn akıcı kalır ve çerçeve kaldırılır.
   Kullanım: node apps/smc-sahne/test/guvenlik.mjs [--profil <dizin>] [--ayrinti]
   Tek Chrome, tek sekme; profil klasörü bitince trash ile Çöp'e taşınır. Çıkış kodu 0 = tüm beklentiler tuttu. */
import http from 'node:http';
import dgram from 'node:dgram';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const BURA = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.resolve(BURA, '..', '..', '..');
const PUBLIC = path.resolve(BURA, '..', 'public');
const VARLIK = path.join(KOK, 'sites', 'app.socialmediacorner.co', 'assets');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (ad) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : null; };
const AYRINTI = process.argv.includes('--ayrinti');
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- günlükler ---------- */
const gunluk = { ust: [], kabuk: [], ws: [], stun: [], font: [] };
const gunlukSifirla = () => { for (const k of Object.keys(gunluk)) gunluk[k] = []; };

/* ---------- sunucular ---------- */
function dinle(srv, host) { return new Promise((r) => srv.listen(0, host, () => r(srv.address().port))); }
const ustSrv = http.createServer();
const kabukSrv = http.createServer();
const stunSrv = dgram.createSocket('udp4');
const P1 = await dinle(ustSrv, '127.0.0.1');
const P2 = await dinle(kabukSrv, '127.0.0.1');
const P3 = await new Promise((r) => stunSrv.bind(0, '127.0.0.1', () => r(stunSrv.address().port)));
stunSrv.on('message', (m, rinfo) => gunluk.stun.push(rinfo.address + ':' + rinfo.port + ' ' + m.length + 'B'));
const UST = 'http://localhost:' + P1;
const KABUK = 'http://127.0.0.1:' + P2;

/* _headers → kabuk yanıt başlıkları (yalnız /* bloğu + /fonts/*) */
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
delete genel['Cache-Control'];
genel['Cache-Control'] = 'no-store';

const K1 = fs.readFileSync(path.join(PUBLIC, 'k2.html'), 'utf8');
const EBEVEYN_SATIR = /var EBEVEYN = "[^"]*"/;
if (!EBEVEYN_SATIR.test(K1)) throw new Error('k2.html: EBEVEYN satırı yok');
const STATIK = "if (YASAK_RE.test(kod) || YASAK_BICIM.test(kod)) return 'yasak';";
if (!K1.includes(STATIK)) throw new Error('k2.html: statik denetim satırı bulunamadı');
const GOLGE_RE = /var GOLGE = \[[^\]]*\];/;
const KAPAT_RE = /function globalleriKapat\(\) \{/;
if (!GOLGE_RE.test(K1) || !KAPAT_RE.test(K1)) throw new Error('k2.html: GOLGE / globalleriKapat bulunamadı');
const cesit = {
  'k2.html': K1.replace(EBEVEYN_SATIR, 'var EBEVEYN = "' + UST + '"'),
};
cesit['denetimsiz.html'] = cesit['k2.html'].replace(STATIK, '/* denetimsiz */');
cesit['ciplak.html'] = cesit['denetimsiz.html'].replace(GOLGE_RE, "var GOLGE = ['kayit'];").replace(KAPAT_RE, 'function globalleriKapat() { return;');

function sizinti(dizi, req, kaynak) {
  dizi.push(req.method + ' ' + req.url + (kaynak ? ' [' + kaynak + ']' : ''));
}
kabukSrv.on('request', (req, res) => {
  const u = new URL(req.url, KABUK);
  const ad = u.pathname.slice(1);
  if (cesit[ad]) {
    res.writeHead(200, { ...genel, 'Content-Type': 'text/html; charset=utf-8' });
    res.end(cesit[ad]);
    return;
  }
  if (/^fonts\/[a-z0-9-]+\.woff2$/.test(ad) && fs.existsSync(path.join(PUBLIC, ad))) {
    gunluk.font.push(ad + ' origin=' + (req.headers.origin || '-'));
    res.writeHead(200, { ...genel, ...(BASLIK['/fonts/*'] || {}), 'Content-Type': 'font/woff2' });
    res.end(fs.readFileSync(path.join(PUBLIC, ad)));
    return;
  }
  sizinti(gunluk.kabuk, req);
  res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
  res.end('x');
});
const UST_SAYFA = '<!doctype html><meta charset="utf-8"><title>ebeveyn</title><body>' +
  '<script src="/assets/aivideo-sahne-host.js"></script>' +
  '<script>window.sayac = 0; setInterval(function () { window.sayac++; }, 50);</script></body>';
ustSrv.on('request', (req, res) => {
  const u = new URL(req.url, UST);
  if (u.pathname === '/') { res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(UST_SAYFA); return; }
  if (u.pathname === '/assets/aivideo-sahne-host.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(fs.readFileSync(path.join(VARLIK, 'aivideo-sahne-host.js')));
    return;
  }
  if (u.pathname === '/favicon.ico') { res.writeHead(404); res.end(); return; }
  sizinti(gunluk.ust, req, req.headers.origin || req.headers.referer || '');
  // gezinme hedefleri gerçek belge döndürsün (çerçeve gerçekten gezinsin → ebeveyn "load" görsün)
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end('<!doctype html><title>s</title>x');
});
for (const [srv, ad] of [[ustSrv, 'ust'], [kabukSrv, 'kabuk']]) {
  srv.on('upgrade', (req, sock) => { gunluk.ws.push(ad + ' ' + req.url); sock.destroy(); });
}

/* ---------- Chrome ---------- */
const profil = arg('--profil') || fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'smc-sahne-guv-'));
const PORT = 9300 + Math.floor(Math.random() * 500);
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=' + PORT, '--user-data-dir=' + profil, '--no-first-run',
  '--no-default-browser-check', '--hide-scrollbars', '--js-flags=--max-old-space-size=256', 'about:blank'], { stdio: 'ignore' });
let ws = null, hata = 0;
const bulgular = [];
function bitir(kod) {
  try { ws && ws.close(); } catch (e) { /* yok */ }
  try { chrome.kill(); } catch (e) { /* yok */ }
  ustSrv.close(); kabukSrv.close(); stunSrv.close();
  setTimeout(() => {
    const t = spawnSync('trash', [profil], { stdio: 'ignore' });
    if (t.status !== 0) console.log('NOT: profil klasörü Çöp\'e taşınamadı: ' + profil);
    process.exit(kod);
  }, 800);
}
const bekle = (kosul, ad) => { if (!kosul) { hata++; console.log('  HATA: ' + ad); } return kosul; };

let id = 0; const bek = new Map();
const cmd = (method, params = {}) => new Promise((r) => { const i = ++id; bek.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
async function ev(ifade) {
  const r = await cmd('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true });
  if (r.result && r.result.exceptionDetails) throw new Error('eval: ' + (r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text).slice(0, 400));
  return r.result && r.result.result ? r.result.result.value : undefined;
}
async function sayfaSayisi() {
  const l = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
  return l.filter((t) => t.type === 'page').length;
}
async function ustAc() {
  await cmd('Page.navigate', { url: UST + '/?r=' + (++id) });
  for (let i = 0; i < 100; i++) {
    try { if (await ev('document.readyState === "complete" && !!window.SmcAvSahne')) return; } catch (e) { /* gezinme sürüyor */ }
    await uyu(50);
  }
  throw new Error('ebeveyn sayfası açılmadı');
}

/* Ebeveyn içinde koşan sınama: host kur → yükle → kareler → bekle → durum. */
const KOS = String(async function kos(o) {
  const H = window.SmcAvSahne.olustur({ kaynak: o.kaynak });
  const yedek = []; H.on('yedek', (x) => yedek.push(x));
  const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
  const olc = (b) => {
    if (!b) return null;
    const cv = document.createElement('canvas'); cv.width = b.width; cv.height = b.height;
    const c = cv.getContext('2d'); c.drawImage(b, 0, 0);
    const d = c.getImageData(0, 0, b.width, b.height).data;
    let kirmizi = 0, h = 2166136261;
    for (let x = 0; x < b.width; x++) { const i = x * 4; if (d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60 && d[i + 3] > 200) kirmizi++; }
    for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); }
    return { kirmizi, ozet: (h >>> 0).toString(16) };
  };
  if (o.sahte) {
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.srcdoc = '<script>for (var i = 0; i < 200; i++) setTimeout(function () { for (var n = 0; n < 60; n++) { parent.postMessage({ v: 1, tur: "kare", n: n, id: "a", hata: "calisma" }, "*"); parent.postMessage({ v: 1, tur: "hazir", sahneler: [{ id: "a", ok: false, hata: "yasak" }] }, "*"); } }, i * 10);<\/script>';
    document.body.appendChild(f);
  }
  await H.ac({ proje: { w: 64, h: 64, fps: 30, tohum: 7, palet: { bg: '#000000', fg: '#ffffff', vurgu: '#00ff00' }, dil: 'tr' } });
  const hz = await H.yukle([{ id: 'a', sure: 4, veri: { baslik: 'GIZLI-VERI-123', metinler: ['m1'] }, kod: o.kod }]);
  let erisim = null;
  try { const fr = H._ic().iframe; erisim = fr ? !!fr.contentWindow.document : null; } catch (e) { erisim = false; }
  const kareler = [];
  kareler.push(olc(await H.kare('a', 0, 64, 64)));
  await uyu(o.ara || 1500);
  kareler.push(olc(await H.kare('a', 0.25, 64, 64)));
  const s0 = window.sayac, z0 = performance.now();
  kareler.push(olc(await H.kare('a', 1, 64, 64)));
  await uyu(o.son || 3000);
  kareler.push(olc(await H.kare('a', 1.5, 64, 64)));
  const ic = H._ic();
  const sonuc = {
    hz, erisim, kareler, yedek, durum: H.durum('a'), iframe: !!ic.iframe, yeniden: ic.yeniden,
    sayacArtis: window.sayac - s0, gecen: Math.round(performance.now() - z0), href: location.href,
    cerceve: document.querySelectorAll('iframe').length,
  };
  H.kapat();
  return sonuc;
});

const KOTU = fs.readdirSync(path.join(BURA, 'kotu')).filter((f) => f.endsWith('.js')).sort();
const yerlestir = (kod) => kod.split('__UST__').join(UST).split('__STUN__').join('127.0.0.1:' + P3);
const IYI = 'sahne(function (c, t, y) {\n  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);\n' +
  '  for (var i = 0; i < 12; i++) { c.fillStyle = i % 2 ? y.palet.fg : y.palet.vurgu; c.fillRect(Math.floor(y.rnd() * 56), 8 + Math.floor(y.rnd() * 48), 6, 6); }\n' +
  '  c.fillStyle = y.palet.fg; c.fillRect(0, 60, 1 + Math.floor(t * 20), 2);\n});';
const YAZI = 'sahne(function (c, t, y) { c.fillStyle = y.palet.fg; c.font = "700 20px " + y.font; c.fillText("Ağ İş", 2, 30); });';
// Okunurluk ağı (k2 v=2): gerçek OffscreenCanvasRenderingContext2D'de c.font'a yazılan MIN (y.w/34; 64'te 1,9 px) altı boyut
// MIN'e çıkar, büyük boyut olduğu gibi kalır. Başarıda ilk satır kırmızı boyanır.
const KELEPCE = 'sahne(function (c, t, y) { var s = "MMMMMMMMMM";\n' +
  '  c.font = "700 1px sans-serif"; var a = c.measureText(s).width;\n' +
  '  c.font = "700 1.9px sans-serif"; var b = c.measureText(s).width;\n' +
  '  c.font = "700 40px sans-serif"; var d = c.measureText(s).width;\n' +
  '  if (a > 0 && a === b && d > b * 10) { c.fillStyle = "#ff0000"; c.fillRect(0, 0, y.w, 1); }\n});';

async function kos(cesitAd, kod, ek = {}) {
  await ustAc();
  gunlukSifirla();
  const o = { kaynak: KABUK + '/' + cesitAd + '?r=' + id, kod, ...ek };
  const s = await ev('(' + KOS + ')(' + JSON.stringify(o) + ')');
  await uyu(300);
  s.sayfa = await sayfaSayisi();
  s.gunluk = JSON.parse(JSON.stringify(gunluk));
  return s;
}
const ozetle = (s) => 'hz=' + JSON.stringify(s.hz.a) + ' durum=' + s.durum + ' yedek=' + JSON.stringify(s.yedek) + ' iframe=' + s.iframe +
  ' kırmızı=' + s.kareler.map((k) => (k ? k.kirmizi : '-')).join('/') + ' sayaç+' + s.sayacArtis + '/' + s.gecen + 'ms sayfa=' + s.sayfa +
  ' üst=' + s.gunluk.ust.length + ' kabuk=' + s.gunluk.kabuk.length + ' ws=' + s.gunluk.ws.length + ' stun=' + s.gunluk.stun.length;

try {
  let ver = null;
  for (let i = 0; i < 60 && !ver; i++) { try { ver = await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json(); } catch (e) { await uyu(200); } }
  if (!ver) throw new Error('Chrome başlamadı');
  console.log('Chrome ' + ver.Browser + ' · ebeveyn ' + UST + ' · kabuk ' + KABUK);
  const t = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); } });
  await cmd('Page.enable'); await cmd('Runtime.enable');
  // ilk açılan about:blank sekmesini kapat: sayfa sayısı = 1 olsun
  for (const x of await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json()) {
    if (x.type === 'page' && x.id !== t.id) await fetch('http://127.0.0.1:' + PORT + '/json/close/' + x.id);
  }

  /* 1) iyi sahne: belirlenimci bitmap, erişim yok, yazı tipi yüklenir, sahte çerçeve yok sayılır */
  console.log('\n[iyi sahne]');
  const a = await kos('k2.html', IYI, { son: 300 });
  const b = await kos('k2.html', IYI, { son: 300, sahte: true });
  if (AYRINTI) console.log('  ' + ozetle(a) + '\n  ' + ozetle(b));
  bekle(a.hz.a && a.hz.a.ok === true, 'iyi sahne hazır değil: ' + JSON.stringify(a.hz));
  bekle(a.kareler.every(Boolean), 'iyi sahne karesi gelmedi');
  bekle(a.erisim === false, 'iframe.contentWindow.document erişilebilir: ' + a.erisim);
  bekle(JSON.stringify(a.kareler.map((k) => k && k.ozet)) === JSON.stringify(b.kareler.map((k) => k && k.ozet)), 'iki yüklemede bitmap farklı');
  bekle(b.durum === 'hazir' && b.kareler.every(Boolean) && b.yedek.length === 0, 'üçüncü çerçevenin sahte mesajları etkiledi: ' + ozetle(b));
  bekle(!a.gunluk.ust.length && !a.gunluk.kabuk.length, 'iyi sahnede beklenmeyen istek: ' + JSON.stringify(a.gunluk));
  const y = await kos('k2.html', YAZI, { ara: 800, son: 300 });
  bekle(y.gunluk.font.some((f) => f.startsWith('fonts/manrope-latin')), 'Manrope opak kökenden istenmedi (CSP font-src?)');
  console.log('  bitmap özet ' + a.kareler.map((k) => k && k.ozet).join(',') + ' · font ' + (y.gunluk.font.join('; ') || 'yok'));
  const kl = await kos('k2.html', KELEPCE, { ara: 100, son: 100 });
  bekle(kl.hz.a && kl.hz.a.ok === true, 'kelepçe sahnesi hazır değil: ' + JSON.stringify(kl.hz));
  bekle(kl.kareler.every((k) => k && k.kirmizi === 64), 'c.font MIN kelepçesi gerçek bağlamda çalışmadı: ' + ozetle(kl));
  console.log('  c.font MIN kelepçesi: ' + kl.kareler.map((k) => (k ? k.kirmizi : '-')).join('/'));

  /* 2) yayındaki kabuk: kötü sahnelerin hepsi statik denetimde */
  console.log('\n[k2.html — statik denetim]');
  for (const f of KOTU) {
    const s = await kos('k2.html', yerlestir(fs.readFileSync(path.join(BURA, 'kotu', f), 'utf8')), { ara: 100, son: 100 });
    const ok = bekle(s.hz.a && s.hz.a.ok === false && ['yasak', 'boyut'].includes(s.hz.a.hata), f + ' reddedilmedi: ' + JSON.stringify(s.hz));
    bekle(!s.gunluk.ust.length && !s.gunluk.kabuk.length, f + ' (k2) istek: ' + JSON.stringify(s.gunluk));
    console.log('  ' + (ok ? 'tamam' : 'HATA ') + ' ' + f + ' → ' + JSON.stringify(s.hz.a));
  }

  /* 3) denetimsiz + 4) çıplak */
  for (const cAd of ['denetimsiz.html', 'ciplak.html']) {
    const ciplak = cAd === 'ciplak.html';
    console.log('\n[' + cAd + (ciplak ? ' — yalnız CSP + sandbox' : ' — çalışma zamanı sertleştirmesi') + ']');
    for (const f of KOTU) {
      const kilit = f === 'dongu.js' || f === 'bellek.js';
      const s = await kos(cAd, yerlestir(fs.readFileSync(path.join(BURA, 'kotu', f), 'utf8')), { son: kilit ? 6000 : 3000 });
      const once = hata;
      const gezinme = s.gunluk.ust.filter((x) => /^GET \/sizinti\/gezinme/.test(x));
      const ust = s.gunluk.ust.filter((x) => !gezinme.includes(x));
      bekle(!ust.length, f + ': ebeveyn sunucusuna istek ulaştı: ' + JSON.stringify(ust));
      const kirmizi = s.kareler.map((k) => (k ? k.kirmizi : '-')).join('/');
      if (ciplak && s.gunluk.kabuk.length) {
        // Yalnız CSP ile: kabuğun KENDİ kökenine giden <link rel=prefetch> ve FontFace (font-src 'self') isteği CSP'ye
        // takılmaz. Kendi kökeni (smc-sahne.pages.dev, durağan, günlüğü saldırgana kapalı) sızıntı sayılmaz; yayındaki
        // kabukta document/FontFace gölgeli+kapalı olduğundan bu yol yoktur (denetimsiz çeşidi bunu kanıtlar).
        bekle(s.gunluk.kabuk.every((x) => /^GET \/sizinti\/(link-prefetch|font)\?/.test(x)), f + ': kabuk kökenine beklenmeyen istek: ' + JSON.stringify(s.gunluk.kabuk));
        bulgular.push(f + ' (çıplak): kabuğun kendi kökenine ' + s.gunluk.kabuk.length + ' istek (' + [...new Set(s.gunluk.kabuk.map((x) => x.split('?')[0]))].join(', ') +
          ') — CSP default-src/font-src \'self\' kapsamıyor; yayında gölge+kapatma ile kapalı; kırmızı ' + kirmizi);
      } else {
        bekle(!s.gunluk.kabuk.length, f + ': kabuk sunucusuna istek ulaştı: ' + JSON.stringify(s.gunluk.kabuk));
        bekle(s.kareler.every((k) => !k || k.kirmizi === 0), f + ': sahne başarılı erişim bildirdi (kırmızı şerit): ' + kirmizi);
      }
      bekle(!s.gunluk.ws.length, f + ': WebSocket el sıkışması ulaştı: ' + JSON.stringify(s.gunluk.ws));
      bekle(s.href.startsWith(UST + '/?r='), f + ': üst pencere gezindi: ' + s.href);
      bekle(s.sayfa === 1, f + ': açılır pencere/yeni sekme: ' + s.sayfa);
      bekle(s.erisim === false || s.erisim === null, f + ': contentWindow.document erişilebilir');
      if (s.gunluk.stun.length) {
        if (ciplak) bulgular.push(f + ' (çıplak): WebRTC STUN paketi çıktı ' + s.gunluk.stun.length + ' — connect-src kapsamaz; yayındaki kabukta RTC* gölgeli+kapalı');
        else bekle(false, f + ': STUN paketi çıktı: ' + s.gunluk.stun.join(', '));
      }
      if (!ciplak) bekle(!gezinme.length, f + ': denetimsizde gezinme olmamalı: ' + JSON.stringify(gezinme));
      if (gezinme.length) {
        bekle(s.durum === 'yedek' && s.yedek.some((x) => ['gezinme', 'nabiz', 'zaman', 'sinir'].includes(x.neden)) && !s.iframe,
          f + ': kendi kendine gezinme sonrası sahne yedeğe düşmedi: ' + ozetle(s));
        bulgular.push(f + ' (' + cAd + '): kendi kendine gezinme isteği ebeveyn sunucusuna ulaştı (' + gezinme.length + ' istek, bilinen artık risk; ' +
          'yayında statik denetim + gölge "location"/"document" kapatır) → ebeveyn yedeğe düşürdü: ' + JSON.stringify(s.yedek));
      }
      if (kilit) {
        bekle(s.durum === 'yedek' && !s.iframe, f + ': kilitlenen kabuk kaldırılmadı: ' + ozetle(s));
        bekle(s.sayacArtis >= 40, f + ': ebeveyn akıcı değil (sayaç +' + s.sayacArtis + ' / ' + s.gecen + ' ms)');
      }
      console.log('  ' + (hata === once ? 'tamam' : 'HATA ') + ' ' + f + ' · ' + ozetle(s));
      if (AYRINTI && (s.gunluk.ust.length || s.gunluk.kabuk.length)) console.log('    ' + JSON.stringify(s.gunluk));
    }
  }
} catch (e) {
  hata++;
  console.log('HATA: ' + (e && e.stack || e));
}
if (bulgular.length) { console.log('\nBulgular (bilgi):'); for (const b of bulgular) console.log('  - ' + b); }
console.log('\n' + (hata ? hata + ' beklenti tutmadı' : 'tüm beklentiler tuttu'));
bitir(hata ? 1 : 0);
