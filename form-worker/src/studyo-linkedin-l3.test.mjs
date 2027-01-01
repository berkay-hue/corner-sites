// 23.12 LinkedIn gönderisi L3 — tek duyuru + Geri al toast'u + düzenleme izi (liux YOL §1 L3, §2.2, §2.3).
// B4-6/B6-1/C7-4/A3-4: aynı olay için tek canlı bölge (not() + S.durum ikilisi yok); Kopyala etiketi 2,4 sn "Kopyalandı ✓" + tek ck.toast;
// C2-3 hızlı paylaşımda uyarı varsa S.durum tekrar çağrılmaz; B4-4 refine başarısında ck.toast "Geri al", geri al sekme başına (st.onceki[i]),
// kalıcı #li-geri yok; B3-2 elle düzenlemede Bitti/Esc ile metin değiştiyse "Değişikliğin … uygulandı · Geri al"; B2-7 metni değişen sekmede
// kalem işareti + sr " · düzenlendi"; N2(b) seçili sekme sunucudaki taslaktan farklıysa "Kuyrukta planla" altında tek satır.
// İnceleme: aynı anda tek Geri al toast'u (sekme adıyla), odak çalınmaz, toast odaklı öğeyi örtmez, kancada Geri al tek bölge.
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
const L3_BLOK = LI.slice(LI.indexOf('/* ---- L3: tek duyuru'), LI.indexOf('/* refine: üretim hakkı düşmez'));

/* ---------- DOM'suz çalıştırma: gerçek L3 bloğu (geri al + düzenleme), sahte kit toast'u ile ---------- */
function ortam(o = {}) {
  const toastlar = [], duyuru = [], secilen = [], kalici = [], sonKayit = [];
  const ck = { toast: (x) => { const api = { x, kapali: false, kapat() { api.kapali = true; } }; toastlar.push(api); return api; } };
  const ta = { value: '', hidden: true, focus() {} }, gv = { hidden: false }, dz = { lastChild: { textContent: 'Düzenle' } };
  const metinler = o.metinler || ['Hikâye metni', 'Liste metni', 'Görüş metni'];
  const st = { ds: metinler.map((t, i) => ({ angle: ['hikaye', 'liste', 'gorus'][i], text: t })), i: 0, acik: false, duzen: false,
    onceki: [], gt: [], ilk: metinler.slice(), sunucu: metinler.slice(), rfI: null, rfNo: 0, dzOnce: null, tids: [9101, 9102, 9103], tonlar: [], ek: [null, null, null] };
  const kaydir = [];
  const bolge = { getBoundingClientRect: () => ({ top: 720, left: 16, right: 374, height: 64 }), querySelector: () => (o.toastYok ? null : {}) };
  const odak = o.odak ? { isConnected: true, getBoundingClientRect: () => o.odak } : null;
  const c = {
    window: { ck: o.kitYok ? null : ck, requestAnimationFrame: (f) => f(), scrollBy: (x, y) => kaydir.push(y) }, st, T: (a, b) => (o.en ? b : a),
    ACI: o.en ? { hikaye: 'Story', liste: 'List', gorus: 'Opinion' } : { hikaye: 'Hikâye', liste: 'Liste', gorus: 'Görüş' },
    d: { body: {}, activeElement: odak, querySelector: (q) => (q === '.ck-toast-bolge' ? bolge : null) },
    $: (s) => ({ '#li-duzen': ta, '#li-govde': gv, '#li-duzenle': dz }[s] || null),
    metin: () => (st.ds[st.i] ? st.ds[st.i].text : ''),
    sec: (n) => { st.i = n; secilen.push(n); }, sekmeYaz() {}, govdeYaz() {}, olcuYaz() {}, uzunAdYaz() {}, tonYaz() {}, ekKaliciHepsi: () => kalici.push(1),
    S: { durum: (m) => duyuru.push(m), toast: (m) => duyuru.push('eski-toast:' + m), planlaYaz() {}, sonMetin: (n, t) => sonKayit.push(n) /* L14 N2(a) */ },
  };
  vm.createContext(c);
  vm.runInContext(L3_BLOK, c);
  return { c, st, ta, dz, toastlar, duyuru, secilen, kalici, kaydir, sonKayit };
}

