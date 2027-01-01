/* tas3 (tasarim1 yön B "Sahne önde"): LinkedIn gönderisi solda gerçek boyutta gönderi, sağda tek panel; sonuçta form çekmeceye iner.
   Ölçü ve ekran kanıtı tarayıcıda; burada kuruluşu taşıyan sözleşme ve betiğin davranışı sabitlenir. */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), 'utf8');
const CSS = oku('assets/studyo-linkedin.css'), JS = oku('assets/studyo-linkedin.js'), ORTAK = oku('assets/tasarim-sahne.css');
const T3 = CSS.slice(CSS.indexOf('/* ================= tas3 · Sahne önde'), CSS.indexOf('/* ================= tas7 · bekleme')).replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = { tr: oku('index.html'), en: oku('en/index.html') };
const SAHNE = Object.fromEntries(Object.entries(HTML).map(([d, h]) => { const i = h.indexOf('id="ts-sahne"'); return [d, h.slice(i, h.indexOf('</section>', i))]; }));
function govde(ad) { const i = JS.indexOf('\nfunction ' + ad + '('); assert.ok(i > 0, ad); return JS.slice(i + 1, JS.indexOf('\n}', i) + 2); }

test('tas3 ızgara: üst şerit + sahne + panel; yükseklik pencereye sığar, çerez bandı düşülür, en az 560', () => {
  const g = T3.slice(T3.indexOf('@media (min-width:1024px){'));
  assert.ok(g.includes('grid-template:var(--ts-bas) auto minmax(0,1fr)/minmax(0,1fr) var(--ts-panel)'));
  assert.ok(g.includes('height:calc(100dvh - var(--st-ust) - var(--cerez-h,0px));min-height:560px')); assert.match(g, /#icerik#icerik\{[^}]*overflow:hidden/);
  assert.ok(ORTAK.includes(':root{--ts-panel:400px;'), 'panel ölçüsü ortak dosyadan');
  assert.match(g, /#form \.li-gonder\{position:sticky;bottom:0;/, 'üret düğmesi, hak ve KVKK panelin altında durur');
  assert.ok(!/#icerik#icerik#icerik/.test(CSS), 'kimlik en çok iki kez yinelenir');
});
test('tas3 açılış: 112 px biçim şeridi + 600 px gönderi (≥1800 680); eski boş durum listesi sahnede görünmez, kısa pencerede konu 88 px', () => {
  assert.match(T3, /#d-bos \.ts-sahne\[data-tur=linkedin\]\{[^}]*grid-template:60px minmax\(0,1fr\) 44px\/var\(--lk-serit\) minmax\(0,1fr\)/);
  assert.ok(T3.includes('#d-bos .ts-gonderi{grid-area:2/2;place-self:center;width:min(100%,600px)}'));
  assert.match(T3, /@media \(min-width:1800px\)\{\s*#d-bos \.ts-gonderi,body\[data-ts-sonuc\] #icerik #li-panel>\*\{width:min\(100%,680px\)\}/);
  assert.ok(T3.includes('#icerik #d-bos>:is(.st-simge,.st-ornekler){display:none}'));
  assert.ok(T3.includes('@media (min-width:1024px) and (max-height:920px){#form #konu{height:88px;min-height:88px}}'));
});
test('tas3 sonuç: taslak şeridi | taslak | paylaş; taslak kendi sütununda kayar; Paylaş tek başına üstte 48 px (telefonda 52)', () => {
  assert.match(T3, /#d-sonuc:not\(\[hidden\]\)\{[^}]*grid-template:auto minmax\(0,1fr\) auto\/calc\(var\(--lk-serit\) \+ var\(--s6\)\) minmax\(0,1fr\) var\(--ts-panel\)/);
  assert.match(T3, /#d-sonuc>#li-panel\{[^}]*overflow-y:auto/);
  assert.ok(T3.includes('#d-sonuc .li-yy-gonder{order:-1;width:100%;min-height:48px}') && T3.includes('#d-sonuc .li-yy-gonder{min-height:52px}'));
});
test('tas3 çekmece: 440 px, sağdan; perde; hareket azaltmada geçiş yok; durum özniteliğini yalnız esle yazar', () => {
  assert.match(T3, /body\[data-ts-ayar\] #icerik #form\.st-yaz\{position:fixed;[^}]*width:min\(440px,92vw\)/);
  assert.match(T3, /prefers-reduced-motion:reduce\)\{body\[data-ts-ayar\] #icerik #form\.st-yaz\{transition:none\}\}/);
  assert.equal(JS.split("toggleAttribute('data-ts-ayar'").length - 1, 1); assert.equal(JS.split("toggleAttribute('data-ts-sonuc'").length - 1, 1);
  const f = govde('formKatla');
  assert.ok(f.includes("c=s&&!!gm&&gm.matches&&f.hasAttribute('data-sonuc-acik')"), 'yalnız ≥1024 ve sonuçta');
  assert.ok(f.includes("if(e.key==='Escape')") && f.includes('if(ac)ac.focus({preventScroll:true})'), 'Esc kapatır, odak düğmeye döner');
  assert.ok(f.includes('if(c)durgun(B);else mu.splice(0).forEach(function(x){x.inert=false})'));
  for (const d of ['tr', 'en']) assert.match(HTML[d], /<button[^>]*id="ts-ayar-ac"[^>]*aria-controls="form"|<button[^>]*aria-controls="form"[^>]*id="ts-ayar-ac"/, d);
});
test('tas3 kutusuz seçimler: seçili = kalın ad + 2 px mürekkep çizgi, amber yok; zorlanmış renkte 3 px Highlight', () => {
  assert.match(T3, /#gorsel-secim \.cip>input:checked\+label\{border-bottom-color:var\(--ink\);background:none;[^}]*font:var\(--t-13-k\)\}/);
  assert.match(T3, /\[role=tab\]\[aria-selected=true\]\{border-radius:0;box-shadow:0 2px 0 var\(--ink\)\}/);
  assert.ok(!/--accent/.test(T3), 'tas3 bölümü amber kullanmaz'); assert.ok(!/--ts-[a-z-]+:/.test(CSS), '--ts-* tanımı yalnız ortak dosyada');
  const z = T3.slice(T3.lastIndexOf('@media (forced-colors:active)'));
  assert.equal(z.split('border-bottom:3px solid Canvas}').length - 1, 2); assert.equal(z.split('border-bottom-color:Highlight').length - 1, 2);
});
test('tas3 telefon: sahne formun üstünde 204 px; kısa pencerede form önce', () => {
  const m = T3.slice(T3.indexOf('@media (max-width:1023px){'));
  assert.match(m, /\.st-onizle\{order:-1;/); assert.match(m, /\.ts-gonderi\{[^}]*height:var\(--lk-ornek-boy\)\}/);
  assert.ok(m.includes(':root{--lk-ornek-boy:204px;--lk-sahne-boy:350px}'));
  assert.match(m, /\(max-height:500px\)\{[^}]*\.st-onizle\{order:0\}/);
  /* inceleme B1: HTML parça parça inerken form önce çizilip kaymasın. Düzen #d-bos beklenmeden açık, sahnenin yeri ::before ile ayrılır */
  assert.ok(!T3.includes('#icerik:has(#d-bos:not([hidden]))') && m.includes('#icerik:not(:has(#d-bos[hidden]))'), 'kapı varsayılan açık');
  assert.match(m, /\.st-izgara:not\(:has\(>\.st-onizle\)\)::before\{content:"";order:-1;flex:none;height:var\(--lk-sahne-boy\)\}/);
  assert.match(m, /\.st-izgara>\.st-onizle\{order:-1;min-height:var\(--lk-sahne-boy\)/);
  assert.equal(m.split('.st-izgara:not(:has(>.st-onizle))::before{content:none}').length - 1, m.split('.st-izgara>.st-onizle{order:0}').length - 1, 'form önce olan hâllerde yer ayrılmaz');
});
test('tas3 sayfalar: iki dilde aynı kuruluş; örnek metinler kendi dilinde; satır içi stil yok; form ve durum sırası yerinde', () => {
  const iskelet = (h) => (h.match(/<[a-z]+|class="[^"]*"|id="[^"]*"|role="[^"]*"/g) || []).join(' ');
  assert.equal(iskelet(SAHNE.tr), iskelet(SAHNE.en));
  assert.match(SAHNE.tr, /class="ts-etiket">Örnek</); assert.match(SAHNE.en, /class="ts-etiket">Sample</);
  assert.ok(SAHNE.tr.includes('Örnek Marka') && SAHNE.en.includes('Sample Brand')); assert.ok(!/[ğışĞİŞ]/.test(SAHNE.en), 'EN örnekte Türkçe harf yok');
  for (const [d, h] of Object.entries(HTML)) {
    assert.ok(!/ style=/.test(SAHNE[d]), d); assert.equal((h.match(/class="st-gonder /g) || []).length, 2, d);
    const s = ['id="form"', 'id="ts-brif-konu"', 'id="konu"', 'id="uret"', 'id="d-bos"', 'id="ts-sahne"', 'id="d-yuk"', 'id="d-sonuc"'].map((x) => h.indexOf(x));
    assert.ok(s.every((x) => x > 0), d); assert.deepEqual(s, [...s].sort((a, b) => a - b), d);
    assert.ok(h.includes('/assets/tasarim-sahne.css?v='), d); assert.ok(h.indexOf('tasarim-sahne.css') < h.indexOf('studyo-linkedin.css'), d + ': sayfa kuralı ortak dosyadan sonra');
  }
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\b|fetch\(|localStorage/.test(govde('sahneKur')), 'sahne yalnız çizer');
});

/* ---- davranış: sahneKur küçük bir sahte belgede ---- */
function oge(etiket, sinif, metin) {
  const e = { etiket, sinif: new Set((sinif || '').split(' ').filter(Boolean)), oz: {}, cocuk: [], din: {}, dataset: {}, hidden: false, value: '', _m: metin || '', tabIndex: 0,
    get textContent() { return this._m + this.cocuk.map((c) => c.textContent).join(''); }, set textContent(v) { this._m = v; this.cocuk = []; },
    appendChild(c) { this.cocuk.push(c); return c; }, setAttribute(k, v) { this.oz[k] = v; }, addEventListener(t, f) { (this.din[t] ||= []).push(f); },
    fire(t, x = {}) { (this.din[t] || []).forEach((f) => f({ preventDefault() {}, ...x })); }, focus() { oge.odak = e; }, get id() { return this.oz.id; } };
  e.classList = { toggle: (k, a) => (a ? e.sinif.add(k) : e.sinif.delete(k)), contains: (k) => e.sinif.has(k) };
  return e;
}
const LI_SOZ = (/^function medyaSozu\(g\)\{.*\}$/m.exec(JS) || [''])[0];
function kur({ en = false, konu = '', arama = '', profil = () => null } = {}) {
  const kad = oge('b', '', en ? 'Sample Brand' : 'Örnek Marka'), av = oge('span', 'ts-av', en ? 'SB' : 'ÖM');
  const S0 = oge('section'), ko = oge('textarea'), f = oge('form'), bos = oge('div'), not = oge('p'), et = oge('span', '', en ? 'Sample' : 'Örnek'), nt = oge('span'), gv = oge('div'), gr = oge('figure'), fc = oge('figcaption'), ust = oge('div');
  const sk = ['hikaye', 'liste', 'gorus'].map((b, i) => { const x = oge('button'); x.dataset.bicim = b; x.oz.id = 'ts-s' + i; return x; }), g = { value: 'yok' };
  ['Üç ay boyunca yanlış şeyi ölçtük.', 'İkinci satır.'].forEach((m) => gv.appendChild(oge('p', '', m)));
  ko.value = konu; not.hidden = true; let zaman = 0; const kuyruk = [];
  const sec = { '.ts-kim b': kad, '.ts-av': av, '#ts-sahne': S0, '#konu': ko, '#form': f, '#d-bos': bos, '#aktarim-not': not, '.ts-ust': ust, '.ts-etiket': et, '.ts-not': nt, '.ts-govde': gv, '.ts-gorsel': gr, figcaption: fc, 'input[name=gorsel]:checked': g };
  const ddin = {};
  vm.runInNewContext(LI_SOZ + '\n' + govde('sahneKur') + '\nsahneKur();', { $: (x) => sec[x] || null, $$: (x) => (x === 'p' ? gv.cocuk.slice() : sk), EN: en, profil, basHarf: (a) => a.split(/\s+/).map((x) => x[0]).join('').slice(0, 2), T: (a, b) => (en ? b : a), el: oge, d: { readyState: 'interactive', addEventListener(t, f) { (ddin[t] ||= []).push(f); } } /* gerçek açılış: kabuk DOMContentLoaded içinden çağırır, yeni dinleyici çalışmaz */,
    window: { addEventListener() {} }, location: { search: arama }, performance: { now: () => zaman }, setTimeout: (fn, ms) => kuyruk.push([zaman + (ms || 0), fn]) });
  return { belge: (t) => (ddin[t] || []).forEach((f) => f({})), kad, av, S0, ko, f, bos, not, et, nt, gv, gr, fc, sk, g, ust, ilerle(ms) { zaman += ms; const v = kuyruk.splice(0); kuyruk.push(...v.filter((x) => x[0] > zaman)); v.filter((x) => x[0] <= zaman).forEach((x) => x[1]()); } };
}
test('tas3 davranış: boşken örnek; konu yazılınca kendi konusu + seçili biçimin iskeleti; silinince örnek döner', () => {
  for (const en of [false, true]) {
    const s = kur({ en });
    assert.equal(s.gv.cocuk[0].textContent, 'Üç ay boyunca yanlış şeyi ölçtük.');
    s.ko.value = '  **Yeni**  konu '; s.f.fire('input');
    assert.equal(s.et.textContent, en ? 'Live preview' : 'Canlı önizleme'); assert.ok(s.S0.sinif.has('ts-canli'));
    assert.equal(s.gv.cocuk[0].textContent, 'Yeni konu'); assert.equal(s.gv.cocuk.length, 4);
    const satir = s.gv.cocuk[1].cocuk[1].cocuk; assert.deepEqual(satir.map((x) => [...x.sinif][0]), ['ts-en-5', 'ts-en-4'], 'genişlik sınıfla, satır içi stil yok');
    s.ko.value = ''; s.f.fire('input'); assert.equal(s.et.textContent, en ? 'Sample' : 'Örnek'); assert.equal(s.gv.cocuk[1].textContent, 'İkinci satır.');
  }
});
test('tas2-ses: canlı önizlemede kullanıcının adı; gelene kadar boş yer tutucu, 8 sn sonra genel ad; örnekte hep örnek marka', () => {
  for (const en of [false, true]) {
    let p = null; const s = kur({ en, profil: () => p });
    assert.equal(s.kad.textContent, en ? 'Sample Brand' : 'Örnek Marka');
    s.ko.value = 'Konu'; s.f.fire('input'); assert.equal(s.kad.textContent, ''); assert.equal(s.av.textContent, '');
    s.ilerle(8000); assert.equal(s.kad.textContent, en ? 'Your name' : 'Senin adın', 'ad hiç gelmezse iskelet sonsuza kadar kalmaz');
    p = { name: 'Ada Sample' }; s.belge('smc-uye'); assert.equal(s.kad.textContent, 'Ada Sample'); assert.equal(s.av.textContent, 'AS');
    s.ko.value = ''; s.f.fire('input'); assert.equal(s.kad.textContent, en ? 'Sample Brand' : 'Örnek Marka');
  }
  assert.match(oku('assets/studyo-linkedin.css'), /:empty::before/);
});
test('tas3 davranış: biçim şeridi ok, Home, End ile gezilir; tek Tab durağı; seçilen örnek değişir', () => {
  const s = kur({ en: true });
  const bas = (i, key) => s.sk[i].fire('keydown', { key });
  bas(0, 'ArrowDown'); assert.equal(oge.odak, s.sk[1]); assert.deepEqual(s.sk.map((x) => x.tabIndex), [-1, 0, -1]); assert.match(s.gv.textContent, /^4 small changes/); assert.equal(s.gv.oz['aria-labelledby'], 'ts-s1');
  bas(1, 'End'); assert.equal(oge.odak, s.sk[2]); bas(2, 'ArrowRight'); assert.equal(oge.odak, s.sk[0]); bas(0, 'ArrowUp'); assert.equal(oge.odak, s.sk[2]); bas(2, 'Home'); assert.equal(oge.odak, s.sk[0]);
  assert.ok(!/[ğışĞİŞ]/.test(s.sk.slice(1).map((b) => (b.fire('click'), s.gv.textContent)).join('')), 'EN örnekleri İngilizce');
});
test('tas3 davranış: görsel seçimi örnekte yer açar, "görsel yok"ta kapanır', () => {
  const s = kur();
  s.g.value = 'stok'; s.f.fire('change'); assert.equal(s.gr.hidden, false); assert.match(s.fc.textContent, /stok fotoğraf/);
  s.g.value = 'medya'; s.f.fire('change'); assert.match(s.fc.textContent, /Seçtiğin medya/); s.g.value = 'yok'; s.f.fire('change'); assert.equal(s.gr.hidden, true);
});
test('tas3 kayıtlı taslak: adreste taslak varken örnek görünmez; açılamazsa ya da 12 sn geçerse görünür; bağlantısız açılışta hemen', () => {
  assert.ok(ORTAK.includes('#d-bos .ts-sahne:not([data-hazir]){visibility:hidden}'));
  const h = (s) => 'data-hazir' in s.S0.oz;
  const acilis = kur(); assert.equal(h(acilis), false); acilis.ilerle(0); assert.equal(h(acilis), true, 'bağlantısız açılışta örnek görünür');
  let s = kur({ arama: '?taslak=9' }); assert.equal(h(s), false); s.ilerle(150); assert.equal(h(s), false); s.not.hidden = false; s.ilerle(150); assert.equal(h(s), true);
  s = kur({ en: true, arama: '?draft=9' }); s.ilerle(150); assert.equal(h(s), false); s.ilerle(12000); assert.equal(h(s), true);
});
test('tas3 geciken taslak (B8): 400 ms sonra iskelet + tek durum sözü; bağlantısız açılışta hiç yazılmaz', () => {
  let s = kur({ arama: '?taslak=9' }); const yol = s.ust.cocuk[0];
  assert.ok(yol.sinif.has('ts-yol')); assert.equal(yol.oz.role, 'status');
  s.ilerle(399); assert.ok(!('data-yolda' in s.S0.oz)); s.ilerle(1); assert.ok('data-yolda' in s.S0.oz); assert.equal(yol.textContent, 'Taslak açılıyor…');
  s = kur({ en: true, arama: '?draft=9' }); s.ilerle(400); assert.equal(s.ust.cocuk[0].textContent, 'Opening draft…');
  s = kur(); s.ilerle(500); assert.ok(!('data-yolda' in s.S0.oz)); assert.equal(s.ust.cocuk[0].textContent, '');
  assert.match(CSS, /\[data-yolda\]:not\(\[data-hazir\]\) \.ts-gonderi\{position:relative;visibility:visible\}/);
});
test('tas3 çekmece + çerez bandı (B3, B6): bant durgunlaşmaz, Tab ikisi arasında döner; form açıkken iletişim kutusudur', () => {
  const f = govde('formKatla');
  assert.ok(f.includes("[role=alert],.ck-toast,.ckb,.ckb-bosluk'"));
  assert.ok(f.includes("[['role','dialog'],['aria-modal','true'],['aria-labelledby','h-index']]") && f.includes('else f.removeAttribute(x[0])'));
  for (const d of ['tr', 'en']) assert.ok(/<h1[^>]*id="h-index"/.test(HTML[d]), d);
  const b = f.indexOf("if(e.key!=='Tab')return;"), son = 'return true});', kod = f.slice(b, f.indexOf(son, b) + son.length);
  const tus = (ad) => ({ ad, tabIndex: 0, getClientRects: () => [1], closest: () => null, focus() { d.activeElement = this; } });
  const form = ['f1', 'f2', 'f3'].map(tus), bant = ['b1', 'b2'].map(tus), d = { activeElement: null };
  const bas = (bantli, odak, shiftKey) => {
    let durdu = false; d.activeElement = [...form, ...bant].find((x) => x.ad === odak);
    vm.runInNewContext('(function(){' + kod + '})()', { d, f: 'F', e: { key: 'Tab', shiftKey, preventDefault() { durdu = true; } }, $$: (sec, k) => (sec === '.ckb' ? (bantli ? ['B'] : []) : k === 'F' ? form : bant) });
    return durdu ? d.activeElement.ad : 'doğal';
  };
  assert.equal(bas(false, 'f3', false), 'f1'); assert.equal(bas(false, 'f1', true), 'f3'); assert.equal(bas(false, 'f2', false), 'doğal');
  assert.equal(bas(true, 'f3', false), 'b1'); assert.equal(bas(true, 'b2', false), 'f1'); assert.equal(bas(true, 'f1', true), 'b2'); assert.equal(bas(true, 'b1', true), 'f3');
});
test('tas3 inceleme: paylaş sırası DOM\'da da birincil önce (B7); 3000 aşımında Düzenle altta kalır (B10); zorunlu renkte harfler okunur (B5)', () => {
  assert.ok(govde('formKatla').includes("$('#li-yayin .li-yy-diger');if(dy&&dy.nextElementSibling)dy.parentNode.appendChild(dy)"));
  assert.match(T3, /\.li-metin>#li-arac-durum:has\(\.btn-ana\)\{position:sticky;/); assert.match(T3, /:has\(>#li-arac-durum \.btn-ana\) #li-arac\{position:relative;bottom:auto\}/); assert.match(T3, /:has\(>#li-arac-durum \.btn-ana\) #li-arac::before\{content:none\}/, 'yapışık zemin sayfanın üstüne taşmaz');
  assert.ok(T3.slice(T3.lastIndexOf('@media (forced-colors:active)')).includes('.ts-av,:is(#d-sonuc,#d-yuk) .li-av{border:1px solid CanvasText;background:Canvas;color:CanvasText}'));
  assert.equal(govde('formKatla').split("attributeFilter:['data-sonuc-acik']").length - 1, 0, 'kendi yazdığı öznitelik için gözlemci yok (B15)');
});
test('tas3 dar ve zorunlu renkler: 320\'de üç biçim adı tam okunur; küçük görsel kareleri zorunlu renkte de çizilir', () => {
  const dar = T3.slice(T3.indexOf('@media (max-width:359px){'));
  assert.ok(dar.startsWith('@media (max-width:359px){'));
  assert.ok(dar.includes('grid-template-columns:repeat(3,auto)'), 'sütun genişliği adına göre');
  assert.ok(dar.includes('#icerik#icerik :is(.ts-sekmeler,#sekmeler,.li-bk-sekme)>:is([role=tab],.li-bk-tur){gap:var(--s1b);white-space:nowrap}'));
  const zr = T3.slice(T3.lastIndexOf('@media (forced-colors:active){'));
  assert.match(zr, /#gorsel-secim \.cip>label::before\{[^}]*forced-color-adjust:none\}/);
  assert.match(zr, /\.cip:has\(#g-yok\)>label::before\{border:1px solid CanvasText/);
});
