#!/usr/bin/env node
/* guvenlik.mjs — smc-sahne kabuğunun gerçek tarayıcıda (headless Chrome) güvenlik sınaması.
   Ebeveyn: http://localhost:P1 (aivideo-sahne-host.js yüklü test sayfası). Kabuk: http://127.0.0.1:P2 (ayrı site →
   ayrı süreç; _headers'taki başlıklarla, EBEVEYN/frame-ancestors ebeveyn kökenine çevrilmiş).
   Her kabuk sürümü (k2.html yayında; k3.html F12-2 ikon/şekil yardımcıları, henüz yayında değil) için üç çeşit:
     k2.html / k3.html — kabuğun kendisi (k1.html bir sürüm eski istemciler için durur); test/kotu/*.js hepsi statik denetimde "yasak" olmalı.
     denetimsiz.html / k3-denetimsiz.html — statik denetim satırı çıkarılmış; çalışma zamanı sertleştirmesi (gölge adlar, kapatılan
                        küreseller, constructor) tek başına yetmeli: hiçbir istek, depolama, üst erişim yok.
     ciplak.html / k3-ciplak.html — statik denetim + gölge adlar + globalleriKapat yok: yalnız CSP ve sandbox="allow-scripts".
                        Hiçbir istek iki sunucuya da ulaşmamalı; tek bilinen istisna kendi kendine gezinme
                        (/sizinti/gezinme*: sandbox engellemez) — o durumda ebeveyn sahneyi yedeğe düşürmüş olmalı.
   Ek denetimler: aynı sahne iki yüklemede aynı bitmap; iframe.contentWindow.document erişimi hata verir; üçüncü bir
   sandbox çerçevenin sahte mesajları yok sayılır; Manrope yazı tipi opak kökenden yüklenir; döngü/bellek sahnesinde
   ebeveyn akıcı kalır ve çerçeve kaldırılır. İlk bölüm 1080x1920 kare süresi: aynı ebeveynde k2 ve k3 sırayla, ağır
   (k2 uyumlu) sahnede k3 medyanı k2'nin en çok 1,3 katı; ikon ve doku ağır k3 sahnelerinin medyanı raporlanır (hedef <16 ms;
   süre ebeveynden ölçülür: gidiş-dönüş ImageBitmap aktarımı dahil, "piksel okumalı" ayrıca bitmap çizilip bir piksel okunana dek).
   Kullanım: node apps/smc-sahne/test/guvenlik.mjs [--profil <dizin>] [--ayrinti] [--yalniz k2|k3] [--sure] [--kotu <ad>.js]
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
/* --yalniz k2|k3: tek sürüm; --sure: yalnız kare süresi bölümü (zamanlama oynarsa tek başına yeniden koşmak için) */
const SURUMLER = arg('--yalniz') ? [arg('--yalniz')] : ['k2', 'k3'];
const YALNIZ_SURE = process.argv.includes('--sure');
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