test('B4-4: geriSun kit toast açar (başarı, eylem "Geri al", odak dönüşü); Geri al metni, tonu, kimliği ve sunucu metnini geri koyar; tek duyuru', () => {
  for (const en of [false, true]) {
    const { c, st, toastlar, duyuru } = ortam({ en });
    const once = c.anlik(0);
    st.ds[0].text = 'Kısa metin'; st.tonlar[0] = 'cesur'; st.tids[0] = 9111; st.sunucu[0] = 'Kısa metin';
    const odak = { focus() {} };
    c.geriSun(0, once, en ? 'Shortened.' : 'Kısaltıldı.', odak);
    assert.equal(toastlar.length, 1);
    const t = toastlar[0].x;
    assert.equal(t.metin, en ? 'Shortened.' : 'Kısaltıldı.');
    assert.equal(t.tur, 'basari');
    assert.equal(t.eylem, en ? 'Undo' : 'Geri al');
    assert.equal(t.odakGeri, odak);
    assert.equal(typeof t.eylemFn, 'function');
    assert.equal(duyuru.length, 0, 'toast kendisi duyurur; S.durum yazılmaz');
    t.eylemFn();
    assert.deepEqual([st.ds[0].text, st.tonlar[0], st.tids[0], st.sunucu[0]], ['Hikâye metni', undefined, 9101, 'Hikâye metni']);
    assert.equal(st.onceki[0], null);
    assert.deepEqual(duyuru, [en ? 'Undone.' : 'Geri alındı.'], 'geri al bir kez duyurulur');
    t.eylemFn();
    assert.equal(duyuru.length, 1, 'ikinci tıklama etkisiz');
  }
});

test('B4-4: geri al sekmeye bağlı — Kısalt → başka sekme → Geri al: doğru sekme geri döner ve seçilir; öteki sekmeye dokunulmaz', () => {
  const { c, st, toastlar, secilen, kalici, sonKayit } = ortam();
  c.geriSun(0, c.anlik(0), 'Hikâye taslağı kısaltıldı.', null); st.ds[0].text = 'kısa 0'; st.tids[0] = 9111;
  st.i = 1; st.ds[1].text = 'elle 1';
  assert.equal(toastlar[0].kapali, false, 'sekme değişince toast açık kalır');
  toastlar[0].x.eylemFn();
  assert.equal(st.ds[0].text, 'Hikâye metni');
  assert.equal(st.tids[0], 9101);
  assert.deepEqual(secilen, [0], 'geri alınan sekme ekrana gelir');
  assert.equal(st.ds[1].text, 'elle 1', 'öteki sekmeye dokunulmaz');
  assert.equal(kalici.length, 1, 'kimlik değişti: medya başvurusu eski kimliğe göre yeniden yazılır');
  assert.deepEqual(sonKayit, [0], 'L14 N2(a): geri alınan metin son kayda da yazılır');
  // sec() artık geri al anlığını silmez
  assert.ok(!/st\.onceki=null/.test(govde(LI, 'function sec(')));
  assert.ok(!/geriYaz/.test(LI), 'kalıcı düğme yazıcısı kalmadı');
});

test('inceleme #3: aynı anda tek Geri al toast\'u — başka sekmedeki yeni iş öncekini kapatır ve onun anlığını düşürür (üst üste binmez)', () => {
  const { c, st, toastlar } = ortam();
  c.geriSun(0, c.anlik(0), 'Hikâye taslağı kısaltıldı.', null); st.ds[0].text = 'kısa 0';
  st.i = 1;
  c.geriSun(1, c.anlik(1), 'Liste taslağı uzatıldı.', null); st.ds[1].text = 'uzun 1';
  st.i = 2;
  c.geriSun(2, c.anlik(2), 'Görüş taslağı kısaltıldı.', null); st.ds[2].text = 'kısa 2';
  assert.deepEqual(toastlar.map((t) => t.kapali), [true, true, false], 'yalnız son toast açık');
  assert.deepEqual([st.onceki[0], st.onceki[1]], [null, null]);
  toastlar[0].x.eylemFn();
  assert.equal(st.ds[0].text, 'kısa 0', 'kapanan toast geri almaz');
  toastlar[2].x.eylemFn();
  assert.equal(st.ds[2].text, 'Görüş metni');
  assert.equal(st.gt.filter(Boolean).length, 0);
});

