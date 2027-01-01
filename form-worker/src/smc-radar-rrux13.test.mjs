// node --test src/smc-radar-rrux13.test.mjs — Rakip Radarı rrux13 (YOL §rrux13; UX-5, OZ-11.2–11.5, UX-2, Ç6): içerik önce, kart başı tek satır,
// satır ailesi. İstemci; sunucu ve göç yok.
// 1) Üst bölge: sayaç + Firma ekle tek satır, zeminsiz (sayaç 13 px --ink2); 390'da Firma ekle tam genişlik değil; arama yalnız 4+ takipte,
//    kitin ck-ara alanı, görünür etiket ck-gizli; giriş cümlesi aynen.
// 2) Kart başı: "n rakip · Son tarama {gün}" (adlar rakip bloklarında); Sonraki tarama / Yeniden tarama yalnız devre dışı Şimdi tara'nın
//    açıklaması (aria-describedby). Kartta tek tarih biçimi (yalnız gün; saat <time title>), rozetler ≤ 3 sözcük.
// 3) Yeni varken içerik önce: rakip adı + kaynak satırı tek ikincil satır; sosyal açıklama "Kanal durumu" details'ında; Gönderi ekle dışarıda.
// 4) Satır ailesi: .rows > .rw; başlık / metin özeti satırın kendisi (dış bağlantı, sonda ↗); meta "Kanal · Yeni · gün"; LinkedIn/Instagram
//    metni 2 satırda kesilir, Devamı açılır alan; sağda tek Benzerini oluştur; Beğen ve Sil kitin "Diğer" menüsünde (klavye + Esc kitte).
// 5) rakip-radar.js 900 satır sınırı: örnek veri (#ornek) rakip-radar-ornek.js'e taşındı (ağ yok), J'den önce yüklenir.
// 6) İnceleme: bekleme notunda bugün/yarın saatli; Devamı ok ikonu; başlık kimliğinde tip; geniş ekranda eylem sütunu hizası ve ↗ metnin ardında;
//    dar ekranda blog düğmesi iki satır, site satırı 20 px; forced-colors dar ekranda yalnız üst çizgi.
// vm: gerçek kaynak gövdeleri, küçük sahte DOM (olay dinleyicili; smc-radar-rrux12 ile aynı).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const SAYFA = { tr: oku('rakip-radari.html'), en: oku('en/competitor-radar.html') };
const CSS = oku('assets/rakip-radar.css'), ORN = oku('assets/rakip-radar-ornek.js');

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
/* tas2-radar: içerik satırları firma kartında değil tek sahnede. kartSahne: kart + sahne; kartSatir: kart + bütün içerik küçük satır olarak (satır kuralları için) */
const kartSahne = (c, t) => { c.durum.takipler = [t]; const d = new El('div'); d.appendChild(c.takipCiz(t)); d.appendChild(c.sahneCiz()); return d; };
const kartSatir = (c, t) => { const d = new El('div'); d.appendChild(c.takipCiz(t)); t.rakipler.forEach((r) => d.appendChild(c.listeEl(c.ogeler(r).map((o) => ({ r, o }))))); return d; };
const UZUN = 'Uzun gönderi metni. '.repeat(14);
const RAK = (id, tid, o = {}) => ({ id, takip_id: tid, ad: 'Rakip ' + id, web: 'https://r' + id + '.example', feed: '', ig: '', li: '', otomatik: true, yeni7: 0, icerik: [], kayitlar: [], ...o,
  durum: { son_tarama: N - 3 * G, sonraki: N + 4 * G, son_hata: '', kaynak: 'rss', tara_ne_zaman: 0, li_oto: false, li_son: 0, li_hata: '', li_bul: '', ...(o.durum || {}) } });
const TAK = (id, rakipler, o = {}) => ({ id, firma: 'Firma ' + id, sira: id, kapsam_disi: false, yeni7: 0, rakipler, ...o });
const BLOG = (id, k, yeni) => ({ id, kanal: 'blog', baslik: 'Yazı ' + id, link: 'https://x.example/' + id, tarih: new Date(N - k * G).toISOString().slice(0, 10), ilk_gorulme: N - k * G, yeni: !!yeni });
const KAY = (id, k, o = {}) => ({ id, kanal: 'instagram', link: 'https://www.instagram.com/p/K' + id + '/', metin: UZUN, tarih: new Date(N - k * G).toISOString().slice(0, 10), created_at: N - k * G, begeni: false, ...o });
/* yeni içerikli rakip: 2 yeni blog + 5 eski blog + 1 yeni uzun kayıt (Devamı) + 1 eski uzun kayıt */
const DOLU = (id, tid) => RAK(id, tid, { icerik: [BLOG(id * 100 + 1, 1, true), BLOG(id * 100 + 2, 2, true), ...[3, 4, 5, 6, 7].map((k) => BLOG(id * 100 + k, 10 + k))],
  kayitlar: [KAY(id * 100 + 50, 2, { yeni: true }), KAY(id * 100 + 51, 20, { yeni: false })] });


