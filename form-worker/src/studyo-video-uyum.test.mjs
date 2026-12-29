// 05.12 video sahnelerine yalnız UYUMLU Pexels klibi ("bazen uyumsuz video veriyor" şikâyeti geri gelmesin).
// İstemci (studyo-kurgu.js): oran/süre sınıfları, aday sırası ve yedek zinciri, taslakta tekrar yok, arama parametreleri
// (aspect + secs), oran/süre değişince otomatik seçimin önbellekten yeniden atanması, seçici rozetleri.
// Motor (studyo-motor.js): biraz kısa klip başa sarmaz, son karesi tutulur. Eşikler sunucu (generate.js) ve motorla aynı kalır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import vm from 'node:vm';

registerHooks({
  resolve(spec, ctx, next) {
    if (spec === 'cloudflare:sockets') return { url: "data:text/javascript,export const connect=()=>{throw new Error('sockets')}", shortCircuit: true };
    if (spec === 'cloudflare:email') return { url: 'data:text/javascript,export class EmailMessage{}', shortCircuit: true };
    return next(spec, ctx);
  },
});
const { STOCK_FIT, STOCK_ASPECT, stockFit } = await import('./generate.js');

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const KURGU = oku('assets/studyo-kurgu.js');
const MOTOR = oku('assets/studyo-motor.js');

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}
const fonk = (ad) => govde(KURGU, 'function ' + ad + '(');
const mfonk = (ad) => govde(MOTOR, 'function ' + ad + '(');
const sabit = (src, re) => { const m = src.match(re); assert.ok(m, String(re)); return m[0]; };
const duz = (x) => JSON.parse(JSON.stringify(x));
const bekle = () => new Promise((r) => setImmediate(r));

/* ---------- istemci düzeneği ---------- */
const GERCEK = ['oranSayi', 'bul', 'tplO', 'vidOran', 'vidSapma', 'vidOranSinif', 'vidKirpilir', 'vidGecis', 'vidKalis', 'vidGerek', 'vidSureSinif', 'vidSnParam',
  'pxSrc', 'pxSayfa', 'pxVid', 'vidGecerli', 'vidKoy', 'vidAday', 'vidSiradaki', 'konuSorgu', 'stokSorgular', 'stokYonu', 'vidOnbellek', 'vidAraSn', 'vidTopla', 'vidAra',
  'vidAcikMi', 'vidYeniden', 'vidOranHedef', 'vidOranAta', 'vidOranDegis', 'vidSureBak', 'vidSureIsle', 'kirpNot', 'dby', 'otoGecerli', 'izgaraYaz'];
const ON = [
  sabit(KURGU, /^var VID_ESIK=[^;]+;/m), sabit(KURGU, /^var VID_TUT=[^;]+;/m),
  "var vidOranZam=0,vidSureZam=0,OTO=null,SK=null,PX='https://www.pexels.com';",
  "function sure(n){return String(n)}",
].concat(GERCEK.map(fonk)).join('\n');
/* gercekDagit: dağıtım zincirinin kendisi (klip yükle → sahneye koy → bitiş mesajı / fotoğraf yedeği / deneme hakkı).
   Sahte kalanlar: vidAc (ağ yok), vidYedek (çağrı metni kaydedilir; gerçeği fotoğraf aramasını başlatır), S.stokHarca. */
const DAGIT = [sabit(KURGU, /^var DENEME_BITTI=[^;]+;/m)].concat(['kartAd', 'otoTemiz', 'vidYukMetni', 'vidYukle', 'vidDagit', 'vidBitti', 'vidDeneme'].map(fonk)).join('\n');

/* stok(qs) → {videos:[…]} | Error; kayit: çağrılar ve yan etkiler. harca: S.stokHarca yanıtları sırayla (boşsa true) */
function kur(st, { EN = false, tr = 0.5, stok, stokDurum = 'acik', sureler = {}, bozuk = {}, gercekDagit = false, harca = [] } = {}) {
  const k = { stok: [], durum: [], dagit: 0, yedek: [], birak: 0, guncelle: 0, satir: [], yenile: [], zaman: [], harca: [], not: [], yayin: 0 };
  const dom = (tag, cls, metin) => ({ tag, className: cls || '', textContent: metin || '', cocuk: [], oz: {},
    appendChild(c) { this.cocuk.push(c); return c; }, querySelectorAll(sec) { return this.cocuk.filter((x) => x.className.split(' ').includes(sec.slice(1))); }, setAttribute(a, b) { this.oz[a] = String(b); }, removeAttribute(a) { delete this.oz[a]; }, addEventListener() {} });
  const c = {
    st, EN, VID: true, k,
    M: { templates: [{ id: 't1', tr }], aspects: { '9:16': 1, '1:1': 1, '4:5': 1, '16:9': 1 } },
    R: { kirpNot: { hidden: true } },
    window: {},
    S: {
      stok(qs) { k.stok.push(qs); const r = stok ? stok(qs) : { videos: [] }; return r instanceof Error ? Promise.reject(r) : Promise.resolve(r); },
      durum(m) { k.durum.push(m); },
      stokDurum: () => stokDurum,
      stokHarca(a) { k.harca.push(a); return Promise.resolve(harca.length ? harca.shift() : true); },
      stokHarcaHata: () => '',
    },
    T: (a, b) => (EN ? b : a),
    aramaMetni: (s) => String(s || '').trim(),
    el: dom,
    /* klip yükleme: gerçek <video> yerine ölçüsü/süresi bilinen sahte öğe; bozuk[src] ise yüklenemez */
    vidAc(src, cb) { const v = c.klipler && c.klipler[src]; cb(bozuk[src] ? null : { src, duration: sureler[src] || (v && v.duration) || 0, videoWidth: v ? v.file.width : 0, videoHeight: v ? v.file.height : 0 }); },
    vidBirak() { k.birak++; },
    vidSec() {},
    gorselYenile(i) { k.yenile.push(i); },
    vidSatirYenile(i) { k.satir.push(i); },
    guncelle() { k.guncelle++; },
    vidDagit() { k.dagit++; return 'dagit'; },
    vidYedek(o, m) { k.yedek.push(m); return null; },
    vidYukMetni: () => '',
    otoNot(tur, m) { k.not.push([tur || '', m || '']); return null; },
    gYaz() {},
    stokYayin() { k.yayin++; },
    planBag: () => null,
    otoTekrar: () => null,
    /* zamanlayıcılar elle koşturulur: c.kos() */
    setTimeout(f) { k.zaman.push(f); return k.zaman.length; },
    clearTimeout(n) { if (n > 0) k.zaman[n - 1] = null; },
    kos() { const z = k.zaman.splice(0); z.forEach((f) => f && f()); },
  };
  vm.createContext(c);
  vm.runInContext(ON, c);
  if (gercekDagit) vm.runInContext(DAGIT, c);
  return c;
}
let SIRA = 0;
const klip = (w, h, dur, ek = {}) => {
  const id = ++SIRA;
  return { id, width: w, height: h, duration: dur, poster: '', src: 'https://videos.pexels.com/video-files/' + id + '/k.mp4', url: 'https://www.pexels.com/video/' + id + '/',
    user: 'Cekimci ' + id, user_url: 'https://www.pexels.com/@c' + id, file: { width: w, height: h, quality: 'hd', fps: 30 }, ...ek };
};
const dik = (dur = 12, ek) => klip(1080, 1920, dur, ek);
const yatay = (dur = 12, ek) => klip(1920, 1080, dur, ek);
const sahne = (q, secs = 5, ek = {}) => ({ q, secs, text: '', sub: '', ...ek });
const taslak = (sahneler, aspect = '9:16', ek = {}) => ({ t: { aspect, template: 't1' }, q: 'office team', konu: '', sahneler, ...ek });
function otoKur(c, ek = {}) {
  const o = { st: c.st, tek: false, vid: true, videolar: null, vsira: 0, vayrilan: {}, vbozuk: {}, vidNot: '', ...ek };
  c.st.oto = o; c.OTO = o;
  return o;
}
/* sonuçları o orana önbelleğe koyar (vidTopla'nın yazdığı biçim) */
function onbellek(c, o, asp, vq, vyed = ['office team']) {
  const top = [], gor = {};
  Object.keys(vq).forEach((q) => vq[q].forEach((v) => { if (!gor[v.id]) { gor[v.id] = 1; top.push(v); } }));
  (o.vonb || (o.vonb = {}))[asp] = { vq, vyed, videolar: top };
  c.klipler = c.klipler || {};
  top.forEach((v) => { c.klipler[v.src] = v; });
  if (c.st.t.aspect === asp) c.vidOnbellek(o, asp);
}
/* sahneye yüklü klip koyar (vidKoy: fw/fh gerçek dosya ölçüsünden) */
function koy(c, s, v, gercekSure, ek = {}) {
  c.vidKoy(s, v, { src: v.src, duration: gercekSure == null ? v.duration : gercekSure, videoWidth: v.file.width, videoHeight: v.file.height });
  Object.assign(s, { oto: true }, ek);
}

