// node --test src/smc-radar-rrux8.test.mjs — Rakip Radarı rrux8 (YOL §rrux8): boş durum ve sınır notunun yeri. İstemci; sunucu ve göç yok.
// 1) Boş durum (B12: OZ-4, UX-11; Ç3): takip yokken üst şerit gizli (sayaç tekrarı yok); boş kart kitin ck-durum kalıbı: radar ikonu,
//    başlık, 1 cümle (oto.li'ye göre iki sürüm), tek birincil "Firma ekle", plan cümlesi aynen kartta. Örnek/adım satırı yok.
// 2) Sınır notu sayaç satırında (B13: OZ-9, UX-17): sınır doluyken not şeridin içinde, "Firma ekle"nin yerinde; metin ve bağlantı aynen;
//    kökte ikinci boşluk yok (not kökün çocuğu değil).
// Ek: rrux6 sonraki işi — ölü .ac-g / .ac-k kuralları silindi. rrux8 ?v rakip-radar.js f21, rakip-radar.css f11 idi; pinler güncel sürümü izler (inceleme düzeltmeleri: 2 text-wrap, 3 row-gap, 4 eylem satırı, 5 odak).
// vm: gerçek kaynak (iskelet satırları, ustGuncelle, bosCiz), küçük sahte DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const CSS = oku('assets/rakip-radar.css');
const SAYFA = { tr: oku('rakip-radari.html'), en: oku('en/competitor-radar.html') };

function kes(src, bas) {
  const i = src.indexOf(bas);
  assert.ok(i >= 0, 'bulunamadı: ' + bas);
  let j = src.indexOf('{', i), der = 0, q = null;
  for (; j < src.length; j++) {
    const c = src[j];
    if (q) { if (c === '\\') { j++; continue } if (c === q) q = null; continue }
    if (c === "'" || c === '"' || c === '`') { q = c; continue }
    if (c === '/' && src[j - 1] === '=') { q = '/'; continue }
    if (c === '{') der++;
    else if (c === '}' && --der === 0) return src.slice(i, j + 1);
  }
  throw new Error('kapanmadı: ' + bas);
}
const satir = (bas) => { const i = JS.indexOf(bas); assert.ok(i >= 0, bas); return JS.slice(i, JS.indexOf(';\n', i) + 1); };

/* ---------- küçük sahte DOM ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.a = {}; this.children = []; this.parentNode = null; this._t = ''; this.hidden = false; }
  setAttribute(k, v) { this.a[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  get className() { return this.a.class || ''; }
  set className(v) { this.a.class = v; }
  get id() { return this.a.id || ''; }
  set id(v) { this.a.id = String(v); }
  get href() { return this.a.href || ''; }
  set href(v) { this.a.href = String(v); }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  appendChild(c) { if (c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  addEventListener() {}
}
function eslesir(e, p) {
  const t = /^[a-z0-9]+/i.exec(p);
  if (t && e.tagName !== t[0].toUpperCase()) return false;
  for (const m of p.matchAll(/\.([\w-]+)/g)) if (!(' ' + e.className + ' ').includes(' ' + m[1] + ' ')) return false;
  for (const m of p.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) if (m[2] == null ? !(m[1] in e.a) : e.getAttribute(m[1]) !== m[2]) return false;
  return true;
}
function hepsi(k, s, l = []) { for (const c of k.children) { if (c instanceof El) { if (eslesir(c, s)) l.push(c); hepsi(c, s, l); } } return l; }
const ilk = (k, s) => hepsi(k, s)[0] || null;
const gizliMi = (e) => { for (let x = e; x; x = x.parentNode) if (x.hidden) return true; return false; };

/* ---------- ortam: üst düzey yardımcılar + iskeletin şerit satırları + kullanilan/dolu/ustGuncelle/bosCiz (gerçek kaynak) ---------- */
const UST = JS.slice(JS.indexOf("'use strict';") + "'use strict';".length, JS.indexOf('window.smcRadarBasla=function(a){'));
function ortam({ en = false, li = true, limits, takipler = [] } = {}) {
  const document = {
    documentElement: { getAttribute: (k) => (k === 'lang' ? (en ? 'en' : 'tr') : null) },
    createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: (t) => ({ nodeType: 3, textContent: String(t) }), createDocumentFragment: () => new El('frag'),
  };
  const c = { document, window: {}, URL, Date, Math, JSON, String, Array, Object, isFinite, Promise, Error };
  vm.createContext(c);
  vm.runInContext(UST, c);
  vm.runInContext(['var durum={limits:' + JSON.stringify(limits || { max: 5, used: takipler.length, plan: 'pro' }) + ',takipler:' + JSON.stringify(takipler) + ',oto:{li:' + li + '}};',
    'var formK=new (function(){this.hidden=true})(),ekleU=el("button");', // tas2-radar: telefonda panel başlığındaki ikinci "Firma ekle"
    satir("  var ust=el('div','rr-ust')"), satir('  ekleB.insertBefore('), satir('  ust.hidden=true;sinir.hidden=true;'),
    kes(JS, '  function kullanilan('), kes(JS, '  function dolu('), kes(JS, '  function ustGuncelle('), kes(JS, '  function planCumle('), kes(JS, '  function bosCiz(')].join('\n'), c);
  return c;
}
const T = (id) => ({ id, firma: 'Firma ' + id, rakipler: [] });
const PLAN_RE = /Pro ile 5 firmaya kadar|Up to 5 companies on Pro|Planınla \d+ firmayı|Your plan lets you track|Planındaki firma sınırına|company limit|Yönetici hesabı: firma sınırı yok|Admin account: no company limit|Planını yükselt|Upgrade your plan/;
const LI_TR = 'Kendi firman ya da müşterin için rakipleri ekle. Blog, web sitesi ve LinkedIn şirket sayfası haftada bir otomatik taranır; Instagram gönderileri taranmaz, gördüğün gönderiyi sen eklersin.';
const LI_EN = 'Add competitors for your own company or a client. Blogs, websites and LinkedIn company pages are scanned automatically once a week; Instagram posts aren’t, so you add the ones you see.';
const WEB_TR = 'Kendi firman ya da müşterin için rakipleri ekle. Blog ve web sitesi haftada bir otomatik taranır; LinkedIn ve Instagram gönderileri taranmaz, gördüğün gönderiyi sen eklersin.';