/* görünen gün (kartta tek biçim) ve CSS blokları */
const gun = (c, x) => c.tarihEl(x).textContent;
const gunS = (c, x) => c.tarihEl(x, null, true).textContent; /* inceleme 2: bekleme notunda bugün/yarın saatli */
function blok(css, bas) { const i = css.indexOf(bas); assert.ok(i >= 0, bas); let d = 0; for (let j = css.indexOf('{', i); j < css.length; j++) { if (css[j] === '{') d++; else if (css[j] === '}' && --d === 0) return css.slice(i, j + 1); } return ''; }
const DAR = blok(CSS, '@media (max-width:560px){'), FORCED = blok(CSS, '@media (forced-colors:active){');
const kural = (sec) => { const m = CSS.match(new RegExp('(^|\\n)' + sec.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}')); assert.ok(m, sec); return m[2]; };
const LIC = (x) => 'https://www.linkedin.com/company/' + x + '/';

/* ---------- 1) üst bölge ---------- */
test('rrux13 üst bölge (UX-5, OZ-11.4): sayaç + Firma ekle tek satır, zeminsiz; sayaç 13 px --ink2; dar ekranda Firma ekle tam genişlik değil', () => {
  const u = kural('.rr-ust');
  assert.match(u, /display:flex/); assert.match(u, /justify-content:space-between/);
  assert.doesNotMatch(u, /background|padding|border-radius/, 'zemin / dolgu yok');
  assert.equal(kural('.rr-sayac'), 'font:var(--t-13);color:var(--ink2);font-variant-numeric:tabular-nums');
  assert.ok(!/\.rr-ust>\.btn/.test(CSS), 'C:130 kuralı (Firma ekle tam genişlik) kalktı');
  /* tas2-radar: .rr-ust panelin eylem bandı; sınır notu her genişlikte tam satır (artık yalnız dar ekranda değil) */
  assert.match(CSS, /\n\.rr-ust>\.rr-sinir\{[^}]*flex:1 1 100%/, 'yalnız sınır notu tam satır');
  assert.ok(!/\.rr-ust\{[^}]*padding/.test(DAR));
  /* gri zemin (--yuzey-2) yalnız tarama bekleme kutusunda kalır (iskelet = ikincil yüzey; rrux11/12 notu kararı) */
  const gri = CSS.split('\n').filter((x) => x.includes('var(--yuzey-2)')).map((x) => x.slice(0, x.indexOf('{')));
  assert.deepEqual(gri, ['.ck-uyari.rr-sonuc--bekle']);
  /* giriş cümlesi (H:75) aynen */
  assert.ok(SAYFA.tr.includes('Rakiplerinin blog yazılarını ve sosyal medya gönderilerini tek yerde izle; beğendiğinden benzerini oluştur.'));
  assert.ok(SAYFA.en.includes('Follow your competitors’ blog posts and social posts in one place, and create something similar from the ones you like.'));
});

test('rrux13 arama (OZ-11.5): yalnız 4+ takipte; kitin ck-ara alanı; görünür etiket ck-gizli (yer tutucu aynı ad); gizlenince sorgu temizlenir', () => {
  const T = (n) => Array.from({ length: n }, (_, i) => TAK(i + 1, [RAK(i + 1, i + 1)]));
  for (const [n, gizli] of [[1, true], [3, true], [4, false], [5, false]]) {
    const c = ortam({ takipler: T(n) }); c.araGor();
    assert.equal(c.araK.hidden, gizli, n + ' takip');
  }
  const c = ortam({ takipler: T(4) }); c.araGor(); vm.runInContext("sorgu='mavi';araI.value='mavi'", c);
  c.durum.takipler.pop(); c.araGor();
  assert.equal(c.araK.hidden, true); assert.equal(vm.runInContext('sorgu', c), ''); assert.equal(c.araI.value, '');
  const B = JS.slice(JS.indexOf("var araE=L('Firma ya da rakip ara'"), JS.indexOf('kok.textContent=\'\';ekle(kok,ust,formK,araK,govde);'));
  assert.ok(B.includes("ekle(araK,el('label','ck-gizli',araE,{for:'rr-ara'}),ekle(el('div','ck-ara rr-ara'),ikon('ara'),araI),araS)"));
  assert.ok(B.includes("el('input','rr-ara__girdi',null,{id:'rr-ara',type:'search'") && B.includes("placeholder:araE,'aria-describedby':'rr-ara-sonuc'"));
  /* ck-ara alanı sayfa içinde: kitin ≤560 ikon düğmesine indirmesi ezilir, kenar --edge (≥ 3:1), odak halkası alanın tamamında, girdi 16 px (iOS yakınlaştırma yok) */
  assert.match(kural('#rr-kok .rr-ara'), /width:100%;border-color:var\(--edge\)/);
  assert.match(CSS, /#rr-kok \.rr-ara:has\(>\.rr-ara__girdi:focus-visible\)\{outline:var\(--odak-kalin\) solid var\(--focus\)/);
  assert.match(DAR, /\.rr-ara__girdi\{font:var\(--t-16\)\}/);
  assert.match(CSS, /\.rr-ara__girdi,\.rr-diger \.ck-acilir__oge\{min-height:var\(--dokunma\)\}/, 'dokunmatikte girdi ve menü öğeleri 44 px');
  assert.match(FORCED, /#rr-kok \.rr-ara\{border:1px solid CanvasText\}/);
});

/* ---------- 2) kart başı ---------- */
test('rrux13 kart başı (OZ-11.2): tek satır "n rakip · Son tarama {gün}"; rakip adları kart başında yok; TR + EN tekil/çoğul', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }), son = N - 2 * H;
    const t = TAK(1, [1, 2, 3].map((i) => RAK(i, 1, { durum: { son_tarama: son } })));
    const k = c.takipCiz(t), m = hepsi(k, 'p.rr-takip__meta');
    assert.equal(m.length, 1, 'tek meta satırı');
    assert.equal(m[0].textContent, (en ? '3 competitors · Last scan ' : '3 rakip · Son tarama ') + gun(c, son));
    assert.ok(!/Rakip [123]/.test(m[0].textContent) && !/Haftada bir|once a week/.test(m[0].textContent), 'adlar ve sıklık kart başında yok');
    assert.equal(hepsi(m[0], 'time').length, 1);
    assert.equal(c.takipCiz(TAK(2, [RAK(9, 2)])).children.length > 0, true);
    assert.match(hepsi(c.takipCiz(TAK(2, [RAK(9, 2)])), 'p.rr-takip__meta')[0].textContent, en ? /^1 competitor · / : /^1 rakip · /);
  }
});

