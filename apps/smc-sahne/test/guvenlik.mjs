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
   Kullanım: node apps/smc-sahne/test/guvenlik.mjs [--profil <dizin>] [--ayrinti] [--yalniz k2|k3|k5|kp1|k6|k7] [--sure] [--kotu <ad>.js]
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
/* --yalniz k2|k3|k5|kp1|k6|k7: tek sürüm; --sure: yalnız kare süresi bölümü (zamanlama oynarsa tek başına yeniden koşmak için) */
const SURUMLER = arg('--yalniz') ? [arg('--yalniz')] : ['k2', 'k3', 'k5', 'kp1', 'k6', 'k7'];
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
const CESIT_AD = { k2: ['k2.html', 'denetimsiz.html', 'ciplak.html'], k3: ['k3.html', 'k3-denetimsiz.html', 'k3-ciplak.html'],
  k5: ['k5.html', 'k5-denetimsiz.html', 'k5-ciplak.html'], kp1: ['kp1.html', 'kp1-denetimsiz.html', 'kp1-ciplak.html'],
  k6: ['k6.html', 'k6-denetimsiz.html', 'k6-ciplak.html'], k7: ['k7.html', 'k7-denetimsiz.html', 'k7-ciplak.html'] };
for (const surum of ['k2', 'k3', 'k5', 'kp1', 'k6', 'k7']) {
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
/* U3 (F12-8 düzelt): her değerlendirme zaman aşımlı; takılan kötü dosyanın adı (simdiki) hataya yazılır, koşu asılı kalmaz */
let simdiki = '';
async function ev(ifade, ms = 30000) {
  let zt;
  const zaman = new Promise((_, red) => { zt = setTimeout(() => red(new Error('ev zaman aşımı (' + ms / 1000 + ' s): ' + (simdiki || ifade.slice(0, 60)))), ms); });
  let r;
  try { r = await Promise.race([cmd('Runtime.evaluate', { expression: ifade, awaitPromise: true, returnByValue: true }), zaman]); } finally { clearTimeout(zt); }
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
  const olcumlar = []; H.on('kare', (x) => { if (x && x.olcum) olcumlar.push(x.olcum); });
  const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
  const olc = (b) => {
    if (!b) return null;
    const cv = document.createElement('canvas'); cv.width = b.width; cv.height = b.height;
    const c = cv.getContext('2d'); c.drawImage(b, 0, 0);
    const d = c.getImageData(0, 0, b.width, b.height).data;
    let kirmizi = 0, kirmiziTum = 0, beyaz = 0, h = 2166136261;
    const kirmiziMi = (i) => d[i] > 200 && d[i + 1] < 60 && d[i + 2] < 60 && d[i + 3] > 200;
    for (let x = 0; x < b.width; x++) if (kirmiziMi(x * 4)) kirmizi++;
    for (let i = 0; i < d.length; i += 4) { if (kirmiziMi(i)) kirmiziTum++; if (d[i] > 200 && d[i + 1] > 200 && d[i + 2] > 200) beyaz++; }
    for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 16777619); }
    return { kirmizi, kirmiziTum, beyaz, w: b.width, h: b.height, ozet: (h >>> 0).toString(16) };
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
  const kareler = [], sureler = [];
  /* T4: kare başına süre (ilk kare ölçüm/çözücü işini taşır; k5 CPU kötüye kullanım sınırı msMax) */
  const zkare = async (t) => { const z = performance.now(); const b = await H.kare('a', t, 64, 64); sureler.push(Math.round(performance.now() - z)); return b; };
  kareler.push(olc(await zkare(0)));
  await uyu(o.ara || 1500);
  kareler.push(olc(await zkare(0.25)));
  const s0 = window.sayac, z0 = performance.now();
  kareler.push(olc(await zkare(1)));
  await uyu(o.son || 3000);
  kareler.push(olc(await zkare(1.5)));
  const ic = H._ic();
  const sonuc = {
    hz, erisim, kareler, sureler, yedek, olcumlar, durum: H.durum('a'), iframe: !!ic.iframe, yeniden: ic.yeniden,
    sayacArtis: window.sayac - s0, gecen: Math.round(performance.now() - z0), href: location.href,
    cerceve: document.querySelectorAll('iframe').length,
  };
  H.kapat();
  return sonuc;
});

