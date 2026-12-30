// li2ux5: elle düzenleme ve metin araçları (LinkedIn). DOM'suz: gerçek işlev gövdeleri kesilip sahte öğelerle koşulur.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const KOK = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (y) => readFileSync(new URL(y, KOK), 'utf8');
const LI = oku('assets/studyo-linkedin.js'), CSS_LI = oku('assets/studyo-linkedin.css');
const SAYFA = [['TR', oku('index.html'), 'Vazgeç'], ['EN', oku('en/index.html'), 'Cancel']];
const kes = (bas, son) => { const a = LI.indexOf(bas), b = LI.indexOf(son, a); assert.ok(a > -1 && b > a, bas); return LI.slice(a, b); };
const bekle = () => new Promise((r) => setTimeout(r, 0));
const oge = (o = {}) => ({ hidden: false, ozellik: {}, olay: [], focus(x) { this.olay.push(['focus', x]); }, getAttribute(k) { return this.ozellik[k] ?? null; }, setAttribute(k, v) { this.ozellik[k] = v; }, ...o });

/* ---- elle düzenleme ---- */
function duzenOrtam(o = {}) {
  const uzun = o.metin ?? Array.from({ length: 60 }, (_, i) => `Satır ${i} metni.`).join('\n');
  const stil = {};
  const ta = oge({ hidden: true, value: '', scrollTop: 999, scrollHeight: 640, offsetHeight: 102, clientHeight: 100, sec: null,
    style: { setProperty: (k, v) => { stil[k] = v; } }, setSelectionRange(a, b) { this.sec = [a, b]; },
    getBoundingClientRect: () => ({ top: o.ust ?? 200 }), scrollIntoView(x) { this.olay.push(['gorunur', x.block]); } });
  const simge = { textContent: '', cizim: null };
  const b = oge({ lastChild: { textContent: '' }, querySelector: () => simge });
  const D = { '#li-duzen': ta, '#li-govde': oge(), '#li-duzenle': b, '#li-vazgec': oge({ hidden: true }), '#li-olcu': oge({ scrollIntoView(x) { this.olay.push(['gorunur', x.block]); } }) };
  const st = { ds: [{ angle: 'hikaye', text: uzun }], i: 0, duzen: false, tonlar: [], tids: [], sunucu: [], dzOnce: null };
  const duyuru = [], toast = [];
  const c = { st, String, $: (s) => D[s] || null, T: (a, e) => (o.en ? e : a), metin: () => st.ds[st.i].text, uzunAdYaz() {}, govdeYaz() {}, olcuYaz() {}, sekmeYaz() {}, kalici() {},
    sekmeAd: () => 'Hikâye', anlik: (n) => ({ text: st.ds[n].text }), geriSun: (n, once, m) => toast.push(m), S: { durum: (m) => duyuru.push(m) },
    KALEM: 'kalem', ONAY: 'onay', svgDoldur: (s, k) => { s.cizim = k; }, d: { documentElement: {} }, getComputedStyle: () => ({ scrollPaddingTop: '80px' }), parseFloat,
    window: { innerHeight: 800, scrollX: 0, scrollY: 0, scrollTo() {}, CSS: { supports: () => !o.yedek }, matchMedia: () => ({ matches: !!o.kaba }) } };
  c.CSS = c.window.CSS;
  vm.createContext(c);
  const uz = LI.slice(LI.indexOf('function uzunDuzenle('), LI.indexOf('function aracYaz('));
  const dz = LI.slice(LI.indexOf('function duzenBasla('), LI.indexOf('\n}\n', LI.indexOf('function duzenBitir(')) + 3);
  vm.runInContext(dz + '\n' + uz, c);
  return { c, st, D, ta, b, simge, stil, duyuru, toast, uzun };
}

