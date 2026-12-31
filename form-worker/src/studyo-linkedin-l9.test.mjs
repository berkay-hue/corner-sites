// 23.12 LinkedIn gönderisi L9 — Sonuç hiyerarşisi: tek birincil ve araç çubuğu (liux YOL §1 L9, ortak dil §2.1).
// B2-1 + B8-2: sonuç ve hata görünümünde form düğmesi ikincil (çizgi) görünür; sayfanın tek data-ck-birincil'i sonuçta "LinkedIn'de paylaş",
// hatada "Yeniden dene · 1 hak" (#uret btn-ink alır → panel.js tek birincil sırası onu atlar). Form düğmesinin metni kabukta, aynen (L14).
// B2-3: araç çubuğu tek aile (btn-cizgi btn-kucuk, --r-dugme): [Kopyala] [Düzenle] | [✦ Metni ayarla ▾] (Kısalt, Uzat, ayraç, Ton);
// data-op aynen, "Yeniden yaz" adı yok. B2-2b + C1-6: ≤860 (alt "Menü" çubuğu) araç çubuğu alt çubuğun üstüne yapışık, ≤768 "Paylaş ↓"
// kartın başlığına kaydırıp odaklar. B3-1: #li-duzen dinlenmede --edge, odakta yalnız kit halkası (studyo.css'e dokunulmaz).
// B8-1: #d-hata alt bölümü sütun; kod ayrı satır, istek no ilk 8 karakter + title + kopyala simge düğmesi.
// Değişmeyen: kabuk #uret mantığı ve metni, refine istemi, studyo.css, saklama/gizlilik cümleleri.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const LI = oku('assets/studyo-linkedin.js');
const YY = oku('assets/studyo-linkedin-yayin.js');
const CSS = oku('assets/studyo-linkedin.css');
const ST = oku('assets/studyo.css');
const PANEL = oku('assets/panel.js');
const KABUK = oku('assets/studyo-kabuk.js');
const TR = oku('index.html');
const EN = oku('en/index.html');
const SAYFA = [['TR', TR], ['EN', EN]];
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
const L9_CSS = KURAL_CSS.slice(KURAL_CSS.indexOf('#form .st-uret.btn-ink'));

const win = {};
vm.runInNewContext(LI, { window: win });
const SAF = win.SmcLiSaf;

function govde(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, bas);
  let d = 0, j = src.indexOf('{', i);
  for (; j < src.length; j++) { if (src[j] === '{') d++; else if (src[j] === '}' && --d === 0) break; }
  return src.slice(i, j + 1);
}
const arac = (s) => s.slice(s.indexOf('<div class="st-arac" id="li-arac"'), s.indexOf('<p class="ipucu li-arac-not"'));