/* ---------- 1) boş durum ---------- */
test('rrux8 B12: takip yokken üst şerit gizli (sayaç tekrarı yok); ilk takipten sonra görünür', () => {
  for (const limits of [{ max: 5, used: 0, plan: 'pro' }, { max: 1, used: 0, plan: 'demo' }, { max: 1e6, used: 0, sinirsiz: true }, { max: 0, used: 0, plan: 'free', plan_required: 'basic' }]) {
    const c = ortam({ limits });
    c.ustGuncelle();
    assert.equal(c.ust.hidden, true, JSON.stringify(limits));
    assert.equal(gizliMi(c.sayac), true); assert.equal(gizliMi(c.sinir), true); assert.equal(gizliMi(c.ekleB), true);
  }
  const d = ortam({ limits: { max: 5, used: 1, plan: 'pro' }, takipler: [T(1)] });
  d.ustGuncelle();
  assert.equal(d.ust.hidden, false); assert.equal(d.sayac.textContent, '1 / 5 firma takipte'); assert.equal(d.ekleB.hidden, false); assert.equal(d.sinir.hidden, true);
});

test('rrux8 B12: boş kart kitin ck-durum kalıbı — radar ikonu, başlık, 1 cümle, tek birincil "Firma ekle", plan cümlesi kartta (TR + EN)', () => {
  for (const [en, li, cumle, baslik, dugme, plan] of [[false, true, LI_TR, 'Henüz takip edilen firma yok', 'Firma ekle', 'Planınla 5 firmayı takip edebilirsin.'],
    [true, true, LI_EN, 'No companies tracked yet', 'Add company', 'Your plan lets you track 5 companies.'], [false, false, WEB_TR, 'Henüz takip edilen firma yok', 'Firma ekle', 'Planınla 5 firmayı takip edebilirsin.']]) {
    const c = ortam({ en, li }), b = c.bosCiz();
    assert.equal(b.tagName, 'SECTION'); assert.equal(b.className, 'ck-kart rr-bos'); assert.equal(b.getAttribute('aria-labelledby'), 'rr-bos-b');
    assert.equal(b.children.length, 1);
    const k = b.children[0];
    assert.equal(k.className, 'ck-durum');
    assert.deepEqual(k.children.map((x) => x.tagName + '.' + x.className), ['SPAN.ck-durum__ikon', 'H2.ck-durum__baslik', 'P.ck-durum__metin', 'DIV.ck-durum__eylem', 'P.ince rr-bos__plan']);
    // ikon: süs (aria-hidden), radar çizimi (ray menüsündeki ikonla aynı iki halka + ibre)
    const ik = k.children[0];
    assert.equal(ik.getAttribute('aria-hidden'), 'true'); assert.equal(ik.children.length, 1); assert.equal(ik.children[0].tagName, 'SVG');
    assert.deepEqual(ik.children[0].children.map((p) => p.getAttribute('d')), ['M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0', 'M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0', 'M12 12l6-6']);
    assert.equal(k.children[1].textContent, baslik); assert.equal(k.children[1].id, 'rr-bos-b');
    assert.equal(k.children[2].textContent, cumle);
    // tek birincil: eylemde yalnız Firma ekle (btn-ana; panel.js amberi buna verir), kartta başka düğme/bağlantı yok
    const btn = hepsi(b, 'button');
    assert.equal(btn.length, 1); assert.equal(hepsi(b, 'a').length, 0);
    assert.equal(btn[0].parentNode, k.children[3]); assert.equal(btn[0].className, 'btn btn-ana'); assert.equal(btn[0].id, 'rr-ekle-bos');
    assert.equal(btn[0].getAttribute('data-rr'), 'ekle'); assert.equal(btn[0].getAttribute('aria-controls'), 'rr-form-k'); assert.equal(btn[0].textContent, dugme);
    assert.equal(k.children[4].textContent, plan);
    // Ç3: örnek satır ve adım listesi yok; kartta 1 cümle (+ plan cümlesi)
    assert.equal(hepsi(b, 'ol').length + hepsi(b, 'ul').length + hepsi(b, 'li').length, 0);
    assert.equal(hepsi(b, 'p').filter((p) => !PLAN_RE.test(p.textContent)).length, 1);
  }
});

