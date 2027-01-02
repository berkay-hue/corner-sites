// SMC AI Video AX13 (YOL av2ux "AX13 [A] Önizleme kartını sadeleştir, dokunma hedeflerini büyüt", 23.12):
//   A 7.4a — "Sahne metinleri" listesi kapalı açılırda ("Sahne metinleri (n)"); tuvalin aria-label'ı aynen, aria-details açılıra bağlı.
//   A 7.4b — kısayol paragrafı yalnız oynatıcı klavyeyle odaktayken görünen tek satır kit ck-kbd ipucu; aria-describedby bağı kalır.
//   A 7.5  — şerit bölmesi min-width:var(--dokunma); sığmayınca şerit yatay kayar, kenar solması kit data-tasma sözleşmesi;
//            seçilen sahne ortalanır ("tıklanmaz şerit" seçilmedi: bölmeler düğme kalır). Zaman kaydırıcısı zaten 44 px.
//   A 7.7  — kutucuk() kit ck-onay; önizleme kartında "Güvenli alanı göster" satırı 44 px.
// İnceleme: (1) kısayol çipi sahnede oynatıcının alt kenarında (yer kaplamaz; oynarken gizli), (6) elle kaydırılan şerit 1,5 sn
// ortalanmaz, (7) tuval etiketi açılırı adıyla anar, (8) satır sınırı 889 ve sonraki AX bölümlerine izin.
// aivideo.js f79, aivideo-arayuz.js f24, aivideo.css f58.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya): yerleşim değerleri elle verilir ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], parentNode: null, className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', checked: false }); const st = {}; this.style = { setProperty: (k, v) => { st[k] = v; }, _st: st }; }
  ayir(c) { const e = c.parentNode; if (e) e.children = e.children.filter((x) => x !== c); }
  appendChild(c) { this.ayir(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { this.ayir(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  dispatchEvent(e) { (this.dinle[e.type] || []).forEach((f) => f.call(this, e)); return true; }
  focus() { globalThis.document.activeElement = this; }
  click() { this.dispatchEvent({ type: 'click' }); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
}
const metinDugum = (y) => ({ tagName: '#text', children: [], textContent: y, hepsi: (f, o = []) => o, parentNode: null });
globalThis.document = { createElement: (ad) => new Dugum(ad), createElementNS: (ns, ad) => new Dugum(ad), createTextNode: metinDugum, activeElement: null };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const AR = req(KOK + 'assets/aivideo-arayuz.js');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), ARS = oku('assets/aivideo-arayuz.js');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
const AX = ((i) => { const j = CSS.indexOf('/* ----------', i + 10); return CSS.slice(i, j < 0 ? undefined : j); })(CSS.indexOf('/* ---------- AX13 (YOL av2ux'));
const AXK = AX.replace(/\/\*[\s\S]*?\*\//g, '');
function islev(ad) { const i = JS.indexOf('function ' + ad + '('); assert.ok(i >= 0, ad); let d = 0, j = JS.indexOf('{', i); for (; j < JS.length; j++) { if (JS[j] === '{') d++; else if (JS[j] === '}' && --d === 0) break; } return JS.slice(i, j + 1); }
const parca = (bas, son) => { const i = JS.indexOf(bas); assert.ok(i >= 0, bas.slice(0, 60)); const j = JS.indexOf(son, i); assert.ok(j > i, son.slice(0, 60)); return JS.slice(i, j + son.length); };
const yardim = "var d=document;function el(a,s,y){var e=d.createElement(a);if(s)e.className=s;if(y!=null)e.textContent=y;return e}function girdi(t){var e=el('input');e.type=t;return e}var n=0;function uid(o){return 'av-'+o+'-'+(++n)}";

test('ön koşul: aivideo.js f13-2a sınırı 889 (AX13 net satır eklemedi: 796); sözdizimi; AX13 CSS bölümü sonda (ardından yalnız sonraki AX bölümleri)', () => {
  const n = JS.split('\n').length - (JS.endsWith('\n') ? 1 : 0);
  assert.ok(n <= 889, 'f13-2a sınırı: ' + n);
  assert.doesNotThrow(() => new Function(JS));
  const j = CSS.indexOf('/* ----------', CSS.indexOf('/* ---------- AX13') + 10);
  assert.ok(AX.length > 500 && (j < 0 ? CSS.trimEnd().endsWith(AX.trimEnd()) : /^\/\* ---------- AX(1[4-9]|[2-9]\d) /.test(CSS.slice(j))), 'AX13 bölümü sonda (ardından yalnız AX14+)');
});

test('A 7.4a: sahne metinleri kapalı açılırda "Sahne metinleri (n)"; tuval aria-label açılırı adıyla anar + aria-details açılıra; eski h3 yok', () => {
  const z = islev('duzenleyici');
  assert.ok(z.includes("cv.setAttribute('aria-label',T('Video önizlemesi; sahne metinleri aşağıdaki “Sahne metinleri” bölümünde.','Video preview; scene text is in the “Scene text” section below.'));"), 'aria-label bağı korunur (inceleme 7: açılırın adı)');
  assert.ok(!z.includes('sahne metinleri aşağıda yazılı'), 'eski etiket yok');
  assert.ok(!z.includes("el('h3','av-alt-baslik',T('Sahne metinleri','Scene text'))"), 'görünür h3 kalktı');
  /* küçük DOM'da kur: details.st-acilir.av-metin-ac > summary + ol.av-metinler; tuval aria-details = details.id; varsayılan kapalı */
  const kod = parca("var mtA=el('details','st-acilir av-metin-ac')", "mtA.appendChild(metinler);");
  const r = new Function('document', yardim + "var on=el('section','av-onizleme'),cv=el('canvas','av-tuval');" + kod + ';return {on:on,cv:cv,mtA:mtA,mtO:mtO,metinler:metinler}')(globalThis.document);
  assert.equal(r.mtA.tagName, 'DETAILS'); assert.equal(r.mtA.className, 'st-acilir av-metin-ac'); assert.ok(!r.mtA.open, 'kapalı başlar');
  assert.equal(r.mtA.parentNode, r.on); assert.deepEqual(r.mtA.children.map((c) => c.tagName), ['SUMMARY', 'OL']);
  assert.equal(r.metinler.className, 'av-metinler');
  assert.ok(/^av-mt-\d+$/.test(r.mtA.id)); assert.equal(r.cv.getAttribute('aria-details'), r.mtA.id, 'ekran okuyucu tuvalden açılıra gider');
  /* metinYaz: özet sayıyı yazar (TR/EN), liste eskisi gibi li (aria-current oynatıcıdan) */
  const my = islev('metinYaz');
  assert.ok(my.includes("mtO.textContent=T('Sahne metinleri','Scene text')+' ('+P.film.sahneler.length+')';"));
  for (const [EN, bek] of [[false, 'Sahne metinleri (3)'], [true, 'Scene text (3)']]) {
    const o = new Function('document', 'EN', yardim + "function T(a,b){return EN?b:a}var mtO=el('summary'),metinler=el('ol'),sonSahne=0,P={film:{sahneler:[{bolum:'hook'},{bolum:'build'},{bolum:'cta'}]}},ilr={kur:function(){}},S={sahneKareleri:function(){return []}},M={},FPS=30;function yar(){return false}function ad(t,x){return x}function sahneMetni(s){return 'm-'+s.bolum}" + my + ';metinYaz();return {mtO:mtO,metinler:metinler,sonSahne:sonSahne}')(globalThis.document, EN);
    assert.equal(o.mtO.textContent, bek); assert.equal(o.metinler.children.length, 3); assert.equal(o.sonSahne, -1);
  }
  assert.ok(islev('cizKare').includes('Array.prototype.forEach.call(metinler.children,function(li,i){if(i===r.sahne)li.setAttribute(\'aria-current\',\'true\')'), 'geçerli sahne işareti aynen');
  assert.match(AXK, /\.av-metin-ac\{width:100%;min-width:0\}/);
  assert.match(AXK, /\.av-metin-ac>\.av-metinler\{margin-top:var\(--s2\)\}/);
});

test('A 7.4b: kısayollar kit ck-kbd çipleri; yalnız oynatıcı klavyeyle odakta ve duruyorken sahnede alt kenarda görünür; aria-describedby bağı; Varyasyon kontrollerin ardında', () => {
  const kod = parca("var ip=el('p','ipucu av-kisayol');", "kutu.setAttribute('aria-describedby',ip.id);");
  for (const [EN, metin] of [[false, 'Boşluk oynat/duraklat,←→ kare kare,Shift + ok 1 sn,HomeEnd baş/son'], [true, 'Space play/pause,←→ frame by frame,Shift + arrow 1 s,HomeEnd start/end']]) {
    const r = new Function('document', 'EN', yardim + "function T(a,b){return EN?b:a}var kutu=el('div','av-oynatici');" + kod + ';return {ip:ip,kutu:kutu}')(globalThis.document, EN);
    assert.equal(r.ip.tagName, 'P'); assert.equal(r.ip.className, 'ipucu av-kisayol');
    assert.equal(r.kutu.getAttribute('aria-describedby'), r.ip.id, 'açıklama bağı kalır');
    const kbd = r.ip.hepsi((x) => x.tagName === 'KBD');
    assert.equal(kbd.length, 6); assert.ok(kbd.every((k) => k.className === 'ck-kbd'));
    assert.deepEqual(kbd.map((k) => k.textContent), [EN ? 'Space' : 'Boşluk', '←', '→', 'Shift', 'Home', 'End']);
    assert.equal(r.ip.children.length, 4); assert.ok(r.ip.children.every((g) => g.tagName === 'SPAN' && g.className === 'av-kisayol-g'));
    assert.equal(r.ip.textContent, metin);
  }
  assert.ok(!JS.includes('Oynatıcı seçiliyken: Boşluk oynat/duraklat'), 'uzun paragraf kalktı');
  /* inceleme 1: ipucu sahnede oynatıcının hemen ardında (odaklanan alanın içinde görünür); kontrol satırından sonra eklenmez; Varyasyon kontrollerin ardında */
  const z = islev('duzenleyici');
  assert.ok(z.includes("var sl=el('div','av-sahnelik');sl.appendChild(kutu);sl.appendChild(ip);on.appendChild(sl);"));
  assert.ok(z.includes('on.appendChild(kont);var pp=P;') && !z.includes('on.appendChild(ip)'));
  assert.ok(JS.includes('on.insertBefore(P.vr.kok,kont.nextSibling)}') && !JS.includes('P.vr.kok,ip'));
  /* oynarken çip gizli: oynatıcı data-av-cal taşır (oynat düğmesiyle aynı güncellemede) */
  assert.ok(z.includes("AR.dugmeYaz(oynat,ik,m);AR.dugmeYaz(cb.oynat,ik,m);kutu.toggleAttribute('data-av-cal',oy.cal)"));
  /* CSS: varsayılan gizli (display:none: yer kaplamaz, açıklama yine okunur); odak + durma hâlinde mutlak konumlu ortalı çip, içerik kaymaz, tık geçer */
  assert.ok(AXK.includes('.av-onizleme>.av-sahnelik{position:relative}'));
  assert.ok(AXK.includes('.av-sahnelik>.av-kisayol{display:none}'));
  assert.ok(AXK.includes('.av-sahnelik>.av-oynatici:focus-visible:not([data-av-cal])+.av-kisayol{position:absolute;inset-inline:var(--s2);bottom:var(--s2);display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:var(--s1) var(--s3);width:fit-content;margin:0 auto;padding:var(--s1) var(--s3);border:1px solid var(--line);border-radius:var(--r-m);background:var(--sunken);box-shadow:var(--yuk-1);pointer-events:none}'));
  assert.ok(AXK.includes('.av-kisayol-g{display:inline-flex;align-items:center;gap:var(--s1);white-space:nowrap}'));
  assert.ok(AXK.indexOf('.av-sahnelik>.av-kisayol{display:none}') < AXK.indexOf('.av-sahnelik>.av-oynatici:focus-visible'), 'görünür kural sonra (özgüllük de yüksek)');
  assert.ok(AXK.includes('@media (forced-colors:active){.av-sahnelik>.av-kisayol{border-color:CanvasText}}'));
  assert.ok(!AXK.includes(':has(.av-oynatici:focus-visible)'), 'eski akış içi kural yok');
});

/* şerit yerleşimi: kap genişliği G, her bölme 44 px; scrollLeft sınırlanır, scroll olayı elle */
function serit(G, n, ozel = {}) {
  let ro = null;
  globalThis.ResizeObserver = class { constructor(f) { this.f = f; this.gozlenen = []; ro = this; } observe(e) { this.gozlenen.push(e); } };
  const git = [], il = AR.ilerle({ git: (i) => git.push(i), ...ozel });
  const k = il.kok; let sl = 0;
  Object.defineProperty(k, 'clientWidth', { get: () => G });
  Object.defineProperty(k, 'scrollWidth', { get: () => Math.max(G, k.children.length * 44) });
  Object.defineProperty(k, 'scrollLeft', { get: () => sl, set: (v) => { sl = Math.max(0, Math.min(Math.max(G, k.children.length * 44) - G, v)); } });
  k.getBoundingClientRect = () => ({ left: 100, width: G });
  const kareler = Array.from({ length: n }, () => ({ kare: 30 }));
  il.kur(kareler, n * 30, (i) => 'Sahne ' + (i + 1));
  k.children.forEach((li, i) => { li.getBoundingClientRect = () => ({ left: 100 + i * 44 - sl, width: 44 }); });
  delete globalThis.ResizeObserver;
  return { il, k, ro, git, kaydir: (v) => { k.scrollLeft = v; k.dispatchEvent({ type: 'scroll' }); }, sl: () => sl };
}

test('A 7.5: şerit sığmayınca data-tasma sag → iki → sol (kit sözleşmesi), sığınca yok; ResizeObserver ile güncellenir; seçilen sahne ortalanır', () => {
  /* 7 sahne × 44 = 308 px; 324 px kapta taşma yok */
  const s1 = serit(324, 7);
  assert.equal(s1.k.getAttribute('data-tasma'), null);
  assert.ok(s1.ro && s1.ro.gozlenen[0] === s1.k, 'boyut değişince yeniden hesap');
  s1.il.sec(6); assert.equal(s1.sl(), 0, 'sığan şerit kaydırılmaz');
  /* 254 px kapta (320 px ekran) taşar: başta sağda solma */
  const s = serit(254, 7);
  assert.equal(s.k.getAttribute('data-tasma'), 'sag');
  s.kaydir(20); assert.equal(s.k.getAttribute('data-tasma'), 'iki');
  s.kaydir(54); assert.equal(s.k.getAttribute('data-tasma'), 'sol');
  s.kaydir(0); assert.equal(s.k.getAttribute('data-tasma'), 'sag');
  /* sec: etkin bölme görünür alanın ortasına (yalnız şerit kayar) — 4. sahne merkezi 3*44+22=154, kap ortası 127 → 27 */
  assert.equal(s.il.sec(3), true); assert.equal(s.sl(), 27); assert.equal(s.k.getAttribute('data-tasma'), 'iki');
  assert.equal(s.il.sec(6), true); assert.equal(s.sl(), 54, 'sona kadar (tarayıcı sınırlar)'); assert.equal(s.k.getAttribute('data-tasma'), 'sol');
  assert.equal(s.il.sec(6), false, 'aynı sahne yazmaz, kaydırmaz');
  /* bölmeler düğme kalır ("tıklanmaz şerit" seçilmedi): tık git(i), oklar odak taşır */
  const D = s.k.children.map((li) => li.children[0]);
  assert.ok(D.every((b) => b.tagName === 'BUTTON' && b.type === 'button'));
  D[2].click(); assert.deepEqual(s.git, [2]);
  const e = { type: 'keydown', key: 'End', preventDefault() {} }; D[0].dispatchEvent(e); assert.equal(globalThis.document.activeElement, D[6]);
  /* ölçü yoksa (gizli kap) öznitelik yazılmaz */
  const s0 = serit(0, 7); assert.equal(s0.k.getAttribute('data-tasma'), null);
  assert.ok(ARS.includes("k.addEventListener('scroll', tasma, { passive: true });"));
});

test('A 7.5 inceleme 6: kullanıcı şeridi elle kaydırırken (tekerlek/dokunma/işaretçi) 1,5 sn ortalama yok, sonra yine ortalar', () => {
  const gercek = Date.now; let t = 10000; Date.now = () => t;
  try {
    for (const tur of ['wheel', 'touchstart', 'touchmove', 'pointerdown']) {
      const s = serit(254, 7);
      s.kaydir(54); s.k.dispatchEvent({ type: tur });
      assert.equal(s.il.sec(3), true); assert.equal(s.sl(), 54, tur + ': elle kaydırma sürerken oynatma şeridi çekmez');
      t += 1499; assert.equal(s.il.sec(2), true); assert.equal(s.sl(), 54, tur + ': 1,5 sn dolmadan');
      t += 2; assert.equal(s.il.sec(1), true); assert.equal(s.sl(), 0, tur + ': sonra yine ortalar (sahne 2 merkezi 66 − 127 → 0)');
      t += 10000;
    }
  } finally { Date.now = gercek; }
  /* hiç elle dokunulmamış şerit ilk seçimde hemen ortalar (önceki test) */
  const s = serit(254, 7); assert.equal(s.il.sec(3), true); assert.equal(s.sl(), 27);
});

test('A 7.5 CSS: bölme ≥44 px her işaretçide; şerit yatay kayar, çubuk gizli, kenar solması --kenar-solma; odak halkası içeride; zaman kaydırıcısı 44 px', () => {
  assert.ok(AXK.includes('.av-ilerle-oge{min-width:var(--dokunma)}'));
  assert.ok(AXK.includes('.av-ilerle{gap:0;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scroll-padding-inline:var(--kenar-solma);scrollbar-width:none}'));
  assert.ok(AXK.includes('.av-ilerle::-webkit-scrollbar{display:none}'));
  assert.ok(AXK.includes('.av-ilerle-dugme::before{margin-inline:var(--s0)}'), 'görünür aralık çubuğun iç payında (hedefler bitişik)');
  assert.ok(AXK.includes('.av-ilerle-dugme:focus-visible{outline-offset:calc(0px - var(--odak-kalin))}'), 'kayan kap halkayı kırpmaz');
  assert.ok(AXK.includes('.av-ilerle[data-tasma="sag"]{mask-image:linear-gradient(to right,currentColor calc(100% - var(--kenar-solma)),transparent)}'));
  assert.ok(AXK.includes('.av-ilerle[data-tasma="sol"]{mask-image:linear-gradient(to left,currentColor calc(100% - var(--kenar-solma)),transparent)}'));
  assert.ok(AXK.includes('.av-ilerle[data-tasma="iki"]{mask-image:linear-gradient(to right,transparent,currentColor var(--kenar-solma),currentColor calc(100% - var(--kenar-solma)),transparent)}'));
  assert.ok(AXK.includes('@media (prefers-reduced-motion:no-preference){.av-ilerle{scroll-behavior:smooth}}'), 'azaltılmış harekette anlık');
  /* önceki kurallar yerinde: dokunmatikte 44 px yükseklik, işaret rengi, forced-colors Highlight */
  assert.ok(CSS.includes('@media (pointer:coarse){.av-ilerle-dugme{height:var(--dokunma)}}'));
  assert.ok(CSS.includes('.av-ilerle-dugme[aria-current]::before{background:var(--av-isaret)}'));
  /* kaydırıcı: zaman kaydıracı en az 44 px (ölçüm: 390'da 186×44, 1280'de 252×44) — kural değişmedi */
  assert.ok(CSS.includes('.av-kaydirac{flex:1 1 10rem;min-width:0;min-height:var(--dokunma);accent-color:var(--av-isaret)}'));
  assert.ok(!/#[0-9a-f]{3,8}\b/i.test(AXK), 'ham renk yok');
});

test('A 7.7: kutucuk() kit ck-onay (girdi etiketin içinde: satırın tamamı hedef); önizleme kartında satır 44 px; Güvenli alan kutucukla', () => {
  const r = new Function('document', yardim + islev('kutucuk') + ";return [kutucuk('Güvenli alanı göster',false),kutucuk('X',true)]")(globalThis.document);
  for (const [i, x] of r.entries()) {
    assert.equal(x.k.tagName, 'LABEL'); assert.equal(x.k.className, 'ck-onay');
    assert.equal(x.k.children[0], x.i); assert.equal(x.i.type, 'checkbox'); assert.equal(x.i.checked, i === 1);
  }
  assert.equal(r[0].k.textContent, 'Güvenli alanı göster');
  assert.ok(islev('duzenleyici').includes("var ga=kutucuk(T('Güvenli alanı göster','Show safe area'),false);on.appendChild(ga.k);"));
  assert.ok(AXK.includes('.av-onizleme>.ck-onay{min-height:var(--dokunma)}'));
  /* dışa aktarmadaki "Altyazıyı videoya yak" da aynı yardımcıyla ck-onay (B07 390'da <44 yok) */
  assert.ok(JS.includes("var yak=kutucuk(T('Altyazıyı videoya yak (alt bant)'"));
});

test('kapsam: AX10 araç çubuğu, AX12 bekleme önizlemesi, #1033 "Sınırsız · yönetici" çipi, kalite/sahne kartı yerinde', () => {
  const z = islev('duzenleyici');
  assert.ok(z.includes("var ust=bolum('av-duz-b',T('AI Video düzenleyici','AI Video editor'));ust.className='av-ust';ust.firstChild.classList.add('ck-gizli');"), 'AX10');
  assert.ok(islev('cipYaz').includes("T(' · Sınırsız · yönetici',' · Unlimited · admin')"), '#1033');
  assert.ok(CSS.includes('/* ---------- AX12 (YOL av2ux A 4.3)') && CSS.includes('.av-ornek-onizleme[data-av-bekle] .av-tuval{visibility:hidden}'), 'AX12');
  assert.ok(z.includes("var kal=bolum('av-kal-b',T('Kalite kontrolü','Quality check'),'av-kalite');") && z.includes("var sh=bolum('av-sahne-b',T('Sahneler','Scenes'),'av-sahneler');"));
});

test('?v: aivideo.js f79, aivideo-arayuz.js f24, aivideo.css f58 iki sayfada (TR + EN) tek; eski f77–f78 / f22–f23 / f56–f57 yok', () => {
  for (const H of [TR, EN]) {
    for (const s of ['<script src="/assets/aivideo.js?v=f105" defer></script>', '<script src="/assets/aivideo-arayuz.js?v=f33" defer></script>', '<link rel="stylesheet" href="/assets/aivideo.css?v=f75">']) assert.equal(H.split(s).length - 1, 1, s);
    for (const e of ['/aivideo.js?v=f77"', '/aivideo.js?v=f78"', 'aivideo-arayuz.js?v=f22"', 'aivideo-arayuz.js?v=f23"', '/aivideo.css?v=f56"', '/aivideo.css?v=f57"', 'aivideo-arayuz.js?v=f24"', '/aivideo.css?v=f58"', 'aivideo-arayuz.js?v=f25"', '/aivideo.css?v=f59"']) assert.ok(!H.includes(e), e);   // AX14 sonraki sürüme geçirdi
  }
  const V = readFileSync(new URL('./hak-yonetici-istemci.test.mjs', import.meta.url), 'utf8');
  assert.ok(V.includes('"aivideo.js": ["f105", "f104", "f103", "f102", "f101", "f98", "f96", "f95", "f94", "f93", "f92", "f91", "f90", "f89", "f88", "f87", "f86", "f85"]'), 'hak-yonetici V tablosu');
});
