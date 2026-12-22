// node --test src/smc-editor-ux6-istemci.test.mjs — Editör UX adım 6: A) palet satırı (E5-ek), B) YOL E6 çalışma alanı yerleşimi (aşağıda).
// A) E5-ek (#995'te ertelendi, karar: yol a): komut paletinde "Yeni Editör projesi" (EN "New Editor project") eylemi → /editor?yeni=1
//    (EN /en/editor?yeni=1). Mevcut 'ed' deseniyle yalnız Editör bayrağı açık görülmüşse (sessionStorage smc-editor === '1', edAcik);
//    kapalı / kilitli ('k') / bilinmiyorsa satır yok. Eş anlamlılar "yeni proje video kurgu montaj" / "new project video edit".
//    Zincirleme ?v: palet-veri.js f5 → f6 (palet.js ve ust-hesap.js sabitleri), palet.js f19 → f20 (ust-hesap.js sabitleri),
//    ust-hesap.js f23 → f24 (onu yükleyen bütün sayfalar + pin testleri).
// Ağ yok: vm + sahte pencere; gerçek istek, AI üretimi, kredi yok.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';

const A = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(A + p, import.meta.url), 'utf8');
const PALET = oku('assets/palet-veri.js');
const PALET_JS = oku('assets/palet.js');
const UST = oku('assets/ust-hesap.js');

/* ---------- A) palet satırı (vm) ---------- */
function paletKur({ en = false, bayrak = null, depoHata = false } = {}) {
  const gidilen = [];
  const kapatildi = [];
  const depo = { getItem: (k) => { if (depoHata) throw new Error('SecurityError'); return k === 'smc-editor' ? bayrak : null; } };
  const location = { href: 'https://app.socialmediacorner.co' + (en ? '/en/overview' : '/genel-bakis'), origin: 'https://app.socialmediacorner.co', hash: '', assign: (u) => gidilen.push(u) };
  const pencere = { sessionStorage: depo, location, URL };
  pencere.window = pencere;
  vm.runInNewContext(PALET, pencere);
  const T = (tr, e) => (en ? e : tr);
  const metin = (x) => String(x == null ? '' : x).replace(/\s+/g, ' ').trim();
  const V = pencere.ckModul['palet-veri'].kur({ T, EN: en, ORNEK: false, az: () => true, kapat: (x) => kapatildi.push(!!x), metin, $: () => null, $$: () => [] });
  return { V, gidilen, kapatildi };
}
const yeniSatir = (V) => V.eylemler().find((o) => /Yeni Editör projesi|New Editor project/.test(o.ad));

test('A1 palet: bayrak açıkken TR "Yeni Editör projesi" Eylemler grubunda, /editor?yeni=1 açar, palet kapanır', () => {
  const { V, gidilen, kapatildi } = paletKur({ bayrak: '1' });
  const o = yeniSatir(V);
  assert.ok(o, 'satır var');
  assert.equal(o.ad, 'Yeni Editör projesi');
  assert.equal(o.grup, 'eylem');
  assert.ok(o.aciklama.length > 0 && !/undefined/.test(o.aciklama));
  assert.equal(o.es, 'yeni proje video kurgu montaj');
  o.calis();
  assert.deepEqual(gidilen, ['/editor?yeni=1']);
  assert.deepEqual(kapatildi, [true], 'odak geri verilmeden kapanır (gezinme)');
});

test('A2 palet: EN "New Editor project" → /en/editor?yeni=1, eş anlamlılar EN', () => {
  const { V, gidilen } = paletKur({ en: true, bayrak: '1' });
  const o = yeniSatir(V);
  assert.ok(o);
  assert.equal(o.ad, 'New Editor project');
  assert.equal(o.es, 'new project video edit');
  o.calis();
  assert.deepEqual(gidilen, ['/en/editor?yeni=1']);
});

test('A3 palet: bayrak kapalı / kilitli (k) / bilinmiyor / depo hatası → satır yok (iki dilde)', () => {
  for (const en of [false, true]) {
    for (const bayrak of [null, '0', 'k', '']) assert.equal(yeniSatir(paletKur({ en, bayrak }).V), undefined, `${en ? 'EN' : 'TR'} bayrak=${bayrak}`);
    assert.equal(yeniSatir(paletKur({ en, bayrak: '1', depoHata: true }).V), undefined, 'depo hatası');
  }
});