test('rrux13 kart başı: Sonraki tarama ve "Yeniden tarama" yalnız devre dışı Şimdi tara açıklaması (aria-describedby); taranabilirken yok', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }), z = N + 10 * H, sn = N + 3 * G;
    const k = c.takipCiz(TAK(1, [RAK(1, 1, { durum: { tara_ne_zaman: z, sonraki: sn } })]));
    const tb = ilk(k, 'button[data-rr="tara"]'), not = ilk(k, 'p.rr-not');
    assert.equal(tb.getAttribute('aria-disabled'), 'true'); assert.equal(tb.getAttribute('aria-describedby'), not.id);
    assert.equal(not.textContent, (en ? 'Can scan again: ' : 'Yeniden tarama: ') + gunS(c, z) + (en ? ' · Next scan ' : ' · Sonraki tarama ') + gunS(c, sn));
    assert.ok(!/Sonraki tarama|Next scan/.test(ilk(k, 'p.rr-takip__meta').textContent));
    const k2 = c.takipCiz(TAK(1, [RAK(1, 1, { durum: { sonraki: sn } })]));
    assert.ok(!/Sonraki tarama|Next scan|Yeniden tarama|Can scan again/.test(k2.textContent), 'taranabilirken sonraki tarama yazılmaz');
    assert.equal(ilk(k2, 'button[data-rr="tara"]').getAttribute('aria-disabled'), null);
  }
});

test('rrux13 kartta tek tarih biçimi (yalnız gün; saat title içinde) ve rozetler ≤ 3 sözcük (kaynak nedeni rozetin dışında düz metin)', () => {
  for (const en of [false, true]) {
    const c = ortam({ en });
    const r1 = DOLU(1, 1); r1.li = LIC('a'); Object.assign(r1.durum, { son_tarama: N - 2 * H, li_oto: true, li_son: N - 3 * H, li_hata: 'http_999' });
    const r2 = RAK(2, 1, { durum: { son_hata: 'zaman', son_tarama: N - 5 * H, kaynak: '' } });
    const k = kartSatir(c, TAK(1, [r1, r2], { yeni7: 3 }));
    const times = hepsi(k, 'time');
    assert.ok(times.length >= 5, 'zaman satırı, kaynak, LinkedIn, satırlar: ' + times.length);
    for (const t of times) {
      assert.match(t.textContent, en ? /^\d{1,2} [A-Z][a-z]{2}( \d{4})?$/ : /^\d{2}\.\d{2}(\.\d{4})?$/, 'yalnız gün: ' + t.textContent);
      assert.ok(t.getAttribute('title') && t.getAttribute('datetime'));
    }
    const roz = hepsi(k, 'span').filter((x) => /(^| )rozet( |$)/.test(x.className));
    assert.ok(roz.length >= 3);
    for (const x of roz) assert.ok(x.textContent.trim().split(/\s+/).length <= 3, 'rozet ≤ 3 sözcük: ' + x.textContent);
    const kp = hepsi(k, 'p.rr-kaynak').find((p) => ilk(p, '.rozet-hata'));
    const [rz, nd] = kp.children;
    assert.equal(rz.textContent, en ? 'Source not found' : 'Kaynak bulunamadı');
    assert.ok(nd.tagName === 'SPAN' && !/rozet/.test(nd.className) && nd.textContent.includes(en ? ' · Last scan ' : ' · Son tarama '), 'neden + son tarama düz metin');
  }
});

