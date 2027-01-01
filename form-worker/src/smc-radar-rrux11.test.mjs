// node --test src/smc-radar-rrux11.test.mjs — Rakip Radarı rrux11 (YOL §rrux11): görsel ayrıntılar. İstemci; sunucu ve göç yok.
// 1) Forced-colors (B16: HI-8, UX-25): #rr-kok içindeki tüm durum rozetleri 1 px CanvasText kenarlı, hata rozeti 2 px (SC .rozet kuralı aynen).
// 2) Gri tek anlam (UX-3): "Yeni" satırı zeminsiz ve eksi kenar boşluksuz (yalnız Yeni rozeti); sosyal kutu zeminsiz, solda 2 px --line;
//    silme onayı kitin ck-uyari ck-uyari--hata kalıbı (metinler aynen). Üst şerit zemini rrux13'e kalır.
// 3) Beğen (UX-8): --accent-soft kalktı; kalp ikonu, basılıyken dolu kalp + --ink kenar; forced'da 2 px + CanvasText dolgu.
// 4) Benzer sırası (B14: OZ-14, UX-24): ilk düğme kaynağın kanalı; başta görünür soru "Ne oluşturalım?" (role=group etiketi);
//    ilk seçenek vurgulu ikincil (kalın --ink kenar), amber değil; hak notu metni ve yeri (düğmelerin hemen üstü) aynen.
// rrux11 ?v rakip-radar.js f23, rakip-radar.css f13 idi; pinler güncel sürümü izler (inceleme: forced kaynak rozeti köşesi). vm: gerçek kaynak gövdeleri, küçük sahte DOM.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const S = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, S), 'utf8');
const JS = oku('assets/rakip-radar.js');
const CSS = oku('assets/rakip-radar.css');
const SC = oku('assets/studyo.css');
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
/* @media (forced-colors:active){ … } bloğu (iç içe süslü parantez sayılır) */
function forced(css) { const i = css.indexOf('@media (forced-colors:active){'); assert.ok(i >= 0); let d = 0; for (let j = css.indexOf('{', i); j < css.length; j++) { if (css[j] === '{') d++; else if (css[j] === '}' && --d === 0) return css.slice(i, j + 1); } throw new Error('forced'); }

