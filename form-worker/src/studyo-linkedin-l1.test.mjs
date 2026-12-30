// 23.12 LinkedIn gönderisi L1 — yerleşim ve tek satırlık düzeltmeler (liux YOL §1 L1).
// Sonuç DOM sırası (kart → [ek/medya satırı] → ölçü → araç çubuğu → #cubuk-not → Yayınla kartı; L7: medya satırı kartın altına döndü), yükleme iskeleti, kısa ölçü satırı,
// Düzenle'de aria-pressed yok, "Kuyrukta planla" görünen ad = erişilebilir ad, dar ekran/dokunma/forced-colors CSS kuralları.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const LI = oku('assets/studyo-linkedin.js');
const YY = oku('assets/studyo-linkedin-yayin.js');
const CSS = oku('assets/studyo-linkedin.css');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR], ['EN', EN]];

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}
/* #d-sonuc bloğu: açılıştan #d-hata'ya kadar */
const sonucBlok = (s) => s.slice(s.indexOf('id="d-sonuc"'), s.indexOf('id="d-hata"'));

test('B2-2a/B3-4 + B4-1 (+L7): (li2ux3) sonuç sırası kart → ölçü → araç çubuğu → not → durum → ek/medya satırı → paylaş (gerçek DOM sırası, TR + EN)', () => {
  for (const [ad, s] of SAYFA) {
    const b = sonucBlok(s);
    const yer = ['class="li-kart"', 'id="li-olcu"', 'id="li-arac"', 'id="li-arac-not"', 'id="li-arac-durum"', 'id="li-gorsel-alt"', 'id="li-ek-alt"', 'id="li-medya"', 'id="cubuk-not"', 'id="kayit-not"'].map((x) => [x, b.indexOf(x)]);
    for (const [x, i] of yer) assert.ok(i > 0, ad + ' ' + x);
    for (let n = 1; n < yer.length; n++) assert.ok(yer[n - 1][1] < yer[n][1], ad + ': ' + yer[n - 1][0] + ' < ' + yer[n][0]);
    // L7 (L1 O1 kararı): tek satırlık medya yuvası panelde, ek satırının hemen altında (ek varken CSS ile gizli);
    // böylece "LinkedIn'de paylaş"ın altında kalmaz, klavye sırası araçlar → medya → paylaş (li2ux3)
    const panel = b.slice(b.indexOf('id="li-panel"'), b.indexOf('id="cubuk-not"'));
    assert.ok(panel.includes('id="li-medya"'), ad + ': medya satırı panelde, kartın altında');
    assert.ok(!b.slice(b.indexOf('id="cubuk-not"')).includes('id="li-medya"'), ad + ': medya satırı Yayınla kartının (cubuk-not sonrası) altında değil');
    assert.ok(panel.includes('id="li-gorsel-alt"') && panel.includes('id="li-ek-alt"'), ad + ': ek/görsel satırı metin bölümünün altında, panelde');
    assert.ok(!/\border\s*:/.test(CSS.slice(CSS.indexOf('L1 ·'), CSS.indexOf('/* ================= tas3 · Sahne önde'))), 'sıra order ile değil');
  }
  // Yayınla kartı #cubuk-not'un SONRASINA girer (öncesine değil)
  assert.match(YY, /cn\.parentNode\.insertBefore\(kart,cn\.nextSibling\);/);
  assert.ok(!/insertBefore\(kart,cn\)/.test(YY));
});