/* ---------- 3) yeni varken içerik önce ---------- */
/* tas2-radar: içerik sahnede olduğundan rakip satırında liste yok; ad başlık ağırlığında, kaynak yine aynı satırda */
test('rrux13 yeni varken (OZ-11.3): rakip adı + kaynak tek satır, içerik firma kartında yinelenmez, Kanal durumu ve Gönderi ekle sonda; yeni yoksa kaynak ayrı satır', () => {
  const c = ortam(); c.acikMap['1'] = true;
  const r = DOLU(1, 1); r.ig = '@a'; r.li = 'https://www.linkedin.com/in/x/';
  const k = c.takipCiz(TAK(1, [r, RAK(2, 1, { icerik: [BLOG(201, 20)] })], { yeni7: 3 }));
  const [w1, w2] = hepsi(k, 'div.rr-rakip');
  assert.match(w1.className, /rr-rakip--yeni/); assert.doesNotMatch(w2.className, /rr-rakip--yeni/);
  const bas1 = ilk(w1, 'div.rr-rakip__bas');
  assert.ok(ilk(bas1, 'p.rr-kaynak'), 'kaynak satırı başlık satırının içinde');
  const sira = w1.children.map((x) => x.className.split(' ').pop());
  assert.equal(sira[0], 'rr-rakip__bas'); assert.equal(hepsi(k, 'li.rr-satir').length, 0, 'içerik yalnız sahnede'); assert.equal(sira.at(-1), 'rr-sosyal');
  assert.equal(w2.children[1].className, 'rr-kaynak', 'yeni yoksa kaynak ayrı satır');
  assert.equal(kural('.rr-rakip__ad'), 'min-width:0;font:var(--t-14-k);color:var(--ink);overflow-wrap:anywhere');
});

test('rrux13 Kanal durumu: sosyal açıklama + kanal bağlantıları details içinde (kapalı gelir, seçim kanalMap), Gönderi ekle dışarıda ve açıklamaya bağlı', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }); c.acikMap['1'] = c.acikMap['2'] = true;
    const t = TAK(1, [RAK(1, 1, { ig: '@a', li: LIC('a'), durum: { li_oto: true, li_son: N - H, li_hata: 'http_999' }, icerik: [BLOG(5, 1, true)] })], { yeni7: 1 });
    let k = c.takipCiz(t);
    const sz = ilk(k, 'div.rr-sosyal'), dt = ilk(sz, 'details.rr-kanal-durum'), kb = ilk(sz, '[data-rr="kayit-ekle"]');
    assert.equal(dt.firstChild.tagName, 'SUMMARY'); assert.equal(dt.firstChild.textContent, en ? 'Channel status' : 'Kanal durumu');
    assert.equal(dt.open, false, 'kapalı gelir');
    const mt = ilk(dt, 'div.rr-sosyal__metin');
    assert.ok(mt && /LinkedIn/.test(mt.textContent)); assert.equal(kb.getAttribute('aria-describedby'), mt.id);
      assert.equal(kb.closest('details.rr-kanal-durum'), null, 'Gönderi ekle details dışında (RR1 yedek yolu görünür)');
    assert.equal(hepsi(dt, 'a.rr-bag').length, 2, 'Instagram / LinkedIn bağlantıları kanal durumunda');
    dt.firstChild.tikla(); assert.equal(c.kanalMap['1'], true);
    k = c.takipCiz(t); assert.equal(ilk(k, 'details.rr-kanal-durum').open, true, 'yeniden çizimde açık kalır');
    /* sosyal satırı yoksa (yalnız site) details yok, Gönderi ekle eylem satırında */
    const k2 = c.takipCiz(TAK(2, [RAK(2, 2, { icerik: [BLOG(6, 1, true)] })], { yeni7: 1 }));
    assert.equal(hepsi(k2, 'details.rr-kanal-durum').length, 0); assert.equal(hepsi(k2, '[data-rr="kayit-ekle"]').length, 1);
  }
  assert.match(kural('.rr-sosyal__metin'), /border-inline-start:2px solid var\(--edge\)/);
  assert.match(CSS, /\.rr-kanal-durum>summary,\.rr-ara__girdi/, 'dokunmatikte özet 44 px');
  /* tas2-radar: kutusuz düzen artık her genişlikte */
  assert.equal(kural('.rr-rakip'), 'display:grid;gap:var(--s1);min-width:0;padding:var(--s3) 0;border-top:1px solid var(--line)', 'kartta iç içe çerçeve yok');
});