/* ---------- 1. eşikler ve sınıflar ---------- */
test('eşikler: istemci VID_ESIK = sunucu STOCK_FIT, istemci VID_TUT = motor VID_HOLD', () => {
  const c = kur(taslak([]));
  assert.deepEqual(duz(vm.runInContext('VID_ESIK', c)), [...STOCK_FIT]);
  const hold = +sabit(MOTOR, /const VID_HOLD = ([\d.]+);/).replace(/[^\d.]/g, '').replace(/\.$/, '');
  assert.equal(vm.runInContext('VID_TUT', c), hold);
  assert.equal(hold, 1.2);
});

test('vidOranSinif: her ölçü × her oran için sunucudaki stockFit ile aynı sınıf', () => {
  const c = kur(taslak([]));
  const olcu = [[1080, 1920], [720, 1280], [1080, 1350], [1080, 1080], [1920, 1080], [1280, 720], [1080, 2048], [2160, 3840], [1440, 1080], [1080, 1440], [960, 540], [1080, 1620], [1366, 720], [640, 360]];
  for (const asp of Object.keys(STOCK_ASPECT)) for (const [w, h] of olcu) {
    assert.equal(c.vidOranSinif({ file: { width: w, height: h } }, asp), stockFit(w, h, asp).tier, w + 'x' + h + ' @ ' + asp);
  }
});

test('vidOranSinif / vidKirpilir: 9:16 klip 9:16 tam, 4:5 az kırpılır, 1:1 belirgin kırpılır, 16:9 uymaz; ölçü bilinmiyorsa 2', () => {
  const c = kur(taslak([])), v = dik();
  assert.deepEqual(['9:16', '4:5', '1:1', '16:9'].map((a) => c.vidOranSinif(v, a)), [0, 1, 2, 3]);
  assert.deepEqual(['9:16', '4:5', '1:1', '16:9'].map((a) => c.vidKirpilir(v, a)), [false, false, true, true]);
  assert.deepEqual(['9:16', '4:5', '1:1', '16:9'].map((a) => c.vidOranSinif(yatay(), a)), [3, 3, 2, 0]);
  assert.equal(c.vidOranSinif({ id: 1 }, '9:16'), 2);
  assert.equal(c.vidKirpilir({ id: 1 }, '9:16'), false);
  /* oynayan dosyanın ölçüsü (fw/fh) videonun künye ölçüsünden (w/h) önce gelir; sonra file, sonra w/h, sonra width/height */
  assert.equal(c.vidOranSinif({ w: 1920, h: 1080, fw: 1080, fh: 1920 }, '9:16'), 0);
  assert.equal(c.vidOranSinif({ width: 1920, height: 1080, file: { width: 1080, height: 1920 } }, '9:16'), 0);
  assert.equal(c.vidOranSinif({ w: 1080, h: 1920 }, '9:16'), 0);
  assert.equal(c.vidOranSinif({ width: 1920, height: 1080 }, '9:16'), 3);
});

test('vidSureSinif (aday, Pexels tam saniye): yeter 0, en çok 1 sn kısa 1, daha kısa 2, çok kısa 3; süre yoksa 1', () => {
  const s0 = sahne('a', 5), s1 = sahne('b', 5), c = kur(taslak([s0, s1]), { tr: 0.5 });
  /* s0 son sahne değil: ekranda 5 + 0,5 geçiş; pay 0,3 → gerek 5,8 */
  assert.equal(c.vidGecis(), 0.5);
  assert.ok(Math.abs(c.vidGerek(s0) - 5.8) < 1e-9);
  assert.deepEqual([6, 5, 4.5, 4, 0].map((d) => c.vidSureSinif({ duration: d }, s0)), [0, 1, 2, 3, 1]);
  /* son sahnede geçiş yok: gerek 5,3 */
  assert.ok(Math.abs(c.vidGerek(s1) - 5.3) < 1e-9);
  assert.deepEqual([6, 5, 4, 3].map((d) => c.vidSureSinif({ dur: d }, s1)), [0, 1, 2, 3]);
  /* şablon geçiş süresini vermezse (eski motor) 0,7 sn sayılır */
  c.M = { templates: [{ id: 't1' }] };
  assert.equal(c.vidGecis(), 0.7);
});

test('vidSnParam: 0,5..60, tek ondalık; geçersizse boş', () => {
  const c = kur(taslak([]));
  assert.deepEqual([5, 4.26, 0.2, 99, 0, 'x'].map((n) => c.vidSnParam(n)), ['5', '4.3', '0.5', '60', '', '']);
});

/* ---------- 2. aday listesi ve sıra ---------- */
test('vidAday: sahnenin q anahtarı trim + küçük harf (boşluk sahneyi kendi sonuçlarından koparmaz); kendi q → taslak q → ötekiler, tekil', () => {
  const s = sahne(' Office Team Meeting '), c = kur(taslak([s])), o = otoKur(c);
  const a = dik(), b = dik(), d = dik();
  o.vq = { 'office team meeting': [a], 'office team': [b, a] }; o.vyed = ['office team']; o.videolar = [a, b, d];
  assert.deepEqual(duz(c.vidAday(o, s).map((x) => [x.v.id, x.g])), [[a.id, 0], [b.id, 1], [d.id, 2]]);
});

test('vidSiradaki: kare oranına uymayan klip seçilmez; uygun olan Pexels sırasında geride olsa da alınır', () => {
  const s = sahne('office desk'), c = kur(taslak([s, sahne('x')])), o = otoKur(c);
  const y1 = yatay(), y2 = yatay(), d1 = dik();
  o.vq = { 'office desk': [y1, y2, d1] }; o.vyed = []; o.videolar = [y1, y2, d1];
  assert.equal(c.vidSiradaki(o, s).id, d1.id);
  c.st.t.aspect = '16:9';
  assert.equal(c.vidSiradaki(o, s).id, y1.id);
  /* yalnız uymayan klipler varsa null: sahne fotoğraf yedeğine düşer */
  c.st.t.aspect = '9:16'; o.vq = { 'office desk': [y1, y2] }; o.videolar = [y1, y2];
  assert.equal(c.vidSiradaki(o, s), null);
});

test('vidSiradaki: süresi yeten klip kısa olandan önce; hepsi çok kısaysa null', () => {
  const s = sahne('office desk', 8), c = kur(taslak([s, sahne('x')])), o = otoKur(c);
  const k7 = dik(7), k8 = dik(8), k9 = dik(9);
  o.vq = { 'office desk': [k7, k8, k9] }; o.vyed = []; o.videolar = [k7, k8, k9];
  /* gerek 8 + 0,5 + 0,3 = 8,8: 7 sn sınıf 2 (başa sarar), 8 sn sınıf 1 (son kare tutulur), 9 sn sınıf 0 */
  assert.deepEqual([k7, k8, k9].map((v) => c.vidSureSinif(v, s)), [2, 1, 0]);
  assert.equal(c.vidSiradaki(o, s).id, k9.id);
  o.vbozuk[k9.id] = true;
  assert.equal(c.vidSiradaki(o, s).id, k8.id);
  o.vbozuk[k8.id] = true;
  assert.equal(c.vidSiradaki(o, s).id, k7.id);
  /* 0,75 × gerek altı (6,6 sn'den kısa) hiç seçilmez */
  const k5 = dik(5), k6 = dik(6);
  o.vq = { 'office desk': [k5, k6] }; o.videolar = [k5, k6];
  assert.equal(c.vidSiradaki(o, s), null);
});

