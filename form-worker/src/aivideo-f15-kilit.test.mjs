// node --test src/aivideo-f15-kilit.test.mjs — F15 §2 üretim kilidi (istemci, aivideo.js + aivideo.css).
// Üretim (plan / İstemi geliştir / yaratıcı sahne kodları) sürerken form alanları, logo paneli ve örnek döşemeleri kilitlenir;
// yalnız kilidin kendi kapattığı alanlar açılır; bitir() her yolda kilidi açar (başarı istisnası, kuyruk iptali, ret, bfcache).
// vm: kilit() ve logo o.kilit() sahte DOM ile çalıştırılır; geri kalanı kaynak dizgisi denetimi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/aivideo.js');
const CSS = oku('assets/aivideo.css');

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    /* AX2: yorumlar atlanır (yorumdaki tek kesme işareti, ör. "E3'", dizge sanılmaz) */
    if (c === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? src.length : e + 1; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}

/* ---------- sahte DOM ---------- */
class E {
  constructor(ad, ozel = {}) { this.ad = ad; this.disabled = false; this.hidden = false; this.at = {}; this.textContent = ''; Object.assign(this, ozel) }
  setAttribute(k, v) { this.at[k] = String(v) }
  getAttribute(k) { return k in this.at ? this.at[k] : null }
  hasAttribute(k) { return k in this.at }
  removeAttribute(k) { delete this.at[k] }
  focus() { this.ctx.d.activeElement = this }
}
function kur({ odak = 'konu', iptalGizli = false, ornek = true, puIstVar = true } = {}) {
  const ctx = { d: { activeElement: null } };
  const yap = (ad, oz) => { const e = new E(ad, oz); e.ctx = ctx; return e };
  const konu = yap('konu'), sure = yap('sure'), zatenKapali = yap('zatenKapali', { disabled: true }), geriAl = yap('geriAl');
  const gonder = yap('gonder'), gel = yap('gel'), iptal = yap('iptal', { hidden: iptalGizli }), puGirdi = yap('puGirdi');
  const formOge = [konu, sure, zatenKapali, geriAl, gonder, gel, iptal, puGirdi];
  const f = yap('form'); f.querySelectorAll = () => formOge;
  const logoCagri = [], ornCagri = [];
  Object.assign(ctx, {
    f, gonder, gel, iptal, kb: yap('kb', { hidden: true }), adim: yap('adim'), ornK: ornek ? yap('ornK') : null,
    puIst: puIstVar ? { kok: { contains: (e) => e === puGirdi } } : null,
    o: { logo: { kilit: (q) => logoCagri.push(q) } },
    AR: { ornekKilit: (k, q) => ornCagri.push([k && k.ad, q]) },
  });
  vm.createContext(ctx);
  vm.runInContext(kes(JS, 'function kilit(k,m){'), ctx);
  const ad = { konu, sure, zatenKapali, geriAl, gonder, gel, iptal, puGirdi };
  if (odak) ctx.d.activeElement = ad[odak];
  return { ctx, ...ad, logoCagri, ornCagri };
}

test('F15 kilit(): yalnız açık alanları kapatır, işaretler; gonder/gel/iptal/puan alanına dokunmaz; açarken yalnız kendi kapattığını açar', () => {
  const s = kur();
  s.ctx.kilit(true, 'MESAJ');
  for (const e of [s.konu, s.sure, s.geriAl]) { assert.equal(e.disabled, true, e.ad); assert.ok(e.hasAttribute('data-av-kilit'), e.ad) }
  assert.equal(s.zatenKapali.disabled, true);
  assert.ok(!s.zatenKapali.hasAttribute('data-av-kilit'), 'önceden kapalı alan işaretlenmez');
  for (const e of [s.gonder, s.gel, s.iptal, s.puGirdi]) { assert.equal(e.disabled, false, e.ad + ' kapanmaz'); assert.ok(!e.hasAttribute('data-av-kilit')) }
  assert.ok(s.ctx.f.hasAttribute('data-av-kilit'), 'formda kilit işareti (CSS)');
  assert.deepEqual(s.ornCagri, [['ornK', true]], 'UX bölüm 4: örnek döşemeleri AR.ornekKilit ile gerçekten kapanır');
  assert.equal(s.ctx.kb.textContent, 'MESAJ'); assert.equal(s.ctx.kb.hidden, false);
  assert.deepEqual(s.logoCagri, [true], 'logo paneli kilitlenir');
  s.ctx.kilit(false);
  for (const e of [s.konu, s.sure, s.geriAl]) { assert.equal(e.disabled, false, e.ad); assert.ok(!e.hasAttribute('data-av-kilit')) }
  assert.equal(s.zatenKapali.disabled, true, 'kilitten önce kapalı olan kapalı kalır');
  assert.ok(!s.ctx.f.hasAttribute('data-av-kilit'));
  assert.deepEqual(s.ornCagri, [['ornK', true], ['ornK', false]]);
  assert.equal(s.ctx.kb.textContent, ''); assert.equal(s.ctx.kb.hidden, true);
  assert.deepEqual(s.logoCagri, [true, false]);
});