test('A4 palet: arama — "yeni" ad başı (0), "editör" sözcük başı (1), "montaj"/"kurgu" eş anlamlı (3); ilgisiz sorgu eşleşmez', () => {
  const { V } = paletKur({ bayrak: '1' });
  const o = yeniSatir(V);
  const p = (q) => { const n = V.norm(q); return V.puan(o, n, V.sozcuk(n)); };
  assert.equal(p('yeni'), 0);
  assert.equal(p('editör'), 1);
  assert.equal(p('montaj'), 3);
  assert.equal(p('kurgu'), 3);
  assert.equal(p('fatura'), -1);
  const en = paletKur({ en: true, bayrak: '1' }).V;
  const oe = yeniSatir(en);
  const pe = (q) => { const n = en.norm(q); return en.puan(oe, n, en.sozcuk(n)); };
  assert.equal(pe('new'), 0);
  assert.equal(pe('editor'), 1);
  assert.equal(pe('edit'), 1, '"edit" → "editor" sözcük başı');
  assert.equal(pe('video'), 3);
});

test('A5 palet: satır Sayfalar grubunu değiştirmez (ray yedeği aynı), tek satır, kaynak edAcik ile korunur', () => {
  const ac = paletKur({ bayrak: '1' }).V, kapali = paletKur({ bayrak: null }).V;
  assert.equal(ac.eylemler().filter((o) => /Yeni Editör projesi/.test(o.ad)).length, 1);
  // sayfa listesi: Editör sayfası bayrakla gelir, "yeni" eylemi sayfa olarak eklenmez
  assert.ok(ac.sayfalar().some((o) => o.yol === '/editor'));
  assert.ok(!ac.sayfalar().some((o) => /yeni=1/.test(o.yol) || /Yeni Editör/.test(o.ad)));
  assert.ok(!kapali.sayfalar().some((o) => o.yol === '/editor'));
  assert.match(PALET, /if\(edAcik\(\)\)\{var ye=oge\(T\('Yeni Editör projesi','New Editor project'\)/);
  assert.ok(PALET.includes("git(EN?'/en/editor?yeni=1':'/editor?yeni=1')"));
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(PALET));
});

/* ---------- A) zincirleme ?v ---------- */
function htmlDosyalar(on = '') {
  const kok = new URL(A, import.meta.url);
  const l = [];
  for (const f of readdirSync(new URL(on || '.', kok), { withFileTypes: true })) {
    if (f.isDirectory()) { if (!f.name.startsWith('_') && f.name !== 'assets' && f.name !== 'kit') l.push(...htmlDosyalar(on + f.name + '/')); }
    else if (f.name.endsWith('.html')) l.push(on + f.name);
  }
  return l;
}

test('A6 ?v: palet-veri f6 (palet.js yükleyici + başlık notları), palet.js f20 ve palet-veri f6 (ust-hesap.js), eski sürüm yok', () => {
  assert.ok(PALET.includes("ckModulAl('palet-veri.js','f6')"), 'palet-veri başlık notu');
  assert.ok(PALET_JS.includes("Y('palet-veri.js','f6')"));
  assert.ok(PALET_JS.includes("ckModulAl('palet.js','f20')") && PALET_JS.includes("ckModulAl('palet-veri.js','f6')"), 'palet.js başlık notu');
  assert.ok(!/'palet-veri\.js','f5'|'palet\.js','f19'/.test(PALET_JS));
  assert.ok(UST.includes("Y('palet.js','f20'):import('/assets/palet.js?v=f20')"));
  assert.ok(UST.includes("Y.MOD_V['palet.js']='f20';if(!Y.MOD_V['palet-veri.js'])Y.MOD_V['palet-veri.js']='f6';"));
  assert.ok(UST.includes("ckModulAl('palet.js','f20')"), 'ust-hesap başlık notu');
  assert.ok(!/'palet\.js','f19'|palet\.js\?v=f19|'palet-veri\.js'\]='f5'/.test(UST));
});

test('A7 ?v: ust-hesap.js\'i yükleyen her sayfa f24 (TR + EN), tek bağlantı, f23 kalmadı', () => {
  const l = htmlDosyalar().filter((f) => oku(f).includes('/assets/ust-hesap.js?v='));
  assert.ok(l.length >= 40, 'sayfa sayısı ' + l.length);
  assert.ok(l.includes('editor.html') && l.includes('en/editor.html') && l.includes('genel-bakis.html') && l.includes('en/overview.html'));
  for (const f of l) {
    const s = oku(f);
    assert.equal(s.split('/assets/ust-hesap.js?v=').length - 1, 1, f + ' tek bağlantı');
    assert.ok(s.includes('/assets/ust-hesap.js?v=f24"'), f + ' f24');
  }
});