test('vidSiradaki: yedek sırası kendi q → taslak q → öteki sahneler; belirgin kırpılan kendi klibi yerine taslak q\'sunun tam uyanı', () => {
  const s = sahne('office desk'), c = kur(taslak([s, sahne('team')])), o = otoKur(c);
  const kendi = dik(), genel = dik(), oteki = dik();
  o.vq = { 'office desk': [kendi], 'office team': [genel], team: [oteki] }; o.vyed = ['office team']; o.videolar = [oteki, kendi, genel];
  assert.equal(c.vidSiradaki(o, s).id, kendi.id);
  o.vbozuk[kendi.id] = true;
  assert.equal(c.vidSiradaki(o, s).id, genel.id);
  o.vbozuk[genel.id] = true;
  assert.equal(c.vidSiradaki(o, s).id, oteki.id);
  /* kendi sonucu 1:1 (9:16'da belirgin kırpılır, +4) < taslak q'sunun tam uyanı (+2) */
  const kare = klip(1080, 1080, 12), tam = dik();
  o.vbozuk = {}; o.vq = { 'office desk': [kare], 'office team': [tam] }; o.videolar = [kare, tam];
  assert.equal(c.vidSiradaki(o, s).id, tam.id);
  /* başka aday yoksa belirgin kırpılan da olur (son çare) */
  o.vq = { 'office desk': [kare] }; o.videolar = [kare];
  assert.equal(c.vidSiradaki(o, s).id, kare.id);
});

test('vidSiradaki: öteki sahnelerin sonuçları yalnız oranı uyan VE süresi yeten kliplerle', () => {
  const s = sahne('office desk', 6), c = kur(taslak([s, sahne('team')])), o = otoKur(c);
  const kisa = dik(6), kare = klip(1080, 1080, 12), az = klip(1080, 1350, 12), tam = dik(12);
  o.vq = { team: [kisa, kare, az, tam] }; o.vyed = []; o.videolar = [kisa, kare, az, tam];
  /* kisa: süre sınıfı 1 → olmaz; kare: oran sınıfı 2 → olmaz; az (4:5 klip, sınıf 1) puan 6, tam puan 5 */
  assert.equal(c.vidSiradaki(o, s).id, tam.id);
  o.vbozuk[tam.id] = true;
  assert.equal(c.vidSiradaki(o, s).id, az.id);
  o.vbozuk[az.id] = true;
  assert.equal(c.vidSiradaki(o, s), null);
});

test('vidSiradaki: bir klip taslakta bir kez; yüklenmekte olan, bozuk ve bu sahnede gösterilen de atlanır', () => {
  const s0 = sahne('office desk'), s1 = sahne('office desk'), s2 = sahne('office desk');
  const c = kur(taslak([s0, s1, s2])), o = otoKur(c);
  const a = dik(), b = dik(), d = dik();
  onbellek(c, o, '9:16', { 'office desk': [a, b, d] }, []);
  /* üç sahne aynı aramayı paylaşır: üçü de ayrı klip alır */
  [s0, s1, s2].forEach((s) => koy(c, s, c.vidSiradaki(o, s)));
  assert.deepEqual([s0, s1, s2].map((s) => s.video.id).sort(), [a.id, b.id, d.id].sort());
  /* hepsi kullanımda: dördüncü istek null (aynı klip iki sahneye girmez) */
  assert.equal(c.vidSiradaki(o, s0), null);
  /* yüklenirken ayrılan klip başka sahneye verilmez */
  s1.video = null; s2.video = null; s1.vgor = {}; s2.vgor = {};
  o.vayrilan[String(s1 === s1 && b.id)] = { n: 1, u: b.user_url };
  const v2 = c.vidSiradaki(o, s2);
  assert.ok(v2 && v2.id !== b.id && v2.id !== s0.video.id);
  o.vayrilan = {};
  /* "Başka video": bu sahnede gösterilen (vgor) tekrar gelmez; yeniden atamada (tekrar=true) gelebilir */
  s2.vgor = { [b.id]: 1, [d.id]: 1 };
  assert.equal(c.vidSiradaki(o, s2), null);
  assert.ok(c.vidSiradaki(o, s2, null, true));
  /* koşul süzgeci */
  assert.equal(c.vidSiradaki(o, s2, (v) => v.id === d.id, true).id, d.id);
});

test('vidSiradaki: komşu sahneyle aynı çekimcinin klibi geri düşer (art arda aynı görüntü hissi olmasın)', () => {
  const s0 = sahne('office desk'), s1 = sahne('office desk'), c = kur(taslak([s0, s1, sahne('x')])), o = otoKur(c);
  const ortak = 'https://www.pexels.com/@ayni';
  const a = dik(12, { user_url: ortak }), b = dik(12, { user_url: ortak }), d = dik(12);
  onbellek(c, o, '9:16', { 'office desk': [a, b, d] }, []);
  koy(c, s0, a);
  assert.equal(c.vidSiradaki(o, s1).id, d.id);
  /* komşu klibini henüz yüklüyorsa (ayrılmış) çekimcisi yine sayılır */
  s0.video = null; s0.vgor = {};
  o.vayrilan[String(a.id)] = { n: 0, u: ortak };
  assert.equal(c.vidSiradaki(o, s1).id, d.id);
  /* tek aday aynı çekimciyse yine de seçilir (ceza eleme değildir) */
  o.vbozuk[d.id] = true;
  assert.equal(c.vidSiradaki(o, s1).id, b.id);
});

/* ---------- 3. arama parametreleri ---------- */
test('vidTopla: her sorguya kare oranı + sahne süresi gider; 4:5 dikey kovada aranır', async () => {
  const hazir = { '9:16': 'portrait', '4:5': 'portrait', '1:1': 'square', '16:9': 'landscape' };
  for (const asp of Object.keys(hazir)) {
    const c = kur(taslak([sahne('office desk', 4), sahne(' Office Desk ', 6.5), sahne('team call', 3)], asp), { stok: () => ({ videos: [dik()] }) });
    const o = otoKur(c);
    assert.equal(c.stokYonu(), hazir[asp]);
    let son = null;
    c.vidTopla(o, c.stokSorgular(o), (bulundu, hata, aranan) => { son = [bulundu, hata, aranan]; });
    await bekle();
    const e = encodeURIComponent(asp);
    assert.deepEqual(c.k.stok, [
      /* aynı q'yu paylaşan sahnelerin en uzunu (6,5); yedek sorguda (taslak q'su) bütün sahnelerin en uzunu */
      'type=video&q=office%20desk&orientation=' + hazir[asp] + '&aspect=' + e + '&secs=6.5&page=1&lang=en',
      'type=video&q=team%20call&orientation=' + hazir[asp] + '&aspect=' + e + '&secs=3&page=1&lang=en',
      'type=video&q=office%20team&orientation=' + hazir[asp] + '&aspect=' + e + '&secs=6.5&page=1&lang=en',
    ]);
    assert.deepEqual(son, [true, false, asp]);
    assert.equal(o.vasp, asp);
    assert.deepEqual(Object.keys(o.vonb), [asp]);
    assert.deepEqual(Object.keys(o.vq), ['office desk', 'team call', 'office team']);
    assert.deepEqual([...o.vyed], ['office team']);
  }
});

test('vidAra: deneme (tek) tam bir arama; Pro 14 sahnede en çok 6 arama', async () => {
  const sah = () => Array.from({ length: 14 }, (_, i) => sahne('office scene ' + i));
  let c = kur(taslak(sah()), { stok: () => ({ videos: [dik()] }), stokDurum: 'deneme' }), o = otoKur(c, { tek: true });
  c.vidAra(o); await bekle();
  assert.equal(c.k.stok.length, 1);
  assert.match(c.k.stok[0], /q=office%20scene%200&orientation=portrait&aspect=9%3A16&secs=5&/);
  assert.equal(c.k.dagit, 1);
  /* denemede oran sonradan değişse de ikinci arama yapılmaz (deneme hakkı tek aramadır) */
  c.st.t.aspect = '16:9';
  c.vidAra(o); await bekle();
  assert.equal(c.k.stok.length, 1);
  assert.equal(c.k.dagit, 2);

  c = kur(taslak(sah()), { stok: () => ({ videos: [dik()] }) }); o = otoKur(c);
  c.vidAra(o); await bekle();
  assert.equal(c.k.stok.length, 6);
  assert.ok(c.k.stok.every((q) => /&aspect=9%3A16&secs=5&page=1&/.test(q)));
  assert.equal(c.k.dagit, 1);
  /* aynı oranda yeniden çağrı: önbellekten, arama yok */
  c.vidAra(o); await bekle();
  assert.equal(c.k.stok.length, 6);
  assert.equal(c.k.dagit, 2);
});