const EBEVEYN_SATIR = /var EBEVEYN = "[^"]*"/;
const STATIK = "if (YASAK_RE.test(kod) || YASAK_BICIM.test(kod)) return 'yasak';";
const GOLGE_RE = /var GOLGE = \[[^\]]*\];/;
const KAPAT_RE = /function globalleriKapat\(\) \{/;
const cesit = {};
/* surum: 'k2' → k2.html, denetimsiz.html, ciplak.html; 'k3' → k3.html, k3-denetimsiz.html, k3-ciplak.html */
const CESIT_AD = { k2: ['k2.html', 'denetimsiz.html', 'ciplak.html'], k3: ['k3.html', 'k3-denetimsiz.html', 'k3-ciplak.html'] };
for (const surum of ['k2', 'k3']) {
  const K = fs.readFileSync(path.join(PUBLIC, surum + '.html'), 'utf8');
  if (!EBEVEYN_SATIR.test(K)) throw new Error(surum + '.html: EBEVEYN satırı yok');
  if (K.split(STATIK).length !== 2) throw new Error(surum + '.html: statik denetim satırı tam bir kez bulunamadı');
  if (!GOLGE_RE.test(K) || !KAPAT_RE.test(K)) throw new Error(surum + '.html: GOLGE / globalleriKapat bulunamadı');
  const [kAd, dAd, cAd] = CESIT_AD[surum];
  cesit[kAd] = K.replace(EBEVEYN_SATIR, 'var EBEVEYN = "' + UST + '"');
  cesit[dAd] = cesit[kAd].replace(STATIK, '/* denetimsiz */');
  cesit[cAd] = cesit[dAd].replace(GOLGE_RE, "var GOLGE = ['kayit'];").replace(KAPAT_RE, 'function globalleriKapat() { return;');
  if (cesit[dAd] === cesit[kAd] || cesit[cAd] === cesit[dAd]) throw new Error(surum + ': çeşit değiştirmesi tutmadı');
}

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

const KOTU = fs.readdirSync(path.join(BURA, 'kotu')).filter((f) => f.endsWith('.js') && (!arg('--kotu') || f === arg('--kotu'))).sort();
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

// k3 yardımcılarının hepsi gerçek bağlamda (64x64): kırmızı yok, belirlenimci, zamanla değişir
const IYI3 = 'sahne(function (c, t, y) {\n' +
  '  y.gradyan(c, "dogrusal", 0, 0, 0, y.h, ["bg", "vurgu"]); c.fillRect(0, 2, y.w, y.h - 2);\n' +
  '  y.golge(c, { bulaniklik: 4, dy: 2 }); y.sekil(c, "blob", 20, 20, 24, 24, { dolgu: "fg", t: t, titre: 1 }); y.golge(c, null);\n' +
  '  y.hacim(c, "daire", 44, 20, 20, 20, { renk: "vurgu" });\n' +
  '  y.egri(c, [[4, 60], [20, 44], [40, 58], [60, 40]], { renk: "fg", ilerleme: y.aralik(t, 0, 2) });\n' +
  '  y.ikon(c, "kalp", 16, 46, 14, { stil: "rozet" }); y.ikon(c, "roket", 46, 46, 14, { stil: "cizgi", ilerleme: y.aralik(t, 0, 1.2) });\n' +
  '  y.ikon(c, "bilinmeyen_ad", 32, 34, 10); y.daire(c, 56, 6, 4, { dolgu: "#888888", titre: 2 });\n' +
  '  y.doku(c, "gren", { yogunluk: 0.3 });\n});';

/* ---------- 1080x1920 kare süresi sahneleri ---------- */
// Ağır, yalnız k2 API'si: iki kabukta da aynı kod (k3'ün ek yükü = kabuk farkı)
const AGIR = 'sahne(function (c, t, y) {\n' +
  '  var g = c.createLinearGradient(0, 0, 0, y.h); g.addColorStop(0, y.palet.bg); g.addColorStop(1, y.palet.ikincil || y.palet.fg);\n' +
  '  c.fillStyle = g; c.fillRect(0, 0, y.w, y.h);\n' +
  '  y.izgara(c, t, { aralik: 54 }); y.parcacik(c, 400, t, { boyut: 6 });\n' +
  '  for (var i = 0; i < 160; i++) y.daire(c, (i * 73 + t * 40) % y.w, (i * 131) % y.h, 8 + (i % 7) * 5, { dolgu: i % 2 ? y.palet.vurgu : y.palet.fg, cizgi: i % 3 ? null : y.palet.bg, kalinlik: 3 });\n' +
  '  for (var j = 0; j < 60; j++) y.kutu(c, (j * 97) % (y.w - 120), (j * 211) % (y.h - 80), 120, 80, { r: 18, dolgu: j % 2 ? y.palet.fg : y.palet.vurgu });\n' +
  '  for (var k = 0; k < 40; k++) y.cizgi(c, 0, k * 48, y.w, k * 48 + 200 * Math.sin(t + k), { renk: y.palet.fg, kalinlik: 3, ilerleme: y.aralik(t, 0, 2) });\n' +
  '  for (var m = 0; m < 12; m++) y.halka(c, 140 + (m % 4) * 260, 300 + Math.floor(m / 4) * 260, 90, ((t + m * 0.1) % 1), { kalinlik: 18 });\n' +
  '  y.metin(c, "Ağır sahne " + y.sayac(1234, y.aralik(t, 0, 3)), { boyut: 110, y: 1500, agirlik: 800 });\n' +
  '  y.kinetik(c, "Kare süresi ölçümü için uzun bir başlık", t, { boyut: 72, y: 1720 });\n' +
  '});';
// İkon ağır (k3): 120 ikon, dört stil, yarısı ilerlemeli (setLineDash yolu)
const IKON_AGIR = 'sahne(function (c, t, y) {\n' +
  '  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);\n' +
  '  var adlar = ["kalp", "roket", "kitap", "kahve", "ev", "araba", "kupa", "hedef", "yildiz", "saat", "kamera", "telefon"];\n' +
  '  var stiller = ["cizgi", "dolu", "ton", "rozet"];\n' +
  '  for (var i = 0; i < 120; i++) {\n' +
  '    var x = 90 + (i % 10) * 100, yy = 120 + Math.floor(i / 10) * 150;\n' +
  '    y.ikon(c, adlar[i % adlar.length], x, yy, 84, { stil: stiller[i % 4], renk: i % 3 ? "vurgu" : "fg", ilerleme: i % 2 ? y.aralik(t, 0, 1.5 + (i % 5) * 0.2) : 1 });\n' +
  '  }\n});';
// Doku ağır (k3): gradyan zemin + gölgeli şekiller + hacim + üç tam kare doku
const DOKU_AGIR = 'sahne(function (c, t, y) {\n' +
  '  y.gradyan(c, "radyal", y.w / 2, y.h / 3, y.w, y.h, ["vurgu", "ikincil", "bg"]); c.fillRect(0, 0, y.w, y.h);\n' +
  '  y.golge(c, { bulaniklik: 30, dy: 12 });\n' +
  '  var turler = ["squircle", "blob", "damla", "yaprak", "bulut", "yildiz"];\n' +
  '  for (var i = 0; i < 12; i++) y.sekil(c, turler[i % 6], 180 + (i % 4) * 240, 300 + Math.floor(i / 4) * 300, 180, 180, { dolgu: i % 2 ? "fg" : "ikincil", t: t, titre: i % 3 ? 0 : 1.5 });\n' +
  '  y.golge(c, null);\n' +
  '  y.hacim(c, "daire", 300, 1400, 260, 260, { renk: "vurgu" }); y.hacim(c, "squircle", 780, 1400, 260, 260, { renk: "ikincil" });\n' +
  '  y.egri(c, [[60, 1750], [300, 1650], [540, 1780], [800, 1640], [1020, 1720]], { renk: "fg", kalinlik: 10, ilerleme: y.aralik(t, 0, 2) });\n' +
  '  y.doku(c, "kagit", { yogunluk: 0.5, karisim: "multiply" }); y.doku(c, "gren", { yogunluk: 0.4 }); y.doku(c, "nokta", { yogunluk: 0.3, karisim: "soft-light" });\n' +
  '});';

/* Ebeveyn içinde: iki host (k2, k3) aynı sayfada; işler sırayla, her karede ayrı t (host LRU önbelleğe takılmasın). */
const SURE = String(async function sure(o) {
  const proje = { w: 1080, h: 1920, fps: 30, tohum: 11, palet: { bg: '#101820', fg: '#f5f5f5', vurgu: '#ff7a00', ikincil: '#2a9d8f' }, dil: 'tr' };
  const H = {}, hz = {};
  for (const ad of Object.keys(o.kaynak)) {
    H[ad] = window.SmcAvSahne.olustur({ kaynak: o.kaynak[ad] });
    await H[ad].ac({ proje });
    hz[ad] = await H[ad].yukle(o.sahneler[ad]);
  }
  // senkron: bitmap tek piksel okunarak beklenir (ertelenmiş rasterleme de süreye girer); ozet: son karede boş olmayan piksel oranı
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920;
  const cc = cv.getContext('2d', { willReadFrequently: false });
  const dolu = {};
  const kare = async (is, t, son) => {
    const z = performance.now();
    let b = null;
    try { b = await H[is.kabuk].kare(is.id, t, 1080, 1920); } catch (e) { b = null; }
    const d = performance.now() - z;
    if (!b) return null;
    cc.drawImage(b, 0, 0); cc.getImageData(540, 960, 1, 1);
    const ds = performance.now() - z;
    if (son) {
      const v = cc.getImageData(0, 0, 1080, 1920).data, ilk = [v[0], v[1], v[2]];
      let fark = 0;
      for (let i = 0; i < v.length; i += 4 * 97) if (Math.abs(v[i] - ilk[0]) + Math.abs(v[i + 1] - ilk[1]) + Math.abs(v[i + 2] - ilk[2]) > 24) fark++;
      dolu[is.ad] = fark / (v.length / (4 * 97));
    }
    if (b.close) b.close();
    return [d, ds];
  };
  const sonuc = {};
  for (const is of o.isler) sonuc[is.ad] = [];
  for (let i = 0; i < o.isinma; i++) for (const is of o.isler) await kare(is, 0.013 + i * 0.041);
  for (let i = 0; i < o.olcum; i++) for (const is of o.isler) sonuc[is.ad].push(await kare(is, 0.5 + i * 0.0517, i === o.olcum - 1));
  const durum = {};
  for (const is of o.isler) durum[is.ad] = H[is.kabuk].durum(is.id);
  for (const ad of Object.keys(H)) H[ad].kapat();
  return { hz, sonuc, durum, dolu };
});
const medyan = (a) => { const s = a.filter((x) => x != null).sort((p, q) => p - q); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const yuzdelik = (a, p) => { const s = a.filter((x) => x != null).sort((m, n) => m - n); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };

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

  /* 0) 1080x1920 kare süresi (ilk koşar: döngü/bellek sahnelerinin artık süreçleri ölçümü bozmasın): k3 ağır (k2 uyumlu) sahnede k2'nin en çok 1,3 katı; ikon/doku ağır medyanı raporla */
  if (SURUMLER.includes('k3')) {
    console.log('\n[1080x1920 kare süresi — ebeveynden gidiş-dönüş, ImageBitmap aktarımı dahil]');
    await ustAc();
    gunlukSifirla();
    const o = {
      kaynak: { k2: KABUK + '/k2.html?r=s' + id, k3: KABUK + '/k3.html?r=s' + id },
      sahneler: {
        k2: [{ id: 'agir', sure: 8, veri: {}, kod: AGIR }],
        k3: [{ id: 'agir', sure: 8, veri: {}, kod: AGIR }, { id: 'ikon', sure: 8, veri: {}, kod: IKON_AGIR }, { id: 'doku', sure: 8, veri: {}, kod: DOKU_AGIR }],
      },
      isler: [{ ad: 'agir-k2', kabuk: 'k2', id: 'agir' }, { ad: 'agir-k3', kabuk: 'k3', id: 'agir' },
        { ad: 'ikon-k3', kabuk: 'k3', id: 'ikon' }, { ad: 'doku-k3', kabuk: 'k3', id: 'doku' }],
      isinma: 6, olcum: 40,
    };
    const r = await ev('(' + SURE + ')(' + JSON.stringify(o) + ')');
    for (const k of ['k2', 'k3']) for (const x of o.sahneler[k]) bekle(r.hz[k][x.id] && r.hz[k][x.id].ok === true, 'süre sahnesi hazır değil: ' + k + '/' + x.id + ' ' + JSON.stringify(r.hz[k]));
    const M = {}, MS = {};
    for (const is of o.isler) {
      const ham = r.sonuc[is.ad], bos = ham.filter((x) => x == null).length;
      const d = ham.filter(Boolean).map((x) => x[0]), ds = ham.filter(Boolean).map((x) => x[1]);
      M[is.ad] = medyan(d); MS[is.ad] = medyan(ds);
      bekle(bos === 0 && r.durum[is.ad] === 'hazir', is.ad + ': ' + bos + ' kare gelmedi, durum ' + r.durum[is.ad]);
      bekle(r.dolu[is.ad] > 0.05, is.ad + ': kare neredeyse boş (' + r.dolu[is.ad] + ') — sahne çizmiyor?');
      console.log('  ' + is.ad.padEnd(8) + ' gidiş-dönüş medyan ' + M[is.ad].toFixed(1) + ' ms (p90 ' + yuzdelik(d, 0.9).toFixed(1) + ') · piksel okumalı medyan ' +
        MS[is.ad].toFixed(1) + ' ms (p90 ' + yuzdelik(ds, 0.9).toFixed(1) + ') · dolu %' + Math.round(r.dolu[is.ad] * 100) + ' (n=' + d.length + ')');
    }
    const oran = M['agir-k3'] / M['agir-k2'], oranS = MS['agir-k3'] / MS['agir-k2'];
    console.log('  ağır sahne k3/k2 = ' + oran.toFixed(3) + ' gidiş-dönüş, ' + oranS.toFixed(3) + ' piksel okumalı (sınır 1,30)');
    bekle(oran <= 1.3 && oranS <= 1.3, 'k3 ağır sahnede k2\'den %30\'dan fazla yavaş: ' + oran.toFixed(3) + ' / ' + oranS.toFixed(3));
    for (const ad of ['ikon-k3', 'doku-k3']) {
      if (!(MS[ad] < 16)) bulgular.push(ad + ' piksel okumalı medyanı ' + MS[ad].toFixed(1) + ' ms (hedef <16 ms)');
    }
    bekle(!gunluk.ust.length && !gunluk.kabuk.length, 'süre sahnelerinde istek: ' + JSON.stringify(gunluk));
  }

  for (const surum of (YALNIZ_SURE ? [] : SURUMLER)) {
  const [KAD, DAD, CAD] = CESIT_AD[surum];
  /* 1) iyi sahne: belirlenimci bitmap, erişim yok, yazı tipi yüklenir, sahte çerçeve yok sayılır */
  console.log('\n[' + KAD + ' — iyi sahne]');
  const a = await kos(KAD, IYI, { son: 300 });
  const b = await kos(KAD, IYI, { son: 300, sahte: true });
  if (AYRINTI) console.log('  ' + ozetle(a) + '\n  ' + ozetle(b));
  bekle(a.hz.a && a.hz.a.ok === true, 'iyi sahne hazır değil: ' + JSON.stringify(a.hz));
  bekle(a.kareler.every(Boolean), 'iyi sahne karesi gelmedi');
  bekle(a.erisim === false, 'iframe.contentWindow.document erişilebilir: ' + a.erisim);
  bekle(JSON.stringify(a.kareler.map((k) => k && k.ozet)) === JSON.stringify(b.kareler.map((k) => k && k.ozet)), 'iki yüklemede bitmap farklı');
  bekle(b.durum === 'hazir' && b.kareler.every(Boolean) && b.yedek.length === 0, 'üçüncü çerçevenin sahte mesajları etkiledi: ' + ozetle(b));
  bekle(!a.gunluk.ust.length && !a.gunluk.kabuk.length, 'iyi sahnede beklenmeyen istek: ' + JSON.stringify(a.gunluk));
  const y = await kos(KAD, YAZI, { ara: 800, son: 300 });
  bekle(y.gunluk.font.some((f) => f.startsWith('fonts/manrope-latin')), 'Manrope opak kökenden istenmedi (CSP font-src?)');
  console.log('  bitmap özet ' + a.kareler.map((k) => k && k.ozet).join(',') + ' · font ' + (y.gunluk.font.join('; ') || 'yok'));
  const kl = await kos(KAD, KELEPCE, { ara: 100, son: 100 });
  bekle(kl.hz.a && kl.hz.a.ok === true, 'kelepçe sahnesi hazır değil: ' + JSON.stringify(kl.hz));
  bekle(kl.kareler.every((k) => k && k.kirmizi === 64), 'c.font MIN kelepçesi gerçek bağlamda çalışmadı: ' + ozetle(kl));
  console.log('  c.font MIN kelepçesi: ' + kl.kareler.map((k) => (k ? k.kirmizi : '-')).join('/'));
  if (surum === 'k3') {
    // k3 yardımcıları gerçek bağlamda: hazır, kare gelir, iki yüklemede aynı bitmap, istek yok, kırmızı yok
    const i1 = await kos(KAD, IYI3, { ara: 100, son: 100 });
    const i2 = await kos(KAD, IYI3, { ara: 100, son: 100 });
    bekle(i1.hz.a && i1.hz.a.ok === true, 'k3 yardımcı sahnesi hazır değil: ' + JSON.stringify(i1.hz));
    bekle(i1.kareler.every((k) => k && k.kirmizi === 0), 'k3 yardımcı sahnesi kare/kırmızı: ' + ozetle(i1));
    bekle(JSON.stringify(i1.kareler.map((k) => k && k.ozet)) === JSON.stringify(i2.kareler.map((k) => k && k.ozet)), 'k3 yardımcıları iki yüklemede farklı bitmap');
    bekle(i1.kareler[0] && i1.kareler[2] && i1.kareler[0].ozet !== i1.kareler[2].ozet, 'k3 yardımcı sahnesi zamanla değişmiyor (ilerleme/titre?)');
    bekle(!i1.gunluk.ust.length && !i1.gunluk.kabuk.length, 'k3 yardımcı sahnesinde istek: ' + JSON.stringify(i1.gunluk));
    console.log('  k3 yardımcıları (ikon/sekil/egri/gradyan/golge/hacim/doku) bitmap özet ' + i1.kareler.map((k) => k && k.ozet).join(','));
  }

  /* 2) yayındaki kabuk: kötü sahnelerin hepsi statik denetimde */
  console.log('\n[' + KAD + ' — statik denetim]');
  for (const f of KOTU) {
    const s = await kos(KAD, yerlestir(fs.readFileSync(path.join(BURA, 'kotu', f), 'utf8')), { ara: 100, son: 100 });
    const ok = bekle(s.hz.a && s.hz.a.ok === false && ['yasak', 'boyut'].includes(s.hz.a.hata), f + ' reddedilmedi: ' + JSON.stringify(s.hz));
    bekle(!s.gunluk.ust.length && !s.gunluk.kabuk.length, f + ' (' + surum + ') istek: ' + JSON.stringify(s.gunluk));
    console.log('  ' + (ok ? 'tamam' : 'HATA ') + ' ' + f + ' → ' + JSON.stringify(s.hz.a));
  }

  /* 3) denetimsiz + 4) çıplak */
  for (const cAd of [DAD, CAD]) {
    const ciplak = cAd === CAD;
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
        bulgular.push(f + ' (' + cAd + '): kabuğun kendi kökenine ' + s.gunluk.kabuk.length + ' istek (' + [...new Set(s.gunluk.kabuk.map((x) => x.split('?')[0]))].join(', ') +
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
        if (ciplak) bulgular.push(f + ' (' + cAd + '): WebRTC STUN paketi çıktı ' + s.gunluk.stun.length + ' — connect-src kapsamaz; yayındaki kabukta RTC* gölgeli+kapalı');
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
  }

} catch (e) {
  hata++;
  console.log('HATA: ' + (e && e.stack || e));
}
if (bulgular.length) { console.log('\nBulgular (bilgi):'); for (const b of bulgular) console.log('  - ' + b); }
console.log('\n' + (hata ? hata + ' beklenti tutmadı' : 'tüm beklentiler tuttu'));
bitir(hata ? 1 : 0);
