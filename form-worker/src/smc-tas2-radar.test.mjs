// tas2-radar: /rakip-radari ve /en/competitor-radar "sahne önde" yerleşiminin kuralları (planlar/tasarim2/YOL.md).
// Kaynak metni okunur; sahne mantığı gerçek kaynaktan kesilip koşar. Gerçek akış sahte API ile ayrıca sürüldü (is/tas2-radar/akis.mjs).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const K = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => fs.readFileSync(new URL(p, K), 'utf8');
const TR = oku('rakip-radari.html'), EN = oku('en/competitor-radar.html'), JS = oku('assets/rakip-radar.js'), ORNEK = oku('assets/rakip-radar-ornek.js');
const ESKI = oku('assets/rakip-radar.css'), CSS = oku('assets/tasarim-radar.css');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
// ortam sorgusunun gövdesini (süslü parantez sayarak) verir
const ortam = (css, sorgu) => {
  const s = yorumsuz(css); let c = '', i = -1;
  while ((i = s.indexOf(sorgu + '{', i + 1)) >= 0) {
    let d = 0, j = i + sorgu.length;
    for (;;) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break; j++; }
    c += s.slice(i + sorgu.length + 1, j);
  }
  assert.ok(c, 'sorgu yok: ' + sorgu); return c;
};
const GENIS = ortam(CSS, '@media (min-width:1024px)'), DAR = ortam(CSS, '@media (max-width:1023px)'), TEL = ortam(CSS, '@media (max-width:560px)');
// adı verilen işlevin kaynağı: bir sonraki iki boşluk girintili bildirime ya da bölüm yorumuna kadar
const islev = (ad) => { const i = JS.indexOf('\n  function ' + ad + '('); assert.ok(i > 0, ad); const m = /\n  (?:function |var |\/\*|[a-zA-Z$])/.exec(JS.slice(i + 1)); return JS.slice(i + 1, i + 1 + m.index); };