test('vidAra: arama sürerken oran değişirse yeni oran için yeniden aranır; denemede asla', async () => {
  let c = kur(taslak([sahne('office desk')]), { stok: (qs) => ({ videos: [/16%3A9/.test(qs) ? yatay() : dik()] }) }), o = otoKur(c);
  c.vidAra(o);
  c.st.t.aspect = '16:9';
  await bekle(); await bekle();
  assert.deepEqual(c.k.stok.map((q) => /aspect=([^&]+)/.exec(q)[1]), ['9%3A16', '9%3A16', '16%3A9', '16%3A9']);
  assert.equal(o.vasp, '16:9');
  assert.deepEqual(Object.keys(o.vonb).sort(), ['16:9', '9:16']);
  assert.equal(c.k.dagit, 1);

  c = kur(taslak([sahne('office desk')]), { stok: () => ({ videos: [dik()] }), stokDurum: 'deneme' }); o = otoKur(c, { tek: true });
  c.vidAra(o);
  c.st.t.aspect = '16:9';
  await bekle(); await bekle();
  assert.equal(c.k.stok.length, 1);
  assert.equal(c.k.dagit, 1);
});

test('vidAra: sonuç yoksa / arama hatasında fotoğraf yedeğine düşer (TR + EN metin)', async () => {
  for (const EN of [false, true]) {
    let c = kur(taslak([sahne('office desk')]), { EN, stok: () => ({ videos: [] }) }), o = otoKur(c);
    c.vidAra(o); await bekle();
    assert.equal(c.k.dagit, 0);
    assert.equal(c.k.yedek[0], EN ? 'No suitable video was found for this topic; photos were added to the scenes instead.' : 'Bu konu için uygun video bulunamadı; sahnelere fotoğraf eklendi.');
    c = kur(taslak([sahne('office desk')]), { EN, stok: () => new Error('ag') }); o = otoKur(c);
    c.vidAra(o); await bekle();
    assert.equal(c.k.yedek[0], EN ? 'Video search isn’t available right now; photos were added to the scenes instead.' : 'Video araması şu an yapılamadı; sahnelere fotoğraf eklendi.');
  }
});

/* ---------- 3b. dağıtım: gerçek vidYukle / vidDagit / vidBitti / vidDeneme (uygun klip yoksa fotoğrafa düşüş) ---------- */
const YEDEK_HEPSI = (EN) => (EN ? 'No suitable videos were found; photos were added to the scenes instead.' : 'Uygun video bulunamadı; sahnelere fotoğraf eklendi.');
const YUKLENIYOR = (EN) => (EN ? 'Adding video clips…' : 'Video klipleri ekleniyor…');

test('vidDagit: hiçbir klip uymuyorsa (oran sınıfı 3 ya da çok kısa) sahneye video konmaz, fotoğraf yedeği bir kez çağrılır (TR + EN)', () => {
  for (const EN of [false, true]) for (const tur of ['yatay', 'kisa', 'karisik']) {
    const s0 = sahne('office desk'), s1 = sahne('team call');
    const c = kur(taslak([s0, s1]), { EN, gercekDagit: true }), o = otoKur(c);
    /* 9:16 hedefte yatay klip oran sınıfı 3; 5 sn'lik sahnede 1 sn'lik klip süre sınıfı 3 */
    const uymaz = { yatay: [[yatay()], [yatay()]], kisa: [[dik(1)], [dik(1)]], karisik: [[yatay(), dik(1)], [dik(1), yatay()]] }[tur];
    onbellek(c, o, '9:16', { 'office desk': uymaz[0], 'team call': uymaz[1] });
    c.vidDagit(o);
    assert.equal(c.k.dagit, 0, 'gerçek vidDagit koşmalı');
    assert.ok(!s0.video && !s1.video && !s0.oto && !s1.oto, tur);
    assert.deepEqual(c.k.yedek, [YEDEK_HEPSI(EN)], tur);
    /* vidKoy hiç koşmadı: satır yenilenmedi, önizleme güncellemesi kurulmadı, klip bırakılmadı, ayrılan klip kalmadı */
    assert.deepEqual(c.k.yenile, []);
    assert.equal(c.k.zaman.length, 0);
    assert.equal(c.k.birak, 0);
    assert.deepEqual(duz(o.vayrilan), {});
    assert.deepEqual(c.k.durum, [YUKLENIYOR(EN)], '"eklendi" duyurusu yok');
  }
});

test('vidDagit: karışık sonuç: uyan sahne klibini alır, kalanlar için "N sahneye uygun video bulunamadı" ile fotoğraf yedeği (TR + EN, tekil/çoğul)', () => {
  for (const EN of [false, true]) {
    /* 1 sahne açıkta */
    let s0 = sahne('office desk'), s1 = sahne('team call'), d0 = dik();
    let c = kur(taslak([s0, s1]), { EN, gercekDagit: true }), o = otoKur(c);
    onbellek(c, o, '9:16', { 'office desk': [d0], 'team call': [yatay()] });
    c.vidDagit(o);
    assert.equal(s0.video.id, d0.id);
    assert.equal(s0.video.el.src, d0.src);
    assert.equal(s0.oto, true);
    /* s0'ın klibi s1'e de aday (öteki sahnelerin sonuçları) ama taslakta bir kez kullanılır: s1 boş kalır */
    assert.ok(!s1.video && !s1.oto);
    assert.deepEqual(c.k.yedek, [EN ? 'No suitable video for 1 scene; photos were added to those scenes instead.' : '1 sahneye uygun video bulunamadı; bu sahnelere fotoğraf eklendi.']);
    assert.deepEqual(c.k.yenile, [0]);
    assert.equal(c.k.guncelle, 0);
    c.kos();
    assert.equal(c.k.guncelle, 1, 'önizleme bir kez güncellenir');

    /* 2 sahne açıkta */
    s0 = sahne('office desk'); s1 = sahne('team call'); const s2 = sahne('city street'); d0 = dik();
    c = kur(taslak([s0, s1, s2]), { EN, gercekDagit: true }); o = otoKur(c);
    onbellek(c, o, '9:16', { 'office desk': [yatay()], 'team call': [d0], 'city street': [dik(1)] });
    c.vidDagit(o);
    /* kendi aramasında uygun klip olmayan ilk sahne, öteki sahnelerin sonuçlarındaki tam uyan klibi alır; klip taslakta bir kez kullanılır */
    assert.deepEqual([s0, s1, s2].map((s) => (s.video ? s.video.id : 0)), [d0.id, 0, 0]);
    assert.deepEqual(c.k.yenile, [0]);
    assert.deepEqual(c.k.yedek, [EN ? 'No suitable video for 2 scenes; photos were added to those scenes instead.' : '2 sahneye uygun video bulunamadı; bu sahnelere fotoğraf eklendi.']);
  }
});

test('vidDagit: hepsi uyuyorsa yedek çağrılmaz, "N sahneye video klibi eklendi" duyurulur; elle seçilmiş ve fotoğraflı sahneye dokunulmaz (TR + EN)', () => {
  for (const EN of [false, true]) {
    const s0 = sahne('office desk'), s1 = sahne('team call', 5, { elle: true }), s2 = sahne('city street', 5, { gorsel: { thumb: 'https://images.pexels.com/photos/1/a.jpeg' } }), s3 = sahne('desk lamp');
    let c = kur(taslak([s0, s1, s2, s3]), { EN, gercekDagit: true }), o = otoKur(c);
    const d0 = dik(), d1 = dik(), d2 = dik(), d3 = dik();
    onbellek(c, o, '9:16', { 'office desk': [d0], 'team call': [d1], 'city street': [d2], 'desk lamp': [d3] });
    c.vidDagit(o);
    assert.deepEqual([s0, s1, s2, s3].map((s) => (s.video ? s.video.id : 0)), [d0.id, 0, 0, d3.id]);
    assert.deepEqual(c.k.yedek, []);
    assert.deepEqual(c.k.durum, [YUKLENIYOR(EN), EN ? 'Video clips added to 2 scenes. You can remove them.' : '2 sahneye video klibi eklendi. İstersen kaldır.']);
    assert.deepEqual(c.k.not.at(-1), ['', ''], 'yükleniyor notu kapanır');

    const t0 = sahne('office desk'), e0 = dik();
    c = kur(taslak([t0]), { EN, gercekDagit: true }); o = otoKur(c);
    onbellek(c, o, '9:16', { 'office desk': [e0] });
    c.vidDagit(o);
    assert.equal(t0.video.id, e0.id);
    assert.equal(c.k.durum.at(-1), EN ? 'Video clips added to 1 scene. You can remove them.' : '1 sahneye video klibi eklendi. İstersen kaldır.');

    /* doldurulacak sahne yoksa: ne yükleme ne duyuru */
    c.k.durum.length = 0;
    c.vidDagit(o);
    assert.deepEqual(c.k.durum, []);
    assert.deepEqual(c.k.yedek, []);
  }
});