/* ======================================================================================================================
   B) YOL E6 — çalışma alanı yerleşimi (genel düzen, çizelge)
   1) Önizleme yüksekliği kullanılabilir alana göre (clamp(14rem, 100dvh − pay, 50vh), vh yedeği), ayarlar önizlemenin yanında
      (≥561 px), çizelge ipucu çizelgenin altında → 1280×800 ve 1440×900'de çizelge ilk ekranda (ölçüm: scratchpad ed6/).
   2) "Klip silindi. Geri al" ve "Bu konumda bölünemez" araç çubuğunun altında yüzer (.ed6-yuzen-yer, akışı itmez), biri
      açılınca öteki kalkar, sonraki işlemde kalkar; telefonda alt çubuğun üstünde.
   3) Sayaç "{n}/{m} klip" (sınır title + .sr), mıknatıs durumu araç çubuğunda; mıknatıs davranışı (editor-iz.js) değişmez.
   ====================================================================================================================== */
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url);
const E = req(A + 'assets/editor.js');
const Cz = req(A + 'assets/editor-cizelge.js');
const Dz = req(A + 'assets/editor-disa.js');
const ED = oku('assets/editor.js');
const E6 = oku('assets/editor-e6.css');
const IZJS = oku('assets/editor-iz.js');

class Dg {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.children = []; this.parentNode = null; this.attr = {}; this.dinle = {}; this.hidden = false; this._t = ''; this.className = ''; this.tabIndex = 0; }
  get firstChild() { return this.children[0] || null; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._t = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  get classList() {
    const o = this, l = () => o.className.split(/\s+/).filter(Boolean);
    return { add: (k) => { if (!l().includes(k)) o.className = (o.className + ' ' + k).trim(); }, remove: (k) => { o.className = l().filter((x) => x !== k).join(' '); },
      toggle: (k, z) => { const v = z === undefined ? !l().includes(k) : !!z; if (v) o.classList.add(k); else o.classList.remove(k); return v; }, contains: (k) => l().includes(k) };
  }
  setAttribute(k, v) { this.attr[k] = String(v); if (k === 'class') this.className = String(v); }
  getAttribute(k) { return Object.prototype.hasOwnProperty.call(this.attr, k) ? this.attr[k] : null; }
  removeAttribute(k) { delete this.attr[k]; }
  appendChild(c) { if (c.parentNode) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { (this.dinle.click || []).forEach((f) => f({ target: this })); }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  matches() { return false; }
  focus() { this.belge.activeElement = this; }
}
function islev(src, ad) {
  const m = new RegExp('\\n[ \\t]*function ' + ad + '\\(').exec(src);
  assert.ok(m, ad + ' yok');
  let i = m.index + 1, d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}') { d--; if (!d) break; } }
  return src.slice(i, j + 1);
}
const ARAC_ISLEV = ['el', 'dugme', 'temizle', 'ikon', 'aracKur', 'bolUyar', 'bolGizle', 'webmGizle', 'webmKapat', 'pasif', 'aracCiz', 'aracOdak', 'silGizle', 'silZamanla', 'silGoster'];
function aracOrtam({ dil = 'tr', klipler = 3, t = 0 } = {}) {
  const belge = { activeElement: null };
  belge.createElement = (tag) => { const x = new Dg(tag); x.belge = belge; return x; };
  belge.createElementNS = (ns, tag) => belge.createElement(tag);
  belge.createTextNode = (s) => ({ textContent: String(s) });
  const zaman = [], duyuru = [];
  const ctx = {
    d: belge, kok: { smcEditorDisa: Dz, ckDuyur: (m) => duyuru.push(m) }, DIL: dil, U: {}, a: { bildir: () => {} }, C: Cz, P: { t: () => t }, AI: null,
    S: { proje: { json: { klipler: Array.from({ length: klipler }, (_, i) => ({ kaynak: 'varlik:' + (i + 1), tur: 'video', bas: 0, bit: 4, sure: 6 })) } }, sec: 0 },
    IKON: { video: ['M0 0'] }, silZ: 0, sonDuyuru: '',
    T: (k, p) => E.metin(dil, k, p), duyur: (m) => duyuru.push(m), duyuruBirlestir: E.duyuruBirlestir, klipUyariSatir: E.klipUyariSatir, sinirAsim: E.sinirAsim,
    kl: () => ctx.S.proje.json.klipler, geriDurum: () => ({ geri: true, yinele: false }), bolPasifDinle: () => {},
    geriAlE: () => { ctx.geriAlindi = (ctx.geriAlindi || 0) + 1; }, yineleE: () => {}, bol: () => {}, secSil: () => {},
    setTimeout: (f, ms) => { zaman.push([f, ms]); return zaman.length; }, clearTimeout: () => {},
  };
  vm.runInNewContext(ARAC_ISLEV.map((a) => islev(ED, a)).join('\n') + '\nU.arac=aracKur();aracCiz(true);', ctx);
  return { ctx, A: ctx.U.arac, belge, zaman, duyuru, cagir: (k) => vm.runInNewContext(k, ctx) };
}

