// tas2-ses: /hesap/kurulum ve /en/hesap/setup "canlı ses örneği" yerleşiminin kuralları (planlar/tasarim2/YOL.md).
// Kaynak metni okunur; örnek metin mantığı gerçek kaynaktan kesilip koşar. Gerçek akış sahte API ile ayrıca sürüldü (is/tas2-ses/akis.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const K = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => fs.readFileSync(new URL(p, K), 'utf8');
const TR = oku('hesap/kurulum.html'), EN = oku('en/hesap/setup.html'), CSS = oku('assets/tasarim-ses.css'), JS = oku('assets/tasarim-ses.js'), SES = oku('assets/smc-ses.js');
const ESKI = oku('assets/smc-hesap.css');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const ortam = (css, sorgu) => {
  const s = yorumsuz(css); let c = '', i = -1;
  while ((i = s.indexOf(sorgu + '{', i + 1)) >= 0) {
    let d = 0, j = i + sorgu.length;
    for (;;) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; j++; }
    c += s.slice(i + sorgu.length + 1, j);
  }
  assert.ok(c, 'sorgu yok: ' + sorgu); return c;
};
const GENIS = ortam(CSS, '@media (min-width:1024px)'), DAR = ortam(CSS, '@media (max-width:1023px)'), TEL = ortam(CSS, '@media (max-width:600px)');
const ana = (s) => s.slice(s.indexOf('id="icerik"'), s.indexOf('</main>'));
const al = (s, rx) => [...s.matchAll(rx)].map((m) => m[1]);