test('DZ-11: düzenleme açılınca imleç 0’da, alan ve görünüm başta; uzun metin uyarısından gelince imleç sonda', () => {
  const x = duzenOrtam();
  x.c.duzenBasla();
  assert.deepEqual([...x.ta.sec], [0, 0]);
  assert.equal(x.ta.scrollTop, 0);
  assert.equal(x.ta.olay[0][1].preventScroll, true, 'odak sayfayı imlece kaydırmaz');
  assert.ok(!x.ta.olay.some((k) => k[0] === 'gorunur'), 'alan zaten görünürse sayfa oynamaz');
  const alt = duzenOrtam({ ust: 700 }); alt.c.duzenBasla();
  assert.deepEqual(alt.ta.olay.at(-1), ['gorunur', 'start']);
  const s = duzenOrtam({ metin: 'a'.repeat(3310) });
  s.c.uzunDuzenle();
  assert.deepEqual([...s.ta.sec], [3310, 3310]);
  assert.deepEqual(s.D['#li-olcu'].olay.at(-1), ['gorunur', 'end'], 'sayaç da görünür');
});

test('DZ-12: alan içeriğe göre büyür (field-sizing), desteklemeyen tarayıcıda boy JS’ten; içte ikinci kaydırma yok', () => {
  assert.match(CSS_LI, /#li-duzen:not\(\[hidden\]\)\{[^}]*field-sizing:content;[^}]*height:var\(--li-dz-h,auto\)[^}]*\}/);
  const y = duzenOrtam(); y.c.duzenBasla();
  assert.deepEqual(y.stil, {}, 'destek varsa JS boy yazmaz');
  const e = duzenOrtam({ yedek: true }); e.c.duzenBasla();
  assert.equal(e.stil['--li-dz-h'], '642px', 'içerik + kenarlık');
  e.ta.scrollHeight = 900; e.c.boyDuz(e.ta);
  assert.equal(e.stil['--li-dz-h'], '902px');
  assert.match(LI, /\$\('#li-duzen'\)\.addEventListener\('input',function\(\)\{[^\n]*boyDuz\(this\)/, 'yazarken de büyür');
});

test('DZ-13: Vazgeç metni birebir geri getirir (toast yok), Bitti uygular; ikisi yalnız düzenlerken', () => {
  for (const en of [false, true]) {
    const x = duzenOrtam({ en, metin: '  Baş\r\nboşluklu metin \n' });
    x.c.duzenBasla();
    assert.equal(x.D['#li-vazgec'].hidden, false);
    assert.equal(x.b.lastChild.textContent, en ? 'Done' : 'Bitti');
    assert.equal(x.simge.cizim, 'onay');
    x.ta.value = 'bambaşka'; x.st.ds[0].text = 'bambaşka';
    x.c.duzenVazgec();
    assert.equal(x.st.ds[0].text, x.uzun, 'birebir (satır sonları dahil)');
    assert.equal(x.st.duzen, false);
    assert.equal(x.D['#li-vazgec'].hidden, true);
    assert.equal(x.simge.cizim, 'kalem');
    assert.equal(x.toast.length, 0);
    assert.deepEqual(x.duyuru, [en ? 'Your change was discarded; the previous text is back.' : 'Değişikliğinden vazgeçildi; önceki metin yerinde.']);
    assert.equal(x.b.olay.at(-1)[0], 'focus', 'odak Düzenle’ye döner');
  }
  const d = duzenOrtam({ metin: 'bir\r\niki' }); d.c.duzenBasla(); d.ta.value = 'bir\niki'; d.c.duzenVazgec();
  assert.deepEqual(d.duyuru, [], 'değişiklik yoksa duyuru yok');
  const b = duzenOrtam(); b.c.duzenBasla(); b.ta.value = 'yeni'; b.c.duzenBitir(true);
  assert.equal(b.st.ds[0].text, 'yeni'); assert.equal(b.toast.length, 1, 'Bitti: Geri al sunulur');
  assert.match(LI, /\$\('#li-vazgec'\)[^\n]*duzenVazgec/);
  for (const [ad, s, et] of SAYFA) {
    const v = s.match(/<button type="button" class="btn btn-cizgi btn-kucuk" id="li-vazgec" hidden><span>([^<]+)<\/span><\/button>/);
    assert.ok(v, ad); assert.equal(v[1], et, ad);
    assert.ok(s.indexOf('id="li-vazgec"') < s.indexOf('id="li-duzenle"'), ad);
  }
});

test('DZ-14: düzenlerken tepki satırı (ve kopyala, ayır, metni ayarla) gizli', () => {
  const k = CSS_LI.match(/\.li-metin:has\(#li-duzen:not\(\[hidden\]\)\) :is\(([^)]*)\)\{display:none\}/);
  assert.ok(k);
  for (const s of ['.li-tepki', '#li-kopya', '#li-tm']) assert.ok(k[1].split(',').includes(s), s);
});

test('DZ-17: kopyalama olmazsa dokunmatikte basılı tutma, farede kısayol söylenir (TR + EN)', () => {
  const a = LI.indexOf("function(){S.olay('copy_fb')"), son = LI.indexOf('khYukselt(st.kh)}', a);
  const govde = LI.slice(a, son + 'khYukselt(st.kh)}'.length);
  for (const [kaba, en, bek] of [[true, false, /Metne basılı tut, açılan menüden Kopyala’yı seç\.$/], [true, true, /Press and hold the text, then choose Copy from the menu\.$/], [false, false, /Ctrl\+C/], [false, true, /Ctrl\+C/]]) {
    let m = '', o = null; const notlar = [], ta = { select() {} };
    const c = { st: {}, S: { olay() {} }, duzenBasla() {}, $: () => ta, not: (x) => { notlar.push(x); }, toastAc: (x) => { o = x; m = x.metin; return { kapat() {} }; }, khYukselt() {}, T: (t, e) => (en ? e : t), window: { matchMedia: (q) => ({ matches: q === '(pointer:coarse)' && kaba }) } };
    vm.createContext(c);
    vm.runInContext(kes('function kabaIsaret(', '\n') + ';(' + govde + ')()', c);
    assert.match(m, bek);
    assert.deepEqual(notlar, [''], 'metnin altındaki not satırına yazılmaz (uzun metinde ekran dışı)');
    assert.equal(o.tur, 'hata', 'kalıcı toast'); assert.equal(o.odakGeri, ta); assert.ok(c.st.kh, 'düzenleme bitince kapatılacak');
    if (kaba) assert.ok(!/Ctrl|⌘/.test(m));
  }
});
test('DZ-17: kopyalama uyarısı düzenleme bitince kapanır; uzun alan toast yüzünden kaydırılmaz', () => {
  const x = duzenOrtam(); x.c.duzenBasla(); let n = 0; x.st.kh = { kapat() { n++; } };
  x.c.duzenBitir(true); assert.equal(n, 1); assert.equal(x.st.kh, null);
  x.c.duzenBasla(); x.c.duzenVazgec(); assert.equal(n, 1, 'ikinci kez kapatılmaz');
  const k = []; const c = { d: { querySelector: () => ({ querySelector: () => ({}), getBoundingClientRect: () => ({ top: 700, height: 80, left: 0, right: 390 }) }) }, window: { scrollBy: (a, b) => k.push(b) } };
  vm.createContext(c); vm.runInContext(kes('function gorunurTut(', '\nfunction toastAc(') , c);
  for (const tagName of ['TEXTAREA', 'BUTTON']) { const a = { tagName, isConnected: true, getBoundingClientRect: () => ({ top: 100, bottom: 1900, left: 0, right: 390 }) }; c.d.activeElement = a; c.gorunurTut(a); }
  assert.deepEqual(k, [1212], 'yalnız düğme kaydırılır');
});
test('DZ-17: uyarı Vazgeç ve Bitti’yi örtecekse çubuğun üstüne kalkar, örtmüyorsa yerinde kalır', () => {
  const kos = (ust, alt) => { let v = null, sinif = null; const el = { offsetHeight: 56, closest: () => ({ getBoundingClientRect: () => ({ bottom: 784 }) }), style: { setProperty: (k, x) => { v = [k, x]; } }, classList: { add: (x) => { sinif = x; } } };
    const c = { $: () => ({ getBoundingClientRect: () => ({ top: ust, bottom: alt }) }) }; vm.createContext(c); vm.runInContext(kes('function khYukselt(', '/* sekme adı'), c); c.khYukselt(null); c.khYukselt({ el }); return [v, sinif]; };
  assert.deepEqual(kos(746, 784), [['--li-kh', '46px'], 'li-kh'], '1280, uzun metin');
  assert.deepEqual(kos(792, 850), [null, null], 'çubuk altta'); assert.deepEqual(kos(-300, -260), [null, null], 'çubuk ekranın üstünde kaldı');
  assert.match(CSS_LI, /\.ck-toast\.li-kh\{margin-block-end:var\(--li-kh,0px\)\}/);
});
test('DZ-13: düzenlerken araç çubuğu çerez bandının üstünde kalır (yapışkan konumu tek kural verir)', () => {
  assert.match(CSS_LI, /@media \(min-width:861px\)\{\s*#li-arac\{position:sticky;bottom:calc\(var\(--g2\) \+ var\(--cerez-h,0px\)\)/);
  assert.ok(!/li-duzen[^{}]*#li-arac\{/.test(CSS_LI), 'düzenleme durumu konumu, serbest çubuğu ya da yazdırmayı ezmez');
});

/* ---- metin araçları ---- */
function aracOrtam(o = {}) {
  const st = { ds: [{ angle: 'hikaye', text: 'Uzun metin' }], i: 0, mesgul: false, duzen: false, tids: [11], sunucu: ['Uzun metin'], tonlar: ['samimi'], rfI: null, rfNo: 0, ek: [null, null, null] };
  const bek = [], kutu = [], toast = [], kayit = [], duyuru = [];
  const c = { st, d: { activeElement: {} }, T: (a, e) => (o.en ? e : a), ACI: { hikaye: 1 }, SAF: { rfDurum: () => ({ tur: 'hata', kod: 503, tekrar: true }) }, localStorage: { getItem: () => '' },
    metin: () => st.ds[st.i].text, kilitAl: () => null, aracYaz() {}, kutuBos() {}, not() {}, donSimge() {}, kopruYenile() {}, rfBitti: () => 'bitti', RMESAJ: { shorten: ['s'], lengthen: ['u'], tone: ['t'] },
    refineHata: () => 'Yoğunluk var, 1 dakika sonra dene.', kutuYaz: (x) => kutu.push(x), geriSun: (n, a, m) => toast.push(m), kalici: () => kayit.push(st.ds[0].text), govdeYaz() {}, olcuYaz() {}, sekmeYaz() {}, tonYaz() {},
    duzenBitir() {}, gSifir() {}, geriHepsiKapat() {}, ekYaz() {}, ek: { nesil: 0 }, ekKalici() {}, ekKaliciHepsi() {}, anlik: (n) => ({ text: st.ds[n].text, tid: st.tids[n], sunucu: st.sunucu[n] }),
    S: { D: { anon: 'a' }, dil: () => 'tr', durum: (m) => duyuru.push(m), refine: () => new Promise((ok, hata) => bek.push({ ok, hata })) } };
  vm.createContext(c);
  const satir = (b) => { const i = LI.indexOf(b); assert.ok(i > -1, b); return LI.slice(i, LI.indexOf('\n', i)).replace(/,\s*$/, ''); };
  const tem = satir('temizle:function()').replace(/^temizle:/, ''), tas = satir('taslakId:function(ids,tek)').replace(/^taslakId:/, '');
  vm.runInContext(kes('function arMesgul(', '/* B4-5: Ton menüsü kit açılırı') + `\nvar temizle=${tem};var taslakId=${tas};`, c);
  return { c, st, bek, kutu, toast, kayit, duyuru };
}
const dugme = () => oge({ removeAttribute(k) { delete this.ozellik[k]; } });

test('DZ-10: hata kutusunun başlığı hangi işin olmadığını söyler; alt cümle, kod ve "Yeniden dene" aynı', async () => {
  const B = { shorten: ['Kısaltılamadı', 'Couldn’t shorten'], lengthen: ['Uzatılamadı', 'Couldn’t lengthen'], tone: ['Ton değiştirilemedi', 'Couldn’t change the tone'] };
  for (const en of [false, true]) for (const op of Object.keys(B)) {
    const x = aracOrtam({ en });
    x.c.refine(op, 'cesur', dugme()); x.bek[0].hata({ kod: 'llm_busy' }); await bekle(); await bekle();
    assert.equal(x.kutu.length, 1);
    assert.equal(x.kutu[0].baslik, B[op][en ? 1 : 0]);
    assert.equal(x.kutu[0].metin, 'Yoğunluk var, 1 dakika sonra dene.');
    assert.equal(x.kutu[0].kod, 503);
    assert.equal(x.duyuru.at(-1), B[op][en ? 1 : 0] + '. Yoğunluk var, 1 dakika sonra dene.', 'ekran okuyucu da hangi işin olmadığını duyar');
    assert.equal(x.kutu[0].eylem.yazi, en ? 'Try again' : 'Yeniden dene');
  }
});

test('Temizle süren metin aracını bırakır: geç yanıt (başarı, boş, hata) hiçbir şey yazmaz, düğme meşgul kalmaz', async () => {
  for (const bitir of [(b) => b.ok({ text: 'Kısa' }), (b) => b.ok({ text: '' }), (b) => b.hata({ kod: 'llm_busy' })]) {
    const x = aracOrtam(), b = dugme();
    x.c.refine('shorten', null, b);
    assert.equal(b.getAttribute('aria-busy'), 'true');
    x.c.temizle();
    assert.equal(x.st.mesgul, false); assert.equal(x.st.rfI, null); assert.equal(b.getAttribute('aria-busy'), null);
    // "Geri al" ile dönen taslak: geç kimlik de yazılmaz
    assert.equal(x.c.taslakId([99], true), 11);
    bitir(x.bek[0]); await bekle(); await bekle();
    assert.equal(x.st.ds[0].text, 'Uzun metin'); assert.deepEqual(x.st.tids, [11]);
    assert.deepEqual([x.kutu.length, x.toast.length, x.kayit.length], [0, 0, 0]);
  }
});

test('bırakılan isteğin geç yanıtı, sonra başlatılan yeni aracın sonucunu bozmaz; yeni üretim de aracı bırakır', async () => {
  const x = aracOrtam();
  x.c.refine('shorten', null, dugme()); x.c.temizle();
  x.c.refine('lengthen', null, dugme());
  x.bek[0].ok({ text: 'eski' }); await bekle(); await bekle();
  assert.equal(x.st.ds[0].text, 'Uzun metin'); assert.equal(x.st.mesgul, true, 'yeni iş sürüyor');
  x.bek[1].ok({ text: 'yeni sonuç' }); await bekle(); await bekle();
  assert.equal(x.st.ds[0].text, 'yeni sonuç'); assert.equal(x.toast.length, 1);
  // araç hata verirse, araya yazılmış yabancı kimlik geri alınır
  const y = aracOrtam(); y.c.refine('shorten', null, dugme()); y.st.tids[0] = 99; y.bek[0].hata({}); await bekle(); await bekle();
  assert.deepEqual(y.st.tids, [11]);
  assert.match(LI.slice(LI.indexOf('goster:function(')), /^[\s\S]{0,1500}?st\.tids=\[\];rfIptal\(\);/);
});
