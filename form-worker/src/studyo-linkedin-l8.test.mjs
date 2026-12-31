// 23.12 LinkedIn gönderisi L8 — Medya penceresi ve ortak medya satırı (liux YOL §1 L8, O13).
// C6-1 yükleme kutusu alt yazıları kısa, uzun sınır metni <details> "LinkedIn sınırları", otomatik paylaşım seçiliyken 25 MB satırı (sayılar aynen);
// C6-2 yükleme durumu/hatası "Cihazından yükle" bölümünde kutuların hemen altında (ck-uyari--hata + Tekrar dene), üst not yalnız liste sonucu;
// C6-3 + A3-3 ortak satır: 48 px kare küçük resim (videoda ilk kare), ad, "tür · süre/sayfa · boyut", işaretli satırda ✓ + nötr ck-rozet
// (pencerede "Ekli" + aria-current, Kendi medyan'da aria-pressed), ilk 4 satır + "Tümünü göster", Sil satır içinde hayalet ikon 32×32;
// C6-4 boş durum ck-durum "Henüz medya yok" + tek cümle, eylemsiz. Silme onayı, IndexedDB şeması, sınırlar, saklama/gizlilik cümleleri aynen.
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
const KURAL_CSS = CSS.replace(/\/\*[\s\S]*?\*\//g, '');
// meta parça içi boşluğu \u00a0 (dar satırda "78 KB" bölünmez); karşılaştırmada düz boşluğa çevrilir
const duz = (x) => String(x).replace(/\u00a0/g, ' ');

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
const dlgBlok = (s) => s.slice(s.indexOf('<dialog id="li-ek-dlg"'), s.indexOf('</dialog>', s.indexOf('<dialog id="li-ek-dlg"')));
const bolum = (s, id) => { const d = dlgBlok(s), i = d.indexOf('aria-labelledby="' + id + '"'); return d.slice(i, d.indexOf('</section>', i)); };

/* ---------- küçük sahte DOM: bu dosyadaki satır/durum işlevlerini gerçekten çalıştırmak için ---------- */
class E {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.localName = tag; this.className = ''; this.t = ''; this.children = []; this.a = {}; this.hidden = false; this.parentNode = null; this.ev = {}; }
  get classList() { const o = this; return { contains: (c) => o.className.split(/\s+/).includes(c), add: (c) => { if (!o.classList.contains(c)) o.className = (o.className + ' ' + c).trim(); } }; }
  set textContent(v) { this.t = String(v); this.children.forEach((c) => { c.parentNode = null; }); this.children = []; }
  get textContent() { return this.t + this.children.map((c) => c.textContent).join(''); }
  appendChild(x) { if (x.parentNode) x.parentNode.children.splice(x.parentNode.children.indexOf(x), 1); x.parentNode = this; this.children.push(x); return x; }
  insertBefore(x, ref) { if (!ref) return this.appendChild(x); x.parentNode = this; this.children.splice(this.children.indexOf(ref), 0, x); return x; }
  get firstChild() { return this.children[0] || null; }
  get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
  get previousElementSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) - 1] || null : null; }
  setAttribute(k, v) { this.a[k] = String(v); if (k === 'id') this.id = String(v); }
  getAttribute(k) { return k in this.a ? this.a[k] : null; }
  hasAttribute(k) { return k in this.a; }
  removeAttribute(k) { delete this.a[k]; }
  addEventListener(t, f) { this.ev[t] = f; }
  focus() { BAG.odak = this; }
  click() { BAG.tik.push(this); }
  tum() { return this.children.flatMap((x) => [x, ...x.tum()]); }
  esles(s) {
    return s.split(',').some((p) => { p = p.trim(); const m = /^([a-z]+)?(?:\.([\w-]+))?(?:\[([\w-]+)(?:="([^"]*)")?\])?$/.exec(p); if (!m) throw new Error('seçici: ' + p);
      return (!m[1] || this.localName === m[1]) && (!m[2] || this.classList.contains(m[2])) && (!m[3] || (m[4] == null ? this.hasAttribute(m[3]) : this.getAttribute(m[3]) === m[4])); });
  }
  contains(x) { return x === this || this.tum().includes(x); }
  querySelector(s) { return this.tum().find((x) => x.esles(s)) || null; }
}
const BAG = { odak: null, tik: [], not: null };
function baglam({ en = false, ekli = null, mkId = null, kutular = [], dar = false } = {}) {
  const idler = {};
  const kok = new E('div');
  const kayit = (e, id) => { if (id) e.setAttribute('id', id); idler[e.id] = e; return e; };
  const c = {
    SAF, EN: en, T: (a, b) => (en ? b : a), MEDYA_ILK: 4, MEDYA_ILK_DAR: 2, DAR: { matches: dar },
    not: (m, t) => { BAG.not = [m, t]; },
    st: { ek: [ekli ? { id: ekli } : null], i: 0 }, ek: { kutu: null, tumu: false, dlgUrl: [] }, mk: { id: mkId, tumu: false, url: [] },
    d: { createElement: (t) => new E(t), getElementById: (id) => idler[id] || null },
    $: (s) => (s[0] === '#' ? idler[s.slice(1)] || null : kok.querySelector(s)),
    el: (tag, cls, txt) => { const e = new E(tag); if (cls) e.className = cls; if (txt != null) e.t = String(txt); return e; },
    eIkon: (ad) => { const v = new E('svg'); v.className = 'ikon'; v.setAttribute('data-ikon', ad); return v; },
    mkUrl: (dizi, b) => { dizi.push('blob:' + b); return 'blob:' + b; },
    ekBasvuruYap: (k) => SAF.ekBasvuru({ id: k.id, tur: k.tur, ad: k.ad, boyut: k.boyut, sure: k.sure, sayfa: k.tur === 'karusel' ? k.kareler.length : k.sayfa, kaynak: k.kaynak }),
    kayit, kok
  };
  vm.createContext(c);
  vm.runInContext(['ekTurAd', 'medyaAd', 'medyaKucuk', 'medyaSatir', 'medyaIlk', 'tumuYaz', 'tumuGoster', 'satir', 'mkOge', 'yukDurum', 'yukEylem', 'yukTekrar']
    .map((f) => govde(LI, 'function ' + f + '(')).join('\n'), c);
  kutular.forEach((k) => { const b = new E('button'); b.className = 'li-ek-kutu'; b.setAttribute('data-ek-sec', k); kok.appendChild(b); });
  return c;
}
const KAR = { id: 'ek-ornek-karusel', tur: 'karusel', ad: 'musteri-kaybi-karusel', boyut: 78 * 1024, kareler: ['k1', 'k2', 'k3', 'k4', 'k5'], kaynak: 'studyo' };
const VID = { id: 'ek-ornek-video', tur: 'video', ad: 'tanitim.mp4', boyut: 89 * 1024, sure: 12, dosya: 'v1', kaynak: 'studyo' };
const PDF = { id: 'ek-ornek-belge', tur: 'belge', ad: 'ceyrek-raporu.pdf', boyut: 48 * 1024, sayfa: 3, dosya: 'p1', kaynak: 'cihaz' };
const GOR = { id: 'ek-ornek-gorsel', tur: 'karusel', ad: 'kapak.png', boyut: 15 * 1024, kareler: ['g1'], kaynak: 'studyo' };
const WEBM = { id: 'ek-ornek-webm1', tur: 'video', ad: 'ekran-kaydi.webm', boyut: 61 * 1024, sure: 2, dosya: 'w1', kaynak: 'cihaz' };