test('rrux8 B12: plan cümlesi aynen (tekil EN, yönetici); plan dışında Firma ekle yok, "Planını yükselt" bağlantısı kartta', () => {
  assert.equal(ortam({ en: true, limits: { max: 1, used: 0, plan: 'demo' } }).bosCiz().children[0].children[4].textContent, 'Your plan lets you track 1 company.');
  assert.equal(ortam({ limits: { max: 1, used: 0, plan: 'demo' } }).bosCiz().children[0].children[4].textContent, 'Planınla 1 firmayı takip edebilirsin.');
  assert.equal(ortam({ limits: { max: 1e6, used: 0, sinirsiz: true } }).bosCiz().children[0].children[4].textContent, 'Yönetici hesabı: firma sınırı yok.');
  assert.equal(ortam({ en: true, limits: { max: 1e6, used: 0, sinirsiz: true } }).bosCiz().children[0].children[4].textContent, 'Admin account: no company limit.');
  for (const en of [false, true]) {
    const b = ortam({ en, limits: { max: 0, used: 0, plan: 'free', plan_required: 'basic' } }).bosCiz(), k = b.children[0];
    assert.equal(hepsi(b, 'button').length, 0);
    assert.deepEqual(k.children.map((x) => x.className), ['ck-durum__ikon', 'ck-durum__baslik', 'ck-durum__metin', 'ck-durum__eylem']);
    assert.equal(k.children[3].children[0].className, 'ck-yukselt', 'inceleme 4: bağlantı eylem satırında (düğmeli kartla aynı aralık)');
    const a = ilk(b, 'a.ck-yukselt__bag');
    assert.equal(a.textContent, en ? 'Upgrade your plan' : 'Planını yükselt'); assert.equal(a.href, en ? '/en/pricing' : '/fiyatlar'); assert.ok(a.hasAttribute('data-ck-yukselt'));
  }
});

test('rrux8 ölçüt: boşta plan sınırı bilgisi 1 yerde (şerit gizli, kartta tek cümle)', () => {
  for (const limits of [{ max: 5, used: 0, plan: 'pro' }, { max: 1, used: 0, plan: 'demo' }, { max: 0, used: 0, plan: 'free', plan_required: 'basic' }]) {
    const c = ortam({ limits }); c.ustGuncelle();
    const yer = [c.ust, c.bosCiz()].flatMap((k) => hepsi(k, 'p').filter((p) => !gizliMi(p) && PLAN_RE.test(p.textContent) && !p.children.some((x) => x instanceof El && x.tagName === 'P')));
    assert.equal(yer.length, 1, JSON.stringify(limits) + ': ' + yer.map((p) => p.textContent).join(' | '));
    assert.equal(c.ust.hidden, true);
  }
});