test('vidDagit: yüklenemeyen klip atlanır, aynı sahne için sıradaki uygun klip denenir; hiçbiri yüklenmezse o sahne fotoğrafa düşer', () => {
  const s0 = sahne('office desk'), s1 = sahne('team call');
  const b0 = dik(), d1 = dik(), b2 = dik();
  const c = kur(taslak([s0, s1]), { gercekDagit: true, bozuk: { [b0.src]: true, [b2.src]: true } }), o = otoKur(c);
  onbellek(c, o, '9:16', { 'office desk': [b0, d1], 'team call': [b2] });
  c.vidDagit(o);
  assert.equal(s0.video.id, d1.id);
  assert.ok(!s1.video);
  assert.deepEqual(duz(o.vbozuk), { [b0.id]: true, [b2.id]: true });
  assert.deepEqual(duz(o.vayrilan), {});
  assert.deepEqual(c.k.yedek, ['1 sahneye uygun video bulunamadı; bu sahnelere fotoğraf eklendi.']);
});

test('vidDagit: klipler yüklenirken oran değişirse eski orana göre seçilip sonradan gelen klip yeni orana göre yeniden atanır', () => {
  for (const EN of [false, true]) {
    const s0 = sahne('office desk'), s1 = sahne('team call');
    const c = kur(taslak([s0, s1]), { EN, gercekDagit: true }), o = otoKur(c);
    const d0 = dik(), d1 = dik(), y0 = yatay(), y1 = yatay();
    onbellek(c, o, '16:9', { 'office desk': [y0], 'team call': [y1] });
    onbellek(c, o, '9:16', { 'office desk': [d0], 'team call': [d1] });
    /* ikinci klip yüklenirken kullanıcı oranı 16:9 yapar (oranSec: oran yazılır, vidOranDegis çağrılır). O an sahnede yalnız
       ilk klip var; ikinci klip 9:16'ya göre seçilmişti ve yüklenince 16:9 kareye konur */
    const ac = c.vidAc; let n = 0;
    c.vidAc = (src, cb) => { if (++n === 2) { c.st.t.aspect = '16:9'; c.vidOranDegis(); } ac(src, cb); };
    c.vidDagit(o); c.kos();
    assert.equal(c.k.dagit, 0);
    assert.equal(s0.video.id, y0.id);
    assert.equal(s1.video.id, y1.id, 'dağıtım bitince yeni orana göre yeniden atanmalı');
    assert.deepEqual([s0, s1].map((s) => c.vidOranSinif(s.video, '16:9')), [0, 0]);
    assert.equal(c.k.stok.length, 0, 'saklı sonuçlar yeter, arama yok');
    assert.deepEqual(c.k.yedek, []);
    const degisti = EN ? 'Aspect ratio changed; the video in 1 scene was swapped for one that fits.' : 'Oran değişti; 1 sahnenin videosu yeni orana uyan bir kliple değiştirildi.';
    assert.equal(c.k.durum.filter((m) => m === degisti).length, 2, 'biri oran değişince (ilk sahne), biri dağıtım bitince (ikinci sahne)');
  }
});

test('vidDeneme: uygun klip yoksa ya da klip yüklenemezse deneme hakkı harcanmaz, ilk sahne fotoğrafa düşer (TR + EN)', async () => {
  for (const EN of [false, true]) for (const tur of ['uymaz', 'kisa', 'bozuk']) {
    const s0 = sahne('office desk'), s1 = sahne('team call');
    const v = tur === 'uymaz' ? yatay() : tur === 'kisa' ? dik(1) : dik();
    const c = kur(taslak([s0, s1]), { EN, gercekDagit: true, stokDurum: 'deneme', bozuk: tur === 'bozuk' ? { [v.src]: true } : {} }), o = otoKur(c, { tek: true });
    onbellek(c, o, '9:16', { 'office desk': [v] });
    c.vidDagit(o); await bekle();
    assert.deepEqual(c.k.harca, [], tur + ': hak harcanmamalı');
    assert.deepEqual(c.k.yedek, [EN ? 'Couldn’t load the trial video; adding a photo to the first scene instead.' : 'Deneme videosu yüklenemedi; ilk sahneye fotoğraf ekleniyor.'], tur);
    assert.ok(!s0.video && !s1.video);
    assert.deepEqual(c.k.durum, [EN ? 'Adding the trial video…' : 'Deneme videosu ekleniyor…']);
    assert.ok(!o.secilen && !o.harciyor);
  }
});

test('vidDeneme: klip önce yüklenir, sonra tek hak harcanır ve yalnız ilk sahneye konur; hak verilmezse klip konmaz, yeniden denemede aynı klip harcanır', async () => {
  for (const EN of [false, true]) {
    const s0 = sahne('office desk'), s1 = sahne('team call'), d = dik(), d2 = dik();
    let c = kur(taslak([s0, s1]), { EN, gercekDagit: true, stokDurum: 'deneme' }), o = otoKur(c, { tek: true });
    onbellek(c, o, '9:16', { 'office desk': [d], 'team call': [d2] });
    c.vidDagit(o);
    assert.deepEqual(duz(c.k.harca), [{ id: d.id }]);
    assert.ok(!s0.video, 'hak onaylanmadan klip sahneye konmaz');
    assert.equal(o.harciyor, true);
    await bekle();
    assert.equal(s0.video.id, d.id);
    assert.equal(s0.oto, true);
    assert.ok(!s1.video, 'denemede yalnız ilk sahne');
    assert.equal(o.harciyor, false);
    assert.equal(o.secilen, null);
    assert.deepEqual(c.k.yedek, []);
    assert.equal(c.k.guncelle, 1);
    assert.equal(c.k.yayin, 1);
    assert.equal(c.k.durum.at(-1), EN ? 'Trial video added to the first scene. Trial image used — unlimited on Pro.' : 'İlk sahneye deneme videosu eklendi. Deneme görseli kullanıldı — Pro’da sınırsız.');

    /* hak verilmedi (false): klip konmaz, seçilen klip saklanır; yeniden denemede başka klip değil aynısı harcanır */
    const t0 = sahne('office desk'), e = dik(), e2 = dik();
    c = kur(taslak([t0]), { EN, gercekDagit: true, stokDurum: 'deneme', harca: [false, true] }); o = otoKur(c, { tek: true });
    onbellek(c, o, '9:16', { 'office desk': [e, e2] });
    c.vidDagit(o); await bekle();
    assert.ok(!t0.video);
    assert.equal(c.k.birak, 0);
    assert.equal(o.secilen.id, e.id);
    const hata = EN ? 'The trial video couldn’t be added right now.' : 'Deneme videosu şu an eklenemedi.';
    assert.equal(c.k.durum.at(-1), hata);
    assert.deepEqual(c.k.not.at(-1), ['hata', hata]);
    c.vidDagit(o); await bekle();
    assert.deepEqual(duz(c.k.harca), [{ id: e.id }, { id: e.id }]);
    assert.equal(t0.video.id, e.id);

    /* klip yüklenirken deneme hakkı başka yerde bittiyse (durum artık 'deneme' değil): harcama yok, klip bırakılır */
    const u0 = sahne('office desk'), f = dik();
    c = kur(taslak([u0]), { EN, gercekDagit: true, stokDurum: 'kilit' }); o = otoKur(c, { tek: true });
    onbellek(c, o, '9:16', { 'office desk': [f] });
    c.vidDagit(o); await bekle();
    assert.deepEqual(c.k.harca, []);
    assert.ok(!u0.video);
    assert.equal(c.k.birak, 1);
    assert.deepEqual(c.k.yedek, []);
  }
});

/* ---------- 4. oran değişince ---------- */
function oranDuzeni(asp = '9:16', ek) {
  const s0 = sahne('office desk'), s1 = sahne('team call'), s2 = sahne('city street');
  const c = kur(taslak([s0, s1, s2], asp), ek), o = otoKur(c);
  const d0 = dik(), d1 = dik(), d2 = dik();
  onbellek(c, o, '9:16', { 'office desk': [d0], 'team call': [d1], 'city street': [d2] });
  koy(c, s0, d0); koy(c, s1, d1, null, { elle: true, oto: false }); koy(c, s2, d2);
  c.k.yenile.length = 0;
  return { c, o, s0, s1, s2, d0, d1, d2 };
}

