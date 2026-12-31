// node --test src/studyo-tas11.test.mjs — tas11 LinkedIn telefon: basış anı, çerez bandı açıkken Paylaş/Kopyala, 568x320, koyu tema.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const oku = (p) => readFileSync(new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), TEL = oku('assets/studyo-linkedin-telefon.js'), HAM = oku('assets/studyo-linkedin.css');
const CSS = HAM.replace(/\/\*[\s\S]*?\*\//g, '');
const HTML = { tr: oku('index.html'), en: oku('en/index.html') };

/* ---- 1) basış anı ---- */
/** kural satırının içinde bulunduğu @media başlıkları */
function ust(secici) {
  const i = CSS.indexOf(secici); assert.ok(i > 0, secici); const yol = [];
  for (let k = 0; k < i; k++) { if (CSS[k] === '{') yol.push(CSS.slice(Math.max(CSS.lastIndexOf('}', k), CSS.lastIndexOf('{', k - 1), CSS.lastIndexOf(';', k)) + 1, k).trim()); else if (CSS[k] === '}') yol.pop(); }
  return yol;
}
test('tas11 basış: beklerken form ve önizleme sarmalı kutu çizmez, yalnız telefonda; form açıkken ve sonuçta kural yok', () => {
  const s = 'main#icerik>.st-izgara>.st-onizle[data-gorunum="yuk"],main#icerik>.st-izgara:has(>.st-onizle[data-gorunum="yuk"])>#form:has(.li-konu-satir){display:contents}';
  assert.equal(CSS.split(s).length, 2);
  assert.ok(ust(s).some((m) => m.includes('max-width:1023px')), '≥1024 değişmez');
  assert.ok(!/\[data-gorunum="(?:sonuc|bos|hata)"\][^{}]*\{display:contents\}/.test(CSS));
  assert.match(CSS, /#yuk-metin\{min-height:var\(--ck-lh-14\)\}/, 'durum yazısı gelince satır kaymaz');
});
/** telefon dosyası sahte sayfada: basılan andaki yer → bekleme kartının hareketi */
function gelis({ ornek = 106, konu = 400, az = false, genis = false, bekle = 100, animate = true } = {}) {
  const kayit = []; let saat = 5000;
  const kutu = (ust) => ({ getClientRects: () => (ust === null ? [] : [1]), getBoundingClientRect: () => ({ top: ust }) });
  const oge = (y, ad) => Object.assign(kutu(y), animate ? { animate(k, o) { kayit.push([ad, k, o]); } } : {});
  const ur = { dis: {}, addEventListener(t, f, y) { this.dis[t] = [f, y]; } };
  const m = { '#d-bos .ts-gonderi': kutu(ornek), '#konu': kutu(konu), '#d-yuk .li-kart': oge(185, 'kart'), '#d-yuk .li-bk-sekme': oge(121, 'sekme') };
  const i = TEL.indexOf('var bas=null,az='), j = TEL.indexOf('  function yaz(s,a,w)', i); assert.ok(i > 0 && j > i);
  const c = { $: (s) => m[s] || null, ur, gm: { matches: genis }, window: { innerHeight: 844, matchMedia: () => ({ matches: az }) }, Date: { now: () => saat } };
  const son = TEL.slice(i, j); const kes = son.indexOf('function tasiGel(){'); let n = 0, k = son.indexOf('{', kes); do { if (son[k] === '{') n++; else if (son[k] === '}') n--; k++; } while (n);
  vm.runInNewContext(son.slice(0, k) + ';this.gel=tasiGel', c);
  return { kayit, bas() { ur.dis.click[0](); saat += bekle; }, gel: c.gel, yakala: ur.dis.click[1] };
}
test('tas11 basış: kart, basılan andaki örnek kartın yerinden iner; o görünmüyorsa konu alanının yerinden', () => {
  const t = gelis(); t.bas(); t.gel(); assert.equal(t.yakala, true, 'form işlemeden önce ölçülür');
  assert.equal(t.kayit[0][0], 'kart'); assert.equal(t.kayit[0][1][0].transform, 'translateY(-79px)'); assert.equal(t.kayit[0][1][1].transform, 'none');
  assert.ok(t.kayit[0][2].duration <= 300); assert.equal(t.kayit[1][0], 'sekme');
  const u = gelis({ ornek: -300, konu: 91 }); u.bas(); u.gel(); assert.equal(u.kayit[0][1][0].transform, 'translateY(-94px)');
  const a = gelis({ ornek: null, konu: 400 }); a.bas(); a.gel(); assert.equal(a.kayit.length, 1, 'aşağıdan gelirken sekmelerin üstünden geçmez');
});
test('tas11 basış: az harekette, geniş ekranda, basmadan gelen beklemede ve geç gelen yanıtta hareket yok', () => {
  for (const o of [{ az: true }, { genis: true }, { bekle: 2000 }, { animate: false }, { ornek: 187 }]) { const t = gelis(o); t.bas(); t.gel(); assert.equal(t.kayit.length, 0, JSON.stringify(o)); }
  const t = gelis(); t.gel(); assert.equal(t.kayit.length, 0); t.bas(); t.gel(); t.gel(); assert.equal(t.kayit.length, 2, 'bir basış bir hareket');
});
test('tas11 basış: ekran başa geldikten sonra aynı karede ölçülür; telefon dosyası gelmezse sayfa onsuz sürer', () => {
  assert.ok(LI.includes("window.scrollTo({top:0,behavior:'instant'});if(tel&&tel.gel)tel.gel();if(vz&&"));
  assert.ok(!/setTimeout|requestAnimationFrame/.test(TEL.slice(TEL.indexOf('function tasiGel'), TEL.indexOf('function yaz('))));
});

/* ---- 2) çerez bandı ---- */
const YATAY = '@media (min-width:560px) and (max-width:1023px) and (max-height:500px)', IKI = '{--li-ad:grid;--li-ton-sut:var(--li-ton-gen,3);--li-ton-en:min-content;--li-ton-sar:nowrap}';
test('tas11 çerez: bant açıkken yatay telefonda araçlar iki satır; bant kapalıyken eski dört satır kalır', () => {
  assert.deepEqual(ust('.ckb-acik #d-sonuc #li-arac' + IKI), [YATAY, '@media (max-height:440px)']);
  const g = CSS.match(/#icerik #d-sonuc \.li-metin>#li-arac\{position:sticky;[^}]*\}/)[0];
  assert.ok(g.includes('display:var(--li-ad,flex)') && g.includes('grid-template-columns:repeat(2,auto)') && g.includes('flex-direction:column'));
  { const blok = CSS.slice(CSS.indexOf(g)); assert.ok(!/(?<![-\w])order:|auto-flow/.test(blok), 'görünen sıra belge sırası'); }
  assert.ok(CSS.includes('minmax(var(--li-ton-en,132px),auto));white-space:var(--li-ton-sar,normal)}'), 'bant kapalıyken menü aynı');
});
test('tas11 çerez: araçların belge sırası Kopyala, Düzenle, Metni ayarla, Paylaş; bandın kendisine kural yazılmaz', () => {
  for (const h of Object.values(HTML)) { const y = ['li-kopya', 'li-duzenle', 'li-ton', 'li-arac-paylas'].map((i) => h.indexOf(`id="${i}"`)); assert.ok(y[0] > 0); assert.deepEqual(y, [...y].sort((a, b) => a - b)); }
  assert.deepEqual(CSS.match(/\.ckb(?!-acik|-ilk)[\w-]*/g), ['.ckb-bosluk'], 'bant kuralları ana dalla aynı'); assert.ok(!/--cerez-h\s*:/.test(CSS), 'bandın boyunu yalnız panel.js yazar');
});

/* ---- 3) 568x320 ve öteki çok alçak ekranlar ---- */
const DAR = '@media (max-width:639px) and (max-height:372px)';
test('tas11 alçak ekran: 372 ve altında bant kapalıyken de araçlar iki satır; 844x390 ve 667x375 bant kapalıyken eski düzende', () => {
  assert.deepEqual(ust('#d-sonuc #li-arac' + IKI), [YATAY, '@media (max-height:372px)']);
  assert.ok(CSS.includes('@media (max-height:372px){#d-sonuc #li-arac' + IKI));
});
test('tas11 alçak ekran: 640 altında araçlar gönderinin altında tek satır, menünün hemen üstünde yapışık; bildirim ve hata çubuğun üstünde', () => {
  const s = '#d-sonuc #li-panel>.li-metin>#li-arac{--li-ad:flex;'; assert.deepEqual(ust(s), [YATAY, DAR]);
  const b = CSS.slice(CSS.indexOf(DAR)), al = (x) => { const i = b.indexOf(x + '{'); assert.ok(i > 0, x); return b.slice(i, b.indexOf('}', i)); };
  const a = al('#d-sonuc #li-panel>.li-metin>#li-arac');
  for (const p of ['grid-area:auto', 'top:auto', 'bottom:var(--li-dip)', 'flex-direction:row', 'background:var(--bg)']) assert.ok(a.includes(p), p);
  const ustu = b.slice(0, 900); assert.ok(ustu.includes('--li-arac-ust:calc(var(--li-alt-bar,var(--alt-bar)) + env(safe-area-inset-bottom,0px) + var(--cerez-h,0px) + var(--dokunma) + 1px)'), 'bant boyu hesapta');
  assert.ok(ustu.includes('scroll-padding-bottom:calc(var(--li-arac-ust) + var(--s2))'), 'odak çubuğun altında kalmaz');
  assert.ok(al(':is(.ck-toast-bolge,#toast)').includes('bottom:calc(var(--li-arac-ust)'));
  assert.ok(al('#d-sonuc #li-panel>.li-metin>#li-arac-durum:has(.btn-ana)').includes('bottom:calc(var(--li-arac-ust)'));
});
test('tas11 alçak ekran: Metni ayarla menüsü üst çubukla araç çubuğu arasına sığar, gerisi içinde kayar; önce vh sonra svh', () => {
  const b = CSS.slice(CSS.indexOf(DAR)), vh = b.indexOf('max-height:calc(100vh - var(--st-ust) - var(--li-arac-ust)'), svh = b.indexOf('@supports (height:100svh){#li-arac #li-ton-menu:not([hidden]){max-height:calc(100svh - var(--st-ust) - var(--li-arac-ust)');
  assert.ok(vh > 0 && svh > vh); assert.ok(b.slice(vh, svh).includes('overflow-y:auto'));
});

/* ---- 4) koyu tema ---- */
test('tas11 koyu tema: çerçeveli düğme ve seçili olmayan taslak kenarı --edge; 1024 ve üstü, açılış, açık tema ve zorlanmış renkler dışarıda', () => {
  const m = CSS.match(/@supports \(color:light-dark\(Canvas,Canvas\)\)\{\s*@media ([^{]*)\{\s*([^{}]*)\{([^}]*)\}\s*\}\s*\}/); assert.ok(m, 'tek blok; desteklemeyen tarayıcıda hiç uygulanmaz');
  assert.equal(m[1], 'screen and (max-width:1023px) and (forced-colors:none)');
  assert.equal(m[3], 'border-color:light-dark(var(--line),var(--edge))', 'açık temada kenar eskisi gibi --line');
  assert.deepEqual(m[2].split(',\n').map((x) => x.trim()), ['#icerik#icerik :is(#d-sonuc,#d-yuk) .btn-cizgi:not(#li-arac .btn-cizgi,#li-arac-paylas,#yuk-vazgec)', '#li-ek-dlg#li-ek-dlg .btn-cizgi', '#icerik#icerik :is(#d-sonuc>#sekmeler>[role=tab][aria-selected=false],#d-yuk .li-bk-tur)::before']);
  assert.equal(CSS.split('light-dark(var(').length, 2);
  assert.ok(!/prefers-color-scheme|\[data-theme/.test(CSS), 'dosyada ayrı koyu blok yok');
});
test('tas11 koyu tema: tokens.css color-scheme değerini iki koyu yolda da kurar (light-dark bunu okur)', () => {
  const T = oku('assets/tokens.css'); assert.match(T, /:root\s*\{[^}]*color-scheme:\s*light/);
  for (const k of [':root:not([data-theme="light"])', ':root[data-theme="dark"]']) { const i = T.indexOf(k); assert.ok(i > 0, k); assert.match(T.slice(i, T.indexOf('}', i)), /color-scheme:\s*dark/, k); }
});
test('tas11 koyu tema: --edge koyu zeminlerde en az 3, eski --line altındaydı', () => {
  const T = readFileSync(new URL('../../sites/app.socialmediacorner.co/assets/tokens.css', import.meta.url), 'utf8');
  const d = T.slice(T.indexOf(':root[data-theme="dark"]')), renk = (n) => d.match(new RegExp(`--${n}:\\s*(#[0-9a-f]{6})`, 'i'))[1];
  const l = (h) => { const [r, g, a] = [1, 3, 5].map((i) => { const v = parseInt(h.slice(i, i + 2), 16) / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * a; };
  const k = (a, b) => { const [x, y] = [l(a), l(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
  for (const z of [renk('bg'), renk('surface'), '#252523']) { assert.ok(k(renk('edge'), z) >= 3, z); assert.ok(k(renk('line'), z) < 3, z); }
});