test('F15 kilit(): odak kilitlenen alandaysa Vazgeç\'e, Vazgeç gizliyse adım satırına taşınır; gönder düğmesindeyse yerinde kalır', () => {
  const a = kur({ odak: 'konu' });
  a.ctx.kilit(true, 'x');
  assert.equal(a.ctx.d.activeElement, a.iptal, 'odak Vazgeç');
  const b = kur({ odak: 'sure', iptalGizli: true });
  b.ctx.kilit(true, 'x');
  assert.equal(b.ctx.d.activeElement, b.ctx.adim, 'odak adım satırı');
  assert.equal(b.ctx.adim.tabIndex, -1, 'adım satırı programla odaklanabilir');
  const c = kur({ odak: 'gonder' });
  c.ctx.kilit(true, 'x');
  assert.equal(c.ctx.d.activeElement, c.gonder, 'gönder düğmesi kilitlenmez, odak kalır');
  const e = kur({ odak: 'zatenKapali' });
  e.ctx.kilit(true, 'x');
  assert.equal(e.ctx.d.activeElement, e.zatenKapali, 'kilidin işaretlemediği alanda odak taşınmaz');
});

test('F15 kilit(): örnek kökü ve puan kartı yoksa da çalışır', () => {
  const s = kur({ ornek: false, puIstVar: false });
  s.ctx.kilit(true, 'x');
  assert.equal(s.puGirdi.disabled, true, 'puan kartı yokken o alan da sıradan form alanı');
  s.ctx.kilit(false);
  assert.equal(s.puGirdi.disabled, false);
});

test('F15 logo o.kilit(): girdi + kaldır + ayar girdileri kapanır; açılınca logo bileşeni yoksa dosya girdisi kapalı kalır; goster kilidi açmaz', () => {
  const L = kes(JS, 'o.kilit=function(q){');
  const yap = (ad) => ({ ad, disabled: false });
  const i = yap('i'), sil = yap('sil'), r1 = yap('by'), r2 = yap('kn1');
  for (const h of [true, false]) {
    const ctx = { o: {}, i, sil, ay: { querySelectorAll: () => [r1, r2] }, w: { SmcAvDisa: h ? { logoCiz() {} } : {} } };
    vm.createContext(ctx);
    vm.runInContext(L, ctx);
    ctx.o.kilit(true);
    assert.equal(ctx.o.kilitli, true);
    for (const e of [i, sil, r1, r2]) assert.equal(e.disabled, true, e.ad);
    ctx.o.kilit(false);
    assert.equal(ctx.o.kilitli, false);
    assert.equal(i.disabled, !h, 'dosya girdisi yalnız logo bileşeni varsa açılır');
    for (const e of [sil, r1, r2]) assert.equal(e.disabled, false, e.ad);
  }
  assert.ok(JS.includes('i.disabled=!hazir||o.kilitli;'), 'goster() kilitliyken dosya girdisini açmaz');
  assert.ok(JS.includes("function(){if(o.kilitli)return;o.blob=null;o.bmp=null;"), 'Logoyu kaldır kilitliyken çalışmaz');
  assert.ok(JS.includes('o.kilitli=false;o.kilit=function(q){'));
});