test('inceleme #3: Geri al toast\'u sekmenin adını söyler (TR + EN); açı adı yoksa kısa metin', () => {
  const r = LI.slice(LI.indexOf('var RMESAJ={'), LI.indexOf('/* Faz 11 C4'));
  for (const en of [false, true]) {
    const ACI = en ? { hikaye: 'Story', liste: 'List', gorus: 'Opinion' } : { hikaye: 'Hikâye', liste: 'Liste', gorus: 'Görüş' };
    const st = { ds: [{ angle: 'hikaye' }, { angle: 'liste' }, { angle: 'gorus' }, { angle: 'x' }] };
    const c = { st, ACI, T: (a, b) => (en ? b : a) };
    vm.createContext(c);
    vm.runInContext(govde(LI, 'function sekmeAd(') + '\n' + r, c);
    assert.equal(c.rfBitti('shorten', 0), en ? 'Story draft shortened.' : 'Hikâye taslağı kısaltıldı.');
    assert.equal(c.rfBitti('lengthen', 1), en ? 'List draft lengthened.' : 'Liste taslağı uzatıldı.');
    assert.equal(c.rfBitti('tone', 2), en ? 'Tone changed on the Opinion draft.' : 'Görüş taslağının tonu değişti.');
    assert.equal(c.rfBitti('shorten', 3), en ? 'Shortened.' : 'Kısaltıldı.');
  }
});

