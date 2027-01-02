// SMC AI Video AX10 (YOL av2ux "AX10 [A] Düzenleyicinin üst alanı ve sekme şeridinin sabitliği", 23.12):
// A 2.4 + S-1 — sayfa açıklaması .st-bas'tan kalktı, aynı metin başlangıç formunun ilk satırı (şerit AI Video ve Viral Pro'da aynı y'de);
// A 7.1 (a, c) — "AI Video düzenleyici" kartı yerine önizlemenin üstünde tek satır araç çubuğu, hak çipi kalır;
// A 7.2 — araç çubuğu başlığı film adı (tek satır, üç nokta, title), gizli h2 ekran okuyucu için;
// A 7.3 — "Yeni oluştur" nötr btn-cizgi, ≤560'ta "Yeni oluştur" + "Taslaklar" tek "Diğer" ck-acilir menüsünde;
// L11 eşi — seçili kart/çip/basılı düğme nötr (--sel-mark + --ck-surface-3), forced-colors oran simgesi HighlightText.
// aivideo.js f75, aivideo.css f54 (inceleme turunda bir kez daha artırıldı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* ---- küçük DOM taklidi (yalnız bu dosya) ---- */
class Dugum {
  constructor(ad) { Object.assign(this, { tagName: ad.toUpperCase(), children: [], className: '', id: '', _yazi: '', attrs: {}, dinle: {}, hidden: false, type: '', parentNode: null }); }
  appendChild(c) { this.children.push(c); c.parentNode = this; return c; }
  get firstChild() { return this.children[0] || null; }
  get classList() { const d = this; return { add: (s) => { d.className = (d.className + ' ' + s).trim(); } }; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  olay(t) { (this.dinle[t] || []).forEach((f) => f.call(this, {})); }
  get textContent() { return this._yazi + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._yazi = String(v); this.children = []; }
  hepsi(f, o = []) { this.children.forEach((c) => { if (f(c)) o.push(c); c.hepsi(f, o); }); return o; }
}
const belge = { createElement: (ad) => new Dugum(ad) };

const KOK = '../../sites/app.socialmediacorner.co/';
const oku = (p) => readFileSync(new URL(KOK + p, import.meta.url), 'utf8');
const JS = oku('assets/aivideo.js'), CSS = oku('assets/aivideo.css');
const TR = oku('ai-video.html'), EN = oku('en/ai-video.html');
const sinifli = (k, s) => k.hepsi((x) => (' ' + x.className + ' ').includes(' ' + s + ' '));
function islev(ad) { const i = JS.indexOf('function ' + ad + '('); assert.ok(i >= 0, ad); let d = 0, j = JS.indexOf('{', i); for (; j < JS.length; j++) { if (JS[j] === '{') d++; else if (JS[j] === '}' && --d === 0) break; } return JS.slice(i, j + 1); }
const yardim = "var d=document;function el(a,s,y){var e=d.createElement(a);if(s)e.className=s;if(y!=null)e.textContent=y;return e}function dugme(y,s,f){var b=el('button','btn '+(s||'btn-cizgi'),y);b.type='button';if(f)b.addEventListener('click',f);return b}var n=0;function uid(o){return 'av-'+o+'-'+(++n)}";
const AX = CSS.slice(CSS.indexOf('/* ---------- AX10 (YOL av2ux'));
const ACIKLAMA_TR = 'Ne anlatan bir video istediğini yaz, istersen istemini AI ile geliştir; AI videoyu sahne sahne oluşturur, sen önizlemede düzenlersin. Video hakkın yalnız Video oluştur’a basınca düşer.';
const ACIKLAMA_EN = 'Describe the video you want, optionally let AI improve your prompt; AI builds it scene by scene and you edit it in the preview. Your video allowance is used only when you press Create video.';

test('ön koşul: aivideo.js satır sınırı (aivideo-f13-2a: 889) ve sözdizimi geçerli', () => {
  const n = JS.split('\n').length - (JS.endsWith('\n') ? 1 : 0);
  assert.ok(n <= 889, 'satır sınırı: ' + n); // AX10 net artış yasağı yalnız o adımın kuralıydı (796 kaldı); kalıcı sınır f13-2a
  assert.doesNotThrow(() => new Function(JS));
  assert.ok(AX.length > 500 && CSS.trimEnd().endsWith(AX.trimEnd()), 'AX10 CSS bölümü dosya sonunda');
});

test('A 2.4 + S-1: .st-bas yalnız h1 (TR + EN); açıklama metni aynen başlangıç formunun ilk satırında, eski Viral Pro gizleme kuralı silindi', () => {
  for (const [ad, H] of [['tr', TR], ['en', EN]]) {
    assert.ok(H.includes('<div class="st-bas"><div><h1 id="h-aivideo" tabindex="-1">AI Video</h1></div></div>'), ad);
    assert.ok(!H.includes(ACIKLAMA_TR) && !H.includes(ACIKLAMA_EN), ad + ': açıklama HTML\'de yok');
    assert.ok(H.includes('<noscript><p class="not not-uyari">'), ad + ': noscript notu yerinde');
  }
  const b = islev('baslangic');
  const tanim = "f.appendChild(el('p','av-yazi av-tanim',T('" + ACIKLAMA_TR + "','" + ACIKLAMA_EN + "')));";
  assert.ok(b.includes("var f=el('form','av-form');f.noValidate=true;") && b.includes(tanim), 'metin aynen (TR ’ ile), EN aynı');
  assert.ok(b.indexOf(tanim) < b.indexOf('f.appendChild(konuK)') && b.indexOf(tanim) === b.indexOf('f.appendChild('), 'formun ilk çocuğu');
  assert.equal(JS.split(tanim).length - 1, 1, 'yalnız başlangıç formunda (düzenleyici, taslaklar, hata ekranında yok)');
  for (const f of ['function duzenleyici(', 'function taslaklar(', 'function yuklenemedi(']) assert.ok(!islev(f.slice(9, -1)).includes('av-tanim'), f);
  assert.ok(!CSS.includes('.st-bas p'), 'Viral Pro gizleme kuralı gereksizleşti');
  assert.match(AX, /\.av-tanim\{max-width:64ch;text-wrap:pretty\}/);
  /* iskelet de aynı sırada: ilk satır açıklama */
  assert.ok(islev('iskelet').includes("['metin ck-iskelet--w80','metin ck-iskelet--w40','metin av-isk-alan',"));
});

test('A 7.1 + 7.2: düzenleyici üstü kart değil araç çubuğu; görünür başlık film adı (title tam ad), h2 "AI Video düzenleyici" yalnız ekran okuyucuda; hak çipi kalır', () => {
  const z = islev('duzenleyici');
  assert.ok(z.includes("var ust=bolum('av-duz-b',T('AI Video düzenleyici','AI Video editor'));ust.className='av-ust';ust.firstChild.classList.add('ck-gizli');"));
  assert.ok(z.includes("var ua=el('p','av-ust-ad');ua.tabIndex=-1;function uaYaz(){ua.textContent=P.film.baslik;ua.title=P.film.baslik}uaYaz();ust.appendChild(ua);"));
  assert.ok(z.includes('dp.yenile();bayat();uaYaz();clearTimeout(zKalite)'), 'başlık değişince (degisti) yansıma tazelenir');
  assert.ok(z.includes("a.appendChild(ust);if(w.ck&&typeof w.ck.baslat==='function')w.ck.baslat(ust);"), 'kit menüyü bağlar');
  assert.ok(!z.includes("'av-ust')") && !/bolum\('av-duz-b'[^;]*'av-ust'\)/.test(z), 'ck-kart av-kart sınıfı yok');
  /* bolum() çıktısı küçük DOM'da: section.av-ust > h2.av-baslik.ck-gizli (id av-duz-b, odak için tabindex -1) */
  const r = new Function('document', yardim + "function T(a,b){return a}" + islev('bolum') + ";var ust=bolum('av-duz-b',T('AI Video düzenleyici','AI Video editor'));ust.className='av-ust';ust.firstChild.classList.add('ck-gizli');return ust")(belge);
  assert.equal(r.tagName, 'SECTION'); assert.equal(r.className, 'av-ust'); assert.equal(r.getAttribute('aria-labelledby'), 'av-duz-b');
  assert.equal(r.firstChild.className, 'av-baslik ck-gizli'); assert.equal(r.firstChild.textContent, 'AI Video düzenleyici');
  assert.ok(islev('goster').includes("h.classList.contains('ck-gizli'))h=alan.querySelector('.av-ust-ad')||d.getElementById('h-aivideo')||h"), 'gizli başlık yerine görünür film adı (yoksa h1) odaklanır');
  assert.ok(z.includes("var ua=el('p','av-ust-ad');ua.tabIndex=-1;"), 'film adı programla odaklanabilir (inceleme 2)');
  /* hak çipi studyoKur'da yerinde (ZAYIF §5: kaldırılmadı); "Sınırsız · yönetici" göstergesi aynen */
  assert.ok(islev('studyoKur').includes("cip=el('p','av-cip')") && islev('cipYaz').includes("T(' · Sınırsız · yönetici',' · Unlimited · admin')"));
  /* CSS: tek satır, üç nokta; notlar/10-10 kutusu tam satır; araç çubuğu ile önizleme arası 8 px */
  assert.match(AX, /\.av-ust\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s2\) var\(--s3\);min-width:0\}/);
  assert.match(AX, /\.av-ust-ad\{flex:1 1 12rem;min-width:0;margin:0;overflow:hidden;color:var\(--ink\);font:var\(--t-16-k\);text-overflow:ellipsis;white-space:nowrap\}/);
  assert.match(AX, /\.av-ust>:not\(\.av-baslik\):not\(\.av-ust-ad\):not\(\.av-ust-eylem\)\{flex:1 1 100%\}/);
  assert.match(AX, /\.av-alan:has\(>\.av-ust\)\{row-gap:var\(--s2\)\}/);
  assert.ok(!/\.av-ust\{grid-template-columns/.test(CSS) && !CSS.includes('.av-ust>.av-baslik{grid-column'), 'eski kart ızgarası kuralları silindi');
  assert.ok(JS.includes("alan.querySelector('.av-ust > .av-eylem')"), 'otoNot yedeği aynı eylem satırını bulur');
});