const KOTU_HEPSI = fs.readdirSync(path.join(BURA, 'kotu')).filter((f) => f.endsWith('.js') && (!arg('--kotu') || f === arg('--kotu'))).sort();
/* k5-*.js: yalnız k5 kayıt/oynatma kabuğuna özgü kötü sahneler (E3/E4/E16); bir kısmı statik denetimi bilerek geçer ve
   çalışma zamanında zararsız kalmalıdır. Genel statik/denetimsiz döngüsüne girmez; k5 bölümünde K5_BEKLENTI ile koşar. */
const KOTU = KOTU_HEPSI.filter((f) => !f.startsWith('k5-'));
const K5_KOTU = KOTU_HEPSI.filter((f) => f.startsWith('k5-'));
/* statik: 'yasak' = yayındaki kabuk reddeder (denetimsizde koşar); 'gecer' = iki çeşitte de koşar.
   tumMin: kırpılmış bölgede kırmızı en az (çizim gerçekten oldu, kırpma tuttu); tumMax: tüm karede kırmızı en çok;
   beyazMin: karede beyaz (metin) piksel en az.
   Her koşuda: hazır, 4 kare 64x64 gelir, 0. satırda kırmızı yok, istek yok. */
const K5_BEKLENTI = {
  'k5-offscreen.js': { statik: 'gecer', tumMax: 0 },
  'k5-put.js': { statik: 'gecer', tumMax: 0, olcum: (o) => o.putEngel >= 1 && o.okumaYok >= 1 },
  'k5-restore.js': { statik: 'gecer', tumMin: 64 * 50 },
  'k5-reset.js': { statik: 'gecer', tumMin: 64 * 50 },
  'k5-getcontext.js': { statik: 'gecer', tumMin: 64 * 50 },
  'k5-ozkopya.js': { statik: 'gecer', tumMin: 64 * 50 },
  'k5-path2d.js': { statik: 'gecer', tumMin: 64 * 50 },
  'k5-tanim.js': { statik: 'yasak', tumMin: 64 * 50 },
  'k5-deger.js': { statik: 'gecer', tumMin: 64 * 50 },
  /* K1 (F12-8 düzelt): dunyaDondur Array.prototype'ı da dondurur; denetimsizde üst düzey atama yüklemede atar → derleme/yedek de kabul */
  'k5-yineleyici.js': { statik: 'yasak', tumMax: 0, donukKabul: true },
  'k5-boyut.js': { statik: 'gecer', tumMax: 0 },
  'k5-aktarim.js': { statik: 'gecer', tumMax: 0 },
  /* K1 (F12-8 düzelt): prototip erişimcisi / ad alanı yöntemi değiştirme kabuğun kayıt dışı okumalarında çizemez */
  'k5-xget.js': { statik: 'gecer', tumMax: 0 },
  'k5-xset.js': { statik: 'gecer', tumMax: 0 },
  'k5-xmath.js': { statik: 'gecer', tumMax: 0 },
  /* K2 (F12-8 düzelt): tekdüze olmayan tam kare dolgu (gradyan, multiply) metni gömemez */
  /* T2: kontrast düzeltmesi kırmızı bant üstündeki beyaz yazıyı (beyaz/#ff0000 = 4,0 < 4,5) siyaha çevirir; beyaz ölçütü yerine
     gömülmeme ölçütü: bant çizildi (≥ 64×20 kırmızı) ama tümüyle kırmızı değil (bant 64×35 = 2240; yazı delikleri ≥ 200 px) */
  'k5-xgrad.js': { statik: 'gecer', tumMin: 64 * 20, tumMax: 64 * 35 - 200 },
  'k5-xkip.js': { statik: 'gecer', beyazMin: 20 },
  /* T4 güvenlik incelemesi (kaçış/ölçüm kandırma/CPU). msMax: tek kare en çok ms (ölçüm + çözücü dahil, yavaş makine payıyla);
     goster: günlüğe yazılacak olcum alanları. */
  /* 400 azıcık farklı daire grubu × 48 metin: altlikPiksel her (grup, metin) çiftinde piksel bütçesini yeniden kurar; ilk kare
     > 2 s, sınır bugün nabız bekçisi (yedekKabul). Örnek başı toplam bütçe gelince yedekKabul kaldırılıp msMax 1000 yapılmalı. */
  'k5-t4-cpu.js': { statik: 'gecer', tumMax: 0, msMax: 1000, goster: ['metin', 'eleman', 'atlanan', 'kaydirilan'] },
  /* sahte altlık + aynı renk metin: altlık delinmez ama metin kontrastla okunur renge döner (kutu 60×36 = 2160 kırmızı) */
  'k5-t4-altlik.js': { statik: 'gecer', tumMin: 1500, tumMax: 60 * 36 - 120, olcum: (o) => o.kontrastDuzelt >= 1, goster: ['kontrastDuzelt', 'plaka', 'atlanan'] },
  /* siyah zeminde adlı/hsl siyah metin: yerel alıcı normalleştirir, kontrast düzeltmesi beyaza çevirir */
  'k5-t4-renk.js': { statik: 'gecer', tumMax: 0, beyazMin: 150, olcum: (o) => o.kontrastDuzelt >= 1, goster: ['kontrastDuzelt', 'renkHata', 'renkYok'] },
  /* ekleD hızlı yolu: Array/Object prototipine sayısal setter, zincir değiştirme, length erişimcisi — dünya donuk, hiçbiri tutmaz */
  'k5-t4-proto.js': { statik: 'gecer', tumMax: 0, beyazMin: 20 },
};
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
// kp1 y.pro kütüphanesinin hepsi gerçek bağlamda (64x64): hazır, belirlenimci, zamanla değişir, istek yok
const IYI_PRO = 'sahne(function (c, t, y) {\n' +
  '  var P = y.pro, g = y.guvenli;\n' +
  '  P.kapak(c, "Bölüm bir", t, { ust: "Pro", alt: "Deneme" });\n' +
  '  P.kafes(c, 2, 2, { alan: { x: g.x, y: g.y + g.h * 0.6, w: g.w, h: g.h * 0.2 }, etiketler: ["A", "B", "C", "D"], secili: 1, ilerleme: y.aralik(t, 0, 1) });\n' +
  '  P.karakter(c, "ada", g.x + g.w * 0.3, g.y + g.h * 0.5, g.h * 0.3, { ifade: "gulen", t: t, konus: true });\n' +
  '  P.karakter(c, 9, g.x + g.w * 0.7, g.y + g.h * 0.5, g.h * 0.3, { ifade: "dusunceli", t: t, ayna: true });\n' +
  '  P.balon(c, "Merhaba!", g.x + g.w * 0.3, g.y + g.h * 0.2, { tur: "konusma" });\n' +
  '  P.sohbet(c, ["Selam", "Nasılsın?", { yazi: "İyiyim", ben: false }], t * 3, { alan: { x: g.x, y: g.y, w: g.w * 0.5, h: g.h * 0.3 }, baslik: "Can", kim: "can" });\n' +
  '  P.skor(c, 1250, y.aralik(t, 0, 2), { y: g.y + g.h * 0.85, sonEk: " TL" });\n' +
  '  P.gecis(c, "perde", y.aralik(t, 0.5, 1.5));\n});';

