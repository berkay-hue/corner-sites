// node --test src/studyo-tas9.test.mjs — tas9 LinkedIn: dosya bölme, masaüstünde yerinden oynamayan kart, yatay telefon sonucu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const oku = (p) => readFileSync(new URL('../../sites/app.socialmediacorner.co/' + p, import.meta.url), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), TEL = oku('assets/studyo-linkedin-telefon.js');
const HTML = { tr: oku('index.html'), en: oku('en/index.html') };

test('tas9 bölme: telefon düzeni kendi dosyasında, kabuktan sonra ve studyo-linkedin.js\'ten hemen önce, ertelenmiş yüklenir', () => {
  for (const [dil, h] of Object.entries(HTML)) {
    const s = [...h.matchAll(/<script src="\/assets\/([\w-]+\.js)\?v=(\w+)" defer><\/script>/g)].map((m) => m[1]);
    const i = s.indexOf('studyo-linkedin-telefon.js');
    assert.ok(i > s.indexOf('studyo-kabuk.js') && s[i + 1] === 'studyo-linkedin.js', dil);
    assert.equal(h.split('/assets/studyo-linkedin-telefon.js?v=f4"').length - 1, 1, dil);
  }
  assert.ok(!/function (?:telKur|tasi)\(/.test(LI), 'eski yerinde kopyası yok');
  assert.ok(LI.split('\n').length <= 2000 && TEL.split('\n').length <= 2000);
  assert.ok(!/fetch\(|XMLHttpRequest|localStorage|innerHTML/.test(TEL), 'yalnız yer değiştirir');
});

test('tas9 bölme: dosya yüklenince tek ad sunar; parçalar yoksa sessizce vazgeçer; gelmezse sayfa onsuz kurulur', () => {
  const w = {}; vm.runInNewContext(TEL, { window: w, document: {} });
  assert.deepEqual(Object.keys(w), ['smcLiTelefon']);
  assert.equal(w.smcLiTelefon({}, {}, () => {}, { $: () => null }), null);
  assert.ok(LI.includes('tel=window.smcLiTelefon?window.smcLiTelefon(sat,gm,sonucAc,{$:$,$$:$$,el:el,T:T,simge:simge}):null;'));
  assert.ok(LI.includes('if(tel)tel(s,a,w);'));
});

/* ---- masaüstünde kart yeri ---- */
const CSS = oku('assets/studyo-linkedin.css').replace(/\/\*[\s\S]*?\*\//g, '');
/** medya sorgusu başlığı tam eşleşen blokların içi (iç içe ayraç sayılır) */
function medya(sorgu) {
  let cik = '', i = -1;
  while ((i = CSS.indexOf('@media ' + sorgu + '{', i + 1)) >= 0) {
    let j = CSS.indexOf('{', i) + 1, n = 1; const b = j;
    while (n) { const c = CSS[j++]; if (c === '{') n++; else if (c === '}') n--; }
    cik += CSS.slice(b, j - 1) + '\n';
  }
  return cik;
}
const kural = (blok, sec) => { const m = blok.split('\n').filter((l) => l.trim().startsWith(sec + '{')); assert.equal(m.length, 1, sec); return m[0]; };

test('tas9 masaüstü: bekleme, sonuç ve taslak sütunu aynı üst paydan başlar; taslağın boyu kartı oynatmaz', () => {
  const b = medya('(min-width:1024px)');
  const panel = kural(b, 'body[data-ts-sonuc] #icerik #d-sonuc>#li-panel'), orta = kural(b, '.li-bk-orta');
  for (const k of [panel, orta]) {
    assert.ok(!/justify-content|align-content|place-content/.test(k), 'dikey ortalama yok');
    assert.ok(k.includes('padding:var(--s6) var(--s6) var(--s6) var(--s5)') && k.includes('overflow-y:auto'), 'aynı pay, uzun taslak kesilmez');
  }
  for (const sec of ['body[data-ts-sonuc] #icerik#icerik #d-sonuc>#sekmeler:not([hidden])', '#icerik#icerik #d-yuk>.li-bk-sekme']) {
    const k = kural(b, sec); assert.ok(k.includes('justify-content:flex-start') && k.includes('padding:var(--s6) 0 0 calc(var(--s6) + var(--s0))'), sec);
  }
  assert.ok(kural(b, 'body[data-ts-sonuc] #icerik #d-sonuc>.st-sonuc-ust').includes('padding:var(--s6) '));
  assert.ok(!/\.li-bk-cubuk\{[^}]*height:\d/.test(CSS), 'kartı ortalamak için verilen sabit boylar kalmadı');
});

/* ---- yatay telefon ---- */
const YATAY = '(min-width:560px) and (max-width:1023px) and (max-height:500px)';
test('tas9 yatay telefon: taslaklar solda, araçlar sağda üst çubuğun altında yapışır; sabit ya da alta yapışık öğe yok', () => {
  const b = medya(YATAY), arac = kural(b, '#icerik #d-sonuc .li-metin>#li-arac');
  assert.ok(arac.includes('position:sticky;top:calc(var(--st-ust) + var(--s2));bottom:auto'));
  assert.ok(kural(b, '#icerik#icerik #d-sonuc>#sekmeler>[role=tab]').includes('position:sticky;top:calc(var(--st-ust) + var(--s2) + var(--lk-once,0)*var(--lk-adim))'));
  assert.ok(!/position:fixed|(?:^|[;{\s])order:|bottom:0/.test(b), 'görünen sıra belge sırası');
  assert.ok(b.includes('#li-arac>#li-arac-paylas{display:inline-flex}'), 'Paylaş araçların içinde görünür');
  assert.ok(b.includes('@media (forced-colors:active){#icerik#icerik #d-sonuc>#sekmeler>[role=tab][aria-selected=true]{box-shadow:none}}'), 'seçili işaret tek çizgi');
  assert.ok(kural(b, '#li-arac #li-ton-menu>ul').includes('grid-template-columns:repeat(var(--li-ton-sut,2),minmax(var(--li-ton-en,132px),auto))'), 'menü alçak ekrana sığar');
});
test('tas9 yatay telefon: sekme yönü ve Paylaş yeri aynı ölçüye bakar', () => {
  assert.ok(LI.includes("matchMedia('(min-width:1024px),(min-width:560px) and (max-height:500px)')"));
  assert.ok(TEL.includes("matchMedia('(min-width:560px) and (max-height:500px)')"));
});
test('tas9 yatay telefon: hata ve uyarı kutusu alt menünün üstünde, eylemi yazının yanında; düzenlerken kartın eni, %200 yazıda taslak adı değişmez', () => {
  const b = medya(YATAY);
  assert.ok(kural(b, '#li-arac-durum').includes('scroll-margin-bottom:calc(var(--li-dip) + var(--s2))'));
  assert.ok(kural(b, '#li-olcu').includes('scroll-margin-bottom:calc(var(--li-dip) + 8rem)'), 'Düzenle\'den sonra sayaç kutunun altında kalmaz');
  assert.ok(kural(b, "#icerik #d-sonuc .li-metin>#li-arac-durum:has(.btn-ana)").includes('bottom:calc(var(--li-dip) + var(--s2))'));
  assert.ok(kural(b, '#li-arac-durum>.ck-uyari__govde:has(>.ck-uyari__eylem)').includes('grid-template-columns:minmax(0,1fr) auto'));
  assert.ok(kural(b, '#d-sonuc #li-panel>.li-metin').includes('/minmax(0,1fr) minmax(145px,auto)'), 'araç sütunu düzenlerken daralmaz');
  assert.ok(kural(b, '#icerik #d-sonuc:not([hidden])').includes('grid-template-columns:max(var(--lk-serit),5.5rem) minmax(0,1fr)'));
});
