// SMC AI Video UX adım 2 (22.12): O5 (açıklama tek yerde, "Yeni AI Video" başlığı yalnız ekran okuyucuda), A13 (istem doğrulaması:
// girdi → hata → tek satır yardım + sayaç; zemin boyanmaz, aria-invalid + aria-describedby temizlenir), A03 (düzeni koruyan ck-iskelet),
// A04 (yüklenemedi: durum sözleşmesi SmcAvBrif.durum, AV-001/AV-002 kodu yalnız ck-durum__kod, Tekrar dene), O14/B08 ("Paylaş veya planla"
// düzenleyici yokken gizli, "Videoyu indir" önde ve belirgin, önce dışa aktarma notu, tek sütun dar ölçü).
// aivideo.js f47, aivideo.css f27.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', href: '', parentNode: null }); }
  appendChild(c) { if (c.parentNode) c.parentNode.children.splice(c.parentNode.children.indexOf(c), 1); this.children.push(c); c.parentNode = this; return c; }
  insertBefore(c, ref) { const i = this.children.indexOf(ref); if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); c.parentNode = this; return c; }
  get firstChild() { return this.children[0] || null; }
  get classList() { const d = this; return { add: (s) => { d.className = (d.className + ' ' + s).trim(); } }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  olay(t) { (this.dinle[t] || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
  querySelector(s) { const k = s.replace(/^\./, ''); return this.hepsi((c) => (' ' + c.className + ' ').includes(' ' + k + ' '))[0] || null; }
  querySelectorAll() { return []; }
}
globalThis.document = { createElement: (ad) => new Dugum(ad) };

const req = createRequire(import.meta.url);
const KOK = '../../sites/app.socialmediacorner.co/';
const BR = req(KOK + 'assets/aivideo-brif.js');
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));
/* aivideo.js'ten tek satırlık işlevleri çıkarıp küçük DOM'la çalıştırır (dosya IIFE; yalnız ilgili işlevler) */
function islev(ad) { const i = JS.indexOf('function ' + ad + '('); assert.ok(i >= 0, ad); let d = 0, j = JS.indexOf('{', i); for (; j < JS.length; j++) { if (JS[j] === '{') d++; else if (JS[j] === '}' && --d === 0) break; } return JS.slice(i, j + 1); }
const yardim = 'var d=document;function el(a,s,y){var e=d.createElement(a);if(s)e.className=s;if(y!=null)e.textContent=y;return e}var n=0;function uid(p){return p+(++n)}';

test('ön koşul: aivideo.js ≤889 satır (aivideo-f13-2a sınırı) ve sözdizimi geçerli', () => {
  assert.ok(JS.split('\n').length <= 890, 'satır sayısı');
  assert.doesNotThrow(() => new Function(JS));
});

test('O5: açıklama tek yerde — sayfa başında; kartta tekrar yok, "Yeni AI Video" başlığı .ck-gizli', () => {
  assert.match(JS, /var s=bolum\('av-bas-b',T\('Yeni AI Video','New AI Video'\)\);s\.querySelector\('h2'\)\.classList\.add\('ck-gizli'\);/);
  for (const eski of ['Yalnız Video oluştur haktan düşer', 'Only Create video uses your allowance', 'Önce ne anlatan bir video istediğini yazıp AI ile oluştur']) assert.ok(!JS.includes(eski), eski);
  assert.ok(TR.includes('<p>Ne anlatan bir video istediğini yaz, istersen istemini AI ile geliştir; AI videoyu sahne sahne oluşturur, sen önizlemede düzenlersin. Hakkından yalnız Video oluştur düşer.</p>'));
  assert.ok(EN.includes("<p>Describe the video you want, optionally let AI improve your prompt; AI builds it scene by scene and you edit it in the preview. Only Create video uses your allowance.</p>"));
  for (const H of [TR, EN]) assert.equal((H.match(/<div class="st-bas">/g) || []).length, 1);
});