test('oran 9:16 → 4:5: klipler az kırpılır, hiçbir şey değişmez ve arama yapılmaz; kırpma notu da çıkmaz', () => {
  const { c, s0, s1, s2, d0, d1, d2 } = oranDuzeni();
  c.st.t.aspect = '4:5';
  c.vidOranDegis(); c.kirpNot(); c.kos();
  assert.equal(c.k.stok.length, 0);
  assert.equal(c.k.zaman.length, 0);
  assert.deepEqual([s0, s1, s2].map((s) => s.video.id), [d0.id, d1.id, d2.id]);
  assert.equal(c.R.kirpNot.hidden, true);
});

test('oran 9:16 → 16:9, o oranın sonuçları saklıysa: otomatik seçimler aramasız yeniden atanır, elle seçim yerinde kalır', () => {
  for (const EN of [false, true]) {
    const { c, o, s0, s1, s2, d1 } = oranDuzeni('9:16', { EN });
    const y0 = yatay(), y1 = yatay(), y2 = yatay();
    onbellek(c, o, '16:9', { 'office desk': [y0], 'team call': [y1], 'city street': [y2] });
    c.st.t.aspect = '16:9';
    c.vidOranDegis(); c.kos();
    assert.equal(c.k.stok.length, 0);
    assert.equal(s0.video.id, y0.id);
    assert.equal(s2.video.id, y2.id);
    assert.equal(s1.video.id, d1.id);
    assert.equal(s1.elle, true);
    assert.equal(c.vidOranSinif(s0.video, '16:9'), 0);
    assert.equal(c.k.guncelle, 1);
    assert.equal(c.k.durum.at(-1), EN ? 'Aspect ratio changed; the videos in 2 scenes were swapped for ones that fit.' : 'Oran değişti; 2 sahnenin videosu yeni orana uyan bir kliple değiştirildi.');
    /* elle seçilen dikey klip 16:9'da kırpılır: not görünür */
    assert.equal(c.R.kirpNot.hidden, false);
  }
});

test('oran değişti, o oran hiç aranmamış: yalnız klibi değişecek sahnelerin sorguları bir kez aranır; sonuç yoksa yinelenmez', async () => {
  const { c, o, s0, s1, s2, d1 } = oranDuzeni('9:16', { stok: (qs) => ({ videos: /16%3A9/.test(qs) ? [yatay(), yatay()] : [] }) });
  c.st.t.aspect = '16:9';
  c.vidOranDegis();
  assert.equal(c.k.stok.length, 0);
  assert.equal(c.k.zaman.length, 1);
  c.klipler = new Proxy({}, { get: () => ({ duration: 12, file: { width: 1920, height: 1080 } }) });
  c.kos(); await bekle();
  /* s1 elle seçildi: sorgusu (team call) aranmaz */
  assert.deepEqual(c.k.stok.map((q) => /q=([^&]+)&orientation=([^&]+)&aspect=([^&]+)/.exec(q).slice(1)), [
    ['office%20desk', 'landscape', '16%3A9'], ['city%20street', 'landscape', '16%3A9'], ['office%20team', 'landscape', '16%3A9'],
  ]);
  assert.equal(c.vidOranSinif(s0.video, '16:9'), 0);
  assert.equal(c.vidOranSinif(s2.video, '16:9'), 0);
  assert.notEqual(s0.video.id, s2.video.id);
  assert.equal(s1.video.id, d1.id);

  /* 1:1: hiç sonuç yok → klipler kalır, o oran işaretlenir, ikinci seçimde yeniden aranmaz */
  const d = oranDuzeni('9:16', { stok: () => ({ videos: [] }) });
  d.c.st.t.aspect = '1:1';
  d.c.vidOranDegis(); d.c.kos(); await bekle();
  assert.equal(d.c.k.stok.length, 3);
  assert.deepEqual(duz(d.o.vbos), { '1:1': 1 });
  assert.equal(d.s0.video.id, d.d0.id);
  d.c.vidOranDegis(); d.c.kos(); await bekle();
  assert.equal(d.c.k.stok.length, 3);
  d.c.kirpNot();
  assert.equal(d.c.R.kirpNot.hidden, false);
});

test('oran değişince denemede, hak harcanırken, taslak meşgulken ya da stok kapalıyken ne arama ne atama', async () => {
  const kip = [
    (x) => { x.o.tek = true; }, (x) => { x.o.harciyor = true; }, (x) => { x.c.st.mesgul = true; }, (x) => { x.o.ac = {}; },
  ];
  for (const ayar of kip) {
    const x = oranDuzeni('9:16', { stok: () => ({ videos: [yatay()] }) });
    onbellek(x.c, x.o, '16:9', { 'office desk': [yatay()] });
    ayar(x);
    x.c.st.t.aspect = '16:9';
    x.c.vidOranDegis(); x.c.kos(); await bekle();
    assert.equal(x.c.k.stok.length, 0);
    assert.equal(x.s0.video.id, x.d0.id);
  }
  const y = oranDuzeni('9:16', { stokDurum: 'kilit' });
  y.c.st.t.aspect = '16:9';
  y.c.vidOranDegis(); y.c.kos(); await bekle();
  assert.equal(y.c.k.stok.length, 0);
  assert.equal(y.s0.video.id, y.d0.id);
});

test('yeniden atamada yüklenemeyen klip atlanır, sıradaki uygun klip denenir; hiçbiri olmazsa eski klip kalır', () => {
  const y0 = yatay(), y1 = yatay();
  let x = oranDuzeni('9:16', { bozuk: { [y0.src]: 1 } });
  onbellek(x.c, x.o, '16:9', { 'office desk': [y0, y1] });
  x.c.st.t.aspect = '16:9';
  x.c.vidOranDegis();
  assert.equal(x.s0.video.id, y1.id);
  assert.equal(x.o.vbozuk[y0.id], true);
  assert.deepEqual(Object.keys(x.o.vayrilan), []);
  x = oranDuzeni('9:16', { bozuk: { [y0.src]: 1, [y1.src]: 1 } });
  onbellek(x.c, x.o, '16:9', { 'office desk': [y0, y1] });
  x.c.st.t.aspect = '16:9';
  x.c.vidOranDegis();
  assert.equal(x.s0.video.id, x.d0.id);
  assert.equal(x.c.k.guncelle, 0);
});

/* ---------- 5. süre değişince ---------- */
test('seslendirme sahneyi uzatınca: otomatik seçilmiş kısa klip eldeki sonuçlardan daha uzunuyla değişir, arama yok; elle seçim yalnız ipucu alır', () => {
  for (const EN of [false, true]) {
    const s0 = sahne('office desk', 4), s1 = sahne('team call', 4), s2 = sahne('x', 4);
    const c = kur(taslak([s0, s1, s2]), { EN }), o = otoKur(c);
    const k5 = dik(5), k5b = dik(5), u12 = dik(12), u11 = dik(11);
    onbellek(c, o, '9:16', { 'office desk': [k5, u12], 'team call': [k5b, u11] });
    koy(c, s0, k5); koy(c, s1, k5b, null, { elle: true, oto: false });
    assert.equal(c.vidSureSinif(s0.video, s0), 0);
    s0.secs = 9; s1.secs = 9;
    /* .kr-sn elle düzenleme yolu: yalnız ipucu, değişim yok */
    c.vidSureIsle(true);
    assert.deepEqual(c.k.satir, [0, 1]);
    assert.equal(s0.video.id, k5.id);
    /* seslendirme yolu (vidSureBak → 400 ms sonra vidSureIsle(false)) */
    c.k.satir.length = 0;
    c.vidSureBak(); c.kos();
    assert.equal(c.k.stok.length, 0);
    assert.equal(s0.video.id, u12.id);
    assert.equal(s1.video.id, k5b.id);
    assert.equal(c.k.guncelle, 1);
    assert.equal(c.k.durum.at(-1), EN ? 'A scene got longer, so its video was swapped for a longer clip.' : 'Sahne uzadığı için 1 sahnenin videosu daha uzun bir kliple değiştirildi.');
  }
});