test('B1 sayaç: "{n}/{m} klip" (EN "{n}/{m} clips"); sınır title + aynı span içinde .sr metin; eski "(dışa aktarma sınırı)" yok', () => {
  assert.equal(E.M.tr.sayac, '{n}/{m} klip');
  assert.equal(E.M.en.sayac, '{n}/{m} clips');
  assert.ok(!/dışa aktarma sınırı|export limit/.test(E.M.tr.sayac + E.M.en.sayac));
  for (const [dil, ad, sinir] of [['tr', '3/40 klip', 'MP4 dışa aktarma en çok 40 klip alır'], ['en', '3/40 clips', 'MP4 export takes up to 40 clips']]) {
    const { A } = aracOrtam({ dil });
    const [n, sr] = A.sayac.children;
    assert.equal(A.sayac.getAttribute('id'), 'ed6-sayac');
    assert.equal(n.textContent, ad, dil);
    assert.equal(sr.className, 'sr');
    assert.equal(sr.textContent, ', ' + sinir);
    assert.equal(A.sayac.title, sinir);
    assert.equal(A.sayac.getAttribute('aria-label'), null, 'genel span\'de aria-label yok (ARIA 1.2), ekran okuyucu metni .sr');
  }
  // sınır aşımı: sayaç işareti + uyarı satırı (değişmedi)
  const { A, ctx, cagir } = aracOrtam({ klipler: 41 });
  assert.ok(A.sayac.classList.contains('ed6-sayac--asim'));
  assert.equal(A.sayac.children[0].textContent, '41/40 klip');
  assert.equal(A.uy.hidden, false);
  ctx.S.proje.json.klipler.length = 2; cagir('aracCiz(true)');
  assert.equal(A.sayac.children[0].textContent, '2/40 klip');
  assert.ok(!A.sayac.classList.contains('ed6-sayac--asim'));
});

test('B2 mıknatıs: araç çubuğunun (role=toolbar) sonunda, ilk açılışta gizli; metin TR/EN birebir, title açıklar; yalnız görsel iz yüklüyse görünür', () => {
  assert.equal(E.M.tr.miknatis, 'Mıknatıs açık · Alt ile kapat');
  assert.equal(E.M.en.miknatis, 'Snapping on · hold Alt to turn off');
  for (const dil of ['tr', 'en']) {
    const { A } = aracOrtam({ dil });
    const bar = A.k.children[0];
    assert.equal(bar.getAttribute('role'), 'toolbar');
    assert.equal(bar.children[bar.children.length - 1], A.mk, 'araç çubuğunun son öğesi');
    assert.ok(A.mk.classList.contains('ed6-miknatis') && A.mk.classList.contains('ince'));
    assert.equal(A.mk.tagName, 'SPAN', 'odaklanmaz (ok tuşu dolaşımı yalnız düğmelerde)');
    assert.equal(A.mk.hidden, true, 'iz yüklenene dek gizli');
    assert.equal(A.mk.textContent, E.M[dil].miknatis);
    assert.equal(A.mk.getAttribute('title'), E.M[dil].miknatis_aciklama);
    assert.match(E.M[dil].miknatis_aciklama, /Alt/);
  }
  // iz yüklenirse görünür (eski liste yedeğinde mıknatıs yok)
  assert.match(ED, /if\(iz\)\{ol=iz\.ol;U\.iz=iz;[^}]*arac\.mk\.hidden=false\}/);
  // mıknatıs davranışı değişmedi: 8 px, Alt kapatır
  assert.ok(IZJS.startsWith('/* editor-iz.js?v=f1 '));
  assert.ok(IZJS.includes('if(!ev.altKey)pxK=C.yapis(pxK,s.hedef,IZ.YAPIS_PX);'));
  assert.equal(Cz.IZ.YAPIS_PX, 8);
});