/* ================= C6-3 + A3-3: ortak satır ================= */

test('C6-3 sözlük: SAF.ekEtiket / medyaMeta "tür · süre/sayfa · boyut" (pencere ve Kendi medyan aynı ad: Görsel / Karusel / PDF belge / Video)', () => {
  assert.equal(duz(SAF.medyaMeta({ tur: 'karusel', sayfa: 5, boyut: 78 * 1024 })), 'Karusel · 5 görsel · 78 KB');
  assert.equal(duz(SAF.medyaMeta({ tur: 'karusel', sayfa: 1, boyut: 15 * 1024 })), 'Görsel · 15 KB');
  assert.equal(duz(SAF.medyaMeta({ tur: 'video', sure: 12, boyut: 89 * 1024 })), 'Video · 0:12 · 89 KB');
  assert.equal(duz(SAF.medyaMeta({ tur: 'belge', sayfa: 3, boyut: 48 * 1024 })), 'PDF belge · 3 sayfa · 48 KB');
  assert.equal(duz(SAF.medyaMeta({ tur: 'belge', sayfa: 3, boyut: 48 * 1024 }, true)), 'PDF document · 3 pages · 48 KB');
  assert.equal(duz(SAF.medyaMeta({ tur: 'karusel', sayfa: 5, boyut: 3.5 * 1048576 }, true)), 'Carousel · 5 images · 3.5 MB');
  // inceleme #3: parça içi boşluk bölünmez (\u00a0), satır yalnız " · " ayracında kırılır
  assert.equal(SAF.medyaMeta({ tur: 'karusel', sayfa: 5, boyut: 78 * 1024 }), 'Karusel · 5\u00a0görsel · 78\u00a0KB');
  assert.equal(SAF.medyaMeta({ tur: 'belge', sayfa: 3, boyut: 48 * 1024 }), 'PDF\u00a0belge · 3\u00a0sayfa · 48\u00a0KB');
  assert.equal(SAF.medyaMeta({ tur: 'video', boyut: 0 }), 'Video', 'boyut/süre yoksa yalnız tür');
  assert.equal(SAF.medyaMeta(null), '');
  // satır boyutu (en×boy) ve kaynak/tarih yazmaz; pencerenin eski " · bu taslakta ekli" eki kalktı
  assert.ok(!LI.includes('bu taslakta ekli') && !LI.includes('attached to this draft'));
  assert.ok(!/li-ek-sec-yazi|li-mk-oge|li-mk-hucre|'li-ek-kucuk'/.test(LI + KURAL_CSS), 'eski iki ayrı bileşen kalmadı');
});

