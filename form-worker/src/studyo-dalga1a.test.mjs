// 30.12 LinkedIn gönderisi dalga1a — medyalı sonuç kısalır, paylaş kartı düzelir.
// Medya boyu ve dokunma alanı (CSS), eklendi notu yola göre, "Paylaş ↓" kart ekrandayken gizli, kopya hatasında ve "zaten kuyrukta"
// yanıtında birincil doğru işte, düzenlerken "Bitti" belirgin, stok hatasında cümle içinde kod yok, ?v.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const kok = new URL('../../sites/app.socialmediacorner.co/', import.meta.url);
const oku = (p) => readFileSync(new URL(p, kok), 'utf8');
const YY = oku('assets/studyo-linkedin-yayin.js');
const LI = oku('assets/studyo-linkedin.js');
const KABUK = oku('assets/studyo-kabuk.js');
const CSS = oku('assets/studyo-linkedin.css').replace(/\/\*[\s\S]*?\*\//g, '');
const TR = oku('index.html');
const EN = oku('en/index.html');
/* fonksiyonun tamamı: ilk { ile eşi arası */
function kes(s, bas) { const a = s.indexOf(bas); assert.ok(a >= 0, bas); let i = s.indexOf('{', s.indexOf(')', a)), d = 0; for (; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && !--d) break; } return s.slice(a, i + 1); }