/* ---------- 2) sınır notu sayaç satırında ---------- */
test('rrux8 B13: sınır doluyken not şeridin içinde, "Firma ekle"nin yerinde; metin ve bağlantı aynen', () => {
  for (const [plan, en, bek] of [['demo', false, 'Pro ile 5 firmaya kadar.Planını yükselt'], ['basic', false, 'Pro ile 5 firmaya kadar.Planını yükselt'], ['demo', true, 'Up to 5 companies on Pro.Upgrade your plan']]) {
    const c = ortam({ en, limits: { max: 1, used: 1, plan }, takipler: [T(1)] });
    c.ustGuncelle();
    assert.equal(c.sinir.parentNode, c.ust, 'not şeridin çocuğu');
    assert.deepEqual(c.ust.children, [c.sayac, c.ekleB, c.sinir], 'sıra: sayaç, Firma ekle (gizli), not');
    assert.equal(c.ust.hidden, false); assert.equal(c.ekleB.hidden, true); assert.equal(c.sinir.hidden, false);
    assert.equal(c.sinir.textContent, bek);
    const a = ilk(c.sinir, 'a.ck-yukselt__bag');
    assert.equal(a.href, en ? '/en/pricing' : '/fiyatlar'); assert.ok(a.hasAttribute('data-ck-yukselt'));
  }
  const p = ortam({ limits: { max: 5, used: 5, plan: 'pro' }, takipler: [1, 2, 3, 4, 5].map(T) }); p.ustGuncelle();
  assert.equal(p.sinir.parentNode, p.ust); assert.equal(p.sinir.textContent, 'Planındaki firma sınırına ulaştın.'); assert.equal(p.ekleB.hidden, true);
  const e = ortam({ en: true, limits: { max: 5, used: 5, plan: 'pro' }, takipler: [1, 2, 3, 4, 5].map(T) }); e.ustGuncelle();
  assert.equal(e.sinir.textContent, "You've reached your plan's company limit.");
  // sınır dolmadıysa not yok, Firma ekle görünür
  const b = ortam({ limits: { max: 5, used: 2, plan: 'pro' }, takipler: [T(1), T(2)] }); b.ustGuncelle();
  assert.equal(b.sinir.hidden, true); assert.equal(b.ekleB.hidden, false); assert.equal(b.sinir.textContent, '');
});

