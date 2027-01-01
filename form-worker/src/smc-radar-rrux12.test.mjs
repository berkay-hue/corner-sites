// node --test src/smc-radar-rrux12.test.mjs — Rakip Radarı rrux12 (YOL §rrux12, HI-3; YENİ-1'in kalan kısmı): çizim performansı. İstemci; sunucu ve göç yok.
// 1) Yalnız ilgili kart çizilir (kartDegis): silme onayı aç/kapa, tarama sonu, gönderi ekleme, takip kaydetme, takip/gönderi silme ve Geri al
//    tek kartı yeniler, ekler ya da çıkarır; öteki kartlar aynı öğe kalır. Liste yoksa ya da boşaldıysa tam çizim (ciz).
// 2) Tembel içerik (tembel): kapalı "Rakipler ve içerikler", "Daha eski içerikler" ve "Devamı" tam metni ilk açılışta çizilir.
//    Açılış kuralı: yalnız yeni ya da hata varsa açık; kullanıcının seçimi acikMap'te kalır.
// 3) Durum korunur: açık Devamı (devamMap), Daha eski (eskiMap), Rakipler ve içerikler (acikMap) ve Benzerini oluştur grubu kart
//    yeniden çizilince açık kalır; cizKoru odak kuralı kart düzeyinde aynen (odakIz).
// vm: gerçek kaynak gövdeleri, küçük sahte DOM (olay dinleyicili).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const SAYFA = { tr: oku('rakip-radari.html'), en: oku('en/competitor-radar.html') };

/* `bas` ile başlayan function … { … } gövdesi (dize ve düzenli ifade içindeki parantezler sayılmaz) */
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