test('A 7.3: "Yeni oluştur" nötr btn-cizgi (amber yok); ≤560\'ta iki ikincil tek "Diğer" kit ck-acilir menüsünde', () => {
  const z = islev('duzenleyici');
  assert.ok(z.includes("yo=T('Yeni oluştur','Create new'),ty=T('Projeler','Projects');ustE.appendChild(dugme(yo,'btn-cizgi btn-kucuk av-yeni av-ust-genis',yeniOlustur));ustE.appendChild(dugme(ty,'btn-cizgi btn-kucuk av-ust-genis',taslaklar));"));
  assert.ok(z.includes('ustE.appendChild(ustDiger([[yo,yeniOlustur],[ty,taslaklar]]));'));
  assert.ok(!/\.av-yeni[^{]*\{[^}]*(--accent|--av-isaret)/.test(CSS), 'Yeni oluştur amber çerçeve/yazı/zemin taşımaz');
  assert.ok(!/(--accent|--av-isaret|--ck-brand)/.test(AX.replace(/\/\*[\s\S]*?\*\//g, '')), 'AX10 kuralları vurgu rengi kullanmaz');
  assert.match(AX, /@media \(max-width:560px\)\{\n  \.av-ust \.av-ust-genis\{display:none\}\n  \.av-ust-diger\{display:block\}\n\}/);
  assert.match(AX, /\.av-ust-diger\{display:none\}/);
  assert.match(AX, /\.av-ust-diger-ac\[aria-expanded="true"\] \.av-ust-diger-ok\{transform:rotate\(180deg\)\}/);
  assert.match(AX, /@media \(prefers-reduced-motion:reduce\)\{\.av-ust-diger-ok\{transition:none\}\}/);
  /* ustDiger küçük DOM'da: kit sözleşmesi (değersiz data-ck-acilir + data-ck-acilir-liste, aria-controls = panel id, panel gizli), öğeler ck-acilir__oge */
  const cagri = [];
  const AR = { ikon: (ad, s) => { const e = belge.createElement('svg'); e.className = s; e.ad = ad; return e; } };
  const mq = { matches: true, dinle: [], addEventListener(t, f) { if (t === 'change') this.dinle.push(f); }, removeEventListener(t, f) { this.dinle = this.dinle.filter((x) => x !== f); } };
  const w = { matchMedia: (q) => { assert.equal(q, '(max-width:560px)'); return mq; } };
  const ac = new Function('document', 'AR', 'f1', 'f2', 'w', yardim + "function T(a,b){return a}" + islev('ustDiger') + ";return ustDiger([['Yeni oluştur',f1],['Taslaklar',f2]])")(belge, AR, () => cagri.push('yeni'), () => cagri.push('taslak'), w);
  assert.equal(ac.className, 'ck-acilir av-ust-diger');
  const [dg, p] = ac.children;
  assert.equal(dg.tagName, 'BUTTON'); assert.equal(dg.type, 'button'); assert.equal(dg.className, 'btn btn-cizgi btn-kucuk av-ust-diger-ac');
  assert.equal(dg.textContent, 'Diğer', 'görünür ad = erişilebilir ad');
  assert.equal(dg.getAttribute('data-ck-acilir'), ''); assert.equal(dg.getAttribute('data-ck-acilir-liste'), '');
  assert.equal(dg.getAttribute('aria-expanded'), 'false'); assert.equal(dg.getAttribute('aria-controls'), p.id);
  assert.equal(dg.children[0].ad, 'asagi'); assert.equal(dg.children[0].className, 'av-ikon av-ust-diger-ok');
  assert.equal(p.className, 'ck-acilir__panel'); assert.equal(p.hidden, true); assert.match(p.id, /^av-ud-\d+$/);
  const og = sinifli(p, 'ck-acilir__oge');
  assert.deepEqual(og.map((x) => [x.tagName, x.type, x.className, x.textContent]), [['BUTTON', 'button', 'ck-acilir__oge', 'Yeni oluştur'], ['BUTTON', 'button', 'ck-acilir__oge', 'Taslaklar']]);
  assert.equal(p.children[0].className, 'ck-acilir__liste'); assert.deepEqual(p.children[0].children.map((x) => x.tagName), ['LI', 'LI']);
  og[0].olay('click'); og[1].olay('click'); assert.deepEqual(cagri, ['yeni', 'taslak'], 'menü öğeleri geniş düğmelerle aynı işi yapar');
  /* inceleme 7: açıkken ekran 560'tan genişlerse menü kapanır (kit: açık tetikleyiciye tıklama paneli kapatır); dar ekranda dokunulmaz; sayfadan çıkan düğüm dinleyiciyi bırakır */
  assert.equal(mq.dinle.length, 1); let tik = 0; dg.click = () => { tik++; }; dg.isConnected = true;
  dg.setAttribute('aria-expanded', 'true'); mq.dinle[0](); assert.equal(tik, 0, 'dar ekranda açık kalır');
  mq.matches = false; mq.dinle[0](); assert.equal(tik, 1, 'genişleyince kapanır');
  dg.setAttribute('aria-expanded', 'false'); mq.dinle[0](); assert.equal(tik, 1, 'kapalıyken dokunulmaz');
  dg.isConnected = false; mq.dinle[0](); assert.equal(mq.dinle.length, 0, 'düğüm kalkınca dinleyici kalkar');
  assert.ok(islev('ustDiger').includes("T('Diğer','More')"), 'EN More');
  /* tek amber: aivideo.js birincilleri değişmedi (giriş, Video oluştur, Dışa aktar) */
  assert.equal((JS.match(/setAttribute\('data-birincil',''\)/g) || []).length, 3);
});

test('L11 eşi: seçili kart/çip/basılı düğme nötr (--sel-mark kenar + iç çizgi, --ck-surface-3 zemin); seçili yıldız amber kalır; forced-colors oran simgesi görünür', () => {
  assert.match(CSS, /#aivideo-kok\{[^}]*--av-secili:var\(--sel-mark\);--av-secili-zemin:var\(--ck-surface-3\)\}/);
  for (const r of [
    '.av-parca>input:checked+.av-parca-etiket{border-color:var(--av-secili);background:var(--av-secili-zemin);box-shadow:inset 0 0 0 1px var(--av-secili)}',
    '.av-tarzlar .cip input:checked+label{border-color:var(--av-secili);background:var(--av-secili-zemin);color:var(--ink);box-shadow:inset 0 0 0 1px var(--av-secili);font-weight:inherit}',
    '.av-pcip input:checked+label{border-color:var(--av-secili);background:var(--av-secili-zemin);box-shadow:inset 0 0 0 1px var(--av-secili);font-weight:var(--w-600)}',
    '.av-oran-kartlar .cip input:checked+label::before{color:var(--av-secili)}',
    '.av-cubuk .av-cubuk-oynat[aria-pressed="true"]{background:var(--av-secili-zemin);border-color:var(--av-secili);box-shadow:inset 0 0 0 1px var(--av-secili)}',
    '.av-begen[aria-pressed="true"]{background:var(--av-secili-zemin);border-color:var(--av-secili);box-shadow:inset 0 0 0 1px var(--av-secili)}',
    '.av-puan-cip[aria-pressed="true"],.av-puan-oy[aria-pressed="true"]{background:var(--ck-surface-3);border-color:var(--sel-mark);color:var(--ink);box-shadow:inset 0 0 0 1px var(--sel-mark)}',
    '.av-turev-sec:has(input:checked){border-color:var(--av-secili,var(--sel-mark));background:var(--av-secili-zemin,var(--ck-surface-3));box-shadow:inset 0 0 0 1px var(--av-secili,var(--sel-mark))}',
  ]) assert.ok(CSS.includes(r), r);
  /* hiçbir seçili/basılı kural artık --av-isaret / --av-zemin-soft (form: amber, düzenleyici: palet tonu) kullanmaz */
  const kurallar = CSS.replace(/\/\*[\s\S]*?\*\//g, '').match(/[^{}]+\{[^{}]*\}/g) || [];
  const secili = kurallar.filter((k) => /(:checked|\[aria-pressed="true"\])/.test(k.split('{')[0]) && !/forced|\.av-puan-y/.test(k));
  assert.ok(secili.length >= 10);
  for (const k of secili) assert.ok(!/--av-isaret|--av-zemin-soft|--accent/.test(k), k.trim().slice(0, 90));
  assert.ok(CSS.includes('.av-puan-y[data-dolu="1"]{color:var(--accent-strong)}'), 'seçili yıldız amber (F13 kararı)');
  assert.ok(CSS.includes('.av-sekme[aria-selected="true"]{border-bottom-color:var(--av-isaret)'), 'seçili sekme işareti (kit §1.9 rol 2) aynen');
  /* forced-colors: değişkenler Highlight/Canvas'a döner; oran simgesi Highlight zeminde HighlightText */
  assert.ok(CSS.includes('#aivideo-kok,#aivideo-kok .av-duzen{--av-isaret:Highlight;--av-zemin-soft:Canvas;--av-secili:Highlight;--av-secili-zemin:Canvas}'));
  assert.ok(CSS.includes('.av-oran-kartlar .cip input:checked+label::before{color:HighlightText}') && !CSS.includes('.av-oran-kartlar .cip input:checked+label::before{color:Highlight}'));
  assert.ok(CSS.includes('.av-secici .cip input:checked+label{forced-color-adjust:none;border-color:Highlight;background:Highlight;color:HighlightText}'), 'simgenin zemini Highlight');
});

test('inceleme 1, 2, 4: B kancası araç çubuğunun altında tam satır (dar ekranda taşma yok); düzenleyici açılınca odak görünür film adında; müzik seçicinin açık hâli nötr', () => {
  const z = islev('duzenleyici');
  assert.ok(z.includes('ust.appendChild(ustE);if(kbd)ust.appendChild(kbd);'), 'kbd eylem kutusunda değil, .av-ust çocuğu');
  assert.ok(!z.includes('ustE.appendChild(kbd)'));
  assert.match(AX, /\.av-ust>\.av-ust-eylem\{flex:none;flex-wrap:nowrap;margin-inline-start:auto\}/, 'eylem kutusu yalnız iki küçük düğme / Diğer taşır');
  /* goster: gizli h2 varsa önce düzenleyicinin görünür film adı, o yoksa h1 */
  for (const [ua, beklenen] of [[true, 'ua'], [false, 'h1']]) {
    let odak = null;
    const h2 = { classList: { contains: (c) => c === 'ck-gizli' }, focus: () => { odak = 'h2'; } };
    const p = { focus: () => { odak = 'ua'; } };
    const alan = { textContent: '', querySelector: (q) => (q === 'h2' ? h2 : q === '.av-ust-ad' && ua ? p : null) };
    const d = { getElementById: (id) => (id === 'h-aivideo' ? { focus: () => { odak = 'h1'; } } : null) };
    new Function('d', 'alan', 'function kayitBosalt(){}function oynatDur(){}var AR={ornekKapat:function(){}},P=null,PY=null;' + islev('goster') + ';goster(function(){})')(d, alan);
    assert.equal(odak, beklenen);
  }
  assert.ok(CSS.includes('.av-muzik-ac[aria-expanded="true"]{border-color:var(--av-secili);box-shadow:inset 0 0 0 1px var(--av-secili)}'));
  assert.ok(!CSS.includes('.av-muzik-ac[aria-expanded="true"]{border-color:var(--av-isaret)}'));
});

test('?v: aivideo.js f75 ve aivideo.css f54 iki sayfada (TR + EN) tek; eski f74 / f73 / f53 / f52 yok', () => {
  for (const H of [TR, EN]) {
    assert.equal(H.split('<script src="/assets/aivideo.js?v=f104" defer></script>').length - 1, 1);
    assert.equal(H.split('<link rel="stylesheet" href="/assets/aivideo.css?v=f75">').length - 1, 1);
    for (const e of ['aivideo.js?v=f74"', 'aivideo.js?v=f73"', 'aivideo.css?v=f53"', 'aivideo.css?v=f52"']) assert.ok(!H.includes(e), e);
  }
});
