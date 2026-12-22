// SMC AI Video UX bölüm 10 (22.12): Sahneler + AI ile düzelt (B02, B03, B05; ortak dil O6, O9, O10, O12).
//   B02-1: sahne kartında görünür ↑ / ↓ + "✦ Yeniden yaz"; Kopyala ve Sil "Diğer" açılır menüsünde (kit ck-acilir + data-ck-acilir-liste:
//          klavye okları, Esc, odak dönüşü kitten; liste her çizimde ck.baslat ile bağlanır). 390'da tek satır.
//   B02-2 (O10): sahne silme onaysız; sahne bellekte, kit eylemli toast "Sahne n silindi." + "Geri al" aynı sıraya koyar, odak sahnede.
//   B02-3/4 (O9, O12): Tür/Bölüm/Geçiş/Efekt/Süre "Sahne ayarları" katlamasında (details), select'ler kit ck-secim; "1 vuruş = 60/BPM sn"
//          yerine "Yaklaşık 2,1 sn · ritim: dakikada 117 vuruş", kart başlığında "≈ 2,1 sn".
//   B05-1/3: "Tümünü düzelt" bölümün tek eylemi (btn-ana, data-birincil yok → amber değil), örnek kipte pasif + neden altında; talimat n / 300.
//   Sahne verisi, AI düzelt isteği/kredisi ve sahne motoru değişmez.
// aivideo-sahne-kart.js f1 (yeni), aivideo.js f61, aivideo.css f43.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) {
    Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false,
      type: '', value: '', open: false, parentNode: null, selectedIndex: 0 });
  }
  _ayir(c) { if (c.parentNode) { const p = c.parentNode; p.children = p.children.filter((x) => x !== c); } }
  appendChild(c) { this._ayir(c); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { this._ayir(c); const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  get classList() {
    const n = this;
    return { add: (x) => { if (!(' ' + n.className + ' ').includes(' ' + x + ' ')) n.className = (n.className + ' ' + x).trim(); },
      contains: (x) => (' ' + n.className + ' ').includes(' ' + x + ' ') };
  }
  get options() { return this.children.filter((c) => c.tagName === 'OPTION'); }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  yay(t) { let n = this; while (n) { (n.dinle[t] || []).forEach((f) => f.call(n, { type: t, target: this })); n = n.parentNode; } }
  click() { this.yay('click'); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  sinifli(s) { return this.hepsi((x) => x.classList.contains(s)); }
  querySelector(s) {
    if (s === 'select') return this.hepsi((x) => x.tagName === 'SELECT')[0] || null;
    if (s === 'p.ipucu') return this.hepsi((x) => x.tagName === 'P' && x.classList.contains('ipucu'))[0] || null;
    throw new Error('desteklenmeyen seçici ' + s);
  }
}
const doc = { createElement: (ad) => new Dugum(ad) };
const ikonlar = [];
const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const KK = req(KOK + 'assets/aivideo-sahne-kart.js');
const SRC = oku('assets/aivideo-sahne-kart.js'), JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css');
const kur = (EN, ek) => KK.kur({ d: doc, EN, ikon: (ad, sinif) => { const s = new Dugum('svg'); s.className = sinif; ikonlar.push(ad); return s; }, ...(ek || {}) });
const el = (ad, sinif, ek) => { const e = doc.createElement(ad); if (sinif) e.className = sinif; return Object.assign(e, ek || {}); };
/* aivideo.js alanK taklidi: label + kontrol + (ipucu) */
function alanK(etiket, kontrol, ipucu) {
  const k = el('div', 'alan-k'), l = el('label'); l.textContent = etiket; k.appendChild(l); k.appendChild(kontrol);
  if (ipucu) { const p = el('p', 'ipucu'); p.textContent = ipucu; k.appendChild(p); }
  return k;
}
function secimYap(liste, deger) {
  const s = el('select'); liste.forEach(([v, ad], i) => { const o = el('option'); o.value = v; o.textContent = ad; s.appendChild(o); if (v === deger) s.selectedIndex = i; }); return s;
}

/* ---------- ritim (O12) ---------- */
test('ritim: kart hapı ≈ saniye, Süre yardımı insan dilinde (TR virgül, EN nokta); formül/BPM metni yok', () => {
  const tr = kur(false).ritim(4, 117), en = kur(true).ritim(4, 117);
  assert.equal(tr.hap, '≈ 2,1 sn'); assert.equal(tr.yardim, 'Yaklaşık 2,1 sn · ritim: dakikada 117 vuruş');
  assert.equal(en.hap, '≈ 2.1 s'); assert.equal(en.yardim, 'About 2.1 s · tempo: 117 beats per minute');
  assert.equal(kur(false).ritim(8, 120).hap, '≈ 4 sn');
  assert.ok(Math.abs(tr.sn - 4 * 60 / 117) < 1e-9, 'süre = vuruş × 60 / BPM (yalnız hesapta)');
  assert.equal(kur(false).ritim(4, 0).hap, '≈ 2 sn', 'geçersiz bpm metni bozmaz');
  for (const x of [SRC, JS]) assert.ok(!/60\/BPM/.test(x.replace(/\/\*[\s\S]*?\*\//g, '')), 'arayüz metninde formül yok');
  assert.ok(!JS.includes("T('Vuruş','Beats')") && JS.includes("T('Süre (vuruş)','Length (beats)')"), 'alan adı Süre (vuruş)');
  assert.ok(JS.includes("var hp=function(v){return KK.ritim(v,P.film.bpm).hap}"), 'kart başlığı hapı saniye');
});

/* ---------- eylem satırı + Diğer menüsü (B02-1) ---------- */
test('eylem: görünür ↑ ↓ Yeniden yaz + Diğer; Kopyala/Sil kit açılır menüsünde (liste kipi, aria-controls, label-in-name)', () => {
  const cag = [];
  const E = kur(false).eylem({ no: 2, ilk: false, son: false, ai: true, kopyaOk: true, silOk: true,
    yukari: () => cag.push('y'), asagi: () => cag.push('a'), yeniden: () => cag.push('r'), kopya: () => cag.push('k'), sil: () => cag.push('s') });
  assert.equal(E.kok.className, 'av-eylem av-sahne-eylem');
  assert.deepEqual(E.kok.children.map((c) => c.className), ['btn btn-cizgi btn-kucuk av-sahne-tasi', 'btn btn-cizgi btn-kucuk av-sahne-tasi', 'btn btn-cizgi btn-kucuk av-ai', 'ck-acilir av-sahne-diger'], 'görünür 3 eylem + Diğer (eskiden 5 eşit düğme)');
  assert.deepEqual([E.yuk, E.asa, E.yen, E.diger, E.kop, E.sil].map((b) => b.getAttribute('data-k')), ['yukari', 'asagi', 'revize', 'diger', 'kopya', 'sil']);
  assert.ok([E.yuk, E.asa, E.yen, E.diger, E.kop, E.sil].every((b) => b.tagName === 'BUTTON' && b.type === 'button'));
  assert.equal(E.yuk.getAttribute('aria-label'), 'Sahne 2 yukarı taşı'); assert.equal(E.yuk.getAttribute('title'), 'Yukarı taşı');
  assert.equal(E.asa.getAttribute('aria-label'), 'Sahne 2 aşağı taşı');
  assert.equal(E.yen.textContent, '✦ Yeniden yaz'); assert.equal(E.yen.getAttribute('aria-label'), 'Sahne 2 yeniden yaz');
  // Diğer: kit ck-acilir sözleşmesi
  const dg = E.diger, ac = dg.parentNode, p = ac.children[1];
  assert.ok(dg.hasAttribute('data-ck-acilir') && dg.getAttribute('data-ck-acilir') === '', 'değersiz data-ck-acilir (değer verilirse kit bağlamaz)');
  assert.ok(dg.hasAttribute('data-ck-acilir-liste'), 'klavyeyle açılınca odak ilk öğede');
  assert.equal(dg.getAttribute('aria-expanded'), 'false'); assert.equal(dg.getAttribute('aria-controls'), p.id); assert.ok(/^av-sd-\d+$/.test(p.id));
  assert.equal(p.className, 'ck-acilir__panel'); assert.equal(p.hidden, true);
  assert.equal(dg.textContent, 'Diğer'); assert.ok(dg.getAttribute('aria-label').startsWith('Diğer'), 'erişilebilir ad görünen adla başlar (WCAG 2.5.3)');
  assert.equal(dg.getAttribute('aria-label'), 'Diğer işlemler, sahne 2');
  assert.ok(ikonlar.includes('asagi'), 'Diğer ok ikonu');
  const ul = p.children[0]; assert.equal(ul.className, 'ck-acilir__liste');
  assert.deepEqual(ul.children.map((li) => li.tagName + '>' + li.children[0].className), ['LI>ck-acilir__oge', 'LI>ck-acilir__oge ck-acilir__oge--tehlike av-sil']);
  assert.equal(E.kop.textContent, 'Sahneyi kopyala'); assert.equal(E.sil.textContent, 'Sahneyi sil');
  [E.yuk, E.asa, E.yen, E.kop, E.sil].forEach((b) => b.click());
  assert.deepEqual(cag, ['y', 'a', 'r', 'k', 's']);
  assert.equal(E.yuk.getAttribute('aria-disabled'), null);
});

test('eylem: ilk/son sahne, AI kapalı, sahne sınırı ve tek sahne pasif (aria-disabled, odaklanır); EN metinler', () => {
  const E = kur(true).eylem({ no: 1, ilk: true, son: true, ai: false, kopyaOk: false, silOk: false });
  for (const b of [E.yuk, E.asa, E.yen, E.kop, E.sil]) assert.equal(b.getAttribute('aria-disabled'), 'true');
  assert.equal(E.diger.getAttribute('aria-disabled'), null, 'Diğer hiç pasif olmaz (odak yedeği)');
  assert.equal(E.yuk.getAttribute('aria-label'), 'Move scene 1 up'); assert.equal(E.yen.textContent, '✦ Rewrite');
  assert.equal(E.diger.textContent, 'More'); assert.equal(E.diger.getAttribute('aria-label'), 'More actions, scene 1');
  assert.equal(E.kop.textContent, 'Duplicate scene'); assert.equal(E.sil.textContent, 'Delete scene');
});

test('aivideo.js: eylemler KK.eylem ile; liste her çizimde ck.baslat; Alt+↑/↓ menüde/Diğer\'de sıra değiştirmez; odak yedeği Diğer, katlama açılır', () => {
  assert.ok(JS.includes('var E=KK.eylem({no:i+1,ilk:i===0,son:i===n-1,ai:aiAcik(),kopyaOk:n<S.AV.SAHNE,silOk:n>1,'));
  assert.ok(JS.includes("yeniden:function(){revize([i],tal.value.trim()||T('Bu sahneyi daha çarpıcı ve kısa yaz','Make this scene punchier and shorter'),E.yen)}"), 'Yeniden yaz isteği aynı');
  assert.ok(JS.includes('li.appendChild(E.kok);if(P.pu)li.appendChild(P.pu.sahne(i));'), 'sahne oyları eylem satırının altında kalır');
  assert.ok(JS.includes("liste.appendChild(sahneKart(s,i))});if(w.ck&&typeof w.ck.baslat==='function')w.ck.baslat(liste);"), 'yeni Diğer menüleri kitle bağlanır');
  assert.ok(JS.includes("f=c.querySelector('[data-k=\"diger\"]');var dt=f&&f.closest&&f.closest('details');if(dt)dt.open=true;if(f)f.focus()"), 'odak hedefi katlamadaysa açılır');
  assert.ok(JS.includes("closest('select,textarea,input,.ck-acilir')"), 'menü ve tetikleyicide ok tuşları kitin');
  assert.ok(JS.includes("sahneListe(i+1,'diger')"), 'kopyadan sonra odak kopyanın Diğer düğmesinde');
  assert.ok(!/setAttribute\('data-k','(yukari|asagi|kopya)'\)/.test(JS), 'eski düğme kurulumları kalktı');
  assert.ok(!JS.includes("'btn-cizgi btn-kucuk btn-tehlike av-sil'"));
  assert.ok(JS.includes('KK=w.SmcAvSahneKart&&AR?w.SmcAvSahneKart.kur({d:d,EN:EN,ikon:AR.ikon}):null') && JS.includes('if(!S||!M||!PL||!AR||!KK||'), 'modül yoksa motor yüklenemedi ekranı');
  assert.ok(JS.split('\n').length <= 889, 'aivideo.js satır bütçesi');
});

/* ---------- silme + Geri al (B02-2, O10) ---------- */
test('geriAl: kit eylemli başarı toastu (süresiz → kendiliğinden kapanmaz), metin tek cümle; kit yoksa null', () => {
  let g = null; const fn = () => {}, h = el('h2');
  const t = kur(false, { ck: { toast: (o) => { g = o; return { kapat() {} }; } } }).geriAl({ no: 3, geriFn: fn, odakGeri: h });
  assert.ok(t);
  assert.deepEqual(g, { metin: 'Sahne 3 silindi.', tur: 'basari', eylem: 'Geri al', eylemFn: fn, odakGeri: h });
  kur(true, { ck: { toast: (o) => { g = o; return {}; } } }).geriAl({ no: 1, geriFn: fn });
  assert.equal(g.metin, 'Scene 1 deleted.'); assert.equal(g.eylem, 'Undo');
  assert.equal(kur(false, { ck: {} }).geriAl({ no: 1, geriFn: fn }), null);
});

test('aivideo.js sil: onay penceresi yok (kit varken), sahne bellekte, Geri al aynı sıraya + açık durumlar + odak; kip ve sınır korunur', () => {
  const i0 = JS.indexOf('sil:function(){if(P.film.sahneler.length<=1)'), sil = JS.slice(i0, JS.indexOf("li.appendChild(E.kok)", i0));
  assert.ok(i0 > 0);
  assert.ok(sil.includes("if(w.ck&&typeof w.ck.toast==='function')silGit();else onay("), 'onay yalnız bildirim bileşeni yoksa');
  assert.ok(sil.includes('var pa=P,x=P.film.sahneler.splice(i,1)[0],ac=P.acikSahne.has(i),aa=P.ayarAcik.has(i);'), 'silinen sahne nesnesi + açık durumları bellekte');
  assert.ok(sil.includes("if(!KK.geriAl({no:i+1,odakGeri:sh.querySelector('h2'),geriFn:function(){"), 'Geri al bildirimi; kapatılınca odak Sahneler başlığına');
  assert.ok(sil.includes('if(P!==pa||P.film.sahneler.length>=S.AV.SAHNE||P.film.sahneler.indexOf(x)>=0)'), 'proje değiştiyse, sınır doluysa ya da zaten geri alındıysa yazmaz');
  assert.ok(sil.includes('var b=P.film.sahneler.slice(),j=Math.min(i,b.length);b.splice(j,0,x);if(kipRed(b))return;P.film.sahneler.splice(j,0,x);'), 'aynı sıraya, kip korunarak');
  assert.ok(sil.includes("if(ac)P.acikSahne.add(j);if(aa)P.ayarAcik.add(j);sahneListe(j,'diger');degisti();"), 'açık durumu geri gelir, odak geri gelen sahnede');
  assert.ok(sil.includes("duyur(T('Sahne '+(j+1)+' geri alındı.','Scene '+(j+1)+' restored.'))"));
  assert.ok(sil.includes("sahneListe(Math.min(i,P.film.sahneler.length-1),'diger');degisti();"), 'silince odak yerine gelen sahnede');
  assert.ok(sil.includes("))duyur(T('Sahne '+(i+1)+' silindi.','Scene '+(i+1)+' deleted.'))"), 'toast yoksa duyuru (toast kendisi duyurur, çift duyuru yok)');
  assert.ok(!/onay\(T\('Sahne '\+\(i\+1\)\+' silinsin mi\?'[^;]*,sil,/.test(JS), 'eski doğrudan onay yolu kalktı');
  // açık kümeleri (kart + Sahne ayarları) taşı/kopyala/sil ile birlikte kayar
  assert.ok(JS.includes('AR.acikTakas(P.acikSahne,i,j);AR.acikTakas(P.ayarAcik,i,j);'));
  assert.ok(JS.includes('AR.acikKaydir(P.acikSahne,i+1,1);AR.acikKaydir(P.ayarAcik,i+1,1);'));
  assert.ok(JS.includes('AR.acikKaydir(P.acikSahne,i,-1);AR.acikKaydir(P.ayarAcik,i,-1);'));
  assert.ok(JS.includes('if(!P.ayarAcik)P.ayarAcik=new Set();'));
});

/* ---------- Sahne ayarları katlaması (B02-3/4, O9) ---------- */
test('ayar: details.st-acilir "Sahne ayarları", select\'ler kit ck-secim, Bölüm yoksa atlanır, özet geçiş + efekt, süre yardımı canlı', () => {
  const tur = secimYap([['kinetic', 'Kinetik yazı'], ['data', 'Veri']], 'kinetic'), gec = secimYap([['cut', 'Kesme'], ['push', 'İtme']], 'cut'), ef = secimYap([['yok', 'Yok'], ['spot', 'Spot ışığı']], 'yok');
  const vu = el('input', null, { type: 'number', value: '4' }), vuK = alanK('Süre (vuruş)', vu, 'x'), deg = [];
  let bpm = 117;
  const A = kur(false).ayar({ alanlar: [alanK('Tür', tur), null, alanK('Geçiş', gec), alanK('Efekt', ef), vuK], vu, vuAlan: vuK, bpm: () => bpm, acik: false, degis: (v) => deg.push(v) });
  const det = A.kok;
  assert.equal(det.tagName, 'DETAILS'); assert.equal(det.className, 'st-acilir av-sahne-ayar'); assert.equal(det.open, false, 'varsayılan kapalı: kartta önce metin');
  const sm = det.children[0]; assert.equal(sm.tagName, 'SUMMARY');
  assert.equal(sm.children[0].textContent, 'Sahne ayarları');
  assert.equal(sm.children[1].className, 'st-ozet'); assert.equal(sm.children[1].getAttribute('aria-hidden'), 'true', 'özet görsel; alanlar açılınca okunur');
  assert.equal(sm.children[1].textContent, 'Geçiş: Kesme · Efekt: Yok');
  const iz = det.children[1].children[0]; assert.equal(det.children[1].className, 'st-acilir-ic'); assert.equal(iz.className, 'av-izgara av-sahne-ayar-izgara');
  assert.equal(iz.children.length, 4, 'Bölüm (yaratıcı film) atlandı');
  for (const s of [tur, gec, ef]) { assert.equal(s.parentNode.className, 'ck-secim'); assert.ok(s.classList.contains('ck-girdi')); assert.equal(s.parentNode.parentNode.className, 'alan-k'); }
  assert.equal(vuK.querySelector('p.ipucu').textContent, 'Yaklaşık 2,1 sn · ritim: dakikada 117 vuruş');
  gec.selectedIndex = 1; vu.value = '8'; bpm = 120; gec.yay('change');
  assert.equal(sm.children[1].textContent, 'Geçiş: İtme · Efekt: Yok'); assert.equal(vuK.querySelector('p.ipucu').textContent, 'Yaklaşık 4 sn · ritim: dakikada 120 vuruş');
  vu.value = '40'; vu.yay('change'); assert.equal(vuK.querySelector('p.ipucu').textContent, 'Yaklaşık 4 sn · ritim: dakikada 120 vuruş', 'geçersiz süre yardımı bozmaz');
  det.open = true; det.yay('toggle'); det.open = false; det.yay('toggle'); assert.deepEqual(deg, [true, false]);
  const tek = secimYap([['a', 'A']], 'a'), kap = el('div', 'alan-k'); kap.appendChild(tek); const K = kur(false);
  assert.equal(K.sar(tek), tek); K.sar(tek); assert.equal(kap.children.length, 1); assert.equal(kap.children[0].className, 'ck-secim', 'sar ikinci kez sarmaz'); assert.equal(K.sar(null), null);
  const B = kur(true).ayar({ alanlar: [], acik: true }); assert.equal(B.kok.open, true); assert.equal(B.kok.children[0].children[0].textContent, 'Scene settings');
});

test('aivideo.js: Tür/Bölüm/Geçiş/Efekt/Süre KK.ayar içinde, kart sırası metin → ayarlar → hata → eylemler; seçici değerleri ve change işleyicileri aynı', () => {
  assert.ok(!JS.includes("av-izgara-4") && !CSS.includes('.av-izgara-4'), '4 sütunlu ızgara kalktı');
  assert.ok(JS.includes("ay=KK.ayar({alanlar:[alanK(T('Tür','Type'),tur),yar()?null:alanK(T('Bölüm','Part'),bol),alanK(T('Geçiş','Transition'),gec),alanK(T('Efekt','Effect'),ef),vuK],vu:vu,vuAlan:vuK,bpm:function(){return P.film.bpm},acik:P.ayarAcik.has(i),degis:function(v){if(v)P.ayarAcik.add(i);else P.ayarAcik.delete(i)}})"));
  const k = JS.slice(JS.indexOf('function sahneKart(s,i){'), JS.indexOf('function tasi(i,yon,odakK)'));
  assert.ok(k.indexOf("li.appendChild(alanK(T('Ekran yazısı") < k.indexOf('li.appendChild(ay.kok);li.appendChild(hata);'), 'ekran yazısı ayarlardan önce');
  assert.ok(k.indexOf('li.appendChild(ay.kok)') < k.indexOf('li.appendChild(E.kok)'));
  for (const x of ["tur.addEventListener('change'", "bol.addEventListener('change'", "gec.addEventListener('change'", "ef.addEventListener('change'", "vu.addEventListener('change'"]) assert.ok(k.includes(x), x);
  assert.ok(k.includes("vu.min='1';vu.max='32';vu.step='1';vu.setAttribute('data-k','vurus')"), 'süre sınırları aynı');
  assert.ok(JS.includes("gi.appendChild(alanK(T('Grafik','Chart'),tip));KK.sar(tip);") && JS.includes("ky.k.className='ck-onay';"), 'veri sahnesinde de kit seçim + onay kutusu (O9)');
});

/* ---------- AI ile düzelt (B05-1/3) ---------- */
test('sayac: n / 300, aria-describedby\'a eklenir; sınıra 20 kala ve sınırda birer kez duyurur', () => {
  const ta = el('textarea', null, { id: 'av-a-9', value: '' }); ta.setAttribute('aria-describedby', 'av-a-9-i');
  const duy = [], S = kur(false).sayac({ alan: ta, sinir: 300, duyur: (m) => duy.push(m) });
  assert.equal(S.kok.className, 'ipucu av-sayac'); assert.equal(S.kok.textContent, '0 / 300'); assert.equal(S.kok.id, 'av-a-9-s');
  assert.equal(ta.getAttribute('aria-describedby'), 'av-a-9-i av-a-9-s');
  ta.value = 'ç'.repeat(279); ta.yay('input'); assert.equal(S.kok.textContent, '279 / 300'); assert.deepEqual(duy, []);
  ta.value = 'ç'.repeat(281); ta.yay('input'); assert.deepEqual(duy, ['Sınıra 19 karakter kaldı.']);
  ta.value = 'ç'.repeat(290); ta.yay('input'); assert.equal(duy.length, 1, 'her tuşta değil');
  ta.value = ''; ta.yay('input'); ta.value = 'a'.repeat(300); ta.yay('input'); assert.deepEqual(duy.slice(1), ['Sınıra ulaştın.']);
  const e = []; const ta2 = el('textarea', null, { value: '' }); kur(true).sayac({ alan: ta2, sinir: 300, duyur: (m) => e.push(m) }); ta2.value = 'x'.repeat(295); ta2.yay('input');
  assert.deepEqual(e, ['5 characters left.']);
});

test('aivideo.js AI ile düzelt: yardım + sayaç tek satır, "Tümünü düzelt" btn-ana (data-birincil yok → amber değil), örnek kipte pasif + neden; istek gövdesi aynı', () => {
  assert.ok(JS.includes("talA=el('div','av-istem-alt');talA.appendChild(talK.querySelector('.ipucu'));talA.appendChild(KK.sayac({alan:tal,sinir:300,duyur:duyur}).kok);"));
  assert.ok(JS.includes("tum=dugme('✦ '+T('Tümünü düzelt','Revise all'),'btn-ana av-rev-tum',function(){if(!aiAcik()){duyur("), 'örnek kipte talimat hatası yerine neden duyurulur');
  assert.ok(!JS.includes('Tümünü şu talimatla düzelt'));
  const rv = JS.slice(JS.indexOf("var rv=bolum('av-rev-b'"), JS.indexOf('sag.appendChild(rv);'));
  assert.ok(!/data-birincil|data-ck-birincil/.test(rv.replace(/\/\*[\s\S]*?\*\//g, '')), 'sayfanın tek birincili dışa aktar kalır');
  assert.ok(rv.includes("if(!aiAcik()){var rvN=el('p','ipucu av-rev-neden',T('Örnek kipte AI düzeltmesi kapalı.','AI revision is off in sample mode.'));rvN.id=uid('rvn');tum.setAttribute('aria-disabled','true');tum.setAttribute('aria-describedby',rvN.id);rv.appendChild(rvN)}"));
  assert.ok(JS.includes("govde={mod:'revize',proje_id:P.id,talimat:S.metin(talimat,300),sahneler:sahneler,"), 'revize isteği değişmedi');
  assert.ok(JS.includes('var tal=yazi(\'\',300,3)'), 'talimat sınırı 300');
});

/* ---------- CSS ---------- */
test('aivideo.css UX bölüm 10: dosya sonunda; tek satır eylem, Diğer sağda, nötr Yeniden yaz, ck-secim oku, Tümünü düzelt mürekkep çerçeve; amber/z-index yok', () => {
  const i = CSS.indexOf('/* ---------- UX bölüm 10 (B02, B03, B05; O6, O9, O10, O12) ----------');
  assert.ok(i > CSS.indexOf('/* ---------- UX bölüm 3 ('), 'en sonda');
  const B = CSS.slice(i).replace(/\/\*[\s\S]*?\*\//g, '');
  for (const r of ['.av-sahne-eylem{flex-wrap:nowrap;gap:var(--s2);min-width:0}', '.btn.av-sahne-tasi{inline-size:var(--kontrol-k);min-inline-size:var(--kontrol-k);padding:0;font:var(--t-14-o)}',
    '.av-sahne-eylem>.av-sahne-diger{flex:none;margin-inline-start:auto}', '.av-sahne-diger-ac[aria-expanded="true"] .av-sahne-diger-ok{transform:rotate(180deg)}',
    '.av-sahne-diger .ck-acilir__oge[aria-disabled="true"]{color:var(--ink3);cursor:not-allowed}', '.av-sahne-ayar-izgara{grid-template-columns:repeat(auto-fit,minmax(min(100%,9rem),1fr));gap:var(--s3)}',
    '.av-sahne .ck-secim>select{padding-inline-end:var(--s8)}', '.av-revize .btn.av-rev-tum:not([aria-disabled="true"]){border-color:var(--ink)}',
    '@media (prefers-reduced-motion:reduce){.av-sahne-diger-ok{transition:none}}'])
    assert.ok(B.includes(r), r);
  assert.match(B, /@media \(forced-colors:active\)\{\.av-revize \.btn\.av-rev-tum\{border-width:2px;border-color:ButtonText\}/);
  assert.ok(!/--accent|--av-isaret|--av-zemin-soft|z-index|#[0-9a-f]{3,6}\b/i.test(B), 'amber/işaret rengi, z-index, sabit renk yok');
  assert.ok(!/\.av-sahne-eylem \.btn\.av-(ai|sil)\{/.test(CSS), 'eski amber Yeniden yaz ve satır içi Sil kuralları kalktı');
  // kalıcı "Geri al" bildirimi yapışkan çubuğu (Videoyu dışa aktar) örtmez: çubuk kitin --ck-toast-pay yüksekliği kadar yukarı çıkar
  assert.ok(B.includes('.av-cubuk{bottom:calc(var(--cerez-h,0px) + var(--ck-toast-pay,0px) + clamp(0px,var(--ck-toast-pay,0px) * 1000,var(--s6)))}'));
  assert.ok(B.includes('@media (max-width:860px){.av-cubuk{bottom:calc(var(--alt-bar) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--ck-toast-pay,0px) + clamp(0px,var(--ck-toast-pay,0px) * 1000,var(--s4)))}}'));
});

/* ---------- HTML + ?v ---------- */
test('?v: taslak-liste f2 → sahne-kart f1 → aivideo.js f61 art arda, aivideo.css f43; eski ?v yok (TR + EN)', () => {
  for (const f of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(f);
    assert.ok(H.includes('<script src="/assets/aivideo-taslak-liste.js?v=f2" defer></script>\n<script src="/assets/aivideo-sahne-kart.js?v=f1" defer></script>\n<script src="/assets/aivideo.js?v=f61" defer></script>'), f);
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f43">'), f);
    assert.equal((H.match(/aivideo-sahne-kart\.js/g) || []).length, 1, f);
    for (const e of ['aivideo.js?v=f60', 'aivideo.css?v=f42']) assert.ok(!H.includes(e), f + ' ' + e);
  }
  assert.match(SRC, /^\/\* aivideo-sahne-kart\.js\?v=f1 /);
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|style=/.test(SRC.replace(/\/\*[\s\S]*?\*\//g, '')), 'HTML dizesi / satır içi stil yok');
});