test('F15 bağlantılar: mesgulYap kilitler (geliştirmede KB.g), bitir açar, yaratıcı kod aşamasında kilit sürer (KB.k), korumalar', () => {
  const B = kes(JS, 'function baslangic(');
  assert.ok(kes(B, 'function mesgulYap(b,G){').endsWith('iptal.hidden=false;kilit(true,b===gel?KB.g:KB.u)}'), 'mesgulYap kilitler');
  assert.ok(kes(B, 'function bitir(){').endsWith(';kilit(false)}'), 'bitir kilidi açar');
  assert.ok(B.includes('iptal.hidden=true;kb.textContent=KB.k;'), 'K2: kod aşamasında kilit sürer, yalnız bilgi değişir');
  assert.ok(B.includes('function ornSec(k){if(mesgul)return;') && B.includes('ornK=AR.ornekler({EN:EN,sec:ornSec})') && B.includes('AR.ornekCip({EN:EN,sec:ornSec})'), 'örnek döşemesi ve çipi kilitliyken istemi değiştirmez (AX15: ortak ornSec)');
  assert.ok(B.includes('function(){if(!mesgul)acBoya(b,t,function(){return mesgul})}'), 'son proje düğmesi kilitliyken açılmaz (ertelenen açılışta da yeniden bakılır)');
  assert.ok(B.includes('function(){if(mesgul)return;if(!w.indexedDB)'), 'taslaklar düğmesi kilitliyken açılmaz');
  assert.ok(B.includes("el('p','ipucu av-kilit-bilgi')"), 'bilgi satırı');
  /* AX4 (O4): kilit satırı canlı bölge değil; başlangıç duyurusu işi başlatan yerde tek sefer (aynı metin iki kez okunmaz) */
  assert.doesNotMatch(B, /kb\.setAttribute\('(role|aria-live)'/);
});

test('F15 bilgi metinleri TR/EN (tasarım §2)', () => {
  const m = JS.match(/var KB=\{u:T\('([^']*(?:\\'[^']*)*)','([^']*(?:\\'[^']*)*)'\),g:T\('([^']*(?:\\'[^']*)*)','([^']*(?:\\'[^']*)*)'\),k:T\('([^']*(?:\\'[^']*)*)','([^']*(?:\\'[^']*)*)'\)\};/);
  assert.ok(m, 'KB tablosu');
  assert.equal(m[1], 'Video hazırlanıyor. Değiştirmek istersen Vazgeç’e bas.'); assert.equal(m[2], 'Your video is being prepared. To change something, press Cancel.'); /* AX4 A 4.4: "sonraki videoya uygulanır" iddiası yok */
  assert.doesNotMatch(m[1] + m[2], /sonraki video|next video/);
  assert.match(m[3], /^Form, sonuç hazır olunca/); assert.match(m[4], /^The form unlocks again/); /* UX bölüm 4 inceleme (O5): fiil düğmede, kilit satırı yalnız ne zaman açılacağını söyler */
  assert.match(m[5], /^Sahneler hazırlanıyor; kredi harcandı/); assert.match(m[6], /^Scenes are being prepared; credits are spent/);
  for (const t of m.slice(1)) assert.ok(t.length > 20 && t.length < 160, t);
});

test('F15 çıkış yolları: başarı istisnası, kuyruk iptali (null), ret ve bfcache kilidi açık bırakmaz; logo anlık görüntüsü', () => {
  const B = kes(JS, 'function baslangic(');
  assert.ok(B.includes("}catch(_){bitir();hakTaze();yaz('not not-hata',hataYazi({kod:'invalid_output'}));not.focus()}}"), 'başarı işleyicisi try/catch ile sarılı (hata notu odak alır; kaux4 inceleme: plan alındı, hap bir kez tazelenir)');
  assert.match(B, /\.then\(function\(m\)\{[^}]*if\(m===null\)dur\(\);if\(m!==null\)ac\(m\)\}\)\.catch\(function\(e\)\{dur\(e\|\|\{\}\)\}\)/);
  /* dur(): null → bilgi notu, hata → hata notu; her ikisinde bitir() */
  const D = B.match(/var dur=(function\(e\)\{bitir\(\);yaz\([^;]*\);if\(e\)not\.focus\(\)(?:;hakTaze\(\))?\});/); /* puan turu 3: hata notu odak alır */
  assert.ok(D, 'dur tanımı');
  const yazilan = [];
  const ctx = { bitti: 0, odak: 0, tazele: 0, not: { focus() { ctx.odak++ } }, bitir() { ctx.bitti++ }, hakTaze() { ctx.tazele++ }, yaz: (s, m) => yazilan.push([s, m]), hataYazi: (e) => 'H:' + (e.kod || ''), T: (tr) => tr };
  vm.createContext(ctx);
  const dur = vm.runInContext('(' + D[1] + ')', ctx);
  dur(); dur({ kod: 'llm_fail' }); dur({});
  assert.equal(ctx.bitti, 3);
  assert.equal(ctx.tazele, 3, 'kaux4: her dur yolunda hap bir kez tazelenir');
  assert.equal(ctx.odak, 2, 'yalnız hata yolunda odak');
  assert.deepEqual(yazilan, [['not', 'Sahne hazırlığı durduruldu.'], ['not not-hata', 'H:llm_fail'], ['not not-hata', 'H:']]);
  assert.ok(B.includes("w.addEventListener('pageshow',function(e){if(e.persisted&&mesgul&&f.isConnected){if(aktif)vazgec();else bitir()}});"), 'bfcache dönüşü');
  assert.ok(B.includes('lgA={blob:o.logo.blob,bmp:o.logo.bmp,ayar:o.logo.ayar}') && B.includes('logo:lgA.blob,logoBmp:lgA.bmp,logoAyar:lgA.ayar'), 'logo gönderim anındaki haliyle düzenleyiciye geçer');
});

test('F15 CSS: kilitli radyo çipi soluk, örnek döşemesi etkisiz, bilgi satırı gizlenebilir; ham renk yok', () => {
  const i = CSS.indexOf('/* F15 üretim kilidi');
  assert.ok(i >= 0);
  const blok = CSS.slice(i, CSS.indexOf('/* F13-1', i));
  assert.ok(blok.includes('form[data-av-kilit] .av-secici input:disabled+label{color:var(--ink2);cursor:not-allowed}'));
  assert.ok(!blok.includes('.av-ornekler[aria-disabled="true"]'), 'UX bölüm 4: grup soluk + pointer-events:none kalktı (klavyeyle basılabiliyordu)');
  assert.ok(CSS.includes('.av-ornek:disabled{opacity:.55;cursor:not-allowed}'), 'yerel disabled örnek soluk');
  assert.ok(blok.includes('.av-kilit-bilgi[hidden]{display:none}'));
  assert.ok(!/#[0-9a-f]{3,8}\b|rgb\(|z-index/i.test(blok), 'ham renk / z-index yok');
});