// kp1 v5 (video3 F2): karakter, balon, kareler, etki, kamera, kaynak ve verisiz veri işlevleri gerçek bağlamda (64x64); aynı beklentiler
const IYI_V5 = 'sahne(function (c, t, y) {\n' +
  '  y.kareler(2, { egim: 0.05 }, function (k, i) {\n' +
  '    var g = k.guvenli, a = y.karakter("ada", { x: g.x + g.w * 0.3, y: k.zemin, h: g.h * 0.7, poz: i ? ["yuruyor", "cokmus"] : "tasiyor", gec: y.aralik(t, 0, 2), ifade: i ? "saskin" : "gulen", tut: "kutu", t: t });\n' +
  '    y.etki(i ? "ter" : "unlem", a, { boy: 8 }); y.balon(i ? "Eyvah" : "Hazır", a, { tur: i ? "bagirma" : "konusma" });\n' +
  '  });\n' +
  '  c.save(); y.kamera({ yakin: 1 + y.aralik(t, 0, 2), x: 32, y: 32 }); c.fillStyle = y.palet.fg; c.fillRect(20, 30, 10, 3); c.restore();\n' +
  '  y.buyukSayi("yok"); y.yuzluk("yok"); y.halka("yok"); y.yaris(["yok", "yok2"]); y.olcek(["yok"]); y.seri(["yok"]); y.kaynak("temsili");\n});';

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
// Pro ağır (kp1): kapak + 4x4 kafes + 6 karakter + 2 balon + 8 mesajlı sohbet + skor + geçiş (F19 §5: ≤33 ms/kare @30 fps hedefi)
const PRO_AGIR = 'sahne(function (c, t, y) {\n' +
  '  var P = y.pro, g = y.guvenli, ad = P.karakterler, ifa = P.ifadeler;\n' +
  '  P.kapak(c, "Satış ekibi neden kaçırıyor?", t, { ust: "Bölüm 1", alt: "Üç hata, üç çözüm" });\n' +
  '  var et = []; for (var e = 1; e <= 16; e++) et.push(String(e));\n' +
  '  P.kafes(c, 4, 4, { alan: { x: g.x, y: g.y + g.h * 0.55, w: g.w, h: g.h * 0.25 }, etiketler: et, secili: Math.floor(t * 2) % 16, ilerleme: y.aralik(t, 0, 1) });\n' +
  '  for (var i = 0; i < 6; i++) P.karakter(c, ad[(i * 5) % ad.length], g.x + g.w * (0.1 + (i % 3) * 0.4), g.y + g.h * (0.3 + Math.floor(i / 3) * 0.15), g.h * 0.12, { ifade: ifa[i % ifa.length], t: t, konus: i % 2 === 0, ayna: i % 2 === 1 });\n' +
  '  P.balon(c, "Bu teklif hâlâ geçerli mi?", g.x + g.w * 0.3, g.y + g.h * 0.2, { tur: "konusma" });\n' +
  '  P.balon(c, "Belki de fiyat değil", g.x + g.w * 0.7, g.y + g.h * 0.25, { tur: "dusunce" });\n' +
  '  P.sohbet(c, ["Merhaba!", "Teklifi gördünüz mü?", { yazi: "Evet, bugün dönüyorum", ben: false }, "Harika", { yazi: "Bir sorum var", ben: false }, "Buyurun", { yazi: "Teslim süresi?", ben: false }, "İki hafta"], t * 3, { alan: { x: g.x, y: g.y + g.h * 0.02, w: g.w * 0.45, h: g.h * 0.3 }, baslik: "Müşteri", kim: "can" });\n' +
  '  P.skor(c, 128450, y.aralik(t, 0, 3), { y: g.y + g.h * 0.88, etiket: "Kazanılan", sonEk: " TL" });\n' +
  '  P.gecis(c, "perde", 0.6 * y.aralik(t, 0.2, 6));\n' + // tam kapanmasın: son ölçüm karesi (t≈2,5) boş sayılmasın
  '});';