/* Taban (origin/main f1b45a047) envanteri: eksilme yok, yalnız ekleme serbest. İki dilde aynı olan belirteçler; biçim: belirteç|adet. */
const TABAN = `data-adim-git="1"|1 data-adim-git="2"|1 data-adim-git="3"|1 data-adim="1"|1 data-adim="2"|1 data-adim="3"|1 data-ekran="ana"|1 data-ekran="hata"|1
data-ekran="kapali"|1 data-ekran="yakinda"|1 data-ornek="1"|1 data-ornek="2"|1 data-ornek="3"|1 data-panel="1"|1 data-panel="2"|1 data-panel="3"|1
for="kelime"|1 for="ornek-1"|1 for="ornek-2"|1 for="ornek-3"|1 for="sektor"|1 for="ton-esprili"|1 for="ton-ilham"|1 for="ton-kurumsal"|1
for="ton-net"|1 for="ton-ogretici"|1 for="ton-samimi"|1 for="ton-veri"|1 id="f-kurulum"|1 id="h-hata"|1 id="h-kapali"|1 id="h-kurulum"|1 id="h-ozet"|1
id="h-panel-1"|1 id="h-panel-2"|1 id="h-panel-3"|1 id="h-yakinda"|1 id="hata-kod"|1 id="hata-tekrar"|1 id="hs-durum"|1 id="icerik"|1 id="k-atla"|1
id="k-devam"|1 id="k-devam-yazi"|1 id="k-geri"|1 id="k-tarih"|1 id="kapali-tekrar"|1 id="kelime"|1 id="kelime-ekle"|1 id="kelime-hata"|1
id="kelime-say"|1 id="kelimeler"|1 id="not"|1 id="ornek-1"|1 id="ornek-1-say"|1 id="ornek-2"|1 id="ornek-2-say"|1 id="ornek-3"|1 id="ornek-3-say"|1
id="ornek-ekle"|1 id="ozet"|1 id="sektor"|1 id="sektor-ipucu"|1 id="ton-esprili"|1 id="ton-hata"|1 id="ton-ilham"|1 id="ton-kurumsal"|1 id="ton-net"|1
id="ton-ogretici"|1 id="ton-samimi"|1 id="ton-sayac"|1 id="ton-veri"|1 id="tonlar"|1 maxlength="2200"|3 maxlength="400"|1 name="sample"|3
name="sector"|1 name="tone"|7 type="button"|8 type="checkbox"|7 type="submit"|1 type="text"|1 value=""|1 value="agency"|1 value="ecom"|1 value="edu"|1
value="esprili"|1 value="estate"|1 value="fin"|1 value="food"|1 value="health"|1 value="ilham"|1 value="industry"|1 value="kurumsal"|1 value="net"|1
value="ogretici"|1 value="other"|1 value="samimi"|1 value="services"|1 value="tech"|1 value="travel"|1 value="veri"|1`;
test('envanter: tabandaki hiçbir id/name/value/for/maxlength/data eksilmedi (TR + EN)', () => {
  const b = TABAN.split(/\s+/); assert.ok(b.length > 90);
  for (const [ad, s] of [['tr', TR], ['en', EN]]) {
    const v = {}; for (const m of ana(s).matchAll(/(?<![\w-])(?:id|name|value|for|maxlength|type|data-[a-z-]+)="[^"\s]*"/g)) v[m[0]] = (v[m[0]] || 0) + 1;
    assert.deepEqual(b.filter((x) => { const i = x.lastIndexOf('|'); return (v[x.slice(0, i)] || 0) !== Number(x.slice(i + 1)); }), [], ad);
  }
});

test('kuruluş: üç adım; fieldset[data-panel] formun doğrudan çocuğu; sahne formdan önce, özet formun dışında; tek h1, tek birincil', () => {
  for (const s of [TR, EN]) {
    assert.match(s, /<body[^>]*data-sayfa="kurulum"[^>]*data-masa="ses"/);
    const a = ana(s), f = a.slice(a.indexOf('<form'), a.indexOf('</form>'));
    assert.equal((a.match(/<li data-adim="/g) || []).length, 3);
    // form açıldıktan sonra derinlik 0'da açılan etiketler = doğrudan çocuklar
    const cocuk = []; let d = 0;
    for (const m of f.slice(f.indexOf('>') + 1).matchAll(/<(\/?)(fieldset|div|section)\b([^>]*)>/g)) { if (m[1]) d--; else { if (!d) cocuk.push(m[2] + (/data-panel="\d"/.exec(m[3]) || /class="[^"]*"/.exec(m[3]))[0]); d++; } }
    assert.deepEqual(cocuk, ['fieldsetdata-panel="1"', 'fieldsetdata-panel="2"', 'fieldsetdata-panel="3"', 'divclass="kurulum-alt"']);
    const sira = ['<h1', 'class="se-sahne"', 'class="adimlar"', '<form', '</form>', 'class="ozet"'].map((x) => a.indexOf(x));
    assert.ok(sira.every((x) => x > 0)); assert.deepEqual(sira, [...sira].sort((x, y) => x - y));
    assert.equal((s.match(/<h1\b/g) || []).length, 1); assert.equal((f.match(/data-birincil/g) || []).length, 1); assert.ok(!/ style=/.test(a));
  }
});

test('EN eşliği: id, sınıf ve yüklenen dosyalar aynı; EN metinde Türkçe harf yok', () => {
  assert.deepEqual(al(ana(EN), /(?<![\w-])(id="[^"]*")/g), al(ana(TR), /(?<![\w-])(id="[^"]*")/g));
  assert.deepEqual(al(ana(EN), /class="([^"]*)"/g), al(ana(TR), /class="([^"]*)"/g));
  const dosya = /(?:href|src)="(\/assets\/[^"]+\.(?:css|js)\?[^"]+)"/g; assert.deepEqual(al(EN, dosya), al(TR, dosya));
  assert.ok(!/[ğışöçüĞİŞÖÇÜ]/.test(ana(EN).replace(/<[^>]+>/g, '')));
});

test('örnek metin hazır metindir: etiket ve açık not iki dilde; kod yalnız okur, sunucuya gitmez, hiçbir şey saklamaz', () => {
  assert.match(TR, /class="ty-ornek-ad">Örnek</); assert.match(EN, /class="ty-ornek-ad">Sample</);
  assert.match(TR, /class="se-not">Hazır örnek metin, yapay zekâ yazmadı\./); assert.match(EN, /class="se-not">[^<]*(?:not written by AI|AI did not write)/i);
  assert.ok(!/fetch\(|XMLHttpRequest|istek\(|localStorage|sessionStorage|innerHTML|insertAdjacentHTML|\.style\b/.test(yorumsuz(JS)));
});

/* örnek metin mantığı: gerçek kaynaktan, tarayıcısız */
const mantik = (en) => { const c = { T: (a, b) => (en ? b : a), EN: en }; vm.runInNewContext(JS.slice(JS.indexOf('var KONU='), JS.indexOf('function el(')) + JS.slice(JS.indexOf('function cumle('), JS.indexOf('var form=')) + ';S={KONU:KONU,GENEL:GENEL,TON:TON,UC:UC,DUZ:DUZ,yazi:yazi}', c); return c.S; };
test('yedi ton, üçer cümle, iki dil; formdaki her ton ve sektörün metni var; her ton seçimi metni değiştirir', () => {
  for (const [en, s] of [[false, TR], [true, EN]]) {
    const m = mantik(en), ton = al(s, /name="tone"[^>]*value="([^"]+)"/g), sek = al(s.slice(s.indexOf('id="sektor"'), s.indexOf('</select>', s.indexOf('id="sektor"'))), /<option value="([^"]+)"/g);
    assert.deepEqual(Object.keys(m.TON).sort(), [...ton].sort()); assert.equal(ton.length, 7);
    assert.deepEqual(sek.filter((x) => !m.KONU[x]), ['other'], 'yalnız "Diğer" genel metni kullanır');
    for (const t of ton) { assert.equal(m.TON[t].length, 3); assert.ok(m.TON[t][0].every((x) => x.includes('{k}')), t); assert.ok(!m.yazi([t], m.GENEL[+en]).join('').includes('{k}')); }
    const hepsi = new Set(); let n = 0;
    for (const a of ton) { hepsi.add(m.yazi([a], 'X').join()); n++; for (const b of ton) if (b > a) { hepsi.add(m.yazi([a, b], 'X').join()); n++; for (const c of ton) if (c > b) { hepsi.add(m.yazi([a, b, c], 'X').join()); n++; } } }
    assert.equal(n, 63); assert.equal(hepsi.size, n, 'aynı metne düşen iki ton seçimi yok');
    if (en) assert.ok(!/[ğışĞİŞ]/.test(JSON.stringify(ton.map((t) => m.yazi([t], m.GENEL[1])))));
  }
});
test('duyuru: yalnız kullanıcı ton ya da sektör değiştirince, tek satırdan', () => {
  assert.equal((JS.match(/duyuru\.textContent=m\b/g) || []).length, 1); assert.equal((JS.match(/iste=true/g) || []).length, 1);
  assert.ok(JS.includes("form.addEventListener('change',function(e){var x=e.target;if(x===sektor||x.name==='tone'){iste=true;planla()}});"));
  assert.ok(JS.includes("if(soyle&&m&&duyuru)duyuru.textContent=m;")); assert.ok(JS.includes("if(kap.getAttribute('data-iz')===iz)return '';"), 'içerik değişmediyse duyuru yok');
  for (const s of [TR, EN]) assert.match(s, /class="ck-gizli" id="se-duyuru" role="status"/);
});

/* ses satırı: kaynak() gerçek kodla koşar */
test('ton satırı: seçili tonların hepsi yazar; gönderilen tone ilk ton olarak aynı kalır', () => {
  for (const en of [false, true]) {
    const k = vm.runInNewContext(/TON_ESLE=\{[^}]*\}/.exec(SES)[0] + ';' + /TON_AD=\{[^}]*\}/.exec(SES)[0] + ';' + SES.slice(SES.indexOf('function kaynak('), SES.indexOf('\n}', SES.indexOf('function kaynak(')) + 2) + ';kaynak({tur:"hesap"})',
      { EN: en, T: (a, b) => (en ? b : a), SEKTOR_ESLE: {}, hesapDolu: () => true, etkin() {}, hesap: { voice: { sector: '', tones: ['samimi', 'ogretici', 'veri'], samples: [], banned: [] } } });
    const uc = en ? 'friendly, educational, data-driven' : 'samimi, öğretici, veri odaklı';
    assert.equal(k.tonAd, uc); assert.equal(k.satirlar[0], (en ? 'Voice: ' : 'Ses: ') + uc);
    assert.equal(k.tone, vm.runInNewContext(/TON_ESLE=\{[^}]*\}/.exec(SES)[0] + ';TON_ESLE.samimi', {}));
  }
  assert.ok(SES.includes("parca.push(T('Ton: ','Tone: ')+(k.tonAd||cipEtiket(form,'tone',k.tone)))"));
  assert.ok(SES.includes("[['sector',k.sector],['tone',k.tone]].forEach"), 'forma yazılan çip değeri değişmez');
});

test('geniş ekran: sahne solda, adımlar ve panel sağda ortak ölçülerle; panel kendi içinde kayar', () => {
  assert.ok(GENIS.includes('grid-template:var(--ts-bas) 49px minmax(0,max-content) auto minmax(0,1fr)/minmax(0,1fr) var(--ts-panel)'), 'sahne içeriği kadar; "Marka sesin" hemen altında');
  assert.match(GENIS, /\.se-sahne\{display:flex;grid-area:2\/1\/4\/2;/); assert.match(GENIS, /\.ozet\{grid-area:4\/1\/5\/2;/); assert.match(GENIS, /\.adimlar\{grid-area:2\/2\/3\/3;/);
  assert.match(GENIS, /#f-kurulum:not\(\[hidden\]\)\{[^}]*grid-area:3\/2\/6\/3;[^}]*overflow-y:auto/);
  assert.ok(!/--t[sm]-[a-z]+:/.test(yorumsuz(CSS)), 'ortak ölçüler yalnız tasarim-yuzey.css içinde tanımlanır');
});
test('telefon: eylem çubuğu hep ekranda ve hiçbir alanı örtmez; başlık ve örnek notu görünür; kâğıdın boyu sabit', () => {
  assert.match(DAR, /\.kurulum-alt\{position:fixed;[^}]*bottom:calc\(var\(--alt-bar,0px\) \+ var\(--cerez-h,0px\) \+ env\(safe-area-inset-bottom\)\)/);
  assert.match(DAR, /section\[data-ekran="ana"\]\{padding-bottom:var\(--se-alt\)\}/, 'sayfa sonu bandın altında kalmaz');
  assert.match(DAR, /html:has\(>body\[data-masa="ses"\]\)\{scroll-padding-block:/, 'odaklanan alan bandın altında kalmaz');
  assert.match(GENIS, /#f-kurulum:not\(\[hidden\]\)\{[^}]*scroll-padding-block:/);
  assert.ok(DAR.includes('--se-kagit:226px') && CSS.includes('min-height:var(--se-kagit)')); assert.match(TEL, /\.se-uc>li\{display:block/);
  assert.ok(!/\.se-(?:pb|not)\{[^}]*(?:clip-path|display:none)/.test(CSS), 'adım başlığı ve "yapay zekâ yazmadı" notu telefonda da görünür');
});
test('önizleme adı ve ton satırı: üye adı gelince yazılır, çizgi kalıcı değil; seçicisiz sayfada profilin bütün sıfatları', () => {
  const s = oku('assets/tasarim-sahne.js');
  assert.ok(s.includes("uAd||(uye||uyeBitti?T('Senin adın','Your name'):'———')")); assert.ok(s.includes("addEventListener('smc-uye',planla)") && s.includes('uyeBitti=true;planla()},8000)'));
  assert.ok(SES.includes("if(!$('#ses-sec')){var tonEl=$('#ses-ton'),tonlar=var_?p.adjectives.map("));
});
test('görünüm dili: seçim mürekkep, amber yok; animasyon yok; zorunlu renkte kenarlık ve seçim görünür', () => {
  const c = yorumsuz(CSS); assert.ok(!/--accent|--amber/.test(c)); assert.ok(!/transition|animation|@keyframes/.test(c), 'azaltılmış hareket için ayrı kural gerekmez');
  const z = ortam(CSS, '@media (forced-colors:active)'); assert.ok(z.includes('3px solid Highlight') && z.includes('1px solid CanvasText'));
  for (const b of c.replace(/@media[^{]*\{/g, '').matchAll(/([^{}]+)\{/g)) for (const x of b[1].split(',')) assert.ok(/data-masa="ses"|^\s*\.se-|^\s*\)|\.se-/.test(x) || /:is\(|^[^(]*\)/.test(x), 'kapsamsız seçici: ' + x);
});

test('kalkan kurallar geri gelmez; paylaşılan dosyalar bu sayfayı yerleştirmez', () => {
  const e = yorumsuz(ESKI), P = 'body[data-sayfa="kurulum"] .st-icerik ';
  for (const k of ['.kol{', '.ekran-bas{', '.adimlar{', '.adimlar li', '.ozet{', '.ozet .dokum', '.kurulum-alt{display', '.kurulum-alt .btn-ana', 'h2.ck-gizli']) assert.ok(!e.includes(P + k) && !e.includes(P + '#f-kurulum>.form>' + k), k);
  assert.ok(!oku('assets/tasarim-yuzey.css').includes('data-masa="ses"'));
});

test('?v pinleri ve yükleme sırası', () => {
  for (const s of [TR, EN]) {
    for (const x of ['smc-hesap.css?v=f76', 'tasarim-yuzey.css?v=f2', 'tasarim-ses.css?v=f1', 'smc-hesap.js?v=f122', 'tasarim-ses.js?v=f1']) assert.equal(s.split('/assets/' + x + '"').length, 2, x);
    const i = ['smc-hesap.css', 'tasarim-yuzey.css', 'tasarim-ses.css', 'smc-hesap.js', 'tasarim-ses.js'].map((x) => s.indexOf('/assets/' + x)); assert.deepEqual(i, [...i].sort((a, b) => a - b));
  }
  const html = []; const gez = (d) => { for (const x of fs.readdirSync(new URL(d, K), { withFileTypes: true })) { if (x.isDirectory()) { if (!/^(kit|assets|\.)/.test(x.name)) gez(d + x.name + '/'); } else if (x.name.endsWith('.html')) html.push(d + x.name); } }; gez('./');
  const ver = (ad) => { const o = {}; for (const p of html) for (const v of al(oku(p), new RegExp('/assets/' + ad.replace('.', '\\.') + '\\?v=(f\\d+)', 'g'))) o[v] = (o[v] || 0) + 1; return o; };
  assert.deepEqual(ver('smc-ses.js'), { f15: 12 }); assert.deepEqual(ver('smc-hesap.css'), { f76: 12 });
  assert.deepEqual(ver('studyo-linkedin.js'), { f73: 2 }); assert.deepEqual(ver('studyo-linkedin.css'), { f77: 2 }); assert.deepEqual(ver('tasarim-ses.css'), { f1: 2 });
  assert.deepEqual(Object.keys(ver('tasarim-sahne.js')), ['f7']);
});