test('B1-1: yükleme iskeleti kartı taklit eder — dış/iç .isk yok; sekme hapı, avatar, satırlar, tepki çizgisi (TR + EN aynı)', () => {
  const isk = (s) => { const y = s.slice(s.indexOf('id="d-yuk"'), s.indexOf('id="d-sonuc"')); return y.slice(y.indexOf('isk-kart') - 12, y.indexOf('id="yuk-vazgec"')); };
  const t = isk(TR), e = isk(EN);
  assert.equal(t, e, 'TR/EN iskelet aynı');
  assert.ok(!t.includes('class="isk isk-kart"'), 'dış kap .isk taşımaz');
  assert.ok(!/<div class="isk">/.test(t), 'iç sarmalayıcı .isk taşımaz');
  assert.match(t, /<div class="isk-kart li-isk" aria-hidden="true">/);
  const sekme = t.match(/<div class="li-isk-sekme">((?:<span class="isk isk-sat"><\/span>)+)<\/div>/);
  assert.ok(sekme && sekme[1].split('</span>').length - 1 === 3, '3 sekme hapı');
  assert.match(t, /<span class="isk isk-yuv"><\/span>/);
  assert.ok((t.match(/class="isk isk-sat( [ok])?"/g) || []).length >= 3 + 2 + 4 + 4, 'sekme + ad + gövde + tepki parçaları');
  assert.match(t, /<div class="li-isk-tepki">/);
  // her görünür parça kendi parıltısını taşır: .isk olmayan isk-sat/isk-yuv yok
  assert.ok(!/class="isk-(sat|yuv)[ "]/.test(t));
  assert.match(CSS, /#d-yuk \.li-isk\{background:var\(--surface\)\}/);
  assert.match(CSS, /\.li-isk-sekme \.isk-sat\{flex:0 1 64px;min-width:0\}/, '320 px kartta haplar daralır, taşmaz');
  assert.match(CSS, /\.li-isk-tepki \.isk-sat\{flex:0 1 48px;min-width:0;/);
  assert.match(CSS, /\.li-isk-tepki\{[^}]*border-top:1px solid var\(--line\)/);
});

/* olcuYaz'ı gerçek kaynaktan çalıştırır; DOM yerine küçük sahte */
function olcuCalis(metin, en) {
  const kutu = { cocuk: [], set textContent(v) { this.cocuk = []; }, appendChild(x) { this.cocuk.push(x); } };
  const c = {
    EN: en, KAT: 210, LI_MAX: 3000, kopruYenile() {}, aracYaz() {}, metin: () => metin, $: () => kutu,
    T: (a, b) => (en ? b : a), el: (tag, cls, txt) => ({ tag, cls, txt }),
  };
  vm.createContext(c);
  vm.runInContext([govde(LI, 'function katla('), govde(LI, 'function olcuSayi('), govde(LI, 'function olcuYaz(')].join('\n'), c);
  c.olcuYaz();
  return kutu.cocuk.map((x) => [x.cls, x.txt]);
}

test('B2-4/B5-3: ölçü satırı kısa ("549/3000 · ilk 142 karakter görünür"); sınır uyarısı ölçüde değil (L2 B5-1: araç kutusunda); EN binlik ayraçlı', () => {
  const uzun = 'Geçen çeyrek 40 müşterimizden 9’unu kaybettik. ' + 'Rakamı ilk gördüğümde suçu fiyata attım ve sonra ayrılan her müşteriyle konuştuk. '.repeat(6);
  const n = Array.from(uzun).length;
  let r = olcuCalis(uzun, false);
  assert.equal(r.length, 1);
  assert.equal(r[0][0], null, 'sayaç sınıfsız span (kural yok)');
  assert.match(r[0][1], new RegExp('^' + n + '/3000 · ilk \\d+ karakter görünür$'));
  r = olcuCalis('Kısa metin.', false);
  assert.deepEqual(r, [[null, '11/3000 · tamamı görünür']]);
  r = olcuCalis('Short text.', true);
  assert.deepEqual(r, [[null, '11/3,000 · all shown']]);
  const cokUzun = 'a '.repeat(1700).trim();
  r = olcuCalis(cokUzun, true);
  assert.equal(r.length, 1, 'L2 B5-1/B5-2: sınır uyarısı ölçü satırında tekrar edilmez (tek uyarı #li-arac-durum)');
  assert.match(r[0][1], /^3,399\/3,000 · first \d+ characters shown$/);
  r = olcuCalis(cokUzun, false);
  assert.equal(r.length, 1);
  assert.match(govde(LI, 'function olcuYaz('), /aracYaz\(\);\n\}$/, 'ölçü her değişimde araç durumunu yeniler');
  // CSS: orantılı yazı + tabular-nums, sütun (studyo.css space-between ezilir)
  assert.match(CSS, /#icerik #li-olcu\{[^}]*flex-direction:column[^}]*justify-content:flex-start[^}]*font:var\(--t-12\);font-variant-numeric:tabular-nums/);
});

test('B3-3: Düzenle/Bitti düğmesinde aria-pressed yok, yalnız etiket değişir', () => {
  for (const [ad, s] of SAYFA) {
    const b = s.match(/<button[^>]*id="li-duzenle"[^>]*>/)[0];
    assert.ok(!b.includes('aria-pressed'), ad);
  }
  for (const f of ['function duzenBasla(', 'function duzenBitir(']) {
    const g = govde(LI, f);
    assert.ok(!g.includes('aria-pressed'), f);
    assert.match(g, /b\.lastChild\.textContent=T\('(Bitti','Done|Düzenle','Edit)'\)/);
  }
});

test('C1-4: kuyruk girişi görünen adı erişilebilir ad; ayrı aria-label yok (L5 C1-3: "Diğer ⋯" menüsünde "Yayın kuyruğunda aç")', () => {
  const sat = YY.match(/var kq=el\('a','ck-acilir__oge li-yy-kuyruk'\);kq\.appendChild\(ikon\('kuyruk'\)\);kq\.appendChild\(el\('span',null,T\('Yayın kuyruğunda aç','Open in the publish queue'\)\)\);[^\n]*/);
  assert.ok(sat, 'kuyruk bağlantısı');
  assert.ok(!sat[0].includes('aria-label'));
  assert.ok(!YY.includes('Kuyrukta planla') && !YY.includes('Schedule in queue'));
  assert.ok(!YY.includes('Seçili taslağı yayın kuyruğunda planla'));
  assert.ok(!YY.includes('Schedule the selected draft in the publishing queue'));
});

test('B2-5 / B2-6 / C4-3 / A1-5: dar ekran tepki satırı, "…devamını gör" ≥24, kuyruk bağlantısı --hedef (satır akışı korunur), konu scroll-margin', () => {
  const l1 = CSS.slice(CSS.indexOf('L1 ·'));
  assert.match(l1, /@media \(max-width:420px\)\{[^@]*\.li-tepki span\{flex-direction:column;[^}]*font:var\(--t-12-k\);white-space:nowrap\}/);
  assert.match(l1, /\.li-devam\{padding-block:var\(--s1\);margin-block:calc\(\(0 - var\(--k-1\)\) \* var\(--s1\)\)\}/);
  assert.match(l1, /\n\.li-yayin \.li-yy-bag\{display:inline-block;padding-block:max\(0px,calc\(0px - var\(--hedef-pay,0px\)\)\);margin-block:min\(0px,var\(--hedef-pay,0px\)\)\}/);
  assert.ok(!/li-yy-bag\{[^}]*(inline-flex|min-height)/.test(l1), 'paragraf içi bağlantı satır aralığını açmaz');
  assert.match(l1, /#konu\{scroll-margin-top:calc\(var\(--st-ust\) \+ var\(--g4\)\)\}/);
});

test('C1-5: forced-colors — paylaş düğmesi Canvas/CanvasText okunur (Highlight tek birincilde), seçili kanal çipi Highlight', () => {
  const c15 = CSS.slice(CSS.indexOf('C1-5: forced-colors'));
  const fc = c15.slice(c15.indexOf('@media (forced-colors:active){')); // L1 bloğu (L2'nin forced bloğu sonra gelir)
  // L9: düğme sayfanın tek birincili (data-ck-birincil) olunca panel.css forced kuralı (Highlight) devralır; Canvas yalnız işaretsizken
  assert.match(fc, /\.li-yayin \.btn\.li-yy-gonder:not\(\[data-ck-birincil\]\),\.li-yayin \.btn\.li-yy-gonder:not\(\[data-ck-birincil\]\):not\(:disabled\):not\(\[aria-disabled="true"\]\):hover\{forced-color-adjust:none;background:Canvas;border:2px solid CanvasText;color:CanvasText\}/);
  assert.match(fc, /\.li-yayin \.btn\.li-yy-gonder:is\(:disabled,\[aria-disabled="true"\]\):not\(\[aria-busy="true"\]\)\{forced-color-adjust:none;background:Canvas;[^}]*color:GrayText\}/);
  assert.match(fc, /\.li-yayin \.cip input:checked\+label\{forced-color-adjust:none;background:Highlight;color:HighlightText;border-color:Highlight\}/);
});

test('L1/L2 ?v: değişen dosyalar TR ve EN sayfada tek ve güncel sürümle', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f67'], ['studyo-linkedin.js', 'f64'], ['studyo-linkedin-yayin.js', 'f36']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});