test('C6-3: pencere satırı — 48 px kare, ad, meta; video ilk kare (#t=0.1); bu taslağa ekli satırda ✓ "Ekli" + aria-current; Sil satırın içinde hayalet ikon', () => {
  const c = baglam({ ekli: KAR.id });
  const li = c.satir(KAR), b = li.firstChild;
  assert.equal(li.localName, 'li'); assert.equal(li.className, 'li-medya-satir');
  assert.equal(b.localName, 'button'); assert.equal(b.className, 'li-medya-sec'); assert.equal(b.type, 'button');
  assert.equal(b.getAttribute('data-ek-id'), KAR.id);
  assert.equal(b.getAttribute('aria-current'), 'true', 'ekli satır aria-current');
  const [kc, yazi, isaret] = b.children;
  assert.equal(kc.className, 'li-medya-kucuk'); assert.equal(kc.firstChild.localName, 'img'); assert.equal(kc.firstChild.alt, '');
  assert.equal(kc.firstChild.width, 48); assert.equal(kc.firstChild.height, 48);
  assert.equal(yazi.className, 'li-medya-yazi');
  assert.deepEqual(yazi.children.map((x) => [x.localName, duz(x.textContent)]), [['b', 'musteri-kaybi-karusel'], ['span', 'Karusel · 5 görsel · 78 KB']]);
  assert.equal(isaret.className, 'ck-rozet li-medya-isaret', 'nötr kit rozeti (renk sınıfı yok, amber yok)');
  assert.equal(isaret.firstChild.getAttribute('data-ikon'), 'tamam', '✓');
  assert.equal(isaret.textContent, 'Ekli');
  assert.equal(isaret.getAttribute('aria-hidden'), null, 'pencerede "Ekli" erişilebilir adda okunur');
  const sil = li.children[1];
  assert.equal(sil.className, 'btn btn-kucuk btn-hafif li-ek-sil', 'Sil hayalet ikon, satırın içinde');
  assert.equal(sil.getAttribute('data-ek-sil'), KAR.id);
  assert.equal(sil.getAttribute('aria-label'), 'Sil: musteri-kaybi-karusel');
  assert.equal(sil.firstChild.getAttribute('data-ikon'), 'kaldir');
  // ekli olmayan satır: aria-current yok; video küçük resmi ilk kare (<video #t=0.1>, sessiz, okunmaz, odak almaz)
  const v = c.satir(VID).firstChild;
  assert.equal(v.getAttribute('aria-current'), null);
  // inceleme #7: video simgesi altta, kare üstte (iOS'ta kare çizilmezse kutu boş kalmaz); kare açılamazsa video kalkar, simge kalır
  const [vik, vid] = v.firstChild.children;
  assert.equal(vik.getAttribute('data-ikon'), 'video', 'simge altta');
  assert.equal(vid.localName, 'video'); assert.equal(vid.src, 'blob:v1#t=0.1'); assert.equal(vid.muted, true); assert.equal(vid.preload, 'metadata');
  assert.equal(vid.getAttribute('aria-hidden'), 'true'); assert.equal(vid.tabIndex, -1);
  assert.equal(typeof vid.ev.error, 'function', 'kare açılamazsa simge kalır');
  assert.match(govde(LI, 'function medyaKucuk('), /v\.addEventListener\('error',function\(\)\{if\(v\.parentNode\)v\.parentNode\.removeChild\(v\)\}\);/);
  assert.equal(duz(v.children[1].children[1].textContent), 'Video · 0:12 · 89 KB');
  // PDF: simge; tek görsel "Görsel"; EN
  assert.equal(c.satir(PDF).firstChild.firstChild.firstChild.getAttribute('data-ikon'), 'belge');
  assert.equal(duz(c.satir(GOR).firstChild.children[1].children[1].textContent), 'Görsel · 15 KB');
  const ce = baglam({ en: true, ekli: VID.id });
  const ve = ce.satir(VID);
  assert.equal(ve.firstChild.children[2].textContent, 'Attached');
  assert.equal(ve.children[1].getAttribute('aria-label'), 'Delete: tanitim.mp4');
  // nesne URL'leri pencerenin dizisine yazılır (kapanınca bırakılır)
  assert.deepEqual([...c.ek.dlgUrl], ['blob:k1', 'blob:v1', 'blob:g1']);
});

test('A3-3: Kendi medyan aynı satırı kullanır; seçim aria-pressed (korunur), ✓ "Seçili" işareti adı tekrarlamaz', () => {
  const c = baglam({ mkId: VID.id });
  const a = c.mkOge(KAR).firstChild, b = c.mkOge(VID).firstChild;
  assert.equal(a.className, 'li-medya-sec'); assert.equal(a.getAttribute('data-mk-id'), KAR.id);
  assert.equal(a.getAttribute('aria-pressed'), 'false'); assert.equal(b.getAttribute('aria-pressed'), 'true');
  assert.equal(b.getAttribute('aria-current'), null);
  assert.equal(b.firstChild.className, 'li-medya-kucuk'); assert.equal(b.firstChild.children[1].localName, 'video', 'videoda ilk kare (simgenin üstünde)');
  assert.equal(b.children[2].textContent, 'Seçili'); assert.equal(b.children[2].getAttribute('aria-hidden'), 'true');
  assert.equal(b.getAttribute('aria-label'), null, 'ad içerikten gelir (görünen ad = erişilebilir ad, §2.9)');
  assert.equal(c.mkOge(KAR).children.length, 1, 'Kendi medyan satırında Sil yok (silme pencerede)');
  assert.deepEqual([...c.mk.url], ['blob:k1', 'blob:v1', 'blob:k1']);
  // aria-pressed eşlemesi ve seçili kart yerinde
  assert.match(govde(LI, 'function mkIsaretle('), /setAttribute\('aria-pressed',String\(b\.getAttribute\('data-mk-id'\)===mk\.id\)\)/);
  assert.match(govde(LI, 'function mkListeYaz('), /a\.forEach\(function\(k\)\{ul\.appendChild\(mkOge\(k\)\)\}\);[\s\S]*tumuYaz\(ul,'li-mk-tumu',mk\.tumu\);/);
  assert.match(govde(LI, 'function listeYaz('), /a\.forEach\(function\(k\)\{ul\.appendChild\(satir\(k\)\)\}\);[^\n]*tumuYaz\(ul,'li-ek-tumu',ek\.tumu\)/);
  for (const [ad, s] of SAYFA) {
    assert.match(s, /<ul class="li-medya-liste li-mk-liste" id="li-mk-liste" aria-labelledby="li-mk-bas" hidden><\/ul>/, ad);
    assert.match(s, /<ul class="li-medya-liste li-ek-liste" id="li-ek-liste" hidden><\/ul>/, ad);
  }
});