/* ---------- küçük sahte DOM: olay dinleyicisi, odak, isConnected ---------- */
const belge = { aktif: null, kok: null };
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.a = {}; this.children = []; this.parentNode = null; this._t = ''; this.hidden = false; this.open = false; this.on = {}; }
  setAttribute(k, v) { this.a[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  get className() { return this.a.class || ''; }
  set className(v) { this.a.class = v; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  appendChild(c) { if (c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); if (c.tagName === 'FRAG') { c.children.slice().forEach((x) => this.appendChild(x)); return c; } c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { if (c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  replaceChild(y, e) { const i = this.children.indexOf(e); if (y.parentNode && y.parentNode.removeChild) y.parentNode.removeChild(y); y.parentNode = this; this.children[i] = y; e.parentNode = null; return e; }
  get firstChild() { return this.children[0] || null; }
  get isConnected() { for (let n = this; n; n = n.parentNode) if (n === belge.kok) return true; return false; }
  contains(x) { for (let n = x; n; n = n.parentNode) if (n === this) return true; return false; }
  closest(s) { for (let n = this; n && n instanceof El; n = n.parentNode) if (eslesir(n, s)) return n; return null; }
  addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); }
  focus() { belge.aktif = this; }
  /* tarayıcı sırası: summary tıklaması (dinleyiciler) → details açılır/kapanır → toggle (zaman uyumsuz; burada hemen) */
  tikla() { (this.on.click || []).forEach((f) => f({ target: this })); const dt = this.parentNode; if (this.tagName === 'SUMMARY' && dt && dt.tagName === 'DETAILS') { dt.open = !dt.open; (dt.on.toggle || []).forEach((f) => f({})); } }
}
const metin = (t) => ({ nodeType: 3, textContent: String(t), parentNode: null });
function eslesir(e, p) {
  return p.split(',').some((q) => {
    q = q.trim(); const t = /^[a-z0-9]+/i.exec(q);
    if (t && e.tagName !== t[0].toUpperCase()) return false;
    for (const m of q.matchAll(/\.([\w-]+)/g)) if (!(' ' + e.className + ' ').includes(' ' + m[1] + ' ')) return false;
    for (const m of q.matchAll(/#([\w-]+)/g)) if (e.id !== m[1]) return false;
    for (const m of q.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) if (m[2] == null ? !(m[1] in e.a) : e.getAttribute(m[1]) !== m[2]) return false;
    return true;
  });
}
function hepsi(k, s, l = []) { for (const c of k.children) { if (c instanceof El) { if (eslesir(c, s)) l.push(c); hepsi(c, s, l); } } return l; }
const ilk = (k, s) => hepsi(k, s)[0] || null;

/* ---------- ortam: üst düzey (tembel dahil) + kart çizimi + kartDegis/cizKoru/odakIz/silSorAc/kartYenile gerçek; liste çizimi (ciz) sade ---------- */
const UST = JS.slice(JS.indexOf("'use strict';") + "'use strict';".length, JS.indexOf('window.smcRadarBasla=function(a){'));
const IC = ['baslikId', 'rBaslikId', 'sec', 'takipBul', 'rakipBul', 'rakipTakip', 'kartBul', 'otoR', 'rHata', 'hicTaranmadi', 'ilkNot', 'cip', 'durumCip', 'zamanMetin', 'taraUygun', 'taraNeden',
  'ikonB', 'takipCiz', 'rakipCiz', 'liNeden', 'sosyalSatirlar', 'sosyalCiz', 'ogeler', 'bulgular', 'bulguMetin', 'listeEl', 'sahneBaslik', 'doldurCiz', 'taraBekle', 'sahneCiz', 'ckBaslat', 'sahneYenile', 'satirAd', 'satirCiz', 'digerCiz', 'begeniYaz', 'taraMesgul', 'erkenMetin',
  'araGor', 'odakIz', 'cizKoru', 'kartDegis', 'kartYenile', 'silSorAc', 'silSorKapat', 'rakipGit'];
function ortam({ takipler = [], en = false } = {}) {
  const govde = new El('div'), body = new El('body'), araK = new El('div'), araI = new El('input'), dis = new El('button');
  belge.kok = body; belge.aktif = null; body.appendChild(araK); body.appendChild(govde); body.appendChild(dis); dis.setAttribute('id', 'dis');
  const document = {
    documentElement: { getAttribute: (k) => (k === 'lang' ? (en ? 'en' : 'tr') : null) }, body,
    createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: metin, createDocumentFragment: () => new El('frag'),
    get activeElement() { return belge.aktif || body; },
  };
  const c = { document, window: {}, URL, Date, Math, JSON, String, Array, Object, isFinite, Promise, Error, HEPSI: hepsi, El, govde, body, araK, araI, dis, cizSay: 0, benzerAcildi: [], benzerKapandi: 0, odaklar: [], araSay: 0 };
  vm.createContext(c);
  vm.runInContext(UST, c);
  vm.runInContext([`var durum={limits:{max:5,used:1,plan:"pro"},takipler:[],oto:{li:true}},taraniyor={},sonuclar={},silSor=null,silSorEsc=null,acikMap={},eskiMap={},devamMap={},kanalMap={},acik=null,sorgu='',secFirma='',kok={classList:{toggle:function(){}}};`,
    'function $(s,k){return HEPSI(k||body,s)[0]||null} function $$(s,k){return HEPSI(k||body,s)}',
    'function esc(x){return String(x)} function araUygula(){araSay++} function silSorKayit(id){silSor=id}',
    'function odak(l){for(var i=0;i<l.length;i++){var x=typeof l[i]==="string"?$(l[i]):l[i];if(x&&x.isConnected){x.focus();odaklar.push(x);return x}}return null}',
    'function benzerKapat(){benzerKapandi++;acik=null} function benzerAc(b,odaksiz){benzerAcildi.push([b,odaksiz]);acik={b:b,m:new El("div")}}',
    'function ciz(){cizSay++;govde.textContent="";araGor();govde.appendChild(sahneCiz());var l=el("div","rr-liste");durum.takipler.forEach(function(t){l.appendChild(takipCiz(t))});govde.appendChild(l)}',
    satir('  var LI_NEDEN='), satir('  var SAHNE_ILK='), ...IC.map((a) => kes(JS, '  function ' + a + '('))].join('\n'), c);
  c.durum.takipler = takipler;
  if (takipler.length) c.ciz();
  c.kart = (id) => ilk(govde, `.rr-takip[data-takip="${id}"]`);
  return c;
}
const N = Date.now(), G = 864e5, H = 36e5;
const UZUN = 'Uzun gönderi metni. '.repeat(14);
const RAK = (id, tid, o = {}) => ({ id, takip_id: tid, ad: 'Rakip ' + id, web: 'https://r' + id + '.example', feed: '', ig: '', li: '', otomatik: true, yeni7: 0, icerik: [], kayitlar: [], ...o,
  durum: { son_tarama: N - 3 * G, sonraki: N + 4 * G, son_hata: '', kaynak: 'rss', tara_ne_zaman: 0, li_oto: false, li_son: 0, li_hata: '', li_bul: '', ...(o.durum || {}) } });
const TAK = (id, rakipler, o = {}) => ({ id, firma: 'Firma ' + id, sira: id, kapsam_disi: false, yeni7: 0, rakipler, ...o });
const BLOG = (id, k, yeni) => ({ id, kanal: 'blog', baslik: 'Yazı ' + id, link: 'https://x.example/' + id, tarih: new Date(N - k * G).toISOString().slice(0, 10), ilk_gorulme: N - k * G, yeni: !!yeni });
const KAY = (id, k, o = {}) => ({ id, kanal: 'instagram', link: 'https://www.instagram.com/p/K' + id + '/', metin: UZUN, tarih: new Date(N - k * G).toISOString().slice(0, 10), created_at: N - k * G, begeni: false, ...o });
/* tas2-radar: içerik firma kartında değil tek sahnede (.tr-sahne: büyük kart + "Diğer yeniler" + tek "Daha eski içerikler"); rakip satırları kart açılırında kaldı.
   Korunan kurallar aynı: tembel çizim, harita ile açık kalma, odağın aynı öğeye dönmesi, yalnız değişen kartın çizilmesi. kartSahne: kart + sahne birlikte */
const kartSahne = (c, t) => { c.durum.takipler = [t]; const d = new El('div'); d.appendChild(c.takipCiz(t)); d.appendChild(c.sahneCiz()); return d; };
const sahne = (c) => ilk(c.govde, '.tr-sahne');
/* yeni içerikli rakip: 2 yeni blog + 5 eski blog + 1 yeni uzun kayıt (Devamı) + 1 eski uzun kayıt */
const DOLU = (id, tid) => RAK(id, tid, { icerik: [BLOG(id * 100 + 1, 1, true), BLOG(id * 100 + 2, 2, true), ...[3, 4, 5, 6, 7].map((k) => BLOG(id * 100 + k, 10 + k))],
  kayitlar: [KAY(id * 100 + 50, 2, { yeni: true }), KAY(id * 100 + 51, 20, { yeni: false })] });

/* ---------- 2) tembel içerik ---------- */
test('rrux12 tembel: kapalıyken yalnız summary; summary tıklaması (açılmadan önce) bir kez doldurur; toggle yedek; ac → hemen; rrDoldur', () => {
  const c = ortam();
  let n = 0; const yap = () => { const dt = c.el('details', 'x'), sm = c.el('summary'); dt.appendChild(sm); return dt; };
  const a = yap(); c.tembel(a, false, () => { n++; a.appendChild(c.el('p', 'ic')); });
  assert.equal(a.open, false); assert.equal(a.children.length, 1, 'kapalıyken içerik yok'); assert.equal(n, 0);
  a.firstChild.tikla(); assert.equal(a.open, true); assert.equal(n, 1); assert.equal(a.children.length, 2);
  a.firstChild.tikla(); a.firstChild.tikla(); assert.equal(n, 1, 'bir kez çizilir (kapat/aç yeniden çizmez)');
  /* toggle yedek (ör. sayfada bul açtı): açıksa doldurur */
  let m = 0; const b = yap(); c.tembel(b, false, () => { m++; }); b.open = true; b.on.toggle.forEach((f) => f({})); assert.equal(m, 1);
  /* ac: hemen açık ve dolu */
  let k = 0; const d = yap(); c.tembel(d, true, () => { k++; }); assert.equal(d.open, true); assert.equal(k, 1);
  /* rrDoldur: kodla açan için */
  let r = 0; const e = yap(); c.tembel(e, false, () => { r++; }); e.rrDoldur(); e.rrDoldur(); assert.equal(r, 1);
  assert.ok(kes(JS, 'function tembel(').includes("var sm=dt.firstChild;sm.addEventListener('click',function(){if(!dt.open)f()});dt.addEventListener('toggle',function(){if(dt.open)f()})"));
});

/* tas2-radar: yeni içerik artık sahnede olduğundan kartı açmaz (aynı içerik iki kez görünmesin); kartı yalnız kaynak hatası ya da kullanıcı açar */
test('rrux12 açılış kuralı: "Rakipler" yalnız hata varsa açık (içerik ya da yeni tek başına açmaz); kapalıysa rakipler çizilmez, açılınca çizilir; seçim acikMap\'te', () => {
  const c = ortam();
  const ic = () => [RAK(1, 1, { icerik: [BLOG(5, 20, false)] })];
  // yalnız eski içerik: kapalı, rakip listesi yok
  let k = c.takipCiz(TAK(1, ic()));
  const dt = ilk(k, 'details.rr-son');
  assert.equal(dt.open, false); assert.equal(ilk(k, '.rr-rakip-liste'), null); assert.equal(hepsi(k, '.rr-rakip').length, 0);
  dt.firstChild.tikla();
  assert.equal(dt.open, true); assert.equal(hepsi(k, '.rr-rakip').length, 1, 'ilk açılışta çizildi'); assert.equal(c.acikMap['1'], true, 'seçim haritada');
  // yeni (yeni7 > 0) → kapalı
  k = ortam().takipCiz(TAK(1, ic(), { yeni7: 2 })); assert.equal(ilk(k, 'details.rr-son').open, false); assert.equal(hepsi(k, '.rr-rakip').length, 0);
  // hata → açık
  k = ortam().takipCiz(TAK(1, [RAK(1, 1, { durum: { son_hata: 'zaman' } })])); assert.equal(ilk(k, 'details.rr-son').open, true);
  // kullanıcı kapattıysa (acikMap false) hata olsa da kapalı ve boş
  const c2 = ortam(); c2.acikMap['1'] = false; k = c2.takipCiz(TAK(1, [RAK(1, 1, { durum: { son_hata: 'zaman' } })]));
  assert.equal(ilk(k, 'details.rr-son').open, false); assert.equal(hepsi(k, '.rr-rakip').length, 0);
  // kaynak: icVar kalktı
  const TC = kes(JS, '  function takipCiz(');
  assert.ok(TC.includes('ac=acikMap[id]!==undefined?acikMap[id]:t.rakipler.some(rHata)'));
  assert.ok(!/icVar/.test(JS));
});

test('rrux12 Daha eski + Devamı: kapalıyken satırlar / tam metin çizilmez; açılınca çizilir; haritalar (eskiMap, devamMap) yeniden çizimde açık tutar', () => {
  const c = ortam();
  const t = TAK(1, [DOLU(1, 1)], { yeni7: 3 });
  let k = kartSahne(c, t);
  const eski = ilk(k, 'details.rr-eski');
  assert.equal(eski.firstChild.textContent, 'Daha eski içerikler (6)'); assert.equal(eski.children.length, 1, 'kapalı: yalnız summary');
  assert.equal(hepsi(k, 'li.rr-satir').length, 3, 'yalnız yeniler çizili (2 blog + 1 kayıt)');
  /* rrux13 (UX-2): Devamı satırın açılır alanı (düğme, aria-expanded + aria-controls = başlık); kapalıyken başlıkta kısa metin, tam metin DOM'da yok */
  const dv = ilk(ilk(k, 'ul.rr-icerik') || k, 'button.rr-devam'), bm = (x) => ilk(x.closest('li.rr-satir'), 'span.rr-baslik__metin');
  assert.equal(dv.textContent, 'Devamı'); assert.equal(dv.getAttribute('aria-expanded'), 'false');
  assert.equal(dv.getAttribute('aria-controls'), ilk(dv.closest('li.rr-satir'), '.rr-baslik').id);
  assert.ok(bm(dv).textContent.length <= 101 && bm(dv).textContent.endsWith('…'), 'kısa metin');
  assert.ok(!hepsi(k, 'span.rr-baslik__metin').some((x) => x.textContent === UZUN), 'tam metin DOM\'da yok');
  dv.tikla(); assert.equal(bm(dv).textContent, UZUN, 'tam metin açılınca'); assert.equal(dv.getAttribute('aria-expanded'), 'true'); assert.equal(c.devamMap['1-kayit-150'], true);
  eski.firstChild.tikla(); assert.equal(hepsi(eski, 'li.rr-satir').length, 6); assert.equal(c.eskiMap.sahne, true);
  // eski içindeki Devamı da tembel
  const dv2 = hepsi(eski, 'button.rr-devam')[0]; assert.equal(dv2.getAttribute('aria-expanded'), 'false');
  dv2.tikla();
  // yeniden çizim: üçü de açık ve dolu
  k = kartSahne(c, t);
  const e2 = ilk(k, 'details.rr-eski'), d2 = hepsi(k, 'button.rr-devam');
  assert.equal(e2.open, true); assert.equal(hepsi(e2, 'li.rr-satir').length, 6);
  assert.deepEqual(d2.map((x) => [x.getAttribute('aria-expanded'), bm(x).textContent === UZUN]), [['true', true], ['true', true]]);
  // kullanıcı Devamı'nı kapattıysa kapalı kalır
  d2[0].tikla(); assert.equal(c.devamMap['1-kayit-150'], false);
  assert.equal(ilk(kartSahne(c, t), 'button.rr-devam').getAttribute('aria-expanded'), 'false');
  // içerik ve kayıt kimliği çakışsa da anahtar ayrı (tip)
  assert.ok(kes(JS, '  function satirCiz(').includes("dk=idK(id)+'-'+o.tip+'-'+idK(kid)"));
});

/* ---------- 1) yalnız ilgili kart ---------- */
test('rrux12 kartDegis: yalnız t\'nin kartı yerinde yeniden çizilir; öteki kartlar aynı öğe; arama yeniden uygulanır; tam çizim yok', () => {
  const c = ortam({ takipler: [TAK(1, [DOLU(1, 1)], { yeni7: 1 }), TAK(2, [DOLU(2, 2)], { yeni7: 1 }), TAK(3, [DOLU(3, 3)], { yeni7: 1 })] });
  const k1 = c.kart(1), k2 = c.kart(2), k3 = c.kart(3), cz = c.cizSay, ar = c.araSay;
  c.durum.takipler[1].firma = 'Yeni ad';
  c.kartDegis(c.durum.takipler[1]);
  assert.equal(c.cizSay, cz, 'tam çizim yok');
  assert.equal(c.kart(1), k1); assert.equal(c.kart(3), k3); assert.notEqual(c.kart(2), k2);
  assert.equal(ilk(c.kart(2), 'h2').textContent, 'Yeni ad');
  assert.deepEqual(hepsi(c.govde, '.rr-takip').map((x) => x.getAttribute('data-takip')), ['1', '2', '3'], 'sıra aynı');
  assert.equal(c.araSay, ar + 1, 'arama süzgeci yeni karta uygulanır');
});

test('rrux12 kartDegis: listeden çıkan takip kartı kaldırılır, geri konan sırasına eklenir; arama kutusu 2+ firmada; liste boşalınca tam çizim', () => {
  const c = ortam({ takipler: [TAK(1, [RAK(1, 1)]), TAK(2, [RAK(2, 2)]), TAK(3, [RAK(3, 3)])] });
  const k1 = c.kart(1), k3 = c.kart(3), cz = c.cizSay;
  const t2 = c.durum.takipler.splice(1, 1)[0];
  c.kartDegis(t2);
  assert.equal(c.kart(2), null); assert.equal(c.kart(1), k1); assert.equal(c.kart(3), k3); assert.equal(c.cizSay, cz);
  c.durum.takipler.splice(1, 0, t2); c.kartDegis(t2);
  assert.deepEqual(hepsi(c.govde, '.rr-takip').map((x) => x.getAttribute('data-takip')), ['1', '2', '3'], 'eski yerine');
  assert.equal(c.kart(1), k1); assert.equal(c.kart(3), k3);
  // 2 → 1 firma: arama kutusu gizlenir, sorgu silinir
  c.sorgu = 'x'; vm.runInContext("sorgu='x';araI.value='x'", c);
  const t3 = c.durum.takipler.pop(); c.kartDegis(t3); const t1 = c.durum.takipler.shift(); c.kartDegis(t1);
  assert.equal(c.araK.hidden, true); assert.equal(vm.runInContext('sorgu', c), ''); assert.equal(c.araI.value, '');
  // son takip de gidince boş durum (tam çizim)
  const son = c.durum.takipler.pop(); c.kartDegis(son); assert.equal(c.cizSay, cz + 1);
  // takip yoksa (null) güvenli: tam çizim
  c.kartDegis(null); assert.equal(c.cizSay, cz + 2);
});

test('rrux12 kartDegis: kart içindeki açık Benzerini oluştur grubu yenilenen sahnede odak taşımadan aynı içerikte yeniden açılır (hangi firmanın kartı değişirse değişsin)', () => {
  const c = ortam({ takipler: [TAK(1, [DOLU(1, 1)], { yeni7: 1 }), TAK(2, [DOLU(2, 2)], { yeni7: 1 })] });
  const b = ilk(sahne(c), '[data-rr="benzer"]');
  vm.runInContext('acik={b:arguments_b,m:new El("div")}'.replace('arguments_b', 'govdeB'), Object.assign(c, { govdeB: b }));
  c.kartDegis(c.durum.takipler[0]);
  assert.equal(c.benzerKapandi, 1);
  const [nb, odaksiz] = c.benzerAcildi.at(-1);
  assert.notEqual(nb, b); assert.ok(sahne(c).contains(nb)); assert.equal(odaksiz, true);
  assert.equal(nb.getAttribute('data-kid'), b.getAttribute('data-kid'));
  // tas2-radar: içerik öteki firmanın da olsa sahne bütünüyle yenilenir; grup yine aynı içerikte, odaksız açılır
  const b2 = hepsi(sahne(c), '[data-rr="benzer"]').find((x) => x.getAttribute('data-id') === '2'); vm.runInContext('acik={b:govdeB2,m:new El("div")}', Object.assign(c, { govdeB2: b2 }));
  c.kartDegis(c.durum.takipler[0]); const [nb2, od2] = c.benzerAcildi.at(-1);
  assert.notEqual(nb2, b2); assert.ok(sahne(c).contains(nb2)); assert.equal(nb2.getAttribute('data-kid'), b2.getAttribute('data-kid')); assert.equal(od2, true);
  // benzerAc odaksız: ilk seçeneğe odak verilmez
  assert.ok(kes(JS, '  function benzerAc(').includes("var ilk=$('button',g);if(ilk&&!odaksiz)ilk.focus();"));
});

test('rrux12 odak (cizKoru kuralı kart düzeyinde): kaldırılan karttaki odak aynı öğeye; öteki karttaki odak yerinde; benzer-git türüyle; "Rakipler ve içerikler" başlığı', () => {
  const c = ortam({ takipler: [TAK(1, [DOLU(1, 1)], { yeni7: 1 }), TAK(2, [DOLU(2, 2)], { yeni7: 1 })] });
  // kart içindeki Beğen → yeni karttaki Beğen
  const bg = ilk(sahne(c), '[data-rr="begen"]'); bg.focus();
  c.cizKoru(null, c.durum.takipler[0]);
  const y = c.document.activeElement; assert.notEqual(y, bg); assert.equal(y.getAttribute('data-rr'), 'begen'); assert.ok(sahne(c).contains(y)); assert.equal(y.getAttribute('data-kid'), bg.getAttribute('data-kid'));
  // tas2-radar: tarama biterken odak sahnedeyse de (Devamı, Daha eski) aynı öğeye döner, Şimdi tara'ya ya da sayfa başına kaçmaz
  const dv = ilk(sahne(c), 'button.rr-devam'); dv.focus(); c.kartYenile(c.durum.takipler[0], null);
  assert.notEqual(c.document.activeElement, dv); assert.equal(c.document.activeElement.getAttribute('data-rr'), 'devam'); assert.equal(c.document.activeElement.getAttribute('data-kid'), dv.getAttribute('data-kid'));
  const es = ilk(sahne(c), 'details.rr-eski').firstChild; es.focus(); c.kartYenile(c.durum.takipler[0], null);
  assert.notEqual(c.document.activeElement, es); assert.equal(c.document.activeElement, ilk(sahne(c), 'details.rr-eski').firstChild);
  // öteki kartta odak: yerinde (öğe aynı)
  const d2 = ilk(c.kart(2), '[data-rr="duzenle"]'); d2.focus(); const n = c.odaklar.length;
  c.cizKoru(null, c.durum.takipler[0]); assert.equal(c.document.activeElement, d2); assert.equal(c.odaklar.length, n, 'odak çağrısı yok');
  // benzer-git: aynı tür seçeneği
  const g = c.el('button', null, 'LinkedIn', { 'data-rr': 'benzer-git', 'data-id': '1', 'data-kid': '150', 'data-tur': 'linkedin' });
  const f = c.odakIz(g); const g2 = c.el('button', null, 'Görsel', { 'data-rr': 'benzer-git', 'data-id': '1', 'data-kid': '150', 'data-tur': 'gorsel' }), g3 = c.el('button', null, 'LinkedIn', { 'data-rr': 'benzer-git', 'data-id': '1', 'data-kid': '150', 'data-tur': 'linkedin' });
  const m = c.el('div', 'rr-benzer'); m.appendChild(g2); m.appendChild(g3); c.kart(1).appendChild(m);
  assert.equal(f(), g3);
  // "Rakipler ve içerikler" summary → aynı karttaki yeni summary
  const sm = ilk(c.kart(2), 'details.rr-son').firstChild; sm.focus();
  c.kartYenile(c.durum.takipler[1], null);
  assert.equal(c.document.activeElement.tagName, 'SUMMARY'); assert.notEqual(c.document.activeElement, sm); assert.ok(c.kart(2).contains(c.document.activeElement));
});

test('rrux12 silme onayı aç/kapa: yalnız o kart çizilir (öteki kart aynı öğe), öteki karttaki açık onay kalkar, odak Vazgeç; kapanış yeniden çizmez', () => {
  const c = ortam({ takipler: [TAK(1, [RAK(1, 1)]), TAK(2, [RAK(2, 2)])] });
  const k1 = c.kart(1), cz = c.cizSay;
  c.silSorAc('2');
  assert.equal(c.cizSay, cz); assert.equal(c.kart(1), k1);
  assert.equal(hepsi(c.govde, '.rr-sil-sor').length, 1); assert.equal(c.document.activeElement.getAttribute('data-rr'), 'sil-vazgec');
  const k2 = c.kart(2);
  c.silSorAc('1');
  assert.equal(hepsi(c.govde, '.rr-sil-sor').length, 1, 'tek onay'); assert.ok(c.kart(1).contains(ilk(c.govde, '.rr-sil-sor')));
  assert.equal(c.kart(2), k2, 'öteki kart yeniden çizilmedi (onay yalnız kaldırıldı)');
  const k1b = c.kart(1); c.silSorKapat('1');
  assert.equal(c.kart(1), k1b); assert.equal(hepsi(c.govde, '.rr-sil-sor').length, 0); assert.equal(c.cizSay, cz);
});

test('rrux12 tarama sonu (kartYenile): yalnız bu kart; açık Devamı, Daha eski ve Rakipler ve içerikler korunur; odak kuralı aynı', () => {
  const c = ortam({ takipler: [TAK(1, [DOLU(1, 1)], { yeni7: 1 }), TAK(2, [DOLU(2, 2)], { yeni7: 1 })] });
  const k2 = c.kart(2), cz = c.cizSay;
  ilk(c.kart(1), 'details.rr-son').firstChild.tikla(); ilk(sahne(c), 'button.rr-devam').tikla(); ilk(sahne(c), 'details.rr-eski').firstChild.tikla();
  const b = ilk(c.kart(1), '[data-rr="tara"]'); b.focus();
  c.kartYenile(c.durum.takipler[0], b);
  assert.equal(c.cizSay, cz); assert.equal(c.kart(2), k2);
  const k1 = c.kart(1);
  assert.equal(ilk(k1, 'details.rr-son').open, true); const sh = sahne(c); assert.equal(ilk(sh, 'details.rr-eski').open, true); assert.equal(ilk(sh, 'button.rr-devam').getAttribute('aria-expanded'), 'true');
  assert.equal(ilk(ilk(sh, 'button.rr-devam').closest('li.rr-satir'), 'span.rr-baslik__metin').textContent, UZUN, 'tam metin çizili');
  assert.equal(c.document.activeElement.getAttribute('data-rr'), 'tara', 'odak Şimdi tara (bekleme yoksa)');
});

test('rrux12 rakipGit: kapalı "Rakipler ve içerikler" açılır ve içi hemen çizilir (başlığa odak)', () => {
  const c = ortam({ takipler: [TAK(1, [RAK(7, 1, { icerik: [BLOG(5, 20)] })])] });
  const dt = ilk(c.kart(1), 'details.rr-son'); assert.equal(dt.open, false); assert.equal(ilk(c.govde, '#rr-r-7-b'), null);
  c.rakipGit(7);
  assert.equal(dt.open, true); assert.equal(c.acikMap['1'], true); assert.equal(c.document.activeElement.id, 'rr-r-7-b');
});

/* ---------- kaynak eşlemesi: çağıranlar kart düzeyinde ---------- */
test('rrux12 kaynak: silme onayı, silme, Geri al, silme hatası, gönderi ekleme, takip kaydetme ve tarama sonu kartDegis ile; tam çizim yalnız yükleme / boş durum / yarış yolunda', () => {
  const f = (a) => kes(JS, '  function ' + a + '(');
  assert.ok(f('silSorAc').includes("silSor=id;kartDegis(takipBul(id));"));
  assert.ok(f('silAc').includes("bekleyen=p;ustGuncelle();kartDegis(tur==='takip'?t:rakipTakip(r));"));
  assert.ok(f('geriAl').includes("geriKoy(p);ustGuncelle();kartDegis(p.tur==='takip'?p.x:rakipTakip(rakipBul(p.rid)));"));
  assert.ok(f('silGonder').includes("geriKoy(p);ustGuncelle();cizKoru(null,p.tur==='takip'?p.x:rakipTakip(rakipBul(p.rid)));"));
  assert.ok(f('kayitKaydet').includes('if(t)acikMap[str(t.id)]=true;kartDegis(t);'));
  assert.ok(f('takipKaydet').includes('formKapat(false);kartDegis(yt);'));
  assert.ok(f('kartYenile').includes('kartDegis(t);'));
  assert.ok(f('rakipGit').includes('if(dt.rrDoldur)dt.rrDoldur()'));
  for (const a of ['silSorAc', 'silAc', 'geriAl', 'kayitKaydet', 'kartYenile', 'begen', 'tara']) assert.ok(!/(^|[^\w])ciz\(\)/.test(f(a)), a + ': tam çizim yok');
  // arama hâlâ yeniden çizmez
  assert.ok(!/ciz\(/.test(f('araUygula')));
});

/* ---------- kapsam ---------- */
test('rrux12 kapsam: J ≤ 900 satır; HTML dizesi / satır içi stil / ağ yok; metinler aynı; ?v rakip-radar.js güncel (TR + EN), css değişmedi; eskiler yok', () => {
  assert.ok(JS.split('\n').length <= 900, 'rakip-radar.js 900 satırı aşmamalı');
  assert.ok(!/innerHTML|insertAdjacentHTML|outerHTML|\.style\.|setAttribute\('style'|fetch\(|XMLHttpRequest|confirm\(/.test(JS));
  /* tas2-radar: açılırda içerik kalmadı → başlık "Rakipler"; daha eski sayısı sahnede */
  for (const m of ["L('Rakipler ('+n+')','Competitors ('+n+')')", "L('Daha eski içerikler ('+eski.length+')',eski.length===1?'1 older post':eski.length+' older posts')", "L('Devamı','Show more')",
    "L('Bu firmanın takibi silinsin mi?','Delete tracking for this company?')", "L('Üreticide yazdırınca hakkından düşer.','Your allowance is used only when you generate.')"]) assert.ok(JS.includes(m), m);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/rakip-radar.css?v=f16">'), d);
    assert.ok(!h.includes('rakip-radar.js?v=f27"') && !h.includes('rakip-radar.js?v=f24"') && !h.includes('rakip-radar.js?v=f23"') && !h.includes('rakip-radar.js?v=f22"'), d + ': eski sürüm yok');
  }
  assert.ok(!/Viral|kilitliMi/.test(JS));
});