/* ---------- küçük sahte DOM ---------- */
class El {
  constructor(tag) { this.tagName = String(tag).toUpperCase(); this.a = {}; this.children = []; this.parentNode = null; this._t = ''; this.hidden = false; this.open = false; }
  setAttribute(k, v) { this.a[k] = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  get id() { return this.a.id || ''; }
  get className() { return this.a.class || ''; }
  set className(v) { this.a.class = v; }
  get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this.children.forEach((c) => { c.parentNode = null; }); this.children = []; this._t = String(v); }
  appendChild(c) { if (c.parentNode && c.parentNode.removeChild) c.parentNode.removeChild(c); c.parentNode = this; this.children.push(c); return c; }
  insertBefore(c, ref) { c.parentNode = this; const i = ref ? this.children.indexOf(ref) : -1; this.children.splice(i < 0 ? this.children.length : i, 0, c); return c; }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = null; return c; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; if (!p) return null; return p.children[p.children.indexOf(this) + 1] || null; }
  get isConnected() { return true; }
  closest(s) { for (let x = this; x instanceof El; x = x.parentNode) if (eslesir(x, s)) return x; return null; }
  querySelector(s) { return ilk(this, s); }
  focus() { AKTIF.el = this; }
  addEventListener() {}
}
const AKTIF = { el: null };
const metin = (t) => ({ nodeType: 3, textContent: String(t), parentNode: null });
function eslesir(e, p) {
  const t = /^[a-z0-9]+/i.exec(p);
  if (t && e.tagName !== t[0].toUpperCase()) return false;
  for (const m of p.matchAll(/\.([\w-]+)/g)) if (!(' ' + e.className + ' ').includes(' ' + m[1] + ' ')) return false;
  for (const m of p.matchAll(/\[([\w-]+)(?:="([^"]*)")?\]/g)) if (m[2] == null ? !(m[1] in e.a) : e.getAttribute(m[1]) !== m[2]) return false;
  return true;
}
function hepsi(k, s, l = []) { for (const c of k.children) { if (c instanceof El) { if (eslesir(c, s)) l.push(c); hepsi(c, s, l); } } return l; }
const ilk = (k, s) => hepsi(k, s)[0] || null;
const ogeler = (k) => k.children.filter((c) => c instanceof El);

/* ---------- ortam: dosyanın üst düzeyi + kart çizimi + benzer menüsü (gerçek kaynak) ---------- */
const UST = JS.slice(JS.indexOf("'use strict';") + "'use strict';".length, JS.indexOf('window.smcRadarBasla=function(a){'));
const IC = ['baslikId', 'rBaslikId', 'otoR', 'rHata', 'hicTaranmadi', 'ilkNot', 'cip', 'durumCip', 'zamanMetin', 'taraUygun', 'taraNeden', 'ikonB', 'takipCiz',
  'rakipCiz', 'liNeden', 'sosyalSatirlar', 'sosyalCiz', 'ogeler', 'bulgular', 'bulguMetin', 'listeEl', 'sahneBaslik', 'sahneCiz', 'ckBaslat', 'sahneYenile', 'satirAd', 'satirCiz', 'digerCiz', 'begeniYaz', 'taraMesgul', 'erkenMetin', 'benzerKapat', 'benzerAc'];
function ortam({ en = false } = {}) {
  const document = {
    documentElement: { getAttribute: (k) => (k === 'lang' ? (en ? 'en' : 'tr') : null) },
    createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), createTextNode: metin, createDocumentFragment: () => new El('frag'),
  };
  const c = { document, window: {}, URL, Date, Math, JSON, String, Array, Object, isFinite, Promise, Error };
  vm.createContext(c);
  vm.runInContext(UST, c);
  vm.runInContext(['var durum={limits:{max:5,used:1,plan:"pro"},takipler:[],oto:{li:true}},taraniyor={},sonuclar={},silSor=null,acikMap={1:true},eskiMap={},devamMap={},kanalMap={},acik=null,secFirma="",kok={classList:{toggle:function(){}}};', /* rrux12: kart 1 açık (yeni/hata yoksa kapalı gelir) */
    'function escKaydol(){return function(){}}',
    satir('  var LI_NEDEN='), satir('  var SAHNE_ILK='), ...IC.map((a) => kes(JS, '  function ' + a + '('))].join('\n'), c);
  return c;
}
const N = Date.now(), G = 864e5, H = 36e5;
const RAK = (id, o = {}) => ({ id, takip_id: 1, ad: 'Rakip ' + id, web: 'https://r' + id + '.example', feed: '', ig: '', li: '', otomatik: true, yeni7: 0, icerik: [], kayitlar: [], ...o,
  durum: { son_tarama: N - 3 * G, sonraki: N + 4 * G, son_hata: '', kaynak: 'rss', tara_ne_zaman: 0, li_oto: false, li_son: 0, li_hata: '', li_bul: '', ...(o.durum || {}) } });
const TAK = (rakipler, o = {}) => ({ id: 1, firma: 'Mavi Kahve', sira: 1, kapsam_disi: false, yeni7: 0, rakipler, ...o });
/* tas2-radar: içerik satırları artık firma kartında değil, sayfanın başındaki sahnede (.tr-sahne) çizilir; kartta rakip, kanal durumu ve Gönderi ekle kalır.
   kartSahne = kart + gerçek sahne (sayfadaki gibi, en yeni gönderi büyük kartta); kartSatir = kart + aynı satırların tamamı tek listede (satır ailesi sınamaları) */
const kartSahne = (c, t) => { c.durum.takipler = [t]; const d = new El('div'); d.appendChild(c.takipCiz(t)); d.appendChild(c.sahneCiz()); return d; };
const kartSatir = (c, t) => { const d = new El('div'); d.appendChild(c.takipCiz(t)); t.rakipler.forEach((r) => d.appendChild(c.listeEl(c.ogeler(r).map((o) => ({ r, o }))))); return d; };
/* üç kanallı rakip: blog (içerik), LinkedIn (otomatik okunan içerik), Instagram (elle kayıt; biri beğenili) */
const UC = () => RAK(1, { ig: '@a', li: 'https://www.linkedin.com/company/a/', durum: { li_oto: true, li_son: N - 2 * H },
  icerik: [{ id: 5, kanal: 'blog', baslik: 'Blog yazısı', link: 'https://r1.example/y', tarih: '2026-12-20', ilk_gorulme: N - H, yeni: true },
    { id: 7, kanal: 'linkedin', baslik: 'LinkedIn gönderisi. İkinci cümle.', link: 'https://www.linkedin.com/posts/a_1', tarih: '2026-12-19', ilk_gorulme: N - H, yeni: true }],
  kayitlar: [{ id: 6, kanal: 'instagram', link: 'https://www.instagram.com/p/A/', metin: 'Instagram metni.', tarih: '2026-12-18', created_at: N - H, yeni: true, begeni: true },
    { id: 8, kanal: 'instagram', link: 'https://www.instagram.com/p/B/', metin: 'İkinci.', tarih: '2026-12-01', created_at: N - 20 * G, yeni: false, begeni: false }] });
const satirBul = (k, kanal, kid) => hepsi(k, 'li.rr-satir').find((l) => l.getAttribute('data-kanal') === kanal && (kid == null || ilk(l, '[data-rr="benzer"]').getAttribute('data-kid') === kid));

/* ---------- 1) forced-colors rozetleri ---------- */
test('rrux11 B16 (HI-8, UX-25): forced-colors\'ta #rr-kok içindeki tüm rozetler 1 px CanvasText kenarlı, hata rozeti 2 px; SC .rozet kuralı değişmedi', () => {
  const F = forced(CSS);
  assert.match(F, /#rr-kok \.rozet\{border:1px solid CanvasText\}/);
  assert.match(F, /#rr-kok \.rozet-hata\{border-width:2px\}/);
  assert.ok(F.indexOf('#rr-kok .rozet{') < F.indexOf('#rr-kok .rozet-hata{'), 'hata kalınlığı genel kuraldan sonra (aynı özgüllük)');
  /* iki satıra kırılabilen kaynak rozeti (.rr-kaynak .rozet white-space:normal) hap değil, orta köşe: kalın kenar metne değmez */
  assert.match(CSS, /\.rr-kaynak \.rozet\{[^}]*white-space:normal/);
  assert.match(F, /#rr-kok \.rr-kaynak \.rozet\{border-radius:var\(--ck-r-md\)\}/);
  /* SC (kabuk) aynen: kenarsız rozet, durum zeminde; radar kuralı #rr-kok ile kabuktan özgül */
  assert.ok(SC.includes('.rozet{display:inline-flex;align-items:center;gap:var(--s1);min-height:20px;height:20px;padding:0 var(--s2);border-radius:var(--ck-r-full);font:var(--t-12-o);white-space:nowrap;background:var(--yuzey-2);color:var(--ink-2);border:0}'));
  /* kartta çizilen her rozet .rozet sınıfı taşır (kural hepsini kapsar): durum, Yeni: n, Plan dışı, kaynak hatası (rrux13: satırda kanal ve Yeni rozet değil, meta metni) */
  const c = ortam();
  const k = c.takipCiz(TAK([UC(), RAK(2, { durum: { son_hata: 'zaman', kaynak: '' } })], { yeni7: 3, kapsam_disi: false }));
  const roz = hepsi(k, 'span').filter((s) => /\brozet/.test(s.className));
  assert.ok(roz.length >= 3);
  for (const r of roz) assert.match(r.className, /(^| )rozet( |$)/, r.className);
  assert.ok(roz.some((r) => /rozet-hata/.test(r.className) && /^Kaynak bulunamadı/.test(r.textContent)), 'kaynak hatası rozeti');
});

/* ---------- 2) gri tek anlam ---------- */
test('rrux11 UX-3: "Yeni" satırı zeminsiz ve eksi kenar boşluksuz (rakip kutusunun kenarı açık); yalnız Yeni rozeti söyler', () => {
  assert.ok(!/\.rr-satir--yeni\{/.test(CSS), 'yeni satıra özel zemin/boşluk kuralı yok');
  assert.ok(!CSS.includes('margin-inline:calc(0px - var(--s3))'));
  const c = ortam(), k = kartSatir(c, TAK([UC()], { yeni7: 3 }));
  const yeni = hepsi(k, 'li.rr-satir--yeni');
  assert.equal(yeni.length, 3);
  /* rrux13 (UX-2): "Yeni" meta satırında kanal adından sonra (rozet değil, kalın metin) */
  for (const l of yeni) { const m = ilk(l, 'p.rr-satir__meta'); assert.equal(ilk(m, 'span.rr-yeni').textContent, 'Yeni'); assert.match(m.textContent, /^Rakip 1 · (Blog|LinkedIn|Instagram) · Yeni/); } /* tas2-radar: meta başında rakip adı */
  /* --yuzey-2 artık yalnız tarama bekleme kutusunda (rrux13: üst satır zeminsiz; bekleme kutusu iskelet = ikincil yüzey, gri kalır) */
  const gri = CSS.split('\n').filter((s) => s.includes('var(--yuzey-2)')).map((s) => s.slice(0, s.indexOf('{')));
  assert.deepEqual(gri, ['.ck-uyari.rr-sonuc--bekle']);
});

test('rrux11 UX-3: sosyal kutu zeminsiz, solda 2 px çizgi (rrux13: "Kanal durumu" metninde, --edge); Gönderi ekle düğmesine zemin yaması yok', () => {
  assert.match(CSS, /\.rr-sosyal\{display:flex;[^}]*\}/);
  assert.match(CSS, /\.rr-sosyal__metin\{[^}]*border-inline-start:2px solid var\(--edge\)/);
  assert.doesNotMatch(CSS, /\.rr-sosyal(__metin)?\{[^}]*(background|border-radius)/);
  assert.ok(!CSS.includes('.rr-sosyal .btn-cizgi'), 'gri zemin kalkınca düğme yaması gereksiz');
  assert.match(forced(CSS), /\.rr-sosyal__metin\{border-inline-start:2px solid CanvasText\}/);
});

test('rrux11 UX-3: silme onayı kitin ck-uyari ck-uyari--hata kalıbı (gövde: başlık + metin, eylem: Evet, sil / Vazgeç); metinler ve etiket aynen', () => {
  for (const en of [false, true]) {
    const c = ortam({ en });
    vm.runInContext("silSor='1'", c);
    const k = c.takipCiz(TAK([RAK(1)]));
    const sq = ilk(k, 'div.rr-sil-sor');
    assert.equal(sq.className, 'ck-uyari ck-uyari--hata rr-sil-sor');
    assert.equal(sq.getAttribute('role'), 'group');
    const [gv, ey] = ogeler(sq);
    assert.equal(gv.className, 'ck-uyari__govde'); assert.equal(ey.className, 'ck-uyari__eylem');
    const [b, m] = ogeler(gv);
    assert.equal(b.className, 'ck-uyari__baslik'); assert.equal(m.className, 'ck-uyari__metin');
    assert.equal(sq.getAttribute('aria-labelledby'), b.id); assert.equal(b.id, 'rr-t-1-sor');
    assert.equal(b.textContent, en ? 'Delete tracking for this company?' : 'Bu firmanın takibi silinsin mi?');
    assert.equal(m.textContent, en ? 'Its competitors and the posts you added are deleted too.' : 'Rakipleri ve eklediğin gönderiler de silinir.');
    const db = ogeler(ey);
    assert.deepEqual(db.map((x) => [x.getAttribute('data-rr'), x.className, x.textContent]),
      [['sil-evet', 'btn btn-tehlike btn-kucuk', en ? 'Yes, delete' : 'Evet, sil'], ['sil-vazgec', 'btn btn-cizgi btn-kucuk', en ? 'Cancel' : 'Vazgeç']]);
  }
  /* CSS: kit zemini/kenarı kalır (kendi gri zemini ve kenarı yok); eylemler hep alta (tas2-radar: firma paneli dar, kural artık ekran genişliğine bağlı değil); Vazgeç kutunun zemininde yüzey rengi */
  assert.match(CSS, /\.rr-sil-sor\{flex-wrap:wrap;align-items:center;min-width:0\}/);
  assert.doesNotMatch(CSS, /\.rr-sil-sor\{[^}]*(background|border|padding)/);
  assert.match(CSS, /^\.rr-sil-sor>\.ck-uyari__eylem\{flex:1 0 100%;/m);
  assert.match(CSS, /\.rr-sil-sor \.btn-cizgi\{background:var\(--surface\)\}/);
  assert.ok(!CSS.includes('.rr-sil-sor__m') && !JS.includes('rr-sil-sor__m'));
  /* onay paneli sınıfı Esc zinciri ve kapanış için aynen */
  assert.ok(JS.includes("escKaydol($(sec('takip-sil',id),govde),'.rr-sil-sor',"));
  assert.ok(JS.includes("$$('.rr-sil-sor',govde).forEach("));
});

/* ---------- 3) Beğen ---------- */
test('rrux11 UX-8: Beğen amber değil — kalp ikonu, basılıyken dolu kalp + --ink kenar; metin ve etiket aynen; forced\'da 2 px + CanvasText dolgu', () => {
  assert.ok(!/--accent/.test(CSS), 'radar CSS\'inde amber belirteci yok');
  /* rrux13: Beğen "Diğer" menüsünün öğesi (kitin .ck-acilir__oge; ikon boşluğu kitte): basılıyken dolu kalp; satır metasında dolu kalp + "Beğenildi" */
  assert.match(CSS, /\.rr-diger \.rr-begen\[aria-pressed="true"\]>\.ikon\{fill:currentColor\}/);
  assert.match(CSS, /\.rr-begeni>\.ikon\{[^}]*fill:currentColor/);
  const F = forced(CSS);
  assert.match(F, /\.rr-diger \.rr-begen\[aria-pressed="true"\]>\.ikon,\.rr-begeni>\.ikon\{fill:CanvasText\}/);
  for (const en of [false, true]) {
    const c = ortam({ en }), b = new El('button');
    for (const on of [true, false, true]) {
      c.begeniYaz(b, on, 'Rakip 1 · Instagram');
      const t = on ? (en ? 'Liked' : 'Beğenildi') : (en ? 'Like' : 'Beğen');
      assert.equal(b.children.length, 2, 'ikon + metin (yeniden yazınca birikmez)');
      const [ik, tx] = b.children;
      assert.equal(ik.tagName, 'SVG'); assert.equal(ik.getAttribute('class'), 'ikon'); assert.equal(ik.getAttribute('aria-hidden'), 'true');
      assert.equal(ilk(ik, 'path').getAttribute('d'), c.IKON.kalp[0]);
      assert.equal(tx.textContent, t); assert.equal(b.textContent, t);
      assert.equal(b.getAttribute('aria-pressed'), on ? 'true' : 'false'); assert.equal(b.getAttribute('aria-label'), t + ': Rakip 1 · Instagram');
    }
  }
  /* kartta: beğenili kayıt basılı, öbürü değil; ikisinde de kalp */
  const k = kartSahne(ortam(), TAK([UC()]));
  assert.equal(hepsi(k, 'button.rr-begen').length, 1, 'rrux12: eski kayıt "Daha eski" kapalıyken çizilmez');
  ilk(k, 'details.rr-eski').rrDoldur(); /* rrux12: açılınca çizilir */
  const bb = hepsi(k, 'button.rr-begen');
  assert.deepEqual(bb.map((x) => x.getAttribute('aria-pressed')), ['true', 'false']);
  for (const x of bb) assert.equal(x.children[0].tagName, 'SVG');
});

/* ---------- 4) Benzer sırası ---------- */
test('rrux11 B14 (OZ-14, UX-24): benzerSira — kaynağın kanalı başta, öbürleri BENZER_SEC sırasıyla', () => {
  const c = ortam(), s = (k) => [...c.benzerSira(k).map((x) => x[0])];
  assert.deepEqual(s('blog'), ['blog', 'gorsel', 'linkedin', 'ig']);
  assert.deepEqual(s('linkedin'), ['linkedin', 'gorsel', 'blog', 'ig']);
  assert.deepEqual(s('instagram'), ['ig', 'gorsel', 'blog', 'linkedin']);
  assert.deepEqual(s(null), ['gorsel', 'blog', 'linkedin', 'ig'], 'kanal yoksa eski sıra');
  assert.deepEqual(s('x'), ['gorsel', 'blog', 'linkedin', 'ig']);
  assert.equal(c.BENZER_SEC.length, 4, 'seçenekler aynı');
});

test('rrux11 B14: menü — soru "Ne oluşturalım?" başta ve grubun etiketi; hak notu düğmelerin hemen üstünde aynen; ilk düğme kaynağın kanalı, vurgulu ikincil (amber değil); odak ilk düğmede', () => {
  const BEK = { tr: { blog: ['Blog', 'Görsel', 'LinkedIn', 'Instagram açıklaması'], linkedin: ['LinkedIn', 'Görsel', 'Blog', 'Instagram açıklaması'], instagram: ['Instagram açıklaması', 'Görsel', 'Blog', 'LinkedIn'] },
    en: { blog: ['Blog', 'Visual', 'LinkedIn', 'Instagram caption'], linkedin: ['LinkedIn', 'Visual', 'Blog', 'Instagram caption'], instagram: ['Instagram caption', 'Visual', 'Blog', 'LinkedIn'] } };
  for (const en of [false, true]) {
    const c = ortam({ en }), k = kartSatir(c, TAK([UC()])), dl = en ? 'en' : 'tr';
    for (const [kanal, kid] of [['blog', '5'], ['linkedin', '7'], ['instagram', '6']]) {
      const sat = satirBul(k, kanal, kid), b = ilk(sat, '[data-rr="benzer"]');
      c.benzerAc(b);
      const m = ilk(sat, 'div.rr-benzer');
      assert.ok(m, kanal + ': menü satırın içinde');
      assert.equal(m.getAttribute('role'), 'group');
      assert.equal(m.getAttribute('aria-label'), null, 'etiket görünür sorudan');
      const [soru, hak, g] = ogeler(m);
      assert.equal(soru.tagName, 'P'); assert.equal(soru.className, 'rr-benzer__soru');
      assert.equal(soru.textContent, en ? 'What should we create?' : 'Ne oluşturalım?');
      assert.equal(m.getAttribute('aria-labelledby'), soru.id); assert.equal(soru.id, 'rr-benzer-soru');
      assert.equal(hak.className, 'ince'); assert.equal(hak.textContent, en ? 'Your allowance is used only when you generate.' : 'Üreticide yazdırınca hakkından düşer.');
      assert.equal(g.className, 'rr-benzer__dugmeler'); assert.equal(hak.nextSibling, g, 'hak notu düğmelerin hemen üstünde');
      const d = ogeler(g);
      assert.deepEqual(d.map((x) => x.textContent), BEK[dl][kanal], kanal);
      assert.equal(d[0].className, 'btn btn-cizgi btn-kucuk rr-benzer__ilk');
      for (const x of d.slice(1)) assert.equal(x.className, 'btn btn-cizgi btn-kucuk');
      for (const x of d) { assert.ok(!x.hasAttribute('data-ck-birincil') && !/btn-ana/.test(x.className), 'amber birincil yok'); assert.equal(x.getAttribute('data-rr'), 'benzer-git'); assert.equal(x.getAttribute('data-kid'), kid); }
      assert.equal(AKTIF.el, d[0], 'odak kaynağın kanalında');
      assert.equal(b.getAttribute('aria-expanded'), 'true');
      c.benzerKapat(false);
      assert.equal(ilk(sat, 'div.rr-benzer'), null);
    }
  }
  /* CSS: kalın kenar = --ink kenar + 1 px iç gölge (boyut değişmez); hover kabuğun .btn-cizgi:hover'ından özgül; forced'da 2 px */
  assert.match(CSS, /\.rr-benzer \.btn\.rr-benzer__ilk\{border-color:var\(--ink\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  assert.match(CSS, /\.rr-benzer__soru\{font:var\(--t-14-k\);color:var\(--ink\)\}/);
  assert.match(forced(CSS), /\.rr-benzer \.btn\.rr-benzer__ilk\{border:2px solid CanvasText\}/);
});

/* ---------- kapsam ---------- */
test('rrux11 kapsam: J ≤ 900; HTML dizesi / satır içi stil / ağ yok; metinler (hak notu, silme, beğen) aynen; Viral/kilit/fiyat yok; ?v rakip-radar.js + rakip-radar.css güncel (TR + EN), eskiler yok', () => {
  assert.ok(JS.split('\n').length <= 900, 'rakip-radar.js 900 satırı aşmamalı');
  const yeni = ['benzerSira', 'benzerAc', 'begeniYaz'].map((f) => kes(JS, (f === 'benzerSira' ? 'function ' : '  function ') + f + '(')).join('\n');
  assert.doesNotMatch(yeni, /fetch\(|innerHTML|insertAdjacentHTML|\.style\b|viral|kilitliMi|fiyat|iyzico/i);
  for (const m of ["L('Üreticide yazdırınca hakkından düşer.','Your allowance is used only when you generate.')", "L('Beğenildi','Liked'):L('Beğen','Like')",
    "L('Bu firmanın takibi silinsin mi?','Delete tracking for this company?')", "L('Ne oluşturalım?','What should we create?')"]) assert.ok(JS.includes(m), m);
  for (const k of CSS.split('}').filter((x) => /rr-(begen|benzer|sil-sor|sosyal)|#rr-kok \.rozet/.test(x))) assert.ok(!/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|!important/i.test(k.replace(/#rr-kok/g, '')), k);
  for (const [d, h] of Object.entries(SAYFA)) {
    assert.ok(h.includes('<script src="/assets/rakip-radar.js?v=f28" defer></script>'), d);
    assert.ok(h.includes('<link rel="stylesheet" href="/assets/rakip-radar.css?v=f16">'), d);
    assert.ok(!h.includes('rakip-radar.js?v=f22"') && !h.includes('rakip-radar.css?v=f12"') && !h.includes('rakip-radar.js?v=f21"') && !h.includes('rakip-radar.css?v=f11"'), d + ': eski sürüm yok');
  }
});