test('rrux8 B13: kökte not için ikinci boşluk yok — not kökün çocuğu değil; başarıdan sonra şeritten sonra ilk öğe yeni kart', () => {
  assert.ok(JS.includes("ust.hidden=true;sinir.hidden=true;ekle(ust,sayac,ekleB,sinir);"));
  /* tas2-radar: sahne önde, eylem bandı panelin altında */
  assert.ok(JS.includes("kok.textContent='';ekle(kok,araK,govde,ust,formK);"));
  assert.ok(!/ekle\(kok,ust,sinir/.test(JS));
  // takip kaydı başarısı: form kapanır, liste çizilir, odak yeni kartın başlığında; araya plan satırı eklenmez
  const K = kes(JS, '  function takipKaydet(');
  assert.ok(K.includes("var x=limAl(j);if(x)durum.limits=x;formKapat(false);kartDegis(yt);\n        odak(['#'+baslikId(yt),'#h-radar']);"), 'rrux12: yalnız yeni kart eklenir (kartDegis)');
  assert.ok(!/Pro ile 5|Planını yükselt|Planındaki firma/.test(K));
  // plan metinleri yalnız ustGuncelle (şerit) ve bosCiz'de (boş kart)
  const yerler = (m) => JS.split('\n').filter((s) => s.includes(m)).length;
  for (const m of ["L('Pro ile 5 firmaya kadar.'", "L('Planındaki firma sınırına ulaştın.'", "L('Planınla '+m+' firmayı takip edebilirsin.'", "L('Yönetici hesabı: firma sınırı yok.'"]) assert.equal(yerler(m), 1, m);
});

/* ---------- CSS ---------- */
test('rrux8 CSS: not şeritte (ck-yukselt dış boşluğu yok, dar ekranda tam satır); boş kart ck-durum (eski sol hizalı ızgara yok); ölü .ac-g/.ac-k yok', () => {
  assert.match(CSS, /\.rr-sinir\{display:flex;flex-wrap:wrap;align-items:center;gap:var\(--s1\) var\(--s3\);min-width:0;font:var\(--t-14\);color:var\(--ink2\)\}/);
  assert.match(CSS, /\.rr-sinir>\.ck-yukselt\{margin-block:0;font:inherit\}/);
  /* rrux13 (OZ-11.4): üst satır zeminsiz ve dolgusuz; dar ekranda yalnız sınır notu tam satır, Firma ekle tam genişlik değil */
  assert.match(CSS, /\n\.rr-ust>\.rr-sinir\{flex:1 1 100%\}/); /* tas2-radar: panel dar, her genişlikte tam satır */
  assert.ok(!/\.rr-ust>\.btn[,{]/.test(CSS) && !/\.rr-ust\{padding/.test(CSS));
  assert.match(CSS, /\.rr-bos\{min-width:0\}/);
  assert.match(CSS, /\.rr-bos \.ck-durum__metin,\.rr-bos__plan\{overflow-wrap:anywhere;text-wrap:pretty\}/, 'inceleme 2: son satırda tek kelime kalmaz');
  assert.match(CSS, /\.rr-bos \.ck-yukselt\{margin-block:0\}/, 'inceleme 4: ck-yukselt dış boşluğu ck-durum aralığına eklenmez');
  assert.match(CSS, /@media \(max-width:560px\)\{[\s\S]*?\n  \.rr-ust:has\(>\.rr-sinir:not\(\[hidden\]\)\)\{row-gap:var\(--s1\)\}/, 'inceleme 3: sınır notu alt satırda şerit sıkı');
  assert.match(CSS, /\.rr-bos \.ck-durum__ikon>\.ikon\{width:var\(--ikon-m\);height:var\(--ikon-m\);fill:none;stroke:currentColor;/);
  assert.match(CSS, /@media \(forced-colors:active\)\{[\s\S]*\.rr-bos \.ck-durum__ikon>\.ikon\{stroke:CanvasText\}/);
  assert.ok(!/\.rr-bos\{[^}]*justify-items:start/.test(CSS) && !/\.rr-bos>h2|\.rr-bos>p/.test(CSS), 'eski boş kart kuralları kalktı');
  assert.ok(!/\.ac-g|\.ac-k/.test(CSS), 'ölü aç/kapa etiket kuralları silindi');
  assert.ok(!/'ac-g'|'ac-k'/.test(JS));
  assert.ok(!/#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla)\(/.test(CSS), 'ham renk yok');
  for (const s of CSS.split('}')) if (/\.rr-(bos|sinir)/.test(s)) assert.ok(!/style=/.test(s));
});

/* ---------- kapsam ---------- */
test('rrux8 kapsam: J ≤ 900; HTML dizesi/ağ yok; plan metinleri aynen; ?v rakip-radar.js + rakip-radar.css güncel (TR + EN), eskiler yok', () => {
  assert.ok(JS.split('\n').length <= 900, 'rakip-radar.js 900 satırı aşmamalı');
  const yeni = [kes(JS, '  function bosCiz('), kes(JS, '  function ustGuncelle(')].join('\n');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|confirm\(|\.style\b|viral|kilitliMi|fiyat|iyzico/i);
  for (const m of ["L('Pro ile 5 firmaya kadar.','Up to 5 companies on Pro.')", "L('Planındaki firma sınırına ulaştın.',\"You've reached your plan's company limit.\")",
    "L('Planını yükselt','Upgrade your plan')", "L('Yönetici hesabı: firma sınırı yok.','Admin account: no company limit.')",
    "L('Planınla '+m+' firmayı takip edebilirsin.',m===1?'Your plan lets you track 1 company.':'Your plan lets you track '+m+' companies.')"]) assert.ok(JS.includes(m), m);
  assert.ok(JS.includes("return [l[j]||l[j-1],ekleB,ekleU,'#rr-ekle-bos','#h-radar'].filter(Boolean)}"), 'inceleme 5: son takip silinince odak boş karttaki Firma ekle');
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/rakip-radar.css?v=f16">'), d);
    assert.ok(!h.includes('rakip-radar.js?v=f20"') && !h.includes('rakip-radar.css?v=f10"') && !h.includes('rakip-radar.js?v=f19"') && !h.includes('rakip-radar.css?v=f9"'), d + ': eski sürüm yok');
  }
});
