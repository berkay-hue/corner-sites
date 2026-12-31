// tas7 — LinkedIn gönderisi bekleme (üretim anı) ekranı: ekran basış anında sonucun kuruluşuna geçer, sonuç gelince kart yerinde kalır.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const CSS = oku('assets/studyo-linkedin.css'), JS = oku('assets/studyo-linkedin.js');
const HTML = { tr: oku('index.html'), en: oku('en/index.html') };
const T7 = CSS.slice(CSS.indexOf('/* ================= tas7 · bekleme')).replace(/\/\*[\s\S]*?\*\//g, '');
const blok = (h) => h.slice(h.indexOf('id="d-yuk"'), h.indexOf('id="d-sonuc"'));
const satir = (bas) => JS.split('\n').find((x) => x.startsWith(bas));
const govde = (ad) => { const i = JS.indexOf('\nfunction ' + ad + '('); assert.ok(i > 0, ad); return JS.slice(i + 1, JS.indexOf('\n}', i) + 2); };

test('tas7 §7.1 kuruluş: taslakların yeri → gönderi kartı → tek durum bloğu; profil satırı sonuçtakiyle aynı', () => {
  for (const [d, h] of Object.entries(HTML)) {
    const b = blok(h), yer = ['li-bk-sekme', 'li-kart li-bk-kart', 'li-bas', 'li-bk-konu', 'li-bk-medya', 'li-tepki', 'li-bk-cubuk', 'st-ilerleme', 'id="yuk-metin"', 'id="yuk-sure"', 'id="yuk-vazgec"'].map((x) => b.indexOf(x));
    yer.forEach((n, i) => assert.ok(n > 0 && (!i || n > yer[i - 1]), d + ' sıra ' + i));
    const zaman = (x) => /class="li-unvan">[^<]*<\/span><span class="li-zaman">[^<]*/.exec(x)[0];
    assert.equal(zaman(b), zaman(h.slice(h.indexOf('id="d-sonuc"'))), d + ' profil satırı aynı söz');
    assert.equal(h.split('id="yuk-vazgec"').length, 2); assert.equal(h.split('id="yuk-metin"').length, 2);
  }
  assert.match(govde('kartBas'), /'#li-ad,#d-yuk \.li-ad'[\s\S]*'#li-av,#d-yuk \.li-av'/);
});
test('tas7 §7.2 kart yalnız kullanıcının konusunu ve seçtiği medyanın yerini gösterir; metin textContent ile yazılır', () => {
  const kur = (konu, gorsel, en) => {
    const e = { '#d-yuk .li-bk-konu': { textContent: 'eski' }, '#d-yuk .li-bk-medya': { hidden: false, s: { textContent: 'eski' } }, '#konu': { value: konu }, 'input[name=gorsel]:checked': gorsel && { value: gorsel } };
    vm.runInNewContext(satir('function medyaSozu(') + '\n' + govde('bekleYaz') + '\nbekleYaz()', { $: (s, k) => (k ? k.s : e[s]), T: (t, x) => (en ? x : t) });
    return [e['#d-yuk .li-bk-konu'].textContent, e['#d-yuk .li-bk-medya'].hidden, e['#d-yuk .li-bk-medya'].s.textContent];
  };
  assert.deepEqual(kur('  İlk\n\n müşterim <b>x</b> ', 'yok'), ['İlk müşterim <b>x</b>', true, '']);
  assert.deepEqual(kur('a', null), ['a', true, '']);
  assert.deepEqual(kur('a', 'stok'), ['a', false, 'Konuna uygun stok fotoğraf burada durur']);
  assert.deepEqual(kur('a', 'medya', true), ['a', false, 'The media you pick goes here']);
  assert.ok(!/innerHTML/.test(govde('bekleYaz')));
  for (const h of Object.values(HTML)) assert.match(blok(h), /<p class="li-bk-konu"><\/p>/, 'sayfada uydurma metin yok');
});
test('tas7 §7.3 + §7.6 aşama cümlesi role=status, süre canlı bölgenin dışında; kart ve taslak yeri okunmaz; yüzde yok', () => {
  for (const [d, h] of Object.entries(HTML)) {
    const b = blok(h);
    assert.equal(b.split('role="status"').length, 2, d); assert.ok(!/aria-live|%/.test(b), d);
    assert.match(b, /<p id="yuk-metin" role="status">[^<]+<\/p><p class="st-yuk-sure" id="yuk-sure"><\/p>/, d);
    assert.match(b, /class="li-bk-sekme" aria-hidden="true"/); assert.match(b, /class="li-kart li-bk-kart" aria-hidden="true"/); assert.match(b, /class="st-ilerleme" aria-hidden="true"/);
  }
});
test('tas7 §7.4 tek ağır yazılma hareketi, yalnız hareket serbestken; parıltı ve sonsuz döngü yok', () => {
  assert.equal(T7.split('@keyframes').length, 2);
  const i = T7.indexOf('@media (prefers-reduced-motion:no-preference){');
  assert.ok(i > 0 && !/animation/.test(T7.slice(0, i)), 'hareket yalnız bu blokta');
  assert.ok(!/infinite|shimmer/.test(T7)); assert.match(T7, /--bk-hiz:calc\(4\*var\(--sure-1000\)\);animation:li-bk-yaz var\(--bk-hiz\) var\(--bk-gec,0s\) linear forwards/);
});
test('tas7 §7.5 Vazgeç en az 44/52 px ve amber değil; pasif üretme düğmesi amber kalmaz', () => {
  assert.match(T7, /#yuk-vazgec\{min-height:var\(--dokunma\)\}/); assert.match(T7, /#yuk-vazgec\{min-height:52px/);
  assert.match(T7, /#uret\[aria-busy="true"\]\{[^}]*background:var\(--sunken\)/); assert.ok(!/--accent/.test(T7));
  for (const h of Object.values(HTML)) assert.match(blok(h), /<button type="button" class="btn btn-cizgi" id="yuk-vazgec">/);
});
test('tas7 telefonda durum bloğu sonuçtaki çubuğun yerinde (69 px, çerez bandı düşülür), 361 px ve üstü her yükseklikte görünür', () => {
  const m = T7.slice(T7.indexOf('@media (max-width:1023px) and (min-height:361px){'));
  assert.match(m, /\.li-bk-cubuk\{position:fixed;inset:auto 0 var\(--li-dip\)/);
  assert.match(m, /--li-arac-ust:calc\([^}]*var\(--cerez-h,0px\) \+ 69px\)/);
  assert.ok(CSS.includes('.st-onizle:is([data-gorunum="sonuc"],[data-gorunum="yuk"]){--li-dip:'));
  assert.ok(!/order:/.test(T7.replace(/border:/g, '')), 'görünen sıra DOM sırasıdır');
});

/* telKur'un bekleme bölümü sahte düğümlerle çalıştırılır */
function akis({ dar = true, odak = 'form' } = {}) {
  const i = JS.indexOf("    var vz=$('#yuk-vazgec'),bz=0"), son = JS.indexOf("    /* geniş ekranda yazarken ekran daralırsa", i); assert.ok(i > 0 && son > i);
  const s = { gor: 'bos', saat: 1000, sonucAc: [], kay: 0, is: [] };
  const oge = (ad) => ({ ad, dis: {}, contains(x) { return x === this || (ad === 'form' && x?.ad === 'konu'); }, addEventListener(t, f) { (this.dis[t] ||= []).push(f); }, focus() { d.activeElement = this; } });
  const vz = oge('vazgec'), yeniden = oge('yeniden'), f = oge('form'), konu = oge('konu'), d = oge('belge'); d.body = oge('body');
  d.activeElement = odak === 'form' ? konu : odak === 'body' ? d.body : oge('baska');
  let goz;
  vm.runInNewContext(JS.slice(i, son), { $: (x) => (x === '#yuk-vazgec' ? vz : x === '.li-konu-yeniden' ? yeniden : null), d, f, o: {}, sat: {}, gm: { matches: !dar }, tel: s.tel = { gel() { s.gel = (s.gel || 0) + 1; } }, window: { scrollTo() { s.kay++; } }, Date: { now: () => s.saat },
    MutationObserver: class { constructor(g) { goz = g; } observe() {} }, setTimeout: (g) => s.is.push(g), yazimda: () => s.gor === 'yuk', sonucta: () => s.gor === 'sonuc', yaz() {}, bekleYaz() {}, sonucAc: (v) => s.sonucAc.push(v) });
  s.git = (g) => { s.gor = g; goz(); }; s.bosalt = () => { while (s.is.length) s.is.shift()(); };
  s.tikla = (hedef, sec) => { const e = { detail: 1, target: Object.assign(hedef, { closest: (x) => (sec && x === sec ? hedef : null) }), dur: false, preventDefault() {}, stopImmediatePropagation() { this.dur = true; } }; for (const g of d.dis.click) { g(e); if (e.dur) return false; } (hedef.dis?.click || []).forEach((g) => g(e)); return true; };
  return Object.assign(s, { vz, yeniden, d });
}
test('tas7 basış: telefonda ekran başa gelir, kapanan formdaki odak Vazgeç\'e geçer; başka yerdeki odak ve geniş ekran yerinde kalır', () => {
  const t = akis(); t.git('yuk'); assert.equal(t.d.activeElement.ad, 'vazgec'); assert.equal(t.kay, 1); assert.equal(t.gel, 1, 'tas11: kart yerine iner'); assert.deepEqual(t.sonucAc, [true], 'vazgeç ve hatada form açık döner');
  const u = akis({ odak: 'menu' }); u.git('yuk'); assert.equal(u.d.activeElement.ad, 'baska');
  const g = akis({ dar: false }); g.git('yuk'); assert.equal(g.d.activeElement.ad, 'konu'); assert.equal(g.kay, 0);
});
test('tas7 çift dokunuş ve basılı Enter üretimi durdurmaz; 400 ms sonra Vazgeç çalışır', () => {
  const t = akis(); t.git('yuk'); t.saat += 200; assert.equal(t.tikla(t.vz), false); t.saat += 300; assert.equal(t.tikla(t.vz), true);
  let n = 0; t.vz.dis.keydown[0]({ repeat: true, preventDefault: () => n++ }); t.vz.dis.keydown[0]({ repeat: false, preventDefault: () => n++ }); assert.equal(n, 1);
});
test('tas7 "Yeniden yaz"dan sonra Vazgeç: eski taslak kapalı formla döner, odak basılan düğmede; ilk üretimde form açık kalır', () => {
  const t = akis(); t.gor = 'sonuc'; t.tikla(t.yeniden, '.li-konu-yeniden'); t.git('yuk'); t.bosalt(); t.saat += 1000; t.tikla(t.vz); t.gor = 'sonuc'; t.bosalt();
  assert.deepEqual(t.sonucAc, [true, false]); assert.equal(t.d.activeElement.ad, 'yeniden');
  const i = akis(); i.git('yuk'); i.saat += 1000; i.tikla(i.vz); i.gor = 'bos'; i.bosalt(); assert.deepEqual(i.sonucAc, [true]);
});
test('tas7 üst satırın eylemleri üretim sürerken pasif, bitince açılır', () => {
  const TEL = oku('assets/studyo-linkedin-telefon.js'); assert.ok(TEL.includes("sat.toggleAttribute('data-li-bekle',w);ye.disabled=w;if(dg)dg.disabled=w;")); assert.ok(TEL.includes("dg=$('.li-konu-ac',sat)"));
});
test('tas7 telefonda doğrulama kutusu (#turnstile) beklerken gizlenen atanın içinde kalmaz; boşken kartı kaydırmaz', () => {
  const k = T7.split('\n').filter((x) => x.includes('[data-gorunum="yuk"])>#form') && x.includes('{display:none}'));
  assert.equal(k.length, 1);
  const y = 'main#icerik>.st-izgara:has(>.st-onizle[data-gorunum="yuk"])>#form:has(.li-konu-satir)>.st-sayfa-bas~';
  assert.equal(k[0].trim(), `${y}:not(.li-gonder),${y}.li-gonder>:not(#turnstile){display:none}`);
  assert.ok(T7.includes(`${y}.li-gonder>#turnstile{margin-top:calc(0px - var(--yaz-ara))}`));
  for (const h of Object.values(HTML)) { const g = h.slice(h.search(/class="[^"]*\bli-gonder(?=[ "])/)); assert.ok(g.indexOf('id="turnstile"') > 0 && g.indexOf('id="turnstile"') < g.indexOf('</form>'), 'kutu .li-gonder içinde'); }
});
test('tas7 alçak telefonda (≤640, ≤580) kart kısalır, durum satırının altında kalmaz', () => {
  const a = T7.indexOf('(max-height:640px){#icerik #d-yuk:not([hidden]){--bk-sat:4}}'), b = T7.indexOf('(max-height:580px){#icerik #d-yuk:not([hidden]){--bk-sat:3}}');
  assert.ok(a > 0 && b > a);
});
test('tas7 beklerken ekran 1024 altına inerse kapanan formdaki odak Vazgeç\'e geçer; başka yerdeki odak yerinde kalır', () => {
  const kos = (odak, dar = true, yuk = true) => {
    const vz = { focus() { d.activeElement = vz; } }, f = { contains: (x) => x === 'konu', hasAttribute: () => false }, d = { body: 'govde', activeElement: odak };
    const i = JS.indexOf('  function esikGec(){'), kod = JS.slice(i, JS.indexOf("  if(gm&&gm.addEventListener)gm.addEventListener('change',esikGec);", i)); assert.ok(i > 0);
    new Function('gm', 'f', 'd', '$', 'yazimda', 'sonucta', 'sonucAc', 'esle', 'setTimeout', kod + ';esikGec()')({ matches: !dar }, f, d, () => vz, () => yuk, () => false, () => {}, () => {}, (g) => g());
    return d.activeElement === vz;
  };
  assert.equal(kos('konu'), true); assert.equal(kos('govde'), true); assert.equal(kos('menu'), false); assert.equal(kos('konu', false), false); assert.equal(kos('konu', true, false), false);
});
test('tas7 sürümler: LinkedIn sayfası TR + EN aynı css ve js sürümünü yükler', () => {
  for (const h of Object.values(HTML)) { assert.ok(h.includes('studyo-linkedin.css?v=f76"')); assert.ok(h.includes('studyo-linkedin.js?v=f72"')); }
  assert.ok(JS.split('\n').length <= 2000);
});
test('tas7 %200 yakınlaştırma (195 px): üç biçim ve taslak adı simgenin altına iner, "paylaş" kendi satırında; kural dar kalır', () => {
  const m = T7.slice(T7.indexOf('@media (max-width:260px){')); assert.ok(m.startsWith('@media'));
  assert.match(m, /:is\(\.ts-sekmeler,#sekmeler,\.li-bk-sekme\)>:is\(\[role=tab\],\.li-bk-tur\)\{flex-direction:column;[^}]*min-width:0/);
  assert.match(m, /#li-arac\[data-li-alt\]>:is\(\.li-yy-bir,\.li-yy-gonder\)\{flex-basis:100%\}/);
});