/* ---------- 6. seçici rozetleri ---------- */
test('seçici: Kırpılır / Sahneden kısa / Kullanılıyor rozetleri ve aria-label (TR + EN)', () => {
  for (const EN of [false, true]) {
    const s0 = sahne('office desk', 8), s1 = sahne('team call', 8), c = kur(taslak([s0, s1, sahne('x')]), { EN }), o = otoKur(c);
    const iyi = dik(12), yat = yatay(12), kisa = dik(4), kullan = dik(12);
    onbellek(c, o, '9:16', { 'office desk': [iyi, yat, kisa, kullan] });
    koy(c, s1, kullan);
    const izgara = c.el('div');
    c.SK = { i: 0, tur: 'video', sonuc: [iyi, yat, kisa, kullan], izgara };
    c.izgaraYaz(0, false);
    const rozet = (b) => b.cocuk.filter((x) => x.className === 'kr-stok-rozetler').flatMap((x) => x.cocuk.map((y) => [y.textContent, y.className]));
    const [b0, b1, b2, b3] = izgara.cocuk;
    assert.deepEqual(rozet(b0), []);
    assert.deepEqual(rozet(b1), [[EN ? 'Cropped' : 'Kırpılır', 'kr-stok-rozet kr-stok-rozet-uyari']]);
    assert.deepEqual(rozet(b2), [[EN ? 'Shorter than scene' : 'Sahneden kısa', 'kr-stok-rozet kr-stok-rozet-uyari']]);
    assert.deepEqual(rozet(b3), [[EN ? 'In use' : 'Kullanılıyor', 'kr-stok-rozet']]);
    assert.equal(b3.className, 'kr-stok-foto kr-stok-kullanimda');
    assert.equal(b0.className, 'kr-stok-foto');
    assert.ok(b1.oz['aria-label'].endsWith(EN ? ' · Cropped' : ' · Kırpılır'));
    assert.ok(b2.oz['aria-label'].endsWith(EN ? ' · Shorter than scene' : ' · Sahneden kısa'));
    assert.ok(b3.oz['aria-label'].endsWith(EN ? ' · In use' : ' · Kullanılıyor'));
    assert.ok(!/ · (Cropped|Kırpılır)/.test(b0.oz['aria-label']));
    /* rozet kutusu ekran okuyucudan gizli (metin aria-label'da) */
    assert.equal(b1.cocuk.find((x) => x.className === 'kr-stok-rozetler').oz['aria-hidden'], 'true');
    assert.equal(izgara.oz['data-yon'], 'portrait');
  }
});

test('video sayfası satırı (medyaSatir): yüklü klip sahneden belirgin kısaysa ipucu künyenin kardeşi olarak çizilir, s.vkisa yazılır (TR + EN)', () => {
  for (const EN of [false, true]) {
    const s = [sahne('office desk'), sahne('team call'), sahne('city street'), sahne('desk lamp'), sahne('night sky'), sahne('son')];
    const c = kur(taslak(s), { EN });
    otoKur(c);
    /* DOM yardımcıları sahte; medyaSatir, medyaTur, medyaAd ve tekil gerçek */
    Object.assign(c, { ikon: () => c.el('svg'), satirKunye: () => c.el('p', 'kr-gorsel-kunye', 'künye') /* kv2ux6: satırın tek satır künyesi */, kunye: () => c.el('p', 'kr-gorsel-kunye', 'künye'),
      dugme: (cls) => c.el('button', cls), alakasizKapat() {}, degisAc() {}, alakasizEkle() {},
      /* K3: bayrak kapalı = kütüphane düğmesi yok, satır eskisiyle aynı */
      kutAcik: () => false, kutDugme: () => c.el('button', 'kr-kut-ac'),
      /* kvux10 (AK-E1): görselsiz karenin palet rengi ayrı testte (studyo-kvux10); burada yalnız hangi karede çağrıldığı */
      medyaRenk: (sw) => { sw.paletRengi = true; } });
    vm.runInContext(['medyaSatir', 'medyaTur', 'medyaAd', 'tekMi', 'tekil'] /* gkux16: tekil tekMi'ye bakar */.map(fonk).join('\n'), c);
    /* sahne 5 sn + 0,5 sn geçiş = 5,5 sn. 12 sn yeter (0); 4,5 sn biraz kısa, motor son kareyi tutar (1); 4,2 sn başa sarar (2); 2 sn çok kısa (3) */
    koy(c, s[0], dik(), 12); koy(c, s[1], dik(), 4.5); koy(c, s[2], dik(), 4.2); koy(c, s[3], dik(), 2);
    s[4].gorsel = { thumb: 'https://images.pexels.com/photos/1/a.jpeg' }; s[4].vkisa = true;
    assert.deepEqual(s.slice(0, 4).map((x) => c.vidSureSinif(x.video, x)), [0, 1, 2, 3]);
    const satirlar = s.map((x, i) => c.medyaSatir(x, i)), bilgi = satirlar.map((k) => k.cocuk.find((y) => y.className === 'kr-medya-bilgi'));
    /* kvux10: palet rengi yalnız görselsiz sahnenin karesinde (videolu ve fotoğraflı satırda kare yok ya da renk değil) */
    assert.deepEqual(satirlar.map((k) => k.cocuk.some((y) => y.paletRengi === true)), [false, false, false, false, false, true]);
    const sinif = bilgi.map((b) => b.cocuk.map((y) => y.className));
    assert.deepEqual(sinif.slice(0, 2), [['kr-medya-tur', 'kr-gorsel-kunye'], ['kr-medya-tur', 'kr-gorsel-kunye']]);
    /* ipucu .kr-medya-bilgi'nin doğrudan çocuğu: künyenin (tek satır + üç nokta) içinde değil, ardında */
    assert.deepEqual(sinif.slice(2, 4), [['kr-medya-tur', 'kr-gorsel-kunye', 'kr-video-kisa'], ['kr-medya-tur', 'kr-gorsel-kunye', 'kr-video-kisa']]);
    assert.deepEqual(bilgi[2].cocuk[1].cocuk, []);
    assert.equal(bilgi[2].cocuk[2].tag, 'span');
    assert.equal(bilgi[2].cocuk[2].textContent, EN ? 'This clip is shorter than the scene, so it loops. Pick a longer clip or shorten the scene.' : 'Video sahneden kısa, başa sarar. Daha uzun bir klip seç ya da sahne süresini kısalt.');
    /* fotoğraflı ve boş sahnede ipucu yok; eski s.vkisa temizlenir */
    assert.deepEqual(sinif[4], ['kr-medya-tur', 'kr-gorsel-kunye']);
    assert.deepEqual(sinif[5], ['kr-medya-tur']);
    assert.deepEqual(s.map((x) => x.vkisa), [false, false, true, true, false, false]);
    /* satır çizildikten sonra süre denetimi aynı sonucu bulur: boşuna yeniden çizim yok */
    c.vidSureIsle(true);
    assert.deepEqual(c.k.satir, []);
    /* sahne kısalınca ipucu kalkar: yalnız değişen satır yenilenir */
    s[2].secs = 3;
    c.vidSureIsle(true);
    assert.deepEqual(c.k.satir, [2]);
    assert.deepEqual(c.medyaSatir(s[2], 2).cocuk.find((y) => y.className === 'kr-medya-bilgi').cocuk.map((y) => y.className), ['kr-medya-tur', 'kr-gorsel-kunye']);
    assert.equal(s[2].vkisa, false);
  }
});

