// SMC AI Video puan turu 2 (22.12): #971 ölçümünden kalan bulgular.
// - (f) INP: taslak "Aç" düğmesi önce "Açılıyor…" boyar (aria-busy), ağır düzenleyici kurulumu rAF + setTimeout ile bir
//   sonraki boyamadan sonra başlar; ikinci tık yok sayılır. Son taslaklar listesi kilit (mesgul) korumasını korur.
// - (k) Boş taslak listesinde tek eylem: Geri düğmesi birincil "Video oluştur" olur (aynı yer: brife döner).
// - (h) /ai-video'da Editör ve Kütüphane menü bağlantıları kota yanıtını beklemeden görünür başlar; kurallar hak-cip.js'te aynen.
// - (j) Dokunmatik: kutucuk satırı ≥44 px, kutu 24 px; "Bağlı hesaplar" bağlantısı 44 px yükseklikte; 390 px çubuk metni kesilmez.
// - (l) AI Video + Viral Pro girdileri her genişlikte 16 px.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const JS = oku('assets/aivideo.js');
const CSS = oku('assets/aivideo.css');
const HAK = oku('assets/hak-cip.js');

function fonk(ad) {
  const i = JS.indexOf('function ' + ad + '(');
  assert.ok(i >= 0, ad);
  let d = 0;
  for (let j = JS.indexOf('{', i); j < JS.length; j++) {
    if (JS[j] === '{') d++;
    else if (JS[j] === '}' && --d === 0) return JS.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + ad);
}

test('(f) acBoya: önce boyar, düzenleyiciyi bir sonraki boyamadan sonra kurar, çift tık yok', () => {
  const kod = fonk('acBoya');
  const acilan = [], rafK = [], zamanK = [];
  const b = { at: {}, textContent: 'Aç', getAttribute(k) { return this.at[k] ?? null; }, setAttribute(k, v) { this.at[k] = String(v); } };
  const ctx = { w: { requestAnimationFrame: (f) => rafK.push(f) }, setTimeout: (f) => zamanK.push(f), T: (tr) => tr, acTaslak: (t) => acilan.push(t) };
  vm.runInNewContext(kod + ';this.acBoya=acBoya', ctx);
  ctx.acBoya(b, { id: 1 });
  assert.equal(b.textContent, 'Açılıyor…');
  assert.equal(b.at['aria-busy'], 'true');
  assert.equal(acilan.length, 0, 'tık anında düzenleyici kurulmaz');
  ctx.acBoya(b, { id: 1 });
  assert.equal(rafK.length, 1, 'ikinci tık yok sayılır');
  rafK[0]();
  assert.equal(acilan.length, 0, 'rAF içinde de kurulmaz (boyama önce)');
  zamanK[0]();
  assert.deepEqual(acilan, [{ id: 1 }]);
});

test('(f) üç "Aç" yolu acBoya kullanır; son taslaklar kilit korumasını korur', () => {
  assert.equal((JS.match(/ac=dugme\(T\('Aç','Open'\),'btn-cizgi btn-kucuk',function\(\)\{acBoya\(ac,t\)\}\)/g) || []).length, 2);
  assert.ok(JS.includes("b=dugme(t.film.baslik,'btn-cizgi btn-kucuk',function(){if(!mesgul)acBoya(b,t)})"));
  assert.doesNotMatch(JS.replace(fonk('acBoya'), ''), /function\(\)\{acTaslak\(t\)\}/, 'tıkta doğrudan eşzamanlı açılış kalmadı');
});

test('(k) boş taslak listesinde tek birincil eylem', () => {
  const t = fonk('taslaklar');
  assert.ok(t.includes("gd=dugme(T('Geri','Back'),'btn-cizgi',function(){baslangic(geri)});sira.appendChild(gd);"));
  assert.ok(t.includes("gd.className='btn '+(bos.hidden?'btn-cizgi':'btn-ana');gd.textContent=bos.hidden?T('Geri','Back'):T('Video oluştur','Create a video');"));
  assert.ok(t.indexOf('bos.hidden=!!(l.length||bk.length);') < t.indexOf("gd.className="), 'durum önce hesaplanır');
});

test('(h) /ai-video: Editör + Kütüphane görünür başlar; hak-cip kuralları değişmedi', () => {
  for (const [p, ed, ku] of [['ai-video.html', '/editor', '/kutuphane'], ['en/ai-video.html', '/en/editor', '/en/library']]) {
    const H = oku(p);
    assert.ok(H.includes(`<a class="st-link" href="${ed}" data-editor `), p + ' editör');
    assert.ok(H.includes(`<a class="st-link" href="${ku}" data-kutuphane `), p + ' kütüphane');
    assert.ok(H.includes('data-viralpro hidden'), p + ': Viral Pro şeridi gizli başlar (bayrak kapalı, ürün kararı)');
  }
  assert.ok(HAK.includes("a.hidden=!acik&&!kilit&&a.getAttribute('aria-current')!=='page';proRozet(a,!acik&&!!kilit)"));
  assert.equal((HAK.match(/a\.hidden=!acik&&!kilit&&a\.getAttribute\('aria-current'\)!=='page'/g) || []).length, 2);
});

test('(j)(l) CSS: dokunma alanları, dar çubuk, 16 px girdiler', () => {
  const css = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(css, /@media \(pointer:coarse\)\{\s*#aivideo-kok \.onay\{grid-template-columns:var\(--s6\) minmax\(0,1fr\);align-items:center;min-height:var\(--dokunma\)\}\s*#aivideo-kok \.onay input\{width:var\(--s6\);height:var\(--s6\);margin:0\}\s*\.av-bag\{display:inline-flex;align-items:center;min-height:var\(--dokunma\)\}\s*\}/);
  assert.ok(css.includes('#icerik :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]):not([type="hidden"]),select,textarea){font-size:var(--fs-16)}'));
  assert.doesNotMatch(css, /text-overflow:ellipsis;white-space:nowrap;overflow-wrap:normal/);
});