test('A3-3: en çok 4 satır + "Tümünü göster (n)" başlık satırında; açılınca odak ilk yeni satıra; işaretli satır 4\'ün dışındaysa liste açık gelir', () => {
  const kur = (o) => {
    const c = baglam(o);
    const kap = new E('section'), bas = new E('div'), ul = c.kayit(new E('ul'), 'li-ek-liste'); bas.className = 'li-medya-bas'; kap.appendChild(bas); kap.appendChild(ul);
    [KAR, VID, GOR, PDF, KAR, WEBM].forEach((k) => ul.appendChild(c.satir(k)));
    return { c, bas, ul };
  };
  const { c, bas, ul } = kur({});
  c.tumuYaz(ul, 'li-ek-tumu', false);
  assert.deepEqual(ul.children.map((x) => x.hidden), [false, false, false, false, true, true]);
  const b = bas.children[0];
  assert.ok(b, 'düğme başlık satırına kuruldu (.li-medya-bas)');
  assert.equal(b.className, 'btn btn-hafif btn-kucuk li-medya-tumu'); assert.equal(b.id, 'li-ek-tumu');
  assert.equal(b.getAttribute('aria-controls'), 'li-ek-liste'); assert.equal(b.textContent, 'Tümünü göster (6)'); assert.equal(b.hidden, false);
  c.kayit(b);
  BAG.odak = null;
  c.tumuGoster(b);
  assert.equal(c.ek.tumu, true);
  assert.deepEqual(ul.children.map((x) => x.hidden), [false, false, false, false, false, false]);
  assert.equal(b.hidden, true, 'açılınca düğme gizlenir');
  assert.equal(BAG.odak, ul.children[4].firstChild, 'odak ilk yeni satıra');
  // 4 ya da daha az: düğme yok
  const az = baglam({}); const ul2 = az.kayit(new E('ul'), 'x'); new E('section').appendChild(ul2); [KAR, VID].forEach((k) => ul2.appendChild(az.satir(k)));
  az.tumuYaz(ul2, 'li-x-tumu', false);
  assert.equal(az.d.getElementById('li-x-tumu'), null); assert.ok(ul2.children.every((x) => !x.hidden));
  // ekli satır 6. sırada: liste açık gelir, düğme kurulmaz
  const k2 = kur({ ekli: WEBM.id });
  k2.c.tumuYaz(k2.ul, 'li-ek-tumu', false);
  assert.ok(k2.ul.children.every((x) => !x.hidden)); assert.equal(k2.bas.children.length, 0);
  // EN
  const k3 = kur({ en: true }); k3.c.tumuYaz(k3.ul, 'li-ek-tumu', false);
  assert.equal(k3.bas.children[0].textContent, 'Show all (6)');
  // pencere kapanınca ilk 4'e döner; tıklamalar yönlendirilir
  assert.match(govde(LI, 'function ekDlgTemiz('), /ek\.tumu=false;/);
  assert.match(govde(LI, 'function ekKur('), /if\(\(b=t\.closest\('\.li-medya-tumu'\)\)\)\{tumuGoster\(b\);return\}/);
  assert.match(govde(LI, 'function mkKur('), /else if\(b\.classList\.contains\('li-medya-tumu'\)\)tumuGoster\(b\);/);
  assert.equal(LI.match(/var MEDYA_ILK=(\d+),/)[1], '4');
  for (const [ad, s, h3, p] of [['TR', TR, 'Bu tarayıcıdaki medyan', 'Bu tarayıcıdaki medyan'], ['EN', EN, 'Your media in this browser', 'Your media in this browser']]) {
    assert.ok(s.includes('<div class="li-medya-bas"><h3 id="li-ek-b1">' + h3 + '</h3></div>\n          <ul class="li-medya-liste li-ek-liste"'), ad + ': pencere başlık satırı listenin hemen önünde');
    assert.ok(s.includes('<div class="li-medya-bas"><p class="li-mk-bas" id="li-mk-bas">' + p + '</p></div>\n              <ul class="li-medya-liste li-mk-liste"'), ad + ': Kendi medyan başlık satırı');
  }
});