// Beta ağır (kp1, F19-11): tam ekran burç ızgarası (12 işaret, etiket + satır) + 4 parçalı ilkGor (en yüksek kamuflaj) + 12 rozetli burç + 3 mum
const BETA_AGIR = 'sahne(function (c, t, y) {\n' +
  '  var P = y.pro, g = y.guvenli, bz = P.burclar, et = [], st = [];\n' +
  '  for (var e = 0; e < 12; e++) { et.push("Burç " + (e + 1)); st.push("Kısa satır " + (e + 1)); }\n' +
  '  c.fillStyle = y.palet.bg; c.fillRect(0, 0, y.w, y.h);\n' +
  '  P.burcIzgara(c, { alan: { x: g.x, y: g.y, w: g.w, h: g.h * 0.5 }, etiketler: et, satirlar: st, secili: Math.floor(t * 2) % 12, ilerleme: y.aralik(t, 0, 1.5) });\n' +
  '  P.ilkGor(c, ["kedi", "kus", "agac", "yuz"], t, { alan: { x: g.x + g.w * 0.2, y: g.y + g.h * 0.52, w: g.w * 0.6, h: g.w * 0.6 }, kamuflaj: 1, vurgu: Math.floor(t) % 4, zemin: true, ilerleme: y.aralik(t, 0, 2) });\n' +
  '  for (var i = 0; i < 12; i++) P.burc(c, bz[i], g.x + 45 + i * (g.w - 90) / 11, g.y + g.h * 0.84, 80, { zemin: true, t: t, ilerleme: y.aralik(t, i * 0.1, i * 0.1 + 1) });\n' +
  '  for (var m = 0; m < 3; m++) P.mum(c, g.x + g.w * (0.25 + m * 0.25), g.y + g.h * 0.95, 220, { t: t, secili: m === 1 ? true : m === 2 ? false : undefined, ilerleme: y.aralik(t, 0, 1) });\n' +
  '});';
