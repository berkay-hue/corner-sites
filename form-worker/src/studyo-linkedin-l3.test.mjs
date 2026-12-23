// 23.12 LinkedIn gönderisi L3 — tek duyuru + Geri al toast'u + düzenleme izi (liux YOL §1 L3, §2.2, §2.3).
// B4-6/B6-1/C7-4/A3-4: aynı olay için tek canlı bölge (not() + S.durum ikilisi yok); Kopyala etiketi 2,4 sn "Kopyalandı ✓" + tek ck.toast;
// C2-3 hızlı paylaşımda uyarı varsa S.durum tekrar çağrılmaz; B4-4 refine başarısında ck.toast "Geri al", geri al sekme başına (st.onceki[i]),
// kalıcı #li-geri yok; B3-2 elle düzenlemede Bitti/Esc ile metin değiştiyse "Değişiklik kaydedildi · Geri al"; B2-7 metni değişen sekmede
// kalem işareti + sr " · düzenlendi"; N2(b) seçili sekme sunucudaki taslaktan farklıysa "Kuyrukta planla" altında tek satır.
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
  const toastlar = [], duyuru = [], secilen = [], kalici = [];
  const ck = { toast: (x) => { const api = { x, kapali: false, kapat() { api.kapali = true; } }; toastlar.push(api); return api; } };
  const ta = { value: '', hidden: true, focus() {} }, gv = { hidden: false }, dz = { lastChild: { textContent: 'Düzenle' } };
  const metinler = o.metinler || ['Hikâye metni', 'Liste metni', 'Görüş metni'];
  const st = { ds: metinler.map((t, i) => ({ angle: ['hikaye', 'liste', 'gorus'][i], text: t })), i: 0, acik: false, duzen: false,
    onceki: [], gt: [], ilk: metinler.slice(), sunucu: metinler.slice(), rfI: null, dzOnce: null, tids: [9101, 9102, 9103], tonlar: [], ek: [null, null, null] };
  const kaydir = [];
  const c = {
    window: { ck: o.kitYok ? null : ck }, st, T: (a, b) => (o.en ? b : a),
    d: { body: {}, activeElement: o.odak ? { scrollIntoView: (x) => kaydir.push(x) } : null },
    $: (s) => ({ '#li-duzen': ta, '#li-govde': gv, '#li-duzenle': dz }[s] || null),
    metin: () => (st.ds[st.i] ? st.ds[st.i].text : ''),
    sec: (n) => { st.i = n; secilen.push(n); }, sekmeYaz() {}, govdeYaz() {}, olcuYaz() {}, tonYaz() {}, ekKaliciHepsi: () => kalici.push(1),
    S: { durum: (m) => duyuru.push(m), toast: (m) => duyuru.push('eski-toast:' + m), planlaYaz() {} },
  };
  vm.createContext(c);
  vm.runInContext(L3_BLOK, c);
  return { c, st, ta, dz, toastlar, duyuru, secilen, kalici, kaydir };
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

