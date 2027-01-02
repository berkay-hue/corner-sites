#!/usr/bin/env node
/* cakisma.mjs — F12-8 U6 kabul testi (E14 + E15), gerçek tarayıcıda (headless Chrome).
   guvenlik.mjs / esitlik.mjs düzeni: ebeveyn http://localhost:P1, kabuk http://127.0.0.1:P2 (_headers başlıklarıyla, EBEVEYN ebeveyn
   kökenine çevrilmiş). Host denetim alanını geçirmediği için ebeveyn sayfasında küçük bir host kurulur: sandbox="allow-scripts"
   iframe → nabiz → yukle (iframe başına tek sahne, host gibi) → hazir → {tur:'kare', denetim:1} → kabuğun denetim yanıtı.
   Girdiler: kalite koşuları (varsayılan 24,21,23; her sahne) + Berkay'ın ekranlarını (F12-8-ekran 1/3/4/5) yeniden üreten kodlar +
   bilerek çakışan 7 kod (cak-7: G4b öz-testi, OZ_BEKLE); sahne başına --t (varsayılan 12, en az 11) kare.
   GEÇTİ ölçütleri (plan §12.4; her kare): metin ∩ metin dışı (kap/zemin hariç) = 0 px; ikon–ikon ve ikon–sekil/hacim grup bitmap
   kesişimi = 0 px (ikon–sekil/hacim çiftinde biri ötekinin kutusu içindeyse kart içi ikondur, E9 gibi sayılmaz,
   ayrıca raporlanır; ikon içinde ikon sayılır); kırpılan alan eleman başına ≤ %15;
   metinSigmadi = 0; video başına atlanan ≤ 2 (F12-7e: sahne başına karelerdeki en çok (atlanan − kural), video boyunca toplanır; k5.atlanan_net ile aynı; deneme kodlarının her
   biri ayrı video sayılır). ikonYok / renkHata girdiye bağlıdır: raporlanır.
   --kabuk k6 (F12-7f): k6 kabuğu (2D-1 + onaylı 2D-2 a/b/e) denetlenir; E15 k3 ile k6 arasında, kahin hedefi k6k (M2 referansı k3k). --kabuk k7 (video3 F5) aynı düzende; hedef k7k.
   --kabuk k3: k3 davranışlı denetim çeşidi (k5 + metin maskesi, E9 kırpma/atlama, E12 yerleşim ve çözücü kapalı; k3'ün kendisi denetim
   yanıtı vermez). Bu kipte test KIRMIZI olmalıdır (testin sorunu yakaladığının kanıtı).
   E15 (--perf-yok ile atlanır): kosu-24, 1080×1920, gerçek host (aivideo-sahne-host.js) ile k3 ve k5; 1 ısınma turu + --tur (varsayılan 4)
   ölçüm turu, her karede sıra döner, t tur başına kaydırılır (host önbelleği vurulmasın). GEÇTİ: k5 p95 ≤ 1.6 × k3 p95 ve ≤ 45 ms.
   Kullanım: node apps/smc-sahne/test/cakisma.mjs [--kabuk k5|k6|k7|k3] [--kosu 24,21,23] [--t 12] [--tur 4] [--perf-yok] [--yalniz-perf]
             [--png <klasör> [--png-hepsi]] [--ayrinti] [--video ad1,ad2 (kosu-24, ekran-5 …; E14 ve --kahin)] [--k5|--k6 <yol>]
   --kahin: T1 bağımsız piksel kahini (test/kahin.mjs; k5'in olcum/kesisimPx sayaçlarına ve denetim kipine güvenmez). Aynı kare üç kez
   oynatılır: (a) son kare, (b) şeffaf zeminde yalnız metin, (c) metin hariç her şey; maske ve kap/atla kapalı. Ölçütler M1 okunurluk,
   M2 silinme (k3 kaydına göre), M3 çakışma, M4 delik; video başına GEÇTİ/KALDI. E14/E15 bu kipte koşmaz.
   Tek Chrome, tek sekme; profil klasörü bitince trash ile Çöp'e taşınır. Çıkış kodu 0 = tüm ölçütler geçti. */
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { KAH, kahinCesit, videoDegerlendir, ESIK } from './kahin.mjs';

const BURA = path.dirname(fileURLToPath(import.meta.url));
const KOK = path.resolve(BURA, '..', '..', '..');
const PUBLIC = path.resolve(BURA, '..', 'public');
const VARLIK = path.join(KOK, 'sites', 'app.socialmediacorner.co', 'assets');
const KALITE = process.env.KALITE || path.join(os.homedir(), 'smc-ai-video', 'kalite');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const arg = (ad) => { const i = process.argv.indexOf(ad); return i > 0 ? process.argv[i + 1] : null; };
const var_ = (ad) => process.argv.includes(ad);
const AYRINTI = var_('--ayrinti');
const KABUK_AD = arg('--kabuk') || 'k5';
if (!['k5', 'k6', 'k7', 'k3'].includes(KABUK_AD)) { console.log('--kabuk k5, k6, k7 ya da k3'); process.exit(2); }
const KOSULAR = (arg('--kosu') || '24,21,23').split(',').map((x) => x.trim()).filter(Boolean);
const T_SAY = Math.max(11, Number(arg('--t')) || 12);
const TUR = Math.max(1, Number(arg('--tur')) || 4);
const KAHIN = var_('--kahin');
const VIDEO = (arg('--video') || '').split(',').map((x) => x.trim()).filter(Boolean);
const PERF = !var_('--perf-yok') && KABUK_AD !== 'k3' && !KAHIN;
const DENETIM = !var_('--yalniz-perf') && !KAHIN;
const PNG = arg('--png');
const W = 1080, HH = 1920;
const KIRP_MAX = 0.15, CAKIS_ALFA = 0.5, ATLA_VIDEO = 2, P95_ORAN = 1.6, P95_MS = 45;
const uyu = (ms) => new Promise((r) => setTimeout(r, ms));
const require = createRequire(import.meta.url);
const HOST = require(path.join(VARLIK, 'aivideo-sahne-host.js'));

/* ---------- kalite koşuları ---------- */
function kosuOku(k) {
  const d = path.join(KALITE, 'kosu-' + k);
  const film = JSON.parse(fs.readFileSync(path.join(d, 'plan-film.json'), 'utf8'));
  const proje = HOST.projeYap(film, { w: W, h: HH, fps: 30 });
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
  return { film, proje, sahneler };
}