test('C6-3 / C6-5 CSS: 48 px kare, nötr işaret (kalın --ink kenar, amber yok), Sil 32×32 (--kb-kontrol, kaba işaretçide 44), gizli satır, forced-colors', () => {
  assert.match(KURAL_CSS, /\.li-medya-kucuk\{position:relative;display:grid;place-items:center;width:48px;height:48px;flex:none;[^}]*overflow:hidden\}/);
  assert.match(KURAL_CSS, /\.li-medya-kucuk img,\.li-medya-kucuk video\{display:block;width:100%;height:100%;object-fit:cover\}/);
  assert.match(KURAL_CSS, /\.li-medya-kucuk video\{position:absolute;inset:0\}/, 'video simgenin üstünde');
  // inceleme #3: ≤520'de işaretli satırda yalnız ✓ görünür ("Ekli"/"Seçili" görsel olarak gizli, okunur); meta kelime ortasında bölünmez
  assert.match(KURAL_CSS, /@media \(max-width:520px\)\{\s*\.li-medya-isaret\{padding:0 var\(--s1\)\}\s*\.li-medya-isaret>span\{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset\(50%\);white-space:nowrap;border:0\}/);
  assert.match(KURAL_CSS, /@media \(max-width:768px\)\{[^@]*\.li-medya-yazi span\{overflow-wrap:normal\}/);
  // inceleme #12: satır ve Sil hover vurgusu yalnız gerçek hover'da (dokunmatikte takılı kalmaz)
  assert.match(KURAL_CSS, /@media \(hover:hover\) and \(pointer:fine\)\{\.li-medya-satir:has\(\.li-medya-sec:hover\)\{border-color:var\(--edge\);background:var\(--yuzey-hover\)\}\.li-ek-sil:hover\{color:var\(--danger\);background:var\(--danger-soft\)\}\}/);
  assert.ok(!/\n\.li-medya-satir:has\(\.li-medya-sec:hover\)/.test(KURAL_CSS) && !/\n\.li-ek-sil:hover/.test(KURAL_CSS), 'hover sorgusu dışında vurgu yok');
  assert.match(KURAL_CSS, /\.li-medya-satir:has\(\.li-medya-sec:is\(\[aria-current="true"\],\[aria-pressed="true"\]\)\)\{border-color:var\(--ink\);background:var\(--ck-sel\);box-shadow:inset 0 0 0 1px var\(--ink\)\}/);
  assert.match(KURAL_CSS, /\.li-medya-isaret\{display:none;flex:none\}/);
  assert.match(KURAL_CSS, /\[aria-current="true"\]>\.li-medya-isaret,\[aria-pressed="true"\]>\.li-medya-isaret\{display:inline-flex\}/);
  assert.match(KURAL_CSS, /\.li-ek-sil\{flex:none;width:var\(--kb-kontrol\);min-width:var\(--kb-kontrol\);height:var\(--kb-kontrol\);min-height:var\(--kb-kontrol\);padding:0\}/);
  assert.match(KURAL_CSS, /\.li-medya-liste\[hidden\],\.li-medya-liste>li\[hidden\],\.li-medya-tumu\[hidden\]\{display:none\}/);
  const medya = KURAL_CSS.split('\n').filter((x) => /li-medya/.test(x)).join('\n');
  assert.ok(!/accent/.test(medya), 'ortak satırda amber/aksan yok');
  assert.match(KURAL_CSS, /@media \(forced-colors:active\)\{[^@]*\.li-medya-satir:has\(\.li-medya-sec:is\(\[aria-current="true"\],\[aria-pressed="true"\]\)\)\{border:3px solid Highlight;box-shadow:none\}/);
  assert.match(KURAL_CSS, /\.li-medya-sec:focus-visible\{outline:2px solid Highlight;outline-offset:-2px\}/);
  // dar ekranda ad sarar (Faz 7 C4 kuralı yeni bileşene taşındı); ekli medyanın dosya satırı hariç, o tek satır (li2ux6 DZ-20)
  assert.match(KURAL_CSS, /\n  \.li-ek-belge-yazi b,\.li-medya-yazi b,\.li-medya-yazi span,#ses-satir \.ses-ad,\.li-mk-secili-yazi b\{overflow:visible/);
  // Kendi medyan iç kaydırmalı ızgara kalktı
  assert.ok(!/\.li-mk-liste\{display:grid/.test(KURAL_CSS) && !/max-height:300px/.test(KURAL_CSS));
  // liste varken bırakma alanı tek satır (biçim metni aynen)
  assert.match(KURAL_CSS, /\.li-mk-sec:has\(\.li-mk-liste:not\(\[hidden\]\)\) \.li-mk-birak\{display:grid;grid-template-columns:auto 1fr;/);
});

/* ================= C6-1: kısa alt yazılar, LinkedIn sınırları, 25 MB ================= */

test('C6-1: yükleme kutusu alt yazıları kısa ve kesin; uzun metin <details> "LinkedIn sınırları" içinde; sayılar aynen (TR + EN)', () => {
  for (const [ad, s, k, v, oz, liste, not] of [
    ['TR', TR, 'JPG, PNG ya da tek PDF · en çok 300 sayfa', 'MP4 önerilir · 3 sn–30 dk', 'LinkedIn sınırları',
      ['Karusel (PDF): yaklaşık 100 MB ve 300 sayfaya kadar.', 'Video (MP4): yaklaşık 3 saniye ile 30 dakika arası, 500 MB’a kadar.'], 'Sınırlar değişebilir; yüklemeden önce LinkedIn’de kontrol et.'],
    ['EN', EN, 'JPG, PNG or a single PDF · up to 300 pages', 'MP4 recommended · 3 s–30 min', 'LinkedIn limits',
      ['Carousel (PDF): up to about 100 MB and 300 pages.', 'Video (MP4): about 3 seconds to 30 minutes, up to about 500 MB.'], 'Limits can change; check on LinkedIn before you post.']]) {
    const b = bolum(s, 'li-ek-b2');
    assert.ok(b.includes('<span>' + k + '</span></button>'), ad + ' karusel kutusu');
    assert.ok(b.includes('<span>' + v + '</span></button>'), ad + ' video kutusu');
    const dt = b.slice(b.indexOf('<details class="li-ek-sinir">'), b.indexOf('</details>'));
    assert.ok(dt.includes('<summary>' + oz + '</summary>'), ad + ' summary');
    assert.ok(dt.includes('<ul class="ipucu li-ek-sinir-liste">'), ad);
    for (const x of liste) assert.ok(dt.includes('<li>' + x + '</li>'), ad + ': ' + x);
    assert.ok(dt.includes('<p class="ipucu">' + not + '</p>'), ad);
    // uzun metin details dışında yok; sayılar yalnız details'te
    const dis = b.replace(dt, '');
    for (const n of ['100 MB', '500 MB', '30 dakika', '30 minutes']) assert.ok(!dis.includes(n), ad + ' dışarıda ' + n);
    assert.equal(/\sstyle=/.test(dlgBlok(s)), false, 'satır içi stil yok');
  }
  // yükleme sınırı (tarayıcı) ve LinkedIn rehber uyarıları aynen
  const yh = govde(LI, 'function yukHata(');
  assert.ok(yh.includes('Karusel ve PDF için 500 MB, video için 1,5 GB’ı geçmeyen bir dosya seç.'));
  assert.ok(yh.includes('up to 500 MB for a carousel or PDF, or up to 1.5 GB for a video'));
  assert.ok(LI.includes("'belge-buyuk':T('Dosya 100 MB’tan büyük; LinkedIn belge olarak kabul etmeyebilir.'"));
  assert.match(LI, /var EK_DB='smc-ek',EK_DEPO='dosya',EK_GUN=3\*864e5,EK_MAX=12,EK_TOPLAM=1500\*1048576,EK_KARE=30,/);
});

test('C6-1: otomatik paylaşım seçiliyken "Otomatik paylaşımda dosya en çok 25 MB olabilir." (sayı yayın kartının MEDYA_MAX\'ı); kutular satırı açıklama okur', () => {
  for (const [ad, s, m] of [['TR', TR, 'Otomatik paylaşımda dosya en çok 25 MB olabilir.'], ['EN', EN, 'With auto-post, a file can be at most 25 MB.']]) {
    assert.ok(bolum(s, 'li-ek-b2').includes('<p class="ipucu li-ek-oto-sinir" id="li-ek-oto-sinir" hidden>' + m + '</p>'), ad);
  }
  assert.match(YY, /MEDYA_MAX=25\*1048576/, 'yayın kartı sınırı 25 MB');
  const o = govde(LI, 'function otoSinirYaz(');
  assert.match(o, /ko=\$\('#li-yy-k-oto'\),ac=!!ko&&ko\.getAttribute\('aria-checked'\)==='true'&&ko\.getAttribute\('aria-disabled'\)!=='true'&&!ko\.closest\('\[hidden\]'\)/);
  assert.match(o, /o\.hidden=!ac;\$\$\('\.li-ek-kutu'\)\.forEach\(function\(b\)\{dby\(b,o\.id,ac\)\}\)/);
  assert.match(YY, /b\.id=on\+'k-'\+deger;b\.setAttribute\('role','radio'\)/, 'Otomatik seçeneği #li-yy-k-oto, aria-checked taşır');
  // inceleme #4: yükleme sürerken pencere yeniden açılırsa "Dosya hazırlanıyor…" silinmez
  assert.match(govde(LI, 'function ekDlgAc('), /ekDlgNot\(''\);if\(!ek\.mesgul\)yukDurum\(''\);otoSinirYaz\(\);listeYaz\(\);/);
  assert.match(KURAL_CSS, /\.li-ek-oto-sinir\[hidden\]\{display:none\}/);
});

/* ================= C6-2: yükleme durumu kutuların altında ================= */

test('C6-2: #li-ek-yuk-durum (role=status) kutuların hemen altında; üst not yalnız liste sonucu (silme / bulunamayan dosya)', () => {
  for (const [ad, s] of SAYFA) {
    const b = bolum(s, 'li-ek-b2');
    const kt = b.indexOf('<div class="li-ek-kutular">'), kSon = b.indexOf('</div>', b.indexOf('data-ek-sec="video"'));
    const yd = b.indexOf('<div class="li-ek-yuk-durum" id="li-ek-yuk-durum" role="status"></div>');
    assert.ok(kt >= 0 && yd > kSon && b.slice(kSon + 6, yd).trim() === '', ad + ': durum kutuların hemen altında');
    assert.equal(s.split('id="li-ek-dlg-not"').length - 1, 1);
  }
  assert.match(LI, /function ekYukle\(dosyalar,kutu,ops\)\{\n  var nt=ops&&ops\.not\|\|yukDurum;/);
  // ekDlgNot yalnız silme ve listeden seçilen dosyanın bulunamaması için (temizleme hariç)
  const cagri = [...LI.matchAll(/ekDlgNot\((?!''\))/g)].map((m) => { const i = LI.lastIndexOf('\nfunction ', m.index); return LI.slice(i + 10, LI.indexOf('(', i + 10)); });
  assert.deepEqual([...new Set(cagri)].sort(), ['ekDlgNot', 'ekSecTik', 'ekSilTik']);
  assert.match(govde(LI, 'function ekYukle('), /if\(nesil!==ek\.nesil\|\|!ekBagla\(r\.k,hedef\)\)\{yukDurum\(''\);/);
  assert.match(govde(LI, 'function ekDlgTemiz('), /if\(!ek\.mesgul\)yukDurum\(''\)/);
  // inceleme #5: boş canlı bölgeler yer kaplamaz ama erişilebilirlik ağacında kalır (display:none değil)
  assert.match(KURAL_CSS, /\.li-ek-dlg \.not:empty,\.li-ek-yuk-durum:empty\{position:absolute;width:1px;height:1px;margin:0;padding:0;overflow:hidden;clip-path:inset\(50%\);border:0\}/);
  assert.ok(!/(\.not|\.li-ek-yuk-durum):empty\{display:none\}/.test(KURAL_CSS));
});

test('C6-2: yukDurum — meşgulken tek satır, hata ck-uyari--hata + "Yeniden dene" (aynı kutu); Yeniden dene odağı kutuya verip dosya seçicisini açar', () => {
  const c = baglam({ kutular: ['karusel', 'video'] });
  const yd = c.kayit(new E('div'), 'li-ek-yuk-durum');
  c.yukDurum('Dosya hazırlanıyor…');
  assert.equal(yd.children.length, 1); assert.equal(yd.children[0].className, 'ipucu li-ek-yuk-mesgul'); assert.equal(yd.textContent, 'Dosya hazırlanıyor…');
  c.ek.kutu = c.$('.li-ek-kutu[data-ek-sec="video"]');
  c.yukDurum('Tek video seç.', 'hata');
  const u = yd.children[0];
  assert.equal(yd.children.length, 1, 'tek kutu (meşgul satırının yerine)');
  assert.equal(u.className, 'ck-uyari ck-uyari--hata li-ek-yuk-hata');
  assert.equal(u.getAttribute('role'), null, 'rol kapsayıcıda (role=status), kutuda ikinci duyuru yok');
  const g = u.firstChild;
  assert.equal(g.className, 'ck-uyari__govde');
  assert.equal(g.children[0].className, 'ck-uyari__metin'); assert.equal(g.children[0].textContent, 'Tek video seç.');
  const ey = g.children[1]; assert.equal(ey.className, 'ck-uyari__eylem');
  const tk = ey.firstChild;
  assert.equal(tk.className, 'btn btn-cizgi btn-kucuk'); assert.equal(tk.textContent, 'Yeniden dene'); assert.equal(tk.getAttribute('data-ek-tekrar'), 'video');
  BAG.odak = null; BAG.tik = [];
  c.yukTekrar(tk);
  const vk = c.$('.li-ek-kutu[data-ek-sec="video"]');
  assert.equal(BAG.odak, vk, 'odak kutuya (hata kutusu silinirken kaybolmaz)');
  assert.deepEqual(BAG.tik, [vk], 'aynı kutunun dosya seçicisi');
  assert.equal(yd.children.length, 0, 'hata temizlendi');
  c.yukDurum('x', 'hata'); c.yukDurum('');
  assert.equal(yd.children.length, 0);
  // kutu bilinmiyorsa eylemsiz hata; EN
  const ce = baglam({ en: true }); const y2 = ce.kayit(new E('div'), 'li-ek-yuk-durum');
  ce.yukDurum('Choose a single video.', 'hata');
  assert.equal(y2.children[0].firstChild.children.length, 1, 'kutu yoksa düğme yok');
  ce.ek.kutu = { getAttribute: () => 'karusel' }; ce.yukDurum('x', 'hata');
  assert.equal(y2.children[0].firstChild.children[1].firstChild.textContent, 'Try again');
  // pencere tıklaması yönlendirilir
  assert.match(govde(LI, 'function ekKur('), /if\(\(b=t\.closest\('\[data-ek-tekrar\]'\)\)\)\{yukTekrar\(b\);return\}/);
  // inceleme #6: dosyanın kendisi uygun değilse düğme "Başka dosya seç" (hata metni aynen), geçici hatada "Tekrar dene"
  BAG.not = null;
  const cb = baglam({ kutular: ['karusel'] }); const y3 = cb.kayit(new E('div'), 'li-ek-yuk-durum'); cb.ek.kutu = cb.$('.li-ek-kutu[data-ek-sec="karusel"]');
  cb.yukDurum('Bu dosya PDF gibi görünmüyor. Başka bir dosya seç.', 'hata', 'baska');
  assert.equal(y3.children[0].firstChild.children[1].firstChild.textContent, 'Başka dosya seç');
  assert.equal(y3.children[0].firstChild.children[1].firstChild.getAttribute('data-ek-tekrar'), 'karusel', 'aynı kutunun dosya seçicisi');
  const cbe = baglam({ en: true, kutular: ['video'] }); const y4 = cbe.kayit(new E('div'), 'li-ek-yuk-durum'); cbe.ek.kutu = cbe.$('.li-ek-kutu[data-ek-sec="video"]');
  cbe.yukDurum('Choose a single video.', 'hata', 'baska');
  assert.equal(y4.children[0].firstChild.children[1].firstChild.textContent, 'Choose another file');
  assert.deepEqual(['buyuk', 'pdf', 'gorsel', 'genel', ''].map((m) => cb.yukEylem({ message: m })), ['baska', 'baska', 'baska', '', '']);
  assert.equal(cb.yukEylem(null), '');
  const yk = govde(LI, 'function ekYukle(');
  assert.ok(yk.includes("if(h){nt(h,'hata','baska');return}"), 'tür/karışım/sayı hatası: başka dosya');
  assert.ok(yk.includes("function(h2){bitir();nt(yukHata(h2),'hata',yukEylem(h2))}"));
  assert.ok(govde(LI, 'function yukHata(').includes("T('Dosya eklenemedi. Yeniden dene.','The file couldn’t be added. Try again.')"), 'genel hata metni aynen');
  assert.equal(BAG.not, null, 'açık (ya da bilinmeyen) pencerede sayfa notu yazılmaz');
  // inceleme #4: pencere kapalıyken gelen hata kapalı pencereye yazılmaz, sayfa notunda duyurulur
  const ck = baglam({ kutular: ['video'] }); const y5 = ck.kayit(new E('div'), 'li-ek-yuk-durum'); const dl = ck.kayit(new E('dialog'), 'li-ek-dlg'); dl.open = false;
  ck.yukDurum('Tek video seç.', 'hata', 'baska');
  assert.equal(y5.children.length, 0); assert.deepEqual(BAG.not, ['Tek video seç.', 'hata']);
  BAG.not = null; dl.open = true; ck.yukDurum('Tek video seç.', 'hata');
  assert.equal(y5.children.length, 1); assert.equal(BAG.not, null);
  assert.match(KURAL_CSS, /@media \(min-width:521px\)\{\.li-ek-yuk-hata \.ck-uyari__govde\{flex-direction:row;align-items:center;gap:var\(--s3\)\}/);
});

/* ================= C6-4: boş durum ================= */

test('C6-4: pencerenin boş durumu ck-durum "Henüz medya yok" + tek cümle, eylemsiz (TR + EN)', () => {
  for (const [ad, s, bas, m] of [['TR', TR, 'Henüz medya yok', 'Hazırladıkların ve cihazından yüklediklerin 3 gün bu tarayıcıda durur.'],
    ['EN', EN, 'No media yet', 'Media you make here or upload from your device stays in this browser for 3 days.']]) {
    const b = bolum(s, 'li-ek-b1');
    const i = b.indexOf('<div class="ck-durum li-ek-bos" id="li-ek-st-bos">'), blok = b.slice(i, b.indexOf('</div>', i));
    assert.ok(i >= 0, ad);
    assert.ok(blok.includes('<p class="ck-durum__baslik">' + bas + '</p>'), ad);
    assert.ok(blok.includes('<p class="ck-durum__metin">' + m + '</p>'), ad);
    assert.equal((blok.match(/<p /g) || []).length, 2, ad + ': başlık + tek cümle');
    assert.ok(!/<(button|a)\b/.test(blok), ad + ': eylemsiz');
  }
  assert.ok(!TR.includes('Henüz burada bir şey yok') && !EN.includes('Nothing here yet'));
  assert.match(govde(LI, 'function listeYaz('), /if\(bos\)bos\.hidden=!!a\.length;/);
  assert.match(KURAL_CSS, /\.li-ek-bos\[hidden\]\{display:none\}/);
});

/* ================= değişmeyenler ================= */

test('L8 değişmeyen: silme onayı (metni li2ux7 dosya adlı), saklama/gizlilik cümleleri, Kendi medyan boş durumu (L7) aynen', () => {
  const sil = govde(LI, 'function ekSilTik(');
  assert.ok(sil.includes("O.onayDialog({baslik:T('Dosya silinsin mi?','Delete the file?'),metin:sm,tamam:T('Sil','Delete'),iptal:T('Vazgeç','Cancel'),tehlike:true,donus:b})"));
  assert.ok(sil.includes("ekDlgNot(T('Dosya silindi.','File deleted.'),'ok')"));
  assert.ok(TR.includes('Dosyalar yalnız bu tarayıcıda durur (3 gün); sunucumuza ve LinkedIn’e gönderilmez. Gönderiyi paylaşırken dosyayı LinkedIn’e sen eklersin.'));
  assert.ok(EN.includes('Files stay only in this browser (3 days); they are not sent to our server or to LinkedIn. You attach the file on LinkedIn when you post.'));
  assert.ok(TR.includes('<p class="ipucu">Bu tarayıcıda henüz medya yok.</p>'));
  assert.match(LI, /function ekDb\(\)\{return new Promise\(function\(ok,red\)\{/);
});

test('L8 ?v: studyo-linkedin.css f64, .js f59 (TR + EN tek sürüm, eski sürüm yok)', () => {
  for (const [ad, s] of SAYFA) {
    assert.equal(s.split('/assets/studyo-linkedin.css?v=f71"').length - 1, 1, ad);
    assert.equal(s.split('/assets/studyo-linkedin.js?v=f68"').length - 1, 1, ad);
    assert.ok(!/studyo-linkedin\.css\?v=(f2[789]|f3[01])"/.test(s) && !/studyo-linkedin\.js\?v=(f2[89]|f3[012])"/.test(s), ad);
  }
});
