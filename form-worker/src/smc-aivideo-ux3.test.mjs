// SMC AI Video UX bölüm 3 (22.12): Ayrıntılar + mod (A06, A07, A17; ortak dil O6, O9).
//   G4-1: Ayrıntılar'daki 10+ alan üç fieldset + legend (İçerik · Görünüm · Dil ve ton; aivideo-ayrinti.js grupla), anlamlı sıra;
//         ≤860'ta form eylem satırı (Video oluştur = tek data-birincil) alt çubuk + iOS güvenli alanın üstüne yapışır, yazı alanı odaktayken akışa döner.
//   G4-2: select → kit ck-secim, onay kutusu → kit ck-onay, logo dosyası → gizli girdi + "Logo seç" + dosya adı (kitlestir, dosya).
//         Form değerleri, name/id'ler ve gönderilen brif biçimi değişmez (elemanlar yalnız taşınır/sarılır).
//   G4-3: Viral anahtarı altında tek satır + "Daha fazla" (aivideo-viral.js; ayrıntı testleri aivideo-viral-yaratici.test.mjs).
//   G4-4: Yaratıcı brifi açılırsız (aivideo-brif.js; ayrıntı testleri aivideo-f12-6.test.mjs).
//   İnceleme: B1 yapışık satırda kısa maliyet özeti + Oluştur pasifken satır yapışmaz; B2 Akış aralığı; B3 telefonda yapışık satır tek sıra;
//   B4 Kaldır sonrası odak; B5 logo hatası düğmede; B6 düğme adı tekrarsız; B7 "Daha fazla" boşluğu; B8 "Dil ve ton"; B10 uzun ad kesilir.
// aivideo-ayrinti.js f2, aivideo.js f60, aivideo.css f42, aivideo-viral.js f8, aivideo-brif.js f5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
let gozlem = null; // childList gözlemcisi (kitlestir)
const ozGozcu = []; // öznitelik / içerik gözlemcileri: { h (hedef), f }
const ozBildir = (h) => ozGozcu.filter((g) => g.h === h).forEach((g) => g.f([]));
class Dugum {
  constructor(ad, doc) {
    Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, disabled: false,
      type: '', name: '', value: '', htmlFor: '', parentNode: null, ownerDocument: doc, tabIndex: 0, tiklandi: 0, nodeType: 1 });
  }
  _ayir(c) { if (c.parentNode) { const p = c.parentNode; p.children = p.children.filter((x) => x !== c); } }
  appendChild(c) { this._ayir(c); this.children.push(c); c.parentNode = this; if (gozlem) gozlem([{ addedNodes: [c] }]); return c; }
  insertBefore(c, ref) { this._ayir(c); const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  removeChild(c) { this.children = this.children.filter((x) => x !== c); c.parentNode = null; return c; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; const i = p.children.indexOf(this); return p.children[i + 1] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); ozBildir(this); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; ozBildir(this); }
  get firstChild() { return this.children[0] || null; }
  focus() { doc.activeElement = this; }
  get classList() {
    const n = this;
    return { add: (x) => { if (!(' ' + n.className + ' ').includes(' ' + x + ' ')) n.className = (n.className + ' ' + x).trim(); },
      remove: (x) => { n.className = (' ' + n.className + ' ').replace(' ' + x + ' ', ' ').trim(); },
      contains: (x) => (' ' + n.className + ' ').includes(' ' + x + ' ') };
  }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  click() { this.tiklandi++; (this.dinle.click || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  querySelectorAll(s) {
    if (s === 'select') return this.hepsi((x) => x.tagName === 'SELECT');
    if (s === 'label.onay') return this.hepsi((x) => x.tagName === 'LABEL' && x.classList.contains('onay'));
    throw new Error('desteklenmeyen seçici ' + s);
  }
  querySelector(s) { if (s === 'label') return this.hepsi((x) => x.tagName === 'LABEL')[0] || null; throw new Error('desteklenmeyen seçici ' + s); }
}
const doc = { createElement: (ad) => new Dugum(ad, doc) };
globalThis.document = doc;
globalThis.window = { document: doc, MutationObserver: class { constructor(f) { this.f = f; } observe(h, s) { if (s && s.attributes) ozGozcu.push({ h, f: this.f }); else gozlem = this.f; } } };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const AY = req(KOK + 'assets/aivideo-ayrinti.js');
const SRC = oku('assets/aivideo-ayrinti.js'), JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css'), VR_JS = oku('assets/aivideo-viral.js'), BR_JS = oku('assets/aivideo-brif.js');
const el = (ad, sinif, ek) => { const e = doc.createElement(ad); if (sinif) e.className = sinif; return Object.assign(e, ek || {}); };
const alanK = (kontrol, etiket) => { const k = el('div', 'alan-k'), l = el('label'); l.htmlFor = kontrol.id; l.textContent = etiket; k.appendChild(l); k.appendChild(kontrol); return k; };

/* aivideo.js baslangic'teki Ayrıntılar kurulumunun taklidi: kitle · [amaç ton] · rakamlar · [oran süre stil(+not) dil palet] · renkler · logo + ayar · brif */
function kurulum(o = {}) {
  const ic = el('div', 'st-acilir-ic');
  const kitle = el('input', null, { id: 'a1', type: 'text', value: 'KOBİ' });
  const amac = el('select', null, { id: 'a2', value: 'tanitim' }), ton = el('select', null, { id: 'a3', value: 'samimi' });
  const rak = el('textarea', null, { id: 'a4', value: '' });
  ic.appendChild(alanK(kitle, 'Hedef kitle'));
  const iz = el('div', 'av-izgara'); iz.appendChild(alanK(amac, 'Amaç')); iz.appendChild(alanK(ton, 'Ton')); ic.appendChild(iz);
  ic.appendChild(alanK(rak, 'Kaynaklı rakamlar'));
  const izgara = el('div', 'av-izgara av-ayar-izgara');
  const A = { oran: el('fieldset', 'av-oranlar'), sure: el('fieldset', 'av-segment av-sure'), tarz: el('fieldset', 'av-tarzlar'), dil: el('fieldset', 'av-segment av-dil'), palet: el('fieldset', 'av-paletler') };
  [A.oran, A.sure, A.tarz, A.dil, A.palet].forEach((x) => izgara.appendChild(x));
  ic.appendChild(izgara);
  const tarzYok = o.tarzYok ? el('p', 'ipucu av-tarz-yok') : null;
  if (tarzYok) izgara.insertBefore(tarzYok, A.tarz.nextSibling); // aivideo.js tarzKip: o.tarz.parentNode.insertBefore(tarzYok, o.tarz.nextSibling)
  A.renk = { kap: el('fieldset', 'av-renkler') }; ic.appendChild(A.renk.kap);
  const logo = el('input', null, { id: 'a9', type: 'file' }), lk = alanK(logo, 'Logo (isteğe bağlı)'); ic.appendChild(lk);
  const lay = el('div', 'av-logo-ayar'); ic.appendChild(lay);
  A.logo = { k: lk, i: logo };
  const br = o.br === false ? null : { kok: el('div', 'av-brif') };
  if (br) ic.appendChild(br.kok);
  return { ic, kitle, amac, ton, rak, A, br, tarzYok, lay, iz, izgara };
}

/* ---------- G4-1: üç grup ---------- */
test('G4-1 grupla: İçerik · Görünüm · Dil ve ton fieldset + legend; anlamlı sıra; eski kaplar kalkar; elemanlar aynı (değer/id korunur)', () => {
  for (const EN of [false, true]) {
    const k = kurulum({ tarzYok: true });
    const g = AY.grupla({ EN, ic: k.ic, kitle: k.kitle, amac: k.amac, ton: k.ton, rak: k.rak, ayar: k.A, br: k.br });
    assert.deepEqual(k.ic.children, [g.icerik, g.gorunum, g.ses], 'Ayrıntılar içinde yalnız üç grup (boş kap kalmaz)');
    assert.equal(k.iz.parentNode, null); assert.equal(k.izgara.parentNode, null);
    for (const [f, ad] of [[g.icerik, EN ? 'Content' : 'İçerik'], [g.gorunum, EN ? 'Look' : 'Görünüm'], [g.ses, EN ? 'Language and tone' : 'Dil ve ton']]) {
      assert.equal(f.tagName, 'FIELDSET'); assert.match(f.className, /^av-ayr-grup /);
      assert.equal(f.children[0].tagName, 'LEGEND'); assert.equal(f.children[0].textContent, ad);
    }
    // İçerik: [kitle + amaç] · süre · rakamlar · brif
    const [, cift, sure, rakK, brif] = g.icerik.children;
    assert.equal(cift.className, 'av-izgara av-ayr-cift');
    assert.deepEqual(cift.children.map((x) => x.children[1]), [k.kitle, k.amac]);
    assert.equal(sure, k.A.sure); assert.equal(rakK.children[1], k.rak); assert.equal(brif, k.br.kok);
    // Görünüm: [oran stil not palet] · renkler · logo · logo ayarı
    const [, iz2, renk, logoK, lay] = g.gorunum.children;
    assert.equal(iz2.className, 'av-izgara av-ayar-izgara', 'mevcut tam satır kuralları (.av-ayar-izgara>.av-tarzlar…) geçerli kalır');
    assert.deepEqual(iz2.children, [k.A.oran, k.A.tarz, k.tarzYok, k.A.palet], 'Yaratıcı notu stilin hemen ardında');
    assert.equal(renk, k.A.renk.kap); assert.equal(logoK, k.A.logo.k); assert.equal(lay, k.lay);
    // Dil ve ton: [dil + ton]
    assert.deepEqual(g.ses.children[1].children.map((x) => x.children[1] || x), [k.A.dil, k.ton]);
    // değerler, id'ler ve label for aynen
    assert.equal(k.kitle.value, 'KOBİ'); assert.equal(k.amac.value, 'tanitim'); assert.equal(k.ton.id, 'a3');
    assert.equal(k.ton.parentNode.children[0].htmlFor, 'a3');
  }
});

test('G4-1 grupla: brif yoksa (dosya yüklenmedi) ve not kurulmadıysa grup yine kurulur; ayar yoksa dokunmaz', () => {
  const k = kurulum({ br: false });
  const g = AY.grupla({ EN: false, ic: k.ic, kitle: k.kitle, amac: k.amac, ton: k.ton, rak: k.rak, ayar: k.A, br: null });
  assert.equal(g.icerik.children.length, 4);
  assert.deepEqual(g.gorunum.children[1].children, [k.A.oran, k.A.tarz, k.A.palet]);
  assert.equal(AY.grupla({ ic: k.ic }), null);
  assert.equal(AY.grupla(null), null);
});

/* ---------- G4-2: kit kontrolleri ---------- */
test('G4-2 kitlestir: select ck-secim içinde ck-girdi (label for/id/name/değer aynen), label.onay → ck-onay; tekrar güvenli; sonradan eklenen de', () => {
  const f = el('form', 'av-form'), s = el('select', null, { id: 's1', name: 'brif_sekil_dili', value: 'oto' }), k = alanK(s, 'Şekil dili');
  const lb = el('label', 'onay'), cb = el('input', null, { type: 'checkbox' }); lb.appendChild(cb);
  f.appendChild(k); f.appendChild(lb);
  gozlem = null;
  AY.kitlestir(f);
  assert.equal(s.parentNode.tagName, 'SPAN'); assert.equal(s.parentNode.className, 'ck-secim');
  assert.equal(s.parentNode.parentNode, k, 'alan kabı içinde, etiketten sonra');
  assert.equal(s.className, 'ck-girdi'); assert.equal(s.id, 's1'); assert.equal(s.name, 'brif_sekil_dili'); assert.equal(s.value, 'oto');
  assert.equal(k.children[0].htmlFor, 's1');
  assert.equal(lb.className, 'ck-onay');
  AY.kitlestir(f);
  assert.equal(k.hepsi((x) => x.className === 'ck-secim').length, 1, 'ikinci kez sarılmaz');
  // sonradan eklenen (ör. Kütüphanemden kutusu): gözlemci aynı kalıba sokar
  const lb2 = el('label', 'onay'); f.appendChild(lb2);
  assert.equal(lb2.className, 'ck-onay');
  gozlem = null;
  assert.match(SRC, /if \(a\[j\]\.nodeType === 1\) \{ kitYap\(k\); return; \}/, 'yalnız eleman eklenince (sayaç/metin değişimi tetiklemez)');
});

test('G4-2 dosya: gizli girdi + "Logo seç" + dosya adı; ad tekrarsız (B6); tıklama girdiyi açar (pasifken açmaz); esitle ad/title/disabled; hata düğmede (B5); Kaldır sonrası odak (B4)', () => {
  for (const EN of [false, true]) {
    const i = el('input', null, { id: 'a9', type: 'file' }); i._hata = el('p', 'alan-hata', { id: 'a9-h' }); i.setAttribute('aria-describedby', 'a9-i');
    const k = alanK(i, EN ? 'Logo (optional)' : 'Logo (isteğe bağlı)'), sil = el('button', 'btn-cizgi btn-kucuk'); k.appendChild(sil);
    sil.addEventListener('click', () => { sil.hidden = true; }); // aivideo.js kaldır dinleyicisi (o.goster → sil gizlenir); önce o kayıtlı
    const D = AY.dosya({ EN, i, k, sil });
    const sat = k.children[1];
    assert.equal(sat.className, 'av-dosya'); assert.deepEqual(sat.children, [i, D.dugme, D.ad, sil], 'Kaldır düğmesi aynı satırda');
    assert.match(i.className, /\bck-gizli\b/); assert.equal(i.tabIndex, -1); assert.equal(i.id, 'a9', 'id/for aynen');
    assert.equal(D.dugme.tagName, 'BUTTON'); assert.equal(D.dugme.type, 'button'); assert.equal(D.dugme.className, 'btn btn-cizgi btn-kucuk av-dosya-sec');
    assert.equal(D.dugme.textContent, EN ? 'Choose logo' : 'Logo seç');
    assert.equal(D.dugme.getAttribute('aria-labelledby'), null, 'ad yalnız görünen metin ("Logo" iki kez okunmaz)');
    assert.equal(k.children[0].htmlFor, 'a9', 'etiket girdide kalır');
    assert.equal(D.dugme.getAttribute('aria-describedby'), 'a9-ad a9-i a9-h');
    assert.equal(D.ad.textContent, EN ? 'No file chosen' : 'Dosya seçilmedi'); assert.ok(D.ad.hasAttribute('data-bos'));
    D.dugme.click(); assert.equal(i.tiklandi, 1);
    i.disabled = true; D.esitle(null); assert.equal(D.dugme.disabled, true, 'üretim kilidi / bileşen yok');
    D.dugme.click(); assert.equal(i.tiklandi, 1, 'pasifken dosya seçici açılmaz');
    i.disabled = false; D.esitle({ name: 'marka.png' });
    assert.equal(D.dugme.disabled, false); assert.equal(D.dugme.textContent, EN ? 'Change logo' : 'Logoyu değiştir');
    assert.equal(D.ad.textContent, 'marka.png'); assert.ok(!D.ad.hasAttribute('data-bos')); assert.equal(D.ad.getAttribute('title'), 'marka.png', 'uzun ad kesilse de tam adı title');
    // B5: alanHata girdiye aria-invalid yazar → düğme de geçersiz; temizlenince kalkar
    assert.equal(D.dugme.getAttribute('aria-invalid'), null);
    i.setAttribute('aria-invalid', 'true'); assert.equal(D.dugme.getAttribute('aria-invalid'), 'true');
    i.removeAttribute('aria-invalid'); assert.equal(D.dugme.getAttribute('aria-invalid'), null);
    // B4: Kaldır → düğme gizlenir → odak "Logo seç"e; kilitliyken (Kaldır gizlenmedi) odak çalınmaz
    doc.activeElement = sil; sil.click(); assert.equal(doc.activeElement, D.dugme);
    sil.hidden = false; sil.dinle.click = [() => {}, sil.dinle.click[1]]; doc.activeElement = sil; sil.click(); assert.equal(doc.activeElement, sil);
    D.esitle({}); assert.equal(D.ad.textContent, EN ? 'Logo selected' : 'Logo seçildi', 'kitten gelen adsız Blob');
  }
});

test('aivideo.js bağı: AY takma adı, grupla brif eklendikten sonra + kitlestir(f); logo düğmesi goster/kilit ile eşitlenir; özet metni; ≤889 satır', () => {
  assert.ok(JS.includes("var AY=w.SmcAvAyrinti&&typeof w.SmcAvAyrinti.grupla==='function'?w.SmcAvAyrinti:null;"));
  assert.ok(JS.includes("if(br){ic.appendChild(br.kok);br.goster(kipU.yaratici())}if(AY){AY.grupla({EN:EN,ic:ic,kitle:kitle,amac:amac,ton:ton,rak:rak,ayar:o,br:br});AY.kitlestir(f)}"));
  assert.ok(JS.includes("o.dy=AY?AY.dosya({EN:EN,i:i,k:k,sil:sil,blob:o.blob}):null;if(o.dy){var g0=o.goster,k0=o.kilit;o.goster=function(){g0();o.dy.esitle(o.blob)};o.kilit=function(q){k0(q);o.dy.esitle(o.blob)}}kap.appendChild(k);kap.appendChild(ay);return o;"));
  assert.ok(JS.includes("T('Kitle, süre, stil, logo, dil ve ton','Audience, length, style, logo, language and tone')"), 'özet alanları sayar (B8)');
  assert.ok(!JS.includes('İçerik, görünüm ve ses'));
  assert.ok(JS.includes("var ml=el('p','av-maliyet');f.appendChild(ml);f.appendChild(sira);if(AY&&AY.eylem)AY.eylem({EN:EN,ml:ml,sira:sira});"), 'B1 kısa maliyet özeti');
  assert.ok(JS.includes("var tas=dugme(T('Proje aç','Open a project'),'btn-cizgi av-tas-ac',function(){"), 'B3 sınıf (AX16: Proje aç)');
  assert.ok(!JS.includes('Kitle, amaç, ton, süre, oran, dil, palet'));
  // davranış dokunulmadı: Video oluştur tek birincil, kipGoster/aivideo_pro kuralı, maliyet satırı
  assert.equal((JS.match(/gonder=el\('button','btn btn-ana',T\('Video oluştur','Create video'\)\);gonder\.type='submit';gonder\.setAttribute\('data-birincil',''\);/g) || []).length, 1);
  assert.ok(JS.includes('vrA.goster(VRM.kipGoster(q)&&!(q&&q.aivideo_pro&&Array.isArray(q.aivideo_pro.bicim)&&q.aivideo_pro.bicim.length>0))'));
  assert.ok(JS.split('\n').length <= 889, 'aivideo.js ≤889 satır (' + JS.split('\n').length + ')');
  assert.doesNotMatch(SRC, /innerHTML|insertAdjacentHTML|\.style\.|style=/, 'HTML dizesi / satır içi stil yok');
});

test('G4-3/G4-4 kaynak: viral kutusu ck-onay + Daha fazla (aria-expanded); maliyet cümlesi aynen; brif iç içe details değil', () => {
  assert.ok(VR_JS.includes("lb.className = 'ck-onay';"));
  assert.ok(VR_JS.includes("kisa: 'Viral seçimi deneyseldir, garanti değildir. Viral hakkından 1 düşer.'"));
  assert.ok(VR_JS.includes("kisa: 'The viral choice is experimental, not a guarantee. Uses 1 Viral video.'"));
  assert.ok(VR_JS.includes("db.setAttribute('aria-expanded', ic.hidden ? 'false' : 'true')"));
  assert.ok(!BR_JS.includes("el('details', 'st-acilir av-brif')"));
  assert.ok(BR_JS.includes("const det = el('div', 'av-brif')"));
});

/* ---------- İnceleme B1: yapışık satırda kısa maliyet özeti ---------- */
test('B1 eylem: özet satırın başında, aria-hidden, maliyetin ilk parçası; ml gizli/boşsa gizli; yapışıklık ml.bottom > sira.top', () => {
  const sira = el('div', 'av-eylem'), g = el('button', 'btn btn-ana'); sira.appendChild(g);
  const ml = el('p', 'av-maliyet'); ml.textContent = 'Bu video 10 kredi kullanır · bu ay 8, bugün 5 video hakkın kaldı.';
  let mlAlt = 500, siraUst = 600;
  Object.assign(ml, { getClientRects: () => (ml.hidden ? [] : [1]), getBoundingClientRect: () => ({ bottom: mlAlt }) });
  Object.assign(sira, { isConnected: true, getBoundingClientRect: () => ({ top: siraUst }) });
  const E = AY.eylem({ ml, sira });
  assert.equal(sira.children[0], E.kisa, 'satırın ilk öğesi (düğmelerin üstünde)'); assert.equal(sira.children[1], g);
  assert.equal(E.kisa.tagName, 'P'); assert.equal(E.kisa.className, 'av-maliyet-kisa');
  assert.equal(E.kisa.getAttribute('aria-hidden'), 'true', 'tam satır akışta okunur; özet tekrar okunmaz');
  assert.equal(E.kisa.textContent, 'Bu video 10 kredi kullanır.'); assert.equal(E.kisa.hidden, false);
  E.olc(); assert.ok(!sira.hasAttribute('data-av-yapisik'), 'yerinde: ml satırın hemen üstünde');
  siraUst = 400; E.olc(); assert.ok(sira.hasAttribute('data-av-yapisik'), 'satır ml\'nin üstüne kaydı = yapışık');
  // ml değişince (gözlemci): Viral (yalnız kalan hak) → büyük harfle başlar; gizlenince özet de gizli ve yapışık sayılmaz
  ml.textContent = 'bu ay 8, bugün 5 video hakkın kaldı.'; ozBildir(ml);
  assert.equal(E.kisa.textContent, 'Bu ay 8, bugün 5 video hakkın kaldı.');
  ml.hidden = true; ozBildir(ml); assert.equal(E.kisa.hidden, true);
  E.olc(); assert.ok(!sira.hasAttribute('data-av-yapisik'));
  ml.hidden = false; ml.textContent = ''; ozBildir(ml); assert.equal(E.kisa.hidden, true, 'boş maliyet → özet yok');
  assert.equal(AY.eylem({ ml }), null); assert.equal(AY.eylem(null), null);
});

/* ---------- CSS ---------- */
test('CSS UX bölüm 3: dosya sonunda; gruplar, yapışkan CTA (≤860, alt çubuk + güvenli alan, odakta akışa döner), kit kontrolleri; yalnız belirteç', () => {
  const i = CSS.indexOf('/* ---------- UX bölüm 3 (A06, A07, A17; O6, O9)');
  assert.ok(i > CSS.indexOf('/* ---------- UX bölüm 8'), 'dosyanın sonunda');
  const B = CSS.slice(i), K = B.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|z-index|!important|url\(/.test(K), 'ham renk / katman / important yok');
  assert.ok(K.includes('.av-ayr-grup{display:grid;gap:var(--s4);min-width:0;margin:0;padding:0;border:0}'));
  assert.ok(K.includes('.av-ayr-grup>legend{float:left;width:100%;'), 'legend ızgara öğesi, çerçeve çentiklenmez');
  assert.ok(K.includes('.av-ayr-grup+.av-ayr-grup{padding-top:var(--s6);border-top:1px solid var(--line)}'));
  assert.ok(K.includes('.av-ayrinti:not(.av-akis)>.st-acilir-ic{gap:var(--s6)}'), 'Akış açılırı (av-ayrinti av-akis) 12 px kalır (B2)');
  assert.ok(!K.includes('.av-ayrinti>.st-acilir-ic{'));
  assert.ok(K.includes('.av-maliyet-kisa{display:none}'));
  assert.ok(K.includes('.av-eylem[data-av-yapisik]>.av-maliyet-kisa:not([hidden]){display:block;flex:1 0 100%;'), 'B1 yalnız yapışıkken');
  assert.ok(K.includes('.av-eylem:is(.av-uretiliyor,.av-gelistiriliyor)>.av-maliyet-kisa{display:none}'));
  assert.ok(K.includes('@media (max-width:480px){.av-eylem[data-av-yapisik]:not(:focus-within)>.av-tas-ac{display:none}}'), 'B3');
  assert.ok(K.includes('.av-dosya-ad{flex:1 1 8rem;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;'), 'B10');
  assert.ok(K.includes('.av-dosya>.av-dosya-sec[aria-invalid="true"]{border-color:var(--danger);'), 'B5');
  assert.ok(K.includes('.av-viral-satir{display:flex;flex-wrap:wrap;align-items:baseline;gap:var(--s1) var(--s2);'), 'B7');
  const m = K.slice(K.indexOf('@media (max-width:860px){'));
  assert.match(m, /\.av-form>\.av-eylem\{position:sticky;bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\)\);/);
  assert.match(m, /\.av-form:has\(:is\(input:not\(\[type="checkbox"\],\[type="radio"\],\[type="range"\],\[type="color"\],\[type="file"\]\),textarea\):focus\)>\.av-eylem\{position:static;box-shadow:none\}/, 'klavye açıkken içerik örtülmez');
  assert.match(m, /\.av-form :is\(input,select,textarea,summary,button,a,\[tabindex\]\):not\(\.av-eylem \*\)\{scroll-margin-bottom:/);
  assert.ok(m.includes('.av-form:not([aria-busy]):has(>.av-eylem>[data-birincil][aria-disabled="true"])>.av-eylem{position:static;box-shadow:none}'), 'B1: pasifken gerekçe kutusu düğmenin üstünde kalır');
  assert.ok(!/Legend görünür 14 px/.test(B), 'B9 yorum');
  assert.ok(K.includes('.av-form .ck-secim>select{padding-inline-end:var(--s8)}'), 'kit oku uygulama dolgusunun altında kalmaz');
  assert.ok(K.includes('.alan-k .av-dosya>input.ck-gizli[type="file"]{position:absolute;width:1px;height:1px;'), 'studyo .alan-k input kuralı gizli girdiyi boyamaz');
  assert.ok(K.includes('.av-viral-kip[hidden],.av-klip-anahtar[hidden],.av-viral-daha-ic[hidden]{display:none}'));
  assert.ok(K.includes('.av-viral-daha[aria-expanded="true"]::after'));
  assert.match(K, /@media \(forced-colors:active\)\{[^@]*\.av-viral-satir>\.btn\.av-viral-daha\{color:LinkText\}/);
  assert.ok(!CSS.includes('.av-brif .st-acilir-ic{'), 'ölü brif açılır kuralı kalktı');
});

/* ---------- HTML + ?v ---------- */
test('?v: aivideo-ayrinti f2 (puan → ayrinti → brif → … → aivideo.js f60), aivideo.css f42, viral f8, brif f5; eski ?v yok (TR+EN)', () => {
  for (const f of ['ai-video.html', 'en/ai-video.html']) {
    const H = oku(f);
    assert.ok(H.includes('<script src="/assets/aivideo-puan.js?v=f13" defer></script>\n<script src="/assets/aivideo-ayrinti.js?v=f4" defer></script>\n<script src="/assets/aivideo-brif.js?v=f14" defer></script>'), f);
    assert.ok(H.indexOf('aivideo-ayrinti.js?v=f4') < H.indexOf('/assets/aivideo.js?v=f101'), 'aivideo.js öncesi');
    assert.equal((H.match(/aivideo-ayrinti\.js/g) || []).length, 1);
    assert.ok(H.includes('/assets/aivideo.css?v=f73"') && H.includes('/assets/aivideo-viral.js?v=f18"'));
    for (const e of ['aivideo.js?v=f59', 'aivideo.css?v=f41', 'aivideo-ayrinti.js?v=f1"', 'aivideo-viral.js?v=f7"', 'aivideo-brif.js?v=f4"']) assert.ok(!H.includes(e), f + ' ' + e);
  }
  assert.match(SRC, /^\/\* aivideo-ayrinti\.js\?v=f4 /);
});