/* ---------- deneme kodları ----------
   ekran-N: F12-8-ekran/N-*.png'deki çakışmaların aynısını kuran kodlar (aynı yerleşim kalıbı: başlık üstünde kişi ikonları, kişi dairesi
   üstünde belge ikonları + ekrandan taşan sarı blok metnin altında, huni üstünde kart ikonları + "L" blok, blob/damla/bulut yığını
   üstünde daire içi ikonlar). cak-N: bilerek çakışan kodlar (her biri ayrı bir kuralı zorlar). */
const BAS = 'var W=y.w,H=y.h,P=y.palet,g=y.guvenli;c.fillStyle=P.bg;c.fillRect(0,0,W,H);var k=y.ease.out(y.aralik(t,0,1.2));';
const OM = (x) => 'sahne(function(c,t,y){' + BAS + x + '});';
const DENEME = [
  ['ekran-1', OM("y.sekil(c,'blob',W/2,H*0.40,W*0.96,H*0.42,{renk:'vurgu'});var ad=['insan','grup','ekip','musteri'];" +
    "for(var i=0;i<4;i++)y.ikon(c,ad[i],W*(0.24+0.17*i),H*(0.37+0.012*i)+H*0.03*(1-k),W*0.19,{stil:'rozet',renk:'ikincil'});" +
    "y.metin(c,'Yapay zekâ ile satışta büyüyün',{x:W/2,y:H*0.39,boyut:H/17,agirlik:'bold',renk:'vurguUstu',hiza:'center',maxGenislik:g.w*0.9,satir:2});" +
    "y.metin(c,'Verimi artırmanın 3 yolu',{x:W/2,y:H*0.74,boyut:H/30,renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  ['ekran-3', OM("y.daire(c,W*0.5,H*0.33,W*0.3,{dolgu:'ikincil'});y.ikon(c,'insan',W*0.5,H*0.33,W*0.42,{stil:'dolu',renk:'fg'});" +
    "y.ikon(c,'belge',W*0.33,H*0.29,W*0.2,{stil:'rozet',renk:'vurgu'});y.ikon(c,'rapor',W*0.67,H*0.31,W*0.2,{stil:'rozet',renk:'vurgu'});" +
    "y.kutu(c,-W*0.2+W*0.1*k,H*0.52,W*0.95,H*0.15,{r:24,dolgu:'vurgu'});y.kutu(c,W*0.55,H*0.6,W*0.7,H*0.1,{dolgu:'vurgu'});" +
    "y.metin(c,'Zamanın yarısı tekrar işlere gidiyor',{x:W*0.5,y:H*0.585,boyut:H/19,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.95,satir:2});" +
    "y.metin(c,'Raporlar elle hazırlanıyor',{x:W*0.5,y:H*0.82,boyut:H/30,renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  ['ekran-4', OM("y.ikon(c,'huni',W*0.5,H*0.36,W*0.72,{stil:'ton',renk:'ikincil'});var r=['vurgu','ikincil','fg'],a=['eposta','mesaj','telefon'];" +
    "for(var i=0;i<3;i++){y.kutu(c,W*(0.22+0.08*i),H*(0.22+0.06*i),W*0.36,H*0.1,{r:18,dolgu:r[i]});" +
    "y.ikon(c,a[i],W*(0.52+0.08*i),H*(0.22+0.06*i),W*0.14,{stil:'dolu',renk:'vurgu'});}" +
    "y.ikon(c,'hedef',W*0.62,H*0.42,W*0.2,{stil:'rozet',renk:'vurgu'});y.ikon(c,'grafik_artis',W*0.70,H*0.46,W*0.2,{stil:'rozet',renk:'ikincil'});" +
    "y.kutu(c,W*0.06,H*0.62,W*0.14,H*0.2,{dolgu:'vurgu'});y.kutu(c,W*0.06,H*0.74,W*0.8,H*0.08,{dolgu:'vurgu'});" +
    "y.metin(c,'Fırsatları yapay zekâ sıralasın',{x:W*0.5,y:H*0.70,boyut:H/20,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.92,satir:2});" +
    "y.metin(c,'En sıcak müşteri önce',{x:W*0.5,y:H*0.78,boyut:H/30,renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  ['ekran-5', OM("y.sekil(c,'blob',W*0.5,H*0.42,W*0.9,H*0.36,{renk:'ikincil'});y.sekil(c,'damla',W*0.35,H*0.35,W*0.4,H*0.3,{renk:'vurgu'});" +
    "y.sekil(c,'bulut',W*0.62,H*0.3,W*0.6,H*0.2,{renk:'soluk'});y.hacim(c,'blob',W*0.5,H*0.5,W*0.5,H*0.2,{renk:'vurgu'});" +
    "var a=['ampul','roket','kupa'];for(var i=0;i<3;i++){y.daire(c,W*(0.3+0.2*i),H*0.42,W*0.1,{dolgu:'fg'});y.ikon(c,a[i],W*(0.3+0.2*i)+W*0.06,H*0.42,W*0.16,{stil:'dolu',renk:'vurgu'});}" +
    "y.metin(c,'Fikirden sonuca',{x:W*0.5,y:H*0.44,boyut:H/16,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});" +
    "y.metin(c,'Üç adımda verim',{x:W*0.5,y:H*0.72,boyut:H/28,renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  /* cak-1: aynı yere iki ikon (tam örtüşme → sonraki atlanır) + kısmi örtüşen üçüncü (kırpılır) */
  ['cak-1', OM("y.ikon(c,'roket',W*0.5,H*0.35,W*0.4,{stil:'dolu',renk:'vurgu'});y.ikon(c,'ampul',W*0.52,H*0.36,W*0.38,{stil:'dolu',renk:'ikincil'});" +
    "y.ikon(c,'kupa',W*0.5+W*0.37,H*0.35,W*0.4,{stil:'dolu',renk:'fg'});" +
    "y.metin(c,'İkon ikon üstünde',{x:W*0.5,y:H*0.62,boyut:H/22,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  /* cak-2: hareketli ikon sekil ve hacim üstünden geçer (kareden kareye değişen örtüşme) */
  ['cak-2', OM("y.sekil(c,'squircle',W*0.3,H*0.4,W*0.35,W*0.35,{renk:'ikincil'});y.hacim(c,'daire',W*0.7,H*0.4,W*0.3,W*0.3,{renk:'vurgu'});" +
    "var x=W*(0.1+0.8*y.aralik(t,0,2.5));y.ikon(c,'gonder',x,H*0.4+W*0.12,W*0.22,{stil:'dolu',renk:'fg'});" +
    "y.metin(c,'Hareketli çakışma',{x:W*0.5,y:H*0.7,boyut:H/22,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  /* cak-3: metin üstüne dolgu, çizgi, gölgeli kutu, ham yol ve ekrandan taşan dikdörtgen (metin bölgesine hiçbir şey girmemeli) */
  ['cak-3', OM("c.fillStyle=P.vurgu;c.fillRect(-W*0.2,H*0.44,W*1.4,H*0.06);c.strokeStyle=P.fg;c.lineWidth=14;c.beginPath();c.moveTo(0,H*0.40);" +
    "c.lineTo(W,H*0.52);c.stroke();c.save();c.shadowColor='rgba(0,0,0,0.5)';c.shadowBlur=30;y.kutu(c,W*0.3,H*0.45,W*0.4,H*0.08,{r:12,dolgu:'ikincil'});c.restore();" +
    "y.daire(c,W*0.5,H*0.47,W*0.12,{cizgi:'fg',kalinlik:10});" +
    "y.metin(c,'Metnin üstüne hiçbir şey',{x:W*0.5,y:H*0.47,boyut:H/18,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.95,satir:2});")],
  /* cak-4: aynı yere iki metin + arkasında ikonlar (E12 yerleşim + metin maskesi) */
  ['cak-4', OM("y.ikon(c,'takvim',W*0.3,H*0.4,W*0.3,{stil:'dolu',renk:'vurgu'});y.ikon(c,'saat',W*0.7,H*0.4,W*0.3,{stil:'dolu',renk:'ikincil'});" +
    "y.metin(c,'Birinci başlık',{x:W*0.5,y:H*0.4,boyut:H/18,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});" +
    "y.metin(c,'İkinci başlık aynı yerde',{x:W*0.5,y:H*0.41,boyut:H/22,renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:2});")],
  /* cak-5: yedi ikon (en çok 6 kuralı) + iki yumuşak şekil (en çok 1 kuralı) + üst üste dizilmiş ikon sırası */
  ['cak-5', OM("y.sekil(c,'blob',W*0.5,H*0.3,W*0.8,H*0.2,{renk:'ikincil'});y.sekil(c,'bulut',W*0.5,H*0.32,W*0.6,H*0.15,{renk:'soluk'});" +
    "var a=['kalp','bildirim','kilit','kalkan','elmas','hediye','etiket'];for(var i=0;i<7;i++)y.ikon(c,a[i],W*(0.12+0.11*i),H*0.55,W*0.14,{stil:'dolu',renk:'vurgu'});" +
    "y.metin(c,'Kalabalık sahne',{x:W*0.5,y:H*0.56,boyut:H/24,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  /* cak-6: kap muafiyeti (metin kendi kartında) + kartı aşan ikon + dönüşümlü (döndürülmüş) şekil metin üstünde */
  ['cak-6', OM("y.kutu(c,W*0.1,H*0.3,W*0.8,H*0.16,{r:30,dolgu:'ikincil'});y.ikon(c,'onay',W*0.85,H*0.3,W*0.2,{stil:'rozet',renk:'vurgu'});" +
    "c.save();c.translate(W*0.5,H*0.38);c.rotate(0.4+t*0.3);y.sekil(c,'yildiz',0,0,W*0.25,W*0.25,{renk:'vurgu'});c.restore();" +
    "y.metin(c,'Kartın içindeki metin',{x:W*0.5,y:H*0.38,boyut:H/22,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:W*0.7,satir:2});" +
    "y.metin(c,'Kartın dışındaki metin',{x:W*0.5,y:H*0.6,boyut:H/26,renk:'fg',hiza:'center',maxGenislik:g.w*0.9,satir:1});")],
  /* cak-7 (F12-7e 2C-1): G4b — en büyük öğe (squircle) başka yerde; metnin tam üstüne gruplanmamış ham yol dolgusu (y. çağrısı değil).
     k5 G4b bu dolguyu atlar: grup dışı atlama 1, kural 0 (ikon yok) beklenir (OZ_BEKLE). */
  ['cak-7', OM("y.sekil(c,'squircle',W*0.5,H*0.22,W*0.8,H*0.3,{renk:'ikincil'});" +
    "c.fillStyle=P.vurgu;c.beginPath();c.moveTo(W*0.38,H*0.555);c.lineTo(W*0.62,H*0.555);c.lineTo(W*0.62,H*0.595);c.lineTo(W*0.38,H*0.595);c.fill();" +
    "y.metin(c,'Ham yol metnin üstünde',{x:W*0.5,y:H*0.575,boyut:H/18,agirlik:'bold',renk:'fg',hiza:'center',maxGenislik:g.w*0.95,satir:1});")]
];
/* öz-test beklentileri (--kabuk k5 ve k6): sahne başına en çok sütun değerleri (tam eşit); enAz: en az bu kadar (kaydır/ölçek,
   kural zorlanıyor mu). F12-7f inceleme 2: cak-1..6 da kilitlendi (19.12 k5 = k6 ölçümü, --t 12); her kod beklenen kuralı zorlamalı. */
const OZ_BEKLE = {
  'cak-1': { grupAtla: 1, kural: 0, grupDisi: 0, net: 1, enAz: { olcek: 1 } },
  'cak-2': { grupAtla: 1, kural: 0, grupDisi: 0, net: 1 },
  'cak-3': { grupAtla: 0, kural: 0, grupDisi: 0, net: 0, enAz: { kaydir: 1 } },
  'cak-4': { grupAtla: 0, kural: 0, grupDisi: 0, net: 0, enAz: { kaydir: 1 } },
  'cak-5': { grupAtla: 0, kural: 1, grupDisi: 0, net: 0, enAz: { kaydir: 1 } },
  'cak-6': { grupAtla: 1, kural: 0, grupDisi: 0, net: 1, enAz: { kaydir: 1 } },
  'cak-7': { grupAtla: 0, kural: 0, grupDisi: 1, net: 1 }
};
/* F12-7f inceleme 2: α muafiyeti eşiği kabuğun bildirdiği değerden değil, buradan gelir (k6 K6_ALFA_ESIK ile aynı); yalnız --kabuk k6 ve k7 */
const ALFA_ESIK_K6 = 0.1;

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
function degis(K, a, b, ad) { if (K.split(a).length !== 2) throw new Error(ad + ': "' + a + '" tam bir kez bulunmalı'); return K.replace(a, b); }
for (const ad of ['k3', 'k5', 'k6', 'k7']) {
  /* --k5 <yol>: kahin kanıtı için eski/başka k5 kopyasıyla koşu (k3d/k5k de ondan türetilir); --k6 <yol> aynı biçimde (bayrak ayrıştırma) */
  const K = fs.readFileSync(ad !== 'k3' && arg('--' + ad) ? arg('--' + ad) : path.join(PUBLIC, ad + '.html'), 'utf8');
  if (!EBEVEYN_SATIR.test(K)) throw new Error(ad + '.html: EBEVEYN satırı yok');
  cesit[ad + '.html'] = K.replace(EBEVEYN_SATIR, 'var EBEVEYN = "' + UST + '"');
}
{
  /* k3 davranışlı denetim çeşidi: kayıt + oynatma + denetim aynı, düzeltmeler kapalı (maske, E9, E12, çözücü) */
  let K = cesit['k5.html'];
  K = degis(K, 'MASKE_AC = true', 'MASKE_AC = false', 'k3d');
  K = degis(K, 'OFS_AC = true', 'OFS_AC = false', 'k3d');
  K = degis(K, 'if (R.length) {', 'if (false && R.length) {', 'k3d');
  K = degis(K, 'if (!bosMu(b, P, null)) {', 'if (false) {', 'k3d');
  /* T1: k3'te yok olan kayıt düzeyi atlama kuralı (en çok 6 ikon) da kapatılır; M2 referansı gerçek k3'e yaklaşır (D1: yumuşak şekil tavanı yok) */
  K = degis(K, 'if (++kSay.ikon > 6) {', 'if (++kSay.ikon > 1e9) {', 'k3d');
  cesit['k3d.html'] = K;
  /* T1 kahin çeşitleri: aynı kayıt üstüne bağımsız piksel çizici (yalnız testte servis edilir) */
  cesit['k5k.html'] = kahinCesit(cesit['k5.html'], degis, 'k5k');
  cesit['k3k.html'] = kahinCesit(cesit['k3d.html'], degis, 'k3k');
  /* F12-7f: k6 (2D-1 + onaylı 2D-2) kahin çeşidi; M2 referansı yine k3k */
  cesit['k6k.html'] = kahinCesit(cesit['k6.html'], degis, 'k6k');
  /* video3 F5: k7 = k6 + işaretli çizimler; kayıtlı (işaretsiz) sahnelerde k6 ile aynı denetimden geçer */
  cesit['k7k.html'] = kahinCesit(cesit['k7.html'], degis, 'k7k');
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
const profil = fs.mkdtempSync(path.join(process.env.TMPDIR || os.tmpdir(), 'smc-sahne-cakis-'));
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

/* Ebeveyn içinde küçük host: sahne başına bir iframe; her kare denetim:1 ile istenir; yanıttan yalnız özet döner (ImageData dönmez). */
const DEN = String(async function den(o) {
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
        const p = al(30000);
        el.contentWindow.postMessage({ v: 1, tur: 'kare', n: j + 1, id: s.id, t, w: o.W, h: o.H, denetim: 1 }, '*');
        const d = await p;
        const k = { t };
        if (d.zaman || d.hata || !d.bmp) { k.hata = d.zaman ? 'zaman' : (d.hata || 'bmp yok'); kayit.kareler.push(k); continue; }
        const ol = d.olcum || {};
        k.olcum = { atlanan: ol.atlanan | 0, kural: ol.kural | 0, ikonYok: ol.ikonYok | 0, ikonAd: ol.ikonAd || [], renkHata: ol.renkHata | 0, renkYok: ol.renkYok | 0,
          metinSigmadi: ol.metinSigmadi | 0, kaydirilan: ol.kaydirilan | 0, olceklenen: ol.olceklenen | 0, metin: ol.metin | 0, eleman: ol.eleman | 0 };
        /* F12-7f (k6 2D-1): mantıksal öğe sayacı yalnız bilgi; karar atlanan − kural ile kalır */
        if (ol.atlanan_oge != null) k.olcum.atlanan_oge = ol.atlanan_oge | 0;
        const D = d.denetim;
        if (!D || !D.sayim) k.hata = 'denetim yok';
        else {
          k.sayim = D.sayim;
          const G = {}; for (const g of D.gruplar || []) G[g.id] = g;
          k.gruplar = (D.gruplar || []).filter((g) => g.tur === 'ikon' || g.tur === 'sekil' || g.tur === 'hacim')
            .map((g) => ({ id: g.id, tur: g.tur, atla: g.atla | 0, kirp: g.kirp || 0, b: g.b }));
          k.gk = (D.grupKesisim || []).filter((x) => x.px > 0).map((x) => ({ a: x.a, b: x.b, aTur: x.aTur, bTur: x.bTur, px: x.px, ba: G[x.a] && G[x.a].b, bb: G[x.b] && G[x.b].b, aAd: G[x.a] && G[x.a].ad, aAl: G[x.a] && G[x.a].al,
            bAl: G[x.b] && G[x.b].al, bga: G[x.a] && G[x.a].bg, bgb: G[x.b] && G[x.b].bg, alfaEsik: D.alfaEsik }));
          k.blok = (D.bloklar || []).length; k.blokAt = (D.bloklar || []).filter((x) => x.at).length;
        }
        if (o.png && png.length < 40 && (k.hata || (k.sayim && k.sayim.kesisimPx) || (k.gk && k.gk.length) || o.hepsiPng)) {
          const cv = document.createElement('canvas'); cv.width = o.W; cv.height = o.H;
          const c = cv.getContext('2d'); c.drawImage(d.bmp, 0, 0);
          if (D && D.metin && D.disi) {
            /* kırmızı: metin ∩ metin dışı (kap/zemin dahil katman 2; tanı için) */
            const m = D.metin.data, x = D.disi.data, im = c.getImageData(0, 0, o.W, o.H), q = im.data;
            for (let i = 3; i < m.length; i += 4) if (m[i] && x[i]) { q[i - 3] = 255; q[i - 2] = 0; q[i - 1] = 0; q[i] = 255; }
            c.putImageData(im, 0, 0);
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

/* E15: gerçek host ile k3 ve k5; tur 0 ısınma; t tur başına kaydırılır */
const PERFK = String(async function perf(o) {
  const H = {};
  for (const ad of o.adlar) { H[ad] = window.SmcAvSahne.olustur({ kaynak: o.kaynak[ad] }); await H[ad].ac({ proje: o.proje }); await H[ad].yukle(o.sahneler); }
  const tuv = {}; for (const ad of o.adlar) { const cv = document.createElement('canvas'); cv.width = o.W; cv.height = o.H; tuv[ad] = cv.getContext('2d', { willReadFrequently: true }); }
  const sure = {}; for (const ad of o.adlar) sure[ad] = [];
  let sira = 0, bos = 0;
  for (let r = 0; r <= o.tur; r++) {
    for (const s of o.sahneler) {
      for (let j = 0; j < o.tSay; j++) {
        const t = +(s.sure * (j / (o.tSay - 1)) * 0.97 + r * 0.0137).toFixed(4);
        const ad2 = o.adlar.slice(); if (sira++ % 2) ad2.reverse();
        for (const ad of ad2) {
          const z = performance.now();
          let b = null;
          try { b = await H[ad].kare(s.id, t, o.W, o.H); } catch (e) { b = null; }
          if (b) { tuv[ad].drawImage(b, 0, 0); tuv[ad].getImageData(540, 960, 1, 1); }
          const ms = performance.now() - z;
          if (!b) bos++;
          sure[ad].push({ r, s: s.id, j, ms: b ? ms : null });
        }
      }
    }
  }
  for (const ad of o.adlar) H[ad].kapat();
  return { sure, bos };
});

const medyan = (a) => { const s = a.filter((x) => x != null).sort((p, q) => p - q); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : NaN; };
const yuzdelik = (a, p) => { const s = a.filter((x) => x != null).sort((m, n) => m - n); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : NaN; };
const icinde = (a, b) => a && b && a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3];
const kucult = (b) => b && [b[0] + 1, b[1] + 1, b[2] - 1, b[3] - 1];
const alan = (b) => b ? Math.max(0, b[2] - b[0]) * Math.max(0, b[3] - b[1]) : 0;

let cikis = 0;
try {
  let ver = null;
  for (let i = 0; i < 60 && !ver; i++) { try { ver = await (await fetch('http://127.0.0.1:' + PORT + '/json/version')).json(); } catch (e) { await uyu(200); } }
  if (!ver) throw new Error('Chrome başlamadı');
  const t0 = await (await fetch('http://127.0.0.1:' + PORT + '/json/new?about:blank', { method: 'PUT' })).json();
  ws = new WebSocket(t0.webSocketDebuggerUrl);
  await new Promise((r, j) => { ws.addEventListener('open', r); ws.addEventListener('error', j); });
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && bek.has(m.id)) { bek.get(m.id)(m); bek.delete(m.id); } });
  await cmd('Page.enable'); await cmd('Runtime.enable');
  for (const x of await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json()) {
    if (x.type === 'page' && x.id !== t0.id) await fetch('http://127.0.0.1:' + PORT + '/json/close/' + x.id);
  }
  const kosular = KOSULAR.map((k) => ({ k, ...kosuOku(k) }));
  const DEN_AD = KABUK_AD === 'k3' ? 'k3d' : KABUK_AD;
  console.log('Chrome ' + ver.Browser + ' · kabuk ' + KABUK_AD + (KABUK_AD === 'k3' ? ' (k3d: k5 kaydı, düzeltmeler kapalı; KIRMIZI beklenir)' : '') +
    ' · kosular ' + KOSULAR.join(',') + ' + ' + DENEME.length + ' deneme kodu · sahne başına ' + T_SAY + ' kare · ' + W + '×' + HH);

  if (DENETIM) {
    /* videolar: her kosu bir video; her deneme kodu ayrı video (proje: ilk kosunun projesi, veri: ilk sahnesinin verisi) */
    const ref = kosular[0];
    const videolar = kosular.map((x) => ({ ad: 'kosu-' + x.k, proje: x.proje, sahneler: x.sahneler }));
    for (const [ad, kod] of DENEME) {
      if (Buffer.byteLength(kod) > 6144) throw new Error(ad + ': kod 6 KB bütçesini aşıyor');
      videolar.push({ ad, proje: ref.proje, sahneler: [{ id: ad, sure: 4, veri: ref.sahneler[0].veri, kod }] });
    }
    if (VIDEO.length) for (let i = videolar.length - 1; i >= 0; i--) if (!VIDEO.includes(videolar[i].ad)) videolar.splice(i, 1);
    const top = { kare: 0, kesisim: 0, gk: 0, icerik: 0, kirp: 0, sigma: 0, hata: 0, ikonYok: 0, renkHata: 0, renkYok: 0, atlanan: 0, kaldiVideo: 0, kaldiSahne: 0 };
    const kotuSatir = [];
    const sut = {};
    for (const v of videolar) {
      await ustAc();
      const o = { kaynak: KABUK + '/' + DEN_AD + '.html?r=' + id, proje: v.proje, sahneler: v.sahneler, tSay: T_SAY, W, H: HH, png: !!PNG, hepsiPng: var_('--png-hepsi') };
      const r = await ev('(' + DEN + ')(' + JSON.stringify(o) + ')');
      if (PNG) { fs.mkdirSync(PNG, { recursive: true }); for (const p of r.png) fs.writeFileSync(path.join(PNG, KABUK_AD + '-' + p.ad + '.png'), Buffer.from(p.url.split(',')[1], 'base64')); }
      let videoAtla = 0, videoKural = 0, videoGrupDisi = 0, videoKaldi = false, videoHam = 0, videoOge = 0, ogeVideo = false;
      const satirlar = [];
      const YUMUSAK_AD = new Set(['blob', 'damla', 'bulut']);
      for (const s of r.sonuc) {
        const K = s.kareler;
        const hatali = K.filter((x) => x.hata);
        const kes = K.reduce((a, x) => a + (x.sayim ? x.sayim.kesisimPx : 0), 0);
        let gkPx = 0, icPx = 0, alfaPx = 0, kirpEn = 0, kirpKotu = 0;
        const gkOrnek = [];
        for (const x of K) {
          for (const p of x.gk || []) {
            /* içerik muafiyeti yalnız İKON bir sekil/hacmin İÇİNDEYSE (kart içi ikon, E9); ikonun kutusundaki şekil ve ikon içinde ikon (ekran 4) sayılır (G6) */
            const ikA = p.aTur === 'ikon', ikB = p.bTur === 'ikon';
            /* F12-7f (k6 2D-2b, E9 ile aynı): kabuk gölgesiz kutuyu (bg) verdiyse içteki ikon gölgesiz, kapsayan şekil gölgeli kutuyla sınanır */
            if (ikA !== ikB && (ikA ? icinde(kucult(p.bga || p.ba), kucult(p.bb)) : icinde(kucult(p.bgb || p.bb), kucult(p.ba)))) { icPx += p.px; continue; }
            /* F12-7f (k6 2D-2a): kabuk α eşiği verdiyse α ≤ eşik grubun (neredeyse görünmez) çakışması kusur değildir */
            /* inceleme 2: eşik bu dosyanın sabiti; kabuk farklı eşik bildirirse muafiyet yok (çakışma sayılır); muaf pikseller ayrı sütunda */
            if ((KABUK_AD === 'k6' || KABUK_AD === 'k7') && p.alfaEsik === ALFA_ESIK_K6 && ((typeof p.aAl === 'number' && p.aAl <= ALFA_ESIK_K6) || (typeof p.bAl === 'number' && p.bAl <= ALFA_ESIK_K6))) { icPx += p.px; alfaPx += p.px; continue; }
            /* D1 (k5 E9 ile aynı): önce çizilmiş yumuşak zemin şekli (blob/damla/bulut) üstündeki ikon içeriktir (Berkay onay listesinde) */
            if (!ikA && ikB && YUMUSAK_AD.has(p.aAd)) { icPx += p.px; continue; }
            /* F12-7 (k5 CAKIS_ALFA ile aynı): önce çizilmiş yarı saydam (α ≤ 0,5) şekil/hacim üstündeki ikon dekor zemin üstündedir */
            if (!ikA && ikB && typeof p.aAl === 'number' && p.aAl <= CAKIS_ALFA) { icPx += p.px; continue; }
            gkPx += p.px; if (gkOrnek.length < 3) gkOrnek.push('t=' + x.t + ' ' + p.aTur + '#' + p.a + '×' + p.bTur + '#' + p.b + '=' + p.px + 'px' + (AYRINTI ? ' α' + p.aAl + '/' + p.bAl : ''));
          }
          for (const g of x.gruplar || []) {
            if (g.atla) continue;
            const o2 = alan(g.b) > 0 ? g.kirp / alan(g.b) : 0;
            if (o2 > kirpEn) kirpEn = o2;
            if (o2 > KIRP_MAX) kirpKotu++;
          }
        }
        const ol = K.filter((x) => x.olcum).map((x) => x.olcum);
        const enCok = (f) => Math.max(0, ...ol.map((x) => x[f]));
        /* F12-7e 2C-1: sütunlar önce kare içinde hesaplanır, sonra sahne başına en çok alınır (kareler karışmaz).
           kural = gerçek olcum.kural (ikon>6); grupAtla = atla=1 grup sayısı (E9/G4); grupDisi = atlanan − kural − grupAtla
           (grup dışı atlama: G4b ham yol, G4 daire-halka); net = atlanan − kural (video kararı, k5.atlanan_net ile aynı). */
        const kareSut = K.filter((x) => x.olcum).map((x) => {
          const kural = x.olcum.kural | 0, grupAtla = (x.gruplar || []).filter((g) => g.atla).length;
          return { kural, grupAtla, grupDisi: Math.max(0, x.olcum.atlanan - kural - grupAtla), net: Math.max(0, x.olcum.atlanan - kural),
            oge: x.olcum.atlanan_oge == null ? -1 : x.olcum.atlanan_oge };
        });
        const enCokK = (f) => Math.max(0, ...kareSut.map((x) => x[f]));
        const kuralEn = enCokK('kural'), grupAtlaEn = enCokK('grupAtla'), grupDisiEn = enCokK('grupDisi'), netEn = enCokK('net');
        const ogeVar = kareSut.some((x) => x.oge >= 0), ogeEn = ogeVar ? enCokK('oge') : 0, atlEn = enCok('atlanan');
        const sigma = enCok('metinSigmadi'), iy = enCok('ikonYok'), rh = enCok('renkHata'), ry = enCok('renkYok');
        const ikonAd = [...new Set(ol.flatMap((x) => x.ikonAd))];
        videoAtla += netEn; videoKural += kuralEn; videoGrupDisi += grupDisiEn; videoHam += atlEn; if (ogeVar) { videoOge += ogeEn; ogeVideo = true; }
        sut[s.id] = { kural: kuralEn, grupAtla: grupAtlaEn, grupDisi: grupDisiEn, net: netEn, kaydir: enCok('kaydirilan'), olcek: enCok('olceklenen'), oge: ogeVar ? ogeEn : -1 };
        const gecti = s.hazir === 'ok' && K.length >= 11 && !hatali.length && kes === 0 && gkPx === 0 && !kirpKotu && sigma === 0;
        if (!gecti) { videoKaldi = true; top.kaldiSahne++; }
        top.kare += K.length; top.kesisim += kes; top.gk += gkPx; top.icerik += icPx; top.kirp += kirpKotu; top.sigma += sigma; top.hata += hatali.length;
        top.ikonYok += iy; top.renkHata += rh; top.renkYok += ry;
        const kesKare = K.filter((x) => x.sayim && x.sayim.kesisimPx).map((x) => 't=' + x.t + ':' + x.sayim.kesisimPx);
        satirlar.push('  ' + (gecti ? 'GEÇTİ' : 'KALDI') + ' ' + s.id.padEnd(9) + ' n=' + K.length + (hatali.length ? ' hata=' + hatali.length + '(' + hatali[0].hata + ')' : '') +
          (s.hazir !== 'ok' ? ' hazır=' + s.hazir : '') + ' metin∩dışı=' + kes + 'px ikon-çakışma=' + gkPx + 'px (içerik ' + icPx + 'px' + (alfaPx ? ', α≤' + ALFA_ESIK_K6 + ' ' + alfaPx + 'px' : '') + ') kırpEn=%' +
          (kirpEn * 100).toFixed(1) + (kirpKotu ? ' kırp>%15=' + kirpKotu : '') + ' atlanan(grup)≤' + grupAtlaEn + ' kural (ikon>6)≤' + kuralEn +
          ' grup dışı (G4b ham yol / G4 daire-halka)≤' + grupDisiEn + ' net(atlanan−kural)≤' + netEn + (ogeVar ? ' öğe≤' + ogeEn : '') + ' sığmadı≤' + sigma +
          ' ikonYok≤' + iy + (ikonAd.length ? '[' + ikonAd.join(',') + ']' : '') + ' renkHata≤' + rh + ' renkYok≤' + ry +
          ' kaydır≤' + enCok('kaydirilan') + ' ölçek≤' + enCok('olceklenen'));
        if ((!gecti || AYRINTI) && kesKare.length) satirlar.push('      metin∩dışı kareler: ' + kesKare.slice(0, 8).join(' '));
        if ((!gecti || AYRINTI) && gkOrnek.length) satirlar.push('      ikon çakışması: ' + gkOrnek.join(' | '));
      }
      if (videoAtla > ATLA_VIDEO) videoKaldi = true;
      if (videoKaldi) top.kaldiVideo++;
      top.atlanan = Math.max(top.atlanan, videoAtla);
      console.log('\n[' + v.ad + '] ' + (videoKaldi ? 'KALDI' : 'GEÇTİ') + ' · ' + v.sahneler.length + ' sahne · video atlanan Σ sahne en çok (atlanan − kural) ' + videoAtla + (videoAtla > ATLA_VIDEO ? ' > ' + ATLA_VIDEO : '') +
        ' · kural (ikon>6) ' + videoKural + ' · grup dışı (G4b ham yol / G4 daire-halka) ' + videoGrupDisi +
        ' · ham Σ atlanan ' + videoHam + (ogeVideo ? ' · Σ atlanan_oge ' + videoOge : ''));
      for (const x of satirlar) console.log(x);
      if (videoKaldi) kotuSatir.push(v.ad);
    }
    /* öz-test (F12-7e 2C-1): deneme kodlarında beklenen sütunlar (sahne başına en çok) */
    if (KABUK_AD !== 'k3') {
      for (const [ad, bek] of Object.entries(OZ_BEKLE)) {
        if (VIDEO.length && !VIDEO.includes(ad)) continue;
        const g = sut[ad];
        const hata = !g ? ['sonuç yok'] : Object.keys(bek).filter((f) => f !== 'enAz' && g[f] !== bek[f]).map((f) => f + ' ' + g[f] + ' ≠ ' + bek[f])
          .concat(Object.entries(bek.enAz || {}).filter(([f, n]) => !(g[f] >= n)).map(([f, n]) => f + ' ' + g[f] + ' < ' + n));
        console.log('  öz-test ' + ad + ': ' + (hata.length ? 'KALDI (' + hata.join(', ') + ')' : 'GEÇTİ ' + JSON.stringify(bek)));
        if (hata.length) top.ozKaldi = (top.ozKaldi || 0) + 1;
      }
    }
    console.log('\n[E14 özet · ' + KABUK_AD + '] ' + videolar.length + ' video, ' + top.kare + ' kare · metin∩dışı ' + top.kesisim + 'px · ikon çakışması ' + top.gk +
      'px (içerik muaf ' + top.icerik + 'px) · kırp>%15 ' + top.kirp + ' · sığmadı ' + top.sigma + ' · hata ' + top.hata + ' · en çok video atlanan ' + top.atlanan +
      ' · rapor: ikonYok ' + top.ikonYok + ' renkHata ' + top.renkHata + ' renkYok ' + top.renkYok);
    if (top.ozKaldi) { console.log('  ÖZ-TEST KALDI: ' + top.ozKaldi); cikis = 1; }
    if (top.kaldiVideo) {
      console.log('  KALDI: ' + top.kaldiVideo + ' video (' + kotuSatir.join(', ') + '), ' + top.kaldiSahne + ' sahne' + (KABUK_AD === 'k3' ? ' — beklenen: k3 davranışında test kırmızı' : ''));
      cikis = 1;
    } else {
      console.log('  GEÇTİ: tüm videolar' + (KABUK_AD === 'k3' ? ' — BEKLENMEDİK: k3 davranışında test yeşil kaldı (test sorunu yakalamıyor)' : ''));
    }
  }

  if (KAHIN) {
    /* T1: her video hedef kabukta (k5k ya da k3k) ölçülür; M2 için referans k3k (k5 kaydı, düzeltmeler kapalı = k3 davranışı) */
    const ref0 = kosular[0];
    const videolar = kosular.map((x) => ({ ad: 'kosu-' + x.k, proje: x.proje, sahneler: x.sahneler }));
    for (const [ad, kod] of DENEME) videolar.push({ ad, proje: ref0.proje, sahneler: [{ id: ad, sure: 4, veri: ref0.sahneler[0].veri, kod }] });
    if (VIDEO.length) for (let i = videolar.length - 1; i >= 0; i--) if (!VIDEO.includes(videolar[i].ad)) videolar.splice(i, 1);
    const kos = async (ad, v, png) => {
      await ustAc();
      const o = { kaynak: KABUK + '/' + ad + '.html?r=' + id, proje: v.proje, sahneler: v.sahneler, tSay: T_SAY, W, H: HH, png, hepsiPng: var_('--png-hepsi'), esik: ESIK };
      return ev('(' + KAH + ')(' + JSON.stringify(o) + ')');
    };
    const hedefAd = KABUK_AD + 'k';
    const kalan = [], ozet = { m1: 0, m2: 0, m3: 0, m4: 0, hata: 0, m4Muaf: 0, m2Buyuk: 0, ikonSinir: 0 }, ozT8 = { sil: 0, sert: 0, yum: 0, gecis: 0, tek: 0 };
    for (const v of videolar) {
      const ref = await kos('k3k', v, !!PNG && KABUK_AD === 'k3');
      const hed = KABUK_AD === 'k3' ? ref : await kos(hedefAd, v, !!PNG);
      if (PNG) { fs.mkdirSync(PNG, { recursive: true }); for (const p of hed.png) fs.writeFileSync(path.join(PNG, 'kahin-' + KABUK_AD + '-' + p.ad + '.png'), Buffer.from(p.url.split(',')[1], 'base64')); }
      const R = videoDegerlendir(hed.sonuc, ref.sonuc);
      for (const k of ['m1', 'm2', 'm3', 'm4', 'hata', 'm4Muaf', 'm2Buyuk', 'ikonSinir']) ozet[k] += R[k];
      for (const k in ozT8) ozT8[k] += R.t8[k];
      const kSahne = R.sahne.filter((S) => S.kaldi).map((S) => S.id);
      if (R.kaldi) kalan.push(v.ad);
      console.log('\n[kahin ' + v.ad + '] ' + (R.kaldi ? 'KALDI' : 'GEÇTİ') + ' · M1 ' + R.m1 + ' · M2 silinen ' + R.m2 + (R.m2 > ESIK.M2_VIDEO ? ' > ' + ESIK.M2_VIDEO : '') +
        ' · M2 en büyük silindi ' + R.m2Buyuk + ' · M3 ' + R.m3 + ' · M4 ' + R.m4 + ' (silik muaf ' + R.m4Muaf + ')' + (R.ikonSinir ? ' · ikon_sinir ' + R.ikonSinir + (R.ikonSinirBuyuk ? ' (en büyük ' + R.ikonSinirBuyuk + ')' : '') : '') +
        ' · T8 kare-silme ' + R.t8.sil + ' (sert ' + R.t8.sert + ', yumuşak ' + R.t8.yum + ') geçiş ' + R.t8.gecis + ' (tek kare ' + R.t8.tek + ')' +
        (R.hata ? ' · hata ' + R.hata : '') + (kSahne.length && v.sahneler.length > 1 ? ' · kalan sahneler ' + kSahne.join(',') : ''));
      for (const S of R.sahne) {
        if (!S.kaldi && !S.silinen.length && !S.tavan8b.length && !S.m4Muaf && !S.t8.sil && !S.t8.gecis && !AYRINTI) continue;
        console.log('  ' + (S.kaldi ? 'KALDI' : 'GEÇTİ') + ' ' + S.id.padEnd(9) + ' n=' + S.n + ' ölçülen blok-kare=' + S.olcBlok + ' M1=' + S.m1 + ' M3=' + S.m3 + ' M4=' + S.m4 +
          ' M4silikMuaf=' + S.m4Muaf + ' silinen=' + S.silinen.length + ' enBüyükSilindi=' + S.m2Buyuk +
          ' T8[sil=' + S.t8.sil + ' sert=' + S.t8.sert + ' yum=' + S.t8.yum + ' geçiş=' + S.t8.gecis + ' tek=' + S.t8.tek + ']' +
          (S.hata ? ' hata=' + S.hata : '') + (S.hazir !== 'ok' ? ' hazır=' + S.hazir : ''));
        for (const x of S.ornek) console.log('      ' + x);
        for (const x of S.muafOrnek) console.log('      M4 silik muafiyeti (sayılmadı, ayrı): ' + x);
        for (const x of S.buyukOrnek) console.log('      M2 en büyük öğe silindi: ' + x);
        for (const x of S.t8Ornek) console.log('      T8 tek kare geçiş: ' + x);
        for (const x of S.silinen) console.log('      M2 silindi: ' + x);
        for (const x of S.tavan8b) console.log('      ikon_sinir (8b tavanı, ikon>6; M2\'ye sayılmaz, bilgi): ' + x);
      }
      if (AYRINTI) {
        for (const s of hed.sonuc) for (const k of s.kareler) if (k.kahin) console.log('      ▫ ' + s.id + ' t=' + k.t + ' birim ' + k.kahin.birimler.map((u) => u.key + ' ' + u.tur + ' g' + u.gor + '/' + u.opak + (u.amax != null ? ' amax' + u.amax + (u.silik ? ' silik' : '') : '') + (u.at && u.at[0] !== '0' ? ' at' + u.at : '') + (u.b ? ' @' + u.b.map(Math.round).join(',') : '')).join(' | '));
        for (const s of hed.sonuc) for (const k of s.kareler) if (k.kahin) for (const b of k.kahin.bloklar) {
          console.log('      · ' + s.id + ' t=' + k.t + ' "' + b.yazi + '" ' + (b.atla ? 'atla=' + b.atla : 'k=' + b.kontrast + ' e=' + b.eslesme + ' d=' + b.delik + ' ç=' + b.cakis + '/' + b.halka +
            (b.delikSilik ? ' dSilik=' + b.delikSilik : '') + ' geo=' + b.geo + ' alt[' + b.altlik.join(';') + '] çak[' + b.cakisan.join(';') + ']'));
        }
      }
    }
    console.log('\n[kahin özet · ' + KABUK_AD + ' (' + hedefAd + '; M2 referansı k3k)] ' + videolar.length + ' video · M1 ' + ozet.m1 + ' · M2 ' + ozet.m2 + ' · M3 ' + ozet.m3 +
      ' · M4 ' + ozet.m4 + ' (silik muaf ' + ozet.m4Muaf + ') · M2 en büyük silindi ' + ozet.m2Buyuk + ' · ikon_sinir ' + ozet.ikonSinir + ' · hata ' + ozet.hata +
      ' · T8 kare-silme ' + ozT8.sil + ' (sert ' + ozT8.sert + ', yumuşak ' + ozT8.yum + ') geçiş ' + ozT8.gecis + ' (tek kare ' + ozT8.tek + ')');
    console.log('  ' + (kalan.length ? 'KALDI: ' + kalan.join(', ') : 'GEÇTİ: tüm videolar'));
    console.log('KAHIN_JSON ' + JSON.stringify({ kabuk: KABUK_AD, kalan, m4Muaf: ozet.m4Muaf, m2Buyuk: ozet.m2Buyuk, ikonSinir: ozet.ikonSinir, t8: ozT8 }));
    if (kalan.length) cikis = 1;
  }

  if (PERF) {
    const x = kosular.find((q) => q.k === '24') || kosuOku('24');
    await ustAc();
    const adlar = ['k3', KABUK_AD];
    const kaynak = {}; for (const ad of adlar) kaynak[ad] = KABUK + '/' + ad + '.html?r=' + id;
    const r = await ev('(' + PERFK + ')(' + JSON.stringify({ adlar, kaynak, proje: x.proje, sahneler: x.sahneler, tSay: T_SAY, tur: TUR, W, H: HH }) + ')');
    const sec = (ad, f) => r.sure[ad].filter(f).map((q) => q.ms);
    const olc = (f) => {
      const a3 = sec('k3', f), a5 = sec(KABUK_AD, f);
      return { n: a5.length, m3: medyan(a3), p3: yuzdelik(a3, 0.95), m5: medyan(a5), p5: yuzdelik(a5, 0.95) };
    };
    const tum = olc((q) => q.r > 0), sicak = olc((q) => q.r > 0 && q.j > 0), ilk = olc((q) => q.r > 0 && q.j === 0), isin = olc((q) => q.r === 0 && q.j === 0);
    const yaz = (ad, q) => console.log('  ' + ad.padEnd(22) + ' n=' + q.n + ' k3 medyan ' + q.m3.toFixed(1) + ' p95 ' + q.p3.toFixed(1) + ' · ' + KABUK_AD + ' medyan ' + q.m5.toFixed(1) +
      ' p95 ' + q.p5.toFixed(1) + ' · oran p95 ' + (q.p5 / q.p3).toFixed(3));
    console.log('\n[E15 · kosu-24 · ' + W + '×' + HH + ' · 1 ısınma + ' + TUR + ' tur · gidiş-dönüş + rasterleme, ms]' + (r.bos ? ' boş kare ' + r.bos : ''));
    yaz('tüm kareler (ölçüm)', tum); yaz('ilk kare hariç', sicak); yaz('sahne ilk karesi', ilk); yaz('ısınma ilk karesi', isin);
    const ok = tum.p5 <= P95_ORAN * tum.p3 && tum.p5 <= P95_MS && !r.bos;
    console.log('  ' + (ok ? 'GEÇTİ' : 'KALDI') + ': ' + KABUK_AD + ' p95 ' + tum.p5.toFixed(1) + ' ms ≤ ' + P95_MS + ' ve ≤ ' + P95_ORAN + '× k3 (' + (P95_ORAN * tum.p3).toFixed(1) + ' ms)');
    if (!ok) cikis = cikis || 1;
  }
  if (istekler.length) console.log('  beklenmeyen istekler: ' + istekler.slice(0, 10).join(' | '));
} catch (e) {
  console.log('HATA: ' + (e && e.stack || e));
  cikis = 2;
}
bitir(cikis);