test('A13 sıra: etiket → girdi → hata → tek satır (yardım + sayaç); yardım "3–300 karakter" tekrar etmez (sayaç söyler)', () => {
  const f = new Function('document', yardim + islev('alanK') + islev('alanHata') + ';return {alanK:alanK,alanHata:alanHata}')(globalThis.document);
  const konu = document.createElement('textarea');
  const konuK = f.alanK('Ne anlatan bir video istiyorsun?', konu, 'Örnek: Haftalık raporları tek ekranda toplayan panel.');
  /* aivideo.js'teki satır aynen (kaynakta da birebir aranır) */
  const satir = "var sy=el('p','ipucu av-sayac'),ia=el('div','av-istem-alt');ia.appendChild(konuK.querySelector('.ipucu'));ia.appendChild(sy);konuK.appendChild(ia);";
  assert.ok(JS.includes(satir));
  new Function('konuK', 'document', yardim + satir)(konuK, globalThis.document);
  assert.deepEqual(konuK.children.map((c) => c.tagName + '.' + c.className), ['LABEL.', 'TEXTAREA.', 'P.alan-hata', 'DIV.av-istem-alt']);
  assert.deepEqual(konuK.children[3].children.map((c) => c.className), ['ipucu', 'ipucu av-sayac']);
  assert.equal(konu.getAttribute('aria-describedby'), konu.id + '-i', 'yardım taşınsa da bağ kalır');
  /* hata: aria-invalid + hata satırı describedby'a eklenir; temizlenince ikisi de kalkar (eski hata okunmaz) */
  f.alanHata(konu, 'En az 3 karakter yaz.');
  assert.equal(konu.getAttribute('aria-invalid'), 'true');
  assert.equal(konu.getAttribute('aria-describedby'), konu.id + '-i ' + konu.id + '-h');
  f.alanHata(konu, 'En az 3 karakter yaz.');
  assert.equal(konu.getAttribute('aria-describedby'), konu.id + '-i ' + konu.id + '-h', 'iki kez eklenmez');
  f.alanHata(konu, '');
  assert.equal(konu.getAttribute('aria-invalid'), null);
  assert.equal(konu.getAttribute('aria-describedby'), konu.id + '-i');
  /* yardımsız alan: temizlenince describedby tümden kalkar */
  const t2 = document.createElement('input'); f.alanK('X', t2); f.alanHata(t2, 'hata'); f.alanHata(t2, null);
  assert.equal(t2.getAttribute('aria-describedby'), null);
  assert.ok(JS.includes("T('Örnek: Haftalık raporları tek ekranda toplayan panel.','Example: A dashboard that puts weekly reports on one screen.')"));
  assert.ok(!JS.includes('3–300 karakter. Örnek'));
});