test('kaynak: seçici araması oran + süre gönderir, önbellek anahtarı oranı içerir; bağlantı noktaları ve metinler yerinde', () => {
  assert.ok(KURGU.includes("(vid?'&aspect='+encodeURIComponent(asp)+(sv?'&secs='+sv:''):'')"));
  assert.ok(KURGU.includes("var an=(vid?'v|'+asp+'|':'')"));
  assert.match(fonk('oranSec'), /guncelle\(\{tercih:true\}\);kirpNot\(\);vidOranDegis\(\)/);
  assert.match(KURGU, /if\(hd!==x\.s\.secs\)\{[^\n]*vidSureBak\(\)/);
  assert.match(KURGU, /si\.addEventListener\('change',function\(\)\{[^\n]*vidSureIsle\(true\)/);
  /* kırpma notu videoları da söyler */
  assert.ok(KURGU.includes('Oran değişti; fotoğraf ve videolar yeni orana göre kırpılır.'));
  assert.ok(KURGU.includes('Aspect ratio changed; photos and videos are cropped to fit.'));
  /* satır ipucu */
  assert.ok(fonk('videoSatir').includes("'kr-video-kisa',T('Video sahneden kısa, başa sarar. Daha uzun bir klip seç ya da sahne süresini kısalt.','This clip is shorter than the scene, so it loops. Pick a longer clip or shorten the scene.')"));
  assert.match(fonk('videoSatir'), /s\.vkisa=vidSureSinif\(v,s\)>=2/);
  /* video sayfasında satırı medyaSatir çizer (gorselSatir VID'de ona döner): ipucu ve s.vkisa orada da var */
  assert.match(fonk('gorselSatir0'), /^function gorselSatir0\(s,i\)\{\s*if\(VID\)return medyaSatir\(s,i\);/);
  /* K3 sarmalayıcısı VID'de gorselSatir0'ın (medyaSatir) sonucunu olduğu gibi döner */
  assert.match(fonk('gorselSatir'), /^function gorselSatir\(s,i\)\{\s*var k=gorselSatir0\(s,i\);\s*if\(VID\|\|s\.video&&s\.video\.hazir\)return k;/);
  assert.match(fonk('medyaSatir'), /s\.vkisa=t==='video'&&vidSureSinif\(s\.video,s\)>=2;/);
  assert.ok(fonk('medyaSatir').includes("if(s.vkisa)bl.appendChild(el('span','kr-video-kisa',T('Video sahneden kısa, başa sarar. Daha uzun bir klip seç ya da sahne süresini kısalt.','This clip is shorter than the scene, so it loops. Pick a longer clip or shorten the scene.')));"));
  /* dosya ölçüsü (fw/fh) yalnız bellekte: taslak kaydına (medyaAl, 8192 bayt bütçe) yazılmaz */
  assert.match(fonk('vidKoy'), /fw:\+\(ve&&ve\.videoWidth\)/);
  assert.doesNotMatch(fonk('medyaAl'), /\bf[wh]\b/);
  /* elle seçim kalıcıdır: seçiciden/“Başka video”dan gelen klip s.elle alır */
  assert.match(fonk('vidSec'), /s\.elle=true;s\.oto=false;vidKoy\(s,v,ve\)/);
  assert.match(fonk('baskaVideo'), /s\.elle=true;vidKoy\(s,v,ve\)/);
});

/* ---------- 7. motor: son kareyi tutma ---------- */
function motorKur() {
  const c = {};
  vm.createContext(c);
  vm.runInContext([
    `class HTMLVideoElement {
      constructor(d) { this.duration = d; this._t = 0; this.paused = true; this.ended = false; this.seeking = false; this.loop = true; this.oynat = 0; this.sarma = []; }
      get currentTime() { return this._t; }
      set currentTime(x) { this._t = x; this.sarma.push(Math.round(x * 1000) / 1000); this.ended = false; }
      play() { this.oynat++; this.paused = false; return { catch() {} }; }
      pause() { this.paused = true; }
    }`,
    sabit(MOTOR, /const clamp = function \(v, a, b\) \{[^\n]+\};/),
    mfonk('sceneIndex'), mfonk('isVid'), mfonk('vidList'), sabit(MOTOR, /const VID_HOLD = [\d.]+;/), mfonk('vidSpan'), mfonk('syncVid'),
    'this.syncVid = syncVid; this.Vid = HTMLVideoElement; this.VID_HOLD = VID_HOLD;',
  ].join('\n'), c);
  return c;
}
function P(sahneler, tr = 0.5) {
  const starts = []; let t = 0;
  sahneler.forEach((s) => { starts.push(t); t += s.secs; });
  return { scenes: sahneler, starts, total: t, tpl: { tr } };
}

test('motor syncVid: klip sahneden biraz kısaysa başa sarmaz, son karesi tutulur; çok kısaysa eskisi gibi döner', () => {
  const m = motorKur();
  /* 5 sn klip, 5,5 sn (son) sahne: taşma 0,5 → tut */
  let v = new m.Vid(5), p = P([{ secs: 5.5, img: v }]);
  m.syncVid(p, 2, true);
  assert.equal(v.loop, false);
  assert.deepEqual(duz(v.sarma), [2]);
  assert.equal(v.oynat, 1);
  v._t = 5; v.paused = true; v.ended = true; v.sarma.length = 0; v.oynat = 0;
  m.syncVid(p, 5.2, true);
  /* bitmiş klip son karede: ne başa sarılır ne yeniden oynatılır */
  assert.deepEqual(duz(v.sarma), []);
  assert.equal(v.oynat, 0);
  /* son karenin gerisindeyse 4,95'e (süre − 0,05) getirilir, oynatılmaz */
  v = new m.Vid(5); p = P([{ secs: 5.5, img: v }]); v._t = 1;
  m.syncVid(p, 5.3, true);
  assert.deepEqual(duz(v.sarma), [4.95]);
  assert.equal(v.oynat, 0);
  assert.equal(v.loop, false);
  /* duraklatılmış önizlemede de aynı kare */
  v = new m.Vid(5); p = P([{ secs: 5.5, img: v }]);
  let cizim = 0;
  m.syncVid(p, 5.4, false, () => { cizim++; });
  assert.deepEqual(duz(v.sarma), [4.95]);
  assert.equal(cizim, 1);

  /* 5 sn klip, 9 sn sahne: taşma 4 → döner (loop açık, hedef zaman % süre) */
  v = new m.Vid(5); p = P([{ secs: 9, img: v }]);
  m.syncVid(p, 6, true);
  assert.equal(v.loop, true);
  assert.deepEqual(duz(v.sarma), [1]);
  assert.equal(v.oynat, 1);
});

test('motor syncVid: tutma payı sahne + sonraki geçiş üzerinden; sınır VID_HOLD', () => {
  const m = motorKur();
  /* son olmayan sahne: klip 5 + 0,5 geçiş boyunca görünür. 5 sn klip, 5,5 sn sahne → taşma 1,0 → tut */
  let v = new m.Vid(5), p = P([{ secs: 5.5, img: v }, { secs: 3, img: null }]);
  m.syncVid(p, 5.7, true);
  assert.equal(v.loop, false);
  assert.deepEqual(duz(v.sarma), [4.95]);
  assert.equal(v.oynat, 0);
  /* geçiş bitince klip istenmez: duraklatılır */
  v.paused = false;
  m.syncVid(p, 6.2, true);
  assert.equal(v.paused, true);
  /* sınır: taşma 1,2 tut, 1,3 dön */
  const dene = (secs) => { const x = new m.Vid(5); m.syncVid(P([{ secs, img: x }]), 1, true); return x.loop; };
  assert.equal(m.VID_HOLD, 1.2);
  assert.deepEqual([5, 6, 6.2, 6.3, 7].map(dene), [false, false, false, true, true]);
  /* süresi henüz bilinmeyen klipte loop'a dokunulmaz */
  const y = new m.Vid(NaN);
  m.syncVid(P([{ secs: 5, img: y }]), 1, true);
  assert.equal(y.loop, true);
});

test('istemci ipucu = motor davranışı: yüklü klipte "sahneden kısa" yalnız motor başa saracaksa', () => {
  const m = motorKur();
  for (const tr of [0.4, 0.5, 0.7]) for (const son of [false, true]) for (const secs of [3, 4.5, 6, 8, 12]) for (const d of [2.5, 3.2, 4, 4.9, 5.4, 6.3, 7.25, 9, 11.6, 13]) {
    const s = sahne('a', secs), c = kur(taslak(son ? [sahne('b'), s] : [s, sahne('b')]), { tr });
    const v = new m.Vid(d), sah = son ? [{ secs: 5, img: null }, { secs, img: v }] : [{ secs, img: v }, { secs: 5, img: null }];
    m.syncVid(P(sah, tr), (son ? 5 : 0) + tr + 0.1, true);
    assert.equal(c.vidSureSinif({ el: { duration: d }, dur: Math.round(d) }, s) >= 2, v.loop, JSON.stringify({ tr, son, secs, d }));
  }
});

test('motor: templates geçiş süresini (tr) dışa verir; istemci vidGecis bunu okur', () => {
  assert.match(MOTOR, /const templates = Object\.keys\(TPL\)\.map\(function \(k\) \{[^\n]*\btr: t\.tr\b[^\n]*\}\);/);
  assert.match(fonk('vidGecis'), /tplO\(st\.t\.template\)/);
  /* vidAc loop'u açık kurar; karar motorda (her eşitlemede v.loop = sarılacak mı) */
  assert.match(mfonk('syncVid'), /if \(d && v\.loop !== wrap\) v\.loop = wrap;/);
});