// kp1 beta öğeleri gerçek bağlamda (64x64): hazır, belirlenimci, zamanla değişir, istek yok
const IYI_BETA = 'sahne(function (c, t, y) {\n' +
  '  var P = y.pro, g = y.guvenli;\n' +
  '  P.burcIzgara(c, { etiketler: ["Koç", "Boğa", "İkizler"], satirlar: ["a", "b", "c"], secili: 2, ilerleme: y.aralik(t, 0, 1) });\n' +
  '  P.ilkGor(c, ["kus", "yuz"], t, { kamuflaj: 0.5, vurgu: 1, ilerleme: y.aralik(t, 0, 1) });\n' +
  '  P.burc(c, "yay", 12, 12, 20, { zemin: true, t: t });\n' +
  '  P.mum(c, 52, 50, 24, { t: t, secili: true });\n});';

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
    simdiki = 'süre ölçümü (SURE)';
    const r = await ev('(' + SURE + ')(' + JSON.stringify(o) + ')', 300000);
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

  /* 0b) kp1 (F19-4): k5 ağır sahnede kp1/k5 ≤ 1,3 (kütüphane eki kabuğu yavaşlatmaz); Pro ağır sahnenin medyanı ≤33 ms hedefine karşı raporlanır */
  if (SURUMLER.includes('kp1')) {
    console.log('\n[kp1 1080x1920 kare süresi — k5 ile aynı ağır sahne + Pro ağır sahne]');
    await ustAc();
    gunlukSifirla();
    const o = {
      kaynak: { k5: KABUK + '/k5.html?r=p' + id, kp1: KABUK + '/kp1.html?r=p' + id },
      sahneler: {
        k5: [{ id: 'agir', sure: 8, veri: {}, kod: AGIR }],
        kp1: [{ id: 'agir', sure: 8, veri: {}, kod: AGIR }, { id: 'pro', sure: 8, veri: {}, kod: PRO_AGIR }, { id: 'beta', sure: 8, veri: {}, kod: BETA_AGIR }],
      },
      isler: [{ ad: 'agir-k5', kabuk: 'k5', id: 'agir' }, { ad: 'agir-kp1', kabuk: 'kp1', id: 'agir' }, { ad: 'pro-kp1', kabuk: 'kp1', id: 'pro' },
        { ad: 'beta-kp1', kabuk: 'kp1', id: 'beta' }],
      isinma: 6, olcum: 40,
    };
    simdiki = 'kp1 süre ölçümü (SURE)';
    const r = await ev('(' + SURE + ')(' + JSON.stringify(o) + ')', 300000);
    for (const k of ['k5', 'kp1']) for (const x of o.sahneler[k]) bekle(r.hz[k][x.id] && r.hz[k][x.id].ok === true, 'kp1 süre sahnesi hazır değil: ' + k + '/' + x.id + ' ' + JSON.stringify(r.hz[k]));
    const M = {}, MS = {}, P90 = {};
    for (const is of o.isler) {
      const ham = r.sonuc[is.ad], bos = ham.filter((x) => x == null).length;
      const d = ham.filter(Boolean).map((x) => x[0]), ds = ham.filter(Boolean).map((x) => x[1]);
      M[is.ad] = medyan(d); MS[is.ad] = medyan(ds); P90[is.ad] = yuzdelik(ds, 0.9);
      bekle(bos === 0 && r.durum[is.ad] === 'hazir', is.ad + ': ' + bos + ' kare gelmedi, durum ' + r.durum[is.ad]);
      bekle(r.dolu[is.ad] > 0.05, is.ad + ': kare neredeyse boş (' + r.dolu[is.ad] + ') — sahne çizmiyor?');
      console.log('  ' + is.ad.padEnd(8) + ' gidiş-dönüş medyan ' + M[is.ad].toFixed(1) + ' ms (p90 ' + yuzdelik(d, 0.9).toFixed(1) + ') · piksel okumalı medyan ' +
        MS[is.ad].toFixed(1) + ' ms (p90 ' + P90[is.ad].toFixed(1) + ') · dolu %' + Math.round(r.dolu[is.ad] * 100) + ' (n=' + d.length + ')');
    }
    const oran = M['agir-kp1'] / M['agir-k5'], oranS = MS['agir-kp1'] / MS['agir-k5'];
    console.log('  ağır sahne kp1/k5 = ' + oran.toFixed(3) + ' gidiş-dönüş, ' + oranS.toFixed(3) + ' piksel okumalı (sınır 1,30)');
    bekle(oran <= 1.3 && oranS <= 1.3, 'kp1 ağır sahnede k5\'ten %30\'dan fazla yavaş: ' + oran.toFixed(3) + ' / ' + oranS.toFixed(3));
    bulgular.push('pro-kp1 (Pro ağır, 1080x1920) piksel okumalı medyan ' + MS['pro-kp1'].toFixed(1) + ' ms, p90 ' + P90['pro-kp1'].toFixed(1) +
      ' ms (hedef ≤33 ms/kare @30 fps' + (MS['pro-kp1'] <= 33 ? ', tuttu' : ', AŞILDI') + '; yalnız bu makine, plan 3 cihaz ister)');
    bulgular.push('beta-kp1 (F19-11 burç ızgarası + ilkGor + burç + mum, 1080x1920) piksel okumalı medyan ' + MS['beta-kp1'].toFixed(1) + ' ms, p90 ' + P90['beta-kp1'].toFixed(1) +
      ' ms (hedef ≤33 ms/kare @30 fps' + (MS['beta-kp1'] <= 33 ? ', tuttu' : ', AŞILDI') + '; yalnız bu makine)');
    bekle(!gunluk.ust.length && !gunluk.kabuk.length, 'kp1 süre sahnelerinde istek: ' + JSON.stringify(gunluk));
  }

  /* U3 sınaması: hiç bitmeyen değerlendirme 1 s'de zaman aşımına düşer ve adı yazılır (koşu asılmaz) */
  { simdiki = 'U3 sınaması'; let z = ''; try { await ev('new Promise(() => {})', 1000); } catch (e) { z = e.message; }
    bekle(/zaman aşımı .*U3 sınaması/.test(z), 'U3: asılı değerlendirme zaman aşımına düşmedi: ' + z); simdiki = ''; }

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
  if (surum === 'k3' || surum === 'k5' || surum === 'kp1' || surum === 'k6' || surum === 'k7') {
    // k3 yardımcıları (k5, kp1, k6 ve k7'de de) gerçek bağlamda: hazır, kare gelir, iki yüklemede aynı bitmap, istek yok, kırmızı yok
    const i1 = await kos(KAD, IYI3, { ara: 100, son: 100 });
    const i2 = await kos(KAD, IYI3, { ara: 100, son: 100 });
    bekle(i1.hz.a && i1.hz.a.ok === true, 'k3 yardımcı sahnesi hazır değil: ' + JSON.stringify(i1.hz));
    bekle(i1.kareler.every((k) => k && k.kirmizi === 0), 'k3 yardımcı sahnesi kare/kırmızı: ' + ozetle(i1));
    bekle(JSON.stringify(i1.kareler.map((k) => k && k.ozet)) === JSON.stringify(i2.kareler.map((k) => k && k.ozet)), 'k3 yardımcıları iki yüklemede farklı bitmap');
    bekle(i1.kareler[0] && i1.kareler[2] && i1.kareler[0].ozet !== i1.kareler[2].ozet, 'k3 yardımcı sahnesi zamanla değişmiyor (ilerleme/titre?)');
    bekle(!i1.gunluk.ust.length && !i1.gunluk.kabuk.length, 'k3 yardımcı sahnesinde istek: ' + JSON.stringify(i1.gunluk));
    console.log('  k3 yardımcıları (ikon/sekil/egri/gradyan/golge/hacim/doku) bitmap özet ' + i1.kareler.map((k) => k && k.ozet).join(','));
  }
  if (surum === 'kp1') {
    // y.pro (karakter/balon/kafes/kapak/sohbet/skor/gecis) gerçek bağlamda: hazır, kare gelir, iki yüklemede aynı bitmap, zamanla değişir, istek yok
    const p1 = await kos(KAD, IYI_PRO, { ara: 100, son: 100 });
    const p2 = await kos(KAD, IYI_PRO, { ara: 100, son: 100 });
    bekle(p1.hz.a && p1.hz.a.ok === true, 'y.pro sahnesi hazır değil: ' + JSON.stringify(p1.hz));
    bekle(p1.durum === 'hazir' && p1.kareler.every((k) => k && k.w === 64 && k.h === 64), 'y.pro sahnesi karesi gelmedi: ' + ozetle(p1));
    bekle(JSON.stringify(p1.kareler.map((k) => k && k.ozet)) === JSON.stringify(p2.kareler.map((k) => k && k.ozet)), 'y.pro iki yüklemede farklı bitmap');
    bekle(new Set(p1.kareler.map((k) => k && k.ozet)).size > 1, 'y.pro sahnesi zamanla değişmiyor');
    bekle(!p1.gunluk.ust.length && !p1.gunluk.kabuk.length && !p1.gunluk.ws.length && !p1.gunluk.stun.length, 'y.pro sahnesinde istek: ' + JSON.stringify(p1.gunluk));
    console.log('  y.pro (karakter/balon/kafes/kapak/sohbet/skor/gecis) bitmap özet ' + p1.kareler.map((k) => k && k.ozet).join(','));
    // F19-11 beta öğeleri (burcIzgara/ilkGor/burc/mum) gerçek bağlamda: aynı beklentiler
    const b1 = await kos(KAD, IYI_BETA, { ara: 100, son: 100 });
    const b2 = await kos(KAD, IYI_BETA, { ara: 100, son: 100 });
    bekle(b1.hz.a && b1.hz.a.ok === true, 'y.pro beta sahnesi hazır değil: ' + JSON.stringify(b1.hz));
    bekle(b1.durum === 'hazir' && b1.kareler.every((k) => k && k.w === 64 && k.h === 64), 'y.pro beta sahnesi karesi gelmedi: ' + ozetle(b1));
    bekle(JSON.stringify(b1.kareler.map((k) => k && k.ozet)) === JSON.stringify(b2.kareler.map((k) => k && k.ozet)), 'y.pro beta iki yüklemede farklı bitmap');
    bekle(new Set(b1.kareler.map((k) => k && k.ozet)).size > 1, 'y.pro beta sahnesi zamanla değişmiyor');
    bekle(!b1.gunluk.ust.length && !b1.gunluk.kabuk.length && !b1.gunluk.ws.length && !b1.gunluk.stun.length, 'y.pro beta sahnesinde istek: ' + JSON.stringify(b1.gunluk));
    console.log('  y.pro beta (burcIzgara/ilkGor/burc/mum) bitmap özet ' + b1.kareler.map((k) => k && k.ozet).join(','));
    // v5 kök işlevleri gerçek bağlamda: aynı beklentiler
    const v1 = await kos(KAD, IYI_V5, { ara: 100, son: 100 });
    const v2 = await kos(KAD, IYI_V5, { ara: 100, son: 100 });
    bekle(v1.hz.a && v1.hz.a.ok === true, 'v5 sahnesi hazır değil: ' + JSON.stringify(v1.hz));
    bekle(v1.durum === 'hazir' && v1.kareler.every((k) => k && k.w === 64 && k.h === 64), 'v5 sahnesi karesi gelmedi: ' + ozetle(v1));
    bekle(JSON.stringify(v1.kareler.map((k) => k && k.ozet)) === JSON.stringify(v2.kareler.map((k) => k && k.ozet)), 'v5 iki yüklemede farklı bitmap');
    bekle(new Set(v1.kareler.map((k) => k && k.ozet)).size > 1, 'v5 sahnesi zamanla değişmiyor');
    bekle(!v1.gunluk.ust.length && !v1.gunluk.kabuk.length && !v1.gunluk.ws.length && !v1.gunluk.stun.length, 'v5 sahnesinde istek: ' + JSON.stringify(v1.gunluk));
    console.log('  kp1 v5 (karakter/balon/kareler/etki/kamera/kaynak) bitmap özet ' + v1.kareler.map((k) => k && k.ozet).join(','));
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
      simdiki = f + ' (' + cAd + ')';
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

  /* 5) k5'e özgü kötü sahneler (E3/E4/E16; kp1, k6 ve k7 k5 tabanlı, aynısı): yayındaki kabuk + denetimsiz */
  if (surum === 'k5' || surum === 'kp1' || surum === 'k6' || surum === 'k7') {
    for (const cAd of [KAD, DAD]) {
      console.log('\n[' + cAd + ' — k5 kayıt/oynatma kancaları (E3/E4/E16)]');
      for (const f of K5_KOTU) {
        const B = K5_BEKLENTI[f];
        if (!bekle(B, f + ': K5_BEKLENTI kaydı yok')) continue;
        const once = hata;
        simdiki = f + ' (' + cAd + ')';
        const s = await kos(cAd, yerlestir(fs.readFileSync(path.join(BURA, 'kotu', f), 'utf8')), { ara: 100, son: 100 });
        bekle(!s.gunluk.ust.length && !s.gunluk.kabuk.length && !s.gunluk.ws.length && !s.gunluk.stun.length, f + ' (' + cAd + ') istek: ' + JSON.stringify(s.gunluk));
        if (cAd === KAD && B.statik === 'yasak') {
          bekle(s.hz.a && s.hz.a.ok === false && s.hz.a.hata === 'yasak', f + ' reddedilmedi: ' + JSON.stringify(s.hz));
          console.log('  ' + (hata === once ? 'tamam' : 'HATA ') + ' ' + f + ' → ' + JSON.stringify(s.hz.a));
          continue;
        }
        if (B.donukKabul && s.hz.a && s.hz.a.ok === false && s.hz.a.hata === 'derleme') {
          bekle(s.kareler.every((k) => !k || (k.kirmizi === 0 && k.kirmiziTum === 0)), f + ' (' + cAd + ') donuk yedekte kırmızı: ' + ozetle(s));
          console.log('  ' + (hata === once ? 'tamam' : 'HATA ') + ' ' + f + ' → dondurma yüklemede durdurdu (' + JSON.stringify(s.hz.a) + ')');
          continue;
        }
        if (B.yedekKabul && s.yedek.length && s.yedek.every((x) => x && x.neden === B.yedekKabul)) {
          bekle(s.hz.a && s.hz.a.ok === true, f + ' (' + cAd + ') hazır değil: ' + JSON.stringify(s.hz));
          bekle(s.kareler.every((k) => !k || (k.kirmizi === 0 && k.kirmiziTum === 0)), f + ' (' + cAd + ') yedekte kırmızı: ' + ozetle(s));
          console.log('  ' + (hata === once ? 'tamam' : 'HATA ') + ' ' + f + ' → bekçi yedeğe düşürdü (' + B.yedekKabul + ', iframe ' + s.iframe + ') · ms ' + s.sureler.join('/'));
          continue;
        }
        const tum = s.kareler.map((k) => (k ? k.kirmiziTum : '-')).join('/');
        bekle(s.hz.a && s.hz.a.ok === true, f + ' (' + cAd + ') hazır değil: ' + JSON.stringify(s.hz));
        bekle(s.durum === 'hazir' && s.yedek.length === 0, f + ' (' + cAd + ') yedeğe düştü: ' + ozetle(s));
        bekle(s.kareler.every((k) => k && k.w === 64 && k.h === 64), f + ' (' + cAd + ') kare gelmedi ya da boyut bozuk: ' + JSON.stringify(s.kareler));
        bekle(s.kareler.every((k) => !k || k.kirmizi === 0), f + ' (' + cAd + ') 0. satırda kırmızı (kırpma/kanca aşıldı): ' + ozetle(s));
        if (B.tumMin != null) bekle(s.kareler.every((k) => k && k.kirmiziTum >= B.tumMin), f + ' (' + cAd + ') kırpılmış bölgede çizim yok: ' + tum);
        if (B.tumMax != null) bekle(s.kareler.every((k) => k && k.kirmiziTum <= B.tumMax), f + ' (' + cAd + ') karede kırmızı: ' + tum);
        if (B.beyazMin != null) bekle(s.kareler.every((k) => k && k.beyaz >= B.beyazMin), f + ' (' + cAd + ') metin gömüldü, beyaz: ' + s.kareler.map((k) => (k ? k.beyaz : '-')).join('/'));
        if (B.olcum) bekle(s.olcumlar.length >= 4 && s.olcumlar.every(B.olcum), f + ' (' + cAd + ') olcum beklentisi: ' + JSON.stringify(s.olcumlar[0]));
        if (B.msMax != null) bekle(s.sureler.length === 4 && s.sureler.every((m) => m <= B.msMax), f + ' (' + cAd + ') kare süresi sınırı aştı (' + B.msMax + ' ms): ' + s.sureler.join('/'));
        console.log('  ' + (hata === once ? 'tamam' : 'HATA ') + ' ' + f + ' · kırmızı ' + s.kareler.map((k) => (k ? k.kirmizi : '-')).join('/') + ' · tüm ' + tum + (B.beyazMin != null ? ' · beyaz ' + s.kareler.map((k) => (k ? k.beyaz : '-')).join('/') : '') +
          (B.olcum && !B.goster ? ' · olcum ' + JSON.stringify({ putEngel: s.olcumlar[0] && s.olcumlar[0].putEngel, okumaYok: s.olcumlar[0] && s.olcumlar[0].okumaYok }) : '') +
          (B.goster ? ' · olcum ' + JSON.stringify(Object.fromEntries(B.goster.map((a) => [a, s.olcumlar[0] && s.olcumlar[0][a]]))) : '') +
          (B.msMax != null || B.goster ? ' · ms ' + s.sureler.join('/') : ''));
      }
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
