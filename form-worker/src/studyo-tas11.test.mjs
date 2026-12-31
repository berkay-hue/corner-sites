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
  assert.equal((CSS.match(/display:contents/g) || []).filter(Boolean).length >= 1, true);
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