test('B3 yüzen notlar: araç çubuğunun hemen ardında sıfır yükseklikli yerde (bölme notu + silme satırı); WebM notu ve uyarı listesi akışta kalır', () => {
  const { A } = aracOrtam();
  const [bar, yer, bilgi, wn, uy] = A.k.children;
  assert.equal(A.k.children.length, 5);
  assert.equal(bar.getAttribute('role'), 'toolbar');
  assert.equal(yer.className, 'ed6-yuzen-yer');
  assert.deepEqual(yer.children, [A.bn, A.sil], 'okuma sırası: araç çubuğu → not → bilgi');
  assert.ok(A.bn.classList.contains('ed6-yuzen') && A.sil.classList.contains('ed6-yuzen'));
  assert.equal(A.bn.getAttribute('id'), 'ed6-bol-not', 'mobil alt çubuk (editor-disa-pencere.js) aynı id ile bulur');
  assert.equal(bilgi.className, 'ed6-arac-bilgi');
  assert.equal(wn, A.wn); assert.equal(uy, A.uy);
  assert.ok(!A.wn.classList.contains('ed6-yuzen') && !A.uy.classList.contains('ed6-yuzen'));
  assert.equal(A.bn.hidden, true); assert.equal(A.sil.hidden, true);
});

test('B4 notlar: bölme notu açılınca silme satırı kalkar, silme satırı açılınca bölme notu kalkar; Böl mümkün olunca / 8 sn sonra kalkar', () => {
  const o = aracOrtam();
  const { A, cagir, zaman, duyuru } = o;
  cagir('silGoster()');
  assert.equal(A.sil.hidden, false);
  cagir('bolUyar()');
  assert.equal(A.bn.hidden, false);
  assert.equal(A.bn.textContent, E.M.tr.bolunemez);
  assert.equal(A.sil.hidden, true, 'aynı yerde iki not üst üste binmez');
  assert.ok(duyuru.includes(E.M.tr.bolunemez), 'ekran okuyucuya duyurulur');
  cagir('silGoster()');
  assert.equal(A.sil.hidden, false);
  assert.equal(A.bn.hidden, true);
  assert.equal(A.bn.textContent, '');
  // sonraki işlem: Böl yeniden mümkün (oynatma başı klibin içinde) → bölme notu kalkar
  cagir('bolUyar()'); assert.equal(A.bn.hidden, false);
  o.ctx.P = { t: () => 2 }; cagir('aracCiz()');
  assert.equal(A.bn.hidden, true);
  // silme satırı: 8 sn zamanlayıcıyla kalkar; satırdaki Geri al geri alır ve satırı kapatır
  cagir('silGoster()');
  const son = zaman[zaman.length - 1]; assert.equal(son[1], 8000); son[0]();
  assert.equal(A.sil.hidden, true);
  cagir('silGoster()');
  A.sil.children[1].click();
  assert.equal(o.ctx.geriAlindi, 1); assert.equal(A.sil.hidden, true);
  // her değişiklik (degisti) iki notu da kapatır (E8 A5)
  const dg = islev(ED, 'degisti');
  assert.ok(dg.includes('bolGizle()') && dg.includes('silGizle()'));
  assert.match(islev(ED, 'secKur'), /bolGizle\(\)/, 'seçim değişimi bölme notunu kapatır');
});

test('B5 düzen: çizelge ipucu çizelgenin altında (iz/boş durumdan sonra), aria-describedby korunur; araç çubuğundan önce eklenmez', () => {
  const i = ED.indexOf("var ipP=el('p','ince ed-ipucu',T('cizelge_ipucu'),{id:'ed-cizelge-ipucu'});");
  assert.ok(i > 0);
  assert.ok(!/var ipP=[^\n]*cb\.appendChild\(ipP\)/.test(ED), 'tanımlandığı satırda eklenmez');
  assert.ok(ED.includes('cb.appendChild(iz?iz.k:ol);cb.appendChild(bosP);cb.appendChild(ipP);bol.appendChild(cb);'));
  assert.equal((ED.match(/cb\.appendChild\(ipP\)/g) || []).length, 1);
  assert.ok(ED.includes("'aria-describedby':'ed-cizelge-ipucu'"));
  assert.ok(!/innerHTML|insertAdjacentHTML/.test(islev(ED, 'aracKur')));
});