test('B4-4: aynı sekmede yeni iş eski toast\'u kapatır, eski toast\'un Geri al\'ı etkisizdir; yeni sonuç/Temizle tüm toast\'ları kapatır', () => {
  const { c, st, toastlar, duyuru } = ortam();
  c.geriSun(0, c.anlik(0), 'Kısaltıldı.', null); st.ds[0].text = 'kısa';
  c.geriSun(0, c.anlik(0), 'Ton değişti.', null); st.ds[0].text = 'cesur';
  assert.equal(toastlar[0].kapali, true);
  toastlar[0].x.eylemFn();
  assert.equal(st.ds[0].text, 'cesur', 'bayat toast geri almaz');
  assert.equal(duyuru.length, 0);
  toastlar[1].x.eylemFn();
  assert.equal(st.ds[0].text, 'kısa', 'yalnız bir adım geri');
  c.geriSun(2, c.anlik(2), 'Uzatıldı.', null);
  c.geriHepsiKapat();
  assert.equal(toastlar[2].kapali, true);
  assert.deepEqual([st.onceki.length, st.gt.length], [0, 0]);
  assert.match(LI, /goster:function\(r,q,o\)\{[\s\S]*?st\.i=0;st\.acik=false;geriHepsiKapat\(\);/);
  assert.match(LI, /temizle:function\(\)\{rfIptal\(\);if\(st\.duzen\)duzenBitir\(\);gSifir\(\);geriHepsiKapat\(\);/); // L14: açık düzenleme önce kayda işlenir
});

test('B3-2: elle düzenleme Bitti/Esc ile metni değiştirdiyse "Değişikliğin … uygulandı" + Geri al özgün metni döndürür; değişmediyse ya da sessiz bitişte toast yok', () => {
  for (const en of [false, true]) {
    const { c, st, ta, dz, toastlar, kalici } = ortam({ en });
    c.duzenBasla();
    assert.equal(st.duzen, true);
    assert.equal(dz.lastChild.textContent, en ? 'Done' : 'Bitti');
    ta.value = 'Hikâye metni ve ek cümle';
    c.duzenBitir(true);
    assert.equal(st.ds[0].text, 'Hikâye metni ve ek cümle');
    assert.equal(toastlar.length, 1);
    assert.equal(toastlar[0].x.metin, en ? 'Your change was applied to the Story draft.' : 'Değişikliğin Hikâye taslağına uygulandı.');
    assert.equal(toastlar[0].x.eylem, en ? 'Undo' : 'Geri al');
    assert.equal(toastlar[0].x.odakGeri, dz, 'odak Düzenle düğmesine döner');
    toastlar[0].x.eylemFn();
    assert.equal(st.ds[0].text, 'Hikâye metni');
    assert.equal(kalici.length, 0, 'kimlik değişmedi: medya/kayıt satırı yeniden yazılmaz');
    // değişmeden Bitti
    c.duzenBasla(); ta.value = st.ds[0].text; c.duzenBitir(true);
    assert.equal(toastlar.length, 1);
    // başka bir eylemin bitirmesi (bildir yok): metin yazılır, toast yok
    c.duzenBasla(); ta.value = 'sessiz'; c.duzenBitir();
    assert.equal(st.ds[0].text, 'sessiz');
    assert.equal(toastlar.length, 1);
  }
  // Bitti ve Esc bildirerek bitirir; Esc kit Esc zincirine geçmez (önce düzenleme kapanır)
  assert.match(LI, /\$\('#li-duzenle'\)\.addEventListener\('click',function\(\)\{if\(st\.duzen\)duzenBitir\(true\);else if\(this\.getAttribute\('aria-disabled'\)!=='true'\)duzenBasla\(\)\}\);/);
  assert.ok(!LI.includes('Değişiklik kaydedildi'), 'kaydedildi denmez (elle değişiklik yenilemede ve kuyrukta kalmaz)');
  assert.match(LI, /if\(e\.key==='Escape'\)\{e\.preventDefault\(\);e\.stopPropagation\(\);duzenBitir\(true\);\$\('#li-duzenle'\)\.focus\(\)\}/);
  // öteki çağıranlar sessiz bitirir
  assert.equal((LI.match(/duzenBitir\(true\)/g) || []).length, 2);
});

test('B2-7 / N2: düzenlendi = üretimdeki metinden farklı; kuyruk farkı = sunucudaki metinden farklı (refine kimlikliyse sunucu metni güncellenir)', () => {
  const { c, st } = ortam();
  assert.equal(c.duzenlendiMi(0), false);
  assert.equal(c.sunucudanFarkli(0), false);
  st.ds[0].text = 'elle';
  assert.equal(c.duzenlendiMi(0), true);
  assert.equal(c.sunucudanFarkli(0), true);
  st.sunucu[0] = 'elle';
  assert.equal(c.duzenlendiMi(0), true, 'refine edilen sekme de işaretli');
  assert.equal(c.sunucudanFarkli(0), false, 'kimlikli refine sunucuya yazıldı: kuyruk notu yok');
  st.ilk = []; st.sunucu = [];
  assert.equal(c.duzenlendiMi(0), false, 'üretim bilgisi yoksa işaret yok');
  assert.equal(c.sunucudanFarkli(0), false);
  // refine: sonuç isteğin başladığı sekmeye; sunucu metni yalnız yeni kimlik geldiyse
  const r = govde(LI, 'function refine(');
  assert.match(r, /var n=st\.i,once=anlik\(n\),no=\+\+st\.rfNo;st\.rfI=n;/);
  assert.match(r, /st\.ds\[n\]\.text=r\.text;if\(op==='tone'\)st\.tonlar\[n\]=ton;/);
  assert.match(r, /if\(st\.tids\[n\]!==once\.tid\)st\.sunucu\[n\]=r\.text;/);
  assert.match(r, /geriSun\(n,once,rfBitti\(op,n\),btn\);/);
  assert.ok(!/not\(RMESAJ|İstersen geri alabilirsin/.test(r), 'refine başarısında #cubuk-not yazılmaz');
  assert.match(LI, /taslakId:function\(ids,tek\)\{var n=tek&&st\.rfI!=null\?st\.rfI:st\.i;\/\*[^*]*\*\/if\(tek&&st\.rfI==null\)return st\.tids\[st\.i\];if\(tek\)st\.tids\[n\]=ids\[0\];/);
  // L14 N2(a): geri getirilen kayıtta elle değişen sekmenin sunucu metni (x.sunucu) korunur
  assert.match(LI, /st\.ilk=st\.ds\.map\(function\(x,n\)\{var y=r\.drafts\[n\];return o&&o\.geri&&y&&typeof y\.sunucu==='string'\?y\.sunucu:x\.text\}\);st\.sunucu=st\.ilk\.slice\(\);/);
});

test('B2-7: sekmede kalem işareti (aria-hidden svg) + sr " · düzenlendi" (TR) / " · edited" (EN); ek noktasından ayrı', () => {
  class E {
    constructor(t) { this.tagName = t; this.childNodes = []; this.attrs = {}; this.cls = new Set(); this.on = {}; const s = this; this.classList = { add: (c) => s.cls.add(c) }; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    appendChild(c) { this.childNodes.push(c); return c; }
    addEventListener(t, f) { this.on[t] = f; }
    set textContent(v) { this.childNodes = []; this.t = v; }
    get textContent() { return (this.t || '') + this.childNodes.map((c) => c.textContent || '').join(''); }
  }
  for (const en of [false, true]) {
    const kap = new E('div'), panel = new E('div');
    const st = { ds: [{ angle: 'hikaye', text: 'a!' }, { angle: 'liste', text: 'b' }], i: 0, ilk: ['a', 'b'], ek: [null, 'x'] };
    const c = { st, T: (a, b) => (en ? b : a), ACI: { hikaye: en ? 'Story' : 'Hikâye', liste: en ? 'List' : 'Liste' },
      el: (t, cls, x) => { const e = new E(t); if (cls) e.cls.add(cls); if (x != null) e.t = x; return e; },
      d: { createElementNS: (ns, t) => new E(t) }, $: (s) => (s === '#sekmeler' ? kap : panel), sec() {} };
    vm.createContext(c);
    vm.runInContext([govde(LI, 'function svgDoldur('), govde(LI, 'function duzenlendiMi('), LI.match(/var KALEM=\[[^\n]*\];/)[0], govde(LI, 'function sekmeYaz0(')].join('\n'), c);
    c.sekmeYaz0();
    const [b0, b1] = kap.childNodes;
    const svg = b0.childNodes.find((x) => x.tagName === 'svg');
    assert.ok(svg, 'düzenlenen sekmede simge');
    assert.equal(svg.attrs['aria-hidden'], 'true');
    assert.equal(svg.attrs.class, 'ikon ikon-k li-dz-ikon');
    assert.equal(b0.textContent, en ? 'Story · edited' : 'Hikâye · düzenlendi');
    assert.ok(!b1.childNodes.some((x) => x.tagName === 'svg'), 'düzenlenmeyen sekmede simge yok');
    assert.equal(b1.textContent, en ? 'List · media attached' : 'Liste · medya ekli');
    assert.ok(b1.cls.has('li-ek-isaret'));
  }
  assert.match(CSS, /#sekmeler \[role="tab"\] \.li-dz-ikon\{display:inline-block;margin-left:var\(--s1b\);vertical-align:middle\}/);
  // metin değişen her yolda sekme yeniden yazılır
  assert.match(govde(LI, 'function duzenBitir('), /olcuYaz\(\);sekmeYaz\(\);/);
  assert.match(govde(LI, 'function refine('), /sekmeYaz\(\);\n/);
  assert.match(LI, /kancaUygula:function\(k\)\{[\s\S]*?olcuYaz\(\);sekmeYaz\(\);/);
});

test('B6-1: Kopyala — etiket 2,4 sn "Kopyalandı ✓" (✓ aria-hidden), tek ck.toast; #cubuk-not ve eski S.toast yazılmaz', () => {
  const k = LI.slice(LI.indexOf("$('#li-kopya').addEventListener('click'"), LI.indexOf("$('#li-duzenle').addEventListener"));
  assert.match(k, /ok=el\('span','li-kopya-ok',' ✓'\);ok\.setAttribute\('aria-hidden','true'\);sp\.textContent=T\('Kopyalandı','Copied'\);sp\.appendChild\(ok\);/);
  assert.match(k, /if\(st\.kt&&st\.kt\.kapat\)st\.kt\.kapat\(\);st\.kt=toastAc\(\{metin:T\('Kopyalandı\. LinkedIn’de yeni gönderiye yapıştır\.','Copied\. Paste it into a new LinkedIn post\.'\),tur:'basari'\}\);/, 'art arda basınca önceki Kopyala toast\'u kapanır');
  assert.match(k, /b\.liZ=setTimeout\(function\(\)\{sp\.textContent=T\('Kopyala','Copy'\)\},2400\)/);
  assert.equal((k.match(/toastAc\(/g) || []).length, 2, 'biri başarı, biri yedek yol');
  assert.ok(!/S\.toast\(/.test(k));
  assert.ok(!/not\(T\('Kopyalandı/.test(k), '#cubuk-not yazılmaz');
  // yedek yol (pano izni yok): yalnız kalıcı toast (li2ux5: not satırı uzun metinde ekran dışındaydı)
  assert.match(k, /function\(\)\{S\.olay\('copy_fb'\);duzenBasla\(\);var ta=\$\('#li-duzen'\);ta\.select\(\);not\(''\);\s*\/\*[^*]*\*\/\s*st\.kh=toastAc\(\{metin:kabaIsaret\(\)\?T\('Otomatik kopyalanamadı\. Metne basılı tut[^)]*\):T\('Otomatik kopyalanamadı/);
  // inceleme #2: toast açılınca odaktaki öğe toast'un altına girdiyse sayfa fark + 12 px kaydırılır (toast bölgesinin kutusuna göre, iki kare sonra)
  const o2 = ortam({ odak: { top: 728, bottom: 772, left: 16, right: 120 } }); o2.c.toastAc({ metin: 'x' });
  assert.deepEqual(o2.kaydir, [64], 'Düzenle 728–772, toast 720: 772+12-720');
  const o3 = ortam({ odak: { top: 600, bottom: 640, left: 16, right: 120 } }); o3.c.toastAc({ metin: 'x' });
  assert.deepEqual(o3.kaydir, [], 'örtmüyorsa kaydırma yok');
  const o4 = ortam({ odak: { top: 728, bottom: 772, left: 400, right: 500 } }); o4.c.toastAc({ metin: 'x' });
  assert.deepEqual(o4.kaydir, [], 'yatayda çakışmıyorsa (genişte sağ alt toast) kaydırma yok');
  const o5 = ortam({ odak: { top: 728, bottom: 772, left: 16, right: 120 }, toastYok: true }); o5.c.toastAc({ metin: 'x' });
  assert.deepEqual(o5.kaydir, [], 'görünür toast yoksa kaydırma yok');
  assert.match(govde(LI, 'function toastAc('), /rAF\(function\(\)\{rAF\(function\(\)\{if\(a&&a!==d\.body\)gorunurTut\(a\);paylasTut\(\)\}\)\}\)/, 'kit --ck-toast-pay ve yerleşim bittikten sonra ölçülür');
  // inceleme #1: odak yalnız kaybolduysa ve sonuç seçili sekmedeyse düğmeye döner (başka sekmede yazan kullanıcının odağı çalınmaz)
  assert.match(govde(LI, 'function refine('), /var ak=d\.activeElement;if\(n===st\.i&&btn&&btn\.focus&&\(!ak\|\|ak===d\.body\|\|!ak\.isConnected\)\)btn\.focus\(\);\n    geriSun\(/);
  assert.ok(!/if\(btn&&btn\.focus\)btn\.focus\(\);\n    geriSun/.test(LI));
  // kit yoksa eski #toast'a düşer (tek bölge)
  const { c, duyuru } = ortam({ kitYok: true });
  assert.equal(c.toastAc({ metin: 'x' }), null);
  assert.deepEqual(duyuru, ['eski-toast:x']);
});

test('tek duyuru: li.js\'te görünür not (role=status) ile S.durum aynı olayda yazılmaz; S.durum ile S.toast birlikte çağrılmaz', () => {
  assert.deepEqual(LI.match(/\bnot\((?!'')[^;]*\);S\.durum\(/g), null);
  assert.deepEqual(LI.match(/mkNot\((?!'')[^;]*\);S\.durum\(/g), null);
  assert.deepEqual(LI.match(/S\.durum\([^;]*\);S\.toast\(/g), null);
  // C7-4: ek ekleme / kaldırma / indirme yalnız görünür not
  assert.match(govde(LI, 'function ekBagla('), /not\(m,'ok'\);return true;/);
  assert.match(govde(LI, 'function ekKaldir('), /not\(m,'ok'\);\n\}/);
  // gizlilik/saklama cümlesi aynen (Berkay kararı)
  assert.ok(govde(LI, 'function ekBagla(').includes("' gönderiye eklendi. Dosya bu tarayıcıda durur; LinkedIn’e sen eklersin.'"));
});

test('A3-4: Kendi medyan seçiminde kalıcı yeşil not yok (S.durum bir kez); uyarı varsa yalnız görünür not; üretimde "üç taslağa eklendi" notu yok', () => {
  const g = govde(LI, 'function mkSec(');
  assert.match(g, /if\(tur==='uyari'\)mkNot\(m,tur\);else\{mkNot\(''\);S\.durum\(m\)\}/);
  assert.ok(!LI.includes('Seçili medya üç taslağa da eklendi.'));
  // kaldırma: görünür not tek duyuru
  assert.match(govde(LI, 'function mkKaldir('), /mkNot\(m,'ok'\);\n/);
});

test('kanca: bilgi + Geri al toast\'ta (odak kanca düğmesine döner); kabuğun aynı olay duyurusu yalnız kibar bölgede düşürülür; #cubuk-not yazılmaz', () => {
  const k = LI.slice(LI.indexOf('kancaUygula:function(k)'), LI.indexOf('basla:kur'));
  assert.match(k, /var od=d\.activeElement&&d\.activeElement!==d\.body\?d\.activeElement:null;\n    geriSun\(st\.i,once,T\('İlk satır değişti; puan ilk metne göredir\.','First line replaced; the score is for the original text\.'\),od\);/);
  assert.match(k, /var D=window\.ckDuyur;if\(typeof D==='function'\)Promise\.resolve\(\)\.then\(function\(\)\{D\(''\)\}\);/);
  assert.ok(!/iptal\(/.test(k), 'acil bölgeyi de boşaltan iptal() kullanılmaz');
  assert.ok(!/not\(/.test(k));
  // kabuk değişmedi: durum() yine çağırıyor; ckDuyur('') bekleyen kibar yazımı düşürüp yalnız onu boşaltır
  assert.ok(oku('assets/studyo-kabuk.js').includes("if(ok)durum(T('İlk satır değişti; puan ilk metne göredir. İstersen geri alabilirsin.'"));
  assert.ok(oku('assets/ust-hesap.js').includes("birak(id);W[id]=null;\n  p.textContent='';if(!m)return;"));
  assert.ok(oku('assets/ust-hesap.js').includes("function birak(id){if(Z[id]){clearTimeout(Z[id]);Z[id]=0}"), 'bekleyen kibar yazım düşer (kaux3 inceleme 1: bölgenin gözcüsü de)');
});

test('inceleme #4: kimlik değişmeyen geri alda (kanca, elle düzenleme) S.planlaYaz çağrılmaz — hakem kutusu yeniden çizilmez, tek duyuru', () => {
  for (const en of [false, true]) {
    const { c, st, toastlar, duyuru } = ortam({ en });
    let planla = 0; c.S.planlaYaz = () => { planla++; };
    c.geriSun(0, c.anlik(0), 'kanca', null); st.ds[0].text = 'Yeni kanca\nHikâye metni';
    toastlar[0].x.eylemFn();
    assert.equal(st.ds[0].text, 'Hikâye metni');
    assert.equal(planla, 0);
    assert.deepEqual(duyuru, [en ? 'Undone.' : 'Geri alındı.']);
    // refine gibi kimlik değiştiyse kayıt satırı eski kimliğe döner
    c.geriSun(0, c.anlik(0), 'kısa', null); st.ds[0].text = 'kısa'; st.tids[0] = 9199;
    toastlar[1].x.eylemFn();
    assert.equal(st.tids[0], 9101);
    assert.equal(planla, 1);
  }
});

test('inceleme #8: bu sekmede Kısalt/Uzat/Ton sürerken Düzenle aria-disabled (nedeni araç satırı); sonuçta açık düzenleme sessizce kapanır', () => {
  const a = govde(LI, 'function aracYaz(');
  assert.match(a, /var dz=\$\('#li-duzenle'\),dk=!!st\.mesgul&&st\.rfI===st\.i;\n  if\(dz\)\{if\(dk\)dz\.setAttribute\('aria-disabled','true'\);else dz\.removeAttribute\('aria-disabled'\);dby\(dz,'li-arac-not',dk\)\}/);
  assert.match(govde(LI, 'function refine('), /var n=st\.i,once=anlik\(n\),no=\+\+st\.rfNo;st\.rfI=n;\n  kutuBos\(\);not\(''\);arMesgul\(true,btn,op\);/, 'rfI kilitten önce yazılır');
  assert.match(govde(LI, 'function refine('), /if\(st\.duzen&&n===st\.i\)duzenBitir\(\);\n    st\.ds\[n\]\.text=r\.text;/);
});

test('B4-4: kalıcı #li-geri düğmesi TR ve EN sayfada yok; JS ona dokunmuyor', () => {
  for (const [ad, s] of SAYFA) assert.ok(!s.includes('id="li-geri"'), ad);
  assert.ok(!LI.includes("'#li-geri'") && !LI.includes('$(\'#li-geri\')'));
});

test('C2-3: hızlı paylaşımda tek duyuru; uyarı varsa ana bilgiyle aynı S.durum çağrısında (L4: uyarı görünür olarak bilgi kutusunda adım)', () => {
  const g = govde(YY, 'function bitti(');
  assert.match(g, /S\.durum\(uyari\?m\+' '\+uyari:m\);/, 'inceleme #5: ana bilgi uyarıyla aynı bölgede okunur');
  assert.equal((g.match(/S\.durum\(/g) || []).length, 1);
  assert.ok(!/ciktiYaz\(/.test(g), 'ayrı görünür uyarı kutusu yok');
});

test('N2(b): kuyruk notu (L5: "Diğer ⋯" menüsünde) "Yayın kuyruğunda aç"ın hemen ardında tek satır; yalnız seçili sekme sunucudakinden farklıysa ve bağlantı varken; aria-describedby', () => {
  assert.match(YY, /var kqNot=el\('p','ipucu li-yy-kuyruk-not',T\('Kuyruk kayıtlı taslağı açar; buradaki değişiklikler oraya gitmez\. Önce Kopyala\.','The queue opens the saved draft; changes made here don’t carry over\. Copy first\.'\)\);kqNot\.id=on\+'kuyruk-not';kqNot\.hidden=true;/);
  assert.match(YY, /dli\.appendChild\(kq\);dl\.appendChild\(dli\);dp\.appendChild\(dl\);/);
  assert.match(YY, /dp\.appendChild\(kqNot\);dm\.appendChild\(dp\);/, 'not menüde, öğenin hemen ardında');
  const y = govde(YY, 'function kuyrukYaz(');
  assert.match(y, /var fk=!!kh&&!!\(k\.farkli&&k\.farkli\(\)\);kqNot\.hidden=!fk;if\(fk\)kq\.setAttribute\('aria-describedby',kqNot\.id\);else kq\.removeAttribute\('aria-describedby'\);/);
  assert.match(govde(YY, 'function yenile('), /kuyrukYaz\(\);/);
  assert.match(LI, /farkli:function\(\)\{return sunucudanFarkli\(st\.i\)\}/);
  const l3 = CSS.slice(CSS.indexOf('L3 · Tek duyuru'), CSS.indexOf('/* ================= tas3 · Sahne önde'));
  assert.match(l3, /\.li-yayin \.li-yy-kuyruk-not\{margin:0;padding:var\(--s1\) var\(--s2b\) var\(--s2\);color:var\(--ink2\)\}/);
  assert.ok(!/grid-template-areas:"kq gb"/.test(CSS), 'iki düğmeli ayak ızgarası kalktı (L5 C1-3)');
  assert.ok(!/\border\s*:/.test(l3));
  assert.ok(!/accent/.test(l3), 'L3 kurallarında amber yok');
  assert.ok(!/CSS order/.test(YY), 'eskimiş yorum kalmadı');
});

test('L3+L4+L5 ?v: studyo-linkedin.css f64, .js f59, -yayin.js f30 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f77'], ['studyo-linkedin.js', 'f73'], ['studyo-linkedin-yayin.js', 'f36']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});