/* Taban (origin/main d850bf7a4) id/name/value/data envanteri: eksilme yok, yalnız ekleme serbest. Biçim: belirteç|adet. */
const HT = /(?<![\w-])(?:id|name)="[^"\s]*"|(?<![\w-])data-(?:ekran|erken|grup|hak|sayfa|teklif|dil|menu-anahtar|anahtar|deger)(?:="[^"\s]*")?/g;
const JT = /(?<![\w-])(?:id|name|value|for|type): ?'[^'\s]*'|'data-rr': ?'[^'\s]*'|'data-[a-z-]+'/g;
const TABAN = {
  tr: `data-anahtar="ck_tema"|1 data-deger="acik"|1 data-deger="koyu"|1 data-deger="sistem"|1 data-dil="en"|1 data-ekran="ana"|1 data-ekran="hata"|1
data-ekran="kapali"|1 data-ekran="yakinda"|1 data-erken|1 data-grup="calisma"|1 data-grup="marka"|1 data-grup="olustur"|1 data-grup="otomasyon"|1
data-hak="?"|1 data-menu-anahtar="smc-ray"|1 data-sayfa="rakip-radar"|1 data-teklif="top"|1 id="cikis"|1 id="dlg-rr-kayit"|1 id="h-hata"|1
id="h-kapali"|1 id="h-radar"|1 id="h-yakinda"|1 id="hak"|1 id="hak-balon"|1 id="hak-k"|1 id="hak-yazi"|1 id="hata-kod"|1 id="hata-tekrar"|1
id="hesap-dugme"|1 id="hesap-menu"|1 id="icerik"|1 id="not"|1 id="pn-menu"|1 id="ray-g-calisma"|1 id="ray-g-marka"|1 id="ray-g-olustur"|1
id="ray-g-otomasyon"|1 id="rr-k-kanal-ig"|1 id="rr-k-kanal-ig-hata"|1 id="rr-k-kanal-li"|1 id="rr-k-link"|1 id="rr-k-link-hata"|1 id="rr-k-metin"|1
id="rr-k-metin-hata"|1 id="rr-k-sayac"|1 id="rr-k-tarih"|1 id="rr-k-tarih-hata"|1 id="rr-kayit-b"|1 id="rr-kayit-durum"|1 id="rr-kayit-form"|1
id="rr-kok"|1 id="st-fazla"|1 id="st-rail"|1 name="api-base"|1 name="ck-surum"|1 name="color-scheme"|1 name="description"|1 name="kanal"|2
name="link"|1 name="metin"|1 name="robots"|1 name="tarih"|1 name="theme-color"|2 name="viewport"|1`,
  en: `data-anahtar="ck_tema"|1 data-deger="acik"|1 data-deger="koyu"|1 data-deger="sistem"|1 data-dil="en"|1 data-ekran="ana"|1 data-ekran="hata"|1
data-ekran="kapali"|1 data-ekran="yakinda"|1 data-erken|1 data-grup="calisma"|1 data-grup="marka"|1 data-grup="olustur"|1 data-grup="otomasyon"|1
data-hak="?"|1 data-menu-anahtar="smc-ray"|1 data-sayfa="rakip-radar"|1 data-teklif="top"|1 id="cikis"|1 id="dlg-rr-kayit"|1 id="h-hata"|1
id="h-kapali"|1 id="h-radar"|1 id="h-yakinda"|1 id="hak"|1 id="hak-balon"|1 id="hak-k"|1 id="hak-yazi"|1 id="hata-kod"|1 id="hata-tekrar"|1
id="hesap-dugme"|1 id="hesap-menu"|1 id="icerik"|1 id="not"|1 id="pn-menu"|1 id="ray-g-calisma"|1 id="ray-g-marka"|1 id="ray-g-olustur"|1
id="ray-g-otomasyon"|1 id="rr-k-kanal-ig"|1 id="rr-k-kanal-ig-hata"|1 id="rr-k-kanal-li"|1 id="rr-k-link"|1 id="rr-k-link-hata"|1 id="rr-k-metin"|1
id="rr-k-metin-hata"|1 id="rr-k-sayac"|1 id="rr-k-tarih"|1 id="rr-k-tarih-hata"|1 id="rr-kayit-b"|1 id="rr-kayit-durum"|1 id="rr-kayit-form"|1
id="rr-kok"|1 id="st-fazla"|1 id="st-rail"|1 name="api-base"|1 name="ck-surum"|1 name="color-scheme"|1 name="description"|1 name="kanal"|2
name="link"|1 name="metin"|1 name="robots"|1 name="tarih"|1 name="theme-color"|2 name="viewport"|1`,
  js: `'data-cikis'|2 'data-ck-acilir'|1 'data-ck-acilir-liste'|1 'data-ck-yukselt'|4 'data-hazir'|2 'data-id'|18 'data-k'|4 'data-kanal'|2 'data-kid'|12
'data-odak'|1 'data-rakip'|1 'data-rid'|2 'data-rr'|6 'data-rr':'begen'|1 'data-rr':'benzer'|1 'data-rr':'benzer-git'|1 'data-rr':'devam'|1
'data-rr':'diger'|1 'data-rr':'ekle'|2 'data-rr':'form-kapat'|1 'data-rr':'kayit-ekle'|1 'data-rr':'kayit-sil'|1 'data-rr':'satir-ekle'|1
'data-rr':'satir-sil'|1 'data-rr':'sil-evet'|1 'data-rr':'sil-vazgec'|1 'data-rr':'sonuc-git'|1 'data-rr':'sonuc-kayit'|1 'data-rr':'tara'|1
'data-sk-noform'|1 'data-takip'|3 'data-tip'|4 'data-tur'|3 for:'rr-ara'|1 id:'rr-ara'|1 id:'rr-ara-sonuc'|1 id:'rr-benzer-menu'|1
id:'rr-benzer-soru'|1 id:'rr-bos-b'|1 id:'rr-ekle'|1 id:'rr-ekle-bos'|1 id:'rr-form-b'|1 id:'rr-form-k'|1 id:'rr-sinir'|1 id:'rr-t-'|1
id:'rr-t-ipucu'|1 id:'rr-t-rakipler-hata'|1 id:'rr-takip-durum'|1 id:'rr-takip-form'|1 type:'button'|17 type:'search'|1 type:'submit'|1 type:'text'|6`,
};
const say = (s, rx) => { const o = {}; for (const m of s.matchAll(rx)) { const k = m[0].replace(': ', ':'); o[k] = (o[k] || 0) + 1; } return o; };
for (const [ad, s, rx] of [['tr', TR, HT], ['en', EN, HT], ['js', JS, JT]]) {
  test('envanter ' + ad + ': tabandaki hiçbir id/name/value/data eksilmedi', () => {
    const v = say(s, rx), b = TABAN[ad].split(/\s+/);
    assert.ok(b.length > 20);
    assert.deepEqual(b.filter((x) => { const i = x.lastIndexOf('|'); return (v[x.slice(0, i)] || 0) < Number(x.slice(i + 1)); }), []);
  });
}

test('EN eşliği: iki sayfanın id, name, sınıf ve yüklenen dosyaları aynı; tek h1', () => {
  const al = (s, rx) => [...s.matchAll(rx)].map((m) => m[1]);
  const ana = (s) => s.slice(s.indexOf('id="icerik"'), s.indexOf('</main>'));
  assert.deepEqual(al(EN, /(?<![\w-])((?:id|name)="[^"]*")/g), al(TR, /(?<![\w-])((?:id|name)="[^"]*")/g));
  assert.deepEqual(al(EN, /(?:href|src)="(\/assets\/[^"]+\.(?:css|js)\?[^"]+)"/g), al(TR, /(?:href|src)="(\/assets\/[^"]+\.(?:css|js)\?[^"]+)"/g));
  assert.deepEqual(al(ana(EN), /class="([^"]*)"/g), al(ana(TR), /class="([^"]*)"/g));
  for (const s of [TR, EN]) { assert.match(s, /<body[^>]*data-masa="radar"/); assert.equal((s.match(/<h1\b/g) || []).length, 1); }
});

test('?v pinleri ve yükleme sırası: eski css, ortak yüzey, sayfanın tasarımı en sonda', () => {
  for (const s of [TR, EN]) {
    const yer = ['rakip-radar.css?v=f16', 'tasarim-yuzey.css?v=f1', 'tasarim-radar.css?v=f1'].map((x) => s.indexOf('/assets/' + x + '"'));
    assert.ok(yer.every((x) => x > 0) && yer[0] < yer[1] && yer[1] < yer[2], String(yer));
    assert.ok(s.lastIndexOf('rel="stylesheet"') < yer[2] + 60 && s.indexOf('rel="stylesheet"', yer[2] + 60) < 0);
    assert.ok(s.indexOf('/assets/rakip-radar-ornek.js?v=f2"') > 0 && s.indexOf('/assets/rakip-radar-ornek.js?v=f2"') < s.indexOf('/assets/rakip-radar.js?v=f28"'));
  }
});

test('tasarim-yuzey.css ortak dosyadır, burada değişmez; rakip-radar.js 900 satırı aşmaz', () => {
  const h = crypto.createHash('sha1').update(fs.readFileSync(new URL('assets/tasarim-yuzey.css', K))).digest('hex');
  assert.equal(h, '51cf591f6c78babe8c442688f72f873762d9f7a6');
  assert.ok(JS.split('\n').length <= 901);
});

test('≥1024: sahne solda, panel sağda, eylem bandı panelin altında; ayrı kayarlar', () => {
  assert.match(GENIS, /#rr-kok\{grid-template:auto minmax\(0,1fr\) auto\/minmax\(0,1fr\) var\(--ts-panel\)/);
  assert.match(GENIS, /\.tr-sahne\{grid-area:1\/1\/-1\/2;min-height:0;overflow:auto\}/);
  assert.match(GENIS, /\.tr-firma,\.rr-bos\{grid-area:2\/2;min-height:0;overflow:auto/);
  assert.match(GENIS, /\.rr-ust\{grid-area:3\/2/);
  assert.match(GENIS, /\.rr-takip-form:not\(\[hidden\]\)\{[^}]*grid-area:1\/2\/-1\/3[^}]*overflow:auto/);
});
test('form panelin yerini alınca alttaki liste görünmez ve Tab sırasına girmez', () => {
  assert.match(GENIS, /#rr-kok:has\(>\.rr-takip-form:not\(\[hidden\]\)\) :is\(\.tr-firma,\.rr-ust,\.rr-ara-kutu\)\{visibility:hidden\}/);
});
test('telefon: dokunma hedefleri 44 px, büyük kartın eylemleri iki sütun ve ana eylem tam satır', () => {
  assert.match(DAR, /\.tr-suz\{min-height:var\(--dokunma\);font-size:var\(--ck-fs-16\)\}/);
  assert.match(TEL, /\.tr-one__e\{display:grid;grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(TEL, /\.tr-one__e>\.btn-ana,[^{}]*\{grid-column:1\/-1\}/);
});
test('css: görsel sıra DOM sırasıdır, düz renk ve amber yok, yeni geçiş yok, forced-colors kenarlığı var', () => {
  const s = yorumsuz(CSS);
  assert.doesNotMatch(s, /(?:^|[;{\s])order:/);
  assert.doesNotMatch(s, /#[0-9a-f]{3,8}\b(?![^{}]*\{)|rgba?\(|--accent/i);
  assert.doesNotMatch(s, /transition|animation/);
  assert.doesNotMatch(ESKI, /--ts-/);
  assert.match(ortam(CSS, '@media (forced-colors:active)'), /\.tr-one,\.tr-hata\{border:1px solid CanvasText\}/);
});
test('CSP: satır içi stil ve HTML dizesi yok', () => {
  for (const s of [TR, EN]) { assert.doesNotMatch(s, /\sstyle="/); assert.doesNotMatch(s, /<style\b/); }
  for (const s of [JS, ORNEK]) assert.doesNotMatch(s, /\.(?:innerHTML|outerHTML)\s*=|insertAdjacentHTML|document\.write/);
});

/* ---- sahne mantığı: gerçek kaynaktan ---- */
const baslik = (en) => new Function('L', islev('sahneBaslik') + ';return sahneBaslik')((t, e) => (en ? e : t));
test('başlık cümlesi: sayı listedeki yeni sayısı; yeni yoksa bunu söyler; EN tekil/çoğul doğru', () => {
  const t = baslik(false), e = baslik(true);
  assert.equal(t(9, 4, true), 'Son 7 günde 4 yeni içerik var. En yenisinden başla.');
  assert.equal(t(3, 0, true), 'Son 7 günde yeni içerik yok'); assert.equal(t(0, 0, false), 'Henüz içerik yok');
  assert.equal(e(9, 1, false), '1 new post in the last 7 days. Start here.');
  assert.equal(e(9, 4, true), '4 new posts in the last 7 days. Start with the latest.');
  assert.match(islev('sahneCiz'), /yn=l\.filter\(function\(x\)\{return x\.o\.yeni\}\),n=yn\.length/);
});
test('sahne sırası: bütün firmalar tek listede, yeni ve tarihi yakın olan önce; süzgeç yalnız o firmayı bırakır', () => {
  const o = (id, yeni, tarih, ms = 0) => ({ id, yeni, tarih, ms });
  const ver = { takipler: [{ id: 1, rakipler: [{ l: [o('a', false, '2026-12-30'), o('b', true, '2026-12-20')] }] }, { id: 2, rakipler: [{ l: [o('c', true, '2026-12-28'), o('d', true, '')] }] }] };
  const kos = (sec) => new Function('durum', 'secFirma', 'str', 'ogeler', islev('bulgular') + ';return bulgular()')(ver, sec, String, (r) => r.l).map((x) => x.o.id);
  assert.deepEqual(kos(''), ['c', 'b', 'd', 'a']); assert.deepEqual(kos('1'), ['b', 'a']);
});
test('aynı içerik iki kez çizilmez: büyük karttaki öteki yenilerden, görünenler eskilerden çıkar', () => {
  const s = islev('sahneCiz');
  assert.match(s, /k=hv\.filter\(function\(x\)\{return x!==on\}\)/); assert.match(s, /eski=l\.filter\(function\(x\)\{return hv\.indexOf\(x\)<0\}\)/);
  assert.match(s, /hv=n\?yn:l\.slice\(0,3\)/, 'yeni yoksa son 3');
});
test('en yeniden benzer içerik tek tık: büyük kartın düğmeleri doğrudan benzer-git; ilki tek birincil', () => {
  const s = islev('satirCiz');
  assert.match(s, /'btn '\+\(i\?'btn-cizgi':'btn-ana'\)/); assert.match(s, /'data-rr':'benzer-git','data-tur':y\[0\]/);
  assert.match(s, /'Üreticide yazdırınca hakkından düşer\.'/);
});
test('hata: eski veri, süzgeç ve sayaç temizlenir; ortalı kart role=alert ve Yeniden dene taşır', () => {
  const s = islev('yukHata');
  for (const x of ['durum.takipler=[]', "secFirma=''", 'ust.hidden=true', "govde.textContent=''", "role:'alert'", "id:'rr-tekrar'"]) assert.ok(s.includes(x), x);
  assert.ok(s.indexOf('durum.takipler=[]') < s.indexOf('a.genelHata(j)'), 'oturum kapanışında da eski veri kalmaz');
});
test('firma süzgeci yerel select: erişilebilir adı var, değişince kutu yerinde kalır ve sonuç duyurulur', () => {
  assert.ok(islev('sahneCiz').includes("'aria-label':L('Firmaya göre göster','Show by company')"));
  const s = islev('sahneSuz'); assert.ok(s.includes('ic.children.length>1')); assert.equal(s.split('duyur(').length, 2);
});
test('boşta örnek sahne: "Örnek" yazılı, düğmesiz ve bağlantısız; adlar uydurma', () => {
  const s = ORNEK.slice(ORNEK.indexOf('function ornekSahne'), ORNEK.indexOf('window.smcRadarOrnek='));
  assert.ok(s.includes("L('Örnek','Sample')")); assert.doesNotMatch(s, /'button'|'a'|href|https?:/);
});
test('yön bildiren söz yok: yerleşim telefonda alt alta, masaüstünde yan yana', () => {
  const s = yorumsuz(JS) + yorumsuz(ORNEK) + TR.slice(TR.indexOf('id="icerik"'), TR.indexOf('</main>')) + EN.slice(EN.indexOf('id="icerik"'), EN.indexOf('</main>'));
  for (const x of ['aşağıdan', 'Aşağıdan', 'sağdaki', 'Sağdaki', 'soldaki', 'on the right', 'on the left', 'from below', 'form below']) assert.ok(!s.includes(x), x);
});
/* İnceleme turu: geçerli bulunan bulguların kuralları */
test('yeni firma kaydı süzgecin arkasında kalmaz; son firma kesin silinince form açılır, odak yalnız düşerse taşınır', () => {
  assert.match(JS, /durum\.takipler\.push\(yt\);acikMap\[str\(yt\.id\)\]=true;secFirma=''/);
  const s = islev('silGonder');
  for (const x of ["!kalici&&p.tur==='takip'&&!durum.takipler.length&&formK.hidden&&!dolu()&&!bekleyen", 'formAc(null,null,true)', 'if(o&&!o.isConnected)odak([formB])']) assert.ok(s.includes(x), x);
});
test('az ve sıfır içerikte "Sırayı doldur" kartı: panelin tarama akışını kullanır, tekil cümle doğal', () => {
  for (const x of ["L('Sırayı doldur','Fill your feed')", "L('En son içeriği görüyorsun.','Showing the latest post.')"]) assert.ok(JS.includes(x), x);
  assert.match(JS, /rr==='sahne-tara'\)\{var pb=\$\('\.rr-liste '\+sec\('tara',id\),govde\)/);
  assert.ok(yorumsuz(CSS).includes('.tr-doldur{')); assert.doesNotMatch(yorumsuz(CSS), /--tr-pay|\.tr-az/);
});
test('"Firma ekle" her genişlikte tam bir yerde görünür; telefonda panel başlığında ve 44 px', () => {
  assert.ok(JS.includes("ekleU.id='rr-ekle-ust'")); assert.ok(islev('ustGuncelle').includes('[ekleB,ekleU].forEach'));
  assert.ok(GENIS.includes('#rr-ekle-ust{display:none}')); assert.ok(DAR.includes('#rr-ekle{display:none}')); assert.ok(DAR.includes('#rr-ekle-ust{min-height:var(--dokunma)}'));
});
test('bildirim masaüstünde paneli örtmez; telefonda kısa durumun altında ikinci gri kalmaz', () => {
  assert.ok(GENIS.includes('.ck-toast-bolge{inset-inline-end:calc(var(--ts-panel) + var(--s4))}')); assert.match(DAR, /#icerik\{[^}]*min-height:calc\(100svh - var\(--st-ust\)\);background:var\(--ts-zemin\)\}/);
});