test('B6 CSS (editor-e6.css E6 bölümü dosya sonunda): önizleme clamp(14rem, 100dvh − pay, 50vh) + vh yedeği, ayarlar yan sütunda, yüzen notlar, mıknatıs gizleme; yalnız token', () => {
  const b = E6.slice(E6.indexOf('/* ---- YOL E6 (UX adım 6)'));
  assert.ok(b.length > 200 && E6.lastIndexOf('/* ----') === E6.indexOf('/* ---- YOL E6 (UX adım 6)'), 'son bölüm');
  assert.ok(b.includes('.ed8-alan{--ed6-pay:33rem}'));
  assert.match(b, /@media \(min-width:561px\) and \(max-width:1099\.98px\)\{\.ed8-alan\{--ed6-pay:37rem\}\}/);
  assert.match(b, /\.ed8-alan \.ed-onizleme \.ed-tuval\{max-height:clamp\(14rem,calc\(100vh - var\(--ed6-pay\)\),50vh\);max-height:clamp\(14rem,calc\(100dvh - var\(--ed6-pay\)\),50vh\)\}/, 'dvh + vh yedeği');
  // E6 kuralı eski 50vh/60vh kurallarından sonra gelir ve onları ezecek özgüllükte (0,3,0)
  assert.ok(E6.indexOf('.ed8-alan .ed-onizleme .ed-tuval') > E6.indexOf('.ed8-alan.ed8-genis .ed-tuval{max-height:50vh}'));
  assert.match(b, /@media \(min-width:561px\)\{\n  \.ed8-alan \.ed-duzen\{grid-template-columns:minmax\(0,1fr\) minmax\(12rem,15rem\)\}/);
  assert.ok(b.includes('.ed6-arac-k{position:relative}'));
  assert.ok(b.includes('.ed6-yuzen-yer{position:absolute;grid-area:2 / 1;inset-block-start:0;inset-inline:0;block-size:0}'), 'ızgarada akış dışı: fazladan boşluk yok');
  assert.match(b, /\.ed6-yuzen-yer>\.ed6-yuzen\{position:absolute;[^}]*z-index:var\(--ck-z-yapiskan\);[^}]*max-inline-size:calc\(100% - 9rem\)/);
  assert.match(b, /body\.ed-mb-acik \.ed6-yuzen-yer>\.ed6-yuzen\{position:fixed;[^}]*inset-block-end:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom\) \+ var\(--s2\)\)/);
  assert.ok(b.includes('.ed6-yuzen-yer:has(>.ed6-yuzen:not([hidden]))+.ed6-arac-bilgi{visibility:hidden}'));
  assert.match(b, /@media \(pointer:coarse\),\(max-width:560px\)\{\n  \.ed6-miknatis\{display:none\}/);
  assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(/i.test(b), 'renk sabiti yok');
  assert.ok(!/z-index:\s*\d/.test(b), 'z-index token');
  assert.ok(!/(warn|danger|accent)/.test(b.replace(/\/\*[\s\S]*?\*\//g, '')), 'uyarı rengi kabuk sınıfından (.ed6-uyari), burada renk verilmez');
});

test('B7 ?v: editor.js f30, editor-e6.css f6 — başlıklar, TR/EN sayfada tek, eski sürüm yok', () => {
  assert.ok(ED.startsWith('/* editor.js?v=f30 '));
  assert.ok(E6.startsWith('/* editor-e6.css?v=f6 '));
  for (const f of ['editor.html', 'en/editor.html']) {
    const h = oku(f);
    assert.equal(h.split('/assets/editor.js?v=f30" defer').length - 1, 1, f);
    assert.equal(h.split('/assets/editor-e6.css?v=f6"').length - 1, 1, f);
    assert.ok(!/\/assets\/editor\.js\?v=f29"|\/assets\/editor-e6\.css\?v=f5"/.test(h), f + ' eski ?v');
    assert.ok(h.includes('/assets/editor-iz.js?v=f1"') && h.includes('/assets/editor.css?v=f17"'), f + ' öbür ?v değişmedi');
  }
});