test('A13 CSS: hatada zemin boyanmaz (kenar + hata satırı), boş hata satırı yer kaplamaz, yardım + sayaç tek satırda', () => {
  assert.match(CSS, /\.av-form \.alan-k \.av-istem\[aria-invalid="true"\]\{background:var\(--surface\)\}/);
  assert.match(CSS, /\.av-form>\.alan-k>\.alan-hata:empty\{display:none\}/);
  assert.match(CSS, /\.av-istem-alt\{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;/);
  /* kural studyo .alan-k [aria-invalid="true"]:not(:focus-visible) (0,3,0) zemininden güçlü (0,4,0); odak halkası (box-shadow) ezilmez */
  const k = CSS.slice(CSS.indexOf('---------- UX adım 2'));
  assert.ok(!/av-istem\[aria-invalid="true"\][^{]*\{[^}]*box-shadow/.test(k), 'odak halkası korunur');
});

test('A03: hazırlanırken açılacak düzende iskelet — çip + iki sütunlu kart, aria-hidden; durum yalnız ekran okuyucuda (role=status)', () => {
  const kok = document.createElement('div');
  new Function('document', 'kok', yardim + "function T(a,b){return a}" + islev('iskelet') + ';iskelet()')(globalThis.document, kok);
  assert.deepEqual(kok.children.map((c) => c.className), ['ck-gizli', 'ck-iskelet av-isk-cip', 'ck-kart av-kart av-iskelet']);
  assert.equal(kok.children[0].getAttribute('role'), 'status');
  assert.equal(kok.children[0].textContent, 'AI Video hazırlanıyor…');
  assert.equal(kok.children[1].getAttribute('aria-hidden'), 'true');
  assert.equal(kok.children[2].getAttribute('aria-hidden'), 'true');
  const iz = kok.children[2].children[0];
  assert.equal(iz.className, 'av-bas-izgara', 'stüdyonun ızgarası: düzen kaymaz');
  assert.deepEqual(iz.children.map((c) => c.className), ['av-bas-sol', 'av-bas-sag']);
  assert.equal(sinifli(iz.children[0], 'ck-iskelet').length, 6);
  assert.ok(sinifli(iz.children[0], 'av-isk-alan').length === 1 && sinifli(iz.children[1], 'av-isk-tuval').length === 1);
  assert.match(JS, /if\(a==='bekle'\)\{iskelet\(\);return\}/);
  assert.ok(!JS.includes("'not av-bekle'"), 'düz "hazırlanıyor" satırı kalktı');
  assert.match(CSS, /#aivideo-kok\[data-durum="bekle"\]\{max-width:none\}/);
  assert.match(CSS, /\.av-isk-tuval\{justify-self:stretch;height:min\(70vh,32rem\)\}/, "önizleme sütununu doldurur");
  assert.match(CSS, /@media \(max-width:1023px\)\{\.av-iskelet \.av-bas-sag\{display:none\}\}/, 'tek sütunda önizleme iskeleti yok (stüdyoda da altta)');
});

test('A04: yüklenemedi durum sözleşmesiyle — role=alert, AV-001 / AV-002 yalnız ck-durum__kod, Tekrar dene sayfayı yeniler', () => {
  const src = islev('yuklenemedi');
  assert.ok(!/Hata kodu|Error code|AV-[YM]\b/.test(src), 'kod metinde değil');
  for (const [tur, kod, metin] of [[undefined, 'AV-001', 'AI Video yüklenemedi. Bağlantını kontrol edip tekrar dene.'], ['motor', 'AV-002', 'Önizleme motoru yüklenemedi; tekrar dene.']]) {
    const kok = document.createElement('div'); let yen = 0;
    const location = { reload: () => yen++ };
    new Function('document', 'kok', 'BR', 'EN', 'location', yardim + "function T(a,b){return EN?b:a}function dugme(){}" + src + ';yuklenemedi(' + JSON.stringify(tur) + ')')(globalThis.document, kok, BR, false, location);
    const u = kok.children[0];
    assert.equal(u.getAttribute('role'), 'alert');
    assert.equal(u.className, 'ck-uyari ck-uyari--hata av-durum');
    const g = u.children[0];
    assert.equal(g.children[0].textContent, metin);
    assert.equal(g.children[1].className, 'ck-durum__kod'); assert.equal(g.children[1].textContent, 'Hata kodu: ' + kod);
    const b = g.children[2].children[0]; assert.equal(b.textContent, 'Tekrar dene'); assert.equal(b.className, 'btn btn-cizgi btn-kucuk');
    b.olay('click'); assert.equal(yen, 1);
  }
  const kok = document.createElement('div');
  new Function('document', 'kok', 'BR', 'EN', 'location', yardim + "function T(a,b){return EN?b:a}function dugme(){}" + src + ';yuklenemedi()')(globalThis.document, kok, BR, true, {});
  assert.equal(kok.children[0].children[0].children[0].textContent, 'AI Video could not load. Check your connection and try again.');
  assert.equal(kok.children[0].children[0].children[1].textContent, 'Error code: AV-001');
});

test('O14/B08: Paylaş kartı düzenleyici yokken gizli; indir önde + belirgin (data-birincil yok); önce dışa aktarma notu', () => {
  assert.ok(JS.includes('bos:function(){temiz();git=null;sec=null;s.hidden=true},'));
  assert.ok(JS.includes("dr.appendChild(el('p','ipucu av-py-not',T('Önce video bu cihazda dışa aktarılır; bir yol seçince kendiliğinden başlar.','The video is exported on this device first; choosing a path starts it on its own.')));"));
  assert.ok(JS.includes("b=dugme(T('Videoyu indir','Download video'),'btn-cizgi av-py-yol av-py-indir',function(){git1('indir')});dg.unshift(b);e.insertBefore(b,e.firstChild);"));
  assert.ok(JS.includes("var a=el('a','btn btn-cizgi av-py-yol av-py-indir',T('Videoyu indir','Download video'));a.href=o.url;a.download=o.ad;e.insertBefore(a,e.firstChild);if(y==='indir')a.click();"));
  assert.ok(JS.includes("T('Video hazır; bir yol seç.','The video is ready; choose a path.')"));
  /* amber sayfanın tek birincilinde (düzenleyicinin Dışa aktar'ı): paylaş kartında data-birincil / btn-ana yok */
  const py = JS.slice(JS.indexOf('function yollar('), JS.indexOf('function goster('));
  assert.ok(!/data-birincil|btn-ana/.test(py));
  assert.match(CSS, /\.av-paylas\{max-width:var\(--olcu\)\}/);
  assert.match(CSS, /\.av-py-yollar \.btn\.av-py-indir\{border-color:var\(--ink\);font-weight:var\(--w-600\)\}/);
  assert.match(CSS, /@media \(forced-colors:active\)\{\.av-py-yollar \.btn\.av-py-indir\{border-width:2px;border-color:ButtonText\}\}/);
  assert.ok(TR.includes('<p class="av-yazi">Videonu indir, hemen yayınla ya da Türkiye saatiyle en geç 6 gün sonrasına planla.</p>'));
  assert.ok(EN.includes('<p class="av-yazi">Download your video, publish it now, or schedule it up to 6 days ahead in Türkiye time.</p>'));
});

test('?v: aivideo.js f47 ve aivideo.css f27 iki HTML\'de', () => {
  for (const H of [TR, EN]) {
    assert.ok(H.includes('<script src="/assets/aivideo.js?v=f47" defer></script>'));
    assert.ok(H.includes('<link rel="stylesheet" href="/assets/aivideo.css?v=f27">'));
  }
});