/* ---------- 4) satır ailesi ---------- */
test('rrux13 satır ailesi (UX-2): ul.rows > li.rw; başlık satırın kendisi ve dış bağlantı (sonda ↗); meta "Rakip · Kanal · Yeni · gün"', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }), b = BLOG(5, 1, true);
    const k = kartSatir(c, TAK(1, [RAK(1, 1, { icerik: [b] })], { yeni7: 1 }));
    const ul = ilk(k, 'ul.rr-icerik'); assert.equal(ul.className, 'rows rr-icerik');
    const li = ilk(ul, 'li.rr-satir');
    assert.equal(li.className, 'rw rr-satir rr-satir--yeni'); assert.equal(li.getAttribute('data-kanal'), 'blog');
    assert.deepEqual(li.children.map((x) => x.className), ['rw-b', 'rw-a rr-eylem']);
    const a = ilk(li, 'a.rr-baslik');
    assert.equal(a.className, 'rw-t rr-baslik'); assert.equal(a.href, b.link); assert.equal(a.rel, 'noopener noreferrer nofollow');
    assert.equal(ilk(a, 'span.rr-baslik__metin').textContent, 'Yazı 5'); assert.equal(a.children.at(-1).tagName, 'SVG', '↗ sonda');
    const m = ilk(li, 'p.rr-satir__meta');
    assert.equal(m.className, 'rw-m rr-satir__meta');
    /* tas2-radar: satırlar rakibe göre kümelenmediği için meta rakip adıyla başlar */
    assert.equal(m.textContent, 'Rakip 1 · Blog · ' + (en ? 'New' : 'Yeni') + ' · ' + gun(c, b.tarih));
    assert.equal(ilk(m, 'span.rr-yeni').textContent, en ? 'New' : 'Yeni'); assert.equal(ilk(m, 'time').className, 'rr-tarih');
    assert.equal(hepsi(li, 'button.rr-devam').length, 0, 'blog başlığı kesilmez');
    const ey = ilk(li, 'div.rw-a'), bz = hepsi(ey, '[data-rr="benzer"]');
    assert.equal(bz.length, 1, 'tek Benzerini oluştur'); assert.equal(hepsi(ey, '.rr-diger').length, 0, 'otomatik içerikte Diğer yok (Beğen/Sil yalnız elle kayıtta)');
    assert.ok(!/btn-ana/.test(bz[0].className), 'satırda amber aday yok');
    /* metinsiz elle kayıt: başlık "Gönderiyi aç", bağlantı adı rakip · kanal · gün (listede ayırt edilir) */
    const k2 = kartSatir(c, TAK(2, [RAK(2, 2, { ig: '@a', kayitlar: [KAY(31, 1, { yeni: true, metin: '' })] })], { yeni7: 1 }));
    const a2 = ilk(k2, 'a.rr-baslik');
    assert.equal(ilk(a2, 'span.rr-baslik__metin').textContent, en ? 'Open post' : 'Gönderiyi aç');
    assert.match(a2.getAttribute('aria-label'), en ? /^Open post: Rakip 2 · Instagram · / : /^Gönderiyi aç: Rakip 2 · Instagram · /);
    assert.equal(a.getAttribute('aria-label'), null, 'metinli satırda ad metnin kendisi');
  }
});