/* ---------- küçük sahte DOM (L4 testindeki gibi) + closest/contains (segment tıklaması) ---------- */
class N {
  constructor(tag, belge) { this.tagName = String(tag).toUpperCase(); this.ownerDocument = belge; this.children = []; this.attrs = {}; this.hidden = false; this.parentNode = null; this._t = ''; this.dinle = {}; this.id = ''; this.checked = false; this.disabled = false; this.value = ''; this.tabIndex = 0;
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
  tetik(t, ev = {}) { const e = { button: 0, target: this, varsayilan: false, preventDefault() { this.varsayilan = true; }, ...ev }; for (const f of this.dinle[t] || []) f(e); return e; }
  click() { this.tetik('click'); }
  focus(ops) { this.ownerDocument.activeElement = this; this.odakSecenek = ops; this.tetik('focus'); }
  scrollIntoView() {}
  select() {}
  closest(sec) { const m = /^\[role="(\w+)"\]$/.exec(sec); for (let a = this; a && a.getAttribute; a = a.parentNode) if (m && a.getAttribute('role') === m[1]) return a; return null; }
  contains(x) { for (let a = x; a; a = a.parentNode) if (a === this) return true; return false; }
  tum() { return this.children.flatMap((c) => [c, ...c.tum()]); }
  uyar(p) { const oz = /^\[([\w-]+)\]$/.exec(p); if (oz) return (x) => x.tagName !== '#TEXT' && x.hasAttribute(oz[1]);
    const m = /^([a-z0-9]*)((?:\.[\w-]+)*)$/i.exec(p); const tag = m[1], cls = m[2].split('.').filter(Boolean);
    return (x) => x.tagName !== '#TEXT' && (!tag || x.tagName === tag.toUpperCase()) && cls.every((c) => x.classList.contains(c)); }
  querySelectorAll(s) { const parca = s.trim().split(/\s+/).map((p) => this.uyar(p)); const son = parca.pop();
    return this.tum().filter((x) => { if (!son(x)) return false; let i = parca.length - 1, a = x.parentNode; while (i >= 0 && a && a !== this.parentNode) { if (parca[i](a)) i--; a = a.parentNode; } return i < 0; }); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const gizliMi = (x) => { for (let a = x; a; a = a.parentNode) if (a.hidden) return true; return false; };
const gorunur = (x) => !gizliMi(x) && !(function sr(a) { for (; a; a = a.parentNode) if (a.classList && a.classList.contains('sr')) return true; return false; })(x);

const LISTE_ACIK = { ok: true, platforms: ['linkedin'], media_upload: true, li_formats: ['image', 'video', 'document', 'multi_image'], jobs: [] };
const METIN = 'Geçen çeyrek 9 müşteri kaybettik.\nİkinci satır.';

/* o: {en, liste, yanit(yol, yontem) → [durum, gövde] | 'RED' (ağ hatası) | null (varsayılan), ek, ekGetir, toastYok} */
function kur(o = {}) {
  const gozcu = [], kopyalar = [], yollar = []; const durum = [], istek = [], govdeler = [], toast = [], zamanlar = [];
  const belge = { activeElement: null };
  const yap = (t) => new N(t, belge);
  const body = yap('body'), kap = yap('div'), cn = yap('p'); cn.id = 'cubuk-not'; const atla = yap('button'); atla.id = 'li-arac-paylas'; kap.appendChild(atla); kap.appendChild(cn); body.appendChild(kap);
  const meta = yap('meta'); meta.setAttribute('content', 'https://api.ornek.test');
  Object.assign(belge, {
    body, createElement: yap, createElementNS: (ns, t) => yap(t), createTextNode: (t) => { const x = yap('#text'); x._t = String(t); return x; },
    querySelector: (s) => (s === 'meta[name="api-base"]' ? meta : null),
    getElementById: (id) => [body, ...body.tum()].find((x) => x.id === id) || null,
    visibilityState: 'visible', belgeDinle: {}, execCommand: () => (o.kopyaRed ? false : true), addEventListener(t, f) { (this.belgeDinle[t] = this.belgeDinle[t] || []).push(f); }
  });
  let ek = o.ek || null, nesil = 1, sira = 0, metin = METIN;
  const k = {
    var: () => true, metin: () => metin, sira: () => sira, taslakId: () => 9101, nesil: () => nesil,
    ek: () => ek, foto: () => null, farkli: () => false,
    ekDosya: () => Promise.resolve(null), indir: () => {},
    ekGetir: o.ekGetir || (() => Promise.resolve({ dosya: { size: 1000 } })),
    karuselPdf: () => Promise.resolve({ size: 1000 }), jpeg: (b) => Promise.resolve(b)
  };
  const S = { liKopru: k, T: (a, b) => (o.en ? b : a), dil: () => (o.en ? 'en' : 'tr'), oturumJeton: () => 'tok',
    el: (t, c, ic) => { const e = yap(t); if (c) e.className = c; if (ic != null) e.textContent = ic; return e; },
    durum: (m) => durum.push(m), kopyala: (t, ok, red) => { kopyalar.push([ok, red]); if (!o.kopyaElle) (o.kopyaRed ? red : ok)(); }, toast: (m) => toast.push({ metin: m, kabuk: true }) };
  if (o.gozcu !== false) k.yolYaz = (x) => yollar.push(x);
  const win = { Studyo: S, open: () => null, dinle: {}, addEventListener(t, f) { (this.dinle[t] = this.dinle[t] || []).push(f); } };
  if (o.ckHata) win.ckHata = { metin: (d, t) => t + ' (Kod: ' + d + ')', metinKod: (d, t) => t + ' (Kod: ' + d + ')' };
  if (!o.toastYok) win.ck = { baslat() {}, toast: (x) => { const api = { kapandi: false, kapat() { api.kapandi = true; } }; toast.push(Object.assign(x, { api })); return api; } };
  if (o.gozcu !== false) win.IntersectionObserver = class { constructor(f, s) { this.f = f; this.s = s; gozcu.push(this); } observe(x) { (this.xs = this.xs || []).push(x); } };
  const loc = { pathname: '/', href: '' };
  const fetch = (u, opt) => {
    const yol = String(u).replace('https://api.ornek.test', ''), y = (opt && opt.method) || 'GET';
    istek.push(y + ' ' + yol);
    if (y !== 'GET' && opt.headers['Content-Type'] === 'application/json') govdeler.push([yol, JSON.parse(opt.body)]);
    const ozel = y === 'GET' ? null : o.yanit && o.yanit(yol, y);
    if (ozel === 'RED') return Promise.reject(new TypeError('Failed to fetch'));
    if (ozel === 'GOVDE_RED') return Promise.resolve({ status: 200, ok: true, text: () => Promise.reject(new TypeError('network error')) });
    const [st, g] = y === 'GET' ? [200, o.liste || LISTE_ACIK]
      : ozel || [200, yol === '/publish/jobs' ? { ok: true, job: { id: 77 } } : yol === '/publish/media' ? { ok: true, url: 'https://m.ornek.test/a' } : { ok: true }];
    return Promise.resolve({ status: st, ok: st < 400, text: () => Promise.resolve(JSON.stringify(g)) });
  };
  belge.documentElement = yap('html');
  const c = { getComputedStyle: () => ({ getPropertyValue: () => '' }), window: win, document: belge, location: loc, fetch, clearTimeout: () => {}, setTimeout: (f, ms) => (ms >= 5000 ? (zamanlar.push([f, ms]), 0) : f()), crypto: { getRandomValues: (a) => a }, btoa: (s) => Buffer.from(s, 'binary').toString('base64'), console, Date, Intl };
  vm.createContext(c);
  vm.runInContext(YY, c);
  const kart = belge.getElementById('li-yayin');
  const id = (x) => kart.tum().find((y) => y.id === x);
  const seg = kart.querySelector('div.li-yy-seg');
  return { gozcu, kopyalar, yollar, o, atla, listeKoy(l) { o.liste = l; }, don() { for (const f of belge.belgeDinle.visibilitychange || []) f(); }, geri(p) { for (const f of win.dinle.pageshow || []) f({ persisted: p }); }, kart, k, durum, istek, govdeler, toast, belge, id, loc, zamanlar,
    oto() { seg.tetik('click', { target: id('li-yy-k-oto') }); },
    hizli() { seg.tetik('click', { target: id('li-yy-k-hizli') }); },
    sec(x) { const r = id(x); for (const y of kart.tum()) if (y.tagName === 'INPUT' && y.name === r.name) y.checked = false; r.checked = true; r.tetik('change'); },
    metinYap(m) { metin = m; k.yenile(); }, siraYap(n) { sira = n; k.yenile(); }, nesilArttir() { nesil++; k.yenile(); }, ekKoy(e) { ek = e; k.yenile(); },
    say: (s) => istek.filter((x) => x === s).length };
}
const bekle = () => new Promise((r) => setImmediate(r));
const bekleN = async (n = 8) => { for (let i = 0; i < n; i++) await bekle(); };
const gb = (t) => t.kart.querySelector('button.li-yy-gonder');
const cik = (t) => t.kart.querySelector('div.li-yy-cikti');
async function yayinla(t) { t.oto(); gb(t).click(); await bekleN(); }

/* kartta görünen birinciller, DOM sırasıyla: panel.js amberi ilkine verir */
const birinciller = (t) => t.kart.tum().filter((x) => x.hasAttribute('data-birincil') && gorunur(x));
const lr = (t) => t.kart.querySelector('a.li-yy-yeniden');
const kb = (t) => t.kart.querySelector('button.li-yy-kopya');
const adim1 = (t) => t.kart.querySelector('.li-yy-hz-kopya').textContent;
const DUP = (y) => (y === '/publish/jobs' ? [409, { ok: false, error: 'duplicate' }] : null);
async function hizliPaylas(o) { const t = kur(o); await bekleN(); t.hizli(); gb(t).focus(); gb(t).click(); await bekleN(); return t; }

test('1: ≥1024 px video, karusel ve stok en çok 336 / 324 px, oran korunur; ≤520 sınırları ve taban kuralları aynı', () => {
  const m = CSS.match(/@media \(min-width:1024px\)\{\s*\.li-ek video,\.li-ek-kar img\{max-height:336px\}\s*\.li-kart \.li-gorsel img\{max-height:324px;object-fit:contain\}\s*\}/);
  assert.ok(m);
  assert.ok(m.index > CSS.indexOf('.li-ek-kar img{display:block;width:100%;height:auto;max-height:560px;object-fit:contain}'), 'taban kuraldan sonra');
  assert.ok(CSS.includes('.li-ek video{display:block;width:100%;max-height:520px;'));
  assert.ok(oku('assets/studyo.css').includes('.li-gorsel img{display:block;width:100%;height:auto;max-height:var(--s-px520);object-fit:cover}'), 'SC aynı');
});

test('2: eklendi notu yola göre; yol değişince not hâlâ ekrandaysa döner, başka mesaja dokunmaz (TR + EN)', () => {
  for (const en of [false, true]) {
    let oto = false; const e = { textContent: '' };
    const c = { st: { ek: [], i: 0, ds: [1] }, S: { sonGuncelle() {}, liKopru: { otoMu: () => oto } }, T: (a, b) => (en ? b : a), $: () => e, not: (m) => { e.textContent = m; },
      ekBasvuruYap: (k) => k, ekKalici() {}, ekDlgKapat() {}, sekmeYaz() {}, ekYaz() {}, ekTurOzne: () => 'Video', uyariSayMetin: (n) => (n ? ' !' + n : ''), kuralSatir: () => [1] };
    vm.runInNewContext('var ekNotlar=null;' + kes(LI, 'function ekBagla(') + kes(LI, 'function ekNotYol('), c);
    const uzun = en ? 'Video attached to the post. The file stays in this browser; you add it on LinkedIn yourself. !1' : 'Video gönderiye eklendi. Dosya bu tarayıcıda durur; LinkedIn’e sen eklersin. !1';
    const kisa = en ? 'Video attached to the post. !1' : 'Video gönderiye eklendi. !1';
    c.ekBagla({}); assert.equal(e.textContent, uzun);
    c.ekNotYol(true); assert.equal(e.textContent, kisa); c.ekNotYol(true); assert.equal(e.textContent, kisa);
    c.ekNotYol(false); assert.equal(e.textContent, uzun);
    oto = true; c.ekBagla({}); assert.equal(e.textContent, kisa);
    e.textContent = 'Kopyalandı.'; c.ekNotYol(false); assert.equal(e.textContent, 'Kopyalandı.');
  }
});
test('2: kart yolu köprüye bildirir (otoMu + yolYaz); eski köprüde hata yok', async () => {
  const t = kur(); await bekleN(); t.oto();
  assert.equal(t.k.otoMu(), true); assert.equal(t.yollar.at(-1), true);
  t.hizli(); assert.equal(t.k.otoMu(), false); assert.equal(t.yollar.at(-1), false);
  await assert.doesNotReject(async () => { const e = kur({ gozcu: false }); await bekleN(); e.oto(); });
  assert.match(LI, /S\.liKopru=\{[\s\S]*?\n  yolYaz:ekNotYol,\n  yenile:null\n\};/);
});

test('3: medya satırı düz çizgi; kesik çerçeve yalnız yükleme alanında', () => {
  assert.match(CSS, /#li-medya\{[^}]*border:1px solid var\(--cizgi-guclu\)/);
  assert.ok(!/#li-medya[^{]*\{[^}]*dashed/.test(CSS));
});

test('4: "Paylaş ↓" birincil düğme ekrandayken gizlenir, çıkınca döner (dalga3a: kart değil düğme izlenir); odak ondaysa kart başlığına geçer, sayfa kaymaz', async () => {
  const t = kur(); await bekleN();
  assert.equal(t.gozcu.length, 1); const g = t.gozcu[0], b = gb(t);
  assert.ok(!g.xs.includes(t.kart) && g.xs.includes(b)); assert.equal(g.s.rootMargin, '0px 0px -112px 0px');
  const f = (...l) => g.f(l.map((v) => ({ target: b, isIntersecting: v })));
  f(false); assert.ok(!t.atla.hasAttribute('data-kart-ekranda'));
  b.focus(); f(false, true);
  assert.ok(t.atla.hasAttribute('data-kart-ekranda')); assert.ok(t.belge.activeElement === b, 'başka yerdeki odağa dokunulmaz');
  f(false); assert.ok(!t.atla.hasAttribute('data-kart-ekranda'));
  t.atla.focus(); f(true);
  assert.ok(t.belge.activeElement === t.id('li-yy-h')); assert.equal(t.id('li-yy-h').odakSecenek.preventScroll, true);
  assert.match(CSS, /#li-arac-paylas\{display:none\}/); assert.ok(CSS.includes('#li-arac~#li-arac-paylas[data-kart-ekranda]{display:none}'), 'tas6: çubuk akıştayken gizlenir; yapışıkken asıl düğme hep ekranda, bağlantı karta götürür');
  const e = kur({ gozcu: false }); await bekleN(); assert.ok(!e.atla.hasAttribute('data-kart-ekranda'), 'gözcü yoksa düğme önceki gibi');
});

test('5: kopya olmadıysa birincil "Metni kopyala", "LinkedIn\'i yeniden aç" çizgi; kopyalanınca önceki düzen (TR + EN)', async () => {
  for (const en of [false, true]) {
    const t = await hizliPaylas({ en, kopyaRed: true });
    assert.equal(kb(t).textContent, en ? 'Copy the text' : 'Metni kopyala');
    assert.equal(kb(t).className, 'btn btn-ana li-yy-bir li-yy-kopya');
    assert.equal(lr(t).className, 'btn btn-cizgi li-yy-bir li-yy-yeniden'); assert.equal(lr(t).hidden, false);
    assert.equal(birinciller(t).length, 1); assert.ok(birinciller(t)[0] === kb(t)); assert.ok(t.belge.activeElement === kb(t), 'odak sıradaki işte');
    const once = adim1(t);
    kb(t).click(); assert.ok(birinciller(t)[0] === kb(t), 'yine olmadı: düzen durur'); assert.equal(adim1(t), once);
    t.o.kopyaRed = false; kb(t).click();
    assert.equal(kb(t).className, 'btn btn-cizgi li-yy-kopya'); assert.equal(lr(t).className, 'btn btn-ana li-yy-bir li-yy-yeniden');
    assert.equal(birinciller(t).length, 1); assert.ok(birinciller(t)[0] === lr(t)); assert.notEqual(adim1(t), once);
    assert.ok(t.belge.activeElement === kb(t), 'odak basılan düğmede');
  }
});
test('5: kopya baştan olduysa birincil "LinkedIn\'i yeniden aç"; geç gelen kopya da düzeni ve taşınan odağı döndürür', async () => {
  const t = await hizliPaylas({});
  assert.equal(birinciller(t).length, 1); assert.ok(birinciller(t)[0] === lr(t)); assert.equal(kb(t).className, 'btn btn-cizgi li-yy-kopya');
  const g = await hizliPaylas({ kopyaRed: true, kopyaElle: true });
  assert.ok(birinciller(g)[0] === kb(g) && g.belge.activeElement === kb(g));
  const ses = () => g.kart.querySelector('p.li-yy-hz-ses').textContent, n = g.durum.length;
  assert.equal(ses(), ''); g.kopyalar[0][0](); assert.equal(ses(), 'Metin kopyalandı.', 'düzelen durum söylenir'); assert.equal(g.durum.length, n, 'ikinci S.durum yok');
  assert.equal(birinciller(g).length, 1); assert.ok(birinciller(g)[0] === lr(g)); assert.ok(g.belge.activeElement === lr(g));
  assert.equal(kb(g).textContent, 'Metni tekrar kopyala');
  const e = await hizliPaylas({ en: true, kopyaRed: true, kopyaElle: true }); e.kopyalar[0][0](); assert.equal(e.kart.querySelector('p.li-yy-hz-ses').textContent, 'Text copied.');
  const x = await hizliPaylas({ kopyaRed: true, kopyaElle: true }); x.metinYap('Başka metin.'); x.kopyalar[0][0](); assert.ok(birinciller(x)[0] === gb(x), 'kutu kalktıysa geç kopya bir şey değiştirmez');
  const m = await hizliPaylas({ kopyaRed: true }); m.metinYap('Yeni metin.');
  assert.equal(birinciller(m).length, 1); assert.ok(birinciller(m)[0] === gb(m), 'metin değişti: yeniden paylaş'); assert.equal(lr(m).className, 'btn btn-ana li-yy-bir li-yy-yeniden');
});

test('5: adım kutusunun düğme zemini amber birincili ezmez (koyu temada yazı okunur kalır)', () => {
  const k = CSS.match(/\.li-yayin \.li-yy-hz-sira \.btn[^{},]*\{[^}]*background[^}]*\}/g);
  assert.equal(k.length, 2); for (const x of k) assert.ok(x.startsWith('.li-yayin .li-yy-hz-sira .btn:not([data-ck-birincil])'), x);
});

test('6: gönderi zaten kuyruktaysa birincil ve odak kuyruk bağlantısında; metin, saat ya da yol değişince paylaş düğmesine döner (TR + EN)', async () => {
  for (const en of [false, true]) {
    const ac = async () => { const t = kur({ en, yanit: DUP }); await bekleN(); t.oto(); gb(t).focus(); gb(t).click(); await bekleN(); return t; };
    const t = await ac(), a = birinciller(t)[0];
    assert.equal(a.tagName, 'A'); assert.match(a.href, /kuyru|queue/); assert.equal(a.className, 'btn btn-ana li-yy-bir li-yy-kuyruga');
    assert.ok(t.belge.activeElement === a); assert.equal(cik(t).querySelector('p.ck-durum__kod').textContent, (en ? 'Code' : 'Kod') + ': duplicate');
    t.k.yenile(); assert.ok(birinciller(t)[0] === a, 'aynı metin: kutu durur');
    t.metinYap('Başka metin.'); assert.equal(cik(t).children.length, 0); assert.ok(birinciller(t)[0] === gb(t));
    const s = await ac(); s.sec('li-yy-z-plan'); assert.equal(cik(s).children.length, 0); assert.ok(birinciller(s)[0] === gb(s));
    const y = await ac(); y.hizli(); assert.ok(birinciller(y)[0] === gb(y));
  }
});
test('6: gönderim sürerken metin değiştiyse kuyruk bağlantısı öne çıkmaz, birincil paylaş düğmesidir', async () => {
  let t; t = kur({ yanit: (y) => { if (y === '/publish/jobs') t.metinYap('Yolda değişti.'); return DUP(y); } });
  await yayinla(t);
  assert.ok(birinciller(t)[0] === gb(t));
});
test('Otomatik yol: başarılı yayında birincil "Kuyrukta gör"; kopya düzeni karışmaz', async () => {
  const t = kur(); await bekleN(); await yayinla(t);
  assert.equal(birinciller(t).length, 1); assert.ok(birinciller(t)[0].className.includes('li-yy-kuyrukta')); assert.ok(lr(t).hidden); assert.equal(kb(t), null);
});

test('7: düzenlerken "Bitti" çerçeveli, "Vazgeç" sakin; amber yok; zorunlu renklerde de ayrılır', () => {
  const m = CSS.match(/\.li-metin:has\(#li-duzen:not\(\[hidden\]\)\) #li-arac #li-duzenle\{([^}]*)\}/);
  assert.equal(m[1], 'border-color:var(--ink);background:var(--surface);color:var(--ink)');
  assert.match(CSS, /@media \(forced-colors:active\)\{\s*\.li-metin:has\(#li-duzen:not\(\[hidden\]\)\) #li-arac #li-duzenle\{border-color:Highlight\}\s*\}/);
  assert.ok(!/#li-vazgec[^{]*\{[^}]*(accent|border-color:var\(--ink\))/.test(CSS));
});

test('8: "…devamını gör" dokunma alanı 44 px, satır boyu aynı', () => {
  assert.match(CSS, /\.li-devam\{position:relative\}\s*\.li-devam::after\{content:"";position:absolute;inset-inline:0;top:50%;height:var\(--dokunma\);transform:translateY\(-50%\)\}/);
  assert.ok(CSS.includes('.li-devam{padding-block:var(--s1);margin-block:calc((0 - var(--k-1)) * var(--s1))}'));
});

test('9: otomatik görsel araması 503 verse de cümlede "(Kod: …)" yok; kod ayrı alanda gelir', () => {
  const c = { window: {}, T: (a) => a, DOGRULA_SOZ: '', DENEME_BITTI: '' };
  vm.runInNewContext(kes(KABUK, 'function stokHataMetni(') + kes(LI, 'function kodla('), c);
  const son = kes(KABUK, 'function stokOtomatik(').match(/\{photos:\[\],[^}]*\}/g).pop();
  const r = vm.runInNewContext('(function(e){return ' + son + '})', c)({ kod: 'genel', status: 503 });
  assert.equal(r.kod, 'genel'); assert.equal(c.kodla(r.hata, r), 'Görseller yüklenemedi. Bağlantını kontrol edip yeniden dene.');
});

test('?v: studyo-linkedin.css, .js ve -yayin.js TR + EN tek sürüm', () => {
  for (const s of [TR, EN]) assert.deepEqual(s.match(/studyo-linkedin(?:-yayin)?\.(?:css|js)\?v=\w+/g), ['studyo-linkedin.css?v=f70', 'studyo-linkedin.js?v=f67', 'studyo-linkedin-yayin.js?v=f36']);
});