/* ---------- küçük sahte DOM ---------- */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.attrs = {}; this.children = []; this.parentNode = null; this.hidden = false; this.t = ''; this.on = {}; this.cls = new Set(); this.gorunur = true;
    const s = this; this.classList = { add: (c) => s.cls.add(c), remove: (c) => s.cls.delete(c), contains: (c) => s.cls.has(c) }; }
  get className() { return [...this.cls].join(' '); }
  set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get id() { return this.attrs.id || ''; }
  set id(v) { this.attrs.id = String(v); }
  get title() { return this.attrs.title || ''; }
  set title(v) { this.attrs.title = String(v); }
  get textContent() { return this.t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.t = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  get firstElementChild() { return this.children[0] || null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
  hasAttribute(k) { return k in this.attrs; }
  removeAttribute(k) { delete this.attrs[k]; }
  appendChild(c) { c.parentNode = this; this.children.push(c); return c; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  click() { (this.on.click || []).forEach((f) => f({ target: this })); }
  focus() { E.odak = this; }
  contains(x) { for (let a = x; a; a = a.parentNode) if (a === this) return true; return false; }
  tum() { return this.children.flatMap((c) => [c, ...c.tum()]); }
  getClientRects() { return this.gorunur ? [{}] : []; }
  closest() { return null; }
}

/* ---------- B2-1 + B8-2: tek birincil ---------- */
test('B2-1/B8-2 SAF.formIkincil: sonuç ve hata görünümünde form düğmesi ikincil; boş, yükleniyor, duvar ve bilinmeyende birincil kalır', () => {
  for (const v of ['sonuc', 'hata']) assert.equal(SAF.formIkincil(v), true, v);
  for (const v of ['bos', 'yuk', 'duvar', '', null, undefined]) assert.equal(SAF.formIkincil(v), false, String(v));
});

function birincilOrtam(gorunum) {
  const p = new E('div'), u = new E('button'), cagri = [];
  // .st-onizle içindeki [data-birincil]: yayın kartı "LinkedIn'de paylaş" ve #hata-tekrar (görünürlük gorunum'a göre)
  const paylas = new E('button'), tekrar = new E('button');
  paylas.setAttribute('data-birincil', ''); tekrar.setAttribute('data-birincil', '');
  p.setAttribute('data-gorunum', gorunum); u.className = 'st-uret'; u.id = 'uret';
  const yerlestir = () => { const v = p.getAttribute('data-gorunum'); paylas.gorunur = v === 'sonuc'; tekrar.gorunur = v === 'hata'; };
  const c = { SAF, window: { smcBirincil: () => { cagri.push(u.className); } }, $: (s) => ({ '.st-onizle': p, '#uret': u }[s] || null),
    $$: (s, k) => { assert.equal(s, '[data-birincil]'); assert.equal(k, p); yerlestir(); return [paylas, tekrar]; } };
  vm.createContext(c);
  vm.runInContext(govde(LI, 'function birincilYaz('), c);
  return { c, p, u, cagri, paylas, tekrar };
}
test('B2-1/B8-2 birincilYaz: görünüme göre #uret btn-ink alır/bırakır ve panel.js işaretleyicisi hemen yeniden çalışır (metin ve öteki öznitelikler aynen)', () => {
  const t = birincilOrtam('sonuc');
  t.u.setAttribute('aria-describedby', 'st-form-alt'); t.u.textContent = 'LinkedIn taslağı yaz';
  t.c.birincilYaz();
  assert.ok(t.u.classList.contains('btn-ink') && t.u.classList.contains('st-uret'));
  assert.deepEqual(t.cagri, ['st-uret btn-ink']);
  t.c.birincilYaz();
  assert.deepEqual(t.cagri, ['st-uret btn-ink'], 'değişiklik yoksa yeniden işaretleme yok (panel.js kendi gözlemcisiyle izler)');
  t.p.setAttribute('data-gorunum', 'hata'); t.c.birincilYaz();
  assert.ok(t.u.classList.contains('btn-ink'));
  for (const v of ['yuk', 'bos', 'duvar']) { t.p.setAttribute('data-gorunum', v); t.c.birincilYaz(); assert.equal(t.u.className, 'st-uret', v); }
  assert.equal(t.u.textContent, 'LinkedIn taslağı yaz');
  assert.equal(t.u.getAttribute('aria-describedby'), 'st-form-alt');
  // gözlemci: .st-onizle alt ağacı (kabuk goster data-gorunum yazar; yayın kartı kurulur, gizlenir, pasif/meşgul olur) + ilk durum
  const k = govde(LI, 'function l9Kur(');
  assert.match(k, /new MO\(birincilYaz\)\.observe\(p,\{subtree:true,childList:true,attributes:true,attributeFilter:\['data-gorunum','hidden','disabled','aria-disabled','aria-busy'\]\}\)/);
  assert.match(k, /birincilYaz\(\);hataKodYaz\(\)/);
  assert.match(govde(LI, 'function kur('), /ekKur\(\);mkKur\(\);l9Kur\(\);/);
  assert.match(KABUK, /var p=\$\('\.st-onizle'\);if\(p\)p\.setAttribute\('data-gorunum',v\);/, 'kabuk görünümü .st-onizle data-gorunum ile yazar (aynen)');
});

test('B2-1 (inceleme): yerine geçecek birincil yoksa (paylaş 3000 aşımı / L6 özetinde pasif, kart yok) #uret btn-ink almaz, birincil kalır; meşgul paylaş aday', () => {
  const t = birincilOrtam('sonuc');
  t.paylas.setAttribute('aria-disabled', 'true');
  t.c.birincilYaz();
  assert.equal(t.u.className, 'st-uret', 'pasif paylaş: form düğmesi birincil (sayfa birincilsiz kalmaz)');
  assert.deepEqual(t.cagri, []);
  t.paylas.setAttribute('aria-busy', 'true'); t.c.birincilYaz();
  assert.ok(t.u.classList.contains('btn-ink'), 'yayın sürerken (aria-busy) paylaş birincil kalır, amber form düğmesine sıçramaz');
  t.paylas.removeAttribute('aria-busy'); t.c.birincilYaz();
  assert.equal(t.u.className, 'st-uret', 'pasifleşince geri döner');
  assert.deepEqual(t.cagri, ['st-uret btn-ink', 'st-uret']);
  t.paylas.removeAttribute('aria-disabled'); t.paylas.closest = (s) => (/\[hidden\]/.test(s) ? t.p : null); t.c.birincilYaz();
  assert.equal(t.u.className, 'st-uret', 'kart gizli: aday değil');
  // SAF.adayMi panel.js aday kuralının btn-ink dışı kısmıyla aynı seçicileri kullanır
  const aday = govde(PANEL, 'function aday(x){');
  for (const sec of ['dialog,[role="dialog"],[role="alertdialog"],[hidden],[aria-hidden="true"],[inert]', '.cms-kilitli,.ck-kilitli,fieldset[disabled]', "(x.disabled||x.getAttribute('aria-disabled')==='true')&&x.getAttribute('aria-busy')!=='true'", 'x.getClientRects().length>0']) {
    assert.ok(aday.includes(sec), 'panel.js: ' + sec);
    assert.ok(govde(LI, 'function adayMi(x){').includes(sec), 'adayMi: ' + sec);
  }
});

/* panel.js'in gerçek tek birincil işaretleyicisi (ikinci IIFE), sahte main#icerik ile */
function panelIsaretle(ogeler) {
  const bas = PANEL.indexOf("(function(){\n  'use strict';\n  if(window.smcBirincil)return;");
  assert.ok(bas > 0, 'panel.js işaretleyici bloğu');
  const kod = PANEL.slice(bas);
  const eslesir = (x, s) => {
    if (s === '.st-uret') return x.classList.contains('st-uret');
    if (s === '.btn-ana') return x.classList.contains('btn-ana');
    if (s === '[data-birincil]') return x.hasAttribute('data-birincil');
    if (s === '[data-birincil-yedek]') return x.hasAttribute('data-birincil-yedek');
    if (s === '[data-ck-birincil]') return x.hasAttribute('data-ck-birincil');
    if (s === 'form [type="submit"]') return x.getAttribute('type') === 'submit' && !!x.formda;
    throw new Error('seçici: ' + s);
  };
  const ic = { querySelectorAll: (s) => ogeler.filter((x) => eslesir(x, s)) };
  const w = { addEventListener() {} };
  const d = { readyState: 'complete', hidden: false, querySelector: (s) => (s === 'main#icerik' ? ic : null), addEventListener() {} };
  vm.runInNewContext(kod, { window: w, document: d });
  return w.smcBirincil;
}
function dugmeYap(cls, o = {}) { const b = new E('button'); b.className = cls; for (const k in o.a || {}) b.setAttribute(k, o.a[k]); b.formda = !!o.formda; b.gorunur = o.gorunur !== false; b.metin = o.metin; return b; }
test('B2-1/B8-2 panel.js ile: sonuçta tek data-ck-birincil "LinkedIn\'de paylaş", hatada "Yeniden dene · 1 hak"; boşta form düğmesi', () => {
  // sonuç: #uret (btn-ink), Kopyala (btn-cizgi), yayın kartı birincili (btn-ana + data-birincil), gizli #hata-tekrar
  let uret = dugmeYap('st-uret btn-ink', { a: { type: 'submit' }, formda: true }), paylas = dugmeYap('btn btn-ana li-yy-gonder', { a: { 'data-birincil': '' } });
  let tekrar = dugmeYap('btn btn-ana', { a: { 'data-birincil': '' }, gorunur: false }), kopya = dugmeYap('btn btn-cizgi btn-kucuk');
  let isaretle = panelIsaretle([uret, kopya, tekrar, paylas]);
  assert.equal(isaretle(), paylas);
  assert.deepEqual([uret, kopya, tekrar, paylas].filter((x) => x.hasAttribute('data-ck-birincil')), [paylas]);
  // hata: kart gizli (d-sonuc hidden), #hata-tekrar görünür
  uret = dugmeYap('st-uret btn-ink', { a: { type: 'submit' }, formda: true }); paylas = dugmeYap('btn btn-ana li-yy-gonder', { a: { 'data-birincil': '' }, gorunur: false });
  tekrar = dugmeYap('btn btn-ana', { a: { 'data-birincil': '' } });
  isaretle = panelIsaretle([uret, tekrar, paylas]);
  assert.equal(isaretle(), tekrar);
  // boş: btn-ink yok → form düğmesi birincil (L9 öncesiyle aynı)
  uret = dugmeYap('st-uret', { a: { type: 'submit' }, formda: true });
  isaretle = panelIsaretle([uret, dugmeYap('btn btn-ana', { a: { 'data-birincil': '' }, gorunur: false })]);
  assert.equal(isaretle(), uret);
  // yayın kartı birincili pasifken (aria-disabled) form düğmesi geri dönmez: btn-ink aday değil
  uret = dugmeYap('st-uret btn-ink', { a: { type: 'submit' }, formda: true }); paylas = dugmeYap('btn btn-ana li-yy-gonder', { a: { 'data-birincil': '', 'aria-disabled': 'true' } });
  isaretle = panelIsaretle([uret, paylas]);
  assert.equal(isaretle(), null);
});

test('B2-1/B8-2 işaretleme: yayın kartı birincili data-birincil; #hata-tekrar data-birincil (TR + EN); kabuk #hata-tekrar metni aynen', () => {
  assert.match(YY, /var gb=dugme\('btn-ana li-yy-gonder','yukle',T\('LinkedIn’de paylaş','Share on LinkedIn'\)\);\n[^\n]*\n  gb\.setAttribute\('data-birincil',''\);/);
  for (const [ad, s, m] of [['TR', TR, 'Yeniden dene'], ['EN', EN, 'Try again']]) {
    assert.ok(s.includes(`<div class="st-hata-alt"><button type="button" class="btn btn-ana" id="hata-tekrar" data-birincil>${m}</button><p class="st-kod" id="hata-kod"></p></div>`), ad);
    assert.ok(!/class="[^"]*btn-ana[^"]*" id="li-kopya"/.test(s), ad + ': Kopyala artık btn-ana değil (ikinci dolgu adayı yok)');
  }
  assert.ok(KABUK.includes("b.textContent=T('Yeniden dene · 1 hak','Try again · 1 credit')"), 'hata düğmesi metni kabukta aynen');
});

test('B2-1/B8-2 CSS: form düğmesi btn-ink iken (karar JS\'te tek yerde) çizgi (--edge kenar, --surface zemin, --ink yazı); pasifken studyo.css görünümü; kartta amber yok', () => {
  assert.match(KURAL_CSS, /#form \.st-uret\.btn-ink:not\(:disabled\):not\(\[aria-disabled="true"\]\)\{border:1px solid var\(--edge\);background:var\(--surface\);color:var\(--ink\);box-shadow:none\}/);
  assert.match(KURAL_CSS, /@media \(hover:hover\) and \(pointer:fine\)\{#form \.st-uret\.btn-ink[^{]*:hover\{background:var\(--yuzey-hover\);color:var\(--ink\)\}\}/);
  assert.ok(!/body:has\(\.st-onizle:is\(\[data-gorunum="sonuc"\],\[data-gorunum="hata"\]\)\) #form/.test(KURAL_CSS), 'görünüm seçicisi kalktı: paylaş pasifken amber form düğmesi çizgiye dönmez');
  // yayın kartı düğmesinin kendi dolgusu yok: amber panel.css [data-ck-birincil]'den (tek birincil)
  const gb = KURAL_CSS.match(/\.li-yayin \.btn\.li-yy-gonder\{[^}]*\}/)[0];
  assert.ok(!/accent|background|color:/.test(gb), gb);
  assert.ok(!/\.li-yy-gonder[^{]*:hover\{[^}]*accent/.test(KURAL_CSS));
  // forced-colors: işaretsizken Canvas; birincilken panel.css Highlight devralır
  assert.match(KURAL_CSS, /\.li-yayin \.btn\.li-yy-gonder:not\(\[data-ck-birincil\]\),/);
  assert.ok(!/accent/.test(L9_CSS), 'L9 kurallarında amber yok');
});

/* ---------- B2-3: araç çubuğu tek aile ---------- */
test('B2-3 işaretleme: [Kopyala] [Düzenle] | [✦ Metni ayarla ▾] [Paylaş ↓]; hepsi btn-cizgi btn-kucuk; st-rf/btn-ana yok; "Yeniden yaz" yok (TR + EN)', () => {
  for (const [ad, s, L] of [['TR', TR, ['Kopyala', 'Düzenle', 'Metni ayarla', 'Paylaş', 'Paylaş bölümüne git', 'Taslak araçları']], ['EN', EN, ['Copy', 'Edit', 'Adjust text', 'Share', 'Share options below', 'Draft tools']]]) {
    const a = arac(s);
    assert.ok(a.startsWith(`<div class="st-arac" id="li-arac" role="group" aria-label="${L[5]}">`), ad);
    const sira = ['id="li-kopya"', 'id="li-duzenle"', 'class="st-arac-ayr"', 'id="li-tm"', 'id="li-ton"', 'id="li-ton-menu"', 'id="li-arac-paylas"'].map((x) => a.indexOf(x));
    assert.ok(sira.every((x, i) => x > 0 && (i === 0 || x > sira[i - 1])), ad + ' sıra: ' + sira);
    const ust = [...a.matchAll(/<button type="button" class="([^"]+)" id="(li-kopya|li-duzenle|li-ton|li-arac-paylas)"/g)];
    assert.deepEqual(ust.map((m) => m[2]), ['li-kopya', 'li-duzenle', 'li-ton', 'li-arac-paylas'], ad);
    for (const m of ust) assert.ok(m[1].startsWith('btn btn-cizgi btn-kucuk'), ad + ' ' + m[2] + ': ' + m[1]);
    assert.ok(!/st-rf"|btn-ana|btn st-rf/.test(a), ad + ': eski hap ailesi ve dolgu yok');
    assert.ok(a.includes(`<span>${L[0]}</span>`) && a.includes(`<span>${L[1]}</span>`) && a.includes(`<span>${L[2]}</span>`), ad);
    assert.ok(!/Yeniden yaz|Rewrite/.test(a), ad + ': ad "Yeniden yaz" değil (form düğmesiyle karışır)');
    // ✦ simgesi (#uret'in parıltısı) + açılır ok
    assert.match(a, /id="li-ton"[^>]*><svg class="ikon"[^>]*><path d="M12 3l1\.8 5\.2L19 10l-5\.2 1\.8L12 17l-1\.8-5\.2L5 10l5\.2-1\.8z"\/>/, ad);
    assert.match(a, /<span>[^<]+<\/span><svg class="ikon st-rf-ok"[^>]*><path d="m6 9 6 6 6-6"\/><\/svg><\/button>/, ad);
    // Paylaş ↓: görünen ad erişilebilir adın başı (WCAG 2.5.3), ok simgesi aria-hidden
    assert.ok(a.includes(`id="li-arac-paylas" aria-label="${L[4]}"><span>${L[3]}</span><svg class="ikon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 5v14M6 13l6 6 6-6"/></svg></button>`), ad);
    assert.ok(L[4].startsWith(L[3]), ad + ': görünen ad erişilebilir adın başı');
  }
});

test('B2-3 menü: Kısalt, Uzat → ayraç → "Ton" başlıklı liste (4 ton, ✓ yuvası); data-op aynen ve sayfada birer kez (TR + EN)', () => {
  for (const [ad, s, L] of [['TR', TR, ['Kısalt', 'Uzat', 'Ton', 'Samimi', 'Profesyonel', 'Öğretici', 'Cesur']], ['EN', EN, ['Shorten', 'Lengthen', 'Tone', 'Friendly', 'Professional', 'Educational', 'Bold']]]) {
    const a = arac(s);
    const panel = a.slice(a.indexOf('<div class="ck-acilir__panel li-ton-panel" id="li-ton-menu" hidden>'));
    assert.match(panel, new RegExp('^<div class="ck-acilir__panel li-ton-panel" id="li-ton-menu" hidden><ul class="ck-acilir__liste"><li><button type="button" class="ck-acilir__oge" data-op="shorten"><svg[^>]*>.*?</svg><span>' + L[0] + '</span></button></li><li><button type="button" class="ck-acilir__oge" data-op="lengthen"><svg[^>]*>.*?</svg><span>' + L[1] + '</span></button></li></ul><hr class="ck-acilir__ayrac"><p class="li-ton-bas" id="li-ton-bas">' + L[2] + '</p><ul class="ck-acilir__liste" aria-labelledby="li-ton-bas">'), ad);
    const tonlar = [...panel.matchAll(/data-op="tone" data-ton="([a-z]+)"><svg class="ikon li-ton-isaret"[^>]*>.*?<\/svg><span>([^<]+)<\/span>/g)];
    assert.deepEqual(tonlar.map((m) => m[1]), ['samimi', 'profesyonel', 'ogretici', 'cesur'], ad);
    assert.deepEqual(tonlar.map((m) => m[2]), L.slice(3), ad);
    for (const op of ['shorten', 'lengthen']) assert.equal(s.split(`data-op="${op}"`).length - 1, 1, ad + ' ' + op);
    assert.equal(s.split('data-op="tone"').length - 1, 4, ad);
  }
  // araclar() (kilit ve meşgul) menüdeki Kısalt/Uzat'ı da kapsar: #li-arac içinde
  assert.match(LI, /function araclar\(\)\{return \$\$\('#li-arac \[data-op="shorten"\],#li-arac \[data-op="lengthen"\],#li-ton'\)\}/);
});

function menuOrtam() {
  const tt = new E('button'), tm = new E('div'), panel = new E('div'), kis = new E('button'), uz = new E('button'), ton = new E('button'), dis = new E('button');
  tt.id = 'li-ton'; tm.id = 'li-tm'; tm.appendChild(tt); tm.appendChild(panel);
  kis.setAttribute('data-op', 'shorten'); uz.setAttribute('data-op', 'lengthen'); ton.setAttribute('data-op', 'tone'); ton.setAttribute('data-ton', 'cesur');
  dis.setAttribute('data-op', 'shorten');
  panel.appendChild(kis); panel.appendChild(uz); panel.appendChild(ton);
  const cagri = [];
  const c = { $: (s) => ({ '#li-ton': tt, '#li-tm': tm }[s] || null), $$: (s) => (s === '[data-op]' ? [kis, uz, ton, dis] : s === '#li-tm [data-ton]' ? [ton] : []),
    refine: (op, t, b) => { cagri.push([op, t, b === tt ? 'tetik' : b === dis ? 'dis' : '?', E.odak === tt]); } };
  vm.createContext(c);
  const i = LI.indexOf("  var tt=$('#li-ton'),tm=$('#li-tm');"), j = LI.indexOf('  /* panel yönü', i);
  vm.runInContext(LI.slice(i, j), c);
  return { tt, kis, uz, ton, dis, cagri };
}
test('B2-3 davranış: menüdeki Kısalt/Uzat/ton odağı tetikleyiciye alır, refine aynı op ile ve tetikleyiciyle (meşgul simgesi orada döner); kilitli öğe istek atmaz', () => {
  E.odak = null;
  const t = menuOrtam();
  t.kis.click(); t.uz.click(); t.ton.click();
  assert.deepEqual(t.cagri, [['shorten', null, 'tetik', true], ['lengthen', null, 'tetik', true], ['tone', 'cesur', 'tetik', true]]);
  t.kis.setAttribute('aria-disabled', 'true'); t.kis.click();
  assert.equal(t.cagri.length, 3, 'aria-disabled öğe istek atmaz');
  E.odak = null; t.dis.click();
  assert.deepEqual(t.cagri[3], ['shorten', null, 'dis', false], 'menü dışındaki data-op kendi düğmesiyle (genel yol aynen)');
});

test('B2-3 CSS: tek satır (nowrap), --r-dugme, en az --kontrol-k genişlik; ≤420 Kopyala/Düzenle simgesiz + ayraç yok; ≤359 sarar; eski ≤520 kuralları yok', () => {
  assert.match(L9_CSS, /#li-arac\{flex-wrap:nowrap\}/);
  assert.match(L9_CSS, /#li-arac \.btn\{min-width:var\(--kontrol-k\);border-radius:var\(--r-dugme\);white-space:nowrap\}/);
  assert.match(L9_CSS, /#li-tm \.li-ton-bas\{margin:0;padding:var\(--s1\) var\(--s3\) var\(--s0\);font:var\(--t-12-k\);color:var\(--ink2\)\}/);
  assert.match(L9_CSS, /@media \(max-width:420px\)\{\s*#li-arac \.st-arac-ayr,#li-kopya>\.ikon,#li-duzenle>\.ikon\{display:none\}/);
  // ≤359: "Paylaş ↓" yalnız simge (ad aria-label'da), ✦ süsü gizli, iç boşluk s1: çubuk sarmaz (toast/odak payı tek satır hesabıyla doğru)
  assert.match(L9_CSS, /@media \(max-width:359px\)\{\s*#li-arac-paylas>span,#li-ton>\.ikon:first-child\{display:none\}\s*#li-arac \.btn\{padding:0 var\(--s1\)\}\s*\}/);
  // ≤319: sarar ve çubuk payı iki satır (2 × --kontrol-k + s1 aralık)
  assert.match(L9_CSS, /@media \(max-width:319px\)\{\s*#li-arac\{flex-wrap:wrap\}\s*html:has\(\.st-onizle\[data-gorunum="sonuc"\]\)\{--li-arac-ust:calc\([^}]*2 \* var\(--kontrol-k\) \+ var\(--s1\)[^}]*\)\}\s*\}/);
  assert.equal((KURAL_CSS.match(/#li-arac\{flex-wrap:wrap\}/g) || []).length, 1, 'sarma yalnız ≤319');
  for (const [ad, s, m] of [['TR', TR, 'Paylaş bölümüne git'], ['EN', EN, 'Share options below']]) assert.ok(s.includes(`id="li-arac-paylas" aria-label="${m}"><span>`), ad);
  assert.ok(!/#li-arac #li-kopya,#li-arac #li-duzenle\{flex:1 1 calc/.test(KURAL_CSS) && !/\.btn\.st-rf/.test(KURAL_CSS) && !/#li-arac #li-ton\{width:100%\}/.test(KURAL_CSS));
});

/* ---------- B2-2b + C1-6: yapışkan araç çubuğu + Paylaş ↓ ---------- */
test('B2-2b CSS: ≤860 araç çubuğu alt çubuğun üstüne yapışık (alt çubuk + güvenli alan + çerez + s2); ≥861 eski yapışma; toast ve odak payı çubuğun üstünde', () => {
  assert.match(KURAL_CSS, /@media \(min-width:861px\)\{\s*#li-arac\{position:sticky;bottom:calc\(var\(--g2\) \+ var\(--cerez-h,0px\)\);z-index:var\(--ck-z-ust\)\}/);
  assert.ok(!/@media \(min-width:769px\)\{\s*#li-arac\{position:sticky/.test(KURAL_CSS), '769–860 arası alt çubuğun altında kalmaz');
  const m = L9_CSS.match(/@media \(max-width:860px\)\{([^@]*)\}/)[1];
  assert.match(m, /#li-arac\{position:sticky;bottom:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\) \+ var\(--s2\)\);z-index:var\(--ck-z-ust\)\}/);
  // çubuğun üst kenarı tek değişkende; odak payı panel.css formülündeki açık bildirim payını (--toast-h) korur; iki toast da çubuğun üstünde
  assert.match(m, /html:has\(\.st-onizle\[data-gorunum="sonuc"\]\)\{--li-arac-ust:calc\(var\(--alt-bar\) \+ env\(safe-area-inset-bottom,0px\) \+ var\(--cerez-h,0px\) \+ var\(--s2\) \+ var\(--kontrol-k\) \+ 2 \* var\(--s1b\) \+ 2px\);scroll-padding-bottom:calc\(var\(--li-arac-ust\) \+ var\(--toast-h,0px\) \+ var\(--s4\)\)\}/);
  assert.match(m, /body:has\(\.st-onizle\[data-gorunum="sonuc"\]\) :is\(\.ck-toast-bolge,#toast\)\{bottom:calc\(var\(--li-arac-ust\) \+ var\(--s2\)\)\}/);
  assert.match(oku('assets/panel.css'), /html:root\{scroll-padding-bottom:calc\([^}]*var\(--toast-h,0px\)/, 'panel.css formülü (ezilen) --toast-h taşır');
  // st.css A7 kalıbı (yapışkan gönder) aynen; kalıp li.css'te kopyalandı
  assert.ok(ST.includes('.st-gonder[data-ck-sabit]{--ck-alt-ortu:var(--alt-bar);padding-bottom:calc(var(--s3) + var(--ck-alt-ortu,0px) + env(safe-area-inset-bottom,0px))!important}'));
});

test('C1-6 CSS: "Paylaş ↓" varsayılan gizli; yalnız ≤768 ve Yayınla kartı görünürken, satırın sağında; kartın kaydırma payı üst çubuğun altında', () => {
  assert.match(L9_CSS, /#li-arac-paylas\{display:none\}/);
  const m = L9_CSS.match(/@media \(max-width:768px\)\{([^@]*)\}/)[1];
  assert.match(m, /#d-sonuc:has\(>\.li-yayin:not\(\[hidden\]\)\) #li-arac-paylas:not\(\[data-kart-ekranda\]\)\{display:inline-flex;margin-inline-start:auto\}/);
  assert.match(m, /#li-yayin\{scroll-margin-top:calc\(var\(--st-ust\) \+ var\(--s2\)\)\}/);
});

/* yy.js: Paylaş ↓ kartı kaydırıp başlığa odak verir (sahte DOM, gerçek dosya) */
class N {
  constructor(tag, belge) { this.tagName = String(tag).toUpperCase(); this.ownerDocument = belge; this.children = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this._t = ''; this.dinle = {}; this.id = ''; this.checked = false; this.disabled = false; this.value = ''; this.kaydir = [];
    const self = this; this.classList = { add(c) { const s = self.className.split(/\s+/).filter(Boolean); if (!s.includes(c)) s.push(c); self.className = s.join(' '); }, contains(c) { return self.className.split(/\s+/).includes(c); } }; }
  get className() { return this.attrs.class || ''; } set className(v) { this.attrs.class = String(v); }
  setAttribute(k, v) { this.attrs[k] = String(v); } getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; } removeAttribute(k) { delete this.attrs[k]; } hasAttribute(k) { return k in this.attrs; }
  appendChild(x) { if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; this.children.push(x); return x; }
  removeChild(x) { const i = this.children.indexOf(x); if (i >= 0) this.children.splice(i, 1); x.parentNode = null; return x; }
  insertBefore(x, ref) { if (x.parentNode) x.parentNode.removeChild(x); x.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(x); else this.children.splice(i, 0, x); return x; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  get textContent() { return this.tagName === '#TEXT' ? this._t : this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { for (const c of this.children) c.parentNode = null; this.children = []; this._t = String(v); }
  addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); }
  tetik(t, ev = {}) { for (const f of this.dinle[t] || []) f({ button: 0, preventDefault() {}, ...ev }); }
  click() { this.tetik('click'); }
  focus(o) { this.ownerDocument.activeElement = this; this.odakSecenek = o; }
  scrollIntoView(o) { this.kaydir.push(o); }
  select() {}
  tum() { return this.children.flatMap((c) => [c, ...c.tum()]); }
  closest() { return null; }
  contains(x) { for (let a = x; a; a = a.parentNode) if (a === this) return true; return false; }
  uyar(p) { const m = /^([a-z0-9]*)((?:\.[\w-]+)*)$/i.exec(p); const tag = m[1], cls = m[2].split('.').filter(Boolean);
    return (x) => x.tagName !== '#TEXT' && (!tag || x.tagName === tag.toUpperCase()) && cls.every((c) => x.classList.contains(c)); }
  querySelectorAll(s) { const parca = s.trim().split(/\s+/).map((p) => this.uyar(p)); const son = parca.pop();
    return this.tum().filter((x) => { if (!son(x)) return false; let i = parca.length - 1, a = x.parentNode; while (i >= 0 && a && a !== this.parentNode) { if (parca[i](a)) i--; a = a.parentNode; } return i < 0; }); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
function yyKur(o = {}) {
  const belge = { activeElement: null };
  const yap = (t) => new N(t, belge);
  const body = yap('body'), kap = yap('div'), cn = yap('p'), atla = yap('button'); cn.id = 'cubuk-not'; atla.id = 'li-arac-paylas'; kap.appendChild(atla); kap.appendChild(cn); body.appendChild(kap);
  const meta = yap('meta'); meta.setAttribute('content', '');
  Object.assign(belge, { body, createElement: yap, createElementNS: (ns, t) => yap(t), createTextNode: (t) => { const x = yap('#text'); x._t = String(t); return x; },
    querySelector: (s) => (s === 'meta[name="api-base"]' ? meta : null), getElementById: (id) => [body, ...body.tum()].find((x) => x.id === id) || null, execCommand: () => true, addEventListener() {} });
  const k = { var: () => true, metin: () => 'Geçen çeyrek 9 müşteri kaybettik.', sira: () => 0, taslakId: () => 9101, nesil: () => 1, ek: () => null, foto: () => null, farkli: () => false, ekDosya: () => Promise.resolve(null), indir() {} };
  const S = { liKopru: k, T: (a, b) => (o.en ? b : a), dil: () => (o.en ? 'en' : 'tr'), oturumJeton: () => 'tok',
    el: (t, c, ic) => { const e = yap(t); if (c) e.className = c; if (ic != null) e.textContent = ic; return e; }, durum() {}, kopyala() {} };
  const win = { Studyo: S, open: () => null, matchMedia: (q) => ({ matches: !!o.azHareket && /reduce/.test(q) }) };
  const c = { window: win, document: belge, location: { pathname: '/', href: '' }, fetch: () => Promise.resolve({ status: 200, ok: true, text: () => Promise.resolve('{"ok":true,"platforms":[]}') }), setTimeout: (f, ms) => (ms >= 5000 ? 0 : f()), crypto: { getRandomValues: (a) => a }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), console };
  vm.createContext(c);
  vm.runInContext(YY, c);
  return { belge, atla, kart: belge.getElementById('li-yayin'), h: belge.getElementById('li-yy-h'), k };
}
test('C1-6 davranış: "Paylaş ↓" kartı başlığıyla görünüme kaydırır (azaltılmış harekette anında) ve odağı #li-yy-h\'ye (tabIndex=-1) verir; kart gizliyken bir şey yapmaz', () => {
  for (const az of [false, true]) {
    const t = yyKur({ azHareket: az });
    assert.equal(t.h.tabIndex, -1);
    t.kart.hidden = true; t.atla.click();
    assert.equal(t.belge.activeElement, null); assert.equal(t.kart.kaydir.length, 0);
    t.kart.hidden = false; t.atla.click();
    assert.equal(t.belge.activeElement, t.h, 'odak kartın başlığında');
    assert.deepEqual(JSON.parse(JSON.stringify(t.h.odakSecenek)), { preventScroll: true });
    assert.deepEqual(JSON.parse(JSON.stringify(t.kart.kaydir)), [{ block: 'start', behavior: az ? 'auto' : 'smooth' }]);
  }
});

/* ---------- B3-1: düzenleme alanı ---------- */
test('B3-1: #li-duzen dinlenmede --edge kenar + gölgesiz; odakta yalnız kit halkası (--odak-halka); studyo.css 427-428 (şeffaf outline) aynen', () => {
  assert.match(L9_CSS, /#li-duzen\{border-color:var\(--edge\);box-shadow:none\}/);
  assert.match(L9_CSS, /#li-duzen:focus-visible\{border-color:var\(--edge\);box-shadow:var\(--odak-halka\)\}/);
  assert.ok(!/#li-duzen[^{]*\{[^}]*(accent|outline)/.test(KURAL_CSS), 'amber yok; outline studyo.css\'te kalır (forced-colors halkası)');
  assert.ok(ST.includes('.li-duzen{display:block;width:calc(100% - var(--g4));margin:var(--s3) var(--g2) var(--s2);min-height:var(--s-px220);padding:var(--s3);border:1px solid var(--accent-isaret);'));
  assert.ok(ST.includes('.li-duzen:focus-visible{outline:var(--odak-kalin) solid transparent;border-color:var(--focus);box-shadow:var(--odak-halka)}'));
});

/* ---------- B8-1: hata kartı kod satırı ---------- */
test('B8-1 SAF.hataKodAyir: kabuğun "Kod: x · İstek no: uuid" metni parçalanır; istek no ilk 8 karakter; ağ hatasında yalnız kod; tanınmazsa null', () => {
  const U = '840fef47-624e-4608-be8c-f51eff05b7df';
  assert.deepEqual({ ...SAF.hataKodAyir('Kod: llm_fail · İstek no: ' + U) }, { kodAd: 'Kod', kod: 'llm_fail', istekAd: 'İstek no', istek: U, kisa: '840fef47' });
  assert.deepEqual({ ...SAF.hataKodAyir('Code: llm_busy · Request ID: ' + U) }, { kodAd: 'Code', kod: 'llm_busy', istekAd: 'Request ID', istek: U, kisa: '840fef47' });
  assert.deepEqual({ ...SAF.hataKodAyir('Kod: network') }, { kodAd: 'Kod', kod: 'network', istekAd: '', istek: '', kisa: '' });
  assert.deepEqual({ ...SAF.hataKodAyir('Code: timeout') }, { kodAd: 'Code', kod: 'timeout', istekAd: '', istek: '', kisa: '' });
  for (const x of ['', null, 'kodsuz metin']) assert.equal(SAF.hataKodAyir(x), null, String(x));
  // byux10: kabuk kod satırını kendisi böler (aynı sınıflar, studyo-byux10.test.mjs); LinkedIn'in bölücüsü öğe görünce dokunmaz
  assert.ok(KABUK.includes("hataKodYaz(T('Kod','Code'),h.e==='istemci'?(k==='zaman'?'timeout':'network'):(h.kod||k),h.e==='istemci'?'':D.rid);"));
  assert.ok(/function hataKodYaz\(kodAd,kod,rid\)\{[^\n]*\n  var s1=el\('span','li-kod-satir'/.test(KABUK), "kabuk LinkedIn B8-1 sınıflarını kullanır");
});

function hataOrtam(en) {
  const p = new E('p'), kopya = [], toast = [];
  p.id = 'hata-kod';
  const c = { SAF, T: (a, b) => (en ? b : a), $: (s) => (s === '#hata-kod' ? p : null),
    el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.t = String(txt); return e; },
    d: { createElementNS: (ns, t) => new E(t) }, svgDoldur: (v, l) => l.forEach((x) => v.appendChild(new E(x[0]))),
    S: { kopyala: (t, ok, hata) => { kopya.push(t); (c.panoOk ? ok : hata)(); } }, toastAc: (o) => { toast.push(o); return null; }, panoOk: true };
  vm.createContext(c);
  const i = LI.indexOf('var KOPYA_IK='), j = LI.indexOf('function l9Kur(');
  vm.runInContext(LI.slice(i, j), c);
  return { c, p, kopya, toast };
}
test('B8-1 hataKodYaz: kod ayrı satır, istek no ilk 8 karakter + title (tamamı) + kopyala simge düğmesi; kopyalayınca tek toast; tekrar çağrı bölmez (TR + EN)', () => {
  const U = 'c81dab3a-66a6-48d4-935a-98577e64ef80';
  for (const en of [false, true]) {
    const t = hataOrtam(en);
    t.p.textContent = (en ? 'Code: llm_fail · Request ID: ' : 'Kod: llm_fail · İstek no: ') + U;
    t.c.hataKodYaz();
    const [s1, s2] = t.p.children;
    assert.equal(t.p.children.length, 2);
    assert.equal(s1.className, 'li-kod-satir'); assert.equal(s1.textContent, en ? 'Code: llm_fail' : 'Kod: llm_fail');
    assert.equal(s1.children[0].className, 'li-kod-deger');
    const v = s2.children[0], b = s2.children[1];
    assert.equal(s2.t, en ? 'Request ID: ' : 'İstek no: ');
    assert.equal(v.className, 'li-kod-deger'); assert.equal(v.t, 'c81dab3a'); assert.equal(v.title, U);
    assert.equal(b.tagName, 'BUTTON'); assert.equal(b.className, 'btn btn-hafif btn-kucuk li-istek-kopya'); assert.equal(b.getAttribute('type') || b.type, 'button');
    const ad = en ? 'Copy request ID' : 'İstek numarasını kopyala';
    assert.equal(b.getAttribute('aria-label'), ad); assert.equal(b.title, ad);
    const ik = b.children[0];
    assert.equal(ik.getAttribute('aria-hidden'), 'true'); assert.deepEqual(ik.children.map((x) => x.tagName), ['RECT', 'PATH'], 'araç çubuğundaki Kopyala ile aynı çizim');
    b.click();
    assert.deepEqual(t.kopya, [U], 'tamamı kopyalanır');
    assert.deepEqual(JSON.parse(JSON.stringify(t.toast)), [{ metin: en ? 'Request ID copied.' : 'İstek numarası kopyalandı.', tur: 'basari' }]);
    t.c.panoOk = false; b.click();
    assert.equal(t.toast[1].metin, (en ? 'Couldn’t copy automatically. Request ID: ' : 'Otomatik kopyalanamadı. İstek no: ') + U);
    // kendi yazdığımız öğeler varken (gözlemcinin ikinci tetiklenmesi) dokunulmaz
    const once = t.p.children.slice(); t.c.hataKodYaz(); assert.deepEqual(t.p.children, once);
  }
  // ağ hatası: tek satır, düğme yok
  const t = hataOrtam(false); t.p.textContent = 'Kod: network'; t.c.hataKodYaz();
  assert.equal(t.p.children.length, 1); assert.equal(t.p.textContent, 'Kod: network');
  // tanınmayan metin olduğu gibi kalır
  const u = hataOrtam(false); u.p.textContent = 'beklenmeyen'; u.c.hataKodYaz(); assert.equal(u.p.children.length, 0); assert.equal(u.p.textContent, 'beklenmeyen');
  // gözlemci: kabuk metni yeniden yazınca (yeni hata) yeniden böler
  assert.match(govde(LI, 'function l9Kur('), /new MO\(hataKodYaz\)\.observe\(hk,\{childList:true\}\)/);
});

test('B8-1 CSS: #d-hata alt bölümü sütun ve sola hizalı (li2ux1); kod satırı orantılı yazı, mono yalnız değerde; kopyala düğmesi --kb-kontrol (32 / kaba 44)', () => {
  assert.match(L9_CSS, /#d-hata \.st-hata-alt\{flex-direction:column;align-items:flex-start;gap:var\(--s2\)\}/);
  assert.match(L9_CSS, /#d-hata \.st-kod\{display:flex;flex-direction:column;align-items:flex-start;gap:var\(--s0\);margin:0;font:var\(--t-12\);color:var\(--ink2\);text-align:left\}/);
  assert.match(L9_CSS, /#d-hata \.li-kod-deger\{font:var\(--f-sayac\);color:var\(--ink2\)\}/);
  assert.match(L9_CSS, /#d-hata \.li-istek-kopya\{width:var\(--kb-kontrol\);min-width:var\(--kb-kontrol\);height:var\(--kb-kontrol\);min-height:var\(--kb-kontrol\);padding:0;color:var\(--ink2\)\}/);
});

/* ---------- değişmeyenler ---------- */
test('L9 değişmeyen: kabuk #uret mantığı/metni, refine istemi, saklama ve gizlilik cümleleri aynen; satır içi stil ve HTML dizesi yok', () => {
  for (const [ad, s, m] of [['TR', TR, '<span>LinkedIn taslağı yaz</span><span class="st-bedel">1 hak</span>'], ['EN', EN, '<span>Write LinkedIn drafts</span><span class="st-bedel">1 credit</span>']]) {
    assert.ok(s.includes('<button type="submit" class="st-uret" id="uret">'), ad + ': #uret işaretlemesi aynen (btn-ink yalnız çalışma anında)');
    assert.ok(s.includes(m), ad);
  }
  assert.ok(TR.includes('3 gün') && TR.includes('LinkedIn’e gönderilmez'), 'saklama/gizlilik cümleleri yerinde');
  assert.ok(EN.includes('3 days'));
  const l9 = LI.slice(LI.indexOf('/* ---- L9: sonuç hiyerarşisi'), LI.indexOf('\nfunction kur(){'));
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\.|setAttribute\('style'/.test(l9));
  assert.ok(!/innerHTML|insertAdjacentHTML|\.style\./.test(YY.slice(YY.indexOf('/* L9 B2-2b'), YY.indexOf('var liste=null'))));
  assert.ok(!/ style="/.test(arac(TR)) && !/ style="/.test(arac(EN)));
});

test('L9 ?v: studyo-linkedin.css f64, .js f59, -yayin.js f30 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    assert.equal(s.split('/assets/studyo-linkedin.css?v=f68"').length - 1, 1, ad);
    assert.equal(s.split('/assets/studyo-linkedin.js?v=f65"').length - 1, 1, ad);
    assert.equal(s.split('/assets/studyo-linkedin-yayin.js?v=f36"').length - 1, 1, ad);
    assert.ok(!/studyo-linkedin\.css\?v=f(29|30|31)"|studyo-linkedin\.js\?v=f(30|31|32)"|studyo-linkedin-yayin\.js\?v=f(14|15|16|17)"/.test(s), ad);
  }
});