test('rrux13 LinkedIn/Instagram metni 2 satırda kesilir; Devamı açılır alan (aria-expanded + aria-controls), tam metin açılınca yerinde', () => {
  const c = ortam();
  const k = kartSatir(c, TAK(1, [RAK(1, 1, { li: LIC('a'), durum: { li_oto: true, li_son: N - H }, icerik: [{ id: 7, kanal: 'linkedin', baslik: UZUN, link: 'https://www.linkedin.com/posts/a_1', tarih: new Date(N - G).toISOString().slice(0, 10), ilk_gorulme: N - H, yeni: true }] })], { yeni7: 1 }));
  const li = ilk(k, 'li.rr-satir'), a = ilk(li, 'a.rr-baslik'), d = ilk(li, 'button.rr-devam');
  assert.equal(a.className, 'rw-t rr-baslik rr-baslik--metin rr-baslik--kes');
  const kisa = ilk(a, 'span.rr-baslik__metin').textContent;
  assert.ok(kisa.length <= 101 && kisa.endsWith('…') && UZUN.startsWith(kisa.slice(0, -1)), kisa);
  assert.equal(d.textContent, 'Devamı'); assert.equal(d.className, 'btn btn-metin btn-kucuk rr-devam');
  assert.equal(d.getAttribute('aria-expanded'), 'false'); assert.equal(d.getAttribute('aria-controls'), a.id);
  d.tikla();
  assert.equal(ilk(a, 'span.rr-baslik__metin').textContent, UZUN); assert.equal(a.className, 'rw-t rr-baslik rr-baslik--metin'); assert.equal(d.getAttribute('aria-expanded'), 'true');
  assert.match(DAR, /\.rr-baslik--kes>\.rr-baslik__metin\{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden/);
  /* dar ekran: gövde açılır, başlık ve meta tam satır, Devamı solda, eylemler sağda (LinkedIn satırı ≤ 130 px); yalnız Benzerini oluştur olan satır iki sütunlu .rw */
  assert.match(DAR, /\.rr-satir:has\(\.rr-devam,\.rr-diger\)>\.rw-b\{display:contents\}/);
  assert.match(DAR, /\.rr-satir>\.rw-b>\.rr-baslik,\.rr-satir>\.rw-b>\.rr-satir__meta\{grid-column:1\/-1\}/);
  assert.match(CSS, /\.rr-satir>\.rw-b\{max-inline-size:var\(--olcu\)\}/);
});

test('rrux13 Diğer menüsü (kit ck-acilir): Beğen ve Sil menüde; tetik etiketli, panel gizli; kit bağlanır (ck.baslat); Beğen işareti metada', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }), bag = [];
    c.window.ck = { baslat: (x) => bag.push(x) };
    const k = kartSatir(c, TAK(1, [RAK(1, 1, { ig: '@a', kayitlar: [KAY(21, 1, { yeni: true, metin: 'Kısa metin.', begeni: false })] })], { yeni7: 1 }));
    /* tas2-radar: satırlar sahnede; kit, tembel doldurulan "Daha eski içerikler"e ve yenilenen sahneye bağlanır */
    const ck = ortam({ en, takipler: [TAK(1, [DOLU(1, 1)])] }); ck.window.ck = { baslat: (x) => bag.push(x) };
    ilk(ck.govde, 'details.rr-eski').firstChild.tikla(); assert.ok(bag.length === 1 && bag[0].tagName === 'DETAILS', 'doldurulan details kitle bağlanır');
    ck.sahneYenile(); assert.ok(bag.includes(ilk(ck.govde, '.tr-sahne')), 'yenilenen sahne kitle bağlanır');
    const li = ilk(k, 'li.rr-satir'), ey = ilk(li, 'div.rw-a');
    assert.equal(hepsi(ey, '[data-rr="benzer"]').length, 1);
    const dg = ilk(ey, 'div.ck-acilir.rr-diger'), tg = dg.children[0], pn = dg.children[1];
    assert.equal(tg.textContent, en ? 'More' : 'Diğer'); assert.equal(tg.className, 'btn btn-cizgi btn-kucuk');
    for (const x of ['data-ck-acilir', 'data-ck-acilir-liste']) assert.ok(tg.hasAttribute(x), x);
    assert.equal(tg.getAttribute('aria-expanded'), 'false'); assert.equal(tg.getAttribute('aria-controls'), pn.id); assert.equal(pn.id, 'rr-r-1-k-21-diger');
    assert.match(tg.getAttribute('aria-label'), en ? /^More actions: Rakip 1 · Instagram/ : /^Diğer işlemler: Rakip 1 · Instagram/);
    assert.equal(pn.className, 'ck-acilir__panel'); assert.equal(pn.hidden, true);
    const og = hepsi(pn, 'button.ck-acilir__oge');
    assert.deepEqual(og.map((x) => x.getAttribute('data-rr')), ['begen', 'kayit-sil']);
    assert.equal(og[0].getAttribute('aria-pressed'), 'false'); assert.equal(og[1].className, 'ck-acilir__oge ck-acilir__oge--tehlike');
    assert.equal(og[1].textContent, en ? 'Delete' : 'Sil'); assert.equal(og[0].parentNode.tagName, 'LI'); assert.equal(og[0].parentNode.parentNode.className, 'ck-acilir__liste');
    /* Beğen işareti satırın metasında; begeniYaz ikisini birlikte günceller */
    const bg = ilk(li, 'span.rr-begeni'); assert.equal(bg.hidden, true);
    c.begeniYaz(og[0], true, 'Rakip 1'); assert.equal(bg.hidden, false); assert.equal(og[0].getAttribute('aria-pressed'), 'true');
    c.begeniYaz(og[0], false, 'Rakip 1'); assert.equal(bg.hidden, true);
  }
  /* olay devri: menüden Beğen odağı tetiğe verir (kit öğe tıkında paneli odaksız kapatır); kit yoksa Diğer paneli kendisi açar/kapar */
  assert.ok(JS.includes(`else if(rr==='begen'){var tg=$('[data-rr="diger"]',b.closest('.ck-acilir')||govde);if(tg&&b.closest('.ck-acilir'))tg.focus();begen(id,kid,b)}`));
  assert.ok(JS.includes(`else if(rr==='diger'&&!(window.ck&&window.ck.baslat)){`));
  /* silme / Geri al odağı: gönderinin Diğer düğmesi */
  assert.ok(kes(JS, '  function silSecici(').includes("sec('diger',p.rid,p.x.id)"));
  assert.ok(kes(JS, '  function silAc(').includes(`once=$$('[data-rr="diger"]',b.closest('.rr-rakip')||govde)`));
  /* CSS: tehlike rengi .rw-a hayalet kuralına ezilmez; beğeni kalbi; forced */
  assert.match(CSS, /#rr-kok \.rr-diger \.ck-acilir__oge--tehlike\{color:var\(--danger\)\}/);
  assert.match(FORCED, /\.rr-diger \.rr-begen\[aria-pressed="true"\]>\.ikon,\.rr-begeni>\.ikon\{fill:CanvasText\}/);
});