test('B4-4: geri al sekme başına — Kısalt → başka sekme → Geri al: doğru sekme geri döner ve seçilir; öteki sekmenin anlığı ayrı', () => {
  const { c, st, toastlar, secilen, kalici } = ortam();
  c.geriSun(0, c.anlik(0), 'Kısaltıldı.', null); st.ds[0].text = 'kısa 0';
  st.i = 1;
  c.geriSun(1, c.anlik(1), 'Uzatıldı.', null); st.ds[1].text = 'uzun 1';
  assert.equal(toastlar.length, 2);
  assert.equal(toastlar[0].kapali, false, 'başka sekmenin toast\'u açık kalır');
  toastlar[0].x.eylemFn();
  assert.equal(st.ds[0].text, 'Hikâye metni');
  assert.deepEqual(secilen, [0], 'geri alınan sekme ekrana gelir');
  assert.equal(st.ds[1].text, 'uzun 1', 'öteki sekmeye dokunulmaz');
  assert.ok(st.onceki[1], 'öteki sekmenin geri alı duruyor');
  assert.equal(kalici.length, 1, 'medya başvurusu eski kimliğe göre yeniden yazılır');
  // sec() artık geri al anlığını silmez
  assert.ok(!/st\.onceki=null/.test(govde(LI, 'function sec(')));
  assert.ok(!/geriYaz/.test(LI), 'kalıcı düğme yazıcısı kalmadı');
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
  assert.match(LI, /temizle:function\(\)\{gSifir\(\);geriHepsiKapat\(\);/);
});

test('B3-2: elle düzenleme Bitti/Esc ile metni değiştirdiyse "Değişiklik kaydedildi" + Geri al özgün metni döndürür; değişmediyse ya da sessiz bitişte toast yok', () => {
  for (const en of [false, true]) {
    const { c, st, ta, dz, toastlar } = ortam({ en });
    c.duzenBasla();
    assert.equal(st.duzen, true);
    assert.equal(dz.lastChild.textContent, en ? 'Done' : 'Bitti');
    ta.value = 'Hikâye metni ve ek cümle';
    c.duzenBitir(true);
    assert.equal(st.ds[0].text, 'Hikâye metni ve ek cümle');
    assert.equal(toastlar.length, 1);
    assert.equal(toastlar[0].x.metin, en ? 'Change saved.' : 'Değişiklik kaydedildi.');
    assert.equal(toastlar[0].x.eylem, en ? 'Undo' : 'Geri al');
    assert.equal(toastlar[0].x.odakGeri, dz, 'odak Düzenle düğmesine döner');
    toastlar[0].x.eylemFn();
    assert.equal(st.ds[0].text, 'Hikâye metni');
    // değişmeden Bitti
    c.duzenBasla(); ta.value = st.ds[0].text; c.duzenBitir(true);
    assert.equal(toastlar.length, 1);
    // başka bir eylemin bitirmesi (bildir yok): metin yazılır, toast yok
    c.duzenBasla(); ta.value = 'sessiz'; c.duzenBitir();
    assert.equal(st.ds[0].text, 'sessiz');
    assert.equal(toastlar.length, 1);
  }
  // Bitti ve Esc bildirerek bitirir; Esc kit Esc zincirine geçmez (önce düzenleme kapanır)
  assert.match(LI, /\$\('#li-duzenle'\)\.addEventListener\('click',function\(\)\{if\(st\.duzen\)duzenBitir\(true\);else duzenBasla\(\)\}\);/);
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
  assert.match(r, /var n=st\.i,once=anlik\(n\);st\.rfI=n;/);
  assert.match(r, /st\.ds\[n\]\.text=r\.text;if\(op==='tone'\)st\.tonlar\[n\]=ton;/);
  assert.match(r, /if\(st\.tids\[n\]!==once\.tid\)st\.sunucu\[n\]=r\.text;/);
  assert.match(r, /geriSun\(n,once,RMESAJ\[op\]\[1\],btn\);/);
  assert.ok(!/not\(RMESAJ|İstersen geri alabilirsin/.test(r), 'refine başarısında #cubuk-not yazılmaz');
  assert.match(LI, /taslakId:function\(ids,tek\)\{var n=tek&&st\.rfI!=null\?st\.rfI:st\.i;if\(tek\)st\.tids\[n\]=ids\[0\];/);
  assert.match(LI, /st\.ilk=st\.ds\.map\(function\(x\)\{return x\.text\}\);st\.sunucu=st\.ilk\.slice\(\);/);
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
  assert.match(k, /toastAc\(\{metin:T\('Kopyalandı\. LinkedIn’de yeni gönderiye yapıştır\.','Copied\. Paste it into a new LinkedIn post\.'\),tur:'basari'\}\);/);
  assert.match(k, /b\.liZ=setTimeout\(function\(\)\{sp\.textContent=T\('Kopyala','Copy'\)\},2400\)/);
  assert.equal((k.match(/toastAc\(/g) || []).length, 1);
  assert.ok(!/S\.toast\(/.test(k));
  assert.ok(!/not\(T\('Kopyalandı/.test(k), '#cubuk-not yazılmaz');
  // yedek yol (pano izni yok): yalnız görünür not, tek bölge
  assert.match(k, /function\(\)\{S\.olay\('copy_fb'\);duzenBasla\(\);var ta=\$\('#li-duzen'\);ta\.select\(\);not\(T\('Otomatik kopyalanamadı/);
  // toast açılınca odaktaki öğe toast'un altında kalmaz (kit scroll-padding'i --ck-toast-pay ile büyütür; nearest yalnız gerekirse kaydırır)
  const o2 = ortam({ odak: true }); o2.c.toastAc({ metin: 'x' });
  assert.equal(JSON.stringify(o2.kaydir), '[{"block":"nearest"}]');
  assert.match(govde(LI, 'function refine('), /if\(btn&&btn\.focus\)btn\.focus\(\);\n    geriSun\(/, 'odak toast açılmadan önce düğmede');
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

test('kanca: bilgi + Geri al toast\'ta; kabuğun aynı olay duyurusu (ckDuyur) tıklama sonunda iptal edilir; #cubuk-not yazılmaz', () => {
  const k = LI.slice(LI.indexOf('kancaUygula:function(k)'), LI.indexOf('basla:kur'));
  assert.match(k, /geriSun\(st\.i,once,T\('İlk satır değişti; puan ilk metne göredir\.','First line replaced; the score is for the original text\.'\),null\);/);
  assert.match(k, /var D=window\.ckDuyur;if\(D&&typeof D\.iptal==='function'\)Promise\.resolve\(\)\.then\(function\(\)\{D\.iptal\(\)\}\);/);
  assert.ok(!/not\(/.test(k));
  // kabuk değişmedi: durum() yine çağırıyor, iptal kitin ortak bölgesinin API'si
  assert.ok(oku('assets/studyo-kabuk.js').includes("if(ok)durum(T('İlk satır değişti; puan ilk metne göredir. İstersen geri alabilirsin.'"));
  assert.ok(oku('assets/ust-hesap.js').includes('duyur.iptal=function(){'));
});

test('B4-4: kalıcı #li-geri düğmesi TR ve EN sayfada yok; JS ona dokunmuyor', () => {
  for (const [ad, s] of SAYFA) assert.ok(!s.includes('id="li-geri"'), ad);
  assert.ok(!LI.includes("'#li-geri'") && !LI.includes('$(\'#li-geri\')'));
});

test('C2-3: hızlı paylaşımda uyarı varsa görünür çıktı (role=status) tek duyuru; S.durum yalnız uyarısız dalda', () => {
  const g = govde(YY, 'function bitti(');
  assert.match(g, /if\(uyari\)ciktiYaz\(\[uyari\],'uyari'\);else S\.durum\(m\);/);
  assert.ok(!/S\.durum\(m\+/.test(YY));
});

test('N2(b): "Kuyrukta planla"nın hemen ardında tek satır; yalnız seçili sekme sunucudakinden farklıysa ve bağlantı varken; aria-describedby', () => {
  assert.match(YY, /var kqNot=el\('p','ipucu li-yy-kuyruk-not',T\('Elle yaptığın değişiklikler kuyruğa gitmez; önce Kopyala\.','Your manual edits don’t go to the queue; copy the text first\.'\)\);kqNot\.id=on\+'kuyruk-not';kqNot\.hidden=true;/);
  assert.match(YY, /ey\.appendChild\(kq\);ey\.appendChild\(kqNot\);ey\.appendChild\(gb\);kart\.appendChild\(ey\);/);
  const y = govde(YY, 'function yenile(');
  assert.match(y, /var fk=!kq\.hidden&&!!\(k\.farkli&&k\.farkli\(\)\);kqNot\.hidden=!fk;if\(fk\)kq\.setAttribute\('aria-describedby',kqNot\.id\);else kq\.removeAttribute\('aria-describedby'\);/);
  assert.match(LI, /farkli:function\(\)\{return sunucudanFarkli\(st\.i\)\}/);
  // yerleşim: dar ekranda DOM sırası (düğmenin altında); genişte iki düğme yan yana, not altta sağa yaslı (order yok)
  const l3 = CSS.slice(CSS.indexOf('L3 · Tek duyuru'));
  assert.match(l3, /\.li-yayin \.li-yy-kuyruk-not\{flex:1 1 100%;margin:0;color:var\(--ink2\)\}/);
  assert.match(l3, /@media \(min-width:769px\)\{[^@]*grid-template-areas:"kq gb" "not not"/);
  assert.ok(!/\border\s*:/.test(l3));
  assert.ok(!/accent/.test(l3), 'L3 kurallarında amber yok');
});

test('L3 ?v: studyo-linkedin.css f20, .js f25, -yayin.js f7 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    for (const [d, v] of [['studyo-linkedin.css', 'f20'], ['studyo-linkedin.js', 'f25'], ['studyo-linkedin-yayin.js', 'f7']]) {
      const hepsi = s.match(new RegExp(d.replace(/[.-]/g, '\\$&') + '\\?v=[a-z0-9]+', 'g')) || [];
      assert.deepEqual(hepsi, [d + '?v=' + v], ad + ' ' + d);
    }
  }
});