/* ---------- 5) örnek modülü + kapsam ---------- */
/* ---------- inceleme düzeltmeleri ---------- */
test('rrux13 inceleme 2: bekleme notunda gün bugün ya da yarınsa saat de görünür; kartın öteki tarihleri yalnız gün', () => {
  for (const en of [false, true]) {
    const c = ortam({ en }), b = new Date(); b.setHours(23, 30, 0, 0);
    const bugun = b.getTime(), yarin = bugun + 12 * H, sonra = bugun + 2 * G;
    const saat = (ms) => { const t = new Date(ms); return String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'); };
    assert.equal(gunS(c, bugun), gun(c, bugun) + (en ? ', ' : ' ') + saat(bugun));
    assert.equal(gunS(c, yarin), gun(c, yarin) + (en ? ', ' : ' ') + saat(yarin));
    assert.equal(gunS(c, sonra), gun(c, sonra), 'yarından sonrası yalnız gün');
    assert.ok(!/:/.test(gun(c, bugun)), 'saat=true değilse yalnız gün');
    assert.equal(c.tarihEl(bugun, null, true).getAttribute('title'), c.tarihEl(bugun).getAttribute('title'));
    const k = c.takipCiz(TAK(1, [RAK(1, 1, { durum: { tara_ne_zaman: bugun, sonraki: sonra } })]));
    const not = ilk(k, 'p.rr-not');
    assert.equal(not.textContent, (en ? 'Can scan again: ' : 'Yeniden tarama: ') + gunS(c, bugun) + (en ? ' · Next scan ' : ' · Sonraki tarama ') + gun(c, sonra));
    assert.ok(!/:/.test(ilk(k, 'p.rr-takip__meta').textContent), 'kart başında saat yok');
  }
  assert.ok(kes(JS, '  function taraNeden(').includes('{z:en,saat:true}') && kes(JS, '  function taraNeden(').includes('{z:s,saat:true}'));
});

test('rrux13 inceleme 4: Devamı açık/kapalı ok ikonuyla ayırt edilir (metin aynı); LinkedIn/Instagram metni açıkken de normal ağırlık', () => {
  const c = ortam();
  const k = kartSatir(c, TAK(1, [RAK(1, 1, { ig: '@a', kayitlar: [KAY(40, 1, { yeni: true })] })], { yeni7: 1 }));
  const d = ilk(k, 'button.rr-devam'), a = ilk(d.closest('li.rr-satir'), 'a.rr-baslik');
  assert.equal(d.children.length, 1); assert.equal(d.children[0].tagName, 'SVG');
  d.tikla(); assert.equal(d.getAttribute('aria-expanded'), 'true'); assert.equal(d.textContent, 'Devamı'); assert.equal(a.className, 'rw-t rr-baslik rr-baslik--metin');
  assert.match(CSS, /#rr-kok \.rr-devam\[aria-expanded="true"\]>\.ikon\{transform:rotate\(180deg\)\}/);
  assert.match(CSS, /\n\.rr-baslik--metin\{font-weight:var\(--ck-fw-normal\)\}/);
  assert.match(CSS, /@media \(prefers-reduced-motion:reduce\)\{[^}]*#rr-kok \.rr-devam>\.ikon\{transition:none\}/);
});

test('rrux13 inceleme 5: başlık kimliğinde içerik tipi var — aynı sayıdaki blog ve elle kayıt çakışmaz', () => {
  const c = ortam();
  const r = RAK(1, 1, { ig: '@a', icerik: [{ id: 9, kanal: 'linkedin', baslik: UZUN, link: 'https://www.linkedin.com/posts/a_9', tarih: new Date(N - G).toISOString().slice(0, 10), ilk_gorulme: N - H, yeni: true }], kayitlar: [KAY(9, 1, { yeni: true })] });
  const k = kartSatir(c, TAK(1, [r], { yeni7: 2 }));
  const ids = hepsi(k, '.rr-baslik').map((x) => x.id);
  assert.equal(ids.length, 2); assert.equal(new Set(ids).size, 2, ids.join());
  assert.deepEqual(ids.slice().sort(), ['rr-r-1-k-icerik-9-t', 'rr-r-1-k-kayit-9-t']);
  for (const d of hepsi(k, 'button.rr-devam')) assert.equal(d.getAttribute('aria-controls'), ilk(d.closest('li.rr-satir'), '.rr-baslik').id);
});

test('rrux13 inceleme 3/6/7/8: geniş ekranda eylem sütunu hizalı, ↗ metnin ardında; dar ekranda blog düğmesi iki satıra kırılabilir, site satırı 20 px; forced-colors dar ekranda yalnız üst çizgi', () => {
  const GENIS = () => { const l = []; let i = -1; while ((i = CSS.indexOf('@media (min-width:561px){\n', i + 1)) >= 0) l.push(blok(CSS.slice(i), '@media')); return l.join('\n'); };
  const G = GENIS();
  /* tas2-radar: satırlar firma kartında değil tek sahnede; kart başına eylem sütunu değişkeni kalktı (ölü kural kalmadı) */
  assert.doesNotMatch(CSS, /--rr-diger-g/);
  assert.match(kural('.rr-eylem'), /gap:var\(--s2\)/, 'boşluk .rr-eylem aralığıyla aynı');
  assert.match(G, /\.rr-baslik--kes\{display:block;text-wrap:pretty\}/);
  assert.match(CSS, /\.rr-baslik:not\(\.rr-baslik--kes\)\{display:block;text-wrap:pretty\}/, '↗ tek başına alt satıra düşmez');
  assert.match(DAR, /\.rr-satir:not\(:has\(\.rr-devam,\.rr-diger\)\)>\.rw-a>\[data-rr="benzer"\]\{max-inline-size:9rem;white-space:normal;text-align:center\}/);
  assert.match(CSS, /\.rr-site\{display:inline-block;min-height:0;padding-block:var\(--ck-s12\);margin-block:calc\(0px - var\(--ck-s12\)\)\}/);
  /* tas2-radar: rakip satırı her genişlikte yalnız üst çizgi (border forced-colors'ta kendiliğinden görünür); ayrı dar ekran kuralı gerekmez */
  assert.ok(!CSS.includes('@media (forced-colors:active) and (max-width:560px){'));
  /* kısa (kesilmeyen) LinkedIn/Instagram metni kesme sınıfı almaz (↗ metnin ardında kalır) */
  const c = ortam();
  const k = kartSatir(c, TAK(1, [RAK(1, 1, { ig: '@a', kayitlar: [KAY(41, 1, { yeni: true, metin: 'Kısa metin.' })] })], { yeni7: 1 }));
  assert.equal(ilk(k, 'a.rr-baslik').className, 'rw-t rr-baslik rr-baslik--metin');
});

test('rrux13 #ornek ayrı modülde: window.smcRadarOrnek; ağ / HTML dizesi yok; J yalnız çağırır; iki sayfada J\'den önce (defer)', () => {
  assert.ok(ORN.includes('function ornekVeri(') && ORN.includes('window.smcRadarOrnek=ornekVeri;'));
  assert.doesNotMatch(ORN, /fetch\(|XMLHttpRequest|innerHTML|insertAdjacentHTML|\.style\b|sendBeacon/);
  assert.ok(ORN.split('\n').length <= 60);
  assert.ok(!JS.includes('function ornekVeri(') && JS.includes('var o=window.smcRadarOrnek?window.smcRadarOrnek():{takipler:[]};'));
  const c = { document: { documentElement: { getAttribute: () => 'tr' } }, window: {}, Date, Math, JSON }; vm.createContext(c); vm.runInContext(ORN, c);
  const o = c.window.smcRadarOrnek();
  assert.ok(Array.isArray(o.takipler) && o.takipler.length >= 2 && o.oto.li === true);
  for (const [d, h] of Object.entries(SAYFA)) {
    const a = h.indexOf('<script src="/assets/rakip-radar-ornek.js?v=f2" defer></script>'), b = h.indexOf('<script src="/assets/rakip-radar.js?v=f28" defer></script>');
    assert.ok(a > 0 && b > a, d + ': örnek modülü J\'den önce');
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/rakip-radar.css?v=f16">'), d);
    assert.ok(!h.includes('rakip-radar.js?v=f27"') && !h.includes('rakip-radar.css?v=f15"') && !h.includes('rakip-radar.js?v=f26"') && !h.includes('rakip-radar.css?v=f14"') && !h.includes('rakip-radar.js?v=f25"') && !h.includes('rakip-radar.css?v=f13"'), d + ': eski sürüm yok');
  }
});

test('rrux13 kapsam: J ≤ 900 satır; HTML dizesi / satır içi stil / ağ yok; Viral/kilit/fiyat yok; metinler: yeni dize yalnız YOL\'un adlandırdıkları', () => {
  assert.ok(JS.split('\n').length <= 900, 'rakip-radar.js 900 satırı aşmamalı');
  const yeni = ['zamanMetin', 'taraNeden', 'rakipCiz', 'sosyalCiz', 'satirCiz', 'digerCiz', 'begeniYaz'].map((f) => kes(JS, '  function ' + f + '(')).join('\n');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|\.style\b|viral|kilitliMi|fiyat|iyzico/i);
  for (const m of ["L('Kanal durumu','Channel status')", "L('Diğer','More')", "L('Diğer işlemler: ','More actions: ')", "L('Devamı','Show more')", "L('Beğenildi','Liked')", "L('Sil','Delete')", "L('Kaynak bulunamadı','Source not found')"]) assert.ok(JS.includes(m), m);
  assert.ok(!/Okunamadı'|"Couldn't read"/.test(yeni), 'yeni rozet metni yok (var olan "Kaynak bulunamadı")');
  for (const G of [kes(JS, '  function satirCiz('), kes(JS, '  function digerCiz('), kes(JS, '  function sosyalCiz(')]) assert.ok(!/\\'/.test(G) && !/"[^"\n]*'[^"\n]*"/.test(G), 'düz kesme işareti');
  for (const k of CSS.split('}').filter((x) => /rr-(satir|baslik|diger|begeni|kanal|ara|yeni|devam)/.test(x))) assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|!important/i.test(k.replace(/#rr-kok/g, '')), k);
});
